/* ================= 🌏 每日同題（評比循環第 13 輪 F1：rubric P68.1～P68.3、P49.1「每日殘局＋無雷分享」）=================
   像 Wordle：全世界同一天拿到同一題（一盞茶殘局題庫 data/canju/canju-set.json 裡挑），解完或看答案後可以分享一段「不劇透」的成績：
     象棋千秋 每日殘局 #1 🍵一盞
     🟩🟩🟨🟩 4 步・走錯 1 次・沒看提示
     https://…/#/daily/2026-11-13
   ・同題怎麼保證：只用「臺灣日期」（UTC+8，跟手機時區無關）和題目編號算雜湊（dqHash），不用匿名碼、存檔、解過哪些題；離線也一樣。
     星期決定份量：週一二 ☕一口（短殺、難度 ≤3.5）、週三到五 🍵一盞（短殺／中殺 3.5～5.5）、週六日 🫖一壺（中殺、多步大師收官 5.5～8）。
     第 1 版：同一份量前 DQ.NOREP 天「第一順位」挑到的題今天不再出（偶爾不到一個月就重複，W208）。
     第 2 版（W208）：公開名冊檔 data/daily-roster.json 有 nr＝{from,days} 時，from 那天起前 days−1 天真的出過的題都不再出，同一題至少隔 days 天；
       題比 days 少時輪完才重複、至少留一題可出。名冊檔沒有 nr（或還沒載到）＝一律第 1 版。DQ.NR 只是 verify-daily.js --write --nr 寫進名冊檔的預設值。
   ・題庫改版（第 14 輪 X4）：挑題只看寫死在這裡的「名冊」DQ.GEN（每一批：從哪天起、三種份量各有哪些題號），不看題庫檔當下有哪些題、難度怎麼標。
     所以題庫新增題、刪題、改難度，已經出過和還沒出的每一天都不會變；新題要進每日同題＝在 GEN 後面加一批（from 設在發布後至少 7 天），
     那天以前全部不變。題目壞掉要下架＝在 DQ.DROP 加 {id, from}（from 設在未來），那天以前不變。名冊裡的題不能從題庫刪掉
     （test-daily.js 會擋）；手機上的題庫比程式舊、找不到那天的題，就請玩家連網重新整理，不會偷偷換成別題。
     產生新的一批：node xiangqi-lab/tools/daily-roster.js（列出題庫裡符合份量、還沒進名冊的題號）。
   ・方格：每一步一格。🟩 一次走對、🟨 走錯過才走對、🟦 用了提示（含免費的方向提示）、⬛ 看答案（從那一步起）；色弱模式（cbMode）改 🟧🟦⬜⬛。
     每一步的紀錄由 07c-canju.js CanjuPlay 記在解題進度 R.sx（cjSx），解完時 XM.fin 交給這裡記成績。
   ・網址：#/daily → 今天；#/daily/<日期> → 那天的題（解過就顯示成績頁）；#/daily/<日期>/play → 再解一次（不改成績）。
     過了當天也能補玩（記成「補玩」，不算連續天數）；比 DQ.EPOCH 早、或還沒到的日期不開。
   ・存檔：store "dqDaily"（localStorage m_dqDaily）＝{v:1,d:{日期:{id,n,sq,m,h,a,w,l,at,s}}}，每天只記第一次的結果；sq＝每步一個字母 g/y/h/x。
   ・分享的內容只有：App 名、第幾號、份量、方格、步數、走錯次數、有沒有看提示／答案、網址（帶日期）。沒有名字、裝置代號、匿名碼、存檔、著法。
   路由：02-shell.js 的 #/daily → DailyPage；一盞茶頁（07c-canju.js CanjuDaily）上面多一張「🌏 每日同題」卡（dqCardHTML／dqCardBind）。
   說明：art/docs/daily.md。測試：xiangqi-lab/tools/test-daily.js */
