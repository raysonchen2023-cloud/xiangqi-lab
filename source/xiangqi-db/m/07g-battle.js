/* ================= ⚔ 古戰場・戰役題卡＋朝代戰役地圖（意見回饋 725 方案 A＋B，開發者 11/7 選定；方案在 story/經典戰役玩法方案_725_v2.md）=================
   渡口頁「擂台」旁多一扇門「⚔ 古戰場」→ #/battle：上方是那一朝的疆域地圖（data/eramap/<朝代>.webp＋realms.json 疆域＋labels.json 地名），5 場戰役照經緯度標在實際地點，
   照年代連成一條戰役路線（打下一場，路線延伸到下一場；已蓋印的點變實心印）；下方是 5 張戰役卡。跟渡口同樣的鎖定規則（停靠過的朝代才進得來）；船艙沒有古戰場。
   卡片資料 data/canju/battles.json（tools/battles_build.js 從 story/battles_list.json＋battles_geo.json 產生：12 朝 × 5 場；eras＝{朝代:[卡]}，lessons＝{道理:標籤組}，holds／odds＝玩法模板的設定）。
   配圖 data/battles/<id>.webp（4:3），沒有圖時顯示渡口圖淡墨底＋戰役名。
   路線順序：照年代一場一場打（第 i 場要先打下第 i−1 場；方案 A 時期不照順序蓋過的印照樣算，那一場的下一場也會開）。
   三種玩法（卡片的 play）：
     沒有 play＝殘局題（方案 A）：#/canju/b/<朝代>/<第幾張>（07c-canju.js 的解題畫面，07e-garden2.js 的 cjXMode 轉過來；不算茶單）。
       題目照航行難度（DIFF.band）從題庫挑「標籤對得上那張卡的道理」的題（data/canju/tags.json），12 朝一起挑、盡量不重複，不碰茶單保留題和星槎的題；挑不到退回那一朝的千秋殘局題。
     play.t＝hold（守城撐 N 步）：#/battle/<朝代>/<第幾張> → 07-legend.js jLevel 跑星槎小關同一種 relay 自由段：敵軍先動，你走滿 N 步，不被將死、仕相一顆都不能丟（holds 的局面、N、電腦等級照航行難度）。進度存 jRunB。
     play.t＝odds（讓子對弈）：#/battle/<朝代>/<第幾張> 說明頁 → jStart 開整盤對弈（journey＝bt:<朝代>:<第幾張>），你執紅先拿掉幾顆子（兵少的一方），贏了才蓋印；結果視窗在 08b-cpugame.js 轉給 battleResultModal。
   存檔（舊版，11/8 前）：battleSeal＝{朝代:{第幾張:{at,h,id}}}（不看答案打下來就蓋戰役印；h＝用過提示）——現在改照戰役 id 記，見下面意見回饋 767 那段；battleTitle＝{朝代:時間}（一朝 5 場集滿：稱號「〇・百戰之將」＋那一朝一件珍品，用 07c-canju.js 的 cjRelic）；
   battleSeen＝{朝代:路線畫到第幾場}（只在這台裝置，用來播「路線延伸」的動畫）。
   意見回饋 767（開發者 11/8 定案）：每朝 25 場照年份排、每 5 場一卷，資料改讀 data/canju/battles2.json（舊的 battles.json 留給還沒更新的舊程式）。
     存檔改成照戰役 id 記：battleSeal＝{朝代:{戰役id:{at,h,id,c}}}（id＝題目，c＝戰役 id）；battlePlan＝{朝代:{戰役id:…}}。舊存檔（照第幾張記）由 battleMig 搬一次：
     舊的第 i 張一定是「朝代_(i+1)」，照這張表換成 id；舊資料先整份備份到 battleSeal0；記號 battleMig＝{v:2,at}。之後只要看到數字 key（例如雲端還原了舊備份、舊程式又蓋了印）就再搬一次，結果一樣。
     開卷：前一卷打下 3 場（前一卷還沒上線滿 3 場就要全部），或這一卷已經有印；卷內照年份一場一場打。
     集滿：每卷 5 場都上線而且都打下 → battleVolY＝{朝代:{卷:時間}}，修為 +30＋珍品；舊版已經領過的次數記在 battleVolLegacy＝{朝代:{n,used}}，先拿來抵（不重複領），抵完才發。
     第一次集滿任何一卷：稱號「〇・百戰之將」（battleTitle，舊版拿到的照留）；一朝 25 場全部打下：「〇・千古名將」（battleGrand）。
   總開關 BTL_Y_ON（照年份五卷）：false＝卡片、順序、集滿獎勵、說明文字都跟 11/8 前線上版一樣（讀 battles.json，卷一＝百戰之將、卷二＝battleVol），存檔也不動（照第幾張記，程式在記憶體裡換成 id，寫回時換回第幾張；修為紀錄、journey id 也是線上版的格式）；
     true＝讀 battles2.json、照年份分卷、存檔搬家（battleMig，舊資料備份在 battleSeal0）、battleVolY＋battleVolLegacy 抵扣。battleVolLegacy 在第一次用 true 的時候才照當時的 battleTitle／battleVol 算（battleLegacy），所以關著的期間玩家照舊領的獎勵也會算進去。 */
/* 開發者 11/9（收集系統合併方案）：每場打下來的「戰役印」畫面上改叫「已攻下」、畫成小旗（用過提示＝空心旗）；存檔照舊是 battleSeal。
   有一卷 5 場都打下來＝那一朝千秋印的「古戰場」那一邊亮（07i2-seal.js sealSideAt）；battleMarkId 回傳 sealNew＝這一次剛亮。 */
const BTL_Y_ON=true;
const BTL_FILE=BTL_Y_ON?"data/canju/battles2.json":"data/canju/battles.json";
let BATTLE_P=null,BATTLE_PK={},BATTLE_LAST=null;
function battleData(){return BATTLE_P||(BATTLE_P=Promise.all([fetch(BTL_FILE).then(r=>{if(!r.ok)throw new Error("戰役資料載入失敗（"+r.status+"）");return r.json()}),fetch("data/canju/tags.json").then(r=>r.ok?r.json():{tags:{}}).catch(()=>({tags:{}})),cjData(),
    fetch("data/eramap/realms.json").then(r=>r.ok?r.json():null).catch(()=>null),fetch("data/eramap/labels.json").then(r=>r.ok?r.json():null).catch(()=>null)])
  .then(([B,T,D,RJ,LJ])=>({B,T,D,RJ,LJ})).catch(e=>{BATTLE_P=null;throw e}))}
/* ---------- 存檔搬家（照第幾張記 → 照戰役 id 記），見檔頭 ---------- */
const BTL_NUM=x=>/^\d+$/.test(String(x));
function battleMigMap(o,k){const N={};for(const[x,v]of Object.entries(o||{})){if(!v)continue;const id=BTL_NUM(x)?k+"_"+(+x+1):x,p=N[id];N[id]=!p?v:{...p,...v,at:Math.min(+p.at||Infinity,+v.at||Infinity),h:Math.min(p.h|0,v.h|0)}}return N}
function battleMig(){if(!BTL_Y_ON)return false;try{const A=store.get("battleSeal",{})||{},P=store.get("battlePlan",{})||{},has=o=>Object.values(o||{}).some(E=>E&&typeof E==="object"&&Object.keys(E).some(BTL_NUM));
    if(!has(A)&&!has(P))return false;
    if(!store.get("battleSeal0",null))store.set("battleSeal0",{at:Date.now(),seal:JSON.parse(JSON.stringify(A)),plan:JSON.parse(JSON.stringify(P)),title:store.get("battleTitle",{})||{},vol:store.get("battleVol",{})||{}});
    let n=0;
    for(const k of Object.keys(A)){const E=A[k];if(!E||typeof E!=="object"||!Object.keys(E).some(BTL_NUM))continue;n+=Object.keys(E).filter(BTL_NUM).length;const N=battleMigMap(E,k);for(const id in N)N[id]={...N[id],c:id};A[k]=N}
    for(const k of Object.keys(P))if(P[k]&&typeof P[k]==="object"&&Object.keys(P[k]).some(BTL_NUM))P[k]=battleMigMap(P[k],k);
    store.set("battleSeal",A);store.set("battlePlan",P);
    /* 修為紀錄：舊鍵 bt:<朝代>:<第幾張> 補一個新鍵 bt:<戰役id>（舊鍵留著），同一場不會再領一次 +15 */
    {const K=store.get("xpKeys",{})||{};let ch=0;for(const q of Object.keys(K)){const m=/^bt:([a-z]+):(\d+)$/.exec(q);if(m){const nk="bt:"+m[1]+"_"+(+m[2]+1);if(!K[nk]){K[nk]=1;ch=1}}}if(ch)store.set("xpKeys",K)}
    {const R=store.get("jRunB",null),m=R&&/^bt:(\w+):(\d+)(:.*)?$/.exec(R.id||"");if(m){R.id="bt:"+m[1]+":"+m[1]+"_"+(+m[2]+1)+(m[3]||"");store.set("jRunB",R)}}
    {const J=store.get("jPending",null),m=J&&/^bt:(\w+):(\d+)$/.exec(J.id||"");if(m){J.id="bt:"+m[1]+":"+m[1]+"_"+(+m[2]+1);store.set("jPending",J)}}
    try{store.set("battleSeen",{});sessionStorage.removeItem("btAt")}catch(e){}
    store.set("battleMig",{v:2,at:Date.now(),n});return true}catch(e){return false}}
try{battleMig()}catch(e){}
/* 舊版已經領過幾次集滿獎勵（舊卷一＝百戰之將、舊卷二起＝battleVol）：BTL_Y_ON 第一次打開時記一次（_at），之後新卷集滿先抵這個數 */
function battleLegacy(){const L0=store.get("battleVolLegacy",null);if(L0&&L0._at)return L0;const T=store.get("battleTitle",{})||{},V=store.get("battleVol",{})||{},LG={_at:Date.now()};
  for(const k of new Set([...Object.keys(T),...Object.keys(V)]))LG[k]={n:(T[k]?1:0)+Object.keys(V[k]||{}).length,used:0};store.set("battleVolLegacy",LG);return LG}
if(BTL_Y_ON)try{battleLegacy()}catch(e){}
/* 照 id 記的原始存檔（{朝代:{戰役id:印}}） */
/* 總開關關著：存檔一個字都不改（跟線上版一樣照第幾張記），這裡只在記憶體裡換成 id 給程式用；寫回時再換回第幾張（battleSealSave） */
const battleSealsId=()=>{if(!BTL_Y_ON){const A=store.get("battleSeal",{})||{},o={};for(const k of Object.keys(A))o[k]=battleMigMap(A[k],k);return o}battleMig();return store.get("battleSeal",{})||{}};
/* 戰役 id → 線上版的第幾張（qin_3 → "2"）；開關打開時就是 id 本身。用在 battleSeal、battlePlan、修為紀錄、journey id */
const battleNumKey=(k,cid)=>{const t=String(cid||"");return t.startsWith(k+"_")&&BTL_NUM(t.slice(k.length+1))?String(+t.slice(k.length+1)-1):t};
const battleKey=(k,cid)=>BTL_Y_ON?cid:battleNumKey(k,cid);
function battleSealSave(A){if(BTL_Y_ON){store.set("battleSeal",A);return}const o={};for(const k of Object.keys(A)){const m={};for(const[q,v]of Object.entries(A[k]||{})){if(!v)continue;const{c,...x}=v;m[battleNumKey(k,q)]=x}o[k]=m}store.set("battleSeal",o)}
/* 畫面用：{朝代:{第幾張:印}}（照現在 battles2.json 的順序換成位置，跟以前的程式一樣用 S[i]） */
const battleSeals=()=>{const A=battleSealsId(),o={};for(const k of Object.keys(A)){const C=BATTLE_CARDS[k]||[],E=A[k]||{},m={};C.forEach((c,i)=>{if(c&&E[c.id])m[i]=E[c.id]});o[k]=m}return o};
/* 照 journey／關卡 id 找戰役：bt:<朝代>:<戰役id>（舊版是 bt:<朝代>:<第幾張>，照舊表換成 id） */
function battleJ(j){const p=String(j||"").split(":"),k=p[1]||"";let id=p[2]||"";if(BTL_NUM(id))id=k+"_"+(+id+1);const i=(BATTLE_CARDS[k]||[]).findIndex(c=>c&&c.id===id);return{k,id,i}}
function battleCardJ(j){const r=battleJ(j);return r.i>=0?BATTLE_CARDS[r.k][r.i]:null}
const battleTitleOf=k=>(store.get("battleGrand",{})||{})[k]?shipShort(k)+"・千古名將":(store.get("battleTitle",{})||{})[k]?shipShort(k)+"・百戰之將":"";
/* 稱號（06-cpu.js XQ_TITLE：排在千秋盃、擂台後面，將令、棋罐前面）：最近集滿的那一朝；意見回饋 767：一朝全部（5 卷 25 場）打下來是「〇・千古名將」，排在百戰之將前面 */
function battleTitle(){try{const G=store.get("battleGrand",{})||{},g=Object.keys(G).sort((a,b)=>G[b]-G[a])[0];if(g)return shipShort(g)+"・千古名將";const T=store.get("battleTitle",{})||{},k=Object.keys(T).sort((a,b)=>T[b]-T[a])[0];return k?shipShort(k)+"・百戰之將":""}catch(e){return""}}
const battleMode=c=>(c&&c.play&&c.play.t)||"puzzle";
/* 守城玩法的名稱：不是守城牆的（例如尾隨敵軍、攔截援軍、封鎖湖面），資料寫 play.nm，卡面就不寫「守城」（史學顧問 11/8） */
const battleHoldNm=c=>c&&c.play&&c.play.nm?"🛡 "+c.play.nm:"🏯 守城";
/* 照年代一場一場打：第一場一直開著；前一場打下來（或這一場已經蓋過印）才開 */
const battleOpen=(k,i,S)=>{S=S||battleSeals()[k]||{};const C=BATTLE_CARDS[k]||[];if(!C[i])return i===0;if(S[i])return true;const vo=C[i].vol||1,f=C.findIndex(z=>((z&&z.vol)||1)===vo);
  if(i!==f)return!!S[i-1];return battleVolOpen(k,vo,S)};   /* 意見回饋 767 分卷：每卷第一場看 battleVolOpen；卷內照年份一場一場打（蓋過印的那張一直開著，也帶開下一張） */
const BTL_VN=["","一","二","三","四","五","六","七","八","九"];
const battleVolOf=(k,i)=>(((BATTLE_CARDS[k]||[])[i]||{}).vol)||1;
/* 前一卷（有上線場次的前一卷）要打下幾場，這一卷才開：3 場；前一卷上線不到 3 場就要全部 */
function battleVolNeed(k,vo){const C=BATTLE_CARDS[k]||[],vs=[...new Set(C.map(c=>c.vol||1))].sort((a,b)=>a-b),j=vs.indexOf(vo);if(j<=0)return null;const pv=vs[j-1];return{pv,need:Math.min(3,C.filter(c=>(c.vol||1)===pv).length)}}
/* 加場（c.ext，07g8-rear12.js 的殿後）：打下任何 3 場就開，不看前一卷；不算進「千古名將」 */
const battleVolExt=(k,vo)=>(BATTLE_CARDS[k]||[]).some(c=>c&&c.ext&&(c.vol||1)===vo);
const battleVolNm=(k,vo)=>battleVolExt(k,vo)?(btgEn()?"Rearguard":"殿後"):"卷"+(BTL_VN[vo]||vo);
function battleVolOpen(k,vo,S){S=S||battleSeals()[k]||{};const C=BATTLE_CARDS[k]||[],q=battleVolNeed(k,vo);if(!q)return true;
  if(battleVolExt(k,vo))return C.filter((c,i)=>S[i]).length>=3;
  if(C.some((c,i)=>(c.vol||1)===vo&&S[i]))return true;   /* 這一卷已經有印（舊版打下、搬家帶過來的）：直接開，不吃虧 */
  if(battleVolSeals(k,q.pv,S)>=q.need){battleVolKeep(k,vo);return true}
  return battleVolWas(k,vo)||battleVolOld(k,vo,S)}
/* 開發者 11/9「已開的保持開」：卷三～五補進 109 場後，前一卷從 1、2 場變 5 場、要打下 3 場，舊玩家已經開的卷會被鎖回去。
   ①照補場前的規則（只算沒有 wave 的舊場次）重算，當時開了的照樣開；②開過的卷記在 store.btlVO，以後規則再變也不鎖回 */
function battleVolWas(k,vo){try{const o=store.get("btlVO",{})||{};return!!(o[k]&&o[k][vo])}catch(e){return false}}
function battleVolKeep(k,vo){try{const o=store.get("btlVO",{})||{};if(o[k]&&o[k][vo])return;(o[k]=o[k]||{})[vo]=1;store.set("btlVO",o)}catch(e){}}
function battleVolOld(k,vo,S){const C=BATTLE_CARDS[k]||[],old=C.map((c,i)=>[c,i]).filter(([c])=>!c.wave),vs=[...new Set(old.map(([c])=>c.vol||1))].sort((a,b)=>a-b),j=vs.indexOf(vo);if(j<=0)return false;
  const pv=vs[j-1],P=old.filter(([c])=>(c.vol||1)===pv),need=Math.min(3,P.length),got=P.filter(([c,i])=>S[i]).length;if(got>=need){battleVolKeep(k,vo);return true}return false}
function battleLockTxt(k,i){const C=BATTLE_CARDS[k]||[],vo=battleVolOf(k,i),q=battleVolNeed(k,vo);if(q&&battleVolExt(k,vo))return"先打下任何 3 場，殿後才會開";if(q&&C.findIndex(z=>(z.vol||1)===vo)===i)return`卷${BTL_VN[q.pv]||q.pv}先打下 ${q.need} 場，卷${BTL_VN[vo]||vo}才會開`;return`先打下「${(C[i-1]||{}).name||"前一場"}」`}
function battleVolSeals(k,vo,S){S=S||battleSeals()[k]||{};return(BATTLE_CARDS[k]||[]).filter((c,i)=>((c.vol||1)===vo)&&S[i]).length}
const battleHref=(k,i,c)=>battleMode(c)==="puzzle"&&!(c&&c.flag)?"#/canju/b/"+k+"/"+i:"#/battle/"+k+"/"+i;   /* 旗艦戰役（方案 C）一律先到 #/battle/<朝代>/<第幾張> 的軍師獻策 */
/* 方案 C 軍師獻策：這次打開 App 選對過哪幾場（選對才照原本的玩法開打；battlePlan 存每場第一次選對的時間和選錯幾次） */
const BATTLE_PLAN_OK={};
/* W202（12/1 開發者選單「看第幾次選對」）：第幾次選對決定開局優勢。這次打開 App 還沒選對前選錯幾次記在這裡（離開這一頁再回來不歸零） */
const BATTLE_PLAN_MS={};
/* 打完這一場，下一步去哪：先找後面開著、還沒蓋印的，再找前面的；都打完回 -1 */
function battleNextIdx(k,i){const N=(BATTLE_CARDS[k]||[]).length,S=battleSeals()[k]||{};for(let j=1;j<N;j++){const x=(i+j)%N;if(!S[x]&&battleOpen(k,x,S))return x}return-1}
/* 星槎 SHIP_PLAN 在任何難度用到的題都不拿來當戰役題（不然換個難度就撞題） */
function battlePlanIds(){const o=[];try{for(const k in SHIP_PLAN){const Pl=SHIP_PLAN[k];if(typeof Pl.story==="string")o.push(Pl.story);if(Pl.warm)o.push(Pl.warm);if(Pl.byDiff&&typeof Pl.byDiff==="object")for(const d in Pl.byDiff)o.push(...Pl.byDiff[d])}}catch(e){}return o.filter(Boolean)}
function battleHash(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}
/* 殘局題的卡各配哪一題（照目前的航行難度；守城、讓子的卡不配題＝null）。12 朝一起挑（照航線順序），盡量不重複；同一朝一定不重複。
   不拿茶單保留題、星槎 SHIP_PLAN 在任何難度用到的題——只有守和題（xh-，相站第 3 題）例外：守城、守和這類道理的仗少了它們就沒題可配 */
/* W159（12/03，開發者選「題目固定，難度只調提示」）：殘局仗每一場固定一題，一律照「入局」（第 2 檔，預設難度）的題目範圍挑；換難度只改每天送幾次提示，不再換題。
   原本照目前難度挑，同一場仗換個難度就變成另一個局面（11/26 外部複審「同一戰役換難度變質」）。打下的紀錄照戰役卡記，不受影響。 */
