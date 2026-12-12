// 12/13 玩法盤查（第 2 輪 G4-online，P1）：線上對戰對方提和，我按「拒絕」，以前變成「雙方同意和棋」，兩邊都記一筆和局。
//   原因：09b-preload.js 的「拒絕」送 /pvp/draw 帶 side＝提和方；src/local.js 的 netPvp 不看 side、只看自己座位，就當成同意。
//   這裡用假 MQTT（net-harness.js，不連任何伺服器）開兩支手機，/pvp/draw 用 src/local.js 的 netPvp 原文、提和視窗用 09b-preload.js 原文（都不另外寫一份），
//   測：拒絕 → 沒結果、提和撤掉、雙方沒戰績；同意 → 雙方同意和棋；提和方自己再按一次提和 → 撤掉。
"use strict";
const H=require("./net-harness.js");const {test,assert,fs,path,vm,world,startGame,MV,LAB}=H;
const local=fs.readFileSync(path.join(LAB,"src/local.js"),"utf8"),ui=fs.readFileSync(path.join(LAB,"..","xiangqi-db","m","09b-preload.js"),"utf8").split("\r\n").join("\n");
const i0=local.indexOf("async function netPvp(p,b){"),i1=local.indexOf("\n    return netState()}",i0);
if(i0<0||i1<0)throw new Error("src/local.js 找不到 netPvp");
const NETPVP=local.slice(i0,i1+"\n    return netState()}".length);
const MODAL=(ui.match(/modal\(`<div class="em">🤝<\/div><h2>\$\{PLAYER\[st\.draw\]\}提議和棋.*?\]\)\}/)||[])[0];
if(!MODAL)throw new Error("09b-preload.js 找不到提和視窗那一行");
function wire(P){ // 這支手機的 api("/pvp/…")＝local.js 的 netPvp
  vm.runInContext("(function(){const C=XQCore,{legal,stateRebuild,stateApply,judgeState,opp}=XQCore,PLAYER={r:'紅方',b:'黑方'};const netBuild=()=>{const g=XQNet.game();if(!g)return null;const S={moves:g.moves.map(([f,t])=>({f,t})),rc:g.rc||null};stateRebuild(S);return{S,g}};const netState=()=>{const g=XQNet.game();return{draw:g.draw,result:g.result,moves:g.moves,red:g.red.name,black:g.black.name}};"+NETPVP+";window.__api=netPvp})();",P.ctx);
  return (u,b)=>P.ctx.__api(u,b||{})}
function buttons(P,api,seat){ // 照 09b 的畫面：收到對方提和時跳出的視窗，回傳兩顆鈕
  const g=P.net.game(),st={draw:g.draw,result:g.result,moves:g.moves,red:g.red.name,black:g.black.name};let got=null;
  const f=new Function("st","seat","PLAYER","esc","nm","opp","post","modal","const o=opp(st.draw);"+MODAL.replace(/\}$/,""));
  f(st,seat,{r:"紅方",b:"黑方"},s=>s,s=>s==="r"?st.red:st.black,s=>s==="r"?"b":"r",(u,b)=>api(u,{...(b||{}),seat}),(html,btns)=>{got=btns});return got}
async function opened(){const {S,B}=world();const {red,black}=await startGame(S,B,{tc:10});const apiR=wire(red),apiB=wire(black);
  await apiR("/pvp/move",{f:MV("h2e2")[0],t:MV("h2e2")[1]});await S.run(1200);await apiB("/pvp/move",{f:MV("h9g7")[0],t:MV("h9g7")[1]});await S.run(1200);
  await apiR("/pvp/draw",{side:"r"});await S.run(1200);assert.equal(black.net.game().draw,"r","黑方應該看到紅方提和");
  return {S,red,black,apiR,apiB}}
const res=P=>P.net.game().result;
test("對方提和，按「拒絕」：不成和局、提和撤掉、雙方沒有戰績",async()=>{const {S,red,black,apiB}=await opened();
  const btns=buttons(black,apiB,"b");assert.deepEqual(btns.map(b=>b[0]),["同意和棋","拒絕"]);
  await btns.find(b=>b[0]==="拒絕")[1]();await S.run(1500);
  assert.equal(res(black),null);assert.equal(res(red),null);
  assert.equal(black.net.game().draw,null);assert.equal(red.net.game().draw,null);
  assert.equal(red.hist().length,0);assert.equal(black.hist().length,0)});
test("對方提和，按「同意和棋」：雙方同意和棋，兩邊都記和",async()=>{const {S,red,black,apiB}=await opened();
  await buttons(black,apiB,"b").find(b=>b[0]==="同意和棋")[1]();await S.run(1500);
  assert.equal(res(black).why,"雙方同意和棋");assert.equal(res(red).why,"雙方同意和棋");
  assert.deepEqual(red.hist().map(h=>h.res),["d"]);assert.deepEqual(black.hist().map(h=>h.res),["d"])});
test("提和方自己再按一次提和：撤掉，不成和局",async()=>{const {S,red,black,apiR}=await opened();
  await apiR("/pvp/draw",{side:"r"});await S.run(1500);
  assert.equal(res(red),null);assert.equal(res(black),null);assert.equal(black.net.game().draw,null)});
