// W301／W303（12/03 iPhone Duo 內螢幕，半開、全開）：平板橫向兩欄版面右欄變窄時的兩處版面。
// W301：3D 同桌右欄 6 顆動作鈕每顆約 49pt，字擠成一字一行 → 按鈕列內容寬 <346px 且看得到 6 顆以上時排成兩列（一列 3 顆；7～8 顆一列 4 顆）。
// W303：對局頁「🧊 3D 場景」鈕外框壓到「📜 本局棋規」膠囊右框 → 3D 場景那一列內容寬 <400px 時按鈕往下排一行、照舊靠右。
// 兩條都用具名容器查詢（xqacts、xq3db），容器名字只在兩欄的媒體查詢裡設；寬的時候（iPad、桌機、手機直向）不會成立。
// 這支解析 m.css 的區塊、照數字實算各尺寸會不會進這兩條，最後一項把修正拿掉／改壞，確認判得出來。
// 用法：node source/run-tests.js test-w301-duo-narrow-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const CSS = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m.css"), "utf8").replace(/\r\n/g, "\n");
const TWO_COL = "@media (orientation:landscape) and (min-width:900px) and (min-height:600px)";

/* 把 CSS 拆成最上層的區塊：[{head, body}]（數大括號；註解先拿掉） */
function topBlocks(css) {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, ""), out = [];
  let i = 0;
  while (i < s.length) {
    const o = s.indexOf("{", i); if (o < 0) break;
    let d = 0, j = o;
    for (; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}") { d--; if (!d) break } }
    out.push({ head: s.slice(i, o).trim(), body: s.slice(o + 1, j) });
    i = j + 1;
  }
  return out;
}
/* 區塊內的規則：[{sel, decl:{屬性:值}}] */
function rules(body) {
  return topBlocks(body).map((b) => ({ sel: b.head, decl: Object.fromEntries(b.body.split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const k = d.indexOf(":"); return [d.slice(0, k).trim(), d.slice(k + 1).trim()] })) }));
}
/* @container 名稱 (width < Npx) → N；找不到回 null */
function cqLimit(blocks, name) {
  const b = blocks.find((x) => new RegExp("^@container\\s+" + name + "\\s*\\(").test(x.head));
  if (!b) return null;
  const m = /\(\s*width\s*<\s*(\d+(?:\.\d+)?)px\s*\)/.exec(b.head);
  return m ? { n: +m[1], rules: rules(b.body) } : { n: NaN, rules: rules(b.body) };
}

/* 尺寸（px，內容寬＝右欄寬減左右內距）：
   按鈕列 .actions 左右內距各 4px；3D 右欄＝clamp(320px,30cqw,400px)＋24（m.css 3D 那條多扣了 24）。
   Duo 內螢幕 951 寬、右安全區 84 → 30cqw＝253 → 右欄 344、內容 336（W63 b6 截圖量到每顆 49×43：6×49＋5×8＝334）；
   iPad mini 1133 寬 → 內容 349（每顆 51、一行放得下）；11 吋 iPad 1180 寬 → 363（W233 實測每顆 54）；13 吋 iPad 3D 右欄 400＋… → 392 以上。
   （12/03 用瀏覽器照 m.css 搭假頁面、各尺寸量過：951×669 3D 內容 336、1133×744 349、1180×820 363。）
   3D 場景那一列 .pk3d-back 左右內距各 10px；Duo 平面棋盤右欄約 320～345px、iPad 平面棋盤右欄約 510px 以上（W＝寬−安全區−24、棋盤寬＝(高−24)×560/620）。 */
const ACTS = { duo: 336, ipadMini: 349, ipad11: 363, ipad13: 392 };
const BACK = { duo: 345 - 20, ipad: 510 - 20 };
const NEED = 51;   /* 橫排「圖示＋間距＋兩個字」要的寬（W233：24＋4＋23） */