const BTL_PK_DN=2,battlePkKey=k=>k+"|"+BTL_PK_DN;
async function battlePicks(k){const{B,T,D}=await battleData(),dn=BTL_PK_DN,key=battlePkKey(k);if(BATTLE_PK[key])return BATTLE_PK[key];
  const tags=T.tags||{},[lo,hi]=DIFF[BTL_PK_DN-1].band;
  const skip=new Set([...(typeof cjReserved==="function"?cjReserved():[]),...(typeof shipReserved==="function"?shipReserved(D,BTL_PK_DN):[]),...battlePlanIds()].filter(id=>!/^xh-/.test(id))),used=new Set();
  const pool=[...D.items,...Object.values(D.byId).filter(P=>P.hold&&!D.items.includes(P))].filter(P=>tags[P.id]&&P.tree&&!skip.has(P.id));
  try{await shipBank()}catch(e){}
  const eras=[...SHIP_ROUTE.filter(e=>(B.eras||{})[e]),...Object.keys(B.eras||{}).filter(e=>!SHIP_ROUTE.includes(e))];
  /* 挑題批次（卡的 wave，沒寫＝1）：先替第 1 批的卡挑完 12 朝，再挑第 2 批…。後來才上線的卡寫 wave:2，這樣舊卡配到的題跟加卡前一模一樣（每一批內還是照航線、照卡片順序挑） */
  const MINE={},FB={},waves=[...new Set(eras.flatMap(e=>(B.eras[e]||[]).map(c=>+c.wave||1)))].sort((a,b)=>a-b);
  for(const e of eras){MINE[e]=new Set();FB[e]=((typeof shipBuild==="function"?(()=>{try{return shipBuild(D,BTL_PK_DN).stops[e]}catch(x){return null}})():null)||[]).slice();   /* W159：後備題也照入局那一份星槎題，不跟著目前難度變 */BATTLE_PK[e+"|"+dn]=(B.eras[e]||[]).map(()=>null)}
  for(const wv of waves)for(const e of eras){const mine=MINE[e],fb=FB[e],out=BATTLE_PK[e+"|"+dn];
    (B.eras[e]||[]).forEach((c,i)=>{if((+c.wave||1)!==wv||battleMode(c)!=="puzzle")return;const groups=(B.lessons||{})[c.lesson]||[];let id=null;
      for(let w=0;w<=3&&!id;w++)for(const reuse of [false,true])for(const g of groups){if(id)break;const ok=P=>!mine.has(P.id)&&(reuse||!used.has(P.id))&&g.every(t=>tags[P.id].includes(t))&&+P.d>=lo-w&&+P.d<=hi+w;   /* 先放寬題組、再用別朝用過的題、最後才放寬難度（W201，11/28 外部審核第 15 項：原本寧可把難度往上放寬到 +3 也不重複，最簡單的「聽書」有 84 題超過上限 3；題庫在低難度的題不夠 223 場分，不重複就一定超出。同一朝裡照舊不重複） */
        const cand=pool.filter(ok);if(cand.length){cand.sort((a,b)=>battleHash(c.id+a.id)-battleHash(c.id+b.id));id=cand[0].id}}
      if(!id)id=fb.find(x=>!mine.has(x))||null;   /* 挑不到同主題的題：退回這一朝的千秋殘局題 */
      if(id){mine.add(id);used.add(id)}out[i]=id})}
  /* W213 特製局：照上面挑完（其他場配到的題跟以前一模一樣）才把有特製局的那一場換成特製局，題目併進題庫 byId（解題頁、軍師獻策的開局棋盤都從這裡讀） */
  for(const e of eras)(B.eras[e]||[]).forEach((c,i)=>{const sp=btspOf(c);if(sp&&battleMode(c)==="puzzle"){D.byId[sp.id]=sp;BATTLE_PK[e+"|"+dn][i]=sp.id}});
  return BATTLE_PK[key]||[]}
/* ---------- W213 古戰場特製局（12/2 開發者選單「兩手內將死才過關」）----------
   旗艦戰役不從題庫挑題，改用專門擺的局面，照 07c-canju.js 解題畫面同一套解答樹判：只有走完整條解答才算打下來，其他著法都算走錯（退回重想），不另起一套判定。
   第一場：桂陵之戰（qin_1）。盤面用 Pikafish 深度 22 驗過（驗證腳本 w213-guiling-verify.js 在開發者本機的 xiangqi-db/tools，不在公開倉庫；要重現，把下面的 fen 交給 Pikafish 深度 22 逐手分析即可）：俥九平四將軍後黑方只有車9平6 一手，紅方只有俥四進二一手殺。
   黑車在 i7 順直線捉 i4 的紅傌＝魏軍圍趙；紅方不救傌、平俥將軍＝攻其必救；黑車只好放下傌回防，被吃絕殺＝桂陵大敗回師的魏軍。
   走錯的說明（XM.wrong）：wh＝被捉的那顆子（第一手動它＝救傌）、w0h／w0／w1＝第一手救傌／第一手其他／第二手走別的。說明文字 12/04 開發者選單選「送 Gemini 核」，照複核意見改過提示二與三句走錯說明（史料：《史記·孫子吳起列傳》）；解完卡與題目照原樣。 */
const BTSP_GUILING={id:"btsp-guiling",t:"短殺",fen:"5k3/9/8r/9/R8/8N/9/9/9/4K4",side:"r",n:2,d:3,kill:"將死",src:{era:"",year:"",book:"古戰場特製局",title:"桂陵之戰"},
  task:"黑車正在捉你的傌。2 步之內將死對方（對方每步都會用最頑強的應法）",
  hint:["先別急著救傌：對方有沒有一定得回頭救的地方？","黑車放棄吃傌、回來擋將了——但它擋得住嗎？"],
  line:["a5f5","i7f7","f5f7"],
  tree:{o:{a5f5:["i7f7",{o:{f5f7:["",null]},w:"i4h2 x;i4g3 x;i4g5 x;i4h6 x;f5f0 x;f5f1 x;f5f2 x;f5f3 x;f5f4 x;f5a5 x;f5b5 x;f5c5 x;f5d5 x;f5e5 x;f5g5 x;f5h5 x;f5i5 x;f5f6 x;e0d0 x;e0f0 x;e0e1 x"}]},
    w:"i4h2 x;i4g3 x;i4g5 x;i4h6 x;a5a0 x;a5a1 x;a5a2 x;a5a3 x;a5a4 x;a5b5 x;a5c5 x;a5d5 x;a5e5 x;a5g5 x;a5h5 x;a5i5 x;a5a6 x;a5a7 x;a5a8 x;a5a9 x;e0d0 x;e0e1 x"},
  wh:"i4",
  w0h:"你忙著救傌，就像田忌想直奔邯鄲救趙：去硬碰敵軍最強的地方。孫臏主張不救被圍之處，而是直搗對方一定得回頭救的地方。",
  w0:"這一手沒攻在對方非救不可的地方。想想孫臏怎麼救趙：放棄被捉的傌，直搗對方一定得回頭救的要害。",
  w1:"黑車放棄吃傌、回頭擋將，就像魏軍撤圍趕回大梁。趁它在半路陣腳未穩，這一步就要將它伏擊殲滅。",
  end:"俥九平四不救傌、直接將軍＝攻其必救；黑車只好放下傌回防，俥四進二吃車絕殺＝齊軍在桂陵大敗回師的魏軍。這就是圍魏救趙。"};
const BTSP={qin_1:BTSP_GUILING};
const btspOf=c=>c&&Object.prototype.hasOwnProperty.call(BTSP,c.id)?BTSP[c.id]:null;
/* 解題頁走錯時先說的那一句（07c-canju.js wrong 的 XM.wrong）：不是特製局回空字串，照原本的說明 */
function btspWrong(P,u,step){if(!P||!Object.values(BTSP).includes(P))return"";if(step>0)return P.w1||"";return String(u).slice(0,2)===P.wh?P.w0h||"":P.w0||""}
/* 守城、讓子在這個航行難度的設定 */
function battleHoldCfg(B,c){const H=(B.holds||{})[c.play.pos];if(!H)return null;const d=diffNow()-1,r={...H,n:(H.n||[])[d]||H.n[0]||8,ai:(H.ai||[])[d]||H.ai[0]||3};return typeof battleEdgeHold==="function"?battleEdgeHold(r,c):r}
/* W136／W159（外部審核：24 場讓子對弈只有三種初盤）：同一檔讓子備好幾種起始盤，價值相近（11/30 用 Pikafish 量，分數見 test-w136-odds-boards-1130.js），
   每一場照 BT_ODDS_IX 固定配一種。電腦等級、哪個難度用哪一檔照資料不動：資料在「聽書」讓輕一檔（m 用 s 檔、l 用 m 檔），這裡用同一個編號去取，換難度還是同一套規則。
   W276（12/2）：順昌（song_9）的資料要從 m 檔改成 s 檔，s 檔加第 7 種（e3i3，分數見 test-w276-odds-s7-1202.js）給它；寫成 {s,m} 兩檔各給編號，資料改前改後起始盤都至少 16 種，其他場的盤不動。
   「m:s」＝資料還是 m 檔時、聽書讓輕一檔用到的 s 盤：照舊用第 5 種（c3e3），資料（W203／W276 的 bk＝s）發布前，順昌五檔盤面跟改版前完全一樣 */
const BT_ODDS_BD={s:[["a3","i3"],["c3","g3"],["a3","c3"],["a3","g3"],["a3","e3"],["c3","e3"],["e3","i3"]],
  m:[["b0"],["h0"],["b0","a3","i3"],["h0","a3","i3"],["b0","a3","g3"],["h0","c3","g3"]],
  l:[["b0","h0"],["b0","h0","a3","i3"],["b0","h0","a3","g3"],["b0","h0","c3","g3"]]};
const BT_ODDS_IX={han_25:0,sanguo_11:1,sui_16:2,sui_23:3,tang_16:4,tang_25:5,wudai_3:3,yuan_5:1,qing_1:2,
  qin_5:0,weijin_4:1,nanbei_16:2,sui_22:3,tang_18:4,song_9:{s:6,m:5,"m:s":5},
  han_7:0,han_5:1,sanguo_3:2,nanbei_8:3,sui_6:0,sui_24:1,tang_1:2,song_19:3,yuan_14:1};
/* 資料的讓法是哪一檔：兩個兵＝s、一個傌＝m、兩個傌＝l；認不得（資料換了）回 null，照資料原樣 */
function btOddsTier(rm){const n=(rm||[]).filter(x=>/^[bh]0$/.test(x)).length,p=(rm||[]).filter(x=>/^[acegi]3$/.test(x)).length;if(n+p!==(rm||[]).length)return null;return n===2&&!p?"l":n===1&&!p?"m":!n&&p===2?"s":null}
function btOddsCut(rm){const n=rm.filter(x=>/^[bh]0$/.test(x)).length,p=rm.length-n;return[n?["","一個傌","兩個傌"][n]:"",p?"兩個兵":""].filter(Boolean).join("、")}
function battleOddsCfg(B,c){const O=(B.odds||{})[c.play.bk];if(!O)return null;const d=diffNow()-1,r={...O,cut:(O.cut||[])[d]||"",rm:(O.rm||[])[d]||[],lv:(O.lv||[])[d]||1},t=btOddsTier(r.rm),ix0=BT_ODDS_IX[c.id],ix=ix0&&typeof ix0==="object"?(ix0[c.play.bk+":"+t]!=null?ix0[c.play.bk+":"+t]:ix0[t]):ix0;
  if(t&&ix!=null){const L=BT_ODDS_BD[t];r.rm=L[ix%L.length].slice();r.cut=btOddsCut(r.rm)}return typeof battleEdgeOdds==="function"?battleEdgeOdds(r,c):r}
/* W202 軍師三策的開局優勢（旗艦 19 場才有）：第一次就選對＝1（得計）、第二次＝0（照原樣）、第三次＝-1（失機）。照第一次選對那次算，之後重選不改；
   紀錄沒帶 v:2（#474 之前寫的都沒帶，含 W202 之前 Math.min 壓過的，miss 不可信，W288①）、或 miss 不是數字（沒有 miss、存成字串）＝照原樣。讓子：電腦低／高 1 級（已經是第 1 級就改成還你一個兵）；守城：少／多撐 2 步（最少 4 步）；殘局題：第一次就選對送 1 次提示、不算空心旗 */
function battleEdge(c){try{if(!c||!c.flag)return 0;const k=String(c.id).replace(/_\d+$/,""),o=((store.get("battlePlan",{})||{})[k]||{})[battleKey(k,c.id)];if(!o||o.v!==2||typeof o.miss!=="number")return 0;return o.miss<=0?1:o.miss>=2?-1:0}catch(e){return 0}}   /* W288①：W202 之前的程式重進同一場、選對時會用 Math.min 把 miss 壓成 0，舊紀錄的 miss 不可信，會被當成第一次就選對 → 只認 #474 起寫入、帶 v:2 的紀錄；#474 之前 W202 寫的紀錄也沒帶 v，一併不認 */
function battleEdgeHold(r,c){const e=battleEdge(c);return e?{...r,n:Math.max(4,r.n-2*e)}:r}
function battleEdgeOdds(r,c){const e=battleEdge(c);if(!e)return r;const lv=Math.max(1,Math.min(18,r.lv-e));if(lv!==r.lv)return{...r,lv};
  const p=e>0?r.rm.findIndex(x=>/^[acegi]3$/.test(x)):-1;if(p<0)return r;const rm=r.rm.filter((x,j)=>j!==p),n=rm.filter(x=>/^[bh]0$/.test(x)).length,q=rm.length-n;
  return{...r,rm,cut:[n?["","一個傌","兩個傌"][n]:"",q?["","一個兵","兩個兵"][q]:""].filter(Boolean).join("、")}}
/* 選完（或之前選對過）告訴玩家得到什麼 */
function battleEdgeTxt(c,B){const e=battleEdge(c),m=battleMode(c);if(!e)return"";if(m==="puzzle")return e>0?"🎁 第一次就選對：這一題送你 1 次提示，用了也不算空心旗":"";
  if(m==="adv"||m==="rear")return"";   /* 古戰場第 2 期：軍師獻策的加減還沒套到優勢判勝、殿後，不寫（免得顯示成讓子的「還你一個兵」） */
  if(m==="hold")return e>0?"🎁 第一次就選對：敵軍被你料中，少撐 2 步":"⏳ 選到第三次才對，錯過時機：多撐 2 步";
  const o=(B&&B.odds||{})[c.play.bk],lv=o&&(o.lv||[])[diffNow()-1]||1;return e>0?(lv>1?"🎁 第一次就選對：敵軍被你料中，電腦低 1 級":"🎁 第一次就選對：敵軍被你料中，還你一個兵"):"⏳ 選到第三次才對，錯過時機：電腦高 1 級"}
const battleKeepTxt=keep=>(keep||[]).map(p=>({A:"仕",B:"相",R:"俥",N:"傌",C:"炮",P:"兵"})[p]||p).join("、");
/* ---------- 古戰場改版第 1 期：勝負分級＋多目標軍令（12/13 規格「古戰場改版規格_4組_20261213」第一組；開發者 12/13 選單定案）----------
   勝級 g：3＝完勝（金旗 ⚑）、2＝小勝（紅旗 🚩，原本的實心旗）、1＝慘勝（空心旗 ⚐，原本的「用過提示」）；攻下的條件跟以前一樣，勝級只是再分好壞；看答案照舊不算攻下。
   門檻照玩法寫在 BTG_CFG（功能 PR 不能改 data/ 底下的網站檔，所以不換 battles3.json，也不在卡片上加欄位；軍令照玩法給一套預設）：
     殘局題：完勝＝沒走錯、沒用任何提示、沒走「也能贏但較慢」的步；小勝＝走錯 ≤2 次、只用過免費的第一層文字提示（或軍師送的提示），沒用提示棋、沒觸發卡關提示；其他＝慘勝。
     守城：完勝＝撐滿、沒用提示、俥傌炮兵（不在 keep 裡的子）一顆都沒丟；小勝＝這些子損失 ≤4.5 分；其他＝慘勝。
     讓子：完勝＝贏棋、己方 ≤40 步、子力損失 ≤9 分；小勝＝損失 ≤18 分；其他＝慘勝。子力照 core.js VAL（俥 9、炮 4.5、傌 4、仕相 2、兵 1，帥不算）。
   軍令：主令＝攻下條件本身；副令（可選）：殘局題＝一次走對、不用提示、速戰（只配給解答樹裡有「較慢也能贏」那種步的題）；守城＝全師（一子不失）、不用提示；讓子＝速戰 40 步內、全師（損失 ≤9 分）。
   存檔：battleSeal[朝代][戰役id] 多 g（勝級）、od（完成過的副令代號）；重打 g 取最大、od 取聯集（只升不降）。舊印沒有 g：h=1→慘勝、h=0→小勝，只在顯示時推，不寫回，重打才寫。
   修為：副令每條第一次完成 +5（xpKeys bt:od:<戰役id>:<代號>）、第一次完勝 +10（bt:g3:<戰役id>）；攻下照舊第一次 +15；卷集滿、開卷、千秋印照舊只看攻下。慘勝不影響下一場（第 4 期戰役卷才用）。 */
const BTG_CFG={puzzle:{side:["clean","nohint","fast"],g2Mist:2,g2Hm:1},hold:{side:["intact","nohint"],x:0,g2Loss:4.5},odds:{side:["fast","intact"],n:40,x:9,g3Loss:9,g2Loss:18},adv:{side:["fast","intact"],x:9},rear:{side:["intact"],x:9}};   /* adv、rear＝第 2 期（勝級由 btg2Feed 判，這裡只配副令） */
const BTG_V={R:9,N:4,H:4,C:4.5,B:2,E:2,A:2,P:1,K:0};
const btgEn=()=>{try{return typeof i18nLang==="function"&&i18nLang()==="en"}catch(e){return false}};
const btgNum=x=>typeof x==="number"&&isFinite(x);
/* 一方的子力（帥不算）；b＝盤面陣列（parseFen 的樣子）或 FEN 字串；skip＝不算的子（大寫代號，例如守城的 keep） */
function btgMat(b,side,skip){if(b==null||b==="")return null;const L=typeof b==="string"?b.split(" ")[0].replace(/[\d\/]/g,"").split(""):Array.from(b),red=side!=="b",sk=new Set((skip||[]).map(x=>String(x).toUpperCase()));let s=0;
  for(const ch of L){if(!ch||typeof ch!=="string")continue;const up=ch.toUpperCase();if(!BTG_V.hasOwnProperty(up)||(ch===up)!==red||sk.has(up))continue;s+=BTG_V[up]}return s}
/* 守城：這一段開頭（守城局面）到結束，不在 keep 裡的己方子掉了幾分；結束局面讀不到回 null */
function btgHoldLoss(fen0,fen1,keep){const sk=["K",...(keep||[])],a=btgMat(fen0,"r",sk),b=btgMat(fen1,"r",sk);return a==null||b==null?null:Math.max(0,a-b)}
/* 讓子：開局是標準局面拿掉 rm 那幾格的紅子（全套 48 分），結束時盤面上的紅子少了幾分；rm 不知道（舊版開的局）回 null */
const BTG_RED0={a0:"R",b0:"N",c0:"B",d0:"A",e0:"K",f0:"A",g0:"B",h0:"N",i0:"R",b2:"C",h2:"C",a3:"P",c3:"P",e3:"P",g3:"P",i3:"P"};
function btgOddsLoss(rm,board){if(!Array.isArray(rm))return null;const s1=btgMat(board,"r");if(s1==null)return null;return Math.max(0,48-rm.reduce((t,q)=>t+(BTG_V[BTG_RED0[q]]||0),0)-s1)}
/* 解答樹裡有沒有「也能贏但較慢」的步（node.s）；沒有的題配速戰沒意義（一定會達成） */
function btgTreeSlow(N,d){d=d|0;if(!N||typeof N!=="object"||d>60)return false;if(N.s&&typeof N.s==="object"&&Object.keys(N.s).length)return true;for(const v of Object.values(N.o||{}))if(Array.isArray(v)&&btgTreeSlow(v[1],d+1))return true;return false}
/* 勝級（純函式）：mode＝puzzle／hold／odds；st＝這一盤的紀錄（殘局題 mist、hm、slow、ng、gift、hint；守城 hint、loss；讓子 moves、loss） */
function battleGrade(mode,st){st=st||{};const C=BTG_CFG[mode]||BTG_CFG.puzzle;
  if(mode==="hold"){const L=st.loss;if(!btgNum(L))return 2;if(!st.hint&&L===0)return 3;return L<=C.g2Loss?2:1}
  if(mode==="odds"){const L=st.loss;if(!btgNum(L))return 2;if(btgNum(st.moves)&&st.moves<=C.n&&L<=C.g3Loss)return 3;return L<=C.g2Loss?2:1}
  if(!btgNum(st.mist))return st.hint?1:2;   /* 舊版解題頁沒交走錯幾次：照舊印的換法 */
  const used=!!(st.hint||st.ng),hm=st.hm|0;
  if(!used&&!st.gift&&st.mist===0&&hm===0&&!(st.slow|0))return 3;
  return!used&&st.mist<=C.g2Mist&&(hm<=C.g2Hm||!!st.gift)?2:1}
/* 這一場的軍令（第一條是主令）；o.n＝守城要撐幾步，o.fast＝殘局題的解答樹有較慢的殺法 */
function battleOrders(mode,o){o=o||{};const C=BTG_CFG[mode]||BTG_CFG.puzzle,L=[{t:"main",n:o.n|0}];
  for(const t of C.side){if(t==="fast"&&mode==="puzzle"&&!o.fast)continue;L.push(t==="fast"?{t,n:mode==="odds"?C.n:mode==="adv"?Math.max(1,Math.floor((o.n|0)/2)):0}:t==="intact"?{t,x:C.x}:{t})}return L}
function battleOrderOk(od,mode,st){st=st||{};const pz=mode==="puzzle"||!(mode in BTG_CFG);
  switch(od&&od.t){case"main":return true;
    case"clean":return btgNum(st.mist)&&st.mist===0;
    case"nohint":return(!pz||btgNum(st.mist))&&!st.hint&&!st.ng&&!st.gift&&!(st.hm|0);
    case"fast":return pz?btgNum(st.mist)&&!(st.slow|0):btgNum(st.moves)&&st.moves<=od.n;
    case"intact":return btgNum(st.loss)&&st.loss<=(od.x||0);}return false}
/* 這一盤完成了哪幾條副令（代號陣列） */
function battleOrdersDone(mode,orders,st){return(orders||[]).filter(z=>z&&z.t!=="main"&&battleOrderOk(z,mode,st)).map(z=>z.t)}
const BTG_NM=[["未攻下","Not Taken"],["慘勝","Pyrrhic Victory"],["小勝","Victory"],["完勝","Decisive Victory"]];
const btgName=g=>(BTG_NM[g|0]||BTG_NM[0])[btgEn()?1:0];
/* 一個印的勝級：有 g 照 g；舊印照 h 推（h=1 慘勝、h=0 小勝）；沒印＝0 */
const btgG=s=>!s?0:(s.g===1||s.g===2||s.g===3)?s.g:(s.h?1:2);
/* 旗：金旗用文字的 ⚑（加 FE0E 不變成彩色圖示，才上得了金色）；紅旗、空心旗照舊 */
const btgIc=g=>g===3?'<span class="btg-g3" aria-hidden="true">⚑︎</span>':g===1?"⚐":g===2?"🚩":"";
function battleOrderTxt(od,mode){const en=btgEn();switch(od&&od.t){
    case"main":if(mode==="adv")return en?"Main order: rout the enemy or checkmate":"主令：讓敵軍潰退或將死";if(mode==="rear")return od.n?(en?`Main order: hold ${od.n} moves; keep the General and the escort`:`主令：撐過 ${od.n} 步，帥和護送的子不失`):(en?"Main order: hold the rearguard":"主令：撐住殿後");
      return mode==="hold"?(od.n?(en?`Main order: hold out for ${od.n} moves`:`主令：撐過 ${od.n} 步`):(en?"Main order: hold out":"主令：撐過敵軍攻勢")):mode==="odds"?(en?"Main order: win the game":"主令：贏下這一盤"):(en?"Main order: solve the position":"主令：破解這一局");
    case"clean":return en?"No mistakes":"一次走對";
    case"nohint":return en?"No hints":"不用提示";
    case"fast":return od.n?(en?`Swift: within ${od.n} moves`:`速戰：${od.n} 步內`):(en?"Swift: find the fastest win":"速戰：走最快的殺法");
    case"intact":return od.x?(en?`Intact: lose no more than ${od.x} points`:`全師：損失不超過 ${od.x} 分`):(en?"Intact: lose no pieces":"全師：一子不失");}return""}
