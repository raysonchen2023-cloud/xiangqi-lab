/* ================= 🌙 古戰場夜戰版（W169，12/03；前綴 gnt）=================
   工單：Gemini 對局臨場感文案「夜戰迷霧關卡」（開發者 11/26 選中）：只照亮己方控制範圍與九宮，暗處的敵子只看到黑影；規則不變，引擎全知、玩家看不全，難度另外調。
   開發者 12/2 14:4x 選單：古戰場 4 場夜戰（沈兒峪、七里井、雍丘草人借箭、長社）各有「夜戰版」，可開關、原玩法照舊；電腦降 2 級；贏了另記夜戰標記；只做平面棋盤。
   做法（不改 07g-battle.js，全部包一層、只包一次）：
   ① 開關：battleHold（守城）、battleOdds（讓子說明頁）畫完後，這 4 場在頁面最上面加一張「🌙 夜戰版」卡；store "btNight"＝{戰役 id: 1}。
   ② 電腦降 2 級：battleHoldCfg 的 ai、battleOddsCfg 的 lv 各減 2（最低 1）。說明頁、開局、重下一盤都讀這兩支，所以一致。
   ③ 迷霧：Board() 的 draw 包一層。正在打夜戰版時（讓子＝對局頁 #/journey/play 而且 jPending 是這一場；守城＝停在這一場的 #/battle/<朝代>/<第幾張>），
      照己方（紅）棋子的位置、己方所有合法走法的落點、己方九宮算出「看得到的格子」；看不到的敵子從畫面上拿掉（只影響畫，對局用的盤面不動），在原位畫一顆黑影。
      讀螢幕的格子層跟著畫面走，所以也不會念出藏起來的敵子。上一手、將軍的標記落在看不到的格子時一起拿掉，免得洩漏位置。
   ④ 只做平面棋盤：讓子那一盤包 07bhtl 的 bhtlFlat（08b 用它決定強制平面），夜戰版回 true；守城本來就是平面。
   ⑤ 夜戰標記：守城包 battleMark、讓子包 battleOddsEnd，夜戰版打贏記 store "btNightSeal"＝{戰役 id: 時間}；開關卡上顯示「🌙 夜戰已攻下」。原本的戰役印照舊。
   ⑥ 不從文字露出暗處的棋（12/04 #487 預驗 iMac Claude 1 抓到）：著法紀錄（05 renderStrip，01 的評等泡泡也吃同一份）裡電腦那一方的著法改寫成「暗處一步」，
      黑方應對的開局大字（01 openingCue 第 2、4 步，例如「卒底炮」）不秀；紅方自己的著法和紅方開局照舊。
   兩個存檔鍵跟旅程走（自己補進 05b 的 JOURNEY_KEYS／JK，不改 05b-save.js）。 */
const GNT_IDS=new Set(["sanguo_11","sui_24","tang_4","ming_11"]);   /* 長社、七里井、雍丘草人借箭、沈兒峪 */
const gntEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const gntL=(zh,en)=>gntEn()?en:zh;
try{if(typeof JOURNEY_KEYS!=="undefined")for(const k of["m_btNight","m_btNightSeal"])if(!JOURNEY_KEYS.includes(k)){JOURNEY_KEYS.push(k);if(typeof JK!=="undefined"&&JK.add)JK.add(k)}}catch(e){}
const gntObj=k=>{let o=null;try{o=store.get(k,null)}catch(e){}return o&&typeof o==="object"&&!Array.isArray(o)?o:{}};
const gntIs=c=>!!(c&&GNT_IDS.has(c.id));
const gntOn=c=>gntIs(c)&&!!gntObj("btNight")[c.id];
function gntSet(c,on){if(!gntIs(c))return;const o=gntObj("btNight");if(on)o[c.id]=1;else delete o[c.id];try{store.set("btNight",o)}catch(e){}}
function gntSeal(c){if(!gntIs(c))return;const o=gntObj("btNightSeal");if(!o[c.id]){o[c.id]=Date.now();try{store.set("btNightSeal",o)}catch(e){}}}
let GNT_CUR=null;   /* 守城：{k,i,href} 停在哪一場 */
/* 現在是不是正在打某一場夜戰版：回那張戰役卡，不是就回 null */
function gntActive(){try{const h=location.hash;
  if(h==="#/journey/play"){const P=store.get("jPending",null),id=P&&P.id;if(typeof id!=="string"||!/^bt:/.test(id)||typeof battleJ!=="function")return null;const J=battleJ(id),c=typeof battleCard==="function"?battleCard(J.k,J.i):null;return gntOn(c)?c:null}
  if(GNT_CUR&&h===GNT_CUR.href&&typeof battleCard==="function"){const c=battleCard(GNT_CUR.k,GNT_CUR.i);return gntOn(c)?c:null}}catch(e){}return null}
