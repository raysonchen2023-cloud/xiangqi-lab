"use strict";
/* 菸、酒、毒品字表：test-no-alcohol-tobacco.js（程式、原生字串）和 test-no-alcohol-tobacco-data.js（網站 data/）共用一份，免得一邊補字、另一邊漏。
   12/24 合併：中文加簡體寫法（問小帥 qa.json 有簡體的局名、賽事名、隊名）和「樽」（漏抓過「竹香齋初集－第67局樽前細雨」）。只准加嚴；要放行走各測試自己的 ALLOW，逐條寫理由 */
exports.ZH = /耳杯|漆尊|酒器|[酒醉酗醺酣醴釀酿觴觞觥菸樽]|酩酊|宿醉|微醺|[飲饮]一杯|[飲饮]宴|宴[飲饮]|痛[飲饮]|[暢畅][飲饮]|豪[飲饮]|[飲饮]中八仙|壚|垆|君幸酒|(?:抽|吸|戒|香|捲|卷|紙|纸|水|旱|鼻)[煙烟](?!霧|雾|火|花|細|细)|名[煙烟]|[煙烟](?:草|斗|管|袋|槍|枪|癮|瘾|酒|葉|叶|廠|厂)|雪茄|檳榔|槟榔|鴉片|鸦片|大麻|罌粟|罂粟|嗎啡|吗啡|海洛因|毒品|吸毒|嗑藥|嗑药|迷幻|五石散|寒食散/gu;
exports.EN = /\b(?:wines?|winery|beers?|liquors?|alcohol\w*|drunk\w*|booze|brandy|whisk(?:e)?y|sake|tipsy|taverns?|pubs|(?:a|the) pub|brew(?:ery|ed wine)|intoxicat\w*|hangover|tobacco|cigar\w*|smok(?:er|ers|ing)|snuff|opium|cannabis|marijuana|cocaine|heroin|morphine|narcotics?)\b/gi;
exports.EMOJI = /[🍶🍷🍺🍻🍸🍹🍾🥂🥃🚬]/gu;
