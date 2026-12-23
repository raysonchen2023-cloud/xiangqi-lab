// ================= 版面骨架與路由 =================
let screen=null;   // 目前畫面：{stop()}
addEventListener("hashchange",()=>{try{const s1=history.state;if(s1&&typeof s1.d==="number"){NAV_D=s1.d;NAV_POP=true;navMark(NAV_D,!!s1.xqSheet,false);return}const d=NAV_REPL?NAV_D:NAV_D+1;NAV_REPL=false;history.replaceState({d},"");NAV_D=d;NAV_POP=false;navMark(d,false,true)}catch(e){}});   /* 意見回饋 607：每一層登記網址（NAV_H），退回來的頁面記 NAV_POP */
function navReplace(h){if(navKey(h)===navKey(location.hash))return;NAV_REPL=true;location.replace(h)}
function goBack(fb){if(NAV_D>0){history.back();return}if(fb&&fb!==true)navReplace(fb)}
const navKey=h=>(h||"").replace(/^#/,"")||"/";
/* 意見回饋 393：App 的圖示換成 Gemini 畫的古風圖示，跟著目前朝代換風格（data/icons/<朝代>/<名稱>.webp，tools/icons_slice.py 切的）；
   首頁功能、底部分頁、冒險入口用「要去哪一頁」對應，右上角按鈕用原本的 emoji 對應；圖還沒到或缺圖時維持原本的 emoji */
const ICO_GO={"#/cpu":"cpu","#/lobby":"online","#/stats":"stats","#/openings":"openings","#/redo":"redo","#/quiz":"quiz","#/guess":"guess","#/db":"db","#/terms":"rules","#/adventure":"adventure","#/":"home","#/settings":"settings","#/journey":"journey","#/journey/inn":"inn","#/journey/park":"park"},
  ICO_EMO={"📤":"share","👥":"friends","🏠":"home","🏯":"arena","⚙️":"settings","⚙":"settings","💬":"feedback","🌳":"park","🏮":"inn","🌐":"online","💡":"f_idea","🗺":"journey","🪨":"adventure"};   /* 552：補上沒有 FE0F 的「⚙」（新局設定一直對不到）和頂欄常用的幾個 */
/* 11/17 Windows 測試員 B-10：主控台一直有 404（data/icons/han/e_cheer.webp、classic/e_cheer.webp、han/e_phone.webp）——幾個圖示不是每一朝都有畫，
   以前先要當朝那張、404 了才在 onerror 依序借別朝的（借的第一站 classic 也可能沒有，又一個 404）。改成照下面這張「哪幾朝沒畫」的表，直接要有畫的那一朝；
   表是照 xiangqi-lab/site/data/icons 現有的檔整理的（測試 test-icon-gap-1117.js 會逐一對檔，補了圖要把那朝從表裡拿掉）。不畫新圖 */
const ICO_GAP={e_cheer:"classic han song sui",e_link:"han qin qing song sui wudai",e_mic:"qing",e_next:"classic wudai",e_phone:"han nanbei qing tang wudai"},ICO_ALT=["classic","ming","qin","tang","yuan","sanguo","weijin"],ICO_BAD={"song/inn":"yuan"};   /* 12/23 W520：ICO_BAD＝檔案在、但畫壞的那幾張 → 改用哪一朝的。宋朝的驛站燈籠（🏮、🍵）只剩半片屋簷和一根柱子、燈籠不見了，棋社未開放頁、大廳棋社入口、渡口驛站、茶坊標題都看得到；元朝那張同樣青白配色、燈籠完整。不畫新圖，日後補了宋朝的圖再拿掉 */
function icoAt(n,e){const w=ICO_BAD[e+"/"+n];if(w)return w;const g=ICO_GAP[n];if(!g)return e;const no=g.split(" ");if(!no.includes(e))return e;return ICO_ALT.find(x=>!no.includes(x))||e}
const icoSrc=n=>`data/icons/${icoAt(n,store.get("era","classic"))}/${n}.webp`;
function icoImg(el,n){const em=el.textContent;const im=document.createElement("img");im.className="eic";im.alt="";im.dataset.ico=n;im.onerror=()=>{if(xqImgCdnWait(im))return;const c=+(im.dataset.c||0),A=["classic","ming","qin","tang","yuan"];if(c<A.length){im.dataset.c=c+1;im.src="data/icons/"+A[c]+"/"+n+".webp";return}const sp=document.createElement("span");sp.className="noico";sp.textContent=em;im.replaceWith(sp)};im.src=icoSrc(n);el.textContent="";el.append(im)}   /* 552：這個朝代缺圖就先用經典那套 */
/* 意見回饋 433、435、466：首頁三張大卡、設定的分頁、棋童資料的圓鈕也換成朝代圖示（第二張總表，tools/gen_round2.py --icons2） */
const ICO_HUB={"#/cpu":"cpu","#/db":"db","#/hub/battle":"h_battle","#/adventure":"h_adventure","#/hub/learn":"h_learn"};
/* W152（11/26 Windows Claude 2 實走 #201 時發現，正式站就有）：onerror 原本用正規式 /\/classic\//，在模板字串裡 \/ 會被當成跳脫、輸出成 //classic//，
   後半段變成註解、整段 onerror 語法錯誤（進十州棋館時主控台兩次 Unexpected end of input），圖示載不到時的備援（改抓經典版、再換表情文字）完全不會跑。
   改用 includes，不用反斜線。test-icon-onerror-1126.js 把組出來的 onerror 拿去 new Function 並實際跑一次 */
const ETIMG=(n,old,emo)=>`<img class="ti eic" data-ico="${n}" src="${icoSrc(n)}" alt="" onerror="if(typeof xqImgCdnWait=='function'&&xqImgCdnWait(this))return;if(!this.dataset.c&&!this.src.includes('/classic/')){this.dataset.c=1;this.src='data/icons/classic/${n}.webp'}else if(this.dataset.f||!'${old||""}'){this.replaceWith(document.createTextNode('${emo}'))}else{this.dataset.f=1;this.classList.remove('eic');this.src='${old||""}'}">`;
function iconize(){document.querySelectorAll("[data-go] > .ic,[data-go] > .dic").forEach(x=>{if(x.querySelector("img"))return;const n=ICO_GO[x.parentElement.dataset.go];if(n)icoImg(x,n)});
  document.querySelectorAll(".hubc > .hi").forEach(x=>{if(x.querySelector("img"))return;const n=ICO_HUB[x.parentElement.dataset.go];if(n)icoImg(x,n)});
  document.querySelectorAll("#sgTabs .tic").forEach(x=>{if(x.querySelector("img"))return;icoImg(x,x.dataset.ic)});
  document.querySelectorAll("#topRight .ib").forEach(b=>{if(b.querySelector("img"))return;const n=ICO_EMO[b.textContent.trim()]||ICO_EMO[b.textContent.trim().replace(/️/g,"")];if(n)icoImg(b,n)});try{emoWalk(document.body)}catch(e){}}
function icoEra(){document.querySelectorAll("img.eic").forEach(im=>{im.src=icoSrc(im.dataset.ico)})}
{let icoT=0;new MutationObserver(()=>{if(icoT)return;icoT=requestAnimationFrame(()=>{icoT=0;try{iconize()}catch(e){}})}).observe(document.body,{childList:true,subtree:true})}
/* 意見回饋 540（開發者）：標題、彈出視窗標題開頭的 emoji，有當朝代手繪圖示的就換成圖示（data/icons/<朝代>/） */
const EMO_ICO={"🙂":"t_bot","🎒":"t_bot","🤝":"p_secret","🗝":"p_secret","🎁":"p_board","📜":"p_kifu","📖":"p_story","🏮":"inn","🌳":"park","🏯":"arena","💬":"feedback","📤":"share","🔁":"redo","⚙":"settings",
  "⚔":"h_battle","📚":"h_learn","👥":"friends","👋":"o_name","🎎":"t_bot","🛠":"o_fixes","🗺":"journey","🏅":"s_rank","🏛":"s_rank","🤖":"cpu","🏞":"park","🎯":"quiz","🪨":"adventure","📈":"s_growth","📊":"stats","🔥":"h_battle","🎓":"guess","🚶":"journey","💡":"f_idea","🍵":"inn"};   /* 552：標題開頭常用的 emoji 也換成朝代圖示 */

/* 意見回饋 552（開發者：盤查所有 emoji，有朝代圖示的都換）：畫面上的文字（按鈕、清單、標題、提示、彈出視窗……）裡只要出現下面這些 emoji，就換成當朝代的手繪圖示。
   ✔ ⚠ ▶ ⭐ 這類介面符號、狀態的彩色圓點、對話裡的表情（😅🤔）保留文字。輸入框、下拉選單、棋盤（SVG）不動 */
const EMO_ALL=Object.assign({},EMO_ICO,{"🏆":"e_trophy","🎉":"e_cheer","🔒":"e_lock","🎤":"e_mic","📱":"e_phone","📲":"e_phone","⏱":"e_timer","🪔":"e_timer","⏳":"e_hourglass","⏭":"e_next","🔍":"e_search","🔎":"e_search",
  "🎴":"e_level","🏃":"e_run","👤":"e_person","🗿":"e_person","🏺":"e_relic","👀":"e_watch","📺":"e_watch","👁":"e_watch","🔰":"e_camp","♟":"e_piece","🀄":"e_piece","🧠":"e_mind","🤔":"e_mind","📅":"e_calendar","👍":"e_good","🕰":"e_clock",
  "🎲":"e_dice","📍":"e_pin","🚩":"e_pin","🧩":"e_puzzle","📋":"e_list","🧪":"e_test","🧬":"e_test","🏳":"e_flag","💰":"e_coin","✨":"e_spark","🥁":"e_drum","🎵":"e_music","🛡":"e_shield","💎":"e_gem","🔭":"e_scope","🗑":"e_trash","💾":"e_save","🔇":"e_mute","🔗":"e_link",
  "🏠":"home","📷":"f_shot","🐞":"f_bug","📁":"f_file","🔊":"t_sound","🎚":"t_sound","🎨":"t_look","🎮":"t_play","🧸":"t_bot","🔄":"redo","✍":"feedback","🖥":"cpu","🌐":"online","🪶":"feedback","💥":"e_spark","📌":"e_pin","🏁":"e_pin","🔧":"o_fixes","🗡":"h_battle","🎂":"e_cheer","🌸":"park","🍃":"park","🧥":"t_look","📭":"feedback","🗣":"e_mic","👂":"t_sound"});
const EMO_RE=new RegExp("("+Object.keys(EMO_ALL).sort((a,b)=>b.length-a.length).join("|")+")\\uFE0F?","gu");
function emoWalk(root){if(!root)return;const skip="textarea,input,select,option,script,style,svg,canvas,[contenteditable],.noico,#topRight,#tabbar,#sgTabs,.hubc";
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){EMO_RE.lastIndex=0;if(!EMO_RE.test(n.nodeValue))return 2;const p=n.parentElement;return!p||p.closest(skip)?2:1}}),L=[];
  while(tw.nextNode())L.push(tw.currentNode);
  for(const n of L){const t=n.nodeValue,fr=document.createDocumentFragment();let i=0,m;EMO_RE.lastIndex=0;
    while((m=EMO_RE.exec(t))){if(m.index>i)fr.append(t.slice(i,m.index));const k=EMO_ALL[m[1]],im=document.createElement("img");im.className="eic emi";im.alt=m[0];im.dataset.ico=k;
      im.onerror=()=>{if(xqImgCdnWait(im))return;const n=+(im.dataset.c||0),A=["classic","ming","qin","tang","yuan"];if(n<A.length){im.dataset.c=n+1;im.src="data/icons/"+A[n]+"/"+k+".webp";return}const sp=document.createElement("span");sp.className="noico";sp.textContent=im.alt;im.replaceWith(sp)};   /* 意見回饋 664：當朝代沒畫這個圖示就依序借別朝的；都沒有才放回文字，包在 .noico 裡不再重換（之前換回文字又被換成圖、再失敗，一直閃問號） */im.src=icoSrc(k);fr.append(im);i=m.index+m[0].length}
    if(i<t.length)fr.append(t.slice(i));if(n.parentNode)n.parentNode.replaceChild(fr,n)}}
function icoTitle(t){const m=String(t).match(/^(\S+)\s+([\s\S]*)$/),k=m&&EMO_ICO[m[1].replace(/\uFE0F/g,"")];return k?ETIMG(k,"",m[1])+" "+esc(m[2]):esc(t)}
/* 11/11 模擬玩家問題 3（返回鍵去錯地方／標籤過期）：根因＝setTop 只換返回鍵的 onclick、不換字，別支程式寫上去的「走回雅間」「回首頁」一路留到下一頁（唐站、題目頁、星槎、分析頁）；
   字和去處又各算各的（字寫死，按下去卻是瀏覽器上一頁）。改成每次 setTop 都照「按下去真的會到哪一頁」（bkTo）重寫字（bkName），去處記在 #back 的 data-to（07w9 圖上出口也照它對字）；
   從結果視窗「📊 檢討」去的分析頁（REVIEW_BACK）直接沿用那盤棋的出口（字＋去處），一次就到，不先退回已經下完的那盤 */
function bkTo(back){if(typeof back==="string"&&back[0]==="^")return back.slice(1);
  if(NAV_D>0){let me="";try{me=navKey(location.hash||"#/").split("?")[0]}catch(e){}
    for(let i=NAV_D-1;i>=0;i--){const x=NAV_H[i];if(typeof x!=="string")return"";if(x[0]==="~")continue;if(me&&navKey(x).split("?")[0]===me)continue;return x}return""}   /* goBack＝瀏覽器上一頁：卡片那一層會被 popstate 再退一格，所以找最近一筆不是卡片的；#76 第四輪審查：也跳過跟目前這一頁相同的紀錄（前院小卡留下 ~ 再按上一頁時，原本找到自己、字寫「回中炮門」卻去 #/jianghu） */
  return typeof back==="string"?back:""}
const BK_NAME=[["/cpuroom","雅間"],["/guanxing","觀星臺"],["/ximarket/tea","聽雨茶坊"],["/ximarket","西市"],["/adventure","星槎"],["/ship/pz","千秋殘局"],["/ship","星槎"],["/port","渡口"],["/theme","主題訓練"],["/camp","訓練營"],["/cup","千秋盃"],["/club","棋社"],["/simul","車輪戰"],["/lesson","棋理體驗"],["/lab","小實驗"],["/today","今日推薦"],["/codex","百科"],["/weekly","週報"],["/feedback","信房"],["/db","棋譜庫"]];
function bkName(h){if(!h)return"";const k=navKey(h).split("?")[0];if(k==="/")return"首頁";
  if(k==="/hub/learn"||k==="/hub/battle"){let n="";try{n=typeof xqHubName==="function"?xqHubName(k.slice(5)).split(" ").slice(1).join(" "):""}catch(e){}return n&&!/^(學習|對戰)$/.test(n)?n:k==="/hub/learn"?"書院":"茶樓"}   /* 書院照停靠朝代／經典世界的叫法（國子監、藏譜石窟、觀星閣…） */
  for(const[p,n]of BK_NAME)if(k===p||k.startsWith(p+"/"))return n;
  if(/^\/(jianghu|school)(\/|$)/.test(k)){let j="";try{j=typeof jhRetPlace==="function"?jhRetPlace("#"+k):""}catch(e){}if(j)return j}   /* W80：十州棋館、門內頁（派名）、門派修行，返回鍵寫「回中炮門」而不是「返回」 */
  let n="";try{n=typeof usePlace==="function"?usePlace("#"+k):""}catch(e){}return n&&n.length<=6&&/[^\x00-\x7f]/.test(n)?n:""}
function bkSet(B,back,bp){const h=location.hash||"#/",R=REVIEW_BACK;let to=bkTo(back);
  if(R&&R.id!=null&&navKey(h)===navKey("#/db/play/"+encodeURIComponent(R.id))){
    if(!R.ex&&bp.h&&bp.to&&navKey(bp.h)===navKey(R.h)&&navKey(bp.to)!==navKey(R.h))R.ex={to:bp.to,tx:bp.tx};   /* 剛從那盤棋過來：記下那盤的出口 */
    if(R.ex){to=R.ex.to;const nm=bkName(to),t0=String(R.ex.tx||"").replace("‹","").trim(),tx=nm&&t0.indexOf(nm)>=0?t0:nm?"回"+nm:"返回";
      B.innerHTML="<b>‹</b>"+esc(tx);B.hidden=false;B.dataset.h=h;B.dataset.to=to;B.onclick=()=>{if(navKey(to)==="/")goHome();else goUp(to)};return}}
  const nm=bkName(to);B.innerHTML="<b>‹</b>"+(nm?"回"+esc(nm):"返回");B.dataset.h=h;B.dataset.to=to}
