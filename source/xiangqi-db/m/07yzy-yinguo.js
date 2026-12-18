/* ================= 🎙 說書人因果錄（W179，12/03；前綴 yg）=================
   開發者 12/02 選單定的規格：掛在「今日推薦」告示上，由說書人用一句話把三件事串起來；每天從「已開放」的玩法裡挑 3 件；
   三件都完成，送修為 20（一天一次）；不出圖、不寫史實。
   跟 W214（07yzl-letter.js 驛站附殘局的信）分開：那一檔是永久收藏、不給修為、不做每日；這一檔只做每日三件事、給修為，不碰信、驛站、殘局頁外掛。
   掛法：包一層 07y5-todaymap.js 的 TodayPage，告示圖下面接一張「說書人因果錄」小卡（不改 07y5、不改 02-shell.js）。
   候選玩法（YG_TASKS）：只收「做完了今天就記在這支手機存檔裡、讀得到時間」的玩法，挑的時候不用連網；
     今日茶單（store "cj"，07c-canju.js）、每日同題（store "dqDaily"，07dq-daily.js）、棋力測驗（store "quizLog"）、猜著法（store "guessLog"）、石桌往事讀一回（store "legRead"）。
     跟電腦下一盤要問伺服器，不收；星槎、觀星臺、西市的玩法沒有「今天做完」的紀錄，也不收。
   已開放：那個玩法的模組有載到（函式在）、遠端開關沒關（xqFlag "yinguo-<代號>"）；石桌往事還要有下一回可讀。整個功能的遠端開關是 xqFlag "yinguo"。
     開放的不到 3 件就不出因果錄（小卡不畫、不給修為）。
   同一天固定：第一次畫小卡時照「今天的日期＋玩法代號」算雜湊排序挑 3 件，記在 store "ygChain"＝{d 日期, p [三個代號], g 領修為的時間（0＝還沒）}，
     同一天之後一律讀存檔，不重挑（中途開放了新玩法也不換）。日期照 07c-canju.js cjDay（凌晨 4 點換日，跟今日茶單、今日推薦同一個「今天」）。
   完成（挑最不會誤送的定義）：今日茶單＝今天那三題都過（第三題略過也算，照 cjCleared）；每日同題＝今天那題沒看答案解開、當天解的（補玩不算）；
     棋力測驗＝今天做完一整回（中途離開的 part 不算）；猜著法＝今天猜完一整盤、真的猜過至少一步；石桌往事＝今天第一次讀了某一回。
   給修為：三件都完成時，先記 g 再 addXP(20, …, "yg:"+日期)（xpKeys 也擋重複），一天一次。檢查時機：畫小卡時、換頁（hashchange）時；
     換頁時只檢查今天已經挑好的那一串（玩家看過小卡才算數），不會沒看過就自己挑、自己送。
   英文：照 07yzl 用 ygL(中, 英)，切英文時畫面直接是英文。存檔 ygChain 跟旅程走（自己補進 05b 的 JOURNEY_KEYS／JK）。
   include 在 m.html 07yzl-letter.js 後面（07y5、07c、07dq、03 都在前面）。 */
const YG_ON=true,YG_XP=20,YG_KEY="ygChain",YG_N=3;
const ygEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const ygL=(zh,en)=>ygEn()?en:zh;
const ygEsc=s=>typeof esc==="function"?esc(s):String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const ygPad=n=>String(n).padStart(2,"0");
function ygDay(t){if(typeof cjDay==="function")return cjDay(t);const d=new Date((t==null?Date.now():t)-4*36e5);return d.getFullYear()+"-"+ygPad(d.getMonth()+1)+"-"+ygPad(d.getDate())}
const ygIsToday=t=>!!t&&+t>0&&ygDay(+t)===ygDay();
/* 12/18 玩法盤查 PA041：每日同題臺灣午夜換題，因果錄凌晨 4 點才換日。凌晨 0～4 點解開的新題，4 點後照「今天（臺灣日曆）解了今天那題」算；
   凌晨 0～4 點因果錄還是昨天，昨天那題昨天解的也照算（不會一過午夜就取消打勾）。看答案、補玩照舊不算 */
const ygTwDay=t=>new Date(+t+8*36e5).toISOString().slice(0,10);
const ygDqOk=r=>!!(r&&r.w&&!r.a&&!r.l&&+r.at>0);
function ygDqEdge(){const k=dqToday(),r=dqRec(k);if(ygDqOk(r)&&ygTwDay(r.at)===k)return true;
  const k0=ygDay();if(k0!==k){const r0=dqRec(k0);if(ygDqOk(r0)&&ygIsToday(r0.at))return true}return false}
const ygFlag=k=>typeof xqFlag!=="function"||xqFlag(k);
try{if(typeof JOURNEY_KEYS!=="undefined"){const key="m_"+YG_KEY;if(!JOURNEY_KEYS.includes(key)){JOURNEY_KEYS.push(key);if(typeof JK!=="undefined"&&JK.add)JK.add(key)}}}catch(e){}

