// W158②＋W242（12/2，Apple 1.2、5.1）：兒童模式「家長答對確認題後產生轉移碼」真的傳得上去，而且只多開這一條窄連線。
//   W242 讓 net.js connect() 在兒童模式一律不連，這條說明文件寫明的例外也跟著斷了（空等約 32 秒、說「上傳到一半斷線了」）。
//   修法：net.js xfOpen（XFPASS 區段）＋ 05b-save.js XF4_PASS。這裡 vm 載入真的 net.js（net-harness 假 MQTT、假時鐘）和 05-settings／05b-save 的轉移碼區段，
//   記下每一條連線的遺囑、客戶端代號、訂閱、發布。不連任何伺服器。用法：node --test xiangqi-lab/tools/test-w158d-kid-xfer-1202.js
"use strict";
const { assert, test, fs, path, vm, world, phone, noErrors, NET_SRC, ROOT, J, memStorage } = require("./net-harness.js");
const M_DIR = path.join(__dirname, "../../xiangqi-db/m");
const rd = f => fs.readFileSync(path.join(M_DIR, f), "utf8").replace(/\r\n/g, "\n");
const cut = (src, a, b, incl) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j + (incl ? b.length : 0)) };
const SRC0 = { NET: NET_SRC.replace(/\r\n/g, "\n"), SET: rd("05-settings.js"), SAVE: rd("05b-save.js") };
const KID = "k1d00000000000000001", NAME = "小朋友本名", CODE = "ABCDE23456";
const X = ROOT + "/x/";

