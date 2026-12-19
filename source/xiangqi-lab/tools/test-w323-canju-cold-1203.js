// W323（12/03 Windows Claude 1 預驗 #410 抓到，P1）：全新分頁冷開每日同題解題網址 #/canju/dq/<日期>/<題號>，
// 第一次 route() 比 07dq-daily.js 的 const DQ 早跑（CanjuPlay→dqXM→dqBad 讀 DQ.EPOCH），丟 ReferenceError 整個 App 停在載入失敗。
// 跟 test-r20-1117.js 的 #/coop 同一招：把 02-shell.js 路由裡 canju 那兩行（新加的摸 DQ 那行＋原本那行）原樣切出來，
// 放進「DQ 在後面才宣告」的程式裡跑。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const strip = l => l.replace(/\/\*[\s\S]*\*\/\s*$/, "");
const LINES = () => rd(path.join(M, "02-shell.js")).split("\n").filter(l => /^\s*if\(p\[0\]==="canju"/.test(l)).map(strip).join("\n");
const J = x => JSON.stringify(x);
/* 12/20 PA099 收尾：canju 那一行改用 routeSeg（解不開的 % 編碼回原字），一起切出 02-shell.js 真的 routeSeg */
const SEG = () => rd(path.join(M, "02-shell.js")).split("\n").find(l => l.startsWith("function routeSeg(x)"));
const prog = (p, tail) => `var T=[],opened=[],screen=null,ROUTED=0;function setTimeout(f){T.push(f)}
${SEG()}
function route(){ROUTED++;const v={},p=${J(p)};
${LINES()}
}
function CanjuPlay(v,id){if(id.startsWith("dq/"))DQ.EPOCH;opened.push(id);return{stop(){}}}
function CanjuDaily(v){opened.push("daily");return{}}
${tail}`;
const run = (code) => { const ctx = {}; vm.createContext(ctx); vm.runInContext(code + "\nthis.R={T,get:()=>({opened,ROUTED,tdz:route.tdzDQ,hasScreen:!!screen})};", ctx); return ctx; };

test("02-shell.js 的 canju 路由有兩行：先摸 DQ 接住還沒初始化的錯，原本那行不動", () => {
  const L = LINES().split("\n");
  assert.equal(L.length, 2);
  assert.match(L[0], /p\[1\]==="dq"/); assert.match(L[0], /DQ\.EPOCH/); assert.match(L[0], /ReferenceError/);
  assert.match(L[1], /return screen=p\[1\]\?CanjuPlay\(v,routeSeg\(p\.slice\(1\)\.join\("\/"\)\)\):CanjuDaily\(v\);/);
});

test("冷開 #/canju/dq/<日期>/<題號>：DQ 還沒初始化時不丟錯、不開頁，排一次重跑；整支程式跑完後重跑就開得起來", () => {
  const ctx = run(prog(["canju", "dq", "2026-12-03", "sq167"], `route();var first={opened:opened.slice(),pending:T.length};this.first=first;\nconst DQ={EPOCH:"2026-11-13"};`));
  const first = vm.runInContext("first", ctx);
  assert.equal(J(first.opened), "[]", "還沒初始化時不開頁"); assert.equal(first.pending, 1, "排了一次重跑");
  ctx.R.T.shift()();
  const g = ctx.R.get();
  assert.equal(J(g.opened), J(["dq/2026-12-03/sq167"]), "重跑時開得起來"); assert.equal(g.ROUTED, 2); assert.equal(g.hasScreen, true);
  assert.equal(ctx.R.T.length, 0, "沒有再排");
});

test("#/canju 今日茶單、一般題號、DQ 已經好了的每日題：照常直接開，不排重跑", () => {
  for (const [p, want] of [[["canju"], "daily"], [["canju", "c%2F12"], "c/12"], [["canju", "dq", "2026-12-03", "sq167"], "dq/2026-12-03/sq167"]]) {
    const ctx = run(`const DQ={EPOCH:"2026-11-13"};\n` + prog(p, "route();"));
    assert.equal(J(ctx.R.get().opened), J([want]), p.join("/") + " 直接開"); assert.equal(ctx.R.T.length, 0, p.join("/") + " 沒有排重跑");
  }
});

test("只重排一次：重跑那次 DQ 還是不在，照原本那行走、錯誤照樣丟出，不會每一輪都重排", () => {
  const ctx = run(prog(["canju", "dq", "2026-12-03", "sq167"], "route();"));
  assert.equal(ctx.R.T.length, 1);
  assert.throws(() => ctx.R.T.shift()(), /DQ/, "第二次照常走、丟出原本的錯");
  assert.equal(ctx.R.T.length, 0, "沒有多排第二次"); assert.equal(ctx.R.get().tdz, 1);
});

test("真的 m/ 檔：07dq-daily.js 的 dqBad 讀 DQ.EPOCH、DQ 用 const 宣告（這個修正要存在的前提）", () => {
  const dq = rd(path.join(M, "07dq-daily.js"));
  assert.match(dq, /^const DQ=\{EPOCH:/m); assert.match(dq, /function dqBad\([^)]*\)\{[\s\S]{0,400}DQ\.EPOCH/);
});
