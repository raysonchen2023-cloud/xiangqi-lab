// 12/18 W346（PA082，P3）星門圍城第二期：攻擊預覽（SG2G.pv，畫面 sg2Marks 的「擊破／−N／防 X→Y」）要跟實際打出來的一樣。
//   原本 pv 只加直路衝鋒 qi2，沒加天賦「長驅」q_cq（俥直走 3 格以上去攻擊 +6）；SG2G.play 兩個都加，點亮長驅後預覽每一下都少算 6 點攻擊力。
//   修法：pv 跟 play 同一套，長驅也加。
// 不開瀏覽器、不叫引擎：vm 載真的 07bhg＋07sg2。用法：node source/run-tests.js test-sg2-pv-cq-1218.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"../..");
const C=require(path.join(ROOT,"xiangqi-lab/site/core.js"));
const rd=p=>fs.readFileSync(path.join(ROOT,p),"utf8").replace(/\r\n/g,"\n");
const SRC=rd("xiangqi-db/m/07sg2-siege2.js");
const FIX='if(sd(p)==="r"){if(up(p)==="R"&&hasT(td,"q_cq")&&straight(f,t)>=3)ax[f]=(ax[f]||0)+6;';
function load(src){const ctx={console,Math,JSON};vm.createContext(ctx);vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js")+"\n"+src+"\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;",ctx);return ctx}
const SQ={R:{ck:"x_swordboy",L:40},N:{ck:"x_miaogirl",L:40},B:{ck:"x_spiritgirl",L:40},A:{ck:"x_shi",L:40},K:{ck:"x_shuai",L:40},C:{ck:"x_martialgirl",L:40},P:{ck:"x_bing",L:40}};
/* 黑將 e9（4）、黑車 a6（27）、紅俥 a0（81）、紅帥 d0（84）；俥直走 6 格打黑車。黑車體力加大、防禦歸零，打得動、打不死，扣多少看得出加攻 */
function game(X,tal){const fen="4k4/9/9/r8/9/9/9/9/9/R2K5";const P={start:fen,startTurn:"r",board:C.parseFen(fen),turn:"r",moves:[],human:"r",pos:[]};P.pos=[C.fen(P.board,"r")];
  P.td=X.SG2G.boot({mode:X.SG2G.MODE,lv:38,diff:2,sq:SQ,tal},P,C);P.td.waves=[];const S=P.td.s;S.h[27]=S.x[27]=999;S.d[27]=0;return P}
/* 先看預覽，再真的打一下，回兩邊的數 */
function both(X,f,t,tal,qi2){const P=game(X,tal),td=P.td;if(qi2)td.buf.qi2={until:td.rnd};const c=X.SG2G.pv(P,f,t),h0=td.s.h[t];const r=X.SG2G.play(P,f,t,C);
  return{pv:{ok:c.ok,dmg:c.dmg,kill:c.kill},real:{ok:r.m.dmg>0,dmg:h0-td.s.h[t],kill:!!r.m.cap},A:c.A,base:X.SG2.atkAt(game(X,tal).td.s,f)}}
const CQ={x_swordboy:["q_cq"]};

test("點亮長驅、俥直走 6 格去打：預覽扣的跟實際扣的一樣，攻擊力多 6",()=>{
  const o=both(load(SRC),81,27,CQ);
  assert.deepEqual(o.pv,o.real,"預覽跟實際要一樣："+JSON.stringify(o));
  assert.equal(o.A-o.base,6,"長驅 +6："+JSON.stringify(o));});

test("長驅加直路衝鋒同時開：預覽跟實際一樣（+6 再 +10）",()=>{
  const o=both(load(SRC),81,27,CQ,1);
  assert.deepEqual(o.pv,o.real,JSON.stringify(o));assert.equal(o.A-o.base,16);});

test("對照：俥只走 2 格（a0→a2）不加長驅；沒點長驅也不加",()=>{
  const X=load(SRC);
  const P=game(X,CQ),S=P.td.s;X.SG2.clear(S,27);X.SG2.put(S,63,"r",1,1);S.h[63]=S.x[63]=999;S.d[63]=0;P.board=S.b.slice();
  const c=X.SG2G.pv(P,81,63);assert.equal(c.A,X.SG2.atkAt(S,81),"走 2 格不加");
  const o=both(X,81,27,{});assert.deepEqual(o.pv,o.real);assert.equal(o.A,o.base,"沒點長驅不加");});

test("改壞驗證：pv 換回修正前（只加直路衝鋒），點亮長驅後預覽比實際少扣",()=>{
  assert.equal(SRC.split(FIX).length-1,1,"改後的寫法在原始碼裡剛好一處");
  const bad=SRC.replace(FIX,'if(sd(p)==="r"){');assert.notEqual(bad,SRC,"改壞要真的改到");
  const o=both(load(bad),81,27,CQ);console.log("改壞後（PA082 原寫法）："+JSON.stringify(o));
  assert.equal(o.A-o.base,0,"改壞後預覽沒加長驅");assert.ok(o.pv.dmg<o.real.dmg,"改壞後預覽少扣");
  assert.throws(()=>assert.deepEqual(o.pv,o.real),"修正後的檢查在改壞版要失敗");});
