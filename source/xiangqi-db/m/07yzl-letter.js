/* ================= 📮 驛站附殘局的信（W214 第一支、第二支，12/02；前綴 yl）=================
   開發者 12/02 選單選「信＝永久收藏，因果錄＝每日（建議）」：每朝一封信，到那一朝的驛站就收得到；信附一題照戰役棋理挑的殘局，
   不看答案解開才讀得到下半封，收進信匣。不是每日任務、不給修為；跟 W179 說書人因果錄（每日任務鏈）分開，這一檔不做每日、不做任務鏈、不跟茶單或漕運連動。
   第一支先做 3 封：漢（井陘之戰）、三國（赤壁之戰）、宋（郾城之戰）。挑這三朝：都有古戰場（data/canju/battles.json），
   而且一朝一種出處——漢＝虛構小兵講《史記》、三國＝《三國演義》的人物（明寫是小說）、宋＝虛構小兵講《宋史》，三種標記的寫法都試到。
   第二支（開發者 12/02 選「秦、唐放第二支，寄信人用虛構小人物」）加 2 封：秦（大澤鄉起兵，虛構戍卒講《史記》）、唐（李愬雪夜入蔡州，虛構步卒講《資治通鑑》），共 5 封。
   收信：innSheet()（07-legend.js）畫完呼叫 yzInn(v,k)；這一檔包一層 yzInn：k＝那一朝就收到（store "ylLetter"[朝代].g），第一次收到吐司一次。
     驛站圖下的清單（YZ_NOLIST_ON 藏著）補一段「📮 附殘局的信」；看得到的入口是滿版圖上的「📮 這一朝的信」：包一層 yzMail，信箱小窗最上面補一段（照 07q-buddy.js bdMailInject 的做法）。
   讀信：上半封＋「♟ 解開附的殘局，讀下半封」→ #/canju/yl/<朝代>（包一層 07e-garden2.js 的 cjXMode，回傳殘局頁的 XM）。
     不看答案解開才算（07c-canju.js finish 只在沒看答案時呼叫 XM.mark）；看答案不算、可以再解。不給修為（XM.noXP），這裡也不定義 XM.fin（fin 看答案也會叫）。
     解開後「回驛站讀下半封」：回 #/journey/inn，驛站畫完自動打開那封信（記憶體 ylPend）。
   信匣：信箱小窗那一段裡「📜 信匣（已收 n／5）」，列出收到的信、哪封下半封還沒讀。07d-garden.js 的 gardenInn 在藏著的清單裡，所以放在驛站信箱（不改 07d）。
   存檔 store "ylLetter"＝{朝代:{g 收到時間, s 解開時間（0＝還沒）}}；解題進度 store "cjRunYl"。兩個都跟旅程走（這一檔自己補進 05b 的 JOURNEY_KEYS／JK，不改 05b-save.js）。
   英文：照 07sfz-secret2.js 用 ylL(中, 英)；信的內文英文先用簡短摘要，標「English summary」（現有女棋手的信沒有英文，這裡至少給摘要）。
   宋以前的朝代：信裡的棋是旅人帶去教的今天的象棋，照 07d-garden.js ERA_PRE_XQ 寫說明（eraXqNote 原句寫「教她」，寄信人不一定是女性，所以照同一份資料另寫一句）。
   不改：07c-canju.js、07e-garden2.js、07d-garden.js、07m-yizhan.js、07-legend.js、07g-battle.js、data/。include 在 m.html 07sfz-secret2.js 後面（07m、07e、07q 都在前面）。 */
const ylEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const ylL=(zh,en)=>ylEn()?en:zh;
const ylEsc=s=>typeof esc==="function"?esc(s):String(s);
const ylEra=k=>ylEn()?({qin:"the Qin",han:"the Han",sanguo:"the Three Kingdoms",tang:"the Tang",song:"the Song"})[k]||k:(typeof eraLabel==="function"?eraLabel(k):k);
/* 存檔鍵跟著存檔格走（05b-save.js 的 JOURNEY_KEYS 與讀檔白名單 JK；不改 05b-save.js） */
try{if(typeof JOURNEY_KEYS!=="undefined")for(const key of ["m_ylLetter","m_cjRunYl"])if(!JOURNEY_KEYS.includes(key)){JOURNEY_KEYS.push(key);if(typeof JK!=="undefined"&&JK.add)JK.add(key)}}catch(e){}

