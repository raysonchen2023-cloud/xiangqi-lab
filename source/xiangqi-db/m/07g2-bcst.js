/* W168 古戰場：棋子冠人名＋吃子旁白（開發者 12/2 選單選方向 A「棋子冒人名＋吃子旁白」，先試三場：邯鄲 qin_9（守城 HD）、虎牢 tang_1（旗艦＋讓子 l 檔）、澶淵 song_1（旗艦＋守城 RN））。
   玩家看到：開打時一句「你是誰、對面是誰」；盤上幾顆子頭上有小名牌，名牌跟著那顆子走；冠名的子被吃（或吃掉對方冠名的子）跳一句旁白；過關多一句史實結局。
   名牌用 HTML 疊層（#bcstOv，position:fixed），2D、3D 都看得到；格子→螢幕座標照 07bht-td.js bhtdXY 的算法。
   掛法（共用檔只改一行）：
   ・讓子：包 lvWatch（08b-cpugame.js render 每次都呼叫），用 st.start（已拿掉讓的子）＋st.moves 重播，悔棋、重新整理、中斷接續都對。
   ・守城：包 battleHold 記下這一場；07-legend.js relay 的 draw 呼叫 bcstRelay(st,b,lastMv)；過關句包在 battleHoldOutro 後面。
   人名與旁白要史學顧問（或開發者本人）複核：output/W168/試做候選6場_20261202.md 的複核表。格子寫法照 odds 的 rm（a～i 直行、0＝紅方底線）。前綴 bcst */
const BCST_ON=true;
const BCST={
  qin_9:{who:["你是平原君趙勝，守著邯鄲；城外是秦將王齕。","You are Lord Pingyuan, holding Handan. Outside the walls waits the Qin general Wang He."],
    p:{e0:["平原君","Pingyuan"],e2:["李同","Li Tong"],e9:["王齕","Wang He"],e6:["鄭安平","Zheng Anping"]},
    cap:{e6:["鄭安平被趙軍圍住，帶著兩萬人投降。","Surrounded by Zhao troops, Zheng Anping surrenders with twenty thousand men."]},
    lost:{e2:["秦軍攻勢太猛，邯鄲城裡的糧快吃完了。","The Qin assault is fierce; Handan is running out of grain."]},
    end:["信陵君、春申君的援軍到了，秦軍退去，邯鄲解圍。","Relief armies under Lord Xinling and Lord Chunshen arrive. Qin withdraws and the siege of Handan is lifted."]},
  tang_1:{who:["你是秦王李世民，守著虎牢關；對面是夏王竇建德。","You are Li Shimin, Prince of Qin, holding Hulao Pass against Dou Jiande, King of Xia."],
    p:{e0:["李世民","Li Shimin"],a0:["尉遲敬德","Yuchi Jingde"],i0:["秦叔寶","Qin Shubao"],b2:["程知節","Cheng Zhijie"],e9:["竇建德","Dou Jiande"],a9:["王琬","Wang Wan"],b7:["凌敬","Ling Jing"]},
    cap:{a9:["尉遲敬德躍馬衝進夏軍陣中，把王琬連人帶馬擒了回來。","Yuchi Jingde charges into the Xia lines and brings back Wang Wan, horse and all."]},
    lost:{a0:["夏軍列陣二十里，鼓聲震天。","The Xia army stretches for miles; its drums shake the sky."],i0:["夏軍列陣二十里，鼓聲震天。","The Xia army stretches for miles; its drums shake the sky."]},
    end:["竇建德落馬被擒，夏軍潰散，洛陽的王世充也只好投降。","Dou Jiande falls and is captured; the Xia army breaks, and Wang Shichong in Luoyang has to surrender."]},
  song_1:{who:["你是宋真宗，親自到了澶州；城外是遼軍大營。","You are Emperor Zhenzong of Song, come in person to Chanzhou. The Liao camp lies outside the walls."],
    p:{e0:["宋真宗","Zhenzong"],a2:["李繼隆","Li Jilong"],d0:["寇準","Kou Zhun"],e1:["高瓊","Gao Qiong"],e9:["遼聖宗","Shengzong"],a7:["蕭撻凜","Xiao Talin"]},
    cap:{a7:["床子弩齊發，遼將蕭撻凜中箭落馬，遼軍士氣大挫。","The great crossbows fire; the Liao general Xiao Talin is struck and falls, and Liao morale collapses."]},
    lost:{},
    end:["宋遼議和，各自退兵，史稱澶淵之盟。","Song and Liao make peace and both withdraw: the Treaty of Chanyuan."]}
};
let BCST_S=null,BCST_RAF=0,BCST_MK="",BCST_CUR=null;
const bcstEn=()=>{try{return/^en/.test((document.documentElement||{}).lang||"")}catch(e){return false}};
const bcstT=a=>a?(bcstEn()&&a[1]?a[1]:a[0]):"";
/* 起始盤上，冠名的格子有子才放名牌（讓子拿掉的子就不放） */
function bcstIds(b,cs){const C=window.XQCore,ids=new Array(90).fill(null);for(const[q,nm]of Object.entries(cs.p||{})){const s=C.parseSq(q),pc=b[s];if(pc)ids[s]={q,nm,red:pc===pc.toUpperCase()}}return ids}
/* 走一步：名牌跟著搬；吃到冠名的子回旁白（我方被吃＝lost，吃掉對方＝cap） */
function bcstStep(S,nb,f,t){const cap=S.ids[t],ids=S.ids.slice();ids[t]=ids[f];ids[f]=null;S.ids=ids;S.b=nb;
  if(!cap)return null;const L=cap.red?S.cs.lost:S.cs.cap;return(L&&L[cap.q])||null}
