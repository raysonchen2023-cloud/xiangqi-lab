"use strict";
/* 12/23 開發者選「這版延後，先把菸酒改掉」：App Store 年齡分級「酒、菸、藥品提及」要能照實填「沒有」。
   這支掃程式裡玩家看得到的文字（m/*.js、src/*.js 的非註解部分、m.html、iOS 與 Android 原生字串），中英文的菸、酒、毒品字眼一律不准出現。
   註解不算（玩家看不到）；例外逐條寫檔名、原文片段、理由，沒用到的例外也算錯，免得清單愈放愈鬆。
   data/ 的內容跟發布走，由另一支測試在發布後守 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");

/* 註解換成空白，保留行號；字串、模板、正則裡的 // 不算註解 */
function strip(s) {
  let o = "", i = 0, prev = ""; const n = s.length, st = [], kw = /(?:^|[^\w$.])(return|typeof|case|in|of|delete|void|do|else)\s*$/;
  while (i < n) {
    const c = s[i], d = s[i + 1];
    if (c === "/" && d === "*") { let j = s.indexOf("*/", i + 2); if (j < 0) j = n - 2; o += s.slice(i, j + 2).replace(/[^\n]/g, " "); i = j + 2; continue }
    if (c === "/" && d === "/") { let j = s.indexOf("\n", i); if (j < 0) j = n; o += " ".repeat(j - i); i = j; continue }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && s[j] !== c) { if (s[j] === "\\") j++; j++ } o += s.slice(i, j + 1); i = j + 1; prev = "x"; continue }
    if (c === "`" || (c === "}" && st.length && st[st.length - 1] === 0)) {
      if (c === "}") st.pop();
      let j = i + 1, open = false;
      while (j < n) { if (s[j] === "\\") { j += 2; continue } if (s[j] === "`") { j++; break } if (s[j] === "$" && s[j + 1] === "{") { j += 2; st.push(0); open = true; break } j++ }
      o += s.slice(i, j); i = j; prev = open ? "(" : "x"; continue
    }
    if (c === "{" && st.length) st[st.length - 1]++; else if (c === "}" && st.length) st[st.length - 1]--;
    if (c === "/" && (prev === "" || /[(,=:[!&|?{};+\-*%~^<>]/.test(prev) || kw.test(o.slice(-20)))) {
      let j = i + 1, cl = false;
      while (j < n && s[j] !== "\n") { if (s[j] === "\\") { j += 2; continue } if (s[j] === "[") cl = true; else if (s[j] === "]") cl = false; else if (s[j] === "/" && !cl) break; j++ }
      o += s.slice(i, j + 1); i = j + 1; prev = "x"; continue
    }
    o += c; if (!/\s/.test(c)) prev = c; i++
  }
  return o
}

const { hits } = require("./noalc-words.js");   /* 字表、例外的算法跟資料版（test-no-alcohol-tobacco-data.js）共用一份 */

/* 例外：[檔名, 原文片段, 理由]。命中的字要整個落在片段裡才放行 */
const ALLOW = [
  ["zh.js", "坟坠垄垅垆垒垦", "簡體轉繁體的單字對照表（不是文字），畫面上不會出現；垆"], ["zh.js", "觎觏觐觑觞觯", "同上，單字對照表（觞）"], ["zh.js", "酦酱酽酾酿醖", "同上，單字對照表（酿）"],
  ["06-cpu.js", "九9９酒久", "聽棋步用的同音字表（把聽錯的字對回「九」），畫面上不會出現"],
  ["07z9m-opp3.js", "牲醴三獻", "古譜出處的題名欄位（src.title），程式沒有任何地方把它顯示出來"],
  ["07i18n.js", "\"醉劍書生\":\"Sword", "同一個舊名字的英文對照（鍵不會顯示，英文值跟「聽劍書生」一樣），萬一有地方沒經過 lbnShow 也不會出現酒字"],
  ["07x4-lobbysafe.js", "s===\"醉劍書生\"?", "大廳虛擬角色的舊名字，顯示前換成「聽劍書生」用的比對，不會顯示"],
  ["local.js", "[\"黑龍江哈爾濱市名煙總匯\",\"黑龍江\"],[\"黑龍江哈爾濱市名煙總彙\",\"黑龍江\"],[\"黑龍江名煙總匯長白山\"", "adTeam 對照表的原名：讀出棋譜時換成地名用的比對字，不會顯示"], ["local.js", "[\"寶雞菸廠\",\"寶雞\"],[\"汾酒集團\",\"山西\"],[\"杏花村汾酒\",\"山西\"],[\"杏花酒廠\",\"山西汾陽\"],[\"如意菸酒\"", "同上，adTeam 對照表的原名"],
  ["local.js", "[酒醉菸烟]/.test(s)", "adName：把賽事欄位裡的酒商、菸商冠名拿掉用的比對式，不會顯示"],
  ["local.js", "酒[業业行]|品酒客|百醉山杯|[菸烟]草公司", "同上，adName 的比對式"],
  ["local.js", ".replace(/白酒杯/g", "同上，adName 的比對式"],
  ["local.js", "([鳳凤])酒/g", "同上，adName 的比對式"],
];