function mkWorld() {
  const { S, B } = world(), W = { S, B, conns: new Map(), subs: [] }, h = B.handle;
  B.handle = (c, u) => { const had = new Set(c.subs); h(c, u); for (const s of c.subs) if (!had.has(s)) W.subs.push([c.P.tag, s]); W.conns.set(c.id, { tag: c.P.tag, clientId: c.clientId, will: c.will }) };
  return W;
}
/* 一支手機：真的 net.js＋真的轉移碼程式。o.cfg＝fmCfg（可以中途改）、o.storage＝沿用上一次的 localStorage（重開 App） */
function mk(W, o) {
  o = o || {}; const src = Object.assign({}, SRC0, o.src || {}), cfg = o.cfg || { kid: true }, off = () => cfg.kid === true || cfg.net === false;
  const id = o.id || KID, storage = o.storage || memStorage([["xq_me", JSON.stringify({ id, name: NAME })], ["m_xp", o.xp || "1234"], ["xq_rate", JSON.stringify({ pts: 99, w: 3, l: 1, d: 0, hist: [] })], ["xq_irtQ", JSON.stringify([{ t: "q", k: 1 }])]]);
  const ui = { modals: [], toasts: [], B: null, shP: null };
  const mkB = () => ({ innerHTML: "", els: {}, querySelector(q) { return this.els[q] || (this.els[q] = { value: "", textContent: "", onclick: null }) } });
  const P = phone(W.S, W.B, { id, name: NAME, storage, hash: "#/lobby", src: src.NET, ctx: {
    XQ_NETOFF: off, XQ_SELFBANNED: off, OFF: true, structuredClone, Blob, Response,
    store: { get: (k, d) => k === "fmCfg" ? J(cfg) : d }, slotAll: async () => ({}), slotPutAll: async () => { },
    XQSave: { dump: () => Object.fromEntries(storage.map) }, toast: t => ui.toasts.push(t), modal: h => ui.modals.push(h), closeSheet() { }, esc: s => String(s), fmtAt: t => String(t),
    sheet: (t, f) => { ui.B = mkB(); ui.shP = f(ui.B) } } });
  vm.runInContext(cut(src.SET, "/* XFER:BEGIN", "/* XFER:END */") + "\n" + cut(src.SET, "async function xfSend(", "\n/* 意見回饋 491（開發者）") + "\n"
    + cut(src.SAVE, "/* XFER2:BEGIN", "},9000);", true)
    + "\nxfGamesAll=async()=>({});globalThis.__X={xfSend,xf4Upload,xf4Fetch,xf4Commit,xf4Wipe,xf4PgOk,xf4PassOk,xf2Check,XF4_PASS,XF4_KIDMSG,XF4_KIDRECV,XF4_LEFT,XF4_NOPASS,XF4_NOKEEP};", P.ctx, { filename: "05-settings+05b-save(W158d)" });
  return { W, P, X: P.ctx.__X, ui, cfg, storage, sock: () => P.sockets.length, live: () => W.B.connsOf(P).length, out: () => JSON.parse(storage.getItem("xq_xfOut") || "null"), tag: P.tag };
}
/* 等一個 promise：假時鐘往前推（每次 step 毫秒），最多 max 毫秒 */
async function wait(W, p, max, step) {
  let r = null; p.then(v => { r = { v } }, e => { r = { e } });
  for (let t = 0; !r && t < (max || 300000); t += step || 100) { await W.S.run(step || 100); await new Promise(x => setImmediate(x)) }
  assert.ok(r, "一直沒做完"); if (r.e) throw r.e; return r.v;
}
const fails = async (W, p, max) => { try { await wait(W, p, max) } catch (e) { if (e instanceof assert.AssertionError) throw e; return e.message } assert.fail("應該要失敗") };
const xs = W => [...W.B.retained.keys()].filter(t => t.startsWith(X));
/* 這支手機從頭到尾：發布、訂閱只碰 x/（only＝只准這些 id）；連線沒有遺囑、客戶端代號不帶玩家編號；內容看不到名字、編號 */
function onlyX(A, ids) {
  const okT = t => ids.some(i => t.startsWith(X + i + "/"));
  for (const l of A.W.B.log) if (l.from === A.tag) { assert.ok(okT(l.topic), "發布了轉移碼以外的主題：" + l.topic); assert.ok(!l.payload.includes(NAME) && !l.payload.includes(KID), "內容帶了名字或編號") }
  for (const [tag, s] of A.W.subs) if (tag === A.tag) assert.ok(okT(s) && s.endsWith("/m"), "訂閱了轉移碼說明以外的主題：" + s);
  for (const c of A.W.conns.values()) if (c.tag === A.tag) { assert.equal(c.will, undefined, "窄連線不能帶遺囑（遺囑主題是 u/<玩家編號>）"); assert.ok(!String(c.clientId).includes(KID.slice(0, 6)), "客戶端代號不能帶玩家編號") }
}
const upload = async (A, code) => { A.X.xf4PgOk(); return wait(A.W, A.X.xf4Upload(code || CODE)) };
/* 別的功能都試一次：送回饋、檢舉、大廳、殘篇閣、千秋盃、卡關資料、一般保留訊息、切前景、網路恢復 */
function pokeAll(A) {
  const N = A.P.net; N.bell({ kind: "feedback" }); N.bell({ kind: "report" }); N.bell({ kind: "delete" }); N.start(); N.putRetained(X + "0".repeat(20) + "/m", "x"); N.getRetained(ROOT + "/cal", 3000);
  N.qSub("q/h", () => { }); N.cupReq("join"); N.seek(true); N.watch("game1"); N.shareIRT({ t: "q" }); N.refresh(); N.pubProf(); N.roster(60000); N.forget(); A.P.show(); A.P.fire("online"); A.P.fire("pageshow") }

