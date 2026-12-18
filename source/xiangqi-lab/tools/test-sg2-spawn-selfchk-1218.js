// 12/18 W346（PA025，P3）星門圍城第二期：星門落子（援軍）不能讓黑方自己被將。
//   原本 m/07sg2-siege2.js spawn 只看「將帥照面」「紅方有沒有步」，卒落在紅炮跟黑將中間當炮架，黑將就被將、輪到紅方可以直接打將。
//   修法：試放之後 SG2.inCheck(T,"b") 也算不行，照原本的規則晚一回合（最多晚 3 回合，再不行就不來）。
// 不開瀏覽器、不叫引擎：vm 載真的 07bhg＋07sg2。用法：node source/run-tests.js test-sg2-spawn-selfchk-1218.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const SRC=rd("xiangqi-db/m/07sg2-siege2.js");
const FIX='||SG2.inCheck(T,"b")}';
function load(src){const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+src+"\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;",ctx);return ctx}
const SQ={R:{ck:"x_swordboy",L:20},N:{ck:"x_miaogirl",L:20},B:{ck:"x_spiritgirl",L:20},A:{ck:"x_shi",L:20},K:{ck:"x_shuai",L:20},C:{ck:"x_martialgirl",L:20},P:{ck:"x_bing",L:20}};
/* 黑將 e9（4）、紅炮 e4（49）、紅帥 d0（84）；援軍一顆卒，門格 sq */
function game(X,sq){const fen="4k4/9/9/9/9/4C4/9/9/9/3K5";const P={start:fen,startTurn:"r",board:C.parseFen(fen),turn:"r",moves:[],human:"r",pos:[]};P.pos=[C.fen(P.board,"r")];
  P.td=X.SG2G.boot({mode:X.SG2G.MODE,lv:38,diff:2,sq:SQ,tal:{}},P,C);P.td.waves=[{id:"t1",wv:1,sq,p:"p",at:P.td.rnd,st:"wait",dl:0}];return P}
/* 卒落在 e6（31）：正好是紅炮打黑將的炮架 */
function run(X){const P=game(X,31),td=P.td;X.SG2G.spawn(P,C);return{st:td.waves[0].st,at:td.waves[0].at,dl:td.waves[0].dl,b31:td.s.b[31],chk:X.SG2.inCheck(td.s,"b"),R:td.rnd}}

test("卒落下會變成炮架、讓黑將被將：這回合不落，晚一回合",()=>{
  const X=load(SRC),o=run(X);
  assert.equal(o.b31,null,"e6 不能落卒："+JSON.stringify(o));
  assert.equal(o.chk,false,"黑將不能被將");
  assert.equal(o.st,"wait");assert.equal(o.at,o.R+1);assert.equal(o.dl,1);});

test("同一盤一直會被將：晚滿 3 回合就不來",()=>{
  const X=load(SRC),P=game(X,31),td=P.td;for(let i=0;i<4;i++){X.SG2G.spawn(P,C);td.rnd++}
  assert.equal(td.waves[0].st,"gone");assert.equal(td.s.b[31],null);});

test("對照：落在不會造成被將的格（a6＝27）照常落",()=>{
  const X=load(SRC),P=game(X,27),td=P.td;X.SG2G.spawn(P,C);
  assert.equal(td.waves[0].st,"down");assert.equal(td.s.b[27],"p");assert.equal(X.SG2.inCheck(td.s,"b"),false);});

test("改壞驗證：換回修正前的寫法，卒照樣落成炮架、黑將被將",()=>{
  assert.equal(SRC.split(FIX).length-1,1,"改後的寫法在原始碼裡剛好一處");
  const bad=SRC.replace(FIX,"}");assert.notEqual(bad,SRC,"改壞要真的改到");
  const o=run(load(bad));console.log("改壞後（PA025 原寫法）："+JSON.stringify(o));
  assert.equal(o.b31,"p","改壞後卒照樣落下（重現原本的漏洞）");assert.equal(o.chk,true,"改壞後黑將被將");
  assert.throws(()=>assert.equal(o.b31,null),"修正後的檢查在改壞版要失敗");});