/* ---------- 五封信（照朝代先後排）----------
   src＝「史實」「演義／小說」「虛構」三選一；ref＝信末小字寫的根據。a＝上半封、b＝下半封（解開附的殘局才讀得到）；enA／enB＝英文摘要。
   pz＝附的殘局（canju-set.json 的題號，Pikafish 驗過的現有題，不新增題目）；battle、lesson＝那場戰役和 battles.json lessons 的道理；tags＝這題在 tags.json 對上的那一組標籤；why＝為什麼挑這題。 */
const YL_SRC=["史實","演義／小說","虛構"];
const YL_ORDER=["qin","han","sanguo","tang","song"];
const YL_LETTERS={
  qin:{from:"阿石",fromEn:"A-Shi",who:"大澤鄉的戍卒",src:"虛構",
    ref:"寄信的戍卒阿石是虛構的人物；大澤鄉起兵的經過照《史記．陳涉世家》。",
    refEn:"A-Shi is fictional; the uprising follows the Records of the Grand Historian (Hereditary House of Chen She).",
    battle:"大澤鄉起兵",year:"前 209 年",battleEn:"Dazexiang Uprising",yearEn:"209 BC",lesson:"專攻弱點、小兵破大子",tags:["兵卒","殺棋"],pz:"lk084",
    why:"《爛柯神機》〈捐軀成義〉，三步連將殺：兵先進一步當炮架將軍，黑士來擋，兵再吃掉士，最後俥沉底將死。大澤鄉起兵是九百名戍卒先動手，後面才有好幾萬人跟上；題目標籤有兵卒、殺棋，對上 battles.json「專攻弱點、小兵破大子」的第一組，題名「捐軀成義」又合陳勝說的「死即舉大名耳」。難度 3。",
    a:"旅人，見字如面。我是阿石，跟九百個戍卒一起被派去漁陽守邊，走到大澤鄉，碰上大雨，路都斷了，怎麼算都趕不上日子。秦的法令，誤了期限，全部要斬。屯長陳勝、吳廣兩個人，這幾天常湊在一起說話。前兩天有人買魚回來煮，在魚肚子裡找到一塊帛，上面寫著「陳勝王」。你教我的那種棋，我擺了一盤，附在後面。",
    b:"解開了吧？小兵先頂上去，後面的俥才殺得進來。那天吳廣故意說要逃走，押送的軍官氣得打他，軍官的劍滑出鞘來，吳廣一把搶過去把他殺了，陳勝也幫著殺了另一個。陳勝對大家說：「王侯將相寧有種乎！」大家都說聽他的。我們打下大澤鄉，一路打過去，到陳縣的時候，已經有好幾萬人了。",
    enA:"A-Shi, one of 900 conscripts sent to guard the frontier at Yuyang, writes from Dazexiang (209 BC): heavy rain washed out the roads, they would arrive late, and under Qin law that meant death. A cloth reading \"Chen Sheng shall be king\" turned up inside a fish. He has attached a puzzle.",
    enB:"Wu Guang provoked the escorting officers, seized a sword and killed one; Chen Sheng killed the other. Chen Sheng asked whether kings and generals were born to it, and the men followed him. By the time they reached Chen they were tens of thousands. The pawn goes first; the rest follow."},
  han:{from:"阿祿",fromEn:"A-Lu",who:"韓信手下的輕騎",src:"虛構",
    ref:"寄信的輕騎阿祿是虛構的人物；井陘之戰的經過照《史記．淮陰侯列傳》。",
    refEn:"A-Lu is fictional; the battle follows the Records of the Grand Historian (Biography of Han Xin).",
    battle:"井陘之戰",year:"前 204 年",battleEn:"Battle of Jingxing",yearEn:"204 BC",lesson:"調虎離山",tags:["棄子","一子攻雙"],pz:"sq077c8",
    why:"《適情雅趣》〈雙蝶翻風〉後段，三步連將殺：先捨一俥，把對方的車引到四路，再用另一俥吃掉它將死。井陘之戰韓信故意丟下旗鼓，把趙軍引出營，再奪空營；題目標籤有棄子、一子攻雙，對上 battles.json「調虎離山」的第一組。難度 3。",
    a:"旅人，見字如面。我是韓將軍手下的輕騎阿祿。半夜傳令，將軍挑了兩千騎，每人發一面漢軍的紅旗，從小路上山，躲著盯住趙軍的營。將軍交代：趙軍看見我們退，一定全營出來追，那時就衝進去，拔掉趙旗，插上我們的紅旗。將軍還說：「今日破趙會食。」將領們都不信，只應了聲好。你教我的那種棋，我照這一仗擺了一盤，附在後面。",
    b:"解開了吧？先捨一子，把守營的引出來。天亮前，一萬人出井陘口，背著河水擺陣，趙軍望見哈哈大笑。將軍打了一陣，故意丟下旗鼓退到河邊，趙軍果然整營出來搶。我們兩千騎趁機衝進空營，拔掉趙旗，插上兩千面紅旗。趙軍回頭一看，以為趙王和將領都被抓了，陣腳就亂了。將軍那句話，我到今天還記得。",
    enA:"A Han cavalryman writes about the night before the Battle of Jingxing (204 BC): Han Xin sent 2,000 riders, each carrying a red Han banner, to hide in the hills and wait for the Zhao army to leave its camp. He has attached a puzzle.",
    enB:"At dawn Han Xin fought, then dropped his flags and drums and fell back to the river. Zhao emptied its camp to chase him; the hidden riders took the camp and raised 2,000 red banners, and the Zhao army broke. Lure the defender away first."},
  sanguo:{from:"闞澤",fromEn:"Kan Ze",who:"《三國演義》裡的闞澤",src:"演義／小說",
    ref:"《三國演義》第四十七、四十九回，是小說，不是正史。正史《三國志．吳書．周瑜傳》只寫黃蓋先寫信給曹操假裝投降，又看出曹軍的船「首尾相接」，可以火攻；闞澤送投降書、龐統獻連環計，都是小說寫的。",
    refEn:"From the novel Romance of the Three Kingdoms (chapters 47 and 49), not official history. The Records of the Three Kingdoms (Biography of Zhou Yu) records Huang Gai's false surrender letter and fire attack, but not Kan Ze's mission or Pang Tong's chain plan.",
    battle:"赤壁之戰",year:"208 年",battleEn:"Battle of Red Cliffs",yearEn:"208",lesson:"連在一起的子，一破全垮",tags:["一子攻雙","連將"],pz:"lk137c6",
    why:"《爛柯神機》〈巧用連環〉後段，三步連將殺：俥兵連著將軍，最後兵吃馬、炮在後面撐住將死。題名就叫「巧用連環」，對上演義的連環計；題目標籤有一子攻雙、連將，對上 battles.json「連在一起的子，一破全垮」的第一組。難度 3。",
    a:"旅人：我是闞澤，字德潤。黃公覆要假裝投降曹操，我替他把投降書送進曹營。曹丞相看完大怒，喝令推出去斬了，我卻仰天大笑，他反倒停下來問我笑什麼。過了些日子，龐士元也進了曹營，勸丞相用鐵環把戰船一排排連起來，說這樣北方兵坐船就不暈了。你教我的那種棋，我照這件事擺了一盤，附在後面。",
    b:"解開了吧？船連在一起，一處破，整排都完。到了約好的那天，黃公覆帶著火船，船上裝滿乾柴、澆了油，假裝來投降，靠近曹營才點火。曹軍的戰船被鐵環鎖在一起，想散也散不開，一艘燒著一艘。這就是龐士元那條連環計：先讓對方自己把船連起來，再放一把火。",
    enA:"Kan Ze, as told in the novel Romance of the Three Kingdoms, writes that he carried Huang Gai's false surrender letter to Cao Cao, and that Pang Tong later talked Cao Cao into chaining his warships together. He has attached a puzzle.",
    enB:"Huang Gai's fire ships came as if to surrender, then were set alight. Chained together, Cao Cao's ships could not scatter and burned one after another. In the novel this is Pang Tong's chain plan: get the enemy to link up, then strike once."},
  song:{from:"岳家軍步卒",fromEn:"A soldier of Yue Fei's army",who:"岳家軍的步卒",src:"虛構",
    ref:"寄信的步卒是虛構的人物；郾城之戰、兀朮的話、「直抵黃龍府」照《宋史．岳飛傳》。附的殘局〈直搗黃龍〉是古譜《爛柯神機》的題名。",
    refEn:"The soldier is fictional; the battle, Wuzhu's words and the vow to reach Huanglong follow the History of Song (Biography of Yue Fei). The puzzle title comes from the old manual Lanke Shenji.",
    battle:"郾城之戰",year:"1140 年",battleEn:"Battle of Yancheng",yearEn:"1140",lesson:"專攻弱點、小兵破大子",tags:["兵卒","殺棋"],pz:"lk241",
    why:"《爛柯神機》〈直搗黃龍〉，三步連將殺：第一步就捨兵，最後兵吃士將死（殺法「小兵擒王」）。郾城之戰岳飛叫步卒專砍馬腳、以步破騎；題目標籤有兵卒、殺棋，對上 battles.json「專攻弱點、小兵破大子」的第一組，題名又正好是「直搗黃龍」。難度 4。",
    a:"旅人：我是岳家軍的一名步卒，拿的是麻札刀。金兵的騎兵披著重甲衝過來，官軍以前常常擋不住。這回在郾城，岳將軍交代我們：拿著麻札刀衝進馬陣裡，不要抬頭看，只管砍馬腳。小兵對大馬，聽起來像去送死。你教我的那幾招殘局，營裡沒事時我常擺；這一盤也是小兵打頭陣，附在後面，你解解看。",
    b:"解開了吧？第一步就要捨得兵。那天我們低著頭往馬陣裡鑽，只管砍馬腳，大家一起往前殺，金軍大敗。聽說金軍主帥兀朮大哭，說起兵以來都靠這支騎兵打勝仗，這下全完了。後來將軍對大家說：「直抵黃龍府！」這句話，我這輩子都記得。",
    enA:"A foot soldier in Yue Fei's army writes from Yancheng (1140): Yue Fei ordered the infantry to charge the armored Jin cavalry with long blades, not look up, and strike only at the horses' legs. He has attached a puzzle.",
    enB:"The Jin cavalry was routed, and their commander Wuzhu wept that the force behind all his victories was finished. Later Yue Fei vowed to his men that they would march all the way to Huanglong. Give up a pawn first; the small piece takes the king."},
  tang:{from:"阿松",fromEn:"A-Song",who:"李愬手下的步卒",src:"虛構",
    ref:"寄信的步卒阿松是虛構的人物；雪夜入蔡州的經過照《資治通鑑》卷二百四十〈唐紀五十六〉。",
    refEn:"A-Song is fictional; the night march follows the Comprehensive Mirror to Aid in Government (chapter 240, Tang Annals 56).",
    battle:"李愬雪夜入蔡州",year:"817 年",battleEn:"Li Su's Snowy Night Raid on Caizhou",yearEn:"817",lesson:"避實擊虛、直攻中宮",tags:["一子攻雙"],pz:"lk204c6",
    why:"《爛柯神機》〈雪夜擒濟〉後段，三步殺：第一步帥六平五不將軍，先悄悄堵住黑將的退路；再用俥將軍，黑馬回來擋，兵吃掉馬將死（殺法「小兵擒王」）。李愬趁雪夜繞過淮西的重兵，直接打進蔡州捉吳元濟；題目標籤有一子攻雙，對上 battles.json「避實擊虛、直攻中宮」的第四組；題名〈雪夜擒濟〉看起來就是說李愬雪夜擒吳元濟（古譜沒寫明，是我們的推測）。難度 4.5。",
    a:"旅人，見字如面。我是李愬將軍手下的步卒阿松。那天風雪很大，將軍下令出發，誰也不知道要去哪裡，將軍只說：「往東走！」走了六十里，夜裡到張柴村，把守村的兵都殺了。歇了一會兒又出發，將領們問去哪裡，將軍說：「進蔡州，捉吳元濟！」將領們聽了，臉色都變了。你教我的那種棋，我照這一夜擺了一盤，附在後面。",
    b:"解開了吧？帥先悄悄站好，最後一擊直取中宮。那夜雪越下越大，又走了七十里才到蔡州城下。城邊有個養鵝鴨的池子，將軍叫人去打鵝鴨，用叫聲蓋住行軍的聲音。前鋒在城牆上挖坑爬上去，守門的兵還在睡，全殺了，只留下打更的，叫他照常打更。城門一開，大軍就進城了。有人去報吳元濟，他還躺著，笑說只是幾個囚犯作亂。",
    enA:"A-Song, a foot soldier under Li Su, writes about a night of heavy snow in 817: no one knew where they were going until, past Zhangchai village, Li Su told his officers they would take Caizhou and capture Wu Yuanji. The officers went pale. He has attached a puzzle.",
    enB:"After seventy more li they reached Caizhou. Li Su had the geese and ducks of a nearby pond stirred up to cover the noise. The vanguard climbed the wall, the sleeping gate guards were killed and the night watchman kept beating his clapper as usual. Wu Yuanji, told of it in bed, laughed it off. Set the trap quietly, then strike the palace."}};

