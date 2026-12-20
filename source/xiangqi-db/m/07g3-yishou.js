/* ---------- 一手千秋・三戰試玩（12/13 iMac Claude 2 首版；12/16 改版成真的下象棋，iMac Claude 1 設計稿「一手千秋改版_象棋玩法_設計稿_20261216」，開發者選「照設計稿做」） ----------
   #/battle/yishou/<0|1|2>：長坂「橋只剩一格」→ 赤壁「三令同舟」→ 定軍山「箭落之前」，三關都在真的棋盤上走棋，用石桌往事的 relay（07-legend.js jLevel）跑，不另寫引擎：
   ① 長坂＝自由段＋每步判定（殿後）：撐滿 N 步，曹軍的馬不能過河、你的俥不能丟、不能被將死；撐住時俥停在左半盤還是右半盤 → 赤壁用哪一個局面。
   ② 赤壁＝殺法題（puzzle）：三手將死，每個局面正好兩條正解（左翼、右翼，g.alts）；俥從哪一翼將死 → 定軍山用哪一個局面。
   ③ 定軍山＝自由段＋每步判定（限步取將）：N 步內吃掉夏侯淵那輛黑車（藍框），自己不能被將死；國手、千秋要先棄一子把車引出來。
   直接選關有預設局面。每關開場一句「這一關要你做什麼」＋示範一步（可以重播）。局面、正解、公平性用倉庫裡的 Pikafish 驗過（步驟見 PR 描述）。
   試玩：不計分、不寫 battleSeal／修為／排位；三關怎麼走的只放 sessionStorage（關掉分頁就清空）；棋局進度用 jRunE（跟雲河突發事件同一格，關掉＝沒發生，不進接續小卡），每次開打前清掉。 */
const YS_LV=[["聽書","Story"],["入局","Novice"],["破陣","Adept"],["國手","Master"],["千秋","Legend"]];
/* 長坂：紅俥 b4、紅兵 e5 守河口；曹軍車、馬、炮。盯的是 b9 那匹馬。示範：俥進 b8 卡馬腿 */
const YS_CB={fen:"rnbakab2/9/7c1/9/4P4/1R7/9/9/9/2BAKAB2",rook:"b4",horse:"b9",demo:"b4b8",n:[6,8,10,12,15],ai:[1,2,3,4,5]};
/* 赤壁：兩個左右對稱的局面（長坂俥停左半盤＝甲、右半盤＝乙）；lines[0]＝左翼（俥在左半盤將死，摺北）、lines[1]＝右翼（摺南）。
   每條：炮架中路（周瑜連舟）→ 馬躍進卡將的退路（魯肅摺岸）→ 俥將死（接應）；黑方應著照 Pikafish 的頑強應法，紅方每一手都是唯一能在剩下步數內殺的著法 */
const YS_CS=[
  {fen:"nR1aka1Rn/9/4b4/9/1N5N1/1p5p1/9/1C5C1/4A4/4K4",lines:[["h2e2","e7g9","b5c7","h4h3","b9d9"],["b2e2","e7c9","h5g7","b4b3","h9f9"]],demo:"b2d2"},
  {fen:"2bNkNb2/r7r/9/p7p/1C5C1/2R3R2/9/9/4A4/4K4",lines:[["h5e5","i8f8","d9e7","f8e8","c4c9"],["b5e5","a8c8","f9e7","i8e8","g4g9"]],demo:"b5c5"}];
/* 定軍山：黃忠的俥埋伏在右側（h7）、夏侯淵的車在山腰（g5）；棄馬 h5g7 將軍，車吃馬離開，俥再吃車。赤壁走左翼用鏡像局面（俥埋伏在左側） */
const YS_DJ={fen:"2ba1kb2/1N2a4/7R1/5P3/6rN1/1p7/9/9/9/3AK4",tgt:"g5",demo:"f6f7",n:[10,8,6,4,3],ai:[1,2,3,5,6]};
const ysLv=l=>Math.max(0,Math.min(4,l|0));
/* 左右鏡像（局面、ICCS 著法、格名） */
const ysMirRow=r=>{let s="";for(const ch of r)s+=/\d/.test(ch)?".".repeat(+ch):ch;s=s.split("").reverse().join("");return s.replace(/\.+/g,m=>String(m.length))};
const ysMirFen=f=>f.split("/").map(ysMirRow).join("/");
const ysMirSq=s=>"ihgfedcba"["abcdefghi".indexOf(s[0])]+s[1];
const ysMirU=u=>ysMirSq(u.slice(0,2))+ysMirSq(u.slice(2,4));
/* 格子編號在哪半盤（紅方看）：0＝左（a～d 路）、1＝右（f～i 路）、中路 e＝null */
const ysHalf=i=>{const c=i%9;return c<4?0:c>4?1:null};
const ysRank=i=>9-Math.floor(i/9);
/* 各關用哪個局面 */
function ysCsOf(cross){return YS_CS[cross===1?1:0]}
function ysDjOf(wing){const m=wing===0;return{fen:m?ysMirFen(YS_DJ.fen):YS_DJ.fen,tgt:m?ysMirSq(YS_DJ.tgt):YS_DJ.tgt,demo:m?ysMirU(YS_DJ.demo):YS_DJ.demo,n:YS_DJ.n,ai:YS_DJ.ai}}
/* 赤壁走的是哪一翼：照俥將死那一格在哪半盤 */
function ysCsWing(line){const u=line&&line[line.length-1];if(!u)return null;const c="abcdefghi".indexOf(u[2]);return c<4?0:c>4?1:null}
/* 長坂的每步判定（給 relay 自由段的 g.watch）：sq＝格子編號換算（XQCore.parseSq） */
/* 換子（#800 審查兩輪，照設計稿「換子照 #798」）：跟 07-legend.js 自由段同一套分值與兩個方向——
   KPV 分值；mp＝你剛吃了對方一子（格、分值），對方下一手在同一格吃掉俥＝換子，xc 加 min(俥, 你吃的那子)；
   xp＝對方吃了俥（格），你下一手在同一格吃回＝換子，xc 加 min(俥, 你吃回的那子)；俥沒了而 xc 不到俥的分值（9）＝丟子，重來。
   盤面自己跟著走子事件更新（cfg.bd＝開局 90 格，沒給就只放俥和馬），才知道每一手吃到的是什麼子。
   S.tr＝俥是換掉的（戰報寫「俥換掉前停在哪半盤」）。 */
