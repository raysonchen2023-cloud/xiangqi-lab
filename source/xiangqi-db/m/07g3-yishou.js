/* ---------- 一手千秋・三戰試玩（12/13，iMac Claude 2；Astra 交接 ASTRA-300.2，開發者 12/13 選單選「接，先做三場 2D 試玩」） ----------
   #/battle/yishou/<0|1|2>：長坂 sanguo_7-03「車轍成航線」→ 赤壁 sanguo_2-02「三令同舟」→ 定軍山 sanguo_8-01「箭落之前」。
   三場前後相連：長坂先到哪一驛，決定赤壁哪條船近；赤壁魯肅摺哪一岸，決定定軍山日月印的起點。直接選關有預設初局。
   規則照 Astra 原型（output/古戰場/三百戰役-Astra-20261213/製作/三戰.html）移植，判斷寫成純函式 ys*（測試直接跑）。
   試玩：不計分、不寫 battleSeal／修為／排位／雲端；紀錄只放 sessionStorage（關掉分頁就清空）。不放 3D（等 Astra 把模型壓到預算）。 */
const YS_DIRS=[["北","N"],["東北","NE"],["東","E"],["東南","SE"],["南","S"],["西南","SW"],["西","W"],["西北","NW"]];
const YS_LV=[["聽書","Story"],["入局","Novice"],["破陣","Adept"],["國手","Master"],["千秋","Legend"]];
const ysMod=x=>((x%8)+8)%8;
/* 長坂：5 欄 3 列，從左邊中間的車出發，每步向右一欄（可斜走一列）；走滿 4 步。過關＝回到中間橋頭、第 1 欄和第 3 欄一北一南（route[1]+route[3]===2 且 route[1]!==1） */
function ysBridgeCan(route,y){return route.length<5&&y>=0&&y<=2&&Math.abs(y-route[route.length-1])<=1}
function ysBridgeOk(route){return route.length===5&&route[4]===1&&route[1]+route[3]===2&&route[1]!==1}
function ysBridgeCross(route){return ysBridgeOk(route)?(route[1]===0?0:1):null}   /* 0＝先到北驛（赤壁北船近）、1＝先到南驛 */
/* 赤壁：北、南兩船離港 [1,2]（長坂先到南驛就 [2,1]）；三道令：0 周瑜連舟（兩船各進一格）、1 魯肅摺北、2 魯肅摺南（兩者擇一）、3 接應（第三令）。 */
function ysCoastDist(cross,orders){return(cross===1?[2,1]:[1,2]).map((n,i)=>Math.max(0,n-(orders.includes(0)?1:0)-(orders.includes(i+1)?1:0)))}
function ysCoastCan(orders,k){if(orders.length>=3)return false;if(k===3)return orders.length===2;if(orders.includes(k))return false;if((k===1||k===2)&&orders.some(n=>n===1||n===2))return false;return true}
function ysCoastOk(cross,orders){return orders.length===3&&ysCoastDist(cross,orders).every(x=>x===0)}
function ysCoastHarbor(cross,orders){return ysCoastOk(cross,orders)?(orders.includes(1)?0:1):null}
/* 定軍山：外圈 8 方位。level 0～4，harbor＝赤壁水痕（null 當 0）。日盤每次轉 ds 格，月盤 dm 格（0＝不動），國手、千秋轉日盤時月盤跟著 1 格。 */
function ysPeak(level,harbor){const[ds,dm,dx,dy]=[[1,0,1,0],[1,2,-1,1],[2,1,1,1],[1,3,-1,-1],[2,3,1,-1]][level],key=ysMod(2*level+2+4*(harbor||0)),couple=level>=3?1:0;
  return{ds,dm,couple,key,origS:ysMod(key-dx*ds),origM:ysMod(key-dy*dm-dx*couple)}}
