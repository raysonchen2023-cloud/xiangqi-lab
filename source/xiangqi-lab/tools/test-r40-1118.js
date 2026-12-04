// 11/18 第 35 輪（候選版 1010）N33-1：第一次進序局還有 3～5 個超過 200ms 的長任務 → 拆開：
//   ① shader 暖機：暫時場景 WS（燈光替身、霧、環境）一次只放一個有材質的物件、編出新 program 就讓出；投影深度 shader 挑代表真的 render 一次
//   ② 巨盤 create 的程式貼圖（cv）延後分段畫；第一次擺棋子人（parkDraw 的 draw）放到下一段；接模型（bot3d attachGLB）整段排進 glyLater
//   ③ 全景圖先 im.decode() 再取平均色；④ 走路小人縮小只改 CSS（不 rd.setSize）；⑤ N35-1「星盤展開中…」1.6 秒開始淡入
// 這些改動同時在兩份檔案：1010 組版快照（scratchpad\relD\src-20261118-1010\park3d.js、bot3d.js；scratchpad\snapB\xiangqi-db\m\06-cpu.js、07bh-blackhole.js）
//   和工作區（xiangqi-lab\src、xiangqi-db\m）。每個子測試對兩份都跑（快照不在＝只跑工作區，標明略過原因）。
// 不開瀏覽器：three.min.js 在 node 跑真的 Scene／Mesh／燈光，renderer 用假的（照 r149 compile 的規則：traverseVisible 收燈、traverse 收材質）。實際長任務要測試員量。
// 用法：node --test xiangqi-lab/tools/test-r40-1118.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SNAP = path.join(process.env.LOCALAPPDATA || "", "Temp", "claude", "C--Users-rayson-myClaude", "a1520069-d9a3-4c4a-a1ad-2cbf5ca0228d", "scratchpad");
const T_SRC = [["工作區", p => path.join(ROOT, "xiangqi-lab/src", p), p => path.join(ROOT, "xiangqi-db/m", p)], ["1010 快照", p => path.join(SNAP, "relD/src-20261118-1010", p), p => path.join(SNAP, "snapB/xiangqi-db/m", p)]]
  .filter(([n, s]) => fs.existsSync(s("park3d.js")));
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a.slice(0, 40)); return s.slice(i, j) };
const HAVE = T_SRC.length > 0, NO = "沒有 xiangqi-lab/src（公開副本不含）";
/* three.min.js：開發者電腦在 xiangqi-lab/src；公開副本的 run-tests 把 xiangqi-lab/site 連到倉庫根目錄（那裡有 three.min.js）；都沒有就略過 */
const THREE_P = ["xiangqi-lab/src/three.min.js", "xiangqi-lab/site/three.min.js", "../three.min.js"].map(p => path.join(ROOT, p)).find(p => fs.existsSync(p)) || null;
const three = () => require(THREE_P);
const NO3 = "找不到 three.min.js（xiangqi-lab/src、xiangqi-lab/site 都沒有）";

/* 假 renderer：照 three r149 WebGLRenderer.compile 的規則——traverseVisible 收燈光（數燈、數投影）、traverse 收有材質的物件（不看 visible）；
   program 的鍵＝材質種類＋燈光數＋投影數＋霧＋骨架。render 另外替投影物件編深度 shader（有投影燈時） */
function fakeRd() { const progs = new Map(), log = []; let cur = null;
  const key = (scene, o, m) => { let nl = 0, ns = 0; scene.traverseVisible(x => { if (x.isLight) { nl++; if (x.castShadow) ns++ } }); return [m.type, nl, ns, scene.fog ? 1 : 0, o.isSkinnedMesh ? 1 : 0].join("|") };
  const add = k => { if (!progs.has(k)) { progs.set(k, 1); R.info.programs.push(k); if (cur) cur.push(k) } };
  const R = { info: { programs: [] }, autoClear: true,
    compile(scene) { scene.traverse(o => { const M = o.material; if (!M) return; for (const m of [].concat(M)) add(key(scene, o, m)) }) },
    render(scene) { this.compile(scene); let ns = 0; scene.traverseVisible(x => { if (x.isLight && x.castShadow) ns++ }); if (ns) scene.traverse(o => { if (o.isMesh && o.castShadow) { const m = [].concat(o.material)[0]; add(["depth", o.isSkinnedMesh ? 1 : 0, m.side].join("|")) } }) },
    step(f) { cur = []; f(); const r = cur; cur = null; return r } };
  return { R, progs, log } }
