// 象棋千秋 — 首頁頂欄重新排版（開發者 12/22「找chatgpt重新規劃上方排版 太亂了！」，三案選「方案 A 時辰與旅程」）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
/* 只管首頁。左邊：星晷、遊戲名、一行時辰與旅程；右邊三格等寬：地圖、角色、選單（畫風、帳號收在選單裡）。高 64（安全區另計），別的頁照舊。
   沿用原本的元素，點了做什麼都不變，只用 #topbar.hm-a 重排：
     星晷＝07w8 .clk-box（小字 .clk-sm 藏起來，改用本檔的一行字 #hmLine，同一套時辰、天數、節氣）；地圖＝07z6 .stm-btn；角色＝07-legend #meChip（760 以下只看得到頭像和 Lv）；
     選單＝本檔 #hmMenu，打開的是 07z #hmArtCol（畫風鈕 #hmArt＋帳號鈕 #acctChip）那一欄。
   放不放得下一律實量，不寫死字數：一行字從最長的寫法往下試（帆船＋朝代＋天數＋節氣 → 天數＋節氣 → 節氣 → 只剩時辰），標題從大字往下縮、最小 13px。
   關掉 HMA_ON 就回到 07z 原本的排法 */
const HMA_ON=true;
const HMA_FAN='<svg class="hma-fan" viewBox="0 0 36 36" aria-hidden="true" focusable="false"><path d="M1 14Q18-4 35 14L23 26Q18 21 13 26Z" fill="#e9c98d" stroke="#ffdfa0"/><path d="M5 12L18 30L31 12M12 8L18 30L24 8M18 7V30" stroke="#985e34" fill="none"/><path d="M1 14L18 30L35 14" fill="none" stroke="#fcd490" stroke-width="1.6"/><circle cx="18" cy="29" r="2.8" fill="#b13d1e" stroke="#ffcd72"/></svg>';
function hmaCss(){if(document.getElementById("hmaCss"))return;const s=document.createElement("style");s.id="hmaCss";const T="html body #topbar.hm-a.hm-a.hm-a.hm-a";s.textContent=`
${T}{position:relative;z-index:40;display:grid;grid-template:33px 27px/62px minmax(0,1fr) repeat(3,auto);align-items:center;gap:0;min-height:0;padding-top:calc(var(--safeT,0px) + 2px)!important;padding-bottom:2px;padding-left:max(var(--hmaP),env(safe-area-inset-left,0px));padding-right:max(var(--hmaP),env(safe-area-inset-right,0px));--hmaP:clamp(4px,1.6vw,20px);--hmaW:clamp(46px,13.2vw,68px)}
${T}.hm-nc{grid-template-columns:4px minmax(0,1fr) repeat(3,auto)}
html.gapfix body #topbar.hm-a.hm-a.hm-a.hm-a{padding-top:calc(var(--safeT,0px) + 30px)!important}
${T}>#back{display:none!important}
${T}>.clk-box{position:static;grid-area:1/1/3/2;max-width:none!important;align-self:center;align-items:center;overflow:visible}${T}>.clk-box .clk-sm{display:none}
${T}>#title{grid-area:1/2;align-self:end;min-width:0;max-height:none!important;padding:0!important;margin:0;line-height:1.3!important;white-space:nowrap!important;overflow:visible!important;display:block;text-overflow:clip;letter-spacing:.06em}html[lang^=en] body #topbar.hm-a.hm-a.hm-a.hm-a>#title{letter-spacing:0!important}
#hmLine{display:none}${T}>#hmLine{grid-area:2/2;align-self:start;display:block;min-width:0;height:27px;font:600 13px/20px var(--serif,serif);white-space:nowrap;text-align:left;color:inherit;opacity:.95;overflow:visible;padding:0}#hmLine b{font-weight:900;color:color-mix(in srgb,var(--barink,#f6e7cf) 45%,#ff7a4d)}
html[lang^=en] #hmLine{letter-spacing:-.01em}html[data-hct] #hmLine b{color:#8A1C00}
${T}>#topRight{grid-area:1/3/3/4;gap:0;align-self:center}
${T}>#topRight .ib,${T}>#meChip,${T}>#hmMenu{box-sizing:border-box;width:var(--hmaW);min-width:44px;height:58px;min-height:44px;margin:0;padding:0;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:linear-gradient(transparent,color-mix(in srgb,currentColor 38%,transparent),transparent) left center/1px 32px no-repeat;color:inherit;border:0;cursor:pointer}
${T}>#topRight .stm-btn::after,${T}>#hmMenu>span{font:600 12px/15px var(--serif,serif);white-space:nowrap}${T}>#topRight .stm-btn::after{content:"地圖"}html[lang^=en] body #topbar.hm-a.hm-a.hm-a.hm-a>#topRight .stm-btn::after{content:"Map"}
${T}>#topRight .ib .eic{width:32px;height:32px;padding:0;background:none;border-radius:0}${T}>#topRight .stm-btn b{font-size:26px;line-height:32px}
${T}>#meChip{grid-area:1/4/3/5}${T}>#meChip::before{display:none}${T}>#meChip img{width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:50% 0;box-shadow:0 0 0 1.5px #d9ae66;background:rgba(120,150,150,.28)}
@media (max-width:759px){${T}>#meChip small{display:none}${T}>#meChip::after{content:attr(data-lv);font:600 12px/15px var(--serif,serif);white-space:nowrap}}
${T}>#hmMenu{grid-area:1/5/3/6}.hma-fan{display:block;width:32px;height:32px}
@media (min-width:760px){${T}{--hmaW:76px}${T}>#meChip{width:auto;max-width:300px;flex-direction:row;gap:10px;padding:0 16px}${T}>#meChip img{width:44px;height:44px}${T}>#meChip small{font-size:13px;line-height:1.35;white-space:nowrap}${T}>#hmLine{font-size:14px}}
${T}>#offChip{grid-area:2/2;justify-self:end;align-self:start;position:relative;z-index:2;left:auto;top:auto;transform:none;margin:0 8px 0 0;height:20px;min-height:0!important;padding:0 6px!important;font-size:12px!important;line-height:18px;white-space:nowrap}${T}>#offChip::before{display:none!important}${T}>#offChip::after{content:"";position:absolute;left:0;top:-14px;width:100%;height:44px;transform:none}
${T}.hma-oi>#offChip{font-size:0!important}${T}.hma-oi>#offChip::before{display:inline!important;content:"📴";font-size:14px;line-height:18px}
${T}>#hmArtCol{display:none}
#hmaScr{position:fixed;inset:0;z-index:8000;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
${T}.hma-open{z-index:8001;pointer-events:none}${T}.hma-open>*{pointer-events:none!important}${T}.hma-open>#hmMenu,${T}.hma-open>#hmArtCol{pointer-events:auto!important}
${T}.hma-open>#hmArtCol{display:flex;flex-direction:row;gap:8px;position:absolute;z-index:60;top:calc(100% + 6px);right:max(8px,env(safe-area-inset-right,0px));margin:0;padding:10px;border:1px solid #dab174;border-radius:10px;background:linear-gradient(130deg,#37281e,#1a1411);color:#ffe6ad;box-shadow:0 8px 26px rgba(17,13,10,.55)}
${T}.hma-open>#hmArtCol>#hmArt,${T}.hma-open>#hmArtCol>#acctChip{display:inline-flex!important;align-items:center;justify-content:center;width:auto;min-width:118px;min-height:50px;margin:0;padding:0 14px;border:1px solid #9e7946;border-radius:7px;background:#473426;color:inherit;font:800 15px/1.2 var(--serif,serif);white-space:nowrap}
${T}.hma-open>#hmArtCol>#hmArt::before,${T}.hma-open>#hmArtCol>#acctChip::before{content:none!important}`;document.head.append(s)}
const hmaTb=()=>document.getElementById("topbar"),hmaEn=()=>typeof tmxEn==="function"&&tmxEn();
/* 一行字的幾種寫法，長的在前；[時辰, 後面那段] */
function hmaTexts(N){N=N||new Date();const EN=hmaEn(),T=EN&&typeof tmxT==="function"?tmxT:x=>x,h=T(CLK_ZHI[clkIdx(N)]+"時"),J=EN?" · ":"・",bn=typeof sw7Born==="function"?sw7Born():0,d=bn&&typeof sw7OnDay==="function"?sw7OnDay(bn,N):0,
    tm0=typeof sw7Term==="function"?sw7Term(N):"",tm=EN&&tm0?(CLK_TERM_PY[tm0]||T(tm0)):tm0,era=d?clkEraZh():"",cut=x=>T(x).replace(/^⛵\s*/,""),day=d?cut(`⛵ 第 ${d} 天`):cut("⛵ 還沒登船"),full="⛵ "+(d?cut(`⛵ ${era}第 ${d} 天`):day),L=[];
  if(tm)L.push([h,full+J+tm],[h,day+J+tm],[h,tm]);else L.push([h,full],[h,day]);L.push([h,""]);return L}