const YS_KPV={r:9,n:4,c:4.5,a:2,b:2,p:1,k:0};
function ysCbWatch(cfg){const bd0=()=>{if(Array.isArray(cfg.bd))return cfg.bd.slice();const b=Array(90).fill(null);b[cfg.rook]="R";b[cfg.horse]="n";return b};
  const mk=()=>({n:0,bd:bd0(),k:cfg.horse,side:ysHalf(cfg.rook),xc:0,xp:-1,mp:null,tr:0,end:null,why:""});let S=mk(),P=null;
  const fin=(e,w)=>{S.end=e;S.why=w;return S},val=p=>p?YS_KPV[String(p).toLowerCase()]||0:0,RV=9,rook=()=>S.bd.indexOf("R");
  const out=()=>S.end?{end:S.end,why:S.why,side:S.side,tr:S.tr,msg:cfg.msg(S)}:null;
  return{get S(){return{...S,r:rook()}},
    init(n){S=mk();S.n=n|0;if(P){if(Array.isArray(P.bd)&&P.bd.length===90)S.bd=P.bd.slice();S.k=P.k;S.side=P.s;S.xc=+P.xc||0;S.xp=P.xp==null?-1:P.xp;S.mp=P.mp||null;S.tr=P.tr?1:0;P=null}},
    save(){return{bd:S.bd,k:S.k,s:S.side,xc:S.xc,xp:S.xp,mp:S.mp,tr:S.tr}},load(w){P=w&&typeof w==="object"?w:null},
    feed(ev){if(S.end||!ev)return out();
      if(ev.t==="mated")fin("lose","mated");else if(ev.t==="oppMated")fin("win","mate");
      else if(ev.t==="move"){const pc=S.bd[ev.f],cap=S.bd[ev.to];S.bd[ev.to]=pc;S.bd[ev.f]=null;
        if(ev.mine){S.n++;
          if(S.xp>=0){if(ev.to===S.xp&&cap)S.xc+=Math.min(RV,val(cap));S.xp=-1;S.mp=null;if(rook()<0){if(S.xc>=RV)S.tr=1;else return fin("lose","rook"),out()}}
          else S.mp=cap?{s:ev.to,v:val(cap)}:null;
          const r=rook();if(r>=0){const h=ysHalf(r);if(h!=null)S.side=h}if(ev.to===S.k)S.k=-1}
        else{if(cap==="R"){if(S.mp&&ev.to===S.mp.s){S.xc+=Math.min(RV,S.mp.v);if(S.xc>=RV)S.tr=1;else fin("lose","rook")}
            else if(val(pc)>=RV)S.xp=ev.to;else fin("lose","rook")}
          S.mp=null;if(!S.end&&ev.f===S.k){S.k=ev.to;if(ysRank(S.k)<=4)fin("lose","horse")}}}
      return out()},
    due(){if(!S.end&&S.xp<0&&S.n>=cfg.n)fin("win","held");return out()},
    mark(){return S.k>=0?{hint:[S.k]}:null}}}
/* FEN 換成 90 格的盤面（格號＝FEN 列×9＋欄，跟 XQCore.parseSq 同一套；空格 null） */
function ysFenBd(fen){const B=Array(90).fill(null);String(fen).split(" ")[0].split("/").forEach((row,y)=>{let x=0;for(const c of row){if(/\d/.test(c))x+=+c;else{B[y*9+x]=c;x++}}});return B}
/* 定軍山的每步判定：tgt＝夏侯淵那輛車的格子（跟著它走），吃到就贏；步數用完、被將死就輸 */
function ysDjWatch(cfg){const mk=()=>({n:0,t:cfg.tgt,end:null,why:""});let S=mk(),P=null;
  const fin=(e,w)=>{S.end=e;S.why=w;return S};
  const out=()=>S.end?{end:S.end,why:S.why,n:S.n,msg:cfg.msg(S)}:null;
  return{get S(){return S},
    init(n){S=mk();S.n=n|0;if(P){S.t=P.t;P=null}},save(){return{t:S.t}},load(w){P=w&&typeof w==="object"?w:null},
    feed(ev){if(S.end||!ev)return out();
      if(ev.t==="mated")fin("lose","mated");else if(ev.t==="oppMated")fin("win","mate");
      else if(ev.t==="move"){if(ev.mine){S.n++;if(ev.to===S.t)fin("win","took")}else if(ev.f===S.t)S.t=ev.to}
      return out()},
    due(){if(!S.end&&S.n>=cfg.n)fin("lose","time");return out()},
    mark(){return S.t>=0?{hint:[S.t]}:null}}}

const YS={st:0,level:1,cross:null,wing:null,dj:null,log:[]};
function ysLoad(){try{const o=JSON.parse(sessionStorage.getItem("ysTrial")||"null");if(o&&typeof o==="object")for(const k of["st","level","cross","ctr","wing","dj","log"])if(k in o)YS[k]=o[k]}catch(e){}
  if(typeof YS.level!=="number"){YS.level=1}YS.level=ysLv(YS.level);if(!Array.isArray(YS.log))YS.log=[]}
