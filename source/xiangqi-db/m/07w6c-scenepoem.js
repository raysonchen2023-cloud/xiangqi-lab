/* ================= 🌙 場景物件・當代詩詞（開發者需求 hspx 第 1034 列）=================
   「場景圖裡沒有說明的物件（例如月亮），讓玩家點選後出現『當代詩人』的作品；每次按都換一位詩人對月亮的詩詞。」
   跟 07w6 的 sci 說明卡不同：sci 跳的是物件白話說明，這裡跳的是「詩詞卡」（詩題、詩人（朝代）、全文、出處，『再一首』換下一首）。
   做法：在滿版圖的座標框（.shp-page.cq）上，依登記的熱區（POEM_REG）疊一顆透明按鈕（真的 <button>，不是圖上判點），
     所以：螢幕報讀模式可聚焦、可朗讀（有 aria-label）；07w 走路與 07w6 的 sci 都不受影響（它們只認圖本身的點選，排除按鈕）。
   朝代＝看圖網址：home_<朝>_<季>_night＝該朝；無朝代前綴（home_<季>_night）＝宋（原圖）；home_classic_*_night＝經典世界（跨朝代 classic 池）。
     唐場景的月亮出唐詩、宋出宋人，先秦／戰國用《詩經》《楚辭》……照「當代」挑。白天無月，只認 _night。
   詩詞逐字查證於維基文庫，資料在 data/poems/poems.json（原始檔 xiangqi-db/art/poems/poems.json，build-site 會複製到 site/data）。
   不在畫面加任何常駐小字（開發者規定：場景入口不加小字）；月亮能不能點，靠玩家自己發現（跟 sci 物件一樣沒有常駐標示）。
   開關 SCENE_POEM_ON；座標一律原圖 768×1376 像素。 */
const SCENE_POEM_ON = true;
const SPM_ERAS = ["qin","han","sanguo","weijin","nanbei","sui","tang","wudai","song","yuan","ming","qing"];
/* 詩詞資料（lazy 載入一次） */
let SPM_P = null;
const spmData = () => SPM_P || (SPM_P = fetch("data/poems/poems.json").then(r => r.ok ? r.json() : null).catch(() => { SPM_P = null; return null; }));
/* 看圖網址判朝代：回傳 classic / 某朝 / "song"（原圖）；不是首頁夜景就回 null */
/* 12/19 首頁畫風：夜景詩句（spmEra）寫實模式刻意關閉，開發者 12/19 選單決定（「入夜色調照開，其他先關」），座標照水墨圖；正則只認 data/homemap/，不認 data/homemap-real/（07z hmDir），測試 test-home-art-toggle-1219.js 釘住 */
function spmEra(src) {
  src = String(src || "");
  if (!/\/homemap\/home[\w]*_night\.webp/.test(src)) return null;
  const m = src.match(/\/homemap\/home(?:_(classic|qin|han|sanguo|weijin|nanbei|sui|tang|wudai|song|yuan|ming|qing))?(?:_(?:spring|summer|autumn|winter))?(?:_(?:dawn|dusk))?_night\.webp/);
  if (!m) return null;
  return m[1] || "song";
}
/* 登記：哪張圖、哪個物件、熱區形狀（圓 [x,y,r] 或多邊形）。座標原圖 768×1376 像素 */
/* 12/19 首頁畫風：首頁夜景詩句熱區（下面第一條）寫實模式刻意關閉，開發者 12/19 選單決定（「入夜色調照開，其他先關」），座標照水墨圖；正則只認 data/homemap/，不認 data/homemap-real/（07z hmDir），測試 test-home-art-toggle-1219.js 釘住 */
const POEM_REG = [
  { re: /\/homemap\/home[\w]*_night\.webp/, img: ".shp-page.cq>img", items: [
    { obj: "moon", shape: [208, 66, 62] }
  ] }
];
/* 這個物件在這一朝有沒有詩（池長度 ≥ 1 才登記按鈕；資料保證每池 ≥ 3 首） */
function spmPool(J, obj, era) {
  const P = J && J.poems && J.poems[obj];
  return (P && P[era]) || null;
}
/* aria-label：月亮：聽一首唐詩 */
/* 11/17 第 28 輪 Y5（測試員 D）：英文介面入夜後月亮熱區的 aria-label／title 是中文「月亮：聽一首歷代詩」（資料 poems.json 的範本組的，兩份字典都沒有）→
   英文時熱區名稱、詩卡的標頭、出處、按鈕都用英文（詩本身是中文原文，照舊；詩人、書名是專有名詞照原文） */
