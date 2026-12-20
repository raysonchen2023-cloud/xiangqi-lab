// 12/20 開發者「平面棋盤保留原版，3D寫實風的楚河漢界也要沿用原本各朝代的專屬字體和紋飾」：
//   寫實棋席（park3d.js 開頭的 XQRealSalon.board）的河界改用平面棋盤同一套——
//   有朝代字圖（01-board.js RIVER_IMG，秦、漢、三國、魏晉、南北朝、唐、宋、明清）就貼那張圖（xMidYMid slice），
//   沒有字圖、有朝代字形（隋、五代、元）用 riverGlyphs，經典照平面原字樣（serif 900「楚 河」「漢 界」）。
//   資料從 06-cpu.js parkLook0 的 riverOf（＝parkRiver）傳進 park3d；平面棋盤 01-board.js 一行不改，目前畫風的 3D 棋盤也不改。
// 驗法：不開瀏覽器。01-board.js 的河界常數＋riverGlyphs、06-cpu.js 的 parkRiver、park3d.js 的 XQRealSalon 模組各自切出來在 vm 跑，
//   棋盤畫布用會記座標的假 context；最後一項是改壞驗證，印出改到什麼。
// 用法：node source/run-tests.js test-salon-river-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const SRC = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(SRC, p), "utf8").replace(/\r\n/g, "\n");
const BOARD = rd("xiangqi-db/m/01-board.js"), CPU = rd("xiangqi-db/m/06-cpu.js"), P3 = rd("xiangqi-lab/src/park3d.js");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const ERAS = ["classic", "qin", "han", "sanguo", "weijin", "nanbei", "sui", "tang", "wudai", "song", "yuan", "ming", "qing"];
const IMG_ERAS = ["qin", "han", "sanguo", "weijin", "nanbei", "tang", "song", "ming", "qing"], GLYPH_ERAS = ["sui", "wudai", "yuan"];
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "切不到 " + what); return s.slice(i, j) };

/* 頁面那一側：ERAS、河界常數、riverGlyphs（01-board.js）＋ parkRiver（06-cpu.js）放在同一個 vm */
function page(board, cpu, theme = "wood3d") {
  const code = cut(board, "const E=(bg,", "const ERA_KEYS=", "ERAS") + cut(board, "const RIVER_IMG={", "\n// 整張棋盤的底", "河界常數＋riverGlyphs")
    + cut(cpu, "const PK_RIVER={};", "/* 意見回饋 334：", "parkRiver")
    + "\n;({ERAS,RIVER_IMG,RIVER_IMG_OF,RIVER_ERA,ERA_DECO,riverGlyphs,lum,parkRiver})";
  const ctx = vm.createContext({ store: { get: (k, d) => k === "boardTheme" ? theme : d }, JSON, encodeURIComponent, Object, Array, Math, String, parseInt,
    cssVarOut: t => String(t).replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (m, n, d) => (d || "").trim() || "#C8A06A"),
    boardTheme: k => ({ wood3d: { bg: ["#E2B271", "#C99252"], grid: "#3A1D0A", piece: "#FFF4DF" } })[k] || { grid: "#222222" } });
  return vm.runInContext(code, ctx);
}
const svgOf = r => decodeURIComponent(r.src.replace(/^data:image\/svg\+xml;charset=utf-8,/, ""));