function ysSave(){try{sessionStorage.setItem("ysTrial",JSON.stringify(YS))}catch(e){}}
/* 三關打完的結果（玩家按了過關），寫進 YS；長坂重打會把後面兩關的結果清掉（路換了） */
function ysDone(i,r){if(i===0){YS.cross=r.side==null?0:r.side;YS.ctr=r.tr?1:0;YS.wing=null;YS.dj=null}
  else if(i===1){YS.wing=r.wing==null?null:r.wing;YS.dj=null}
  else{YS.dj={n:r.n|0,lv:YS.level,m:r.why==="mate"?1:0};if(YS.cross!=null&&YS.wing!=null){const e={c:YS.cross,w:YS.wing,lv:YS.level,n:r.n|0};if(!YS.log.some(x=>x.c===e.c&&x.w===e.w&&x.lv===e.lv))YS.log.push(e);YS.log=YS.log.slice(-8)}}
  ysSave()}
const ysEn=()=>{try{return typeof i18nLang==="function"&&i18nLang()==="en"}catch(e){return false}};
function ysCss(){if(typeof document==="undefined"||document.getElementById("ysCss"))return;const s=document.createElement("style");s.id="ysCss";s.textContent=
  "body:has(.ys)>.xqbot{display:none!important}.ys{max-width:1040px;margin:0 auto}.ys-nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.ys-nav .btn{flex:1 1 auto;width:auto;white-space:nowrap}.ys-nav .btn.on{background:#9e4029;color:#fff;border-color:#9e4029}"+
  ".ys-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}@media (max-width:699px){.ys-main{grid-template-columns:minmax(0,1fr)}}"+
  ".ys-bd{max-width:440px;width:100%;margin:0 auto}.ys-bd svg{display:block;width:100%;height:auto}.ys-cap{font-size:13px;line-height:1.6;margin:6px 2px 0;color:var(--muted,#8a7a66);text-wrap:balance}"+
  ".ys-side h2{margin:2px 0 6px;font-size:22px;line-height:1.3}.ys-side .ys-sub{font-size:13px;color:var(--muted,#8a7a66);text-wrap:balance}"+
  ".ys-task{padding:10px 12px;border-left:3px solid #ce9d5b;background:rgba(206,157,91,.12);line-height:1.65;margin:8px 0}"+
  ".ys-ctl{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.ys-ctl .btn,.ys-ctl select{flex:1 1 auto;width:auto;white-space:nowrap;min-height:44px;max-width:100%}"+
  ".ys-lv{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:8px 0}.ys-lv b{flex:none;white-space:nowrap}.ys-lv select{flex:1 1 9em;min-width:0;min-height:44px}.ys-lv span{flex:1 1 100%;min-width:0;font-size:13px;color:var(--muted,#8a7a66);text-wrap:balance}"+
  ".ys-rep{margin-top:10px;line-height:1.7}.ys-rep ol{margin:4px 0 0;padding-left:1.4em}.ys-rep .ok{color:#3E9A47;font-weight:700}"+
  ".ys-foot{font-size:13px;line-height:1.6;margin-top:12px}"+
  ".ys3d{position:relative;overflow:hidden;border-radius:10px;background:radial-gradient(ellipse at 50% 88%,rgba(206,157,91,.28),transparent 72%)}.ys3d canvas{display:block;width:100%;height:100%;touch-action:manipulation}"+
  "body:has(.ys-c3p)>.xqbot{display:none!important}"+
  ".ys3d-msg{position:absolute;left:8px;right:8px;top:50%;transform:translateY(-50%);text-align:center;font-size:13px;line-height:1.5;color:var(--muted,#8a7a66);text-wrap:balance;pointer-events:none}.ys3d.ok .ys3d-msg{display:none}.ys-c3{height:170px;margin:8px 0}.ys-c3p{position:absolute;inset:0}";document.head.appendChild(s)}

/* 文字：中、英 */
function ysTx(en){const T=(z,e)=>en?e:z,H=h=>h===0?T("左半盤","left half"):T("右半盤","right half"),W=w=>w===0?T("左翼（摺北）","left wing (north fold)"):T("右翼（摺南）","right wing (south fold)");
  return{T,H,W,
    nav:[T("壹　長坂","I Changban"),T("貳　赤壁","II Red Cliffs"),T("參　定軍山","III Mount Dingjun")],
    title:[T("橋只剩一格","One plank left"),T("三令同舟","Three orders, one fleet"),T("箭落之前","Before the arrow falls")],
    sub:[T("張飛 × 趙雲　／　殿後守橋","Zhang Fei × Zhao Yun / Hold the bridge"),T("周瑜 × 魯肅　／　三步殺","Zhou Yu × Lu Su / Mate in three"),T("黃忠 × 法正　／　限步取將","Huang Zhong × Fa Zheng / Timed capture")]}}
function ysTask(i,en,o){const{T}=ysTx(en);
  if(i===0)return T(`你是張飛的俥。撐滿 ${o.n} 步：曹軍的馬（藍框）不能過河，你的俥不能丟，也不能被將死。撐住時俥停在左半盤還是右半盤，決定赤壁擺哪一個陣。`,`You are Zhang Fei's chariot. Hold for ${o.n} moves: Cao's horse (blue box) must not cross the river, your chariot must not be lost, and you must not be checkmated. Where your chariot stands at the end, left half or right half, decides the Red Cliffs formation.`);
  if(i===1)return T("三手將死對方。三道令：周瑜連舟＝把炮架到中路；魯肅摺岸＝馬躍進、卡住將的退路；接應＝俥將死。左右兩翼各有一條殺法，俥在左翼將死算摺北、右翼算摺南。走錯 3 次會亮出要動的子。","Checkmate in three moves. Three orders: Zhou Yu links the ships = set a cannon on the middle file; Lu Su folds the bank = the horse leaps in to cut off the general's escape; Bring them in = the chariot mates. There is one mating line on each wing: mating on the left wing is the north fold, on the right wing the south fold. After 3 wrong tries, the piece to move lights up.");
  return T(`${o.n} 步內吃掉夏侯淵那輛車（藍框），而且自己不能被將死。高段的電腦會護著車，要先棄一子，把車引出來。`,`Capture Xiahou Yuan's chariot (blue box) within ${o.n} moves without being checkmated. At higher levels the computer guards it, so first sacrifice a piece to lure the chariot out.`)}
