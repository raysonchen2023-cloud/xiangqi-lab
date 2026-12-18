// 12/18（#795 預驗時 iMac Claude 2 發現，P3）星門圍城第二期：兩步選目標的招（例如田飛燕「天」系第一招）第一步有目標、第二步卻一個都沒有，
//   why() 只看第一步，說「能用」，玩家選完第一步才卡住。main 上 qi5、tian5、bu1 對打 396 盤出現 219 次，#795 後 tian1 也出現。
//   修法：07sg2-siege2.js 的 why() 對兩步以上的招，另外確認至少有一條從第一步走到最後一步都有目標的路（tgPath）；原本那一行不動。
// 驗法：vm 載真的 07bhg＋07sg2，第 4 關證據局面（output/預驗_PR795_iMac2_20261216）boot 起來，查 why／targets。
// 用法：node source/run-tests.js test-sg2-why-path-1218.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const SRC=rd("xiangqi-db/m/07sg2-siege2.js");
const FIX='if(s.tg&&s.tg.length>1&&targets(P,id,[],C).length&&!tgPath(P,id,[],C))return"現在沒有可以選的目標";';
function load(src){const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+src+"\n;this.SG2G=SG2G;",ctx);return ctx}
const SQ={R:{ck:"x_swordboy",L:40},N:{ck:"x_miaogirl",L:40},B:{ck:"x_spiritgirl",L:40},A:{ck:"x_shi",L:40},K:{ck:"x_shuai",L:40},C:{ck:"x_martialgirl",L:40},P:{ck:"x_bing",L:40}};
const FEN="3ak1b2/3na4/4b3n/p3p3p/5r3/2p6/9/B2p2N2/5K3/R2c5";
function game(X){const P={start:FEN,startTurn:"r",board:C.parseFen(FEN),turn:"r",moves:[],human:"r",pos:[C.fen(C.parseFen(FEN),"r")]};
  P.td=X.SG2G.boot({mode:X.SG2G.MODE,lv:4,diff:3,sq:SQ,tal:{}},P,C);P.td.waves=[];for(const k in P.td.sp)P.td.sp[k]=999;return P}
const path2=(X,P,id)=>X.SG2G.targets(P,id,[],C).filter(t=>X.SG2G.targets(P,id,[t],C).length);

test("第一步有目標、第二步一個都沒有：why 說現在沒有可以選的目標（tian1）",()=>{
  const X=load(SRC),P=game(X);assert.ok(P.td.sk.includes("tian1"));
  assert.ok(X.SG2G.targets(P,"tian1",[],C).length>0,"重現條件：第一步有目標");assert.equal(path2(X,P,"tian1").length,0,"重現條件：第二步都沒有");
  assert.equal(X.SG2G.why(P,"tian1",C),"現在沒有可以選的目標");
  const r=X.SG2G.cast(P,{k:"tian1",tg:[X.SG2G.targets(P,"tian1",[],C)[0]]},C);assert.ok(r.err,"放不出來");});

test("有完整目標路的兩步招照舊能用（qi5、tian5），一步招不受影響",()=>{
  const X=load(SRC),P=game(X);
  for(const id of ["qi5","tian5"]){assert.ok(path2(X,P,id).length>0,id+" 重現條件：有完整的路");assert.equal(X.SG2G.why(P,id,C),"",id);}
  const one=X.SG2G.SK.filter(s=>s.tg&&s.tg.length===1&&P.td.sk.includes(s.id));assert.ok(one.length);
  const Y=load(SRC.replace(FIX,"")),Q=game(Y);for(const s of one)assert.equal(X.SG2G.why(P,s.id,C),Y.SG2G.why(Q,s.id,C),s.id+" 一步招的判斷跟原本一樣");});

test("改壞驗證：拿掉 tgPath 那一句，tian1 又說能用",()=>{
  assert.equal(SRC.split(FIX).length-1,1,"改後的寫法在原始碼裡剛好一處");
  const bad=SRC.replace(FIX,"");assert.notEqual(bad,SRC);const X=load(bad),P=game(X),w=X.SG2G.why(P,"tian1",C);
  console.log("改壞後 why(tian1)＝"+JSON.stringify(w));assert.equal(w,"");});