/* 檢查：回傳問題清單（空＝全對）。改壞驗證拿同一支函式跑改過的 CSS */
function problems(css) {
  const P = [], B = topBlocks(css);
  /* ① 容器名字只在兩欄媒體查詢裡設 */
  const twoColWith = (n) => B.some((b) => b.head === TWO_COL && rules(b.body).some((r) => r.sel === ".view.fixed:has(> #bbox)>" + n.sel && r.decl.container === n.name + " / inline-size"));
  if (!twoColWith({ sel: ".actions", name: "xqacts" })) P.push("兩欄媒體查詢裡沒有把 .actions 設成 xqacts 容器");
  if (!twoColWith({ sel: ".pk3d-back", name: "xq3db" })) P.push("兩欄媒體查詢裡沒有把 .pk3d-back 設成 xq3db 容器");
  for (const n of ["xqacts", "xq3db"]) {
    const outside = B.filter((b) => !/^@container/.test(b.head) && b.head !== TWO_COL && new RegExp("container\\s*:\\s*" + n + "\\b").test(b.head + "{" + b.body));
    if (outside.length) P.push(n + " 容器在兩欄版面以外也設了：" + outside.map((b) => b.head).join("、"));
  }
  /* ② 動作列：flex-wrap（平常基準 0 不會換行），容器查詢門檻落在 Duo 和 11 吋 iPad 中間 */
  const acts = B.filter((b) => b.head === TWO_COL).flatMap((b) => rules(b.body)).find((r) => r.sel === ".view.fixed:has(> #bbox)>.actions");
  if (!acts || acts.decl["flex-wrap"] !== "wrap") P.push(".actions 在兩欄版面要 flex-wrap:wrap");
  const A = cqLimit(B, "xqacts");
  if (!A) P.push("沒有 @container xqacts");
  else {
    if (!(ACTS.duo < A.n)) P.push(`Duo 按鈕列內容寬 ${ACTS.duo}px 沒進 xqacts（門檻 ${A.n}）`);
    if (ACTS.ipadMini < A.n || ACTS.ipad11 < A.n || ACTS.ipad13 < A.n) P.push(`iPad 也會進 xqacts（門檻 ${A.n}，mini ${ACTS.ipadMini}、11 吋 ${ACTS.ipad11}、13 吋 ${ACTS.ipad13}）：寬版外觀被改到`);
    /* 門檻以上（6 顆、間距 8）每顆放得下 NEED → 門檻不能超過 6×NEED＋40，不然一行放得下也換行 */
    if (A.n > 6 * NEED + 5 * 8) P.push(`門檻 ${A.n} 太寬，每顆還放得下（${6 * NEED + 5 * 8} 以上）時也換行`);
    const six = A.rules.find((r) => /nth-child\(6 of :not\(\[hidden\]\)\)\)\s*>\s*button$/.test(r.sel));
    if (!six) P.push("xqacts 裡沒有「看得到 6 顆以上」的規則");
    else {
      const basis = /^1 0 (\d+)%$/.exec(six.decl.flex || "");
      if (!basis) P.push("6 顆時按鈕 flex 要是 1 0 N%：" + six.decl.flex);
      else {
        const pct = +basis[1], perRow = Math.floor(100 / pct);
        if (perRow !== 3) P.push(`6 顆時一列要 3 顆，現在 ${perRow}`);
        const w = (ACTS.duo - (perRow - 1) * 8) / perRow;
        if (w < NEED) P.push(`Duo 換成兩列後每顆 ${w.toFixed(1)}px，還是放不下 ${NEED}px`);
      }
    }
    const seven = A.rules.find((r) => /nth-child\(7 of :not\(\[hidden\]\)\)\)\s*>\s*button$/.test(r.sel));
    if (!seven || !/^1 0 2\d%$/.test(seven.decl.flex || "")) P.push("7 顆以上要一列 4 顆（flex 1 0 2x%）");
  }
  /* ③ 3D 場景鈕：窄時按鈕往下 46px（＝手機 ≤359px 那條的位置），寬時不進 */
  const K = cqLimit(B, "xq3db");
  if (!K) P.push("沒有 @container xq3db");
  else {
    if (!(BACK.duo < K.n)) P.push(`Duo 3D 場景那一列內容寬 ${BACK.duo}px 沒進 xq3db（門檻 ${K.n}）`);
    if (BACK.ipad < K.n) P.push(`iPad 平面棋盤也會進 xq3db（門檻 ${K.n}）`);
    const r = K.rules.find((x) => x.sel === ".rule-note:not([open])+.pk3d-back button");
    if (!r) P.push("xq3db 裡沒有 .rule-note:not([open])+.pk3d-back button");
    else if (r.decl["margin-top"] !== "32px") P.push("3D 場景鈕 margin-top 要 32px（-14 → 32，加上外層 -30 跟手機窄螢幕 2 差的 32，共 46）：" + r.decl["margin-top"]);
  }
  return P;
}

test("〔混合〕W301／W303 新規則都在，照數字算 Duo 會進、iPad 不會進", () => {
  assert.deepEqual(problems(CSS), []);
});

