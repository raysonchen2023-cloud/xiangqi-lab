// W515 難度重配（12/22，玩家反應卡在業2）：業2、業3 也是擬人選步；業4 以上的參數寫死，誰改了都會紅。
// 強度差要靠引擎對下量（tools/level-ladder.js，不進 CI）；這裡用「規則算出來的假引擎」驗行為：業1→業2→業3 犯錯逐級變少、但都還會犯，而且幾乎不會平白送車。
// 用法：node --test xiangqi-lab/tools/test-w515-levels-1222.js
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("fs"),path=require("path");
const LOCAL=fs.readFileSync(path.join(__dirname,"../src/local.js"),"utf8").replace(/\r\n/g,"\n"),C=require("../site/core.js");
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,"找不到 "+a);return s.slice(i,j+b.length)};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const load=src=>({HP:new Function("C",cut(src,"/* HUMANPICK:BEGIN */","/* HUMANPICK:END */")+"\nreturn HUMANPICK(C);")(C),RLV:new Function("return "+src.match(/const RLV=(\[[\s\S]*?\]);/)[1])()});

/* 業4 以上：業4 只放寬失誤幅度（90→110）；業5 起跟重配前一字不差（業6～專2-1 的棋風照這個強度校準） */
const HIGH=[{depth:6,multipv:4,margin:110},{depth:7,multipv:4,margin:70},{depth:8,multipv:3,margin:50},{depth:9,multipv:3,margin:35},{depth:10,multipv:3,margin:25},{depth:12,multipv:2,margin:15},{movetime:300},{movetime:500},{movetime:1200},{movetime:3000}];
function chkHigh(src){const{RLV}=load(src);assert.equal(RLV.length,17);assert.deepEqual(RLV.slice(7),HIGH)}

/* 假引擎：跟 test-human-ai.js 同一個算法 */
const HANG="3k5/9/9/9/2n6/9/9/9/9/R3K4",MISS="3k5/9/9/9/2n6/R8/6P1P/9/9/4K4",GREED="3k5/9/1n7/9/p8/9/9/9/9/R3K4";
function freq(HP,fen,lv,N,extra){const b=C.parseFen(fen),L=C.legal(b,"r").map(([f,t],i)=>{const a=C.make(b,f,t),cap=b[t]?HP.val(b[t],t):0;return{mv:C.iccs(f,t),v:Math.round((cap-HP.maxOf(HP.threats(a,"r")))*130)+(i*7)%40,mate:null,pv:[C.iccs(f,t)]}});
  if(extra)extra(L);L.sort((x,y)=>y.v-x.v);const r={best:L[0].mv,lines:L},o={};for(let i=1;i<=N;i++){const m=HP.pick(r,lv,b,"r",rng(i*7919)).mv;o[m]=(o[m]||0)+1/N}return o}
const sum=(o,k)=>k.reduce((a,x)=>a+(o[x]||0),0);
function chkLow(src){const{HP,RLV}=load(src),K=[4,5,6].map(i=>RLV[i]),stay=C.legal(C.parseFen(MISS),"r").map(([f,t])=>C.iccs(f,t)).filter(u=>u.slice(0,2)!=="a4");
  const miss=K.map(l=>sum(freq(HP,MISS,l,6000),stay)),greed=K.map(l=>freq(HP,GREED,l,6000).a0a5||0),hang=K.map(l=>sum(freq(HP,HANG,l,3000),["a0a4","a0a6"]));
  const mate=K.map(l=>freq(HP,HANG,l,3000,L=>{const x=L.find(q=>q.mv==="a0a1");x.v=29999;x.mate=1}).a0a1||0),s=JSON.stringify({miss,greed,hang,mate});
  for(let i=1;i<3;i++){assert.ok(miss[i]<miss[i-1]*.92,"漏看要逐級變少 "+s);assert.ok(greed[i]<greed[i-1]*.92,"貪吃要逐級變少 "+s);assert.ok(mate[i]>mate[i-1],"一步殺要逐級看得更清楚 "+s)}
  assert.ok(miss[2]>=.005,"業3 也還會漏看（不能又變成不犯人的錯） "+s);for(const h of hang)assert.ok(h<=.002,"不會平白送車 "+s);return s}

test("業4 以上的深度、候選數、失誤幅度寫死；業5 起跟重配前一樣",()=>chkHigh(LOCAL));
test("業1→業2→業3：漏看、貪吃逐級變少但還會犯，一步殺逐級看得更清楚，不會平白送車",t=>t.diagnostic(chkLow(LOCAL)));
test("改壞驗證：每一種都套得上、都抓得到",()=>{
  const B=[["業4 失誤幅度","margin:110","margin:900",chkHigh],["業5 深度","{depth:7,","{depth:1,",chkHigh],["專1-1 時間","{movetime:300}","{movetime:900}",chkHigh],
    ["業2 抄業1",/\{name:"業2",mpv:22[^}]*\}/,LOCAL.match(/\{name:"業1",[^}]*\}/)[0],chkLow],["業3 不再漏看",/(name:"業3",mpv:20,old:)[.\d]+/,"$11",chkLow],["業3 抄業2",/\{name:"業3",mpv:20[^}]*\}/,LOCAL.match(/\{name:"業2",[^}]*\}/)[0],chkLow]];
  for(const[n,a,b,f]of B){const x=LOCAL.replace(a,b);assert.notEqual(x,LOCAL,n+"：沒套上");assert.throws(()=>f(x),{code:"ERR_ASSERTION"},n+"：沒抓到")}});