/* ---------- 存檔 ---------- */
const ylNum=x=>{const n=Number(x);return Number.isFinite(n)&&n>0?n:0};
/* 舊存檔沒有這個鍵、或內容壞掉：當作一封都還沒收到 */
function ylAll(){let o=null;try{o=store.get("ylLetter",null)}catch(e){}const R={};if(!o||typeof o!=="object"||Array.isArray(o))return R;
  for(const k of YL_ORDER){const x=o[k];if(x&&typeof x==="object"&&ylNum(x.g))R[k]={g:ylNum(x.g),s:ylNum(x.s),r:ylNum(x.r)}}return R}
const ylSave=A=>{try{store.set("ylLetter",A)}catch(e){}};
const ylGot=k=>!!ylAll()[k];
const ylDone=k=>{const x=ylAll()[k];return!!(x&&x.s)};
const ylGotN=()=>Object.keys(ylAll()).length;
/* 到 k 那一朝的驛站：那一朝有信、還沒收過才收；回傳 true＝這次新收到 */
function ylArrive(k){if(!YL_LETTERS[k])return false;const A=ylAll();if(A[k])return false;A[k]={g:Date.now(),s:0};ylSave(A);return true}
/* 不看答案解開（07c finish 在看答案時不呼叫 mark）：記解開時間；已經解開過就不改 */
/* 讀過下半封：在下半封小窗按「收好」或「信匣」才算（12/2 #401 預驗：驛站掉寶 innDrop 會把自動打開的信換掉，不能一打開就算讀完） */
function ylRead(k){const A=ylAll();if(!A[k]||!A[k].s||A[k].r)return;A[k].r=Date.now();ylSave(A)}
function ylMark(k){const A=ylAll();if(!A[k])return{first:false};const first=!A[k].s;if(first){A[k].s=Date.now();ylSave(A)}return{first}}