/* 這一場（照戰役 id）的印：打下過的副令，加上主令（打下過就算） */
function btgDoneOf(k,cid){try{const s=((battleSealsId()||{})[k]||{})[cid];if(!s)return[];return["main",...(Array.isArray(s.od)?s.od:[])]}catch(e){return[]}}
/* 殘局題這一場配的題目有沒有較慢的殺法（題目還沒挑好就當沒有） */
function btgPuzzleFast(k,i){try{const id=(BATTLE_PK[battlePkKey(k)]||[])[i],P=id&&BATTLE_D&&BATTLE_D.byId[id];return!!(P&&btgTreeSlow(P.tree))}catch(e){return false}}
function btgOrdersOf(c,k,i,H){const m=battleMode(c);return battleOrders(m,(m==="hold"||m==="adv"||m==="rear")?{n:H&&H.n}:m==="puzzle"?{fast:btgPuzzleFast(k,i)}:{})}
/* 版面（AGENTS.md 版面規則）：標題 flex:none 不折；整排 flex-wrap 換行；晶片 min-width:0、可以換行、字 13px（最小 12px）、不用省略號 */
function btgCss(){if(typeof document==="undefined"||document.getElementById("btgCss"))return;const s=document.createElement("style");s.id="btgCss";
  s.textContent=".btg-od{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0 4px;text-align:left}.btg-od>b{flex:none;white-space:nowrap;font-size:14px}"+
    ".btg-chip{min-width:0;max-width:100%;font-size:13px;line-height:1.35;padding:3px 9px;border-radius:12px;border:1px solid rgba(150,110,50,.5);background:rgba(240,220,170,.18);text-wrap:balance;overflow-wrap:anywhere;white-space:normal}"+
    ".btg-chip.ok{border-color:#3E9A47;background:rgba(62,154,71,.16);color:inherit;font-weight:700}.btg-g3{color:#C8961E;font-weight:900}"+
    ".btg-gr{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:2px 10px;margin:6px 0}.btg-gr>b{flex:none;white-space:nowrap;font-size:22px;font-weight:900}.btg-gr>span{min-width:0;text-wrap:balance}"+
    ".btg-xp{font-size:13px;margin:4px 0}";
  (document.head||document.body||document.documentElement).appendChild(s)}
/* 「📜 軍令」晶片列；done＝完成過的代號（"main" 是主令） */
function btgOrdersHTML(orders,mode,done){btgCss();const D=new Set(done||[]),en=btgEn();
  return`<div class="btg-od"><b>📜 ${en?"Orders":"軍令"}</b>${(orders||[]).map(z=>{const ok=D.has(z.t);return`<span class="btg-chip${ok?" ok":""}">${ok?"☑":"☐"} ${esc(battleOrderTxt(z,mode))}</span>`}).join("")}</div>`}
/* 結果：大字勝級＋逐條軍令打勾＋這次多拿的修為；o＝battleMarkId 的回傳 */
function btgResultHTML(o,mode){if(!o||!o.gNow)return"";btgCss();const en=btgEn(),best=o.g|0,xp=[];
  if((o.odNew||[]).length)xp.push(en?`Side order${o.odNew.length>1?"s":""} +${5*o.odNew.length} XP`:`副令 +${5*o.odNew.length} 修為`);if(o.g3New)xp.push(en?"First Decisive Victory +10 XP":"第一次完勝 +10 修為");
  return`<div class="btg-gr"><b class="btg-gn">${btgIc(o.gNow)} ${esc(btgName(o.gNow))}</b>${best>o.gNow?`<span class="muted">${en?"Best so far: ":"這一場最好："}${btgIc(best)} ${esc(btgName(best))}</span>`:""}</div>`+
    btgOrdersHTML(o.ords||battleOrders(mode),mode,["main",...(o.odNow||[])])+(xp.length?`<p class="btg-xp">🎁 ${xp.join(en?" · ":"・")}</p>`:"")}
/* 卡片、清單上「已攻下」那一句換成勝級（自己一個 span，英文時不跟旁邊的中文黏成一段） */
function btgQ(s,long){const g=btgG(s),en=btgEn();return`<span class="btg-q">${btgIc(g)} ${esc(btgName(g))}${long&&g<3?(en?" (meet every side order to upgrade to Decisive Victory)":"（完成全部副令就能升成完勝）"):""}${en?" · ":"・"}</span>`}
function btgLegend(){const en=btgEn();return en?'Taken: <span class="btg-g3">⚑︎</span> gold flag = Decisive Victory, 🚩 red flag = Victory, ⚐ hollow flag = Pyrrhic Victory':'已攻下：<span class="btg-g3">⚑︎</span> 金旗＝完勝、🚩 紅旗＝小勝、⚐ 空心旗＝慘勝'}
/* 說明視窗多一段：勝級和軍令怎麼算 */
function btgHelp(){const en=btgEn();return`<p class="muted" style="text-align:left;line-height:1.75;font-size:13px">${en?"Victory grades: every battle you take is graded Decisive Victory (gold flag), Victory (red flag) or Pyrrhic Victory (hollow flag); replaying keeps your best grade. Each battle has 📜 Orders: the main order is what it takes to win; side orders (no mistakes, no hints, swift, intact) are optional. Each side order gives +5 XP the first time, and your first Decisive Victory in a battle gives +10 XP. Opening the next scroll still only needs battles taken.":"勝負分級：每一場攻下時評「完勝（金旗）、小勝（紅旗）、慘勝（空心旗）」，重打只留最好的。每一場都有 📜 軍令：主令就是攻下的條件；副令（一次走對、不用提示、速戰、全師）可以選做，每條第一次完成修為 +5，第一次完勝再 +10。開下一卷照舊只看攻下幾場。"}</p>`}
/* 殘局題：解題頁交進來的紀錄 → 勝級、副令（battleMark 叫；題目的解答樹有較慢殺法才配速戰） */
function btgPuzzleMarkO(o,id){const P=typeof BATTLE_D!=="undefined"&&BATTLE_D&&BATTLE_D.byId?BATTLE_D.byId[id]:null,ords=battleOrders("puzzle",{fast:btgTreeSlow(P&&P.tree)});
  return{...o,g:battleGrade("puzzle",o),od:battleOrdersDone("puzzle",ords,o),ords}}
/* 守城的說明頁、結果頁是 07-legend.js jLevel 畫的（共用大檔不改）：畫完以後把軍令晶片插進去 */
function btgInject(v,sel,html,after,later){const go=()=>{try{if(!v||!v.isConnected)return false;const el=v.querySelector(sel);if(!el||v.querySelector(".btg-ins"))return!!el;const d=document.createElement("div");d.className="btg-ins";d.innerHTML=html;el.parentNode.insertBefore(d,after?el.nextSibling:el);return true}catch(e){return true}};if(later||!go())setTimeout(go,0)}
/* ---------- 勝負分級＋軍令（第 1 期）到這裡 ---------- */
/* ---------- 古戰場改版第 2 期：優勢判勝（play.t="adv"）＋殿後防守戰（play.t="rear"）的判定（規格「古戰場改版規格_4組_20261213」4.2、4.3；開發者 12/13 選單：+600 連兩次、先寫程式、資料等發布）----------
   這一段只放純函式（不碰畫面、不叫引擎），對局裡每次電腦走完、輪到你之前，07g 用裁判引擎評一次分，把結果餵進來；分數一律換成玩家視角 cp，mate>0＝玩家看得到殺。
   評不出來（null）＝這一次跳過，不打斷「連兩次」也不算一次。資料（battles3.json 的 advs、rears）跟發布走，沒有資料時這兩種玩法不會出現。 */
const BTG2_CFG={adv:{n:[24,22,20,18,16],win:600,streak:2,keep:200,depth:10},rear:{n:[8,10,12,14,16],ai:[3,4,5,6,7],counter:300,streak:2,g3:-200,g2:-600,depth:10}};
/* 照航行難度（1～5）取陣列值；陣列太短取最後一個 */
const btg2Pick=(A,d)=>Array.isArray(A)?A[Math.max(0,Math.min(A.length-1,(d|0)-1))]:A;
/* 新的一盤的判定狀態 */
function btg2New(mode,d,o){o=o||{};const C=BTG2_CFG[mode]||BTG2_CFG.adv;return{mode:mode==="rear"?"rear":"adv",N:(o.n|0)||btg2Pick(C.n,d),n:0,streak:0,last:null,guard:typeof o.guard==="number"?o.guard:-1,goal:typeof o.goal==="number"?o.goal:-1,end:null,g:0,why:""}}
/* 殿後：護送子跟著著法走（f→t）；被吃回 -1 */
function btg2Track(sq,f,t){if(sq<0)return sq;if(f===sq)return t;if(t===sq)return-1;return sq}
/* 殿後的勝級：照最後一次評分（評不出來用前一次；從沒評出來算小勝） */
function btg2RearGrade(cp){const C=BTG2_CFG.rear;if(typeof cp!=="number"||!isFinite(cp))return 2;return cp>=C.g3?3:cp>=C.g2?2:1}
/* 餵一次事件；回傳更新後的狀態（end＝"win"／"lose"／null，g＝勝級 1～3，why＝結束原因代號）。
   ev：{t:"move",f,to}＝玩家或電腦走了一步（f、to 是格子編號）（mine＝是不是玩家走的）；{t:"eval",cp,mate}＝電腦走完後的評分；{t:"mated"}＝玩家被將死；{t:"oppMated"}＝玩家將死或困斃對方 */
function btg2Feed(S,ev){if(!S||S.end||!ev)return S;const C=BTG2_CFG[S.mode];
  const fin=(end,g,why)=>{S.end=end;S.g=end==="win"?g:0;S.why=why;return S};
  if(ev.t==="mated")return fin("lose",0,"mated");
  if(ev.t==="oppMated")return fin("win",S.mode==="adv"?3:btg2RearGrade(S.last),"mate");
  if(ev.t==="move"){if(S.mode==="rear"&&S.guard>=0){S.guard=btg2Track(S.guard,ev.f,ev.to);if(S.guard<0)return fin("lose",0,"guard")}
    if(ev.mine){S.n++;if(S.mode==="rear"&&S.goal>=0&&S.guard===S.goal)return fin("win",btg2RearGrade(S.last),"breakout")}return S}
  if(ev.t==="eval"){const mate=typeof ev.mate==="number"&&ev.mate>0,cp=typeof ev.cp==="number"&&isFinite(ev.cp)?ev.cp:null;
    if(S.mode==="adv"){if(mate)return fin("win",3,"mate");if(cp==null)return btg2Due(S);S.last=cp;S.streak=cp>=C.win?S.streak+1:0;
      if(S.streak>=C.streak)return fin("win",S.n<=S.N/2?3:2,"rout");return btg2Due(S)}
    if(mate)return fin("win",3,"counter");if(cp==null)return btg2Due(S);S.last=cp;S.streak=cp>=C.counter?S.streak+1:0;
    if(S.streak>=C.streak)return fin("win",3,"counter");return btg2Due(S)}
  return S}
/* 步數走滿：優勢判勝看最後評分 ≥+200 算慘勝、不到算沒拿下；殿後撐滿照最後評分給勝級 */
function btg2Due(S){if(S.end||S.n<S.N)return S;const C=BTG2_CFG[S.mode];
  if(S.mode==="adv"){if(typeof S.last==="number"&&S.last>=C.keep){S.end="win";S.g=1;S.why="hold"}else{S.end="lose";S.g=0;S.why="stalemate"}return S}
  S.end="win";S.g=btg2RearGrade(S.last);S.why="held";return S}
/* 引擎回的分數換成玩家視角：side＝這個分數是哪一方的視角（"r"／"b"），me＝玩家執哪一方 */
function btg2Pov(v,side,me){if(v==null)return null;const s=(side||"r")===(me||"r")?1:-1;if(typeof v==="object"){const o={};if(typeof v.cp==="number")o.cp=v.cp*s;if(typeof v.mate==="number")o.mate=v.mate*s;return o}return typeof v==="number"?v*s:null}
/* ---------- 第 2 期判定到這裡 ---------- */
/* ---------- 第 2 期：設定、裁判、對局（資料 B.advs、B.rears 跟發布走；沒有就回 null，卡片照「設定準備中」不能點）---------- */
/* 優勢判勝：B.advs[c.play.ap]＝{fen,turn,src,tags,say?,ai?}；步數照難度（卡片 play.n 可以蓋過） */
function battleAdvCfg(B,c){const A=c&&c.play&&(B.advs||{})[c.play.ap];if(!A||!A.fen)return null;const d=diffNow();return{...A,turn:A.turn||"r",n:(c.play.n|0)||btg2Pick(BTG2_CFG.adv.n,d),ai:btg2Pick(A.ai||[3,4,5,6,7],d),depth:BTG2_CFG.adv.depth}}
/* 殿後：B.rears[c.play.rp]＝{fen,turn:"b",guard:"e3"（護送子所在格）,gname?（「糧車」）,goal?:"e9"（突圍目標格）,ns?（各難度步數，沒寫照 BTG2_CFG.rear.n）,ai?,say?} */
function battleRearCfg(B,c){const R=c&&c.play&&(B.rears||{})[c.play.rp];if(!R||!R.fen||!R.guard)return null;const d=diffNow(),C=window.XQCore;let guard=-1,goal=-1;
  try{guard=C.parseSq(R.guard);if(R.goal)goal=C.parseSq(R.goal)}catch(e){return null}if(!(guard>=0))return null;
  return{...R,turn:R.turn||"b",n:(c.play.n|0)||btg2Pick(R.ns||BTG2_CFG.rear.n,d),ai:btg2Pick(R.ai||BTG2_CFG.rear.ai,d),guard,goal,gname:R.gname||"糧車",depth:BTG2_CFG.rear.depth}}
/* 卡片用：三種電腦對弈玩法的設定（守城、優勢判勝、殿後） */
function btg2CfgOf(B,c){const m=battleMode(c);return m==="hold"?battleHoldCfg(B,c):m==="adv"?battleAdvCfg(B,c):m==="rear"?battleRearCfg(B,c):null}
/* 裁判：固定深度評一次，換成玩家視角；4 秒內評不出來或沒有主線＝這次跳過（null） */
async function btg2Judge(b,turn,me,depth){try{const C=window.XQCore;if(typeof XQEngine==="undefined"||!XQEngine.search)return null;
  const r=await Promise.race([XQEngine.search({fen:C.fen(b,turn)},{depth:depth||10},1),new Promise(z=>setTimeout(()=>z(null),4000))]);
  if(!r||r.nopv||!r.lines||!r.lines[0])return null;const L=r.lines[0];return btg2Pov(typeof L.mate==="number"?{mate:L.mate}:{cp:L.v},turn,me)}catch(e){return null}}
/* 結束那一句 */
function btg2Msg(S){const en=btgEn(),M={rout:["⚔ 敵軍潰退！","⚔ The enemy is routed!"],mate:["✔ 將死了！","✔ Checkmate!"],hold:["⚔ 勉強拿下","⚔ Narrowly taken"],stalemate:["兩軍相持，沒能拿下。","A stalemate: the battle wasn't taken."],
  mated:["被將死了，這一段重來。","Checkmated. Try this part again."],guard:["護送的子被吃了，這一段重來。","The escort was captured. Try this part again."],held:["🛡 殿後成功","🛡 Rearguard held"],breakout:["🚩 突圍成功","🚩 Broke out"],counter:["⚔ 反擊成功","⚔ Counterattack succeeded"]}[S.why];
  return M?M[en?1:0]:""}
/* 給 07-legend relay 自由段的每步判定掛鉤（g.watch）；ui.eval(分數,狀態)＝畫戰況條 */
function btg2Watch(mode,cfg,me,ui){const d=diffNow(),mk=()=>btg2New(mode,d,{n:cfg.n,guard:cfg.guard,goal:cfg.goal});let S=mk(),P=null;
  const out=()=>S.end?{end:S.end,g:S.g,msg:btg2Msg(S)}:null;
  return{get S(){return S},wait:btgEn()?"⚖ Judging the position…":"⚖ 裁判看盤…",
    init(n){S=mk();S.n=n|0;if(P){if(typeof P.g==="number")S.guard=P.g;S.streak=P.s|0;S.last=typeof P.l==="number"?P.l:null;P=null}},
    save(){return{g:S.guard,s:S.streak,l:S.last}},load(w){P=w&&typeof w==="object"?w:null},
    feed(ev){btg2Feed(S,ev);return out()},due(){return out()},
    mark(){const h=[S.guard,S.goal].filter(q=>typeof q==="number"&&q>=0);return h.length?{hint:h}:null},   /* 殿後：護送子、目標格用藍色虛線框標出來 */
    async turn(b,turn){const x=await btg2Judge(b,turn,me,cfg.depth);try{if(ui&&ui.eval)ui.eval(x,S)}catch(e){}btg2Feed(S,{t:"eval",...(x||{})});return out()}}}
/* 第 2 期的兩種玩法共用：說明頁 → relay 一段自由對局（07-legend.js），結束照判定狀態記勝級、副令 */
function battleBtg2(v,k,i,c,B,mode){const X=mode==="adv"?battleAdvCfg(B,c):battleRearCfg(B,c),cards=B.eras[k],en=btgEn();
  if(!X){v.innerHTML=`<div class="pad"><div class="card muted">${en?"This battle is still being prepared.":"這一場的局面還在準備。"}</div></div>`;return}
  const dn=diffNow(),W=btg2Watch(mode,X,"r",{eval:(x,S)=>btg2Bar(v,x,S)}),ords=battleOrders(mode,{n:X.n});let res=null;
  const gn=X.gname,nm=mode==="adv"?(en?"⚖ Advantage Battle":"⚖ 優勢判勝"):(en?"🛡 Rearguard":"🛡 殿後");
  const pass=mode==="adv"?(en?`Within ${X.n} moves, rout the enemy (the judge sees a big edge twice in a row) or checkmate`:`${X.n} 步內讓敵軍潰退（裁判連兩次看到我軍大占上風）或將死`)
    :(en?`Hold ${X.n} moves: you may lose pieces, but not the General or the ${gn==="糧車"?"supply cart":btEn(gn)||gn} (blue dashed box)`:`撐過 ${X.n} 步：可以丟子，帥和${gn}（藍色虛線框）不能失`)+(X.goal>=0?(en?". Break out: get it to the other blue box":"。突圍：把"+gn+"送到另一個藍框那一格也算"):"");
  const G={name:c.name,intro:`${c.trick}：${c.line}`,skill:`${c.lesson}——${nm}`,pass,star3:en?"Decisive Victory":"打出完勝",rules:{maxMistakes3:0,maxMistakes2:1},
    steps:[{t:"relay",say:X.say||"",start:{fen:X.fen,turn:X.turn},human:"r",segs:[{who:"you",name:"你",n:X.n,keep:[],opp:{ai:X.ai},watch:W,hint:pass,
      fail:mode==="adv"?(en?"Build up pressure; trade only when it helps.":"先站穩陣腳，有利才兌子，慢慢把優勢擴大。"):(en?"Keep the escort close to your General and give up other pieces for time.":"護送的子靠著帥走，用別的子換時間。")}]}],
    outro:mode==="adv"?(en?"The enemy line broke.":"敵陣動搖，大軍趁勢壓上。"):(en?"The main army got away safely.":"大軍安然撤走，殿後的將士功不可沒。")};
  jLevel(v,{id:"bt:"+k+":"+battleKey(k,c.id)+":"+dn,name:c.name},{G,rk:"jRunB",icon:"⚔",back:"#/battle",title:`${eraLabel(k)}・${c.name}・${nm}`,
    done:(stars,R)=>{const S=W.S,f1=R&&R.si&&R.si.t==="relay"?R.si.f:null,st={hint:!!(R&&R.hint),moves:S.n,loss:btgHoldLoss(X.fen,f1,[])};
      res=battleMark(k,i,mode+":"+(c.play.ap||c.play.rp),{hint:st.hint,g:S.g||1,od:battleOrdersDone(mode,ords,st),ords});if(res&&res.gNow)btgInject(v,"h2 + div",btgResultHTML(res,mode),1,1);return stars},
    line:()=>res?(en?`⚔ ${btgName(res.gNow||btgG(res))} · Taken ${res.n}/${res.all}`:`⚔ ${btgName(res.gNow||btgG(res))}・已攻下 ${res.n}／${res.all}`)+(res.full?"・🏅 "+battleTitleOf(k):""):"",
    get next(){const j=battleNextIdx(k,i);return j>=0?[`下一場：${cards[j].name} ›`,()=>{location.hash=battleHref(k,j,cards[j])}]:["回古戰場",()=>goUp("#/battle")]}});
  btgInject(v,"#lvGo",btgOrdersHTML(ords,mode,btgDoneOf(k,c.id)))}