/* 挑第一個放得下的；wd＝量這段字多寬 */
function hmaPick(L,max,wd){for(const t of L)if(wd(t)<=max)return t;return L[L.length-1]}
function hmaLv(){const m=document.getElementById("meChip");if(!m)return;let l="";try{l="Lv "+xpInfo().L}catch(e){}if(m.dataset.lv!==l)m.dataset.lv=l}
function hmaFit(){const tb=hmaTb();if(!tb||!tb.classList.contains("hm-a"))return;try{
  tb.classList.toggle("hm-nc",!tb.classList.contains("clk-on"));hmaLv();
  const t=document.getElementById("title"),l=document.getElementById("hmLine");if(!t||!l)return;
  const W=t.getBoundingClientRect().width-10,big=innerWidth>=760?25:23;if(!(W>0))return;
  const rg=document.createRange(),w=e=>{rg.selectNodeContents(e);return rg.getBoundingClientRect().width};
  let s=big;for(;s>=13;s--){t.style.setProperty("font-size",s+"px","important");if(w(t)<=W)break}
  if(!tb.classList.contains("clk-on")){l.textContent="";return}
  const off=document.getElementById("offChip"),room=()=>W-(off&&off.parentNode===tb?off.getBoundingClientRect().width+8:0),put=x=>{const b=document.createElement("b");b.textContent=x[0];l.replaceChildren(b,document.createTextNode(x[1]?(hmaEn()?" · ":"・")+x[1]:""))};
  tb.classList.remove("hma-oi");const L=hmaTexts();if(off){put(L[L.length-1]);l.style.fontSize="";if(w(l)>room())tb.classList.add("hma-oi")}   /* 連只剩時辰都放不下（英文 320 離線）：離線牌只留圖示 */
  const R=room();put(hmaPick(L,R,x=>{put(x);l.style.fontSize="";let n=w(l);if(n>R){l.style.setProperty("font-size","12px","important");n=w(l)}return n}))}catch(e){}}