/* ---------- 信的內容 ---------- */
const ylXqNote=k=>{const t=typeof ERA_PRE_XQ!=="undefined"&&ERA_PRE_XQ[k];if(!t)return"";
  return`<p class="muted yl-xq" style="font-size:13px;margin:0 0 10px">${ylEsc(ylL(`📜 信裡的棋，是你帶去教給${typeof eraLabel==="function"?eraLabel(k):k}人的今天的象棋；${typeof eraLabel==="function"?eraLabel(k):k}當時的人玩的是${t}。`,"📜 The chess in this letter is today's xiangqi, which you brought and taught; people of that era played older board games."))}</p>`};
const ylSrcTag=L=>ylL(L.src,({"史實":"History","演義／小說":"Novel","虛構":"Fiction"})[L.src]||L.src);
/* 一封信的畫面：收到才有；解開了才有下半封 */
function ylLetterHTML(k){const L=YL_LETTERS[k];if(!L||!ylGot(k))return"";const open=ylDone(k),en=ylEn();
  const half=t=>en?`<div class="gd-mail"><span class="muted" style="font-size:12px">English summary</span>\n${ylEsc(t)}</div>`:`<div class="gd-mail">${ylEsc(t)}</div>`;
  const pz=`<p class="muted" style="font-size:13px;margin:0 0 8px">♟ ${ylEsc(ylL(`附的殘局：${L.battle}（${L.year}）的道理「${L.lesson}」`,`Attached puzzle: a lesson from the ${L.battleEn} (${L.yearEn})`))}</p>`;
  return`<div class="yl-letter" data-yl="${k}">${ylXqNote(k)}${half(en?L.enA:L.a)}${open?half(en?L.enB:L.b):`${pz}<button class="btn" id="ylGo" style="width:100%" aria-label="${ylEsc(ylL("解開附的殘局，讀下半封","Solve the attached puzzle to read the rest"))}">${ylEsc(ylL("♟ 解開附的殘局，讀下半封","♟ Solve the puzzle to read the rest"))}</button>`}
    <p class="muted yl-ref" style="font-size:12px;line-height:1.6;margin:10px 0 0">〔${ylEsc(ylSrcTag(L))}〕${ylEsc(ylL(L.ref,L.refEn))}</p></div>`}