/* 戰況條：棋盤上方一條（中間均勢、往右我方占優），只在裁判評完更新；評不出來維持上一次 */
function btg2Bar(v,x,S){if(!v||!v.isConnected||!x)return;btg2Css();let el=v.querySelector(".btg2-bar");const host=v.querySelector("#stat");if(!el){if(!host||!host.parentNode)return;el=document.createElement("div");el.className="btg2-bar";el.innerHTML='<i><b></b></i><span></span>';host.parentNode.insertBefore(el,host)}
  const cp=typeof x.mate==="number"?(x.mate>0?1500:-1500):x.cp,p=Math.max(2,Math.min(98,50+50*Math.tanh((cp||0)/600)));el.querySelector("b").style.width=p+"%";
  const en=btgEn(),t=cp>=600?(en?"We have the upper hand":"我軍大占上風"):cp>=150?(en?"We have a slight edge":"我軍稍好"):cp>-150?(en?"Evenly matched":"兩軍相持"):cp>-600?(en?"The enemy has a slight edge":"敵軍稍好"):(en?"The enemy has the upper hand":"敵軍大占上風");
  el.querySelector("span").textContent=(en?"Battle state: ":"戰況：")+t}
function btg2Css(){if(typeof document==="undefined"||document.getElementById("btg2Css"))return;const s=document.createElement("style");s.id="btg2Css";
  s.textContent=".btg2-bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:4px 14px}.btg2-bar>i{flex:1 1 120px;min-width:0;height:8px;border-radius:4px;background:rgba(160,60,40,.35);overflow:hidden}.btg2-bar>i>b{display:block;height:100%;background:#2f6f3a;transition:width .6s}.btg2-bar>span{flex:none;font-size:12.5px;white-space:nowrap}";
  (document.head||document.body||document.documentElement).appendChild(s)}
/* ---------- 第 2 期到這裡 ---------- */
/* ---------- 朝代戰役地圖（SVG；座標都是地圖圖上的百分比，跟 park3d 的疆域、地名同一套）---------- */
/* 11/17 測試員 D 第 7 輪 P2-6：地圖是 SVG，07i18n 不翻 SVG 裡的字（地名、戰役名、無障礙名稱一直是中文）→ 英文時在這裡先查字典；翻不出回 null（照原文）。中文照舊不動 */
function btEn(s){try{if(typeof document!=="undefined"&&/^en/.test(document.documentElement.lang||"")&&typeof i18nText==="function")return i18nText(String(s))}catch(e){}return null}
/* 地圖上的戰役名：中文去掉「之戰／之役／之圍」；英文照同一個規矩去掉 Battle of／Siege of／Campaign；（約）＝(approx.)；字寬照英文字算（約 0.56 個中文字寬） */
function btMapName(c){const sx=/之戰$|之役$|之圍$/.test(c.name),en=btEn(c.name);if(!en)return{t:c.name.replace(/之戰$|之役$|之圍$/,""),ap:c.approx?"（約）":"",w:(c.name.replace(/之戰$|之役$|之圍$/,"").length+(c.approx?3:0))*1.05};
  const t=sx?en.replace(/^(Battle|Siege) of (the )?/,"").replace(/ Campaign$/,""):en,ap=c.approx?" (approx.)":"",L=btWrap(t+ap,18);return{t,ap,w:Math.max(...L.map(s=>s.length))*.64,L}}
/* 11/17 測試員 B 第 8 輪：英文戰役名太長（「Nomad Dress and Mounted Archery · Zhao Conquers Zhongshan」）在直式地圖邊上被切掉 → 照字數折成幾行（每行最多約 n 個字、最多 4 行；一個字太長就自己一行） */
function btWrap(s,n){const W=String(s).split(" "),L=[];let cur="";for(const x of W){if(cur&&(cur+" "+x).length>n){L.push(cur);cur=x}else cur=cur?cur+" "+x:x}if(cur)L.push(cur);
  while(L.length>4){const a=L.pop();L[L.length-1]+=" "+a}return L}
function btMapAria(c,st){const en=btEn(c.name),se=en&&btEn(st);return en?en+" · "+(se||st):c.name+"・"+st}
/* 太近的點推開（從 battleMapHTML 抽出來）。W203（11/28 外部審核第 17 項）：秦卷三「竊符救趙」「王翦滅趙」都在邯鄲、座標一模一樣，
   原本 dx、dy 都是 0，推開的方向也是 0，兩個點永遠疊在一起。完全重疊時給一個固定方向（右下），其他情況照原本的算法 */
function btPushApart(Q,need){for(let it=0;it<24;it++)for(let a=0;a<Q.length;a++)for(let b=a+1;b<Q.length;b++){let dx=Q[b][0]-Q[a][0],dy=Q[b][1]-Q[a][1];if(!dx&&!dy){dx=.6;dy=.8}const d=Math.hypot(dx,dy);if(d<need){const m=(need-d)/2;Q[a][0]-=dx/d*m;Q[a][1]-=dy/d*m;Q[b][0]+=dx/d*m;Q[b][1]+=dy/d*m}}return Q}
function battleMapHTML(k,cards,S,RJ,LJ,op){op=op||{};if(op.px&&op.px<60)op=Object.assign({},op,{px:0});
  if(op.top>0||op.bot>0)op=Object.assign({},op,{top:op.top>0?Math.ceil(op.top/8)*8:0,bot:op.bot>0?Math.ceil(op.bot/8)*8:0});   /* 11/17 測試員 D 第 15 輪：同一卷每次進來排得不一樣——頁名條、卷分頁、清單鈕量到的高度差幾 px（字型載入前後）就會換位置 → 以 8px 為一格 */
  const LAND=!!op.land;   /* 11/17 開發者選單（第 15 輪）：橫式（含寬螢幕）地圖上只標編號 1～5，不畫戰役名和引線；名字看右邊抽屜和「☰ 戰役清單」；讀螢幕名稱照舊是完整戰役名 */   /* 11/17 測試員 B 第 10 輪 N10-1：容器還沒撐開時量到的寬度（約 10px）不能拿來算觸控熱區和上緣，當作沒量到 */
  const P=cards.map(c=>Array.isArray(c.xy)?[+c.xy[0],+c.xy[1]]:null);if(!P.length||P.some(p=>!p))return"";   /* op（意見回饋 770 滿版地圖用）：A 取景寬高比、k 點和字放大倍數、px 地圖實際寬度（算觸控熱區）、bare 不要底下的圖例 */
  const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),A=op.A||4/3,ft=op.bare&&op.top>0&&op.px>0?Math.min(.45,op.top*A/op.px):0,fb=op.bare&&op.bot>0&&op.px>0?Math.min(.3,op.bot*A/op.px):0;   /* 11/17 測試員 B 第 12 輪 N12-2：fb＝底部被「☰ 戰役清單」鈕蓋住的比例 */const vbOf=pd=>{let w=Math.max(Math.max(...xs)-Math.min(...xs)+2*pd,30,(Math.max(...xs)-Math.min(...xs))/.85),h=Math.max(Math.max(...ys)-Math.min(...ys)+2*pd,22)/(1-ft-fb);if(w/h<A)w=h*A;else h=w/A;return[w,h]};
  let[w,h]=vbOf(7);const pad=Math.max(7,w*.021*(op.px>0?Math.min(op.k||1,560/op.px):(op.k||1))*1.6);if(pad>7)[w,h]=vbOf(pad);   /* 11/17 測試員 D 第 12 輪：留白至少一個點的圓圈（1.6 r），邊上的點不會被切掉；太近推開的距離由下面把點收回框裡處理 */
     /* 11/17 測試員 B 第 11 輪 N10-2：ft＝地圖上緣被頁名條、卷分頁蓋住的比例；取景框往上多留這一條，戰役點不會壓在「卷」分頁上（中英文都一樣） */
  let vx=(Math.max(...xs)+Math.min(...xs))/2-w/2,vy=(Math.max(...ys)+Math.min(...ys))/2-h*(1+ft-fb)/2;if(w<=100)vx=Math.max(0,Math.min(100-w,vx));else vx=50-w/2;if(ft||fb){if(h<=100)vy=Math.max(0,Math.min(100-h,vy));vy=Math.max(Math.max(...ys)+pad-h+fb*h,Math.min(Math.min(...ys)-pad-ft*h,vy))}else if(h<=100)vy=Math.max(0,Math.min(100-h,vy));else vy=50-h/2;{const mg=.075*w;vx=Math.max(Math.max(...xs)+mg-w,Math.min(Math.min(...xs)-mg,vx))}   /* 11/17 測試員 D 第 12 輪：靠底圖邊上的戰役點（漢「大宛」「郅支」）原本被取景框切掉半個圓圈 → 左右至少留 7.5%（寧可露一點米色） */   /* 11/17 測試員 B 第 10 輪 N10-2：取景框比底圖寬（橫式手機）時底圖置中，不再靠左、右半邊整片米色（點的座標都在 0～100，置中後一定在框裡） */
  const kk=op.px>0?Math.min(op.k||1,560/op.px):(op.k||1),r=w*0.021*kk,f=n=>+n.toFixed(2),mob=(()=>{try{return matchMedia("(pointer:coarse)").matches||innerWidth<820}catch(e){return false}})();
  /* 太近的兩個點（例如長治、高平）推開一點，免得印疊在一起 */
  const Q=btPushApart(P.map(p=>p.slice()),r*2.7);
  const G=i=>op.idx?op.idx[i]:i,open=cards.map((c,i)=>battleOpen(k,G(i),S));let e=0;for(let i=0;i<cards.length;i++)if(open[i])e=i;
  /* 11/17 測試員 B／D 第 13 輪：每個戰役點實際畫出來的外圈（含光暈）——可以打的星形＋光暈約 2.6 個 rr、打下的約 1.9、旗艦金圈 2.15、還沒開 .9；標籤、地名都不能壓到（含自己那個） */
  const VR=j=>{const c=cards[j],rr=c.flag?r*1.3:r;return Math.max(S[G(j)]?rr*1.9:open[j]?rr*2.6:rr*.9,c.flag?rr*2.15:0)};
  {const yT=vy+ft*h,yB=vy+h-fb*h;Q.forEach((q,j)=>{const m=VR(j)+r*.2;q[0]=Math.max(vx+m,Math.min(vx+w-m,q[0]));if(yB-yT>2*m)q[1]=Math.max(yT+m,Math.min(yB-m,q[1]))})}   /* 11/17 測試員 D 第 12、13 輪：推開以後的點收回看得到的範圍，照外圈留邊（發光圈不碰清單鈕） */
  const sk=op.sk||k,seen=(store.get("battleSeen",{})||{})[sk];const grow=seen!=null&&e>(seen|0);if(!op.dots){const M=store.get("battleSeen",{})||{};if(M[sk]!==e){M[sk]=e;store.set("battleSeen",M)}}
  const inV=(x,y)=>x>=vx-2&&x<=vx+w+2&&y>=vy-2&&y<=vy+h+2;
  /* 11/17 測試員 D 第 9 輪：滿版地圖（op.bare）上緣約 104px 被頁名條（.bt2-bar）和「卷一」分頁（.bt2-vt）蓋住；英文時地名、戰役名不放進這一條（換算成取景框的單位），左上國名不再被「Vol. 1」蓋住 */
  const TOPR=op.bare&&op.px?Math.min(h*.45,(op.top>0?op.top:104)*h*A/op.px):0;
  const RE=RJ&&RJ[k],realm=RE&&Array.isArray(RE.realms)?RE.realms.map(z=>(z.p||[]).map(p=>`<path d="M${p.map(q=>f(q[0])+" "+f(q[1])).join("L")}Z" fill="${esc(z.c)}" fill-opacity="${z.d?.06:.1}" stroke="${esc(z.c)}" stroke-opacity=".55" stroke-width="${f(w*.0035)}"${z.d?` stroke-dasharray="${f(w*.012)} ${f(w*.008)}"`:""}/>`).join("")).join(""):"";
  const fs=w*.024*kk,BOTR=op.bare&&op.bot>0&&op.px>0?op.bot*h*A/op.px:0,MB=Q.map(([x,y],j)=>{const R=VR(j)+fs*.15;return[x-R,y-R,x+R,y+R]}),LBX=[],labF=()=>(LJ&&Array.isArray(LJ[k])?LJ[k]:[]).filter(L=>L[4]===1&&inV(+L[1],+L[2])).map(L=>{const[nm,x,y,ty]=L,nE=btEn(nm),fsz=ty==="n"?fs*1.15:fs*.9,hw=nE?nE.length*fsz*.32:0;let tx=L[5]!=null?+L[5]:+x,ty2=L[6]!=null?+L[6]:+y,drop=0;if(nE)tx=Math.max(vx+hw+fsz*.3,Math.min(vx+w-hw-fsz*.3,tx));ty2=Math.max(vy+TOPR+fsz*.7,ty2);{const lw=(nE||nm).length*fsz*(nE?.64:1.05)/2,lh2=fsz*.62;for(let t=0;t<3;t++)for(const b of MB.concat(boxes,LBX))if(tx+lw>b[0]&&tx-lw<b[2]&&ty2+lh2>b[1]&&ty2-lh2<b[3]){const up=b[1]-lh2-fsz*.15,dn=b[3]+lh2+fsz*.15;ty2=Math.abs(up-ty2)<=Math.abs(dn-ty2)&&up>vy+TOPR+lh2?up:dn}ty2=Math.min(vy+h-BOTR-fsz*.7,ty2);const bb=[tx-lw,ty2-lh2,tx+lw,ty2+lh2];if(MB.concat(boxes,LBX).some(b=>bb[0]<b[2]&&bb[2]>b[0]&&bb[1]<b[3]&&bb[3]>b[1]))drop=1;else LBX.push(bb)}if(drop)return"";   /* 11/17 測試員 D 第 12 輪：地名在戰役名放好之後才放（labF），讓開戰役點、戰役名、前面的地名；挪不開就這張圖不畫這個地名 */   /* 11/17 測試員 B 第 12 輪 N12-2：地名壓到戰役點的圓圈就往上或往下挪開；也不放進底部「☰ 戰役清單」那一條 */   /* 11/17 測試員 B 第 8 輪：英文地名比中文長，靠邊的（左上紅字國名）會超出取景框 → 英文時字的中心往內收（中文照舊） */const col=ty==="n"?"#961A12":ty==="r"?"#284E68":ty==="c"?"#3a2a1c":"#463220";
    return`${ty==="c"?`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*.22)}" fill="#3a2a1c" opacity=".55"/>`:""}<text x="${f(tx)}" y="${f(ty2)}" font-size="${f(ty==="n"?fs*1.15:fs*.9)}" fill="${col}" stroke-width="${f(fs*.2)}" text-anchor="middle" dominant-baseline="middle" class="bt-ml${ty==="r"?" rv":""}">${esc(nE||nm)}</text>`}).join("");
  const seg=(a,b)=>`M${f(Q[a][0])} ${f(Q[a][1])}L${f(Q[b][0])} ${f(Q[b][1])}`;
  let route="";if(!op.dots)for(let i=0;i<e;i++){const nw=grow&&i===e-1;route+=`<path d="${seg(i,i+1)}" class="bt-rt${nw?" nw":""}" stroke-width="${f(r*.42)}" pathLength="100"/>`}
  const star=R=>{const s=R*.2;return`M0 ${f(-R)}L${f(s)} ${f(-s)}L${f(R)} 0L${f(s)} ${f(s)}L0 ${f(R)}L${f(-s)} ${f(s)}L${f(-R)} 0L${f(-s)} ${f(-s)}Z`};
  /* 戰役名放哪一邊：右、左、上、下照順序試，挑不壓到別的點、別的名字的那一邊 */
  const fz=fs*1.05,boxes=[],hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],dots=Q.map(([x,y],j)=>{const R=VR(j)+fz*.18;return[x-R,y-R,x+R,y+R]});
  /* 英文（LB[i].L＝折好的幾行）：多行時左右兩邊的字上下置中、上面那邊往上長、下面那邊往下長；挑好位置後還超出取景框就往內收（中文只有一行、不收，版面照舊） */
  /* 英文（LB[i].L＝折好的幾行）：多行時左右兩邊的字上下置中、上面那邊往上長、下面那邊往下長；每個候選位置先往取景框內收（cl）再挑不壓到別人的。
     11/17 測試員 B 第 10 輪 N10-4：四個位置都壓到別人＝上下錯開一、兩行再試；還是壓到＝字縮小（.82、.68 倍，place[i][4]）再找；都不行挑壓到最少的。中文只有原本四個位置、不收、不縮 */
  const lh=fz*1.25,LB=cards.map(btMapName),place=cards.map((c,i)=>{if(LAND)return null;const[x,y]=Q[i],g=VR(i)+fz*.3,u=VR(i)+fz*.35;
    const mkC=sc=>{const F=fz*sc,tw=(LB[i].w+(c.flag?1:0))*F,ex=LB[i].L?(LB[i].L.length-1)*lh*sc:0;
      const C=[["start",g,F*.3-ex/2,[x+g,y-F*.5-ex/2,x+g+tw,y+F*.6+ex/2]],["end",-g,F*.3-ex/2,[x-g-tw,y-F*.5-ex/2,x-g,y+F*.6+ex/2]],["middle",0,-u-ex-F*.3,[x-tw/2,y-u-F*1.1-ex,x+tw/2,y-u]],["middle",0,u+F*.8,[x-tw/2,y+u,x+tw/2,y+u+F*1.1+ex]]];
      if(x>vx+w*.66)C.unshift(C.splice(1,1)[0]);return C.map(z=>z.concat(sc))};
    const sh=(z,d)=>[z[0],z[1],z[2]+d,[z[3][0],z[3][1]+d,z[3][2],z[3][3]+d],z[4]];
    const cl=(z,T)=>{if(!LB[i].L)return z;if(T==null)T=TOPR;const bx=z[3],m=fz*.3,dx=bx[0]<vx+m?vx+m-bx[0]:bx[2]>vx+w-m?vx+w-m-bx[2]:0,dy=bx[1]<vy+m+T?vy+m+T-bx[1]:bx[3]>vy+h-m-BOTR?vy+h-m-BOTR-bx[3]:0;return dx||dy?[z[0],z[1]+dx,z[2]+dy,[bx[0]+dx,bx[1]+dy,bx[2]+dx,bx[3]+dy],z[4]]:z};
    const C=mkC(1),CC=C.map(z=>cl(z)),ok=z=>z[3][0]>=vx&&z[3][2]<=vx+w&&z[3][1]>=vy+TOPR&&z[3][3]<=vy+h-BOTR&&!boxes.some(b=>hit(b,z[3]))&&!dots.some(d=>hit(d,z[3]));
    /* 11/17 測試員 B 第 14 輪 N14-1、D 第 14 輪：每個戰役名一定要明確屬於自己的點——字框離自己的點不超過 2.5 個字高（near），而且字框中心離自己的點比離任何別的點都近（mine）；
       做不到時依序：縮字（最小 .6 倍）＋上下、左右錯開 → 畫一條細引線連回自己的點（線不穿過別的點的外圈）→ 挑壓到最少、最靠近的。（第 13 輪：不收「只壓到光暈」的位置） */
    const near=z=>{const b=z[3];return Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-y,0,y-b[3]))<=VR(i)+fz*2.5},
      mine=z=>{const b=z[3],cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,d=Math.hypot(cx-x,cy-y);return Q.every((q,j)=>j===i||Math.hypot(cx-q[0],cy-q[1])>d+fz*.3)},ok2=z=>ok(z)&&near(z)&&mine(z);
    let pick=CC.find(ok2);
    if(!pick){const ov=z=>boxes.concat(dots).reduce((t,b)=>t+Math.max(0,Math.min(b[2],z[3][2])-Math.max(b[0],z[3][0]))*Math.max(0,Math.min(b[3],z[3][3])-Math.max(b[1],z[3][1])),0);
      const sx=(z,d)=>[z[0],z[1]+d,z[2],[z[3][0]+d,z[3][1],z[3][2]+d,z[3][3]],z[4]],more=(sc,D,Ee)=>{const B=mkC(sc),E=[];for(const z of B){const bw=z[3][2]-z[3][0];for(const d of D)for(const e of Ee)E.push(sx(sh(z,d*fz*sc),e*bw))}return E.map(z=>cl(z))};
      let all=CC;for(const sc of[1,.82,.7,.6]){const E=more(sc,[0,-1.2,1.2,-2.4,2.4],[0,-.5,.5]);all=all.concat(E);pick=E.find(ok2);if(pick)break}
      if(!pick){const segN=(ax,ay,bx,by)=>Q.filter((q,j)=>{if(j===i)return false;const ux=bx-ax,uy=by-ay,L2=ux*ux+uy*uy||1,t=Math.max(0,Math.min(1,((q[0]-ax)*ux+(q[1]-ay)*uy)/L2));return Math.hypot(ax+t*ux-q[0],ay+t*uy-q[1])<=VR(j)}).length;let best=null;
        out:for(const sc of[.82,.6,.5]){const E=more(sc,[-2.4,2.4,-3.6,3.6,-4.8,4.8,-6,6,-7.2,7.2,-8.4,8.4,-9.6,9.6],[0,-.5,.5,-1,1,-1.5,1.5,-2,2,-3,3,-4,4]);all=all.concat(E);
          for(const z of E){if(!ok(z))continue;const b=z[3],ex=Math.max(b[0],Math.min(x,b[2])),ey=Math.max(b[1],Math.min(y,b[3])),d=Math.hypot(ex-x,ey-y);if(d<=VR(i)*1.2)continue;
            const sx0=x+(ex-x)/d*VR(i),sy0=y+(ey-y)/d*VR(i),cr=segN(sx0,sy0,ex,ey),L=[sx0-x,sy0-y,ex-x,ey-y];if(!cr){pick=z.slice();pick[5]=L;break out}if(!best||cr*1e4+d<best.k)best={k:cr*1e4+d,z,L}}}
        if(!pick&&best){pick=best.z.slice();pick[5]=best.L}}   /* 線一定得穿過別的點（點擠成一團）：挑穿過最少、最短的——字不壓東西比線不穿點重要 */
      if(!pick){const inB=z=>z[3][0]>=vx&&z[3][2]<=vx+w&&z[3][1]>=vy+TOPR&&z[3][3]<=vy+h-BOTR,sc=z=>ov(z)+(inB(z)?0:1e6)+(near(z)?0:1e5)+(mine(z)?0:1e4);pick=all.reduce((p,z)=>sc(z)<sc(p)?z:p)}}
    pick=pick||CC[0];
    {const b=pick[3],m=fz*.1;boxes.push([b[0]-m,b[1]-m,b[2]+m,b[3]+m])}return pick});   /* 11/17 第 13 輪：字框四周多留一點（實際字寬、行高比估算的大一點） */
  const mk=cards.map((c,i)=>{const[x,y]=Q[i],s=S[G(i)],o=open[i],[anc,tx,ty]=place[i]||[],NF=LAND&&op.px?11.5*w/op.px:0,nm=esc(LB[i].t),approx=esc(LB[i].ap),rr=c.flag?r*1.3:r,ring=c.flag?`<circle r="${f(rr*1.75)}" fill="none" stroke="#D4A017" stroke-width="${f(rr*.2)}"/><circle r="${f(rr*2.05)}" fill="none" stroke="#F6D36B" stroke-width="${f(rr*.08)}" opacity=".9"/>`:"";
    if(op.dots){const d=r*.75;return`<g class="bt-mk bt-dot${s?" seal":o?" next":" lock"}" data-mk="${G(i)}" transform="translate(${f(x)} ${f(y)})" role="button" aria-label="${esc(btMapAria(c,s?"已打下":o?"可以打":"還沒開"))}"><circle class="bt-hit" r="${f(Math.max(d*2.4,20*w/(op.px||400)))}" fill="none" pointer-events="all"/><circle class="bt-selr" r="${f(d*2.6)}" fill="none" stroke-width="${f(d*.35)}"/>${s?`<rect x="${f(-d)}" y="${f(-d)}" width="${f(d*2)}" height="${f(d*2)}" rx="${f(d*.3)}" fill="${(s.g?s.g===1:s.h)?"#FFF4E0":s.g===3?"#C8961E":"#A8321F"}" stroke="#A8321F" stroke-width="${f(d*.25)}"/>`:o?`<circle r="${f(d*1.1)}" fill="#F6D36B" stroke="#A8321F" stroke-width="${f(d*.3)}"/>`:`<circle r="${f(d*.8)}" fill="none" stroke="#3A2E24" stroke-width="${f(d*.25)}" opacity=".8"/>`}</g>`}
    const body=(op.px?`<circle class="bt-hit" r="${f(Math.max(rr*2.4,24*w/op.px))}" fill="none" pointer-events="all"/><circle class="bt-selr" r="${f(rr*3.2)}" fill="none" stroke-width="${f(rr*.32)}"/>`:"")+ring+(s?`<circle r="${f(rr*2.2)}" fill="url(#btGlow)" opacity=".7"/><rect x="${f(-rr*1.1)}" y="${f(-rr*1.1)}" width="${f(rr*2.2)}" height="${f(rr*2.2)}" rx="${f(rr*.3)}" fill="${(s.g?s.g===1:s.h)?"#FFF4E0":s.g===3?"#C8961E":"#B22A1F"}" stroke="${(s.g?s.g===1:s.h)?"#B22A1F":"#F2C14E"}" stroke-width="${f(rr*.18)}"/>${LAND?`<text y="${f(Math.max(rr*1.15,NF)*.35)}" font-size="${f(Math.max(rr*1.15,NF))}" fill="${(s.g?s.g===1:s.h)?"#B22A1F":"#fff"}" class="bt-mt">${G(i)+1}</text>`:`<path class="bt-mt" d="M${f(-rr*.5)} ${f(rr*.75)}V${f(-rr*.75)}" stroke="${(s.g?s.g===1:s.h)?"#B22A1F":"#FFF4E0"}" stroke-width="${f(rr*.2)}" fill="none"/><path class="bt-mt" d="M${f(-rr*.42)} ${f(-rr*.75)}L${f(rr*.72)} ${f(-rr*.38)}L${f(-rr*.42)} ${f(0)}Z" fill="${(s.g?s.g===1:s.h)?"none":"#FFF4E0"}" stroke="${(s.g?s.g===1:s.h)?"#B22A1F":"#FFF4E0"}" stroke-width="${f(rr*.12)}"/>`}`
      :o?`<circle r="${f(rr*3)}" fill="url(#btGlow)" class="bt-glow"/><path d="${star(rr*2.3)}" fill="#F6D36B" class="bt-star"/><circle r="${f(Math.max(rr,NF*.85))}" fill="#C8322A" stroke="#F6D36B" stroke-width="${f(rr*.25)}"/><text y="${f(NF?Math.max(rr*1.15,NF)*.35:rr*.4)}" font-size="${f(Math.max(rr*1.15,NF))}" fill="#fff" class="bt-mt">${G(i)+1}</text>`
      :`<circle r="${f(Math.max(rr*.75,NF*.8))}" fill="#8f8577" stroke="#fff" stroke-width="${f(rr*.15)}" opacity=".8"/><text y="${f(NF?Math.max(rr*.85,NF)*.35:rr*.3)}" font-size="${f(Math.max(rr*.85,NF))}" fill="#fff" class="bt-mt">${G(i)+1}</text>`);
    return`<g class="bt-mk${s?" seal":o?" next":" lock"}${c.flag?" flag":""}" data-mk="${G(i)}" transform="translate(${f(x)} ${f(y)})" role="button" aria-label="${esc(btMapAria(c,s?"已打下":o?"可以打":"還沒開"))}">${body}${place[i]?`${place[i][5]?`<path class="bt-ld" d="M${f(place[i][5][0])} ${f(place[i][5][1])}L${f(place[i][5][2])} ${f(place[i][5][3])}" fill="none" stroke="#5a4632" stroke-opacity=".75" stroke-width="${f(fs*.07)}" pointer-events="none"/>`:""}<text x="${f(tx)}" y="${f(ty)}" font-size="${f(fz*(place[i][4]||1))}" stroke-width="${f(fs*.28*(place[i][4]||1))}" text-anchor="${anc}" class="bt-mn${o||s?"":" off"}">${LB[i].L?LB[i].L.map((z,j)=>`<tspan x="${f(tx)}" dy="${j?f(lh*(place[i][4]||1)):0}">${j?"":c.flag?"⭐":""}${esc(z)}</tspan>`).join(""):`${c.flag?"⭐":""}${nm}${approx}`}</text>`:""}</g>`}).join("");
  return`<div class="bt-map"><svg viewBox="${f(vx)} ${f(vy)} ${f(w)} ${f(h)}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(btEn(eraLabel(k)+"戰役地圖")||eraLabel(k)+"戰役地圖")}">
    <defs><radialGradient id="btGlow"><stop offset="0" stop-color="#FFF1BF" stop-opacity=".95"/><stop offset=".45" stop-color="#F2C14E" stop-opacity=".5"/><stop offset="1" stop-color="#F2C14E" stop-opacity="0"/></radialGradient></defs>
    <rect x="${f(vx-5)}" y="${f(vy-5)}" width="${f(w+10)}" height="${f(h+10)}" fill="#EFE5CF"/><filter id="btInk" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.3" intercept="-0.18"/><feFuncG type="linear" slope="1.3" intercept="-0.18"/><feFuncB type="linear" slope="1.3" intercept="-0.18"/></feComponentTransfer><feColorMatrix type="matrix" values=".757 0 0 0 .18  0 .749 0 0 .149  0 0 .687 0 .125  0 0 0 1 0"/></filter><image href="data/eramap/${esc(k)}${mob?"_m":""}.webp" x="0" y="0" width="100" height="100" preserveAspectRatio="none" filter="url(#btInk)"/>
    <g>${realm}</g><g>${labF()}</g><g fill="none">${route}</g><g>${mk}</g></svg>
    ${op.bare?"":`<div class="bt-map-cap">${RE&&RE.year?`🗺 ${esc(eraLabel(k))}・${esc(RE.year)}的疆域　`:""}<span class="bt-k s">⚑</span>已攻下　<span class="btg-cap">${typeof i18nLang==="function"&&i18nLang()==="en"?'<span class="btg-g3">⚑\uFE0E</span>Gold flag = Decisive Victory':'<span class="btg-g3">⚑\uFE0E</span>金旗＝完勝'}</span>　<span class="bt-k n">✦</span>下一場　<span class="bt-k l">●</span>還沒開　<span class="bt-k n">⭐</span>旗艦戰役（先聽軍師獻策）　（約）地點只能標大概</div>`}</div>`}