function ysPeakAt(p,sun,moon){return{s:ysMod(p.origS+sun*p.ds),m:ysMod(p.origM+moon*p.dm+sun*p.couple)}}
function ysPeakOk(p,aim,sun,moon){if(aim<0||!sun||(p.dm>0&&!moon))return false;const{s,m}=ysPeakAt(p,sun,moon);return s===m&&m===aim}
/* 全部解（給測試、給「軍師提示」）：每個難度、每種水痕，列出 [aim,sun,moon] */
function ysPeakSolutions(level,harbor){const p=ysPeak(level,harbor),R=[];for(const sun of[-1,1])for(const moon of p.dm?[-1,1]:[0]){const{s,m}=ysPeakAt(p,sun,moon);if(s===m)R.push([m,sun,moon])}return R}

const YS={st:0,route:[1],cross:null,orders:[],harbor:null,level:1,aim:-1,sun:0,moon:0,fired:false,tip:false,log:[]};
function ysLoad(){try{const o=JSON.parse(sessionStorage.getItem("ysTrial")||"null");if(o&&typeof o==="object")Object.assign(YS,o)}catch(e){}}
function ysSave(){try{sessionStorage.setItem("ysTrial",JSON.stringify(YS))}catch(e){}}
function ysReset(){YS.tip=false;if(YS.st===0){YS.route=[1];YS.cross=null;YS.harbor=null;YS.orders=[]}else if(YS.st===1){YS.orders=[];YS.harbor=null}else{YS.aim=-1;YS.sun=0;YS.moon=0;YS.fired=false}}
const ysEn=()=>{try{return typeof i18nLang==="function"&&i18nLang()==="en"}catch(e){return false}};
function ysCss(){if(typeof document==="undefined"||document.getElementById("ysCss"))return;const s=document.createElement("style");s.id="ysCss";s.textContent=
  "body:has(.ys)>.xqbot{display:none!important}.ys{max-width:1040px;margin:0 auto}.ys-nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.ys-nav .btn{flex:1 1 auto;width:auto;white-space:nowrap}.ys-nav .btn.on{background:#9e4029;color:#fff;border-color:#9e4029}"+
  ".ys-main{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px;align-items:start}@media (max-width:699px){.ys-main{grid-template-columns:minmax(0,1fr)}}"+
  ".ys-bd{background:#203b3d;color:#faeccf;border-radius:13px;padding:16px 12px;box-shadow:inset 0 0 40px rgba(0,17,19,.7)}.ys-bd small{font-size:13px;color:#ecc38a}"+
  ".ys-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 8px}.ys-row>*{min-width:0}"+
  ".ys-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:14px 0}.ys-grid button{aspect-ratio:1;min-height:40px;width:100%;padding:0;border-radius:50%;border:1px solid rgba(218,169,91,.5);background:#13373c;color:#fff0cc;font:700 16px/1 var(--serif,serif)}"+
  ".ys-grid button:disabled{opacity:.55}.ys-grid button.set{background:#913928;color:#ffdf85;opacity:1}.ys-grid button.post{border:2px double #ffc072;color:#ffd374}.ys-grid button.ready{background:#326868;border:2px solid #eecd8d;opacity:1}"+
  ".ys-line{display:flex;align-items:center;gap:6px;margin:10px 0}.ys-line b{flex:none;width:2em;text-align:center}.ys-line span{flex:1;min-width:0;text-align:center;padding:9px 2px;border-radius:7px;background:#13373c}.ys-line span.boat{background:#9e4029;color:#fff}.ys-line span.port{background:#326868}"+
  ".ys-dial{position:relative;width:min(100%,360px);aspect-ratio:1;margin:8px auto}.ys-ring{position:absolute;border:1px dashed rgba(236,195,138,.55);border-radius:50%}"+
  ".ys-dial button{position:absolute;transform:translate(-50%,-50%);min-width:44px;min-height:44px;padding:4px 6px;border-radius:99px;border:1px solid rgba(218,169,91,.6);background:#13373c;color:#fff0cc;font:700 14px/1.1 system-ui;white-space:nowrap}"+
  ".ys-dial button.mark{background:#9e4029;color:#fff}.ys-seal{position:absolute;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#e0a43a;color:#2a1a08;font-weight:800}.ys-seal.moon{background:#cfd8e6}"+
  ".ys-core{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:800 22px/1 var(--serif,serif)}"+
  ".ys-side h2{margin:2px 0 6px;font-size:22px;line-height:1.3}.ys-side .ys-sub{font-size:13px;color:var(--muted,#8a7a66)}"+
  ".ys-ctl{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.ys-ctl .btn,.ys-ctl select{flex:1 1 auto;width:auto;white-space:nowrap;min-height:44px;max-width:100%}.ys-ctl .btn.on{background:#9e4029;color:#fff;border-color:#9e4029}"+
  ".ys-tip{padding:10px 12px;border-left:3px solid #ce9d5b;background:rgba(206,157,91,.12);line-height:1.65;min-height:64px}.ys-tip.ok{border-color:#3E9A47;background:rgba(62,154,71,.14)}"+
  ".ys-foot{font-size:13px;line-height:1.6;margin-top:12px}";document.head.appendChild(s)}