/* 12/22 W516：選單開著時底下墊一層看不見的 #hmaScr（在首頁所有東西上面、頂欄下面；頂欄其他鈕這時點不到），點外面那一下整個落在它身上，只收選單；返回鍵用 07z6 xqHomeNav 登記，先收選單 */
let HMA_UN=null;
function hmaShut(){const tb=hmaTb(),m=document.getElementById("hmMenu"),s=document.getElementById("hmaScr");if(tb)tb.classList.remove("hma-open");if(m)m.setAttribute("aria-expanded","false");if(s)s.remove();if(HMA_UN){const f=HMA_UN;HMA_UN=null;f()}}
function hmaOpened(tb){if(!document.getElementById("hmaScr")){const s=document.createElement("div");s.id="hmaScr";s.setAttribute("aria-hidden","true");s.onclick=hmaShut;tb.after(s)}
  if(!HMA_UN&&typeof xqHomeNav==="function")HMA_UN=xqHomeNav(()=>{HMA_UN=null;hmaShut()})}
/* 進首頁：掛上；離開首頁：全部拿掉，交還給原本的樣式 */
function hmaSync(){if(!HMA_ON||typeof document==="undefined")return;const tb=hmaTb();if(!tb)return;
  if(!hmArtHome()||!document.getElementById("hmArtCol")){if(!tb.classList.contains("hm-a"))return;hmaShut();tb.classList.remove("hm-a","hm-nc","hma-open","hma-oi");for(const k of["hmLine","hmMenu"]){const e=document.getElementById(k);if(e)e.remove()}
    const t=document.getElementById("title");if(t)t.style.removeProperty("font-size");try{if(typeof clkPlace==="function")clkPlace()}catch(e){}return}
  hmaCss();const col=document.getElementById("hmArtCol");col.classList.remove("hm-ic","hm-st","hm-up");const a=document.getElementById("hmArt");if(a)a.style.display="";
  {const t=document.getElementById("title");t.style.removeProperty("padding-bottom");t.style.removeProperty("max-height")}
  if(!document.getElementById("hmLine")){const l=document.createElement("span");l.id="hmLine";l.setAttribute("aria-hidden","true");l.onclick=()=>{if(typeof sw7AgeCard==="function")sw7AgeCard()};document.getElementById("title").after(l)}
  let m=document.getElementById("hmMenu");if(!m){m=document.createElement("button");m.type="button";m.id="hmMenu";m.setAttribute("aria-expanded","false");m.setAttribute("aria-controls","hmArtCol");
    m.innerHTML=HMA_FAN+"<span></span>";m.onclick=e=>{e.stopPropagation();try{vibrate(5)}catch(x){}const o=!tb.classList.contains("hma-open");tb.classList.toggle("hma-open",o);m.setAttribute("aria-expanded",String(o));if(o)hmaOpened(tb);else hmaShut()};col.before(m)}
  {const EN=hmaEn();m.lastChild.textContent=EN?"Menu":"選單";m.setAttribute("aria-label",EN?"Menu: art style, account and cloud save":"選單：首頁畫風、帳號與雲端存檔")}
  tb.classList.add("hm-a");hmaFit()}