/* ---------- 古戰場頁 #/battle ---------- */
/* 11/17 測試員 D 第 9 輪 P3-1：英文頂欄「⚔ Ancient battlefield · Qin dynasty」375 寬要三行（標題最多兩行，被切成「Qi…」）→ 英文時頂欄用短名「⚔ Battlefield · Qin」，頁內大標照舊寫全名；中文不變 */
function btTopT(k){const zh="⚔ 古戰場・"+(k==="classic"?"船艙":eraLabel(k));if(!btEn(zh))return zh;
  const S={classic:"Cabin",qin:"Qin",han:"Han",sanguo:"Three Kingdoms",weijin:"Wei-Jin",nanbei:"N. & S. Dynasties",sui:"Sui",tang:"Tang",wudai:"Five Dynasties",song:"Song",yuan:"Yuan",ming:"Ming",qing:"Qing"};return"⚔ Battlefield · "+(S[k]||btEn(eraLabel(k))||eraLabel(k))}
function Battlefield(v){const k=shipHere();setTop(btTopT(k),"^#/port");setTabs(false);v.className="view";
  if(k==="classic"){v.innerHTML='<div class="pad"><div class="card muted">船艙沒有古戰場。搭星槎到各朝代的渡口，擂台旁邊就有「⚔ 古戰場」。</div></div>';return{}}
  if(eraLocked(k)){v.innerHTML=`<div class="pad"><div class="card muted">${esc(eraLockMsg(k))}</div></div>`;return{}}
  v.innerHTML='<div class="pad muted">古戰場載入中…</div>';
  battleData().then(async({B,D,RJ,LJ})=>{if(!v.isConnected)return;const cards=(B.eras||{})[k]||[];
    if(!cards.length){v.innerHTML=`<div class="pad"><div class="card" style="line-height:1.8"><b>⚔ ${esc(eraLabel(k))}的古戰場</b><p class="muted">這一朝的戰役還在整理，整理好就會出現在這裡。</p></div><button class="btn ghost" id="btBack" style="width:100%;margin-top:10px">⚓ 回渡口</button></div>`;
      v.querySelector("#btBack").onclick=()=>goUp("#/port");return}
    const pk=await battlePicks(k);if(!v.isConnected)return;const S=battleSeals()[k]||{},n=cards.filter((c,i)=>S[i]).length,tt=battleTitleOf(k);
    const modeTxt=(c,i)=>{const m=battleMode(c);if(m==="hold"){const H=battleHoldCfg(B,c);return H?`${battleHoldNm(c)}：敵軍先動，撐過 ${H.n} 步，${battleKeepTxt(H.keep)}一顆都不能丟`:"守城（設定準備中）"}
      if(m==="adv"||m==="rear"){const X=btg2CfgOf(B,c);const en=btgEn();return X?(m==="adv"?(en?`⚖ Advantage Battle: rout the enemy or checkmate within ${X.n} moves`:`⚖ 優勢判勝：${X.n} 步內讓敵軍潰退或將死`):(en?`🛡 Rearguard: hold ${X.n} moves; you may lose pieces, but not the General or the ${X.gname==="糧車"?"supply cart":esc(btEn(X.gname)||X.gname)}`:`🛡 殿後：撐過 ${X.n} 步，可以丟子，帥和${esc(X.gname)}不能失`)):(m==="adv"?(en?"Advantage Battle (being prepared)":"優勢判勝（設定準備中）"):(en?"Rearguard (being prepared)":"殿後（設定準備中）"))}
      if(m==="odds"){const O=battleOddsCfg(B,c);return O?`⚖ 讓子對弈：你少了${esc(O.cut)}，跟第 ${O.lv} 級「${esc((typeof FINE_NM!=="undefined"&&FINE_NM[O.lv-1])||"")}」電腦下一盤，贏了才算`:"讓子對弈（設定準備中）"}
      const P=pk[i]&&D.byId[pk[i]];return P?`📜 <span>殘局題：</span><span>${esc(P.t)}</span>・<span>${cjLv(P.d)}</span>・<span>${cjSrc(P)}</span>`:"題目準備中"};   /* 11/17 測試員 B N15-1：標籤、題名、難度、出處各自一個節點，英文時標籤先翻得出來（出處的賽事名、書名之後再翻） */
    const ready=(c,i)=>battleMode(c)==="puzzle"?!!(pk[i]&&D.byId[pk[i]]):battleMode(c)==="hold"?!!battleHoldCfg(B,c):(battleMode(c)==="adv"||battleMode(c)==="rear")?!!btg2CfgOf(B,c):!!battleOddsCfg(B,c);
    if(BTL_MAP_ON)return battleField2(v,k,{cards,S,tt,modeTxt,ready,RJ,LJ,B});
    v.innerHTML=`<div class="pad bt-page">${battleMapHTML(k,cards,S,RJ,LJ)}<div class="card bt-head"><b>⚔ ${esc(eraLabel(k))}・${cards.length} 場戰役</b><div class="muted">已攻下 ${n}／${cards.length}${tt?"・🏅 "+esc(tt):"・集滿一卷 5 場：千秋印的古戰場那一邊亮起來、稱號「"+esc(shipShort(k))+"・百戰之將」＋一件珍品"}・殘局題每個難度都是同一題；守城、讓子的電腦強度照🎚 ${esc(diffOf().n)}<br>照年代一場一場打：打下一場，路線就延伸到下一場。</div></div>
      ${cards.map((c,i)=>{const s=S[i],o=battleOpen(k,i,S),ok=o&&ready(c,i);return`<button class="card bt-card${s?" done":""}${o?"":" lock"}${c.flag?" flag":""}" data-bi="${i}" id="btc${i}"${ok?"":" disabled"}>
        <span class="bt-pic" style="background-image:${typeof artRealBg==="function"?artRealBg(`data/shipmap/port_${k}.webp`):`url(data/shipmap/port_${k}.webp)`};background-position:${(i*23)%100}% 40%"><span class="bt-pic-n">${esc(c.name)}</span><img src="data/battles/${esc(c.img||c.id+".webp")}" alt="" loading="lazy" onerror="if(xqImgCdnWait(this))return;this.remove()"></span>
        <span class="bt-seal">${s?btgIc(btgG(s)):o?"⚔":"🔒"}</span><span class="tx"><b>${i+1}・${esc(c.name)}${c.flag?'<em class="bt-flag">⭐ 旗艦戰役</em>':""}</b><small>${esc(c.year)}${c.sides?"・"+esc(c.sides):""}${c.prov?`・<em class="bt-prov">${provOf(c)&&provOf(c).kind?"【"+esc(provOf(c).label)+"】":esc(c.prov)}</em>`:""}</small>
        ${c.at?`<small>📍 ${c.approx?"約在":""}${esc(c.at)}</small>`:""}<span class="bt-line">${esc(c.line)}</span><span class="bt-tag">🗡 <span>計謀：</span><span>${esc(c.trick)}</span>　📘 <span>道理：</span><span>${esc(c.lesson)}</span></span>
        <span class="muted bt-q">${o?`${s?btgQ(s):""}${modeTxt(c,i)}`:`🔒 ${esc(battleLockTxt(k,i))}`}</span></span></button>`}).join("")}
      ${typeof i18nLang==="function"&&i18nLang()==="en"   /* 12/07 英文漏翻第二輪：📜 把句子拆成半句，07i18n 逐段翻不出；英文介面整段寫英文 */
      ?`<p class="muted" style="font-size:12.5px;margin:8px 2px 0;line-height:1.7">Tap a battle card to fight: solve the endgame puzzle (viewing the answer does not count), hold out for the required moves in Defend the City, or win the Handicap game, and the battle is taken and a small flag goes up. The position on the board is a puzzle built on the idea of that battle, not the actual course of the war. Battles marked [Disputed / Legend] are where the historical records are uncertain (the same wording as the "📜 Historical research" page). Places marked "approx." on the map are only roughly located.</p>`
      :`<p class="muted" style="font-size:12.5px;margin:8px 2px 0;line-height:1.7">點一張戰役卡開打：殘局題解開（看答案不算）、守城撐過步數、讓子對弈贏棋，就算攻下、插一面小旗。棋盤上的局面是借那場仗的道理出題，不是當年的戰況；標【有爭議／傳說】的，是史書記載不完全確定的地方（跟「📜 文史考據」頁同一套說法）；地圖上標「約」的，是地點只能標大概。</p>`}
      <button class="btn ghost" id="btBack" style="width:100%;margin-top:10px">⚓ 回渡口</button></div>`;
    v.querySelectorAll("[data-bi]").forEach(b=>b.onclick=()=>{vibrate(5);const i=+b.dataset.bi;location.hash=battleHref(k,i,cards[i])});
    v.querySelectorAll("[data-mk]").forEach(g=>g.addEventListener("click",()=>{const c=v.querySelector("#btc"+g.dataset.mk);if(!c)return;vibrate(5);c.scrollIntoView({behavior:"smooth",block:"center"});c.classList.remove("flash");void c.offsetWidth;c.classList.add("flash")}));
    v.querySelector("#btBack").onclick=()=>goUp("#/port")}).catch(e=>{if(v.isConnected)v.innerHTML=`<div class="pad"><div class="card muted">${esc(e.message||String(e))}</div></div>`});
  return{}}
/* ---------- 意見回饋 770（開發者 11/8）：古戰場先看滿版地圖，點戰役點才從下面滑出那一場的橫幅圖和說明 ----------
   BTL_MAP_ON＝false 回到舊版（上面地圖＋下面卡片清單）。抽屜：半高，拉把往上拉＝全高、往下拉＝收起，點地圖空白處也收起；‹ 上一場／下一場 › 照路線順序切換。
   ☰ 戰役清單＝抽屜改成清單；ⓘ＝圖例和玩法說明。從戰役回來：sessionStorage btAt＝「朝代:第幾張」（進戰役時記，battleAtSet），地圖停在那一場、抽屜打開。寬螢幕（≥820px）抽屜改成右邊固定欄。 */
const BTL_MAP_ON=true;
/* 意見回饋 767：分卷（每朝 5 卷×5 場，照年份）。false＝只用卷一（battles2.json 裡卷二起的卡在 battleData 先濾掉） */
const BTL_VOL_ON=true;   /* 開發者 11/8：卷二 60 場經史學顧問考核，打開 */
let BTL_FIT=null;
function battleAtSet(k,i){try{sessionStorage.setItem("btAt",k+":"+i)}catch(e){}}
function battleAtGet(k){try{const m=/^(\w+):(\d+)$/.exec(sessionStorage.getItem("btAt")||"");return m&&m[1]===k?+m[2]:-1}catch(e){return-1}}
/* 11/17 測試員 B 第 11 輪 N10-2：橫式手機（844×390）也套到寬螢幕版面，右邊 42% 留給戰役抽屜；抽屜沒開時那塊整片米色 → 抽屜沒開（.bt2 沒有 .sh）時地圖撐滿 */
/* 11/17 第 19 輪（開發者選 Q3）：812×375、667×375 這類橫式手機寬度不到 820，抽屜從下面升起、橫向佔滿，「‹ 上一場／下一場 ›」壓在戰役標題上 → 橫式（寬大於高）一律用右側抽屜：
   樣式＝m.css 寬螢幕那一套照搬到 (orientation:landscape) and (max-width:819.98px)（BTL_LAND_CSS），地圖讓出抽屜的寬度、重新排（fit 照地圖實際的寬高排，只標編號照舊）；btWide() 判斷改成「≥820 或橫式」 */
/* 11/17 第 20 輪 B N20-2：820×375、844×390、932×430 這類寬但矮的橫式套的是 m.css 寬螢幕那一套（圖 max-height:none），標題被擠到按鈕列底下 → 也看高度：橫式而且高度 ≤500 一樣套這一段
   N20-5：直式拉把（.bt2-hd）28 高 → ::before 往上下撐到 44（外觀不變）；N20-7：橫式抽屜開著時，右下的小帥和泡泡會蓋到抽屜 → 藏起來 */
const BTL_LAND_CSS="@media (orientation:landscape) and (max-width:819.98px),(orientation:landscape) and (max-height:500px){.bt2-map{right:min(420px,42%)}.bt2-sh,.bt2-sh.full{left:auto;right:0;top:0;bottom:0;width:min(420px,42%);height:auto;border-radius:0;box-shadow:-3px 0 14px rgba(40,25,10,.22)}.bt2-hd{display:none}.bt2-bd{padding:10px 12px calc(10px + env(safe-area-inset-bottom));scroll-padding-bottom:72px}.bt2-bar{right:auto;max-width:calc(58% - 84px)}.bt2-info{right:calc(min(420px,42%) + 10px)}.bt2-lst{left:12px;transform:none;height:44px;padding:0 16px}.bt2.sh .bt2-lst{display:block}.bt2-vt{right:calc(min(420px,42%) + 10px)}.bt2-pic{max-height:40vh}.bt2-sh.full .bt2-pic{max-height:40vh}.bt2-tx b{font-size:16px}.bt2-nav{gap:6px;margin-top:10px}.bt2-nav .btn{min-height:44px;font-size:13.5px;line-height:1.2}.bt2:not(.sh) .bt2-map{right:0}.bt2:not(.sh) .bt2-info{right:10px}.bt2:not(.sh) .bt2-vt{right:10px}}"+".bt2-hd{position:relative;z-index:2}.bt2-hd::before{content:\"\";position:absolute;left:0;right:0;top:-8px;bottom:-8px}"+"@media (orientation:landscape){body:has(.bt2.sh) .xqbot{visibility:hidden!important}}";
/* W107-B（12/03 開發者選「直放改成上下排」）：iPad 直放（820×1180）原本因為寬 ≥820 套右側抽屜，內容只用到上半部、下面半個畫面空白 → 只看方向：橫式用右側抽屜，直式（不管多寬）用手機那套上下排（地圖在上、戰役抽屜從下面升起橫向佔滿）；
   m.css 寬螢幕那一段照舊，另加「≥820 而且直式」把它排回上下排，戰役圖在寬的直式放大 */