/* 打開一封信 */
function ylOpen(k,after){const L=YL_LETTERS[k];if(!L||!ylGot(k)||typeof sheet!=="function")return;
  sheet(ylL(`📮 ${L.from}寄自${ylEra(k)}的信`,`📮 A letter from ${ylEra(k)}`),b=>{b.innerHTML=ylLetterHTML(k)+`<div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost" id="ylBox" style="flex:1">${ylEsc(ylL(`📜 信匣（已收 ${ylGotN()}／${YL_ORDER.length}）`,`📜 Letter box (${ylGotN()}/${YL_ORDER.length})`))}</button><button class="btn" id="ylOk" style="flex:1">${ylEsc(ylL("收好","Keep it"))}</button></div>`;
    const g=b.querySelector("#ylGo");if(g)g.onclick=()=>{if(typeof vibrate==="function")vibrate(5);if(typeof closeSheet==="function")closeSheet();location.hash="#/canju/yl/"+k};
    b.querySelector("#ylBox").onclick=()=>{if(ylDone(k)){ylRead(k);if(ylPend===k)ylPend=""}if(typeof closeSheet==="function")closeSheet();setTimeout(ylBox,260)};
    b.querySelector("#ylOk").onclick=()=>{if(ylDone(k)){ylRead(k);if(ylPend===k)ylPend=""}if(typeof closeSheet==="function")closeSheet();if(after)setTimeout(after,260)}})}
