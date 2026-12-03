/* W168（開發者 12/2 選單：古戰場「棋子冒人名＋吃子旁白」，先試邯鄲 qin_9、虎牢 tang_1、澶淵 song_1）：
   用真的 core.js 走子、真的 data/canju/battles2.json 盤面跑 m/07g2-bcst.js：名牌放得上起始子、跟著子走、吃子說對的旁白、
   讓子重播冪等、守城中斷接續讀回名牌、過關多一句結局；07-legend.js relay 的掛點、m.html 的載入順序也核對。
   用法 node --test xiangqi-lab/tools/test-w168-bcst-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const SITE = [path.join(__dirname, "..", "site"), ROOT].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json"))) || ROOT;
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(ROOT, "core.js")].find((f) => fs.existsSync(f));
const XQ = require(CORE), B = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8"));
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", f), "utf8").replace(/\r\n/g, "\n");
const SRC = M("m/07g2-bcst.js"), LEG = M("m/07-legend.js"), HTML = M("m.html");
const CARDS = Object.values(B.eras).flat(), card = (id) => CARDS.find((c) => c.id === id);

function load(src, o = {}) {
  const said = [], mem = {};
  const x = vm.createContext({
    window: { XQCore: XQ }, console, Object, Array, JSON, Math, String, setTimeout: (f) => f(),
    document: { documentElement: { lang: o.lang || "zh-Hant" }, getElementById: () => null },
    location: { hash: o.hash || "#/journey/play" }, toast: (t) => said.push(t), esc: (s) => String(s),
    store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    battleCardJ: (j) => card(String(j).split(":")[2]) || null,
    lvWatch: () => "lw", battleHold: () => "bh", battleHoldOutro: () => "城守住了！"
  });
  vm.runInContext(src || SRC, x); x.said = said; x.mem = mem; x.x = (js) => vm.runInContext(js, x); return x;
}
const sq = (s) => XQ.parseSq(s);
const startOf = (c, rm) => { if (c.play.t === "hold") return B.holds[c.play.pos].fen.split(" ")[0]; const b = XQ.parseFen(XQ.START); for (const q of rm) b[sq(q)] = null; return XQ.fen(b, "r").split(" ")[0] };
const odds = (moves, o = {}) => ({ id: o.id || "g1", journey: "bt:tang:tang_1", human: "r", start: startOf(card("tang_1"), o.rm || ["b0", "h0"]), moves, result: o.result || null });

test("三場都有冠名資料，每個名牌的起始格上真的有子（讓子五個難度拿掉的子都不放名牌）", () => {
  const x = load(), BC = x.x("BCST");
  assert.deepEqual(Object.keys(BC).sort(), ["qin_9", "song_1", "tang_1"]);
  for (const id of Object.keys(BC)) {
    const c = card(id); assert.ok(c, id); const cs = BC[id];
    const rms = c.play.t === "odds" ? B.odds[c.play.bk].rm : [[]];
    for (const rm of rms) { const b = XQ.parseFen(startOf(c, rm)); for (const q of Object.keys(cs.p)) assert.ok(b[sq(q)], `${id} ${q} 沒有子（讓 ${rm}）`) }
    for (const k of ["cap", "lost"]) for (const q of Object.keys(cs[k])) assert.ok(cs.p[q], `${id} ${k} ${q} 沒冠名`);
    for (const a of [cs.who, cs.end, ...Object.values(cs.p), ...Object.values(cs.cap), ...Object.values(cs.lost)]) { assert.equal(a.length, 2); assert.ok(a[0] && a[1], id + " 中英都要有") }
  }
});

test("讓子：名牌跟著子走；吃掉黑車王琬說 cap，紅俥被吃說 lost；重播同一步數不重說", () => {
  const x = load();
  /* 紅左俥 a0 走到 a8（a1～a8 沒子），黑車 a9 吃它（lost）；換一盤紅俥 a0→a8 後再吃 a9 的車（cap） */
  const m1 = { f: sq("a0"), t: sq("a8") }, m2 = { f: sq("a9"), t: sq("a8") };
  x.lvWatch(odds([]), {}); assert.equal(x.said.length, 1, "開打說一句誰對誰"); assert.match(x.said[0], /李世民/);
  x.lvWatch(odds([]), {}); assert.equal(x.said.length, 1, "同一步數不重說");
  x.lvWatch(odds([m1]), {}); assert.equal(x.said.length, 1, "沒吃子不說");
  assert.equal(x.x("BCST_S.ids[" + m1.t + "].q"), "a0", "尉遲敬德跟著俥走到 a8"); assert.equal(x.x("BCST_S.ids[" + m1.f + "]"), null);
  x.lvWatch(odds([m1, m2]), {}); assert.match(x.said.at(-1), /鼓聲震天/, "我方俥被吃");
  assert.equal(x.x("BCST_S.ids[" + m2.t + "].q"), "a9", "王琬的名牌搬到 a8");
  const y = load(), n1 = { f: sq("a0"), t: sq("a8") }, n2 = { f: sq("i9"), t: sq("i8") }, n3 = { f: sq("a8"), t: sq("a9") };
  y.lvWatch(odds([], { id: "g2" })); y.lvWatch(odds([n1, n2], { id: "g2" }));
  y.lvWatch(odds([n1, n2, n3], { id: "g2" })); assert.match(y.said.at(-1), /擒了回來/, "吃掉王琬");
  /* 悔棋＝moves 變短：照重播結果，王琬回到 a9 */
  y.lvWatch(odds([n1, n2], { id: "g2" })); assert.equal(y.x("BCST_S.ids[" + sq("a9") + "].q"), "a9");
});