function files() {
  const out = [], add = (d, re) => { if (fs.existsSync(d)) for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(node_modules|Pods|build|public|www|assets)$/.test(e.name)) add(f, re) } else if (re.test(e.name)) out.push(f) } };
  add(path.join(ROOT, "xiangqi-db", "m"), /\.js$/); add(path.join(ROOT, "xiangqi-lab", "src"), /\.(js|html|json)$/);
  out.push(path.join(ROOT, "xiangqi-db", "m.html"));
  add(path.join(ROOT, "xiangqi-ios"), /\.(swift|strings|xcstrings|plist)$/); add(path.join(ROOT, "xiangqi-android"), /\.(java|kt)$|^strings.*\.xml$/);
  return out
}
function scan(name, src, used) {
  const s = /\.(js|swift|java|kt)$/.test(name) ? strip(src) : src.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, " ")), bad = [];
  for (const { i, w } of hits(name, s, ALLOW, used)) bad.push(`${name}:${s.slice(0, i).split("\n").length}「${w}」${s.slice(Math.max(0, i - 24), i + w.length + 24).replace(/\n/g, " ")}`);
  return bad
}

test("〔混合〕程式和原生字串裡玩家看得到的文字沒有菸、酒、毒品", () => {
  const L = files(), used = new Set(), bad = [];
  assert.ok(L.length > 100, "掃到的檔太少（" + L.length + "），路徑可能變了");
  for (const f of L) bad.push(...scan(path.basename(f), fs.readFileSync(f, "utf8"), used));
  assert.deepEqual(bad, [], "菸酒毒品字眼 " + bad.length + " 處：\n" + bad.join("\n"));
  ALLOW.forEach((a, i) => { assert.ok(a[2] && a[2].length > 4, "例外要寫理由：" + a[1]); assert.ok(used.has(i), "用不到的例外，請拿掉：" + a[0] + "「" + a[1] + "」") })
});

test("〔混合〕改壞驗證：放回菸酒字句要被抓到，註解和茶水不會誤抓", () => {
  const OPP = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07m2-innguest.js"), "utf8"), now = "茶喝完了，來驛站再沏一壺。";
  assert.ok(OPP.includes(now), "找不到要改壞的那一句");
  assert.deepEqual(scan("07m2-innguest.js", OPP), [], "對照組：沒改壞時是乾淨的");
  assert.equal(scan("07m2-innguest.js", OPP.replace(now, "酒喝完了，來驛站再打一壺。")).length, 1, "放回舊句要紅");
  for (const t of ["鼻煙壺", "他抽煙", "菸草", "鴉片戰爭", "帳中宴飲", "Yangzhou Tavern Notes", "a cup of wine", "snuff bottle", "🍶 漂流瓶"]) assert.ok(scan("x.js", `const a="${t}";`).length > 0, "要抓到：" + t);
  assert.ok(scan("x.js", "const a=`${b?`喝酒`:1}`;/* 酒 */").length === 1, "模板字串裡的要抓到，註解不算");
  for (const t of ["泡一壺茶", "烽煙", "煙火", "煙雨", "飲馬長江", "多喝水", "smoke", "Drink water"]) assert.deepEqual(scan("x.js", `const a="${t}";`), [], "不該誤抓：" + t);
  /* 例外只放行片段裡的那個字，旁邊的照抓 */
  assert.deepEqual(scan("07z9m-opp3.js", 'const a="牲醴三獻";'), []); for (const t of ["牲醴三獻醉酒", "酒宴牲醴三獻", "牲醴三獻 wine"]) assert.ok(scan("07z9m-opp3.js", `const a="${t}";`).length > 0, "例外旁邊的要抓到：" + t);
  assert.equal(scan("07x4-lobbysafe.js", 's==="醉劍書生"?"醉酒":""').length, 2);
  assert.deepEqual(scan("x.js", '/* 酒肆 */const u="https://a.b/c";// wine\n'), [], "註解不算")
});