/* 信匣：收到的信、哪封還沒讀完；還沒收到的只寫要去哪一朝的驛站 */
function ylRowsHTML(only){const A=ylAll();return YL_ORDER.filter(k=>!only||k===only).map(k=>{const L=YL_LETTERS[k],x=A[k];
  if(!x)return only?"":`<div class="item" style="opacity:.5"><span class="lb">？</span><span class="tx"><b>${ylEsc(ylL(`寄自${ylEra(k)}的信`,`A letter from ${ylEra(k)}`))}</b><span>${ylEsc(ylL(`到${ylEra(k)}的驛站才收得到`,`Arrives at the inn of ${ylEra(k)}`))}</span></span></div>`;
  return`<button class="item" data-ylo="${k}"><span class="lb" style="font-size:22px">${x.s?"📜":"💌"}</span><span class="tx"><b>${ylEsc(ylL(`${L.from}的信・寄自${ylEra(k)}`,`${L.fromEn}, from ${ylEra(k)}`))}</b><span>${ylEsc(x.s&&x.r?ylL("讀完了","Read"):x.s?ylL("下半封解開了：點這裡讀","Second half unlocked: tap to read"):ylL("下半封還沒讀：要解附的殘局","Second half unread: solve the puzzle"))}</span></span><span class="muted">›</span></button>`}).join("")}