test("讓子：玩家和電腦同一次 render 到也說得出來；跳很多步（重新整理、接續）不補說；贏了說結局一次", () => {
  const x = load(), a = { f: sq("a0"), t: sq("a8") }, b = { f: sq("a9"), t: sq("a8") };
  x.lvWatch(odds([], { id: "g3" })); x.lvWatch(odds([a, b], { id: "g3" })); assert.match(x.said.at(-1), /鼓聲震天/);
  const y = load(); y.lvWatch(odds([a, b, { f: sq("i0"), t: sq("i1") }], { id: "g4" })); assert.equal(y.said.length, 0, "一進來就是第 3 步：不補說");
  const z = load(), win = { w: "r" }; z.lvWatch(odds([a], { id: "g5" })); z.lvWatch(odds([a], { id: "g5", result: win })); z.lvWatch(odds([a], { id: "g5", result: win }));
  assert.equal(z.said.filter((t) => /投降/.test(t)).length, 1, "結局只說一次");
  const l = load(); l.lvWatch(odds([a], { id: "g6" })); l.lvWatch(odds([a], { id: "g6", result: { w: "b" } })); assert.ok(!l.said.some((t) => /投降/.test(t)), "輸了不說結局");
});

test("讓子：不是古戰場、沒冠名的戰役都不動作；英文版說英文", () => {
  const x = load(); x.lvWatch({ id: "p", journey: "park", start: XQ.START.split(" ")[0], moves: [] }); x.lvWatch({ id: "q", journey: "bt:han:han_1", start: XQ.START.split(" ")[0], moves: [] });
  assert.equal(x.said.length, 0); assert.equal(x.x("BCST_S"), null);
  const e = load("", { lang: "en" }); e.lvWatch(odds([])); assert.match(e.said[0], /Li Shimin/);
});

/* 守城：照 relay 的呼叫方式（同一個 step 物件、每次重畫傳盤面和上一手） */
function hold(x, id) { const c = card(id), st = { t: "relay", start: { fen: B.holds[c.play.pos].fen, turn: "b" } }; x.location.hash = "#/battle/" + id.split("_")[0] + "/0"; x.battleHold({}, "", 0, c); let b = XQ.parseFen(st.start.fen), last = null;
  const draw = () => x.bcstRelay(st, b, last), mv = (f, t) => { b = XQ.make(b, sq(f), sq(t)); last = { f: sq(f), t: sq(t) }; draw() }; return { st, draw, mv, get b() { return b } } }

test("守城邯鄲：開打說誰對誰；黑車鄭安平被紅俥吃掉說 cap；選子重畫（同盤面）不重說；名牌跟著走", () => {
  const x = load(), h = hold(x, "qin_9"); h.draw(); assert.match(x.said[0], /平原君/); h.draw(); assert.equal(x.said.length, 1);
  h.mv("e2", "e6"); assert.match(x.said.at(-1), /兩萬人投降/); assert.equal(x.x("BCST_S.ids[" + sq("e6") + "].q"), "e2", "李同的名牌到 e6");
  assert.equal(x.x("BCST_S.ids.filter(Boolean).length"), 3, "鄭安平的名牌拿掉");
});

