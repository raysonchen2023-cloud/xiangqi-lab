// YS-3D-1222 一手千秋・3D 戰棋（長坂、赤壁、定軍山）：規則核心 07g5-yswar.js、07g5b-yswar2.js 真的跑，不看畫面。
// 五級 × 兩條路 × 三種承接（沒打長坂／先護左渡／先救右路）都要有解；上一級的打法搬到下一級不能照樣贏；非法操作、撤回、戰報、東風節奏、蹩腳獎勵。
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path"), fs = require("fs");
const M = path.join(__dirname, "../../xiangqi-db/m"), YW = require(path.join(M, "07g5b-yswar2.js"));   /* 這一檔會先載 07g5，再加長坂、定軍山 */
// 走法寫法：zy18＝周瑜到 (1,8)；L123＝連舟（直列、往下、3 格）；F1＝摺第 1 道岸；S31＝火箭打 (3,1)；W＝東風；E＝結束回合。前面的數字是第幾回合贏
const R = {
  "0-shot": "4 L033 F1 E L123 zy18 E hg17 L112 E S31",
  "0-ram": "5 L013 E L122 F1 E zy76 L032 E zy59 L103 E L102 W E",
  "00shot": "4 L033 F1 E L122 zy18 E hg17 L112 E S31",
  "00ram": "5 L013 E L122 F1 E zy76 L032 E zy59 L103 E L102 W E",
  "01shot": "4 L033 F1 E L123 zy18 E hg17 L112 E S31",
  "01ram": "5 L013 E L122 F1 E zy76 L032 E zy59 L103 E L102 W E",
  "1-shot": "4 L033 F1 E L123 zy18 E hg17 L112 E S31",
  "1-ram": "5 L013 E L122 F1 E zy76 L032 E zy59 L103 E L102 W E",
  "10shot": "4 L033 F1 E L122 zy18 E hg17 L112 E S31",
  "10ram": "5 L013 E L122 F1 E zy76 L032 E zy59 L103 E L102 W E",
  "11shot": "4 L033 F1 E L123 zy18 E hg17 L112 E S31",
  "11ram": "5 L013 E L122 F1 E zy76 L032 E zy59 L103 E L102 W E",
  "2-shot": "4 L033 F1 E L123 zy18 E hg17 L113 E S41 E",
  "2-ram": "6 L013 E L122 F1 E L131 E zy69 L103 E L102 W E E",
  "20shot": "4 L033 F1 E L122 zy18 E hg17 L113 E S41 E",
  "20ram": "5 L113 E L122 F1 E L133 E L103 E L102 W",
  "21shot": "4 L033 F1 E L123 zy18 E hg17 L113 E S41 E",
  "21ram": "6 L013 E L122 F1 E L131 E zy69 L103 E L102 W E E",
  "3-shot": "4 L033 E L123 F1 E L012 hg27 E L011 S31",
  "3-ram": "6 L013 F1 E L122 zy76 E L033 zy59 E zy69 L103 E L102 W E E",
  "30shot": "4 L103 E L022 F1 E L132 hg28 E hg38 S31",
  "30ram": "6 L013 F1 E L122 zy76 E L033 zy59 E zy69 L103 E L102 W E E",
  "31shot": "4 L033 E L123 F1 E L012 hg27 E L011 S31",
  "31ram": "6 L013 F1 E L122 zy76 E L033 zy59 E zy69 L103 E L102 W E E",
  "4-shot": "6 ls68 L033 E L123 zy07 E hg19 hg69 E zy08 S61 E E W",
  "4-ram": "6 L013 E L122 F1 E zy76 L032 E zy58 L103 E zy59 L102 E W",
  "40shot": "6 ls68 L033 E L122 zy07 E hg19 hg69 E zy08 S61 E E W",
  "40ram": "6 L013 E L122 F1 E zy76 L032 E zy58 L103 E zy59 L102 E W",
  "41shot": "6 ls68 L033 E L123 zy07 E hg19 hg69 E zy08 S61 E E W",
  "41ram": "6 L013 E L122 F1 E zy76 L032 E zy58 L103 E zy59 L102 E W",
};
const dec = z => z === "W" ? { k: "wind", u: "zy" } : z[0] === "L" ? { k: "link", u: "zy", ax: +z[1], d: +z[2], n: +z[3] } : z[0] === "F" ? { k: "fold", u: "ls", i: +z[1] } : z[0] === "S" ? { k: "shot", u: "hg", x: +z[1], y: +z[2] } : { k: "mv", u: z.slice(0, 2), x: +z[2], y: +z[3] };
function replay(l, carry, line) { let S = YW.init("chibi", l, carry); const ev = [];
  for (const z of line.split(" ").slice(1)) { const r = z === "E" ? YW.end(S) : YW.act(S, dec(z)); if (!r.accepted) return { S, ev, bad: z }; S = r.after; ev.push(...r.ev) }
  return { S, ev } }