const DQ={EPOCH:"2026-11-13",KEY:"dqDaily",RK:"cjRunDQ",NOREP:28,KEEP:1200,
  /* 第 2 版挑題規則（W208）的預設值：只給 verify-daily.js --write --nr 寫進名冊檔 data/daily-roster.json 的 nr；
     執行時不看這裡，看名冊檔的 nr（DQ.RNR，dqSetNR 設定）：from 那天起前 days−1 天「真的出過」的題都跳過，同一題兩次至少隔 days 天 */
  NR:{from:"2026-12-14",days:30},ROSTER:"data/daily-roster.json",RNR:null,
  SLOT:{sip:["一口","☕"],cup:["一盞","🍵"],pot:["一壺","🫖"]},
  WANT:{sip:x=>x.t==="短殺"&&x.d<=3.5,cup:x=>(x.t==="短殺"||x.t==="中殺")&&x.d>3.5&&x.d<=5.5,pot:x=>(x.t==="中殺"||(x.t==="大師收官"&&x.n>=3))&&x.d>5.5&&x.d<=8},
  EMO:{g:"🟩",y:"🟨",h:"🟦",x:"⬛"},EMO_CB:{g:"🟧",y:"🟦",h:"⬜",x:"⬛"},
  WORD:{g:"一次走對",y:"走錯過才走對",h:"用了提示",x:"看答案"},
  /* 名冊（只往後加，已經有的一批不准改）：第 1 批＝2026-11-05 版題庫（621 題）照 WANT 分好的題號，跟第 13 輪上線時挑的題一模一樣 */
  GEN:[{from:"2026-11-13",
    sip:"jc006c8 jc133c5 lk001c4 lk019c6 lk020c5 lk021c7 lk024c4 lk035c4 lk037c8 lk048c6 lk054c7 lk055c9 lk070c4 lk072c7 lk084 lk085c7 lk091c4 lk094c5 lk103c5 lk104c4 lk105c7 lk107c6 lk119c8 lk124c5 lk129c7 lk135c7 lk137c6 lk140c5 lk141c5 lk148c5 lk151c4 lk156 lk157c9 lk165c6 lk167c9 lk168c9 lk172c7 lk179c7 lk182c5 lk183 lk203c7 lk208c5 lk219c6 lk220c7 lk222 lk230c7 lk233c6 lk242c4 lk249c4 lk251c5 lk252c5 lk258c4 mr003 mr018c5 mr022c4 mr042 mr043c4 mr073c4 mr075c4 mr085c5 mr087c5 mr088c5 mr094c5 mr105c7 mr112c8 mr119c6 mr125c5 mr151c7 sq011c4 sq019c4 sq030c6 sq044c5 sq055c8 sq062c4 sq069c6 sq071c6 sq077c8 sq091c5 sq098c4 sq104c5 sq114c9 sq116c7 sq121c6 sq123c5 sq125c9 sq127c5 sq132c4 sq134c6 sq136c9 sq140c8 sq146c6 sq149c7 sq151c5 sq163c6 sq171c6 sq179c4 sq184c4 sq188c6 sq191 sq192 sq193c7 sq201c6 sq203c6 sq206c5 sq207c8 sq209c5 sq221c7 sq233c5 sq234 sq243c4 sq251c7 sq253 sq261c5 sq291c4 sq363c5 sq369c5 xw007c6 xw078c4 ys047c6 ys049c5 ys054c4 ys067c4 ys068c4",
    cup:"jc036 jc108c8 jc130c6 jc131c4 jz010 jz039c6 lk007 lk009c7 lk010 lk011c4 lk012 lk016c7 lk017c6 lk033c5 lk039c4 lk043 lk058c5 lk059 lk065 lk087 lk093c4 lk097 lk113c4 lk116c6 lk118c6 lk120c8 lk121 lk128 lk131 lk132 lk133 lk142 lk147c4 lk150 lk152 lk160c5 lk162 lk171c5 lk173c5 lk174 lk192c7 lk200c7 lk202c4 lk204c6 lk216 lk225 lk229c5 lk236 lk241 lk243 lk253 lk256 mr001 mr002 mr008c4 mr011 mr012 mr014 mr019 mr030 mr031 mr034c4 mr039 mr041 mr057 mr068c5 mr074c4 mr078c4 mr083c5 mr100c6 mr103 sq008c6 sq010c5 sq013 sq034c6 sq035c4 sq047c5 sq052 sq053 sq056c8 sq066 sq068 sq075 sq082 sq084 sq100 sq103 sq108 sq112 sq113c5 sq122c6 sq126 sq141c4 sq145 sq150c6 sq152c5 sq161 sq162 sq165c6 sq167 sq169 sq170 sq174 sq183c6 sq186 sq187c7 sq195 sq196 sq197c4 sq224 sq236 sq260 sq265 sq270 sq272 sq273 sq276c5 sq284 sq293c5 sq307c8 sq333 sq351c4 sq361 sq405c4 sq406c4 sq423c8 sq426c5 sq429c8 sq463c6 xw056c8 xw057c8 xw208c5 ys030c6 ys061c7 ys063 ys095 ys096 ys106 ys110 ys130",
    pot:"gm1981-A4N1B1KAB2b gm1985-2R2K32B1r4b gm1985-2nCA42BAK4r gm1985-3C12BAKAr2b gm1988-4A41RB1KA3b gm1991-7P4BA33K59b gm1999-P6P7P5K399b gm2004-52Cr52B1K4b gm2005-4A4r2NKAR2b gm2006-4C42BAKAB2b gm2011-24A44KA1r1r gm2013-4B493AKAB2r jc106 jc113 lk022 lk026 lk040 lk041 lk045 lk047 lk081 lk083 lk090 lk102 lk127 lk149 lk154 lk155 lk158 lk166 lk178 lk180 lk186 lk190 lk199 lk217 lk227 lk234 mr020 mr021 mr028 mr029 mr053 mr054 mr055 mr056 mr058 mr062 mr063 mr066 mr067 sq015 sq017 sq043 sq051 sq057 sq058 sq059 sq061 sq067 sq070 sq083 sq093 sq094 sq099 sq102 sq105 sq111 sq120 sq129 sq131 sq133 sq137 sq153 sq158 sq159 sq160 sq164 sq166 sq173 sq178 sq180 sq185 sq194 sq198 sq199 sq212 sq218 sq226 sq228 sq229 sq230 sq231 sq237 sq239 sq240 sq242 sq249 sq250 sq252 sq259 sq262 sq263 sq264 sq268 sq271 sq275 sq279 sq280 sq323 sq380 ys115"}],
  /* 下架：[{id:"題號",from:"從哪天起不再出"}]（from 要在未來，那天以前照舊） */
  DROP:[]};

