// 從 out/、out2/ 的 result-*.json 產生 KM_STY_TUNE：驗證得分 ≥ 0.44 且驗證明顯度 > 0 才收
const fs=require("fs"),T={};
for(const d of ["out","out2"])for(let n=10;n<=16;n++){const f=`${process.env.OUT_DIR||__dirname}/${d}/result-${n}.json`;if(!fs.existsSync(f))continue;const r=JSON.parse(fs.readFileSync(f));
 for(const s in r.styles){const c=r.styles[s].chosen;if(!c||c.int<=0){console.error(`略過 第${n}級 ${s}`,c?`驗證明顯度 ${c.int}`:"沒有合格組合");continue}(T[n]=T[n]||{})[s]={k:c.k,gate:c.gate}}}
const order=["atk","def","sac","grind","harass","pawn"];
console.log("{"+Object.keys(T).map(n=>n+":{"+order.filter(s=>T[n][s]).map(s=>`${s}:{k:${T[n][s].k},gate:${T[n][s].gate}}`).join(",")+"}").join(",")+"}");
