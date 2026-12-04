/* ---------- W87（P2）九派地底迷宮：24 張外觀圖接進遊戲（開發者 12/04 22:30 選單選「先做『看得到』」）----------
   選項原文：「新增『地底珍藏』頁：拿到的頭像框、收藏品、棋盤／棋子外觀都看得到圖，開寶箱時也跳出圖。缺的 13 項補進寶箱，寶箱數不夠的層補箱子。
   外觀還不能真的換上棋盤，另開工單。」
   ・JH_MZ_PRIZE：24 張圖各對到哪一派第幾層、哪一種獎勵（k）：frame＝頭像框、face＝頭像、relic＝收藏品、skin＝棋盤／棋子外觀。
   ・寶箱獎勵 rew：這支排在各層都登記完之後（m.html 在 07sfz-bounty.js 後面；不叫 07z9m-：既有測試要 07z9m-vault.js 是最後一支 07z9m- 檔、後面緊接 07sfz-secret2.js），照表補進該層——skin 換掉佔位的「古譜殘頁」（page），
     頭像、頭像框、收藏品換掉沿用第一層的第三項（box）；找不到可換的才接在後面。每一層都換成新的陣列，不動第一層共用的那一份。
     寶箱數不夠的層（飛相、起馬第三層，起馬第二層）在該層的地圖補一個 C。開箱照舊輪流發（07z9m-maze.js），每一項都拿得到。
   ・圖只放 CDN（data/mazeprize/<名>.webp，不進倉庫）；同源 404 由 00-util 的全域監聽改抓 CDN，這裡的 onerror 先等那一次，CDN 也載不到才拿掉圖、只留文字（W109）。
     JH_MZ_PRIZE_CDN＝false 時正式玩家不出圖，只有開發用開關（localStorage xqScwDev=1）才出。
   ・開寶箱的訊息、走完一層的浮層帶圖（07z9m-maze.js 只加兩個 typeof 掛鉤）；「地底珍藏」頁在選層視窗與走完一層的浮層各放一顆入口。
   ・外觀只展示、不能裝備（另開工單）。 */
