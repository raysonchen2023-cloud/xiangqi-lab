#!/usr/bin/env node
// 象棋千秋：把新測試登記進 testkinds.js 的 CLASSIFIED，照檔名字母順序插入（W237，2026-12-04）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later
//
// 為什麼：大家都把新測試的登記行加在 CLASSIFIED 最後一行後面，兩支 PR 同時新增就撞在同一格，
//   每撞一次要重解衝突、重跑 25 分鐘 CI（11/28 #277、#278、#288，12/04 #341 跟上 main 都撞過）。
//   照檔名字母順序插進去，不同檔名的登記行會落在不同位置，git 三方合併就不會衝突。
// 只新增一行、不改不刪既有登記，所以用它登記的 PR 照 AGENTS.md 仍算一般 PR（testkinds.js 只新增登記行）。
//
// 用法：node source/xiangqi-lab/tools/tk-add.js <test-檔名.js> "<說明：日期 工單 測什麼（行為 N）>"
//   會直接改 testkinds.js，印出插在第幾行、前後是哪兩支。說明不能有換行或「*/」。
"use strict";
const fs = require("fs"), path = require("path");
const TK = path.join(__dirname, "testkinds.js");
const HEAD = "const CLASSIFIED = new Set([", TAIL = "]);";
const nameOf = (l) => (/^  "(test-[^"]+\.js)",/.exec(l) || [])[1] || null;

/* 純函式：回傳 { src, at, prev, next }；at 是插入那一行的 0 起算行號 */
function insertLine(src, file, note) {
  if (!/^test-[A-Za-z0-9._-]+\.js$/.test(String(file || ""))) throw new Error("檔名要是 test-<英數._->.js：" + file);
  note = String(note == null ? "" : note);
  if (!note.trim()) throw new Error("說明不能空白");
  if (/[\r\n]/.test(note) || note.includes("*/")) throw new Error("說明不能有換行或「*/」");
  if (/\r\n/.test(src)) throw new Error("testkinds.js 有 CRLF，先查");
  const L = src.split("\n");
  const a = L.indexOf(HEAD);
  if (a < 0 || L.indexOf(HEAD, a + 1) >= 0) throw new Error("找不到唯一的 CLASSIFIED 開頭");
  const z = L.indexOf(TAIL, a + 1);
  if (z < 0) throw new Error("找不到 CLASSIFIED 結尾");
  for (let i = a + 1; i < z; i++) if (nameOf(L[i]) === file) throw new Error("已經登記過：" + file + "（第 " + (i + 1) + " 行）");
  /* 插在字母順序上的前一支（比它小的檔名裡最大的那支）後面；只看檔名，不受區塊裡早就沒照順序的行影響。沒有比它小的就插在開頭 */
  let at = a + 1, best = null;
  for (let i = a + 1; i < z; i++) { const n = nameOf(L[i]); if (n && n < file && (best === null || n > best)) { best = n; at = i + 1 } }
  const line = '  "' + file + '",   /* ' + note + " */";
  L.splice(at, 0, line);
  let prev = null, next = null;
  for (let i = at - 1; i > a && !prev; i--) prev = nameOf(L[i]);
  for (let i = at + 1; i < z + 1 && !next; i++) next = nameOf(L[i]);
  return { src: L.join("\n"), at, prev, next };
}
module.exports = { insertLine };

if (require.main === module) {
  const [file, ...rest] = process.argv.slice(2);
  if (!file || !rest.length) { console.log("✘ 用法：tk-add.js <test-檔名.js> \"<說明>\""); process.exit(2) }
  try {
    if (!fs.existsSync(path.join(__dirname, file))) throw new Error("tools/ 底下沒有這支測試：" + file);
    const s = fs.readFileSync(TK, "utf8"), r = insertLine(s, file, rest.join(" "));
    fs.writeFileSync(TK, r.src);
    console.log("✔ 登記 " + file + "：testkinds.js 第 " + (r.at + 1) + " 行（前一支 " + (r.prev || "（區塊開頭）") + "，後一支 " + (r.next || "（區塊結尾）") + "）");
  } catch (e) { console.log("✘ " + (e && e.message || e)); process.exit(2) }
}