/* ---------- 情境（壞版本跑同一套要失敗） ---------- */
async function scOk(src) {
  const W = mkWorld(), A = mk(W, { src }); assert.equal(A.sock(), 0);
  const U = await upload(A), id = U.K.id;
  assert.ok(W.B.retained.has(X + id + "/m") && W.B.retained.has(X + id + "/0"), "說明和分段都到了伺服器");
  assert.equal(A.out().pg, 1); assert.equal(A.sock(), 1, "只開一條連線");
  await W.S.run(2000); assert.equal(A.live(), 0, "傳完就斷線"); assert.equal(A.X.xf4PassOk(id), "clean", "上傳許可收掉，只剩清理");
  assert.equal(A.P.net.status(), "off", "大廳沒有連"); onlyX(A, [id]); noErrors(W.S);
  return { W, A, U, id };
}
async function scClean(src) {
  const { W, A, id } = await scOk(src);
  const N = mk(W, { id: "new00000000000000001", cfg: {}, xp: "5", src }), P = await wait(W, N.X.xf4Fetch(CODE));
  assert.equal(P.D.data.m_xp, "1234", "新手機（一般模式）收得到"); await wait(W, N.X.xf4Commit(P));
  assert.deepEqual(xs(W), [X + id + "/m"], "新手機收完只剩回條");
  await W.S.run(60000); assert.ok(A.ui.modals.some(h => /進度已經轉到新手機/.test(h)), "舊手機（兒童模式）45 秒後看到已轉走");
  assert.deepEqual(xs(W), [], "回條也清掉"); assert.equal(A.out(), null); assert.equal(A.X.xf4PassOk(id), "", "許可全部收回");
  const n = A.sock(); await W.S.run(40 * 60000); assert.equal(A.sock(), n, "之後不再連線"); assert.equal(A.live(), 0); onlyX(A, [id]);
}
async function scOthers(src) {
  const W = mkWorld(), A = mk(W, { src }); A.X.xf4PgOk(); pokeAll(A); await W.S.run(20000); assert.equal(A.sock(), 0, "家長剛答對、還沒上傳：別的功能不連");
  const p = A.X.xf4Upload(CODE); p.catch(() => { });
  for (let i = 0; i < 60 && !A.X.XF4_PASS.size; i++) await W.S.run(1); assert.ok(A.X.XF4_PASS.size, "上傳中有許可");
  pokeAll(A); const U = await wait(W, p), id = U.K.id; pokeAll(A); await W.S.run(30000);
  assert.equal(A.sock(), 1, "上傳中、上傳完別的功能都沒有多開連線"); onlyX(A, [id]);
  pokeAll(A); await W.S.run(5 * 60000); onlyX(A, [id]); assert.equal(A.live(), 0);
  for (const c of W.conns.values()) assert.ok(/^xqx[0-9a-f]{16}$/.test(c.clientId), "都是窄連線");
  noErrors(W.S);
}
async function scNoPass(src) {
  const W = mkWorld(), A = mk(W, { src });
  assert.equal(await fails(W, A.X.xf4Upload(CODE)), A.X.XF4_KIDMSG, "沒有家長確認");
  A.X.xf4PgOk(); await W.S.run(121000); assert.equal(await fails(W, A.X.xf4Upload(CODE)), A.X.XF4_KIDMSG, "確認過期");
  assert.equal(A.P.net.xfOpen("0".repeat(20)), null, "沒有許可 xfOpen 不給"); assert.equal(A.P.net.xfOpen("../u"), null);
  await W.S.run(60000); assert.equal(A.sock(), 0, "一條連線都沒開"); assert.equal(W.B.log.length, 0);
  await upload(A); const n = A.sock(); assert.equal(await fails(W, A.X.xf4Upload("WXYZ789KMN")), A.X.XF4_KIDMSG, "一次確認只能用一次"); assert.equal(A.sock(), n);
}
async function scLink(src) {
  const W = mkWorld(), A = mk(W, { src }), id = "ab".repeat(10), put = (L, t, s) => wait(W, L.put(t, s));
  A.X.XF4_PASS.set(id, { m: "up", u: W.S.now + 180000 }); const L = A.P.net.xfOpen(id); assert.ok(L);
  for (const t of [ROOT + "/u/" + KID, ROOT + "/fb", X + "cd".repeat(10) + "/m", X + id + "/../u", X + id + "/+", X + id + "/zz"]) { assert.equal(await put(L, t, "1"), false, "不准發 " + t); assert.equal(await wait(W, L.get(t, 1000)), null) }
  assert.equal(await put(L, X + id + "/0", "1"), true);
  A.X.XF4_PASS.set(id, { m: "clean", u: W.S.now + 180000 }); assert.equal(await put(L, X + id + "/0", "2"), false, "降成 clean 只准送空的"); assert.equal(await put(L, X + id + "/0", ""), true);
  A.X.XF4_PASS.delete(id); assert.equal(await put(L, X + id + "/0", ""), false); await W.S.run(1000); assert.equal(A.live(), 0, "許可收回就斷線"); assert.ok(L.over());
  A.X.XF4_PASS.set(id, { m: "up", u: W.S.now + 9e6 }); const L2 = A.P.net.xfOpen(id); await W.S.run(1000); assert.equal(A.live(), 1); await W.S.run(181000); assert.equal(A.live(), 0, "最多 3 分鐘，滿了自己斷"); assert.equal(await put(L2, X + id + "/0", "1"), false);
  onlyX(A, [id]);
}
async function scDrop(src) {
  const W = mkWorld(), A = mk(W, { src }); A.X.xf4PgOk(); const p = A.X.xf4Upload(CODE); p.catch(() => { });
  assert.ok(await W.S.until(() => xs(W).length > 0, 60000), "第一段到了"); W.B.down();
  assert.equal(await fails(W, p), A.X.XF4_LEFT, "說實話：還沒清掉"); assert.equal((A.out() || {}).x, 1); assert.equal(A.X.XF4_PASS.size, 0); await W.S.run(2000); assert.equal(A.live(), 0);
  W.B.up = true; await W.S.run(90000); assert.deepEqual(xs(W), [], "連得上以後清掉"); assert.equal(A.out(), null); assert.ok(!A.ui.modals.length); onlyX(A, [W.B.log[0].topic.split("/")[3]]);
}
async function scExpire(src) {
  const { W, A, id } = await scOk(src), st = A.storage; A.P.close(); await W.S.run(40 * 60000); assert.ok(xs(W).length, "App 關著，還在");
  const R = mk(W, { storage: st, src }); await W.S.run(8000); assert.equal(R.sock(), 0); await W.S.run(30000);
  assert.deepEqual(xs(W), [], "下次打開 App 清掉過期的"); assert.equal(R.out(), null); assert.equal(R.live(), 0); onlyX(R, [id]);
  const n = R.sock(); pokeAll(R); await W.S.run(60000); assert.equal(R.sock(), n);
}
async function scBootNoPg(src) {
  const W = mkWorld(), rec = { id: "ab".repeat(10), ah: "x", exp: W.S.now + 6e5, at: W.S.now }, A = mk(W, { src, storage: memStorage([["xq_xfOut", JSON.stringify(rec)]]) });
  assert.equal(A.P.net.xfOpen(rec.id), null, "沒有 pg 的那筆沒有許可"); await W.S.run(60000); assert.equal(A.sock(), 0); assert.equal(A.out(), null);
}

