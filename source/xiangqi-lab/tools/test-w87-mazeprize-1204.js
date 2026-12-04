/* W87（P2，開發者 12/04 22:30 選單選「先做『看得到』」）九派地底迷宮 24 張外觀圖接進遊戲（m/07z9p-mazeprize.js；07z9m-maze.js 兩個掛鉤；
   起馬第二、三層與飛相第三層補寶箱 C）：用 vm 跑真的程式（m.html 裡全部 07z9m-* 再加 07z9p-mazeprize.js），存檔用假的。
   查：24 張都在表上、檔名逐字對、每張對到存在的派與層；每一層 rew 沒有重複的種類、箱子數夠，照開箱順序開完每一項都拿得到；
   補過 C 的層走得到新箱子；舊存檔讀成 0、拿到後存得下；圖載不到先等 CDN 那一次再拿掉；「地底珍藏」頁拿過的出圖、沒拿過的不出圖。
   「改壞驗證」：同一組檢查拿去跑改壞的程式（外觀補不進原位、某層少一個箱子、圖一失敗就拿掉、onerror 直接 replaceWith、沒拿過也出圖），一定要抓得到。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = path.join(ROOT, "xiangqi-db", "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
const HTML = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m.html"), "utf8");
const PRIZE = "07z9p-mazeprize.js";
const FILES = [...HTML.matchAll(/^\/\/#include m\/(07z9m-[\w-]+\.js)$/gm)].map((m) => m[1]).concat([PRIZE]);
const XQ_CDN = "https://xiangqi-cdn.pages.dev/";
/* 開發者給的 24 張圖（名稱逐字） */
const NAMES = ["avatar_corner2_abacus", "avatar_horse2_courier_horse", "avatar_pawn2_lake_moon", "avatar_same2_salt_crystal", "avatar_screen2_stone_beast",
  "prize_central3_iron_scroll", "prize_corner3_imperial_pieces", "prize_cross3_paper_scroll", "prize_elephant3_exam_paper", "prize_horse3_courier_box",
  "prize_opp3_opera_score", "prize_palace3_woodblock", "prize_pawn3_spring_seat", "prize_same3_salt_ticket", "prize_screen3_bronze_board",
  "skin_central3_board_grainboat", "skin_corner3_board_nanmu", "skin_cross3_board_bamboo", "skin_elephant3_board_examhall", "skin_horse3_board_relay",
  "skin_opp3_board_stage", "skin_palace3_pieces_huimo", "skin_pawn3_pieces_taihu", "skin_same3_board_saltwood"];
/* 檔名裡的派代號 → 程式裡的派 id */
const SHORT = { central: "central", corner: "advisor_corner", cross: "cross_palace", elephant: "elephant", horse: "horse", opp: "opposite_cannon", palace: "palace_horse", pawn: "pawn", same: "same_cannon", screen: "screen" };
/* 這一版補的箱子：[派, 層, x, y] */
const ADDED = [["elephant", 3, 1, 16], ["horse", 2, 3, 12], ["horse", 3, 13, 14]];

