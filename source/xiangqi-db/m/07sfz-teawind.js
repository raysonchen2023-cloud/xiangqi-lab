/* ================= 🌬 茶館聽風・借勢帖（W170，12/2；前綴 tw）=================
   工單：11/26 開發者用選單從 Gemini 跨系統文案十選十「茶館聽風・借勢帖」：每日茶單壓軸題取材自今日順風門派；解開得 24 小時借勢帖，挑戰該派掌門／踢館時給一次開局提示。
   開發者 12/2 選單選「開局提示一次（建議）」：對那一派掌門或踢館時，第一次用提示（圈出一步建議著，跟對局的提示棋同一套）不扣提示棋；用了就沒，24 小時內沒用就失效。不加修為。
   ① 今日聽風：十州棋館的順風（07z9b jhWind）每 4 小時、照天氣換一組；這裡要「一天一派、各裝置一樣」，所以照那一天正午、晴天的那一組順風派
      （jhWindPick("sun", 當天本地正午)，不看各裝置停靠的朝代、地區天氣），再用日期雜湊挑一派。日子照茶單的 cjDay（早上 4 點換日）。
   ② 壓軸題＝今日茶單的一壺（07c-canju list 第三格 pot）。茶單頁一壺那一格、解完卡上標「今日聽風：○○門」。
      W170②（12/03，開發者 12/2 選單拆出的第二支）：一壺改從那一派的殺法標籤挑——07c cjToday 挑一壺時先問 twPotPool，候選題只留帶那一派殺法（題目 th）的；
      殺法照十州漕運 JH_CANAL 各州的 th（起馬＝臥槽馬、掛角馬、馬殺；飛相＝雙車錯、車殺；中炮＝重炮、炮殺、悶宮；仙人指路＝小兵擒王），
      順炮、列炮沒有自己的一州，照中炮那一組（都是炮的開局）；其他派沒有殺法、或候選題一題都不剩，就照原本的挑法。當天已排好的茶單不重排。
   ③ 發帖：今天的一壺不看答案解開（茶單存檔 list 的 pot：st＝done、res.a＝0；跳過＝skip、看答案＝res.a＝1 都不發），發一張那一派的借勢帖。
      開始時間＝解開那一刻（cj.solved[題號].at），24 小時內有效；同一天只發一張（用掉了也不再發）。新的一張會蓋掉前一天還沒用完的那張。
   ④ 用帖：對局頁（#/journey/play）這一盤是那一派掌門盤（jPending.id＝inn:zm_<派>），或踢館那一派（zmCur.kick 的 b；踢館開的也是 b 派掌門盤）時，
      第一次用提示不扣提示棋，帖子就消掉。包 07-legend.js 的 hintInfo／useHint 一層（照 07sfz-secret2.js 張三丰包 undoFreeLeft／undoFreeUse 的做法）：
      hintInfo＝庫存多算 1 顆（寶物袋的提示棋才按得下去）；useHint＝不動 hintUse／hintBonus，改成消掉借勢帖。兩支用同一個判斷 twCtx()，不會一邊算一邊不算。
      開局吐司說明「借勢帖：這一盤第一次提示不用提示棋」，用到時吐司「借勢帖：這一次提示不用提示棋」。
   ⑤ 看得到：茶單頁多一張小卡（今日聽風哪一派、手上有沒有帖、還剩多久、去十州棋館）；十州棋館那一派的山門小卡多一行。
   存檔：store "twTie"＝{d 發帖那天（cjDay）, s 派, t 開始時間, u 用掉的時間（0＝還沒用）, g 用在哪一盤}；跟旅程走（這一檔自己補進 05b 的 JOURNEY_KEYS／JK，不改 05b-save.js）。
   不改：07c-canju.js（W170② 只在 cjToday 挑一壺那裡加 twPotPool 掛鉤）以外的地方、07z9b-jianghu.js、07z9-school.js、07-legend.js、01-board.js、07g-battle.js、05b-save.js、data/。
   包一層、只包一次（.tw 記號）：CanjuDaily、addXP（茶單解題 cj:<題號> 那一次之後檢查要不要發帖）、hintInfo、useHint、jhKickHTML／jhKickBind。
   include 在 m.html 07sfz-secret2.js 後面（W90 的 07sfz-bounty.js 合進來以後，排在它後面）。 */
const twEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const twL=(zh,en)=>twEn()?en:zh;
const twEsc=s=>typeof esc==="function"?esc(s):String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
/* 這一檔的存檔鍵跟著存檔格走（05b-save.js 的 JOURNEY_KEYS 與讀檔白名單 JK；不改 05b-save.js） */
try{if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes("m_twTie")){JOURNEY_KEYS.push("m_twTie");if(typeof JK!=="undefined"&&JK.add)JK.add("m_twTie")}}catch(e){}

const TW_MS=864e5;   /* 借勢帖 24 小時內有效 */
const twDay=t=>typeof cjDay==="function"?cjDay(t):new Date(t==null?Date.now():t).toISOString().slice(0,10);
const twHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0};
/* 那一天正午（本地時間組出來，jhWindDay、getHours 讀回來一定是那一天、12 點，跟手機時區無關）、晴天的那一組順風派 */
function twWindIds(day){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day||""));if(!m||typeof jhWindPick!=="function")return[];
  try{const L=jhWindPick("sun",new Date(+m[1],+m[2]-1,+m[3],12));return Array.isArray(L)?L:[]}catch(e){return[]}}
/* W170②：那一派的殺法標籤；一壺的候選題只留帶這些標籤的（沒有標籤、一題都不剩就回 null，07c 照原樣挑） */
const TW_TH_AS={same_cannon:"central",opposite_cannon:"central"};
function twTh(sid){try{const L=typeof JH_CANAL!=="undefined"&&Array.isArray(JH_CANAL)?JH_CANAL:[],c=L.find(x=>x&&x.sid===(TW_TH_AS[sid]||sid));return c&&Array.isArray(c.th)?c.th.slice():[]}catch(e){return[]}}
function twPotPool(pool,day){const th=twTh(twSid(day));if(!th.length||!Array.isArray(pool))return null;const L=pool.filter(x=>x&&Array.isArray(x.th)&&x.th.some(t=>th.includes(t)));return L.length?L:null}
/* 今日聽風：那幾派裡照日期雜湊挑一派（同一天各裝置一樣） */
function twSid(day){const L=twWindIds(day);return L.length?L[twHash("tw:"+day)%L.length]:""}
const twSchNm=sid=>{try{const S=typeof jhSch==="function"?jhSch(sid):null;return S&&S.nm||sid}catch(e){return sid}};
/* 讀帖：格式不對的一律當沒有 */
function twGet(){let o=null;try{o=store.get("twTie",null)}catch(e){}if(!o||typeof o!=="object"||typeof o.s!=="string"||!o.s||o.s.length>40)return null;
  return{d:typeof o.d==="string"?o.d.slice(0,10):"",s:o.s,t:Math.max(0,+o.t||0),u:Math.max(0,+o.u||0),g:typeof o.g==="string"?o.g.slice(0,60):""}}
const twSet=T=>{try{store.set("twTie",T)}catch(e){}};
/* 有效＝還沒用、從開始算不到 24 小時（剛好 24 小時就失效） */
function twValid(T,now){if(!T||!T.s||T.u||!(T.t>0))return false;now=now==null?Date.now():now;const a=now-T.t;return a>=0&&a<TW_MS}
const twLeft=(T,now)=>twValid(T,now)?TW_MS-((now==null?Date.now():now)-T.t):0;
function twLeftTxt(ms){const m=Math.max(1,Math.ceil(ms/6e4)),h=Math.floor(m/60),r=m%60;return h?twL(`${h} 小時 ${r} 分`,`${h}h ${r}m`):twL(`${r} 分`,`${r}m`)}
/* 今天的一壺：茶單存檔（store "cj"）裡今天的那一格；照原始存檔讀，不呼叫 cjState（它會順手結算連續天數、寫回存檔） */
function twPot(cj,day){if(!cj||cj.day!==day||!Array.isArray(cj.list))return null;return cj.list.find(x=>x&&x.slot==="pot")||null}
/* 發帖：今天的一壺不看答案解開、今天還沒發過，才發一張；回傳新發的那張，沒發回 null */
function twGrant(now){now=now==null?Date.now():now;const day=twDay(now);let cj=null;try{cj=store.get("cj",null)}catch(e){}
  const x=twPot(cj,day);if(!x||x.st!=="done"||!x.res||x.res.a)return null;
  const O=twGet();if(O&&O.d===day)return null;   /* 同一天只發一張（用掉了也不再發） */
  const sid=twSid(day);if(!sid)return null;
  const at=+(((cj.solved||{})[x.id]||{}).at)||0,t=at>0&&at<=now&&twDay(at)===day?at:now;
  const T={d:day,s:sid,t,u:0,g:""};twSet(T);return T}