/* ---------- 日期、編號、挑題（純函式，測試直接呼叫） ---------- */
function dqToday(t){return new Date((t==null?Date.now():t)+8*36e5).toISOString().slice(0,10)}
const dqDN=k=>Math.round(Date.parse(k+"T12:00:00Z")/864e5);
function dqAdd(k,n){return new Date(Date.parse(k+"T12:00:00Z")+n*864e5).toISOString().slice(0,10)}
const dqNo=k=>dqDN(k)-dqDN(DQ.EPOCH)+1;
function dqSlot(k){const w=new Date(Date.parse(k+"T12:00:00Z")).getUTCDay();return w===1||w===2?"sip":w===0||w===6?"pot":"cup"}
function dqHash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return h>>>0}
/* 分享網址的日期寬鬆一點認（第 14 輪 X4）：前後空白、全形數字、「2026年11月14日」、「2026.11.14」、「20261114」、個位數月日、
   通訊軟體在後面黏上的「?fbclid=…」「&utm_…」都認得，換成標準的 2026-11-14；認不出來回傳 ""（日期對不對交給 dqBad） */
function dqNorm(k){let s=String(k==null?"":k);try{s=decodeURIComponent(s)}catch(e){}
  s=s.replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[年月－‐-―−．.／\/]/g,"-").replace(/日/g,"").trim();
  const m=/^(\d{4})(?:-(\d{1,2})-(\d{1,2})|(\d{2})(\d{2}))(?!\d)/.exec(s);if(!m)return"";const p=n=>String(+n).padStart(2,"0");return m[1]+"-"+p(m[2]||m[4])+"-"+p(m[3]||m[5])}
/* 日期不對就回傳原因（給畫面顯示），對就回傳 "" */
function dqBad(k,t){t=t||dqToday();if(!/^\d{4}-\d{2}-\d{2}$/.test(String(k||""))||isNaN(Date.parse(k+"T12:00:00Z"))||dqAdd(k,0)!==k)return"這個每日同題的網址看不懂（日期要像 2026-11-13）。";
  if(k<DQ.EPOCH)return`每日同題從 ${DQ.EPOCH.replace(/-/g,"/")} 開始，這一天還沒有題。`;
  if(k>t)return"這一天還沒到，題目還沒出（臺灣時間 0:00 換題）。如果是朋友剛分享的，可能是對方或你的手機時間不準，手機時間請設成自動。";return""}
/* 手機時間被調錯（早於第一天）：回傳說明，正常回傳 "" */
function dqClock(t){t=t||dqToday();return t<DQ.EPOCH?`這支手機現在的日期是 ${t.replace(/-/g,"/")}（換算成臺灣時間），比每日同題開始的 ${DQ.EPOCH.replace(/-/g,"/")} 還早，手機時間可能不準。請把手機的日期與時間設成「自動設定」再回來。`:""}
/* 名冊：那一天、那個份量可以出的題號＝GEN 裡 from ≤ 那天的每一批合起來，扣掉 DROP 裡 from ≤ 那天的；某份量一題都沒有就用三種份量合起來 */
function dqIds(k,s){const G=DQ.GEN||[],X=DQ.DROP||[];if(DQ._g!==G||DQ._x!==X||!DQ._c){DQ._g=G;DQ._x=X;DQ._c={}}
  const gs=G.filter(g=>g&&g.from<=k),xs=X.filter(d=>d&&d.from<=k),key=s+"|"+gs.map(g=>g.from).join()+"|"+xs.map(d=>d.id).join();if(DQ._c[key])return DQ._c[key];
  const out=new Set(),drop=new Set(xs.map(d=>d.id)),add=t=>{for(const g of gs)for(const id of String(g[t]||"").split(/\s+/))if(id&&!drop.has(id))out.add(id)};
  add(s);if(!out.size)for(const t in DQ.SLOT)add(t);return DQ._c[key]=[...out]}
function dqBestId(ids,k,no){let best=null,bh=0;for(const id of ids){if(no&&no.has(id))continue;const h=dqHash(k+"|"+id);if(best===null||h<bh||(h===bh&&id<best)){best=id;bh=h}}return best}
/* 第 2 版規則從名冊檔來（W208）：n＝名冊檔的 nr。格式不對或沒有＝null（一律第 1 版）。換了就清快取 */
function dqSetNR(n){const ok=n&&typeof n==="object"&&/^\d{4}-\d{2}-\d{2}$/.test(String(n.from))&&Number.isInteger(n.days)&&n.days>=2&&n.days<=366,v=ok?{from:n.from,days:n.days}:null;
  const o=DQ.RNR;if(!(o&&v&&o.from===v.from&&o.days===v.days)&&(o||v)){DQ.RNR=v;DQ._c=null}return DQ.RNR}
/* 網頁執行時載入名冊檔的 nr（每日同題頁開題前呼叫）；載不到回傳 null、照第 1 版，下次再試。
   DQ._nt＝這支手機這次開 App 已經試著載過一次（載到、載不到都算）：dqXM 靠它判斷題號對不上是真的對不上，還是名冊還沒載（W288②） */
function dqLoadNR(){if(DQ._np)return DQ._np;if(typeof fetch!=="function"){DQ._nt=1;return Promise.resolve(DQ.RNR)}
  return DQ._np=fetch(DQ.ROSTER).then(r=>r.ok?r.json():Promise.reject(new Error("名冊 "+r.status))).then(R=>{DQ._nt=1;return dqSetNR(R&&R.nr)}).catch(()=>{DQ._nt=1;DQ._np=null;return DQ.RNR})}
