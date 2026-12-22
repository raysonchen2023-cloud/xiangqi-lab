/* ---------- 一手千秋・3D 戰棋：畫面與操作（YS-3D-1222，12/22 iMac Claude 1） ----------
   #/battle/ys3d/<0|1|2>：長坂 → 赤壁 → 定軍山。規則全部在 07g5-yswar.js（YW），這裡只負責：點 3D 武將、亮可走的點、招式預覽再確定、播事件動畫。
   狀態一律以 YW 回傳的為準：動畫播到一半跳過、關掉動畫、減少動態，畫面都用 sync() 直接對到新狀態，不會影響判定。
   模型：周瑜、魯肅用 Astra 的行動版 GLB（YS_C3，載法沿用 07g3 的 ysC3Mods／ysC3Piece）；船、岸、箭樓是程式做的幾何。還沒有 3D 的武將用寫名字的角色棋座，不拿別人的模型頂替。
   試玩：不計分、不寫 battleSeal／修為／排位；選路紀錄只放 sessionStorage「ys3dWar」。 */
const FIG_URL={zhf:["data/tripo_app/n_w10_general.glb",1.25],zhy:["data/tripo_app/c_sanguo.glb",1.2],hz:["data/tripo_app/n_w15_yuan_archer.glb",1.2],fz:["data/tripo_app/j_scholar.glb",1.15],xhy:["data/tripo_app/k_zg.glb",1.25],vil:["data/tripo_app/n_amah.glb",1],dou:["data/tripo_app/me_boy.glb",.75],cav:["data/tripo_app/i_horse.glb",.85]};
const Y3K="ys3dWar",Y3B=["changban","chibi","dingjun"];
const Y3={lv:1,fx:1,res:[null,null,null],log:[]};
function y3Load(){try{const o=JSON.parse(sessionStorage.getItem(Y3K)||"null");if(o)for(const k of["lv","fx","res","log"])if(k in o)Y3[k]=o[k]}catch(e){}Y3.lv=Math.max(0,Math.min(4,Y3.lv|0));if(!Array.isArray(Y3.res)||Y3.res.length!==3)Y3.res=[null,null,null];if(!Array.isArray(Y3.log))Y3.log=[]}
function y3Save(){try{sessionStorage.setItem(Y3K,JSON.stringify(Y3))}catch(e){}}
function y3Css(){if(document.getElementById("y3css"))return;const s=document.createElement("style");s.id="y3css";s.textContent=`
.view.y3v{padding:0;max-width:none}
body:has(.y3) .xqbot,body:has(.y3) .fbbtn,body:has(.y3) #sndPill,body:has(.y3) .toast{display:none!important}
.y3{position:relative;display:flex;flex-direction:column;height:calc(100dvh - var(--y3top,56px));background:#0d1a22;color:#f3e9d6;overflow:hidden;user-select:none;-webkit-user-select:none}
.y3-st{position:relative;flex:1 1 0;min-height:0;overflow:hidden;touch-action:none}
.y3-st canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.y3-lb{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.y3-lb span{position:absolute;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;font-size:12px;line-height:1.35;padding:1px 6px;border-radius:9px;background:rgba(12,20,26,.72);color:#f8ecd2;will-change:transform}
.y3-lb span.r{background:rgba(122,34,24,.86)}.y3-lb span.b{background:rgba(24,38,52,.86);color:#c9d8e6}.y3-lb span.hit{background:#c22a1c;color:#fff;font-weight:700}.y3-lb span.ok{background:rgba(44,96,62,.9);color:#eafbe8}
.y3-hd{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:6px 12px;background:#14242d;font-size:13px;line-height:1.4}
.y3-hd b{flex:none;white-space:nowrap;font-size:15px;color:#ffdf9b}.y3-hd .t{margin-left:auto;flex:none;white-space:nowrap;font-weight:700}
.y3-hd .g{min-width:0;flex:1 1 100%;color:#d8cbb1;text-wrap:balance}
.y3-pn{flex:none;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(#182a34,#101d25);border-top:1px solid #3c4b50}
.y3-say{min-height:38px;font-size:13px;line-height:1.45;margin:0 2px 6px;color:#f1e6cf;text-wrap:pretty}.y3-say .w{color:#ff9d86}.y3-say .ok{color:#a5e0a9}
.y3-sg{display:flex;flex:1 1 100%;gap:5px;font-size:12px;line-height:1.3}.y3-sg i{flex:1 1 0;font-style:normal;text-align:center;white-space:nowrap;padding:2px 4px;border-radius:8px;background:#22343d;color:#a9b3ae}.y3-sg i.on{background:#8d3424;color:#fff3d6;font-weight:700}.y3-sg i.dn{background:#2f4a3a;color:#d5efd2}
.y3-bt{display:flex;flex-wrap:wrap;gap:6px}.y3-bt button{flex:1 1 auto;min-height:44px;min-width:44px;padding:6px 11px;border-radius:11px;border:1px solid #5d6a69;background:#22363f;color:#f6ead2;font:inherit;font-size:14px;line-height:1.25;white-space:nowrap}
.y3-bt button.on{background:#8d3424;border-color:#e0a35e}.y3-bt button.go{background:linear-gradient(#c04a2f,#97301d);border-color:#f0b56c;font-weight:700}.y3-bt button:disabled{opacity:.42}.y3-bt button small{display:block;font-size:12px;font-weight:400;opacity:.85}
.y3-ov{position:absolute;inset:0;z-index:5;overflow:auto;background:rgba(8,16,21,.86);display:flex}.y3-ov>div{margin:auto;width:min(92%,460px);padding:16px;border-radius:16px;background:#1a2c35;border:1px solid #56636a}
.y3-ov h3{margin:0 0 6px;color:#ffdf9b;font-size:19px;line-height:1.35}.y3-ov p{margin:0 0 9px;font-size:14px;line-height:1.6}.y3-ov ol{margin:0 0 10px;padding-left:20px;font-size:14px;line-height:1.6}.y3-ov .mut{color:#b9b09b;font-size:12.5px}
.y3-lv{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.y3-lv button{flex:1 1 auto;min-height:40px;padding:4px 10px;border-radius:10px;border:1px solid #56636a;background:#22363f;color:#f3e9d6;font:inherit;font-size:13px;white-space:nowrap}.y3-lv button.on{background:#8d3424;border-color:#e0a35e}
.y3-rt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}.y3-rt div{border:1px solid #56636a;border-radius:11px;padding:8px 10px;font-size:13px;line-height:1.5}.y3-rt b{display:block;color:#ffdf9b}
@media(min-width:900px) and (orientation:landscape){.y3{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) 300px}.y3-hd{grid-column:1/3}.y3-pn{border-top:0;border-left:1px solid #3c4b50;overflow:auto}.y3-bt button{flex:1 1 44%}.y3-bt small{white-space:normal;text-wrap:balance}}
@media(max-width:599px),(max-height:520px){.y3-bt .ds{display:none}}
@media(max-height:700px){.y3-hd .g{display:none}}
/* 手機橫放：左邊棋盤、右邊標題和按鈕 */
@media(max-height:520px) and (orientation:landscape){.y3{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) minmax(260px,42%)}.y3-st{grid-row:1/3}.y3-hd{grid-column:2}.y3-pn{grid-column:2;overflow:auto;border-top:0;padding-top:6px}.y3-bt{gap:5px}.y3-bt button,.y3.night .y3-bt button[data-a^=k]{flex:1 1 30%;min-height:40px;padding:3px 4px;font-size:14px;letter-spacing:0}.y3.night .y3-bt button svg{display:none}.y3 .y3-say{min-height:0;font-size:13px}}
.y3-ov .y3-bt .lose{flex:1 1 100%;margin:0;font-size:13px;font-weight:700;color:#ffcf8a}.y3-ov .y3-bt{position:sticky;bottom:0;background:#1a2c35;padding:8px 0;box-shadow:0 14px 0 #1a2c35}.night .y3-ov .y3-bt{box-shadow:0 14px 0 #0c1d29}
/* Scoped to Red Cliffs. */
.y3.night{--rice:#fae8bd;--silk:#d0ad73;--line:#98744088;--song:"Songti TC","Noto Serif TC","Times New Roman",serif;isolation:isolate;color:var(--rice);background:#07131b}
.night .y3-hd,.night .y3-pn{position:relative;background:radial-gradient(ellipse at 50% -85%,#264053 0%,transparent 74%),linear-gradient(145deg,#112533,#06121e 70%);box-shadow:0 3px 12px #0009;border-bottom:1px solid var(--line);padding:9px 14px 6px;z-index:1}
.night .y3-hd b{font:700 18px/1.35 var(--song);letter-spacing:.06em;color:#ffdf9f;text-shadow:0 1px 4px #000}
.night .y3-hd .t{color:#f4d294;font-size:13px;font-variant-numeric:tabular-nums;white-space:normal;text-wrap:balance;max-width:100%}
.night .y3-hd .g{color:#d5dbd8;line-height:1.42}
.night .y3-sg{align-items:center;gap:0;position:relative;margin-top:2px;justify-content:center;isolation:isolate}
.night .y3-sg:before{position:absolute;content:"";left:12%;right:12%;height:1px;background:linear-gradient(90deg,#ceb17aab,#99744277);z-index:-1}
.night .y3-sg i{background:#0c1d29;flex:0 1 20%;margin:auto;position:relative;border-radius:0;color:#b1bebf;letter-spacing:.14em}
.night .y3-sg i.on,.night .y3-sg i.dn{color:#facb79;background:#0f212e;text-shadow:0 0 8px #f9a03988}
.night .y3-sg i.on:before,.night .y3-sg i.on:after{content:"";display:inline-block;width:5px;height:5px;background:#ffc466;box-shadow:0 0 7px #ff901c;vertical-align:3px;transform:rotate(45deg);margin:0 5px}
.night .y3-lb span{padding:1px 5px 2px;font:600 12px/1.3 var(--song);text-shadow:0 1px 3px #000;box-shadow:0 2px 4px #030a11aa;border:1px solid #a3844c;border-radius:3px;background:#421713e8;color:#fff2ce}
.night .y3-lb span.b{background:linear-gradient(110deg,#0a2035f5,#142b40f5);border-color:#6a8ea8;color:#e6f3ff}
.night .y3-lb span.hit{background:linear-gradient(#822b1d,#45110b);border-color:#ff966a;color:#fff3ce}
.night .y3-lb span.ok{background:#13483f;border-color:#96c4ac}
.night .y3-lb span[data-unit="c3"]{border-color:#efc579;color:#ffe3a1;background:#111721}
.night .y3-lb span em{font:12px/1 system-ui;letter-spacing:.08em;color:#ffd695;vertical-align:1px}
.night .y3-pn{border-top:1px solid var(--silk);box-shadow:0 -2px 13px #0007;padding:9px 12px calc(10px + env(safe-area-inset-bottom))}
.night .y3-say{font-size:14px;line-height:1.46;min-height:2.85em;color:#f2e2c4;margin:0 2px 8px}
.night .y3-say .w{color:#ff9974}
.night .y3-bt button,.night .y3-lv button{min-height:44px;position:relative;border-radius:4px;border:1px solid #8d774e;background:linear-gradient(172deg,#253946,#0e1d29);box-shadow:inset 0 0 0 2px #091a262b,0 2px 4px #0004;color:#ffe8bc;font-size:14px}
.night .y3-ov .y3-bt{background:#0c1d29}
.night .y3-bt button[data-a^=k]{flex:1 1 28%;min-height:52px;background:linear-gradient(115deg,#253f50,#132531);font:700 17px/1.2 var(--song);letter-spacing:.09em;border-color:#c7a269;color:#ffdea2}
.night .y3-bt button[data-a=kfold]{background:linear-gradient(115deg,#1d4547,#102d32)}
.night .y3-bt button[data-a=kshot],.night .y3-bt button[data-a=kwind]{background:linear-gradient(115deg,#84301e,#481a16)}
.night .y3-bt button small{color:#ebdfcd;line-height:1.4;letter-spacing:0;font:12px/1.4 system-ui;margin-top:2px}
.night .y3-bt button.go,.night .y3-lv button.on{color:#fff1ca;background:linear-gradient(168deg,#ab4226,#732011 79%);border-color:#dea755;box-shadow:inset 0 0 0 2px #672115, inset 0 0 0 3px #e7bd6738,0 2px 6px #13070599}
.night .y3-bt button:active,.night .y3-lv button:active{filter:brightness(1.4)}
.night .y3-ov{background:radial-gradient(ellipse at 50% 38%,#04121ba1,#02090ee0);padding:10px 0}
.night .y3-ov>div{background:linear-gradient(110deg,#142936,#0b1c29 75%);border:1px solid #c4a26c;border-radius:5px;box-shadow:0 15px 44px #0009,inset 0 0 0 4px #0a1822,inset 0 0 0 5px #927b534f;width:min(94%,500px);padding:18px}
.night .y3-ov h3{font:700 24px/1.25 var(--song);letter-spacing:.1em;color:#ffe3ab;text-shadow:0 2px 6px #000}
.night .y3-ov .night-title{margin:-13px -13px 12px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:clamp(94px,17dvh,148px);padding:10px;border-bottom:1px solid var(--line);background-image:linear-gradient(transparent 31%,#07121a66 57%,#05121e 100%),var(--night-sky);background-size:cover;background-position:center}
.night-title small{font:600 12px/1.7 var(--song);letter-spacing:.24em;text-shadow:0 1px 5px #000;color:#ffe2ad}
.night .y3-ov p{font-size:14px;line-height:1.53;color:#ece3d3}
.night .y3-ov p.mut{font-size:12px;color:#adbfca}
.night .y3-rt{gap:8px}
.night .y3-rt div{position:relative;border-radius:3px;border-color:#ab885a80;background:linear-gradient(110deg,#29435199,#172f3c77);font-size:13px;color:#dce2dc;line-height:1.55}
.night .y3-rt div+div{background:linear-gradient(120deg,#442720cc,#2a1f20bb)}
.night .y3-rt b{font:700 16px/1.6 var(--song);color:#ffd59b}
.night details{margin:9px 0;border-top:1px solid #ac8b553d;border-bottom:1px solid #ac8b553d}
.night summary{cursor:pointer;font-size:14px;line-height:44px;color:#eed3a3}
.night [data-a=close]{min-width:32%;font:700 17px/1.2 var(--song)}
@media(max-width:365px){.night .y3-hd,.night .y3-pn{padding-left:8px;padding-right:8px}.night .y3-hd b{font-size:16px}.night .y3-bt button,.night .y3-lv button{padding-left:5px;padding-right:5px}.night .y3-sg i{flex-basis:28%}.night .y3-ov>div{padding:14px}.night .y3-ov .night-title{margin:-9px -9px 10px}}
@media(min-width:900px) and (orientation:landscape){.night .y3-pn{padding:20px 16px;border-top:none;border-left:1px solid var(--line)}.night .y3-say{font-size:16px;margin-bottom:16px}.night .y3-bt button[data-a^=k]{flex-basis:100%;padding:14px}.night .y3-sg{max-width:540px;margin-inline:auto}}
.night-skill{display:inline-block;vertical-align:-.29em;margin-right:.36em;filter:drop-shadow(0 1px 2px #0006)}
.night .y3-bt button:focus-visible,.night .y3-lv button:focus-visible{outline:2px solid #ffda81;outline-offset:2px}
.night .y3-bt button:focus:not(:focus-visible){outline:0}
.night .y3-bt button[data-a="end"]{color:#fff3cf;border-color:#a68550;background:linear-gradient(160deg,#50402b,#31281e)}
.night .y3-bt button[data-a="end"].go{background:linear-gradient(165deg,#ac4627,#752012)}
.night .y3-hd .g{font-size:13px}
.night .y3-rt b:before{content:"";display:inline-block;vertical-align:3px;margin:0 .48em 0 2px;transform:rotate(45deg);width:6px;height:6px;background:#9ccada;box-shadow:0 0 4px #5083a1}
.night .y3-rt div+div b:before{background:#ff9a6e;box-shadow:0 0 4px #c0442e}
@media(max-height:700px) and (max-width:600px){.night .y3-hd{padding-block:4px;gap:2px 6px}.night .y3-bt button[data-a^=k]{padding-block:3px;min-height:48px}.night .y3-say{font-size:13px;margin-bottom:5px}.night .y3-pn{padding-top:6px}}
/* Keep the touch targets in place between selecting a skill, preview and movement. */
@media(max-width:899px),(orientation:portrait){
 .night .y3-pn{min-height:calc(176px + env(safe-area-inset-bottom));display:flex;flex-direction:column;justify-content:space-between}
 .night .y3-pn>.y3-bt:has([data-a="axis"],[data-a="skip"],[data-a="do"],[data-a="x"]){align-content:center;flex:1}
}
@media(max-height:700px) and (max-width:600px){.night .y3-pn{min-height:calc(161px + env(safe-area-inset-bottom))}}
.night .y3-bt button[data-a^=k]{min-width:max-content}
.night .y3-bt button[data-a^=k] small{white-space:nowrap}
@media(max-width:899px),(orientation:portrait){
 .night .y3-bt:has(> button[data-a^=k]:first-child + button[data-a="end"])>button[data-a^=k]{flex-basis:100%}
}
`;document.head.append(s)}
/* 文字（中、英） */
function y3Tx(en){const T=(z,e)=>en?e:z;return{T,
  nm:{zy:T("周瑜","Zhou Yu"),ls:T("魯肅","Lu Su"),hg:T("黃蓋","Huang Gai"),nb:T("北船","North boat"),sb:T("南船","South boat"),o1:T("樓船","Tower ship"),o2:T("走舸","Skiff"),g1:T("哨船","Guard ship"),k1:T("快船","Raider"),k2:T("快船","Raider"),e1:T("箭樓","Tower"),e2:T("投石","Catapult"),zhf:T("張飛","Zhang Fei"),zhy:T("趙雲","Zhao Yun"),vil:T("百姓","Villagers"),dou:T("阿斗","A Dou"),hz:T("黃忠","Huang Zhong"),fz:T("法正","Fa Zheng"),xhy:T("夏侯淵","Xiahou Yuan"),c1:T("騎兵","Rider"),c2:T("騎兵","Rider"),c3:T("騎兵","Rider"),c4:T("騎兵","Rider"),c5:T("騎兵","Rider"),s1:T("鹿角","Stakes"),s2:T("鹿角","Stakes"),s3:T("鹿角","Stakes"),s4:T("鹿角","Stakes")},
  sk:{link:[T("連舟","Link ships"),T("同一直線的船一起動","Move all ships in line")],fold:[T("摺岸","Fold the bank"),T("把水道摺成高岸","Turn channel into bank")],shot:[T("火箭","Fire arrow"),T("隔一個炮架射","Shoot over one mount")],roar:[T("斷喝","War cry"),T("把一直線的敵人喝退兩格","Push a line of enemies back 2")],dash:[T("龍膽","Dragon dash"),T("衝過一個敵人、落在他身後","Charge past one enemy")],cut:[T("斷橋","Break the bridge"),T("守住南岸，贏下這一戰","Hold the south bank and win")],bow:[T("定軍箭","Long shot"),T("射直線第一個，高地更遠更重","Hit the first in line; high ground hits harder")],ridge:[T("起嶺","Raise a ridge"),T("把平地變成高地","Turn flat ground into high ground")],lure:[T("疑兵","Decoy"),T("引夏侯淵走近兩格","Draw Xiahou Yuan 2 steps closer")],ally:[T("黃蓋遠射","Huang Gai's shot"),T("隔一個子打，只有一次","Over one piece, once only")],wind:[T("合技・東風","Combo: East wind"),T("火再燒一輪","Fire spreads again")]},
  lv:YS_LV.map(l=>en?l[1]:l[0])}}
