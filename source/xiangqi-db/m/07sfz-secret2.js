/* ================= 🗝 秘境棋友吸引力第二、三組（W96，11/28；前綴 sfz）=================
   開發者 11/24：「對玩家來說，找到秘境棋友有什麼好處。不就是個電腦玩家，一點吸引力都沒有」→ Gemini 文案 198（story/gemini_app/198_秘境棋友吸引力_文案請求_1124_*）。
   第一組（尋訪錄＋施耐庵手稿）在 07-legend.js（#125）。11/28 開發者對剩下的文案選「照 Claude 推薦的做」，這一檔做剩下兩組，照 Claude 審稿改過：
   ① 常遇春【破陣先鋒】（接 W90 長卷）：找到常遇春以後，他每天在十州棋館長卷上某一派的山門前擺一陣（照日期決定，各裝置一樣；跟前一天不同派）。
      陣＝殘局題庫裡的古譜二～三步殺（canju-set.json「殺棋」n＝2～3、照主變真的將死，用 07z9b 的 jhCanalMated 驗；不收現代題）。
      審稿改的：口氣豪爽不罵人；不是「十步內必殺」；一天一陣，解開或看了答案他就收兵，「明天他會換個地方再出現」，不倒數、不消失。
      獎勵：不看答案解開修為 +SFZ_CY_XP，沒走錯、沒用提示再多 +SFZ_CY_PERFECT（addXP 的鍵 cyc:<日> 一天只算一次）。
   ② 張三丰【太極借力】：找到張三丰以後，石桌往事、擂台的每一盤棋（本來就能用悔棋符的那幾種），多一次免費悔棋，不扣悔棋符。
      包 07f-ship.js 的 undoFreeLeft／undoFreeUse（航行難度的免費悔棋）一層：免費次數多 1；用到太極那一次跳「太極借力」。
      審稿改的：「跨越宋元明三朝」「創立太極拳」都寫成相傳；不用「白嫖」；他照舊在驛站（主修屏風馬，屏風馬門的門下棋友清單本來就列他）。
   ③ 沈萬三【聚寶匯率】：找到沈萬三以後，在驛站他的小卡上有「聚寶盆」：每次走進驛站可以換一次，比點將台划算一點。
      1 枚將令換 4 顆提示棋（點將台 3 顆）、1 枚換 3 張悔棋符（點將台 2 張）、2 枚換一位秘境棋友的線索（點將台 3 枚）。
      審稿改的：有上限（每次進驛站一次），不是每天一次（不做每日登入壓力）；聚寶盆寫成相傳。
   存檔：store "sfzCy"＝{d 日（cjDay，早上 4 點換日）, p 今天的題號, t 今天這一陣結束的時間, w 今天破了沒, n 累計破陣幾次}；跟旅程走（這一檔自己補進 05b 的 JOURNEY_KEYS／JK，不改 05b-save.js）。
   沈萬三的「這次進驛站換過沒」只記在記憶體（重開 App 也算新的一次進驛站）。
   英文：這一檔的字都用 sfzL(中, 英) 直接給兩種（英文模式畫面上就是英文，不靠字典）。
   接線：07-legend.js secretBio／secretFind／驛站小卡、08b-cpugame.js 寶物袋說明，都用 typeof 判斷，這一檔沒載入也照舊；
   07z9b-jianghu.js 不改：包它的 jhKickHTML／jhKickBind（山門小卡）、Jianghu（長卷戰旗），07e-garden2 的 cjXMode、07f-ship 的 undoFreeLeft／undoFreeUse 也是包一層、只包一次。
   include 在 m.html 07z9m-vault.js 後面（要在 07e-garden2 cjXMode、07f-ship undoFreeLeft、07z9b Jianghu／jhCanalMated 之後）。 */
const sfzEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const sfzL=(zh,en)=>sfzEn()?en:zh;
const sfzEsc=s=>typeof esc==="function"?esc(s):String(s);
const sfzFound=id=>{try{return!!(typeof jSecrets==="function"&&jSecrets()[id])}catch(e){return false}};
/* 這一檔的存檔鍵跟著存檔格走（05b-save.js 的 JOURNEY_KEYS 與讀檔白名單 JK；不改 05b-save.js） */
try{if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes("m_sfzCy")){JOURNEY_KEYS.push("m_sfzCy");if(typeof JK!=="undefined"&&JK.add)JK.add("m_sfzCy")}}catch(e){}

