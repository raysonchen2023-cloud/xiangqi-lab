/* ================= 🐯 杜虎符合符（W215 第一支，12/2；前綴 hf）=================
   工單 W215：珍品綁戰役，第一件做杜虎符（data/relics/relics.json 的 qin_hufu，秦站珍品）。
   杜虎符分兩半：打下兩場秦代古戰場各得一半，兩半都有才合符、收進珍品冊。其餘 129 件不在這一支。
   ① 哪兩場（HF_HALF，給史學顧問核）：左半＝qin_3 長平之戰（秦國大規模調兵）、右半＝qin_9 邯鄲之戰・竊符救趙（「合符發兵」的故事）。
      兩場都是戰國晚期、秦國參戰；杜虎符一般認為是戰國時代秦國的兵符，說明文字只寫「戰國時代的秦國」，不寫確切年份。
      竊符救趙偷的是魏王收著的兵符，不是杜虎符本身，小卡裡寫清楚。
   ② 得半符：包 07g-battle.js 的 battleMarkId 一層（不改 07g）。battleMarkId 只在「算攻下」時才叫（解題不看答案、讓子對弈贏棋、守城撐過），
      所以照它的條件：攻下這兩場其中一場、而且還沒拿過那一半，就記 store "hfHalf"＝{L:時間,R:時間,m:合符時間}，吐司「得到杜虎符的左半（右半）」。
   ③ 合符：兩半都有→把 qin_hufu 加進 store "relics" 的 qin（已經有就不重複加），跳一張小卡（hfCardHTML）。不給額外修為。
   ④ 舊存檔已經有杜虎符：不收回；兩半直接視為已合（hfState），攻下那兩場也不跳吐司、不跳卡。
   ⑤ 景點掉寶：杜虎符只能合符拿到。07v-relicdrop.js 的 relicSightDrop 挑珍品時，第一個 await 就是 relicsData()（07-legend.js，回傳 RELICS_P）。
      包 relicSightDrop 一層：還沒收杜虎符的人，在呼叫的那一刻把 RELICS_P 暫時換成「秦朝拿掉 qin_hufu」的副本，原函式同步叫完 relicsData() 就換回來；
      所以 07v 的等級抽選、烽火台緣分表（RLD_LINK 找不到這件就跳過）、收齊判斷都看不到杜虎符。已經收的人照舊（不換）。不改 07v-relicdrop.js。
      副作用：還沒收杜虎符的人在景點撿到秦朝珍品時，開箱卡上的「秦的珍品 n／N」N 會少 1（N 是 07v 從同一份資料算的）。
   ⑥ 珍品冊：包 07-legend.js relicBook 一層，杜虎符那一格還沒合符時，格子下面多一行「左半 ✔／右半 ？・攻下○○之戰得另一半」，格子的旁白也寫上。
   ⑦ 補發（開發者 12/2 選單「照戰役印自動補發」）：更新前就打下長平、邯鄲的存檔，照 battleSealsId()（07g）裡已攻下的 qin_3／qin_9 補上半符（hfSync）；
      兩場都打過的直接合符、跳一次小卡（合了以後 relics 裡就有杜虎符，同一份存檔不會再跳）。已經有杜虎符的照舊算已合、不跳。
      不在載入時跑（那時存檔格、戰役資料可能還沒好），改在包住的函式被叫到時先跑一次：battleMarkId、relicBook、relicSightDrop、cjRelic、bdGift。補一半時不跳吐司（珍品冊那一行看得到）。
   ⑧ 其他給珍品的路也擋掉（開發者 12/2 選單「也擋掉，只能合符」）：07c-canju.js 的 cjRelic（一盞茶連續 7 天、古戰場一卷集滿）、07q-buddy.js 的 bdGift（驛站飛書回禮），
      第一個 await 也都是 relicsData()，用跟⑤同一個暫換 RELICS_P 的做法（hfNoHufuCall），還沒收杜虎符的人拿不到；已經收的不受影響。不改 07c、07q。
      07q-buddy.js 載入在這一檔後面，但 m.html 的程式是同一個 script，函式宣告會先提上來，這裡包得到；07q 裡叫 bdGift 都是照名字叫，叫到的是包過的。
      ⑤⑧ 的副作用一樣：開箱卡「n／N」的 N 在還沒收杜虎符時少 1（07v、07c cjRelic、07q bdGift 都從同一份資料算）。
   存檔：hfHalf 跟旅程走（自己補進 05b 的 JOURNEY_KEYS／JK，不改 05b-save.js）。
   英文：這一檔的字都用 hfL(中, 英) 直接給兩種。
   include 在 m.html 07v-relicdrop.js 後面（要在 07-legend relicBook／RELICS_P、07g battleMarkId、07u-women 的包裝、07v relicSightDrop 之後）。 */