const Y3T={chibi:tx=>{const T=tx.T;return{name:T("赤壁・三令同舟","Red Cliffs"),goal:T("燒掉曹軍旗艦（掛黑旗那艘）。北船、南船同時挨打，先救哪邊，後面的打法就不一樣。","Burn Cao's flagship (black banner). Both boats are under fire: which one you save first decides how you can win."),
    how:[T("點周瑜或魯肅，亮起的點就是走得到的地方：周瑜走直線（車），魯肅走日字（馬，會蹩腳）。","Tap Zhou Yu or Lu Su. Lit points are reachable: Zhou Yu moves straight like a chariot, Lu Su like a horse (it can be blocked)."),T("紅線是敵軍下一手。箭樓打第一個，投石要隔一個炮架，快船會被蹩腳。移開、擋住、抽掉炮架都行。","Red lines show the enemy's next shots. Arrows hit the first ship; the catapult needs one mount in between; the raider moves like a horse and can be blocked."),T("連舟：點「連舟」後，按住發亮的船往江面拖，或直接點藍圈落點；放開先看結果，按「放招」才開船。","Link ships: tap Link ships, then drag a glowing ship across the river or tap a blue ring. You see the result first; ships sail only after Confirm."),T("每回合兩手，用完按「結束回合」。招式會先給你看結果，按「放招」才算。名牌上的菱形是還能挨幾下；人在船上時，看的是那艘船。","You get two actions a turn, then press End turn. A skill shows its result first; it only counts after you confirm. Diamonds on a label show how many hits are left; aboard a ship, they count for the ship.")],
    a:[T("先救北船","North boat"),T("黃蓋上陣：火箭像炮，隔一個炮架直接點燃連環船。","Huang Gai joins: his fire arrow shoots over one mount to light the chained fleet.")],b:[T("先救南船","South boat"),T("得到火油船：把它送進航道，撞上連環船，火順東風燒過去。","You gain the oil boat: sail it into the chained fleet and the wind carries the fire.")],
    saved:{nb:T("北船靠岸，黃蓋脫險。","The north boat is ashore. Huang Gai is safe."),sb:T("南船靠岸，火油保住了。","The south boat is ashore. The oil is safe.")},
    win:{wind:T("周瑜和魯肅合力放起東風。","Zhou Yu and Lu Su raised the east wind together."),shot:T("黃蓋的火箭越過炮架，落在連環船上。","Huang Gai's arrow clears the mount and lands in the chained fleet."),ram:T("火油船撞進船陣，東風把火送到旗艦。","The oil boat rams the line, and the east wind carries the fire to the flagship.")},
    lose:{hero:T("主將落水。","A commander went into the river."),boats:T("北船、南船都沉了，火攻沒有人接應。","Both boats are lost; nobody is left to bring the fire."),time:T("天亮了，東風停了。","Dawn breaks and the east wind dies.")},
    side:o=>o.first==="sb"?1:0,star:T("三顆星：打贏、北船靠岸平安、南船靠岸救回，各一顆。","Three stars: win, bring the north boat safely ashore, and bring the south boat ashore."),sg:[T("救援","Rescue"),T("調陣","Set up"),T("決勝","Decide")],lvn:y3Lv(T),hint:S=>y3Hint(S,T),
    tally:(o,S)=>{const z={saved:"靠岸脫險",river:"還在江上",lost:"沉了",used:o.sbSaved?"救回後撞進敵陣":"直接撞進敵陣"},e={saved:"safe ashore",river:"still on the river",lost:"sunk",used:o.sbSaved?"saved, then rammed the enemy line":"rammed the enemy line"};return T(`北船${z[o.nb]}，南船${z[o.sb]}，用了 ${S.turn} 回合。${o.wind?"東風把火推向旗艦。":""}`,`North boat: ${e[o.nb]}. South boat: ${e[o.sb]}. ${S.turn} turns.${o.wind?" The East wind drove the fire to the flagship.":""}`)},
    next:o=>[o.hg?T("黃蓋平安：定軍山可以請他遠射一次。","Huang Gai is safe: he can fire one long shot at Mount Dingjun."):"",o.sb==="used"?T("火油在江上用完了，但你學會「識風」：定軍山看得到敵軍再下一手。","The oil was spent on the river, but you learned to read the wind: at Mount Dingjun you see one enemy move further ahead."):""].filter(Boolean).join(" ")||T("沒有帶走援軍，定軍山照基本打法也有解。","No reinforcements gained. Mount Dingjun can still be won with the basic tools."),
    carry:c=>c.side===1?T("趙雲先帶出阿斗，援軍快一步，魯肅多一次摺岸。","Zhao Yun brought A Dou out first: Lu Su gains one extra fold."):T("張飛先護住百姓過河，船夫來幫忙，北船離岸近一格。","Zhang Fei saved the villagers first: boatmen bring the north boat one step closer."),
    fact:T("史實：周瑜用黃蓋之計火攻，燒了曹軍連在一起的船（《三國志．周瑜傳》）。北船、南船、摺岸是遊戲演繹。","History: Zhou Yu used Huang Gai's plan and burned Cao Cao's linked ships (Records of the Three Kingdoms). The two boats and folding the bank are invented for this game.")}}};

/* 五級各教一件事；三段（救援→調陣→決勝）各給一句提示。聽書級每一步都說，其他級換段時才說 */
const y3Lv=T=>[T("一步一步帶你走，只有箭樓。","Step by step. Only the arrow tower fires."),T("兩艘船同時挨打，先救一邊。","Both boats are under fire. Pick one to save first."),T("敵軍快船走馬步：擋住馬腳它就撲空，你下回合多一手。","The raider moves like a horse. Block its leg: it misses and you gain an extra action."),T("江心有潮，每回合把那一列的船帶走一格，炮架要先算。","A tide shifts one row of ships each turn. Plan your mount ahead."),T("旗艦蒙著濕牛皮，要靠東風合技才燒得起來；東風只在第 3、6、9 回合起。","Wet hides cover the flagship: only the East wind combo burns it, and the wind rises only on turns 3, 6 and 9.")];
const y3Hint=(S,T)=>{const g=YW.stage(S),nb=S.B.find(b=>b.id==="nb"),sb=S.B.find(b=>b.id==="sb"),h=S.U.find(u=>u.id==="hg"&&u.hp>0),fire=S.B.some(b=>b.fire&&b.s==="b");
  if(YW.M.chibi.stuck(S))return T("這一局已經燒不到旗艦了：火、火箭和火油都用完了，或東風已經放掉。按「撤回」退幾手，換個時機再點火。","The flagship can no longer be burned: the fire, arrow and oil are spent, or the East wind is gone. Tap Undo to step back and time the fire again.");
  if(g===0)return T("救援：讓周瑜的船跟北船或南船站成同一直行，用連舟把它往南拉回岸邊。同一組的船會一起動，先看預覽。","Rescue: put Zhou Yu's ship in the same column as the north or south boat, then use Link ships to pull it south to the bank. The whole group moves, so check the preview.");
  if(fire)return S.wet?T("決勝：讓周瑜和魯肅站在同一直線、中間沒有人，等東風起（第 3、6、9 回合）就放。火要先燒到旗艦東邊那艘。","Decide: put Zhou Yu and Lu Su on one clear line and call the East wind on turn 3, 6 or 9. The ship east of the flagship must be burning first."):T("決勝：火會順著東風往西燒，撐住就能燒到旗艦；放東風更快。","Decide: the fire spreads west by itself. Hold on, or call the East wind to speed it up.");
  if(g===2)return T("決勝：黃蓋隔著一個炮架，可以放火箭了。","Decide: Huang Gai has his mount. Fire the arrow.");
  if(h&&!h.wait&&!S.fired)return S.saved.nb?T("調陣：黃蓋跟連環船同一直行，中間剛好留一艘船或一個人。中洲擋住就請魯肅摺下去。","Set up: put Huang Gai in line with the chained ships, with exactly one piece between. Lower the middle bar if it blocks him."):T("調陣：先把北船帶回南岸，黃蓋才安全。也可以直接找炮架。","Set up: bring the north boat back to the south bank, or look for a mount right away.");
  if(sb&&!sb.wait)return T("調陣：把南船帶到連環船的正南方，排成同一直行再往北推。","Set up: bring the south boat straight south of the chained ships, line up in one column and push north.");
  return T("火油船不在了，改找另一艘船。","The oil boat is gone. Turn to the other boat.")};