/* 那一天的題號：只看名冊和日期（不看題庫檔、存檔、匿名碼）。名冊檔的 nr.from 以前用第 1 版、那天起用第 2 版；沒有 nr 一律第 1 版 */
function dqPickId(k){const N=DQ.RNR;return N&&k>=N.from?dqPickNR(k):dqPickV1(k)}
/* 第 1 版（跟第 13 輪一樣，nr.from 以前的日子照這個，不准變）：同份量雜湊最小的；前 NOREP 天同份量「第一順位」的題跳過。
   只跳「第一順位」、沒跳那幾天「真的出過」的題，所以偶爾隔 8 天、28 天就重複（W208，第 2 版修掉）。
   名冊比 NOREP 還少（極端情況）：改成跳過最近幾天同份量「真的出過」的題，最多跳到只剩一題——相鄰兩次一定不同、輪著出，不會沒題 */
function dqPickV1(k){const s=dqSlot(k),P=dqIds(k,s),c=DQ._c,ck="@"+k;if(ck in c)return c[ck];if(!P.length)return c[ck]=null;const inP=new Set(P),no=new Set(),few=P.length<=DQ.NOREP;
  for(let i=1;i<=DQ.NOREP&&no.size<P.length-1;i++){const j=dqAdd(k,-i);if(j<DQ.EPOCH)break;if(dqSlot(j)!==s)continue;const r=few?dqPickV1(j):dqBestId(dqIds(j,s),j,null);if(r&&inP.has(r))no.add(r)}
  return c[ck]=dqBestId(P,k,no)}
/* 第 2 版（W208，名冊檔 nr.from 起）：那天可出的題裡雜湊最小的，但前 NR.days−1 天（不分份量）「真的出過」的題一律跳過，
   所以同一題兩次至少隔 NR.days 天；可出的題比 NR.days 少時，最多跳到只剩一題（輪完一圈才重複）。
   只看名冊、日期和前幾天算出來的題（前幾天又只看名冊和日期），每支手機算出來一樣、離線也一樣。
   從 NR.from 一天一天往後算到 k（不遞迴，日期再遠也不會爆堆疊）；算到哪天記在快取的 "~nr" */
function dqPickNR(k){const N=DQ.RNR,ck="@"+k;dqIds(k,dqSlot(k));let c=DQ._c;if(ck in c)return c[ck];
  for(let d=c["~nr"]?dqAdd(c["~nr"],1):N.from;d<=k;d=dqAdd(d,1)){const P=dqIds(d,dqSlot(d));c=DQ._c;const dk="@"+d;
    if(!(dk in c)){if(!P.length)c[dk]=null;else{const inP=new Set(P),no=new Set();
      for(let i=1;i<N.days&&no.size<P.length-1;i++){const j=dqAdd(d,-i);if(j<DQ.EPOCH)break;const r=j<N.from?dqPickV1(j):c["@"+j];if(r&&inP.has(r))no.add(r)}
      c[dk]=dqBestId(P,d,no)}}
    c["~nr"]=d}
  return c[ck]}
/* 那一天的題（題庫裡的那一筆）；手機上的題庫太舊、找不到就回傳 null（不換成別題） */
function dqPick(D,k){const id=dqPickId(k);if(!id||!D||!D.items)return null;const M=D._dqM||(D._dqM=new Map(D.items.map(x=>[x&&x.id,x]))),x=M.get(id);return x&&x.tree&&x.n>0?x:null}
/* 題庫照 WANT 分份量（產生新一批名冊、測試檢查用；挑題不用它） */
function dqRosterFrom(D){const ok=x=>x&&x.id&&x.tree&&x.n>0,o={};for(const s in DQ.WANT)o[s]=((D&&D.items)||[]).filter(x=>ok(x)&&DQ.WANT[s](x)).map(x=>x.id).sort();return o}

/* ---------- 成績 ---------- */
function dqAll(){const A=store.get(DQ.KEY,null);return A&&A.d&&typeof A.d==="object"?A:{v:1,d:{}}}
const dqRec=k=>dqAll().d[k]||null;
/* 方格字串：每一步 g／y／h／x；看了答案的那一步起都是 x */
function dqSq(R,n){R=R||{};const X=R.sx||{},at=R.ans?Math.min(n,(R.path||[]).length):n;let s="";
  for(let i=0;i<n;i++){const e=X[i]||{};s+=i>=at?"x":(e.h|0)>0?"h":(e.m|0)>0?"y":"g"}return s}
/* 解完（XM.fin）：每天只記第一次；開始或解完是在那一天（臺灣時間）就不算補玩 */
function dqRecord(k,o){const A=dqAll();if(A.d[k])return A.d[k];o=o||{};const R=o.R||{},P=o.P||{},n=Math.max(1,P.n|0),now=Date.now();
  const late=k!==dqToday(now)&&!(R.t0&&dqToday(R.t0)===k);
  const r={id:String(P.id||""),n,sq:dqSq(R,n),m:R.mist|0,h:R.hm|0,a:R.ans?1:0,w:R.ans?0:1,l:late?1:0,at:now,s:Math.round((+o.ms||0)/1000)};
  A.d[k]=r;const ks=Object.keys(A.d).sort();while(ks.length>DQ.KEEP)delete A.d[ks.shift()];store.set(DQ.KEY,A);return r}
