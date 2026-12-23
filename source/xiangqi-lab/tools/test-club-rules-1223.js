// 12/23 W520 棋社規範頁的資料說明：跟後端真的存什麼、刪帳號時真的清什麼對得上（中英文都要寫到）。
// 真的跑 m/07clb-club.js 的 clbRules 取出畫面文字；再把每一段拿掉，同一個檢查要紅。
// 用法：node --test xiangqi-lab/tools/test-club-rules-1223.js
"use strict";
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07clb-club.js"), "utf8");
const i0 = SRC.indexOf("function clbRules(P){"), FN = SRC.slice(i0, SRC.indexOf("/* ---------- 建社、加入", i0));
/* 規範頁的文字（每段一行） */
function page(fn, en) {
  const h = vm.runInNewContext(`${fn}\nclbRules({})`, { CLB: { me: { agreed: true } }, clbT: (z, e) => en ? e : z, esc: String, clbPlaque: () => "", clbBtn: () => "" });
  return String(h).split("</p>").map(x => x.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
}
const line = (L, re) => { const x = L.find(t => re.test(t)); assert.ok(x, "找不到這一段：" + re); return x };
function check(fn) {
  const zh = page(fn, false), en = page(fn, true);
  const a = line(zh, /^伺服器會存：/), b = line(en, /^Stored on the server:/), c = line(zh, /^檢舉紀錄留 180 天/), d = line(en, /^Reports are kept for 180 days/);
  for (const w of ["稱號和編號", "推薦的棋譜", "掛著的盤", "封鎖名單", "使用次數", "被請離開的紀錄", "家長鎖狀態和鎖上時間", "同意規範的時間"]) assert.ok(a.includes(w), "伺服器存的，中文漏了：" + w);
  assert.ok(b.includes("whether a parent has locked clubs and when"), "英文漏了家長鎖");
  for (const w of ["社員代號", "推薦代號", "稱號", "編號", "對局代號"]) assert.ok(c.split("但")[1].split("。")[0].includes(w), "刪帳號後檢舉紀錄還留著的，中文漏了：" + w);
  for (const w of ["member ID", "recommendation ID", "title", "number", "game ID"]) assert.ok(d.split(", but ")[1].split(".")[0].includes(w), "英文漏了：" + w);
}
test("規範頁：伺服器存的有家長鎖；刪帳號後檢舉紀錄還留社員代號、推薦代號、稱號、編號、對局代號（中英文）", () => { assert.ok(i0 > 0 && FN.length > 1000); check(FN) });
test("改壞驗證：拿掉任一段都要紅", () => {
  for (const [why, a] of [["中文漏家長鎖", "、家長鎖狀態和鎖上時間"], ["英文漏家長鎖", " whether a parent has locked clubs and when,"], ["中文漏社員代號、推薦代號", "社員代號、推薦代號、"], ["英文漏社員代號、推薦代號", "member ID, recommendation ID, "]]) {
    assert.equal(FN.split(a).length, 2, why + "：原文要剛好一處"); let red = ""; try { check(FN.replace(a, "")) } catch (e) { red = e.message.split("\n")[0] }
    console.log(`改壞「${why}」：拿掉「${a.trim()}」　結果：${red ? "紅，" + red : "沒紅"}`); assert.match(red, /漏了/, why);
  }
});