/* ===== 3D 場景 ===== */
function y3NightIcon(action){
 const paths={
   klink:'M4 22 Q16 25 28 22 L25 26 H8 Z M14 20 V4 L24 7 L14 10 M11 8 Q4 14 5 19 Q9 17 12 19 Z M17 11 Q22 13 26 20 Q20 18 17 20 Z M4 29 Q10 27 16 29 T28 29',
   kfold:'M16 28 L2 12 Q16 -2 30 12 Z M16 28 L8 8 M16 28 L14 6 M16 28 L20 6 M16 28 L26 9 M9 20 Q15 15 23 20 M13 29 L18 24',
   kshot:'M5 27 L26 6 M20 6 L28 4 L26 12 M5 21 L5 27 L11 27 M8 4 Q9 14 17 14 Q18 22 28 24 L14 18 Z',
   kwind:'M2 11 H19 C27 11 26 3 21 4 Q18 4 18 7 M6 16 H26 C32 16 30 9 28 10 M3 21 H17 C23 21 23 28 18 28 Q14 28 14 25 M6 26 H10'
 };
 return paths[action]?'<svg aria-hidden="true" class="night-skill" width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[action]+'"/></svg>':''
}
/* 赤壁 · 烽火照江。All coordinates are in board cells. This module has no game state or network access. */
function y3Night({TH,sc,cam,keep,host,cvTex,sun,wx,wz,RM,url,deckUrl,rockUrl,invalidate}){
 const PI=Math.PI,C=TH.Color,V=TH.Vector3,group=()=>new TH.Group();
 let seed=5306;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const color=hex=>{const c=new C(hex);if(TH.ColorManagement.legacyMode)c.convertSRGBToLinear();return c};
 sc.background=color(0x102334);sc.fog.color.setHex(0x17283b);
 const hemi=sc.children.find(a=>a.isHemisphereLight);
 hemi.color.setHex(0xafcbff);hemi.groundColor.setHex(0x89543d);hemi.intensity=.58;
 sun.position.set(4,9,3);sun.color.setHex(0xffd4a7);sun.intensity=1.18;
 const rim=new TH.DirectionalLight(0x8fcfff,1.3);rim.position.set(-5,6,-6);sc.add(rim);
 const warm=new TH.DirectionalLight(0xff7735,.55);warm.position.set(5,2,-3);sc.add(warm);
 const haze=keep(new TH.TextureLoader().load(url,()=>invalidate(),undefined,()=>{}));
 haze.encoding=TH.sRGBEncoding;
 const uniforms={t:{value:0},f:{value:0},sky:{value:haze},fr:{value:new TH.Vector4(1,1,.25,0)},drawSky:{value:0}};
 function frame(view){
  const p=new V(0,0,-5).project(cam);
  const end=Math.min(.47,Math.max(.045,.5-p.y*.5+.012));
  uniforms.fr.value.set(view.w,view.h,end,view.yaw);uniforms.drawSky.value=haze.image?1:0;
 }
 // The river plane receives a moon track, shore fire tracks and wind ripples. Sky fades into the far bank only.
 const water=keep(new TH.ShaderMaterial({uniforms,vertexShader:`
 varying vec3 p; varying vec4 clip;
 void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;clip=projectionMatrix*viewMatrix*w;gl_Position=clip;}`,
 fragmentShader:`
 varying vec3 p;varying vec4 clip;uniform sampler2D sky;uniform vec4 fr;uniform float t,f,drawSky;
 float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 q){vec2 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
 float track(float x,float w){float k=x/w;return 1./(1.+k*k);}
 void main(){
 vec2 uv=clip.xy/clip.w*.5+.5;
 float y=1.-uv.y,vy=y/fr.z;
 float asp=fr.x/fr.y;
 vec2 q=p.xz;
 float warp=noise(q*vec2(.87,2.15)+vec2(t*.17,-t*.16));
 q.y+=.08*sin(q.x*1.7+t)+.16*warp;
 float a=noise(q*vec2(3.4,16.)+vec2(t*.45,t*.39)),b=noise(q*vec2(8.,33.)-vec2(t*.77,-t*.16));
 float g=noise(q*vec2(16.,66.)+vec2(t*.38,t*.4));
 float rip=.37*a+.36*b+.21*g+.06*warp;
 vec3 c=mix(vec3(.0024,.009,.021),vec3(.011,.046,.064),smoothstep(.19,.84,rip));
 float glint=pow(smoothstep(.35,.88,rip),4.);
 float dist=clamp((-q.y+4.8)*.104,0.,1.);
 float X=q.x+.5*(warp-.5)+(b-.5)*.53;
 float silver=track(X+1.5,1.05);
 c+=vec3(.23,.42,.67)*(glint+.008)*(.11+silver)*(.53+dist);
 float light=track(X+4.38,.28)+track(X-4.38,.32)+.36*track(X-2.65,.12)+.3*track(X+2.55,.2);
 c+=vec3(1.,.24,.045)*dist*dist*(light+f*track(X,.98)*2.)*(.094+glint*4.7);
 c+=vec3(.008,.021,.034)*smoothstep(.48,.81,warp);
 float shore=min(abs(q.y+4.),abs(q.y-3.05));
 c+=vec3(.08,.16,.19)*exp(-shore*7.)*(b+g)*.52;
 float uScale=clamp(asp/(3.*fr.z),.55,1.);
 float vScale=clamp(3.*fr.z/asp,.83,1.);
 vec2 tc=vec2((uv.x-.5)*uScale+.5+fr.w*.085,.47+(.52-vy)*vScale);
 vec3 scene=texture2D(sky,clamp(tc,vec2(.002),vec2(.998))).rgb;
 float m=drawSky*(1.-smoothstep(.75,1.10,vy));
 c=mix(c,scene,m);c*=1.-.26*smoothstep(.28,.67,length((uv-.5)*vec2(1.,.83)));
 gl_FragColor=vec4(c,1.);
 #include <encodings_fragment>
 }`}));
 // Bake each hull, shore and rig into a single shaded buffer. No per-plank draw calls.
 const finish=keep(new TH.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.13,side:TH.DoubleSide}));
 const granite=keep(new TH.TextureLoader().load(rockUrl,()=>invalidate(),undefined,()=>{}));
 granite.wrapS=granite.wrapT=TH.RepeatWrapping;granite.anisotropy=4;
 const cut=keep(new TH.MeshStandardMaterial({map:granite,vertexColors:true,roughness:.84,metalness:.06,side:TH.DoubleSide}));
 const geom=(textured=false)=>{const xyz=[],cols=[],uv=[];
  function tri(a,b,c,col){const k=typeof col==='number'?color(col).multiplyScalar(.43):col;if(textured){
     const n=new V(...b).sub(new V(...a)).cross(new V(...c).sub(new V(...a)));
     for(const v of [a,b,c]){
       if(Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z)))uv.push(v[0]*.55,-v[2]*.55);
       else uv.push((Math.abs(n.z)>Math.abs(n.x)?v[0]:v[2])*.55,v[1]*.55);
     }
     k.multiplyScalar(2.1)
    }
    xyz.push(...a,...b,...c);for(let j=0;j<3;j++)cols.push(k.r,k.g,k.b)}
  function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)}
  function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
   const m=new TH.Euler(rx,ry,rz),v=[];
   for(let i=0;i<8;i++){const p=new V((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d);if(rx||ry||rz)p.applyEuler(m);v.push([x+p.x,y+p.y,z+p.z])}
   for(const [a,b,e,f] of [[0,2,3,1],[4,5,7,6],[2,6,7,3],[0,1,5,4],[0,4,6,2],[1,3,7,5]])quad(v[a],v[b],v[e],v[f],c);
  }
  function beam(a,b,r,c,R=r,n=6){
   const u=new V(...b).sub(new V(...a)).normalize(),v=new V(Math.abs(u.y)>.95?1:0,Math.abs(u.y)>.95?0:1,0).cross(u).normalize(),w=u.clone().cross(v);
   const ring=(pos,s,i)=>new V(...pos).addScaledVector(v,s*Math.cos(i*PI*2/n)).addScaledVector(w,s*Math.sin(i*PI*2/n)).toArray();
   for(let j=0;j<n;j++){const p=ring(a,r,j),q=ring(a,r,j+1),l=ring(b,R,j),m=ring(b,R,j+1);quad(p,q,m,l,c);tri(l,m,b,c);tri(q,p,a,c)}
  }
  function mesh(parent,shadow=true){
   const geo=keep(new TH.BufferGeometry());geo.setAttribute('position',new TH.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new TH.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
   if(textured)geo.setAttribute("uv",new TH.Float32BufferAttribute(uv,2));
   const o=new TH.Mesh(geo,textured?cut:finish);o.receiveShadow=true;o.castShadow=shadow;parent.add(o);return o;
  }
  return{box,beam,tri,quad,mesh}
 };
 const gold=0xc59144,trim=0xe8be70,timber=0x663826,ink=0x182235,rust=0xa52918;
 const gradient=cvTex(128,128,g=>{const p=g.createRadialGradient(64,64,0,64,64,64);
  for(const [n,c] of [[0,'#fff9d9'],[.065,'#ffdf7a'],[.13,'#ff973bca'],[.29,'#ff662f74'],[.58,'#fd601827'],[1,'#fa611000']])p.addColorStop(n,c);
  g.fillStyle=p;g.fillRect(0,0,128,128)});
 const glow=keep(new TH.SpriteMaterial({map:gradient,transparent:true,depthWrite:false,blending:TH.AdditiveBlending,toneMapped:false}));
 const light=(g,x,y,z,w,h=w)=>{const o=new TH.Sprite(glow);o.scale.set(w,h,1);o.position.set(x,y,z);o.renderOrder=2;g.add(o);return o};
 const pole=(b,x,y,z,h,c=timber)=>b.beam([x,y,z],[x,y+h,z],.043,c,.036);
 function banner(b,x,y,z,L,H,cloth,dir=1){
   const pt=(i,j)=>{let t=i/10;return [x+dir*t*L,y-H*j*(1-.13*t)+.049*Math.sin(6*t)-.05*t,z+.10*Math.sin(8*t)]};
   for(let i=0;i<10;i++)for(const [a,c,m] of [[0,.065,trim],[.065,.94,cloth],[.94,1,gold]])b.quad(pt(i,a),pt(i+1,a),pt(i+1,c),pt(i,c),m);
 }
 const pl=keep(new TH.PlaneGeometry(1,1));
 function stone(b,x,y,z,w,h,d,c){
  const n=7,angle=rnd(),a=[],m=[],t=[];
  for(let j=0;j<n;j++){
   const x1=Math.cos(2*PI*j/n+angle)*w*(.7+.3*rnd()),z1=Math.sin(2*PI*j/n+angle)*d*(.7+.3*rnd());
   a.push([x+x1*.89,y,z+z1]);m.push([x+x1,y+h*(.4+.33*rnd()),z+z1]);t.push([x+x1*.68,y+h*(.8+.2*rnd()),z+z1*.58]);
  }
  for(let i=0;i<n;i++){const j=(i+1)%n;b.quad(a[i],a[j],m[j],m[i],c);b.quad(m[i],m[j],t[j],t[i],c);b.tri(t[i],t[j],[x,y+h,z],c)}
 }
 const shore=geom(true),land=group();sc.add(land);
 const rock=()=>[0x222c36,0x2b2a2d,0x242e39,0x3b3433,0x333a41][rnd()*5|0];
 shore.box(0,-.24,-4.57,11,.54,1.06,0x1f1b21);
 for(let j=0;j<73;j++){
  const x=j*.154-5.5,sz=.14+rnd()*.2;
  stone(shore,x,-.2,-4.1+rnd()*.12,sz,.22+rnd()*.12,sz,rock());
  if(j%3===0)shore.box(x,.054,-4.53,.45,.07,.77,rock(),0,rnd()*.08,0);
 }
 const torch=(b,x,y,z,h)=>{
  b.beam([x,y,z],[x,y+h,z],.068,timber,.057);
  for(let i=0;i<3;i++)b.beam([x,h+y-.035-i*.079,z],[x,h+y-i*.079,z],.082,gold,.082);
  b.beam([x,h+y,z],[x,h+y+.15,z],.07,ink,.16);
  b.beam([x,h+y+.16,z],[x,h+y+.32,z],.119,0xff9b30,.02);
  light(land,x,h+y+.28,z,1.45,1.68);light(land,x,h+y+.25,z,.62,1.01);
 };
 for(const s of [-1,1]){
   for(let i=0;i<30;i++){
    const x=s*(4.97+rnd()*2.7),z=-4.9+rnd()*2;
    stone(shore,x,-.2,z,.4+rnd()*.55,(Math.abs(x)-4.75)*(.28+rnd()),.4+rnd()*.41,rock());
   }
   for(const x of [2.42,4.27])torch(shore,x*s,0,-4.62,x>3?.78:.36);
 }
 // Near pier and crossing piles.
 const deck=keep(new TH.TextureLoader().load(deckUrl,()=>invalidate(),undefined,()=>{}));deck.encoding=TH.sRGBEncoding;deck.anisotropy=4;
 const deckMat=keep(new TH.MeshStandardMaterial({map:deck,roughness:.66,metalness:.12,color:0x6e797e}));
 const floor=new TH.Mesh(pl,deckMat);floor.position.set(0,.059,5.25);floor.rotation.x=-PI/2;floor.scale.set(10.1,4.46,1);floor.receiveShadow=true;land.add(floor);
 shore.box(0,-.16,5.25,10.1,.39,4.46,0x321b18);
 shore.box(0,.057,3.045,10.14,.04,.105,gold);
 shore.box(0,-.052,3.012,10.14,.13,.09,0x593826);
 for(let i=-5;i<=5;i++){
  const x=i===0?.55:i;
  shore.beam([x,-.25,3.05],[x,.21,3.05],.083,0x493122,.088);
  shore.beam([x,.12,3.05],[x,.155,3.05],.094,gold,.094);
 }
 for(const side of [-1,1]){
  torch(shore,4.51*side,.06,3.22,.85);
  torch(shore,3.38*side,.06,5.56,.85);
  for(let j=0;j<4;j++){
    const x=side*(3.4+j*.4),z=5.57;
    pole(shore,x,.06,z,.64);
    shore.box(x,.67,z,.46,.07,.072,gold);
    shore.box(x,.36,z,.46,.047,.072,timber);
  }
  const x=4.08*side;
  pole(shore,x,.06,5.41,2.39,0x502516);
  banner(shore,x,2.41,5.41,.82,1.75,0xa71812,-side);
  for(let j=0;j<5;j++){
    const x=side*(3.8+.92*rnd()),z=5.6+.76*rnd();
    shore.beam([x,.05,z],[x,.48,z],.205,timber,.22,10);
    for(const y of [.18,.37])shore.beam([x,y,z],[x,y+.036,z],.223,gold,.223,10);
  }
  for(let j=0;j<42;j++){
    const x=side*(5.29+rnd()*2.27),z=2.74+rnd()*4;
    stone(shore,x,-.35,z,.42+rnd()*.6,.5+rnd()*.64*(Math.abs(x)-4.85),.64,rock());
  }
 }
 shore.mesh(land);
 const islands=new Map();
 function tile(x,y,t){
   const g=group();g.position.set(wx(x),0,wz(y));
   if(t==='='){
    const k=x+9*y;
    if(!islands.has(k)){
     const b=geom(true);
     b.box(0,.01,0,1,.41,.65,0x32303a);
     for(let j=0;j<9;j++)stone(b,(j%3-1)*.32,-.24,((j/3|0)-1)*.25,.21+rnd()*.14,.43+.145*rnd(),.24,rock());
     for(let i=-2;i<=2;i++)b.box(i*.20,.29,0,.193,.044,.305+.057*rnd(),0x634837);
     for(const i of [-1,1])b.box(0,.312,i*.14,1,.023,.025,gold);
     islands.set(k,b.mesh(g));
    }else g.add(islands.get(k).clone());
   }
   return g;
 }
 // Amber landing points are spaced at exactly one game unit, including both banks.
 const dots=geom();
 for(let y=0;y<10;y++)for(let x=0;x<9;x++){
   const height=y===0||y>=8?.104:-.032,X=wx(x),Z=wz(y);
   dots.quad([X-.054,height,Z],[X,height,Z-.054],[X+.054,height,Z],[X,height,Z+.054],0xe3bb80);
 }
 dots.mesh(land,false);
 const bridges=group();sc.add(bridges);
 const chain=geom();
 for(let i=0;i<9;i++)for(const z of [-.14,.14]){
   const x=-.19+i*.045;chain.box(x,.154+1.26*x*x,z,.049,.027,i%2?.025:.053,i%2?0xc5a472:0x6c4b31)
 }
 const aChain=chain.mesh(bridges,false);
 const rows=[aChain,...Array.from({length:3},()=>aChain.clone())];
 rows.slice(1).forEach(o=>bridges.add(o));
 function sync(S){
  for(let i=0;i<rows.length;i++){
   const a=S.B.find(o=>o.id==='c'+(2+i)),b=S.B.find(o=>o.id==='c'+(3+i)),r=rows[i];
   r.visible=!!(a&&b&&a.y===b.y&&b.x-a.x===1);
   if(r.visible)r.position.set(wx(a.x)+.5,0,wz(a.y))
  }
 }
 const fGeo=keep(new TH.PlaneGeometry(1,1));
 const flames=keep(new TH.ShaderMaterial({uniforms:{t:uniforms.t},transparent:true,side:TH.DoubleSide,depthWrite:false,
 vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float t;
 void main(){float y=st.y;float x=st.x-.5+y*(.14+.17*sin(y*8.-t*5.)+.07*sin(y*17.-t*9.));
 float a=1.-smoothstep(.08,.53,abs(x)+y*.36+.073*sin(37.*x-9.*t+14.*y));
 a*=smoothstep(0.,.16,y)*(1.-smoothstep(.55,1.,y));
 gl_FragColor=vec4(mix(vec3(1.,.18,.014),vec3(1.,.91,.48),a*a),a);}`}));
 function blaze(g){
  const fg=group();
  for(let j=0;j<5;j++){
   const o=new TH.Mesh(fGeo,flames);o.position.set((j-2)*.115,.72,.27-j*.14);o.scale.set(.73,1.1,1);o.rotation.y=(j-2)*.57;o.rotation.x=-.34;fg.add(o);
  }
  const o=light(fg,0,.67,0,2.7,2.3);o.userData.halo=true;fg.visible=false;g.add(fg);g.userData.fire=fg;return g
 }
 return {water,uniforms,frame,blaze,tile,sync};
}

const Y3_SKY="chibi-moon.jpg",Y3_DECK="chibi-pier.jpg",Y3_ROCK="chibi-rock.jpg";
/* YS-FLEET-1222 | Red Cliffs. All ten models are actual articulated Three meshes.
   The board and inspection viewer share one builder. +z is the bow, y is up.
   FX are keyed off render events only, never used for moves or collision tests. */
function y3Fleet({TH:T,keep,url,refresh,detail=false}){
 const pi=Math.PI,tau=2*pi,vec=(...q)=>new T.Vector3(...q),group=()=>new T.Group(),mix=(a,b,u)=>a+(b-a)*u;
 const clamp=x=>Math.min(1,Math.max(0,x)),bell=t=>Math.sin(pi*clamp(t)),sq=x=>x*x;
 const tex=keep(new T.TextureLoader().load(url,refresh));tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
 const timber=0xc7a384,band=0x863322,black=0x211c20,navy=0x23374a,bronze=0xf0bd72,light=0xffdc99,
       ivory=0xf2daad,rope=0xb78c56,red=0xab2017,blue=0x27516a,iron=0x454655,coal=0x312929;
 const rgb=v=>{const c=new T.Color(v);if(T.ColorManagement.legacyMode)c.convertSRGBToLinear();return c};
 function sheet(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const m=keep(new T.CanvasTexture(c));m.encoding=T.sRGBEncoding;m.anisotropy=4;return m;
 }
 const insignia=sheet(1024,1024,g=>{
   const chars=['曹','魏','周','黃','吳','東','水','舟','令','弩','江','火','陣','巡','風','鼓'];
   for(let i=0;i<16;i++){
    g.save();g.translate(i%4*256,Math.floor(i/4)*256);
    const scarlet=[2,3,4,5,7,10,11,14].includes(i);
    g.fillStyle=scarlet?'#ad2718':'#102337';g.fillRect(0,0,256,256);
    for(let y=0;y<256;y+=2){g.fillStyle='rgba(242,211,141,'+(.048+.03*Math.cos(y*2))+')';g.fillRect(0,y,256,1)}
    g.strokeStyle='#efc070';g.lineWidth=5;g.strokeRect(8,8,240,240);g.lineWidth=1.4;g.strokeRect(16,16,224,224);
    for(let d=0;d<4;d++){g.translate(256,0);g.rotate(pi*.5);g.lineWidth=4;g.beginPath();g.moveTo(10,51);g.lineTo(34,51);g.lineTo(34,34);g.lineTo(51,34);g.lineTo(51,10);g.stroke()}
    g.fillStyle='#ffdd8c';g.textBaseline='middle';g.textAlign='center';
    g.font='bold 156px "Kaiti TC","STKaiti","Songti TC","Noto Serif TC",serif';g.fillText(chars[i],128,134);
    g.restore();
   }
 });
 const mat=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.77,metalness:.06}));
 const clock={value:0};
 // Bake static details into one draw per articulated assembly. One tiny attribute controls cloth wind response.
 mat.onBeforeCompile=s=>{
   s.uniforms.atlas={value:tex};s.uniforms.crest={value:insignia};s.uniforms.timeSea=clock;
   s.vertexShader='attribute vec4 trimData;varying vec4 vTrim;uniform float timeSea;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vTrim=trimData;
    float q=trimData.w;
    if(q>0.0){float a=position.x*8.5+position.z*3.0+position.y*1.5+timeSea*3.7;transformed.z+=q*(sin(a)*.035+.009*sin(1.9*a));transformed.y+=q*.022*sin(a*1.13);}
   `);
   s.fragmentShader='uniform sampler2D atlas,crest;varying vec4 vTrim;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float kind=floor(vTrim.z+.5);
    vec2 uv2=fract(vTrim.xy);
    vec2 coord=(vec2(mod(kind,2.),1.-floor(kind*.5))+.017+.966*uv2)*.5;
    if(kind<3.5){
      vec3 tint=texture2D(atlas,coord).rgb;
      vec3 bias=kind<.5?vec3(3.0,4.25,5.3):kind<1.5?vec3(2.75,3.4,4.9):kind<2.5?vec3(1.3,1.42,1.6):vec3(4.,5.,6.);
      diffuseColor.rgb*=clamp(tint*bias+.16,vec3(.17),vec3(1.62));
    }else if(kind>9.5){
      float ix=kind-10.;
      vec2 uv3=(vec2(mod(ix,4.),3.-floor(ix*.25))+.011+.978*clamp(vec2(gl_FrontFacing?vTrim.x:1.-vTrim.x,vTrim.y),0.,1.))*.25;
      diffuseColor.rgb=texture2D(crest,uv3).rgb;
    }
   `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(abs(vTrim.z-1.)<.1)roughnessFactor=.39;')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n if(abs(vTrim.z-1.)<.1)metalnessFactor=.46;')
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n if(abs(vTrim.z-5.)<.1)totalEmissiveRadiance+=vec3(1.7,.48,.055);');
 };
 mat.customProgramCacheKey=()=>'ysfleet26-r3';
 const sw=new Map();
 const get=c=>{if(!sw.has(c))sw.set(c,rgb(c));return sw.get(c)};
 const steel=c=>[bronze,light,iron].includes(c)?1:[ivory,rope,navy,red,blue].includes(c)?2:3;
 function batch(){
   const xyz=[],ink=[],attrs=[];
   function tri(a,b,c,col,m=steel(col)){
     const h=get(col);
     for(const p of [a,b,c]){
       xyz.push(p[0],p[1],p[2]);const v=p[6]??1;
       ink.push(h.r*v,h.g*v,h.b*v);
       attrs.push(p[3]??(.28*p[0]+p[2]*.48+.37),p[4]??(.65*p[1]+p[0]*.66+.21),m,p[5]??0);
     }
   }
   function face(a,b,c,d,col,m){tri(a,b,c,col,m);tri(a,c,d,col,m)}
   function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,m){
     const v=[],r=new T.Euler(rx,ry,rz);
     for(let i=0;i<8;i++){const p=vec((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d);if(rx||ry||rz)p.applyEuler(r);v.push([x+p.x,y+p.y,z+p.z])}
     for(const [a,b,l,j]of [[0,2,3,1],[4,5,7,6],[2,6,7,3],[0,1,5,4],[0,4,6,2],[1,3,7,5]])face(v[a],v[b],v[l],v[j],c,m);
   }
   function bar(a,b,r,c,R=r,n=detail?7:4,m){
     const p=vec(...a),u=vec(...b).sub(p).normalize();
     const v=vec(Math.abs(u.y)>.9?1:0,Math.abs(u.y)>.9?0:1,0).cross(u).normalize(),w=u.clone().cross(v);
     let l,k;
     for(let t=0;t<=n;t++){
       const q=v.clone().multiplyScalar(Math.cos(tau*t/n)).addScaledVector(w,Math.sin(tau*t/n));
       const j=p.clone().addScaledVector(q,r).toArray(),h=vec(...b).addScaledVector(q,R).toArray();
       if(t>0){face(l,j,h,k,c,m);if(r>.015)tri(a,j,l,c,m);if(R>.015)tri(b,k,h,c,m)}
       l=j;k=h;
     }
   }
   function cord(a,b,r=.006,c=rope,bow=.025){
     let p=a;const N=detail?9:3;
     for(let i=1;i<=N;i++){const t=i/N,q=[mix(a[0],b[0],t),mix(a[1],b[1],t)-4*t*(1-t)*bow,mix(a[2],b[2],t)];bar(p,q,r,c,r,3);p=q}
   }
   function mesh(g,shadow=true){
     const geo=keep(new T.BufferGeometry());
     for(const [n,x,s] of [['position',xyz,3],['color',ink,3],['trimData',attrs,4]])geo.setAttribute(n,new T.Float32BufferAttribute(x,s));
     geo.computeVertexNormals();geo.computeBoundingSphere();
     const o=new T.Mesh(geo,mat);o.castShadow=shadow;o.receiveShadow=true;g.add(o);return o
   }
   return{box,tri,face,bar,cord,mesh};
 }
 // Eight boat identities correspond 1:1 to YW's board pieces.
 const types={c3:'flag',o1:'command',o2:'runner',nb:'rescue',sb:'oil',g1:'guard',k1:'skiff',k2:'skiff',e1:'tower',e2:'sling'};
 const config={
   flag:[.397,1.10,.255,0],chain:[.376,1.01,.193,1],command:[.398,1.05,.211,2],rescue:[.363,.962,.214,3],
   oil:[.334,.995,.151,11],runner:[.302,.948,.144,7],guard:[.314,.923,.191,13],skiff:[.242,.833,.123,6]
 };
 function flag(B,x,y,z,w,h,crest,side=1,tail=true){
   const n=detail?20:9,pt=(i,v)=>{
     const u=i/n;
     return[x+side*w*u,y-h*(1-v)-.048*u+.024*Math.sin(u*6+v),z-side*w*u*.53+.016*Math.sin(u*7+v*.6),u,v,u,.93+.07*Math.cos(u*8)]};
   for(let i=0;i<n;i++)for(let j=0;j<3;j++)B.face(pt(i,j/3),pt(i+1,j/3),pt(i+1,(j+1)/3),pt(i,(j+1)/3),ivory,10+crest);
   if(tail)for(const level of [.94,.09]){
     const c=[2,3,7,11].includes(crest)?red:navy;
     const end=(i,v)=>{const u=i/6,p=pt(n,level);return[p[0]+side*.29*u,p[1]+.07*Math.sin(u*4)-.11*u+.049*v*(1-u*.85),p[2]+.039*Math.sin(u*5)-side*.09*u,u,v,1]};
     for(let i=0;i<6;i++)B.face(end(i,0),end(i,1),end(i+1,1),end(i+1,0),i===5?bronze:c);
   }
 }
 function staff(B,x,y,z,h,w,mark,s=1){
   B.bar([x,y,z],[x,y+h,z],.018,timber,.013);
   B.bar([x,y+h-.055,z],[x,y+h+.064,z],.031,bronze,.002);
   flag(B,x,y+h-.026,z,w,w*.81,mark,s,detail||w>.33);
 }
 function roof(B,x,y,z,w,d,h){
   const n=detail?18:8;
   for(const s of [-1,1]){
    const p=(i,t)=>{const u=i/n*2-1;return [x+u*w*(.37+.13*t),y+h*(1-t)**1.8+.065*t*u**6,z+s*d*.5*t,i/n,t]};
    for(let j=0;j<4;j++)for(let i=0;i<n;i++){
      const a=p(i,j/4),b=p(i+1,j/4),c=p(i+1,(j+1)/4),q=p(i,(j+1)/4);
      B.face(a,b,c,q,i%2?0x344451:0x1e303b,3);
      if(j===3)B.bar(q,c,.012,bronze,.012,4);
      if(detail||i===0||i===n-1)B.bar(a,q,.006,0x3e4e52,.009,4);
    }
    B.bar([x+s*.31*w,y+h,z],[x+s*.46*w,y+h+.041,z],.021,bronze,.009);
   }
   B.box(x,y+h,z,w*.76,.035,.032,0x6b523a);
 }
 function house(B,y,z,w,d,h,c){
   B.box(0,y+.022,z,w+.028,.052,d+.04,timber);B.box(0,y+h*.5,z,w*.91,h*.88,d*.93,black);
   for(const s of [-1,1]){
    for(let j=0;j<5;j++){
     const X=(j-2)*w*.18,Z=(j-2)*d*.18;
     B.box(X,y+h*.57,z+s*d*.47,w*.116,.39*h,.014,0xfd993c,0,0,0,5);
     B.box(s*w*.46,y+h*.57,Z+z,.012,.39*h,d*.126,0xfd993c,0,0,0,5);
    }
    for(let j=-2;j<=2;j++){
     B.box(s*w*.48,y+h*.5,z+j*d*.24,.024,h,.022,c);
     B.box(j*w*.24,y+h*.5,z+s*d*.49,.024,h,.022,c);
    }
    B.box(0,y+h*.57,z+s*d*.486,w,.012,.009,black);
    B.box(s*w*.479,y+h*.57,z,.009,.012,d,black);
    B.box(0,y+h*.27,z+s*d*.494,w,.024,.021,bronze);
    B.box(s*w*.48,y+h*.27,z,.021,.024,d,bronze);
   }
   roof(B,0,y+h,z,w+.25,d+.22,.14);
 }
 function sail(B,x,z,y,w,h,cloth,mark){
   const mast=y+h+.16;B.bar([x,.095,z],[x,mast,z],.033,0x9b5d32,.018);
   const pt=(u,v,off=0)=>[x+(u-.5)*w*(1-v*.29)+.08*v,y+v*h+.086*(u-.5)+.035*sq(2*u-1),z+.146*Math.sin(pi*u)+.032*Math.sin(v*pi*5.99)+.014+off,u*.97,v*.97,.31*Math.sin(pi*u)*Math.sin(pi*v),.74+.26*Math.sin(pi*u)];
   const n=detail?18:10,m=detail?24:12;
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const a=i/n,b=(i+1)/n,c=j/m,d=(j+1)/m;
     B.face(pt(a,c),pt(b,c),pt(b,d),pt(a,d),i===0||i===n-1||j===m-1?band:cloth,2);
   }
   for(let j=0;j<=6;j++)for(let i=0;i<6;i++)B.bar(pt(i/6,j/6,.009),pt((i+1)/6,j/6,.009),.009,j===6||j===0?bronze:0x6d4328,.008,4);
   for(const a of [0,1]){
    B.cord([x,mast,z],pt(a,1),.006,rope,.012);B.cord(pt(a,0),[a?.32:-.32,.24,z+.42]);
    B.cord([x,mast,z],[a?.31:-.31,.21,z-.3]);
   }
   if(mark!=null){
    const X=(u,v)=>{const p=pt(.335+.33*u,.30+.37*v,.026);return[p[0],p[1],p[2],u,v]};
    for(let i=0;i<4;i++)for(let k=0;k<5;k++)B.face(X(i/4,k/5),X((i+1)/4,k/5),X((i+1)/4,(k+1)/5),X(i/4,(k+1)/5),ivory,10+mark);
   }
 }
 function barrel(B,x,y,z,r,h){
   const n=detail?14:8;
   for(const [a,b,k,l,c] of [[0,.46,.86,1,0x904025],[.46,1,1,.86,0x7e341b],[.1,.17,.927,.94,iron],[.78,.85,.94,.927,iron],[.4,.455,1.012,1.012,bronze],[.98,1.03,.89,.89,0x60391a]])
     B.bar([x,y+a*h,z],[x,y+b*h,z],r*k,c,r*l,n);
   B.bar([x,y+h,z],[x,y+h+.025,z],r*.24,coal,r*.21,7);
 }
 function lantern(B,x,y,z){
   B.bar([x,y-.043,z],[x,y+.043,z],.039,light,.039,8,5);
   for(const k of [-1,1])B.bar([x,y+.039*k,z],[x,y+.06*k,z],.05,bronze,.027,7);
   for(const k of [-1,1])B.box(x+.032*k,y,z,.008,.087,.049,coal)
 }
 function crest(B,y,z,mark,s){
   // Bronze beast-head prow with paired horns, cheeks, eye bosses and projecting beak.
   B.bar([0,y-.07,z-.17],[0,y+.16,z-.03],.086,0x805229,.066,8);
   B.bar([0,y+.13,z-.06],[0,y+.146,z+.14],.084,bronze,.033,8);
   B.bar([0,y+.087,z],[0,y+.107,z+.106],.035,0x915121,.018,6);
   for(const d of [-1,1]){
    B.bar([d*.036,y+.16,z-.03],[d*.112,y+.25,z-.207],.026,light,.005);
    B.bar([d*.057,y+.155,z],[d*.079,y+.155,z],.022,black,.019,7);
    B.bar([d*.077,y+.155,z],[d*.081,y+.155,z],.012,mark,.009,7,5);
    B.cord([d*.03,y+.14,z+.1],[d*.126,y+.078,z-.06],.006,bronze,.038);
    B.bar([d*.055,y+.02,z-.05],[d*.15,y+.117,z-.26],.029,bronze,.001)
   }
 }
 function boat(id,kind){
   const B=batch(),o=group(),v=group(),hull=group();
   o.add(v);v.add(hull);
   const [w,l,H,mark]=config[kind],blueSide=['flag','chain','skiff','guard'].includes(kind),tint=blueSide?navy:band;
   const fast=kind==='skiff'||kind==='runner',capital=kind==='flag'||kind==='command',guard=kind==='guard',oil=kind==='oil',chain=kind==='chain',rescue=kind==='rescue';
   const grain=kind==='skiff'?0x473833:0x865135;
   let n=detail?22:12;
   const W=t=>w*(1-.43*sq(t)-.57*Math.pow(Math.max(0,t),3))*(fast?.94:1);
   const height=t=>H+.079*t*t+(fast?.064:.111)*Math.pow(Math.abs(t),4);
   const side=(s,t,a)=>[s*(.005+W(t)*(.55+.59*a-.15*a*a)),mix(-.255,height(t),a),l*t*(.895+.105*a),.45+t*.4,.04+.88*a,0,.46+.54*a];
   const edge=(s,u,h=0)=>[s*(W(u)+.01),height(u)+h,l*u];
   const seams=[0,.2,.38,.51,.59,.67,.74,.82,.89,.965,1],colors=[0x2d1813,0x46261a,grain,grain,0x3b2119,bronze,tint,tint,black,bronze];
   for(let i=0;i<n;i++){
    const a=-1+2*i/n,b=-1+2*(i+1)/n;
    for(const s of [-1,1]){
     for(let j=1;j<seams.length;j++)B.face(side(s,a,seams[j-1]),side(s,b,seams[j-1]),side(s,b,seams[j]),side(s,a,seams[j]),colors[j-1]);
     if(detail)for(const f of [.2,.38,.51,.81])B.bar(side(s,a,f),side(s,b,f),.0039,0x37201a,.004,3);
     const rail=fast?.054:capital?.141:.104;
     B.bar(edge(s,a,rail),edge(s,b,rail),.015,bronze,.015,5);
     if(i%2===0)B.bar(edge(s,a,-.017),edge(s,a,rail+.015),.017,tint,.014,5);
     if(!fast)B.bar(edge(s,a,rail*.48),edge(s,b,rail*.48),.011,tint,.011,4);
    }
    const deck=(s,t)=>[s*W(t),height(t)-.003,l*t,.48+.455*t,.49+s*W(t)*.91];
    B.face(deck(-1,a),deck(1,a),deck(1,b),deck(-1,b),0xbd8d58,0);
    B.face(side(-1,a,0),side(1,a,0),side(1,b,0),side(-1,b,0),0x241b18);
   }
   for(let j=1;j<seams.length;j++)B.face(side(-1,-1,seams[j-1]),side(1,-1,seams[j-1]),side(1,-1,seams[j]),side(-1,-1,seams[j]),colors[j-1]);
   B.bar([0,-.194,l*.875],[0,height(1)+.081,l+.026],.036,bronze,.022);
   B.box(0,.048,-l-.028,.054,.53,.113,grain,-.17);
   for(const d of [-1,1]){
    const count=capital?7:fast?3:5;
    for(let i=0;i<count;i++){
     const t=(i/(count-1)-.5)*1.12,x=d*(W(t)+.012),y=height(t)-.016,z=t*l;
     const disk=(a,b,r,c,R=r)=>B.bar([x+d*a,y,z],[x+d*b,y,z],r,c,R,detail?12:7);
     disk(0,.017,fast?.048:.081,bronze);
     disk(.017,.033,fast?.035:.068,tint);
     disk(.033,.056,fast?.016:.031,bronze,.013);
     if(detail&&!fast)for(let j=0;j<6;j++){const dy=.05*Math.sin(tau*j/6),dz=.05*Math.cos(tau*j/6);B.bar([x+.031*d,y+dy,z+dz],[x+.038*d,y+dy,z+dz],.006,light,.004,4)}
    }
    B.bar([d*.138,height(-.93),-.94*l],[d*.15,height(-.93)+.14,-.94*l],.026,black,.023);
    for(const j of [0,1,2])B.bar([d*.15,height(-.93)+.04+j*.018,-.94*l],[d*.15,height(-.93)+.052+j*.018,-.94*l],.03,rope,.03,7);
   }
   if(capital||rescue)crest(B,height(1),l,bronze);
   if(kind==='flag'){
     house(B,H,-.204,.626,.85,.32,navy);house(B,H+.427,-.22,.454,.57,.235,band);
     staff(B,0,H+.819,-.18,.57,.424,0,1);
     for(const d of [-1,1]){
      staff(B,d*.312,H+.04,.33,.627,.222,0,d);
      B.cord([0,H+1.27,-.2],[d*.3,H+.25,.36],.007,rope);
      lantern(B,d*.301,H+.36,.28);
      for(let k=0;k<3;k++)B.box(d*.31,H+.128,-.38+.255*k,.07,.12,.16,navy);
     }
     B.box(0,H+.093,.59,.39,.128,.31,0x893221);
     B.bar([-.132,H+.245,.59],[.132,H+.245,.59],.119,red,.119,12);
     for(const d of [-1,1])B.bar([.133*d,H+.245,.59],[.142*d,H+.245,.59],.115,ivory,.115,12);
     for(const d of [-1,1]){
      B.bar([.105*d,H+.245,.59],[.133*d,H+.245,.59],.124,bronze,.124,16);
      for(let j=0;j<12;j++){
       const a=j*pi/6,p=H+.245+.106*Math.sin(a),q=.59+.106*Math.cos(a);
       B.bar([.141*d,p,q],[.148*d,p,q],.009,bronze,.006,5);
       if(detail)B.bar([0,p+.014*Math.sin(a),q+.014*Math.cos(a)],[.11*d,p+.014*Math.sin(a+.262),q+.014*Math.cos(a+.262)],.004,rope,.004,4);
      }
     }
   }else if(kind==='command'){
     house(B,H+.012,detail?-.65:-.744,.46,.345,detail?.278:.15,red);
     staff(B,detail?.011:.306,H+(detail?.382:0),detail?-.673:-.45,detail?.765:1.07,.436,2,detail?-1:1);
     for(const d of [-1,1]){
      if(detail)staff(B,d*.311,H,-.36,.568,.245,2,d);lantern(B,d*.261,H+.229,-.428);
      if(detail)B.cord([.01,H+1.07,-.666],[d*.26,H+.12,.58],.006,rope,.045);
     }
     B.box(0,H+.023,.047,.513,.039,.63,red);
     for(const d of [-1,1])B.box(.215*d,H+.044,.047,.013,.008,.6,bronze);
   }else if(chain){
     sail(B,0,-.25,.365,.806,.68,0x52718a,0);
     B.box(0,H+.062,.34,.522,.126,.391,navy);
     for(let i=-2;i<3;i++)B.box(.104*i,H+.129,.34,.091,.02,.374,0x81573c);
     for(const d of [-1,1]){
      B.bar([d*.226,H,-.48],[d*.226,H+.185,-.48],.037,iron,.031);
      B.cord([d*.226,H+.18,-.48],[d*.111,H+.176,-.768],.012,iron,.067);
      lantern(B,d*.261,H+.166,.45)
     }
   }else if(oil){
     for(const i of [-1,1])for(const j of [-1,0,1])barrel(B,i*.134,H+.008,j*.254,.112,.251);
     for(const i of [-1,1]){
      for(let j=0;j<(detail?28:10);j++){const a=Math.sin(97*j+.2)*.063;const b=Math.cos(97*j+.2)*.077;
       B.bar([i*.112+a,H+.046+b*.46,i*.477],[i*.13+a*1.48,H+.188+b,i*.711],detail?.011:.021,j%3?0xb47834:0xe8b864,.004,3)}
      B.cord([i*.115,H+.28,-.265],[i*.115,H+.28,.263],.011,coal,.009)
     }
     for(const s of [-1,1]){
       const top=[.22*s,H+.286,.255];
       B.bar([-.22*s,H+.286,-.255],top,.013,rope,.013,5);
       for(const d of [-1,1])B.bar([.22*s,H+.286,d*.255],[s*.279,H+.038,d*.288],.013,rope,.013,5);
     }
     staff(B,.242,H,-.413,.69,.29,11,-1);lantern(B,-.252,H+.131,.27);
     for(const x of [-.2,0,.2])B.bar([x,H+.02,.23],[x*.44,H+.084,.886],.014,0xd58929,.005);
   }else if(rescue){
     staff(B,detail?-.192:.31,H,detail?-.52:.08,detail?.811:.88,.38,3,1);
     for(const s of [-1,1]){
      B.box(.235*s,H+.094,-.18,.088,.154,.56,band);lantern(B,s*.239,H+.195,.17);
      for(let i=0;i<6;i++){
       const z=i*.081-.36;
       B.bar([.23*s,H+.161,z],[.346*s,H+.35,z+.164],.01,timber,.006,3);
       B.bar([.343*s,H+.35,z+.164],[.367*s,H+.388,z+.197],.018,iron,.001,4)
      }
     }
     B.box(0,H+.04,.11,.384,.068,.47,0x6d200e);
   }else if(guard){
     staff(B,-.09,H,-.62,.842,.271,13);
     house(B,H,-.153,.372,.378,.288,navy);B.box(0,H+.04,.48,.35,.054,.21,iron);
     for(let i=0;i<3;i++)B.bar([.088*(i-1),H+.072,.41],[.088*(i-1),H+.156,.706],.015,bronze);
   }else if(kind==='runner'){
     sail(B,0,-.283,.297,.664,.596,0xe9c17c,7);
     for(const d of [-1,1])B.cord([0,1.033,-.28],[.169*d,H+.056,.626]);
     lantern(B,0,H+.141,.544);
   }else{
     staff(B,0,H,-.53,.458,.21,6);
     B.bar([0,H+.022,.38],[0,H+.111,1.009],.061,iron,.002);
     for(let j=0;j<3;j++)B.box(0,H+.05,j*.233-.26,.423,.045,.061,timber);
   }
   B.mesh(hull);
   const oars=[];
   for(const d of [-1,1]){
    const A=batch(),pivot=group();pivot.position.set(d*w,.056,0);hull.add(pivot);
    const total=fast?5:oil?3:capital?7:5;
    for(let j=0;j<total;j++){
     const z=(j/(total-1)-.5)*l*1.17,reach=fast?.416:chain?.134:.253;
     A.bar([-.068*d,.042,z],[d*reach,-.198,z-.18],.01,timber,.014,4);
     A.bar([d*.64*reach,-.123,z-.115],[d*reach,-.213,z-.18],.026,bronze,.031,4);
    }
    A.mesh(pivot,false);oars.push({d,pivot});
   }
   // Combat models are compressed along the keel so the pieces fit the 9 x 10 board.
   hull.rotation.y=blueSide?0:pi;
   v.scale.set(detail?1:.921,detail?1:.844,detail?1:.599);
   const seed=id.charCodeAt(0)*.83+id.charCodeAt(1);
   const data={kind,phase:seed,motion:0,progress:0,heel:0,swamped:0,blue:blueSide,body:v,oars};
   o.userData.fleet=data;
   return o;
 }
 function engine(k){
   const root=group(),b=batch(),pivot=group(),arm=batch(),ammo=batch(),bullet=group(),tower=k==='tower';
   root.add(pivot);pivot.add(bullet);
   if(tower){
    for(const i of [-1,1])for(const j of [-1,1]){
     b.bar([i*.326,0,j*.324],[i*.24,1.06,j*.24],.041,0x8f512e,.032);
     b.box(.326*i,.073,j*.324,.143,.148,.143,iron);
     b.bar([i*.32,.14,j*.31],[-i*.267,.652,j*.263],.021,0x965633);
     b.bar([i*.32,.14,j*.31],[i*.26,.646,-j*.26],.02,0x935835);
     for(const y of [.155,.614,.773])b.box(i*(.329-y*.084),y,j*(.329-y*.084),.094,.034,.091,bronze);
    }
    b.box(0,.685,0,.812,.076,.792,0x764633);b.box(0,.729,0,.836,.02,.805,bronze);
    for(const i of [-1,1]){
     for(let j=-3;j<=3;j++)b.box(i*.384,.843,j*.12,.018,.209,.02,band);
     b.box(i*.384,.945,0,.033,.032,.763,bronze);b.box(i*.36,.947,.38,.054,.036,.058,light);
     lantern(b,i*.321,.9,.301)
    }
    for(let j=0;j<7;j++)b.box(0,.104*j+.113,-.372,.268,.019,.028,timber);
    for(const i of [-1,1])b.box(.132*i,.41,-.372,.016,.752,.019,rope);
    b.box(0,1.066,0,.62,.07,.62,red);
    roof(b,0,1.1,0,.973,.944,.268);staff(b,0,1.332,0,.362,.257,0);
    pivot.position.set(0,.869,.253);
    arm.box(0,0,.022,.082,.055,.488,bronze);
    for(const d of [-1,1]){
     arm.bar([0,.01,.103],[d*.21,0,.043],.016,black,.009);
     arm.cord([d*.21,0,.043],[0,0,-.132],.005,ivory,.001);
    }
    ammo.bar([0,.048,-.145],[0,.048,.41],.011,rope);
    ammo.bar([0,.048,.41],[0,.048,.508],.029,iron,.001);
   }else{
    for(const d of [-1,1]){
     b.box(.267*d,.147,0,.098,.115,.93,timber);
     b.box(0,.147,d*.33,.7,.112,.069,timber);
     for(const e of [-1,1]){
      b.bar([d*.25,.147,e*.382],[d*.25,.811,0],.043,timber,.034);
      b.bar([d*.25,.247,e*.31],[d*.25,.247,-e*.31],.026,band);
      b.box(d*.248,.806,0,.14,.115,.116,bronze);
      b.bar([d*.303,.806,0],[d*.372,.806,0],.085,iron,.064,9);
      b.bar([d*.319,.152,e*.33],[d*.384,.152,e*.33],.139,0x6c4329,.139,14);
      b.bar([d*.386,.152,e*.33],[d*.412,.152,e*.33],.044,bronze,.034,9);
     }
    }
    b.bar([-.349,.813,0],[.349,.813,0],.046,bronze,.046,9);
    pivot.position.set(0,.811,0);
    arm.bar([0,0,.31],[0,0,-.768],.047,0x774024,.031);
    for(let i=0;i<4;i++)arm.bar([0,0,-.494-.03*i],[0,0,-.516-.03*i],.039,rope,.038);
    arm.box(0,-.022,-.754,.268,.057,.24,band);
    for(const d of [-1,1])arm.box(d*.113,.007,-.761,.031,.082,.224,bronze);
    for(let i=-3;i<=3;i++)arm.cord([0,.006,.248],[i*.036,-.381,.067],.006,rope,.02);
    ammo.bar([0,0,-.753],[0,.121,-.753],.094,0x57575a,.123,9);
    ammo.bar([0,.121,-.753],[0,.214,-.753],.123,0x51535b,.058,9);
   }
   b.mesh(root);arm.mesh(pivot);ammo.mesh(bullet);
   root.userData.fleet={kind:k,pivot,bullet,launch:0};return root;
 }
 const plane=keep(new T.PlaneGeometry(1,1));
 const foam=sheet(256,384,g=>{
  let seed=117;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const d=g.createRadialGradient(128,184,23,128,184,121);
  d.addColorStop(0,'#00040bf9');d.addColorStop(.62,'#00121c90');d.addColorStop(1,'#03223100');
  g.fillStyle=d;g.fillRect(0,0,256,384);
  for(let i=0;i<2200;i++){
    const y=rand(),s=rand()<.5?1:-1,spread=.2+sq(1-y);
    const x=128+s*(Math.sin(pi*y*.89)*72+(rand()-.36)*65*spread);
    g.fillStyle='rgba(178,224,232,'+rand()*.58+')';
    g.fillRect(x,367-y*352,1+rand()*2,1+rand()*4);
  }
 });
 const wake=keep(new T.MeshBasicMaterial({map:foam,transparent:true,depthWrite:false,opacity:.84,toneMapped:false}));
 const sparkTex=sheet(64,64,g=>{const grad=g.createRadialGradient(32,32,0,32,32,32);
   grad.addColorStop(0,'#fff');grad.addColorStop(.15,'#ffe394ef');grad.addColorStop(.34,'#ff6b1aba');grad.addColorStop(1,'#ed3e0000');g.fillStyle=grad;g.fillRect(0,0,64,64)});
 const flash=keep(new T.SpriteMaterial({map:sparkTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
 // A single shared material, drawn only on burning boats or during the last leg of a ram.
 // In the battle the existing crossed fire sheets stay at deck level. We add wind-blown soot.
 const plume=keep(new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{seconds:clock},
  vertexShader:`varying vec2 coord;varying float seed;
  void main(){
    coord=uv; vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    seed=modelMatrix[3].x*.91+modelMatrix[3].z*2.1;
    center.xy+=vec2(position.x,position.y+.5)*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
    gl_Position=projectionMatrix*center;
  }`,
  fragmentShader:`varying vec2 coord;varying float seed;uniform float seconds;
  float hsh(vec2 p){vec3 r=fract(p.xyx*vec3(.1099,.1131,.1378));r+=dot(r,r.zxy+33.13);return fract((r.x+r.y)*r.z);}
  float turbulence(vec2 p){
    vec2 q=floor(p),a=fract(p);a=a*a*(3.-2.*a);
    return mix(mix(hsh(q),hsh(q+vec2(1.,0.)),a.x),mix(hsh(q+vec2(0.,1.)),hsh(q+1.),a.x),a.y);
  }
  void main(){
    float y=coord.y, x=coord.x-.52+.23*y*y;
    vec2 flow=vec2(x*6.+seed,y*3.8-seconds*1.99);
    float u=turbulence(flow);
    float f=u*.55+.29*turbulence(flow*2.13+vec2(u,-seconds))+.16*turbulence(flow*4.7+u);
    float width=abs(x+.19*(u-.5));
    float soot=(1.-smoothstep(.04,.33,width))*smoothstep(.13,.38,y)*(1.-smoothstep(.58,.99,y))*smoothstep(.25,.7,f);
    float heat=f*1.17-.92*y-1.13*width;
    vec3 light=mix(vec3(.28,.021,.001),vec3(1.,.23,.008),smoothstep(.03,.42,heat));
    light=mix(light,vec3(1.,.93,.35),smoothstep(.41,.69,heat));
    float ember=(1.-smoothstep(.055,.4,width))*smoothstep(.015,.23,heat)*(1.-smoothstep(.39,.78,y));
    float alpha=max(.66*soot,ember)*smoothstep(.0,.06,y);
    if(alpha<.008)discard;
    gl_FragColor=vec4(mix(vec3(.033,.027,.026),light,smoothstep(0.,.44,ember)),alpha);
    #include <encodings_fragment>
  }`
 }));
 const objects=new Set(),cache=new Map();
 function build(id){
   const kind=types[id]||'chain';
   if(cache.has(id))return cache.get(id);
   const o=config[kind]?boat(id,kind):engine(kind);
   const z=o.userData.fleet;
   if(z.body){
    const wave=new T.Mesh(plane,wake);wave.rotation.x=-pi/2;wave.position.y=-.104;
    o.add(wave);z.wave=wave;
    z.plumes=[];
    if(detail||kind==='oil'||kind==='flag'||kind==='chain'){
     for(const a of (detail?[-1,0,1]:[0])){
      const fire=new T.Mesh(plane,plume);fire.visible=false;fire.frustumCulled=false;
      fire.position.set(a*.041,.151,.444*a);fire.renderOrder=4;
      o.add(fire);z.plumes.push(fire);
     }
    }
    if(kind!=='skiff'){
     const lamp=new T.Sprite(flash);lamp.position.set(.03,.446,kind==='flag'?.32:-.2);z.flare=lamp;z.body.add(lamp);
    }
   }
   o.name='Chibi-'+kind+'-'+id;objects.add(o);cache.set(id,o);return o;
 }
 function driver(o,evt,t,dx=0,dz=0){
   const d=o?.userData?.fleet;if(!d)return;
   const q=clamp(t);
   if(d.pivot){d.launch=q;return}
   if(evt==='sail'||evt==='ram'||evt==='strike'){
    d.motion=bell(q);d.progress=q;d.yaw=Math.atan2(dx,dz);
    d.turn=evt==="strike"?d.yaw:0;
    d.kick=evt==='ram'?Math.max(0,(q-.52)/.48):0;
   }else if(evt==='hurt'){d.hit=bell(q);d.heel=Math.sin(q*pi*3)*(1-q)*.174}
   else if(evt==='sink'){d.swamped=q}
 }
 function reset(){
   for(const o of objects){const z=o.userData.fleet;
    z.burn=z.launch=z.motion=z.progress=z.kick=z.heel=z.hit=z.swamped=0;z.turn=z.yaw=0;
    if(z.body)z.body.rotation.set(0,0,0);
   }
 }
 function tick(t,animated=true){
   const time=animated?t:0;clock.value=time;
   for(const o of objects){
    if(!o.visible)continue;
    const z=o.userData.fleet;
    if(z.pivot){
     const u=animated?z.launch||0:0;
     z.pivot.rotation.x=z.kind==='tower'?-.123+.21*bell(u):-.56+2.02*Math.sin(pi*Math.min(1,u*1.33))**2;
     z.pivot.position.z=z.kind==='tower'?.253-.115*bell(u):0;
     z.bullet.visible=u<.30||u>.91;continue
    }
    const g=z.body,p=z.phase,m=animated?z.motion:0,f=animated?z.swamped:0;
    const q=time*1.55+p,k=animated?1:0;
    g.position.y=k*.014*Math.sin(q)+m*.047-f*.21;
    g.rotation.x=k*.024*Math.sin(q*1.13)+m*.071+f*.48;
    g.rotation.y=k*(z.turn||0)*m;
    g.rotation.z=k*.032*Math.sin(q*1.51)+k*(z.heel||0)+f*.47;
    for(const {d,pivot} of z.oars){
      const phase=tau*(z.progress||0);
      pivot.rotation.y=d*(.08+m*.64*Math.cos(phase)+.064*k*Math.sin(q));
      pivot.rotation.z=d*(.031*k*Math.sin(q+.62)+m*(.065+.231*Math.sin(phase)));
    }
    const w=z.wave;
    w.scale.set(detail?1.51:1.19,(detail?2.94:1.849)+.85*m,1);
    w.rotation.order='YXZ';w.rotation.y=m?(z.yaw||0):(z.blue?0:pi);
    w.position.x=-Math.sin(z.yaw||0)*m*.421;w.position.z=-Math.cos(z.yaw||0)*m*.421;
    w.visible=f<.55;
    const burn=z.burn||((o.userData.fire?.visible)?1:0)||(z.kind==='oil'?clamp((z.kick-.39)*2.7):0);
    for(const p of z.plumes){
      p.visible=burn>.01;
      if(p.visible)p.scale.set((detail?1.21:1.06)*Math.sqrt(burn),(detail?1.89:1.83)*burn,1);
    }
    if(z.flare){
     const hot=o.userData.fire?.visible||z.kick>.6,scale=hot?1.16:z.kind==='oil'?.19:.11;
     z.flare.scale.setScalar(scale*(1+k*.146*Math.sin(q*5))+k*(z.hit||0)*.83);
    }
   }
 }
 return {build,tick,driver,reset,types};
}

const Y3_FLEET_URL="chibi-fleet.jpg";
function y3Stage(host,lbHost,S0,opt){const TH=window.THREE,en=opt.en,tx=y3Tx(en),RM=opt.rm;
  const r=new TH.WebGLRenderer({antialias:true,powerPreference:"high-performance"});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.outputEncoding=TH.sRGBEncoding;r.toneMapping=TH.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=TH.PCFSoftShadowMap;host.prepend(r.domElement);
  const sc=new TH.Scene();sc.background=new TH.Color(0x1b2c3a);sc.fog=new TH.Fog(0x31485a,30,60);
  const cam=new TH.PerspectiveCamera(34,1,.1,80),W=S0.W,H=S0.H,wx=x=>x-(W-1)/2,wz=y=>y-(H-1)/2;
  sc.add(new TH.HemisphereLight(0xb9cfe6,0x3b2a1e,.75));const sun=new TH.DirectionalLight(0xffd09a,1.6);sun.position.set(5,10,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-7,right:7,top:8,bottom:-8,far:30});sun.shadow.bias=-.002;sc.add(sun);
  const own=new Set(),keep=o=>{own.add(o);return o},mat=(c,o)=>keep(new TH.MeshStandardMaterial({color:c,roughness:.82,...o}));
  const cvTex=(w,h,f,rep)=>{const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=keep(new TH.CanvasTexture(c));t.encoding=TH.sRGBEncoding;if(rep){t.wrapS=t.wrapT=TH.RepeatWrapping;t.repeat.set(rep[0],rep[1])}t.anisotropy=4;return t};
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const wood=cvTex(128,128,(g,w,h)=>{g.fillStyle="#8a5f38";g.fillRect(0,0,w,h);for(let i=0;i<6;i++){g.fillStyle=`rgba(${50+rnd()*40|0},${28+rnd()*20|0},14,.5)`;g.fillRect(0,i*21.3,w,2);for(let k=0;k<14;k++){g.fillStyle=`rgba(${rnd()>.5?"255,214,160":"40,22,10"},.10)`;g.fillRect(rnd()*w,i*21.3+rnd()*20,30+rnd()*60,1)}}});
  const sandT=cvTex(256,256,(g,w,h)=>{g.fillStyle="#9c8660";g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()>.5?"230,208,160":"62,52,34"},${.05+rnd()*.12})`;const q=1+rnd()*3;g.fillRect(rnd()*w,rnd()*h,q,q)}for(let i=0;i<60;i++){g.fillStyle="rgba(74,92,48,.28)";g.beginPath();g.arc(rnd()*w,rnd()*h,3+rnd()*9,0,7);g.fill()}},[4,1.2]);
  const land=S0.b!=="chibi";
  const M={wood:keep(new TH.MeshStandardMaterial({map:wood,roughness:.85})),dark:mat(0x3a2a1e),foe:mat(0x2d333b),sailR:mat(0xb4442c,{side:TH.DoubleSide,roughness:.95}),sailB:mat(0x272b33,{side:TH.DoubleSide,roughness:.95}),flag:mat(0x101216,{side:TH.DoubleSide}),gold:mat(0xe0b050,{metalness:.55,roughness:.4}),sand:keep(new TH.MeshStandardMaterial({color:land?0x8a7a5c:0xb3a48e,map:sandT,roughness:1})),rock:mat(land?0x2a2822:0x5e5a50,{flatShading:true}),grass:mat(land?0x1d2a10:0x5c6b3b,{flatShading:true}),edge:keep(new TH.LineBasicMaterial({color:0x1c1408,transparent:true,opacity:.5})),ridge:mat(land?0x4a3d20:0x5c6b3b,{flatShading:true}),oil:mat(0x6a2f16)};
  const fire=keep(new TH.MeshBasicMaterial({color:0xffa53a,transparent:true,opacity:.9,depthWrite:false,blending:TH.AdditiveBlending})),fire2=keep(new TH.MeshBasicMaterial({color:0xff3b0a,transparent:true,opacity:.88,depthWrite:false})),smoke=keep(new TH.MeshBasicMaterial({color:0x2a2522,transparent:true,opacity:.42,depthWrite:false}));
  const G={box:keep(new TH.BoxGeometry(1,1,1)),cyl:keep(new TH.CylinderGeometry(1,1,1,20)),cone:keep(new TH.ConeGeometry(1,1,7)),disc:keep(new TH.CircleGeometry(1,28)),ring:keep(new TH.RingGeometry(S0.b==="chibi"?.89:.78,1,40)),sph:keep(new TH.SphereGeometry(1,12,8)),pl:keep(new TH.PlaneGeometry(1,1))};
  const ms=(g,m,s,p,rt,sh)=>{const o=new TH.Mesh(g,m);o.scale.set(...s);o.position.set(...p);if(rt)o.rotation.set(...rt);if(sh!==0){o.castShadow=true;o.receiveShadow=true}return o};
  /* 江水：兩層波紋＋火光倒影（uFire＝火勢 0～1） */
  const night=S0.b==="chibi"?y3Night({TH,sc,cam,keep,host,cvTex,sun,wx,wz,RM,url:Y3_SKY,deckUrl:Y3_DECK,rockUrl:Y3_ROCK,invalidate:()=>{dirty=true}}):null;
  const boats=night?y3Fleet({TH,keep,url:Y3_FLEET_URL,refresh:()=>{dirty=true}}):null;
  const wu=night?night.uniforms:{t:{value:0},f:{value:0}};const wm=keep(new TH.ShaderMaterial({uniforms:wu,vertexShader:"varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"varying vec3 p;uniform float t,f;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}void main(){vec2 q=p.xz;float a=n(q*vec2(1.6,3.4)+vec2(t*.35,t*.12)),b=n(q*vec2(3.7,8.)-vec2(t*.5,-t*.2));float w=a*.6+b*.4;vec3 c=mix(vec3(.035,.105,.15),vec3(.10,.24,.30),w);float g=smoothstep(.66,.86,w);c+=g*vec3(.34,.36,.33)*.55;float r=clamp((-p.z-.5)/6.,0.,1.);c+=vec3(1.,.36,.10)*r*r*(.10+f*.85)*(.35+g*1.7);float e=smoothstep(7.,16.,length(p.xz));gl_FragColor=vec4(mix(c,vec3(.10,.16,.21),e),1.);\n#include <encodings_fragment>\n}"}));
  const isWater=S0.T.includes("~");const base=ms(G.pl,night?night.water:isWater?wm:M.sand,[44,44,1],[0,isWater?-.12:-.03,0],[-Math.PI/2,0,0],0);base.receiveShadow=!isWater;sc.add(base);
  /* 地形：每格一塊，高度照種類；摺岸時重建那幾格（升起／沉下） */
  const HT={".":.06,"=":.3,"^":.52,"f":.06,"b":.1,"#":1.15,"~":-.6},gy=(S,x,y)=>{const b=YW.shp(S,x,y);const t=YW.ter(S,x,y);return b?(night?.39:.2):t==="~"?(night?.08:.03):(HT[t]||0)};
  const tg=new TH.Group();sc.add(tg);const TL=new Map();
  const edg=keep(new TH.BufferGeometry());edg.setAttribute("position",new TH.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,-.5,.5,0,.5,.5,0,.5,-.5,0,.5,-.5,0,.5,-.5,0,-.5],3));
  const tile=(x,y,t)=>{if(night)return night.tile(x,y,t);const g=new TH.Group();g.position.set(wx(x),0,wz(y));const h=HT[t];if(t==="~")return g;
    if(t==="b"){g.add(ms(G.box,M.wood,[.98,.1,1.02],[0,h-.05,0]))}
    else if(t==="#"){for(let i=0;i<3;i++)g.add(ms(G.cone,M.rock,[.42+rnd()*.25,1+rnd()*.8,.42+rnd()*.25],[(rnd()-.5)*.6,.4+rnd()*.2,(rnd()-.5)*.6],[0,rnd()*3,0]))}
    else if(t==="="){g.add(ms(G.box,M.sand,[1.02,.62,.82],[0,h-.31,0]));for(let i=0;i<4;i++)g.add(ms(G.cone,M.rock,[.13,.2,.13],[(rnd()-.5)*.9,h,.34*(i%2?1:-1)],[0,rnd()*3,0]))}
    else{g.add(ms(G.box,t==="^"?M.ridge:M.sand,[1.002,h+.6,1.002],[0,(h-.6)/2,0]));if(t==="^"){const z=new TH.LineSegments(edg,M.edge);z.position.y=h+.012;g.add(z)}if(t==="f")for(let i=0;i<4;i++)g.add(ms(G.cone,M.grass,[.2,.62,.2],[(rnd()-.5)*.7,h+.3,(rnd()-.5)*.7]))}
    return g};
  const setTile=(S,x,y)=>{const k=y*W+x,o=TL.get(k);if(o)tg.remove(o);const g=tile(x,y,S.T[k]);TL.set(k,g);tg.add(g);return g};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)setTile(S0,x,y);
  /* 棋盤線（畫在水面、地面上一點點） */
  {const P=[];const ln=(a,b,c,d)=>P.push(wx(a),.0,wz(b),wx(c),.0,wz(d));for(let y=0;y<H;y++)ln(0,y,W-1,y);for(let x=0;x<W;x++)ln(x,0,x,H-1);const g=keep(new TH.BufferGeometry());g.setAttribute("position",new TH.Float32BufferAttribute(P,3));const m=keep(new TH.LineBasicMaterial({color:land?0x1c1408:0xe7cf98,transparent:true,opacity:land?.55:.34}));const l=new TH.LineSegments(g,m);l.position.y=-.02;sc.add(l);const l2=new TH.LineSegments(g,m);l2.position.y=.075;l2.visible=land;if(night){l.position.y=.091;m.opacity=.33;m.color.setHex(0xffe4ac)}sc.add(l2)}
  /* 北岸遠景：山影、營帳、火把 */
  if(!night){const z0=wz(0),ridge=cvTex(1024,256,(g,w,h)=>{const L=[["#5a7183",70,60],["#41586a",110,46],["#2b3e4d",158,34]];for(const[c,y0,a]of L){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,y0+Math.sin(x*.011+y0)*a*.6+Math.sin(x*.029+y0*2)*a*.3+(rnd()-.5)*7);g.lineTo(w,h);g.fill()}}),fm=keep(new TH.MeshBasicMaterial({map:ridge,transparent:true,fog:false,toneMapped:false}));
    const b=ms(G.pl,fm,[34,6,1],[0,1.7,z0-6.4],[-.5,0,0],0);sc.add(b);
    for(let i=0;i<7;i++)sc.add(ms(G.cone,M.foe,[.42,.6,.42],[-5.4+i*1.8,.3,z0-1.35-(i%2)*.5],[0,.4,0]));const sh=ms(G.box,M.sand,[W+12,.7,3.2],[0,-.29,z0-2.1]);sc.add(sh);const s2=ms(G.box,M.sand,[W+12,.66,6],[0,-.27,wz(H-1)+3.5]);sc.add(s2)}
  /* 船 */
  const hullG=(()=>{const s=new TH.Shape();s.moveTo(-.26,-.4);s.quadraticCurveTo(-.3,.15,0,.52);s.quadraticCurveTo(.3,.15,.26,-.4);s.closePath();const g=new TH.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1,curveSegments:8});g.rotateX(Math.PI/2);g.translate(0,.18,0);return keep(g)})();
  const ship=b=>{if(night)return night.blaze(boats.build(b.id));const g=new TH.Group(),foe=b.s==="b",f=b.t==="flag";const sc1=f?1.12:b.t==="own"&&b.id==="o1"?1.08:.95;const hull=ms(hullG,foe?M.foe:M.dark,[sc1*1.35,1,sc1],[0,0,0],[0,foe?0:Math.PI,0]);g.add(hull);g.add(ms(G.box,M.wood,[.56*sc1*1.2,.03,.62*sc1],[0,.2,0]));
    if(b.id!=="o1"||foe){const back=foe?-.24:.3;g.add(ms(G.cyl,M.dark,[.022,f?1.35:.86,.022],[foe?0:-.3,f?.75:.55,back]));if(b.t!=="own"){const sl=ms(G.pl,foe?M.sailB:M.sailR,[f?.7:.46,f?.62:.44,1],[foe?0:-.3,f?.98:.72,back+.02],[0,foe?0:.35,0]);g.add(sl)}}
    if(f){g.add(ms(G.box,M.foe,[.5,.34,.4],[0,.36,-.1]));g.add(ms(G.pl,M.flag,[.5,.26,1],[.28,1.36,-.24]))}
    if(b.t==="south")for(let i=0;i<4;i++)g.add(ms(G.cyl,M.oil,[.085,.2,.085],[-.12+(i%2)*.24,.3,-.1+(i>>1)*.24]));
    if(b.t==="skiff")g.scale.setScalar(.8);
    const fg=new TH.Group();for(let i=0;i<9;i++)fg.add(ms(G.cone,i%2?fire:fire2,[.2+rnd()*.16,1,.2],[(rnd()-.5)*.6,.6,(rnd()-.5)*.8],null,0));for(let i=0;i<3;i++){const k=ms(G.sph,smoke,[.24+i*.09,.24+i*.09,.24+i*.09],[.1+i*.16,1.5+i*.5,-.1],null,0);k.userData.sm=i+1;fg.add(k)};fg.visible=false;g.add(fg);g.userData={fire:fg};return g};
  /* 棋座（沒有 3D 模型的武將用；名字刻在座上） */
  const nameTex=(t,bg)=>cvTex(256,256,(g,w)=>{g.fillStyle=bg;if(night){const grad=g.createRadialGradient(112,95,4,128,128,126);grad.addColorStop(0,"#9f3121");grad.addColorStop(.8,"#5d100c");grad.addColorStop(1,"#120904");g.fillStyle=grad}g.beginPath();g.arc(128,128,126,0,7);g.fill();g.strokeStyle="#f0c777";g.lineWidth=9;g.beginPath();g.arc(128,128,112,0,7);g.stroke();g.fillStyle="#ffe9bd";g.textAlign="center";g.textBaseline="middle";const c=[...t];g.font=`700 ${c.length>2?70:92}px "Songti TC","Noto Serif TC",serif`;if(c.length===2)c.forEach((q,i)=>g.fillText(q,128,80+i*98));else g.fillText(t,128,130)});
  const token=(t,bg)=>{const g=new TH.Group(),m=keep(new TH.MeshStandardMaterial({map:nameTex(t,bg),color:night?0x757575:0xffffff,roughness:.6}));g.add(ms(G.cyl,M.wood,[.4,.16,.4],[0,.08,0]));g.add(ms(G.disc,m,[.38,.38,1],[0,.165,0],[-Math.PI/2,0,0],0));return g};
  const TK={hg:["黃蓋","#7a2418"],zhf:["張飛","#7a2418"],zhy:["趙雲","#2b5168"],hz:["黃忠","#7a2418"],fz:["法正","#2b5168"],xhy:["夏侯淵","#22282f"],vil:["百姓","#5b6b34"],dou:["阿斗","#a8752a"]};
  const foeU=u=>{if(night&&(u.mv==="arrow"||u.mv==="stone"))return boats.build(u.id);const g=new TH.Group();if(u.mv==="arrow"){g.add(ms(G.box,M.wood,[.5,.9,.5],[0,.5,0]),ms(G.box,M.foe,[.66,.1,.66],[0,.98,0]),ms(G.cone,M.foe,[.5,.34,.5],[0,1.2,0],[0,.785,0]))}else if(u.mv==="stone"){g.add(ms(G.box,M.wood,[.6,.16,.7],[0,.22,0]),ms(G.box,M.dark,[.08,.6,.08],[-.2,.5,0]),ms(G.box,M.dark,[.08,.6,.08],[.2,.5,0]),ms(G.box,M.wood,[.08,.08,1.1],[0,.75,.05],[.55,0,0]),ms(G.sph,M.rock,[.15,.15,.15],[0,1.05,-.42]))}else if(u.mv==="stake"){for(let i=0;i<4;i++)g.add(ms(G.cyl,M.wood,[.035,.95,.035],[-.33+i*.22,.33,0],[i%2?.75:-.75,0,.12]));g.add(ms(G.cyl,M.dark,[.04,.92,.04],[0,.33,0],[0,0,Math.PI/2]))}
    else{const k=TK[u.id]||[u.mv==="cav"?"騎":"卒","#22282f"];g.add(token(k[0],k[1]));if(u.mv==="cav"){const pr=[ms(G.box,M.foe,[.2,.24,.5],[0,.42,0]),ms(G.box,M.foe,[.13,.34,.15],[0,.62,.26],[.5,0,0]),ms(G.cone,M.dark,[.12,.36,.12],[0,.72,-.04]),ms(G.cyl,M.wood,[.018,.9,.018],[.17,.72,.05],[.5,0,0])];for(const o of pr){o.userData.prop=1;g.add(o)}}else if(u.mv==="boss")g.add(ms(G.cyl,M.dark,[.025,1.5,.025],[-.3,.75,-.2]),ms(G.pl,M.sailB,[.5,.6,1],[-.04,1.2,-.2]));figAdd(u,g)}return g};
  const O=new Map(),P={};   /* id → {g,kind} ；P＝GLB 角色 */
  const put=(id,g)=>{sc.add(g);O.set(id,g);return g};
  const LB=new Map(),lbl=(id,html,cls)=>{let e=LB.get(id);if(!e){e=document.createElement("span");lbHost.append(e);LB.set(id,e)}if(id==="hg")e._off=0;if(e._h!==html){e.dataset.unit=id;e.innerHTML=night?html.replace(/●+/g,w=>"<em>"+("◆".repeat(w.length))+"</em>"):html;e._h=html}if(e._c!==cls){e.className=cls||"";e._c=cls}return e};
  /* 盤面對到狀態（每次操作後都呼叫；動畫只是中間過程） */
  let cur=S0;
  /* 還沒有專屬 3D 模型的人物：先用專案裡現成的靜態人物當替身，站在刻名字的棋座上（同一個檔只載一次，騎兵共用） */
  const FIG=new Map(),figOf=u=>FIG_URL[u.id]||(u.mv==="cav"?FIG_URL.cav:null);
  const figAdd=(u,g)=>{const f=figOf(u);if(!f)return;if(u.s==="r"&&u.id!=="dou")g.userData.low=1;else g.userData.fy=f[1]+.3;let q=FIG.get(f[0]);if(!q){q=ysC3Mods().then(async K=>{const b=await fetch(f[0]).then(r=>{if(!r.ok)throw new Error(f[0]+" "+r.status);return r.arrayBuffer()});if(dead)return null;const ld=new K.GLTFLoader();ld.setMeshoptDecoder(K.MeshoptDecoder);const o=(await ld.parseAsync(b,"")).scene;if(dead)return null;o.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;keep(m.geometry);for(const t of[m.material].flat()){keep(t);if(t.map)keep(t.map);t.metalness=Math.min(.2,t.metalness||0)}});const bx=new TH.Box3().setFromObject(o),sz=bx.getSize(new TH.Vector3()),c=bx.getCenter(new TH.Vector3());o.position.set(-c.x,-bx.min.y,-c.z);const w=new TH.Group();w.add(o);w.userData.h=sz.y;return w});FIG.set(f[0],q)}
    q.then(w=>{if(!w||dead)return;const c=w.clone(true);c.scale.setScalar(f[1]/w.userData.h);c.rotation.y=f[2]||0;c.position.y=.17;for(const o of g.children.filter(o=>o.userData.prop))o.visible=false;g.add(c);dirty=true}).catch(e=>console.warn("ys3d fig",u.id,e&&e.message))};
  const place=(id,x,y,S)=>{const g=O.get(id);
    if(id==="hg"&&P.hg){
      const tight=S.U.some(t=>t.id!=="hg"&&t.s==="r"&&t.hp>0&&t.x===x&&Math.abs(t.y-y)===1);
      P.hg.root.position.x=tight?(x<=4?-.245:.245):0;
      P.hg.root.scale.setScalar(tight?.756:.81);
    }if(g)g.position.set(wx(x),gy(S,x,y),wz(y))};
  const sync=S=>{cur=S;if(night)night.sync(S);if(boats)boats.reset();const live=new Set();for(const b of S.B){live.add(b.id);let g=O.get(b.id);if(!g)g=put(b.id,ship(b));g.visible=true;g.position.set(wx(b.x),0,wz(b.y));g.rotation.z=0;g.userData.fire.visible=!!b.fire}
    for(const u of S.U){if(u.hp<1)continue;live.add(u.id);let g=O.get(u.id);if(!g){if(P[u.id])g=P[u.id].holder;else if(u.s==="r"){g=token(...(TK[u.id]||[tx.nm[u.id]||"?","#7a2418"]));figAdd(u,g)}else g=foeU(u);put(u.id,g)}g.visible=true;place(u.id,u.x,u.y,S)}
    for(const[k,g]of O)if(!live.has(k))g.visible=false;
    for(let k=0;k<S.T.length;k++){const g=TL.get(k);if(g.userData.t!==S.T[k]){const n=setTile(S,k%W,k/W|0);n.userData.t=S.T[k]}}
    wu.f.value=Math.min(1,S.B.filter(b=>b.fire).length/3);dirty=true};
  /* 亮點、威脅線、預覽殘影 */
  const hi=new TH.Group(),thr=new TH.Group(),gh=new TH.Group();const tdg=new TH.Group();sc.add(hi,thr,gh,tdg);
  const mk=(c,o)=>keep(new TH.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,depthTest:false,fog:false,toneMapped:false})),HM={mv:mk(0xffd77a,.85),sel:mk(0xfff2c8,.95),tg:mk(0x7fe0ff,.85),bad:mk(0xff4a2c,.9),off:mk(0x8a98a4,.55),td:mk(0x9fe6ff,.8),pk:mk(0x8fd4ff,.5),gh:keep(new TH.MeshStandardMaterial({color:0x7fe0ff,transparent:true,opacity:.42,depthWrite:false}))};
  const clr=g=>{while(g.children.length)g.remove(g.children[0])};
  const mark=(x,y,k,s,ring)=>{const m=ms(ring?G.ring:G.disc,HM[k],[s,s,1],[wx(x),gy(cur,x,y)+.06,wz(y)],[-Math.PI/2,0,0],0);m.renderOrder=5;hi.add(m);return m};
  const setHi=L=>{clr(hi);for(const h of L)mark(h.x,h.y,h.k,h.s||(h.ring?.46:.17),h.ring);dirty=true};
  const hgLine=night?keep(HM.bad.clone()):null;if(hgLine)hgLine.depthTest=true;
  const seg=(a,b,m,w)=>{if(hgLine&&m===HM.bad&&P.hg?.holder.visible&&Math.abs(P.hg.holder.position.x-b[0])<.01&&Math.abs(P.hg.holder.position.z-b[1])<.01)m=hgLine;let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(night&&L>.68){a=[a[0]+.14*dx/L,a[1]+.14*dz/L];b=[b[0]-.32*dx/L,b[1]-.32*dz/L];L-=.46;w*=.7}if(L<.01)return;const o=ms(G.box,m,[w,.02,L],[(a[0]+b[0])/2,.36,(a[1]+b[1])/2],[0,Math.atan2(dx,dz),0],0);o.renderOrder=4;thr.add(o)};
  const setThr=(L,pk)=>{clr(thr);for(const t of(pk||[]).map(t=>({...t,pk:1})).concat(L)){const m=t.pk?HM.pk:t.hit?HM.bad:HM.off,a=[wx(t.from[0]),wz(t.from[1])],b=[wx(t.to[0]),wz(t.to[1])];if(t.leg){const c=[wx(t.leg[0]),wz(t.leg[1])];seg(a,c,m,.07);seg(c,b,m,.07)}else seg(a,b,m,.08);const q=ms(G.ring,m,[.44,.44,1],[b[0],.37,b[1]],[-Math.PI/2,0,0],0);q.renderOrder=5;thr.add(q);if(t.mount){const z=ms(G.ring,m,[.3,.3,1],[wx(t.mount[0]),.4,wz(t.mount[1])],[-Math.PI/2,0,0],0);z.renderOrder=5;thr.add(z)}}dirty=true};
  const setTide=t=>{clr(tdg);if(t)for(let x=0;x<W;x++)if(cur.T[t.y*W+x]==="~"){const m=ms(G.cone,HM.td,[.1,.34,.1],[wx(x)+.5,.03,wz(t.y)+.32],[0,0,t.d===3?Math.PI/2:-Math.PI/2],0);tdg.add(m)}dirty=true};
  const setGh=(S,Z)=>{clr(gh);if(Z){for(const b of Z.B){const a=S.B.find(q=>q.id===b.id);if(a&&(a.x!==b.x||a.y!==b.y))gh.add(ms(hullG,HM.gh,[1.3,1.05,1],[wx(b.x),.02,wz(b.y)],[0,b.s==="r"?Math.PI:0,0],0))}
      for(let k=0;k<Z.T.length;k++)if(Z.T[k]!==S.T[k])gh.add(ms(G.box,HM.gh,[1,Z.T[k]==="~"?.05:.62,.9],[wx(k%W),Z.T[k]==="~"?.33:0,wz(k/W|0)],null,0));
      for(const b of Z.B)if(b.fire){const a=S.B.find(q=>q.id===b.id);if(a&&!a.fire)gh.add(ms(G.ring,HM.bad,[.6,.6,1],[wx(b.x),.45,wz(b.y)],[-Math.PI/2,0,0],0))}}dirty=true};
  /* 事件動畫：一段一段播；skip 之後直接 sync */
  let tw=[],dirty=true,tk=0;const tween=(ms2,f)=>new Promise(ok=>{if(RM||!opt.fx()||skipAll){f(1);ok();return}tw.push({t:0,d:ms2/1000,f,ok})});let skipAll=false;
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,shake={v:0};
  const chibiCue=S0.b!=="chibi"?()=>null:y3ChibiFX({TH,sc,O,P,wx,wz,tween,keep,off:()=>dead||RM||!opt.fx()||skipAll});   /* 招式演出：Astra YS-FX-1222 */
  const play=async(ev,Z)=>{const S=cur;skipAll=false;const sail=(e,d)=>{const L=[O.get(e.id),e.u&&O.get(e.u)].filter(Boolean),a=[wx(e.from[0]),wz(e.from[1])],b=[wx(e.to[0]),wz(e.to[1])];return tween(d,t=>{const q=ease(t);for(const g of L){g.position.x=a[0]+(b[0]-a[0])*q;g.position.z=a[1]+(b[1]-a[1])*q}if(L[0])L[0].rotation.z=Math.sin(t*Math.PI*2)*.05;if(boats)boats.driver(L[0],"sail",t,b[0]-a[0],b[1]-a[1])})};
    for(let i=0;i<ev.length;i++){const e=ev[i];if(dead)return;const fxRun=chibiCue(e,ev,i,S);if(fxRun){await fxRun;continue}if(e.t==="sail"){const grp=[e];while(ev[i+1]&&ev[i+1].t==="sail"&&ev[i+1].k===e.k)grp.push(ev[++i]);await Promise.all(grp.map(z=>sail(z,300)));continue}
      if(e.t==="move"){const g=O.get(e.id);if(!g)continue;const a=g.position.clone(),b=[wx(e.to[0]),gy(Z,e.to[0],e.to[1]),wz(e.to[1])];await tween(420,t=>{const q=ease(t);g.position.set(a.x+(b[0]-a.x)*q,a.y+(b[1]-a.y)*q+Math.sin(t*Math.PI)*.35,a.z+(b[2]-a.z)*q)})}
      else if(e.t==="skill"){const p=P[e.id];if(p&&opt.fx()&&!skipAll)p.play("command");const g=O.get(e.id);if(g){const m=ms(G.ring,HM.sel,[.5,.5,1],[g.position.x,g.position.y+.08,g.position.z],[-Math.PI/2,0,0],0);hi.add(m);const n=ev[i+1]&&ev[i+1].t==="skill";const q=tween(p?620:320,t=>{m.scale.setScalar(.4+t*1.1);m.material.opacity=.95*(1-t*.5)}).then(()=>{hi.remove(m);HM.sel.opacity=.95});if(!n)await q}}
      else if(e.t==="fold"){const T0=e.c.map(([x,y])=>{const k=y*W+x;if(e.on){const g=setTile(Z,x,y);g.userData.t=Z.T[k];return g}return TL.get(k)});if(opt.fx()&&!skipAll)shake.v=.05;await tween(620,t=>{const q=ease(t);T0.forEach((g,j)=>{g.position.y=(e.on?1-q:q)*-.75;g.rotation.x=(e.on?1-q:q)*(j%2?.5:-.5)})})}
      else if(e.t==="arrow"||e.t==="shoot"&&e.to){const st=e.w==="stone",m=ms(st?G.sph:G.box,e.t==="arrow"?fire:st?M.rock:M.gold,st?[.14,.14,.14]:[.05,.05,.5],[0,0,0],null,0);sc.add(m);const a=[wx(e.from[0]),wz(e.from[1])],b=[wx(e.to[0]),wz(e.to[1])],h=e.w==="arrow"?.8:2;m.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);await tween(560,t=>{
        const f=boats&&e.t==="shoot"?Math.max(0,(t-.3)/.7):t;
        if(boats&&e.t==="shoot"){boats.driver(O.get(e.id),"shoot",t);m.visible=t>=.3}
        m.position.set(a[0]+(b[0]-a[0])*f,(boats?(st?1.45:.67):.9)*(1-f)+.25+Math.sin(f*Math.PI)*h,a[1]+(b[1]-a[1])*f);
        if(boats&&!st)m.rotation.x=-Math.atan2(Math.PI*h*Math.cos(f*Math.PI)-.67,Math.max(.05,Math.hypot(a[0]-b[0],a[1]-b[1])));
       });sc.remove(m)}
      else if(e.t==="ignite"){const g=O.get(e.id);if(g){g.userData.fire.visible=true;if(opt.fx()&&!skipAll)shake.v=.09;await tween(360,t=>g.userData.fire.scale.setScalar(.2+t*.8))}}
      else if(e.t==="hurt"||e.t==="ram"){if(opt.fx()&&!skipAll)shake.v=.12;const g=O.get(e.id);if(g)await tween(260,t=>{g.rotation.z=Math.sin(t*Math.PI*3)*.16*(1-t);if(boats)boats.driver(g,"hurt",t)})}
      else if(e.t==="down"){const g=O.get(e.id);if(g)await tween(380,t=>{g.rotation.z=t*1.3;g.position.y-=.012}),g.visible=false,g.rotation.z=0}
      else if(e.t==="bridge"){if(opt.fx()&&!skipAll)shake.v=.14;const L=e.c.map(([x,y])=>TL.get(y*W+x));await tween(760,t=>L.forEach((g,j)=>{g.position.y=-t*t*1.2;g.rotation.z=(j?1:-1)*t*.7}))}
      else if(e.t==="spawn"){sync(Object.assign({},cur,{U:Z.U.filter(u=>u.id===e.id||cur.U.some(q=>q.id===u.id)).map(u=>u.id===e.id?{...u,x:e.x,y:e.y}:cur.U.find(q=>q.id===u.id))}));await tween(260,()=>{})}
      else if(e.t==="sink"){const g=O.get(e.id);if(g)await tween(520,t=>{g.position.y=boats?-1.46*t*t:-t*.9;g.rotation.z=t*.6;if(boats)boats.driver(g,"sink",t)}),g.visible=false}
      else if(e.t==="strike"){const g=O.get(e.id);if(g){const a=[wx(e.from[0]),wz(e.from[1])],b=[wx(e.to[0]),wz(e.to[1])];await tween(420,t=>{const q=Math.sin(t*Math.PI)*.8;if(boats)boats.driver(g,"strike",t,b[0]-a[0],b[1]-a[1]);g.position.x=a[0]+(b[0]-a[0])*q;g.position.z=a[1]+(b[1]-a[1])*q})}}
      else if(e.t==="push"){const g=O.get(e.id);if(g){const a=g.position.clone(),b=[wx(e.to[0]),wz(e.to[1])];await tween(320,t=>{const q=ease(t);g.position.x=a.x+(b[0]-a.x)*q;g.position.z=a.z+(b[1]-a.z)*q})}}
      else if(e.t==="saved"||e.t==="join"){for(const k in P)P[k].play(e.t==="saved"?"salute":"select");if(opt.toast)opt.toast(e);await tween(420,()=>{})}
      else if(opt.toast)opt.toast(e)}
    skipAll=false;tw=[];sync(Z)};
  /* 鏡頭：把整個盤塞進畫面；拖曳左右轉一點、兩指／滾輪縮放 */
  const view={yaw:0,zoom:1,w:0,h:0};const fit=()=>{const w=host.clientWidth|0,h=host.clientHeight|0;if(w<2||h<2)return;if(w!==view.w||h!==view.h){view.w=w;view.h=h;r.setSize(w,h,false)}cam.aspect=w/h;const pitch=night?.91:cam.aspect<.75?1.06:cam.aspect<1.2?.86:.78,tgt=new TH.Vector3(0,.15,night?-.55:cam.aspect<.75?.35:.2);
    let lo=6,hi2=40;const pts=[];for(const x of[-.75,W-.25])for(const y of[-.55,H-.35])for(const q of[0,1.5])pts.push(new TH.Vector3(wx(x),q,wz(y)));
    for(let i=0;i<18;i++){const d=(lo+hi2)/2;cam.position.set(tgt.x+Math.sin(view.yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(view.yaw)*Math.cos(pitch)*d);cam.lookAt(tgt);cam.updateProjectionMatrix();if(night){cam.projectionMatrix.elements[9]+=.105;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}cam.updateMatrixWorld();const ok=pts.every(p=>{const q=p.clone().project(cam);return Math.abs(q.x)<.985&&(night?q.y<.71&&q.y>-.955:Math.abs(q.y)<.985)});if(ok)hi2=d;else lo=d}
    const d=hi2/view.zoom;sc.fog.near=d+3;sc.fog.far=d+22;cam.position.set(tgt.x+Math.sin(view.yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(view.yaw)*Math.cos(pitch)*d);cam.lookAt(tgt);cam.updateMatrixWorld();dirty=true};
  const rc=new TH.Raycaster(),pj=new TH.Vector3();
  /* 點到哪一格：先看有沒有點在亮著的目標附近（手指容錯），再看武將身體，最後才算地面 */
  const pick=(cx,cy,hot,any)=>{const b=r.domElement.getBoundingClientRect(),px=cx-b.left,py=cy-b.top,scr=(x,y,q)=>{pj.set(wx(x),q,wz(y)).project(cam);return[(pj.x+1)/2*b.width,(1-pj.y)/2*b.height]};
    let best=null,bd=1e9;for(const[x,y]of hot||[]){const s=scr(x,y,gy(cur,x,y)),d=Math.hypot(s[0]-px,s[1]-py);if(d<bd){bd=d;best=[x,y]}}
    const cell=Math.abs(scr(1,H-2,0)[0]-scr(0,H-2,0)[0]);if(best&&bd<cell*.42)return best;
    let ub=null,ud=1e9;if(!any)for(const u of cur.U)if(u.hp>0&&u.s==="r"){const px0=u.x+(u.id==="hg"&&P.hg?P.hg.root.position.x:0),a=scr(px0,u.y,.1),c=scr(px0,u.y,P[u.id]?1.85:.3),t=Math.max(0,Math.min(1,(a[1]-py)/Math.max(1,a[1]-c[1]))),d=Math.hypot(px-(a[0]+(c[0]-a[0])*t),py-(a[1]+(c[1]-a[1])*t));if(d<cell*.4&&d<ud){ud=d;ub=[u.x,u.y]}}
    if(ub)return ub;if(best&&bd<cell*.62)return best;
    let nb=null,nd=1e9;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=scr(x,y,gy(cur,x,y)),d=Math.hypot(s[0]-px,s[1]-py);if(d<nd){nd=d;nb=[x,y]}}return any||nd<cell*.75?nb:null};
  const el=r.domElement,PT=new Map();let mv0=0,pin=0,dn=null,drg=false;
  el.addEventListener("pointerdown",e=>{PT.set(e.pointerId,[e.clientX,e.clientY]);try{el.setPointerCapture(e.pointerId)}catch(_){}if(PT.size===1){dn=[e.clientX,e.clientY];mv0=0;drg=!!(opt.drag&&opt.drag(e.clientX,e.clientY,0))}else{if(drg&&opt.drag)opt.drag(0,0,3);drg=false;mv0=99;const a=[...PT.values()];pin=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/view.zoom}});
  el.addEventListener("pointermove",e=>{const o=PT.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0];PT.set(e.pointerId,[e.clientX,e.clientY]);if(PT.size===2){const a=[...PT.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);view.zoom=Math.max(1,Math.min(2.2,d/pin));fit()}else if(dn){mv0=Math.max(mv0,Math.hypot(e.clientX-dn[0],e.clientY-dn[1]));if(mv0>12&&drg){opt.drag(e.clientX,e.clientY,1);return}if(mv0>12){view.yaw=Math.max(-.55,Math.min(.55,view.yaw-dx*.004));fit()}}});
  const up=e=>{const had=PT.delete(e.pointerId);if(drg&&PT.size===0){drg=false;if(mv0>12||e.type==="pointercancel"){opt.drag(e.clientX,e.clientY,e.type==="pointercancel"?3:2);dn=null;return}}if(had&&e.type==="pointerup"&&mv0<=12&&PT.size===0&&opt.tap)opt.tap(e.clientX,e.clientY);if(PT.size===0)dn=null};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
  el.addEventListener("wheel",e=>{e.preventDefault();view.zoom=Math.max(1,Math.min(2.2,view.zoom*(e.deltaY<0?1.08:.93)));fit()},{passive:false});
  /* 標籤（DOM，字才清楚）：投影到畫面 */
  /* 名牌不准互相壓住（AGENTS.md 版面規則）：先算每塊要放哪，再由上往下讓開；武將名牌在腳下，後面還有武將時挪到旁邊，不遮他的頭 */
    const labels=()=>{
    const used=[],bodies=[];
    for(const [id,tall] of [...cur.U.filter(z=>z.hp>0&&z.id!=='hg'&&(P[z.id]||O.get(z.id)?.userData.low)).map(z=>[z.id,1.7]),['hg',P.hg?1.76:.7],...cur.B.filter(b=>b.fire).map(b=>[b.id,1.2])]){
      const g=O.get(id);if(!g?.visible)continue;
      pj.copy(g.position);if(id==="hg"&&P.hg)pj.x+=P.hg.root.position.x;pj.project(cam);
      const x=(pj.x+1)*view.w/2,y=(1-pj.y)*view.h/2;
      pj.copy(g.position);pj.y+=tall;pj.project(cam);
      const top=(1-pj.y)*view.h/2;
      bodies.push({x,y:(top+y)/2,w:Math.max(12,(y-top)*.3),h:(y-top)/2+3});
    }
    const touch=(a,b)=>Math.abs(a.x-b.x)<a.w+b.w+2&&Math.abs(a.y-b.y)<a.h+b.h+2;
    for(const[id,e] of LB){
      const g=O.get(id);
      if(!g||!g.visible||e._off){e.style.display="none";continue}
      const lo=!!P[id]||!!g.userData.low;pj.copy(g.position);if(id==="hg"&&P.hg)pj.x+=P.hg.root.position.x;
      if(lo)pj.z+=.52;else pj.y+=(id==="e1"?1.52:id==="e2"?1.34:e._y||1.14);
      pj.project(cam);e.style.display="";
      const w=e.offsetWidth/2,h=e.offsetHeight/2,X=(pj.x+1)*view.w/2,Y=(1-pj.y)*view.h/2;
      const cap=(x,m,d)=>Math.max(m+2,Math.min(d-m-2,x));
      const options=lo?[[0,h],[w+22,-h-8],[-w-22,-h-8],[w+22,h],[-w-22,h],[0,h+23],[w+16,-h-26],[-w-16,-h-26],[w+22,h+20],[-w-22,h+20]]:[[0,-h],[0,-h-22],[w+12,-h],[-w-12,-h],[0,h+22],[w+12,h],[-w-12,h],[0,-h-44],[w+12,-h-24],[-w-12,-h-24]];
      const avoid=[];
      if(id==="hg"&&P.hg){
        const d=X<view.w*.5?-1:1;
        options.unshift([d*(w+19),-h-13],[d*(w+19),-h-36],[d*(w+16),h+1]);
        for(const b of cur.B)if(b.s==="b"){
          pj.set(wx(b.x),.35,wz(b.y)).project(cam);
          avoid.push({x:(1+pj.x)*view.w*.5,y:(1-pj.y)*view.h*.5,w:10,h:13});
        }
      }
      let best,score=Infinity;
      for(const [i,[dx,dy]] of options.entries()){
        const a={x:cap(X+dx,w,view.w),y:cap(Y+dy,h,view.h),w,h};
        const cost=i+38*avoid.filter(b=>touch(a,b)).length+100*used.filter(b=>touch(a,b)).length+12*bodies.filter(b=>touch(a,b)).length;
        if(cost<score){score=cost;best=a;if(!score)break}
      }
      /* 太擠時，沒站人的船先不掛名牌，留給武將 */
      if(score>=100&&!lo&&id!=='hg'){e.style.display='none';continue}
      used.push(best);
      e.style.transform='translate('+(best.x-w).toFixed(1)+'px,'+(best.y-h).toFixed(1)+'px)';
    }
  };

  let raf=0,last=0,dead=false,frames=0;const FT=[];
  const loop=t=>{if(dead)return;if(!host.isConnected){end();return}raf=requestAnimationFrame(loop);if(document.hidden){last=0;return}const dt=last?Math.min(.1,(t-last)/1000):0;if(last){FT.push(t-last);if(FT.length>240)FT.shift()}last=t;
    const T0=tw;tw=[];for(const a of T0){a.t+=dt/a.d;const q=skipAll?1:Math.min(1,a.t);a.f(q);if(q<1)tw.push(a);else a.ok()}
    if(!RM){tk+=dt;wu.t.value=tk;for(const k in P)if(!P[k].cueActive)P[k].tick(dt);for(const g of O.values())if(g.userData.fire&&g.userData.fire.visible)g.userData.fire.children.forEach((c,i)=>{if(c.userData.halo)return;if(night){c.scale.y=1.16+.21*Math.sin(tk*8+i*2.3);c.position.y=.22+c.scale.y*.5;return}const k=c.userData.sm;if(k){const q=(tk*.35+k/3)%1;c.position.set(-.1-q*.5,1.2+q*1.3,-.1);c.scale.setScalar(.2+q*.34);return}c.scale.y=1.05+.3*Math.sin(tk*9+i*1.7)+.2*Math.sin(tk*17+i);c.position.y=.25+c.scale.y/2});dirty=true}
    if(host.clientWidth!==view.w||host.clientHeight!==view.h)fit();
    if(shake.v>.002&&!RM){const s=shake.v;sc.position.set((Math.random()-.5)*s,(Math.random()-.5)*s,0);shake.v*=.88;if(shake.v<=.002)sc.position.set(0,0,0)}
    if(boats&&(dirty||tw.length))boats.tick(tk,!RM&&opt.fx()&&!skipAll);if(night&&(dirty||tw.length))night.frame(view);if(dirty||tw.length){r.render(sc,cam);labels();frames++;dirty=false}};
  const end=()=>{if(dead)return;dead=true;cancelAnimationFrame(raf);skipAll=true;for(const a of tw)try{a.f(1);a.ok()}catch(e){}tw=[];for(const k in P)try{P[k].dispose()}catch(e){}for(const x of own)try{x.dispose()}catch(e){}try{r.renderLists.dispose();r.dispose();r.forceContextLoss()}catch(e){}r.domElement.remove()};
  /* GLB 武將：載好就換掉棋座；載不到就留著棋座，照樣能玩 */
  const hero=async(id,url)=>{const K=await ysC3Mods();const b=await fetch(url).then(q=>{if(!q.ok)throw new Error(url+" "+q.status);return q.arrayBuffer()});if(dead)return;const p=await ysC3Piece(TH,K,b);if(dead){p.dispose();return}p.root.scale.setScalar(id==="hg"?.81:.92);p.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});const h=new TH.Group();h.add(p.root);p.holder=h;P[id]=p;const old=O.get(id);if(old){sc.remove(old);O.delete(id)}put(id,h);const u=cur.U.find(z=>z.id===id);if(u&&u.hp>0)place(id,u.x,u.y,cur);else h.visible=false;dirty=true};
  sync(S0);for(const[k,g]of TL)g.userData.t=S0.T[k];fit();raf=requestAnimationFrame(loop);
  return{sync,play,setHi,setThr,setGh,setTide,lbl,LB,pick,hero,end,fit,skip(){skipAll=true},get busy(){return tw.length>0},stats(){const a=FT.slice().sort((x,y)=>x-y);return{frames,med:a[a.length>>1]||0,p95:a[a.length*.95|0]||0,...r.info.memory,calls:r.info.render.calls,tris:r.info.render.triangles}},P,view}}