test("〔原始碼〕寬版原本的規則沒動：動作列單列、棋規膠囊和 3D 場景鈕同一行", () => {
  const B = topBlocks(CSS), top = B.filter((b) => !b.head.startsWith("@")), all = top.map((b) => ({ sel: b.head, decl: rules(b.head + "{" + b.body + "}")[0].decl }));
  const last = (sel) => { const r = all.filter((x) => x.sel === sel); assert.ok(r.length, "找不到 " + sel); return Object.assign({}, ...r.map((x) => x.decl)) };
  assert.equal(last(".actions button").flex, "1", "動作鈕平常照舊 flex:1（基準 0，加 flex-wrap 也不會換行）");
  assert.equal(last(".rule-note+.pk3d-back")["margin-top"], "-30px", "3D 場景鈕平常照舊疊在棋規那一行");
  assert.equal(last(".pk3d-back button")["margin-top"], "-14px");
  /* 原本的兩欄媒體查詢（第一個）內容沒被加東西：容器名字放在另一個同名區塊 */
  const first = B.find((b) => b.head === TWO_COL);
  assert.ok(!/xqacts|xq3db/.test(first.body), "原本的兩欄區塊沒被改");
  assert.ok(/container-type:size/.test(first.body), "原本的尺寸容器還在");
  /* 新容器查詢只有兩個，選擇器都只碰按鈕和 3D 場景鈕 */
  const cq = B.filter((b) => b.head.startsWith("@container"));
  assert.deepEqual(cq.map((b) => b.head.split(/\s+/)[1]).sort(), ["xq3db", "xqacts"]);
});

test("〔原始碼〕檔案格式：沒有 CRLF、新區塊沒有 // 註解", () => {
  const raw = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m.css"), "utf8");
  assert.ok(!raw.includes("\r"), "m.css 不能有 CR");
  const i = raw.indexOf("W301／W303");
  assert.ok(i > 0);
  assert.ok(!/(^|[^:])\/\/(?!\s*$)/m.test(raw.slice(i).replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)/g, "")), "新區塊不能有 // 註解");
});

test("〔混合〕改壞驗證：修正拿掉或門檻改壞都判得出來，原版當對照組是綠的", () => {
  const ok = problems(CSS);
  console.log("對照組（原版）問題數：" + ok.length);
  assert.deepEqual(ok, []);
  const start = CSS.indexOf("/* W301／W303");
  assert.ok(start > 0, "找得到 W301 區塊");
  const muts = [
    ["整段 W301／W303 拿掉", (s) => s.slice(0, start)],
    ["xqacts 門檻改成 350px（會碰到 iPad mini）", (s) => s.replace("@container xqacts (width < 346px)", "@container xqacts (width < 350px)")],
    ["xqacts 門檻改成 300px（Duo 進不去）", (s) => s.replace("@container xqacts (width < 346px)", "@container xqacts (width < 300px)")],
    ["6 顆的換列規則拿掉", (s) => s.replace(/\n {2}\.actions:has\(> button:nth-child\(6 of :not\(\[hidden\]\)\)\)>button\{[^}]*\}/, "")],
    ["6 顆改成一列 6 顆（16%）", (s) => s.replace("flex:1 0 30%;min-width:0", "flex:1 0 16%;min-width:0")],
    ["flex-wrap 拿掉", (s) => s.replace("container:xqacts / inline-size;flex-wrap:wrap;", "container:xqacts / inline-size;")],
    ["容器名字搬到媒體查詢外", (s) => s.replace(".view.fixed:has(> #bbox)>.pk3d-back{container:xq3db / inline-size}\n}", "}\n.pk3d-back{container:xq3db / inline-size}")],
    ["3D 場景鈕位移改成 0", (s) => s.replace(".rule-note:not([open])+.pk3d-back button{margin-top:32px}", ".rule-note:not([open])+.pk3d-back button{margin-top:0}")],
    ["xq3db 門檻改成 600px（會碰到 iPad）", (s) => s.replace("@container xq3db (width < 400px)", "@container xq3db (width < 600px)")],
  ];
  for (const [name, f] of muts) {
    const bad = f(CSS);
    assert.notEqual(bad, CSS, "改壞沒套上：" + name);
    const p = problems(bad);
    let i = 0; while (i < bad.length && bad[i] === CSS[i]) i++;
    const was = CSS.slice(i, i + 40).replace(/\n/g, "⏎"), now = bad.slice(i, i + 40).replace(/\n/g, "⏎");
    console.log(`改壞「${name}」：第 ${i} 字起「${was}」→「${now}」，抓到 ${p.length} 個問題：${p[0] || "（無）"}`);
    assert.ok(p.length > 0, "沒抓到：" + name);
  }
});