const HF_ID="qin_hufu",HF_ERA="qin",HF_HALF={L:"qin_3",R:"qin_9"},HF_CARD_MS=3400;
const HF_NM={L:["長平之戰","the Battle of Changping"],R:["邯鄲之戰・竊符救趙","the Battle of Handan"]};
const hfEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const hfL=(zh,en)=>hfEn()?en:zh;
const hfEsc=s=>typeof esc==="function"?esc(s):String(s);
const hfNm=s=>hfL(HF_NM[s][0],HF_NM[s][1]);
const hfOther=s=>s==="L"?"R":"L";
/* 這一檔的存檔鍵跟著存檔格走（05b-save.js 的 JOURNEY_KEYS 與讀檔白名單 JK；不改 05b-save.js） */
try{if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes("m_hfHalf")){JOURNEY_KEYS.push("m_hfHalf");if(typeof JK!=="undefined"&&JK.add)JK.add("m_hfHalf")}}catch(e){}

/* 玩家收藏裡有沒有杜虎符（store "relics"＝{朝代:[珍品 id]}） */
function hfOwned(){try{const M=(typeof relicsMine==="function"?relicsMine():store.get("relics",{}))||{};return Array.isArray(M[HF_ERA])&&M[HF_ERA].includes(HF_ID)}catch(e){return false}}
function hfGet(){let o=null;try{o=store.get("hfHalf",null)}catch(e){}o=o&&typeof o==="object"?o:{};const r={};for(const k of["L","R","m"])if(+o[k]>0)r[k]=+o[k];return r}
const hfSet=H=>{try{store.set("hfHalf",H)}catch(e){}};
/* 現況：已經有杜虎符（不管是合符來的還是舊存檔）＝兩半都算有、已合 */
function hfState(){if(hfOwned())return{L:true,R:true,m:true};const H=hfGet();return{L:!!H.L,R:!!H.R,m:false}}
/* 攻下哪一場對應哪一半；別場、別朝回傳 "" */
const hfSide=(k,cid)=>k!==HF_ERA?"":cid===HF_HALF.L?"L":cid===HF_HALF.R?"R":"";

/* 補發：照戰役印補上已攻下那幾場的半符；兩半都有就合符（合過的存檔 hfOwned 為真，直接跳過） */
function hfSync(){if(hfOwned())return null;let A={};try{A=(typeof battleSealsId==="function"?battleSealsId():null)||{}}catch(e){}
  const E=A[HF_ERA]&&typeof A[HF_ERA]==="object"?A[HF_ERA]:{},H=hfGet();let ch=0;
  for(const s of["L","R"])if(!H[s]&&E[HF_HALF[s]]){H[s]=+E[HF_HALF[s]].at>0?+E[HF_HALF[s]].at:Date.now();ch=1}
  if(ch)hfSet(H);if(H.L&&H.R)return hfMerge();return ch?{back:1}:null}
/* battleMarkId 叫完以後：記半符、兩半都有就合符（另一半先照戰役印補） */
function hfOnMark(k,cid){const s=hfSide(k,cid);if(!s)return null;if(hfOwned())return null;const H=hfGet();if(H[s])return null;
  H[s]=Date.now();hfSet(H);
  const y=hfSync();if(y&&y.merged)return y;
  if(hfGet()[hfOther(s)])return hfMerge();
  try{toast(hfL(`🐯 得到杜虎符的${s==="L"?"左":"右"}半！再攻下${HF_NM[hfOther(s)][0]}，就能合符。`,`🐯 You got the ${s==="L"?"left":"right"} half of the Du Tiger Tally! Take ${HF_NM[hfOther(s)][1]} for the other half.`))}catch(e){}
  return{half:s}}
/* 合符：杜虎符加進 relics.qin（只加一次），記合符時間，跳小卡 */
function hfMerge(){let M={};try{M=(typeof relicsMine==="function"?relicsMine():store.get("relics",{}))||{}}catch(e){}
  const L=Array.isArray(M[HF_ERA])?M[HF_ERA]:[];if(!L.includes(HF_ID)){M[HF_ERA]=L.concat(HF_ID);try{store.set("relics",M)}catch(e){}}
  const H=hfGet();if(!H.m){H.m=Date.now();hfSet(H)}
  try{toast(hfL("🐯 杜虎符兩半對上了！","🐯 The two halves of the Du Tiger Tally match!"))}catch(e){}
  setTimeout(()=>{try{modal(hfCardHTML(),[[hfL("收下","Keep it"),null]])}catch(e){}},HF_CARD_MS);   /* 古戰場的歷史卡、集滿卡在 1.8～2.6 秒跳，合符卡排在後面 */
  return{merged:true}}