function setTop(title,back,right){{const mc=document.getElementById("meChip");if(mc)mc.remove()}$("#title").innerHTML=icoTitle(title);const B=$("#back"),bp={h:B.dataset.h||"",to:B.dataset.to||"",tx:B.textContent||""};B.hidden=!back;B.onclick=()=>typeof back==="string"&&back[0]==="^"?upTo(back.slice(1)):goBack(back);   /* 意見回饋 697：back 開頭是 "^"＝回那一層（upTo／goUp），不照瀏覽器上一頁 */
  try{bkSet(B,back,bp)}catch(e){}   /* 11/11 模擬玩家問題 3：每次都重寫返回鍵的字（照真的去處），分析頁沿用那盤棋的出口 */
  const tr=$("#topRight");tr.innerHTML="";if(right)for(const[icon,fn,label]of right){const b=document.createElement("button");b.className="ib";b.textContent=icon;b.title=label||"";if(label){b.setAttribute("aria-label",label);b.dataset.lb=label}if(label==="回首頁")b.dataset.home="1";   /* 11/17 第 20 輪 D N4：data-lb 留原本的中文名（不翻），06-cpu、07bht、07bhg、07t3 改用 [data-lb="…"] 找這顆鈕，aria-label／title 才能在英文介面翻成英文 */b.onclick=fn;tr.append(b)}
  // 全螢幕畫面（沒有底部導覽列）一律加「回首頁」，加入主畫面的 App 模式沒有瀏覽器上一頁也能回去
  /* 開發者 11/11 選 ChatGPT UI 報告 UI-10：手機上下棋時頂欄太擠（返回、模式、好幾個純圖示，頁名被擠成「朝…」）。
     對局頁（挑戰電腦、擂台、同桌、雲河棋路、錯棋重練）寬度不到 520 時，右邊兩個以上的圖示收進一顆「⋯」，點了列出每一項的圖示＋名稱；地圖鈕照舊。
     12/24：其他有返回鍵、右邊三個以上圖示的頁（看棋頁的翻轉、報告、匯出、資訊）也收，不然 390 寬標題只剩「龔曉民 對 …」 */
  try{if(right&&right.length>=2&&innerWidth<520&&/^#\/(cpu|arena|pvp|journey\/play|redo\/play)(\/|$)/.test(location.hash||""))topMore(tr,right);else if(right&&back&&right.length>=3&&innerWidth<520)topMore(tr,right)}catch(e){}
  if(back&&back!=="#/"&&!(right&&right.length>=2)){const h=document.createElement("button");h.className="ib";h.textContent="🏠";h.title="回首頁";h.setAttribute("aria-label","回首頁");h.dataset.home="1";h.onclick=()=>goHome();tr.append(h)}}   /* 11/17 第 19 輪 D P2-4：標 data-home（07t3、07w9 用它找這顆鈕），英文介面的 aria-label／title 才能翻成 Home（07i18n I18N_AGUARD 拿掉回首頁） */   /* 意見回饋 607：🏠 退回首頁，不往前推一頁 */
function topMore(tr,right){try{topMoreRun.w=false}catch(e){}   /* 第 23 輪 R23-1：新的頁面（頂欄重畫）不再等上一張選單的 popstate */
  const bs=[...tr.querySelectorAll(".ib")];bs.forEach(b=>b.hidden=true);const m=document.createElement("button");m.className="ib";m.textContent="⋯";m.title="更多";m.setAttribute("aria-label","更多："+right.map(r=>r[2]||r[0]).join("、"));
  /* 11/17 第 21 輪 76：選單裡的名稱照頂欄那顆（藏起來的）按鈕現在的字（3D 切換鈕切完會換名稱），讀螢幕名稱英文時直接組英文（大小寫跟選單一致） */
  /* 11/17 第 22 輪 N22-3：星門圍城對局中，園子那顆（data-lb 照舊是「回棋盤模式／去園子下棋（3D）」，別的模組靠它找）實際是切 3D 星盤 → 選單和讀螢幕照 07bhg gsvParkLb 寫實際效果；其他對局不變 */
  const lbOf=i=>{const x=bs[i],v=(x&&(x.dataset.lb||x.getAttribute("aria-label")))||right[i][2]||"";try{if(typeof gsvParkLb==="function"&&/^(回棋盤模式|去園子下棋（3D）)$/.test(v)){const g=gsvParkLb();if(g)return g}}catch(e){}return v},icOf=i=>{const x=bs[i];return(x&&x.textContent)||right[i][0]};
  /* 11/17 第 22 輪 S4：#/pvp 從選單切到 3D 以後，頂欄那顆的 data-lb 換了，「⋯」的讀螢幕名稱也當場跟著換 */
  try{const mo=new MutationObserver(()=>{if(m.isConnected)m.setAttribute("aria-label",al())});bs.forEach(x=>mo.observe(x,{attributes:true,attributeFilter:["data-lb"]}))}catch(e){}
  const al=()=>{const L=right.map((r,i)=>lbOf(i)||r[0]);try{if(typeof i18nLang==="function"&&i18nLang()==="en"&&typeof i18nText==="function")return"More: "+L.map(t=>{const e=i18nText(t);return e!=null&&!/[㐀-鿿]/.test(e)?e:t}).join(", ")}catch(e){}return"更多："+L.join("、")};m.setAttribute("aria-label",al());
  /* 11/17 第 23 輪 T4：星門圍城開局時 gsv-on 還沒掛上，建立當下名稱是「去園子下棋」——之後再對兩次，07bhg gsvViewUi 每次也發 xq-topmore 通知重寫 */
  {const rf=()=>{if(!m.isConnected){document.removeEventListener("xq-topmore",rf);return}const a=al();if(m.getAttribute("aria-label")!==a)m.setAttribute("aria-label",a)};document.addEventListener("xq-topmore",rf);setTimeout(rf,0);setTimeout(rf,900)}
  m.onclick=()=>{try{vibrate(5)}catch(e){}m.setAttribute("aria-label",al());sheet("更多",b=>{b.innerHTML=`<div style="display:grid;gap:8px">${right.map((r,i)=>`<button class="btn" data-i="${i}" style="display:flex;align-items:center;gap:10px;justify-content:flex-start;min-height:48px;margin:0"><span style="font-size:20px;min-width:28px;text-align:center">${esc(icOf(i))}</span><span>${esc(lbOf(i))}</span></button>`).join("")}</div>`;
    /* 11/17 第 21 輪 76（#/arena「⋯」→ 回星槎沒反應）：原本 closeSheet() 排了一個 setTimeout 退掉開卡片時推的那筆紀錄（history.back），緊接著 setTimeout(f) 的 goUp／navReplace
       先把「卡片那一筆」換成目的地，退回的那一下才到，又回到 #/arena。改成：卡片那筆由這裡自己退（closeSheet(true) 不再排退回），等 popstate 退完才做選單那一項；400ms 內沒等到也照做 */
    b.querySelectorAll("[data-i]").forEach(x=>x.onclick=()=>{const f=right[+x.dataset.i][1];topMoreItem(b,f,()=>{if(m.isConnected)m.setAttribute("aria-label",al())})})})};tr.append(m)}   /* 11/17 第 22 輪 N22-2：選單項目做完（#/pvp 切 3D、星門圍城切星盤）當場重寫「⋯」的讀螢幕名稱 */
/* 11/17 第 22 輪 N22-1（測試員 B：手機變慢時 history.back 晚到 600～900ms，第 21 輪「最多等 400ms」先做了選單項目，晚到的退上一頁又把網址退回 #/arena）：
   不靠計時——卡片那筆的退回一定會觸發 popstate，等它真的來了才做選單那一項；history.back 丟錯（沒有紀錄可退）才當場做。after＝做完以後要更新的東西（「⋯」的名字） */
/* 11/17 第 23 輪 R23-1（測試員 E）：同一張選單在 popstate 回來前被觸發兩次（程式連叫兩次 click、VoiceOver 連按、很慢的機器）＝退兩次，從 #/arena 多退一頁 →
   一張選單只認第一次（b.dataset.tmr）；topMoreRun 等 popstate 的期間（topMoreRun.w）別的觸發也一律不理，選單項目只做一次 */
function topMoreItem(b,f,after){if(b&&b.dataset){if(b.dataset.tmr)return false;b.dataset.tmr="1"}return topMoreRun(f,after)}
function topMoreRun(f,after){if(topMoreRun.w)return false;const run=()=>{setTimeout(()=>{try{if(typeof f==="function")f()}finally{if(typeof after==="function"){setTimeout(after,0);setTimeout(after,600)}}},0)};let s=null;try{s=history.state}catch(e){}
  if(!(s&&s.xqSheet)&&!topMoreRun.pend){closeSheet();run();return true}closeSheet(true);topMoreRun.w=true;let done=false;const hn=()=>{try{return location.hash}catch(e){return null}},H=hn();topMoreRun.h=H;
  /* 11/17 第 25 輪 R25-2（測試員 E）：popstate 晚到超過 1.5 秒、解鎖後又按別的項目，第一筆 history.back() 已經送出收不回來，再退一次就多退一頁 →
     ① 還有一筆退回在路上（topMoreRun.pend）就不再退，等那一筆；② 落腳的紀錄還是卡片那種（xqSheet）就繼續等（00-util 的 popstate 會再往回走一格），落到一般頁面才做選單項目 */
  const fin=()=>{done=true;topMoreRun.w=false;topMoreRun.cx=null;topMoreRun.h=null;removeEventListener("popstate",go);run()},go=()=>{if(done)return;if(hn()!==H){topMoreRun.drop();return}let st=null;try{st=history.state}catch(e){}if(st&&st.xqSheet)return;fin()};
  /* 11/17 第 26 輪 R26-2（測試員 E）：popstate 漏掉後，玩家自己換頁（改網址）時，換頁的 popstate 反而讓排隊中的「回星槎」跑起來、跳去 #/adventure →
     go 先看網址：已經不是按選單時那一頁，就整筆放掉（排隊的項目、還有一筆退回在路上的記號都清掉，不做舊項目）；下面 hashchange 也同樣清；6 秒重送也只在還停在原頁時 */
  /* 11/17 第 24 輪（測試員 E 觀察 97）：popstate 一直不來，同一頁的「⋯」會一直不理點選 → 1.5 秒後先解除鎖定（不做選單項目，免得回到「晚到的退上一頁把網址蓋回去」）；
     popstate 真的來了照樣做；解鎖後又按了別的選單項目，舊的這筆就取消（topMoreRun.cx），不會兩項都做 */
  try{if(typeof topMoreRun.cx==="function")topMoreRun.cx()}catch(e){}topMoreRun.cx=()=>{done=true;removeEventListener("popstate",go)};setTimeout(()=>{if(!done)topMoreRun.w=false},1500);
  /* 11/17 第 26 輪 N26-3（測試員 B）：上面 ① 的「等那一筆」沒有上限 → 退上一頁永遠不來時，這一頁的選單再也不動作（1514 是過 1.5 秒就能再用）。
     晚到和永遠不來分不出來，所以給上限：pend 記第一筆送出的時間，超過 6 秒（晚到 2～5 秒的都等得到）還沒到，就當它丟了，重送一次退上一頁，照常等 popstate 再做選單項目 */
  const bk=()=>{topMoreRun.pend=Date.now();try{history.back()}catch(e){topMoreRun.pend=false;fin()}};
  addEventListener("popstate",go);if(topMoreRun.pend){const p0=topMoreRun.pend;setTimeout(()=>{if(!done&&topMoreRun.pend===p0&&hn()===H)bk()},Math.max(0,(typeof p0==="number"?p0:0)+6000-Date.now()));return true}bk();return true}
try{addEventListener("popstate",()=>{topMoreRun.pend=false})}catch(e){}
topMoreRun.drop=()=>{try{if(typeof topMoreRun.cx==="function")topMoreRun.cx()}catch(e){}topMoreRun.cx=null;topMoreRun.pend=false;topMoreRun.w=false;topMoreRun.h=null};
try{addEventListener("hashchange",()=>{let h=null;try{h=location.hash}catch(e){}if(topMoreRun.h!=null&&h!==topMoreRun.h)topMoreRun.drop()})}catch(e){}   /* 第 26 輪 R26-2：換到別頁就放掉排隊中的選單項目 */   /* 第 25 輪 R25-2：退回到了（不管是誰的） */
function setTabs(show,on){$("#tabbar").hidden=!show;for(const b of $("#tabbar").children)b.classList.toggle("on",b.dataset.go===on)}
for(const b of $("#tabbar").children)b.onclick=()=>{vibrate(5);if(b.dataset.go==="#/")goHome();else location.hash=b.dataset.go};   /* 意見回饋 607：底部「首頁」也是退回首頁 */
/* 12/17 W346（PA099）：路由的每一段解碼；不完整的 % 編碼（聊天軟體把網址截在 %、%2 後面）解不開就回原字，不丟 URIError */
function routeSeg(x){try{return decodeURIComponent(x)}catch(e){return x}}
function route(){
  try{if(typeof fmRouteGate==="function"&&fmRouteGate())return}catch(e){}   /* 回饋 843（開發者 11/9 選：護眼提醒＋家長時段）：家長設的時間到了，除了首頁、設定、週報、意見回饋都回首頁（m/07m5-family.js） */
  try{if(typeof dglRouteGate==="function"&&dglRouteGate())return}catch(e){}   /* 開發者 11/13 平日體力：定軌力用完（化墨退場）後，人間的頁先關著、回星槎歇息（m/07dgl-stamina.js） */
  try{if(typeof fcmBootGo==="function"&&fcmBootGo())return}catch(e){}   /* 評比循環第 12 輪 X10 中斷恢復：這個分頁第一次打開、網址是首頁、6 小時內在對局／解題中被打斷（切背景、關分頁）＝直接回那一盤（m/07fm-focus.js） */
  /* 意見回饋 607：換頁時把上一頁的視窗（結果視窗等）一起關掉；ROUTE_N 讓殺棋動畫後才要出來的視窗知道畫面換了 */
  ROUTE_N++;document.querySelectorAll(".modal:not(.keep),.kjfx").forEach(m=>m.remove());   /* W121：換頁時正在播的開局特效（.kjfx）也拿掉，不留在下一頁 */
  try{storyEraSync()}catch(e){}   /* 意見回饋 610：故事線自動換朝代 */
  closeSheet();if(screen&&screen.stop)screen.stop();screen=null;PARK_OFF=false;PARK_J=null;PARK_LK=false;
  const v=$("#view");v.className="view";v.innerHTML="";v.scrollTop=0;
  if(window.XQ&&XQ.parseConnect&&location.hash.startsWith("#connect=")){XQ.parseConnect();route();if(!myName())setTimeout(()=>nameSheet(true),500);return}   // 離線版：掃 QR code 帶來的連線資訊
  const h=location.hash.replace(/^#/,"")||"/",p=h.split("/").filter(Boolean).map(routeSeg);   /* 12/17 W346（PA099）：截斷在 % 編碼中間的分享網址不能讓整個路由丟 URIError，解不開的那一段照原字交給各頁自己判斷「網址不完整」 */
  if(OFF&&window.XQNet&&XQNet.finished()&&p[0]!=="pvp")XQNet.leave();
  if(REVIEW_BACK&&p[0]!=="db"&&navKey(location.hash)!==navKey(REVIEW_BACK.h))REVIEW_BACK=null;   /* 意見回饋 607：看完報告沒有回到那盤棋，就不再留著「回來不要開新局」的記號 */
  if(OFF&&typeof preGate==="function"&&preGate(p))return;   /* 回饋 845（開發者 11/9 選：折衷先載）：這頁要的圖還沒下載到，先蓋水墨等待畫面、優先下載，好了再進（09b-preload.js） */
  if(!p.length)return screen=Home(v);
  if(p[0]==="hub"&&(p[1]==="battle"||p[1]==="learn"))return screen=Home(v,p[1]);
  if(p[0]==="camp")return screen=Camp(v,p[1]?+p[1]:0);
  if(p[0]==="theme")return screen=Theme(v,p[1]?routeSeg(p[1]):"");
  if(p[0]==="play"){navReplace("#/");return}   // 舊的「對弈」頁已經併進首頁
  if(p[0]==="cpu")return screen=CpuGame(v,false,"cpu");
  if(p[0]==="arena")return screen=CpuGame(v,false,"arena");   /* 意見回饋 413：朝代擂台自己一個網址 */
  if(p[0]==="join"&&/^[rb]$/.test(p[1]||"")){store.set("pvpSeat",p[1]);if(OFF)XQ.setPvpOnline(true);navReplace("#/pvp");return}
  /* 回饋 840（開發者 11/9「重新開放」同機對戰）：同一支手機兩人輪流下開放給所有人（入口＝對戰頁茶樓左邊房間下面那張放棋盒的桌子「👥 同桌對弈」）；
     電腦連線、選邊（seatSheet）仍只在開發者模式 */
  if(p[0]==="pvp")return screen=PvpGame(v);
  if(p[0]==="ouyu"&&typeof OuyuPage==="function")return screen=OuyuPage(v,p.slice(1));   /* 開發者 11/10：偶遇求助角色的解題頁 #/ouyu/<誰>/<題號>（m/07w5-ouyu.js） */
  if(p[0]==="coop"&&typeof CoopPage==="function"){try{return screen=CoopPage(v,p.slice(1))}catch(e){if(e instanceof ReferenceError&&!route.tdz){route.tdz=1;setTimeout(()=>{route.tdz=0;route()},0);return}throw e}}   /* 11/17 第 20 輪 D N1（P0）：冷開或重新整理 #/coop 時第一次 route() 比 07q2 的 const COOP_DESK_ON 早跑，丟 ReferenceError 整個 App 停在載入失敗（英文介面連字典都沒載）；照 #/daily 的做法等整支程式跑完再排一次 */   /* 開發者 11/9：合作殘譜（同桌 #/coop、殘篇閣 #/coop/lobby；m/07q2-coop.js） */
  if(p[0]==="lobby")return screen=Lobby(v);
  if(p[0]==="club"&&typeof ClubPage==="function"){try{return screen=ClubPage(v,p.slice(1))}catch(e){if(e instanceof ReferenceError&&!route.tdz){route.tdz=1;setTimeout(()=>{route.tdz=0;route()},0);return}throw e}}   /* W520 棋社（m/07clb-club.js）；冷開 #/club 時常數還沒初始化，照 #/coop 等整支程式跑完再排一次 */
  if(p[0]==="guanxing"&&typeof GxtPage==="function")return screen=GxtPage(v);   /* 開發者 11/13：觀星臺＝黑洞玩法總入口（07gxt-guanxing.js） */
  if(p[0]==="ximarket"&&typeof XsmPage==="function")return screen=XsmPage(v,p[1]||"");   /* 開發者 11/13：西市（#/ximarket）、聽雨茶坊（#/ximarket/tea）（07xsm-ximarket.js） */
  if(p[0]==="cpuroom"&&typeof CpuRoom==="function")return screen=CpuRoom(v);   /* 11/10 開發者：挑戰電腦的雅間（07z5-cpuroom.js） */
  if(p[0]==="simul"&&typeof SimulPage==="function")return screen=SimulPage(v);   /* 開發者 11/11 hspx：車輪戰（m/08s-simul.js） */
  if(p[0]==="lesson"&&typeof LsnPage==="function")return screen=LsnPage(v,p[1]||"");   /* ChatGPT 改善單 I01（開發者 11/11）：棋理體驗 #/lesson/<站>（m/07z7-lesson.js） */
  if(p[0]==="jianghu"&&p[1]==="hall"&&typeof JhHall==="function")return screen=JhHall(v,p[2]);   /* W48 十派門內場景（開發者 11/21，m/07z9b-jianghu.js） */
  if(p[0]==="jianghu"&&typeof Jianghu==="function")return screen=Jianghu(v);   /* 十州棋館：門派江湖長卷（開發者 11/18，m/07z9b-jianghu.js） */
  if(p[0]==="school"&&typeof OscPage==="function")return screen=OscPage(v,p[1]||"",p[2]||"");   /* 開局門派（開發者 11/18，m/07z9-school.js）：#/school 總覽、#/school/<角色> 修行頁、#/school/<角色>/<課> 上課 */
  if(p[0]==="lab"&&p[1]==="grab"&&typeof GrbLab==="function")return screen=GrbLab(v);   /* ChatGPT 改善單 I02：先吃子還是先解圍小實驗（m/07z8-grablab.js） */
  if(p[0]==="lab"&&p[1]==="guopu"&&typeof GpbPage==="function")return screen=GpbPage(v);   /* W216 古譜補半頁：《適情雅趣》第 165 局〈遇水疊橋〉遮後 3 步讓玩家補（m/07z8b-guopu.js） */
  if(p[0]==="cup")return screen=CupPage(v);   /* 意見回饋 635：千秋盃 */
  if(p[0]==="watch"){if(p[1]==="ai"){let dv=false;try{dv=!!(DEVREMOTE()||DEVTOOLS())}catch(e){}if(OFF&&!dv){navReplace("#/");return}return screen=Watch(v)}navReplace("#/lobby");return}   /* 意見回饋 290：觀戰併進線上大廳 */   /* 11/17 E 第 29 輪 R29-5：離線版（App、網站）一般玩家直接打 #/watch/ai 會看到「電腦上的 GPT 和 Claude」和裁判程式 --tunnel 說明 → 導回首頁（比照 #/fbadmin）；開發者（DEVTOOLS 或已連上電腦）照舊 */
  if(p[0]==="stats")return screen=Stats(v);
  if(p[0]==="weekly")return screen=Weekly(v);   /* 開發者 11/8 核准：家長學習週報（m/04c-weekly.js） */
  if(p[0]==="codex"&&typeof Codex==="function"){store.set("dbReturn",null);return screen=Codex(v)}   /* Gemini 評估 11/8（開發者核准）：千秋大百科（m/07i-codex.js） */
  if(p[0]==="redo"&&p[1]==="play")return screen=CpuGame(v,true);
  if(p[0]==="redo")return screen=Redo(v);
  if(p[0]==="openings")return screen=Openings(v);
  if(p[0]==="garage"){navReplace("#/");return}   /* 開發者 11/11：車庫整個拿掉，舊連結回首頁 */
  if(p[0]==="settings")return screen=Settings(v);
  if(p[0]==="fbadmin"){if(typeof xqNat==="function"&&xqNat()){navReplace("#/");return}return screen=FbAdmin(v)}   /* 11/17 iMac 測試員 G：意見回饋管理頁原生 App 一律擋掉（回首頁）；網頁版照舊（一般介面本來就沒有入口） */
  if(p[0]==="quiz")return screen=Quiz(v);
  if(p[0]==="guess")return screen=Guess(v);
  if(/^pz(\?|$)/.test(p[0]||"")&&typeof CpzPlay==="function")return screen=CpzPlay(v,p[0]==="pz"?p[1]||"":"");   /* 12/04 W322 自訂殘局題：#/pz?v=1&…＝解題、#/pz/make＝出題人走正解（m/10f-cpz.js） */
  if(/^tree(\?|$)/.test(p[0]||"")&&typeof OtrPage==="function")return screen=OtrPage(v);   /* 12/03 W321 開局樹 #/tree?fen=…（m/10e-otree.js） */
  if(/^pos(\?|$)/.test(p[0]||"")&&typeof PosRestore==="function")return screen=PosRestore(v,p[0]==="pos"?p[1]||"":"");   /* 11/11 ChatGPT 介面報告 P2：分享網址 #/pos?fen=…（m/10d-coach.js posRQuery） */   /* 評比第 4 輪：局面還原 #/pos（FEN、擺子）、#/pos/play 從局面和電腦下（m/10d-coach.js） */
  if(p[0]==="hw"&&typeof Homework==="function")return screen=Homework(v,p[1]||"",p[2]);   /* 評比第 3 輪 P17 教練作業：#/hw 出作業、#/hw/<編碼> 作業清單與成績、#/hw/<編碼>/<第幾題>（m/10d-coach.js） */
  if(p[0]==="daily"&&typeof DailyPage==="function"){try{return screen=DailyPage(v,p[1]||"",p[2]||"")}catch(e){if(e instanceof ReferenceError&&!route.tdz){route.tdz=1;setTimeout(()=>{route.tdz=0;route()},0);return}throw e}}   /* 11/13 第 15 輪證據包抓到：冷開分享連結 #/daily/<日期> 時，11-watch.js 檔尾第一次 route() 比 07dq 的 const DQ 早跑（還沒初始化就丟 ReferenceError，整個 App 停在載入失敗）；遇到就等整支程式跑完再排一次 */   /* 評比第 13 輪 F1 每日同題：#/daily 今天、#/daily/<日期>、#/daily/<日期>/play（m/07dq-daily.js） */
  if(p[0]==="canju"&&p[1]==="dq"&&!route.tdzDQ){try{void DQ.EPOCH}catch(e){if(e instanceof ReferenceError){route.tdzDQ=1;setTimeout(()=>route(),0);return}throw e}}   /* W323（12/03 Windows Claude 1 預驗 #410 抓到，P1）：全新分頁冷開每日同題解題網址 #/canju/dq/<日期>/<題號> 時，第一次 route() 比 07dq-daily.js 的 const DQ 早跑（CanjuPlay→dqXM→dqBad 讀 DQ.EPOCH 丟 ReferenceError，整個 App 停在載入失敗）；先摸一下 DQ，還沒初始化就等整支程式跑完再排一次（比照 #/daily、#/coop）。只重排一次（tdzDQ 不清），第二次照常走下一行，真的沒有 DQ 照樣丟錯 */
  if(p[0]==="canju")return screen=p[1]?CanjuPlay(v,routeSeg(p.slice(1).join("/"))):CanjuDaily(v);   /* 一盞茶殘局：今日茶單／解題 */
  if(p[0]==="xiaohan"&&typeof XiaohanPage==="function")return screen=XiaohanPage(v);   /* 意見回饋 658（D）：九九消寒圖（07e-garden2.js） */
  if(p[0]==="legend")return screen=LegendScene(v,routeSeg(p[1]||""));
  if(p[0]==="journey"&&p[1]==="play")return screen=CpuGame(v,false,"journey");   /* 意見回饋 413：石桌往事（雲河棋路、驛站、園子、守關）的對局頁 */
  if(p[0]==="journey")return screen=Journey(v,p[1]?routeSeg(p[1]):null);
  if(p[0]==="port"&&typeof Port==="function"){store.set("dbReturn",null);return screen=Port(v)}   /* 意見回饋 697（開發者 11/6 定案方案 B）：渡口＝每一朝的中心（07f-ship.js） */
  if(p[0]==="adventure"){store.set("dbReturn",null);return screen=typeof Voyage==="function"?Voyage(v):Adventure(v)}   /* 意見回饋 674：#/adventure 改成雲河星槎頁（07f-ship.js），舊網址照樣能用 */
  if(p[0]==="battle"&&typeof Battlefield==="function"){store.set("dbReturn",null);return screen=p[1]&&typeof BattleGo==="function"?BattleGo(v,p[1],p[2]):Battlefield(v)}   /* 意見回饋 725：古戰場・戰役題卡＋戰役地圖（07g-battle.js）；#/battle/<朝代>/<第幾張>＝守城、讓子的入口 */
  if(p[0]==="qqev"&&typeof QqEv==="function"){store.set("dbReturn",null);return screen=QqEv(v)}   /* 千秋穿梭突發事件的棋盤頁（07h-qqev.js） */
  if(p[0]==="ship"&&p[1]==="lv"&&typeof ShipLv==="function"){store.set("dbReturn",null);return screen=ShipLv(v,p[2]||"",p[3]||"",p[4]==="read")}   /* 星槎小關（關卡設計_第5-14章 元件 A）：#/ship/lv/<站>/<題號>[/read] */
  if(p[0]==="ship"&&p[1]==="pz"&&typeof ShipPz==="function"){store.set("dbReturn",null);return screen=ShipPz(v)}   /* 意見回饋 709：千秋殘局獨立一頁 */
  if(p[0]==="ship"&&typeof SHIP_PG!=="undefined"&&Object.prototype.hasOwnProperty.call(SHIP_PG,p[1])){store.set("dbReturn",null);return screen=SHIP_PG[p[1]](v)}   /* 意見回饋 709：這站棋理、書架、行囊、起航各一頁（07f-ship.js） */
  if(p[0]==="ship"&&p[1]==="read"&&typeof ShipRead==="function"){store.set("dbReturn",null);return screen=ShipRead(v,p[2]||"",p[3]||"")}   /* 意見回饋 685：《雲河七星》正文（07f-ship.js）：#/ship/read＝書架合集、#/ship/read/<站>[/mark|/after] */
  if(p[0]==="shelf"){store.set("dbReturn",null);const b=p[1]==="2"&&(book1Done()||(typeof DEVUNLOCK==="function"&&DEVUNLOCK()))?2:1;if(p[1]!==String(b)){navReplace("#/shelf/"+b);return}store.set("legBook",b);return screen=p[2]&&typeof BookChapter==="function"?BookChapter(v,b,p[2],p[3]||""):Adventure(v)}   /* 意見回饋 735 第二期：#/shelf/<集>/<回>[/game]＝一回一頁 */   /* 意見回饋 674：星槎書架上的兩本書；第二集照舊要第一集 36 關都過 */
  if(p[0]==="profile"||p[0]==="me"){screen=Me(v);if(p[1]==="relics"&&typeof relicBook==="function"){const h=location.hash;setTimeout(()=>{if(location.hash===h)relicBook()},120)}return screen}   /* 意見回饋 536：棋童資料併進「我的角色」；644：#/me/relics 直接打開珍品冊（藏局解完、問小帥都帶到這裡） */
  if(p[0]==="terms")return screen=Terms(v,p[1]);
  // AI 對局在開發者的電腦上，要連上電腦才看得到；一般玩家（或連線已被清掉）從舊連結進來時說明清楚，不要卡在「載入中」（意見回饋 135）
  if((p[0]==="db"&&p[1]==="ai"||p[0]==="watch"&&p[1]==="ai")&&OFF&&!DEVREMOTE()){setTop("AI 對局","#/");setTabs(false);
    v.innerHTML='<div class="home"><div class="card" style="text-align:center;line-height:1.8"><div style="font-size:40px">📺</div><b>這個頁面目前不開放</b><br><span class="muted">其他棋譜都在「📚 棋譜」裡。</span><div class="row" style="gap:8px;margin-top:12px;justify-content:center"><button class="btn" id="g1">📚 去棋譜</button><button class="btn ghost" id="g2">回首頁</button></div></div></div>';
    (v.querySelector("#g1")||{}).onclick=()=>location.hash="#/db";(v.querySelector("#g2")||{}).onclick=()=>location.hash="#/";return screen={}}
  if(p[0]==="db"&&p.length>=3)return screen=Viewer(v,p[1],p.slice(2).join("/"));
  if(p[0]==="db")return screen=Library(v,p[1]);
  screen=Home(v)}
window.addEventListener("hashchange",route);
// 線上版（手機用電腦給的網址打開）：第一次進來請取名字
if(!window.XQ_OFFLINE&&!/^(localhost|127\.|\[::1\])/.test(location.hostname)&&!myName()&&store.get("onboard1",false))setTimeout(()=>nameSheet(true),800);   /* 意見回饋 491：還沒選角色的人，名字在選角色畫面一起取 */
if(window.XQ_OFFLINE&&!myName()&&!store.get("nameAsked",false)&&store.get("onboard1",false))setTimeout(()=>{if(myName()||document.querySelector("#sheet"))return;store.set("nameAsked",true);nameSheet(true)},1500);
function poller(fn,ms){let on=true,t=null;const tick=async()=>{if(!on)return;try{await fn()}catch(e){}if(on)t=setTimeout(tick,typeof ms==="function"?ms():ms)};tick();return()=>{on=false;clearTimeout(t)}}

// ================= 離線版專用：連線、引擎下載 =================
async function appVer(){try{const k=(await caches.keys()).filter(x=>x.startsWith("xqlab-app-")).pop();return k?k.slice(10):null}catch(e){return null}}
async function netVer(){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);
  try{
    const response=await fetch("sw.js",{cache:"no-store",signal:abort.signal});
    if(!response.ok)return null;
    return ((await response.text()).match(/VERSION="([\w-]+)"/)||[])[1]||null;
  }catch(e){return null}finally{clearTimeout(timer)}
}
const OFF=!!window.XQ_OFFLINE;
// 獎勵模式（贏棋換車）：意見回饋 144 關掉，開發者 11/11「刪除我的車庫」整個拿掉
try{store.del?store.del("cpuCar"):localStorage.removeItem("xq_cpuCar")}catch(e){}
// iPhone 從主畫面打開（全螢幕）時，頂部列要讓開狀態列（時間、電池）。
// 有些 iOS 版本讀不到安全區（算成 0），標題就會跑到狀態列底下、被模糊效果蓋住；這時依螢幕高度補上狀態列高度。
(function fixTop(){try{const sa=matchMedia("(display-mode: standalone)").matches||navigator.standalone;if(!sa)return;
  const pr=document.createElement("div");pr.style.cssText="position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden";document.body.append(pr);
  const got=pr.getBoundingClientRect().height;pr.remove();
  const full=Math.abs(innerHeight-window.screen.height)<2;   // 內容從螢幕最頂端開始（在狀態列底下）
  if(got<10&&full){const h=window.screen.height;document.documentElement.style.setProperty("--safeT",(h>=852?59:h>=812?47:20)+"px")}
  // 新版 iOS 的主畫面 App 有時把可用高度少算一個狀態列（底部露出一條空白）：把空白塗成分頁列的顏色，並拿掉分頁列底部原本留給橫條的空間
  const gap=()=>{const port=innerHeight>innerWidth,W=window.screen,sh=port?Math.max(W.width,W.height):Math.min(W.width,W.height),g=sh-innerHeight,R=document.documentElement;
    if(g>20&&g<110){R.classList.add("gapfix");R.style.setProperty("--safeB","0px")}else{R.classList.remove("gapfix");R.style.removeProperty("--safeB")}};
  gap();addEventListener("resize",()=>setTimeout(gap,300));
  /* hspx 第 1035 列（開發者 11/12）：轉橫再轉直回不去。iPhone 轉向後 innerHeight 要一陣子才更新，只量一次會量到轉一半的值，所以轉向後分幾次重量 */
  const again=()=>[0,150,400,800,1500].forEach(t=>setTimeout(gap,t));addEventListener("orientationchange",again);try{if(window.visualViewport)visualViewport.addEventListener("resize",()=>setTimeout(gap,120))}catch(e){}}catch(e){}})();
/* hspx 第 1035 列：很多頁面只在 resize 當下量一次大小（首頁場景、雅間、古戰場、星槎地圖、3D 園子…），iPhone 轉向後尺寸晚到就量錯；轉向後再補發幾次 resize，讓每一頁用穩定後的尺寸重算 */
addEventListener("orientationchange",()=>[150,400,800,1500].forEach(t=>setTimeout(()=>{try{dispatchEvent(new Event("resize"))}catch(e){}},t)));
/* hspx 第 1035 列：轉回直向時把橫向留下的左右捲動歸零 */
addEventListener("orientationchange",()=>[150,500,1000].forEach(t=>setTimeout(()=>{try{if(innerHeight>innerWidth){const se=document.scrollingElement||document.documentElement;if(se.scrollLeft)se.scrollLeft=0;if(window.scrollX)window.scrollTo(0,window.scrollY)}}catch(e){}},t)));
if(OFF&&!xqNat()&&"serviceWorker" in navigator){
  // 註冊 service worker；第一次要重新整理一次，多執行緒（跨來源隔離）才會生效
  /* 開發者決定（Gemini 效能審閱 P0-2）：等 service worker 真的就緒、接管這一頁再看；還沒有跨來源隔離（多執行緒引擎開不起來）就自動重整，同一次打開最多兩次 */
  /* 11/13 Android 舊 WebView：原生 App（UA 帶 XQQianqiuApp/）的隔離靠 App 原生碼、不靠 sw.js，重整不會好，所以不自動重整（改跳下面的降級提示） */
  navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(()=>{
    const n=+(sessionStorage.getItem("xqReload")||0);if(self.crossOriginIsolated||n>=2||/XQQianqiuApp\//.test(navigator.userAgent))return;
    const go=()=>{if(typeof rlgHold==="function"&&rlgHold())return setTimeout(go,3000);sessionStorage.setItem("xqReload",String(n+1));try{if((typeof TITLE!=="undefined"&&TITLE)||(typeof journey==="function"&&!journey()))sessionStorage.removeItem("xqTitleShown")}catch(e){}   /* 11/17 第 8 輪 B N8-1：新玩家第一次開網頁，隔離重整前開頭畫面已記 xqTitleShown，重整後就略過開頭畫面和新手練習；開頭畫面還開著或還沒有旅程就拿掉記號 */
    if(typeof rlgPrep==="function")rlgPrep("coi");location.reload()};   /* 11/13 開發者 P1：對局剛結束、結果視窗開著、殺棋特效中不重整（02r-reloadguard.js） */
    if(navigator.serviceWorker.controller)setTimeout(go,n?800:0);else navigator.serviceWorker.addEventListener("controllerchange",go,{once:true})}).catch(()=>{});
  // 先用網路版號判斷有無新版。下載完成與 Worker 接管是不同階段。
  const hadCtl=!!navigator.serviceWorker.controller;
  const build=String(window.XQ_BUILD||"");
  const newer=v=>/^\d{8}-\d{4}$/.test(v)&&/^\d{8}-\d{4}$/.test(build)&&v>build;
  let lastChk=0,checking=false,updating=false,available="",shownV="",deferredTimer=0,pending=false,reloadTimer=0,accepted="";
  async function chk(force){
    if(checking||(!force&&Date.now()-lastChk<30000))return;
    checking=true;lastChk=Date.now();
    try{
      const reg=await navigator.serviceWorker.getRegistration();
      // 先看到新版就能通知。Worker 更新在背景進行，不阻塞通知。
      if(reg&&navigator.serviceWorker.controller)reg.update().catch(()=>{});
      const latest=await netVer();
      if(newer(latest)&&navigator.serviceWorker.controller)notifyNew(latest);
    }catch(e){}finally{checking=false}
  }
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){chk();showUpdate()}});
  setTimeout(()=>chk(true),3000);
  setInterval(()=>{if(!document.hidden)chk(true)},5*60000);
  const inGame=(h)=>/^#\/(cpu|arena|pvp|quiz|watch|journey\/play|redo\/play)(\/|$)|^#\/battle\/[a-z]+\/\d+|^#\/canju\/.+|^#\/theme\/.+/.test(h==null?location.hash:h);   /* 11/9 開發者：古戰場「攔截」守城局下到一半跳更新、按了就結束；古戰場、殘局、主題訓練的對局頁也算在下棋，更新視窗等離開再跳 */
  const fmtV=x=>!x?"":/^\d{8}-\d{4}$/.test(x)?`${x.slice(0,4)}/${x.slice(4,6)}/${x.slice(6,8)} ${x.slice(9,11)}:${x.slice(11,13)}`:x.slice(0,8);
  /* 意見回饋 593：更新時看得到進度（第幾個檔／共幾個＋進度條），慢的時候老實說還在下載；套用後重新打開會跳「已更新到新版」 */
  let updT=null;const updBox=()=>{if(updT&&updT.isConnected)return updT;updT=document.createElement("div");updT.className="toast";updT.style.cssText="min-width:230px;z-index:310";
    updT.innerHTML='<div class="ut">⬇ 正在下載新版…</div><div style="margin-top:6px;height:5px;border-radius:3px;background:#fff3;overflow:hidden"><i style="display:block;height:100%;width:3%;background:#E9C46A;transition:width .25s"></i></div>';document.body.append(updT);return updT};
  const updSay=(t,p)=>{const b=updBox();b.querySelector(".ut").textContent=t;if(p!=null)b.querySelector("i").style.width=Math.max(3,Math.min(100,p))+"%"};
  navigator.serviceWorker.addEventListener("message",e=>{const m=e.data&&e.data.xqUpd;if(!m||!updating)return;const[g,n]=m;updSay(`⬇ 正在下載新版　${g}／${n}`,g/n*95)});
  const markDone=()=>{try{localStorage.setItem("xqUpdDone",String(Date.now()))}catch(e){}try{localStorage.setItem("xqUpdBack",JSON.stringify({t:Date.now(),h:location.hash||""}));sessionStorage.setItem("xqTitleShown","1")}catch(e){}};   /* 11/16 開發者「App 更新的時候，不要跳到 App 關掉後開啟的第一個畫面」（選單「只管更新」）：記下這是更新重載＋當下頁面，05b saveBoot 看到就不出開頭畫面、回原頁（iPhone 主畫面 App 重載時 sessionStorage 有時會被清，所以另存 localStorage） */
  try{const d=+(localStorage.getItem("xqUpdDone")||0);if(d){localStorage.removeItem("xqUpdDone");if(Date.now()-d<120000){let w=0;const sh=async()=>{if(document.querySelector("#preov")&&++w<200)return setTimeout(sh,300);const v=fmtV(await appVer());
    const t=document.createElement("div");t.className="toast";t.style.zIndex="310";t.textContent="✓ 已更新到新版"+(v?"（"+v+"）":"")+"，可以繼續用了";document.body.append(t);setTimeout(()=>t.remove(),5000)};setTimeout(sh,600)}}}catch(e){}
  const typed=()=>[...document.querySelectorAll("textarea,input[type=text],input:not([type])")].some(x=>x.offsetParent&&String(x.value||"").trim());
  const busyNow=()=>inGame()||/^#\/(feedback|canju|battle|theme|cup|legend|lobby|adventure|redo|exam|today)(\/|$)/.test(location.hash)||typed()||!!document.querySelector("#sheet.show,.travel,.walkc")||/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||"")||(typeof rlgHold==="function"&&rlgHold());
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  // 核對目前接管頁面的 Worker 版號。等候中的快取不可當成已套用。
  function controllerVersion(){
    const worker=navigator.serviceWorker.controller;
    if(!worker)return Promise.resolve("");
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value)};
      const timer=setTimeout(()=>finish(""),2000);
      channel.port1.onmessage=e=>finish(worker===navigator.serviceWorker.controller?String(e.data?.xqVersion||""):"");
      try{worker.postMessage({xqGetVersion:true},[channel.port2])}catch(e){finish("")}
    });
  }
  function applyUpdate(){
    if(!pending||reloadTimer||busyNow()||document.hidden||document.querySelector(".modal"))return;
    reloadTimer=setTimeout(()=>{
      reloadTimer=0;
      if(!pending||busyNow()||document.hidden||document.querySelector(".modal"))return;
      pending=false;markDone();
      if(typeof rlgPrep==="function")rlgPrep("upd");
      location.reload();
    },900);
  }
  async function doUpdate(target){
    if(updating||pending)return;
    accepted=target;updating=true;updSay("⬇ 正在準備新版…",3);
    const tt=updT,deadline=Date.now()+90000;
    let ready=false,lastWaiting=null;
    try{
      const reg=await navigator.serviceWorker.getRegistration();
      if(reg){
        if(!reg.installing&&!reg.waiting)reg.update().catch(()=>{});
        while(Date.now()<deadline){
          if(reg.waiting&&reg.waiting!==lastWaiting){
            lastWaiting=reg.waiting;lastWaiting.postMessage({xqActivate:true});
          }
          const active=await controllerVersion();
          if(newer(active)&&active>=target){ready=true;break}
          await pause(600);
        }
      }
    }catch(e){}
    updating=false;
    if(!ready){
      updSay("還在等新版接管，準備完成後會套用。");
      setTimeout(()=>tt.remove(),5000);
      return;
    }
    markReady();
  }
  function markReady(){
    if(pending)return;
    accepted="";pending=true;
    const tt=updBox();
    updSay(busyNow()?"✓ 新版下載好了，離開目前操作後會套用":"✓ 新版下載好了，正在套用…",100);
    applyUpdate();setTimeout(()=>tt.remove(),5000);
  }
  function showUpdate(){
    if(updating||pending||accepted||!newer(available)||available<=shownV)return;
    if(document.hidden||busyNow()||document.querySelector(".modal,#preov")||Date.now()<MODAL_HOLD){
      if(!deferredTimer)deferredTimer=setTimeout(()=>{deferredTimer=0;showUpdate()},4000);
      return;
    }
    const target=available, v=fmtV(target);
    shownV=target;vibrate([20,40,20]);
    let note=updateNote;
    try{if(!(typeof DEVTOOLS==="function"&&DEVTOOLS()))note=""}catch(e){note=""}
    modal(`<div class="em">🆕</div><h2>有新版本</h2>${note?`<p style="text-align:left;white-space:pre-wrap">${esc(note)}</p>`:""}<p class="muted">版本 ${esc(v)}<br>可以先在背景準備新版，等你離開目前操作再套用。戰績、棋譜和設定會保留。</p>`,[["背景更新",()=>doUpdate(target)],["稍後",()=>{},true]],"keep");
  }
  let updateNote="";
  function notifyNew(nv,note){
    if(!newer(nv)||nv<available)return;
    if(nv>available){available=nv;updateNote=note||""}
    else if(note)updateNote=note;
    showUpdate();
  }
  addEventListener("hashchange",()=>{showUpdate();applyUpdate()});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)applyUpdate()});
  window.XQ_notifyNew=notifyNew;
  window.XQ_checkUpdate=async()=>{
    chk(true);
    const n=await netVer(),a=build||await appVer();
    if(newer(n)){if(!updating&&!pending)accepted="";shownV="";notifyNew(n)}
    return {a,n};
  };
  if(hadCtl)navigator.serviceWorker.addEventListener("controllerchange",async()=>{
    if(updating)return;
    if(accepted){
      const active=await controllerVersion();
      if(newer(active)&&active>=accepted){markReady();return}
    }
    chk(true);
  });
}
/* 11/13 Android 舊 WebView 降級提示：原生 App 沒有跨來源隔離或 SharedArrayBuffer＝手機的 Android System WebView 太舊（模擬器的 WebView 133 就是），電腦棋手（多執行緒 Pikafish）一定載不起來。
   不重整、跳一次說明：要更新哪個 App、哪些功能照樣能用；引擎的下載、載入、搜尋都直接回這句（不再說「關掉重開」，也不白抓 48 MB 引擎檔）。只在原生 App 判斷，網頁版不受影響 */
