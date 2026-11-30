// W161／W210（P2，11/26 外部複審）《雲河七星》插圖要跟正文對得上。
// ch01_2（七人喝茶）、ch02_2（小梅）、ch04_1（燕子撿博棋）、ch06_3（花兒）四張畫了正文沒有的情節，
// 重畫之前先從 YUNHE_PICS 拿掉；其他插圖照舊，每一章至少還有一張。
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

test("跟正文不符的四張插圖已拿掉，圖說也不在了", () => {
  const ids = Object.values(P).flat().map((x) => x[1]);
  for (const b of BAD) assert.ok(!ids.includes(b), "還在：" + b);
  for (const t of ["七碗熱茶", "小梅抱著木板", "燕子替人拾起", "把信交給花兒"]) assert.ok(!cut("const YUNHE_PICS=", "\nconst YUNHE_PICV").includes(t), "圖說還在：" + t);
});
test("其他插圖照舊：14 章每章至少一張，共 38 張，每張格式是 [段落, 檔名, 圖說]", () => {
  const keys = Object.keys(P); assert.equal(keys.length, 14);
  for (const k of keys) { assert.ok(P[k].length >= 1, k + " 一張都沒有"); for (const x of P[k]) { assert.equal(typeof x[0], "number"); assert.match(x[1], /^ch\d\d_\d$/); assert.ok(x[2].length > 3) } }
  assert.equal(Object.values(P).flat().length, 38);
});
test("yunhePics() 照樣把剩下的圖放進段落（第一章剩 ch01_1、ch01_3）", () => {
  const f = cut("function yunhePics(", "\nfunction ShipRead(");
  const c2 = { YUNHE_PICS: P, YUNHE_PICV: {} }; vm.createContext(c2);
  vm.runInContext("const YUNHE_PICS=this.YUNHE_PICS,YUNHE_PICV=this.YUNHE_PICV,esc=(x)=>String(x);" + f + "\nthis.f=yunhePics;", c2);
  const out = JSON.stringify(c2.f("classic", 160, 160));
  assert.ok(out.includes("ch01_1") && out.includes("ch01_3") && !out.includes("ch01_2"), out.slice(0, 300));
});
