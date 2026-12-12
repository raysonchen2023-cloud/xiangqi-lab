"use strict";
/* 12/12 開發者「盤查簡體支援的程度是否100% 如果沒有 請立刻修正簡體支援」。正式站簡體模式逐畫面掃 59 頁，畫面文字全轉了，漏的是：
   ① 學習週報畫布的 aria-label（讀螢幕念的整段週報）：zh.js 跳過 CANVAS 時連屬性一起跳過；
   ② 送出 App 的字：分享（navigator.share、原生分享表）、複製到剪貼簿、prompt 備援框；
   ③ iOS 原生：每日提醒通知（橋接寫死繁體）、桌面小工具的資料。小工具固定字、權限說明（zh-Hans.lproj）要改 check-native 鎖住的檔，另開計分規則 PR。
   行為測試用 vm 載入真的 src/zh.js（假 DOM、假 OpenCC）；橋接部分用原始碼檢查。 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const ok = (s, re, m) => assert.ok(re.test(s), (m || "") + " 找不到 " + re);   /* 不把整個檔印出來 */
const SRC = rd("xiangqi-lab/src/zh.js");

function load(mode) {
  const node = (nodeType, nodeName, extra) => Object.assign({ nodeType, nodeName, firstChild: null, nextSibling: null, isConnected: true, attrs: {}, closest: () => null,
    getAttribute(a) { return this.attrs[a] == null ? null : this.attrs[a] }, setAttribute(a, v) { this.attrs[a] = v } }, extra || {});
  const kids = (p, list) => { p.firstChild = list[0] || null; list.forEach((k, i) => { k.nextSibling = list[i + 1] || null }); return p };
  const cv = node(1, "CANVAS"); cv.attrs["aria-label"] = "學習週報：解題 3 題";
  const inp = node(1, "INPUT"); inp.attrs.placeholder = "輸入對手名稱"; inp.attrs.value = "繁體值";
  const p = kids(node(1, "P"), [node(3, "#text", { nodeValue: "學習週報" })]);
  const body = kids(node(1, "BODY"), [cv, inp, p]);
  let onl = null;
  const shared = [], copied = [], prompted = [];
  const ctx = {
    localStorage: { getItem: () => JSON.stringify(mode), setItem() {} },
    navigator: { share: d => { shared.push(d); return Promise.resolve() }, clipboard: { writeText: t => { copied.push(t); return Promise.resolve() } } },
    prompt: (m, v) => { prompted.push([m, v]); return null },
    document: { body, title: "象棋千秋・學習週報", head: { append(s) { onl = s } }, createElement: () => ({}), addEventListener() {} },
    MutationObserver: class { constructor() {} observe() {} },
    window: null, console
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  const finish = () => {
    if (!onl) return;
    ctx.OpenCC = { Converter: () => t => t.replace(/[學習週報題繁體輸對稱遊戲來]/g, c => ({ 學: "学", 習: "习", 週: "周", 報: "报", 題: "题", 繁: "繁", 體: "体", 輸: "输", 對: "对", 稱: "称", 遊: "游", 戲: "戏", 來: "来" })[c]) };
    onl.onload();
  };
  return { ctx, cv, inp, p, shared, copied, prompted, finish };
}
const tick = () => new Promise(r => setImmediate(r));

test("簡體模式：畫布、輸入框的內容不動，但 aria-label、placeholder 要轉（學習週報畫布讀螢幕念的字）", async () => {
  const L = load("cn"); L.finish(); await tick(); await tick();
  assert.equal(L.cv.attrs["aria-label"], "学习周报：解题 3 题", "畫布的 aria-label 要轉簡體");
  assert.equal(L.inp.attrs.placeholder, "输入对手名称", "輸入框的 placeholder 要轉簡體");
  assert.equal(L.inp.attrs.value, "繁體值", "輸入框的值不能動（玩家打的字）");
  assert.equal(L.p.firstChild.nodeValue, "学习周报");
});

test("簡體模式：分享、複製、prompt 送出去的字轉簡體；JSON 不轉；網址不動", async () => {
  const L = load("cn"); L.finish(); await tick();
  const N = L.ctx.navigator;
  await N.share({ title: "學習週報", text: "一起來遊戲：", url: "https://example.com/學" });
  await N.clipboard.writeText("學習週報 3 題");
  await N.clipboard.writeText('{"n":"學習"}');
  L.ctx.window.prompt("複製這個連結：", "https://x.test/");
  assert.deepEqual(JSON.parse(JSON.stringify(L.shared)), [{ title: "学习周报", text: "一起来游戏：", url: "https://example.com/學" }]);
  assert.deepEqual([...L.copied], ["学习周报 3 题", '{"n":"學習"}'], "一般文字轉、JSON 資料原樣");
  assert.equal(L.prompted.length, 1);
  assert.equal(L.ctx.XQ_ZH.out("學習"), "学习", "XQ_ZH.out 給原生分享用");
});

test("繁體模式：分享、複製、prompt 都不包，屬性照舊", async () => {
  const L = load("tw"); await tick();
  const N = L.ctx.navigator;
  await N.share({ title: "學習週報" }); await N.clipboard.writeText("學習");
  assert.deepEqual(JSON.parse(JSON.stringify(L.shared)), [{ title: "學習週報" }]);
  assert.deepEqual([...L.copied], ["學習"]);
  assert.ok(!N.share.__xqCn && !N.clipboard.writeText.__xqCn, "繁體模式不能包");
  assert.equal(L.cv.attrs["aria-label"], "學習週報：解題 3 題");
  assert.equal(L.ctx.XQ_ZH.out("學習"), "學習");
});

test("原生：每日提醒、小工具資料、原生分享在簡體模式給簡體（07gc-native.js、07rv-review.js）", () => {
  const G = rd("xiangqi-db/m/07gc-native.js");
  ok(G, /const gcnCn=\(\)=>\{try\{return gcnLang\(\)!=="en"&&!!window\.XQ_ZH&&XQ_ZH\.mode\(\)==="cn"/);
  ok(G, /lang:gcnCn\(\)\?"cn":gcnLang\(\),termZh:gcnOut\(term\)/, "小工具資料標 cn、節氣轉簡體");
  ok(G, /zh:gcnOut\(s\[1\]/, "小工具三題的中文轉簡體");
  ok(G, /function gcnDqCn\(h,m\)\{[^\n]*\n[^\n]*id:1001,title:t,body:b/, "簡體重排每日提醒（同 id 1001）");
  assert.equal((G.match(/else if\(gcnCn\(\)\)gcnDqCn\(h,m\)/g) || []).length, 2, "開提醒、自動改時間兩處都要重排簡體");
  assert.match(rd("xiangqi-db/m/07rv-review.js"), /d=\{title:zo\("象棋千秋"\),text:zo\("一起來下象棋："\),url\}/, "原生分享表也轉簡體");
});
