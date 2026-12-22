// 相鄰兩級對下，量等級分差（W515 難度重配用，12/22）。規則、引擎、選步程式都是 App 自己那一份；開局同、先後手各半、亂數固定種子。
// 用法：node xiangqi-lab/tools/level-ladder.js 3:4,4:5 300 5   （級數從 0 起：0 新手、4 業1、5 業2；每組幾盤；幾個行程）
//   SITE＝放 core.js、local.js、engine/ 的資料夾（預設：倉庫根目錄的 core.js、engine/，加上原始碼 src/local.js）；CAND＝試新配方 '{"名字":{"lv":{…},"prof":{…}}}'，就能寫 名字:5
//   只支援固定深度的級數（專1-1 以上每步固定時間，不適合這樣量）。引擎互打的差距會比真人感受到的大，只拿來看平不平順。
"use strict";const fs=require("fs"),path=require("path"),cp=require("child_process");
const ROOT=process.env.SITE||path.join(__dirname,"..","..",".."),C=require(path.join(ROOT,"core.js")),LOCAL=fs.readFileSync(process.env.SITE?path.join(ROOT,"local.js"):path.join(__dirname,"..","src","local.js"),"utf8");
const cut=(a,b)=>{const i=LOCAL.indexOf(a),j=LOCAL.indexOf(b,i+1);if(i<0||j<i)throw Error(a);return LOCAL.slice(i,j+b.length)};
let HPS=cut("/* HUMANPICK:BEGIN */","/* HUMANPICK:END */");
const X=JSON.parse(process.env.CAND||"{}");  // 候選：名稱→{lv,prof}
const names=Object.keys(X);if(names.length){const k=/(const PROF=\[[\s\S]*?\})\];/;if(!k.test(HPS))throw Error("PROF 尾巴");HPS=HPS.replace(k,(_,a)=>a+names.map(n=>X[n].prof?","+JSON.stringify(X[n].prof):',null').join("")+'];')}
const HP=new Function("C",HPS+"\nreturn HUMANPICK(C);")(C);
const RLV=new Function("return "+LOCAL.match(/const RLV=(\[[\s\S]*?\]);/)[1])();
const NP=HP.PROF.length-names.length;
const lvOf=id=>/^\d+$/.test(id)?RLV[+id]:{...X[id].lv,...(X[id].prof?{hm:NP+names.indexOf(id)}:{})};
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
async function eng(){const E=path.join(ROOT,"engine"),PM=require(path.join(E,"pikafish.js")),N=fs.readFileSync(path.join(E,"pikafish.nnue"));let ws=[];
  const mod=await PM({arguments:[],locateFile:f=>path.join(E,f),mainScriptUrlOrBlob:path.join(E,"pikafish.js"),print:l=>{for(const w of ws.slice())w(l)},printErr:()=>{},preRun:[m=>m.FS.writeFile("/pikafish.nnue",N)]});
  const send=c=>mod.ccall("uci_command",null,["string"],[c]),ask=(c,p,e)=>new Promise(r=>{const w=l=>{e&&e(l);if(p(l)){ws=ws.filter(x=>x!==w);r(l)}};ws.push(w);send(c)});
  await ask("uci",l=>l==="uciok");send("setoption name Threads value 1");send("setoption name Hash value 16");await ask("isready",l=>l==="readyok");
  return{fresh:async()=>{send("ucinewgame");await ask("isready",l=>l==="readyok")},go:async(mv,d,m)=>{send("setoption name MultiPV value "+m);send("position fen "+C.fen(C.parseFen(C.START),"r").split(" ")[0]+" w - - 0 1"+(mv.length?" moves "+mv.join(" "):""));const I=new Map();
    const b=await ask("go depth "+d,l=>l.startsWith("bestmove"),l=>{if(!l.startsWith("info ")||!l.includes(" pv "))return;const k=l.match(/ multipv (\d+)/),s=l.match(/ score (cp|mate) (-?\d+)/),p=l.match(/ pv (\S+)/);if(!s||!p)return;const v=+s[2];I.set(k?+k[1]:1,{mv:p[1],v:s[1]==="cp"?v:v>0?30000-v:-30000-v,mate:s[1]==="mate"?v:null})});
    return{best:b.split(" ")[1],lines:[...I.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1])}}}}
async function game(E,ids,R){const S={moves:[],pos:[],board:C.parseFen(C.START),turn:"r"};if(C.stateRebuild)C.stateRebuild(S);const uc=[];await E.fresh();
  while(uc.length<240){const lv=lvOf(ids[S.turn]),hp=HP.on(lv),r=await E.go(uc,lv.depth,hp?HP.mpvOf(lv):lv.multipv||1);
    let mv;if(hp)mv=HP.pick(r,lv,S.board,S.turn,R).mv;else{const o=Math.random;Math.random=R;mv=C.pickMove(r,lv);Math.random=o}
    const f=C.parseSq(mv.slice(0,2)),t=C.parseSq(mv.slice(2,4));if(!C.legal(S.board,S.turn).some(([a,b])=>a===f&&b===t))throw Error("不合法 "+mv);
    C.stateApply(S,f,t);uc.push(mv);const j=C.judgeState(S);if(j)return{w:j.w,n:uc.length,why:j.why}}
  return{w:null,n:uc.length,why:"240 手上限"}}
if(process.argv[2]==="w"){(async()=>{const E=await eng();process.on("message",async m=>{if(!m)process.exit(0);try{process.send({...m,...await game(E,{r:m.r,b:m.b},rng(m.seed))})}catch(e){process.send({...m,err:String(e.message||e)})}});process.send({ready:1})})()}
else{const [,,pairs,N,W]=process.argv,J=[];pairs.split(",").forEach((p,pi)=>{const[a,b]=p.split(":");for(let i=0;i<+N;i++)J.push({p,a,b,r:i%2?b:a,b_:0,seed:7919*(pi+1)+i,b:i%2?a:b,A:a})});
  const T={};let live=+W,t0=Date.now();const sum=()=>{for(const[p,x]of Object.entries(T)){const n=x.w+x.d+x.l,s=(x.w+x.d/2)/n,se=Math.sqrt(Math.max(1e-9,(x.w+x.d/4)/n-s*s)/n),el=q=>Math.round(400*Math.log10(Math.min(.995,Math.max(.005,q))/(1-Math.min(.995,Math.max(.005,q)))));console.log(`${p}\t${n}盤\t低方 勝${x.w} 和${x.d} 負${x.l}\t得分率${(100*s).toFixed(1)}%\t高方強 ${-el(s)} Elo（95% ${-el(s+1.96*se)}～${-el(s-1.96*se)}）\t平均${(x.n/n).toFixed(0)}手 錯${x.e}`)}console.log(((Date.now()-t0)/1000|0)+"秒")};
  for(let i=0;i<+W;i++){const c=cp.fork(__filename,["w"],{env:process.env});c.on("message",m=>{if(m.p){const x=T[m.p]||(T[m.p]={w:0,d:0,l:0,n:0,e:0});if(m.err){x.e++;if(x.e<3)console.error(m.err)}else{x.n+=m.n;const lo=m.r===m.A?"r":"b";x[m.w==null||!"rb".includes(m.w)?"d":m.w===lo?"w":"l"]++}}const j=J.shift();if(j)c.send(j);else{c.kill();if(!--live)sum()}})}}
