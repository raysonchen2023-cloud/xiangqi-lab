/* W193（11/30，P3）碑刻讀過紀錄撞鍵（m/07z9m-lore.js jhMzLoreKey、jhMzLoreItem）：
   兵卒、飛相、起馬三派第二、三層的碑文沒寫 id，修之前全記在 jhMzLore[派]["undefined"]，第二層讀過第三層就算讀過；
   飛相第二、三層各有一塊 L 沒寫內容（通用碑），id 都是 "l1"，同派不同層也撞。
   用 vm 照 m.html 的順序載入全部迷宮程式（共用、碑刻、十派三層），真的走到每一塊碑前讀一次：
   三十層、34 塊碑的鍵在同一派裡都不重複，34 塊都算第一次發現；第二層讀過不會讓第三層算讀過；通用碑分層記；
   舊存檔留著的 "undefined"、"l1" 舊鍵不會讓新的碑算讀過、也不會壞。
   「改壞驗證」：同一組檢查拿去跑修之前的寫法（沒 id 照舊用 it.id、通用碑一律 "l"＋序號），一定要抓得到。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db"), M = path.join(DB, "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
/* 載入順序照 m.html 的 //#include（07z9m- 開頭的迷宮檔） */
const FILES = [...fs.readFileSync(path.join(DB, "m.html"), "utf8").matchAll(/\/\/#include m\/(07z9m-[\w-]+\.js)/g)].map((m) => m[1]);
const FIX = "return Object.assign({},b,{id:jhMzLoreKey(S.lv,b,i)})";
/* 修之前的寫法：有寫的 lore 原樣回傳（沒 id 就是 undefined），通用碑一律 "l"＋序號 */
const BROKEN = (s) => { assert.ok(s.includes(FIX), "改壞驗證要換的那一行還在"); return s.replace(FIX, 'return L[i]||Object.assign({},b,{id:"l"+i})') };

function load(o = {}) {
  const mem = Object.assign({}, o.mem);
  const el = () => ({ style: {}, dataset: {}, classList: { add() {} }, setAttribute() {}, addEventListener() {}, querySelector() { return null }, append() {} });
  const c = {
    store: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } },
    jhL: (zh) => zh, esc: (s) => String(s), addXP() {}, xqFlag: () => true, vibrate() {}, jhGo() {}, jhHallPc: () => "",
    document: { getElementById: () => ({}), createElement: el, head: { append() {} }, body: { append() {} } },
    setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, removeEventListener() {}, Image: function () { return { dataset: {} } },
    Math, JSON, Set, Map, Number, String, Array, Object, Float32Array, Date,
  };
  c.window = c; c.matchMedia = () => ({ matches: false }); c.location = { hash: "", href: "http://x/index.html#/" };
  vm.createContext(c);
  for (const f of FILES) vm.runInContext(f === "07z9m-lore.js" && o.broken ? BROKEN(rd(f)) : rd(f), c, { filename: f });
  return { c, mem, LV: vm.runInContext("JH_MZ_LV", c) };
}
/* 走到第 n 層每一塊碑前讀一次，回傳 [{x,y,id,first}]（由上到下、由左到右） */
function readAll(c, lv) {
  const S = c.jhMzNew(lv), out = [];
  lv.map.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== "L") return;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const px = x - dx, py = y - dy, n = lv.map[py] && lv.map[py][px];
      if (!n || n === "L" || (n !== "H" && lv.solid.includes(n))) continue;
      if (n === "H") S.grid[py][px] = ".";   /* 只能從暗門後面走到的碑（中炮門）：當作暗門已推開 */
      S.player.x = px; S.player.y = py; const e = c.jhMzStep(S, dx, dy);
      assert.equal(e && e.ev, "lore", `${lv.sid} 第 ${lv.layer} 層 (${x},${y}) 走過去要讀到碑`);
      out.push({ x, y, id: e.id, first: e.first, gen: /看不清/.test(e.card.body[0]) }); return;
    }
    assert.fail(`${lv.sid} 第 ${lv.layer} 層 (${x},${y}) 的碑四面都走不到`);
  }));
  return out;
}

