/* W66d（12/2，P3）：PR #238 審查留下的四項建議，P0-IMG 送審前安裝包檢查 xiangqi-android/scripts/check-aab-assets.js 的 askCdn「CDN 整個斷掉就提早停」。
   ① 並行的另一邊晚一點才拿到 200：到門檻先等還在問的回來，拿到 200 就照常問完，不能把剩下的一次跳光。
   ②「連續」要歸零：重問夾 404、410、429、403，不能提早停。
   ③ 全部回 5xx（503 等）跟連不上一樣算 CDN 掛了，也提早停；仍是 △／結束代碼 3，探測檔記成 CDN 連不上（不算工具失靈）。
      加上：這一次拿到過 404／410（CDN 有回確定答案）就不提早停，免得把會回 404 的缺檔（✘）提早記成 △。
   ④ 不改程式：提早停不看 manifest。manifest 讀得到時，探測檔沒確認到一定判成工具失靈（金絲雀③ cdnUnreachable＝false、結束代碼 4、閘門不能豁免）；這裡守著這個前提。
   用假的 head 跑工具裡真的 askCdn、cdnCanary、canaryExitOk、exitCode，不連網路；sleep 換成不等。最後做改壞驗證：每一處改動拿掉，這裡都要紅。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const CHECK = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "check-aab-assets.js");
const SRC = fs.readFileSync(CHECK, "utf8");
const CA = require(CHECK);
const noWait = { sleep: async () => {} };
const PROBE = "data/__xq_p0_canary_w66d.webp";

/* 假的 CDN：first[檔名]＝第一輪（前 4 次）回什麼；re(檔名, 第幾個開始重問的檔)＝重問回什麼（-1＝丟例外，連不上）。
   重問的角色照「第幾個開始重問」分，不靠第一輪完成的順序。記錄每檔被問幾次 */
function fakeCdn(first, re) {
  const asked = {}, order = new Map();
  const head = async (u) => { asked[u] = (asked[u] || 0) + 1;
    let st;
    if (asked[u] <= 4) { await new Promise((r) => setImmediate(r)); st = first(u) }
    else { if (!order.has(u)) order.set(u, order.size); st = await re(u, order.get(u)) }
    if (st === -1) throw new Error("連不上"); return st };
  return { head, asked };
}
const files = (n, p = "x") => Array.from({ length: n }, (_, i) => ["data/" + p + i + ".webp", false]);
const codeOf = (r) => CA.exitCode({ red: r.miss.length, unknown: r.unknown.length, cdn: true });
const later = (st, ms) => new Promise((r) => setTimeout(() => r(st), ms));
const tick = () => new Promise((r) => setImmediate(r));

