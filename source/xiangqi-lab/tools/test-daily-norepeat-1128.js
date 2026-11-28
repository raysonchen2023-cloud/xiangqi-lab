// W208（11/28，外部唯讀審核第 22 項）：每日同題真的一個月內不重複（m/07dq-daily.js 挑題規則第 2 版）
//   原本的規則只跳過前 28 天同份量「排第一」的題，沒跳過那幾天真的出過的題：算到 2029 年底有 8 次不到 30 天就重複，
//   最短隔 8 天（2028-08-28、2028-09-05 都是 sq114c9）。第 2 版從 nr.from 起，前 nr.days−1 天真的出過的題都跳過。
//   第 2 版要不要生效、從哪天起，由公開名冊檔 data/daily-roster.json 的 nr 決定（程式 DQ.NR 只是 --write --nr 的預設值）；
//   名冊檔沒有 nr＝一律第 1 版。這支在 vm 裡實跑 07dq-daily.js 的「名冊＋挑題」那一段（const DQ={ … 到「成績」之前），不碰畫面、存檔，不連網：
//   ① 名冊有 nr：第 2 版起連續 400 天以上（到 2029-12-31），任兩次同一題至少隔 30 天；原本 8 天就重複的那一題不再重複
//   ② 名冊有 nr：同一天算兩次一樣；換一支「手機」（新的 vm）、倒著算、亂序算、直接算很遠的一天，結果都一樣，也不爆堆疊
//   ③ 名冊有 nr：跨月、跨年、閏年：日期一天接一天、編號接著算、份量照星期、每天都有題；臺灣時間 0:00 換日（換日算法沒改）
//   ④ 名冊沒有 nr（現在的公開名冊檔）＝跟第 1 版舊規則逐日一樣；有 nr 時 nr.from 以前一天都沒變；網頁載名冊檔的 nr（載不到、格式不對＝第 1 版）
//   ⑤ 名冊有 nr、某一類題少於 30 題：輪完一圈才重複，不會沒題
//   ⑥ 對照工具 verify-daily.js：現在的公開名冊檔（沒有 nr）配新程式全綠；--write 照留 nr、--write --nr 才加；加 nr 只准從 nr.from 起變；nr 被拿掉或改掉抓得到
// 用法：node --test xiangqi-lab/tools/test-daily-norepeat-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const MOD = path.join(__dirname, "..", "..", "xiangqi-db", "m", "07dq-daily.js");
const TEXT = fs.readFileSync(MOD, "utf8").replace(/\r\n/g, "\n");
const END = "2029-12-31";

/* 切出名冊＋挑題那一段，在新的 vm 裡跑（一個 vm＝一支手機）。nr＝這支手機載到的名冊檔 nr：不給＝程式的預設 DQ.NR（帶 nr 的名冊）、null＝名冊沒有 nr */
function load(text, nr) {
  const s = text === undefined ? TEXT : text, a = s.indexOf("const DQ={"), b = s.indexOf("/* ---------- 成績 ---------- */", a);
  assert.ok(a >= 0 && b > a, "找得到名冊＋挑題那一段");
  const ctx = { Date, Math, JSON, Set, Map, Object, Array, String, Number, isNaN, decodeURIComponent };
  vm.createContext(ctx);
  vm.runInContext(s.slice(a, b) + "\n;this.X={DQ,dqToday,dqNo,dqSlot,dqAdd,dqHash,dqIds,dqPickId,dqSetNR,dqLoadNR}", ctx, { filename: "07dq-daily.js" });
  const X = ctx.X; X.__ctx = ctx;
  assert.equal(X.DQ.RNR, null, "一開始（還沒載到名冊檔）沒有第 2 版規則");
  X.dqSetNR(nr === undefined ? X.DQ.NR : nr);
  return X;
}
const X0 = load();
const NR = X0.DQ.NR;
const OLDX = () => load(undefined, null);
const DN = k => Math.round(Date.parse(k + "T12:00:00Z") / 864e5);
/* 從 from 算到 to，回傳 [[日期, 題號]…] */
function run(X, from, to) { const o = []; for (let k = from; k <= to; k = X.dqAdd(k, 1)) o.push([k, X.dqPickId(k)]); return o }
/* 同一題兩次的間隔（只算後一次在 since 以後的）；回傳最小的 [間隔, 題號, 前一次, 後一次] */
function minGap(days, since) {
  const last = new Map(); let best = null;
  for (const [k, id] of days) {
    if (id && last.has(id) && k >= since) { const g = DN(k) - DN(last.get(id)); if (!best || g < best[0]) best = [g, id, last.get(id), k] }
    if (id) last.set(id, k);
  }
  return best;
}