/* Wordle 式統計：已玩、勝率（沒看答案＝勝）、目前連續、最長連續（只算當天解開的，補玩不算）、走錯次數分佈 */
function dqStats(t){const D=dqAll().d,ks=Object.keys(D).sort(),t0=t||dqToday();const played=ks.length,wins=ks.filter(k=>D[k].w).length;
  const ok=k=>!!(D[k]&&D[k].w&&!D[k].l);let cur=0;
  if(!(D[t0]&&!ok(t0))){let k=ok(t0)?t0:dqAdd(t0,-1);while(ok(k)){cur++;k=dqAdd(k,-1)}}
  let max=0,run=0,prev=null;for(const k of ks){if(ok(k)){run=prev&&dqDN(k)-dqDN(prev)===1?run+1:1;prev=k;if(run>max)max=run}else{run=0;prev=null}}
  const dist=[0,0,0,0,0];for(const k of ks)if(D[k].w)dist[Math.min(4,D[k].m|0)]++;
  return{played,wins,pct:played?Math.round(wins*100/played):0,cur,max,dist,fail:played-wins}}

/* ---------- 分享文字、網址 ---------- */
function dqCb(){try{return typeof cbOn==="function"?!!cbOn():!!store.get("cbMode",false)}catch(e){return false}}
function dqEmo(sq,cb){const E=cb?DQ.EMO_CB:DQ.EMO;return[...String(sq||"")].map(c=>E[c]||E.x).join("")}
function dqLine(r){return`${r.n} 步・`+(r.a?"看了答案":(r.m?`走錯 ${r.m} 次・`:"")+(r.h?"用了提示":"沒看提示"))}
function dqBase(){let o="",p="/";try{o=location.origin||"";p=location.pathname||"/"}catch(e){}
  if(/^https:\/\//.test(o)&&!/^https:\/\/(localhost|127\.|\[::1\])/.test(o))return o+p;return typeof APP_HOME!=="undefined"?APP_HOME:"https://raysonchen2023-cloud.github.io/xiangqi-lab/"}
const dqUrl=(k,base)=>(base||dqBase())+"#/daily/"+k;
function dqText(k,o){o=o||{};const r=o.rec||dqRec(k);if(!r)return"";const sl=DQ.SLOT[dqSlot(k)];
  return`象棋千秋 每日殘局 #${dqNo(k)} ${sl[1]}${sl[0]}${r.l?"・補玩":""}\n${dqEmo(r.sq,o.cb==null?dqCb():o.cb)} ${dqLine(r)}\n${dqUrl(k,o.base)}`}

/* ---------- 成績圖（canvas；不支援就回傳 null） ---------- */
function dqImg(k){const r=dqRec(k);if(!r||typeof document==="undefined")return Promise.resolve(null);let cv,g;try{cv=document.createElement("canvas");g=cv.getContext&&cv.getContext("2d")}catch(e){}
  if(!g||!cv.toBlob)return Promise.resolve(null);const cb=dqCb(),C=cb?{g:"#E8812F",y:"#3B7BD8",h:"#F2F2F2",x:"#2E2E2E"}:{g:"#3A9D5D",y:"#D9A520",h:"#3B7BD8",x:"#2E2E2E"};
  const n=r.sq.length,S=n>6?44:56,G=10,W=Math.max(540,n*(S+G)+80),H=320,sl=DQ.SLOT[dqSlot(k)];cv.width=W;cv.height=H;
  g.fillStyle="#F6EFE0";g.fillRect(0,0,W,H);g.strokeStyle="#C9962B";g.lineWidth=4;g.strokeRect(8,8,W-16,H-16);g.textAlign="center";
  g.fillStyle="#8B1E1E";g.font="bold 32px serif";g.fillText("象棋千秋 每日殘局",W/2,62);
  g.fillStyle="#3A3226";g.font="24px sans-serif";g.fillText(`#${dqNo(k)}・${sl[0]}・${k.replace(/-/g,"/")}${r.l?"・補玩":""}`,W/2,100);
  const x0=(W-(n*S+(n-1)*G))/2;for(let i=0;i<n;i++){const c=r.sq[i];g.fillStyle=C[c]||C.x;g.fillRect(x0+i*(S+G),126,S,S);if(c==="h"&&cb){g.strokeStyle="#555";g.lineWidth=2;g.strokeRect(x0+i*(S+G)+1,127,S-2,S-2)}}
  g.fillStyle="#3A3226";g.font="bold 24px sans-serif";g.fillText(dqLine(r),W/2,126+S+48);
  g.fillStyle="#7A6E5E";g.font="18px sans-serif";g.fillText("每天一題・大家同一題・不劇透",W/2,H-28);
  return new Promise(res=>{try{cv.toBlob(b=>res(b||null),"image/png")}catch(e){res(null)}})}

/* ---------- 分享：手機用 Web Share API；不支援就複製到剪貼簿；圖片不能分享就存檔 ---------- */
const dqMobile=()=>{try{return/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent||"")}catch(e){return false}};
async function dqCopy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t);if(typeof toast==="function")toast("📋 成績複製好了，貼給朋友吧");return"copy"}}catch(e){}
  try{if(typeof prompt==="function")prompt(typeof i18nUi==="function"?i18nUi("複製這段成績"):"複製這段成績",t)}catch(e){}return"prompt"}
async function dqShare(k,mode){const t=dqText(k);if(!t)return"none";const N=typeof navigator!=="undefined"?navigator:{};
  if(mode==="img"){try{const b=await dqImg(k);if(b){const f=new File([b],"xq-daily-"+dqNo(k)+".png",{type:"image/png"});
      if(N.share&&N.canShare&&N.canShare({files:[f]})&&dqMobile()){await N.share({files:[f],text:t});return"img"}
      const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
      await dqCopy(t);if(typeof toast==="function")toast("🖼 成績圖存好了，文字也複製了");return"file"}}catch(e){if(e&&e.name==="AbortError")return"abort"}}
  if(N.share&&dqMobile()){try{await N.share({text:t});return"share"}catch(e){if(e&&e.name==="AbortError")return"abort"}}
  return dqCopy(t)}

