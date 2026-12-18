// 12/18 W346（玩法盤查 PA058）掌門盤＋十州順風：07z9b 包住 zmStart，每次點「挑戰掌門」都重寫 zmCur.jw，
//   接回同一盤時被改成「回來那一刻」的風向：開局順風、隔天不順風時回來贏只給 30（應該 45）；反過來不順風開局、順風時點回來贏拿 45。
//   修法：07z9b 包 zmStart 那一層只在這一盤還沒有風向紀錄時才記；zmStart 自己在真的開新的一盤（jStart 回呼 fresh）才記 jw，接回原本那盤照開局的紀錄（zmCurOpen）。
// 驗法：原文取出 07z9-school.js 的 zmStart、zmCurOpen 與 07z9b 的 jhWindMark、jhWindAt 和包裝那一段，jStart 改成馬上回呼。
// 用法：node source/run-tests.js test-zm-wind-resume-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SCH = rd("xiangqi-db/m/07z9-school.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
const ZM = cut(SCH, "function zmStart(", "\n/* 12/16 W486") + "\n" + cut(SCH, "function zmCurOpen(", "catch(e){}}") + "catch(e){}}";
const MARK = cut(JH, "function jhWindMark(", "\n") + "\n" + cut(JH, "function jhWindAt(", "\n");
const WRAP = jh => cut(jh, "function jhWindAt(", "\n/* ---------- W48").replace(/^function jhWindAt\([^\n]*\n/, "");
const NEWW = "if(jhWindAt(m)===undefined)jhWindMark(m);";
function load(wrap) {
  const mem = {}, g = { wind: true, fresh: true,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    ptyGet: () => ({ look: "c1" }), PTY: { has: () => true }, OSC: { zmRlv: () => 3, mst: () => null }, zmGet: () => ({}), zmArgs: () => ({}),
    toast() {}, oscL: a => a, zmSay: () => "", location: { hash: "" }, setTimeout() {} };
  g.jhWindOn = () => g.wind;
  g.jStart = (j, b, cb) => cb(g.fresh);
  vm.createContext(g); vm.runInContext(ZM + "\n" + MARK + "\n" + wrap + "\nthis.go=m=>zmStart(m);this.at=jhWindAt;", g); return { g, mem };
}
const M = { id: "zm_central", sid: "central" };
test("順風時開局，隔天不順風點回同一盤：結算照開局那一刻（順風）", () => {
  const { g, mem } = load(WRAP(JH));
  g.wind = true; g.fresh = true; g.go(M); assert.equal(mem.zmCur.jw, 1);
  g.wind = false; g.fresh = false; g.go(M);
  assert.equal(mem.zmCur.jw, 1); assert.equal(g.at(M), true);
});
test("不順風開局，順風時點回來：照舊不算順風；真的開新的一盤才照新的風向", () => {
  const { g, mem } = load(WRAP(JH));
  g.wind = false; g.fresh = true; g.go(M); assert.equal(mem.zmCur.jw, 0);
  g.wind = true; g.fresh = false; g.go(M); assert.equal(g.at(M), false);
  g.fresh = true; g.go(M); assert.equal(g.at(M), true);
});
test("改壞驗證：包裝那一層改回每次都記，接回同一盤時風向被改成回來那一刻", () => {
  const w = WRAP(JH); assert.equal(w.split(NEWW).length, 2, "改後的寫法要剛好一處");
  const { g } = load(w.replace(NEWW, "jhWindMark(m);"));
  g.wind = true; g.fresh = true; g.go(M);
  g.wind = false; g.fresh = false; g.go(M);
  console.log("  改壞後接回那盤算不算順風＝" + g.at(M)); assert.equal(g.at(M), false);
});
