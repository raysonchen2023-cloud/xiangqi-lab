/* W173（開發者 12/2 選單：只做靈韻特效，不換棋子材質）：解開一件珍品藏局後，同一朝代的對局開局多一道「靈韻」光，設定可關。
   - m/07-legend.js ryEraOn：照 store "relicSolved" 的珍品 id 開頭（朝代代號，例如 tang_xxx）判斷目前朝代（store "era"）有沒有解開過；ryFx 關掉回 ""；存檔壞掉不丟錯
   - m/01-board.js kaijuFx：ryEraOn 有值才多加 .ryg 光圈、.ryc「🏺 珍品靈韻」，沒有就跟原本一樣（抽出來在 vm 跑，照 test-kaiju-late-1125.js 的做法）
   - 設定頁有「珍品靈韻」開關（ryFx，預設開）；m.css 有樣式、減少動態時縮短；英文字典有新字串（標〔原始碼〕） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const LEG = rd("xiangqi-db/m/07-legend.js"), BOARD = rd("xiangqi-db/m/01-board.js");

/* 07-legend.js 的 relicSolved＋ryEraOn 兩行原樣切出來 */
function ry(mem) {
  const lines = LEG.split("\n"), i = lines.findIndex(l => l.startsWith("const relicSolved=")), j = lines.findIndex(l => l.startsWith("function ryEraOn("));
  assert.ok(i >= 0 && j > i, "找得到 relicSolved 和 ryEraOn");
  const c = { store: { get: (k, d) => (k in mem ? mem[k] : d) }, String, Object };
  vm.createContext(c); vm.runInContext(lines[i] + "\n" + lines[j] + ";this.ryEraOn=ryEraOn;", c);
  return c.ryEraOn;
}

test("ryEraOn：目前朝代解開過珍品才回朝代代號；別朝的不算；ryFx 關掉回空字串；存檔壞掉不丟錯", () => {
  assert.equal(ry({})(), "", "什麼都沒解開");
  assert.equal(ry({ era: "tang", relicSolved: { tang_cup: { at: 1 } } })(), "tang", "唐朝解開過唐朝的珍品");
  assert.equal(ry({ era: "tang", relicSolved: { song_bowl: { at: 1 } } })(), "", "解開的是宋朝的，唐朝不算");
  assert.equal(ry({ relicSolved: { classic_brush: { at: 1 } } })(), "classic", "沒選朝代＝古風（classic）");
  assert.equal(ry({ era: "tang", relicSolved: { tangx_cup: { at: 1 } } })(), "", "開頭要是「朝代代號＋底線」，tangx 不算 tang");
  assert.equal(ry({ era: "tang", relicSolved: { tang_cup: { at: 1 } }, ryFx: false })(), "", "設定關掉就不出");
  assert.equal(ry({ relicSolved: { tang_cup: 1 } })("tang"), "tang", "可以指定要問哪一朝");
  for (const bad of [null, "x", 3, []]) assert.equal(ry({ era: "tang", relicSolved: bad })(), "", "存檔壞掉（" + JSON.stringify(bad) + "）當沒解開");
});

/* kaijuFx 抽出來（到下一個頂層宣告為止），加一個能記 classList、insertAdjacentHTML 的假元素 */
function kit(ryVal) {
  const a = BOARD.indexOf("function kaijuFx("), m = /\n(?:function |const |let |\/\*)/.exec(BOARD.slice(a + 10)), b = m ? a + 10 + m.index : -1;
  assert.ok(a > 0 && b > a, "抓得到整個 kaijuFx");
  const shown = [], svg = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 330 }) };
  const mkEl = () => { const el = { style: {}, className: "", innerHTML: "", cls: [], remove() { } }; el.classList = { add: k => el.cls.push(k) }; el.insertAdjacentHTML = (w, h) => { el.innerHTML = w === "afterbegin" ? h + el.innerHTML : el.innerHTML + h }; return el };
  const c = {
    store: { get: (k, d) => d }, focusOn: () => false, fxBusy: () => false, fxHost: s => s, loadKaiju() { }, vibrate() { }, withAudio() { }, KJ_GLY: null,
    setTimeout: () => 0, Math, JSON, String,
    document: { querySelectorAll: () => [], createElement: mkEl, body: { append: d => shown.push(d) } }
  };
  if (ryVal !== undefined) c.ryEraOn = () => ryVal;
  vm.createContext(c); vm.runInContext(BOARD.slice(a, b) + ";this.kaijuFx=kaijuFx;", c);
  c.kaijuFx(svg, "r", 0);
  assert.equal(shown.length, 1, "有播開局特效");
  return shown[0];
}