/* 11/18 第 33 輪觀察（測試員：Service Worker 沒裝好、沒有跨來源隔離時，跟電腦下棋電腦一直不走，只在 console 寫「[engine] 瀏覽器還沒開啟多執行緒模式」）：
   網頁版（不是原生 App；原生在下面 NATIVE_OLDWV 另外講）輪到電腦走、卻沒有多執行緒模式 → 跳一次清楚的說明，給「重新整理」。
   第一次打開會自己重整一兩次（上面 xqReload）：還沒試完、開 App 不到 15 秒先不說（每 3 秒再看一次）；不支援 Service Worker 的瀏覽器直接說。一次打開只說一次（sessionStorage xqCoiWarn） */
let COI_ST=null,COI_T=0;
const COI_TXT="電腦棋手需要瀏覽器的「多執行緒模式」才能下棋，這次沒有開成功（背景的 Service Worker 沒有裝好）。請重新整理這一頁；還是不行，請換用最新版的 Chrome、Safari 或 Edge 再打開";
function coiNeed(o){return!!(o&&o.web&&!o.coi&&o.st&&o.st.engine&&!o.st.result&&o.st.turn&&o.st.turn!==o.st.human&&!o.said)}   /* 純判斷：這時候要不要說（測試用） */
function coiWarn(st){try{COI_ST=st||COI_ST;if(!OFF)return;const o={web:!/XQQianqiuApp\//.test(navigator.userAgent),coi:!!self.crossOriginIsolated&&typeof SharedArrayBuffer!=="undefined",st:COI_ST,said:!!sessionStorage.getItem("xqCoiWarn")};if(!coiNeed(o))return;
  const n=+(sessionStorage.getItem("xqReload")||0),sw="serviceWorker" in navigator;
  if(sw&&n<2&&performance.now()<15000){if(!COI_T)COI_T=setTimeout(()=>{COI_T=0;coiWarn()},3000);return}
  if(document.querySelector(".modal,#sheet.show,#preov")){if(!COI_T)COI_T=setTimeout(()=>{COI_T=0;coiWarn()},3000);return}
  sessionStorage.setItem("xqCoiWarn","1");try{console.warn("[engine] 沒有多執行緒模式（crossOriginIsolated＝false），電腦棋手不能下")}catch(e){}
  modal(`<div class="em">⚙️</div><h2>電腦棋手還不能下</h2><p style="text-align:left">${esc(COI_TXT)}。</p><p class="muted" style="text-align:left">現在照樣能用：同桌對弈、殘局、古譜與大師對局、測驗、線上對弈。</p>`,[["🔄 重新整理",()=>{try{sessionStorage.removeItem("xqReload")}catch(e){}if(typeof rlgPrep==="function")rlgPrep("coi");location.reload()}],["先不用",null,true]])}catch(e){}}
const NATIVE_IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
/* 11/17 第 18 輪複驗（測試員 E E-7）：iOS 上真正會失敗的多半是 App 內建的本機伺服器沒把跨來源隔離的標頭送出來（不是 iOS 太舊），原本「iOS 太舊，請更新 iOS」＋「目前的 WebView 版本」會誤導 → iOS 改說「沒有啟動成功，請重新開啟；一直失敗再更新 iOS 或聯絡我們」，不顯示 WebView 版本；Android 照舊 */
const NATIVE_OLDWV=NATIVE_IOS?"電腦棋手沒有啟動成功，請把 App 完全關掉再重新開啟；若一直失敗，請更新 iOS 或聯絡我們":"這支手機的 Android System WebView 版本太舊，電腦棋手無法運作；請到 Play 商店更新「Android System WebView」或「Chrome」";   /* 11/17 App Store 審查（指南 2.3.10）：iOS 原生 App 萬一沒有跨來源隔離，說 iOS 的話，不提 Android、Play 商店 */
/* W253（12/2）：App 的 WebView 開 PR 預覽站（*.xiangqi-pr-preview.pages.dev）一開就跳「WebView 版本太舊」，其實 WebView 不一定舊——
   App 只把自己的來源（Android 的 localhost〔https〕、iOS 的 localhost〔capacitor〕或 127.0.0.1 本機伺服器；這裡不寫完整網址，免得 foss-audit 當成外部網域）放進跨來源隔離允許清單、補隔離標頭（MainActivity／XQWebViewClient），
   別的網址在 App 的 WebView 裡本來就沒有多執行緒，跟 WebView 新舊無關；原生版也不註冊 sw.js（xqNat），網頁版那套標頭補不上。
   nwvKind 純判斷：site＝不是 App 內建頁面（不跳視窗，只在 console 說明、引擎失敗時給對的說法）；
   new＝Android 在 App 內建頁面、WebView 主版本已到確定支援允許清單的 154（data/docs/android.md：133 不支援、154 驗過可以）卻沒有隔離＝不是太舊，改說「沒有啟動成功」；
   modal＝照舊跳原本的說明（iOS、或 WebView 低於 154）。判斷「太舊」看版本號，不只看引擎有沒有啟動 */
const NWV_OK=154,NWV_SITE="這個網址不是 App 內建的頁面（例如 PR 預覽站），App 只替內建頁面開多執行緒，電腦棋手在這裡不能用；要驗電腦棋手請用 Chrome 開這個網址",NWV_FAIL="電腦棋手沒有啟動成功，請把 App 完全關掉再重新開啟；若一直失敗，請聯絡我們";
function nwvKind(ua,host,ios){if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(String(host==null?"localhost":host)))return"site";if(ios)return"modal";const v=+((String(ua||"").match(/Chrome\/(\d+)/)||[])[1]||0);return v>=NWV_OK?"new":"modal"}
function nwvNote(k){try{console.warn("[engine] "+(k==="site"?NWV_SITE:NWV_FAIL))}catch(e){}if(k==="new")toast("⚠ "+NWV_FAIL)}
if(OFF&&/XQQianqiuApp\//.test(navigator.userAgent)&&(!self.crossOriginIsolated||typeof SharedArrayBuffer==="undefined")){
  const NWV_K=nwvKind(navigator.userAgent,typeof location!=="undefined"&&location?location.hostname:null,NATIVE_IOS);
  if(window.XQEngine){const no=()=>Promise.reject(new Error(NWV_K==="site"?NWV_SITE:NWV_K==="new"?NWV_FAIL:NATIVE_OLDWV));XQEngine.load=no;XQEngine.search=no;XQEngine.prefetch=no}
  /* W92（11/24 Windows Claude 2 在 Android 16 模擬器 WebView 133 上發現）：Pikafish 是多執行緒版、要 SharedArrayBuffer，舊 WebView 沒有就載不起來。
     改成對局時先請備用的 Magellan（varengine，純 JS、不要多執行緒）走棋（local.js 看 XQ_ENG_FALLBACK）；棋力較弱，提示與棋局分析照舊要更新才能用 */
  try{window.XQ_ENG_FALLBACK=1}catch(e){}
  /* W324（12/03）：「這個版本不再跳出」記的鍵。原本只用 WebView 版號 wv，iOS 的 UA 沒有 Chrome/，wv 是空字串，跟 store 預設的空字串一比就成立，
     iOS 第一次失敗也只出吐司、完整說明永遠看不到。改成：iOS 用「iOS 系統版本／App 版號」，Android 用 WebView 版號（讀不到改用 App 版號）；鍵是空字串時不算按過 */
  const wv=(navigator.userAgent.match(/Chrome\/([\d.]+)/)||[])[1]||"",XB=typeof XQ_BUILD==="string"?XQ_BUILD:"",wvKey=NATIVE_IOS?"ios:"+((navigator.userAgent.match(/OS (\d+(?:_\d+)*) like Mac/)||[])[1]||"")+"/"+XB:wv||(XB?"b:"+XB:""),mute=!!wvKey&&store.get("oldWvMute","")===wvKey;let tries=0;
  const show=()=>{if(NWV_K!=="modal"){nwvNote(NWV_K);return}if(document.querySelector("#preov,.modal,#sheet.show")&&++tries<30)return setTimeout(show,3000);if(mute){toast("⚠ "+NATIVE_OLDWV);return}
    modal(`<div class="em">📱</div><h2>${NATIVE_IOS?"電腦棋手沒有啟動成功":"電腦棋手需要更新手機元件"}</h2><p style="text-align:left">${esc(NATIVE_OLDWV)}。</p><p class="muted" style="text-align:left">${NATIVE_IOS?"聯絡方式在設定房間「🔒 系統・隱私・家長」的「📮 聯絡與支援」。":"更新好以後，把 App 完全關掉再打開就能用。"}<br>現在照樣能用：同桌對弈（兩人在這支手機輪流下）、殘局、古譜與大師對局、測驗、線上對弈；挑戰電腦先改用備用的簡易棋手陪你下（棋力比較弱）。<br>${NATIVE_IOS?"要等電腦棋手啟動成功才能用":"要等更新才能用"}：完整棋力的電腦棋手、擂台、棋局分析與提示。</p>${wv&&!NATIVE_IOS?`<p class="muted">目前的 WebView 版本：${esc(wv)}</p>`:""}`,[["知道了",null],["這個版本不再跳出",()=>store.set("oldWvMute",wvKey),true]])};
  setTimeout(show,2500)}
