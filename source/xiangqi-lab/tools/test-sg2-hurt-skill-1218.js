// 12/18 W346（PA084，P3）星門圍城第二期：招式造成的傷害（星樞星落等，走 SG2G.hit）也要記進 td.hurt，「盾陣回靈」才看得到上一回合有己子被扣體力。
//   原本只有走子攻擊（play）記 td.hurt；紅方上一回合被星落扣了體力，盾陣回靈照樣被拒，理由寫「上一回合沒有己子被扣體力」。
//   修法：hit 打得動時跟 play 一樣記 td.hurt[被打的那一方]=1，回合結束照舊搬到 hurt0。
// 不開瀏覽器、不叫引擎：vm 載真的 07bhg＋07sg2，真的走子換手、星樞放星落、黑方走完回合結束，再問 why／cast。用法：node source/run-tests.js test-sg2-hurt-skill-1218.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const SRC=rd("xiangqi-db/m/07sg2-siege2.js");
const FIX='S.h[t]-=c.dmg;td.hurt[sd(v)]=1;';
function load(src){const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+src+"\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;",ctx);return ctx}
const SQ={R:{ck:"x_swordboy",L:40},N:{ck:"x_miaogirl",L:40},B:{ck:"x_spiritgirl",L:40},A:{ck:"x_shi",L:40},K:{ck:"x_shuai",L:40},C:{ck:"x_martialgirl",L:40},P:{ck:"x_bing",L:40}};
const CQ=51,WHY="上一回合沒有己子被扣體力";
/* 第 10 關、難；黑將 e9（4）、黑車 a9（0）；紅炮 g4（51，防禦歸零＝星落打得動、打不死）、紅仕 e1（76，盾陣回靈要有仕在場）、紅帥 d0（84） */
function round(X,fall){const fen="r3k4/9/9/9/9/6C2/9/9/4A4/3K5";const P={start:fen,startTurn:"r",board:C.parseFen(fen),turn:"r",moves:[],human:"r",pos:[]};P.pos=[C.fen(P.board,"r")];
  P.td=X.SG2G.boot({mode:X.SG2G.MODE,lv:10,diff:3,sq:SQ,tal:{}},P,C);const td=P.td,S=td.s;td.waves=[];S.d[CQ]=0;
  X.SG2G.play(P,84,75,C);assert.equal(P.turn,"b");td.esp=fall?100:0;
  const k=X.SG2G.enemySkill(P,C),h=S.h[CQ],x=S.x[CQ];
  /* 黑方走一步不吃子的（將 e9→f9；d9 會跟帥照面），回合結束 */
  assert.ok(X.SG2G.legal(P,C).some(([f,t])=>f===4&&t===5),"黑將要能走 f9");const r0=td.rnd;X.SG2G.play(P,4,5,C);assert.equal(td.rnd,r0+1,"黑方走完回合結束");assert.equal(P.turn,"r");
  return{P,k,cannon:h+"/"+x,hurt0r:td.hurt0.r,why:X.SG2G.why(P,"tie5",C)}}

test("紅炮上一回合被星落扣了體力：盾陣回靈放得出來，回 6 靈",()=>{
  const X=load(SRC),o=round(X,1);
  assert.equal(o.k,"fall","星樞要放星落");assert.ok(+o.cannon.split("/")[0]<+o.cannon.split("/")[1],"紅炮被扣體力："+o.cannon);
  assert.equal(o.hurt0r,1,"上一回合紅方有子被扣體力");assert.equal(o.why,"","盾陣回靈不能被拒："+o.why);
  const td=o.P.td;td.sp.x_shi=0;const r=X.SG2G.cast(o.P,{k:"tie5"},C);assert.ok(r.ok,JSON.stringify(r));assert.equal(td.sp.x_shi,6);});

test("對照：上一回合星樞沒放招、紅方沒被扣體力：盾陣回靈照舊被拒",()=>{
  const o=round(load(SRC),0);assert.equal(o.k,null);assert.equal(o.hurt0r,0);assert.equal(o.why,WHY);});

test("改壞驗證：hit 換回不記 td.hurt，被星落扣過體力照樣被拒",()=>{
  assert.equal(SRC.split(FIX).length-1,1,"改後的寫法在原始碼裡剛好一處");
  const bad=SRC.replace(FIX,"S.h[t]-=c.dmg;");assert.notEqual(bad,SRC,"改壞要真的改到");
  const o=round(load(bad),1);console.log("改壞後（PA084 原寫法）："+JSON.stringify({k:o.k,cannon:o.cannon,hurt0r:o.hurt0r,why:o.why}));
  assert.equal(o.k,"fall");assert.equal(o.why,WHY,"改壞後重現原本的漏洞");
  assert.throws(()=>assert.equal(o.why,""),"修正後的檢查在改壞版要失敗");});