function ylBind(box,after){box.querySelectorAll("[data-ylo]").forEach(y=>y.onclick=()=>{if(typeof vibrate==="function")vibrate(5);const k=y.dataset.ylo;if(typeof closeSheet==="function")closeSheet();setTimeout(()=>ylOpen(k,after),260)});
  box.querySelectorAll("[data-ylbox]").forEach(y=>y.onclick=()=>{if(typeof vibrate==="function")vibrate(5);if(typeof closeSheet==="function")closeSheet();setTimeout(ylBox,260)})}
function ylBox(){if(typeof sheet!=="function")return;const n=ylGotN(),N=YL_ORDER.length;
  sheet(ylL(`📜 信匣（已收 ${n}／${N}）`,`📜 Letter box (${n}/${N})`),b=>{b.innerHTML=`<p class="muted" style="font-size:13px;line-height:1.7;margin:0 0 8px">${ylEsc(ylL("到那一朝的驛站，就會收到那一朝寄來的信。每封信附一題殘局，不看答案解開，才讀得到下半封。","Each era's inn holds a letter. Every letter comes with a puzzle; solve it without viewing the answer to read the second half."))}</p><div class="items" style="padding:0">${ylRowsHTML()}</div>`;ylBind(b)})}
/* 驛站清單、信箱小窗裡的一段：這一朝的信（收到才有）＋信匣 */
function ylSecHTML(k){const one=k&&k!=="classic"?ylRowsHTML(k):"",n=ylGotN(),N=YL_ORDER.length;
  return`<div class="sec-t">${ylEsc(ylL("📮 附殘局的信","📮 Letters with puzzles"))}</div><div class="items" style="padding:0;margin:0 0 8px">${one}<button class="item" data-ylbox="1" aria-label="${ylEsc(ylL(`信匣，已收 ${n} 封，共 ${N} 封`,`Letter box, ${n} of ${N} received`))}"><span class="lb" style="font-size:22px">📜</span><span class="tx"><b>${ylEsc(ylL(`信匣（已收 ${n}／${N}）`,`Letter box (${n}/${N})`))}</b><span>${ylEsc(ylL("每朝一封，收進來就一直留著","One per era, kept for good"))}</span></span><span class="muted">›</span></button></div>`}

/* ---------- 驛站：收信、清單、自動打開解完的那封 ---------- */
let ylPend="";
function ylInn(v,k){const got=ylArrive(k);
  if(got&&typeof toast==="function")toast(ylL(`📮 收到一封寄自${ylEra(k)}的信，附了一題殘局（點「📮 這一朝的信」打開）`,`📮 A letter from ${ylEra(k)} arrived, with a puzzle attached (tap "📮 Letters")`));
  try{const pad=v&&v.querySelector&&v.querySelector(".pad");if(pad&&!pad.querySelector(".yl-inn")){const d=document.createElement("div");d.className="yl-inn";d.innerHTML=ylSecHTML(k);const gb=pad.querySelector("#gardenBox");if(gb)gb.before(d);else pad.append(d);ylBind(d)}
    const sp=YL_LETTERS[k]&&ylGot(k)&&!ylDone(k)&&v&&v.querySelector&&v.querySelector("#yzMail small");if(sp&&!sp.dataset.yl){sp.dataset.yl="1";sp.textContent+=ylL("・♟ 附殘局的信","\u00a0· ♟ puzzle letter")}}catch(e){}
  if(ylPend){const p=ylPend;if(ylGot(p))setTimeout(()=>ylOpen(p),500);else ylPend=""}   /* 讀過才清 ylPend：被掉寶換掉，下次進驛站還會再開 */
  return got}