/* ---------- ① 常遇春【破陣先鋒】 ---------- */
const SFZ_CY_XP=60,SFZ_CY_PERFECT=20;
const sfzDay=t=>typeof cjDay==="function"?cjDay(t):new Date(t==null?Date.now():t).toISOString().slice(0,10);
const sfzHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0};
const sfzSchIds=()=>{try{return typeof OSC!=="undefined"&&Array.isArray(OSC.SCH)?OSC.SCH.map(s=>s.id).filter(id=>typeof JH_SITE==="undefined"||JH_SITE[id]):[]}catch(e){return[]}};
/* 這一天常遇春在哪一派的山門前：照日子算第幾天（D），十派時＝(3D＋⌊D/10⌋) 除以 10 的餘數——相鄰兩天差 3 或 4 派，一定不同派（「明天他會換個地方」）；日子編號每 10 天一段，一段裡十派各輪到一次；各裝置一樣。
   派數不是 10（以後增減）就退回 D 除以派數的餘數（相鄰兩天差 1 派） */
function sfzDayN(day){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day||""));return m?Math.round(Date.UTC(+m[1],+m[2]-1,+m[3])/864e5):0}
function sfzCySid(day,ids){ids=ids||sfzSchIds();const n=ids.length;if(!n)return"";const D=sfzDayN(day);return ids[n===10?(3*D+Math.floor(D/10))%10:D%n]}
/* 題目：古譜二～三步殺（殺棋、n＝2～3、照主變走完真的將死），照題號排好，挑題才穩定。
   只出《夢入神機》：常遇春（1330～1369）是元末明初的人，題庫裡沒有元末以前的古譜，《夢入神機》相傳是明初寧王朱權所編，是題庫裡最早、跟他同屬洪武一代的一本；
   別本（適情雅趣 1570、橘中秘 1632、清代各譜）都晚他兩百年以上（開發者 11/29 hsmy 選單選「換題後照草案合」） */
const SFZ_CY_BOOK="夢入神機";
function sfzCyMated(x){return typeof jhCanalMated==="function"?jhCanalMated(x):false}
function sfzCyPool(items){return(items||[]).filter(x=>x&&(x.n===2||x.n===3)&&Array.isArray(x.th)&&x.th.includes("殺棋")&&x.src&&x.src.book===SFZ_CY_BOOK&&sfzCyMated(x)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)}
function sfzCyPick(items,day){const L=sfzCyPool(items);return L.length?L[sfzHash("sfzcyP:"+day)%L.length]:null}
function sfzCyGet(day){let o=null;try{o=store.get("sfzCy",null)}catch(e){}o=o&&typeof o==="object"?o:{};const n=Number.isInteger(o.n)&&o.n>=0?o.n:0;
  if(o.d!==day)return{d:day,p:"",t:0,w:0,n};return{d:day,p:typeof o.p==="string"&&o.p.length<40?o.p:"",t:Math.max(0,+o.t||0),w:o.w?1:0,n}}
const sfzCySet=S=>{try{store.set("sfzCy",S)}catch(e){}};
const sfzCyOn=()=>sfzFound("changyuchun");
const sfzSchNm=sid=>{try{const S=typeof jhSch==="function"?jhSch(sid):null;return S&&S.nm||sid}catch(e){return sid}};
/* 長卷山門小卡（07z9b jhSheet）裡的一段：今天常遇春在這一派才有 */
function sfzCyHTML(sid){if(!sfzCyOn())return"";const day=sfzDay();if(sfzCySid(day)!==sid)return"";const S=sfzCyGet(day);
  const st=S.t?(S.w?sfzL("今天這一陣你破了！常遇春拍拍你的肩膀：「好樣的！明天本將軍換個山門再擺，你再來！」","You broke today's formation! Chang Yuchun slaps your shoulder: \"Well done! Tomorrow I'll set up at another gate. Come find me!\""):sfzL("今天這一陣收兵了。常遇春說：「明天本將軍換個地方再擺一陣，你再來！」","He has packed up today's formation. Chang Yuchun says: \"Tomorrow I'll set up somewhere else. Come again!\"")):"";
  return`<div class="sfz-cy"><p class="sfz-cy-h">⚔ ${sfzEsc(sfzL("常遇春在山門前擺了一陣","Chang Yuchun has set up a formation at the gate"))}</p>
    <p>${sfzEsc(sfzL("「哈哈！本將軍打仗最愛當先鋒。這一陣兩三步就能破，破得了，算你是條好漢！」","\"Ha! In battle I always lead the charge. This formation falls in two or three moves. Break it and you're a true hero!\""))}</p>
    ${st?`<p class="sfz-note">${sfzEsc(st)}</p>`:`<p class="muted">${sfzEsc(sfzL(`一天一陣：不看答案破陣，修為 +${SFZ_CY_XP}；沒走錯、沒用提示再加 ${SFZ_CY_PERFECT}。破了或看了答案，他就收兵，明天換一派的山門再擺。`,`One formation a day: break it without the answer for +${SFZ_CY_XP} XP, plus ${SFZ_CY_PERFECT} more with no mistakes or hints. Once you break it or view the answer he packs up, and tomorrow he moves to another school's gate.`))}</p>
    <div class="jh-actions"><button class="btn" id="sfzCyGo">${sfzEsc(sfzL("⚔ 接下這一陣","⚔ Take on the formation"))}</button></div>`}</div>`}