if(OFF&&window.XQEngine){let bar=null;const NAT=typeof xqNat==="function"&&xqNat();
  XQEngine.onProgress((got,total)=>{if(!bar){keepAwake("engine",()=>!!bar);bar=document.createElement("div");bar.className="toast";if(/^#[/](cpu|arena|pvp|quiz|watch|journey[/]play|redo[/]play|legend)([/]|$)/.test(location.hash))bar.style.display="none";   /* QA P2-6：下棋、讀故事時不蓋引擎下載進度 */
  bar.style.bottom="auto";bar.style.top="calc(70px + var(--safeT))";document.body.append(bar);setTimeout(()=>{if(bar)bar.style.display="none"},1200)}
    const p=Math.round(got/total*100);bar.textContent=NAT?`準備 Pikafish 引擎 ${p}%`:`第一次使用：下載 Pikafish 引擎 ${p}%（${(got/1048576).toFixed(0)}／${(total/1048576).toFixed(0)} MB）`;
    if(got>=total){bar&&bar.remove();bar=null;if(!NAT)toast("✅ Pikafish 引擎下載完成")}})}   /* 11/17 iMac 測試員 H P2（準則 2.5.2 觀感）：原生 App 的引擎在安裝包裡、是從本機讀，不是下載 → 原生版進度寫「準備」、讀完不跳「下載完成」 */
function connectSheet(){const r=OFF&&XQ.remoteInfo();
  sheet("連線到電腦",b=>{b.innerHTML=`<p>連上電腦後可以：看 AI 對戰、請 Claude/GPT 講解、把特級大師與許銀川對局同步到手機。挑戰電腦、雙人對戰、古譜研究不需要連線。</p>
    <p class="muted">怎麼連：在電腦執行 <b>node xiangqi-referee.js --tunnel</b>，按下面「📷 掃描」對準電腦頁面上「📱 手機」的 QR code。只要掃過一次就好：電腦程式重開後網址雖然會換，App 會自己找到新網址。</p>
    <div class="card" id="cs">${r?"檢查連線中…":"目前沒有連線設定"}</div>
    <button class="btn" id="scan">📷 掃描電腦上的 QR code</button>
    <details style="margin:8px 0"><summary class="muted">掃不到？改貼上連結</summary>
      <div class="row" style="gap:6px;margin-top:6px"><input id="lk" placeholder="貼上 #connect=… 或 /m?k=… 的網址" style="flex:1;min-width:0;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:inherit"><button class="pill" id="lkGo">連線</button></div></details>
    ${r?'<button class="btn ghost" id="dc">取消連線設定</button>':""}`;
    b.querySelector("#scan").onclick=()=>scanQR(useLink);
    b.querySelector("#lkGo").onclick=()=>{if(!useLink(b.querySelector("#lk").value))toast("看不懂這個網址")};
    if(r){XQ.ping().then(ok=>{const c=b.querySelector("#cs");if(c)c.innerHTML=ok?`✅ 已連上電腦（我是 <b>${esc(myName()||"未取名")}</b>）<div class="muted" style="word-break:break-all">${esc(r.base)}</div><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="pill" id="who">👥 誰在線上</button><button class="pill" id="nmB">✏ 改名字</button><button class="pill" id="dq">📱 另一台裝置也連</button></div>`:`⚠ 連不到電腦（電腦程式可能關了，或網址已換）<div class="muted" style="word-break:break-all">${esc(r.base)}</div>`;
        const w=c&&c.querySelector("#who"),n=c&&c.querySelector("#nmB");if(w)w.onclick=whoSheet;if(n)n.onclick=()=>nameSheet(false);const q=c&&c.querySelector("#dq");if(q)q.onclick=()=>deviceQR(r.base,r.key)});
      b.querySelector("#dc").onclick=()=>{XQ.disconnect();closeSheet();toast("已取消連線設定");route()}}})}
// 把掃到／貼上的網址變成連線設定。看得懂三種：離線版 App 的 #connect=…（可帶 &seat=）、電腦手機版的 …/m?k=…、雙人對戰的 …/m?k=…#/join/r
function useLink(text){text=String(text||"").trim();let h=null;
  const i=text.indexOf("#connect=");if(i>=0)h=text.slice(i);
  else{let u;try{u=new URL(text)}catch(e){return false}const k=u.searchParams.get("k");if(!/^https:$/.test(u.protocol)||!k)return false;
    const seat=(u.hash.match(/#\/join\/([rb])/)||[])[1];h=`#connect=${encodeURIComponent(u.origin)}&k=${encodeURIComponent(k)}`+(seat?`&seat=${seat}`:"")}
  closeSheet();toast("連線中…");location.hash=h;return true}
// App 內的相機掃描（iPhone 加到主畫面的 App 用相機 App 掃會跳到 Safari，連線資料存不進 App，所以要在 App 裡掃）
async function scanQR(done){let stream=null,stop=false;
  const ov=document.createElement("div");ov.className="scanov";
  ov.innerHTML='<video playsinline muted></video><div class="scanbox"></div><div class="scantip">對準電腦上的 QR code</div><button class="btn ghost" id="sx">✕ 關閉</button>';
  document.body.append(ov);const vid=ov.querySelector("video");
  const end=()=>{stop=true;if(stream)stream.getTracks().forEach(t=>t.stop());ov.remove()};ov.querySelector("#sx").onclick=end;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false})}
  catch(e){end();return toast("沒辦法開相機："+(e.name==="NotAllowedError"?"請在設定裡允許這個 App 使用相機":e.message))}
  vid.srcObject=stream;await vid.play().catch(()=>{});
  let det=null;try{if("BarcodeDetector" in window)det=new BarcodeDetector({formats:["qr_code"]})}catch(e){}
  if(!det)try{await loadScript("jsQR.min.js")}catch(e){end();return toast(e.message)}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
  const tick=async()=>{if(stop)return;let txt=null;
    try{if(vid.readyState>=2){if(det){const r=await det.detect(vid);if(r[0])txt=r[0].rawValue}
      else{const w=vid.videoWidth,h=vid.videoHeight,sc=Math.min(1,640/Math.max(w,h));cv.width=w*sc|0;cv.height=h*sc|0;cx.drawImage(vid,0,0,cv.width,cv.height);
        const r=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:"dontInvert"});if(r)txt=r.data}}}catch(e){}
    if(txt){vibrate(30);end();if(!done(txt))toast("這不是連線用的 QR code");return}
    setTimeout(tick,150)};tick()}