/* park3d 那一側：XQRealSalon 模組在 vm 跑；假 context 記下每一筆 drawImage／fillText 在畫布上的實際位置 */
function salonModule(src) {
  const a = src.indexOf("/* ASTRA-SALON-13"), b = src.indexOf("})(window);", a);
  assert.ok(a >= 0 && b > a, "park3d 切不到 XQRealSalon 模組");
  const win = {};
  vm.runInContext(src.slice(a, b + "})(window);".length), vm.createContext({ window: win, document: { createElement: () => ({}) }, Math, Object, Set, JSON }));
  return win.XQRealSalon;
}
function fakeG() {
  let m = [1, 0, 0, 1, 0, 0]; const st = [], log = [];
  const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const g = { log, font: "", fillStyle: "", textAlign: "", textBaseline: "",
    save() { st.push(m.slice()) }, restore() { m = st.pop() || m },
    translate(x, y) { m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]] },
    scale(a, b) { m = [m[0] * a, m[1] * a, m[2] * b, m[3] * b, m[4], m[5]] },
    drawImage(im, x, y, w, h) { if (x === undefined) return; const p = pt(x, y), q = pt(x + w, y + h); log.push({ op: "img", im, x0: p[0], y0: p[1], x1: q[0], y1: q[1] }) },
    fillText(t, x, y) { const p = pt(x, y); log.push({ op: "text", t, x: p[0], y: p[1], font: g.font, fill: g.fillStyle, base: g.textBaseline }) },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, strokeRect() {} };
  return g;
}
const W = 1560, H = 1710, U = W / 10.4, X = c => (c + 1.2) * U, Y = r => (r + 1.2) * U;   // park3d boardTex 的畫布大小與格距
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.01, `${what}：${a} ≠ ${b}`);
function drawSalon(src, river) { const S = salonModule(src), g = fakeG(), base = { src: "base" }; S.board(g, W, H, base, river); return g.log.filter(e => e.im !== base) }