function bcstReplay(cs,start,moves){const C=window.XQCore;let b=C.parseFen(start);const S={cs,ids:bcstIds(b,cs),b},says=[];
  for(const m of moves||[]){const nb=C.make(S.b,m.f,m.t);says.push(bcstStep(S,nb,m.f,m.t))}return{S,says}}
const bcstFen=b=>window.XQCore.fen(b,"r").split(" ")[0];
function bcst3d(){try{const bb=document.getElementById("bbox");return!!(typeof PARK!=="undefined"&&PARK&&PARK.v&&PARK.host===bb&&PARK.v.el&&PARK.v.el.isConnected&&PARK.v.el.style.display!=="none"&&PARK.v.screenOf)}catch(e){return false}}
function bcstSay(a){const t=bcstT(a);if(!t)return;try{if(bcst3d()&&PARK.v.oppSay){PARK.v.oppSay(t,4);return}}catch(e){}if(typeof toast==="function")toast(t)}
/* 讓子：對局頁每次 render 都會到這裡（冪等：同一盤同一步數不重算） */
function bcstOdds(st){if(!BCST_ON||!st||!/^bt:/.test(String(st.journey||"")))return bcstOff();let c=null;try{c=battleCardJ(st.journey)}catch(e){}const cs=c&&BCST[c.id];if(!cs||!st.start)return bcstOff();
  const mv=st.moves||[],n=mv.length,key=st.id+"|"+n+"|"+(st.result?1:0);if(BCST_S&&BCST_S.key===key)return bcstRun();
  let R;try{R=bcstReplay(cs,st.start,mv)}catch(e){return bcstOff()}
  const old=BCST_S&&BCST_S.mode==="odds"&&BCST_S.gid===st.id?BCST_S:null,prev=old?old.n:-1;
  BCST_S=Object.assign(R.S,{mode:"odds",key,gid:st.id,n,endSaid:!!(old&&old.endSaid)});
  if(n===0&&prev!==0)bcstSay(cs.who);
  else if(prev>=0&&n>prev&&n-prev<=2){const s=R.says.slice(prev).filter(Boolean).pop();if(s)bcstSay(s)}   /* 玩家和電腦同一次 render 到：說最後那一句 */
  if(st.result&&st.result.w===st.human&&!BCST_S.endSaid){BCST_S.endSaid=true;setTimeout(()=>bcstSay(cs.end),1200)}
  bcstRun()}