test("〔行為〕棋譜庫：賽事、隊伍欄位的酒商、菸商冠名會拿掉，人名、地名、旅館不動", () => {
  const src = fs.readFileSync(path.join(ROOT, "xiangqi-lab", "src", "local.js"), "utf8"), a = src.indexOf("  const adName="), b = src.indexOf("  window.XQ_AD_NAME=", a);
  assert.ok(a > 0 && b > a, "找不到 adName");
  const { adName, adClean } = new Function(src.slice(a, b) + "return{adName,adClean}")();
  for (const [o, n] of [["06月04日江蘇省儀徵“西鳳酒業杯”象棋國際公開賽", "06月04日江蘇省儀徵“西鳳杯”象棋國際公開賽"], ["“西凤酒业杯”", "“西凤杯”"], ["首屆烏楊白酒杯三峽庫區象棋邀請賽", "首屆烏楊杯三峽庫區象棋邀請賽"], ["“華山論劍西鳳酒陳倉杯”", "“華山論劍西鳳陳倉杯”"], ["壽光市品酒客代表隊", "壽光市代表隊"], ["2026 第一屆百醉山杯象棋公開賽", "2026 第一屆象棋公開賽"], ["菸草公司王和順", "王和順"], ["韶關乳和酒行朱少鈞", "韶關乳和朱少鈞"], ["酒井清隆", "酒井清隆"], ["甘肅酒泉", "甘肅酒泉"], ["泰潤大酒店", "泰潤大酒店"]]) assert.equal(adName(o), n, o);
  const d = adClean({ items: [{ id: "1", event: "太子春酒業盃", redteam: "太子春酒業", red: "武俊強", comments: { a: "x" } }], players: [{ name: "菸草公司王和順" }] });
  assert.deepEqual(d, { items: [{ id: "1", event: "太子春盃", redteam: "太子春", red: "武俊強", comments: { a: "x" } }], players: [{ name: "王和順" }] });
  assert.ok(src.includes("adClean(d);d.byId="), "讀書（loadBook）要先清過再建索引")
});

