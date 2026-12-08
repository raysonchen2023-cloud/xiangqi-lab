// 12/08 W361②：iOS 建置 9 Duo 外螢幕英文首頁，「Pass and play」標籤往上讓 25px 就撞到上面的「Today's picks」，還疊在「Continue the Prelude」卡上 9.5pt。
// 修法：mnqPlace（純函式）候選「只往上」「往上再左右挪」「只往左右讓出底部那排」，挑不撞底部那排、不撞其他標籤（留 4px）、不出頁面、位移最小的；都不行照舊只往上。
// 這裡直接測 mnqPlace，再用假 DOM 跑 mnqDodge 確認 margin-left／margin-top 真的套上；含改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w361-en-place-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07mnq-mainquest.js"), "utf8");

function grab(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw Error("找不到 " + name);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
const rect = (t, b, l, r) => ({ top: t, bottom: b, left: l, right: r, width: r - l, height: b - t });
const hit = (a, b, g) => a.left < b.right + g && a.right > b.left - g && a.top < b.bottom + g && a.bottom > b.top - g;
const move = (q, [x, y]) => rect(q.top + y, q.bottom + y, q.left + x, q.right + x);
function load(src) { const ctx = vm.createContext({}); vm.runInContext([grab(src, "mnqHit"), grab(src, "mnqPlace")].join("\n"), ctx); return ctx; }

/* 照建置 9 量到的形狀：頁面 466 寬；底部那排 123～343、頂在 404.9；
   Pass and play 在 140～290、底在 439.4（要往上 41 才讓開）；Today's picks 在左上 10～170、底在 380.6（往上 41 會撞到） */
const B = rect(0, 678, 0, 466), BAR = rect(404.9, 664, 123, 343);
const PASS = rect(410.6, 439.4, 140, 290), PICKS = rect(352, 380.6, 10, 170);
function caseEn(ctx) { return ctx.mnqPlace(PASS, BAR, [PICKS], B); }

test("英文 Duo：上面讓不了就往右挪，不撞底部那排、不撞 Today's picks、不出畫面", () => {
  const ctx = load(SRC);
  const d = caseEn(ctx), r = move(PASS, d);
  assert.ok(!(r.bottom > BAR.top - 6 && r.top < BAR.bottom && r.right > BAR.left - 4 && r.left < BAR.right + 4), "不能再壓底部那排：" + JSON.stringify(d));
  assert.ok(!hit(r, PICKS, 4), "不能撞 Today's picks：" + JSON.stringify(d));
  assert.ok(r.left >= 2 && r.right <= 464 && r.top >= 2, "不能出頁面：" + JSON.stringify(d));
  assert.ok(d[0] !== 0, "這個形狀只往上一定撞，要有左右挪");
});

test("沒壓到就不動；只往上就夠時照舊只往上（位移最小）", () => {
  const ctx = load(SRC);
  assert.deepEqual([...ctx.mnqPlace(rect(300, 330, 140, 290), BAR, [PICKS], B)], [0, 0]);
  const q = rect(400, 420, 140, 290), d = [...ctx.mnqPlace(q, BAR, [rect(100, 130, 10, 170)], B)];
  assert.deepEqual(d, [0, -ctx.mnqHit(q, BAR)]);
});

test("怎麼挪都不行時照舊只往上，不比以前差", () => {
  const ctx = load(SRC);
  const wall = [rect(0, 400, 0, 466)];   /* 上面整片都是別的標籤 */
  const q = rect(410, 440, 140, 290);
  assert.deepEqual([...ctx.mnqPlace(q, BAR, wall, rect(0, 678, 0, 300))], [0, -ctx.mnqHit(q, BAR)]);
});

test("mnqDodge 真的把左右位移套到 margin-left，並標 mnq-dg", () => {
  const mk = (r) => { const e = { style: { marginTop: "", marginLeft: "" }, cls: new Set() };
    e.classList = { contains: (c) => e.cls.has(c), add: (c) => e.cls.add(c), remove: (c) => e.cls.delete(c) };
    e.getBoundingClientRect = () => move(r, [parseFloat(e.style.marginLeft) || 0, parseFloat(e.style.marginTop) || 0]); return e; };
  const pass = mk(PASS), picks = mk(PICKS);
  const bar = { contains: () => false, getBoundingClientRect: () => BAR };
  const P = { getBoundingClientRect: () => B, querySelectorAll: () => [picks, pass] };
  const ctx = vm.createContext({ r07HitSoon() { ctx.__hit = 1; } });
  vm.runInContext([grab(SRC, "mnqHit"), grab(SRC, "mnqPlace"), grab(SRC, "mnqDodge")].join("\n"), ctx);
  ctx.mnqDodge(P, bar);
  assert.ok(pass.cls.has("mnq-dg"));
  assert.notEqual(pass.style.marginLeft, "", "要有 margin-left");
  const r = pass.getBoundingClientRect();
  assert.ok(!hit(r, PICKS, 4) && !(r.bottom > BAR.top - 6 && r.top < BAR.bottom && r.right > BAR.left - 4 && r.left < BAR.right + 4));
  assert.equal(picks.cls.has("mnq-dg"), false, "沒壓到的標籤不動");
  assert.equal(ctx.__hit, 1);
  /* 再跑一次：先清掉自己推的，再重算，結果一樣（不會越推越遠） */
  const m1 = [pass.style.marginLeft, pass.style.marginTop];
  ctx.mnqDodge(P, bar);
  assert.deepEqual([pass.style.marginLeft, pass.style.marginTop], m1);
});

test("改壞驗證：不看其他標籤、不看頁面邊界，測試要抓到", () => {
  const p = grab(SRC, "mnqPlace");
  const noOthers = p.replace("return!(O||[]).some(", "return true||!(O||[]).some(");
  assert.notEqual(noOthers, p);
  const c1 = vm.createContext({}); vm.runInContext(grab(SRC, "mnqHit") + "\n" + noOthers, c1);
  assert.ok(hit(move(PASS, c1.mnqPlace(PASS, BAR, [PICKS], B)), PICKS, 4), "不看其他標籤時會撞 Today's picks（抓到）");
  const noBox = p.replace("if(B&&(", "if(false&&(");
  assert.notEqual(noBox, p);
  const c2 = vm.createContext({}); vm.runInContext(grab(SRC, "mnqHit") + "\n" + noBox, c2);
  const q = rect(410, 440, 140, 290), d = c2.mnqPlace(q, BAR, [rect(0, 400, 0, 466)], rect(0, 678, 0, 300)), r = move(q, d);
  assert.ok(r.right > 298 || r.left < 2, "不看頁面邊界時會挪出頁面（抓到）：" + JSON.stringify([...d]));
});
