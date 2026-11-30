// 11/30 W32（GPL 合規）：App 內「關於與開源授權」的原始碼、引擎原始碼、授權全文連結，要指向這一版的 tag（web-<版號>），
//   不能寫死 main（main 會一直變，跟玩家手上那一版對不起來）。開發中或版號不像正式版（__BUILD__、20261115-test）才退回 main。
//   ① vm 跑 05-settings.js 真的 aboutRef()；② 兩個檔不再寫死 /tree/main/、/blob/main/；③ 07x4 包的那層也用 aboutRef；④ 改壞驗證
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const LAB = path.join(__dirname, ".."), M = path.join(LAB, "../xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const S = rd("05-settings.js"), X = rd("07x4-lobbysafe.js");
/* 從原始碼切出 aboutRef 本體，在 vm 裡用不同 XQ_BUILD 跑 */
function grab(src) {
  const i = src.indexOf("function aboutRef(){");
  assert.ok(i >= 0, "05-settings.js 找不到 aboutRef");
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break }
  return src.slice(i, j + 1);
}
const run = (fn, build) => { const ctx = { window: {} }; if (build !== undefined) ctx.window.XQ_BUILD = build; vm.createContext(ctx); vm.runInContext(fn + ";this.r=aboutRef()", ctx); return ctx.r };

test("aboutRef：正式版號指向 web-<版號> 的 tag", () => {
  const fn = grab(S);
  assert.equal(run(fn, "20261130-0638"), "web-20261130-0638");
  assert.equal(run(fn, "20261201-1805"), "web-20261201-1805");
});

test("aboutRef：開發中、佔位字、測試版號都退回 main", () => {
  const fn = grab(S);
  for (const b of [undefined, "", "__BUILD__", "開發中", "20261115-test", "2026113-0638", "20261130-0638x", 20261130]) assert.equal(run(fn, b), "main", String(b));
});

test("連結不寫死 main：05-settings、07x4 的原始碼與授權連結都經過 aboutRef", () => {
  for (const [name, src] of [["05-settings.js", S], ["07x4-lobbysafe.js", X]]) {
    assert.doesNotMatch(src, /\/(tree|blob)\/main\//, name + " 還有寫死的 /tree/main/ 或 /blob/main/");
  }
  assert.match(S, /R=ABOUT_REPO\+"\/blob\/"\+aboutRef\(\)\+"\/"/);
  assert.match(S, /ABOUT_REPO\+"\/tree\/"\+aboutRef\(\)\+"\/source"/);
  assert.match(S, /ABOUT_REPO\+"\/tree\/"\+aboutRef\(\)\+"\/pikafish-src"/);
  assert.match(X, /RF=typeof aboutRef==="function"\?aboutRef\(\):"main"/);
  assert.equal((X.match(/RP\+"\/tree\/"\+RF\+"\/source"/g) || []).length, 2, "07x4 中英兩段 source 連結");
  assert.equal((X.match(/RP\+"\/tree\/"\+RF\+"\/pikafish-src"/g) || []).length, 2, "07x4 中英兩段 pikafish-src 連結");
});

/* #346 審查：說明文件（credits.md、foss.md）裡的 [文字](https://github.com/…/tree|blob/main/…) 經過 xqDocLink 顯示時也要換成這一版的 tag */
function grabFn(src, head) {
  const i = src.indexOf(head); assert.ok(i >= 0, "找不到 " + head);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break }
  return src.slice(i, j + 1);
}
const docLink = (build, t, u) => {
  const ctx = { window: build === undefined ? {} : { XQ_BUILD: build }, xqDocRel: () => false };
  vm.createContext(ctx);
  vm.runInContext([grabFn(S, "function aboutRef(){"), grabFn(S, "function aboutRefUrl(u){"), grabFn(S, "function xqDocLink(t,u){")].join("\n") + ";this.r=xqDocLink(" + JSON.stringify(t) + "," + JSON.stringify(u) + ")", ctx);
  return ctx.r;
};

test("說明文件連結：公開倉庫的 tree／blob main 換成 web-<版號>，別的網址不動", () => {
  const R = "https://github.com/raysonchen2023-cloud/xiangqi-lab";
  assert.match(docLink("20261130-0638", "source", R + "/tree/main/source"), new RegExp('href="' + R + '/tree/web-20261130-0638/source"'));
  assert.match(docLink("20261130-0638", "LICENSE", R + "/blob/main/LICENSE"), new RegExp('href="' + R + '/blob/web-20261130-0638/LICENSE"'));
  assert.match(docLink("__BUILD__", "LICENSE", R + "/blob/main/LICENSE"), new RegExp('href="' + R + '/blob/main/LICENSE"'));
  assert.match(docLink("20261130-0638", "P", "https://github.com/official-pikafish/Pikafish/tree/main/src"), /href="https:\/\/github\.com\/official-pikafish\/Pikafish\/tree\/main\/src"/);
  assert.match(docLink("20261130-0638", "x", R + "-fork/tree/main/x"), /tree\/main\/x/);
  /* 真的文件：credits.md、foss.md 每一個寫死 main 的倉庫連結，換完都不剩 main */
  /* run-tests 把倉庫根目錄連成 xiangqi-lab/site；在公開倉庫直接 node --test 時是 ../../data/docs。兩個都找不到就判失敗，不靜默略過（#346 審查） */
  const DOCS = [path.join(LAB, "site", "data", "docs"), path.join(LAB, "..", "..", "data", "docs")].find((d) => fs.existsSync(path.join(d, "credits.md")));
  assert.ok(DOCS, "找不到 data/docs/credits.md（xiangqi-lab/site/data/docs 或 ../../data/docs）");
  const md = ["credits.md", "foss.md"].map((f) => path.join(DOCS, f));
  let n = 0;
  for (const f of md) for (const m of fs.readFileSync(f, "utf8").matchAll(/\[([^\]]+)\]\((https:\/\/github\.com\/raysonchen2023-cloud\/xiangqi-lab\/[^)\s]+)\)/g)) {
    n++; assert.doesNotMatch(docLink("20261130-0638", m[1], m[2]), /xiangqi-lab\/(tree|blob)\/main\//, path.basename(f) + "：" + m[2]);
  }
  assert.ok(n >= 3, "文件裡找到的倉庫連結太少（" + n + "），測試沒測到東西");
});

test("07x4 那層的授權全文連結 R 也用 RF（#346 審查：改成 /blob/HEAD/ 要抓得到）", () => {
  assert.match(X, /,R=RP\+"\/blob\/"\+RF\+"\/"/);
  for (const bad of ['R=RP+"/blob/HEAD/"', 'R=RP+"/blob/main/"']) assert.doesNotMatch(X.replace(/,R=RP\+"\/blob\/"\+RF\+"\/"/, "," + bad), /,R=RP\+"\/blob\/"\+RF\+"\/"/);
});

test("改壞驗證：aboutRef 改成一律回 main、或不檢查版號格式，上面的判斷要抓得到", () => {
  const fn = grab(S);
  const allMain = fn.replace(/return [\s\S]*\}$/, 'return "main"}');
  assert.notEqual(run(allMain, "20261130-0638"), "web-20261130-0638");
  const noCheck = fn.replace(/typeof b==="string"&&\/[^/]+\/\.test\(b\)/, "b");
  assert.notEqual(noCheck, fn, "改壞樣本沒改到");
  assert.notEqual(run(noCheck, "__BUILD__"), "main");
  assert.match('R=ABOUT_REPO+"/blob/main/"', /\/(tree|blob)\/main\//);
});