const SPM_EN = { obj: { moon: "Moon" }, era: { qin: "pre-Qin", han: "Han", sanguo: "Three Kingdoms", weijin: "Wei-Jin", nanbei: "Northern and Southern Dynasties", sui: "Sui", tang: "Tang", wudai: "Five Dynasties", song: "Song", yuan: "Yuan", ming: "Ming", qing: "Qing" } };
/* 12/08 W360 長篇英文（開發者 12/07 選單「我翻成英文，分批開 PR」：古詩原文保留中文、加英文大意）：英文介面的詩卡，詩題、全文照中文原文（data-noi18n 不讓字典逐段換），
   後面加英文詩題、作者、朝代、出處和一兩句白話大意。對照表照 poems.json 的「詩題|作者」，沒登記的照舊只顯示原文 */
const SPM_POEM_EN = {
  "月出|《詩經·陳風》":{t:"The Moon Rises",p:"Book of Songs, Airs of Chen",d:"Pre-Qin",s:"Book of Songs, Airs of Chen, \"The Moon Rises\" (three stanzas; this is the first)",g:"The moon rises so bright, and the lovely one is so fair; graceful and slender, she leaves my heart aching. This is the first of the poem's three stanzas."},
  "天問|屈原":{t:"Heavenly Questions",p:"Qu Yuan",d:"Pre-Qin (Warring States)",s:"Songs of Chu, \"Heavenly Questions\"",g:"What power does the \"night light\" have, that after dying it is born again? And what does it gain by keeping a hare in its belly? Two of the poem's questions about the moon: the \"night light\" is the moon, and the hare is the toad and hare said to live in it."},
  "天保|《詩經·小雅》":{t:"Heaven Protects",p:"Book of Songs, Minor Odes",d:"Pre-Qin",s:"Book of Songs, Minor Odes, \"Heaven Protects\"",g:"May you be like the moon growing full, like the sun rising, long-lived as the Southern Mountains, never failing, never falling. Four lines of blessing that use the waxing moon as an image of growing fullness."},
  "明月何皎皎|《古詩十九首》（佚名）":{t:"How Bright the Moon Shines",p:"Nineteen Old Poems (anonymous)",d:"Han",s:"Nineteen Old Poems (Wen Xuan, Volume 29)",g:"The bright moon shines so clear on the silk curtains of my bed. Too troubled to sleep, I throw on my robe and pace back and forth. These are the first four of the poem's ten lines."},
  "怨歌行|班婕妤":{t:"Song of Resentment",p:"Ban Jieyu",d:"Han",s:"\"Song of Resentment\" (also titled \"The Round Fan\"; Wen Xuan, Volume 27)",g:"Freshly cut fine white silk from Qi, pure as frost and snow, is made into a fan of joined happiness, round like the bright moon. The first four of ten lines, likening a round fan to the full moon."},
  "明月皎夜光|《古詩十九首》（佚名）":{t:"The Bright Moon Lights the Night",p:"Nineteen Old Poems (anonymous)",d:"Han",s:"Nineteen Old Poems (Wen Xuan, Volume 29)",g:"The bright moon shines white in the night, and crickets chirp by the east wall. The Jade Balance star of the Dipper points to early winter, and the stars are clear and countless. The first four lines."},
  "短歌行|曹操":{t:"A Short Song",p:"Cao Cao",d:"Three Kingdoms (Wei)",s:"\"A Short Song\" (\"Facing Wine, Let Us Sing\")",g:"The moon is bright and the stars are few; crows and magpies fly south. They circle the tree three times: on which branch can they rest? An excerpt; one version reads \"no branch to rest on.\""},
  "七哀詩|曹植":{t:"Seven Sorrows",p:"Cao Zhi",d:"Three Kingdoms (Wei)",s:"\"Seven Sorrows\" (Wen Xuan, Volume 23)",g:"The bright moon shines on a tall tower, its flowing light lingering. Up there is a sorrowful wife, sighing with grief that never ends. The opening four lines."},
  "燕歌行|曹丕":{t:"Song of Yan",p:"Cao Pi",d:"Three Kingdoms (Wei)",s:"\"Song of Yan\" (\"The Autumn Wind Blows Bleak and Cool\")",g:"The bright moon shines white on my bed; the Milky Way flows west, and the night is far from over. Two lines from one of the earliest surviving complete poems in seven-character lines."},
  "雜詩|陶淵明":{t:"Miscellaneous Poem",p:"Tao Yuanming",d:"Wei-Jin (Eastern Jin)",s:"Miscellaneous Poems, No. 2",g:"The white sun sinks behind the western slopes, and the pale moon rises over the eastern ridge. Its light reaches ten thousand miles, vast and bright across the sky. The first four lines."},
  "詠懷詩|阮籍":{t:"Poems of My Heart",p:"Ruan Ji",d:"Wei-Jin (late Wei, Three Kingdoms)",s:"Poems of My Heart, No. 1 (Wen Xuan, Volume 23)",g:"At midnight I cannot sleep, so I sit up and play my qin. The bright moon shines through the thin curtain, and a cool breeze blows on my collar. The first four lines."},
  "歸園田居|陶淵明":{t:"Returning to Live in the Country",p:"Tao Yuanming",d:"Wei-Jin (Eastern Jin)",s:"Returning to Live in the Country, No. 3",g:"I plant beans below the southern hill; the weeds are thick and the bean sprouts few. I rise at dawn to clear the weeds, and come home under the moon with my hoe on my shoulder. The first four lines."},
  "月賦|謝莊":{t:"Rhapsody on the Moon",p:"Xie Zhuang",d:"Northern and Southern Dynasties (Liu Song)",s:"\"Rhapsody on the Moon\" (Wen Xuan, Volume 13)",g:"My fair one has gone far away, and no word comes; a thousand miles apart, we share the same bright moon. Two lines from the song at the end of the rhapsody."},
  "望新月示同羈|何遜":{t:"Watching the New Moon, for My Fellow Travelers",p:"He Xun",d:"Northern and Southern Dynasties (Liang)",s:"\"Watching the New Moon, for My Fellow Travelers\"",g:"Spending my first night on the long Huai River, I see a broken mirror shine out from the clouds. The opening two lines; the \"broken mirror\" is the new moon."},
  "關山月|徐陵":{t:"Moon over the Mountain Passes",p:"Xu Ling",d:"Northern and Southern Dynasties (Chen)",s:"\"Moon over the Mountain Passes\"",g:"Under the full moon of the fifteenth over the mountain passes, the traveler longs for the plains of Qinchuan. The opening two lines; the \"three-five moon\" in the original is the full moon on the fifteenth."},
  "靜夜思|李白":{t:"Quiet Night Thoughts",p:"Li Bai",d:"Tang",s:"\"Quiet Night Thoughts\" (Three Hundred Tang Poems)",g:"Bright moonlight before my bed: I wonder if it is frost on the ground. I raise my head to gaze at the bright moon, then lower it and think of home. This is the popular Three Hundred Tang Poems version; the Complete Tang Poems and Li Bai's collected works read \"I look at the moonlight\" and \"gaze at the mountain moon.\""},
  "月夜|杜甫":{t:"Moonlit Night",p:"Du Fu",d:"Tang",s:"\"Moonlit Night\"",g:"Tonight, my wife watches the moon over Fuzhou alone in her room. Far away, I feel for my little children, too young to understand why she misses Chang'an. The first four of eight lines."},
  "望月懷遠|張九齡":{t:"Gazing at the Moon, Thinking of One Far Away",p:"Zhang Jiuling",d:"Tang",s:"\"Gazing at the Moon, Thinking of One Far Away\"",g:"A bright moon rises over the sea; at the ends of the earth, we share this moment. Lovers resent the long night and lie awake all night, longing for each other. The first four of eight lines."},
  "虞美人|李煜":{t:"Yu Meiren (The Beautiful Lady Yu)",p:"Li Yu",d:"Five Dynasties (Southern Tang)",s:"\"Yu Meiren\" (\"Spring Flowers and Autumn Moon, When Will They End\")",g:"Spring flowers and autumn moons, when will they end? How much of the past still lingers? Last night the east wind blew through my small tower again; I cannot bear to look back at my lost homeland in the bright moonlight. The four lines of the first stanza."},
  "菩薩蠻|韋莊":{t:"Pusa Man (Bodhisattva Barbarian)",p:"Wei Zhuang",d:"Five Dynasties (Former Shu; moved from Tang to Shu)",s:"\"Pusa Man,\" No. 2 (\"Everyone Says the South Is Fine\")",g:"The girl by the wine stove is lovely as the moon, her white wrists like frost and snow. Two lines from the second stanza, comparing a person to the moon."},
  "相見歡|李煜":{t:"Xiangjian Huan (Joy of Meeting)",p:"Li Yu",d:"Five Dynasties (Southern Tang)",s:"\"Xiangjian Huan\" (also titled \"Wu Ye Ti\")",g:"Silent and alone, I climb the west tower; the moon is like a hook. In the lonely, deep courtyard of parasol trees, the clear autumn is locked in. The first stanza."},
  "水調歌頭|蘇軾":{t:"Shui Diao Ge Tou (Prelude to Water Melody)",p:"Su Shi",d:"Song (Northern Song)",s:"\"Shui Diao Ge Tou: Mid-Autumn of the Bingchen Year\"",g:"When did the bright moon first appear? Cup in hand, I ask the blue sky. I wonder what year it is tonight in the palaces of heaven. The opening of the first stanza."},
  "泊船瓜洲|王安石":{t:"Mooring at Guazhou",p:"Wang Anshi",d:"Song (Northern Song)",s:"\"Mooring at Guazhou\"",g:"Jingkou and Guazhou lie just one stretch of water apart, and Zhong Mountain is only a few hills away. The spring wind has turned the river's south bank green again; when will the bright moon light my way home? This follows the popular version. The Wang Linchuan Collection reads \"the spring wind turns the south bank green on its own\"; \"green again\" is the best-known variant (Hong Mai's Rongzhai Essays, Continued records Wang Anshi's search for the right word)."},
  "一剪梅|李清照":{t:"Yi Jian Mei (A Spray of Plum Blossoms)",p:"Li Qingzhao",d:"Song (between Northern and Southern Song)",s:"\"Yi Jian Mei: Red Lotus Fragrance Fades, the Jade Mat Turns Cool in Autumn\"",g:"Who will send me a letter from among the clouds? When the wild geese fly back in formation, moonlight fills the west tower. The last three lines of the first stanza."},
  "蝶戀花|納蘭性德":{t:"Die Lian Hua (Butterflies Love Flowers)",p:"Nalan Xingde",d:"Qing",s:"\"Die Lian Hua\" (\"Most Pitiable Is the Toiling Moon in the Sky\")",g:"Most pitiable is the toiling moon in the sky: round as a ring for one night, then a broken jade ring every night after. Three lines from the first stanza."},
  "舟夜書所見|查慎行":{t:"What I Saw from a Boat at Night",p:"Zha Shenxing",d:"Qing",s:"\"What I Saw from a Boat at Night\" (Tashan Shichao)",g:"On a moonless night I see a fishing lamp, a lone light like a single firefly. A soft breeze stirs up ripples, scattering it into stars all over the river. The whole poem."},
  "口號一絕（中秋詠月）|曹雪芹":{t:"Impromptu Quatrain (On the Mid-Autumn Moon)",p:"Cao Xueqin",d:"Qing",s:"Dream of the Red Chamber, Chapter 1 (Jia Yucun's impromptu quatrain at Mid-Autumn)",g:"On the fifteenth the moon grows full, its clear light filling the jade railings. As soon as the moon is lifted into the sky, everyone in the world looks up to see it. Recited by Jia Yucun, a character in the novel; the author is Cao Xueqin."},
  "靜夜思|李白":{t:"Quiet Night Thoughts",p:"Li Bai",d:"Tang",s:"\"Quiet Night Thoughts\" (Three Hundred Tang Poems)",g:"Bright moonlight before my bed: I wonder if it is frost on the ground. I raise my head to gaze at the bright moon, then lower it and think of home."},
  "水調歌頭|蘇軾":{t:"Shui Diao Ge Tou (Prelude to Water Melody)",p:"Su Shi",d:"Song (Northern Song)",s:"\"Shui Diao Ge Tou: Mid-Autumn of the Bingchen Year\"",g:"People have sorrow and joy, parting and reunion; the moon is dim or bright, full or waning. Since ancient times, this has never been perfect. I only wish we may live long and share the lovely moon though a thousand miles apart. The closing lines of the second stanza."},
  "月出|《詩經·陳風》":{t:"The Moon Rises",p:"Book of Songs, Airs of Chen",d:"Pre-Qin",s:"Book of Songs, Airs of Chen, \"The Moon Rises\" (first stanza)",g:"The moon rises so bright, and the lovely one is so fair; graceful and slender, she leaves my heart aching. One of the earliest famous surviving poems about the moon."},
  "望月懷遠|張九齡":{t:"Gazing at the Moon, Thinking of One Far Away",p:"Zhang Jiuling",d:"Tang",s:"\"Gazing at the Moon, Thinking of One Far Away\"",g:"A bright moon rises over the sea; at the ends of the earth, we share this moment. Lovers resent the long night and lie awake all night, longing for each other. The first four lines."},
  "相見歡|李煜":{t:"Xiangjian Huan (Joy of Meeting)",p:"Li Yu",d:"Five Dynasties (Southern Tang)",s:"\"Xiangjian Huan\" (also titled \"Wu Ye Ti\")",g:"Silent and alone, I climb the west tower; the moon is like a hook. In the lonely, deep courtyard of parasol trees, the clear autumn is locked in. The first stanza."},
};
function spmPoemEn(p) { const e = p && SPM_POEM_EN[p.title + "|" + p.poet]; return e && e.t && e.g ? e : null; }
function spmEn() { try { return typeof tmxEn === "function" && tmxEn(); } catch (e) { return false; } }
function spmNameEn(obj) { return SPM_EN.obj[obj] || String(obj || "").replace(/^./, c => c.toUpperCase()); }
function spmEraEn(era) { return era === "classic" || !SPM_EN.era[era] ? "" : SPM_EN.era[era]; }
function spmLabel(J, obj, era) {
  if (spmEn()) { const e = spmEraEn(era); return spmNameEn(obj) + ": hear " + (e ? "a " + e + " poem" : "a poem from the ages"); }
  const o = (J.objects || {})[obj] || {}, el = (J.eraLabel || {})[era] || "";
  const tpl = o.labelTpl || "{name}：聽一首{eraLabel}詩";
  return tpl.replace("{name}", o.name || obj).replace("{eraLabel}", el);
}
/* 輪播：每開一次換下一首，一輪（池長度）內不重複同一首；起點記在 store，重訪會換 */
function spmNext(obj, era, n) {
  if (n <= 0) return 0;
  const key = obj + "|" + era, G = store.get("spmIdx", {}) || {};
  const cur = (typeof G[key] === "number" && G[key] >= 0) ? G[key] : (Math.random() * n | 0);
  G[key] = (cur + 1) % n;
  store.set("spmIdx", G);
  return cur % n;
}
/* 詩詞卡：詩題、詩人（朝代）、全文、出處；『再一首』原地換下一首（不另開卡、不多推一筆歷史） */
function spmRender(body, J, obj, era) {
  const pool = spmPool(J, obj, era);
  const EN = spmEn();
  if (!pool || !pool.length) { body.textContent = EN ? "(No poems for this dynasty yet)" : "（這一朝暫時還沒有收詩）"; return; }
  const i = spmNext(obj, era, pool.length), p = pool[i];
  const nm = (J.objects[obj] || {}).name || obj, ne = spmNameEn(obj), ee = spmEraEn(era);
  if (typeof vibrate === "function") try { vibrate(5); } catch (e) {}
  const tail = p.excerpt ? (EN ? " (excerpt)" : "（節錄）") : "";
  const PE = EN ? spmPoemEn(p) : null;
  body.innerHTML =
    '<div class="muted" style="margin:-4px 0 10px">' + (EN ? esc(ne) + " · " + (ee ? esc(ee) + "-era poetry" : "poems through the ages") : esc(nm) + '・' + esc((J.eraLabel || {})[era] || "") + '當代詩詞') + '</div>' +
    (PE ? '<p style="font:700 17px/1.4 var(--serif,serif);margin:0 0 4px"><span data-noi18n>' + esc(p.title) + '</span> · ' + esc(PE.t) + '</p>' +
      '<p class="muted" style="margin:0 0 10px;font-size:13px">' + esc(PE.p) + ' (' + esc(PE.d) + ')' + esc(tail) + '</p>' +
      '<p data-noi18n style="line-height:2;margin:0 0 6px;font-size:17px">' + esc(p.text) + '</p>' +
      '<p style="margin:0 0 12px;font-size:14px;font-style:italic">' + esc(PE.g) + '</p>'
    : '<p style="font:700 17px/1.4 var(--serif,serif);margin:0 0 4px">' + esc(p.title) + '</p>' +
      '<p class="muted" style="margin:0 0 10px;font-size:13px">' + esc(p.poet) + '（' + esc(p.dynasty) + '）' + esc(tail) + '</p>' +
      '<p style="line-height:2;margin:0 0 12px;font-size:17px">' + esc(p.text) + '</p>') +
    '<p class="muted" style="margin:0 0 14px;font-size:13px">' + (EN ? "Source: " : "出處：") + esc(PE ? PE.s : p.source) +
      ' ・ <a href="' + esc(p.ref) + '" target="_blank" rel="noopener">' + (EN ? "Check the original" : "查證原文") + '</a></p>';
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn"; b.textContent = EN ? "🔁 Another poem" : "🔁 再一首";
  b.setAttribute("aria-label", EN ? "Another " + (ee ? ee + " " : "") + "poem about the " + ne.toLowerCase() : "再換一首" + ((J.eraLabel || {})[era] || "") + "詠" + esc(nm) + "的詩");
  b.onclick = e => { e.stopPropagation(); spmRender(body, J, obj, era); };
  body.append(b);
}
function spmShow(obj, era) {
  spmData().then(J => {
    if (!J || !spmPool(J, obj, era)) return;
    const nm = (J.objects[obj] || {}).name || obj;
    sheet("🌙 " + (spmEn() ? spmNameEn(obj) : nm), body => spmRender(body, J, obj, era));
  });
}
/* 在座標框上疊透明按鈕；一個框一個物件一顆。朝代變了（換停靠、換季）就更新 label 或移除（該朝沒詩時） */
function spmMount(P, I) {
  if (!SCENE_POEM_ON || !P || !I) return;
  const era = spmEra(I.getAttribute("src") || I.src || "");
  spmData().then(J => {
    if (!J) return;
    for (const R of POEM_REG) {
      if (!R.re.test(I.getAttribute("src") || I.src || "")) continue;
      for (const it of R.items) {
        const id = "spmBtn_" + it.obj;
        let btn = P.querySelector(":scope > ." + id);
        const has = era && !!spmPool(J, it.obj, era);
        if (!has) { if (btn) btn.remove(); continue; }
        if (!btn) {
          spmCss();
          btn = document.createElement("button");
          btn.type = "button"; btn.className = "spm-hot " + id;
          const s = it.shape, W = 768, H = 1376;
          if (typeof s[0] === "number" && s.length === 3) {
            btn.style.left = ((s[0] - s[2]) / W * 100) + "%";
            btn.style.top = ((s[1] - s[2]) / H * 100) + "%";
            btn.style.width = (s[2] * 2 / W * 100) + "%";
            btn.style.height = (s[2] * 2 / H * 100) + "%";
            btn.style.borderRadius = "50%";
          }
          btn.addEventListener("click", e => { e.stopPropagation(); const er = spmEra(I.getAttribute("src") || I.src || ""); if (er && spmPool(J, it.obj, er)) spmShow(it.obj, er); });
          P.append(btn);
        }
        btn.setAttribute("aria-label", spmLabel(J, it.obj, era));
        btn.title = spmLabel(J, it.obj, era);
      }
    }
  });
}
function spmCss() {
  if (document.getElementById("spmCss")) return;
  const s = document.createElement("style"); s.id = "spmCss";
  s.textContent = ".spm-hot{position:absolute;z-index:2;margin:0;padding:0;border:0;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".spm-hot:focus-visible{outline:2px solid rgba(255,224,150,.95);outline-offset:2px;border-radius:50%}";
  document.head.append(s);
}
/* 自動接：跟 07w6 的 sciAuto 一樣，畫面有變動就看一下（最多 0.4 秒一次），各頁模組不用改 */
function spmAuto() {
  if (!SCENE_POEM_ON) return;
  for (const R of POEM_REG) {
    for (const I of document.querySelectorAll(R.img || ".shp-page.cq>img")) {
      const P = I.parentElement; if (!P) continue;
      try { spmMount(P, I); } catch (e) {}
    }
  }
}
{
  let busy = 0;
  const kick = () => { if (busy) return; busy = 1; setTimeout(() => { busy = 0; try { spmAuto(); } catch (e) {} }, 400); };
  const init = () => { try { new MutationObserver(kick).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] }); } catch (e) {} addEventListener("hashchange", kick); kick(); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", init); else init();
}