const carryOf = c => c === "-" ? null : { side: +c };

test("赤壁五級 × 兩條路 × 三種承接：30 條都贏，回合數沒有多算，戰報跟實際一樣", () => {
  const ks = Object.keys(R); assert.equal(ks.length, 30);
  for (const k of ks) { const l = +k[0], g = k.slice(2), { S, bad } = replay(l, carryOf(k[1]), R[k]); assert.equal(bad, undefined, k + " 走不動：" + bad); assert.equal(S.end, "win", k);
    assert.equal(S.turn, +R[k].split(" ")[0], k + " 的回合數"); assert.ok(S.turn <= S.N, k);
    const o = YW.out(S); assert.equal(o.route, g, k); assert.equal(o.first, g === "shot" ? "nb" : "sb", k + " 先救哪邊");
    if (g === "ram") { assert.equal(o.oil, false, k + " 火油船撞掉了，不能還有火油"); assert.equal(o.sb, "used"); assert.ok(o.sbSaved) } else assert.ok(o.hg, k + " 黃蓋還在") } });

test("上一級的打法不能原封不動搬到下一級（入局→破陣→國手→千秋）", () => {
  for (const [a, b] of [[1, 2], [2, 3], [3, 4], [1, 3], [1, 4], [2, 4]]) for (const g of ["shot", "ram"]) { const { S, bad } = replay(b, null, R[a + "-" + g]); assert.ok(bad || S.end !== "win", `${a}→${b} ${g} 照搬也贏`) } });

test("千秋：旗艦蒙濕牛皮，東風只在第 3、6、9 回合能放；其他級隨時能放", () => {
  const S = YW.init("chibi", 4); assert.equal(S.gust, 3);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(t => YW.windOk({ ...S, turn: t })), [3, 6, 9]);
  assert.equal(YW.windOk(YW.init("chibi", 1)), true);
  const { ev } = replay(4, null, R["4-shot"]); assert.ok(ev.some(e => e.t === "skill" && e.s === "wind"), "千秋一定要用到東風") });

test("破陣：快船被蹩腳就撲空，下一回合多一手；用完就沒有了", () => {
  const S = YW.init("chibi", 2), k = S.B.find(b => b.t === "skiff"), i = S.I.find(z => z.id === k.id); assert.ok(k && i, "要有快船和它的預告");
  const Z = YW.cp(S), b = Z.B.find(q => q.id === "o2"); b.x = k.x + i.a; b.y = k.y + i.b; assert.equal(YW.threats(Z).find(t => t.id === k.id).blocked, true);
  const r = YW.end(Z); assert.ok(r.ev.some(e => e.t === "legged" && e.id === k.id)); assert.equal(r.after.ap, 3); assert.equal(YW.end(r.after).after.ap <= 3, true); assert.equal(r.after.bonus, 0) });

test("非法操作原封不動退回、不扣手；舊狀態不被改（撤回＝留舊狀態）；同一局同一手結果一樣", () => {
  const S = YW.init("chibi", 1), J = JSON.stringify(S), bad = YW.act(S, { k: "mv", u: "zy", x: 0, y: 0 }); assert.equal(bad.accepted, false); assert.equal(JSON.stringify(bad.after), J);
  for (const a of YW.acts(S)) { const p = YW.act(S, a), q = YW.act(S, a); assert.ok(p.accepted); assert.equal(p.after.ap, S.ap - 1); assert.equal(JSON.stringify(p), JSON.stringify(q)) } assert.equal(JSON.stringify(S), J) });