function sfzCyBind(b){const g=b&&b.querySelector&&b.querySelector("#sfzCyGo");if(g)g.onclick=()=>{try{closeSheet()}catch(e){}sfzCyOpen()}}
/* 開陣：題庫載入→挑這一天的題→記下來→進殘局頁的外掛模式 #/canju/cyc/<日>/<題號> */
async function sfzCyOpen(){if(!sfzCyOn())return null;const day=sfzDay(),S=sfzCyGet(day);if(S.t){toast(sfzL("常遇春今天收兵了，明天換個山門再擺。","Chang Yuchun has packed up for today. He'll be at another gate tomorrow."));return null}
  let D=null;try{D=await cjData()}catch(e){toast(sfzL("殘局題庫載入失敗，等一下再試。","Couldn't load the puzzles. Try again shortly."));return null}
  const P=sfzCyPick(D&&D.items,day);if(!P){toast(sfzL("常遇春今天沒擺陣。","No formation today."));return null}
  S.p=P.id;sfzCySet(S);location.hash="#/canju/cyc/"+day+"/"+encodeURIComponent(P.id);return P}
/* 殘局頁的外掛模式（照 07z9b jhCanalXM 的寫法）：網址的日子、題號要跟今天挑好的一樣；今天這一陣結束了就不能再進 */
function sfzCyXM(day,pid){const back=()=>"#/jianghu";if(!sfzCyOn())return{err:sfzL("還沒遇到常遇春。先去各朝代的園子找找他。","You haven't met Chang Yuchun yet. Look for him in the gardens of each era."),back};
  if(day!==sfzDay())return{err:sfzL("這一陣已經收了，常遇春今天換了地方，回十州棋館找找他的戰旗。","That formation is gone. Chang Yuchun has moved; look for his banner in the Ten Prefectures."),back};
  const S=sfzCyGet(day);if(S.p!==pid)return{err:sfzL("這一陣跟常遇春今天擺的對不上，回十州棋館再點一次山門。","This doesn't match today's formation. Tap the gate in the Ten Prefectures again."),back};
  if(S.t)return{err:sfzL("今天這一陣已經結束了，明天常遇春會換個山門再擺。","Today's formation is over. Tomorrow Chang Yuchun will set up at another gate."),back};
  return{id:pid,rk:"cjRunCyc",back,top:sfzL("⚔ 破陣先鋒","⚔ Vanguard Breakthrough"),icon:"⚔",
    ans:sfzL("看答案就算這一陣沒破：常遇春今天收兵，明天換個山門再擺。確定？","Viewing the answer counts as not breaking it: Chang Yuchun packs up for today and moves to another gate tomorrow. Sure?"),
    head:P=>`<b>⚔ ${sfzEsc(sfzL("常遇春的戰陣","Chang Yuchun's formation"))}</b>・${sfzEsc(P.t)}・${typeof cjLv==="function"?cjLv(P.d):""}`,
    mark:o=>sfzCyMark(day,o),fin:()=>sfzCyFin(day),
    done:(xs,ans)=>xs&&xs.xp?`<p class="sfz-note">${sfzEsc(sfzL(`常遇春哈哈大笑：「好！這一陣破得漂亮！」修為 +${xs.xp}`,`Chang Yuchun roars with laughter: "Good! A fine breakthrough!" +${xs.xp} XP`))}</p>`:ans?`<p class="sfz-note">${sfzEsc(sfzL("常遇春收兵了：「今天就到這裡！明天本將軍換個地方再擺一陣，你再來！」","Chang Yuchun packs up: \"That's it for today! Tomorrow I'll set up somewhere else. Come again!\""))}</p>`:"",
    next:back,nextL:()=>sfzL("回十州棋館","Back to the Ten Prefectures")}}
