// 12/11 英文術語卡（象棋規則 › 術語，m/03-home-quiz.js）：英文介面卡片標題、說明、搜尋、說明卡都用英文。
//   ① 59 個術語每個都有英文名和英文說明，不含中日韓字元、英文名不重複（vm 實跑 rulesTermName／rulesTermDesc）
//   ② 有例局的 14 個：卡片標題就是例局題意裡的英文名（RULES_TERM_EN 原值不改，跟 rulesTermEn 組出的題意一致）
//   ③ 對照表沒有多出 terms.json 沒有的術語；卡片說明摘要不在字中間斷
//   ④ 版面：英文名太長先縮字（最小 12px），縮到 12px 還放不下才換行，不用 … 截（vm 實跑 rulesTermFit）
//   ⑤〔原始碼〕英文分支接線：卡片、搜尋、說明卡、出處說明走英文；中文介面的寫法不變
//   ⑥ 英文介面搜尋提示字說英文、中文都能搜（#713 後英文名也搜得到），不寫「Chinese names」、320 寬不被截；英文大寫也搜得到
// 用法：node source/run-tests.js test-terms-en-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const QZ = rd("xiangqi-db/m/03-home-quiz.js");
const D = JSON.parse(rd("xiangqi-lab/site/data/terms.json"));
const CJK = /[⺀-鿿豈-﫿＀-￯]/;