/* (a) 九朝字圖、三朝字形、經典原字樣 */
function checkRiverData(board, cpu, src) {
  for (const theme of ["wood3d", "auto"]) {
    const P = page(board, cpu, theme);
    for (const k of IMG_ERAS) {
      const r = P.parkRiver(k, false), want = P.RIVER_IMG[P.RIVER_IMG_OF[k]];
      assert.ok(want && r && r.src && r.kind === "img", `${k} 要用 RIVER_IMG（${theme}）`);
      const s = svgOf(r);
      assert.ok(s.includes(`<image href="${want}" x="41.5" y="281.5" width="477" height="57" preserveAspectRatio="xMidYMid slice"/>`), `${k} 貼平面同一張字圖、同位置、slice（${theme}）`);
      assert.ok(s.includes('viewBox="40 280 480 60"'), `${k} 圖只包河界那一格`);
      assert.ok(!/<text/.test(s), `${k} 圖裡沒有 <text>`);
      assert.equal(svgOf(P.parkRiver(k, true)).includes(`<image href="${want}"`), true, `${k} 翻面照平面：字圖不換`);
    }
    for (const k of GLYPH_ERAS) {
      const r = P.parkRiver(k, false), rf = P.parkRiver(k, true);
      assert.ok(!P.RIVER_IMG[P.RIVER_IMG_OF[k]] && P.RIVER_ERA[k], `${k} 平面沒有字圖、有字形`);
      assert.ok(r && r.src && r.kind === "glyphs", `${k} 要用 riverGlyphs（${theme}）`);
      const s = svgOf(r), body = s.slice(s.indexOf(">") + 1, s.lastIndexOf("</svg>"));
      const T = theme === "auto" ? P.ERAS.find(x => x.k === k).b : { bg: ["#E2B271", "#C99252"], grid: "#3A1D0A" }, D = theme === "auto" ? P.ERA_DECO[k] : null;
      const dark = P.lum(T.bg[0]) < .42, want = P.riverGlyphs(k, T.grid, false, dark, (D && D.gs) || (dark ? "inlay" : "carve"), D && D.cap);
      assert.ok(want.length > 200 && body === want, `${k} 跟平面 riverGlyphs 同一份（${theme}）`);
      assert.ok(!/<text/.test(s), `${k} 字形只有 <path>`);
      const sf = svgOf(rf);
      assert.equal(sf.slice(sf.indexOf(">") + 1, sf.lastIndexOf("</svg>")), P.riverGlyphs(k, T.grid, true, dark, (D && D.gs) || (dark ? "inlay" : "carve"), D && D.cap), `${k} 翻面照平面對調`);
      assert.notEqual(sf, s, `${k} 翻面要不一樣`);
    }
    const c = P.parkRiver("classic", false);
    assert.ok(c && !c.src && c.grid, "經典不給圖、給格線色");
    assert.equal(P.parkRiver("classic", true).flip, true);
  }
  /* parkLook0 交出 riverOf */
  const pl = cut(cpu, "function parkLook0(", "\n/* 意見回饋 334", "parkLook0");
  assert.ok(pl.includes(',riverOf:typeof parkRiver==="function"?parkRiver:null}}'), "parkLook0 要交出 riverOf:parkRiver");
  /* park3d：寫實棋席把 riverOf(EK,翻面) 交給 XQRealSalon.board */
  assert.match(src, /window\.XQRealSalon\.board\(g,w,h,salon\.boardImage,salonRiver\(\)\);return/, "drawLocalBoard 要把河界交給棋席");
  assert.match(src, /LOOK\.riverOf\(EK,RFLIP\)/, "salonRiver 要用棋席朝代 EK 和翻面");
  assert.ok(src.includes("if(salon&&RFLIP!==flip){RFLIP=flip;updateBoard?.()}"), "翻面時重畫寫實棋盤");
}
/* salonRiver 實跑：有圖就建 Image，載好呼叫 updateBoard；經典原樣回傳 */
function checkSalonRiver(src) {
  const line = cut(src, "const salonRiver=", "\n    if(useSalon){", "salonRiver");
  const imgs = []; let up = 0;
  class Img { constructor() { imgs.push(this) } }
  const run = (riverOf, EK) => vm.runInContext("let RFLIP=true;const RIVIM={};" + line + "\nsalonRiver()", vm.createContext({ LOOK: { riverOf }, EK, Image: Img, updateBoard: () => up++ }));
  let seen;
  const r = run((k, f) => (seen = [k, f], { src: "data:image/svg+xml,x", k }), "tang");
  assert.deepEqual(seen, ["tang", true], "riverOf 拿棋席朝代和翻面");
  assert.ok(r.im === imgs[0] && imgs[0].src === "data:image/svg+xml,x", "建圖載河界");
  assert.equal(typeof imgs[0].onload, "function", "河界圖要等載好"); imgs[0].onload(); assert.equal(up, 1, "河界圖載好重畫棋盤");
  const c = run(() => ({ k: "classic", grid: "#123456", flip: false }), "classic");
  assert.deepEqual(c, { k: "classic", grid: "#123456", flip: false }, "經典原樣交給棋席");
}
/* (b) 畫出來：朝代圖整格貼在河界（第 4～5 線、第 0～8 路），沒有任何字疊上去；經典照平面原字樣 */
function checkDraw(src) {
  for (const k of [...IMG_ERAS, ...GLYPH_ERAS]) {
    const im = { naturalWidth: 1920 }, L = drawSalon(src, { k, src: "data:x", im });
    assert.equal(L.filter(e => e.op === "text").length, 0, `${k}：朝代圖上不能再寫字`);
    const I = L.filter(e => e.op === "img");
    assert.equal(I.length, 1, `${k}：河界貼一張圖`);
    assert.equal(I[0].im, im);
    near(I[0].x0, X(0), k + " 左緣第 0 路"); near(I[0].x1, X(8), k + " 右緣第 8 路"); near(I[0].y0, Y(4), k + " 上緣第 4 線"); near(I[0].y1, Y(5), k + " 下緣第 5 線");
    near((I[0].x1 - I[0].x0) / (I[0].y1 - I[0].y0), 480 / 60, k + " 比例照平面 480×60");
    assert.equal(drawSalon(src, { k, src: "data:x", im: null }).length, 0, `${k}：圖還沒載好先留白，不先寫楷體`);
  }
  for (const flip of [false, true]) {
    const L = drawSalon(src, { k: "classic", grid: "#4E260C", flip });
    assert.equal(L.filter(e => e.op === "img").length, 0);
    const T = L.filter(e => e.op === "text");
    assert.deepEqual(T.map(e => e.t), flip ? ["漢 界", "楚 河"] : ["楚 河", "漢 界"], "經典原字樣「楚 河」「漢 界」，翻面對調");
    for (const [e, c] of [[T[0], 2], [T[1], 6]]) {
      near(e.x, X(c), "經典字位置第 " + c + " 路"); near(e.y, Y(4.5) + 10 / 60 * U, "經典字基線 py(4.5)+10");
      assert.match(e.font, /^900 46\.67px "Noto Serif TC"/, "經典 serif 900、28/60 格");
      assert.ok(!/Kaiti|STKaiti/.test(e.font), "不是楷體");
      assert.equal(e.fill, "#4E260C", "用格線色"); assert.equal(e.base, "alphabetic");
    }
  }
  const mod = cut(src, "/* ASTRA-SALON-13", "})(window);", "模組");
  assert.ok(!/Kaiti/.test(mod) && !/\['楚',120\]/.test(mod), "模組裡不再有楷體四字");
}
/* (c) 平面棋盤河界那段跟 main 逐字相同（main 2026-12-20 的雜湊）；01-board.js 也沒有寫實棋席的東西 */
const FLAT_SHA = "e6f026389331d1634ab5884bc11428338f2699986fb0e97deed533bc85b70145";
function checkFlat(board) {
  assert.equal(sha(cut(board, "  // 8. 楚河漢界", "  // 9. 座標", "平面河界")), FLAT_SHA, "平面棋盤第 8 段（楚河漢界）要跟 main 一樣");
  assert.ok(!/parkRiver|riverOf|XQRealSalon/.test(board), "01-board.js 不碰寫實棋席");
}
/* (d) 目前畫風：salon＝null 時棋盤照原本 drawBoard，drawBoard0（含河界）跟 main 一樣、翻面不重畫棋盤 */
const D0_SHA = "f3a5332c2b7441fc586769ba6eaf6c234b49d16dcac05a016870e73a7e5b9dd5";
function checkNow(src) {
  assert.equal(sha(cut(src, "  function drawBoard0(", "\n  // 棋子面", "drawBoard0")), D0_SHA, "目前畫風的 drawBoard0 要跟 main 一樣");
  const dl = cut(src, "const drawLocalBoard=", "\n    };", "drawLocalBoard") + "\n    };";
  const log = [];
  vm.runInContext(dl + "\ndrawLocalBoard({},10,10,null)", vm.createContext({ salon: null, LOOK: { riverOf: () => { log.push("riverOf") } }, JSON, localStorage: { getItem: () => null },
    drawBoard: () => log.push("drawBoard"), salonRiver: () => log.push("salonRiver"), window: { XQRealSalon: { board: () => log.push("salon") } } }));
  assert.deepEqual(log, ["drawBoard"], "salon＝null 只走原本 drawBoard，不碰河界");
  const fl = src.match(/if\(nf!==flip\)\{flip=nf;prevB=null\}try\{fm3Sync\(o\.form\)\}catch\(e\)\{\}(if\([^)]*\)\{RFLIP=flip;updateBoard\?\.\(\)\})/);
  assert.ok(fl && /^if\(salon&&/.test(fl[1]), "翻面重畫只在 salon 時");
  let up = 0; const code = "let flip=false,RFLIP=false,prevB=1,nf=true;const fm3Sync=()=>{},o={};" + fl[0] + ";up";
  assert.equal(vm.runInContext(code, vm.createContext({ salon: null, updateBoard: () => up++, get up() { return up } })), 0, "目前畫風翻面不重畫棋盤");
  assert.equal(vm.runInContext(code, vm.createContext({ salon: {}, updateBoard: () => up++, get up() { return up } })), 1, "寫實翻面重畫棋盤");
}

