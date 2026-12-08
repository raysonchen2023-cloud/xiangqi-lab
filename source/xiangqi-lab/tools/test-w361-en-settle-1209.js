// 12/09 W361③：iOS 建置 10 Duo 外螢幕（466×678）英文首頁，玩家狀態（多一列「More ways to play」）冷啟後
//   a「Pass and play」還是壓在「Prelude」上 9.5pt：1.9 秒那一輪讓位量到的是標籤還在挪的中間位置（Today's picks 403、Pass and play 394，
//     停下來是 387、411），之後沒有人再叫讓位 → 卡在舊數字。修法：每次被叫都在 450ms 後再補量一次。
//   b「Today's picks」左緣 −26 跑出畫面：它本來靠 05 hmClamp 用 marginLeft 推回來，被 mnqDodge 標成 mnq-dg 後 hmClamp 不管、下一輪又被清掉，
//     而 mnqPlace 的候選全都「出頁面」→ 退回只往上。修法：先算拉回頁面的 x0，候選從 x0 起算。
// 形狀照建置 10 模擬器實量（頁面 .home-page 0～382 寬、頂 100；底部那排 113～353、頂 404.9）。最後一項是改壞驗證。
// 用法：node source/run-tests.js test-w361-en-settle-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07mnq-mainquest.js"), "utf8").replace(/\r\n/g, "\n");