function ysDemoCap(i,en){const{T}=ysTx(en);
  return[T("示範：俥進到馬前面，卡住馬腿，馬就跳不出來。點棋子、再點落點就能走。","Demo: the chariot steps in front of the horse and blocks its leg, so the horse cannot jump out. Tap a piece, then its destination."),
    T("示範：點棋子、再點落點。炮要隔一個子才打得到——這一步只是示範，炮架在哪裡要你自己想。","Demo: tap a piece, then its destination. A cannon needs exactly one piece in between to strike. This is only a demo; where to set the cannon is up to you."),
    T("示範：點棋子、再點落點。藍框是夏侯淵的車，盯著它。","Demo: tap a piece, then its destination. The blue box is Xiahou Yuan's chariot. Keep your eye on it.")][i]}
/* 這一關的局面與規則（純資料，測試直接驗） */
function ysSetup(i,cross,wing,level){const lv=ysLv(level);
  if(i===0)return{fen:YS_CB.fen,demo:YS_CB.demo,mark:YS_CB.horse,n:YS_CB.n[lv],ai:YS_CB.ai[lv],carry:null};
  if(i===1){const P=ysCsOf(cross);return{fen:P.fen,demo:P.demo,lines:P.lines,mark:null,carry:cross==null?null:cross}}
  const P=ysDjOf(wing);return{fen:P.fen,demo:P.demo,mark:P.tgt,tgt:P.tgt,n:P.n[lv],ai:P.ai[lv],carry:wing==null?null:wing}}
/* 組 jLevel 要的關卡（G）。C＝XQCore；res＝結束時回填 */
function ysGame(i,set,en,C,res){const{T}=ysTx(en),task=ysTask(i,en,set),tx=ysTx(en);
  const base={name:tx.title[i],intro:"",skill:tx.sub[i],pass:task,star3:"",rules:{maxMistakes3:0,maxMistakes2:1}};
  if(i===0){const W=ysCbWatch({rook:C.parseSq(YS_CB.rook),horse:C.parseSq(YS_CB.horse),bd:ysFenBd(set.fen),n:set.n,
      msg:S=>S.why==="held"||S.why==="mate"?(S.tr?T(`🛡 撐住了！俥換掉前停在${tx.H(S.side)}。`,`🛡 Held! Before the trade your chariot stood on the ${tx.H(S.side)}.`):T(`🛡 撐住了！俥停在${tx.H(S.side)}。`,`🛡 Held! Your chariot stands on the ${tx.H(S.side)}.`)):S.why==="horse"?T("曹軍的馬過河了，這一段重來。","Cao's horse crossed the river. Try again."):S.why==="rook"?T("俥被吃掉了，又沒有在同一格當場換回分量相當的子，這一段重來。","Your chariot was lost without an equal trade on the same square. Try again."):T("被將死了，這一段重來。","Checkmated. Try again.")});
    res.W=W;
    return{...base,steps:[{t:"relay",say:"",start:{fen:set.fen,turn:"r"},human:"r",segs:[{who:"you",name:T("你","You"),n:set.n,keep:[],opp:{ai:set.ai},watch:W,hint:task,fail:T("俥守在馬前面、卡住馬腿，比追著吃子穩。","Guard the horse's path and block its leg rather than chasing pieces.")}]}],
      outro:T("張飛橫矛橋上，曹軍不敢過河。","Zhang Fei stands on the bridge; Cao's army dares not cross.")}}
  if(i===1){const[L0,L1]=set.lines;
    return{...base,steps:[{t:"relay",say:"",start:{fen:set.fen,turn:"r"},human:"r",segs:[{who:"you",name:T("你","You"),mode:"puzzle",solution:L0,alts:[L1],ask:task,hint:T("不是這一步。照三道令的順序：炮、馬、俥","Not this one. Follow the three orders: cannon, horse, chariot"),
      note:T("三令都到了，曹營火起。","All three orders arrived. Cao's camp is ablaze."),pick:line=>{res.wing=ysCsWing(line)}}]}],
      outro:T("東風起，連環船一起燒了起來。","The east wind rises and the chained ships burn together.")}}
  const W=ysDjWatch({tgt:C.parseSq(set.tgt),n:set.n,msg:S=>S.why==="took"?T(`🏹 第 ${S.n} 步吃下夏侯淵的車！`,`🏹 Move ${S.n}: Xiahou Yuan's chariot is taken!`):S.why==="mate"?T("✔ 將死了！","✔ Checkmate!"):S.why==="time"?T(`${set.n} 步內沒吃到夏侯淵的車，這一段重來。`,`Xiahou Yuan's chariot was not taken within ${set.n} moves. Try again.`):T("被將死了，這一段重來。","Checkmated. Try again.")});
  res.W=W;
  return{...base,steps:[{t:"relay",say:"",start:{fen:set.fen,turn:"r"},human:"r",segs:[{who:"you",name:T("你","You"),n:set.n,keep:[],opp:{ai:set.ai},watch:W,hint:task,fail:T("先用一子將軍、逼車離開，俥再去吃。","Give check with one piece to drag the chariot away, then take it.")}]}],
    outro:T("黃忠一刀斬下夏侯淵，定軍山一戰定了漢中。","Huang Zhong cut down Xiahou Yuan; Mount Dingjun decided Hanzhong.")}}