async function homeStatus(box,tries){
  const r=XQ.remoteInfo(),ok=r?await XQ.ping():false,eng=await XQ.engineCached();
  if(!box.isConnected)return;
  // 連不上的話，停在首頁時每 5 秒再試（最多 6 次），連上就自動變綠燈
  if(r&&!ok&&(tries||0)<6)setTimeout(()=>{if(box.isConnected&&!document.hidden)homeStatus(box,(tries||0)+1)},5000);
  box.innerHTML=`<div class="row" style="justify-content:space-between"><span>${ok?"🟢 已連上電腦":r?"🟠 連不到電腦（離線使用中）":"⚪ 離線模式"}</span><span class="row" style="gap:6px">${r&&!ok?'<button class="pill" id="fBtn">忘記這台電腦</button>':""}<button class="pill" id="cBtn">${ok?"連線資訊":"怎麼連線"}</button></span></div>
    <div class="row" style="justify-content:space-between;margin-top:8px"><span>${eng?"✅ Pikafish 已在手機裡，可離線下棋與分析":"⬇ Pikafish 引擎還沒下載（約 48 MB）"}</span>${eng?"":'<button class="pill" id="eBtn">下載</button>'}</div>`;
  box.querySelector("#cBtn").onclick=connectSheet;
  const fb=box.querySelector("#fBtn");if(fb)fb.onclick=()=>confirmBox("不再連這台電腦？（之後要連，重新掃電腦上的 QR code）",()=>{XQ.disconnect();box.remove();toast("已經忘記這台電腦")},"忘記");
  const e=box.querySelector("#eBtn");if(e)e.onclick=()=>{e.disabled=true;e.textContent="下載中…";(XQEngine.prefetch||XQEngine.load)().then(()=>{toast("Pikafish 已下載，可以離線使用");homeStatus(box)}).catch(err=>{toast(err.message);e.disabled=false;e.textContent="下載"})}}