/* 從 const RULES_TERM_EN= 切到 rulesTermFitAll 定義結尾，放進沙盒跑 */
function load(extra) {
  const a = QZ.indexOf("const RULES_TERM_EN="), z0 = QZ.indexOf("function rulesTermFitAll(){", a), z = QZ.indexOf("\n", z0);
  assert.ok(a >= 0 && z0 > a && z > z0, "找不到 RULES_TERM_EN 到 rulesTermFitAll 這一段");
  const m = QZ.match(/cap\.textContent=EN\?(`[^`]*`):/);
  assert.ok(m, "找不到英文題意樣板");
  const c = Object.assign({ getComputedStyle: (el) => ({ fontSize: el.style.fontSize || el.baseFz + "px" }) }, extra || {});
  vm.createContext(c);
  vm.runInContext(QZ.slice(a, z) + ";this.R={EN:RULES_TERM_EN,MORE:RULES_TERM_EN_MORE,DESC:RULES_TERM_DESC_EN,NOTE:RULES_TERM_NOTE_EN,name:rulesTermName,desc:rulesTermDesc,pv:rulesTermPreview,en:rulesTermEn,fit:rulesTermFit,cap:(t)=>" + m[1] + "};", c);
  return c.R;
}

test("① 59 個術語在英文介面都有英文名和英文說明，不含中日韓字元、英文名不重複", () => {
  const R = load(), seen = new Map();
  assert.equal(D.items.length, 59, "terms.json 術語數變了（實際 " + D.items.length + "），對照表要一起補");
  for (const t of D.items) {
    const n = R.name(t.n), d = R.desc(t), p = R.pv(d);
    assert.ok(n && n !== t.n, t.n + " 沒有英文名");
    assert.ok(!CJK.test(n), t.n + " 的英文名夾中文：" + n);
    assert.ok(d && d !== t.d, t.n + " 沒有英文說明");
    assert.ok(!CJK.test(d), t.n + " 的英文說明夾中文：" + d);
    assert.ok(!CJK.test(p) && p.length > 0, t.n + " 的卡片摘要不對：" + p);
    assert.ok(!seen.has(n.toLowerCase()), "英文名重複：" + n + "（" + seen.get(n.toLowerCase()) + "、" + t.n + "）");
    seen.set(n.toLowerCase(), t.n);
  }
  assert.ok(!CJK.test(R.NOTE), "出處說明英文版夾中文");
});

test("② 有例局的 14 個：RULES_TERM_EN 原值不改，卡片標題跟例局題意裡的英文名一致", () => {
  const R = load(), ex = D.items.filter((t) => t.ex);
  const WANT = { "對面笑（白臉將）": "Flying General", "馬後炮": "Horse-backed Cannon", "臥槽馬": "Horse in the Trough", "掛角馬": "Corner Horse", "雙車錯": "Twin Chariots Cross", "重炮": "Double Cannons", "悶宮": "Smothered mate", "夾車炮": "Cannon-Backed Chariot", "鐵門栓": "Iron Bolt", "釣魚馬": "Fishing Horse", "拔簧馬": "Spring-Release Horse", "雙馬飲泉": "Two Horses Drinking at the Spring", "大膽穿心": "Bold Strike to the Heart", "悶殺": "Boxed-In General" };
  assert.deepEqual(JSON.parse(JSON.stringify(R.EN)), WANT, "RULES_TERM_EN 的 14 個英文名被改了");
  assert.equal(ex.length, 14, "有例局的術語數變了（實際 " + ex.length + "）");
  for (const t of ex) {
    const title = R.name(t.n), q = R.cap(t);
    assert.equal(title, WANT[t.n], t.n + " 卡片標題不是例局用的英文名");
    assert.ok(q.includes('"' + title + '"'), t.n + " 例局題意跟卡片標題對不起來：標題 " + title + "／題意 " + q);
  }
  for (const k of Object.keys(R.MORE)) assert.ok(!(k in R.EN), k + " 在兩張英文名表都有，會對不起來");
});

test("③ 對照表只放 terms.json 有的術語；卡片摘要在空白處斷、結尾加 …", () => {
  const R = load(), names = new Set(D.items.map((t) => t.n));
  for (const k of Object.keys(R.MORE)) assert.ok(names.has(k), "英文名表多了 terms.json 沒有的：" + k);
  for (const k of Object.keys(R.DESC)) assert.ok(names.has(k), "說明表多了 terms.json 沒有的：" + k);
  assert.equal(Object.keys(R.EN).length + Object.keys(R.MORE).length, 59);
  assert.equal(Object.keys(R.DESC).length, 59);
  for (const t of D.items) {
    const d = R.desc(t), p = R.pv(d);
    if (d.length <= 90) { assert.equal(p, d); continue }
    assert.ok(p.endsWith("…") && p.length <= 91, t.n + " 摘要太長或沒加 …：" + p);
    const body = p.slice(0, -1);
    assert.ok(d.startsWith(body), t.n + " 摘要不是說明的開頭");
    assert.ok(/[\s,;:(]/.test(d.charAt(body.length)) || /[\s,;:(]/.test(d.charAt(body.length - 1)) || /\s/.test(d.slice(body.length, body.length + 2)), t.n + " 摘要斷在字中間：" + p);
  }
  /* 查不到表時退回原文（新術語上線前不會變成空白） */
  assert.equal(R.name("新術語"), "新術語");
  assert.equal(R.desc({ n: "新術語", d: "說明" }), "說明");
});

test("④ 版面：英文名太長先縮字到放得下（最小 12px），12px 還放不下才換行", () => {
  /* 假元素：字寬＝字數×字級×0.5；clientWidth 是可用寬度 */
  const mk = (txt, w) => {
    const cls = new Set();
    return { txt, baseFz: 15, style: { fontSize: "" }, clientWidth: w, get scrollWidth() { return Math.ceil(txt.length * (parseFloat(this.style.fontSize) || 15) * 0.5) },
      classList: { add: (x) => cls.add(x), remove: (x) => cls.delete(x), contains: (x) => cls.has(x) } };
  };
  const R = load();
  const a = mk("Iron Bolt", 194); R.fit(a);
  assert.equal(a.style.fontSize, "", "放得下的不縮字");
  assert.ok(!a.classList.contains("tm-wrap"));
  const b = mk("Two Horses Drinking at the Spring", 230); R.fit(b);
  const fz = parseFloat(b.style.fontSize);
  assert.ok(fz < 15 && fz >= 12, "放不下要縮字（實際 " + b.style.fontSize + "）");
  assert.ok(b.scrollWidth <= b.clientWidth, "縮完要放得下");
  assert.ok(!b.classList.contains("tm-wrap"), "縮字放得下就不換行");
  const c = mk("Two Horses Drinking at the Spring", 120); R.fit(c);
  assert.equal(c.style.fontSize, "12px", "最小 12px，不再更小");
  assert.ok(c.classList.contains("tm-wrap"), "12px 還放不下改換行，不截字");
  const h = mk("Iron Bolt", 0); R.fit(h);
  assert.equal(h.style.fontSize, "", "還沒排版（分頁藏著、寬 0）不動");
});

test("⑥ 英文介面搜尋提示字：說得出英文、中文都能搜，不再寫「Chinese names」，不夾中文；320 寬放得下（16px 約 7.7px／字，文字區 238px）", () => {
  const m = QZ.match(/if\(EN\)\{qi\.placeholder=("[^"]*")/);
  assert.ok(m, "找不到英文介面的搜尋提示字");
  const ph = JSON.parse(m[1]);
  assert.ok(!/chinese names/i.test(ph), "提示字還寫只能用中文名搜：" + ph);
  assert.ok(/english/i.test(ph) && /chinese/i.test(ph), "提示字要說英文、中文都能搜：" + ph);
  assert.ok(!CJK.test(ph), "英文提示字夾中文：" + ph);
  assert.ok(ph.length <= 30, "提示字太長，320 寬會被截（" + ph.length + " 字）：" + ph);
  assert.ok(QZ.includes('<input id="q" placeholder="搜尋術語，如：馬後炮、屏風馬">'), "中文提示字（12/11 縮成 13 字，320 寬放得下）");
  /* 提示字講的要做得到：英文名不分大小寫搜得到 */
  const R = load(), kl = "SCREEN HORSES".toLowerCase();
  const hit = D.items.filter((t) => R.name(t.n).toLowerCase().includes(kl) || R.desc(t).toLowerCase().includes(kl)).map((t) => t.n);
  assert.ok(hit.includes("屏風馬"), "英文大寫 SCREEN HORSES 搜不到屏風馬");
});

test("〔原始碼〕⑤ 英文分支接線：卡片、搜尋、說明卡、出處走英文；中文寫法不變；版面樣式不截字", () => {
  assert.ok(QZ.includes('<span class="tm-n">${esc(rulesTermName(t.n))}</span>'), "卡片標題要用 rulesTermName");
  assert.ok(QZ.includes("const d=rulesTermDesc(t),pv=rulesTermPreview(d);"), "卡片說明要用英文");
  assert.ok(QZ.includes("rulesTermName(t.n).toLowerCase().includes(kl)||rulesTermDesc(t).toLowerCase().includes(kl)"), "英文介面要能用英文搜尋");
  assert.ok(QZ.includes("sheet(TEN?rulesTermName(t.n):t.n,"), "說明卡標題要用英文名");
  assert.ok(QZ.includes("${esc(TEN?rulesTermDesc(t):t.d)}"), "說明卡內文要用英文說明");
  assert.ok(QZ.includes("textContent=EN?RULES_TERM_NOTE_EN:d.note"), "出處說明要有英文版");
  /* 中文介面原本的寫法還在 */
  assert.ok(QZ.includes("<b>${esc(t.n)}${t.ex||t.op||t.sh?' <span class=\"pill\" style=\"font-size:11px\">有例局</span>':\"\"}</b><span>${esc(t.d.slice(0,40))}${t.d.length>40?\"…\":\"\"}</span>"));
  assert.ok(QZ.includes("(!k||t.n.includes(k)||t.d.includes(k)||"), "中文搜尋照舊");
  /* 版面樣式：名字不折不截、整行可換行、摘要可換行 */
  const all = QZ.slice(QZ.indexOf("function rulesTermCss(){"), QZ.indexOf("function rulesTermFit(el){"));
  assert.ok(all.includes("b.tm-h{display:flex;flex-wrap:wrap;"), "標題列要能換行");
  assert.ok(all.includes("span.tm-n{display:block;flex:none;max-width:100%;font-size:inherit;color:inherit;white-space:nowrap;overflow:visible;text-overflow:clip}"), "英文名不縮、不截");
  assert.ok(all.includes("span.tm-p{display:inline-block;flex:none;"), "Example 標籤不縮");
  assert.ok(all.includes("span.tm-d{white-space:normal;overflow:visible;text-overflow:clip;"), "摘要可換行、不用 … 切");
  assert.ok(!/tm-[a-z]+\{[^}]*text-overflow:ellipsis/.test(all), "英文術語卡不能用 ellipsis");
  assert.ok(QZ.includes('h.innerHTML=`<span class="tm-sn">${esc(rulesTermName(t.n))}</span>`;rulesTermFit(h.firstChild)'), "說明卡標題包一層再量（.sh-t 右邊 padding 不算進 scrollWidth）");
});
