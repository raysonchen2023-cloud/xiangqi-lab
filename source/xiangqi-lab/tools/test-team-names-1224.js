#!/usr/bin/env node
// 象棋千秋：12/24 棋譜庫裡菸酒企業冠名的真實隊名，讀出時換成地名（開發者決定；商店分級「酒、菸：沒有」）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//   原始棋譜不改，只有 local.js 的 adTeam 一張對照表；棋譜庫、看棋頁、匯出、分享、問小帥都從 loadBook／XQ_AD_NAME 讀，所以一致。
//   大棋譜庫只放 CDN：全庫比對（剛好 189 盤、別隊逐字不變）要設 XQ_CDN_DATA＝CDN 的 data 資料夾
// 用法 node source/run-tests.js test-team-names-1224.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../.."), rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n"), LOCAL = rd("xiangqi-lab/src/local.js"), REF = rd("xiangqi-referee.js");
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞要剛好改到一處：" + a.slice(0, 40)); return s.replace(a, () => b) };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };
const load = s => new Function(cut(s, "  const adName=", "  window.XQ_AD_NAME=") + "return{adName,adTeam,adClean,AD_TEAM,AD_F}")();
const L = load(LOCAL), CDN = process.env.XQ_CDN_DATA || "";
/* 棋譜庫實際的寫法 → 顯示 */
const T = [["黑龍江哈爾濱市名煙總匯", "黑龍江"], ["黑龍江名煙總匯長白山", "黑龍江"], ["寶雞菸廠", "寶雞"], ["汾酒集團團體", "山西團體"], ["杏花村汾酒", "山西"], ["杏花酒廠", "山西汾陽"], ["如意菸酒", "如意"],
  ["代表 黑龍江哈爾濱市名煙總彙：20 勝", "代表 黑龍江：20 勝"], ["第01輪-第10臺-杏花酒廠-賈宏偉-先負-黑龍江-陶漢明", "第01輪-第10臺-山西汾陽-賈宏偉-先負-黑龍江-陶漢明"], ["第2輪9臺-杏花村汾酒張志柳先負太原市體育局梁輝遠", "第2輪9臺-山西張志柳先負太原市體育局梁輝遠"],
  ["第12輪-第43臺-如意菸酒-吳辟峰-先負-珠海一號酒店-葉懌平", "第12輪-第43臺-如意-吳辟峰-先負-珠海一號酒店-葉懌平"]];
/* 很像、但不能動的 */
const KEEP = ["黑龍江", "哈爾濱市", "長白山", "寶雞", "寶雞工會", "寶雞鋼管", "臧如意", "機電臧如意", "四合如意", "杏花", "04月06日山西省汾陽市杏花“寶泉湧”杯象棋公開賽", "珠海一號酒店", "泰潤大酒店", "酒保安", "酒井清隆", "山西", "汾陽", "江蘇湯溝兩相和"];
test("〔行為〕7 種寫法全部換成地名；像的名字、別隊逐字不變", () => {
  for (const [a, b] of T) assert.equal(L.adName(a), b, a); for (const x of KEEP) assert.equal(L.adName(x), x);
  assert.equal(L.adName(null), null); for (const [o, n] of L.AD_TEAM) assert.ok(!/[酒菸煙]/.test(n), o + " 換完還有菸酒字：" + n);
  const bad = load(swap(LOCAL, '["杏花村汾酒","山西"],', "")); assert.equal(bad.adName("杏花村汾酒"), "杏花村汾酒", "改壞對照：少一條要看得出來")
});
/* 走真的 adClean、dbItems、summary、棋譜庫的搜尋那一段 */
const ROW = [{ id: "a1", red: "趙國榮", black: "張強", name: "黑龍江名煙總匯長白山-趙國榮-勝-北京中加-張強", redteam: "黑龍江名煙總匯長白山", blackteam: "北京中加", event: "全國象棋甲級聯賽", lines: [], comments: {} }, { id: "b2", red: "許銀川", black: "呂欽", name: "許銀川 對 呂欽", redteam: "廣東", blackteam: "廣東", event: "五羊杯", lines: [], comments: {} }];
const items = (local, ref) => { const d = load(local).adClean({ items: JSON.parse(JSON.stringify(ROW)) }); const S = new Function(cut(ref, "const summary=", "\nfunction fullItem(") + "\nreturn summary")();
  return [new Function("d", "summary", "return " + cut(local, "d.items.map(it=>d.adKw", "}}   /* kw"))(d, S), d] };
