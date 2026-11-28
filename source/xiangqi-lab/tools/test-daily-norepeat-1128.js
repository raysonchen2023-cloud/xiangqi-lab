// W208（11/28，外部唯讀審核第 22 項）：每日同題真的一個月內不重複（m/07dq-daily.js 挑題規則第 2 版 DQ.NR）
//   原本的規則只跳過前 28 天同份量「排第一」的題，沒跳過那幾天真的出過的題：算到 2029 年底有 8 次不到 30 天就重複，
//   最短隔 8 天（2028-08-28、2028-09-05 都是 sq114c9）。第 2 版從 DQ.NR.from 起，前 29 天真的出過的題都跳過。
//   這支在 vm 裡實跑 07dq-daily.js 的「名冊＋挑題」那一段（const DQ={ … 到「成績」之前），不碰畫面、存檔，不連網：
//   ① 第 2 版起連續 400 天以上（到 2029-12-31），任兩次同一題至少隔 30 天；原本 8 天就重複的那一題不再重複
//   ② 同一天算兩次一樣；換一支「手機」（新的 vm）、倒著算、亂序算、直接算很遠的一天，結果都一樣，也不爆堆疊
//   ③ 跨月、跨年、閏年：日期一天接一天、編號接著算、份量照星期、每天都有題；臺灣時間 0:00 換日（換日算法沒改）
//   ④ 第 2 版以前（已經出過的日子）一天都沒變：跟拿掉 DQ.NR 的舊規則逐日一樣
//   ⑤ 某一類題少於 30 題：輪完一圈才重複，不會沒題
//   ⑥ 對照工具 verify-daily.js 認得新規則：從舊名冊檔加上 nr 只准從 nr.from 起變；nr 被拿掉或改掉抓得到
// 用法：node --test xiangqi-lab/tools/test-daily-norepeat-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const MOD = path.join(__dirname, "..", "..", "xiangqi-db", "m", "07dq-daily.js");
const TEXT = fs.readFileSync(MOD, "utf8").replace(/\r\n/g, "\n");
const END = "2029-12-31";

/* 切出名冊＋挑題那一段，在新的 vm 裡跑（一個 vm＝一支手機） */
function load(text) {
  const s = text === undefined ? TEXT : text, a = s.indexOf("const DQ={"), b = s.indexOf("/* ---------- 成績 ---------- */", a);
  assert.ok(a >= 0 && b > a, "找得到名冊＋挑題那一段");
  const ctx = { Date, Math, JSON, Set, Map, Object, Array, String, Number, isNaN, decodeURIComponent };
  vm.createContext(ctx);
  vm.runInContext(s.slice(a, b) + "\n;this.X={DQ,dqToday,dqNo,dqSlot,dqAdd,dqIds,dqPickId}", ctx, { filename: "07dq-daily.js" });
  return ctx.X;
}
const X0 = load();
const NR = X0.DQ.NR;
const DN = k => Math.round(Date.parse(k + "T12:00:00Z") / 864e5);
/* 從 from 算到 to，回傳 [[日期, 題號]…] */
function run(X, from, to) { const o = []; for (let k = from; k <= to; k = X.dqAdd(k, 1)) o.push([k, X.dqPickId(k)]); return o }
/* 同一題兩次的間隔（只算後一次在 since 以後的）；回傳最小的 [間隔, 題號, 前一次, 後一次] */
function minGap(days, since) {
  const last = new Map(); let best = null;
  for (const [k, id] of days) {
    if (id && last.has(id) && k >= since) { const g = DN(k) - DN(last.get(id)); if (!best || g < best[0]) best = [g, id, last.get(id), k] }
    if (id) last.set(id, k);
  }
  return best;
}

test("① 第 2 版起連續 400 天以上（到 2029-12-31），任兩次同一題至少隔 30 天；2028-09-05 不再重出 sq114c9", () => {
  assert.ok(NR && /^\d{4}-\d{2}-\d{2}$/.test(NR.from), "程式裡有第 2 版規則 DQ.NR");
  assert.equal(NR.days, 30, "一個月＝30 天");
  assert.ok(NR.from > "2026-11-28", "生效日在未來，今天以前出過的題不變");
  const days = run(X0, X0.DQ.EPOCH, END), n2 = days.filter(d => d[0] >= NR.from).length;
  assert.ok(n2 >= 400, `第 2 版起算了 ${n2} 天`);
  assert.ok(days.every(d => d[1]), "每天都有題");
  const g = minGap(days, NR.from);
  assert.ok(g[0] >= 30, `同一題隔 ${g[0]} 天就重複：${g[1]} ${g[2]} → ${g[3]}`);
  const at = Object.fromEntries(days);
  assert.equal(at["2028-08-28"], "sq114c9");
  assert.notEqual(at["2028-09-05"], "sq114c9", "原本隔 8 天重複的那一題");
  /* 從頭（2026-11-13）到 2029 年底整段也沒有不到 30 天就重複的（第 1 版實際用到的那段本來就沒有） */
  assert.ok(minGap(days, X0.DQ.EPOCH)[0] >= 30);
});