/* 看得到的格子：己方棋子、己方合法走法的落點、己方九宮 */
function gntLit(C,b,me){const L=new Set();for(let s=0;s<90;s++)if(b[s]&&C.sideOf(b[s])===me)L.add(s);
  try{for(const[,t]of C.legal(b,me))L.add(t)}catch(e){}
  const rows=me==="r"?[7,8,9]:[0,1,2];for(const r of rows)for(const c of[3,4,5])L.add(r*9+c);return L}
function gntHidden(C,b,me){const L=gntLit(C,b,me),H=[];for(let s=0;s<90;s++)if(b[s]&&C.sideOf(b[s])!==me&&!L.has(s))H.push(s);return H}
/* 黑影：跟 01-board 同一套座標（X0＝Y0＝40、每格 60，翻轉時左右上下對調） */
function gntShade(svg,H,flip){if(!svg)return;const old=svg.querySelector&&svg.querySelector(".gnt-sh");if(old)old.remove();if(!H.length)return;
  const NS="http://www.w3.org/2000/svg",g=document.createElementNS(NS,"g");g.setAttribute("class","gnt-sh");g.setAttribute("aria-hidden","true");g.setAttribute("pointer-events","none");
  for(const s of H){const c=flip?8-s%9:s%9,r=flip?9-(s/9|0):(s/9|0),e=document.createElementNS(NS,"circle");
    e.setAttribute("cx",String(40+c*60));e.setAttribute("cy",String(40+r*60));e.setAttribute("r","25");e.setAttribute("fill","#0b0d14");e.setAttribute("fill-opacity","0.88");e.setAttribute("stroke","#3a3f55");e.setAttribute("stroke-width","2");g.append(e)}
  svg.append(g)}
/* ③ Board().draw 包一層 */
if(typeof Board==="function"&&!Board.gnt){const B0=Board;
  Board=function(a,b){const bd=B0(a,b);if(!bd||typeof bd.draw!=="function")return bd;const d0=bd.draw;
    bd.draw=function(board,o){const c=gntActive(),C=typeof XQCore!=="undefined"?XQCore:(typeof window!=="undefined"&&window.XQCore);
      if(!c||!C||!Array.isArray(board)||board.length!==90){try{gntShade(bd.svg,[],false)}catch(e){}return d0.call(this,board,o)}
      const H=gntHidden(C,board,"r"),hs=new Set(H),nb=board.slice();for(const s of H)nb[s]=null;
      let o2=o||{};if(o2.last&&(hs.has(o2.last.t)||hs.has(o2.last.f)))o2=Object.assign({},o2,{last:null});
      const r=d0.call(this,nb,o2);try{gntShade(bd.svg,H,!!o2.flip)}catch(e){}return r};
    return bd};
  Board.gnt=1}