test("kaijuFx：這朝解開過珍品＝多一圈 .ryg 光和「🏺 珍品靈韻」小字，元素加 .ry；沒解開、沒有 ryEraOn 都跟原本一樣", () => {
  const on = kit("tang");
  assert.deepEqual(on.cls, ["ry"]);
  assert.match(on.innerHTML, /^<i class="ryg"><\/i><i class="band">/, "光圈放在最底層（最先畫）");
  assert.match(on.innerHTML, /<em class="ryc">🏺 珍品靈韻<\/em>$/, "小字放最後");
  assert.match(on.innerHTML, /紅先/, "原本的「紅先」照樣在");
  for (const v of ["", undefined]) {
    const off = kit(v);
    assert.deepEqual(off.cls, [], "沒有 .ry：" + v);
    assert.doesNotMatch(off.innerHTML, /ryg|ryc|靈韻/, "沒有靈韻：" + v);
    assert.match(off.innerHTML, /^<i class="band"><\/i>/, "跟原本一樣從 band 開始");
  }
});

test("〔原始碼〕設定頁有「珍品靈韻」開關（ryFx，預設開）；m.css 有 .ryg、.ryc 樣式，減少動態時縮短；英文字典有新字串；沒有行內 // 註解", () => {
  const SET = rd("xiangqi-db/m/05-settings.js"), CSS = rd("xiangqi-db/m.css"), I18N = rd("xiangqi-db/m/07i18n.js");
  assert.match(SET, /tg\("ryFx","珍品靈韻","解開一件珍品藏局後，同一朝代的對局開局多一道光"\)/);
  assert.match(SET, /store\.get\(k,k!=="mvSound"&&k!=="mvConfirm"\)/, "開關預設開（只有 mvSound、mvConfirm 預設關）");
  assert.match(CSS, /\.kjfx \.ryg\{[^}]*animation:kjry/); assert.match(CSS, /\.kjfx \.ryc\{[^}]*animation:kjryc/);
  assert.match(CSS, /@keyframes kjry\{/); assert.match(CSS, /@keyframes kjryc\{/);
  assert.match(CSS, /prefers-reduced-motion:reduce\)\{[^}]*\.kjfx \.ryg,\.kjfx \.ryc\{animation-duration:\.01s\}/);
  for (const k of ["珍品靈韻", "🏺 珍品靈韻", "解開一件珍品藏局後，同一朝代的對局開局多一道光"]) assert.ok(I18N.includes(JSON.stringify(k) + ":"), "英文字典有 " + k);
  for (const [n, s] of [["07-legend.js", LEG], ["01-board.js", BOARD]]) {
    const ln = s.split("\n").find(l => l.includes("ryEraOn"));
    assert.ok(ln && !/[^:"'\\]\/\/(?![^"'`]*["'`])/.test(ln.replace(/https?:\/\/\S+/g, "")), n + " 那一行沒有行內 // 註解");
  }
});

test("真的資料：relics.json 每件珍品的 id 都是「朝代代號＋底線」開頭（ryEraOn 靠這個判斷）", () => {
  const j = JSON.parse(rd("xiangqi-lab/site/data/relics/relics.json"));
  let n = 0;
  for (const [era, list] of Object.entries(j)) for (const x of list) { assert.ok(String(x.id).startsWith(era + "_"), era + "：" + x.id); n++ }
  assert.ok(n >= 100, "至少 100 件（實際 " + n + "）");
});
