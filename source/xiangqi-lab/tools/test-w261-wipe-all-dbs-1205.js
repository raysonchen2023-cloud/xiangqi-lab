/* W261（12/05）：「🗑 刪除這支手機的全部資料」（05-settings.js 的 wipeAllData）要清掉 App 開過的每一個 IndexedDB。
   起因：帳號登入（07m6-acct.js）新增的本機備份資料庫 xqacct 沒有列進刪除清單，隱私權政策只好寫「目前不會清掉」。
   ① m/*.js 裡每一個 indexedDB.open("名稱") 都在 wipeAllData 的清單裡，而且 WIPE_NAME 有給玩家看的中文名稱
   ② 改壞驗證：清單拿掉 xqacct，①抓得到
   用法 node --test xiangqi-lab/tools/test-w261-wipe-all-dbs-1205.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SET = rd("05-settings.js");

function opened() {
  const out = new Set();
  for (const f of fs.readdirSync(M).filter((x) => x.endsWith(".js"))) for (const m of rd(f).matchAll(/indexedDB\.open\(\s*"([^"]+)"/g)) out.add(m[1]);
  return [...out].sort();
}
function wipeList(src) {
  const m = src.match(/for\(const n of\[([^\]]*)\]\)R\.push\(await wipeDb\(n\)\)/);
  assert.ok(m, "找不到 wipeAllData 的資料庫清單");
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}
function missing(src) {
  const L = wipeList(src), names = (src.match(/WIPE_NAME=\{([^}]*)\}/) || [, ""])[1];
  return opened().filter((n) => !L.includes(n) || !names.includes('"' + n + '":'));
}

test("① App 開過的每個 IndexedDB 都會被「刪除這支手機的全部資料」清掉", () => {
  const dbs = opened();
  assert.ok(dbs.includes("xqacct") && dbs.includes("xqlab"), "找到的資料庫：" + dbs.join(","));
  assert.deepEqual(missing(SET), []);
});

test("② 改壞驗證：清單拿掉 xqacct 抓得到", () => {
  const bad = SET.replace('"xqlab-slots","xqacct"]', '"xqlab-slots"]');
  assert.notEqual(bad, SET, "突變沒套上");
  assert.deepEqual(missing(bad), ["xqacct"]);
});