/* 合符小卡（文字合併前要給史學顧問看過） */
function hfCardHTML(){const img=typeof relicImg==="function"?relicImg(HF_ERA,HF_ID,"🐯"):"🐯";
  return`<div class="hf-card"><div style="width:150px;height:150px;margin:0 auto 6px;display:flex;align-items:center;justify-content:center;font-size:72px">${img}</div>
    <h2>${hfEsc(hfL("🐯 合符：杜虎符","🐯 The Tally Matches: Du Tiger Tally"))}</h2>
    <p>${hfEsc(hfL("長平之戰得到的左半、邯鄲之戰得到的右半，兩半一合，對上了！","The left half from the Battle of Changping and the right half from the Battle of Handan fit together!"))}</p>
    <p><b>${hfEsc(hfL("虎符分兩半，國君和將領各拿一半，對得上才能出兵。","A tiger tally was split in two: the ruler kept one half and the general the other. Troops could march only when the halves matched."))}</b></p>
    <p style="line-height:1.8">${hfEsc(hfL("杜虎符是戰國時代的秦國調兵用的兵符，做成老虎的樣子。身上的銘文有一句「燔隧之事，雖毋會符，行殹」，白話是：遇到點燃烽火的緊急軍情，就算沒有合符，也可以出兵。","The Du Tiger Tally was a military tally of the State of Qin in the Warring States period, shaped like a tiger. One line of its inscription says that in an emergency signaled by beacon fires, troops could march even without matching the tally."))}</p>
    <p class="muted" style="font-size:13.5px;line-height:1.7">${hfEsc(hfL("邯鄲之戰的「竊符救趙」：信陵君請如姬從魏王的臥室偷出兵符，拿去調動魏國大將的軍隊救趙。那是魏國的兵符，不是這件杜虎符；這裡借它講「合符才能發兵」的道理。","About “stealing the tally to save Zhao” at Handan: Lord Xinling had Lady Ru steal the tally from the King of Wei's bedchamber and used it to take over a Wei general's army to rescue Zhao. That was Wei's tally, not this Du Tiger Tally; the story is told here to show why matching tallies mattered."))}</p>
    <p class="muted" style="font-size:13px">${hfEsc(hfL("收進「我的角色 → 🏺 珍品」","Added to My Character → 🏺 Relics"))}</p></div>`}
/* 珍品冊那一格下面的一行：還沒合符才有 */
function hfBookNote(){const S=hfState();if(S.m)return"";const ok=s=>S[s]?"✔":"？";
  const tail=S.L||S.R?hfL(`攻下${HF_NM[S.L?"R":"L"][0]}得另一半`,`take ${HF_NM[S.L?"R":"L"][1]} for the other half`):hfL(`攻下${HF_NM.L[0]}、${HF_NM.R[0]}各得一半`,`take ${HF_NM.L[1]} and ${HF_NM.R[1]} for one half each`);
  return hfL(`🐯 杜虎符：左半 ${ok("L")}／右半 ${ok("R")}・${tail}`,`🐯 Du Tiger Tally: left half ${ok("L")} / right half ${ok("R")} · ${tail}`)}
/* 景點掉寶用的資料：秦朝拿掉杜虎符（不動原本那一份） */
function hfNoHufu(R){if(!R||typeof R!=="object"||!Array.isArray(R[HF_ERA]))return R;return Object.assign({},R,{[HF_ERA]:R[HF_ERA].filter(x=>!x||x.id!==HF_ID)})}

/* 叫原函式的那一刻（先補發），還沒收杜虎符就把 RELICS_P 暫換成拿掉杜虎符的副本；原函式同步叫完 relicsData() 就換回來 */
function hfNoHufuCall(f0,self,args){let P0=null,sw=false;try{hfSync()}catch(e){}
  try{if(typeof relicsData==="function"&&!hfOwned()){P0=relicsData();RELICS_P=Promise.resolve(P0).then(hfNoHufu);sw=true}}catch(e){}
  try{return f0.apply(self,args)}finally{if(sw)try{RELICS_P=P0}catch(e){}}}

/* ---------- 接線：都是包一層、只包一次 ---------- */
try{if(typeof battleMarkId==="function"&&!battleMarkId.hf){const bm0=battleMarkId;battleMarkId=function(k,cid){const r=bm0.apply(this,arguments);try{if(!hfOnMark(k,cid))hfSync()}catch(e){}return r};battleMarkId.hf=1}}catch(e){}
try{if(typeof relicSightDrop==="function"&&!relicSightDrop.hf){const sd0=relicSightDrop;relicSightDrop=function(){return hfNoHufuCall(sd0,this,arguments)};relicSightDrop.hf=1}}catch(e){}
try{if(typeof cjRelic==="function"&&!cjRelic.hf){const cr0=cjRelic;cjRelic=function(){return hfNoHufuCall(cr0,this,arguments)};cjRelic.hf=1}}catch(e){}
try{if(typeof bdGift==="function"&&!bdGift.hf){const bg0=bdGift;bdGift=function(){return hfNoHufuCall(bg0,this,arguments)};bdGift.hf=1}}catch(e){}
try{if(typeof relicBook==="function"&&!relicBook.hf){const rb0=relicBook;relicBook=async function(){try{hfSync()}catch(e){}const r=await rb0.apply(this,arguments);
    try{const t=hfBookNote(),btn=t&&document.querySelector(`#sheet [data-rl="${HF_ERA}|${HF_ID}"]`),g=btn&&btn.parentElement;
      if(btn&&g){btn.setAttribute("aria-label",t);const p=document.createElement("p");p.className="muted hf-note";p.style.cssText="font-size:12.5px;margin:4px 0 0";p.textContent=t;g.after(p)}}catch(e){}
    return r};relicBook.hf=1}}catch(e){}