test("入局第一回合：魯肅跳 (2,8) 能摺北灘、跳 (6,8) 能摺東灘；馬腳被擋就不能跳", () => {
  const S = YW.init("chibi", 1), l = S.U.find(u => u.id === "ls"); assert.deepEqual([l.x, l.y], [4, 9]);
  for (const [x, i] of [[2, 0], [6, 2]]) { const r = YW.act(S, { k: "mv", u: "ls", x, y: 8 }); assert.ok(r.accepted, "跳 " + x); assert.ok(YW.act(r.after, { k: "fold", u: "ls", i }).accepted, "摺 " + i) }
  const Z = YW.cp(S); Z.U.find(u => u.id === "zy").x = 5; Z.U.find(u => u.id === "zy").y = 9; assert.ok(!YW.acts(Z).some(a => a.k === "mv" && a.u === "ls" && a.x === 6), "右邊馬腳有人") });

test("長坂的結果接到赤壁：護左渡＝北船近一格，救右路＝魯肅多摺一次；沒打過＝預設局面", () => {
  const a = YW.init("chibi", 1), b = YW.init("chibi", 1, { side: 0 }), c = YW.init("chibi", 1, { side: 1 }), nb = S => S.B.find(z => z.id === "nb").y; assert.equal(nb(b), nb(a) + 1); assert.equal(c.foldN, a.foldN + 1); assert.equal(nb(c), nb(a)); assert.equal(b.foldN, a.foldN) });

test("什麼都不做會輸，而且輸在說得出來的原因", () => { for (let l = 0; l < 5; l++) { let S = YW.init("chibi", l); for (let t = 0; t < 12 && !S.end; t++) S = YW.end(S).after; assert.equal(S.end, "lose"); assert.ok(["boats", "time", "hero"].includes(S.why)) } });