/* ===== 赤壁招式演出（Astra 交件 YS-FX-1222，原檔照收） ===== */
/* 一手千秋・赤壁 | YS-FX-1222. Only consumes committed events. Three r149.
   Instanced solid 3D strokes follow board coordinates. Reuse one arena per stage. */
function y3ChibiFX({TH,sc,O,P,wx,wz,tween,keep,off}) {
  const V = TH.Vector3, up = new V(0,1,0), tau = Math.PI*2;
  const clamp = n => Math.max(0,Math.min(1,n));
  const ease = n => (n=clamp(n), n*n*(3-2*n));
  const ramp = (u,a,b) => ease((u-a)/(b-a));
  const mix = (a,b,u) => a.clone().lerp(b,u);
  const cell = ([x,y],h=.38) => new V(wx(x),h,wz(y));
  const anchor = (id,h=0) => {
    const g=O.get(id);
    return g && g.position.clone().addScaledVector(up,h);
  };
  const gold=0xffbd4d, silk=0xffeab0, red=0xd83b1d, jade=0x32d6cb, foam=0xc5ffef;
  const ember=0xff661a, sun=0xffea83;
  let batch, count=0;
  const obj=new TH.Object3D(), dir=new V(), color=new TH.Color();
  function prepare(){
    if(batch)return;
    const mesh=keep(new TH.BoxGeometry(1,1,1));
    const mat=keep(new TH.MeshBasicMaterial({toneMapped:false}));
    batch=keep(new TH.InstancedMesh(mesh,mat,256));
    batch.name='YS chibi signals'; batch.frustumCulled=false;
    batch.visible=false; batch.count=0; batch.raycast=()=>{};
    batch.instanceMatrix.setUsage(TH.DynamicDrawUsage);
    sc.add(batch);
  }
  function stroke(a,b,w,c){
    if(count>=256||w<.002)return;
    dir.subVectors(b,a);
    const len=dir.length();
    if(len<.001)return;
    obj.position.addVectors(a,b).multiplyScalar(.5);
    obj.quaternion.setFromUnitVectors(up,dir.multiplyScalar(1/len));
    obj.scale.set(w,len+.004,w); obj.updateMatrix();
    batch.setMatrixAt(count,obj.matrix); batch.setColorAt(count++,color.setHex(c));
  }
  function curve(fn,n,w,c){
    let a=fn(0);
    for(let i=1;i<=n;i++){
      const b=fn(i/n); stroke(a,b,typeof w==='function'?w(i/n):w,c); a=b;
    }
  }
  function halo(p,r,w,c){
    curve(q=>new V(p.x+r*Math.cos(tau*q),p.y,p.z+r*Math.sin(tau*q)),20,w,c);
  }
  function burst(p,t,n,c,force){
    if(t<=0||t>=1)return;
    for(let j=0;j<n;j++){
      const a=j*2.4,v=force*(.5+(j%7)*.075);
      const pos=q=>new V(p.x+Math.cos(a)*q*v,p.y+v*q*(2.7-q*2.8),p.z+Math.sin(a)*v*q);
      stroke(pos(Math.max(0,t-.13)),pos(t),.052*(1-t),j%3?c:silk);
    }
  }
  async function animate(ms,draw){
    prepare();
    try {
      await tween(ms,t=>{
        count=0;
        if(t<1)draw(t);
        batch.count=count; batch.visible=count>0;
        if(count){batch.instanceMatrix.needsUpdate=true; batch.instanceColor.needsUpdate=true}
      });
    } finally {batch.visible=false;batch.count=0}
  }
  // The flag signals the actual ships selected by the player. Only moving hulls receive a line.
  function link(a,events){
    const fleet=[...new Set(events.filter(e=>e.t==='sail'||e.t==='ram').map(e=>e.id))]
      .map(id=>anchor(id,.54)).filter(Boolean);
    return animate(470,t=>{
      const q=ramp(t,0,.64), f=1-ramp(t,.75,1), pole=a.clone();
      pole.x+=.31; pole.y+=.45;
      const head=pole.clone().add(new V(.14+.24*q,.6+.18*Math.sin(t*3),0));
      stroke(pole,head,.045,gold);
      for(let j=0;j<10;j++){
        const p=head.clone().add(new V(j*.074*q,-.015*j+.042*Math.sin(t*9-j*.6),.09*Math.sin(t*11-j*.43)));
        stroke(p,p.clone().add(new V(0,-.4*(1-j*.092),0)),.076*f,j===0||j===9?gold:red);
      }
      const src=a.clone();src.y+=.6;
      for(const dst of fleet){
        const arc=u=>mix(src,dst,u).addScaledVector(up,.32*Math.sin(Math.PI*u));
        curve(v=>arc(v*q),10,.039*f,gold);
        halo(dst,.24+.26*q,.042*f,silk);
      }
    });
  }
  // Lu Su sends a folding fan of tide lines. A rising wave means raise, a receding wave means lower.
  function fold(a,e){
    const coast=e.c.map(c=>cell(c,e.on?.18:.56)),m=coast[Math.floor(coast.length/2)];
    return animate(490,t=>{
      const q=ramp(t,.06,.84), f=1-ramp(t,.78,1);
      const pivot=a.clone().add(new V(.28,.62,0));
      let prev;
      for(let j=-5;j<=5;j++){
        const ang=j*.25*ramp(t,0,.44),p=pivot.clone().add(new V(.63*Math.sin(ang),.45*Math.cos(ang),-.43*Math.cos(ang)));
        stroke(pivot,p,.021*f,j%2?gold:silk);if(prev)stroke(prev,p,.07*f,jade);prev=p;
      }
      for(const dst of coast){
        const arc=u=>mix(pivot,dst,u).addScaledVector(up,.55*Math.sin(Math.PI*u));
        curve(v=>arc(q*(.5+v*.5)),14,.041*f,jade);
      }
      for(let j=0;j<3;j++){
        const s=ramp(t,.36+j*.07,1);
        if(!s)continue;
        curve(v=>new V(m.x+(v-.5)*3*s,m.y+(e.on?1:-1)*.32*s+.04*Math.sin(11*v+8*t),
          m.z+(j-1)*.24+.075*Math.sin(v*9-t*8)),22,.048*f,j===1?foam:jade);
      }
    });
  }
  function wind(S,events){
    // Each wind streak travels from an existing fire to the cell it actually reached.
    const embers=S.B.filter(b=>b.fire&&b.s==='b');
    const paths=[];
    for(const e of events){
      if(e.t!=='ignite'||!['spread','wind'].includes(e.by))continue;
      const src=embers.find(b=>(b.x===e.x+1&&b.y===e.y)||(b.x===e.x&&b.y===e.y+1));
      if(src)paths.push([cell([src.x,src.y],.9),cell([e.x,e.y],.77)]);
    }
    const a=anchor('zy',.68),b=anchor('ls',.68);
    if(!paths.length&&embers.length){
      const p=cell([embers[0].x,embers[0].y],.9);
      paths.push([p.clone().add(new V(1,0,1)),p]);
    }
    return animate(695,t=>{
      if(a&&b&&t<.57){
        const m=mix(a,b,.5).addScaledVector(up,.47);
        for(const p of [a,b])stroke(p,mix(p,m,ramp(t,0,.38)),.06*(1-ramp(t,.4,.57)),p===a?gold:jade);
      }
      for(const [p,z] of paths.slice(0,3)){
        for(let j=0;j<4;j++){
          const k=ramp(t,.16+j*.05,.84+j*.05);
          if(!k||k>=1)continue;
          const front=mix(p,z,k);
          curve(u=>{
            const v=k-(1-u)*.84;
            return mix(p,z,v).add(new V(.115*(j-1.5),.19*Math.sin(4*v+j)+.13*j,.12*(j-1.5)));
          },14,u=>.042*u*Math.sin(Math.PI*k),j===0?ember:j===1?gold:foam);
          if(j===0)burst(front,k,12,ember,.46);
        }
      }
    });
  }
  // YS-HG-1222. Lock the bow, nock and projectile to one 880 ms timeline.
  async function hgShot(e,S,p){
    const from=cell(e.from),target=cell(e.to,.46),delta=target.clone().sub(from);
    const yaw=p.root.rotation.y,aim=Math.atan2(-delta.z,delta.x)-.12;
    const side=new V(-delta.z,0,delta.x).normalize();
    const distance=Math.hypot(delta.x,delta.z),height=Math.min(2.05,.87+.17*distance);
    const mount=[...S.B,...S.U.filter(u=>u.hp>0)].find(b=>{
      const x=b.x-e.from[0],z=b.y-e.from[1],dot=x*delta.x+z*delta.z;
      return x*delta.z===z*delta.x&&dot>0&&dot<distance*distance;
    });
    let clock=0,start;
    const arrow=p.root.getObjectByName('Arrow');
    const step=u=>{if(u>clock){p.tick(u-clock);clock=u}};
    p.cueActive=true;p.play('command');
    try{
      await animate(880,t=>{
        const flashAt=.395,fireFrame=.48*1.26;
        const u=clamp(t/flashAt),q=clamp((t-flashAt)/.47);
        p.root.rotation.y=yaw+(aim-yaw)*ramp(t,0,.26)*(1-ramp(t,.77,1));
        step(fireFrame*u);
        if(mount&&t<.78)halo(cell([mount.x,mount.y],.46),.47,.049*(1-ramp(t,.55,.78)),silk);
        if(t<flashAt){
          if(t>.22)halo(arrow.localToWorld(new V(.954,0,0)),.072,.045*ramp(t,.22,flashAt),sun);
          return;
        }
        if(!start)start=arrow.localToWorld(new V(.954,0,0));
        step(.515*1.26+(.484*1.26)*(t-flashAt)/(1-flashAt));
        if(q<1){
          const at=v=>mix(start,target,v).addScaledVector(up,4*height*v*(1-v));
          const tip=at(q),axis=target.clone().sub(start).addScaledVector(up,4*height*(1-2*q)).normalize();
          const tail=tip.clone().addScaledVector(axis,-.61);
          stroke(tail,tip,.038,silk);
          for(const sign of [-1,1])stroke(tail.clone().addScaledVector(side,.064*sign),mix(tail,tip,.24),.037,red);
          halo(tip,.095,.064,sun);
          if(q>0)curve(z=>at(q-Math.min(q,.33)*(1-z)),12,z=>.083*z,ember)
        }
        burst(target,(t-.83)*5.88,24,ember,.91)
      });
    }finally{p.root.rotation.y=yaw;p.cueActive=false;p.play('idle')}
  }

  function arrow(e,S){
    if(P.hg&&P.hg.root.getObjectByName("Arrow"))return hgShot(e,S,P.hg);
    const a=cell(e.from,1.03),b=cell(e.to,.46),delta=b.clone().sub(a);
    const height=Math.min(2.25,1.1+.18*Math.hypot(delta.x,delta.z));
    const at=u=>mix(a,b,u).addScaledVector(up,4*height*u*(1-u));
    const side=new V(-delta.z,0,delta.x).normalize();
    const mount=[...S.B,...S.U.filter(u=>u.hp>0)].find(p=>{
      const x=p.x-e.from[0],z=p.y-e.from[1],dot=x*delta.x+z*delta.z;
      return x*delta.z===z*delta.x&&dot>0&&dot<delta.x**2+delta.z**2;
    });
    return animate(880,t=>{
      const q=clamp((t-.24)/.6),v=ramp(t,0,.24);
      if(mount&&t<.72)halo(cell([mount.x,mount.y],.46),.48,.045*(1-ramp(t,.52,.72)),silk);
      if(t<.39){
        const bow=a.clone().add(new V(delta.x,0,delta.z).normalize().multiplyScalar(.28));
        const grip=bow.clone().lerp(a,.9*v*(1-ramp(t,.24,.3)));
        const arc=u=>bow.clone().addScaledVector(side,(u-.5)*1.1).addScaledVector(up,-.15+.25*Math.sin(Math.PI*u));
        const w=1-ramp(t,.29,.39);
        curve(arc,14,.051*w,gold);
        for(const x of [0,1])stroke(arc(x),grip,.024*w,silk);
      }
      if(q<1){
        const head=at(q), tangent=delta.clone().addScaledVector(up,4*height*(1-2*q)).normalize();
        const tail=head.clone().addScaledVector(tangent,-.74);
        stroke(tail,head,.047,silk);
        for(const sign of [-1,1])stroke(tail.clone().addScaledVector(side,.077*sign),mix(tail,head,.27),.044,red);
        halo(head,.09,.065,sun);
        if(q>0)curve(u=>at(q-Math.min(q,.35)*(1-u)),14,u=>.088*u,ember);
      }
      burst(b,(t-.8)*5,26,ember,.96);
    });
  }
  async function ram(e){
    const ship=O.get(e.id),a=ship.position.clone(),b=cell([e.x,e.y],0);
    const yaw=ship.rotation.y,heel=ship.rotation.z;
    const forward=b.clone().sub(a).normalize(),side=new V(-forward.z,0,forward.x);
    try{
      await animate(550,t=>{
        const u=clamp(t/.69),q=u*u;if(ship.userData.fleet){const d=ship.userData.fleet;d.motion=Math.sin(t*Math.PI);d.progress=t;d.kick=t;d.yaw=Math.PI;}
        ship.position.copy(mix(a,b,.88*q)).addScaledVector(up,.08*Math.sin(Math.PI*u)-.58*ramp(t,.69,1));
        ship.rotation.y=Math.atan2(forward.x,forward.z)+(ship.userData.fleet?Math.PI:0);
        ship.rotation.z=.48*ramp(t,.7,1);
        for(const sign of [-1,1]){
          const root=ship.position.clone().addScaledVector(up,.14);
          stroke(root,root.clone().addScaledVector(forward,-.75*q).addScaledVector(side,sign*.38*q),.05,foam);
        }
        burst(b.clone().addScaledVector(up,.3),clamp((t-.58)/.42),30,ember,1.14);
      });
      ship.visible=false;
    }finally{ship.rotation.y=yaw;ship.rotation.z=heel;ship.position.copy(a)}
  }
  // Return null for the stage's existing move, sail, fold geometry and fire events.
  return function cue(e,events,i,S){
    if(S.b!=='chibi'||off())return null;
    if(e.t==='wet'||e.t==='legged'){
      const p=cell([e.x,e.y],e.t==='wet'?.76:.39);
      return animate(320,t=>{
        if(e.t==='wet'){
          halo(p,.28+.4*t,.07*(1-t),foam);
          burst(p,t,16,jade,.62);
        }else{
          for(const d of [-1,1])stroke(p.clone().add(new V(-.33,.06,d*.33)),p.clone().add(new V(.33,.06,-d*.33)),.105*(1-t*t),sun);
        }
      });
    }
    if(e.t==='arrow')return arrow(e,S);
    if(e.t==='ram'&&O.has(e.id))return ram(e);
    if(e.t!=='skill')return null;
    const a=anchor(e.id,.13);
    if(!a)return null;
    const rest=events.slice(i+1);
    if(e.s==='wind'){
      if(i&&events[i-1].s==='wind')return Promise.resolve();
      for(const id of ['zy','ls'])if(P[id])P[id].play('command');
      return wind(S,rest);
    }
    if(e.s==='link'||e.s==='fold'){
      if(P[e.id])P[e.id].play('command');
      if(e.s==='link')return link(a,rest);
      const bank=rest.find(x=>x.t==='fold');
      if(bank)return fold(a,bank);
    }
    if(e.s==='shot'&&rest.some(x=>x.t==='arrow')){
      // The projectile owns the GLB draw and release.
      return Promise.resolve();
    }
    return null;
  };
}