// 外觀自動下載：App 打開 3 秒後，把所有朝代的棋盤、棋子圖和字形抓下來並先解碼（約 2.8 MB，存在手機裡），第一次切換外觀才不會卡
const LOOK_IMGS=[];
{const k=store.get("sndStyle","wood");if(/^s\d\d$/.test(k))setTimeout(()=>loadSfx(k),1500)}
setTimeout(async()=>{await window.PRE_FIRST;if(typeof preOptWait==="function")await preOptWait();if(navigator.connection&&navigator.connection.saveData)return;   /* 評比第 17、18 輪第 5 項：選讀，等 App 在前景、閒置、不省流量（09b preOptWait） */   /* 回饋 845（開發者 11/9 選：折衷先載）：各朝棋盤、棋子的預覽等首批載完才抓，不跟首批搶網路 */
  const boards=[...new Set(Object.keys(BOARD_IMG).map(k=>BOARD_IMG_FILE[k]||k))],urls=[];
  for(const k of boards)urls.push(`data/boards/${k}.webp`);for(const k in PIECE_INK)for(const s of"rb")urls.push(`data/pieces/${k}-${s}.webp`);
  let i=0;const next=()=>{if(i>=urls.length){for(const k of GLY_ERAS)needGly(k,()=>{});return}
    const im=new Image();im.src=urls[i++];LOOK_IMGS.push(im);(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(next)};
  next();next()},3000);
// 特級大師對局（33 MB）自動下載：App 打開 20 秒後，沒下載過就在背景抓一次（存在手機裡，離線也能看）
if(OFF)setTimeout(async()=>{try{await window.PRE_FIRST;if(!navigator.onLine||(navigator.connection&&navigator.connection.saveData))return;const c=await caches.open("xqlab-data");   /* 回饋 845（開發者 11/9 選：折衷先載）：首批載完才開始抓 */
  if(await c.match(new URL("data/gmgames.json",location.href).href))return;if(window.PRE_ENG)await window.PRE_ENG.catch(()=>{});   /* 回饋 845：引擎（下棋要用）先下載完再抓大師對局 */
  if(typeof preOptWait==="function"){await preOptWait();if(await c.match(new URL("data/gmgames.json",location.href).href))return}   /* 評比第 17、18 輪第 5 項：大師對局（33 MB）是選讀，等 App 在前景、閒置、不省流量才抓 */
  await fetch("data/gmgames.json");}catch(e){}},20000);
// Pikafish 引擎自動下載：App 打開 5 秒後，沒下載過就在背景下載（約 48 MB，只要一次；開了「省數據模式」就不自動下載）
if(OFF&&window.XQEngine&&XQEngine.prefetch)setTimeout(async()=>{try{await window.PRE_FIRST;   /* 回饋 845（開發者 11/9 選：折衷先載）：首批載完才開始抓引擎（49 MB），不跟首批搶網路 */
  if(await XQ.engineCached()||!navigator.onLine||(navigator.connection&&navigator.connection.saveData))return;
  const pe=XQEngine.prefetch();window.PRE_ENG=pe.finally(()=>{window.PRE_ENG=null;if(typeof PRE!=="undefined"&&PRE.bgKick)PRE.bgKick(500)});   /* 回饋 845：引擎下載中，外觀的背景下載讓路（09b-preload.js preBg 只留 1 個） */
  await pe;toast("✅ Pikafish 引擎已自動下載完成，離線也能下棋");const h=document.querySelector("#hStatus");if(h&&h.isConnected)homeStatus(h)}catch(e){}},5000);
// 從背景切回 App：首頁的連線燈號重新檢查（手機網路要一點時間恢復，所以等一下再測）
// 一般玩家：只有「雙人對戰邀請」（帶 seat）的連線才留著；單純連電腦的連結（舊的分享網址）一律清掉，不會出現連不到電腦
if(OFF)setTimeout(()=>{const r0=XQ.remoteInfo&&XQ.remoteInfo();if(r0&&!r0.seat&&!DEVMODE())XQ.disconnect()},0);
if(OFF)setTimeout(()=>{const r=XQ.remoteInfo&&XQ.remoteInfo();if(!r||DEVMODE())return;
  XQ.ping().then(ok=>{if(!ok&&!(r.ok>Date.now()-3*864e5)&&Date.now()-(r.at||0)>864e5)XQ.disconnect()}).catch(()=>{})},8000);
if(OFF)document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const h=document.querySelector("#hStatus");if(h)setTimeout(()=>{if(h.isConnected)homeStatus(h)},1200)});
// ================= 我的名字、誰在線上 =================
function nameSheet(first){sheet(first?"👋 歡迎！取個名字吧":"我的名字",b=>{
  const sug=defaultName();if(first&&!myName())setMyName(sug);   // 意見回饋 181：先給預設名字，關掉不填也有名字
  b.innerHTML=`<p class="muted">${first?((()=>{try{return store.get("repOff",typeof setNat==="function"&&setNat())}catch(e){return false}})()?"其他棋友會看到這個名字（例如線上對戰時，對手看到的就是你）。玩家登記預設關閉；你在「設定 → 隱私」打開以後，名字和段位才會定期送給開發者。":"其他棋友會看到這個名字（例如線上對戰時，對手看到的就是你）。名字和段位也會定期送給開發者，詳見「設定 → 隱私」。"):"這個名字會顯示在線上大廳和對戰裡。"}</p>
    <input id="nm" maxlength="16" placeholder="${sug}" value="${esc(myName())}" style="width:100%;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;margin:4px 0 10px">
    <button class="btn" id="ok">確定</button>${first?'<button class="btn ghost" id="sk">先不要，用「'+sug+'」</button>':""}`;
  const save=n=>{setMyName(n);if(window.XQNet)XQNet.refresh();closeSheet();toast("你好，"+myName()+"！");api("/clients").catch(()=>{});route()};
  b.querySelector("#ok").onclick=()=>{const n=b.querySelector("#nm").value.trim();save(n||sug)};
  const sk=b.querySelector("#sk");if(sk)sk.onclick=()=>save(sug);
  setTimeout(()=>{const i=b.querySelector("#nm");if(i&&!first)i.focus()},300)})}
function whoSheet(){sheet("👥 誰在線上",async b=>{
  b.innerHTML=`<div class="row" style="justify-content:space-between"><span>我的名字：<b>${esc(myName()||"（還沒取）")}</b></span><button class="pill" id="ed">✏ 改名字</button></div><div id="wl" class="muted" style="margin-top:10px">讀取中…</div>`;
  b.querySelector("#ed").onclick=()=>{closeSheet();store.set("setTab","bot");store.set("setFocus","name");location.hash="#/settings"};
  try{const d=await api("/clients"),l=d.list||[];
    b.querySelector("#wl").innerHTML=l.length?`<p class="muted" style="margin:0 0 6px">最近 5 分鐘連到電腦的裝置：</p>`+l.map(c=>`<div class="card" style="padding:10px 12px;margin-bottom:6px"><b>${esc(c.name)}</b>${c.dev===d.me?' <span class="pill">我</span>':""}
      <div class="muted">${esc(c.kind)}・IP ${esc(c.ip)}・${c.via==="通道"?"外網":esc(c.via)}・${c.ago<20?"🟢 線上":Math.round(c.ago/60)+" 分鐘前"}</div></div>`).join(""):"目前沒有裝置連線"}
  catch(e){b.querySelector("#wl").textContent="⚠ "+e.message}})}

// ================= 線上大廳（不用電腦）：看誰在線上、邀請對戰、觀戰 =================
function Lobby(v){setTop("線上大廳",false,[["📤",shareSheet,"分享給朋友"]]);setTabs(true,"#/lobby");
  if(!OFF||!window.XQNet){v.innerHTML='<div class="pad"><div class="card">線上大廳要用安裝在手機上的 App（GitHub 版）。按右上角 📤 可以拿到網址。</div></div>';return{}}
  XQNet.start();if(!myName())setTimeout(()=>nameSheet(true),300);   /* QA P2-10：直接進大廳也能按「先不要」，用預設名字 */
  v.innerHTML='<div class="pad" id="lb"></div>';
  const ST={idle:"閒置中",playing:"對戰中",watching:"觀戰中",seeking:"🎲 正在找對手"};
  function paint(){const box=v.querySelector("#lb");if(!box)return;const ps=XQNet.people(),up=XQNet.status()==="up";
    /* 意見回饋 286：按「對局」分組——每盤列出雙方和誰在觀戰；閒著的棋友另外一區。觀戰過的對局不會再被藏起來 */
    const games={},watchers={};for(const p of ps)if(p.st==="playing"&&p.gid)(games[p.gid]=games[p.gid]||[]).push(p);
    for(const p of ps)if(p.st==="watching"&&p.gid)(watchers[p.gid]=watchers[p.gid]||[]).push(p);
    const free=ps.filter(p=>p.st!=="playing"&&!(p.st==="watching"&&p.gid&&games[p.gid]));
    box.innerHTML=`${up?"":'<div class="muted" style="text-align:center;margin:2px 0 4px">⏳ 連線到大廳中…</div>'}<!-- 意見回饋 527：「我是…／已進入大廳」小卡拿掉 -->
      ${XQNet.playing()?'<button class="btn" id="back" style="margin-top:10px">♟ 回到我進行中的對局</button>'
        :XQNet.seeking()?`<div class="card" style="margin-top:10px;text-align:center"><div style="font-size:30px">🎲</div><b>正在幫你找對手…</b><div class="muted">${XQNet.seekers()?`另外有 ${XQNet.seekers()} 人也在找，馬上配對`:"有人按「隨機配對」就會自動開始"}</div><button class="btn ghost" id="sk0" style="margin-top:8px">取消</button></div>`
        :'<button class="btn" id="sk1" style="margin-top:10px">🎲 隨機配對（自動找一位線上對手）</button>'}
      ${(()=>{const S=XQNet.cup&&XQNet.cup();if(!S)return"";const n=Math.min(16,(S.reg||[]).length),ph={reg:`報名中・${n}／16`,wait:"報名截止・週六點將",ck:"🥁 點將中！",play:"⚔ 比賽進行中",done:`🏆 擂主：${esc(S.champ?lbnShow(S.champ):"從缺")}`,off:"本週休賽"}[S.ph]||"";return`<button class="card row" id="cupE" style="width:100%;margin-top:10px;gap:10px;font:inherit;color:inherit;text-align:left;cursor:pointer"><span style="font-size:28px">🏯</span><span style="flex:1;min-width:0"><b>千秋盃${S.ed?` 第 ${S.ed} 屆`:""}</b><br><span class="muted" style="font-size:12.5px">每週六下午 16 強擂台・${ph}</span></span><span class="muted">›</span></button>`})()}
      ${(()=>{const G=XQNet.playing()&&XQNet.game(),pn=p=>`<span class="gc-p" data-p="${esc(p.id)}"><b>${esc(lbnShow(p))}</b>${cupBadge(p.id)}<small>${esc(XQNet.rankOf(p.pts))}</small></span>`,anyBot=ps.some(p=>isCloud(p.id));   /* 意見回饋 750：對戰卡兩行、名字不換行（太長用省略號）、雲遊棋客只標小 ☁ */
        const mine=G?`<div class="card" id="myg" role="button" tabindex="0" data-axk style="margin-bottom:8px;cursor:pointer;border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 12%,var(--card))"><div class="row" style="justify-content:space-between"><b style="color:var(--accent)">🔥 我的對局</b><button class="pill pill-main" style="padding:6px 12px">⚔ 回到戰場</button></div><div style="margin-top:4px">${esc(lbnShow(G.red))} 對 ${esc(lbnShow(G.black))}</div></div>`:"";
        const rest=Object.entries(games).filter(([g])=>!G||g!==G.gid);
        const card=([g,l])=>{const w=watchers[g]||[],watching=XQNet.gid&&XQNet.gid()===g&&!G;
          const tc=(l.find(p=>p.tc)||{}).tc;
          return `<div class="card" style="margin-bottom:8px${watching?";border:2px solid var(--accent2)":""}"><div class="gc-l1">${l.map(pn).join('<span class="gc-vs">對</span>')}${l.length<2?'<span class="gc-vs">對 （暫時不在大廳）</span>':""}</div>
            <div class="gc-l2"><span class="muted" style="min-width:0">${tc?`⏱ 每方 ${+tc} 分・`:""}${w.length?`<button class="gc-w" data-ws="${esc(g)}">👀 ${w.length} 人在看 ›</button>`:"還沒有人在看"}</span><button class="pill" data-w="${esc(g)}" style="flex:none">👀 ${watching?"回去看":"觀看"}</button></div></div>`};
        const VS=lobbyVisitors(),vis=VS.length?`<div class="sec-t">🪨 路過的石桌往事人物</div>${VS.map(k=>`<button class="card row" data-jc="${k}" style="width:100%;gap:10px;margin-bottom:8px;font:inherit;color:inherit;text-align:left;cursor:pointer"><img src="data/journey/char_${k}_idle.webp" alt="" style="width:46px;height:62px;object-fit:contain;flex:none" onerror="if(xqImgCdnWait(this))return;this.remove()"><span style="flex:1;min-width:0"><b>${esc(JCHAR[k].name)}</b><br><span class="muted" style="font-size:12.5px">「${esc(JCHAR[k].hi)}」</span></span><span class="muted">›</span></button>`).join("")}`:"";
        /* 開發者決定（Gemini 遊戲化審閱）：熟面孔——對戰過的棋友（本機的線上戰績記著 ID 和名字），在線上時亮起來、點一下就能邀請 */
        const FH=(()=>{let h=[];try{h=(XQNet.rating().hist||[])}catch(e){}const seen=new Set(),out=[];for(const x of h){if(!x.oid||seen.has(x.oid)||x.oid===XQNet.me().id||(XQNet.blocked&&XQNet.blocked(x.oid)))continue;seen.add(x.oid);out.push(x);if(out.length>=12)break}return out})();   /* 回饋 841（開發者 11/9 選：大廳檢舉封鎖）：封鎖的人不列進熟面孔 */
        const fam=FH.length?`<div class="sec-t">${ETIMG("o_familiar","","👥")} 熟面孔（${FH.filter(x=>ps.some(p=>p.id===x.oid)).length}／${FH.length} 在線上）</div><div class="famg">${FH.map(x=>{const on=ps.find(p=>p.id===x.oid),busy=on&&on.st==="playing";return`<${on?`span data-p="${esc(on.id)}"`:"span"} class="famc${on?" on":""}"><b>${on?"🟢":"⚪"} ${esc(on?lbnShow(on):lbnShow(x.oid,x.opp))}${devBotTag(x.oid)}</b><small>${on?(busy?"對戰中":on.st==="watching"?"觀戰中":"在線上・點一下邀請"):"上次 "+(x.res==="w"?"你贏":x.res==="l"?"你輸":"和棋")+"・"+new Date(x.at).toLocaleDateString()}</small></${"span"}>`}).join("")}</div>`:"";
        return vis+fam+`<div class="sec-t" data-sec="live">${ETIMG("h_battle","","⚔")} 正在對戰（${rest.length+(G?1:0)} 盤）${cloudLegend(anyBot)}</div>`+(mine||rest.length?mine+rest.map(card).join(""):`<div class="card muted" style="margin-bottom:8px">${up?"目前沒有人在對戰，有人開始下棋就會出現在這裡。":"連線中…"}</div>`)+
          `<div class="sec-t">${ETIMG("o_invite","","🟢")} 可以邀請的棋友（${free.filter(p=>p.st==="idle"||p.st==="seeking").length}）</div>`+
          (free.length?free.map(p=>`<div class="card row" data-p="${esc(p.id)}" role="button" tabindex="0" data-axk style="justify-content:space-between;margin-bottom:8px;cursor:pointer"><span style="flex:1;min-width:0"><span class="gc-p"><b>${esc(lbnShow(p))}</b>${cupBadge(p.id)}<small>${esc(XQNet.rankOf(p.pts))}${p.tc?`・⏱${+p.tc}分`:""}</small></span><span class="muted gc-sub">${p.st==="idle"&&p.doing?"📖 "+esc(String(p.doing).slice(0,10))+"中":ST[p.st]||""}${p.city?"・📍"+esc(p.city):""}</span></span>
            ${p.st==="idle"||p.st==="seeking"?`<button class="pill pill-main" data-i="${esc(p.id)}" style="padding:6px 12px">⚔ 邀請對戰</button>`:""}</div>`).join("")
          :`<div class="card muted">${up?(rest.length?"大家都在對戰或觀戰中，可以先去看一盤，或按上面「隨機配對」等人。":"目前只有你在線上。請朋友打開象棋千秋（按右上角 📤 分享），他們就會出現在這裡。"):typeof offNow==="function"&&offNow()?"📴 目前沒有網路。線上對戰和觀戰要連上網路才能用；跟電腦下棋、做題、看棋譜不受影響。":"連線中…"}</div>`)})()}
      ${!OFF||DEVREMOTE()?`<div class="sec-t">📺 AI 對戰</div><button class="item card" id="aiw" style="width:100%;display:flex;gap:12px;align-items:center;text-align:left"><span style="font-size:28px">📺</span><span style="flex:1;min-width:0"><b>GPT 對 Claude</b><br><span class="muted">電腦上的兩個 AI 在下棋</span></span><span class="muted">›</span></button>`:""}
      <!-- 意見回饋 347：大廳下面那段說明拿掉 -->`;
    (box.querySelector("#ed")||{}).onclick=()=>{closeSheet();store.set("setTab","bot");store.set("setFocus","name");location.hash="#/settings"};   /* 意見回饋 498：到「設定 → 外觀」改名字 */
    {const tp=box.querySelector("#tcp");if(tp)tp.onclick=()=>sheet("⏱ 對局時制",b=>{b.innerHTML=`<p class="muted" style="margin:0 0 10px">每一方的總思考時間。兩個人的時制要一樣才能開局，不一樣時會問你要不要改成對方的；沒選就是 30 分鐘。另外每一步最多 3 分鐘。</p><div class="items" style="padding:0">${[[5,"快棋"],[10,"快棋"],[15,"常見比賽"],[20,"慢一點"],[30,"預設・慢棋"]].map(([m,l])=>`<button class="item" data-tc="${m}"><span class="lb">${XQNet.tc()===m?"✅":"⏱"}</span><span class="tx"><b>每方 ${m} 分鐘</b><span>${l}</span></span></button>`).join("")}</div>`;
      b.querySelectorAll("[data-tc]").forEach(x=>x.onclick=()=>{XQNet.setTc(+x.dataset.tc);vibrate(5);closeSheet();toast(`⏱ 時制改成每方 ${x.dataset.tc} 分鐘`);paint()})})}(box.querySelector("#rk")||{}).onclick=()=>location.hash="#/stats";
    (box.querySelector("#cupE")||{}).onclick=()=>location.hash="#/cup";
    const s1=box.querySelector("#sk1"),s0=box.querySelector("#sk0");if(s1)s1.onclick=()=>{vibrate(10);XQNet.seek(true)};if(s0)s0.onclick=()=>XQNet.seek(false);
    const bk=box.querySelector("#back");if(bk)bk.onclick=()=>location.hash="#/pvp";const mg=box.querySelector("#myg");if(mg)mg.onclick=()=>location.hash="#/pvp";
    box.querySelectorAll("[data-ws]").forEach(b=>b.onclick=e=>{e.stopPropagation();const w=ps.filter(p=>p.st==="watching"&&p.gid===b.dataset.ws);sheet(`👀 ${w.length} 人在看`,s=>{s.innerHTML=w.map(p=>`<div class="card row" data-q="${esc(p.id)}" role="button" tabindex="0" data-axk style="margin-bottom:6px;cursor:pointer"><span class="gc-p"><b>${esc(lbnShow(p))}</b>${devBotTag(p.id)}<small>${esc(XQNet.rankOf(p.pts))}</small></span></div>`).join("")||'<div class="muted">現在沒有人在看</div>';s.querySelectorAll("[data-q]").forEach(c=>c.onclick=()=>{const p=w.find(x=>x.id===c.dataset.q);if(p)oppCard(p.id,p.name)})})});   /* 意見回饋 750：觀戰者只寫人數，點進來看名單 */
    box.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{netLeaveAsk("watch",()=>{XQNet.watch(b.dataset.w);location.hash="#/pvp"})});
    {const aw=box.querySelector("#aiw");if(aw)aw.onclick=()=>location.hash="#/watch/ai"}
    // 點棋友（不是按鈕的地方）→ 看他的資料卡
    box.querySelectorAll("[data-jc]").forEach(c=>c.onclick=()=>{vibrate(5);jcharSheet(c.dataset.jc)});
    box.querySelectorAll("[data-p]").forEach(c=>c.onclick=e=>{if(e.target.closest("button"))return;const p=ps.find(x=>x.id===c.dataset.p);if(p)oppCard(p.id,p.name,{invite:q=>{if(XQNet.playing())return confirmBox("你有一盤進行中的對局，邀請新對局會離開它，確定？",()=>{XQNet.leave();invite(q)},"確定");invite(q)}})});
    box.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{const p=ps.find(x=>x.id===b.dataset.i);if(!p)return;
      if(XQNet.playing())return confirmBox("你有一盤進行中的對局，邀請新對局會離開它，確定？",()=>{XQNet.leave();invite(p)},"確定");invite(p)})}
  // 棋友資料卡：段位、積分、勝負和、狀態、裝置，還有你跟他下過的戰績
  function playerCard(p){const R=XQNet.rating(),mine=(R.hist||[]).filter(h=>h.oid?h.oid===p.id:h.opp===p.name),mw=mine.filter(h=>h.res==="w").length,ml=mine.filter(h=>h.res==="l").length,md=mine.filter(h=>h.res==="d").length;
    const N=(p.w||0)+(p.l||0)+(p.d||0),ago=Math.max(0,Math.round((Date.now()-(p.at||Date.now()))/60000));
    sheet("棋友資料",b=>{b.innerHTML=`<div style="text-align:center"><div style="font-size:22px;font-weight:900;font-family:var(--serif)">${esc(lbnShow(p))}</div>
        <div style="margin:6px 0"><span class="pill" style="font-size:15px;padding:4px 12px">🏅 ${esc(XQNet.rankOf(p.pts))}・${p.pts||0} 分</span></div>
        <div class="muted">${ST[p.st]||""}${p.city?"・📍"+esc(p.city):""}${p.kind?"・"+esc(p.kind):""}・${ago?ago+" 分鐘前更新":"剛剛在線上"}</div></div>
      <div class="card" style="margin-top:12px"><div class="muted" style="margin-bottom:6px">線上戰績</div>${p.w==null?'<div class="muted">對方的 App 還沒更新，看不到戰績</div>':`<div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center">
        ${[["勝",p.w,"var(--accent2)"],["負",p.l,"var(--red)"],["和",p.d,"var(--muted)"],["勝率",N?Math.round(p.w*100/N)+"%":"—",""]].map(([l,x,c])=>`<div><div style="font-size:22px;font-weight:900;color:${c}">${x}</div><div class="muted">${l}</div></div>`).join("")}</div>`}</div>
      <div class="card" style="margin-top:8px"><div class="muted" style="margin-bottom:4px">你跟他下過</div>${mine.length?`<b>${mw} 勝 ${ml} 負 ${md} 和</b><span class="muted">・最近一盤 ${new Date(mine[0].at).toLocaleDateString()}</span>`:'<span class="muted">還沒下過</span>'}</div>
      ${p.st==="idle"||p.st==="seeking"?'<button class="btn" id="pi">⚔ 邀請對戰</button>':p.st==="playing"&&p.gid&&!netMyGame(p.gid)?'<button class="btn" id="pw">👀 觀看他的對局</button>':""}`;
      const pi=b.querySelector("#pi"),pw=b.querySelector("#pw");
      if(pi)pi.onclick=()=>{closeSheet();if(XQNet.playing())return confirmBox("你有一盤進行中的對局，邀請新對局會離開它，確定？",()=>{XQNet.leave();invite(p)},"確定");invite(p)};
      if(pw)pw.onclick=()=>{closeSheet();netLeaveAsk("watch",()=>{XQNet.watch(p.gid);location.hash="#/pvp"})}})}   /* PA048 */
  function invite(p,ok){const mt=XQNet.tc(),pt=XQNet.tcOf(p);
    /* 意見回饋 328：時制不一樣要先講好——改成對方的，或照自己的送出（對方要同意改成一樣才能開局） */
    if(!ok&&!XQNet.isBot(p.id)&&pt&&pt!==mt)return modal(`<div class="em">⏱</div><h2>時制不一樣</h2><p>${esc(lbnShow(p))} 設每方 <b>${pt} 分鐘</b>，你設每方 <b>${mt} 分鐘</b>。<br>兩邊要一樣才能開局。</p>`,
      [[`改成 ${pt} 分鐘再邀請`,()=>{XQNet.setTc(pt);invite(p,true)}],[`照我的 ${mt} 分鐘邀請`,()=>invite(p,true),true],["先不要",null,true]]);
    XQNet.invite(p);
    sheet("⚔ 已送出邀請",b=>{b.innerHTML=`<p style="text-align:center">等 <b>${esc(lbnShow(p))}</b> 回應…<br><span class="muted">每方 ${XQNet.tc()} 分鐘。對方接受後會自動開始，紅黑隨機決定。</span></p><button class="btn ghost" id="cx">取消邀請</button>`;
      b.querySelector("#cx").onclick=()=>{XQNet.cancelInvite();closeSheet()}})}
  const offs=[XQNet.on("people",paint),XQNet.on("status",paint),XQNet.on("reply",r=>{closeSheet();toast(`${lbnShow("",r.name)} 婉拒了邀請`)})];
  paint();const t=setInterval(paint,15000);
  return{stop:()=>{offs.forEach(f=>f());clearInterval(t);if(XQNet.seeking()&&!XQNet.active())XQNet.seek(false)}}}
