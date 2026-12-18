// 12/18 W346（PA083，P3）星門圍城第二期：星樞的「星落」不能打這回合受「煙幕護耳」（lei5，ctl.noTake）保護的子。
//   原本保護只做在 SG2G.legal（黑方走子不能吃），enemySkill 挑星落目標不看 ctl.noTake，中、難難度時受保護的那顆子照樣被星落打到。
//   修法：enemySkill 挑目標時，跳過這回合還在保護期的子（同 legal 那一套 act(ctl.noTake,R)）。
// 不開瀏覽器、不叫引擎：vm 載真的 07bhg＋07sg2，真的放 lei5、真的走一步換手，再叫 enemySkill。用法：node source/run-tests.js test-sg2-fall-notake-1218.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const SRC=rd("xiangqi-db/m/07sg2-siege2.js");
const FIX='||nt.has(S.i[t])';
function load(src){const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+src+"\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;",ctx);return ctx}
const SQ={R:{ck:"x_swordboy",L:40},N:{ck:"x_miaogirl",L:40},B:{ck:"x_spiritgirl",L:40},A:{ck:"x_shi",L:40},K:{ck:"x_shuai",L:40},C:{ck:"x_martialgirl",L:40},P:{ck:"x_bing",L:40}};
const RQ=40,CQ=51;   /* 紅俥 e5（40）、紅炮 g4（51） */
/* 第 10 關（不是序章，難度照選的）；黑將 e9（4）、黑車 a9（0）＝星樞場上最強那顆；紅帥 d0（84）。紅俥體力 1：星落沒有保護的話一定先挑它（打得死＝最高分）；紅炮是另一個打得到的目標 */
function game(X,diff){const fen="r3k4/9/9/9/4R4/6C2/9/9/9/3K5";const P={start:fen,startTurn:"r",board:C.parseFen(fen),turn:"r",moves:[],human:"r",pos:[]};P.pos=[C.fen(P.board,"r")];
  P.td=X.SG2G.boot({mode:X.SG2G.MODE,lv:10,diff,sq:SQ,tal:{}},P,C);P.td.waves=[];const S=P.td.s;S.h[RQ]=1;S.d[RQ]=0;S.d[CQ]=0;return P}
/* 紅方放煙幕護耳（protect＝要不要放）保護俥，再走帥 d0→d1 換手；星樞靈力補滿，叫 enemySkill */
function run(X,protect,diff){const P=game(X,diff||3),td=P.td,S=td.s,id=S.i[RQ];
  if(protect){const r=X.SG2G.cast(P,{k:"lei5",tg:[RQ]},C);assert.ok(r.ok,"煙幕護耳要放得出來："+JSON.stringify(r))}
  X.SG2G.play(P,84,75,C);assert.equal(P.turn,"b");td.esp=100;
  const k=X.SG2G.enemySkill(P,C),e=td.ev.filter(x=>x.k==="esk").pop();
  return{k,sq:e&&e.sq,rookHp:S.i[RQ]===id?S.h[RQ]:"死了",rookAlive:S.i[RQ]===id,cannonHurt:S.h[CQ]<S.x[CQ]}}

test("難：俥受煙幕護耳保護，星落不選它，改打炮",()=>{
  const o=run(load(SRC),1);
  assert.equal(o.k,"fall",JSON.stringify(o));assert.notEqual(o.sq,RQ,"星落不能選受保護的俥："+JSON.stringify(o));
  assert.equal(o.rookAlive,true);assert.equal(o.rookHp,1);assert.equal(o.sq,CQ);assert.equal(o.cannonHurt,true);});

test("中：一樣不選受保護的俥",()=>{
  const o=run(load(SRC),1,2);assert.equal(o.k,"fall");assert.equal(o.sq,CQ);assert.equal(o.rookAlive,true);});

test("對照：沒放煙幕護耳，星落照常先挑打得死的俥",()=>{
  const o=run(load(SRC),0);assert.equal(o.k,"fall");assert.equal(o.sq,RQ);assert.equal(o.rookAlive,false);});

test("改壞驗證：挑目標換回不看 ctl.noTake，受保護的俥照樣被星落打死",()=>{
  assert.equal(SRC.split(FIX).length-1,1,"改後的寫法在原始碼裡剛好一處");
  const bad=SRC.replace(FIX,"");assert.notEqual(bad,SRC,"改壞要真的改到");
  const o=run(load(bad),1);console.log("改壞後（PA083 原寫法）："+JSON.stringify(o));
  assert.equal(o.sq,RQ,"改壞後星落選了受保護的俥");assert.equal(o.rookAlive,false);
  assert.throws(()=>assert.notEqual(o.sq,RQ),"修正後的檢查在改壞版要失敗");});