test("家長確認後上傳成功：只開一條連線、只碰自己的 x/<id>，沒有遺囑、不帶玩家編號、不送在線狀態與排隊資料，傳完就斷", () => scOk());
test("新手機收完：兒童模式的舊手機 45 秒後看到回條、清掉、收回許可，之後不再連線", () => scClean());
test("許可不能被借用：上傳前、中、後送回饋、檢舉、大廳、殘篇閣、千秋盃、觀戰都不連", () => scOthers());
test("沒有許可、許可過期、用過一次：都不連，訊息說要家長確認", () => scNoPass());
test("窄連線本身：別的主題、別的 id 都不准；clean 只准送空的；收回或滿 3 分鐘馬上斷線", () => scLink());
test("傳到一半斷線：說實話、記 x:1，連得上以後自己清掉", () => scDrop());
test("過期沒人收、App 關掉過：兒童模式下次打開只開窄連線清掉，不連大廳", () => scExpire());
test("沒有 pg 的 xq_xfOut：開 App 照舊不連、清掉紀錄", () => scBootNoPg());
test("家長關掉大廳（net:false）同樣走窄連線", async () => { const W = mkWorld(), A = mk(W, { cfg: { net: false } }), U = await upload(A); onlyX(A, [U.K.id]); assert.ok(W.B.retained.has(X + U.K.id + "/m")) });
test("連不上伺服器：說連不上（不是斷在一半），停止重試、收回許可", async () => {
  const W = mkWorld(), A = mk(W); W.B.up = false; A.X.xf4PgOk(); assert.match(await fails(W, A.X.xf4Upload(CODE)), /^連不上線上伺服器/); assert.equal(A.X.XF4_PASS.size, 0); assert.equal(A.out(), null);
  const n = A.sock(); await W.S.run(10 * 60000); assert.equal(A.sock(), n) });
