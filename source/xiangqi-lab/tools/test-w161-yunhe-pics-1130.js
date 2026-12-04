// W161／W210（P2，11/26 外部複審）《雲河七星》插圖要跟正文對得上。
// ch01_2（七人喝茶）、ch02_2（小梅）、ch04_1（燕子撿博棋）、ch06_3（花兒）四張畫了正文沒有的情節，
// 11/30 先拿掉，照正文重畫後放回（新圖說、新版本號）；其他插圖照舊，每一章至少一張。
// 用 vm 跑 07f-ship.js 的 YUNHE_PICS 字面值和 yunhePics() 真函式。
// 用法：node --test xiangqi-lab/tools/test-w161-yunhe-pics-1130.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const s = fs.readFileSync(path.join(SRC, "xiangqi-db", "m", "07f-ship.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(cut("const YUNHE_PICS=", "\nconst YUNHE_PICV") + "\nthis.P=YUNHE_PICS;", ctx);
const P = ctx.P, BAD = ["ch01_2", "ch02_2", "ch04_1", "ch06_3"];

const V = cut("const YUNHE_PICV=", "\nfunction yunhePics(");
/* W351（12/04）：ch04_1 又照現行棋子人造型修過一次圖，版本號從 1130 改成 1204；其他三張照舊 1130 */
const VER = { ch04_1: "1204" };
test("重畫的四張放回正文對應的段落，圖說是新的、舊圖說不在了，版本號照 VER（ch04_1 是 1204，其他 1130；手機會重抓）", () => {
  const all = Object.entries(P).flatMap(([k, L]) => L.map((x) => [k, ...x]));
  const want = { ch01_2: ["classic", 58, "幾點亮光"], ch02_2: ["qin", 64, "舊轍"], ch04_1: ["sanguo", 27, "遞來溫水"], ch06_3: ["nanbei", 116, "信按在懷裡"] };
  for (const b of BAD) { const r = all.filter((x) => x[2] === b), [k, n, t] = want[b]; assert.equal(r.length, 1, b); assert.equal(r[0][0], k, b); assert.equal(r[0][1], n, b); assert.ok(r[0][3].includes(t), b + " " + r[0][3]); assert.match(V, new RegExp(b + ':"' + (VER[b] || "1130") + '"')) }
  for (const t of ["七碗熱茶", "小梅抱著木板", "燕子替人拾起", "把信交給花兒"]) assert.ok(!cut("const YUNHE_PICS=", "\nconst YUNHE_PICV").includes(t), "舊圖說還在：" + t);
  for (const L of Object.values(P)) assert.deepEqual(L.map((x) => x[0]), L.map((x) => x[0]).sort((a, b) => a - b), "同一章照段落順序");
});
test("其他插圖照舊：14 章每章至少一張，共 42 張，每張格式是 [段落, 檔名, 圖說]", () => {
  const keys = Object.keys(P); assert.equal(keys.length, 14);
  for (const k of keys) { assert.ok(P[k].length >= 1, k + " 一張都沒有"); for (const x of P[k]) { assert.equal(typeof x[0], "number"); assert.match(x[1], /^ch\d\d_\d$/); assert.ok(x[2].length > 3) } }
  assert.equal(Object.values(P).flat().length, 42);
});
test("yunhePics() 照樣把剩下的圖放進段落（第一章是 ch01_1、ch01_2、ch01_3）", () => {
  const f = cut("function yunhePics(", "\nfunction ShipRead(");
  const c2 = { YUNHE_PICS: P, YUNHE_PICV: { ch01_2: "1130" } }; vm.createContext(c2);
  vm.runInContext("const YUNHE_PICS=this.YUNHE_PICS,YUNHE_PICV=this.YUNHE_PICV,esc=(x)=>String(x);" + f + "\nthis.f=yunhePics;", c2);
  const out = JSON.stringify(c2.f("classic", 160, 160));
  assert.ok(out.includes("ch01_1") && out.includes("ch01_3") && out.includes("ch01_2.webp?v=1130"), out.slice(0, 300));
});