function load(patch = {}, opt = {}) {
  const mem = Object.assign({}, opt.mem), sheets = [];
  const el = () => ({ style: {}, dataset: {}, classList: { add() {} }, setAttribute() {}, addEventListener() {}, querySelector: () => null });
  const c = {
    store: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } },
    jhL: (zh, en) => (opt.en ? en : zh), esc: (s) => String(s), addXP: () => {}, xqFlag: () => true, vibrate: () => {}, jhGo: () => {}, jhHallPc: () => "",
    document: { getElementById: () => ({}), createElement: el, head: { append() {} }, body: { append() {} }, addEventListener() {} },
    setTimeout: () => 0, clearTimeout: () => {}, addEventListener: () => {}, removeEventListener: () => {},
    Image: function () { return { dataset: {} } }, Math, JSON, Set, Map, Number, String, Array, Object, Float32Array,
    cjDay: () => "2026-12-04", toast: () => {}, closeSheet() {}, Jianghu: () => ({}), JH_W: 3024, JH_H: 1340, XQ_CDN,
    sheet: (t, build) => { const b = { innerHTML: "" }; build(b); const sh = { title: t, b, style: {} }; sheets.push(sh); return sh },
    localStorage: { getItem: () => null },
  };
  c.window = c; c.window.matchMedia = () => ({ matches: false }); c.location = { href: "http://x/index.html#/", hash: "#/" };
  vm.createContext(c);
  for (const f of FILES) { const src = rd(f); vm.runInContext(patch[f] ? patch[f](src) : src, c) }
  const G = (s) => vm.runInContext(s, c);
  return { c, mem, sheets, G };
}
/* 改壞：找不到改壞點就直接報錯（免得「改了」其實沒套上） */
const P = (file, from, to) => ({ [file]: (s) => { assert.ok(s.includes(from), "改壞點不存在：" + file + " " + from); const o = s.split(from).join(to); assert.notEqual(o, s); return o } });