test("② 同一天算兩次一樣；另一支手機（新的 vm）、倒著算、亂序算、直接算很遠的一天，都一樣", () => {
  const ref = new Map(run(X0, X0.DQ.EPOCH, END));
  for (const k of ["2026-12-13", NR.from, "2027-02-23", "2028-09-05", "2029-07-10"]) assert.equal(X0.dqPickId(k), X0.dqPickId(k), k);
  const B = load(), back = [];
  for (let k = END; k >= X0.DQ.EPOCH; k = B.dqAdd(k, -1)) back.push([k, B.dqPickId(k)]);
  for (const [k, id] of back) assert.equal(id, ref.get(k), "倒著算 " + k);
  const C = load(), ks = [...ref.keys()];
  let seed = 20261128; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]] }
  for (const k of ks) assert.equal(C.dqPickId(k), ref.get(k), "亂序算 " + k);
  /* 直接算 2045 年的一天：不爆堆疊，跟一天一天算上去的一樣 */
  const D = load(), far = D.dqPickId("2045-06-30"), E = load();
  for (let k = NR.from; k < "2045-06-30"; k = E.dqAdd(k, 1)) E.dqPickId(k);
  assert.ok(far); assert.equal(E.dqPickId("2045-06-30"), far);
});

test("③ 跨月、跨年、閏年：日期一天接一天、編號接著算、份量照星期、每天都有題；臺灣時間 0:00 換日", () => {
  const X = load();
  assert.equal(X.dqAdd("2026-12-31", 1), "2027-01-01"); assert.equal(X.dqAdd("2027-01-31", 1), "2027-02-01");
  assert.equal(X.dqAdd("2028-02-28", 1), "2028-02-29"); assert.equal(X.dqAdd("2028-02-29", 1), "2028-03-01"); assert.equal(X.dqAdd("2027-02-28", 1), "2027-03-01");
  assert.equal(X.dqNo("2026-12-31"), 49); assert.equal(X.dqNo("2027-01-01"), 50);
  assert.equal(X.dqSlot("2028-02-29"), "sip", "2028-02-29 是星期二");
  /* 換日：臺灣時間（UTC+8）0:00，跟手機時區無關 */
  assert.equal(X.dqToday(Date.UTC(2026, 11, 31, 15, 59, 59)), "2026-12-31");
  assert.equal(X.dqToday(Date.UTC(2026, 11, 31, 16, 0, 0)), "2027-01-01");
  const days = run(X, "2026-12-20", "2028-03-10");
  for (let i = 1; i < days.length; i++) {
    assert.equal(DN(days[i][0]) - DN(days[i - 1][0]), 1, days[i][0]);
    assert.equal(X.dqNo(days[i][0]), X.dqNo(days[i - 1][0]) + 1);
  }
  for (const [k, id] of days) {
    assert.ok(id, k + " 有題");
    assert.ok(X.dqIds(k, X.dqSlot(k)).includes(id), k + " 出的題是那天那個份量的");
  }
  for (const k of ["2026-12-31", "2027-01-01", "2027-12-31", "2028-01-01", "2028-02-29", "2028-03-01"]) assert.equal(X.dqPickId(k), load().dqPickId(k), k);
  const g = minGap(days, NR.from); assert.ok(g[0] >= 30, `跨年那段隔 ${g[0]} 天重複 ${g[1]}`);
});

test("④ 第 2 版以前（已經出過的日子）一天都沒變：跟拿掉 DQ.NR 的舊規則逐日一樣", () => {
  const nrLine = /\n\s*\/\*[^\n]*W208[^\n]*\*\/\n\s*NR:\{from:"[0-9-]+",days:\d+\},/;
  assert.ok(nrLine.test(TEXT), "找得到 NR 那一行");
  const OLD = load(TEXT.replace(nrLine, ""));
  assert.equal(OLD.DQ.NR, undefined);
  for (let k = X0.DQ.EPOCH; k < NR.from; k = X0.dqAdd(k, 1)) assert.equal(X0.dqPickId(k), OLD.dqPickId(k), k);
  assert.equal(X0.dqPickId("2026-11-13"), "lk216", "#1 跟第 13 輪上線那天一樣");
  assert.equal(X0.dqPickId("2026-11-14"), "sq199");
  /* 換規則實際影響的日子：2027-02-23 起才跟舊規則不同（還沒更新 App 的手機在那之前也跟大家同一題） */
  let first = null, n = 0;
  for (let k = NR.from; k <= END; k = X0.dqAdd(k, 1)) if (X0.dqPickId(k) !== OLD.dqPickId(k)) { n++; first = first || k }
  assert.equal(first, "2027-02-23"); assert.equal(n, 12);
  /* 舊規則確實會不到 30 天就重複（不然這張工單不成立） */
  assert.equal(minGap(run(OLD, OLD.DQ.EPOCH, END), OLD.DQ.EPOCH)[0], 8);
});

