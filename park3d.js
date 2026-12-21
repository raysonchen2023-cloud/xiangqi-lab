/* ASTRA-SALON-13 • 獨立棋席。只在寫實庭園建立，所有長度以棋盤格距為單位。 */
(function(W){
'use strict';
const designs={"classic":[0,"stone","slab","drum","hex",6574148,11572834,15330541,16732450,0.72,0.45],"qin":[7.9,"post","panel","square","dou",2627352,9987897,5452839,16758595,0.31,0.46],"han":[0,"waist","screen","drum","dish",6888976,14394197,4465188,16760661,0.28,0.5],"sanguo":[0,"trestle","camp","fold","fire",4797481,6906972,7164225,16153890,0.66,0.46],"weijin":[0,"cane","cane","cane","paper",6701351,12161870,11320996,16772564,0.57,0.54],"nanbei":[0,"lotus","panel","lotus","stone",6575940,13151353,12900020,16768138,0.81,0.49],"sui":[7.8,"post","rail","square","hex",5711894,11372629,16052189,16759644,0.45,0.48],"tang":[0,"waist","screen","drum","silk",7347731,14988892,16113066,16737060,0.28,0.55],"wudai":[7.7,"slim","screen","drum","paper",2826524,11314841,1840404,16771780,0.4,0.51],"song":[7.7,"slim","rail","drum","tower",5321761,10138536,11719893,16773076,0.54,0.56],"yuan":[0,"china","screen","drum","silk",3154204,3495814,15724520,16773078,0.21,0.47],"ming":[7.9,"post","rail","drum","tower",7879708,6762518,15855075,16736050,0.38,0.5],"qing":[0,"waist","throne","drum","double",3740956,14792801,14544365,16731182,0.28,0.46]};
const PI=Math.PI,TWO=2*PI;
function board(g,w,h,image,river){
  const u=w/10.4;
  g.save();g.drawImage(image,0,0,w,h);
  g.translate(1.2*u,1.2*u);g.scale(u,u);
  g.lineCap='round';g.lineJoin='round';
  const line=(x,y,a,b)=>{g.moveTo(x,y);g.lineTo(a,b)};
  // 9 路 10 線，正中留河。細亮邊模擬陰刻。
  for(let pass=0;pass<2;pass++){
    g.save();if(!pass)g.translate(.009,.014);
    g.strokeStyle=pass?'#351806':'rgba(255,246,200,.68)';
    g.lineWidth=.055;g.strokeRect(-.16,-.16,8.32,9.32);
    g.lineWidth=.042;g.beginPath();
    for(let r=0;r<10;r++)line(0,r,8,r);
    for(let c=0;c<=8;c++)if(c===0||c===8)line(c,0,c,9);else{line(c,0,c,4);line(c,5,c,9)}
    for(let r of [0,7]){line(3,r,5,r+2);line(5,r,3,r+2)}
    g.stroke();g.beginPath();g.lineWidth=.036;
    for(let r of [2,3,6,7])for(let c of r===2||r===7?[1,7]:[0,2,4,6,8])for(let a of [-1,1])for(let b of [-1,1]){
      if(c+a<0||c+a>8)continue;
      let x=c+.084*a,y=r+.084*b;g.moveTo(x+a*.173,y);g.lineTo(x,y);g.lineTo(x,y+b*.173)
    }
    g.stroke();g.restore()
  }
  // 楚河漢界跟平面棋盤同一套（06-cpu.js parkRiver）：平面座標 x 40～520、y 280～340（格距 60）＝這裡的 0～800、400～500（格距 100）。
  // 有朝代字圖（RIVER_IMG）或朝代字形（riverGlyphs）＝river.src，整格貼上；還沒載好先留白，載好由 park3d 的 salonRiver 呼叫 updateBoard 重畫。
  // 經典（或沒拿到 river）＝平面的原字樣：serif 900、28/60 格、「楚 河」「漢 界」照 flip 對調，基線在 py(4.5)+10
  g.scale(.01,.01);
  if(river&&river.src){if(river.im&&river.im.naturalWidth)g.drawImage(river.im,0,400,800,100)}
  else{
    g.font='900 46.67px "Noto Serif TC","Songti TC","SimSun",serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=river&&river.grid||'#3f1c0c';
    const f=!!(river&&river.flip);g.fillText(f?'漢 界':'楚 河',200,466.67);g.fillText(f?'楚 河':'漢 界',600,466.67)
  }
  g.restore()
}
function create({T,Kit,sc,era,load,FL=-6.6,SY=-2.7,BZ=-12.6,TR=21,infos=[],bills=[],fades=[],onBoard}){
  const [half,base,back,seat,light,frame,metal,ceramic,amber,rough,rim]=designs[era];
  const root=new T.Group();root.name='real-salon-'+era;sc.add(root);
  let disposed=false,boardImage=null,blink=[],images={},texs=[],used=new Set();
  const prefix='data/park3d-real/'+era+'/';
  const mat=(color,roughness=.55,metalness=0,extra={})=>{
    let m=new T.MeshStandardMaterial({color,roughness,metalness,...extra});used.add(m);return m
  };
  function surface(name,color,r,grain=0,repeat=1){
    let m=mat(color,r);(images[name]??=[]).push(im=>{
      let t=new T.Texture(im);texs.push(t);t.name=era+'/'+name;
      if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;
      t.anisotropy=4;
      if(repeat!==1){t.wrapS=T.MirroredRepeatWrapping;t.repeat.x=repeat}
      t.needsUpdate=true;m.map=t;m.color.setHex(0xffffff);
      if(grain){m.bumpMap=t;m.bumpScale=grain}
      m.needsUpdate=true
    });return m
  }
  const top=surface('table',frame,rough,.018),wood=surface('wood',frame,.43,.013),
    silk=surface('silk',0x634533,.84,.024,2),glaze=surface('glaze',ceramic,.3,.008),
    stone=surface('stone',0x998f7d,.86,.04),band=surface('glaze',ceramic,.42,.018,8),
    edge=mat(metal,.32,.44),clay=mat(ceramic,.23),tea=mat(({song:0xece5c4,wudai:0xdfd6b5,tang:0x818633,yuan:0xd0ae84,ming:0x858939,qing:0x963116})[era]||0x74330c,.15),
    screen=surface('screen',frame,.49,.009),stool=surface('seat',frame,.44,.012),
    lamp=surface('lamp',amber,.52),cupM=surface('cup',ceramic,.28,.006),foam=mat(0xfff7d8,.6),
    lightM=mat(amber,.45,0,{emissive:amber,emissiveIntensity:.56});
  // 微曲液面反光。使用視向與法線，環境光不依賴外加 HDR。
  tea.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <output_fragment>',[
      'vec3 teaRay = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);',
      'float teaSky = smoothstep(-0.2,0.92,teaRay.y);',
      'float teaShine = pow(max(0.,dot(teaRay,normalize(vec3(-.39,.49,-.79)))),24.0);',
      'float teaBand = smoothstep(.31,.44,teaRay.y)*(1.0-smoothstep(.44,.59,teaRay.y));',
      'float teaFresh = 1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.);',
      'outgoingLight=outgoingLight*(.55+.40*teaSky)+vec3(.82,.90,1.)*(.006*teaSky+.023*teaBand+.056*teaShine+.071*teaFresh*teaFresh);',
      '#include <output_fragment>'
    ].join('\n'))
  };
  lamp.emissive.setHex(amber);lamp.emissiveIntensity=.21;
  const stony=base==='stone'||base==='lotus',body=stony?stone:base==='china'?glaze:wood;
  const K=new Kit(),flat=[-PI/2,0,0];
  const add=(m,g,x,y,z,rot)=>K.add(g,m,[x,y,z],rot);
  const box=(m,x,y,z,w,h,d,rot)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,rot);
  const cyl=(m,x,y,z,r,h,r2=r,n=24,open=false)=>add(m,new T.CylinderGeometry(r,r2,h,n,1,open),x,y,z);
  const ring=(m,x,y,z,r,wire,n=32)=>add(m,new T.TorusGeometry(r,wire,6,n),x,y,z,flat);
  const lathe=(m,x,y,z,p,n=36)=>add(m,new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),n),x,y,z);
  const ball=(m,x,y,z,rx,ry,rz,rot)=>add(m,new T.SphereGeometry(1,12,8).scale(rx,ry,rz),x,y,z,rot);
  function pipe(m,a,b,r,n=10){
    let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),d=v.length();
    let g=new T.CylinderGeometry(r,r,d,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));add(m,g,...p.lerp(q,.5).toArray())
  }
  function arc(m,ps,r){
    add(m,new T.TubeGeometry(new T.CatmullRomCurve3(ps.map(p=>new T.Vector3(...p))),22,r,8,false),0,0,0)
  }
  function group(key){
    const o=new T.Group();o.name=key;K.build(o);o.children.forEach(m=>{m.userData.pkSalon=true;if(key!=='curb'&&key!=='frame'){m.userData.info=key;infos.push(m)}});root.add(o);K.at()
  }
  const gradients={};
  function glow(x,y,z,rx,rz,opacity,lit=false){
    let t=gradients[+lit];
    if(!t){let c=document.createElement('canvas');c.width=c.height=96;let g=c.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,48);
      r.addColorStop(0,'white');r.addColorStop(.48,lit?'rgba(255,255,255,.23)':'rgba(255,255,255,.68)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,96,96);
      t=gradients[+lit]=new T.CanvasTexture(c);texs.push(t)
    }
    const cfg={transparent:true,map:t,depthWrite:false,opacity,toneMapped:false};
    let o=lit?new T.Sprite(new T.SpriteMaterial({...cfg,color:amber,blending:T.AdditiveBlending})):new T.Mesh(new T.PlaneGeometry(2*rx,2*rz),new T.MeshBasicMaterial({...cfg,color:0x180f0c,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    if(lit){o.scale.set(rx,rz,1);blink.push([o,opacity])}else o.rotation.x=-PI/2;
    o.position.set(x,y,z);o.userData.pkSalon=true;root.add(o)
  }
  const pair=[-1,1];
  // 緊貼棋盤四邊的接觸陰影，無需打開即時陰影。
  const ao=new T.BufferGeometry(),ps=[],cs=[];
  for(let i=0;i<4;i++){
    let a=[[-1,-1],[-1,1],[1,1],[1,-1]],v=(j,d)=>{
      let [x,z]=a[Math.floor(j)%4],[nx,nz]=a[(Math.floor(j)+1)%4],f=j%1;
      let X=(x+(nx-x)*f)*(5.5+d),Z=(z+(nz-z)*f)*(6+d),k=half?1:Math.min(1,8.18/Math.hypot(X,Z));
      ps.push(X*k,.009,Z*k);cs.push(1,1,1,d?0:.57)
    };
    for(let j=0;j<16;j++){const l=i+j/16,r=i+(j+1)/16;v(l,0);v(l,.33);v(r,0);v(r,0);v(l,.33);v(r,.33)}
  }
  ao.setAttribute('position',new T.Float32BufferAttribute(ps,3));ao.setAttribute('color',new T.Float32BufferAttribute(cs,4));
  const under=new T.Mesh(ao,new T.MeshBasicMaterial({color:0x201208,transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide}));
  under.userData.pkSalon=true;root.add(under);
  // 整張桌面按方、圓分別貼合。桌下零件全部落到平台的 FL。
  if(half){
    let h=half,s=base==='slim'?.62:.82,l=h-.93;
    add(top,new T.PlaneGeometry(h*2,h*2),0,0,0,flat);
    box(wood,0,-s/2-.004,0,h*2,s,h*2);
    box(edge,0,-s+.03,0,h*2+.032,.052,h*2+.032);
    box(wood,0,-s-.18,0,2*h-.48,.32,2*h-.48);
    for(let a of pair){
      for(let i=0;i<2;i++){
        K.at(0,0,0,i*PI/2);
        box(wood,0,-s-.61,a*l,2*l,.76,.31);
        box(edge,0,-s-.95,a*l,2*l,.068,.36);
        box(wood,0,FL+1.29,a*l,2*l,.26,.29);
        for(let b of pair)box(wood,b*(l-1.14),-s-1.15,a*l,2,.32,.33,[0,0,b*.6]);
      }
      K.at();
      for(let b of pair){
        let w=base==='slim'?.61:era==='qin'?1.08:.85;
        box(wood,a*l,(FL-s)/2,b*l,w,-FL-s,w);
        box(edge,a*l,FL+.27,b*l,w+.06,.53,w+.06);
        box(edge,a*l,-s-.45,b*l,w+.06,.097,w+.06);
        glow(a*l,FL+.034,b*l,1.35,1.35,.55)
      }
    }
  }else{
    add(top,new T.CircleGeometry(8.2,96),0,0,0,flat);
    cyl(stony?stone:wood,0,-.46,0,8.2,.92,8.17,96,true);
    add(body,new T.CircleGeometry(8.17,72),0,-.92,0,[PI/2,0,0]);
    for(let y of [-.08,-.82])ring(stony?stone:edge,0,y,0,8.17,.069,80);
    if(base==='cane'||base==='trestle'){
      for(let i=0;i<(base==='cane'?8:4);i++){
        K.at(0,0,0,(i+.5)*TWO/(base==='cane'?8:4));
        if(base==='cane'){
          for(let j of pair){cyl(wood,j*.27,(FL-.9)/2,5.95,.265,-FL-.9);for(let y of [-1.18,-2,-4.7,FL+.34])ring(edge,j*.27,y,5.95,.26,.035,12)}
        }else{
          box(wood,0,(FL-.9)/2,5.72,1.21,-FL-.9,1.34);
          box(edge,0,FL+.48,5.72,1.26,.77,1.39);
          pipe(wood,[0,-1,1.9],[0,FL+1,5.68],.36,6)
        }
      }
      K.at();ring(wood,0,-1,0,6,.3,48);ring(base==='cane'?wood:edge,0,FL+1.22,0,5.95,.21,48);
      if(base==='trestle')for(let i=0;i<32;i++){let t=i*PI/16;ball(edge,8.18*Math.sin(t),-.44,8.18*Math.cos(t),.125,.125,.125)}
    }else{
      const drum=base==='china',r=stony?4.6:drum?4.1:3.15;
      lathe(body,0,0,0,drum?[[3.6,FL],[3.8,FL+.4],[4.56,FL+1.2],[5.11,-3.64],[4.9,-2.38],[4.25,-1.49],[4.22,-.9]]:
        [[r,FL],[r,FL+.5],[r*.88,FL+.75],[r*.82,FL+1],[r*.55,FL+1.48],[r*.5,-3],[r*.64,-2.74],[r*.85,-2.52],[4.7,-2.14],[6.8,-1.7],[7.86,-1.4],[7.86,-.9]],56);
      for(let [y,d] of [[FL+.46,drum?3.83:r],[-1.42,drum?4.23:7.82]])ring(stony?stone:edge,0,y,0,d,.114,56);
      if(base!=='stone')cyl(band,0,-1.22,0,7.92,.54,7.92,72,true);
      if(base==='lotus')for(let i=0;i<20;i++){let t=i*PI/10;ball(stone,4.65*Math.sin(t),-2.1,4.65*Math.cos(t),.68,.35,1.5,[.17,t,0,'YXZ'])}
    }
  }
  glow(0,FL+.022,0,10.7,10.7,.49);group('table');
  // 盤框側面雙層細線腳，避開原棋盤面與投影座標。
  for(let y of [.104,.467])box(edge,0,y,0,10.934,.029,11.934);
  group('frame');
  // 席面和靠背。榻後緣留出原來的對弈者、棋局標註和鏡頭通道。
  const chair=back==='horseshoe'||back==='throne',u=chair?3.39:back==='camp'?4.76:6.36,bz=BZ-.24,H=back==='throne'?5.91:back==='panel'?4.63:back==='slab'?2.96:3.65;
  const supports=era==='nanbei'?stone:wood;
  for(let a of pair){
    for(let b of pair){
      const x=a*(u-.56),z=bz+1.63*b;
      if(back==='camp')pipe(wood,[x,FL,z],[x,SY-.2,bz-b*1.63],.26,8);
      else{
        box(supports,x,(FL+SY)/2,z,.55,SY-FL,.55);
        box(edge,x,FL+.21,z,.58,.36,.58)
      }
      glow(x,FL+.025,z,.91,.94,.56)
    }
    if(back!=='camp'){
      box(supports,a*(u-.56),SY+H*.5-.16,bz-1.97,.47,H+.66,.48);
      if(back!=='slab'){
        box(supports,a*(u-.56),SY+.79,bz+1.39,.35,1.86,.35);
        box(supports,a*(u-.56),SY+1.68,bz-.16,.55,.33,3.81);
        box(edge,a*(u-.56),SY+1.46,bz+1.39,.4,.16,.4)
      }
    }
  }
  box(supports,0,SY-.58,bz,2*u,.62,4.36);
  if(era==='tang')for(let a of pair){
    cylAtBolster(a)
  }
  function cylAtBolster(a){
    let x=a*(u-1.39);
    add(stool,new T.CylinderGeometry(.63,.63,3.29,28),x,SY+.63,bz,[PI/2,0,0]);
    for(let j of pair)add(edge,new T.TorusGeometry(.63,.053,6,28),x,SY+.63,bz+j*1.54)
  }
  box(edge,0,SY-.34,bz,2*u+.06,.077,4.4);
  box(era==='nanbei'?screen:silk,0,SY-.13,bz+.1,2*u-.84,.26,3.64);
  for(let a of pair)pipe(edge,[-u+.41,SY-.115,bz+.1+a*1.81],[u-.41,SY-.115,bz+.1+a*1.81],.036);
  if(back==='horseshoe'){
    arc(wood,[[-u+.56,SY+1.7,bz+.94],[-u+.48,SY+H,bz-1.94],[0,SY+H+.33,bz-2.12],[u-.48,SY+H,bz-1.94],[u-.56,SY+1.7,bz+.94]],.24);
    box(wood,0,SY+H*.5,bz-1.96,1.74,H+.43,.36);
    box(silk,0,SY+H*.54,bz-1.77,1.31,H-.42,.082)
  }else if(back!=='camp'){
    box(supports,0,SY+H,bz-1.97,2*u+.28,.48,.6);
    if(back==='rail'||back==='cane'||back==='slab'){
      for(let j=-5;j<=5;j++){
        if(back==='cane')cyl(wood,j*(u-1.34)/5,SY+H*.5,bz-1.97,.142,H,.142,8);
        else box(wood,j*(u-1.34)/5,SY+H*.5,bz-1.97,back==='slab'?.79:.35,H,.3)
      }
      box(wood,0,SY+.46,bz-1.97,2*u-.8,.44,.56)
    }else{
      box(supports,0,SY+H*.5,bz-1.94,2*u-1.29,H,.27);
      box(screen,0,SY+H*.52,bz-1.76,2*u-1.97,H-.73,.15);
      for(let a of pair)box(edge,0,SY+H*.52+a*(H-.73)/2,bz-1.68,2*u-1.91,.079,.061);
      if(back==='throne')for(let j=-1;j<=1;j++)ball(edge,j*2.1,SY+H+.22,bz-1.97,.41,.32,.26)
    }
  }else pipe(wood,[-u+.56,FL+.74,bz],[u-.56,FL+.74,bz],.23);
  glow(0,FL+.033,bz,u*1.33,3.82,.47);group('bench');
  for(let a of pair){
    let x=a*14.5,z=-a*1.5,h=SY-FL;
    K.at(x,FL,z,a*.24);
    if(seat==='fold'){
      for(let b of pair){
        for(let j of pair)pipe(wood,[b*(1.58+j*.13),0,j*1.83],[b*(1.58+j*.13),h-.14,-j*1.83],.19);
        ball(edge,b*1.84,h/2,0,.118,.233,.233);
        pipe(wood,[-1.98,h-.14,1.83*b],[1.98,h-.14,1.83*b],.23)
      }
      box(stool,0,h-.15,0,3.11,.164,3.64)
    }else if(seat==='square'){
      box(wood,0,h-.34,0,4.15,.44,4.15);
      box(edge,0,h-.56,0,4.18,.06,4.18);
      box(stool,0,h-.11,0,3.76,.22,3.76);
      for(let b of pair){
        box(wood,0,1.12,1.5*b,3.17,.23,.23);
        box(wood,b*1.5,1.12,0,.23,.23,3.17);
        for(let c of pair){box(wood,c*1.5,(h-.43)/2,1.5*b,.46,h-.43,.46);box(edge,c*1.5,.14,1.5*b,.51,.28,.51)}
      }
    }else{
      const m=stool;
      lathe(m,0,0,0,[[1.78,0],[1.88,.22],[1.69,.44],[1.84,.8],[2.1,h*.49],[1.94,h-.97],[1.71,h-.63],[1.84,h-.37],[1.88,h-.15]],32);
      cyl(m,0,h-.176,0,1.91,.26);
      cyl(stool,0,h-.055,0,1.74,.11);
      for(let yy of [.29,h-.36])ring(stony?stone:edge,0,yy,0,1.86,.086);
      if(seat==='cane'||seat==='lotus')for(let j=0;j<14;j++){
        let t=j*PI/7;ball(m,1.92*Math.sin(t),h*.47,1.92*Math.cos(t),seat==='lotus'?.4:.17,h*.37,.23,[0,t,0])
      }
    }
    glow(x,FL+.029,z,3.45,3.45,.53)
  }
  group('stool');
  // 兩只茶盞。圈足、碟、外釉、內釉及茶湯為分離的立體曲面。
  for(let [x,z] of [[0,-6.85],[.4,7]]){
    K.at(x,0,z);
    const qin=era==='qin',ear=qin||era==='han',high=era==='yuan',covered=era==='classic'||era==='qing';
    let w=ear?.405:rim,f=w*.49,h=ear?.486:high?.979:w>.49?.675:.797;
    let m=clay;
    if(!ear){
      lathe(clay,0,0,0,[[0,.006],[.35,.006],[.39,.028],[.52,.045],[.681,.123],[.688,.158],[.64,.164],[.51,.094],[.3,.071],[0,.071]],48);
      ring(edge,0,.154,0,.679,.011,48);ring(cupM,0,.107,0,.54,.015)
    }
    if(ear){
      let bowl=(ma,ps)=>add(ma,new T.LatheGeometry(ps.map(p=>new T.Vector2(...p)),44).scale(1.52,1,.91),0,0,0);
      bowl(cupM,[[0,0],[.214,0],[.24,.052],[.33,.16],[w,.45],[w,h],[w-.043,h],[w-.066,.37],[.245,.12],[0,.1]]);
      bowl(edge,[[w+.001,h-.046],[w+.001,h],[w-.046,h]]);
      bowl(tea,[[0,.36],[.354,.36],[.354,.375],[0,.375]]);
      for(let dir of pair){ball(cupM,0,.421,dir*.394,.36,.049,.146);ball(edge,0,.465,dir*.408,.27,.013,.078)}
    }else{
      let foot=high?.476:0;
      if(high)lathe(cupM,0,0,0,[[.27,.07],[.29,.112],[.157,.19],[.14,.44],[.201,.537],[.269,.59]]);
      lathe(m,0,foot,0,[[0,.073],[f,.073],[f,.15],[f+.036,.2],[w*.83,.29],[w*.965,h-foot-.141],[w,h-foot],[w-.042,h-foot],[w-.06,h-foot-.14],[w*.72,.327],[f,.24],[0,.24]],48);
      lathe(cupM,0,foot,0,[[w*.837,.291],[w*.972,h-foot-.141],[w*.986,h-foot-.061]],48);
      ring(edge,0,h-.001,0,w-.019,.022,48);ring(edge,0,foot+.162,0,f+.016,.012);
      const radius=w-.052;lathe(tea,0,h,0,[[radius,-.137],[radius,-.088],[radius-.022,-.096],[radius*.77,-.099],[radius*.37,-.098],[0,-.096]],48);
      ring(tea,0,h-.096,0,radius-.007,.009,48);
      if(covered){
        const lift=-.009;
        lathe(cupM,0,h+lift,0,[[w-.032,0],[w-.044,.038],[w*.64,.124],[.14,.166],[.062,.177],[0,.177]],44);
        cyl(clay,0,h+lift+.21,0,.128,.106,.073);ring(cupM,0,h+lift+.261,0,.121,.016);
      }
      if(era==='song'||era==='wudai')for(let j=0;j<22;j++){
        let a=j*2.4,d=radius*(.2+.68*Math.sqrt(j/38));ball(foam,Math.sin(a)*d,h-.095,Math.cos(a)*d,.033,.012,.033)
      }
    }
    glow(x,.013,z,.97,.97,.49)
  }
  group('cup');
  // 燈具配不同的燈架、燈罩、燈盤與火光。
  for(let a of pair){
    const x=a*8.1,z=-17.5;K.at(x,FL,z);
    let flame=light==='fire',dish=light==='dou'||light==='dish',pagoda=light==='stone',hung=light==='hex'||light==='silk'||light==='paper';
    let m=flame?lamp:pagoda?stone:dish?lamp:wood;
    let y=flame?6.08:dish?7:pagoda?6.7:hung?9.32:7.82,px=hung?a*2.02:0;
    cyl(stone,px,.34,0,.7,.68,.92,8);cyl(m,px,.86,0,.428,.42,.62,8);
    if(flame){
      for(let j=0;j<3;j++){
        let q=j*TWO/3;pipe(edge,[1.53*Math.cos(q),0,1.53*Math.sin(q)],[.82*Math.cos(q),y-.74,.82*Math.sin(q)],.125)
      }
      ring(edge,0,1.12,0,1.4,.094)
    }else{
      let end=hung?y+2.89:dish?y-.83:y-1.37;
      cyl(m,px,(end+.86)/2,0,pagoda?.44:.172,end-.86,pagoda?.61:.29,10);
      for(let yy of [1.38,end-.22])cyl(edge,px,yy,0,pagoda?.61:.295,.15,pagoda?.68:.34,10);
      if(hung){
        box(wood,px/2,y+2.6,0,3.18,.24,.31);
        pipe(wood,[px,y+1.33,0],[px*.43,y+2.58,0],.111);
        pipe(edge,[0,y+2.53,0],[0,y+1.3,0],.043);
        ball(edge,px,end+.16,0,.242,.28,.242)
      }
    }
    if(flame||dish){
      let r=flame?1.75:1.19;
      lathe(m,0,y,0,[[0,-1.17],[r*.42,-1.02],[r*.89,-.48],[r,-.14],[r,.01],[r-.17,.01],[r-.35,-.23],[0,-.34]]);
      ring(edge,0,y,0,r,.082);cyl(lightM,0,y-.12,0,r-.17,.062,r-.17);
      if(light==='dish'){
        arc(edge,[[1.04,y-.67,0],[1.36,y+.83,0],[1,y+1.71,0],[.03,y+1.82,0]],.153);
        cyl(edge,0,y+1.85,0,.49,.37,1.06)
      }
      for(let j=0;j<(flame?7:1);j++){
        let t=j*.898,d=j?.84:0;let H=j?.74+.48*Math.sin(t*5)**2:1.52;
        let g=new T.LatheGeometry([[0,0],[.23,.07],[.295,H*.26],[.2,H*.57],[.084,H*.8],[.004,H]].map(a=>new T.Vector2(...a)),12);
        let v=g.attributes.position;
        for(let i=0;i<v.count;i++){let k=v.getY(i)/H;v.setX(i,v.getX(i)+Math.sin(5*k+t)*k*.16)}
        g.computeVertexNormals();add(lightM,g,d*Math.sin(t),y-.096,d*Math.cos(t))
      }
    }else{
      let round=light==='silk',n=round?12:light==='double'||light==='hex'||era==='ming'?6:era==='wudai'?4:8,r=round?1.31:1.03,emb=pagoda?stone:edge;
      if(round)ball(lamp,0,y,0,r,1.49,r);
      else cyl(lamp,0,y,0,r,2.47,r,n);
      for(let j=0;j<n;j++){
        let t=TWO*j/n,s=Math.sin(t),c=Math.cos(t);
        if(round)arc(emb,[-1.25,-.79,0,.79,1.25].map(d=>[s*(r+.026)*Math.sqrt(1-(d/1.51)**2),y+d,c*(r+.026)*Math.sqrt(1-(d/1.51)**2)]),.036);
        else cyl(m,r*s,y,r*c,pagoda?.124:.059,2.59,pagoda?.124:.059,8)
      }
      for(let b of pair){
        let w=round?.83:1.22;cyl(m,0,y+b*1.27,0,w,.19,w,n);
        cyl(emb,0,y+b*1.36,0,w+.056,.088,w+.056,n);
        cyl(glaze,0,y+b*1.49,0,w*.71,.24,w*.71,n)
      }
      if(light==='double'){
        cyl(lamp,0,y+2.14,0,.83,1.14,.83,6);
        for(let j=0;j<6;j++){
          let t=j*PI/3; cyl(wood,.83*Math.sin(t),y+2.16,.83*Math.cos(t),.047,1.17,.047,7);
          cyl(mat(0x961c16),1.14*Math.sin(t),y-1.98,1.14*Math.cos(t),.045,1.19,.105,8)
        }
        cyl(edge,0,y+2.72,0,1.08,.13,1.08,6);cyl(wood,0,y+3,0,.41,.47,1.31,6);
        ball(edge,0,y+3.41,0,.24,.35,.24)
      }else if(!hung){cyl(m,0,y+1.76,0,.4,.68,1.72,n);ball(emb,0,y+2.26,0,.28,.41,.28)}
      else{cyl(edge,0,y-1.8,0,.16,.37,.17,12);cyl(mat(0x912512),0,y-2.42,0,.09,.93,.21,12)}
    }
    glow(x,FL+y+.22,z+1.28,4.88,4.88,.26,true);glow(x+px,FL+.035,z,1.7,1.7,.55)
  }
  group('lantern');
  // 平台保留矮石砌收邊，不加高欄。與原平台半徑對齊。
  const lip=surface('stone',0x908578,.78,.03,28);lip.side=T.DoubleSide;
  cyl(lip,0,FL+.22,0,TR-.15,.45,TR-.15,96,true);
  ring(lip,0,FL+.42,0,TR-.3,.22,128);group('curb');
  function tree(key,im,x,z,h,flip){
    const w=h*im.naturalWidth/im.naturalHeight,t=new T.Texture(im);texs.push(t);t.name=era+'/'+key;
    if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;t.needsUpdate=true;
    const m=new T.Mesh(new T.PlaneGeometry(w,h).translate(0,h/2,0),new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.055,side:T.DoubleSide,toneMapped:false}));
    m.position.set(x,FL,z);if(flip)m.scale.x=-1;m.rotation.order='YXZ';
    m.userData={pkSalon:true,info:key,img:im};root.add(m);infos.push(m);bills.push({m,y:FL,tilt:.12});fades.push(m);glow(x,FL+.028,z,w*.33,w*.2,.37)
  }
  images.tree1=[im=>{tree('tree1',im,17.8,-8.2,era==='tang'?6.5:14.5,false);tree('tree1',im,-18.2,3.4,era==='tang'?6.3:12.5,true)}];
  images.tree2=[im=>tree('tree2',im,-14.8,-13.2,era==='classic'?15.5:17,false)];
  images.board=[im=>{boardImage=im;if(onBoard)onBoard()}];
  for(const [name,fns] of Object.entries(images)){
    const done=im=>{if(!disposed&&im&&im.naturalWidth)for(let fn of fns)fn(im)};
    load(prefix+name+'.webp',done,()=>{if(!disposed&&name.startsWith('tree'))load('data/park3d/'+era+'/'+(era==='classic'?'tree1':name)+'.webp',done)})
  }
  return {root,frame,wood,glaze,clay,get boardImage(){return boardImage},
    tick(s){for(let [o,p] of blink)o.material.opacity=p*(1+.05*Math.sin(6*s)+.036*Math.sin(13*s))},
    dispose(){
      if(disposed)return;disposed=true;boardImage=null;
      const rm=new Set();root.traverse(o=>{rm.add(o);if(o.isMesh)o.geometry.dispose();if(o.material)used.add(o.material)});
      for(let a of [bills,fades,infos])for(let i=a.length-1;i>=0;i--)if(rm.has(a[i].m||a[i]))a.splice(i,1);
      root.removeFromParent();used.forEach(m=>m.dispose());texs.forEach(t=>t.dispose());blink.length=texs.length=0;used.clear()
    }}
}
W.XQRealSalon={create,board,designs};
})(window);


/* 象棋千秋 · 五式遮篷 ｜ Three r149 ｜ XQRealCanopy.create({T,sc,cam,FL,era})
   （12/20 Astra ASTRA-ERA-REAL-60-BH4，只在首頁畫風 homeArt＝寫實時建）座標用 park3d 的世界單位；天氣欄位跟原本 CANO 的介面相容（tick、want、wet、snow）。 */
(function(global){
'use strict';
const groups={qin:1,han:1,sanguo:1,weijin:1,nanbei:1,sui:2,tang:2,wudai:3,song:3,yuan:4,ming:5,qing:5};
const styles=[null,
 ['覆斗帷幄',0x673f25,0x503932,0x8e2b20,0x843122,0xc48f42,.43],
 ['青羅涼棚',0xab3522,0x246369,0x9d3022,0x407b7d,0xe7b95d,.47],
 ['竹架麻棚',0xa28a47,0xdbc599,0x745836,0xcaba96,0xc89547,.32],
 ['藍緣氈帳',0x6c452c,0xe5d6b8,0x204572,0xc7b698,0xd5a760,.49],
 ['油布捲棚',0x663422,0xb17133,0x6b2920,0x9e5d34,0xdaa04c,.46]];
function create({T,sc,cam,FL=0,era,indoor=false,cutaway=true,shadows=false}){
 const kind=groups[era];if(!kind||indoor)return null;
 const [name,wood,roof,edge,curtain,gold,r]=styles[kind];
 const X=12.5,Z=18.5,W=13.7,D=19.7,H=17.5,pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin;
 const v=(...p)=>new T.Vector3(...p),root=new T.Group();root.position.y=FL;root.name='canopy';
 const sub=(par,n)=>{const g=new T.Group();g.name=n;par.add(g);return g};
 let seed=2243+kind;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const textures=[],mats=[],draws=new Map();
 function map(type){
  const s=256,c=document.createElement('canvas');c.width=c.height=s;const ctx=c.getContext('2d'),im=ctx.createImageData(s,s);
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){
   const u=i/s*tau,t=j/s*tau,a=4*(j*s+i),grain=i+1.4*sin(2*t+sin(4*u))+.45*sin(6*t+u*2);
   const q=type==='wood'?211+13*sin(grain*tau/16)+8*sin(grain*tau/4)+17*cos(4*u+sin(t))+24*rnd():
    type==='felt'?213+28*rnd()+6*cos(5*t+sin(4*u))+10*sin(3*u+sin(3*t)):
    type==='hemp'?198+15*sin(64*u)+14*cos(64*t)+9*cos(32*u)*sin(32*t)+21*rnd()+12*cos(4*t+sin(5*u))+9*sin(12*u+cos(3*t)):
    213+13*sin(5*u+cos(t))+11*sin(7*t+sin(u))+32*rnd();
   im.data[a]=q;im.data[a+1]=q;im.data[a+2]=q;im.data[a+3]=255
  }ctx.putImageData(im,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;textures.push(t);return t
 }
 const grain=map('wood'),cloth=map(kind===4?'felt':'hemp'),grain2=map('rock');
 function mat(color,texture,rough=.77,met=.01){
  const m=new T.MeshStandardMaterial({color,map:texture||null,bumpMap:texture||null,bumpScale:texture===grain?.045:.022,side:T.DoubleSide,metalness:met,roughness:rough});
  mats.push(m);return m
 }
 const post=mat(wood,grain,kind===2?.4:.66),trim=mat(edge,cloth),brass=mat(gold,null,.38,.4),shade=mat(0x482419,grain),feet=mat(kind===3?0x72654d:0x726a5d,grain2),rm=mat(roof,cloth,kind===5?.54:.91),cm=mat(curtain,cloth),tassel=mat(kind===2?0xef9f28:gold,cloth),piping=mat(kind===3?0x967447:kind===4?0x285286:gold,null,.58,.13);
 // 朝棋盤那一面透過布料的漫射光。
 rm.emissive.setHex(roof);rm.emissiveMap=cloth;rm.emissiveIntensity=.34;
 const crown=sub(root,'canopy-roof'),sides=[],posts=[],CUR=[];
 function add(par,m,g,center,rot){
  if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(rot));
  if(center)g.translate(...center);
  if(!draws.has(par))draws.set(par,new Map());const batch=draws.get(par);if(!batch.has(m))batch.set(m,[]);batch.get(m).push(g);
 }
 function bake(){
  for(const [par,group] of draws)for(const [m,parts] of group){
   let p=[],n=[],uv=[],idx=[];
   for(let g of parts){
    let a=g.attributes,off=p.length/3;
    for(let i=0;i<a.position.count;i++){p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));uv.push(a.uv.getX(i),a.uv.getY(i))}
    if(g.index)for(const j of g.index.array)idx.push(j+off);else for(let i=0;i<a.position.count;i++)idx.push(i+off);
    g.dispose()
   }
   const g=new T.BufferGeometry();for(let [k,a,w] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,w));g.setIndex(idx);
   const o=new T.Mesh(g,m);o.castShadow=shadows;o.receiveShadow=true;o.userData.noToon=true;par.add(o)
  }draws.clear()
 }
 const up=v(0,1,0);
 function rod(par,m,a,b,w,r2=w,steps=10){
  const u=v(...a),d=v(...b).sub(u),len=d.length();if(len<.0001)return;
  const g=new T.CylinderGeometry(r2,w,len,steps,1,false);
  const uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)*Math.max(.2,len/6));
  let c=u.addScaledVector(d,.5);add(par,m,g,c.toArray(),new T.Quaternion().setFromUnitVectors(up,d.normalize()))
 }
 function box(par,m,p,d){add(par,m,new T.BoxGeometry(...d),p)}
 function wall(par,m,a,b,h){rod(par,m,a,b,h,h,8)}
 function clothGrid(par,m,w,h,fn,ru,rv){
  const g=new T.BufferGeometry(),ps=[],tex=[],indices=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   let u=i/w,t=j/h;ps.push(...fn(u,t));tex.push(u*ru,t*rv);
   if(i<w&&j<h){let n=j*(w+1)+i;indices.push(n,n+1,n+w+1,n+1,n+w+2,n+w+1)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(indices);g.computeVertexNormals();add(par,m,g)
 }
 function line(par,m,func,n,r){
  const pts=Array.from({length:n+1},(_,j)=>func(j/n));
  const curve=new T.CatmullRomCurve3(pts.map(p=>v(...p)));
  add(par,m,new T.TubeGeometry(curve,n,r,5,false))
 }
 // 圓角方形氈頂蓋到四根柱子；簷口幾何共用同一條邊界。
 const top=(x,z)=>{
  const a=Math.abs(x/W),b=Math.abs(z/D),p=Math.min(1,Math.max(a,b)),c=Math.min(1,a);
  let y=kind===1?3.62-3.62*Math.max(0,p-.49)/.51:kind===2?7.3*(1-p)**1.46+.58*(a*b)**3:
        kind===3?4.78*(1-c)-.19*cos(z/D*pi*.5)*(1-c):kind===4?4.45*Math.sqrt(Math.max(0,1-p*p*.98))-.62:
        5.38*Math.sqrt(Math.max(0,1-c*c*.98))-.755;
  let ribs=kind<3?(a>b?z/D:x/W):z/D;
  return H+.43+y+.048*sin(12*pi*ribs)*sin(pi*p)
 };
 const roofPt=(u,t)=>{let x=W*(u*2-1),z=D*(t*2-1);return [x,top(x,z),z]};
 clothGrid(crown,rm,48,48,roofPt,5,7);
 function roofRib(x,z,u,w,r,m=piping){
  line(crown,m,t=>{const a=x+(u-x)*t,b=z+(w-z)*t;return [a,top(a,b)+.024,b]},20,r)
 }
 if(kind===3||kind===5){
  roofRib(0,-D,0,D,.16,post);
  for(let n=-3;n<=3;n++)roofRib(-W,D*n/3,W,D*n/3,.062);
  for(let s of [-1,1])roofRib(s*W,-D,s*W,D,.11,post);
 }else{
  for(let sx of [-1,1])for(let sz of [-1,1])roofRib(0,0,W*sx,D*sz,.095);
  for(let s of [-1,1]){
   roofRib(0,0,W*s,0,.063);roofRib(0,0,0,D*s,.063);
   if(kind===1){roofRib(-W*.49,s*D*.49,W*.49,s*D*.49,.087);roofRib(s*W*.49,-D*.49,s*W*.49,D*.49,.087)}
  }
 }
 if(kind===2||kind===4){
  const y=top(0,0);
  for(let [h,h2,r1,r2,m] of kind===2?[[0,.22,1.09,.86,brass],[.22,.84,.43,.22,brass],[.84,1.14,.27,.14,brass],[1.14,1.52,.14,.016,brass]]:[[0,.19,2.26,2.18,piping],[.19,.36,2,1.92,shade],[.36,.48,1.9,1.8,piping]])rod(crown,m,[0,y+h,0],[0,y+h2,0],r1,r2,24)
 }
 for(let sx of [-1,1])for(let sz of [-1,1]){
   const x=sx*X,z=sz*Z,g=sub(root,'post'+sx+'_'+sz);posts.push({g,sx,sz});
   const stack=(a,b,R,R2,m)=>{if(kind===5&&m===post)box(g,m,[x,(a+b)/2,z],[R*2,b-a,R*2]);else rod(g,m,[x,a,z],[x,b,z],R,R2,14)};
   stack(.58,H+.12,r*1.07,r,post);stack(0,.31,r*1.95,r*1.95,feet);stack(.31,.68,r*1.88,r*1.36,feet);stack(.68,.86,r*1.36,r*1.18,feet);
   for(let y of [.88,1.06,H-1.38,H-.34])stack(y,y+.16,r*1.18,r*1.18,kind===3?shade:brass);
   if(kind===3)for(let h=2;h<16;h+=1.83)stack(h,h+.115,r*1.16,r*1.08,post);
   for(let [dx,dz] of [[-sx,0],[0,-sz]]){
    rod(g,post,[x,H-2.76,z],[x+dx*3.37,H,z+dz*3.37],.19,.18);
    if(kind!==3)rod(g,brass,[x,H-1.8,z],[x+dx*2.1,H,z+dz*2.1],.08)
   }
   if(kind===2||kind===5)for(let j=0;j<3;j++)box(g,j===1?brass:post,[x,H-1.1+.34*j,z],[1+j*.64,.33,1+j*.64]);
   if(kind===2){
    let a=sx*W,b=sz*D;
    rod(g,brass,[a,H-1.6,b],[a,H+.76,b],.061);
    rod(g,brass,[a,H-1.65,b],[a,H-1.21,b],.22,.14);
    for(let p=0;p<9;p++)rod(g,tassel,[a+.25*cos(tau*p/9),H-3.56+.15*rnd(),b+.25*sin(tau*p/9)],[a,H-1.6,b],.09,.05,5)
   }
 }
 for(let side of ['x','z'])for(let sign of [-1,1]){
  const g=sub(root,'canopy-'+side+sign),front=side==='z',half=front?X:Z,extent=front?W:D,axis=front?Z:X,eave=front?D:W;
  const pt=(t,h,d)=>front?[t,h,d*sign]:[d*sign,h,t];sides.push({g,side,sign,axis});
  rod(g,post,pt(-half-.7,H,axis),pt(half+.7,H,axis),.33,.33,12);
  rod(g,shade,pt(-extent,H+.19,eave),pt(extent,H+.19,eave),.137);
  const f=(u,t)=>{let x=(u*2-1)*extent,[a,_,b]=pt(x,0,eave),h=top(a,b);return pt(x,h+(H-.9-.22*sin(pi*u*(front?7:10))**2-h)*t,eave+.055*cos(u*tau*20)*t)};
  clothGrid(g,trim,80,4,f,6,1);
  for(let y of [.14,.82,.95])line(g,piping,u=>f(u,y),72,y===.82?.048:.033);
  if(kind!==3)for(let i=0,n=front?14:20;i<n;i++){
   const u=(i+.5)/n;const pos=f(u,.54);pos[front?2:0]+=sign*.056;
   const bead=new T.OctahedronGeometry(.18);bead.scale(1,1.32,1);add(g,brass,bead,pos)
  }
  if(!front||sign===-1){
   const panel=sub(g,'cloth');panel.position.y=H-.94;
   clothGrid(panel,cm,48,8,(u,t)=>pt((u*2-1)*half,t*(-8.4+.1*cos(30*pi*u)),axis+.04+.14*sin(24*pi*u)+.085*sin(t*pi)),5,2);
   const roll=sub(g,'roll');rod(roll,cm,pt(-half,H-1.31,axis),pt(half,H-1.31,axis),.36,.36,13);
   for(let s of [-.84,-.35,.35,.84])rod(roll,shade,pt(s*half-.085,H-1.31,axis),pt(s*half+.085,H-1.31,axis),.392);
   CUR.push({m:panel,roll})
  }
 }
 bake();
 const RF=crown.children,old=new Map();
 root.traverse(o=>{if(o.isMesh){o.frustumCulled=true;old.set(o.material,o.material.color.clone());o.castShadow=shadows;o.receiveShadow=true}});
 for(let o of RF){let m=o.material.clone();old.set(m,m.color.clone());mats.push(m);o.material=m;o.material.transparent=true;o.material.depthWrite=false;o.renderOrder=2}
 for(let p of CUR){p.m.scale.y=.04}cm.transparent=true;cm.opacity=.9;
 sc.add(root);
 const state={root,name,kind,x:X*.9,z:Z*.9,y:H+FL,rm:RF.find(o=>o.material.map===cloth).material,cm,RF,CUR,wet:0,snow:0,want:0,down:0,cutaway,
 tick(dt,cy=cam.position.y){
  const above=this.cutaway&&cy>FL+H+1.5,op=above?0:.995;
  crown.visible=!above;
  this.down=Math.max(0,Math.min(1,this.down+(this.want?2.4:-1.2)*dt));
  for(let e of sides)e.g.visible=!this.cutaway||e.sign*cam.position[e.side]<e.axis;
  for(let {g,sx,sz} of posts)g.visible=!this.cutaway||sx*cam.position.x<X&&sz*cam.position.z<Z;
  for(let c of CUR){c.m.scale.y=.04+.96*this.down;c.m.visible=this.down>.05;c.roll.visible=this.down<.15}
  cm.opacity=above?.55:.92;
  for(let o of RF){let m=o.material;o.castShadow=shadows&&!above;m.opacity+=(op-m.opacity)*Math.min(1,dt*8);m.color.copy(old.get(m)).multiplyScalar(1-.26*this.wet).lerp(white,this.snow*.89);m.roughness=.86-.52*this.wet}
 },dispose(){
  root.removeFromParent();root.traverse(o=>o.geometry?.dispose());for(let m of mats)m.dispose();for(let t of textures)t.dispose()
 }};
 const white=new T.Color(0xffffff);state.tick(1);return state
}
global.XQRealCanopy={create,groups};
})(window);


// 公園 3D 棋盤（意見回饋 212）：第一人稱坐在公園石桌前下棋，小帥坐在對面的長椅上當對手
// - 場景：天空漸層、遠山、草地與石板地、大樹、路燈、石桌石凳、桌上的茶杯；午後暖光＋柔和陰影＋淡霧
// - 棋盤：木製棋盤嵌在石桌上，棋子是有厚度、圓角的木棋，字刻在上面；被吃掉的棋子排在桌邊
// - 互動：點棋盤選子、走子（跟原本的 2D 棋盤一樣的規則與流程）；拖曳可以轉頭看四周，點兩下回正
// - 小帥：平常看棋盤、眨眼、偶爾抬頭看你；電腦思考時手托下巴；它走棋時伸手；被吃子會驚訝；輸贏有表情
(function(){
  /*TAPSNAP{ 11/11 點擊吸附＋手機預設視角（評比第 1 輪 Gemini／ChatGPT「3D 點擊精準度」、AI 模擬玩家第二輪問題 5）。
     這一段只放純函式（不碰 three.js、DOM），tools/test-park3d-tap.js 會照 TAPSNAP 標記把它抽出來單獨測。
     tapSnap(P,x,y,o)：P＝90 個交叉點在畫面上的位置 {i,x,y,s（那一格在畫面上的格距 px）,occ（有子）,c（現在可以點：沒選子＝己方棋子；選了子＝綠點／可吃的子，或換選另一顆己方棋子）,w（距離加權，綠點 .9＝優先）}
       ① 最近的交叉點不能點、而且手指清楚落在它上面（有子 .45 格、空點 .3 格以內）→ 照實回報那一格（點對方的子、點空點：維持原本的反應）
       ② 不然吸到最近的可點目標，半徑 max(28px, .6 格)；兩個可點目標一樣近（第二近 < 最近×1.2＋2px）→ 不猜，回 amb
       ③ 都沒有：還在棋盤格子上（.5 格內）就照實回報最近的那一格（原本的「點空」），出了棋盤回 -1（交給點物件看介紹） */
  const tapSnap=(P,x,y,o)=>{o=o||{};const R0=o.r||28;let n=null,nd=1e9;
    for(const p of P){p.d=Math.hypot(p.x-x,p.y-y);if(p.d<nd){nd=p.d;n=p}}
    if(!n)return{i:-1};
    if(!n.c&&nd<(n.occ?.45:.3)*n.s)return{i:n.i,raw:true};
    const C=P.filter(p=>p.c).map(p=>({p,e:p.d*(p.w||1)})).sort((a,b)=>a.e-b.e),a=C[0],b=C[1];
    if(a&&a.p.d<=Math.max(R0,.6*a.p.s)){
      if(b&&b.p.i!==a.p.i&&b.e<a.e*1.2+2&&b.p.d<=Math.max(R0,.6*b.p.s))return{i:-1,amb:[a.p.i,b.p.i]};
      return{i:a.p.i,d:a.p.d,snap:a.p!==n}}
    return nd<.5*n.s?{i:n.i,raw:true}:{i:-1}};
  /* ChatGPT 11/19 Android P0：落點畫在盤面，不能被投影到它上面的角色中心搶走。
     只吸目前合法標記；重疊時仍不猜。一般盤、巨盤與塔防共用。 */
  const tapMarker=(P,x,y)=>{const C=P.map(p=>({p,d:Math.hypot(p.x-x,p.y-y)})).filter(q=>q.d<=Math.max(8,.24*q.p.s)).sort((a,b)=>a.d-b.d);
    if(!C.length)return null;const a=C[0],b=C[1];return b&&b.d<a.d*1.2+2?{i:-1,amb:[a.p.i,b.p.i]}:{i:a.p.i}};
  /* inBox：棋盤框四角都在畫面內（pad＝上、右、下、左留白 px：上面讓朝代標籤、下面讓「▦ 平面棋盤」和 ＋／－） */
  const inBox=(pts,W,H,pad)=>pts.every(([x,y])=>x>=pad[3]&&x<=W-pad[1]&&y>=pad[0]&&y<=H-pad[2]);
  /* boardMeas：prj(x,y,z)→[px,py]；回報棋盤框是否放得下、最遠那排（最小）的格距 px（左右、前後取小的） */
  const boardMeas=(prj,W,H,g)=>{const c=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sz])=>prj(sx*g.bw/2,g.top,sz*g.bh/2)),y=g.top+g.ph,a=prj(-4,y,-4.5),b=prj(4,y,-4.5),a1=prj(-4,y,-3.5);
    return{fit:inBox(c,W,H,g.pad||[24,4,50,4]),sp:Math.min((b[0]-a[0])/8,a1[1]-a[1])}};
  /* fitZoom：在 [lo,hi] 找最小的鏡頭距離倍數，讓棋盤框放得下、格距剛好到 want（不會拉得比需要的更近）；meas(z)→{fit,sp} */
  const fitZoom=(meas,lo,hi,want)=>{const ok=z=>{const m=meas(z);return m.fit&&m.sp<=want};if(ok(lo))return lo;if(!ok(hi))return hi;
    for(let k=0;k<22;k++){const m=(lo+hi)/2;if(ok(m))hi=m;else lo=m}return hi};
  /*}TAPSNAP*/
  /*PKPOWER{ 11/11 入座運鏡＋省電模式（評比第 2 輪：Gemini「手機預設視角找回敘事沉浸感」、ChatGPT「效能、耗電與低負載模式證據」）。
     這一段只放純函式（不碰 three.js、DOM），tools/test-park3d-power.js 照 PKPOWER 標記抽出來單獨測。
     introK(ms,hold,dur)：入座運鏡的進度，0＝坐著看（看得到對面的人和小帥）、1＝topfit；前 hold 毫秒（預設 1800）停住，之後 dur 毫秒（預設 800）ease 過去
     pwDecide(mode,s)：mode＝auto／on／off；s＝{bat:{charging,level}或 null, saveData, mem（GB，0＝不知道）, cores, mob（手機）, lowFps}；回 {on, why:[原因]}
       自動開省電：沒在充電而且電量低於 20%、數據節省、手機記憶體 2GB 以下、手機處理器 4 核以下（Safari 不報記憶體、核數又是粗估，只有 2 核以下才算）、量到畫面偏慢
     pwGap(on,act,idle)：距離上一格至少隔幾毫秒才畫下一格：沒省電＝0（每格都畫）；省電但畫面在動（拖曳、走子、運鏡、說話）＝0；閒置 3 秒內＝100（每秒 10 格）；閒置更久＝500（每秒 2 格，只為了收掉泡泡、換表情）
     pwDue(now,lastR,gap)：這一格該不該畫（留 8ms 寬限，60Hz 螢幕上 100ms 才會剛好落在第 6 格）
     fpsWin(w,now)：每畫一格呼叫一次，滿 5 秒回平均每秒幾格（不滿回 null）；兩格之間隔超過 1 秒（切走、藏起來）就重新量
     pfAdd(q,sec,f,r,i)／pfSum(q,sec)：近 10 秒的計數（每秒一格：f＝迴圈跑幾次、r＝畫了幾次、i＝其中閒置時畫的）；pfSum 只算已經過完的秒 */
  const introK=(ms,hold,dur)=>{hold=hold==null?1800:hold;dur=dur||800;if(!(ms>hold))return 0;const p=Math.min(1,(ms-hold)/dur);return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2};
  const pwDecide=(mode,s)=>{s=s||{};if(mode==="on")return{on:true,why:["手動開"]};if(mode==="off")return{on:false,why:["手動關"]};const w=[];
    if(s.bat&&!s.bat.charging&&s.bat.level<.2)w.push("電量低於 20%");if(s.saveData)w.push("數據節省");
    if(s.mob&&s.mem>0&&s.mem<=2)w.push("記憶體 "+s.mem+"GB");if(s.mob&&s.cores>0&&(s.cores<=2||(s.cores<=4&&s.mem>0)))w.push("處理器 "+s.cores+" 核");
    if(s.lowFps)w.push("畫面偏慢");return{on:w.length>0,why:w}};
  const pwGap=(on,act,idle)=>!on||act?0:idle<3000?100:500;
  const pwDue=(now,lastR,gap)=>!gap||now-lastR>=gap-8;
  const fpsWin=(w,now)=>{if(!w.t0||now-w.lp>1000){w.t0=now;w.lp=now;w.n=0;return null}w.n++;w.lp=now;const el=now-w.t0;if(el>=5000){const a=w.n*1000/el;w.t0=now;w.n=0;return a}return null};
  const pfAdd=(q,sec,f,r,i)=>{let b=q[q.length-1];if(!b||b.s!==sec){b={s:sec,f:0,r:0,i:0};q.push(b);while(q.length&&q[0].s<sec-10)q.shift()}b.f+=f;b.r+=r;b.i+=i;return q};
  const pfSum=(q,sec)=>{let f=0,r=0,i=0,lo=sec;for(const b of q)if(b.s<sec&&b.s>=sec-10){f+=b.f;r+=b.r;i+=b.i;if(b.s<lo)lo=b.s}const n=Math.max(1,sec-lo);return{fps:Math.round(r/n*10)/10,frames:f,renders:r,idle:i,span:n}};
  /*}PKPOWER*/
  /*PKCB{ 11/13 評比第 12 輪 X1／X6：色弱模式套到 3D 園子（平面棋盤是 m/07cb-colorblind.js；規格、量測數字在 art/docs/colorblind.md 第 5 節）。
     這一段只放純函式（不碰 three.js、DOM），tools/test-park3d-colorblind.js 照 PKCB 標記抽出來單獨測。
     App 傳來的 LOOK.hc＝高對比棋子／高對比主題／色弱模式任一個開著；LOOK.cb＝色弱模式（06-cpu.js parkLook0）。
     PKCB：色碼（黃點、朱橘、墨色跟平面 CB_COL 同一組）；Old 結尾的是原本的顏色。
     pkcbMarks(board,o,ex,md)：這一盤要畫哪些提示記號，md＝{hc,cb}；回 [{k:"ring"|"disc"|"bars"|"tag", i, col, r, w, op, ro, m}]，draw() 照著畫。
       沒有 ro＝原本的畫法（舊的 ring／disc），有 ro＝新記號（不經色調映射、照 ro 的順序疊）；m＝哪一種提示（last／dot／cap／check／hint）。
       原本：上一步藍圈＋起點藍點、可走空格綠點、可吃的子紅圈、被將軍紅圈、電腦建議琥珀圈。
       hc：可走空格＝黃點黑邊；可吃的子＝四角瞄準框（白底黑線，形狀跟上一步的圓圈不同）；被將軍＝紅圈加粗＋黃底黑字「將」牌。
       cb 再加：上一步＝朱橘圈，外面描黑、白兩圈（淺色棋盤靠黑邊、深色棋盤靠白邊），起點朱橘點；電腦建議＝藍色虛線方框（跟平面棋盤的建議框同形），白邊襯底。
     pkcbAim(a,b,t)／pkcbDash(h,t,e)：四角瞄準框、虛線方框的長方形清單 [x0,z0,x1,z1]（棋盤平面上、相對格點中心）。
     pkcbFace(g,n,ch,red)：高對比棋面（2D context）：紅子白底紅字紅圈；黑子黑底白字白圈（跟平面棋盤「黑子反白」一致）。pkcbBody(red)：高對比棋子側邊色（黑子整顆深色，平視也分得出）。
     pkcbTag(g,n)：「將」字牌貼圖（黃底黑邊黑字）。pkcbPad(ok,cb)：黑洞搖桿光圈色（能走＝綠，色弱模式改黃；不能走＝灰）。 */
  const PKCB={last:0xD55E00,dot:0xFFD400,ink:0x111111,white:0xFFFFFF,hint:0x0D47A1,chk:0xFF2A2A,
    lastOld:0x2E86DE,dotOld:0x2F9E5A,capOld:0xD7263D,hintOld:0xF2B233,padOk:0x7CFFB0,padOkCb:0xFFD400,padNo:0x9A9AA8,
    faceR:"#FFFFFF",inkR:"#C8102E",faceB:"#111111",inkB:"#FFFFFF",bodyR:"#EFE9DF",bodyB:"#1C1C1C"};
  const pkcbAim=(a,b,t)=>{const o=[],lo=(p,q)=>p<q?[p,q]:[q,p],e=t/2,inn=a-b-e+.0375;
    for(const sx of[-1,1])for(const sz of[-1,1]){const[x0,x1]=lo(sx*inn,sx*(a+e)),[z0,z1]=lo(sz*inn,sz*(a+e));o.push([x0,sz*a-e,x1,sz*a+e],[sx*a-e,z0,sx*a+e,z1])}return o};
  const pkcbDash=(h,t,e)=>{const o=[],n=4,gap=.1,dl=(2*h-(n-1)*gap)/n,k=t/2;e=e||0;
    for(let j=0;j<n;j++){const s=j===0?-h-k:-h+j*(dl+gap)-e,f=j===n-1?h+k:-h+j*(dl+gap)+dl+e;o.push([s,-h-k,f,-h+k],[s,h-k,f,h+k],[-h-k,s,-h+k,f],[h-k,s,h+k,f])}return o};
  const pkcbMarks=(board,o,ex,md)=>{board=board||[];o=o||{};ex=ex||{};md=md||{};const C=PKCB,out=[],cb=!!md.cb,hc=!!(md.hc||md.cb),
      L=o.last&&o.last.f!=null&&o.last.t!=null&&o.last.f!==o.last.t?o.last:null,
      put=(d,ro,m,x)=>{if(ro)d.ro=ro;d.m=m;out.push(Object.assign(d,x||{}))},
      R=(i,col,r,w,op,ro,m,x)=>put({k:"ring",i,col,r,w,op},ro,m,x),D=(i,col,r,op,ro,m)=>put({k:"disc",i,col,r,op},ro,m),B=(i,col,op,b,ro,m)=>put({k:"bars",i,col,op,b},ro,m),
      halo=(i,col,r,w,ro,m)=>{R(i,C.white,r+.05,w+.1,1,ro,m);R(i,C.ink,r+.025,w+.05,1,ro+1,m);R(i,col,r,w,1,ro+2,m)};
    if(L){if(cb){halo(L.f,C.last,.36,.06,1,"last");D(L.f,C.last,.12,.9,3,"last");halo(L.t,C.last,.56,.07,1,"last")}
      else{R(L.f,C.lastOld,.36,.06,.85,0,"last");D(L.f,C.lastOld,.12,.5,0,"last");R(L.t,C.lastOld,.56,.07,.9,0,"last")}}
    for(const i of Array.isArray(o.targets)?o.targets:[]){if(board[i]){if(hc){B(i,C.white,1,pkcbAim(.55,.22,.15),4,"cap");B(i,C.ink,1,pkcbAim(.55,.22,.075),5,"cap")}else R(i,C.capOld,.56,.09,.95,0,"cap")}
      else if(hc){D(i,C.ink,.245,1,4,"dot");D(i,C.dot,.19,1,5,"dot")}else D(i,C.dotOld,.19,.9,0,"dot")}
    if(typeof o.check==="number"&&o.check>=0&&board[o.check]){if(hc){R(o.check,C.chk,.64,.16,.95,6,"check",{chk:1});put({k:"tag",i:o.check},20,"check")}else R(o.check,C.chk,.62,.12,.9,0,"check",{chk:1})}
    const H=ex.hint;if(Array.isArray(H)&&H.length===2)for(const i of H){if(cb){B(i,C.white,.95,pkcbDash(.5,.13,.03),6,"hint");B(i,C.hint,1,pkcbDash(.5,.07,0),7,"hint")}else R(i,C.hintOld,.5,.07,.9,0,"hint")}
    return out};
  const pkcbFace=(g,n,ch,red)=>{const h=n/2,C=PKCB,ink=red?C.inkR:C.inkB;g.fillStyle=red?C.faceR:C.faceB;g.fillRect(0,0,n,n);g.strokeStyle=ink;g.lineWidth=n*.05;g.beginPath();g.arc(h,h,n*.44,0,Math.PI*2);g.stroke();
    g.lineWidth=n*.02;g.beginPath();g.arc(h,h,n*.36,0,Math.PI*2);g.stroke();g.font=`900 ${n*.6|0}px "Noto Sans TC","PingFang TC",sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillStyle=ink;g.fillText(ch,h,h+n*.03)};
  const pkcbBody=red=>red?PKCB.bodyR:PKCB.bodyB;
  const pkcbTag=(g,n)=>{const h=n/2;g.clearRect(0,0,n,n);g.fillStyle="#FFD400";g.strokeStyle="#111111";g.lineWidth=n*.08;g.beginPath();g.arc(h,h,n*.42,0,Math.PI*2);g.fill();g.stroke();
    g.font=`900 ${n*.5|0}px "Noto Sans TC","PingFang TC",sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillStyle="#111111";g.fillText("將",h,h+n*.03)};
  const pkcbPad=(ok,cb)=>ok?(cb?PKCB.padOkCb:PKCB.padOk):PKCB.padNo;
  /* 11/13 評比第 13 輪 F4：3D 預走標記（跟平面棋盤 m/07pm-premove.js pmvPaint 同一套：紫色虛線框＋落點淡淡塗色＋淡色虛線箭頭＋「預」字牌；預走走出後對方那一步灰色虛線 2.5 秒）。
     pkcbPre(o,P)：o.pre／o.pmOpp＝{f,t}；P(i)→[x,z]＝格子在棋盤平面的座標（park3d 的 pos，已處理翻盤、巨盤格距）；回傳跟 pkcbMarks 同格式的記號，多一種 k:"tris"（p＝相對 i 格中心的 [x,z,…] 三角形頂點，三個一組）。
       尺寸照平面（格距 60 像素＝1）：框半邊 .47、線寬 .07；箭頭從起點 .23 畫到落點前 .4（箭頭尖），身寬 .117、虛線 .2／.133，箭頭長 .3、半寬 .217；灰色虛線圈半徑 .33（起點）、.53（落點）。
     pkcbArc(r,w,n,fill)：虛線圓環（n 段、每段佔 fill）三角形頂點。pkcbPreTag(g,n)：「預」字牌貼圖（白底、紫邊、紫字）。
     第 13 輪 X6（色弱模式補完）：pkcbFx(cb)＝黑洞特效色——將軍「星樞警鐘」（攻擊線、九宮圈、光點）、馬腿／象眼星鎖「✕」；色弱模式：警鐘改黃 #FFD400（跟「將」字牌、黃點同色）、攻擊線改虛線（形狀也不同），
       星鎖「✕」改橘 #FFB347（平面色弱模式「壞、不能」的橘，CB_COL.orangeL）、加粗成三條、光點改白。pkcbSeg(a,b,n)：a→b 切成 n 段虛線。pkcbCross(s,thick)：「✕」的線段（加粗＝左右各多一條）。
       pkcbSimFace(g,n,ch,red,hc,font)／pkcbSimSide(red,hc)：車輪戰別桌的 3D 小棋子棋面、側邊色：hc（高對比／色弱模式）＝跟主桌一樣黑子黑底白字、側邊深色；關＝原本米色棋面。 */
  Object.assign(PKCB,{pre:0x7A3FD1,preOpp:0x6B6B6B,ckOld:0xFF6B5A,lockOld:0xFF8A5A,lockGlowOld:0xFFB070,lockCb:0xFFB347,simFace:"#F3E2BC",simRim:"#6B4423",simInkR:"#B3141B",simInkB:"#1A1410",simSide:"#E2CC9E"});
  const pkcbArc=(r,w,n,fill)=>{const p=[],K=6,ri=r-w;for(let j=0;j<n;j++){const a0=j*2*Math.PI/n,a1=a0+fill*2*Math.PI/n;for(let k=0;k<K;k++){const u=a0+(a1-a0)*k/K,v=a0+(a1-a0)*(k+1)/K,cu=Math.cos(u),su=Math.sin(u),cv=Math.cos(v),sv=Math.sin(v);
      p.push(ri*cu,ri*su,r*cu,r*su,r*cv,r*sv,ri*cu,ri*su,r*cv,r*sv,ri*cv,ri*sv)}}return p};
  const pkcbPre=(o,P)=>{o=o||{};const C=PKCB,out=[],ok=x=>!!x&&x.f!=null&&x.t!=null&&x.f!==x.t,put=(d,ro)=>{d.ro=ro;d.m="pre";out.push(d)};
    const shaft=(f,t,w,s0,s1,dash,gap,hl,hw)=>{const[a,b]=P(f),[c,d]=P(t),dx=c-a,dz=d-b,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,nx=-uz,nz=ux,p=[],h=w/2;
      const q=(s,e)=>p.push(ux*s+nx*h,uz*s+nz*h,ux*e+nx*h,uz*e+nz*h,ux*s-nx*h,uz*s-nz*h,ux*e+nx*h,uz*e+nz*h,ux*e-nx*h,uz*e-nz*h,ux*s-nx*h,uz*s-nz*h);
      const tip=L-s1,end=tip-(hl||0);for(let s=s0;s<end-1e-6;s+=dash+gap)q(s,Math.min(s+dash,end));
      if(hl){const bs=tip-hl;p.push(ux*tip,uz*tip,ux*bs+nx*hw,uz*bs+nz*hw,ux*bs-nx*hw,uz*bs-nz*hw)}return p};
    const A=o.pmOpp;if(ok(A)){put({k:"tris",i:A.f,col:C.preOpp,op:.7,p:pkcbArc(.33,.05,8,.55)},2);put({k:"tris",i:A.t,col:C.preOpp,op:.75,p:pkcbArc(.53,.05,12,.55)},2);
      put({k:"tris",i:A.f,col:C.preOpp,op:.6,p:shaft(A.f,A.t,.067,.33,.53,.05,.117,0,0)},2)}
    const Q=o.pre;if(ok(Q)){put({k:"bars",i:Q.t,col:C.pre,op:.16,b:[[-.45,-.45,.45,.45]]},6);
      for(const i of[Q.f,Q.t]){put({k:"bars",i,col:C.white,op:.9,b:pkcbDash(.47,.13,.03)},7);put({k:"bars",i,col:C.pre,op:1,b:pkcbDash(.47,.07,0)},8)}
      put({k:"tris",i:Q.f,col:C.pre,op:.5,p:shaft(Q.f,Q.t,.117,.23,.4,.2,.133,.3,.217)},9);put({k:"tag",i:Q.t,tx:"pre"},21)}
    return out};
  const pkcbPreTag=(g,n)=>{const h=n/2;g.clearRect(0,0,n,n);g.fillStyle="#FFFFFF";g.strokeStyle="#7A3FD1";g.lineWidth=n*.1;g.beginPath();g.arc(h,h,n*.4,0,Math.PI*2);g.fill();g.stroke();
    g.font=`900 ${n*.5|0}px "Noto Sans TC","PingFang TC",sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillStyle="#7A3FD1";g.fillText("預",h,h+n*.03)};
  const pkcbFx=cb=>{const C=PKCB;return cb?{ck:{line:C.dot,ring:C.dot,glow:C.dot,dash:true},lock:{x:C.lockCb,glow:C.white,thick:true}}:{ck:{line:C.ckOld,ring:C.ckOld,glow:C.ckOld,dash:false},lock:{x:C.lockOld,glow:C.lockGlowOld,thick:false}}};
  const pkcbSeg=(a,b,n)=>{const o=[],L=(s)=>a.map((v,k)=>v+(b[k]-v)*s);for(let j=0;j<n;j++)o.push([L(j/n),L((j+.55)/n)]);return o};
  const pkcbCross=(s,thick)=>{const o=[],D=thick?[0,-.035,.035]:[0];for(const e of D)o.push([[-s+e,-s],[s+e,s]],[[s+e,-s],[-s+e,s]]);return o};
  const pkcbSimFace=(g,n,ch,red,hc,font)=>{if(hc)return pkcbFace(g,n,ch,red);const C=PKCB,h=n/2,ink=red?C.simInkR:C.simInkB;g.fillStyle=C.simFace;g.beginPath();g.arc(h,h,n*.484,0,Math.PI*2);g.fill();g.lineWidth=n*.047;g.strokeStyle=C.simRim;g.stroke();
    g.lineWidth=n*.023;g.strokeStyle=ink;g.beginPath();g.arc(h,h,n*.375,0,Math.PI*2);g.stroke();g.fillStyle=ink;g.font=`900 ${n/2|0}px ${font||"serif"}`;g.textAlign="center";g.textBaseline="middle";g.fillText(ch,h,h+n*.031)};
  const pkcbSimSide=(red,hc)=>hc?pkcbBody(red):PKCB.simSide;
  /*}PKCB*/
  /*PKBZ{ 11/13 評比第 13 輪 F4：快棋模式（App 傳 ex.blitz＝m/07pm-premove.js blzOn()）時 3D 走子動畫加快的倍數＝平面走子滑動「一般 280 毫秒 → 快棋 90 毫秒」的比例（blzTab slide；test-blitz.js 會對）。
     動畫的 k＝播放速度倍數（anims 每一幀 t 多加 k 倍）；只套在走子、被吃的子飛走、黑洞專屬走法與吃子放大縮回，不動入座運鏡、絕殺分鏡、天氣等 */
  const PKBZ={slide:[280,90]};const pkbzK=on=>on?PKBZ.slide[0]/PKBZ.slide[1]:1;
  /*}PKBZ*/
  const T=window.THREE;if(!T)return;
  /* 11/11 入座運鏡、省電模式的共用狀態（App 開著就一直在）：INTRO_SEEN＝播過入座運鏡的那幾盤；PWS＝電池、畫面偏慢；PF＝最近一座園子的效能計數（window.__PK.perf、設定頁那一行讀它） */
  const INTRO_SEEN=new Set(),PWS={bat:null,lowFps:false,batGo:false};
  try{if(localStorage.getItem("xq_pkLowFpsV")!=="2"){localStorage.removeItem("xq_pkLowFps");localStorage.setItem("xq_pkLowFpsV","2")}}catch(e){}   /* 11/12 hspx「遊戲解析度變好差」：1180～1220 黑洞局量到偏慢會記 3 天，害所有園子降畫質；這版起黑洞不記，舊記號清一次 */
  try{const t=+localStorage.getItem("xq_pkLowFps")||0;if(t&&Date.now()-t<3*864e5)PWS.lowFps=true}catch(e){}   /* 量到畫面偏慢記 3 天：下次進園子一開始就省電（連抗鋸齒都不開） */
  const PF={live:false,fps:0,frames:0,renders:0,idle:0,span:0,power:false,why:[],mode:"auto",aa:true,pr:1,lowFps:PWS.lowFps};
  try{(window.__PK=window.__PK||{}).perf=PF}catch(e){}
  const pwMode=()=>{try{const v=JSON.parse(localStorage.getItem("m_pkPower")||'"auto"');return v==="on"||v==="off"?v:"auto"}catch(e){return"auto"}};   /* 設定 → 棋盤 → 更多設定「🔋 省電模式」（06-cpu pkPwRow，store pkPower） */
  const pwSig=()=>{const n=window.navigator||{},c=n.connection||{},mob=(()=>{try{return matchMedia("(pointer:coarse)").matches}catch(e){return false}})();return{bat:PWS.bat,saveData:!!c.saveData,mem:+n.deviceMemory||0,cores:+n.hardwareConcurrency||0,mob,lowFps:PWS.lowFps}};
  const pwBat=()=>{if(PWS.batGo)return;PWS.batGo=true;try{if(navigator.getBattery)navigator.getBattery().then(b=>{const u=()=>{PWS.bat={charging:!!b.charging,level:+b.level}};u();b.addEventListener("chargingchange",u);b.addEventListener("levelchange",u)}).catch(()=>{})}catch(e){}};
  const PI=Math.PI,TAU=PI*2,ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  /* 石台外圍山坡的剖面：[離石台邊多遠, 比石台地面低多少]；山坡模型、飄雲、雨雪落地高度共用（意見回饋 878） */
  const HILL_P=[[-.2,-.06],[4,-.9],[12,-3.6],[26,-9],[46,-18],[76,-32],[120,-52]];
  const hillY=(r,tr,fl)=>{if(r<=tr)return fl;for(let i=1;i<HILL_P.length;i++){const[a0,b0]=HILL_P[i-1],[a1,b1]=HILL_P[i];if(r<=tr+a1)return fl+b0+(b1-b0)*clamp((r-tr-a0)/(a1-a0),0,1)}return fl+HILL_P[HILL_P.length-1][1]};
  const NAMES={r:{K:"帥",A:"仕",B:"相",N:"傌",R:"俥",C:"炮",P:"兵"},b:{K:"將",A:"士",B:"象",N:"馬",R:"車",C:"砲",P:"卒"}};
  const sideOf=p=>p===p.toUpperCase()?"r":"b";
  const START={r:{K:1,A:2,B:2,N:2,R:2,C:2,P:5},b:{K:1,A:2,B:2,N:2,R:2,C:2,P:5}};
  /*CAPBASE{ 11/13（開發者在十三星系「紫淵・破軍幻影」重炮陣看到盤邊一開局就排著兩顆象、黑洞塔防星門還沒落下的援軍也被當成被吃）：
     被吃的子改用「這盤的開局局面」當基準。App 傳 ex.start（開局 FEN，只看棋盤那段）；沒傳＝標準全副（跟以前一樣）。
     每種子的基準＝max(開局的顆數, 這盤畫過的最多顆數)：星門中途落下的子之後被吃也算得到。這一段只放純函式，tools/test-park3d-capbase.js 照 CAPBASE 標記抽出來測。
     capCnt(board)→{r:{K:n…},b:{…}}；capFen(fen)＝開局 FEN 的子數；capPeak(peak,board)＝更新「畫過的最多顆數」；capBase(start,peak)＝基準；capLost(board,base)→{r:[…],b:[…]}（照 RCNBAP、黑方小寫） */
  const capCnt=board=>{const o={r:{},b:{}};(board||[]).forEach(p=>{if(p){const s=p===p.toUpperCase()?"r":"b",k=p.toUpperCase();o[s][k]=(o[s][k]||0)+1}});return o};
  const capFen=f=>{const o={r:{},b:{}};for(const ch of String(f||"").split(" ")[0])if(/[a-zA-Z]/.test(ch)){const s=ch===ch.toUpperCase()?"r":"b",k=ch.toUpperCase();o[s][k]=(o[s][k]||0)+1}return o};
  const capPeak=(peak,board)=>{const c=capCnt(board),o=peak||{r:{},b:{}};for(const s of["r","b"])for(const k in c[s])o[s][k]=Math.max(o[s][k]||0,c[s][k]);return o};
  const capBase=(start,peak)=>{const S0={K:1,A:2,B:2,N:2,R:2,C:2,P:5},st=start?capFen(start):null,o={r:{},b:{}};for(const s of["r","b"])for(const k of"KABNRCP"){const a=st?(st[s][k]||0):S0[k],b=peak&&peak[s]?(peak[s][k]||0):0;o[s][k]=Math.max(a,b)}return o};
  const capLost=(board,base)=>{const c=capCnt(board),out={r:[],b:[]};for(const s of["r","b"])for(const k of"RCNBAP")for(let n=((base&&base[s]&&base[s][k])||0)-(c[s][k]||0);n>0;n--)out[s].push(s==="r"?k:k.toLowerCase());return out};
  /*}CAPBASE*/
  const BW=10.4,BH=11.4,TOP=.56;    // 棋盤（含邊）大小、棋盤面高度；格距 1
  // 色彩管理（意見回饋 218）：這版 three（r149）用 encoding，不認 colorSpace；貼圖標成 sRGB、輸出也是 sRGB，顏色才不會被洗白
  let ANI=8;
  const srgb=t=>{if(T.sRGBEncoding!=null)t.encoding=T.sRGBEncoding;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t};
  /* 11/18 第 35 輪 N33-1：黑洞巨盤建場景（create）的那個長任務裡，程式畫的貼圖（木紋、石紋、雜點…）約 100ms。巨盤 create 期間（CVQ 不是 null）先只建畫布和貼圖，
     畫的動作排隊（create 最後分段畫，每段 30ms 讓出主執行緒；淡入前等畫完）；在畫之前有人要用這張畫布（getContext）就先把它畫好，順序不會亂 */
  let CVQ=null;
  /* 12/21 Android 正式候選 0453 破圖（模擬器 xq_api36、WebView 133）：程式畫的貼圖（棋盤、棋面）用 GPU 加速畫布時，上傳成 WebGL 貼圖要在 GPU 裡複製，
     偶爾只複製到一個三角形，另一半變黑褐色（棋盤沿對角線黑一半、車／將／砲棋面黑半邊；首頁切寫實不重載後開局最常見，再傳一次就好）。
     這種畫布第一次取 2d 時加 willReadFrequently（C2D），改用 CPU 畫布，上傳走一般像素路徑，不經 GPU 複製；畫的內容不變 */
  const C2D={willReadFrequently:true};
  function cv(w,h,f){const c=document.createElement("canvas");c.width=w;c.height=h;const t=srgb(new T.CanvasTexture(c));t.anisotropy=ANI;
    if(CVQ){let dn=false;const gc=HTMLCanvasElement.prototype.getContext,job=()=>{if(dn)return;dn=true;try{delete c.getContext}catch(e){}f(gc.call(c,"2d",C2D),w,h);t.needsUpdate=true};c.getContext=function(){job();return gc.apply(c,arguments)};CVQ.push(job)}
    else f(c.getContext("2d",C2D),w,h);return t}
  const noise=(g,w,h,n,a,b)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${a},${Math.random()*b})`;const s=1+Math.random()*3;g.fillRect(Math.random()*w,Math.random()*h,s,s)}};
  // ---------- 貼圖 ----------
  // 棋盤：較深的蜂蜜色木紋＋深褐粗線，在灰色石桌上一眼就看得出來；貼圖解析度提高，iPhone 上線條不糊
  // 朝代造型（意見回饋 216）：App 傳來目前朝代的棋盤底圖、格線色、棋子底圖、字色、字形；跟平面棋盤同一套
  /* 12/20 寫實環景（Astra ASTRA-ERA-REAL-60-BH4）：跟首頁 hmArtCur 同一個設定（localStorage m_homeArt 的 JSON＝"real"），建場景時讀一次；
     只換 pkRealSet 登記過的 64 張（data/eramap、pano、park → 同檔名的 -real 資料夾），寫實圖載不到退同名原圖、pkFailed 記住這次不再試。預設「目前」時網址完全不動 */
  const pkRealSet=new Set(["data/eramap/han.webp","data/eramap/han_m.webp","data/eramap/ming.webp","data/eramap/ming_m.webp","data/eramap/nanbei.webp","data/eramap/nanbei_m.webp","data/eramap/qin.webp","data/eramap/qin_m.webp","data/eramap/qing.webp","data/eramap/qing_m.webp","data/eramap/sanguo.webp","data/eramap/sanguo_m.webp","data/eramap/song.webp","data/eramap/song_m.webp","data/eramap/sui.webp","data/eramap/sui_m.webp","data/eramap/tang.webp","data/eramap/tang_m.webp","data/eramap/weijin.webp","data/eramap/weijin_m.webp","data/eramap/wudai.webp","data/eramap/wudai_m.webp","data/eramap/yuan.webp","data/eramap/yuan_m.webp","data/pano/han_ground.webp","data/pano/han_sky.webp","data/pano/ming_ground.webp","data/pano/ming_sky.webp","data/pano/nanbei_ground.webp","data/pano/nanbei_sky.webp","data/pano/qin_ground.webp","data/pano/qin_sky.webp","data/pano/qing_ground.webp","data/pano/qing_sky.webp","data/pano/sanguo_ground.webp","data/pano/sanguo_sky.webp","data/pano/song_ground.webp","data/pano/song_sky.webp","data/pano/sui_ground.webp","data/pano/sui_sky.webp","data/pano/tang_ground.webp","data/pano/tang_sky.webp","data/pano/weijin_ground.webp","data/pano/weijin_sky.webp","data/pano/wudai_ground.webp","data/pano/wudai_sky.webp","data/pano/yuan_ground.webp","data/pano/yuan_sky.webp","data/park/bh_far2.webp","data/park/bh_layer2.webp","data/park/bh_layer3b.webp","data/park/blackhole_360.webp","data/park/han_360.webp","data/park/ming_360.webp","data/park/nanbei_360.webp","data/park/qin_360.webp","data/park/qing_360.webp","data/park/sanguo_360.webp","data/park/song_360.webp","data/park/sui_360.webp","data/park/tang_360.webp","data/park/weijin_360.webp","data/park/wudai_360.webp","data/park/yuan_360.webp"]),pkFailed=new Set();
  function pkUseReal(){try{return JSON.parse(localStorage.getItem("m_homeArt"))==="real"}catch(e){return false}}
  function pkRoute(src,real){
    if(typeof src!=="string")return src;
    const k=src.split(/[?#]/)[0].replace("-real/","/");
    if(!pkRealSet.has(k))return src;
    return (real&&!pkFailed.has(k)?k.replace(/^(data[/][^/]+)/,"$1-real"):k)+src.slice(src.split(/[?#]/)[0].length)
  }
  let LOOK=null;const imgCache={};
  // inflight＝還在下載的圖片（意見回饋 249：全部載好才顯示公園，不先閃一下舊款的程式畫面）
  const inflight=new Set();
  const loadImg=(src,cb)=>{if(!src)return null;const c=imgCache[src];if(c){if(c.complete&&c.naturalWidth)return c;c.addEventListener("load",()=>cb&&cb(),{once:true});return null}
    const im=new Image();im.decoding="async";inflight.add(im);const off=()=>inflight.delete(im);im.addEventListener("load",off,{once:true});im.addEventListener("error",off,{once:true});
    const plain=pkRoute(src,false);
    if(plain!==src){
      imgCache[src]=im;
      im.addEventListener("load",()=>cb&&cb(),{once:true});
      im.addEventListener("error",()=>{
        pkFailed.add(plain.split(/[?#]/)[0]);
        const back=()=>{const base=imgCache[plain];if(!base||!base.naturalWidth)return;imgCache[src]=base;im.dispatchEvent(new Event("load"))};
        if(loadImg(plain,back))back()
      },{once:true});
      im.src=src;return null
    }
    im.src=src;imgCache[src]=im;im.addEventListener("load",()=>cb&&cb(),{once:true});
    /* 意見回饋 486、487（宋朝環景一直是黑的，重開也一樣）：手機快取裡那張圖壞了，解碼失敗——把壞的快取刪掉、繞過快取重抓一次（下次開會重新存一份好的） */
    if(!/[?&]fresh=/.test(src))im.addEventListener("error",()=>{try{const u=new URL(src,location.href).href;if(window.caches)caches.keys().then(ks=>ks.forEach(k=>caches.open(k).then(c=>c.delete(u)))).catch(()=>{})}catch(e){}
      const retry=n=>setTimeout(()=>{const r=new Image();r.decoding="async";inflight.add(r);const off2=()=>inflight.delete(r);r.addEventListener("load",()=>{off2();imgCache[src]=r;cb&&cb()},{once:true});r.addEventListener("error",()=>{off2();if(n<2)retry(n+1)},{once:true});r.src=src+(src.includes("?")?"&":"?")+"fresh="+Date.now()},[1200,4000,10000][n]);retry(0)},{once:true});   /* 11/13：網路一時抓不到（環景整張空白）就再試，最多 3 次：1.2、4、10 秒後 */
    return null};
  const boardTex=(onReady,paint=drawBoard)=>{const t=MOB?cv(1040,1140,(g,w,h)=>paint(g,w,h,onReady)):cv(1560,1710,(g,w,h)=>paint(g,w,h,onReady));return t};
  /* hspx（開發者 11/12「把黑洞的楚河漢界改畫成宇宙感的味道，請 Gemini 發揮」）：巨盤模式（黑洞星盤，create 設 BRIVER）河界換成 Gemini 畫的星河長條 data/park/bh_river.webp，
     「楚河」「漢界」用程式寫發光金字（Gemini 不寫字，免得寫錯） */
  let BRIVER=null;
  function drawRiver(g,w,h,onReady){const im=loadImg(BRIVER,onReady);if(!im)return;const u=w/BW,X=c=>(c+1.2)*u,Y=r=>(r+1.2)*u,x0=X(0)-.03*u,x1=X(8)+.03*u,y0=Y(4)+.05*u,y1=Y(5)-.05*u,ry=(y0+y1)/2,T4=[["楚",1.2],["河",2.6],["漢",5.4],["界",6.8]];
    /* 意見回饋 897（開發者 11/15「黑洞大棋盤鏡像的楚河漢界沒有明顯的字跡，上下兩邊都要完美鏡像對稱」）：原本淡金字寫在亮金星河上、只有一圈細褐邊，正面和鏡像面都讀不出來。
       改成先鋪一圈深色粗邊（墨紫）、再填亮白金字，外面留一點金色光暈；字稍微放大。正面（bplane）和鏡像面（BRV）用的是同一支，兩面一起變清楚、位置一樣 */
    g.save();g.drawImage(im,x0,y0,x1-x0,y1-y0);g.font=`900 ${.66*u}px ${SERIF}`;g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
    g.shadowColor="rgba(255,196,96,.98)";g.shadowBlur=.32*u;g.lineWidth=.13*u;g.strokeStyle="rgba(22,12,40,.94)";for(const[t,c]of T4)g.strokeText(t,X(c),ry);
    g.shadowBlur=0;g.fillStyle="#FFE9A8";for(const[t,c]of T4)g.fillText(t,X(c),ry);g.restore()}
  /* 開發者 11/12「黑洞的大棋盤不夠大，請 Gemini 重新設計黑洞風格的神秘棋盤」：Gemini 畫的星石盤面底圖（bh_board.webp，無格線），格線、九宮由程式用淡金色畫上（才跟棋子位置對齊），河界照舊疊星河 */
  let BBOARD=null;
  function drawBhBoard(g,w,h,onReady){const u=w/BW,im=loadImg(BBOARD,onReady);g.fillStyle="#0A0B1E";g.fillRect(0,0,w,h);if(im)g.drawImage(im,0,0,w,h);
    const X=c=>(c+1.2)*u,Y=r=>(r+1.2)*u,ln=(a,b,c,d)=>{g.beginPath();g.moveTo(X(a),Y(b));g.lineTo(X(c),Y(d));g.stroke()};g.lineCap="round";g.strokeStyle="rgba(216,200,151,.62)";g.shadowColor="rgba(255,236,190,.4)";g.shadowBlur=.08*u;   /* 11/12 ChatGPT 細修報告（story/chatgpt_app/121）：格線淡金偏月白 #d8c897、略細，不搶角色 */
    g.lineWidth=.042*u;g.strokeRect(X(0)-.13*u,Y(0)-.13*u,8.26*u,9.26*u);g.lineWidth=.028*u;for(let r=0;r<10;r++)ln(0,r,8,r);for(let c=0;c<9;c++){if(c===0||c===8)ln(c,0,c,9);else{ln(c,0,c,4);ln(c,5,c,9)}}
    ln(3,0,5,2);ln(5,0,3,2);ln(3,7,5,9);ln(5,7,3,9);
    /* 開發者 11/12 hspx「黑洞棋盤的四個方向 L 也要補上去」：炮位、兵卒位四角的 L 記號（跟一般棋盤 mark 一樣的畫法，邊線那一側不畫） */
    {const d=.09*u,l=.2*u,mk=(c,r)=>{for(const sx of[-1,1])for(const sy of[-1,1]){if((c===0&&sx<0)||(c===8&&sx>0))continue;const x=X(c)+sx*d,y=Y(r)+sy*d;g.beginPath();g.moveTo(x+sx*l,y);g.lineTo(x,y);g.lineTo(x,y+sy*l);g.stroke()}};
      g.lineWidth=.024*u;for(const r of[2,7])for(const c of[1,7])mk(c,r);for(const r of[3,6])for(const c of[0,2,4,6,8])mk(c,r)}
    g.shadowBlur=0}
  function drawBoard(g,w,h,onReady){try{if(BBOARD)drawBhBoard(g,w,h,onReady);else drawBoard0(g,w,h,onReady)}finally{if(BRIVER)try{drawRiver(g,w,h,onReady)}catch(e){}}}
  function drawBoard0(g,w,h,onReady){const u=w/BW;const L=LOOK,im=L&&L.img?loadImg(L.img,onReady):null;
    if(im&&L.rect){// 平面棋盤座標：格線原點 (40,40)、格距 60；這裡格線原點在 1.2 格處
      const P=v=>((v-40)/60+1.2)*u,[x,y,ww,hh]=L.rect;g.fillStyle="#2a1a10";g.fillRect(0,0,w,h);g.drawImage(im,P(x),P(y),ww/60*u,hh/60*u);
      const X=c=>(c+1.2)*u,Y=r=>(r+1.2)*u,G=L.grid||"#3A1D0A";g.strokeStyle=G;g.lineCap="round";g.lineWidth=6;g.strokeRect(X(0)-.13*u,Y(0)-.13*u,8.26*u,9.26*u);g.lineWidth=4.5;
      for(let r=0;r<10;r++){g.beginPath();g.moveTo(X(0),Y(r));g.lineTo(X(8),Y(r));g.stroke()}
      for(let c=0;c<9;c++){g.beginPath();if(c===0||c===8){g.moveTo(X(c),Y(0));g.lineTo(X(c),Y(9))}else{g.moveTo(X(c),Y(0));g.lineTo(X(c),Y(4));g.moveTo(X(c),Y(5));g.lineTo(X(c),Y(9))}g.stroke()}
      for(const r0 of[0,7]){g.beginPath();g.moveTo(X(3),Y(r0));g.lineTo(X(5),Y(r0+2));g.moveTo(X(5),Y(r0));g.lineTo(X(3),Y(r0+2));g.stroke()}
      // 楚河漢界（意見回饋：朝代棋盤上不見了）：用格線色、粗明體；外圈一道淡淡的反差邊，深色的朝代棋盤上也讀得出來
      if(!L.riverDone){const ry=(Y(4)+Y(5))/2,dark=lum(G.length>=7?G:"#3A1D0A")<.5;   /* 11/10：底圖已經有楚河漢界（朝代橫幅、朝代字形）就不再寫，免得兩層字疊在一起 */g.font=`900 ${.62*u}px ${SERIF}`;g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
        g.strokeStyle=dark?"rgba(255,246,225,.55)":"rgba(20,10,5,.55)";g.lineWidth=.06*u;g.fillStyle=G;
        for(const[t,c]of[["楚",1.2],["河",2.6],["漢",5.4],["界",6.8]]){g.strokeText(t,X(c),ry);g.fillText(t,X(c),ry)}}
      return}
    let gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,"#E2B271");gr.addColorStop(.5,"#D6A361");gr.addColorStop(1,"#C99252");g.fillStyle=gr;g.fillRect(0,0,w,h);
    for(let i=0;i<220;i++){g.strokeStyle=`rgba(${110+Math.random()*40|0},${60+Math.random()*30|0},18,${.05+Math.random()*.09})`;g.lineWidth=1+Math.random()*4;g.beginPath();const y=Math.random()*h;g.moveTo(0,y);
      for(let x=0;x<=w;x+=40)g.lineTo(x,y+Math.sin(x/120+i)*8+Math.random()*2);g.stroke()}
    const X=c=>(c+1.2)*u,Y=r=>(r+1.2)*u;g.strokeStyle="#3A1D0A";g.lineCap="round";
    g.lineWidth=12;g.strokeRect(X(0)-.32*u,Y(0)-.32*u,8.64*u,9.64*u);g.lineWidth=5;
    for(let r=0;r<10;r++){g.beginPath();g.moveTo(X(0),Y(r));g.lineTo(X(8),Y(r));g.stroke()}
    for(let c=0;c<9;c++){g.beginPath();if(c===0||c===8){g.moveTo(X(c),Y(0));g.lineTo(X(c),Y(9))}else{g.moveTo(X(c),Y(0));g.lineTo(X(c),Y(4));g.moveTo(X(c),Y(5));g.lineTo(X(c),Y(9))}g.stroke()}
    for(const r0 of[0,7]){g.beginPath();g.moveTo(X(3),Y(r0));g.lineTo(X(5),Y(r0+2));g.moveTo(X(5),Y(r0));g.lineTo(X(3),Y(r0+2));g.stroke()}
    const mark=(c,r)=>{const d=.09*u,l=.2*u;for(const sx of[-1,1])for(const sy of[-1,1]){if((c===0&&sx<0)||(c===8&&sx>0))continue;const x=X(c)+sx*d,y=Y(r)+sy*d;g.beginPath();g.moveTo(x+sx*l,y);g.lineTo(x,y);g.lineTo(x,y+sy*l);g.stroke()}};
    g.lineWidth=4;for(const r of[2,7])for(const c of[1,7])mark(c,r);for(const r of[3,6])for(const c of[0,2,4,6,8])mark(c,r);
    g.fillStyle="#3A1D0A";g.font=`900 ${.62*u}px "Noto Serif TC","PMingLiU","Songti TC","SimSun",serif`;g.textAlign="center";g.textBaseline="middle";
    const ry=(Y(4)+Y(5))/2;g.fillText("楚",X(1.2),ry);g.fillText("河",X(2.6),ry);g.fillText("漢",X(5.4),ry);g.fillText("界",X(6.8),ry);
    noise(g,w,h,5000,"80,40,15",.07)}
  // 棋子面：象牙色底、粗深色刻字（大字、帶一點浮雕的亮邊與陰影），遠處的黑子也看得清楚
  // 朝代棋子（意見回饋 218）：1024 高解析字面，底圖原尺寸鋪滿（不裁邊），字用朝代字形＋朝代字色，外圈只描一道細反差邊；
  // 棋身側面的顏色取自底圖最外圈（漆器、青銅、青花…各朝代自己的顏色），不再一律米色
  const MOB=(()=>{try{return matchMedia("(pointer:coarse)").matches||innerWidth<820}catch(e){return false}})();
  const freeTex=t=>{try{const im=t&&t.image;if(im&&im.getContext){im.width=1;im.height=1}t&&t.dispose&&t.dispose()}catch(e){}};
  const faceCache={},rimCache={},FN=MOB?512:1024,SERIF='"Noto Serif TC","PMingLiU","Songti TC","SimSun",serif';
  const lum=hex=>{const c=parseInt(hex.slice(1,7),16);return((c>>16)*.3+((c>>8)&255)*.59+(c&255)*.11)/255};
  const bgCache={};
  const bgOf=im=>{const k=im.src;if(bgCache[k]!=null)return bgCache[k];let v=.75;   // 底圖中間（字所在處）的平均亮度
    try{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.drawImage(im,0,0,32,32);const d=g.getImageData(8,8,16,16).data;let t=0;for(let i=0;i<d.length;i+=4)t+=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;v=t/(d.length/4)}catch(e){}
    return bgCache[k]=v};
  const rimOf=im=>{const k=im.src;if(rimCache[k])return rimCache[k];let out="#E9D2A2";
    try{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.drawImage(im,0,0,64,64);const d=g.getImageData(0,0,64,64).data;let r=0,gg=0,b=0,n=0;
      for(let y=0;y<64;y++)for(let x=0;x<64;x++){const q=Math.hypot(x+.5-32,y+.5-32)/32,i=(y*64+x)*4;if(q>.88&&q<.97&&d[i+3]>220){r+=d[i];gg+=d[i+1];b+=d[i+2];n++}}
      if(n)out="#"+[r,gg,b].map(v=>(v/n|0).toString(16).padStart(2,"0")).join("")}catch(e){}
    return rimCache[k]=out};
  // 意見回饋：iPhone 上棋子還是太淡 → 棋子底圖、棋身顏色飽和度 ×1.3、對比 ×1.12（以中間調為準），字色再壓深一點；各朝代的色相不變
  const RS=1.3,RC=1.12,rich1=(v,l)=>clamp((l+(v-l)*RS-128)*RC+128,0,255);
  const hex2=a=>"#"+a.map(v=>(v|0).toString(16).padStart(2,"0")).join("");
  const richHex=h=>{const n=parseInt(h.slice(1,7),16),r=n>>16&255,g=n>>8&255,b=n&255,l=r*.3+g*.59+b*.11;return hex2([rich1(r,l),rich1(g,l),rich1(b,l)])};
  const deepInk=h=>{const n=parseInt(h.slice(1,7),16),r=n>>16&255,g=n>>8&255,b=n&255,l=r*.3+g*.59+b*.11;
    if(l>150)return h;const k=l<60?.72:.84;return hex2([r,g,b].map(v=>clamp((l+(v-l)*1.2)*k,0,255)))};   // 很亮的字色（金字、白字）不動
  const richCache={};
  const richImg=im=>{const k=im.src;if(richCache[k])return richCache[k];const c=document.createElement("canvas");c.width=c.height=FN;const g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(im,0,0,FN,FN);
    try{const id=g.getImageData(0,0,FN,FN),d=id.data;for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;d[i]=rich1(d[i],l);d[i+1]=rich1(d[i+1],l);d[i+2]=rich1(d[i+2],l)}g.putImageData(id,0,0)}catch(e){return im}
    return richCache[k]=c};
  // 字面的漆光：左上一點柔亮、外緣一圈淡淡的暗邊（像斜角），看起來是有厚度的上漆棋子
  const gloss=(g,n)=>{const h=n/2;let gr=g.createRadialGradient(h*.62,h*.55,0,h*.62,h*.55,h*1.05);gr.addColorStop(0,"rgba(255,255,255,.1)");gr.addColorStop(.55,"rgba(255,255,255,.025)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,n,n);
    gr=g.createRadialGradient(h,h,h*.9,h,h,h);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(0,0,0,.28)");g.fillStyle=gr;g.fillRect(0,0,n,n)};
  // 字：先描反差邊（細）、再填字色；字形太細的朝代（GLY_BOLD）再用字色加粗一點
  // 反差邊只在需要的時候描：字色跟底色（底圖中間的平均亮度）差很多就幾乎不描，差不多才描明顯一點（不會一律白邊，紅字變粉紅）
  const glyph=(g,n,ch,ink,gly,bold,bg)=>{const h=n/2,li=lum(ink),need=clamp(1-(Math.abs(li-(bg==null?.75:bg))-.15)/.4,.15,1),halo=li>.5?`rgba(0,0,0,${.8*need})`:`rgba(255,255,255,${.85*need})`;g.lineJoin="round";g.lineCap="round";
    if(gly&&window.Path2D){const P2=new Path2D(gly),k=n*.6/100;g.save();g.translate(h-50*k,h-50*k);g.scale(k,k);
      g.strokeStyle=halo;g.lineWidth=(3+2.4*need)+bold/.31;g.stroke(P2);g.fillStyle=ink;g.fill(P2);if(bold){g.strokeStyle=ink;g.lineWidth=bold/.31;g.stroke(P2)}g.restore();return}
    g.font=`900 ${n*.6|0}px ${SERIF}`;g.textAlign="center";g.textBaseline="middle";const y=h+n*.03;
    g.strokeStyle=halo;g.lineWidth=n*(.016+.014*need);g.strokeText(ch,h,y);g.fillStyle=ink;g.fillText(ch,h,y);g.strokeStyle=ink;g.lineWidth=n*.008;g.strokeText(ch,h,y)};
  /* 意見回饋 399：這個朝代有 Gemini 整套棋子（LOOK.pset），棋面直接貼那一顆的圖（字已經畫在上面） */
  const PSRC=b=>["r","b"].flatMap(s=>"KABRNCP".split("").map(k=>b+s+k+".webp"));
  const faceTex=(ch,red,onReady)=>{const L=LOOK,s=red?"r":"b",im=L&&L.pieces?loadImg(L.pieces[s],onReady):null,key=ch+(im?"|"+L.k:"");if(faceCache[key])return faceCache[key];
    if(L&&L.hc){const k="hc|"+ch+(red?"r":"b");return faceCache[k]||(faceCache[k]=cv(FN,FN,(g,n)=>pkcbFace(g,n,ch,red)))}   /* 高對比棋子（11/13 第 12 輪：黑子改黑底白字，跟平面一致；色弱模式也走這裡，見 PKCB） */
    if(L&&L.pset){const lt=Object.keys(NAMES[s]).find(k=>NAMES[s][k]===ch),src=L.pset+s+lt+".webp",pim=loadImg(src,onReady),pk="ps|"+src;if(faceCache[pk])return faceCache[pk];
      if(pim)return faceCache[pk]=cv(FN,FN,(g,n)=>{g.fillStyle=rimOf(pim);g.fillRect(0,0,n,n);g.imageSmoothingQuality="high";g.drawImage(pim,-n*.03,-n*.03,n*1.06,n*1.06)})}
    if(L&&L.pieces&&!im)return plainFace(ch,red);
    if(L&&L.pieceBg&&!L.pieces&&!L.pset)return tintFace(ch,red,L);   /* 意見回饋 561：照平面棋盤風格的棋子顏色 */
    if(im)return faceCache[key]=cv(FN,FN,(g,n)=>{g.fillStyle=rimOf(im);g.fillRect(0,0,n,n);g.imageSmoothingQuality="high";g.drawImage(richImg(im),-n*.01,-n*.01,n*1.02,n*1.02);gloss(g,n);
      /* 意見回饋 345：公園裡紅黑要一眼分得出來——深色字一律換成鮮紅／純黑，外圈再加一道同色的圈（亮色字的朝代照原本的字色） */
      const ink0=(L.ink&&L.ink[s])||(red?"#B3141B":"#141414"),bright=lum(ink0)>.55,ink=bright?ink0:red?"#D3121A":"#0A0A0A";
      g.strokeStyle=ink;g.lineWidth=n*.04;g.beginPath();g.arc(n/2,n/2,n*.43,0,TAU);g.stroke();
      glyph(g,n,ch,ink,L.gly&&L.gly[ch],L.bold||0,bgOf(im))});
    return plainFace(ch,red)};
  const tintFace=(ch,red,L)=>{const k="tf|"+L.pieceBg+"|"+(L.ink&&L.ink.r)+"|"+(L.ink&&L.ink.b)+"|"+ch;return faceCache[k]||(faceCache[k]=cv(FN,FN,(g,n)=>{const h=n/2;g.fillStyle=L.pieceBg;g.fillRect(0,0,n,n);
    let gr=g.createRadialGradient(h*.75,h*.7,10,h,h,h);gr.addColorStop(0,"rgba(255,255,255,.28)");gr.addColorStop(.7,"rgba(255,255,255,0)");gr.addColorStop(1,"rgba(0,0,0,.18)");g.fillStyle=gr;g.fillRect(0,0,n,n);
    const ink=(L.ink&&L.ink[red?"r":"b"])||(red?"#B3261E":"#1E1A16");g.strokeStyle=ink;g.lineWidth=n*.022;g.beginPath();g.arc(h,h,h*.84,0,TAU);g.stroke();gloss(g,n);glyph(g,n,ch,ink,L.gly&&L.gly[ch],L.bold||0,lum(L.pieceBg))}))};
  // 沒有朝代底圖時的木棋：象牙色、紅黑字、內圈細線
  const plainFace=(ch,red)=>faceCache[ch]||(faceCache[ch]=cv(FN,FN,(g,n)=>{const h=n/2;
    let gr=g.createRadialGradient(h*.75,h*.7,40,h,h,h);gr.addColorStop(0,"#FCEFCB");gr.addColorStop(.75,"#EED19A");gr.addColorStop(1,"#D2A35C");g.fillStyle=gr;g.fillRect(0,0,n,n);
    const ink=red?"#9A0A12":"#0E0E0E";g.strokeStyle=ink;g.lineWidth=n*.022;g.beginPath();g.arc(h,h,h*.84,0,TAU);g.stroke();gloss(g,n);
    glyph(g,n,ch,ink,null,0,.85)}));
  const stoneTex=(base,rep)=>{const t=cv(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);noise(g,w,h,9000,"255,255,255",.12);noise(g,w,h,9000,"0,0,0",.14);
    for(let i=0;i<40;i++){g.fillStyle=`rgba(${Math.random()<.5?"40,40,40":"235,230,220"},${.05+Math.random()*.08})`;g.beginPath();g.arc(Math.random()*w,Math.random()*h,4+Math.random()*16,0,TAU);g.fill()}});
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t};
  /* 11/10 開發者（宋朝園子石台外那圈「整個是土色」）：山坡改成水墨草地——淡綠底、大片淡墨暈染、短草筆觸、零星碎石，不再是一片平平的土黃 */
  const grassTex=(base,inkC,rep)=>{const c=new T.Color(inkC||"#2C3B37"),ir=Math.round(c.r*255),ig=Math.round(c.g*255),ib=Math.round(c.b*255);
    const t=cv(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
      for(let i=0;i<26;i++){const x=Math.random()*w,y=Math.random()*h,r=30+Math.random()*90,gr=g.createRadialGradient(x,y,0,x,y,r),dk=Math.random()<.55;gr.addColorStop(0,dk?`rgba(${ir},${ig},${ib},${.08+Math.random()*.1})`:`rgba(250,248,236,${.08+Math.random()*.1})`);gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
      g.lineCap="round";for(let i=0;i<2200;i++){const x=Math.random()*w,y=Math.random()*h,L=5+Math.random()*11,a=-Math.PI/2+(Math.random()-.5)*.9,bend=(Math.random()-.5)*4;g.strokeStyle=`rgba(${ir},${ig},${ib},${.28+Math.random()*.4})`;g.lineWidth=.7+Math.random()*1.3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+bend,y-L*.55,x+Math.cos(a)*L,y+Math.sin(a)*L);g.stroke()}
      noise(g,w,h,6000,"255,255,255",.08);noise(g,w,h,6000,"0,0,0",.1);
      for(let i=0;i<60;i++){g.fillStyle=`rgba(${Math.random()<.5?"90,88,80":"205,200,188"},${.25+Math.random()*.3})`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,1.5+Math.random()*3,1+Math.random()*2,Math.random()*3,0,TAU);g.fill()}});
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t};
  const paveTex=()=>{const t=cv(512,512,(g,w,h)=>{g.fillStyle="#8F8778";g.fillRect(0,0,w,h);const s=w/4;
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=150+Math.random()*28|0;g.fillStyle=`rgb(${v},${v-8},${v-20})`;g.fillRect(x*s+4,y*s+4,s-8,s-8)}noise(g,w,h,6000,"0,0,0",.12)});
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);return t};
  const bubbleTex=txt=>cv(512,160,(g,w,h)=>{g.fillStyle="rgba(255,253,247,.96)";g.strokeStyle="#3a2618";g.lineWidth=6;const r=50;g.beginPath();g.moveTo(r,6);g.arcTo(w-6,6,w-6,h-30,r);g.arcTo(w-6,h-30,6,h-30,r);g.arcTo(6,h-30,6,6,r);g.arcTo(6,6,w-6,6,r);g.closePath();g.fill();g.stroke();
    g.fillStyle="#3a2618";let fs=54;g.font=`700 ${fs}px "Noto Sans TC","PingFang TC",sans-serif`;const tw=g.measureText(txt).width;if(tw>w-70){fs=Math.max(26,fs*(w-70)/tw|0);g.font=`700 ${fs}px "Noto Sans TC","PingFang TC",sans-serif`}
    g.textAlign="center";g.textBaseline="middle";g.fillText(txt,w/2,(h-30)/2+3)});

  // ---------- 朝代山水背景（水墨）：跟著 App 的朝代主題換天色、墨色、點景與地標 ----------
  // 構圖：石桌在山上的平台，平台外是雲霧山谷；遠景是一張圍繞的水墨長卷（圓柱貼圖），預設視角從兩側上角看得到，拖曳抬頭可看全景
  const ERA={
    classic:{sky:["#8DB3D3","#E7E3D3","#F1E6CC"],ink:"#2F3A36",mist:"#E9E4D4",acc:"#B3141B",acc2:"#E3B341",lm:["pavilion","pine"],tree:"pine"},
    qin:{sky:["#4E4A48","#B8A27C","#D9C39A"],ink:"#1B1714",mist:"#CDBC9C",acc:"#C42A22",acc2:"#14110E",lm:["wall"],tree:"pine"},
    han:{sky:["#7F9DB5","#E4D3B8","#EED9B6"],ink:"#2A1814",mist:"#E6D6BE",acc:"#A3271C",acc2:"#1A1210",lm:["que","pine"],tree:"pine"},
    sanguo:{sky:["#6E7F8C","#D9B98C","#E8B47E"],ink:"#22272B",mist:"#DDCCB4",acc:"#B5381F",acc2:"#2F5D7C",lm:["banners","fort"],tree:"pine"},
    weijin:{sky:["#9DB7A8","#E3E8D8","#EEF0E2"],ink:"#22301F",mist:"#E3E9DA",acc:"#4E6B3A",acc2:"#8A5A2B",lm:["bamboo","hut"],tree:"bamboo"},
    nanbei:{sky:["#93AFC0","#EBD9BC","#F0D9B2"],ink:"#4A3022",mist:"#EADBC4",acc:"#9E4A2A",acc2:"#2F6F6A",lm:["grotto","stupa"],tree:"pine"},
    sui:{sky:["#89A9C6","#DCE3E4","#EADFC8"],ink:"#22394A",mist:"#E1E5E2",acc:"#B3261E",acc2:"#22394A",lm:["canal","pine"],tree:"willow"},
    tang:{sky:["#7FA6CC","#F0D29C","#F4C27A"],ink:"#2C2620",mist:"#F0DDBA",acc:"#D98E2E",acc2:"#2E7D5B",lm:["pagoda","pine"],tree:"pine"},
    wudai:{sky:["#6F8BA6","#D5D1C2","#E2DCC8"],ink:"#1B2533",mist:"#DCDACD",acc:"#C9A24A",acc2:"#23395B",lm:["temple"],tree:"pine",tall:1},
    song:{sky:["#9FC0C4","#E6EAE0","#EFEBDD"],ink:"#2C3B37",mist:"#E5EBE3",acc:"#3E7F6E",acc2:"#B3141B",lm:["bridge","willowP"],tree:"willow"},
    yuan:{sky:["#4F86C6","#BFD9EE","#E8EEE8"],ink:"#2B3A48",mist:"#E3ECEE",acc:"#2456A6",acc2:"#F4F6FA",lm:["yurts"],tree:"pine",flat:1},
    ming:{sky:["#86A5C4","#EDD8B4","#F2D3A0"],ink:"#2A1C18",mist:"#EEDDC2",acc:"#B3261E",acc2:"#F2C14E",lm:["palace","pine"],tree:"pine"},
    qing:{sky:["#8FA9BF","#E8D9C2","#EED6B2"],ink:"#2A1A12",mist:"#E9DCC8",acc:"#C8102E",acc2:"#F2D27A",lm:["moongate","pavilion"],tree:"willow"}};
  const eraKey=()=>{let k="classic";try{const v=JSON.parse(localStorage.getItem("m_era")||"null");if(typeof v==="string"&&ERA[v])k=v}catch(e){}return k};
  const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
  // 背景長卷的幾何（世界座標）：半徑、弧度、上下高度；畫的時候用 PX(角度)、PY(高度) 換算成貼圖像素
  const ERAMAP_R=118;   /* 朝代大地圖的半徑（全景長卷 170 以內） */
  const PAN={r:170,arc:PI*1.2,yb:-170,yt:90,w:3072,h:1024};
  const skyTex=E=>cv(16,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,E.sky[0]);gr.addColorStop(.4,E.sky[1]);gr.addColorStop(.5,E.sky[2]);gr.addColorStop(.56,E.mist);gr.addColorStop(1,E.mist);g.fillStyle=gr;g.fillRect(0,0,w,h)});
  // 開發者用 Gemini 畫的朝代長卷（data/park/<朝代>.webp）：繞成 360 度一整圈（意見回饋：轉頭看旁邊、後面，圖不能斷、不能突然變成程式畫的山、不能有空白）
  // L、R＝圖上左右兩個主景的範圍（0～1）；crop＝只用圖上這一段（秦的原圖是「歷代一條長卷」，只取最左邊秦的長城、烽火台、紅旗、松亭，轉頭才不會看到別朝代的地標）
  // gap＝主景之間多留幾度雲霧（主景段很窄的時候用，不然一圈會擠太多份）
  /* 意見回饋 421（構圖）：長卷的地平線原本壓在 -42 度（以前鏡頭高 16 時定的），鏡頭拉高到 27 後整幅山水都沉到平台邊以下，轉頭只看到一片白；
     改成 -24 度：從預設視角看，長卷下緣（近景草地）剛好藏在平台邊後面，平台像坐落在山水裡（不再像一座高高的石台），轉頭時中景的城樓、遠景的山都露出來 */
  const PANO_HOR=window.__HOR!=null?window.__HOR:-24;
  const BG_IMG={qin:{src:"data/park/qin.webp",crop:[0,.34],L:[.02,.165],R:[.2,.33],gap:0},han:{src:"data/park/han.webp",L:[.08,.35],R:[.65,.92]},classic:{src:"data/park/classic.webp",L:[.06,.36],R:[.64,.94]},sanguo:{src:"data/park/sanguo.webp",L:[.05,.35],R:[.62,.94]},
    // 新做法（開發者用 Gemini 畫前、右、後、左 4 張，tools/stitch_pano.py 接成一整圈）：pano＝整圈長圖，直接貼滿 360 度
    // hz＝原圖地平線的高度（由上往下 0～1）；hor＝地平線放在鏡頭的仰角幾度（負＝往下看；平台在山上，往外看是俯瞰山谷）；rot＝整圈再轉幾度（正＝往右）
    tang:{src:"data/park/tang_360.webp",pano:true,hz:.58,hor:PANO_HOR,rot:0}};
  // 其他 12 個朝代也換成 Gemini 畫的整圈背景（同一套規格）
  for(const k of["classic","qin","han","sanguo","weijin","nanbei","sui","wudai","song","yuan","ming","qing"])BG_IMG[k]={src:"data/park/"+k+"_360.webp",pano:true,hz:.58,hor:PANO_HOR,rot:0};   // 開發者用 Gemini 畫的 13 朝代長卷全部到齊
  /* 藏譜石窟的書冊局部修圖，使用新網址讓既有環景快取不會蓋掉新版。 */
  BG_IMG.classic.src="data/park/classic_360_bookcliff.webp";
  // 開發者用 Gemini 畫的朝代道具（data/park3d/<朝代>/：tree1、tree2、bench、stool、lantern、cup、tabletop 去背 webp，下緣＝落地／落桌的地方）
  // 有列在這裡的朝代：樹、長椅、凳子、燈籠、茶杯都換成手繪立牌，桌面換成手繪桌面；其他朝代照舊用程式做的 3D 家具。新增朝代＝放圖＋這裡加一行
  // top＝桌面圖上圓桌面的圓心 x、y、半徑（像素，1024 的圖）
  // lamp＝燈籠怎麼擺：stand＝自己有燈座，立在地上（h＝高度）；hang＝吊著的燈籠，另外做一根立柱和橫桿吊起來；glow＝燭光在圖上的高度（由下往上 0～1）
  const PROP_IMG={tang:{top:[511,510,489]},
    classic:{lamp:{hang:1,h:7.5,glow:.5}},qin:{lamp:{h:8,glow:.85}},han:{lamp:{h:7.5,glow:.62}},sanguo:{lamp:{h:10,glow:.6}},
    weijin:{lamp:{h:7,glow:.5}},nanbei:{lamp:{h:8,glow:.55}},sui:{lamp:{hang:1,h:8,glow:.5}},wudai:{lamp:{hang:1,h:8,glow:.5}},
    song:{lamp:{h:11,glow:.7}},yuan:{lamp:{h:11,glow:.7}},ming:{lamp:{h:9,glow:.7}},qing:{lamp:{h:10,glow:.72}}};
  // 原圖前處理（每張圖只做一次）：每一列的宣紙色、墨色加深一點、找出太陽並另做一份「沒有太陽」的（正面以外的段落用，一圈才不會有好幾個太陽）
  const panPrep={};
  function prepPan(im){const k=im.src;if(panPrep[k])return panPrep[k];
    const iw=im.naturalWidth,ih=im.naturalHeight,mk=()=>{const c=document.createElement("canvas");c.width=iw;c.height=ih;return c},c=mk(),g=c.getContext("2d");g.drawImage(im,0,0);
    const id=g.getImageData(0,0,iw,ih),d=id.data,lumA=new Float32Array(iw*ih);for(let i=0;i<iw*ih;i++)lumA[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
    // 每一列的紙色：該列亮度第 80～97 百分位的像素平均（避開墨色、也避開最亮的日光），再上下平滑；滿版都是山的列（秦）不能當紙色，拉回圖頂的紙色
    let row=new Float32Array(ih*3);const rowL=new Float32Array(ih);
    for(let y=0;y<ih;y++){const ls=lumA.subarray(y*iw,y*iw+iw),srt=Float32Array.from(ls).sort(),lo=srt[iw*.8|0],hi=srt[iw*.97|0];let r=0,gg=0,b=0,n=0;
      for(let x=0;x<iw;x++)if(ls[x]>=lo&&ls[x]<=hi){const i=(y*iw+x)*4;r+=d[i];gg+=d[i+1];b+=d[i+2];n++}n=n||1;row[y*3]=r/n;row[y*3+1]=gg/n;row[y*3+2]=b/n}
    {const sm=new Float32Array(ih*3);for(let y=0;y<ih;y++)for(let q=0;q<3;q++){let t=0,n=0;for(let j=-16;j<=16;j++){const yy=y+j;if(yy>=0&&yy<ih){t+=row[yy*3+q];n++}}sm[y*3+q]=t/n}row=sm}
    {const n0=Math.max(2,ih*.04|0),G=[0,0,0];for(let y=0;y<n0;y++)for(let q=0;q<3;q++)G[q]+=row[y*3+q]/n0;const GL=G[0]*.3+G[1]*.59+G[2]*.11;
      for(let y=0;y<ih;y++){const l=row[y*3]*.3+row[y*3+1]*.59+row[y*3+2]*.11,w=clamp((GL-6-l)/14,0,1);for(let q=0;q<3;q++)row[y*3+q]+=(G[q]-row[y*3+q])*w}}
    for(let y=0;y<ih;y++)rowL[y]=row[y*3]*.3+row[y*3+1]*.59+row[y*3+2]*.11;
    // 天空的大片暖色暈（漢、經典的圖頂中間比較深）：用很模糊的版本找出「比紙色暗、但不是墨」的低頻色偏，從上半部扣掉；
    // 不然一圈重複好幾份，每份頂上都有一塊深色暈，邊緣還看得出是一段一段的
    {const bw=Math.max(4,iw/16|0),bh=Math.max(4,ih/16|0),sm=document.createElement("canvas");sm.width=bw;sm.height=bh;const sg=sm.getContext("2d");sg.imageSmoothingQuality="high";sg.drawImage(c,0,0,bw,bh);
      const up=mk(),ug=up.getContext("2d");ug.imageSmoothingEnabled=true;ug.imageSmoothingQuality="high";ug.drawImage(sm,0,0,iw,ih);const B=ug.getImageData(0,0,iw,ih).data,y1=ih*.5,y0=ih*.3;
      for(let y=0;y<y1;y++){const wr=y<y0?1:(y1-y)/(y1-y0);for(let x=0;x<iw;x++){const i=(y*iw+x)*4,dr=B[i]-row[y*3],dg=B[i+1]-row[y*3+1],db=B[i+2]-row[y*3+2],dl=dr*.3+dg*.59+db*.11;
        if(dl>=0)continue;const k=wr*clamp((34+dl)/20,0,1);if(k>0){d[i]-=dr*k;d[i+1]-=dg*k;d[i+2]-=db*k}}}}
    // 墨色加深一點（只拉開跟紙色的差距、紙色不變）：放大 1.5 倍後不會灰灰糊糊的
    for(let y=0;y<ih;y++)for(let x=0;x<iw;x++){const i=(y*iw+x)*4;for(let q=0;q<3;q++){const p=row[y*3+q],v=d[i+q];d[i+q]=v<p?p+(v-p)*1.12:v}}
    g.putImageData(id,0,0);
    // 太陽：上半部（前 45% 列）比該列紙色亮最多的一團（8×8 格平均，避開最左右 5%）
    const C=8,gw=iw/C|0,gh=(ih*.45)/C|0,ex=new Float32Array(gw*gh);let best=0,bx=0,by=0;
    for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){let t=0;for(let y=j*C;y<j*C+C;y++)for(let x=i*C;x<i*C+C;x++)t+=lumA[y*iw+x]-rowL[y];t/=C*C;ex[j*gw+i]=t;if(i>gw*.05&&i<gw*.95&&t>best){best=t;bx=i;by=j}}
    const N=mk();N.getContext("2d").drawImage(c,0,0);
    if(best>4){let rr=1;while(bx+rr<gw&&ex[by*gw+bx+rr]>best*.3)rr++;const sx=(bx+.5)*C,sy=(by+.5)*C,R0=Math.max(14,rr*C+4)*1.15,R1=R0*2.3;
      const q=N.getContext("2d"),nd=q.getImageData(0,0,iw,ih),dd=nd.data;
      for(let y=Math.max(0,sy-R1|0);y<Math.min(ih,sy+R1);y++)for(let x=Math.max(0,sx-R1|0);x<Math.min(iw,sx+R1);x++){const r=Math.hypot(x-sx,y-sy);if(r>=R1)continue;
        const w=r<=R0?1:1-(r-R0)/(R1-R0),i=(y*iw+x)*4,l=dd[i]*.3+dd[i+1]*.59+dd[i+2]*.11,e=clamp((l-rowL[y])/5,0,1)*w*w*(3-2*w);
        if(e>0)for(let k2=0;k2<3;k2++)dd[i+k2]+=(row[y*3+k2]-dd[i+k2])*e}
      q.putImageData(nd,0,0)}
    return panPrep[k]={A:c,N,row,ih,iw}};
  const rgbS=(a,i)=>`rgb(${a[i*3]|0},${a[i*3+1]|0},${a[i*3+2]|0})`;
  // 畫整圈長卷（貼圖寬＝360 度）：圖切成「左主景段」A＝[起點, m]、「右主景段」B＝[m, 終點]（m＝兩主景之間的雲霧），保持原圖長寬比、不拉伸，
  // 沿圓周輪流擺 A、B、A′、B′、A、B…（′＝左右鏡像；同一個主景不會緊挨著自己）；正面 A 在 -18 度、B 在 +18 度（預設視角的兩個上角）。
  // 每段左右邊緣寬幅淡化，接縫再蓋一團同色雲霧；圖的上下鋪滿從圖上取的宣紙色（天空球也換成同色），整圈看起來是同一張長卷
  function drawUserPan(g,W,H,im,cfg){const P=prepPan(im),iw=P.iw,ih=P.ih,dh=H*(cfg.h||.56),y0=Math.round(H*(cfg.hy||.743)-dh*.6),dhc=Math.ceil(dh);
    // 高度：預設視角（往下看棋盤）畫面最上緣大約是仰角 -28 度，所以把圖往下放、放大一點，讓主景的屋頂、樹梢落在長椅兩側上角看得到的地方
    const pxD=W/360,ADEG=iw/ih*(dh/H*(PAN.yt-PAN.yb))/PAN.r*180/PI,X=d=>(d/360+.5)*W,DEG=18;   // ADEG＝整張原圖在圓柱上的寬度（度）
    const cr=cfg.crop||[0,1],m=(cfg.L[1]+cfg.R[0])/2,cL=(cfg.L[0]+cfg.L[1])/2,cR=(cfg.R[0]+cfg.R[1])/2;
    const SEG=[{a0:cr[0],a1:m,c:cL},{a0:m,a1:cr[1],c:cR}],nat=(cR-cL)*ADEG+(cfg.gap||0),n=Math.max(4,2*Math.ceil(((360-2*DEG)/nat+1)/2-.25)),S=(360-2*DEG)/(n-1);
    // 底：每一列的紙色（圖外延伸頂列、底列的顏色）；最上緣淡出到天空球（同色，看不出邊）
    const col=document.createElement("canvas");col.width=1;col.height=H;const cg=col.getContext("2d");
    for(let y=0;y<H;y++){const yy=clamp(Math.round((y-y0)/dh*ih),0,ih-1);cg.fillStyle=rgbS(P.row,yy);cg.globalAlpha=Math.min(1,y/(H*.1));cg.fillRect(0,y,1,1)}
    g.clearRect(0,0,W,H);g.imageSmoothingEnabled=true;g.drawImage(col,0,0,1,H,0,0,W,H);
    const off=document.createElement("canvas");off.width=W;off.height=dhc;const o=off.getContext("2d");o.imageSmoothingEnabled=true;o.imageSmoothingQuality="high";
    const put=(c,x)=>{o.drawImage(c,x,0);if(x<0)o.drawImage(c,x+W,0);if(x+c.width>W)o.drawImage(c,x-W,0)};
    const joints=[];
    for(let k=0;k<n;k++){const sg=SEG[k%2],mir=(k>>1)%2===1,p=k===0?-DEG:k===1?DEG:DEG+(k-1)*S,src=k<2?P.A:P.N;
      const wd=(sg.a1-sg.a0)*ADEG,w=Math.max(2,Math.round(wd*pxD)),fw=Math.min(12,wd*.24)*pxD,x0=Math.round(X(p)-(mir?sg.a1-sg.c:sg.c-sg.a0)*ADEG*pxD);
      const c=document.createElement("canvas");c.width=w;c.height=dhc;const q=c.getContext("2d");q.imageSmoothingEnabled=true;q.imageSmoothingQuality="high";
      if(mir){q.translate(w,0);q.scale(-1,1)}q.drawImage(src,sg.a0*iw,0,(sg.a1-sg.a0)*iw,ih,0,0,w,dh);q.setTransform(1,0,0,1,0,0);
      // 左右淡出的邊不是一條直線：每一小段高度的淡出位置跟寬度都跟著起伏（像雲霧的邊），看不出「切一刀」的直邊
      // （遮罩先畫在另一張畫布上再一次套用：destination-in 會把沒畫到的地方全部清掉）
      const mk2=document.createElement("canvas");mk2.width=w;mk2.height=dhc;const mq=mk2.getContext("2d"),ph=k*2.1+.7,BH=4;
      for(let y=0;y<dhc;y+=BH){const t=y/dhc*TAU,wl=(.5*Math.sin(t*1.3+ph)+.3*Math.sin(t*3.7+ph*2))*fw*.45,wr=(.5*Math.sin(t*1.1+ph*1.7)+.3*Math.sin(t*3.3+ph*.6))*fw*.45,
          a0=clamp(fw*.5+wl-fw*.5,0,w*.45),a1=clamp(fw*1.1+wl,a0+4,w*.48),b1=clamp(w-fw*.5+wr-fw*.5,w*.55,w),b0=clamp(w-fw*1.1+wr,w*.52,b1-4),gr=q.createLinearGradient(0,0,w,0);
        gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(a0/w,"rgba(0,0,0,0)");gr.addColorStop(a1/w,"#000");gr.addColorStop(b0/w,"#000");gr.addColorStop(b1/w,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(0,0,0,0)");
        mq.fillStyle=gr;mq.fillRect(0,y,w,BH)}
      q.globalCompositeOperation="destination-in";q.drawImage(mk2,0,0);put(c,x0);if(k>=1)joints.push(p+S/2)}
    // 接縫的雲霧：同一列的紙色，水平方向中間濃、兩邊淡，下半部濃一點（像山谷升起的霧）
    {const mc=document.createElement("canvas"),mw=Math.round(26*pxD);mc.width=mw;mc.height=dhc;const q=mc.getContext("2d");q.drawImage(col,0,y0,1,dhc,0,0,mw,dhc);q.globalCompositeOperation="destination-in";
      const hx=q.createLinearGradient(0,0,mw,0);hx.addColorStop(0,"rgba(0,0,0,0)");hx.addColorStop(.5,"rgba(0,0,0,.7)");hx.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=hx;q.fillRect(0,0,mw,dhc);
      const vy=q.createLinearGradient(0,0,0,dhc);vy.addColorStop(0,"rgba(0,0,0,.35)");vy.addColorStop(.45,"rgba(0,0,0,.75)");vy.addColorStop(.8,"#000");vy.addColorStop(1,"#000");q.fillStyle=vy;q.fillRect(0,0,mw,dhc);
      for(const j of joints)put(mc,Math.round(X(((j+180)%360+360)%360-180)-mw/2))}
    // 意見回饋 233：兩段主景之間（還有原圖本來就留白的地方）不能是一大片空白：補上淡淡的層層遠山、雲霧、墨點小樹，墨色取自原圖；
    // 只畫在「空白」處（透明、或接近該列紙色的地方，低解析度遮罩再模糊），不會蓋到原圖的山水
    {let s=17;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
      const ic=(()=>{const c=document.createElement("canvas");c.width=64;c.height=32;const q=c.getContext("2d");q.drawImage(P.A,0,0,64,32);const d=q.getImageData(0,0,64,32).data,a=[];
        for(let i=0;i<d.length;i+=4)a.push([d[i]*.3+d[i+1]*.59+d[i+2]*.11,d[i],d[i+1],d[i+2]]);a.sort((x,y)=>x[0]-y[0]);const n=Math.max(1,a.length*.08|0);let r=0,gg=0,b=0;for(let i=0;i<n;i++){r+=a[i][1];gg+=a[i][2];b+=a[i][3]}
        return"#"+[r,gg,b].map(v=>clamp(v/n|0,0,255).toString(16).padStart(2,"0")).join("")})();
      const sw=W>>3,shh=Math.max(8,dhc>>3),id=o.getImageData(0,0,W,dhc).data;let E0=new Float32Array(sw*shh);
      for(let y=0;y<shh;y++){const yy=Math.min(dhc-1,y*8+4),ry=clamp(Math.round(yy/dh*ih),0,ih-1),pr=P.row[ry*3],pg=P.row[ry*3+1],pb=P.row[ry*3+2];
        for(let x=0;x<sw;x++){let e=0;for(let k=0;k<4;k++){const i=(yy*W+x*8+k*2)*4,a=id[i+3]/255,dd=Math.abs(id[i]-pr)+Math.abs(id[i+1]-pg)+Math.abs(id[i+2]-pb);e+=(1-a)+a*clamp(1-(dd-10)/45,0,1)}E0[y*sw+x]=e/4}}
      for(let pass=0;pass<3;pass++){const E1=new Float32Array(sw*shh);for(let y=0;y<shh;y++)for(let x=0;x<sw;x++){let t=0,n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const yy=y+dy;if(yy<0||yy>=shh)continue;t+=E0[yy*sw+((x+dx+sw)%sw)];n++}
        const v=t/n;E1[y*sw+x]=Math.min(v,E0[y*sw+x]*.5+v*.5)}E0=E1}
      const mk=document.createElement("canvas");mk.width=sw;mk.height=shh;const mg=mk.getContext("2d"),md=mg.createImageData(sw,shh);for(let i=0;i<sw*shh;i++){md.data[i*4+3]=clamp((E0[i]-.25)/.6,0,1)*255|0}mg.putImageData(md,0,0);
      const R=document.createElement("canvas");R.width=W;R.height=dhc;const rg=R.getContext("2d");
      // 三層遠山（越遠越淡、越高），每層稜線下面淡出成雲霧；稜線用週期性的正弦和，整圈接得起來
      for(const[base,amp,a,k1,k2]of[[.5,.2,.12,5,13],[.6,.17,.2,7,17],[.72,.13,.3,9,23]]){const ph=[rnd()*9,rnd()*9,rnd()*9],pts=[];let top=dhc;
        for(let x=0;x<=W;x+=8){const t=x/W,v=Math.sin(t*TAU*k1+ph[0])*.55+Math.sin(t*TAU*k2+ph[1])*.3+Math.sin(t*TAU*k2*2+ph[2])*.15,y=dhc*(base-amp*Math.pow(clamp(v*.5+.5,0,1),1.5));pts.push([x,y]);top=Math.min(top,y)}
        const gr=rg.createLinearGradient(0,top,0,dhc*(base+.12));gr.addColorStop(0,hexA(ic,a));gr.addColorStop(.55,hexA(ic,a*.45));gr.addColorStop(1,hexA(ic,0));rg.fillStyle=gr;
        rg.beginPath();rg.moveTo(0,dhc);pts.forEach(p=>rg.lineTo(p[0],p[1]));rg.lineTo(W,dhc);rg.closePath();rg.fill();
        rg.strokeStyle=hexA(ic,a*1.1);rg.lineWidth=1.6;rg.beginPath();pts.forEach((p,i)=>i?rg.lineTo(p[0],p[1]):rg.moveTo(p[0],p[1]));rg.stroke();
        if(a>.25)for(let i=0;i<90;i++){const p=pts[rnd()*pts.length|0],h=6+rnd()*9;rg.fillStyle=hexA(ic,.45);rg.fillRect(p[0]-.8,p[1]-h,1.6,h+2);for(let j=0;j<4;j++){rg.beginPath();rg.ellipse(p[0]+(rnd()-.5)*8,p[1]-h-rnd()*7,4,2.4,0,0,TAU);rg.fill()}}}
      rg.globalCompositeOperation="destination-in";rg.imageSmoothingEnabled=true;rg.imageSmoothingQuality="high";rg.drawImage(mk,0,0,W,dhc);o.drawImage(R,0,0)}
    // 整片上下羽化進紙色：上 16%、下 26%
    o.globalCompositeOperation="destination-in";const fy=o.createLinearGradient(0,0,0,dhc);fy.addColorStop(0,"rgba(0,0,0,0)");fy.addColorStop(.16,"#000");fy.addColorStop(.74,"#000");fy.addColorStop(1,"rgba(0,0,0,0)");o.fillStyle=fy;o.fillRect(0,0,W,dhc);
    g.drawImage(off,0,y0);noise(g,W,H,6000,"120,100,70",.035);
    return{top:rgbS(P.row,0),bot:rgbS(P.row,ih-1)}}
  // 新做法的整圈長圖（pano）：整張圖原樣繞圓柱一圈（不切段、不鏡像、不拉伸），左右兩端本來就接得起來；
  // 圖寬＝貼圖寬（360 度），圖高照原圖比例；圖的上方、下方用圖最上一列、最下一列的顏色往外延伸，再漸變成整列的平均色（天空球、霧也換成這個色）
  const PANO=MOB?{W:2048,H:512,mt:32}:{W:4096,H:1024,mt:64};   // 貼圖大小、圖上方留給天空的像素
  const panoGeo=(cfg,iw,ih)=>{const ppu=PANO.W/(TAU*PAN.r),Hc=(cfg.texH||PANO.H)/ppu,dhW=PANO.W*ih/iw/ppu,   // ppu＝每單位幾像素（水平、垂直一樣，圖不變形）
    top=16+PAN.r*Math.tan((cfg.hor==null?-38:cfg.hor)*PI/180)+(cfg.hz==null?.58:cfg.hz)*dhW;   // 16＝鏡頭高度；地平線放在指定的仰角
    return{Hc,cy:top+PANO.mt/ppu-Hc/2}};
  function drawPano(g,W,H,im,cfg){const iw=im.naturalWidth,ih=im.naturalHeight,dh=Math.round(W*ih/iw),y0=PANO.mt,y1=y0+dh,x0=Math.round((cfg.rot||0)/360*W);
    // 最上一列、最下一列的平均色
    const avg=y=>{try{const c=document.createElement("canvas");c.width=256;c.height=1;const q=c.getContext("2d");q.drawImage(im,0,y,iw,1,0,0,256,1);const d=q.getImageData(0,0,256,1).data;let r=0,gg=0,b=0;
      for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2]}return[r/256|0,gg/256|0,b/256|0]}catch(e){return[237,227,207]}};
    const A0=avg(0),A1=avg(ih-1),rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;g.clearRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
    for(const ox of[-W,0,W]){const x=x0+ox;if(x>=W||x+W<=0)continue;
      g.drawImage(im,0,0,iw,1,x,0,W,y0);g.drawImage(im,0,ih-1,iw,1,x,y1,W,H-y1);g.drawImage(im,0,0,iw,ih,x,y0,W,dh)}
    // 延伸的部分漸變成平均色（圓柱上下緣跟天空球同色，看不出邊）
    /* 意見回饋 421：長卷抬高後上緣露出來了，最上一列拉長的直條紋會穿幫：上方留白改成平均色，再往圖裡漸變 48 像素 */
    let gr;g.fillStyle=rgba(A0,1);g.fillRect(0,0,W,y0);gr=g.createLinearGradient(0,y0,0,y0+48);gr.addColorStop(0,rgba(A0,1));gr.addColorStop(1,rgba(A0,0));g.fillStyle=gr;g.fillRect(0,y0,W,48);
    gr=g.createLinearGradient(0,y1,0,H);gr.addColorStop(0,rgba(A1,0));gr.addColorStop(1,rgba(A1,1));g.fillStyle=gr;g.fillRect(0,y1,W,H-y1);
    const hx=c=>"#"+c.map(v=>v.toString(16).padStart(2,"0")).join(""),top=hx(A0),bot=hx(A1);
    return{top,bot}}
  // 有朝代長卷的：貼圖改成一整圈（360 度、4096 寬）；圖還沒載入前先用程式畫的山頂著
  function panTex(E,seed){let s=seed||7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,ARC=E.userBg?TAU:PAN.arc;
    return cv(E.userBg?4096:PAN.w,PAN.h,(g,W,H)=>{const PX=d=>(d/(ARC*180/PI)+.5)*W,PY=y=>(PAN.yt-y)/(PAN.yt-PAN.yb)*H,ink=E.ink;
      // 水墨山：一條起伏的稜線往下填墨，上緣濃、往下漸淡入雲霧
      const ridge=(yTop,amp,freq,a,soft)=>{const pts=[],ph=[rnd()*9,rnd()*9,rnd()*9];let top=H;
        for(let x=0;x<=W;x+=8){const t=x/W;let y=Math.sin(t*freq*TAU+ph[0])*.5+Math.sin(t*freq*2.3*TAU+ph[1])*.3+Math.sin(t*freq*5.1*TAU+ph[2])*.12;y=Math.pow(Math.max(0,y*.5+.5),E.flat?1:1.6);
          const py=PY(yTop)+(1-y)*amp;pts.push([x,py]);top=Math.min(top,py)}
        const gr=g.createLinearGradient(0,top,0,top+amp+soft);gr.addColorStop(0,hexA(ink,a));gr.addColorStop(.45,hexA(ink,a*.55));gr.addColorStop(1,hexA(E.mist,0));
        g.fillStyle=gr;g.beginPath();g.moveTo(0,H);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(W,H);g.closePath();g.fill();
        g.strokeStyle=hexA(ink,Math.min(1,a*1.3));g.lineWidth=2;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();return pts};
      const mist=(y,hh,a)=>{const gr=g.createLinearGradient(0,PY(y)-hh,0,PY(y)+hh);gr.addColorStop(0,hexA(E.mist,0));gr.addColorStop(.5,hexA(E.mist,a));gr.addColorStop(1,hexA(E.mist,0));g.fillStyle=gr;g.fillRect(0,PY(y)-hh,W,hh*2)};
      // 天空：上方留給天空球的漸層，這裡只畫太陽與淡雲
      const sx=PX(-38),sy=PY(48);let gr=g.createRadialGradient(sx,sy,0,sx,sy,140);gr.addColorStop(0,"rgba(255,250,232,.95)");gr.addColorStop(.18,"rgba(255,240,205,.7)");gr.addColorStop(1,"rgba(255,230,180,0)");g.fillStyle=gr;g.fillRect(sx-140,sy-140,280,280);
      for(let i=0;i<9;i++){const x=rnd()*W,y=PY(40+rnd()*40),w=160+rnd()*260;g.fillStyle="rgba(255,255,255,.22)";g.beginPath();g.ellipse(x,y,w,10+rnd()*10,0,0,TAU);g.fill()}
      // 遠山（高、淡）→ 中景 → 近景（低、濃）；每層之間夾一道雲霧
      ridge(E.tall?40:E.flat?-30:10,E.tall?260:E.flat?60:170,E.flat?2:3,.24,120);mist(-40,70,.75);
      ridge(E.flat?-55:-35,E.flat?50:150,4,.42,110);mist(-90,60,.8);
      const near=ridge(E.flat?-85:-70,E.flat?40:120,5,.72,90);mist(-140,50,.9);
      const ridgeY=x=>{const i=clamp(Math.round(x/8),0,near.length-1);return near[i][1]};
      // 墨點小樹沿著稜線
      const dotTree=(x,y,k)=>{g.fillStyle=hexA(ink,.7);g.fillRect(x-1,y-10*k,2,10*k);for(let j=0;j<5;j++){g.beginPath();g.ellipse(x+(rnd()-.5)*10*k,y-10*k-rnd()*10*k,5*k,3*k,0,0,TAU);g.fill()}};
      for(let i=0;i<70;i++){const x=rnd()*W;dotTree(x,ridgeY(x)+4,.8+rnd()*.8)}
      // ---------- 地標：放在左右兩側（預設視角的兩個上角看得到），中間留給對手 ----------
      const L=E.userBg?[]:E.lm,spots=[PX(-19),PX(19),PX(-60),PX(60),PX(95),PX(-95)];
      const roof=(cx,y,w,hh,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(cx-w*.62,y-hh*.25);g.quadraticCurveTo(cx-w*.35,y,cx-w*.28,y-hh*.35);g.lineTo(cx-w*.12,y-hh);g.lineTo(cx+w*.12,y-hh);g.lineTo(cx+w*.28,y-hh*.35);g.quadraticCurveTo(cx+w*.35,y,cx+w*.62,y-hh*.25);g.lineTo(cx+w*.42,y-hh*.1);g.lineTo(cx-w*.42,y-hh*.1);g.closePath();g.fill()};
      const D={
        pavilion(x,y){const k=1.2,c=hexA(ink,.92);g.fillStyle=c;g.fillRect(x-30*k,y-6*k,60*k,6*k);for(const dx of[-22,-8,8,22])g.fillRect(x+dx*k-1.5*k,y-34*k,3*k,28*k);roof(x,y-32*k,70*k,26*k,c);g.fillRect(x-1.5*k,y-66*k,3*k,10*k)},
        pine(x,y){const c=hexA(ink,.85);g.strokeStyle=c;g.lineWidth=5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+18,y-40,x-6,y-90);g.stroke();g.fillStyle=c;
          for(const[dx,dy,w]of[[-6,-90,46],[14,-70,40],[-20,-58,36],[4,-104,30]]){g.beginPath();g.ellipse(x+dx,y+dy,w,8,(rnd()-.5)*.3,0,TAU);g.fill()}},
        wall(x,y){g.fillStyle=hexA(ink,.88);for(let xx=0;xx<W;xx+=6){const yy=ridgeY(xx)-2;g.fillRect(xx,yy-16,6,18);if((xx/6|0)%3===0)g.fillRect(xx,yy-22,4,6)}
          for(const tx of[spots[0],spots[1],spots[2],spots[3]]){const yy=ridgeY(tx);g.fillRect(tx-18,yy-46,36,46);roof(tx,yy-44,52,18,hexA(ink,.95));g.fillStyle=E.acc;g.fillRect(tx+20,yy-80,2,40);g.fillRect(tx+22,yy-80,22,14);g.fillStyle=hexA(ink,.88)}},
        que(x,y){const c=hexA(ink,.92);for(const dx of[-34,34]){g.fillStyle=c;g.fillRect(x+dx-12,y-70,24,70);g.fillRect(x+dx-17,y-74,34,6);roof(x+dx,y-74,46,18,c);g.fillRect(x+dx-9,y-104,18,14);roof(x+dx,y-102,30,12,c)}g.fillStyle=E.acc;g.fillRect(x-3,y-40,6,6)},
        banners(x,y){for(let i=0;i<7;i++){const bx=x-90+i*30+rnd()*10,by=ridgeY(bx);g.fillStyle=hexA(ink,.9);g.fillRect(bx,by-80,2.5,80);g.fillStyle=i%2?E.acc:E.acc2;g.beginPath();g.moveTo(bx+2.5,by-80);g.lineTo(bx+30,by-74+Math.sin(i)*3);g.lineTo(bx+28,by-56);g.lineTo(bx+2.5,by-60);g.closePath();g.fill()}},
        fort(x,y){const c=hexA(ink,.9);g.fillStyle=c;g.fillRect(x-60,y-30,120,30);for(let i=0;i<12;i++)g.fillRect(x-60+i*10,y-36,6,6);g.fillRect(x-20,y-58,40,28);roof(x,y-56,60,18,c)},
        bamboo(x,y){for(let i=0;i<40;i++){const bx=x-120+rnd()*240,by=ridgeY(bx)+6,hh=60+rnd()*80;g.strokeStyle=hexA(E.acc,.55+rnd()*.4);g.lineWidth=2+rnd()*2;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+(rnd()-.5)*10,by-hh);g.stroke();
          g.fillStyle=hexA(ink,.55);for(let j=0;j<4;j++){g.beginPath();g.ellipse(bx+(rnd()-.5)*20,by-hh*(.6+rnd()*.4),10,2.5,(rnd()-.5)*1.2,0,TAU);g.fill()}}},
        hut(x,y){const c=hexA(ink,.9);g.fillStyle=c;g.fillRect(x-24,y-24,48,24);g.beginPath();g.moveTo(x-38,y-20);g.lineTo(x,y-50);g.lineTo(x+38,y-20);g.closePath();g.fill();g.fillStyle=hexA(E.mist,.9);g.fillRect(x-6,y-16,12,16)},
        grotto(x,y){g.fillStyle=hexA("#8E6A48",.85);g.beginPath();g.moveTo(x-110,y+10);g.lineTo(x-100,y-110);g.lineTo(x+100,y-118);g.lineTo(x+112,y+10);g.closePath();g.fill();g.fillStyle=hexA(ink,.75);
          for(let r=0;r<3;r++)for(let i=0;i<5;i++){const nx=x-80+i*40,ny=y-20-r*34;g.beginPath();g.ellipse(nx,ny-10,12,15,0,PI,0);g.fillRect(nx-12,ny-10,24,12);g.fill()}
          g.beginPath();g.ellipse(x,y-50,22,40,0,PI,0);g.fill();g.fillStyle=hexA(E.acc2,.6);g.beginPath();g.arc(x,y-70,9,0,TAU);g.fill()},
        stupa(x,y){const c=hexA(ink,.9);g.fillStyle=c;g.fillRect(x-18,y-20,36,20);g.beginPath();g.arc(x,y-20,20,PI,0);g.fill();g.fillRect(x-2,y-70,4,30);for(let i=0;i<5;i++)g.fillRect(x-8+i,y-48-i*5,16-2*i,2)},
        canal(x,y){const yy=y+10;g.fillStyle=hexA(E.acc2,.35);g.fillRect(0,yy,W,14);g.fillStyle=hexA(ink,.85);
          for(let i=0;i<9;i++){const bx=rnd()*W;g.beginPath();g.moveTo(bx-26,yy+2);g.lineTo(bx+26,yy+2);g.lineTo(bx+18,yy+10);g.lineTo(bx-18,yy+10);g.closePath();g.fill();g.fillRect(bx-1,yy-34,2,36);g.fillStyle=hexA(E.mist,.9);g.beginPath();g.moveTo(bx+1,yy-32);g.lineTo(bx+18,yy-6);g.lineTo(bx+1,yy-6);g.fill();g.fillStyle=hexA(ink,.85)}},
        pagoda(x,y){const c=hexA(ink,.93);g.fillStyle=c;const n=7;g.fillRect(x-30,y-8,60,8);for(let i=0;i<n;i++){const w=54-i*5,yy=y-8-i*24;g.fillRect(x-w*.35,yy-20,w*.7,20);roof(x,yy-18,w*1.2,10,c)}g.fillRect(x-1.5,y-8-n*24-26,3,30);
          g.fillStyle=E.acc;for(let i=0;i<n;i++){g.fillRect(x-3,y-20-i*24,6,6)}},
        temple(x,y){// 五代：高聳主峰（荊浩、關仝式）＋山腰小廟
          const c=hexA(ink,.55);g.fillStyle=c;g.beginPath();g.moveTo(x-160,y+20);g.bezierCurveTo(x-80,y-80,x-40,y-330,x+10,y-360);g.bezierCurveTo(x+60,y-300,x+90,y-100,x+170,y+20);g.closePath();g.fill();
          g.strokeStyle=hexA(ink,.6);g.lineWidth=2;for(let i=0;i<26;i++){const yy=y-rnd()*300,xx=x+(rnd()-.5)*160*(1-(y-yy)/400);g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(rnd()-.5)*6,yy+20+rnd()*30);g.stroke()}
          const tx=x+40,ty=y-60,k=hexA(ink,.95);g.fillStyle=k;g.fillRect(tx-20,ty-18,40,18);roof(tx,ty-16,56,16,k);g.fillStyle=E.acc;g.fillRect(tx-4,ty-12,8,8)},
        bridge(x,y){const c=hexA(ink,.9);g.strokeStyle=c;g.lineWidth=7;g.beginPath();g.moveTo(x-110,y+6);g.quadraticCurveTo(x,y-70,x+110,y+6);g.stroke();g.lineWidth=3;g.beginPath();g.moveTo(x-104,y-6);g.quadraticCurveTo(x,y-82,x+104,y-6);g.stroke();
          for(let i=-4;i<=4;i++){const t=(i+5)/10,bx=x-104+208*t,by=y-6-152*t*(1-t);g.fillStyle=hexA(ink,.9);g.fillRect(bx-1,by-10,2,10)}g.lineWidth=2;g.beginPath();g.ellipse(x,y+8,70,34,0,PI,0);g.stroke();
          g.fillStyle=hexA(E.acc2,.75);g.beginPath();g.arc(x+20,y-46,4,0,TAU);g.fill()},
        willowP(x,y){g.strokeStyle=hexA(ink,.85);g.lineWidth=5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-10,y-50,x+6,y-100);g.stroke();g.strokeStyle=hexA(E.acc,.7);g.lineWidth=1.5;
          for(let i=0;i<34;i++){const ox=x+6+(rnd()-.5)*90,oy=y-100+(rnd()-.5)*24;g.beginPath();g.moveTo(ox,oy);g.quadraticCurveTo(ox+(rnd()-.5)*20,oy+40,ox+(rnd()-.5)*12,oy+60+rnd()*40);g.stroke()}},
        yurts(x,y){for(let i=0;i<5;i++){const bx=x-120+i*60+rnd()*14,by=ridgeY(bx)+10,r=16+rnd()*6;g.fillStyle=hexA("#F4F1EA",.95);g.beginPath();g.moveTo(bx-r,by);g.lineTo(bx-r,by-r*.7);g.quadraticCurveTo(bx,by-r*1.7,bx+r,by-r*.7);g.lineTo(bx+r,by);g.closePath();g.fill();
          g.strokeStyle=hexA(E.acc,.9);g.lineWidth=3;g.beginPath();g.moveTo(bx-r,by-r*.5);g.lineTo(bx+r,by-r*.5);g.stroke();g.fillStyle=hexA(ink,.8);g.fillRect(bx-4,by-10,8,10);g.strokeStyle=hexA(ink,.25);g.lineWidth=4;g.beginPath();g.moveTo(bx,by-r*1.4);g.bezierCurveTo(bx+10,by-r*2.4,bx-10,by-r*3,bx+6,by-r*4);g.stroke()}},
        palace(x,y){const k=hexA(ink,.9);g.fillStyle=hexA("#9E2A1E",.9);g.fillRect(x-130,y-26,260,26);g.fillStyle=k;g.fillRect(x-136,y-30,272,5);roof(x-80,y-28,90,20,hexA("#C9952C",.95));roof(x+80,y-28,90,20,hexA("#C9952C",.95));
          g.fillStyle=hexA("#9E2A1E",.95);g.fillRect(x-46,y-70,92,44);roof(x,y-68,150,34,hexA("#D9A62E",.98));roof(x,y-96,96,20,hexA("#D9A62E",.98));g.fillStyle=k;g.fillRect(x-30,y-50,60,4)},
        moongate(x,y){const k=hexA("#ECE3D2",.95);g.fillStyle=k;g.fillRect(x-120,y-60,240,60);g.fillStyle=hexA(ink,.9);g.fillRect(x-124,y-66,248,8);g.fillStyle=hexA(E.mist,1);g.beginPath();g.arc(x,y-28,26,0,TAU);g.fill();
          g.strokeStyle=hexA(ink,.6);g.lineWidth=3;g.beginPath();g.arc(x,y-28,26,0,TAU);g.stroke();g.fillStyle=hexA(E.acc,.85);for(const dx of[-70,70]){g.beginPath();g.ellipse(x+dx,y-36,6,8,0,0,TAU);g.fill()}}};
      L.forEach((t,i)=>{const x=spots[i%2?1:0]+(i>1?(i%2?120:-120):0),y=ridgeY(x)+6;D[t]&&D[t](x,y)});
      // 另一側與遠處也放一份第一個地標，轉頭時看得到
      if(L.length===1){const t=L[0];if(t!=="wall"&&t!=="yurts")D[t](spots[1],ridgeY(spots[1])+6)}
      D[L[0]]&&L[0]!=="wall"&&L[0]!=="canal"&&D[L[0]](spots[2],ridgeY(spots[2])+6);D.pine(spots[3],ridgeY(spots[3])+6);
      // 底部雲海
      gr=g.createLinearGradient(0,PY(-135),0,H);gr.addColorStop(0,hexA(E.mist,0));gr.addColorStop(.5,hexA(E.mist,.9));gr.addColorStop(1,E.mist);g.fillStyle=gr;g.fillRect(0,PY(-135),W,H-PY(-135));
      // 宣紙紋
      noise(g,W,H,9000,"120,100,70",.05)})}

  // 「光色的倒數」：材質乘上這個顏色，陽光照到的地方＝貼圖原本的顏色（棋子、手繪桌面用）
  const neutOf=sc=>{const up=new T.Vector3(0,1,0),L=new T.Color(0,0,0);
    sc.traverse(o=>{if(o.isHemisphereLight)L.add(o.color.clone().multiplyScalar(o.intensity));else if(o.isDirectionalLight){const d=o.position.clone().normalize().dot(up);if(d>0)L.add(o.color.clone().multiplyScalar(o.intensity*d))}});
    const tg=[.97,.95,.92];return new T.Color(tg[0]/Math.max(.2,L.r),tg[1]/Math.max(.2,L.g),tg[2]/Math.max(.2,L.b))};
  // ---------- 朝代家具（桌、對手的長椅、兩側凳子、長椅兩旁的燈）：每個朝代各自的造型與材質 ----------
  // Kit：同一個材質的零件併成一個 mesh（iPhone 上 draw call 少）；tri＝方塊投影 UV（每 tri 單位一張貼圖），木紋自動順著零件的長邊
  function Kit(){const B=new Map(),base=new T.Matrix4(),o3=new T.Object3D();
    this.at=(x,y,z,ry)=>{o3.position.set(x||0,y||0,z||0);o3.rotation.set(0,ry||0,0);o3.scale.set(1,1,1);o3.updateMatrix();base.copy(o3.matrix);return this};
    this.add=(geo,mat,p,r,s,tri)=>{const g=geo.index?geo.toNonIndexed():geo.clone();if(s!=null){if(typeof s==="number")g.scale(s,s,s);else g.scale(s[0],s[1],s[2])}
      if(tri){g.computeBoundingBox();const bb=g.boundingBox,sz=[bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z],P=g.attributes.position,N=g.attributes.normal,uv=new Float32Array(P.count*2);
        for(let i=0;i<P.count;i++){const nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i)),nz=Math.abs(N.getZ(i)),d=nx>ny&&nx>nz?0:ny>nz?1:2,ax=[0,1,2].filter(a=>a!==d);if(sz[ax[1]]>sz[ax[0]])ax.reverse();
          const v=[P.getX(i),P.getY(i),P.getZ(i)];uv[i*2]=v[ax[0]]/tri;uv[i*2+1]=v[ax[1]]/tri+(d*.37)}g.setAttribute("uv",new T.BufferAttribute(uv,2))}
      o3.position.set(...(p||[0,0,0]));o3.rotation.set(...(r||[0,0,0]));o3.scale.set(1,1,1);o3.updateMatrix();g.applyMatrix4(new T.Matrix4().multiplyMatrices(base,o3.matrix));
      if(!B.has(mat))B.set(mat,[]);B.get(mat).push(g);return this};
    this.build=(parent,noCast)=>{for(const[mat,gs]of B){const cat=(k,n)=>{let L=0;gs.forEach(g=>L+=g.attributes.position.count*n);const a=new Float32Array(L);let o=0;
        gs.forEach(g=>{const at=g.attributes[k];if(at)a.set(at.array,o);o+=g.attributes.position.count*n});return a};
      const G=new T.BufferGeometry();G.setAttribute("position",new T.BufferAttribute(cat("position",3),3));G.setAttribute("normal",new T.BufferAttribute(cat("normal",3),3));G.setAttribute("uv",new T.BufferAttribute(cat("uv",2),2));G.computeBoundingSphere();
      const m=new T.Mesh(G,mat);m.castShadow=!noCast;m.receiveShadow=true;parent.add(m);gs.forEach(g=>g.dispose())}B.clear()}}
  // ---- 家具貼圖 ----
  const TX=(w,h,f,rx,ry)=>{const t=cv(w,h,f);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||rx||1);return t};
  const rr=(a,b)=>a+Math.random()*(b-a);
  // 木紋（可接縫）：底色＋順著橫向的細紋；fig＝黃花梨的鬼臉旋紋；plank＝木板縫
  const grain=(g,w,h,c0,c1,o)=>{o=o||{};g.fillStyle=c0;g.fillRect(0,0,w,h);
    for(let i=0;i<(o.n||130);i++){const y=Math.random()*h,a=.05+Math.random()*(o.a||.22),ph=Math.random()*TAU,k1=1+(Math.random()*2|0),k2=5+(Math.random()*4|0),amp=2+Math.random()*(o.wav||6);
      g.strokeStyle=hexA(c1,a);g.lineWidth=.6+Math.random()*(o.lw||2.4);for(const oy of[0,-h,h]){g.beginPath();for(let x=0;x<=w;x+=8){const yy=oy+y+Math.sin(x/w*TAU*k1+ph)*amp+Math.sin(x/w*TAU*k2+ph*2)*amp*.25;x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke()}}
    if(o.fig)for(let k=0;k<o.fig;k++){const cx=rr(60,w-60),cy=rr(30,h-30);for(let r=3;r<o.figR;r+=2.5+Math.random()*3){g.strokeStyle=hexA(c1,.1+Math.random()*.18);g.lineWidth=.8+Math.random()*1.6;g.beginPath();g.ellipse(cx,cy,r*2.4,r*.62,rr(-.1,.1),0,TAU);g.stroke()}}
    if(o.plank)for(let y=0;y<h;y+=h/o.plank){g.fillStyle="rgba(0,0,0,.45)";g.fillRect(0,y,w,3);g.fillStyle="rgba(255,255,255,.08)";g.fillRect(0,y+3,w,2)}
    noise(g,w,h,3000,"0,0,0",.07)};
  const woodT=(c0,c1,o,rep)=>TX(512,512,(g,w,h)=>grain(g,w,h,c0,c1,o),rep||1);
  const lacqT=(c0,c1)=>TX(256,256,(g,w,h)=>{g.fillStyle=c0;g.fillRect(0,0,w,h);for(let i=0;i<50;i++){g.fillStyle=hexA(c1,.025+Math.random()*.04);g.fillRect(0,Math.random()*h,w,1+Math.random()*3)}noise(g,w,h,1500,"0,0,0",.05)});
  const stT=(c,rep)=>stoneTex(c,rep||1);
  // 紋樣（以 0,0 為中心、大小 s）
  const MO={
    cloud(g,s,c){g.strokeStyle=c;g.fillStyle=c;g.lineCap="round";g.lineWidth=s*.11;g.beginPath();for(let a=0;a<TAU*1.4;a+=.2){const r=s*.05+a*s*.05,x=Math.cos(a)*r,y=Math.sin(a)*r;a?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
      g.beginPath();g.moveTo(s*.3,0);g.bezierCurveTo(s*.6,-s*.5,s*1.1,s*.4,s*1.5,-s*.15);g.stroke();g.lineWidth=s*.06;g.beginPath();g.moveTo(s*.9,s*.05);g.quadraticCurveTo(s*1.05,-s*.4,s*1.25,-s*.35);g.stroke();
      g.beginPath();g.moveTo(-s*.3,s*.1);g.quadraticCurveTo(-s*.7,s*.5,-s*1.2,s*.2);g.stroke()},
    rosette(g,s,c1,c2,c3){for(const[n,r,col,w]of[[8,s,c1,.42],[8,s*.62,c2,.4],[6,s*.32,c3||c1,.5]]){g.fillStyle=col;for(let i=0;i<n;i++){g.save();g.rotate(i/n*TAU+(r<s?PI/n:0));g.beginPath();g.ellipse(0,-r*.55,r*w,r*.5,0,0,TAU);g.fill();g.restore()}}g.fillStyle=c2;g.beginPath();g.arc(0,0,s*.14,0,TAU);g.fill()},
    lotus(g,s,c,lt,dk){const gr=g.createLinearGradient(-s*.5,0,s*.5,0);gr.addColorStop(0,lt);gr.addColorStop(.5,c);gr.addColorStop(1,dk);g.fillStyle=gr;g.beginPath();g.moveTo(0,-s);g.bezierCurveTo(s*.55,-s*.6,s*.55,s*.4,0,s*.5);g.bezierCurveTo(-s*.55,s*.4,-s*.55,-s*.6,0,-s);g.fill();
      g.strokeStyle=dk;g.lineWidth=s*.06;g.stroke();g.beginPath();g.moveTo(0,-s*.75);g.bezierCurveTo(s*.3,-s*.4,s*.3,s*.2,0,s*.3);g.bezierCurveTo(-s*.3,s*.2,-s*.3,-s*.4,0,-s*.75);g.strokeStyle=hexA("#000000",.25);g.stroke()},
    fret(g,s,c){g.strokeStyle=c;g.lineWidth=s*.13;g.lineCap="square";g.beginPath();g.moveTo(-s,s*.8);g.lineTo(-s,-s*.8);g.lineTo(s*.6,-s*.8);g.lineTo(s*.6,s*.4);g.lineTo(-s*.4,s*.4);g.lineTo(-s*.4,-s*.3);g.lineTo(s*.1,-s*.3);g.stroke();g.beginPath();g.moveTo(-s,s*.8);g.lineTo(s,s*.8);g.stroke()},
    lozenge(g,s,c){g.strokeStyle=c;g.lineWidth=s*.1;for(const k of[1,.62]){g.beginPath();g.moveTo(-s*k*1.4,0);g.lineTo(0,-s*k*.7);g.lineTo(s*k*1.4,0);g.lineTo(0,s*k*.7);g.closePath();g.stroke()}g.fillStyle=c;g.fillRect(-s*.18,-s*.09,s*.36,s*.18)},
    peony(g,s,c){g.fillStyle=c;g.strokeStyle=c;for(let i=0;i<9;i++){g.save();g.rotate(i/9*TAU);g.beginPath();g.ellipse(0,-s*.55,s*.28,s*.42,0,0,TAU);g.fill();g.restore()}
      g.fillStyle="#F6F7FA";g.beginPath();g.arc(0,0,s*.36,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(0,0,s*.22,0,TAU);g.fill();g.lineWidth=s*.07;
      for(const sd of[-1,1]){g.beginPath();g.moveTo(sd*s*.9,0);g.bezierCurveTo(sd*s*1.3,-s*.6,sd*s*1.8,s*.5,sd*s*2.2,0);g.stroke();g.beginPath();g.ellipse(sd*s*1.5,-s*.25,s*.28,s*.12,sd*.6,0,TAU);g.fill()}},
    flower(g,s,c,ci){g.fillStyle=c;for(let i=0;i<5;i++){g.save();g.rotate(i/5*TAU);g.beginPath();g.ellipse(0,-s*.5,s*.3,s*.48,0,0,TAU);g.fill();g.restore()}g.fillStyle=ci;g.beginPath();g.arc(0,0,s*.25,0,TAU);g.fill()}};
  // 橫條紋樣貼圖（桌邊、裙板、凳身、屏風框）：底（fn）＋上下細線＋一排紋樣
  const bandT=(fill,o)=>TX(1024,o.h||128,(g,w,h)=>{fill(g,w,h);if(o.lines){g.fillStyle=o.lines;for(const y of o.ly||[.08,.88])g.fillRect(0,h*y,w,h*.05)}
    const n=o.n||12;for(let i=0;i<n;i++){g.save();g.translate((i+.5)*w/n,h*(o.y||.5));if(o.flip&&i%2)g.scale(-1,1);o.m(g,h*(o.s||.3),i);g.restore()}if(o.post)o.post(g,w,h)},o.rx||1,1);
  // 桌面貼圖：中間是 field，外圈一環（圓桌）或一圈（方桌）紋樣
  const topT=(fill,o)=>cv(1024,1024,(g,w,h)=>{fill(g,w,h);const c=w/2;
    if(o.round){if(o.ring)for(const[r,lw,col]of o.ring){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.arc(c,c,r*c,0,TAU);g.stroke()}
      if(o.m){const n=o.n||24;for(let i=0;i<n;i++){const a=i/n*TAU;g.save();g.translate(c+Math.cos(a)*c*o.mr,c+Math.sin(a)*c*o.mr);g.rotate(a+PI/2);o.m(g,c*(o.s||.05),i);g.restore()}}}
    else{if(o.ring)for(const[r,lw,col]of o.ring){g.strokeStyle=col;g.lineWidth=lw;g.strokeRect(c-r*c,c-r*c,2*r*c,2*r*c)}
      if(o.m){const n=o.n||9;for(const sd of[0,1,2,3])for(let i=0;i<n;i++){const t=(i+.5)/n*2-1;g.save();g.translate(c,c);g.rotate(sd*PI/2);g.translate(t*c*o.mr*.92,c*o.mr);o.m(g,c*(o.s||.04),i);g.restore()}}}
    if(o.post)o.post(g,w,h)});
  const radial=(c0,c1)=>cv(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,c0);gr.addColorStop(.35,c1);gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(0,0,64,64)});
  const fillC=c=>(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);noise(g,w,h,1500,"0,0,0",.05)};
  // 燈罩貼圖（球、圓筒的 UV：u 繞一圈、v 由下往上）：上下緣較深、竹骨直線、正反兩面各畫一次 draw
  const lanT=(base,o)=>cv(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,o.edge||base);gr.addColorStop(.22,base);gr.addColorStop(.78,base);gr.addColorStop(1,o.edge||base);g.fillStyle=gr;g.fillRect(0,0,w,h);
    if(o.ribs){g.strokeStyle=o.rc;g.lineWidth=o.rw||3;g.globalAlpha=o.ra||.5;for(let i=0;i<o.ribs;i++){const x=(i+.5)*w/o.ribs;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}g.globalAlpha=1}
    if(o.bands)for(const[y,hh,c]of o.bands){g.fillStyle=c;g.fillRect(0,y*h,w,hh*h)}
    if(o.draw)for(const u of[.25,.75]){g.save();g.translate(u*w,h/2);o.draw(g,h);g.restore()}noise(g,w,h,1500,"0,0,0",.04)});
  const chT=(c,col,s)=>(g,h)=>{g.font=`900 ${h*s|0}px ${SERIF}`;g.textAlign="center";g.textBaseline="middle";g.fillStyle=col;g.fillText(c,0,h*.02)};

  // ---------- 平台上的樹（意見回饋 233：之前是一張平平的畫卡，幾筆粗黑墨，很醜）----------
  // 現在：立體的樹幹、樹枝（由粗到細、有樹皮紋、會受光、會投影）＋一叢叢水墨葉叢卡片（淡墨渲染打底、細筆松針／柳絲／竹葉、邊緣柔和）
  // 鏡頭只在座位上轉頭（位置不動），所以葉叢卡片建立時就轉向座位、由遠到近排好，合併成一個 mesh；卡片前後錯開，看起來有厚度
  const mixH=(a,b,t)=>"#"+new T.Color(a).lerp(new T.Color(b),t).getHexString();
  // 有粗細的彎管（樹幹、樹枝、竹竿）：沿 Catmull-Rom 曲線一圈一圈長出來
  function taperGeo(pts,r0,r1,rad){const c=new T.CatmullRomCurve3(pts),N=Math.max(6,pts.length*4),fr=c.computeFrenetFrames(N,false),L=c.getLength(),P=[],U=[],I=[];
    for(let i=0;i<=N;i++){const t=i/N,p=c.getPointAt(t),r=r0+(r1-r0)*Math.pow(t,.8),n=fr.normals[i],b=fr.binormals[i];
      for(let j=0;j<=rad;j++){const a=j/rad*TAU,cs=Math.cos(a),sn=Math.sin(a);P.push(p.x+r*(cs*n.x+sn*b.x),p.y+r*(cs*n.y+sn*b.y),p.z+r*(cs*n.z+sn*b.z));U.push(j/rad,t*L/7)}}
    for(let i=0;i<N;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,a+1,b,b,a+1,b+1)}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
  // 樹皮：淡墨底＋乾筆直皴（斷斷續續）＋松樹的鱗紋；竹：青綠、竹節
  const barkTex=(E,kind)=>TX(256,512,(g,w,h)=>{const ink=E.ink;
    if(kind==="bamboo"){const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,"#56683E");gr.addColorStop(.45,"#8E9C5E");gr.addColorStop(1,"#4E5E38");g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(const y of[90,346]){g.fillStyle=hexA(ink,.7);g.fillRect(0,y,w,5);g.fillStyle="rgba(240,240,200,.35)";g.fillRect(0,y+5,w,3)}noise(g,w,h,1500,"30,40,20",.1);return}
    g.fillStyle=mixH(ink,"#8E8070",.5);g.fillRect(0,0,w,h);
    for(let i=0;i<70;i++){const x=Math.random()*w;g.strokeStyle=hexA(ink,.12+Math.random()*.35);g.lineWidth=1+Math.random()*3;g.setLineDash([10+Math.random()*50,6+Math.random()*24]);g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+rr(-8,8),h*.3,x+rr(-8,8),h*.7,x+rr(-4,4),h);g.stroke()}g.setLineDash([]);
    if(kind==="pine")for(let i=0;i<60;i++){g.strokeStyle=hexA(ink,.25+Math.random()*.35);g.lineWidth=1.5+Math.random()*1.5;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,8+Math.random()*12,5+Math.random()*6,rr(-.3,.3),.2,2.9);g.stroke()}
    noise(g,w,h,3000,"255,250,240",.06)});
  // 葉叢圖集（2×2 格）：松＝扁平的松針團；柳＝下垂的柳絲；竹＝个字竹葉
  function foliageTex(E,kind,seed){let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
    return cv(1024,1024,(g,W,H)=>{const ink=E.ink,leaf=kind==="willow"?mixH(ink,"#6F8E44",.72):kind==="bamboo"?mixH(ink,"#3E6A40",.6):mixH(ink,"#41583A",.55);
      const wash=(x,y,rx,ry,col,a)=>{g.save();g.translate(x,y);g.scale(1,ry/rx);const gr=g.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,hexA(col,a));gr.addColorStop(.55,hexA(col,a*.55));gr.addColorStop(1,hexA(col,0));g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore()};
      for(let c=0;c<4;c++){const x0=(c%2)*512,y0=(c>>1)*512;g.save();g.beginPath();g.rect(x0,y0,512,512);g.clip();
        if(kind==="willow"){wash(x0+256,y0+120,230,90,leaf,.18);for(let k=0;k<26;k++){const sx=x0+R(40,472),sy=y0+R(10,70),L=R(300,470),sw=R(-40,40);g.strokeStyle=hexA(k%3?leaf:ink,R(.35,.7));g.lineWidth=R(1,2);
            g.beginPath();g.moveTo(sx,sy);g.bezierCurveTo(sx+sw*.2,sy+L*.35,sx+sw,sy+L*.7,sx+sw*.9,sy+L);g.stroke();
            for(let j=0;j<12;j++){const t=R(.05,1),x=sx+sw*t*.92,y=sy+L*t;g.fillStyle=hexA(leaf,R(.35,.75));g.save();g.translate(x,y);g.rotate(R(.3,.9)*(rnd()<.5?-1:1));g.beginPath();g.ellipse(0,0,R(2,3.5),R(7,12),0,0,TAU);g.fill();g.restore()}}}
        else if(kind==="bamboo"){wash(x0+256,y0+256,220,160,leaf,.16);for(let k=0;k<7;k++){const cx=x0+R(110,400),cy=y0+R(140,380),n=Math.round(R(3,5)),dir=rnd()<.5?-1:1;
            for(let j=0;j<n;j++){const a=(dir<0?PI:0)+dir*R(.2,.9)+(j-n/2)*.34*dir+R(-.15,.15),L=R(70,120),lw=R(8,13);g.fillStyle=hexA(j%2?ink:leaf,R(.55,.88));g.save();g.translate(cx,cy);g.rotate(a);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(L*.35,-lw,L,0);g.quadraticCurveTo(L*.35,lw*.5,0,0);g.fill();g.restore()}}}
        else{// 松針團：淡墨、淡綠兩層渲染打底，上面一個個細的車輪狀小扇面（先淡後濃），底緣一道柔和的深色
          // 一團＝三到五小簇疊成的雲朵形，比較厚、邊緣柔和
          const nc=3+(rnd()*3|0),cl=[];for(let k=0;k<nc;k++)cl.push([x0+256+R(-140,140)*(k?1:.2),y0+290+R(-70,40)*(k?1:.2),R(85,130)]);cl.sort((p,q)=>p[1]-q[1]);
          for(const[cx,cy,r]of cl){wash(cx,cy,r*1.25,r*.62,leaf,.38);wash(cx+R(-10,10),cy+r*.12,r,r*.42,ink,.16)}
          for(const layer of[0,1,2])for(const[cx,cy,r]of cl){const n=layer===2?14:24;for(let k=0;k<n;k++){const u=R(-1,1),fx=cx+u*r,fy=cy+R(-.55,.25)*r*(1-Math.abs(u)*.45),len=R(.2,.34)*r,m=Math.round(R(12,18));
            g.strokeStyle=hexA(layer===2?ink:leaf,layer===0?R(.25,.45):layer===1?R(.45,.7):R(.6,.85));g.lineWidth=layer===2?R(1.1,1.7):R(1.3,2.1);
            for(let j=0;j<m;j++){const a=PI*1.04+(j/(m-1))*PI*.92+R(-.05,.05);g.beginPath();g.moveTo(fx,fy);g.lineTo(fx+Math.cos(a)*len,fy+Math.sin(a)*len*.8);g.stroke()}}}
          for(const[cx,cy,r]of cl){const gr=g.createLinearGradient(0,cy,0,cy+r*.5);gr.addColorStop(0,hexA(ink,0));gr.addColorStop(.6,hexA(ink,.18));gr.addColorStop(1,hexA(ink,0));g.fillStyle=gr;g.beginPath();g.ellipse(cx,cy+r*.25,r*.9,r*.2,0,0,TAU);g.fill()}}
        g.restore()}})}
  // 一棵樹：回傳一個 Group（樹幹 mesh＋葉叢 mesh）；base＝樹根位置，seat＝座位（卡片都轉向這裡）
  function inkTree3D(E,kind,seed,base,seat,sc0,barkM,folM){let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
    const K=new Kit(),f=new T.Vector3(seat.x-base.x,0,seat.z-base.z).normalize(),sd=new T.Vector3(f.z,0,-f.x),V=(a,y,d)=>base.clone().addScaledVector(sd,a*sc0).add(new T.Vector3(0,y*sc0,0)).addScaledVector(f,d*sc0);
    const cards=[],card=(p,w,h,cell,top)=>{const q=p.clone();if(top)q.y-=h/2;cards.push({p:q,w,h,cell,d:q.distanceTo(seat)})};
    const tube=(pts,r0,r1,rad)=>K.add(taperGeo(pts,r0*sc0,r1*sc0,rad||7),barkM);
    const lean=rnd()<.5?-1:1;
    if(kind==="bamboo"){for(let c=0;c<6;c++){const a0=R(-3,3),d0=R(-2.5,1.5),h=R(15,22),lx=R(-3,3)+lean*1.5,pts=[V(a0,0,d0),V(a0+lx*.2,h*.35,d0),V(a0+lx*.55,h*.7,d0+R(-.5,.5)),V(a0+lx,h,d0)];tube(pts,R(.28,.36),.12,6);
        for(let k=0;k<4;k++){const t=R(.5,1),p=new T.CatmullRomCurve3(pts).getPointAt(t);card(p.add(new T.Vector3(0,R(-.5,.5)*sc0,0)),R(5,7)*sc0,R(5,7)*sc0,(rnd()*4)|0)}}}
    else{const willow=kind==="willow",H=willow?11:15.5,tr=[V(0,0,0),V(lean*R(.4,1),H*.3,R(-.4,.4)),V(-lean*R(.2,.8),H*.6,R(-.4,.4)),V(lean*R(1,2),H*.85,0),V(lean*R(2,3.2),H,R(-.5,.5))];
      tube(tr,willow?1.5:1.35,willow?.55:.35,9);const tc=new T.CatmullRomCurve3(tr);
      const nb=willow?6:5;for(let b=0;b<nb;b++){const t=willow?R(.75,.98):.42+b*.13,p=tc.getPointAt(Math.min(.97,t)),side=b%2?1:-1,len=willow?R(4,6):R(4.5,7.5),
          e=p.clone().addScaledVector(sd,side*len*sc0).add(new T.Vector3(0,(willow?R(1.5,3.5):R(.4,2.2))*sc0,0)).addScaledVector(f,R(-2.5,2.5)*sc0),m=p.clone().lerp(e,.5).add(new T.Vector3(0,(willow?1.6:R(-.4,.8))*sc0,0));
        tube([p,m,e],willow?.5:.48,.12,6);
        if(willow){for(let k=0;k<4;k++){const q=p.clone().lerp(e,.35+k*.2).add(new T.Vector3(R(-.4,.4),0,R(-.4,.4)).multiplyScalar(sc0));card(q,R(3.5,5)*sc0,R(8,11)*sc0,(rnd()*4)|0,true)}}
        else{const w=R(6.5,8.5)*sc0;card(e.clone().add(new T.Vector3(0,.5*sc0,0)),w,w,(rnd()*4)|0);const w2=R(4.5,6)*sc0;card(p.clone().lerp(e,.55).add(new T.Vector3(0,.8*sc0,0)).addScaledVector(f,-.8*sc0),w2,w2,(rnd()*4)|0)}}
      const top=tc.getPointAt(1);if(willow){for(let k=0;k<4;k++)card(top.clone().add(new T.Vector3(R(-3,3),R(-.5,.8),R(-2,2)).multiplyScalar(sc0)),R(3.5,5)*sc0,R(8,10)*sc0,(rnd()*4)|0,true)}
      else{card(top.clone().add(new T.Vector3(0,.8*sc0,0)),9*sc0,9*sc0,(rnd()*4)|0);card(top.clone().add(new T.Vector3(0,-.6*sc0,0)).addScaledVector(sd,R(-2,2)*sc0).addScaledVector(f,1.2*sc0),6.5*sc0,6.5*sc0,(rnd()*4)|0)}}
    // 卡片：由遠到近、轉向座位；一張卡＝圖集的一格
    const o3=new T.Object3D();cards.sort((a,b)=>b.d-a.d).forEach(c=>{const g=new T.PlaneGeometry(1,1),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(c.cell%2)*.5+uv.getX(i)*.5,.5-(c.cell>>1)*.5+uv.getY(i)*.5);
      o3.position.copy(c.p);o3.lookAt(seat);K.add(g,folM,c.p.toArray(),[o3.rotation.x,o3.rotation.y,o3.rotation.z,o3.rotation.order],[c.w,c.h,1])});
    const grp=new T.Group();K.build(grp);grp.traverse(m=>{if(m.isMesh&&m.material===folM){m.castShadow=false;m.renderOrder=1}});return grp}

  // 家具本體：EK＝朝代；X＝場景裡共用的東西（sc、M、地面高度、長椅位置、石材、鐵）
  /* 星空環景（黑洞、幻譜星門那張 360 圖：data/park/blackhole_*.webp、bh_*.webp）＝今日異象、自由擺陣、十三星系、黑洞的對局；園子、橋上、棋館、雲河鎮的環景不算 */
  /* W70（11/22 W67 落點遮蔽掃描在黑洞第一戰正面抓到：合法落點 43 號格被右下角按鈕列 .pzoom 的 ⇅ 蓋住；開發者選「要修：按鈕讓開棋盤」）：
     巨盤的按鈕列（↔ ⇅ 🔭 ＋ －）沿右邊往上找第一個不蓋到任何棋格交叉點的高度；都會蓋到就挑蓋到最少的，一樣少取最低的。
     H＝畫面高；colH＝按鈕列高；colL／colR＝按鈕列左右；pts＝每個交叉點在畫面裡的位置（相對 el）；pad＝格點周圍留白；step＝每次往上幾 px；minTop＝上方要留給右上角工具列的高度。回傳 bottom（px）。 */
  function p3PzLift(H,colH,colL,colR,pts,pad,step,minTop){const hit=b=>{const top=H-b-colH,bot=H-b;let n=0;for(const p of pts)if(p&&p.x>=colL-pad&&p.x<=colR+pad&&p.y>=top-pad&&p.y<=bot+pad)n++;return n};
    let best=8,bn=hit(8);if(!bn)return 8;for(let b=8+step;H-b-colH>=minTop;b+=step){const n=hit(b);if(!n)return b;if(n<bn){bn=n;best=b}}return best}
  /* W239：左下「▦ 平面棋盤」要多抬幾 px 才不蓋格點。g0＝沒抬時離底多遠（各處樣式不同），換算成 p3PzLift 的「離底 8px 起算」再減回去；回傳 0＝不用抬 */
  function p3PkUp(H,g0,kh,kl,kr,pts){return p3PzLift(H-g0+8,kh,kl,kr,pts,14,24,60)-8}
  /* W219（11/28，Android 12 P0-3D 黑洞背面）：iMac 在 Android 12 模擬器記錄每一下點擊，失敗那幾輪頁面隔 600～900 ms 才收到 pointerup（主執行緒忙著跑 3D），
     之後瀏覽器就不再合成 click；十字鍵五顆鈕原本只掛 onclick，所以 ▲ 沒動、落子沒送出。慢手機上的玩家也會碰到。
     改成：同一顆鈕先收到 pointerdown、再收到同一根手指的 pointerup，就在 pointerup 當下動作；之後由觸控合成的 click（detail>0）略過一次，避免動兩次。
     鍵盤 Enter／空白鍵、報讀器觸發的 click 沒有先經過 pointerdown，照舊由 click 動作。pointercancel、手指移出去放開＝不動作。 */
  function p3TapBtn(b,fn){let arm=null,skip=false;
    b.addEventListener("pointerdown",e=>{e.stopPropagation();arm=e.pointerId;skip=false});
    b.addEventListener("pointercancel",()=>{arm=null});
    b.addEventListener("pointerup",e=>{e.stopPropagation();if(arm===null||arm!==e.pointerId)return;arm=null;skip=true;fn(e)});
    b.onclick=e=>{e.stopPropagation();if(skip&&e.detail>0){skip=false;return}skip=false;fn(e)};return b}
  function parkSkyBg(bg){return/(^|\/)(blackhole|bh)_[\w-]*\.webp(\?|$)/.test(String(bg||""))}
  function buildFurn(EK,E,X){const{sc,M,GY,SY,BZ,BL}=X,K=new Kit(),root=new T.Group();sc.add(root);const YS=SY+.22,flames=[];let OX=0,OZ=0;
    const mm=(map,o)=>M(0xffffff,Object.assign({map},o||{}));
    const BXG=new T.BoxGeometry(1,1,1),CYC={},cyG=n=>CYC[n]||(CYC[n]=new T.CylinderGeometry(1,1,1,n)),SPG=new T.SphereGeometry(1,16,12);
    const bx=(m,x,y,z,sx,sy,sz,r,tri)=>K.add(BXG,m,[x,y,z],r,[sx,sy,sz],tri);
    const cy=(m,x,y,z,rad,h,n,r,tri)=>K.add(cyG(n||16),m,[x,y,z],r,[rad,h,rad],tri);
    const ct=(m,x,y,z,r1,r2,h,n,r,open)=>K.add(new T.CylinderGeometry(r1,r2,h,n||16,1,!!open),m,[x,y,z],r);
    const sp=(m,x,y,z,sx,sy,sz,r)=>K.add(SPG,m,[x,y,z],r,[sx,sy==null?sx:sy,sz==null?sx:sz]);
    const la=(m,pts,n,x,z)=>K.add(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),n||32),m,[x||0,0,z||0]);
    const tor=(m,x,y,z,R,r,arc,rot,n)=>K.add(new T.TorusGeometry(R,r,6,n||32,arc||TAU),m,[x,y,z],rot||[PI/2,0,0]);
    const UP=new T.Vector3(0,1,0),qq=new T.Quaternion(),eu=new T.Euler();
    // 兩點之間的一根料（方料或圓料）
    const beam=(m,a,b,w,d,round,tri)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A),L=dir.length();qq.setFromUnitVectors(UP,dir.normalize());eu.setFromQuaternion(qq);
      const r=[eu.x,eu.y,eu.z,eu.order],p=A.add(B).multiplyScalar(.5).toArray();if(round)K.add(cyG(round===true?10:round),m,p,r,[w,L,w],tri);else K.add(BXG,m,p,r,[w,L,d||w],tri)};
    const roundTop=(R,th,tm,sm,bm)=>{K.add(new T.CircleGeometry(R,72),tm,[0,0,0],[-PI/2,0,0]);K.add(new T.CylinderGeometry(R,R,th,72,1,true),sm,[0,-th/2,0]);K.add(new T.CircleGeometry(R,48),bm||sm,[0,-th,0],[PI/2,0,0])};
    const sqTop=(H,th,tm,sm,tri)=>{K.add(new T.PlaneGeometry(2*H,2*H),tm,[0,0,0],[-PI/2,0,0]);bx(sm,0,-th/2-.004,0,2*H,th,2*H,null,tri)};
    const legs=(m,h,w,y0,y1,round,tri)=>{for(const a of[-1,1])for(const b of[-1,1])round?cy(m,a*h,(y0+y1)/2,b*h,w,y1-y0,round===true?12:round,null,tri):bx(m,a*h,(y0+y1)/2,b*h,w,y1-y0,w,null,tri)};
    const lit=(t,k,o)=>M(0xffffff,Object.assign({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:k||.55,roughness:.8},o||{}));
    const gold=()=>M(0xE2B65C,{metalness:.45,roughness:.32});
    const bronze=()=>mm(TX(256,256,(g,w,h)=>{g.fillStyle="#9A7646";g.fillRect(0,0,w,h);noise(g,w,h,3000,"40,25,10",.25);
      for(let i=0;i<36;i++){g.fillStyle=`rgba(70,${120+Math.random()*40|0},100,${.12+Math.random()*.22})`;g.beginPath();g.arc(rr(0,w),rr(0,h),rr(3,14),0,TAU);g.fill()}}),{metalness:.45,roughness:.42});
    // 火焰／燈光：幾個疊在一起的錐體（加色混合）＋一團柔光；tick 裡跳動
    const fo=new T.MeshBasicMaterial({color:0xFF7A22,transparent:true,opacity:.85,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}),fi=new T.MeshBasicMaterial({color:0xFFE08A,toneMapped:false});
    let glowTex=null;const glow=(x,y,z,s,op,kind)=>{glowTex=glowTex||radial("rgba(255,226,160,1)","rgba(255,160,70,.35)");
      const g=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:op||.6,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}));g.position.set(OX+x,y,OZ+z);g.scale.setScalar(s);root.add(g);flames.push({o:g,s,ph:Math.random()*9,k:kind||0});return g};
    const fire=(x,y,z,s)=>{const G=new T.Group();G.position.set(OX+x,y,OZ+z);root.add(G);const cone=new T.ConeGeometry(1,1,10);
      [[0,0,0,.42,1.5,fi],[.25,0,.1,.45,1.2,fo],[-.25,0,-.12,.42,1.35,fo],[0,0,.25,.5,1.0,fo],[.05,0,-.3,.4,1.1,fo]].forEach(([dx,dy,dz,r,h,m],i)=>{const c=new T.Mesh(cone,m);c.position.set(dx*s,(dy+h/2)*s,dz*s);c.scale.set(r*s,h*s,r*s);c.renderOrder=2;G.add(c);flames.push({o:c,s:h*s,y0:c.position.y,ph:i*1.7,k:2})});
      glow(x,y+s*.7,z,s*5,.75,1)};
    const F={};
    // ---- 經典：灰色花崗岩圓桌、石凳；公園木條長椅；紅紙燈籠 ----
    /* 11/10 經典世界（千秋時光之苑，Gemini 72＋史學顧問）：原本是鐵架公園長椅＋紅紙「福」字燈籠，跟紙墨世界不搭——
       改成素木長榻＋宣紙小屏風、白玉鼓凳、素木燈柱吊竹骨宣紙燈（不寫字，白天只微微透暖光）；桌子照舊 */
    F.classic=()=>{const st=X.stone,s2=X.stone2,pl=mm(woodT("#B48C5E","#7C5A36",{n:90},1),{roughness:.7}),dk=mm(woodT("#8A6640","#5A3E22",{n:60},1),{roughness:.7}),
      jade=M(0xE8EDE6,{roughness:.3}),jade2=M(0xD6DED6,{roughness:.35}),paper=M(0xF2E8CC,{roughness:.95}),
      lan=lit(lanT("#F3E6C2",{edge:"#B89A66",ribs:12,rc:"#9C7C4C"}),.45,{roughness:.8}),gd=gold();
      return{frame:0x7C5A36,
        table(){roundTop(8.2,.9,st,st);tor(st,0,-.04,0,8.1,.18,TAU,null,96);ct(s2,0,GY+9-.9,0,2.3,3.2,18,40);ct(s2,0,GY+.6,0,4.2,4.6,1.2,40);tor(s2,0,-1.9,0,2.36,.22,TAU,null,40);tor(s2,0,GY+1.35,0,3.2,.25,TAU,null,40)},
        bench(){bx(pl,0,SY-.25,BZ,BL,.5,4.6);bx(dk,0,SY-.62,BZ,BL-.4,.25,4.2);
          for(const x of[-BL/2+.5,BL/2-.5])for(const z of[BZ-1.9,BZ+1.9])bx(dk,x,(SY-.5+GY)/2,z,.55,SY-.5-GY,.55);
          const zs=BZ-2.45,H=5.6;for(const x of[-BL/2+.25,-BL/6,BL/6,BL/2-.25])bx(dk,x,SY+H/2,zs,.35,H,.35);
          bx(dk,0,SY+H,zs,BL+.2,.35,.45);bx(dk,0,SY+.25,zs,BL,.3,.4);bx(paper,0,SY+H/2+.1,zs,BL-.5,H-.6,.08)},
        stool(){ct(jade,0,GY+13.3,0,2.3,2.3,1.2,36);ct(jade2,0,GY+6.6,0,2.0,2.4,12.2,36);for(const y of[GY+11.6,GY+1.6])tor(jade,0,y,0,2.25,.18,TAU,null,32)},
        lamp(sx){const px=sx*1.9,Y=-4.6;cy(dk,px,(GY+Y+2.6)/2,0,.25,Y+2.6-GY,8);ct(dk,px,GY+.4,0,.55,.8,.8,8);bx(dk,px/2,Y+2.0,0,2.4,.22,.22);
          cy(dk,0,Y+1.5,0,.05,.6,6);cy(lan,0,Y,0,1.0,2.4,6);for(const y of[Y+1.25,Y-1.25])cy(pl,0,y,0,1.08,.18,6);cy(dk,0,Y+1.5,0,.6,.22,6);
          cy(M(0xC2504A,{roughness:.8}),0,Y-1.9,0,.07,.9,6);glow(0,Y,0,3.4,.28)}}};
    // ---- 秦：黑漆朱邊、青銅飾件；青銅豆形燈 ----
    F.qin=()=>{const RD="#A8281C",bk=mm(lacqT("#15110F","#3A2A22"),{roughness:.28}),bz=bronze(),
      top=mm(topT(g=>{g.fillStyle="#15110F";g.fillRect(0,0,1024,1024);noise(g,1024,1024,3000,"60,40,30",.08)},{ring:[[.965,16,RD],[.9,5,RD]],m:(g,s)=>MO.lozenge(g,s,RD),n:9,mr:.932,s:.026}),{roughness:.25}),
      side=mm(bandT(fillC("#15110F"),{lines:RD,m:(g,s)=>MO.lozenge(g,s,RD),n:14,s:.28}),{roughness:.3}),
      scr=mm(cv(512,512,(g,w,h)=>{g.fillStyle="#15110F";g.fillRect(0,0,w,h);g.strokeStyle=RD;g.lineWidth=14;g.strokeRect(14,14,w-28,h-28);g.lineWidth=4;g.strokeRect(36,36,w-72,h-72);
        for(let y=0;y<5;y++)for(let x=0;x<4;x++){g.save();g.translate(90+x*111,92+y*82);MO.lozenge(g,26,y%2?"#C8A050":RD);g.restore()}noise(g,w,h,2000,"0,0,0",.06)}),{roughness:.3});
      return{frame:0x7A2216,
        table(){sqTop(7.9,1.0,top,side);bx(side,0,-1.6,0,15.2,1.2,15.2);
          for(const a of[-1,1])for(const b of[-1,1]){bx(bk,a*7,(GY+.9-2.2)/2,b*7,1.1,-2.2-GY-.9,1.1,null,4);ct(bz,a*7,GY+.5,b*7,.62,.85,1.0,12);cy(bz,a*7,-6,b*7,.7,.35,12);bx(bz,a*7.86,-.5,b*7.86,.5,1.12,.5)}
          for(const s of[-1,1]){bx(bk,0,GY+4,s*7,13,.6,.6,null,4);bx(bk,s*7,GY+4,0,.6,.6,13,null,4)}},
        bench(){bx(bk,0,YS-.6,BZ,13.4,1.2,5.0,null,4);bx(side,0,YS-1.65,BZ+2.35,13.0,.9,.3);bx(side,0,YS-1.65,BZ-2.35,13.0,.9,.3);
          for(const a of[-1,1])for(const b of[-1,1]){bx(bk,a*6.1,(GY+YS-1.2)/2,BZ+b*2.0,.9,YS-1.2-GY,.9,null,4);ct(bz,a*6.1,GY+.45,BZ+b*2.0,.55,.75,.9,12);bx(bz,a*6.7,YS-.3,BZ+b*2.5,.4,.66,.4)}
          bx(bk,0,YS+3.7,BZ-2.7,12.4,7.4,.45,null,4);bx(scr,0,YS+3.7,BZ-2.45,11.4,6.6,.06);bx(bz,0,YS+7.5,BZ-2.7,12.6,.25,.6);
          for(const a of[-1,1]){bx(bz,a*6.2,YS+.3,BZ-2.7,.6,.6,.7);bx(bz,a*6.2,YS+7.2,BZ-2.7,.6,.6,.7)}},
        stool(){bx(bk,0,(GY-5.6)/2,0,3.0,13.4,3.0,null,4);bx(side,0,-6.5,0,3.12,1.0,3.12);bx(side,0,GY+1.0,0,3.12,1.0,3.12);bx(bk,0,-5.3,0,3.6,.6,3.6,null,4);
          for(const a of[-1,1])for(const b of[-1,1])bx(bz,a*1.72,-5.3,b*1.72,.36,.7,.36)},
        lamp(){const d=1.8;la(bz,[[0,GY],[2.0,GY],[1.9,GY+.4],[1.1,GY+1.2],[.45,GY+2.4],[.32,GY+3],[0,GY+3]],24);cy(bz,0,(GY+3-7.6+d)/2,0,.26,-7.6+d-GY-3,10);
          for(const y of[GY+6,GY+10,-8.1+d])cy(bz,0,y,0,.45,.28,12);
          la(bz,[[0,-7.7],[.7,-7.7],[.35,-7.35],[.3,-6.9],[1.5,-6.55],[1.6,-6.2],[1.35,-6.22],[0,-6.4]].map(([r,y])=>[r,y+d]),24);fire(0,-6.35+d,0,.75)}}};
    // ---- 漢：朱黑漆、雲氣紋；長信宮燈 ----
    F.han=()=>{const V="#B0301E",BK="#1A1210",bk=mm(lacqT(BK,"#4A2A20"),{roughness:.28}),ver=mm(lacqT(V,"#E06040"),{roughness:.3}),gd=gold(),
      cl=c=>(g,s,i)=>{g.scale(i%2?-1:1,1);MO.cloud(g,s,c)},
      side=mm(bandT(fillC(V),{lines:BK,m:cl(BK),n:10,s:.24}),{roughness:.3}),sideB=mm(bandT(fillC(BK),{lines:V,m:cl(V),n:10,s:.24}),{roughness:.3}),
      top=mm(topT(fillC(BK),{round:1,ring:[[.912,46,V],[.86,4,V],[.968,4,"#C9A050"]],m:cl(BK),n:20,mr:.912,s:.026}),{roughness:.25}),
      pan=mm(cv(512,512,(g,w,h)=>{fillC(BK)(g,w,h);g.strokeStyle=V;g.lineWidth=16;g.strokeRect(10,10,w-20,h-20);for(let y=0;y<4;y++)for(let x=0;x<3;x++){g.save();g.translate(110+x*150+(y%2)*40,80+y*115);g.scale(y%2?-1:1,1);MO.cloud(g,46,V);g.restore()}}),{roughness:.3}),
      mat=mm(TX(256,256,(g,w,h)=>{g.fillStyle="#C9AE7A";g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=(y/8%2)*8;x<w;x+=16){g.fillStyle="rgba(90,60,30,.35)";g.fillRect(x,y,8,7)}},6),{roughness:.9});
      return{frame:0x1E1210,
        table(){roundTop(8.2,.9,top,sideB,bk);la(bk,[[0,GY+1.1],[3.6,GY+1.1],[3.6,GY+1.9],[3.2,GY+2.2],[1.6,GY+3.2],[1.3,GY+6],[1.25,GY+12],[1.5,GY+15.5],[2.6,GY+17.3],[3.2,GY+18.1],[0,GY+18.1]],40);
          for(const y of[GY+2.0,GY+3.4,GY+15.6,GY+17.5])tor(ver,0,y,0,y<GY+3?3.45:y<GY+4?1.6:y<GY+16?1.55:2.9,.12,TAU,null,40);
          for(let i=0;i<3;i++){const a=i/3*TAU+PI/6,x=Math.sin(a)*3.1,z=Math.cos(a)*3.1;sp(gd,x,GY+.55,z,.8,.6,.8);sp(gd,x*1.12,GY+1.0,z*1.12,.42)}},
        bench(){bx(bk,0,YS-.7,BZ,13.4,1.4,5.0,null,4);bx(side,0,YS-.75,BZ+2.52,13.4,1.1,.06);bx(mat,0,YS+.07,BZ+.15,12.6,.14,4.4);bx(ver,0,YS+.02,BZ+2.45,13.5,.14,.2);
          for(const a of[-1,1])for(const b of[-1,1]){bx(bk,a*6.0,(GY+YS-1.4)/2,BZ+b*1.9,.9,YS-1.4-GY,.9,null,4);sp(gd,a*6.0,GY+.4,BZ+b*1.9,.7,.45,.7)}
          bx(bk,0,YS+3.7,BZ-2.65,12.8,7.4,.4,null,4);bx(pan,0,YS+3.7,BZ-2.42,11.8,6.6,.06);},
        stool(){ct(bk,0,GY+6.7,0,1.9,2.2,13.4,28);K.add(new T.CylinderGeometry(1.99,1.99,1.4,32,1,true),side,[0,-7.0,0]);K.add(new T.CylinderGeometry(2.17,2.17,1.0,32,1,true),side,[0,GY+1.2,0]);ct(ver,0,-5.3,0,2.25,2.05,.6,32);tor(gd,0,-5.62,0,2.08,.07,TAU,null,32)},
        lamp(sx){const lx=-sx*1.0,d=3.6;bx(bk,0,(GY+d-10)/2,0,2.6,-10+d-GY+.2,2.6,null,4);bx(sideB,0,-10.8+d,0,2.7,.9,2.7);
          cy(gd,0,(-9.85+d),0,1.15,.3,20);la(gd,[[0,(-9.7+d)],[1.25,(-9.7+d)],[1.15,(-8.9+d)],[.85,(-8.0+d)],[.55,(-7.2+d)],[.46,(-6.9+d)],[0,(-6.9+d)]],20);sp(gd,0,(-6.35+d),0,.52,.6,.52);sp(gd,0,(-5.85+d),-.25,.26);
          cy(gd,lx,(-7.9+d),.35,.8,1.2,16);ct(gd,lx,(-7.15+d),.35,.38,.82,.35,16);beam(gd,[-lx*.25,(-7.1+d),0],[lx,(-6.95+d),.35],.18,0,10);beam(gd,[sx*.2,(-7.9+d),.15],[lx*.6,(-8.4+d),.35],.16,0,10);
          bx(lit(cv(16,16,g=>{g.fillStyle="#FFC874";g.fillRect(0,0,16,16)}),1.4),lx,(-7.9+d),1.12,.75,.62,.06);glow(lx,(-7.9+d),.6,3.4,.6)}}};
    // ---- 三國：行軍帳的粗木、鐵箍、皮革；火盆 ----
    F.sanguo=()=>{const dw=mm(woodT("#3A2A1E","#120A06",{n:120,a:.3,lw:3}),{roughness:.85}),ir=X.iron,
      pk=mm(topT(g=>grain(g,1024,1024,"#45311F","#140C07",{n:220,a:.3,plank:7,wav:4}),{round:1,ring:[[.985,20,"#1C1A18"]]}),{roughness:.85}),
      le=mm(TX(256,256,(g,w,h)=>{g.fillStyle="#6B4428";g.fillRect(0,0,w,h);noise(g,w,h,5000,"30,15,5",.2);noise(g,w,h,2000,"255,220,180",.06);for(let i=0;i<20;i++){g.strokeStyle="rgba(40,20,8,.25)";g.lineWidth=1;g.beginPath();g.moveTo(rr(0,w),rr(0,h));g.quadraticCurveTo(rr(0,w),rr(0,h),rr(0,w),rr(0,h));g.stroke()}},2),{roughness:.7}),
      coal=M(0x3A1408,{emissive:0xFF4A10,emissiveIntensity:.9,roughness:.9});
      return{frame:0x3A2A1E,
        table(){roundTop(8.2,.9,pk,dw);for(const y of[-.16,-.74])tor(ir,0,y,0,8.23,.08,TAU,null,96);for(let i=0;i<24;i++){const a=i/24*TAU;sp(ir,Math.sin(a)*8.27,-.45,Math.cos(a)*8.27,.13)}
          cy(ir,0,-1.5,0,1.3,.9,12);bx(dw,0,-1.35,0,9,.8,1.0,[0,PI/4,0],4);bx(dw,0,-1.35,0,9,.8,1.0,[0,-PI/4,0],4);
          const P=[];for(let i=0;i<4;i++){const a=PI/4+i*PI/2,t=[Math.sin(a)*2.6,-1.6,Math.cos(a)*2.6],b=[Math.sin(a)*6.2,GY,Math.cos(a)*6.2];beam(dw,t,b,.55,0,8,4);P.push([Math.sin(a)*4.6,-11,Math.cos(a)*4.6]);tor(ir,Math.sin(a)*3.0,-3.4,Math.cos(a)*3.0,.6,.08,TAU,[PI/2,0,0],12)}
          for(let i=0;i<4;i++)beam(dw,P[i],P[(i+1)%4],.3,0,8,4)},
        bench(){bx(dw,0,YS-.45,BZ,13.2,.9,4.6,null,5);for(const x of[-5,5]){beam(dw,[x,GY,BZ-2.1],[x,YS-.9,BZ+1.9],.45,0,8,4);beam(dw,[x,GY,BZ+2.1],[x,YS-.9,BZ-1.9],.45,0,8,4);cy(ir,x,(GY+YS-.9)/2,BZ,.3,.9,8,[0,0,PI/2])}
          bx(le,0,YS+.04,BZ+.3,11,.1,4.2);bx(le,0,YS-.75,BZ+2.36,11,1.5,.08);
          for(const x of[-6.1,6.1]){beam(dw,[x,GY,BZ-2.5],[x,YS+6.6,BZ-3.0],.5,0,8,4);sp(ir,x,YS+6.7,BZ-3.0,.32)}for(const y of[YS+1.4,YS+6.0])cy(dw,0,y,BZ-2.85,.28,12.4,8,[0,0,PI/2],4);
          bx(le,0,YS+3.7,BZ-2.75,11,4.2,.1,[-.06,0,0]);for(let i=0;i<9;i++){const x=-5+i*1.25;cy(ir,x,YS+5.85,BZ-2.6,.06,.5,4);cy(ir,x,YS+1.55,BZ-2.6,.06,.5,4)}},
        stool(){for(const x of[-1.6,1.6]){beam(dw,[x,GY,-1.8],[x,-5.4,1.8],.26,0,8);beam(dw,[x,GY,1.8],[x,-5.4,-1.8],.26,0,8);cy(ir,x,(GY-5.4)/2,0,.22,.5,8,[0,0,PI/2])}
          for(const z of[-1.8,1.8]){cy(dw,0,-5.4,z,.2,3.6,8,[0,0,PI/2]);cy(dw,0,GY+.2,z,.18,3.6,8,[0,0,PI/2])}bx(le,0,-5.5,0,3.3,.08,3.4)},
        lamp(){for(let i=0;i<3;i++){const a=i/3*TAU+.3;beam(ir,[Math.sin(a)*2.3,GY,Math.cos(a)*2.3],[Math.sin(a)*1.0,(-8.3+2),Math.cos(a)*1.0],.15,0,6)}tor(ir,0,GY+6,0,1.75,.08,TAU,null,20);
          la(ir,[[0,(-8.7+2)],[.6,(-8.7+2)],[1.35,(-8.2+2)],[1.75,(-7.3+2)],[1.9,(-7.15+2)],[1.7,(-7.15+2)],[0,(-7.6+2)]],20);for(let i=0;i<8;i++){const a=i/8*TAU;sp(ir,Math.sin(a)*1.84,(-7.3+2),Math.cos(a)*1.84,.12)}
          cy(coal,0,(-7.35+2),0,1.55,.22,14);fire(0,(-7.3+2),0,1.25)}}};
    // ---- 魏晉：竹榻、竹凳、竹桌；畫著水墨竹的紙燈籠 ----
    F.weijin=()=>{const bam=mm(TX(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#AFA65A");gr.addColorStop(.5,"#CFC47C");gr.addColorStop(1,"#A39850");g.fillStyle=gr;g.fillRect(0,0,w,h);
        for(let i=0;i<60;i++){g.fillStyle=`rgba(90,80,30,${rr(.05,.15)})`;g.fillRect(0,rr(0,h),w,1)}for(const x of[60,188]){g.fillStyle="rgba(70,60,20,.6)";g.fillRect(x,0,6,h);g.fillStyle="rgba(255,250,210,.4)";g.fillRect(x+6,0,3,h)}noise(g,w,h,1200,"60,50,10",.08)}),{roughness:.5}),
      slat=mm(topT((g,w,h)=>{for(let y=0;y<h;y+=34){g.fillStyle=(y/34)%2?"#C2B56C":"#B5A85E";g.fillRect(0,y,w,34);g.fillStyle="rgba(60,50,15,.5)";g.fillRect(0,y,w,3);for(let k=0;k<3;k++){g.fillStyle="rgba(80,70,20,.45)";g.fillRect(rr(0,w),y+3,5,31)}}noise(g,w,h,6000,"60,50,10",.08)},{round:1,ring:[[.985,22,"#6E5A2C"],[.955,6,"#6E5A2C"]]}),{roughness:.55}),
      rat=mm(bandT(fillC("#9C8448"),{n:1,m:()=>{},post:(g,w,h)=>{g.strokeStyle="rgba(60,45,15,.6)";g.lineWidth=3;for(let x=-h;x<w;x+=10){g.beginPath();g.moveTo(x,0);g.lineTo(x+h,h);g.stroke()}}}),{roughness:.7}),
      paper=lit(lanT("#F3E0B8",{edge:"#C9AE78",draw:(g,h)=>{g.strokeStyle="rgba(30,40,28,.85)";g.fillStyle="rgba(30,40,28,.8)";g.lineCap="round";
        for(const[x,lw]of[[-30,7],[18,5]]){g.lineWidth=lw;for(let y=h*.9;y>h*.1;y-=34){g.beginPath();g.moveTo(x,y-h/2);g.lineTo(x+2,y-30-h/2);g.stroke()}}
        for(let k=0;k<11;k++){g.save();g.translate(rr(-50,60),rr(-h*.4,h*.1));g.rotate(rr(-1.2,1.2)+(k%2?PI:0));g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(18,-6,44,0);g.quadraticCurveTo(18,5,0,0);g.fill();g.restore()}}}),.6),dk=M(0x5A4A26,{roughness:.6});
      const tube=(x0,y0,z0,x1,y1,z1,r)=>beam(bam,[x0,y0,z0],[x1,y1,z1],r,0,10,6);
      return{frame:0x6E5A2C,
        table(){roundTop(8.2,.7,slat,rat);tor(bam,0,-1.0,0,7.3,.36,TAU,null,48);tor(bam,0,GY+5,0,5.95,.3,TAU,null,40);
          for(const a of[-1,1])for(const b of[-1,1]){tube(a*4.2,GY,b*4.2,a*4.2,-.7,b*4.2,.55);tube(a*5.0,GY,b*3.3,a*5.0,-.7,b*3.3,.3);tube(a*4.2,-1.0,b*4.2,a*5.15,-1.0,b*5.15,.25)}},
        bench(){for(const z of[BZ+2.2,BZ-2.2])tube(-6.6,YS-.35,z,6.6,YS-.35,z,.4);for(const x of[-6.4,6.4])tube(x,YS-.35,BZ-2.4,x,YS-.35,BZ+2.4,.36);
          for(let i=0;i<9;i++)bx(bam,0,YS-.06,BZ-2+i*.5,13,.16,.42,null,6);
          for(const x of[-6.4,0,6.4])for(const z of[BZ+2.1,BZ-2.1])tube(x,GY,z,x,YS-.3,z,.42);for(const z of[BZ+2.1,BZ-2.1])tube(-6.4,GY+3,z,6.4,GY+3,z,.26);
          for(const x of[-6.4,6.4]){tube(x,YS,BZ-2.4,x,YS+6.8,BZ-2.9,.4);tube(x,YS+2.8,BZ-2.3,x,YS+2.8,BZ+2.2,.3);tube(x,YS-.3,BZ+2.1,x,YS+2.9,BZ+2.1,.3)}
          for(const y of[YS+6.4,YS+4.0,YS+1.5])tube(-6.8,y,BZ-2.4-(y-YS)*.07,6.8,y,BZ-2.4-(y-YS)*.07,y>YS+6?.36:.26);
          for(let i=-5;i<=5;i++)tube(i*1.1,YS+1.5,BZ-2.5,i*1.1,YS+4.0,BZ-2.68,.13)},
        stool(){for(let i=0;i<9;i++){const a=i/9*TAU;tube(Math.sin(a)*1.7,GY,Math.cos(a)*1.7,Math.sin(a)*1.7,-5.5,Math.cos(a)*1.7,.36)}tor(bam,0,-6.2,0,1.78,.18,TAU,null,24);tor(bam,0,GY+.8,0,1.78,.18,TAU,null,24);
          K.add(new T.CircleGeometry(2.25,32),slat,[0,-5.0,0],[-PI/2,0,0]);ct(rat,0,-5.25,0,2.25,2.2,.5,32,null,true)},
        lamp(sx){const px=sx*2.0,Y=-3.6;tube(px,GY,0,px,Y+3.6,0,.34);tube(px,Y+3.2,0,0,Y+3.0,0,.22);cy(dk,0,Y+2.2,0,.04,1.6,4);
          cy(paper,0,Y,0,1.15,2.8,16);for(const y of[Y+1.43,Y-1.43])cy(dk,0,y,0,1.21,.16,16);cy(dk,0,Y+1.7,0,.42,.42,12);cy(dk,0,Y-2.2,0,.08,1.2,4);glow(0,Y,0,4.6,.55)}}};
    // ---- 南北朝：佛教石刻，蓮瓣石桌、蓮座石凳；石燈幢 ----
    F.nanbei=()=>{const SS="#A89276",st=mm(stT(SS,1),{roughness:.85}),s2=mm(stT("#8E7A62",1),{roughness:.9}),
      lo=(g,s)=>MO.lotus(g,s,"#B39C7E","#D8C6A8","#6E5A44"),
      top=mm(topT(g=>{g.fillStyle=SS;g.fillRect(0,0,1024,1024);noise(g,1024,1024,14000,"255,255,255",.1);noise(g,1024,1024,14000,"0,0,0",.12)},{round:1,ring:[[.985,10,"#6E5A44"],[.83,6,"#6E5A44"]],m:lo,n:28,mr:.905,s:.065}),{roughness:.85}),
      band=mm(bandT(g=>{g.fillStyle=SS;g.fillRect(0,0,1024,128);noise(g,1024,128,4000,"0,0,0",.12)},{lines:"#6E5A44",ly:[.0,.92],m:lo,n:16,s:.38,y:.55}),{roughness:.85}),
      wins=(g,w,h,c)=>{g.fillStyle=c;for(let k=0;k<4;k++){const x=(k*2+.5)/8*w;g.beginPath();g.moveTo(x-10,h*.85);g.lineTo(x-10,h*.4);g.quadraticCurveTo(x,h*.12,x+10,h*.4);g.lineTo(x+10,h*.85);g.fill()}},
      win=cv(256,128,(g,w,h)=>{g.fillStyle=SS;g.fillRect(0,0,w,h);noise(g,w,h,3000,"0,0,0",.15);wins(g,w,h,"#FFD27A")}),mask=cv(256,128,(g,w,h)=>{g.fillStyle="#000";g.fillRect(0,0,w,h);wins(g,w,h,"#FFE0A0")}),
      chamber=M(0xffffff,{map:win,emissive:0xffffff,emissiveMap:mask,emissiveIntensity:1.3,roughness:.85});
      const petals=(m,n,R,y,w,h,t,tilt,cz)=>{for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;sp(m,Math.sin(a)*R,y,(cz||0)+Math.cos(a)*R,w,h,t,[tilt,a,0,"YXZ"])}};   /* cz：花瓣圈中心的 z（意見回饋 524） */
      return{frame:0x6B4A2E,
        table(){roundTop(8.2,1.0,top,band,s2);la(s2,[[0,GY],[4.4,GY],[4.4,GY+1.2],[3.6,GY+1.4],[3.0,GY+2.4],[1.9,GY+3.4],[1.6,GY+9],[1.6,GY+13],[2.2,GY+15.5],[3.0,GY+16.8],[3.4,GY+18],[0,GY+18]],8);
          petals(st,16,2.75,-2.9,.8,1.6,.38,.55);petals(st,16,3.1,GY+2.4,.85,1.5,.38,-.85);tor(st,0,GY+9.5,0,1.7,.22,TAU,null,24);tor(st,0,GY+12.5,0,1.7,.22,TAU,null,24)},
        bench(){bx(st,0,YS-.5,BZ,13.4,1.0,4.9,null,8);for(const x of[-4.8,4.8]){bx(s2,x,(GY+YS-1)/2,BZ,2.4,YS-1-GY,4.0,null,8);bx(band,x,YS-2.3,BZ,2.5,1.4,4.1);bx(band,x,GY+1.0,BZ,2.7,1.6,4.3)}
          bx(st,0,YS+2.9,BZ-2.35,12.6,5.8,.8,[-.06,0,0],8);bx(band,0,YS+5.2,BZ-1.98,12.6,1.3,.08,[-.06,0,0]);tor(st,0,YS+5.9,BZ-2.4,2.5,.38,PI,[0,0,0],24);sp(st,0,YS+8.6,BZ-2.4,.45,.7,.45);petals(st,8,.5,YS+8.1,.28,.5,.15,.6,BZ-2.4)}   /* 意見回饋 524：靠背頂上那圈蓮瓣少了 z，跑到石桌正中間上方浮著 */,
        stool(){ct(s2,0,GY+6.5,0,1.6,2.1,13,24);petals(st,12,1.75,-6.1,.62,1.15,.3,.6);petals(st,12,2.1,GY+1.2,.65,1.1,.3,-.85);ct(st,0,-5.3,0,2.15,1.95,.6,24)},
        lamp(){const Y=-4.4;la(s2,[[0,GY],[2.3,GY],[2.3,GY+1.0],[1.7,GY+1.3],[0,GY+1.3]],8);petals(st,8,1.35,GY+1.7,.55,.9,.3,-.85);cy(st,0,(GY+1.6+Y-2.3)/2,0,.5,Y-2.3-GY-1.6,8);
          tor(st,0,GY+7,0,.55,.12,TAU,null,8);la(st,[[0,Y-2.4],[.6,Y-2.4],[1.5,Y-1.6],[1.65,Y-1.3],[0,Y-1.3]],8);petals(st,8,1.25,Y-1.9,.5,.8,.25,.6);
          K.add(new T.CylinderGeometry(1.05,1.05,2.3,8),chamber,[0,Y,0]);ct(st,0,Y+1.25,0,1.6,1.7,.25,8);ct(st,0,Y+1.85,0,.25,2.25,1.0,8);ct(st,0,Y+1.35,0,2.25,2.3,.18,8);
          for(let i=0;i<5;i++)cy(st,0,Y+2.55+i*.36,0,.48-.07*i,.2,8);sp(st,0,Y+4.5,0,.32,.42,.32);glow(0,Y,0,3.6,.5)}}};
    // ---- 隋：實用的上漆木作；運河船燈 ----
    F.sui=()=>{const LAC="#46201A",BLK="#1A120E",lac=mm(lacqT(LAC,"#6A3424"),{roughness:.38}),blk=mm(lacqT(BLK,"#3A2A20"),{roughness:.3}),br=M(0xB89050,{metalness:.4,roughness:.4}),
      top=mm(topT(fillC(LAC),{ring:[[.975,22,BLK],[.93,4,"#C9A050"]]}),{roughness:.3}),wd=mm(woodT("#3A281C","#120A06",{n:90}),{roughness:.7}),
      paper=lit(lanT("#EBD9A8",{edge:"#B8925A",ribs:18,rc:"#8A6A3A",bands:[[.14,.06,"#A8281C"],[.8,.06,"#A8281C"]],draw:chT("隋","#2A1A10",.36)}),.6),red=M(0xA8281C,{roughness:.8,side:T.DoubleSide});
      return{frame:0x4A1C12,
        table(){sqTop(7.8,.8,top,blk);bx(lac,0,-1.4,0,14.8,1.1,14.8,null,4);legs(lac,7.0,1.0,GY,-.8,false,4);for(const s of[-1,1]){bx(blk,0,GY+3,s*7,14,.5,.5,null,4);bx(blk,s*7,GY+3,0,.5,.5,14,null,4)}
          for(const a of[-1,1])for(const b of[-1,1])bx(br,a*7.4,-1.3,b*7.4,.5,1.0,.5)},
        bench(){for(let i=0;i<3;i++)bx(lac,0,YS-.25,BZ+1.55-i*1.55,13.2,.5,1.45,null,6);for(const z of[BZ+2.2,BZ-2.2])bx(blk,0,YS-.8,z,13,.6,.4,null,4);
          for(const x of[-6.2,0,6.2])for(const z of[BZ+1.9,BZ-1.9])bx(lac,x,(GY+YS-.5)/2,z,.8,YS-.5-GY,.8,null,4);for(const z of[BZ+1.9,BZ-1.9])bx(blk,0,GY+3,z,12.4,.4,.4,null,4);
          for(const x of[-6.2,6.2])bx(lac,x,YS+3.2,BZ-2.3,.7,6.4,.7,null,4);bx(blk,0,YS+6.4,BZ-2.3,13.6,.6,.8,null,4);bx(blk,0,YS+2.0,BZ-2.3,12.4,.4,.5,null,4);
          for(let i=-5;i<=5;i++)bx(lac,i*1.05,YS+4.2,BZ-2.3,.3,4.2,.3,null,4)},
        stool(){bx(lac,0,-5.35,0,3.6,.5,3.6,null,4);legs(lac,1.4,.5,GY,-5.6,false,4);for(const s of[-1,1]){bx(blk,0,GY+3,s*1.4,2.8,.3,.3);bx(blk,s*1.4,GY+3,0,.3,.3,2.8)}},
        lamp(sx){const px=sx*2.0,Y=-4.4;cy(wd,px,(GY+Y+4.2)/2,0,.3,Y+4.2-GY,8,null,4);beam(wd,[px,Y+3.4,0],[-sx*.3,Y+2.9,0],.22,0,8,4);beam(wd,[px,Y+1.6,0],[px*.45,Y+3.1,0],.15,0,6,4);
          sp(br,px,Y+4.35,0,.3);bx(red,px-sx*.9,Y+3.95,0,1.5,.8,.04);cy(blk,0,Y+2.1,0,.04,1.4,4);sp(paper,0,Y,0,1.0,1.3,1.0);for(const y of[Y+1.22,Y-1.22])cy(blk,0,y,0,.42,.22,12);cy(red,0,Y-1.9,0,.09,1.2,6);glow(0,Y,0,4.0,.45)}}};
    // ---- 唐：朱漆描金寶相花、豐腴的造型、三彩；華麗宮燈 ----
    F.tang=()=>{const R="#9E1E1A",GD="#D9A441",GR="#2E7D5B",AM="#D98E2E",CR="#F1E3C2",red=mm(lacqT(R,"#C84030"),{roughness:.3}),gd=gold(),
      ros=(g,s,i)=>MO.rosette(g,s,GD,i%2?GR:AM,CR),
      top=mm(topT(fillC(R),{round:1,ring:[[.975,8,GD],[.84,5,GD]],m:ros,n:16,mr:.908,s:.052}),{roughness:.28}),side=mm(bandT(fillC(R),{lines:GD,m:ros,n:12,s:.3}),{roughness:.3}),
      kun=(n,h)=>mm(bandT(fillC(R),{h,lines:GD,ly:[.03,.93],n,s:.36,y:.52,m:(g,s)=>{g.fillStyle="#2A0E0A";g.beginPath();g.moveTo(-s,s*1.1);g.lineTo(-s,0);g.bezierCurveTo(-s,-s*.55,-s*.45,-s*.45,-s*.22,-s*.7);g.quadraticCurveTo(0,-s*1.05,s*.22,-s*.7);
        g.bezierCurveTo(s*.45,-s*.45,s,-s*.55,s,0);g.lineTo(s,s*1.1);g.closePath();g.fill();g.strokeStyle=GD;g.lineWidth=s*.07;g.stroke()}}),{roughness:.3}),
      sanc=mm(TX(512,256,(g,w,h)=>{g.fillStyle=CR;g.fillRect(0,0,w,h);for(let i=0;i<46;i++){const x=rr(0,w),c=[GR,AM,AM,"#7A4A1E"][i%4],ww=rr(10,36),l=rr(.4,1)*h,gr=g.createLinearGradient(0,0,0,l);gr.addColorStop(0,hexA(c,.95));gr.addColorStop(.8,hexA(c,.7));gr.addColorStop(1,hexA(c,0));
        g.fillStyle=gr;g.beginPath();g.moveTo(x-ww/2,0);g.lineTo(x+ww/2,0);g.quadraticCurveTo(x+ww/2,l*.9,x,l);g.quadraticCurveTo(x-ww/2,l*.9,x-ww/2,0);g.fill()}noise(g,w,h,2000,"255,255,255",.1)}),{roughness:.22}),
      silk=lit(lanT("#C32A1C",{edge:"#6A0E0A",ribs:12,rc:GD,ra:.9,rw:4,draw:(g,h)=>MO.rosette(g,h*.22,GD,GR,CR)}),.6,{roughness:.55}),gm=M(0x2E7D5B,{roughness:.5}),am=M(0xD98E2E,{roughness:.5});
      return{frame:0x6E1612,
        table(){roundTop(8.2,1.1,top,side,red);la(red,[[0,GY+2.2],[2.2,GY+2.2],[2.6,GY+3],[2.8,GY+4.5],[2.2,GY+6.5],[1.3,GY+8],[1.15,GY+10],[1.6,GY+12],[2.3,GY+13.5],[2.3,GY+15],[1.6,GY+16],[2.8,GY+17.3],[3.4,GY+17.9],[0,GY+17.9]],32);
          for(const[y,r]of[[GY+4.5,2.82],[GY+13.5,2.33],[GY+17.3,2.82],[GY+8,1.33]])tor(gd,0,y,0,r,.12,TAU,null,40);K.add(new T.CylinderGeometry(4.6,4.8,2.2,40,1,true),kun(8,128),[0,GY+1.1,0]);ct(red,0,GY+2.3,0,4.75,4.75,.2,40);tor(gd,0,GY+2.4,0,4.75,.1,TAU,null,48)},
        bench(){const kb=kun(3,1024);bx(kb,0,(GY+YS-.9)/2,BZ,13.2,YS-.9-GY,4.6);bx(red,0,YS-.45,BZ,13.6,.9,5.0,null,4);bx(sanc,0,YS+.2,BZ+.1,12.6,.5,4.4);
          bx(red,0,YS+3.4,BZ-2.5,13.0,6.4,.5,null,4);bx(side,0,YS+5.3,BZ-2.22,12.6,1.5,.06);cy(gd,0,YS+6.7,BZ-2.5,.34,13.6,12,[0,0,PI/2]);for(const x of[-6.9,6.9])sp(gd,x,YS+6.7,BZ-2.5,.45);
          for(const x of[-5.7,5.7]){cy(sanc,x,YS+1.0,BZ+.2,.75,4.2,16,[PI/2,0,0]);for(const z of[-2.12,2.12])cy(gd,x,YS+1.0,BZ+.2+z,.78,.12,16,[PI/2,0,0])}},
        stool(){la(sanc,[[0,GY],[1.6,GY],[2.1,GY+3],[2.4,GY+7],[2.1,GY+11],[1.8,GY+13.4],[2.15,GY+13.7],[2.1,GY+14],[0,GY+14]],28);tor(gd,0,GY+13.6,0,2.1,.1,TAU,null,28)},
        // 手繪長榻底下的壼門台座（朱漆、金邊）：長榻立牌放在台上，Pikafish 坐在榻前
        dais(top,w,d){bx(kun(3,1024),0,(GY+top-.5)/2,BZ,w,top-.5-GY,d);bx(red,0,top-.25,BZ,w+.5,.5,d+.5,null,4);for(const z of[BZ-d/2-.25,BZ+d/2+.25])bx(gd,0,top-.5,z,w+.6,.12,.12)},
        lamp(sx){const px=sx*2.1,Y=-4.2;cy(red,px,(GY+Y+3.6)/2,0,.32,Y+3.6-GY,10);ct(gd,px,GY+.5,0,.6,.9,1.0,10);sp(gd,px,Y+3.8,0,.42);bx(gd,px/2,Y+3.0,0,2.6,.22,.22);tor(gd,px*.55,Y+2.4,0,.55,.09,PI*1.5,[0,0,sx>0?0:PI],12);
          cy(gd,0,Y+2.0,0,.05,1.2,4);sp(silk,0,Y,0,1.45,1.25,1.45);ct(gd,0,Y+1.3,0,.5,1.0,.4,16);sp(gd,0,Y+1.65,0,.28);ct(gd,0,Y-1.3,0,1.0,.5,.35,16);
          for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.sin(a)*.55,z=Math.cos(a)*.55;cy(i%2?gm:am,x,Y-2.35,z,.07,1.8,4);sp(gd,x,Y-3.3,z,.12)}glow(0,Y,0,5,.5)}}};
    // ---- 五代：深色木、墨色、收斂；水墨山水屏風；素紙座燈 ----
    F.wudai=()=>{const dw=mm(woodT("#2B211B","#0E0A08",{n:110,a:.25}),{roughness:.5}),
      top=mm(topT(g=>grain(g,1024,1024,"#2E241D","#0E0A08",{n:200,a:.2}),{ring:[[.985,12,"#0E0A08"]]}),{roughness:.45}),
      ink=mm(cv(1024,512,(g,w,h)=>{g.fillStyle="#E4DAC2";g.fillRect(0,0,w,h);const ic=E.ink;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
        for(const[base,amp,a]of[[.5,.35,.22],[.62,.3,.38],[.78,.22,.65]]){g.fillStyle=hexA(ic,a);g.beginPath();g.moveTo(0,h);const ph=rnd()*9;for(let x=0;x<=w;x+=8){const t=x/w;g.lineTo(x,h*(base-amp*Math.pow(Math.max(0,Math.sin(t*PI*2.2+ph)*.6+Math.sin(t*PI*5.3+ph*2)*.3+.3),1.4)))}g.lineTo(w,h);g.fill();
          const gr=g.createLinearGradient(0,h*base,0,h*(base+.18));gr.addColorStop(0,"rgba(228,218,194,0)");gr.addColorStop(1,"rgba(228,218,194,.95)");g.fillStyle=gr;g.fillRect(0,h*(base-.02),w,h*.2)}
        g.strokeStyle=hexA(ic,.8);g.lineWidth=2;for(let i=0;i<40;i++){const x=rnd()*w,y=h*(.55+rnd()*.3);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-10-rnd()*14);g.stroke();g.beginPath();g.ellipse(x,y-16,5,3,0,0,TAU);g.stroke()}
        g.fillStyle="#A8281C";g.fillRect(w*.86,h*.12,26,26);noise(g,w,h,6000,"120,100,70",.05)}),{roughness:.8}),
      paper=lit(cv(256,256,(g,w,h)=>{g.fillStyle="#F0E8D4";g.fillRect(0,0,w,h);g.strokeStyle="rgba(40,30,20,.5)";g.lineWidth=3;g.strokeRect(16,16,w-32,h-32);noise(g,w,h,3000,"120,100,70",.06)}),.7);
      return{frame:0x231A15,
        table(){sqTop(7.7,.6,top,dw,4);bx(dw,0,-1.0,0,14.6,.8,14.6,null,4);legs(dw,6.9,.8,GY,-.6,false,4);for(const s of[-1,1]){bx(dw,0,-2.4,s*6.9,13.2,.35,.35,null,4);bx(dw,s*6.9,-2.4,0,.35,.35,13.2,null,4);bx(dw,0,GY+2.5,s*6.9,13.2,.4,.4,null,4)}},
        bench(){bx(dw,0,YS-.35,BZ,13.2,.7,4.6,null,4);bx(dw,0,YS-1.2,BZ+2.1,12.6,.9,.3,null,4);for(const x of[-6.2,6.2])for(const z of[BZ+1.9,BZ-1.9])bx(dw,x,(GY+YS-.7)/2,z,.7,YS-.7-GY,.7,null,4);
          bx(dw,0,YS+4.0,BZ-2.9,13.0,6.8,.4,null,4);bx(ink,0,YS+4.0,BZ-2.68,12.2,6.0,.05);for(const x of[-5.8,5.8])bx(dw,x,YS+.35,BZ-2.9,.8,.7,2.4,null,4)},
        stool(){bx(dw,0,-5.3,0,3.4,.5,3.4,null,4);legs(dw,1.35,.45,GY,-5.55,false,4);for(const s of[-1,1]){bx(dw,0,GY+2.5,s*1.35,2.7,.3,.3);bx(dw,s*1.35,GY+2.5,0,.3,.3,2.7)}},
        lamp(){const Y=-4.4;bx(dw,0,GY+.3,0,3.2,.6,.6,null,4);bx(dw,0,GY+.3,0,.6,.6,3.2,null,4);cy(dw,0,(GY+Y-1.4)/2,0,.22,Y-1.4-GY,8,null,4);
          bx(dw,0,Y-1.35,0,2.0,.15,2.0);bx(paper,0,Y,0,1.62,2.4,1.62);for(const a of[-1,1])for(const b of[-1,1])bx(dw,a*.85,Y,b*.85,.14,2.6,.14);bx(dw,0,Y+1.35,0,2.1,.18,2.1);ct(dw,0,Y+1.7,0,.15,1.45,.55,4,[0,PI/4,0]);glow(0,Y,0,3.6,.4)}}};
    // ---- 宋：素雅淺色木、細長的腳、青瓷繡墩；紗燈 ----
    F.song=()=>{const lw=mm(woodT("#C8A576","#8A6440",{n:110,a:.18,lw:1.6}),{roughness:.5}),
      top=mm(topT(g=>grain(g,1024,1024,"#CDAB7C","#8A6440",{n:220,a:.16,lw:1.6}),{ring:[[.99,8,"#9C7A4E"]]}),{roughness:.45}),
      cel=mm(TX(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#A9C6AE");gr.addColorStop(.5,"#94B49C");gr.addColorStop(1,"#86A88F");g.fillStyle=gr;g.fillRect(0,0,w,h);
        for(let i=0;i<70;i++){g.strokeStyle=`rgba(50,70,58,${rr(.12,.3)})`;g.lineWidth=rr(.6,1.4);g.beginPath();let x=rr(0,w),y=rr(0,h);g.moveTo(x,y);for(let k=0;k<5;k++){x+=rr(-30,30);y+=rr(-30,30);g.lineTo(x,y)}g.stroke()}noise(g,w,h,1500,"255,255,255",.08)}),{roughness:.2}),
      gauze=lit(lanT("#F1EADA",{edge:"#DCCFB4",draw:(g,h)=>{g.strokeStyle="rgba(50,40,30,.8)";g.lineCap="round";g.lineWidth=4;g.beginPath();g.moveTo(-50,h*.35);g.bezierCurveTo(-20,h*.1,0,0,40,-h*.3);g.stroke();g.lineWidth=2.5;g.beginPath();g.moveTo(-12,h*.08);g.quadraticCurveTo(10,h*.1,28,h*.2);g.stroke();
        for(let k=0;k<9;k++){g.fillStyle=k%3?"rgba(200,70,80,.75)":"rgba(240,240,235,.9)";g.beginPath();g.arc(rr(-40,40),rr(-h*.3,h*.25),rr(5,8),0,TAU);g.fill()}}}),.55);
      return{frame:0x9C7A4E,
        table(){sqTop(7.7,.6,top,lw,4);bx(lw,0,-.95,0,13.9,.7,13.9,null,4);for(const a of[-1,1])for(const b of[-1,1])beam(lw,[a*6.95,-.6,b*6.95],[a*7.25,GY,b*7.25],.38,0,12,4);
          for(const s of[-1,1]){cy(lw,0,GY+4,s*7.12,.17,14.2,8,[0,0,PI/2],4);cy(lw,s*7.12,GY+4,0,.17,14.2,8,[PI/2,0,0],4)}},
        bench(){bx(lw,0,YS-.3,BZ,13.0,.6,4.4,null,4);for(const a of[-1,1])for(const b of[-1,1])beam(lw,[a*6.1,YS-.6,BZ+b*1.9],[a*6.3,GY,BZ+b*2.1],.32,0,10,4);
          for(const b of[-1,1])cy(lw,0,GY+3.5,BZ+b*2.0,.15,12.4,8,[0,0,PI/2],4);for(const a of[-1,1]){cy(lw,a*6.2,GY+3.5,BZ,.15,4.0,8,[PI/2,0,0],4);beam(lw,[a*6.1,YS,BZ-2.0],[a*6.1,YS+6.4,BZ-2.6],.3,0,10,4)}
          cy(lw,0,YS+6.5,BZ-2.62,.27,13.6,10,[0,0,PI/2],4);for(const a of[-1,1])sp(lw,a*6.85,YS+6.58,BZ-2.62,.3);cy(lw,0,YS+.9,BZ-2.15,.16,12.2,8,[0,0,PI/2],4);
          for(const x of[-3.4,0,3.4])bx(lw,x,YS+3.7,BZ-2.38,1.1,5.6,.16,[-.1,0,0],4)},
        stool(){la(cel,[[0,GY],[1.5,GY],[1.55,GY+.4],[2.0,GY+2.5],[2.25,GY+7],[2.0,GY+11.5],[1.6,GY+13.4],[1.85,GY+13.6],[1.85,GY+14],[0,GY+14]],32);
          for(const[y,r]of[[GY+2.5,2.02],[GY+11.5,2.02]])tor(cel,0,y,0,r,.1,TAU,null,32);for(let i=0;i<14;i++){const a=i/14*TAU;sp(cel,Math.sin(a)*2.1,GY+3.2,Math.cos(a)*2.1,.13);sp(cel,Math.sin(a)*2.1,GY+10.8,Math.cos(a)*2.1,.13)}},
        lamp(sx){const px=sx*1.8,Y=-4.4;la(cel,[[0,GY],[1.3,GY],[1.2,GY+.6],[.5,GY+1.2],[0,GY+1.2]],20);cy(lw,px*0,(GY+1.2+Y-1.7)/2,0,.2,Y-1.7-GY-1.2,8,null,4);
          bx(lw,0,Y-1.75,0,1.2,.12,1.2);for(const a of[-1,1])beam(lw,[0,Y-1.7,0],[a*.85,Y-1.25,0],.08,0,6);ct(gauze,0,Y,0,.85,.95,2.4,16);for(const y of[Y+1.22,Y-1.22])tor(lw,0,y,0,y>Y?.86:.96,.06,TAU,null,16);
          ct(lw,0,Y+1.45,0,.2,.6,.35,12);sp(lw,0,Y+1.75,0,.12);glow(0,Y,0,3.8,.45)}}};
    // ---- 元：青花瓷鼓桌、瓷墩；毛氈；圓燈 ----
    F.yuan=()=>{const BL="#22489A",WH="#F3F5F6",por=M(0xF3F5F6,{roughness:.16}),blue=M(0x22489A,{roughness:.3}),dw=mm(woodT("#3E2A1E","#140C07",{n:90}),{roughness:.6}),
      waves=(g,w,y0,y1)=>{g.strokeStyle=BL;g.lineWidth=3;for(let x=0;x<w;x+=44){g.beginPath();g.arc(x,y1,(y1-y0)*.8,PI,PI*1.75);g.stroke();g.beginPath();g.arc(x+22,y1,(y1-y0)*.45,PI,PI*1.8);g.stroke()}},
      body=mm(TX(1024,512,(g,w,h)=>{g.fillStyle=WH;g.fillRect(0,0,w,h);g.fillStyle=BL;for(const y of[.13,.24,.71,.86])g.fillRect(0,h*y,w,5);
        for(let i=0;i<16;i++){g.save();g.translate((i+.5)*w/16,h*.185);g.scale(1,.9);MO.lotus(g,h*.045,WH,WH,BL);g.restore()}
        for(let i=0;i<5;i++){g.save();g.translate((i+.5)*w/5,h*.47);MO.peony(g,h*.08,BL);g.restore()}waves(g,w,h*.74,h*.85);
        for(let i=0;i<12;i++){g.save();g.translate((i+.5)*w/12,h*.82);g.rotate(PI);g.restore()}noise(g,w,h,2000,"30,60,140",.05)}),{roughness:.16}),
      top=mm(topT(g=>{g.fillStyle=WH;g.fillRect(0,0,1024,1024)},{round:1,ring:[[.98,10,BL],[.83,5,BL],[.8,2,BL]],m:(g,s)=>MO.peony(g,s,BL),n:12,mr:.905,s:.032}),{roughness:.16}),
      side=mm(bandT(g=>{g.fillStyle=WH;g.fillRect(0,0,1024,128)},{lines:BL,n:1,m:()=>{},post:(g,w,h)=>waves(g,w,h*.25,h*.82)}),{roughness:.16}),
      felt=mm(cv(512,256,(g,w,h)=>{g.fillStyle="#9C2A22";g.fillRect(0,0,w,h);noise(g,w,h,8000,"60,10,5",.25);g.strokeStyle="#EADFC6";g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);g.strokeStyle=BL;g.lineWidth=6;g.strokeRect(30,30,w-60,h-60);
        for(let i=0;i<6;i++){g.save();g.translate(70+i*74,h/2);g.fillStyle="#EADFC6";g.beginPath();g.moveTo(0,-26);g.lineTo(20,0);g.lineTo(0,26);g.lineTo(-20,0);g.fill();g.fillStyle=BL;g.fillRect(-6,-6,12,12);g.restore()}}),{roughness:.95}),
      paper=lit(lanT(WH,{edge:"#C9D3E0",bands:[[.08,.05,BL],[.87,.05,BL]],draw:(g,h)=>{g.strokeStyle=BL;g.lineWidth=5;g.fillStyle=hexA(BL,.85);g.beginPath();g.moveTo(-90,-h*.35);g.quadraticCurveTo(-60,0,0,h*.05);g.quadraticCurveTo(60,0,90,-h*.35);g.stroke();MO.peony(g,h*.09,BL)}}),.55);
      const drum=(R,top0)=>{la(body,[[0,0],[.64,0],[.77,.082],[.94,.273],[1,.49],[.94,.71],[.77,.9],[.64,1],[0,1]].map(([r,y])=>[r*R,GY+y*top0]),32);
        for(const y of[GY+2.4,GY+top0-2.0]){const r=R*.82;for(let i=0;i<18;i++){const a=i/18*TAU;sp(por,Math.sin(a)*r,y,Math.cos(a)*r,.16)}}};
      return{frame:0x3E2A1E,
        table(){roundTop(8.2,.7,top,side,por);drum(4.7,18.3)},
        bench(){bx(dw,0,YS-.7,BZ,13.4,.8,4.9,null,4);for(const a of[-1,1])for(const b of[-1,1])bx(dw,a*6.2,(GY+YS-1.1)/2,BZ+b*2.0,.8,YS-1.1-GY,.8,null,4);for(const b of[-1,1])bx(dw,0,GY+2.5,BZ+b*2.0,12.4,.4,.4);
          bx(felt,0,YS+.0,BZ+.1,13.0,.5,4.6);bx(felt,0,YS-1.0,BZ+2.42,13.0,1.8,.08);for(const x of[-6.3,6.3])bx(dw,x,YS+3.1,BZ-2.45,.6,6.2,.6,null,4);bx(dw,0,YS+6.1,BZ-2.45,13.2,.5,.6,null,4);
          bx(felt,0,YS+3.4,BZ-2.42,12.0,4.8,.25);cy(felt,0,YS+1.0,BZ-1.75,.75,12.0,16,[0,0,PI/2]);for(const x of[-6.05,6.05])cy(blue,x,YS+1.0,BZ-1.75,.78,.12,16,[0,0,PI/2])},
        stool(){drum(2.45,14);K.add(new T.CircleGeometry(2.45*.64,24),top,[0,-4.99,0],[-PI/2,0,0])},
        lamp(sx){const px=sx*1.9,Y=-4.4;cy(dw,px,(GY+Y+3.4)/2,0,.28,Y+3.4-GY,8,null,4);ct(blue,px,GY+.5,0,.55,.85,1.0,10);bx(dw,px/2,Y+3.0,0,2.4,.24,.24,null,4);cy(dw,0,Y+2.0,0,.04,1.6,4);
          sp(paper,0,Y,0,1.25,1.18,1.25);for(const y of[Y+1.15,Y-1.15])cy(blue,0,y,0,.5,.22,14);cy(blue,0,Y-1.9,0,.1,1.2,6);sp(blue,0,Y-1.35,0,.16);glow(0,Y,0,4.4,.45)}}};
    // ---- 明：黃花梨、明式線條；官帽椅式的長椅背；六角宮燈 ----
    F.ming=()=>{const hh=mm(woodT("#9C6634","#5A2E12",{n:120,a:.28,fig:4,figR:36}),{roughness:.42}),dk=mm(woodT("#7A4A22","#3A1C0A",{n:80}),{roughness:.45}),rw=mm(woodT("#3A1C14","#120604",{n:90}),{roughness:.4}),
      top=mm(topT(g=>grain(g,1024,1024,"#9A6332","#5A2E12",{n:240,a:.25,fig:6,figR:60}),{ring:[[.99,12,"#7A4418"],[.91,5,"#8A5020"]]}),{roughness:.38}),
      cane=mm(TX(256,256,(g,w,h)=>{g.fillStyle="#C9A86A";g.fillRect(0,0,w,h);for(const d of[1,-1])for(let k=-h;k<w+h;k+=12){g.strokeStyle=d>0?"rgba(255,240,200,.35)":"rgba(90,60,20,.35)";g.lineWidth=4;g.beginPath();g.moveTo(k,0);g.lineTo(k+d*h,h);g.stroke()}
        for(let y=6;y<h;y+=12)for(let x=6;x<w;x+=12){g.fillStyle="rgba(60,40,15,.5)";g.beginPath();g.arc(x,y,2.2,0,TAU);g.fill()}},3),{roughness:.7}),
      dun=mm(TX(1024,512,(g,w,h)=>{grain(g,w,h,"#9C6634","#5A2E12",{n:90,a:.25});for(let k=0;k<5;k++){const x=(k+.5)/5*w,ww=w*.11,y0=h*.3,y1=h*.7;g.fillStyle="#24120A";g.beginPath();g.ellipse(x,(y0+y1)/2,ww/2,(y1-y0)/2,0,0,TAU);g.fill();g.strokeStyle="rgba(255,220,160,.35)";g.lineWidth=4;g.stroke()}}),{roughness:.42}),
      silk=lit(lanT("#B8261C",{edge:"#6A100A",bands:[[.04,.06,"#E2B65C"],[.9,.06,"#E2B65C"]],draw:(g,h)=>{MO.flower(g,h*.13,"#F4D9A0","#E2B65C");g.strokeStyle="#F4D9A0";g.lineWidth=3;g.beginPath();g.moveTo(-40,h*.3);g.quadraticCurveTo(0,h*.1,10,h*.05);g.stroke()}}),.6),
      gd=gold(),tas=M(0xC8102E,{roughness:.8});
      const chain=(m,x,y,z,segs)=>{for(const[L,th]of segs){const y1=y+L*Math.cos(th),z1=z-L*Math.sin(th);bx(m,x,(y+y1)/2,(z+z1)/2,1.25,L,.22,[-th,0,0],4);y=y1;z=z1}return[y,z]};
      return{frame:0x8A5A2B,
        table(){sqTop(7.9,.75,top,hh,4);bx(hh,0,-.95,0,15.3,.3,15.3,null,4);bx(dk,0,-1.25,0,14.9,.32,14.9,null,4);bx(hh,0,-1.95,0,15.4,1.1,15.4,null,4);
          for(const a of[-1,1])for(const b of[-1,1]){bx(hh,a*7.2,(GY+.9-2.5)/2,b*7.2,1.0,-2.5-GY-.9,1.0,null,4);bx(hh,a*7.05,GY+.45,b*7.05,1.15,.9,1.15,null,4)}
          for(const s of[-1,1])for(const ax of[0,1]){const P=(u,y)=>ax?[s*7.2,y,u]:[u,y,s*7.2];beam(hh,P(-7.0,-4.4),P(-4.2,-3.3),.36,.36,0,4);beam(hh,P(-4.2,-3.3),P(4.2,-3.3),.36,.36,0,4);beam(hh,P(4.2,-3.3),P(7.0,-4.4),.36,.36,0,4);
            for(const u of[-2.2,2.2])beam(hh,P(u,-3.3),P(u,-2.5),.28,.28,0,4)}},
        bench(){bx(hh,0,YS-.35,BZ,13.2,.7,4.6,null,4);bx(cane,0,YS+.01,BZ,12.4,.02,3.8);bx(hh,0,YS-1.15,BZ+2.15,12.6,.9,.25,null,4);
          for(const a of[-1,1])for(const b of[-1,1])cy(hh,a*6.3,(GY+YS-.7)/2,BZ+b*2.0,.38,YS-.7-GY,12,null,4);bx(hh,0,GY+1.4,BZ+2.05,12.6,.45,.6,null,4);for(const a of[-1,1])cy(hh,a*6.3,GY+3.2,BZ,.2,4.0,8,[PI/2,0,0],4);cy(hh,0,GY+4.2,BZ-2.0,.2,12.6,8,[0,0,PI/2],4);
          for(const a of[-1,1]){beam(hh,[a*6.3,YS,BZ-2.0],[a*6.3,YS+6.6,BZ-2.5],.34,0,12,4);cy(hh,a*6.3,YS+3.0,BZ,.22,4.6,8,[PI/2,0,0],4);cy(hh,a*6.3,YS+1.5,BZ+2.05,.22,3.0,8,null,4);beam(hh,[a*6.3,YS,BZ+.7],[a*6.3,YS+3,BZ+.5],.12,0,6)}
          cy(hh,0,YS+6.75,BZ-2.55,.32,14.0,12,[0,0,PI/2],4);for(const a of[-1,1])sp(hh,a*7.0,YS+6.85,BZ-2.55,.36,.34,.36);
          for(const x of[-3.6,0,3.6]){chain(hh,x,YS,BZ-2.0,[[2.4,-.22],[2.2,-.02],[2.1,.08]]);cy(dk,x,YS+3.6,BZ-2.38,.42,.06,20,[PI/2-.02,0,0])}},
        stool(){la(dun,[[0,GY],[1.6,GY],[1.7,GY+.6],[2.3,GY+4],[2.45,GY+7],[2.3,GY+10],[1.7,GY+13.4],[1.6,GY+14],[0,GY+14]],28);for(const y of[GY+.7,GY+13.3])tor(dk,0,y,0,1.72,.12,TAU,null,28);
          for(let i=0;i<12;i++){const a=i/12*TAU;sp(gd,Math.sin(a)*1.78,GY+1.1,Math.cos(a)*1.78,.1);sp(gd,Math.sin(a)*1.78,GY+12.9,Math.cos(a)*1.78,.1)}},
        lamp(sx){const px=sx*2.1,Y=-4.3;cy(rw,px,(GY+Y+3.8)/2,0,.3,Y+3.8-GY,8,null,4);ct(rw,px,GY+.6,0,.6,.9,1.2,8);sp(gd,px,Y+4.0,0,.35);bx(rw,px/2,Y+3.3,0,2.8,.24,.24,null,4);tor(rw,px*.6,Y+2.7,0,.5,.08,PI*1.5,[0,0,sx>0?0:PI],12);cy(gd,0,Y+2.6,0,.05,1.0,4);
          K.add(new T.CylinderGeometry(1.0,1.0,2.4,6,1,true),silk,[0,Y,0]);for(let i=0;i<6;i++){const a=i/6*TAU,c=Math.sin(a),s=Math.cos(a);bx(rw,c*1.02,Y,s*1.02,.14,2.6,.14,[0,a,0]);beam(gd,[c*1.15,Y+1.45,s*1.15],[c*1.85,Y+1.95,s*1.85],.09,0,6);cy(tas,c*1.9,Y+1.05,s*1.9,.07,1.6,4);sp(gd,c*1.9,Y+1.95,s*1.9,.14)}
          ct(rw,0,Y+1.38,0,1.22,1.22,.25,6);ct(rw,0,Y-1.38,0,1.18,1.18,.25,6);ct(rw,0,Y+1.85,0,.45,1.1,.6,6);sp(gd,0,Y+2.25,0,.22);ct(rw,0,Y-1.75,0,.9,.4,.5,6);cy(tas,0,Y-2.9,0,.18,1.9,6);sp(gd,0,Y-1.95,0,.2);glow(0,Y,0,4.6,.45)}}};
    // ---- 清：紫檀／紅木，繁複雕刻、掐絲琺瑯、螺鈿；宮燈加流蘇 ----
    F.qing=()=>{const ZT="#2E1714",zt=mm(woodT(ZT,"#0E0605",{n:160,a:.3,lw:1.4}),{roughness:.36}),gd=gold(),tas=M(0xC8102E,{roughness:.8}),redl=mm(lacqT("#8E1A14","#C84030"),{roughness:.3}),
      mop=(g,s)=>{const gr=g.createLinearGradient(-s,-s,s,s);gr.addColorStop(0,"#F6FAF6");gr.addColorStop(.5,"#D6E6F2");gr.addColorStop(1,"#F2DCE6");MO.flower(g,s,gr,"#E8D9A8");g.fillStyle=gr;for(const sd of[-1,1]){g.beginPath();g.ellipse(sd*s*1.3,s*.4,s*.45,s*.18,sd*.5,0,TAU);g.fill()}},
      top=mm(topT(g=>grain(g,1024,1024,"#311915","#0E0605",{n:240,a:.28,lw:1.4}),{round:1,ring:[[.985,8,"#C9A050"],[.855,4,"#C9A050"]],m:mop,n:20,mr:.92,s:.036,post:(g,w)=>{g.strokeStyle="rgba(230,235,240,.55)";g.lineWidth=3;g.beginPath();for(let a=0;a<=TAU+.01;a+=.02){const r=w/2*(.89+.012*Math.sin(a*40));const x=w/2+Math.cos(a)*r,y=w/2+Math.sin(a)*r;a?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}}),{roughness:.32}),
      relief=f=>(g,s,i)=>{g.save();g.translate(-s*.06,-s*.06);f(g,s,"rgba(255,200,160,.28)",i);g.restore();f(g,s,"#120807",i)},
      fretB=mm(bandT(fillC("#2A1412"),{lines:"#5A3020",m:relief((g,s,c)=>MO.fret(g,s,c)),n:18,s:.28}),{roughness:.35}),
      carve=mm(bandT(fillC("#2A1412"),{lines:"#C9A050",ly:[.02,.9],m:relief((g,s,c,i)=>{g.scale(i%2?-1:1,1);MO.cloud(g,s,c)}),n:12,s:.3,post:(g,w,h)=>{for(let i=0;i<6;i++){g.save();g.translate((i+.5)*w/6,h*.5);g.fillStyle="#2BA6A0";g.beginPath();g.arc(0,0,h*.2,0,TAU);g.fill();g.strokeStyle="#D9B04C";g.lineWidth=4;g.stroke();MO.flower(g,h*.1,"#C8102E","#F2C14E");g.restore()}}}),{roughness:.35}),
      cloiF=(g,w,h,n)=>{g.fillStyle="#2BA6A0";g.fillRect(0,0,w,h);g.strokeStyle="#D9B04C";g.lineWidth=2.5;for(let i=0;i<n*3;i++){const x=rr(0,w),y=rr(0,h);g.beginPath();for(let a=0;a<TAU*1.3;a+=.25){const r=4+a*5;a?g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):g.moveTo(x,y)}g.stroke()}
        for(let i=0;i<n;i++){g.save();g.translate(rr(30,w-30),rr(30,h-30));const s=rr(16,30);MO.flower(g,s,["#C8102E","#F2C14E","#E86A9A","#F4F4F4","#1F5FA8"][i%5],"#F2C14E");g.strokeStyle="#D9B04C";g.lineWidth=2;g.beginPath();g.arc(0,0,s*.8,0,TAU);g.stroke();g.restore()}},
      cloiB=mm(bandT((g,w,h)=>cloiF(g,w,h,14),{lines:"#D9B04C",ly:[.0,.92],n:1,m:()=>{}}),{roughness:.25}),
      cloiP=mm(cv(512,512,(g,w,h)=>{cloiF(g,w,h,22);g.strokeStyle="#D9B04C";g.lineWidth=10;g.strokeRect(5,5,w-10,h-10)}),{roughness:.25}),
      cloiD=mm(TX(1024,512,(g,w,h)=>{cloiF(g,w,h,40);g.fillStyle="#D9B04C";for(const y of[.14,.84])g.fillRect(0,h*y,w,8)}),{roughness:.25}),
      broc=mm(TX(256,256,(g,w,h)=>{g.fillStyle="#E2B03A";g.fillRect(0,0,w,h);for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.save();g.translate(64+x*128+(y%2)*0,64+y*128);MO.rosette(g,34,"#C07818","#B3261E","#F4D47A");g.restore()}noise(g,w,h,3000,"120,80,10",.1)},2),{roughness:.6}),
      glass=lit(lanT("#F0E2C0",{edge:"#8E1A14",bands:[[.0,.1,"#8E1A14"],[.9,.1,"#8E1A14"],[.1,.025,"#E2B65C"],[.875,.025,"#E2B65C"]],draw:(g,h)=>{MO.rosette(g,h*.16,"#C8102E","#2BA6A0","#F2C14E")}}),.6);
      return{frame:0x2A1412,
        table(){roundTop(8.2,.9,top,fretB,zt);K.add(new T.CylinderGeometry(7.85,7.85,1.6,64,1,true),carve,[0,-1.7,0]);tor(zt,0,-2.5,0,7.85,.13,TAU,null,64);
          la(zt,[[0,GY+1.2],[3.4,GY+1.2],[3.4,GY+1.8],[2.0,GY+2.8],[1.4,GY+5],[2.2,GY+8],[2.3,GY+9.5],[1.3,GY+12],[1.25,GY+14.5],[2.4,GY+16.5],[3.4,GY+17.5],[0,GY+17.5]],32);
          K.add(new T.CylinderGeometry(2.32,2.28,1.5,32,1,true),cloiB,[0,GY+8.85,0]);for(const y of[GY+8.1,GY+9.6])tor(gd,0,y,0,2.3,.08,TAU,null,32);
          for(let k=0;k<4;k++){const a=k*PI/2+PI/4,c=Math.sin(a),s=Math.cos(a);beam(zt,[c*2.6,GY+1.5,s*2.6],[c*4.7,GY+.5,s*4.7],.6,.6,0,4);sp(zt,c*4.9,GY+.45,s*4.9,.65,.45,.65);sp(gd,c*4.9,GY+.9,s*4.9,.18)}},
        bench(){bx(zt,0,GY+.4,BZ,13.8,.8,5.2,null,4);for(const a of[-1,1])for(const b of[-1,1])bx(zt,a*6.4,(GY+.8+YS-3.4)/2,BZ+b*2.1,.95,YS-3.4-GY-.8,.95,null,4);
          bx(carve,0,YS-2.9,BZ+2.3,12.8,1.0,.15);bx(zt,0,YS-2.9,BZ,12.9,1.0,4.4,null,4);bx(cloiB,0,YS-1.95,BZ,12.7,.9,4.3);bx(zt,0,YS-.75,BZ,13.4,1.5,5.0,null,4);
          bx(broc,0,YS+.25,BZ+.1,12.4,.5,4.4);bx(zt,0,YS+3.6,BZ-2.55,8.4,7.2,.5,null,4);bx(cloiP,0,YS+3.4,BZ-2.28,7.2,5.6,.06);
          const sh=new T.Shape();sh.moveTo(-4.4,0);sh.lineTo(-4.4,.5);sh.bezierCurveTo(-3.4,.6,-2.6,.9,-1.8,1.5);sh.bezierCurveTo(-1.2,2.1,-.6,2.2,0,2.4);sh.bezierCurveTo(.6,2.2,1.2,2.1,1.8,1.5);sh.bezierCurveTo(2.6,.9,3.4,.6,4.4,.5);sh.lineTo(4.4,0);
          K.add(new T.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false,curveSegments:10}),zt,[0,YS+7.15,BZ-2.8]);sp(gd,0,YS+9.6,BZ-2.55,.3);
          for(const a of[-1,1]){bx(zt,a*5.4,YS+2.7,BZ-2.55,2.4,5.4,.45,null,4);bx(cloiP,a*5.4,YS+2.6,BZ-2.3,1.7,4.0,.06);bx(zt,a*6.55,YS+1.5,BZ-.2,.45,3.0,4.4,null,4);bx(cloiP,a*6.3,YS+1.5,BZ-.2,.05,2.0,3.4);sp(gd,a*6.55,YS+3.1,BZ+1.9,.22)}},
        stool(){la(cloiD,[[0,GY+.6],[1.75,GY+.6],[2.0,GY+2],[2.4,GY+7],[2.0,GY+12],[1.75,GY+13.4],[0,GY+13.4]],28);ct(zt,0,GY+.3,0,1.85,1.85,.6,28);ct(zt,0,-5.3,0,2.0,1.85,.6,28);for(const y of[GY+.62,GY+13.4])tor(gd,0,y,0,1.8,.08,TAU,null,28)},
        lamp(sx){const px=sx*2.3,Y=-4.0;cy(redl,px,(GY+Y+4.0)/2,0,.34,Y+4.0-GY,10);ct(zt,px,GY+.7,0,.7,1.0,1.4,8);sp(gd,px,Y+4.3,0,.42);beam(gd,[px,Y+3.5,0],[-sx*.2,Y+3.3,0],.2,0,8);tor(gd,px*.55,Y+2.9,0,.55,.1,PI*1.5,[0,0,sx>0?0:PI],12);cy(gd,0,Y+2.8,0,.05,1.0,4);
          K.add(new T.CylinderGeometry(1.18,1.18,2.4,6,1,true),glass,[0,Y,0]);for(let i=0;i<6;i++){const a=i/6*TAU,c=Math.sin(a),s=Math.cos(a);bx(zt,c*1.2,Y,s*1.2,.16,2.6,.16,[0,a,0]);beam(gd,[c*1.35,Y+1.5,s*1.35],[c*2.25,Y+2.1,s*2.25],.11,0,6);sp(gd,c*2.32,Y+2.15,s*2.32,.2);sp(gd,c*2.32,Y+1.85,s*2.32,.14);cy(tas,c*2.32,Y+.55,s*2.32,.08,2.5,4)}
          ct(gd,0,Y+1.4,0,1.45,1.35,.25,6);ct(zt,0,Y+1.95,0,.75,1.3,.85,6);sp(gd,0,Y+2.55,0,.3);ct(gd,0,Y-1.4,0,1.35,1.45,.22,6);ct(zt,0,Y-1.75,0,.95,1.3,.5,6);ct(gd,0,Y-2.2,0,.4,.85,.5,6);sp(gd,0,Y-2.55,0,.25);cy(tas,0,Y-3.6,0,.32,1.9,8);glow(0,Y,0,5,.45)}}};
    const salon=X.salon,f=salon||(F[EK]||F.classic)();
    let F3D=false;   /* 意見回饋 559：已經做了 3D 長椅、石凳（地面抬高的朝代），就不要再疊手繪的長椅、鼓凳圖，兩個擠在同一個位置看起來像破圖 */
    const PP=PROP_IMG[EK],STOOLS=[[-14.5,1.5],[14.5,-1.5]],LAMPS=[-1,1].map(sx=>[sx,sx*8.1,-17.5]),DT=-9.35;   // DT＝手繪長榻的台座頂面高度
    if(salon){if(EK==="classic")paint();return salon}
    if(X.bridge)F.classic().table();else f.table();
    /* 室內（車輪戰棋館）：桌子照這一朝（車輪戰指定明朝＝木方桌），兩張木凳；不放長榻、燈、手繪道具 */
    if(X.indoor){F3D=true;if(!X.sky)for(const[x,z]of STOOLS){K.at(x,0,z);OX=x;OZ=z;f.stool()}}   /* 11/17 iMac K P3-8（開發者選「星空場景不放凳子」）：今日異象、自由擺陣、十三星系（星空環景 X.sky）不放兩張凳子——俯視時像左右兩個白色空圓 */   /* 11/11：橋上用圓石桌（首頁橋上畫的是圓石桌），不用這一朝花園的木桌 */
    /* 開發者 11/11（首頁橋上石桌，Gemini 75 方案 A「溯江望槎」）：X.bridge＝在渡口青石拱橋中央下——只有石桌和兩張青石鼓凳，左右各一道宋式素面矮石欄（尋杖欄板），
       不放這一朝花園的長榻、燈、手繪道具和樹（那些是後園的東西） */
    if(X.indoor||X.giant){}   /* 黑洞巨盤（11/12 hspx 進黑洞要等 6～7 秒）：長榻、凳子、燈、手繪道具反正都藏起來，不建也不載圖 */
    else if(X.bridge){F3D=true;const FY=X.FL!=null?X.FL:GY;
      for(const[x,z]of STOOLS){K.at(x,0,z);OX=x;OZ=z;ct(X.stone,0,GY+6.7,0,1.9,2.25,13.4,28);for(const y of[FY+1.2,GY+12.2])tor(X.stone2,0,y,0,2.2,.16,TAU,null,32)}
      K.at();OX=OZ=0;for(const sx of[-1,1]){const x=sx*21;bx(X.stone2,x,FY+4.6,-3,.7,.7,34,null,4);bx(X.stone,x,FY+2.3,-3,.45,3.6,34,null,4);
        for(let z=-19;z<=13;z+=8)bx(X.stone2,x,FY+2.6,z,1.3,5.2,1.3,null,4)}}
    else if(PP&&X.FL==null){if(f.dais)f.dais(DT,15,5.4);else bx(X.stone2,0,(GY+DT)/2,BZ,15,DT-GY,5.4,null,4)}   /* 地面抬高後長榻直接放在地上，不用台座 */
    else{F3D=true;f.bench();if(!X.sky)for(const[x,z]of STOOLS){K.at(x,0,z);OX=x;OZ=z;f.stool()}for(const[sx,x,z]of LAMPS){OX=x;OZ=z;K.at(OX,0,OZ);f.lamp(sx)}}
    K.at();K.build(root);OX=OZ=0;
    if(PP&&!X.bridge&&!X.indoor&&!X.giant)paint();
    // ---- 手繪道具立牌：一張去背圖貼在平面上，轉向座位（鏡頭只在座位上轉頭，不會走動，所以永遠看到正面）；
    // tilt＝往後仰多少（0＝直立、1＝整張正對鏡頭），下緣貼地／貼桌；不投影（平的，影子會穿幫），腳下改放一團柔和的接觸陰影
    function paint(){const base="data/park3d/"+EK+"/",CAMP=new T.Vector3(0,16,9.2),GY=X.FL!=null?X.FL:X.GY,BS=X.FL!=null?Math.max(.4,(SY-X.FL)/(SY-DT)):1;   /* BS＝地面抬高後凳子、長榻跟著縮小的比例（坐的高度不變） */   /* 道具都站在（抬高後的）地面上 */
      const use=(n,fn)=>{if(salon&&n!=="ghost")return;const src=base+n+".webp",go=()=>{const im=imgCache[src];if(im&&im.naturalWidth)fn(im)};if(loadImg(src,go))go()};
      const TXC=new Map(),texOf=(im,own)=>{if(!own&&TXC.has(im))return TXC.get(im);const t=srgb(new T.Texture(im));t.anisotropy=ANI;t.needsUpdate=true;if(!own)TXC.set(im,t);return t};
      const card=(im,o)=>{const h=o.h||o.w*im.naturalHeight/im.naturalWidth,w=o.w||o.h*im.naturalWidth/im.naturalHeight,ax=o.ax==null?.5:o.ax,ay=o.ay||0;
        const geo=new T.PlaneGeometry(w,h);geo.translate(w*(.5-ax),h*(.5-ay),0);
        const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:texOf(im),transparent:true,alphaTest:.05,toneMapped:false,side:T.DoubleSide}));
        const dx=CAMP.x-o.x,dz=CAMP.z-o.z,el=Math.atan2(CAMP.y-o.y,Math.hypot(dx,dz)),ry=Math.atan2(dx,dz);
        m.rotation.order="YXZ";m.rotation.set(-(o.tilt||0)*el,ry,0);if(o.mirror)m.scale.x=-1;m.position.set(o.x,o.y,o.z);if(o.ro!=null)m.renderOrder=o.ro;root.add(m);if(X.bills)X.bills.push({m,y:o.y,tilt:o.tilt||0});
        if(o.info&&X.infos){m.userData.info=o.info;m.userData.img=im;X.infos.push(m)}return{m,w,h,ry}};
      let blobT=null;const blob=(x,y,z,rx,rz,op,ry)=>{blobT=blobT||cv(64,64,g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(.45,"rgba(0,0,0,.55)");gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(0,0,64,64)});
        const m=new T.Mesh(new T.PlaneGeometry(rx*2,rz*2),new T.MeshBasicMaterial({map:blobT,transparent:true,opacity:op||.35,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
        m.rotation.set(-PI/2,0,ry||0);m.position.set(x,y,z);root.add(m)};
      // 桌面：手繪的圓桌面鋪在桌頂（棋盤底下），受光、收得到棋盤與棋子的影子
      use("tabletop",im=>{const t=texOf(im,1),[cx,cy,r]=PP.top||[im.naturalWidth/2,im.naturalHeight/2,im.naturalWidth/2],iw=im.naturalWidth,ih=im.naturalHeight;
        t.repeat.set(2*r/iw,2*r/ih);t.offset.set((cx-r)/iw,1-(cy+r)/ih);
        const SQ={qin:7.9,sui:7.8,wudai:7.7,song:7.7,ming:7.9}[EK],TRd=SQ?SQ-.55:8.2;   /* 意見回饋 421：方桌（秦、隋、五代、宋、明）上那片 8.2 的圓桌面比桌子還大、凸出桌邊，看起來像桌上又墊了一座大圓石台；方桌改成嵌在桌面裡的圓 */
        const m=new T.Mesh(new T.CircleGeometry(TRd,96),new T.MeshStandardMaterial({map:t,color:neutOf(X.sc),roughness:.5,toneMapped:false}));m.rotation.x=-PI/2;m.position.y=.006;m.receiveShadow=true;root.add(m);if(X.infos){m.userData.info="table";X.infos.push(m)}});
      // 長榻：放在台座上、Pikafish 後面
      // 橫的長榻／長椅：寬 14；直的單人椅（明、清的圈椅、太師椅）：高 12
      if(!F3D)use("bench",im=>{card(im,Object.assign(im.naturalHeight>im.naturalWidth*.9?{x:0,y:X.FL!=null?X.FL:DT,z:BZ-.4,h:12*BS,tilt:.12}:{x:0,y:X.FL!=null?X.FL:DT,z:BZ-.4,w:14*BS,tilt:.12},{info:"bench"}))});
      // 兩側的三彩鼓凳：站在地上
      if(!F3D)use("stool",im=>{for(const[x,z]of STOOLS){const c=card(im,{x,y:GY,z,h:X.FL!=null?6.2*BS:9.5,tilt:.12,info:"stool"});blob(x,GY+.03,z,c.w*.5,c.w*.3,.4,c.ry)}});
      // 宮燈：掛在立柱的彎鉤上；立柱用 3D 圓柱接到地面（右邊那盞左右翻過來，立柱都在外側）；燭光一團加色柔光，會跳動
      if(EK!=="tang"&&PP.lamp)use("lantern",im=>{const L=PP.lamp,postM=new T.MeshBasicMaterial({color:0x2E2721,toneMapped:false});
        for(const[sx,x,z]of LAMPS){
          if(!L.hang){const c=card(im,{x,y:GY,z,h:L.h,tilt:.3,info:"lantern"});blob(x,GY+.03,z,c.w*.4,c.w*.3,.35,c.ry);
            const nx=Math.sin(c.ry),nz=Math.cos(c.ry);glow(x+nx*.4,GY+L.h*L.glow,z+nz*.4,3.6,.45);continue}
          // 吊掛：燈籠上緣吊在橫桿下，立柱在外側（左邊那盞柱子在左、右邊那盞在右）
          const top=GY+L.h+7.5,c=card(im,{x,y:top,z,h:L.h,ay:1,info:"lantern"}),ux=Math.cos(c.ry),uz=-Math.sin(c.ry),nx=Math.sin(c.ry),nz=Math.cos(c.ry),off=sx*(c.w*.5+1.2);
          const px=x+ux*off-nx*.15,pz=z+uz*off-nz*.15,r=.2,H=top+1.2-GY;
          const post=new T.Mesh(new T.CylinderGeometry(r,r*1.2,H,10),postM);post.position.set(px,GY+H/2,pz);root.add(post);
          const arm=new T.Mesh(new T.CylinderGeometry(.12,.12,Math.abs(off)+.3,8),postM);arm.rotation.order="YXZ";arm.rotation.set(0,c.ry,PI/2);arm.position.set(x+ux*off/2-nx*.15,top+.9,z+uz*off/2-nz*.15);root.add(arm);
          const cord=new T.Mesh(new T.CylinderGeometry(.04,.04,.9,6),postM);cord.position.set(x-nx*.05,top+.45,z-nz*.05);root.add(cord);
          const ft=new T.Mesh(new T.CylinderGeometry(r*2.4,r*3.2,.8,12),postM);ft.position.set(px,GY+.4,pz);root.add(ft);blob(px,GY+.03,pz,1.4,1.4,.35);
          glow(x+nx*.4,top-L.h*(1-L.glow),z+nz*.4,3.6,.45)}});
      if(EK==="tang")use("lantern",im=>{const h=11,w=h*im.naturalWidth/im.naturalHeight,LY=-3.2,PX=.259,CX=.53,CY=.39,postM=new T.MeshBasicMaterial({color:0x2E2721,toneMapped:false}),gm=gold();
        for(const[sx,x,z]of LAMPS){const c=card(im,{x,y:LY,z,h,ax:CX,ay:CY,mirror:sx>0,info:"lantern"}),ux=Math.cos(c.ry),uz=-Math.sin(c.ry),nx=Math.sin(c.ry),nz=Math.cos(c.ry),off=(PX-CX)*w*(sx>0?-1:1);
          const px=x+ux*off-nx*.12,pz=z+uz*off-nz*.12,top=LY+(1-CY)*h,r=w*15/349/2;
          // 立柱分兩段：圖上彎鉤那段往上延伸、燈籠下緣以下接到地面；燈籠擋住的那段不做（不然從上往下看，柱子像是穿過燈籠）
          const seg=(y0,y1,r0,r1)=>{const p=new T.Mesh(new T.CylinderGeometry(r0,r1,y1-y0,10),postM);p.position.set(px,(y0+y1)/2,pz);root.add(p)},yb=top-h*470/640;
          seg(top-.4,top+.9,r,r);seg(GY,yb,r,r*1.15);
          const cap=new T.Mesh(new T.SphereGeometry(r*1.9,12,8),gm);cap.position.set(px,top+1.05,pz);root.add(cap);
          const ft=new T.Mesh(new T.CylinderGeometry(r*2.4,r*3.2,.8,12),postM);ft.position.set(px,GY+.4,pz);root.add(ft);blob(px,GY+.03,pz,1.4,1.4,.35);
          glow(x+nx*.4,LY,z+nz*.4,4.6,.5)}});
      // 樹：牡丹樹、松樹輪流，站在平台邊上，轉頭時當畫面的框
      /* 開發者 11/13（iPhone）「天空斜飄巨大毛筆」：經典世界的 tree2 是「大筆架斜倚三支比人高的毛筆」，轉到它前面時立牌變半透明，看起來就是幾支毛筆斜飄在天上；
         經典世界那個位置改種一棵左右翻面的古松（tree1），不再放筆架。其他朝代的 tree2 照舊 */
      const CLT=EK==="classic";
      [[-14.8,-13.2,CLT?"tree1":"tree2",CLT?15.5:17,CLT],[17.8,-8.2,"tree1",14.5],[-18.2,3.4,"tree1",12.5]].forEach(([x,z,n,h,mi])=>use(n,im=>{const c=card(im,{x,y:GY,z,h,tilt:.12,info:n,mirror:!!mi});blob(x,GY+.03,z,c.w*.32,c.w*.2,.35,c.ry);if(X.fades)X.fades.push(c.m)}));
      /* 11/10 經典世界（Gemini 70／71，開發者選「補齊 Gemini 的元素」）：空中兩卷懸浮畫卷（緩緩上下漂），石台外兩位淡墨幻影棋客（半透明、像呼吸一樣忽濃忽淡） */
      if(EK==="classic"){const lastB=c=>{const b=X.bills&&X.bills[X.bills.length-1];return b&&b.m===c.m?b:null};
        /* hspx 開發者 11/13「漂浮的譜，修正」：亭子裡兩卷懸浮畫卷看起來像紙卡在半空（截圖在燈籠旁、樑下），拿掉；淡墨幻影棋客、地上刻的棋盤照舊 */
        if(0)use("scroll",im=>[[-11.5,10.5,-16,3.6,0],[12.5,12.5,-14.5,3,1]].forEach(([x,y,z,h,mi],i)=>{const c=card(im,{x,y:GY+y,z,h,mirror:!!mi}),b=lastB(c);if(b)b.bob=[2.1,i*2.1,.4]}));   /* Gemini 72：畫卷 3 秒一週期上下漂、幻影 4 秒一週期呼吸 */
        use("ghost",im=>[[-23,-19,11,0],[24,-16,10.5,1]].forEach(([x,z,h,mi],i)=>{const c=card(im,{x,y:GY,z,h,mirror:!!mi,tilt:.08});c.m.material.opacity=.3;c.m.material.depthWrite=false;const b=lastB(c);if(b)b.br=[1.57,i*1.7,.3,.08]}));
        /* Gemini 72（開發者選「兩個都要」）：石台地上用淡金細虛線刻一張大楚河漢界棋盤（9 直 10 橫、河界、九宮斜線，程式畫保證正確），
           右側刻北斗七星連線，天樞到玉衡五顆（五站）微微發光；只畫在石台圓面裡 */
        {const PS=40,PX=1024,k=PX/PS,cx=x=>(x+PS/2)*k,cz=z=>(z+PS/2)*k,BWg=20,BHg=22.5,c0=-BWg/2,r0=-BHg/2,cs=BWg/8;
          const DIP=[[12.5,2],[16.3,2],[16.9,-1.8],[13.1,-2.2],[11.2,-5.2],[10.4,-7.9],[11.6,-10.7]];   /* 天樞、天璇、天璣、天權、玉衡、開陽、搖光 */
          const tx=cv(PX,PX,(g,w,h)=>{g.clearRect(0,0,w,h);g.save();g.beginPath();g.arc(w/2,h/2,(21-.6)*k,0,TAU);g.clip();
            g.strokeStyle="rgba(214,182,104,.5)";g.lineWidth=3;g.setLineDash([14,9]);const L=(x1,z1,x2,z2)=>{g.beginPath();g.moveTo(cx(x1),cz(z1));g.lineTo(cx(x2),cz(z2));g.stroke()};
            for(let r=0;r<10;r++)L(c0,r0+r*cs,c0+BWg,r0+r*cs);
            for(let c=0;c<9;c++){if(c===0||c===8)L(c0+c*cs,r0,c0+c*cs,r0+9*cs);else{L(c0+c*cs,r0,c0+c*cs,r0+4*cs);L(c0+c*cs,r0+5*cs,c0+c*cs,r0+9*cs)}}
            for(const r of[0,7]){L(c0+3*cs,r0+r*cs,c0+5*cs,r0+(r+2)*cs);L(c0+5*cs,r0+r*cs,c0+3*cs,r0+(r+2)*cs)}
            g.setLineDash([6,8]);g.strokeStyle="rgba(232,206,136,.6)";g.lineWidth=2.5;g.beginPath();[0,1,2,3,0].forEach((i,j)=>g[j?"lineTo":"moveTo"](cx(DIP[i][0]),cz(DIP[i][1])));g.stroke();
            g.beginPath();[3,4,5,6].forEach((i,j)=>g[j?"lineTo":"moveTo"](cx(DIP[i][0]),cz(DIP[i][1])));g.stroke();g.setLineDash([]);
            DIP.forEach(([x,z],i)=>{g.fillStyle=i<5?"rgba(255,244,214,.95)":"rgba(226,200,140,.7)";g.beginPath();g.arc(cx(x),cz(z),i<5?7:5,0,TAU);g.fill()});g.restore()});
          const gm=new T.Mesh(new T.PlaneGeometry(PS,PS),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));
          gm.rotation.x=-PI/2;gm.position.set(0,GY+.03,0);gm.renderOrder=1;root.add(gm);
          DIP.slice(0,5).forEach(([x,z])=>glow(x,GY+.25,z,1.8,.4))}
        /* hspx 11/10「讓經典世界的雲有流動的視覺效果」：石台外圍一圈大片淡雲，慢慢繞著石台飄（遠近、高低、快慢各不同）
           11/13 起下面這個 canvas 雲只當備用：Gemini 水墨雲（cloud1／cloud2）載到就換掉，見這一段最後 */
        {const ct=cv(256,128,(g,w,h)=>{g.clearRect(0,0,w,h);const P=[[64,82,34],[104,66,40],[150,62,44],[192,80,32],[128,90,36]];   /* 水墨雲朵：幾團圓疊成一朵，淡灰墨邊、底部一點陰影 */
            const blob=()=>{g.beginPath();for(const[x,y,r]of P){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}};g.save();g.beginPath();g.rect(0,0,w,h-14);g.clip();
            blob();g.lineWidth=5;g.strokeStyle="rgba(110,120,140,.42)";g.stroke();   /* 先描粗線、再填白：裡面的線被蓋掉，只留外輪廓 */
            blob();const gr=g.createLinearGradient(0,20,0,h-14);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.7,"rgba(246,248,251,1)");gr.addColorStop(1,"rgba(206,213,226,1)");g.fillStyle=gr;g.fill();
            g.fillStyle="rgba(110,120,140,.35)";g.fillRect(14,h-16,w-28,2);g.restore()});
          const CLS=[];
          for(let i=0;i<12;i++){const op=.55+Math.random()*.25,s=new T.Sprite(new T.SpriteMaterial({map:ct,transparent:true,opacity:op,depthWrite:false,toneMapped:false,fog:false}));s.renderOrder=4;
            /* 意見回饋 878（開發者 11/12「雲跑到地面了」）：原本半徑 21～29、離地 0.5～3.5，剛好坐在石台邊的山坡上；改飄在石台外的山谷，雲底一定高過下面的山坡，看起來是山谷裡的雲海 */
            const r=(X.TR||21)+20+Math.random()*40,sz=10+Math.random()*10,lo=hillY(r,X.TR||21,GY)+sz*.35+1.2,hi=Math.max(lo+1,GY+2.5),y=lo+Math.random()*(hi-lo);s.scale.set(sz*1.4,sz*.7,1);root.add(s);CLS.push([s,sz]);if(X.bills)X.bills.push({m:s,y,tilt:0,orb:[r,i/12*TAU+Math.random()*.4,(.006+Math.random()*.008)*(i%3?1:-1),y,op]})}
          /* 開發者 11/13「雲太假」：圓形疊出來的卡通白雲換成 Gemini 畫的兩張水墨淡雲（data/park3d/classic/cloud1＝長條流雲、cloud2＝雲堆），12 朵輪流用；
             飄動、遠近、高低、快慢照舊（還是上面那 12 個 Sprite，只換貼圖和長寬比）；圖沒載到就維持上面的 canvas 雲。網址帶版本，換圖時改 CLOUD_V */
          const CLOUD_V="1113";
          [1,2].forEach(n=>{const src=base+"cloud"+n+".webp?v="+CLOUD_V,go=()=>{const im=imgCache[src];if(!im||!im.naturalWidth)return;const t=texOf(im);
            CLS.forEach(([s,sz],i)=>{if(i%2!==n-1)return;s.material.map=t;s.material.needsUpdate=true;const w=sz*1.5;s.scale.set(w,w*im.naturalHeight/im.naturalWidth,1)})};if(loadImg(src,go))go()})}
        /* 桌角一個青瓷小香爐（茶杯的對角），爐頂飄淡淡的白煙（程式畫、會往上飄散） */
        /* 11/15 開發者截圖（平視時香爐壓在棋盤右上角上）：原本放在 (5.9,-4.4)，立牌左半邊插進棋盤的木框（棋盤半寬 5.45），低角度看就像擺在棋盤角上；往外挪到木框外的桌面（左緣 5.56），還在桌緣（半徑 8.2）裡面；俯視時右上角仍露出一小半 */
        /* 11/25 開發者 iPad 截圖：「問題是看起來沒有平放在桌子上！」「會飄起來」「所有角度看起來都要是穩穩地放在桌子」。2D 立牌（往後仰 .3）在 iPad 寬畫面、低角度、側面看，底部對不上桌面像浮著，左半邊又疊到棋盤右上角。
           改法跟茶杯（意見回饋 456、479）一樣換成立體的：程式畫青瓷三足小香爐，三隻腳踩在桌面（y=0），底下一圈接觸陰影，從哪個角度看都平放在桌上。
           位置再往桌緣挪到 (6.8,-3)：爐身外緣離棋盤木框外緣 5.56 約 0.7，離桌心約 7.9，還在桌緣 8.2 裡面。白煙照舊，改從香頭往上飄 */
        {const x=6.8,z=-3,R=.46,LG=.1,S=1.3,g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(S);g.name="censer3d";root.add(g);   /* S：整組放大（爐身直徑約 1.2、連香約 1.2 高，跟茶杯差不多大） */
          const cel=X.salon?X.salon.glaze:new T.MeshStandardMaterial({color:0x8FB8A2,roughness:.35,metalness:0,side:T.DoubleSide}),ash=new T.MeshStandardMaterial({color:0x6E6A63,roughness:.95}),stk=new T.MeshStandardMaterial({color:0x8A3B2A,roughness:.8});
          const prof=[[0,0],[R*.62,0],[R*.86,.07],[R,.2],[R*.96,.32],[R*.82,.4],[R*.84,.44],[R*.9,.46]].map(([a,b])=>new T.Vector2(a,b+LG));
          g.add(new T.Mesh(new T.LatheGeometry(prof,40),cel));
          const lip=new T.Mesh(new T.TorusGeometry(R*.9,.025,8,40),cel);lip.rotation.x=-PI/2;lip.position.y=LG+.46;g.add(lip);
          const am=new T.Mesh(new T.CircleGeometry(R*.8,32),ash);am.rotation.x=-PI/2;am.position.y=LG+.4;g.add(am);
          for(let k=0;k<3;k++){const a=k/3*TAU+PI/6,l=new T.Mesh(new T.CylinderGeometry(.045,.06,LG+.04,10),cel);l.position.set(Math.cos(a)*R*.6,(LG+.04)/2,Math.sin(a)*R*.6);g.add(l)}
          for(const s of[-1,1]){const e=new T.Mesh(new T.TorusGeometry(.08,.022,6,16),cel);e.position.set(s*R*.98,LG+.38,0);e.rotation.y=PI/2;g.add(e)}
          const sk=new T.Mesh(new T.CylinderGeometry(.012,.012,.36,6),stk);sk.position.y=LG+.58;g.add(sk);
          const tip=new T.Mesh(new T.SphereGeometry(.022,8,6),new T.MeshBasicMaterial({color:0xFF7A3A,toneMapped:false}));tip.position.y=LG+.76;g.add(tip);
          g.traverse(o=>{if(X.salon)o.userData.pkSalon=true;if(o.isMesh&&o!==tip){o.castShadow=true;o.receiveShadow=true}});
          blob(x,.02,z,R*1.25*S,R*1.25*S,.32,0);
          const top=(LG+.78)*S,st=radial("rgba(255,255,255,.85)","rgba(255,255,255,.35)");for(let i=0;i<4;i++){const s=new T.Sprite(new T.SpriteMaterial({map:st,transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false}));root.add(s);if(X.bills)X.bills.push({m:s,y:0,tilt:0,smk:[x,top,z,i/4]})}}}
      // 茶杯：從斜上方看的手繪茶碗，立牌整張正對鏡頭、下緣貼著杯托前緣（Pikafish 一杯、我一杯，位置跟原本一樣）
      /* 意見回饋 423：茶杯看起來沒有平放——原本立牌的下緣往「舊的鏡頭位置 (0,16,9.2)」挪，鏡頭拉高、繞桌轉之後杯子就歪、浮、滑到杯影外面。
         改成：找出圖上杯托最寬的那一列（＝杯托圓心，杯子真正落在桌上的點）當轉軸，每一格都讓這個點落在鏡頭看向杯位的那條視線上、
         整張正對鏡頭；轉軸沿視線往鏡頭挪到剛好整張都在桌面上方（不插進桌面），畫面上杯托圓心永遠蓋在桌上的杯位、杯影正中間 */
      const cupAY=im=>{try{const c=document.createElement("canvas"),W0=64,H0=Math.max(8,Math.round(64*im.naturalHeight/im.naturalWidth));c.width=W0;c.height=H0;const g=c.getContext("2d");g.drawImage(im,0,0,W0,H0);
          const d=g.getImageData(0,0,W0,H0).data,ns=[];for(let y=Math.floor(H0*.55);y<H0;y++){let n=0;for(let x=0;x<W0;x++)if(d[(y*W0+x)*4+3]>128)n++;ns.push([y,n])}
          const mx=Math.max(...ns.map(r=>r[1])),band=ns.filter(r=>r[1]>=mx*.97).map(r=>r[0]),row=(Math.min(...band)+Math.max(...band))/2;
          return clamp((H0-row-.5)/H0,.06,.45)}catch(e){return .3}};
      /* 有幾張茶杯圖去背時把杯身、杯托中間挖破了（宋、南北朝…），看得到後面的桌子：跟外面不連通的透明洞補起來（用旁邊的顏色往內填） */
      const fixCup=im=>{try{const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.drawImage(im,0,0);
          const id=g.getImageData(0,0,w,h),d=id.data,N=w*h,out=new Uint8Array(N),q=new Int32Array(N);let qh=0,qt=0;const tr=i=>d[i*4+3]<128;
          for(let x=0;x<w;x++)for(const y of[0,h-1]){const i=y*w+x;if(tr(i)&&!out[i]){out[i]=1;q[qt++]=i}}
          for(let y=0;y<h;y++)for(const x of[0,w-1]){const i=y*w+x;if(tr(i)&&!out[i]){out[i]=1;q[qt++]=i}}
          while(qh<qt){const i=q[qh++],x=i%w;for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&!out[j]&&tr(j)){out[j]=1;q[qt++]=j}}
          let hole=[];for(let i=0;i<N;i++)if(tr(i)&&!out[i])hole.push(i);if(!hole.length)return im;
          for(let pass=0;pass<400&&hole.length;pass++){const next=[],done=[];for(const i of hole){const x=i%w;let r=0,gg=0,b=0,n=0;
              for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&d[j*4+3]>=128){r+=d[j*4];gg+=d[j*4+1];b+=d[j*4+2];n++}
              if(n)done.push([i,r/n,gg/n,b/n]);else next.push(i)}
            for(const[i,r,gg,b]of done){d[i*4]=r;d[i*4+1]=gg;d[i*4+2]=b;d[i*4+3]=255}if(!done.length)break;hole=next}
          g.putImageData(id,0,0);c.naturalWidth=w;c.naturalHeight=h;return c}catch(e){return im}};
      /* 意見回饋 456、479（開發者：杯子還是沒有正確放在桌上）：手繪的平面茶杯從側面、低角度看會浮起來；改成每個朝代都用立體的 3D 茶杯（create 裡的 teaCup），從哪個角度看都平放在桌上 */
      if(false)use("cup",im0=>{const im=fixCup(im0),ay=cupAY(im);for(const[x,z]of[[0,-6.85],[.4,7.0]]){const w=1.8,h=w*im.naturalHeight/im.naturalWidth;
        blob(x,.02,z,w*.47,w*.44,.3,0);const c=card(im,{x,y:.015,z,w,ax:.5,ay,tilt:1,info:"cup"});c.m.renderOrder=1;
        const b=X.bills&&X.bills[X.bills.length-1];if(b&&b.m===c.m)Object.assign(b,{cup:[x,z],hb:ay*h})}});}
    return{frame:f.frame||0x5C3418,tick(s){for(const F of flames){const n=Math.sin(s*11+F.ph)*.5+Math.sin(s*17.3+F.ph*2)*.3+Math.sin(s*5.1+F.ph)*.2;
      if(F.k===2){F.o.scale.y=F.s*(1+.18*n);F.o.position.y=F.y0*(1+.09*n);F.o.rotation.y=s*.7+F.ph}else F.o.scale.setScalar(F.s*(1+(F.k?.07:.03)*n))}}}}

  function create(host,opt){opt=opt||{};CVQ=opt.giant?[]:null;let cvLeft=0,decPend=0;   /* 11/18 第 35 輪：巨盤的程式貼圖延後分段畫（見 cv） */
    const el=document.createElement("div");el.className="park3d";el.style.cssText="position:relative;width:100%;border-radius:14px;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;background:#A9CBE8";
    host.append(el);
    /* 11/11 省電模式：建園子當下就判斷一次（電池要等非同步結果，之後每秒重判）；省電時抗鋸齒不開、畫素比最多 1、太陽不投影 */
    pwBat();const PW0=pwDecide(pwMode(),pwSig()),PW={on:PW0.on,s0:performance.now()/1000,dirty:0,lastR:0,lastAct:0,fw:{t0:0,n:0,lp:0},low:0,q:[],sec:0,shownAt:0};
    const pwPoke=ms=>{PW.dirty=Math.max(PW.dirty,performance.now()+ms)},pwT=()=>PW.on?PW.s0*1000:performance.now();   /* pwT：省電時飄雲、香爐煙、懸浮畫卷、幻影呼吸的時間停住 */
    let rd;try{rd=new T.WebGLRenderer({antialias:!PW0.on,powerPreference:PW0.on?"low-power":"high-performance"})}catch(e){el.remove();return null}
    PF.aa=!PW0.on;PF.power=PW0.on;PF.why=PW0.why;PF.mode=pwMode();
    rd.setPixelRatio(Math.min(PW0.on?1:2,window.devicePixelRatio||1));rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;
    // 正確的色彩管理：顏色碼當螢幕色（跟 car3d 一樣）、輸出 sRGB；之前整個場景在 gamma 空間打光＋ACES，顏色被洗白
    if(T.ColorManagement)T.ColorManagement.legacyMode=false;if(T.sRGBEncoding!=null)rd.outputEncoding=T.sRGBEncoding;if(T.SRGBColorSpace)rd.outputColorSpace=T.SRGBColorSpace;
    rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=.98;try{ANI=rd.capabilities.getMaxAnisotropy()||8}catch(e){}
    rd.domElement.style.cssText="display:block;width:100%;height:100%";el.append(rd.domElement);
    /* 11/25 W121-6（真人視角截圖 375×812）：操作提示原本貼底 8px、不換行，被左下「▦ 平面棋盤」（.pk2d，底 10px、約 44 高）、右下 ＋／－（.pzoom，底 8px、兩顆 34＋間隔 12＝80 高）和「〇〇到〇〇有多遠？」小紙條（.mh-note，底 14px）壓住只看到一半。
       改成整行抬到這些按鈕和小紙條上面（底 96px），寬度照字長（max-content）但不超過園子寬減 24px，太長就置中換行（英文那句也看得完整）；字級、顏色、淡出時間都不變 */
    const hint=document.createElement("div");hint.style.cssText="position:absolute;left:50%;bottom:96px;transform:translateX(-50%);font:600 11px sans-serif;color:#fff;background:rgba(30,20,10,.45);padding:3px 10px;border-radius:12px;width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;text-align:center;pointer-events:none;transition:opacity .6s";
    // 意見回饋 251：載入時不是一行字，而是小帥原地走路去公園（樹和遠山往後退，看起來像在走），全部載好就淡出
    const veil=document.createElement("div");veil.style.cssText="position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font:600 14px sans-serif;color:#6b5a44;pointer-events:none;transition:opacity .35s;overflow:hidden;background:linear-gradient(#EAF1F6,#F4ECDC 70%)";
    {let ch="帥";try{const L=window.XQ_BOTLOOK&&window.XQ_BOTLOOK();if(L&&L.p)ch=L.p}catch(e){}
     const tree=x=>`<g transform="translate(${x},0)"><rect x="-3" y="92" width="6" height="22" fill="#7a5a3a"/><circle cx="0" cy="84" r="14" fill="#6f8f5f"/><circle cx="-9" cy="92" r="9" fill="#7fa06a"/><circle cx="9" cy="91" r="10" fill="#5f7f50"/></g>`;
     veil.innerHTML=`<style>
      @keyframes xwScroll{from{transform:translateX(0)}to{transform:translateX(-160px)}}@keyframes xwFar{from{transform:translateX(0)}to{transform:translateX(-80px)}}
      @keyframes xwBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
      @keyframes xwLegA{0%,100%{transform:rotate(22deg)}50%{transform:rotate(-22deg)}}@keyframes xwLegB{0%,100%{transform:rotate(-22deg)}50%{transform:rotate(22deg)}}
      @keyframes xwArmA{0%,100%{transform:rotate(-28deg)}50%{transform:rotate(28deg)}}@keyframes xwArmB{0%,100%{transform:rotate(28deg)}50%{transform:rotate(-28deg)}}
      @keyframes xwDots{0%{content:""}33%{content:"．"}66%{content:"．．"}100%{content:"．．．"}}
      .xw-far{animation:xwFar 6s linear infinite}.xw-near{animation:xwScroll 2.4s linear infinite}.xw-bob{animation:xwBob .5s ease-in-out infinite}
      .xw-la{transform-origin:72px 118px;animation:xwLegA .5s ease-in-out infinite}.xw-lb{transform-origin:88px 118px;animation:xwLegB .5s ease-in-out infinite}
      .xw-aa{transform-origin:58px 98px;animation:xwArmA .5s ease-in-out infinite}.xw-ab{transform-origin:102px 98px;animation:xwArmB .5s ease-in-out infinite}
      .xw-t::after{content:"";animation:xwDots 1.2s steps(1) infinite}</style>
      <svg viewBox="0 0 160 150" width="200" height="188" style="overflow:hidden">
        <g class="xw-far" opacity=".55">${[0,80,160].map(x=>`<path d="M${x-10} 110 L${x+20} 70 L${x+45} 95 L${x+60} 78 L${x+90} 110Z" fill="#B9C6CF"/>`).join("")}</g>
        <g class="xw-near">${[10,90,170,250].map(tree).join("")}</g>
        <rect x="0" y="134" width="160" height="16" fill="#D9C7A3"/><g class="xw-near">${[0,40,80,120,160,200,240,280].map(x=>`<rect x="${x}" y="140" width="18" height="3" rx="1.5" fill="#C4AF86"/>`).join("")}</g>
        <ellipse cx="80" cy="136" rx="20" ry="4" fill="rgba(0,0,0,.15)"/>
        <g class="xw-la"><rect x="69" y="112" width="6" height="16" rx="3" fill="#F6EEE0"/><ellipse cx="72" cy="130" rx="8" ry="4.5" fill="#D02A1F"/></g>
        <g class="xw-lb"><rect x="85" y="112" width="6" height="16" rx="3" fill="#F6EEE0"/><ellipse cx="88" cy="130" rx="8" ry="4.5" fill="#D02A1F"/></g>
        <g class="xw-bob">
          <g class="xw-aa"><ellipse cx="54" cy="104" rx="6" ry="9" fill="#FFFDF8" stroke="#5a3a20" stroke-width="1"/></g>
          <g class="xw-ab"><ellipse cx="106" cy="104" rx="6" ry="9" fill="#FFFDF8" stroke="#5a3a20" stroke-width="1"/></g>
          <circle cx="80" cy="98" r="24" fill="#C98A4E" stroke="#E3B341" stroke-width="3"/><circle cx="80" cy="98" r="17" fill="#FFF6E2" stroke="#D02A1F" stroke-width="1.6"/>
          <text x="80" y="105" text-anchor="middle" font-size="19" font-weight="900" fill="#C8102E" font-family="'Noto Serif TC','PMingLiU',serif">${ch}</text>
          <rect x="57" y="110" width="46" height="4" rx="1" fill="#3a2a20"/>
          <circle cx="80" cy="56" r="21" fill="#FFFDF8" stroke="#5a3a20" stroke-width="1"/>
          <circle cx="73" cy="56" r="2.6" fill="#2a1a10"/><circle cx="87" cy="56" r="2.6" fill="#2a1a10"/><circle cx="80" cy="62" r="2.4" fill="#D02A1F"/>
          <circle cx="68" cy="63" r="3.6" fill="#F7B6B6" opacity=".8"/><circle cx="92" cy="63" r="3.6" fill="#F7B6B6" opacity=".8"/>
          <path d="M76 68 Q80 71 84 68" stroke="#2a1a10" stroke-width="1.4" fill="none" stroke-linecap="round"/>
          <rect x="66" y="31" width="28" height="9" rx="2" fill="#D02A1F"/><circle cx="80" cy="29" r="3.4" fill="#E3B341"/><circle cx="72" cy="36" r="2.4" fill="#222"/>
        </g></svg><div class="xw-t">${(()=>{try{return JSON.parse(localStorage.getItem("m_pSex"))==="f"}catch(e){return false}})()?"小帥妹":"小帥"}走去園子</div>`;
     /* 意見回饋 392：「小帥走去公園」換成 Gemini 手繪的走路圖（data/xs/walk_1～8 輪流換），身上貼玩家選的棋子字；圖還沒到之前先用原本畫的 */
     /* 意見回饋 492：選女生的話，走去園子的是小帥妹（data/xs/girl/） */const XD=(()=>{try{return JSON.parse(localStorage.getItem("m_pSex"))==="f"}catch(e){return false}})()?"data/xs/girl/":"data/xs/";fetch(XD+"xs.json").then(r=>r.ok?r.json():null).then(m=>{if(!m||!veil.isConnected)return;const fr=[1,2,3,4,5,6,7,8].map(i=>{const im=new Image();im.src=XD+"walk_"+i+".webp";return im});
       return Promise.all(fr.map(im=>im.decode())).then(()=>{const svg=veil.querySelector("svg");if(!svg||!veil.isConnected)return;const g=svg.querySelector(".xw-bob");if(g)g.style.display="none";
         const box=document.createElement("div");box.style.cssText="position:relative;width:200px;height:188px";svg.replaceWith(box);box.append(svg);
         const Hh=120,Ww=Hh*m.w/m.h,f=m.poses.walk_1||m.poses.xs_idle,R=f.r*Ww*.82,red="帥仕相俥傌炮兵".includes(ch);
         const w=document.createElement("div");w.className="xw-bob";w.style.cssText=`position:absolute;left:${100-Ww/2}px;bottom:36px;width:${Ww}px;height:${Hh}px`;
         w.innerHTML=`<img alt="" src="${fr[0].src}" style="display:block;width:100%;height:100%"><b style="position:absolute;left:${f.cx*Ww-R}px;top:${f.cy*Hh-R}px;width:${2*R}px;height:${2*R}px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#F7EFDD;font:900 ${R*1.25}px/1 'Noto Serif TC','PMingLiU',serif;color:${red?"#C8102E":"#1E1A16"}">${ch}</b>`;
         box.append(w);const pic=w.querySelector("img");let i=0;const iv=setInterval(()=>{if(!veil.isConnected||veil.style.opacity==="0")return clearInterval(iv);i=(i+1)%8;pic.src=fr[i].src},110)})}).catch(()=>{})}
    /* 意見回饋 396：從朝代擂台進來時，載入畫面換成那個朝代的「擂台入口」（Gemini 畫的 data/arenagate/<朝代>.webp），鼓點節奏的「擂台開擂」，不是小帥走路 */
    if(opt.arena&&/^[a-z]+$/.test(opt.arena)){veil.style.background="#2a1a10";veil.style.color="#fff";
      veil.innerHTML=`<style>@keyframes agDrum{0%,100%{transform:scale(1)}10%{transform:scale(1.14)}22%{transform:scale(1)}34%{transform:scale(1.08)}46%{transform:scale(1)}}@keyframes agZoom{from{transform:scale(1.12)}to{transform:scale(1)}}@keyframes agDots{0%{content:""}33%{content:"．"}66%{content:"．．"}100%{content:"．．．"}}.ag-t::after{content:"";animation:agDots 1.2s steps(1) infinite}</style>
        <div style="position:absolute;inset:0;background:url(data/arenagate/${opt.arena}.webp) center/cover;animation:agZoom 3s ease-out forwards"></div>
        <div style="position:absolute;inset:0;background:linear-gradient(rgba(20,10,4,.55),rgba(20,10,4,.05) 45%,rgba(20,10,4,.35))"></div>
        <div style="position:relative;margin-bottom:40%;text-align:center;text-shadow:0 2px 10px rgba(0,0,0,.85)"><div style="font-size:46px;animation:agDrum 1.1s ease-in-out infinite">🥁</div>
        <div style="font:900 26px 'Noto Serif TC','PMingLiU',serif;letter-spacing:.2em;margin-top:4px">擂台開擂</div><div class="ag-t" style="font:600 14px sans-serif;margin-top:4px">擂主登台中</div></div>`}
    /* 意見回饋 410：石桌往事選完朝代、線上對戰進公園時，過場也換成畫好的入口圖（跟朝代擂台一樣），不再是小帥走路。
       opt.gate＝{img:[依序試的圖], icon, title, sub, duel（線上：帥和將從兩邊衝過來碰一下）, bg} */
    else if(opt.gate&&opt.gate.title){const G=opt.gate,gtDur=G=>G.quote&&G.quote.q?Math.min(9000,Math.max(4800,3200+String(G.quote.q).length*120)):G.walk,imgs=(G.img||[]).filter(u=>typeof u==="string"&&/^data\/[\w\/.-]+(\?v=[\w.-]+)?$/.test(u));   /* 12/16 #790：過場圖可以帶 ?v=版號（首頁石桌過場用 HM_IMGV，換圖後手機才會重抓）；其他字元照舊擋掉 */
      veil.style.background=/^#[0-9a-f]{3,8}$/i.test(G.bg||"")?G.bg:"#22201c";veil.style.color="#fff";
      veil.innerHTML=`<style>@keyframes gtZoom{from{transform:scale(1.12)}to{transform:scale(1)}}@keyframes gtWalk{0%{transform:scale(1.03)}22%{transform:scale(1.05)}100%{transform:scale(2.1)}}@keyframes gtGlow{0%,62%{opacity:0}100%{opacity:.92}}@keyframes gtTxt{0%{opacity:0;transform:translateY(8px)}14%,58%{opacity:1;transform:none}80%,100%{opacity:0;transform:translateY(-6px)}}@keyframes gtDots{0%{content:""}33%{content:"．"}66%{content:"．．"}100%{content:"．．．"}}.gt-s::after{content:"";animation:gtDots 1.2s steps(1) infinite}
        @keyframes gtBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes gtQ{to{opacity:1;transform:none}}
        @keyframes gtL{0%{transform:translateX(-120px) rotate(-30deg)}45%,55%{transform:translateX(-26px) rotate(0)}100%{transform:translateX(-120px) rotate(-30deg)}}
        @keyframes gtR{0%{transform:translateX(120px) rotate(30deg)}45%,55%{transform:translateX(26px) rotate(0)}100%{transform:translateX(120px) rotate(30deg)}}
        @keyframes gtSpark{0%,40%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1.25)}62%,100%{opacity:0;transform:scale(1.6)}}
        .gt-c{position:absolute;left:50%;top:0;width:52px;height:52px;margin-left:-26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 26px 'Noto Serif TC','PMingLiU',serif;background:radial-gradient(circle at 40% 35%,#fff8ec,#efd9b2);box-shadow:0 6px 12px rgba(0,0,0,.45)}</style>
        <div class="gt-bg" style="position:absolute;inset:0;background:center/cover no-repeat;${G.walk?`transform-origin:50% 52%;animation:gtWalk ${(gtDur(G)/1000).toFixed(1)}s cubic-bezier(.45,0,.75,.55) forwards`:`animation:gtZoom ${G.quote?7:3}s ease-out forwards`}"></div>${G.walk?`<div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 52%,#fffaf0 0%,rgba(255,250,240,.85) 40%,rgba(255,250,240,.6) 100%);opacity:0;animation:gtGlow ${(gtDur(G)/1000).toFixed(1)}s ease-in forwards"></div>`:""}
        <div style="position:absolute;inset:0;background:linear-gradient(rgba(10,8,6,.55),rgba(10,8,6,.05) 45%,rgba(10,8,6,.4))"></div>
        <div style="position:relative;margin-bottom:40%;text-align:center;text-shadow:0 2px 10px rgba(0,0,0,.85);${G.walk?`animation:gtTxt ${(gtDur(G)/1000).toFixed(1)}s ease forwards`:""}"><div class="gt-i" style="font-size:44px;animation:gtBob 1.4s ease-in-out infinite"></div>
        <div class="gt-t" style="font:900 26px 'Noto Serif TC','PMingLiU',serif;letter-spacing:.2em;margin-top:4px"></div><div class="gt-s" style="font:600 14px sans-serif;margin-top:4px"></div>
        ${G.duel?'<div style="position:relative;height:60px;margin-top:18px"><div class="gt-c" style="color:#C8102E;border:3px solid #C8102E;animation:gtL 1.6s ease-in-out infinite">帥</div><div class="gt-c" style="color:#1E1A16;border:3px solid #1E1A16;animation:gtR 1.6s ease-in-out infinite">將</div><div style="position:absolute;left:50%;top:4px;margin-left:-22px;font-size:40px;animation:gtSpark 1.6s ease-out infinite">✨</div></div>':""}</div>${G.quote?'<div class="gt-q" style="position:absolute;left:0;right:0;bottom:0;padding:56px 26px max(30px,env(safe-area-inset-bottom,0px));text-align:center;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box;background:linear-gradient(rgba(10,8,6,0),rgba(10,8,6,.62) 38%,rgba(10,8,6,.78));opacity:0;transform:translateY(10px);animation:gtQ 1.1s .5s ease-out forwards"><div class="gt-qt" style="font:700 clamp(19px,5.4vw,28px)/1.6 BiauKai,Kaiti TC,STKaiti,DFKai-SB,KaiTi,Noto Serif TC,serif;letter-spacing:.06em;text-wrap:balance;max-width:560px;margin:0 auto"></div><div class="gt-qw" style="margin-top:10px;font:600 13.5px/1.5 Noto Serif TC,serif;color:#F2DDB0"></div><div class="gt-qn" style="margin-top:6px;font:500 12px/1.55 sans-serif;text-wrap:balance;color:rgba(255,255,255,.72);max-width:520px;margin-left:auto;margin-right:auto"></div><div style="margin-top:12px;font:500 11px sans-serif;color:rgba(255,255,255,.5)">點一下畫面就進園子</div></div>':""}`;
      veil.querySelector(".gt-i").textContent=G.icon||"";veil.querySelector(".gt-t").textContent=G.title;veil.querySelector(".gt-s").textContent=G.sub||"";
      /* 開發者要求：過場配一句那個朝代棋手的名言，停久一點讓人看完（依字數約 5～9 秒），點一下畫面可以提早進去 */
      /* 11/10 開發者「移至後花園的過場時間太快了，完全沒有味道」：G.walk＝毫秒數，過場至少停這麼久，畫面慢慢推進門洞、字淡出、門外的光亮起來，像走進後園；點一下可以提早進去 */
      if(G.walk>0&&!(G.quote&&G.quote.q)){veil._qmin=Math.min(6000,G.walk);veil.style.pointerEvents="auto";veil.addEventListener("pointerdown",()=>{veil._qskip=true},{once:true})}
      if(G.quote&&G.quote.q){const Q=G.quote;veil.querySelector(".gt-qt").textContent="「"+Q.q+"」";veil.querySelector(".gt-qw").textContent="── "+(Q.who||"")+(Q.src?"　"+Q.src:"");veil.querySelector(".gt-qn").textContent=Q.n||"";
        veil._qmin=Math.min(9000,Math.max(4800,3200+String(Q.q).length*120));veil.style.pointerEvents="auto";veil.addEventListener("pointerdown",()=>{veil._qskip=true},{once:true})}
      const bg=veil.querySelector(".gt-bg");(function tryI(i){if(i>=imgs.length)return;const im=new Image();im.onload=()=>{bg.style.backgroundImage="url("+imgs[i]+")"};im.onerror=()=>tryI(i+1);im.src=imgs[i]})(0)}
    el.append(veil);try{document.documentElement.classList.add("pk-veil")}catch(e){}   /* 11/15 開發者截圖：黑洞入場過場時，塔防疊在最上層的「門 N」、金圈（07bht #bhtdOv）先浮出來；過場這段讓那幾層先藏著（CSS 在 07bht、07bhg） */
    try{if(veil.querySelector(".gt-t,.ag-t")&&window.XQ_DRUM&&!(opt.gate&&opt.gate.quiet))window.XQ_DRUM(eraKey(),opt.arena?"arena":"gate")}catch(e){}   /* 意見回饋 499：過場敲一段朝代的鼓和鑼；gate.quiet（回饋 871 車輪戰棋館的載入畫面）不敲 */
    hint.textContent="點棋子走棋・點物件看介紹・拖曳轉頭・兩指縮放";el.append(hint);if(veil._qmin)hint.style.opacity=0;else setTimeout(()=>hint.style.opacity=0,4500);   /* 有名言的過場：操作提示等過場收掉才出現 */
    /* 開發者 11/11 hspx「讓車輪戰也能有對戰的環景切換功能」：opt.era＝指定朝代（車輪戰在江南棋館，用明朝的家具和配色）；opt.indoor＝室內（不放樹、手繪道具、落葉、長榻和燈，只有木桌和兩張木凳） */
    const EK=opt.era&&ERA[opt.era]?opt.era:eraKey(),E=ERA[EK];
    /* hspx（開發者 11/12 黑洞星樞棋局）：opt.giant＝巨盤模式——棋盤浮在黑洞環景裡，不放桌椅地面和人物，紅方棋子換成雲河七星、黑方是星樞的發光棋子，鏡頭可以從俯視全盤一路推到站在棋盤上的第一人稱 */
    const GIANT=!!opt.giant;BRIVER=GIANT?"data/park/bh_river.webp":null;BBOARD=GIANT?"data/park/bh_board2.webp":null;
    /* 11/14 黑洞塔防爽度第一批：固定鏡頭（TDC＝"top" 全局俯視 68°／"tilt" 臨陣斜角 48°；null＝照舊自由鏡頭，ex.tdCam 給）、角色縮放（FIGK：全局俯視時七星與星樞棋兵縮成 .82 倍，頭不蓋到後一排）、
       打擊演出等級（TDFX：2 完整、1 簡化、0 關閉或系統減少動態；ex.tdFx 給）。說明在下面 tdCam 那裡 */
    let TDC=null,TDFX=2,FIGK=1;
    let GS=1;if(GIANT)try{const v=+JSON.parse(localStorage.getItem("xq_bhGS")||"1.6");GS=v>=1&&v<=1.6?v:1.6}catch(e){GS=1.6}   /* 黑洞格距倍率（說明在 pos 那裡）；要在建棋盤之前宣告。11/14 開發者「玩家說棋盤很擠、不好操作」：預設從 1.3 改成最大 1.6（自己拉過拉桿的照存的值） */
    el.style.background=E.mist;
    /* 開發者 11/12「放大近中遠時，用最高清的解析度，把遠的地方放大到極限倍」：環景是圖片（一度大約 11 像素），放大 40 倍一定糊。
       所以遠方另外用程式畫「放大多少都清楚」的深空：① 星點（固定 1～2 像素大小，越放大星星分得越開，再淡入更暗的一層＝望遠鏡看得到更多星）；
       ② 14 個程式畫的星系、星雲、星團（每張 512 像素，平常只是天上的小光斑，望遠放大才看得清旋臂）；③ 藏一個彩蛋：星星排成的棋盤星座。
       都放在遠景（半徑 170）和中景（150）之間（半徑 160），相加混色、不寫深度 */
    let DEEPF=null,DEEPG=null;
    function deepSky(){if(DEEPG)return;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;DEEPG=new T.Group();DEEPG.userData.giant=1;DEEPG.userData.deep=1;   /* 群組本身不設 renderOrder：three r149 會拿群組的 renderOrder 整組先排，先畫完就被遠景（-1，不透明圖）整片蓋掉 */
      const dirv=(az,elv,r)=>new T.Vector3(Math.sin(az)*Math.cos(elv)*r,Math.sin(elv)*r,-Math.cos(az)*Math.cos(elv)*r);
      const pts=(n,sz,op)=>{const P=new Float32Array(n*3),C=new Float32Array(n*3);for(let i=0;i<n;i++){const v=dirv(rnd()*TAU,Math.asin(rnd()*1.25-.3),160);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;
          const b=.45+rnd()*.55,k=rnd(),c=k<.15?[1,.85,.6]:k<.4?[.7,.8,1]:[1,1,1];C[i*3]=c[0]*b;C[i*3+1]=c[1]*b;C[i*3+2]=c[2]*b}
        const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("color",new T.BufferAttribute(C,3));
        const m=new T.Points(g,new T.PointsMaterial({size:sz,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));m.renderOrder=-.6;m.userData.giant=1;m.frustumCulled=false;return m};
      DEEPG.add(pts(2600,1.6,.75));DEEPF=pts(9000,1.15,0);DEEPF.visible=false;DEEPG.add(DEEPF);
      const tex=(kind,sd)=>{s=sd*7919+3;const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");x.globalCompositeOperation="lighter";
        const glow=(px,py,r,a,col)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r)};
        const dot=(px,py,z,a,col)=>{x.fillStyle=`rgba(${col},${a})`;x.fillRect(px-z/2,py-z/2,z,z)},gs=()=>(rnd()+rnd()+rnd()-1.5)/1.5;
        if(kind==="sp"){const arms=2+sd%3,tilt=.5+rnd()*.4;x.translate(256,256);x.rotate(rnd()*TAU);x.scale(1,tilt);glow(0,0,150,.32,"190,170,255");glow(0,0,70,.6,"255,226,180");glow(0,0,22,.95,"255,250,235");
          for(let i=0;i<6500;i++){const arm=i%arms,t=rnd()*3.3,r=14+Math.exp(t*.66)*13*(.8+rnd()*.4),a=arm*TAU/arms+t*1.7+(rnd()-.5)*.55;const col=r<60?"255,228,186":rnd()<.12?"255,150,200":"165,195,255";dot(Math.cos(a)*r,Math.sin(a)*r,rnd()<.05?2.6:1.3,.25+rnd()*.55,col)}
          for(let i=0;i<46;i++){const t=rnd()*3,r=30+Math.exp(t*.66)*13,a=(i%arms)*TAU/arms+t*1.7;glow(Math.cos(a)*r,Math.sin(a)*r,3+rnd()*6,.55,rnd()<.5?"255,140,190":"170,190,255")}}
        else if(kind==="el"){x.translate(256,256);x.rotate(rnd()*TAU);x.scale(1,.55+rnd()*.3);glow(0,0,210,.28,"255,214,170");glow(0,0,90,.55,"255,232,200");glow(0,0,26,.9,"255,248,230");for(let i=0;i<3200;i++)dot(gs()*170,gs()*170,1.2,.35+rnd()*.4,"255,236,210")}
        else if(kind==="cl"){glow(256,256,150,.2,"200,215,255");glow(256,256,40,.8,"255,250,235");for(let i=0;i<4200;i++){const r=Math.abs(gs())*200*rnd(),a=rnd()*TAU;dot(256+Math.cos(a)*r,256+Math.sin(a)*r,rnd()<.06?2.4:1.2,.4+rnd()*.6,rnd()<.2?"255,220,170":"215,228,255")}}
        else if(kind==="nb"){const cols=sd%2?["150,90,255","255,110,170","90,170,255"]:["255,150,90","200,90,255","110,210,255"];for(let i=0;i<46;i++)glow(256+gs()*190,256+gs()*150,40+rnd()*90,.18+rnd()*.2,cols[i%3]);
          for(let i=0;i<500;i++)dot(rnd()*512,rnd()*512,rnd()<.06?2.4:1.2,.3+rnd()*.6,"255,255,255");for(let i=0;i<7;i++)glow(256+gs()*150,256+gs()*120,5+rnd()*5,.9,"255,250,240")}
        else{/* 彩蛋：九直十橫的星點棋盤，河界留空、九宮斜線 */const X=c=>96+c*40,Y=r=>76+r*40;x.strokeStyle="rgba(255,224,138,.28)";x.lineWidth=2;x.beginPath();
          for(let r=0;r<10;r++){x.moveTo(X(0),Y(r));x.lineTo(X(8),Y(r))}for(let cc=0;cc<9;cc++){if(cc===0||cc===8){x.moveTo(X(cc),Y(0));x.lineTo(X(cc),Y(9))}else{x.moveTo(X(cc),Y(0));x.lineTo(X(cc),Y(4));x.moveTo(X(cc),Y(5));x.lineTo(X(cc),Y(9))}}
          x.moveTo(X(3),Y(0));x.lineTo(X(5),Y(2));x.moveTo(X(5),Y(0));x.lineTo(X(3),Y(2));x.moveTo(X(3),Y(7));x.lineTo(X(5),Y(9));x.moveTo(X(5),Y(7));x.lineTo(X(3),Y(9));x.stroke();
          for(let r=0;r<10;r++)for(let cc=0;cc<9;cc++){glow(X(cc),Y(r),7,.85,"255,236,180");dot(X(cc),Y(r),2.2,1,"255,255,240")}glow(256,256,230,.1,"150,120,255");for(let i=0;i<260;i++)dot(rnd()*512,rnd()*512,1.2,.3+rnd()*.5,"255,255,255")}
        const t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;try{t.anisotropy=rd.capabilities.getMaxAnisotropy()}catch(e){}return t};
      const TX=[["sp",1],["sp",2],["el",3],["cl",4],["nb",5],["nb",6],["bd",7]].map(([k,d])=>tex(k,d));s=11;
      for(let i=0;i<14;i++){const ti=i===9?6:i%6,sz=ti===6?3.2:ti<2?3+rnd()*4:ti===4||ti===5?4+rnd()*5:1.6+rnd()*2.4,az=i*TAU/14+(rnd()-.5)*.3,elv=ti===6?.42:.08+rnd()*.55;
        const sp=new T.Sprite(new T.SpriteMaterial({map:TX[ti],transparent:true,opacity:ti===6?.95:.85,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,rotation:ti===6?0:rnd()*TAU}));
        sp.scale.set(sz,sz,1);sp.position.copy(dirv(az,elv,160));sp.renderOrder=-.6;sp.userData.giant=1;sp.userData.map0=sp.material.map;sp.userData.s0=sz;if(ti===6)sp.userData.egg=1;DEEPG.add(sp);DEEPS.push(sp)}
      sc.add(DEEPG)}
    /* ---------- 七星故事星系（App 07bh 的 BH_STARS 傳 ex.bhStars＝已解鎖的那幾顆）----------
       固定 7 個天體位置（第 0、2、4…12 個，平均散在一圈；第 9 個是星點棋盤彩蛋）換成星座圖、放大一點、外面一圈霧金色光暈慢慢呼吸；沒解鎖的維持原本的星雲。
       🔭 放大 20 倍以上（zoom＜.05）、星座在畫面中間附近 → 下方浮現星名大字＋一句回憶；第一次找到呼叫 window.XQ_BHSTAR(id)（App 記錄、角色說一句）。
       七顆都找到（ex.bhStars.all）後對準棋盤彩蛋 → 浮現星樞的收束台詞 */
    let DEEPS=[],STORY=null,STK="",STIP=null,STT=0,STLAST=null;const STF=new Set(),STSLOT={qizhe:0,shen:2,tian:4,tie:6,luo:8,bu:10,lei:12},STTEX={};
    const storyTex=fig=>STTEX[fig]||(STTEX[fig]=(()=>{const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d"),U=v=>256+v*200;x.globalCompositeOperation="lighter";
      const glow=(px,py,r,a,col)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r)};
      glow(256,256,230,.05,"255,214,140");glow(256,256,140,.06,"170,140,255");   /* 底光要很淡：放大 40 倍時整張圖填滿畫面，太亮會變一片米褐色 */
      const P=[],Ls=[];let red=-1;const pt=(a,b)=>{P.push([a,b]);return P.length-1},pl=(...ix)=>{for(let i=1;i<ix.length;i++)Ls.push([ix[i-1],ix[i]])},ring=(cx,cy,r,n,a0=0,a1=TAU)=>{const o=[];for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/(a1-a0>=TAU-1e-6?n:n-1);o.push(pt(cx+Math.cos(a)*r,cy+Math.sin(a)*r))}return o};
      if(fig==="wheel"){const R=ring(0,-.1,.55,12),h=pt(0,-.1);pl(...R,R[0]);for(let i=0;i<12;i+=2)pl(h,R[i]);const q=[pt(-.9,.75),pt(-.4,.68),pt(.1,.7),pt(.55,.82),pt(.9,.95)];pl(...q)}   /* 車輪紋腰牌＋轉彎的車轍 */
      else if(fig==="palace"){const g=[];for(let r=0;r<3;r++)for(let k=0;k<3;k++)g.push(pt(-.45+k*.45,-.15+r*.45));for(let r=0;r<3;r++)pl(g[r*3],g[r*3+1],g[r*3+2]);for(let k=0;k<3;k++)pl(g[k],g[3+k],g[6+k]);pl(g[0],g[4],g[8]);pl(g[2],g[4],g[6]);
        const A=ring(0,-.15,.62,7,PI,TAU);pl(...A);red=g[4]}   /* 九宮＋中間的帥位＋長命鎖的弧 */
      else if(fig==="lamp"){const t=pt(0,-.85),a=pt(-.28,-.55),b=pt(.28,-.55),cR=pt(.36,.05),d=pt(.28,.45),e=pt(-.28,.45),f=pt(-.36,.05),m=pt(0,-.05),z=pt(0,.75);pl(t,a,f,e,d,cR,b,t);pl(e,z,d);red=m;
        const k1=pt(-.85,.45),k2=pt(-.55,.45),k3=pt(-.55,.75),k4=pt(-.85,.75);pl(k1,k2,k3,k4,k1)}   /* 柳後一盞小燈＋油布包 */
      else if(fig==="knot"){const a=pt(-.65,-.3),b=pt(.4,-.3),cc=pt(.4,.3),d=pt(-.65,.3);pl(a,b,cc,d,a);pl(a,cc);pl(b,d);const L=ring(.66,0,.24,7,-PI*.85,PI*.85);pl(b,...L,cc)}   /* 木護腕、紅繩交叉、收成一個結 */
      else if(fig==="bead"){const l=pt(-.8,.3),r=pt(.8,.3),ll=pt(-.45,.15),rr=pt(.45,.15),tp=pt(0,-.4);pl(l,ll,tp,rr,r);pl(ll,rr);red=pt(0,-.6);pl(tp,red)}   /* 鈸笠帽＋帽頂紅琉璃珠 */
      else if(fig==="flag"){const p0=pt(-.55,-.85),p1=pt(-.55,.85),f1=pt(.55,-.8),f2=pt(.55,-.1),f0=pt(-.55,-.1),s0=pt(0,-.83),s1=pt(0,-.12);pl(p0,p1);pl(p0,f1,f2,f0);pl(s0,s1)}   /* 接合的祈福小旗（中間一道接縫） */
      else{const o=pt(0,0);for(let i=0;i<14;i++){const a=i*TAU/14,u=pt(Math.cos(a)*.42,Math.sin(a)*.42),v=pt(Math.cos(a)*.78,Math.sin(a)*.78);pl(o,u,v)}}   /* 無聲煙火：放射的細光 */
      x.strokeStyle="rgba(255,224,138,.42)";x.lineWidth=3;x.lineCap="round";x.beginPath();for(const[a,b]of Ls){x.moveTo(U(P[a][0]),U(P[a][1]));x.lineTo(U(P[b][0]),U(P[b][1]))}x.stroke();
      P.forEach(([a,b],i)=>{const r=i===red;glow(U(a),U(b),r?24:12,r?.95:.8,r?"255,90,80":"255,236,180");glow(U(a),U(b),3.5,1,"255,255,245")});
      if(fig==="flag"){x.font=`900 120px ${SERIF}`;x.textAlign="center";x.textBaseline="middle";x.shadowColor="rgba(255,214,120,.9)";x.shadowBlur=18;x.fillStyle="rgba(255,230,163,.85)";x.fillText("卒",U(0),U(-.45))}
      const tx=new T.CanvasTexture(c);try{tx.anisotropy=rd.capabilities.getMaxAnisotropy()}catch(e){}return tx})());
    const storySet=B=>{const k=JSON.stringify(B||null);if(k===STK||!DEEPS.length)return;STK=k;STORY=B||null;const on={};if(STORY&&Array.isArray(STORY.list))for(const o of STORY.list)if(STSLOT[o.id]!=null)on[STSLOT[o.id]]=o;
      DEEPS.forEach((sp,i)=>{if(sp.userData.egg)return;const o=on[i]||null;sp.userData.story=o;sp.material.map=o?storyTex(o.fig):sp.userData.map0;sp.material.rotation=o?0:sp.material.rotation;sp.material.needsUpdate=true;sp.scale.setScalar(o?4.6:sp.userData.s0);
        if(o&&!sp.userData.halo){const h=new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:0xFFD27A,transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));h.position.copy(sp.position);h.scale.setScalar(9);h.renderOrder=-.6;h.userData.giant=1;DEEPG.add(h);sp.userData.halo=h}
        if(sp.userData.halo)sp.userData.halo.visible=!!o})};
    const storyTick=s=>{for(const sp of DEEPS){const h=sp.userData.halo;if(h&&h.visible)h.material.opacity=.28+.2*Math.sin(s*2.1+sp.position.x)}
      const now=performance.now();if(now-STT<200)return;STT=now;let hit=null;
      if(TELE&&zoom<.05&&STORY){let bd=.4;for(const sp of DEEPS){const o=sp.userData.story,eg=sp.userData.egg&&STORY.all;if(!o&&!eg)continue;GFQ.copy(sp.position).project(cam);if(GFQ.z>1)continue;const d=Math.hypot(GFQ.x,GFQ.y);if(d<bd){bd=d;hit=o?{star:o.star,line:o.line,id:o.id}:{star:"星樞",line:STORY.close}}}}
      const key=hit?hit.star:null;if(key===STLAST)return;STLAST=key;
      if(!STIP){STIP=document.createElement("div");STIP.setAttribute("role","status");STIP.style.cssText="position:absolute;left:50%;bottom:22%;transform:translateX(-50%);z-index:4;text-align:center;pointer-events:none;transition:opacity .6s;opacity:0;width:90%;text-shadow:0 0 8px #000,0 0 3px #000";el.append(STIP)}
      if(hit){STIP.textContent="";const a=document.createElement("div"),b=document.createElement("div");   /* 樣式用程式設：SERIF 裡有雙引號，寫進 style="…" 會把屬性截斷、字變黑色 */
        a.style.cssText="font-weight:900;font-size:30px;line-height:1.3;color:#FFE08A;letter-spacing:.15em";b.style.cssText="font-weight:700;font-size:18px;line-height:1.5;color:#F4EBD6;margin-top:4px";a.style.fontFamily=b.style.fontFamily=SERIF;
        a.textContent=hit.star;b.textContent="「"+hit.line+"」";STIP.append(a,b);STIP.style.opacity=1;
        if(hit.id&&!STF.has(hit.id)){STF.add(hit.id);try{if(window.XQ_BHSTAR)window.XQ_BHSTAR(hit.id)}catch(e){}}pwPoke(800)}else STIP.style.opacity=0};
    let WX=null,CANO=null,MAPL=null,PANM=null,PANDH=0,PANROT=0,PSPOTS=null,MAPM=null,HILL=null,SIMRF=1,LAYER2=[],lastKf=-1,MAPO=[],MAPOK="",MAPP=null,MAPMN=0,RON=(()=>{try{return JSON.parse(localStorage.getItem("m_eramapRealm")||"true")!==false}catch(e){return true}})();   /* 地圖上的地名：[名字, x%, y%, 種類]；長卷的網格、圖高、地標（意見回饋 517、525） */
    let RTF=null,RTK="",RTS=null,RTP=null,RTT=0,RTA=0;   /* 意見回饋 658（B 輿圖遊歷）：路線圖層的重畫函式、目前畫的版本、各站位置（點得到）、左下角的提示、上次檢查的時間、上一格地圖的透明度 */
    const sc=new T.Scene(),FARHIDE=[];sc.fog=new T.Fog(new T.Color(E.mist),70,320);sc.background=new T.Color(E.mist);if(GIANT){sc.fog=null;sc.background=new T.Color(0x05060d);el.style.background="#05060d"}   /* 意見回饋 486：環景沒畫到的地方顯示朝代的霧色，不會一片黑 */
    const cam=new T.PerspectiveCamera(50,1,.5,700);try{if(localStorage.getItem("xq_dbg3d"))window.__PK={sc,cam,land:(ti,g)=>landFx(ti,!!g)}}catch(e){}   /* 第 10 輪 F1：除錯時 __PK.land(格,巨型) 直接在某格觸發一次落地特效，給截圖證據用 */try{(window.__PK=window.__PK||{}).perf=PF}catch(e){}   /* 除錯用：localStorage 設 xq_dbg3d 才打開 sc、cam；效能計數 perf 一直都在（11/11 省電模式） */
    // 光：午後斜陽（唯一投影光，陰影範圍只包住石桌，陰影比較銳利）＋暖色天光＋冷色補光；整體對比拉高，不再灰白
    sc.add(new T.HemisphereLight(0xFFF1DA,0x5A4A36,.42));
    const sun=new T.DirectionalLight(0xFFD9A8,1.15);sun.position.set(-18,34,14);sun.castShadow=!PW.on;sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:10,far:80});sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=3;sc.add(sun);
    const fill=new T.DirectionalLight(0xC8DCFF,.28);fill.position.set(20,12,-18);sc.add(fill);
    // 天空球（含下半部的雲海色）＋水墨長卷
    const sky=new T.Mesh(new T.SphereGeometry(400,32,16),new T.MeshBasicMaterial({map:skyTex(E),side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));sky.renderOrder=-2;sc.add(sky);FARHIDE.push(sky);   /* 意見回饋 517／525：拉遠功能把天空改成半透明後，天空排到長卷後面畫、整片蓋住長卷（城、蒙古包都看不到）；天空固定最先畫 */
    const realPark=pkUseReal(),artSrc=u=>pkRoute(u,realPark);
    const origBI=opt.bg?{src:opt.bg,pano:true,hz:.58,hor:opt.indoor?-10.2:opt.giant?3:PANO_HOR,rot:0}:BG_IMG[EK],BI=origBI?{...origBI,src:artSrc(origBI.src)}:origBI,FULL=!!BI;   /* 意見回饋 362：石桌往事的關卡在那一站的地點環景裡下（渡口、聽濤樓茶館、雲河棋會、決賽、石桌） */   // FULL：有朝代長卷，背景是完整一圈，可以整個轉身看
    {const pt=panTex(Object.assign({},E,{userBg:FULL}),EK.length*977+13);pt.wrapS=T.RepeatWrapping;pt.repeat.x=-1;   // 從圓柱內側看，貼圖要左右翻回來
      const arc=FULL?TAU:PAN.arc,pan=new T.Mesh(new T.CylinderGeometry(PAN.r,PAN.r,PAN.yt-PAN.yb,FULL?128:64,1,true,PI-arc/2,arc),new T.MeshBasicMaterial({map:pt,side:T.BackSide,transparent:true,fog:false,depthWrite:false,toneMapped:false}));
      pan.position.y=(PAN.yt+PAN.yb)/2;pan.renderOrder=-1;sc.add(pan);FARHIDE.push(pan);PANM=pan;
      /* 開發者 11/12「請 Gemini 繪製第二層黑洞環景，疊加原本的環境圖，讓空間感更神秘」：bh_layer2.webp 純黑底只有發光的星流，
         貼在比原環景近一點的圓柱（半徑 150）、相加混色（黑＝透明）、繞一圈貼兩次，慢慢轉（gntTick 旁），前後兩層產生景深 */
      /* 開發者 11/12「疊加兩層後，再繪製第三層環景增加遠近空間感，遠／中／近／超大棋盤」：遠＝原黑洞環景（半徑 170）、中＝bh_layer2（150，慢轉）、近＝bh_layer3（95，大顆失焦星塵，轉得快一點），越近轉越快＝視差 */
      if(opt.giant)for(const[src,r,hh,y,op,spd,ro]of[[artSrc("data/park/bh_layer2.webp"),150,200,10,.6,.012,-.4],[artSrc("data/park/bh_layer3b.webp"),115,150,8,.5,.016,-.3]]){
        const L2=new T.Mesh(new T.CylinderGeometry(r,r,hh,96,1,true),new T.MeshBasicMaterial({transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,fog:false,toneMapped:false}));
        L2.position.y=y;L2.renderOrder=ro;L2.userData.giant=1;L2.userData.spd=spd;sc.add(L2);LAYER2.push(L2);
        const put2=()=>{const im=imgCache[src];if(!im||!im.naturalWidth||!el.isConnected)return;const t=srgb(new T.Texture(im));t.wrapS=T.RepeatWrapping;t.repeat.x=-2;try{t.anisotropy=rd.capabilities.getMaxAnisotropy()}catch(e){}t.needsUpdate=true;L2.material.map=t;L2.material.opacity=op;L2.userData.op=op;L2.material.needsUpdate=true;pwPoke(400)};if(loadImg(src,put2))setTimeout(put2,0)}
      if(opt.giant)try{pt.anisotropy=rd.capabilities.getMaxAnisotropy();deepSky()}catch(e){}
      if(BI){const put=()=>{const im=imgCache[BI.src];if(!im||!im.naturalWidth||!el.isConnected)return;try{let pc;
          if(BI.pano){// 整圈長圖：圓柱的高度、位置照圖的比例重做（圖不變形），貼圖換成 4096×1024
            if(GIANT&&BI.src.split(/[?#]/)[0]==="data/park-real/bh_far2.webp"&&im.src.includes("park-real/")){
              BI.texH=PANO.W/2;BI.hz=.50;BI.rot=-12
            }
            const pg=panoGeo(BI,im.naturalWidth,im.naturalHeight);pan.geometry.dispose();pan.geometry=new T.CylinderGeometry(PAN.r,PAN.r,pg.Hc,128,1,true,0,TAU);pan.position.y=pg.cy;if(opt.indoor){const k=IN_R/PAN.r;pan.scale.set(k*SIMRF,k,k*SIMRF);pan.position.y=16+(pg.cy-16)*k}
            const c=pt.image,th=BI.texH||PANO.H;if(c.width!==PANO.W||c.height!==th){c.width=PANO.W;c.height=th;pt.dispose()}pc=drawPano(c.getContext("2d"),c.width,c.height,im,BI);PANDH=Math.round(c.width*im.naturalHeight/im.naturalWidth);PANROT=BI.rot||0;
            /* 意見回饋 525：長卷上每個地標的位置和名字（data/pano/spots.json），點到哪裡就說是哪裡 */
            if(!opt.bg)fetch("data/pano/spots.json").then(r=>r.ok?r.json():null).then(J=>{if(J&&Array.isArray(J[EK]))PSPOTS=J[EK]}).catch(()=>{})}
          else pc=drawUserPan(pt.image.getContext("2d"),pt.image.width,pt.image.height,im,BI);pt.needsUpdate=true;
          // 天空球、霧、底色都換成圖上的宣紙色：長卷上下淡出的地方看不出色帶
          const sk=sky.material.map,sg=sk.image.getContext("2d"),gr=sg.createLinearGradient(0,0,0,sk.image.height),top=new T.Color(pc.top);
          gr.addColorStop(0,"#"+top.clone().lerp(new T.Color(1,1,1),.12).getHexString());gr.addColorStop(.36,pc.top);gr.addColorStop(.5,pc.top);gr.addColorStop(.58,pc.bot);gr.addColorStop(1,pc.bot);
          sg.fillStyle=gr;sg.fillRect(0,0,sk.image.width,sk.image.height);sk.needsUpdate=true;if(sc.fog){sc.fog.color.set(pc.bot);el.style.background=pc.bot}}catch(e){console.warn(e)}};   /* 黑洞巨盤沒有霧（sc.fog＝null）：以前這裡丟例外，底色也不換（維持 #05060d） */
        /* 11/18 第 35 輪 N33-1：drawPano 取上下緣平均色（getImageData）時才同步解碼整張全景大圖（222～364ms）→ 先 im.decode()（瀏覽器在背景解碼）好了才畫 */
        const putD=()=>{const im=imgCache[BI.src];if(im&&im.decode&&im.naturalWidth){decPend++;const go=()=>{decPend--;put()};im.decode().then(go,go)}else put()};if(loadImg(BI.src,putD))setTimeout(putD,0)}}
    const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:0},o||{}));
    const mesh=(geo,mat,pos,o)=>{const m=new T.Mesh(geo,mat);if(pos)m.position.set(...pos);m.castShadow=!(o&&o.noCast);m.receiveShadow=true;sc.add(m);return m};
    const GY=-19,FL=(window.__FL||-6.6);   /* 意見回饋 398：桌子再矮一點（真實的桌高），坐的高度不變、凳子跟著變矮 */   /* 意見回饋 377、381：平台地面抬到 FL（跟真的一樣：桌高、凳子和長榻直接放在地上，不再墊高台座）；GY 只剩程式畫的家具還在用，地面以下看不到 */   // 地面高度（桌面＝0）
    // 山上平台：石板地＋石欄杆，平台外是山谷雲海
    const TR=21,IN_R=80;   /* 室內（車輪戰棋館）房間半徑：環景縮到這裡、地板鋪到這裡 */
    const stone=M(0xffffff,{map:stoneTex("#8C8478",2),roughness:.85}),stone2=M(0xffffff,{map:stoneTex("#776F64",2),roughness:.9});
    const SIMFL=[];   /* 車輪戰多桌：棋館地板（中間圓盤＋外圈）要跟著別桌一起移動、放大（simSync） */
    const pave=new T.Mesh(new T.CircleGeometry(TR,64),M(0xffffff,{map:paveTex(),roughness:.95}));pave.rotation.x=-PI/2;pave.position.y=FL;pave.receiveShadow=true;sc.add(pave);SIMFL.push(pave);
    /* 意見回饋 359：朝代的地面（data/pano/<朝代>_ground.webp，Gemini 畫的俯視地面）鋪在石板平台上；頭頂加一個天頂圓（_sky.webp，魚眼天空、邊緣淡出），鏡頭壓低往上看也是畫的天空 */
    {const gs=artSrc(typeof opt.ground==="string"&&/^data\/[\w\/.-]+\.webp$/.test(opt.ground)?opt.ground:"data/pano/"+EK+"_ground.webp"),   /* 11/11：opt.ground＝指定地面（首頁橋上石桌＝橋面條石） */gp=()=>{const im=imgCache[gs];if(!im||!im.naturalWidth||!el.isConnected)return;const t=srgb(new T.Texture(im));t.anisotropy=ANI;t.needsUpdate=true;pave.material.map=t;pave.material.needsUpdate=true};if(loadImg(gs,gp))setTimeout(gp,0);
      const ss=artSrc("data/pano/"+EK+"_sky.webp"),sp=()=>{const im=imgCache[ss];if(!im||!im.naturalWidth||!el.isConnected)return;const TM=1.3,   /* 意見回饋 421：長卷抬高後，天頂圓淡出的那圈收到長卷上緣以上（原本 1.75 會蓋到山頭） */R0=PAN.r-6,g=new T.SphereGeometry(R0,64,24,0,TAU,0,TM),P=g.attributes.position,U=g.attributes.uv;
        for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),th=Math.acos(clamp(y/R0,-1,1)),ph=Math.atan2(z,x),k=th/TM*.5;U.setXY(i,.5+k*Math.cos(ph),.5+k*Math.sin(ph))}U.needsUpdate=true;
        const t=srgb(new T.Texture(im));t.needsUpdate=true;const cap=new T.Mesh(g,new T.MeshBasicMaterial({map:t,side:T.BackSide,transparent:true,depthWrite:false,fog:false,toneMapped:false}));cap.renderOrder=-.5;sc.add(cap);FARHIDE.push(cap)};if(!opt.indoor&&loadImg(ss,sp))setTimeout(sp,0)}
    mesh(new T.CylinderGeometry(TR,TR*.9,26+FL-GY,48,1,true),stone2,[0,FL-(26+FL-GY)/2,0],{noCast:1});
    /* 意見回饋 490（開發者：石台邊像懸崖，希望像雲河棋路那樣是山坡上的大石台）：石台外圍加一圈往外慢慢往下的山坡（草地、碎石），遠的地方淡進霧裡，把石台側面那圈牆蓋住 */
    {const pts=(opt.indoor?[[TR,FL],[50,FL],[IN_R+1,FL]]:HILL_P.map(([a,b])=>[TR+a,FL+b])).map(([r,y])=>new T.Vector2(r,y));
      const hg=new T.LatheGeometry(pts,96),hb="#"+new T.Color(E.mist).lerp(new T.Color(EK==="yuan"?"#7E8F45":"#4A7A35"),.72).getHexString(),hm=opt.indoor?M(0x9A7A58,{roughness:.95}):M(0xffffff,{map:grassTex(hb,E.ink,10),roughness:.95});
      const hill=new T.Mesh(hg,hm);hill.material.side=T.DoubleSide;hill.receiveShadow=true;sc.add(hill);SIMFL.push(hill);
      /* hspx（開發者 11/12「車輪戰地面要符合茶肆二樓的地板」「茶肆二樓地板是平的，3D 也要看到是平的；花園不用，是要做出高山的感覺」）：室內外圈改成水平地板一路鋪到牆邊，環景縮成半徑 IN_R 的房間、以鏡頭高度 16 為中心縮放，hor −10.2 度讓畫上的牆腳剛好落在地板邊（公園是 −24 度、半徑 170、往下看的高山感）；室內不放天頂圓；這圈不鋪草，改鋪跟中間同一張木地板，貼圖照平面座標（每 42 單位一張，跟中間圓盤接齊），一路接到環景畫的地板 */
      if(opt.indoor&&typeof opt.ground==="string"&&/^data\/[\w\/.-]+\.webp$/.test(opt.ground)){const U=hg.attributes.uv,P=hg.attributes.position;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)/(2*TR)+.5,-P.getZ(i)/(2*TR)+.5);U.needsUpdate=true;
        {const N=hg.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,0,N.getY(i)<0?-1:1,0);N.needsUpdate=true}   /* 受光跟中間的平地一樣（斜坡的法線朝外會比較暗，交界看得出一圈亮帶） */
        const gs2=artSrc(opt.ground),hp=()=>{const im=imgCache[gs2];if(!im||!im.naturalWidth||!el.isConnected)return;const t=srgb(new T.Texture(im));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=ANI;t.needsUpdate=true;hill.material.map=t;hill.material.color.set(0xffffff);hill.material.needsUpdate=true};if(loadImg(gs2,hp))setTimeout(hp,0)}
      /* 11/10 開發者「對戰的位置上頭搭一個朝代的遮篷，即使不下雨也會用；下雨時雨照樣下，但篷子下面淋不到」（Gemini 59 號，開發者選：程式畫＋水墨描邊、下雨布幔垂下、五組一次做完）
         五組：秦～南北朝 帷幄（原木柱、平頂黑褐幄、朱紅垂邊）；隋唐 涼棚（朱漆柱、青布四角攢尖、金流蘇；顧問：「華蓋」是帝王傘蓋，不用這個名）；五代宋＋棋鎮 竹竿布棚（竹竿、米白麻布人字頂）；
         元 氈帳（粗木柱、灰白氈微圓頂、藍邊）；明清 捲棚（方木柱、黃褐油布捲棚頂）。柱子用一般材質（後面的水墨處理會加墨線），篷頂、布幔另描一圈墨線。
         篷頂在鏡頭上方以外（預設斜上方、俯視）都淡成半透明，棋盤和對手一定看得清楚；平視（鏡頭低於簷口）才是實的。
         晴天：左右和後面的布幔捲成一捆綁在簷下；下雨：開場約一秒後繩子一鬆「唰」地垂下一半（前面朝鏡頭那一面不放，免得擋棋盤）。CANO 給雨雪用：篷子底下不下 */
      /* 11/12 開發者「在茶肆內車輪戰就不需要篷子了，也不應該下雨下雪」：室內（opt.indoor）不搭遮篷、不下雨雪 */
      if(realPark&&!GIANT&&!opt.indoor&&!opt.bridge)try{
        CANO=window.XQRealCanopy.create({T,sc,cam,FL,era:EK,shadows:!PW.on});
        if(CANO)CANO.root.traverse(o=>{o.userData.pkCloth=true})
      }catch(e){console.warn("canopy",e)}
      if(!CANO&&!opt.indoor&&!(realPark&&GIANT))try{const G=["qin","han","sanguo","weijin","nanbei"].includes(EK)?1:["sui","tang"].includes(EK)?2:EK==="yuan"?4:["ming","qing"].includes(EK)?5:3;
        const PX=12.5,PZ=18.5,EY=FL+17.5,CG=new T.Group();CG.name="canopy";
        const C={1:{post:"#4a3324",roof:"#3a2c27",trim:"#7a2418",cloth:"#6e2a20",postR:.42,sq:0},2:{post:"#a63a24",roof:"#2f5c66",trim:"#c9a43a",cloth:"#3c6a72",postR:.45,sq:0},
          3:{post:"#b9a46c",roof:"#d6cdb4",trim:"#9a8a66",cloth:"#cfc5aa",postR:.3,sq:0},4:{post:"#6a4a30",roof:"#e3ddcf",trim:"#2f4f7a",cloth:"#d8d1c1",postR:.55,sq:0},5:{post:"#4a2e1c",roof:"#a8803e",trim:"#6a4a22",cloth:"#b08b4a",postR:.45,sq:1}}[G];
        const pm=M(new T.Color(C.post),{roughness:.85}),edges={x:{},z:{}},posts=[];
        for(const axis of["x","z"])for(const sign of[-1,1]){const g=new T.Group();g.name="canopy-"+axis+sign;CG.add(g);edges[axis][sign]=g}
        for(const sx of[-1,1])for(const sz of[-1,1]){const h=EY-FL,geo=C.sq?new T.BoxGeometry(C.postR*2,h,C.postR*2):new T.CylinderGeometry(C.postR,C.postR*1.08,h,G===3?8:12);const m=new T.Mesh(geo,pm),post=new T.Group();post.position.set(sx*PX,FL,sz*PZ);m.position.y=h/2;m.castShadow=true;m.receiveShadow=true;post.add(m);CG.add(post);posts.push({sx,sz,post});
          if(G===3)for(let k=1;k<5;k++){const n=new T.Mesh(new T.TorusGeometry(C.postR*1.05,.06,6,12),M(new T.Color("#8a7444")));n.rotation.x=PI/2;n.position.y=k*h/5;post.add(n)}}   /* 竹節 */
        /* 簷下橫樑 */
        for(const sz of[-1,1]){const b=new T.Mesh(new T.BoxGeometry(PX*2+1,.5,.5),pm);b.position.set(0,EY,sz*PZ);edges.z[sz].add(b)}
        for(const sx of[-1,1]){const b=new T.Mesh(new T.BoxGeometry(.5,.5,PZ*2+1),pm);b.position.set(sx*PX,EY,0);edges.x[sx].add(b)}
        /* 篷頂（半透明＋墨線） */
        const rm=new T.MeshStandardMaterial({color:new T.Color(C.roof),roughness:.9,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}),ink=new T.LineBasicMaterial({color:0x2a2018,transparent:true,opacity:.85}),RF=[];
        const roof=(geo,pos,rot)=>{const m=new T.Mesh(geo,rm);m.position.set(...pos);if(rot)m.rotation.set(...rot);m.renderOrder=2;CG.add(m);RF.push(m);const e=new T.LineSegments(new T.EdgesGeometry(geo,25),ink);e.position.copy(m.position);e.rotation.copy(m.rotation);e.renderOrder=2;CG.add(e);RF.push(e);return m};
        const W2=PX+1.2,D2=PZ+1.2;
        if(G===1){const g=new T.CylinderGeometry(Math.SQRT1_2*.55,Math.SQRT1_2,1,4,1,false);g.rotateY(PI/4);g.scale(W2*2,3.2,D2*2);roof(g,[0,EY+1.7,0])}   /* 史學顧問 11/10：漢代斗帳是覆斗頂（四面斜收、上面平） */
        else if(G===2){const r=Math.hypot(W2,D2),g=new T.ConeGeometry(r,6,4,1,true);g.rotateY(PI/4);g.scale(W2/(r*Math.SQRT1_2),1,D2/(r*Math.SQRT1_2));roof(g,[0,EY+3.2,0]);
          for(const sx of[-1,1])for(const sz of[-1,1]){const t=new T.Mesh(new T.ConeGeometry(.35,1.6,8),M(new T.Color(C.trim)));t.position.set(sx*W2,EY-.6,sz*D2);t.rotation.x=PI;CG.add(t)}}
        /* 11/10 開發者 hspx「涼亭上面看起來怪怪的」：人字頂原本先放平再「繞垂直軸」轉（等於只是在水平面上歪一邊），兩片疊成蝴蝶結，墨線框還留在轉之前的位置；
           改成放平後繞前後方向（z 軸）往外側斜下，旋轉在 roof() 裡一次設好，墨線跟著同一個角度 */
        else if(G===3){const a=.32,L=W2/Math.cos(a);for(const sx of[-1,1])roof(new T.PlaneGeometry(L,D2*2),[sx*W2/2,EY+.4+Math.tan(a)*W2/2,0],[-PI/2,0,-sx*a,"ZXY"])}
        else if(G===4){const g=new T.SphereGeometry(1,24,8,0,TAU,0,PI/2);g.scale(W2*1.05,3.2,D2*1.05);roof(g,[0,EY+.2,0]);const band=new T.Mesh(new T.CylinderGeometry(1,1,1.1,32,1,true),new T.MeshStandardMaterial({color:new T.Color(C.trim),side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));band.scale.set(W2*1.05,1,D2*1.05);band.position.set(0,EY-.2,0);CG.add(band);RF.push(band)}
        else{const g=new T.CylinderGeometry(W2,W2,D2*2,24,1,true,-PI/2,PI);g.rotateX(PI/2);g.scale(1,.32,1);roof(g,[0,EY+.3,0])}
        /* 垂邊（簷下一圈短布） */
        const vs=M(new T.Color(C.trim),{roughness:.9,side:T.DoubleSide});
        for(const sz of[-1,1]){const v=new T.Mesh(new T.PlaneGeometry(W2*2,1.2),vs);v.position.set(0,EY-.5,sz*D2);edges.z[sz].add(v)}
        for(const sx of[-1,1]){const v=new T.Mesh(new T.PlaneGeometry(D2*2,1.2),vs);v.rotation.y=PI/2;v.position.set(sx*W2,EY-.5,0);edges.x[sx].add(v)}
        /* 布幔：左右、後面三面；晴天捲成一捆，下雨垂下一半 */
        const cm=new T.MeshStandardMaterial({color:new T.Color(C.cloth),roughness:.95,transparent:true,opacity:.88,side:T.DoubleSide,depthWrite:false}),CUR=[],CH=(EY-FL)*.48;
        const cur=(side,w,pos,ry)=>{const g=new T.PlaneGeometry(w,CH);g.translate(0,-CH/2,0);const m=new T.Mesh(g,cm);m.position.set(...pos);m.rotation.y=ry;m.scale.y=.04;side.add(m);
          const roll=new T.Mesh(new T.CylinderGeometry(.45,.45,w,10),M(new T.Color(C.cloth)));roll.rotation.z=PI/2;roll.rotation.y=ry;roll.position.set(pos[0],pos[1]-.4,pos[2]);side.add(roll);CUR.push({m,roll})};
        cur(edges.z[-1],PX*2,[0,EY-.9,-PZ-.05],0);cur(edges.x[-1],PZ*2,[-PX-.05,EY-.9,0],PI/2);cur(edges.x[1],PZ*2,[PX+.05,EY-.9,0],PI/2);
        sc.add(CG);
        CANO={x:PX*.9,z:PZ*.9,y:EY,rm,cm,ink,RF,CUR,down:0,want:0,wet:0,snow:0,c0:new T.Color(C.roof),
          tick(dt,cy){const above=cy>EY+1.5,op=above?.12:.9;rm.opacity+=(op-rm.opacity)*Math.min(1,dt*4);ink.opacity=above?0:.85;ink.visible=!above;   /* 俯視收掉屋脊墨線，篷面留一層淡影。 */cm.opacity=above?.6:.88;
            /* 旋轉到哪一側，就收起鏡頭與石桌之間的簷邊、布幔和角柱。 */
            const {x,z}=cam.position;
            for(const sign of[-1,1]){edges.x[sign].visible=sign*x<PX;edges.z[sign].visible=sign*z<PZ}
            for(const {sx,sz,post} of posts)post.visible=edges.x[sx].visible&&edges.z[sz].visible;
            if(this.want>this.down)this.down=Math.min(this.want,this.down+dt*2.4);else if(this.want<this.down)this.down=Math.max(this.want,this.down-dt*1.2);
            for(const c of CUR){c.m.scale.y=.04+.96*this.down;c.roll.visible=this.down<.15}
            const col=this.c0.clone();if(this.wet)col.multiplyScalar(1-.15*this.wet);if(this.snow)col.lerp(new T.Color(1,1,1),this.snow);rm.color.copy(col)}}}catch(e){console.warn(e)}
      /* 11/10 開發者「如果當時有下雨或下雪，對戰的時候也會出現，甚至讓畫面積雪」：開場問 App（07w7 window.XQ_PARKWX，跟渡口、棋鎮同一份天氣）這一朝現在下不下——
         雨＝斜斜的細雨絲落到石台、地面稍微變暗像濕了；雪＝雪花慢慢飄、左右晃，石台和外圍山坡從一層薄雪開始，下得越久積得越白（約兩分半到最厚）。
         手機減少動態效果＝只留積雪／濕地，不下粒子。雨隨鏡頭拉遠而擴散，近處靠深度遮擋，遠處受霧影響。 */
      try{const WI=typeof window.XQ_PARKWX==="function"&&!opt.indoor?window.XQ_PARKWX(EK):null;if(WI&&(WI.t==="rain"||WI.t==="snow")){
        const snow=WI.t==="snow",A=Math.max(.55,Math.min(1,WI.a||1)),RM=(()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}})();
        /* 意見回饋 878（開發者 11/12「下雨的範圍太小，不合理」）：原本只在石台中間 ±17 的方塊裡下，扣掉篷子底下只剩一小圈；改成鋪到石台外的山坡（±BX），
           雨滴可以在篷頂上方生成，碰到篷頂或山坡才重來，避免從遠處看見篷子上方整片天空留白。 */
        const BX=snow?(MOB?40:48):66,Y1=FL+(snow?24:82),N=RM?0:Math.round((snow?(MOB?2600:4200):(MOB?2100:3400))*A),objs=[];
        let rainScale=1,rainCeiling=Y1;
        const spot=(scale=1)=>{let x,z;const span=BX*scale*(!snow&&Math.random()<.8?.43:1);
          do{x=(Math.random()*2-1)*span;z=(Math.random()*2-1)*span}
          while(snow&&CANO&&Math.abs(x)<CANO.x&&Math.abs(z)<CANO.z);
          return[x,z,hillY(Math.hypot(x,z),TR,FL)]},GYS=new Float32Array(N);
        const rainFloor=(x,z,ground)=>CANO&&Math.abs(x)<CANO.x&&Math.abs(z)<CANO.z?Math.max(ground,CANO.y):ground;
        /* 雨絲的尾端沿落下方向延伸；風勢與線段的斜度使用同一組比率。 */
        const CL=EK==="classic",windX=CL?.09:.19,windZ=.065;
        const rainLength=new Float32Array(snow?0:N),rainDrift=new Float32Array(snow?0:N);
        const rainTail=(j,i,y)=>{const l=rainLength[i]*rainScale,w=rainDrift[i];pos[j+3]=pos[j]+l*windX*w;pos[j+4]=y+l;pos[j+5]=pos[j+2]+l*windZ*w};
        /* 拉遠時把已可見的雨場往外延伸，保持同一批雨滴的相對高度，避開固定生成面。 */
        const fitRain=()=>{const p=cam.position,next=Math.max(1,Math.hypot(p.x,p.y-FL,p.z)/52);
          if(Math.abs(next-rainScale)<.005)return;
          const ratio=next/rainScale,ceiling=FL+82*next;
          for(let i=0;i<N;i++){const j=i*6,h=GYS[i],u=(pos[j+1]-h)/(rainCeiling-h);
            pos[j]*=ratio;pos[j+2]*=ratio;
            const ground=GYS[i]=hillY(Math.hypot(pos[j],pos[j+2]),TR,FL);pos[j+1]=ground+u*(ceiling-ground)}
          rainScale=next;rainCeiling=ceiling};
        /* 地面：雪＝白色斑駁的積雪片（石台＋山坡各一層，跟著時間變厚）；雨＝一層淡淡的深色（濕地） */
        const blot=cv(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<snow*900+(1-snow)*140;i++){const x=Math.random()*w,y=Math.random()*h,r=snow?10+Math.random()*50:20+Math.random()*70,gr=g.createRadialGradient(x,y,0,x,y,r);
          gr.addColorStop(0,snow?`rgba(255,255,255,${.75+Math.random()*.25})`:`rgba(30,38,46,${.25+Math.random()*.25})`);gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}});
        blot.wrapS=blot.wrapT=T.RepeatWrapping;blot.repeat.set(3,3);
        const lay=(geo,y,rot)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:blot,color:snow?(CL?0xF3E8CC:0xffffff):0x223040,transparent:true,opacity:0,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
          if(rot)m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=1;sc.add(m);objs.push(m);return m};
        const L1=lay(new T.CircleGeometry(TR,64),FL+.015,true),L2=lay(hg,.02,false);L2.material.side=T.DoubleSide;
        let acc=snow?.4:.0,wet=0;
        /* 粒子：雨＝線段（每滴兩個點），雪＝圓點 */
        let pts=null,pos=null,vel=null;
        if(N){if(snow){const g=new T.BufferGeometry();pos=new Float32Array(N*3);vel=new Float32Array(N*2);for(let i=0;i<N;i++){const[x,z,gy]=spot();GYS[i]=gy;pos[i*3]=x;pos[i*3+1]=gy+Math.random()*(Y1-gy);pos[i*3+2]=z;vel[i*2]=1.6+Math.random()*1.4;vel[i*2+1]=Math.random()*TAU}
            g.setAttribute("position",new T.BufferAttribute(pos,3));const dot=CL?cv(64,64,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle="rgba(248,240,214,.95)";c.fillRect(16,22,32,22);c.strokeStyle="rgba(120,100,70,.5)";c.lineWidth=2;c.strokeRect(16,22,32,22)}):cv(64,64,(c,w,h)=>{const gr=c.createRadialGradient(32,32,0,32,32,30);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.5,"rgba(255,255,255,.75)");gr.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=gr;c.fillRect(0,0,w,h)});
            pts=new T.Points(g,new T.PointsMaterial({map:dot,size:MOB?.62:.5,sizeAttenuation:true,transparent:true,opacity:.95,depthWrite:false,fog:false}))}
          else{const g=new T.BufferGeometry(),rgba=new Float32Array(N*8);pos=new Float32Array(N*6);vel=new Float32Array(N);
            const cool=new T.Color(CL?0x454D58:0x748896),light=new T.Color(0xDCE7EB),tone=new T.Color();
            for(let i=0;i<N;i++){const[x,z,gy]=spot(),lo=rainFloor(x,z,gy),y=lo+Math.random()*(Y1-lo),j=i*6,k=i*8,strength=Math.random();
              GYS[i]=gy;pos[j]=x;pos[j+1]=y;pos[j+2]=z;vel[i]=16+strength*14;rainLength[i]=.45+strength*strength*1.65;rainDrift[i]=.65+Math.random()*.7;
              rainTail(j,i,y);tone.copy(cool).lerp(light,Math.random()*.8);
              const a=(.14+strength*.36)*A;
              rgba.set([tone.r,tone.g,tone.b,a,tone.r,tone.g,tone.b,a*.045],k)}
            g.setAttribute("position",new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute("color",new T.BufferAttribute(rgba,4));
            pts=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:true,toneMapped:false}));pts.name="park-rain"}
          pts.frustumCulled=false;pts.renderOrder=3;sc.add(pts);objs.push(pts)}
        let wt=0;WX={tick(dt,now){wt+=dt;if(snow){acc=Math.min(.9,acc+dt*.006*A);L1.material.opacity=acc;L2.material.opacity=acc*.92;if(CANO)CANO.snow=Math.min(.85,acc)}else{wet=Math.min(.32,wet+dt*.08);L1.material.opacity=wet;L2.material.opacity=wet*.8;if(CANO){CANO.wet=Math.min(1,wet/.32);if(wt>1)CANO.want=1}}
          if(!pts)return;const p=pts.geometry.attributes.position;
          if(snow){for(let i=0;i<N;i++){const j=i*3;pos[j+1]-=vel[i*2]*dt;pos[j]+=Math.sin(now/900+vel[i*2+1])*dt*.6;if(pos[j+1]<GYS[i]||CANO&&pos[j+1]<CANO.y&&Math.abs(pos[j])<CANO.x&&Math.abs(pos[j+2])<CANO.z){const[x,z,gy]=spot();GYS[i]=gy;pos[j]=x;pos[j+1]=Y1;pos[j+2]=z}}}
          else{fitRain();for(let i=0;i<N;i++){const j=i*6,d=vel[i]*dt*rainScale,w=rainDrift[i];pos[j+1]-=d;pos[j]-=d*windX*w;pos[j+2]-=d*windZ*w;
            if(pos[j+1]<rainFloor(pos[j],pos[j+2],GYS[i])){const[x,z,gy]=spot(rainScale);GYS[i]=gy;pos[j]=x;pos[j+1]=rainCeiling;pos[j+2]=z}
            rainTail(j,i,pos[j+1])}}
          p.needsUpdate=true},
          dispose(){for(const o of objs){try{sc.remove(o);o.geometry!==hg&&o.geometry.dispose();o.material.dispose()}catch(e){}}}}}}catch(e){console.warn(e)}
      /* 開發者 11/4：石台底下鋪一張「當朝代的中國大地圖」（Gemini 水墨古地圖，有疆界和地名），畫面拉遠就看得到；地圖載好就換掉山坡，載不到就留著山坡 */
      /* 意見回饋 647（開發者 11/6 選「在現有手繪地圖上描邊」）：地圖上疊一層「最鼎盛時期的疆域」（半透明色塊＋粗邊界，左上角可開關、附圖例），
         地名也改由這裡寫上去（主要的一直顯示，次要的拉近才顯示、字小一點）；資料在 data/eramap/realms.json、labels.json（由 xiangqi-db/tools/eramap_geo.py 從經緯度換算） */
      const eraOverlay=base=>{Promise.all(["realms","labels"].map(f=>fetch("data/eramap/"+f+".json").then(r=>r.ok?r.json():null).catch(()=>null))).then(([RJ,LJ])=>{if(!el.isConnected)return;
        const RE=RJ&&RJ[EK],LB=LJ&&Array.isArray(LJ[EK])?LJ[EK]:null,S=MOB?1024:2048,k=S/2048,FF='"XQ twkai","KaiTi","STKaiti","DFKai-SB","BiauKai",serif';
        const mk=()=>{const c=document.createElement("canvas");c.width=c.height=S;return c};
        /* 跟地圖本身一樣，外圈（圓盤半徑 78% 以外）慢慢淡掉 */
        const fadeC=g=>{const gr=g.createRadialGradient(S/2,S/2,S/2*.78,S/2,S/2,S/2);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(.5,"rgba(0,0,0,.5)");gr.addColorStop(1,"rgba(0,0,0,0)");g.globalCompositeOperation="destination-in";g.fillStyle=gr;g.fillRect(0,0,S,S);g.globalCompositeOperation="source-over"};
        const add=(c,ro,kind)=>{const t=srgb(new T.CanvasTexture(c));t.anisotropy=4;const m=new T.Mesh(base.geometry,new T.MeshStandardMaterial({map:t,transparent:true,roughness:1,metalness:0,depthWrite:false}));
          m.rotation.x=-PI/2;m.position.y=base.position.y+.004*ro;m.renderOrder=-.2+.01*ro;m.receiveShadow=true;m.visible=false;m.material.opacity=0;sc.add(m);MAPO.push({m,k:kind});MAPOK=""};
        if(RE&&Array.isArray(RE.realms)){const c=mk(),g=c.getContext("2d"),P=v=>v*S/100;g.lineJoin="round";g.lineCap="round";
          const path=p=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(P(x),P(y)):g.moveTo(P(x),P(y)));g.closePath()};
          for(const r of RE.realms)for(const p of r.p){path(p);g.globalAlpha=r.d?.16:.24;g.fillStyle=r.c;g.fill()}
          for(const r of RE.realms)for(const p of r.p){path(p);if(r.d){g.setLineDash([S/90,S/160]);g.lineWidth=Math.max(2,S/300);g.strokeStyle=r.c;g.globalAlpha=.9;g.stroke();g.setLineDash([])}
            else{g.globalAlpha=.75;g.lineWidth=Math.max(4,S/115);g.strokeStyle="#FAF4E6";g.stroke();g.globalAlpha=.95;g.lineWidth=Math.max(2,S/260);g.strokeStyle=r.c;g.stroke()}}
          /* 11/10 經典園子（Gemini 69 方案 3＋1）：realms.json 的 classic 改放 stars（北斗七星）和 lines（連線），不畫疆域；
             end＝終章「千秋歸位」完成才亮的星（開陽、搖光），問 App 的 window.XQ_FINALE()；
             開發者 11/13（iPhone）「七星只標了開陽、搖光」：前五顆的名字原本只靠石桌往事的路線那層寫，平常下棋沒有路線就沒名字；改成這裡七顆都寫（亮的深金褐、沒亮的淡灰），
             路線那層遇到這裡已經寫過的星名就不再重寫（陣法關掉時才由路線那層補寫），RE._nm＝這裡寫過的名字 */
          /* 11/13 開發者選「解開陣眼題才亮」：前五顆不再一開始就亮，問 App 的 window.XQ_NORTH_LIT()（解開的陣眼星名）；舊版 App 沒有這個函式就照舊全亮 */
          if(Array.isArray(RE.stars)){let fin=false,lit=null;try{fin=typeof window.XQ_FINALE==="function"&&!!window.XQ_FINALE()}catch(e){}try{if(typeof window.XQ_NORTH_LIT==="function")lit=new Set(window.XQ_NORTH_LIT()||[])}catch(e){}
            const ST=RE.stars,on=q=>q.end?fin:(!lit||lit.has(q.n)),Q=i=>[P(ST[i].x),P(ST[i].y)],R0=S/75;RE._nm=new Set(ST.map(q=>q.n));
            for(const[a,b]of RE.lines||[]){const A=Q(a),B=Q(b),lit=on(ST[a])&&on(ST[b]);g.globalAlpha=lit?.85:.8;g.strokeStyle=lit?"#E2B64A":"#8C7A5E";g.lineWidth=lit?Math.max(2,S/300):Math.max(3,S/220);   /* hspx 開發者 11/12「沒連到嗎？」：還沒亮的玉衡→開陽→搖光原本淡灰 .35，灰石面上看不見，像斷掉；改成看得見的棕灰虛線 */
              g.setLineDash(lit?[]:[S/110,S/140]);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke()}g.setLineDash([]);
            for(const q of ST){const X=P(q.x),Y=P(q.y),lit=on(q),gr=g.createRadialGradient(X,Y,0,X,Y,R0*2.8);gr.addColorStop(0,lit?"rgba(255,228,140,.95)":"rgba(210,205,195,.55)");gr.addColorStop(1,"rgba(255,228,140,0)");
              g.globalAlpha=1;g.fillStyle=gr;g.beginPath();g.arc(X,Y,R0*2.8,0,2*PI);g.fill();g.fillStyle=lit?"#FFF4CC":"#A89C86";g.beginPath();g.arc(X,Y,R0*.6,0,2*PI);g.fill();if(!lit){g.strokeStyle="#8C7A5E";g.lineWidth=Math.max(3,S/240);g.beginPath();g.arc(X,Y,R0*1.25,0,2*PI);g.stroke()}   /* 還沒亮的星也畫一圈空心圓（跟前五顆路線層的圓圈對應），看得出星位 */
              {const sz=Math.round(50*k);g.font=sz+"px "+FF;g.textAlign="center";g.textBaseline="middle";g.lineWidth=Math.max(3,sz/4.5);g.strokeStyle="rgba(250,244,230,.92)";g.strokeText(q.n,X,Y-R0*1.6-sz*.5);g.fillStyle=lit?"#7A4A0A":"#8C857A";g.fillText(q.n,X,Y-R0*1.6-sz*.5)}}}
          g.globalAlpha=1;fadeC(g);add(c,1,"r");
          /* 左上角：疆域開關＋圖例（拉遠看到地圖時才出現） */
          const pn=document.createElement("div");pn.style.cssText="position:absolute;left:8px;top:8px;z-index:3;display:none;max-width:64%;font:600 12px/1.4 system-ui,sans-serif;color:#3a2a1c";
          const bt=document.createElement("button");bt.type="button";bt.style.cssText="border-radius:99px;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.86);color:#3a2a1c;font:700 13px/1 system-ui,sans-serif;padding:7px 12px;box-shadow:0 1px 4px rgba(0,0,0,.2);cursor:pointer";
          const lg=document.createElement("div");lg.style.cssText="margin-top:6px;background:rgba(250,244,230,.9);border:1px solid rgba(120,90,60,.45);border-radius:10px;padding:5px 9px";
          {const h=document.createElement("div");h.style.cssText="font-weight:800;margin-bottom:2px";h.textContent=RE.title||"最鼎盛時的疆域";lg.append(h)}
          for(const it of RE.legend||[]){const row=document.createElement("div");row.style.cssText="display:flex;align-items:center;gap:6px";const sw=document.createElement("span");
            sw.style.cssText=`flex:none;width:14px;height:10px;border-radius:2px;background:${it.c}55;border:2px ${it.d?"dashed":"solid"} ${it.c}`;const tx=document.createElement("span");tx.textContent=it.g;row.append(sw,tx);lg.append(row)}
          const sync=()=>{bt.textContent=(RE.btn||"疆域")+(RON?"：開":"：關");bt.setAttribute("aria-pressed",RON?"true":"false");lg.style.display=RON?"block":"none";MAPOK=""};
          for(const ev of["pointerdown","pointerup"])pn.addEventListener(ev,e=>e.stopPropagation());
          bt.onclick=e=>{e.stopPropagation();RON=!RON;try{localStorage.setItem("m_eramapRealm",JSON.stringify(RON))}catch(_){}sync();if(RTF)RTF()};
          sync();pn.append(bt,lg);el.append(pn);MAPP=pn}
        if(LB){const ST={n:[92,66,"#961A12"],c:[66,48,"#241A10"],r:[60,46,"#284E68"],s:[58,46,"#463220"]};
          const draw=minor=>{const c=mk(),g=c.getContext("2d");g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
            for(const l of LB){const[nm,x,y,ty,rk,tx,tyy,hid]=l;if((rk===2)!==minor)continue;const st=ST[ty]||ST.c,sz=(rk===1?st[0]:st[1])*k,X=x*S/100,Y=y*S/100;
              if((ty==="c"||ty==="s")&&!hid){const rd=Math.max(2,(rk===1?9:7)*k);g.fillStyle=st[2];g.strokeStyle="#F6EEDC";g.lineWidth=Math.max(1,rd/2.5);g.beginPath();
                if(ty==="c")g.arc(X,Y,rd,0,2*PI);else{g.moveTo(X,Y-rd*1.3);g.lineTo(X-rd*1.2,Y+rd);g.lineTo(X+rd*1.2,Y+rd);g.closePath()}g.fill();g.stroke()}
              const txt=ty==="n"&&nm.length<=2?[...nm].join(" "):nm,TX=(tx!=null?tx:x)*S/100,TY=(tyy!=null?tyy:y)*S/100;
              g.font=`${Math.round(sz)}px ${FF}`;g.lineWidth=Math.max(3,sz/4.5);g.strokeStyle="#F6EEDC";g.strokeText(txt,TX,TY);g.fillStyle=st[2];g.fillText(txt,TX,TY)}
            fadeC(g);return c};
          const go=()=>{if(el.isConnected){add(draw(false),2,"l");add(draw(true),3,"m")}};
          /* 字型（全字庫正楷體子集）載好再寫，最多等 2.5 秒，等不到就用系統的楷體 */
          (document.fonts&&document.fonts.load?Promise.race([document.fonts.load('48px "XQ twkai"',LB.map(l=>l[0]).join("")),new Promise(r=>setTimeout(r,2500))]):Promise.resolve()).then(go,go)}
        /* 意見回饋 658（B 輿圖遊歷）：石桌往事的園子裡，App（07e-garden2.js 的 window.XQ_MAPROUTE）給這個朝代的路線，畫在地名上面一層：
           虛線是還沒走的路、紅線是走過的、整條走完變金線；下一站畫一圈發亮的光暈；地圖原本沒有的地名（t）自己寫上。key 變了才重畫（下面 placeCam 每 0.8 秒問一次） */
        RTF=()=>{let R=null;try{R=window.XQ_MAPROUTE?window.XQ_MAPROUTE(EK):null}catch(e){}const NM=RE&&RE._nm,key=(R&&R.key||"")+(NM?"|"+!!RON:"");if(key===RTK)return;RTK=key;
          for(let i=MAPO.length-1;i>=0;i--)if(MAPO[i].k==="t"){const m=MAPO[i].m;sc.remove(m);if(m.material.map)m.material.map.dispose();m.material.dispose();MAPO.splice(i,1)}
          RTS=null;MAPOK="";if(!R||!Array.isArray(R.s)||R.s.length<2){if(RTP)RTP.style.display="none";return}
          const c=mk(),g=c.getContext("2d"),P=v=>v*S/100,pt=R.s.map(q=>[P(q.x),P(q.y)]),L=pt.length-1,n=Math.min(R.n|0,L+1),rd=S/105;
          const line=(a,b)=>{g.beginPath();g.moveTo(pt[a][0],pt[a][1]);for(let i=a+1;i<=b;i++)g.lineTo(pt[i][0],pt[i][1]);g.stroke()};g.lineJoin="round";g.lineCap="round";
          if(R.all){g.strokeStyle="rgba(255,248,225,.9)";g.lineWidth=S/95;line(0,L);g.strokeStyle="#D4A017";g.lineWidth=S/170;line(0,L)}
          else{g.setLineDash([S/70,S/120]);g.strokeStyle="rgba(122,74,42,.8)";g.lineWidth=S/320;line(0,L);g.setLineDash([]);if(n>1){g.strokeStyle="rgba(255,248,225,.85)";g.lineWidth=S/150;line(0,n-1);g.strokeStyle="#B0281E";g.lineWidth=S/260;line(0,n-1)}}
          R.s.forEach((q,i)=>{const[x,y]=pt[i];
            if(q.st===2){const gr=g.createRadialGradient(x,y,0,x,y,rd*4.2);gr.addColorStop(0,"rgba(255,214,90,.95)");gr.addColorStop(.45,"rgba(255,196,60,.55)");gr.addColorStop(1,"rgba(255,196,60,0)");g.fillStyle=gr;g.beginPath();g.arc(x,y,rd*4.2,0,2*PI);g.fill()}
            g.beginPath();g.arc(x,y,rd,0,2*PI);g.fillStyle=R.all?"#D4A017":q.st===1?"#B0281E":q.st===2?"#FFF3C4":"#FAF4E6";g.fill();g.lineWidth=Math.max(2,rd/2.6);g.strokeStyle=q.st===2?"#C8961E":q.st===1||R.all?"#FAF4E6":"#7A4A2A";g.stroke();
            if(q.t&&!(NM&&RON&&NM.has(q.t))){const sz=Math.round(50*k);g.font=sz+"px "+FF;g.textAlign="center";g.textBaseline="middle";g.lineWidth=Math.max(3,sz/4.5);g.strokeStyle="#F6EEDC";g.strokeText(q.t,x,y-rd-sz*.75);g.fillStyle="#3A2414";g.fillText(q.t,x,y-rd-sz*.75)}});
          add(c,4,"t");RTS=R.s.map(q=>[q.nm,q.x,q.y]);
          if(!RTP){RTP=document.createElement("div");RTP.style.cssText="position:absolute;left:8px;bottom:8px;z-index:3;display:none;max-width:calc(100% - 70px);font:700 12.5px/1.45 system-ui,sans-serif;color:#3a2a1c;background:rgba(255,246,214,.92);border:1px solid #C8961E;border-radius:10px;padding:5px 9px;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,.2)";el.append(RTP)}
          RTP.textContent=R.tip||""};
        RTF()})};
      const ms=artSrc("data/eramap/"+EK+(MOB?"_m":"")+".webp"),mp=()=>{const im=imgCache[ms];if(!im||!im.naturalWidth||!el.isConnected)return;
        const t=srgb(new T.Texture(im));t.anisotropy=4;t.needsUpdate=true;
        const map=new T.Mesh(new T.CircleGeometry(ERAMAP_R,96),new T.MeshStandardMaterial({map:t,transparent:true,roughness:1,metalness:0,depthWrite:false}));
        map.rotation.x=-PI/2;map.position.y=FL-.08;map.receiveShadow=true;map.renderOrder=-.2;sc.add(map);
        /* 意見回饋 525：地圖平鋪在石台高度會蓋住長卷下半部（城、塔、蒙古包都在那裡）；平常照舊是山坡＋長卷，鏡頭拉遠時地圖才浮現、山坡才收掉 */
        MAPM=map;HILL=hill;map.material.opacity=0;map.visible=false;lastKf=-1;
        /* 意見回饋 517：拉遠看地圖時，地圖上的地名點得到（data/eramap/labels.json 的位置，介紹在 App 的 places.json） */
        fetch("data/eramap/labels.json").then(r=>r.ok?r.json():null).then(L=>{if(L&&Array.isArray(L[EK]))MAPL=L[EK]}).catch(()=>{});eraOverlay(map)};
      if(!opt.indoor&&loadImg(ms,mp))setTimeout(mp,0)}   /* hspx（開發者 11/12）：室內拉遠不浮出朝代大地圖，木地板一直在 */
    /* 12/20 Astra ASTRA-SALON-13 十三棋席：只有首頁畫風＝寫實（realPark）才建，貼圖讀 data/park3d-real/<朝>/ 的 12 張。
       黑洞巨盤、室內、橋上、星空／黑洞環景、沒有這一朝設計的，一律照原本 buildFurn；預設「目前」時 salon＝null，下面每一處都走原本那條路。
       缺圖：家具材質留實色、棋盤照原本 drawBoard、樹退 data/park3d/<朝>/ 原圖（見 XQRealSalon.create 結尾的 load） */
    const useSalon=!!(realPark&&!GIANT&&!opt.indoor&&!opt.bridge&&!parkSkyBg(opt.bg)&&window.XQRealSalon?.designs[EK]);
    {/* 意見回饋 406：平台邊的石欄杆跟著地面抬高後幾乎跟桌面一樣高，降成約 20 公分的矮欄；421：矮欄＋36 根望柱從桌邊看過去還是一整圈牆（像一座高石台的邊、又剛好擋在山水前面），
       改成貼地的一圈石砌收邊（約 7 公分），只留平台的邊線，不擋遠景 */
      /* hspx（開發者 11/12）：室內是一整片木地板，不放石砌收邊 */
      if(!opt.indoor&&!useSalon){const curb=new T.Mesh(new T.CylinderGeometry(TR-.15,TR-.15,.45,96,1,true),stone2);curb.material.side=T.DoubleSide;curb.position.y=FL+.22;sc.add(curb);
      const lip=new T.Mesh(new T.TorusGeometry(TR-.3,.22,5,128),stone);lip.rotation.x=PI/2;lip.position.y=FL+.42;sc.add(lip)}}
    // 朝代家具（桌、長椅、凳子、燈）：見 buildFurn；桌面頂面 y=0，長椅座面高度 SY
    /* 意見回饋 406：椅面抬高到桌面下約 30 公分（真實的桌椅落差），人坐著露出比較多身體，桌子看起來才矮 */
    const BZ=-12.6,SY=(window.__SY||-2.7),BL=13,iron=M(0x2A2620,{roughness:.45,metalness:.6});
    const infos=[];   // 意見回饋 240：點得到、會跳說明的物件
    const bills=[];   // 意見回饋 375：鏡頭可以繞著桌子轉，貼圖（道具、座椅）每一格都轉向鏡頭
    const fades=[];   /* 意見回饋 421：轉頭時剛好擋在畫面正中間、桌子後面的樹，淡成水墨的薄影，讓遠景透出來 */
    // ASTRA-SALON-13：材質隨本局釋放。載入中保留棋盤與實色家具。
    let salon=null,updateBoard=null;
    let RFLIP=false;const RIVIM={};
    /* 12/20 寫實棋席的楚河漢界沿用平面棋盤的朝代字圖、字形（06-cpu.js parkLook0 的 riverOf＝parkRiver）；圖載好重畫棋盤，翻面（RFLIP）照平面規則 */
    const salonRiver=()=>{let r=null;try{r=LOOK&&typeof LOOK.riverOf==="function"?LOOK.riverOf(EK,RFLIP):null}catch(e){}if(!r||!r.src)return r;
      let im=RIVIM[r.src];if(!im){im=RIVIM[r.src]=new Image();im.decoding="async";im.onload=()=>updateBoard?.();im.src=r.src}return{...r,im}};
    if(useSalon){
      const load=(src,ok,err)=>{const im=new Image();im.decoding="async";im.onload=()=>ok(im);im.onerror=()=>err&&err();im.src=src};
      salon=window.XQRealSalon.create({T,Kit,sc,era:EK,FL,SY,BZ,TR,infos,bills,fades,load,onBoard:()=>updateBoard?.()})
    }
    const furn=buildFurn(EK,E,{sc,M,GY,FL,TR,SY,BZ,BL,stone,stone2,iron,infos,bills,fades,salon,bridge:!!opt.bridge,indoor:!!opt.indoor,giant:!!opt.giant,sky:parkSkyBg(opt.bg)});
    // 木棋盤嵌在桌上：深色實木框，和灰色石桌對比清楚
    const wood=salon?salon.wood:M(furn.frame,{roughness:.55}),GWB=[mesh(new T.BoxGeometry(BW+.5,.6,BH+.5),wood,[0,.24,0]),mesh(new T.BoxGeometry(BW+.62,.08,BH+.62),wood,[0,-.0,0])];   // 厚木棋盤＋底座線腳（意見回饋 215）
    const drawLocalBoard=(g,w,h,ready)=>{
      if(salon?.boardImage&&!LOOK?.hc&&!LOOK?.hi&&!LOOK?.cb){
        let theme;try{theme=JSON.parse(localStorage.getItem("m_boardTheme"))}catch(e){}
        /* 12/20 #842 驗收：經典站選「跟著朝代」時，LOOK.img 是 06-cpu parkLook 用棋盤風格畫的 SVG（data:image/svg+xml），原本不收，掉回舊棋盤、河界固定寫四字不翻面。
           這種 SVG 是同一個棋盤風格（auto／wood3d）產生的，一起放行；其他 data: 圖片、網址照舊走原本棋盤 */
        if((!theme||theme==="auto"||theme==="wood3d")&&(!LOOK?.img||/^data\/(boards|pset)\//.test(LOOK.img)||/^data:image\/svg\+xml/.test(LOOK.img))){window.XQRealSalon.board(g,w,h,salon.boardImage,salonRiver());return}
      }
      drawBoard(g,w,h,ready)
    };
    updateBoard=()=>{if(!updateBoard)return;const c=btex.image;drawLocalBoard(c.getContext("2d"),c.width,c.height,null);btex.needsUpdate=true};
    const btex=boardTex(updateBoard,drawLocalBoard);const bplane=new T.Mesh(new T.PlaneGeometry(BW,BH),new T.MeshStandardMaterial({map:btex,roughness:.6}));bplane.rotation.x=-PI/2;bplane.position.y=TOP-.02+.03;bplane.receiveShadow=true;sc.add(bplane);
    /* 棋盤底下的鏡像（說明在 gntMirror）：MG＝照 y＝.25（MY）上下鏡像的群組；BU＝盤底那面星盤（UV 左右反過來，從底下看字是正的） */
    let MG=null,BU=null,BFR=null,BGL=null,BRV=null;if(GIANT){MG=new T.Group();MG.scale.y=-1;MG.position.y=2*.25;MG.userData.giant=1;const ug=bplane.geometry.clone(),uv=ug.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
      BU=new T.Mesh(ug,bplane.material);BU.rotation.x=-PI/2;BU.position.y=bplane.position.y;MG.add(BU);sc.add(MG);
      /* 半透明星石盤（開發者 11/12 選）：盤面 55% 不透明、不寫深度；厚木框藏起來，改成四邊發光細框（上下兩圈＋四根角柱） */
      const bm=bplane.material;bm.transparent=true;bm.opacity=.55;bm.depthWrite=false;bm.side=T.FrontSide;bm.needsUpdate=true;GWB.forEach(m=>{m.visible=false;m.userData.gntHide=1});
      const hx=BW/2,hz=BH/2,yt=TOP+.012,yb=2*.25-yt,V=[];for(const y of[yt,yb]){V.push(-hx,y,-hz,hx,y,-hz, hx,y,-hz,hx,y,hz, hx,y,hz,-hx,y,hz, -hx,y,hz,-hx,y,-hz)}for(const[x,z]of[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]])V.push(x,yt,z,x,yb,z);
      const fg=new T.BufferGeometry();fg.setAttribute("position",new T.Float32BufferAttribute(V,3));BFR=new T.LineSegments(fg,new T.LineBasicMaterial({color:0xFFD98A,transparent:true,opacity:.85,toneMapped:false}));BFR.userData.giant=1;sc.add(BFR);
      /* hspx 開發者 11/12「修正鏡像的那一面，棋盤上的線也要標誌」：盤底那面（BU）只朝下看得到，從上面、平視都背對鏡頭，倒影角色腳下沒有線。
         另外在盤底高度畫一組淡金格線（跟正面格線同色 #d8c897；9 直 10 橫、楚河處斷開、兩個九宮斜線），兩面都看得見；用格距 1 建、每幀照 GS 縮放（gntMirror 開頭） */
      const GLV=[],gy=2*.25-bplane.position.y-.004,seg=(a,b,c,d)=>GLV.push(a-4,gy,b-4.5,c-4,gy,d-4.5);for(let r=0;r<10;r++)seg(0,r,8,r);for(let c=0;c<9;c++){if(c===0||c===8)seg(c,0,c,9);else{seg(c,0,c,4);seg(c,5,c,9)}}seg(3,0,5,2);seg(5,0,3,2);seg(3,7,5,9);seg(5,7,3,9);
      const gg=new T.BufferGeometry();gg.setAttribute("position",new T.Float32BufferAttribute(GLV,3));BGL=new T.LineSegments(gg,new T.LineBasicMaterial({color:0xD8C897,transparent:true,opacity:.8,toneMapped:false}));BGL.scale.set(GS,1,GS);BGL.userData.giant=1;sc.add(BGL);
      /* hspx 開發者 11/13「棋盤鏡像面的楚河漢界也要補上去」：楚河漢界是畫在正面貼圖裡（drawRiver），盤底那面 BU 朝下、從上面看是背面，鏡像面就只剩 BGL 格線。
         在格線同高度（略低一點，格線畫在上面）再鋪一面朝上的「河界層」BRV：透明貼圖上只畫星河長條＋楚河漢界金字（同一支 drawRiver，字從上面看是正的），
         只朝上（FrontSide）：從上面、平視看得到；按 ⇅ 鑽到底下時自動被剔除，不跟 BU 的正字疊在一起 */
      const rtex=cv(MOB?1040:1560,MOB?1140:1710,(g,w,h)=>drawRiver(g,w,h,()=>{try{const c=rtex.image,x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);drawRiver(x,c.width,c.height,null);rtex.needsUpdate=true}catch(e){}}));
      BRV=new T.Mesh(new T.PlaneGeometry(BW,BH),new T.MeshBasicMaterial({map:rtex,transparent:true,opacity:.95,depthWrite:false,toneMapped:false,side:T.FrontSide}));BRV.rotation.x=-PI/2;BRV.position.y=gy-.003;BRV.scale.set(GS,GS,1);BRV.userData.giant=1;sc.add(BRV);   /* 意見回饋 897：鏡像面的河界原本不透明度 .75，隔著半透明的盤面更淡；提到 .95 */
      /* 意見回饋 897「上下兩邊都是完美鏡像對稱」：按 ⇅ 鑽到底下時看到的是盤底那面 BU，它跟正面同一個會受光的材質，而燈都在上面，
         所以底下那面整片偏暗、楚河漢界幾乎看不到。在 BU 外側再貼一層不受光的河界 BRD（跟 BRV 同一張貼圖、用 BU 那份左右反過來的 UV，從底下看字是正的）。
         掛在 BU 底下：BU 藏它就藏、BU 縮放它就跟著縮放，三次繪製的順序都不用改；renderOrder 1＝畫在 BU 之後，才不會被那層暗色蓋掉 */
      const BRD=new T.Mesh(ug,new T.MeshBasicMaterial({map:rtex,transparent:true,opacity:.8,depthWrite:false,toneMapped:false,side:T.FrontSide}));BRD.position.z=.006;BRD.renderOrder=1;BU.add(BRD);
      /* 同一則回饋：BU 本身也換成自己的材質（從正面那份複製，半透明、不寫深度都一樣），多加同一張星盤貼圖的自發光，
         燈照不到的底面才看得到星雲、花邊、兵炮位記號，亮度實測調到跟正面差不多（.85）。只朝下那面看得到，從上面、平視的畫面不變 */
      const um=bm.clone();um.emissive=new T.Color(0xffffff);um.emissiveMap=btex;um.emissiveIntensity=.85;BU.material=um}
    const gsBoard=()=>{bplane.scale.set(GS,GS,1);if(BU)BU.scale.set(GS,GS,1);if(BRV)BRV.scale.set(GS,GS,1);if(BFR)BFR.scale.set(GS,1,GS);GWB.forEach(m=>m.scale.set(GS,1,GS))};if(GIANT)gsBoard();   /* 黑洞巨盤：棋盤、木框照格距倍率放大 */
    // 茶杯：Pikafish（對面）一杯、我一杯（意見回饋 215）
    const teaCup=(x,z)=>{const cup=new T.Group();cup.position.set(x,0,z);sc.add(cup);const por=M(0xF4F1EA,{roughness:.25}),blue=M(0x2D5DA8,{roughness:.3});const a=new T.Mesh(new T.CylinderGeometry(.75,.75,.08,32),por);a.position.y=.04;cup.add(a);
      const b=new T.Mesh(new T.CylinderGeometry(.5,.36,.7,32,1,true),por);b.position.y=.43;b.material.side=T.DoubleSide;cup.add(b);const band=new T.Mesh(new T.CylinderGeometry(.505,.47,.12,32,1,true),blue);band.position.y=.6;cup.add(band);
      const tea=new T.Mesh(new T.CircleGeometry(.47,32),M(0x9C6B1E,{roughness:.1}));tea.rotation.x=-PI/2;tea.position.y=.66;cup.add(tea);cup.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.info="cup";infos.push(o)}});return cup};   /* 意見回饋 348：3D 茶杯也點得到 */
    if(!salon){teaCup(0,-6.85);teaCup(.4,7.0)}   // 意見回饋 219：Pikafish 的茶在它面前正中間、我的茶在我面前正中間
    // 平台上的樹（依朝代：松、柳、竹）：水墨畫的看板（兩種筆法輪流），放在兩側，轉頭時當前景框；不投影（畫是平的，影子會穿幫）
    if(!PROP_IMG[EK]&&!opt.bridge&&!opt.indoor&&!GIANT){const seat=new T.Vector3(0,16,9.2),barkM=M(0xffffff,{map:barkTex(E,E.tree),roughness:.95}),folM=new T.MeshBasicMaterial({map:foliageTex(E,E.tree,EK.length*131+7),transparent:true,alphaTest:.02,depthWrite:false,side:T.DoubleSide,toneMapped:false});
      // 位置（意見回饋 233）：放在平台邊、斜後方，當轉頭時畫面的框，不再一棵大樹擋住整個側面
      [[-14.8,-13.2,.95,11],[17.8,-8.2,.9,29],[-19.2,3.2,.72,53]].forEach(([x,z,k,sd])=>sc.add(inkTree3D(E,E.tree,EK.length*97+sd,new T.Vector3(x,GY,z),seat,k,barkM,folM)))}
    // 落葉（朝代色系的花瓣／葉子），在畫面外圍飄
    const falling=[];{const lg=new T.PlaneGeometry(.5,.34),cols=[E.acc2,0xD9A548,0xC98A3A];for(let i=0;i<(opt.indoor?0:8);i++){const l=new T.Mesh(lg,new T.MeshStandardMaterial({color:new T.Color(cols[i%3]),side:T.DoubleSide,roughness:1}));
      l.userData={x:(Math.random()-.5)*40,z:-12-Math.random()*20,y:Math.random()*30,s:.6+Math.random()*.8,ph:Math.random()*TAU};sc.add(l);falling.push(l)}}

    /* 開發者 11/8（畫風盤點第 3 條：園子的道具、地面是寫實貼圖，跟水墨小人、水墨長卷打架）：園子也套小人那套水墨材質（A 版）。
       跟著小人的 toon3d 設定走（小人水墨關掉，園子也一起關）；localStorage 的 m_parkToon 設成 "off" 可以只關園子。
       ‧立體道具（桌、凳、長榻、燈、火盆、茶杯、樹幹、石欄）：明暗照場景的光（影子還在），但只分三階，最亮那階就是貼圖原色；外面加 bot3d 的墨線外殼。
         雙面的薄片（落葉、欄邊）不加外殼，從背面看才不會多一片黑影；外殼深度往後退 0.3（凹處不冒線）
       ‧手繪立牌（燈籠、樹、長榻圖）：沿著去背的邊描一圈約 1.6 像素的墨線（要 WebGL2）；
         判斷「邊」要用貼圖本身的透明度，不能用乘過材質透明度的值（意見回饋 753：擋在畫面中間的樹會淡到 0.28，之前整棵被當成「邊」塗成黑剪影），墨線也跟著樹一起淡
       ‧地面：飽和度減半、乘上淡淡的紙紋（跟著地面不跟著鏡頭），石台外緣往宣紙色暈白（11/10：只暈石台邊那一圈，外面的山坡不再整片漂成土黃）
       ‧棋盤（木框、盤面）、棋子、小人、天空、長卷、地圖都不動；棋子和小人在這之後才加進場景，本來就不在範圍裡 */
    const PT={roots:sc.children.slice(),M0:new WeakMap(),C:new WeakMap(),st:new WeakMap(),inst:new WeakSet(),u:{value:0},on:null};
    const PT_L="vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;";
    const PT_N="float xqH(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}\nfloat xqN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(xqH(i),xqH(i+vec2(1.,0.)),f.x),mix(xqH(i+vec2(0.,1.)),xqH(i+vec2(1.,1.)),f.x),f.y);}\n";
    const ptOn=()=>{let v="a",p="";try{v=window.XQTOON?window.XQTOON():JSON.parse(localStorage.getItem("m_toon3d")||'"a"')}catch(e){}try{p=JSON.parse(localStorage.getItem("m_parkToon")||'""')}catch(e){}return !!v&&p!=="off"};
    function ptMat(o){let m=PT.C.get(o);if(m)return m;
      m=new T.MeshLambertMaterial({map:o.map||null,color:o.color&&o.toneMapped!==false?o.color.clone():new T.Color(1,1,1),   /* 手繪桌面那種材質的顏色是「光色的倒數」（抵銷暖光），水墨版不吃光色，就不能再乘，不然會偏藍 */emissive:o.emissive?o.emissive.clone():new T.Color(0),emissiveMap:o.emissiveMap||null,emissiveIntensity:o.emissiveIntensity!=null?o.emissiveIntensity:1,side:o.side,transparent:o.transparent,opacity:o.opacity,alphaTest:o.alphaTest,vertexColors:!!o.vertexColors,fog:o.fog!==false});m.name="xqParkToon";
      m.onBeforeCompile=s=>{const f=s.fragmentShader;if(!f.includes(PT_L)||!f.includes("#include <encodings_fragment>"))return;
        s.fragmentShader=f.replace(PT_L,"vec3 xqL = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nfloat xqI = dot( xqL, vec3( .2126, .7152, .0722 ) ) / max( dot( diffuseColor.rgb, vec3( .2126, .7152, .0722 ) ), .02 );\nvec3 outgoingLight = diffuseColor.rgb * ( .68 + .16 * smoothstep( .5, .56, xqI ) + .16 * smoothstep( .85, .91, xqI ) ) + totalEmissiveRadiance;")
          .replace("#include <tonemapping_fragment>","").replace("#include <encodings_fragment>","gl_FragColor = LinearTosRGB( gl_FragColor );")};
      m.customProgramCacheKey=()=>"xqParkToon";PT.C.set(o,m);return m}
    /* 地面、立牌：不換材質，在原本的材質上加一段開關（PT.u）控制的水墨處理，切換時不用重新編譯 */
    function ptGround(o){if(PT.inst.has(o))return;PT.inst.add(o);const ob=o.onBeforeCompile;
      o.onBeforeCompile=(s,r)=>{if(ob)ob(s,r);s.uniforms.xqInk=PT.u;
        s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vXqW;").replace("#include <project_vertex>","#include <project_vertex>\nvXqW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
        s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nuniform float xqInk;\nvarying vec3 vXqW;\n"+PT_N).replace("#include <map_fragment>","#include <map_fragment>\nif ( xqInk > .5 ) {\nfloat xqY = dot( diffuseColor.rgb, vec3( .2126, .7152, .0722 ) );\nvec3 xqC = mix( vec3( xqY ), diffuseColor.rgb, "+(opt.indoor?".9":".5")+" );\nfloat xqG = xqN( vXqW.xz * 3.1 ) * .5 + xqN( vXqW.xz * 11. ) * .3 + xqN( vXqW.xz * 37. ) * .2;\nxqC *= vec3( 1., .975, .92 ) * ( .9 + .14 * xqG );\ndiffuseColor.rgb = mix( xqC, vec3( .84, .79, .68 ), "+(opt.indoor?"0.":".45")+" * smoothstep( 15., 21.5, length( vXqW.xz ) ) * ( 1. - smoothstep( 21.5, 24., length( vXqW.xz ) ) ) );\n}")};
      o.customProgramCacheKey=()=>"xqGround"+(opt.indoor?"In":"");o.needsUpdate=true}
    const PT_W2=!!(rd.capabilities&&rd.capabilities.isWebGL2);
    function ptCard(o){if(PT.inst.has(o)||!PT_W2)return;PT.inst.add(o);const ob=o.onBeforeCompile;
      o.onBeforeCompile=(s,r)=>{if(ob)ob(s,r);s.uniforms.xqInk=PT.u;
        s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nuniform float xqInk;").replace("#include <map_fragment>","#include <map_fragment>\n#ifdef USE_MAP\nif ( xqInk > .5 ) {\nvec2 xqD = fwidth( vUv ) * 1.6;\nfloat xqA = max( max( texture2D( map, vUv + vec2( xqD.x, 0. ) ).a, texture2D( map, vUv - vec2( xqD.x, 0. ) ).a ), max( texture2D( map, vUv + vec2( 0., xqD.y ) ).a, texture2D( map, vUv - vec2( 0., xqD.y ) ).a ) );\nfloat xqE = smoothstep( .35, .65, xqA ) * ( 1. - smoothstep( .35, .65, sampledDiffuseColor.a ) );\ndiffuseColor = mix( diffuseColor, vec4( .015, .008, .006, opacity ), xqE );\n}\n#endif")};
      o.customProgramCacheKey=()=>"xqCard";o.needsUpdate=true}
    function ptRun(){if(!el.isConnected)return;const on=ptOn(),K=window.XQTOON_KIT;PT.u.value=on?1:0;PT.on=on;const ms=[];
      for(const r of PT.roots)r.traverse(m=>{if(m.isMesh&&!(K&&K.isHull(m)))ms.push(m)});
      for(const m of ms){if(m.userData.pkCloth||m.userData.pkSalon)continue;if(!PT.M0.has(m))PT.M0.set(m,m.material);const o=PT.M0.get(m);if(!o||Array.isArray(o)||m===bplane||o===wood||FARHIDE.includes(m))continue;
        if(m===pave||(m.parent===sc&&m.geometry&&m.geometry.type==="LatheGeometry")){ptGround(o);continue}   /* 石板地、外圍山坡 */
        if(o.isMeshBasicMaterial){if(o.map&&o.alphaTest>0&&o.depthWrite!==false)ptCard(o);continue}
        if(!o.isMeshStandardMaterial||o.transparent||PT.st.get(m)===on)continue;PT.st.set(m,on);
        for(const c of m.children.filter(c=>K&&K.isHull(c)))m.remove(c);
        if(!on){m.material=o;continue}
        m.material=ptMat(o);if(K&&(o.side===T.FrontSide||ptClosed(m.geometry))){const h=K.hull(m,{bias:.3,max:.35});if(h)m.add(h)}}}
    /* 雙面材質（例如石材跟石欄共用一個材質）：形狀是封閉的才加外殼；薄片、開口的圓筒不加。同位置的頂點併成一個點，數只屬於一個三角形的邊 */
    function ptClosed(geo){if(geo.userData.xqClosed!=null)return geo.userData.xqClosed;let ok=false;
      try{const p=geo.attributes.position,N=p.count,id=new Map(),vi=new Int32Array(N);for(let i=0;i<N;i++){const k=Math.round(p.getX(i)*1e3)+","+Math.round(p.getY(i)*1e3)+","+Math.round(p.getZ(i)*1e3);let v=id.get(k);if(v===undefined)id.set(k,v=id.size);vi[i]=v}
        const ix=geo.index,F=ix?ix.count/3:N/3,E=new Map(),V=id.size+1,at=j=>vi[ix?ix.getX(j):j];
        for(let f=0;f<F;f++)for(let e=0;e<3;e++){const a=at(f*3+e),b=at(f*3+(e+1)%3);if(a===b)continue;const k=a<b?a*V+b:b*V+a;E.set(k,(E.get(k)||0)+1)}
        let open=0;for(const c of E.values())if(c===1)open++;ok=E.size>0&&open/E.size<.02}catch(e){}
      geo.userData.xqClosed=ok;return ok}
    {const K=window.XQTOON_KIT,lis=()=>{if(!el.isConnected){if(K)K.lis.splice(K.lis.indexOf(lis)>>>0,1);return}ptRun()};if(K)K.lis.push(lis);
      ptRun();for(const t of[1500,4000,9000])setTimeout(ptRun,t);window.XQPARKTOON=v=>{try{localStorage.setItem("m_parkToon",JSON.stringify(v===false||v==="off"?"off":""))}catch(e){}ptRun();return PT.on}}   /* 立牌、手繪桌面是圖載好才加進場景，晚一點再掃幾次 */
    // ---------- 角色：對面長椅坐對手（電腦＝瘦版 Pikafish；真人＝對方自己的小帥），我這邊桌角坐我的小帥 ----------
    // 意見回饋 212：小帥是玩家的夥伴，坐在玩家這一邊；對面是對手的位置
    const mkBub=(x,y,z,w)=>{const b=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false}));b.scale.set(w,w*.31,1);b.position.set(x,y,z);b.visible=false;b.renderOrder=10;sc.add(b);return b};
    const actor=(g,bub)=>({g,bub,B:null,face:"smile",faceT:0,bubT:0,blinkT:2+Math.random()*2,
      setFace(f,d){this.face=f;this.faceT=d||0},say(t,d){const m=this.bub.material;m.map&&m.map.dispose();m.map=bubbleTex(t);m.needsUpdate=true;this.bub.visible=true;this.bubT=d||2.2}});
    const seat=B=>{B.legs.forEach(l=>{l.rotation.x=-1.35});B.bot.position.y=-.35};
    const opp=actor(new T.Group(),mkBub(4.4,3.2,-9.2,6.2));opp.g.position.set(0,SY-.9,BZ+1.0);opp.g.scale.setScalar(4.1);sc.add(opp.g);
    /* 開發者 11/12「新增裁判官角色，繪製 3D，放到每個對戰的 3D 場景雙方的中間靠近桌子處，包含線上也要有裁判官站在旁邊」：
       Tripo 靜態站姿 data/tripo_app/k_ref.glb（立繪 park/referee/ref_idle.png），站在地上、桌子右側（雙方中間），面向棋盤、微微朝鏡頭；首頁橋上石桌、黑洞巨盤不放 */
    if(!opt.giant&&!opt.bridge&&typeof window.XQGLB==="function")try{window.XQGLB("data/tripo_app/k_ref.glb").then(s=>{if(!s||!el.isConnected)return;const g=s.clone(true);g.rotation.y=-PI/2;g.updateMatrixWorld(true);
      const bb=new T.Box3().setFromObject(g),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3());if(!(sz.y>0))return;const hold=new T.Group();hold.name="referee";g.position.set(-c.x,-bb.min.y,-c.z);hold.add(g);
      /* 開發者 11/12「裁判的角度好怪，還有高度」：原本站在桌角正後方（9.6,-5.2）、高 10.5，身體被桌面擋住像趴在桌邊探頭。
         改成站到桌子右側外面（11.5,-6，不擋棋盤也不撞右邊的凳子）、高 13（桌高 6.6 的兩倍，跟坐著的棋客比才像站著的大人），面向棋盤中央偏玩家這邊 */
      hold.scale.setScalar(13/sz.y);hold.position.set(11.5,FL,-6);hold.rotation.y=Math.atan2(-11.5,8);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});sc.add(hold)}).catch(()=>{})}catch(e){}
    /* 11/16 開發者：幻影棋客頭上的小黑洞（球、星塵、幻譜星門）整個拿掉；orbBB 留給下面星系主宰的打光量對手的位置 */
    const orbBB=new T.Box3();
    /* 幻譜星門的星系主宰（07gx gxParkEx 的 ex.gx＝{c 主色, c2 第二色}）：同一個幻影棋客模型，用星系顏色的點光源把他照亮、身後一圈星系色的光暈 */
    let GXF=null,gxK="";
    const gxSet=gx=>{const k=gx&&gx.c?gx.c+"|"+(gx.c2||""):"";if(k===gxK)return;gxK=k;if(GXF){for(const o of GXF.objs)sc.remove(o);GXF=null}if(!k)return;
      const l1=new T.PointLight(new T.Color(gx.c),2.4,28,1.6),objs=[l1],h=new T.Sprite(new T.SpriteMaterial({map:radial("rgba(255,255,255,.95)","rgba(255,255,255,.3)"),color:new T.Color(gx.c),transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));h.scale.setScalar(11);h.renderOrder=-.1;objs.push(h);
      let l2=null;if(gx.c2){l2=new T.PointLight(new T.Color(gx.c2),1.6,22,1.6);objs.push(l2)}for(const o of objs)sc.add(o);GXF={objs,l1,l2,h}};
    let gxT=1;const gxC=new T.Vector3(0,SY+3,BZ+1);
    const gxFxTick=(dt,ts)=>{if(!GXF)return;gxT+=dt;if(gxT>.5){gxT=0;try{orbBB.setFromObject(opp.g);if(!orbBB.isEmpty()&&isFinite(orbBB.max.y))orbBB.getCenter(gxC)}catch(e){}}const cx=gxC.x,cy=gxC.y,cz=gxC.z;
      GXF.l1.position.set(cx+3,cy+3,cz+4);GXF.h.position.set(cx,cy+1,cz-2.5);GXF.h.material.opacity=.45+.15*Math.sin(ts*1.6);if(GXF.l2)GXF.l2.position.set(cx-4,cy+2,cz+3)};
    const orbTick=(dt,ts)=>{gxFxTick(dt,ts)};
    // 意見回饋 218：小帥坐在我這一側、棋盤左前角外的桌面上，面向我、身體往後仰一點（鏡頭在上方，這樣看得到臉）；
    // 之前 sc.add 被寫進註解裡，小帥根本沒出現。位置在棋盤框外，不會擋到棋子
    /* 意見回饋 362、365：小帥坐在自己的椅子上（桌子外緣、棋盤左前角旁），面向對手；椅背在他身後（靠鏡頭那側、很矮） */
    const MP=window.__MATE||{},MX=MP.x!=null?MP.x:0,MZ=MP.z!=null?MP.z:11.6,MS=MP.s||4.1,MSEAT=MP.y!=null?MP.y:SY,SEAT_AT=MP.at||.55,SEAT_H=(MSEAT-FL)/SEAT_AT,SEAT_BACK=.6,SEAT_TILT=.3;   /* 座椅圖：高度、椅面在圖上的高度比例、往對手那邊退多少（讓小帥畫在椅子前面）、面向鏡頭的程度 */
    {const wood=M(0x7A4A25,{roughness:.6}),dark=M(0x4E2E16,{roughness:.6}),ch=new T.Group();
      const box=(w,h,d,x,y,z,m)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;ch.add(b)};
      box(2.7,.32,2.5,0,MSEAT-.16,0,wood);for(const[x,z]of[[-1.15,-1.05],[1.15,-1.05],[-1.15,1.05],[1.15,1.05]])box(.28,MSEAT-FL,.28,x,(MSEAT+FL)/2,z,dark);
      box(2.7,1.3,.26,0,MSEAT+.65,1.12,wood);box(2.9,.22,.34,0,MSEAT+1.33,1.12,dark);
      ch.position.set(MX,0,MZ);ch.rotation.y=-.3;sc.add(ch);
      /* 意見回饋 365：換成 Gemini 畫的朝代座椅（data/seat/<朝代>.webp，從斜後上方看的去背圖）。椅子放在石台座上、台座接到地面；圖載好就把木椅收起來 */
      const src="data/seat/"+EK+".webp",put=()=>{const im=imgCache[src];if(!im||!im.naturalWidth||!el.isConnected||ch.userData.done)return;ch.userData.done=1;
        /* 意見回饋 402：貼圖座椅從某些角度看還是像浮著——改成真正的 3D 鼓凳：從地面一路接到椅面，表面用那個朝代座椅圖的花紋，坐墊用圖上的主色 */
        const Hs=MSEAT-FL,R=1.75*MS/4.1,c=document.createElement("canvas");c.width=512;c.height=256;const g=c.getContext("2d"),iw=im.naturalWidth,ih=im.naturalHeight;
        g.fillStyle="#6b4a2e";g.fillRect(0,0,512,256);for(const x of[0,256])g.drawImage(im,iw*.18,ih*.45,iw*.64,ih*.5,x,0,256,256);
        const q=document.createElement("canvas");q.width=q.height=8;const qg=q.getContext("2d");qg.drawImage(im,iw*.3,ih*.15,iw*.4,ih*.3,0,0,8,8);let cr=0,cg=0,cb=0,cn=0;
        try{const d=qg.getImageData(0,0,8,8).data;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){cr+=d[i];cg+=d[i+1];cb+=d[i+2];cn++}}catch(e){}
        const top=cn?new T.Color(`rgb(${cr/cn|0},${cg/cn|0},${cb/cn|0})`):new T.Color(0x3a5a8a),st=srgb(new T.CanvasTexture(c));st.wrapS=T.RepeatWrapping;st.anisotropy=ANI;
        const body=new T.Mesh(new T.CylinderGeometry(R*.9,R*.82,Hs-.5,40,1,false),[new T.MeshStandardMaterial({map:st,roughness:.65}),new T.MeshStandardMaterial({color:top,roughness:.8}),new T.MeshStandardMaterial({color:0x3a2a1c,roughness:.9})]);
        body.position.set(MX,FL+(Hs-.5)/2,MZ);body.castShadow=true;body.receiveShadow=true;sc.add(body);
        const pad=new T.Mesh(new T.CylinderGeometry(R*.95,R*.92,.5,40),new T.MeshStandardMaterial({color:top,roughness:.85}));pad.position.set(MX,MSEAT-.25,MZ);pad.castShadow=true;pad.receiveShadow=true;sc.add(pad);
        const foot=new T.Mesh(new T.CylinderGeometry(R*.86,R*.92,.3,40),new T.MeshStandardMaterial({color:0x2e2218,roughness:.9}));foot.position.set(MX,FL+.15,MZ);foot.receiveShadow=true;sc.add(foot);
        if(window.__PDBG)window.__PDBG={sc,cam,body,FL,MSEAT};
        ch.visible=false};
      if(loadImg(src,put))setTimeout(put,0)}
    const mate=actor(new T.Group(),mkBub(MX+1.2,MSEAT+MS*2.6,MZ-.8,3.4));mate.g.position.set(MX,MSEAT,MZ);mate.g.rotation.set(.04,PI,0,"YXZ");   /* 意見回饋 374：坐在對手正對面、背對鏡頭 */   /* 意見回饋 365：轉身面向對手、背對鏡頭，像跟對方對弈 */mate.g.scale.setScalar(MS);sc.add(mate.g);
    function mateTop(){mate.g.traverse(o=>{o.renderOrder=6})}   /* 小帥的每個零件都畫在座椅圖之後（座椅不做深度比較） */
    let oppKey="",watchKey="",watchers=[];const watchG=new T.Group();sc.add(watchG);
    const SPOTS=[-31,31,-47,47,-66,66,-90,90].map(d=>d*PI/180),plinthM=M(0x8F8A80,{roughness:.9});
    const setWatchers=list=>{list=(list||[]).slice(0,8);const k=JSON.stringify(list);if(k===watchKey)return;watchKey=k;watchG.clear();watchers=[];
      list.forEach((w,i)=>{const a=SPOTS[i],r=19,x=Math.sin(a)*r,z=-Math.cos(a)*r,FY=FL;   /* 觀戰的人站在地上 */
        const pl=new T.Mesh(new T.CylinderGeometry(2.4,2.8,FY-GY,20),plinthM);pl.position.set(x,(FY+GY)/2,z);pl.receiveShadow=true;watchG.add(pl);
        const g=new T.Group();g.position.set(x,FY,z);g.rotation.y=Math.atan2(-x,-z);g.scale.setScalar(3.1);g.userData.pid=w&&w.id;watchG.add(g);
        try{const B=XQBot3D.figure((w&&w.bot)||{});g.add(B.bot);B.bot.traverse(o=>{if(o.isMesh)o.castShadow=true});watchers.push({B,ph:Math.random()*TAU,blinkT:1+Math.random()*3,chin:i%3===1})}catch(e){}})};
    const buildActor=(A,look)=>{A.g.clear();A.B=null;try{if(window.XQBot3D&&XQBot3D.figure){A.B=XQBot3D.figure(look||{});A.g.add(A.B.bot);A.B.bot.traverse(o=>{if(o.isMesh)o.castShadow=true});seat(A.B)}}catch(e){A.B=null}};
    // 電腦對手用手繪 Pikafish（開發者用 Gemini 畫的 6 個姿勢，data/pika/）：圖載好之前先用 3D 版，載好就換成手繪版
    // 手繪 Pikafish 面板的大小與位置：高度、腳底高度、前後位置、往鏡頭微微傾斜
    const SPR_H=11.2,SPR_Y=SY-2.5,SPR_Z=BZ+2.6,SPR_TILT=-.18;
    let oppSpr=null;const POSES=["idle","think","move","happy","sad","surprise"];
    /* 11/15 開發者「花園的幻影棋客一樣要跟在電腦對戰選難度時，用有點透明的方式呈現 3D 幻影棋客角色」：對手是幻影棋客（cus k:pika／k:pika2）時整個人半透明、慢慢呼吸
       （跟雅間那張淡墨立繪同一個意思：.53～.67，五秒一輪；省電時停在當下，減少動態固定 .6）。
       做法：角色身上每個材質複製一份改成透明（照寫深度，自己不會透出背面和身體裡面），每 20 格重看一次（模型晚到、水墨模式換材質都會補上）；
       胸前的字牌本來每格自己算透明度，再乘一次；不投影子。2D 立牌一樣淡。別的對手不進來 */
    let OPPG=null;const OPPG_RM=(()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}})();
    const oppGhost=()=>{const G=OPPG,op=G.op=OPPG_RM?.6:.6+Math.sin(pwT()/1000*1.26)*.07;
      if(oppSpr&&oppSpr.sp&&oppSpr.sp.material){oppSpr.sp.material.transparent=true;oppSpr.sp.material.opacity=op}
      if(G.n++%20===0){G.ms.clear();const mk=x=>{if(!x||!x.clone)return x;if(x.userData&&x.userData.gh){G.ms.add(x);return x}const g=x.clone();g.userData=Object.assign({},g.userData,{gh:1,o0:x.opacity==null?1:x.opacity});g.transparent=true;g.depthWrite=true;G.ms.add(g);return g};
        opp.g.traverse(m=>{if(!m.isMesh&&!m.isSprite)return;if(m.name==="meGly"){if(!m.userData.ghW&&m.onBeforeRender){m.userData.ghW=1;const f=m.onBeforeRender;m.onBeforeRender=function(){f.apply(this,arguments);try{if(OPPG)this.material.opacity*=OPPG.op}catch(e){}}}return}
          m.castShadow=false;m.material=Array.isArray(m.material)?m.material.map(mk):mk(m.material)})}
      for(const g of G.ms)g.opacity=g.userData.o0*op};
    const killSpr=()=>{if(oppSpr){sc.remove(oppSpr.sp);oppSpr.sp.material.dispose();oppSpr=null}opp.g.visible=true};
    const makeSpr=look=>{const base=look.sprite,meta=look.spriteMeta,ch=look.p||"將",red="帥仕相俥傌炮兵".includes(ch),ims={};let n=0;
      const done=()=>{if(++n<POSES.length||oppKey!==JSON.stringify(look))return;
        const tex={};for(const ps of POSES){const im=ims[ps],f=(meta.faceOf&&meta.faceOf[ps])||meta.face;
          tex[ps]=cv(meta.w,meta.h,(g,w,h)=>{g.clearRect(0,0,w,h);g.drawImage(im,0,0,w,h);if(!f)return;
            if(meta.mask){try{const cx=f.cx*w,cy=f.cy*h,r=f.r*w,o=document.createElement("canvas");o.width=w;o.height=h;const og=o.getContext("2d");
              og.fillStyle=red?"#B3141B":"#1A1410";og.font=`900 ${r*1.15}px "Noto Serif TC","PMingLiU","Songti TC","SimSun",serif`;og.textAlign="center";og.textBaseline="middle";og.fillText(ch,cx,cy+r*.04);
              const base=g.getImageData(0,0,w,h).data,od=og.getImageData(0,0,w,h),t=od.data;
              for(let i=0;i<t.length;i+=4){if(!t[i+3])continue;const mn=Math.min(base[i],base[i+1],base[i+2]),sat=Math.max(base[i],base[i+1],base[i+2])-mn;
                const k=base[i+3]<200?0:Math.min(1,Math.max(0,(mn-215)/25))*Math.min(1,Math.max(0,(30-sat)/15));t[i+3]=t[i+3]*k}
              og.putImageData(od,0,0);g.drawImage(o,0,0)}catch(e){}return}   /* 開發者：字只寫在身上留白的圓，不能蓋到臉、手、道具 */   /* 擂主（Gemini 畫的人物）沒有字圈，不寫字 */
            const cx=f.cx*w,cy=(f.cy+.01)*h,r=f.r*w*.86,ink=red?"#B3141B":"#1A1410";g.strokeStyle=ink;g.lineWidth=r*.07;g.beginPath();g.arc(cx,cy,r*.9,0,TAU);g.stroke();
            g.fillStyle=ink;g.font=`900 ${r*1.25}px "Noto Serif TC","PMingLiU","Songti TC","SimSun",serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(ch,cx,cy+r*.06)})}
        // 直立的面板（不是永遠正對鏡頭的那種）：鏡頭從上往下看時才不會往後倒、插進靠背裡
        const H=SPR_H,mat=new T.MeshBasicMaterial({map:tex.idle,transparent:true,toneMapped:false,fog:false,depthWrite:false,alphaTest:.02});
        const geo=new T.PlaneGeometry(H*meta.w/meta.h,H);geo.translate(0,H/2,0);const sp=new T.Mesh(geo,mat);sp.renderOrder=2;
        const y0=SPR_Y;sp.position.set(0,y0,SPR_Z);sp.rotation.x=SPR_TILT;sc.add(sp);oppSpr={sp,tex,pose:"idle",y0};opp.g.visible=false};
      for(const ps of POSES){const src=base+((look.spriteMap&&look.spriteMap[ps])||ps)+".webp",   /* 擂主只有 idle、think、move、win、lose：用 spriteMap 對到 Pikafish 的六種姿勢 */im=loadImg(src,()=>{ims[ps]=imgCache[src];done()});if(im){ims[ps]=im;done()}}};
    /* 開發者 11/11：車輪戰的真實 3D 棋客（look.stool，08s-simul.js SIM_SEAT）是坐在木凳上的靜態模型：凳面對齊座高 SY、凳腳落在地面 FL；桌上對面右角立一面這位棋客的棋位牌（XQBot3D.plate）。換人時拿掉 */
    /* hspx（開發者 11/12 圈起桌角那顆立著的「馬」說 fix it）：棋位牌立在桌緣像掉出來的棋子，不再擺；只留換人時清掉舊牌 */
    let oppPl=null;const oppPlate=look=>{if(oppPl){sc.remove(oppPl);oppPl=null}if(true||!look||!window.XQBot3D||!XQBot3D.plate)return;try{oppPl=XQBot3D.plate(look.p,.7);oppPl.position.set(6.3,.02,-6.75);sc.add(oppPl)}catch(e){oppPl=null}};
    const setOpp=look=>{const k=JSON.stringify(look||null);if(k===oppKey)return;oppKey=k;OPPG=look&&/^k:pika2?$/.test(String(look.cus||""))?{n:0,op:.6,ms:new Set()}:null;killSpr();oppPlate(null);if(!look){opp.g.clear();opp.B=null;return}if(look.flat&&look.sprite&&look.spriteMeta){opp.g.clear();opp.B=null;makeSpr(look);return}buildActor(opp,look);opp.g.visible=true;opp.g.position.y=SY-.9;opp.g.userData.y0=null;
      /* 意見回饋 577：對手用真實 3D（站姿模型）時一樣改成坐著：臀部落在長榻的座面（SY），腿沉進座位裡 */
      if(opp.B&&opp.B.glbP)opp.B.glbP.then(ok=>{if(!ok||oppKey!==k||!opp.B||!opp.B.glb)return;try{opp.g.updateMatrixWorld(true);let b=new T.Box3().setFromObject(opp.B.glb),H=b.max.y-b.min.y;if(Array.isArray(look.stool)&&look.stool[0]>0){opp.B.glb.scale.multiplyScalar((SY-FL)/(look.stool[0]*H));opp.g.updateMatrixWorld(true);b=new T.Box3().setFromObject(opp.B.glb);opp.g.position.y-=b.min.y-FL;oppPlate(look)}else opp.g.position.y-=b.min.y-(SY-H*.27);opp.g.userData.y0=null}catch(e){}}).catch(()=>{})};   /* 開發者：園子的路人棋友、故事人物用 Gemini 畫好的形象（平面立牌） */   /* 意見回饋 377：對手（Pikafish、擂主）一律用 3D 立體的，繞著桌子轉也是立體的 */
    // 我這一側的小帥：平常是自己的；觀戰時換成棋盤近端那一方玩家的小帥（意見回饋 259）
    /* 意見回饋 551：小帥坐在鼓凳上，可是腿往正前方伸、被圓牌身體整個擋住，從背後的鏡頭看像站在凳子上。
       改成兩腿往左右張開、伸出圓牌外（髖部也往外挪），身體稍微往後靠，從背後看得到兩隻腳掛在凳子邊 */
    const mateSit=B=>{if(!B||!B.legs)return;B.legs.forEach((l,i)=>{const sd=i?1:-1;l.rotation.order="YXZ";l.rotation.y=sd*.6;l.position.x=sd*.5;
      /* 加一段小腿：原本的腿當大腿（往前平放），腳移到膝蓋下面，中間補一段同材質的小腿往下垂（腿的 -y＝往前，-z＝往下） */
      const th=l.children.find(m=>m.isMesh&&m.geometry&&m.geometry.type==="CapsuleGeometry"),ft=l.children.find(m=>m.isMesh&&m.geometry&&m.geometry.type==="SphereGeometry");
      if(th&&ft&&!l.userData.knee){l.userData.knee=1;const sh=new T.Mesh(th.geometry,th.material);sh.rotation.x=PI/2;sh.position.set(0,-.4,-.17);sh.castShadow=true;l.add(sh);ft.position.set(0,-.46,-.38);ft.scale.set(1,1.35,.6)}});if(B.torso)B.torso.rotation.x=-.1};
    let mateKey=null;const setMate=look=>{const k=JSON.stringify(look||null);if(k===mateKey)return;mateKey=k;mate.g.position.y=MSEAT;mate.g.userData.y0=null;
      buildActor(mate,look||{});mateSit(mate.B);mateTop();try{mate.g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(mate.B&&mate.B.torso&&!mate.B.glb?mate.B.torso:mate.g);   /* 551：用身體底部對齊座面，小腿垂在凳子旁邊 */mate.g.position.y-=b.min.y-(MSEAT+.02)}catch(e){}
      /* 意見回饋 577：真實 3D 的小帥是站姿模型、腿彎不了，照上面對齊會變成腳踩在凳面上（站在凳子上）。模型載好後改成臀部落在凳面、腿沉進鼓凳裡，從哪個角度看都是坐著 */
      if(mate.B&&mate.B.glbP)mate.B.glbP.then(ok=>{if(!ok||mateKey!==k||!mate.B||!mate.B.glb)return;try{mate.g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(mate.B.glb),H=b.max.y-b.min.y;mate.g.position.y-=b.min.y-(MSEAT-H*.27);if(glbSit(mate.B.glb,mate.g,MSEAT))mateSat=1;mate.g.userData.y0=null}catch(e){}}).catch(()=>{})};   // 坐在自己的椅子上（座面 y=MSEAT）
    /* 11/13 開發者截圖「角色應該是要坐著」：沉進鼓凳的做法從側面、背面看還是直腿站著（像站在桶子裡）。七星的 Tripo 模型有骨架（L_Thigh／L_Calf…），
       棋桌上玩家角色的動畫只在載入時套一次 idle、之後不再更新，所以直接把大腿往前轉 90 度、小腿往下轉回 90 度，再把骨盆對齊凳面＝真的坐著；沒有這些骨頭的模型照舊沉進凳子 */
    let mateSat=0;
    function glbSit(root,grp,seatY){let P=null;const L=[];root.traverse(o=>{if(!o.isBone)return;if(/^[LR]_Thigh$/.test(o.name))L.push([o,SIT_TH]);else if(/^[LR]_Calf$/.test(o.name))L.push([o,SIT_CA]);else if(o.name==="Pelvis")P=o});
      if(L.length<4||!P)return false;const ax=new T.Vector3(1,0,0);for(const[bn,a]of L)bn.quaternion.multiply(new T.Quaternion().setFromAxisAngle(ax,a));grp.updateMatrixWorld(true);const v=new T.Vector3();P.getWorldPosition(v);grp.position.y+=seatY+SIT_UP-v.y;grp.updateMatrixWorld(true);return true}
    const SIT_TH=window.__SITTH!=null?window.__SITTH:1.5,SIT_CA=window.__SITCA!=null?window.__SITCA:-1.5,SIT_UP=window.__SITUP!=null?window.__SITUP:.6;
    setMate(null);
    const say=(t,d)=>{pwPoke(((+d)||2.6)*1000);return mate.say(t,d)};
    /* ---------- 11/10 開發者「園子熱鬧、人來人往」（Gemini 62；開發者選 4 貓咪佔位、2 絕殺驚呼、3 市井煙火、1 七星打氣；小販、貓經史學顧問核過）----------
       七星打氣：每盤最多一次，開局約 90 秒後（沒人被將軍、沒按著棋子時），一位沒上場的雲河七星（App 給 ex.crowd.vis）從石台邊走到空的觀戰點看 25 秒左右：
         打招呼、你吃到車馬炮時歡呼、將軍時驚呼，走前揮手再走開。
       絕殺驚呼：有人被將軍時，觀戰的人（線上真人觀眾、來訪的七星）舉手往前傾，其中一位冒一句。
       貓咪佔位：開局 40 秒後（七成的盤），一隻狸花貓蜷在右邊宮燈底下睡覺；30 秒沒人走棋就伸個懶腰；這盤下完才走。
       市井煙火：石台後方小徑每 1～2 分鐘有一位小販從右往左走過、中途停下吆喝（秦～南北朝挑柴農夫、隋唐胡商牽駱駝、五代宋元搖鼓貨郎、明清豆花擔）。
       近處加進來的 3D 人最多 1 位；被將軍、按著棋子時不生新的人 */
    /* 11/10 開發者「這完全不是我要的，畫面變得很冗，看能怎麼改進或直接拿掉」（截圖：挑擔小販從棋桌正前方走過）：七星來訪、貓、小販整套先關掉，後園只留對手和觀戰棋友 */
    const CR_ON=false;
    const CR={D:null,gT:0,idle:0,chk:null,vis:null,visDone:false,visPre:null,cat:null,catAt:40+Math.random()*20,catOn:Math.random()<.7,ven:null,venAt:25+Math.random()*20,wb:null,wbT:0,ended:false,tx:{},ms:null};
    const CR_VK={qin:"han",han:"han",sanguo:"han",weijin:"han",nanbei:"han",sui:"tang",tang:"tang",wudai:"song",song:"song",yuan:"song"},CR_CRY={han:["賣柴喲——","新摘的菜——"],tang:["西域香料——","好絲綢——"],song:["搖鼓兒——針線玩意兒","貨郎來囉——"],ming:["熱豆花喲——","豆腐腦，熱乎的——"]};
    const crPick=a=>a&&a.length?a[Math.random()*a.length|0]:"";
    const crTex=(n,cb)=>{const src="data/crowd/"+n+".webp";if(CR.tx[n]){cb(CR.tx[n]);return}const go=()=>{const im=imgCache[src];if(!im||!im.naturalWidth||CR.tx[n])return;const t=srgb(new T.Texture(im));t.anisotropy=ANI;t.needsUpdate=true;CR.tx[n]={t,a:im.naturalWidth/im.naturalHeight};cb(CR.tx[n])};if(loadImg(src,go))go()};
    const crCard=(tx,h)=>{const w=h*tx.a,geo=new T.PlaneGeometry(w,h);geo.translate(0,h/2,0);const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tx.t,transparent:true,alphaTest:.05,toneMapped:false,side:T.DoubleSide,depthWrite:true}));m.renderOrder=3;sc.add(m);return m};
    const crSay=(b,txt,d)=>{const m=b.material;if(m.map)m.map.dispose();m.map=bubbleTex(txt);m.needsUpdate=true;b.visible=true;b.userData.t=d||2.4};
    const crFloor=(x,z)=>{try{if(!CR.ms){CR.ms=[];sc.traverse(o=>{if(o.isMesh&&o.visible&&!(o.material&&o.material.transparent))CR.ms.push(o)})}
      const rc=new T.Raycaster(new T.Vector3(x,30,z),new T.Vector3(0,-1,0));for(const h of rc.intersectObjects(CR.ms,false))if(h.point.y<-1)return h.point.y}catch(e){}return FL};
    const crPlay=(B,k)=>{if(!B||!B.mixer||!B.clips)return;if(!B.clips[k])k="idle";if(!B.clips[k]||B.animCur===k)return;const n=B.clips[k];n.reset().fadeIn(.25).play();const o0=B.clips[B.animCur];if(o0)o0.fadeOut(.25);B.animCur=k};
    /* 七星來訪 */
    const crVisPrep=()=>{const V=CR.D&&CR.D.vis;if(!V||CR.visPre||!window.XQBot3D)return;let B;try{B=XQBot3D.figure(V.look)}catch(e){return}CR.visPre={B,V,ok:!B.glbP};if(B.glbP)B.glbP.then(ok=>{if(CR.visPre&&CR.visPre.B===B)CR.visPre.ok=!!ok}).catch(()=>{})};
    const crVisGo=()=>{const P=CR.visPre;if(!P||!P.ok)return false;const i=watchers.length;if(i>=SPOTS.length)return false;const a=SPOTS[i],g=new T.Group();g.add(P.B.bot);P.B.bot.traverse(o=>{if(o.isMesh)o.castShadow=true});g.scale.setScalar(3.1);sc.add(g);
      const y19=crFloor(Math.sin(a)*19,-Math.cos(a)*19),y24=crFloor(Math.sin(a)*24,-Math.cos(a)*24);
      CR.vis={g,B:P.B,V:P.V,a,y19,y24,ph:"in",t:0,act:0,hop:0,bub:mkBub(0,0,0,5.6)};CR.visPre=null;CR.visDone=true;crPlay(P.B,"walk");return true};
    const crVisPos=(V,r)=>{const x=Math.sin(V.a)*r,z=-Math.cos(V.a)*r,y=V.y19+(V.y24-V.y19)*Math.max(0,Math.min(1,(r-19)/5));V.g.position.set(x,y+V.hop,z);V.bub.position.set(x*.55,y+6.2,z*.8)};
    const crVisBye=()=>{const V=CR.vis;if(!V||V.ph==="bye"||V.ph==="out")return;V.ph="bye";V.t=0;crPlay(V.B,"wave_goodbye_01");crSay(V.bub,crPick(V.V.bye)||"我先走囉！",2.2)};
    const crVisTick=t=>{const V=CR.vis;if(!V)return;V.t+=t;if(V.B.mixer)V.B.mixer.update(t);if(V.bub.userData.t>0){V.bub.userData.t-=t;if(V.bub.userData.t<=0)V.bub.visible=false}
      if(V.act>0){V.act-=t;if(V.act<=0)crPlay(V.B,"idle")}if(V.hop>0)V.hop=Math.max(0,V.hop-t*3);
      if(V.ph==="in"){const u=Math.min(1,V.t/2.2);V.g.rotation.y=Math.atan2(-Math.sin(V.a),Math.cos(V.a));crVisPos(V,24-5*u);if(u>=1){V.ph="hi";V.t=0;crPlay(V.B,"wave_goodbye_01");V.act=1.6;crSay(V.bub,crPick(V.V.hi)||"我來看看！",2.6)}}
      else if(V.ph==="hi"||V.ph==="stay"){crVisPos(V,19);if(V.ph==="hi"&&V.t>1.6){V.ph="stay";V.t=0}if(V.ph==="stay"&&V.t>24)crVisBye()}
      else if(V.ph==="bye"){crVisPos(V,19);if(V.t>1.6){V.ph="out";V.t=0;crPlay(V.B,"walk")}}
      else if(V.ph==="out"){const u=Math.min(1,V.t/2.2);V.g.rotation.y=Math.atan2(Math.sin(V.a),-Math.cos(V.a));crVisPos(V,19+5*u);if(u>=1){sc.remove(V.g);sc.remove(V.bub);CR.vis=null}}};
    /* 貓 */
    const crCatGo=()=>{crTex("cat_sleep",tx=>{if(CR.cat||CR.ended)return;const x=11.2,z=-14.6,y=crFloor(x,z),m=crCard(tx,2.1);m.position.set(x,y+.02,z);m.material.opacity=0;CR.cat={m,x,z,y,op:0,str:0,last:-99,out:false}});crTex("cat_stretch",()=>{})};
    const crCatTick=(t,now)=>{const C=CR.cat;if(!C)return;C.m.rotation.y=Math.atan2(cam.position.x-C.x,cam.position.z-C.z);
      if(C.out){C.op=Math.max(0,C.op-t*.8);if(C.op<=0){sc.remove(C.m);CR.cat=null;return}}else C.op=Math.min(1,C.op+t*.7);C.m.material.opacity=C.op;
      if(C.str>0){C.str-=t;if(C.str<=0)crTex("cat_sleep",tx=>{C.m.material.map=tx.t;C.m.scale.set(1,1,1)})}
      else if(CR.idle>30&&CR.gT-C.last>45){C.last=CR.gT;C.str=2.8;crTex("cat_stretch",tx=>{const s=CR.tx.cat_sleep;C.m.material.map=tx.t;if(s){C.m.scale.set(tx.a/s.a*1.15,1.15,1)}})}};
    /* 小販 */
    const crVenGo=()=>{const k=CR_VK[EK]||"ming";crTex("vend_"+k,tx=>{if(CR.ven)return;const pts=[];for(let i=0;i<=24;i++){const x=30-60*i/24,z=-21.5;pts.push([x,crFloor(x,z),z])}   /* 石台後緣、宮燈後面，從右走到左（預設視角左右上角看得到） */
      const m=crCard(tx,k==="tang"?10.5:9);CR.ven={m,pts,k,t:0,said:false,bub:mkBub(0,0,0,6)}})};
    const crVenTick=t=>{const V=CR.ven;if(!V)return;V.t+=t;const D=22,P=2.6,mid=D/3;   /* 走到右邊宮燈旁停下吆喝 */let u=V.t<mid?V.t/D:V.t<mid+P?mid/D:(V.t-P)/D;if(u>=1){sc.remove(V.m);sc.remove(V.bub);CR.ven=null;CR.venAt=CR.gT+60+Math.random()*60;return}
      const f=u*24,i=Math.min(23,Math.floor(f)),q=f-i,A=V.pts[i],B=V.pts[i+1],x=A[0]+(B[0]-A[0])*q,y=A[1]+(B[1]-A[1])*q,z=A[2]+(B[2]-A[2])*q,walk=!(V.t>=mid&&V.t<mid+P);
      V.m.position.set(x,y+(walk?Math.abs(Math.sin(V.t*6))*.18:0),z);V.m.rotation.y=Math.atan2(cam.position.x-x,cam.position.z-z);V.m.rotation.z=walk?Math.sin(V.t*6)*.025:0;
      if(!walk&&!V.said){V.said=true;crSay(V.bub,crPick(CR_CRY[V.k]),2.4)}V.bub.position.set(x,y+(V.k==="tang"?12.5:11),z);if(V.bub.userData.t>0){V.bub.userData.t-=t;if(V.bub.userData.t<=0)V.bub.visible=false}};
    /* 每格 */
    CR.tick=(t,now)=>{if(!CR_ON||!CR.D)return;CR.gT+=t*(window.__crowdFast?12:1);   /* __crowdFast：只給測試快轉 */CR.idle+=t;const busy=!!CR.chk||selI>=0;
      if(CR.wbT>0){CR.wbT-=t;if(CR.wbT<=0&&CR.wb)CR.wb.visible=false}
      if(!CR.ended){if(!CR.visDone&&CR.D.vis&&CR.gT>80)crVisPrep();if(!CR.visDone&&!CR.vis&&CR.gT>90&&!busy)crVisGo();
        if(CR.catOn&&!CR.cat&&CR.gT>CR.catAt&&!busy)crCatGo()}
      if(!CR.ven&&CR.gT>CR.venAt&&!busy)crVenGo();
      crVisTick(t);crCatTick(t,now);crVenTick(t)};
    /* 棋局事件：開新局、將軍、走子吃子、分勝負 */
    CR.data=(D,o,ex)=>{CR.D=D;if(window.__crowdFast)window.__CR=CR;if(!D)return;const fresh=!(o&&o.last)&&!ex.result;if(o&&o.last)CR.had=true;
      if(fresh&&(CR.ended||CR.had)){CR.had=false;CR.gT=0;CR.idle=0;CR.ended=false;CR.visDone=false;CR.catAt=40+Math.random()*20;CR.catOn=Math.random()<.7;if(CR.cat)CR.cat.out=true}
      if(ex.result&&!CR.ended){CR.ended=true;if(CR.vis){const V=CR.vis;if(ex.result===mySide&&V.ph==="stay"){crPlay(V.B,"cheer");crSay(V.bub,crPick(V.V.cheer)||"贏了！",2.2);setTimeout(crVisBye,2200)}else crVisBye()}if(CR.cat)CR.cat.out=true}};
    CR.chkSet=side=>{if(side&&side!==CR.chk){watchers.forEach(W=>{W.react=1.5});
        if(watchers.length){const W=watchers[Math.random()*watchers.length|0],p=W.B.bot.parent&&W.B.bot.parent.position;if(p){if(!CR.wb)CR.wb=mkBub(0,0,0,4.6);CR.wb.position.set(p.x,p.y+9.5,p.z);crSay(CR.wb,crPick(["哇！將軍！","危險！","這步厲害！","小心老將！"]),2);CR.wbT=2}}
        const V=CR.vis;if(V&&(V.ph==="stay"||V.ph==="hi")){V.hop=.8;crSay(V.bub,side===mySide?crPick(V.V.chk)||"小心，被將軍了！":crPick(V.V.jiang)||"將軍！好棋！",2.2);if(side!==mySide){crPlay(V.B,"cheer");V.act=1.6}}}
      CR.chk=side||null};
    CR.move=(by,cap)=>{CR.idle=0;const V=CR.vis;if(cap&&V&&V.ph==="stay"&&V.act<=0&&by===mySide&&"RNCrnc".includes(cap)){crPlay(V.B,"cheer");V.act=1.8;crSay(V.bub,crPick(V.V.cheer)||"吃得好！",2)}};
    // 意見回饋 248：分出勝負時兩邊都有 5 秒的勝負動畫（endT 倒數；oppRes／mateRes＝win、lose、draw）
    let endT=0,oppRes=null,mateRes=null;const END=5;
    let reach=0,reachT=0,thinking=false,mood=null,glanceT=3,glance=0,mySide="r",oppName="";
    // ---------- 棋子 ----------
    const pieceGeo=(()=>{const pts=[];const R=.485,H=.27,r=.06;   // 意見回饋：棋子加大（格距 1，半徑 .485，鄰子之間還留 .03 的縫）
     pts.push(new T.Vector2(0,0));pts.push(new T.Vector2(R-r,0));for(let i=0;i<=6;i++){const a=-PI/2+i/6*PI/2;pts.push(new T.Vector2(R-r+Math.cos(a)*r,r+Math.sin(a)*r))}
      for(let i=0;i<=6;i++){const a=i/6*PI/2;pts.push(new T.Vector2(R-r+Math.cos(a)*r,H-r+Math.sin(a)*r))}pts.push(new T.Vector2(0,H));return new T.LatheGeometry(pts,72)})();
    // 棋子（意見回饋 218）：不再用自發光（會把顏色洗白）；改成不經過 ACES 色調映射，並用「光色的倒數」把桌面上的暖光抵銷，
    // 陽光照到的字面＝底圖原本的顏色（飽和、字黑），陰影裡照樣變暗，看起來還是真的在光裡
    const NEUT=neutOf(sc);
    // 鏡面反光調弱：對面那排棋子是斜斜地看，補光的大片反光會把字面刷成灰色（遠處的黑子看起來髒），只留一點點漆光
    const pMat=o=>{try{return new T.MeshPhysicalMaterial(Object.assign({metalness:0,specularIntensity:.22,toneMapped:false},o))}catch(e){return new T.MeshStandardMaterial(Object.assign({metalness:0,toneMapped:false},o))}};
    const faceGeo=new T.CircleGeometry(.435,64),faceMat={},bodyMat={};
    const bMat=red=>{const s=red?"r":"b";if(bodyMat[s])return bodyMat[s];const L=LOOK,im=L&&L.pieces?loadImg(L.pieces[s]):null;
      const c=new T.Color(L&&L.hc?pkcbBody(red):richHex(im?rimOf(im):"#E2C48C")).multiply(NEUT);return bodyMat[s]=pMat({color:c,roughness:.42})};   /* 高對比：黑子整顆深色（PKCB） */
    const fMat=(ch,red)=>faceMat[ch+red]||(faceMat[ch+red]=(()=>{const tx=faceTex(ch,red);return pMat({map:tx,color:NEUT,roughness:.5})})());
    const makePiece=p=>{if(GIANT)return gntTake(p);const s=sideOf(p),ch=NAMES[s][p.toUpperCase()],g=new T.Group();const body=new T.Mesh(pieceGeo,bMat(s==="r"));body.castShadow=true;body.receiveShadow=true;g.add(body);
      const f=new T.Mesh(faceGeo,fMat(ch,s==="r"));f.rotation.x=-PI/2;f.position.y=.272;g.add(f);g.userData={p};sc.add(g);return g};
    /* 開發者 11/12「黑洞棋盤太擠，用拉桿可以變大變小棋盤的棋距，不要大得太誇張」：巨盤的格距倍率 GS（1.0～1.6，預設 1.6〔11/14 從 1.3 改成最大〕，記在 xq_bhGS）；
       棋盤、木框、棋子位置、鏡頭一起照倍率放大，角色大小不變＝角色之間變寬 */
    let flip=false;const pos=i=>{const c=i%9,r=i/9|0;return flip?[(4-c)*GS,(4.5-r)*GS]:[(c-4)*GS,(r-4.5)*GS]};
    const at=(g,i,lift)=>{const[x,z]=pos(i);g.position.set(x,TOP+(lift||0),z)};
    /* ---------- 巨盤模式（opt.giant，黑洞星樞棋局）的棋子 ----------
       紅方＝雲河七星的 3D 模型（每種棋子第一個是本體，其他同種的是半透明帶星光藍的「星影分身」），胸前補一面本命字圓牌（bot3d o.gly）；
       黑方＝星樞的棋子：墨色立起來的大棋子、星光金字，面向玩家、輕輕浮動。
       sync 每次重排都會拿掉全部棋子再擺：巨盤模式把拿掉的放回池子（gntPool）重用，不重新載模型 */
    const GNT_X={K:"x_shuai",A:"x_shi",B:"x_spiritgirl",N:"x_miaogirl",R:"x_swordboy",C:"x_martialgirl",P:"x_bing"},GNT_CH={K:"帥",A:"仕",B:"相",N:"傌",R:"俥",C:"炮",P:"兵"},GNT_H=1.55;
    /* 開發者 11/15「七星陸續加入」：還沒加入的那種紅子用無名「木棋靈」（data/tripo_app/x_wood.glb，七種共用；試做紀錄 xiangqi-db/art_try/wood_spirit_1115/紀錄.md），
       前後都貼本命字圓牌（量法：棋子圓心離腳底 0.368、半徑 0.273、盤面內圈 0.82，模型外框寬 0.746）；問 App 的 ptyHas（m/07pty-party.js），沒有這支（舊版、單獨開 3D）就照舊全部用七星 */
    /* 11/18 開發者 iPhone「序局會 lag，boss 慢慢跑出來」：原本淡入只等圖片（inflight），棋子人模型（XQGLB 解析，iPhone 每顆幾百毫秒）淡入後才一顆一顆冒出來。
       GLBW＝這座園子要用的棋子人模型 → 解析好了沒；waitShow 也等它們（照舊最多 6 秒）；淡入前 rd.compile 先把材質的 shader 編好（不在第一格畫面才編）。XQGLB 會記住解析結果，07bh 在邀局卡時就先解析好了 */
    const GLBW={};function gntWaitGlb(u){if(!u||u in GLBW||typeof window.XQGLB!=="function")return;GLBW[u]=0;try{window.XQGLB(u).then(()=>{GLBW[u]=1},()=>{GLBW[u]=1})}catch(e){GLBW[u]=1}}
    const gntGlbReady=()=>{let n=0;for(const k in GLBW){n++;if(!GLBW[k])return false}try{if(n&&typeof window.XQGLY_PEND==="function"&&window.XQGLY_PEND()>0)return false}catch(e){}return true};   /* 11/18 N33-1：bot3d 排隊貼牌子（glyLater）還沒做完也再等一下，淡入時牌子都在 */
    let GALL=false;   /* 11/16 開發者「開頭的黑洞對戰不能用木棋靈，要用所有七星3D角色」：App 傳 ex.allStars（07bh 序局 bh:xu）＝這一盤紅方七種子都用七星，不看誰加入了 */
    const GNT_WOOD="x_wood",GNT_WOODG={u:.5,v:.632,r:.334},gntWood=K=>{if(GALL)return false;try{return typeof window.ptyHas==="function"&&!!GNT_X[K]&&!window.ptyHas(GNT_X[K])}catch(e){return false}};
    /* 開發者 11/12「棋子字太小了，要符合角色背後的棋子」：七星背上本來都揹著一顆大木棋子；從背面正交圖量出那顆棋子的中心（u 由背面看的左邊、v 由頭頂）和半徑，
       圓牌半徑＝棋面（外框的 85%），蓋在他自己的棋子上（量法：scratchpad backs.html）。田飛燕、駱躍梅、雷借花的棋子被頭髮或披風遮住，圓牌貼在遮住的地方 */
    /* 開發者 11/12「宇宙的黑方也是 3D 棋子嗎？如果不是請製作」→ 選「新畫 7 位星樞棋兵」：Gemini 立繪 park/xingshu/xs_*.png → Tripo 靜態站姿 data/tripo_app/xs_*.glb；
       跟七星一樣站在格點上、面向對方、背上補本命字（量法同上）。模型沒骨架，所以不做動作 */
    const GNT_XS={K:"xs_jiang",A:"xs_shi",B:"xs_xiang",N:"xs_ma",R:"xs_che",C:"xs_pao",P:"xs_zu"},GNT_GLYB={K:{u:.5,v:.54,r:.425},A:{u:.5,v:.47,r:.444},B:{u:.5,v:.48,r:.453},N:{u:.5,v:.44,r:.453},R:{u:.5,v:.5,r:.434},C:{u:.49,v:.53,r:.425},P:{u:.5,v:.48,r:.425}};
    /* 開發者 11/15 齊轍換新造型（art_try/swordboy_hero_1115）：棋子改在肚子前、背後是披風，背牌照「被遮住就貼在遮住的地方」貼在棋子背後那個高度（DISK 圓心離腳底 0.383），
       半徑照實際大小跟其他六位相近（外框寬 0.861，含張開的披風）；離線背面圖核對過 */
    const GNT_GLY={K:{u:.5,v:.636,r:.368},A:{u:.49,v:.6,r:.378},B:{u:.53,v:.64,r:.36},N:{u:.5,v:.63,r:.34},R:{u:.5,v:.617,r:.31},C:{u:.5,v:.6,r:.34},P:{u:.5,v:.67,r:.415}};
    const gntPool={},gntCnt={},gntFigs=[],gntStones=[];
    const gntShadow=root=>{const KT=window.XQTOON_KIT;root.traverse(m=>{if(!m.isMesh||m.name==="meGly")return;if(KT&&KT.isHull&&KT.isHull(m)){m.visible=false;m.userData.gntOff=1;return}   /* 水墨描邊的黑殼：半透明的分身會透出一整片黑，分身不描邊 */const ms=(Array.isArray(m.material)?m.material:[m.material]).map(x=>{const c=x.clone();c.transparent=true;c.opacity=.52;c.depthWrite=false;if(c.color)c.color.lerp(new T.Color(0x8FB4FF),.45);if(c.emissive)c.emissive.set(0x1A3A7A);return c});m.material=Array.isArray(m.material)?ms:ms[0];m.castShadow=false})};
    const gntFig=(p,K,blk,bm)=>{const wd=!blk&&gntWood(K),n=gntCnt[p]=(gntCnt[p]||0)+1,body=n===1,g=new T.Group(),inner=new T.Group();g.add(inner);g.userData={p,pk:bm?p+"@"+bm.k:wd?p+"@w":p,wood:wd?1:0,th:GNT_H*.55*(bm?bm.s||1:1),giant:1,body};if(bm)g.scale.setScalar(bm.s||1);
      /* 開發者 11/12「底下踩著的棋子不用放上去，只要站角色即可」：不再墊本命棋子底座，角色直接站在棋盤格點上；
         「把棋子放在每個 3D 角色背後，然後他們要面向對方」：本命字圓牌貼在背上（gly.back），角色轉身面向敵陣（gntTake 依 flip 轉 180 度），玩家從後面看得到字 */
      try{gntWaitGlb("data/tripo_app/"+(blk?GNT_XS[bm?bm.k:K]:wd?GNT_WOOD:GNT_X[K])+".glb")}catch(e){}   /* 11/18 序局卡頓：畫面淡入前也等棋子人模型（見 GLBW） */
      let B=null;try{B=window.XQBot3D&&XQBot3D.figure?XQBot3D.figure({glb:"data/tripo_app/"+(blk?GNT_XS[bm?bm.k:K]:wd?GNT_WOOD:GNT_X[K])+".glb",p:blk?NAMES.b[K]:GNT_CH[K],gly:wd?Object.assign({back:1,front:GNT_WOODG},GNT_WOODG):Object.assign({back:1,front:blk?{u:.5,v:.64,r:.26}:{u:.5,v:.66,r:.28}},(blk?GNT_GLYB:GNT_GLY)[bm?bm.k:K])}):null}catch(e){B=null}   /* 開發者 11/12「雙方正面也要把棋子貼上去」：胸前再貼一個（bot3d.js gly.front） */
      if(!B)return gntStone(p);inner.add(B.bot);g.userData.B=B;gntFigs.push(g);
      /* 放大倍數、位置一律在 inner 自己的座標算（量世界座標再扣掉 inner 的世界位置），不然角色會被拉回棋盤中心 */
      const fitTo=(obj,H)=>{inner.scale.setScalar(1);B.bot.position.set(0,0,0);g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(obj),h=b.max.y-b.min.y;if(!(h>0))return false;
        const o=inner.getWorldPosition(new T.Vector3()),c=b.getCenter(new T.Vector3());B.bot.position.set(o.x-c.x,o.y-b.min.y,o.z-c.z);inner.userData.fs=H/h;inner.scale.setScalar(H/h*FIGK);return true};   /* fs：原本的大小（塔防全局俯視再乘 FIGK） */
      try{fitTo(B.bot,GNT_H*.8)}catch(e){}   /* 模型還沒到、或載不到時的 Q 版棋子人：先縮成差不多高 */
      if(B.glbP)B.glbP.then(ok=>{if(!ok||!B.glb)return;if(!fitTo(B.glb,GNT_H))return;B.glb.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=false}});   /* 不收陰影：棋盤底下的鏡像角色用的是同一批網格，收陰影會被棋盤的影子蓋黑 */   /* 開發者 11/12「黑洞對戰角色全都是本體好了，不要用透明的」：同種的其他棋子也用不透明本體（gntShadow 留著不用） */pwPoke(800)}).catch(()=>{});
      return g};
    let gntStoneTex={};const gntGlyph=ch=>gntStoneTex[ch]||(gntStoneTex[ch]=(()=>{const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");
      const gr=x.createRadialGradient(128,110,10,128,128,128);gr.addColorStop(0,"#2A2F55");gr.addColorStop(.7,"#10132A");gr.addColorStop(1,"#05060D");x.fillStyle=gr;x.beginPath();x.arc(128,128,126,0,TAU);x.fill();
      x.strokeStyle="#E9C46A";x.lineWidth=7;x.beginPath();x.arc(128,128,112,0,TAU);x.stroke();x.lineWidth=2.5;x.beginPath();x.arc(128,128,100,0,TAU);x.stroke();
      for(let i=0;i<26;i++){x.fillStyle=`rgba(255,240,200,${.25+Math.random()*.5})`;const a=Math.random()*TAU,r=60+Math.random()*44;x.fillRect(128+Math.cos(a)*r,128+Math.sin(a)*r,2,2)}
      x.font=`900 128px ${SERIF}`;x.textAlign="center";x.textBaseline="middle";x.shadowColor="rgba(255,214,120,.9)";x.shadowBlur=18;x.fillStyle="#FFE6A3";x.fillText(ch,128,136);
      const t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;else if(T.sRGBEncoding!=null)t.encoding=T.sRGBEncoding;return t})());
    const gntStone=p=>{const s=sideOf(p),ch=NAMES[s][p.toUpperCase()],g=new T.Group(),R0=.46;g.userData={p,th:.55,giant:1,ph:Math.random()*TAU};
      const rim=new T.Mesh(new T.CylinderGeometry(R0,R0,.16,48),new T.MeshStandardMaterial({color:0x1B1F3A,roughness:.35,metalness:.3,emissive:0x101840}));rim.rotation.x=PI/2;
      const fm=new T.MeshBasicMaterial({map:gntGlyph(ch),toneMapped:false}),f1=new T.Mesh(new T.CircleGeometry(R0*.97,48),fm);f1.position.z=.081;
      const glow=new T.Mesh(new T.CircleGeometry(R0*1.5,40),new T.MeshBasicMaterial({color:0x6E8BFF,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));glow.position.z=-.09;
      const st=new T.Group();st.add(rim,f1,glow);st.position.y=R0+.08;g.add(st);g.userData.st=st;gntStones.push(g);return g};
    /* 開發者 11/12「3D 角色變成棋子在對戰的時候也會有相對應的動作表情」：七星照局面做動作（Tripo 綁的 idle／walk／cheer／bow／wave_goodbye_01）——
       自己走子：走路，吃到子接著歡呼；被星樞吃掉一顆：帥揮手示警；贏了全體歡呼、輸了全體鞠躬；做完回待機 */
    const gntAct=(g,k,ms)=>{const B=g&&g.userData&&g.userData.B;if(!B||!B.clips)return;const kk=B.clips[k]?k:({wave:"wave_goodbye_01"})[k]||k;crPlay(B,kk);clearTimeout(g.userData.actT);if(ms)g.userData.actT=setTimeout(()=>{crPlay(B,"idle")},ms);pwPoke(ms||1500)};
    const gntReact=(g,by,cap)=>{if(g&&g.userData&&g.userData.B){gntAct(g,"walk",cap?(RDM?480:660):720);if(cap)setTimeout(()=>gntAct(g,"cheer",1900),RDM?490:670)}
      if(sideOf(cap&&cap.userData&&cap.userData.p||"a")==="r"&&cap.userData.B){try{if(window.XQ_BHBELL)window.XQ_BHBELL()}catch(e){}   /* 星樞吃掉七星：一聲極低的鐘 */const k=Object.values(pieces).find(x=>x&&x.userData&&x.userData.B&&x.userData.p==="K");if(k)gntAct(k,"wave",1700)}};
    let gntRes=null,GBOSS=null,GBOSSK="";   /* 黑洞陣地塔防守關（m/07bht-td.js ex.bhBoss＝{k:模型用哪種星樞棋兵,s:放大}）：黑方的將換成那個模型、放大 */
    /* ---------- 開發者 11/12 選 Gemini 方案 A「星塵坍縮」＋加分點子「星光排隊當吃子區」「連續吃子音階上升」（story/gemini_app/120）----------
       被吃的角色先閃光（光暈），往胸口坍縮成一個光點（縮放，不改材質），再爆成星塵（Points 60／大子 110 顆）：
       紅吃黑＝金色星塵往上飄；黑吃紅＝紫黑星塵被地上的漩渦吸下去。吃車馬炮（和將帥）多一圈貼地震波。
       接著一顆寫著棋名的小星飛到棋盤外的星軌排隊（紅方吃到的排在右側、從紅方底線往中間；黑方吃到的排在左側），兼當吃子區。
       4 手內又吃子＝連擊：特效快一點（最多快 20%），吃子聲一次高一個全音（07bh bhCapSnd）。減少動態：只淡出、不噴星塵、不飛星 */
    const GBIG={R:1,N:1,C:1,K:1},GSTAR_ORD="RNCBAPK";let gntPly=0,gntCmb={n:0,ply:-9},gntStarG=null,gntGlowT=null;
    const gntGlow=()=>gntGlowT||(gntGlowT=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.25,"rgba(255,255,255,.7)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})());
    const gntFx=o=>{o.userData.giant=1;sc.add(o);return o},gntUnfx=o=>{if(!o)return;sc.remove(o);if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()};
    const gntStarLay=board=>{const B0=CAPBS||capBase(null,null),have={r:{},b:{}};board.forEach(p=>{if(p){const s=sideOf(p),k=p.toUpperCase();have[s][k]=(have[s][k]||0)+1}});
      const xs=[pos(0)[0],pos(8)[0]],xR=Math.max(...xs)+1.5,xL=Math.min(...xs)-1.5,zr=pos(85)[1],zb=pos(4)[1],out=[];
      for(const s of["b","r"]){const by=s==="b"?"r":"b",x=by==="r"?xR:xL,z0=by==="r"?zr:zb,dz=Math.sign((by==="r"?zb-zr:zr-zb)||1)*.62;let n=0;
        for(const k of GSTAR_ORD){const m=(B0[s][k]||0)-(have[s][k]||0);for(let j=0;j<m;j++)out.push({s,k,x,y:TOP+1.1,z:z0+dz*n++})}}return out};
    const gntStarSp=(o,sz)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:gntGlyph(NAMES[o.s][o.k]),transparent:true,depthWrite:false}));sp.scale.setScalar(sz||.5);return sp};
    const gntStars=board=>{if(gntStarG){sc.remove(gntStarG);gntStarG.children.forEach(o=>o.material.dispose())}gntStarG=gntFx(new T.Group());
      for(const o of gntStarLay(board)){const gl=new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:o.s==="b"?0xFFD98A:0xB46BFF,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false}));
        gl.scale.setScalar(.95);gl.position.set(o.x,o.y,o.z);const sp=gntStarSp(o);sp.position.copy(gl.position);gntStarG.add(gl,sp)}};
    const gntBurst=(cap,red,big,spd,onEnd)=>{const C0=new T.Vector3();cap.getWorldPosition(C0);C0.y+=GNT_H*.55;const s0=cap.scale.x||1;
      if(RDM){anims.push({t:0,d:.45,f:p=>cap.scale.setScalar(s0*Math.max(.01,1-p)),end:()=>{cap.scale.setScalar(s0);onEnd(C0)}});return}
      const col=new T.Color(red?0xFFD98A:0xB46BFF),col2=new T.Color(red?0x8FD3FF:0x5A0F2E),d1=.28*spd,d2=.42*spd,d3=.7*spd;
      const halo=gntFx(new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:col,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})));halo.position.copy(C0);halo.scale.setScalar(.3);
      const burst=()=>{const N=big?110:60,P0=new Float32Array(N*3),V=[];for(let i=0;i<N;i++){P0[i*3]=C0.x;P0[i*3+1]=C0.y;P0[i*3+2]=C0.z;const th=Math.random()*TAU,ph=Math.acos(2*Math.random()-1),v=(red?1.5:2)*(.4+Math.random());
          V.push([Math.sin(ph)*Math.cos(th)*v,Math.cos(ph)*v*(red?1:.6),Math.sin(ph)*Math.sin(th)*v])}
        const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(P0,3));
        const pts=gntFx(new T.Points(geo,new T.PointsMaterial({map:gntGlow(),color:col,size:big?.24:.17,transparent:true,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true})));
        let ring=null,vort=null;
        if(big){ring=gntFx(new T.Mesh(new T.RingGeometry(.9,1,48),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})));ring.rotation.x=-PI/2;ring.position.set(C0.x,TOP+.05,C0.z);ring.scale.setScalar(.2)}
        if(!red){vort=gntFx(new T.Mesh(new T.CircleGeometry(1.2,40),new T.MeshBasicMaterial({map:gntGlow(),color:col2,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})));vort.rotation.x=-PI/2;vort.position.set(C0.x,TOP+.04,C0.z)}
        anims.push({t:0,d:d3,f:p=>{const A=geo.attributes.position.array,tt=p*d3,e=ease(p),CP=cam.position;
            for(let i=0;i<N;i++){const v=V[i];let x,y,z;if(red){x=C0.x+v[0]*tt;y=C0.y+v[1]*tt+.45*tt*tt;z=C0.z+v[2]*tt}
              else{const r=1.3*(1-e)+.15,a=p*3.2,c=Math.cos(a),s=Math.sin(a),ox=v[0]*tt*r,oz=v[2]*tt*r;x=C0.x+ox*c-oz*s;z=C0.z+ox*s+oz*c;y=Math.max(TOP+.02,C0.y+v[1]*tt-1.6*p*p)}
              const dx=x-CP.x,dy=y-CP.y,dz=z-CP.z;if(dx*dx+dy*dy+dz*dz<.3)y=-99;A[i*3]=x;A[i*3+1]=y;A[i*3+2]=z}   /* 太靠近鏡頭的星塵藏起來，第一人稱不會糊一片 */
            geo.attributes.position.needsUpdate=true;pts.material.opacity=1-e;halo.material.opacity=Math.max(0,.9-p*2);halo.scale.setScalar(.6+p*.9);
            if(ring){ring.scale.setScalar(.3+e*2.6);ring.material.opacity=.8*(1-p)}if(vort){vort.material.opacity=.75*Math.sin(p*PI);vort.rotation.z-=.22;vort.scale.setScalar(1.3-p*.9)}},
          end:()=>{[pts,halo,ring,vort].forEach(gntUnfx)}})};
      anims.push({t:0,d:d1+d2,f:p=>{const T0=p*(d1+d2),a=Math.min(1,T0/d1),b=Math.max(0,(T0-d1)/d2),k=Math.max(.02,1-ease(b)),w=1+.1*Math.sin(a*PI);
          halo.material.opacity=Math.min(1,a*1.3);halo.scale.setScalar(.4+a*1.5-b*1.3);cap.scale.set(s0*w*k,s0*k*k,s0*w*k);cap.rotation.y+=b*.3},
        end:()=>{cap.scale.setScalar(s0);onEnd(C0);burst()}})};
    const gntFly=(A,o,done)=>{const sp=gntFx(gntStarSp(o)),B=new T.Vector3(o.x,o.y,o.z);
      anims.push({t:0,d:.55,f:p=>{sp.position.lerpVectors(A,B,ease(p));sp.position.y+=Math.sin(p*PI)*1.6;sp.scale.setScalar(.25+.25*p)},end:()=>{gntUnfx(sp);done()}})};
    /* ---------- 開發者 11/12「請 Gemini 製作黑洞星樞棋兵每一位的吃子動畫，就像黑洞一樣吸進去讓子消失」（story/gemini_app/130，Gemini 設計）----------
       共用「微型黑洞」：純黑事件視界（球）＋紫色相加混色吸積盤（轉）＋淡藍扭曲環（反轉）；七種星樞棋兵只換黑洞位置和吸法：
       將＝目標腳下平躺的大黑洞，往下拉長沉進去（down）；士＝胸前 X 形雙吸積盤，邊轉邊縮進交叉點（spin）；象＝目標背後直立的門，往後拉長吸走（pull）；
       馬＝目標側邊，先往前被拉偏再急轉吸入（L）；車＝車頭前方，瞬間拉成細條（noodle）；砲＝頭頂平躺黑洞，往上捲進去（up）；卒＝胸口的小黑洞，抖著被揉碎（crush）。
       0.25 秒開洞 → 0.5 秒吸入 → 0.3 秒關洞（閃一下），接著照舊小星飛去星軌；被吸的角色還原大小位置後才放回池子 */
    const gntHole=(r,flat,x2)=>{const g=new T.Group();g.userData.giant=1;const mk=(geo,col,op)=>new T.Mesh(geo,new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
      const core=new T.Mesh(new T.SphereGeometry(r*.42,24,16),new T.MeshBasicMaterial({color:0x000000})),disk=mk(new T.RingGeometry(r*.44,r*1.15,48),0xD08CFF,1),halo=mk(new T.RingGeometry(r*1.15,r*1.9,48),0x7FA0FF,.55);
      const rot=new T.Group();rot.add(disk,halo);if(x2){const d2=disk.clone();d2.rotation.y=PI/2;rot.add(d2)}if(flat)rot.rotation.x=-PI/2;
      const gl=new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:0x9B5CFF,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));gl.scale.setScalar(r*3.4);   /* 實測吸積盤太淡、只看到一顆黑球 → 外面再罩一圈紫光 */
      g.add(gl,core,rot);g.userData.disk=disk;g.userData.halo=halo;return gntFx(g)};
    const gntSuck=(cap,mv,onEnd)=>{const K=mv.K,[tx,tz]=pos(mv.t),[fx,fz]=pos(mv.f),dl=Math.hypot(tx-fx,tz-fz)||1,ux=(tx-fx)/dl,uz=(tz-fz)/dl,G=GS,H=GNT_H;let hp,flat=false,r=.6*G,mode;
      if(K==="K"){hp=[tx,TOP+.05,tz];flat=true;r=.95*G;mode="down"}else if(K==="A"){hp=[tx,TOP+H*.6,tz];r=.5*G;mode="spin"}else if(K==="B"){hp=[tx+ux*.75*G,TOP+H*.55,tz+uz*.75*G];r=.8*G;mode="pull"}
      else if(K==="N"){hp=[tx-uz*.95*G,TOP+H*.5,tz+ux*.95*G];r=.55*G;mode="L"}else if(K==="R"){hp=[tx+ux*.55*G,TOP+H*.55,tz+uz*.55*G];r=.6*G;mode="noodle"}
      else if(K==="C"){hp=[tx,TOP+H*1.5,tz];flat=true;r=.6*G;mode="up"}else{hp=[tx,TOP+H*.55,tz];r=.3*G;mode="crush"}
      const HP=new T.Vector3(hp[0],hp[1],hp[2]),ho=gntHole(r,flat,K==="A");ho.position.copy(HP);if(!flat)ho.lookAt(cam.position.x,HP.y,cam.position.z);ho.scale.setScalar(.01);
      try{if(window.XQ_BHSUCK)window.XQ_BHSUCK(K)}catch(e){}
      const P0=cap.position.clone(),R0=cap.rotation.clone(),s0=cap.scale.x||1,CP=mode==="L"?new T.Vector3(P0.x+ux*.9*G,P0.y+H*.3,P0.z+uz*.9*G):new T.Vector3((P0.x+HP.x)/2,(P0.y+HP.y)/2+H*.2,(P0.z+HP.z)/2),d1=.25,d2=.5,d3=.3,Q=new T.Vector3();
      anims.push({t:0,d:d1+d2+d3,f:p=>{const T0=p*(d1+d2+d3),a=Math.min(1,T0/d1),b=Math.max(0,Math.min(1,(T0-d1)/d2)),c=Math.max(0,(T0-d1-d2)/d3);
          ho.scale.setScalar(Math.max(.01,ease(a)*(1-ease(c))+(c>0&&c<.25?.25*Math.sin(c*4*PI):0)));ho.userData.disk.rotation.z+=.22;ho.userData.halo.rotation.z-=.09;
          if(c>0){cap.visible=false;return}if(b<=0)return;const e=ease(b);
          if(mode==="down"){cap.scale.set(s0*Math.max(.03,1-.92*e),s0*(1+3*e),s0*Math.max(.03,1-.92*e));cap.position.y=P0.y-H*2*e*e}
          else if(mode==="up"){cap.scale.set(s0*Math.max(.03,1-.85*e),s0*Math.max(.04,1-.92*e),s0*Math.max(.03,1-.85*e));cap.position.y=P0.y+(HP.y-H*.25-P0.y)*e}
          else if(mode==="spin"){cap.rotation.y=R0.y+e*14;cap.scale.setScalar(s0*Math.max(.02,1-e));cap.position.y=P0.y+(HP.y-H*.5-P0.y)*e}
          else if(mode==="crush"){const k=Math.max(.02,1-e),j=()=>.7+Math.random()*.6;cap.scale.set(s0*k*j(),s0*k*j(),s0*k*j())}
          else{const q=mode==="noodle"?Math.min(1,e*1.7):e,m1=1-q;Q.set(m1*m1*P0.x+2*m1*q*CP.x+q*q*HP.x,m1*m1*P0.y+2*m1*q*CP.y+q*q*(HP.y-H*.4),m1*m1*P0.z+2*m1*q*CP.z+q*q*HP.z);cap.position.copy(Q);
            cap.lookAt(HP.x,Q.y,HP.z);const st=mode==="noodle"?5:3;cap.scale.set(s0*Math.max(.02,1-.95*q),s0*Math.max(.03,1-.85*q),s0*(1+st*q*(1-.6*q)))}},   /* 潮汐力：朝黑洞那一軸拉長、另外兩軸壓細（麵條化） */
        end:()=>{cap.visible=true;cap.scale.setScalar(s0);cap.rotation.copy(R0);cap.position.copy(P0);fxFade([fxGlow(HP.x,HP.y,HP.z,0xD9B8FF,1.5)],.35);
          ho.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});sc.remove(ho);onEnd(HP.clone())}})};
    const gntCapFx=(cap,by,board,mv)=>{const red=by==="r",cp=cap.userData&&cap.userData.p||"p",K=String(cp).toUpperCase(),big=!!GBIG[K];
      gntCmb.n=gntPly-gntCmb.ply<=4?gntCmb.n+1:1;gntCmb.ply=gntPly;const spd=Math.max(.8,1-.07*(gntCmb.n-1));
      try{if(window.XQ_BHCAP)window.XQ_BHCAP(gntCmb.n,red,big)}catch(e){}
      const L=gntStarLay(board).filter(o=>o.s===sideOf(cp)&&o.k===K),tgt=L[L.length-1]||null;
      const after=C0=>{gntDrop(cap);capDone();const fin=()=>layoutCaptured(board);if(tgt&&!RDM)gntFly(C0,tgt,fin);else fin()};
      if(!RDM&&mv&&mv.K){if(red)gntSuck(cap,{K:mv.K==="K"?"K":"B",f:mv.f,t:mv.t},C0=>{gntSpark(C0,0xFFD98A,big?120:80,1.6,.7);after(C0)});else gntSuck(cap,mv,after)}else gntBurst(cap,red,big,spd,after)};   /* hspx 開發者 11/12「星樞棋兵被吃掉後，也要有消失在黑洞的動畫」：紅方撞完，被吃的子背後開黑洞往後吸走（帥＝腳下黑洞往下沉），洞關起來噴金色星塵 */   /* 黑方星樞棋兵吃子：黑洞吸入；紅方照舊星爆 */
    const gntTake=p=>{const bm=p==="k"&&GBOSS&&GNT_XS[GBOSS.k]?GBOSS:null,q=gntPool[bm?p+"@"+bm.k:sideOf(p)==="r"&&gntWood(p.toUpperCase())?p+"@w":p];let g=q&&q.pop();if(g&&g.userData.ped){const[pb,pf,K]=g.userData.ped;pb.material=bMat(true);pf.material=fMat(NAMES.r[K],true)}   /* 換造型（refreshLook）會把舊的棋子材質丟掉，重用的底座要換新的 */if(!g){const K=p.toUpperCase();g=sideOf(p)==="r"?(GNT_X[K]?gntFig(p,K):gntStone(p)):(GNT_XS[K]?gntFig(p,K,true,bm):gntStone(p))}g.visible=true;if(g.userData.capS0){g.scale.setScalar(g.userData.capS0);delete g.userData.capS0}g.rotation.set(0,g.userData.B?((sideOf(p)==="r")!==flip?PI:0):0,0);if(p==="k")gntTxHide(g,!!(GBOSS&&GBOSS.k==="taixu"));sc.add(g);return g};
    /* 11/14 太虛星尊（ex.bhBoss＝{k:"taixu"}）：黑將照常是一顆棋子（走子、將軍、將死的邏輯都不動），只把它的外觀藏起來；
       魔王模型和三招魔法由 App 的 m/07bhf-bossfx.js 用 fxApi() 接 bossfx3d.js 畫，魔王每一格跟著這顆將的位置走。換回別的守關或一般局時外觀放回來 */
    const gntTxHide=(g,on)=>{const u=g.userData;if(on){if(u.txHid)return;u.txHid=g.children.filter(c=>c.visible);u.txHid.forEach(c=>{c.visible=false})}else if(u.txHid){u.txHid.forEach(c=>{c.visible=true});delete u.txHid}};
    const gntDrop=g=>{sc.remove(g);if(g&&g.userData&&g.userData.giant){const p=g.userData.pk||g.userData.p;(gntPool[p]||(gntPool[p]=[])).push(g)}};
    /* ---------- 開發者 11/12 選 ChatGPT 推薦套（story/chatgpt_app/128）：黑洞每種棋子的專屬走法動作 ----------
       帥＝星冕御步（腳下光環、平穩移駕、到點收束）；仕＝宮紋換位（九宮線亮起、斜滑）；相＝象田飛渡（低拋物線飛過田字、象眼亮星、田字框閃）；
       傌＝踏星躍日（先往馬腿踏半步、馬腿亮星、高跳、地上留 L 形星痕）；俥＝星軌快衝（蓄力→直線衝刺→急停回彈，拖一道光痕）；
       炮＝一般滑行，隔子吃子時炮架上方開星門、炮高拋越過（炮架星門）；兵＝小步前踏，過河那一步河界亮波紋、兩側閃光刃（渡河開鋒）。
       走子 0.35～0.72 秒；光效都是線、光環、光點（不用大量粒子）；減少動態：0.3 秒直線滑過去。鏡像那組是同一批物件，動作自動同步 */
    const GMQ=new T.Quaternion(),GMQ2=new T.Quaternion(),GMA=new T.Vector3(),GUPY=new T.Vector3(0,1,0);
    const fxLine=(pts,col,op)=>{const m=gntFx(new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p=>new T.Vector3(p[0],p[1],p[2]))),new T.LineBasicMaterial({color:col,transparent:true,opacity:op==null?.9:op,depthWrite:false,toneMapped:false})));return m};
    const fxRing=(x,z,col,r)=>{const m=gntFx(new T.Mesh(new T.RingGeometry(r*.8,r,40),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending})));m.rotation.x=-PI/2;m.position.set(x,TOP+.03,z);return m};
    const fxGlow=(x,y,z,col,s)=>{const m=gntFx(new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:col,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));m.position.set(x,y,z);m.scale.setScalar(s||.8);return m};
    const fxFade=(objs,d,delay)=>{const L0=objs.filter(Boolean);for(const o of L0)o.userData.op0=o.material.opacity;anims.push({t:-(delay||0),d,f:p=>{p=Math.max(0,p);for(const o of L0)o.material.opacity=o.userData.op0*(1-p)},end:()=>L0.forEach(gntUnfx)})};
    /* ---------- hspx 1086（開發者 11/12）：黑洞吃子＋絕殺的運鏡／分鏡（ChatGPT 141 號 story/chatgpt_app/141_運鏡分鏡_ChatGPT回覆.md）----------
       分鏡關鍵格 {t 秒, c 鏡頭 {y,p,z,f＝盯哪一顆子}, ts 時間縮放, sh 鏡頭震 [強度,秒], fl 閃白 [強度,秒], h＝從命中那一刻起算}。
       命中（停格、強震、白閃）照真正撞到的時間觸發（cineHit），不照秒數，動畫快慢不同也對得上。減少動態：不運鏡、不震、不閃、不停格 */
    const GCAP={fin:{su:.6,s:1.35},norm:{su:.35,s:1.2}},GHIT={fin:{hs:.2,sh:[.75,.22],fl:[.95,.06]},norm:{hs:.08,sh:[.28,.1],fl:[.45,.04]}};
    const GCINE={fin:[{t:0,c:{y:.6,p:.45,z:.65,f:"a"},ts:1},{t:.15,c:{y:.55,p:.38,z:.55,f:"R"},ts:1},{t:.6,c:{y:.52,p:.34,z:.62,f:"a"},ts:.75},{t:1.2,c:{y:.5,p:.32,z:.5,f:"a"},ts:.55,sh:[.12,.18]},
        {h:1,t:.2,c:{y:.58,p:.44,z:.66,f:"a"},ts:.6,sh:[.35,.25],fl:[.35,.05]},{h:1,t:.5,ts:1},{h:1,t:.77,c:{y:.62,p:.48,z:.78,f:"k"},ts:1}],
      norm:[{t:.35,ts:.85},{h:1,t:.08,ts:1,sh:[.12,.15]}]};
    const GMATE={tea:{tm:{ln:[.25,1.2],as:[1.2,2.15],lk:2.15,ds:[2.45,3.45],end:4.6},k:[{t:0,c:{y:.62,p:.48,z:.78,f:"k"}},{t:.25,c:{y:.65,p:.72,z:.82,f:"k"}},{t:1.2,c:{y:.88,p:.6,z:.62,f:"k"},sh:[.08,.25]},
        {t:2.15,sh:[.12,.15],fl:[.25,.05]},{t:2.45,c:{y:.82,p:.5,z:.54,f:"k"}},{t:3.45,c:{y:.72,p:.45,z:.58,f:"k"}},{t:4.35,c:{y:.7,p:.42,z:.62,f:"k"}}]},   /* ChatGPT 原本最後拉到 .72／.82，近景對焦會滑回棋盤中心、茶霧跑到角落；改成維持近景，對話框跳出時茶霧在畫面中間 */
      norm:{tm:{ln:[.15,.85],as:[.85,1.75],lk:1.6,ds:[1.75,2.65],end:3.2},k:[{t:0,c:{y:.64,p:.6,z:.85,f:"k"}},{t:.3,c:{y:.66,p:.68,z:.9,f:"k"}},{t:1,c:{y:.78,p:.55,z:.68,f:"k"},sh:[.08,.18]},
        {t:1.75,fl:[.22,.04]},{t:2.65,c:{y:.68,p:.5,z:.9,f:"k"}}]}};
    let FXTS=1,HSTOP=0,CINE=null,SHK=null,CAPBUSY=0,CAPB_T=0,MATED=null,LBK="";const GTV=new T.Vector3();
    const capDone=()=>{CAPBUSY=Math.max(0,CAPBUSY-1)};
    /* 第 9 輪 F1（Gemini 改善單 6「一般落子聲音與視覺回饋」）：一般走子落地那一刻——落點漣漪＋塵（園子＝木屑色、黑洞＝星光），並敲一聲落子聲（XQ_LAND，01-board 照落子音效材質） */
    /* 第 10 輪 F1（Gemini：「漣漪太淡，截圖看不清楚」）：園子淺色木桌上改用深棕外環＋亮色內閃兩層，擴散到約 1.6 格、停留 0.8 秒（前 35% 不淡），塵粒加多加大；黑洞照樣星光加法混合但加粗。減少動態、省電模式仍只出聲 */
    const landFx=(ti,giant)=>{try{if(window.XQ_LAND)window.XQ_LAND(giant)}catch(e){}if(RDM||PW.on)return;const[x,z]=pos(ti),col=giant?0xBFD8FF:0x6B4A22,hi=giant?0xFFFFFF:0xFFF2D0,dust=giant?0xBFD8FF:0xC9A66B,bl=giant?T.AdditiveBlending:T.NormalBlending,s0=giant?GS:1;
      const ring=(a,b,c,o)=>{const m=new T.Mesh(new T.RingGeometry(a,b,48),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide,blending:bl}));m.rotation.x=-PI/2;m.position.set(x,TOP+.012,z);m.scale.setScalar(s0);sc.add(m);return m};
      const r=ring(.34,.47,col,.85),r2=ring(.36,.42,hi,.95);r2.position.y=TOP+.014;
      const N=giant?20:16,P=new Float32Array(N*3),V=[];for(let i=0;i<N;i++){const a=Math.random()*TAU,v=.5+Math.random()*.7;V.push([Math.cos(a)*v,.6+Math.random()*.7,Math.sin(a)*v]);P[i*3]=x;P[i*3+1]=TOP+.05;P[i*3+2]=z}
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(P,3));const pt=new T.Points(geo,new T.PointsMaterial({color:dust,size:giant?.13:.1,transparent:true,opacity:.95,depthWrite:false,blending:bl}));sc.add(pt);
      anims.push({t:0,d:.8,f:p=>{const e=1-Math.pow(1-p,2),k=p<.35?1:1-(p-.35)/.65,tt=p*.6,A=geo.attributes.position.array;r.scale.setScalar((1+e*3.2)*s0);r.material.opacity=.85*k;r2.scale.setScalar((1+e*1.6)*s0);r2.material.opacity=.95*Math.max(0,1-p*2.5);
          for(let i=0;i<N;i++){A[i*3]=x+V[i][0]*tt*s0;A[i*3+1]=Math.max(TOP+.02,TOP+.05+V[i][1]*tt-1.6*tt*tt);A[i*3+2]=z+V[i][2]*tt*s0}geo.attributes.position.needsUpdate=true;pt.material.opacity=.95*k},
        end:()=>{for(const m of[r,r2]){sc.remove(m);m.geometry.dispose();m.material.dispose()}sc.remove(pt);geo.dispose();pt.material.dispose()}})};let GBEAMT=null;
    const gntBeamT=()=>GBEAMT||(GBEAMT=(()=>{const c=document.createElement("canvas");c.width=4;c.height=128;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,"#000");g.addColorStop(.55,"#5a4a2a");g.addColorStop(.9,"#fff");g.addColorStop(1,"#fff");x.fillStyle=g;x.fillRect(0,0,4,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})());   /* 光柱：底下最亮、往上淡掉（不然像一片平的長方形） */
    const gntMateAfter=(board,by)=>{try{const X=window.XQCore;return!!(X&&X.legal)&&X.legal(board,by==="r"?"b":"r").length===0}catch(e){return false}};
    const fxShake=(a,d)=>{if(RDM||TDC||!(a>0))return;SHK={a,d:Math.max(.05,d),t0:null}};
    const fxShakeTick=now=>{const S=SHK;if(!S)return;if(S.t0==null)S.t0=now;const k=(now-S.t0)/1000/S.d;if(k>=1){SHK=null;return}const m=S.a*(1-k)*.32*GS;
      cam.position.x+=(Math.random()*2-1)*m;cam.position.y+=(Math.random()*2-1)*m*.6;cam.position.z+=(Math.random()*2-1)*m};
    const fxFlash=(a,d)=>{if(RDM||TDC||!(a>0))return;   /* 塔防固定鏡頭：不准全螢幕白閃（11/14 爽度第一批） */let D=el.querySelector(".pk-flash");if(!D){D=document.createElement("div");D.className="pk-flash";D.style.cssText="position:absolute;inset:0;pointer-events:none;background:#fff;opacity:0;z-index:6";el.appendChild(D)}
      D.style.transition="none";D.style.opacity=String(Math.min(.85,a));clearTimeout(D._t);D._t=setTimeout(()=>{D.style.transition="opacity .32s ease-out";D.style.opacity="0"},Math.max(40,d*1000))};
    const camSet=c=>{if(!c||RDM||!GIANT||TDC)return;gntView({y:c.y,p:c.p,z:c.z});let f=c.f;if(f==="k"&&CINE&&CINE.lp)f=CINE.lp;
      if(f){const g=Object.values(pieces).find(o=>o&&o.userData&&o.userData.p===f)||(CINE&&CINE.x||[]).find(o=>o&&o.userData&&o.userData.p===f);GFOC=(g&&MATED&&MATED.g===g?MATED.an:g)||null}};
    const cineGo=(keys,o)=>{if(RDM||!GIANT)return;o=o||{};CINE={k:keys,i:0,t0:null,x:o.x||[],lp:o.lp||null,hit:null,H:o.hit||null};pwPoke(9000)};
    const cineTick=now=>{const C=CINE;if(!C)return;if(C.t0==null)C.t0=now;const s=(now-C.t0)/1000;if(s>9){CINE=null;FXTS=1;return}
      while(C.i<C.k.length){const k=C.k[C.i];if(k.h&&C.hit==null)break;if((k.h?(now-C.hit)/1000:s)<k.t)break;C.i++;camSet(k.c);if(k.ts!=null&&!TDC)FXTS=k.ts;if(k.sh)fxShake(k.sh[0],k.sh[1]);if(k.fl)fxFlash(k.fl[0],k.fl[1])}
      if(C.i>=C.k.length){CINE=null;FXTS=1}};
    /* 命中：停格、震、閃白、兩圈震波貼棋盤擴散、光柱沖天 */
    const cineHit=(x,z,fin)=>{const now=performance.now(),C=CINE,H=C&&C.H||(fin?GHIT.fin:GHIT.norm),G=GS;if(C&&C.hit==null)C.hit=now;
      if(!RDM){HSTOP=now+(TDC?(TDFX>=2?40:0):H.hs*1000);fxShake(H.sh[0],H.sh[1]);fxFlash(H.fl[0],H.fl[1])}   /* 塔防：一般吃子停格 40ms（簡化不停格） */
      try{if(window.XQ_BHHIT)window.XQ_BHHIT(fin?1:.6)}catch(e){}
      const sw=(dl,sz,col)=>{const r=fxRing(x,z,col,1);r.scale.setScalar(.2);anims.push({t:-dl,d:.55,f:p=>{p=Math.max(0,p);r.scale.setScalar((.2+ease(p)*sz)*G);r.material.opacity=.95*(1-p)},end:()=>gntUnfx(r)})};
      sw(0,fin?3.8:2.6,0xFFE6A0);sw(.08,fin?2.6:1.8,0xFFFFFF);
      const col=gntFx(new T.Mesh(new T.CylinderGeometry(.5*G,.25*G,9,24,1,true),new T.MeshBasicMaterial({map:gntBeamT(),color:0xFFE3A0,transparent:true,opacity:fin?.6:.4,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})));col.position.set(x,TOP+4.5,z);
      const o0=col.material.opacity;anims.push({t:0,d:.7,f:p=>{col.material.opacity=o0*(1-p);col.scale.set(1+p*.6,1,1+p*.6)},end:()=>gntUnfx(col)});
      fxFade([fxGlow(x,TOP+GNT_H*.6,z,0xFFFFFF,(fin?4.5:3)*G)],.45)};
    /* 金色星塵噴一下（紅方吃子：被吃的星樞棋兵吸進黑洞、洞關起來那一下） */
    const gntSpark=(C,col,N,sp,d)=>{const P=new Float32Array(N*3),V=[];for(let i=0;i<N;i++){P[i*3]=C.x;P[i*3+1]=C.y;P[i*3+2]=C.z;const th=Math.random()*TAU,ph=Math.acos(2*Math.random()-1),v=sp*(.4+Math.random());V.push([Math.sin(ph)*Math.cos(th)*v,Math.cos(ph)*v,Math.sin(ph)*Math.sin(th)*v])}
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(P,3));const pts=gntFx(new T.Points(geo,new T.PointsMaterial({map:gntGlow(),color:col,size:.22,transparent:true,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true,toneMapped:false})));
      anims.push({t:0,d,f:p=>{const A=geo.attributes.position.array,tt=p*d;for(let i=0;i<N;i++){const v=V[i];A[i*3]=C.x+v[0]*tt;A[i*3+1]=C.y+v[1]*tt+.3*tt*tt;A[i*3+2]=C.z+v[2]*tt}geo.attributes.position.needsUpdate=true;pts.material.opacity=1-ease(p)},end:()=>gntUnfx(pts)})};
    /* hspx 1086（開發者 11/12 選「星盤閉合＋化氣為茶（合體）」；一般黑洞局用同一套簡化版＝化星砂、不化茶）：
       等吃子特效播完 → 九宮八個宮點拉星線到將腳下、一條條收進去 → 將頭上浮出星盤環、轉 2.5 圈「喀」一聲停正 → 將從頭往下消融成茶霧（青綠＋金）／星砂 → 茶霧盤旋，跳對話框（done）。
       o＝{sq 被將死的將（帥）在哪一格, tea 序局, cam 要不要運鏡, snd(事件) 音效：start/lock/tea/dust, done()}；將消融後藏起來，盤面換了（下一盤、復盤）才放回來 */
    const mateFx=o=>{o=o||{};let fired=false;const done=()=>{if(fired)return;fired=true;try{o.done&&o.done()}catch(e){}},snd=k=>{try{o.snd&&o.snd(k)}catch(e){}};
      const k0=CAPKEY;   /* W277：還在等吃子播完，玩家就重開了一盤：不要拿新一盤的將來消融 */
      const go=()=>{if(CAPKEY!==k0){done();return}const g=pieces[o.sq];if(!g||!g.parent){done();return}
        const tea=!!o.tea,M=tea?GMATE.tea:GMATE.norm,TM=M.tm,[kx,kz]=pos(o.sq),G=GS,s0=g.scale.x||1,HH=GNT_H*s0*(g.userData&&g.userData.txHid&&GBOSS&&GBOSS.h>0?GBOSS.h:1);FXTS=1;   /* 11/14 太虛星尊（黑將外觀藏著、魔王 bossfx3d 跟著這顆將的縮放一起消融）：星盤環、茶霧照魔王的高度（ex.bhBoss.h 倍） */
        const gk=CAPKEY,stale=()=>CAPKEY!==gk,back=()=>{g.visible=true;g.scale.setScalar(s0)};   /* 11/30 開發者實機：星門圍城輸了馬上「再打一次」，新局畫好後舊的消融才播完、把新局的帥藏起來（新局第一步前都看不到帥）。換了一盤（gid／開局不同）就把帥還原、不藏 */
        const hide=()=>{if(stale()){back();return}const an=gntFx(new T.Object3D());an.position.set(kx,TOP,kz);if(GFOC===g)GFOC=an;g.visible=false;g.scale.setScalar(s0);MATED={g,s0,k:LBK,an}};   /* 將藏起來後鏡頭還盯著那一格（gntOn 看不到藏起來的子會鬆開對焦、畫面跳走） */
        snd("start");pwPoke(9000);
        if(RDM){anims.push({t:0,d:.9,rt:1,f:p=>{if(stale())back();else g.scale.set(s0,s0*Math.max(.01,1-p),s0)},end:()=>{hide();done()}});return}
        if(o.cam!==false)cineGo(M.k,{lp:g.userData.p});
        const gold=0xFFD98A,c1=tea?0x7FE6CF:0x8FA8FF,row=Math.floor(o.sq/9),r0=row<5?0:7,L=[];
        for(let r=r0;r<r0+3;r++)for(let c=3;c<6;c++){const i=r*9+c;if(i!==o.sq){const[x,z]=pos(i);L.push({x,z,m:fxLine([[x,TOP+.05,z],[kx,TOP+.05,kz]],0xFFE6A0,0)})}}
        const foot=fxGlow(kx,TOP+.12,kz,gold,.4);foot.material.opacity=0;
        const A=gntFx(new T.Group());A.position.set(kx,TOP+HH+.55*G,kz);A.rotation.x=-PI/2;A.scale.setScalar(.01);
        const am=(geo,col,op)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.userData.op0=op;A.add(m);return m};
        const R1=.95*G;am(new T.RingGeometry(R1*.96,R1,64),gold,.95);am(new T.RingGeometry(R1*.62,R1*.65,64),c1,.85);
        for(let j=0;j<12;j++)am(new T.RingGeometry(R1*1.04,R1*(j%3?1.12:1.2),1,1,j*TAU/12-.025,.05),gold,.9);
        for(let j=0;j<7;j++){const a=j*TAU/7,s=new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:j%2?gold:c1,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));s.userData.op0=.95;s.position.set(Math.cos(a)*R1*.8,Math.sin(a)*R1*.8,0);s.scale.setScalar(.28*G);A.add(s)}
        const N=tea?180:140,P=new Float32Array(N*3).fill(-99),CL=new Float32Array(N*3),D=[],ca=new T.Color(c1),cb=new T.Color(gold);
        for(let i=0;i<N;i++){D.push({b:TM.ds[0]+(i/N)*(TM.ds[1]-TM.ds[0]),a:Math.random()*TAU,r:.12+Math.random()*.28,v:.6+Math.random()*.8,h:0});const c=i%3?ca:cb;CL[i*3]=c.r;CL[i*3+1]=c.g;CL[i*3+2]=c.b}
        const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(P,3));geo.setAttribute("color",new T.BufferAttribute(CL,3));
        const pts=gntFx(new T.Points(geo,new T.PointsMaterial({map:gntGlow(),vertexColors:true,size:.2*G,transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true,toneMapped:false})));
        const mist=tea?fxGlow(kx,TOP+HH*.9,kz,c1,3.2*G):null;if(mist)mist.material.opacity=0;
        const said={},END=TM.end+(tea?2.2:1.2),l0=TM.ln[0],l1=TM.ln[1],a0=TM.as[0],lk=TM.lk,d0=TM.ds[0],d1=TM.ds[1];
        anims.push({t:0,d:END,rt:1,f:p=>{const s=p*END,lu=clamp((s-l0)/(l1-l0),0,1),lo=s<l1+.4?1:Math.max(0,1-(s-l1-.4)/.4);
            L.forEach((q,j)=>{const a=clamp((s-l0-j*.05)/.15,0,1),r=clamp((s-(l0+(l1-l0)*.45))/((l1-l0)*.55),0,1),e=ease(r),B=q.m.geometry.attributes.position.array;
              B[0]=q.x+(kx-q.x)*e;B[2]=q.z+(kz-q.z)*e;q.m.geometry.attributes.position.needsUpdate=true;q.m.material.opacity=.95*a*(1-r*.6)*lo});
            foot.material.opacity=lu*.9*(s<d1?1:Math.max(0,1-(s-d1)/.5));foot.scale.setScalar((.4+2*lu)*G);
            if(s>=a0){const u=clamp((s-a0)/(lk-a0),0,1),k=clamp((s-a0)/.3,0,1),pul=s>lk&&s<lk+.3?Math.sin((s-lk)/.3*PI)*.15:0,fo=s<d0+.3?1:Math.max(0,1-(s-d0-.3)/.7),bl=s>lk&&s<lk+.15?1.6:1;
              A.scale.setScalar(Math.max(.01,ease(k))*(1+pul));A.rotation.z=TAU*2.5*(1-Math.pow(1-u,3));A.children.forEach(c=>{c.material.opacity=Math.min(1,c.userData.op0*fo*bl)})}
            if(s>=lk&&!said.lk){said.lk=1;snd("lock")}
            if(s>=d0&&!said.ds){said.ds=1;snd(tea?"tea":"dust")}
            if(stale()){if(!g.visible||g.scale.y!==s0)back()}else if(s>=d0&&g.visible){const u=ease(clamp((s-d0)/(d1-d0),0,1));g.scale.set(s0*(1+.06*u),s0*Math.max(.01,1-u),s0*(1+.06*u));if(u>=1)hide()}   /* 從頭往下消融（棋子原點在腳底） */
            const B=geo.attributes.position.array,fo=s<TM.end?1:Math.max(0,1-(s-TM.end)/(END-TM.end));
            for(let i=0;i<N;i++){const q=D[i];if(s<q.b){B[i*3+1]=-99;continue}if(!q.h)q.h=TOP+HH*Math.max(.05,1-ease(clamp((q.b-d0)/(d1-d0),0,1)));const tt=s-q.b;let a,r,y;
              if(tea){a=q.a+tt*2.4*q.v;r=q.r+Math.min(.9,tt*.38)*G;y=q.h+tt*.5*q.v+.08*Math.sin(tt*3+q.a)}else{a=q.a+tt*.6;r=q.r+tt*.9*q.v*G;y=q.h+tt*.3*q.v}
              B[i*3]=kx+Math.cos(a)*r;B[i*3+1]=y;B[i*3+2]=kz+Math.sin(a)*r}
            geo.attributes.position.needsUpdate=true;pts.material.opacity=fo*(tea?1:Math.min(1,Math.max(0,1-(s-d1)/1.2)));
            if(mist)mist.material.opacity=.42*clamp((s-d0)/(d1-d0),0,1)*fo;
            if(s>=TM.end)done()},
          end:()=>{L.forEach(q=>gntUnfx(q.m));[foot,pts,mist].forEach(gntUnfx);A.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material)c.material.dispose()});sc.remove(A);if(g.visible)hide();done()}})};
      const wait=()=>{if(CAPBUSY>0&&performance.now()-CAPB_T<7000){setTimeout(wait,80);return}setTimeout(go,o.delay!=null?o.delay:150)};wait();return true};
    /* 炮的炮架：起點到終點直線上中間剛好一顆子，回傳它的格號（沒有回 -1） */
    const gntScreen=(B,f,t)=>{const r0=f/9|0,c0=f%9,r1=t/9|0,c1=t%9;if(r0!==r1&&c0!==c1)return -1;const dr=Math.sign(r1-r0),dc=Math.sign(c1-c0);let n=0,s=-1;
      for(let r=r0+dr,c=c0+dc;r!==r1||c!==c1;r+=dr,c+=dc){if(B[r*9+c]){n++;s=r*9+c}}return n===1?s:-1};
    const gntMove=(g,K,fi,ti,onLand,o)=>{o=o||{};const[x0,z0]=pos(fi),[x1,z1]=pos(ti),dx=x1-x0,dz=z1-z0,dist=Math.hypot(dx,dz)||1,ry=g.rotation.y,s0=g.scale.x||1,G=GS;
      const gold=sideOf(g.userData.p||"P")==="r"?0xFFD98A:0xB9A7FF,P=(x,z,y)=>g.position.set(x,TOP+(y||0),z);
      const lean=a=>{GMA.set(dz/dist,0,-dx/dist);GMQ.setFromAxisAngle(GMA,a);GMQ2.setFromAxisAngle(GUPY,ry);g.quaternion.copy(GMQ).multiply(GMQ2)};   /* 往前進方向傾斜 a 弧度（負＝往後仰） */
      const done=()=>{g.rotation.set(0,ry,0);g.scale.setScalar(s0);at(g,ti);if(onLand)onLand()};
      const go=(d,f,end)=>anims.push({t:0,d,k:pkbzK(BLZ),f:p=>f(p*d),end:()=>{if(end)end();done()}});
      if(RDM)return go(.3,T0=>{const e=ease(T0/.3);P(x0+dx*e,z0+dz*e,0)});
      if(K==="R"){const tr=fxLine([[x0,TOP+.3,z0],[x0,TOP+.3,z0]],gold,.85);
        return go(.62,T0=>{let e,ln=0,sq=1;if(T0<.1){e=0;ln=-.12*T0/.1;sq=1-.08*T0/.1}else if(T0<.46){const q=(T0-.1)/.36;e=q*q*(3-2*q);ln=.17}else{const q=(T0-.46)/.16;e=1+.04*Math.sin(q*PI);ln=.17*(1-q)-.06*Math.sin(q*PI)}
          P(x0+dx*e,z0+dz*e,0);lean(ln);g.scale.set(s0,s0*sq,s0);const a=tr.geometry.attributes.position;a.setXYZ(1,g.position.x,TOP+.3,g.position.z);a.needsUpdate=true;tr.material.opacity=T0<.46?.85:.85*(1-(T0-.46)/.16)},()=>gntUnfx(tr))}
      if(K==="N"){const r0=fi/9|0,c0=fi%9,r1=ti/9|0,c1=ti%9,li=Math.abs(r1-r0)===2?(r0+Math.sign(r1-r0))*9+c0:r0*9+c0+Math.sign(c1-c0),[lx,lz]=pos(li);
        const st=fxGlow(lx,TOP+.2,lz,gold,.75),tr=fxLine([[x0,TOP+.06,z0],[lx,TOP+.06,lz],[x1,TOP+.06,z1]],gold,.8),bx=x0+(lx-x0)*.3,bz=z0+(lz-z0)*.3;
        return go(.72,T0=>{if(T0<.12){const q=T0/.12;P(x0+(bx-x0)*q,z0+(bz-z0)*q,0);g.scale.set(s0,s0*(1-.1*q),s0)}else if(T0<.55){const q=(T0-.12)/.43,e=ease(q);P(bx+(x1-bx)*e,bz+(z1-bz)*e,Math.sin(q*PI)*G);g.scale.setScalar(s0)}
          else{const q=(T0-.55)/.17;P(x1,z1,0);g.scale.set(s0,s0*(1-.12*Math.sin(q*PI)),s0)}},()=>fxFade([st,tr],.35))}
      if(K==="B"){const ei=(((fi/9|0)+(ti/9|0))/2)*9+((fi%9)+(ti%9))/2,[ex,ez]=pos(ei),st=fxGlow(ex,TOP+.15,ez,gold,.55),tr=fxLine([[x0,TOP+.05,z0],[ex,TOP+.05,ez],[x1,TOP+.05,z1]],gold,.7),
          sq=fxLine([[x0,TOP+.04,z0],[x1,TOP+.04,z0],[x1,TOP+.04,z1],[x0,TOP+.04,z1],[x0,TOP+.04,z0]],gold,0);
        return go(.68,T0=>{if(T0<.1)g.scale.set(s0,s0*(1-.08*T0/.1),s0);else if(T0<.52){const q=(T0-.1)/.42,e=ease(q);P(x0+dx*e,z0+dz*e,Math.sin(q*PI)*.65*G);g.scale.setScalar(s0);lean(.17*Math.sin(q*PI))}
          else{P(x1,z1,0);sq.material.opacity=.7*(1-(T0-.52)/.16)}},()=>{sq.material.opacity=0;fxFade([st,tr,sq],.25)})}
      if(K==="A"){const rb=(fi/9|0)<=2?0:7,Q=(c,r)=>{const p2=pos(r*9+c);return new T.Vector3(p2[0],TOP+.04,p2[1])},S=[];for(let k=0;k<3;k++)S.push(Q(3,rb+k),Q(5,rb+k),Q(3+k,rb),Q(3+k,rb+2));S.push(Q(3,rb),Q(5,rb+2),Q(5,rb),Q(3,rb+2));
        const pl=gntFx(new T.LineSegments(new T.BufferGeometry().setFromPoints(S),new T.LineBasicMaterial({color:gold,transparent:true,opacity:0,depthWrite:false,toneMapped:false})));
        return go(.6,T0=>{pl.material.opacity=.9*Math.min(1,T0/.12)*(T0>.45?1-(T0-.45)/.15:1);if(T0<.12)g.scale.setScalar(s0*(1-.06*T0/.12));
          else if(T0<.45){const q=(T0-.12)/.33,e=ease(q);P(x0+dx*e,z0+dz*e,.08*Math.sin(q*PI));g.scale.setScalar(s0*(.94+.06*q));lean(.12*Math.sin(q*PI))}else P(x1,z1,0)},()=>gntUnfx(pl))}
      if(K==="K"){const rg=fxRing(x0,z0,gold,.6*G);
        return go(.58,T0=>{if(T0<.12){const q=T0/.12;g.scale.setScalar(s0*(1-.05*Math.sin(q*PI)));rg.scale.setScalar(.6+.4*q)}else if(T0<.46){const q=(T0-.12)/.34,e=ease(q);P(x0+dx*e,z0+dz*e,.15*Math.sin(q*PI));rg.position.set(g.position.x,TOP+.03,g.position.z);g.scale.setScalar(s0)}
          else{const q=(T0-.46)/.12;P(x1,z1,0);rg.position.set(x1,TOP+.03,z1);rg.scale.setScalar(Math.max(.05,1-.8*q));rg.material.opacity=.9*(1-q)}},()=>gntUnfx(rg))}
      if(K==="C"){if(o.screen!=null&&o.screen>=0){const[sx,sz]=pos(o.screen),gy=TOP+GNT_H*1.2,gate=gntFx(new T.Mesh(new T.RingGeometry(.42*G,.52*G,40),new T.MeshBasicMaterial({color:gold,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending})));
          gate.position.set(sx,gy,sz);gate.lookAt(x1,gy,z1);const tr=fxLine([[x0,TOP+.7,z0],[x0,TOP+.7,z0]],gold,.85);   /* 炮架上方的星門，正對炮飛過去的方向 */
          return go(.55,T0=>{gate.material.opacity=.95*Math.min(1,T0/.15)*(T0>.42?1-(T0-.42)/.13:1);gate.scale.setScalar(.6+.4*Math.min(1,T0/.15));
            if(T0<.15)lean(-.14*T0/.15);else{const q=(T0-.15)/.4,e=ease(q);P(x0+dx*e,z0+dz*e,Math.sin(q*PI)*(GNT_H+.6)*G);lean(-.14*(1-q));const a=tr.geometry.attributes.position;a.setXYZ(1,g.position.x,g.position.y+.7,g.position.z);a.needsUpdate=true}},()=>{gntUnfx(gate);fxFade([tr],.25)})}
        return go(.45,T0=>{const q=T0/.45,e=ease(q);P(x0+dx*e,z0+dz*e,.05*Math.sin(q*PI));lean(-.14*Math.sin(q*PI))})}
      if(K==="P"){const cross=((fi/9|0)<=4)!==((ti/9|0)<=4);
        return go(.35,T0=>{const q=T0/.35,e=ease(q);P(x0+dx*e,z0+dz*e,Math.sin(q*PI)*.3*G);lean(.1*Math.sin(q*PI))},()=>{fxFade([fxRing(x1,z1,gold,.42*G)],.35);
          if(cross){const[ax]=pos(36),[bx2]=pos(44),mz=(pos(36)[1]+pos(45)[1])/2,y=TOP+.06,w=fxLine([[ax,y,mz],[bx2,y,mz]],gold,.95),h=TOP+GNT_H*.55,
            L1=fxLine([[x1-.2*G,h,z1],[x1-.75*G,h,z1]],0xFFF2C0,.95),L2=fxLine([[x1+.2*G,h,z1],[x1+.75*G,h,z1]],0xFFF2C0,.95);fxFade([w,L1,L2],.5)}})}   /* 過河：河界亮一道、兩側光刃＝之後可以橫走 */
      return go(.42,T0=>{const q=T0/.42,e=ease(q);P(x0+dx*e,z0+dz*e,Math.sin(q*PI)*1.1)})};
    /* ---------- 開發者 11/12（story/129；開發者選「只在吃子時」「七個物件都用 Tripo」「補過的草鞋」）：紅方七星吃子時變出自己的物件 ----------
       傌＝駱躍梅騎紅布小馬跳過去（ride）；俥＝齊轍的青銅車輪腰牌變大車輪在身前滾、輾過去（roll）；相＝田飛燕的青玉雙燕環在身邊繞、落地時衝向目標（orbit）；
       仕＝鐵連城兩只木護腕在兩側、落地時合掌夾住（clap）；帥＝沈方庭的書生方巾在目標上方變大、落地時像印章蓋下（stamp）；
       炮＝雷借花的竹炮在身前、落地時後座一震（fire）；兵＝步越溪踩著補過的草鞋當滑板衝過去（board）。
       模型：Tripo 圖片轉 3D（data/tripo_app/i_*.glb），黑洞局出現後在背景先載；還沒載好、或黑方吃子，就照原本「放大 1.5 倍」的演出。
       s＝物件大小（角色身高的倍數），by＝照高度 h 或長度 l 量，yo＝模型自己的朝向修正（弧度） */
    const GITEM={N:{k:"horse",s:1.0,by:"l",m:"ride",yo:0},R:{k:"wheel",s:.95,by:"h",m:"roll",yo:0},B:{k:"swallow",s:.75,by:"h",m:"orbit",yo:0},A:{k:"bracer",s:.48,by:"h",m:"clap",yo:0},
      K:{k:"cap",s:.95,by:"l",m:"stamp",yo:0},C:{k:"cannon",s:.85,by:"l",m:"fire",yo:0},P:{k:"sandal",s:.8,by:"l",m:"board",yo:0}};
    const GIR={},GIP={},GIDUR={R:.62,N:.72,B:.68,A:.6,K:.58,C:.55,P:.35};
    const gntItemLoad=k=>GIP[k]||(GIP[k]=(typeof window.XQGLB==="function"?window.XQGLB("data/tripo_app/i_"+k+".glb"):Promise.reject(0)).then(s=>{if(!s)return null;s.updateMatrixWorld(true);
      const b=new T.Box3().setFromObject(s),z=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());GIR[k]={s,z,c};pwPoke(300);return GIR[k]}).catch(()=>null));
    /* 做一個物件：模型置中在原點，長軸轉到 +Z（往前），roll 的車輪把最薄的軸轉到 X（輪面跟前進方向平行）；回傳 {w,H,L}（場景單位） */
    const gntItemMake=K=>{const cf=GITEM[K],r=cf&&GIR[cf.k];if(!r)return null;const m=r.s.clone(true),w=new T.Group(),fix=new T.Group(),z=r.z;m.position.set(-r.c.x,-r.c.y,-r.c.z);fix.add(m);const rl=new T.Group();rl.add(fix);w.add(rl);   /* w（朝前進方向）＞rl（車輪滾動）＞fix（模型朝向、大小） */
      if(cf.m==="roll"){if(z.z<=z.x&&z.z<=z.y)fix.rotation.y=PI/2;else if(z.y<=z.x)fix.rotation.z=PI/2}else if(z.x>z.z)fix.rotation.y=PI/2;fix.rotation.y+=cf.yo;
      const base=cf.by==="h"?z.y:Math.max(z.x,z.z),sc=cf.s*GNT_H/Math.max(1e-3,base);fix.scale.setScalar(sc);
      w.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false}});const H=(cf.m==="roll"?Math.max(z.x,z.y,z.z):z.y)*sc,L=Math.max(z.x,z.z)*sc;return{w,H,L}};
    /* 紅方吃子用物件演出；處理了回 true（呼叫端就不跑原本的放大 1.5 倍） */
    /* hspx（開發者 11/12「吃子動作沒看清楚就結束」「吃子需要氣勢非常強」「要讓玩家一眼看出吃子的物件」；分鏡 ChatGPT 141 號）：
       蓄力亮相（金色光柱＋腳下光環＋物件放大、背後光暈、轉一圈）→ 帶殘影衝過去 → 命中停格＋白閃＋震波＋鏡頭震（cineHit）。
       fin＝這一步剛好將死（序局一步殺）：物件更大、亮相更久、照分鏡運鏡放慢；capObj＝被吃的子（鏡頭盯它用） */
    const gntItemCap=(g,K,fi,ti,capFx,scr,fin,capObj)=>{const cf=GITEM[K];if(!cf||RDM||(TDC&&TDFX<2)||!GIR[cf.k])return false;   /* 塔防簡化／關閉：不播物件吃子 */const I=gntItemMake(K);if(!I)return false;
      const PH=fin?GCAP.fin:GCAP.norm,IS=PH.s,IH=I.H*IS;cineGo(fin?GCINE.fin:GCINE.norm,{x:capObj?[capObj]:[],hit:fin?GHIT.fin:GHIT.norm});
      const[x0,z0]=pos(fi),[x1,z1]=pos(ti),ry=g.rotation.y,yw=Math.atan2(x1-x0,z1-z0)-ry,fw=[Math.sin(yw),Math.cos(yw)],sd=[Math.cos(yw),-Math.sin(yw)],inner=g.children[0],iy0=inner?inner.position.y:0,G=GS;
      const w=I.w,parts=[w];let w2=null,stamp=null;w.rotation.y=yw;
      if(cf.m==="ride"){w.position.set(0,IH*.5,0);g.add(w)}
      else if(cf.m==="board"){w.position.set(0,IH*.5+.02,0);g.add(w)}
      else if(cf.m==="roll"){w.position.set(fw[0]*.85*G,IH*.5,fw[1]*.85*G);g.add(w)}
      else if(cf.m==="fire"){w.position.set(fw[0]*.7*G,IH*.5,fw[1]*.7*G);g.add(w)}
      else if(cf.m==="orbit"){w.position.set(sd[0]*.7*G,GNT_H*.7,sd[1]*.7*G);g.add(w)}
      else if(cf.m==="clap"){const J=gntItemMake(K);w2=J.w;w2.rotation.y=yw;w.position.set(sd[0]*.8*G,GNT_H*.45,sd[1]*.8*G);w2.position.set(-sd[0]*.8*G,GNT_H*.45,-sd[1]*.8*G);g.add(w,w2);parts.push(w2)}
      else if(cf.m==="stamp"){stamp=w;w.position.set(x1,TOP+GNT_H*2.4,z1);gntFx(w)}
      const lift=cf.m==="ride"?IH*.62:cf.m==="board"?IH+.02:0,gl=fxGlow(x0,TOP+GNT_H*.5,z0,0xFFD98A,1.4);fxFade([gl],.4);
      /* 物件背後一圈金光（深色太空裡輪廓清楚，一眼看出是什麼） */
      const halos=parts.map(q=>{const h=new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:0xFFD98A,transparent:true,opacity:fin?.62:.5,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));h.scale.setScalar(Math.max(I.H,I.L)*1.9);q.add(h);return h});
      /* 蓄力：金色光柱＋腳下光環 */
      {const pil=gntFx(new T.Mesh(new T.CylinderGeometry(.5*G,.5*G,8,24,1,true),new T.MeshBasicMaterial({map:gntBeamT(),color:0xFFE3A0,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})));pil.position.set(x0,TOP+4,z0);
        const rg=fxRing(x0,z0,0xFFD98A,1),SU=PH.su+.45;rg.scale.setScalar(.2);
        anims.push({t:0,d:SU,f:p=>{const s=p*SU,a=Math.min(1,s/.12),b=Math.max(0,(s-PH.su*.6)/(SU-PH.su*.6));pil.material.opacity=(fin?.75:.55)*a*(1-b);pil.scale.set(1-.7*b,1,1-.7*b);
            rg.scale.setScalar((.2+ease(Math.min(1,s/(PH.su+.2)))*2.4)*G);rg.material.opacity=.9*(1-p)},end:()=>{gntUnfx(pil);gntUnfx(rg)}})}
      for(const p of parts)p.scale.setScalar(.01);
      const vanish=()=>anims.push({t:0,d:.3,f:p=>{for(const q of parts)q.scale.setScalar(Math.max(.01,IS*(1-ease(p))));if(inner)inner.position.y=iy0+lift*(1-ease(p))},
        end:()=>{for(const q of parts){if(q.parent)q.parent.remove(q)}halos.forEach(h=>h.material.dispose());if(inner)inner.position.y=iy0}});
      const impact=()=>{cineHit(x1,z1,fin);const d=.24,P0=parts.map(q=>q.position.clone());anims.push({t:0,d,f:p=>{const e=Math.sin(p*PI);
          if(cf.m==="clap"){w.position.set(P0[0].x*(1-.75*e),P0[0].y,P0[0].z*(1-.75*e));w2.position.set(P0[1].x*(1-.75*e),P0[1].y,P0[1].z*(1-.75*e))}
          else if(cf.m==="stamp")w.position.y=P0[0].y-(GNT_H*2.4-IH*.5)*Math.min(1,p*2.2);
          else if(cf.m==="fire"){w.position.x=P0[0].x-fw[0]*.25*e;w.position.z=P0[0].z-fw[1]*.25*e}
          else if(cf.m==="orbit"){const q=Math.min(1,p*1.6);w.position.set(P0[0].x*(1-q)+fw[0]*.3*q,P0[0].y*(1-q)+GNT_H*.4*q,P0[0].z*(1-q)+fw[1]*.3*q)}
          else if(cf.m==="ride"||cf.m==="board")g.scale.set(1,1-.06*e,1)},end:()=>{g.scale.setScalar(1);capFx();vanish()}})};
      /* 亮相：放大衝過頭再回來（1.18 倍）、轉一圈，讓玩家看清楚 */
      anims.push({t:0,d:PH.su,f:p=>{const k=p<.6?ease(p/.6)*1.18:1.18-.18*ease((p-.6)/.4),sp=(1-ease(p))*TAU;for(const q of parts)q.scale.setScalar(Math.max(.01,k*IS));w.rotation.y=yw-sp;if(w2)w2.rotation.y=yw+sp;if(inner)inner.position.y=iy0+lift*Math.min(1,ease(p)*1.2)},
        end:()=>{for(const q of parts)q.scale.setScalar(IS);w.rotation.y=yw;if(w2)w2.rotation.y=yw;if(inner)inner.position.y=iy0+lift;
        const D=K==="C"&&scr>=0?.55:GIDUR[K]||.5;let a0=0,tr=-1;
        anims.push({t:0,d:D,f:p=>{const T0=p*D;if(cf.m==="roll"){w.children[0].rotation.x=(T0/D)*Math.hypot(x1-x0,z1-z0)/Math.max(.2,IH*.5)}   /* 車輪照走的距離滾 */
          else if(cf.m==="orbit"){a0=T0*9;w.position.set(Math.cos(a0)*.7*G,GNT_H*.7+.15*Math.sin(a0*2),Math.sin(a0)*.7*G)}
          if(T0-tr>.035){tr=T0;w.getWorldPosition(GTV);const s=fxGlow(GTV.x,GTV.y,GTV.z,0xFFD98A,Math.max(I.H,I.L)*IS*.9);s.material.opacity=fin?.55:.42;fxFade([s],.32)}}});   /* 衝鋒殘影 */
        gntMove(g,K,fi,ti,impact,{screen:scr})}});
      return true};
    /* 黑洞陣地塔防「法器共鳴」（開發者 11/13 第 150 題；m/07bht-td.js 呼叫 PARK.v.itemCast）：放招時主角身邊浮現自己的吃子物件（GITEM），
       浮現 0.3 秒 → 自轉發光 spin 秒（草書招名那段）→ 做它原本的吃子動作當「發功」（ride/roll/orbit/clap/stamp/fire/board，act 在這時叫）→ 0.3 秒縮小消失、叫 done。
       角色本身不做新動作。o＝{sq:主角那一格,K:本命子種類,spin:秒,act,done}；回傳 {skip()}：點一下盤面就直接結束（done 只叫一次）。物件模型沒載到、減少動態＝直接 done */
    const itemCast=o=>{o=o||{};let fin=false,A=null,acted=false;const parts=[],halos=[];
      const done=()=>{if(fin)return;fin=true;for(const q of parts)if(q.parent)q.parent.remove(q);halos.forEach(h=>{try{h.material.dispose()}catch(e){}});if(!acted){acted=true;try{o.act&&o.act()}catch(e){}}try{o.done&&o.done()}catch(e){}};
      const H={skip(){if(A&&!fin)A.t=A.d;else if(!fin)done()}};
      const K=String(o.K||"K").toUpperCase(),cf=GITEM[K];if(!GIANT||RDM||!cf){setTimeout(done,0);return H}
      const go=()=>{if(fin)return;const I=GIR[cf.k]?gntItemMake(K):null;if(!I){done();return}
        const sq=Number.isInteger(o.sq)&&o.sq>=0&&o.sq<90?o.sq:85,[x0,z0]=pos(sq),G=GS,fz=flip?1:-1,IS=GCAP.norm.s,SP=Math.max(.2,+o.spin||2),D=.3+SP+.6+.3;
        const w=I.w,bx=x0+.85*G,by=TOP+GNT_H*.78;w.position.set(bx,by,z0);gntFx(w);parts.push(w);let w2=null;
        if(cf.m==="clap"){const J=gntItemMake(K);if(J){w2=J.w;w2.position.set(x0-.85*G,by,z0);gntFx(w2);parts.push(w2)}}
        for(const q of parts){q.scale.setScalar(.01);const h=new T.Sprite(new T.SpriteMaterial({map:gntGlow(),color:0xFFD98A,transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));h.scale.setScalar(Math.max(I.H,I.L)*1.9);q.add(h);halos.push(h)}
        {const gl=fxGlow(x0,TOP+GNT_H*.6,z0,0xFFD98A,1.2);fxFade([gl],.5)}pwPoke(Math.round(D*1000)+600);
        A={t:0,d:D,f:p=>{const T0=p*D,ap=Math.min(1,T0/.3),sp=T0-.3,u=Math.max(0,Math.min(1,(T0-.3-SP)/.6)),vz=Math.max(0,Math.min(1,(T0-.9-SP)/.3));
            const k=(ap<1?ease(ap)*1.15:1.15-.15*Math.min(1,sp/.25))*(1-ease(vz));for(const q of parts)q.scale.setScalar(Math.max(.01,IS*k));
            halos.forEach(h=>{h.material.opacity=(.35+.25*Math.sin(T0*7))*(1-vz)});
            if(T0<.3+SP){w.rotation.y=T0*4.2;if(w2){w2.rotation.y=-T0*4.2}w.position.y=by+.08*Math.sin(T0*3);if(w2)w2.position.y=w.position.y;return}
            if(!acted){acted=true;try{o.act&&o.act()}catch(e){}const fl=fxGlow(bx,by,z0,0xFFE3A0,1.6);fxFade([fl],.35);try{const rg=fxRing(x0,z0,0xFFD98A,1);anims.push({t:0,d:.5,f:q=>{rg.scale.setScalar((.3+q*2.2)*G);rg.material.opacity=.85*(1-q)},end:()=>gntUnfx(rg)})}catch(e){}}
            const e=ease(u);
            if(cf.m==="roll"){w.position.set(bx,by,z0+fz*1.6*G*e);if(w.children[0])w.children[0].rotation.x=u*9}
            else if(cf.m==="ride"||cf.m==="board"){w.position.set(bx-.85*G*e,by+Math.sin(u*PI)*1.1,z0+fz*1.2*G*e)}
            else if(cf.m==="orbit"){const a=u*TAU*1.5;w.position.set(x0+Math.cos(a)*.85*G,by+.15*Math.sin(a*2),z0+Math.sin(a)*.85*G)}
            else if(cf.m==="clap"){const c=Math.min(1,u/.6);w.position.x=bx-.7*G*ease(c);if(w2)w2.position.x=x0-.85*G+.7*G*ease(c)}
            else if(cf.m==="stamp"){w.position.set(bx-.85*G*e,u<.45?by+1.4*ease(u/.45):by+1.4-(1.4+GNT_H*.55)*ease(Math.min(1,(u-.45)/.25)),z0+fz*.9*G*e)}
            else if(cf.m==="fire"){w.position.z=z0-fz*.35*Math.sin(Math.min(1,u*2)*PI);if(u>.12&&!w.userData.fired){w.userData.fired=1;const m=fxGlow(bx,by,z0+fz*1.2*G,0xFFB060,1.4);fxFade([m],.4)}}},
          end:()=>done()};
        anims.push(A)};
      let to=setTimeout(()=>{to=0;done()},1600);gntItemLoad(cf.k).then(()=>{if(!to)return;clearTimeout(to);to=0;go()},()=>{if(to){clearTimeout(to);to=0;done()}});
      return H};
    if(GIANT)setTimeout(()=>{for(const K in GITEM)gntItemLoad(GITEM[K].k)},2500);   /* 黑洞局：背景先載七個物件模型（每個約 0.6 MB） */
    /* 將軍：星樞警鐘——攻擊線從走的那顆指向被將的帥／將 0.45 秒，被將的九宮亮一圈 */
    const gntCheckFx=(ti,B)=>{if(RDM)return;const me=sideOf(B[ti]||"P"),kk=me==="r"?"k":"K",ki=B.indexOf(kk);if(ki<0)return;const[ax,az]=pos(ti),[kx,kz]=pos(ki),y=TOP+GNT_H*.6;
      const F=pkcbFx(!!(LOOK&&LOOK.cb)).ck,ln=F.dash?pkcbSeg([ax,y,az],[kx,y,kz],7).map(s=>fxLine(s,F.line,.95)):[fxLine([[ax,y,az],[kx,y,kz]],F.line,.95)],rg=fxRing(kx,kz,F.ring,.7*GS),gl=fxGlow(kx,TOP+GNT_H*1.25,kz,F.glow,.9);fxFade([...ln,rg,gl],.6,.2)};   /* 第 13 輪 X6：色弱模式改黃色虛線（PKCB pkcbFx） */
    /* 馬被蹩腿：選到自己的馬時，被擋住的馬腿格亮一個星鎖（紅金色 ✕＋光點）1.2 秒，教「不是目標格不行，是馬腿被堵住」 */
    /* 開發者 11/12 hspx「相眼被擋住也要有」：選到自己的相／象時，被塞住的象眼（斜一格，而且那個田字落點在棋盤內、沒過河）也亮星鎖 */
    let GNSEL=-1;const gntHorseLock=(sel,B)=>{if(sel===GNSEL)return;GNSEL=sel;if(sel<0||RDM||!B||!/^[NnBb]$/.test(B[sel]||""))return;const r=sel/9|0,c=sel%9,objs=[],ele=/^[Bb]$/.test(B[sel]);
      const legs=ele?[[1,1],[1,-1],[-1,1],[-1,-1]].filter(([dr,dc])=>{const tr=r+2*dr,tc=c+2*dc;return tr>=0&&tr<=9&&tc>=0&&tc<=8&&((r<=4)===(tr<=4))}):[[1,0],[-1,0],[0,1],[0,-1]].filter(([dr,dc])=>(dr?[[r+2*dr,c-1],[r+2*dr,c+1]]:[[r-1,c+2*dc],[r+1,c+2*dc]]).some(([tr,tc])=>tr>=0&&tr<=9&&tc>=0&&tc<=8));   /* 馬：這條腿後面至少有一個落點在棋盤內才算 */
      const F=pkcbFx(!!(LOOK&&LOOK.cb)).lock;   /* 第 13 輪 X6：色弱模式「✕」改橘 #FFB347、加粗、光點改白（PKCB pkcbFx／pkcbCross） */
      for(const[dr,dc]of legs){const rr=r+dr,cc=c+dc;if(rr<0||rr>9||cc<0||cc>8||!B[rr*9+cc])continue;const[x,z]=pos(rr*9+cc),y=TOP+GNT_H*1.15,s=.22*GS;
        for(const[[a1,b1],[a2,b2]]of pkcbCross(s,F.thick))objs.push(fxLine([[x+a1,y+b1,z],[x+a2,y+b2,z]],F.x,.95));objs.push(fxGlow(x,y,z,F.glow,.6))}
      if(objs.length)fxFade(objs,.5,.9)};
    let pieces={},prevB=null,prevLast=null,anims=[],captured=[],capNear=true,lastCapB=null,CAPBS=null,CAPPK=null,CAPKEY=null;   /* CAPBASE：被吃子的基準、這盤畫過的最多顆數、哪一盤 */
    /* 11/15 黑洞車輪戰 3D（m/07bhw-wheel.js）：同一個 3D 實例輪流畫三盤。draw 的 ex.bkey＝這次畫的是哪一盤；跟上次不一樣＝換了一盤：
       不拿上一盤的局面比對（不然碰巧對得上的子會被當成「走過去」，從上一盤的位置飛過來），拖到一半的棋子放下、進行中的走子吃子動畫當場收尾，整盤直接擺好（sync）。
       沒給 bkey 的（其他所有對局）不會進來，照舊 */
    let BKEY=null;
    const bkeySwap=k=>{if(k===BKEY)return;const was=BKEY;BKEY=k;if(was===null)return;try{if(TDP&&TDP.drag)tdDragEnd(true)}catch(e){}TDP=null;
      for(let n=0;n<12&&anims.length;n++){const cur=anims;anims=[];for(const a of cur)try{a.f(1);a.end&&a.end()}catch(e){}}CAPBUSY=0;prevB=null;prevLast=null};
    /* W277（12/2）：黑洞巨盤走完立刻重開一盤，上一盤的吃子動畫還在跑。角色是從物件池（gntPool）拿回來重用的，動畫會把新一盤的子又放回上一盤走到的那一格：
       看起來站在別格、點它選不到。換了一盤（gid 變了）就把進行中的動畫當場收尾，再整盤擺好；非巨盤照舊 */
    let ANIMK=null;const animCut=()=>{for(let n=0;n<12&&anims.length;n++){const cur=anims;anims=[];for(const a of cur)try{a.f(1);a.end&&a.end()}catch(e){}}CAPBUSY=0;prevB=null;prevLast=null};
    // 提示記號
    const markG=new T.Group();sc.add(markG);
    const disc=(i,col,r,op)=>{const m=new T.Mesh(new T.CircleGeometry(r,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-PI/2;const[x,z]=pos(i);m.position.set(x,TOP+.012,z);markG.add(m);return m};
    const ring=(i,col,r,w,op)=>{const m=new T.Mesh(new T.RingGeometry(r-w,r,40),new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-PI/2;const[x,z]=pos(i);m.position.set(x,TOP+.014,z);markG.add(m);return m};
    /* 11/13 第 12 輪色弱模式（PKCB）：pkcbMarks 給的新記號——不經色調映射（畫出來就是規格的色碼）、照 renderOrder 疊（白邊→黑邊→顏色）；
       長方形清單合成一個網格（瞄準框、虛線框）；「將」字牌是永遠面向鏡頭的小牌子，不被棋子擋住。markClr：清掉上一輪的記號並釋放網格、材質（「將」字牌貼圖共用不釋放） */
    let tagT=null,preT=null,BLZ=false;const tagTex=()=>tagT||(tagT=cv(128,128,(g,n)=>pkcbTag(g,n))),preTex=()=>preT||(preT=cv(128,128,(g,n)=>pkcbPreTag(g,n)));   /* 第 13 輪 F4：「預」字牌、快棋模式（PKBZ） */
    const triGeo=p=>{const a=[];for(let k=0;k+1<p.length;k+=2)a.push(p[k],0,p[k+1]);const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(a,3));return g};
    const markMat=(col,op)=>new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide,toneMapped:false});
    const barGeo=B=>{const p=[];for(const[a,b,c,d]of B)p.push(a,0,b,a,0,d,c,0,b,c,0,b,a,0,d,c,0,d);const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));return g};
    const markAdd=d=>{if(typeof TDC!=="undefined"&&TDC&&(d.m==="dot"||d.m==="cap"))return null;   /* 11/14 塔防固定鏡頭：落點水墨點、可吃紅準星由 07bht-td.js 疊在 #bhtdOv，這裡不畫綠點紅圈 */if(!d.ro)return d.k==="disc"?disc(d.i,d.col,d.r,d.op):ring(d.i,d.col,d.r,d.w,d.op);const[x,z]=pos(d.i);let m;
      if(d.k==="tag"){m=new T.Sprite(new T.SpriteMaterial({map:d.tx==="pre"?preTex():tagTex(),transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));m.scale.set(.5,.5,1);m.position.set(x+.36,TOP+(GIANT&&d.tx==="pre"?GNT_H*1.3:.66),z-.36)}   /* 巨盤：「預」字牌浮在角色頭上 */
      else if(d.k==="bars"){m=new T.Mesh(barGeo(d.b),markMat(d.col,d.op));m.position.set(x,TOP+.016,z)}
      else if(d.k==="tris"){m=new T.Mesh(triGeo(d.p),markMat(d.col,d.op));m.position.set(x,TOP+.018,z)}
      else{m=new T.Mesh(d.k==="disc"?new T.CircleGeometry(d.r,32):new T.RingGeometry(d.r-d.w,d.r,40),markMat(d.col,d.op));m.rotation.x=-PI/2;m.position.set(x,TOP+(d.k==="disc"?.012:.014),z)}
      m.renderOrder=d.ro;m.userData.cbm=d.m;markG.add(m);return m};
    const markClr=()=>{for(const m of markG.children){try{if(m.geometry&&!m.isSprite)m.geometry.dispose();if(m.material)m.material.dispose()}catch(e){}}markG.clear()};
    let selI=-1,checkRing=null;const SNAP={b:null,t:[],me:"r"};
    function layoutCaptured(board){lastCapB=board;captured.forEach(g=>sc.remove(g));captured=[];if(GIANT){gntStars(board);return}   /* 巨盤模式沒有桌邊：被吃的子化成星，排在棋盤外的星軌（gntStars） */const LOST=capLost(board,CAPBS||capBase(null,null));   /* 11/13：照這盤的開局算（CAPBASE） */
      for(const s of["r","b"]){const lost=LOST[s];
        const mine=(s==="r")===flip;   // 意見回饋 232：被吃的棋子放在吃子那一方的桌邊（我吃掉的對方棋子排在我這側）
        /* 縮小一點不搶棋盤的戲：對方吃到的排在棋盤後方茶杯兩邊，我吃到的排在我這側桌邊 */
        lost.forEach((p,j)=>{const g=makePiece(p);g.scale.setScalar(.8);let x,z;
          if(mine&&!capNear){if(j<7){x=6.2;z=4.4-j*.75}else{x=7.0;z=4.4-(j-7)*.75}}   /* 畫面太矮、看不到我這側桌邊時：排在棋盤右邊，從我這一端往中間排（意見回饋 343：以前從對方那一端排起，看起來像放在對方那邊） */
          else if(mine){const SL=[[1,6.3,5],[1,7.0,4],[-1,6.3,3],[-1,7.0,3]];let q=j,r=0;while(r<3&&q>=SL[r][2]){q-=SL[r][2];r++}x=SL[r][0]*(1.35+q*.9);z=SL[r][1]}else{   /* 意見回饋 281：我吃到的棋子排在我這側的桌邊（茶杯右邊，滿了再排左邊） */const sd=j%2?-1:1,k=j>>1;if(k<4){x=sd*(1.35+k*.95);z=-6.55}else{x=sd*(1.35+(k-4)*.78);z=-7.25}}   // 對方輸掉的棋子分排在茶杯左右兩邊
          g.position.set(x,0,z);g.rotation.y=(Math.random()-.5)*.6;captured.push(g)})}}
    /* 黑洞陣地塔防（m/07bht-td.js）：星門落子、招式移除／換位／復活這種「不是走棋」的少數幾格變化，只換那幾格（不整盤重排，不打斷正在走的那顆子）；新出現的子有落地光 */
    function patchB(board,ref,L){const D=[];for(let i=0;i<90;i++)if((ref[i]||null)!==(board[i]||null))D.push(i);if(!D.length||D.length>6||(L&&(D.includes(L.t)||D.includes(L.f))))return false;
      for(const i of D){const g=pieces[i];if(g){gntDrop(g);delete pieces[i]}if(board[i]){const n=makePiece(board[i]);at(n,i);pieces[i]=n;try{landFx(i,true)}catch(e){}}}layoutCaptured(board);return true}
    function sync(board){Object.values(pieces).forEach(g=>GIANT?gntDrop(g):sc.remove(g));pieces={};board.forEach((p,i)=>{if(p){const g=makePiece(p);at(g,i);pieces[i]=g}});layoutCaptured(board)}
    // 朝代造型換了（或圖剛載入）：重畫棋盤、清掉棋子貼圖、整盤重排
    let lookKey="";const refreshLook=()=>{for(const k in faceCache){freeTex(faceCache[k]);delete faceCache[k]}for(const k in faceMat){try{faceMat[k].dispose()}catch(e){}delete faceMat[k]}for(const k in bodyMat){try{bodyMat[k].dispose()}catch(e){}delete bodyMat[k]}
      try{const c=btex.image.getContext("2d");drawLocalBoard(c,btex.image.width,btex.image.height,null);btex.needsUpdate=true}catch(e){}if(prevB)sync(prevB);try{simPClr()}catch(e){}};   /* 第 13 輪 X6：車輪戰別桌小棋子跟著換棋面 */
    // Noto Serif TC 網路字型晚到：載入後重畫字面（不然會先用系統字型，字又細又糊）
    try{document.fonts&&document.fonts.load(`900 64px ${SERIF}`,"帥仕相傌俥炮兵將士象馬車砲卒").then(()=>{if(!stopped)refreshLook()})}catch(e){}
    /* ---------- 開發者 11/12「車輪戰 3D 場景對手 3 個就要擺出 3 個，5／10 也照過場動畫的位置擺上 3D 場景；下完一盤或切到要下的對手，我們的角色會自動坐在該盤位置」----------
       ex.simul＝{n 桌數, i 現在下的這桌, sp:[[cx,cy]…] 開場畫面每桌的位置（08s-simul simSpots）, tb:[{b 盤面, look 棋客造型, res 結果 w／d／l}]}。
       棋館的地板、環景和其他桌放進 SIMW 一個群組，照開場位置排：3／5 桌一排、棋客面向玩家；10 桌一圈、棋客坐外側面向圈心。棋館以這一排（圈）的中心為中心，放大到裝得下每一桌。
       現在下的這桌永遠在原點（棋盤、棋客、小帥、鏡頭都不動）；換桌時 SIMW 整個平移＋轉向 1 秒，把那一桌帶到眼前＝看起來是自己走過去坐下。
       別桌：簡化的木方桌、2D 畫的目前盤面、那位棋客（造型同開場）、玩家那側的空凳；下完的桌子上方標勝／和／負 */
    let SIMW=null,simCur=-1,simSig="",simL=null,simPI=-2;const SIMST=[],simWood=M(0x7A5236,{roughness:.8}),simLeg=M(0x5A3A22,{roughness:.9});
    const simLay=s=>{const ring=s.n>=10,S=ring?250:s.n>=5?190:120,KZ=ring?1.7:1,P=s.sp.map(([cx,cy])=>({x:cx*S,z:cy*S*KZ}));
      const C={x:P.reduce((a,p)=>a+p.x,0)/P.length,z:P.reduce((a,p)=>a+p.z,0)/P.length},face=P.map(p=>ring?Math.atan2(C.x-p.x,C.z-p.z):0);
      let R=0;for(const p of P)R=Math.max(R,Math.hypot(p.x-C.x,p.z-C.z));return{P,C,face,R:R+28}};
    const simXf=(L,i)=>{const r=-L.face[i],c=Math.cos(r),s=Math.sin(r),p=L.P[i];return{r,x:-(p.x*c+p.z*s),z:-(-p.x*s+p.z*c)}};
    /* 開發者 11/12 hspx「下第二盤時，第一盤也要有第一盤下的棋盤和棋子位置」：別桌的盤面原本太淡、棋子太小，遠看像空白。
       改成跟主桌同一個感覺：深色木框、較深的木色棋盤、粗線，棋子放大（格距 108、半徑 47）、有立體感（陰影＋漸層＋深色外圈），遠看也分得出哪裡有棋 */
    const simBoardTex=b=>{const W=1040,H=1140,cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d"),ox=88,oy=84,d=108;
      g.fillStyle="#4A2A14";g.fillRect(0,0,W,H);g.fillStyle="#C99456";g.fillRect(22,22,W-44,H-44);g.strokeStyle="#2E1A0C";g.lineWidth=7;
      const ln=(a,b2,c2,d2)=>{g.beginPath();g.moveTo(ox+a*d,oy+b2*d);g.lineTo(ox+c2*d,oy+d2*d);g.stroke()};for(let r=0;r<10;r++)ln(0,r,8,r);for(let c=0;c<9;c++){if(c===0||c===8)ln(c,0,c,9);else{ln(c,0,c,4);ln(c,5,c,9)}}
      ln(3,0,5,2);ln(5,0,3,2);ln(3,7,5,9);ln(5,7,3,9);g.textAlign="center";g.textBaseline="middle";
      (b||[]).forEach((p,i)=>{if(!p)return;const x=ox+(i%9)*d,y=oy+Math.floor(i/9)*d,red=sideOf(p)==="r",R=47;
        g.fillStyle="rgba(20,10,4,.45)";g.beginPath();g.arc(x+5,y+7,R,0,TAU);g.fill();
        const gr=g.createRadialGradient(x-14,y-16,6,x,y,R);gr.addColorStop(0,"#FFF6DE");gr.addColorStop(1,"#E0BC80");g.fillStyle=gr;g.beginPath();g.arc(x,y,R,0,TAU);g.fill();
        g.lineWidth=7;g.strokeStyle="#5C3818";g.stroke();g.lineWidth=3.5;g.strokeStyle=red?"#B3141B":"#1A1410";g.beginPath();g.arc(x,y,R-11,0,TAU);g.stroke();
        g.fillStyle=red?"#B3141B":"#1A1410";g.font=`900 50px ${SERIF}`;g.fillText(NAMES[sideOf(p)][p.toUpperCase()]||"",x,y+3)});
      const t=new T.CanvasTexture(cv);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=ANI;return t};
    const simTag=res=>{const cv=document.createElement("canvas");cv.width=cv.height=128;const g=cv.getContext("2d"),col=res==="w"?"#C8102E":res==="l"?"#3A3A3A":"#8A6A2A";g.fillStyle="rgba(255,248,232,.95)";g.beginPath();g.arc(64,64,58,0,TAU);g.fill();
      g.lineWidth=6;g.strokeStyle=col;g.stroke();g.fillStyle=col;g.font=`900 72px ${SERIF}`;g.textAlign="center";g.textBaseline="middle";g.fillText(res==="w"?"勝":res==="l"?"負":"和",64,68);
      const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}));sp.scale.setScalar(3.4);sp.position.set(0,9,-6);return sp};
    const simStation=()=>{const g=new T.Group(),top=new T.Mesh(new T.BoxGeometry(14,.8,15),simWood);top.position.y=-.4;top.castShadow=top.receiveShadow=true;g.add(top);
      const lh=-.8-FL;for(const[x,z]of[[-6.2,-6.7],[6.2,-6.7],[-6.2,6.7],[6.2,6.7]]){const l=new T.Mesh(new T.BoxGeometry(.8,lh,.8),simLeg);l.position.set(x,FL+lh/2,z);g.add(l)}
      /* 開發者 11/12 hspx「每個人桌上初始都要有棋盤，下完換到另一桌，還是能從別桌看到桌上的棋盤」：別桌放真的 3D 棋盤（厚木盤＋跟主桌同一張棋盤貼圖 btex），棋子是 3D（simPieces 用 InstancedMesh 一起畫） */
      const bx=new T.Mesh(new T.BoxGeometry(BW+.5,.6,BH+.5),simLeg);bx.position.y=.3;bx.castShadow=bx.receiveShadow=true;g.add(bx);
      const bd=new T.Mesh(new T.PlaneGeometry(BW,BH),simBdMat());bd.rotation.x=-PI/2;bd.position.y=.61;g.add(bd);
      const st=new T.Mesh(new T.CylinderGeometry(1.7,1.9,SY-FL,16),simLeg);st.position.set(0,(SY+FL)/2,MZ-1.4);g.add(st);
      g.userData={bd,fig:null,bk:"",lk:"",tag:null,tr:""};return g};
    /* 別桌的 3D 棋子：同一種棋子（14 種）全部桌一起用一個 InstancedMesh 畫（10 桌也只多 14 次繪製），位置＝那桌在 SIMW 裡的位置 × 格子位置；現在下的這桌不畫（真的棋盤在原點） */
    let simBdM=null;const simBdMat=()=>simBdM||(simBdM=new T.MeshStandardMaterial({map:btex,roughness:.6}));
    const SIMPM={},simPGeo=new T.CylinderGeometry(.42,.42,.24,24),simPSide0=M(parseInt(PKCB.simSide.slice(1),16),{roughness:.55}),simPBot=M(0x8A6A40,{roughness:.8}),SIMQ=new T.Matrix4(),SIMR=new T.Matrix4();
    /* 第 13 輪 X6：高對比／色弱模式（LOOK.hc）時別桌小棋子也換成主桌那套黑白棋面、深色側邊（PKCB pkcbSimFace／pkcbSimSide）；look 換了 refreshLook 會清掉重建 */
    const simHC=()=>!!(LOOK&&LOOK.hc),simSideM={};
    const simPTex=p=>{const cv=document.createElement("canvas");cv.width=cv.height=128;const g=cv.getContext("2d"),red=sideOf(p)==="r";pkcbSimFace(g,128,NAMES[sideOf(p)][p.toUpperCase()]||"",red,simHC(),SERIF);
      const t=new T.CanvasTexture(cv);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=ANI;return t};
    const simPClr=()=>{for(const k in SIMPM){const m=SIMPM[k];try{if(SIMW)SIMW.remove(m);m.material[1].map.dispose();m.material[1].dispose();m.dispose&&m.dispose()}catch(e){}delete SIMPM[k]}if(SIMW&&simPI>-2)simPieces(simPI)};
    const simPMesh=p=>{if(SIMPM[p])return SIMPM[p];const red=sideOf(p)==="r",hc=simHC(),sk=(hc?"h":"")+(red?"r":"b"),simPSide=hc?(simSideM[sk]||(simSideM[sk]=M(parseInt(pkcbSimSide(red,true).slice(1),16),{roughness:.55}))):simPSide0;const m=new T.InstancedMesh(simPGeo,[simPSide,new T.MeshStandardMaterial({map:simPTex(p),roughness:.5}),simPBot],64);m.count=0;m.castShadow=true;m.frustumCulled=false;SIMW.add(m);return SIMPM[p]=m};
    const simPieces=act=>{for(const k in SIMPM)SIMPM[k].count=0;
      SIMST.forEach((g,j)=>{if(j===act||!g.userData.b)return;g.updateMatrix();g.userData.b.forEach((p,i)=>{if(!p)return;const m=simPMesh(p),n=m.count;if(n>=64)return;SIMR.makeTranslation(i%9-4,.73,(i/9|0)-4.5);SIMQ.multiplyMatrices(g.matrix,SIMR);m.setMatrixAt(n,SIMQ);m.count=n+1})});
      for(const k in SIMPM)SIMPM[k].instanceMatrix.needsUpdate=true;pwPoke(300)};
    const simFig=(g,look)=>{const k=JSON.stringify(look||null);if(g.userData.lk===k)return;g.userData.lk=k;if(g.userData.fig){g.remove(g.userData.fig);g.userData.fig=null}if(!look||!window.XQBot3D||!XQBot3D.figure)return;
      let B=null;try{B=XQBot3D.figure(look)}catch(e){}if(!B)return;const h=new T.Group();h.add(B.bot);h.scale.setScalar(4.1);h.position.set(0,SY-.9,BZ+1);g.add(h);g.userData.fig=h;
      if(B.glbP)B.glbP.then(ok=>{if(!ok||!B.glb||g.userData.fig!==h)return;try{h.updateMatrixWorld(true);let b=new T.Box3().setFromObject(B.glb);const H=b.max.y-b.min.y,y0=g.getWorldPosition(new T.Vector3()).y;
        if(Array.isArray(look.stool)&&look.stool[0]>0){B.glb.scale.multiplyScalar((SY-FL)/(look.stool[0]*H));h.updateMatrixWorld(true);b=new T.Box3().setFromObject(B.glb);h.position.y-=b.min.y-y0-FL}else h.position.y-=b.min.y-y0-(SY-H*.27)}catch(e){}pwPoke(600)}).catch(()=>{})};
    const simApply=(r,x,z)=>{SIMW.rotation.y=r;SIMW.position.set(x,0,z)};
    function simSync(s){if(!s||!opt.indoor||!Array.isArray(s.sp)||s.sp.length!==s.n||s.n<2||!Array.isArray(s.tb)){if(SIMW)SIMW.visible=false;return}
      if(!SIMW){SIMW=new T.Group();SIMW.userData.giant=1;sc.add(SIMW);for(const m of SIMFL)SIMW.add(m);if(PANM)SIMW.add(PANM)}SIMW.visible=true;
      const sig=s.n+":"+s.sp.map(p=>p.join(",")).join(";");
      if(sig!==simSig){simSig=sig;simL=simLay(s);SIMST.splice(0).forEach(g=>SIMW.remove(g));for(let j=0;j<s.n;j++){const g=simStation();g.position.set(simL.P[j].x,0,simL.P[j].z);g.rotation.y=simL.face[j];SIMW.add(g);SIMST.push(g)}
        SIMRF=Math.max(1,simL.R/(IN_R+1));for(const m of SIMFL){m.position.x=simL.C.x;m.position.z=simL.C.z;if(Math.abs(m.rotation.x)>1)m.scale.set(SIMRF,SIMRF,1);else m.scale.set(SIMRF,1,SIMRF)}
        if(PANM){PANM.position.x=simL.C.x;PANM.position.z=simL.C.z;const k=PANM.scale.y;PANM.scale.set(k*SIMRF,k,k*SIMRF)}simCur=-1}
      const L=simL,i=Math.max(0,Math.min(s.n-1,s.i|0));let pDirty=false;
      s.tb.forEach((t,j)=>{const g=SIMST[j];if(!g||!t)return;simFig(g,t.look);const bk=(t.b||[]).join(",");if(bk!==g.userData.bk){g.userData.bk=bk;g.userData.b=(t.b||[]).slice();pDirty=true}
        const tr=t.res||"";if(tr!==g.userData.tr){g.userData.tr=tr;if(g.userData.tag){g.remove(g.userData.tag);g.userData.tag.material.map.dispose();g.userData.tag.material.dispose();g.userData.tag=null}if(tr){g.userData.tag=simTag(tr);g.add(g.userData.tag)}}});
      const to=simXf(L,i);
      if(simCur<0||RDM){simApply(to.r,to.x,to.z);SIMST.forEach((g,j)=>g.visible=j!==i)}
      else if(simCur!==i){const r0=SIMW.rotation.y,x0=SIMW.position.x,z0=SIMW.position.z;let dr=to.r-r0;dr-=Math.round(dr/TAU)*TAU;const old=simCur;SIMST.forEach((g,j)=>g.visible=j!==i);
        anims.push({t:0,d:1,f:p=>{const e=ease(p);simApply(r0+dr*e,x0+(to.x-x0)*e,z0+(to.z-z0)*e)},end:()=>{simApply(to.r,to.x,to.z)}});pwPoke(1200)}
      if(pDirty||simPI!==i){simPI=i;simPieces(i)}simCur=i}
    /* ---------- 開發者 11/12 hspx「棋子變成角色，拿起來不好操作；加上下左右搖桿，選定角色後用搖桿移到想去的位置，確認後按落子，不能走的地方無法落子」----------
       只在黑洞巨盤（GIANT）：點角色選好之後（o.sel），畫面下方中間出現十字鍵＋「落子」；棋盤上一圈光標出目前格（從選的那隻開始）。
       ↑＝往對方陣地、→＝畫面右邊（翻盤時跟著反過來）；光圈停在能走的格子是綠色、「落子」可以按，不能走的是灰色、「落子」按不下去。按落子＝照點那一格（opt.onTap） */
    let PAD=null,padSel=-1,padCur=-1,padT=[];
    const padRing=new T.Mesh(new T.RingGeometry(.36,.48,40),new T.MeshBasicMaterial({color:0x7CFFB0,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}));padRing.rotation.x=-PI/2;padRing.renderOrder=3;padRing.visible=false;padRing.userData.giant=1;
    const padBeam=new T.Mesh(new T.CylinderGeometry(.42,.42,2.6,32,1,true),new T.MeshBasicMaterial({color:0x7CFFB0,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));padBeam.visible=false;padBeam.userData.giant=1;
    const padShow=()=>{const ok=padT.includes(padCur);if(padCur<0){padRing.visible=padBeam.visible=false;return}const[x,z]=pos(padCur);padRing.position.set(x,UNDER?2*MY-TOP-.03:TOP+.03,z);padBeam.position.set(x,UNDER?2*MY-TOP-1.3:TOP+1.3,z);
      const CBM=!!(LOOK&&LOOK.cb);padRing.visible=padBeam.visible=true;const c=pkcbPad(ok,CBM);padRing.material.color.setHex(c);padBeam.material.color.setHex(c);padBeam.material.opacity=ok?.2:.08;   /* 色弱模式：能走的光圈改黃（綠對灰在紅綠色盲下只差亮度），提示字前面加 ✓／✗ */
      if(PAD){const g=PAD.querySelector(".pad-go");g.disabled=!ok;g.setAttribute("aria-disabled",String(!ok));const L=PAD.querySelector(".pad-tip");if(L)L.textContent=(CBM&&padCur!==padSel?(ok?"✓ ":"✗ "):"")+(ok?"可以走這裡":padCur===padSel?"移到要去的格子":"這裡不能走")}pwPoke(300)};
    const padMove=(dr,dc)=>{if(padCur<0)return;const r=(padCur/9|0)+(flip?-dr:dr),c=padCur%9+(flip?-dc:dc)*(FLIPUP?-1:1);if(r<0||r>9||c<0||c>8){vibrate(8);return}vibrate(4);padCur=r*9+c;padShow()};
    const padUI=()=>{if(PAD)return PAD;if(!sc.children.includes(padRing))sc.add(padRing,padBeam);PAD=document.createElement("div");PAD.className="gpad";PAD.setAttribute("role","group");PAD.setAttribute("aria-label","搖桿：移動要去的格子");
      PAD.style.cssText="position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:4;display:none;grid-template-columns:44px 54px 44px;grid-template-rows:40px 44px 40px auto;gap:3px;align-items:center;justify-items:center;touch-action:manipulation";
      const B=(t,l,ar,ac,st)=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",l);b.style.cssText="width:44px;height:40px;border-radius:12px;border:1px solid rgba(255,224,138,.55);background:rgba(16,14,34,.78);color:#FFE08A;font:900 18px/1 system-ui;padding:0;cursor:pointer;"+(st||"");
        p3TapBtn(b,()=>padMove(ar,ac));return b};   /* W219：pointerup 就動作（p3TapBtn） */
      const up=B("▲","往上（對方陣地）",-1,0,"grid-column:2;grid-row:1"),lf=B("◀","往左",0,-1,"grid-column:1;grid-row:2"),rt=B("▶","往右",0,1,"grid-column:3;grid-row:2"),dn=B("▼","往下（自己陣地）",1,0,"grid-column:2;grid-row:3");
      const go=document.createElement("button");go.type="button";go.className="pad-go";go.textContent="落子";go.setAttribute("aria-label","落子");go.style.cssText="grid-column:2;grid-row:2;width:54px;height:44px;border-radius:50%;border:2px solid #7CFFB0;background:#1E6B45;color:#fff;font:900 15px/1 var(--serif,serif);padding:0;cursor:pointer";
      p3TapBtn(go,()=>{if(go.disabled||!padT.includes(padCur)){vibrate(12);return}vibrate(8);const i=padCur;if(opt.onTap)opt.onTap(i)});
      const tip=document.createElement("div");tip.className="pad-tip";tip.setAttribute("aria-live","polite");tip.style.cssText="grid-column:1/4;grid-row:4;font:700 12px/1.3 system-ui;color:#FFE08A;text-shadow:0 0 3px #000;white-space:nowrap";
      PAD.append(up,lf,go,rt,dn,tip);el.append(PAD);
      const style=document.createElement("style");style.textContent=".gpad .pad-go[disabled]{opacity:.4;filter:grayscale(1);border-color:#888!important}";PAD.append(style);return PAD};
    /* 棋距拉桿（左上，1.0～1.6 倍、每格 0.1）：拉了馬上換棋盤、木框、棋子位置、吃子星軌，鏡頭下一幀跟著拉遠 */
    let GSUI=null;const gsSet=v=>{v=Math.round(clamp(v,1,1.6)*10)/10;if(v===GS)return;GS=v;try{localStorage.setItem("xq_bhGS",JSON.stringify(v))}catch(e){}gsBoard();for(const k in pieces){const g=pieces[k];if(g)at(g,+k)}
      try{if(lastCapB)layoutCaptured(lastCapB)}catch(e){}if(padCur>=0)padShow();pwPoke(800)};
    /* 開發者 11/12 hspx「棋距放的位置很遮畫面」：拉桿收成一顆小圓鈕「↔」，放進右下角 ＋／－ 那一排最上面（樣式一樣），點了才在左邊展開拉桿，3.5 秒沒動就收起來 */
    const gsUI=()=>{if(GSUI||!GIANT)return;const zb=el.querySelector(".pzoom");GSUI=document.createElement("button");GSUI.type="button";GSUI.className="gs-ui";GSUI.textContent="↔";GSUI.setAttribute("aria-label","調整棋距");GSUI.setAttribute("aria-expanded","false");
      GSUI.style.cssText="width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.82);color:#3a2a1c;font:800 17px/1 system-ui;box-shadow:0 1px 4px rgba(0,0,0,.2);padding:0;cursor:pointer";
      const pop=document.createElement("div");pop.className="gs-pop";pop.style.cssText="position:absolute;right:50px;bottom:88px;z-index:5;display:none;align-items:center;gap:6px;padding:6px 10px;border-radius:99px;background:rgba(16,14,34,.84);color:#FFE08A;font:700 12px/1 system-ui;box-shadow:0 2px 8px rgba(0,0,0,.35)";
      pop.innerHTML=`棋距<input type="range" min="1" max="1.6" step="0.1" value="${GS}" aria-label="棋盤格距" style="width:110px;accent-color:#FFE08A;margin:0"><b>${GS.toFixed(1)}×</b>`;const r=pop.querySelector("input"),b=pop.querySelector("b");
      let hideT=0;const arm=()=>{clearTimeout(hideT);hideT=setTimeout(()=>{pop.style.display="none";GSUI.setAttribute("aria-expanded","false")},3500)};
      for(const x of[GSUI,pop])for(const ev of["pointerdown","pointerup","pointermove","click"])x.addEventListener(ev,e=>e.stopPropagation());
      GSUI.onclick=()=>{const open=pop.style.display==="none";pop.style.display=open?"flex":"none";GSUI.setAttribute("aria-expanded",String(open));if(open)arm()};
      r.oninput=()=>{gsSet(+r.value);b.textContent=GS.toFixed(1)+"×";arm()};if(zb)zb.prepend(GSUI);else el.append(GSUI);el.append(pop)};
    /* 開發者 11/12「超大棋盤從底部看，會有個鏡像對稱的 3D 角色，也就是從背面也可以下棋，上下是一起連動」；
       1170 先做成「按 ⇅ 把畫面左右翻過來」，開發者 hspx「沒有鏡像功能」（平視看棋盤邊，底下是空的）→ 1180 改成真的鏡像：
       ① 棋盤底下常駐一組上下顛倒的角色（gntMirror：每一幀把棋子暫時掛到 y 鏡像的群組 MG 再畫一次，燈光也照鏡像擺），從任何角度看棋盤下方都看得到，跟上面同一批物件、同步動；
       ② 盤底貼一面同樣的星盤（BU，MG 裡）；③「⇅」＝鏡頭鑽到棋盤底下（鏡頭照棋盤中間的平面鏡像、頭朝下），從背面看、照樣能點、能用搖桿下 */
    let UNDER=false,UNUI=null,unTip=null,unTipT=0;const MY=.25;   /* MY：鏡像平面（棋盤面 .57 與盤底 -.07 的中間） */
    const myv=v=>{if(UNDER)v.y=2*MY-v.y;return v};   /* 背面時，把正面的點換成鏡像那一點再投影到畫面 */
    /* 每一幀畫完正面後再畫一次鏡像：棋子暫時掛進 MG（y 鏡像），其他東西（環景、棋盤、特效）先藏、燈照鏡像擺、字牌貼圖左右反過來（鏡像後字才是正的），
       不清畫面、不重算陰影，所以會跟正面畫在同一張、被棋盤正確遮住；畫完全部放回原處。同一批物件＝走子、動作、吃子都同步 */
    /* 開發者 11/12 選「半透明星石盤」：棋盤（正反兩面）最後才畫——主畫面先不畫棋盤 → 第 2 次畫鏡像角色 → 第 3 次只畫半透明棋盤，
       這樣隔著棋盤看得到另一面的角色和環景，而且只染一次色（不會兩層疊得太暗）；棋盤不寫深度，站在棋盤上面的角色照樣擋住棋盤 */
    /* 11/14 正式交給外掛特效（太虛星尊魔法 bossfx3d.js，經 fxApi().hook）的繪製掛勾：每一格畫三次，每一次 render 前叫一次——
       "main"＝主畫面（星盤藏著）、"mirror"＝盤底倒影（棋子已搬進 MG；省電或盤上沒子時這次不畫、也不叫）、"board"＝只畫半透明星盤 */
    const FXH=new Set(),fxH=k=>{for(const f of FXH)try{f(k)}catch(e){}};
    const gntMirror=()=>{if(!MG)return;if(BGL&&BGL.scale.x!==GS)BGL.scale.set(GS,1,GS);if(BRV&&BRV.scale.x!==GS)BRV.scale.set(GS,GS,1);
      /* 11/16 開發者「正面的楚河漢界字會重疊，另一面不會」：BRV 在鏡像高度、朝上，俯視時隔著半透明盤面跟正面貼圖的字幾乎疊在一起變重影（盤底看時正面那層被剔除，所以不疊）。
         照鏡頭仰角淡出：40° 以上不畫、20° 以下照舊 .95（低角度看倒影時河界還在，11/13 要的鏡像面河界不拿掉），中間漸變 */
      if(BRV){const a=Math.atan2(cam.position.y-TOP,Math.hypot(cam.position.x,cam.position.z))*180/PI,op=a>=40?0:a<=20?.95:.95*(40-a)/20;if(BRV.material.opacity!==op){BRV.material.opacity=op;BRV.visible=op>0}}const L=[];for(const k in pieces){const g=pieces[k];if(g&&g.parent===sc&&g.visible)L.push(g)}
      for(const g of L)MG.add(g);   /* 先把棋子移進 MG，下面藏東西時才不會連棋子一起藏 */
      const hid=[],lt=[],fl=[],bg=sc.background;for(const o of sc.children){if(o.isLight)lt.push([o,o.position.y]);else if(o.visible&&o!==MG){o.visible=false;hid.push(o)}}
      BU.visible=false;bplane.visible=false;sc.background=null;
      for(const g of L)g.traverse(m=>{const t=m.isMesh&&m.name==="meGly"&&m.material&&m.material.map;if(t&&t.repeat&&t.repeat.x===1){t.repeat.x=-1;t.offset.x=1;t.updateMatrix();fl.push(t)}});
      const ac=rd.autoClear,su=rd.shadowMap.autoUpdate;rd.autoClear=false;rd.shadowMap.autoUpdate=false;
      try{if(L.length&&!PW.on){for(const[o]of lt)o.position.y=2*MY-o.position.y;if(FXH.size)fxH("mirror");rd.render(sc,cam);for(const[o,y]of lt)o.position.y=y}   /* 第 2 次：鏡像角色（燈也照鏡像擺） */
        if(FXH.size)fxH("board");for(const g of L)g.visible=false;BU.visible=true;bplane.visible=true;rd.render(sc,cam)}   /* 第 3 次：只畫半透明棋盤（正面＋盤底） */
      finally{rd.autoClear=ac;rd.shadowMap.autoUpdate=su;sc.background=bg;BU.visible=true;bplane.visible=true;for(const t of fl){t.repeat.x=1;t.offset.x=0;t.updateMatrix()}
        for(const g of L){g.visible=true;sc.add(g)}for(const o of hid)o.visible=true;for(const[o,y]of lt)o.position.y=y}};
    /* ⇅：上下再轉半圈（仰角 +180°，平順轉過去）——從棋盤另一側、頭朝下看底下的鏡像角色＝正的；再按一次再轉半圈回正面。UNDER（鏡頭在棋盤底下）每一幀由 placeCam 判斷 */
    const unSet=()=>{if(!GIANT||TELE)return;const was=UNDER;tpitch+=PI/1.2;tyaw+=PI;userZ=true;   /* 同時水平轉半圈：翻過去以後紅方還是在靠近玩家這一側 */
      try{if(!unTip){unTip=document.createElement("div");unTip.setAttribute("role","status");unTip.style.cssText="position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:5;font:700 13px/1.4 system-ui,sans-serif;color:#FFE08A;background:rgba(16,14,34,.84);border:1px solid rgba(255,224,138,.5);border-radius:99px;padding:5px 12px;white-space:nowrap;pointer-events:none;transition:opacity .35s;opacity:0";el.append(unTip)}
        unTip.textContent=was?"回到棋盤正面":"棋盤背面：鏡像的同一盤棋，照樣可以下";unTip.style.opacity=1;clearTimeout(unTipT);unTipT=setTimeout(()=>{if(unTip)unTip.style.opacity=0},1800)}catch(e){}pwPoke(1500)};
    const unUI=()=>{if(UNUI||!GIANT)return;const zb=el.querySelector(".pzoom");UNUI=document.createElement("button");UNUI.type="button";UNUI.className="un-ui";UNUI.textContent="⇅";UNUI.setAttribute("aria-label","翻到棋盤背面");UNUI.setAttribute("aria-pressed","false");
      UNUI.style.cssText="width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.82);color:#3a2a1c;font:800 17px/1 system-ui;box-shadow:0 1px 4px rgba(0,0,0,.2);padding:0;cursor:pointer";
      for(const ev of["pointerdown","pointerup","pointermove"])UNUI.addEventListener(ev,e=>e.stopPropagation());UNUI.onclick=e=>{e.stopPropagation();unSet()};if(zb)zb.prepend(UNUI);else el.append(UNUI)};
    /* 開發者 11/12「放大近中遠，把遠的地方放大到極限倍」：右下角那排加「🔭」望遠鏡——鏡頭停在棋盤上方不動，只把視角收窄（最多 40 倍），
       拖曳＝轉方向（越放大轉得越慢）、兩指／＋－＝倍率；越放大近景、中景越淡（像對焦到遠方），遠方程式畫的星系、更暗的星星淡入。再按一次回到原本的視角 */
    let TELE=null,TLUI=null;const teleSet=on=>{on=!!on;if(on===!!TELE||!GIANT)return;
      if(on){TELE={z:tzoom,y:tyaw,p:tpitch};GFOC=null;zoom=tzoom=1;tpitch=pitch=0;yaw=tyaw=0}
      else{const o=TELE;TELE=null;tzoom=o.z;tyaw=o.y;tpitch=o.p;zoom=Math.max(zoom,1);if(CAMV.fov){cam.fov=CAMV.fov;cam.updateProjectionMatrix()}}
      if(TLUI){TLUI.setAttribute("aria-pressed",String(!!TELE));TLUI.setAttribute("aria-label",TELE?"關掉望遠鏡":"望遠鏡：放大遠方")}
      try{if(!unTip){unTip=document.createElement("div");unTip.setAttribute("role","status");unTip.style.cssText="position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:5;font:700 13px/1.4 system-ui,sans-serif;color:#FFE08A;background:rgba(16,14,34,.84);border:1px solid rgba(255,224,138,.5);border-radius:99px;padding:5px 12px;white-space:nowrap;pointer-events:none;transition:opacity .35s;opacity:0";el.append(unTip)}
        unTip.textContent=TELE?"望遠鏡：兩指或＋放大（最多 40 倍），拖曳轉方向":"回到棋盤視角";unTip.style.opacity=1;clearTimeout(unTipT);unTipT=setTimeout(()=>{if(unTip)unTip.style.opacity=0},2200)}catch(e){}pwPoke(900)};
    const teleUI=()=>{if(TLUI||!GIANT)return;const zb=el.querySelector(".pzoom");TLUI=document.createElement("button");TLUI.type="button";TLUI.className="tele-ui";TLUI.textContent="🔭";TLUI.setAttribute("aria-label","望遠鏡：放大遠方");TLUI.setAttribute("aria-pressed","false");
      TLUI.style.cssText="width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.82);color:#3a2a1c;font:700 16px/1 system-ui;box-shadow:0 1px 4px rgba(0,0,0,.2);padding:0;cursor:pointer";
      for(const ev of["pointerdown","pointerup","pointermove"])TLUI.addEventListener(ev,e=>e.stopPropagation());TLUI.onclick=e=>{e.stopPropagation();teleSet(!TELE)};if(zb)zb.prepend(TLUI);else el.append(TLUI)};
    try{if(GIANT&&window.__PK&&localStorage.getItem("xq_dbg3d"))__PK.st=v=>{if(v){if(v.y!=null)tyaw=v.y;if(v.p!=null)tpitch=v.p;if(v.z!=null)tzoom=v.z}return{yaw,pitch,zoom,tele:!!TELE,under:UNDER,figs:gntFigs.length,stack:i=>gntStack(i)}};__PK.mem=()=>({geo:rd.info.memory.geometries,tex:rd.info.memory.textures,prog:rd.info.programs?rd.info.programs.length:null,objs:(()=>{let n=0;sc.traverse(()=>n++);return n})()});   /* 11/15 意見回饋 896（黑洞玩一陣子後跳出）：查 GPU 資源有沒有一直漲 */if(GIANT&&window.__PK&&localStorage.getItem("xq_dbg3d"))__PK.frame=()=>{yaw=tyaw;pitch=tpitch;zoom=tzoom;try{gntTick(0,0)}catch(e){}placeCam();if(MG){bplane.visible=false;BU.visible=false}rd.render(sc,cam);gntMirror();return rd.domElement.toDataURL("image/jpeg",.85)};
      if(GIANT&&window.__PK&&localStorage.getItem("xq_dbg3d")){__PK.fx=(K,m,fi,ti)=>{const g=pieces[fi],c=pieces[ti];if(m==="suck"){if(!c)return"沒有被吃的子";gntSuck(c,{K,f:fi,t:ti},()=>{});return"ok"}if(!g)return"沒有吃子的子";const ok=gntItemCap(g,K,fi,ti,()=>{},-1);return ok?"ok":"沒載好"};
        __PK.aim=k=>{const L=DEEPS.filter(o=>o.userData.story);const sp=L[k|0];if(!sp)return"沒有故事星系";teleSet(true);const P=new T.Vector3(GNT_V[1][0]*GS,GNT_V[1][1]*GS,GNT_V[1][2]*GS),W=new T.Vector3();sp.getWorldPosition(W);W.sub(P).normalize();const elv=Math.asin(W.y);yaw=tyaw=Math.atan2(W.x,-W.z);pitch=tpitch=(elv-.1)/1.2;zoom=tzoom=.03;pwPoke(3000);return sp.userData.story.id+"/"+L.length};   /* 測試截圖用：望遠鏡對準第 k 個故事星系（只有 xq_dbg3d 開著才有） */__PK.fxs=()=>({foc:GFOC?(MATED&&GFOC===MATED.an?"anchor":(GFOC.userData&&GFOC.userData.p)||"?"):null,cine:CINE?CINE.i:null,hit:!!(CINE&&CINE.hit),fxts:FXTS,busy:CAPBUSY,mated:!!MATED,shk:!!SHK,anims:anims.length});__PK.home=fi=>{const g=pieces[fi];if(g)at(g,fi)};__PK.step=dt=>{const cur=anims;anims=[];const keep=cur.filter(a=>{a.t+=dt;const p=Math.min(1,a.t/a.d);a.f(p);if(p>=1){a.end&&a.end();return false}return true});anims=keep.concat(anims);return anims.length}}}catch(e){}   /* 除錯：讀／設鏡頭；fx 直接演道具吃子或黑洞吸入、step 手動推進動畫（窗格在背景時用） */
    const gntPad=o=>{const sel=o.sel!=null&&o.sel>=0?o.sel:-1,T2=Array.isArray(o.targets)?o.targets.slice():[];
      if(sel<0||!T2.length){padSel=-1;padCur=-1;padT=[];if(PAD)PAD.style.display="none";padRing.visible=padBeam.visible=false;return}
      padUI();PAD.style.display="grid";if(sel!==padSel){padSel=sel;padCur=sel}padT=T2;padShow()};
    /* W166 第 4 期：門派陣法連線的 3D 版（判定、音效、報讀在 m/07z9n-formation.js formTick，這裡只畫；o.form＝{links, ev:"form"|"break"|"fade", at}）。
       棋盤面（TOP）上方一點點鋪金色發光帶子連住陣型裡的子，每顆子底下一圈金環；位置用 pos()，翻盤、黑洞巨盤（GS）、背面都跟棋子同一套座標。
       只在連線內容、翻盤、格距變了才重建，不在每一幀重建（規格第 7 節）；擺成淡入 .6 秒、斷開／淡出 .4 秒，減少動態直接出現、消失。色弱模式（LOOK.cb）改黃色。前綴 fm3 */
    let FM3=null,FM3K="";
    const fm3Free=g=>{if(!g)return;sc.remove(g);g.traverse(x=>{try{if(x.geometry)x.geometry.dispose();if(x.material)x.material.dispose()}catch(e){}})};
    const fm3Op=(g,p)=>g.traverse(x=>{if(x.material&&x.userData.op!=null)x.material.opacity=x.userData.op*p});
    function fm3Sync(f){const on=!!(f&&Array.isArray(f.links)&&f.links.length),cb=!!(LOOK&&LOOK.cb),k=on?[f.ev,f.at,JSON.stringify(f.links),flip,GS,cb].join("|"):"";if(k===FM3K)return;FM3K=k;
      const old=FM3;FM3=null;fm3Free(old);if(!on)return;
      const g=new T.Group(),col=cb?0xF5D000:0xE9B949,y=TOP+.03,out=f.ev==="break"||f.ev==="fade",mat=op=>{const m=new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});return m};
      const add=(geo,op,x,z,ry)=>{const m=new T.Mesh(geo,mat(op));m.userData.op=op;m.rotation.x=-PI/2;const h=new T.Group();h.add(m);h.position.set(x,y,z);h.rotation.y=ry||0;m.renderOrder=3;g.add(h);return h};
      const seen=new Set();
      for(const[a,b]of f.links){const[x1,z1]=pos(a),[x2,z2]=pos(b),dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz)||1,ry=Math.atan2(-dz,dx);
        /* 斷開：帶子從中間裂開（兩半各縮到 42%，往兩端退） */
        const segs=f.ev==="break"?[[x1+dx*.21,z1+dz*.21,len*.42],[x2-dx*.21,z2-dz*.21,len*.42]]:[[(x1+x2)/2,(z1+z2)/2,len]];
        for(const[mx,mz,L]of segs){add(new T.PlaneGeometry(L,.3*GS),.3,mx,mz,ry);add(new T.PlaneGeometry(L,.09*GS),.95,mx,mz,ry)}
        for(const i of[a,b]){if(seen.has(i))continue;seen.add(i);const[x,z]=pos(i);add(new T.RingGeometry(.5*GS,.57*GS,40),.9,x,z,0)}}
      sc.add(g);FM3=g;
      const t0=f.at?Math.max(0,(Date.now()-f.at)/1000):9,d=out?.4:.6;
      if(RDM||t0>=d){fm3Op(g,out?0:1);if(out){FM3=null;fm3Free(g)}return}   /* FM3K 留著：同一個斷開狀態重畫時不再重建 */
      fm3Op(g,out?1:0);anims.push({t:t0,d,rt:true,f:p=>{if(FM3===g)fm3Op(g,out?1-p:p)},end:()=>{if(out&&FM3===g){FM3=null;fm3Free(g)}}})}
    function draw(board,o,ex){o=o||{};ex=ex||{};drawn=true;GALL=!!ex.allStars;gxSet(ex.gx);BLZ=!!ex.blitz;LBK=(board||[]).join(",");{const ck=(ex.gid||"")+"|"+(ex.start||"");if(ck!==CAPKEY){CAPKEY=ck;CAPPK=null}CAPPK=capPeak(CAPPK,board);CAPBS=capBase(ex.start||null,CAPPK)}if(ANIMK!==CAPKEY){if(GIANT&&ANIMK!==null)animCut();ANIMK=CAPKEY}if(MATED&&LBK!==MATED.k){MATED.g.visible=true;MATED.g.scale.setScalar(MATED.s0);if(GFOC===MATED.an)GFOC=null;sc.remove(MATED.an);MATED=null}if(GIANT){const bk=ex.bhBoss&&ex.bhBoss.k?ex.bhBoss:null,bkk=bk?bk.k+"|"+(bk.s||1):"";if(bkk!==GBOSSK){GBOSSK=bkk;GBOSS=bk;prevB=null}}if(GIANT)tdSet(ex.tdCam||null,ex.tdFx!=null?ex.tdFx:null);   /* 11/14 塔防固定鏡頭（07bht-td.js bhtdParkEx） */if(GIANT){const R=ex.result||null;if(R!==gntRes){gntRes=R;if(R)setTimeout(()=>{for(const g of Object.values(pieces))if(g&&g.userData&&g.userData.B)gntAct(g,R==="r"?"cheer":R==="b"?"bow":"idle",4200)},600)}}try{const dk=[(board||[]).join(","),o.sel,(o.targets||[]).join(" "),o.last?o.last.f+"-"+o.last.t:"",o.check,o.flip?1:0,ex.thinking?1:0,ex.result||"",(ex.hint||[]).join(" "),o.pre?o.pre.f+">"+o.pre.t:"",o.pmOpp?o.pmOpp.f+">"+o.pmOpp.t:""].join("|");if(dk!==PW.dk){PW.dk=dk;pwPoke(1500)}}catch(e){pwPoke(1500)}   /* 11/11 省電：App 每 1.5 秒輪詢都會呼叫 draw，盤面真的有變才算「畫面在動」 */const nf=!!o.flip;
      {const lk=JSON.stringify(ex.look?[ex.look.k,ex.look.img,!!ex.look.gly,ex.look.pset,ex.look.pieces&&ex.look.pieces.r,ex.look.grid,!!ex.look.hc,!!ex.look.cb]:null);   /* 11/13：高對比／色弱模式切換也要重畫棋面（PKCB） */if(lk!==lookKey){lookKey=lk;LOOK=ex.look||null;
        if(LOOK){let n=0;const L0=[LOOK.img,LOOK.pieces&&LOOK.pieces.r,LOOK.pieces&&LOOK.pieces.b,...(LOOK.pset?PSRC(LOOK.pset):[])],done=()=>{if(++n>=L0.length&&LOOK===ex.look)refreshLook()};L0.forEach(src=>{if(!src||loadImg(src,done))done()})}
        refreshLook()}}
      if(nf!==flip){flip=nf;prevB=null}try{fm3Sync(o.form)}catch(e){}if(salon&&RFLIP!==flip){RFLIP=flip;updateBoard?.()}   /* W166 第 4 期：3D 陣法連線（fm3Sync） */if(GIANT)try{gntPad(o);gsUI();unUI();teleUI();storySet(ex.bhStars);gntHorseLock(o.sel!=null?o.sel:-1,board)}catch(e){}if(ex.bkey!==undefined)bkeySwap(ex.bkey);   /* 11/15 車輪戰 3D：換了一盤就直接擺好（bkeySwap） */   /* 搖桿：翻盤更新後才算方向；棋距拉桿 */
      const L=o.last&&o.last.f!=null&&o.last.t!=null?o.last:null,lk=L?L.f+"-"+L.t:"";
      const moved=prevB&&L&&lk!==prevLast&&board[L.t]&&board[L.t]===prevB[L.f]&&!board[L.f]&&pieces[L.f]&&board.filter(Boolean).length>=prevB.filter(Boolean).length-1;
      if(moved){const g=pieces[L.f],cap=pieces[L.t];delete pieces[L.f];pieces[L.t]=g;const[x0,z0]=pos(L.f),[x1,z1]=pos(L.t);
        const by=sideOf(board[L.t]),botSide=ex.botSide||null;if(GIANT)gntPly++;
        /* 開發者 11/12 hspx「黑洞吃子時，角色先放大 1.5 倍、然後吃對方，再變回原本的大小」：放大 .22 秒 → 放大的樣子跳過去 .42 秒 → 落地才開始吃子特效 → 停一下再縮回（共 .7 秒）。減少動態：照舊 */
        const GK=GIANT?String(board[L.t]||"").toUpperCase():"",GSCR=GIANT&&GK==="C"&&cap&&prevB?gntScreen(prevB,L.f,L.t):-1;   /* 黑洞：專屬走法動作用的棋種、炮的炮架 */
        const FIN=GIANT&&!!cap&&gntMateAfter(board,by);if(cap&&GIANT){CAPBUSY++;CAPB_T=performance.now()}   /* hspx 1086：這一步將死＝吃子放慢照分鏡；絕殺等吃子播完（CAPBUSY）才開始 */
        if(cap&&GIANT&&!RDM&&by==="r"&&gntItemCap(g,GK,L.f,L.t,()=>{try{gntCapFx(cap,by,board,{K:GK,f:L.f,t:L.t})}catch(e){gntDrop(cap);layoutCaptured(board);capDone()}},GSCR,FIN,cap)){}   /* 紅方七星：變出自己的物件吃子 */
        else if(cap&&GIANT&&!RDM){const s0=g.scale.x||1,capFx=()=>{try{gntCapFx(cap,by,board,{K:GK,f:L.f,t:L.t})}catch(e){gntDrop(cap);layoutCaptured(board)}};g.userData.capS0=s0;
          anims.push({t:0,d:.22,k:pkbzK(BLZ),f:p=>g.scale.setScalar(s0*(1+.5*ease(p))),end:()=>{g.scale.setScalar(s0*1.5);
            gntMove(g,GK,L.f,L.t,()=>{capFx();
              anims.push({t:0,d:.7,k:pkbzK(BLZ),f:p=>g.scale.setScalar(s0*(1.5-.5*ease(Math.max(0,(p-.45)/.55)))),end:()=>{g.scale.setScalar(s0);delete g.userData.capS0}})},{screen:GSCR})}})}
        else if(cap&&GIANT){try{gntCapFx(cap,by,board)}catch(e){gntDrop(cap);layoutCaptured(board)}}else if(cap){anims.push({t:0,d:.55,k:pkbzK(BLZ),f:p=>{cap.position.y=TOP+Math.sin(p*PI)*.9;cap.position.x+=(x1-x0)*.006;cap.position.z+=(z1>z0?.02:-.02);cap.rotation.z=p*2.2},end:()=>{if(GIANT)gntDrop(cap);else sc.remove(cap);layoutCaptured(board)}})}
        if(GIANT&&!cap)gntMove(g,GK,L.f,L.t,()=>landFx(L.t,true),{});
        else if(!(cap&&GIANT&&!RDM))anims.push({t:0,d:.42,k:pkbzK(BLZ),f:p=>{const e=ease(p);g.position.set(x0+(x1-x0)*e,TOP+Math.sin(p*PI)*1.1,z0+(z1-z0)*e)},end:()=>{at(g,L.t);if(!cap)landFx(L.t,false)}});
        if(GIANT&&o.check)try{gntCheckFx(L.t,board)}catch(e){}   /* 將軍：星樞警鐘 */
        if(botSide&&by===botSide){reach=1;reachT=0;opp.setFace(cap?"happy":"smile",1.4);if(cap){mate.setFace("open",1.6);mate.say(["小心！","哎呀，被吃了","沒關係，扳回來！"][Math.random()*3|0],2)}}
        else if(cap){mate.setFace("happy",1.6);mate.say(["吃得好！","漂亮！","好棋！"][Math.random()*3|0],1.8);if(botSide){opp.setFace("open",1.4);if((opp.B||oppSpr)&&Math.random()<.5)opp.say(["哎呀！","被吃了…","好棋！"][Math.random()*3|0])}}
        try{CR.move(by,prevB[L.t]||null)}catch(e){}if(GIANT)try{gntReact(g,by,cap)}catch(e){}
        // 棋盤其他地方若對不上（例如悔棋），整盤重排
        const exp=prevB.slice();exp[L.t]=exp[L.f];exp[L.f]=null;if(exp.join(",")!==board.join(",")){if(!(GIANT&&patchB(board,exp,L)))sync(board)}}
      else if(!prevB||board.join(",")!==prevB.join(",")){if(!(GIANT&&prevB&&lk===prevLast&&patchB(board,prevB,null)))sync(board)}
      prevB=board.slice();prevLast=lk;
      // 提示：上一步、選子、可走點、將軍
      markClr();checkRing=null;
      selI=o.sel!=null&&o.sel>=0?o.sel:-1;
      SNAP.b=board;SNAP.t=Array.isArray(o.targets)?o.targets:[];SNAP.me=ex.botSide?(ex.botSide==="r"?"b":"r"):(nf?"b":"r");   /* 11/11 點擊吸附要知道：哪些是己方棋子、哪些是綠點 */
      /* 上一步、可走點、可吃、將軍、電腦建議：pkcbMarks 決定畫什麼（高對比／色弱模式換形狀和色碼，見 PKCB），這裡照著畫 */
      for(const d of pkcbMarks(board,o,ex,{hc:!!(LOOK&&LOOK.hc),cb:!!(LOOK&&LOOK.cb)})){const m=markAdd(d);if(d.chk)checkRing=m}
      if(selI>=0&&board[selI]){markAdd({k:"ring",i:selI,col:0xFFFFFF,r:.7,w:.05,op:.9,m:"sel"});markAdd({k:"ring",i:selI,col:0xFFD25E,r:.63,w:.1,op:.95,m:"sel"})}   /* 12/13 Play 封測回饋（11/25）：選中的子在 3D 只會浮起，俯視看不出來；底下加一圈金色光環（外緣白邊，淺色木紋也看得到），2D 早在 #153 加了光暈 */
      for(const d of pkcbPre(o,pos))markAdd(d);   /* 第 13 輪 F4：預走標記（紫色虛線框、淡色箭頭、「預」字牌）、預走走出後對方那一步灰色虛線 */
      try{CR.chkSet(typeof o.check==="number"&&o.check>=0&&board[o.check]?sideOf(board[o.check]):null)}catch(e){}
      thinking=!!ex.thinking;setOpp(ex.opp||null);try{simSync(ex.simul)}catch(e){}setMate(ex.mateLook||null);setWatchers(ex.watchers);mySide=ex.botSide?(ex.botSide==="r"?"b":"r"):"r";try{CR.data(ex.crowd||null,o,ex)}catch(e){}
      if(ex.result&&ex.result!==mood){mood=ex.result;const b=ex.botSide;endT=END;const mm=mood,mk=CAPKEY,endOk=()=>!stopped&&mood===mm&&CAPKEY===mk;   /* W120：隊友那句話 1.5／1.8 秒後才說；到時場景停了（stopped）、開了新的一盤（mood 清掉或 gid 換了）就不說 */
        oppRes=mood==="draw"||!b?"draw":mood===b?"win":"lose";mateRes=oppRes==="win"?"lose":oppRes==="lose"?"win":"draw";
        if(mood==="draw"){opp.setFace("flat",99);mate.setFace("flat",99);mate.say("和棋，不錯喔！",3)}
        else if(b&&mood===b){opp.setFace("happy",99);opp.say(ex.oppWin||"我贏了！再來一盤？",3);mate.setFace("sad",99);setTimeout(()=>{if(endOk())mate.say("下次一定贏！",2.6)},1800)}
        else if(b){opp.setFace("sad",99);opp.say(ex.oppLose||"你好厲害…",3);mate.setFace("happy",99);setTimeout(()=>{if(endOk())mate.say("你贏了！太強了！",2.6)},1500)}}
      if(!ex.result&&mood){mood=null;endT=0;opp.setFace("smile");mate.setFace("smile")}}
    // ---------- 鏡頭與互動 ----------
    let yaw=0,pitch=0,tyaw=0,tpitch=0,zoom=1,tzoom=1,W=1,H=1,flatV=false;const BILLV=new T.Vector3();   // zoom＝鏡頭到棋盤中心的距離倍數（兩指捏合）
    /* 11/11 手機預設視角（AI 模擬玩家第二輪問題 5：俯視時棋子、排距只有約 20px）：手機直式、玩家沒存過視角（opt.view 沒給）→ 一開始就是「俯視＋拉近」，
       距離用 fitZoom 算到格距約 30px、棋盤框不出畫面；HOME＝點兩下回正要回到的樣子；玩家自己捏合／按 ＋－ 以後（userZ）就不再自動調距離 */
    let HOME={p:0,z:1,fit:false},userZ=false;const HFIT=()=>MOB&&W<=560&&CAMV.hr>=1.05;
    // 鏡頭（iPhone 可讀性）：坐在桌前、比較俯視的角度，讓棋盤幾乎撐滿整個寬度；上方留一段看到對面的對手
    const VH0=window.innerHeight||800;   // 只在建立時量一次螢幕高度（iPhone 捲動時網址列伸縮不會讓畫面跳）
    const CAMV={hr:1.14,ht:(window.__CAM||{}).ht||.24,dp:0};   // 畫面高寬比、水平視角的 tan(半角)（固定水平視野，窄螢幕不會切掉棋盤兩邊）
    // 意見回饋 218：螢幕夠高時畫面拉高一點（最多 1.32），多出來的都給下方（上緣維持原本的位置），露出棋盤前方的桌面讓小帥坐
    // 意見回饋 260：固定高度的對局頁（iPhone 主畫面 App 可用高度少、觀戰多一行狀態）不能比版面留給它的空間高，不然會壓到下面的玩家列
    const room=()=>{const box=el.parentElement,view=box&&box.parentElement;
      if(box&&/^(sticky|fixed)$/.test(getComputedStyle(box).position)){   /* fixed＝黑洞橫向滿版（07bh bhFull） */const bs=getComputedStyle(box);return box.clientHeight-parseFloat(bs.paddingTop)-parseFloat(bs.paddingBottom)}   /* 11/12 iPhone 橫向（第 6 輪截圖 18）：對局頁變兩欄、左欄固定高度，3D 照左欄高度算，不再比螢幕高 */
      if(!view||getComputedStyle(view).overflow!=="hidden")return 1e9;
      let used=0;const bR=box.getBoundingClientRect();for(const c of view.children){if(c===box||parseFloat(getComputedStyle(c).flexGrow)>0)continue;const cR=c.getBoundingClientRect();if(cR.width&&(cR.left>=bR.right||cR.right<=bR.left))continue;used+=c.offsetHeight}   /* #255 iPad 橫向兩欄：右欄的名牌、狀態、按鈕不在棋盤這一欄，不扣（原本扣掉約 190px，3D 只有 556 高、下面空一截） */const cs=getComputedStyle(box);   /* 撐開空白的那格（flex:1）不算 */return view.clientHeight-used-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)};
    const pkFullV=()=>{try{const b=el.parentElement;return!!b&&!!document.body&&["bhx-full","bh-field"].some(k=>document.body.classList.contains(k))&&getComputedStyle(b).position==="fixed"}catch(e){return false}};
    const fit=()=>{W=el.clientWidth||300;CAMV.hr=clamp((VH0-300)/W,1.14,1.32);const rm=room();if(W*CAMV.hr>rm)CAMV.hr=Math.max(.3,rm/W);if(TDC&&rm>0&&rm<1e8)CAMV.hr=Math.max(.3,rm/W);   /* 11/14 塔防固定鏡頭：畫面高度直接撐滿版面給的格子（直拿滿版） */const FULLV=pkFullV();if(FULLV&&rm>0&&rm<1e8)CAMV.hr=rm/W;   /* 黑洞直橫滿版：實際畫布和棋盤框等高，棋子投影和觸控使用同一大小。 */
      // 畫面被壓矮（比 1.14 扁）時：上下視角維持 1.14 的範圍、左右看得更廣，不會把對面和近端的小帥切掉（意見回饋：5:49 截圖）
      const vr=Math.max(CAMV.hr,1.14);CAMV.dp=FULLV?0:Math.atan(CAMV.ht*1.14)-Math.atan(CAMV.ht*vr);H=   /* 滿版：多出來的高度上下平分（棋盤在畫面中間，讓得開瀏海和 Home 條），不是全給下方 */Math.round(W*CAMV.hr);el.style.height=H+"px";rd.setSize(W,H,false);cam.aspect=W/H;
      const fieldMargin=GIANT&&document.body.classList.contains("bh-field")&&H>W?1.22:1; cam.fov=clamp(2*Math.atan(CAMV.ht*vr*fieldMargin)*180/PI,38,FULLV?95:62);CAMV.fov=cam.fov;   /* 滿版直式：上下視角放寬（左右看到的寬度跟原本一樣，棋盤不會被左右切掉；多出來的上下是星空和盤底） */cam.updateProjectionMatrix();   /* CAMV.fov：望遠鏡（GIANT TELE）拿來當 1 倍的視角 */
      {const nn=CAMV.hr>=1.24;if(nn!==capNear){capNear=nn;if(lastCapB)layoutCaptured(lastCapB)}}if(HOME.fit)zfit();pwPoke(400)};
    const CO=window.__CAM||{},camBase=new T.Vector3(...(CO.b||[0,27,26])),look=new T.Vector3(...(CO.l||[0,-.3,-.4])),PIV=new T.Vector3(0,-.3,0);   /* 意見回饋 374：小帥坐到正對面，鏡頭往後、往上一點，從他背後看過去；406：座位抬高後鏡頭再拉高，小帥才不會擋到最下排 */
    // 拉近拉遠＝鏡頭沿著「棋盤中心→座位」這條線前後移動，看的方向不變
    /* 意見回饋 375：左右拖曳＝鏡頭繞著棋桌轉（轉到對面就看得到小帥的臉、背景一樣是一整圈），上下拖曳＝俯視的高低；不動的時候跟原本的畫面一樣 */
    /* 意見回饋 421（構圖）：坐正的時候跟原本一樣（看整盤棋）；繞著桌子轉開時鏡頭自動放低一點、視線往上抬，畫面上半部讓給遠方的山水（前景平台和道具、中景城樓、遠景山和天空）；
       往上拖（壓低鏡頭）也一樣把視線抬到地平線附近，越過小帥的頭看出去 */
    const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},FADEV=new T.Vector3();
    /* 巨盤模式的鏡頭（開發者 11/12：「超大第一人稱是指可以放大到很多倍」）：只看 zoom 一條軸——
       zoom＝1 預設：斜上方看得清全盤；拉遠（＞1）慢慢升成俯視全局；放大（＜1）一路推進到紅方陣前、高度跟角色胸口差不多＝站在棋盤上的第一人稱，看得到七星的臉和胸前本命字。
       左右拖曳：遠的時候繞著棋盤轉，越近越像原地轉頭；上下拖曳：視線抬高壓低 */
    const GNT_V=[[0,2.15,9.4,0,1.68,2.2],[0,12.5,13.5,0,0,-.6],[0,27,6.5,0,0,0]],GV1=new T.Vector3(),GV2=new T.Vector3();
    /* 開發者 11/12「想要放大某個角色，就能放到他很多倍；目前放大畫面感覺會亂飄」：放大（zoom＜1）改成鎖定一位角色（GFOC）——
       點一下角色、或兩指捏合的位置最靠近的角色、或按＋時畫面中間的角色；鏡頭以他胸口為中心推近（距離＝18.8×zoom，最近約 0.5，看得到臉），
       左右拖曳＝繞著他轉、上下拖曳＝抬高壓低，中心不動就不會飄。點兩下回全盤。zoom≥1（拉遠）照原本的路線 */
    let GFOC=null;const GFL=new T.Vector3(0,0,-.6),GFT=new T.Vector3(0,0,-.6),GFD=new T.Vector3(),GFQ=new T.Vector3(),GF_D1=Math.hypot(12.5,14.1),GF_E1=Math.atan2(12.5,14.1);
    const gntOn=g=>{for(let o=g;o;o=o.parent){if(!o.visible)return false;if(o===sc)return true}return false};
    const gntFocus=(cx,cy,rad)=>{const r=cvs.getBoundingClientRect();let best=null,bd=rad;for(const g of gntFigs){if(!gntOn(g))continue;g.getWorldPosition(GFQ);GFQ.y+=GNT_H*.62;myv(GFQ).project(cam);if(GFQ.z>1)continue;
        const d=Math.hypot(r.left+(GFQ.x+1)/2*r.width-cx,r.top+(1-GFQ.y)/2*r.height-cy);if(d<bd){bd=d;best=g}}if(best){GFOC=best;pwPoke(1500)}return best};
    const gntCamNear=()=>{const k=smooth(1,.45,zoom);if(GFOC&&!gntOn(GFOC))GFOC=null;
      if(GFOC){GFOC.getWorldPosition(GFD);if(selI>=0&&pieces[selI]===GFOC)GFD.y=TOP+.32;GFD.y+=GNT_H*.62}   /* 選中的棋子會上下浮動，鏡頭用它浮起的固定高度，不跟著晃（Android 12 黑洞正面鏡頭停不穩） */else GFD.copy(GFL);GFD.lerp(GFL,1-k);
      const dd=GFT.distanceTo(GFD);GFT.lerp(GFD,dd>1e-3?.2:1);if(dd>1e-3)pwPoke(120);
      const e=GF_E1+(.22-GF_E1)*k+.45*k+(pitch-.5)*1.2,d=GF_D1*zoom*(1+(GS-1)*(1-k)),a=yaw;   /* 開發者 11/12「拖曳可以繞整球」：上下拖曳不再設上下限，可以一路轉過頭頂、繞到棋盤底下（pitch .5＝原本的預設角度） */
      cam.position.set(GFT.x+Math.sin(a)*Math.cos(e)*d,GFT.y+Math.sin(e)*d,GFT.z+Math.cos(a)*Math.cos(e)*d);
      const nr=clamp(d*.08,.02,.5);if(Math.abs(cam.near-nr)>1e-3){cam.near=nr;cam.updateProjectionMatrix()}
      GFQ.copy(GFT);GFQ.y-=.5*5.2*(1-k);gntUp(a,e);cam.lookAt(GFQ);cam.up.set(0,1,0);cam.rotateX(CAMV.dp*(1-k));gntClear(k>.35)};
    /* 繞整球的頭頂方向＝仰角增加的切線方向：轉過頭頂（cos＜0）畫面自然上下顛倒，從另一側看棋盤底下的鏡像角色是正的；FLIPUP 給左右拖曳、搖桿換算用 */
    let FLIPUP=false;const gntUp=(a,e)=>{const c=Math.cos(e),s=Math.sin(e);cam.up.set(-Math.sin(a)*s,c,-Math.cos(a)*s);FLIPUP=c<0};
    const gntOrb=(P,L,de,a0)=>{const vx=P.x-L.x,vy=P.y-L.y,vz=P.z-L.z,r=Math.hypot(vx,vy,vz),a=Math.atan2(vx,vz),e=Math.atan2(vy,Math.hypot(vx,vz))+de;
      P.set(L.x+Math.sin(a)*Math.cos(e)*r,L.y+Math.sin(e)*r,L.z+Math.cos(a)*Math.cos(e)*r);return[a,e]};
    /* 放大繞著角色轉時，鏡頭會穿進旁邊的角色、或被前排擋住：擋在鏡頭到目標這條線上（半徑 0.6 內）的其他角色先藏起來，拉遠就回來 */
    const GFR=new T.Vector3();const gntClear=on=>{const C=cam.position;for(const g of gntFigs){const inn=g.children[0];if(!inn)continue;let hide=!!(g.userData&&g.userData.txHid);   /* 11/14 太虛星尊上場時黑將外觀一直藏著（gntTxHide） */
      /* 開發者 11/12「某些角度會讓原本的棋子消失」：原本擋在視線上的角色都藏起來，玩家會以為那隻棋不見了（例如從黑方背後看，將被藏掉）。
         改成只有鏡頭真的鑽進角色身體裡（離身體中心 0.75 以內）才藏，擋住視線的照樣看得到 */
      if(!hide&&on&&g!==GFOC&&g.parent){g.getWorldPosition(GFR);GFR.y+=GNT_H*.5;hide=GFR.distanceTo(C)<.75}
      if(inn.visible===hide)inn.visible=!hide}};
    /* W68（開發者 11/22）：黑洞背面視角（UNDER）鏡頭幾乎貼著盤底，前排人偶會把正後方的子擋住（例：中路炮擋住 22 號俥，看不到也點不到）。
       先試過「擋住的前排半透明」：偵測對了，但背面是鏡像畫面，半透明人偶畫出來是一團黑影（11/22 預覽站實拍）；開發者改選「點重疊處跳選單」。
       gntStack(i)：背面時，從 i 往畫面上方找「左右差不到半格、底座差不到一個人偶身高」的子，一路接下去（前排→後排）；只在背面、而且盤面是自己的回合才用。 */
    const gntStack=i=>{if(!UNDER||!GIANT)return[i];const B=SNAP.b;if(!B)return[i];const a0=screenOf(0),a8=screenOf(8),hw=a0&&a8?Math.abs(a8.x-a0.x)/8*.42:14;
      const at=k=>{const b=screenOf(k),h=headOf(k);return b&&h?{k,x:b.x,y1:Math.max(b.y,h.y),hh:Math.abs(b.y-h.y)}:null};
      const L=[];for(let k=0;k<90;k++)if(B[k]&&pieces[k]){const q=at(k);if(q)L.push(q)}
      const out=[i];let cur=L.find(q=>q.k===i);while(cur){const nx=L.filter(q=>!out.includes(q.k)&&Math.abs(q.x-cur.x)<hw&&cur.y1-q.y1>0&&cur.y1-q.y1<Math.max(q.hh,12)*1.25).sort((a,b)=>b.y1-a.y1)[0];if(!nx)break;out.push(nx.k);cur=nx}
      return out};
    /* 疊住的子跳一排按鈕（只列自己的子），按了＝點那一顆；點旁邊或 4 秒沒按就收起來 */
    let stkMenu=null,stkT=0;const stkClose=()=>{clearTimeout(stkT);if(stkMenu){stkMenu.remove();stkMenu=null}};
    const showStack=(L,x,y)=>{stkClose();const B=SNAP.b,own=L.filter(k=>B[k]&&sideOf(B[k])===SNAP.me);if(!own.length)return false;
      const r=el.getBoundingClientRect();stkMenu=document.createElement("div");stkMenu.setAttribute("role","menu");stkMenu.setAttribute("aria-label","這裡疊了幾顆子，選一顆");
      stkMenu.style.cssText="position:absolute;z-index:6;display:flex;gap:6px;padding:6px 8px;background:rgba(255,250,240,.96);border:1.5px solid #c8961e;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.35);transform:translate(-50%,-115%);font:700 15px/1 system-ui,sans-serif";
      stkMenu.style.left=Math.max(70,Math.min(r.width-70,x-r.left))+"px";stkMenu.style.top=Math.max(60,y-r.top)+"px";
      const tip=document.createElement("span");tip.textContent="選哪顆？";tip.style.cssText="align-self:center;color:#3a2618;font-size:13px;margin-right:2px";stkMenu.append(tip);
      for(const k of own){const b=document.createElement("button");b.type="button";b.setAttribute("role","menuitem");const p=B[k];b.textContent=(NAMES[sideOf(p)]||{})[p.toUpperCase()]||p;
        b.style.cssText="min-width:40px;min-height:40px;border-radius:50%;border:2px solid #8a6a3a;background:#f7ecd2;color:"+(sideOf(p)==="r"?"#b0261c":"#222")+";font:800 18px/1 serif;cursor:pointer";
        p3TapBtn(b,()=>{stkClose();if(opt.onTap)opt.onTap(k)});stkMenu.append(b)   /* W223：跟十字鍵一樣 pointerup 就動作（W219） */}
      el.append(stkMenu);stkT=setTimeout(stkClose,4000);return true};
    /* 點到一顆子：背面、還沒選子、正後方疊了別的子 → 跳選單；其他情況照舊 */
    const tapPiece=(i,x,y)=>{stkClose();if(selI<0&&UNDER&&GIANT){const L=gntStack(i),B=SNAP.b||[],own=L.filter(k=>B[k]&&sideOf(B[k])===SNAP.me);   /* PR #38 審查（iMac Claude 1）：自己的子只有一顆就直接選它（就算點到的是擋在前面的對方子），兩顆以上才跳選單 */
      if(own.length>1&&showStack(own,x,y))return;if(own.length===1&&own[0]!==i){if(opt.onTap)opt.onTap(own[0]);return}}if(opt.onTap)opt.onTap(i)};
    /* 望遠鏡：站在預設視角的位置（GNT_V[1]），往 yaw／pitch 的方向看；視角＝1 倍視角×zoom（zoom 最小 .025＝40 倍） */
    const gntTele=()=>{if(cam.near!==.5){cam.near=.5;cam.updateProjectionMatrix()}const P=GV1.set(GNT_V[1][0]*GS,GNT_V[1][1]*GS,GNT_V[1][2]*GS),az=-yaw,elv=clamp(.1+pitch*1.2,-.9,1.45);cam.position.copy(P);
      GV2.set(P.x-Math.sin(az)*Math.cos(elv),P.y+Math.sin(elv),P.z-Math.cos(az)*Math.cos(elv));cam.lookAt(GV2);const f=clamp((CAMV.fov||50)*zoom,1,CAMV.fov||50);if(Math.abs(cam.fov-f)>1e-4){cam.fov=f;cam.updateProjectionMatrix()}gntClear(false)};
    /* ---------- 11/14 黑洞塔防爽度第一批：固定鏡頭（story/黑洞塔防爽度_Gemini提案與審查_1114.md）----------
       TDC＝"top" 全局俯視（仰角 68°、FOV 38°）／"tilt" 臨陣斜角（48°、44°）：鏡頭在棋盤正後方看向盤心，不能拖曳轉、不能捏合（拖曳改成拿棋子）。
       距離：二分法找最近的距離，讓「左右各半格、前後各半格的棋盤＋最遠那排角色的頭」剛好放進畫面（TDPAD＝上右下左留白 px）；
       放得下以後用 setViewOffset 把棋盤移到畫面正中間（不改透視，screenOf／點擊吸附都照同一個投影算）。
       TDPU：放絕招時鏡頭往陣眼子推近 15%（約 0.9 秒來回；減少動態不推） */
    let TDK="",TDD=30,TDO=[0,0],TDPU=null,TDPAD=[16,2,4,2];const TDE={top:68,tilt:48},TDF={top:38,tilt:44},TDL=new T.Vector3(),TDV=new T.Vector3();
    /* 開發者 11/15（意見回饋 1134）：大棋盤視角下一指在空白處拖曳＝繞著棋盤轉看環景（左右＝繞一圈、上下＝抬高放低），放手 1.5 秒後自動慢慢回到預設視角；預設視角不變
       TDOR.yaw／el：相對預設視角的旋轉、仰角差（弧度）；hold＝手指還按著；rel＝放手的時間；t＝上一格的時間（回正照實際經過時間算，掉格也一樣快） */
    /* 11/15 hspx「黑洞塔防用手指移動視角的時候也可以放大縮小」：兩指捏合＝拉近拉遠（TDOR.z＝距離倍數，0.3～1.6），跟轉視角一起放手後慢慢回到預設；TDPT＝手指位置（只在塔防鏡頭用） */
    const TDPT=new Map();
    const TDOR={yaw:0,el:0,z:1,pin:null,hold:0,rel:0,t:0,rm:(()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}})()};   /* rm：減少動態＝放手 1.5 秒後直接切回，不滑 */
    /* 11/15 開發者「不是這種鏡像反轉，參考遊戲最開頭的黑洞對戰」：改成跟自由鏡頭一樣繞整球——上下拖曳不設上下限，一路轉過頭頂就到棋盤底下，頭頂方向照 gntUp 連續轉（轉過頭頂畫面自然顛倒、盤底鏡像角色是正的），不再到盤底突然翻面；
       放手回到比較近的那個預設：正面（仰角＝預設）或盤底（翻過頭頂的預設＝仰角＋180°），在盤底放手就停在盤底 */
    /* 11/16 開發者「放開手後，棋盤會轉向到錯的一邊」→ 選單選「一律回正面」：不再停在盤底（盤底的預設繞到黑方那一側，紅方跑到畫面上方），放手後一律慢慢轉回正面（紅方在下、從上往下看） */
    const tdElT=()=>{if(!TDC)return 0;const w=x=>x-Math.round(x/(2*PI))*2*PI;return TDOR.el-w(TDOR.el)};
    const tdOrbBack=now=>{const dt=Math.min(100,now-(TDOR.t||now));TDOR.t=now;const elT=tdElT();if(TDOR.hold||(!TDOR.yaw&&Math.abs(TDOR.el-elT)<1e-9&&TDOR.z===1))return;if(now-TDOR.rel<1500){pwPoke(100);return}
      if(TDOR.rm){TDOR.yaw=0;TDOR.el=elT;TDOR.z=1;return}TDOR.yaw-=Math.round(TDOR.yaw/(2*PI))*2*PI;const k=1-Math.exp(-dt/260);TDOR.yaw*=1-k;TDOR.el=elT+(TDOR.el-elT)*(1-k);TDOR.z=1+(TDOR.z-1)*(1-k);if(Math.abs(TDOR.yaw)<.002&&Math.abs(TDOR.el-elT)<.002&&Math.abs(TDOR.z-1)<.002){TDOR.yaw=0;TDOR.el=elT;TDOR.z=1}pwPoke(100)};
    const tdBox=(e,d)=>{cam.clearViewOffset();cam.position.set(0,TOP+Math.sin(e)*d,Math.cos(e)*d);cam.up.set(0,1,0);cam.lookAt(TDL.set(0,TOP,0));cam.updateMatrixWorld();cam.updateProjectionMatrix();
      const hf=TOP+GNT_H*FIGK*1.05,P=[];for(const x of[-4.5*GS,4.5*GS]){P.push([x,TOP,5*GS],[x,TOP,-5*GS],[x,hf,-4.5*GS],[x,hf*.5+TOP*.5,4.5*GS])}
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y,z]of P){TDV.set(x,y,z).project(cam);const px=(TDV.x+1)/2*W,py=(1-TDV.y)/2*H;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py)}return{x0,x1,y0,y1}};
    const tdFit=e=>{const ok=d=>{const b=tdBox(e,d);return b.x1-b.x0<=W-TDPAD[1]-TDPAD[3]&&b.y1-b.y0<=H-TDPAD[0]-TDPAD[2]};let lo=4,hi=400;if(!ok(hi))return{d:hi,o:[0,0]};
      for(let k=0;k<26;k++){const m=(lo+hi)/2;if(ok(m))hi=m;else lo=m}const b=tdBox(e,hi),cx=TDPAD[3]+(W-TDPAD[1]-TDPAD[3])/2,cy=TDPAD[0]+(H-TDPAD[0]-TDPAD[2])/2;return{d:hi,o:[(b.x0+b.x1)/2-cx,(b.y0+b.y1)/2-cy]}};
    const tdCam=()=>{const e0=TDE[TDC]*PI/180,f=TDF[TDC];if(cam.near!==.5)cam.near=.5;if(cam.fov!==f)cam.fov=f;
      const k=W+"x"+H+"|"+GS+"|"+TDC+"|"+FIGK+"|"+TDPAD.join(",");if(k!==TDK){TDK=k;const r=tdFit(e0);TDD=r.d;TDO=r.o}
      tdOrbBack(performance.now());const e=e0+TDOR.el,ya=TDOR.yaw,ow=1-Math.min(1,(Math.abs(ya)+Math.abs(e-e0)+Math.abs(TDOR.z-1))/.35);   /* ow：轉開、拉近時棋盤置中的偏移慢慢收掉，回來再補上 */
      let d=TDD*TDOR.z,lx=0,lz=0;if(TDPU){const p=clamp((performance.now()-TDPU.t0)/TDPU.d,0,1),u=Math.sin(p*PI);d*=1-.15*u;lx=TDPU.x*u*.35;lz=TDPU.z*u*.35;if(p>=1)TDPU=null;else pwPoke(60)}
      const hz=Math.cos(e)*d;cam.position.set(lx+Math.sin(ya)*hz,TOP+Math.sin(e)*d,lz+Math.cos(ya)*hz);gntUp(ya,e);cam.lookAt(TDL.set(lx,TOP,lz));cam.setViewOffset(W,H,TDO[0]*ow,TDO[1]*ow,W,H);cam.updateProjectionMatrix();gntClear(false);tdDeco()};
    /* 換固定鏡頭／換角色縮放：七星、星樞棋兵照 FIGK 縮放（fitTo 記的 fs × FIGK） */
    const tdFig=()=>{for(const g of gntFigs){const inn=g.children[0];if(inn&&inn.userData&&inn.userData.fs)inn.scale.setScalar(inn.userData.fs*FIGK)}};
    /* 11/15 開發者選 Gemini 方案 2（意見回饋 1136「黑洞塔防棋子太小，看不清誰是誰」）：塔防鏡頭下每個角色腳下一圈底座光環（我方暖金、敵方冷青），
       敵方再加一圈冷青描邊（借 XQTOON_KIT.hull 的墨線殼換色），黑子不再融進星空；離開塔防鏡頭就藏起來（tdCam 每格檢查、tdSet 切換時也跑一次） */
    const TDRG={};const tdRingMat=s=>{if(TDRG[s])return TDRG[s];const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),gr=x.createRadialGradient(64,64,24,64,64,63),col=s==="r"?"255,170,30":"40,215,255";   /* 棋盤半透明、最後才畫，會蓋一層色：顏色要比想要的更飽和 */
      gr.addColorStop(0,"rgba("+col+",0)");gr.addColorStop(.45,"rgba("+col+",.45)");gr.addColorStop(.74,"rgba("+col+",1)");gr.addColorStop(.88,"rgba("+col+",1)");gr.addColorStop(1,"rgba("+col+",0)");x.fillStyle=gr;x.fillRect(0,0,128,128);
      const tx=new T.CanvasTexture(c);if("colorSpace"in tx&&T.SRGBColorSpace)tx.colorSpace=T.SRGBColorSpace;return TDRG[s]=new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false})};
    const tdDeco=()=>{const on=!!TDC,KT=window.XQTOON_KIT;for(const g of gntFigs){const U=g.userData;if(!U||!U.p)continue;const ok=h=>!!h.parent;if(U.tdOn===on&&(!on||!U.tdRim||U.tdRim.every(ok)))continue;U.tdOn=on;const s=sideOf(U.p);
      if(on&&!U.tdRing){const m=new T.Mesh(TDRG.geo||(TDRG.geo=new T.PlaneGeometry(1,1)),tdRingMat(s));m.rotation.x=-PI/2;m.position.y=.04;m.scale.setScalar(.92*GS/(g.scale.x||1));m.raycast=()=>{};m.castShadow=m.receiveShadow=false;m.userData.giant=1;g.add(m);U.tdRing=m}if(U.tdRing)U.tdRing.visible=on;
      if(s==="b"&&KT&&KT.hull){if(on&&!(U.tdRim&&U.tdRim.every(ok))){U.tdRim=[];const ms=[];(g.children[0]||g).traverse(m=>{if(m.isMesh&&m.name!=="meGly"&&!KT.isHull(m)&&!(m.userData&&m.userData.gntOff)&&m.material&&!Array.isArray(m.material)&&!m.material.transparent)ms.push(m)});
          for(const m of ms){const h=KT.hull(m,{});if(!h||!h.material.uniforms)continue;const u=h.material.uniforms,ob=h.onBeforeRender;u.uInk.value.set(.42,.9,1);h.onBeforeRender=function(){if(ob)ob.apply(this,arguments);u.uW.value*=2.3;u.uMax.value*=2.6};   /* 比水墨畫風本來的黑墨線寬一倍多，青邊露在黑邊外面 */
            h.name="xqTdRim";m.add(h);U.tdRim.push(h)}}   /* XQTOON 切換畫風會拆掉墨線殼（toonApply），parent 沒了就重做 */
        if(U.tdRim)for(const h of U.tdRim)h.visible=on}}};
    const tdSet=(m,fx)=>{m=GIANT&&(m==="top"||m==="tilt")?m:null;if(fx!=null)TDFX=fx;if(m===TDC&&CAMV.td===m)return;TDC=m;CAMV.td=m;TDOR.yaw=TDOR.el=TDOR.hold=0;TDOR.z=1;TDOR.pin=null;TDPT.clear();   /* 11/14 修：TDC 是整個模組共用的，CAMV.td 是這個 3D 實例自己的——第二次進塔防（換關、重打、再刷）會建新實例，原本看 TDC 一樣就 return，新實例的 CAMV.td 一直沒設，鏡頭走自由鏡頭（偏一邊、左右被切），切一次視角才好 */if(m){TELE=null;GFOC=null;if(zoom<1)zoom=tzoom=1}TDK="";TDPU=null;const k=m==="top"?.82:1;if(k!==FIGK){FIGK=k;tdFig()}
      if(!m){cam.clearViewOffset();cam.updateProjectionMatrix();if(CAMV.fov){cam.fov=CAMV.fov;cam.updateProjectionMatrix()}}try{tdDeco()}catch(e){}tdDragEnd(true);try{if(el.isConnected)fit()}catch(e){}try{if(m)hint.textContent="點棋子走棋・拖空白處轉看四周・右上 👁 換視角"}catch(e){}try{el.classList.toggle("tdcam",!!m)}catch(e){}pwPoke(600)};
    const gntCam=()=>{GFL.set(0,0,-.6*GS);if(CAMV.td){TELE=null;if(zoom!==1||tzoom!==1)zoom=tzoom=1;return tdCam()}   /* 11/14 修：塔防固定鏡頭要排在望遠鏡、放大前面——開場「入座運鏡」跑完會把 zoom 停在首頁視角（小於 1），原本先走 gntCamNear，進關後棋盤偏一邊、左右被切，要切一次視角才正常 */if(TELE)return gntTele();if(zoom<1)return gntCamNear();   /* 塔防固定鏡頭（CAMV.td＝TDC；tdSet 開的時候已經把望遠鏡、放大收掉） */if(cam.near!==.5){cam.near=.5;cam.updateProjectionMatrix()}GFT.copy(GFL);gntClear(false);
      const near=0,far=smooth(1.05,2.6,zoom),mix=(a,b,k)=>a.map((v,j)=>v+(b[j]-v)*k);let v=mix(GNT_V[1],GNT_V[0],near);v=mix(v,GNT_V[2],far);v=v.map(x=>x*GS);   /* 格距放大，鏡頭跟著等比拉遠 */
      const P=GV1.set(v[0],v[1],v[2]),L=GV2.set(v[3],v[4]-.5*(2.2+3*(1-near)),v[5]),ao=yaw*(1-near),ah=yaw*near*.8;   /* 視線高度固定在預設（pitch .5）；上下拖曳改成繞著視線中心轉（gntOrb） */
      {const c=Math.cos(ao),s=Math.sin(ao),x=P.x,z=P.z;P.x=x*c+z*s;P.z=-x*s+z*c;const lx=L.x,lz=L.z;L.x=lx*c+lz*s;L.z=-lx*s+lz*c}
      if(ah){const dx=L.x-P.x,dz=L.z-P.z,c=Math.cos(ah),s=Math.sin(ah);L.x=P.x+dx*c+dz*s;L.z=P.z-dx*s+dz*c}
      const[oa,oe]=gntOrb(P,L,(pitch-.5)*1.2);cam.position.copy(P);gntUp(oa,oe);cam.lookAt(L);cam.up.set(0,1,0);cam.rotateX(CAMV.dp)};
    const placeCam=()=>{if(GIANT){gntCam();UNDER=cam.position.y<MY;if(!UNDER)stkClose();if(UNUI&&UNUI.getAttribute("aria-pressed")!==String(UNDER)){UNUI.setAttribute("aria-pressed",String(UNDER));UNUI.setAttribute("aria-label",UNDER?"轉回棋盤正面":"轉到棋盤背面")}return}const wy=Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw))),orb=smooth(.2,1.1,wy),low=clamp(-pitch/.7,0,1);
      const off=camBase.clone().sub(PIV),lk=look.clone().sub(PIV),el0=Math.atan2(off.y,Math.hypot(off.x,off.z)),el=clamp(el0+pitch-.26*orb,.1,1.5),R=Math.min(off.length()*zoom,330),az=Math.atan2(off.x,off.z)+yaw;
      /* 開發者 11/4：畫面拉遠看石台底下的朝代大地圖——鏡頭距離超過 105（長卷半徑的 62%）以後，鏡頭慢慢升高成俯視，長卷、天空跟著淡掉，霧也變淡 */
      const kf=smooth(105,220,R),elF=el+(1.38-el)*kf;   /* 意見回饋 525：拉到一半還要看得到環景長卷（517 時提早淡掉，改回原本的距離） */
      if(kf!==lastKf){lastKf=kf;for(const m of FARHIDE){m.visible=kf<.98;if(m.material){m.material.opacity=1-kf;m.material.transparent=true}}if(MAPM){const a=smooth(.3,.62,kf);MAPM.visible=a>0;MAPM.material.opacity=a;if(HILL)HILL.visible=a<.9}   /* 11/10 開發者「宋朝地面整個是土色」：古地圖鋪在山坡上方，原本一拉遠（kf .04）就淡入、紙色把草地山坡整片蓋成土黃；改成拉得比較遠（kf .3 起）才浮現 */if(sc.fog){sc.fog.near=70+kf*260;sc.fog.far=320+kf*520}}
      /* 意見回饋 647：疆域層跟著地圖淡入（開關關掉就不顯示）；次要地名鏡頭拉近（距離 255 以內）才出現，拉遠到 295 完全淡掉 */
      if(MAPM&&MAPO.length){const a=MAPM.visible?MAPM.material.opacity:0;MAPMN=1-smooth(255,295,R);
        if(RTF&&a>0){const tn=performance.now();if(!RTA||tn-RTT>800){RTT=tn;RTF()}}RTA=a;   /* 意見回饋 658：地圖一出現、之後每 0.8 秒問一次路線有沒有變（解完一站回來、換了模式） */const key=a.toFixed(3)+"/"+MAPMN.toFixed(3)+"/"+RON;
        if(key!==MAPOK){MAPOK=key;for(const o of MAPO){const v=a*(o.k==="r"?(RON?1:0):o.k==="m"?MAPMN:1);o.m.visible=v>.01;o.m.material.opacity=v}if(MAPP)MAPP.style.display=a>.5?"block":"none";if(RTP)RTP.style.display=a>.5&&RTS?"block":"none"}}
      lk.y+=4*orb*(1-low)+4.5*low;
      cam.position.set(PIV.x+Math.sin(az)*Math.cos(elF)*R,PIV.y+Math.sin(elF)*R,PIV.z+Math.cos(az)*Math.cos(elF)*R);
      const c=Math.cos(yaw),s2=Math.sin(yaw);cam.lookAt(PIV.x+lk.x*c+lk.z*s2,PIV.y+lk.y,PIV.z-lk.x*s2+lk.z*c);cam.rotateX(CAMV.dp);
      if(OPPG)try{oppGhost()}catch(e){}   /* 11/15 幻影棋客半透明 */
      for(const b of bills){const m=b.m;if(b.cup){const[fx,fz]=b.cup,cx=cam.position.x-fx,cy=cam.position.y-.015,cz=cam.position.z-fz,e=Math.atan2(cy,Math.hypot(cx,cz)),t=clamp((b.hb*Math.cos(e)+.03)/Math.max(cy,.5),0,.5);
          m.position.set(fx+cx*t,.015+cy*t,fz+cz*t)}
        else if(b.anchor){const dx0=cam.position.x-b.anchor[0],dz0=cam.position.z-b.anchor[1],d0=Math.hypot(dx0,dz0)||1;m.position.set(b.anchor[0]-dx0/d0*b.back,b.y,b.anchor[1]-dz0/d0*b.back)}
        if(b.orb){const[r,a0,sp,y,op]=b.orb,a=a0+pwT()/1000*sp,z=Math.sin(a)*r;m.position.set(Math.cos(a)*r,y,z);m.material.opacity=op*clamp((16-z)/10,0,1);continue}   /* 經典世界繞著飄的雲；飄到鏡頭這一側（z 大）就淡掉，不擋畫面 */
        if(b.smk){const[x0,y0,z0,ph]=b.smk,u=(pwT()/1000*.33+ph)%1;m.position.set(x0+Math.sin(u*5+ph*9)*.18,y0+u*2.4,z0);m.material.opacity=.3*Math.sin(Math.PI*u);m.scale.setScalar(.35+u*1.1);continue}   /* 香爐的煙 */
        if(b.bob||b.br){const ts=pwT()/1000;if(b.bob)m.position.y=b.y+Math.sin(ts*b.bob[0]+b.bob[1])*b.bob[2];if(b.br)m.material.opacity=b.br[2]+Math.sin(ts*b.br[0]+b.br[1])*b.br[3]}   /* 經典世界的懸浮畫卷、幻影棋客 */
        const wp=m.getWorldPosition(BILLV),dx=cam.position.x-wp.x,dz=cam.position.z-wp.z;m.rotation.set(-b.tilt*Math.atan2(cam.position.y-wp.y,Math.hypot(dx,dz)),Math.atan2(dx,dz),0)}
      if(fades.length){const fx=PIV.x-cam.position.x,fz=PIV.z-cam.position.z,fd=Math.hypot(fx,fz)||1;   /* 桌子後面、離畫面中線 9～21 度以內的樹慢慢變淡（最淡 0.28） */
        for(const m of fades){const wp=m.getWorldPosition(FADEV),vx=wp.x-cam.position.x,vz=wp.z-cam.position.z,vd=Math.hypot(vx,vz)||1,dot=(vx*fx+vz*fz)/fd;
          const a=Math.acos(clamp(dot/vd,-1,1)),k=dot>fd*.7?smooth(.16,.36,a):1;m.material.opacity=.28+.72*k;m.material.depthWrite=k>.98}}};
    const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),-TOP),hitP=new T.Vector3();
    /* 11/11 點擊吸附（AI 模擬玩家第二輪問題 5：阿嬤點偏 4px 沒選到、阿哲點傌選到隔壁的俥）：
       以前先用射線打棋子模型（棋子半徑 .485、鄰子只隔 .03，斜看時側面也算，手指偏幾 px 就打到隔壁那顆），沒打到再打棋盤面（高度是盤面、不是棋子頂面，點在棋子上緣會落到後一排的空點）。
       現在改成在「畫面上」比距離：90 個交叉點投影到螢幕（有子的用棋子頂面中心），交給上面的 tapSnap 挑——沒選子吸己方棋子、選了子吸綠點；兩個一樣近就不猜（回 -2，畫面提示） */
    const pickRay=()=>{const hits=ray.intersectObjects(Object.values(pieces),true);if(hits.length){let o=hits[0].object;while(o.parent&&!o.userData.p)o=o.parent;const i=+Object.keys(pieces).find(k=>pieces[k]===o);if(i>=0)return i}
      if(!ray.ray.intersectPlane(plane,hitP))return -1;let c=Math.round(hitP.x+4),r2=Math.round(hitP.z+4.5);if(Math.abs(hitP.x+4-c)>.48||Math.abs(hitP.z+4.5-r2)>.48)return -1;
      if(c<0||c>8||r2<0||r2>9)return -1;if(flip){c=8-c;r2=9-r2}return r2*9+c};
    let tapAmb=null;const SV=new T.Vector3();
    const pick=(cx,cy)=>{const r=rd.domElement.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);tapAmb=null;
      const B=SNAP.b;if(!B||!r.width)return pickRay();
      const prj=(x,y,z)=>{myv(SV.set(x,y,z)).project(cam);return[(SV.x+1)/2*r.width,(1-SV.y)/2*r.height]},tg=new Set(SNAP.t),P=[];
      if(selI>=0){const M=[];for(const i of tg){const[x,z]=pos(i),y=TOP+(TDC?0:.012),q=prj(x,y,z);if(SV.z < -1||SV.z>1)continue;const qx=prj(x+GS,y,z),qz=prj(x,y,z+GS);
          M.push({i,x:q[0],y:q[1],s:Math.max(4,Math.min(Math.hypot(qx[0]-q[0],qx[1]-q[1]),Math.hypot(qz[0]-q[0],qz[1]-q[1])))})}
        const m=tapMarker(M,cx-r.left,cy-r.top);if(m){if(m.amb){tapAmb=m.amb;return -2}return m.i}}
      for(let i=0;i<90;i++){const[x,z]=pos(i),g=pieces[i],y=g?(TDC?TOP+(g.userData.th||.27)*FIGK*.75:g.position.y+(g.userData.th||.27)):TOP,q=prj(x,y,z);   /* 塔防固定鏡頭：量角色身體中段（選中浮起也不跟著跑） */if(SV.z>1)continue;const qx=prj(x+1,y,z),qz=prj(x,y,z+1);
        const own=!!B[i]&&sideOf(B[i])===SNAP.me,t=selI>=0&&tg.has(i);
        P.push({i,x:q[0],y:q[1],s:Math.max(4,Math.min(Math.hypot(qx[0]-q[0],qx[1]-q[1]),Math.hypot(qz[0]-q[0],qz[1]-q[1]))),occ:!!B[i],c:own||t,w:t?.9:1})}
      const o=tapSnap(P,cx-r.left,cy-r.top,{r:TDC?30:28});if(o.amb){tapAmb=o.amb;return -2}return o.i};   /* 塔防：吸附半徑至少 30px（直徑 60，遠端底線也點得到） */
    /* 兩個一樣近：不選，閃一下那兩個位置＋一行字，請玩家點準一點 */
    let ambTip=null,ambT=0;const showAmb=a=>{try{for(const i of a){const m=ring(i,0xF2B233,.58,.1,.95);setTimeout(()=>{if(m.parent)m.parent.remove(m)},1300)}
      if(!ambTip){ambTip=document.createElement("div");ambTip.setAttribute("role","status");ambTip.style.cssText="position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);z-index:5;font:700 14px/1.4 system-ui,sans-serif;color:#3a2618;background:rgba(255,250,240,.95);border:1.5px solid #c8961e;border-radius:10px;padding:7px 12px;white-space:nowrap;pointer-events:none;transition:opacity .35s;opacity:0";el.append(ambTip)}
      ambTip.textContent="兩個位置一樣近，請點準一點";ambTip.style.opacity=1;clearTimeout(ambT);ambT=setTimeout(()=>{if(ambTip)ambTip.style.opacity=0},1600)}catch(e){}};
    /* 11/11 手機預設視角：暫時把鏡頭擺到俯視（pitch .5）、試不同距離去量棋盤框和格距（boardMeas／fitZoom），量完放回原位；格距目標 30px、最近拉到 .45 倍 */
    const zFitCalc=()=>{if(!HFIT())return 1;const y0=yaw,p0=pitch,z0=zoom,V=new T.Vector3();let r=1;
      try{const prj=(x,y,z)=>{V.set(x,y,z).project(cam);return[(V.x+1)/2*W,(1-V.y)/2*H]};
        r=fitZoom(z=>{yaw=0;pitch=.5;zoom=z;placeCam();cam.updateMatrixWorld();return boardMeas(prj,W,H,{bw:BW,bh:BH,top:TOP,ph:.27})},.45,1,30)}catch(e){r=1}
      yaw=y0;pitch=p0;zoom=z0;placeCam();cam.updateMatrixWorld();return r};
    const zfit=()=>{const was=HOME.z,z=zFitCalc();HOME={p:.5,z,fit:true};if(!userZ&&!tyaw&&tpitch===.5&&Math.abs(tzoom-was)<1e-6)tzoom=z};   /* 畫面大小變了（轉向、網址列）：還在預設視角、沒自己縮放過，就跟著重算 */
    const goTopFit=now=>{zfit();tyaw=0;tpitch=.5;tzoom=HOME.z;userZ=false;flatV=false;mate.g.visible=true;if(now){yaw=0;pitch=.5;zoom=HOME.z;placeCam()}};
    /* 11/11 入座運鏡（評比第 2 輪 Gemini「修正手機預設視角，找回敘事沉浸感」：topfit 拉近以後看不到對面的人和小帥）：
       手機直式、沒存過視角、這一盤還沒播過（INTRO_SEEN，App 開著就記得；06-cpu 傳 opt.intro＝這盤的代號）→ 先用原本「坐著看」的視角（俯角 0、距離 1 倍）停 1.8 秒，再 0.8 秒 ease 移到 topfit。
       IN.ph：wait（園子還沒淡入）→ hold（停住）→ run（移動）→ done；運鏡中手指一按下就 held（鏡頭停在原地），放開時照常當成點棋盤（用玩家當下看到的畫面吸附），處理完直接跳到 topfit；
       拖曳、捏合、按 ＋－、俯視／平視按鈕、點兩下回正：運鏡結束、交給玩家（不跳）。系統設了「減少動態效果」就不運鏡、直接 topfit */
    const RDM=(()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}})(),IN={ph:"done",t0:0,key:null,hold:1800,dur:800};
    const inOn=()=>IN.ph==="wait"||IN.ph==="hold"||IN.ph==="run"||IN.ph==="held";
    const inEnd=snap=>{if(!inOn())return;IN.ph="done";if(snap)goTopFit(true)};
    const inStart=(k,ready)=>{if(!k||INTRO_SEEN.has(k)||RDM||!HFIT())return false;zfit();yaw-=Math.round(yaw/TAU)*TAU;tyaw=0;tpitch=0;tzoom=1;userZ=false;flatV=false;mate.g.visible=true;
      IN.key=k;if(ready){INTRO_SEEN.add(k);IN.ph="hold";IN.t0=performance.now()}else IN.ph="wait";return true};
    // 意見回饋 240：點到物件（樹、桌子、茶杯、長椅、凳子、燈籠、對手、遠方背景）就回報是什麼，App 跳出說明
    /* 意見回饋 277：用 128 格的透明度圖，看點的位置附近 r 格內最不透明的值（手指不用剛好點在細細的椅背、樹枝上） */
    const AC=new Map(),AS=128,alphaAt=(im,u,v,r)=>{let a=AC.get(im);if(!a){const c=document.createElement("canvas");c.width=AS;c.height=AS;const g=c.getContext("2d");
        try{g.drawImage(im,0,0,AS,AS);a={d:g.getImageData(0,0,AS,AS).data}}catch(e){a={d:null}}AC.set(im,a)}
      if(!a.d)return 255;const x0=clamp(Math.floor(u*AS),0,AS-1),y0=clamp(Math.floor((1-v)*AS),0,AS-1);let m=0;r=r||0;
      for(let y=Math.max(0,y0-r);y<=Math.min(AS-1,y0+r);y++)for(let x=Math.max(0,x0-r);x<=Math.min(AS-1,x0+r);x++){const al=a.d[(y*AS+x)*4+3];if(al>m)m=al}return m};
    const infoPick=()=>{   // 用 pick() 剛設好的那條射線
      if(ray.ray.intersectPlane(plane,hitP)&&Math.abs(hitP.x)<BW/2&&Math.abs(hitP.z)<BH/2)return null;   // 點在棋盤（含邊框）上不算
      // 人：觀戰者、近端的小帥、對面的 3D 小帥（點了看棋友資料）
      for(const h of ray.intersectObjects([watchG,mate.g,...(oppSpr?[]:[opp.g])],true)){let o=h.object;while(o&&o!==watchG&&o!==mate.g&&o!==opp.g&&!(o.userData&&o.userData.pid))o=o.parent;
        if(!o)continue;if(o===mate.g)return"mate";if(o===opp.g)return"opp";if(o.userData&&o.userData.pid)return"p:"+o.userData.pid}
      const cand=infos.slice();if(oppSpr)cand.push(oppSpr.sp);let near=null;
      for(const h of ray.intersectObjects(cand,false)){const o=h.object,isOpp=oppSpr&&o===oppSpr.sp,k=isOpp?"opp":o.userData.info,im=isOpp?o.material.map.image:o.userData.img;
        if(im&&h.uv&&alphaAt(im,h.uv.x,h.uv.y,3)<60){if(!near&&alphaAt(im,h.uv.x,h.uv.y,12)>=60)near=k;continue}return k}
      if(!oppSpr&&opp.g.visible&&ray.intersectObject(opp.g,true).length)return"opp";
      if(near)return near;   /* 點在鏤空的椅背、樹葉縫裡：算點到那個物件，不要穿過去變成遠方風景 */
      {const q=new T.Vector3(),onT=y=>ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),q)&&Math.hypot(q.x,q.z)<8.4;for(let y=0;y>=-2.6;y-=.2)if(onT(y))return"table"}   /* 桌子的側邊 */
      // 都沒點到：射線碰到平台地面（離桌子 24 以內）就不算；越過平台的就是遠方背景
      const gp=new T.Plane(new T.Vector3(0,1,0),-FL),gh=new T.Vector3(),onG=ray.ray.intersectPlane(gp,gh);
      /* 意見回饋 517：拉遠看朝代地圖時，點地名附近（地圖寬度 5% 以內）跳出那個地方的介紹 */
      if(onG&&RTS&&lastKf>.25&&Math.hypot(gh.x,gh.z)<ERAMAP_R){const px=(gh.x/ERAMAP_R+1)*50,py=(gh.z/ERAMAP_R+1)*50;let best=null,bd=3.2;for(const q of RTS){const d=Math.hypot(q[1]-px,q[2]-py);if(d<bd){bd=d;best=q}}if(best)return"map:"+best[0]}   /* 意見回饋 658（B 輿圖遊歷）：路線上的站先檢查（有些站地圖原本沒標） */
      if(onG&&MAPL&&lastKf>.25&&Math.hypot(gh.x,gh.z)<ERAMAP_R){const px=(gh.x/ERAMAP_R+1)*50,py=(gh.z/ERAMAP_R+1)*50;let best=null,bd=5;for(const l of MAPL){if(l[4]===2&&MAPMN<.3)continue;const d=Math.hypot((l[5]!=null?l[5]:l[1])-px,(l[6]!=null?l[6]:l[2])-py);if(d<bd){bd=d;best=l}}if(best)return"map:"+best[0]}
      if(onG&&Math.hypot(gh.x,gh.z)<24)return null;
      /* 意見回饋 525：點到遠方長卷，照點到的位置找那一段畫的是什麼（山、城、塔……），找不到才用整體介紹 */
      if(PSPOTS&&PANM&&PANM.visible&&PANDH){const h=ray.intersectObject(PANM,false)[0];if(h&&h.uv){const ix=(((1-h.uv.x)-PANROT/360)%1+1)%1,iy=((1-h.uv.y)*PANO.H-PANO.mt)/PANDH;let best=null,ba=9;
        for(const p of PSPOTS){const dx=ix<p.x0?p.x0-ix:ix>p.x1?ix-p.x1:0,dy=iy<p.y0?p.y0-iy:iy>p.y1?iy-p.y1:0;if(dx>.025||dy>.12)continue;const a=(p.x1-p.x0)*(p.y1-p.y0)+dx*4+dy;if(a<ba){ba=a;best=p}}
        if(best)return"pano:"+best.name}}
      return"bg"};
    // 觸控：一指拖曳轉頭（有朝代長卷的可以整圈轉身，其他左右各約 69 度）、兩指捏合拉近拉遠（0.6～1.25 倍）、點一下選子、點兩下回正（含縮放）
    /* 意見回饋 360：公園的棋盤可以放得更大、縮得更小（兩指捏合的範圍放寬），右下角加 ＋／－ 按鈕 */
    const ZMIN=GIANT?.025:.35,ZMAX=GIANT?2.6:8.8,   /* 開發者 11/4：拉得更遠，看得到石台底下整張朝代地圖（鏡頭距離另外不超過長卷半徑的 62%） */
    cvs=rd.domElement,ptrs=new Map();let down=null,lastTap=0,pinch=null;
    {const zb=document.createElement("div");zb.className="pzoom";zb.style.cssText="position:absolute;right:8px;bottom:8px;z-index:3;display:flex;flex-direction:column;gap:6px";
      for(const[t,f,l]of[["＋",.8,"放大"],["－",1.25,"縮小"]]){const b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",l);
        b.style.cssText="width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.82);color:#3a2a1c;font:700 20px/1 system-ui;box-shadow:0 1px 4px rgba(0,0,0,.2);padding:0;cursor:pointer";
        b.addEventListener("pointerdown",e=>e.stopPropagation());b.addEventListener("pointerup",e=>e.stopPropagation());
        b.onclick=e=>{e.stopPropagation();inEnd(false);userZ=true;if(GIANT&&f<1&&!GFOC&&!TELE)try{const r=cvs.getBoundingClientRect();gntFocus(r.left+r.width/2,r.top+r.height*.55,1e9)}catch(_){}tzoom=clamp(tzoom*(GIANT&&f<1&&tzoom<.5?.7:f),ZMIN,ZMAX)};zb.append(b)}
      el.append(zb);
      /* W70：巨盤的按鈕列不蓋棋格（見 p3PzLift）。鏡頭會動，所以每 400ms 重算；關掉場景（stopped）就停。
         黑洞滿版（07bh bhx-full）用 !important 把 bottom 改成 calc(var(--pz-lift,8px) + 安全區)：所以同時設 --pz-lift，並先量出別的樣式額外加的距離 ex（實際離底 − 我設的 pzB），用 H−ex 當可用高度 */
      if(GIANT){let pzB=8;const pzT=setInterval(()=>{if(stopped){clearInterval(pzT);return}try{const r=el.getBoundingClientRect(),zr=zb.getBoundingClientRect();if(!r.height||!zr.height)return;const pts=[];for(let i=0;i<90;i++){const q=screenOf(i);if(q)pts.push({x:q.x-r.left,y:q.y-r.top})}
        const ex=Math.max(0,Math.round(r.bottom-zr.bottom)-pzB),b=p3PzLift(r.height-ex,zr.height,zr.left-r.left,zr.right-r.left,pts,14,24,60);if(b!==pzB){pzB=b;zb.style.bottom=b+"px";zb.style.setProperty("--pz-lift",b+"px")}}catch(e){}},400)}
      /* W239（11/29 黑洞第一戰正面 412×846：60 號格被左下「▦ 平面棋盤」.pk2d 蓋住）：左下鈕也照 p3PkUp 往上讓，跟 W70 的迴圈分開跑。.pk2d 由 06-cpu 掛在外層（不在 el 裡），
         要抬時鈕和提示泡泡 .pk2d-tip 加 .pk2d-up（m.css、07bh 另有 .pk2d-up 規則：原本的距離＋var(--pk2d-up)），這裡只算多抬幾 px（u），設在鈕的父層；每輪都同步 class（提示泡泡會晚出現）；鈕在上半部（橫向 top:10px）或收進 .pk-control-dock 就不動；關掉場景清掉變數 */
      if(GIANT){let pkU=0,pkH=null;const pkC=on=>{if(pkH)for(const t of pkH.querySelectorAll(".pk2d,.pk2d-tip"))t.classList.toggle("pk2d-up",on)};const pkT=setInterval(()=>{if(stopped){clearInterval(pkT);if(pkH){pkC(false);pkH.style.removeProperty("--pk2d-up")}return}try{const r=el.getBoundingClientRect();if(!r.height)return;
        const k=[...document.querySelectorAll(".pk2d")].find(x=>!x.hidden&&x.offsetParent&&!x.closest(".pk-control-dock"));if(!k)return;const kr=k.getBoundingClientRect();let u=0;
        if(kr.height&&kr.top+pkU>r.top+r.height/2){const pts=[];for(let i=0;i<90;i++){const q=screenOf(i);if(q)pts.push({x:q.x-r.left,y:q.y-r.top})}const g0=Math.round(r.bottom-kr.bottom)-pkU;u=p3PkUp(r.height,g0,kr.height,kr.left-r.left,kr.right-r.left,pts)}
        if(u!==pkU){pkU=u;pkH=k.parentElement;pkH.style.setProperty("--pk2d-up",u+"px")}pkC(pkU>0)}catch(e){}},400)}}
    const reset=()=>{inEnd(false);if(GIANT)GFOC=null;if(TELE){yaw-=Math.round(yaw/TAU)*TAU;tyaw=0;tpitch=0;tzoom=1;return}   /* 望遠鏡裡點兩下：回 1 倍、正前方 */yaw-=Math.round(yaw/TAU)*TAU;if(GIANT){const P2=TAU/1.2;pitch-=Math.round((pitch-HOME.p)/P2)*P2}   /* 繞了好幾圈也走最近的路回正 */tyaw=0;tpitch=HOME.p;tzoom=HOME.z;userZ=false};   // 轉了好幾圈也走最近的路回正
    const spread=()=>{const a=[...ptrs.values()];return Math.max(20,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y))};
    /* ---------- 11/14 塔防固定鏡頭的手指操作（點選為主＋拖曳；不轉鏡頭、不捏合）----------
       點：照 pick（投影後最近的交叉點＋吸附）→ opt.onTap；點到棋盤外＝取消選取（再點一次選中的子）。
       拖：按在己方棋子上移動超過 10px＝拿起來：先選它（App 畫出落點），3D 角色藏起來，換一顆 DOM 棋子浮在手指上方 45px；
       放開：用浮起那顆的位置找落點，是合法落點就走（opt.onTap），不是就 200ms 彈回原位（不判違規、選取留著） */
    let TDP=null;const TDUP=45;
    const tdGhost=i=>{const p=SNAP.b&&SNAP.b[i];if(!p)return null;const s=sideOf(p),d=document.createElement("div");d.className="td-ghost "+(s==="r"?"r":"b");d.textContent=NAMES[s][p.toUpperCase()]||"";d.setAttribute("aria-hidden","true");
      d.style.cssText="position:fixed;left:0;top:0;z-index:60;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 27px/1 serif;pointer-events:none;will-change:transform;"+
        (s==="r"?"color:#B3121F;background:radial-gradient(circle at 40% 35%,#FFF6DD,#F2D9A2 70%,#C99A4A);border:3px solid #FFE08A;":"color:#FFE6A3;background:radial-gradient(circle at 40% 35%,#2A2F55,#10132A 72%);border:3px solid #E9C46A;")+"box-shadow:0 12px 18px rgba(0,0,0,.55),0 0 14px rgba(255,224,138,.7)";document.body.append(d);return d};
    const tdGhostAt=(d,x,y)=>{if(d)d.style.transform="translate("+Math.round(x)+"px,"+Math.round(y)+"px) scale(1.12)"};
    const tdDragEnd=snap=>{const P=TDP;if(!P||!P.drag)return;const D=P.drag;P.drag=null;const g=pieces[D.i];const fin=()=>{try{D.el.remove()}catch(e){}if(g&&g.userData.tdHid){g.visible=true;delete g.userData.tdHid}pwPoke(200)};
      if(snap||RDM||TDFX<1){fin();return}const s=screenOf(D.i);if(!s){fin();return}D.el.style.transition="transform .2s ease-out";tdGhostAt(D.el,s.x,s.y);setTimeout(fin,210)};
    const tdDown=e=>{TDPT.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(TDPT.size>=2){if(TDP&&TDP.drag)return;const A=[...TDPT.values()];TDOR.pin={d0:Math.max(20,Math.hypot(A[0].x-A[1].x,A[0].y-A[1].y)),z0:TDOR.z};TDOR.hold=1;if(TDP){TDP.no=1;TDP.orb=null;TDP.moved=true}try{cvs.setPointerCapture(e.pointerId)}catch(_){}return}   /* 第二根手指＝開始捏合（正在拖棋子時不理） */
      if(TDP&&TDP.drag)tdDragEnd(true);inEnd(false);try{cvs.setPointerCapture(e.pointerId)}catch(_){}const i=pick(e.clientX,e.clientY);TDP={id:e.pointerId,x:e.clientX,y:e.clientY,i,drag:null,moved:false}};
    const tdMove=e=>{if(TDPT.has(e.pointerId))TDPT.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(TDOR.pin){const A=[...TDPT.values()];if(A.length>=2){const d=Math.max(20,Math.hypot(A[0].x-A[1].x,A[0].y-A[1].y));TDOR.z=clamp(TDOR.pin.z0*TDOR.pin.d0/d,.3,1.6);pwPoke(100)}return}   /* 兩指張開＝拉近（距離倍數變小） */
      const P=TDP;if(!P||e.pointerId!==P.id)return;const dx=e.clientX-P.x,dy=e.clientY-P.y;if(!P.moved&&Math.hypot(dx,dy)<10)return;P.moved=true;
      if(P.orb){TDOR.yaw-=(FLIPUP?-1:1)*(e.clientX-P.orb.x)*.008;TDOR.el+=(e.clientY-P.orb.y)*.005;P.orb.x=e.clientX;P.orb.y=e.clientY;pwPoke(100);return}   /* 空白處拖曳＝繞整球轉（照每次移動的量累加：轉過頭頂畫面顛倒時左右跟著反過來，手指往哪拖畫面就往哪轉，不會跳） */
      if(!P.drag&&!P.no){const i=P.i,B=SNAP.b;if(!(i>=0&&B&&B[i]&&sideOf(B[i])===SNAP.me)){P.no=1;P.orb={x:e.clientX,y:e.clientY};TDOR.hold=1;return}if(selI!==i&&opt.onTap)opt.onTap(i);if(selI!==i||!pieces[i]){P.no=1;return}
        const el2=tdGhost(i);if(!el2){P.no=1;return}const g=pieces[i];g.visible=false;g.userData.tdHid=1;P.drag={i,el:el2};try{if(navigator.vibrate)navigator.vibrate(8)}catch(_){}}
      if(P.drag){tdGhostAt(P.drag.el,e.clientX,e.clientY-TDUP);pwPoke(100)}};
    const tdUp=e=>{TDPT.delete(e.pointerId);if(TDOR.pin){if(TDPT.size<2){TDOR.pin=null;TDOR.hold=0;TDOR.rel=performance.now();TDP=null;pwPoke(1700)}return}   /* 捏合放手：剩下的那根手指不再拖、不算點擊 */
      const P=TDP;if(!P||e.pointerId!==P.id)return;TDP=null;if(P.orb){TDOR.hold=0;TDOR.rel=performance.now();pwPoke(1700);return}
      if(P.drag){TDP={drag:P.drag};const i=pick(e.clientX,e.clientY-TDUP),ok=i>=0&&selI>=0&&SNAP.t.includes(i);if(ok){tdDragEnd(true);if(opt.onTap)opt.onTap(i)}else{tdDragEnd(false);if(i===-2&&tapAmb)showAmb(tapAmb)}TDP=null;return}
      if(P.moved)return;stkClose();const i=pick(e.clientX,e.clientY);if(i===-2){if(tapAmb)showAmb(tapAmb);return}if(i>=0){tapPiece(i,e.clientX,e.clientY);return}
      if(selI>=0&&opt.onTap)opt.onTap(selI)};   /* 點棋盤外＝取消選取 */
    /* 11/16 hspx P0（開發者「不知道滑到那個地方 導致轉動旋轉會壞掉失常」「會無法兩指放大或是正常旋轉畫面」）：手指滑出畫面、碰到按鈕或被系統手勢搶走時，iPhone 有時不送 pointerup／pointercancel，
       ptrs（塔防是 TDPT）留下一根看不見的手指，之後一根手指按下去就被當成兩指捏合。第一根手指（isPrimary＝這時沒有別的手指在螢幕上）按下時先清掉殘留的；失去追蹤（lostpointercapture）也當放開 */
    const ptrGhost=e=>{if(!e.isPrimary)return;if(ptrs.size){ptrs.clear();pinch=null;down=null}if(TDPT.size){TDPT.clear();if(TDOR.pin){TDOR.pin=null;TDOR.hold=0}}};
    cvs.addEventListener("pointerdown",e=>{ptrGhost(e);if(TDC){tdDown(e);return}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cvs.setPointerCapture(e.pointerId)}catch(_){}
      if(ptrs.size>=2){inEnd(false);if(!pinch){pinch={d:spread(),z:tzoom};if(GIANT&&!TELE)try{const a=[...ptrs.values()];gntFocus((a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2,1e9)}catch(_){}}down=null;lastTap=0;return}   /* 黑洞：兩指中間最靠近的角色＝放大的中心 */
      if(IN.ph==="hold"||IN.ph==="run")IN.ph="held";   /* 入座運鏡中按下去：鏡頭先停在玩家看到的位置 */
      down={x:e.clientX,y:e.clientY,t:performance.now(),y0:tyaw,p0:tpitch,moved:false}});
    cvs.addEventListener("pointermove",e=>{if(TDC){tdMove(e);return}const pt=ptrs.get(e.pointerId);if(pt){pt.x=e.clientX;pt.y=e.clientY}
      if(pinch){if(ptrs.size>=2){tzoom=clamp(pinch.z*pinch.d/spread(),ZMIN,ZMAX);userZ=true}return}
      if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)>9)down.moved=true;
      if(down.moved){if(IN.ph==="held")inEnd(false);const tk=TELE?Math.max(zoom,.03):1,y=down.y0-(FLIPUP?-dx:dx)/W*1.6*tk;tyaw=FULL?y:clamp(y,-1.2,1.2);tpitch=TELE?clamp(down.p0+dy/H*1.6*tk,-.8,1.1):GIANT?down.p0+dy/H*2.4:clamp(down.p0+dy/H*1.6,-1.0,.5)}});   /* 望遠鏡：越放大轉得越慢、可以往上看 */
    const up=e=>{if(TDC){tdUp(e);return}ptrs.delete(e.pointerId);
      // 捏合結束：剩下那根手指接著拖曳轉頭（從現在的位置開始算，不會跳），放開也不算點擊
      if(pinch){if(ptrs.size<2){pinch=null;const p=[...ptrs.values()][0];down=p?{x:p.x,y:p.y,t:performance.now(),y0:tyaw,p0:tpitch,moved:true}:null}return}
      if(!down)return;const d=down;down=null;if(d.moved)return;const inH=IN.ph==="held";   /* 11/11 入座運鏡中點的這一下：用玩家當下看到的畫面照常吸附、選子，處理完才跳到 topfit */
      try{const now=performance.now();
      const i0=pick(e.clientX,e.clientY),onPc=i0>=0||i0===-2;   /* 11/17 iMac H P2-3：按「＋」放大後點棋子，兩下太快（選子、再點落點）會被當成「點兩下回全盤」，鏡頭又縮回去。點到棋盤格（選子、走子）一律照常處理，只有點在棋盤外的兩下才回正 */
      if(!onPc&&now-lastTap<320&&(tyaw||tpitch!==HOME.p||tzoom!==HOME.z)){reset();lastTap=0;return}lastTap=onPc?0:now;let fg=null;if(GIANT)try{fg=gntFocus(e.clientX,e.clientY,70)}catch(_){}stkClose();const i=pick(e.clientX,e.clientY);   /* 點棋盤任何地方都先收起疊子選單（PR #38 審查：點空白處原本沒收） */if(i===-2){if(tapAmb)showAmb(tapAmb);return}
      if(i>=0){
        tapPiece(i,e.clientX,e.clientY);
        // 選子後保留這一格看到的視角，讓落點留在手指剛看到的位置。
        if(!GIANT&&selI>=0){inEnd(false);tyaw=yaw;tpitch=pitch;tzoom=zoom}
        return
      }
      if(fg)return;   /* 黑洞：點到角色＝鎖定放大中心，不開旁邊物件的介紹 */
      if(selI>=0&&opt.onTap){opt.onTap(selI);return}
      if(opt.onInfo){const k=infoPick();if(k)opt.onInfo(k)}}finally{if(inH)inEnd(true)}};
    cvs.addEventListener("pointerup",up);cvs.addEventListener("lostpointercapture",e=>{if(!ptrs.has(e.pointerId)&&!TDPT.has(e.pointerId))return;if(TDC){TDPT.delete(e.pointerId);if(TDPT.size<2&&TDOR.pin){TDOR.pin=null;TDOR.hold=0;TDOR.rel=performance.now();pwPoke(1700)}return}ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size)down=null});   /* 11/16 P0：沒送 pointerup 就失去追蹤＝當放開（正常放開時 up 已經刪掉，這裡什麼都不做） */
    cvs.addEventListener("pointercancel",e=>{if(TDC){tdDragEnd(true);TDP=null;TDPT.delete(e.pointerId);TDOR.pin=null;if(TDOR.hold){TDOR.hold=0;TDOR.rel=performance.now();pwPoke(1700)}return}ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;down=null;if(IN.ph==="held")inEnd(true)});
    // 觸控板捏合（瀏覽器送 ctrl＋滾輪）也能縮放；iOS Safari 的 gesture 事件擋掉，免得整頁被放大
    cvs.addEventListener("wheel",e=>{if(!e.ctrlKey||TDC)return;e.preventDefault();inEnd(false);userZ=true;tzoom=clamp(tzoom*Math.exp(e.deltaY*.01),ZMIN,ZMAX)},{passive:false});
    for(const ev of["gesturestart","gesturechange"])el.addEventListener(ev,e=>e.preventDefault(),{passive:false});
    // ---------- 動畫迴圈 ----------
    let stopped=false,last=performance.now(),roomN=0;
    const R=(B,i,x,y,z)=>{B.arms[i].rotation.set(x,y,z)};
    /* 11/10 開發者「玩家可能不知道縮小會有朝代地圖，引誘玩家在對戰過程中、不影響對戰的情況下去看大地圖」（Gemini 60 號，開發者選第 3、2、5 案＋第一次拉遠的驚喜全做）：
       ① 電腦想棋超過 1.2 秒：畫面上方飄一條竹簡「幻影棋客：此步容我深思，你先退一步賞景？」（電腦一下完就收）；
       ② 一盤下完、結果視窗關掉以後：小帥說「咦？這圓石台底下好像畫著什麼？」；
       ③ 剛進這一朝的園子：右下角「－」輕輕發亮，旁邊小紙條「〇〇到〇〇有多遠？往外看就知道！」（各朝名城，史學顧問核）；
       被將軍、玩家選著棋子、電腦以外的對局（線上、同桌）不跳 ①；每種提示 6 秒自己淡掉、點一下就收；這一朝拉遠看過地圖一次，就再也不提示。
       第一次拉遠看到地圖：一枚朱印「啪」地蓋在這一朝的京城，旁邊寫「原來我們在這裡」，一條虛線一路畫到另一座名城（就是 ③ 問的那兩座），約 7 秒後淡去。
       看過的朝代記在 localStorage m_mapSeen（不進雲端存檔，換手機會再提示一次，無妨） */
    /* 名城：[顯示的名字, 地圖上的標籤名]（史學顧問 11/10 核：唐改長安到揚州、五代汴州改開封、宋杭州改臨安；地圖沒有這個字的借同地的標籤位置） */
    const MH_CITY={qin:[["咸陽"],["邯鄲"]],han:[["長安"],["洛陽"]],sanguo:[["許昌"],["成都"]],weijin:[["洛陽"],["建康"]],nanbei:[["建康"],["平城"]],sui:[["大興"],["江都"]],tang:[["長安"],["揚州"]],wudai:[["開封","汴梁"],["金陵"]],song:[["汴京"],["臨安","杭州"]],yuan:[["大都"],["杭州"]],ming:[["南京"],["北京"]],qing:[["北京"],["江寧","江南"]]};
    const mhNm=c=>c[0],mhKey=c=>c[1]||c[0];
    /* W257（開發者 11/29 iPhone 回報「車輪戰這邊會寫上南京到北京的距離，這樣不對」）：車輪戰在江南棋館（opt.era 明朝＋opt.indoor），室內拉遠不浮出朝代大地圖（見上面 !opt.indoor&&loadImg），
       三種提示、拉遠的朱印都沒有地圖可看。室內一開始就當「這一朝看過了」：提示、朱印、－鈕發亮、載地名全部不跑，也不寫進 m_mapSeen（不影響真的園子） */
    const MH={seen:opt.indoor?true:(()=>{try{return(JSON.parse(localStorage.getItem("m_mapSeen")||"{}")||{})[EK]}catch(e){return false}})(),box:null,cur:null,curT:0,thinkT:0,did:{},endWait:0,pulse:null,cer:null,L:null};
    if(!MH.seen&&MH_CITY[EK])fetch("data/eramap/labels.json").then(r=>r.ok?r.json():null).then(J=>{if(J&&Array.isArray(J[EK]))MH.L=J[EK]}).catch(()=>{});
    const mhCss=()=>{if(document.getElementById("mhCss"))return;const s=document.createElement("style");s.id="mhCss";s.textContent=`
.mh-tip{position:absolute;z-index:4;pointer-events:auto;cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;font:700 13.5px/1.45 var(--serif,serif);color:#2a1f15}
.mh-tip.on{opacity:1}.mh-tip small{display:block;font-weight:600;font-size:12.5px;color:#5a4630;margin-top:2px}
.mh-top{left:50%;top:44px;transform:translate(-50%,-8px);max-width:86%;padding:7px 14px;background:linear-gradient(90deg,#d9c79c,#f3e9cf 8%,#f3e9cf 92%,#d9c79c);border:1px solid #8a6a3a;border-radius:3px;box-shadow:0 2px 8px rgba(0,0,0,.25);text-align:center}.mh-top.on{transform:translate(-50%,0)}
.mh-say{left:50%;bottom:62px;transform:translate(-50%,6px);max-width:80%;padding:8px 12px;background:#fffaf0;border:1.5px solid #3a2618;border-radius:14px;box-shadow:0 2px 8px rgba(0,0,0,.25);text-align:center}.mh-say.on{transform:translate(-50%,0)}
.mh-say::after{content:"";position:absolute;left:50%;bottom:-8px;margin-left:-7px;border:7px solid transparent;border-top-color:#3a2618;border-bottom:0}
.mh-note{right:56px;bottom:14px;transform:translateX(6px);max-width:62%;padding:6px 10px;background:#fbf3df;border:1px solid #c8961e;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.22)}.mh-note.on{transform:none}
.mh-note,.mh-tip:not(.on){pointer-events:none}
.mh-glow{animation:mhGlow 1.3s ease-in-out infinite}@keyframes mhGlow{0%,100%{box-shadow:0 0 0 0 rgba(242,180,40,.0)}50%{box-shadow:0 0 0 7px rgba(242,180,40,.55)}}
.mh-cer{position:absolute;inset:0;z-index:4;pointer-events:none;transition:opacity .8s}.mh-cer svg{position:absolute;inset:0;width:100%;height:100%}
.mh-seal{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;background:#a3241a;color:#f6e6cc;border:2px solid #f6e6cc;box-shadow:0 0 0 2px #a3241a,0 3px 8px rgba(0,0,0,.35);border-radius:4px;display:flex;align-items:center;justify-content:center;font:900 15px/1.05 var(--kai,var(--serif,serif));text-align:center;animation:mhStamp .45s cubic-bezier(.2,1.6,.4,1) both}
@keyframes mhStamp{0%{transform:scale(2.6) rotate(-12deg);opacity:0}60%{opacity:1}100%{transform:scale(1) rotate(-4deg);opacity:1}}
.mh-lab{position:absolute;transform:translate(-50%,0);margin-top:24px;white-space:nowrap;font:800 13.5px/1.2 var(--kai,var(--serif,serif));color:#3a1a10;background:rgba(251,243,223,.92);border:1px solid #8a6a3a;border-radius:3px;padding:3px 7px}
@media (prefers-reduced-motion:reduce){.mh-glow{animation:none}.mh-seal{animation:none}}`;document.head.append(s)};
    const mhShow=(cls,html,ms)=>{if(MH.cur)return false;mhCss();const d=document.createElement("div");d.className="mh-tip "+cls;d.innerHTML=html;el.append(d);requestAnimationFrame(()=>d.classList.add("on"));
      const close=()=>{if(MH.cur!==d)return;MH.cur=null;d.classList.remove("on");setTimeout(()=>d.remove(),450)};d.onclick=e=>{e.stopPropagation();close()};d._close=close;MH.cur=d;MH.curT=ms/1000;return true};
    const mhClose=()=>{if(MH.cur&&MH.cur._close)MH.cur._close()};
    const mhSeen=()=>{MH.seen=true;mhClose();if(MH.pulse){MH.pulse.classList.remove("mh-glow");MH.pulse=null}try{const o=JSON.parse(localStorage.getItem("m_mapSeen")||"{}")||{};o[EK]=1;localStorage.setItem("m_mapSeen",JSON.stringify(o))}catch(e){}};
    /* 第一次拉遠：朱印＋虛線（地圖座標 x%、y% → 地面 → 鏡頭投影到畫面） */
    const mhPt=(nm)=>{const r=MH.L&&MH.L.find(q=>q[0]===nm);return r?[(r[1]/50-1)*ERAMAP_R,(r[2]/50-1)*ERAMAP_R]:null};
    const mhScr=([x,z])=>{const v=new T.Vector3(x,FL,z).project(cam);return[(v.x+1)/2*el.clientWidth,(1-v.y)/2*el.clientHeight]};
    function mhCeremony(){const C0=MH_CITY[EK];if(!C0)return;const C=[mhNm(C0[0]),mhNm(C0[1])],A=mhPt(mhKey(C0[0])),B=mhPt(mhKey(C0[1]));if(!A)return;mhCss();const d=document.createElement("div");d.className="mh-cer";
      d.innerHTML=`<svg aria-hidden="true"><path fill="none" stroke="#a3241a" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/></svg><div class="mh-seal" data-noi18n>${C[0].length<=2?C[0].split("").join("<br>"):"印"}</div><div class="mh-lab">原來我們在這裡・${C[0]}</div>${B?`<div class="mh-lab mh-lab2">${C[1]}</div>`:""}`;
      el.append(d);MH.cer={d,A,B,t:0,path:d.querySelector("path"),seal:d.querySelector(".mh-seal"),lab:d.querySelector(".mh-lab"),lab2:d.querySelector(".mh-lab2")}}
    function mhTick(dt){
      if(MH.cer){const c=MH.cer;c.t+=dt;const[a1,a2]=mhScr(c.A);c.seal.style.left=a1+"px";c.seal.style.top=a2+"px";c.lab.style.left=a1+"px";c.lab.style.top=a2+"px";
        if(c.B){const[b1,b2]=mhScr(c.B),k=Math.min(1,Math.max(0,(c.t-.6)/2.2)),x=a1+(b1-a1)*k,y=a2+(b2-a2)*k;c.path.setAttribute("d",`M${a1},${a2} L${x},${y}`);if(c.lab2){c.lab2.style.left=b1+"px";c.lab2.style.top=(b2-30)+"px";c.lab2.style.opacity=k>=1?1:0}}
        if(c.t>7.5)c.d.style.opacity=0;if(c.t>8.5){c.d.remove();MH.cer=null}}
      if(MH.cur){MH.curT-=dt;if(MH.curT<=0||MH.cur.classList.contains("mh-top")&&!thinking)mhClose()}
      if(lastKf>.55&&!MH.seen){mhSeen();mhCeremony();return}
      if(MH.seen||lastKf>.05)return;
      const busy=selI>=0||!!checkRing||document.querySelector(".modal,#sheet.show");
      /* ③ 剛進園子：－ 鈕發亮＋小紙條（每座園子一次） */
      if(!MH.did.n&&MH_CITY[EK]&&!GIANT){MH.did.n=1;setTimeout(()=>{if(MH.seen||stopped)return;const z=el.querySelector(".pzoom"),bs=z?z.querySelectorAll("button"):[],mi=bs[bs.length-1];if(mi){mi.classList.add("mh-glow");MH.pulse=mi;setTimeout(()=>{if(MH.pulse===mi){mi.classList.remove("mh-glow");MH.pulse=null}},9000)}
        if(selI<0){const C=MH_CITY[EK].map(mhNm);mhShow("mh-note",`${C[0]}到${C[1]}有多遠？<small>按「－」看地圖</small>`,7000)}},4000)}
      /* ① 電腦想棋 */
      if(thinking&&!busy){MH.thinkT+=dt;if(MH.thinkT>1.2&&!MH.did.t){if(mhShow("mh-top",GIANT?`星樞：「此步……容我再算一遍。」<small>按右下角「－」，退遠看整盤星盤</small>`:`幻影棋客：「此步容我深思，你先退一步賞景？」<small>按右下角「－」，到天上看看天下大勢</small>`,6000))MH.did.t=1}}else MH.thinkT=0;
      /* ② 一盤下完、結果視窗關掉 */
      if(mood&&!MH.did.e){if(busy)MH.endWait=0;else{MH.endWait+=dt;if(MH.endWait>1.5&&mhShow("mh-say",`小帥：「咦？這圓石台底下好像畫著什麼？」<small>一直按「－」看看</small>`,6000))MH.did.e=1}}}
    /* 11/11 省電模式（評比第 2 輪 ChatGPT「效能、耗電與低負載模式證據」）：pwApply 每秒重判一次（設定改了、電池變了、量到偏慢都跟著換）；
       省電＝畫素比最多 1、太陽不投影、落葉藏起來、飄雲／煙／畫卷／幻影呼吸／人物閒置晃動／火光停住、選中的棋子不上下跳、將軍紅圈不閃；
       畫面沒在動的時候 pwGap 決定少畫幾格。效能計數（近 10 秒）放 PF＝window.__PK.perf，設定頁那一行讀它 */
    const pwApply=f=>{const m=pwMode(),d=pwDecide(m,pwSig());PF.why=d.why;PF.mode=m;PF.lowFps=PWS.lowFps;if(d.on===PW.on&&!f)return;PW.on=d.on;PF.power=d.on;PW.s0=performance.now()/1000;PW.fw.t0=0;PW.low=0;
      try{rd.setPixelRatio(Math.min(d.on?1:2,window.devicePixelRatio||1));sun.castShadow=!d.on;for(const l of falling)l.visible=!d.on}catch(e){}pwPoke(400)};
    const pwSec=(now,sec)=>{PW.sec=sec;Object.assign(PF,pfSum(PW.q,sec));PF.live=true;try{PF.pr=rd.getPixelRatio()}catch(e){}pwApply(false)};
    /* 自動判斷「畫面偏慢」：沒省電、園子淡入 3 秒後才量；連續兩段 5 秒平均都不到每秒 24 格才算（偶爾卡一下不算），記 3 天 */
    const pwFps=now=>{if(PW.on||!shown||BENCH||now-PW.shownAt<3000){PW.fw.t0=0;return}const a=fpsWin(PW.fw,now);if(a==null)return;PF.fps5=Math.round(a*10)/10;
      /* 動態解析度（評比第 7 輪 P29.1／P29.2）：5 秒平均低於 30 幀就把像素倍率降一級（每級 .25，最低 1）；連續 3 次高於 55 幀再升回一級。比「記 3 天直接進省電」溫和，畫面只會稍微變軟 */
      {const pr=rd.getPixelRatio(),pmax=Math.min(2,window.devicePixelRatio||1);if(a<30&&pr>1){rd.setPixelRatio(Math.max(1,Math.round((pr-.25)*4)/4));PF.pr=rd.getPixelRatio();PF.dres=(PF.dres||0)+1;PW.dhi=0;PW.fw.t0=0;pwPoke(400);return}
        if(a>55&&pr<pmax){PW.dhi=(PW.dhi||0)+1;if(PW.dhi>=3){rd.setPixelRatio(Math.min(pmax,Math.round((pr+.25)*4)/4));PF.pr=rd.getPixelRatio();PW.dhi=0;PW.fw.t0=0}}else PW.dhi=0}PW.low=a<24?PW.low+1:0;
      if(PW.low>=2&&!PWS.lowFps&&!GIANT){PWS.lowFps=true;try{localStorage.setItem("xq_pkLowFps",String(Date.now()))}catch(e){}pwApply(false)}};   /* 11/12 hspx（車輪戰對手變回 Q 版棋子人）：黑洞巨盤（30 個角色＋鏡像）本來就重，量到偏慢不記 3 天的記號，免得拖累其他場景 */
    pwApply(true);
    /* ---------- 開發者 11/12 評比第 7 輪「3D 技美與場景專家」（P29.1 渲染效能、P29.2 發熱與功耗）：3D 效能量測 ----------
       設定 → 棋盤 →「📊 3D 效能量測」（06-cpu pkBench）呼叫 bench(cb)：鏡頭固定繞一圈、拉近拉遠 10 秒，每一格記畫一格花多久、繪製次數、三角形數；
       回報平均幀數、最差 1%（第 99 百分位那一格換算的幀數）、平均繪製次數／三角形、畫面大小、像素倍率、是否省電。開發者在實機按一次就有可重現的數字 */
    let BENCH=null;
    const benchEnd=()=>{const B=BENCH;BENCH=null;rd.info.autoReset=true;yaw=tyaw=B.y0;zoom=tzoom=B.z0;pitch=tpitch=B.p0;const d=B.dt.slice().sort((a,b)=>a-b),avg=d.reduce((a,b)=>a+b,0)/Math.max(1,d.length),p99=d[Math.floor(d.length*.99)]||avg||16;
      const r={scene:GIANT?"黑洞巨盤":EK,frames:B.n,avgFps:Math.round(10000/(avg||16))/10,low1:Math.round(10000/p99)/10,calls:Math.round(B.calls/Math.max(1,B.n)),tris:Math.round(B.tris/Math.max(1,B.n)),w:W,h:H,pr:rd.getPixelRatio(),power:PW.on,at:Date.now()};try{B.cb(r)}catch(e){}};
    const benchStep=now=>{const B=BENCH,p=Math.min(1,(now-B.t0)/B.ms);yaw=tyaw=B.y0+p*TAU;zoom=tzoom=B.z0*(1+.25*Math.sin(p*TAU*2));pitch=tpitch=B.p0;if(p>=1)benchEnd()};
    const benchRec=now=>{const B=BENCH;if(!B)return;if(B.last)B.dt.push(now-B.last);B.last=now;B.calls+=rd.info.render.calls;B.tris+=rd.info.render.triangles;B.n++};
    const bench=(cb,ms)=>{if(BENCH||!shown)return false;rd.info.autoReset=false;BENCH={t0:performance.now(),ms:ms||10000,y0:tyaw,z0:tzoom,p0:tpitch,dt:[],calls:0,tris:0,n:0,last:0,cb:cb||(()=>{})};pwPoke(200);return true};
    /* 評比第 17、18 輪第 5 項：App 在背景時不再排下一格，回前景（visibilitychange）再接著畫 */
    let frz=0;const onVis=()=>{if(!stopped&&frz&&!document.hidden){frz=0;document.removeEventListener("visibilitychange",onVis);requestAnimationFrame(frame)}};
    function frame(now){if(stopped)return;if(!document.body.contains(el)){destroy();return}if(document.hidden){last=now;PW.fw.t0=0;PF.live=false;if(!frz){frz=1;document.addEventListener("visibilitychange",onVis)}return}requestAnimationFrame(frame);
      if(document.hidden||el.style.display==="none"){last=now;PW.fw.t0=0;PF.live=false;return}
      if(BENCH)benchStep(now);
      if(IN.ph==="hold"||IN.ph==="run"){const k=introK(now-IN.t0,IN.hold,IN.dur);if(now-IN.t0>=IN.hold+IN.dur)inEnd(true);else if(k<=0){tyaw=0;tpitch=0;tzoom=1}else{IN.ph="run";yaw=tyaw=0;pitch=tpitch=.5*k;zoom=tzoom=1+(HOME.z-1)*k}}   /* 11/11 入座運鏡：先停在坐著看，再 ease 到 topfit */
      const act=!shown||!!BENCH||inOn()||ptrs.size>0||anims.length>0||endT>0||reach>0||!!MH.cer||!!CINE||!!SHK||now<PW.dirty||Math.abs(tyaw-yaw)+Math.abs(tpitch-pitch)+Math.abs(tzoom-zoom)>1e-3,sec=Math.floor(now/1000);
      if(act)PW.lastAct=now;if(sec!==PW.sec)pwSec(now,sec);
      if(!pwDue(now,PW.lastR,pwGap(PW.on,act,now-PW.lastAct))){pfAdd(PW.q,sec,1,0,0);return}   /* 省電＋閒置：這一格不畫 */
      const t=Math.min(PW.on&&!act?.6:.05,(now-last)/1000);last=now;   /* 省電閒置時一格可能隔 0.5 秒：計時器照實走；一開始動（走子、拖曳）就跟原本一樣最多 0.05 秒，走子動畫不會一格跳完 */
      if(el.clientWidth&&Math.abs(el.clientWidth-W)>1)fit();
      else if((++roomN%60)===0){const rm=room(),want=TDC||pkFullV()?rm:Math.round(   /* 11/18 開發者錄影「畫面跳動」：黑洞第一戰滿版時 fit 把高度撐到 rm（整個螢幕），這裡原本只認塔防、拿 1.32 倍寬當應有高度，永遠對不上 → 每 60 格（省電時約 2 秒）重跑一次 fit，鏡頭就跳一下再滑回來；滿版也照 rm 比 */el.clientWidth*clamp((VH0-300)/(el.clientWidth||300),1.14,1.32));if(Math.abs(Math.min(want,Math.max(.85*W,rm))-H)>3)fit()}   // 版面多一行、少一行時重新量
      yaw+=(tyaw-yaw)*Math.min(1,t*8);pitch+=(tpitch-pitch)*Math.min(1,t*8);zoom+=(tzoom-zoom)*Math.min(1,t*10);placeCam();fxShakeTick(now);if(flatV)mate.g.visible=zoom>1.12||Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))>.35;   /* QA P2-5：平視（從小帥眼睛看）時拉遠或轉開，小帥要回到凳子上，不然只剩一張空凳子 */
      cineTick(now);const ETS=now<HSTOP?0:FXTS;{const cur=anims;anims=[];const keep=cur.filter(a=>{a.t+=(a.rt?t:t*ETS)*(a.k||1);const p=Math.min(1,a.t/a.d);a.f(p);if(p>=1){a.end&&a.end();return false}return true});anims=keep.concat(anims)}   /* 11/12：動畫結束時接著加的下一段（星塵爆開、星飛去排隊、吃子後縮回）先放新陣列再併回；以前直接 filter，end 裡 push 的會被丟掉 */
      if(selI>=0&&pieces[selI]){const g=pieces[selI];g.position.y=TOP+.32+(PW.on?0:Math.sin(now/180)*.06)}
      Object.entries(pieces).forEach(([i,g])=>{if(+i!==selI&&!anims.length&&g.position.y!==TOP)g.position.y+=(TOP-g.position.y)*Math.min(1,t*12)});
      if(checkRing)checkRing.material.opacity=PW.on?.85:.55+.4*Math.sin(now/140);
      if(WX)try{WX.tick(t,now)}catch(e){WX=null}   /* 11/10 下雨下雪、積雪 */
      if(CANO)try{CANO.tick(t,cam.position.y)}catch(e){CANO=null}   /* 11/10 對弈遮篷 */
      try{mhTick(t)}catch(e){}   /* 11/10 引導拉遠看朝代地圖 */
      try{CR.tick(t,now)}catch(e){if(!CR.err){CR.err=1;console.warn("crowd",e)}}   /* 11/10 園子熱鬧 */
      if(!PW.on)falling.forEach(l=>{const u=l.userData;u.y-=t*1.6*u.s;if(u.y<-2){u.y=28;u.x=(Math.random()-.5)*50}l.position.set(u.x+Math.sin(now/900+u.ph)*2.5,GY+u.y,u.z);l.rotation.set(now/700*u.s+u.ph,now/500,now/800)});
      if(endT>0)endT=Math.max(0,endT-t);const EP=1-endT/END,ON=endT>0;   // 勝負動畫的進度 0→1
      // 3D 人物（線上對手的小帥、我的小帥）的勝負動畫：贏＝跳起來、中段轉一圈、雙手歡呼；輸＝垂頭、搖頭、雙手下垂；和＝拱手點頭
      const endPose=(A,res,B,base)=>{const g=A.g,y0=g.userData.y0==null?(g.userData.y0=g.position.y):g.userData.y0,r0=g.userData.r0==null?(g.userData.r0=g.rotation.y):g.userData.r0;
        if(!ON||!res){g.position.y=y0;g.rotation.y=r0;return null}
        const sp=EP>.35&&EP<.6?((EP-.35)/.25)*TAU:0;
        if(res==="win"){g.position.y=y0+base*Math.abs(Math.sin(EP*END*5.5));g.rotation.y=r0+sp;R(B,0,0,.3*Math.sin(EP*40),-2.7);R(B,1,0,.3*Math.sin(EP*40),2.7);A.face="happy";return[-.3,0]}
        if(res==="lose"){g.position.y=y0;g.rotation.y=r0;R(B,0,.25,0,-.05);R(B,1,.25,0,.05);A.face="sad";return[.55,.35*Math.sin(EP*END*6)*(EP<.8?1:0)]}
        g.position.y=y0;g.rotation.y=r0;const k=Math.sin(Math.min(1,EP*2)*PI);R(B,0,-1.3,.5,-.35);R(B,1,-1.3,-.5,.35);A.face="smile";return[.35*k,0]};
      const s=PW.on&&!ON?PW.s0:now/1000,lerp=(o,k,v)=>{o[k]+=(v-o[k])*Math.min(1,t*5)},tick=A=>{A.blinkT-=t;const bl=A.blinkT<0;if(A.blinkT<-.12)A.blinkT=2+Math.random()*3;
          if(A.faceT>0&&A.faceT<90){A.faceT-=t;if(A.faceT<=0&&!mood)A.face="smile"}if(A.bubT>0){A.bubT-=t;if(A.bubT<=0)A.bub.visible=false}
          try{XQBot3D.faceApply(A.B,A.face,bl,A.bubT>0&&Math.sin(now/70)>0)}catch(e){}};
      if(oppSpr){const S2=oppSpr;if(reach){reachT+=t;if(reachT>=1.1)reach=0}
        const ps=mood&&opp.face==="happy"?"happy":mood&&opp.face==="sad"?"sad":reach?"move":opp.faceT>0&&opp.face==="open"?"surprise":opp.faceT>0&&opp.face==="happy"?"happy":thinking?"think":"idle";
        if(ps!==S2.pose){S2.pose=ps;S2.sp.material.map=S2.tex[ps];S2.sp.material.needsUpdate=true}
        /* 意見回饋 456：立繪是一張平面，轉頭從側面看會變成一條細線（破圖）——讓它永遠轉向鏡頭（只轉水平方向，前傾角度不變） */
        S2.sp.rotation.order="YXZ";{const a=Math.atan2(cam.position.x-S2.sp.position.x,cam.position.z-S2.sp.position.z),LIM=1.05;S2.sp.rotation.y=a>LIM?a-LIM:a<-LIM?a+LIM:0}   /* 意見回饋 776（開發者：格格會跟著旋轉）：立牌平常固定朝向座位、不跟著鏡頭轉；只有鏡頭轉到側面超過約 60 度時才轉一點，保持最多斜 60 度，不會變成一條細線（456） */
        let amp=ps==="happy"?.35*Math.abs(Math.sin(s*7)):.07*Math.sin(s*2.1),rz=0,sc2=1;
        if(ON&&oppRes==="win"){amp=1.4*Math.abs(Math.sin(EP*END*5.5));rz=.12*Math.sin(EP*END*7);sc2=1+.05*Math.sin(EP*END*11)}   // 贏：大跳、左右搖擺
        else if(ON&&oppRes==="lose"){amp=-.5*Math.min(1,EP*4);rz=EP<.8?.07*Math.sin(EP*END*6):0}                                   // 輸：往下垮、搖頭
        else if(ON&&oppRes==="draw"){amp=-.25*Math.sin(Math.min(1,EP*2)*PI)}                                                   // 和：點頭致意
        S2.sp.position.y=S2.y0+amp;S2.sp.rotation.z=rz;S2.sp.scale.setScalar(sc2);tick(opp)}
      else if(opp.B){const B=opp.B;B.torso.position.y=B.torso.userData.y0==null?(B.torso.userData.y0=B.torso.position.y):B.torso.userData.y0+.018*Math.sin(s*2.1);
        glanceT-=t;if(glanceT<0){glance=glance?0:1;glanceT=glance?1.6:4+Math.random()*5}
        let hx=glance?-.05:.2,hy=glance?0:.08*Math.sin(s*.4),hz=0;
        // 手：平常放大腿上；思考時右手托下巴；走棋時右手往前伸
        R(B,0,-.9,.25,-.25);R(B,1,-.9,-.25,.25);
        if(thinking&&!reach){R(B,1,-2.25,-.45,.75);hx=.18;hz=-.12+.04*Math.sin(s*1.3);if(opp.faceT<=0)opp.face="flat"}
        if(reach){reachT+=t;const p=Math.min(1,reachT/1.1),k=Math.sin(p*PI);R(B,1,-.9-1.15*k,-.25+.2*k,.25-.1*k);hx=.32+.1*k;if(p>=1)reach=0}
        if(mood&&opp.face==="happy"){R(B,0,-.2,0,-2.6+.3*Math.sin(s*9));R(B,1,-.2,0,2.6-.3*Math.sin(s*9));hx=-.1}else if(mood&&opp.face==="sad")hx=.45;
        {const e=endPose(opp,oppRes,B,1.0);if(e){hx=e[0];hy=e[1]}}
        lerp(B.head.rotation,"x",hx);lerp(B.head.rotation,"y",hy);lerp(B.head.rotation,"z",hz);tick(opp)}
      watchers.forEach(W=>{const B=W.B,ph=W.ph;if(B.torso.userData.y0==null)B.torso.userData.y0=B.torso.position.y;B.torso.position.y=B.torso.userData.y0+.015*Math.sin(s*1.7+ph);
        B.head.rotation.z=.03*Math.sin(s*.6+ph);   /* 開發者 11/15「紅圈處會一直旋轉」：原本整個身體左右晃，從上面看腰帶那根深色直條像蹺蹺板一直轉；改成只有頭微微歪，身體不晃 */
        R(B,0,.35,0,-.15);R(B,1,.35,0,.15);if(W.chin)R(B,1,-2.2,-.45,.7);
        lerp(B.head.rotation,"x",.42+.06*Math.sin(s*.5+ph));lerp(B.head.rotation,"y",.15*Math.sin(s*.3+ph));
        if(W.react>0){W.react-=t;R(B,0,-.5,0,-1.3);R(B,1,-.5,0,1.3);B.bot.rotation.x=-.14*Math.min(1,W.react*2)}else if(B.bot.rotation.x)B.bot.rotation.x=0;   /* 11/10 絕殺驚呼：被將軍時舉手往前傾 */
        W.blinkT-=t;const bl=W.blinkT<0;if(W.blinkT<-.12)W.blinkT=2+Math.random()*3;try{XQBot3D.faceApply(B,W.chin?"flat":"smile",bl,false)}catch(e){}});
      if(mate.B){const B=mate.B;B.torso.position.y=B.torso.userData.y0==null?(B.torso.userData.y0=B.torso.position.y):B.torso.userData.y0+.02*Math.sin(s*2.4+1);
        // 小帥坐在桌角：看棋盤、偶爾轉頭看你；你吃子或贏棋時舉手歡呼
        // 小帥面向我：平常抬頭看我，偶爾回頭看一下棋盤
        const look=(s%8)<1.8;let hx=look?.05:-.28+.04*Math.sin(s*.9),hy=look?.95:.12*Math.sin(s*.7);R(B,0,-.7,.2,-.35);R(B,1,-.7,-.2,.35);
        if(mate.face==="happy"&&(mate.faceT>0||mood)){R(B,0,-.2,0,-2.6+.3*Math.sin(s*10));R(B,1,-.2,0,2.6-.3*Math.sin(s*10));hx=-.35;hy=0}
        else if(mate.face==="open"&&mate.faceT>0){R(B,0,-.4,0,-1.2);R(B,1,-.4,0,1.2);hx=-.2;hy=0}
        {const e=endPose(mate,mateRes,B,.5);if(e){hx=e[0];hy=e[1]}}
        B.legs[0].rotation.x=-1.5+.08*Math.sin(s*2.2);B.legs[1].rotation.x=-1.5-.08*Math.sin(s*2.2);   /* 意見回饋 551：坐著，大腿平放、小腿輕輕晃 */
        lerp(B.head.rotation,"x",hx);lerp(B.head.rotation,"y",hy);tick(mate)}
      if(GIANT){gntTick(t,s);const tf=TELE?smooth(.06,.45,zoom):1;   /* 望遠鏡越放大：近景、中景越淡（像對焦到遠方）、遠方更暗的星星淡入 */
        for(const L of LAYER2){L.rotation.y+=Math.min(t,.1)*L.userData.spd;if(L.userData.op!=null){const o=L.userData.op*tf;if(L.material.opacity!==o)L.material.opacity=o}}
        if(DEEPF){const o=TELE?.85*smooth(.9,.2,zoom):0;DEEPF.visible=o>.01;DEEPF.material.opacity=o}if(DEEPS.length)try{storyTick(s)}catch(e){}}orbTick(t,s);furn.tick(s);if(salon)try{salon.tick(s)}catch(e){salon.tick=()=>{}}   /* 12/20 #841 驗收：寫實棋席的燈火微閃（XQRealSalon 的 tick），原本沒呼叫 */
        if(BENCH)rd.info.reset();const WG=warmGate();if(GIANT&&FXH.size)fxH("main");if(GIANT&&MG){bplane.visible=false;BU.visible=false}rd.render(sc,cam);if(GIANT)try{gntMirror()}catch(e){bplane.visible=true;BU.visible=true}if(WG)for(const o of WG)o.visible=true;   /* 第 36 輪：淡入前還沒暖過 shader 的先藏這一格（見 warmGate） */if(BENCH)benchRec(now);   /* 黑洞：棋盤底下的鏡像角色，畫在同一張畫面上 */PW.lastR=now;pfAdd(PW.q,sec,1,1,act?0:1);pwFps(now)}
    // 第一次 draw 之後，等所有圖片（背景、道具、棋盤、棋子、Pikafish）都載好才淡入；最多等 6 秒
    let drawn=false,shown=false;const t0=performance.now();PF.readyMs=null;PF.revealMs=null;PF.inflight=null;rd.domElement.style.opacity=0;rd.domElement.style.transition="opacity .35s";
    const shownCb=[];const reveal=()=>{if(shown)return;shown=true;PW.shownAt=performance.now();PF.revealMs=Math.round(PW.shownAt-t0);PF.inflight=[...inflight].map(i=>String(i.src||"").split("/").pop()).slice(0,6);if(IN.ph==="wait"){INTRO_SEEN.add(IN.key);IN.ph="hold";IN.t0=performance.now()}try{rd.compile(sc,cam)}catch(e){}rd.domElement.style.opacity=1;veil.style.opacity=0;setTimeout(()=>veil.remove(),400);try{document.documentElement.classList.remove("pk-veil")}catch(e){}if(veil._qmin){hint.style.opacity=1;setTimeout(()=>hint.style.opacity=0,4500)}shownCb.splice(0).forEach(f=>{try{f()}catch(e){}})};
    const waitShow=()=>{if(stopped||shown)return;const mn=veil._qskip?1200:Math.max(1200,veil._qmin||0),dt=performance.now()-t0;if(drawn&&!inflight.size&&PF.readyMs==null)PF.readyMs=Math.round(dt);PF.pend=inflight.size?[...inflight].map(i=>String(i.src||"").split("/").pop().slice(0,40)).slice(0,6):null;PF.drawn=drawn;   /* 11/12 hspx「進黑洞要等 6～7 秒」：記下圖片載完、畫面出現各花幾毫秒（__PK.perf） */if((drawn&&!inflight.size&&gntGlbReady()&&!cvLeft&&!decPend&&dt>mn)||dt>Math.max(6000,veil._qskip?0:mn+2000)){warmShaders(()=>requestAnimationFrame(()=>requestAnimationFrame(reveal)));return}setTimeout(waitShow,80)};
    /* 11/18 第 33 輪 N33-1：淡入前 rd.compile 一次編完全部 shader，剖析看到 1.6 秒卡在同一個長任務（getProgramInfoLog）。
       改成分段暖機：場景拆成幾十個小單位（子孫超過 40 個就再往下拆），每次只留一小批看得見、其他暫時藏起來（燈光一直都在，編出來的 shader 跟正式畫的一樣），
       編完一批讓出主執行緒（setTimeout）再編下一批；每段最多約 40ms（一支 shader 本身編很久時就是那一支的時間）。reveal 裡的 rd.compile 留著，補沒編到的（已編過的直接跳過）。
       暖機最多 3 秒，超過就直接淡入。純函式 warmUnits 測試用 vm 跑（tools/test-r35-1118.js） */
    const warmUnits=(root,lim)=>{const U=[];const go=o=>{for(const c of o.children){if(c.isLight||!c.visible)continue;let n=0,lt=false;c.traverse(x=>{n++;if(x.isLight)lt=true});if(lt){if(c.children.length)go(c);continue}if(n>lim&&c.children.length>1)go(c);else U.push(c)}};go(root);return U};   /* 含燈光的那支不藏（往下拆），燈光數一直不變 */
    /* 11/18 第 34 輪：每段只編一個單位（原本一段可能好幾個、一段就超過 200ms）；巨盤（序局）開第一格畫面前也先暖一次（第一格 frame 一次編完棋盤、背景那些 shader 佔 0.5 秒），見下面 warmRun 的呼叫 */
    /* 11/18 第 35 輪 N33-1：上面那樣藏單位沒用——three r149 的 rd.compile(scene) 找材質用 scene.traverse（不看 visible），第一段就把整個場景 32 支 shader 一次編完（1978ms）。
       改成暫時場景 WS：霧、環境貼圖照正式場景；燈光用同種類、同 castShadow 的替身（program 快取鍵裡的燈光數、陰影數一樣，編出來的就是正式畫面要用的那支）；
       一次只放一個有材質的物件（它的子物件先拿開，輪到再各自編），編出新的 program（rd.info.programs 變多）就讓出主執行緒——每段大約一支 shader；
       投影的深度 shader 只有真的 render 才會編（compile 不管）：有投影的物件照「有沒有骨架、正反面、透明裁切、變形」各挑一個，用 WS 真的 render 一次（畫布還藏在底幕後面）。
       warmUnits 留著沒人叫（舊測試看它的拆法） */
    /* 11/18 第 36 輪 N33-1（iMac：入局到底幕拿掉 8.2 秒、getProgramInfoLog 一段 767ms）：內建瀏覽器記下每一支 program 在哪裡、為誰編——暖機後正式畫面還新編 24 支，原因：
       ① 巨盤第一格前的暖機（4 秒預算）還沒跑完，淡入前的 warmShaders 又開一次；兩次共用 WS／WSL，後開的換掉燈光替身、先開的跑完把 WSL 清空 → 後半段 30 支都用「沒有燈」編（白編）；
       ② 魔王 bossfx3d 在暖機途中（約 0.66 秒）往場景加兩盞點光源，program 快取鍵的點光源數 0→2，之前用 0 盞編的 25 支都不能用；
       ③ 棋子人、魔王、牌子的模型在第一次暖機後才接上，淡入前（畫布還藏著）的某一格一次把它們 10～13 支 shader 編完＝一個長任務；
       ④ three r149 的 render 先畫陰影、後 setupLights：投影深度 shader 的鍵用「上一次」設定的燈光數，正式場景第一格是 0 盞燈 → 深度 shader 用錯的燈光數多編一套；
          而且共用的深度材質只在「有骨架／沒骨架」換過來時才重算要哪一支，暖機一個物件單獨畫不一定會編到。
       改法：同時只跑一次暖機（再叫只排隊、跑完再掃一次新東西）；每段先比對燈光（lightSig），變了就換替身、從頭再掃；WM 記「材質＋版本＋燈光」暖過了、DK 記深度 shader 的種類＋燈光，暖過的直接跳過；
       深度：WS 先 compile 一次（把 WS 的燈光狀態設好）再 render，畫陰影時把共用深度材質標成 needsUpdate，逼它照這個物件重算要哪一支；
       正式場景：燈光一變（含第一格）先用「只有燈」的場景 compile 一次設好燈光狀態（primeL）；淡入前每一格先把還沒暖過的物件藏起來、排進暖機（warmGate），暖好下一格才畫。
       暖機超過預算（WOFF）就不再藏，照舊在畫面裡編。純函式／流程測試：tools/test-n33-warm-1118.js（假 renderer 照 r149 的規則） */
    const WS=new T.Scene(),WM=new WeakMap(),DK=new Set(),warmProg=()=>{try{return(rd.info.programs||[]).length}catch(e){return 0}};let WR=null,WOFF=false,LSIG=null;
    const lightSig=()=>{let s="";sc.traverseVisible(o=>{if(o.isLight)s+=o.type+(o.castShadow?"*":"")+o.layers.mask+","});return s};
    const mkLights=()=>{const A=[];sc.traverseVisible(o=>{if(!o.isLight)return;try{const p=new o.constructor();p.castShadow=!!o.castShadow;p.layers.mask=o.layers.mask;if(o.shadow&&p.shadow){p.shadow.mapSize.copy(o.shadow.mapSize);p.shadow.bias=o.shadow.bias}A.push(p)}catch(e){}});return A};
    const freeLights=A=>{for(const l of A)try{if(l.shadow&&l.shadow.dispose)l.shadow.dispose()}catch(e){}};
    const wMats=o=>{const M=o.material;return M?(Array.isArray(M)?M:[M]):[]};
    const mOk=(o,sig)=>{for(const m of wMats(o)){if(!m)continue;const w=WM.get(m);if(!w||w.s!==sig||(w.v!==m.version&&w.n<4))return false}return true};   /* 同一組燈下版本一直換的材質（例如換圖的精靈）暖過 4 次就不再攔 */
    const dKey=(o,sig)=>{const m=wMats(o)[0];return m?[o.isSkinnedMesh?1:0,m.side,m.shadowSide,m.map?1:0,m.alphaMap?1:0,m.alphaTest>0?1:0,m.displacementMap?1:0,o.morphTargetInfluences?1:0,sig].join("|"):null};
    const dOk=(o,sig)=>{if(!o.isMesh||!o.castShadow)return true;const k=dKey(o,sig);return k===null||DK.has(k)};
    const warmList=sig=>{const O=[],D=new Map();sc.traverse(o=>{if(o.isLight||!o.material)return;if(!mOk(o,sig))O.push(o);if(o.isMesh&&o.castShadow&&o.visible){const k=dKey(o,sig);if(k!==null&&!DK.has(k)&&!D.has(k))D.set(k,o)}});return{O,D:[...D.values()]}};
    const warmOne=(o,R,dep)=>{const ch=o.children,fc=o.frustumCulled;o.children=[];if(dep)o.frustumCulled=false;WS.children=R.L.concat([o]);const rb=rd.renderBufferDirect;
      if(dep)rd.renderBufferDirect=function(c,s,g,m){if(m&&(m.isMeshDepthMaterial||m.isMeshDistanceMaterial))m.needsUpdate=true;return rb.apply(this,arguments)};   /* 共用深度材質換版本＝這個物件一定重算要哪一支 */
      try{rd.compile(WS,cam);if(dep)rd.render(WS,cam)}catch(e){}finally{rd.renderBufferDirect=rb}WS.children=[];o.children=ch;o.frustumCulled=fc;   /* compile 先設好 WS 的燈光狀態，render 的陰影才用對的燈光數 */
      for(const m of wMats(o))if(m){const w=WM.get(m);WM.set(m,{v:m.version,s:R.sig,n:w&&w.s===R.sig?w.n+1:1})}if(dep){const k=dKey(o,R.sig);if(k!==null)DK.add(k)}};
    const warmRun=(done,budget)=>{if(WR){WR.W.push(done);WR.again=1;WR.end=Math.max(WR.end,performance.now()+budget);return}   /* 已經在暖：排隊、預算從現在再算一次，跑完再掃一次 */
      const R=WR={W:[done],again:0,end:performance.now()+budget,sig:null,L:[],O:[],D:[],i:0,j:0};
      const relist=()=>{const s=lightSig();if(s!==R.sig){freeLights(R.L);R.L=mkLights();R.sig=s}WS.fog=sc.fog||null;WS.environment=sc.environment||null;const X=warmList(R.sig);R.O=X.O;R.D=X.D;R.i=R.j=0;R.again=0};
      const left=()=>R.i<R.O.length||R.j<R.D.length||R.again;
      const fin=()=>{freeLights(R.L);R.L=[];WR=null;if(left()&&!stopped)WOFF=true;for(const f of R.W)try{f()}catch(e){}};
      const step=()=>{if(stopped){fin();return}const t=performance.now(),p0=warmProg();try{if(lightSig()!==R.sig)relist()}catch(e){}   /* 燈變了（魔王的點光源）：換替身、從頭掃 */
        while(performance.now()-t<40){if(R.i<R.O.length){const o=R.O[R.i++];if(!mOk(o,R.sig))warmOne(o,R,false)}else if(R.j<R.D.length){const o=R.D[R.j++];if(!dOk(o,R.sig))warmOne(o,R,true)}else if(R.again){try{relist()}catch(e){R.again=0}}else break;if(warmProg()!==p0)break}   /* 編出新的 program 就先讓出 */
        if(left()&&performance.now()<R.end)setTimeout(step,0);else fin()};
      try{relist()}catch(e){}setTimeout(step,0)};
    const primeL=()=>{const L=[];sc.traverseVisible(o=>{if(o.isLight)L.push(o)});const ch=sc.children;sc.children=L;try{rd.compile(sc,cam)}catch(e){}sc.children=ch};
    const warmGate=()=>{if(!GIANT)return null;let sig;try{sig=lightSig();if(sig!==LSIG){LSIG=sig;primeL()}}catch(e){return null}if(shown||WOFF)return null;   /* 巨盤每一格：燈變了先設好燈光狀態；淡入前藏起還沒暖過的 */
      const H=[];sc.traverseVisible(o=>{if(o.isLight||!o.material)return;if(!mOk(o,sig)||!dOk(o,sig)){o.visible=false;H.push(o)}});if(H.length){if(WR)WR.again=1;else warmRun(()=>{},4000)}return H};
    let warmed=false;const warmShaders=done=>{if(warmed||stopped){done();return}warmed=true;warmRun(done,4000)};
    /* 視角：俯視 top、平視 flat、數字＝俯角；11/11 新增 topfit＝俯視＋拉近到格距約 30px（只在手機直式；其他裝置等於 top）。
       top／flat 跟以前一樣（距離 1 倍、點兩下回到坐著看的角度），玩家存過的視角照舊；topfit 點兩下回到 topfit */
    /* 開發者 11/12 hspx「增加切換不同視角的功能，加在平視那邊用選單選，可以切換很美很漂亮的角度」：黑洞巨盤的預設視角（App 06-cpu parkUi 的「🎥 視角」選單）。
       p＝pitch：仰角＝預設仰角（約 0.8）＋(p−0.5)×1.2，所以 p .04 ≈ 仰角 0.25、p −.17 ≈ 跟棋盤同高、p −.5 ≈ 從棋盤底下往上看；z＝zoom；foc＝鎖定紅帥近景 */
    const GVIEWS=[["bh_home","🌌 全盤",{y:0,p:.5,z:1}],["bh_low","🏔 低角度",{y:.45,p:.04,z:1}],["bh_edge","🪞 側看上下鏡像",{y:.9,p:-.17,z:1.1}],["bh_under","🔄 棋盤背面",{y:PI,p:.5+PI/1.2,z:1}],
      ["bh_up","🔭 從底下仰望",{y:.3,p:-.5,z:1}],["bh_sky","✨ 星空俯瞰",{y:0,p:.5,z:2.4}],["bh_hole","🕳 望向黑洞",{y:0,p:.18,z:1.8}],["bh_near","🧍 主帥近景",{y:.35,p:.5,z:.3,foc:"K"}]];
    const gntView=k=>{const v=k&&typeof k==="object"?k:(GVIEWS.find(x=>x[0]===k)||[])[2];if(!v||!isFinite(v.y)||!isFinite(v.p)||!isFinite(v.z))return false;   /* 也收自訂角度 {y,p,z,foc}（黑洞序局開場對焦黑士，不進視角選單） */if(TELE)teleSet(false);GFOC=null;
      if(v.foc){const g=Object.values(pieces).find(o=>o&&o.userData&&o.userData.p===v.foc);if(g)GFOC=g}
      const P2=TAU/1.2;pitch-=Math.round((pitch-v.p)/P2)*P2;yaw-=Math.round((yaw-v.y)/TAU)*TAU;tyaw=v.y;tpitch=v.p;tzoom=v.z;userZ=true;pwPoke(1500);return true};   /* 走最近的路轉過去，不會繞好幾圈 */
    const setViewF=m=>{inEnd(false);if(GIANT){if(m==="flat")m="bh_low";else if(m==="top"||m==="topfit")m="bh_home";if(gntView(m))return}   /* 黑洞：舊的平視／俯視對到新的低角度／全盤（舊平視在繞球鏡頭會跑到棋盤底下） */
      if(m==="topfit"&&HFIT()){goTopFit(false);return}const k=m==="topfit"?"top":m;
      tyaw=k==="flat"?.56:0;tpitch=typeof k==="number"?k:k==="top"?.5:k==="flat"?-.22:0;tzoom=1;flatV=false;mate.g.visible=true;HOME={p:0,z:1,fit:false};userZ=false};
    fit();placeCam();
    if(GIANT){HOME={p:.5,z:1,fit:false};tpitch=pitch=.5}   /* 開發者 11/13：黑洞局在電腦、手機橫向（非直式）預設仰角原本是 0、鏡頭貼平棋盤；改成跟直式一樣 .5 */
    try{if(opt.view)setViewF(opt.view);else if(!(GIANT&&document.body.classList.contains("bh-field"))&&HFIT()&&!inStart(typeof opt.intro==="string"?opt.intro:null,false)){if(typeof opt.intro==="string")INTRO_SEEN.add(opt.intro);goTopFit(true)}}catch(e){}   /* opt.view＝玩家存過的視角（06-cpu 傳 store parkView）；沒存過的手機直式＝topfit */
    {const Q=CVQ;CVQ=null;if(Q&&Q.length){cvLeft=Q.length;const run=()=>{const t=performance.now();while(Q.length&&performance.now()-t<30){try{Q.shift()()}catch(e){}}cvLeft=Q.length;if(Q.length&&!stopped)setTimeout(run,0)};setTimeout(run,0)}}   /* 11/18 第 35 輪：巨盤 create 時排隊的程式貼圖，分段畫完（每段 30ms） */
    if(GIANT)warmRun(()=>{if(!stopped)requestAnimationFrame(frame)},4000);else requestAnimationFrame(frame);setTimeout(waitShow,80);   /* 第 35 輪：一段一支 shader，給到 4 秒 */   /* 11/18 第 34 輪：巨盤第一格畫面前先分段暖 shader（最多 1.5 秒） */
    /* W149（P0，11/30）：星門圍城選子後，下方資訊多一行（.sg2-inf），#bbox 底邊跟著上移、3D 框變矮；原本只靠 frame 每 60 格檢查一次（省電閒置時約 2 秒），
       這段期間畫面還是舊的 3D、標籤和觸控卻照新框算，標籤與落點圓點比 3D 棋子低一格，點下去走錯格。框（el 的父層）一變，就把 roomN 撥到下一格就輪到檢查、喚醒繪製 */
    const roBox=typeof ResizeObserver==="function"&&el.parentElement?new ResizeObserver(()=>{if(stopped)return;roomN=59;pwPoke(400)}):null;try{if(roBox)roBox.observe(el.parentElement)}catch(e){}
    const onRs=()=>{if(el.style.display!=="none")fit()};window.addEventListener("resize",onRs);
    function destroy(){if(stopped)return;stopped=true;try{if(!shown)document.documentElement.classList.remove("pk-veil")}catch(e){}updateBoard=null;if(salon){salon.dispose();salon=null}try{if(CANO&&CANO.dispose)CANO.dispose()}catch(e){}CANO=null;document.removeEventListener("visibilitychange",onVis);PF.live=false;try{if(WX)WX.dispose()}catch(e){}WX=null;window.removeEventListener("resize",onRs);try{if(roBox)roBox.disconnect()}catch(e){}
      try{sc.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms){if(m&&m.map)freeTex(m.map);m&&m.dispose&&m.dispose()}if(o.geometry)o.geometry.dispose()});for(const k in faceCache){freeTex(faceCache[k]);delete faceCache[k]}}catch(e){}
      try{rd.dispose();rd.forceContextLoss()}catch(e){}el.remove();opt.onDestroy&&opt.onDestroy()}
    // 意見回饋 244：切回平面棋盤時只藏起來、暫停繪製（不拆掉 3D 場景），再切回公園就直接顯示，不用重新載入
    /* 意見回饋 370：棋盤格 → 螢幕座標（App 的吃子水墨圈畫在公園棋盤的那一格上） */
    const screenOf=i=>{try{const[x,z]=pos(i),v=myv(new T.Vector3(x,TOP,z)).project(cam),r=el.getBoundingClientRect();if(!r.width)return null;return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}}catch(e){return null}};   /* 翻到背面：畫面左右鏡像 */
    /* 11/15 意見回饋 1136 方案 1：黑洞塔防頭頂漢字牌要貼在角色頭上（07bht-td.js bhtdFrame）：巨盤角色的世界位置往上一個身高（GNT_H×FIGK×角色縮放），背面照樣鏡像；角色藏起來（拖曳中）＝null */
    const HDV=new T.Vector3();const headOf=i=>{try{const g=pieces[i];if(!GIANT||!g)return screenOf(i);if(!g.visible)return null;g.getWorldPosition(HDV);HDV.y+=GNT_H*FIGK*(g.scale.y||1)*1.12;
      const v=myv(HDV).project(cam),r=el.getBoundingClientRect();if(!r.width||v.z>1)return null;return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}}catch(e){return null}};
    /* 巨盤模式：場景建好當下的東西（桌椅、地面、長卷以外的道具、小帥、對手、天空球）全部藏起來，每一格都再藏一次（有些會被動畫打開）；只留燈、棋盤、黑洞環景、提示記號 */
    const gntKeep=o=>o.isLight||o===bplane||o.material===wood||o===PANM||o===markG||!!(o.userData&&o.userData.giant);
    if(GIANT){for(const A of[mate,opp])if(A)A.say=()=>{}}
    function gntTick(t,s){for(const o of sc.children)if(o.visible&&!gntKeep(o))o.visible=false;
      for(const g of gntFigs){const B=g.userData.B;if(g.parent&&B&&B.mixer)B.mixer.update(t)}
      for(const g of gntStones){if(!g.parent)continue;const st=g.userData.st;st.position.y=.54+(PW.on?0:.06*Math.sin(s*1.6+g.userData.ph));st.lookAt(cam.position)}}
    return{el,draw,destroy,say,screenOf,headOf,setTdCam:(m,fx)=>tdSet(m,fx),tdCam:()=>TDC,hitStop:ms=>{if(RDM||!(ms>0))return;HSTOP=performance.now()+ms;pwPoke(ms+200)},   /* 11/14 塔防：固定鏡頭、停格（弱吃強 90ms、打倒魔王 150ms） */
      tdPush:(sq,ms)=>{if(!TDC||RDM||TDFX<2)return;const[x,z]=pos(sq);TDPU={t0:performance.now(),d:ms||900,x,z};pwPoke((ms||900)+100)},act:(sq,a,ms)=>{try{gntAct(pieces[sq],a,ms)}catch(e){}},itemCast:o=>{try{return itemCast(o)}catch(e){try{o&&o.done&&o.done()}catch(_){}return{skip(){}}}},mateFx:o=>{try{return mateFx(o)}catch(e){try{o&&o.done&&o.done()}catch(_){}return false}},whenShown(f){if(shown)f();else shownCb.push(f)},oppSay:(t,d)=>{pwPoke(((+d)||2.6)*1000);return opp.say(t,d)},resetView(){reset()},bench:(cb,ms)=>bench(cb,ms),setView:setViewF,views:()=>GIANT?GVIEWS.map(([k,l])=>[k,l]):null,intro(k){try{if(!k)return false;k=String(k);const ok=inStart(k,shown);if(!ok)INTRO_SEEN.add(k);return ok}catch(e){return false}},   /* 11/11 入座運鏡：同一座園子換下一盤時 06-cpu 叫這個（這盤播過、沒存視角以外的情況都不播） */homeView:()=>HOME.fit?"topfit":"",   /* 意見回饋 481（開發者：平視看不到小帥）：平視改成從小帥右肩後面斜著看——小帥在畫面左下、不擋棋盤 */   /* 平視＝從小帥的眼睛看出去（小帥先藏起來，不會擋住棋盤） */   /* 意見回饋 430：平視原本 -.85，鏡頭跑到小帥背後被擋住，改成 -.22 */fxApi:()=>GIANT?{T,scene:sc,camera:cam,el,canvas:rd.domElement,gs:()=>GS,flip:()=>flip,top:TOP,pieceH:GNT_H,
      cell:(c,r)=>new T.Vector3((flip?4-c:c-4)*GS,TOP,(flip?4.5-r:r-4.5)*GS),
      piece:(c,r)=>{if(!(c>=0&&c<=8&&r>=0&&r<=9)||c%1||r%1)return null;const g=pieces[r*9+c];return g&&g.userData&&g.userData.giant?g:null},
      find:p=>{for(const i in pieces){const g=pieces[i];if(g&&g.userData&&g.userData.p===p)return g}return null},
      board:bplane,mirror:MG,hook(f){FXH.add(f);return()=>FXH.delete(f)},view:()=>({yaw,pitch,zoom,tele:!!TELE,under:UNDER}),poke:ms=>pwPoke(+ms||1500),shown:()=>shown&&el.style.display!=="none"}:null,   /* 11/14 正式交出黑洞巨盤的場景、鏡頭、格子座標（c 路 0～8、r 列 0＝黑方底線，翻盤也對）、棋子、星盤網格、倒影群組、繪製掛勾，給太虛星尊魔法 bossfx3d.js 用（m/07bhf-bossfx.js）；不是巨盤＝null */
      hide(){el.style.display="none"},show(){if(el.style.display==="none"){el.style.display="";fit()}},
      /* 11/15 車輪戰 3D（m/07bhw-wheel.js）新增的兩個介面，別的模式不叫：setTdPad＝塔防固定鏡頭框棋盤時四邊的留白（上右下左 px；上面多留一塊給另外兩張簡化棋盤）；busy＝還有走子、吃子動畫在播（換盤前先等它播完） */
      setTdPad(p){const q=Array.isArray(p)&&p.length===4&&p.every(n=>n>=0&&n<1e4)?p.map(n=>Math.round(n)):[16,2,4,2];if(q.join(",")!==TDPAD.join(",")){TDPAD=q;pwPoke(400)}},busy:()=>anims.length>0||CAPBUSY>0||!!CINE}}
  /* 11/11 省電模式：power()＝現在的設定和自動判斷結果（開著的園子每秒自己重判，不用通知）；perf()＝最近一座園子近 10 秒的效能計數（同 window.__PK.perf） */
  window.XQPark3D={create,power(){pwBat();const m=pwMode();return Object.assign({mode:m},pwDecide(m,pwSig()))},perf:()=>PF};
})();