/* ---------- 畫面片段 ---------- */
function dqCSS(){if(typeof document==="undefined"||document.getElementById("dq-css"))return;const st=document.createElement("style");st.id="dq-css";st.textContent=`
.dq-sq{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:10px 0 6px}.dq-sq i{width:34px;height:34px;border-radius:6px;display:inline-block}
.dq-sq i.g{background:#3A9D5D}.dq-sq i.y{background:#D9A520}.dq-sq i.h{background:#3B7BD8}.dq-sq i.x{background:#3A3A3A}
[data-cbm] .dq-sq i.g{background:#E8812F}[data-cbm] .dq-sq i.y{background:#3B7BD8}[data-cbm] .dq-sq i.h{background:#F2F2F2;box-shadow:inset 0 0 0 2px #555}
.dq-ln{text-align:center;font-weight:700;margin:2px 0}.dq-lg{text-align:center;font-size:12px;color:var(--muted);margin:4px 0 0;line-height:1.6}
.dq-note{font-size:12.5px;line-height:1.6;margin:8px 0 0}
.dq-st{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center}.dq-st b{display:block;font-size:24px;font-family:var(--serif)}.dq-st small{font-size:11.5px;color:var(--muted)}
.dq-bars{margin-top:10px}.dq-bar{display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13px}.dq-bar span{flex:none;width:6.5em;text-align:right;color:var(--muted)}
.dq-bar i{display:block;height:20px;min-width:24px;line-height:20px;padding:0 6px;border-radius:4px;box-sizing:border-box;text-align:right;font-style:normal;font-weight:700;background:var(--line);color:inherit}.dq-bar i.on{background:#3A9D5D;color:#fff}
.dq-past{display:flex;flex-direction:column;gap:6px}.dq-past button{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 8px;width:100%;font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:9px 12px;text-align:left;cursor:pointer}.dq-past button>.dq-pt{flex:none;white-space:nowrap}.dq-past button>.dq-ps{margin-left:auto;min-width:0;text-wrap:balance}html[lang=en] .dq-past button>.dq-pt{flex:0 1 auto;white-space:normal;min-width:0}
`;document.head.append(st)}
function dqSqHTML(r){const cb=dqCb(),lab=[...r.sq].map((c,i)=>`第 ${i+1} 步${DQ.WORD[c]||""}`).join("、");
  return`<div class="dq-sq" role="img" aria-label="${esc(lab)}">${[...r.sq].map(c=>`<i class="${c}"></i>`).join("")}</div><p class="dq-ln">${esc(dqLine(r))}</p>
    <p class="dq-lg">${dqEmo("g",cb)} 一次走對　${dqEmo("y",cb)} 走錯過才走對　${dqEmo("h",cb)} 用了提示　${dqEmo("x",cb)} 看答案</p>`}
function dqBtnHTML(){return`<div class="cj-row"><button class="btn" data-dq-share>📤 分享成績</button><button class="btn ghost" data-dq-img>🖼 成績圖</button></div>`}
function dqBind(el,k){if(!el||!el.querySelectorAll)return;el.querySelectorAll("[data-dq-share]").forEach(b=>b.onclick=()=>{if(typeof vibrate==="function")vibrate(5);dqShare(k,"text")});
  el.querySelectorAll("[data-dq-img]").forEach(b=>b.onclick=()=>{if(typeof vibrate==="function")vibrate(5);dqShare(k,"img")})}
/* 解完卡（CanjuPlay card 的 XM.done）：方格＋分享鈕 */
/* 下載量 PDCA 第一輪（12/09，Codex 整理、iMac Claude 1 做）：網頁版玩家解完每日同題，下一步可以去商店裝 App（離線也能解）。
   只在網頁版顯示（原生 App 用 xqNat() 判斷，不顯示）；iPhone／iPad 只給 App Store，Android 只給 Google Play，其他（桌面）兩家都給。
   Google Play 用 referrer 帶 UTM（utm_source=web、utm_medium=daily_result、utm_campaign=pdca1），Play Console 的「取得管道」分得出來；
   Apple 的活動連結要先在 App Store Connect 產生 pt，還沒有，先用正式商店網址（歸因記「未取得」）。商店網址跟 07rv-review.js 的 RV 同一份。 */
const DQ_STORE={IOS:"https://apps.apple.com/tw/app/id6838687194",
  AND:"https://play.google.com/store/apps/details?id=com.raysonchen.xiangqiqianqiu&referrer="+encodeURIComponent("utm_source=web&utm_medium=daily_result&utm_campaign=pdca1")};
function dqStorePlat(ua,tp){ua=String(ua||"");if(/Android/i.test(ua))return"and";if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&+tp>1))return"ios";return"both"}
function dqStoreHTML(){if(typeof xqNat==="function"&&xqNat())return"";let ua="",tp=0;try{ua=navigator.userAgent;tp=navigator.maxTouchPoints}catch(e){}
  const p=dqStorePlat(ua,tp),a=(u,t)=>`<a class="btn ghost" style="text-decoration:none" href="${u}" target="_blank" rel="noopener" data-dq-store>${t}</a>`;
  return`<div class="dq-store"><p class="muted" style="font-size:13px;margin:8px 0 4px;text-align:center">📲 下載 App，離線解題</p><div class="cj-row">${p!=="and"?a(DQ_STORE.IOS,"App Store"):""}${p!=="ios"?a(DQ_STORE.AND,"Google Play"):""}</div></div>`}