async function problems(M) {
  const bad = [];
  /* ① 並行：重問第 0 個晚 30 毫秒才拿到 200；第 1～4 個一直連不上；第 5 個以後重問會拿到 200。
        另一邊到門檻時，第 0 個還在問：要等它回來，拿到 200 就照常問完，不能把第 5 個以後一次跳光（#238 情境 F） */
  { const C = fakeCdn(() => -1, async (u, k) => k === 0 ? later(200, 30) : k <= 4 ? -1 : 200);
    const all = files(12), r = await M.askCdn(all, C.head, noWait);
    if (r.recheck.skipped !== 0) bad.push("① 並行另一邊晚到 200：不能跳過（實際 skipped " + r.recheck.skipped + "）");
    if (r.ok200 !== 8 || r.unknown.length !== 4) bad.push("① 並行另一邊晚到 200：第 0 個和第 5 個以後都要問到、算有（實際 ok " + r.ok200 + "、unknown " + r.unknown.length + "）");
    if (all.some(([f]) => (C.asked[f] || 0) < 5)) bad.push("① 每一項都要進重問那一輪");
    if (codeOf(r) !== 3) bad.push("① 還有 4 項沒確認到：結束代碼 3") }
  /* ①反測：晚到的那一個也是連不上：等它回來後照樣提早停（W66b 的省時不能被拿掉） */
  { const C = fakeCdn(() => -1, async (u, k) => k === 0 ? later(-1, 30) : -1);
    const r = await M.askCdn(files(30), C.head, noWait);
    if (!(r.recheck.skipped >= 24 && r.recheck.skipped <= 26)) bad.push("①反 晚到的也連不上：照樣提早停（實際 skipped " + r.recheck.skipped + "）");
    if (r.unknown.length !== 30 || codeOf(r) !== 3) bad.push("①反 全部 △、結束代碼 3") }
  /* ② 歸零：重問一個並行，依序 連不上×3、429、連不上×3、403、連不上×3、429、連不上×3、404、連不上×3、410、連不上×3：
        每段最多連續 3 個，不能提早停；404／410 要判 ✘。
        404 排在 429、403 後面：拿到 404 之後連續一律歸零（③ 的規則），429、403 的歸零要在那之前測才測得到 */
  { const seq = [-1, -1, -1, 429, -1, -1, -1, 403, -1, -1, -1, 429, -1, -1, -1, 404, -1, -1, -1, 410, -1, -1, -1];
    const C = fakeCdn(() => -1, async (u, k) => seq[k]);
    const all = files(seq.length), r = await M.askCdn(all, C.head, { ...noWait, reConc: 1 });
    if (r.recheck.skipped !== 0) bad.push("② 404、429、410、403 要把連續歸零：不能提早停（實際 skipped " + r.recheck.skipped + "）");
    if (r.miss.length !== 2 || codeOf(r) !== 1) bad.push("② 重問拿到 404、410：要判 ✘、結束代碼 1（實際 miss " + r.miss.length + "）");
    if (all.some(([f]) => C.asked[f] !== 7 && C.asked[f] !== 5)) bad.push("② 每項都進重問（404／410 第一次就定案、其他問滿 3 次）") }
  /* ② 預設兩個並行，連不上和 429 交錯：照樣問完 */
  { const C = fakeCdn(() => -1, async (u, k) => k % 2 ? 429 : -1);
    const r = await M.askCdn(files(30), C.head, noWait);
    if (r.recheck.skipped !== 0) bad.push("② 兩個並行、連不上和 429 交錯：不能提早停（實際 skipped " + r.recheck.skipped + "）") }
  /* ③ 全部回 503（第一輪、重問都是）：跟連不上一樣提早停；問過的記 503、沒問的記 -1，全部 △、結束代碼 3 */
  { const C = fakeCdn(() => 503, async () => 503);
    const all = files(30), r = await M.askCdn(all, C.head, noWait);
    const n7 = Object.values(C.asked).filter((k) => k === 7).length;
    if (n7 < 4 || n7 > 5 || r.recheck.skipped !== 30 - n7) bad.push("③ 全部 503：重問 4～5 項就停（實際重問 " + n7 + " 項、skipped " + r.recheck.skipped + "）");
    if (r.unknown.length !== 30 || r.miss.length || codeOf(r) !== 3) bad.push("③ 全部 503：全部 △、結束代碼 3");
    if (r.unknown.filter((x) => x.st === 503).length !== n7 || r.unknown.filter((x) => x.st === -1).length !== 30 - n7) bad.push("③ 問過的記 503、沒問的記 -1");
    if (r.unknown.some((x) => x.why !== CA.unknownWhy(x.st))) bad.push("③ 原因文字照 unknownWhy") }
  /* ③ 連不上和 502、504 混著：一樣算掛了，提早停 */
  { const C = fakeCdn(() => -1, async (u, k) => [502, -1, 504, -1][k % 4]);
    const r = await M.askCdn(files(30), C.head, noWait);
    if (r.recheck.skipped < 24) bad.push("③ 連不上和 502、504 混著：要提早停（實際 skipped " + r.recheck.skipped + "）") }
  /* ③ 探測檔排在全 503 的佇列裡（不管有沒有被跳過）：金絲雀③判 CDN 連不上（缺驗 3），不是工具失靈 4 */
  { const C = fakeCdn(() => 503, async () => 503);
    const r = await M.askCdn([...files(20), [PROBE, false]], C.head, noWait);
    const c = M.cdnCanary(PROBE, r.miss, r.unknown, { ok200: r.ok200, manOk: false });
    if (c.cdnUnreachable !== true || c.cdn404 !== false) bad.push("③ 全部 503：探測檔要判成 CDN 連不上（實際 " + c.cdn + "）");
    const can = { home: true, stale: true, ...c };
    if (M.exitCode({ red: 0, unknown: r.unknown.length, cdn: true, canaryOk: M.canaryExitOk(can, true) }) !== 3) bad.push("③ 全部 503 加金絲雀：結束代碼 3") }
  /* ③ 部分斷：第一輪有一項拿到 200，其他全 503：不提早停 */
  { const C = fakeCdn((u) => u === "data/ok.webp" ? 200 : 503, async () => 503);
    const r = await M.askCdn([["data/ok.webp", false], ...files(30)], C.head, noWait);
    if (r.recheck.skipped !== 0) bad.push("③ 部分斷（有 200）＋503：不能提早停（實際 skipped " + r.recheck.skipped + "）") }
  /* ③ 拿到過 404：第一輪有一項 404（CDN 有回確定答案），其他全連不上或 503：不提早停，後面會回 404 的缺檔照樣判 ✘ */
  { const C = fakeCdn((u) => u === "data/gone.webp" ? 404 : -1, async (u, k) => k === 25 ? 404 : k % 2 ? 503 : -1);
    const r = await M.askCdn([["data/gone.webp", false], ...files(30)], C.head, noWait);
    if (r.recheck.skipped !== 0) bad.push("③ 拿到過 404：不能提早停（實際 skipped " + r.recheck.skipped + "）");
    if (r.miss.length !== 2 || codeOf(r) !== 1) bad.push("③ 拿到過 404：後面會回 404 的缺檔要判 ✘、結束代碼 1（實際 miss " + r.miss.length + "）") }
  /* ④ 前提：CDN 全斷、提早停之後，manifest 讀得到（manOk）時，探測檔沒確認到＝工具失靈：cdnUnreachable false、結束代碼 4（閘門不能豁免）；
        manifest 讀不到才是 CDN 連不上（3） */
  { const C = fakeCdn(() => -1, async () => -1);
    const r = await M.askCdn([...files(20), [PROBE, false]], C.head, noWait);
    if (!(r.recheck.skipped > 0)) bad.push("④ 前提：CDN 全斷要提早停");
    for (const [manOk, want] of [[true, 4], [false, 3]]) {
      const c = M.cdnCanary(PROBE, r.miss, r.unknown, { ok200: r.ok200, manOk }), can = { home: true, stale: true, ...c };
      const code = M.exitCode({ red: 0, unknown: r.unknown.length, cdn: true, canaryOk: M.canaryExitOk(can, true) });
      if (code !== want || c.cdnUnreachable !== !manOk) bad.push("④ manifest " + (manOk ? "讀得到" : "讀不到") + "：結束代碼要 " + want + "（實際 " + code + "、cdnUnreachable " + c.cdnUnreachable + "）") } }
  await tick();
  return bad;
}

