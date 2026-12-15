// 12/16 W483（PA024，P2）星門圍城：SG2.safe 沒帶 chk 參數時要照預設 CHK（"all"＝被將軍都要應），跟 SG2.legal 一樣。
//   原本 safe(S,side) 的 chk 是 undefined，走「只擋會被打死」的分支：被將軍時「部署後備」不應將也能換手，
//   乾坤挪移、移形換位、回營、飛燕還巢的目標檢查也只看會不會被打死。
//   修法：m/07sg2-siege2.js safe 開頭 chk=chk||CHK。
// 不開瀏覽器、不叫引擎：vm 載真的 07bhg＋07sg2。用法：node source/run-tests.js test-sg2-safe-chk-1216.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+rd("xiangqi-db/m/07sg2-siege2.js")+"\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;",ctx);
const {SG2,SG2G}=ctx;
const SQ={R:{ck:"x_swordboy",L:20},N:{ck:"x_miaogirl",L:20},B:{ck:"x_spiritgirl",L:20},A:{ck:"x_shi",L:20},K:{ck:"x_shuai",L:20},C:{ck:"x_martialgirl",L:20},P:{ck:"x_bing",L:20}};
function game(lv,fen,diff){const P={start:fen,startTurn:"r",board:C.parseFen(fen),turn:"r",moves:[],human:"r",pos:[]};P.pos=[C.fen(P.board,"r")];
  P.td=SG2G.boot({mode:SG2G.MODE,lv,diff:diff||3,sq:SQ,tal:{}},P,C);P.td.waves=[];return P}
/* PA024 重現盤：黑砲 d8 隔紅傌 d5 將紅帥 d0；一下打不死帥（只「將軍」，不是「會被打死」） */
const FEN="4r4/3ckn3/9/6p1p/3N5/4p4/9/4B4/9/3K5";

test("safe 沒帶 chk＝照預設 CHK（all）：被將軍就不安全，跟 safe(…,'all') 一樣；setChk('lethal') 才只看會不會被打死",()=>{
  const S=SG2.mkState(C.parseFen(FEN),()=>3,()=>1);
  assert.equal(SG2.CHK,"all");assert.equal(SG2.inCheck(S,"r"),true,"重現盤紅帥被將");
  assert.equal(SG2.safe(S,"r","lethal"),true,"這一將打不死帥（重現盤成立）");
  assert.equal(SG2.safe(S,"r"),false,"沒帶 chk 要照預設 all");
  assert.equal(SG2.safe(S,"r"),SG2.safe(S,"r","all"));
  SG2.setChk("lethal");try{assert.equal(SG2.safe(S,"r"),true,"切到 lethal 時照 lethal")}finally{SG2.setChk("all")}});

test("被將軍時部署後備不應將：擋下「部署完帥會有危險」，不換手",()=>{
  const P=game(1,FEN),td=P.td;
  const d=td.dp.find(x=>x.al.includes("N")&&!td.s.b[x.sq]&&x.sq===54)||td.dp.find(x=>x.al.includes("N")&&!td.s.b[x.sq]);assert.ok(d,"要有收傌的部署點");
  if(!td.res.includes("N"))td.res.push("N");
  const r=SG2G.cast(P,{k:"dep",p:"N",tg:[d.sq]},C);
  assert.equal(r.err,"部署完帥會有危險",JSON.stringify(r));assert.equal(P.turn,"r");assert.equal(td.turn,"r");assert.equal(td.dep,0);});

test("回營：紅帥被將軍時，只給選放回去能擋將的那一格",()=>{
  /* 黑將 d9（格 3）、黑車 e5（格 40）將紅帥 e0（格 85）；被吃的俥老家 d0（格 84，擋不到）、兵老家 e2（格 67，正好擋在中間） */
  const P=game(1,"3k5/9/9/9/4r4/9/9/9/9/4K4"),td=P.td,S=td.s;
  assert.equal(SG2.inCheck(S,"r"),true);assert.equal(SG2.safe(S,"r","lethal"),true,"這一將打不死帥（重現條件）");
  td.lost.push({id:901,p:"R",home:84},{id:902,p:"P",home:67});
  const T=Array.from(SG2G.targets(P,"luo1",[],C)).sort((a,b)=>a-b);
  assert.deepEqual(T,[67],"只有擋將的兵老家可以選："+JSON.stringify(T));});

test("飛燕還巢：被牽制的俥回底線會讓帥被將，不給選",()=>{
  /* 紅俥 e3（格 58）擋在黑車 e8（格 13）跟紅帥 e0（格 85）中間；俥回底線任何一格都會讓帥被將（不是一下打死） */
  const P=game(1,"3k5/4r4/9/9/9/9/4R4/9/9/4K4"),td=P.td,S=td.s;
  assert.equal(SG2.inCheck(S,"r"),false);
  const X=SG2.clone(S);SG2.play(X,58,84);assert.equal(SG2.inCheck(X,"r"),true);assert.equal(SG2.safe(X,"r","lethal"),true,"俥走開後這一將打不死帥（重現條件）");
  assert.deepEqual(Array.from(SG2G.targets(P,"tian1",[58],C)),[],"俥回底線每一格都會讓帥被將");});