function dqDoneHTML(k,re){const r=dqRec(k);if(!r)return"";return`<div class="card" style="margin:10px 0 0;padding:10px">${re?'<p class="muted" style="font-size:13px;margin:0">這是再解一次；分享的還是第一次的成績。</p>':""}<p style="margin:0;text-align:center"><b>🌏 每日同題 #${dqNo(k)}</b></p>${dqSqHTML(r)}${dqBtnHTML()}${dqStoreHTML()}</div>`}
function dqStatsHTML(T,mine){const lab=["一次到位","走錯 1 次","走錯 2 次","走錯 3 次","4 次以上"],mx=Math.max(1,T.fail,...T.dist);
  const bar=(l,n,on)=>`<div class="dq-bar"><span>${l}</span><i${on?' class="on"':""} style="width:${Math.max(8,Math.round(n*100/mx))}%">${n}</i></div>`;
  return`<b>📊 我的每日同題</b><div class="dq-st" style="margin-top:8px"><div><b>${T.played}</b><small>已玩</small></div><div><b>${T.pct}</b><small>勝率 %</small></div><div><b>${T.cur}</b><small>目前連續</small></div><div><b>${T.max}</b><small>最長連續</small></div></div>
    <div class="dq-bars">${lab.map((l,i)=>bar(l,T.dist[i],mine&&mine.w&&Math.min(4,mine.m|0)===i)).join("")}${bar("看了答案",T.fail,mine&&!mine.w)}</div>
    <p class="muted" style="font-size:12px;margin:6px 0 0;line-height:1.6">沒看答案解開＝贏（用了提示也算）。連續天數只算當天解開的；補玩、看答案都會讓連續天數歸零重算。這些數字只存在這支手機。</p>`}