function btWide(){try{return matchMedia("(orientation:landscape)").matches}catch(e){return false}}
function btCss(){if(typeof document==="undefined"||document.getElementById("btCss"))return;const s=document.createElement("style");s.id="btCss";s.textContent="@media (min-width:820px){.bt2:not(.sh) .bt2-map{right:0}.bt2:not(.sh) .bt2-info{right:10px}.bt2:not(.sh) .bt2-vt{right:10px}}"+BTL_LAND_CSS;document.head.append(s)}
/* 11/17 測試員 B／D 第 13 輪 (b)：估算的字框跟實際畫出來的有落差（字型、光暈）→ 畫完、字型載完以後量實際的框（getBoundingClientRect，跟頁面上的分頁、按鈕同一套座標）：
   障礙＝每個戰役點畫出來的圖形（星形、光暈、金圈、印，不含看不見的點選熱區）、頁名條、卷分頁（含「全部／All」）、ⓘ、「☰ 戰役清單」、前面已經放好的字；
   字型載完再等 0.4 秒（抽屜打開時地圖平移的動畫走完）才量；戰役名：第 1 次往上或往下挪到剛好不壓（最多 2.5 個字高），第 2 次（或要挪太遠）就縮字（.85 倍，多行的行距一起縮）；
   11/17 測試員 D 第 14 輪：地名是陪襯——戰役名不讓地名；地名讓所有東西，挪一次還壓到就不畫（visibility:hidden）。最多 2 次，回傳調了幾個 */
function btFix(M,W){const sv=M&&M.querySelector&&M.querySelector("svg");if(!sv||typeof sv.getBoundingClientRect!=="function")return 0;const vb=sv.viewBox&&sv.viewBox.baseVal,R=sv.getBoundingClientRect();if(!vb||!vb.width||!R.width)return 0;
  const sc=Math.max(R.width/vb.width,R.height/vb.height),box=btBox,hit=(a,b)=>a[0]<b[2]-1&&a[2]>b[0]+1&&a[1]<b[3]-1&&a[3]>b[1]+1;
  const dy0=M.getBoundingClientRect?R.top-M.getBoundingClientRect().top:0;   /* 12/23：卡片開著時地圖往上推了多少；按鈕、分頁不跟著推，換算成「沒推」時的位置再比，排出來才不會隨卡片開關變 */
  btUndo(sv);
  const UI=W&&W.querySelectorAll?[...W.querySelectorAll(".bt2-bar,.bt2-vt button,.bt2-btn")].filter(e=>!e.hidden&&e.getClientRects().length).map(box).map(b=>[b[0],b[1]+dy0,b[2],b[3]+dy0]):[];let n=0;
  const shrink=t=>{const k=.85;t.setAttribute("font-size",String(+(+t.getAttribute("font-size")*k).toFixed(2)));for(const z of t.querySelectorAll("tspan")){const dy=+z.getAttribute("dy");if(dy)z.setAttribute("dy",String(+(dy*k).toFixed(2)))}};
  const away=(b,o)=>{const up=o[1]-b[3]-2,dn=o[3]-b[1]+2;return Math.abs(up)<=Math.abs(dn)&&b[1]+up>=R.top?up:dn};
  for(let pass=0;pass<2;pass++){
    const MK=[...sv.querySelectorAll("g.bt-mk")].map(g=>{const L=[...g.children].filter(c=>String(c.tagName).toLowerCase()!=="text"&&!(c.classList&&(c.classList.contains("bt-hit")||c.classList.contains("bt-selr")||c.classList.contains("bt-ld")||c.classList.contains("bt-glow")))).map(box).filter(b=>b[2]>b[0]);
      return L.length?[Math.min(...L.map(b=>b[0])),Math.min(...L.map(b=>b[1])),Math.max(...L.map(b=>b[2])),Math.max(...L.map(b=>b[3]))]:null}).filter(Boolean);
    const DN=[],DL=[];let moved=0;
    /* 戰役名：只讓戰役點、按鈕、分頁、前面的戰役名；挪動最多 2.5 個字高（不然看不出配哪個點），超過就縮字 */
    for(const t of sv.querySelectorAll("text.bt-mn")){let b=box(t);const bad=MK.concat(UI,DN).find(o=>hit(b,o));
      if(bad){moved++;n++;const d=away(b,bad),fp=+t.getAttribute("font-size")*sc;if(pass===0&&Math.abs(d)<=fp*2.5)t.setAttribute("y",String(+(+t.getAttribute("y")+d/sc).toFixed(2)));else shrink(t);b=box(t)}
      DN.push(b)}
    /* 地名：讓所有東西（戰役點、按鈕、分頁、戰役名、前面的地名）；挪一次還壓到就不畫 */
    for(const t of sv.querySelectorAll("text.bt-ml")){if(t.getAttribute("visibility")==="hidden")continue;let b=box(t);const obs=MK.concat(UI,DN,DL),bad=obs.find(o=>hit(b,o));
      if(bad){moved++;n++;t.setAttribute("y",String(+(+t.getAttribute("y")+away(b,bad)/sc).toFixed(2)));b=box(t);if(obs.some(o=>hit(b,o))){t.setAttribute("visibility","hidden");continue}}
      DL.push(b)}
    if(!moved)break}
  return n}
/* 量框（左上右下）。星形、選中圈會一直放大縮小、轉動（btTwinkle、btPulse），照動畫當下量，每次都不一樣 → 用圖形本身的大小，中心不變；光暈用最大的時候 */
function btBox(e){const q=e.getBoundingClientRect(),c=e.classList;if(c&&e.getBBox&&(c.contains("bt-star")||c.contains("bt-selr")||c.contains("bt-glow")))try{const b=e.getBBox(),k=e.parentNode.getScreenCTM().a*(c.contains("bt-glow")?1.15:1),x=(q.left+q.right)/2,y=(q.top+q.bottom)/2,w=b.width*k/2,h=b.height*k/2;if(w>0&&q.width>0)return[x-w,y-h,x+w,y+h]}catch(x){}return[q.left,q.top,q.right,q.bottom]}
/* 重排前先還原：第一次排之前的 y、字級、行距、藏不藏記在節點上（_o）。不還原的話每排一次都從上次的結果再挪、再縮，名稱越排越小 */
function btUndo(sv){const at=(e,k,v)=>v==null?e.removeAttribute&&e.removeAttribute(k):e.setAttribute(k,v);for(const t of [...sv.querySelectorAll("text.bt-mn"),...sv.querySelectorAll("text.bt-ml")]){const Z=[...t.querySelectorAll("tspan")];
    if(!t._o){t._o={y:t.getAttribute("y"),fs:t.getAttribute("font-size"),v:t.getAttribute("visibility"),dy:Z.map(z=>z.getAttribute("dy"))};continue}
    at(t,"y",t._o.y);at(t,"font-size",t._o.fs);at(t,"visibility",t._o.v);Z.forEach((z,i)=>at(z,"dy",t._o.dy[i]))}}
function btFixSoon(M,W){const go=()=>{try{if(M.isConnected){btFix(M,W);if(M.btPan)M.btPan()}}catch(e){}};try{const fr=typeof document!=="undefined"&&document.fonts&&document.fonts.ready;Promise.resolve(fr||0).then(()=>setTimeout(()=>requestAnimationFrame(go),400))}catch(e){go()}}
/* W204（外部審核第 18 項；開發者 12/02 選單「每張卡都顯示出處」）：卡片的史實與出處。有「📜 史實」的照舊收在可展開的段落裡（出處跟在史實後面）；
   沒有史實段落、只有出處的卡，在一句話說明下面多一行小字「出處：…」。旗艦戰役（flag）的出處在打過之後，卡片下方「📜 歷史上其實是這樣」那段顯示（flag.src），這裡不重複 */
function btHistHtml(c){if(!c||c.flag)return"";if(c.hist)return`<details class="bt2-hist"><summary>📜 史實</summary><p>${esc(c.hist)}</p>${c.histSrc?`<p class="muted">出處：${esc(c.histSrc)}</p>`:""}</details>`;return c.histSrc?`<small class="muted bt2-src" style="display:block">出處：${esc(c.histSrc)}</small>`:""}
function battleField2(v,k,X){btCss();const{cards,S,tt,modeTxt,ready,RJ,LJ,B}=X,N=cards.length,n=cards.filter((c,i)=>S[i]).length,RE=RJ&&RJ[k];
  const VS=[...new Set(cards.map(c=>c.vol||1))].sort((a,b)=>a-b),multi=BTL_VOL_ON&&VS.length>1,vOf=i=>(cards[i]&&cards[i].vol)||1,vFirst=vo=>cards.findIndex(c=>(c.vol||1)===vo);
  let vol=(()=>{if(!multi)return 1;const a=battleAtGet(k);if(a>=0&&cards[a])return vOf(a);let best=1;for(const vo of VS){if(battleVolExt(k,vo))continue;const ix=cards.map((c,j)=>j).filter(j=>vOf(j)===vo);if(ix.some(j=>!S[j]&&battleOpen(k,j,S)))best=vo}return best})();
  v.innerHTML=`<div class="bt2${multi?" vt":""}" id="bt2"><div class="bt2-map" id="bt2M"></div>
    <div class="bt2-bar"><h2>⚔ ${esc(eraLabel(k))}古戰場</h2><span>已攻下 ${n}／${N}${tt?"・🏅 "+esc(tt):""}</span></div>${multi?'<div class="bt2-vt" id="bt2V" role="tablist"></div>':""}
    <button class="bt2-btn bt2-info" id="bt2I" aria-label="圖例和玩法說明">ⓘ</button><button class="bt2-btn bt2-lst" id="bt2L">☰ 戰役清單</button>
    <div class="bt2-sh" id="bt2S" hidden><div class="bt2-hd" id="bt2H" role="button" tabindex="0" data-axk aria-label="拉開或收起"><i></i></div><div class="bt2-bd" id="bt2B"></div></div></div>`;
  const W=v.querySelector("#bt2"),M=W.querySelector("#bt2M"),Sh=W.querySelector("#bt2S"),Bd=W.querySelector("#bt2B");let sel=-1,lastA=0,lastW=0,fitN=0,off=0;
  if(btgEn()){const h=W.querySelector(".bt2-bar h2"),t=btEn("⚔ "+eraLabel(k)+"古戰場");if(h&&t)h.textContent=t}   /* 英文先寫好：fit() 要量標題寬度，不能等換字 */
  const wide=btWide;
  const mark=()=>M.querySelectorAll("[data-mk]").forEach(g=>g.classList.toggle("sel",+g.dataset.mk===sel));
  /* 12/23（發布候選版實看，320 英文）：頁名條的標題折成兩行、變高，卷分頁固定在 62px 就蓋住「Conquered 3/26」；
     標題不折（放不下先縮字，最小 12px；還放不下就不寫，頂欄本來就有這一朝的短名），卷分頁排在頁名條實際的下緣底下 */
  const bar=()=>{const B0=W.querySelector(".bt2-bar"),h=B0&&B0.querySelector("h2"),T=W.querySelector("#bt2V");if(!h)return;const over=()=>h.offsetWidth>B0.clientWidth-24;h.style.fontSize=h.style.display="";
    for(let z=14;z>=12&&over();z--)h.style.fontSize=z+"px";if(over())h.style.display="none";if(T)T.style.top=Math.max(62,B0.offsetTop+B0.offsetHeight+2)+"px"};
  /* 頁名條、卷分頁、ⓘ 目前的框；卷分頁只算露在捲動框裡的 */
  const uiBox=()=>{const T=W.querySelector("#bt2V"),q=T&&T.getBoundingClientRect(),O=[];for(const e of W.querySelectorAll(".bt2-bar,.bt2-info,.bt2-vt button")){const b=e.getBoundingClientRect();if(!b.height)continue;const c=q&&e.parentNode===T?[Math.max(b.left,q.left),b.top,Math.min(b.right,q.right),b.bottom]:[b.left,b.top,b.right,b.bottom];if(c[2]>c[0])O.push(c)}return O};
  /* 抽屜打開時地圖會往上推：選中的點（連戰役名）放在卷分頁下緣和抽屜上緣中間，不再推到分頁底下；
     別的點、地名推上去以後會壓在頁名條、分頁底下的先藏起來，抽屜收起就回來 */
  const pan=()=>{const sv=M.querySelector("svg");if(!sv)return;sv.querySelectorAll(".ov").forEach(e=>e.classList.remove("ov"));const g=sel>=0&&M.querySelector(`[data-mk="${sel}"]`);
    if(!g||wide()||Sh.hidden||Sh.classList.contains("full")){off=0;sv.style.transform="";return}
    const mr=M.getBoundingClientRect(),wr=W.getBoundingClientRect(),top=wr.bottom-wr.height*.6,UI=uiBox(),tb=Math.max(mr.top,...UI.map(u=>u[3]));if(!mr.height)return;
    const bx=L=>{const sr=sv.getBoundingClientRect(),R=L.map(btBox).filter(q=>q[2]>q[0]);return R.length?[Math.min(...R.map(q=>q[0])),Math.min(...R.map(q=>q[1]))-sr.top+mr.top,Math.max(...R.map(q=>q[2])),Math.max(...R.map(q=>q[3]))-sr.top+mr.top]:null};   /* 還在滑動的動畫裡也量得準：先換成沒有位移時的位置 */
    const shp=q=>[...q.children].filter(e=>!(e.classList.contains("bt-hit")||e.classList.contains("bt-ld")||e.classList.contains("bt-selr")||e.classList.contains("bt-mn")));
    const all=bx([...g.children].filter(e=>!(e.classList.contains("bt-hit")||e.classList.contains("bt-glow")))),dot=bx([...shp(g).filter(e=>!e.classList.contains("bt-glow")),...g.querySelectorAll(".bt-selr")]),b=all&&all[3]-all[1]<=top-tb?all:dot;if(!b)return;
    off=b[1]<tb+2||b[3]>top-8?Math.max(0,Math.round((b[1]+b[3])/2-(tb+top)/2)):0;sv.style.transform=off?`translateY(${-off}px)`:"";if(!off)return;
    const hid=q=>q&&(q[1]-off<mr.top||q[1]-off<top&&q[3]-off>top||UI.some(u=>q[0]<u[2]&&q[2]>u[0]&&q[1]-off<u[3]&&q[3]-off>u[1]));
    for(const z of sv.querySelectorAll("g.bt-mk")){if(z!==g&&hid(bx(shp(z))))z.classList.add("ov");else for(const t of z.querySelectorAll(".bt-mn,.bt-ld"))if(hid(bx([t])))z.querySelectorAll(".bt-mn,.bt-ld").forEach(e=>e.classList.add("ov"))}
    for(const t of sv.querySelectorAll("text.bt-ml"))if(hid(bx([t])))t.classList.add("ov")};
  const fit=()=>{if(!W.isConnected){if(BTL_FIT===fit)BTL_FIT=null;return}const r=W.getBoundingClientRect(),vh=(window.visualViewport&&visualViewport.height)||innerHeight;W.style.height=Math.max(200,Math.round(vh-r.top-(wide()?12:0)))+"px";   /* 11/17 測試員 D 第 12 輪：原本最少 360px，橫式手機（812×375、844×390）超出畫面、不能捲，底部的戰役點和「☰ 戰役清單」被切掉 → 照畫面剩下的高度 */
    const mr=M.getBoundingClientRect();if(mr.width<60||mr.height<60){if(fitN++<40)setTimeout(fit,80);return}fitN=0;   /* 11/17 測試員 B 第 10 輪 N10-1：第一次進來容器還沒撐開（量到約 10px），先不排、晚一點再量 */
    bar();const A=mr.width/Math.max(1,mr.height);if(Math.abs(A-lastA)<.01&&Math.abs(mr.width-lastW)<2&&M.firstChild)return;lastA=A;lastW=mr.width;off=0;
    const tb=Math.max(0,...[W.querySelector(".bt2-bar"),W.querySelector("#bt2V")].filter(Boolean).map(e=>{const q=e.getBoundingClientRect();return q.height?q.bottom-mr.top:0}))+6;   /* 頁名條、卷分頁蓋住地圖上緣多高（英文換行時會變高） */
    const idx=multi&&vol>0?cards.map((c,j)=>j).filter(j=>vOf(j)===vol):null;
    M.innerHTML=battleMapHTML(k,idx?idx.map(j=>cards[j]):cards,S,RJ,LJ,{A,bare:1,px:mr.width,land:wide()||innerWidth>innerHeight,top:tb,bot:(e=>{if(!e)return 0;const q=e.getBoundingClientRect();return q.height&&getComputedStyle(e).display!=="none"?Math.max(0,mr.bottom-q.top)+6:0})(W.querySelector("#bt2L")),k:mr.width<600?1.3:1.1,idx,sk:idx&&vol>1?k+"/"+vol:k,dots:multi&&vol===0});
    M.querySelectorAll("[data-mk]").forEach(g=>g.addEventListener("click",e=>{e.stopPropagation();vibrate(5);show(+g.dataset.mk)}));mark();pan();btFixSoon(M,W)};M.btPan=pan;
  const tabs=()=>{const T=W.querySelector("#bt2V");if(!T)return;T.innerHTML=VS.map(vo=>{const f=vFirst(vo),o=battleOpen(k,f,S),a=battleVolSeals(k,vo,S),z=cards.filter(c=>(c.vol||1)===vo).length;
      return`<button class="bt2-vb${vo===vol?" on":""}${o?"":" lock"}" data-vo="${vo}" role="tab" aria-selected="${vo===vol}">${o?"":"🔒"}${battleVolNm(k,vo)}<small>${a}/${z}</small></button>`}).join("")+`<button class="bt2-vb${vol===0?" on":""}" data-vo="0" role="tab" aria-selected="${vol===0}">全部</button>`;
    T.querySelectorAll("[data-vo]").forEach(b=>b.onclick=e=>{e.stopPropagation();vibrate(5);setVol(+b.dataset.vo);if(!Sh.hidden&&sel>=0&&vol>0&&vOf(sel)!==vol)close()})};
  const setVol=vo=>{if(vo===vol)return;vol=vo;lastA=0;tabs();fit()};
  const pic=(c,i)=>`style="background-image:${typeof artRealBg==="function"?artRealBg(`data/shipmap/port_${k}.webp`):`url(data/shipmap/port_${k}.webp)`};background-position:${(i*23)%100}% 40%"`;
  const card=i=>{const c=cards[i],s=S[i],o=battleOpen(k,i,S),ok=o&&ready(c,i);
    return`<div class="bt-pic bt2-pic${o?"":" lock"}" ${pic(c,i)}><span class="bt-pic-n">${esc(c.name)}</span><img src="data/battles/${esc(c.img||c.id+".webp")}" alt="" onerror="if(xqImgCdnWait(this))return;this.remove()">${s?`<span class="bt-seal">${btgIc(btgG(s))}</span>`:""}</div>
      <div class="bt2-tx">${multi?`<small class="bt2-vl">${battleVolNm(k,vOf(i))}</small>`:""}<b>${i+1}・${esc(c.name)}${c.flag?'<em class="bt-flag">⭐ 旗艦戰役</em>':""}</b><small>${esc(c.year)}${c.sides?"・"+esc(c.sides):""}${c.prov?`・<em class="bt-prov">${provOf(c)&&provOf(c).kind?"【"+esc(provOf(c).label)+"】":esc(c.prov)}</em>`:""}</small>
      ${c.at?`<small>📍 ${c.approx?"約在":""}${esc(c.at)}</small>`:""}<span class="bt-line">${esc(c.line)}</span>${btHistHtml(c)}<span class="bt-tag">🗡 <span>計謀：</span><span>${esc(c.trick)}</span>　📘 <span>道理：</span><span>${esc(c.lesson)}</span></span>
      <span class="muted bt-q">${o?`${s?btgQ(s,1):""}${modeTxt(c,i)}`:`🔒 ${esc(battleLockTxt(k,i))}${/才會開$/.test(battleLockTxt(k,i))?"":"才開"}`}</span>${o?btgOrdersHTML(btgOrdersOf(c,k,i,B?btg2CfgOf(B,c):null),battleMode(c),btgDoneOf(k,c.id)):""}
      ${s&&c.flag?`<details class="bt2-hist"><summary>📜 歷史上其實是這樣</summary><p>${esc(c.flag.hist)}</p>${c.flag.src?`<p class="muted">出處：${esc(c.flag.src)}</p>`:""}</details>`:""}</div>
      <div class="bt2-nav"><button class="btn ghost" data-go="${i-1}"${i<1?" disabled":""}>${btgEn()?"‹ Prev":"‹ 上一場"}</button><button class="btn" id="bt2Go"${ok?"":" disabled"}>${!o?(btgEn()?"🔒 Locked":"🔒 還沒開"):!ok?"題目準備中":c.flag?(s?"⭐ 再打一次":btgEn()?"⭐ Strategists":"⭐ 聽軍師獻策"):s?"⚔ 再打一次":"⚔ 開戰"}</button><button class="btn ghost" data-go="${i+1}"${i>=N-1?" disabled":""}>${btgEn()?"Next ›":"下一場 ›"}</button></div>`};
  const open=full=>{Sh.hidden=false;Sh.classList.toggle("full",!!full);Sh.style.transform="";W.classList.add("sh");Bd.scrollTop=0;requestAnimationFrame(()=>{if(wide())fit();pan()})};
  const close=()=>{if(wide())return list();Sh.hidden=true;W.classList.remove("sh");sel=-1;mark();pan();try{sessionStorage.removeItem("btAt")}catch(e){}};
  function show(i,keep){if(!cards[i])return;const wasFull=keep&&!Sh.hidden&&Sh.classList.contains("full");if(multi&&vOf(i)!==vol){vol=vOf(i);lastA=0;tabs();fit()}sel=i;battleAtSet(k,i);Bd.innerHTML=card(i);mark();open(wasFull);
    Bd.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{vibrate(5);show(+b.dataset.go,1)});
    const go=Bd.querySelector("#bt2Go");if(go)go.onclick=()=>{vibrate(5);battleAtSet(k,i);location.hash=battleHref(k,i,cards[i])}}
  /* 12/16 開發者：「一手千秋的玩法莫名其妙」，選單選「先藏入口，改成象棋玩法」：三國清單的試玩入口先藏起來（display:none），#/battle/yishou 網址照舊能開；改版成象棋玩法前不露出。12/20 W505：#800 已改成真的下象棋（長坂撐步、赤壁三步殺、定軍山限步取將），開發者選單選「我自己驗完就開入口」，入口打開 */
  function list(){sel=-1;mark();Bd.innerHTML=`<div class="bt2-lh"><b>⚔ ${esc(eraLabel(k))}・${N} 場戰役</b><span class="muted">已攻下 ${n}／${N}</span></div>`+(k==="sanguo"&&typeof YishouGo==="function"?`<a class="bt2-li bt2-ys" href="#/battle/yishou/0" style="text-decoration:none;font-weight:800">${btgEn()?"🎲 Trial: One Move, A Thousand Autumns (Changban → Red Cliffs → Mount Dingjun)":"🎲 試玩：一手千秋（長坂 → 赤壁 → 定軍山）"}</a>`:"")+cards.map((c,i)=>{const s=S[i],o=battleOpen(k,i,S),vo=vOf(i);
      return`${multi&&vFirst(vo)===i?`<div class="bt2-lv">${battleVolNm(k,vo)}・${battleVolSeals(k,vo,S)}／${cards.filter(z=>(z.vol||1)===vo).length}${o?"":"　🔒 "+esc(battleLockTxt(k,i))}</div>`:""}<button class="bt2-li${s?" done":""}${o?"":" lock"}" data-li="${i}"><span class="bt2-lp" style="background-image:url(data/battles/${esc(c.img||c.id+".webp")}),${typeof artRealBg==="function"?artRealBg(`data/shipmap/port_${k}.webp`):`url(data/shipmap/port_${k}.webp)`}"></span><span class="tx"><b>${i+1}・${esc(c.name)}${c.flag?" ⭐":""}</b><small>${esc(c.year)}・${s?`<span class="btg-q">${btgIc(btgG(s))} ${esc(btgName(btgG(s)))}</span>`:o?"⚔ 可以打":"🔒 還沒開"}</small></span></button>`}).join("");
    Bd.querySelectorAll("[data-li]").forEach(b=>b.onclick=()=>{vibrate(5);show(+b.dataset.li)});open(!wide()&&N>6);lhFit()}
  /* 清單標題不折行、不出界：放不下就縮字（最小 12px）；換成英文、圖示載好、轉向以後寬度會變，跟著再量 */
  function lhFit(){const H=Bd.querySelector(".bt2-lh"),b=H&&H.querySelector("b");if(!b)return;const f=()=>{b.style.fontSize="";for(let z=15;z>=12&&H.clientWidth&&b.offsetWidth>H.clientWidth;z--)b.style.fontSize=z+"px"};f();if(typeof ResizeObserver==="function"){const o=new ResizeObserver(()=>{if(b.isConnected)f();else o.disconnect()});o.observe(b);o.observe(H)}}
  const info=()=>modal(`<div class="em">⚔</div><h2>${esc(eraLabel(k))}古戰場</h2><div class="bt2-lg">${RE&&RE.year?`<p>🗺 地圖是${esc(eraLabel(k))}・${esc(RE.year)}的疆域</p>`:""}
    <p><span class="bt-k s">⚑</span> ${btgLegend()}</p><p><span class="bt-k n">✦</span> 下一場，可以打</p><p><span class="bt-k l">●</span> 還沒開</p><p>⭐ 旗艦戰役：先聽軍師獻策</p><p>（約）地點只能標大概</p></div>
    ${typeof i18nLang==="function"&&i18nLang()==="en"?`<p class="muted" style="text-align:left;line-height:1.75;font-size:13px">Tap a battle on the map to see its story. Fight them in order of year: taking one battle extends the route to the next. Solve the endgame puzzle (viewing the answer does not count), hold out for the required moves in Defend the City, or win the Handicap game, and the battle is taken and a small flag goes up. Endgame puzzles are the same at every difficulty; 🎚 difficulty only changes how many hints you get each day. In Defend the City and Handicap games the computer plays at 🎚 ${esc(typeof i18nText==="function"&&i18nText(diffOf().n)||diffOf().n)}, one level easier at Listen to stories difficulty. ${multi&&!BTL_Y_ON?`They are split into ${VS.length} scrolls of 5 battles each; take 3 in one scroll to open the next. Complete Scroll 1: the title "${esc(typeof i18nText==="function"&&i18nText(shipShort(k))||shipShort(k))} · General of a Hundred Battles" plus a treasure; each later scroll completed: XP +30 plus a treasure; take them all: the title "${esc(typeof i18nText==="function"&&i18nText(shipShort(k))||shipShort(k))} · Legendary General".`:multi?`They are split by year into ${VS.length} scrolls of 5 battles each (Scroll 1 earliest, Scroll 5 latest); take 3 in one scroll to open the next. Each scroll completed: XP +30 plus a treasure; the first time you complete any scroll: the title "${esc(typeof i18nText==="function"&&i18nText(shipShort(k))||shipShort(k))} · General of a Hundred Battles"; take all 25 battles of a dynasty: the title "${esc(typeof i18nText==="function"&&i18nText(shipShort(k))||shipShort(k))} · Legendary General".`:tt?"":"Take all "+N+" battles: the title \""+esc(typeof i18nText==="function"&&i18nText(shipShort(k))||shipShort(k))+" · General of a Hundred Battles\" plus a treasure."}<br>The position on the board is a puzzle built on the idea of that battle, not the actual course of the war. Battles marked [Disputed / Legend] are where the historical records are uncertain (the same wording as the "📜 Historical research" page).</p>`:`<p class="muted" style="text-align:left;line-height:1.75;font-size:13px">點地圖上的戰役，就會看到那一場的故事。照年份一場一場打：打下一場，路線就延伸到下一場。殘局題解開（看答案不算）、守城撐過步數、讓子對弈贏棋，就算攻下、插一面小旗。殘局題每個難度都是同一題，🎚 難度只改每天送幾次提示；守城、讓子的電腦強度照🎚 ${esc(diffOf().n)}，聽書難度少讓一檔。${multi&&!BTL_Y_ON?`分成 ${VS.length} 卷，每卷 5 場；前一卷打下 3 場，下一卷就開。卷一集滿：稱號「${esc(shipShort(k))}・百戰之將」＋一件珍品；卷二起每卷集滿：修為 +30＋一件珍品；全部打下：稱號「${esc(shipShort(k))}・千古名將」。`:multi?`照年份分成 ${VS.length} 卷，每卷 5 場（卷一最早、卷五最晚）；前一卷打下 3 場，下一卷就開。每卷集滿：修為 +30＋一件珍品；第一次集滿任何一卷：稱號「${esc(shipShort(k))}・百戰之將」；一朝 25 場全部打下：稱號「${esc(shipShort(k))}・千古名將」。`:tt?"":"集滿 "+N+" 場：稱號「"+esc(shipShort(k))+"・百戰之將」＋一件珍品。"}<br>棋盤上的局面是借那場仗的道理出題，不是當年的戰況；標【有爭議／傳說】的，是史書記載不完全確定的地方（跟「📜 文史考據」頁同一套說法）。</p>`}${btgHelp()}`,[["好",null]]);
  W.querySelector("#bt2I").onclick=()=>{vibrate(5);info()};W.querySelector("#bt2L").onclick=()=>{vibrate(5);list()};M.addEventListener("click",()=>{if(!Sh.hidden)close()});
  {const H=W.querySelector("#bt2H");let y0=null,dy=0;H.addEventListener("pointerdown",e=>{if(wide())return;y0=e.clientY;dy=0;Sh.style.transition="none";try{H.setPointerCapture(e.pointerId)}catch(x){}});
    H.addEventListener("click",e=>{if(e.detail===0)open(!Sh.classList.contains("full"))});   /* 11/12 無障礙：鍵盤 Enter／空白鍵（11b-a11y 轉成 click，detail＝0）也能拉開或收起 */
    H.addEventListener("pointermove",e=>{if(y0==null)return;dy=e.clientY-y0;Sh.style.transform=dy>0?`translateY(${dy}px)`:""});
    const up=()=>{if(y0==null)return;y0=null;Sh.style.transition="";Sh.style.transform="";const full=Sh.classList.contains("full");
      if(Math.abs(dy)<6)open(!full);else if(dy<-40)open(true);else if(dy>60){if(full)open(false);else close()}};
    H.addEventListener("pointerup",up);H.addEventListener("pointercancel",up)}
  tabs();BTL_FIT=fit;if(!battleField2.rs){battleField2.rs=1;addEventListener("resize",()=>{if(BTL_FIT)BTL_FIT()})}
  try{const FO=document.fonts;if(FO&&FO.status!=="loaded"&&FO.ready)FO.ready.then(()=>{if(W.isConnected){lastA=0;fit()}})}catch(e){}   /* 11/17 測試員 D 第 15 輪：字型還沒載完時量到的頁名條高度不一樣，載完再排一次（排版本身沒有亂數，同樣的尺寸排出來一樣） */
  requestAnimationFrame(()=>{if(wide())W.classList.add("sh");fit();const a=battleAtGet(k);if(a>=0&&cards[a])show(a);else if(wide()){let j=cards.findIndex((c,i)=>!S[i]&&battleOpen(k,i,S));show(j<0?0:j)}});
  setTimeout(fit,350);
  return{}}