test("〔行為〕大廳虛擬角色「醉劍書生」顯示成「聽劍書生」；只換一字不差的這一個，自己的名字和送出端不動", () => {
  const src = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07x4-lobbysafe.js"), "utf8"), a = src.indexOf("const lbnBotAlias="), b = src.indexOf("window.XQ_SHOWNAME=lbnShow;", a);
  assert.ok(a > 0 && b > a, "找不到 lbnBotAlias 到 lbnShow 這一段");
  const make = (body, kid) => new Function("lbnPick", "lbnTitleOf", "meInfo", "lbnKid", body + ";return lbnShow")((id, nm, o) => o.kid ? "長安小棋童" : nm, () => "稱號", () => ({ id: "me1" }), () => !!kid);
  const show = make(src.slice(a, b)), p = { id: "bot1", name: "醉劍書生" };
  assert.equal(show(p), "聽劍書生"); assert.equal(show("bot1", "醉劍書生"), "聽劍書生");
  assert.deepEqual(p, { id: "bot1", name: "醉劍書生" }, "玩家物件（代號、簽名、配對、封鎖用的）不能被改");
  for (const nm of ["醉劍書生2", "小醉劍書生", "醉劍 書生", "竹林棋客", "聽劍書生", ""]) assert.equal(show("p1", nm), nm, "別的名字照原樣：" + nm);
  assert.equal(show("me1", "醉劍書生"), "醉劍書生", "自己取的名字，自己畫面照原樣");
  assert.equal(make(src.slice(a, b), true)(p), "長安小棋童", "兒童在看照舊是稱號");
  assert.ok(!/lbnBotAlias/.test(src.slice(src.indexOf("function lbnPick("), src.indexOf("window.XQ_NAMESAFE="))), "送出端（XQ_NAMESAFE）不換名字");
  assert.match(fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07i18n.js"), "utf8"), /"聽劍書生":"Sword Song Scholar"/, "英文名字");
  const bad = src.slice(a, b).replace('s==="醉劍書生"', 's==="醉劍客"'); assert.notEqual(bad, src.slice(a, b)); assert.equal(make(bad)(p), "醉劍書生", "改壞驗證：比對字打錯就換不到")
});

/* 換過的圖同檔名：網址版本沒換，看過舊圖的瀏覽器會一直用存著的那張 */
test("〔行為〕換過的漢組場景圖和魏晉驛站橫式圖，網址版本跟沒換的圖不同", () => {
  const M = path.join(ROOT, "xiangqi-db/m"), rd = f => fs.readFileSync(path.join(M, f), "utf8"), line = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf("\n", i)) };
  const sw = rd("07sw-scenewide.js"), cp = rd("07y7-cupmap.js"), yz = rd("07m-yizhan.js"), hb = rd("07y-hubmap.js");
  const src = new Function('const SCW_IMGV="1125";' + line(sw, "const scwSrc=") + "\nreturn scwSrc")();
  const C = new Function("SCW", "xqClImg", line(cp, "const CP2_IMGV=") + "\n" + line(cp, "const cp2Img=") + '\nconst CP2_L1610={f:"cupmap/cup_day_classic_l1610"};' + line(cp, 'if(typeof SCW!=="undefined"){SCW["cupmap') + "\n" + line(cp, 'if(typeof SCW!=="undefined")SCW["cupmap/cup_day_han"].v') + "\nreturn cp2Img");
  const SCW = {}, img = C(SCW, x => x);
  assert.equal(src(SCW["cupmap/cup_day_han"]), "data/cupmap/cup_day_han_l1610.webp?v=1223");
  assert.equal(src(SCW["cupmap/cup_day_tang"]), "data/cupmap/cup_day_tang_l1610.webp?v=1125", "沒換的不重抓");
  for (const dk of [0, 1]) { assert.match(img(dk, "han"), /_han\.webp\?v=1223$/); assert.match(img(dk, "tang"), /_tang\.webp\?v=2370$/) }
  const i = yz.indexOf('SCW["yizhan/"+k+"_f"]='), Y = {}; assert.ok(i > 0);
  new Function("SCW", "k", "L", yz.slice(i, yz.indexOf("}}", i)).replace(/,walk:[\s\S]*$/, "}"))(Y, "weijin", {}); new Function("SCW", "k", "L", yz.slice(i, yz.indexOf("}}", i)).replace(/,walk:[\s\S]*$/, "}"))(Y, "tang", {});
  assert.match(src(Y["yizhan/weijin_f"]), /weijin_f_l1610\.webp\?v=1223$/); assert.match(src(Y["yizhan/tang_f"]), /\?v=1125$/);
  const cup = new Function('const HB_IMGV="0700",SCW_IMGV="1125",hbImg=a=>a;' + line(hb, "const hbCupSrc=") + "\nreturn hbCupSrc")(), P = { dataset: {} };
  for (const k of ["battle_curtain_han", "battle_red_han", "battle_han"]) assert.equal(cup(P, k), "data/hubmap/" + k + ".webp?v=0700a");
  assert.equal(cup(P, "battle_red_tang"), "data/hubmap/battle_red_tang.webp?v=0700");
  const g = line(hb, "  const d=document.createElement(\"div\"),k0="), re = /\$\{(\/\^battle_han.*?\/\.test\(k0\)\?"a":"")\}/.exec(g); assert.ok(re, "對戰頁底圖也要換版本");
  const f = new Function("k0", "return " + re[1]); for (const k of ["battle_han", "battle_han_winter_night"]) assert.equal(f(k), "a"); assert.equal(f("battle_tang"), "");
});
test("〔行為〕戰役卡：正本 battles2.json 不動，載入後只換寫到主將醉酒的那一句", async () => {
  const src = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07g8-rear12.js"), "utf8");
  const B = JSON.parse(fs.readFileSync(path.join(__dirname, "../../xiangqi-db/art/canju/battles2.json"), "utf8")), old = new Map(Object.values(B.eras).flat().map(c => [c.id, c.line]));
  const R = await new Function("B", "let battleData=async()=>({B});" + src + ";return battleData()")(B), cards = Object.values(R.B.eras).flat();
  assert.deepEqual(cards.filter(c => old.has(c.id) && old.get(c.id) !== c.line).map(c => c.name), ["漠南夜襲右賢王"]);
  assert.deepEqual(cards.filter(c => /[酒醉]/.test(c.line + c.trick + c.lesson)).map(c => c.name), [])
});