/* 信箱小窗（yzMail 是同步畫的）：最上面補一段 */
function ylMailInject(k){const b=typeof document!=="undefined"&&document.querySelector("#sheet .sh-b");if(!b||b.querySelector(".yl-mail"))return;
  const d=document.createElement("div");d.className="yl-mail";d.innerHTML=ylSecHTML(k);b.prepend(d);ylBind(d)}

/* ---------- 殘局頁的外掛模式 #/canju/yl/<朝代> ---------- */
function ylXM(k){const back=()=>"#/journey/inn",L=YL_LETTERS[k];if(!L)return{err:ylL("找不到這封信。","Letter not found."),back};
  if(!ylGot(k))return{err:ylL(`這封信還沒收到：要先到${ylEra(k)}的驛站。`,`This letter hasn't arrived yet. Visit the inn of ${ylEra(k)} first.`),back};
  return{id:L.pz,rk:"cjRunYl",back,top:ylL("📮 信裡附的殘局","📮 The letter's puzzle"),icon:"📮",noXP:true,
    ans:ylL("看答案就不算解開，下半封還讀不到（可以再解一次），確定？","Viewing the answer doesn't count: the second half stays sealed (you can try again). Sure?"),
    head:P=>`<b>📮 ${ylEsc(ylL(`${L.from}的信附的殘局`,`${L.fromEn}'s puzzle`))}</b>・${typeof cjLv==="function"?cjLv(P.d):""}　<span class="muted">${typeof cjSrc==="function"?cjSrc(P):""}</span><div class="shp-psay">${ylEsc(ylL(`${L.battle}：${L.lesson}`,`${L.battleEn} (${L.yearEn})`))}</div>`,
    mark:()=>ylMark(k),
    done:(x,ans)=>ans||!ylDone(k)?`<p class="muted">${ylEsc(ylL("看了答案，下半封還讀不到；不看答案解開才算，可以再解一次。","You viewed the answer, so the second half stays sealed. Solve it without the answer to open it."))}</p>`:`<p>📜 ${ylEsc(ylL(`下半封拆開了，回驛站讀${L.from}的信。`,`The second half is open. Head back to the inn to read it.`))}</p>`,
    next:()=>{if(ylDone(k))ylPend=k;return back()},nextL:()=>ylDone(k)?ylL("回驛站讀下半封","Back to the inn to read it"):ylL("回驛站","Back to the inn")}}

/* ---------- 掛勾（都是包一層、只包一次，不改原函式） ---------- */
try{if(typeof yzInn==="function"&&!yzInn.yl){const f0=yzInn;yzInn=function(v,k){const r=f0.apply(this,arguments);try{ylInn(v,k)}catch(e){}return r};yzInn.yl=1}}catch(e){}
try{if(typeof yzMail==="function"&&!yzMail.yl){const m0=yzMail;yzMail=function(k){const r=m0.apply(this,arguments);try{ylMailInject(k)}catch(e){}return r};yzMail.yl=1}}catch(e){}
try{if(typeof cjXMode==="function"&&!cjXMode.yl){const x0=cjXMode;cjXMode=function(id){const m=/^yl\/(\w+)$/.exec(String(id||""));if(m)return ylXM(m[1]);return x0.apply(this,arguments)};cjXMode.yl=1}}catch(e){}