if(HMA_ON&&typeof document!=="undefined"&&document.addEventListener){
  /* 選單裡的鈕：收選單、照常做那顆鈕的事；其他地方（鍵盤按到底下的鈕也算）：只收選單，這一下不往下傳 */
  document.addEventListener("click",e=>{const tb=hmaTb(),t=e.target;if(!tb||!tb.classList.contains("hma-open")||(t&&t.closest&&t.closest("#hmMenu")))return;if(!(t&&t.closest&&t.closest("#hmArtCol"))){e.stopPropagation();e.preventDefault()}hmaShut()},true);
  document.addEventListener("keydown",e=>{const tb=hmaTb();if(e.key==="Escape"&&tb&&tb.classList.contains("hma-open")){hmaShut();const m=document.getElementById("hmMenu");if(m)m.focus()}})}
/* 首頁有新排法時，07z 原本「量三種擺法」的 hmArtFit 不用再跑（別的頁本來就沒有 #hmArtCol） */
if(HMA_ON&&typeof hmArtFit==="function"){const f0=hmArtFit;hmArtFit=function(){if(typeof document!=="undefined"&&hmArtHome()&&document.getElementById("hmArtCol")){hmaSync();return}return f0.apply(this,arguments)}}
if(HMA_ON&&typeof hmArtTop==="function"){const f0=hmArtTop;hmArtTop=function(){const r=f0.apply(this,arguments);hmaSync();return r}}
if(HMA_ON&&typeof hmClkClear==="function"){const f0=hmClkClear;hmClkClear=function(){const tb=hmaTb();if(tb&&tb.classList&&tb.classList.contains("hm-a"))return;return f0.apply(this,arguments)}}
if(HMA_ON&&typeof clkFitH==="function"){const f0=clkFitH;clkFitH=function(){const r=f0.apply(this,arguments),tb=hmaTb();if(tb&&tb.classList&&tb.classList.contains("hm-a"))hmaFit();return r}}   /* 換分鐘、換語言、轉向：07w8 都會走到這裡 */
/* 換頁一開始就先還原，不讓別的頁閃到首頁的排法 */
if(HMA_ON&&typeof setTop==="function"){const f0=setTop;setTop=function(){const tb=hmaTb();if(tb&&tb.classList&&tb.classList.contains("hm-a")){hmaShut();if(!hmArtHome()){const c=document.getElementById("hmArtCol");if(c){const ac=document.getElementById("acctChip");if(ac&&ac.parentNode===c)c.before(ac);c.remove()}hmaSync()}}return f0.apply(this,arguments)}}
if(HMA_ON&&typeof meChip==="function"){const f0=meChip;meChip=function(){const r=f0.apply(this,arguments);try{hmaLv()}catch(e){}return r}}
if(HMA_ON&&typeof offChip==="function"){const f0=offChip;offChip=function(){const r=f0.apply(this,arguments);try{hmaFit()}catch(e){}return r}}
if(HMA_ON&&typeof document!=="undefined"&&document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{try{hmaFit()}catch(e){}});