/* ---------- 候選玩法：zh／en＝說書人那句話裡的動作；nm／nmEn＝清單上的名稱；open＝已開放；done＝今天做完了 ---------- */
const YG_TASKS=[
  {id:"tea",nm:"今日茶單",nmEn:"Today's tea puzzles",zh:"喝完今日茶單三題",en:"finish today's three tea puzzles",go:()=>"#/canju",
   open:()=>typeof cjState==="function"&&typeof cjCleared==="function",
   done:()=>{const S=cjState();return S.day===ygDay()&&Array.isArray(S.list)&&S.list.length===3&&!!cjCleared(S.list)}},
  {id:"dq",nm:"每日同題",nmEn:"Daily puzzle",zh:"解開今天的每日同題",en:"solve today's daily puzzle",go:()=>"#/daily",
   open:()=>typeof dqRec==="function"&&typeof dqToday==="function"&&(typeof DQ==="undefined"||!DQ.EPOCH||dqToday()>=DQ.EPOCH),
   done:()=>{if(ygDqEdge())return true;const r=dqRec(dqToday());return!!(r&&r.w&&!r.a&&!r.l&&ygIsToday(r.at))}},
  {id:"quiz",nm:"棋力測驗",nmEn:"Strength quiz",zh:"做完一回棋力測驗",en:"finish a round of the strength quiz",go:()=>"#/quiz",
   open:()=>typeof Quiz==="function",
   done:()=>(store.get("quizLog",[])||[]).some(e=>e&&!e.part&&Array.isArray(e.a)&&e.a.length>0&&ygIsToday(e.end||e.at))},   /* PA041：照做完的時間（03-home-quiz 做完時記 end；舊紀錄沒有就照開始時間） */
  {id:"guess",nm:"猜著法",nmEn:"Guess the move",zh:"猜完一盤大師著法",en:"finish a game of guess-the-move",go:()=>"#/guess",
   open:()=>typeof Guess==="function",
   done:()=>(store.get("guessLog",[])||[]).some(e=>e&&!e.part&&(e.tr|0)>0&&ygIsToday(e.end||e.at))},
  {id:"story",nm:"石桌往事",nmEn:"Stone Table Tales",zh:"讀一回石桌往事",en:"read a chapter of Stone Table Tales",go:()=>{try{const x=tdHpStory();if(x&&x.go)return x.go}catch(e){}return"#/shelf/1"},
   open:()=>{try{return typeof tdHpStory==="function"&&!!tdHpStory()}catch(e){return false}},
   done:()=>{const R=store.get("legRead",{})||{};return Object.values(R).some(E=>Object.values(E||{}).some(ygIsToday))}}];
const ygTask=id=>YG_TASKS.find(x=>x.id===id)||null;
/* 已開放的玩法代號（照 YG_TASKS 的順序） */
function ygOpenIds(){if(!YG_ON||!ygFlag("yinguo"))return[];return YG_TASKS.filter(x=>{try{return ygFlag("yinguo-"+x.id)&&!!x.open()}catch(e){return false}}).map(x=>x.id)}
/* 雜湊（FNV-1a 加打散）：同一個字串每次都一樣 */
function ygHash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0}
/* 挑今天的 3 件（純函式）：照「日期|代號」的雜湊排序取前 3；開放的不到 3 件回 null */
function ygPick(day,ids){const L=[...new Set(ids||[])];if(L.length<YG_N)return null;return L.map(id=>[ygHash(day+"|"+id),id]).sort((a,b)=>a[0]-b[0]||(a[1]<b[1]?-1:1)).slice(0,YG_N).map(x=>x[1])}
/* 今天的那一串：mk＝還沒挑就挑（畫小卡時才挑）；存檔壞了、代號不認得就重挑 */
function ygState(mk){if(!YG_ON||!ygFlag("yinguo"))return null;const d=ygDay();let S=null;try{S=store.get(YG_KEY,null)}catch(e){}
  if(S&&S.d===d&&Array.isArray(S.p)&&S.p.length===YG_N&&S.p.every(ygTask))return S;
  if(!mk)return null;const p=ygPick(d,ygOpenIds());if(!p)return null;S={d,p,g:0};try{store.set(YG_KEY,S)}catch(e){}return S}
const ygDone=id=>{const x=ygTask(id);try{return!!(x&&x.done())}catch(e){return false}};
/* 三件都完成就給修為（一天一次）。回傳 {xp} 或 null */
function ygCheck(mk){const S=ygState(mk);if(!S||S.g)return null;if(!S.p.every(ygDone))return null;
  S.g=Date.now();try{store.set(YG_KEY,S)}catch(e){}
  try{if(typeof addXP==="function")addXP(YG_XP,ygL("說書人因果錄","Storyteller's chain"),"yg:"+S.d)}catch(e){}
  try{if(typeof toast==="function")toast(ygL(`🎙 說書人：「三件都做到了，今天這回書說圓了！」修為 +${YG_XP}`,`🎙 Storyteller: "All three done, today's tale comes full circle!" +${YG_XP} cultivation`))}catch(e){}
  return{xp:YG_XP}}