function YishouGo(v,i){ysCss();ysLoad();const en=ysEn(),T=(z,e)=>en?e:z;
  i=Math.max(0,Math.min(2,+i|0));if(YS.st!==i){YS.st=i;ysReset()}
  try{setTop(T("🎲 一手千秋・試玩","🎲 One Move, A Thousand Autumns (trial)"),"^#/battle");setTabs(false)}catch(e){}
  v.className="view";const D=k=>T(YS_DIRS[k][0],YS_DIRS[k][1]);
  const B=(label,act,o)=>`<button class="btn${o&&o.on?" on":""}${o&&o.ghost?" ghost":""}" data-a="${act}"${o&&o.off?" disabled":""}>${label}</button>`;
  function draw(){if(!v.isConnected)return;let bd="",sub="",title="",desc="",ctl="",info="",hint="",ok=false;
    if(YS.st===0){const R=YS.route;
      sub=T("張飛 × 趙雲　／　車轍成航線","Zhang Fei × Zhao Yun / Wheel ruts become sea lanes");title=T("橋只剩一格","One plank left");
      desc=T("從左邊的車出發。每次向右走一格，可斜走。走過兩座驛站，最後回到中間的橋頭。","Start from the cart on the left. Each step moves one column right, diagonals allowed. Pass both posts, then end at the bridgehead in the middle.");
      bd=`<div class="ys-row"><small>${T("上岸　·　赤壁北泊","North bank · Red Cliffs north mooring")}</small><small>${T(`第 ${R.length-1} / 4 步`,`Step ${R.length-1} / 4`)}</small></div><div class="ys-grid">`;
      for(let y=0;y<3;y++)for(let x=0;x<5;x++){const post=(x===1||x===3)&&y!==1,hit=R[x]===y,ready=x===R.length&&ysBridgeCan(R,y);
        const t=x===0&&y===1?T("車","Cart"):x===4&&y===1?T("橋","Bridge"):post?(y===0?T("北","N"):T("南","S")):hit?"◆":"·";
        bd+=`<button class="${hit?"set ":ready?"ready ":""}${post?"post":""}" data-a="s${y}"${ready?"":" disabled"} aria-label="${x},${y}">${t}</button>`}
      bd+=`</div><small>${T("下岸　·　赤壁南泊　｜　亮邊可走","South bank · Red Cliffs south mooring | glowing rims are open")}</small>`;
      const over=R.length===5;ok=ysBridgeOk(R);
      if(ok){info=T(`末車過橋。你先到${YS.cross?"南":"北"}驛，下一戰的${YS.cross?"南":"北"}船少走一格。`,`The last cart is across. You reached the ${YS.cross?"south":"north"} post first, so the ${YS.cross?"south":"north"} ship is one space closer next battle.`);ctl=B(T("帶車轍去赤壁 ›","Carry the ruts to Red Cliffs ›"),"go1")}
      else info=over?T("車隊未到齊。北、南兩驛各走一次，終點在中央。","The convoy is not complete. Visit the north and south posts once each and finish in the middle."):T("北、南兩驛各走一次。第一座決定赤壁哪條航線更短。","Visit the north and south posts once each. The first one decides which lane is shorter at Red Cliffs.");
      const last=YS.log[YS.log.length-1];if(last&&!over)info=T(`上次先到${last.r?"南":"北"}驛。這次試另一條路，看看箭落在哪裡。`,`Last time you reached the ${last.r?"south":"north"} post first. Try the other road and see where the arrow lands.`);
      hint=T("第二列先到北驛或南驛，第三列回中間，第四列走另一岸。","Column 2: go to a post. Column 3: back to the middle. Column 4: the other bank.")}
    else if(YS.st===1){const O=YS.orders,ds=ysCoastDist(YS.cross,O),over=O.length===3;
      sub=T("周瑜 × 魯肅　／　","Zhou Yu × Lu Su / ")+(YS.cross==null?T("預設北泊","default north mooring"):T("承接長坂車轍","carrying the Changban ruts"));title=T("三令同舟","Three orders, one fleet");
      desc=T("周瑜能讓兩艘船各進一格。魯肅只能替一岸摺短一格。第三令同時接應兩艘船。","Zhou Yu moves both ships one space. Lu Su folds one bank one space shorter. The third order brings both ships in.");
      bd=`<div class="ys-row"><small>${T("兩條航線","Two lanes")}</small><small>${T(`第 ${O.length} / 3 令`,`Order ${O.length} / 3`)}</small></div>`;
      for(let k=0;k<2;k++)bd+=`<div class="ys-line"><b>${k?T("南","S"):T("北","N")}</b>`+[2,1,0].map(n=>`<span class="${n===ds[k]?"boat":n?"":"port"}">${n===ds[k]?(n?T("舟","Ship"):T("靠岸","Docked")):n?"≈":T("港","Port")}</span>`).join("")+"</div>";
      const NM=[T("連舟","Linked ships"),T("摺北","Fold north"),T("摺南","Fold south"),T("接應","Bring in")];
      bd+=`<small>${O.map(k=>NM[k]).join("　→　")||T("你的三道命令會留在這裡","Your three orders appear here")}</small>`;
      ok=ysCoastOk(YS.cross,O);
      ctl=B(T("周瑜連舟","Zhou Yu: link ships"),"o0",{on:O.includes(0),off:!ysCoastCan(O,0)})+B(T("魯肅摺北","Lu Su: fold north"),"o1",{on:O.includes(1),off:!ysCoastCan(O,1)})+B(T("魯肅摺南","Lu Su: fold south"),"o2",{on:O.includes(2),off:!ysCoastCan(O,2)})+B(T("接應","Bring in"),"o3",{off:!ysCoastCan(O,3)});
      info=over?T("仍有一艘船在水上。倒回一步或重試。","A ship is still on the water. Step back or retry."):T("先看哪艘船離港口較遠。連舟與摺岸各用一次，最後接應。","See which ship is farther out. Use the link and one fold, then bring them in.");
      if(ok){info=T(`兩船到齊。${YS.harbor?"南":"北"}線水痕會改變定軍山日月印的起點。`,`Both ships are in. The ${YS.harbor?"south":"north"} wake changes where the sun and moon seals start at Mount Dingjun.`);ctl=B(T("循水痕登定軍山 ›","Climb Mount Dingjun ›"),"go2")}
      hint=T(`把魯肅的摺圖留給${YS.cross===1?"北":"南"}船，周瑜再讓兩船一起動。`,`Save Lu Su's fold for the ${YS.cross===1?"north":"south"} ship; Zhou Yu then moves both.`)}
    else{const p=ysPeak(YS.level,YS.harbor),{s,m}=ysPeakAt(p,YS.sun,YS.moon);
      sub=T("黃忠 × 法正　／　","Huang Zhong × Fa Zheng / ")+(YS.harbor==null?T("獨立初局","standalone start"):YS.harbor?T("承接南線水痕","carrying the south wake"):T("承接北線水痕","carrying the north wake"));title=T("箭落之前","Before the arrow falls");
      desc=T("黃忠先點外圈方位定下金箭。法正再轉日盤、月盤，讓兩枚印和箭影對準同一個方向。","Huang Zhong picks a direction on the outer ring for the golden arrow. Fa Zheng then turns the sun and moon dials so both seals line up with it.");
      const pos=(k,r)=>`left:${50+r*Math.sin(k*Math.PI/4)}%;top:${50-r*Math.cos(k*Math.PI/4)}%`;
      bd=`<div class="ys-dial">`+[7.6,19,31].map(r=>`<div class="ys-ring" style="inset:${r}%"></div>`).join("");
      for(let k=0;k<8;k++)bd+=`<button class="${YS.aim===k?"mark":""}" style="${pos(k,44)}" data-a="a${k}"${YS.sun||YS.moon||YS.fired?" disabled":""}>${D(k)}</button>`;
      bd+=`<span class="ys-seal" style="${pos(s,31)}">${T("日","☀")}</span><span class="ys-seal moon" style="${pos(m,19)}">${T("月","☾")}</span><b class="ys-core">${YS.fired?(s===m&&m===YS.aim?T("合","✔"):T("散","✗")):T("山","⛰")}</b></div>`;
      ctl=`<select class="btn ghost" data-a="lv" aria-label="${T("難度","Difficulty")}">`+YS_LV.map((z,k)=>`<option value="${k}"${k===YS.level?" selected":""}>${T(z[0],z[1])}</option>`).join("")+"</select>";
      for(const[w,d]of[[T("左","L"),-1],[T("右","R"),1]])ctl+=B(T(`日${w}${p.ds}`,`Sun ${w}${p.ds}`),"u"+d,{on:YS.sun===d,off:YS.aim<0||!!YS.sun||YS.fired});
      if(p.dm)for(const[w,d]of[[T("左","L"),-1],[T("右","R"),1]])ctl+=B(T(`月${w}${p.dm}`,`Moon ${w}${p.dm}`),"m"+d,{on:YS.moon===d,off:!YS.sun||!!YS.moon||YS.fired});
      ctl+=B(T("金箭落印","Loose the golden arrow"),"fire",{off:YS.fired||!YS.sun||(p.dm>0&&!YS.moon)});
      ok=YS.fired&&ysPeakOk(p,YS.aim,YS.sun,YS.moon);
      info=(YS.aim<0?T("先選落點","Pick where the arrow lands first"):T(`金箭在${D(YS.aim)}`,`Arrow at ${D(YS.aim)}`))+T(`，日在${D(s)}、月在${D(m)}。左逆時針，右順時針。`,`; sun at ${D(s)}, moon at ${D(m)}. L turns counter-clockwise, R clockwise. `)+(p.couple?T("轉日盤時月盤也會跟著移一格。","Turning the sun dial also moves the moon dial one space."):p.dm?T("兩盤各轉一次。","Turn each dial once."):T("月盤不動。","The moon dial stays still."));
      if(YS.fired)info=ok?T("日月同輝！金箭點亮雙印。","Sun and moon shine together! The arrow lights both seals. ")+(YS.cross!=null&&YS.harbor!=null?T("你從長坂帶來的車轍，終於照亮了山頂。","The ruts you carried from Changban light the summit."):T("可以回長坂改寫同一局。","You can go back to Changban and rewrite this run.")):T(`箭影落在${D(YS.aim)}，日印在${D(s)}，月印在${D(m)}。改一手再試。`,`The arrow fell at ${D(YS.aim)}, sun at ${D(s)}, moon at ${D(m)}. Change one move and try again.`);
      if(ok&&YS.cross!=null&&YS.harbor!=null){const old=YS.log.find(c=>c.lv===YS.level&&c.r!==YS.cross),e={r:YS.cross,lv:YS.level,aim:YS.aim};if(!YS.log.some(c=>c.r===e.r&&c.lv===e.lv&&c.aim===e.aim))YS.log.push(e);
        info+=" "+(old?T(`前局先走${old.r?"南":"北"}驛，箭落${D(old.aim)}。此局先走${YS.cross?"南":"北"}驛，箭落${D(YS.aim)}。兩岸都有人回來了。`,`Last run went ${old.r?"south":"north"} first and the arrow fell at ${D(old.aim)}. This run went ${YS.cross?"south":"north"} first, arrow at ${D(YS.aim)}. Both banks came home.`):T(`這回箭落${D(YS.aim)}。改寫長坂的第一步，可解鎖雙線戰報。`,`This time the arrow fell at ${D(YS.aim)}. Rewrite Changban's first step to unlock the two-road report.`))}
      if(ok)ctl+=B(T("換一段難度","Next difficulty"),"nextlv")+B(T("改寫長坂","Rewrite Changban"),"go0");
      hint=T(`先看日印往左、右各能停在哪，再對照月印。這一局可先試「${D(p.key)}」。`,`See where the sun seal stops turning left or right, then match the moon. Try "${D(p.key)}" this time.`)}
    const backOff=YS.st===0?YS.route.length===1:YS.st===1?!YS.orders.length:YS.aim<0;
    v.innerHTML=`<div class="pad ys"><div class="ys-nav">${[T("壹　長坂","I Changban"),T("貳　赤壁","II Red Cliffs"),T("參　定軍山","III Mount Dingjun")].map((z,k)=>B(z,"go"+k,{on:k===YS.st,ghost:k!==YS.st})).join("")}</div>
      <div class="ys-main"><div class="ys-bd">${bd}</div><div class="ys-side card"><div class="ys-sub">${sub}</div><h2>${title}</h2><p>${desc}</p><div class="ys-ctl">${ctl}</div>
      <div class="ys-tip${ok?" ok":""}" role="status">${YS.tip&&!ok?hint:info}</div>
      <div class="ys-ctl">${B(T("退一步","Step back"),"back",{ghost:1,off:backOff})}${B(T("重試","Retry"),"reset",{ghost:1})}${B(YS.tip?T("收起提示","Hide hint"):T("軍師提示","Strategist's hint"),"tip",{ghost:!YS.tip,on:YS.tip,off:ok})}</div></div></div>
      <p class="muted ys-foot">${T("古戰場機制試玩：不計分、不影響戰役進度；紀錄只留在這個分頁，關掉就清空。三戰串場是遊戲演繹。","Battlefield mechanic trial: no score, no effect on campaign progress. Records stay in this tab only and clear when it closes. Linking the three battles is a game invention.")}
      <br><a href="#/battle">${T("‹ 回古戰場","‹ Back to battlefields")}</a></p></div>`;
    ysSave();v.querySelectorAll("[data-a]").forEach(b=>{const a=b.dataset.a;if(a==="lv"){b.onchange=()=>{YS.level=+b.value|0;ysReset();draw()};return}b.onclick=()=>{try{vibrate(5)}catch(e){}act(a)}})}
  function act(a){if(/^go\d$/.test(a)){const n=+a[2];if(location.hash!=="#/battle/yishou/"+n){location.hash="#/battle/yishou/"+n;return}YS.st=n;ysReset();return draw()}
    if(a[0]==="s"){const y=+a[1];if(ysBridgeCan(YS.route,y)){YS.route.push(y);YS.tip=false;YS.cross=ysBridgeCross(YS.route)}}   /* 過關就當場記下 cross（換頁 ysLoad 會讀回存檔，不能等 draw 才算） */
    else if(a[0]==="o"){const k=+a[1];if(ysCoastCan(YS.orders,k)){YS.orders.push(k);YS.tip=false;YS.harbor=ysCoastHarbor(YS.cross,YS.orders)}}
    else if(a[0]==="a"&&!(YS.sun||YS.moon||YS.fired)){YS.aim=+a[1];YS.tip=false}
    else if(a[0]==="u"&&YS.aim>=0&&!YS.sun&&!YS.fired)YS.sun=+a.slice(1);
    else if(a[0]==="m"&&YS.sun&&!YS.moon&&!YS.fired)YS.moon=+a.slice(1);
    else if(a==="fire")YS.fired=true;
    else if(a==="nextlv"){YS.level=(YS.level+1)%5;ysReset()}
    else if(a==="reset")ysReset();
    else if(a==="tip")YS.tip=!YS.tip;
    else if(a==="back"){if(YS.st===0){if(YS.route.length>1)YS.route.pop();YS.cross=null;YS.harbor=null}else if(YS.st===1){YS.orders.pop();YS.harbor=null}else{if(YS.fired)YS.fired=false;else if(YS.moon)YS.moon=0;else if(YS.sun)YS.sun=0;else YS.aim=-1}YS.tip=false}
    draw()}
  draw();return{}}
/* ---------- 一手千秋到這裡 ---------- */
