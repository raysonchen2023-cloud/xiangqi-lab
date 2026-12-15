// 12/16 W482（PA023，P2）星門圍城：紅方「部署後備」後黑方沒有合法步（困斃）時，對局要當場結束、判紅勝。
//   原本 SG2G.cast 的 dep 只換手、不判對方有沒有步：td.over 仍是 null，SG2G.decide 回 null，local.js 拿到 null 不落子又再排一次，畫面永遠停在電腦思考。
//   修法：m/07sg2-siege2.js cast 的 dep 分支換手後，黑方 SG2.legal 是 0 就設 td.over、記 end 事件、回傳 end（local.js 第 726 行看到 o.end 就 playEnd）。
// 不開瀏覽器、不叫引擎：vm 載真的 07bhg＋07sg2。用法：node source/run-tests.js test-sg2-dep-stalemate-1216.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+rd("xiangqi-db/m/07sg2-siege2.js")+"\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;",ctx);
const {SG2,SG2G}=ctx;
const SQ={R:{ck:"x_swordboy",L:20},N:{ck:"x_miaogirl",L:20},B:{ck:"x_spiritgirl",L:20},A:{ck:"x_shi",L:20},K:{ck:"x_shuai",L:20},C:{ck:"x_martialgirl",L:20},P:{ck:"x_bing",L:20}};
/* 照第 lv 關開局，再把盤面換成 fen（沒有援軍）；後備、部署點照關卡 */
function game(lv,fen,diff){const start=fen;const P={start,startTurn:"r",board:C.parseFen(start),turn:"r",moves:[],human:"r",pos:[]};P.pos=[C.fen(P.board,"r")];
  P.td=SG2G.boot({mode:SG2G.MODE,lv,diff:diff||3,sq:SQ,tal:{}},P,C);P.td.waves=[];return P}

test("部署後備讓黑方沒步（困斃）：對局當場結束、紅勝、電腦不用再出步",()=>{
  /* PA023 重現盤：黑將 d9、紅俥 e8 封住、紅帥 f1；第 38 關後備有傌，左部署點 64 */
  const P=game(38,"3k5/4R4/9/9/9/9/9/9/5K3/9"),td=P.td;
  const d=td.dp.find(x=>x.al.includes("N")&&!td.s.b[x.sq]);assert.ok(d,"第 38 關要有收傌的部署點："+JSON.stringify(td.dp));
  if(!td.res.includes("N"))td.res.push("N");
  assert.equal(td.over,null,"開局沒結束（輪紅走）");
  const r=SG2G.cast(P,{k:"dep",p:"N",tg:[d.sq]},C);
  assert.ok(!r.err,r.err);assert.equal(r.pass,1);
  assert.equal(SG2.legal(td.s,"b").length,0,"部署後黑方沒有合法步（重現盤要成立）");
  assert.ok(r.end,"cast 要回 end，local.js 才會 playEnd："+JSON.stringify(r));
  assert.equal(r.end.w,"r");assert.equal(r.end.why,"困斃");
  assert.deepEqual(JSON.parse(JSON.stringify(td.over)),{w:"r",why:"困斃"});
  assert.ok(td.ev.some(e=>e.k==="end"&&e.w==="r"),"事件紀錄要有 end");});

test("對照：部署後黑方還有步，照舊只換手、不結束",()=>{
  const P=game(38,"3k5/9/9/9/9/9/9/9/5K3/9"),td=P.td;
  const d=td.dp.find(x=>x.al.includes("N")&&!td.s.b[x.sq]);if(!td.res.includes("N"))td.res.push("N");
  const r=SG2G.cast(P,{k:"dep",p:"N",tg:[d.sq]},C);
  assert.ok(!r.err,r.err);assert.equal(r.pass,1);assert.equal(r.end,undefined);assert.equal(td.over,null);assert.equal(P.turn,"b");
  assert.ok(SG2G.decide(P,C),"電腦照常出步");});