let JH_MZ_PRIZE_CDN=true;
function jhMzPrizeOn(){if(JH_MZ_PRIZE_CDN)return true;try{return localStorage.getItem("xqScwDev")==="1"}catch(e){return false}}
const JH_MZ_PRIZE=[
  {sid:"advisor_corner",n:2,k:"frame",f:"avatar_corner2_abacus",zh:"頭像框「算盤珠璣」",en:"Avatar frame: Abacus beads"},
  {sid:"horse",n:2,k:"face",f:"avatar_horse2_courier_horse",zh:"頭像「徐州快馬」",en:"Avatar: Xuzhou courier horse"},
  {sid:"pawn",n:2,k:"frame",f:"avatar_pawn2_lake_moon",zh:"頭像框「揚州月」",en:"Avatar frame: Yangzhou moon"},
  {sid:"same_cannon",n:2,k:"face",f:"avatar_same2_salt_crystal",zh:"頭像「霜鹽結晶」",en:"Avatar: Frost-salt crystal"},
  {sid:"screen",n:2,k:"frame",f:"avatar_screen2_stone_beast",zh:"頭像框「中都石獸」",en:"Avatar frame: Zhongdu stone beast"},
  {sid:"central",n:3,k:"relic",f:"prize_central3_iron_scroll",zh:"收藏品「鎮河鐵卷」",en:"Keepsake: the river-guard iron scroll"},
  {sid:"advisor_corner",n:3,k:"relic",f:"prize_corner3_imperial_pieces",zh:"收藏品「大明御製棋子」",en:"Keepsake: imperial Ming chess pieces"},
  {sid:"cross_palace",n:3,k:"relic",f:"prize_cross3_paper_scroll",zh:"收藏品「仿澄心堂紙殘卷」",en:"Keepsake: a scrap of imitation Chengxintang paper"},
  {sid:"elephant",n:3,k:"relic",f:"prize_elephant3_exam_paper",zh:"收藏品「童生考卷」",en:"Keepsake: a young candidate's exam paper"},
  {sid:"horse",n:3,k:"relic",f:"prize_horse3_courier_box",zh:"收藏品「急遞銅匣」",en:"Keepsake: the express courier's bronze case"},
  {sid:"opposite_cannon",n:3,k:"relic",f:"prize_opp3_opera_score",zh:"收藏品「絕密戲曲殘譜」",en:"Keepsake: a secret opera score fragment"},
  {sid:"palace_horse",n:3,k:"relic",f:"prize_palace3_woodblock",zh:"收藏品「萬曆孤本雕版」",en:"Keepsake: a unique Wanli-era woodblock"},
  {sid:"pawn",n:3,k:"relic",f:"prize_pawn3_spring_seat",zh:"收藏品「聽泉石座」",en:"Keepsake: the spring-listening stone seat"},
  {sid:"same_cannon",n:3,k:"relic",f:"prize_same3_salt_ticket",zh:"收藏品「灶戶的鹽票」",en:"Keepsake: a salt-boiler's salt ticket"},
  {sid:"screen",n:3,k:"relic",f:"prize_screen3_bronze_board",zh:"收藏品「殘局銅盤」",en:"Keepsake: the bronze endgame tray"},
  {sid:"central",n:3,k:"skin",f:"skin_central3_board_grainboat",zh:"外觀「漕運官船棋盤」",en:"Board look: grain-boat timber board"},
  {sid:"advisor_corner",n:3,k:"skin",f:"skin_corner3_board_nanmu",zh:"外觀「金絲楠木棋盤」",en:"Board look: golden nanmu board"},
  {sid:"cross_palace",n:3,k:"skin",f:"skin_cross3_board_bamboo",zh:"外觀「竹簾焙紙棋盤」",en:"Board look: bamboo-screen paper board"},
  {sid:"elephant",n:3,k:"skin",f:"skin_elephant3_board_examhall",zh:"外觀「水墨貢院棋盤」",en:"Board look: ink-wash exam hall board"},
  {sid:"horse",n:3,k:"skin",f:"skin_horse3_board_relay",zh:"外觀「烽火驛站棋盤」",en:"Board look: beacon relay station board"},
  {sid:"opposite_cannon",n:3,k:"skin",f:"skin_opp3_board_stage",zh:"外觀「戲台木雕棋盤」",en:"Board look: carved opera stage board"},
  {sid:"palace_horse",n:3,k:"skin",f:"skin_palace3_pieces_huimo",zh:"外觀「徽墨黑檀棋子」",en:"Piece look: Hui ink and ebony pieces"},
  {sid:"pawn",n:3,k:"skin",f:"skin_pawn3_pieces_taihu",zh:"外觀「太湖青石棋」",en:"Piece look: Taihu bluestone pieces"},
  {sid:"same_cannon",n:3,k:"skin",f:"skin_same3_board_saltwood",zh:"外觀「百年鹽木棋盤」",en:"Board look: century-old salt-wood board"}];
/* 補進寶箱時換掉哪一種：外觀換佔位的古譜殘頁，其他換沿用第一層的第三項 */
const JH_MZ_PRIZE_SLOT={skin:"page",frame:"box",face:"box",relic:"box"};
const JH_MZ_PRIZE_KIND=[["frame face",["頭像與頭像框","Avatars and frames"]],["relic",["收藏品","Keepsakes"]],["skin",["棋盤與棋子外觀","Board and piece looks"]]];
/* 這一層（設定物件）是哪一派第幾層，對到表上的哪幾項 */
const jhMzPrizeAt=L=>L?JH_MZ_PRIZE.filter(e=>e.sid===L.sid&&e.n===(L.layer||1)):[];
function jhMzPrizeOf(L,k){return jhMzPrizeAt(L).find(e=>e.k===k)||null}
function jhMzPrizeLv(e){try{const B=JH_MZ_LV[e.sid];if(!B)return null;const L=jhMzLvN(e.sid,e.n);return L&&(L.layer||1)===e.n?L:null}catch(x){return null}}
/* 照表把 13 項補進各層的 rew（已經有同一種的不動） */
function jhMzPrizeApply(){for(const e of JH_MZ_PRIZE){const L=jhMzPrizeLv(e);if(!L)continue;if(L.rew.some(r=>r.k===e.k))continue;
  const R=L.rew.slice(),i=R.findIndex(r=>r.k===JH_MZ_PRIZE_SLOT[e.k]),w={k:e.k,zh:e.zh,en:e.en};if(i>=0)R[i]=w;else R.push(w);L.rew=R}}
