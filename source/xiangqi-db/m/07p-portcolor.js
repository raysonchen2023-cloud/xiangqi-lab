/* ================= 🎨 渡口局部淡彩（意見回饋 769：「渡口可否根據目前的水墨風格再上一些色彩，讓玩家下船後，有很鮮明的從星槎來到這個朝代的感覺」）=================
   規劃 story/渡口上色_規劃.md。12 朝渡口（不含 classic 船艙）換成上色版 data/shipmap/port_<朝代>_c.webp：
   Gemini 上淡彩 → tools/portcolor_merge.py 合成（亮度＝原圖墨線、只取顏色並調淡），所以構圖與原圖完全一樣，PORT_SPOT／PORT_SIGHT 不用重量。
   從星槎「⚓ 下船」進來（shipPort）時播「方案 B」：先是原本的黑白水墨，顏色從船頭（左下）像墨暈一樣往岸上暈開約 1.7 秒，入口按鈕暈完才淡入；點一下圖可以跳過。
   不支援 mask-image 的瀏覽器退回「方案 A」（上色層從灰階淡成彩色）；prefers-reduced-motion 直接顯示上色圖、不動畫；從園子／驛站／擂台走回渡口直接顯示上色圖。
   上色圖載入失敗就留原圖。07k-inkfx 的動態設定照原圖的鍵（shipmap/port_<朝代>）借給 _c 用，旗子飄、燈火晃照常。
   由 07f-ship.js 的 Port 呼叫 portColor(v,k)；shipPort 在這裡包一層記下「剛下船」。開關：常數 PORTC_ON。 */
const PORTC_ON=true;
const PORTC_ERAS=["qin","han","sanguo","weijin","nanbei","sui","tang","wudai","song","yuan","ming","qing","classic"];   /* 11/16 雲河渡口（classic）也上色：data/shipmap/port_classic_c.webp、_f.webp */
/* 意見回饋 773（開發者看過 1710 版：「還是沒有抵達當朝代的強烈視覺感，希望漸漸轉為全彩水墨畫風」）：全彩水墨版 data/shipmap/port_<朝代>_f.webp
   （Gemini 重彩上色 → portcolor_merge.py --full：墨線仍是原圖，色塊深淺也跟上色版）。下船時分兩段：先淡彩 _c 從船頭暈開，再整張漸漸轉成全彩 _f，共約 3.5 秒；
   停留與走回來直接顯示 _f。PORTF_ERAS＝已經有 _f 的朝代（11/8 唐宋給開發者看過「濃度可以」，12 朝都做好了）；_f 載入失敗退回 _c、再退回原圖。開關 PORTF_ON。 */
const PORTF_ON=true;
const PORTF_ERAS=["qin","han","sanguo","weijin","nanbei","sui","tang","wudai","song","yuan","ming","qing","classic"];
const PC={at:0,k:null,css:false};
(function(){if(typeof shipPort!=="function")return;const f=shipPort;shipPort=function(k){PC.at=Date.now();PC.k=k;return f.apply(this,arguments)}})();
function pcCss(){if(PC.css)return;PC.css=true;const s=document.createElement("style");s.id="pcCss";
  s.textContent=`.shp-page .pc-col{position:absolute;left:0;top:0;width:100%;height:auto;display:block;pointer-events:none}
.shp-page.pc-run .shp-spot,.shp-page.pc-run .po-sight{opacity:0;pointer-events:none}.shp-page.pc-run .ifx{opacity:0}
.shp-page.pc-in .shp-spot,.shp-page.pc-in .po-sight{animation:pcIn .55s ease both}
@keyframes pcIn{from{opacity:0}to{opacity:1}}`;document.head.append(s)}
function pcIfx(){try{if(typeof ifxData!=="function"||!(typeof ifxOn==="function"&&ifxOn()))return Promise.resolve();
  return ifxData().then(M=>{if(M)for(const e of PORTC_ERAS){const a=M["shipmap/port_"+e];if(a)for(const x of["_c","_f"])if(!M["shipmap/port_"+e+x])M["shipmap/port_"+e+x]=a}}).catch(()=>{})}catch(e){return Promise.resolve()}}
