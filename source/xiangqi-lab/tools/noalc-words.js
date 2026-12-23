"use strict";
/* 菸、酒、毒品字表和「例外怎麼算」：test-no-alcohol-tobacco.js（程式、原生字串）和 test-no-alcohol-tobacco-data.js（網站 data/）共用一份，免得一邊補字、另一邊漏。
   12/24 合併：兩支原本任何一支抓得到的都要抓；中文加簡體寫法（問小帥 qa.json 有簡體的局名、賽事名、隊名）和「樽」（漏抓過「竹香齋初集－第67局樽前細雨」）。
   只准加嚴；要放行走各測試自己的 ALLOW，逐條寫理由 */
exports.ZH = /耳杯|漆尊|酒器|[酒醉酗醺酣醴釀酿觴觞觥菸樽]|酩酊|宿醉|微醺|[飲饮]一杯|[飲饮]宴|宴[飲饮]|痛[飲饮]|[暢畅][飲饮]|豪[飲饮]|[飲饮]中八仙|壚|垆|君幸酒|(?:抽|吸|戒|香|捲|卷|紙|纸|水|旱|鼻)[煙烟](?![霧雾])|名[煙烟]|[煙烟](?:草|斗|管|袋|槍|枪|癮|瘾|酒|葉|叶|廠|厂)|雪茄|檳榔|槟榔|鴉片|鸦片|大麻|罌粟|罂粟|嗎啡|吗啡|海洛因|毒品|吸毒|嗑藥|嗑药|迷幻|五石散|寒食散/gu;
/* sake 只放過「for the sake of」「for heaven's sake」這種（前面有 for、或後面接 of） */
exports.EN = /\b(?:wines?|winery|wineries|beers?|liquors?|liqueurs?|alcohol\w*|drunk\w*|booze|brandy|brandies|whisk(?:e)?ys?|whiskies|vodka|rum|champagne|cocktails?|(?<!\bfor (?:[\w'’]+ ){0,2})sake(?! of\b)|tipsy|taverns?|pubs|(?:a|the) pub|brewer(?:y|ies)|brewed wine|intoxicat\w*|hangover|tobacco|cigar\w*|smok(?:er|ers|ing)|snuff|opium|cannabis|marijuana|cocaine|heroin|morphine|narcotics?)\b/gi;
exports.EMOJI = /[🍶🍷🍺🍻🍸🍹🍾🥂🥃🚬]/gu;
/* 掃一段文字。allow＝[檔名, 原文片段, 理由]：命中的字要整個落在那一段原文裡才放行，只是在旁邊不算（「漆耳杯」放行，「漆耳杯盛酒」的「酒」照抓）。
   used 記下用到的例外；回傳 [{i, w}] */
exports.hits = (name, s, allow, used) => {
  const span = []; allow.forEach((a, k) => { if (a[0] === name) for (let i = s.indexOf(a[1]); i >= 0; i = s.indexOf(a[1], i + 1)) span.push([i, i + a[1].length, k]) });
  const out = [];
  for (const re of [exports.ZH, exports.EN, exports.EMOJI]) for (const m of s.matchAll(re)) { const L = span.filter(p => p[0] <= m.index && m.index + m[0].length <= p[1]); if (L.length) { if (used) L.forEach(p => used.add(p[2])) } else out.push({ i: m.index, w: m[0] }) }
  return out
};