/* ---------- 守城、讓子的入口 #/battle/<朝代>/<第幾張> ---------- */
function BattleGo(v,k,i){i=+i|0;if(k==="yishou"&&typeof YishouGo==="function")return YishouGo(v,i);   /* 一手千秋・三戰試玩（07g3-yishou.js） */setTop("⚔ 古戰場","^#/battle");setTabs(false);v.className="view";
  const bad=m=>{v.className="view";v.innerHTML=`<div class="pad"><div class="card muted">${esc(m)}<br><a href="#/battle">回古戰場</a></div></div>`};
  if(eraLocked(k)){bad(eraLockMsg(k));return{}}
  v.innerHTML='<div class="pad muted">載入中…</div>';
  battleData().then(({B})=>{if(!v.isConnected)return;const cards=(B.eras||{})[k]||[],c=cards[i];if(!c)return bad("找不到這一場戰役（資料可能更新了）。");battleAtSet(k,i);
    if(!battleOpen(k,i))return bad(`照年代一場一場打：${battleLockTxt(k,i)}。`);
    if(c.flag&&!BATTLE_PLAN_OK[k+":"+i])return battleCouncil(v,k,i,c,B);
    const m=battleMode(c);if(m==="hold")return battleHold(v,k,i,c,B);if(m==="odds")return battleOdds(v,k,i,c,B);if(m==="adv"||m==="rear")return battleBtg2(v,k,i,c,B,m);battlePicks(k).then(()=>navReplace("#/canju/b/"+k+"/"+i))}).catch(e=>bad(e&&e.message||"戰役資料載入失敗"));
  return{}}
/* ---------- 方案 C：軍師獻策（旗艦戰役；資料 card.flag，從 story/軍師獻策_12場.md 來）----------
   開場一句＋這場的開局棋盤＋三位軍師各獻一策（對話選擇，跟星槎終章的 talk 步驟同一種樣子）。選錯：軍師解釋這策在當時為什麼不行，再選一次（不扣分、不用另做局面）；
   選對（史實那一策）：照這場原本的玩法開打（殘局題、守城、讓子）。打下來以後跳「歷史上其實是這樣」小卡（battleMark；讓子對弈寫在結果視窗裡）。 */
function battleStartPos(B,k,i,c){try{const C=window.XQCore,m=battleMode(c);
  if(m==="hold"){const H=battleHoldCfg(B,c);return H?{b:C.parseFen(H.fen),flip:false}:null}
  if(m==="adv"||m==="rear"){const X=btg2CfgOf(B,c);return X?{b:C.parseFen(X.fen),flip:false}:null}
  if(m==="odds"){const O=battleOddsCfg(B,c);if(!O)return null;const b=C.parseFen(C.START);for(const q of O.rm)b[C.parseSq(q)]=null;return{b,flip:false}}
  return battleCouncilPos(k,i)}catch(e){return null}}
function battleCouncil(v,k,i,c,B){battleMig();const F=c.flag,old=((store.get("battlePlan",{})||{})[k]||{})[battleKey(k,c.id)];setTop("⭐ 軍師獻策","^#/battle");setTabs(false);v.className="view";
  battlePicks(k).catch(()=>{}).then(()=>{if(!v.isConnected)return;let pv=null;try{pv=battleStartPos(B,k,i,c)}catch(e){}if(!pv&&battleMode(c)==="puzzle")pv=battleCouncilPos(k,i);
    v.innerHTML=`<div class="pad bt-cn"><div class="lvh"><b>⭐ ${esc(c.name)}・軍師獻策</b><span>${esc(c.year||"")}</span></div><div class="card lvsay">${esc(F.open)}</div>
      ${pv?'<div class="boardbox" id="btCB" style="max-width:280px;margin:0 auto 4px"></div><p class="muted" style="text-align:center;font-size:12px;margin:0 0 8px">選對計策，就從這個局面開打</p>':""}
      <p style="margin:6px 2px"><b>三位軍師各獻一策，你採用哪一策？</b></p><div class="lvch">${F.opts.map((o,j)=>`<button class="btn ghost bt-cn-o" data-o="${j}"><b>${esc(o.who)}</b>「${esc(String(o.say).replace(/^「|」$/g,""))}」</button>`).join("")}</div>
      <div id="btRp"></div>${old&&battleEdgeTxt(c,B)?`<p class="muted" style="text-align:center;font-size:13px;margin:8px 0 0">${battleEdgeTxt(c,B)}</p>`:""}${old?'<button class="btn ghost" id="btSkip" style="width:100%;margin-top:8px">⚔ 直接開打（之前選對過了）</button>':""}</div>`;
    let bd=null;if(pv){try{bd=Board(()=>{});v.querySelector("#btCB").append(bd.svg);bd.draw(pv.b,{flip:pv.flip})}catch(e){}}
    const mk=k+":"+c.id;let miss=BATTLE_PLAN_MS[mk]|0;const rp=v.querySelector("#btRp");
    v.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const o=F.opts[+b.dataset.o];
      if(!o.ok){miss++;BATTLE_PLAN_MS[mk]=miss;b.disabled=true;vibrate([20,40,20]);rp.innerHTML=`<div class="card lvsay lvno">💭 ${esc(o.re)}<br><span class="muted">這一策在當時行不通，再選一次。</span></div>`;return}
      vibrate(15);v.querySelectorAll("[data-o]").forEach(z=>z.disabled=true);b.classList.remove("ghost");
      const A=store.get("battlePlan",{})||{},E=A[k]||(A[k]={}),q=battleKey(k,c.id);E[q]=E[q]?{...E[q],last:Date.now()}:{at:Date.now(),miss,v:2};store.set("battlePlan",A);delete BATTLE_PLAN_MS[mk];
      const eg=battleEdgeTxt(c,B);if(bd&&battleMode(c)==="odds")try{const p2=battleStartPos(B,k,i,c);if(p2)bd.draw(p2.b,{flip:p2.flip})}catch(e){}
      rp.innerHTML=`<div class="card lvsay">✅ ${esc(o.re)}${eg?`<br><b>${eg}</b>`:""}</div><button class="btn" id="btFight" style="width:100%">⚔ 照這一策開打</button>`;rp.querySelector("#btFight").onclick=()=>battleFight(k,i,c);rp.scrollIntoView({behavior:"smooth",block:"nearest"})});
    {const sk=v.querySelector("#btSkip");if(sk)sk.onclick=()=>battleFight(k,i,c)}})}
/* 殘局題的開局（題目資料在 battleData 的 D 裡） */
function battleCouncilPos(k,i){try{const id=(BATTLE_PK[battlePkKey(k)]||[])[i],P=id&&BATTLE_D&&BATTLE_D.byId[id];return P&&P.fen?{b:window.XQCore.parseFen(P.fen),flip:P.side==="b"}:null}catch(e){return null}}
function battleFight(k,i,c){BATTLE_PLAN_OK[k+":"+i]=1;if(battleMode(c)==="puzzle")battlePicks(k).then(()=>{location.hash="#/canju/b/"+k+"/"+i});else route()}
/* 打下旗艦戰役：歷史小卡 */
function battleHistHTML(c){const F=c&&c.flag;if(!F)return"";return`<div class="em">📜</div><h2>歷史上其實是這樣</h2><p style="line-height:1.85;text-align:left">${esc(F.hist)}</p>${F.src?`<p class="muted" style="font-size:12px;text-align:left">出處：${esc(F.src)}</p>`:""}`}
/* 守城：星槎小關的 relay 自由段（敵軍先動；走滿 N 步、不被將死、仕相不能丟） */
/* W135 ①（外部審核：襄陽、虎牢、壽州、揚州寫城破或出降，結算卻統一顯示「城守住了！」）：史實上城最後沒守住的守城戰，結算照實說。
   資料可以在卡上寫 fell:1（data/canju/battles*.json 走發布）；資料還沒補之前先認這四場的 id */
const BT_FELL=new Set(["weijin_21","nanbei_11","wudai_25","yuan_17"]);
const battleFell=c=>!!(c&&(c.fell||BT_FELL.has(c.id)));
function battleHoldOutro(c,wall){return wall&&battleFell(c)?`${c.name}・這一局你撐住了！史實上這座城最後還是沒守住。${c.lesson}。`:`${c.name}・${wall?"城守住了":"撐住了"}！${c.lesson}。`}
function battleHold(v,k,i,c,B){const H=battleHoldCfg(B,c),cards=B.eras[k];if(!H){v.innerHTML='<div class="pad"><div class="card muted">這一場的守城局面還在準備。</div></div>';return}
  const kt=battleKeepTxt(H.keep),dn=diffNow(),wall=!(c.play&&c.play.nm);let res=null;
  const G={name:c.name,intro:`${c.trick}：${c.line}`,skill:`${c.lesson}——${wall?"守城":c.play.nm}：先護住帥，仕、相連在一起，不讓敵軍找到破口`,pass:`敵軍先動。撐過 ${H.n} 步：不被將死，${kt}一顆都不能丟`,star3:"一次就撐過、不用提示",rules:{maxMistakes3:0,maxMistakes2:1},
    steps:[{t:"relay",say:H.say||"",start:{fen:H.fen,turn:H.turn||"b"},human:"r",segs:[{who:"you",name:"你",n:H.n,keep:H.keep||[],opp:{ai:H.ai},hint:`${(c.play&&c.play.say)||"守住城牆"}：撐過 ${H.n} 步，${kt}不能丟（被將死也不行）。`,fail:(wall?"城牆破了。":"陣腳亂了。")+"先護住帥，再把仕、相連在一起，再守一次。"}]}],
    outro:battleHoldOutro(c,wall)};
  jLevel(v,{id:"bt:"+k+":"+battleKey(k,c.id)+":"+dn,name:c.name},{G,rk:"jRunB",icon:"⚔",back:"#/battle",title:`${eraLabel(k)}・${c.name}・${battleHoldNm(c)}`,
    done:(stars,R)=>{const ords=battleOrders("hold",{n:H.n}),st={hint:!!(R&&R.hint),loss:btgHoldLoss(H.fen,R&&R.si&&R.si.t==="relay"?R.si.f:null,H.keep)};   /* 第 1 期勝負分級：relay 自由段每次輪到你走都把盤面記在 R.si.f（07-legend.js 不用改），撐滿時是最後的盤面 */
      res=battleMark(k,i,"hold:"+c.play.pos,{hint:st.hint,g:battleGrade("hold",st),od:battleOrdersDone("hold",ords,st),ords});if(res&&res.gNow)btgInject(v,"h2 + div",btgResultHTML(res,"hold"),1,1);   /* done 在結果頁畫出來之前叫，等畫完再插 */return stars},
    line:()=>res?(btgEn()?`⚔ ${btgName(res.gNow||btgG(res))} · Taken ${res.n}/${res.all}`:`⚔ ${btgName(res.gNow||btgG(res))}・已攻下 ${res.n}／${res.all}`)+(res.full?"・🏅 "+battleTitleOf(k):""):"",
    get next(){const j=battleNextIdx(k,i);return j>=0?[`下一場：${cards[j].name} ›`,()=>{location.hash=battleHref(k,j,cards[j])}]:["回古戰場",()=>goUp("#/battle")]}});
  btgInject(v,"#lvGo",btgOrdersHTML(battleOrders("hold",{n:H.n}),"hold",btgDoneOf(k,c.id)))}   /* 第 1 期：說明頁「開始」上面列軍令（接著下到一半直接進棋盤就沒有這一頁，不插） */
/* 讓子對弈：說明頁 → 開一盤整盤對弈（你執紅、先拿掉幾顆子）。電腦的等級已經照航行難度排好，jStart 會再加減 diffDx，這裡先扣回去 */
function battleOdds(v,k,i,c,B){const O=battleOddsCfg(B,c);if(!O){v.innerHTML='<div class="pad"><div class="card muted">這一場的讓子設定還在準備。</div></div>';return}
  setTop("⚔ "+c.name,"^#/battle");const nm=(typeof FINE_NM!=="undefined"&&FINE_NM[O.lv-1])||"";
  v.innerHTML=`<div class="pad"><div class="card lvsay">${esc(c.trick)}：${esc(c.line)}</div>
    <div class="card" style="font-size:14px;line-height:1.85">⚖ <b>讓子對弈</b>${c.play.force?`・${esc(c.play.force)}`:""}<br>🎁 你執紅，扮演兵少的一方：先拿掉${esc(O.cut)}<br>⚔ 對手：第 ${O.lv} 級「${esc(nm)}」電腦（🎚 ${esc(diffOf().n)}）<br>🎯 贏這一盤就算攻下；和棋、輸棋都可以再下<br>📘 道理：${esc(c.lesson)}${battleEdgeTxt(c,B)?"<br>"+battleEdgeTxt(c,B):""}${btgOrdersHTML(battleOrders("odds"),"odds",btgDoneOf(k,c.id))}</div>
    <button class="btn" id="btGo" style="width:100%;margin-top:10px">開始對局</button><button class="btn ghost" id="btBk" style="width:100%;margin-top:6px">回古戰場</button></div>`;
  v.querySelector("#btGo").onclick=()=>battleOddsStart(k,i,false);v.querySelector("#btBk").onclick=()=>goUp("#/battle")}