/* 說書人那一句：三種說法照日期輪；只串起三件事，不寫史實 */
const YG_SAY=[
  ["話說今日，先{a}，因此{b}，最後{c}；三件連成一串，這回書才說得圓。","Today's tale: first {a}, then {b}, and at last {c}. Link all three and the story comes full circle."],
  ["說書人一拍醒木：要{c}，得先{b}；要{b}，得先{a}。今日因果，就從這裡起。","The storyteller raps the table: before you {c}, {b}; before you {b}, {a}. Today's chain starts here."],
  ["今日這段書，起頭是{a}，接著{b}，收尾是{c}。三件都做到，說書人送你修為 20。","Today's tale opens as you {a}, goes on as you {b}, and ends as you {c}. Do all three for 20 cultivation."]];
function ygLine(S){const t=YG_SAY[ygHash("say|"+S.d)%YG_SAY.length],en=ygEn(),w=S.p.map(id=>{const x=ygTask(id);return en?x.en:x.zh});
  return(en?t[1]:t[0]).replace("{a}",w[0]).replace(/\{b\}/g,w[1]).replace("{c}",w[2])}
function ygCss(){if(typeof document==="undefined"||document.getElementById("ygCss"))return;const s=document.createElement("style");s.id="ygCss";s.textContent=`
.yg-card{margin:10px 12px 12px;padding:12px 14px;border-radius:10px;background:var(--card,#f6efdf);color:var(--ink,#2a1f15);border:1px solid rgba(90,60,30,.35);box-shadow:0 1px 3px rgba(0,0,0,.18)}
.yg-card h3{margin:0 0 6px;font:900 16px/1.3 var(--serif,serif)}
.yg-card .yg-say{margin:0 0 8px;font:600 14px/1.6 var(--serif,serif)}
.yg-card ol{list-style:none;margin:0 0 6px;padding:0;display:flex;flex-direction:column;gap:6px}
.yg-card .yg-go{width:100%;min-height:40px;display:flex;align-items:center;gap:8px;text-align:left;padding:6px 10px;border-radius:8px;border:1px solid rgba(90,60,30,.3);background:rgba(255,255,255,.35);color:inherit;font:600 14px/1.3 var(--serif,serif);cursor:pointer}
.yg-card .yg-go.ok{opacity:.75}.yg-card .yg-go i{font-style:normal;flex:none;width:22px;text-align:center}
.yg-card small{display:block;opacity:.8;font-size:12.5px;line-height:1.5}`;document.head.append(s)}
function ygCardHTML(S){const all=S.p.every(ygDone),en=ygEn();
  const li=S.p.map((id,i)=>{const x=ygTask(id),ok=ygDone(id),nm=en?x.nmEn:x.nm;
    return`<li><button type="button" class="yg-go${ok?" ok":""}" data-yg="${ygEsc(id)}" aria-label="${ygEsc(nm+(ok?ygL("，完成了",", done"):ygL("，還沒做",", not done yet")))}"><i aria-hidden="true">${ok?"✔":String(i+1)}</i><span>${ygEsc(nm)}</span></button></li>`}).join("");
  const ft=S.g?ygL(`今天的修為 +${YG_XP} 已經領了，明天說書人再說一段新的。`,`Today's +${YG_XP} cultivation is claimed. A new tale tomorrow.`)
    :all?ygL(`三件都做到了，修為 +${YG_XP}。`,`All three done: +${YG_XP} cultivation.`)
    :ygL(`三件都完成，修為 +${YG_XP}（一天一次）。`,`Finish all three for +${YG_XP} cultivation (once a day).`);
  return`<h3>🎙 ${ygL("說書人因果錄","Storyteller's Chain")}</h3><p class="yg-say">${ygEsc(ygLine(S))}</p><ol>${li}</ol><small>${ygEsc(ft)}</small>`}
/* 畫在今日推薦頁（v）最下面；回傳那張小卡或 null */
function ygMount(v){if(!v||typeof document==="undefined")return null;ygCheck(true);const S=ygState(false);const old=v.querySelector&&v.querySelector(".yg-card");if(old)old.remove();if(!S)return null;
  ygCss();const c=document.createElement("section");c.className="yg-card";c.setAttribute("aria-label",ygL("說書人因果錄","Storyteller's Chain"));c.innerHTML=ygCardHTML(S);
  c.querySelectorAll("[data-yg]").forEach(b=>b.onclick=()=>{const x=ygTask(b.dataset.yg);if(!x)return;if(typeof vibrate==="function")vibrate(5);location.hash=x.go()});
  v.append(c);return c}
if(typeof TodayPage==="function"){const f0=TodayPage;TodayPage=function(v){const r=f0.apply(this,arguments);try{ygMount(v)}catch(e){}return r}}
/* 換頁時（例如解完第三件回來）檢查今天已經挑好的那一串；沒挑過不挑、不送 */
try{if(typeof window!=="undefined"&&window.addEventListener)window.addEventListener("hashchange",()=>{setTimeout(()=>{try{ygCheck(false)}catch(e){}},400)})}catch(e){}
