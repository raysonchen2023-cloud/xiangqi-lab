/* ---------- 一手千秋・3D 戰棋：規則核心（YS-3D-1222，12/22 iMac Claude 1） ----------
   純規則，不碰畫面：YW.init → YW.acts（所有合法操作）→ YW.act（回新狀態＋事件）→ YW.end（敵軍照預告動手）。
   3D 畫面（07g6-yswar3d.js）只拿事件播動畫；關掉動畫、換 2D 畫面，判定一模一樣。
   沿用象棋的看法：車走直線、被擋就停；炮要隔剛好一個炮架；馬會蹩腳；象會塞眼。敵軍下一手一律先畫在盤上（YW.threats），沒有亂數。
   座標：x 由左到右、y 由北（0）到南；格號 c＝y*W+x。狀態是純 JSON，撤回＝留舊狀態。演繹：跨年串場、招式都是遊戲創作。 */
const YW=(()=>{
  const D4=[[0,-1],[1,0],[0,1],[-1,0]],cp=o=>{if(!o||typeof o!=="object")return o;if(Array.isArray(o))return o.map(cp);const z={};for(const k in o)z[k]=cp(o[k]);return z},clv=l=>Math.max(0,Math.min(4,l|0));
  const at=(S,x,y)=>x>=0&&y>=0&&x<S.W&&y<S.H,ci=(S,x,y)=>y*S.W+x,ter=(S,x,y)=>at(S,x,y)?S.T[ci(S,x,y)]:"#";
  const un=(S,x,y)=>S.U.find(u=>u.hp>0&&u.x===x&&u.y===y)||null,shp=(S,x,y)=>S.B.find(b=>b.x===x&&b.y===y)||null,uid=(S,id)=>S.U.find(u=>u.id===id&&u.hp>0)||null,bid=(S,id)=>S.B.find(b=>b.id===id)||null;
  const any=(S,x,y)=>un(S,x,y)||shp(S,x,y);
  const dry=t=>t==="."||t==="="||t==="b"||t==="^"||t==="f";
  /* 走得上去嗎：陸地、摺出來的岸、橋、我方的船（沒著火） */
  const walk=(S,x,y)=>{if(!at(S,x,y))return false;const b=shp(S,x,y);if(b)return b.s==="r"&&!b.fire;return dry(ter(S,x,y))};
  /* 象棋走法：R 車、N 馬（蹩腳）、E 象（塞眼）、A 士（斜一步）、P 兵（直一步） */
  function moves(S,u){const o=[],go=(x,y)=>walk(S,x,y)&&!un(S,x,y);
    if(u.mv==="R"||u.mv==="C")for(const[a,b]of D4)for(let k=1;k<9;k++){const x=u.x+a*k,y=u.y+b*k;if(!go(x,y))break;o.push([x,y])}
    else if(u.mv==="N")for(const[a,b]of D4){const lx=u.x+a,ly=u.y+b;if(!at(S,lx,ly)||un(S,lx,ly)||ter(S,lx,ly)==="#")continue;for(const s of[-1,1]){const x=u.x+2*a+(a?0:s),y=u.y+2*b+(b?0:s);if(go(x,y))o.push([x,y])}}
    else if(u.mv==="E")for(const a of[-1,1])for(const b of[-1,1]){const ex=u.x+a,ey=u.y+b;if(un(S,ex,ey)||ter(S,ex,ey)==="#")continue;if(go(u.x+2*a,u.y+2*b))o.push([u.x+2*a,u.y+2*b])}
    else for(const[a,b]of D4)if(go(u.x+a,u.y+b))o.push([u.x+a,u.y+b]);
    return o}
  /* 直線：從 (x,y) 往 d 看，遇到高岸或山崖就停；回一路上的棋子、船（近到遠） */
  function ray(S,x,y,d,range,stop){const o=[];for(let k=1;k<=(range||99);k++){const a=x+D4[d][0]*k,b=y+D4[d][1]*k;if(!at(S,a,b))break;const t=ter(S,a,b);if(stop.includes(t))break;const p=any(S,a,b);if(p)o.push({x:a,y:b,k,p})}return o}
  const lined=(S,a,b,stop)=>{if(!a||!b||a.x!==b.x&&a.y!==b.y)return false;const dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);for(let x=a.x+dx,y=a.y+dy;x!==b.x||y!==b.y;x+=dx,y+=dy)if(stop.includes(ter(S,x,y))||un(S,x,y))return false;return true};

  /* ===== 赤壁 sanguo_2 ===== */
  const CB={W:9,H:10,
    map:[".........","~~~~~~~~~","~~~~~~~~~","~~~~~~~~~","~~~~~~~~~","~~~~~~~~~","~~~~~~~~~","~~~~~~~~~",".........","........."],
    /* 三道摺線：魯肅跟它同一直線才摺得動；摺起＝高岸（擋箭、擋船、可以走），再摺一次又變回水道 */
    folds:[{n:"北灘",e:"North bar",c:[[0,2],[1,2],[2,2]],on:0},{n:"中洲",e:"Mid bar",c:[[3,3],[4,3],[5,3]],on:1},{n:"東灘",e:"East bar",c:[[6,3],[7,3],[8,3]],on:0}],
    /* 五級差在「要懂什麼」，不是只砍回合：0 聽書＝一步步帶（只有箭樓）；1 入局＝兩船同時挨打，救哪邊先（加投石、哨船）；2 破陣＝快船走馬步，用蹩腳擋住它，下一回合多一手；
       3 國手＝江心有潮，每回合把那一列的船帶一格，炮架和落點都要先算；4 千秋＝旗艦蒙濕牛皮，光點火燒不動，而且東風只在第 3、6、9 回合起，要算好什麼時候點火、什麼時候放「東風」 */
    lv:[{n:10,hp:3,fold:4,g:1},{n:8,hp:3,fold:3,g:1,cat:1},{n:8,hp:2,fold:3,g:1,cat:1,k:[[1,5]]},{n:8,hp:2,fold:3,g:1,cat:1,tide:[6,1]},{n:9,hp:2,fold:3,g:1,cat:1,wet:1,gust:3}],
    init(l,carry,ov){const L={...this.lv[l],...(ov||{})},T=this.map.join("").split(""),F=cp(this.folds);const S={b:"chibi",l,W:9,H:10,T,F,turn:1,N:L.n,ap:2,end:null,why:"",wind:0,combo:1,foldN:L.fold,wet:L.wet?1:0,gust:L.gust||0,tide:L.tide?{y:L.tide[0],d:L.tide[1]}:null,link:1,fired:0,saved:{},lost:{},used:[],route:"",first:"",carry:carry||null,U:[],B:[],I:[]};
      for(const f of F)if(f.on)for(const[x,y]of f.c)T[y*9+x]="=";
      const c=carry&&carry.side; /* 長坂：0＝先護左渡（百姓）→ 北船離岸近一格；1＝先救右路（阿斗）→ 魯肅多一次摺岸 */
      if(c===1)S.foldN++;
      S.U.push({id:"zy",s:"r",mv:"R",x:4,y:7,hp:2},{id:"ls",s:"r",mv:"N",x:4,y:9,hp:2},{id:"hg",s:"r",mv:"C",x:1,y:c===0?4:3,hp:2,wait:1});
      S.B.push({id:"o1",s:"r",t:"own",x:4,y:7,hp:3},{id:"o2",s:"r",t:"own",x:2,y:7,hp:2},{id:"nb",s:"r",t:"north",x:1,y:c===0?4:3,hp:L.hp},{id:"sb",s:"r",t:"south",x:7,y:4,hp:L.hp,wait:1});
      for(let x=2;x<=6;x++)S.B.push({id:"c"+x,s:"b",t:x===3?"flag":"chain",x,y:1,hp:9});
      if(L.g)S.B.push({id:"g1",s:"b",t:"guard",x:7,y:2,hp:9});
      (L.k||[]).forEach((q,n)=>S.B.push({id:"k"+(n+1),s:"b",t:"skiff",x:q[0],y:q[1],hp:1}));
      S.U.push({id:"e1",s:"b",mv:"arrow",x:1,y:0,hp:9});if(L.cat)S.U.push({id:"e2",s:"b",mv:"stone",x:7,y:0,hp:9});
      this.plan(S);return S},
    range:5,
    /* 敵軍預告：箭樓（車線）、投石（炮，要隔一個炮架）在北岸左右移，快船（馬）會被蹩腳。只看盤面，沒有亂數 */
    plan(S){S.I=[];const pr={e1:["nb","sb","o1","o2"],e2:["sb","nb","o1","o2"]};
      for(const e of S.U){if(e.s!=="b"||e.hp<1)continue;let best=null;
        for(const id of pr[e.id]){const b=bid(S,id);if(!b||S.saved[id]&&b.y>=6)continue;const o=S.U.find(z=>z!==e&&z.s==="b"&&z.x===b.x&&z.y===0);if(o)continue;const h=this.hit(S,{...e,x:b.x});if(h&&h.p.id===id){best=b;break}}
        if(best)e.x=best.x;S.I.push({id:e.id,t:e.mv,x:e.x,y:0})}
      for(const k of S.B){if(k.t!=="skiff"||k.fire)continue;let g=null,w=null,wd=99;const T=["zy","ls","hg"].map(i=>uid(S,i)).filter(Boolean);
        for(const[a,b]of D4){const lx=k.x+a,ly=k.y+b;if(!at(S,lx,ly)||any(S,lx,ly)||dry(ter(S,lx,ly)))continue;for(const s of[-1,1]){const x=k.x+2*a+(a?0:s),y=k.y+2*b+(b?0:s);if(!at(S,x,y)||dry(ter(S,x,y)))continue;const b2=shp(S,x,y);
          if(b2&&b2.s==="r"){if(!(S.saved[b2.id]&&y>=6)&&(!g||b2.hp<g.hp))g={x,y,hp:b2.hp,a,b}}else if(!b2){const q=Math.min(...T.map(u=>Math.abs(u.x-x)+Math.abs(u.y-y)));if(q<wd){wd=q;w={x,y,a,b}}}}}
        const z=g||w;if(z)S.I.push({id:k.id,t:"skiff",x:z.x,y:z.y,a:z.a,b:z.b})}},
    hit(S,e){const r=ray(S,e.x,e.y,2,this.range,"=#");return e.mv==="arrow"?r[0]&&(r[0].p.s==="r"?r[0]:null):r[1]&&(r[1].p.s==="r"?r[1]:null)},
    /* 現在這個盤面，敵軍下一手會打到什麼（畫威脅線用） */
    threats(S){return S.I.map(i=>{if(i.t==="skiff"){const k=bid(S,i.id);if(!k||k.fire)return null;const bl=!!any(S,k.x+i.a,k.y+i.b)||dry(ter(S,k.x+i.a,k.y+i.b)),t=shp(S,i.x,i.y);return{id:i.id,t:"skiff",from:[k.x,k.y],to:[i.x,i.y],leg:[k.x+i.a,k.y+i.b],blocked:bl,hit:!bl&&t&&t.s==="r"?t.id:null}}
      const e=uid(S,i.id);if(!e)return null;const h=this.hit(S,e),r=ray(S,e.x,0,2,this.range,"=#");let y=0;while(y<this.range&&!"=#".includes(ter(S,e.x,y+1)))y++;const f=e.mv==="arrow"?r[0]:r[1];return{id:i.id,t:i.t,from:[e.x,0],to:[e.x,h?h.y:f?f.y:y],mount:e.mv==="stone"&&r[0]?[r[0].x,r[0].y]:null,hit:h?h.p.id:null,blocked:!h}}).filter(Boolean)},
    /* 周瑜「連舟」：跟周瑜同一直線（橫或直）、中間沒有敵船或高岸的我方船一起動 1～3 格 */
    linkSet(S,ax){const z=uid(S,"zy"),o=[],m=shp(S,z.x,z.y);if(m)o.push(m);for(const d of ax?[0,2]:[1,3])for(let k=1;k<9;k++){const x=z.x+D4[d][0]*k,y=z.y+D4[d][1]*k;if(!at(S,x,y)||"=#".includes(ter(S,x,y)))break;const b=shp(S,x,y);if(b){if(b.s!=="r")break;if(!b.fire)o.push(b)}}return o},
    linkGo(S,ax,d,n,ev){const set=this.linkSet(S,ax);let moved=0;for(let k=0;k<n;k++){const V=set.filter(b=>S.B.includes(b)).sort((a,b)=>(b.x-a.x)*D4[d][0]+(b.y-a.y)*D4[d][1]);for(const b of V){const x=b.x+D4[d][0],y=b.y+D4[d][1];if(!at(S,x,y)||dry(ter(S,x,y)))continue;const o=shp(S,x,y);
          if(o){if(o.s==="b"&&b.id==="sb"&&!b.wait&&!un(S,b.x,b.y)&&!o.fire){ev.push({t:"ram",id:b.id,x,y});S.B.splice(S.B.indexOf(b),1);S.oilUsed=1;this.ignite(S,o,ev,"ram");moved=1}continue}
          const u=un(S,b.x,b.y);ev.push({t:"sail",id:b.id,u:u?u.id:null,from:[b.x,b.y],to:[x,y],k});b.x=x;b.y=y;if(u){u.x=x;u.y=y}moved=1}}
      return moved},
    ignite(S,o,ev,by){if(o.t==="flag"&&S.wet&&by!=="wind"){ev.push({t:"wet",id:o.id,x:o.x,y:o.y});return}o.fire=1;ev.push({t:"ignite",id:o.id,x:o.x,y:o.y,by});if(by!=="spread"&&by!=="wind"){if(!S.route)S.route=by;if(!S.used.includes(by))S.used.push(by)}if(o.t==="flag"){S.end="win";S.why=S.route||by}},
    /* 潮：那一列沒靠岸的船（敵我都算、含船上的人）順流一格；前面有東西就不動。先動下游的 */
    drift(S,ev){const t=S.tide;if(!t)return;const dx=D4[t.d][0],L=S.B.filter(b=>b.y===t.y&&!b.fire).sort((a,b)=>(b.x-a.x)*dx);for(const b of L){const x=b.x+dx;if(!at(S,x,b.y)||dry(ter(S,x,b.y))||shp(S,x,b.y))continue;const u=un(S,b.x,b.y);ev.push({t:"sail",id:b.id,u:u?u.id:null,from:[b.x,b.y],to:[x,b.y],k:9,tide:1});b.x=x;if(u)u.x=x}},
    /* 接應、靠岸：每次操作完重算 */
    settle(S,ev){for(const id of["nb","sb"]){const b=bid(S,id);if(!b)continue;const near=["zy","ls"].some(i=>{const u=uid(S,i);return u&&Math.abs(u.x-b.x)+Math.abs(u.y-b.y)<=1});
        if(id==="nb"){const h=uid(S,"hg");if(h&&h.wait&&near){h.wait=0;ev.push({t:"join",id:"hg",x:b.x,y:b.y})}}else if(b.wait&&near){b.wait=0;ev.push({t:"join",id:"sb",x:b.x,y:b.y})}
        if(b.y>=6&&!S.saved[id]){S.saved[id]=S.turn;if(!S.first)S.first=id;ev.push({t:"saved",id,x:b.x,y:b.y})}}},
    acts(S){const o=[];for(const u of S.U)if(u.s==="r"&&u.hp>0&&!(u.wait))for(const[x,y]of moves(S,u))o.push({k:"mv",u:u.id,x,y});
      if(uid(S,"zy")&&S.link)for(const ax of[0,1])if(this.linkSet(S,ax).length)for(let d=0;d<4;d++){let pv="";for(const n of[1,2,3]){const Z=cp(S),ev=[];if(this.linkGo(Z,ax,d,n,ev)&&(n===1||this.sig(Z)!==pv))o.push({k:"link",u:"zy",ax,d,n});pv=this.sig(Z)}}
      const l=uid(S,"ls");if(l&&S.foldN>0)S.F.forEach((f,i)=>{if(this.canFold(S,i))o.push({k:"fold",u:"ls",i})});
      const h=uid(S,"hg");if(h&&!h.wait&&!S.fired)for(const t of this.shots(S))o.push({k:"shot",u:"hg",x:t.x,y:t.y});
      if(S.combo&&this.windOk(S)&&lined(S,uid(S,"zy"),l,"#")&&S.B.some(b=>b.fire))o.push({k:"wind",u:"zy"});
      return o},
    sig:S=>S.B.map(b=>b.id+b.x+b.y+b.fire).join(),
    canFold(S,i){const l=uid(S,"ls"),f=S.F[i];return !!l&&f.c.some(([x,y])=>x===l.x||y===l.y)&&!f.c.some(([x,y])=>any(S,x,y))},
    /* 黃蓋火箭＝炮：上下左右，隔剛好一個炮架打到的敵船 */
    shots(S){const h=uid(S,"hg"),o=[];if(!h)return o;for(let d=0;d<4;d++){const r=ray(S,h.x,h.y,d,0,"=#");if(r[1]&&r[1].p.s==="b"&&shp(S,r[1].x,r[1].y)&&!r[1].p.fire)o.push(r[1])}return o},
    apply(S,a,ev){if(a.k==="mv"){const u=uid(S,a.u);ev.push({t:"move",id:u.id,from:[u.x,u.y],to:[a.x,a.y]});u.x=a.x;u.y=a.y}
      else if(a.k==="link"){S.link=0;ev.push({t:"skill",id:"zy",s:"link"});this.linkGo(S,a.ax,a.d,a.n,ev)}
      else if(a.k==="fold"){S.foldN--;const f=S.F[a.i];f.on=f.on?0:1;for(const[x,y]of f.c)S.T[ci(S,x,y)]=f.on?"=":"~";ev.push({t:"skill",id:"ls",s:"fold"},{t:"fold",i:a.i,on:f.on,c:f.c})}
      else if(a.k==="shot"){S.fired=1;ev.push({t:"skill",id:"hg",s:"shot"},{t:"arrow",from:[uid(S,"hg").x,uid(S,"hg").y],to:[a.x,a.y]});this.ignite(S,shp(S,a.x,a.y),ev,"shot")}
      else if(a.k==="wind"){S.combo=0;ev.push({t:"skill",id:"zy",s:"wind"},{t:"skill",id:"ls",s:"wind"});this.spread(S,ev,"wind")}
      this.settle(S,ev)},
    /* 千秋：東風有節奏，三回合來一次，先寫在畫面上 */
    windOk:S=>!S.gust||S.turn%S.gust===0,
    /* 東南風：火往西、往北燒到緊鄰的敵船（連環船） */
    spread(S,ev,by){const F=S.B.filter(b=>b.fire&&b.s==="b");for(const b of F)for(const[a,c]of[[-1,0],[0,-1]]){const o=shp(S,b.x+a,b.y+c);if(o&&!o.fire&&o.s==="b"&&!S.end){this.ignite(S,o,ev,by||"spread")}else if(o&&o.s==="r"&&!o.fire)this.hurt(S,o,1,ev,"fire")}},
    hurt(S,b,n,ev,by){b.hp-=n;const u=un(S,b.x,b.y);ev.push({t:"hurt",id:b.id,x:b.x,y:b.y,hp:b.hp,by});if(b.hp>0)return;S.B.splice(S.B.indexOf(b),1);ev.push({t:"sink",id:b.id,x:b.x,y:b.y});if(b.id==="nb"||b.id==="sb")S.lost[b.id]=S.turn;
      if(u){u.hp=0;ev.push({t:"down",id:u.id});if(u.id!=="hg"){S.end="lose";S.why="hero"}}},
    foe(S,ev){for(const i of cp(S.I)){if(S.end)break;if(i.t==="skiff"){const k=bid(S,i.id);if(!k||k.fire)continue;const lx=k.x+i.a,ly=k.y+i.b;if(any(S,lx,ly)||dry(ter(S,lx,ly))){S.bonus=1;ev.push({t:"legged",id:k.id,x:lx,y:ly});continue}const t=shp(S,i.x,i.y);if(t){if(t.s==="r"&&t!==k){ev.push({t:"strike",id:k.id,from:[k.x,k.y],to:[i.x,i.y]});this.hurt(S,t,1,ev,"skiff")}}else if(!dry(ter(S,i.x,i.y))){ev.push({t:"sail",id:k.id,u:null,from:[k.x,k.y],to:[i.x,i.y],k:0});k.x=i.x;k.y=i.y}continue}
        const e=uid(S,i.id);if(!e)continue;const h=this.hit(S,e);ev.push({t:"shoot",id:i.id,w:i.t,from:[e.x,0],to:h?[h.x,h.y]:null});if(h){const b=shp(S,h.x,h.y);if(b)this.hurt(S,b,1,ev,i.t)}}
      if(!S.end)this.spread(S,ev);
      if(!S.end)this.drift(S,ev);
      for(const b of S.B.slice())if(b.fire&&!S.end&&++b.fire>3){S.B.splice(S.B.indexOf(b),1);ev.push({t:"sink",id:b.id,x:b.x,y:b.y})}
      if(!S.end&&!bid(S,"nb")&&!bid(S,"sb")&&!S.route){S.end="lose";S.why="boats"}
      S.link=1},
    /* 三段：0 救援（還沒有人接上）、1 調陣（有人、有火，還沒有打得到的位置）、2 決勝（這一手就能點火或取勝） */
    stage(S){const A=this.acts(S);if(S.B.some(b=>b.fire&&b.s==="b"))return 2;const nb=bid(S,"nb"),sb=bid(S,"sb"),h=uid(S,"hg");if(!(h&&!h.wait)&&!(sb&&!sb.wait))return 0;if(A.some(a=>a.k==="shot"))return 2;return 1},
    grade(S){return S.end!=="win"?0:1+(bid(S,"nb")&&S.saved.nb?1:0)+(S.saved.sb&&!S.lost.sb?1:0)},
    /* 戰報：只寫真的發生的。火油船撞出去就用掉了（oil＝手上還有火油）；救回過又沉了不算救回 */
    out(S){return{first:S.first||(S.route==="ram"?"sb":"nb"),route:S.route,used:S.used.slice(),nb:bid(S,"nb")?S.saved.nb?"saved":"river":"lost",sb:S.oilUsed?"used":bid(S,"sb")?S.saved.sb?"saved":"river":"lost",sbSaved:!!S.saved.sb&&!S.lost.sb,hg:!!uid(S,"hg")&&!uid(S,"hg").wait,oil:!!(bid(S,"sb")&&S.saved.sb),wind:S.combo?0:1}},
    /* 已經燒不到旗艦：沒有火、火箭和火油船都沒了；或蒙著濕牛皮而東風用掉了 */
    stuck:S=>!S.end&&(S.wet&&!S.combo||!S.B.some(b=>b.fire&&b.s==="b")&&(!!S.fired||!uid(S,"hg"))&&!bid(S,"sb"))};

  const M={chibi:CB};
  const mod=S=>M[S.b];
  const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
  return{M,D4,clv,
    init:(b,l,carry,ov)=>M[b].init(clv(l),carry||null,ov),
    acts:S=>S.end||S.ap<1?[]:mod(S).acts(S),
    threats:S=>mod(S).threats(S),
    /* 一次操作：不合法就原封不動退回，不扣行動 */
    act(S,a){if(S.end||S.ap<1||!mod(S).acts(S).some(z=>same(z,a)))return{accepted:false,before:S,after:S,ev:[]};const Z=cp(S),ev=[];mod(S).apply(Z,a,ev);Z.ap--;if(Z.end)ev.push({t:"end",r:Z.end,why:Z.why});return{accepted:true,before:S,after:Z,ev}},
    end(S){if(S.end)return{accepted:false,before:S,after:S,ev:[]};const Z=cp(S),ev=[{t:"foe"}];mod(Z).foe(Z,ev);if(!Z.end&&Z.turn>=Z.N){Z.end="lose";Z.why="time"}if(!Z.end){Z.turn++;Z.ap=2+(Z.bonus?1:0);Z.bonus=0;mod(Z).plan(Z);ev.push({t:"plan"})}else ev.push({t:"end",r:Z.end,why:Z.why});return{accepted:true,before:S,after:Z,ev}},
    grade:S=>mod(S).grade(S),windOk:S=>!mod(S).windOk||mod(S).windOk(S),stage:S=>S.end?2:mod(S).stage(S),out:S=>mod(S).out(S),
    linkSet:(S,ax)=>S.b==="chibi"?CB.linkSet(S,ax):[],un,shp,ter,any,cp,moves,ray,lined,at,dry,ci,uid,bid,walk,
    /* 「識風」：假設現在就結束回合，再下一手敵軍會做什麼（赤壁南線帶到定軍山的本事） */
    peek(S){if(S.end)return[];const Z=this.end(S).after;return Z.end?[]:mod(Z).threats(Z)}}
})();
if(typeof module!=="undefined"&&module.exports)module.exports=YW;