test("守城澶淵：紅俥李繼隆被黑車吃掉沒有寫 lost 就不說；接續時從存檔讀回名牌；存檔對不上只留原位的子", () => {
  const x = load(), h = hold(x, "song_1"); h.draw(); const n = x.said.length; h.mv("a7", "a2"); assert.equal(x.said.length, n, "澶淵沒有 lost 句");
  const saved = x.mem.bcstHold; assert.equal(saved.id, "song_1"); assert.equal(saved.ids[sq("a2")].q, "a7", "存檔記著蕭撻凜在 a2");
  /* 關掉 App 再打開：新的 step 物件、盤面從存檔的局面開始 */
  const y = load(); y.mem.bcstHold = saved; const c = card("song_1"), st = { t: "relay", start: { fen: B.holds.RN.fen, turn: "b" } }; y.location.hash = "#/battle/song/0"; y.battleHold({}, "", 0, c);
  y.bcstRelay(st, XQ.parseFen(saved.fen), null); assert.equal(y.x("BCST_S.ids[" + sq("a2") + "].q"), "a7");
  const z = load(); z.mem.bcstHold = { ...saved, fen: "壞的" }; z.location.hash = "#/battle/song/0"; z.battleHold({}, "", 0, c);
  z.bcstRelay(st, XQ.parseFen(saved.fen), null); assert.equal(z.x("BCST_S.ids[" + sq("a2") + "]"), null, "對不上：被移動過的子不亂貼"); assert.equal(z.x("BCST_S.ids[" + sq("e0") + "].q"), "e0");
});

test("守城：不在古戰場頁、或這一場沒冠名，都不動作；過關句接上結局", () => {
  const x = load(), c = card("qin_9"), st = { t: "relay", start: { fen: B.holds.HD.fen, turn: "b" } };
  x.location.hash = "#/journey/x"; x.battleHold({}, "", 0, c); x.bcstRelay(st, XQ.parseFen(B.holds.HD.fen), null); assert.equal(x.said.length, 0);
  const other = CARDS.find((k) => k.play && k.play.t === "hold" && !["qin_9", "song_1"].includes(k.id)); x.location.hash = "#/battle/x/0"; x.battleHold({}, "", 0, other); x.bcstRelay(st, XQ.parseFen(B.holds.HD.fen), null); assert.equal(x.said.length, 0);
  assert.match(x.battleHoldOutro(c, true), /^城守住了！信陵君/); assert.equal(x.battleHoldOutro(other, true), "城守住了！");
});

test("名牌位置（#403 預驗：3D 遠景名牌蓋住棋子）：3D 遠景不放；拉近後名牌整塊在子的上緣之上、不壓子；2D 照舊", () => {
  const place = (src) => load(src).x("bcstPlace"), MIN = load().x("BCST_3D_MIN");
  const ok = (f) => {
    const p = { x: 100, y: 300 };
    assert.equal(f(null, 50, true), null); assert.equal(f(null, 50, false), null);
    for (const cell of [18, 24, 30, MIN - 1]) assert.equal(f(p, cell, true), null, "3D 遠景（格距 " + cell + "）不放");
    for (const cell of [MIN, 50, 70, 90]) {
      const g = f(p, cell, true), r = cell * 0.4;   /* 3D 棋子半徑約 0.4 格 */
      assert.equal(g.x, 100); assert.equal(g.ay, "-100%", "3D 以底邊對齊");
      assert.ok(g.y <= p.y - r, "名牌底邊在子的上緣（或更上面），不壓子：格距 " + cell);
    }
    const d = f(p, 36, false); assert.equal(d.ay, "-50%"); assert.ok(Math.abs(d.y - (300 - 36 * 0.62)) < 1e-9, "2D 照舊");
    /* 拉近後棋子跑出 3D 畫布（#403 第二輪：秦叔寶畫在 x 741，畫布只到 652），名牌不能浮到資訊欄上 */
    const box = { left: 0, right: 652, top: 60, bottom: 700 };
    assert.ok(f({ x: 400, y: 300 }, 61, true, box), "畫布裡照放");
    for (const q of [{ x: 741, y: 300 }, { x: -5, y: 300 }, { x: 400, y: 40 }, { x: 400, y: 720 }]) assert.equal(f(q, 61, true, box), null, "畫布外不放：" + JSON.stringify(q));
    assert.ok(f({ x: 741, y: 300 }, 36, false, box), "2D 不看畫布範圍");
  };
  ok(place());
  const bad = (a, b) => { assert.equal(SRC.split(a).length, 2, "改壞點要剛好一處：" + a); return SRC.replace(a, () => b) };
  const fails = (src) => { try { ok(place(src)); return false } catch (e) { return true } };
  assert.ok(fails(bad("if(cell<BCST_3D_MIN)return null;", "")), "改壞：遠景照放");
  assert.ok(fails(bad('return{x:p.x,y:p.y-cell*.5,ay:"-100%"}', 'return{x:p.x,y:p.y-cell*.62,ay:"-50%"}')), "改壞：3D 用 2D 的擺法（名牌下半壓到子）");
  assert.ok(fails(bad("if(box&&!(p.x>=box.left&&p.x<=box.right&&p.y>=box.top&&p.y<=box.bottom))return null;", "")), "改壞：畫布外照放");
  assert.ok(SRC.includes("const a=bcstXY(40),c=bcstXY(41),cell=") && SRC.includes("const g=bcstPlace(bcstXY(+el.dataset.sq),cell,d3,box);if(!g){el.style.display=\"none\";continue}"), "〔原始碼〕疊層每一幀都經過 bcstPlace");
  assert.ok(SRC.includes("let box=null;if(d3){try{box=PARK.v.el.getBoundingClientRect()}catch(e){}}"), "〔原始碼〕3D 時把畫布範圍傳進去");
});