/* 序局那樣的場景：燈（一盞投影）、霧、棋盤、背景、10 個棋子人（有骨架的、外殼子物件）、看不見的東西 */
function scene(T) { const sc = new T.Scene(); sc.fog = new T.Fog(0, 1, 2); const sun = new T.DirectionalLight(); sun.castShadow = true; sc.add(sun, new T.AmbientLight(), new T.HemisphereLight());
  sc.add(new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial()), new T.Mesh(new T.SphereGeometry(), new T.MeshBasicMaterial({ side: T.BackSide })));
  for (let i = 0; i < 10; i++) { const g = new T.Group(), m = new T.SkinnedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial()); m.castShadow = true; m.add(new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial())); g.add(m, new T.Mesh(new T.CircleGeometry(), new T.MeshBasicMaterial({ transparent: true }))); sc.add(g) }
  const hid = new T.Mesh(new T.BoxGeometry(), new T.MeshPhongMaterial()); hid.visible = false; sc.add(hid); return sc }

test("① shader 暖機（兩份都驗）：每段最多編出一個物件的 program、段與段之間讓出；暖完以後整個場景 compile、render 都不會再多編任何一支（燈光數、投影數、霧都跟正式畫面一樣）", { skip: !HAVE ? NO : !THREE_P ? NO3 : false }, () => {
  for (const [name, S] of T_SRC) {
    const P = rd(S("park3d.js")), code = between(P, P.includes("    const WS=new T.Scene(),WSL=[]") ? "    const WS=new T.Scene(),WSL=[]" : "    const WS=new T.Scene(),WM=", "\n    let warmed=false;");   /* 11/18 第 36 輪工作區改寫暖機（新規則見 test-n33-warm-1118.js），這裡照樣驗基本規則 */
    const T = three(), sc = scene(T), { R, progs } = fakeRd(), cam = new T.PerspectiveCamera(), nTop = sc.children.length; let now = 0; const Q = [];
    const ctx = { T, sc, cam, rd: R, stopped: false, performance: { now: () => now }, setTimeout: f => Q.push(f) };
    vm.createContext(ctx); vm.runInContext(code + ";this.run=warmRun", ctx);
    let done = 0; ctx.run(() => done++, 4000); const steps = [];
    while (Q.length && steps.length < 500) { const f = Q.shift(); steps.push(R.step(f)) }
    assert.equal(done, 1, name + "：暖完");
    assert.ok(steps.filter(s => s.length).length >= 5, name + "：program 分散在好幾段：" + steps.map(s => s.length).join(","));
    assert.ok(steps.every(s => s.length <= 1), name + "：每段最多一支（這個場景每個物件一種材質）：" + steps.map(s => s.length).join(","));
    const n = progs.size; R.compile(sc); R.render(sc); assert.equal(progs.size, n, name + "：正式畫面不再多編（暖機編的就是正式要用的那幾支）");
    assert.ok([...progs.keys()].some(k => /^depth\|1\|/.test(k)), name + "：有骨架的投影深度 shader 也先編好");
    for (const o of [sc, ...sc.children]) assert.ok(o.children !== undefined); sc.traverse(o => { assert.ok(Array.isArray(o.children)) });
    assert.equal(sc.children.length, nTop, name + "：暖機沒有搬動正式場景的物件"); let hull = 0; sc.traverse(o => { if (o.material && o.material.type === "ShaderMaterial") hull++ }); assert.equal(hull, 10, name + "：子物件都放回去");
  }
});