/* 不看答案解開（07c-canju finish 在看答案時不呼叫 mark）：記破陣、給修為；同一天只給一次 */
function sfzCyMark(day,o){if(day!==sfzDay())return{xp:0};const S=sfzCyGet(day);if(S.w)return{xp:0};const xp=SFZ_CY_XP+(o&&o.perfect?SFZ_CY_PERFECT:0);
  S.w=1;S.n=S.n+1;sfzCySet(S);if(typeof addXP==="function")try{addXP(xp,sfzL("破陣先鋒","Vanguard Breakthrough"),"cyc:"+day,{chipDelay:1600})}catch(e){}return{xp}}
/* 解開或看完答案（finish 都呼叫 fin）：今天這一陣就結束 */
function sfzCyFin(day){const S=sfzCyGet(day);if(S.t)return;S.t=Date.now();sfzCySet(S)}
/* 山門小卡（07z9b jhSheet）：包 jhKickHTML／jhKickBind 一層，把常遇春那一段放在踢館戰書前面（不改 07z9b-jianghu.js；jhSheet 是用 typeof 叫這兩支的） */
try{if(typeof jhKickHTML==="function"&&!jhKickHTML.sfzCy){const h0=jhKickHTML;jhKickHTML=function(sid){let a="";try{a=sfzCyHTML(sid)}catch(e){}return a+h0.apply(this,arguments)};jhKickHTML.sfzCy=1}}catch(e){}
try{if(typeof jhKickBind==="function"&&!jhKickBind.sfzCy){const b0=jhKickBind;jhKickBind=function(box){const r=b0.apply(this,arguments);try{sfzCyBind(box)}catch(e){}return r};jhKickBind.sfzCy=1}}catch(e){}
try{if(typeof cjXMode==="function"&&!cjXMode.sfzCy){const x0=cjXMode;cjXMode=function(id){const m=/^cyc\/(\d{4}-\d{2}-\d{2})\/(.+)$/.exec(String(id||""));if(m)return sfzCyXM(m[1],decodeURIComponent(m[2]));return x0.apply(this,arguments)};cjXMode.sfzCy=1}}catch(e){}
/* 長卷：常遇春今天在的那一派，山門牌子左上角插一面「⚔」小戰旗（點牌子打開的小卡裡就有他那一段） */
function sfzCyDeco(v){const map=v&&v.querySelector&&v.querySelector(".jh-map");if(!map)return;sfzCss();const on=sfzCyOn(),day=sfzDay(),sid=on?sfzCySid(day):"",S=on?sfzCyGet(day):null;
  for(const b of map.querySelectorAll(".jh-spot[data-sid]")){const here=b.dataset.sid===sid,bn=b.querySelector(".bn"),f=bn&&bn.querySelector(".sfz-cyb");b.classList.toggle("sfz-cy-at",here);
    if(!here){if(f)f.remove();continue}
    if(bn){let i=f;if(!i){i=document.createElement("i");i.setAttribute("aria-hidden","true");i.textContent="⚔";bn.append(i)}i.className="sfz-cyb"+(S&&S.t?" off":"")}
    if(!b.dataset.sfzAria){b.dataset.sfzAria=1;b.setAttribute("aria-label",(b.getAttribute("aria-label")||"")+sfzL("，常遇春在山門前擺陣",", Chang Yuchun's formation is here"))}}}
try{if(typeof Jianghu==="function"&&!Jianghu.sfzCy){const j0=Jianghu;Jianghu=function(v){const r=j0.apply(this,arguments);try{sfzCyDeco(v)}catch(e){}setTimeout(()=>{try{sfzCyDeco(v)}catch(e){}},400);return r};Jianghu.sfzCy=1}}catch(e){}

