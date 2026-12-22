/* ---------- 一手千秋・3D 戰棋：長坂、定軍山的規則（YS-3D-1222，12/22 iMac Claude 1） ----------
   接在 07g5-yswar.js 後面，用同一個核心（YW.M）。一樣是純狀態、沒有亂數，敵軍下一手一律先畫出來。
   長坂的結果（先護百姓／先救阿斗）帶到赤壁；赤壁的結果（黃蓋平安／火油用掉）帶到定軍山。跨戰帶人、帶物資是遊戲演繹。 */
(function(YW){
  const{M,D4,cp,at,any,un,uid,ter,dry,moves,ray,lined,ci,walk}=YW,man=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),free=(S,x,y)=>at(S,x,y)&&dry(ter(S,x,y))&&!un(S,x,y);
  /* 騎兵（馬步、會蹩腳）的預告：打得到人就打，打不到就往目標靠近。claim＝這回合已經有人要去的格子 */
  function cavPlan(S,k,claim,goal){let g=null,w=null,wd=1e9;for(const[a,b]of D4){const lx=k.x+a,ly=k.y+b;if(!free(S,lx,ly))continue;for(const s of[-1,1]){const x=k.x+2*a+(a?0:s),y=k.y+2*b+(b?0:s);if(!at(S,x,y)||!dry(ter(S,x,y)))continue;const t=un(S,x,y);
      if(t){if(t.s==="r"&&(!g||t.hp<g.hp))g={x,y,hp:t.hp,a,b}}else if(!claim.has(x+","+y)){const q=goal?man(goal,{x,y}):0;if(q<wd){wd=q;w={x,y,a,b}}}}}
    const z=g||w;if(!z)return null;if(!g)claim.add(z.x+","+z.y);return{id:k.id,t:"cav",x:z.x,y:z.y,a:z.a,b:z.b}}
  const cavThreat=(S,i)=>{const k=uid(S,i.id);if(!k)return null;const lx=k.x+i.a,ly=k.y+i.b,bl=!free(S,lx,ly),t=un(S,i.x,i.y);return{id:i.id,t:"skiff",from:[k.x,k.y],to:[i.x,i.y],leg:[lx,ly],blocked:bl,hit:!bl&&t&&t.s==="r"?t.id:null}};
  const cavGo=(G,S,i,ev)=>{const k=uid(S,i.id);if(!k)return;const lx=k.x+i.a,ly=k.y+i.b;if(!free(S,lx,ly)){ev.push({t:"legged",id:k.id,x:lx,y:ly});if(S.legBonus)S.bonus=1;return}const t=un(S,i.x,i.y);if(t){if(t.s==="r"){ev.push({t:"strike",id:k.id,from:[k.x,k.y],to:[i.x,i.y]});G.hurt(S,t,1,ev,"cav")}}else if(dry(ter(S,i.x,i.y))){ev.push({t:"move",id:k.id,from:[k.x,k.y],to:[i.x,i.y]});k.x=i.x;k.y=i.y}};
  const bowHit=(S,e)=>{const r=ray(S,e.x,e.y,2,5,"#");return r[0]&&r[0].p.s==="r"?r[0]:null};
  const bowThreat=(S,i)=>{const e=uid(S,i.id);if(!e)return null;const h=bowHit(S,e),f=ray(S,e.x,e.y,2,5,"#")[0];let y=e.y;while(y<e.y+5&&at(S,e.x,y+1)&&ter(S,e.x,y+1)!=="#")y++;return{id:i.id,t:"arrow",from:[e.x,e.y],to:[e.x,f?f.y:y],mount:null,hit:h?h.p.id:null,blocked:!h}};
  const bowPlan=(S,e,pr)=>{for(const id of pr){const t=uid(S,id);if(!t||t.y>e.y+5||t.y<=e.y)continue;const o=un(S,t.x,e.y);if(o&&o!==e)continue;const h=bowHit(S,{...e,x:t.x});if(h&&h.p.id===id){e.x=t.x;break}}return{id:e.id,t:"arrow",x:e.x,y:e.y}};
  const bowGo=(G,S,i,ev)=>{const e=uid(S,i.id);if(!e)return;const h=bowHit(S,e);ev.push({t:"shoot",id:i.id,w:"arrow",from:[e.x,e.y],to:h?[h.x,h.y]:null});if(h)G.hurt(S,h.p,1,ev,"arrow")};
  const mvs=S=>S.U.filter(u=>u.s==="r"&&u.hp>0&&!u.npc).flatMap(u=>moves(S,u).map(([x,y])=>({k:"mv",u:u.id,x,y})));
  const mvGo=(S,a,ev)=>{const u=uid(S,a.u);ev.push({t:"move",id:u.id,from:[u.x,u.y],to:[a.x,a.y]});u.x=a.x;u.y=a.y};
  const base=(b,l,L,T,F,carry)=>({b,l,W:9,H:10,T,F,turn:1,N:L.n,ap:2,end:null,why:"",saved:{},lost:{},used:[],route:"",first:"",carry:carry||null,U:[],B:[],I:[]});

  /* ===== 長坂 changban：張飛守橋、趙雲救人。百姓（左）和阿斗（右）同時被追，先護哪邊；最後在南橋頭斷橋 ===== */
  M.changban={
    map:[".........","..#...#..",".........","...f.....",".........",".........","~~~~b~~~~","~~~~b~~~~",".........","........."],
    /* 五級：0 兩騎追兵；1 三騎、兩邊同時挨打；2 騎兵被蹩腳就多一手，另有援兵第 3 回合到；3 上游有淺灘，追兵會繞過河來；4 橋很牢，要張飛、趙雲並肩合技才斷得了 */
    lv:[{n:10,v:3,d:3,k:[[2,0,"v"],[6,0,"d"]]},{n:9,v:2,d:2,press:2,k:[[0,1,"v"],[7,3,"d"],[4,1,"h"]]},{n:9,v:2,d:2,k:[[0,1,"v"],[8,3,"d"],[3,0,"v"]],leg:1,press:3,re:{3:[5,0,"h"]}},{n:9,v:2,d:2,k:[[0,1,"v"],[6,3,"d"],[8,4,"h"]],leg:1,press:3,chase:1,ford:8},{n:10,v:2,d:2,k:[[0,2,"v"],[5,2,"b"],[8,2,"d"]],leg:1,press:3,chase:1,firm:1,re:{4:[2,0,"h"]}}],
    init(l,carry,ov){const L={...this.lv[l],...(ov||{})},T=this.map.join("").split("");if(L.ford!=null){T[6*9+L.ford]=".";T[7*9+L.ford]="."}const S=base("changban",l,L,T,[],null);Object.assign(S,{legBonus:L.leg?1:0,firm:L.firm?1:0,press:L.press||0,chase:L.chase||0,re:L.re||null,hold:"",roar:1,dash:1,cut:0,ford:L.ford!=null?1:0});
      S.U.push({id:"zhf",s:"r",mv:"R",x:4,y:5,hp:3},{id:"zhy",s:"r",mv:"N",x:5,y:4,hp:3},{id:"vil",s:"r",npc:1,x:1,y:4,hp:L.v,wait:1},{id:"dou",s:"r",npc:1,x:7,y:1,hp:L.d,wait:1});
      L.k.forEach((k,n)=>S.U.push({id:"c"+(n+1),s:"b",mv:"cav",x:k[0],y:k[1],hp:1,aim:k[2]}));this.plan(S);return S},
    goalOf(S,k){const v=uid(S,"vil"),d=uid(S,"dou"),h=[uid(S,"zhf"),uid(S,"zhy")].filter(Boolean).sort((a,b)=>man(a,k)-man(b,k))[0];const v2=v&&!S.saved.vil?v:null;if(k.aim==="b")return{x:4,y:4};if(S.chase){if(S.hold&&!S.saved.dou)return uid(S,"zhy");if(S.saved.dou||S.saved.vil)return{x:4,y:4}}return k.aim==="v"&&v2?v2:k.aim==="d"&&(d||S.hold)?d||uid(S,"zhy"):h||v2},
    plan(S){S.I=[];const claim=new Set();for(const k of S.U)if(k.s==="b"&&k.hp>0){const i=cavPlan(S,k,claim,this.goalOf(S,k));if(i)S.I.push(i)}},
    threats(S){return S.I.map(i=>cavThreat(S,i)).filter(Boolean)},
    /* 百姓往橋走：避開有人的格子，一步一步找最短路 */
    step(S,v){const q=[[v.x,v.y]],from=new Map([[v.x+","+v.y,null]]);let g=null;while(q.length){const[x,y]=q.shift();if(y>=8){g=[x,y];break}for(const[a,b]of[[0,1],[1,0],[-1,0],[0,-1]]){const X=x+a,Y=y+b,k=X+","+Y;if(from.has(k)||!free(S,X,Y))continue;from.set(k,[x,y]);q.push([X,Y])}}
      if(!g)return null;let p=g;while(from.get(p.join())&&from.get(p.join()).join()!==v.x+","+v.y)p=from.get(p.join());return p},
    acts(S){const o=mvs(S),f=uid(S,"zhf"),z=uid(S,"zhy");
      if(f&&S.roar)for(let d=0;d<4;d++){const r=ray(S,f.x,f.y,d,4,"#");if(r[0]&&r[0].p.s==="b")o.push({k:"roar",u:"zhf",d})}
      if(z&&S.dash)for(let d=0;d<4;d++){const r=ray(S,z.x,z.y,d,5,"#~");if(!r[0]||r[0].p.s!=="b")continue;const x=r[0].x+D4[d][0],y=r[0].y+D4[d][1];if(free(S,x,y))o.push({k:"dash",u:"zhy",x,y,d})}
      if(this.canCut(S))o.push({k:"cut",u:"zhf"});return o},
    canCut(S){const f=uid(S,"zhf"),z=uid(S,"zhy");return !!(f&&z&&f.y===8&&f.x===4&&z.y>=8&&(S.saved.vil||S.saved.dou)&&!S.U.some(u=>u.hp>0&&u.s==="b"&&u.y>=8)&&!S.U.some(u=>u.hp>0&&u.s==="r"&&u.y>5&&u.y<8)&&!this.pressed(S)&&(!S.firm||man(f,z)===1))},
    /* 國手起（chase）：阿斗被抱走，追兵全追趙雲；救回一邊後全往北橋頭壓。
       入局起：追兵壓在北橋頭（兩格，破陣起三格）時斷不了，要先喝退、衝散 */
    pressed:S=>!!S.press&&S.U.some(u=>u.hp>0&&u.s==="b"&&u.y<=5&&man(u,{x:4,y:5})<=S.press),
    apply(S,a,ev){if(a.k==="mv")mvGo(S,a,ev);
      else if(a.k==="roar"){S.roar=0;const f=uid(S,"zhf"),[dx,dy]=D4[a.d];ev.push({t:"skill",id:"zhf",s:"roar",d:a.d});const L=[];for(const h of ray(S,f.x,f.y,a.d,4,"#")){if(h.p.s!=="b")break;L.push(h.p)}
        for(const e of L.reverse()){const p=[e.x,e.y];let hit=0;for(let k=0;k<2;k++){const x=e.x+dx,y=e.y+dy;if(!at(S,x,y)||un(S,x,y)||ter(S,x,y)==="#"){hit=1;break}e.x=x;e.y=y;if(ter(S,x,y)==="~"){hit=2;break}}ev.push({t:"push",id:e.id,from:p,to:[e.x,e.y]});if(hit)this.hurt(S,e,1,ev,hit===2?"river":"wall")}this.plan(S)}   /* 推走後站的地方變了，預告重算，畫面馬上更新 */
      else if(a.k==="dash"){S.dash=0;const z=uid(S,"zhy"),e=ray(S,z.x,z.y,a.d,5,"#~")[0].p;ev.push({t:"skill",id:"zhy",s:"dash",d:a.d},{t:"move",id:"zhy",from:[z.x,z.y],to:[a.x,a.y],dash:1});z.x=a.x;z.y=a.y;this.hurt(S,e,1,ev,"dash")}
      else if(a.k==="cut"){S.cut=1;ev.push({t:"skill",id:"zhf",s:"cut"});if(S.firm)ev.push({t:"skill",id:"zhy",s:"cut"});for(const y of[6,7])S.T[y*9+4]="~";ev.push({t:"bridge",c:[[4,6],[4,7]]});for(const e of S.U)if(e.hp>0&&e.s==="b"&&ter(S,e.x,e.y)==="~")this.hurt(S,e,9,ev,"river");S.end="win";S.route=S.first;S.why="cut"}
      this.settle(S,ev)},
    hurt(S,u,n,ev,by){u.hp-=n;ev.push({t:"hurt",id:u.id,x:u.x,y:u.y,hp:u.hp,by});if(u.hp>0)return;u.hp=0;ev.push({t:"down",id:u.id,x:u.x,y:u.y});if(u.npc)S.lost[u.id]=S.turn;if(u.id==="zhf"||u.id==="zhy"){S.end="lose";S.why="hero"}else if(S.lost.vil&&S.lost.dou){S.end="lose";S.why="people"}},
    settle(S,ev){const v=uid(S,"vil"),d=uid(S,"dou"),z=uid(S,"zhy"),f=uid(S,"zhf");if(v&&v.wait&&[z,f].some(h=>h&&man(h,v)<=1)){v.wait=0;ev.push({t:"join",id:"vil",x:v.x,y:v.y})}
      if(d&&z&&man(z,d)<=1){S.hold="dou";S.holdHp=d.hp;S.U.splice(S.U.indexOf(d),1);ev.push({t:"join",id:"dou",x:d.x,y:d.y})}
      const sv=(id,x,y)=>{if(S.saved[id])return;S.saved[id]=S.turn;if(!S.first)S.first=id;ev.push({t:"saved",id,x,y})};if(v&&v.y>=8)sv("vil",v.x,v.y);if(S.hold&&z&&z.y>=8)sv("dou",z.x,z.y)},
    foe(S,ev){for(const i of cp(S.I)){if(S.end)break;cavGo(this,S,i,ev)}
      if(!S.end){const v=uid(S,"vil");if(v&&!v.wait&&!(v.y>=9))for(let k=0;k<2;k++){if(v.y>=8){if(v.x===4&&free(S,3,8)&&k<2){ev.push({t:"move",id:"vil",from:[4,8],to:[3,8]});v.x=3}break}const p=this.step(S,v);if(!p)break;ev.push({t:"move",id:"vil",from:[v.x,v.y],to:p});[v.x,v.y]=p}this.settle(S,ev)}
      const r=S.re&&S.re[S.turn+1];if(r&&!S.end){let x=r[0];while(un(S,x,r[1])&&x<8)x++;if(!un(S,x,r[1])){S.U.push({id:"c"+(S.U.filter(u=>u.id[0]==="c").length+1),s:"b",mv:"cav",x,y:r[1],hp:1,aim:r[2]});ev.push({t:"spawn",id:S.U[S.U.length-1].id,x,y:r[1]})}}
      S.roar=1;S.dash=1},
    stage(S){if(!S.saved.vil&&!S.saved.dou)return S.hold||uid(S,"vil")&&!uid(S,"vil").wait?1:0;return 2},
    grade(S){return S.end!=="win"?0:1+(S.saved.vil&&S.saved.dou?1:0)+(["zhf","zhy"].every(i=>uid(S,i)&&uid(S,i).hp===3)?1:0)},
    out(S){return{first:S.first,route:S.route,vil:S.saved.vil?"saved":S.lost.vil?"lost":"left",dou:S.saved.dou?"saved":S.lost.dou?"lost":"left"}}};

  /* ===== 定軍山 dingjun：黃忠弓箭、法正看地形。上西山居高射下去，或用疑兵把夏侯淵引出鹿角再射 ===== */
  M.dingjun={
    map:["#.......#",".........",".........",".........",".........","^^.....f.","^^^...ff.","^^.......",".........","........."],
    folds:[{n:"西嶺",e:"West ridge",c:[[0,1],[1,1],[2,1]],on:0},{n:"中嶺",e:"Mid ridge",c:[[3,6],[4,6],[5,6]],on:0},{n:"東嶺",e:"East ridge",c:[[6,3],[7,3],[8,3]],on:0}],
    /* 五級：0 夏侯淵只有鹿角；1 加一隊騎兵；2 騎兵兩隊、蹩腳多一手；3 北面有箭樓，射正下方第一個；4 夏侯淵披重甲：最後一箭要兩人夾住他（法正也跟他同一直線、中間沒人擋） */
    lv:[{n:10,x:3,fold:2,lure:3,st:[[3,2],[4,2],[5,2]],k:[]},{n:8,x:3,fold:2,lure:2,st:[[3,2],[4,2],[5,2]],k:[[7,2,"h"]]},{n:8,x:3,fold:2,lure:2,hx:5,st:[[4,2],[5,2],[6,2],[5,3]],k:[[1,3,"h"],[7,3,"h"]],leg:1},{n:8,x:3,fold:2,lure:2,st:[[3,2],[4,2],[5,2],[2,1]],k:[[7,3,"h"]],bow:[1,0],leg:1},{n:9,x:3,fold:2,lure:2,st:[[3,2],[4,2],[5,2],[0,1]],k:[[2,3,"h"],[5,3,"h"]],leg:1,armor:1}],
    init(l,carry,ov){const L={...this.lv[l],...(ov||{})},T=this.map.join("").split(""),F=cp(this.folds),S=base("dingjun",l,L,T,F,carry);const c=carry||{};Object.assign(S,{home:L.hx||4,legBonus:L.leg?1:0,foldN:L.fold,lureN:L.lure,shot:1,armor:L.armor?1:0,lured:0,ally:c.hg?1:0,sight:c.sb==="used"?1:0});
      S.U.push({id:"hz",s:"r",mv:"R",x:4,y:8,hp:3},{id:"fz",s:"r",mv:"N",x:5,y:8,hp:3},{id:"xhy",s:"b",mv:"boss",x:L.hx||4,y:1,hp:L.x});
      L.st.forEach((q,n)=>S.U.push({id:"s"+(n+1),s:"b",mv:"stake",x:q[0],y:q[1],hp:1}));L.k.forEach((k,n)=>S.U.push({id:"c"+(n+1),s:"b",mv:"cav",x:k[0],y:k[1],hp:1,aim:k[2]}));if(L.bow)S.U.push({id:"e1",s:"b",mv:"arrow",x:L.bow[0],y:L.bow[1],hp:1});
      this.plan(S);return S},
    /* 夏侯淵：四個方向看得到我方（中間沒東西）、三格內就衝過去砍；沒人就一步一步回營 */
    bossPlan(S,b){let g=null;for(let d=0;d<4;d++){const r=ray(S,b.x,b.y,d,3,"#")[0];if(r&&r.p.s==="r"&&(!g||r.p.hp<g.hp))g={x:r.x-D4[d][0],y:r.y-D4[d][1],hx:r.x,hy:r.y,hp:r.p.hp,d}}if(g)return{id:"xhy",t:"boss",x:g.x,y:g.y,hx:g.hx,hy:g.hy,d:g.d};
      const hm={x:S.home,y:1};if(b.x===hm.x&&b.y===1)return null;let w=null,wd=man(b,hm);for(let d=0;d<4;d++){const x=b.x+D4[d][0],y=b.y+D4[d][1];if(free(S,x,y)&&man({x,y},hm)<wd){wd=man({x,y},hm);w={id:"xhy",t:"boss",x,y,d}}}return w},
    plan(S){S.I=[];const claim=new Set();for(const k of S.U){if(k.s!=="b"||k.hp<1)continue;if(k.mv==="boss"){const i=this.bossPlan(S,k);if(i){S.I.push(i);claim.add(i.x+","+i.y)}}else if(k.mv==="arrow")S.I.push(bowPlan(S,k,["hz","fz"]));else if(k.mv==="cav"){const h=[uid(S,"hz"),uid(S,"fz")].filter(Boolean).sort((a,b)=>man(a,k)-man(b,k))[0],i=cavPlan(S,k,claim,h);if(i)S.I.push(i)}}},
    bossSee(S,i){const b=uid(S,"xhy");if(!b||i.hx==null)return null;const r=ray(S,b.x,b.y,i.d,3,"#")[0];return r&&r.p.s==="r"?r:null},
    threats(S){return S.I.map(i=>{if(i.t==="cav")return cavThreat(S,i);if(i.t==="arrow")return bowThreat(S,i);const b=uid(S,"xhy");if(!b)return null;const h=this.bossSee(S,i);return{id:"xhy",t:"boss",from:[b.x,b.y],to:h?[h.x,h.y]:i.hx!=null?[i.hx,i.hy]:[i.x,i.y],hit:h?h.p.id:null,blocked:!h}}).filter(Boolean)},
    high:S=>{const h=uid(S,"hz");return !!h&&ter(S,h.x,h.y)==="^"},
    /* 營柵：夏侯淵在營裡（最上面三排）時，平地的箭射不進去，要嘛上高地，要嘛先把他引出來。
       定軍箭：直線第一個敵人；平地 3 格、林子擋箭；高地 4 格、越過林子和鹿角，而且多傷一點 */
    bows(S){const h=uid(S,"hz"),o=[];if(!h||!S.shot)return o;const up=this.high(S);for(let d=0;d<4;d++){for(let k=1;k<=(up?4:3);k++){const x=h.x+D4[d][0]*k,y=h.y+D4[d][1]*k;if(!at(S,x,y))break;const t=ter(S,x,y);if(t==="#"||!up&&(t==="f"||t==="^"))break;const p=un(S,x,y);if(!p)continue;if(p.s==="r"||!up&&p.mv==="boss"&&p.y<=2)break;if(up&&p.mv==="stake"&&[...Array(4-k)].some((_,j)=>{const q=un(S,x+D4[d][0]*(j+1),y+D4[d][1]*(j+1));return q&&q.s==="b"&&q.mv!=="stake"}))continue;o.push({x,y,p,d});break}}return o},
    /* 疑兵：法正跟夏侯淵同一直線（不管隔什麼，山崖除外）→ 他往法正這邊走兩格，被鹿角、人擋住就停 */
    lurePath(S){const f=uid(S,"fz"),b=uid(S,"xhy");if(!f||!b||S.lureN<1||f.x!==b.x&&f.y!==b.y)return null;const dx=Math.sign(f.x-b.x),dy=Math.sign(f.y-b.y),o=[];let x=b.x,y=b.y;for(let k=0;k<2;k++){x+=dx;y+=dy;const p=un(S,x,y);if(p&&p.mv==="stake"){o.push([x,y,p.id]);continue}if(p||!dry(ter(S,x,y)))break;o.push([x,y])}return o.length?o:null},
    canFold(S,i){const l=uid(S,"fz"),f=S.F[i];return !!l&&S.foldN>0&&f.c.some(([x,y])=>x===l.x||y===l.y)&&!f.c.some(([x,y])=>un(S,x,y)&&un(S,x,y).s==="b")},
    allies(S){const h=uid(S,"hz"),o=[];if(!h||!S.ally)return o;for(let d=0;d<4;d++){const r=ray(S,h.x,h.y,d,0,"#");if(r[1]&&r[1].p.s==="b")o.push(r[1])}return o},
    acts(S){const o=mvs(S);for(const t of this.bows(S))o.push({k:"bow",u:"hz",x:t.x,y:t.y});S.F.forEach((f,i)=>{if(this.canFold(S,i))o.push({k:"fold",u:"fz",i})});if(this.lurePath(S))o.push({k:"lure",u:"fz"});for(const t of this.allies(S))o.push({k:"ally",u:"hz",x:t.x,y:t.y});return o},
    apply(S,a,ev){if(a.k==="mv")mvGo(S,a,ev);
      else if(a.k==="bow"){S.shot=0;const up=this.high(S),h=uid(S,"hz"),t=un(S,a.x,a.y);ev.push({t:"skill",id:"hz",s:"bow"},{t:"arrow",from:[h.x,h.y],to:[a.x,a.y],bow:1});this.hurt(S,t,up?2:1,ev,"bow")}
      else if(a.k==="ally"){S.ally=0;ev.push({t:"skill",id:"hz",s:"ally"},{t:"arrow",from:[a.x,9],to:[a.x,a.y]});if(!S.used.includes("ally"))S.used.push("ally");this.hurt(S,un(S,a.x,a.y),1,ev,"ally")}
      else if(a.k==="fold"){S.foldN--;const f=S.F[a.i];f.on=f.on?0:1;for(const[x,y]of f.c)S.T[ci(S,x,y)]=f.on?"^":".";ev.push({t:"skill",id:"fz",s:"ridge"},{t:"fold",i:a.i,on:f.on,c:f.c,hill:1})}
      else if(a.k==="lure"){S.lureN--;S.lured=S.turn;const b=uid(S,"xhy"),P=this.lurePath({...S,lureN:1}),p0=[b.x,b.y];ev.push({t:"skill",id:"fz",s:"lure"});for(const[x,y,st]of P){if(st)this.hurt(S,un(S,x,y),1,ev,"lure");b.x=x;b.y=y}ev.push({t:"move",id:"xhy",from:p0,to:[b.x,b.y]});this.plan(S)}},
    pin:S=>lined(S,uid(S,"fz"),uid(S,"xhy"),"#"),
    hurt(S,u,n,ev,by){const y0=u.y;if(u.id==="xhy"&&S.armor&&u.hp-n<=0&&!this.pin(S)){n=u.hp-1;ev.push({t:"armor",id:u.id,x:u.x,y:u.y});if(n<1)return}
      u.hp-=n;ev.push({t:"hurt",id:u.id,x:u.x,y:u.y,hp:u.hp,by});if(u.hp>0)return;u.hp=0;ev.push({t:"down",id:u.id,x:u.x,y:u.y});if(u.id==="xhy"){S.end="win";S.route=y0<=2?"high":"lure";S.first=S.route;S.why=S.route;const k=by==="ally"&&S.route==="high"?"camp":S.route;if(!S.used.includes(k))S.used.push(k)}else if(u.s==="r"){S.end="lose";S.why="hero"}},
    foe(S,ev){for(const i of cp(S.I)){if(S.end)break;if(i.t==="cav"){cavGo(this,S,i,ev);continue}if(i.t==="arrow"){bowGo(this,S,i,ev);continue}
        const b=uid(S,"xhy");if(!b)continue;const h=this.bossSee(S,i);if(h){const x=h.x-D4[i.d][0],y=h.y-D4[i.d][1];if(x!==b.x||y!==b.y)ev.push({t:"move",id:"xhy",from:[b.x,b.y],to:[x,y]});b.x=x;b.y=y;ev.push({t:"strike",id:"xhy",from:[x,y],to:[h.x,h.y]});this.hurt(S,h.p,1,ev,"boss")}else if(i.hx==null&&free(S,i.x,i.y)){ev.push({t:"move",id:"xhy",from:[b.x,b.y],to:[i.x,i.y]});b.x=i.x;b.y=i.y}}
      S.shot=1},
    stage(S){const b=uid(S,"xhy");if(!b)return 2;if(this.bows(S).some(t=>t.p.id==="xhy")||b.hp<this.lv[S.l].x)return 2;return this.high(S)||S.lured?1:0},
    grade(S){return S.end!=="win"?0:1+(["hz","fz"].every(i=>uid(S,i)&&uid(S,i).hp===3)?1:0)+(S.turn<=S.N-3?1:0)},
    out(S){return{first:S.first,route:S.route,used:S.used.slice(),ally:S.carry&&S.carry.hg?S.ally?"kept":"used":"none",sight:S.sight}}};
})(typeof YW!=="undefined"?YW:require("./07g5-yswar.js"));
if(typeof module!=="undefined"&&module.exports)module.exports=require("./07g5-yswar.js");