test("(a) 河界資料：九朝用 RIVER_IMG 同一張、隋五代元用 riverGlyphs、經典給格線色；parkLook0 交出、park3d 接上", () => { checkRiverData(BOARD, CPU, P3); checkSalonRiver(P3) });
test("(b) 寫實棋盤：朝代圖貼滿河界那一格、比例 8:1、沒有楷體字疊上去；經典照平面原字樣，翻面對調", () => checkDraw(P3));
test("(c) 平面棋盤河界那段跟 main 逐字相同", () => checkFlat(BOARD));
test("(d) 目前畫風的 3D 棋盤路徑不變", () => checkNow(P3));
test("改壞驗證：拿掉河界圖、改回楷體、不用字圖、parkLook0 不交、平面被改、目前畫風也重畫，對應檢查都要紅", () => {
  const mut = (s, a, b) => { assert.ok(s.includes(a), "改壞點找不到：" + a.slice(0, 60)); const t = s.split(a).join(b); assert.notEqual(t, s); return t };
  const KAI = "g.font='bold 61px \"Kaiti TC\",\"STKaiti\",\"Songti TC\",\"Noto Serif TC\",serif';\n  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#3f1c0c';\n  for(let [ch,x] of [['楚',120],['河',257],['漢',543],['界',680]])g.fillText(ch,x,454);";
  const cases = [
    ["拿掉河界圖（不 drawImage）", () => checkDraw(mut(P3, "g.drawImage(river.im,0,400,800,100)", "0"))],
    ["改回楷體四字（朝代圖上再寫字）", () => checkDraw(mut(P3, "g.drawImage(river.im,0,400,800,100)}", "g.drawImage(river.im,0,400,800,100);" + KAI + "}"))],
    ["經典改回楷體", () => checkDraw(mut(P3, "g.font='900 46.67px \"Noto Serif TC\"", "g.font='bold 61px \"Kaiti TC\""))],
    ["河界貼錯位置（整格往下半格）", () => checkDraw(mut(P3, "g.drawImage(river.im,0,400,800,100)", "g.drawImage(river.im,0,450,800,100)"))],
    ["不用字圖、九朝都用字形", () => checkRiverData(BOARD, mut(CPU, "rimg=eR&&RIVER_IMG[RIVER_IMG_OF[eR.k]];", "rimg=null;"), P3)],
    ["字形不照翻面", () => checkRiverData(BOARD, mut(CPU, "riverGlyphs(eR.k,G,flip,", "riverGlyphs(eR.k,G,false,"), P3)],
    ["parkLook0 不交 riverOf", () => checkRiverData(BOARD, mut(CPU, ',riverOf:typeof parkRiver==="function"?parkRiver:null}}', "}}"), P3)],
    ["park3d 不把河界交給棋席", () => checkRiverData(BOARD, CPU, mut(P3, "salon.boardImage,salonRiver());return", "salon.boardImage);return"))],
    ["圖載好不重畫", () => checkSalonRiver(mut(P3, "im.onload=()=>updateBoard?.();", ""))],
    ["平面棋盤河界被改（字圖改 meet）", () => checkFlat(mut(BOARD, 'height="${py(5)-py(4)-3}" preserveAspectRatio="xMidYMid slice"', 'height="${py(5)-py(4)-3}" preserveAspectRatio="xMidYMid meet"'))],
    ["目前畫風翻面也重畫", () => checkNow(mut(P3, "if(salon&&RFLIP!==flip)", "if(RFLIP!==flip)"))],
    ["目前畫風 drawBoard0 河界被改", () => checkNow(mut(P3, "if(!L.riverDone){", "if(true){"))]];
  for (const [n, f] of cases) { let msg = "";
    assert.throws(() => { try { f() } catch (e) { msg = e.message; throw e } }, e => e instanceof assert.AssertionError && !/改壞點找不到/.test(e.message), "改壞後應該紅：" + n);
    console.log("改壞「" + n + "」→ 紅：" + msg.split("\n")[0].slice(0, 80)) }
});