/* 玩法盤查 PA048（12/13，P1）：線上對戰下到一半，點對手名牌開「棋友資料」，卡上的「👀 觀看他的對局」就是自己這盤，一按 XQNet.watch 先 endOnLeave，
   沒有任何確認就判自己「離開對局」落敗並扣分；對局中按邀請視窗的「接受」、棋友卡和千秋盃的觀戰鈕也一樣沒確認。現在：
   ①對手正在下的就是自己這盤時，棋友卡不出觀戰鈕（netMyGame）
   ②其他會離開進行中對局的鈕，先跳確認、寫明會判你離開、算輸（netLeaveAsk，照大廳名單觀戰鈕的做法）；邀請的確認按「婉拒」＝婉拒這個邀請（對方不用乾等）
   千秋盃的盤離開不算輸（net.js endOnLeave 不判），照舊直接走；沒在下棋、已經下完的也直接走 */
const NET_LEAVE_TX={watch:"你有一盤進行中的對局，去觀戰會判你離開對局、算輸，確定？",accept:"你有一盤進行中的對局，接受邀請會判你離開對局、算輸，確定？"};
/* 玩法盤查 PA077（12/13）：NET_LEAVE_LAST＝netLeaveAsk 剛開的確認視窗（直接走、沒開視窗＝null）。邀請視窗按「接受」後記在那則邀請上（x._ask），
   對方撤回邀請時連這個「接受會判你離開對局、算輸，確定？」一起收掉，不會按了確定才發現邀請沒了、白輸一盤 */
let NET_LEAVE_LAST=null;
function netLeaveAsk(k,go,no){NET_LEAVE_LAST=null;let g=null;try{g=window.XQNet&&XQNet.playing()?XQNet.game():null}catch(e){}if(!g||g.cup)return go();
  if(no)NET_LEAVE_LAST=modal(`<h2 style="font-size:19px">${esc(NET_LEAVE_TX[k])}</h2>`,[["確定",go],["婉拒",no,true]]);else confirmBox(NET_LEAVE_TX[k],go,"確定")}
function netMyGame(gid){try{return!!gid&&!!window.XQNet&&XQNet.playing()&&XQNet.gid()===gid}catch(e){return false}}
// 不管在哪個畫面都能收到邀請
/* 11/25 審核（高）：兒童模式說「資料零收集」，但這裡開 App 就連大廳（連線帶裝置代號）。家長關掉線上大廳或開兒童模式時，啟動不連；
   直接讀存檔的 fmCfg（07m5 的 fmNetOff 這時還不能叫：它用到後面才宣告的常數，會出錯回 false）。大廳、千秋盃、觀戰在兒童模式本來就轉到說明頁 */
const NET_KIDOFF=(()=>{try{const c=store.get("fmCfg",null)||{};return c.net===false||c.kid===true}catch(e){return false}})();
if(OFF&&window.XQNet){if(!NET_KIDOFF)XQNet.start();   /* #185 審查：只擋「開 App 就連」；下面的邀請、配對、積分、新版通知事件照常登記——同一次使用中家長打開大廳、Lobby() 自己連上時才收得到 */
  XQNet.on("version",async x=>{if(!x||!x.v)return;const a=await appVer();if(a&&x.v>a&&window.XQ_notifyNew)XQ_notifyNew(x.v,x.note||"")});
  const goGame=()=>{if(location.hash==="#/pvp")route();else location.hash="#/pvp"};
  XQNet.on("invite",x=>{vibrate([40,60,40]);
    const acc=pre=>{const go=()=>{if(typeof pre==="function")pre();if(XQNet.active()&&XQNet.game()&&!XQNet.game().result&&XQNet.side())XQNet.leave();XQNet.respond(x,true);goGame()};netLeaveAsk("accept",go,()=>XQNet.respond(x,false))};   /* PA048：對局中接受要先確認 */
    const ft=XQNet.tcOf(x.from),mt=XQNet.tc(),diff=ft&&!XQNet.isBot(x.from.id)&&ft!==mt;
    /* 意見回饋 328：時制不一樣不能直接開局，要先同意改成一樣 */
    if(diff)x._box=modal(`<div class="em">⚔</div><h2>${esc(lbnShow(x.from))} 邀請你下一盤</h2>${isCloud(x.from.id)?`<p style="margin:2px 0 6px">${cloudTag(true,true)}</p>`:""}<p>⏱ 時制不一樣：對方每方 <b>${ft} 分鐘</b>，你設每方 <b>${mt} 分鐘</b>。<br>要改成一樣才能開局。</p>${typeof ruleLine==="function"?ruleLine(x):""}`,
      [[`改成 ${ft} 分鐘並接受`,()=>{acc(()=>XQNet.setTc(ft));x._ask=NET_LEAVE_LAST}],["婉拒",()=>XQNet.respond(x,false),true],...(typeof lbsInviteBtn==="function"?[lbsInviteBtn(x)]:[])],"keep");   /* 意見回饋 607：對戰邀請換頁也不關 */   /* 回饋 841（開發者 11/9 選：大廳檢舉封鎖）：多一顆「🚫 婉拒並封鎖」（m/07x4-lobbysafe.js） */
    else x._box=modal(`<div class="em">⚔</div><h2>${esc(lbnShow(x.from))} 邀請你下一盤</h2>${isCloud(x.from.id)?`<p style="margin:2px 0 6px">${cloudTag(true,true)}</p>`:""}<p class="muted">每方 ${ft||mt} 分鐘。接受後紅黑隨機決定，紅方先走。</p>${typeof ruleLine==="function"?ruleLine(x):""}`,
      [["接受",()=>{acc();x._ask=NET_LEAVE_LAST}],["婉拒",()=>XQNet.respond(x,false),true],...(typeof lbsInviteBtn==="function"?[lbsInviteBtn(x)]:[])],"keep")});
  XQNet.on("tcwait",x=>{const o=(x.list||[]).filter(z=>z.tc).map(z=>`${lbnShow(z.id||"",z.name)}（${z.tc} 分）`).slice(0,3).join("、");if(o)toast(`⏱ 大廳裡 ${o} 也在找對手，但時制跟你（${x.tc} 分）不一樣。點他的名字邀請，講好時制再開局`)});
  XQNet.on("cancel",x=>{toast(`${lbnShow(x.from)} 取消了邀請`);const v=x&&x._inv;if(v)for(const b of[v._box,v._ask])if(b&&typeof b.remove==="function"&&b.isConnected!==false){try{b.remove();if(typeof mdUnsay==="function")mdUnsay(b)}catch(e){}}});   /* 玩法盤查 PA077（12/13）：對方撤回邀請，還開著的那個邀請視窗、按了接受後的確認視窗一起收掉（_inv＝net.js 記的原本那則邀請；_box、_ask＝它的兩個視窗） */
  XQNet.on("friendly",x=>{try{const R=x&&x.rc&&window.XQCore&&XQCore.RULESETS&&XQCore.RULESETS[x.rc.rulesetId];toast(`⚖️ 這盤是友誼賽、不計積分：雙方的棋規設定不一樣，或用了原型棋規（這盤照${R?R.name:"千秋休閒規則"}判）`)}catch(e){}});   /* 11/11 Gemini 架構報告第一項：net.js 握手比對棋規 */
  XQNet.on("abnormal",()=>{try{modal(`<div class="em">⚠️</div><h2>對手送來不合規則的棋步</h2><p class="muted">已經擋下來了，你的棋盤沒有被改。這盤改成友誼賽，不計分。如果一直等不到對方，可以先離開這盤。</p>`,[["知道了",null]])}catch(e){toast("⚠ 對手送來不合規則的棋步，已擋下；這盤改成友誼賽，不計分")}});   /* 開發者 11/11 選大廳規劃書票 2.2 */
  XQNet.on("rated",x=>{try{window.dispatchEvent(new CustomEvent("xq-result",{detail:x.res==="w"?"win":x.res==="l"?"lose":"draw"}))}catch(e){}});
  XQNet.on("rated",x=>setTimeout(()=>toast(`${x.res==="w"?"🏆 贏了":x.res==="l"?"輸了":"和棋"}　積分 ${x.d>0?"+"+x.d:x.d<0?x.d:"±0"}　→ ${x.pts} 分`+(x.rank!==x.was?`（${x.d>0?"升":"降"}為 ${x.rank}）`:"")),1200));
  XQNet.on("start",()=>{closeSheet();toast("對方接受了！"+(XQNet.side()==="b"?"你執黑，對方先走":"你執紅先走"));goGame()});
  XQNet.on("matchfail",x=>{toast(x.auto?"對方離開了，繼續幫你找對手…":x.why==="busy"?"對方已經在下別盤，這盤沒有開始":x.why==="cancel"?"對方已經撤回邀請，這盤沒有開始":"對方離開了，這盤沒有開始");location.hash="#/lobby"});   /* PA061：我接受了邀請，對方回「已經在下別盤／撤回了」（net.js waitEnd） */
  XQNet.on("matched",x=>{vibrate([40,60,40]);closeSheet();toast(`🎲 配對成功：對手是 ${lbnShow("",x.name)}`);goGame()})}