/* 戰報：這一趟三關各走了哪條路；打過的路（log）兩岸都有就顯示雙線 */
function ysReport(en){const{T,H,W}=ysTx(en),lvN=l=>T(YS_LV[l][0],YS_LV[l][1]);
  const row=(ok,a,b)=>`<li>${a}：${ok?`<span class="ok">${b}</span>`:T("還沒打","not yet")}</li>`;
  let h=`<div class="ys-rep card"><b>${T("📜 戰報","📜 Battle report")}</b><ol>`+row(YS.cross!=null,T("長坂","Changban"),YS.ctr?T(`俥換掉前停在${H(YS.cross)}`,`chariot traded on the ${H(YS.cross)}`):T(`俥停在${H(YS.cross)}`,`chariot on the ${H(YS.cross)}`))+row(YS.wing!=null,T("赤壁","Red Cliffs"),W(YS.wing))+row(!!YS.dj,T("定軍山","Mount Dingjun"),YS.dj?(YS.dj.m?T(`第 ${YS.dj.n} 步將死夏侯淵（${lvN(YS.dj.lv)}）`,`checkmated Xiahou Yuan on move ${YS.dj.n} (${lvN(YS.dj.lv)})`):T(`第 ${YS.dj.n} 步取下夏侯淵的車（${lvN(YS.dj.lv)}）`,`took Xiahou Yuan's chariot on move ${YS.dj.n} (${lvN(YS.dj.lv)})`)):"")+"</ol>";
  if(YS.log.length){const two=new Set(YS.log.map(x=>x.c+"-"+x.w)).size>1;h+=`<p class="muted" style="font-size:13px;margin:6px 0 0">${two?T("雙線戰報：","Two-road report: "):T("走完的路：","Roads finished: ")}${YS.log.map(x=>T(`${H(x.c)}→${W(x.w)}`,`${H(x.c)} → ${W(x.w)}`)).join(T("；","; "))}${two?"":T("。改寫長坂俥停的位置，可以走另一條路。"," Change where the chariot stands at Changban to take the other road.")}</p>`}
  return h+"</div>"}

/* ---------- 赤壁 3D 軍議（12/20 ASTRA-CHIBI-3D-2，開發者「周瑜、魯肅的3D歷史角色棋現在就開始整合」） ----------
   玩家在赤壁那一關按「🎭 3D 軍議」才載入（預設關；選擇跟試玩紀錄一樣只記在這個分頁 sessionStorage ysC3d，不寫進存檔）。周瑜、魯肅兩顆角色棋放在棋盤外的小舞台，不疊在棋盤上、不擋落子，棋局判定照舊。
   動作：點人物＝select（應召）；開打後點起炮＝周瑜應召、點起馬＝魯肅應召；走對第一手（炮架中路）＝周瑜 command、第二手（馬躍進）＝魯肅 command；殺完＝兩人 salute；其餘 idle。
   模型 data/chibi3d/{zhouyu,lusu}-meshopt.glb（放 CDN）：Astra 交件的行動版原檔（meshopt 壓縮、WebP 貼圖，各約 1.3 MB，在每件 1.5 MB 預算內）。
   12/21 起換回壓縮版（12/20 上線時先用解成一般 GLB 的 {zhouyu,lusu}.glb，各約 2 MB）：用遊戲現有的 GLTFLoader 加 meshoptimizer 0.24 官方解碼器 meshopt_decoder.mjs（MIT，網站根目錄，原始碼在 source/xiangqi-lab/src/）。
   WebGL、WebAssembly（解碼器要用）、模型、WebP 貼圖任一不行 → 舞台換成一行小字，棋局照 2D 走；舞台離開頁面（換頁、重來、下一關）就停迴圈、釋放模型（幾何、材質、貼圖）和 renderer。
   減少動態＝靜態站姿、不播動作。造型與動作是遊戲演繹。 */
const YS_C3H=80;   /* 直式剩下不到這個高度（px）就不放舞台（小手機棋盤優先） */
const YS_C3={z:"data/chibi3d/zhouyu-meshopt.glb",l:"data/chibi3d/lusu-meshopt.glb"};
const ysC3On=()=>{try{return sessionStorage.getItem("ysC3d")==="1"}catch(e){return false}};
function ysC3Set(on){try{if(on)sessionStorage.setItem("ysC3d","1");else sessionStorage.removeItem("ysC3d")}catch(e){}}
function ysC3Ok(){try{if(typeof document==="undefined"||typeof WebAssembly!=="object")return false;const c=document.createElement("canvas");return!!(c.getContext("webgl2")||c.getContext("webgl"))}catch(e){return false}}
const ysC3Rm=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
let YS_C3M=null;
/* three.min.js、GLTFLoader、meshopt 解碼器：跟其他 3D 頁同一套載法（OFF＝正式站單檔版，檔案在網站根目錄）；解碼器的 WebAssembly 準備好（ready）才算載好，失敗就整個重來、舞台走 fail */
function ysC3Mods(){return YS_C3M||(YS_C3M=(async()=>{const off=typeof OFF!=="undefined"&&OFF,u=f=>new URL(off?f:"/m/"+f,location.href).href;
  await loadScript(off?"three.min.js":"/m/three.min.js");if(!window.THREE)throw new Error("three");
  const[G,D]=await Promise.all([import(u("GLTFLoader.mjs")),import(u("meshopt_decoder.mjs"))]);await D.MeshoptDecoder.ready;return{GLTFLoader:G.GLTFLoader,MeshoptDecoder:D.MeshoptDecoder}})().catch(e=>{YS_C3M=null;throw e}))}
