// YS-3D-1222 一手千秋・3D 戰棋（赤壁）：規則核心 07g5-yswar.js 真的跑，不看畫面。
// 五級 × 兩條路 × 三種承接（沒打長坂／先護左渡／先救右路）都要有解；上一級的打法搬到下一級不能照樣贏；非法操作、撤回、戰報、東風節奏、蹩腳獎勵。
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path"), fs = require("fs");
const M = path.join(__dirname, "../../xiangqi-db/m"), YW = require(path.join(M, "07g5-yswar.js"));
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

test("接線：m.html 三個檔都有引入，網址 #/battle/ys3d/N 走得到；規則檔不用亂數和時間", () => {
  const h = fs.readFileSync(path.join(M, "../m.html"), "utf8"); for (const f of ["07g5-yswar", "07g6-yswar3d", "07g7-yswarui"]) assert.ok(h.includes("m/" + f + ".js"), f);
  assert.match(fs.readFileSync(path.join(M, "07g-battle.js"), "utf8"), /"ys3d"/); assert.doesNotMatch(fs.readFileSync(path.join(M, "07g5-yswar.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), /Math\.random|Date\.|performance/) });