function dqLeft(t){const ms=864e5-(((t==null?Date.now():t)+8*36e5)%864e5),h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?`${h} 小時 ${m} 分`:`${m} 分`}
function dqPastHTML(t){const D=dqAll().d,L=[];for(let i=1;i<=7;i++){const k=dqAdd(t,-i);if(k<DQ.EPOCH)break;L.push(k)}if(!L.length)return"";
  return`<div class="card"><b>🗓 前幾天的題</b><p class="muted" style="font-size:12.5px;margin:4px 0 8px">可以補玩，記成「補玩」，不算連續天數。</p><div class="dq-past">${L.map(k=>{const r=D[k],sl=DQ.SLOT[dqSlot(k)];
    return`<button data-dqd="${k}"><span class="dq-pt">#${dqNo(k)}・${k.slice(5).replace("-","/")}・${sl[1]}${sl[0]}</span><span class="muted dq-ps">${r?(r.w?"✔ 解開":"👁 看了答案")+(r.l?"（補玩）":""):"補玩 ›"}</span></button>`}).join("")}</div></div>`}

/* ---------- 一盞茶頁的入口卡 ---------- */
function dqCardHTML(){dqCSS();const k=dqToday(),r=dqRec(k),sl=DQ.SLOT[dqSlot(k)],T=dqStats(k);
  if(dqClock(k))return`<button class="cj-tea" id="dqGo" type="button"><span class="cj-ic">🌏</span><span class="tx"><b>每日同題</b><small>手機日期好像不對（早於 ${DQ.EPOCH.replace(/-/g,"/")}），請把時間設成自動</small></span><span class="cj-st">說明 ›</span></button>`;   /* 第 14 輪：手機時間被調到第一天以前，不顯示 #0、#-3 這種號碼 */
  const sub=r?`${dqEmo(r.sq,dqCb())}　${dqLine(r)}`:`今天大家都解同一題・解完可以分享不劇透的成績${T.cur?`・🔥 連續 ${T.cur} 天`:""}`;
  return`<button class="cj-tea${r?" done":""}" id="dqGo" type="button"><span class="cj-ic">🌏</span><span class="tx"><b>每日同題 #${dqNo(k)}・${sl[1]}${sl[0]}</b><small>${esc(sub)}</small></span><span class="cj-st">${r?(r.w?"✔ 成績":"👁 成績"):"開始 ›"}</span></button>`}
function dqCardBind(v){const b=v&&v.querySelector&&v.querySelector("#dqGo");if(b)b.onclick=()=>{if(typeof vibrate==="function")vibrate(5);location.hash="#/daily/"+dqToday()}}

/* ---------- 解題畫面設定（07c-canju.js CanjuPlay 的 XM）：id＝"dq/<日期>/<題號>" ---------- */
function dqXM(id){const m=/^dq\/(\d{4}-\d{2}-\d{2})\/(.+)$/.exec(String(id||""));if(!m)return null;const k=m[1],pid=m[2],back=()=>"#/canju",bad=dqBad(k);if(bad)return{err:bad,back};
  if(pid!==dqPickId(k)){   /* 第 14 輪：不能拿別題記成那天的成績 */
    /* W288②：直接打開 #/canju/dq/… 時名冊的 nr 可能還沒載（只有每日同題頁會先載），nr.from 以後的題號會被誤判對不上：先載名冊、還在這一頁就重畫一次再比 */
    if(!DQ._nt){const H=typeof location!=="undefined"?location.hash:"";dqLoadNR().then(()=>{if(location.hash===H&&typeof route==="function")route()});return{err:"題目準備中…",back}}
    return{err:"這個網址的題目跟那一天的每日同題對不上（網址可能複製不完整或被改過）。",back:()=>"#/daily/"+k}}
  const re=!!dqRec(k),sl=DQ.SLOT[dqSlot(k)],res="#/daily/"+k,late=k!==dqToday();
  return{id:pid,rk:DQ.RK,back,top:"🌏 每日同題",icon:"🌏",
    ans:re?"這是再解一次，看答案不會改成績，確定？":"看答案就算這一天放棄了（成績記成「看了答案」，一樣可以分享），確定？",
    head:P=>`<b>🌏 每日同題 #${dqNo(k)}・${sl[1]}${sl[0]}${re?"（再解一次，不改成績）":late?"（補玩，不算連續天數）":""}</b>・${esc(P.t)}・${typeof cjLv==="function"?cjLv(P.d):""}　${typeof cjEra==="function"?cjEra(P):""}<span class="muted">${typeof cjSrc==="function"?cjSrc(P):""}</span>`,
    mark:()=>null,fin:o=>{if(!re)dqRecord(k,o)},done:()=>dqDoneHTML(k,re),bind:bx=>dqBind(bx,k),
    next:()=>{if(location.hash===res)setTimeout(()=>{if(location.hash===res&&typeof route==="function")route()},0);return res},nextL:()=>"📊 成績與統計"}}

/* ---------- 路由：#/daily、#/daily/<日期>、#/daily/<日期>/play ---------- */
function DailyPage(v,k,sub){dqCSS();const t=dqToday();if(typeof setTabs==="function")setTabs(false);
  if(typeof setTop==="function")setTop("🌏 每日同題","#/canju");v.className="view";
  const ck=dqClock(t);if(ck){v.innerHTML=`<div class="cj-wrap"><div class="card"><p style="line-height:1.7;margin:0">${esc(ck)}</p></div></div>`;return{}}   /* 第 14 輪：手機時間早於第一天，不出「去解今天的 #0」 */
  if(!k){if(typeof navReplace==="function")navReplace("#/daily/"+t);else location.replace("#/daily/"+t);return{}}
  {const k2=dqNorm(k);if(k2&&k2!==k){const h="#/daily/"+k2+(sub==="play"?"/play":"");if(typeof navReplace==="function")navReplace(h);else location.replace(h);return{}}}   /* 第 14 輪：分享網址日期寫法不標準（全形、個位數、後面黏了 ?fbclid）就換成標準網址再開 */
  const bad=dqBad(k,t);if(bad){v.innerHTML=`<div class="cj-wrap"><div class="card"><p style="line-height:1.7;margin:0">${esc(bad)}</p><div class="cj-row"><button class="btn" id="dqT">去解今天的 #${dqNo(t)}</button></div></div></div>`;
    const b=v.querySelector("#dqT");if(b)b.onclick=()=>{location.hash="#/daily/"+t};return{}}
  if(sub!=="play"&&dqRec(k))return dqResult(v,k,t);
  v.innerHTML='<div class="pad muted">題目準備中…</div>';const H0=location.hash;
  Promise.all([cjData(),dqLoadNR()]).then(([D])=>{if(!v.isConnected||location.hash!==H0)return;const P=dqPick(D,k);if(!P){v.innerHTML=dqPickId(k)?'<div class="pad"><div class="card muted">這支手機裡的題庫是舊版，找不到這一天的題。連上網路、重新整理一次就會更新。</div></div>':'<div class="pad"><div class="card muted">題庫裡找不到可以出的題。</div></div>';return}
    CanjuPlay(v,"dq/"+k+"/"+P.id)}).catch(e=>{if(v.isConnected)v.innerHTML=`<div class="pad"><div class="card muted">${esc(e&&e.message||"題庫載入失敗")}<br>題庫要先下載才能玩（連上網路再打開一次）。</div></div>`});
  return{}}
function dqResult(v,k,t){const r=dqRec(k),T=dqStats(t),sl=DQ.SLOT[dqSlot(k)];
  v.innerHTML=`<div class="cj-wrap">
    <div class="card"><div class="cj-head"><span class="cj-big">🌏</span><div style="flex:1;min-width:0"><b>每日同題 #${dqNo(k)}・${sl[1]}${sl[0]}</b><div class="muted">${k.slice(5).replace("-","/")}${k===t?"・今天":""}${r.l?"・補玩（不算連續天數）":""}</div></div></div>
      ${dqSqHTML(r)}${dqBtnHTML()}${typeof xqStoreRowHTML==="function"?xqStoreRowHTML("daily_result","📲 下載 App，離線解題"):""}
      <p class="muted dq-note">分享的只有方格、步數、走錯幾次、有沒有看提示，不會洩漏著法，也沒有名字或裝置代號；朋友點網址會打開同一天這一題。</p></div>
    <div class="card">${dqStatsHTML(T,r)}</div>
    ${k===t?`<div class="card muted" style="text-align:center">下一題：${dqLeft()}後（臺灣時間 0:00 換題，全世界同一題）</div>`:""}
    ${dqPastHTML(t)}
    <div class="cj-row"><button class="btn ghost" id="dqRe">再解一次（不改成績）</button><button class="btn ghost" id="dqBk">回一盞茶</button></div></div>`;
  dqBind(v,k);const on=(q,f)=>{const e=v.querySelector(q);if(e)e.onclick=f};
  on("#dqRe",()=>{location.hash="#/daily/"+k+"/play"});on("#dqBk",()=>{location.hash="#/canju"});
  v.querySelectorAll("[data-dqd]").forEach(b=>b.onclick=()=>{location.hash="#/daily/"+b.dataset.dqd});return{}}