/* ---- 各項檢查：回傳問題清單（空＝都對），改壞驗證拿同一組去跑 ---- */
function chkTable(T) {
  const bad = [], tb = T.G("JH_MZ_PRIZE");
  if (tb.length !== 24) bad.push("表上要 24 張，現在 " + tb.length);
  const fs_ = tb.map((e) => e.f).sort(), want = NAMES.slice().sort();
  if (JSON.stringify(fs_) !== JSON.stringify(want)) bad.push("檔名跟清單對不上");
  for (const e of tb) {
    const m = e.f.match(/^(avatar|prize|skin)_([a-z]+)(\d)_/); if (!m) { bad.push("檔名格式：" + e.f); continue }
    if (SHORT[m[2]] !== e.sid || +m[3] !== e.n) bad.push(e.f + " 派或層對錯：" + e.sid + " " + e.n);
    const kOk = m[1] === "skin" ? e.k === "skin" : m[1] === "prize" ? e.k === "relic" : (e.k === "frame" || e.k === "face"); if (!kOk) bad.push(e.f + " 種類不對：" + e.k);
    const L = T.c.jhMzPrizeLv(e); if (!L || L.sid !== e.sid || (L.layer || 1) !== e.n) { bad.push(e.f + " 對不到存在的派與層"); continue }
    const r = L.rew.find((x) => x.k === e.k); if (!r) bad.push(e.f + " 沒進那一層的寶箱"); else if (r.zh !== e.zh || r.en !== e.en) bad.push(e.f + " 寶箱名稱跟表不一致：" + r.zh);
    if (!e.zh || !e.en) bad.push(e.f + " 缺中英文名");
  }
  return bad;
}
/* 照開箱順序開完一層的全部箱子，回傳拿到的種類 */
function openAll(T, L) {
  const { c } = T, S = c.jhMzNew(L); S.guards = []; S.guard = null; const got = [];
  for (const k of [...S.chests].sort((a, b) => a - b)) {
    const x = k % S.W, y = (k / S.W) | 0; let ok = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const sx = x - dx, sy = y - dy; if (c.jhMzSolid(S, sx, sy)) continue;
      S.done = false; S.player = { x: sx, y: sy, fx: sx, fy: sy, face: 1 }; S.guards = [];
      const r = c.jhMzStep(S, dx, dy); if (r && r.chest) { got.push(r.chest); ok = true; break }
    }
    if (!ok) got.push("（開不到 " + x + "," + y + "）");
  }
  return { got, S };
}
function chkChests(T) {
  const bad = [], { c } = T, LV = T.G("JH_MZ_LV");
  for (const sid of Object.keys(LV)) for (let n = 1; n <= c.jhMzLayers(sid); n++) {
    const L = c.jhMzLvN(sid, n), ks = L.rew.map((r) => r.k), tag = sid + " 第" + n + "層";
    if (new Set(ks).size !== ks.length) bad.push(tag + " rew 有重複的種類：" + ks.join(","));
    const S0 = c.jhMzNew(L); if (S0.chests.size < ks.length) bad.push(tag + " 箱子 " + S0.chests.size + " 個，少於獎勵 " + ks.length + " 種");
    const { got, S } = openAll(T, L);
    for (const k of ks) if (!got.includes(k) || !(S.bag[k] > 0)) bad.push(tag + " 開完箱子拿不到 " + k + "（拿到：" + got.join(",") + "）");
  }
  return bad;
}
/* 從起點走得到哪些格子（石門當開著；照該層的 canMove 與擋路字元） */
function reach(T, L) {
  const { c } = T, S = c.jhMzNew(L), seen = new Set([S.start.y * S.W + S.start.x]), q = [[S.start.x, S.start.y]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * S.W + nx; if (seen.has(k)) continue;
      if (c.jhMzSolid(S, nx, ny) && c.jhMzCell(S, nx, ny) !== "D") continue;
      if (L.canMove && !L.canMove(S, x, y, dx, dy)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return { seen, S };
}
function chkAdded(T) {
  const bad = [], { c } = T;
  for (const [sid, n, x, y] of ADDED) {
    const L = c.jhMzLvN(sid, n), tag = sid + " 第" + n + "層";
    if (L.map[y][x] !== "C") { bad.push(tag + " (" + x + "," + y + ") 不是新補的箱子"); continue }
    const { seen, S } = reach(T, L); if (!seen.has(y * S.W + x)) bad.push(tag + " 新箱子走不到");
    for (const k of S.chests) if (!seen.has(k)) bad.push(tag + " 有箱子走不到：" + (k % S.W) + "," + ((k / S.W) | 0));
    for (const G of L.guards) if (G.x === x && G.y === y) bad.push(tag + " 箱子放在守衛起點上");
  }
  return bad;
}
function chkSave() {
  const bad = [], T = load({}, { mem: { jhMaze_horse_L2: JSON.stringify({ clear: 2, best: 50, gong: 3, page: 1, box: 2 }) } }), { c } = T, L = c.jhMzLvN("horse", 2);
  let G; try { G = c.jhMzGet(L) } catch (e) { bad.push("舊存檔讀不了：" + e.message); return bad }
  if (G.face !== 0 || G.gong !== 3 || G.clear !== 2) bad.push("舊存檔要讀成 face 0、gong 3：" + JSON.stringify(G));
  const S = c.jhMzNew(L); S.turn = 40; S.bag.face = 1; S.bag.gong = 1; c.jhMzSave(S);
  const G2 = c.jhMzGet(L); if (G2.face !== 1 || G2.gong !== 4 || G2.clear !== 3) bad.push("拿到後存不下：" + JSON.stringify(G2));
  if (!T.G("jhMzPrizeHas")(T.G("JH_MZ_PRIZE").find((e) => e.f === "avatar_horse2_courier_horse"))) bad.push("存下後珍藏頁要算拿過");
  return bad;
}
/* 假的 <img>：記下有沒有被拿掉 */
function fakeImg(src) {
  const par = { cls: [], classList: { add: (k) => par.cls.push(k) } };
  const im = { dataset: {}, _src: src, removed: false, parentNode: par, getAttribute: (k) => (k === "src" ? im._src : null), remove() { im.removed = true } };
  return im;
}
function chkFail(T) {
  const bad = [], { c } = T, e = T.G("JH_MZ_PRIZE")[0], h = c.jhMzPrizeImg(e, 64);
  if (!h.includes(`src="data/mazeprize/${e.f}.webp"`)) bad.push("圖要用相對路徑 data/mazeprize/<名>.webp");
  if (!/onerror="jhMzPrizeFail\(this\)"/.test(h) || /replaceWith/.test(h)) bad.push("onerror 要交給 jhMzPrizeFail，不能直接 replaceWith");
  /* 同源 404 → 00-util 改抓 CDN（cdnTry＋src 換成 CDN）→ 這一次不拿掉；CDN 也失敗才拿掉 */
  const im = fakeImg("data/mazeprize/" + e.f + ".webp"); im.dataset.cdnTry = "1"; im._src = XQ_CDN + "data/mazeprize/" + e.f + ".webp";
  c.jhMzPrizeFail(im); if (im.removed) bad.push("00-util 剛改成 CDN 就拿掉了圖（要先等 CDN 那一次）");
  c.jhMzPrizeFail(im); if (!im.removed) bad.push("CDN 也載不到時要拿掉圖"); else if (!im.parentNode.cls.includes("nopic")) bad.push("拿掉圖要標 nopic、只留文字");
  /* 00-util 沒改網址（不是同源 data/）：直接拿掉 */
  const im2 = fakeImg("data/mazeprize/x.webp"); c.jhMzPrizeFail(im2); if (!im2.removed) bad.push("沒有 CDN 可等時要直接拿掉");
  return bad;
}
function cells(html) { return [...html.matchAll(/<div class="jh-mzp-c( on)?" data-f="([^"]+)">([\s\S]*?)<\/span><\/div>/g)].map((m) => ({ on: !!m[1], f: m[2], body: m[3] })) }
function chkPage(T) {
  const bad = [], { c, mem } = T;
  mem.jhMaze_horse_L2 = JSON.stringify({ clear: 1, best: 30, face: 1 }); mem.jhMaze_pawn_L3 = JSON.stringify({ clear: 1, best: 30, skin: 2 });
  c.jhMzPrizePage(); const sh = T.sheets[T.sheets.length - 1]; if (!sh) return ["地底珍藏頁沒有打開"];
  const C = cells(sh.b.innerHTML); if (C.length !== 24) bad.push("頁上要 24 格，現在 " + C.length);
  for (const x of C) {
    const has = x.f === "avatar_horse2_courier_horse" || x.f === "skin_pawn3_pieces_taihu", img = (x.body.match(/<img /g) || []).length;
    if (has && (!x.on || img !== 1 || !x.body.includes("data/mazeprize/" + x.f + ".webp"))) bad.push("拿過的要出圖：" + x.f);
    if (!has && (x.on || img !== 0 || !x.body.includes("？"))) bad.push("沒拿過的不能出圖、要顯示「？」：" + x.f);
    if (!/・.*第[二三]層/.test(x.body)) bad.push("要寫在哪一派第幾層：" + x.f);
  }
  if (!sh.b.innerHTML.includes("已收集 2／24")) bad.push("收集數要是 2／24");
  if (!sh.b.innerHTML.includes("外觀之後開放換上")) bad.push("要寫外觀之後開放換上");
  return bad;
}
const ALL = (T) => [...chkTable(T), ...chkChests(T), ...chkAdded(T), ...chkFail(T), ...chkPage(T)];

test("表：24 張都在、檔名跟開發者清單逐字一致、每張對到存在的派與層，而且進了那一層的寶箱（名稱一致）", () => {
  assert.deepEqual(chkTable(load()), []);
});
test("寶箱：每一層 rew 沒有重複種類、箱子數 ≥ 獎勵種數；照開箱順序開完全部箱子，每一項都拿得到（三十層全查）", () => {
  const T = load(); assert.deepEqual(chkChests(T), []);
  /* 13 項補進去的位置：外觀換掉古譜殘頁、其他換掉沿用第一層的第三項；第一層不受影響 */
  const ks = (s, n) => T.c.jhMzLvN(s, n).rew.map((r) => r.k).join(",");
  assert.equal(ks("horse", 2), "gong,page,face"); assert.equal(ks("pawn", 2), "gong,page,frame");
  for (const s of ["central", "advisor_corner", "cross_palace", "elephant", "horse", "opposite_cannon", "palace_horse", "pawn", "same_cannon"]) assert.equal(ks(s, 3), "gong,skin,relic", s);
  assert.equal(ks("screen", 3), "gong,page,relic"); assert.equal(ks("elephant", 2), "gong,page,box");
  for (const s of ["horse", "pawn", "elephant"]) assert.equal(ks(s, 1), "gong,page,box", s + " 第一層不變");
});
test("補過箱子的層（飛相第三層、起馬第二三層）：新箱子在原本的空地上、從起點走得到（照驛門單向、水坑的 canMove），全部箱子都走得到", () => {
  const T = load(); assert.deepEqual(chkAdded(T), []);
  for (const [sid, n] of ADDED) assert.equal(T.c.jhMzNew(T.c.jhMzLvN(sid, n)).chests.size, 3, sid + n);
});
test("存檔：舊存檔沒有新種類讀成 0、不報錯；拿到後 jhMzSave 存得下、原本的門派貢獻照算，珍藏頁算拿過", () => {
  assert.deepEqual(chkSave(), []);
});
test("圖載不到：同源 404 先等 00-util 改抓 CDN 那一次，CDN 也失敗才拿掉圖、只留文字；開關 JH_MZ_PRIZE_CDN 關掉就不出圖", () => {
  const T = load(); assert.deepEqual(chkFail(T), []);
  T.G("JH_MZ_PRIZE_CDN=false"); assert.equal(T.c.jhMzPrizeImg(T.G("JH_MZ_PRIZE")[0], 64), "");
});
test("地底珍藏頁：拿過的顯示圖和名稱、沒拿過的只顯示「？」和在哪一派第幾層；收集數、外觀之後開放換上；英文版也有", () => {
  assert.deepEqual(chkPage(load()), []);
  const E = load({}, { en: true }); const h = E.c.jhMzPrizeHtml();
  assert.match(h, /Collected 0 of 24/); assert.match(h, /Looks can't be put on the board yet/); assert.match(h, /Horse Opening School · The express-courier vault · Level 3/);
});
test("〔混合〕掛鉤：開箱訊息帶小圖（jhMzPrizePic）、走完浮層列出這一趟拿到的圖和入口（jhMzPrizeFin）；選層視窗多一顆入口", () => {
  const MZ = rd("07z9m-maze.js");
  assert.ok(MZ.includes('say((typeof jhMzPrizePic==="function"?jhMzPrizePic(S.lv,r.chest,56):"")+jhL(`打開箱子'));
  assert.ok(MZ.includes('${typeof jhMzPrizeFin==="function"?jhMzPrizeFin(S):""}'));
  const T = load(), { c } = T, L = c.jhMzLvN("horse", 3);
  assert.match(c.jhMzPrizePic(L, "skin", 56), /data\/mazeprize\/skin_horse3_board_relay\.webp/); assert.equal(c.jhMzPrizePic(L, "gong", 56), "");
  const S = c.jhMzNew(L); S.bag.relic = 1; const f = c.jhMzPrizeFin(S);
  assert.match(f, /prize_horse3_courier_box\.webp/); assert.doesNotMatch(f, /skin_horse3_board_relay/); assert.match(f, /data-a="mzprize"/);
  assert.equal(c.jhMzPrizeFin(c.jhMzNew(c.jhMzLvN("horse", 1))), "", "第一層沒有圖：不放");
  /* 選層視窗：包一層、插一顆 data-a="mzprize" */
  const ins = []; const row = { querySelector: () => null, insertBefore: (b) => ins.push(b), firstChild: null };
  const lis = []; c.document.createElement = () => ({ style: {}, dataset: {}, classList: { add() {} }, addEventListener(t, f) { lis.push([t, f]) }, querySelector: (q) => (q === ".jh-mz-row" ? row : null) });
  c.jhMzPick("central"); assert.equal(ins.length, 1); assert.equal(ins[0].dataset.a, "mzprize"); assert.match(ins[0].textContent, /地底珍藏/);
  /* #536 Android 預驗：點這顆不能冒到選層視窗（它對任何按鈕都先 remove），要自己 stopPropagation 再開珍藏頁 */
  const ck = lis.filter(([t]) => t === "click"); assert.ok(ck.length >= 1, "入口鈕自己綁 click");
  let stopped = 0, opened = 0; const p0 = c.jhMzPrizePage; c.jhMzPrizePage = () => { opened++ };
  try { ck[ck.length - 1][1]({ stopPropagation() { stopped++ } }) } finally { c.jhMzPrizePage = p0 }
  assert.equal(stopped, 1, "有擋住冒泡"); assert.equal(opened, 1, "有打開珍藏頁");
});
test("〔原始碼〕m.html 在 07sfz-bounty.js 後面 include；檔案只用 LF、沒有控制字元、沒有 // 註解；全域名稱都是 JH_MZ_PRIZE／jhMzPrize 開頭", () => {
  assert.ok(HTML.includes("//#include m/07sfz-bounty.js\n//#include m/07z9p-mazeprize.js\n"));
  const s = rd(PRIZE); assert.ok(!s.includes("\r")); assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s));
  assert.ok(!/(^|[^:"'`])\/\/(?!#)/m.test(s.replace(/https?:\/\/[^\s"'`]*/g, "")), "沒有 // 註解");
  const names = [...s.matchAll(/^(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  for (const n of names) assert.match(n, /^(JH_MZ_PRIZE|jhMzPrize)/, n);
  for (const f of ["07z9m-horse2.js", "07z9m-horse3.js", "07z9m-elephant3.js", "07z9m-maze.js"]) assert.ok(!rd(f).includes("\r"), f + " 只用 LF");
});
test("改壞驗證：外觀補不進原位、某層少一個箱子、圖一失敗就拿掉、onerror 直接 replaceWith、沒拿過也出圖，都抓得到（對照組不報錯）", () => {
  assert.deepEqual(ALL(load()), [], "對照組（沒改壞）不報錯");
  const cases = [
    ["外觀補不進古譜殘頁那一格（接到後面，四種獎勵、三個箱子）", P(PRIZE, 'skin:"page"', 'skin:"nope"'), chkChests],
    ["起馬第二層少一個箱子（地圖改回原本的兩個）", P("07z9m-horse2.js", '"#.#C....t.....#",', '"#.#.....t.....#",'), chkChests],
    ["飛相第三層少一個箱子", P("07z9m-elephant3.js", '"#C....#.#.....#",', '"#.....#.#.....#",'), chkChests],
    ["圖一失敗就拿掉（不等 00-util 改抓 CDN）", P(PRIZE, "if(im.dataset&&im.dataset.cdnTry&&", "if(false&&im.dataset&&im.dataset.cdnTry&&"), chkFail],
    ["onerror 直接 replaceWith（W109 踩過的寫法）", P(PRIZE, 'onerror="jhMzPrizeFail(this)"', `onerror="this.replaceWith(document.createTextNode(''))"`), chkFail],
    ["沒拿過也出圖", P(PRIZE, "return got?`", "return true?`"), chkPage],
    ["表上少一張", P(PRIZE, '  {sid:"pawn",n:3,k:"relic",f:"prize_pawn3_spring_seat",zh:"收藏品「聽泉石座」",en:"Keepsake: the spring-listening stone seat"},\n', ""), chkTable],
  ];
  for (const [what, patch, chk] of cases) {
    const T = load(patch), bad = chk(T);
    console.log("改壞：" + what + " → 抓到 " + bad.length + " 項，例如：" + (bad[0] || "（沒抓到）"));
    assert.ok(bad.length > 0, "改壞沒抓到：" + what);
  }
});