const find = (src, list, q) => { const e = cut(src, "[it.no,it.year,it.name,it.title", ".some(x=>s2(x).includes(q))"); return list.filter(it => new Function("it", "return " + e)(it).some(x => String(x || "").includes(q))).map(x => x.id) };
test("〔行為〕棋譜庫：原名、地名、棋手都找得到那盤；清單和看棋頁的資料除了搜尋用的 kw 沒有原名", () => {
  const DB = rd("xiangqi-db/m/10-db.js"), [list, d] = items(LOCAL, REF), a = list[0];
  for (const q of ["名煙總匯", "黑龍江名煙總匯長白山", "黑龍江", "趙國榮"]) assert.deepEqual(find(DB, list, q), ["a1"], q); assert.deepEqual(find(DB, list, "五羊杯"), ["b2"]);
  assert.deepEqual(find(swap(DB, "it.label,it.kw]", "it.label]"), list, "名煙總匯"), [], "改壞對照：不比 kw 就找不到");
  assert.ok(!JSON.stringify({ ...a, kw: "" }).includes("名煙")); assert.equal(list[1].kw, undefined, "沒換過的不多帶欄位"); assert.ok(!JSON.stringify(d.items).includes("名煙"), "看棋頁、匯出、分享讀的那份沒有原名");
  assert.equal(d.items[0].redteam, "黑龍江"); assert.equal(d.items[0].name, "黑龍江-趙國榮-勝-北京中加-張強");
  for (const f of fs.readdirSync(path.join(ROOT, "xiangqi-db/m")).filter(f => f.endsWith(".js"))) for (const m of rd("xiangqi-db/m/" + f).matchAll(/\bit\.kw\b/g)) assert.ok(["10-db.js", "09-askbot.js"].includes(f), f + " 用到 kw，確認不是拿來顯示")
});
test("〔混合〕問小帥、繼續研究也走同一支 adName；比對原名也找得到", () => {
  const A = rd("xiangqi-db/m/09-askbot.js"), DB = rd("xiangqi-db/m/10-db.js"); assert.match(A, /qa\.json[^\n]*const ad=window\.XQ_AD_NAME[^\n]*keys=Array\.isArray\(k0\)\?k0\.map\(ad\)[^\n]*title=ad\(t0\),text=ad\(x0\)/);
  assert.ok(A.includes("it.part,it.kw].join")); assert.ok(DB.includes("${esc((window.XQ_AD_NAME||(s=>s))(r.title))}"), "以前存在手機裡的標題也要換")
});
test("〔混合〕全庫比對：剛好 189 盤換過、別隊逐字不變、沒有剩下的菸酒企業隊名（要設 XQ_CDN_DATA）", t => {
  if (!CDN) { const w = "注意：全庫比對沒跑（大棋譜庫只放 CDN；要跑請設 XQ_CDN_DATA）"; t.diagnostic(w); console.log(w); assert.equal(L.AD_TEAM.length, 8, "對照表 7 種寫法加問小帥的「總彙」，改了要重跑全庫比對"); return }
  const B = {}, P = {}; for (const f of fs.readdirSync(CDN)) { const m = /^(gmgames|tour-.*)\.json\.[0-9a-f]+\.part(\d+)$/.exec(f); if (m) (P[m[1]] = P[m[1]] || [])[+m[2]] = f; else if (/^(gmgames|tour-.*)\.json$/.test(f)) B[f] = fs.readFileSync(path.join(CDN, f)) }
  for (const p in P) B[p + ".json"] = Buffer.concat(P[p].map(f => fs.readFileSync(path.join(CDN, f))));
  assert.ok(Object.keys(B).length >= 4, "大棋譜庫不齊：" + Object.keys(B));
  const old = load(swap(LOCAL, "adTeam(s0):s0", "s0:s0")).adName, W = new RegExp(L.AD_TEAM.map(x => x[0]).join("|")), hit = {}; let n = 0, all = 0;
  for (const b in B) for (const x of JSON.parse(B[b]).items) { all++; let ch = false; for (const k of L.AD_F) if (typeof x[k] === "string") { const o = old(x[k]), v = L.adName(x[k]); if (W.test(x[k])) { ch = true; for (const w of L.AD_TEAM) if (x[k].includes(w[0])) hit[w[0]] = 1 } else assert.equal(v, o, "不該動到"); assert.ok(!/名煙|菸廠|菸酒|汾酒|酒廠/.test(v), v) } if (ch) n++ }
  assert.ok(all > 90000, "只讀到 " + all + " 盤"); assert.equal(n, 189); assert.deepEqual(L.AD_TEAM.filter(w => !hit[w[0]]).map(w => w[0]), ["黑龍江哈爾濱市名煙總彙"], "棋譜庫用不到的只有問小帥那一種寫法")
});