/* ---------- ② 張三丰【太極借力】 ---------- */
/* 能用悔棋符的那幾種棋才算（照 07f undoFreeLeft：石桌往事、擂台；不算晉級賽、練習、挑戰電腦） */
function sfzTaijiOk(st){if(!st||st.ranked||st.practice||!sfzFound("zhangsanfeng"))return false;const k=st.kind||(st.journey?"journey":st.arena?"arena":"cpu");return k==="journey"||k==="arena"}
const sfzDiffUndo=()=>{try{return typeof diffOf==="function"?(+diffOf().undo||0):0}catch(e){return 0}};
const sfzUsed=st=>{try{if(typeof undoFreeN==="function")return undoFreeN(st);const U=store.get("undoFree",null)||{};return U.id===st.id?U.n|0:0}catch(e){return 0}};
/* r＝原本的免費次數（-1＝不限）；有太極就多 1 次（跟航行難度的免費悔棋共用 undoFree 的次數） */
function sfzTaijiLeft(st,r){if(r<0||!sfzTaijiOk(st))return r;const D=sfzDiffUndo();if(D<0)return r;return Math.max(r|0,D+1-sfzUsed(st))}
/* 用掉的這一次是不是太極那一次（航行難度的免費次數先用完才輪到太極） */
const sfzTaijiHit=st=>sfzTaijiOk(st)&&sfzDiffUndo()>=0&&sfzUsed(st)>sfzDiffUndo();
function sfzUndoNote(st){return sfzTaijiOk(st)&&sfzDiffUndo()>=0?sfzL("這盤有免費悔棋（☯ 張三丰的太極借力）","Free take-back this game (☯ Zhang Sanfeng's Tai Chi)"):""}
try{if(typeof undoFreeLeft==="function"&&!undoFreeLeft.sfz){const f0=undoFreeLeft;undoFreeLeft=function(st){return sfzTaijiLeft(st,f0.apply(this,arguments))};undoFreeLeft.sfz=1}}catch(e){}
try{if(typeof undoFreeUse==="function"&&!undoFreeUse.sfz){const u0=undoFreeUse;undoFreeUse=function(st){const r=u0.apply(this,arguments);try{if(sfzTaijiHit(st))toast(sfzL("☯ 太極借力：退一步海闊天空，這次悔棋不用悔棋符","☯ Tai Chi: one step back opens the sky. This take-back costs no undo token"))}catch(e){}return r};undoFreeUse.sfz=1}}catch(e){}

/* ---------- ③ 沈萬三【聚寶匯率】 ---------- */
const SFZ_SWS=[{k:"hint",c:1,n:4,ic:"💡"},{k:"undo",c:1,n:3,ic:"↶"},{k:"clue",c:2,n:1,ic:"🗝"}];
let SFZ_VISIT=1,SFZ_SWS_AT=0;   /* 第幾次走進驛站；上次跟沈萬三換貨是第幾次（只記在記憶體） */
const sfzInnHash=h=>/^#\/journey\/inn(\/|$|\?)/.test(String(h||""));
function sfzInnEnter(){SFZ_VISIT++}
try{if(typeof addEventListener==="function")addEventListener("hashchange",e=>{const n=e&&e.newURL?"#"+String(e.newURL).split("#")[1]:"",o=e&&e.oldURL?"#"+String(e.oldURL).split("#")[1]:"";if(sfzInnHash(n)&&!sfzInnHash(o))sfzInnEnter()})}catch(e){}
const sfzSwsCan=()=>sfzFound("shenwansan")&&SFZ_SWS_AT!==SFZ_VISIT;
const sfzClueTarget=()=>{try{const S=jSecrets(),C=typeof secretClues==="function"?secretClues():{};return SECRETS.find(z=>!S[z.id]&&!C[z.id])||null}catch(e){return null}};
const sfzSwsName=x=>x.k==="hint"?sfzL(`${x.n} 顆提示棋`,`${x.n} hint stones`):x.k==="undo"?sfzL(`${x.n} 張悔棋符`,`${x.n} undo tokens`):sfzL("一位秘境棋友的線索","A clue to one hidden-realm player");
const sfzSwsShop=x=>x.k==="hint"?sfzL("點將台 1 枚換 3 顆","1 token buys 3 at the Muster Stage"):x.k==="undo"?sfzL("點將台 1 枚換 2 張","1 token buys 2 at the Muster Stage"):sfzL("點將台要 3 枚","3 tokens at the Muster Stage");
/* 換貨：每次進驛站一次；回傳 {k, t（線索給了誰）}，換不了回 null 並說原因（why） */
function sfzSwsTrade(k){const x=SFZ_SWS.find(z=>z.k===k);if(!x||!sfzFound("shenwansan"))return null;if(SFZ_SWS_AT===SFZ_VISIT)return{why:"visit"};
  const t=x.k==="clue"?sfzClueTarget():null;if(x.k==="clue"&&!t)return{why:"clue"};if((typeof lingN==="function"?lingN():0)<x.c)return{why:"ling"};
  lingAdd(-x.c);SFZ_SWS_AT=SFZ_VISIT;
  if(x.k==="hint")store.set("hintBonus",(store.get("hintBonus",0)||0)+x.n);
  else if(x.k==="undo")store.set("undoBonus",(typeof undoLeft==="function"?undoLeft():Math.max(0,+store.get("undoBonus",0)||0))+x.n);
  else{const C=secretClues();C[t.id]=Date.now();store.set("secretClue",C)}
  return{k:x.k,t}}