// ================= 分享：讓別的手機也裝象棋千秋 =================
const APP_HOME="https://raysonchen2023-cloud.github.io/xiangqi-lab/";
/* 開發者模式（W33，App Store 2.3.1 隱藏功能；開發者 11/20 在 Windows 定案「網頁、Android、iOS 三版都移除」）：
   發布出去的三版（GitHub Pages 網頁、Android、iOS）都由 build-site.js 設 XQ_OFFLINE=true，一律不是開發者模式；
   只有本機開發伺服器的 /m（OFF=false）是。手機上沒有登入入口、沒有設定頁開關，存檔裡帶 devMode:true（換手機搬過來、手動改 localStorage）也不生效。
   跟著關掉的：意見回饋管理、連線電腦、開發者測試台入口、🔓 全部解鎖試玩（DEVUNLOCK）、🛠 頁面小工具（DEVTOOLS）。 */
const DEVMODE=()=>!OFF;
/* 11/16 開發者「除了意見回饋欄的按鈕，其他都要讓開發者的視角和玩家一樣，要看開發者的內容要到開發者測試台」（選單：測試台加總開關、本機也跟玩家一樣、自我檢查提示收進測試台紀錄）：
   DEVMODE 只管意見回饋管理、測試台入口和玩家看不到的差別（不送匿名資料等）；會改變畫面的特例改看開發者測試台（07dv）的兩個開關，預設都關＝跟玩家一樣。
   DEVUNLOCK＝「🔓 全部解鎖試玩」（觀星臺、西市、第二集、星門圍城全部關卡、故事預覽、下架的章…）；DEVTOOLS＝「🛠 頁面上顯示開發者小工具」；devNote＝自我檢查沒過時記一筆（測試台「自我檢查紀錄」，最多 30 筆） */
const DEVUNLOCK=()=>DEVMODE()&&!!store.get("dvtUnlock",false);
const DEVTOOLS=()=>DEVMODE()&&!!store.get("dvtTools",false);
function devNote(t){try{const L=store.get("devLog",[]),A=Array.isArray(L)?L:[];A.push([Date.now(),String(t)]);store.set("devLog",A.slice(-30))}catch(e){}}
// 意見回饋管理頁（Google Apps Script，存取權「只有我自己」）：用瀏覽器打開，要登入開發者的 Google 帳號
const FB_ADMIN_URL="https://script.google.com/macros/s/AKfycbxlSyGWkr3Kmfp9fiTmrFyhg3x6D50gJBlo3cM0LwxAJikyN9oHTZBTkxBYJSvIx7RZVg/exec";
function openFbAdmin(){const w=window.open(FB_ADMIN_URL,"_blank");if(!w)location.href=FB_ADMIN_URL}
const DEVREMOTE=()=>OFF&&DEVMODE()&&!!(window.XQ&&XQ.remoteInfo&&XQ.remoteInfo());
// ================= 加到主畫面：用瀏覽器打開時問一次，玩家自己決定 =================
// iPhone 不能用程式安裝，只能教步驟；Android 可以直接跳出系統的安裝視窗。LINE 內建瀏覽器不能加，要先改用手機的瀏覽器。
let installEvt=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e});
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||!!navigator.standalone||/XQQianqiuApp\//.test(navigator.userAgent);   /* 11/13 Android 模擬器驗證：原生 App（Capacitor，UA 尾巴加 XQQianqiuApp/1，xiangqi-android／xiangqi-ios 的 capacitor.config.json）本來就是獨立 App，不跳「加到主畫面」那套教學 */
function installGuide(manual){if(isStandalone())return;const ua=navigator.userAgent,inLine=/ Line\/[0-9]/i.test(ua),ios=MY_KIND==="iPhone"||MY_KIND==="iPad";
  const later=()=>store.set("instAsk",{at:Date.now()}),never=()=>store.set("instAsk",{no:true});
  /* 12/10 下載量 PDCA v3（開發者選單「全做：商店優先」）：手機網頁自動問的時候先推商店的 App（07rv xqGetApp），「加到主畫面」退成次要選項；
     手動按「📲 加到主畫面」（manual）照舊直接教步驟。朋友點分享連結進來的（XQ_SHARED）歸因記 shared，其他記 guide */
  if(!manual&&typeof xqGetApp==="function"&&typeof xqStorePlat==="function"&&!xqNat()){const p=xqStorePlat();if(p!=="both")return modal(`<div class="em">📲</div><h2>裝象棋千秋 App？</h2><p class="muted">免費、沒有廣告。裝了以後全螢幕、沒網路也能下棋，場景、音樂都跟著裝好。</p>`,
    [["📲 "+RV_NAME[p],()=>{later();xqGetApp(XQ_SHARED?"shared":"guide")}],["改用「加到主畫面」",()=>{later();installGuide(true)},true],["不用了",never,true]])}
  if(inLine)return modal(`<div class="em">📲</div><h2>用手機的瀏覽器打開</h2><p class="muted">在 LINE 裡沒辦法把象棋千秋加到主畫面。按下面的按鈕，會改用 ${ios?"Safari":"Chrome"} 打開，再照步驟加到主畫面。</p>`,
    [["用瀏覽器打開",()=>{later();location.href=APP_HOME+"?openExternalBrowser=1"}],["不用了",never,true]]);
  if(installEvt)return modal(`<div class="em">📲</div><h2>把象棋千秋加到主畫面？</h2><p class="muted">之後從主畫面點圖示就能打開，全螢幕、沒網路也能下棋。</p>`,
    [["安裝",async()=>{const e=installEvt;installEvt=null;try{await e.prompt();const c=await e.userChoice;if(c&&c.outcome==="accepted")never();else later()}catch(x){later()}}],["稍後",later,true],["我已經裝了／不用了",never,true]]);
  modal(`<div class="em">📲</div><h2>把象棋千秋加到主畫面？</h2><p class="muted" style="margin-bottom:8px">加了之後，從主畫面點圖示就能打開，全螢幕、沒網路也能下棋。</p>
    <div style="text-align:left;line-height:2;font-size:15px">${ios?a2hsSteps(ua)
      :`1. 點瀏覽器右上角的 <b>⋮</b> 選單<br>2. 點 <b>「加到主畫面」</b>或<b>「安裝應用程式」</b><br>3. 按 <b>「新增」</b>`}</div>`,
    [["好，我現在加",()=>{later();a2hsArrow(ua)}],...(ios&&!/Safari/.test(ua.replace(/CriOS|FxiOS|EdgiOS|Ddg/g,"X"))||/CriOS|FxiOS|EdgiOS|Ddg/.test(ua)?[["複製網址（改用 Safari 開）",()=>{later();try{navigator.clipboard.writeText(APP_HOME);toast("已複製網址：打開 Safari 貼到網址列")}catch(e){toast(APP_HOME)}}]]:[]),["我已經加過了",never,true],["不用了",never,true]])}
/* 意見回饋 581：iPhone 不能用程式自動加到主畫面（蘋果不開放），只能教步驟。iOS 26 起 Safari 的分享按鈕收進網址列旁的「⋯」裡，舊的寫法照著做找不到 */
const iosVer=ua=>{const m=String(ua).match(/OS (\d+)_/);return m?+m[1]:0};
function a2hsSteps(ua){const v=iosVer(ua);
  if(/CriOS/.test(ua))return`1. 點網址列右邊的 <b>分享</b> 按鈕 <span style="font-size:18px">⬆️</span><br>2. 點 <b>「加入主畫面」</b> ➕<br>3. 按 <b>「加入」</b><br><span class="muted" style="font-size:13px">找不到的話，按下面的「複製網址」，改用 Safari 打開再加</span>`;
  if(/FxiOS|EdgiOS|Ddg/.test(ua))return`1. 點瀏覽器的 <b>選單</b>，找到 <b>分享</b> ⬆️<br>2. 點 <b>「加入主畫面」</b> ➕<br><span class="muted" style="font-size:13px">這個瀏覽器不一定有這個選項；找不到就按下面的「複製網址」，改用 Safari 打開再加</span>`;
  if(v>=26)return`1. 點畫面最下面、網址列右邊的 <b>⋯</b>（三個點）<br>2. 點 <b>「分享」</b> ⬆️<br>3. 往下滑，點 <b>「加入主畫面」</b> ➕<br>4. 「打開為網頁 App」保持打開，按右上角 <b>「加入」</b>`;
  return`1. 點 Safari 下方（或上方）的 <b>分享</b> 按鈕 <span style="font-size:18px">⬆️</span><br>2. 往下滑，點 <b>「加入主畫面」</b> ➕<br>3. 按右上角 <b>「加入」</b>`}
/* 跳動的箭頭指著那顆按鈕：iOS 26 Safari 在右下角（⋯）、舊版 Safari 在下方中間（分享）、Chrome 在右上角；15 秒或點一下就消失 */
function a2hsArrow(ua){if(!/iPhone|iPad/.test(MY_KIND)||/FxiOS|EdgiOS|Ddg/.test(ua))return;const top=/CriOS/.test(ua),right=top||iosVer(ua)>=26;document.getElementById("a2hA")?.remove();
  const a=document.createElement("div");a.id="a2hA";a.innerHTML=`<b>${top?"⬆":"⬇"}</b><small>${top?"點這裡的分享":iosVer(ua)>=26?"點這裡的 ⋯":"點這裡的分享"}</small>`;
  a.style.cssText=`position:fixed;z-index:9999;${top?"top:6px":"bottom:6px"};${right?"right:14px":"left:50%;margin-left:-60px"};width:120px;text-align:center;pointer-events:auto;color:#fff;font-weight:900;text-shadow:0 2px 6px #000;animation:a2hb .8s ease-in-out infinite alternate`;
  a.querySelector("b").style.cssText="display:block;font-size:44px;line-height:1";a.querySelector("small").style.cssText="display:inline-block;margin-top:2px;padding:3px 8px;border-radius:8px;background:rgba(179,38,30,.92);font-size:13px";
  if(!document.getElementById("a2hK")){const k=document.createElement("style");k.id="a2hK";k.textContent=`@keyframes a2hb{from{transform:translateY(0)}to{transform:translateY(${top?"-":""}10px)}}`;document.head.append(k)}
  a.onclick=()=>a.remove();document.body.append(a);setTimeout(()=>a.remove(),15000)}
// 用瀏覽器打開時自動問一次（手機才問；說過不用就不再問；按「稍後」7 天後再問）
/* 開發者 11/6：開頭畫面、序幕或別的視窗開著時先不問，等它們關了再問（最多等 3 分鐘），免得兩個視窗疊在一起 */
if(OFF&&!isStandalone()&&/iPhone|iPad|Android/.test(MY_KIND)){let instTry=0;const instAsk=()=>{const a=store.get("instAsk",null);if(a&&(a.no||Date.now()-a.at<7*864e5))return;if((typeof stqHold==="function"&&stqHold())||document.getElementById("stqPg")){setTimeout(instAsk,4000);return}   /* 11/17 iPhone 模擬器測試：新手練習（07stq）還沒畢業、也還沒按「我會下棋」就先不問（不算進 3 分鐘），練習頁關了才照原本的規矩等視窗 */if(document.querySelector(".modal,.sw7-slip")||document.body.classList.contains("xqt-on")||document.getElementById("sheet")){if(++instTry<45)setTimeout(instAsk,4000);return}installGuide(false)};   /* 11/17：首頁換季小籤（07w7 .sw7-slip）還在也先等，兩個不疊在一起 */setTimeout(instAsk,2500)}
// 網址上的 ?openExternalBrowser=1 只是給 LINE 看的，打開後拿掉
/* 12/10 下載量 PDCA v3：分享出去的網頁連結都帶 ?openExternalBrowser=1（電腦分享；網頁版用手機分享給商店頁，見 07rv rvShareUrl），拿掉前先記下「是朋友分享進來的」，自動問下載時歸因記 shared */
const XQ_SHARED=/[?&]openExternalBrowser=1/.test(location.search);
if(/[?&]openExternalBrowser=1/.test(location.search))try{history.replaceState(history.state,"",location.pathname+location.hash)}catch(e){}
async function shareSheet(){
  const app=(OFF?xqShareBase():APP_HOME)+"?openExternalBrowser=1";
  const url=typeof rvShareUrl==="function"?rvShareUrl():app;   /* W348：原生 App 給商店連結；12/10 起網頁版用手機分享也給那種手機的商店頁，電腦照舊給網頁（07rv-review.js rvShareUrl） */   /* 11/17 iMac J P1-2：原生版、localhost 一律給公開網址 */   // LINE 裡點開會改用手機的瀏覽器
  // 給一般玩家：只有 App 本身。連到電腦的 QR code 放在「🔗 連線到電腦」裡（只有連過電腦的裝置看得到）
  try{await loadScript("qrcode.min.js")}catch(e){return toast(e.message)}
  sheet("分享象棋千秋",b=>{
    b.innerHTML=`<p style="text-align:center">朋友用手機相機掃這個 QR code，就能打開<b>象棋千秋</b>。</p>
      <div class="qrbox" id="qrc"></div>
      ${xqNat()?"":url!==app?`<p class="muted" style="text-align:center;margin:4px 0 10px">朋友掃了會打開商店的下載頁。朋友的手機跟你不同的話，請他到商店搜尋「象棋千秋」。</p>`:`<p class="muted" style="text-align:center;margin:4px 0 10px">iPhone：Safari 打開 → 分享 →「加入主畫面」<br>Android：Chrome 選單 →「加到主畫面」<br>有新版會自動更新，不用再分享一次。</p>`}
      <button class="btn" id="sh">${(typeof xqCanShare==="function"?xqCanShare():navigator.share)?"用 LINE／訊息分享連結":"複製連結"}</button>`;
    new QRCode(b.querySelector("#qrc"),{text:url,width:220,height:220,correctLevel:QRCode.CorrectLevel.L});   /* 11/17 App Store 審查（測試員 E，指南 2.3.10）：原生 App 不放「加到主畫面」的瀏覽器安裝教學（裡面有 Android、Chrome），網頁版照舊 */
    b.querySelector("#sh").onclick=async()=>{
      if(typeof xqShareApp==="function"){await xqShareApp();return}   /* W348：先原生分享表，再 navigator.share，再複製 */
      if(navigator.share){try{await navigator.share({title:"象棋千秋",text:"一起來下象棋：",url:app})}catch(e){}return}
      try{await navigator.clipboard.writeText(app);toast("已複製連結")}catch(e){prompt(typeof i18nUi==="function"?i18nUi("複製這個連結"):"複製這個連結",app)}}})}
// 給開發者：讓自己的另一台裝置也連到電腦（含存取碼，只給自己或信任的人）
async function deviceQR(base,key){
  const app=xqShareBase(),u=`${app}#connect=${encodeURIComponent(base)}&k=${encodeURIComponent(key)}`;
  try{await loadScript("qrcode.min.js")}catch(e){return toast(e.message)}
  sheet("讓另一台裝置連到電腦",b=>{b.innerHTML=`<p style="text-align:center">用另一台手機／平板的相機掃這個 QR code，打開後就會連到你的電腦。</p><div class="qrbox" id="qrc"></div>
    <p class="muted" style="text-align:center">⚠ 含存取碼：掃到的人能操作電腦上的對局。只給自己的裝置或信任的人。</p>`;
    new QRCode(b.querySelector("#qrc"),{text:u,width:220,height:220,correctLevel:QRCode.CorrectLevel.L})})}

