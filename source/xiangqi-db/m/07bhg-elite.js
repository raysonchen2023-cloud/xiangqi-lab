/* ---------- W174 星門圍城強敵關（第一支，開發者 12/02 選單「先做強敵屬性，借將下一支」）----------
   圍城照解鎖順序（SG2G.ORD：易 1～8、中 1～8、難 1～8，序章不算）每第 5、10、15、20…關是「強敵關」，固定掛一個強敵屬性。
   屬性照「第幾關」決定（第 5 關＝第 1 種、第 10 關＝第 2 種…輪替），不靠亂數，同一關各裝置都一樣。不加新棋規，只用開局本來就有的參數：
     強將 elv＝敵方棋子等級 +3（關卡資料本來就有 elv 欄，SG2G.boot 照它算數值）；
     伏兵 add＝開局盤面多一隻車（沒得加就換馬、炮），擺在敵方底線附近、不佔星門與補給點，擺完盤面要合法（雙方將帥都在、不照面、紅方沒被將、有步可走）；
     急援 wv＝星門每一波援軍提早 1 回合（最早第 1 回合結束）；
     鐵壁 hp＝敵方將帥體力 ×1.5。
   接法（都不改原檔）：這支排在 07sg2-siege2.js 後面（要 SG2G 的關卡順序與規則），
     ① 載入時把強敵關的 GSV.LV[n] 換成複本（加 elv、sgel，th 後面接「強敵關：○○」：選關卡片的讀螢幕標籤念得到）；GSV.lvOf 讀的就是 GSV.LV，所以開局拿到的是這份；
     ② 包 GSV.startFen：伏兵關的開局 FEN 多那一子（盤面、3D、棋譜檢討都讀同一份盤面）；
     ③ 包 SG2G.boot：急援、鐵壁開局後改 td；強敵關開局 1.6 秒跳一句吐司並交給 axSay 念（英文在 07i18n I18N_EN）。
   獎勵、失敗照舊；不是強敵關的關一律原樣回傳。前綴 sgel／SGEL。 */
const SGEL_KINDS=[{id:"elv",nm:"強將"},{id:"add",nm:"伏兵"},{id:"wv",nm:"急援"},{id:"hp",nm:"鐵壁"}];
const SGEL_EVERY=5,SGEL_ELV=3,SGEL_HP=1.5,SGEL_TOAST_MS=1600;
/* 伏兵候選格 [路,線]（紅方看過去，線 10＝黑底線），照順序挑第一個能放的 */
const SGEL_SPOTS=[[1,10],[9,10],[2,10],[8,10],[3,10],[7,10],[1,9],[9,9],[2,9],[8,9],[1,8],[9,8],[2,8],[8,8],[3,8],[7,8]];
const SGEL_PBN={r:"車",n:"馬",c:"砲"};
/* 第幾關（照解鎖順序，1 起算）；不在 ORD 裡（序章、車輪戰）回 0 */
function sgelPos(n){try{return typeof SG2G!=="undefined"?SG2G.ORD.indexOf(+n)+1:0}catch(e){return 0}}
/* 伏兵要擺的子：[子,格] 或 null。盤面＝原本的開局（GSV.startBoard），子數連援軍算不超過標準的棋種才加（車→馬→炮），不放在星門、補給點上 */
function sgelAddOf(n){if(typeof GSV==="undefined"||typeof SG2==="undefined")return null;const b=GSV.startBoard(n),pl=GSV.plan(n);if(!b||!pl)return null;
  const busy=new Set(pl.waves.map(w=>w.sq).concat(pl.dp.map(d=>d.sq)));
  for(const p of["r","n","c"]){const cnt=b.filter(x=>x===p).length+pl.waves.filter(w=>w.p===p).length;if(cnt>=GSV.STD[p])continue;
    for(const[lu,xi]of SGEL_SPOTS){const q=GSV.LSQ(lu,xi);if(b[q]||busy.has(q)||!GSV.canStand(p,q))continue;const x=b.slice();x[q]=p;if(sgelBad(x))continue;return[p,q]}}
  return null}
/* 盤面不合法：將帥不齊、照面、任一方被將、紅方沒有步可走 */
function sgelBad(b){if(b.indexOf("K")<0||b.indexOf("k")<0||SG2.facing(b))return true;const S=SG2.mkState(b,()=>1,()=>1);
  if(SG2.inCheck(S,"r")||SG2.inCheck(S,"b"))return true;return!SG2.legal(S,"r").length}
/* 這一關的強敵屬性：{id,nm,t(說明),…}；不是強敵關回 null。伏兵擺不下就改用強將（不掛一個沒作用的名字） */
function sgelOf(n){const pos=sgelPos(n);if(!pos||pos%SGEL_EVERY)return null;let K=SGEL_KINDS[(pos/SGEL_EVERY-1)%SGEL_KINDS.length],add=null;
  if(K.id==="add"){add=sgelAddOf(n);if(!add)K=SGEL_KINDS[0]}
  const t=K.id==="elv"?"敵方棋子等級 +"+SGEL_ELV:K.id==="add"?"敵方開局多一隻"+SGEL_PBN[add[0]]:K.id==="wv"?"星門援軍每波提早 1 回合":"敵方將帥體力 ×"+SGEL_HP;
  return{id:K.id,nm:K.nm,pos,add,t,say:"強敵關："+K.nm+"——"+t}}
/* ① 關卡資料：強敵關換成複本 */
function sgelInit(){if(typeof GSV==="undefined"||typeof SG2G==="undefined"||GSV.sgel)return;GSV.sgel=1;
  for(const n of SG2G.ORD){const E=sgelOf(n);if(!E)continue;const V=GSV.LV[n],o={sgel:E.id};
    o.th=(V.th?V.th+"・":"")+E.say;   /* 12/11 文字盤查 C-4：照吐司原句（破折號）接，英文字典才對得到（07i18n I18N_EN「強敵關：…——…」） */
    if(E.id==="elv")o.elv=(+V.elv||SG2G.ELV(n))+SGEL_ELV;
    GSV.LV[n]=Object.assign({},V,o)}
  /* ② 伏兵：開局 FEN 多一子（其他關照原本的回傳） */
  const F0=GSV.startFen;GSV.startFen=function(n,C){const f=F0.apply(this,arguments),E=sgelOf(n);if(!E||!E.add)return f;const b=GSV.startBoard(n);b[E.add[1]]=E.add[0];return C.fen(b,"r").split(" ")[0]};
  /* ③ 開局：急援、鐵壁改 td；吐司 */
  const B0=SG2G.boot;SG2G.boot=function(cfg,P,C){const td=B0.apply(this,arguments);try{sgelBoot(td,P)}catch(e){try{console.warn("[sgel]",e)}catch(z){}}return td}}
function sgelBoot(td,P){const E=td&&sgelOf(td.lv);if(!E)return td;td.sgel=E.id;
  if(E.id==="wv")for(const w of td.waves)if(w.st==="wait")w.at=Math.max(1,w.at-1);
  if(E.id==="hp"){const S=td.s,k=SG2.kingOf(S.b,"b");if(k>=0){const x=Math.round(S.x[k]*SGEL_HP);S.h[k]=S.x[k]=x}}
  if(typeof window!=="undefined"&&typeof toast==="function"&&typeof setTimeout==="function"){const J=P&&P.journey,msg="⚔ "+E.say;
    setTimeout(()=>{try{if(J&&typeof gsvStill==="function"&&!gsvStill(J)())return;toast(msg);if(typeof axSay==="function")axSay(msg)}catch(e){}},SGEL_TOAST_MS)}
  return td}
sgelInit();