test("接線：m.html 五個檔都有引入，網址 #/battle/ys3d/N 走得到；規則檔不用亂數和時間", () => {
  const h = fs.readFileSync(path.join(M, "../m.html"), "utf8"); for (const f of ["07g5-yswar", "07g5b-yswar2", "07g6b-yswartx", "07g6-yswar3d", "07g7-yswarui"]) assert.ok(h.includes("m/" + f + ".js"), f);
  assert.match(fs.readFileSync(path.join(M, "07g-battle.js"), "utf8"), /"ys3d"/); assert.doesNotMatch(fs.readFileSync(path.join(M, "07g5-yswar.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), /Math\.random|Date\.|performance/) });

/* ── 長坂、定軍山 ── 走法寫法：棋子代號＋到哪一格；roar 喝、dash 衝、cut 斷橋、bow 定軍箭、fold 摺、lure 疑兵；E＝結束回合 */
const R2 = {
  "changban0vil": "6 zhf15 zhf05 E zhy75 roar0 E dash720 zhy53 E zhy65 zhy46 E zhf45 zhy58 E zhf48 cut",
  "changban0dou": "6 zhy62 zhy81 E zhf15 zhy73 E zhy65 roar0 E zhy46 zhy58 E zhf45 zhf46 E zhf48 cut",
  "changban1vil": "6 roar0 zhf15 E zhy75 dash720 E zhy53 zhy34 E zhf45 zhy46 E zhy58 zhf48 E cut",
  "changban1dou": "6 zhy75 dash720 E zhf15 zhy84 E zhf13 zhy65 E zhy46 zhy58 E zhf15 zhf45 E zhf48 cut",
  "changban2vil": "8 zhf15 zhy62 E zhy81 dash842 E zhf25 zhy65 E roar1 dash453 E dash472 zhy68 E zhf45 zhf48 E E cut",
  "changban2dou": "7 zhf15 zhy62 E zhy81 dash842 E zhy65 zhy46 E zhf13 zhy58 E roar2 zhf43 E zhf48 E cut",
  "changban3vil": "6 zhf15 zhy33 E zhf14 dash731 E zhy81 zhy73 zhy54 E roar1 zhf44 zhy46 E zhy58 zhf48 E cut",
  "changban3dou": "5 zhf15 zhy62 E roar0 zhy81 zhy73 E zhf25 zhy65 zhy86 E zhf45 zhy78 E zhf48 cut",
  "changban4vil": "6 zhf15 zhy62 E zhf13 zhy81 zhy73 E zhy54 dash343 E zhf43 zhy46 E roar2 zhy58 zhf48 E cut",
  "changban4dou": "9 zhf15 zhy62 E zhf12 zhy81 zhy62 E zhy54 zhy46 zhy58 E zhf15 zhf45 E zhf48 E zhf47 zhy39 zhf48 E zhf68 roar0 zhf48 E zhf49 roar0 zhf48 E zhy58 cut",
  "dingjun0high": "4 hz08 hz01 E fz46 fz25 E fold0 bow41 E bow41",
  "dingjun0lure": "4 hz45 fz46 E lure bow43 E bow44 hz05 E bow45",
  "dingjun1high": "4 hz08 hz01 E fz46 fz25 E fold0 bow41 E bow41",
  "dingjun1lure": "4 hz45 fz46 E lure bow43 E bow44 hz05 E bow45",
  "dingjun2lure": "4 hz43 hz23 E lure bow53 hz24 E hz54 bow53 E lure bow53",
  "dingjun2high": "4 hz43 hz23 E lure bow53 hz26 E hz56 bow53 E fold1 bow52",
  "dingjun3lure": "4 hz44 fz46 E lure bow43 E bow43 hz04 E hz05 bow45",
  "dingjun3high": "5 hz08 fz37 E hz01 fz25 E bow21 fold0 E fz44 bow41 E bow41",
  "dingjun4lure": "6 hz08 hz02 E fz46 bow01 E hz01 fz27 fold0 E fz15 bow41 E fz34 fz46 E lure hz41 bow43",
  "dingjun4high": "6 hz08 hz02 E fz46 bow01 E hz01 fz25 fold0 E fz44 bow41 E fz63 fz51 E bow41",
};
const NM = { mv: a => a.u + a.x + a.y, roar: a => "roar" + a.d, dash: a => "dash" + a.x + a.y + a.d, cut: () => "cut", bow: a => "bow" + a.x + a.y, fold: a => "fold" + a.i, lure: () => "lure", ally: a => "ally" + a.x + a.y };
function replay2(b, l, line, carry) { let S = YW.init(b, l, carry || null);
  for (const z of line.split(" ").slice(1)) { let r; if (z === "E") r = YW.end(S); else { const a = YW.acts(S).find(q => NM[q.k](q) === z); if (!a) return { S, bad: z }; r = YW.act(S, a) } if (!r.accepted) return { S, bad: z }; S = r.after }
  return { S } }

test("長坂、定軍山五級 × 兩條路：20 條都贏，回合數對，戰報記的路線就是走的那條", () => {
  const ks = Object.keys(R2); assert.equal(ks.length, 20);
  for (const k of ks) { const [, b, l, g] = /^([a-z]+)(\d)([a-z]+)$/.exec(k), { S, bad } = replay2(b, +l, R2[k]); assert.equal(bad, undefined, k + " 走不動：" + bad); assert.equal(S.end, "win", k); assert.equal(S.turn, +R2[k].split(" ")[0], k); assert.ok(S.turn <= S.N, k);
    if (b === "dingjun") assert.equal(YW.out(S).route, g, k) } });

test("長坂、定軍山：入局以上，上一級的打法不能照搬到下一級", () => {
  for (const k of Object.keys(R2)) { const [, b, l, g] = /^([a-z]+)(\d)([a-z]+)$/.exec(k); if (l === "0") continue; for (let m = +l + 1; m < 5; m++) { const { S, bad } = replay2(b, m, R2[k]); assert.ok(bad || S.end !== "win", `${b} ${l}→${m} ${g} 照搬也贏`) } } });

test("定軍山：平地的箭射不進營寨，上了高地才行；長坂入局起追兵壓在北橋頭就斷不了橋", () => {
  const S = YW.init("dingjun", 0), h = S.U.find(u => u.id === "hz"), can = Z => YW.acts(Z).some(a => a.k === "bow" && a.x === 4 && a.y === 1); h.x = 1; h.y = 1; assert.equal(can(S), false, "平地"); S.T[1 * 9 + 1] = "^"; assert.equal(can(S), true, "高地");
  for (const l of [0, 1, 2]) { const Z = YW.init("changban", l), P = i => Z.U.find(u => u.id === i); Object.assign(P("zhf"), { x: 4, y: 8 }); Object.assign(P("zhy"), { x: 3, y: 8 }); Z.saved.vil = 1; Z.U = Z.U.filter(u => u.s === "r" && !u.npc); const cut = () => YW.acts(Z).some(a => a.k === "cut");
    assert.equal(cut(), true, "沒人壓著"); Z.U.push({ id: "c9", s: "b", mv: "cav", x: 4, y: 4, hp: 1 }); assert.equal(cut(), l === 0, "第 " + l + " 級，騎兵在 (4,4)") } });

test("長坂千秋：只搬人、不放招的 3 回合捷徑走不通；赤壁千秋火燒完會說這一局燒不到旗艦", () => {
  let S = YW.init("changban", 4); const go = a => { const r = a ? YW.act(S, a) : YW.end(S); S = r.after; return r.accepted }, mv = (u, x, y) => go({ k: "mv", u, x, y });
  assert.ok(mv("zhy", 6, 2) && mv("zhf", 4, 8) && go() && mv("zhy", 8, 1) && mv("zhy", 7, 3)); mv("zhy", 6, 5); go(); mv("zhy", 4, 6); mv("zhy", 3, 8); go({ k: "cut", u: "zhf" }); assert.notEqual(S.end, "win");
  const Z = YW.init("chibi", 4), stuck = YW.M.chibi.stuck; assert.equal(stuck(Z), false, "開局"); Z.combo = 0; assert.equal(stuck(Z), true, "濕牛皮、東風放掉");
  const Q = YW.init("chibi", 1); Q.fired = 1; assert.equal(stuck(Q), false, "火油船還在"); Q.B = Q.B.filter(b => b.id !== "sb"); assert.equal(stuck(Q), true, "火箭、火油都沒了") });

test("赤壁的結果接到定軍山：黃蓋還在＝有援手，南船撞掉＝識風；沒打過兩樣都沒有，五級照樣有解", () => {
  for (const [c, ally, sight] of [[null, 0, 0], [{ hg: true, sb: "kept" }, 1, 0], [{ hg: false, sb: "used" }, 0, 1]]) for (let l = 0; l < 5; l++) { const S = YW.init("dingjun", l, c); assert.equal(S.ally, ally); assert.equal(S.sight, sight);
    for (const g of ["high", "lure"]) assert.equal(replay2("dingjun", l, R2["dingjun" + l + g], c).S.end, "win", `${l} ${g} ${JSON.stringify(c)}`) }
  const a = YW.out(replay(1, null, R["1-shot"]).S), b = YW.out(replay(1, null, R["1-ram"]).S); assert.equal(YW.init("dingjun", 1, a).ally, 1, "北線打完接得到援手"); assert.equal(YW.init("dingjun", 1, b).sight, 1, "南線打完接得到識風") });

test("長坂、定軍山：放著不管會輸；一手只扣一手、舊狀態不被改", () => {
  for (const b of ["changban", "dingjun"]) for (let l = 0; l < 5; l++) { let S = YW.init(b, l); const J = JSON.stringify(S); for (const a of YW.acts(S)) { const r = YW.act(S, a); assert.ok(r.accepted); assert.equal(r.after.ap, S.ap - 1) } assert.equal(JSON.stringify(S), J);
    for (let t = 0; t < 14 && !S.end; t++) S = YW.end(S).after; assert.equal(S.end, "lose", b + l); assert.ok(S.why, b + l) } });