/* 這一盤是哪一派的掌門盤（P＝jPending、C＝zmCur）：掌門盤＝jPending.id 是 inn:zm_<派>；踢館開的也是 b 派掌門盤（zmCur.kick 的 b＝掌門那一派） */
function twGameSid(P,C){if(!P||!P.game||!/^inn:zm_/.test(String(P.id||"")))return"";let m=null;try{m=typeof OSC!=="undefined"?OSC.mst(P.id):null}catch(e){}if(!m||!m.sid)return"";
  if(C&&C.kick&&C.id===m.id){let k=null;try{k=typeof jhKickOf==="function"?jhKickOf(C.kick):null}catch(e){}return k&&k.b===m.sid?k.b:""}
  return C&&C.id&&C.id!==m.id?"":m.sid}
/* 現在用提示能不能拿借勢帖抵：在對局頁、這一盤是帖子那一派的掌門盤或踢館、帖子還有效 */
function twCtx(now){let h="";try{h=String(location.hash||"")}catch(e){}if(!/^#\/journey\/play/.test(h))return null;
  const T=twGet();if(!twValid(T,now))return null;let P=null,C=null;try{P=store.get("jPending",null);C=store.get("zmCur",null)}catch(e){return null}
  return twGameSid(P,C)===T.s?{T,game:String(P.game).slice(0,60)}:null}
/* 用掉 */
function twUse(X,now){if(!X||!X.T)return false;const T=twGet();if(!twValid(T,now)||T.s!==X.T.s)return false;T.u=now==null?Date.now():now;T.g=X.game||"";twSet(T);return true}

/* ---------- 包 07-legend.js 的 hintInfo／useHint（不改 07-legend.js） ---------- */
let TW_H0=null;
try{if(typeof hintInfo==="function"&&!hintInfo.tw){const h0=hintInfo;TW_H0=h0;hintInfo=function(){const H=h0.apply(this,arguments);try{if(H&&twCtx())return Object.assign({},H,{bonus:(+H.bonus||0)+1,tw:1})}catch(e){}return H};hintInfo.tw=1}}catch(e){}
try{if(typeof useHint==="function"&&!useHint.tw){const u0=useHint;useHint=function(){let X=null;try{X=twCtx()}catch(e){X=null}
    if(X&&TW_H0&&twUse(X)){const H=TW_H0();try{toast(twL(`📜 借勢帖：這一次提示不用提示棋（${twSchNm(X.T.s)}）`,`📜 Borrowed Wind: this hint costs no hint stone (${twSchNm(X.T.s)})`))}catch(e){}return H}
    return u0.apply(this,arguments)};useHint.tw=1}}catch(e){}
/* 開局吐司：走進對局頁，這一盤能用借勢帖就說一次（同一盤只說一次；掌門自己的開場白 0.5 秒先說） */
const TW_SAID=new Set();
function twStartNote(){let X=null;try{X=twCtx()}catch(e){}if(!X||TW_SAID.has(X.game))return"";TW_SAID.add(X.game);
  const s=twL(`📜 借勢帖（${twSchNm(X.T.s)}）：這一盤第一次提示不用提示棋（🎒 寶物 → 💡 提示棋）`,`📜 Borrowed Wind (${twSchNm(X.T.s)}): your first hint this game costs no hint stone (🎒 Items → 💡 Hint)`);try{toast(s)}catch(e){}return s}
try{if(typeof addEventListener==="function")addEventListener("hashchange",()=>{try{if(/^#\/journey\/play/.test(String(location.hash||"")))setTimeout(()=>{try{twStartNote()}catch(e){}},3200)}catch(e){}})}catch(e){}

/* ---------- 解完的那一刻：茶單解題給修為（addXP 的鍵 cj:<題號>）之後同一輪就寫好茶單存檔，下一拍檢查要不要發帖 ---------- */
function twNoteText(T){return twL(`🌬 今日聽風：${twSchNm(T.s)}・得到一張借勢帖（24 小時內有效）：挑戰${twSchNm(T.s)}掌門或去那裡踢館，第一次提示不用提示棋。`,`🌬 Today's wind: ${twSchNm(T.s)} · you got a Borrowed Wind pass (24 hours): your first hint against the ${twSchNm(T.s)} master or at its gate challenge is free.`)}
function twCardNote(T){if(typeof document==="undefined"||!document)return;const c=document.querySelector(".cj-card");if(!c||c.querySelector(".tw-note"))return;twCss();
  const p=document.createElement("p");p.className="tw-note";p.setAttribute("role","status");p.textContent=twNoteText(T);const row=c.querySelector(".cj-row");if(row)c.insertBefore(p,row);else c.append(p)}
function twAfterSolve(){const T=twGrant();if(!T)return null;try{toast(twL(`🌬 今日聽風・${twSchNm(T.s)}：借勢帖到手！`,`🌬 Today's wind · ${twSchNm(T.s)}: Borrowed Wind pass received!`))}catch(e){}
  for(const ms of[900,2600])try{setTimeout(()=>{try{twCardNote(T)}catch(e){}try{if(typeof document!=="undefined"&&document&&document.querySelector(".cj-wrap"))twDeco(document)}catch(e){}},ms)}catch(e){}return T}
try{if(typeof addXP==="function"&&!addXP.tw){const x0=addXP;addXP=function(n,why,key){const r=x0.apply(this,arguments);try{if(/^cj:/.test(String(key||"")))setTimeout(()=>{try{twAfterSolve()}catch(e){}},0)}catch(e){}return r};addXP.tw=1}}catch(e){}

/* ---------- 茶單頁：一壺那一格標「今日聽風」、多一張借勢帖小卡 ---------- */
function twCardHTML(now){const day=twDay(now),sid=twSid(day),T=twGet(),ok=twValid(T,now);if(!sid&&!ok)return"";
  let body;
  if(ok)body=`<b>${twEsc(twL(`📜 借勢帖・${twSchNm(T.s)}`,`📜 Borrowed Wind · ${twSchNm(T.s)}`))}</b><span class="tw-left">${twEsc(twL(`還剩 ${twLeftTxt(twLeft(T,now))}`,`${twLeftTxt(twLeft(T,now))} left`))}</span>
    <p>${twEsc(twL(`挑戰${twSchNm(T.s)}掌門，或去${twSchNm(T.s)}山門踢館時，第一次提示不用提示棋。用了就沒，到時間沒用就失效。`,`Against the ${twSchNm(T.s)} master, or at its gate challenge, your first hint costs no hint stone. One use; it expires when time runs out.`))}</p>
    <button class="btn ghost" id="twGo" aria-label="${twEsc(twL(`去十州棋館找${twSchNm(T.s)}`,`Go to the ${twSchNm(T.s)} in the Ten Prefectures`))}">${twEsc(twL("🗺 去十州棋館","🗺 Ten Prefectures"))}</button>`;
  else if(T&&T.d===day&&T.u)body=`<b>${twEsc(twL(`🌬 今日聽風：${twSchNm(sid)}`,`🌬 Today's wind: ${twSchNm(sid)}`))}</b><p>${twEsc(twL("今天的借勢帖用過了。明天解開一壺，再拿一張。","You've used today's pass. Solve tomorrow's pot for another."))}</p>`;
  else if(T&&T.d===day)body=`<b>${twEsc(twL(`🌬 今日聽風：${twSchNm(sid)}`,`🌬 Today's wind: ${twSchNm(sid)}`))}</b><p>${twEsc(twL("今天的借勢帖過期了。明天解開一壺，再拿一張。","Today's pass has expired. Solve tomorrow's pot for another."))}</p>`;
  else body=`<b>${twEsc(twL(`🌬 今日聽風：${twSchNm(sid)}`,`🌬 Today's wind: ${twSchNm(sid)}`))}</b><p>${twEsc(twL(`不看答案解開今天的一壺，得一張${twSchNm(sid)}的借勢帖（24 小時內有效）。`,`Solve today's pot without the answer to get a ${twSchNm(sid)} Borrowed Wind pass (24 hours).`))}</p>`;
  return`<div class="card tw-card">${body}</div>`}
function twDeco(v,now){if(!v||!v.querySelector)return;const wrap=v.querySelector(".cj-wrap");if(!wrap)return;twCss();try{twGrant(now)}catch(e){}
  const day=twDay(now),sid=twSid(day);let cj=null;try{cj=store.get("cj",null)}catch(e){}const x=twPot(cj,day);
  if(x&&sid)for(const b of wrap.querySelectorAll(".cj-tea[data-id]")){if(b.dataset.id!==x.id||b.querySelector(".tw-tag"))continue;const tx=b.querySelector(".tx");if(!tx)continue;
    const s=document.createElement("small");s.className="tw-tag";s.textContent=twL(`🌬 今日聽風：${twSchNm(sid)}`,`🌬 Today's wind: ${twSchNm(sid)}`);tx.append(s);
    b.setAttribute("aria-label",(b.getAttribute("aria-label")||b.textContent||"").trim()+twL(`，今日聽風：${twSchNm(sid)}`,`, today's wind: ${twSchNm(sid)}`))}
  const old=wrap.querySelector(".tw-card");if(old)old.remove();const h=twCardHTML(now);if(!h)return;
  const first=wrap.querySelector(".card"),box=document.createElement("div");box.innerHTML=h;const el=box.firstElementChild;if(!el)return;
  if(first&&first.parentNode===wrap)first.after(el);else wrap.prepend(el);
  const g=el.querySelector("#twGo");if(g)g.onclick=()=>{try{vibrate(5)}catch(e){}if(typeof jhGo==="function")jhGo("#/jianghu");else location.hash="#/jianghu"}}
try{if(typeof CanjuDaily==="function"&&!CanjuDaily.tw){const c0=CanjuDaily;CanjuDaily=function(v){const r=c0.apply(this,arguments);
    try{if(typeof cjData==="function")cjData().then(()=>setTimeout(()=>{try{if(v&&v.isConnected)twDeco(v)}catch(e){}},60)).catch(()=>{})}catch(e){}return r};CanjuDaily.tw=1}}catch(e){}

/* ---------- 十州棋館山門小卡（07z9b jhSheet 用 typeof 叫 jhKickHTML）：帖子那一派多一行 ---------- */
function twGateHTML(sid,now){const T=twGet();if(!twValid(T,now)||T.s!==sid)return"";
  return`<p class="tw-gate">${twEsc(twL(`📜 你有一張借勢帖（還剩 ${twLeftTxt(twLeft(T,now))}）：挑戰掌門或踢館時，第一次提示不用提示棋。`,`📜 You hold a Borrowed Wind pass (${twLeftTxt(twLeft(T,now))} left): your first hint against the master or in a gate challenge is free.`))}</p>`}
try{if(typeof jhKickHTML==="function"&&!jhKickHTML.tw){const k0=jhKickHTML;jhKickHTML=function(sid){let a="";try{a=twGateHTML(sid);if(a)twCss()}catch(e){a=""}return a+k0.apply(this,arguments)};jhKickHTML.tw=1}}catch(e){}

function twCss(){if(typeof document==="undefined"||!document||document.getElementById("twCss"))return;const s=document.createElement("style");s.id="twCss";s.textContent=`
.tw-card{border:1.5px solid #c9a96b;background:#fbf3e3;color:#2b2118}
.tw-card b{font-weight:900;color:#7a1712}
.tw-card p{margin:6px 0 0;line-height:1.7;font-size:13.5px;color:#5c4a32}
.tw-card .tw-left{margin-left:8px;font-size:12.5px;font-weight:700;color:#2E6B57}
.tw-card .btn{margin-top:8px;width:100%}
.cj-tea .tx small.tw-tag{color:#7a1712;font-weight:700;white-space:normal}
.tw-note{color:#7a1712;font-weight:700;line-height:1.7}
.tw-gate{margin:8px 0 0;padding:6px 10px;border-radius:10px;background:#fbf3e3;border:1px solid #c9a96b;color:#7a1712;font-weight:700;font-size:13.5px;line-height:1.7}`;document.head.append(s)}