try{jhMzPrizeApply()}catch(e){}
/* 圖載不到：00-util 剛改成 CDN 就等那一次；CDN 也載不到（或根本沒改）才拿掉圖，只留旁邊的文字 */
function jhMzPrizeFail(im){if(!im)return;const u=String((im.getAttribute&&im.getAttribute("src"))||im.src||"");
  if(im.dataset&&im.dataset.cdnTry&&typeof XQ_CDN==="string"&&u.indexOf(XQ_CDN)===0&&im._mzpCdn!==u){im._mzpCdn=u;return}
  const p=im.parentNode;try{im.remove()}catch(x){}if(p&&p.classList)p.classList.add("nopic")}
function jhMzPrizeImg(e,px,cls){if(!e||!jhMzPrizeOn())return"";const s=Math.max(16,Math.floor(+px||64));
  return`<img class="${cls||"jh-mzp-img"}" src="data/mazeprize/${e.f}.webp" alt="" width="${s}" height="${s}" loading="lazy" decoding="async" data-mzp="${e.f}" onerror="jhMzPrizeFail(this)">`}
/* 07z9m-maze.js 開箱訊息的掛鉤：這一層的這一種獎勵有圖就回小圖，沒有回 "" */
function jhMzPrizePic(L,k,px){jhMzPrizeCss();return jhMzPrizeImg(jhMzPrizeOf(L,k),px||56)}
/* 07z9m-maze.js 走完一層的浮層掛鉤：這一趟拿到的圖＋「地底珍藏」入口 */
function jhMzPrizeFin(S){const L=S&&S.lv,got=jhMzPrizeAt(L).filter(e=>S.bag&&S.bag[e.k]>0);if(!jhMzPrizeAt(L).length)return"";jhMzPrizeCss();
  const cells=got.map(e=>`<span>${jhMzPrizeImg(e,64,"jh-mzp-im")}<i>${esc(jhL(e.zh,e.en))}</i></span>`).join("");
  return(cells?`<div class="jh-mzp-got">${cells}</div>`:"")+`<p><button type="button" data-a="mzprize">${esc(jhL("🗝 地底珍藏","🗝 Underground treasures"))}</button></p>`}
const jhMzPrizeHas=e=>{const L=jhMzPrizeLv(e);if(!L)return false;try{return jhMzGet(L)[e.k]>0}catch(x){return false}};
const jhMzPrizeWhere=e=>{const B=JH_MZ_LV[e.sid],L=jhMzPrizeLv(e);if(!B||!L)return"";const b=B.back||["",""],nm=L.lvName||["",""];
  return jhL(String(b[0]).replace(/^回/,"")+"・"+nm[0],String(b[1]).replace(/^Back to (the )?/,"")+" · "+nm[1])};
/* 「地底珍藏」頁的內容（純 HTML，測試直接看）：拿過的顯示圖和名稱，還沒拿到的顯示「？」和在哪一派第幾層 */
function jhMzPrizeHtml(){const n=JH_MZ_PRIZE.filter(jhMzPrizeHas).length;
  let h=`<p class="muted">${esc(jhL(`已收集 ${n}／${JH_MZ_PRIZE.length}。在九派地底迷宮第二、三層的寶箱裡找得到。`,`Collected ${n} of ${JH_MZ_PRIZE.length}. Find them in the chests on levels 2 and 3 of the school mazes.`))}</p>`;
  for(const[ks,t]of JH_MZ_PRIZE_KIND){const L=JH_MZ_PRIZE.filter(e=>ks.split(" ").includes(e.k));h+=`<h3 class="jh-mzp-h">${esc(jhL(t[0],t[1]))}</h3>`;
    if(ks==="skin")h+=`<p class="muted">${esc(jhL("外觀之後開放換上，現在先收藏、看得到。","Looks can't be put on the board yet. For now you can collect and view them."))}</p>`;
    h+=`<div class="jh-mzp-g">`+L.map(e=>{const got=jhMzPrizeHas(e),w=esc(jhMzPrizeWhere(e));
      return got?`<div class="jh-mzp-c on" data-f="${e.f}"><div class="jh-mzp-p">${jhMzPrizeImg(e,72,"jh-mzp-im")}</div><b class="jh-mzp-n">${esc(jhL(e.zh,e.en))}</b><span class="jh-mzp-w">${w}</span></div>`
        :`<div class="jh-mzp-c" data-f="${e.f}"><div class="jh-mzp-p jh-mzp-q" aria-hidden="true">？</div><b class="jh-mzp-n">${esc(jhL("還沒找到","Not found yet"))}</b><span class="jh-mzp-w">${w}</span></div>`}).join("")+`</div>`}
  return h}
