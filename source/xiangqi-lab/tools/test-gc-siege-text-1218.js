// 12/18 W346（玩法盤查 PA065 說明那半）：Game Center 成就「星門入侵」「俥路調度」說明寫「打贏第一章／第二章全部 6 關」，
//   星門圍城選關早已改成序章／易／中／難四組，畫面上沒有「第一章」「第二章」，玩家看不出是哪 6 關。
//   開發者 12/18 選單選「改說明文字」；查到 App Store Connect 還沒設 Game Center（成就 id 是佔位），說明只在 07gc-native.js 的 GCN_ACH，
//   所以改程式裡的說明：直接列出那 6 關在選關畫面上的名稱（SG2G.nameOf）。
// 驗法：vm 載真的 07bhg＋07sg2，用 GSV.CHP 第一章、第二章的關號算出選關名稱，逐一要在說明裡；以後分組再改，這支會紅、提醒改說明。
// 用法：node source/run-tests.js test-gc-siege-text-1218.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const GC=rd("xiangqi-db/m/07gc-native.js");
const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+rd("xiangqi-db/m/07sg2-siege2.js")+"\n;this.SG2G=SG2G;this.GSV=GSV;",ctx);
const desc=k=>{const m=new RegExp('k:"'+k+'"[^\\n]*?dzh:"([^"]+)",den:"([^"]+)"').exec(GC);assert.ok(m,"找不到 "+k+" 的說明");return{zh:m[1],en:m[2]}};

test("成就說明列出的 6 關＝選關畫面上原第一章、第二章那 6 關的名稱",()=>{
  for(const [k,n] of [["siege_ch1",1],["siege_ch2",2]]){const d=desc(k),lv=ctx.GSV.CHP.find(c=>c.n===n).lv,names=lv.map(x=>ctx.SG2G.nameOf(x));
    assert.equal(names.length,6);for(const nm of names)assert.ok(d.zh.includes(nm),k+" 說明少了「"+nm+"」："+d.zh);
    assert.ok(!/第[一二]章全部/.test(d.zh),k+" 還寫第一章／第二章全部");assert.ok(!/all 6 stages of Chapter/.test(d.en),k+" 英文還寫 Chapter");
    for(const nm of names)assert.ok(d.en.includes(nm.split(" ")[1]),k+" 英文少了編號 "+nm);}
});
test("改壞驗證：說明換回「第一章全部 6 關」就紅",()=>{
  const bad=GC.replace(/(k:"siege_ch1"[^\n]*?dzh:")[^"]+/,"$1星門圍城：打贏第一章全部 6 關。");assert.notEqual(bad,GC);
  const m=/k:"siege_ch1"[^\n]*?dzh:"([^"]+)"/.exec(bad),nm=ctx.SG2G.nameOf(ctx.GSV.CHP.find(c=>c.n===1).lv[0]);
  console.log("改壞後說明："+m[1]+"｜應含："+nm);assert.equal(m[1].includes(nm),false);
});