test("⑤ 某一類題少於 30 題：輪完一圈才重複、相鄰兩次不同、不會沒題", () => {
  const ids = t => Array.from({ length: t }, (_, i) => "t" + String(i).padStart(3, "0"));
  for (const [sip, cup, pot] of [[5, 7, 40], [1, 2, 29], [12, 3, 30]]) {
    const t = TEXT.replace(/GEN:\[\{from:"2026-11-13",[\s\S]*?"\}\],/, `GEN:[{from:"2026-11-13",sip:"${ids(sip).map(x => "s" + x).join(" ")}",cup:"${ids(cup).map(x => "c" + x).join(" ")}",pot:"${ids(pot).map(x => "p" + x).join(" ")}"}],`);
    assert.notEqual(t, TEXT);
    const X = load(t), days = run(X, X.DQ.EPOCH, "2028-03-31");
    assert.ok(days.every(d => d[1]), "每天都有題");
    for (const [s, m] of [["sip", sip], ["cup", cup], ["pot", pot]]) {
      const seq = days.filter(d => d[0] >= NR.from && X.dqSlot(d[0]) === s);
      const seen = new Map();
      seq.forEach(([k, id], i) => {
        if (i && m > 1) assert.notEqual(id, seq[i - 1][1], `${s} ${m} 題：${k} 跟前一次同一題`);
        if (seen.has(id)) {
          const [k0, i0] = seen.get(id), gap = DN(k) - DN(k0);
          assert.ok(gap >= 30 || i - i0 >= m, `${s} ${m} 題：${id} ${k0} → ${k} 隔 ${gap} 天、中間只出了 ${i - i0 - 1} 次別的`);
        }
        seen.set(id, [k, i]);
      });
      if (m <= 8) assert.equal(new Set(seq.slice(0, m).map(d => d[1])).size, m, `${s} ${m} 題：第一圈每題各一次`);
    }
  }
});

test("⑥ verify-daily.js 認得新規則：舊名冊檔加上 nr，只准從 nr.from 起變；nr 被拿掉、改掉抓得到", (t) => {
  const V = require("./verify-daily.js");
  const DATA = [path.join(__dirname, "..", "site", "data"), path.join(__dirname, "..", "..", "..", "data")].find(d => fs.existsSync(path.join(d, "canju", "canju-set.json")));
  if (!DATA) { t.skip("找不到 data/canju/canju-set.json"); return }
  const BANK = JSON.parse(fs.readFileSync(path.join(DATA, "canju", "canju-set.json"), "utf8"));
  const nrLine = /\n\s*\/\*[^\n]*W208[^\n]*\*\/\n\s*NR:\{from:"[0-9-]+",days:\d+\},/;
  const S1 = V.loadDQ(TEXT.replace(nrLine, "")), S2 = V.loadDQ(TEXT);
  const A = V.build(S1, BANK, END), B = V.build(S2, BANK, END);
  assert.equal(A.nr, undefined); assert.deepEqual(B.nr, { from: NR.from, days: 30 });
  assert.deepEqual(V.verify(S2, BANK, B).bad, [], "新的名冊檔跟新的程式一致");
  assert.ok(V.verify(S2, BANK, A).bad.some(b => b.includes("nr")), "舊名冊檔對新程式：抓得到規則不一樣");
  const ok = V.diff(A, B, "2026-11-30");
  assert.ok(ok.ok, ok.bad.join("\n")); assert.equal(ok.effective, NR.from); assert.equal(ok.changedDays, 12);
  assert.ok(ok.changes.some(c => c.includes("挑題規則第 2 版")));
  const late = V.diff(A, B, "2027-03-01"); assert.ok(!late.ok, "發布那天晚於 2027-02-23：已經出過的那天被換掉＝抓出來");
  const gone = V.diff(B, A, "2026-11-30"); assert.ok(gone.bad.some(b => b.includes("被改掉或拿掉")), "nr 被拿掉");
  const B2 = JSON.parse(JSON.stringify(B)); B2.nr.days = 20;
  assert.ok(V.diff(B, B2, "2026-11-30").bad.some(b => b.includes("被改掉或拿掉")), "nr 被改掉");
  const e = V.explain(S2, BANK, "2028-09-05"); assert.equal(e.rule, 2); assert.ok(e.skipped.includes("sq114c9")); assert.notEqual(e.pick, "sq114c9");
  assert.equal(V.explain(S2, BANK, "2026-11-20").rule, 1);
});