/* 回傳不符合的地方（空陣列＝都符合）；同一組檢查也拿去跑改壞的程式 */
function problems(o = {}) {
  const bad = [], { c, LV, mem } = load(o);
  let layers = 0, steles = 0, firsts = 0;
  for (const sid of Object.keys(LV)) {
    const seen = new Map(), n = c.jhMzLayers(sid);
    for (let k = 1; k <= n; k++) {
      layers++; const lv = c.jhMzLvN(sid, k), got = readAll(c, lv);
      for (const g of got) {
        steles++; if (g.first) firsts++;
        if (typeof g.id !== "string" || !g.id || g.id === "undefined") bad.push(`${sid} 第 ${k} 層 (${g.x},${g.y}) 鍵是 ${String(g.id)}`);
        else if (seen.has(g.id)) bad.push(`${sid} 鍵 ${g.id} 重複：第 ${seen.get(g.id)} 層和第 ${k} 層`);
        else seen.set(g.id, k);
      }
    }
    const rec = JSON.parse(mem.jhMzLore || "{}")[sid] || {};
    if (Object.keys(rec).length !== seen.size) bad.push(`${sid} 收藏記了 ${Object.keys(rec).length} 筆、碑有 ${seen.size} 種鍵`);
  }
  if (layers !== 30) bad.push(`十派三層應該 30 層，實際 ${layers}`);
  if (steles !== 34) bad.push(`34 個碑位，實際 ${steles}`);
  if (firsts !== steles) bad.push(`${steles} 塊碑只觸發 ${firsts} 次首次發現`);
  /* 第二層讀過，第三層照樣是第一次（沒 id 的三派、含飛相的通用碑） */
  for (const sid of ["pawn", "elephant", "horse"]) {
    const T = load(o), l2 = readAll(T.c, T.c.jhMzLvN(sid, 2)), l3 = readAll(T.c, T.c.jhMzLvN(sid, 3));
    if (!l2.every((g) => g.first)) bad.push(`${sid} 第二層第一次讀要算第一次`);
    l3.forEach((g, i) => { if (!g.first) bad.push(`${sid} 第二層讀過，第三層第 ${i} 塊被當成讀過`) });
  }
  /* 通用碑分層記：飛相第二、三層各有一塊沒寫內容 */
  { const T = load(o), a = readAll(T.c, T.c.jhMzLvN("elephant", 2)), b = readAll(T.c, T.c.jhMzLvN("elephant", 3));
    const ga = a.filter((g) => g.gen), gb = b.filter((g) => g.gen);   /* 通用碑＝卡片是「看不清」那句 */
    if (ga.length !== 1 || gb.length !== 1) bad.push(`飛相第二、三層各要有一塊通用碑（實際 ${ga.length}、${gb.length}）`);
    else { if (ga[0].id === gb[0].id) bad.push(`飛相第二、三層的通用碑同一個鍵 ${ga[0].id}`);
      if (!/^L2_/.test(ga[0].id) || !/^L3_/.test(gb[0].id)) bad.push(`通用碑的鍵要帶層：第二層 ${ga[0].id}、第三層 ${gb[0].id}`) } }
  return bad;
}

test("三十層、34 塊碑：同一派的鍵都不重複、都不是 undefined；34 塊都算第一次發現；第二層讀過第三層照樣第一次；通用碑分層記", () => {
  assert.deepEqual(problems(), []);
});

test("第一層照舊：有 id 的用 id；沒寫內容的通用碑還是 \"l\"＋序號（舊存檔認得）", () => {
  const { c } = load(), lv = c.jhMzLvN("central", 1), got = readAll(c, lv);
  assert.deepEqual(got.map((g) => g.id), Array.from(lv.lore, (x) => x.id), "中炮門第一層照 lore 的 id");
  assert.equal(c.jhMzLoreKey(lv, { kind: "stele" }, 3), "l3", "第一層沒 id＝l＋序號");
  assert.equal(c.jhMzLoreKey(c.jhMzLvN("pawn", 2), { kind: "stele" }, 0), "L2_0", "第二層沒 id＝L＋層＋_＋序號");
  assert.equal(c.jhMzLoreKey(c.jhMzLvN("pawn", 3), { id: "" }, 0), "L3_0", "空字串 id 也當沒 id");
});

test("舊存檔留著的 \"undefined\"、\"l1\" 舊鍵：不讓新的碑算讀過，讀檔、寫檔都不壞，舊鍵留著不刪", () => {
  const old = { pawn: { undefined: 1 }, elephant: { undefined: 1, l1: 2 }, horse: { undefined: 1 } };
  const { c, mem } = load({ mem: { jhMzLore: JSON.stringify(old) } });
  for (const sid of ["pawn", "elephant", "horse"]) for (const k of [2, 3]) {
    const got = readAll(c, c.jhMzLvN(sid, k));
    assert.ok(got.length >= 1 && got.every((g) => g.first), `${sid} 第 ${k} 層：舊鍵不算讀過`);
  }
  const rec = JSON.parse(mem.jhMzLore);
  assert.equal(rec.elephant.l1, 2, "舊鍵留著"); assert.equal(rec.pawn.undefined, 1, "舊鍵留著");
  assert.ok(Object.keys(rec.elephant).includes("L2_1") && Object.keys(rec.elephant).includes("L3_1"), "飛相兩層的通用碑各記一筆");
});

test("改壞驗證：換回修之前的寫法（沒 id 用 it.id、通用碑一律 l＋序號），同一組檢查要抓到撞鍵", () => {
  const bad = problems({ broken: true });
  assert.ok(bad.length > 0, "改壞的程式要被抓到");
  assert.ok(bad.some((s) => /undefined/.test(s)), "抓到 undefined 鍵：" + bad.join("；"));
  assert.ok(bad.some((s) => /第三層第 \d+ 塊被當成讀過/.test(s)), "抓到第二層讀過第三層算讀過");
  assert.ok(bad.some((s) => /只觸發 \d+ 次首次發現/.test(s)), "抓到首次發現次數不足");
});