test("① 名冊有 nr：第 2 版起連續 400 天以上（到 2029-12-31），任兩次同一題至少隔 30 天；2028-09-05 不再重出 sq114c9", () => {
  assert.ok(NR && /^\d{4}-\d{2}-\d{2}$/.test(NR.from), "程式裡有第 2 版規則 DQ.NR");
  assert.equal(NR.days, 30, "一個月＝30 天");
  assert.ok(NR.from > "2026-11-28", "生效日在未來，今天以前出過的題不變");
  const days = run(X0, X0.DQ.EPOCH, END), n2 = days.filter(d => d[0] >= NR.from).length;
  assert.ok(n2 >= 400, `第 2 版起算了 ${n2} 天`);
  assert.ok(days.every(d => d[1]), "每天都有題");
  const g = minGap(days, NR.from);
  assert.ok(g[0] >= 30, `同一題隔 ${g[0]} 天就重複：${g[1]} ${g[2]} → ${g[3]}`);
  const at = Object.fromEntries(days);
  assert.equal(at["2028-08-28"], "sq114c9");
  assert.notEqual(at["2028-09-05"], "sq114c9", "原本隔 8 天重複的那一題");
  /* 從頭（2026-11-13）到 2029 年底整段也沒有不到 30 天就重複的（第 1 版實際用到的那段本來就沒有） */
  assert.ok(minGap(days, X0.DQ.EPOCH)[0] >= 30);
});

test("② 名冊有 nr：同一天算兩次一樣；另一支手機（新的 vm）、倒著算、亂序算、直接算很遠的一天，都一樣", () => {
  const ref = new Map(run(X0, X0.DQ.EPOCH, END));
  for (const k of ["2026-12-13", NR.from, "2027-02-23", "2028-09-05", "2029-07-10"]) assert.equal(X0.dqPickId(k), X0.dqPickId(k), k);
  const B = load(), back = [];
  for (let k = END; k >= X0.DQ.EPOCH; k = B.dqAdd(k, -1)) back.push([k, B.dqPickId(k)]);
  for (const [k, id] of back) assert.equal(id, ref.get(k), "倒著算 " + k);
  const C = load(), ks = [...ref.keys()];
  let seed = 20261128; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]] }
  for (const k of ks) assert.equal(C.dqPickId(k), ref.get(k), "亂序算 " + k);
  /* 直接算 2045 年的一天：不爆堆疊，跟一天一天算上去的一樣 */
  const D = load(), far = D.dqPickId("2045-06-30"), E = load();
  for (let k = NR.from; k < "2045-06-30"; k = E.dqAdd(k, 1)) E.dqPickId(k);
  assert.ok(far); assert.equal(E.dqPickId("2045-06-30"), far);
});

test("③ 名冊有 nr：跨月、跨年、閏年：日期一天接一天、編號接著算、份量照星期、每天都有題；臺灣時間 0:00 換日", () => {
  const X = load();
  assert.equal(X.dqAdd("2026-12-31", 1), "2027-01-01"); assert.equal(X.dqAdd("2027-01-31", 1), "2027-02-01");
  assert.equal(X.dqAdd("2028-02-28", 1), "2028-02-29"); assert.equal(X.dqAdd("2028-02-29", 1), "2028-03-01"); assert.equal(X.dqAdd("2027-02-28", 1), "2027-03-01");
  assert.equal(X.dqNo("2026-12-31"), 49); assert.equal(X.dqNo("2027-01-01"), 50);
  assert.equal(X.dqSlot("2028-02-29"), "sip", "2028-02-29 是星期二");
  /* 換日：臺灣時間（UTC+8）0:00，跟手機時區無關 */
  assert.equal(X.dqToday(Date.UTC(2026, 11, 31, 15, 59, 59)), "2026-12-31");
  assert.equal(X.dqToday(Date.UTC(2026, 11, 31, 16, 0, 0)), "2027-01-01");
  const days = run(X, "2026-12-20", "2028-03-10");
  for (let i = 1; i < days.length; i++) {
    assert.equal(DN(days[i][0]) - DN(days[i - 1][0]), 1, days[i][0]);
    assert.equal(X.dqNo(days[i][0]), X.dqNo(days[i - 1][0]) + 1);
  }
  for (const [k, id] of days) {
    assert.ok(id, k + " 有題");
    assert.ok(X.dqIds(k, X.dqSlot(k)).includes(id), k + " 出的題是那天那個份量的");
  }
  for (const k of ["2026-12-31", "2027-01-01", "2027-12-31", "2028-01-01", "2028-02-29", "2028-03-01"]) assert.equal(X.dqPickId(k), load().dqPickId(k), k);
  const g = minGap(days, NR.from); assert.ok(g[0] >= 30, `跨年那段隔 ${g[0]} 天重複 ${g[1]}`);
});