/* 一顆角色棋（照 Astra 交件的 piece.mjs：每次一份獨立的動作狀態；dispose 只釋放這顆自己載的資源） */
async function ysC3Piece(T,K,buf){const ld=new K.GLTFLoader();ld.setMeshoptDecoder(K.MeshoptDecoder);const g=await ld.parseAsync(buf,"");const root=g.scene,mx=new T.AnimationMixer(root),A=new Map((g.animations||[]).map(c=>[c.name,mx.clipAction(c)]));
  const play=k=>{const a=A.get(k);if(!a)return false;mx.stopAllAction();const id=k==="idle";a.setLoop(id?T.LoopRepeat:T.LoopOnce,id?Infinity:1);a.clampWhenFinished=!id;a.reset().play();mx.update(0);return true};
  const fin=()=>play("idle");mx.addEventListener("finished",fin);
  const dispose=()=>{mx.removeEventListener("finished",fin);mx.stopAllAction();mx.uncacheRoot(root);root.removeFromParent();const used=new Set(),bm=new Set();
    root.traverse(o=>{if(!o.isMesh)return;used.add(o.geometry);if(o.skeleton)used.add(o.skeleton);for(const m of[o.material].flat()){if(!m)continue;used.add(m);for(const x of Object.values(m))if(x&&x.isTexture){used.add(x);if(x.image&&x.image.close)bm.add(x.image)}}});
    for(const x of used)try{x.dispose&&x.dispose()}catch(e){}for(const b of bm)try{b.close()}catch(e){}};
  play("idle");return{root,play,clips:[...A.keys()],tick:s=>{if(Number.isFinite(s)&&s>=0)mx.update(s)},dispose}}
/* 赤壁棋局事件 → 舞台動作（c3.c＝舞台；還沒載好就不播）：點起馬＝魯肅應召、點起其他子＝周瑜應召；第 1 手對（炮）＝周瑜發令、第 2 手對（馬）＝魯肅發令；殺完＝兩人致意 */
function ysC3Wire(G,c3){const sg=G.steps[0].segs[0],pk=sg.pick;sg.onSel=(sq,pc)=>{if(c3.c)c3.c.ev(pc==="N"?"l":"z","select")};
  sg.onOk=j=>{if(c3.c&&(j===0||j===2))c3.c.ev(j===0?"z":"l","command")};sg.pick=line=>{if(pk)pk(line);if(c3.c)c3.c.ev("b","salute")};return sg}
/* 舞台：host 是空的區塊（大小由外面決定）；回傳 {ev(誰,動作), end()}。誰＝z 周瑜、l 魯肅、b 兩人 */
function ysC3Stage(host,en){const T=(z,e)=>en?e:z,RM=ysC3Rm();host.classList.add("ys3d");host.innerHTML="";
  const cv=document.createElement("canvas"),msg=document.createElement("div");msg.className="ys3d-msg";msg.textContent=T("3D 軍議載入中…","Loading the 3D council…");
  cv.setAttribute("role","img");cv.setAttribute("aria-label",T("周瑜、魯肅 3D 角色棋","Zhou Yu and Lu Su, 3D character pieces"));host.append(cv,msg);
  const S={dead:false,ok:false,P:{},r:null,raf:0,last:0,w:0,h:0,dirty:true,ro:null,tm:0,n:0,e:0};let scene=null,cam=null;
  const end=()=>{if(S.dead)return;S.dead=true;cancelAnimationFrame(S.raf);clearInterval(S.tm);try{S.ro&&S.ro.disconnect()}catch(e){}
    for(const k in S.P)try{S.P[k].dispose()}catch(e){}S.P={};if(S.r){try{S.r.renderLists&&S.r.renderLists.dispose();S.r.dispose();S.r.forceContextLoss&&S.r.forceContextLoss()}catch(e){}S.r=null}scene=null;cam=null};
  const fail=why=>{if(S.dead)return;end();host.classList.add("off");msg.textContent=T("3D 軍議載入不到，棋局照 2D 繼續。","The 3D council could not load; the game continues in 2D.");try{console.warn("ys3d:",why&&why.message||why)}catch(e){}};
  const fit=()=>{const w=host.clientWidth|0,h=host.clientHeight|0;if(!S.r||w<2||h<2||(w===S.w&&h===S.h))return;S.w=w;S.h=h;S.r.setSize(w,h,false);cam.aspect=w/h;
    const tn=Math.tan(cam.fov*Math.PI/360),dh=2.2/2/tn,dw=2.5/2/(tn*cam.aspect);cam.position.set(0,1.18,Math.max(dh,dw)+.4);cam.lookAt(0,1.02,0);cam.updateProjectionMatrix();S.dirty=true};
  const draw=()=>{if(S.r&&scene){fit();S.r.render(scene,cam);S.n++;S.dirty=false}};
  const loop=t=>{if(S.dead)return;if(!host.isConnected)return end();S.raf=requestAnimationFrame(loop);if(document.hidden){S.last=0;return}
    const dt=S.last?Math.min(.1,(t-S.last)/1000):0;S.last=t;if(!RM){for(const k in S.P)S.P[k].tick(dt);S.dirty=true}if(S.dirty)draw()};
  (async()=>{if(!ysC3Ok())throw new Error("webgl/wasm");const K=await ysC3Mods();if(S.dead)return;const TH=window.THREE;
    const bufs=await Promise.all([YS_C3.z,YS_C3.l].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+" "+r.status);return r.arrayBuffer()})));if(S.dead)return;
    const[pz,pl]=await Promise.all(bufs.map(b=>ysC3Piece(TH,K,b)));if(S.dead){pz.dispose();pl.dispose();return}S.P={z:pz,l:pl};
    const r=new TH.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:"low-power"});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.outputEncoding=TH.sRGBEncoding;r.setClearColor(0,0);S.r=r;
    scene=new TH.Scene();cam=new TH.PerspectiveCamera(30,1,.1,50);scene.add(new TH.HemisphereLight(0xfff3df,0x3a2c24,1.15));const dl=new TH.DirectionalLight(0xffffff,1.25);dl.position.set(2.5,4,5);scene.add(dl);
    pz.root.position.set(-.62,0,0);pz.root.rotation.y=.28;pl.root.position.set(.62,0,0);pl.root.rotation.y=-.28;scene.add(pz.root,pl.root);
    S.ok=true;host.classList.add("ok");msg.textContent="";
    cv.addEventListener("pointerup",e=>{const b=cv.getBoundingClientRect();api.ev(e.clientX-b.left<b.width/2?"z":"l","select")});
    if(typeof ResizeObserver==="function"){S.ro=new ResizeObserver(()=>{S.dirty=true;if(RM)draw()});S.ro.observe(host)}
    if(RM){draw();S.tm=setInterval(()=>{if(!host.isConnected)end()},1000)}else S.raf=requestAnimationFrame(loop)})().catch(fail);
  const api={ev(who,k){if(!S.ok||S.dead||RM)return;const ok=(who==="b"?["z","l"]:[who]).map(w=>S.P[w]&&S.P[w].play(k)?w:"").join("");if(ok)host.dataset.c3ev=ok+":"+k+":"+(++S.e)},end,get S(){return S},get info(){return S.r?{geo:S.r.info.memory.geometries,tex:S.r.info.memory.textures,frames:S.n}:null}};
  return api}