function sfzSwsHTML(){const can=sfzSwsCan(),ln=typeof lingN==="function"?lingN():0,ct=sfzClueTarget();
  return`<div class="sfz-sws"><p class="sfz-cy-h">💰 ${sfzEsc(sfzL("沈萬三的聚寶盆","Shen Wansan's Treasure Bowl"))}</p>
    <p class="muted" style="font-size:13px">${sfzEsc(sfzL("「和氣生財！相傳我有個聚寶盆，今天換你一樣，比點將台划算。每次來驛站找我，可以換一次。」","\"Harmony brings wealth! Legend says I own a treasure bowl. Trade me one thing today, better than the Muster Stage. Once each time you visit the inn.\""))}<br>${sfzEsc(sfzL(`你有 ${ln} 枚將令。`,`You have ${ln} command tokens.`))}</p>
    ${can?`<div class="items" style="padding:0">${SFZ_SWS.map(x=>{const off=ln<x.c||(x.k==="clue"&&!ct);return`<button class="item" data-sws="${x.k}" ${off?"disabled":""}><span class="lb" style="font-size:22px">${x.ic}</span><span class="tx"><b style="white-space:normal">${sfzEsc(sfzSwsName(x))}</b><span>${sfzEsc(x.k==="clue"&&!ct?sfzL("還沒找到的秘境棋友，線索都給過了","Every remaining clue is already yours"):sfzL(`${x.c} 枚將令（${sfzSwsShop(x)}）`,`${x.c} token${x.c>1?"s":""} (${sfzSwsShop(x)})`))}</span></span><span class="muted">›</span></button>`}).join("")}</div>`
      :`<p class="sfz-note">${sfzEsc(sfzL("這次已經換過了。下次走進驛站再來找他。","You've traded this visit. Come back next time you enter the inn."))}</p>`}</div>`}
function sfzSwsBind(c,redo){if(!c||!c.querySelectorAll)return;c.querySelectorAll("[data-sws]").forEach(b=>b.onclick=()=>{const r=sfzSwsTrade(b.dataset.sws);
  if(!r)return;if(r.why==="ling")return toast(sfzL("將令不夠","Not enough command tokens"));if(r.why==="visit")return toast(sfzL("這次已經換過了","Already traded this visit"));if(r.why==="clue")return toast(sfzL("還沒找到的秘境棋友，線索都已經給過了","Every remaining clue is already yours"));
  try{vibrate([15,30,15])}catch(e){}
  if(r.k==="clue"&&r.t&&typeof clueText==="function")toast(sfzL(`💰 沈萬三壓低聲音：「${clueText(r.t)}，就找得到人。」（線索記在驛站清單）`,`💰 Shen Wansan whispers a clue. It's saved in the inn's list.`));
  else toast(sfzL(r.k==="hint"?"💰 收下 4 顆提示棋（放在庫存）":"💰 收下 3 張悔棋符","💰 "+(r.k==="hint"?"4 hint stones added":"3 undo tokens added")));
  if(typeof redo==="function")redo()})}