function jhMzPrizePage(){jhMzPrizeCss();if(typeof sheet!=="function")return null;
  const sh=sheet(jhL("🗝 地底珍藏","🗝 Underground treasures"),b=>{b.innerHTML=jhMzPrizeHtml()});
  /* 從迷宮走完的浮層（z-index 60）打開時要蓋在它上面 */
  try{sh.style.zIndex="62";const sc=document.getElementById("scrim");if(sc)sc.style.zIndex="61"}catch(e){}return sh}
function jhMzPrizeCss(){if(typeof document==="undefined"||!document.getElementById||document.getElementById("jhMzPrizeCss"))return;const s=document.createElement("style");s.id="jhMzPrizeCss";s.textContent=`
.jh-mz-msg .jh-mzp-img{float:right;width:56px;height:56px;margin:-4px 0 -4px 8px;object-fit:contain}
.jh-mzp-got{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 8px}.jh-mzp-got span{display:flex;flex-direction:column;align-items:center;width:84px;font-size:12px;line-height:1.3;text-align:center}.jh-mzp-got i{font-style:normal}
.jh-mzp-im{width:64px;height:64px;object-fit:contain}.jh-mzp-p .jh-mzp-im{width:72px;height:72px}
.jh-mzp-h{margin:10px 0 4px;font-size:15px}
.jh-mzp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin:4px 0 10px}
.jh-mzp-c{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:6px 4px;border-radius:10px;background:color-mix(in srgb,currentColor 6%,transparent);text-align:center;font-size:12px;line-height:1.35}
.jh-mzp-p{width:72px;height:72px;display:flex;align-items:center;justify-content:center}
.jh-mzp-q{border:2px dashed color-mix(in srgb,currentColor 30%,transparent);border-radius:10px;font-size:28px;opacity:.6}
.jh-mzp-n{overflow-wrap:anywhere}.jh-mzp-w{opacity:.7;overflow-wrap:anywhere}`;document.head.append(s)}
/* 入口：選層視窗多一顆「地底珍藏」；走完一層的浮層那一顆由 jhMzPrizeFin 放。兩顆都用 data-a="mzprize"，點了由下面的監聽打開 */
try{if(typeof jhMzPick==="function"&&!jhMzPick.mzp){const p0=jhMzPick;jhMzPick=function(sid){const o=p0.apply(this,arguments);
  try{const r=o&&o.querySelector&&o.querySelector(".jh-mz-row");if(r&&!r.querySelector('[data-a="mzprize"]')){const b=document.createElement("button");b.type="button";b.dataset.a="mzprize";b.textContent=jhL("🗝 地底珍藏","🗝 Underground treasures");b.addEventListener("click",e=>{e.stopPropagation();try{jhMzPrizePage()}catch(x){}});r.insertBefore(b,r.firstChild)}}catch(e){}   /* #536 Android 預驗（Windows Claude 1）：選層視窗對任何按鈕都先 o.remove()，這顆自己處理、不往上冒，選層視窗才不會被關掉 */
  return o};jhMzPick.mzp=1}}catch(e){}
if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-a="mzprize"]');if(!b)return;try{jhMzPrizePage()}catch(x){}});