function YishouGo(v,i){ysCss();ysLoad();const en=ysEn(),tx=ysTx(en),{T}=tx;
  i=Math.max(0,Math.min(2,+i|0));YS.st=i;ysSave();
  try{setTop(T("🎲 一手千秋・試玩","🎲 One Move, A Thousand Autumns (trial)"),"^#/battle");setTabs(false)}catch(e){}
  try{if(typeof jRunSet==="function")jRunSet(null,"jRunE")}catch(e){}   /* 上一盤沒打完的棋局進度不留（試玩關掉＝沒發生） */
  v.className="view";const c3ok=i===1&&ysC3Ok(),c3on=c3ok&&ysC3On();const C=window.XQCore,set=ysSetup(i,YS.cross,YS.wing,YS.level),B=(label,act,o)=>`<button class="btn${o&&o.ghost?" ghost":""}" data-a="${act}"${o&&o.off?" disabled":""}>${label}</button>`;
  const carry=i===0?"":i===1?(set.carry==null?T("預設局面（還沒打長坂）","Default position (Changban not played yet)"):(YS.ctr?T(`承接長坂：俥換掉前停在${tx.H(set.carry)}`,`Carried from Changban: chariot traded on the ${tx.H(set.carry)}`):T(`承接長坂：俥停在${tx.H(set.carry)}`,`Carried from Changban: chariot on the ${tx.H(set.carry)}`)))
    :(set.carry==null?T("預設局面（還沒打赤壁）","Default position (Red Cliffs not played yet)"):T(`承接赤壁：走了${tx.W(set.carry)}`,`Carried from Red Cliffs: ${tx.W(set.carry)}`));
  const lvSel=i===1?"":`<div class="ys-lv"><b>${T("難度","Difficulty")}</b><select class="btn ghost" data-a="lv" aria-label="${T("難度","Difficulty")}">`+YS_LV.map((z,k)=>`<option value="${k}"${k===YS.level?" selected":""}>${T(z[0],z[1])}</option>`).join("")+`</select><span>${T(`電腦 ${set.ai} 級、${set.n} 步`,`Computer level ${set.ai}, ${set.n} moves`)}</span></div>`;
  v.innerHTML=`<div class="pad ys"><div class="ys-nav">${tx.nav.map((z,k)=>B(z,"go"+k,{ghost:k!==i})).join("")}</div>
    <div class="ys-main"><div><div class="ys-bd" id="ysBd"></div><p class="ys-cap">${ysDemoCap(i,en)}</p></div>
    <div class="ys-side card"><div class="ys-sub">${tx.sub[i]}</div><h2>${tx.title[i]}</h2>${carry?`<div class="ys-sub">${carry}</div>`:""}<div class="ys-task" role="note">${ysTask(i,en,set)}</div>${c3on?`<div class="ys-c3" id="ysC3"></div>`:""}${lvSel}
    <div class="ys-ctl">${B(T("開始這一關 ›","Start this battle ›"),"play")}${B(T("重播示範","Replay demo"),"demo",{ghost:1})}${c3ok?B(c3on?T("🎭 3D 軍議：開","🎭 3D council: on"):T("🎭 3D 軍議：關","🎭 3D council: off"),"c3",{ghost:1}):""}</div>${YS.cross!=null||YS.wing!=null||YS.dj||YS.log.length?ysReport(en):""}</div></div>
    <p class="muted ys-foot">${T("古戰場機制試玩：不計分、不影響戰役進度；紀錄只留在這個分頁，關掉就清空。三戰串場是遊戲演繹。","Battlefield mechanic trial: no score, no effect on campaign progress. Records stay in this tab only and clear when it closes. Linking the three battles is a game invention.")}
    <br><a href="#/battle">${T("‹ 回古戰場","‹ Back to battlefields")}</a></p></div>`;
  /* 示範一步：先框出要盯的子，再畫箭頭，最後落子；可以重播 */
  let tm=[];const bd=typeof Board==="function"?Board():null,host=v.querySelector("#ysBd"),c3=c3on&&v.querySelector("#ysC3")?ysC3Stage(v.querySelector("#ysC3"),en):null;
  const demo=()=>{tm.forEach(clearTimeout);tm=[];if(!bd||!host)return;const b=C.parseFen(set.fen),f=C.parseSq(set.demo.slice(0,2)),t=C.parseSq(set.demo.slice(2,4)),hint=set.mark?[C.parseSq(set.mark)]:[];
    bd.draw(b,{hint});tm.push(setTimeout(()=>{if(v.isConnected)bd.draw(b,{hint,sel:f,targets:[t],last:{f,t},arrow:true,forceArrow:true})},700),setTimeout(()=>{if(v.isConnected)bd.draw(C.make(b,f,t),{last:{f,t}});if(c3)c3.ev("z","command")},1900))};   /* 赤壁示範是炮架中路＝周瑜發令 */
  if(bd&&host){host.append(bd.svg);demo()}
  v.querySelectorAll("[data-a]").forEach(b=>{const a=b.dataset.a;if(a==="lv"){b.onchange=()=>{YS.level=ysLv(+b.value);ysSave();YishouGo(v,i)};return}
    b.onclick=()=>{try{vibrate(5)}catch(e){}if(/^go\d$/.test(a)){const n=+a[2];if(location.hash!=="#/battle/yishou/"+n)location.hash="#/battle/yishou/"+n;else YishouGo(v,n);return}
      if(a==="demo")return demo();if(a==="c3"){ysC3Set(!c3on);return YishouGo(v,i)}if(a==="play"){tm.forEach(clearTimeout);ysPlay(v,i,set)}}});
  return{}}
