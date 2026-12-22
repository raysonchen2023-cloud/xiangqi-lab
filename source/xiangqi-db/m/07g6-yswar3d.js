/* ---------- 一手千秋・3D 戰棋：畫面與操作（YS-3D-1222，12/22 iMac Claude 1） ----------
   #/battle/ys3d/<0|1|2>：長坂 → 赤壁 → 定軍山。規則全部在 07g5-yswar.js（YW），這裡只負責：點 3D 武將、亮可走的點、招式預覽再確定、播事件動畫。
   狀態一律以 YW 回傳的為準：動畫播到一半跳過、關掉動畫、減少動態，畫面都用 sync() 直接對到新狀態，不會影響判定。
   模型：周瑜、魯肅用 Astra 的行動版 GLB（YS_C3，載法沿用 07g3 的 ysC3Mods／ysC3Piece）；船、岸、箭樓是程式做的幾何。還沒有 3D 的武將用寫名字的角色棋座，不拿別人的模型頂替。
   試玩：不計分、不寫 battleSeal／修為／排位；選路紀錄只放 sessionStorage「ys3dWar」。 */
const Y3K="ys3dWar",Y3B=["changban","chibi","dingjun"];
const Y3={lv:1,fx:1,res:[null,null,null],log:[]};
function y3Load(){try{const o=JSON.parse(sessionStorage.getItem(Y3K)||"null");if(o)for(const k of["lv","fx","res","log"])if(k in o)Y3[k]=o[k]}catch(e){}Y3.lv=Math.max(0,Math.min(4,Y3.lv|0));if(!Array.isArray(Y3.res)||Y3.res.length!==3)Y3.res=[null,null,null];if(!Array.isArray(Y3.log))Y3.log=[]}
function y3Save(){try{sessionStorage.setItem(Y3K,JSON.stringify(Y3))}catch(e){}}
function y3Css(){if(document.getElementById("y3css"))return;const s=document.createElement("style");s.id="y3css";s.textContent=`
.view.y3v{padding:0;max-width:none}
body:has(.y3) .xqbot,body:has(.y3) .fbbtn{display:none!important}
.y3{position:relative;display:flex;flex-direction:column;height:calc(100dvh - var(--y3top,56px));min-height:420px;background:#0d1a22;color:#f3e9d6;overflow:hidden;user-select:none;-webkit-user-select:none}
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
@media(min-width:900px) and (orientation:landscape){.y3{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) 300px}.y3-hd{grid-column:1/3}.y3-hd .g{flex:1 1 0}.y3-pn{border-top:0;border-left:1px solid #3c4b50;overflow:auto}.y3-bt button{flex:1 1 44%}}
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
.night .y3-lb span em{font:8px/1 system-ui;letter-spacing:.08em;color:#ffd695;vertical-align:1px}
.night .y3-pn{border-top:1px solid var(--silk);box-shadow:0 -2px 13px #0007;padding:9px 12px calc(10px + env(safe-area-inset-bottom))}
.night .y3-say{font-size:14px;line-height:1.46;min-height:2.85em;color:#f2e2c4;margin:0 2px 8px}
.night .y3-say .w{color:#ff9974}
.night .y3-bt button,.night .y3-lv button{min-height:44px;position:relative;border-radius:4px;border:1px solid #8d774e;background:linear-gradient(172deg,#253946,#0e1d29);box-shadow:inset 0 0 0 2px #091a262b,0 2px 4px #0004;color:#ffe8bc;font-size:14px}
.night .y3-bt button[data-a^=k]{flex:1 1 41%;min-height:56px;background:linear-gradient(115deg,#253f50,#132531);font:700 17px/1.2 var(--song);letter-spacing:.09em;border-color:#c7a269;color:#ffdea2}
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
  nm:{zy:T("周瑜","Zhou Yu"),ls:T("魯肅","Lu Su"),hg:T("黃蓋","Huang Gai"),nb:T("北船","North boat"),sb:T("南船","South boat"),o1:T("樓船","Tower ship"),o2:T("走舸","Skiff"),g1:T("哨船","Guard ship"),k1:T("快船","Raider"),k2:T("快船","Raider"),e1:T("箭樓","Arrow tower"),e2:T("投石","Catapult")},
  sk:{link:[T("連舟","Link ships"),T("同一直線的船一起動","Move all ships in line")],fold:[T("摺岸","Fold the bank"),T("把水道摺成高岸","Turn channel into bank")],shot:[T("火箭","Fire arrow"),T("隔一個炮架射","Shoot over one mount")],wind:[T("合技・東風","Combo: East wind"),T("火再燒一輪","Fire spreads again")]},
  lv:YS_LV.map(l=>en?l[1]:l[0])}}
const Y3T={chibi:tx=>{const T=tx.T;return{name:T("赤壁・三令同舟","Red Cliffs: three orders, one fleet"),goal:T("燒掉曹軍旗艦（掛黑旗那艘）。北船、南船同時挨打，先救哪邊，後面的打法就不一樣。","Burn Cao's flagship (black banner). Both boats are under fire: which one you save first decides how you can win."),
    how:[T("點周瑜或魯肅，亮起的點就是走得到的地方：周瑜走直線（車），魯肅走日字（馬，會蹩腳）。","Tap Zhou Yu or Lu Su. Lit points are reachable: Zhou Yu moves straight like a chariot, Lu Su like a horse (it can be blocked)."),T("紅線是敵軍下一手。箭樓打第一個，投石要隔一個炮架，快船會被蹩腳。移開、擋住、抽掉炮架都行。","Red lines show the enemy's next shots. Arrows hit the first ship; the catapult needs one mount in between; the raider moves like a horse and can be blocked."),T("連舟：點「連舟」後，按住發亮的船往江面拖，或直接點藍圈落點；放開先看結果，按「放招」才開船。","Link ships: tap Link ships, then drag a glowing ship across the river or tap a blue ring. You see the result first; ships sail only after Confirm."),T("每回合兩手，用完按「結束回合」。招式會先給你看結果，按「放招」才算。","You get two actions a turn, then press End turn. A skill shows its result first; it only counts after you confirm.")],
    a:[T("先救北船","Save the north boat first"),T("黃蓋上陣：火箭像炮，隔一個炮架直接點燃連環船。","Huang Gai joins: his fire arrow shoots over one mount to light the chained fleet.")],b:[T("先救南船","Save the south boat first"),T("得到火油船：把它送進航道，撞上連環船，火順東風燒過去。","You gain the oil boat: sail it into the chained fleet and the wind carries the fire.")],
    saved:{nb:T("北船靠岸，黃蓋脫險。","The north boat is ashore. Huang Gai is safe."),sb:T("南船靠岸，火油保住了。","The south boat is ashore. The oil is safe.")},
    win:{shot:T("黃蓋的火箭越過炮架，落在連環船上。","Huang Gai's arrow clears the mount and lands in the chained fleet."),ram:T("火油船撞進船陣，東風把火送到旗艦。","The oil boat rams the line, and the east wind carries the fire to the flagship.")},
    lose:{hero:T("主將落水。","A commander went into the river."),boats:T("北船、南船都沉了，火攻沒有人接應。","Both boats are lost; nobody is left to bring the fire."),time:T("天亮了，東風停了。","Dawn breaks and the east wind dies.")},
    side:o=>o.first==="sb"?1:0,sg:[T("救援","Rescue"),T("調陣","Set up"),T("決勝","Decide")],lvn:y3Lv(T),hint:S=>y3Hint(S,T),
    tally:(o,S)=>{const z={saved:"靠岸脫險",river:"還在江上",lost:"沉了",used:o.sbSaved?"救回後撞進敵陣":"直接撞進敵陣"},e={saved:"safe ashore",river:"still on the river",lost:"sunk",used:o.sbSaved?"saved, then rammed the enemy line":"rammed the enemy line"};return T(`北船${z[o.nb]}，南船${z[o.sb]}，用了 ${S.turn} 回合。`,`North boat: ${e[o.nb]}. South boat: ${e[o.sb]}. ${S.turn} turns.`)},
    next:o=>[o.hg?T("黃蓋平安：定軍山可以請他遠射一次。","Huang Gai is safe: he can fire one long shot at Mount Dingjun."):"",o.sb==="used"?T("火油在江上用完了，但你學會「識風」：定軍山看得到敵軍再下一手。","The oil was spent on the river, but you learned to read the wind: at Mount Dingjun you see one enemy move further ahead."):""].filter(Boolean).join(" ")||T("沒有帶走援軍，定軍山照基本打法也有解。","No reinforcements gained. Mount Dingjun can still be won with the basic tools."),
    carry:c=>c.side===1?T("趙雲先帶出阿斗，援軍快一步，魯肅多一次摺岸。","Zhao Yun brought A Dou out first: Lu Su gains one extra fold."):T("張飛先護住百姓過河，船夫來幫忙，北船離岸近一格。","Zhang Fei saved the villagers first: boatmen bring the north boat one step closer."),
    fact:T("史實：周瑜用黃蓋之計火攻，燒了曹軍連在一起的船（《三國志．周瑜傳》）。北船、南船、摺岸是遊戲演繹。","History: Zhou Yu used Huang Gai's plan and burned Cao Cao's linked ships (Records of the Three Kingdoms). The two boats and folding the bank are invented for this game.")}}};

/* 五級各教一件事；三段（救援→調陣→決勝）各給一句提示。聽書級每一步都說，其他級換段時才說 */
const y3Lv=T=>[T("一步一步帶你走，只有箭樓。","Step by step. Only the arrow tower fires."),T("兩艘船同時挨打，先救一邊。","Both boats are under fire. Pick one to save first."),T("敵軍快船走馬步：擋住馬腳它就撲空，你下回合多一手。","The raider moves like a horse. Block its leg: it misses and you gain an extra action."),T("江心有潮，每回合把那一列的船帶走一格，炮架要先算。","A tide shifts one row of ships each turn. Plan your mount ahead."),T("旗艦蒙著濕牛皮，要靠東風合技才燒得起來；東風只在第 3、6、9 回合起。","Wet hides cover the flagship: only the East wind combo burns it, and the wind rises only on turns 3, 6 and 9.")];
const y3Hint=(S,T)=>{const g=YW.stage(S),nb=S.B.find(b=>b.id==="nb"),sb=S.B.find(b=>b.id==="sb"),h=S.U.find(u=>u.id==="hg"&&u.hp>0),fire=S.B.some(b=>b.fire&&b.s==="b");
  if(g===0)return T("救援：用連舟把船划到北船或南船旁邊，就能接上。","Rescue: sail a ship next to the north or south boat to pick it up.");
  if(fire)return S.wet?T("決勝：讓周瑜和魯肅站在同一直線、中間沒有人，等東風起（第 3、6、9 回合）就放。火要先燒到旗艦東邊那艘。","Decide: put Zhou Yu and Lu Su on one clear line and call the East wind on turn 3, 6 or 9. The ship east of the flagship must be burning first."):T("決勝：火會順著東風往西燒，撐住就能燒到旗艦；放東風更快。","Decide: the fire spreads west by itself. Hold on, or call the East wind to speed it up.");
  if(g===2)return T("決勝：黃蓋隔著一個炮架，可以放火箭了。","Decide: Huang Gai has his mount. Fire the arrow.");
  if(h&&!h.wait&&!S.fired)return S.saved.nb?T("調陣：黃蓋跟連環船同一直行，中間剛好留一艘船或一個人。中洲擋住就請魯肅摺下去。","Set up: put Huang Gai in line with the chained ships, with exactly one piece between. Lower the middle bar if it blocks him."):T("調陣：先把北船帶回南岸，黃蓋才安全。也可以直接找炮架。","Set up: bring the north boat back to the south bank, or look for a mount right away.");
  if(sb&&!sb.wait)return T("調陣：把南船帶到往右第 7 行，那裡北邊就是連環船；排成直列再往北推。","Set up: move the south boat to the 7th column. The chained ships are straight north; line up and push.");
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
 function roof(b,x,y,z,w,d,h){
   for(let side of [-1,1])for(let i=0;i<8;i++){
    const P=(idx,t)=>[x+w*(idx/8-.5)*(1+.2*t),y+h*(1-t)**1.7+.065*Math.pow(Math.abs(idx/4-1),4)*t,z+side*d*t*.5];
    for(let t=0;t<3;t++){const a=P(i,t/3),c=P(i+1,t/3),q=P(i+1,(t+1)/3),r=P(i,(t+1)/3);b.quad(a,c,q,r,i%2?0x354254:0x28354a);if(t===2)b.beam(q,r,.017,gold,.017,4)}
   }
   b.box(x,y+h,z,w+.06,.04,.05,gold);
 }
 // A sail curves between battens. The seams and sun disk are vertex colors on the same cloth.
 function sail(b,x,y,z,w,h,red){
   const pt=(i,j)=>{const u=i/14,v=j/12;return [x+w*((u-.5)*(1-v*.3)+v*.055),y+h*v+.055*(u-.5),z+.125*Math.sin(u*PI)+.025*Math.sin(v*6*PI)-v*.16]};
   for(let i=0;i<14;i++)for(let j=0;j<12;j++){
    const seal=Math.hypot((i-6.5)*.8,j-6);
    const col=i===0||i===13||j===11||j===0?gold:seal<2.25&&seal>1?trim:red?(j%2?0xd7381d:0xa0251c):(j%2?0x436084:0x253d5e);
    b.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),col);
   }
   for(let j=0;j<=12;j+=3)for(let i=0;i<14;i+=7)b.beam(pt(i,j),pt(i+7,j),.012,0x513227,.011,4);
 }
 const wakeTex=cvTex(256,256,(g,w,h)=>{g.translate(128,128);g.scale(.7,1);
  const d=g.createRadialGradient(0,0,30,0,0,112);d.addColorStop(0,'#020a11ee');d.addColorStop(.68,'#030f16bc');d.addColorStop(1,'#0d1b2100');g.fillStyle=d;g.fillRect(-160,-140,320,280);
  for(let i=0;i<120;i++){let a=rnd()*6.28;g.beginPath();g.arc(0,0,70+rnd()*rnd()*40,a,a+rnd()*.42);g.lineWidth=.4+rnd()*2.6;g.strokeStyle='rgba(160,220,231,'+(.08+rnd()*.5)+')';g.stroke()}});
 const wakeMat=keep(new TH.MeshBasicMaterial({map:wakeTex,transparent:true,depthWrite:false,toneMapped:false,opacity:.9})),pl=keep(new TH.PlaneGeometry(1,1));
 function hull(s){
   const g=group(),b=geom(),blue=s.s==='b',big=s.t==='flag',barrel=s.t==='south',home=s.id==='o1',guard=s.t==='guard',shallow=s.t==='skiff';
   const dir=blue?1:-1;
   const rim=blue?0x293b51:0x922719;
   const points=[[-.51,.22,.24],[-.37,.33,.18],[-.13,.36,.16],[.18,.34,.16],[.41,.225,.22],[.64,.012,.37]];
   const P=(i,side,v)=>{let [z,x,h]=points[i];return[side*x*(.68+v*.32),-.15+v*(.15+h),dir*z]};
   for(let i=0;i<5;i++){
    for(const side of [-1,1]){
     for(const [lo,hi,k] of [[0,.45,0x241a1d],[.45,.72,timber],[.72,.79,trim],[.79,.95,rim],[.95,1,gold]])b.quad(P(i,side,lo),P(i+1,side,lo),P(i+1,side,hi),P(i,side,hi),k);
     const a=P(i,side,1),c=P(i+1,side,1);a[1]+=.07;c[1]+=.07;
     b.beam(a,c,.018,gold,.018,4);b.beam(a,P(i,side,1),.018,timber,.018,4);
    }
    b.quad(P(i,1,1),P(i+1,1,1),P(i+1,-1,1),P(i,-1,1),i%2?0x946445:0x87553c);
   }
   for(const side of [-1,1]){
    for(let i=0;i<4;i++){const z=dir*(-.28+.143*i);b.beam([side*.28,.2,z],[side*.5,-.08,z-dir*.23],.012,0xa97546,.023,4)}
    b.box(side*.31,.235,0,.048,.105,.59,rim);
   }
   b.beam([0,.18,dir*.33],[0,.45,dir*.62],.085,gold,.024);
   if(barrel){
     for(let i=0;i<6;i++){const x=i%2?.112:-.112,z=((i>>1)-1)*.21;
       b.beam([x,.18,z],[x,.4,z],.096,0x93351a,.09,9);b.beam([x,.34,z],[x,.365,z],.097,trim,.097,9)}
     pole(b,.23,.18,.33,.74);banner(b,.23,.9,.33,.39,.24,0xff681d,-1);light(g,-.2,.43,-.31,.87);
   }else if(blue&&!shallow){
     if(big){
       b.box(0,.38,-.17,.52,.42,.47,0x67271f);b.box(0,.5,-.17,.59,.105,.52,gold);
       for(let i=-2;i<3;i++)b.box(i*.105,.47,.104,.05,.12,.02,0x321f19);
       roof(b,0,.59,-.17,.76,.66,.22);
       pole(b,0,.64,-.23,.87);banner(b,0,1.52,-.23,.63,.39,0x070e19,1);
       for(const i of [-1,1]){pole(b,i*.3,.25,.13,.63);banner(b,i*.3,.92,.13,.22,.4,0x121b2d,i);light(g,i*.27,.44,.13,.66)}
     }else{
       pole(b,0,.15,-.2,.91);
       sail(b,0,.31,-.09,guard?.49:.68,guard?.52:.66,false);
       banner(b,0,1.1,-.2,.31,.145,ink,1);
       for(const i of [-1,1])b.beam([0,1.05,-.2],[i*.29,.21,.26],.009,trim,.009,3);
     }
   }else{
     const height=home?1.53:.86;
     pole(b,-.29,.18,.25,height,0x6b341b);
     if(!home&&s.id!=='nb')sail(b,-.19,.33,.24,.43,.53,true);
     banner(b,-.29,height+.18,.25,home?.69:.38,home?.44:.22,0xcb1813,-1);
     if(home||s.id==='nb'){b.box(0,.22,0,.52,.06,.55,0x81301c);b.box(0,.255,0,.46,.025,.47,gold)}
     light(g,.26,.35,-.26,.56);
   }
   for(const side of [-1,1])for(let k=0;k<4;k++){
     const x=side*(.337-.003*k),z=dir*(-.28+k*.14);
     b.beam([x,.135,z],[x+.03*side,.135,z],.052,gold,.052,8);
     b.beam([x+.03*side,.135,z],[x+.04*side,.135,z],.034,rim,.034,8);
   }

   b.mesh(g);const wake=new TH.Mesh(pl,wakeMat);wake.position.y=-.103;wake.rotation.x=-PI/2;wake.scale.set(1.76,2.04,1);g.add(wake);
   g.scale.setScalar(big?1.11:shallow?.75:home?1.12:.98);
   return g;
 }
 function foe(u){
   const g=group(),b=geom();
   if(u.mv==='arrow'){
    for(const i of [-1,1])for(const j of [-1,1]){pole(b,i*.24,0,j*.24,1);b.beam([i*.24,.1,j*.24],[-i*.24,.62,j*.24],.024,timber)}
    b.box(0,.68,0,.73,.1,.67,timber);b.box(0,.84,0,.5,.27,.48,0x43251c);
    for(let i=-2;i<=2;i++)b.box(i*.105,.85,.248,.061,.125,.02,0xeb943d);
    roof(b,0,1,0,.84,.84,.24);pole(b,0,1.19,0,.33);banner(b,0,1.5,0,.41,.2,ink);light(g,0,.82,.28,.7);
   }else{
    b.box(0,.13,0,.74,.14,.7,timber);
    for(const i of [-1,1])for(const j of [-1,1])b.beam([i*.25,.2,j*.31],[i*.25,.8,0],.049,timber);
    b.beam([-.33,.8,0],[.33,.8,0],.06,gold);
    b.beam([0,.28,.37],[0,1.24,-.42],.07,0xa86b36);b.box(0,1.24,-.42,.28,.18,.24,ink);b.box(0,.35,.33,.27,.24,.29,0x755138);
   }
   b.mesh(g);return g;
 }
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
 return {water,uniforms,frame,hull,foe,blaze,tile,sync};
}

const Y3_SKY="chibi-moon.jpg",Y3_DECK="chibi-pier.jpg",Y3_ROCK="chibi-rock.jpg";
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
  const M={wood:keep(new TH.MeshStandardMaterial({map:wood,roughness:.85})),dark:mat(0x3a2a1e),foe:mat(0x2d333b),sailR:mat(0xb4442c,{side:TH.DoubleSide,roughness:.95}),sailB:mat(0x272b33,{side:TH.DoubleSide,roughness:.95}),flag:mat(0x101216,{side:TH.DoubleSide}),gold:mat(0xe0b050,{metalness:.55,roughness:.4}),sand:keep(new TH.MeshStandardMaterial({color:0xb3a48e,map:sandT,roughness:1})),rock:mat(0x5e5a50,{flatShading:true}),grass:mat(0x5c6b3b,{flatShading:true}),oil:mat(0x6a2f16)};
  const fire=keep(new TH.MeshBasicMaterial({color:0xffa53a,transparent:true,opacity:.9,depthWrite:false,blending:TH.AdditiveBlending})),fire2=keep(new TH.MeshBasicMaterial({color:0xff3b0a,transparent:true,opacity:.88,depthWrite:false})),smoke=keep(new TH.MeshBasicMaterial({color:0x2a2522,transparent:true,opacity:.42,depthWrite:false}));
  const G={box:keep(new TH.BoxGeometry(1,1,1)),cyl:keep(new TH.CylinderGeometry(1,1,1,20)),cone:keep(new TH.ConeGeometry(1,1,7)),disc:keep(new TH.CircleGeometry(1,28)),ring:keep(new TH.RingGeometry(S0.b==="chibi"?.89:.78,1,40)),sph:keep(new TH.SphereGeometry(1,12,8)),pl:keep(new TH.PlaneGeometry(1,1))};
  const ms=(g,m,s,p,rt,sh)=>{const o=new TH.Mesh(g,m);o.scale.set(...s);o.position.set(...p);if(rt)o.rotation.set(...rt);if(sh!==0){o.castShadow=true;o.receiveShadow=true}return o};
  /* 江水：兩層波紋＋火光倒影（uFire＝火勢 0～1） */
  const night=S0.b==="chibi"?y3Night({TH,sc,cam,keep,host,cvTex,sun,wx,wz,RM,url:Y3_SKY,deckUrl:Y3_DECK,rockUrl:Y3_ROCK,invalidate:()=>{dirty=true}}):null;
  const wu=night?night.uniforms:{t:{value:0},f:{value:0}};const wm=keep(new TH.ShaderMaterial({uniforms:wu,vertexShader:"varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"varying vec3 p;uniform float t,f;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}void main(){vec2 q=p.xz;float a=n(q*vec2(1.6,3.4)+vec2(t*.35,t*.12)),b=n(q*vec2(3.7,8.)-vec2(t*.5,-t*.2));float w=a*.6+b*.4;vec3 c=mix(vec3(.035,.105,.15),vec3(.10,.24,.30),w);float g=smoothstep(.66,.86,w);c+=g*vec3(.34,.36,.33)*.55;float r=clamp((-p.z-.5)/6.,0.,1.);c+=vec3(1.,.36,.10)*r*r*(.10+f*.85)*(.35+g*1.7);float e=smoothstep(7.,16.,length(p.xz));gl_FragColor=vec4(mix(c,vec3(.10,.16,.21),e),1.);\n#include <encodings_fragment>\n}"}));
  const isWater=S0.T.includes("~");const base=ms(G.pl,night?night.water:isWater?wm:M.sand,[44,44,1],[0,isWater?-.12:-.03,0],[-Math.PI/2,0,0],0);base.receiveShadow=!isWater;sc.add(base);
  /* 地形：每格一塊，高度照種類；摺岸時重建那幾格（升起／沉下） */
  const HT={".":.06,"=":.3,"^":.52,"f":.06,"b":.1,"#":1.15,"~":-.6},gy=(S,x,y)=>{const b=YW.shp(S,x,y);return b?.2:(HT[YW.ter(S,x,y)]||0)};
  const tg=new TH.Group();sc.add(tg);const TL=new Map();
  const tile=(x,y,t)=>{if(night)return night.tile(x,y,t);const g=new TH.Group();g.position.set(wx(x),0,wz(y));const h=HT[t];if(t==="~")return g;
    if(t==="b"){g.add(ms(G.box,M.wood,[.98,.1,1.02],[0,h-.05,0]))}
    else if(t==="#"){for(let i=0;i<3;i++)g.add(ms(G.cone,M.rock,[.42+rnd()*.25,1+rnd()*.8,.42+rnd()*.25],[(rnd()-.5)*.6,.4+rnd()*.2,(rnd()-.5)*.6],[0,rnd()*3,0]))}
    else if(t==="="){g.add(ms(G.box,M.sand,[1.02,.62,.82],[0,h-.31,0]));for(let i=0;i<4;i++)g.add(ms(G.cone,M.rock,[.13,.2,.13],[(rnd()-.5)*.9,h,.34*(i%2?1:-1)],[0,rnd()*3,0]))}
    else{g.add(ms(G.box,t==="^"?M.grass:M.sand,[1.002,h+.6,1.002],[0,(h-.6)/2,0]));if(t==="f")for(let i=0;i<4;i++)g.add(ms(G.cone,M.grass,[.2,.62,.2],[(rnd()-.5)*.7,h+.3,(rnd()-.5)*.7]))}
    return g};
  const setTile=(S,x,y)=>{const k=y*W+x,o=TL.get(k);if(o)tg.remove(o);const g=tile(x,y,S.T[k]);TL.set(k,g);tg.add(g);return g};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)setTile(S0,x,y);
  /* 棋盤線（畫在水面、地面上一點點） */
  {const P=[];const ln=(a,b,c,d)=>P.push(wx(a),.0,wz(b),wx(c),.0,wz(d));for(let y=0;y<H;y++)ln(0,y,W-1,y);for(let x=0;x<W;x++)ln(x,0,x,H-1);const g=keep(new TH.BufferGeometry());g.setAttribute("position",new TH.Float32BufferAttribute(P,3));const m=keep(new TH.LineBasicMaterial({color:0xe7cf98,transparent:true,opacity:.34}));const l=new TH.LineSegments(g,m);l.position.y=-.02;sc.add(l);const l2=new TH.LineSegments(g,m);l2.position.y=.075;l2.visible=!isWater;if(night){l.position.y=.091;m.opacity=.33;m.color.setHex(0xffe4ac)}sc.add(l2)}
  /* 北岸遠景：山影、營帳、火把 */
  if(!night){const z0=wz(0),ridge=cvTex(1024,256,(g,w,h)=>{const L=[["#5a7183",70,60],["#41586a",110,46],["#2b3e4d",158,34]];for(const[c,y0,a]of L){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,y0+Math.sin(x*.011+y0)*a*.6+Math.sin(x*.029+y0*2)*a*.3+(rnd()-.5)*7);g.lineTo(w,h);g.fill()}}),fm=keep(new TH.MeshBasicMaterial({map:ridge,transparent:true,fog:false,toneMapped:false}));
    const b=ms(G.pl,fm,[34,6,1],[0,1.7,z0-6.4],[-.5,0,0],0);sc.add(b);
    for(let i=0;i<7;i++)sc.add(ms(G.cone,M.foe,[.42,.6,.42],[-5.4+i*1.8,.3,z0-1.35-(i%2)*.5],[0,.4,0]));const sh=ms(G.box,M.sand,[W+12,.7,3.2],[0,-.29,z0-2.1]);sc.add(sh);const s2=ms(G.box,M.sand,[W+12,.66,6],[0,-.27,wz(H-1)+3.5]);sc.add(s2)}
  /* 船 */
  const hullG=(()=>{const s=new TH.Shape();s.moveTo(-.26,-.4);s.quadraticCurveTo(-.3,.15,0,.52);s.quadraticCurveTo(.3,.15,.26,-.4);s.closePath();const g=new TH.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1,curveSegments:8});g.rotateX(Math.PI/2);g.translate(0,.18,0);return keep(g)})();
  const ship=b=>{if(night)return night.blaze(night.hull(b));const g=new TH.Group(),foe=b.s==="b",f=b.t==="flag";const sc1=f?1.12:b.t==="own"&&b.id==="o1"?1.08:.95;const hull=ms(hullG,foe?M.foe:M.dark,[sc1*1.35,1,sc1],[0,0,0],[0,foe?0:Math.PI,0]);g.add(hull);g.add(ms(G.box,M.wood,[.56*sc1*1.2,.03,.62*sc1],[0,.2,0]));
    if(b.id!=="o1"||foe){const back=foe?-.24:.3;g.add(ms(G.cyl,M.dark,[.022,f?1.35:.86,.022],[foe?0:-.3,f?.75:.55,back]));if(b.t!=="own"){const sl=ms(G.pl,foe?M.sailB:M.sailR,[f?.7:.46,f?.62:.44,1],[foe?0:-.3,f?.98:.72,back+.02],[0,foe?0:.35,0]);g.add(sl)}}
    if(f){g.add(ms(G.box,M.foe,[.5,.34,.4],[0,.36,-.1]));g.add(ms(G.pl,M.flag,[.5,.26,1],[.28,1.36,-.24]))}
    if(b.t==="south")for(let i=0;i<4;i++)g.add(ms(G.cyl,M.oil,[.085,.2,.085],[-.12+(i%2)*.24,.3,-.1+(i>>1)*.24]));
    if(b.t==="skiff")g.scale.setScalar(.8);
    const fg=new TH.Group();for(let i=0;i<9;i++)fg.add(ms(G.cone,i%2?fire:fire2,[.2+rnd()*.16,1,.2],[(rnd()-.5)*.6,.6,(rnd()-.5)*.8],null,0));for(let i=0;i<3;i++){const k=ms(G.sph,smoke,[.24+i*.09,.24+i*.09,.24+i*.09],[.1+i*.16,1.5+i*.5,-.1],null,0);k.userData.sm=i+1;fg.add(k)};fg.visible=false;g.add(fg);g.userData={fire:fg};return g};
  /* 棋座（沒有 3D 模型的武將用；名字刻在座上） */
  const nameTex=(t,bg)=>cvTex(256,256,(g,w)=>{g.fillStyle=bg;if(night){const grad=g.createRadialGradient(112,95,4,128,128,126);grad.addColorStop(0,"#9f3121");grad.addColorStop(.8,"#5d100c");grad.addColorStop(1,"#120904");g.fillStyle=grad}g.beginPath();g.arc(128,128,126,0,7);g.fill();g.strokeStyle="#f0c777";g.lineWidth=9;g.beginPath();g.arc(128,128,112,0,7);g.stroke();g.fillStyle="#ffe9bd";g.textAlign="center";g.textBaseline="middle";const c=[...t];g.font=`700 ${c.length>2?70:92}px "Songti TC","Noto Serif TC",serif`;if(c.length===2)c.forEach((q,i)=>g.fillText(q,128,80+i*98));else g.fillText(t,128,130)});
  const token=(t,bg)=>{const g=new TH.Group(),m=keep(new TH.MeshStandardMaterial({map:nameTex(t,bg),color:night?0x757575:0xffffff,roughness:.6}));g.add(ms(G.cyl,M.wood,[.4,.16,.4],[0,.08,0]));g.add(ms(G.disc,m,[.38,.38,1],[0,.165,0],[-Math.PI/2,0,0],0));return g};
  const TK={hg:["黃蓋","#7a2418"],zhf:["張飛","#7a2418"],zhy:["趙雲","#2b5168"],hz:["黃忠","#7a2418"],fz:["法正","#2b5168"],xhy:["夏侯淵","#22282f"]};
  const foeU=u=>{if(night&&(u.mv==="arrow"||u.mv==="stone"))return night.foe(u);const g=new TH.Group();if(u.mv==="arrow"){g.add(ms(G.box,M.wood,[.5,.9,.5],[0,.5,0]),ms(G.box,M.foe,[.66,.1,.66],[0,.98,0]),ms(G.cone,M.foe,[.5,.34,.5],[0,1.2,0],[0,.785,0]))}else if(u.mv==="stone"){g.add(ms(G.box,M.wood,[.6,.16,.7],[0,.22,0]),ms(G.box,M.dark,[.08,.6,.08],[-.2,.5,0]),ms(G.box,M.dark,[.08,.6,.08],[.2,.5,0]),ms(G.box,M.wood,[.08,.08,1.1],[0,.75,.05],[.55,0,0]),ms(G.sph,M.rock,[.15,.15,.15],[0,1.05,-.42]))}else{const k=TK[u.id]||[tx.nm[u.id]||"卒","#22282f"];g.add(token(k[0],k[1]))}return g};
  const O=new Map(),P={};   /* id → {g,kind} ；P＝GLB 角色 */
  const put=(id,g)=>{sc.add(g);O.set(id,g);return g};
  const LB=new Map(),lbl=(id,html,cls)=>{let e=LB.get(id);if(!e){e=document.createElement("span");lbHost.append(e);LB.set(id,e)}if(e._h!==html){e.dataset.unit=id;e.innerHTML=night?html.replace(/●+/g,w=>"<em>"+("◆".repeat(w.length))+"</em>"):html;e._h=html}if(e._c!==cls){e.className=cls||"";e._c=cls}return e};
  /* 盤面對到狀態（每次操作後都呼叫；動畫只是中間過程） */
  let cur=S0;
  const place=(id,x,y,S)=>{const g=O.get(id);if(g)g.position.set(wx(x),gy(S,x,y),wz(y))};
  const sync=S=>{cur=S;if(night)night.sync(S);const live=new Set();for(const b of S.B){live.add(b.id);let g=O.get(b.id);if(!g)g=put(b.id,ship(b));g.visible=true;g.position.set(wx(b.x),0,wz(b.y));g.rotation.z=0;g.userData.fire.visible=!!b.fire}
    for(const u of S.U){if(u.hp<1)continue;live.add(u.id);let g=O.get(u.id);if(!g){g=u.s==="r"&&!P[u.id]?token(...(TK[u.id]||[tx.nm[u.id]||"?","#7a2418"])):P[u.id]?P[u.id].holder:foeU(u);put(u.id,g)}g.visible=true;place(u.id,u.x,u.y,S)}
    for(const[k,g]of O)if(!live.has(k))g.visible=false;
    for(let k=0;k<S.T.length;k++){const g=TL.get(k);if(g.userData.t!==S.T[k]){const n=setTile(S,k%W,k/W|0);n.userData.t=S.T[k]}}
    wu.f.value=Math.min(1,S.B.filter(b=>b.fire).length/3);dirty=true};
  /* 亮點、威脅線、預覽殘影 */
  const hi=new TH.Group(),thr=new TH.Group(),gh=new TH.Group();const tdg=new TH.Group();sc.add(hi,thr,gh,tdg);
  const mk=(c,o)=>keep(new TH.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,depthTest:false,fog:false,toneMapped:false})),HM={mv:mk(0xffd77a,.85),sel:mk(0xfff2c8,.95),tg:mk(0x7fe0ff,.85),bad:mk(0xff4a2c,.9),off:mk(0x8a98a4,.55),td:mk(0x9fe6ff,.8),gh:keep(new TH.MeshStandardMaterial({color:0x7fe0ff,transparent:true,opacity:.42,depthWrite:false}))};
  const clr=g=>{while(g.children.length)g.remove(g.children[0])};
  const mark=(x,y,k,s,ring)=>{const m=ms(ring?G.ring:G.disc,HM[k],[s,s,1],[wx(x),gy(cur,x,y)+.06,wz(y)],[-Math.PI/2,0,0],0);m.renderOrder=5;hi.add(m);return m};
  const setHi=L=>{clr(hi);for(const h of L)mark(h.x,h.y,h.k,h.s||(h.ring?.46:.17),h.ring);dirty=true};
  const seg=(a,b,m,w)=>{let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(night&&L>.68){a=[a[0]+.14*dx/L,a[1]+.14*dz/L];b=[b[0]-.32*dx/L,b[1]-.32*dz/L];L-=.46;w*=.7}if(L<.01)return;const o=ms(G.box,m,[w,.02,L],[(a[0]+b[0])/2,.36,(a[1]+b[1])/2],[0,Math.atan2(dx,dz),0],0);o.renderOrder=4;thr.add(o)};
  const setThr=L=>{clr(thr);for(const t of L){const m=t.hit?HM.bad:HM.off,a=[wx(t.from[0]),wz(t.from[1])],b=[wx(t.to[0]),wz(t.to[1])];if(t.leg){const c=[wx(t.leg[0]),wz(t.leg[1])];seg(a,c,m,.07);seg(c,b,m,.07)}else seg(a,b,m,.08);const q=ms(G.ring,m,[.44,.44,1],[b[0],.37,b[1]],[-Math.PI/2,0,0],0);q.renderOrder=5;thr.add(q);if(t.mount){const z=ms(G.ring,m,[.3,.3,1],[wx(t.mount[0]),.4,wz(t.mount[1])],[-Math.PI/2,0,0],0);z.renderOrder=5;thr.add(z)}}dirty=true};
  const setTide=t=>{clr(tdg);if(t)for(let x=0;x<W;x++)if(cur.T[t.y*W+x]==="~"){const m=ms(G.cone,HM.td,[.1,.34,.1],[wx(x)+.5,.03,wz(t.y)+.32],[0,0,t.d===3?Math.PI/2:-Math.PI/2],0);tdg.add(m)}dirty=true};
  const setGh=(S,Z)=>{clr(gh);if(Z){for(const b of Z.B){const a=S.B.find(q=>q.id===b.id);if(a&&(a.x!==b.x||a.y!==b.y))gh.add(ms(hullG,HM.gh,[1.3,1.05,1],[wx(b.x),.02,wz(b.y)],[0,b.s==="r"?Math.PI:0,0],0))}
      for(let k=0;k<Z.T.length;k++)if(Z.T[k]!==S.T[k])gh.add(ms(G.box,HM.gh,[1,Z.T[k]==="~"?.05:.62,.9],[wx(k%W),Z.T[k]==="~"?.33:0,wz(k/W|0)],null,0));
      for(const b of Z.B)if(b.fire){const a=S.B.find(q=>q.id===b.id);if(a&&!a.fire)gh.add(ms(G.ring,HM.bad,[.6,.6,1],[wx(b.x),.45,wz(b.y)],[-Math.PI/2,0,0],0))}}dirty=true};
  /* 事件動畫：一段一段播；skip 之後直接 sync */
  let tw=[],dirty=true,tk=0;const tween=(ms2,f)=>new Promise(ok=>{if(RM||!opt.fx()||skipAll){f(1);ok();return}tw.push({t:0,d:ms2/1000,f,ok})});let skipAll=false;
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,shake={v:0};
  const chibiCue=y3ChibiFX({TH,sc,O,P,wx,wz,tween,keep,off:()=>dead||RM||!opt.fx()||skipAll});   /* 招式演出：Astra YS-FX-1222 */
  const play=async(ev,Z)=>{const S=cur;skipAll=false;const sail=(e,d)=>{const L=[O.get(e.id),e.u&&O.get(e.u)].filter(Boolean),a=[wx(e.from[0]),wz(e.from[1])],b=[wx(e.to[0]),wz(e.to[1])];return tween(d,t=>{const q=ease(t);for(const g of L){g.position.x=a[0]+(b[0]-a[0])*q;g.position.z=a[1]+(b[1]-a[1])*q}if(L[0])L[0].rotation.z=Math.sin(t*Math.PI*2)*.05})};
    for(let i=0;i<ev.length;i++){const e=ev[i];if(dead)return;const fxRun=chibiCue(e,ev,i,S);if(fxRun){await fxRun;continue}if(e.t==="sail"){const grp=[e];while(ev[i+1]&&ev[i+1].t==="sail"&&ev[i+1].k===e.k)grp.push(ev[++i]);await Promise.all(grp.map(z=>sail(z,300)));continue}
      if(e.t==="move"){const g=O.get(e.id);if(!g)continue;const a=g.position.clone(),b=[wx(e.to[0]),gy(Z,e.to[0],e.to[1]),wz(e.to[1])];await tween(420,t=>{const q=ease(t);g.position.set(a.x+(b[0]-a.x)*q,a.y+(b[1]-a.y)*q+Math.sin(t*Math.PI)*.35,a.z+(b[2]-a.z)*q)})}
      else if(e.t==="skill"){const p=P[e.id];if(p&&opt.fx()&&!skipAll)p.play("command");const g=O.get(e.id);if(g){const m=ms(G.ring,HM.sel,[.5,.5,1],[g.position.x,g.position.y+.08,g.position.z],[-Math.PI/2,0,0],0);hi.add(m);const n=ev[i+1]&&ev[i+1].t==="skill";const q=tween(p?620:320,t=>{m.scale.setScalar(.4+t*1.1);m.material.opacity=.95*(1-t*.5)}).then(()=>{hi.remove(m);HM.sel.opacity=.95});if(!n)await q}}
      else if(e.t==="fold"){const T0=e.c.map(([x,y])=>{const k=y*W+x;if(e.on){const g=setTile(Z,x,y);g.userData.t=Z.T[k];return g}return TL.get(k)});if(opt.fx()&&!skipAll)shake.v=.05;await tween(620,t=>{const q=ease(t);T0.forEach((g,j)=>{g.position.y=(e.on?1-q:q)*-.75;g.rotation.x=(e.on?1-q:q)*(j%2?.5:-.5)})})}
      else if(e.t==="arrow"||e.t==="shoot"&&e.to){const st=e.w==="stone",m=ms(st?G.sph:G.box,e.t==="arrow"?fire:st?M.rock:M.gold,st?[.14,.14,.14]:[.05,.05,.5],[0,0,0],null,0);sc.add(m);const a=[wx(e.from[0]),wz(e.from[1])],b=[wx(e.to[0]),wz(e.to[1])],h=e.w==="arrow"?.8:2;m.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);await tween(560,t=>m.position.set(a[0]+(b[0]-a[0])*t,.9*(1-t)+.25+Math.sin(t*Math.PI)*h,a[1]+(b[1]-a[1])*t));sc.remove(m)}
      else if(e.t==="ignite"){const g=O.get(e.id);if(g){g.userData.fire.visible=true;if(opt.fx()&&!skipAll)shake.v=.09;await tween(360,t=>g.userData.fire.scale.setScalar(.2+t*.8))}}
      else if(e.t==="hurt"||e.t==="ram"){if(opt.fx()&&!skipAll)shake.v=.12;const g=O.get(e.id);if(g)await tween(260,t=>{g.rotation.z=Math.sin(t*Math.PI*3)*.16*(1-t)})}
      else if(e.t==="sink"){const g=O.get(e.id);if(g)await tween(520,t=>{g.position.y=-t*.9;g.rotation.z=t*.6}),g.visible=false}
      else if(e.t==="strike"){const g=O.get(e.id);if(g){const a=[wx(e.from[0]),wz(e.from[1])],b=[wx(e.to[0]),wz(e.to[1])];await tween(420,t=>{const q=Math.sin(t*Math.PI)*.8;g.position.x=a[0]+(b[0]-a[0])*q;g.position.z=a[1]+(b[1]-a[1])*q})}}
      else if(e.t==="push"){const g=O.get(e.id);if(g){const a=g.position.clone(),b=[wx(e.to[0]),wz(e.to[1])];await tween(320,t=>{const q=ease(t);g.position.x=a.x+(b[0]-a.x)*q;g.position.z=a.z+(b[1]-a.z)*q})}}
      else if(e.t==="saved"||e.t==="join"){for(const k in P)P[k].play(e.t==="saved"?"salute":"select");if(opt.toast)opt.toast(e);await tween(420,()=>{})}
      else if(opt.toast)opt.toast(e)}
    skipAll=false;tw=[];sync(Z)};
  /* 鏡頭：把整個盤塞進畫面；拖曳左右轉一點、兩指／滾輪縮放 */
  const view={yaw:0,zoom:1,w:0,h:0};const fit=()=>{const w=host.clientWidth|0,h=host.clientHeight|0;if(w<2||h<2)return;if(w!==view.w||h!==view.h){view.w=w;view.h=h;r.setSize(w,h,false)}cam.aspect=w/h;const pitch=night?.91:cam.aspect<.75?.93:cam.aspect<1.2?.86:.78,tgt=new TH.Vector3(0,.15,night?-.55:cam.aspect<.75?-.1:.2);
    let lo=6,hi2=40;const pts=[];for(const x of[-.75,W-.25])for(const y of[-.55,H-.35])for(const q of[0,1.5])pts.push(new TH.Vector3(wx(x),q,wz(y)));
    for(let i=0;i<18;i++){const d=(lo+hi2)/2;cam.position.set(tgt.x+Math.sin(view.yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(view.yaw)*Math.cos(pitch)*d);cam.lookAt(tgt);cam.updateProjectionMatrix();if(night){cam.projectionMatrix.elements[9]+=.105;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}cam.updateMatrixWorld();const ok=pts.every(p=>{const q=p.clone().project(cam);return Math.abs(q.x)<.985&&(night?q.y<.71&&q.y>-.955:Math.abs(q.y)<.985)});if(ok)hi2=d;else lo=d}
    const d=hi2/view.zoom;sc.fog.near=d+3;sc.fog.far=d+22;cam.position.set(tgt.x+Math.sin(view.yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(view.yaw)*Math.cos(pitch)*d);cam.lookAt(tgt);cam.updateMatrixWorld();dirty=true};
  const rc=new TH.Raycaster(),pj=new TH.Vector3();
  /* 點到哪一格：先看有沒有點在亮著的目標附近（手指容錯），再看武將身體，最後才算地面 */
  const pick=(cx,cy,hot,any)=>{const b=r.domElement.getBoundingClientRect(),px=cx-b.left,py=cy-b.top,scr=(x,y,q)=>{pj.set(wx(x),q,wz(y)).project(cam);return[(pj.x+1)/2*b.width,(1-pj.y)/2*b.height]};
    let best=null,bd=1e9;for(const[x,y]of hot||[]){const s=scr(x,y,gy(cur,x,y)),d=Math.hypot(s[0]-px,s[1]-py);if(d<bd){bd=d;best=[x,y]}}
    const cell=Math.abs(scr(1,H-2,0)[0]-scr(0,H-2,0)[0]);if(best&&bd<cell*.42)return best;
    let ub=null,ud=1e9;if(!any)for(const u of cur.U)if(u.hp>0&&u.s==="r"){const a=scr(u.x,u.y,.1),c=scr(u.x,u.y,P[u.id]?1.85:.3),t=Math.max(0,Math.min(1,(a[1]-py)/Math.max(1,a[1]-c[1]))),d=Math.hypot(px-(a[0]+(c[0]-a[0])*t),py-(a[1]+(c[1]-a[1])*t));if(d<cell*.4&&d<ud){ud=d;ub=[u.x,u.y]}}
    if(ub)return ub;if(best&&bd<cell*.62)return best;
    let nb=null,nd=1e9;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=scr(x,y,gy(cur,x,y)),d=Math.hypot(s[0]-px,s[1]-py);if(d<nd){nd=d;nb=[x,y]}}return any||nd<cell*.75?nb:null};
  const el=r.domElement,PT=new Map();let mv0=0,pin=0,dn=null,drg=false;
  el.addEventListener("pointerdown",e=>{PT.set(e.pointerId,[e.clientX,e.clientY]);try{el.setPointerCapture(e.pointerId)}catch(_){}if(PT.size===1){dn=[e.clientX,e.clientY];mv0=0;drg=!!(opt.drag&&opt.drag(e.clientX,e.clientY,0))}else{if(drg&&opt.drag)opt.drag(0,0,3);drg=false;mv0=99;const a=[...PT.values()];pin=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/view.zoom}});
  el.addEventListener("pointermove",e=>{const o=PT.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0];PT.set(e.pointerId,[e.clientX,e.clientY]);if(PT.size===2){const a=[...PT.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);view.zoom=Math.max(1,Math.min(2.2,d/pin));fit()}else if(dn){mv0=Math.max(mv0,Math.hypot(e.clientX-dn[0],e.clientY-dn[1]));if(mv0>12&&drg){opt.drag(e.clientX,e.clientY,1);return}if(mv0>12){view.yaw=Math.max(-.55,Math.min(.55,view.yaw-dx*.004));fit()}}});
  const up=e=>{const had=PT.delete(e.pointerId);if(drg&&PT.size===0){drg=false;if(mv0>12||e.type==="pointercancel"){opt.drag(e.clientX,e.clientY,e.type==="pointercancel"?3:2);dn=null;return}}if(had&&e.type==="pointerup"&&mv0<=12&&PT.size===0&&opt.tap)opt.tap(e.clientX,e.clientY);if(PT.size===0)dn=null};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
  el.addEventListener("wheel",e=>{e.preventDefault();view.zoom=Math.max(1,Math.min(2.2,view.zoom*(e.deltaY<0?1.08:.93)));fit()},{passive:false});
  /* 標籤（DOM，字才清楚）：投影到畫面 */
  /* 名牌不准互相壓住（AGENTS.md 版面規則）：先算每塊要放哪，再由上往下讓開；武將名牌在腳下，後面還有武將時挪到旁邊，不遮他的頭 */
    const nightLabels=()=>{
    const used=[],bodies=[];
    for(const id of ['zy','ls']){
      const g=O.get(id);if(!P[id]||!g?.visible)continue;
      pj.copy(g.position).project(cam);
      const x=(pj.x+1)*view.w/2,y=(1-pj.y)*view.h/2;
      pj.copy(g.position);pj.y+=1.9;pj.project(cam);
      const top=(1-pj.y)*view.h/2;
      bodies.push({x,y:(top+y)/2,w:Math.max(12,(y-top)*.3),h:(y-top)/2+3});
    }
    const touch=(a,b)=>Math.abs(a.x-b.x)<a.w+b.w+2&&Math.abs(a.y-b.y)<a.h+b.h+2;
    for(const[id,e] of LB){
      const g=O.get(id);
      if(!g||!g.visible||e._off){e.style.display="none";continue}
      const lo=!!P[id];pj.copy(g.position);
      if(lo)pj.z+=.52;else pj.y+=(id==="e1"?1.52:id==="e2"?1.34:e._y||1.14);
      pj.project(cam);e.style.display="";
      const w=e.offsetWidth/2,h=e.offsetHeight/2,X=(pj.x+1)*view.w/2,Y=(1-pj.y)*view.h/2;
      const cap=(x,m,d)=>Math.max(m+2,Math.min(d-m-2,x));
      const options=lo?[[0,h],[w+22,-h-8],[-w-22,-h-8],[w+22,h],[-w-22,h],[0,h+23]]:[[0,-h],[0,-h-22],[w+12,-h],[-w-12,-h],[0,h+22]];
      let best,score=Infinity;
      for(const [i,[dx,dy]] of options.entries()){
        const a={x:cap(X+dx,w,view.w),y:cap(Y+dy,h,view.h),w,h};
        const cost=i+100*used.filter(b=>touch(a,b)).length+12*bodies.filter(b=>touch(a,b)).length;
        if(cost<score){score=cost;best=a;if(!score)break}
      }
      used.push(best);
      e.style.transform='translate('+(best.x-w).toFixed(1)+'px,'+(best.y-h).toFixed(1)+'px)';
    }
  };

  const labels=()=>{if(night)return nightLabels();const L=[];for(const[id,e]of LB){const g=O.get(id);if(!g||!g.visible||e._off){e.style.display="none";continue}const lo=!!P[id];pj.copy(g.position);let sd=0;if(lo){for(const k in P){const q=P[k].holder.position,z=q.z-g.position.z;if(k!==id&&P[k].holder.visible&&Math.abs(q.x-g.position.x)<.9&&z>.1&&z<2.2)sd=1}if(sd){pj.x+=.55;pj.y+=.55}else pj.z+=.5}else pj.y+=e._y||.95;pj.project(cam);e.style.display="";const w=e.offsetWidth||40,h=e.offsetHeight||20,x=(pj.x+1)/2*view.w+(sd?w/2:0),y=(1-pj.y)/2*view.h;L.push({e,lo,w,h,x:Math.max(w/2+2,Math.min(view.w-w/2-2,x)),y:Math.max(2,lo?y:y-h)})}
    for(let n=0;n<4;n++){let hit=0;for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const p=L[a],q=L[b],ox=(p.w+q.w)/2+3-Math.abs(p.x-q.x),oy=(p.h+q.h)/2+2-Math.abs(p.y+p.h/2-q.y-q.h/2);if(ox<=0||oy<=0)continue;hit=1;
      if(ox<=oy*1.6){const s=p.x<=q.x?1:-1;p.x-=s*ox/2;q.x+=s*ox/2;for(const z of[p,q]){const d=Math.max(z.w/2+2,Math.min(view.w-z.w/2-2,z.x))-z.x;if(d){p.x+=d;q.x+=d}}}else{const u=p.lo===q.lo?(p.y<=q.y?p:q):p.lo?q:p,l=u===p?q:p;if(l.lo&&!u.lo)l.y+=oy;else u.y=Math.max(2,u.y-oy)}}if(!hit)break}
    for(const z of L)z.e.style.transform=`translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px) translate(-50%,0)`};
  let raf=0,last=0,dead=false,frames=0;const FT=[];
  const loop=t=>{if(dead)return;if(!host.isConnected){end();return}raf=requestAnimationFrame(loop);if(document.hidden){last=0;return}const dt=last?Math.min(.1,(t-last)/1000):0;if(last){FT.push(t-last);if(FT.length>240)FT.shift()}last=t;
    const T0=tw;tw=[];for(const a of T0){a.t+=dt/a.d;const q=skipAll?1:Math.min(1,a.t);a.f(q);if(q<1)tw.push(a);else a.ok()}
    if(!RM){tk+=dt;wu.t.value=tk;for(const k in P)P[k].tick(dt);for(const g of O.values())if(g.userData.fire&&g.userData.fire.visible)g.userData.fire.children.forEach((c,i)=>{if(c.userData.halo)return;if(night){c.scale.y=1.16+.21*Math.sin(tk*8+i*2.3);c.position.y=.22+c.scale.y*.5;return}const k=c.userData.sm;if(k){const q=(tk*.35+k/3)%1;c.position.set(-.1-q*.5,1.2+q*1.3,-.1);c.scale.setScalar(.2+q*.34);return}c.scale.y=1.05+.3*Math.sin(tk*9+i*1.7)+.2*Math.sin(tk*17+i);c.position.y=.25+c.scale.y/2});dirty=true}
    if(host.clientWidth!==view.w||host.clientHeight!==view.h)fit();
    if(shake.v>.002&&!RM){const s=shake.v;sc.position.set((Math.random()-.5)*s,(Math.random()-.5)*s,0);shake.v*=.88;if(shake.v<=.002)sc.position.set(0,0,0)}
    if(night&&(dirty||tw.length))night.frame(view);if(dirty||tw.length){r.render(sc,cam);labels();frames++;dirty=false}};
  const end=()=>{if(dead)return;dead=true;cancelAnimationFrame(raf);skipAll=true;for(const a of tw)try{a.f(1);a.ok()}catch(e){}tw=[];for(const k in P)try{P[k].dispose()}catch(e){}for(const x of own)try{x.dispose()}catch(e){}try{r.renderLists.dispose();r.dispose();r.forceContextLoss()}catch(e){}r.domElement.remove()};
  /* GLB 武將：載好就換掉棋座；載不到就留著棋座，照樣能玩 */
  const hero=async(id,url)=>{const K=await ysC3Mods();const b=await fetch(url).then(q=>{if(!q.ok)throw new Error(url+" "+q.status);return q.arrayBuffer()});if(dead)return;const p=await ysC3Piece(TH,K,b);if(dead){p.dispose();return}p.root.scale.setScalar(.92);p.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});const h=new TH.Group();h.add(p.root);p.holder=h;P[id]=p;const old=O.get(id);if(old){sc.remove(old);O.delete(id)}put(id,h);const u=cur.U.find(z=>z.id===id);if(u&&u.hp>0)place(id,u.x,u.y,cur);else h.visible=false;dirty=true};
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
  function arrow(e,S){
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
        const u=clamp(t/.69),q=u*u;
        ship.position.copy(mix(a,b,.88*q)).addScaledVector(up,.08*Math.sin(Math.PI*u)-.58*ramp(t,.69,1));
        ship.rotation.y=Math.atan2(forward.x,forward.z);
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
      if(P[e.id])P[e.id].play('command');
      return Promise.resolve();
    }
    return null;
  };
}
