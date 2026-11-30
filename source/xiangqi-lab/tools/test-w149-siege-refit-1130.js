// W149（P0，11/30）：星門圍城俯視選子後，下方資訊多一行，#bbox 變矮；park3d 原本只靠 frame 每 60 格（省電時約 2 秒）才重算框高，
// 這段期間 3D 畫面是舊框、標籤和觸控照新框算，落點錯一格。修正：3D 框的父層一變（ResizeObserver），下一格就跑原本的版面檢查並喚醒繪製。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "src", "park3d.js"), "utf8");
const roAt = SRC.indexOf("const roBox=");

test("park3d：3D 框的父層尺寸一變，就讓下一格跑版面檢查並喚醒繪製", () => {
  assert.ok(roAt > 0, "找不到 roBox（ResizeObserver）");
  const line = SRC.slice(roAt, SRC.indexOf("\n", roAt));
  assert.match(line, /new ResizeObserver\(/, "要用 ResizeObserver");
  assert.match(line, /roBox\.observe\(el\.parentElement\)/, "要觀察 3D 框的父層（星門是 #bbox）");
  assert.match(line, /roomN=59/, "要把 roomN 撥到下一格就輪到每 60 格的檢查");
  assert.match(line, /pwPoke\(\d+\)/, "要喚醒繪製，省電閒置時下一格才會真的畫");
  assert.match(line, /typeof ResizeObserver==="function"/, "沒有 ResizeObserver 的舊 WebView 不能出錯");
});

test("park3d：roBox 用到的 roomN 在前面宣告、frame 每 60 格的檢查還在、destroy 會斷開", () => {
  const decl = SRC.search(/let stopped=false[^;\n]*roomN=0/);
  assert.ok(decl > 0 && decl < roAt, "roomN 要在 roBox 之前宣告");
  assert.strictEqual(SRC.split("(++roomN%60)===0").length, 2, "frame 每 60 格的版面檢查要剛好一處");
  const d = SRC.indexOf("function destroy(){");
  assert.ok(d > 0, "找不到 destroy");
  assert.match(SRC.slice(d, SRC.indexOf("\n", d)), /roBox\.disconnect\(\)/, "destroy 要斷開 ResizeObserver，不然換場景後還一直喚醒");
});

test("park3d：模擬框變矮——回呼後下一格 roomN 自增就等於 60 的倍數", () => {
  let roomN = 17, poked = 0, stopped = false;
  const pwPoke = () => { poked++ };
  // 照原始碼 roBox 回呼的內容跑一次
  const body = SRC.slice(roAt).match(/new ResizeObserver\(\(\)=>\{([^}]*)\}\)/);
  assert.ok(body, "讀不到回呼內容");
  new Function("ctx", "with(ctx){" + body[1] + "}")({ get stopped() { return stopped }, get roomN() { return roomN }, set roomN(v) { roomN = v }, pwPoke });
  assert.strictEqual((++roomN % 60) === 0, true, "下一格就要輪到版面檢查");
  assert.strictEqual(poked, 1, "要喚醒繪製一次");
});