/* ② 電腦降 2 級 */
if(typeof battleHoldCfg==="function"&&!battleHoldCfg.gnt){const f=battleHoldCfg;battleHoldCfg=function(B,c){const r=f(B,c);return r&&gntOn(c)?Object.assign({},r,{ai:Math.max(1,(+r.ai||1)-2)}):r};battleHoldCfg.gnt=1}
if(typeof battleOddsCfg==="function"&&!battleOddsCfg.gnt){const f=battleOddsCfg;battleOddsCfg=function(B,c){const r=f(B,c);return r&&gntOn(c)?Object.assign({},r,{lv:Math.max(1,(+r.lv||1)-2)}):r};battleOddsCfg.gnt=1}
/* ④ 讓子那一盤強制平面棋盤 */
if(typeof bhtlFlat==="function"&&!bhtlFlat.gnt){const f=bhtlFlat;bhtlFlat=function(st){if(f(st))return true;try{const id=st&&st.journey;if(typeof id==="string"&&/^bt:/.test(id)&&typeof battleJ==="function"){const J=battleJ(id);return gntOn(typeof battleCard==="function"?battleCard(J.k,J.i):null)}}catch(e){}return false};bhtlFlat.gnt=1}
/* ⑤ 夜戰標記 */
if(typeof battleMark==="function"&&!battleMark.gnt){const f=battleMark;battleMark=function(k,i,id,o){const r=f(k,i,id,o);try{if(r&&GNT_CUR&&GNT_CUR.k===k&&GNT_CUR.i===i&&location.hash===GNT_CUR.href){const c=battleCard(k,i);if(gntOn(c))gntSeal(c)}}catch(e){}return r};battleMark.gnt=1}
if(typeof battleOddsEnd==="function"&&!battleOddsEnd.gnt){const f=battleOddsEnd;battleOddsEnd=function(st,P){const r=f(st,P);try{const win=st&&st.result&&st.result.w===st.human,J=battleJ(P&&P.id),c=battleCard(J.k,J.i);if(win&&gntOn(c))gntSeal(c)}catch(e){}return r};battleOddsEnd.gnt=1}
/* ① 開關卡 */
function gntCard(c){const on=gntOn(c),done=!!gntObj("btNightSeal")[c.id],e=document.createElement("div");e.className="card gnt-card";
  e.style.cssText="background:#141826;color:#e8e2cf;border:1px solid #3a3f55;margin:10px 12px 0;line-height:1.7";
  e.innerHTML=`<b>${gntL("🌙 夜戰版","🌙 Night battle")}</b>${done?`　<span style="color:#e8b75a">${gntL("🌙 夜戰已攻下","🌙 Won at night")}</span>`:""}<br>`+
    `<span style="font-size:13px;opacity:.85">${gntL("只看得到己方棋子走得到的地方和九宮，暗處的敵子只剩黑影；電腦降 2 級、只用平面棋盤。贏了另記夜戰標記，原本的戰役印照舊。","You only see squares your pieces can reach and your palace; enemy pieces in the dark are shadows. The computer is 2 levels weaker; flat board only.")}</span><br>`+
    `<button type="button" class="btn ${on?"":"ghost"} gnt-tg" aria-pressed="${on}" style="margin-top:6px;min-height:44px">${on?gntL("🌙 夜戰版：開","🌙 Night: on"):gntL("☀ 夜戰版：關","☀ Night: off")}</button>`;
  e.querySelector(".gnt-tg").onclick=()=>{try{vibrate(5)}catch(x){}gntSet(c,!gntOn(c));try{toast(gntOn(c)?gntL("🌙 夜戰版打開了：暗處的敵子只剩黑影","🌙 Night battle on"):gntL("☀ 夜戰版關了：照原本的玩法","☀ Night battle off"))}catch(x){}if(typeof route==="function")route()};
  return e}
if(typeof battleHold==="function"&&!battleHold.gnt){const f=battleHold;battleHold=function(v,k,i,c,B){GNT_CUR=gntIs(c)?{k,i,href:location.hash}:null;const r=f(v,k,i,c,B);try{if(gntIs(c)&&v&&!v.querySelector(".gnt-card"))v.prepend(gntCard(c))}catch(e){}return r};battleHold.gnt=1}
if(typeof battleOdds==="function"&&!battleOdds.gnt){const f=battleOdds;battleOdds=function(v,k,i,c,B){const r=f(v,k,i,c,B);try{if(gntIs(c)&&v&&!v.querySelector(".gnt-card"))v.prepend(gntCard(c))}catch(e){}return r};battleOdds.gnt=1}
/* ⑥ 文字不露出暗處的棋：電腦那一方的著法換成「暗處一步」，黑方應對的開局名不秀 */
const gntMask=m=>m&&typeof m==="object"&&m.by!=="r"?Object.assign({},m,{cn:gntL("暗處一步","A move in the dark")}):m;
if(typeof renderStrip==="function"&&!renderStrip.gnt){const f=renderStrip;renderStrip=function(box,moves,curIdx,onPick){if(Array.isArray(moves)&&gntActive())moves=moves.map((m,i)=>gntMask(m&&m.by?m:Object.assign({},m,{by:i%2?"b":"r"})));return f.call(this,box,moves,curIdx,onPick)};renderStrip.gnt=1}
if(typeof openingCue==="function"&&!openingCue.gnt){const f=openingCue;openingCue=function(moves){const r=f(moves);return r&&Array.isArray(moves)&&moves.length>=2&&gntActive()?null:r};openingCue.gnt=1}