test("④ 名冊沒有 nr＝跟第 1 版舊規則逐日一樣；有 nr 時 nr.from 以前不變；網頁載名冊檔的 nr（載不到、格式不對＝第 1 版）", async () => {
  /* 獨立重算的第 1 版（照第 13 輪的寫法，不呼叫 07dq 的挑題函式）：同份量雜湊最小、前 28 天同份量第一順位跳過 */
  const H = X0, best = (P, k, no) => { let b = null, bh = 0; for (const id of P) { if (no && no.has(id)) continue; const h = H.dqHash(k + "|" + id); if (b === null || h < bh || (h === bh && id < b)) { b = id; bh = h } } return b };
  const v1 = k => { const s = H.dqSlot(k), P = H.dqIds(k, s), no = new Set(); for (let i = 1; i <= 28; i++) { const j = H.dqAdd(k, -i); if (j < H.DQ.EPOCH) break; if (H.dqSlot(j) !== s) continue; const r = best(H.dqIds(j, s), j, null); if (r && P.includes(r)) no.add(r) } return best(P, k, no) };
  const OLD = OLDX();
  assert.equal(OLD.DQ.RNR, null);
  for (let k = OLD.DQ.EPOCH; k <= END; k = OLD.dqAdd(k, 1)) assert.equal(OLD.dqPickId(k), v1(k), "沒有 nr " + k);
  for (let k = X0.DQ.EPOCH; k < NR.from; k = X0.dqAdd(k, 1)) assert.equal(X0.dqPickId(k), v1(k), "有 nr、生效日以前 " + k);
  assert.equal(X0.dqPickId("2026-11-13"), "lk216", "#1 跟第 13 輪上線那天一樣");
  /* 換規則實際影響的日子：2027-02-23 起才跟舊規則不同（還沒更新 App 的手機在那之前也跟大家同一題） */
  let first = null, n = 0;
  for (let k = NR.from; k <= END; k = X0.dqAdd(k, 1)) if (X0.dqPickId(k) !== OLD.dqPickId(k)) { n++; first = first || k }
  assert.equal(first, "2027-02-23"); assert.equal(n, 12);
  /* 舊規則確實會不到 30 天就重複（不然這張工單不成立） */
  assert.equal(minGap(run(OLD, OLD.DQ.EPOCH, END), OLD.DQ.EPOCH)[0], 8);
  /* 網頁：dqLoadNR 讀名冊檔的 nr；載不到＝第 1 版、下次再試；格式不對＝第 1 版；換了 nr 快取跟著清 */
  const W = OLDX(), calls = [];
  const fake = (res) => async (u) => { calls.push(u); if (res instanceof Error) throw res; return { ok: res.ok !== false, status: res.ok === false ? 404 : 200, json: async () => res.body } };
  const ctxFetch = f => { W.__ctx.fetch = f };
  ctxFetch(fake(new Error("離線"))); assert.equal(await W.dqLoadNR(), null); assert.equal(W.dqPickId("2028-09-05"), "sq114c9", "載不到＝第 1 版");
  ctxFetch(fake({ ok: false })); assert.equal(await W.dqLoadNR(), null, "404＝第 1 版");
  ctxFetch(fake({ body: { v: 1, days: [] } })); assert.equal(await W.dqLoadNR(), null, "名冊檔沒有 nr＝第 1 版");
  W.DQ._np = null; ctxFetch(fake({ body: { nr: { from: "2026-12-14", days: "30" } } })); assert.equal(await W.dqLoadNR(), null, "格式不對＝第 1 版");
  W.DQ._np = null; ctxFetch(fake({ body: { nr: { from: NR.from, days: 30 } } }));
  assert.deepEqual(JSON.parse(JSON.stringify(await W.dqLoadNR())), { from: NR.from, days: 30 });
  assert.equal(W.dqPickId("2028-09-05"), X0.dqPickId("2028-09-05"), "載到 nr：快取清掉、改用第 2 版");
  assert.notEqual(W.dqPickId("2028-09-05"), "sq114c9");
  assert.ok(calls.every(u => u === "data/daily-roster.json"), calls.join());
  await W.dqLoadNR(); assert.equal(calls.length, 5, "載到過就不再抓");
  W.dqSetNR(null); assert.equal(W.dqPickId("2028-09-05"), "sq114c9", "拿掉 nr：回到第 1 版");
});