/* 守城：relay 每次重畫都呼叫（開頭、玩家走、電腦走、失敗重來、中斷接續） */
function bcstRelay(st,b,lm){if(!BCST_ON||!BCST_CUR||!/^#\/battle\//.test(location.hash||""))return bcstOff();const cs=BCST[BCST_CUR.id];if(!cs||!st||!st.start)return bcstOff();
  const C=window.XQCore,fen=bcstFen(b),S=BCST_S;
  if(S&&S.mode==="hold"&&S.st===st){if(S.fen===fen)return bcstRun();
    if(lm){let nb=null;try{nb=C.make(S.b,lm.f,lm.t)}catch(e){}if(nb&&bcstFen(nb)===fen){const s=bcstStep(S,b,lm.f,lm.t);S.fen=fen;bcstKeep(S);if(s)bcstSay(s);return bcstRun()}}}
  const b0=C.parseFen(st.start.fen),f0=bcstFen(b0);let ids;
  if(fen===f0){ids=bcstIds(b0,cs);if(!S||S.st!==st||S.fen!==f0)bcstSay(cs.who)}
  else{const k=bcstGet();if(k&&k.id===BCST_CUR.id&&k.fen===fen&&Array.isArray(k.ids)&&k.ids.length===90)ids=k.ids;
    else{ids=bcstIds(b0,cs).map((x,q)=>x&&b[q]===b0[q]?x:null)}}   /* 接續時存檔對不上：只留還站在原位的 */
  BCST_S={mode:"hold",st,cs,b,fen,ids};bcstKeep(BCST_S);bcstRun()}
function bcstKeep(S){try{if(typeof store!=="undefined")store.set("bcstHold",{id:BCST_CUR&&BCST_CUR.id,fen:S.fen,ids:S.ids})}catch(e){}}
function bcstGet(){try{return typeof store!=="undefined"?store.get("bcstHold",null):null}catch(e){return null}}
/* 疊層：格子→螢幕座標（3D 問 park3d，2D 照 SVG 560×620 等比縮放；古戰場都是紅方，不翻盤） */
function bcstXY(sq){try{const bb=document.getElementById("bbox");if(bcst3d())return PARK.v.screenOf(sq);
    const sv=bb&&bb.querySelector("svg");if(!sv)return null;const r=sv.getBoundingClientRect();if(!r.width)return null;const k=Math.min(r.width/560,r.height/620),ox=r.left+(r.width-560*k)/2,oy=r.top+(r.height-620*k)/2;return{x:ox+(40+sq%9*60)*k,y:oy+(40+(sq/9|0)*60)*k}}catch(e){return null}}
function bcstCss(){if(document.getElementById("bcstCss"))return;const s=document.createElement("style");s.id="bcstCss";
  s.textContent="#bcstOv{position:fixed;inset:0;pointer-events:none;z-index:41;overflow:hidden}.pk-veil #bcstOv{visibility:hidden}#bcstOv .bcst{position:absolute;left:0;top:0;white-space:nowrap;font-size:12px;line-height:1.25;padding:1px 6px;border-radius:9px;font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.35);opacity:.92;transition:transform .28s ease}#bcstOv.d3 .bcst{font-size:11px;padding:0 5px}#bcstOv .bcst.r{background:#b3261e;color:#fff}#bcstOv .bcst.b{background:#1f3a5f;color:#fff}";
  document.head.append(s)}
/* 名牌放哪裡（12/2 #403 預驗：3D 遠景棋子只有十幾 px，12px 名牌整個蓋住黑砲、紅俥、帥）。
   2D：照舊，名牌中心在子上方 0.62 格。3D：格距 < BCST_3D_MIN（遠景）先不放，免得蓋住棋子；拉近後名牌整塊放在子的上緣之上（底邊在子中心上方半格），字小一號。回傳 null＝不顯示 */
const BCST_3D_MIN=40;
/* box＝3D 畫布在畫面上的範圍（拉近後棋子跑出畫布，名牌不能浮到旁邊的資訊欄上：子不在畫布裡就不放） */
function bcstPlace(p,cell,d3,box){if(!p)return null;if(d3){if(cell<BCST_3D_MIN)return null;if(box&&!(p.x>=box.left&&p.x<=box.right&&p.y>=box.top&&p.y<=box.bottom))return null;return{x:p.x,y:p.y-cell*.5,ay:"-100%"}}return{x:p.x,y:p.y-cell*.62,ay:"-50%"}}
function bcstRun(){if(!BCST_RAF&&typeof requestAnimationFrame==="function")BCST_RAF=requestAnimationFrame(bcstFrame)}
function bcstFrame(){BCST_RAF=0;const S=BCST_S;if(!S)return;const ok=S.mode==="odds"?/^#\/journey\/play/:/^#\/battle\//;
  if(!ok.test(location.hash||"")||!document.getElementById("bbox")){bcstOff();return}
  let o=document.getElementById("bcstOv");if(!o){bcstCss();o=document.createElement("div");o.id="bcstOv";o.setAttribute("aria-hidden","true");document.body.append(o)}
  const L=[];S.ids.forEach((x,q)=>{if(x)L.push([q,x])});const key=L.map(([q,x])=>q+":"+x.q).join(",")+(bcstEn()?"|en":"");
  if(key!==BCST_MK){BCST_MK=key;bcstSync(o,L)}
  o.style.visibility=bcstVeil()?"hidden":"";
  const a=bcstXY(40),c=bcstXY(41),cell=a&&c?Math.max(18,Math.min(90,Math.hypot(c.x-a.x,c.y-a.y))):36,d3=bcst3d();o.classList.toggle("d3",d3);let box=null;if(d3){try{box=PARK.v.el.getBoundingClientRect()}catch(e){}}
  for(const el of o.children){const g=bcstPlace(bcstXY(+el.dataset.sq),cell,d3,box);if(!g){el.style.display="none";continue}el.style.display="";el.style.transform=`translate(${g.x}px,${g.y}px) translate(-50%,${g.ay})`;if(el._bcstNew&&++el._bcstNew>2){el._bcstNew=0;el.style.transition=""}}
  BCST_RAF=requestAnimationFrame(bcstFrame)}
/* W311（12/2 #403 預驗）：名牌組合一變（走子、吃子）原本整個 innerHTML 重建，新元素從 translate(0,0) 帶 0.28 秒 transition，從畫面左上角飛到定位。
   改成照「哪顆冠名的子」（x.q＝起始格，一顆子一個）對上原本的元素：還在的只改 data-sq（照舊滑到新格）、被吃的拿掉、新的才建；
   新建的先關 transition（_bcstNew），第一次放好位置的下一幀才打開，所以新名牌直接出現在定位，不會飛 */
function bcstSync(o,L){const have=new Map();for(const el of Array.from(o.children))have.set(el.dataset.id,el);
  for(const[q,x]of L){const t=bcstT(x.nm);let el=have.get(x.q);if(el)have.delete(x.q);else{el=document.createElement("div");el.className="bcst "+(x.red?"r":"b");el.dataset.id=x.q;el.style.transition="none";el._bcstNew=1;o.append(el)}
    el.dataset.sq=String(q);if(el.textContent!==t)el.textContent=t}
  for(const el of have.values())el.remove()}
/* W310（12/2 #403 預驗：3D「走進青石園」入園畫面時名牌浮在入園圖上、蓋到標題字）：只靠 <html> 的 pk-veil 不夠（預驗看到封面在、名牌沒藏）——
   pk-veil 是全頁共用的旗子，可能被別的實例拿掉（例如另一座還沒露臉就收掉的園子：park3d destroy 在 !shown 時拿掉 pk-veil），這一座的封面卻還在。
   所以再直接看 #bbox 裡 3D 園子的封面：封面是 .park3d 底下含標題（.gt-t 入口圖、.ag-t 擂台、.xw-t 小帥走路）的那一層，還沒淡出（opacity 不是 0）就藏名牌 */
function bcstVeil(){try{const d=document.documentElement;if(d&&d.classList&&d.classList.contains("pk-veil"))return true;
  const bb=document.getElementById("bbox"),p=bb&&bb.querySelector&&bb.querySelector(".park3d");if(!p||p.style.display==="none")return false;
  for(const c of Array.from(p.children))if(c.querySelector&&c.querySelector(".gt-t,.ag-t,.xw-t"))return c.style.opacity!=="0";return false}catch(e){return false}}
function bcstOff(){BCST_S=null;BCST_MK="";if(BCST_RAF&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(BCST_RAF);BCST_RAF=0;try{const o=document.getElementById("bcstOv");if(o)o.remove()}catch(e){}}
/* 包既有函式（照 07u-women.js、07z9c-screen.js 的寫法；所有 function 宣告都先提升，這裡包得到） */
try{if(typeof lvWatch==="function"&&!lvWatch.bcst){const w0=lvWatch;lvWatch=function(st,v){const r=w0.apply(this,arguments);try{bcstOdds(st)}catch(e){}return r};lvWatch.bcst=1}}catch(e){}
try{if(typeof battleHold==="function"&&!battleHold.bcst){const h0=battleHold;battleHold=function(v,k,i,c){BCST_CUR=c||null;return h0.apply(this,arguments)};battleHold.bcst=1}}catch(e){}
try{if(typeof battleHoldOutro==="function"&&!battleHoldOutro.bcst){const o0=battleHoldOutro;battleHoldOutro=function(c){const r=o0.apply(this,arguments),cs=BCST_ON&&c&&BCST[c.id];return cs&&cs.end?r+bcstT(cs.end):r};battleHoldOutro.bcst=1}}catch(e){}