test("net.js 不給（許可被收回）：說家長確認過期，不說斷線", async () => { const W = mkWorld(), A = mk(W); A.P.net.xfOpen = () => null; A.X.xf4PgOk(); assert.equal(await fails(W, A.X.xf4Upload(CODE)), A.X.XF4_NOPASS); assert.equal(A.sock(), 0) });
test("產碼畫面按作廢：清掉伺服器上的、說已作廢；連不上就照實說還沒作廢", async () => {
  const W = mkWorld(), A = mk(W); A.X.xf4PgOk(); A.X.xfSend(); await wait(W, A.ui.shP); assert.ok(xs(W).length); const x = A.ui.B.querySelector("#xfX");
  W.B.up = false; x.onclick(); await W.S.run(30000); assert.match(A.ui.toasts[0], /還沒作廢/); W.B.up = true; x.onclick(); await W.S.run(20000);
  assert.match(A.ui.toasts[1], /已作廢$/); assert.deepEqual(xs(W), []); assert.equal(A.out(), null); const n = A.sock(); await W.S.run(40 * 60000); assert.equal(A.sock(), n) });
test("兒童模式的新手機輸入轉移碼：馬上說要家長先關，不連線", async () => { const W = mkWorld(), A = mk(W), t0 = W.S.now; assert.equal(await fails(W, A.X.xf4Fetch(CODE)), A.X.XF4_KIDRECV); assert.ok(W.S.now - t0 < 500); assert.equal(A.sock(), 0) });
test("一般玩家不受影響：照舊走大廳連線，不開窄連線，K 沒有 wipe", async () => {
  const W = mkWorld(), A = mk(W, { cfg: {} }); A.P.net.xfOpen = () => { throw new Error("不該叫") }; const U = await wait(W, A.X.xf4Upload(CODE));
  assert.equal(U.K.wipe, undefined); assert.equal(A.out().pg, undefined); await W.S.run(1000); assert.equal(A.P.net.status(), "up"); assert.ok(W.B.retained.has(ROOT + "/u/" + KID), "在線狀態照舊送") });

test("改壞驗證：做壞的版本要被上面的情境抓到", async () => {
  const bad = (f, a, b) => { const s = SRC0[f]; assert.equal(s.split(a).length, 2, "改壞的錨點要剛好一處：" + a); return { [f]: s.replace(a, () => b) } };
  const cases = [
    ["拿掉例外（上傳不走窄連線）", scOk, bad("SAVE", "xf4KidOff()&&typeof XQNet.xfOpen===\"function\"?XQNet.xfOpen(id):undefined", "undefined")],
    ["許可放寬成全域（有許可時大廳也能連）", scOthers, bad("NET", "!!window.XQ_NETOFF()}catch(e){return false}};", "!!window.XQ_NETOFF()&&!(window.__X&&(window.__X.XF4_PASS.size))}catch(e){return false}};")],
    ["net.js 不問許可", scNoPass, bad("NET", "return v===\"up\"||v===\"clean\"?v:\"\"}catch", "return v||\"up\"}catch")],
    ["家長確認不會過期", scNoPass, bad("SAVE", "XF4_PGT>Date.now()", "XF4_PGT>0")],
    ["家長確認可以重複用", scNoPass, bad("SAVE", "XF4_PGT=0;if(kid&&!pg)", "if(kid&&!pg)")],
    ["窄連線帶遺囑", scOk, bad("NET", "keepalive:30,user:MQA.user,pass:MQA.pass});\n      c.onup", "keepalive:30,will:{topic:`${ROOT}/u/${me().id}`,payload:\"\",retain:true},user:MQA.user,pass:MQA.pass});\n      c.onup")],
    ["窄連線一連上就送在線狀態", scOk, bad("NET", "ever=true;const ts=", "ever=true;c.pub(`${ROOT}/u/${me().id}`,\"\",true);const ts=")],
    ["窄連線什麼主題都能發", scLink, bad("NET", "&&typeof t===\"string\"&&t.startsWith(pre)&&/^(m|\\d{1,3})$/.test(t.slice(pre.length))", "")],
    ["clean 也能送內容", scLink, bad("NET", "||(s!==\"\"&&xfPass(id)!==\"up\")", "")],
    ["沒有時限", scLink, bad("NET", "kt=setTimeout(close,XF_LIFE);", "")],
    ["傳完不斷線", scOk, bad("SAVE", "}finally{L.close();XF4_PASS.delete(K.id)}", "}finally{XF4_PASS.delete(K.id)}")],
    ["上傳完許可不收", scOk, bad("SAVE", "XF4_PASS.set(K.id,{m:\"clean\",u:exp+120000})", "XF4_PASS.set(K.id,{m:\"up\",u:exp+120000})")],
    ["沒有 pg 也算許可", scBootNoPg, bad("SAVE", "O.id===id&&O.pg===1&&now", "O.id===id&&now")],
    ["查回條走回大廳連線", scClean, bad("SAVE", "const L=typeof xf4Link===\"function\"?xf4Link(O.id):undefined;", "const L=undefined;")],
    ["過期不清", scExpire, bad("SAVE", "if(L&&(M||O.x)){", "if(false){")],
    ["斷線不記 x:1", scDrop, bad("SAVE", "note({x:1});", "")],
  ];
  for (const [why, sc, src] of cases) await assert.rejects(sc(src), e => e instanceof assert.AssertionError || /^(連不上線上伺服器|上傳到一半斷線了)/.test(e.message), why);
});