test("② 巨盤 create 的程式貼圖延後分段畫：create 時只排隊；有人先要用畫布（getContext）就先畫好那張；create 最後每段 30ms 畫完；淡入前等畫完、等全景圖解碼完", { skip: HAVE ? false : NO }, () => {
  for (const [name, S] of T_SRC) {
    const P = rd(S("park3d.js")), code = between(P, "  let CVQ=null;", "\n  const noise=");
    let made = 0; const drawn = []; const canvas = () => ({ width: 0, height: 0, getContext: HTMLCanvasProto.getContext });
    const HTMLCanvasProto = { getContext() { return { who: this } } };
    const ctx = { document: { createElement: () => { made++; const c = Object.create(HTMLCanvasProto); return c } }, HTMLCanvasElement: { prototype: HTMLCanvasProto }, T: { CanvasTexture: function (c) { this.image = c } }, srgb: t => t, ANI: 1 };
    vm.createContext(ctx); vm.runInContext(code + ";this.cv=cv;this.setQ=q=>{CVQ=q}", ctx);
    const Q = []; ctx.setQ(Q);
    const t1 = ctx.cv(4, 4, (g, w, h) => drawn.push("A")), t2 = ctx.cv(4, 4, (g, w, h) => drawn.push("B"));
    assert.deepEqual(drawn, [], name + "：create 時不畫"); assert.equal(Q.length, 2);
    t2.image.getContext("2d"); assert.deepEqual(drawn, ["B"], name + "：先要用那張就先畫好"); assert.equal(t2.needsUpdate, true);
    for (const j of Q) j(); assert.deepEqual(drawn, ["B", "A"], name + "：排隊的畫完，已畫過的不重畫");
    ctx.setQ(null); ctx.cv(4, 4, () => drawn.push("C")); assert.equal(drawn[2], "C", name + "：不是巨盤 create 時照舊當場畫");
    assert.ok(P.includes("function create(host,opt){opt=opt||{};CVQ=opt.giant?[]:null;let cvLeft=0,decPend=0;"), name);
    assert.ok(P.includes("{const Q=CVQ;CVQ=null;if(Q&&Q.length){cvLeft=Q.length;const run=()=>{const t=performance.now();while(Q.length&&performance.now()-t<30)"), name + "：每段 30ms");
    assert.ok(P.includes("gntGlbReady()&&!cvLeft&&!decPend&&dt>mn)"), name + "：淡入前等貼圖畫完、全景圖解碼完");
    assert.ok(P.includes("if(im&&im.decode&&im.naturalWidth){decPend++;const go=()=>{decPend--;put()};im.decode().then(go,go)}else put()};if(loadImg(BI.src,putD))setTimeout(putD,0)}}"), name + "：全景圖先 decode 再取平均色");
  }
});

test("② 第一次擺棋子人放到下一段（parkDraw）；接模型整段排進 glyLater；④ 走路小人縮小只改 CSS 大小", { skip: HAVE ? false : NO }, () => {
  for (const [name, S, Mm] of T_SRC) {
    const C6 = rd(Mm("06-cpu.js")); assert.ok(C6.includes("ik:pkIntroKey(ex),fresh:!!ex.giant};") && C6.includes("if(PARK.fresh){PARK.fresh=0;const P0=PARK;setTimeout(()=>{try{if(PARK===P0&&document.body.contains(host)&&P0.last){P0.v.draw(P0.last.board,P0.last.o,P0.last.ex);pkSwUi(host)}}catch(e){}},0);return}"), name + " 06-cpu");
    const B = rd(S("bot3d.js")); assert.ok(B.includes(".then(sc=>glyLater(()=>{if(!sc)throw new Error(\"empty\");") && B.includes("return glbFin()}));B.glbP.catch(") && !B.includes("return glyLater(()=>{run();return glbFin()})"), name + " bot3d：整段排隊、裡面不再排第二次（不會自己等自己）");
    const as = between(B, "    let shrink=1,bufW=0,bufH=0;const applySize=", "\n    const setScale=");
    let sets = []; const box = { style: {} }, dom = { style: {} }; const ctx = { SC: 1, W0: 60, H0: 80, W: 0, H: 0, box, rd: { setSize: (w, h, u) => sets.push([w, h, u]), domElement: dom } };
    vm.createContext(ctx); vm.runInContext("let W=0,H=0;" + as.replace("let shrink=1,", "var shrink=1,") + ";this.a=applySize;this.s=v=>{shrink=v}", ctx);
    ctx.a(); assert.deepEqual(sets, [[60, 80, false]], name + "：第一次配緩衝區"); ctx.s(.6); ctx.a(); assert.equal(sets.length, 1, name + "：縮小不重配"); assert.equal(dom.style.width, "36px"); assert.equal(box.style.width, "36px");
    ctx.s(1); ctx.a(); assert.equal(sets.length, 1, name + "：回到原大小也不重配"); ctx.s(2); ctx.a(); assert.equal(sets.length, 2, name + "：變更大才重配");
  }
});