function pcSet(img,src,orig){{const F=img.closest&&img.closest(".shp-page");if(F&&F.dataset.scw)return}   /* W107-L：上色過場播到一半轉成橫式圖，不要把圖換回直的（審查 #165 建議） */const L=[].concat(src);let i=0;img.onerror=()=>{const u=String(img.src||"");if(img.dataset&&img.dataset.cdnTry&&typeof XQ_CDN==="string"&&u.indexOf(XQ_CDN)===0&&img._pcCdn!==u){img._pcCdn=u;return}   /* 12/20：同源載不到時 00-util 剛改去 CDN 補抓（寫實圖只放 CDN），先等那一次，CDN 也失敗才換下一張（跟 07z hmwFail 同一招） */
  i++;if(img.dataset)delete img.dataset.cdnTry;img._pcCdn="";if(i<L.length)img.src=L[i];else{img.onerror=null;img.src=orig}};pcIfx();if(img.dataset)delete img.dataset.cdnTry;img._pcCdn="";img.src=L[0]}
function portColor(v,k){if(!PORTC_ON||!PORTC_ERAS.includes(k))return;const P=v&&v.querySelector(".shp-page.cq"),img=P&&P.querySelector(":scope>img");if(!img)return;
  if(P.dataset.scw)return;   /* W107-L：iPad 橫向用全彩橫式圖（07f portScw），不跑下船上色過場；轉回直向時 07sw 換回全彩直圖 */
  /* 12/20：寫實開關（07ar artReal）有寫實版就用 */
  const AR=u=>typeof artReal==="function"?artReal(u):u,orig=img.getAttribute("src"),src=AR("data/shipmap/port_"+k+"_c.webp"),full=PORTF_ON&&PORTF_ERAS.includes(k)?AR("data/shipmap/port_"+k+"_f.webp"):null,arr=PC.k===k&&Date.now()-PC.at<15000;PC.at=0;PC.k=null;
  let rm=false;try{rm=matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
  if(!arr||rm){pcSet(img,full?[full,src]:src,orig);return}
  pcCss();P.classList.add("pc-run");
  /* 回饋 835（開發者 11/9 選：過場點兩下跳過）：上色圖還在載、或等步行小卡收掉的那段（入口按鈕已經藏起來）點圖也能跳過＝直接換成最後那張圖、入口馬上出來 */
  let sk=false;const sk0=e=>{e.stopPropagation();e.preventDefault();if(sk)return;sk=true;P.removeEventListener("click",sk0,true);pcSet(img,full?[full,src]:src,orig);P.classList.remove("pc-run")};P.addEventListener("click",sk0,true);
  const ld=u=>new Promise(r=>{if(!u)return r(null);const i=new Image();i.decoding="async";i.onload=()=>r(u);i.onerror=()=>r(null);i.src=u});
  Promise.all([ld(src),ld(full)]).then(([c,f])=>{if(!P.isConnected||sk)return;if(!c&&!f){P.removeEventListener("click",sk0,true);P.classList.remove("pc-run");return}
    let n=0;const wait=()=>{if(!P.isConnected)return;if(document.querySelector(".walkc")&&n++<40){setTimeout(wait,100);return}setTimeout(()=>{if(sk)return;P.removeEventListener("click",sk0,true);pcRun(P,img,c||f,orig,c&&f)},350)};wait()})}   /* 回饋 835：已經點過跳過就不播 */
function pcRun(P,img,src,orig,full){if(!P.isConnected)return;if(P.dataset.scw){P.classList.remove("pc-run");return}   /* W107-L：已經換成 iPad 橫式圖就不播（過場是照直圖做的） */
  const mkO=u=>{const o=document.createElement("img");o.className="pc-col";o.alt="";o.src=u;return o};
  const o=mkO(src),o2=full?mkO(full):null;img.after(o);if(o2){o2.style.opacity="0";o.after(o2)}
  const fin_src=full||src;
  const sup=p=>{try{return CSS.supports(p,"radial-gradient(#000,transparent)")}catch(e){return false}};
  const mk=sup("mask-image")?"maskImage":sup("-webkit-mask-image")?"webkitMaskImage":null;
  let done=false,raf=0;
  const end=()=>{if(done)return;done=true;cancelAnimationFrame(raf);P.removeEventListener("click",skip,true);img.style.filter="";   /* 驛站（yzColor）的底圖是灰階起點，播完拿掉 */
    const fin=()=>{o.remove();if(o2)o2.remove();P.classList.remove("pc-run");P.classList.add("pc-in");setTimeout(()=>P.classList.remove("pc-in"),700)};
    img.addEventListener("load",fin,{once:true});img.addEventListener("error",fin,{once:true});pcSet(img,full?[full,src]:src,orig);if(img.complete&&img.naturalWidth&&img.getAttribute("src")===fin_src)setTimeout(fin,30)};
  const skip=e=>{e.stopPropagation();e.preventDefault();end()};P.addEventListener("click",skip,true);
  P._pcStop=()=>{done=true;cancelAnimationFrame(raf);P.removeEventListener("click",skip,true);o.remove();if(o2)o2.remove();delete P._pcStop};   /* 07f portScwStop：播到一半轉成橫式圖，直接收掉，不等底圖換回直的 */
  const T1=1700,T2=o2?1700:0,t0=performance.now(),ease=t=>1-Math.pow(1-t,2.2),io=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  if(mk)o.style[mk]="radial-gradient(circle at 10% 96%,#000 0%,transparent 0%)";else{o.style.filter="grayscale(1)"}
  const step=now=>{if(done)return;if(!o.isConnected){end();return}const e=now-t0,t=Math.min(1,e/T1);
    if(mk){const r=ease(t)*150;o.style[mk]=t>=1?"none":`radial-gradient(circle at 10% 96%,#000 ${Math.max(0,r-34).toFixed(1)}%,rgba(0,0,0,.55) ${Math.max(0,r-14).toFixed(1)}%,transparent ${r.toFixed(1)}%)`}
    else o.style.filter=`grayscale(${(1-io(t)).toFixed(3)})`;
    if(o2&&e>T1)o2.style.opacity=io(Math.min(1,(e-T1)/T2)).toFixed(3);
    if(e<T1+T2)raf=requestAnimationFrame(step);else end()};raf=requestAnimationFrame(step)}
/* 11/16 開發者「渡口/驛站都是用最一開始調色的方式漸漸變成有顏色」（選單：雲河渡口＋13 驛站）：驛站進門時也從水墨暈開成全彩。
   驛站沒有黑白原圖：底下的 img 先用淡彩 _c 加灰階濾鏡當水墨起點，pcRun 從左下暈開淡彩、再轉全彩 _f，播完拿掉濾鏡（pcRun 的 end）。
   每次開 App、每個驛站第一次進門播一次（sessionStorage yzcSeen），之後直接全彩；減少動態直接全彩；圖 4 秒內沒載好也直接全彩；點一下跳過（pcRun）。
   由 07m-yizhan.js 的驛站頁插好以後呼叫。開關 YZC_ON */
const YZC_ON=true;
function yzColor(P,k){if(!YZC_ON||!P||!P.isConnected||!k||(P.dataset&&P.dataset.scw))return;   /* W107-L：iPad 橫向換成橫式圖（07sw）時不播：淡彩 _c 只有直式圖 */const img=P.querySelector(":scope>img");if(!img)return;
  let seen={},rm=false;try{seen=JSON.parse(sessionStorage.getItem("yzcSeen")||"{}")||{}}catch(e){}try{rm=matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
  if(seen[k]||rm)return;seen[k]=1;try{sessionStorage.setItem("yzcSeen",JSON.stringify(seen))}catch(e){}
  const q=k==="classic"&&typeof YZ_CLV!=="undefined"?"?v="+YZ_CLV:"",c="data/yizhan/"+k+"_c.webp"+q,f="data/yizhan/"+k+"_f.webp"+q,orig=img.getAttribute("src");
  pcCss();P.classList.add("pc-run");img.style.filter="grayscale(1)";img.src=c;
  let gone=false;const quit=()=>{if(gone)return;gone=true;img.style.filter="";P.classList.remove("pc-run");img.src=orig};
  const to=setTimeout(quit,4000);const ld=u=>new Promise(r=>{const i=new Image();i.decoding="async";i.onload=()=>r(u);i.onerror=()=>r(null);i.src=u});
  Promise.all([ld(c),ld(f)]).then(([cc,ff])=>{clearTimeout(to);if(gone||!P.isConnected)return;if(!cc&&!ff){quit();return}gone=true;setTimeout(()=>pcRun(P,img,cc||ff,orig,cc&&ff),250)})}