/* ---------- 小傳、相遇卡、驛站小卡上的說明 ---------- */
const SFZ_PERK={changyuchun:["⚔ 破陣先鋒：他每天在十州棋館某一派的山門前擺一陣古譜殺局，兩三步破陣，修為多給；明天換個山門。","⚔ Vanguard Breakthrough: each day he sets up a classic mating puzzle at one school's gate in the Ten Prefectures. Break it in two or three moves for bonus XP; tomorrow he moves on."],
  zhangsanfeng:["☯ 太極借力：相傳太極拳是他創的。找到他以後，石桌往事、擂台的每一盤棋多一次免費悔棋，不用悔棋符。","☯ Tai Chi Borrowed Strength: legend says he created Tai Chi. Once you've found him, every story and arena game gets one free take-back that costs no undo token."],
  shenwansan:["💰 聚寶匯率：相傳他有個聚寶盆。每次走進驛站，可以跟他用將令換一次東西，比點將台划算。","💰 Treasure Bowl Rates: legend says he owned a magic treasure bowl. Each inn visit, trade command tokens with him once at better rates than the Muster Stage."]};
function sfzPerkHTML(x){const p=x&&SFZ_PERK[x.id];return p?`<p class="sfz-perk">${sfzEsc(sfzL(p[0],p[1]))}</p>`:""}
/* 驛站小卡（07-legend innSheet 的秘境棋友小卡）：常遇春＝今天在哪一派＋去十州棋館；沈萬三＝聚寶盆 */
function sfzInnHTML(x){if(!x||!sfzFound(x.id))return"";
  if(x.id==="changyuchun"){const day=sfzDay(),sid=sfzCySid(day),S=sfzCyGet(day);if(!sid)return"";
    return`<p class="sfz-note">${sfzEsc(S.t?sfzL(`今天他在「${sfzSchNm(sid)}」山門前的那一陣已經收兵了，明天換個地方。`,`Today's formation at the ${sfzSchNm(sid)} gate is over; tomorrow he moves on.`):sfzL(`今天他在十州棋館「${sfzSchNm(sid)}」的山門前擺了一陣。`,`Today he has set up a formation at the ${sfzSchNm(sid)} gate in the Ten Prefectures.`))}</p>${S.t?"":`<button class="btn ghost" id="sfzToJh" style="width:100%;margin-bottom:8px">${sfzEsc(sfzL("🗺 去十州棋館找他","🗺 Find him in the Ten Prefectures"))}</button>`}`}
  if(x.id==="shenwansan")return sfzSwsHTML();
  return""}
function sfzInnBind(c,x){if(!c||!x||!c.querySelector)return;const g=c.querySelector("#sfzToJh");if(g)g.onclick=()=>{try{closeSheet()}catch(e){}if(typeof jhGo==="function")jhGo("#/jianghu");else location.hash="#/jianghu"};
  if(x.id==="shenwansan"){const redo=()=>{const b2=c.querySelector(".sfz-sws");if(b2){b2.outerHTML=sfzSwsHTML();sfzSwsBind(c,redo)}};sfzSwsBind(c,redo)}}
function sfzCss(){if(typeof document==="undefined"||!document||document.getElementById("sfzCss"))return;const s=document.createElement("style");s.id="sfzCss";s.textContent=`
.sfz-cy,.sfz-sws{margin:10px 0 4px;padding:10px 12px;border-radius:12px;background:#fbf3e3;border:1.5px solid #b3261e;color:#2b2118}
.sfz-sws{border-color:#c9a96b}
.sfz-cy .muted,.sfz-sws .muted{color:#5c4a32}
.sfz-cy-h{margin:0 0 4px;font-weight:900;color:#7a1712}
.sfz-note{color:#7a1712;font-weight:700;line-height:1.7}
.sfz-perk{font-size:13.5px;line-height:1.7;margin:8px 0 0;padding:6px 10px;border-radius:10px;background:rgba(179,38,30,.07)}
.jh-spot.sfz-cy-at .bn{position:relative}
.jh-spot .sfz-cyb{position:absolute;left:-12px;top:-16px;width:24px;height:24px;border-radius:50%;background:#b3261e;color:#fff;font:900 13px/24px var(--serif,serif);font-style:normal;text-align:center;box-shadow:0 1px 3px rgba(40,20,10,.4);pointer-events:none}
.jh-spot .sfz-cyb.off{background:#8a7a66}`;document.head.append(s)}
try{sfzCss()}catch(e){}