test("⑤ 名冊有 nr、某一類題少於 30 題：輪完一圈才重複、相鄰兩次不同、不會沒題", () => {
  const ids = t => Array.from({ length: t }, (_, i) => "t" + String(i).padStart(3, "0"));
  for (const [sip, cup, pot] of [[5, 7, 40], [1, 2, 29], [12, 3, 30]]) {
    const t = TEXT.replace(/GEN:\[\{from:"2026-11-13",[\s\S]*?"\}\],/, `GEN:[{from:"2026-11-13",sip:"${ids(sip).map(x => "s" + x).join(" ")}",cup:"${ids(cup).map(x => "c" + x).join(" ")}",pot:"${ids(pot).map(x => "p" + x).join(" ")}"}],`);
    assert.notEqual(t, TEXT);
    const X = load(t), days = run(X, X.DQ.EPOCH, "2028-03-31");
    assert.ok(days.every(d => d[1]), "每天都有題");
    for (const [s, m] of [["sip", sip], ["cup", cup], ["pot", pot]]) {
      const seq = days.filter(d => d[0] >= NR.from && X.dqSlot(d[0]) === s);
      const seen = new Map();
      seq.forEach(([k, id], i) => {
        if (i && m > 1) assert.notEqual(id, seq[i - 1][1], `${s} ${m} 題：${k} 跟前一次同一題`);
        if (seen.has(id)) {
          const [k0, i0] = seen.get(id), gap = DN(k) - DN(k0);
          assert.ok(gap >= 30 || i - i0 >= m, `${s} ${m} 題：${id} ${k0} → ${k} 隔 ${gap} 天、中間只出了 ${i - i0 - 1} 次別的`);
        }
        seen.set(id, [k, i]);
      });
      if (m <= 8) assert.equal(new Set(seq.slice(0, m).map(d => d[1])).size, m, `${s} ${m} 題：第一圈每題各一次`);
    }
  }
});

test("⑥ verify-daily.js：現在的公開名冊檔（沒有 nr）配新程式全綠；--write 照留 nr、--write --nr 才加；加 nr 只准從 nr.from 起變；nr 被拿掉、改掉抓得到", (t) => {
  const V = require("./verify-daily.js");
  const DATA = [path.join(__dirname, "..", "site", "data"), path.join(__dirname, "..", "..", "..", "data")].find(d => fs.existsSync(path.join(d, "canju", "canju-set.json")));
  if (!DATA) { t.skip("找不到 data/canju/canju-set.json"); return }
  const BANK = JSON.parse(fs.readFileSync(path.join(DATA, "canju", "canju-set.json"), "utf8"));
  const RAW = fs.readFileSync(path.join(DATA, "daily-roster.json"), "utf8"), ROSTER = JSON.parse(RAW), S = V.loadDQ(TEXT);
  /* 現在的公開名冊檔：還沒有 nr（發布 PR 才加）→ 新程式照第 1 版重算，一天都不差；不帶 nr 重產一字不差 */
  if (!ROSTER.nr) {
    assert.deepEqual(V.verify(S, BANK, ROSTER).bad, [], "公開名冊檔（沒有 nr）配新程式");
    assert.equal(V.stringify(V.build(S, BANK, ROSTER.to)), RAW, "不帶 nr 重產一字不差");
  } else assert.deepEqual(V.verify(S, BANK, ROSTER).bad, [], "公開名冊檔（已經有 nr）配新程式");
  const A = V.build(S, BANK, END, null), B = V.build(S, BANK, END, V.nrDefault(S.X.DQ));
  assert.equal(A.nr, undefined); assert.deepEqual(B.nr, { from: NR.from, days: 30 });
  assert.match(B.rule, /第 2 版/); assert.doesNotMatch(A.rule, /第 2 版/);
  assert.deepEqual(V.verify(S, BANK, B).bad, [], "帶 nr 的名冊檔跟程式一致");
  assert.deepEqual(V.verify(S, BANK, A).bad, [], "驗完 B 再驗 A：照 A 的 nr（沒有）重算，不會沿用上一次");
  const g = new Map(B.days.map(d => [d[3], null])), last = new Map(); let mg = 1e9;
  for (const d of B.days) { if (last.has(d[3])) mg = Math.min(mg, DN(d[0]) - DN(last.get(d[3]))); last.set(d[3], d[0]) }
  assert.ok(g.size && mg >= 30, `帶 nr 的名冊檔：最短隔 ${mg} 天`);
  const Bx = JSON.parse(JSON.stringify(B)); Bx.days[700][3] = A.days[700][3];
  if (Bx.days[700][3] !== B.days[700][3]) assert.ok(!V.verify(S, BANK, Bx).ok, "改名冊檔某天抓得到");
  const B3 = JSON.parse(JSON.stringify(B)); B3.nr = { from: "2026-12-14", days: 1 }; assert.ok(V.verify(S, BANK, B3).bad.some(b => b.includes("nr 格式不對")));
  assert.throws(() => V.build(S, BANK, END, { from: "明天", days: 30 }), /nr 格式不對/);
  const ok = V.diff(A, B, "2026-11-30");
  assert.ok(ok.ok, ok.bad.join("\n")); assert.equal(ok.effective, NR.from); assert.equal(ok.changedDays, 12);
  assert.ok(ok.changes.some(c => c.includes("挑題規則第 2 版")));
  const late = V.diff(A, B, "2027-03-01"); assert.ok(!late.ok, "發布那天晚於 2027-02-23：已經出過的那天被換掉＝抓出來");
  const gone = V.diff(B, A, "2026-11-30"); assert.ok(gone.bad.some(b => b.includes("被改掉或拿掉")), "nr 被拿掉");
  const B2 = JSON.parse(JSON.stringify(B)); B2.nr.days = 20;
  assert.ok(V.diff(B, B2, "2026-11-30").bad.some(b => b.includes("被改掉或拿掉")), "nr 被改掉");
  const e = V.explain(S, BANK, "2028-09-05", B.nr); assert.equal(e.rule, 2); assert.ok(e.skipped.includes("sq114c9")); assert.notEqual(e.pick, "sq114c9");
  assert.equal(V.explain(S, BANK, "2028-09-05", null).pick, "sq114c9", "沒有 nr＝第 1 版");
  assert.equal(V.explain(S, BANK, "2026-11-20", B.nr).rule, 1);
  /* 指令列：--write 照留原本的 nr、沒有就不加；--write --nr 才加；--write --nr 日期 指定生效日 */
  const os = require("os"), cp = require("child_process"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xqdn-"));
  try {
    const cli = (...a) => cp.spawnSync(process.execPath, [path.join(__dirname, "verify-daily.js"), "--data", DATA, ...a], { encoding: "utf8" });
    const f = path.join(tmp, "r.json"); fs.writeFileSync(f, V.stringify(A));
    assert.equal(cli("--write", "--roster", f).status, 0); assert.equal(JSON.parse(fs.readFileSync(f, "utf8")).nr, undefined, "--write 不會自己加 nr");
    assert.equal(cli("--write", "--nr", "--roster", f).status, 0); assert.equal(fs.readFileSync(f, "utf8"), V.stringify(B), "--write --nr＝照程式預設加 nr");
    assert.equal(cli("--write", "--roster", f).status, 0); assert.equal(fs.readFileSync(f, "utf8"), V.stringify(B), "已經有 nr：--write 照留");
    assert.equal(cli("--roster", f).status, 0, "帶 nr 的名冊檔核對通過");
    const g2 = path.join(tmp, "r2.json"); fs.writeFileSync(g2, V.stringify(A));
    assert.equal(cli("--write", "--nr", "2027-01-04", "--roster", g2).status, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(g2, "utf8")).nr, { from: "2027-01-04", days: 30 }, "--write --nr 日期");
    const d = cli("--diff", f, g2, "--as-of", "2026-12-20"); assert.equal(d.status, 1, "nr 生效日被改＝不准");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});