test("W66d：並行晚到的 200 要等、連續會歸零、全部 5xx 也提早停、拿到過 404 不提早停；manifest 讀得到時提早停也只會是結束代碼 4", async () => {
  assert.deepEqual(await problems(CA), []);
});

test("改壞驗證：每一處改動拿掉，上面一定抓得到", async () => {
  const Mod = require("module"), load = (src) => { const m = new Mod(CHECK, module); m.filename = CHECK; m.paths = Mod._nodeModulePaths(path.dirname(CHECK)); m._compile(src, CHECK); return m.exports };
  const V = [
    ["①拿掉：到門檻不等還在問的", (s) => s.replace("      if (down >= giveUp) await Promise.all([...live]);\n", ""), "① "],
    ["②拿掉：連續不歸零", (s) => s.replace("down = st === -1 && ok200 === 0 ? down + 1 : 0;", "down = st === -1 && ok200 === 0 ? down + 1 : down;"), "② "],
    ["②改壞：429 也算掛了", (s) => s.replace("st >= 500 ? -1 : st)", "st >= 500 || st === 429 ? -1 : st)"), "② "],
    ["③拿掉：5xx 不算掛了", (s) => s.replace("st >= 500 ? -1 : st)", "st)"), "③ "],
    ["③拿掉：拿到過 404 也照樣提早停", (s) => s.replace("tick(miss.length ? 0 : st >= 500", "tick(st >= 500"), "③ "],
    ["④前提壞掉：金絲雀③不看 manifest", (s) => s.replace("|| ev.manOk === true", "|| false"), "④ "],
  ];
  for (const [nm, patch, key] of V) {
    const s = patch(SRC); assert.notEqual(s, SRC, nm + "：改壞有改到");
    const bad = await problems(load(s)); assert.ok(bad.some((x) => x.startsWith(key)), nm + "：要被抓到（" + key + "），實際 " + JSON.stringify(bad));
  }
  assert.deepEqual(await problems(load(SRC)), [], "沒改壞的原檔用同一個載入方式也全過");
});

test("〔原始碼〕LF、沒有控制字元", () => {
  assert.ok(!SRC.includes("\r") && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(SRC), "check-aab-assets.js：LF、沒有控制字元");
  const me = fs.readFileSync(__filename, "utf8");
  assert.ok(!me.includes("\r") && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(me), "這支測試：LF、沒有控制字元");
});
