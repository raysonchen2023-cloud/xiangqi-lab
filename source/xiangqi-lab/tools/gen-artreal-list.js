#!/usr/bin/env node
// 12/20 產生 07ar-artreal.js 的寫實檔名清單 AR_LIST（寫實開關擴到學習、對戰、大廳、渡口場景，642 張）。
// 來源是 Astra 交回的四份清單（每筆的 "f" 是原圖路徑，例如 "data/hubmap/learn_classic.webp"），清單本身不進倉庫：
//   output/學習對戰/Astra-寫實-20261216/ASTRA-HUB-492-清單.json、ASTRA-CUP-24-清單.json
//   output/場景/Astra-續繪-20261216/ASTRA-LOBBYMAP-清單.json、ASTRA-SCENE-74-清單.json
// 格式：{資料夾: "檔名 檔名 …"}，檔名不含 .webp；結尾 "*"＝直圖和 _l1610 橫式圖都有、"!"＝只有 _l1610（沒有結尾符號＝只有直圖）。
// 用法：node source/xiangqi-lab/tools/gen-artreal-list.js 清單1.json 清單2.json …            印出 AR_LIST
//       node source/xiangqi-lab/tools/gen-artreal-list.js --write 清單1.json 清單2.json …    直接改寫 m/07ar-artreal.js 兩個記號之間那一段
"use strict";
const fs = require("fs"), path = require("path");
const DIRS = ["hubmap", "lobbymap", "shipmap", "levels"];
const MOD = path.join(__dirname, "..", "..", "xiangqi-db", "m", "07ar-artreal.js");

/* 原圖路徑陣列 → AR_LIST 物件（照資料夾分、檔名排序；同一個名字的直圖、橫式圖併成一筆） */
function build(paths) {
  const by = {};
  for (const f of paths) {
    const m = /^data\/([a-z]+)\/([\w-]+)\.webp$/.exec(f);
    if (!m || !DIRS.includes(m[1])) throw new Error("不認得的路徑（只收 data/{" + DIRS.join(",") + "}/<檔名>.webp）：" + f);
    const d = m[1], n = m[2], l = /_l1610$/.test(n), stem = l ? n.slice(0, -6) : n;
    const S = by[d] = by[d] || {}; const e = S[stem] = S[stem] || { p: false, l: false };
    if (l) e.l = true; else e.p = true;
  }
  const out = {};
  for (const d of DIRS) if (by[d]) out[d] = Object.keys(by[d]).sort().map(s => { const e = by[d][s]; return s + (e.p && e.l ? "*" : e.l ? "!" : "") }).join(" ");
  return out;
}
/* AR_LIST 物件 → 原圖相對路徑集合（"hubmap/learn.webp"；跟 07ar arSet 同一套解法，測試拿來對照） */
function expand(L) {
  const S = new Set();
  for (const d in L) for (const w of L[d].split(" ")) { if (!w) continue; const t = w.slice(-1), n = t === "*" || t === "!" ? w.slice(0, -1) : w;
    if (t !== "!") S.add(d + "/" + n + ".webp"); if (t === "*" || t === "!") S.add(d + "/" + n + "_l1610.webp") }
  return S;
}
const text = L => "{\n" + Object.entries(L).map(([d, s]) => "  " + d + ":" + JSON.stringify(s)).join(",\n") + "}";

if (require.main === module) {
  const a = process.argv.slice(2), w = a[0] === "--write"; if (w) a.shift();
  if (!a.length) { console.error("用法：node gen-artreal-list.js [--write] 清單.json …"); process.exit(2) }
  const paths = a.flatMap(f => JSON.parse(fs.readFileSync(f, "utf8")).map(x => x.f));
  if (new Set(paths).size !== paths.length) { console.error("清單裡有重複的檔名"); process.exit(1) }
  const L = build(paths), n = expand(L).size;
  if (n !== paths.length) { console.error("展開後 " + n + " 張，跟清單 " + paths.length + " 張對不上"); process.exit(1) }
  if (!w) { console.log(text(L)); console.error("共 " + n + " 張"); process.exit(0) }
  const s = fs.readFileSync(MOD, "utf8"), A = "/*AR_LIST_BEGIN*/", B = "/*AR_LIST_END*/", i = s.indexOf(A), j = s.indexOf(B);
  if (i < 0 || j < i) { console.error("07ar-artreal.js 找不到 " + A + "…" + B); process.exit(1) }
  fs.writeFileSync(MOD, s.slice(0, i + A.length) + text(L) + s.slice(j));
  console.log("已寫入 " + MOD + "（" + n + " 張）");
}
module.exports = { build, expand, DIRS };