function battleOddsStart(k,i,force){battleData().then(({B})=>{const c=((B.eras||{})[k]||[])[i],O=c&&battleOddsCfg(B,c);if(!O)return toast("找不到這一場的讓子設定");const id="bt:"+k+":"+battleKey(k,c.id),dx=typeof diffDx==="function"?Math.round(+diffDx()||0):0;
  jStart(id,{human:"r",lx:Math.max(1,Math.min(18,O.lv-dx)),journey:id,lv:{fen:"",turn:"r",remove:O.rm}},()=>{btgPendRm(id,O.rm);const rn=ROUTE_N;if(location.hash==="#/journey/play")route();else location.hash="#/journey/play";setTimeout(()=>{if(jPlayOk(rn,id))toast(`⚔ ${c.name}：讓子對弈，贏了就算攻下`)},500)},force)   /* 11/25 W120：改網址後 ROUTE_N 要等 hashchange 才加一，不能用 stillHere（會記到舊網址）；jPlayOk（05b-save.js）確認還在對局頁、是這一盤、還沒結束才說 */}).catch(e=>toast(e&&e.message||"戰役資料載入失敗"))}
/* 對局頁的「新局 → 重下這一盤」（07-legend.js jAgain 轉過來）：同樣的讓子、同樣的電腦等級 */
function battleOddsAgain(st){return battleData().then(({B})=>{const{k,i}=battleJ(st.journey),c=((B.eras||{})[k]||[])[i],O=c&&battleOddsCfg(B,c);if(!O)throw new Error("找不到這一場的讓子設定");
  return api("/play/new",{human:"r",lx:st.level,journey:st.journey,lv:{fen:"",turn:"r",remove:O.rm}}).then(s=>{store.set("jPending",{id:st.journey,game:s.id,btrm:O.rm.slice()});return s})})}
/* 第 1 期勝負分級：讓子開局拿掉哪幾格記在 jPending.btrm（結束時 battleOddsEnd 拿來算子力損失；舊版開的局沒有，就不評完勝、不算全師） */
function btgPendRm(id,rm){try{const P=store.get("jPending",null);if(P&&P.id===id&&Array.isArray(rm)){P.btrm=rm.slice();store.set("jPending",P)}}catch(e){}}
/* 07-legend.js journeyGameEnd 轉過來（journey＝bt:<朝代>:<戰役id>；舊版是第幾張，battleJ 換成 id）：贏了蓋印；結果視窗用 battleResultModal */
function battleOddsEnd(st,P){const{k,id}=battleJ(P.id),win=st.result&&st.result.w===st.human;
  const ords=battleOrders("odds"),gs={hint:!!P.hint,moves:Array.isArray(st.moves)?st.moves.filter(m=>m&&m.by===st.human).length:null,loss:st.human==="r"?btgOddsLoss(P&&P.btrm,st.board):null};   /* 第 1 期勝負分級：己方步數、子力損失 */
  BATTLE_LAST={j:P.id,o:win&&k&&id?battleMarkId(k,id,"odds:"+st.id,{hint:!!P.hint,inline:true,g:battleGrade("odds",gs),od:battleOrdersDone("odds",ords,gs),ords}):null}}
function battleResultModal(st,win,draw0,XPR){const{k,i}=battleJ(st.journey),c=battleCard(k,i)||{name:"這一場"},o=BATTLE_LAST&&BATTLE_LAST.j===st.journey?BATTLE_LAST.o:null,j=win?battleNextIdx(k,i):-1;
  const cards=BATTLE_CARDS[k]||[];
  modal(`<div class="em">${win?"⚔":draw0?"🤝":"💪"}</div><h2>${win?esc(c.name)+"・打下來了！":draw0?"和局":"這一仗沒打下來"}</h2><p class="muted">${esc(st.result.why)}・⚖ 讓子對弈</p>`+
    (win&&o?`${btgResultHTML(o,"odds")}<p style="font-size:17px;font-weight:900"><span class="bt-seal sm" style="border-color:#B5452B;color:#B5452B">${btgIc(btgG(o))}</span> 已攻下 ${o.n}／${o.all}</p>${battleFullTxt(k,o,0)}`:win?"":'<p class="muted">和棋、輸棋都不算攻下，再下一盤吧！</p>')+(win&&c.flag?`<div class="card bt-hist"><b>📜 歷史上其實是這樣</b><p>${esc(c.flag.hist)}</p></div>`:"")+XPR,
    win?(j>=0&&cards[j]?[[`下一場：${cards[j].name} ›`,()=>goUp("#/battle",()=>{location.hash=battleHref(k,j,cards[j])})],["‹ 回古戰場",()=>goUp("#/battle"),true]]:[["⚔ 回古戰場 ›",()=>goUp("#/battle")]])
      :[["再下一盤 ›",()=>battleOddsStart(k,i,true)],["‹ 回古戰場",()=>goUp("#/battle"),true]],"res")}
/* ---------- 解題頁設定（07c-canju.js CanjuPlay 的 XM；cjXMode 的 b/<朝代>/<第幾張>）---------- */
function battleXM(k,i){const back=()=>"#/battle";if(eraLocked(k))return{err:eraLockMsg(k),back};
  const pk=BATTLE_PK[battlePkKey(k)];if(!pk||!pk[i])return{err:"這一張戰役卡要從古戰場頁打開。",back};
  if(!battleOpen(k,i))return{err:"照年代一場一場打：先打下前一場。",back};battleAtSet(k,i);
  const c=battleCard(k,i)||{name:"戰役",lesson:""},cards=BATTLE_CARDS[k]||[];
  return{id:pk[i],rk:"cjRunB",back,gift:battleEdge(c)>0,top:"⚔ 古戰場",icon:"⚔",ans:"看答案這一場就不算打下來，也不能插旗，確定？",
    head:P=>`<b>⚔ ${esc(c.name)}</b>・${esc(c.year||"")}・道理：${esc(c.lesson)}・${cjLv(P.d)}　<span class="muted">${cjSrc(P)}</span><div class="shp-psay">🗡 ${esc(c.trick||"")}：${esc(c.line||"")}</div>${btgOrdersHTML(battleOrders("puzzle",{fast:btgTreeSlow(P&&P.tree)}),"puzzle",btgDoneOf(k,c.id))}`,
    wrong:(u,st,P)=>btspWrong(P,u,st),   /* W213 特製局：走錯先說為什麼（救傌＝硬碰最強的地方） */
    mark:o=>battleMark(k,i,pk[i],o),   /* 第 1 期勝負分級：07c-canju.js 多交走錯幾次、提示層數等，battleMark 換成勝級、副令（btgPuzzleMarkO） */done:(o,ans)=>battleDoneHTML(k,i,o,ans)+(btspOf(c)&&btspOf(c).id===pk[i]&&!ans&&o?`<p class="bt-sp">📜 ${esc(btspOf(c).end)}</p>`:"")+(typeof chdEggDone==="function"?chdEggDone(k,i,pk[i],o,ans):""),   /* 意見回饋 774 本命定乾坤（07q-chardiff.js）：本命子絕殺解鎖歷史彩蛋卡 */
    next:()=>{const j=battleNextIdx(k,i);return j>=0&&cards[j]?battleHref(k,j,cards[j]):null},nextL:()=>battleNextIdx(k,i)>=0?"下一場":"回古戰場"}}
function battleCard(k,i){try{return BATTLE_CARDS[k][i]}catch(e){return null}}
let BATTLE_CARDS={};
/* 打下來：蓋戰役印（照戰役 id 記）；第一次 +15 修為；一卷 5 場集滿 → 修為＋那一朝一件珍品（珍品是非同步抽的，抽到再跳一張卡），第一次集滿再加稱號 */
function battleMark(k,i,id,o){const c=(BATTLE_CARDS[k]||[])[i];if(!c)return{first:false,h:0,n:0,all:0};
  if(o&&o.g==null&&typeof o.mist==="number"&&typeof btgPuzzleMarkO==="function")o=btgPuzzleMarkO(o,id);   /* 第 1 期勝負分級：殘局題（07c-canju.js 交進來走錯幾次、提示層數…）換成勝級、副令；守城自己算好 g 才叫 */
  return battleMarkId(k,c.id,id,o)}
/* 照戰役 id 蓋印（讓子對弈從對局頁回來時，戰役資料可能還沒載入，所以不靠位置）。07u-women.js 包這個函式做「古戰場的迴響」 */
function battleMarkId(k,cid,id,o){const sl0=typeof sealSideOn==="function"?sealSideOn(k,"battle"):true,sealNw=()=>!sl0&&typeof sealSideOn==="function"&&sealSideOn(k,"battle"),A=battleSealsId(),E=A[k]||(A[k]={}),old=E[cid],h=o&&o.hint?1:0,first=!old;
  if(first)E[cid]=BTL_Y_ON?{at:Date.now(),h,id,c:cid}:{at:Date.now(),h,id};else if(old.h&&!h)E[cid]={...old,h:0,up:Date.now()};
  /* 第 1 期勝負分級：g 取最大、od 取聯集（只升不降）；呼叫端沒給 g（舊的呼叫）照舊印換法：用過提示＝慘勝、沒用＝小勝 */
  const gNow=o&&(o.g===1||o.g===2||o.g===3)?o.g:(h?1:2),odNow=[...new Set((o&&Array.isArray(o.od)?o.od:[]).filter(x=>typeof x==="string"&&x&&x!=="main"))],gOld=first?0:(old.g===1||old.g===2||old.g===3)?old.g:(old.h?1:2),odOld=first?[]:(Array.isArray(old.od)?old.od:[]);
  {const e=E[cid],gB=Math.max(gOld,gNow),odB=[...new Set([...odOld,...odNow])];if(e.g!==gB||!Array.isArray(e.od)||odB.length!==e.od.length)E[cid]={...e,g:gB,od:odB}}
  battleSealSave(A);
  if(first&&typeof addXP==="function")addXP(15,"古戰場","bt:"+(BTL_Y_ON?cid:k+":"+battleNumKey(k,cid)),{chipDelay:1600});
  const odNew=odNow.filter(x=>!odOld.includes(x)),g3New=gNow===3&&gOld<3;   /* 修為紀錄鍵（xpKeys）擋重複領：同一條副令、同一場完勝都只給一次 */
  if(typeof addXP==="function"){for(const t of odNew)addXP(5,"古戰場・副令","bt:od:"+cid+":"+t,{chipDelay:2000});if(g3New)addXP(10,"古戰場・完勝","bt:g3:"+cid,{chipDelay:2400})}
  const GX={g:E[cid].g,gNow,od:E[cid].od,odNow,odNew,g3New,ords:o&&Array.isArray(o.ords)?o.ords:null};
  const C=BATTLE_CARDS[k]||[],ci=C.findIndex(z=>z&&z.id===cid),c=C[ci],vo=(c&&c.vol)||1,ix=C.map((z,j)=>j).filter(j=>(C[j].vol||1)===vo),N=ix.length,n=ix.filter(j=>E[C[j].id]).length;
  let full=false,paid=false,title=false,grand=false,fullP=null;
  if(!BTL_Y_ON){
    /* 總開關關著：跟 11/8 前線上版一樣（卷一集滿＝百戰之將＋珍品＋修為 30；卷二起＝battleVol＋修為 30＋珍品；全部打下＝千古名將），只是照 id 數印 */
    const T=store.get("battleTitle",{})||{};
    if(c&&N&&n>=N){if(vo<2){if(!T[k]){T[k]=Date.now();store.set("battleTitle",T);full=true;title=true;addXP(30,"百戰之將","bt:title:"+k,{chipDelay:3200})}}
      else{const V=store.get("battleVol",{})||{},Vk=V[k]||(V[k]={});if(!Vk[vo]){Vk[vo]=Date.now();store.set("battleVol",V);full=true;addXP(30,"古戰場・卷"+(BTL_VN[vo]||vo),"bt:vol:"+k+":"+vo,{chipDelay:3200})}}
      if(full){paid=true;fullP=Promise.resolve(typeof cjRelic==="function"?cjRelic(k,{quiet:1}):null).catch(()=>null)}}
    if(C.length>5&&C.every(z=>E[z.id])){const Gd=store.get("battleGrand",{})||{};if(!Gd[k]){Gd[k]=Date.now();store.set("battleGrand",Gd);grand=true;if(!fullP)fullP=Promise.resolve(null)}}
    const ttl=vo<2?shipShort(k)+"・百戰之將":`${eraLabel(k)}・卷${BTL_VN[vo]||vo}`,big=grand?shipShort(k)+"・千古名將":ttl;
    const showFull=()=>{if(fullP)fullP.then(rel=>{const m=()=>modal(`<div class="em">${grand?"🏆":"🏅"}</div><h2>${esc(big)}</h2>${sealNw()&&typeof sealLitHTML==="function"?sealLitHTML(k,"battle"):""}<p>${esc(eraLabel(k))}${vo<2?(C.length>5?"・卷一":""):"・卷"+(BTL_VN[vo]||vo)}五場戰役都打下來了${vo<2?"":"：修為 +30"}。${grand?`全部 ${C.length} 場都打下來，得到稱號「${esc(shipShort(k)+"・千古名將")}」。`:""}</p>${rel?battleRelicHTML(rel):full?(vo<2?'<p class="muted">珍品都收齊了，這次只有稱號。</p>':'<p class="muted">珍品都收齊了，這次沒有珍品。</p>'):""}`,[["好",null]]);
      if(rel&&!rel.named&&typeof relicFx==="function")relicFx(rel.era,rel.it,{from:ttl+"的獎勵"}).then(m);else m()})};
    if(c&&c.flag&&!(o&&o.inline))stillHere(1800,()=>modal(battleHistHTML(c),[["好",showFull]]));else if(fullP)stillHere(2600,showFull);   /* 11/25 W120：歷史卡、稱號卡延後才跳，到時換了頁就不跳（稱號、修為、珍品上面已經寫進存檔） */
    return{first,h:E[cid].h,n,all:N,full,paid,title,vo,grand,total:C.length,sealNew:sealNw(),...GX}}
  /* 一卷 5 場都上線、都打下：每卷只結算一次（battleVolY）；舊版領過的次數先抵（battleVolLegacy） */
  if(c&&N>=5&&n>=N){const V=store.get("battleVolY",{})||{},Vk=V[k]||(V[k]={});if(!Vk[vo]){Vk[vo]=Date.now();store.set("battleVolY",V);full=true;
      const LG=battleLegacy(),lg=LG[k];if(lg&&(lg.n|0)>(lg.used|0)){lg.used=(lg.used|0)+1;store.set("battleVolLegacy",LG)}
      else{paid=true;if(typeof addXP==="function")addXP(30,"古戰場・卷"+(BTL_VN[vo]||vo),"bt:volY:"+k+":"+vo,{chipDelay:3200});fullP=Promise.resolve(typeof cjRelic==="function"?cjRelic(k,{quiet:1}):null).catch(()=>null)}
      const T=store.get("battleTitle",{})||{};if(!T[k]){T[k]=Date.now();store.set("battleTitle",T);title=true}
      if(!fullP)fullP=Promise.resolve(null)}}
  if(C.length>=25&&C.every(z=>z.ext||E[z.id])){const Gd=store.get("battleGrand",{})||{};if(!Gd[k]){Gd[k]=Date.now();store.set("battleGrand",Gd);grand=true;if(!fullP)fullP=Promise.resolve(null)}}
  const ttl=`${eraLabel(k)}・卷${BTL_VN[vo]||vo}`,big=grand?shipShort(k)+"・千古名將":title?shipShort(k)+"・百戰之將":ttl;
  const showFull=()=>{if(fullP)fullP.then(rel=>{const m=()=>modal(`<div class="em">${grand?"🏆":"🏅"}</div><h2>${esc(big)}</h2>${sealNw()&&typeof sealLitHTML==="function"?sealLitHTML(k,"battle"):""}<p>${full?`${esc(eraLabel(k))}・卷${BTL_VN[vo]||vo}五場戰役都打下來了${paid?"：修為 +30":""}。`:""}${title?`得到稱號「${esc(shipShort(k)+"・百戰之將")}」。`:""}${grand?`全部 ${C.filter(z=>!z.ext).length} 場都打下來，得到稱號「${esc(shipShort(k)+"・千古名將")}」。`:""}</p>${full&&!paid?'<p class="muted">這一卷的修為和珍品，你在舊版分卷時已經領過了（古戰場改成照年份分卷，打過的仗都還在）。</p>':""}${rel?battleRelicHTML(rel):paid?'<p class="muted">珍品都收齊了，這次沒有珍品。</p>':""}`,[["好",null]]);
    if(rel&&!rel.named&&typeof relicFx==="function")relicFx(rel.era,rel.it,{from:ttl+"的獎勵"}).then(m);else m()})};   /* Gemini 評估 11/8：跳稱號卡前先播開箱（07i-codex.js） */
  /* 旗艦戰役（方案 C）：先跳「歷史上其實是這樣」，按「好」再跳稱號；讓子對弈的歷史小卡寫在結果視窗裡（o.inline） */
  if(c&&c.flag&&!(o&&o.inline))stillHere(1800,()=>modal(battleHistHTML(c),[["好",showFull]]));else if(fullP)stillHere(2600,showFull);   /* 11/25 W120：歷史卡、稱號卡延後才跳，到時換了頁就不跳（稱號、修為、珍品上面已經寫進存檔） */
  return{first,h:E[cid].h,n,all:N,full,paid,title,vo,grand,total:C.filter(z=>!z.ext).length,sealNew:sealNw(),...GX}}
function battleDoneHTML(k,i,o,ans){if(ans||!o)return`<p class="muted">看了答案，這一場先不算攻下；之後不看答案再解一次就算。</p>`;
  const c=battleCard(k,i)||{};return`<div class="card bt-done"><b>⚔ ${esc(c.name||"")}</b>　<span class="bt-seal sm">${btgIc(btgG(o))}</span>${btgResultHTML(o,"puzzle")||"<br>"}<span class="muted">已攻下 ${o.n}／${o.all}・${o.h?"用了提示（空心旗）；不看提示再解一次，就換成實心旗。":"自己打下來的。"}${o.first?"修為 +15。":""}</span>
    ${battleFullTxt(k,o,1)}</div>`}
/* 集滿的那一句（意見回饋 767：每卷集滿＝修為 +30＋珍品，舊版領過的先抵；第一次集滿任何一卷＝百戰之將；一朝全部打下＝千古名將）；rel＝1 要寫珍品收在哪裡 */
function battleFullTxt(k,o,rel){if(!o)return"";const vo=o.vo||1,R=rel?"，還有一件珍品（收進「我的角色 → 🏺 珍品」）":"";let t="";
  if(!BTL_Y_ON){const V=BTL_VOL_ON&&(BATTLE_CARDS[k]||[]).length>5;   /* 總開關關著：11/8 前線上版的寫法 */
    if(o.full)t+=vo<2?`<p class="bt-full">🏅 ${esc(eraLabel(k))}${V?"・卷一":""}五場戰役都打下來了！得到稱號「${esc(shipShort(k)+"・百戰之將")}」${R}。</p>`:`<p class="bt-full">🏅 ${esc(eraLabel(k))}・卷${BTL_VN[vo]||vo}五場戰役都打下來了！修為 +30${R}。</p>`}
  else if(o.full)t+=`<p class="bt-full">🏅 ${esc(eraLabel(k))}・卷${BTL_VN[vo]||vo}五場戰役都打下來了！${o.paid?"修為 +30"+R:"（這一卷的獎勵在舊版已經領過）"}${o.title?`，得到稱號「${esc(shipShort(k)+"・百戰之將")}」`:""}。</p>`;
  if(o.sealNew&&!o.sealShown&&typeof sealLitHTML==="function")t+=sealLitHTML(k,"battle");
  if(o.grand)t+=`<p class="bt-full">🏆 ${esc(eraLabel(k))}全部 ${o.total||""} 場戰役都打下來了！得到稱號「${esc(shipShort(k)+"・千古名將")}」。</p>`;return t}
/* 集滿的珍品卡（照 07c-canju.js cjRelicHTML 的樣子，標題換成古戰場） */
function battleRelicHTML(rel){if(rel.named&&typeof cjRelicHTML==="function")return cjRelicHTML(rel);const rk=(typeof RELIC_RK!=="undefined"&&RELIC_RK[rel.it.rarity])||["",""],img=typeof relicImg==="function"?relicImg(rel.era,rel.it.id):"🏺",en=typeof relicEra==="function"?esc(relicEra(rel.era)):"";
  return`<div class="cj-relic"><div class="im">${img}</div><div style="flex:1;min-width:0;text-align:left"><b>🎁 ${BTL_Y_ON?"古戰場集滿":"百戰之將"}的獎勵：${esc(rel.it.name||"")}</b><div class="muted">${en}・${esc(rk[0])}・收進「我的角色 → 🏺 珍品」</div><div class="muted" style="font-size:12.5px;margin-top:4px">${esc(rel.it.desc||"")}</div></div></div>`}
/* battleData 載入後，把卡片也記一份給 XM 用（XM 是同步的） */
let BATTLE_D=null;
/* BTL_HIDE：臨時不讓某幾場出現（戰役 id）。平常的上線開關在 story/battles_list.json 的 on（tools/battles_build.js 沒上線的不寫進 battles2.json）；存檔照 id 記，拿掉幾場位置變了也不會對錯印 */
const BTL_HIDE=[];
{const f=battleData;battleData=function(){return f().then(x=>{if(x.B&&x.B.eras&&!x.B.vf){x.B.vf=1;for(const e in x.B.eras)x.B.eras[e]=x.B.eras[e].filter(c=>c&&!BTL_HIDE.includes(c.id)&&(BTL_VOL_ON||(c.vol||1)<2))}BATTLE_CARDS=(x.B&&x.B.eras)||{};BATTLE_D=x.D||null;return x})}}