test("⑤ N35-1「星盤展開中…」1.6 秒開始淡入（0.4 秒淡完，2.0 秒那一格看得到）", { skip: HAVE ? false : NO }, () => {
  for (const [name, , Mm] of T_SRC) assert.ok(rd(Mm("07bh-blackhole.js")).includes('h.style.animation="bhxLd .4s ease-out 1.6s forwards"'), name);
});

test("快照跟工作區這輪改的段落一字不差（工作區另外多了下一版的滿版 FULLV，不在這些段落裡；暖機 WS 那段 11/18 第 36 輪又改過，不比）", { skip: T_SRC.length === 2 ? false : "沒有 1010 快照（只在這台電腦的暫存區）" }, () => {
  const [[, W, WM], [, K, KM]] = T_SRC, segs = [["  let CVQ=null;", "\n  const noise="], ["    let warmed=false;", "\n"], ["    {const Q=CVQ;CVQ=null;", "\n"], ["        const putD=", "\n"]];
  for (const [a, b] of segs) assert.equal(between(rd(W("park3d.js")), a, b), between(rd(K("park3d.js")), a, b), a);
  /* 11/18 掌門胸前門派字（figure 的 gch／gred、glyTex 第三個參數）之後 bot3d.js 整支不再跟快照一樣：只比緩衝區大小那段；排隊載入那段裡有 glyTex 的呼叫（這次加了參數），結構由上面「整段排隊」那項的關鍵句檢查 */
  assert.equal(between(rd(W("bot3d.js")), "    let shrink=1,bufW=0,bufH=0;const applySize=", "\n    const setScale="), between(rd(K("bot3d.js")), "    let shrink=1,bufW=0,bufH=0;const applySize=", "\n    const setScale="), "bot3d.js applySize");
  /* W31（11/21）：06-cpu.js 補上原生線已驗過的 3D 控制列停靠（pkDock／.pk-control-dock，Android P0「local-3d-board-controls-docked」）。
     快照（＝0133 的 06-cpu）之後只准多這一段：快照少掉的只能是被它改寫的 3 行，多出來的行都要屬於停靠這段 */
  /* 11/25 W120（延遲執行稽核）：06-cpu.js 另外刻意改了兩行（「跟他下一盤」的開場吐司、3D 園子建好後的打招呼都改成到時先確認還在原頁）。
     不放寬比對：快照行先套用下面兩組「精確的字串替換」，再跟現在的檔比；兩組替換都要剛好用到一次，其他行照舊只准停靠那段 */
  const W120 = [
    ['location.hash="#/journey/play";setTimeout(()=>toast(`🪨 ${c.name}：${c.hi}`),500)})}],["關閉",()=>closeSheet(),true]],`data/journey/char_${k}_idle.webp`)}',
     'const rn=ROUTE_N;location.hash="#/journey/play";setTimeout(()=>{if(jPlayOk(rn,"char:"+k))toast(`🪨 ${c.name}：${c.hi}`)},500)})}],["關閉",()=>closeSheet(),true]],`data/journey/char_${k}_idle.webp`)}   /* 11/25 W120：開場那句延後才說，到時還在對局頁、是跟他這一盤、還沒結束才說（jPlayOk 在 05b-save.js） */'],
    ['setTimeout(()=>{try{if(!ex.quietMate)pv.say(`我是${BOTN()}，幫你加油！`,2.6);if(ex.oppHello)setTimeout(()=>pv.oppSay(ex.oppHello,2.6),1400)}catch(e){}},700)}',
     '{const P0=PARK,here=()=>PARK===P0&&document.body.contains(host);stillHere(700,()=>{try{if(!ex.quietMate)pv.say(`我是${BOTN()}，幫你加油！`,2.6);if(ex.oppHello)stillHere(1400,()=>{try{pv.oppSay(ex.oppHello,2.6)}catch(e){}},here)}catch(e){}},here)}}   /* 11/25 W120：小人打招呼延後才說，到時換了頁、園子重建過（PARK 換了，同下面 PARK===P0）就不說 */']
  ], w120Used = [0, 0];
  const w120Fix = l => { for (let i = 0; i < W120.length; i++) if (l.includes(W120[i][0])) { w120Used[i]++; return l.replace(W120[i][0], W120[i][1]) } return l };
  /* 11/25 W121-4（真人視角：3D 手勢提示在玩家已經走子後才跳出）：06-cpu.js parkUi 的手勢提示刻意改了兩行（園子出現後玩家先碰了畫面或按了鍵，排隊中的提示就不出）。
     做法同 W120：快照行先套用下面兩組精確替換，兩組都要剛好用到一次，不放寬其他比對 */
  const W121 = [
    ['{const go=()=>{if(!host.isConnected)return;if(fxBusy()||document.querySelector(".kjfx")||host.querySelector(".mh-tip.on"))return setTimeout(go,500);store.set("parkHint",true);',
     '{let pkHU=false;const pkHT=()=>{pkHU=true},pkHO=on=>{for(const t of["pointerdown","keydown"])document[on?"addEventListener":"removeEventListener"](t,pkHT,true)};const go=()=>{if(!host.isConnected||pkHU)return pkHO(false);if(fxBusy()||document.querySelector(".kjfx")||host.querySelector(".mh-tip.on"))return setTimeout(go,500);pkHO(false);store.set("parkHint",true);'],
    ['    if(pv.whenShown)pv.whenShown(()=>setTimeout(go,300));else setTimeout(go,1200)}',
     '    if(pv.whenShown)pv.whenShown(()=>{pkHO(true);setTimeout(go,300)});else{pkHO(true);setTimeout(go,1200)}}   /* 11/25 W121-4（真人視角截圖：開新局馬上走子，走完第 1 步 3 秒才跳出手勢提示蓋住棋盤）：園子出現後玩家先碰了畫面或按了鍵（pkHU），還在排隊的提示就不出了，也不記 parkHint，下次進 3D 再提示 */']
  ], w121Used = [0, 0];
  const w121Fix = l => { for (let i = 0; i < W121.length; i++) if (l.includes(W121[i][0])) { w121Used[i]++; return l.replace(W121[i][0], W121[i][1]) } return l };
  /* W343⑤（12/04）：快照比對只在這台電腦跑（CI 沒有快照會略過），快照之後改到 06-cpu.js 的 3 支 PR 沒來登記：W94b（11/24 28f733b0 簡體模式）、
     W55（11/30 c2617594 聲控提示）、W121-8（12/02 58fddaef 提示不蓋按鈕）。做法同 W120／W121：快照行先套用這些精確替換——改寫＝舊行換成新內容（可多行）、
     刪行＝null、純新增＝接在前一行後面；替換表從各提交的 git 差異產生，產生時已驗證「改前的檔套用後＝改後的檔」。每組都要剛好用到一次，不放寬其他比對 */
  const POST = [["W94b","  const hi=!!store.get(\"hiCon\",false)||(typeof axmHct===\"function\"&&!!axmHct()),cb=!!store.get(\"cbMode\",false),hc=hi||cb,ps=!!pk&&PSET.has(pk)&&!hc,pb=psetBoard(imgK);   /* 11/12 無障礙：高對比主題的園子棋盤也用高對比棋子；11/13 第 12 輪：色弱模式也用（黑子黑底白字），cb 另外讓 3D 的上一步改朱橘、電腦建議改藍色虛線框（park3d.js PKCB） */return{k,hc,hi,cb,pset:ps?`data/pset/${pk}/`:null,img:pb?`data/pset/${imgK}/board.webp`:bk?`data/boards/${BOARD_IMG_FILE[bk]||bk}.webp`:null,rect:pb?psetRect(imgK):bk?BOARD_IMG[bk]:null,grid:T&&T.grid||\"#3A1D0A\",","  const hi=!!store.get(\"hiCon\",false)||(typeof axmHct===\"function\"&&!!axmHct()),cb=!!store.get(\"cbMode\",false),hc=hi||cb,cnT=typeof zhCnPc===\"function\"&&zhCnPc(),ps=!!pk&&PSET.has(pk)&&!hc&&!cnT,pb=psetBoard(imgK);   /* 11/12 無障礙：高對比主題的園子棋盤也用高對比棋子；11/13 第 12 輪：色弱模式也用（黑子黑底白字），cb 另外讓 3D 的上一步改朱橘、電腦建議改藍色虛線框（park3d.js PKCB） */return{k,hc,hi,cb,pset:ps?`data/pset/${pk}/`:null,img:pb?`data/pset/${imgK}/board.webp`:bk?`data/boards/${BOARD_IMG_FILE[bk]||bk}.webp`:null,rect:pb?psetRect(imgK):bk?BOARD_IMG[bk]:null,grid:T&&T.grid||\"#3A1D0A\",\n    pieces:PS===\"3d\"&&pk&&PIECE_INK[pk]?{r:`data/pieces/${pk}-r.webp`,b:`data/pieces/${pk}-b.webp`}:null,ink:pk&&PIECE_INK[pk]||null,gly:cnT?null:GLY[k]||null,bold:GLY_BOLD[k]||0}}   /* W94b：簡體模式不用整顆圖的棋子和繁體字形，3D 改畫文字（畫布 fillText 由 zh.js 轉簡體） */"],["W94b","    pieces:PS===\"3d\"&&pk&&PIECE_INK[pk]?{r:`data/pieces/${pk}-r.webp`,b:`data/pieces/${pk}-b.webp`}:null,ink:pk&&PIECE_INK[pk]||null,gly:GLY[k]||null,bold:GLY_BOLD[k]||0}}",null],["W55","// ctx()：回傳 {board,legal,play(f,t)}，或 {why:\"還沒輪到你\"}","// ctx()：回傳 {board,legal,play(f,t)}，或 {why:\"還沒輪到你\"}\nconst VC_MSG={deny:\"麥克風或語音辨識沒有被允許，可以直接點棋盤下棋；要用聲控，請到裝置設定裡允許\",net:\"語音辨識要連網，現在連不上；可以直接點棋盤下棋\",quiet:\"沒聽到聲音，再按一次 🎤\",mic:\"找不到可以用的麥克風，可以直接點棋盤下棋\",fail:\"語音辨識沒成功，可以直接點棋盤下棋\",start:\"無法開始聲控，可以直接點棋盤下棋\"};"],["W55","  r.onerror=e=>{if(VC_REC!==r)return end();end();if(e.error===\"not-allowed\"||e.error===\"service-not-allowed\")toast(\"要允許使用麥克風才能聲控走棋\");else if(e.error===\"no-speech\")toast(\"沒聽到聲音，再按一次 🎤\");else if(e.error!==\"aborted\")toast(\"語音辨識失敗：\"+e.error)};","  /* W55（iMac P-7，11/30）：權限被拒、沒網路時，提示要說清楚「可以直接點棋盤下棋」和怎麼打開，不丟原始錯誤碼（network 之類）；英文在 07i18n I18N_EN。\n     聲控本來就是按一次聽一次，出錯就收起提示、不重試，觸控落子不受影響 */\n  r.onerror=e=>{if(VC_REC!==r)return end();end();const k=e&&e.error;\n    if(k===\"not-allowed\"||k===\"service-not-allowed\")toast(VC_MSG.deny);else if(k===\"network\")toast(VC_MSG.net);else if(k===\"no-speech\")toast(VC_MSG.quiet);else if(k===\"audio-capture\")toast(VC_MSG.mic);else if(k!==\"aborted\")toast(VC_MSG.fail)};"],["W55","  try{r.start();vibrate(8)}catch(e){end();toast(\"無法開始錄音\")}}","  try{r.start();vibrate(8)}catch(e){end();toast(VC_MSG.start)}}"],["W121-8","  if(b)b.hidden=!(on3&&tb);if(!(on3&&tb)){const tp=host.querySelector(\".pk2d-tip\");if(tp)tp.remove()}","  if(b)b.hidden=!(on3&&tb);if(!(on3&&tb)){const tp=host.querySelector(\".pk2d-tip\");if(tp)tp.remove()}\n  /* W121-④（12/2）：已經選到自己的棋子＝提示教的事做到了，馬上收掉；不然大棋盤的搖桿（park3d .gpad）出來會被它蓋住 */\n  {const L=PARK&&PARK.last;if(on3&&L&&L.o&&L.o.sel>=0){const tp=host.querySelector(\".pk2d-tip\");if(tp)tp.remove();if(b)b.classList.remove(\"pulse\")}}"],["W121-8","let PKSW_T=0;","let PKSW_T=0;\n/* W121-④：橫向矮螢幕「▦ 平面棋盤」在左上、提示在它下面（m.css 同一個條件），提示的字改成「按上面」 */\nconst pkSwLow=()=>{try{return matchMedia(\"(orientation:landscape) and (max-height:600px)\").matches&&!document.body.classList.contains(\"bhx-full\")}catch(e){return false}};"],["W121-8","    tp=document.createElement(\"div\");tp.className=\"pk2d-tip\";tp.setAttribute(\"role\",\"status\");tp.innerHTML=(/^en/.test((document.documentElement||{}).lang||\"\")?\"先點你的棋子，再點綠點走過去。\":\"先點<b>你的棋子</b>，再點<b>綠點</b>走過去。\")+\"<br>看不清楚？按下面「▦ 平面棋盤」，棋子比較大。\";host.append(tp);   /* 11/17 測試員 D 第 7 輪 P2-3：英文時第一句不拆成 <b> 好幾段（翻譯器一段一段查，拆開就翻不出來），整句交給字典；中文照舊粗體 */","    tp=document.createElement(\"div\");tp.className=\"pk2d-tip\";tp.setAttribute(\"role\",\"status\");tp.innerHTML=(/^en/.test((document.documentElement||{}).lang||\"\")?\"先點你的棋子，再點綠點走過去。\":\"先點<b>你的棋子</b>，再點<b>綠點</b>走過去。\")+\"<br>看不清楚？按下面「▦ 平面棋盤」，棋子比較大。\";if(pkSwLow())tp.innerHTML=tp.innerHTML.replace(\"按下面\",\"按上面\");host.append(tp);   /* 11/17 測試員 D 第 7 輪 P2-3：英文時第一句不拆成 <b> 好幾段（翻譯器一段一段查，拆開就翻不出來），整句交給字典；中文照舊粗體 */"]], postUsed = POST.map(() => 0);
  const postFix = l => { const k = POST.findIndex(p => p[1] === l); if (k < 0) return [l]; postUsed[k]++; return POST[k][2] === null ? [] : POST[k][2].split("\n") };
  const snapL = rd(KM("06-cpu.js")).split("\n").map(w120Fix).map(w121Fix).flatMap(postFix), curL = rd(WM("06-cpu.js")).split("\n"), curS = new Set(curL), snapS = new Set(snapL);
  assert.deepEqual(w120Used, [1, 1], "W120 的兩組替換都要剛好用到一次（快照裡各有一行）");
  assert.deepEqual(w121Used, [1, 1], "W121 的兩組替換都要剛好用到一次（快照裡各有一行）");
  assert.deepEqual(POST.filter((p, i) => postUsed[i] !== 1).map(p => p[0] + "：" + p[1].slice(0, 40)), [], "W94b／W55／W121-8 的替換都要剛好用到一次");
  const gone = snapL.filter(l => !curS.has(l)), added = curL.filter(l => !snapS.has(l));
  assert.ok(gone.length <= 3 && gone.every(l => /\.pk2d::before\{|let b=host\.querySelector\("\.pk2d"\)|host\.append\(b\)\}$/.test(l)), "06-cpu.js 少了快照裡的行：" + gone.join(" ／ ").slice(0, 300));
  const DOCK = /dock|pkDock|controls\.|\.pk2d::before\{[^`]*\}$|^\s*\}+$|^\s*if\(on3\)\{$|const zoom=PARK|const next=host\.nextElementSibling|if\(!create\)return null|style\.position="relative";$/;
  assert.ok(added.length > 0 && added.length <= 30 && added.every(l => DOCK.test(l)), "06-cpu.js 多了停靠以外的行：" + added.filter(l => !DOCK.test(l)).join(" ／ ").slice(0, 300));
});