function grab(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw Error("找不到 " + name);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const rect = (t, b, l, r) => ({ top: t, bottom: b, left: l, right: r, width: r - l, height: b - t });
const hit = (a, b, g) => a.left < b.right + g && a.right > b.left - g && a.top < b.bottom + g && a.bottom > b.top - g;
const onBar = (q, R) => q.bottom > R.top - 6 && q.top < R.bottom && q.right > R.left - 4 && q.left < R.right + 4;

const PAGE = rect(100, 784, 0, 382), BAR = rect(404.9, 630, 113, 353);
/* 停下來的位置（沒有任何 margin 時） */
const PICKS = rect(387, 415.5, -26.2, 117.8), PASS = rect(410.6, 439.4, 125.5, 271.9);
/* 1.9 秒那一輪量到的中間位置 */
const PICKS_MID = rect(403, 432, -26.2, 117.8), PASS_MID = rect(394, 423, 125.5, 271.9);

function world(src) {
  const timers = [];
  const mk = (base) => { const e = { base, style: { marginTop: "", marginLeft: "" }, cls: new Set() };
    e.classList = { contains: (c) => e.cls.has(c), add: (c) => e.cls.add(c), remove: (c) => e.cls.delete(c) };
    e.getBoundingClientRect = () => { const b = e.base, x = parseFloat(e.style.marginLeft) || 0, y = parseFloat(e.style.marginTop) || 0; return rect(b.top + y, b.bottom + y, b.left + x, b.right + x) };
    return e; };
  const picks = mk(PICKS_MID), pass = mk(PASS_MID);
  const bar = { firstChild: null, contains: () => false, insertBefore() {}, querySelector: () => null, getBoundingClientRect: () => BAR };
  const P = { isConnected: true, getBoundingClientRect: () => PAGE, querySelector: (s) => (s === ".hm-go-bar" ? bar : null), querySelectorAll: () => [picks, pass] };
  const v = { querySelector: (s) => (s === ".home-page" ? P : null) };
  let now = 0;
  const ctx = {
    document: { createElement: () => ({ dataset: {}, setAttribute() {}, style: {} }), getElementById: () => null, fonts: { ready: { then(f) { ctx.__fonts = f } } } },
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: (f) => timers.push({ at: now, f }), setTimeout: (f, ms) => { const t = { at: now + (ms | 0), f }; timers.push(t); return t }, clearTimeout: (t) => { if (t) t.off = 1 },
    ResizeObserver: class { constructor(cb) { this.cb = cb } observe() {} disconnect() {} },
    mnqCss() {}, mnqHomeSync() {}, r07HitSoon() {},
  };
  vm.createContext(ctx);
  vm.runInContext([grab(src, "mnqHit"), grab(src, "mnqPlace"), grab(src, "mnqDodge"), grab(src, "mnqHomeBtn")].join("\n"), ctx);
  const runUntil = (t) => { for (;;) { timers.sort((a, b) => a.at - b.at); const x = timers.find((x) => !x.off && x.at <= t); if (!x) break; x.off = 1; now = x.at; x.f() } now = t };
  return { ctx, picks, pass, v, runUntil,
    open() { ctx.mnqHomeBtn(v) },
    settle() { picks.base = PICKS; pass.base = PASS },   /* 標籤停到最後的位置（沒有觸發任何 resize） */
    fonts() { ctx.__fonts && ctx.__fonts() } };
}

/* 實機那一輪：Today's picks 在中間位置要往上讓，左右挪都會撞到旁邊（也在中間位置）的 Pass and play、往左又出頁面 → 以前全部候選不行、退回只往上，左緣留在 −26 */
test("b：標籤本來就出頁面、左右又被擋住時，mnqPlace 退回的那一步也先拉回頁面（左緣 ≥ 2）、不壓底部那排", () => {
  const ctx = vm.createContext({});
  vm.runInContext(grab(SRC, "mnqHit") + "\n" + grab(SRC, "mnqPlace"), ctx);
  const d = [...ctx.mnqPlace(PICKS_MID, BAR, [PASS_MID], PAGE)], r = rect(PICKS_MID.top + d[1], PICKS_MID.bottom + d[1], PICKS_MID.left + d[0], PICKS_MID.right + d[0]);
  assert.ok(r.left >= PAGE.left + 2, "左緣要在頁面內：" + JSON.stringify(d));
  assert.ok(!onBar(r, BAR), "不能壓底部那排：" + JSON.stringify(d));
});

test("b：右邊出頁面也一樣拉回來；沒出頁面時 x0＝0，跟以前一樣", () => {
  const ctx = vm.createContext({});
  vm.runInContext(grab(SRC, "mnqHit") + "\n" + grab(SRC, "mnqPlace"), ctx);
  const q = rect(410, 438, 300, 400), d = [...ctx.mnqPlace(q, BAR, [], PAGE)];
  assert.ok(q.right + d[0] <= PAGE.right - 2, "右緣要在頁面內：" + JSON.stringify(d));
  const q2 = rect(400, 420, 140, 290);
  assert.deepEqual([...ctx.mnqPlace(q2, BAR, [], PAGE)], [0, -ctx.mnqHit(q2, BAR)]);
});

test("a＋b：冷啟 1.9 秒量到中間位置、之後標籤自己停到最後位置，450ms 後補量一次 → 兩個標籤都讓開、都在頁面內、互不重疊", () => {
  const w = world(SRC);
  w.open(); w.runUntil(800);   /* rAF、90、760 都跑過（量到中間位置） */
  w.fonts();                   /* 1.9 秒：字型載入完又叫一次，量到的還是中間位置 */
  w.settle();                  /* 之後標籤停下來，底部那排大小沒變 → ResizeObserver 不會叫 */
  w.runUntil(5000);
  const a = w.picks.getBoundingClientRect(), b = w.pass.getBoundingClientRect();
  assert.ok(!onBar(b, BAR), "Pass and play 不能壓 Prelude：底 " + b.bottom + "／頂 " + BAR.top);
  assert.ok(!onBar(a, BAR), "Today's picks 不能壓底部那排");
  assert.ok(a.left >= PAGE.left + 2 && b.left >= PAGE.left + 2 && a.right <= PAGE.right - 2 && b.right <= PAGE.right - 2, "都要在頁面內：" + JSON.stringify([a, b]));
  assert.ok(!hit(a, b, 4), "兩個標籤不能疊：" + JSON.stringify([a, b]));
});

test("改壞驗證：拿掉 450ms 補量、拿掉 x0，上面的情境要判失敗", () => {
  const noTail = swap(SRC, "dg=()=>{dg0();const k=++dgN;setTimeout(()=>{if(k===dgN)dg0()},450)}", "dg=()=>{dg0()}");
  const w = world(noTail); w.open(); w.runUntil(800); w.fonts(); w.settle(); w.runUntil(5000);
  assert.ok(onBar(w.pass.getBoundingClientRect(), BAR), "沒有補量時 Pass and play 應該還壓在 Prelude 上（抓到）");
  const noX0 = swap(SRC, "const C=[[x0,-up]];", "const C=[[0,-up]];").replace("return best||[x0,-up]}", "return best||[0,-up]}").replace("C.push([x0-d,-up],[x0+d,-up])", "C.push([-d,-up],[d,-up])");
  const ctx = vm.createContext({});
  vm.runInContext(grab(noX0, "mnqHit") + "\n" + grab(noX0, "mnqPlace"), ctx);
  const d = [...ctx.mnqPlace(PICKS_MID, BAR, [PASS_MID], PAGE)];
  assert.ok(PICKS_MID.left + d[0] < PAGE.left + 2, "沒有 x0 時 Today's picks 應該還在頁面外（抓到）：" + JSON.stringify(d));
});