test("掛點：07-legend.js relay 的 draw 呼叫 bcstRelay；m.html 在 07g-battle 後面載入 07g2-bcst；共用檔沒有別的改動痕跡", () => {
  assert.ok(LEG.includes('const draw=extra=>{bd.draw(pos.b,{flip,last:lastMv,...(extra||{})});try{if(typeof bcstRelay==="function")bcstRelay(st,pos.b,lastMv)}catch(e){}};'));
  const i = HTML.indexOf("//#include m/07g-battle.js"), j = HTML.indexOf("//#include m/07g2-bcst.js"); assert.ok(i >= 0 && j > i);
  assert.ok(!/^\s*\/\/(?!#include)/m.test(SRC.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n")), "一行程式裡不插 // 註解");
});

test("改壞驗證：名牌不搬、cap／lost 對調、重播不冪等、接續不讀存檔、不看網址，都要抓得到", () => {
  const bad = (a, b) => { assert.equal(SRC.split(a).length, 2, "改壞點要剛好一處：" + a); return SRC.replace(a, () => b) };
  const run = (src, fn) => { try { fn(load(src)); return true } catch (e) { return false } };
  const m1 = { f: sq("a0"), t: sq("a8") }, m2 = { f: sq("a9"), t: sq("a8") };
  const moveOk = (x) => { x.lvWatch(odds([])); x.lvWatch(odds([m1])); assert.equal(x.x("BCST_S.ids[" + m1.t + "].q"), "a0") };
  const lostOk = (x) => { x.lvWatch(odds([])); x.lvWatch(odds([m1])); x.lvWatch(odds([m1, m2])); assert.match(x.said.at(-1), /鼓聲震天/) };
  const idemOk = (x) => { x.lvWatch(odds([])); x.lvWatch(odds([])); assert.equal(x.said.length, 1) };
  const resumeOk = (x) => { const c = card("song_1"), st = { t: "relay", start: { fen: B.holds.RN.fen, turn: "b" } }; let b = XQ.parseFen(B.holds.RN.fen); b = XQ.make(b, sq("a7"), sq("a2"));
    const ids = x.x("bcstIds")(XQ.parseFen(B.holds.RN.fen), x.x("BCST.song_1")); ids[sq("a2")] = ids[sq("a7")]; ids[sq("a7")] = null;
    x.mem.bcstHold = { id: "song_1", fen: XQ.fen(b, "r").split(" ")[0], ids }; x.location.hash = "#/battle/song/0"; x.battleHold({}, "", 0, c); x.bcstRelay(st, b, null); assert.equal(x.x("BCST_S.ids[" + sq("a2") + "].q"), "a7") };
  const hashOk = (x) => { x.location.hash = "#/journey/x"; x.battleHold({}, "", 0, card("qin_9")); x.bcstRelay({ start: { fen: B.holds.HD.fen } }, XQ.parseFen(B.holds.HD.fen), null); assert.equal(x.said.length, 0) };
  for (const f of [moveOk, lostOk, idemOk, resumeOk, hashOk]) assert.ok(run(SRC, f), "沒改壞的要過：" + f.name);
  assert.equal(run(bad("ids[t]=ids[f];ids[f]=null;", "ids[f]=null;"), moveOk), false, "名牌不搬");
  assert.equal(run(bad("const L=cap.red?S.cs.lost:S.cs.cap;", "const L=cap.red?S.cs.cap:S.cs.lost;"), lostOk), false, "cap／lost 對調");
  assert.equal(run(bad("if(BCST_S&&BCST_S.key===key)return bcstRun();", "").replace("if(n===0&&prev!==0)bcstSay(cs.who);", "if(n===0)bcstSay(cs.who);"), idemOk), false, "不冪等（同一步數又說一次）");
  assert.equal(run(bad("if(k&&k.id===BCST_CUR.id&&k.fen===fen&&Array.isArray(k.ids)&&k.ids.length===90)ids=k.ids;\n    else{", "{"), resumeOk), false, "接續不讀存檔");
  assert.equal(run(bad('||!/^#\\/battle\\//.test(location.hash||""))return bcstOff();', "){}"), hashOk), false, "不看網址");
});