/* ---------- W291（12/2）：伺服器保留訊息滿了（EMQX 上限），發布照樣不報錯 ---------- */
const full = W => { W.B.retained.set = function (k, v) { if (this.has(k)) Map.prototype.set.call(this, k, v); return this } };
const NORMAL = { kid: false, net: true };
async function scFull(src) {
  const W = mkWorld(), A = mk(W, { cfg: NORMAL, src }); full(W);
  assert.equal(await fails(W, A.X.xf4Upload(CODE)), A.X.XF4_NOKEEP, "存不住要回報失敗");
  assert.equal(A.out(), null, "沒成功就不記 xq_xfOut"); await W.S.run(5000); assert.deepEqual(xs(W), []);
}
test("W291 一般模式：存得住才回成功，而且新手機真的收得到", async () => {
  const W = mkWorld(), A = mk(W, { cfg: NORMAL }), U = await wait(W, A.X.xf4Upload(CODE)); assert.ok(U.K.id); assert.ok(A.out());
  const N = mk(W, { cfg: NORMAL, id: "new0000000000000000b", storage: memStorage([]) }); const P = await wait(W, N.X.xf4Fetch(CODE)); assert.equal(P.D.data.m_xp, "1234");
});
test("W291 一般模式：伺服器滿了存不住，要回報失敗、不留紀錄", () => scFull());
test("W291 一般模式：讀回逾時、讀回內容不一樣，都算失敗", async () => {
  for (const back of [null, '{"v":4}']) { const W = mkWorld(), A = mk(W, { cfg: NORMAL }); A.P.net.getRetained = () => Promise.resolve(back); assert.equal(await fails(W, A.X.xf4Upload(CODE)), A.X.XF4_NOKEEP); assert.equal(A.out(), null) }
});
test("W291 兒童模式窄連線：伺服器滿了也不會說成功", async () => {
  const W = mkWorld(), A = mk(W); full(W); A.X.xf4PgOk(); const m = await fails(W, A.X.xf4Upload(CODE)); assert.match(m, /斷線|連不上|存不下/); assert.equal(A.X.xf4PassOk("0".repeat(20)), ""); onlyX(A, [...new Set(W.B.log.filter(l => l.from === A.tag).map(l => l.topic.slice(X.length).split("/")[0]))]);
});
test("W291 改壞驗證：拿掉讀回核對，滿了還會說成功", async () => {
  const bad = SRC0.SAVE.replace("if(!await xf4Back(K,meta)){xfWipe(K,n);throw new Error(XF4_NOKEEP)}", ""); assert.notEqual(bad, SRC0.SAVE);
  await assert.rejects(scFull({ SAVE: bad }), assert.AssertionError);
  const any = SRC0.SAVE.replace("if(m===meta)return true", "if(m)return true"); assert.notEqual(any, SRC0.SAVE);
  const W = mkWorld(), A = mk(W, { cfg: NORMAL, src: { SAVE: any } }); A.P.net.getRetained = () => Promise.resolve('{"v":4}'); assert.ok((await wait(W, A.X.xf4Upload(CODE))).K, "只看有沒有收到，不一樣也會放行");
});
