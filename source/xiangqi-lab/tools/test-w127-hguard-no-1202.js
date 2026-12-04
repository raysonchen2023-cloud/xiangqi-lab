"use strict";
/* W127（第 22 輪 0420 嚴格複核，W147 其中一項）：仕角炮第 4 課（advisor_corner_04/a）「跳一匹馬，把中兵保護好」走了別的棋，
   回饋寫「跳一匹能保護中兵的馬（三路或七路的正馬）」。但這一盤仕角炮已經平到六路（d2），七路的馬跳到 c2 以後，往中兵（e3）的馬腿 d2
   正好被自己的仕角炮塞住，護不到中兵（建置只收馬二進三；照說的跳馬二進七反而丟兵）。過宮炮第 4 課（cross_palace_04/a）炮也在六路，同樣問題。
   修法：07z9-school.js 的 oscHgNo 看真的盤面，只有一匹護得到、另一匹的馬腿被自己的子塞住時，改說只有哪一匹護得到、哪顆子塞住哪一匹；
   兩匹都護得到（中炮第 4 課等）照舊用原本的說法。用 vm 跑真的 oscHgNo＋真的 core.js＋真的課程資料。 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), SITE = path.join(__dirname, "..", "site");
const SCH = fs.readFileSync(path.join(M, "07z9-school.js"), "utf8").replace(/\r\n/g, "\n");
const C = require(path.join(SITE, "core.js"));
const OS = path.join(SITE, "data", "opening-school");
const OLD = "這步不算壞，但這一課先練：跳一匹能保護中兵的馬（三路或七路的正馬）。";

function load() {
  const i = SCH.indexOf("const OSC_HG_NO="), j = SCH.indexOf("\n", SCH.indexOf("function oscHgNo(", i));
  assert.ok(i >= 0 && j > i, "07z9-school.js 要有 OSC_HG_NO 和 oscHgNo");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(SCH.slice(i, j) + "\nthis.oscHgNo=oscHgNo;this.OSC_HG_NO=OSC_HG_NO;", ctx);
  return ctx;
}
/* 照 oscPlay 的 run()：從開局走 pre，回傳盤面、輪到誰、第一個走子節點（root 是選擇題就往下一層） */
function lesson(sid, n, id) {
  const j = JSON.parse(fs.readFileSync(path.join(OS, sid + ".json"), "utf8")), ex = j.lessons.find(x => x.n === n).ex.find(x => x.id === id);
  let b = C.parseFen(C.START.split(" ")[0]), me = "r";
  for (const u of ex.pre || []) { b = C.make(b, C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2))); me = C.opp(me) }
  let N = ex.root; while (N && N.k !== "mv") N = N.n;
  return { b, me, N };
}

test("仕角炮第 4 課 a：回饋改說只有三路的馬護得到，七路的馬腿被自己六路的炮塞住", () => {
  const X = load(), { b, me, N } = lesson("advisor_corner", 4, "a");
  assert.equal(N.no, OLD, "資料還是共用說法（修在程式端，不改資料）");
  assert.equal(X.OSC_HG_NO, OLD);
  assert.deepEqual(Object.keys(N.ok), ["h0g2"], "建置只收馬二進三");
  assert.equal(b[C.parseSq("d2")], "C", "前提：仕角炮在 d2，正是 c2 馬往 e3 的馬腿");
  const r = X.oscHgNo(C, N, b, me, s => "EN:" + s);
  assert.ok(r, "要換掉不精確的說法");
  assert.doesNotMatch(r.zh, /三路或七路/);
  assert.match(r.zh, /只有三路的馬（傌二進三）護得到/);
  assert.match(r.zh, /七路的馬.*馬腿被你自己六路的炮塞住/);
  assert.match(r.en, /guards your central Soldier\. Here only the Horse on file 3 \(EN:傌二進三\)/);
  assert.match(r.en, /file 7 .*blocked by your own Cannon on file 6/);
});

test("過宮炮第 4 課 a：炮也在六路，同樣改成精確說法", () => {
  const X = load(), { b, me, N } = lesson("cross_palace", 4, "a");
  assert.equal(N.no, OLD);
  const r = X.oscHgNo(C, N, b, me);
  assert.ok(r); assert.match(r.zh, /只有三路的馬（傌二進三）護得到/); assert.match(r.zh, /六路的炮塞住/);
});

test("兩匹馬都護得到（中炮第 4 課 b）：照舊用原本「三路或七路」的說法", () => {
  const X = load(), { b, me, N } = lesson("central", 4, "b");
  assert.equal(N.no, OLD); assert.deepEqual(Object.keys(N.ok).sort(), ["b0c2", "h0g2"]);
  assert.equal(X.oscHgNo(C, N, b, me), null);
});

test("別的說法、或少的那一匹不是被自己的子塞住馬腿：不改", () => {
  const X = load(); let b = C.parseFen(C.START.split(" ")[0]);
  b = C.make(b, C.parseSq("b2"), C.parseSq("d2"));
  assert.equal(X.oscHgNo(C, { k: "mv", no: "別的說法", ok: { h0g2: {} } }, b, "r"), null, "不是共用說法不動");
  const b2 = C.parseFen(C.START.split(" ")[0]);
  assert.equal(X.oscHgNo(C, { k: "mv", no: OLD, ok: { h0g2: {} } }, b2, "r"), null, "d2 沒有子：說不出原因就不改");
  assert.equal(X.oscHgNo(C, null, b, "r"), null);
});

test("執黑鏡像：右炮平到 f7（黑方的六路）塞住 g7 馬往中卒的馬腿，只有三路（馬2進3）護得到", () => {
  const X = load(); let b = C.parseFen(C.START.split(" ")[0]);
  b = C.make(b, C.parseSq("h7"), C.parseSq("f7"));
  const r = X.oscHgNo(C, { k: "mv", no: OLD, ok: { b9c7: {} } }, b, "b");
  assert.ok(r); assert.match(r.zh, /只有三路的馬（馬2進3）護得到/); assert.match(r.zh, /七路的馬.*自己六路的砲塞住/); assert.match(r.zh, /中卒/);
});

test("〔原始碼〕上課頁「不是這一課要練的」那一支先問 oscHgNo", () => {
  assert.match(SCH, /stat\("✋ "\+cn\);const hg=oscHgNo\(C,N,b,side,mv\);note\(`\$\{hg\?oscL\(hg\.zh,hg\.en\):N\.no\?oscT\(N\.no\)/);
});