/* 開打：照 qqBlockGo 臨時組一個 relay 關卡丟給 jLevel（jRunE、intro 已看過） */
function ysPlay(v,i,set){const en=ysEn(),tx=ysTx(en),{T}=tx,C=window.XQCore,res={},G=ysGame(i,set,en,C,res),id="ys:"+i+":"+(set.carry==null?"d":set.carry)+":"+YS.level;
  jRunSet({id,k:0,miss:0,hint:false,intro:1},"jRunE");
  /* 赤壁 3D 軍議：棋局事件接到舞台（掛鉤出錯不影響走棋；舞台還沒載好時事件不補播） */
  const c3=i===1&&ysC3Ok()&&ysC3On()?{c:null}:null;
  if(c3)ysC3Wire(G,c3);
  const nx=i===0?[T("前往赤壁 ›","On to Red Cliffs ›"),()=>{location.hash="#/battle/yishou/1"}]:i===1?[T("循著這一翼登定軍山 ›","On to Mount Dingjun ›"),()=>{location.hash="#/battle/yishou/2"}]:[T("看三戰戰報 ›","See the three-battle report ›"),()=>YishouGo(v,2)];
  jLevel(v,{id,name:tx.title[i]},{G,rk:"jRunE",icon:"🎲",back:"^#/battle",title:T("一手千秋・試玩","One Move, A Thousand Autumns (trial)"),solo:true,
    done:stars=>{if(i===0)ysDone(0,{side:res.W.S.side,tr:res.W.S.tr});else if(i===1)ysDone(1,{wing:res.wing});else ysDone(2,{n:res.W.S.n,why:res.W.S.why});return stars},
    line:()=>i===0?(YS.ctr?T(`俥換掉前停在${tx.H(YS.cross)}，赤壁擺${YS.cross?"乙":"甲"}陣`,`Chariot traded on the ${tx.H(YS.cross)}: Red Cliffs formation ${YS.cross?"B":"A"}`):T(`俥停在${tx.H(YS.cross)}，赤壁擺${YS.cross?"乙":"甲"}陣`,`Chariot on the ${tx.H(YS.cross)}: Red Cliffs formation ${YS.cross?"B":"A"}`)):i===1?T(`走了${tx.W(YS.wing)}`,`You took the ${tx.W(YS.wing)}`):(YS.dj&&YS.dj.m?T(`第 ${YS.dj.n} 步將死夏侯淵`,`Checkmated Xiahou Yuan on move ${YS.dj.n}`):T(`第 ${YS.dj?YS.dj.n:"?"} 步取下夏侯淵的車`,`Took Xiahou Yuan's chariot on move ${YS.dj?YS.dj.n:"?"}`)),
    next:nx,
    onFail:(msg,run)=>{v.className="view";v.innerHTML=`<div class="pad"><div class="card" style="text-align:center;line-height:1.8"><div style="font-size:40px">💪</div><p>${esc(msg)}</p><button class="btn" id="ysR" style="width:100%">${T("再試這一關","Try this battle again")}</button><button class="btn ghost" id="ysB" style="width:100%;margin-top:6px">${T("回這一關的說明","Back to the briefing")}</button></div></div>`;
      v.querySelector("#ysR").onclick=run;v.querySelector("#ysB").onclick=()=>YishouGo(v,i)}});
  /* 舞台放在棋盤頁「動作鈕上面那塊空白」（boardPage 的 flex:1 空格）：直式只用剩下的高度、不壓縮棋盤；橫式（棋盤在左欄）給固定高度。重來、下一關換頁時舞台自己釋放 */
  if(c3){let n=0;const mount=()=>{if(!v.isConnected)return;const acts=v.querySelector("#acts"),sp=acts&&acts.previousElementSibling;
      if(!sp||sp.id||sp.className||!v.querySelector("#bbox")){if(++n<120)requestAnimationFrame(mount);return}if(sp.querySelector(".ys3d"))return;
      const grid=getComputedStyle(v).display==="grid";sp.style.position="relative";sp.style.minHeight="0";if(grid)sp.style.height="clamp(120px,34vh,230px)";
      /* 12/20 驗收：直式的說明字（#note）晚一點才排好，空白會從 87px 縮到 21px——不只量一次，改成一直盯著：夠高才放、縮到不夠就收掉並釋放，再長高再放 */
      const put=()=>{if(!v.isConnected){try{ro&&ro.disconnect()}catch(e){}return}const ok=grid||sp.clientHeight>=YS_C3H;
        if(ok&&!c3.c){const h=document.createElement("div");h.className="ys-c3p";sp.append(h);c3.c=ysC3Stage(h,en)}
        else if(!ok&&c3.c){c3.c.end();c3.c=null;sp.querySelectorAll(".ys-c3p").forEach(e=>e.remove())}};
      let ro=null;if(typeof ResizeObserver==="function"){ro=new ResizeObserver(()=>put());ro.observe(sp)}setTimeout(put,600)};requestAnimationFrame(mount)}}
/* ---------- 一手千秋到這裡 ---------- */
