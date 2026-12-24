/* ================= 🌐 介面語言架構（評比循環第 14 輪 F1；評審 P41.1、P41.2、P42.1：外籍漢學玩家、海外玩家要能用英文走完主流程）=================
   做法：「掃描文字節點＋字典替換」，不改各模組的畫面程式。
     ① 字典 I18N_EN：繁中原文（去掉前後的圖示、標點後的那段字）→ 英文；動態句子用 I18N_PAT（正規式＋組字函式），中文記譜轉 WXF 記譜。
     ② i18nText(字)：整句查字典 → 套句型 → 記譜 → 照中文標點（，、；・：。！？（）「」…）切段逐段翻；只要還剩一個中文字就整句不換（不出現半中半英）。
     ③ 選了 English（store "lang"="en"）才裝 MutationObserver：新加的節點、改過的文字、aria-label／title／placeholder 都過一遍；
        原文記在 WeakMap，i18nRevert() 可以原封不動還原。沒選英文就什麼都不裝，繁中、簡體畫面完全照舊。
     ④ 換語言一律重新載入（跟 zh.js 繁簡切換一樣），預設繁中、不自動切；手機是英文系統只跳一次小提示告訴他設定裡可以選。
     ⑤ 讀螢幕（11b-a11y.js）的每步念法、格子念法換成英文：axmMoveLine／axmCellLabel／axmPcName 在英文時換成這裡的版本（指定，不是重新宣告，不撞名），
        axSay、axsAlert 包一層先翻再念。英文記譜用 WXF（C2.5、H8+7；同一路兩子用 +C.5／-R+1），念法寫成完整英文「Cannon 2 traverses to 5」。
   不翻：棋子與印章上的字、3D 園子畫布裡的字、未收錄的劇情與說明文件。第一、二章現有主線與七星星夜茶話會已有英文，範圍見 art/docs/i18n.md。
   不要放進字典的字：隱私、進階（07s2／07s4／07m5 用畫面上的字找段落；官階 11/17 起改用 data-sm-title 標記找，已拿掉）（下船、上星槎 11/16 起 07w9 中英都認，已拿掉）、估計棋力（07y9）、正在對戰（07x3）、取代這支手機（07s4）——I18N_GUARD，測試會檢查。
   ⑥ 第 15 輪 X3（評審 P41.1、P41.2、P42.1、P71.2）：字典擴大到設定說明小字、線上大廳與安全、連線狀態小卡、一盞茶、每日同題、棋譜庫、千秋盃、星槎入口；
      核心流程「鍵值化」：I18N_KEY＋i18nT("鍵","中文")／data-i18n="鍵"（08b 對局頁與結果、05-settings 標題、09b 線上結果、底欄），原文改字也不會失效；
      I18N_AGUARD 是別的模組拿來找按鈕的 aria-label／title，英文也不換；英文模式注入 html[lang=en] 的防爆版樣式（I18N_CSS）。
   前綴 i18n／I18N_；測試 xiangqi-lab/tools/test-i18n.js；include 在 m.html 最後（07dq-daily.js 後面）。 */
/* #I18N-PURE-BEGIN：到 #I18N-PURE-END 是不碰畫面的資料與純函式，test-i18n.js 用 vm 直接載入 */
const I18N_CJK=/[㐀-鿿豈-﫿]/;
const I18N_GUARD=["隱私","進階","估計棋力","取代這支手機"];   /* 11/17 第 24 輪 U5：正在對戰拿掉（02-shell 那一區標 data-sec="live"，07x3 名冊照標記找）；英文名冊的水牌標題、清單標題才翻得到 */   /* 11/17 開發者選單（第 10 輪）：官階拿掉——05-settings 的官階標題標了 data-sm-title，07s2 照標記找，英文翻成 Rank */
/* 象棋術語用通行英文；WXF 字母 K A E H R C P */
const I18N_PL={"帥":"K","將":"K","仕":"A","士":"A","相":"E","象":"E","傌":"H","馬":"H","俥":"R","車":"R","炮":"C","砲":"C","包":"C","兵":"P","卒":"P"};
const I18N_PN={K:"General",A:"Advisor",E:"Elephant",H:"Horse",R:"Chariot",C:"Cannon",P:"Soldier"};
const I18N_NUM={"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10};
const I18N_MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
/* 字典：鍵＝畫面上的繁中（不含前後圖示、全形驚嘆號問號等，那些 i18nText 會自己處理）；值＝英文 */
const I18N_EN={"你身上沒有寶物可借，輸了也不扣東西":"You have no items to lend, so losing costs nothing","借走 2 件寶物，7 天後寄回驛站":"Borrows 2 items; sent back to the inn in 7 days","被借走了（7 天後寄回驛站）":"borrowed (sent back to the inn in 7 days)","東西先借放在我這兒。":"I'll keep these items for now — you'll get them back.","你身上沒有寶物，什麼都沒借走":"You have no items; nothing was borrowed","看答案就算沒擋住，寇首會把東西借走。確定？":"Viewing the answer counts as not holding them off, and the leader will borrow your items. Sure?","被借走、被扣著的東西一定回得來：親手贖回，或時間到了自動歸還。修為永遠不會被扣。":"Borrowed or held items always come back: win them back yourself, or they return automatically in time. Your XP is never taken.","借放在":"Lent to",   /* W51（11/28）攔路棋客的「押」改成「借」：沒有真錢、一定歸還（App Store 年齡分級問卷「模擬賭博」答沒有） */
  /* 11/17 iMac H P3-10、J P1-1：灰色悔棋的說明（跟 I18N_KEY 的 undo.cpuNo 同一句）、開發者才看得到的講解說明、一般玩家連不到電腦時的訊息 */
  "挑戰電腦不能悔棋（要比真實力）；擂台、石桌往事的對局可以悔棋":"No undo against the computer (it's a true test of strength); arena and Stone Table Tales games allow undo",
  "這局已經結束，不能悔棋":"This game is over, so you can't undo.","線上對戰不能悔棋":"Undo isn't allowed in online games.",
  "還沒有可以悔的棋：走過一步以後才能悔棋":"Nothing to undo yet: you can undo after you've made a move",
  /* 12/03 W330：04-stats「我的開局」中局著法、棋力五邊形沒有評過等的對局時的說明 */
  "還沒有評過等的中局著法":"No rated middlegame moves yet",
  "還沒有評過等的對局。下完一盤挑戰電腦或線上對戰，Pikafish 評完等就會畫出你的棋力五邊形":"No rated games yet. Finish a game against the computer or online, and once Pikafish has rated it your strength pentagon will appear",
  "還沒有評過等的對局":"No rated games yet","下完一盤挑戰電腦或線上對戰，Pikafish 評完等就會畫出你的棋力五邊形":"Finish a game against the computer or online, and once Pikafish has rated it your strength pentagon will appear",
  /* 11/18 第 30 輪 R30-2：英文序局走對那一步的提示（07bh BHX_TXT.good）、小帥（src/bot3d.js）勝負和的泡泡、齊轍（新玩家一律是他，05b XQ_MELINE）的開局、吃子、勝負和台詞 */
  "俥有路了，直取星心":"The chariot's road is open — straight for the star's heart","齊轍：俥有路了，直取星心":"Qi Zhe: The chariot's road is open — straight for the star's heart",
  "「吃！」「將軍！」，用手機系統語音即時朗讀（不附語音檔），可選男聲、女聲":"\"Capture!\" and \"Check!\" are read aloud live by your phone's system voice (no voice files included); male or female voice",   /* 11/18 音效圖鑑：拿掉語音檔、改系統語音 */
  /* 11/18 開發者：第一章改名「楔子」（英文 Prelude）；第一章看完回首頁的那一句；首頁「更多玩法 ›」小鈕 */
  "星盤展開中":"Unfolding the star board","星盤展開中…":"Unfolding the star board…",   /* 11/18 序局入局等 3D 好了才淡出時的提示（07bh bhxHint） */
  "楔子":"Prelude","📖 楔子":"📖 Prelude","📖 接著看楔子":"📖 Continue the Prelude","開始楔子":"Start the Prelude","再看楔子":"Rewatch the Prelude","看楔子":"Watch the Prelude",
  "楔子看完了。想再看一次：設定 → 聲音 → 氛圍":"Prelude complete. To watch it again: Settings → Sound → Ambience","更多玩法 ›":"More ways to play ›",
  "我們贏了":"We won","太厲害了":"Amazing","勝利！耶～":"Victory! Yay~","你是冠軍":"You're the champion","贏啦贏啦":"We won, we won",
  "嗚嗚…輸了":"Boo-hoo… we lost","好可惜…":"So close…","沒關係，再來一盤":"It's okay, let's play another","下次一定贏":"We'll win next time","我陪你複盤吧":"Let's review the game together",
  "和棋～勢均力敵":"A draw~ evenly matched","握手言和":"Let's shake hands on a draw","平分秋色":"Honors even",
  "看準了，就一直走":"Eyes on the target — straight ahead","這盤，我走直路。":"This game, I'm taking the straight road.","直直衝過去，拿下":"Charge straight through — got it","這條路是我的":"This road is mine",
  "看準了，一直走——贏了":"Eyes on the target, straight ahead — we won","直路也能走到底":"The straight road goes all the way","……我是不是又衝太快了？":"…Did I charge in too fast again?","下次我先看清楚路。":"Next time I'll look at the road first.","誰也過不去，那就改天再走。":"Nobody can get through — we'll try again another day.",   /* 11/17 B 第 29 輪 N29-1：錯棋重練還沒走棋時點灰色悔棋（跟 I18N_KEY undo.noMove 同一句） */
  "講解會用到你的 Claude 或 ChatGPT 額度，分析和評等不會。":"Explanations use your Claude or ChatGPT quota; analysis and rating don't.",
  "這個功能目前不能用":"This feature isn't available right now",
  /* 11/17 iMac I P3：裝置代號（隱私說明裡）、換手機產生轉移碼前的確認（07x4；英文介面直接用英文那份，這裡讓中文片段也翻得出）、大師小傳的來源網站名 */
  "裝置代號":"Device ID","App 自己產生的隨機代號（不是手機序號）；寫信申請刪除資料時附上。":"A random code made by the app (not a phone serial number). Include it when you email to ask for deletion.","裝置代號已複製":"Device ID copied",
  "產生轉移碼？":"Create a transfer code?","產生轉移碼":"Create code","會把這支手機的整份存檔和棋譜庫，用一組 10 碼的轉移碼加密，暫放在線上大廳的伺服器":"Your whole save and game library will be encrypted with a 10-character transfer code and held on the online lobby server for",
  "。請在 30 分鐘內到新手機輸入；新手機按「取代並重新開啟」寫好存檔後、或你按「作廢這組碼」，伺服器上那一份就刪掉。":". Enter the code on the new phone within 30 minutes; the copy on the server is deleted once the new phone taps \"Replace and restart\" and saves it, or when you cancel the code.","這支手機上的存檔照樣留著。":"The save on this phone stays here.",
  "維基百科":"Wikipedia","廣東象棋網":"gdchess.com","互動百科":"Baike.com","百度百科":"Baidu Baike","360百科":"360 Baike","新華網":"Xinhua","澎湃新聞":"The Paper","搜狐":"Sohu","新浪":"Sina","金羊網":"Ycwb","新民網":"Xinmin","鳳凰網":"ifeng","界面新聞":"Jiemian","知乎":"Zhihu","中國新聞網":"China News","國家體育總局":"General Administration of Sport of China","虎嗅":"Huxiu",
  /* 11/17 iMac I P1-2：隱私摘要（07x4 xqPrivRows）英文介面直接用英文那份；這裡只是讓中文片段也翻得出（混用時不會露中文） */
  "開著":"On","關著":"Off","（App 版預設關）":"(Off by default in the app.)","（App 版這三個預設都關）":"(All three are off by default in the app.)","（預設關）。":"(off by default).",
  "——每 7 天（或名字、段位改變時，或隔天又多用了 30 分鐘以上時）送大廳名字、裝置代號、段位、App 版本、裝置種類給開發者，用來查問題。":" — every 7 days (or when your name or rank changes, or after more than a day plus 30 minutes of use) your lobby name, device ID, rank, app version and device type go to the developer for troubleshooting.",
  "兒童模式或家長關閉線上大廳：以上全部不送，修正清單和停權名單也不下載。":"Kids Mode or the parental lobby switch is on: none of the above is sent, and the fix list and ban list aren't downloaded.",
  "意見回饋、檢舉只在你按送出時送。送過意見回饋的話，開 App 時下載一次修正清單；停權名單只在進大廳時下載。":"Feedback and reports are sent only when you tap Send. If you've sent feedback, the fix list is downloaded once when the app opens; the ban list only when you enter the lobby.",
  "不送棋譜、存檔和聊天內容；不查你在哪裡，城市要不要在大廳顯示由你自己選。":"Game records, saves and chat are never sent. The app doesn't look up where you are; you choose whether the lobby shows your city.",
  /* 11/17 G P3-1：設定隱私卡片「什麼時候連網下載」（07x4 xqNetWhenInject，原生版／網頁版） */
  "如果你送過意見回饋，App 開啟時會從 Cloudflare 下載一次修正清單和開發者回覆，讓你收到飛鴿傳書；沒送過就只在打開意見回饋時下載。進入線上大廳時，會從 GitHub Pages 下載一次停權名單。這兩個網站跟任何連線一樣會看到你的 IP 位址，但不會收到你的名字、存檔或棋譜。兒童模式開著，或家長關閉線上大廳時，兩份都不下載。":"If you have sent feedback, the app downloads the fix list and developer replies from Cloudflare once when it opens, so carrier-pigeon letters can reach you; if you haven't, they are downloaded only when you open Feedback. When you enter the online lobby, the app downloads the ban list from GitHub Pages once. Like any connection, these sites see your IP address, but they receive no name, save or game record. With Kids Mode on, or the online lobby turned off by a parent, neither is downloaded.",
  "如果你送過意見回饋，開網頁時會下載一次修正清單和開發者回覆（跟這個網站的其他檔案一樣放在 GitHub Pages 和 Cloudflare），讓你收到飛鴿傳書；沒送過就只在打開意見回饋時下載。進入線上大廳時，會下載一次停權名單。這兩個網站跟任何連線一樣會看到你的 IP 位址，但不會收到你的名字、存檔或棋譜。兒童模式開著，或家長關閉線上大廳時，兩份都不下載。":"If you have sent feedback, the site downloads the fix list and developer replies once when it opens (from GitHub Pages and Cloudflare, like the site's other files), so carrier-pigeon letters can reach you; if you haven't, they are downloaded only when you open Feedback. When you enter the online lobby, the ban list is downloaded once. Like any connection, these sites see your IP address, but they receive no name, save or game record. With Kids Mode on, or the online lobby turned off by a parent, neither is downloaded.",
"正在播放":"Now playing",
"編鐘":"Bronze bells",
"排簫":"Panpipes",
"塤":"Xun",
"阮":"Ruan",
"箜篌":"Konghou harp",
"笛子":"Dizi flute",
"琵琶":"Pipa",
"洞簫":"Xiao flute",
"古琴":"Guqin",
"馬頭琴":"Morin khuur",
"三弦":"Sanxian",
"二胡":"Erhu",
  "空杯獨弈":"A Solo Game, an Empty Cup",
  "🧑‍🏫 作業成績：…\n…\nXQHW1.……":"Assignment results: …\n…\nXQHW1.…",
  "這個作業連結不完整（可能複製時少了一段）。請教練重新傳一次連結。":"This assignment link is incomplete. Ask your coach to send the full link again.",
  "校驗碼對不上（成績被改過，或複製時少了一段）":"Checksum mismatch (results altered or incompletely copied)",
"App 每 7 天（或名字、段位改變時，或隔天又多用了 30 分鐘以上時）會把你在大廳顯示的名字（用「稱號」就是稱號）、裝置代號（這支手機固定的一組隨機碼）、線上段位、使用時間摘要（總時間和最常待的地方）、App 版本、手機種類和螢幕大小送到開發者的 Google 表單，方便查問題、校正難度；不會送棋譜或存檔。另外會匿名記下你在哪一頁停很久、哪裡點了沒反應、哪個走法看不懂（每次開 App 換一組亂數，不含名字和裝置代號），用來改善不好懂的地方。跟電腦下完一盤，也會匿名送出這盤你每一步的評估分數和評語、總分、電腦級數、你的段位（用 App 自己產生的匿名碼，不含名字、裝置代號、棋譜和存檔），用來校正評分方式。做測驗、殘局、讀譜的對錯和秒數、新手引導走到哪一步、成長曲線，也會匿名送出（不含名字和裝置代號），用來校正題目難度、改善新手引導。卡住的地方保留 90 天，對局評分和學習進度保留一年，過期就刪；關掉開關後，手機裡還沒送出的也一起丟掉。意見回饋和檢舉在處理完後保留一年（有停權的保留到停權結束），玩家登記在最後一次登記後保留一年；線上大廳的戰績摘要 90 天沒更新就清，對局棋譜最多保留 30 天（伺服器空間不夠會提早清，最短 7 天）。你可以用下面的開關關掉；家長關閉線上大廳時也不會送。你按「意見回饋」或「檢舉」時，會另外送出你寫的內容和附的截圖（檢舉還會附對方最近的快捷語）。App 不會用網路位置查你在哪裡；線上大廳要不要顯示城市，由你在下面自己選（預設不顯示；用「稱號」的人一律不顯示）。":"Every 7 days, when your name or rank changes, or after more than a day plus 30 minutes of use, the app sends your lobby display name (or title), device ID (a random code fixed to this device), online rank, usage summary (total time and most-used areas), app version, device type and screen size to the developer's Google Form for troubleshooting and difficulty calibration. Game records and saves are not included. Anonymous difficulty signals record long pauses, unresponsive taps and unclear moves, using a new random code each session without your name or device ID. After computer games, anonymous per-move evaluations, comments, overall score, computer level and your rank are sent for scoring calibration; these exclude your name, device ID, game record and save. Anonymous quiz, puzzle and study accuracy, time, tutorial progress and growth curves are sent to improve difficulty and guidance. Difficulty signals expire after 90 days; game evaluations and learning progress after one year. Turning off a switch also discards unsent data. Feedback and reports are kept for one year after resolution (or until a suspension ends); registration for one year after the last submission. Lobby summaries expire after 90 days without updates; game records after at most 30 days (sooner, down to 7 days, if server space runs low). You can turn these off below; disabling the lobby in parental controls also stops submission. Feedback and reports include your message and attached screenshots; reports also include the other player's recent preset messages. The app does not use network location to locate you. Choose whether to show your city below; it is hidden by default and always hidden for title-only names.",
"。不含名字、裝置代號、棋譜、存檔。回報問題時，如果你願意，可以按「複製」貼給開發者。從 2026-11-14 開始記。":". It contains no name, device ID, game records or saves. When reporting a problem, you may copy it and share it with the developer. Recording began on 2026-11-14.",
  "石桌松蔭":"Shade by the Stone Table","古箏":"Guzheng",
  "只存在這支手機":"Stored only on this device","App 不會自動送出":"The app does not send this automatically",
  "用過的天數":"Days used","開 App 次數":"App launches","啟動時間（中位數）":"Startup time (median)",
  "卡頓（長任務）":"Long tasks","圖片載入":"Images loaded","程式載入":"Scripts loaded","資料檔載入":"Data files loaded",
  "儲存空間":"Storage","最常用的功能":"Most-used features","主場":"Home","複製":"Copy","存成檔案":"Save as file","清除":"Clear",
  "申請刪除伺服器上的資料？":"Request deletion of server data?","開發者收到後會刪掉":"The developer will delete the following after receiving your request",
  "意見回饋試算表裡，這支手機送過的意見回饋、檢舉和玩家登記（用裝置代號找）":"Feedback, reports and player registration sent from this device to the feedback spreadsheet (identified by device ID)",
  "線上大廳伺服器上你的戰績摘要和對局棋譜（上線狀態和戰績摘要，手機現在就先清）":"Your game summary and game records on the lobby server (presence and game summary are cleared from the device now)",
  "匿名資料（卡住的地方、對局評分、學習進度）沒有名字和裝置代號，對不到你，所以不需要、也沒辦法刪，會照期限自動刪掉。這筆刪除請求本身會留一年，當作處理紀錄。別人手機上存的對局紀錄刪不到。手機裡的進度不會動（要刪請用隱私說明最下面的「刪除這支手機的全部資料」）。送出後也會關掉「📨 送出玩家登記」。":"Anonymous difficulty signals, game evaluations and learning progress contain no name or device ID, so they cannot be linked to you for deletion. They expire automatically. This deletion request is kept for one year as a processing record. Records on other players' devices cannot be deleted. Your local progress stays; to erase it, use Delete all data on this device at the end of the privacy notice. Sending this request also turns off player registration.",
  "送出申請":"Send request","匯入":"Import","題目":"Puzzle","完成":"Completed","匯出 CSV":"Export CSV","複製 CSV":"Copy CSV",
  "校驗碼對不上（被改過或沒貼完整）":"Checksum mismatch (altered or incomplete report)",
  "背景音樂已開始播放，可到設定→聲音調整":"Music is playing. Adjust it in Settings → Sound.",
  "背景音樂這次沒下載到，網路順了會自動再試，不影響下棋":"Couldn't download the music this time. It will retry when the connection improves; you can keep playing.","背景音樂下載中，網路較慢，好了就會播放":"Music is downloading on a slow connection and will start when ready.","研墨鋪紙…":"Preparing ink and paper…",   /* W319（12/04）背景音樂下載提示、場景等待畫面 */
  "小帥Q版":"Little General — Chibi",
  "關掉後定軌力不扣、不會化墨退場回星槎，也沒有「心定則棋穩」修為加成，頂欄和各地點的兩條收起來；星芒照常累積，進黑洞、點亮星圖照樣能用":"When off, Stability is not spent and you will not be sent back to the raft. Its cultivation bonus and both status bars are hidden. Starlight still accumulates and can be used for the Black Hole and star chart.",
  "怎麼跟":"How to",
  "互動":"interact",
  "問":"Ask",
  "問題":"a question",
  "目前的官階":"'s current rank",
  "到「挑戰電腦 → 🥇 晉級賽」贏棋升段，":"Win ranked computer games to advance your chess rank. ",
  "就跟著升官（九品官 → 一品官），官服、頂戴、腰帶都會換":" rises in rank along with you (Grade 9 → Grade 1), and the robe, hat and belt change too",
  "背景音樂與鼓聲":"Music and drums",
  "朝代古風曲、過場鼓聲":"Dynasty music and transition drums",
  "換一首":"Next track",
  "「吃！」「將軍！」":"Capture! / Check!",
  "音量":"Volume",
  "全部靜音":"Mute all",
  "棋子音效":"Piece sounds",
  "落子、吃子、將軍「鏘」、開局鼓鑼":"Moves, captures, check and opening drums",
  "提示音":"Audio cues",
  "聲音方位與動作提示音（🎧 開了才有）":"Position and action cues (headphone mode required)",
  "音效圖鑑":"Sound guide",
  "系統・隱私・家長":"System · Privacy · Parents",
  "聲音方位與動作提示音":"Position and action cues",
  "以左右聲像提示棋子在第幾路，不同動作不同音色；可先試聽。（現在跟著螢幕報讀模式）":"Stereo position indicates the file; each action has a distinct sound. Try the preview. Currently follows screen reader mode.",
  "試聽左右":"Preview left / right",
  "家長與護眼":"Parents and eye breaks",
  "護眼提醒":"Eye-break reminders",
  "開（每玩 30 分鐘，看遠方 20 秒）":"On (look into the distance for 20 seconds every 30 minutes)",
  "每天最多玩":"Daily play limit",
  "不限制":"No limit",
  "幾點以後不能玩":"Stop playing after",
  "今天玩了":"Played today",
  "開啟兒童模式（家長）":"Turn on Kids mode (parent)",
  "家長修改":"Parent controls",
  "兒童模式說明":"About Kids mode",
  "大廳安全須知":"Lobby safety",
  "時間到了，正在下的那盤可以下完，下完就回首頁休息；明天自動重新算。家長答對確認題，可以再加 15 或 30 分鐘。遊玩時間＝App 畫面開著的時間。":"When time is up, finish the current game, then return home for a break. The allowance resets tomorrow. Parents can answer a verification question to add 15 or 30 minutes. Play time counts while the app is visible.",
  "隱私與資料使用":"Privacy and data use",
  "我的名字":"My name",
  "這個名字會顯示在線上大廳和對戰裡。":"This name appears in the online lobby and games.",
  "難度只管星槎裡的電腦對手和千秋殘局的題目。隨時可以換；已經停靠的站、學會的棋理都不會收回。":"Difficulty affects raft computer opponents and journey puzzles. Change it anytime; visited stops and learned lessons stay unlocked.",
  "新手～入門1・練子力、一步殺、不漏子":"Beginner to Novice 1 · Pieces, mate in one and avoiding losses",
  "入局":"Enter the game",   /* 11/17 測試員 D Z5：原本 First Steps 像「新手入門」，「入局」是開始下這一局 */
  /* 11/17 測試員 D Y3：開頭畫面一開機就畫，外掛字典還沒到；「▶ 繼續（開場進行中）」那一版的小連結留中文 → 開頭畫面的字放進內建字典（第一個畫面就翻得出） */
  "象棋千秋 開頭畫面":"Xiangqi Qianqiu title screen","📂 讀入存檔檔案":"📂 Import Save File","📱 從舊手機搬資料":"📱 Move Data from Old Phone","新的旅程要存在哪一格？":"Which slot should the new journey be saved in?","覆蓋這格":"Overwrite this slot","用這格":"Use this slot","清掉並開始":"Clear and start",
  /* 11/17 測試員 D Y4：3D 巨盤的控制鈕讀螢幕名稱（park3d.js 寫的中文 aria-label；src 不動，交給翻譯器的屬性翻譯）、太虛星尊的台詞泡泡（bossfx3d.js） */ /* 12/04 W345：黑洞十字鍵 ▲◀▶▼ 的 aria-label 和翻面提示也補上（check-3d 用中文找鍵，所以原文不改） */
  "搖桿：移動要去的格子":"Joystick: move to the target square","望遠鏡：放大遠方":"Spyglass: zoom into the distance","關掉望遠鏡":"Close the spyglass","翻到棋盤背面":"Flip to the underside of the board","轉到棋盤背面":"Turn to the underside of the board","轉回棋盤正面":"Turn back to the top of the board","往上（對方陣地）":"Up (opponent's side)","往下（自己陣地）":"Down (your side)","往左":"Left","往右":"Right","回到棋盤正面":"Back to the top of the board","棋盤背面：鏡像的同一盤棋，照樣可以下":"Underside of the board: the same game, mirrored — you can still play",
  "調整棋距":"Adjust board spacing","棋盤格距":"Board spacing","星隕！":"Meteor fall!","畫地為牢。":"Bound where you stand.","退下！":"Stand back!",
  /* 11/17 測試員 D Y13：羈絆冊（園子棋友）上面的說明 */
  "石桌往事的園子裡，女棋手偶爾會請你看一盤棋；幫她解開，羈絆就多一級。她們大多在自己家鄉的朝代出現。":"In the Stone Table Tales gardens, women players sometimes ask you to look at a game; help her solve it and your bond grows a level. Most of them appear in their home dynasty.",
  "她們都是這個遊戲編出來的棋友；身分小卡寫的是她那個朝代的文化背景，不是她本人的史料。「稀有」「傳說」只表示多難遇到。":"They are fictional chess friends made for this game; each profile card describes the culture of her dynasty, not historical records of her. \"Rare\" and \"Legendary\" only mean how hard she is to meet.",
  "頭像外框的顏色，代表她有多難遇到：":"The colour of the portrait frame shows how hard she is to meet:",
  /* 11/17 測試員 D Y1：序幕卡上七位的第一句台詞（05b prologue 英文介面查這裡） */
  "看準了，就一直走！":"Eyes on the target — straight ahead!","慢慢來，先把家顧好。":"Take it slow — guard home first.","隔一個，剛剛好！":"One in between — just right!","前面堵住了？那我拐個彎！":"Blocked ahead? Then I'll turn the corner!",
  "我就在這裡，哪也不去。":"I'm staying right here. I'm not going anywhere.","有我在，誰也別想碰他。":"While I'm here, no one touches him.","往前走，絕不退！":"Forward, never back!",
  "破陣":"Breakthrough",
  "國手":"Master",
  "千秋":"Qianqiu",
  "入門2～業1・練2～3 步殺、捉雙、抽將":"Novice 2 to Amateur 1 · Mates in 2–3, forks and checking attacks",
  "業2～業4・練多步殺、棄子攻殺、基本殘局":"Amateur 2–4 · Longer mates, sacrifices and basic endgames",
  "業5～業7・練長殺、大師收官、防守妙手":"Amateur 5–7 · Long mating lines, master endgames and defence",
  "業8 以上・練大師實戰的關鍵著、古譜校錯":"Amateur 8+ · Master decisions and corrections to classical studies",
  "錯誤":"Bug",
  "申冤":"Appeal",
  "建議":"Suggestion",
  "招諫":"Suggestions box",
  "延恩":"Appeals box",
  "寫信":"Write a message",
  "立軸山水":"Landscape scroll",
  "青瓷畫缸":"Celadon scroll jar",
  "筆架和石硯":"Brush rack and inkstone",
  "太湖石":"Taihu rock",
  "窗外的竹子":"Bamboo outside",
  "香几上的油盞":"Oil lamp",
  "蠟丸":"Wax seals",
  "薛濤箋":"Letter paper",
  "收起":"Close",
  "類型":"Type",
  "東西壞了":"Something is broken",
  "想要新功能":"Feature request",
  "想說的話":"Your message",
  "內容":"Message",
  "附件（選填）":"Attachments (optional)",
  "截圖":"Screenshot",
  "最多 4 張":"Up to 4 images",
  "檔案":"File",
  "程式碼、文字檔":"Code or text files",
  "聯絡方式（選填）":"Contact (optional)",
  "蓋印送出":"Seal and send",
  "會一起附上：你的線上 ID、名字、段位、App 版本、裝置類型和目前畫面，方便找問題。":"Your online ID, name, rank, app version, device type and current screen are included to help diagnose the issue.",
  "還沒有修正紀錄":"No fixes recorded yet",
  "請先寫下內容":"Please write a message first.",
  "貼上學生傳來的成績":"Paste students' results",
  "學生在作業頁按「📋 複製成績」傳給你的整段文字，可以好幾位一起貼。App 會檢查每份的校驗碼（被改過會標出來）；成績只存在這支手機，不會上傳。":"Paste the full text students send using Copy results. You can paste several reports at once. Checksums flag altered reports; results stay on this device and are not uploaded.",
  "貼上成績":"Paste results",
  "沒有找到成績。請貼學生「📋 複製成績」的整段文字（最後一行是 XQHW1. 開頭）。":"No results found. Paste the complete Copy results text; the final line starts with XQHW1.",
  "還沒有成績。學生做完作業後，請他按「📋 複製成績」把整段傳給你，貼到上面。":"No results yet. Ask students to use Copy results after their assignment, then paste their full report above.",
  "這份作業的編號壞掉了":"This assignment ID is invalid",
  "沒一次答對":"Not correct on first attempt",
  "一次對":"First try",
  "第一次就答對":"Correct on first attempt",
  "總用時":"Total time",
  "清掉這份":"Delete these results",
  "「沒一次答對」＝第 2 次以後才答對，或看了答案；沒做的另外算。CSV 可以用 Excel、Google 試算表打開。":"Not correct on first attempt means solved after a retry or viewed the answer. Unattempted puzzles are counted separately. Open CSV files in Excel or Google Sheets.",
  "錯因與弱點":"Attempts and areas to practise",
  "錯因只看「走錯幾次、用時、有沒有看答案」，不猜學生在想什麼。":"Categories use mistakes, time and answer views only. They do not infer what a student was thinking.",
  "這份作業大家都一次就對":"Everyone solved this assignment on the first attempt",
  "這份作業最弱的主題":"Topics needing practice",
  "學生":"Student",
  "作業":"Assignment",
  "題數":"Puzzles",
  "一次就對":"First-try success",
  "最弱的主題":"Topics to practise",
  "想很久":"Long thinking time",
  "計算不穩":"Calculation needs practice",
  "多次試錯":"Repeated attempts",
  "不會解":"Answer viewed",
  "沒做完":"Unfinished",
  "一次就對，但超過 3 分鐘：會，還不熟":"Solved first try, but took over 3 minutes; more practice may help.",
  "第 2～3 次才答對：方向對，算得不夠深或漏看一步":"Solved on attempt 2–3; review the calculation for missed moves.",
  "第 4 次以後才答對：比較像在猜，建議回頭看這個主題的基本型":"Solved on attempt 4 or later; revisit the basic pattern.",
  "看了答案：這個主題還沒學會":"The answer was viewed; revisit this topic.",
  "打開過但沒有答對、也沒看答案":"Opened but not solved; answer not viewed.",
  "清掉這份作業在這支手機上的所有學生成績？":"Delete all students' results for this assignment on this device?",
  "校驗碼對不上（可能被改過或沒貼完整），這份不收":"Checksum mismatch. The report may be altered or incomplete; it was not imported.",
  "教練作業":"Coach assignments","出作業":"Create assignment","收成績":"Collect results",
  "挑題目組成一份作業":"Choose puzzles for an assignment",
  "學生打開連結就照順序做；做完畫面會顯示每題第幾次答對、用了多久，可以「複製成績」傳回給你，再到「收成績」彙整。題號都編在網址裡，不需要伺服器，也不收集任何資料。":"Students open the link and solve the puzzles in order. Their results show attempts and time for each puzzle. They can copy their results and send them to you to collect here. Puzzle IDs are stored in the link; no server or data collection is needed.",
  "從下面點題卡加進來":"Tap puzzle cards below to add them","產生作業連結":"Create assignment link",
  "主題訓練題":"Tactics practice","選主題":"Choose a theme","由易到難":"Easiest first","點題卡加入或取消":"Tap cards to add or remove",
  "例如：第 3 週・馬後炮":"Example: Week 3 — Horse and cannon","連將":"Repeated checks","棄子":"Sacrifice",
  /* ChatGPT: English UI audit, 2026-11-14. */
  "總覽":"Overview",
  "課簿・對局紀錄":"Game history",
  "手卷・我的成長":"My progress",
  "棋桌・電腦":"Computer games",
  "紗燈・線上":"Online games",
  "抽將":"Check and win material",
  "捉雙":"Fork",
  "閃擊":"Discovered attack",
  "牽制":"Pin",
  "引離":"Deflection",
  "悶宮":"Smothered mate",
  "嗨！我是小帥。長按我，可以問我任何象棋問題！":"Hi, I'm Xiaoshuai! Press and hold me to ask a xiangqi question.",
  "躺著跟你揮揮手":"Waves to you while lying down",
  "要開「螢幕報讀與鍵盤模式」嗎？":"Turn on screen reader and keyboard mode?",
  "你的系統開了「減少動態效果」。開了以後下棋用平面棋盤，每一格都念得出來，方向鍵移動、Enter 選子落子，每一步也會念出來，裝飾動畫會關掉。":"Your system has Reduce Motion enabled. This mode uses a flat board, reads each square and move aloud, and turns off decorative animations. Use arrow keys to navigate and Enter to select or move a piece.",
  "看起來你在用鍵盤操作。開了以後下棋用平面棋盤，每一格都念得出來，方向鍵移動、Enter 選子落子，每一步也會念出來，裝飾動畫會關掉。":"It looks like you are using a keyboard. This mode uses a flat board, reads each square and move aloud, and turns off decorative animations. Use arrow keys to navigate and Enter to select or move a piece.",
  "你的系統開了強制色彩（高對比）。開了以後下棋用平面棋盤，每一格都念得出來，方向鍵移動、Enter 選子落子，每一步也會念出來，裝飾動畫會關掉。":"Your system has forced colors (high contrast) enabled. This mode uses a flat board, reads each square and move aloud, and turns off decorative animations. Use arrow keys to navigate and Enter to select or move a piece.",
  "先不用":"Not now",
  "原本的樣式，可配淺色／深色":"Original style, available in light or dark",
  "秦・玄黑":"Qin · Black lacquer",
  "秦尚黑：黑漆、青銅、回紋":"Qin's favored black: lacquer, bronze, and geometric borders",
  "漢・漆朱":"Han · Red lacquer",
  "漢代漆器：朱紅配黑、雲氣紋":"Han lacquerware: red and black, with cloud motifs",
  "三國・烽火":"Three Kingdoms · Beacon fires",
  "鐵甲、戰旗、赤壁之火":"Iron armor, battle banners, and the fires of Red Cliffs",
  "魏晉・竹林":"Wei–Jin · Bamboo grove",
  "竹林七賢：竹青、淡墨":"The Seven Sages: bamboo green and pale ink",
  "南北朝・石窟":"Northern & Southern Dynasties · Grottoes",
  "雲岡龍門：砂岩、蓮花、石青":"Yungang and Longmen: sandstone, lotus flowers, and mineral blue",
  "隋・運河":"Sui · Grand Canal",
  "大運河：水波、青灰":"The Grand Canal: rippling water and blue-gray",
  "唐・三彩":"Tang · Three-color glaze",
  "盛唐：赭紅、金、三彩、寶相花":"High Tang: ochre red, gold, three-color glaze, and floral motifs",
  "五代・夜宴":"Five Dynasties · Night banquet",
  "韓熙載夜宴圖：夜色、硃砂、石綠":"The Night Revels of Han Xizai: night tones, cinnabar, and mineral green",
  "宋・汝窯":"Song · Ru ware",
  "雨過天青：素雅、冰裂紋":"Sky blue after rain: understated colors and crackled glaze",
  "元・青花":"Yuan · Blue-and-white porcelain",
  "青花瓷：鈷藍、白釉、纏枝":"Blue-and-white porcelain: cobalt, white glaze, and scrolling vines",
  "明・宮牆":"Ming · Palace walls",
  "紫禁城：紅牆、黃琉璃、萬字紋":"The Forbidden City: red walls, yellow glazed tiles, and interlocking motifs",
  "清・琺瑯":"Qing · Enamel",
  "明黃、景泰藍、龍鱗紋":"Imperial yellow, cloisonne, and dragon-scale patterns",
  "跟著頁面風格":"Match the page style",
  "立體木紋":"Raised wood",
  "經典木紋":"Classic wood",
  "淺色楓木":"Light maple",
  "青竹":"Green bamboo",
  "湖水藍":"Lake blue",
  "石板灰":"Slate gray",
  "宣紙":"Xuan paper",
  "紅木":"Rosewood",
  "大理石":"Marble",
  "黑金":"Black and gold",
  "夜間":"Night",
  "千秋休閒":"Qianqiu casual",
  "臺灣棋規":"Taiwan rules",
  "雲河星槎、渡口出現「🌀 立體」按鈕，按了才會詢問「動作與方向」權限；螢幕報讀模式預設不出現（現在跟著螢幕報讀模式）":"Adds a 3D button to the Star Raft and ferry. Motion and orientation permission is requested only when you tap it. Hidden by default in screen reader mode (currently follows that mode).",
  "省電模式":"Power saving",
  "3D 園子降一點畫質、停掉飄落葉和晃動，沒在動的時候少畫幾次，舊手機比較不燙、不耗電":"Lowers 3D garden detail, stops falling leaves and swaying, and draws fewer frames while idle to reduce load on older phones.",
  "自動":"Auto",
  "目前：還沒進過園子（進園子下一會兒再回來看）":"Status: no garden session yet. Play there briefly, then check again.",
  "3D 效能量測（10 秒）":"3D performance check (10 seconds)",
  "畫裡可以點的東西：":"Objects you can explore:",
  "舢板":"Sampan",
  "垂柳":"Weeping willow",
  "青石拱橋":"Stone arch bridge",
  "石鼓凳":"Drum-shaped stone stool",
  "千秋松":"Qianqiu pine",
  "遠山":"Distant mountains",
  "粉牆黛瓦":"White walls and dark tiles",
  "船形茶碾":"Boat-shaped tea grinder",
  "木茶碾":"Wooden tea grinder",
  "竹夾和竹則":"Bamboo tongs and tea scoop",
  "生鐵鍑":"Cast-iron cauldron",
  "陶臼和木杵":"Earthenware mortar and wooden pestle",
  "長柄瓢":"Long-handled ladle",
  "陶釜":"Earthenware kettle",
  "陶風爐":"Earthenware brazier",
  "白梅和太湖石":"White plum blossoms and Taihu rock",
  "銅燭台":"Bronze candlestick",
  "素面圓柱和柱礎":"Plain round pillars and their bases",
  "直欞欄杆":"Straight-baluster railing",
  "露明的樑和椽子":"Exposed beams and rafters",
  "欄杆外的竹和松":"Bamboo and pine beyond the railing",
  "盡頭敞開的門":"Open door at the far end",
  "白絹紗燈":"White silk lantern",
  "白紗燈籠":"White gauze lantern",
  "素面書案":"Plain writing desk",
  "廊邊的窗":"Window by the corridor",
  "羅漢床":"Luohan daybed",
  "棋盒":"Piece box",
  "腳踏":"Footstool",
  "硯台":"Inkstone",
  "琴桌":"Qin table",
  "香几":"Incense stand",
  "燈檠":"Lamp stand",
  "↩ 掀簾・回雲弈閣":"↩ Back to Play",
  "↩ 掀簾・回觀星閣":"↩ Back to Play",
  /* 頂欄、底欄、共用按鈕 */
  "象棋千秋":"Xiangqi Qianqiu","首頁":"Home","線上":"Online","棋譜":"Library","設定":"Settings","返回":"Back","回首頁":"Home","去園子下棋（3D）":"Play in the garden (3D)","回棋盤模式":"Back to board mode","正在對戰":"Playing now","📴 網路斷了，已取消找對手；連上網路再配對":"📴 The connection dropped, so matching was canceled; match again once you're online","📴 沒有網路：線上大廳要連上網路才能用":"📴 No internet: the online lobby needs a connection","切到 3D 星盤":"Switch to 3D star board","回平面棋盤":"Back to 2D board",   /* 第 23 輪 N23-1：星門圍城「⋯」那顆（外掛字典還沒載到也翻得出） */"更多":"More",
  "關閉":"Close","取消":"Cancel","確定":"OK","繼續":"Continue","結束":"End","下一步":"Next","上一步":"Previous","自動播放":"Autoplay","分享給朋友":"Share with friends",
  "開啟螢幕報讀與鍵盤模式":"Turn on screen reader & keyboard mode","螢幕報讀與鍵盤模式：開著（按一下關掉）":"Screen reader & keyboard mode: on (tap to turn off)",   /* 0540 驗收：英文讀屏第一個碰到的按鈕 */
  "回報問題":"Report a problem","意見回饋":"Feedback","我的角色":"My character","加到主畫面":"Add to Home Screen","線上大廳":"Online lobby","走回雅間":"Back to the private room",
  "雅間":"Private room","星槎":"Star Raft","⛵ 星槎回航":"⛵ Back to the Star Raft","正在進入星渦…":"Entering the star vortex…","渡口":"Ferry","主題訓練":"Theme training","訓練營":"Boot camp","千秋盃":"Qianqiu Cup","棋社":"Chess Clubs","車輪戰":"Simul","棋理體驗":"Lessons",
  "小實驗":"Lab","今日推薦":"Today's picks","百科":"Codex","週報":"Weekly report","信房":"Mailroom","棋譜庫":"Game library","🔇 點任意處喚醒聲音":"🔇 Tap anywhere to enable sound",
  /* 首頁滿版圖、學習／對戰入口（名字跟著朝代換，英文統一成一個叫法） */
  "雲河星槎":"Star Raft","對戰":"Play","學習":"Learn","同桌對弈":"Pass and play","同桌對弈：兩人共用這台裝置":"Pass and play: two players share this device","快速對局":"Quick game",
  "不用選":"no setup","不算段位":"unrated","接著下":"Continue","線上對局":"Online game","沿用上次難度":"same level as last time","學走第一手":"Learn your first move",
  "從新手訓練營開始":"Start with Boot Camp","看懂一步，敢下一盤":"Understand one move, then dare to play a game","千秋時光之苑":"Qianqiu Garden of Time","楚河渡口棋鎮":"Chu River Ferry Town",
  "藏譜石窟":"Archive Grotto","雲弈閣":"Cloud Chess Pavilion","學室":"Study hall","太學":"Imperial Academy","國子學":"Imperial Academy","國學":"Imperial Academy","國子寺":"Imperial Academy",
  /* 平日體力：定軌力、星芒、化墨退場（07dgl-stamina.js，開發者 11/13） */
  "定軌力":"Orbit stamina","星芒":"Starglow","定軌力（紅）":"Orbit stamina (red)","星芒（藍）":"Starglow (blue)","元氣":"Vitality","靈力上限":"Spirit cap","攻擊":"Attack","黑洞裡的你":"You in the Black Hole","我的角色頁":"My character page",
  "定軌力耗盡，化墨退場——回星槎歇息。":"Orbit stamina spent: dissolving into ink. Back to the Star Raft to rest.","在人間（下船以後）每分鐘少 1；在星槎上不會少。":"In the human world (after leaving the raft) it drops 1 per minute; on the Star Raft it doesn't drop.",
  "體力上限是全隊的體力，進黑洞開局也是這個數，現在是":"Your stamina cap is the whole team's stamina, the same number you start a Black Hole stage with; right now it is","；夥伴加入、升級都會跟著變。":"; it changes when companions join or level up.",
  "現在體力":"Stamina now at","體力到":"With stamina at","以上，得到的修為":"or more, the XP you earn is","；到":"; at","以上是":"or more it is","學會":"unlocks","全隊體力":"Team stamina","（人間、黑洞都是這個數）":"(the same number in the Black Hole and in the human world)",
  "在人間（下船以後）大約":"In the human world (after leaving the raft) it lasts about","分鐘用完；在星槎上不會少。":"minutes; on the Star Raft it doesn't drop.","下完一盤棋、解完一題，各回":"Finishing a game or solving a puzzle each restores","點。":".",
  "黑洞過關回":"Clearing a Black Hole stage restores","點，一天最多回":", with a daily limit of","離開 App 的時間也會慢慢回，跟在星槎上歇息一樣。":"Time away from the App also restores it, just like resting on the Star Raft.",
  "用完了會化墨退場，回星槎歇息：大約":"When it runs out you dissolve into ink and rest on the Star Raft: in about","分鐘回到":"minutes it is back to","點，就能再下船。":", and you can go ashore again.",
  "下完一盤棋、解完一題，各回 2。":"Finishing a game or solving a puzzle restores 2 each.","黑洞過關回 20；關掉 App 再打開就回滿。":"Clearing a Black Hole stage restores 20; closing and reopening the app refills it.",
  "用完了會化墨退場，回星槎歇息：船上每分鐘回 3，回到 15 就能再下船。":"When it runs out you dissolve into ink and rest on the Star Raft: it restores 3 per minute there, and at 15 you can go ashore again.","線上大廳、千秋盃不用定軌力。":"The online lobby and the Qianqiu Cup don't use orbit stamina.",
  "解殘局、主線過關，各得 1 點，最多存 5 點。":"Solving endgames and clearing main-story stages earn 1 each, up to 5.","進黑洞時，星芒會變成開局靈力，用掉多少扣多少。":"Entering the Black Hole turns starglow into starting spirit; only what is used is spent.","提示照舊免費，不用花星芒。":"Hints stay free; they never cost starglow.",
  "修為愈高，這三樣都會慢慢長。進黑洞時，身上的星芒會變成開局靈力。":"All three grow as your cultivation rises. Entering the Black Hole turns your starglow into starting spirit.",
  "下了船，每走一會兒就要花一點定軌力；下完一盤棋、解完一題都能補回來。":"Off the raft, walking around slowly uses orbit stamina; finishing a game or solving a puzzle tops it up.","在人間走動，每過一會兒就要花一點定軌力；下完一盤棋、解完一題都能補回來。":"Moving around the human world slowly uses orbit stamina; finishing a game or solving a puzzle tops it up.",
  "定軌力微弱，星槎旅人要歇一會兒啦。":"Orbit stamina is low - time for the raft traveler to rest a while.","在星槎上歇息，回到 15 就能再下船。":"Resting on the Star Raft; at 15 you can go ashore again.","在星槎上歇息：每分鐘回 3，回到 15 就能再下船":"Resting on the Star Raft: restores 3 per minute; at 15 you can go ashore again",
  "人間會用，星槎會回":"Drains in the human world, refills on the Star Raft","滿格加成":"Full bonus","穩定加成":"Steady bonus","未達加成":"No bonus yet","歸零會化墨退場":"At 0 you dissolve into ink","人間":"Human world","／分":"/min","下棋解題":"Games & puzzles","下棋／解題":"Games / puzzles","黑洞過關":"Black Hole clear","歸零回星槎":"At 0: back to the raft","黑洞對局裡不扣定軌力。":"Black Hole games don't use orbit stamina.","心定則棋穩：定軌力一半以上，下棋、解題得到的修為多一成；滿格多兩成。":"Steady mind, steady play: with orbit stamina at half or more, games and puzzles give 10% more XP; when full, 20% more.","解題過關得，星宿黑洞用":"Earn it from puzzles and stages; spend it on stars and Black Holes","來源":"Earn","用途":"Spend","主線":"Main story","星宿":"Lunar mansions","點／宿":"each","已點亮":"Lit","黑洞開局靈力":"Black Hole starting spirit","在觀星臺可以點亮二十八宿星圖：每宿 2 點。":"At the Observatory you can light up the Chart of the 28 Lunar Mansions: 2 points per mansion.","最多補到靈力上限。":"It fills up to your spirit cap at most.","修為越高，三項越強":"More XP, stronger in all three","星芒變開局靈力":"Starglow becomes starting spirit","定軌力細則":"Orbit stamina details","星芒細則":"Starglow details","黑洞細則":"Black Hole details","快回星槎":"Head back to the raft soon","定軌力用完了":"Orbit stamina used up","這一盤下完、這一題解完，就要回星槎歇息。":"After this game or puzzle you'll return to the Star Raft to rest.","化墨退場中":"Dissolved into ink","下船倒數":"Ashore in","分鐘":"min","可下船":"Go ashore","平日體力已關閉":"Daily stamina is off","不扣、不退場、無加成":"No drain, no ink exit, no bonus","平日體力已在設定裡關掉：定軌力不扣、不會化墨退場，也沒有「心定則棋穩」修為加成。":"Daily stamina is turned off in Settings: orbit stamina doesn't drain, you won't dissolve into ink, and there's no \"steady mind\" XP bonus.",   /* 11/14 角色卡視覺化（07dgl） */
  "臺灣暗棋":"Taiwanese Dark Chess","暗棋規則":"Dark Chess rules","完整規則":"Full rules","暗棋是在臺灣很流行的象棋玩法：棋子先蓋著，翻開才知道是哪一顆。":"Dark chess is a xiangqi game that is very popular in Taiwan: all pieces start face down, and you only find out what a piece is when you turn it over.","翻開才知道是哪顆棋；大吃小，兵能吃帥，炮要隔一顆跳著吃。":"Turn a piece over to see what it is. Bigger captures smaller, a soldier can capture the general, and a cannon captures by jumping over one piece.","32 顆棋蓋在 4×8 格裡，輪流翻棋或走棋；大可吃小、同級可吃，兵可吃帥、帥不可吃兵，炮隔一子跳吃，不連吃；50 手沒有吃子也沒有翻棋就算和棋。":"32 pieces lie face down on a 4×8 board. Take turns turning a piece over or moving one. A piece can capture smaller or equal pieces; a soldier can capture the general, but the general cannot capture a soldier; a cannon captures by jumping over exactly one piece; only one capture per turn. If 50 moves pass with no capture and no piece turned over, the game is a draw.","棋子大小：帥（將）＞仕（士）＞相（象）＞俥（車）＞傌（馬）＞炮（包）＞兵（卒）。":"Piece ranks: General > Advisor > Elephant > Chariot > Horse > Cannon > Soldier.","輪到你時，翻開一顆蓋著的棋，或把自己的一顆棋走一格（上下左右）。第一顆翻出什麼顏色，翻的人就執那一色。吃光對方，或對方輪到時翻不了也走不了，就贏了。":"On your turn, turn over a face-down piece or move one of your pieces one square (up, down, left or right). Whoever turns over the first piece plays that piece's color. You win by capturing all of the opponent's pieces, or when the opponent cannot turn over or move anything on their turn.","先翻，才知命。":"Turn it over to learn your fate.","頭一翻就是帥？好兆頭。":"A general on the very first flip? Good omen.","頭一翻就是將？好兆頭。":"A general on the very first flip? Good omen.","小兵也能扳倒大帥，這就是暗棋。":"Even a little soldier can topple the general. That's dark chess.","茶還熱著，再翻一局。":"The tea is still warm. Flip another game.","未定":"Not yet","紅":"Red","黑":"Black","（新手）":"(Beginner)","（一般）":"(Normal)","電腦難度":"Computer level","一般":"Normal","新手：電腦偶爾會看漏、走錯，適合剛學。":"Beginner: the computer sometimes misses things or makes mistakes. Good for learning.","一般：電腦會認真算。":"Normal: the computer thinks it through.","電腦難度：新手":"Computer level: Beginner","電腦難度：一般":"Computer level: Normal","暗棋棋盤":"Dark chess board","空格":"empty","蓋著的棋":"face-down piece","吃！":"Capture!","你吃到：":"You captured:","電腦吃到：":"Computer captured:","輪到你（紅）：翻一顆，或走一步。":"Your turn (Red): turn a piece over or make a move.","輪到你（黑）：翻一顆，或走一步。":"Your turn (Black): turn a piece over or make a move.","輪到你：先翻一顆，翻出什麼顏色你就執那一色。":"Your turn: turn a piece over first. You will play the color it shows.","電腦思考中":"Computer is thinking","這顆現在走不了，也吃不到。":"This piece can't move or capture right now.","那是電腦的棋。先點你自己的棋，再點要去的地方。":"That's the computer's piece. Tap one of your own pieces first, then tap where it should go.","這局電腦贏了":"The computer won this game","電腦的棋子被你吃光了。":"You captured all of the computer's pieces.","你的棋子被吃光了。":"All of your pieces were captured.","電腦沒有棋可走了。":"The computer has no moves left.","你沒有棋可走了。":"You have no moves left.","你認輸了。":"You resigned.","回茶坊":"Back to Teahouse","開始翻棋":"Start","規則":"Rules","認輸？":"Resign?","認輸的話，這局算輸。":"If you resign, this game counts as a loss.","這局電腦先翻。":"The computer goes first this game.","這局你先翻。":"You go first this game.","這局電腦先翻（新手）":"The computer goes first this game (Beginner)","這局你先翻（新手）":"You go first this game (Beginner)","這局電腦先翻（一般）":"The computer goes first this game (Normal)","這局你先翻（一般）":"You go first this game (Normal)","接著上次那一局":"Picking up your last game",   /* 11/14 西市聽雨茶坊臺灣暗棋（07xsd） */
  "← 西市":"← West Market","觀星臺 →":"Star Terrace →","往左看：西市":"Look left: West Market","往右看：觀星臺":"Look right: Star Terrace","往左看":"Look left","往右看":"Look right","往左看：回到苑中":"Look left: back to the Garden","往右看：回到苑中":"Look right: back to the Garden",   /* 11/14 首頁三屏長卷（07hmp） */
  "下船後會慢慢用掉，回星槎就補回來":"Drains slowly once ashore; refills on the Star Raft","快用完了，回星槎歇一下吧":"Almost out. Rest on the Star Raft for a bit","這盤下完，就回星槎歇息":"After this game, back to the Star Raft to rest","化墨退場中・":"Dissolved into ink · ","分鐘後可以下船":"min until you can go ashore","解殘局、過主線章節就會得到":"Earned by solving endgames and clearing story chapters","現在滿格，下棋、解題得到的修為":"Full now: XP from games and puzzles","現在一半以上，下棋、解題得到的修為":"Half or more now: XP from games and puzzles","到一半以上，下棋、解題得到的修為":"At half or more, XP from games and puzzles","；滿格":"; when full","修為越高，三項越強；身上的星芒進黑洞會變成開局靈力。":"More XP makes all three stronger; your Starglow becomes starting spirit in the Black Hole.","黑洞過關回 20，一天最多回 20；關掉 App 再打開就回滿。":"Clearing a Black Hole stage restores 20, up to 20 a day; closing and reopening the App refills it.",   /* 11/14 角色卡極簡版（07dgl） */
  "紅血":"Red","每回合回靈":"Spirit per round","藍血":"Blue","攻擊力":"Attack","防禦力":"Defense","修為越高，攻擊力和防禦力越強（黑洞裡用）":"Higher XP makes Attack and Defense stronger (used in the Black Hole)","修為越高，五項越強；身上的星芒進黑洞會變成開局靈力（1 點換 10 靈）。":"More XP makes all five stronger; your Starglow becomes starting spirit in the Black Hole (1 point = 10 spirit).",   /* 11/14 角色卡五項：紅血（定軌力）、藍血（星芒）、攻擊力、防禦（07dgl） */
  "星淵靈氣入體，旅人精神百倍！":"Abyss spirit flows in - the traveler is full of energy!","化墨退場中：在星槎上歇到 15 才能再下船。":"Dissolved into ink: rest on the Star Raft until 15 before going ashore.","定軌力用完了：這一盤下完、這一題解完，就要回星槎歇息。":"Orbit stamina is used up: after this game or puzzle you'll return to the Star Raft to rest.",
  "跑了一天的馳道，車輪都要轉不動了……歇一會兒吧。":"A whole day on the imperial roads - even the wheels can barely turn... let's rest a while.","渡口的船都靠岸了，我們也該歇一歇啦！":"All the ferry boats have docked - time for us to rest too!","哈——欠！我說話都小聲了，這可不得了，快休息！":"Yaaawn! Even my voice has gone quiet - that's serious, let's rest!",
  "草原的風都吹不走睡意了，我們回星槎睡一覺吧。":"Not even the grassland wind can blow my sleepiness away - let's go back to the raft and nap.","呼……人間的風有點重，我緩一緩就好。":"Phew... the air down here feels heavy. I just need a moment.","……休整，是為了下一場勝仗。":"...Resting is for the next victory.","跑了一整天的腿，腳都軟了，今天先到這兒吧！":"Running errands all day, my legs are jelly - let's stop here for today!",
  /* 平日體力 11/13 晚：設定開關、二十八宿星圖（07dgl-stamina.js） */
  "平日體力":"Daily stamina","平日體力（定軌力／星芒）":"Daily stamina (orbit stamina / starglow)","已關閉":"Off","二十八宿":"28 Lunar Mansions","二十八宿星圖":"Chart of the 28 Lunar Mansions","觀星客":"Stargazer",
  "解殘局、主線過關，各得 1 點，最多存 20 點。":"Solving endgames and clearing main-story stages earn 1 each, up to 20.","星芒從解殘局、主線過關得來。":"Starglow comes from solving endgames and clearing main-story stages.",
  "東方蒼龍":"Azure Dragon of the East","北方玄武":"Black Tortoise of the North","西方白虎":"White Tiger of the West","南方朱雀":"Vermilion Bird of the South",
  "點一顆星：已點亮的看說明，還沒點亮的花星芒點亮。":"Tap a star: lit ones show their notes; unlit ones cost starglow to light.",
  "已打開平日體力：定軌力回滿，在人間會慢慢用掉":"Daily stamina on: orbit stamina refilled; it slowly drains in the human world","已關閉平日體力：定軌力不扣、不會化墨退場；星芒照常":"Daily stamina off: no drain and no ink exit; starglow works as usual",
  "想再打開：設定 → 👘 換造型，裡面的「平日體力」。":"To turn it back on: Settings → 👘 Outfit, then \"Daily stamina\".",
  /* 黑洞塔防爽度第一批（07bht-td.js、park3d 塔防固定鏡頭，開發者 11/14）：視角、對峙資訊列、輔助列、打擊演出跳字 */
  "全局俯視":"Overview","臨陣斜角":"Battle angle","純淨平面":"Flat board","68° 看全盤":"68°, whole board","48° 看立體":"48°, see the 3D pieces","2D 平面棋盤":"2D flat board",
  "手機轉成橫向，星盤會更大":"Turn your phone sideways for a bigger star board","視角":"View","點一下換下一種":"tap for the next one","星樞推演中":"Star Pivot is thinking",
  "星門本回合落子":"Star gate drops this round","星門已盡":"No more star gates","目前沒有選取":"Nothing is selected","✕ 取消選取":"✕ Deselect","絕招":"Ultimate",
  "更多：認輸、重開本關、戰鬥演出":"More: resign, restart stage, battle effects","戰鬥演出":"Battle effects","完整":"Full","簡化":"Simple","重開本關":"Restart stage","重開":"Restart","繼續下棋":"Keep playing",
  "這一盤會放掉，用同樣的招重新開局。":"This game will be abandoned and restarted with the same moves.","等星樞走完，再幫你看":"Wait for the Star Pivot to move, then I'll take a look",
  "站上星門，把援軍堵住":"Stand on the star gate to block reinforcements",
  "奇謀連擊 ×2":"Clever Combo ×2","星樞潰散！":"The Star Pivot collapses!","破陣！":"Formation broken!","打倒星樞卒將！":"Star Pivot Pawn General defeated!","卒海過河":"Pawn Tide","殘卒反星":"Last Pawn Strikes Back","引力撕裂":"Gravity Rift",
  "將軍（扣 5 元氣）":"Check (−5 vitality)","連環逼宮（扣 7 元氣）":"Chain Check (−7 vitality)","星樞卒將":"Star Pivot Pawn General",
  "點棋子走棋":"Tap a piece to move","也可以拖曳":"or drag it","右上 👁 換視角":"👁 at top right changes the view",
  "完整＝草書招名 1.2 秒＋法器共鳴＋擒子停格、微震；簡化＝草書 0.8 秒、少停格；關閉＝不播草書與震動，只留文字。手機設了「減少動態」一律用「關閉」這一版。放招演出中點一下畫面也能直接結算。":"Full = 1.2 s calligraphy + artifact resonance + hit-stop and a light shake on captures; Simple = 0.8 s calligraphy, less hit-stop; Off = no calligraphy or shaking, text only. If your phone has Reduce Motion on, Off is always used. Tap the screen during a cast to resolve it right away.",
  "星淵初探":"First Look into the Abyss","墨河微瀾":"Ripples on the Ink River","星門乍現":"Star Gates Appear","雙門夾道":"Twin Gates","星樞列陣":"Star Pivot in Formation","守關・星樞卒將":"Gate Boss · Star Pivot Pawn General",
  /* 黑洞塔防爽度第二批（07bht-td.js、07dgl-stamina.js、07gxt-guanxing.js，開發者 11/14）：星塵天賦、結算三星與評語、七星再來一場、星淵急襲、黑洞的定軌力 */
  "星淵大捷・完勝歸來":"Abyss Triumph · A Flawless Return","力克星樞・險中求勝":"Star Pivot Overcome · A Narrow Win","殘血破陣・絕處逢生":"Last-Gasp Breakthrough · Back from the Brink","星局未竟・重整旗鼓":"Star Game Unfinished · Regroup and Return","兵不血刃，星樞大陣在你面前如入無人之境！":"Not a drop of blood spilled - you walked through the Star Pivot's formation as if it were empty!","招式與棋路完美契合，這局的節奏堪稱典範。":"Your skills and your moves fit together perfectly - this game's rhythm was a model.","星門未開便已定局，你把每一顆子都護得好好的。":"It was decided before the star gates even opened, and you kept every piece safe.","雖然防線一度吃緊，但關鍵時刻的那步擒子扭轉了乾坤。":"Your line was tight for a while, but that key capture turned the tide.","有驚無險！若能再早兩步封住星門，這局會更輕鬆。":"A close call! Seal the star gates two moves earlier and this one gets easier.","頂住了星樞的猛攻，這份定力值得再挑戰更高難度！":"You held off the Star Pivot's onslaught - that composure is ready for a tougher challenge!","差一點就被星樞翻盤了！好在最後一擊精準命中要害。":"The Star Pivot nearly turned it around! Luckily your last strike hit the weak spot.","真是驚心動魄的一局！建議回頭點亮「厚土固元」天賦增加容錯。":"What a nail-biter! Try lighting the 'Solid Earth' talent for more room for error.","贏得極其艱難，但也證明了你絕不輕言放棄的棋風！":"A hard-fought win - and proof that you never give up!","星樞攻勢太猛，別氣餒，點顆天賦再回來討回公道！":"The Star Pivot pushed hard. Don't lose heart: light a talent and come back for a rematch!","這局敵子過河太快，下次試著用炮架火網先削弱他們吧。":"Enemy pieces crossed the river too fast this time. Next time, wear them down first with your cannon fire net.","勝敗乃兵家常事，點擊重打，剛才的失誤一定能補回來！":"Win some, lose some. Tap to play again - you can make up for that slip!","車輪還沒停呢！剛才那條直線我還能衝得更快，再跑一趟！":"The wheels haven't stopped yet! I can charge down that straight line even faster - one more run!","渡口的風正順，星河也還亮著，趁現在我們再擺一局吧！":"The ferry wind is fair and the star river still shines - let's set up another game while we can!","嘿嘿，沒有打雷只有滿天星火，這仗打得真痛快，再放一輪！":"Heh, no thunder, just a sky full of star sparks - what a great fight! Let's fire off another round!","草原上的雄鷹從不嫌飛得遠，這點風浪算什麼，再來比過！":"The grassland eagle never minds flying far. These waves are nothing - let's go again!","咳……我氣息還穩得很，剛才那步棋我還有更好的解法，再試一次！":"Ahem... my breath is still steady. I had a better answer for that move - let me try again!","陣腳已穩，護主之責未盡。只要你還要下，我隨時奉陪到底。":"Our footing is firm, and my duty to guard you isn't done. As long as you want to play, I'm with you.","別看我個子小，剛才我也立大功啦！快開下一局，我還要往前衝！":"I may be small, but I did great just now too! Start the next game - I want to keep charging!","星火初燃":"First Spark","開局靈力 +10":"+10 spirit at the start","厚土固元":"Solid Earth","元氣上限 +8":"+8 max vitality","鋒芒畢露":"Sharp Edge","小子吃大子，再回 10 靈力（每回合 1 次）":"When a smaller piece takes a bigger one, gain 10 more spirit (once per round)","星陣護體":"Star Ward","第一顆己子被吃時，回 20 靈力":"When your first piece is captured, regain 20 spirit","被擒":"Lost","被擒不超過 2 顆":"No more than 2 pieces lost","護好自己的子；敵子過河、停進九宮都會扣你的元氣":"Protect your pieces; enemy pieces across the river or in your palace drain your vitality","這盤封招一輪":"No skills on this board for one round","將軍也會扣星樞的元氣":"Checks also drain the Star Pivot's vitality","招式（全隊已學會的都會帶上場）":"Skills (everything your team has learned comes along)","過關（吃光卒也算）":"Clear (capturing every pawn also counts)","過關（援軍都擋下來、入侵卒清光也算）":"Clear (holding off every wave and clearing the invaders also counts)","這一關不用打穿星核：吃光卒就過關":"No need to break the core here: capture every pawn to clear","這一關不用打穿星核：援軍都擋下來、入侵卒清光就過關":"No need to break the core here: hold off every wave and clear the invaders to clear","陣眼子第一次被吃，靈力不歸零，只扣 20":"The first time your formation eye is captured, spirit isn't wiped out - you only lose 20","奇謀連鎖":"Clever Chain","奇謀連擊再多扣 2（一次最多扣 12）":"Clever Combo takes 2 more (at most 12 at a time)","赤焰火網":"Blazing Net","炮打出的破甲，用過再留 1 回合":"Armor breaks from your cannons stay 1 more round after use","七星共鳴":"Seven Stars Resonance","每 2 顆過河的己方子，回合結束回 1 元氣（每回合最多 2）":"For every 2 of your pieces across the river, regain 1 vitality at the end of the round (up to 2 per round)","星塵":"Stardust","天賦":"Talents","星塵天賦":"Stardust Talents","已用":"Used","點亮":"Lit","回選關":"Back to stages","全部重置（星塵全退）":"Reset all (full stardust refund)","要點下一層，先點亮上一層的一個。":"To use the next tier, first light one talent in the tier before it.","天賦只在黑洞有用，線上和一般對局不受影響。":"Talents only work in the black hole; online and regular games are not affected.","不在對局裡時，可以免費全部重置，星塵全退。":"Outside a game you can reset everything for free and get all your stardust back.","先點亮上一層的一個天賦":"Light one talent in the previous tier first","已經點亮了":"Already lit","沒有這個天賦":"No such talent","星塵不夠":"Not enough stardust","還沒有點亮的天賦":"No talents lit yet","星淵急襲":"Abyss Raid","中局殘陣":"Midgame position","才開星淵急襲":"to open the Abyss Raid","換一場急襲":"Another raid","可挑戰":"Open","過關得星塵：三星是過關、被擒不超過 2 顆、在規定回合內過關。星塵拿去點天賦（只在黑洞有用）。":"Clearing a stage earns stardust. The three stars are: clear it, lose no more than 2 pieces, and clear it within the round limit. Spend stardust on talents (black hole only).","過關":"Clear","回合內":"rounds max","限時過關":"Clear in time","首通":"First clear","三星首達":"First 3 stars","急襲":"Raid","共":"Total","最高一擊":"Best hit","最高連擊":"Best streak","返回星盤":"Back to star map","再刷一場（＋星塵）":"Play again (+stardust)","陣眼子被擒":"Formation eye captured","只散 2 靈力":"only 2 spirit lost","人間黑洞會用，星槎會回":"Drains in the human world and the black hole, refills on the Star Raft","人間・黑洞":"Human world · Black hole","／日":"/day","黑洞過關回定軌力，一天最多 20。":"Clearing a black hole stage restores orbit stamina, up to 20 a day.","定軌力用完時，黑洞入口也會關。":"When orbit stamina runs out, the black hole entrance closes too.","定軌力用完了，黑洞入口先關著":"Orbit stamina is used up, so the black hole entrance is closed for now","定軌力用完了，黑洞入口先關著：這盤下完先回星槎歇息":"Orbit stamina is used up, so the black hole entrance is closed: after this game, rest on the Star Raft","定軌力用完":"orbit stamina used up","暫時關閉":"temporarily closed","雙炮巡河":"Twin Cannons on Patrol","單車破陣":"Lone Chariot Breakthrough","馬炮爭先":"Horse and Cannon Race","雙車對峙":"Twin Chariots Face Off","兵臨城下":"Soldiers at the Gates","九宮危局":"Palace in Peril","單騎救主":"Lone Rider to the Rescue","炮鎮中路":"Cannon Holds the Center","雙馬盤河":"Twin Horses at the River","殘局對攻":"Endgame Exchange","左翼突破":"Left-Wing Breakthrough","星門夾擊":"Star Gate Pincer",
  "沈方庭":"Shen Fangting","步越溪":"Bu Yuexi","未解鎖":"Locked","下一關":"Next stage",
  /* 觀星臺（07gxt-guanxing.js，開發者 11/13） */
  /* 黑洞塔防練習賽（07bhtl-tdlearn.js，開發者 11/13） */
  "鐵連城":"Tie Liancheng","練習賽":"Practice match","星淵試陣":"Abyss Trial","練習賽・星淵試陣":"Practice match · Abyss Trial","約 2 分鐘・不算輸贏":"About 2 minutes · no win or loss recorded",
  "吃過河的卒、堵星門、放招、認陣眼子":"Take the river-crossing pawn, block the star gate, cast a move, meet your formation eye","已練過":"Practiced","推薦先練":"Recommended first",
  "第一次來星淵？":"First time in the Star Abyss?","先練一盤":"Practice one game first","我會了，直接選關":"I know how, pick a stage","跳過練習":"Skip practice","練習賽說明":"Practice guide",
  "練習賽・過關":"Practice match · cleared","開始第 1 關":"Start stage 1","再練一次":"Practice again","練習賽先到這裡":"That's it for practice","直接選關":"Pick a stage","繼續練":"Keep practicing","再玩一次練習賽":"Play the practice match again",
  "這裡的棋，跟人間不太一樣。我先帶你走一盤，大約兩分鐘。":"Chess here is a little different from the human world. Let me walk you through one game, about two minutes.",
  "練習賽不算輸贏，也不扣任何東西。":"The practice match records no win or loss and costs nothing.","跳過練習，直接去選關？":"Skip practice and go pick a stage?","之後在關卡卡片最上面還能再練。":"You can practice again from the top of the stage cards later.",
  "醒醒，這裡是星淵的棋盤。":"Wake up, this is the board of the Star Abyss.","對面下黑棋的，是這座星盤的主人，叫星樞。":"The one playing black across from us is the master of this star board, the Star Pivot.",
  "上面紫色長條是星樞的元氣，下面紅色的是我們的。元氣就像血——把星樞的元氣打到 0，我們就贏。":"The purple bar on top is the Star Pivot's vitality; the red one below is ours. Vitality is like health - bring the Star Pivot's to 0 and we win.",
  "看那顆卒，已經過河，跑到我們這邊了。":"Look at that pawn, it has crossed the river onto our side.","過了河的子，每回合都會咬掉我們 1 點元氣。":"A piece that has crossed the river bites 1 vitality from us every round.","用中兵吃掉它！":"Capture it with the middle pawn!",
  "吃子會扣星樞的元氣，還多 10 點靈力——就是你名字旁邊那條藍色的靈力條。":"Capturing takes vitality from the Star Pivot and gives us 10 spirit - that's the blue spirit bar next to your name.",
  "哎呀，星樞也會吃我們的子，被吃一樣扣元氣。":"Oops, the Star Pivot captures our pieces too, and that costs us vitality as well.","那顆卒還站在河這邊，剛剛又咬了我們 1。":"That pawn is still on our side of the river, and it just bit us for 1 again.",
  "紫色轉圈的是星門。星樞的棋子不會一次到齊，會從星門一顆一顆掉下來。":"The spinning purple circle is a star gate. The Star Pivot's pieces don't arrive all at once; they drop in one by one through star gates.",
  "圈上的數字是倒數，數到 0 就落下。":"The number on the circle is a countdown; at 0 a piece drops in.","派俥站上去，把門堵住！":"Send the chariot to stand on it and block the gate!",
  "堵住了！只要有子站在門上，援軍就下不來。":"Blocked! As long as a piece stands on the gate, reinforcements can't come down.","還有——我們的俥也過了河。過河的子，一樣每回合咬星樞 1 點。":"And our chariot has crossed the river too. Our crossed pieces bite the Star Pivot for 1 every round as well.",
  "藍條滿了！靈力每回合會自己回 10，吃子再多 10。":"The blue bar is full! Spirit refills 10 each round, plus 10 more for each capture.","滿了就能放招式。點下面發亮的招式鈕。":"When it's full you can cast a move. Tap the glowing move button below.",
  "放招不算走棋，放完還能再走一步；一回合只能放一招。":"Casting doesn't use your turn - you can still move afterwards. Only one move per round.","看招！":"Here it comes!",
  
  
  "什麼事都沒有":"Nothing happens",
  "招放得好！":"Nice cast!","星樞的元氣快見底了。":"The Star Pivot's vitality is nearly gone.","把俥橫移到中間，對準黑將——將軍會扣 5 點元氣！":"Slide the chariot to the middle and aim at the black general - a check takes 5 vitality!",
  "看星樞怎麼走……":"Let's see how the Star Pivot moves…","吃掉過河的卒":"Capture the crossed pawn","把俥走到紫色圈上":"Move the chariot onto the purple circle","點下面的招式鈕":"Tap the move button below","俥一平五，將軍":"Chariot 1 traverses to 5, check",
  "先看完說明，按「繼續」":"Finish reading first, then tap \"Continue\"","先走發亮的那一步":"Play the highlighted move first","等一下就教你放招":"Casting comes in a moment","先點下面發亮的招式鈕":"Tap the glowing move button below first","先回答上面的問題":"Answer the question above first",
  "學得真快！星淵的規矩，大概就是這些。":"You learn fast! Those are the main rules of the Star Abyss.","沒關係，隨時可以再練。":"No problem, you can practice again any time.",
  "吃掉過河的子":"Capture pieces that cross the river","站上星門，堵住援軍":"Stand on star gates to block reinforcements","靈力滿了就放招":"Cast a move when spirit is full",
  "怎麼贏：把星樞的元氣打到 0，或將死它。":"How to win: bring the Star Pivot's vitality to 0, or checkmate it.","怎麼輸：我們的元氣先到 0。":"How to lose: our vitality reaches 0 first.","正式關卡會帶上全隊已學會的招。":"In real stages your team brings every skill it has learned.",
  "點那顆發亮的卒，一劍把它打出棋盤。":"Tap the glowing pawn and strike it off the board.","卒被打掉了，再也咬不到我們。":"The pawn is gone and can't bite us anymore.","先點炮，再點底線發亮的點。":"Tap the cannon, then the glowing point on the back rank.",
  "大子遇到危險，可以這樣飛回家。":"When a big piece is in danger, it can fly home like this.","點那顆卒，用煙火把它定住。":"Tap that pawn and pin it in place with fireworks.","被定住的子，下回合不能動。":"A pinned piece can't move next round.",
  "剛剛被吃掉的兵，可以叫它回營——點那個發亮的點。":"The pawn we just lost can be called back to camp - tap the glowing point.","兵回來了！原位空著，被吃的子就能叫回來。":"The pawn is back! If its home square is empty, a captured piece can return.",
  "元氣補回來了。":"Vitality restored.","下一次扣元氣，護盾會整個擋掉。":"The shield will block the next vitality loss completely.","點炮，再點傌，兩顆子會換位置。":"Tap the cannon, then the horse, and they will swap places.","換個位置，有時候就能解圍。":"Sometimes a swap is all it takes to escape trouble.",
  "星樞要放招了！紅框的子會被波及。下回合結束前先處理，就能少扣元氣。":"The Star Pivot is about to cast! Pieces in red frames will be hit. Deal with it before next round ends to lose less vitality.",
  "星樞吃到子也會長靈力（紫色細條），夠了就會放招。":"The Star Pivot also gains spirit (the thin purple bar) when it captures, and casts when it has enough.","炮隔一顆子瞄到的敵子會破甲：下次打它，多扣 1。":"An enemy piece your cannon targets over one screen gets armor-broken: the next hit on it takes 1 more.",
  "敵子停進我們的九宮，每回合多扣 2！先把它趕走或吃掉。":"An enemy piece in our palace costs 2 more each round! Chase it out or capture it.","被將軍會扣 5 元氣（防禦可減少），先保帥。":"Being checked costs 5 vitality (Defense can reduce it) - protect the marshal first.",
  "紫色菱形是星碎格：誰踩上去，誰扣 3 元氣——我們和星樞都一樣。":"Purple diamonds are star-shard squares: whoever steps on one loses 3 vitality - us and the Star Pivot alike.",
  "有兩道門看起來一模一樣，其中一道是假門，落子時才會散掉。":"Two gates look exactly alike; one is fake and only vanishes when the piece drops.","護盾擋掉了這一次扣元氣。":"The shield blocked this vitality loss.","小盾：這顆子被吃時少扣幾點，最多撐 3 回合。":"Small shield: if this piece is captured you lose a few less points; it lasts up to 3 rounds.",
  "被定身的子，下回合不能動。":"A frozen piece can't move next round.","守關王！它的招牌招「引力撕裂」會扣 5（防禦可減少），護盾擋得住。":"Gate boss! Its signature move \"Gravity Rift\" takes 5 (Defense can reduce it), but a shield can block it.",
  "觀星臺":"Star Terrace","星淵":"Star Abyss","星淵遠征":"Abyss Expedition","十三星系":"Thirteen Systems","今日異象":"Omen of the Day","自由擺陣":"Free Setup","黑洞車輪戰":"Black Hole Gauntlet","星軌未通，敬請期待":"Star path not open yet — coming soon","回觀星臺":"Back to Star Terrace","觀星臺還沒出現":"The Star Terrace has not appeared yet",
  /* 西市（07xsm-ximarket.js，開發者 11/13） */
  "西市":"West Market","聽雨茶坊":"Rain-Listening Teahouse","領禮物":"Gifts","七星來訪":"Seven Stars Visit","找棋子":"Find the Pieces","暗棋":"Dark Chess","聽曲":"Music","還沒開張，敬請期待。":"Not open yet - coming soon.",
  "回西市":"Back to the West Market","西市還沒開市":"The West Market isn't open yet","逛逛西市":"Look around","各朝的貨色，都在這裡湊成一市。":"Goods from every dynasty gather here in one market.",
  "西市，原本是城西那座市集的名字。漢朝、唐朝的長安城都有。千秋時光之苑不屬於任何朝代，各朝的貨色就都擺到這裡來了。":"The West Market was the name of the market on the west side of the city; both Han and Tang Chang'an had one. The Garden of Time belongs to no dynasty, so goods from every dynasty have all been laid out here.",
  "國子監":"Imperial Academy","書院":"Academy","聽劍書生":"Sword Song Scholar","醉劍書生":"Sword Song Scholar","客舍":"Inn","逆旅":"Wayside inn","旗亭":"Flag Pavilion","茶肆":"Teahouse","茶坊":"Teahouse","茶樓":"Teahouse","茶館":"Teahouse",
  "博一局":"Play a game","象戲一局":"Play a game","著一局":"Play a game","著一盤":"Play a game","下一盤":"Play a game","殺一盤":"Play a game",
  "下棋與研究":"Play and study","與人對弈":"Play people","挑戰電腦":"Play the computer","下棋":"Play","線上對戰":"Online play","觀戰":"Watch","進大廳":"Enter lobby",
  "開一盤":"Start a game","開一場":"Start","報名":"Sign up","新手訓練營":"Boot camp","我的戰績":"My record","我的開局":"My openings","錯棋重練":"Mistake drills",
  "棋力測驗":"Strength test","一盞茶殘局":"Teatime endgames","猜著法":"Guess the move","象棋規則":"Rules of xiangqi","誰在線上":"Who's online",
  /* 挑戰電腦的雅間、開新局選單 */
  "初學乍練":"Novice tier","略有小成":"Developing tier","登堂入室":"Advanced tier","宗師之境":"Master tier","高手也難勝":"Hard even for experts",
  "晉級賽":"Ranked","練功房":"Practice room","盲棋":"Blindfold","十八級難度任你挑，放心試新招。":"Pick any of 18 levels and try new ideas freely.",
  "開始晉級賽":"Start ranked game","開始練習":"Start practice","開始盲棋":"Start blindfold game","執黑後走":"Black, moves second","執紅先走":"Red, moves first","已通關":"cleared",
  "不算段位、可偷看 3 次":"Unrated, 3 peeks allowed","不扣段位分":"No rank points lost","模式差在哪":"How do the modes differ","前一卷還沒通關":"previous scroll not cleared yet","尚未相遇":"Not met yet","尚未開啟":"Not opened yet","「回到當年」要從石桌往事進來：在星槎的書架打開一回，讀完點「🕰 回到當年」，就會帶你到那一盤當年的棋。":"\"Back to that year\" starts from Stone Table Tales: open a chapter on the Starship bookshelf, finish reading, then tap \"🕰 Back to that year\" to play that historic game.","📚 去書架":"📚 To the bookshelf","可以直接選，建議先贏過前一卷":"open to play; beating the previous scroll first is suggested",
  "我的晉級賽段位":"My ranked level","開不了局":"Can't start a game","晉級賽下到一半開新局會算輸。":"Starting a new game in the middle of a ranked game counts as a loss.",
  "可以接著下，或放棄那盤開新局。":"You can continue it, or abandon it and start a new game.","繼續上一盤":"Continue last game","開新局（上一盤算輸）":"New game (last one counts as a loss)",
  "開新局":"New game","點卷軸換難度":"Tap a scroll to change the level","點名牌換對手":"Tap the name plate to change opponent","段位":"Rank","選難度":"Choose level","執紅":"Play Red","執黑":"Play Black",
  "名牌，晉級賽固定對手：幻影棋客":"Name plate, ranked opponent is always the Phantom Player","名牌，按下可換對手，目前對手：":"Name plate, tap to change opponent, current opponent:",
  "按下看詳細":"tap for details","你的電腦段位":"Your computer rank","已經是最高段位":"Already at the top rank","你執":"You play","對手":"Opponent","難度":"Level","通關":"Cleared",
  "各級怎麼下":"How each level plays","開始":"Start","先走":"moves first","後走":"moves second",
  "電腦的強度跟著你的段位走，段位越高越難。用等級分的算法：跟實力差不多的電腦下，贏約 +16、輸約 −16，跟線上對戰分開記分。不能悔棋、不能提示，下到一半開新局算輸。":"The computer's strength follows your rank: the higher your rank, the harder it gets. Scoring works like a rating system: against a computer of similar strength a win is about +16 and a loss about -16, kept separate from online play. No undo, no hints, and starting a new game mid-way counts as a loss.",
  "電腦對手":"Computer opponent","想調整難度，選這位。":"Pick this one to adjust the difficulty.","冷靜不語":"Silent and calm","想練耐心找破綻，和掌櫃下一盤。":"Play the Shopkeeper to practice patience and spotting weaknesses.",
  "化繁為簡":"Simplifies","笑面掌櫃的強度校準完成後再開放晉級賽":"Ranked games with the Smiling Shopkeeper open once his strength is calibrated","可在練功房對弈":"you can play him in the Practice room",
  "兩位的完整介紹":"Full profiles of both","已選":"selected","未選":"not selected","晉級賽暫不開放":"ranked not available yet","選對手":"Choose opponent",
  "晉級賽的對手固定是幻影棋客；笑面掌櫃的強度校準完成後再開放晉級賽。想跟掌櫃下，請到練功房。":"The ranked opponent is always the Phantom Player; ranked games with the Smiling Shopkeeper open once his strength is calibrated. To play the Shopkeeper, go to the Practice room.",
  "兩位的強弱都照你選的級數；不同的是下棋的習慣。":"Both play at the level you choose; what differs is their style.",
  "水墨裡走出來的幻影，算得精、下得準，強弱隨你調。":"A phantom stepping out of an ink painting: precise, accurate, and as strong as you set it.","精準計算":"Precise calculation","強弱可調":"Adjustable strength",
  "和氣生財，精算盈虧，均勢愛兌子的茶肆老闆。":"A genial teahouse owner who counts every gain and loss and loves trading pieces in level positions.","後發制人":"Counterpunches","不戰而守":"Defends without fighting",
  "與實力相當的幻影棋客對決，爭取更高段位！":"Face a Phantom Player of similar strength and climb the ranks!",
  "算分升降段；中途離開可以回來接著下，沒下完就開新局才算輸。":"Rated, with promotion and demotion; you can leave and come back to finish, and only starting a new game before finishing counts as a loss.",
  "不扣段位分；贏了那一級蓋「通關」印。":"No rank points lost; win a level to earn its \"Cleared\" seal.",
  "不走故事也能蒙目對弈：棋盤不顯示棋子，只靠著法列和記憶跟電腦下一盤。":"Play blindfold without the story: the board hides the pieces, and you play the computer using only the move list and your memory.",
  "不算段位、不記通關；每盤可以偷看 3 次，每次 3 秒。":"Unrated and no clears; you can peek 3 times per game, 3 seconds each.",
  "想升段就進晉級賽，想練新招就進練功房，想考記性就下盲棋。":"To climb the ranks, play Ranked; to try new ideas, use the Practice room; to test your memory, play Blindfold.",
  "可回來續下；若未下完就另開新局，原局判負。":"You can come back to finish; starting a new game before finishing counts as a loss.",
  "晉級賽的對手照你的段位配：跟實力差不多的幻影棋客下，贏約 +16、輸約 −16，跟線上對戰分開記分。":"Ranked opponents match your rank: you play a Phantom Player of similar strength; a win is about +16 and a loss about -16, kept separate from online play.",
  "上一盤還沒下完":"Your last game isn't finished","茶坊深處的對弈雅間：棋桌、戰帖、棋譜、棋罐、茶爐":"A private game room deep in the teahouse: board, challenge letters, game records, piece jars, tea stove",
  "再來一盤":"Play again","同樣難度":"same level","這盤盲棋還沒下完，要重開一盤盲棋嗎？":"This blind game isn't finished. Start a new blind game?","重開盲棋":"New blind game","這盤晉級賽還沒下完，重開會算輸，確定？":"This ranked game isn't finished; restarting counts as a loss. Restart anyway?",
  "這盤還沒下完，確定重開一盤？":"This game isn't finished. Start a new one?",
  /* 對手與玩家名字（雲河七星與電腦對手；別的人名照舊用中文） */
  "幻影棋客":"Phantom Player","笑面掌櫃":"Smiling Shopkeeper","掌櫃真功夫":"Shopkeeper, full strength",
  "掌櫃拿出真本事：強度照公開大師對局的勝率校準過，不跟著等級變。":"The Shopkeeper plays for real: his strength is calibrated against win rates in public master games and does not follow the level.","小帥":"Xiao Shuai","小師妹":"Xiao Shimei","齊轍":"Qi Zhe","田飛燕":"Tian Feiyan",
  "雷借花":"Lei Jiehua","駱躍梅":"Luo Yuemei","電腦":"Computer","對方":"Opponent","你":"You","紅方":"Red","黑方":"Black","職業頂尖":"top professional",
  "練習":"Practice","朝代擂台":"Dynasty Arena","走去驛站":"Walk to the inn","這盤已經結束":"This game is over","還沒輪到你":"It's not your turn yet","聲控走棋":"Voice moves",
  "驛站的棋友":"Inn player","石桌往事":"Stone Table Tales","園子裡的路人棋友":"Garden passer-by","黑洞星盤":"Black-hole star board","不計分":"unrated","幻譜星門":"Phantom star gate",
  "第十四顆":"The fourteenth","鏡像":"Mirror","星樞":"Star Pivot","🏮 官階":"🏮 Rank","官階":"Rank","🏛 官階":"🏛 Rank",
  /* 段位與難度說明（local.js 的 RANKS、LVDESC） */
  "新手":"Novice","全力":"Full strength","常常亂走":"often plays randomly","會漏子":"sometimes hangs pieces","偶有失誤":"makes occasional mistakes","小失誤":"makes small mistakes",
  "很少失誤":"rarely makes mistakes","幾乎不失誤":"almost never makes mistakes","不放水":"no mercy","人類幾乎贏不了":"nearly unbeatable for humans","段位與開新局":"Rank and new game","換難度":"Change level",
  /* 對局頁：工具列、狀態列、確認框 */
  "寶物":"Items","悔棋":"Undo","新局":"New","認輸":"Resign","檢討":"Review","擺盤":"Setup","偷看":"Peek","思考中":"Thinking","已預走":"Premove set","被將軍":"in check","⚠ 被將軍！":"⚠ Check!",
  "提示":"Hint","輪到你":"Your move","落子":"Move","可以走這裡":"You can move here","移到要去的格子":"Move to your target","這裡不能走":"Can't move here","輪到你走":"Your move","輪到電腦":"Computer's move","等電腦":"Waiting for the computer","電腦想太久了？":"Computer taking too long?","重新開一局":"Start a new game","還原大小":"Reset zoom","兩指往內捏，就能縮回原本大小":"Pinch in with two fingers to zoom back out","確定認輸？":"Resign this game?",
  "悔棋以後，這一盤不算進「我的棋力」（輸贏照常算）。":"After an undo, this game no longer counts toward \"My strength\" (the result still counts).","用悔棋符":"Use undo token",
  "你還沒走棋，不用悔棋":"You haven't moved yet; nothing to undo","沒有悔棋符了":"No undo tokens left","這個難度不限次數":"unlimited at this difficulty",
  "均勢":"Even","雙方差不多":"roughly equal","領先非常多":"far ahead","能將死對方":"can force checkmate",
  /* 著法評語（00-util QC） */
  "妙著":"Brilliant","正著":"Best","穩著":"Good","緩著":"Slow","失著":"Mistake","敗著":"Blunder",
  /* 結果視窗與結果原因（core.js、local.js） */
  "你贏了":"You won","和局":"Draw","這盤輸了":"You lost this one","將死":"Checkmate","獲勝":"Victory","落敗":"Defeat","困斃":"Stalemate (no legal moves)","你認輸":"You resigned","紅方認輸":"Red resigned","黑方認輸":"Black resigned",
  "雙方同意和棋":"Draw by agreement","雙方均無進攻子力":"Neither side has attacking pieces left","中途離開，算輸":"Left mid-game; counted as a loss","循環待核，同意和局":"Repetition under review; draw agreed",
  "遊戲自然限著：60 回合未吃子":"Move limit: 60 moves without a capture","超時":"Time out","看看棋盤":"View board","再來一局":"Play again","挑戰下一級":"Next level",
  "看懂這盤最關鍵的一步":"Understand the key move of this game","復盤：看懂這盤最關鍵的一步":"Review: the key move of this game","再挑戰一盤":"Play another ranked game","再挑戰一次":"Try again","修為":"XP",
  "雙方還沒各走一步，這盤不計分":"Neither side has made a move yet, so this game is unrated","這盤是快速對局，不算段位分。":"This was a quick game; it doesn't count toward your rank.",
  "你在看不見的棋盤上，走出了一盤清清楚楚的勝局。":"You won a crystal-clear game on a board you couldn't see.","看不見棋子也守成和局，記盤功力不錯。":"You held a draw without seeing the pieces. Good board memory.",
  "這盤棋沒守住，但你已經把棋盤放進心裡了一步。":"You didn't hold this one, but the board is one step closer to living in your mind.",
  "盲棋不算段位、不記通關，也不算進「我的棋力」。":"Blindfold games are unrated, don't mark levels as cleared, and don't count toward \"My strength\".",
  "練習成功":"Practice complete","這題沒下贏":"Not won this time","這步練會了":"You've learned this move","從這步重下":"Replay from this move","回到錯棋列表":"Back to mistake list",
  "不算戰績":"not counted in your record","這步已經練會了":"you've already learned this move","循環待核":"Repetition under review","同意和局":"Accept draw","悔一步變著":"Undo one move and vary","繼續下":"Keep playing",
  /* 設定頁 */
  "角色":"Character","棋盤":"Board","聲音":"Sound","系統":"System","文字":"Language","字體":"Font","字級":"Text size","深淺色":"Light / dark","棋規":"Rules","電腦下棋節奏":"Computer pace",
  "對手形象":"Opponent look","棋子樣式":"Piece style","3D 園子棋盤":"3D garden board","快棋模式":"Blitz mode","我的棋力":"My strength","擬真":"Realistic","快速":"Fast","預走":"Premove","左撇子單手模式":"Left-handed mode","純淨畫面":"Clean screen","老闆鍵":"Boss key","震動回饋":"Haptics","高對比棋子":"High-contrast pieces",
  "色弱模式":"Color-blind mode","專注棋盤模式":"Focus board mode","棋盤的朝代樣式":"Dynasty board style","棋盤風格":"Board style","更多設定":"More settings","走棋顯示與特效":"Move display and effects",
  "棋子聲":"Piece sounds","語音報子":"Voice calls","氛圍":"Ambience","走一步":"Make a move","吃子":"Capture","將軍":"Check","開局動畫":"Opening animation",
  "朝代配色":"Dynasty colors","淺色／深色":"Light / dark","試看棋盤":"Board preview","🖌 字體":"🖌 Font and language","本命棋子":"Signature piece","換造型":"Change outfit","3D 立繪":"3D portrait",
  "語音報棋":"Voice calls","修正紀錄":"Fix log","關於":"About","換手機":"Move to a new phone","意見回饋管理":"Feedback admin","切換成英文":"Switching to English",
  /* 讀螢幕（01-board、11b-a11y）：格子、選子、盤面 */
  "讀出盤面":"Read the board","棋盤，每一格可以點選":"Board, every square can be selected","取消選取":"Deselected","沒有地方可以走":"no legal moves","已選取":"selected",
  "可以吃":"can capture","可以走到這裡":"can move here","剛走到這裡":"just moved here","預定落點":"planned destination","再按一次落子":"press again to move","空":"empty",
  "還沒有走棋":"No moves yet","還沒有擺棋子":"No pieces on the board","沒有棋子":"no pieces","你的時間到了":"Your time is up","你的時間到了，超時":"Your time is up: time out","頁面":"Page",
  /* 設定頁：開關底下的說明小字、各列、提示（05-settings、11b-a11y、07f、07w7） */
  "還沒取名字":"No name yet","換一顆棋子":"Change your piece","從主畫面點圖示打開：全螢幕、沒網路也能下棋":"Open it from the home screen icon: full screen, and you can play offline","開發中":"in development","檢查更新":"Check for updates","新版由 App Store 更新":"Updates come from the App Store","新版由應用程式商店更新":"Updates come from the app store","語言":"Language",
  "語言 Language":"Language","用在哪裡":"Used for","送出玩家登記給開發者":"Send player registration to the developer","匿名記錄卡住的地方":"Anonymously record where I get stuck","匿名送出對局評分":"Send game scores anonymously","校正分數用":"for score calibration",
  "匿名送出學習進度":"Send learning progress anonymously","新手引導":"onboarding","作答":"answers","成長曲線":"growth curve","大廳顯示我的城市":"Show my city in the lobby","不顯示":"Don't show","申請刪除我在伺服器上的資料":"Request deletion of my data on the server",
  "每天自動送匿名健康摘要":"Send an anonymous health summary daily","預設關。打開後每天最多一次，把錯誤次數、卡頓、啟動時間、App 版本、裝置類型送給開發者；不含名字、裝置代號、棋譜、存檔":"Off by default. When on, at most once a day it sends error counts, stutters, startup time, app version and device type to the developer; no names, device ID, game records or saves",
  "本機使用與健康紀錄":"Usage and health log on this device","開發者模式":"Developer mode","一般玩家不用打開。打開後才會顯示連線電腦、AI 對戰等開發者功能":"Regular players don't need this. Turning it on shows developer features such as connecting to a computer and AI matches",
  "看所有回饋和截圖，決定玩家的回饋要不要修":"See all feedback and screenshots and decide what to fix","連線到開發者的電腦":"Connect to the developer's computer","看 AI 對戰、同步大師棋譜":"Watch AI matches, sync master games","開發者測試台":"Developer test bench",
  "重置虛擬玩家":"Reset virtual players","32 位棋友的積分、戰績、練習紀錄歸零；舊資料留在電腦上":"Reset the ratings, records and practice logs of the 32 virtual players; old data stays on the computer","舊手機產生碼":"Old phone: get code","新手機輸入碼":"New phone: enter code",
  "只換棋盤和棋子的樣子；要去別的朝代，請到雲河星槎。":"Only changes how the board and pieces look; to visit another dynasty, go to the Star Raft.","面板、對局文字、小說都跟著放大；棋盤上的棋子不變。":"Panels, game text and stories get bigger; pieces on the board stay the same.",
  "擬真：照局面難易決定想多久——開局 1～2 秒、一般 2～5 秒、難局最多 8 秒，只有一兩步可走時 1 秒內，像真人在想。快速：每步 1 秒左右（專2-2、專3 照引擎約 3、6 秒）。":"Realistic: thinking time follows how hard the position is: 1-2 s in the opening, 2-5 s normally, up to 8 s in hard positions, and under 1 s when only one or two moves are possible, like a person thinking. Fast: about 1 s per move (Expert 2-2 and Expert 3 still take about 3 and 6 s, the engine's own time).",
  "動畫縮到最短、略過吃子／將軍／開局特效，電腦用快速節奏":"Shortest animations, skips capture / check / opening effects, and the computer plays at fast pace","電腦或對方還在想時，先點棋子和落點排好下一步，輪到你就自動走（平面、3D 園子、線上對局都可以）":"While the computer or your opponent is thinking, tap a piece and a square to queue your next move; it plays automatically on your turn (flat board, 3D garden and online games)",
  "返回、更多、關閉鍵移到左下角，方便左手拇指按；棋盤和文字方向不變":"Back, More and Close move to the bottom left for your left thumb; the board and text direction stay the same","對局只留棋盤、名字、棋鐘和著法，適合直播、截圖（Esc 或右上角 ✕ 還原）":"Games show only the board, names, clocks and moves, good for streaming and screenshots (Esc or the ✕ at top right restores)",
  "電腦連按兩下 Esc、手機三指點一下，畫面換成試算表並靜音":"Press Esc twice on a computer or tap with three fingers on a phone: the screen turns into a spreadsheet and goes silent","落子、吃子、將軍、點錯時手機震一下（Android 有效；iPhone 的瀏覽器不支援震動）":"The phone vibrates on moves, captures, checks and mistaps (works on Android; iPhone browsers don't support vibration)",
  "黑子反白、提示加形狀，色弱也分得清":"Black pieces inverted and hints get shapes, easy to tell apart even with color blindness","色弱也分得清":"easy to tell apart even with color blindness","黑子加黑環、上一步改朱橘加外框、評語和長條加符號；紅綠色弱也分得清，3D 園子也套用":"Black pieces get a dark ring, the last move turns vermilion with an outline, and ratings and bars get symbols; works for red-green color blindness, in the 3D garden too",
  "下棋時只留平面棋盤：收起 3D 園子、開局卷軸、吃子水墨字和小帥（朝代擂台除外）":"Only the flat board while playing: hides the 3D garden, opening scrolls, ink capture marks and Xiao Shuai (except in the Dynasty Arena)","下棋時收起背景動畫與裝飾":"hides background animations and decorations while playing",
  "看我的 3D 角色":"View my 3D character","存檔":"Save","改名":"Rename","本週學習週報":"This week's learning report","最近 7 天學了什麼，可以存成圖片給家長看":"What you learned in the last 7 days; save it as an image for parents","顯示":"Display",
  "顯示 3D 象棋小人":"Show 3D piece buddy","圓滾滾的棋子小人，跟著朝代換造型":"A round little piece buddy that changes outfits with the dynasty","大小":"Size","點一下":"Tap","表演一個動作":"Performs an action","點兩下":"Double-tap","出去散步":"Goes for a walk",
  "停放時":"when parked","長按":"Long press","拖動":"Drag","放到任何地方":"Put it anywhere","點三下":"Triple-tap","鞠躬":"Bows","先藏起來":"and hides for now","藏起來之後，打開上面的「顯示 3D 象棋小人」就會回來":"After hiding, turn on \"Show 3D piece buddy\" above to bring it back",
  "回到預設位置":"Back to default position","3D 小人大小":"3D mascot size","支援":"Support","回報錯誤、想要的功能":"Report bugs, request features","你回報、已經修好的問題":"Issues you reported that are fixed","開發者":"Developer","開始開發":"Development started","2026 年 10 月 29 日":"Oct 29, 2026",
  "版本":"Version","關於與開源授權":"About and open-source licenses","中炮":"Central Cannon","紅方開局":"Red's opening","已關閉開發者模式":"Developer mode off","已打開開發者模式":"Developer mode on","Q 版 3D":"Chibi 3D","真實 3D":"Realistic 3D",
  "畫好的立繪":"Illustrated portrait","這個版本還不能切換棋規":"This version can't switch rules yet","已換回千秋休閒規則":"Switched back to Qianqiu casual rules","千秋休閒規則":"Qianqiu casual rules","這個版本還不能切換":"This version can't switch yet",
  "下棋時會在 3D 園子裡":"Games will be in the 3D garden","下棋時用平面棋盤":"Games use the flat board","已打開色弱模式":"Color-blind mode on","已關閉色弱模式":"Color-blind mode off","已開啟「專注棋盤模式」，隱藏背景動畫與裝飾。":"Focus board mode on: background animations and decorations hidden.",
  "已關閉專注棋盤模式":"Focus board mode off","傳統":"Traditional","實心":"Solid","立體":"Raised","跟著手機":"Follow phone","淺色":"Light","深色":"Dark","跟著朝代":"Follow dynasty","朝代風格有自己的配色；選「經典」才會用到深淺色":"Dynasty styles have their own colors; light / dark applies only to \"Classic\"",
  "跟著星槎":"Follow the Star Raft","停靠哪一朝就用哪一朝":"Uses whichever dynasty the raft is docked at","星槎還沒停靠":"The Star Raft hasn't docked yet","棋盤也換成這個朝代的配色（可在下面改回）":"The board also switches to this dynasty's colors (change it back below)",
  "棋盤材質":"Board material","箭頭":"Arrow","從原來位置畫箭頭指到新位置":"Draws an arrow from the old square to the new one","動畫":"Animation","棋子滑過去，被吃的棋子淡出":"Pieces slide over and captured pieces fade out","落子前再確認":"Confirm before moving",
  "點了落點（或拖過去放下）先標出來，同一點再點一次才走，不怕手滑點錯":"Tapping (or dropping on) a square marks it first; tap the same square again to move, so slips don't count","吃子音效":"Capture sound","吃子時重重「啪」一聲、將軍時「鏘」一聲":"A heavy thud on captures and a clang on checks",
  "過場鼓聲":"Transition drums","進園子、上擂台、千秋穿梭時，敲一段那個朝代戰場上的鼓和鑼":"Plays that dynasty's battlefield drums and gongs when entering the garden or the arena, or time-traveling","背景音樂":"Background music","關":"Off","開":"On",
  "男聲":"Male voice","女聲":"Female voice","慢":"Slow","快":"Fast","語音報「吃」「將軍」":"Voice calls for captures and checks","吃子喊「吃！」、將軍喊「將軍！」；點一下可以試聽；可調語速":"Calls \"Capture!\" on captures and \"Check!\" on checks; tap to preview; speed adjustable",
  "語速":"Speed","將軍特效":"Check effect","被將軍或將對方軍時，棋盤上蓋「將軍！」字樣":"Stamps \"Check!\" on the board when either side gives check","吃子特效":"Capture effect","吃子時被吃的那格蓋一個水墨「吃」字":"Stamps an ink capture mark on the captured square",
  "這個瀏覽器不支援語音辨識":"this browser doesn't support speech recognition","麥克風或語音辨識沒有被允許，可以直接點棋盤下棋；要用聲控，請到裝置設定裡允許":"Microphone or speech recognition isn't allowed. You can tap the board to move; to use voice, allow it in your device settings","語音辨識要連網，現在連不上；可以直接點棋盤下棋":"Speech recognition needs the internet and can't connect right now. You can tap the board to move","沒聽到聲音，再按一次 🎤":"Didn't hear anything. Tap 🎤 to try again","找不到可以用的麥克風，可以直接點棋盤下棋":"No microphone is available. You can tap the board to move","語音辨識沒成功，可以直接點棋盤下棋":"Speech recognition didn't work. You can tap the board to move","無法開始聲控，可以直接點棋盤下棋":"Couldn't start voice input. You can tap the board to move","沒聽到棋步，已取消聲控":"No move heard, voice input cancelled","已取消聲控，可以直接點棋盤下棋":"Voice input cancelled. You can tap the board to move","開局名稱動畫":"Opening name animation","珍品靈韻":"Relic aura","🏺 珍品靈韻":"🏺 Relic aura","解開一件珍品藏局後，同一朝代的對局開局多一道光":"After you solve a relic's hidden puzzle, games in that dynasty open with an extra glow","走出中炮、仙人指路、屏風馬…時，棋盤上展開卷軸寫出開局名":"When you play Central Cannon, Pawn Opening, Screen Horses and so on, a scroll unrolls on the board with the opening's name",
  "測試背景音樂":"Test background music","重置":"Reset","小帥回到預設位置了":"Xiao Shuai is back in the default position","小人出來了！點它會表演":"The buddy is out! Tap it to see a trick","會匿名記錄卡住的地方":"Will anonymously record where you get stuck",
  "不再記錄卡住的地方":"No longer recording where you get stuck","跟電腦下完會匿名送出對局評分":"Game scores will be sent anonymously after games against the computer","不再送出對局評分":"No longer sending game scores","會匿名送出學習進度":"Will send learning progress anonymously",
  "不再送出學習進度":"No longer sending learning progress","已打開：每天最多送一次匿名健康摘要（卡頓與錯誤統計）":"On: sends an anonymous health summary at most once a day (stutter and error stats)","已關閉：還沒送出的也一起丟掉":"Off: anything not yet sent is discarded too",
  "會送玩家登記給開發者":"Will send player registration to the developer","不再送玩家登記":"No longer sending player registration","大廳不顯示城市":"City hidden in the lobby","原型":"prototype","可計積分":"rated","雙方都選這一套":"both players choose this set",
  "三次循環":"threefold repetition","怎麼判":"How rulings work","差在哪":"What's different","原型，不計積分":"prototype, unrated","亞洲棋例（直接捉子）的子集。晉級賽、線上積分都用這一套。":"A subset of the Asian rules (direct chases). Used for ranked games and rated online play.",
  "家長與兒童模式":"Parents and kids mode","檢舉與處理流程":"Reporting and how reports are handled","素材與授權":"Assets and licenses","版本與差異":"Versions and differences","已知限制":"Known limitations","自動測試紀錄":"Automated test log","文史考據":"Historical research","棋規與裁決":"Rules and rulings",
  "連線與資料":"Connection and data","空間導覽":"Spatial guide","無障礙證據":"Accessibility evidence","音效設計":"Sound design","電腦怎麼下":"How the computer plays","新手數字":"Beginner numbers","開源對照":"Open-source notes","快棋與預走":"Blitz and premove",
  "純淨與老闆鍵":"Clean screen and boss key","英文介面":"English UI","聯絡與支援":"Contact and support","圖片":"Image","讀取中":"Loading","現在讀不到這份說明（可能沒有網路）。連上網路後再打開一次。":"Can't load this guide right now (maybe no internet). Open it again once you're online.",
  "刪除這支手機的全部資料":"Delete all data on this phone","對局還在進行":"A game is still in progress","線上對局下完（或認輸）之後，才能刪除資料。":"You can delete data only after the online game ends (or you resign).","刪除這支手機的全部資料？":"Delete all data on this phone?",
  "會刪掉：全部對局紀錄和棋譜、解題和故事進度、每一格存檔、角色與收藏、設定、暱稱和線上積分。":"This deletes: all game records, puzzle and story progress, every save slot, characters and collections, settings, nickname and online rating.","不要刪":"Don't delete",
  "真的要刪除嗎？":"Really delete?","刪掉就救不回來。":"Once deleted, it can't be recovered.","全部刪除":"Delete everything","對局紀錄和棋譜":"Game records","目前的進度":"Current progress","存檔格":"Save slots","帳號的本機備份":"Account local backup","照這一級平常的下法":"plays this level's usual way","進攻型":"Attacking","愛將軍、壓九宮、子力早早過河":"loves checks and piling pressure on your palace","防守型":"Defensive","愛兌子、補仕相、子力回防，不棄子":"trades pieces, shores up advisors and elephants, never sacrifices","棄子型":"Sacrificial","敢送子換攻勢，常走險棋":"gives up material for an attack; expect risky shots","纏鬥型":"Grinding","不兌子、不走回頭路，把棋拖長磨你":"avoids trades and repetitions, drags the game out","騷擾型":"Harassing","一直捉你沒人保護的子，每步都要先顧子":"keeps attacking your unprotected pieces","兵卒衝鋒型":"Pawn storm","早早挺兵過河，用兵卒當前鋒":"pushes pawns across the river to lead the attack","第 10～16 級；強度一樣、下法不同":"Levels 10–16; same strength, different way of playing","選第 10～16 級才能換棋風。":"Pick a level from 10 to 16 to choose a style.","烈炮客":"Cannon Zealot","開局最愛當頭炮；中局見子就吃、少兌子":"opens with the central cannon most of the time; grabs material, rarely trades","狂瀾刀":"Storm Blade","愛將軍、子力早過河，肯少子換攻勢":"loves checks and crossing the river; will give up material for an attack","千面生":"Thousand Faces","開局變化最多，左右中炮、飛相、挺兵都走；中局先穩陣腳":"the widest opening repertoire; steadies the position before attacking","臥龍叟":"Sleeping Dragon","常以飛相開局；中局穩紮穩打，兵卒慢慢渡河":"often opens with the elephant; patient middlegame, pawns cross the river slowly","纏絲手":"Silk Binder","愛仙人指路開局；最不愛兌子、不棄子，把棋纏住":"favors the pawn opening; avoids trades and sacrifices, keeps the game tangled","破陣郎":"Line Breaker","吃子積極、愛挺兵，肯棄子搶攻":"captures eagerly, pushes pawns, sacrifices to seize the attack","鐵壁翁":"Iron Wall","子力回防、守得嚴，少兌子、後發制人":"keeps pieces home and defends tightly; avoids trades and strikes back later","靜水客":"Still Water","精算穩健，不冒險、不愛兌子":"precise and steady; takes no risks and avoids trades","青衫相":"Blue-Robed Minister","開局最愛飛相；中局不輕易挺兵、不棄子，步步為營":"opens with the elephant most of all; seldom pushes pawns, never gambles","渡河將":"River Crosser","子力早早過河、一直捉子，兵卒也往前推":"sends pieces over the river early, keeps chasing your pieces, pawns march too","大師棋風":"Master styles","各學一位特級大師的公開比賽棋譜：開局照那位大師的佈局，中局照那位大師的習慣":"Each learned from one grandmaster's public tournament games: same openings, same middlegame habits","🎭 幻影棋客的棋風":"🎭 Phantom's style","刪的時候出錯":"An error occurred while deleting",
  "被另一個開著的 App 分頁擋住":"Blocked by another open tab of the app","手機太久沒回應":"The phone didn't respond in time","正在刪除這支手機的資料":"Deleting data on this phone","有些資料還沒刪掉":"Some data wasn't deleted","先把其他開著這個 App 的分頁或視窗關掉，再按「再試一次」。":"Close other tabs or windows with this app open, then tap \"Try again\".",
  "先這樣":"Leave it for now","資料刪除中":"Deleting data","檢查中":"Checking","已是最新版":"Already up to date","下載新版中":"Downloading the new version","小":"Small","標準":"Standard","大":"Large","特大":"Extra large","超大":"Huge",
  "最大":"Largest","合成":"Synthesized","實木":"Solid wood","輕敲":"Light tap","經典 01–10":"Classic 01-10","園子擬音":"Garden foley","走棋音效":"Move sounds","棋子落下的聲音，從下面的選單挑一種，選了會先試聽（先走子、再吃子）":"The sound of a piece landing; pick one from the menu below to preview it (a move, then a capture)",
  "試聽":"Preview","現在跟著螢幕報讀模式":"currently following screen reader mode","傾斜手機看景深":"Tilt phone for depth","雲河星槎 13 站都學會以後解鎖":"Unlocks after learning all 13 Star Raft stops","本命化形":"Signature transformation",
  "場景節氣天氣":"Seasonal scene weather","戶外場景照節氣下雨、下雪、樹葉變色，清晨偏青、黃昏偏暖（很淡，不擋點選）":"Outdoor scenes follow the seasons with rain, snow and turning leaves; mornings are cooler and evenings warmer (subtle, doesn't block taps)",
  "無障礙":"Accessibility","螢幕報讀與鍵盤模式":"Screen reader & keyboard mode","下棋一律用平面棋盤（3D 園子改用地點清單），每一格都念得出來；方向鍵移動、Enter 選子落子；每一步念出來；關掉裝飾動畫":"Always uses the flat board (the 3D garden becomes a list of places) and every square can be read aloud; arrow keys move, Enter selects and moves; every move is announced; decorative animations off",
  "高對比主題（低視力）":"High-contrast theme (low vision)","高對比主題":"High-contrast theme","白底黑字、黑色棋盤線；主要文字和棋子字對比 7 比 1 以上（圖片上的字另外檢查）；提示用形狀加顏色":"Black on white with black board lines; main text and piece characters have at least 7:1 contrast (text in images checked separately); hints use shapes plus color",
  "測試與證據":"Tests and evidence","跟著系統字級":"Follow system text size","盡量跟著手機設定的文字大小，實際效果依手機與瀏覽器而定（iPhone：設定 → 輔助使用 → 顯示與文字大小 → 更大的文字）":"Tries to follow the phone's text size; results depend on the phone and browser (iPhone: Settings → Accessibility → Display & Text Size → Larger Text)",
  "字級跟著系統":"Text size follows the system","字級照 App 裡選的":"Text size uses the app setting",
  /* 線上大廳（02-shell Lobby、07x2 天井、07x3 名冊） */
  "線上大廳要用安裝在手機上的 App（GitHub 版）。按右上角 📤 可以拿到網址。":"The online lobby needs the app installed on your phone (GitHub version). Tap 📤 at top right to get the link.","閒置中":"Idle","對戰中":"Playing","觀戰中":"Watching",
  "正在找對手":"Looking for an opponent","連線到大廳中":"Connecting to the lobby","回到我進行中的對局":"Back to my game in progress","有人按「隨機配對」就會自動開始":"Starts automatically when someone taps \"Random match\"","正在幫你找對手":"Finding you an opponent",
  "隨機配對":"Random match","自動找一位線上對手":"automatically finds an online opponent","報名截止":"Sign-up closed","週六點將":"roll call on Saturday","點將中":"Roll call in progress","比賽進行中":"Tournament in progress","從缺":"vacant",
  "本週休賽":"No tournament this week","我的對局":"My games","回到戰場":"Back to the battle","還沒有人在看":"No one watching yet","回去看":"Go back and watch","觀看":"Watch","路過的石桌往事人物":"Stone Table Tales characters passing by",
  "在線上":"Online","點一下邀請":"tap to invite","上次":"Last time","你贏":"you won","你輸":"you lost","和棋":"draw","目前沒有人在對戰，有人開始下棋就會出現在這裡。":"No one is playing right now. Games will show up here when someone starts.","連線中":"Connecting",
  "邀請對戰":"Invite to play","分享鈕":"share button","大家都在對戰或觀戰中，可以先去看一盤，或按上面「隨機配對」等人。":"Everyone is playing or watching. Watch a game first, or tap \"Random match\" above and wait.","目前只有你在線上。請朋友打開象棋千秋（按右上角 📤 分享），他們就會出現在這裡。":"You're the only one online. Ask friends to open Xiangqi Qianqiu (share with 📤 at top right) and they'll show up here.",
  "目前沒有網路。線上對戰和觀戰要連上網路才能用；跟電腦下棋、做題、看棋譜不受影響。":"No internet connection. Online play and watching need the internet; playing the computer, puzzles and the game library still work.","AI 對戰":"AI match","GPT 對 Claude":"GPT vs Claude",
  "電腦上的兩個 AI 在下棋":"Two AIs playing on a computer","對局時制":"Time control","快棋":"Blitz","預設":"Default","常見比賽":"common in tournaments","慢一點":"A bit slower","慢棋":"Slow","每一方的總思考時間。兩個人的時制要一樣才能開局，不一樣時會問你要不要改成對方的；沒選就是 30 分鐘。另外每一步最多 3 分鐘。":"Total thinking time per side. Both players must use the same time control to start; if they differ, you'll be asked whether to switch to your opponent's. The default is 30 minutes. Each move is limited to 3 minutes.",
  "現在沒有人在看":"No one is watching right now","你有一盤進行中的對局，去觀戰會離開它，確定？":"You have a game in progress. Watching will leave it. Continue?","你有一盤進行中的對局，邀請新對局會離開它，確定？":"You have a game in progress. Inviting someone to a new game will leave it. Continue?",
  "你有一盤進行中的對局，去觀戰會判你離開對局、算輸，確定？":"You have a game in progress. Watching another game counts as leaving it, and you lose. Continue?","你有一盤進行中的對局，接受邀請會判你離開對局、算輸，確定？":"You have a game in progress. Accepting counts as leaving it, and you lose. Continue?",   /* 玩法盤查 PA048 */
  "棋友資料":"Player profile","剛剛在線上":"Online just now","對方的 App 還沒更新，看不到戰績":"Their app isn't updated yet, so their record isn't available","勝":"W","負":"L","和":"D","勝率":"Win rate","還沒下過":"Never played","觀看他的對局":"Watch their game",
  "線上戰績":"Online record","你跟他下過":"Your games with them","時制不一樣":"Different time controls","兩邊要一樣才能開局。":"Both sides must match to start.","先不要":"Not now","已送出邀請":"Invitation sent","取消邀請":"Cancel invitation",
  "要改成一樣才能開局。":"They must match to start.","婉拒":"Decline","接受":"Accept","對手送來不合規則的棋步":"The opponent sent an illegal move","已經擋下來了，你的棋盤沒有被改。這盤改成友誼賽，不計分。如果一直等不到對方，可以先離開這盤。":"It was blocked and your board wasn't changed. This game is now a friendly and won't be rated. If the opponent doesn't come back, you can leave the game.",
  "知道了":"Got it","已擋下":"blocked","這盤改成友誼賽":"this game is now a friendly","贏了":"Won","輸了":"Lost","對方接受了":"Opponent accepted","你執黑，對方先走":"You play Black; the opponent moves first","你執紅先走":"You play Red and move first",
  "對方離開了，繼續幫你找對手":"The opponent left; still looking for an opponent","對方離開了，這盤沒有開始":"The opponent left; the game didn't start","對方已經在下別盤，這盤沒有開始":"The opponent is already in another game; this game didn't start","對方已經撤回邀請，這盤沒有開始":"The opponent withdrew the invitation; the game didn't start","名冊":"Roster","空桌":"Empty table","雲遊棋客":"Wandering Player","空著的燈":"Unlit lantern",
  "南北朝的驛站":"North-South Post Station","天井清靜":"Quiet now","敲鑼等棋友":"strike the gong to wait","這盤剛下完了":"This game just ended","找對手中":"Finding an opponent","千燈天井":"Courtyard of a Thousand Lanterns","關上名冊":"Close the roster",
  "天井":"Courtyard","名帖":"Name cards","門房的迎客案：水牌、客簿、名帖、漆盒":"The doorkeeper's reception desk: notice board, guest book, name cards, lacquer box","茶樓門房的櫃台案：水牌、客簿、名帖、拜匣":"The teahouse doorkeeper's counter: notice board, guest book, name cards, card box",
  "路過的人物":"Passers-by","回天井":"Back to the courtyard","上一頁":"Previous page","下一頁":"Next page","收起客簿":"Close the guest book","熟面孔":"Familiar faces","可以邀請":"Can invite","一盤棋":"A game","目前沒有人在對戰":"No one is playing right now",
  "誰在看":"Who's watching","我":"Me","對局中":"In a game","回到對局":"Back to the game","閒著":"Free","大廳":"Lobby","回大廳":"Back to the lobby",
  /* 大廳安全：檢舉、封鎖、稱號、家長（07x4） */
  /* 紅藍隊 R05：設定頁「自己的名字不合格」提示（07x4 LBN_WHY） */
  "你的名字不適合公開":"Your name isn't suitable to show publicly","太長":"it's too long","是空白的":"it's blank","有看不見的字":"it has invisible characters","有疊在一起的符號":"it has stacked symbols",
  "有角括號":"it has angle brackets","像網址":"it looks like a web address","像 Email":"it looks like an email","有 4 位以上的數字":"it has 4 or more digits in a row",
  "像聯絡方式（LINE、IG、加我…）":"it looks like contact info (LINE, IG, add me…)","像官方或開發者（官方、公告、裁判、客服、系統…）":"it looks like an official or the developer (official, notice, referee, support, system…)",
  "棋友會看到系統稱號":"other players will see a system title",
  /* 11/13：不雅字詞、不合格名字改送稱號、稱號三選一（07x4） */
  "有不雅或罵人的字":"it has rude or offensive words","這個名字不能在大廳顯示":"This name can't be shown in the lobby","別人看到的是稱號":"Others see the title",
  "換一組":"New set","線上大廳恢復顯示":"The lobby shows your name again","線上大廳改成顯示稱號":"The lobby now shows the title","請到「我的角色」改名字":"Go to \"My character\" to change your name","請到":"go to","改名字":"to change your name",
  "不當名字":"Inappropriate name","名字有髒話、罵人，或不適合小朋友":"The name has swearing or insults, or isn't suitable for kids","騷擾":"Harassment","聊天讓人不舒服、一直纏著邀請":"Chat is upsetting, or keeps pestering with invites","作弊":"Cheating",
  "好像用電腦軟體幫忙下棋":"Seems to be using software to play","其他":"Other","其他想讓開發者知道的事":"Anything else the developer should know","長安":"Chang'an","洛陽":"Luoyang","咸陽":"Xianyang","汴京":"Bianjing","臨安":"Lin'an","金陵":"Jinling",
  "大都":"Dadu","燕京":"Yanjing","成都":"Chengdu","揚州":"Yangzhou","姑蘇":"Gusu","錢塘":"Qiantang","敦煌":"Dunhuang","廣陵":"Guangling","會稽":"Kuaiji","建康":"Jiankang","江陵":"Jiangling","襄陽":"Xiangyang","晉陽":"Jinyang","鄴城":"Yecheng",
  "涼州":"Liangzhou","番禺":"Panyu","泉州":"Quanzhou","桂林":"Guilin","棋友":"Player","這位棋友":"This player","這盤棋還會繼續；不想下了可以認輸離開。":"This game will continue; if you don't want to play on, you can resign and leave.","封鎖以後，在這支手機上：":"After blocking, on this phone:",
  "他不會出現在名冊和大廳燈籠裡":"they won't appear in the roster or lobby lanterns","他送來的邀請會自動婉拒":"their invitations are declined automatically","隨機配對會避開他":"random matching avoids them","對局中不顯示他的表情和聊天":"their emotes and chat are hidden in games",
  "封鎖":"Block","婉拒並封鎖":"Decline and block","排隊中":"Queued","還沒送出，有網路會自動補送":"Not sent yet; it will be sent automatically when online","已送出":"Sent","開發者的收件處已收到；開發者處理好會在這裡標「🛠 已處理」":"The developer's inbox has received it; it will be marked \"🛠 Handled\" here once the developer deals with it",
  "開發者已收到":"Received by the developer","開發者看到了，正在處理":"The developer has seen it and is working on it","已處理":"Handled","開發者看過並處理了":"The developer reviewed and handled it","沒送出":"Not sent","手機裡待送的東西太多被擠掉了，需要的話請再檢舉一次":"It was dropped because too many items were waiting to be sent; please report again if needed",
  "有新版":"Update available","有新版本":"Update available","背景更新":"Update in background","正在準備新版":"Preparing the update","還在等新版接管，準備完成後會套用":"Waiting for the update. It will apply when ready","新版下載好了，離開目前操作後會套用":"Update ready. It will apply when you leave this screen","新版下載好了，正在套用":"Update ready. Applying now","可以先在背景準備新版，等你離開目前操作再套用。戰績、棋譜和設定會保留。":"Prepare the update in the background. It applies when you leave this screen. Your results, game records and settings are kept.",
  "沒有網路":"No internet","我的檢舉":"My reports","每一筆檢舉都有一個編號。":"Every report has a number.","如果要詢問進度，告訴開發者這個編號。":"To ask about progress, give the developer this number.","📮 排隊中 → ✅ 已送出 → 🛠 已處理。開發者的收件處回了收件確認，才會標「已送出」；開發者處理好、App 抓到新的處理紀錄以後，才會標「🛠 已處理」。這份清單只存在這支手機，只記編號、時間、對象名字和狀態。":"📮 Queued → ✅ Sent → 🛠 Handled. A report is marked \"Sent\" only after the developer's inbox confirms receipt; it is marked \"🛠 Handled\" only after the developer handles it and the app picks up the new record. This list is stored only on this phone and keeps only the number, time, name and status.",
  "還沒有檢舉過任何人":"You haven't reported anyone","他是我的對手":"they're my opponent","他在下這盤":"they're playing this game","觀戰列表":"Watch list","其他頁":"Other page","檢舉":"Report","開發者會收到他的代號、名字和你選的原因。他不會知道是誰檢舉的。送出後會給你一個檢舉編號。":"The developer receives their ID, name and the reason you chose. They won't know who reported them. You'll get a report number after sending.",
  "想多說一點可以寫在這裡（可以不寫）":"Add more details here if you like (optional)","同時封鎖他":"Also block them","送出檢舉":"Send report","請先選一個原因":"Please choose a reason first","剛剛已經送過了":"Already sent just now","送出中":"Sending","刪除申請送出中":"Sending your deletion request","送出檢舉失敗，請再試一次":"Couldn't send the report, please try again",
  "檢舉編號":"Report number","如果要詢問進度，告訴開發者這個編號。對方不會知道是誰檢舉的。":"To ask about progress, give the developer this number. The other player won't know who reported them.","看我的檢舉":"View my reports",
  "還沒送出":"Not sent yet","開發者的收件處已經收到這筆檢舉。開發者處理好以後，「🚩 我的檢舉」會標成「🛠 已處理」。":"The developer's inbox has received this report. Once the developer deals with it, \"🚩 My reports\" will show \"🛠 Handled\".","這筆檢舉沒有送出去，也沒有排進待送清單，請再檢舉一次。":"This report was not sent and was not saved to the send queue. Please report again.","現在送不出去，檢舉先存在這支手機，連上網路會自動再試。送出後，「🚩 我的檢舉」會更新狀態。":"It can't be sent right now. The report is saved on this phone and will be retried automatically when online. Once sent, \"🚩 My reports\" will update its status.","有檢舉或刪除申請排太久被擠掉了，沒有送出，請再送一次":"A report or deletion request waited too long and was dropped without being sent. Please send it again",
  "上次申請":"Last request","手機裡待送的東西太多被擠掉了":"dropped because too many items were waiting to be sent","請再申請一次":"please request again","舊版沒記下有沒有送出":"the older version did not record whether it was sent","不確定的話請再申請一次":"if unsure, please request again","連上網路會自動再試":"it will retry automatically when online","開發者會在 30 天內處理":"the developer will handle it within 30 days",
  "已申請刪除":"Deletion requested","刪除申請沒送出":"Deletion request not sent","刪除申請還沒送出":"Deletion request not sent yet","刪除申請還在確認":"Deletion request still being confirmed","收件處回得慢":"The inbox is slow to reply","這次等太久還沒拿到收件確認，收件處可能已經收到。檢舉先存在這支手機，App 會自動再確認一次（同一個編號不會重複收）。確認後，「🚩 我的檢舉」會更新狀態。":"It took too long to get a receipt this time, but the inbox has probably received it. The report is saved on this phone and the app will confirm again automatically (the same number is never filed twice). Once confirmed, the status under My reports will update.","收件處回得慢：這次等太久還沒拿到收件確認，收件處可能已經收到。App 會自動再確認一次（同一個編號不會重複收），確認後開發者會在 30 天內處理。":"The inbox is slow to reply: it took too long to get a receipt this time, but it has probably received the request. The app will confirm again automatically (the same number is never filed twice); once confirmed, the developer will handle it within 30 days.","請求編號":"Request number","開發者的收件處已經收到。開發者會在 30 天內處理。":"The developer's inbox has received it. The developer will handle it within 30 days.","手機裡待送的東西太多，這筆被擠掉了，請再申請一次。":"Too many items were waiting to be sent and this one was dropped. Please request again.","現在送不出去，先排在手機裡，連上網路會自動再試。送出後開發者會在 30 天內處理。":"It can't be sent right now. It is queued on this phone and will be retried automatically when online. Once sent, the developer will handle it within 30 days.",   /* W158①：檢舉、刪除請求照實顯示送出狀態 */"這個帳號已被開發者停權":"This account has been suspended by the developer",
  "你封鎖了他":"You blocked them","解除封鎖":"Unblock","請家長確認":"Parent check","改成「我取的名字」以後，線上大廳的陌生人會看到孩子自己取的名字。請家長算一下：":"After switching to \"My own name\", strangers in the online lobby will see the name your child chose. Parents, please solve:",
  "答案":"Answer","答案不對，還是顯示稱號":"Wrong answer; the title is still shown","你取的名字":"Your name","我封鎖的人":"People I blocked","封鎖的人不會出現在名冊和燈籠裡，邀請會自動婉拒，配對會避開，對局中不顯示他的表情和聊天。名單只存在這支手機。":"Blocked players don't appear in the roster or lanterns, their invitations are declined automatically, matching avoids them, and their emotes and chat are hidden in games. The list is stored only on this phone.",
  "解除":"Unblock","還沒有封鎖任何人":"You haven't blocked anyone","系統給的稱號":"title given by the app","在線上大廳顯示":"Shown in the online lobby","別人在大廳、對局、觀戰看到的名字。你自己的畫面照常顯示你取的名字。":"The name others see in the lobby, in games and when watching. Your own screen still shows the name you chose.",
  "稱號":"Title","我取的名字":"My own name","現在別人看到：":"Others now see:","看名單、解除封鎖":"See the list, unblock","看檢舉編號和處理狀態":"See report numbers and status","線上大廳安全須知":"Online lobby safety guide","快捷語、個資、檢舉封鎖、家長關閉大廳":"Quick phrases, personal info, reporting and blocking, parents closing the lobby",
  "遇到不舒服的名字或聊天：點他的名字，資料卡最下面有「🚩 檢舉」「🚫 封鎖」。":"If a name or chat makes you uncomfortable, tap their name: \"🚩 Report\" and \"🚫 Block\" are at the bottom of their card.","線上大廳暫時不能使用":"The online lobby is temporarily unavailable",
  "這個帳號暫時不能使用線上大廳，若有疑問請用意見回饋聯絡。":"This account can't use the online lobby for now. If you have questions, contact us through Feedback.","挑戰電腦、石桌往事、殘局、棋譜這些單機功能都照常可以玩。":"Offline features such as playing the computer, Stone Table Tales, endgames and the game library still work.",
  "兒童模式":"Kids mode","線上大廳關著":"the online lobby is closed","兒童模式不跟陌生人互動：線上大廳、千秋盃、觀戰都不開，也不送使用資料（意見回饋只送文字，換手機要家長驗證）。":"Kids mode doesn't interact with strangers: the online lobby, Qianqiu Cup and watching are all closed, and no usage data is sent (feedback sends text only; moving to a new phone needs a parent's approval).","開（不連線上大廳、不送使用資料）":"On (no online lobby, no usage data sent)","📲 換手機要家長驗證：驗證後才會把加密的存檔暫存到伺服器，新手機收完就刪":"📲 Moving to a new phone needs a parent's approval: only then is the encrypted save stored on the server, and it is deleted once the new phone receives it","⬇ 棋子圖、引擎這類公開檔案照常下載，不帶任何個人資料":"⬇ Public files such as piece art and the engine still download as usual, without any personal data",
  "想打開，請家長到「設定房間的 🔒 系統・隱私・家長 → 👪 家長與護眼 → 👧 兒童模式」。":"To change it, a parent can go to \"Settings room 🔒 System · Privacy · Parents → 👪 Parents and eye care → 👧 Kids mode\".","到設定":"Go to Settings","線上大廳已由家長關閉":"The online lobby was closed by a parent",
  "想打開，請家長到「設定房間的 🔒 系統・隱私・家長 → 👪 家長與護眼 → 🔒 家長修改」。":"To change it, a parent can go to \"Settings room 🔒 System · Privacy · Parents → 👪 Parents and eye care → 🔒 Parent changes\".","只能用快捷語":"Quick phrases only","大廳和對局裡不能打字，大家都只能用 App 內建的快捷語和表情":"You can't type in the lobby or in games; everyone uses only the app's built-in quick phrases and emotes",
  "不要給個資":"Don't share personal info","名字預設用系統給的「稱號」。不要把真名、學校、電話、住址、LINE、照片告訴任何人，也不要跟陌生人約到 App 外面":"Names default to the title given by the app. Don't tell anyone your real name, school, phone number, address, LINE or photos, and don't arrange to meet strangers outside the app",
  "不舒服就檢舉、封鎖":"Feel uncomfortable? Report and block","點對方的名字，資料卡最下面有「🚩 檢舉」「🚫 封鎖」。對方不會知道是誰檢舉的；封鎖後他的邀請、表情、聊天都不會出現。下棋時不想下了，可以直接認輸離開":"Tap their name: \"🚩 Report\" and \"🚫 Block\" are at the bottom of their card. They won't know who reported them; after blocking, their invitations, emotes and chat no longer appear. If you don't want to keep playing, you can just resign and leave",
  "家長可以關掉大廳":"Parents can close the lobby",
  /* 11/17 第 18 輪 D P2-2：安全須知最後一句原本沒有整句的字典，等 02-shell 的 emoWalk 把 🔒、🛡 換成圖示（文字被切成三段）後只翻得出中間「System · Privacy · Parents →」；整句放內建字典，畫出來當下（換圖示之前）就整句換掉 */
  "這張說明只會自動跳一次；之後可以在「設定房間的 🔒 系統・隱私・家長 → 🛡 大廳安全須知」再看。":"This guide pops up automatically only once; you can read it again anytime at \"Settings room 🔒 System · Privacy · Parents → 🛡 Lobby safety\".",
  "之後可以在「設定房間的 🔒 系統・隱私・家長 → 🛡 大廳安全須知」再看。":"You can read it again anytime at \"Settings room 🔒 System · Privacy · Parents → 🛡 Lobby safety\".","「設定房間的 🔒 系統・隱私・家長 → 👪 家長與護眼」可以關閉線上大廳，或打開「👧 兒童模式」（不跟陌生人互動、不送使用資料、提醒休息）":"\"Settings room 🔒 System · Privacy · Parents → 👪 Parents and eye care\" can close the online lobby or turn on \"👧 Kids mode\" (no contact with strangers, no usage data sent, break reminders)",
  "我知道了":"I understand",
  /* 連線狀態小卡（07hs-netsig） */
  "已釘選":"Pinned","跟上次對局同一把":"same key as last game","第一次見到":"First seen","沒有金鑰":"No key","對方版本較舊":"opponent's version is older","裁判台認證":"referee verified","邀請有簽名":"signed invitation","斷線":"Disconnected","同步中":"Syncing",
  "沒回應":"No response","網路斷了，重新連線中；斷線時走的棋，連上後會自動送出。":"Connection lost, reconnecting; moves made while offline will be sent once reconnected.","正在量連線延遲":"Measuring latency","跟對方手機來回一趟":"round trip to the opponent's phone",
  "跟伺服器來回一趟":"round trip to the server","未驗證":"unverified","同步訊息沒有簽名":"sync messages aren't signed","棋局跟對方一致。":"The game matches the opponent's.","棋局跟對方還沒對上，正在自動補齊。":"The game doesn't match the opponent's yet; syncing automatically.",
  "對方的手機金鑰跟上次對局不一樣（換手機、重裝 App 也會這樣），點一下看指紋。":"The opponent's phone key differs from your last game (changing phones or reinstalling does this too). Tap to see the fingerprint.","對方顯示離線":"opponent shows offline",
  "對方沒有回應":"The opponent isn't responding","現在輪到對方。":"It's the opponent's turn.","現在輪到你：可以先走，等他回來。":"It's your turn: you can move now and wait for them.","判和、離開都是「中止這盤、不計積分」。":"Draw and Leave both mean \"stop this game, unrated\".",
  "千秋盃沒有中止：可以先回大廳，這盤會保留。":"Qianqiu Cup games can't be stopped: you can go back to the lobby and the game is kept.","繼續等":"Keep waiting","判和":"Call it a draw","離開這盤":"Leave this game","這盤保留":"game kept","新版":"New version",
  "同步訊息有簽名":"sync messages signed","對方回報這盤棋鐘不可信，改為不計分（雙方都不加減分）":"Opponent reported an untrusted clock; game unrated","這盤棋鐘不可信，改為不計分":"Clock untrusted; this game is unrated","上一版":"Previous version","同步訊息沒簽名":"sync messages unsigned","舊版":"Old version","沒有同步頻道":"no sync channel","還不知道":"Unknown yet","雙方簽名":"Both signed","無法驗證":"can't verify",
  "裁判台開局":"started by the referee desk","有回應":"Responding","很久沒回應":"No response for a long time","自己斷線":"I disconnected","現在不在線上對局裡。":"Not in an online game right now.","連線狀態":"Connection status","跟對方手機來回":"Round trip to opponent's phone",
  "已驗簽":"signature verified","跟伺服器來回":"Round trip to server","對方沒回 pong":"opponent didn't reply pong","還沒量到":"Not measured yet","還沒收到":"Not received yet","一致":"Match","不一致":"Mismatch","自動補齊中":"syncing automatically",
  "還沒比對":"Not compared yet","延遲":"Latency","最近幾次":"Recent","平均／抖動":"Average / jitter","我這邊":"My side","對方報的":"Opponent's report","雙方局面":"Both positions","對方的報告未驗證":"opponent's report unverified","對局簽名":"Game signature",
  "對方版本":"Opponent's version","這盤同步訊息一律要簽名":"all sync messages in this game must be signed","這盤重連":"Reconnects this game","收到的同步訊息":"Sync messages received","丟掉的":"Dropped","補齊":"Resynced","對方金鑰":"Opponent's key",
  "對方金鑰指紋":"Opponent's key fingerprint","計算中":"Calculating","我的指紋":"My fingerprint","對方的手機金鑰跟你上次跟他下棋時不一樣。換手機、重裝 App、清掉網站資料都會這樣；不確定是不是本人，請當面或用別的方式跟他比對：他小卡上的「我的指紋」要等於你這裡的「對方金鑰指紋」。":"The opponent's phone key differs from the last time you played them. Changing phones, reinstalling the app or clearing site data does this; if you're not sure it's really them, compare in person or another way: \"My fingerprint\" on their card should equal \"Opponent's key fingerprint\" here.",
  "第一次跟這把金鑰下棋。想確認是本人，可以跟他比對指紋：他小卡上的「我的指紋」要等於你這裡的「對方金鑰指紋」。":"First game with this key. To confirm it's really them, compare fingerprints: \"My fingerprint\" on their card should equal \"Opponent's key fingerprint\" here.",
  "送出":"Sent","收下":"Received","時間":"Time","種類":"Type","序號":"Seq","驗簽":"Signature","還沒有。":"None yet.","最近同步事件":"Recent sync events","新的在前":"newest first","複製除錯資訊":"Copy debug info","已複製除錯資訊":"Debug info copied",
  "不含金鑰、代號、名字":"no keys, IDs or names","這支手機不能複製":"This phone can't copy","對方剛好回來了，棋局繼續":"The opponent just came back; the game continues","邀請":"Invite","點一下看詳細。":"Tap for details.","對方回來了，棋局繼續":"The opponent is back; the game continues",
  "輪到你走時不能判和或中止：走完換他，他超過 3 分鐘沒走會照規則判他超時。":"You can't call a draw or stop the game on your turn: make your move, and if they don't move within 3 minutes they lose on time under the normal rules.","對方那一步送到了，棋局繼續":"The opponent's move arrived; the game continues","網路斷線中，連上後再按「再來一局」":"You're offline. Tap Rematch again once you're reconnected",   /* 玩法盤查 PA076、PA104、PA055（12/13） */
  /* 學習頁：一盞茶殘局、珍品藏局（07c、07c2） */
  "一口":"One sip","一盞":"One cup","一壺":"One pot","入門":"Beginner","初級":"Elementary","中級":"Intermediate","中高級":"Upper intermediate","高級":"Advanced","明清":"Ming-Qing","現代":"Modern","一步定勝負":"One move decides","短殺":"Short mate",
  "中殺":"Medium mate","大師收官":"Master finish","古譜校錯":"Old manual corrections","題庫載入失敗":"Failed to load puzzles","昨天沒來":"You missed yesterday","護天符":"Streak shield","連續天數守住了":"Your streak is safe","一盞茶每連續 7 天得 1 張護天符，最多存 2 張。漏了日子先用每 7 天一次的免簽，不夠再自動用護天符，一張補一天。":"Teatime gives 1 streak shield for every 7 days in a row, up to 2. A missed day first uses your once-every-7-days free pass; if that's used up, a shield covers it, one shield per day.",
  "好":"OK","昨天沒來，自動用掉這 7 天一次的免簽，連續天數照算。":"You missed yesterday, so this week's free pass was used automatically and your streak continues.","章回棋路":"Chapter path","昨天沒來，今天的連續天數重新從 1 算了。":"You missed yesterday, so your streak restarts from 1 today.",
  "昨天沒來喝茶，這 7 天的免簽已經用過，也沒有護天符可以補。":"You missed tea yesterday; this week's free pass is used up and you have no streak shield to cover it.","請假條":"Leave note","要不要寫請假條":"Write a leave note","用 1 枚將令補上":"Cover it with 1 command token",
  "這張請假條用不了（可能已經補過了）":"This leave note can't be used (maybe already covered)","不用了":"No thanks","一盞茶連續 7 天的獎勵":"Teatime 7-day streak reward","星槎石桌":"Star Raft stone table","特級大師對局":"Grandmaster games","大師當年在這裡只有一步能保住勝勢，找出來":"Here the master had only one move to keep the winning edge. Find it",
  "只有一步能保住勝勢，找出來":"Only one move keeps the winning edge. Find it","對方還有棋可走，緩過氣來了。":"The opponent still has moves and gets a breather.","局面反而變差了。":"The position actually got worse.","這樣只能和棋。":"This only draws.",
  "還有優勢，但贏不下來了。":"Still better, but no longer winning.","還算不錯，但讓對方的將逃掉了。":"Not bad, but the enemy General escaped.","這步不在解答裡。":"This move isn't in the solution.","這步要將軍":"This move must give check","這步不是將軍":"This move isn't a check",
  "先將軍":"Check first","不用急著將軍，先走一步安靜的棋":"No need to rush the check; play a quiet move first","要捨得：走過去的子對方吃得到":"Be willing to sacrifice: the piece you move can be captured","可以吃子":"You can capture","今天的茶喝完了":"Today's tea is finished",
  "今日茶單":"Today's tea menu","3 題":"3 puzzles","指名一局珍品藏局":"Pick a treasure puzzle","得一件珍品":"Win a treasure","每天 3 題":"3 puzzles a day","5 分鐘":"5 minutes","茶單準備中":"Preparing the tea menu","看過答案":"Answer viewed",
  "完美":"Perfect","解開":"Solved","跳過":"Skip","今天完成會用掉免簽":"finishing today uses the free pass","可用":"available","這 7 天已用":"used this week","今天剛指名一局藏局":"You just picked a treasure puzzle today","今天剛拿到珍品":"You just won a treasure today",
  "今天沒空，跳過一壺":"No time today, skip the pot","今天的茶喝完了，明天凌晨 4 點換新茶單。還想多練，就到下面的自由練習。":"Today's tea is finished; a new menu arrives at 4 a.m. tomorrow. For more practice, try free practice below.","自由練習":"Free practice",
  "不算茶單":"not part of the menu","依主題選題":"Pick by theme","殺法":"mating patterns","戰術":"tactics","教練出作業":"Coach assignments","挑幾題組成一份作業，產生連結傳給學生":"Pick some puzzles to make an assignment and send students a link",
  "怎麼玩":"How to play","輪到你走，對方會用 Pikafish 最頑強的應法。走錯了，對方會真的下出反駁給你看，看完可以退回重想（這題就不算完美），或用 1 張悔棋符收回。":"It's your move; the opponent answers with Pikafish's most stubborn defense. If you go wrong, it actually plays the refutation; afterwards you can go back and rethink (the puzzle is then not perfect), or take it back with 1 undo token.",
  "提示有四層：①免費的方向提示 ②1 顆提示棋圈出關鍵子 ③指出落點（Lv 20 起跟第②層一起給）④看答案（沒有修為、沒有心得）。":"Hints come in four levels: (1) a free hint about direction, (2) 1 hint token circles the key piece, (3) the destination is shown (together with level 2 from Lv 20), (4) the answer (no XP and no insight).",
  "沒用提示、沒走錯解開＝完美，第一次完美得 1 個心得（5 個換 1 顆提示棋）。一口＋一盞解完、一壺解完或跳過，今天就算完成；斷一天會自動用掉每 7 天一次的免簽，免簽用過了再用「🛡 護天符」（一張補一天）；都用完了、只漏了昨天，還可以用 1 枚將令寫一張「📝 請假條」補上（每 7 天最多一張）":"Solving without hints or wrong moves is perfect; your first perfect solve gives 1 insight (5 insights buy 1 hint token). Finishing the sip and the cup, or the pot, or skipping completes the day. A missed day uses the weekly free pass automatically, then a \"🛡 streak shield\" (one covers one day); if those are used up and you only missed yesterday, you can still spend 1 command token on a \"📝 leave note\" (at most one per 7 days)",
  "每連續 7 天得一件珍品（130 件收齊後，改成指名一局還沒解的珍品藏局），也得 1 張護天符（最多存 2 張）":"Every 7 days in a row you get a treasure (once all 130 are collected, you pick an unsolved treasure puzzle instead), plus 1 streak shield (up to 2)",
  "題庫要先下載才能玩（連上網路再打開一次）。":"The puzzles must be downloaded first (connect to the internet and open this again).","現在解":"Solve now","卡住了嗎？我把第一步要動的那顆子框起來了，想想它能走到哪裡！":"Stuck? I've framed the piece that moves first. Think about where it can go!",
  "珍品藏局":"Treasure puzzles","古法殘局":"Classical endgames","找不到這件珍品的藏局（資料可能更新了）。":"Can't find this treasure's puzzle (the data may have been updated).","還沒找到這件珍品，撿到了才能解它藏著的殘局。":"You haven't found this treasure yet; pick it up to unlock its hidden endgame.",
  "回去":"Go back","回珍品冊":"Back to the treasure album","回今日茶單":"Back to today's menu","找不到這一題（題庫可能更新了）。":"Can't find this puzzle (the puzzle set may have been updated).","免費":"free","已全部提示":"All hints given",
  "看答案":"Show answer","🔒 隱私・家長":"🔒 Privacy","隱私・家長":"Privacy","看示範":"See demo","👀 看示範":"👀 See demo","跳過一壺":"Skip the pot","這一步已經全部提示了":"All hints for this move have been given","提示棋還不能用":"Hint tokens can't be used yet",
  /* W178 一盞茶／每日同題「🔭 試走 3 步」 */"試走還不能用":"Trial moves aren't available yet","試走":"Try it","自由走一步，看 Pikafish 怎麼應":"Make any move and see how Pikafish answers","結束試走、回到題目":"End trial, back to the puzzle","回到題目":"Back to the puzzle","將死！試走結束":"Checkmate! Trial over","困斃！試走結束":"Stalemate! Trial over","Pikafish 在想…":"Pikafish is thinking…","Pikafish 這次算不出來（要連上網路或等引擎載好）":"Pikafish couldn't answer this time (go online or wait for the engine to load)","被將死了，試走結束":"You were checkmated — trial over","被困斃了，試走結束":"You were stalemated — trial over","藍框這顆子就是關鍵（再一顆提示棋會指出落點）":"The piece in the blue frame is the key (another hint token shows the destination)",
  "藍框：要動的子和要去的位置":"Blue frame: the piece to move and where it goes","藍框這顆子就是這一步要動的":"The piece in the blue frame is the one to move","守住了！按「下一步」看後續":"Held! Tap \"Next\" to see what follows","對了！按「下一步」看後續":"Correct! Tap \"Next\" to see what follows",
  "守住了":"Held","對了":"Correct","困斃！對方一步都動不了":"Stalemate! The opponent can't move at all","好棋":"Good move","這步也能贏":"This move also wins","就是古譜原來那一手":"exactly the move from the old manual","對方的反駁":"Opponent's refutation",
  "直接看局面":"look at the position directly","退回重想":"Go back and rethink","收回了，這一步不算走錯":"Taken back; this move doesn't count as a mistake","自動播完":"Autoplay to end","看答案這題就沒有修為和心得，珍品也不會打上「已解」，確定？":"Viewing the answer means no XP or insight for this puzzle, and the treasure won't be marked \"Solved\". Continue?",
  "看答案這題就沒有修為和心得，也不算進棋史卡，確定？":"Viewing the answer means no XP or insight for this puzzle, and it won't count toward history cards. Continue?","看答案這題就沒有修為和心得，確定？":"Viewing the answer means no XP or insight for this puzzle. Continue?",
  "殘局":"Endgames","攢滿 5 個心得，換到 1 顆提示棋":"Collected 5 insights and got 1 hint token","珍品冊那一格打上了紅色「已解」。":"That slot in the treasure album is now stamped \"Solved\" in red.","這件珍品之前就打過「已解」了。":"This treasure was already marked \"Solved\".",
  "已解":"Solved","下一件藏局":"Next treasure puzzle","下一題":"Next puzzle","完美解開":"Perfect solve","答案看完了":"Answer viewed","解開了":"Solved","解完卡":"Solve card","看了答案":"Viewed the answer","沒有修為":"no XP","心得":"insight",
  "用了提示棋":"used a hint token","第一次就選對：這一題送你 1 次提示，用了也不算空心旗":"Right on the first try: one free hint on this puzzle, and using it won't make the flag hollow","第一次就選對：敵軍被你料中，少撐 2 步":"Right on the first try: you read the enemy, so hold 2 fewer moves","第一次就選對：敵軍被你料中，電腦低 1 級":"Right on the first try: you read the enemy, so the computer is 1 level lower","第一次就選對：敵軍被你料中，還你一個兵":"Right on the first try: you read the enemy, so you get one pawn back","選到第三次才對，錯過時機：多撐 2 步":"Right only on the third try, the moment has passed: hold 2 more moves","選到第三次才對，錯過時機：電腦高 1 級":"Right only on the third try, the moment has passed: the computer is 1 level higher","軍師提示（送 1 次）":"Strategist's hint (1 free)","用了軍師提示":"used the strategist's hint","看整局":"View whole game","回茶單":"Back to the menu","回解完卡":"Back to the solve card","殺棋":"Mate","保勝":"Keep the win","題庫還沒有主題標籤（更新後就有）。":"The puzzle set has no theme tags yet (they come with an update).",
  "戰術主題":"Tactical themes","練這題":"Practice this","煮茶席":"Tea table","煎茶席":"Tea table","宋代點茶席":"Song-style whisked tea table",
  /* 學習頁：每日同題（07dq） */
  "一次走對":"Right the first time","走錯過才走對":"Right after a mistake","用了提示":"Used a hint","這個每日同題的網址看不懂（日期要像 2026-11-13）。":"This Daily Puzzle link can't be read (the date should look like 2026-11-13).","這一天還沒到，題目還沒出（臺灣時間 0:00 換題）。如果是朋友剛分享的，可能是對方或你的手機時間不準，手機時間請設成自動。":"That day hasn't come yet, so the puzzle isn't out (it changes at 0:00 Taiwan time). If a friend just shared it, one of your phone clocks may be off; set the phone time to automatic.",
  "沒看提示":"no hints","補玩":"Catch-up","象棋千秋 每日殘局":"Xiangqi Qianqiu Daily Endgame","每天一題":"One puzzle a day","大家同一題":"same puzzle for everyone","不劇透":"no spoilers","成績複製好了，貼給朋友吧":"Result copied; paste it to your friends",
  "複製這個連結":"Copy this link","朋友掃了會打開商店的下載頁。朋友的手機跟你不同的話，請他到商店搜尋「象棋千秋」。":"Scanning opens the app store download page. If your friend uses a different kind of phone, ask them to search for Xiangqi Qianqiu in their app store.","下載象棋千秋 App":"Get the Xiangqi Qianqiu app","免費、沒有廣告、離線也能下":"Free, no ads, plays offline","📲 下載 App，離線也能下":"📲 Get the app and play offline","裝象棋千秋 App？":"Install the Xiangqi Qianqiu app?","免費、沒有廣告。裝了以後全螢幕、沒網路也能下棋，場景、音樂都跟著裝好。":"Free with no ads. The app runs full screen and plays offline, with scenes and music included.","改用「加到主畫面」":"Add to Home Screen instead","下載 App":"Get the app","免費・沒網路也能下・全螢幕":"Free・Plays offline・Full screen","🏆 贏了！裝 App，隨時離線下一盤":"🏆 You won! Get the app to play offline anytime","📲 裝 App，離線再練一盤":"📲 Get the app and try again offline","複製這段棋譜":"Copy this game record","複製這段成績":"Copy this result","成績圖存好了，文字也複製了":"Result image saved and text copied","分享成績":"Share result","下載 App，離線解題":"Get the app and solve offline","成績圖":"Result image","這是再解一次；分享的還是第一次的成績。":"This is a re-solve; sharing still uses your first result.",
  "一次到位":"First try","走錯 1 次":"1 mistake","走錯 2 次":"2 mistakes","走錯 3 次":"3 mistakes","4 次以上":"4 or more","我的每日同題":"My Daily Puzzle","已玩":"Played","目前連續":"Current streak","最長連續":"Longest streak","沒看答案解開＝贏（用了提示也算）。連續天數只算當天解開的；補玩、看答案都會讓連續天數歸零重算。這些數字只存在這支手機。":"Solving without viewing the answer counts as a win (hints are OK). Streaks count only puzzles solved on the day; catch-up plays and viewing the answer reset the streak. These numbers are stored only on this phone.",
  "前幾天的題":"Earlier puzzles","可以補玩，記成「補玩」，不算連續天數。":"You can play them as catch-up; they're marked \"Catch-up\" and don't count toward your streak.","每日同題":"Daily Puzzle","說明":"About","成績":"Result","這個網址的題目跟那一天的每日同題對不上（網址可能複製不完整或被改過）。":"This link's puzzle doesn't match that day's Daily Puzzle (the link may be incomplete or altered).",
  "這是再解一次，看答案不會改成績，確定？":"This is a re-solve; viewing the answer won't change your result. Continue?","看答案就算這一天放棄了（成績記成「看了答案」，一樣可以分享），確定？":"Viewing the answer gives up this day (recorded as \"Viewed the answer\", which you can still share). Continue?",
  "再解一次，不改成績":"re-solve, result unchanged","補玩，不算連續天數":"catch-up, doesn't count toward the streak","成績與統計":"Results and stats","題目準備中":"Preparing the puzzle","這支手機裡的題庫是舊版，找不到這一天的題。連上網路、重新整理一次就會更新。":"The puzzle set on this phone is outdated and doesn't have this day's puzzle. Connect to the internet and refresh to update.",
  "題庫裡找不到可以出的題。":"No usable puzzle found in the puzzle set.","今天":"Today","不算連續天數":"doesn't count toward the streak","分享的只有方格、步數、走錯幾次、有沒有看提示，不會洩漏著法，也沒有名字或裝置代號；朋友點網址會打開同一天這一題。":"Sharing includes only the squares, move count, mistakes and whether hints were used; no moves are revealed and no name or device ID is included. Friends who open the link get the same day's puzzle.",
  "再解一次":"Solve again","不改成績":"result unchanged","回一盞茶":"Back to Teatime",
  /* 學習頁：棋譜庫、檢討、術語（10-db、10b、07y4） */
  "搜尋局名、棋手、賽事":"Search games, players, events","棋手":"Player","清除篩選":"Clear filters","依年代篩選":"Filter by decade","年代":"Decade","繼續研究":"Continue studying","古譜":"Classic manuals","大師對局":"Master games","匯入棋譜":"Import game","局面還原":"Set up position","管理下載":"Manage downloads",
  /* W315：棋譜庫筆數那行後面的冊子說明（local.js 的 note） */
  "推演變化後按「💾 存成棋譜」存在這支手機裡的研究":"Studies saved on this phone with \"💾 Save as game\" after exploring a line","這支手機上下完的對局":"Games finished on this phone","從棋友資料卡打開過的線上對局":"Online games opened from a friend's profile card",
  "從電腦同步":"Sync from computer","還沒有大師對局":"No master games yet","從電腦同步到手機，沒網路也能看":"Sync from a computer to the phone to view offline","載入中":"Loading","他贏的":"Their wins","他輸的":"Their losses","稱號已撤銷":"title revoked",
  "看完整生平":"Full biography","去線上對戰下一盤":"Play a game online","去挑戰電腦":"Play the computer","去看 AI 對戰":"Watch AI matches","沒有符合的棋局":"No matching games","這裡還沒有棋局":"No games here yet","紅勝":"Red wins","黑勝":"Black wins",
  "還沒有這位棋手的介紹":"No profile for this player yet","生平":"Biography","參考":"Sources","篩選棋手":"Filter players","紅黑都看":"Both colors","只看執紅":"Red only","只看執黑":"Black only","全部":"All","結果":"Result","找棋手":"Find a player",
  "全部棋手":"All players","已下載的比賽對局":"Downloaded tournament games","存在這支手機裡，沒網路也能看。刪掉後要再看可以重新下載。":"Stored on this phone and viewable offline. If you delete them, you can download them again.","從手機刪除":"Delete from phone",
  "已刪除":"Deleted","刪除":"Delete","下載":"Download","收這幾年全國賽、各地公開賽等比賽裡，「特級大師對局」沒收的對局。":"Games from recent national and regional open tournaments that aren't in \"Grandmaster games\".","開始下載":"Start download",
  "下載中":"Downloading","下載完成":"Download complete","再試一次":"Try again","連不到電腦上的程式":"Can't reach the program on the computer","許銀川對局":"Xu Yinchuan games","從電腦同步棋譜":"Sync games from computer","檢查連線中":"Checking connection",
  "已連上電腦。同步後存在這支手機裡，沒網路也能看。":"Connected to the computer. Synced games are stored on this phone and viewable offline.","現在沒有連上電腦，只能管理已經同步的資料。":"Not connected to a computer; you can only manage already synced data.",
  "怎麼連線":"How to connect","還沒同步":"Not synced","重新同步":"Sync again","同步到手機":"Sync to phone","同步完成":"Sync complete","從這支手機刪除這個資料夾？":"Delete this folder from this phone?","這步還沒評等（按 📊 賽後報告，Pikafish 會補算，再顯示藍色建議箭頭）":"This move isn't rated yet (tap 📊 Post-game report and Pikafish will rate it, then show the blue suggestion arrows)",
  "妙著：就是 Pikafish 的首選，而且是不容易找到的好棋，沒有更好的走法。":"Brilliant: Pikafish's top choice and a hard-to-find good move; there's nothing better.","正著：跟 Pikafish 的首選一樣，沒有更好的走法（所以沒有藍色箭頭）。":"Best: same as Pikafish's top choice; there's nothing better (so no blue arrow).",
  "看不清楚？按上面「▦ 平面棋盤」，棋子比較大。":"Hard to see? Tap \"▦ 2D board\" above for bigger pieces.",
  "想知道為什麼不好？按下面 🔍 分析，看對方最好怎麼應。":"Want to know why it's bad? Tap 🔍 Analysis below to see the opponent's best reply.","另一條":"Another line","白色":"White","黑色":"Black","灰色":"Gray","紅色":"Red","棕色":"Brown","橘色":"Orange",
  "黃色":"Yellow","綠色":"Green","青色":"Cyan","藍色":"Blue","紫色":"Purple","矛形箭頭":"Spear arrow","毛筆箭頭":"Brush arrow","彩帶箭頭":"Ribbon arrow","連珠箭頭":"Dotted arrow","建議走法（藍色直線箭頭，標 1、2、3）":"Suggested moves (blue straight arrows, numbered 1, 2, 3)",
  "棋局資訊":"Game info","開局":"Opening","分析":"Analysis","回到最新":"Back to latest","這步不合法":"Illegal move","自己改走":"Try my own move","自由走棋":"Free play","這條變化沒有可以推演的著法":"This line has no moves to play out","按 ▶ 或往左滑，一步一步看":"Tap ▶ or swipe left to step through",
  "Pikafish 接著往下算":"Pikafish is calculating further","這條變化已經分出勝負了":"This line is already decided","只剩將帥":"Only Generals left","為什麼和棋":"Why a draw","為什麼結束":"Why did it end","Pikafish 正在看最後這個局面":"Pikafish is looking at the final position",
  "超過 3 分鐘沒有走下一步":"No move for over 3 minutes","沒在時間內走棋":"Didn't move in time","中途離開":"Left mid-game","這盤在雙方還沒分出勝負前就中止了（例如對方離線太久），不計勝負、也不計分。":"This game was stopped before it was decided (for example, the opponent was offline too long); no result and no rating change.",
  "雙方都沒有車、馬、炮可以進攻，剩下的子力殺不了對方的將帥。":"Neither side has a Chariot, Horse or Cannon to attack with, and the remaining pieces can't checkmate.","雙方子力幾乎一樣多，沒有誰多出能決勝的子。":"Material is almost equal; neither side has the extra piece needed to win.",
  "棋盤上的子已經不多，進入殘局後很多組合在理論上就是和棋。":"Few pieces remain; many endgame combinations are theoretical draws.","另一方":"The other side","想親眼看：讓 Pikafish 幫雙方接著下，看局面會不會有變化。":"See for yourself: let Pikafish play on for both sides and watch whether anything changes.",
  "讓 Pikafish 雙方接著下 30 步":"Let Pikafish play 30 more moves for both sides","Pikafish 推演中":"Pikafish is playing it out","Pikafish 雙方接著下":"Pikafish plays on for both sides","這個局面已經分出勝負，沒有可以再走的":"This position is already decided; there's nothing more to play",
  "存成棋譜":"Save as game record","存到「我的研究」資料夾，之後可以重看、評等。":"Saves to the \"My studies\" folder so you can review and rate it later.","名稱":"Name","儲存":"Save","已存到「我的研究」":"Saved to \"My studies\"","Pikafish 評語":"Pikafish's comment",
  "只跟最好的走法比，不是整盤誰好":"compared only with the best move, not who's better overall","按 ▶ 看你走完以後的局面；想換一步試試，按「↻ 從這步重下」。":"Tap ▶ to see the position after your move; to try another move, tap \"↻ Replay from this move\".",
  "精彩的一盤":"A great game","開局局面":"Starting position","左右滑棋盤可換步":"swipe the board to change moves","回顧中":"Reviewing","繼續推演":"Keep playing out","回到棋譜":"Back to the game record","下一步變著":"Next move variation",
  "Pikafish 怎麼預判、在哪裡埋伏":"How Pikafish predicts and where it sets traps","點棋子可以自由走棋；按 🔍 看 Pikafish 分析。":"Tap pieces to move freely; tap 🔍 for Pikafish analysis.","Pikafish 分析":"Pikafish analysis","之前存的分析，不用重算":"saved analysis, no need to recompute",
  "Pikafish 思考中":"Pikafish thinking","重新分析":"Analyze again","評等這條著法":"Rate this line","請 Claude 講解":"Ask Claude to explain","請 GPT 講解":"Ask GPT to explain","分數是紅方視角，1.0 約等於一個兵。講解會用到你的 Claude 或 ChatGPT 額度，分析和評等不會。":"Scores are from Red's point of view; 1.0 is about one pawn. Explanations use your Claude or ChatGPT quota; analysis and rating don't.","分數是紅方視角，1.0 約等於一個兵。":"Scores are from Red's point of view; 1.0 is about one pawn.","這裡還沒有大師對局":"No master games here yet","這個頁面目前不開放":"This page isn't available","其他棋譜都在「📚 棋譜」裡。":"Other game records are in \"📚 Library\".",
  "講解中":"Explaining","大約半分鐘到幾分鐘":"about half a minute to a few minutes","開始評等，每步約 0.6 秒":"Rating started, about 0.6 s per move","評等完成":"Rating complete","賽後報告還在評等，好了會通知你":"The post-game report is still being rated; you'll be notified when it's ready",
  "評等中":"Rating","取消評等":"Cancel rating","Pikafish 在背景評等，可以先看棋，評好會通知你":"Pikafish is rating in the background; you can look at the game meanwhile and will be notified when it's done","評好了":"Rated","看報告":"View report",
  "賽後報告":"Post-game report","這份報告讀的是之前存在手機裡的評等，不用重算。":"This report uses ratings already saved on the phone; no recomputing needed.","賽後心得":"Post-game notes","從這一步和電腦下":"Play the computer from this move","複製 FEN":"Copy FEN",
  "改這個局面":"Edit this position","和電腦下是練習，不算戰績、不影響段位。":"Playing the computer here is practice; it doesn't count toward your record or rank.","這盤沒有著法可以匯出":"This game has no moves to export","沒有存檔，要留下來請自己走幾步再按 💾 存成棋譜":"not saved; to keep it, play a few moves and tap 💾 Save as game record",
  "翻轉棋盤":"Flip board","對手資料":"Opponent info","匯出棋譜":"Export game","適情雅趣":"Shiqing Yaqu","橘中秘":"Juzhong Mi","梅花譜":"Meihua Pu","古典開局譜":"Classical opening manuals","古典殘局譜":"Classical endgame manuals","妙棋":"Brilliant moves",
  "妙棋精選":"Selected brilliant moves","今局新篇":"Modern games","今局":"Modern","瀏覽大師棋譜":"Browse master games","按棋手找譜":"Find games by player","按賽事找譜":"Find games by event","比賽對局":"Tournament games","三冊":"three volumes","崇文書閣":"Chongwen Library","書目":"Catalog",
  "回到書閣":"Back to the library","選一本棋譜":"Choose a manual","搜尋":"Search","下載完成，箱子打開了":"Download complete; the chest is open","讀不到比賽對局的書目":"Can't load the tournament game catalog","讀不到特級大師的資料":"Can't load grandmaster data",
  "記譜":"Notation","術語":"Terms","棋盤的一到九路":"Files 1 to 9 of the board","書院碑林":"Academy stele forest","收起拓片":"Close the rubbing",
  /* 千秋盃（06c、07y7） */
  "沒有送出：目前不能報名，或這支手機的瀏覽器沒辦法簽名（請更新瀏覽器）":"Not sent: sign-up isn't open right now, or this phone's browser can't sign (please update your browser)","兵卒過河":"Soldiers Cross the River","車馬爭先":"Chariots and Horses Race",
  "炮震中原":"Cannons Shake the Plains","九宮論劍":"Duel in the Palace","雙士爭輝":"Advisors Vie for Glory","十六強":"Round of 16","八強":"Quarterfinals","準決賽":"Semifinals","決賽":"Final","紅黑各一盤":"one game each as Red and Black",
  "季軍戰":"Third-place match","千秋週擂":"Qianqiu Weekly Arena","本週擂主":"This week's champion","攻擂英雄":"Challenger hero","亞軍":"runner-up","守城大將":"Defending general","季軍":"third place","四強":"Final four","三屆擂主":"Three-time champion",
  "千秋擂主":"Qianqiu champion","🪨 千秋擂主碑":"🪨 Qianqiu Hall of Champions","擂台常客":"Arena regular","雲遊棋客是星槎上的電腦棋友，隨時陪你下棋":"The Wandering Player is a computer player on the Star Raft, always ready to play","你是本週擂主":"You are this week's champion","闖進四強":"Made the final four",
  "闖進八強":"Made the quarterfinals","謝謝你上擂台":"Thanks for entering the arena","這一屆真人不到 2 位，是闖擂練習，只發參加獎":"Fewer than 2 human players this time, so it's arena practice with participation prizes only","這一週你的名字旁邊會有 🏆，也刻上了千秋擂主碑。":"This week a 🏆 appears next to your name, and you're carved on the Qianqiu champions' stele.",
  "你的擂台比賽開始了":"Your arena match has started","5 分鐘內沒有入座算棄擂。比賽中不能悔棋，下滿 20 回合才能提和。":"Not seated within 5 minutes counts as a forfeit. No undo during the match, and draws can be offered only after 20 full moves (each side has moved 20 times).",
  "入座":"Take your seat","等一下":"Wait","你有一盤進行中的對局，去打擂台會離開它，確定？":"You have a game in progress. Going to the arena will leave it. Continue?","去打擂台":"Go to the arena","千秋盃要用安裝在手機上的 App（GitHub 版）。":"The Qianqiu Cup needs the app installed on your phone (GitHub version).",
  "連線到大廳，讀取本週的擂台":"Connecting to the lobby and loading this week's arena","等前一場的勝者":"waiting for the previous winner","還沒收到本週的擂台資訊。裁判台在開發者的電腦上，電腦開著的時候才有比賽；過一會兒再來看看。":"This week's arena info hasn't arrived yet. The referee desk runs on the developer's computer, so matches happen only when it's on; check back later.",
  "取消報名":"Cancel sign-up","我要報名":"Sign me up","你有報名，記得準時回來點將。":"You're signed up; remember to come back on time for roll call.","這一屆報名已經截止，下週一再來報名。":"Sign-up for this round is closed; come back next Monday.",
  "你這一屆沒有報名，可以等開打後來觀戰。":"You didn't sign up this time; you can watch once it starts.","點將完成！開打時會跳出「入座」，留在 App 裡等一下。":"Roll call done! \"Take your seat\" will pop up when it starts; stay in the app.","點將":"Roll call",
  "我到了":"I'm here","這一週休賽":"No tournament this week","這一屆真人不到 2 位，是「闖擂練習」：照常比賽，只發參加獎。":"Fewer than 2 human players this time, so it's \"arena practice\": matches run as usual with participation prizes only.",
  "這一屆你止步了，謝謝你上擂台！可以留下來觀戰，看誰當上擂主。":"Your run ends here this time. Thanks for entering the arena! Stay and watch who becomes champion.","闖擂練習只發參加獎":"arena practice gives participation prizes only","你的成績":"Your result",
  "技壓群雄，登頂擂主！下週擂台虛位以待，誰來攻擂？":"You outplayed everyone and became champion! Next week's arena awaits a challenger.","報名送出了，等裁判台確認":"Sign-up sent; waiting for the referee desk to confirm","確定取消這一屆的報名？":"Cancel your sign-up for this round?",
  "已送出取消":"Cancellation sent","點將送出了":"Roll call sent","比賽規則":"Tournament rules","16 強單淘汰：兵卒過河（16 強）→ 車馬爭先（8 強）→ 炮震中原（準決賽）→ 九宮論劍（決賽，紅黑各一盤）；另有一盤雙士爭輝（季軍戰）":"16-player single elimination: Soldiers Cross the River (round of 16) → Chariots and Horses Race (quarterfinals) → Cannons Shake the Plains (semifinals) → Duel in the Palace (final, one game each as Red and Black); plus Advisors Vie for Glory (third-place match)",
  "每方 10 分鐘，每走一步加 5 秒；每一步最多 3 分鐘":"10 minutes per side plus 5 seconds per move; at most 3 minutes per move","和棋就加賽一盤超快棋（紅 5 分、黑 4 分），正局拿黑的人拿紅；加賽再和，算黑方勝":"A draw leads to one armageddon game (Red 5 min, Black 4 min) where the player who had Black takes Red; if that is drawn too, Black wins",
  "落子無悔：比賽中不能悔棋，下滿 20 回合才能提和":"No take-backs: no undo during the match, and draws can be offered only after 20 full moves (each side has moved 20 times)","開打 5 分鐘還沒入座算棄擂。比賽中斷線不會中止，時間照走，回來可以接著下":"Not seated 5 minutes after the start counts as a forfeit. Disconnecting doesn't pause the match; the clock keeps running and you can continue when you're back",
  "對手是不是本人：裁判台用報名時的簽名核對雙方手機的金鑰，比賽中兩支手機互傳的連線訊息也都簽名（點棋盤右下角的訊號膠囊，看得到「裁判台認證」和指紋）":"Is it really them: the referee desk checks both phones' keys against the sign-up signatures, and all messages between the two phones during the match are signed too (tap the signal pill at the bottom right of the board to see \"referee verified\" and the fingerprints)",
  "名次獎：擂主 🪙將令 3 枚、亞軍 2 枚、四強 1 枚，八強 💡提示棋 3 顆，十六強 💡2 顆＋↶1 張，另有修為":"Placement prizes: champion 3 🪙command tokens, runner-up 2, final four 1; quarterfinals 3 💡hint tokens; round of 16 2 💡 plus 1 ↶; plus XP",
  "家長看這裡":"For parents","千秋盃每週六下午 14:00 開始，大約 17:15 結束；每盤大約 20 分鐘，輸了就結束，最多下 5 盤。完全免費、沒有任何付費，獎品只是 App 裡的徽章和道具。比賽在公開伺服器上進行，只傳暱稱和棋步，建議不要用本名。人數不夠時，空位由 App 的常駐「虛擬棋客」補上，籤表上會標出來":"The Qianqiu Cup starts every Saturday at 2:00 p.m. and ends around 5:15 p.m.; each game takes about 20 minutes, a loss ends your run, and you play at most 5 games. It is completely free with no payments; prizes are only in-app badges and items. Matches run on a public server and only nicknames and moves are sent, so we suggest not using your real name. Empty spots are filled by the app's resident \"virtual players\", marked in the bracket",
  "說書台":"Storytelling stage","台下看座":"Audience seats","擂主虛位以待":"The champion's seat awaits","楚河":"Chu River","漢界":"Han Border","對陣金榜":"Bracket board","英雄帖":"Hero roll","大掛盤":"Big demo board","等下一盤開打":"Waiting for the next game",
  "週六開擂後，掛上正在下的對局":"After Saturday's start, live games are hung here","還沒有排出對陣，週六點將截止後就會貼上金榜":"No bracket yet; it goes up after Saturday's roll call closes","還沒有排出對陣，週六點將截止後就會貼上金榜；先看看歷屆擂主":"No bracket yet; it goes up after Saturday's roll call closes. See past champions for now",
  "這會兒沒有正在下的對局，下一盤開打就掛上來，點一下觀戰":"No game is live right now; the next one will be hung here. Tap to watch","週六開擂後，大掛盤會掛上正在下的對局，點一下就能觀戰":"After Saturday's start, the big board shows live games; tap to watch",
  "旗亭樓上的歌台":"Singing stage upstairs in the Flag Pavilion","客舍樓上的說唱台":"Storytelling stage upstairs in the inn","茶樓二樓的說書台":"Storytelling stage on the teahouse's second floor",
  /* 星槎與渡口的入口標籤、出口（07f、07w9、07y、07z4） */
  "回棋鎮":"Back to town","棋鎮":"chess town","走回書院":"Walk back to the Academy","下樓":"Go downstairs","掀簾":"Through the curtain","對戰茶樓":"the Play Teahouse","學習書院":"the Learning Academy","天字客房":"Best guest room",
  "回上一頁":"Back to previous page","時光之苑":"Garden of Time","回起航頁":"Back to the sailing page","船艙石桌":"Cabin stone table","船頭的說書人":"Storyteller at the bow","千秋石桌":"Qianqiu stone table","說書人":"Storyteller","幻影指導局":"Phantom lesson game",
  "古戰場":"Ancient battlefield","路人棋友":"Passing player","旅人":"Traveler","秘境棋友":"Hidden-realm players","擂主":"Arena champion","擂台":"Arena","千秋殘局":"Qianqiu endgames","開始下棋":"Start playing","黑方先走":"Black moves first",
  "紅方先走":"Red moves first","學會了":"Learned","重溫":"Revisit","看示範棋局":"Watch demo game","這一朝的棋":"Xiangqi of this dynasty","讀這一章":"Read this chapter","讀過了":"read","書架":"Bookshelf","船艙書架":"Cabin bookshelf","說書人講的故事":"Stories told by the storyteller",
  "行囊":"Pack","隨時可換":"change anytime","棋童資料":"Player profile","存檔與讀檔":"Save and load","3 格存檔":"3 save slots","雲河怪事":"Cloud River mysteries","解局":"Solve","對弈":"Play","聽書":"Listen to stories","打擂":"Arena","本站目標":"Goals at this stop",
  "船錨卡住了":"The anchor is stuck","還不能起航":"Can't set sail yet","起航":"Set sail","現在停靠":"Docked at","開往":"Heading to","旅程終點":"Journey's end","說書人的學徒":"Storyteller's apprentice","十三站都能去":"all 13 stops open","說書人的學徒，十三站都能去":"Storyteller's apprentice, all 13 stops open",
  "說書人學徒":"Storyteller's apprentice","13 站":"13 stops","還沒選角色":"No character chosen yet","看航線":"View route","回星槎頁":"Back to the Star Raft","石桌已補全":"Stone table complete","石桌補全了":"The stone table is complete",
  "傾斜手機看立體":"Tilt phone for 3D","先下這盤棋":"Play this game first","示範棋局":"Demo game","正文載入中":"Loading text","先往下讀":"Read on first","上一章":"Previous chapter","下一章":"Next chapter","跟電腦下一盤":"Play the computer","13 站都走完了":"All 13 stops done",
  "今天打千秋盃":"Qianqiu Cup today","找找靈感":"Find inspiration","再想一下":"Think again","跟幻影練一題":"Practice a puzzle with the Phantom","星槎停靠":"Star Raft docked","解這一局":"Solve this game","點一下跳過":"Tap to skip","雲河驛站":"Cloud River inn",
  "船艙":"Cabin","🌟 換人":"🌟 Switch","🎭 開始故事":"🎭 Start the story","先逛逛，之後再開始故事":"Look around first, start the story later","📖 第一章":"📖 Chapter 1","📖 接著看第一章":"📖 Continue Chapter 1","⚔ 開新的旅程":"⚔ Start a new journey","⚔ 新的旅程":"⚔ New Journey","新的旅程":"New journey","這支手機的 iOS 版本太舊，電腦棋手無法運作；請到「設定 → 一般 → 軟體更新」更新 iOS":"This phone's iOS is too old for the computer opponent to run; update iOS in Settings → General → Software Update","落子、吃子、將軍、點錯時手機震一下（用手機內建的觸覺回饋）":"The phone gives a light tap on moves, captures, checks and mistaps (using its built-in haptics)","玩家登記預設關閉，你在下面打開「📨 送出玩家登記給開發者」才會送。":"Player registration is off by default. It is sent only if you turn on \"📨 Send player registration to the developer\" below.","↩ 回上一頁":"↩ Back","七星":"Seven Stars","▶ 接著下":"▶ Keep playing","＋ 開新局":"＋ New game","旅伴與軍師各獻一策，你採用哪一策？":"Your companions and the strategists each offer a plan. Which will you take?","去開頭畫面":"Go to the start screen","三格存檔都有人了":"All three save slots are used","航行難度":"Voyage difficulty","現在":"now","多數人選這個":"most people pick this","看這一站":"See this stop","千秋大百科":"Qianqiu encyclopedia",
  "想多看一題":"One more puzzle","七星同局圖鑑":"Seven Stars puzzle album","熱身":"Warm-up","變化題":"Variation puzzles","選做":"optional","雲河":"Cloud River","秦":"Qin","漢":"Han","三國":"Three Kingdoms","魏晉":"Wei-Jin","南北朝":"Northern and Southern dynasties",
  "隋":"Sui","唐":"Tang","五代":"Five Dynasties","宋":"Song","元":"Yuan","明":"Ming","清":"Qing","我的起手":"My openings","棋力考校":"Strength test","我的勝負簿":"My record","分門習練":"Theme training","錯著重習":"Mistake drills","象戲規則":"Rules of xiangqi",
  "初學講武場":"Boot camp","初學教場":"Boot camp","初學校場":"Boot camp","棋譜石室":"Game library","棋譜祕閣":"Game library","棋譜書樓":"Game library","棋譜閣":"Game library","找真人選「線上對戰」；自己練選「挑戰電腦」":"To play people, choose \"Online play\"; to practice alone, choose \"Play the computer\"",
  "苑中石桌":"Garden stone table","橋上石桌":"Bridge stone table","坐下來，就在這張石桌下一盤":"Sit down and play a game at this stone table","園子":"Garden","移步後園":"Go to the back garden","千秋翰林書院":"Qianqiu Hanlin Academy","前院啟蒙":"basics in the front court",
  "中庭日課":"daily lessons in the courtyard","講堂考校":"tests in the lecture hall","藏書閣典藏":"collections in the library","徽州深院茶樓":"Huizhou courtyard teahouse","天井對弈":"games in the courtyard","靠窗挑戰":"challenges by the window",
  "踢館擂台":"the arena","二樓千秋盃":"the Qianqiu Cup upstairs","這一站學會了，殘影清楚起來了":"You've learned this stop; the faded image is getting clearer","在雲河裡學會這一站，殘影就會變清楚":"Learn this stop on the Cloud River and the faded image will clear up",
  "珍品":"Treasures","消寒圖":"Winter-dispelling chart","輿圖":"Map","千秋印譜":"Qianqiu seal album","園子棋友":"Garden players","棋罐":"Piece jar","提示棋":"Hint tokens","棋史卡":"History cards","悔棋符":"Undo tokens","將令":"Command tokens",
  "預習卷":"Preview scrolls","對局時按「🎒 寶物」用；修為越高，每天送越多。":"Use them in games via \"🎒 Items\"; the higher your XP, the more you get each day.","對局時按「🎒 寶物」用，退回一步。":"Use them in games via \"🎒 Items\" to take back a move.",
  "拿去驛站的點將台換東西。":"Trade them at the inn's command platform.","附在石桌往事的關卡裡。":"Included in Stone Table Tales stages.","每盤棋下完都有機會掉提示棋、悔棋符。":"Every finished game may drop hint tokens or undo tokens.","石桌往事每關收兵、馬、車放進棋罐，集到門檻換寶物和稱號。":"Each Stone Table Tales stage adds Soldiers, Horses and Chariots to the jar; reach thresholds to earn items and titles.",
  "書齋":"Study","棋鎮書齋：亮格櫃、書格、輿圖、立軸和畫桌上的收藏":"Chess town study: collections on the display cabinet, bookshelf, map, hanging scroll and painting desk","這一格還是淡墨的，多收幾件珍品就會變成彩色。":"This slot is still in faint ink; collect more treasures to bring it to color.",
  "中":"Medium","下棋時右上角多一個 🎤，按下去說「馬八進七」「炮二平五」就會走":"Adds a 🎤 at top right during games; press it and say a move in Chinese notation to play it","這個版本不支援":"This version doesn't support it",
  "還沒連上大廳，等一下再試":"Not connected to the lobby yet; try again in a moment","已送出，等電腦回覆":"Sent; waiting for the computer to reply","電腦沒有回覆：虛擬玩家的程式可能沒在跑":"The computer didn't reply: the virtual player program may not be running",
  /* 設定頁：開關底下的說明小字、各列、提示（05-settings、11b-a11y、07f、07w7） */

  /* 線上大廳（02-shell Lobby、07x2 天井、07x3 名冊） */

  /* 大廳安全：檢舉、封鎖、稱號、家長（07x4） */

  /* 連線狀態小卡（07hs-netsig） */

  /* 學習頁：一盞茶殘局、珍品藏局（07c、07c2） */

  /* 學習頁：每日同題（07dq） */

  /* 學習頁：棋譜庫、檢討、術語（10-db、10b、07y4） */

  /* 千秋盃（06c、07y7） */

  /* 星槎與渡口的入口標籤、出口（07f、07w9、07y、07z4） */

  /* 補充：線上結果、殘局地圖花瓣、書閣短標籤、除錯 */
  "留在這裡":"Stay here","桃花瓣":"Peach petal","杏花瓣":"Apricot petal","荷花瓣":"Lotus petal","桂花":"Osmanthus","楓葉":"Maple leaf","梅花瓣":"Plum petal","紅梅瓣":"Red plum petal","適情":"Shiqing","橘中":"Juzhong","梅花":"Meihua",
  "已複製除錯資訊（不含金鑰、代號、名字）":"Debug info copied (no keys, IDs or names)","象棋千秋 連線除錯（匿名統計，不含金鑰、代號、名字）":"Xiangqi Qianqiu connection debug (anonymous stats, no keys, IDs or names)","象棋千秋 連線除錯：現在不在線上對局裡":"Xiangqi Qianqiu connection debug: not in an online game right now",
  "已變更⚠（跟上次對局不是同一把）":"Changed ⚠ (not the same key as last game)","補狀態":"Resend state","要狀態":"Request state","處理":"Status","對方最近的聊天":"Opponent's recent chat","沒有名字":"no name","檢舉的人同時封鎖了他":"the reporter also blocked them",
  "☁電腦＝雲遊棋客（電腦棋友）":"☁Computer = Wandering Player (computer player)","這 7 天一次的免簽":"this week's free pass",
  /* 設定頁：開關底下的說明小字、各列、提示（05-settings、11b-a11y、07f、07w7） */

  /* 線上大廳（02-shell Lobby、07x2 天井、07x3 名冊） */

  /* 大廳安全：檢舉、封鎖、稱號、家長（07x4） */

  /* 連線狀態小卡（07hs-netsig） */

  /* 學習頁：一盞茶殘局、珍品藏局（07c、07c2） */

  /* 學習頁：每日同題（07dq） */

  /* 學習頁：棋譜庫、檢討、術語（10-db、10b、07y4） */

  /* 千秋盃（06c、07y7） */

  /* 星槎與渡口的入口標籤、出口（07f、07w9、07y、07z4） */

  /* 補充：線上結果、殘局地圖花瓣、書閣短標籤、除錯 */

  /* 補充：設定的開發者表格與刪除資料、大廳安全的小段落、棋譜庫 */
  "App 主程式、離線的對局和棋譜資料庫、線上大廳、3D 園子（three.js）":"Main app, offline games and game database, online lobby, 3D garden (three.js)","所有畫面的版面、顏色、動畫":"Layout, colors and animations of every screen","Pikafish 象棋引擎，編成 WebAssembly 在手機的瀏覽器裡跑":"Pikafish xiangqi engine, compiled to WebAssembly to run in the phone's browser",
  "建置網站、大廳 32 位常駐角色、出題、妙棋搜尋、難度校正":"Site build, the lobby's 32 resident characters, puzzle generation, brilliant-move search, difficulty calibration","Gemini 出圖、棋譜資料整理":"Gemini image generation, game data processing",
  "Windows 上的啟動和出圖腳本":"Launch and image scripts on Windows","意見回饋管理頁（接 Google 表單和試算表）":"Feedback admin page (connected to Google Forms and Sheets)","棋譜、題庫、故事、朝代資料":"Game records, puzzles, stories, dynasty data",
  "線上大廳用 MQTT 通訊協定連線；Pikafish 的神經網路權重另外下載。":"The online lobby connects over MQTT; Pikafish's neural network weights are downloaded separately.","不用等機率：直接掉進黑洞、叫出小黑洞／星門、開任一星系、重設黑洞篇進度":"Skip the odds: fall into the black hole, summon a small black hole or star gate, open any galaxy, reset black-hole progress",
  "把 32 位虛擬玩家的積分、戰績、練習紀錄全部歸零？舊資料會整份存在電腦上，不會丟。":"Reset the ratings, records and practice logs of all 32 virtual players? The old data is kept in full on the computer.","這支手機要先用「連線到開發者的電腦」配對過，才能送出重置":"This phone must first be paired via \"Connect to the developer's computer\" before it can send a reset",
  "想留著，先按「不要刪」，到設定用「換手機」把存檔搬到別支手機。":"To keep it, tap \"Don't delete\" first, then use \"Move to a new phone\" in Settings to move your save to another phone.","字級可以到「最大」2 倍，預設跟著手機的字級：在設定房間的「🖌 字體」。鍵盤：B 棋盤、R 讀盤面、S 狀態、M 上一步、W 我在哪、? 說明。":"Text can go up to \"Largest\" (2x) and follows the phone's text size by default: see \"🖌 Font\" in the settings room. Keyboard: B board, R read the board, S status, M last move, W where am I, ? help.",
  "臺北":"Taipei","想跟家人朋友下棋，可以用":"To play with family and friends, use","（同一支手機兩個人輪流下）；挑戰電腦、石桌往事、殘局、棋譜都照常可以玩。":"(two players take turns on one phone); playing the computer, Stone Table Tales, endgames and the game library all still work.",
  "這張說明只會自動跳一次":"This guide pops up automatically only once","開發者的收件處已經收到這筆檢舉":"the developer's inbox has received this report","開發者的收件處已收到":"the developer's inbox has received it","現在送不出去，檢舉先存在這支手機，有網路會自動補送":"it can't be sent right now; the report is saved on this phone and will be sent automatically when online",
  "局面還原（沒有存檔，要留下來請自己走幾步再按 💾 存成棋譜）":"Set up position (not saved; to keep it, play a few moves and tap 💾 Save as game record)","棋風":"Style",
  /* 主線「星槎遠征令」、首頁「下一步」、三個大禮包（07mnq-mainquest.js，評比第 17、18 輪 B5：P41.1、P41.4）；章名＝朝代（已有）＋副標，「古典・河圖初渡」照「・」切段各自翻 */
  "河圖初渡":"Crossing the River Chart","日落之前":"Before Sunset","長安星火":"Sparks over Chang'an","赤壁連環":"Chained Ships at Red Cliffs","竹林清談":"Talks in the Bamboo Grove",
  "飛燕過河":"Swallow over the River","運河聽潮":"Tides of the Grand Canal","長安燈會":"Lantern Festival in Chang'an","驛路風旗":"Wind Flags on the Post Road","汴梁點茶":"Whisked Tea in Bianliang",
  "草原星路":"Star Road over the Grassland","徽州當鋪":"The Huizhou Pawnshop","揚州急遞":"Express Post to Yangzhou","古典":"Classic","經典":"Classic","青石園":"Bluestone Garden",
  "秦朝":"Qin dynasty","漢朝":"Han dynasty","隋朝":"Sui dynasty","唐朝":"Tang dynasty","宋朝":"Song dynasty","元朝":"Yuan dynasty","明朝":"Ming dynasty","清朝":"Qing dynasty",
  "破局":"Break the Deadlock","古典之印":"Classic Seal","秦之印":"Qin Seal","星槎遠征令":"Star Raft Expedition Orders","星槎遠征札記":"Star Raft Expedition Journal",
  "七星授印禮":"Seven Stars Seal Ceremony","七星授印":"Seven Stars Seal","七星授印已成，雲河星槎為你點亮第一段航路":"The Seven Stars have granted their seal; the Cloud River Star Raft lights the first stretch of your route",
  "破局錦囊":"Breakthrough Pouch","你破開第一局迷霧，這份錦囊記下你的初勝":"You broke through the first fog; this pouch records your first win",
  "朝代遠征補給":"Dynasty Expedition Supplies","新朝渡口已至，請收下此地的樂聲、線索與圖鑑":"You have reached a new dynasty's ferry; take this place's music, clue and codex page",
  "遠征補給":"Expedition supplies","贏第一盤":"Win your first game","家鄉":"Home","回家鄉":"Back home","家鄉棋盤":"Home board","雲河新使":"New Envoy of the Cloud River","初勝":"First Victory",
  "圖鑑入門卷":"Codex starter scroll","開始第一章":"Start Chapter 1","一盞茶額外題":"Bonus Teatime puzzle","去解額外題":"Solve the bonus puzzle","景點線索":"Landmark clue","札記一頁":"One journal page",
  "打開遠征令":"Open Expedition Orders","出發":"Set off","這一章即將開放":"This chapter is coming soon","即將開放":"Coming soon","試玩":"Preview","再看一次":"Watch again","前往":"Go",
  "配樂收藏":"Music collection","先看完上一章":"Finish the previous chapter first",
  /* 11/15 遠征令面板拿掉：配樂收藏、再看第一章搬到設定 → 聲音（07mnq mnqSndRow、mnqMusic、mnqNotes） */
  "重看開場":"Rewatch the opening","天河初裂":"The Sky River Splits",   /* 11/17 晚：更多玩法、設定 → 聲音 → 氛圍的「🎬 重看開場」（07stq stqXuReplay） */
  "再開一段旅程":"Start a new journey","踏上旅程":"Set out","不練了，踏上旅程":"Skip practice and set out",
  "回開頭畫面":"Back to title screen","開場進行中，接著剛才那一段":"Opening in progress — pick up where you left off","練習進度會留著，之後從「▶ 繼續」接著練":"Your practice progress is kept — resume from \"▶ Continue\"",   /* 11/17 晚 iMac I P3：開新旅程途中的「回開頭畫面」、開頭畫面「▶ 繼續」這一趟（07stq stqXu*、05b、08b） */
  "每段旅程都由齊轍出發，其他六位在星槎旅程中陸續加入。想從頭再走一次，請回開頭畫面開始「新的旅程」——可以存到另一格，不會蓋掉這段。":"Every journey begins with Qi Zhe; the other six join along the Star Raft's route. To start over, go back to the title screen and begin a \"New journey\" — you can save it to another slot without overwriting this one.",   /* 11/17 晚開發者「統一齊轍」：破關卡（07q）、旅程鎖定（05b journeyLock）、一步殺頁（05b fwPaint）不再暗示可以選主角 */
  "再看第一章":"Rewatch Chapter 1","看第一章":"Watch Chapter 1","星槎停到新朝代，就會收進那一朝的配樂。":"When the Star Raft reaches a new dynasty, that dynasty's music is added here.",
  "角色成長":"Character growth",
  "收下七星授印禮，星槎啟航":"Received the Seven Stars Seal Ceremony; the Star Raft sets sail",
  "星槎的札記：收下七星授印禮就有第一頁，每到一個新朝代多一頁。配樂收藏在設定 → 聲音。":"The Star Raft journal: the first page comes with the Seven Stars Seal Ceremony, and each new dynasty adds a page. The music collection is in Settings → Sound.","下架的章從頭試":"Retry withdrawn chapters from the start","清掉這幾章的進度":"clears these chapters' progress",
  "已關閉試玩，重新載入…":"Preview off, reloading…","已打開試玩，重新載入…":"Preview on, reloading…","已清掉，重新打開遠征令":"Cleared; reopening Expedition Orders",
  "解開一盤，殘譜就多一行字，桌邊的刻痕也亮回一小段。":"Solve one, and the broken manual gains a line; a little more of the carving on the table edge lights up again.",
  "收下七星授印禮，星槎遠征令開始":"Received the Seven Stars Seal Ceremony; the Star Raft Expedition Orders begin","第一次下贏電腦，收下破局錦囊":"First win against the computer; received the Breakthrough Pouch",
  "航線亮燈":"Route lantern lit","這一朝還沒有留下足跡。":"No footprints in this dynasty yet.","星路歷程":"Star route log",
  "主線「星槎遠征令」的札記：收下七星授印禮就有第一頁，每到一個新朝代多一頁，還有那一朝的配樂收藏。":"Journal of the main quest, Star Raft Expedition Orders: the first page comes with the Seven Stars Seal Ceremony, and each new dynasty adds a page and that dynasty's music.",
  "頁":"pages","選好角色，收下七星授印禮":"Pick a character and receive the Seven Stars Seal Ceremony","第一次跟電腦下贏，收下破局錦囊":"Win against the computer for the first time and receive the Breakthrough Pouch",
  /* 主線電影的任務卡、略過、危機題、殘局解開儀式的標籤（07mnf-mainfilm.js）；電影字幕、儀式字幕是劇情，照規則不翻 */
  "破局！":"Break the Deadlock!","上船，出發！":"All aboard, set off!","收下古典之印":"Accept the Classic Seal","收下秦之印":"Accept the Qin Seal","找路！":"Find the way!","車有路了":"The cart has a way through",
  "略過":"Skip","主線電影":"Main story film","一步，打開河口！":"One move to open the river mouth!","看你的本命棋子：一路衝到底！":"Look at your life piece: charge all the way!",
  "看藍框那顆棋子。":"Look at the piece in the blue frame.","看軍師演示":"Watch the strategist's demo","軍師：看好了——":"Strategist: watch closely…","殘譜補上一行":"A line added to the broken manual","千秋棋話":"Qianqiu Chess Tales",
  "先找乾地，再直走！":"Find dry ground first, then go straight!","別硬衝！旁邊哪一路是空的？":"Don't force it! Which file beside it is open?","黑士一進，就把俥吃回去。":"One step by the black advisor and it captures the chariot back.",
  "替俥找路":"Find a path for the chariot","俥怎麼走":"How the chariot moves","俥可以直走或橫走，中間不能有棋子擋著。先找一條沒被擋住的路，再去威脅對方的將。":"The chariot moves straight along a file or rank with nothing in between. First find a path that isn't blocked, then threaten the opponent's general.",
  "跟剛才的車一樣：別硬拉。點紅俥，自己走。":"Don't force it. Tap the red chariot to find a path.","黑將躲開了。再走一步，讓它無路可走。":"The general moved aside. Find the finishing move.",
  "先試看兩條路會怎樣（試看不算數）。":"First preview what each path does (previews don't count).","正面硬衝":"Charge straight ahead","俥一衝，黑士一進就吃回來，路斷了。":"The chariot charges, the black advisor steps up and captures it: the path is cut.",
  "先橫移":"Slide sideways first","八路上下都空，黑將只能往旁邊躲。接下來呢？":"File 8 is open top to bottom, so the black general can only step aside. What next?",
  "藍框是俥。箭頭是走得通的路；紅圈那格走過去會被吃。":"The blue frame is the chariot. Arrows show open paths; moving to a red-ringed square gets it captured.",
  "黑將躲開了。看看俥現在能不能沿空的那一路直衝到底。":"The general moved aside. Can your chariot use the open file?","先看俥能走到哪些地方。":"First see where the chariot can go.",
  "比較兩條通路，哪一條能接著威脅黑將？":"Compare the two paths: which one keeps threatening the black general?","俥先往左橫走到八路（九路也行）：那一路上下都空著。":"Slide the chariot left to file 8 first (file 9 works too): that file is open top to bottom.",
  "黑將躲開了。俥沿著空的那一路直衝到底，將軍！":"The black general stepped aside. Charge the chariot down the open file: check!","我先走一步：俥往左橫走到八路，這一路沒有棋子擋。":"I'll make the first move: the chariot slides left to file 8, where nothing blocks it.",
  "黑將往旁邊躲。我再走一步：俥直衝到底線，將軍！":"The black general steps aside. My next move: the chariot charges to the back rank, check!","這裡還過不去。先看它怎麼擋。":"Can't get through here yet. See how it blocks first.","換條能走的路，再試。":"Try again with a path that works.",
  "對話：點一下繼續":"Dialogue: tap to continue",
  /* 星夜茶話會、石桌邊歇一歇（07t-episodes.js 第 4 種插曲）：標題、按鈕、眼力題；角色台詞、說書人的話是劇情，照規則不翻 */
  "星夜茶話會":"Starry Night Tea Party","石桌邊歇一歇":"A Break by the Stone Table","1 分鐘眼力題，二選一":"1-minute eye test, pick one","一步將軍":"Check in one move","傌的將軍點":"Horse checking squares",
  "點出走一步就能將軍的紅子：走了之後就成將軍的那顆子都算，讓路給別的子將軍的也算（有好幾顆就點其中一顆）。":"Tap a red piece whose move gives check, including one that steps aside so another piece gives check (if there are several, tap any one).",
  "點出所有「紅傌站上去就將軍」的格子（臥槽、掛角都算，吃黑子也算；被擋住馬腳的不算）。":"Tap every square where a red horse would give check (corner and side checks count, and so do squares it would capture on; blocked horse legs don't).",
  "今天先不玩，直接去睡":"Not tonight, off to bed","先不玩":"Not now","提早結束":"End early","一分鐘到了":"Time's up","挑一樣帶走":"Pick one to take","燈花":"Lamp flower",
  "夜深了，早點休息":"It's late, get some rest","收下一朵燈花":"Received a lamp flower","先不理":"Dismiss","插曲":"Interlude",
  /* 黑洞練習賽、黑洞局轉橫向提示（07bhtl-tdlearn.js、07bh-blackhole.js） */
  "不算輸贏":"no win or loss recorded","規則程式還沒載好":"The rules engine hasn't loaded yet","星槎回航":"Return to the Star Raft","手機轉成橫向，黑洞星盤會滿版":"Turn your phone sideways to fill the screen with the black hole board",
  /* 石桌往事換朝代的提示（07-legend.js storyEraSync） */
  "故事發生在元末明初，畫面換成元朝風格；離開故事會換回你原本的朝代":"The story is set in the late Yuan and early Ming, so the screens switch to the Yuan style; leaving the story switches back to your own dynasty",
  "故事發生在明朝，畫面換成明朝風格；離開故事會換回你原本的朝代":"The story is set in the Ming dynasty, so the screens switch to the Ming style; leaving the story switches back to your own dynasty",
  /* 換手機轉移碼（05-settings xfRecv、05b-save XFER4；評比第 18 輪第 4 項 8 碼停收） */
  "這是舊版的 8 碼轉移碼，已經停用。請在舊手機打開 App（會自動更新），重新產生一組新的轉移碼。":"This is an old 8-character transfer code and it is no longer accepted. Open the app on your old phone (it updates itself) and create a new transfer code.",
  "這是舊版的 8 碼轉移碼，已經停用。":"This is an old 8-character transfer code and it is no longer accepted.","轉移碼是 10 碼":"Transfer codes have 10 characters","輸入舊手機上顯示的 10 碼轉移碼":"Enter the 10-character transfer code shown on your old phone",
  "輸入轉移碼":"Enter transfer code","下載資料":"Download data","連線中…":"Connecting…",
  /* W158②（11/28）：換機兩端一致（按取代、寫好才用掉碼）、兒童模式產碼要家長確認 */
  "用舊手機的資料取代這支手機？":"Replace this phone's data with the old phone's?",
  "取代並重新開啟":"Replace and restart",
  "這支手機原本的修為、戰績和設定會被換掉；棋譜是合併，這支手機原有的不會刪。這支手機會保留自己的裝置代號。":"This phone's progress, record and settings will be replaced; game records are merged, so the ones already on this phone stay. This phone keeps its own device ID.",
  "按「取代並重新開啟」、資料寫好以後，這組轉移碼才會用掉；按「取消」不會用掉，期限內還能再輸入。":"The transfer code is used up only after you tap \"Replace and restart\" and the data has been written. Tapping \"Cancel\" does not use it, and you can enter it again before it expires.",
  "已取消：這組轉移碼沒有用掉，期限內還能再輸入。":"Cancelled: the transfer code was not used, and you can enter it again before it expires.",
  "這組轉移碼已經轉到另一支手機，這支手機沒有被改動。要再搬一次，請在舊手機重新產生":"This transfer code has already been used by another phone. Nothing on this phone was changed. To move again, create a new code on the old phone.",
  "這組轉移碼已經過期或作廢，這支手機沒有被改動。請在舊手機重新產生":"This transfer code has expired or was cancelled. Nothing on this phone was changed. Create a new code on the old phone.",
  "連不上線上伺服器，這支手機沒有被改動。等一下再輸入一次轉移碼":"Can't reach the online server. Nothing on this phone was changed. Enter the transfer code again in a moment.",
  "兒童模式要先通過家長確認，才能產生轉移碼。":"In Kids Mode, a parent check is needed before creating a transfer code.",
  "伺服器現在存不下這份資料，這組轉移碼不能用，存檔還在這支手機上。請晚點再按一次產生轉移碼，或改用「匯出成檔案」":"The server cannot store this data right now, so this transfer code will not work. Your saves are still on this phone. Please create a code again later, or export your saves to a file instead.",
  "家長確認已經過期，請再按一次產生轉移碼、重新答題。":"The parent check has expired. Tap Create code again and answer a new question.",
  "連不上線上伺服器，這組轉移碼還沒作廢：到期限就會失效，這支手機連上時會再清一次。":"Can't reach the online server, so this transfer code has not been cancelled yet. It stops working when it expires, and this phone will try to clear it again once it connects.",
  "上傳到一半斷線了，已上傳的部分還沒清掉（已經加密，沒有轉移碼解不開），下次打開 App 會再清一次。請再按一次產生轉移碼":"The connection dropped during the upload and the uploaded part could not be cleared yet (it is encrypted and cannot be opened without the code). The app will try to clear it again next time it opens. Please create a new code.",
  "兒童模式開著（或家長關掉線上大廳）時，這支手機不連線，收不了轉移碼。請家長先到「設定 → 👪 家長與護眼」關掉兒童模式、打開線上大廳，再輸入一次；這組轉移碼沒有用掉。":"While Kids Mode is on (or a parent has turned off the online lobby), this phone stays offline and cannot receive a transfer code. Ask a parent to open Settings → 👪 Parents and eye breaks, turn off Kids Mode and turn on the online lobby, then enter the code again. The code has not been used.",
  "兒童模式：轉移碼會把整份存檔加密後暫放到線上伺服器，請家長先答一題。":"Kids Mode: a transfer code encrypts the whole save and holds it on the online server for a while. A parent needs to answer one question first.",
  /* 所有頁面共用的頂欄（開發者 11/14 選定）：時辰鐘旁的小字（07w8-shichen.js clkPaint）、登船天數與節氣、右上角的官階與修為（07-legend.js meChip、06-cpu.js RANKT）。
     時辰全站一律寫成現代鐘點（11 pm–1 am…），英文玩家一看就懂；鐘面上的地支是 SVG 圖案，照舊 */
  "子時":"11 pm–1 am","丑時":"1–3 am","寅時":"3–5 am","卯時":"5–7 am","辰時":"7–9 am","巳時":"9–11 am","午時":"11 am–1 pm","未時":"1–3 pm","申時":"3–5 pm","酉時":"5–7 pm","戌時":"7–9 pm","亥時":"9–11 pm",
  "小寒":"Minor Cold","大寒":"Major Cold","立春":"Start of Spring","雨水":"Rain Water","驚蟄":"Awakening of Insects","春分":"Spring Equinox","清明":"Clear and Bright","穀雨":"Grain Rain",
  "立夏":"Start of Summer","小滿":"Grain Buds","芒種":"Grain in Ear","夏至":"Summer Solstice","小暑":"Minor Heat","大暑":"Major Heat","立秋":"Start of Autumn","處暑":"End of Heat",
  "白露":"White Dew","秋分":"Autumn Equinox","寒露":"Cold Dew","霜降":"Frost's Descent","立冬":"Start of Winter","小雪":"Minor Snow","大雪":"Major Snow","冬至":"Winter Solstice",
  "還沒登船":"Not aboard","雲河無歲月":"Timeless on the Cloud River","雲河無歲月：在星槎上，時辰不走。點了看船齡":"Timeless on the Cloud River: aboard the Star Raft, the hours stand still. Tap to see the raft's age",
  "徹侯":"Marquis","關內侯":"Marquis Within the Pass","大庶長":"Grand Chief of the Multitude","左庶長":"Left Chief of the Multitude","五大夫":"Fifth Grandee","公大夫":"Ducal Grandee","大夫":"Grandee","上造":"Senior Builder","公士":"Gentleman Soldier",
  "萬石官":"10,000-bushel official","中二千石官":"Full 2,000-bushel official","二千石官":"2,000-bushel official","比二千石官":"Lesser 2,000-bushel official","千石官":"1,000-bushel official",
  "六百石官":"600-bushel official","四百石官":"400-bushel official","二百石官":"200-bushel official","百石官":"100-bushel official",
  "把黑將困住，讓它無路可走！":"Trap the black General so it has nowhere to go!","紅俥一路衝到底線，將軍！":"Run the red Chariot all the way to the back rank: check!",
  "全部下載好了":"All downloaded","常用的都下載好了；其他朝代、西市、觀星臺第一次去時才下載":"Everyday files are ready; other eras, the West Market and the Star Terrace download the first time you visit","準備好了":"Ready","下載開局要用的棋盤和棋子…":"Downloading the boards and pieces you need to start…","背景下載":"Background download","先進去逛（背景繼續下載）":"Go in now (keeps downloading)","準備好就能下棋；其他朝代、西市、觀星臺的圖第一次去時才下載，其餘之後慢慢補，進度在「設定 → 關於」。":"You can play as soon as this is ready. Other eras, the West Market and the Star Terrace download the first time you visit; the rest fills in later. Progress is under Settings → About.",
  /* 11/15 黑洞・星門圍城試玩（07bhg-gatesiege.js）：選關卡片、對局 HUD、結果視窗的固定字；帶數字的句子不翻（整句有中文就不換） */
  "星門圍城・試玩":"Gate Siege (trial)","新玩法候選・第 1、3、6 關":"New mode candidate: stages 1, 3, 6","星門圍城規則":"Star Gate Siege rules","星門預告":"Gate forecast","下一波":"Next wave","回合後":"rounds away",
  "援軍都下來了":"All reinforcements have arrived","護陣":"Guard","本輪若不處理":"If ignored this round","盾吸收":"Shield absorbs","損血":"HP lost","本輪沒有確定的扣血":"No certain damage this round",
  "可能擒子":"Possible captures","部署":"Deploy","部署後備":"Deploy a reserve","集火":"Focus Fire","士相護線":"Guard Line","緊急回復":"Emergency Heal","出戰":"Battle","回黑洞關卡":"Back to Black Hole stages",
  "再點一次同一顆招就放出":"Tap the same skill again to cast","點盤上發光的補給點":"Tap a glowing supply point","點盤上發光的目標":"Tap a glowing target","再打一次":"Play again","返回選關":"Back to stages",
  "不分勝負":"Draw","星門失守":"The gates fell","情報":"Intel","顯示中":"Showing","打哪一條線？":"Which line?","沒有可以配對的目標":"No target can be paired",
  "單線守口":"Hold one lane","拆陣破甲":"Break the guard","章末守關":"Chapter gatekeeper",
  /* 11/15 星門圍城切 3D 星盤（07bhg-gatesiege.js gsvParkBtn、gsvSetView 的提示；視角名稱沿用舊版塔防那幾條） */
  "回到平面棋盤":"Back to the flat board","🌀 3D 星盤（右上 👁 換視角）":"🌀 3D star board (tap 👁 at the top right to change the view)","純淨畫面、螢幕報讀模式用平面棋盤":"Clean view and screen-reader mode use the flat board",
  /* 11/15 車輪戰 3D（07bhw-wheel.js）：3D 開不起來的提示、進 3D 的過場副標 */
  "這台裝置沒辦法顯示 3D，先用棋盤模式":"This device cannot show 3D. Using the flat board for now.","三張星盤":"Three star boards",
  /* 11/15 星門圍城補第 2、4、5 關：主題、星樞大招、分段跳字（帶數字的不翻） */
  "分兵與回援":"Split and fall back","雙門取捨":"Two gates, one move","三段攻勢":"Three-phase assault","隔山星砲":"Over-the-Hill Star Cannon","卒將號令":"Pawn General's Command",
  "⚠ 星樞預告：隔山星砲":"⚠ Star Core warning: Over-the-Hill Star Cannon","⚠ 星樞預告：卒將號令":"⚠ Star Core warning: Pawn General's Command","隔山星砲取消":"Star Cannon cancelled","卒將號令取消":"Command cancelled",
  "✦ 星樞解鎖：隔山星砲":"✦ Star Core unlocks: Over-the-Hill Star Cannon","✦ 星樞解鎖：卒將號令":"✦ Star Core unlocks: Pawn General's Command","奪靈馬":"Spirit-Draining Horse",
  /* 11/15 星門圍城第二章「俥路調度」第 7～12 關：章名、關名、主題、星樞大招與跳字（帶數字的不翻） */
  "第一章":"Chapter 1","第二章":"Chapter 2","星門入侵":"Star Gate Invasion","俥路調度":"Chariot Lanes",
  "直路守口":"Hold the Open File","橫俥回援":"Chariot Across to the Rescue","留一道退路":"Leave a Way Back","交換要道":"Trade for the Key Lane","一俥兩用":"One Chariot, Two Jobs","守關・斷路營":"Gate Boss · Cut-Off Camp",
  "守住直路":"Guard the file","橫線調度":"Shift along the rank","深入要能回來":"Go deep, but get back","兌子的取捨":"When to trade","一步兩用":"One move, two jobs",
  "長驅直入":"Straight Down the File","斷路令":"Cut-Off Order","護陣車":"Guard Chariot",
  /* 11/15 星門圍城逐關解鎖、三星、困難版：選關的普通／困難、鎖住的原因、三星條件（帶數字的不翻） */
  "普通":"Normal","困難":"Hard","先破普通版":"Clear Normal first","入侵沒扣到血":"No HP lost to invaders","星樞大招一次都沒中":"Never hit by a Star Core ultimate","沒被奪靈":"No Spirit drained",
  "俥沒被吃":"No Chariot lost","過關時場上有俥":"A Chariot on the board at the end","部署過後備":"Deployed a reserve","截援一次":"Intercepted once","護陣全部拆掉":"All guards broken","入侵卒全部清掉":"All invaders cleared",
  "⚠ 星樞預告：長驅直入":"⚠ Star Core warning: Straight Down the File","⚠ 星樞預告：斷路令":"⚠ Star Core warning: Cut-Off Order","長驅直入取消":"Straight Down the File cancelled","斷路令取消":"Cut-Off Order cancelled",
  "重金懸賞":"Bounty","庭院小息":"Courtyard Rest","帥令安軍":"Marshal's Order","當票回春":"Pawn-Ticket Revival","九宮守心":"Palace Heart","鐵壁銅牆":"Iron Wall","仕角守門":"Advisor Gate","銅鎖止步":"Bronze Lock",
  "近侍護帥":"Bodyguard","盾陣回靈":"Shield Spirit","神行百里":"Swift Swap","勇往直前":"Forward Spirit","跑腿賺錢":"Errand Runner","步步為營":"Step by Step","揚州快步":"Yangzhou Quickstep",
  "一劍破甲":"Armor-Piercing Sword","直路衝鋒":"Straight Charge","輪牌護身":"Shield Rota","認轍尋路":"Track Reader","長街破陣":"Long Street Breaker","飛燕還巢":"Swallow Home","青玉護棚":"Jade Canopy",
  "象眼迷煙":"Elephant-Eye Smoke","渡口清茶":"Ferry Tea","雙燕斜護":"Twin Swallows","煙火震懾":"Firework Stun","隔子星花":"Screen Starburst","花火連環":"Chain Fireworks","火網標記":"Fire Net Mark",
  "煙幕護耳":"Smoke Cover","回營":"Return to Camp","紅馬跳影":"Red Horse Shadow","拐彎避風":"Turn from the Wind","驛鈴回氣":"Post Bell Breath","馬腿解圍":"Free the Horse Leg",
  /* 11/15 黑洞車輪戰・兩盤試玩（07bhw-wheel.js）：固定字；帶數字的句子不翻 */
  "車輪戰・試玩":"Simul Siege (trial)","兩盤都贏才過關":"Win both boards to clear","輪到我":"My move","星樞思考中":"Star Core thinking","等下一輪":"Next round","已結束":"Finished","未過關":"Not cleared",
  "離開":"Leave","再來一場":"Play again","看棋盤":"View board","自動跳盤：開":"Auto-switch: on","自動跳盤：關":"Auto-switch: off","走完自動跳下一盤":"Auto-switch to the next board after moving","不自動跳盤":"No auto-switch",
  "這盤這輪走過了":"Already moved here this round","這一輪已經放過一招":"Already used a skill this round","封招":"Sealed",
  "入侵預告":"Invasion warning","援軍":"Reinforcements","拆陣":"Guard broken","截援":"Intercepted","重開這一場？":"Restart this match?","試玩不給星塵、修為、定軌力":"Trial: no Stardust, XP or orbit stamina",
  "點發光的目標":"Tap a glowing target","點發光的補給點":"Tap a glowing supply point","再點一次同一招就放出":"Tap the same skill again to cast","這盤已結束":"This board is finished","各盤":"Boards",
  /* 11/15 黑洞車輪戰・三盤版（三盤拿兩勝＋危險預警）：縮圖狀態、危險提示、比數；縮圖角標的單字（危、侵、眼、門、封）跟盤上記號一樣不翻 */
  "三盤拿兩勝":"Win 2 of 3 boards","已走":"Moved","敗":"L","比數":"Score","星核危急":"Core in danger","入侵卒要扣血":"Invaders about to hit","援軍將至":"Reinforcements incoming",
  "把俥走到發亮的格子":"Move the chariot to the glowing square","用俥吃掉發亮的黑子":"Capture the glowing black piece with the chariot","走一步，讓黑將被攻擊":"Make one move that attacks the black general","黑將只能逃到綠點，一步將死它":"The general can only flee to the green dots. Mate it in one","換個擺法，一樣封住退路":"New setup: block the escape again","跟電腦各走四步":"Play four moves each against the computer","對了！":"Correct!","完成！":"Done!","這一步封住了退路":"This move blocked the escape","這樣也將死了！不過這題要練的是題目說的走法，再試一次":"That's checkmate too! But this lesson wants the move it asks for. Try again","困斃也算贏！不過這題要練的是題目說的走法，再試一次":"A stalemate wins too! But this lesson wants the move it asks for. Try again","黑方無棋可走，困斃也算贏":"Black has no legal move: stalemate wins too","不是這格，再試一次":"Not that square. Try again","不是這顆，再試一次":"Not that piece. Try again","要吃掉發亮的那顆":"Capture the glowing piece","這步沒有攻擊到黑將":"That move doesn't attack the general","將軍了，可是黑將還能逃":"Check, but the general can still escape","藍框就是答案，點點看":"The blue frames show the answer. Try it","電腦想一下…":"The computer is thinking…","過關！可以接著下完":"Passed! You can keep playing","你贏了！":"You won!","這盤輸了，再來一次":"You lost this one. Try again","先動俥":"Move the chariot first","新手練習":"Beginner practice","新手練習進度":"Beginner practice progress","我會下棋，直接開始":"I can play, start now","💡 提示":"💡 Hint","完成練習":"Finish practice","新手練習完成":"Practice complete","入門物品領好了":"Starter items received","🏅 稱號「雲河新使」":"🏅 Title: New Envoy of the Cloud River","💡 提示棋 ×5":"💡 Hint tokens ×5","🏠 家鄉棋盤":"🏠 Home board","📜 圖鑑第一頁":"📜 First codex page","選一位角色":"Choose a character","🔰 繼續新手練習":"🔰 Continue beginner practice","更多玩法":"More ways to play","對弈電腦":"Play the computer","⛵ 星槎遠征令":"⛵ Star Raft Expedition Orders","點棋子走棋・拖空白處轉看四周・右上 👁 換視角":"Tap a piece to move · drag empty space to look around · 👁 top right to switch view","距離下一級":"To next level","細則":"Details","角色狀態":"Character status","攻擊力・防禦力":"Attack · Defense","以 100 為基準，數字越大越強。":"100 is the baseline; higher is stronger.","下船後會慢慢用掉，回星槎就補回來。":"Drains slowly once ashore; refills on the Star Raft.","解殘局、過主線章節就會得到。":"Earned by solving endgames and clearing story chapters.","修為越高，攻擊力和防禦力越強（黑洞裡用）。":"Higher XP makes Attack and Defense stronger (used in the Black Hole).","體力":"Stamina","靈力":"Spirit","體力・定軌力":"Stamina · Orbit stamina","靈力・星芒":"Spirit · Starglow",
  
  "技能":"Skills","已學會":"Learned","在黑洞裡使用，學會的都會帶上場":"Used in the Black Hole; every skill you've learned comes along","‹ 回我的角色":"‹ Back to my character","靈":"spirit",
  /* 11/16 黑洞新規則（星門圍城 v2：m/07sg2-siege2.js）：對局畫面、規則、35 招、28 個專屬天賦、序章 9 關、選關與天賦頁 */
  "點棋子看攻防":"Tap a piece to see its stats","點棋子看攻防；選了己子，打得到的敵子會標出這一下扣多少":"Tap a piece to see its stats; select your piece to preview damage on enemies it can reach","攻":"ATK","防":"DEF",
  "我方":"Us","倒下":"down","星門沒有援軍了":"No more reinforcements from the gates","每顆子":"Every piece",
  "走到敵子上＝攻擊":"Moving onto an enemy = an attack","防禦力比較大":"If defense is higher","護帥":"Guard the General","怎麼贏":"How to win",
  "一回合":"One round","星門":"Star gates","招式（每位夥伴學會的都能用，一回合放一招；那位的棋子都倒了就不能放）":"Skills (every companion's learned skills are available; one skill per round; a companion whose pieces are all down can't cast)","還沒有夥伴學會招式":"No companion has learned a skill yet",
  "打倒敵方將帥（體力歸零或將死）":"Defeat the enemy general (HP to 0 or checkmate)","被吃不超過 2 顆子":"Lose no more than 2 pieces","易：對方數值 ×0.9、電腦只看 1 步":"Easy: enemy stats ×0.9, AI looks 1 move ahead","中：對方數值照關卡、電腦看 2 步":"Medium: enemy stats as listed, AI looks 2 moves ahead",
  "難：對方數值 ×1.25、電腦看 3 步，星門多一波":"Hard: enemy stats ×1.25, AI looks 3 moves ahead, one extra gate wave","黑洞改版了：現在只有星門圍城，每顆子都有自己的體力、攻防。這一盤是舊玩法，沒辦法接著下。":"The Black Hole has been redesigned: only Star Gate Siege remains, and every piece has its own HP, attack and defense. This game uses the old rules and can't be continued.","去星門圍城":"Go to Star Gate Siege","黑洞規則改版了（每顆子有自己的體力、攻防），這一盤沒辦法接著下。":"The Black Hole rules changed (every piece now has its own HP, attack and defense); this game can't be continued.",
  "還沒有夥伴加入":"No companions have joined yet","中局急襲":"Midgame raid","殘局子少：集火（幾顆一起吃得到同一顆）能一下打穿，也要防對方集火你":"Few pieces left: focus fire (several pieces that can all capture the same target) can break through in one blow; watch for the enemy doing the same to you","星樞愛架砲：小心炮後面藏著的那一擊。":"The Star Pivot loves cannon screens: beware the shot hiding behind a piece.",
  "星樞的子急著過河——先擋住河口。":"The Star Pivot's pieces rush across the river — block the crossing first.","星樞見子就吃——別把子白白送進它的射程。":"The Star Pivot captures whatever it sees — don't hand it free pieces.","星樞縮著保將——要多顆子合力才打得開。":"The Star Pivot huddles around its general — it takes several pieces together to break in.","截援！":"Gate blocked!",
  "守門：定身一回合":"Gate trap: frozen for 1 round","銅鎖：定身兩回合":"Bronze lock: frozen for 2 rounds","擊破！":"Destroyed!","擊破":"KO",
  "你的子站在門格上，那一顆就來不了（截援）。":"If your piece stands on a gate square, that reinforcement can't arrive (gate block).","一顆己子回 15 體力（可以是帥）":"Heal one of your pieces 15 HP (the general included)","帥回 8 體力；上一步被將軍就回 12":"General heals 8 HP; 12 if it was in check last move","帥兩回合內防禦力 +10":"General +10 defense for 2 rounds",
  "一顆己子回 12 體力；那顆不到一半就回 17":"Heal one of your pieces 12 HP; 17 if it is below half","帥站九宮正中心才能放：之後每回合結束帥還在正中心就回 4 體力，最多 3 次":"Only with the general on the palace center: it heals 4 HP at the end of each round, up to 3 times","一顆己子兩回合內防禦力 +10":"One of your pieces +10 defense for 2 rounds","兩回合內，己方仕斜角相鄰的空點變成守門點：敵子走進去就定身一回合":"For 2 rounds, empty points diagonal to your advisors become traps: an enemy entering is frozen for 1 round",
  "鎖住一顆敵子：它這回合如果動了（走子或攻擊），就定身兩回合":"Lock an enemy piece: if it moves or attacks this round, it is frozen for 2 rounds","帥旁邊（上下左右、斜角一格）每顆己方仕讓帥防禦力 +6（最多 +12），兩回合":"Each advisor next to the general (including diagonally) gives it +6 defense (max +12) for 2 rounds","上一回合有己子被扣體力，回 6 靈力":"If one of your pieces lost HP last round, regain 6 spirit","交換己方兩子位置（換完要合法、帥不能被一下打死）":"Swap two of your pieces (must stay legal; the general must not be killable in one blow)",
  "上一步是兵往前走，回 6 靈力":"If your last move was a soldier stepping forward, regain 6 spirit","接下來三回合，往前走的那顆兵回 4 體力，最多 3 次":"For the next 3 rounds, a soldier that steps forward heals 4 HP, up to 3 times","一顆兵兩回合內防禦力 +8":"One soldier +8 defense for 2 rounds","兩回合內，下一個其他付費招少 15 靈力（最低 10）":"For 2 rounds, your next other paid skill costs 15 less (min 10)",
  "每局一次：一顆非將敵子的防禦力降到 0":"Once per game: set one non-general enemy's defense to 0","這回合俥攻擊時，攻擊力 +「直走格數×2」（最多 +10）":"This round, the chariot's attack gets +2 per square moved in a straight line (max +10)","這顆俥兩回合內防禦力 +10":"This chariot +10 defense for 2 rounds","標出下一步打得到己方俥的敵子（情報，不占招、不扣靈）":"Mark enemies that can hit your chariot next move (info: no spirit, doesn't use your skill)",
  "俥那一線最近 3 顆非將敵子各受一次攻擊（攻擊力打五折，照攻對防；俥不移動）":"The nearest 3 non-general enemies on the chariot's line each take one attack (half attack, attack vs defense; the chariot doesn't move)","己方一顆俥、炮或傌回到底線空格（要合法）":"Send one of your chariots, cannons or horses back to an empty square on your back rank (must stay legal)","九宮裡的己子兩回合內防禦力 +8":"Your pieces inside the palace +8 defense for 2 rounds","己方半場一顆敵子兩回合內不能攻擊（還能走）":"An enemy on your side of the river can't attack for 2 rounds (it can still move)",
  "一顆己子回 10 體力":"Heal one of your pieces 10 HP","斜向相鄰的兩顆己子結對：兩回合內一顆被攻擊，另一顆替它承受一半":"Pair two diagonally adjacent pieces: for 2 rounds, when one is attacked the other takes half","一顆非將敵子這回合不能動；之後兩回合內同一顆不能再被定身":"A non-general enemy can't move this round; it can't be frozen again for the next 2 rounds","炮隔一子打得到的一顆非將敵子受一次攻擊（照攻對防，炮不移動）":"A non-general enemy your cannon can hit over a screen takes one attack (attack vs defense; the cannon doesn't move)",
  "炮打得到的最多 3 顆非將敵子防禦力各降 6":"Up to 3 non-general enemies your cannons can hit each lose 6 defense","兩回合內，炮隔兩子也能攻擊":"For 2 rounds, cannons can also attack over two screens","己方一子這回合不會被敵子攻擊":"One of your pieces can't be attacked by enemies this round","每局一次：一顆被吃掉的己子回到原位，體力一半（原位要空、要合法；不能復活帥）":"Once per game: one of your captured pieces returns to its starting point with half HP (the square must be empty; not the general)",
  "選一顆傌：日字跳得到的所有敵子（不含將帥，被蹩腿的方向打不到）各受一次攻擊，攻擊力打六折，照攻對防；傌不移動":"Pick a horse: every enemy it can reach by its knight move (not the general; blocked legs don't count) takes one attack at 60% attack, attack vs defense; the horse doesn't move","上一步走的是傌：那顆傌兩回合內防禦力 +10":"If your last move was a horse, that horse +10 defense for 2 rounds","一顆己子回 6 體力；這局下一次復活的子再回 10":"Heal one of your pieces 6 HP; the next piece you revive this game heals 10 more","己方傌被自己人蹩腿：把蹩腿的子移到己方半場最近的合法空位（只往左右或後方）":"If one of your pieces blocks your horse's leg, move it to the nearest legal empty square on your side (sideways or back only)",
  "鐵輪":"Iron Wheel","俥的攻擊力 +4":"Chariot attack +4","長驅":"Long Drive","俥直走 3 格以上去攻擊，這一下攻擊力 +6":"When the chariot moves 3+ squares straight to attack, that strike gets +6 attack",
  "輪轉不息":"Endless Wheel","俥打死敵子，齊轍再回 6 靈":"When a chariot destroys an enemy, Qi Zhe regains 6 more spirit","雙刃破甲":"Twin Blade","一劍破甲每局可以用 2 次":"Sword Breaks Armor can be used twice per game",
  "踏雪":"Snow Step","傌的體力 +6":"Horse HP +6","回馬槍":"Turnback Spear","傌攻擊沒打死時，對方防禦再降 3":"When a horse attack doesn't kill, the target loses 3 more defense",
  "草原之風":"Prairie Wind","駱躍梅每回合多回 2 靈":"Luo Yuemei regains 2 more spirit each round","雙影":"Twin Shadow","紅馬跳影攻擊力八折":"Red Horse Shadow uses 80% attack",
  "坐鎮":"Hold the Seat","帥的體力 +15":"General HP +15","定心":"Steady Heart","上一步被將軍，這一回合帥防禦 +6":"If you were checked last move, your general gets +6 defense this round",
  "典當有道":"Pawnbroker's Way","沈方庭回體力的招多回 4":"Shen Fangting's healing skills heal 4 more","九宮令":"Palace Decree","九宮裡的其他己子防禦再 +4":"Your other pieces inside the palace get +4 more defense",
  "鐵衛":"Iron Guard","仕的防禦 +5":"Advisor defense +5","以身護主":"Body Shield","仕替帥擋傷害時擋三分之二":"An advisor shielding the general takes two thirds of the damage",
  "銅鎖加固":"Reinforced Lock","銅鎖止步的定身多 1 回合":"Bronze Lock freezes for 1 more round","盾陣回靈 10":"Shield Spirit regains 10","青玉":"Green Jade",
  "相的防禦 +5":"Elephant defense +5","雙燕護線":"Twin Swallow Cover","相護到的子（士相護線）防禦再 +5":"Pieces covered by your elephants get +5 more defense","渡口茶香":"Ferry Tea Aroma",
  "渡口清茶多回 6":"Ferry Tea heals 6 more","燕歸":"Swallow's Return","飛燕還巢回到底線的子再回 8 體力":"A piece sent home by Swallow Home heals 8 HP","火藥":"Gunpowder",
  "炮的攻擊力 +4":"Cannon attack +4","花火連環降防從 6 變 9":"Fire Chain lowers defense by 9 (was 6)","連發":"Rapid Fire","隔子星花冷卻少 1 回合":"Starburst Over cooldown −1 round",
  "驚雷":"Thunderclap","炮打死敵子，雷借花再回 8 靈":"When a cannon destroys an enemy, Lei Jiehua regains 8 more spirit","快腿":"Quick Legs","兵過河的攻擊加成從 +6 變 +10":"Soldier bonus after crossing the river: +10 attack (was +6)",
  "硬骨":"Hard Bones","兵的體力 +4":"Soldier HP +4","勇往直前回 10 靈":"Forward March regains 10","星火燎原":"Prairie Fire",
  "每有一顆過河的兵，回合結束步越溪回 1 靈（最多 3）":"Each soldier across the river gives Bu Yuexi 1 spirit at round end (max 3)","攻擊不是吃子":"Attack Isn't Capture","攻擊與停原地":"Attacking and staying put","走到敵子上是攻擊：攻擊力比對方防禦高就扣血，沒打死就停在原地，打死才移進去。":"Moving onto an enemy is an attack: if your attack beats its defense it loses HP; if it doesn't die, your piece stays where it was — it only moves in on a kill.",
  "點一下自己的子，打得到的敵子上會標出這一下扣多少、會不會擊破":"Tap your piece: enemies it can reach show how much damage the hit would do and whether it would destroy them","打不動就降防":"Wear Down Defense","防比攻高":"Defense higher than attack","防禦比攻擊力高就打不動：對方的防禦會降你攻擊力的一半，下一下就打得穿。":"If the defense is higher than your attack, you can't hurt it: its defense drops by half your attack, so the next hit gets through.",
  "兵先去磨九宮裡那顆象的防禦，俥再一下打穿":"Let the soldier wear down the elephant's defense in the palace, then the chariot breaks through","將軍一定要應":"Answer the Check","應將與照面":"Answering checks; facing generals","被將軍一定要應；將帥不能在同一條直線上照面。":"A check must always be answered; the two generals may never face each other on an open file.",
  "先把帥移開或擋住，再讓俥和傌反將":"Move or shield your general first, then counter-check with chariot and horse","合力一擊":"A combined blow","兩三顆子都吃得到同一顆時，攻擊力自動加起來、打一次（集火）；打死了是你走的那顆移進去。":"When two or three of your pieces can all capture the same target, their attacks add up into one blow (focus fire); on a kill, the piece you moved steps in.","讓俥和傌同時盯住那顆車，再出手":"Get the chariot and the horse both aiming at that chariot, then strike",
  "一步一招":"One Step, One Skill","放招與靈力":"Skills and spirit","一回合走一步，還可以再放一招，先後自選。靈力每位夥伴各自一份，放招扣的是放招那位的。":"Each round you make one move and may also cast one skill, in either order. Every companion has their own spirit; a skill spends the caster's.","一劍破甲把擋路的子防禦打到 0，再一下打穿":"Use Sword Breaks Armor to drop a blocker's defense to 0, then break through in one hit",
  "星門援軍":"Gate Reinforcements","星門倒數到 0 就落下援軍；你的子站在門格上，那一顆就來不了（截援，站門那位 +6 靈）。":"When a gate's countdown hits 0, reinforcements drop in; if your piece stands on the gate square, that one can't arrive (gate block, +6 spirit to whoever stands there).","趁援軍還沒來齊，先把將逼死":"Corner the general before all the reinforcements arrive","九宮與士相護線":"Palace and cover",
  "九宮裡、帥旁邊的己子防禦 ×1.2；帥被打時旁邊防禦最高的子替它擋一半；站在自己仕、相走得到的格子上防禦 +10。":"Your pieces in the palace or next to the general get ×1.2 defense; when the general is hit, the toughest neighbor takes half; standing where your advisor or elephant can move gives +10 defense.","先讓仕守住九宮，俥再繞出去反擊":"Let the advisors hold the palace first, then swing the chariot around to counterattack","補給點":"Supply points","花那顆後備子所屬夥伴的 20 靈，把後備放到補給點；這一步就用掉了。":"Spend 20 of the matching companion's spirit to place a reserve piece on a supply point; that uses up your move.",
  "先部署傌，俥傌一起逼將":"Deploy the horse first, then hunt the general with chariot and horse","結業：小星門圍城":"Graduation: Mini Siege","接上第一章":"Bridge to chapter 1","這是第一章之前的最後一關：攻對防、降防、集火、放招、截援、護帥，全部一起用。":"This is the last stage before chapter 1: attack vs defense, wearing down, focus fire, skills, gate blocks, guarding — use them all.",
  "先擋住第一波援軍，再集火打開九宮":"Hold off the first wave, then focus fire to open up the palace",
  "回氣":"Recover","星落":"Starfall","星樞護盾":"Pivot Shield","星樞的招":"The Star Pivot's skills","中、難的星樞也會放招——回氣（回 15 體力）、星落（打你一顆子）、星樞護盾（防禦 +10）；易不放。":"On Medium and Hard the Star Pivot casts skills too — Recover (heal 15 HP), Starfall (hits one of your pieces), Pivot Shield (+10 defense); on Easy it doesn't.",
  /* 12/11 星門圍城第 1～12 關開局吐司（say）、輸了的提示（tip）照 v2 規則改寫（07bhg-gatesiege.js LV）：新句子的英文；舊句子的英文在外掛字典，對不到了 */
  "一顆卒已經走到河邊——趁它過河前先吃掉，還是先把陣形排好？":"A pawn has reached the riverbank. Take it before it crosses, or set up your formation first?",
  "卒過了河攻擊力 +6：趁它還沒過河就吃掉或擋住；第 2 回合結束，左右星門會落下卒和車":"A pawn that crosses the river gains +6 attack: capture or block it before it crosses; at the end of round 2, the left and right star gates drop pawns and a chariot",
  "左翼第 2 回合、右翼第 4 回合來援軍；可以花 20 靈把後備子部署到另一邊的補給點回援（每局最多 2 次）":"Reinforcements reach the left wing in round 2 and the right wing in round 4; spend 20 spirit to deploy a reserve piece to the supply point on the other side (up to 2 times per game)",
  "兩顆卒擋在前排，車馬還會分波趕來——先清前排，還是直取敵將？":"Two pawns hold the front line, and chariots and horses will arrive in waves. Clear the front first, or go straight for the general?",
  "攻擊力比對方防禦低就打不穿，但會把它的防禦降掉你攻擊力的一半：先用兵或炮磨防，再讓俥一下打穿":"If your attack is lower than the target's defense you can't break through, but you lower its defense by half your attack: wear it down with a soldier or cannon first, then let the chariot break through in one hit",
  "兩扇星門同時開兵——先封哪一門？":"Troops pour through two star gates at once. Which gate do you seal first?",
  "子站在星門的落點上，那一顆援軍就下不來（截援，站門那位夥伴 +6 靈）：封住一門，另一邊用俥回援":"A piece standing on a gate's landing square keeps that reinforcement from coming down (intercept, and that companion gains 6 spirit): seal one gate and cover the other side with your chariot",
  "星樞列陣：先來卒、再來馬、最後雙車——援軍一波比一波重。":"Star Pivot in formation: pawns first, then horses, then two chariots. Each wave hits harder than the last.",
  "雙車第 6 回合才從敵方底線兩角落下：趁之前用集火（兩三顆子打得到同一顆，攻擊力自動相加）先吃掉炮和卒":"The two chariots don't drop into the back corners until round 6: before then, use focus fire (when two or three of your pieces can hit the same target, their attack adds up) to take out the cannons and pawns",
  "星樞卒將坐鎮：四顆卒排成一排，後面還有馬、車分波補上。":"The Star Pivot Pawn General takes command: four pawns stand in a row, with horses and chariots coming in waves behind them.",
  "卒過了河攻擊力 +6，幾顆一起過來很痛：趁還沒過河用集火一顆一顆吃掉；中、難的星樞還會放回氣、星落、星樞護盾":"A pawn that crosses the river gains +6 attack, and several at once hurt: use focus fire to pick them off one by one before they cross; on Medium and Hard the Star Pivot also casts Recover, Starfall and Pivot Shield",
  "星樞的車第 3 回合會落在右邊角上，那條直路一路空到你的底線——守住那條路的口。":"At round 3 the Star Pivot's chariot drops into the right corner, on a file that runs open all the way to your back rank. Guard the mouth of that file.",
  "車順著空的直路衝到你的底線，就可能橫著將軍：在那條路上擋一子（右邊補給點就在路上），或集火把車吃掉":"If the chariot runs down the open file to your back rank, it may check along the rank: put a piece on that file (the right supply point is on it), or focus fire to take the chariot",
  "右邊的車和左邊的卒同一回合到——俥只有一隻，走橫線回援。":"The chariot on the right and the pawn on the left arrive the same round. You have one chariot: move it along the rank to cover.",
  "河邊的卒在等你的俥深入——進去之前先留一道退路。":"The pawns by the river are waiting for your chariot to dive in. Leave yourself a way back before you go in.",
  "俥沒打死對方就會停在原地，深入後容易被集火圍住：留一步能退回自己半場的路；中、難的星樞還會用星落打你的子":"If your chariot doesn't finish off its target it stays where it is, and deep in enemy ground it can be caught by focus fire: keep a one-move path back to your half; on Medium and Hard the Star Pivot can also hit your pieces with Starfall",
  "星樞的車佔著要道、正捉著你的俥——兌掉它，還是留著俥另找子守口？":"The Star Pivot's chariot holds the key file and is attacking your chariot. Trade it off, or keep your chariot and find another piece to guard the gap?",
  "那顆車有象護著（士相護線，防禦 +10），你的俥一下未必打得死、打不死還會被反打：先集火或降它的防再動手；兌完可以花 20 靈把後備俥部署回來":"That chariot is covered by an elephant (advisor-elephant line, defense +10), so your chariot may not finish it in one hit and can be struck back: use focus fire or lower its defense first; after the trade, spend 20 spirit to deploy your reserve chariot back",
  "兩顆車分兩波從敵方底線兩角落下——俥只有一隻，一步要兩用。":"Two chariots drop into the back corners in two waves. You have one chariot, so make each move do two jobs.",
  "俥沿著自己要守的那條直路進退：進去吃子、退回來時順手擋住車的直路，一步做兩件事":"Move your chariot up and down the file you need to guard: go in to capture, and block the enemy chariot's file on the way back, two jobs in one move",
  "星樞的車躲在邊路的卒後面，吃掉那顆卒就等於打開一條直路。":"The Star Pivot's chariot hides behind the edge pawn, so capturing that pawn opens a straight file.",
  "吃掉邊路的卒之後那條直路就空了，車可以一路衝下來：先安排好誰擋那條路、俥怎麼退，再動手":"Once the edge pawn is gone, that file is open and the chariot can charge straight down: decide who blocks the file and how your chariot retreats before you strike",
  /* 12/11 文字盤查 C-2：星門圍城急襲關第 13～24 關開局吐司（say）拿掉「星樞性格」說法（v2 選步不看性格），改寫成照擺法、星門波次的局面提示（07bhg-gatesiege.js LV）：新句子的英文；舊四句的英文留在上面，對不到了 */
  "雙炮在手：星樞左邊有一顆炮，第 6 回合右邊星門再落一顆——炮隔一顆子就打得到，別替它墊炮架。":"Twin cannons in hand: the Star Pivot has a cannon on the left, and another drops through the right gate in round 6. A cannon hits over one piece, so don't give it a screen.",
  "你只有一隻俥：星樞雙馬、中炮守著河口，第 4 回合右邊星門再落一顆卒——俥要找準破口。":"You have only one chariot: the Star Pivot's two horses and central cannon guard the river, and a pawn drops through the right gate in round 4. Pick your breach carefully.",
  "雙方馬炮都出動了：星樞雙馬守兩翼、車還在右邊底角，第 3 回合左邊星門再落一顆卒——先把馬炮站到好位置。":"Horses and cannons are out on both sides: the Star Pivot's two horses guard the wings, its chariot still sits in the right corner, and a pawn drops through the left gate in round 3. Get your horses and cannons to good squares first.",
  "雙方的車都在兩條邊路上，中間隔著兵卒；星門第 3、第 6 回合各落一顆卒——誰先打開邊路，誰的車就先衝進去。":"Both sides' chariots sit on the two edge files with soldiers and pawns between them, and the gates drop a pawn in rounds 3 and 6. Whoever opens an edge file first gets their chariot in first.",
  "你的兩顆兵已經過河（攻擊力 +6），星樞雙馬守在九宮前，第 4 回合中路還會落一顆卒。":"Two of your soldiers have already crossed the river (+6 attack). The Star Pivot's two horses guard the palace, and a pawn drops on the center file in round 4.",
  "兩顆過了河的卒（攻擊力 +6）已經逼到你的九宮前，第 4 回合中路還會再落一顆——先清掉眼前的卒。":"Two pawns that crossed the river (+6 attack) are already at your palace, and another drops on the center file in round 4. Clear the pawns in front of you first.",
  "你的帥離了中路，只有一匹傌站在河口；星樞第 3 回合右邊落卒、第 6 回合左邊再落一匹馬——先把帥身邊顧穩。":"Your general has left the center file and only one horse stands at the river. The Star Pivot drops a pawn on the right in round 3 and a horse on the left in round 6. Secure your general first.",
  "你的炮鎮在中路，星樞將前的直路空著；炮要隔一顆子才打得到——架好炮架就能將軍。第 3 回合右邊還會落一顆卒。":"Your cannon holds the center file, and the file in front of the Star Pivot's general is empty. A cannon needs one piece to jump over, so set up a screen and you can give check. A pawn also drops on the right in round 3.",
  "雙方雙馬都盤在河口，星門第 3 回合左邊、第 5 回合右邊各落一顆卒——馬腳被塞住就跳不動，先看清楚蹩腳的位置。":"Both sides' horses circle at the river, and the gates drop a pawn on the left in round 3 and on the right in round 5. A horse with a blocked leg can't jump, so check where the legs are blocked first.",
  "雙方子都不多、將帥都離開了中路，星門還會分三波補卒和馬——搶先手對攻，也別讓自己的帥空著。":"Neither side has many pieces and both generals have left the center file, and the gates send pawns and a horse in three waves. Seize the initiative, but don't leave your own general exposed.",
  "星樞左邊兩路只有一顆炮看著，第 4 回合左邊星門才會落卒補上——俥、傌、邊兵趁空從左翼打進去。":"Only one cannon watches the Star Pivot's two left files, and the left gate won't drop a pawn to fill in until round 4. Use the gap to break in on the left with your chariot, horse and edge soldier.",
  "第 2 回合左右兩邊星門同時落卒、第 5 回合右邊再落一匹馬——兩翼夾擊，先封哪一邊？":"In round 2 both the left and right gates drop a pawn, and a horse drops on the right in round 5. Pincered from both wings: which side do you seal first?",
  "打贏一次黑洞後開放":"Opens after you win once in the Black Hole","領過七星授印禮後開放":"Opens after you receive the Seven Stars seal gift",
  "搭星槎起航會偏航進黑洞，打贏一盤就開放":"Sail the Star Raft and you'll drift into the Black Hole — win one game there to open it",
  "新地點開放":"New place unlocked","點一下繼續":"Tap to continue","雲河的盡頭，星斗垂得最低。青銅渾儀還在轉，天頂的黑洞在等你。":"At the end of the Cloud River the stars hang lowest. The bronze armillary still turns, and the black hole at the zenith is waiting for you.","西市開市了。胡商與棋客擠在同一條街上，聽雨茶坊的簾子後頭，有人在擺暗棋。":"The West Market is open. Foreign merchants and chess players crowd the same street, and behind the curtain of the Rain-Listening Teahouse someone is setting up a game of dark chess.",
  "星門圍城":"Star Gate Siege",
  "下船":"Disembark","上星槎":"Board the Star Raft","上星槎（船頭）":"Board the Star Raft (bow)",   /* W261（12/04）帳號登入（07m6-acct.js） */
  "保存你的進度":"Save your progress","登入後進度存在雲端，換手機也接得上；訪客的進度只在這支手機。":"Sign in to keep your progress in the cloud and pick it up on a new phone; as a guest, progress stays on this phone only.","以 Apple 登入":"Sign in with Apple","以 Google 登入":"Sign in with Google","訪客遊玩":"Play as guest","帳號":"Account","訪客（進度只在這支手機）":"Guest (progress only on this phone)","立即同步":"Sync now","還原上一份":"Restore previous copy","登出":"Sign out","刪除帳號":"Delete account","雲端和這支手機的進度不一樣":"The cloud and this phone have different progress","這支手機":"This phone","雲端":"Cloud","被取代的那一份會先在這支手機備份 7 天，可以從「設定 → 帳號 → 還原上一份」救回。":"The copy being replaced is backed up on this phone for 7 days; restore it from Settings → Account → Restore previous copy.","用雲端的（這支手機的進度會被取代）":"Use the cloud copy (replaces this phone's progress)","用這支手機的（雲端會被取代）":"Use this phone's copy (replaces the cloud copy)","這裡還不能登入":"Sign-in isn't available here yet","登入取消了":"Sign-in canceled","登入中…":"Signing in…","現在沒有網路，連上網路再登入":"No connection right now; sign in once you're back online","這個網址不能登入，請到正式網站":"Sign-in isn't available at this address; use the official site","這個瀏覽器不能登入":"This browser can't sign in","請用 Safari 或 Chrome 打開象棋千秋的網頁，或在《象棋千秋》App 裡登入。":"Open the Xiangqi Qianqiu site in Safari or Chrome, or sign in from the Xiangqi Qianqiu app.","改在這一頁登入":"Sign in on this page","登入視窗被瀏覽器擋住了":"Sign-in window was blocked","可以改在這一頁登入。想用視窗的話，到瀏覽器的設定關掉「封鎖彈出式視窗」，再按一次登入。":"You can sign in on this page instead. To use the window, turn off \"Block Pop-ups\" in your browser settings, then tap sign in again.","登入視窗關掉了":"Sign-in window closed","還沒有登入。如果不是你關的，可以改在這一頁登入。":"You're not signed in yet. If you didn't close it yourself, you can sign in on this page instead.","連不上 Apple 的登入服務":"Can't reach Apple sign-in","可能是網路不穩，或瀏覽器擋住了登入元件。等一下再試，或改在這一頁登入。":"Your connection may be unstable, or your browser blocked the sign-in component. Try again later, or sign in on this page instead.","連不上帳號伺服器，等一下再試":"Can't reach the account server; try again later","登入太頻繁，等一下再試":"Too many sign-in attempts; try again later","登入沒有成功，請再試一次":"Sign-in didn't work; please try again","已登出：這支手機的進度還在，現在是訪客":"Signed out: progress on this phone is kept, you're now a guest","刪除帳號？":"Delete account?","🗑 刪除帳號":"🗑 Delete account","訪客沒有雲端帳號。之前登入過的話，先登入同一個帳號，再刪除。":"Guests have no cloud account. If you signed in before, sign in to that account first, then delete it.","先登入，再刪除帳號":"Sign in to delete your account","你現在是訪客。請用之前的帳號登入，登入後在同一個地方按「刪除帳號」。":"You are a guest right now. Sign in with the account you used before, then tap Delete account in the same place.","刪除雲端的帳號和存檔，無法復原。這支手機的進度會保留，之後變回訪客。":"Deletes your account and cloud save. This can't be undone. Progress on this device stays, and you become a guest.","☁ 帳號":"☁ Account","上次同步：還沒同步":"Last sync: not yet","☁ 帳號・刪除帳號":"☁ Account · Delete account","帳號・刪除帳號":"Account · Delete account","☁ 登入":"☁ Sign in","帳號：同步、登出、刪除帳號":"Account: sync, sign out, delete account","登入：保存進度到雲端":"Sign in: save progress to the cloud","雲端的帳號和存檔會刪掉，無法復原。這支手機的進度會保留，之後變回訪客。":"Your cloud account and save will be deleted and can't be recovered. Progress on this phone is kept and you become a guest.","再確認一次":"Confirm again","真的要刪除雲端的帳號和存檔嗎？":"Really delete your cloud account and save?","帳號已刪除":"Account deleted","雲端的帳號和存檔已經刪掉。這支手機的進度還在，現在是訪客。":"Your cloud account and save have been deleted. Progress on this device is kept, and you are now a guest.","登入已過期，請重新登入後再刪除":"Your sign-in expired; sign in again before deleting","沒有刪除成功，等一下再試":"Deletion didn't go through; try again later","沒有可以還原的備份（只保留 7 天）":"No backup to restore (kept for 7 days only)","還原上一份？":"Restore the previous copy?","還原":"Restore","同步好了":"Synced","現在沒有網路，等一下再試":"No connection right now; try again later","存檔太大（超過 2 MB），沒辦法上傳":"Save is too large (over 2 MB) to upload","雲端比較新，請選要用哪一份":"The cloud copy is newer; choose which one to keep","沒有同步成功，等一下再試":"Sync didn't work; try again later","登入已過期，請重新登入":"Your sign-in expired; please sign in again","正在同步，等一下再看":"Already syncing; check again in a moment","已經用這支手機的進度蓋過雲端":"Replaced the cloud copy with this phone's progress","沒有上傳成功，等一下會再試":"Upload didn't work; will retry later","兒童模式開著：帳號同步暫停。要登入、同步或刪除帳號，請家長先關掉兒童模式。":"Kids mode is on: account sync is paused. To sign in, sync or delete your account, a parent needs to turn off Kids mode first.","只是這一盤不算進「我的棋力」的分數（五邊形、成長曲線、準確度）——有幾步不是自己想出來的，算進去就不準了。還是算一次練習量。":"It just doesn't count toward your \"My strength\" scores (pentagon, growth curve, accuracy), because some moves weren't your own. It still counts as practice.","雲河棋路的關卡用了提示棋，最多收到「馬」。想量真正的棋力，試試不用提示、不悔棋下完一盤。":"In Cloud River stages, using a hint token limits you to the Horse at most. To measure your true strength, finish a game without hints or undo.","藍框這顆子就是關鍵（這關最多收到馬）":"The piece in the blue frame is the key (this stage now gives the Horse at most)","藍框這顆子就是關鍵（這盤不算進我的棋力）":"The piece in the blue frame is the key (this game won't count toward My strength)","黃圈這顆子就是關鍵（這關最多收到馬）":"The piece in the yellow ring is the key (this stage now gives the Horse at most)","黃圈這顆子就是關鍵（這盤不算進我的棋力）":"The piece in the yellow ring is the key (this game won't count toward My strength)","使用":"Use","用過提示棋或悔棋的那盤不算進我的棋力（輸贏照常算）。線上對戰、挑戰電腦（晉級賽、練功房）不能用寶物。":"A game where you use a hint token or undo doesn't count toward \"My strength\" (the result still counts). Items can't be used in online games or when playing the computer (Ranked, Practice room).","到了以後只能看週報和設定，不能開新局；明天自動重新算。":"After that, only the weekly report and settings are available and no new game can start; it resets tomorrow.","想跟家人朋友下棋，可以用同桌對弈（同一支手機兩個人輪流下）；挑戰電腦、石桌往事、殘局、棋譜都照常可以玩。":"To play with family and friends, use Pass and play (two players take turns on one phone); playing the computer, Stone Table Tales, endgames and the game library all still work.","讀不到雲端存檔，等一下再試":"Can't read the cloud save; try again later","雲端存檔的格式看不懂":"Unrecognized cloud save format","雲端存檔的內容不完整":"The cloud save is incomplete","登入元件載入失敗":"Couldn't load the sign-in component","沒有拿到登入結果":"No sign-in result received","登入視窗沒有打開":"The sign-in window didn't open","🗑 刪除伺服器上的資料":"🗑 Delete my server data","🗑 刪除這支手機的資料":"🗑 Delete data on this device","資料刪除與聯絡":"Delete data and contact","📮 聯絡與支援":"📮 Contact and support","📜 開源授權":"📜 Open source",
  /* 12/07 英文漏翻盤查（開發者「有些還沒翻成英文，請盤查」；iMac Claude 1 在模擬器切英文走 72 個畫面，報告 output/en-audit/英文漏翻盤查_20261207.md） */
  "陶爐":"Clay Stove","白梅和山石":"White Plum and Rocks",
  "元末烽火裡，一張石桌、一盤沒下完的棋":"Late Yuan wartime: a stone table and an unfinished game",
  "每回最多收三顆子：兵＝過關、馬＝失誤少、車＝幾乎沒失誤":"Up to three pieces per chapter: Pawn = cleared, Horse = few mistakes, Chariot = almost none",
  "一張石桌，一盤下到第四十二步就停住的棋。元末烽火裡，兩個少年各奔天涯；六十年後，園子裡撐斷傘的老人和永遠擺兩個茶杯的棋仙，等的是同一個人——那面鑼，到底是誰敲的？":"A stone table, and a game that stopped at move 42. In the fires of the late Yuan, two boys went their separate ways. Sixty years later, an old man with a broken umbrella and a chess immortal who always sets out two teacups are waiting for the same person. Who struck that gong?",
  "每一回後面都有一盤棋。讀完一回、過了那一盤，就能讀下一回。收到的子放進棋罐，可以換提示棋、悔棋符、稱號。車＝失誤不超過 1 次、又沒用提示棋。後面幾卷有等級門檻，等級不夠就下船到驛站找人下棋，或回前面的回多收幾顆子。":"Every chapter ends with a game. Read a chapter and win its game to unlock the next. Pieces you earn go into your jar and can be traded for hint tokens, undo charms and titles. Chariot = at most 1 mistake and no hint tokens. Later scrolls have level requirements; if your level is too low, go ashore and play at the inn, or replay earlier chapters to earn more pieces.",
  "出成題目":"Make it a puzzle","你執贏的那一方":"you play the winning side","有記日期":"have a date",
  "星槎上的長篇故事：齊轍落進雲河，搭著星槎一站一站往前；六顆星散落在各個朝代，他每到一站幫人解開難處，同伴才一個一個上船，七人一起把石桌上的千秋殘局補齊。全書十四章，每章裡有一局棋，可以先解、也可以先往下讀。":"A long story aboard the Star Raft: Qi Zhe falls into the Cloud River and travels stop by stop on the Star Raft. Six stars are scattered across the dynasties; at each stop he helps someone through a hard time, companions join him one by one, and the seven of them complete the Qianqiu endgame on the stone table. Fourteen chapters, each with a game you can solve first or read past.",
  "每件珍品藏一局殘局，點開按「現在解」。":"Each treasure hides an endgame: open it and tap \"Solve now\".","外框顏色＝稀有度：":"Frame color = rarity:",   /* 12/21 文字盤查第二批：珍品冊頂部 91→約 30 字 */
  "稀":"Rare","傳":"Legend",
  "石桌在星槎的青石園裡。先到航線上點「船艙」那一站，再過來。":"The stone table is in the Bluestone Garden aboard the Star Raft. Tap the Cabin stop on the route first, then come back.",
  /* 12/07 英文漏翻盤查第二輪（彈窗、選單、對局中；iOS 模擬器在測試房逐頁點按鈕收字） */
  "請電腦檢查這個局面":"Ask the computer to check this position","紅先幾步殺？":"Red to move: mate in how many?","古戰場殘局用本命子絕殺，解開歷史彩蛋卡":"Deliver mate with your signature piece in an Ancient battlefield endgame to unlock a history bonus card","先架中炮，前六步把俥開出來（直車、橫車都算）":"Set up a central cannon and bring a chariot out within your first six moves (vertical or horizontal both count)","對弈茶樓：真人、電腦、擂台":"Battle Teahouse: people, computer, arena","雲河渡口：星槎、故事、朝代":"Cloud River Ferry: Star Raft, stories, dynasties","雲河鎮石桌殘局拓本":"Cloud River Town stone-table endgame rubbing","1 顆 💡 提示棋":"1 💡 hint piece","1 張 ↶ 悔棋符":"1 ↶ undo token",
  /* 12/08 W360 長篇英文（開發者 12/07 選單「我翻成英文，分批開 PR」）：場景物件說明、珍品說明、稱號說明、爛柯山故事與出處；第二輪盤查還翻不出的長句。照原文白話翻，不加史實 */
  "晉朝有個砍柴的人叫王質，走進石室山，看見幾個孩子一邊下棋、一邊唱歌，就站在旁邊看。孩子給他一顆像棗核的東西，含在嘴裡就不覺得餓。":"In the Jin dynasty, a woodcutter named Wang Zhi went into Shishi Mountain and saw a few children playing a board game and singing, so he stood nearby to watch. The children gave him something like a jujube pit; with it in his mouth, he never felt hungry.",
  "過了一會兒，孩子說：「你怎麼還不走？」王質起身一看，斧頭的木柄（古時候叫「柯」）已經爛光了。回到村裡，認識的人一個都不在了——人間早就過了好多好多年。":"After a while, a child said, \"Why haven't you left yet?\" Wang Zhi got up and saw that the wooden handle of his ax (called a \"ke\" in ancient times) had rotted away completely. When he got back to his village, everyone he knew was gone. Many, many years had passed in the world of men.",
  "後來大家把那座山叫「爛柯山」（在今天的浙江衢州），「爛柯」也成了「下棋下到忘了時間」的代稱。":"Later, people called that mountain \"Lanke Mountain,\" the Mountain of the Rotted Ax Handle (in today's Quzhou, Zhejiang), and \"lanke\" became a byword for \"playing a board game until you lose track of time.\"",
  "在星槎上沒有時間，這顆棋子懸在這裡，誰也不知道多久了。":"There is no time on the Star Raft. This piece has hung here for who knows how long.",
  "出處：舊題南朝梁任昉《述異記》卷上（這本書的作者有爭議，清代《四庫全書總目》認為是後人借任昉的名字寫的）。更早的東晉虞喜《志林》也記了王質看兩個童子下棋，原書已經失傳，靠後人轉引。北魏酈道元《水經注・漸江水》引《東陽記》也有這個故事，不過那裡的童子是「彈琴而歌」，不是下棋。古書只寫「棋」，那時候的棋跟今天的象棋還不一樣；船上這顆是素面的棋子，沒有刻字。":"Source: Records of Strange Things (Shuyi Ji), first fascicle, traditionally attributed to Ren Fang of the Liang dynasty of the Southern Dynasties (its authorship is disputed; the Qing-dynasty Annotated Catalog of the Complete Library of the Four Treasuries holds that someone later wrote it under Ren Fang's name). The earlier Zhilin by Yu Xi of the Eastern Jin also records Wang Zhi watching two boys play a board game; that book is lost and survives only in later quotations. Li Daoyuan's Commentary on the Water Classic (Northern Wei), in the Jian River chapter, quotes the Dongyang Records with the same story, but there the boys are \"playing the qin and singing,\" not playing a board game. The old texts only say \"qi\" (board game), and the games of that time were different from today's xiangqi; the piece on this boat is plain, with no character carved on it.",
  "石桌上方懸著一顆沒刻字的紅棋子。在星槎上沒有時間，這顆棋子懸在這裡，誰也不知道多久了。":"An uncarved red game piece hangs above the stone table. There is no time on the Star Raft. This piece has hung here for who knows how long.",
  "船頭高高的木桿上，掛著一盞點亮的紅紙燈籠，在夜裡照路。整張圖幾乎都是黑白水墨，只有燈籠、棋子的紅和天上的金色星點有顏色。":"A lit red paper lantern hangs from a tall wooden pole at the bow, lighting the way at night. The whole picture is almost entirely black-and-white ink wash; only the lantern, the red of the game piece, and the golden stars in the sky have color.",
  "中間這根高高的是桅杆。船帆收起來，捲在兩根橫木上，用繩子綁好。":"This tall pole in the middle is the mast. The sail is furled, rolled up on two crossbeams and tied down with rope.",
  "這是星槎的船艙，有木牆、木門和圓柱。艙頂剖開了一半，所以看得到裡面的石桌棋盤、書架、書桌和行囊。":"This is the Star Raft's cabin, with wooden walls, a wooden door, and round pillars. Half of the cabin roof is cut away, so you can see the stone-table game board, bookshelf, desk, and travel bags inside.",
  "書架下面這個鼓鼓的布包袱打了一個結，是旅人的行李。":"This bulging cloth bundle under the bookshelf, tied in a knot, is a traveler's luggage.",
  "岸邊這幾根圓頭短樁叫繫纜樁，一條纜繩從船邊拉過來綁在樁上。":"These short, round-topped posts on the shore are mooring posts. A mooring line runs from the side of the boat and is tied to a post.",
  "渡口的石階一級一級往上，接到一條卵石小路。石砌的渡口、石階和繫纜樁，是傳統渡口常見的樣子。":"The ferry landing's stone steps climb up one by one to a pebble path. A stone-built landing, stone steps, and mooring posts are the typical look of a traditional ferry landing.",
  "橋下兩岸種著垂柳。古人常在水邊、渡口送別，柳樹是送別詩裡最常見的樹。比秦朝還早的《詩經》裡，就有「昔我往矣，楊柳依依」：我離開的時候，楊柳輕輕地搖擺。秦朝還沒有象棋，鎮上的人說，送行的人常在柳樹下陪朋友玩一局六博。":"Weeping willows grow on both banks under the bridge. In ancient times, people often said goodbye by the water or at a ferry landing, and the willow is the most common tree in farewell poems. The Book of Songs, even older than the Qin, already has the line \"Xi wo wang yi, yang liu yi yi\": when I left long ago, the willows swayed gently. The Qin had no xiangqi yet; the townsfolk say people seeing friends off often played a game of liubo with them under the willows.",
  "這是一座青石砌的單孔拱橋，橋洞是半圓形，橋上立著一根根石柱和石欄板。橋中央的廣場是你出發的地方，就像站在棋盤正中間的河界上。秦朝人玩六博，還沒有象棋；這種石拱橋，秦朝也還找不到實物。鎮上的人說，這座橋是星槎借來的，好讓兩岸的人過河下棋。":"This is a single-arch bridge of bluestone with a semicircular opening, lined with stone posts and stone railing panels. The plaza in the middle of the bridge is where you set out, like standing on the river in the middle of a xiangqi board. People in the Qin played liubo; there was no xiangqi yet, and no stone arch bridge like this has been found from the Qin either. The townsfolk say the Star Raft borrowed this bridge so people on both banks could cross the river to play.",
  "石桌旁的三個凳子長得像小鼓，叫鼓形石凳。左邊那個上面放著一個褐色木蓋的小圓盒，看起來是棋盒：棋子從盒子裡拿出來，擺到石桌的棋盤上。秦朝還沒有象棋。鎮上的人說，那時候盒子裡裝的是六博的棋子和竹箸。":"The three stools by the stone table are shaped like little drums and are called drum stools. On the left one sits a small round box with a brown wooden lid. It looks like a piece box: pieces are taken out of it and set up on the board on the stone table. The Qin had no xiangqi yet. The townsfolk say that back then the box held liubo pieces and bamboo throwing sticks.",
  "右上角這株老松，棋鎮的人叫它「千秋松」。星槎停過的每一朝，它都站在書院那一岸的同一個位置：朝代換了、房子換了、河上的船也換了，只有它從來沒有搬過家。秦朝的時候，它還是一棵年輕的松樹，剛長到屋簷那麼高；樹下的人玩的是六博，還沒有象棋。《論語》說：「歲寒，然後知松柏之後彫也。」天冷了，才知道松柏是最後凋謝的。":"The people of Chess Town call this old pine in the upper right the \"Qianqiu Pine.\" In every dynasty where the Star Raft has docked, it has stood in the same spot on the academy's bank: dynasties changed, houses changed, the boats on the river changed, and only it never moved. In the Qin it was still a young pine, just as tall as the eaves; the people under it played liubo, not xiangqi. The Analects says: \"Only when the year turns cold do we see that the pine and cypress are the last to wither.\"",
  "畫面最上方這一片遠山，用淡淡的石青、石綠一層層暈開，山腳藏在雲霧裡。秦朝還沒有象棋。更早的《楚辭》裡就出現過「象棋」兩個字，不過指的是象牙做的博棋，是玩六博用的。":"The distant mountains along the very top are washed in layer upon layer of pale azurite blue and malachite green, their feet hidden in clouds and mist. The Qin had no xiangqi yet. The even older Songs of Chu already uses the word \"xiangqi,\" but there it meant ivory game pieces used for playing liubo.",
  "橋下這條河，棋鎮的人叫它「楚河」：左岸像棋盤上的黑方，右岸像紅方，石橋就架在兩邊交會的地方。秦朝還沒有象棋，人們玩的是六博。鎮上的人說，那時候這條河還沒有名字，只是安安靜靜地流過棋鎮。":"The people of Chess Town call the river under the bridge the \"Chu River\": the left bank is like Black's side of the board and the right bank like Red's, and the stone bridge spans the place where they meet. The Qin had no xiangqi yet; people played liubo. The townsfolk say the river had no name back then and simply flowed quietly through Chess Town.",
  "遇到問題或想要新功能，都可以寫在這裡，開發者會看到。":"Found a problem or want a new feature? Write it here, and the developer will see it.",
  "夜裡窗戶關上了，窗紙透著淡淡的月光。窗下這張三面有圍子的矮床，現在大家叫它「羅漢床」；床上的小矮桌叫炕桌，棋盤就擺在上面，旁邊的燈檠照亮了它。":"It's night and the windows are closed, with faint moonlight glowing through the paper panes. The low bed under the window, with rails on three sides, is now called a \"luohan bed.\" The small low table on it is a kang table; the game board sits on it, lit by the lamp stand beside it.",
  "床前這張長方形的矮凳叫「腳踏」。這裡早先畫的是矮桌加地毯，很像現代的客廳，後來改成把棋盤移到床上的炕桌、床前放一張腳踏。":"The low rectangular stool in front of the bed is called a \"footstool.\" This spot used to show a low table and a rug, much like a modern living room. It was later changed: the board moved onto the kang table on the bed, with a footstool in front of the bed.",
  "書案左邊這方長方形的黑硯，是磨墨寫字用的，旁邊擱著一支筆。筆筒、刻刀匣、小鎖匣也都在這張書案上。":"This black rectangular inkstone on the left of the desk is for grinding ink to write, with a brush resting beside it. The brush pot, carving-knife case, and small lockbox are on this desk too.",
  "這張長方矮桌是放古琴的琴桌。古琴有七根弦，琴面嵌著一排小白點叫「琴徽」，標出按弦的位置。":"This low rectangular table is a qin table for the guqin. The guqin has seven strings, and a row of small white dots inlaid in its face, called \"hui,\" marks where to press the strings.",
  "香爐底下這張細腿小方几叫香几。几上除了三足銅香爐，還有一支插著香箸的小瓶，是燒香時配套的用具。":"The small square stand with thin legs under the censer is an incense stand. Besides the three-legged bronze censer, it holds a small vase with incense chopsticks, part of the set of tools for burning incense.",
  "天黑了，羅漢床旁邊立著一座細高的木燈架，叫「燈檠」，上面的小油盞點著火；書案上還點了一座銅燭台。古代的燈都沒有玻璃燈罩，暖暖的光只照亮炕桌、書案和琴桌的一部分。":"It's dark now. Beside the luohan bed stands a tall, slender wooden lamp stand called a \"dengqing,\" with a small oil cup burning on top; a bronze candlestick is lit on the desk too. Ancient lamps had no glass shades, so the warm light reaches only parts of the kang table, the desk, and the qin table.",
  "📝 散佚手稿 0／3：在園子裡點東西有機會撿到，贏施耐庵一盤一定給一張；湊滿 3 張換一條線索。":"📝 Lost Manuscripts 0/3: You may find one by tapping things in the garden, and beating Shi Nai'an in a game always gives you one. Collect 3 to trade for a clue.",
  "每個朝代有一條真實的路線。在石桌往事的園子裡兩指拉遠看地圖，點發亮的地名就能在那裡過一關，一天最多走 2 站。整條走完，那一朝千秋印的「🧭 輿圖」那一邊就亮了；13 條都走完得到稱號「行萬里路」。目前走過 0／60 站。":"Each dynasty has a real historical route. In the Stone Table Tales garden, pinch to zoom out and see the map, then tap a glowing place name to play a stage there, up to 2 stops a day. Finish a whole route to light the \"🧭 Map\" side of that dynasty's Qianqiu seal; finish all 13 to earn the title \"Travel Ten Thousand Miles.\" Stops visited so far: 0/60.",
  "在石桌往事的園子裡點石桌，就能收到那個朝代的棋史卡。每張至少不看答案解開 1 題古法殘局，13 張都解開得到稱號「棋史通」。":"Tap the stone table in the Stone Table Tales garden to receive that dynasty's history card. Each card is unlocked by solving at least 1 classical endgame puzzle without looking at the answer; unlock all 13 to earn the title \"History Master.\"",
  "細頸、圓肚的青瓷瓶。":"A celadon vase with a slender neck and a round belly.",
  "這是一隻潔白的瓷杯，白得像一層糖霜，摸起來溫溫潤潤的。":"A pure white porcelain cup, white as a coat of frosting and warm and smooth to the touch.",
  "照商周青銅鼎的樣子鑄的小鼎。":"A small ding cauldron cast in the style of Shang and Zhou bronze ding.",
  "中間有圓孔的扁圓玉器，很早就有，古人當作禮器和佩玉；放在書齋裡是一件古玩。":"A flat, round jade disc with a hole in the center. It goes back a very long way; people in ancient times used it as a ritual object and as a pendant. In a scholar's study, it is a treasured antique.",
  "磨墨用的石頭，文房四寶之一。墨條加一點清水在硯上磨，就有墨汁可以寫字。":"A stone for grinding ink, one of the Four Treasures of the Study. Rub an ink stick on it with a little clean water, and you have ink for writing.",
  "截一段粗竹子做成，用來插毛筆。":"Made from a section of thick bamboo, used to hold brushes.",
  "放香料的小圓盒，要焚香的時候從這裡取，常常跟香爐擺在一起。":"A small round box for incense. When burning incense, you take it from here, and the box is often set beside the censer.",
  "一隻四腳收在身下的小銅羊，底部平平的。寫字、畫畫時用它壓住紙，紙才不會被風吹動。":"A small bronze sheep with its four legs tucked under it and a flat base. When writing or painting, it holds the paper down so the wind won't blow it around.",
  "顏色淺、到處是孔洞的石頭，放在小木座上欣賞它的形狀。":"A pale stone full of holes, set on a small wooden stand so its shape can be admired.",
  "上面開敞的格子擺東西給人看，下面有門可以收東西。這裡為了放 12 件珍品，做成 3 層 4 格。點下面的櫃門，打開珍品冊。":"The open compartments on top display things, and the doors below store things. To hold 12 treasures, this one has 3 rows of 4 compartments. Tap the cabinet doors below to open the Treasure Album.",
  "放書和棋具的木格子。上面擺著疊起來的棋枰和六扇折疊的小圍屏（桌屏），裡面是線裝書和藍布函套書。":"Wooden shelves for books and game sets. On top are stacked game boards and a small six-panel folding table screen; inside are thread-bound books and books in blue cloth cases.",
  "四條腿在四個角、腳是馬蹄足，還加了棖子。這是一張畫桌。":"Four legs at the four corners, horse-hoof feet, and stretchers between the legs. This is a painting desk.",
  "小瓷盞裝油、放一根燈草點著，擱在矮木座上，沒有燈罩、也沒有玻璃。":"Oil in a small porcelain cup with a rush wick burning in it, set on a low wooden stand. No shade, no glass.",
  "河面上這兩艘小船叫舢板：船頭方方平平，中間一個拱形的竹篷可以遮雨，船尾有一支長長的櫓，左右搖動就能讓船前進。秦朝還沒有象棋，人們玩的是六博，丟幾根竹箸決定怎麼走棋。鎮上的人說，船夫把博箸收在竹篷裡，等客人的時候就拿出來擲。":"The two small boats on the river are sampans: a square, flat bow, an arched bamboo canopy in the middle to keep off the rain, and a long sculling oar at the stern that drives the boat forward when swung side to side. The Qin had no xiangqi yet; people played liubo, throwing a few bamboo sticks to decide their moves. The townsfolk say the boatmen kept their liubo sticks under the canopy and took them out to throw while waiting for passengers.",
  "這隻粗陶臼和木杵是搗茶用的。這時候的人把茶葉做成茶餅，喝之前先烤一烤，再放進臼裡搗成碎末，然後放進釜裡煮。":"This coarse earthenware mortar and wooden pestle are for pounding tea. People of this time pressed tea into cakes. Before drinking, they toasted a cake, pounded it to powder in the mortar, and then boiled it in the kettle.",
  "桌上這把長柄木瓢是用來舀茶湯的：茶在釜裡煮好了，用瓢舀出來，倒進碗裡喝。瓢可以用葫蘆剖開做，也可以用木頭挖成。":"This long-handled wooden ladle on the table is for scooping tea: once the tea has boiled in the kettle, it is ladled out and poured into bowls to drink. A ladle can be made from a split gourd or carved from wood.",
  "天黑了，陶爐的炭火從釜底下透出紅光，釜裡的茶還冒著熱氣。茶末跟水一起在釜裡煮，煮好再用瓢舀出來喝。":"It's dark now. The charcoal fire in the clay stove glows red under the kettle, and the tea inside is still steaming. The tea powder boils with the water in the kettle and is then ladled out to drink.",
  "夜裡陶爐的炭火燒得紅紅的，是燭台之外第二個暖暖的光。它是用來燒水、煮茶的陶爐。":"At night the charcoal in the clay stove burns red, the second warm light besides the candlestick. It's a clay stove for boiling water and brewing tea.",
  "右上角伸進來一枝白梅，左上角露出一角山石，桌面灑滿樹影。只露出一小部分、留下大片空白，就像從框框裡看出去的庭院小景，這叫「框景」和「留白」。":"A branch of white plum reaches in from the upper right, a corner of rock shows at the upper left, and tree shadows are scattered across the tabletop. Showing only a small part and leaving large empty areas, like a small courtyard scene seen through a frame, is called \"framed scenery\" and \"leaving blank space.\"",
  "天黑了，石茶桌上點起一座銅燭台，是這張圖最主要的光。地上陶爐的炭火是第二個暖色的光，其他地方只剩淡淡的月光。":"It's dark now. A bronze candlestick is lit on the stone tea table, the main light in this picture. The charcoal fire in the clay stove on the ground is the second warm light; everywhere else, only faint moonlight remains.",
  "稱號是各種收集集滿的獎勵。大廳裡別人點你的資料卡，會看到你最優先的一個：現在是「雲河新使」。":"Titles are rewards for completing collections. When other players in the lobby tap your profile card, they see your top-priority title: currently \"New Envoy of the Cloud River.\"",
  "某一朝千秋印的「古戰場」那一邊亮了（一卷 5 場都打下來；每朝一個）":"The \"Ancient battlefield\" side of any dynasty's Qianqiu seal is lit (win all 5 battles in a scroll; one per dynasty)",
  "13 方千秋印的「輿圖」那一邊都亮了（13 條路線都走完）":"The \"Map\" side of all 13 Qianqiu seals is lit (all 13 routes completed)",
  "車輪戰「擒王」拿到朱印以上（中心第 7 級以上）：5 盤或 10 盤車輪戰，打贏本場最強的那一桌":"Simul \"Capture the King\" earned at Vermilion Seal or higher (center level 7 or higher): in a 5- or 10-game simul, beat the strongest table of the session",
  "車輪戰「不敗輪」拿到朱印以上（中心第 7 級以上）：5 盤或 10 盤車輪戰一盤都沒輸（和也算）":"Simul \"Unbeaten Round\" earned at Vermilion Seal or higher (center level 7 or higher): lose no games in a 5- or 10-game simul (draws count)",
  "千秋盃：參加了 0 屆（每週六下午的 16 強擂台賽，打進十六強以上就有獎）":"Qianqiu Cup: entered 0 times (the top-16 tournament every Saturday afternoon; reach the round of 16 or better to win a prize)",
  "點石桌旁的星光看那一題，石桌上就換成那一盤；再按「開始下棋」・● 自己解開　◐ 用過提示　★ 還沒解":"Tap a starlight by the stone table to see that puzzle, and the stone table switches to that position; then press \"Start playing\" · ● solved on your own  ◐ used a hint  ★ not yet solved",
  "告示牌頂上蓋了一道小瓦頂，替告示紙擋雨。白天簷下的影子會跟著真實的時間移動；天黑了就換成這張月夜。":"A small tiled roof tops the notice board to keep the rain off the notices. By day, the shadow under the eaves moves with the real time of day; after dark it switches to this moonlit night.",
  "人來人往的橋頭、路口，最適合貼告示讓大家看見。這時候紙還不普遍，官府的告示寫在削平的薄木板上，掛在顯眼的地方。牌上這幾塊淡色的木板就是「木牘」。":"Busy bridgeheads and crossroads are the best places to post notices for everyone to see. Paper wasn't common yet, so government notices were written on thin, planed wooden boards and hung where everyone could see them. These pale wooden boards on the sign are \"mudu,\" wooden tablets.",
  "牌頂這張小紙條寫著今天的節氣。一年有二十四個節氣，日期每年最多差一天。冬至前後會下雪、清明飄細雨、春分飛桃花、秋分落葉子，到了那幾天回來看看！":"The small slip of paper on top of the board shows today's solar term. There are 24 solar terms in a year, and their dates shift by at most one day from year to year. Around the Winter Solstice it snows, at Qingming a light rain falls, at the Spring Equinox peach blossoms drift, and at the Autumn Equinox leaves fall. Come back and see on those days!",
  "這是古人用來計時的「百刻香」。古人把一天一夜分成一百刻；在香爐裡用香粉印出一條彎彎曲曲的香路，叫「香篆」，香路也分成一百刻，點一次剛好燒一天一夜。灰白的那段是已經燒過的，那一點紅火就是現在的時間。":"This is a \"hundred-mark incense,\" which people in ancient times used to tell time. They divided a full day and night into 100 marks. In the censer, incense powder is pressed into a winding trail called an \"incense seal,\" also divided into 100 marks, so one lighting burns for exactly one day and night. The gray-white part has already burned, and that red ember is the current time.",
  "渡口邊的茶攤小石桌，是過河的人歇腳喝茶的地方。桌上那個三足香爐點的是「百刻香」，點點香爐看它怎麼報時。":"The small stone table of the ferry tea stall is where people crossing the river rest and drink tea. The three-legged censer on the table burns a \"hundred-mark incense.\" Tap the censer to see how it tells time.",
  "這裡是首頁「楚河渡口棋鎮」的橋頭。這幾根石樁是用來繫船纜的，跟告示牌、茶攤石桌一樣，都是渡口常見的東西。":"This is the bridgehead of \"Chu River Ferry Town\" on the home screen. These stone posts are for tying boat lines; like the notice board and the tea stall's stone table, they're common sights at a ferry landing.",
  "天黑了，告示牌的簷角吊起一盞青銅燈盞：三根細鏈吊著一個淺淺的圓盤，盤裡點著一朵小火苗。這時候還不用紙糊的燈籠，線上大廳裡吊的也是這種燈。夜裡告示的顏色跟著暗下來，對岸的窗子透出暖光。":"It's dark now. A bronze lamp hangs from the corner of the notice board's eaves: three thin chains hold a shallow round dish with a small flame burning in it. Paper lanterns weren't used yet; the lamps hanging in the online lobby are this kind too. At night the notices darken, and the windows across the river glow with warm light.",
  "電腦會先確認這個局面真的在這幾步內殺得到；接著由你走一遍正解，對方的應法由電腦走。":"The computer first checks that this position really can be won by checkmate within this many moves. Then you play through the solution, and the computer plays the opponent's replies.",
  "：輪到你時用，Pikafish 會指出關鍵的那顆子。用過的那盤不算進我的棋力。":": use it on your turn and Pikafish points out the key piece. A game where you use one does not count toward your rating.",
  "木胎上一層一層塗漆做成的小盒子，可以收小東西。":"A small box made by coating a wooden core with layer after layer of lacquer, for keeping small things.",
  "素白、沒有花紋的小罐子，放在亮格裡當擺設。":"A small plain white jar with no pattern, set on the display shelf as an ornament.",
  "盛清水的小罐子，磨墨時用小匙舀一點水到硯台上。":"A small pot of clean water; when grinding ink, use a little spoon to add a drop of water to the inkstone.",
  "這是一張素面的書案，木頭是淡淡的原色。這座書院的書案和棋桌都畫成樸素的淡色木頭。":"This is a plain desk in light, natural wood. The desks and chess tables in this academy are all drawn in simple pale wood.",
  "這是一張素面的書案，木頭是淡淡的原色。像紫檀那樣深色的名貴家具，要到明清才流行，所以這座書院的書案和棋桌都畫成樸素的淡色木頭。":"This is a plain desk in light, natural wood. Dark, precious furniture such as red sandalwood only became fashionable in the Ming and Qing, so the desks and chess tables in this academy are all drawn in simple pale wood.",
  "廊下這扇窗邊，擺著一張小方棋桌和兩張方凳。在這座書院裡，「靠窗的一張桌子」就是跟電腦下棋的地方，跟對戰頁那張靠窗的獨桌是同一個意思。":"By this window under the eaves stand a small square chess table and two square stools. In this academy, \"the table by the window\" is where you play the computer, the same as the lone window table on the battle page.",
  "歸位之兆":"Signs of Return","石桌":"Stone Table","終章":"Finale",
  "每學會一站、每次跟幻影練過，紅子就更清楚一點；七顆都回來，就是「千秋歸位」的時候。":"Each stop you learn and each practice with the phantom makes the red pieces a little clearer. When all seven are back, it is time for \"Qianqiu in Place\".",
  "朋友出的題":"Friend's puzzle","題目網址不完整或被改過，打不開這一題。":"The puzzle link is incomplete or was changed, so this puzzle can't open.","去局面還原頁":"Go to Set up position",
  "出題：走一遍正解":"Make a puzzle: play the solution","出題的局面不見了，請回局面還原頁重新出題。":"The puzzle position is gone. Go back to Set up position and make it again.",
  "長安西市・遇見賣西域寶刀的胡商":"Chang'an West Market · Meeting a foreign merchant selling Western Regions sabers",
  "同一盤棋：你可以先吃掉對方一顆子，也可以先處理對方的威脅。":"Same game: you can capture a piece first, or deal with your opponent's threat first.",
  "選一條路。選完以後，兩條路都會照 Pikafish 算好的真實著法走給你看，最後比一比盤面。":"Pick a path. Afterward, both paths are played out with Pikafish's real moves, and you compare the final positions.",
  "例如：在哪個畫面、按了什麼、發生什麼事；或是希望增加的功能":"For example: which screen, what you tapped, what happened; or a feature you'd like",
  "例如 LINE ID，方便回覆你":"For example, a LINE ID so we can reply",
  /* 12/11 文字盤查 B-5：訓練營結業三星照程式實際（悔棋、輸了按「再試這一步」都不記失誤；hspass 期間照推薦改文字、不改程式） */
  "過關就拿三星（悔棋、重試都不扣）":"Pass to earn 3 stars (undos and retries are not counted)",
  /* 12/11 文字盤查 D-5：棋力測驗結果頁、週報、記譜法範例說明（外掛字典也沒有，英文介面整段中文） */
  "怎麼判定的：每一題的難易度都先請電腦（Pikafish）分析過；你每答一題，系統就重新估一次你的程度，答對難題升得多、答錯簡單題降得多，估得夠準了就停。四類題目的對錯會記進「我的戰績 → 📈 我的成長」；題目難度會用大家的答題結果（只有題號和對錯，不含名字）定期校正。結果只是估計，不是正式段位。":"How it's judged: every question's difficulty was analyzed by the computer (Pikafish) in advance. After each answer the system re-estimates your level: a right answer on a hard question raises it more, a wrong answer on an easy one lowers it more, and it stops once the estimate is precise enough. Results for the four kinds of questions go into \"My record → 📈 My growth\". Question difficulty is recalibrated from everyone's answers (only question numbers and right/wrong, no names). The result is only an estimate, not an official rank.","做一次棋力測驗（大約 3 分鐘），就能算出看得懂幾成大師的棋。":"Take a strength test (about 3 minutes) to work out how much of a master's play you can follow.","紅方第二路的炮，橫走到第五路（這就是「中炮」）":"Red's Cannon on file 2 moves sideways to file 5 (this is the \"Central Cannon\")","黑方第 8 路的馬，往前跳到第 7 路":"Black's Horse on file 8 jumps forward to file 7","紅方第三路的兵，往前走一步":"Red's Soldier on file 3 moves forward 1 step","紅方第一路的車，往前走一步（直著走的棋子，最後一個字是步數）":"Red's Chariot on file 1 moves forward 1 step (for pieces that move straight, the last number is the number of steps)","紅方第三路的相，往前飛到第五路（斜著走的棋子，最後一個字是到達的路）":"Red's Elephant on file 3 flies forward to file 5 (for pieces that move diagonally, the last number is the file it arrives on)","黑方第 7 路的卒，往前走一步":"Black's Soldier on file 7 moves forward 1 step",/* A2：線上「段位怎麼算」（04-stats.js，照 net.js record()、scoreGate 補齊不計分的情形） */
  "從 0 分（新手）開始，用等級分的算法：先算你贏的機率（跟實力差不多的人是一半），加減＝K×（結果−贏的機率）。前 15 盤 K＝48，跟實力差不多的人下，贏約 +24、輸約 −24；之後 K＝32，約 ±16。對手比你強，贏得更多、輸得更少，反過來也一樣；和棋也會依對手強弱小幅加減（對手比你強就加一點、比你弱就扣一點）。分數不會低於 0。中途取消、對方斷線中止、雙方還沒各走一步就結束（超時判負除外）的對局不計分；跟大廳虛擬棋客下的盤、雙方棋規不同的友誼賽、對方版本太舊無法驗證的盤，以及棋鐘不可信改為不計分的盤，也都不計分。":"Everyone starts at 0 (Novice), using a rating formula: first your chance of winning is estimated (half against someone of similar strength), and the change = K × (result − chance of winning). For your first 15 games K = 48, so against an even opponent a win is about +24 and a loss about −24; after that K = 32, about ±16. Beating a stronger opponent earns more and losing to one costs less, and the other way round; draws also adjust slightly by opponent strength (a little up against a stronger one, a little down against a weaker one). Your score never goes below 0. Games that are cancelled, aborted because the opponent disconnected, or end before both sides have moved (except a loss on time) are not rated; neither are games against the lobby's virtual players, friendly games where the two players chose different rules, games against an app version too old to verify, or games switched to unrated because the clock couldn't be trusted.",/* A3：離線說明（05-settings.js offInfo）；意見回饋離線會排隊（sendRecord＋flushFeedback），不算「要等有網路」。開頭空白接在粗體「要等有網路：」後面，跟外掛字典舊句同一種寫法 */
  "線上對戰・觀戰、千秋盃、換手機、檢查新版，以及還沒下載過的棋譜和圖片。意見回饋可以先寫，會存在手機裡，有網路時自動送出。":" online games and watching, the Qianqiu Cup, changing phones, checking for updates, and game records and images you haven't downloaded yet. You can still write feedback: it's saved on your phone and sent automatically once you're online.",/* A4、A5、A6：我的成長「改錯力」、錯棋重練說明（照 08b-cpugame.js 萊特納盒：正著妙著升一格、其餘退一格、10 分鐘後再來）、我的開局頁底 */
  "複習時走出正著、妙著升一格，其他走法退一格（靠提示走對的不升），升到第 3 格算記熟":"Each review: a Best or Brilliant move moves it up a step, any other move moves it down (hinted answers don't move it up); reaching step 3 counts as memorized","想出比上次好的一步，就算練會了。走出正著、妙著的題目會在 1、3、7、14、30 天後再出現讓你複習（間隔重複；靠提示才走對的，間隔不會拉長）；走出穩著、緩著或練錯，10 分鐘後就會再出現。練習的對局不算戰績。":"Find a better move than last time, and you've mastered it. Puzzles where you find a Best or Brilliant move return after 1, 3, 7, 14 and 30 days for review (spaced repetition; if you needed a hint, the interval doesn't grow). After a Good or Slow move, or a mistake, the puzzle comes back in 10 minutes. Practice games don't count toward your record.","今天沒有要複習的 👍 走出正著、妙著的題目會在 1、3、7、14、30 天後再出現。":"Nothing to review today 👍 Puzzles where you found a Best or Brilliant move come back after 1, 3, 7, 14 and 30 days.","回到你下錯的局面重下，找到 Pikafish 最好那一步（正著、妙著）的比例，0～100 分。":"How often you find Pikafish's best move (Best or Brilliant) when you replay positions where you went wrong, scored 0–100.","開局名稱依第一、二回合的走法自動判斷，只是大致分類。統計最近 150 盤挑戰電腦和 150 盤線上對戰。":"Opening names are detected automatically from the first two turns, so they're only a rough grouping. Based on your latest 150 computer games and 150 online games.",
  /* B-3：石桌棋仙擂主棋力（06-cpu.js；舊 8 級第 7 級換到 18 級制是第 16 級，不是全力的前一級） */
  "固定，不跟著段位變":"Fixed, doesn't follow your rank",
  /* B-6：新手訓練營第 1 課三星（maxMistakes3＝2，亂點 2 次以內都給三星） */
  "亂點不超過 2 次、不用提示":"No more than 2 wrong taps, no hints",
  /* B-7：千秋盃提和門檻是 40 手（local.js g.moves.length<40）＝雙方各走 20 步；英文寫 20 moves 容易被讀成 20 手。這句內建蓋過外掛字典 */
  "擂台比賽要下滿 20 回合才能提和":"In arena matches you can offer a draw only after 20 full moves (each side has moved 20 times)",
  /* C-3：「黑洞裡的你」的等級是隨行夥伴自己的等級（ptyLv），不是修為 */
  "夥伴等級越高，四項越強（夥伴最高練到你的修為）。":"The higher your companion's level, the stronger all four stats (companions can train up to your XP level).",
  /* C2 第 3 條：兵的天賦 b_pt 是強化「勇往直前」（回 6 靈變 10 靈），以前跟招式「跑腿賺錢」（回體力）同名 */
  "勇往直前・回靈":"Forward Spirit Boost",
  "黑方第 9 路的車，橫走到第 1 路（先走了「車9進1」把車開出來）":"Black's Chariot on file 9 moves sideways to file 1 (after first playing \"R9+1\" to bring the Chariot out)",
  /* 12/10 英文掃頁 P3：猜著法說明、每週回顧說明、驛站小字；棋友資料不知道性別寫 their（外掛字典是 his，內建先查）；驛站旅人的招呼、茶杯與驛站的預習卷、棋譜 */
  "跟著大師的實戰對局，":"Follow a master's real game: ",
  "，每一步先猜大師會怎麼走，再看大師實際走了什麼。對方的棋會照實戰自動走。":". Before each move, guess what the master played, then see the real move. The opponent's moves are played automatically from the game.",
  "跟著大師的實戰對局，你執贏的那一方，每一步先猜大師會怎麼走，再看大師實際走了什麼。對方的棋會照實戰自動走。":"Follow a master's real game: you play the winning side. Before each move, guess what the master played, then see the real move. The opponent's moves are played automatically from the game.",
  "旅人歇腳、書信往來；要去各朝，從星槎的千秋石枰啟程":"Travelers rest and letters are sent; to visit the dynasties, set out from the Qianqiu Stone Board on the Star Raft",
  "📌 怎麼算的：只算最近 7 天手機裡":"📌 How it's counted: only records on this phone from the last 7 days that ",
  "他的線上戰績":"Their online record",
  "他的線上棋譜":"Their online games",
  "還沒有他的戰績資料":"No record data for them yet",
  "他上線時會更新":"it updates when they're online",
  "從大廳讀取他的對局":"Loading their games from the lobby",
  "他自己的 App 算出來公開的":"Published from their own app",
  "跟他下可以穩穩地下":"Against them, play steadily",
  "他可能就放棄了":"and they may give up",
  "棋譜庫裡還沒有他的對局":"No games by this player in the record library yet",
  "他還沒公開棋力五邊形（對方用新版 App 打開「我的戰績」後就會公開）。":"They haven't published their skill pentagon yet (it's published once they open \"My record\" in a newer version of the app).",
  "他還沒有公開的線上棋譜，你也還沒跟他下過。等他下完下一盤（對方要用新版 App），這裡就會出現他最近的對局。":"They have no published online games yet, and you haven't played them. After they finish their next game (they need a newer version of the app), their recent games will appear here.",
  "賣茶的老婦":"Old Tea Seller",
  "趕考的書生":"Scholar Heading to the Exams",
  "走鏢的鏢師":"Escort Guard",
  "行腳僧":"Wandering Monk",
  "「喝口茶，陪老身下一盤，不急不急。」":"\"Have some tea and play a game with an old woman. No hurry, no hurry.\"",
  "「小生進京趕考，路上棋癮犯了，請賜教。」":"\"I'm on my way to the capital for the exams, and I'm itching for a game. Please teach me.\"",
  "「鏢車在外面歇著，咱們速戰速決！」":"\"The escort wagon is waiting outside. Let's make this quick!\"",
  "「阿彌陀佛，棋盤上也能修行。」":"\"Amitabha. One can practice on the chessboard too.\"",
  "「欲知勝負如何，且看下回分解！」":"\"To learn who wins, stay tuned for the next chapter!\"",
  "你掀起茶杯，杯底壓著一張摺得整整齊齊的紙——是一份":"You lift the teacup. Under it lies a neatly folded paper, one of the ",
  "闖那一關時，按畫面上方的「📜 預習卷」就能打開來看。看預習卷不會扣分，那一關照樣能收齊兵馬車。":"When you play that stage, tap \"📜 Preview scrolls\" at the top of the screen to open it. Reading it costs no points, and you can still collect the Soldier, Horse and Chariot for that stage.",
  "你掀起茶杯，杯底壓著一張摺得整整齊齊的紙，打開一看——是一份棋譜。":"You lift the teacup. Under it lies a neatly folded paper. You open it: it's a game record.",
  "放在「🎒 棋童資料 → 📜 棋譜」。":"Kept in 🎒 Player profile → 📜 Records.",
  "放在「🎒 棋童資料 → 📜 棋譜」，讀完按返回會回到石桌往事。":"Kept in 🎒 Player profile → 📜 Records. When you finish reading, tap Back to return to Stone Table Tales.",
  /* 12/20 全站文字盤查（一畫面 80 字內）：大百科卡片短句、消寒圖典故折疊、棋理體驗三步一行 */
  "下棋、解題、過關都會加修為。":"Games, puzzles and stages all add XP.",
  "挑戰電腦的積分越高，官階越高。":"Higher computer-challenge points mean a higher rank.",
  "對局時按「🎒 寶物」就能用。":"Use them in a game with \"🎒 Items\".",
  "四道關各亮一邊，亮滿鑄成金印。":"Each of four gates lights a side; light all four for a gold seal.",
  "13 朝文物，每件藏一局殘局。":"Relics from 13 dynasties, each hiding an endgame.",
  "跟驛站秘境棋友下到 S 評等就送。":"Earn an S grade against a hidden player at the inn.",
  "驛站、茶杯底下偶爾撿到的實戰棋譜。":"Real game records found at the inn or under teacups.",
  "藏在各朝園子裡的歷史人物。":"Historical figures hidden in each dynasty's garden.",
  "常跟園子裡的女棋手下棋，羈絆會加深。":"Play the garden's woman player often to grow your bond.",
  "在園子點石桌，收那一朝的棋史卡。":"Tap the stone table in a garden for that dynasty's history card.",
  "集滿各種收藏就有稱號。":"Complete collections to earn titles.",
  "雲河棋路每過一關，解開下一回。":"Each Cloud River stage unlocks the next chapter.",
  "第一集都過關才打開。":"Opens after you clear Book 1.",
  "星槎每站一章的長篇故事。":"A long story, one chapter per Star Raft stop.",
  "冬至起每天解一題，染一瓣梅花。":"From the winter solstice, solve one puzzle a day to color a petal.",
  "每到一個新朝代多一頁札記。":"A new page for each new dynasty.",
  "十派掌門，贏過一位修為 +30。":"Ten school masters; +30 XP for each one you beat.",
  "點卡片去那個收藏冊。":"Tap a card to open that collection.",
  "📜 九九消寒圖的由來":"📜 Origin of the Nine-Nines Plum",
  "九九消寒圖的由來":"Origin of the Nine-Nines Plum",
  "看懂殺法 → 走一步解圍 → 不看提示再試":"Spot the threat → make one saving move → try again without hints",
  "棋理說明":"About this principle"
};
/* 第 15 輪 X3「鍵值化」：核心流程（對局頁工具列與狀態列、認輸／悔棋確認、結果視窗、挑戰電腦開新局、設定頁標題、底欄）不靠整句比對，
   模組裡寫 i18nT("鍵","中文")（中文時原樣回傳）或在元素上標 data-i18n="鍵"（英文模式換掉那個元素自己的最後一段字；data-i18n-n 是 {n} 的值）。
   原文改字也不會失效；鍵名＝「區.項」，值是英文（含前後圖示）。測試會檢查模組用到的鍵這裡都有。 */
const I18N_KEY={
  "set.section.privacy":"Privacy","set.section.advanced":"Advanced",
  "tab.home":"Home","tab.online":"Online","tab.library":"Library","tab.settings":"Settings",
  "cpu.title":"Play the computer","game.items":"Items","game.undo":"Undo","game.new":"New","game.resign":"Resign","game.review":"Review","game.setup":"Setup","game.peek":"Peek","game.undoN":"Undo ({n})",
  "game.resignAsk":"Resign this game?","game.thinking":"🤔 Thinking…","game.check":"⚠ Check!","game.yourMove":"👉 Your move","game.stuck":"Computer taking too long?","game.stuckNew":"🔄 Start a new game",
  "undo.note":"After an undo, this game no longer counts toward \"My strength\" (the result still counts).","undo.over":"This game is over, so you can't undo.","undo.cpuNo":"No undo against the computer (it's a true test of strength); arena and Stone Table Tales games allow undo","undo.noMove":"Nothing to undo yet: you can undo after you've made a move","dlg.ok":"OK","dlg.cancel":"Cancel",
  "res.win":"You won!","res.draw":"Draw","res.lose":"You lost this one","res.review":"📊 Review","res.home":"🏠 Home","res.viewBoard":"View board","res.again":"Play again","res.nextLevel":"Next level ›",
  "res.keyMove":"🔎 Understand the key move of this game ›","res.keyMoveZm":"🔎 Review: the key move of this game ›","res.rankedAgain":"Play another ranked game ›","res.quickNote":"This was a quick game; it doesn't count toward your rank.",
  "net.win.r":"Red ({n}) wins","net.win.b":"Black ({n}) wins",
  "mnq.accept":"Accept",   /* 主線禮包的「收下」按鈕（07mnq #mnqGf2；開發者 11/14：別處的「收下」照字典 Received） */
  "vn.next":"Next","vn.log":"Log","vn.skip":"Skip","vn.leave":"Leave","vn.keep":"Keep watching","vn.skipAsk":"Skip this scene?","vn.close":"Back to the story","vn.you":"You",
  "vn.scene":"Scene {n}","vn.seen":"viewed {n}/{m}","vn.hold":"Holding: {x}","vn.give":"Give it to {x}.","vn.giveTo":"Better give it to {x}.","vn.cont":"Continue","vn.restart":"From scene 1","vn.resume":"Last time: scene {n}, {s}",
  "vn.how":"How it moves","vn.hint":"Hint","vn.hintN":"Hint ({n}/3)","vn.hintP":"Hint: ","vn.lv":"Hint {n}/3","vn.walk":"Walk me through","vn.walking":"Walking you through","vn.solo":"On your own","vn.mist":"{n} wrong",
  "vn.back":"Rethink","vn.gotIt":"Got it","vn.howSee":"The glowing dots are where it can go now.","vn.rWalk":"You solved it with a guide","vn.rHint":"You solved it with hints","vn.rSolo":"You solved it on your own",
  "vn.again":"Think again: ","vn.clues":"What you saw","vn.reorder":"Reorder","vn.start":"Start","vn.skipShow":"Skip scene ›","vn.trialTag":"Preview, not counted","vn.trialSt":"Preview","vn.trial":"Preview: {t}",
  "vn.pause":"⏸ Pause","vn.play":"▶ Resume","vn.reset":"↺ Back to start","vn.mine":"I will play it","vn.self":"On my own","vn.help":"Help me look","vn.walkN":"guided {n}",
  "vn.helpSay":"Blue frame: the piece to move. Arrows: paths worth comparing. Red rings: squares where it gets captured.","vn.walkSay":"Watch me play this move.","vn.did":"What you did",
  "vn.sPerfect":"Solved in one go, no help","vn.sSecret":"Heard a quiet exchange","vn.sSelf":"Found the Chariot's path yourself","vn.sBoth":"Previewed both paths, then played it yourself","vn.sTrial":"Previewed first, then played it yourself",
  "vn.sRefute":"Saw how charging straight gets captured","vn.sHelp":"Used Help me look","vn.sWalk":"Guided for {n} move(s)","vn.sMoves":"{n} moves played (fewest: {m})",
  "net.note.late":"A move arrived {n} min late; accepted by the rules","net.note.lateKeep":"A move arrived {n} min late; now unrated, your win stands","net.note.act":"Blocked {n} unsigned action(s) (possible impersonation)","net.note.nsLate":"A move came {n} min late; game unrated, no points","net.note.nsClock":"Opponent's clock off by {n} min; game unrated","net.note.nsOpp":"Opponent reported an untrusted clock; game unrated","net.note.nsSeen":"Clock untrusted; this game is unrated",
  "new.titleRanked":"🥇 Ranked · New game","new.titlePractice":"📚 Practice room · New game","new.youPlay":"You play","new.opp":"Opponent","new.level":"Level",
  "new.red":"🔴 Red (moves first)","new.black":"⚫ Black (moves second)","new.goRanked":"Start ranked game","new.goLevel":"Start level {n}",
  "set.title":"Settings","set.tab.bot":"Character","set.tab.look":"Board","set.tab.sound":"Sound","set.tab.more":"System","set.more":"⚙ More settings",
  "set.font":"Font","set.fontSize":"Text size","set.lang":"Language","set.rules":"Rules","set.pace":"Computer pace","set.moveFx":"Move display and effects",
  "set.sndPiece":"Piece sounds","set.sndVoice":"Voice calls","set.sndAmb":"Ambience","set.myChar":"My character","set.display":"Display","set.support":"Support","set.about":"About",
  "rlg.reloaded":"The screen just reloaded. Your last game's result has been saved."   /* 11/13 開發者 P1：對局剛結束時頁面被重新載入（m/02r-reloadguard.js） */
};
/* 英文時不換的屬性值：別的模組用這幾個 aria-label／title 找按鈕（06-cpu 換園子、07t3 籤筒、07w9 出口），換掉就找不到 */
const I18N_AGUARD=[];   /* 11/17 第 20 輪 D N4：剩下的四個（回星槎、聲控走棋、回棋盤模式、去園子下棋（3D））也拿掉——頂欄按鈕標 data-lb（02-shell setTop），06-cpu、07bht、07bhg、07t3 改用 [data-lb] 找；動作列標 data-act（05-settings actionBar）。清單留著，之後真的要保留再加 */   /* 11/17 第 19 輪 D P2-4：「回首頁」拿掉——頂欄的 🏠（02-shell setTop）改標 data-home，07t3 籤筒、07w9 出口改用 [data-home] 找，讀螢幕在英文介面念 Home */
/* 句型：[正規式, (比對結果, 翻譯函式)=>英文或 null]；T(字) 翻不出來會回 null，整句就不換 */
const I18N_XSD_PC={帥:"General",將:"General",仕:"Advisor",士:"Advisor",相:"Elephant",象:"Elephant",俥:"Chariot",車:"Chariot",傌:"Horse",馬:"Horse",炮:"Cannon",包:"Cannon",兵:"Soldier",卒:"Soldier"};   /* 暗棋動態句的棋子名（字典裡的棋子名是 WXF 記譜字母，不適合整句） */
const i18nXsdPc=(c,p)=>(c?(c==="紅"?"Red ":"Black "):"")+(I18N_XSD_PC[p]||p);
const I18N_PAT=[
  /* 12/20 全站文字盤查：大百科頂部「N 類收集的平均・已集滿 M 類」（07i-codex.js） */
  [/^(\d+) 類收集的平均(?:・已集滿 (\d+) 類)?$/,m=>"Average of "+m[1]+" collections"+(m[2]?" · "+m[2]+" complete":"")],
  /* 12/11 文字盤查 C-4：星門圍城選關卡片讀螢幕標籤的第一段「易 5 星淵初探（單線守口・強敵關：急援——…）」（07sg2-siege2.js sg2CardHTML；i18nParts 依「，」切段後逐段翻）；
     關名、主題、強敵屬性分開翻，有一段翻不出就整段留中文 */
  [/^([易中難]) (\d+) (.+?)（(.*)）$/,(m,T)=>{const a=T(m[1]+" "+m[2]),b=T(m[3]);if(a==null||b==null)return null;let th="";
    if(m[4]){const k=m[4].indexOf("強敵關："),p=k>0?[m[4].slice(0,k).replace(/・$/,""),m[4].slice(k)]:[m[4]],q=p.map(x=>T(x));if(q.some(x=>x==null))return null;th=q.join(" · ")}
    return a+" "+b+(th?" ("+th+")":"")}],
  /* 12/11 文字盤查 B-3：石桌棋仙擂主卡（06-cpu.js）；外掛字典只有舊句「固定，全力的前一級」的樣式 */
  [/^擂主棋力：(.+)（固定，不跟著段位變）$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Champion strength: "+r+" (fixed; doesn't follow your rank)"}],
  /* 12/11 文字盤查 B-2：石桌往事、訓練營結業、七星串門的石桌人物，進場前的級數改成 18 級制「第 N 級「名稱」」（07-legend.js jLvName、06-cpu.js arenaLvName） */
  [/^跟第 (\d+) 級「(.+?)」的電腦下一盤，贏了就過關：(.+)$/,(m,T)=>{const r=T(m[2]),t=T(m[3]);return r==null||t==null?null:"Play the Level "+m[1]+" \""+r+"\" computer. Win to clear: "+t}],
  [/^⚔ 對手：第 (\d+) 級「(.+?)」的電腦・你執([紅黑])$/,(m,T)=>{const r=T(m[2]);return r==null?null:"⚔ Opponent: Level "+m[1]+" \""+r+"\" computer · You play "+(m[3]==="紅"?"Red":"Black")}],
  [/^守關的擂主是「(.*?)」（第 (\d+) 級「(.+?)」的實力）。贏了就過關，收幾顆子照回合數算，跟對弈一樣；還會順便蓋上擂台的章。$/,(m,T)=>{const a=m[1]?T(m[1]):"",r=T(m[3]);return a==null||r==null?null:"The stage guardian is "+(a?"\""+a+"\" ":"")+"(Level "+m[2]+" \""+r+"\" strength). Win to clear it; the pieces you collect depend on how many turns it takes, same as a normal game, and you'll also get that Arena's stamp."}],
  [/^石桌往事裡的人物・第 (\d+) 級「(.+?)」的實力（照故事裡的棋力）$/,(m,T)=>{const r=T(m[2]);return r==null?null:"A character from Stone Table Tales · Level "+m[1]+" \""+r+"\" strength (as strong as in the story)"}],
  /* 12/11 文字盤查 A6：改錯力卡「找到最好那步 N 次（P%）」（04-stats.js redoPowerHTML） */
  [/^找到最好那步 (\d+) 次（(\d+)%）$/,m=>"Found the best move "+m[1]+(m[1]==="1"?" time":" times")+" ("+m[2]+"%)"],
  /* 12/11 文字盤查 D-5：猜著法說明（一局猜 LEN 步，03-home-quiz.js） */
  [/^每步請 Pikafish 算你猜的那步比最好的著法少幾分：跟大師一樣得 10 分，猜別的就看差多少給分。一局猜 (\d+) 步。這些資料會進到「我的戰績 → 🧬 天賦」的著法品質。$/,m=>"For each move, Pikafish works out how many points your guess loses compared with the best move: matching the master scores 10, other guesses score by how far off they are. Each game has "+m[1]+" moves to guess. These results feed the move-quality figures in \"My record → 🧬 Talents\"."],
  /* 12/11 文字盤查 D-2：週報空白時的鼓勵句改成跟一盞茶實作一致（每天 3 題、約 5～8 分鐘）；舊句的英文在外掛字典，新句改由這裡翻 */
  [/^這週(.+)在休息。每天花 5～8 分鐘喝一盞「今日茶單」（3 題殘局），就是很好的開始！$/,(m,T)=>{const r=T(m[1]);return "This week "+(r!=null&&!I18N_CJK.test(r)?r:I18N_NM0+m[1]+I18N_NM1)+" took a rest. Spending 5–8 minutes a day on Today's Tea Menu (3 endgame puzzles) is a great start!"}],
  [/^他還沒公開自己的對局（等他下完下一盤就會有），下面先用你跟他下過的 (\d+) 盤來分析。$/,m=>"They haven't published their own games yet (they will appear after their next game). For now, this analysis uses the "+(m[1]==="1"?"1 game":m[1]+" games")+" you've played against them."],   /* 12/10：棋友線上棋譜，不知道性別寫 they */
  /* 12/10 英文掃頁 P3：每週回顧的說明（04c-weekly，整句夾 <b>有記日期</b>，後半句有沒有「遊玩時間」兩種；整句翻得出，i18nHalf 才會翻粗體那段） */
  [/^的紀錄（殘局、測驗、猜著法、對局、棋話、擂台、古戰場）。新手訓練營、石桌往事讀到第幾回、攔路棋客沒有記日期，不算進來。(遊玩時間從 11 月 8 日的版本起才開始記，前幾週會比實際少。)?看了答案的殘局不算「解開」。$/,m=>" (endgames, tests, move guessing, games, chess tales, arena, battlefield). The beginner camp, Stone Table Tales progress and roadside challengers have no dates and aren't counted. "+(m[1]?"Play time is recorded only from the Nov 8 version, so earlier weeks show less than actual. ":"")+"Endgames where you viewed the answer don't count as solved."],
  [/^📌 怎麼算的：只算最近 7 天手機裡有記日期(的紀錄（殘局、.+)$/,(m,t)=>{const r=t(m[1]);return r==null?null:I18N_EN["📌 怎麼算的：只算最近 7 天手機裡"]+I18N_EN["有記日期"]+r}],
  /* 12/10：茶杯、驛站的預習卷與棋譜（07-legend cupDrop、innDrop）。旅人名、關卡名照字典翻；任何一個翻不出就整句不翻 */
  [/^：古譜裡跟下一關「(.+)」同型的例局。$/,(m,t)=>{const a=t(m[1]);return a==null?null:": example games from the classic manuals of the same type as your next stage, \""+a+"\"."}],
  [/^你掀起茶杯，杯底壓著一張摺得整整齊齊的紙——是一份預習卷(：古譜裡跟下一關「.+」同型的例局。)$/,(m,t)=>{const a=t(m[1]);return a==null?null:I18N_EN["你掀起茶杯，杯底壓著一張摺得整整齊齊的紙——是一份"]+I18N_EN["預習卷"]+a}],
  [/^(?:\S+ )?([^「」：，]+)起身要走，從行囊裡抽出一張紙：「你下一關要闖「(.+)」吧？這幾局古譜跟它是同一路的，先看看。」$/,(m,t)=>{const a=t(m[1]),b=t(m[2]);return a==null||b==null?null:m[0].slice(0,m[0].indexOf(m[1]))+a+" gets up to leave and pulls a sheet of paper from a travel bag: \"Your next stage is '"+b+"', right? These games from the classic manuals are of the same kind. Take a look first.\""}],
  [/^(?:\S+ )?([^「」：，]+)起身要走，從行囊裡掉出一份棋譜：「這是我路上抄的比賽棋譜，送你吧，好好研讀。」$/,(m,t)=>{const a=t(m[1]);return a==null?null:m[0].slice(0,m[0].indexOf(m[1]))+a+" gets up to leave, and a game record falls out of a travel bag: \"I copied this tournament game on the road. It's yours. Study it well.\""}],
  [/^(\d{4}) 年代$/,m=>m[1]+"s"],   /* W260 棋譜庫年代晶片：1960 年代 → 1960s */
  /* W344(h)（12/05 iMac Claude 2）：換機收資料的確認視窗「收到 N 筆資料、M 盤棋譜（時間 產生）。」（05b-save.js xf4Recv）；時間由 xf4AtStr 依語言排好，這裡原樣帶過 */
  [/^收到 (\d+) 筆資料(?:、(\d+) 盤棋譜)?（(.+?) 產生）。$/,m=>"Received "+m[1]+(m[1]==="1"?" item":" items")+(m[2]?" and "+m[2]+(m[2]==="1"?" game record":" game records"):"")+" (created "+m[3]+")."],
  /* W178 一盞茶／每日同題「🔭 試走 3 步」 */
  [/^試走 (\d+) 步（−(\d+) 修為・剩 (\d+) 次）$/,m=>"Try "+m[1]+" moves (−"+m[2]+" XP, "+m[3]+" left)"],
  [/^這一題的試走用完了（每題 (\d+) 次）$/,m=>"No trials left for this puzzle ("+m[1]+" per puzzle)"],
  [/^這一級的修為不到 (\d+)，還不能試走（不會扣到掉級）$/,m=>"Less than "+m[1]+" XP left in this level, so you can't try yet (it never drops your level)"],
  [/^試走 (\d+) 步：扣 (\d+) 修為（這一題還能試 (\d+) 次）。從現在的局面自由走 \1 步，看 Pikafish 怎麼應，不算進解題；用過這一題就算用了提示、不算完美。確定？$/,m=>"Try "+m[1]+" moves: costs "+m[2]+" XP ("+m[3]+" trials left for this puzzle). Play any "+m[1]+" moves from here and see how Pikafish answers; it doesn't count toward solving, but this puzzle will count as hinted and can't be perfect. Continue?"],
  [/^🔭 試走：(紅方|黑方)走・第 (\d+)／(\d+) 步（不算進解題）$/,m=>"🔭 Trial: "+(m[1]==="紅方"?"Red":"Black")+" to move · move "+m[2]+"/"+m[3]+" (doesn't count)"],
  [/^🔭 試走結束（走了 (\d+) 步）$/,m=>"🔭 Trial over ("+m[1]+" moves)"],
  [/^(?:找到 (\d+) 局・)?共 (\d+) 局((?:・[^・]+)*)$/,(m,T)=>{const g=n=>n+(n==="1"?" game":" games"),tl=m[3]?m[3].slice(1).split("・").map(x=>T(x)):[];
    if(tl.some(x=>x==null))return null;return(m[1]!==undefined?"Found "+m[1]+" of "+g(m[2]):g(m[2]))+tl.map(x=>" · "+x).join("")}],   /* W315 棋譜庫筆數（10-db.js #cnt）：「找到 N 局・共 M 局」或「共 M 局」，後面的標籤（執紅、他贏的、1970 年代、冊子說明）一段一段翻；冊子說明裡有「」，不能交給分段 */
  [/^題目來自《適情雅趣》《橘中秘》、清代殘局譜與特級大師實戰，每題都由 Pikafish 深算驗證過。目前題庫 (\d+) 題（古譜 (\d+) 題、大師實戰 (\d+) 題；殺棋題 (\d+) 題要將死、(\d+) 題要困斃），你解過 (\d+) 題（看答案的不算）。$/,m=>"Puzzles come from Shiqing Yaqu, Juzhong Mi, Qing-dynasty endgame manuals and grandmaster games, each deeply verified by Pikafish. The set has "+m[1]+" puzzles ("+m[2]+" from old manuals, "+m[3]+" from grandmaster games; among the mating puzzles, "+m[4]+" end in checkmate and "+m[5]+" in stalemate). You have solved "+m[6]+" (viewing the answer doesn't count)."],   /* W206：一盞茶茶單頁「怎麼玩」的題數句 */
  [/^借走 (.+)——(.+)就還；7 天後寄回驛站$/,(m,T)=>{const a=T(m[1]),b=T(m[2]);return a==null||b==null?null:"Borrows "+a+" — "+b+"; sent back to the inn in 7 days"}],   /* W51：攔路棋客輸了借走的東西 */
  [/^(.+?)借走了(.+)$/,(m,T)=>{const a=T(m[1]),b=T(m[2].trim());return a==null||b==null?null:a+" has borrowed "+b}],   /* W51：珍品冊「誰借走了什麼」 */
  [/^再 (\d+) 分升「(.+?)」・(\d+) 勝 (\d+) 負 (\d+) 和$/,(m,T)=>{const r=T(m[2]);return r==null?null:m[1]+" pts to "+r+" · "+m[3]+"W "+m[4]+"L "+m[5]+"D"}],   /* 11/17 測試員 D Z5：晉級等級卡那一行整句翻（分段翻時段位名後面多一個引號） */
  [/^(常遇到|少遇到|很難得遇到)・遇過 (\d+)／(\d+)$/,m=>({"常遇到":"Often met","少遇到":"Seldom met","很難得遇到":"Very rarely met"})[m[1]]+" · met "+m[2]+"/"+m[3]],   /* 11/17 測試員 D Y13：羈絆冊的稀有度說明 */
  [/^\+(\d+) 修為（今日第一次練習 \+(\d+)）$/,m=>"+"+m[1]+" XP (first practice today +"+m[2]+")"],   /* 11/17 測試員 D Y5：練習完成的修為小籤 */
  [/^準備 Pikafish 引擎 (\d+)%$/,m=>"Preparing the Pikafish engine "+m[1]+"%"],   /* 11/17 iMac H：原生版引擎是從本機讀（02-shell） */
  [/^(\d+) 天$/,m=>m[1]+" days"],
  [/^(\d+) 次$/,m=>m[1]+" times"],
  [/^(\d+) 毫秒$/,m=>m[1]+" ms"],
  [/^(\d+) 次・共 ([\d.]+) 秒$/,m=>m[1]+" tasks · "+m[2]+" s total"],
  [/^(\d+) 次・([\d.]+) MB$/,m=>m[1]+" loads · "+m[2]+" MB"],
  [/^(\d+) 人次$/,m=>m[1]+" attempts"],
  [/^連續玩 (\d+) 分鐘提醒休息$/,m=>"Break reminder after "+m[1]+" minutes"],
  [/^電腦段位積分 (\d+) 分・再 (\d+) 分升(.+)$/,(m,t)=>{const rank=t(m[3]);return rank?"Computer rating: "+m[1]+" · "+m[2]+" points to "+rank:null}],
  [/^正在播放《([^》]+)》・(.+)$/,(m,t)=>{const name=t(m[1]),instrument=t(m[2]);return name&&instrument?"Now playing: "+name+" · "+instrument:null}],
  [/^(.+)・現在$/,(m,t)=>{const name=t(m[1]);return name?name+" · Current":null}],
  [/^讀到 (\d+) 份成績$/,m=>"Imported "+m[1]+" reports"],
  [/^第 (\d+) 份：(.+)$/,(m,t)=>{const reason=t(m[2]);return reason?"Report "+m[1]+": "+reason:null}],
  [/^第 (\d+) 次$/,m=>"Attempt "+m[1]],
  [/^沒做 (\d+)$/,m=>"Unattempted: "+m[1]],
  [/^(\d+) 位學生・(\d+) 題(?:・⚠ 最多人沒一次答對：第 ([\d、]+) 題（(\d+) 人）)?$/,m=>m[1]+(m[1]==="1"?" student · ":" students · ")+m[2]+(m[2]==="1"?" puzzle":" puzzles")+(m[3]?" · Most retries: puzzle "+m[3].replaceAll("、",", ")+" ("+m[4]+" students)":"")],
  [/^每位學生的弱點（這支手機收過的 (\d+) 份作業合計）$/,m=>"Practice needs by student ("+m[1]+" assignments on this device)"],
  [/^(.+) (\d+)／(\d+) 人次$/,(m,t)=>{const topic=t(m[1]);return topic?topic+": "+m[2]+" / "+m[3]+" attempts":null}],
  [/^(.+)（錯 (\d+)／(\d+)）$/,(m,t)=>{const topic=t(m[1]);return topic?topic+" ("+m[2]+" / "+m[3]+" missed)":null}],
  [/^(?:(\d+) 題・)?由易到難・點題卡加入或取消$/,m=>(m[1]?m[1]+" puzzles · ":"")+"Easiest first · Tap cards to add or remove"],
  [/^已選 (\d+)／(\d+) 題$/,m=>"Selected "+m[1]+" / "+m[2]+" puzzles"],
  [/^查看已選（(\d+)）・排序與產生連結$/,m=>"Selected ("+m[1]+") · Order and share"],
  [/^第 (\d+) 題往前移$/,m=>"Move puzzle "+m[1]+" up"],
  [/^移除第 (\d+) 題$/,m=>"Remove puzzle "+m[1]],
  [/^(.+?)・差 ([\d,]+) 分升段$/,(m,t)=>{const rank=t(m[1]);return rank==null?null:rank+" · "+m[2]+" pts to promotion"}],
  [/^對手照段位「(.+)」配 · (.+) · 算段位分$/,(m,t)=>{const rank=t(m[1]),side=t(m[2]);return rank==null||side==null?null:"Matched to "+rank+" · "+side+" · rated"}],
  [/^再顯示 (\d+) 題（還有 (\d+) 題）$/,m=>"Show "+m[1]+" more puzzles ("+m[2]+" remaining)"],
  [/^(你|電腦)翻開了(紅|黑)(.)$/,m=>(m[1]==="你"?"You turned over ":"The computer turned over ")+i18nXsdPc(m[2],m[3])],
  [/^(你|電腦)的(.)走了一格$/,m=>(m[1]==="你"?"Your ":"The computer's ")+i18nXsdPc("",m[2])+" moved one square"],
  [/^(你|電腦)的(.)吃掉了(紅|黑)(.)$/,m=>(m[1]==="你"?"Your ":"The computer's ")+i18nXsdPc("",m[2])+" captured "+i18nXsdPc(m[3],m[4])],
  [/^暗棋棋盤，電腦難度：(新手|一般)$/,m=>"Dark chess board, computer level: "+(m[1]==="新手"?"Beginner":"Normal")],
  [/^紀錄：勝\s*(\d+)・和\s*(\d+)・負\s*(\d+)$/,m=>"Record: "+m[1]+" won \u00b7 "+m[2]+" drawn \u00b7 "+m[3]+" lost"],
  [/^連續\s*(\d+)\s*手沒有吃子、也沒有翻棋。?$/,m=>m[1]+" moves in a row with no capture and no piece turned over."],
  [/^第\s*(\d+)\s*列第\s*(\d+)\s*格，(.*)$/,(m,t)=>"Row "+m[1]+", square "+m[2]+", "+m[3].split("，").filter(Boolean).map(x=>{const q=x.match(/^(紅|黑)(.)$/);return q?i18nXsdPc(q[1],q[2]):x==="可以走到這裡"?"you can move here":x==="可以吃"?"you can capture":x==="選好了"?"selected":t(x)}).join(", ")],   /* 11/14 暗棋（07xsd）動態句 */
  [/^第\s*(\d+)\s*級$/,m=>"Level "+m[1]],
  [/^第\s*(\d+)\s*(手|步)$/,m=>"move "+m[1]],
  [/^(\d+)\s*分$/,m=>m[1]+(m[1]==="1"?" pt":" pts")],
  [/^開始第\s*(\d+)\s*級$/,m=>"Start level "+m[1]],
  [/^入門(\d)$/,m=>"Beginner "+m[1]],
  [/^業(?:餘)?(\d)(?:級)?$/,m=>"Amateur "+m[1]],
  [/^專(\d)(?:-(\d))?$/,m=>"Expert "+m[1]+(m[2]?"-"+m[2]:"")],
  [/^往後算\s*(\d+)\s*步$/,m=>"looks "+m[1]+" moves ahead"],
  [/^往後算\s*(\d+)\s*步，(.+)$/,(m,T)=>{const r=T(m[2]);return r==null?null:"Looks "+m[1]+" moves ahead, "+r}],
  [/^每步想\s*([\d.]+)\s*秒$/,m=>"thinks "+m[1]+" s per move"],
  [/^積分\s*([+\-−±]?\d+)\s*→\s*(\d+)\s*分$/,m=>"Rating "+m[1].replace("−","-")+" → "+m[2]+" pts"],
  [/^再\s*(\d+)\s*分升\s*[「"“]?(.+?)[」"”]?$/,(m,T)=>{const r=T(m[2]);return r==null?null:m[1]+" pts to "+r}],   /* 11/17 測試員 D Z5：段位名外面的「」先被換成引號時，後面的引號沒吃掉（"…Beginner 1\""）→ 兩種引號都認 */
  [/^(升為|降為)\s*(.+)$/,(m,T)=>{const r=T(m[2]);return r==null?null:(m[1]==="升為"?"Promoted to ":"Dropped to ")+r}],
  [/^(\d+)\s*勝\s*(\d+)\s*負\s*(\d+)\s*和$/,m=>m[1]+"W "+m[2]+"L "+m[3]+"D"],
  [/^([紅黑])方(稍好|明顯好|大占上風)$/,m=>(m[1]==="紅"?"Red ":"Black ")+{"稍好":"slightly better","明顯好":"clearly better","大占上風":"much better"}[m[2]]],
  [/^([紅黑])方有殺$/,m=>(m[1]==="紅"?"Red":"Black")+" has a forced mate"],
  [/^([紅黑])方(約領先.+|領先非常多)$/,(m,T)=>{const r=T(m[2]);return r==null?null:(m[1]==="紅"?"Red ":"Black ")+r}],
  [/^約領先\s*(半個兵|([\d.]+)\s*個兵)$/,m=>m[2]?"ahead by about "+m[2]+" pawns":"ahead by about half a pawn"],
  [/^約\s*([\d.]+)\s*個兵$/,m=>"about "+m[1]+" pawns"],
  [/^對手(.+)$/,(m,T)=>{const r=T(m[1].replace(/^[：:]\s*/,""));return r==null?null:"Opponent: "+r}],   /* 11/16：「對手：第 3 級」原本翻成 Opponent: : Level 3 */
  [/^回(.+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Back to "+r}],
  [/^去(.+?)正式上桌$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Go to the "+r+" for rated play"}],
  [/^去(.+?)選難度、打晉級賽$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Go to the "+r+" to pick a level or play ranked"}],
  [/^快速對局用上一盤的難度（(.+?)），不算段位分。想換難度、打晉級賽，請到(.+?)正式上桌。$/,(m,T)=>{const a=T(m[1]),b=T(m[2]);return a==null||b==null?null:"Quick games use the last game's level ("+a+") and don't count toward your rank. To change the level or play ranked, sit down at the "+b+"."}],
  [/^手感不錯！要不要去(.+?)打晉級賽，讓這股氣勢算進段位？$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Nice touch! Why not play a ranked game at the "+r+" and let this momentum count toward your rank?"}],
  [/^要不要去(.+?)挑個剛好的對手，再來一盤？$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Want to find a well-matched opponent at the "+r+" and play again?"}],
  [/^這盤有點可惜。要不要去(.+?)練功房，挑剛好的級數再戰？$/,(m,T)=>{const r=T(m[1]);return r==null?null:"So close. Want to pick the right level in the "+r+" Practice room and try again?"}],
  [/^用\s*(\d+)\s*張悔棋符，退回你的上一步？（現在有\s*(\d+)\s*張）$/,m=>"Use "+m[1]+" undo token to take back your last move? (You have "+m[2]+")"],
  [/^(\d+) 步之內困斃對方：走到對方沒有棋可走，有些變化最後是將死，一樣算過關（對方每步都會用最頑強的應法）$/,m=>"Stalemate the opponent within "+m[1]+" moves: leave them no legal move (in xiangqi this wins); some lines end in checkmate, which also counts (the opponent always plays the most stubborn defense)"],   /* W509（PA004）：困斃題裡有幾支收在將死 */
  [/^(\d+) 步之內(將死|困斃)對方(：走到對方沒有棋可走)?（對方每步都會用最頑強的應法）$/,m=>(m[2]==="困斃"?"Stalemate the opponent within "+m[1]+" moves: leave them no legal move (in xiangqi this wins)":"Checkmate the opponent within "+m[1]+" moves")+" (the opponent always plays the most stubborn defense)"],   /* W160：一盞茶多步題的題目說明（07c cjTask），困斃題不再寫成將死 */
  [/^免費悔棋：退回你的上一步？（(?:這個難度不限次數|這盤還有\s*(\d+)\s*次)）$/,m=>"Free undo: take back your last move? ("+(m[1]?m[1]+" left this game":"unlimited at this difficulty")+")"],
  [/^([紅黑])方\s*([帥將仕士相象傌馬俥車炮砲兵卒])$/,m=>(m[1]==="紅"?"Red ":"Black ")+I18N_PN[I18N_PL[m[2]]]],
  [/^選了([紅黑])([帥將仕士相象傌馬俥車炮砲兵卒])$/,m=>"Selected "+(m[1]==="紅"?"Red ":"Black ")+I18N_PN[I18N_PL[m[2]]]],
  [/^吃([紅黑])方?\s*([帥將仕士相象傌馬俥車炮砲兵卒])$/,m=>"captures "+(m[1]==="紅"?"Red ":"Black ")+I18N_PN[I18N_PL[m[2]]]],
  [/^([一二三四五六七八九])路第([一二三四五六七八九十])排?$/,m=>"file "+I18N_NUM[m[1]]+", rank "+I18N_NUM[m[2]]],
  [/^([一二三四五六七八九])路$/,m=>"file "+I18N_NUM[m[1]]],
  [/^第([一二三四五六七八九十])排$/,m=>"rank "+I18N_NUM[m[1]]],
  [/^可以走\s*(\d+)\s*個位置$/,m=>m[1]+" possible moves"],
  [/^(你|對方|電腦)的時間剩\s*(\d+)\s*(分鐘|秒)$/,m=>({"你":"Your","對方":"Opponent's","電腦":"Computer's"}[m[1]])+" time: "+m[2]+(m[3]==="秒"?" s":" min")+" left"],
  [/^偷看（(\d+)）$/,m=>"Peek ("+m[1]+")"],
  [/^這盤的 (\d+) 次偷看用完了$/,m=>"No peeks left this game ("+m[1]+" used)"],   /* 12/18 PA089：章回盲棋的偷看次數照關卡資料 */
  [/^(\d{1,2})月(\d{1,2})日$/,m=>I18N_MON[(+m[1]-1+12)%12]+" "+(+m[2])],
  [/^約\s*([\d.]+)\s*秒$/,m=>"about "+m[1]+" s"],
  [/^(\d[\d,]*)\s*局$/,m=>m[1]+" games"],
  [/^(\d+)\s*分鐘前更新$/,m=>"updated "+m[1]+" min ago"],
  [/^可邀請\s*(\d+)$/,m=>"Can invite "+m[1]],
  [/^第\s*(\d+)\s*格$/,m=>"Slot "+m[1]],
  [/^約\s*([\d.]+)\s*(MB|KB|GB)$/,m=>"about "+m[1]+" "+m[2]],
  /* 黑洞塔防爽度第一批（07bht-td.js，11/14） */
  [/^第\s*(\d+)\s*關$/,m=>"Stage "+m[1]],
  [/^第\s*(\d+)\s*回$/,m=>"Round "+m[1]],
  [/^星門\s*(\d+)\s*回合後落\s*(\d+)\s*子$/,m=>"Star gate drops "+m[2]+" in "+m[1]+(m[1]==="1"?" round":" rounds")],
  [/^預估\s*[−-]\s*(\d+)$/,m=>"est. −"+m[1]],
  [/^(\d+)\s*靈$/,m=>m[1]+" spirit"],
  [/^(星樞卒將|星樞|齊轍|田飛燕|雷借花|駱躍梅|沈方庭|鐵連城|步越溪)\s*(\d+)／(\d+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" "+m[2]+"/"+m[3]}],
  [/^再點一次「(.+)」放出$/,(m,T)=>{const r=T(m[1]);return "Tap \""+(r==null?m[1]:r)+"\" again to cast"}],
  [/^擒敵\s*[−-]\s*(\d+)$/,m=>"Capture −"+m[1]],
  [/^以弱克強！\s*[−-]\s*(\d+)$/,m=>"Weak beats strong! −"+m[1]],
  [/^破甲貫穿！\s*[−-]\s*(\d+)$/,m=>"Armor pierced! −"+m[1]],
  [/^連環逼宮！\s*[−-]\s*(\d+)$/,m=>"Chain Check! −"+m[1]],
  [/^將軍\s*[−-]\s*(\d+)$/,m=>"Check −"+m[1]],
  [/^防線受壓\s*[−-]\s*(\d+)$/,m=>"Defense under pressure −"+m[1]],
  [/^[−-](\d+)（弱克強）$/,m=>"−"+m[1]+" (weak beats strong)"],
  [/^連續擒子\s*×\s*(\d+)$/,m=>"Capture streak ×"+m[1]],
  [/^([二三四五六七八九十])連斬$/,m=>(I18N_NUM[m[1]]||m[1])+"-capture streak"],
  [/^重開第\s*(\d+)\s*關？$/,m=>"Restart stage "+m[1]+"?"],
  [/^(.)吃(.)：扣星樞\s*(\d+)\s*元氣(，還少一顆咬你的過河子)?$/,m=>{const P=x=>I18N_PN[I18N_PL[x]]||x;return P(m[1])+" takes "+P(m[2])+": −"+m[3]+" Star Pivot vitality"+(m[4]?", and one less piece biting you across the river":"")}],
  [/^靈力夠了，可以放「(.+?)」：(.+)$/,(m,T)=>{const a=T(m[1]),b=T(m[2]);return "Enough spirit to cast \""+(a==null?m[1]:a)+"\""+(b==null?"":": "+b)}],
  [/^星樞預告「(.+?)」：(.+)$/,(m,T)=>{const a=T(m[1]),b=T(m[2]);return "Star Pivot warning \""+(a==null?m[1]:a)+"\""+(b==null?"":": "+b)}],
  /* 黑洞塔防爽度第二批（07bht-td.js、07dgl-stamina.js，11/14）：星塵、天賦層、三星、差一點、高光、急襲、黑洞入口 */
  [/^星塵\s*(\d+)$/,m=>"Stardust "+m[1]],
  [/^第\s*(\d+)\s*層$/,m=>"Tier "+m[1]],
  [/^最佳\s*(\d)\s*星$/,m=>"Best: "+m[1]+(m[1]==="1"?" star":" stars")],
  [/^(\d)\s*星$/,m=>m[1]+(m[1]==="1"?" star":" stars")],
  [/^要\s*(\d+)$/,m=>"need "+m[1]],
  [/^星樞推算\s*(\d+)\s*步$/,m=>"Star Pivot looks "+m[1]+(m[1]==="1"?" move":" moves")+" ahead"],
  [/^星樞元氣\s*(\d+)$/,m=>"Star Pivot vitality "+m[1]],
  [/^先破第\s*(\d+)\s*關$/,m=>"Clear stage "+m[1]+" first"],
  [/^([帥仕相傌俥炮兵將士象馬車砲卒])吃([帥仕相傌俥炮兵將士象馬車砲卒])$/,m=>{const P=x=>I18N_PN[I18N_PL[x]]||x;return P(m[1])+" takes "+P(m[2])}],
  [/^✧ 星陣護體：第一顆子被擒，回\s*(\d+)\s*靈力$/,m=>"✧ Star Ward: first piece lost, +"+m[1]+" spirit"],
  [/^星陣護體\s*\+(\d+)\s*靈$/,m=>"Star Ward +"+m[1]+" spirit"],
  [/^差一點！被擒別超過 2 顆，就能三星，額外\s*\+(\d+)\s*星塵$/,m=>"So close! Lose no more than 2 pieces for 3 stars: +"+m[1]+" more stardust"],
  [/^差一點！被擒別超過 2 顆、再少\s*(\d+)\s*回合，就能三星，額外\s*\+(\d+)\s*星塵$/,m=>"So close! Lose no more than 2 pieces and finish "+m[1]+(m[1]==="1"?" round":" rounds")+" faster for 3 stars: +"+m[2]+" more stardust"],
  [/^過關：吃光卒（還剩\s*(\d+)\s*顆）$/,m=>"Clear: capture every pawn ("+m[1]+" left)"],
  [/^過關：擋下援軍（還有\s*(\d+)\s*波）、清光入侵卒（場上\s*(\d+)\s*顆）$/,m=>"Clear: hold off the reinforcements ("+m[1]+(m[1]==="1"?" wave":" waves")+" left) and clear the invaders ("+m[2]+" on board)"],
  [/^序章 ([ABC][1-3])$/,m=>"Prologue "+m[1]],
  [/^差一點！星樞只剩\s*(\d+)\s*元氣，打光就過關$/,m=>"So close! The Star Pivot has only "+m[1]+" vitality left - knock it out to clear the stage"],
  [/^差一點！再少\s*(\d+)\s*回合就三星，額外\s*\+(\d+)\s*星塵$/,m=>"So close! "+m[1]+(m[1]==="1"?" round":" rounds")+" faster for 3 stars: +"+m[2]+" more stardust"],
  [/^星淵急襲・(.+?)——星樞元氣\s*(\d+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Abyss Raid · "+r+" - Star Pivot vitality "+m[2]}],
  [/^天賦全部重置，退回\s*(\d+)\s*星塵$/,m=>"All talents reset: "+m[1]+" stardust refunded"],
  [/^在星槎上歇息：大約\s*(\d+)\s*分鐘回到\s*(\d+)，就能再下船$/,m=>"Resting on the Star Raft: about "+m[1]+" min to get back to "+m[2]+", then you can go ashore again"],   /* 11/16 體力統一：數字照陪你走那一位的尺，不再是固定的 15、30 */
  [/^在星槎上歇息，回到\s*(\d+)\s*就能再下船。?$/,m=>"Resting on the Star Raft; at "+m[1]+" you can go ashore again."],
  [/^定軌力回到\s*(\d+)，可以下船了。?$/,m=>"Orbit stamina is back to "+m[1]+": you can go ashore."],
  [/^定軌力耗盡：在星槎上歇到\s*(\d+)\s*才能再下船$/,m=>"Orbit stamina spent: rest on the Star Raft until "+m[1]+" before going ashore"],
  [/^定軌力\s*(\d+)／(\d+)：在星槎上歇到\s*(\d+)\s*才能再下船$/,m=>"Orbit stamina "+m[1]+"/"+m[2]+": rest on the Star Raft until "+m[3]+" before going ashore"],
  [/^定軌力用完了，黑洞入口先關著：在星槎歇到\s*(\d+)\s*再來$/,m=>"Orbit stamina is used up, so the black hole entrance is closed: rest on the Star Raft until "+m[1]+", then come back"],
  [/^今天靠黑洞回的定軌力已經滿\s*(\d+)\s*了$/,m=>"You've already regained the daily maximum of "+m[1]+" orbit stamina from the black hole today"],
  /* 主線「星槎遠征令」、首頁「下一步」、任務卡、札記、星夜茶話會（07mnq、07mnf、07t，評比第 17、18 輪 B5） */
  [/^下一步・(.+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Next: "+r}],
  [/^第([一二三四五六七八九十]{1,3})章$/,m=>{const n=i18nCnNum(m[1]);return n?"Chapter "+n:null}],
  [/^第([一二三四五六七八九十]{1,3})章即將開放$/,m=>{const n=i18nCnNum(m[1]);return n?"Chapter "+n+" coming soon":null}],
  /* 12/07 英文漏翻盤查（iMac Claude 1）：石桌往事書架、星槎長篇目錄、資料庫比賽對局、今日殘局、擂台、珍品身世、出題、首頁存檔列 */
  [/^第([一二三四五六七八九十]{1,3})卷・(.+)$/,(m,T)=>{const n=i18nCnNum(m[1]),r=T(m[2]);return n&&r!=null?"Scroll "+n+" · "+r:null}],
  [/^(\d+)／(\d+) 子$/,m=>m[1]+"/"+m[2]+" pieces"],
  [/^(.+)・收子 (\d+)／(\d+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" · Pieces "+m[2]+"/"+m[3]}],
  [/^第([一二三四五六七八九十]{1,3})章 (.+?) (.+?)，約 ([\d.]+) 千字 ›$/,(m,T)=>{const n=i18nCnNum(m[1]),r=T(m[3]);return n&&r!=null?"Chapter "+n+": "+I18N_NM0+m[2]+I18N_NM1+" "+r+", about "+Math.round(+m[4]*1000).toLocaleString("en-US")+" characters ›":null}],
  /* 回目標題是故事正文，英文版只把「第X回／第X章」換成 Chapter N，標題留中文（開發者 12/07 選單「只翻成 Chapter N，標題留中文」）；標題用 I18N_NM0／NM1 包著，不算「還剩中文」 */
  [/^第([一二三四五六七八九十]{1,3})([回章])[　 ]+(.+?)(\s*🔖)?$/,m=>{const n=i18nCnNum(m[1]);return n?"Chapter "+n+": "+I18N_NM0+m[3]+I18N_NM1+(m[4]||""):null}],
  [/^([一二三四五六七八九十]{1,3}) 第\1回 (.+)$/,m=>{const n=i18nCnNum(m[1]);return n?n+" Chapter "+n+": "+I18N_NM0+m[2]+I18N_NM1:null}],
  [/^(.+?)・約 ([\d.]+) 千字$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" · about "+Math.round(+m[2]*1000).toLocaleString("en-US")+" characters"}],
  [/^比賽對局 (\d{4})–(\d{4})$/,m=>"Tournament games "+m[1]+"–"+m[2]],
  [/^(.+?)殘局・(\d+)／(\d+) 題$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" endgames · "+m[2]+"/"+m[3]}],
  [/^(秦|漢|三國|魏晉|南北朝|隋|唐|五代|宋|元|明|清|船艙)殘局$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" endgames"}],
  [/^(.+?)擂主$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" arena champion"}],
  [/^贏了點亮(.+?)印的擂台邊。$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Win to light up the Arena side of the "+r+" seal."}],   /* 12/21 文字盤查第二批：擂主卡蓋章說明 22→11 字 */
  [/^勾選後贏且做到，多一顆 ⭐(（已經有了）)?。$/,m=>"Tick it, then win and meet it: +1 ⭐"+(m[1]?" (already earned)":"")+"."],   /* 12/21 文字盤查第二批；原本那句帶「（已經有了）」時英文對不上 */
  [/^跟(.+?)的家鄉、身世有關的 7 件珍品；集齊解鎖一張插畫。$/,(m,T)=>{const r=T(m[1]);return "7 treasures tied to "+(r!=null&&!I18N_CJK.test(r)?r:I18N_NM0+m[1]+I18N_NM1)+"'s home and past; collect all to unlock an illustration."}],
  [/^(\d+)\s*[／/]\s*(\d+)\s*・\s*插畫已解鎖$/,m=>m[1]+"/"+m[2]+" · illustration unlocked"],
  [/^七件都找到了，點開看(.+?)的插畫。$/,(m,T)=>{const r=T(m[1]);return "All seven found. Tap to see "+(r!=null&&!I18N_CJK.test(r)?r:I18N_NM0+m[1]+I18N_NM1)+"'s illustration."}],
  [/^石桌上的紅子：(\d+)／7$/,m=>"Red pieces on the stone table: "+m[1]+"/7"],
  [/^古譜〈(.+)〉$/,(m,T)=>{const r=T(m[1]);return "Old manual: "+(r!=null&&!I18N_CJK.test(r)?r:I18N_NM0+m[1]+I18N_NM1)}],
  [/^(.+?) · ([A-Za-z][\w .'-]*)$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" · "+m[2]}],
  [/^🧩 朋友出的題・(紅先|黑先) (\d+) 步殺$/,m=>"🧩 Friend's puzzle · "+(m[1]==="紅先"?"Red":"Black")+" to move, mate in "+m[2]],
  /* 12/07 第二輪：彈窗、選單、讀屏名稱裡的數字句 */
  [/^(體力|靈力|攻擊力|防禦力) (\d+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" "+m[2]}],
  [/^(\d+)／(\d+) 站$/,m=>m[1]+"/"+m[2]+" stops"],
  [/^解過 (\d+)／(\d+)$/,m=>"Solved "+m[1]+"/"+m[2]],
  [/^(\d+) 子$/,m=>m[1]+(m[1]==="1"?" piece":" pieces")],
  [/^雲河尋訪錄 (\d+)／(\d+)$/,m=>"Cloud River visits "+m[1]+"/"+m[2]],
  [/^(\d+) \/ (\d+) 修為（累積 (\d+)）$/,m=>m[1]+" / "+m[2]+" XP (total "+m[3]+")"],
  [/^(.+?)的本命修行$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+"'s signature training"}],
  [/^(.+?)（你在這裡）$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" (you are here)"}],
  [/^(\d+)／(\d+)・(.+)$/,(m,T)=>{const r=T(m[3]);return r==null?null:m[1]+"/"+m[2]+" · "+r}],
  [/^地圖是(.+?)・約前 (\d+) 年的疆域$/,(m,T)=>{const r=T(m[1]);return r==null?null:"The map shows "+r+" territory, around "+m[2]+" BC"}],
  [/^(\d{1,2}\/\d{1,2})・一口、一盞、一壺，約 (\d+)～(\d+) 分鐘$/,m=>m[1]+" · a sip, a cup, a pot, about "+m[2]+"–"+m[3]+" min"],
  [/^六位集滿，送全遊戲只有一件的「(.+)」。$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Find all six to receive the one-of-a-kind \""+r+"\"."}],
  [/^🎁 掉落 (.+)！（對局時按「🎒 寶物」使用）$/,(m,T)=>{const r=m[1].split("、").map(x=>T(x));return r.some(x=>x==null)?null:"🎁 Dropped: "+r.join(", ")+"! (tap \"🎒 Items\" during a game to use)"}],
  [/^(.+?)（這一格還是淡墨的，多收幾件珍品就會變成彩色。）$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" (This slot is still in pale ink; collect more treasures to bring it into color.)"}],
  /* 12/07 W63 Duo 英文截圖：石桌往事書籤卡「🔖 讀到第一回」（07-legend.js 用 CNUM 組回數）英文外掛字典只有「石桌往事讀到第一回」整句，書籤卡這句還是中文。回目標題是故事正文，照舊不翻 */
  /* 12/08 W360：千秋印名稱（07i2-seal sealNm＝朝代名＋「印」，船艙＝船艙印），英文介面寫成「Qin seal」 */
  [/^(.{1,4}朝|船艙)印$/,(m,T)=>{const r=T(m[1]);return r==null||I18N_CJK.test(r)?null:r.replace(/ dynasty$/,"")+" seal"}],
  [/^讀到第([一二三四五六七八九十]{1,3})回$/,m=>{const n=i18nCnNum(m[1]);return n?"Bookmark: Chapter "+n:null}],
  [/^開往(.+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Heading to "+r}],
  [/^(.+?)陪你走了$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" is traveling with you now"}],   /* 11/17 07pty 加入卡按「帶她出門」的提示（駱躍梅陪你走了） */
  [/^(.+?)現在跟著你$/,(m,T)=>{const r=T(m[1]);return r==null?null:r+" is with you now"}],   /* 11/18「帶誰出門」改叫「隨行」：卡冊、加入卡按「設為隨行」的提示（駱躍梅現在跟著你） */
  [/^本命棋子「(.)」跟著首頁的隨行夥伴（現在是(.{1,8})）。$/,(m,T)=>{const L=I18N_PL[m[1]],r=T(m[2]);return L&&r!=null?"Your signature piece, the "+I18N_PN[L]+", goes with your companion on the home screen (now "+r+").":null}],   /* 11/18 05-settings 那句改「隨行」 */
  [/^停靠(.+?)後開放$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Opens after docking at "+r}],
  [/^星槎停靠(.+?)，這一章就開放$/,(m,T)=>{const r=T(m[1]);return r==null?null:"This chapter opens once the Star Raft docks at "+r}],
  [/^星槎停到(.+?)，收下遠征補給$/,(m,T)=>{const r=T(m[1]);return r==null?null:"The Star Raft reached "+r+"; received expedition supplies"}],
  [/^看完(第一場|最後一場)?「(.+)」$/,(m,T)=>{const r=T(m[2]);return r==null?null:"Watched "+(m[1]==="第一場"?"the first scene ":m[1]?"the last scene ":"")+"\""+r+"\""}],
  [/^(\d{1,2})月(\d{1,2})日\s+(\d{1,2}:\d\d)$/,m=>I18N_MON[(+m[1]-1+12)%12]+" "+(+m[2])+", "+m[3]],
  [/^航線亮了\s*(\d+)／(\d+)\s*盞$/,m=>"Route lanterns lit: "+m[1]+"/"+m[2]],
  [/^航線亮燈\s*(\d+)／(\d+)$/,m=>"Route lanterns: "+m[1]+"/"+m[2]],
  [/^配樂\s*(\d+)\s*首$/,m=>m[1]+(m[1]==="1"?" track":" tracks")],
  [/^([一-龥]+)的配樂$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Music of the "+r}],
  [/^提示棋\s*×\s*(\d+)$/,m=>"Hint tokens ×"+m[1]],
  [/^提示棋\s*(\d+)\s*顆$/,m=>m[1]+(m[1]==="1"?" hint token":" hint tokens")],
  [/^提示棋\s*\+(\d+)$/,m=>"Hint tokens +"+m[1]],
  [/^看你的本命棋子「([帥將仕士相象傌馬俥車炮砲兵卒])」$/,m=>"Look at your life piece, the "+I18N_PN[I18N_PL[m[1]]]],
  [/^《千秋棋話》(.*)$/,(m,T)=>{if(!m[1])return"Qianqiu Chess Tales";const r=T(m[1]);return r==null?null:"Qianqiu Chess Tales · "+r}],
  [/^殘譜\s*(\d+)／(\d+)\s*行$/,m=>"Broken manual: "+m[1]+"/"+m[2]+" lines"],
  [/^(\d+)\s*分鐘$/,m=>m[1]+" min"],
  [/^約\s*(\d+)\s*分鐘$/,m=>"about "+m[1]+" min"],
  [/^答對\s*(\d+)\s*題$/,m=>m[1]+" correct"],
  [/^修為\s*\+(\d+)$/,m=>"XP +"+m[1]],
  [/^修為升到\s*Lv\s*(\d+)！$/,m=>"XP up to Lv "+m[1]+"!"],   /* 11/15 對戰後的角色成長（07grw-growth.js） */
  /* 所有頁面共用的頂欄（開發者 11/14 選定）：登船天數、官階、修為、時辰鐘的讀螢幕標籤 */
  [/^第\s*(\d+)\s*天$/,m=>"Day "+m[1]],
  [/^船上第\s*(\d+)\s*天$/,m=>"Day "+m[1]+" aboard"],
  [/^修為\s*Lv\s*(\d+)$/,m=>"XP Lv "+m[1]],
  [/^([一二三四五六七八九])品官$/,m=>"Rank "+I18N_NUM[m[1]]+" official"],
  [/^現在是(.時)（[^，]+，\s*\d+\s*點到\s*\d+\s*點）(?:，節氣(.+?))?。點了看船齡和十二時辰$/,(m,T)=>{const h=T(m[1]),t=m[2]?T(m[2]):"";return h==null||t==null?null:"It's now "+h+(t?", solar term: "+t:"")+". Tap for the raft's age and the twelve double-hours"}],
  [/^看船齡和今天的時間：(.+)$/,(m,T)=>{const r=T(m[1]);return r==null?null:"Raft age and today's time: "+r}],
  [/^已收\s*(\d+)(?:／(\d+))?(?:\s+(.+))?$/,(m,T)=>{const u=m[3]?T(m[3]):"";return u==null?null:"Collected "+m[1]+(m[2]?"/"+m[2]:"")+(u?" "+u:"")}],
  [/^下載開局要用的棋盤和棋子\s*(\d+)%$/,m=>"Downloading the boards and pieces you need to start "+m[1]+"%"],
  [/^還有 (\d+) 個檔在背景下載（約 (\d+) MB）$/,m=>m[1]+" files still downloading in the background (about "+m[2]+" MB)"],
  [/^省流量中：還有 (\d+) 個檔暫停下載（約 (\d+) MB）$/,m=>"Data saver on: "+m[1]+" files paused (about "+m[2]+" MB)"],   /* W261 帳號登入 */
  [/^已用 (Apple|Google) 登入$/,m=>"Signed in with "+m[1]],
  [/^上次同步：([0-9\/\-:., APMapm]+)$/,m=>"Last sync: "+m[1]],
  [/^上次同步失敗：([0-9\/\-:., APMapm]+)（(?:代碼 (\d+)|連不上伺服器)）$/,m=>"Last sync failed: "+m[1]+" ("+(m[2]?"code "+m[2]:"couldn't reach the server")+")"],   /* 12/08 帳號區同步失敗原因 */
  [/^沒有同步成功（代碼 (\d+)），等一下再試$/,m=>"Sync didn't work (code "+m[1]+"); try again later"],
  [/^故事第 (\d+) 回$/,m=>"Story chapter "+m[1]],
  [/^修為 Lv (\d+)$/,m=>"XP Lv "+m[1]]
];
/* 中文數字（一～九十九）或阿拉伯數字（含全形）→ 數字 */
function i18nCnNum(s){s=String(s==null?"":s).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));if(/^\d+$/.test(s))return+s;
  if(s.length===1)return I18N_NUM[s]||null;const m=s.match(/^([一二三四五六七八九])?十([一二三四五六七八九])?$/);return m?(m[1]?I18N_NUM[m[1]]:1)*10+(m[2]?I18N_NUM[m[2]]:0):null}
/* 中文記譜（core.js notate 的格式：炮二平五、馬8進7、前炮平五、後車進1）→ { wxf, say }；不是記譜回 null。
   WXF：字母＋原來那一路＋動作（+ 進、- 退、. 平）＋目的路數或步數；同一路兩顆同樣的子，不寫原來那一路，改在字母前面加 +（前）、-（後）、=（中），例如 +C.5、-R+1 */
const I18N_MV=/^([前中後一二三四五六七八九1-9１-９]?)([帥將仕士相象傌馬俥車炮砲包兵卒])([一二三四五六七八九1-9１-９]?)([進退平])([一二三四五六七八九1-9１-９])$/;
function i18nMove(cn){const m=String(cn==null?"":cn).trim().match(I18N_MV);if(!m)return null;const[,pre,pc,fl,act,dst]=m;if(!pre&&!fl)return null;
  const L=I18N_PL[pc],d=i18nCnNum(dst),op={"進":"+","退":"-","平":"."}[act],tag={"前":"+","中":"=","後":"-"};let head,who;
  /* 12/12 玩法盤查 G7：兩條直線各有好幾個兵時 core 寫「前兵六進一」（前後＋路數），英文照樣翻：+P6+1、Front Pawn 6 */
  if(pre&&fl){const n=i18nCnNum(fl);head=(tag[pre]||i18nCnNum(pre))+L+n;who=(tag[pre]?{"前":"Front ","中":"Middle ","後":"Rear "}[pre]+I18N_PN[L]:I18N_PN[L]+" no. "+i18nCnNum(pre))+" on file "+n}
  else if(fl){head=L+i18nCnNum(fl);who=I18N_PN[L]+" "+i18nCnNum(fl)}else if(tag[pre]){head=tag[pre]+L;who={"前":"Front ","中":"Middle ","後":"Rear "}[pre]+I18N_PN[L]}
  else{const n=i18nCnNum(pre);head=n+L;who=I18N_PN[L]+" no. "+n}
  const step=act!=="平"&&"RCPK".includes(L),verb=act==="平"?"traverses to ":act==="進"?(step?"advances ":"advances to "):(step?"retreats ":"retreats to ");
  return{wxf:head+op+d,say:who+" "+verb+d}}
function i18nWxf(cn){const r=i18nMove(cn);return r?r.wxf:null}
/* 中文標點 → 英文 */
const I18N_SEP=/(，|、|；|・|：|。|！|？|（|）|「|」|…|～)/;
const I18N_SEPEN={"，":", ","、":", ","；":"; ","・":" · ","：":": ","。":". ","！":"! ","？":"? ","（":" (","）":") ","「":" \"","」":"\" ","…":"…","～":"-"};
function i18nTidy(s){return String(s).replace(/\s+/g," ").replace(/ +([,.;:!?)…])/g,"$1").replace(/\( +/g,"(").replace(/" +"/g,"\" \"").trim()}
/* ChatGPT 11/14: story English; source dialogue and identifiers remain authoritative. */
const I18N_STORY_EN={
  "阿轍": "A-Zhe",
  "燕子": "Yanzi",
  "花兒": "Hua'er",
  "小梅": "Xiaomei",
  "庭哥": "Ting",
  "城子": "Chengzi",
  "溪兒": "Xi'er",
  "老伯": "Old man",
  "軍爺": "Guard",
  "父親": "Father",
  "小阿轍": "Young A-Zhe",
  "坡腳的老伯拉不動車，車軸也快撐不住了。": "The old man at the foot of the slope cannot move his cart. Its axle is close to breaking.",
  "跟阿轍一起穩住木車，幫大家把路讓出來。": "Help A-Zhe steady the cart and clear the way for everyone.",
  "去看木車": "Look at the cart",
  "看路的人": "Reading the Road",
  "沒有……我爹的車不在這裡。": "No... Dad's cart isn't here.",
  "你看一眼就認得？": "You can tell just by looking?",
  "車轅有道舊疤。遠遠也不會認錯。": "There's an old scar on the shaft. I'd know it from a long way off.",
  "輪印": "Wheel tracks",
  "我爹看輪印，就知道車裝得重不重。": "Dad can tell how heavy a cart is just from its tracks.",
  "坡腳傳來木頭細細的裂聲。": "A faint crack comes from the wood at the foot of the slope.",
  "等一下。那輛車的聲音不對。": "Wait. That cart doesn't sound right.",
  "木量尺": "Wooden measuring stick",
  "這裡的車過得去，別處來的也得過得去。我爹說的。": "If our cart can get through, other people's carts should too. That's what Dad says.",
  "查查路上的輪印。": "Look at the wheel tracks.",
  "越拉越陷": "Pulling It Deeper",
  "日頭落下以前，這幾袋都得送到。別堵著後頭的人。": "These sacks must be delivered before sunset. Don't hold up the carts behind you.",
  "我再拉一下……": "I'll give it another pull...",
  "拉直些。路就在前面，往哪裡拐？": "Pull straight. The road's right ahead. Why turn aside?",
  "……拉直。走直。": "...Pull straight. Go straight.",
  "肩背一緊": "His shoulders tense.",
  "旁邊那塊地乾，為什麼不走那裡？": "The ground over there is dry. Why not go that way?",
  "車輪": "Cart wheel",
  "輪子陷在泥裡，一拉又滑回去。": "The wheel is stuck in the mud. Each pull just sends it sliding back.",
  "土袋": "Sacks of earth",
  "土袋全擠在歪的那一邊，車太重。": "All the sacks have shifted to the leaning side. The cart is too heavy.",
  "車軸": "Axle",
  "軸頭裂了一道，再壓就斷。": "The end of the axle is cracked. More weight will snap it.",
  "想好了，叫老伯": "Ready: call the old man",
  "先看清楚：車輪、土袋、車軸。": "Look closely at the wheel, the sacks, and the axle.",
  "要老伯先怎麼做？": "What should the old man do first?",
  "繼續拉": "Keep pulling",
  "輪子動了一下，又陷回泥裡。車身更歪了。": "The wheel turns a little, then sinks back into the mud. The cart leans farther.",
  "停！先別拉！": "Stop! Don't pull yet!",
  "先鋪板": "Lay boards first",
  "車還太重，板子塞不進輪子底下。": "The cart's still too heavy. I can't get a board under the wheel.",
  "這車沉得像頭牛，先卸幾袋吧！": "This cart's as heavy as an ox! Let's unload a few sacks.",
  "先卸重": "Unload some weight",
  "先別拉，車要倒了。軸頭裂了，再壓下去車斷在這裡。": "Don't pull! The cart's tipping. The axle is cracked. Keep forcing it and it'll break right here.",
  "先卸幾袋，後頭的人才過得來。": "Unload a few sacks first, so the carts behind can get through.",
  "我會看輪子": "I Know Wheels",
  "你會修？": "Can you fix it?",
  "我……我沒自己補過這麼重的車。": "I... I've never repaired a cart this heavy on my own.",
  "停頓，看向老伯": "He pauses and looks at the old man.",
  "裂軸": "Cracked axle",
  "我會看輪子。裂的地方得請老伯幫忙。": "I know wheels. I'll need your help with the crack.",
  "先穩住。我來看看裂到哪裡。": "Steady it first. Let me see how far it's split.",
  "快點。": "Hurry.",
  "看一眼排隊的車": "He glances at the waiting carts.",
  "腰牌": "Waist token",
  "阿轍腰上的腰牌，輪紋裡卡著泥。他沒去擦。": "Mud is caught in the wheel pattern on A-Zhe's token. He leaves it there.",
  "請老伯看看裂軸。阿轍腰上的腰牌也可以看。": "Ask the old man to check the axle. You can also look at A-Zhe's waist token.",
  "大家各做一點": "Everyone Lends a Hand",
  "城子先用肩膀抵住車輪，車身不再往下滑。": "Chengzi braces the wheel with his shoulder. The cart stops sliding.",
  "我抵著，你們慢慢來。": "I've got it. Take your time.",
  "先商量怎麼移車：照你想的順序點三件事，再按「開始」。": "Plan the move: tap the three tasks in order, then tap Start.",
  "合力移車": "Move the cart together",
  "卸下土袋": "Unload the sacks",
  "泥邊鋪木板": "Lay boards beside the mud",
  "車還是太重，輪子往泥裡又沉了一點。": "The cart is still too heavy. The wheel sinks a little deeper.",
  "不行，再拉軸頭就斷了！": "No! Another pull and the axle will snap!",
  "唔，塞不進去！輪子陷得太深了。": "Ugh, it won't fit! The wheel's sunk too deep.",
  "我來搭把手，先卸幾袋土！": "I'll help. Let's unload a few sacks of earth first!",
  "又滑回來了。泥地撐不住。": "It's sliding back. The mud won't hold.",
  "快，墊上木板，輪子才踩得住！": "Quick, lay the boards! Give the wheel something firm.",
  "卸下來的土，我幫忙送，別全堆在腳邊。": "I'll carry the earth away. Don't pile it around our feet.",
  "筐口我扶著。": "I'll hold the basket.",
  "放這裡？好，你們慢慢卸。": "Here? All right. Unload it slowly.",
  "溪兒、花兒把土袋一袋袋卸下，車身輕了。": "Xi'er and Hua'er lift off the sacks one by one, lightening the cart.",
  "小梅在泥邊鋪好木板。": "Xiaomei lays boards beside the mud.",
  "燕子收起地上的繩頭，庭哥在坡邊指出空處。": "Yanzi gathers the loose rope. Ting points out a clear space by the slope.",
  "可不能叫人說，我把好好的車弄壞了。": "I can't have people saying I broke a perfectly good cart.",
  "先顧車。": "Let's see to the cart first.",
  "想說又停住": "He starts to speak, then stops.",
  "缺個楔子。": "We need a wedge.",
  "父親教的結": "The Knot Dad Taught Me",
  "削平木楔、綁好繩結": "Trim the wedge and tie the rope",
  "阿轍手上的木楔，有一邊削偏了。": "One side of A-Zhe's wooden wedge is uneven.",
  "木楔削平，敲進軸頭。": "The wedge is trimmed smooth and tapped into the axle.",
  "阿轍把繩子繞了三圈，打了個結。": "A-Zhe winds the rope three times and ties a knot.",
  "城子抵住輪子，大家合力一推——": "Chengzi braces the wheel. Everyone pushes together...",
  "車輪壓上木板，停到了乾地上。": "The wheel rolls onto the boards. The cart comes to rest on dry ground.",
  "你爹也是做這個的？": "Does your dad do this too?",
  "趕糧車。": "He drives a grain cart.",
  "難怪。這個結有人教過。": "Thought so. Someone taught you that knot.",
  "回去叫你爹看看，這楔子削得還成。": "Show your dad when you get home. That's a decent wedge you've made.",
  "……嗯。": "...Mm.",
  "低頭摸了摸腰牌": "He looks down and touches his token.",
  "那天為什麼轉彎": "Why He Turned That Day",
  "還有地方疼？": "Does anything still hurt?",
  "我一直怪他，為什麼偏要走那條路。": "I kept blaming him for taking that road.",
  "那個雨夜": "That Rainy Night",
  "爹，官糧不送了嗎？": "Dad, aren't we delivering the government grain?",
  "先送你去看病。": "I'm taking you to a doctor first.",
  "伸手探了探他的額頭": "He reaches out to feel his son's forehead.",
  "他知道會誤期。": "He knew he'd be late.",
  "……還是先顧我。": "...He still put me first.",
  "阿轍擦掉腰牌輪紋裡的泥。": "A-Zhe wipes the mud from the wheel pattern on his token.",
  "爹沒有走歪路。": "Dad wasn't taking the wrong road.",
  "剛才那輛車，越急著拉，陷得越深。": "The harder we rushed to pull that cart, the deeper it sank.",
  "阿轍哥，剛才怎麼停了那麼久？": "A-Zhe, why did you stop for so long just now?",
  "還沒看明白。總得再看看。": "I hadn't figured it out yet. I needed another look.",
  "一起看路": "Look at the Road Together",
  "窗外，老伯扶著車到了窄處，招手請後頭的人稍等。": "Outside, the old man reaches a narrow stretch with his cart and waves for those behind to wait.",
  "等回去，我想讓爹看看這個結。": "When we get back, I want Dad to see this knot.",
  "阿轍，下回你要是看見路堵住了，先叫我。": "A-Zhe, next time you see a blocked road, call me first.",
  "叫妳做什麼？": "What for?",
  "一起看啊。你以為彎路隨便拐就能走？": "To look together! You think just any detour will do?",
  "這一次，先笑的人是阿轍。": "This time, A-Zhe is the first to smile.",
  "先看清楚，再決定怎麼走。": "Look carefully, then choose your way.",
  "再試這盤棋": "Try this puzzle again",
  "……睡不著，就看一會兒棋。一會兒就好。": "...Can't sleep. Just looking at some chess. Only for a little while.",
  "這一站走了好幾天了。先放下那題，看點別的。": "We've been at this stop for days. Leave that puzzle for a bit. Try something else.",
  "這麼晚還醒著？我沏了一壺淡茶，不濃，喝了好睡。": "Still awake this late? I've made some weak tea. Nothing too strong to keep you up.",
  "這一站卡了好幾天了吧？先別想那題，喝口茶，玩點別的。": "Stuck here for days? Put that puzzle aside. Have some tea and try something else.",
  "{名}也睡不著？那我們小聲玩一局，就一局！": "Can't sleep either, {名}? Let's play quietly. Just one game!",
  "那題好難對不對？我也解不出來！先玩點別的嘛！": "That puzzle's hard, right? I can't solve it either! Let's try something else!",
  "嘿嘿，我也還醒著！星星好亮，來玩個小的嘛。": "Hehe, I'm still up too! Look at all those stars. Let's play something quick.",
  "前面堵住了？那就先拐個彎，玩點別的呀！": "Road blocked? Take a little detour. Let's play something else!",
  "{名}也還沒睡？城子說夜裡不該熬著……那，只玩一會兒。": "You're still awake too, {名}? Chengzi says we shouldn't stay up... Well, just for a little while.",
  "我想了幾天也沒想通。不如先換個題目，讓眼睛歇一歇。": "I've thought about it for days and still don't understand. Let's try another puzzle and rest our eyes.",
  "……一會兒。然後去睡。": "...A little while. Then bed.",
  "……卡住了。先歇。": "...Stuck. Take a break.",
  "睡不著喔？我數星星，{你}數棋子，誰先數完誰先睡！": "Can't sleep? I'll count stars, {你} count pieces. Whoever finishes first goes to bed!",
  "那題先放著，又不會跑掉啦！我們玩個快的！": "Leave that puzzle for now. It won't run away! Let's play a quick one!",
  "睡飽了，路才走得直。去睡吧。": "A good night's sleep keeps you on the right road. Off to bed.",
  "歇夠了，再回去看那題，路就看得清。": "Rest first. You'll see the way through that puzzle more clearly.",
  "好了，茶也喝完了。去睡吧，明天的棋，明天再下。": "Well, the tea's gone. Off to bed. Tomorrow's chess can wait until tomorrow.",
  "歇一歇再看，那題就沒那麼難了。": "Take a break, then look again. It may not seem so hard.",
  "呵——我都打呵欠了。{名}快去睡！": "Ahh... Even I'm yawning. Get some sleep, {名}!",
  "好啦，玩夠了！那題明天一定解得開！": "All right, that's enough for now! We'll solve that puzzle tomorrow!",
  "星星也要睡覺啦，{名}也去睡嘛。": "Even the stars need sleep. You too, {名}.",
  "繞一圈回來，說不定就看見路了呀。": "After a little detour, you might spot the way through.",
  "城子說得對，夜深了。明日再見。": "Chengzi's right. It's late. See you tomorrow.",
  "換個時候再看，也許就懂了。不必急。": "Try again another time. You may understand it then. No hurry.",
  "去睡。": "Go to sleep.",
  "……先歇。明天再看。": "...Rest first. Look again tomorrow.",
  "睡吧睡吧，明天我跑腿叫{你}起床！": "Sleep, sleep! I'll run over and wake {你} tomorrow!",
  "歇夠了再一步一步來，不急不急！": "Once you've rested, we'll take it step by step. No rush!",
  "楚河渡口，星槎醒了。": "At the Chu River ferry, the Star Raft awakens.",
  "說書人：今日，渡第一條河。": "Storyteller: Today, we cross our first river.",
  "棋路，原來就是水路。": "A path through the board is a path through the water.",
  "遠方河面，墨色翻湧。": "Far downriver, dark ink churns across the water.",
  "墨石封河，先替星槎開路！": "Ink-dark rocks block the river. Clear a passage for the Star Raft!",
  "河口通了，星槎出發！": "The river is clear. The Star Raft sets sail!",
  "渡口，已在身後。": "The ferry landing fades behind us.",
  "河圖光點，落入棋盤。": "Lights from the River Chart settle onto the board.",
  "收下這枚古典之印。": "Accept the Classical Seal.",
  "遠方城樓，等著下一盤棋。": "Beyond the distant city walls, another game awaits.",
  "齊轍：爹的車，會在這條路上嗎？": "Qi Zhe: Could Dad's cart be somewhere on this road?",
  "坡腳的車，輪子陷進泥裡。": "At the foot of the slope, a cart wheel sinks into the mud.",
  "小吏：日頭落下前，全送到！": "Clerk: Deliver it all before sunset!",
  "「大道不走，偏要走歪路。」": "\"You left the main road to take that crooked path.\"",
  "齊轍：先別拉！車要倒了！": "Qi Zhe: Don't pull! The cart's tipping!",
  "等回去，和爹一起看路。": "When I get home, Dad and I will look at the road together.",
  "小梅：下回路堵了，先叫我。": "Xiaomei: Next time the road's blocked, call me first.",
  "收下這枚秦之印。": "Accept the Qin Seal.",
  "說書人的手，慢慢移開。": "The storyteller slowly lifts his hand.",
  "刻痕，亮回一小段。": "Another short stretch of the carving glows.",
  "補上一行。": "Another line is restored.",
  "解開一盤，刻痕亮一段。": "Solve a position, and another stretch of the carving lights up.",
  "這一行，早已補上。": "This line has already been restored.",
  "這一行，還空著。": "This line is still blank.",
  "下次，自己補上它。": "Next time, fill it in yourself.",
  "燕子姊姊": "Yanzi",
  "方庭": "Fangting",
  "客官，夜深了。老朽點一盞燈，陪你們看一分鐘的棋，看完就去歇著。": "It's late, young guests. I'll light a lamp. One minute of chess together, then off to rest.",
  "客官，同一題盯久了，眼睛會累。換一分鐘的小題，鬆鬆眼。": "Staring at the same puzzle tires your eyes, young guests. Try a different little puzzle for a minute.",
  "攥緊的手，慢慢鬆開。": "His clenched hand slowly opens.",
  "刻痕，又亮回一段。": "Another stretch of the carving lights up.",
  "缺槽，仍舊空著。": "The recess is still empty.",
  "好眼力！": "Sharp eyes!",
  "看得仔細，就是好棋。": "Good chess starts with a careful look.",
  "說書人：「燈芯結了一朵燈花——老一輩說，這是好兆頭。」": "Storyteller: \"The wick has flowered. The old folk say it's a good omen.\"",
  /* 11/16 七星加入過場（m/07pjc-joincut.js）：三張的字幕、加入那句（PTY_SAY）、過場標籤 */
  "七星加入過場": "A companion joins",
  "雨後溪水漲了，她守著小爐，說什麼也不肯走。": "After the rain the stream has risen; she keeps watch by her little stove and won't leave.",
  "監工說她是逃役的小工，可是她要把東西送過河。": "The overseer calls her a runaway laborer, but she has something to carry across the river.",
  "遠處戰鼓像打雷，她捂著耳朵大叫。": "Distant war drums rumble like thunder, and she covers her ears and screams.",
  "赤壁火光連天，軍漢把他們當成了北邊的探子。": "The fires of Red Cliff light up the sky, and the soldiers take them for spies from the north.",
  "沙暴快來了，驛卒卻把她扣了下來。": "A sandstorm is coming, and the post guards are holding her.",
  "一起解開了這盤棋。": "Together, you solved the puzzle.",
  "我找不到回去的路……星槎真的會停靠元朝？那我跟你們走。": "I can't find my way back… Will the Star Raft really stop at the Yuan? Then I'll come with you.",
  "我想看看九宮外面。": "I want to see what's outside the palace.",
  "那我跟著。": "Then I'm coming too.",
  "下一站就是瓜步……我跟你們走。": "The next stop is Guabu… I'll come with you.",
  "看棋不收錢？那……我想知道這半塊布，是從哪裡來的。": "Watching chess is free? Then… I want to know where this half of a cloth came from.",
  "下一站就是臨安……我跟你們回去。": "The next stop is Lin'an… I'll go back with you."
};
function i18nStoryText(text,lang){
  text=String(text==null?"":text);
  const language=lang||(typeof i18nLang==="function"?i18nLang():"tw");
  if(language!=="en")return text;
  if(Object.prototype.hasOwnProperty.call(I18N_STORY_EN,text))return I18N_STORY_EN[text];
  return i18nText(text)||text;
}
function i18nStoryData(value,lang){
  const language=lang||(typeof i18nLang==="function"?i18nLang():"tw");
  if(language!=="en")return value;
  if(typeof value==="string")return i18nStoryText(value,"en");
  if(Array.isArray(value))return value.map(item=>i18nStoryData(item,"en"));
  if(value&&typeof value==="object"){
    return Object.fromEntries(Object.entries(value).map(([key,item])=>
      [key,key==="seal"?item:i18nStoryData(item,"en")]));
  }
  return value;
}
const I18N_CACHE=new Map();
/* 12/23：補漏用的句型和字典，排在最後（內建、外掛字典、小帥的閒聊都翻不出才用），原本就有英文的句子一個字都不會變。
   I18N_WAIT＝外掛字典還在下載：先不補，等它載完（或載不到）再補，免得先換成補漏的寫法、之後換不回外掛字典的。
   I18N_LATEQ＝便宜的先行判斷：沒有數字、也沒有這幾個字的句子一定補不到，不必再跑一輪 */
const I18N_LATE=[],I18N_LATEX=Object.create(null);var I18N_WAIT=0;
const I18N_LATEQ=/\d|不能丟|的電腦・|最好的一步|第.+回|續[一二三四五六七八九十]|下一場：|先打下「|他走了「|路過|不一定在了|這裡換成了|真實的.天|四時風物匣|裁判看盤|這一段重來|用錯了子|這一步|錯在哪一步|覆盤|散佚手稿|沒下完/;
/* 翻一句：翻得完整回英文；沒有中文回 null（不用換）；還剩中文也回 null（不換） */
function i18nText(s){s=String(s==null?"":s);if(!I18N_CJK.test(s)||(s.length>600&&!Object.prototype.hasOwnProperty.call(I18N_EN,s)))return null;if(I18N_CACHE.has(s))return I18N_CACHE.get(s);
  let r=i18nCore(s.trim(),0,false);if((r==null||I18N_CJK.test(r))&&I18N_EXN)r=i18nCore(s.trim(),0,true);if(r!=null&&I18N_CJK.test(r.replace(I18N_NMRE,"")))r=null;if(r==null){if(typeof i18nBotLook==="function"&&I18N_BOT)r=i18nBotLook(s,x=>i18nText(x))/* 12/10：小帥的閒聊（07i18nb-bot.js）最後才查 */;if(r==null&&!I18N_WAIT&&I18N_LATEQ.test(s)){r=i18nCore(s.trim(),0,2);if(r!=null&&I18N_CJK.test(r.replace(I18N_NMRE,"")))r=null;if(r!=null)r=r.replace(/[]/g,"")}}else r=r.replace(/[]/g,"");if(I18N_CACHE.size>4000)I18N_CACHE.clear();I18N_CACHE.set(s,r);return r}
/* x＝可以用外掛字典（i18nText 第二輪才開）：內建翻得出的一律照內建，外掛只補翻不出的 */
function i18nCore(s,depth,x){if(x===2&&I18N_LATEX[s])return I18N_LATEX[s];   /* 補漏輪：整句有現成的先用，不先拆句（「✔ 對，就是這一步」拆開會變成「✔ vs. , …」） */
  const r=i18nCore1(s,depth,x);if(r!=null||x!==2||depth>10)return r;
  for(const[re,fn]of I18N_LATE){const m=s.match(re);if(m){const y=fn(m,z=>i18nCore(String(z).trim(),depth+1,x));if(y!=null)return y}}return null}
function i18nCore1(s,depth,x){if(!s)return"";if(!I18N_CJK.test(s))return s;if(depth>10)return null;
  if(Object.prototype.hasOwnProperty.call(I18N_STORY_EN,s))return I18N_STORY_EN[s];
  if(Object.prototype.hasOwnProperty.call(I18N_EN,s))return I18N_EN[s];if(x&&Object.prototype.hasOwnProperty.call(I18N_EX,s))return I18N_EX[s];
  for(const L of x?[I18N_PAT,I18N_PATX]:[I18N_PAT])for(const[re,fn]of L){const m=s.match(re);if(m){const r=fn(m,y=>i18nCore(String(y).trim(),depth+1,x));if(r!=null)return r}}
  /* 前後的圖示、符號（♟ ⚔ 👉 › ！…）留著，中間那段去翻 */
  const pm=s.match(/^([^\p{L}\p{N}「（(]*)([\s\S]*?)([^\p{L}\p{N}」）)]*)$/u);
  if(pm&&(pm[1]||pm[3])&&pm[2]){const P=/[！？。，、；：・…～]/g,head=pm[1].replace(P,x=>I18N_SEPEN[x].trim()+" ").replace(/[《〈》〉]/g,"\""),k2=pm[2]+pm[3];
    if(pm[1]&&Object.prototype.hasOwnProperty.call(I18N_EN,k2))return(head+I18N_EN[k2]).trim();if(pm[1]&&x&&Object.prototype.hasOwnProperty.call(I18N_EX,k2))return(head+I18N_EX[k2]).trim();   /* 第 15 輪：前面有圖示、字典的鍵帶句尾標點（「📴 目前沒有網路。…影響。」）也查得到 */
    const c=i18nCore(pm[2],depth+1,x);if(c==null)return null;const tail=pm[3].replace(P,x=>I18N_SEPEN[x].trimEnd()).replace(/[《〈》〉]/g,"\"");   /* 11/16：書名號換英文雙引號 */return(head+c+tail).trim()}
  const wm=s.match(/^（([^（）]+)）$/);if(wm){const c=i18nCore(wm[1].trim(),depth+1,x);return c==null?null:"("+c+")"}   /* 整句包在全形括號裡：括號裡整段先查字典，不在頓號處切開 */
  const mv=i18nMove(s);if(mv)return mv.wxf;
  const parts=s.split(I18N_SEP);if(parts.length<2)return null;let out="";
  for(const p of parts){if(!p)continue;if(Object.prototype.hasOwnProperty.call(I18N_SEPEN,p)){out+=I18N_SEPEN[p];continue}const c=i18nCore(p.trim(),depth+1,x);if(c==null)return null;out+=c}
  return i18nTidy(out)}
/* 保留前後空白的一行（文字節點用） */
function i18nLine(v){const m=String(v).match(/^(\s*)([\s\S]*?)(\s*)$/);const t=i18nText(m[2]);return t==null?null:m[1]+t+m[3]}
/* 讀螢幕：棋子、格子、每一步的英文念法（11b-a11y.js 的 axmPcName／axmCellLabel／axmMoveLine 同樣的參數） */
function i18nPcName(p){if(!p)return"";const r=p===p.toUpperCase();const L={K:"K",A:"A",B:"E",N:"H",R:"R",C:"C",P:"P"}[p.toUpperCase()];return(r?"Red ":"Black ")+(I18N_PN[L]||"piece")}
function i18nCellLabel(p,k){const f="file "+(9-k%9),r="rank "+(10-(k/9|0));return p?i18nPcName(p)+", "+f+", "+r:f+", "+r+", empty"}
function i18nMoveLine(o){o=o||{};const mine=o.me&&o.side===o.me;let who=o.side==="r"?"Red":"Black";if(o.me)who=mine?"You":(o.opp?(i18nCore(String(o.opp),0,true)||"Opponent"):"Opponent");
  if(I18N_CJK.test(who))who="Opponent";const mv=i18nMove(o.cn);let s=who+": "+(mv?mv.say:(i18nText(o.cn)||String(o.cn||"")));
  if(o.cap)s+=", captures "+i18nPcName(o.cap);if(o.mate)s+=", checkmate";else if(o.check)s+=", check";if(o.me&&!mine&&!o.mate&&!o.over)s+="; your move";return s}
/* 數字與日期：英文用 en-US，繁中用 zh-Hant-TW（沒有 Intl 時退回原樣） */
function i18nNum(n,lang){try{return new Intl.NumberFormat(lang==="en"?"en-US":"zh-Hant-TW").format(n)}catch(e){return String(n)}}
function i18nDate(d,lang){d=d instanceof Date?d:new Date(d);if(isNaN(d))return"";if(lang==="en")return I18N_MON[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();
  return d.getFullYear()+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+String(d.getDate()).padStart(2,"0")}
/* 11/16 開發者「英文版本不齊全」＋選單：介面補字放外掛字典 data/i18n-en.json（正本 xiangqi-db/i18n-en.json），選 English 才下載，中文玩家不多抓。
   格式 {en:{中文:英文}, pat:[[正規式字串, 英文樣板, 群組型態]]}：樣板裡 $1…$9 代入群組；群組型態第 i 個字元管第 i 組：t＝要翻（翻不出整句不換）、n＝人名、其他＝原樣。
   人名（選單「角色、機器人翻，真人照原樣」）：字典有就用英文，沒有就留原文；留下的人名用 I18N_NM0／I18N_NM1 包著，i18nText 檢查「還剩中文」時不算它，最後拿掉記號。 */
const I18N_NM0="",I18N_NM1="",I18N_NMRE=/[^]*/g;
var I18N_EX={},I18N_PATX=[],I18N_EXN=0;   /* 外掛字典與句型（var：i18nText 第一輪不碰，載入順序不怕） */
function i18nExtPat(src,tpl,ty){const re=new RegExp(src);ty=String(ty||"");
  return[re,(m,t)=>{let bad=false;const out=String(tpl).replace(/\$(\d)/g,(x,d)=>{const g=m[+d]==null?"":String(m[+d]),k=ty[d-1];
    if(k==="t"){const r=t(g);if(r==null){bad=true;return""}return r}
    if(k==="p"){const L=Object.prototype.hasOwnProperty.call(I18N_PL,g)?I18N_PL[g]:null;if(!L){bad=true;return""}return I18N_PN[L]}   /* 11/17 第 26 輪 W2：p＝棋子名（帥將仕士相象傌馬俥車炮砲兵卒 → General／Advisor…；不是棋子名整句不算）。舊版 App 不認得 p 就照抄中文、整句翻不出，跟沒加一樣 */
    if(k==="n"){const r=I18N_CJK.test(g)?t(g):g;if(r!=null&&!I18N_CJK.test(r))return r;if(g.length>12||/[\s，、；：。！？（）「」・…]/.test(g)){bad=true;return""}return I18N_NM0+g+I18N_NM1}return g});   /* 人名留原文只限 12 字內、沒有標點空白（不然整段翻不出的中文會被當人名放過） */return bad?null:out}]}
function i18nExtMerge(o){if(!o||typeof o!=="object")return 0;let n=0;
  if(o.en)for(const k of Object.keys(o.en))if(!I18N_GUARD.includes(k)&&!Object.prototype.hasOwnProperty.call(I18N_EN,k)&&typeof o.en[k]==="string"){I18N_EX[k]=o.en[k];n++}
  if(Array.isArray(o.pat))for(const p of o.pat){try{I18N_PATX.push(i18nExtPat(p[0],p[1],p[2]));n++}catch(e){}}
  I18N_EXN+=n;I18N_CACHE.clear();return n}
/* 11/18 七星串門子改版（07j-visit.js「你去下一盤，我在旁邊看」：hi 問候、ask 邀約、yes 答應、no 婉拒、wait、thx 完成；h 本命子提示）：
   {名}＝來訪者叫隨行那位的叫法（人名照字典翻）、{你}＝你／妳；內建，不靠外掛字典 */
const I18N_V7=[
  ["{名}，我來了。今天不趕路，看{你}下棋。","$1, I'm here. No traveling today. I'll watch you play."],
  ["去下一盤吧。我站在{你}旁邊看——俥有直路的時候，我提一句。","Go play a game. I'll stand beside you and watch. When the Chariot has a straight road, I'll say so."],
  ["好。我站這裡，看得清楚。","Good. I'll stand here. I can see clearly."],
  ["嗯，那下次。路還在。","Mm, next time then. The road will still be there."],
  ["還沒下完？不急，我在旁邊看。","Not finished yet? No rush. I'm watching beside you."],
  ["下完了。{你}的路走得直，好。","Done. You walked a straight road. Good."],
  ["{名}，這一步，讓俥直直走出去。","$1, this move: send the Chariot straight out."],
  ["路通了。俥，可以走。","The road is open. The Chariot can go."],
  ["{名}，茶沏好了。今天我不忙，陪{你}坐一會兒。","$1, the tea is ready. I'm not busy today, so I'll sit with you a while."],
  ["去下一盤吧，我在旁邊替{你}看著家。相該動的時候，我小聲說一句。","Go play a game. I'll sit beside you and keep an eye on home. When the Elephant should move, I'll say so quietly."],
  ["好，我搬張小凳子，坐{你}旁邊。","All right, I'll bring a little stool and sit beside you."],
  ["沒關係，累了就先歇著。茶我給{你}溫著。","That's fine. Rest if you're tired. I'll keep your tea warm."],
  ["慢慢下，我還在旁邊看著。","Take your time. I'm still watching beside you."],
  ["下完了呀。家顧得好，棋就穩。謝謝{你}讓我看。","All done. Look after home, and the game stays steady. Thank you for letting me watch."],
  ["{名}，相動一動，先把家顧好。","$1, move the Elephant. Look after home first."],
  ["這步讓相走，家顧穩了，再往前。","Let the Elephant move this time. Keep home steady, then go forward."],
  ["{名}！我來了！今天不放煙火，來看{你}下棋！","$1! I'm here! No fireworks today. I came to watch you play!"],
  ["去下一盤！我在旁邊看，炮該響的時候，我喊{你}！","Go play a game! I'll watch beside you, and when the Cannon should fire, I'll shout!"],
  ["好！我站{你}後面，不吵——盡量不吵！","Yes! I'll stand behind you and keep quiet. I'll try to, anyway!"],
  ["下次！下次一定要讓我看！","Next time! Next time you have to let me watch!"],
  ["還沒下完？快去快去，我等著看！","Not done yet? Go on, go on, I'm waiting to watch!"],
  ["下完啦？好！這一盤我看得過癮，這一聲是{你}的！","Done? Great! That game was a blast to watch. This bang is for you!"],
  ["{名}，炮！這一步，看準了再放！","$1, the Cannon! This move. Aim well, then fire!"],
  ["炮架好了——這一下響得了！","The Cannon is set. This one will go off!"],
  ["{名}！我跑來的！今天想看{你}下棋！","$1! I ran all the way here! I want to watch you play today!"],
  ["去下一盤嘛！我在旁邊看，馬該拐彎的時候，我跟{你}說！","Go play a game! I'll watch beside you, and when the Horse should turn, I'll tell you!"],
  ["好耶！我坐旁邊，不亂動！","Yay! I'll sit beside you and keep still!"],
  ["唔……那下次要叫我喔。","Mm... then call me next time, okay?"],
  ["還沒下完呀？我還在旁邊等{你}！","Not done yet? I'm still waiting beside you!"],
  ["下完啦！我看到馬跳得好漂亮！我就說繞路也到得了！","Done! I saw the Horse jump so nicely! I told you the long way gets there too!"],
  ["{名}，馬可以拐個彎，跳這一步看看！","$1, the Horse can turn the corner. Try this jump!"],
  ["嘿嘿，這步讓馬跳出去，繞路也到得了！","Hehe, let the Horse jump out this time. The long way gets there too!"],
  ["{名}，勞{你}停一停。今天我不問棋，只想在旁邊看{你}下。","$1, may I trouble you to pause a moment? I won't ask about chess today. I'd just like to watch you play."],
  ["去下一盤吧。我在旁邊看，帥該挪一步的時候，我提一句。","Go play a game. I'll watch beside you, and when the General should shift a step, I'll mention it."],
  ["好。我坐{你}旁邊，不搶{你}的棋。","Good. I'll sit beside you and won't take over your game."],
  ["也好，改天再看。","That's fine. I'll watch another day."],
  ["還在下？不必急，我看著。","Still playing? No need to hurry. I'm watching."],
  ["下完了。坐得穩，看得遠……多謝{你}讓我看這一盤。","It's over. Sit steady, see far... Thank you for letting me watch this game."],
  ["{名}，帥也能挪一步，換個位置看看。","$1, the General can move a step too. See it from another square."],
  ["勞{你}看看帥——這時候，它自己走一步最好。","Please look at the General. Right now, its own step is best."],
  ["{名}。……我來看{你}下棋。","$1. ...I came to watch you play."],
  ["去下一盤。我在旁邊看。仕該動，我說。","Go play a game. I'll watch beside you. When the Advisor should move, I'll say."],
  ["嗯。我站旁邊。","Mm. I'll stand beside you."],
  ["那下次。","Next time, then."],
  ["下完再說。","Finish the game first."],
  ["嗯。守得住。{你}下得好。","Mm. You held. You played well."],
  ["這步該讓仕動一動，守住了再說。","This move, let the Advisor shift. Hold first, then see."],
  ["{名}，仕。……就這步。","$1. The Advisor. ...This move."],
  ["{名}！我一溜就到啦！今天不跑腿，來看{你}下棋！","$1! I zipped right over! No errands today. I came to watch you play!"],
  ["去下一盤吧！我在旁邊看，兵該走的時候，我就喊一聲！","Go play a game! I'll watch beside you, and when the Soldier should move, I'll give a shout!"],
  ["好！我蹲{你}旁邊看！","Okay! I'll crouch beside you and watch!"],
  ["好啦，那我先去跑腿，下回再看！","Okay, I'll go run errands then. I'll watch next time!"],
  ["還沒下完？我先在旁邊等著！","Not done yet? I'll wait right here beside you!"],
  ["下完啦？兵一步一步，也走到了！這個我記著！","Done? Step by step, the Soldier got there too! I'll remember this one!"],
  ["{名}，兵——就是這一顆！","$1, the Soldier. This one!"],
  ["這步讓兵走！一步一步，也走得到！","Move the Soldier this time! Step by step, it gets there!"]];
function i18nV7Pat(z,e){const src="^"+z.replace(/[.*+?^$()|[\]\\]/g,"\\$&").replace("{名}","([^\\s，。！？「」・：（）]{1,6})").replace(/\{你\}/g,"(?:你|妳)")+"$";return i18nExtPat(src,e,z.includes("{名}")?"n":"")}
for(const[z,e]of I18N_V7)I18N_PAT.push(i18nV7Pat(z,e));
/* 本命子提示泡泡、答應／婉拒的小提示：「城子：「嗯。我站旁邊。」」、讀螢幕「城子：這步…」 */
I18N_PAT.push([/^([^\s，。！？「」・：（）]{1,6})：「(.+)」$/,(m,T)=>{const a=T(m[1]),b=T(m[2]);return a==null||b==null?null:a+": \""+b+"\""}],
  [/^「([^「」]+)」$/,(m,T)=>{const b=T(m[1]);return b==null?null:"\""+b+"\""}],   /* 串門子視窗整句包在「」裡 */
  [/^(他們|他|她)的招式黑洞裡就能帶；在「雲河七星」卡冊可以換隨行的人，也可以分星輝給(他們|他|她)。$/,m=>({"他":"His","她":"Her","他們":"Their"})[m[1]]+" skills come along in the Black Hole. In the Cloud River Seven Stars album you can change your companion, or give Starshine to "+({"他":"him","她":"her","他們":"them"})[m[2]]+"."]);   /* 07pty 加入卡下面那行 */
Object.assign(I18N_EN,{"電腦棋手還不能下":"The computer opponent can't play yet",   /* 11/18 第 33 輪：02-shell coiWarn（網頁版沒有多執行緒模式） */
  "電腦棋手需要瀏覽器的「多執行緒模式」才能下棋，這次沒有開成功（背景的 Service Worker 沒有裝好）。請重新整理這一頁；還是不行，請換用最新版的 Chrome、Safari 或 Edge 再打開。":"The computer opponent needs the browser's multi-threaded mode, which didn't start this time (the background Service Worker didn't install). Please refresh this page. If that doesn't help, open the app in the latest Chrome, Safari or Edge.",
  "現在照樣能用：同桌對弈、殘局、古譜與大師對局、測驗、線上對弈。":"You can still use: two players on one device, endgame puzzles, classic manuals and master games, quizzes, and online play.","重新整理":"Refresh","星樞思考中…":"Star Pivot is thinking…","🔊 打開聲音":"🔊 Sound on","🔇 關掉聲音":"🔇 Sound off","這一戰用不到寶物":"No items are needed in this battle",   /* 11/18 黑洞第一戰滿版（07bh bhxFullSync／bhxFullMenu） */"電腦棋手沒有啟動成功，請把 App 完全關掉再重新開啟":"The computer opponent didn't start. Please fully close the app and open it again",   /* 11/18 src/local.js 原生 App 沒有多執行緒時的備用句 */
  "設為隨行":"Set as companion","隨行中":"Your companion","隨行":"Companion",
  "下棋、解題、黑洞過關得到的修為，一半自動分給隊上每一位，另一半變成星輝，由你分給想練的人。黑洞裡全隊已學會的招都會帶上場；「隨行」是首頁上跟著你的那一位；來串門子的人也會找他說話。":"Half of the XP you earn from games, puzzles and Black Hole stages goes to everyone on the team automatically; the other half becomes Starshine for you to give to whoever you want to train. In the Black Hole, every skill your team has learned comes along. Your \"companion\" is the one who follows you on the home screen; visitors talk to them too."});
Object.assign(I18N_EN,{"強敵關":"Elite stage",   /* 12/02 W174：星門圍城強敵關的開局吐司（m/07bhg-elite.js 強敵屬性的 say，前面的 ⚔ 照圖示規則留著） */
  "強敵關：強將——敵方棋子等級 +3":"Elite stage: Veteran Foes (enemy pieces are 3 levels higher)","強敵關：伏兵——敵方開局多一隻車":"Elite stage: Ambush (the enemy starts with an extra chariot)",
  "強敵關：伏兵——敵方開局多一隻馬":"Elite stage: Ambush (the enemy starts with an extra horse)","強敵關：伏兵——敵方開局多一隻砲":"Elite stage: Ambush (the enemy starts with an extra cannon)",
  "強敵關：急援——星門援軍每波提早 1 回合":"Elite stage: Rapid Reinforcements (every star gate wave arrives 1 round earlier)","強敵關：鐵壁——敵方將帥體力 ×1.5":"Elite stage: Iron Wall (the enemy general has 1.5 times the health)"});
/* 12/03 W254：原生 App 電腦棋手啟動失敗（02-shell.js NATIVE_OLDWV 那段的視窗、吐司，以及 XQEngine 退回的錯誤訊息被 local.js／toast 顯示時），iOS、Android 兩種說法；網址不是 App 內建頁面（NWV_SITE）、WebView 夠新卻沒隔離（NWV_FAIL）也一起。「知道了」原本就有 */
Object.assign(I18N_EN,{"電腦棋手沒有啟動成功":"The computer opponent didn't start","電腦棋手需要更新手機元件":"The computer opponent needs a phone update",
  "電腦棋手沒有啟動成功，請把 App 完全關掉再重新開啟；若一直失敗，請更新 iOS 或聯絡我們":"The computer opponent didn't start. Please fully close the app and open it again. If it keeps failing, update iOS or contact us",
  "這支手機的 Android System WebView 版本太舊，電腦棋手無法運作；請到 Play 商店更新「Android System WebView」或「Chrome」":"This phone's Android System WebView is too old for the computer opponent to run; update \"Android System WebView\" or \"Chrome\" in the Play Store",
  "電腦棋手沒有啟動成功，請把 App 完全關掉再重新開啟；若一直失敗，請聯絡我們":"The computer opponent didn't start. Please fully close the app and open it again. If it keeps failing, contact us",
  "這個網址不是 App 內建的頁面（例如 PR 預覽站），App 只替內建頁面開多執行緒，電腦棋手在這裡不能用；要驗電腦棋手請用 Chrome 開這個網址":"This address isn't one of the app's built-in pages (for example, a PR preview site). The app only turns on multi-threading for its built-in pages, so the computer opponent can't play here. To test the computer opponent, open this address in Chrome",
  "聯絡方式在設定房間「🔒 系統・隱私・家長」的「📮 聯絡與支援」。":"You can find how to reach us in Settings room \"🔒 System · Privacy · Parents\" under \"📮 Contact and support\".",
  "更新好以後，把 App 完全關掉再打開就能用。":"After updating, fully close the app and open it again to play.",
  "現在照樣能用：同桌對弈（兩人在這支手機輪流下）、殘局、古譜與大師對局、測驗、線上對弈；挑戰電腦先改用備用的簡易棋手陪你下（棋力比較弱）。":"You can still use: pass and play (two players take turns on this phone), endgame puzzles, classic manuals and master games, quizzes, and online play. Against the computer, a simpler backup opponent plays you for now (it's weaker).",
  "要等電腦棋手啟動成功才能用：完整棋力的電腦棋手、擂台、棋局分析與提示。":"Available once the computer opponent starts: the full-strength computer opponent, the arena, game analysis and hints.",
  "要等更新才能用：完整棋力的電腦棋手、擂台、棋局分析與提示。":"Available after the update: the full-strength computer opponent, the arena, game analysis and hints.",
  "目前的 WebView 版本":"Current WebView version","這個版本不再跳出":"Don't show again for this version"});
Object.assign(I18N_EN,{"開局樹":"Opening tree","開局樹・比較走法":"Opening tree: compare moves","展開成樹":"Grow a tree",   /* 12/03 W321 開局樹（m/10e-otree.js 樹頁；入口在 10d-coach.js 局面還原、10-db.js 分析底單） */
  "輪到紅方走":"Red to move","輪到黑方走":"Black to move","走到哪裡":"Path so far","分數是電腦算的參考，差不多的走法都可以下":"The scores are the computer's estimate; moves that score about the same are all fine to play",
  "點一種走法，看對方怎麼應":"Tap a move to see how the opponent can answer","再往下請按「從這裡和電腦下」或「開檢討頁」":"To go deeper, tap \"Play the computer from here\" or \"Open review\"",
  "從這裡和電腦下":"Play the computer from here","開檢討頁":"Open review","重新分析（算久一點）":"Analyze again (think longer)","詳細":"Details","翻轉":"Flip","⇅ 翻轉":"⇅ Flip",
  "紅方被將死了":"Red is checkmated","黑方被將死了":"Black is checkmated","紅方無子可動（困斃）":"Red has no legal move (stalemate)","黑方無子可動（困斃）":"Black has no legal move (stalemate)",
  "電腦思考中…（約 1.5 秒）":"The computer is thinking… (about 1.5 seconds)","電腦沒有給出走法，請按「重新分析」。":"The computer gave no moves. Please tap \"Analyze again\".",
  "這個局面讀不懂，或不合規則。先到「♟ 局面還原」擺一個局面。":"This position can't be read or breaks the rules. Set one up in \"♟ Set up position\" first.","去局面還原":"Go to Set up position"});
/* 12/12 英文盤查（正式站英文模式掃 59 個畫面）：zh.js 修好以後還剩的漏翻。
   千秋大百科《雲河七星》卡的說明（07i-codex.js）、特級大師畫像長廊的圖說（07y6-gmmap.js 的 alt）；
   渡口主人頭上的讀屏名稱（07q-buddy.js「阿轍：她闖禍了，點她聽她說」）；星槎第一站的【本站目標】、石桌的歸位之兆——這兩句的粗體標題跟後半句分在不同節點，
   整句翻不出時 i18nHalf 會讓粗體留中文，所以整句給句型。名字翻不出時照人名規則留原文（I18N_NM0／I18N_NM1） */
Object.assign(I18N_EN,{"雲河七星的長篇故事，每一站一章，最後還有一章終章；在星槎每站或船艙書架都能讀。":"The long story of the Cloud River Seven Stars: one chapter for each stop, plus a finale. Read it at any Star Raft stop or on the cabin bookshelf.",
  "書閣二樓的畫像長廊":"Portrait Gallery on the second floor of the Library Pavilion","崇文書閣二樓的畫像長廊":"Portrait Gallery on the second floor of the Chongwen Library"});
{const nm=(T,s)=>{const a=T(s);return a!=null&&!I18N_CJK.test(a)?a:I18N_NM0+s+I18N_NM1};
  I18N_PAT.push([/^([^\s，。！？「」・：（）]{1,6})：她闖禍了，點她聽她說$/,(m,T)=>nm(T,m[1])+": She's in trouble. Tap to hear her out"],
    [/^([^\s，。！？「」・：（）]{1,6})：她在等你$/,(m,T)=>nm(T,m[1])+": She's waiting for you"],
    [/^【本站目標】翻開([^「」]{1,6})的《棋話》，看一頁棋理（(\d+)\/(\d+)）$/,(m,T)=>"【Goals at this stop】 Open the Chess Tales of "+nm(T,m[1])+" and read one page of theory ("+m[2]+"/"+m[3]+")"],
    [/^歸位之兆\s*石桌上的紅子：(\d+)／(\d+)$/,m=>"Signs of Return: red pieces on the stone table: "+m[1]+"/"+m[2]],
    [/^去解今天的 #(\d+)$/,m=>"Solve today's #"+m[1]])}   /* 每日一題（07dq-daily.js）日期不對時的按鈕；外掛字典有同一句，內建也放一份，字典沒到也是英文 */
/* 挑戰電腦頂欄分頁鈕（08b-cpugame.js .cpu-seg，data-i18n="cpu.segFree"）：「Practice room」在 320、375、390 寬折兩行，鈕上改短的 Practice；
   園子按鈕：十州門派那一盤的「到園子裡下一盤」（08b cgL 英文本來就有，這裡補字典給其他地方用）、3D 園子的「▦ 平面棋盤」鈕與讀屏名稱。
   「從這步重下」「▶ 接著下」「回園子」內建字典本來就有，不重複放 */
Object.assign(I18N_KEY,{"cpu.segFree":"Practice"});
/* 每日一題做過的那天，按鈕列（07dq-daily.js .cj-row）的「再解一次（不改成績）」：逐段翻成 Solve again (result unchanged) 在 320 寬要 283px、列內只有 270px，折兩行 → 整句給短的 */
if(typeof REAR12_EN!=="undefined")Object.assign(I18N_EN,REAR12_EN,{"先打下任何 3 場，殿後才會開":"Take any 3 battles to open Rearguard"});   /* 殿後 12 場（07g8-rear12.js） */
Object.assign(I18N_EN,{"再解一次（不改成績）":"Replay (score kept)"});
Object.assign(I18N_EN,{"到園子裡下一盤":"A game in the garden",
  "平面棋盤":"2D board","換成平面棋盤：棋子比較大、比較好點":"Switch to the 2D board: bigger pieces, easier to tap"});   /* 3D 園子左下「▦ 平面棋盤」鈕（06-cpu.js .pk2d）；跟外掛字典同一句 */
/* 12/12 版面閘門帶英文外掛字典量到：320 寬結果視窗這兩顆主要鈕（不准折）英文要 240、226px，鈕內只有 216、212px，折成兩行。
   內建字典比外掛字典優先（i18nExtMerge 跳過 I18N_EN 已有的鍵），在這裡放短一點的英文 */
Object.assign(I18N_EN,{"⚔ 再下一盤（同一位）":"⚔ Rematch","🧠 練一題同樣的棋理 ›":"🧠 Practice this idea ›","‹ 回門派":"‹ Back to the school"});   /* 回門派：園子結果視窗回不到具名門派時的預設，外掛字典沒有 */
/* 12/12 iPad 實機英文模式：3D 園子（src/park3d.js）的地圖提示 MH 沒翻——序局將死後小帥的「咦？這圓石台底下好像畫著什麼？」、剛進園子的「〇〇到〇〇有多遠？」、
   電腦想棋時星樞／幻影棋客的話、第一次拉遠的朱印標籤「原來我們在這裡・〇〇」（只有外掛字典有一部分，外掛沒載到就整段中文）。
   修一處查全部：同檔其他掛在畫面（DOM，不是畫布）上的字也補——進場操作提示、疆域開關與圖例、擂台過場、棋距、望遠鏡提示、疊子選單、點不準提示、＋－鈕讀屏名稱、黑洞巨盤視角選單。
   跟外掛字典有的同一句照外掛的英文；城市名給「到」「原來我們在這裡」兩個句型代入。畫布上的對話泡泡（bubbleTex）照舊不翻 */
Object.assign(I18N_EN,{"邯鄲":"Handan","許昌":"Xuchang","平城":"Pingcheng","大興":"Daxing","江都":"Jiangdu","開封":"Kaifeng","杭州":"Hangzhou","南京":"Nanjing","北京":"Beijing","江寧":"Jiangning",
  "小帥：「咦？這圓石台底下好像畫著什麼？」":"Xiao Shuai: \"Huh? Is something drawn under this round stone table?\"","一直按「－」看看":"Keep tapping \"－\" and see",
  "按「－」看地圖":"Tap \"－\" to see the map",
  "星樞：「此步……容我再算一遍。」":"Star Pivot: \"This move... let me recalculate.\"","按右下角「－」，退遠看整盤星盤":"Tap \"－\" (bottom right) to zoom out over the star board",
  "幻影棋客：「此步容我深思，你先退一步賞景？」":"Phantom Player: \"Let me ponder. Step back and enjoy the view?\"","按右下角「－」，到天上看看天下大勢":"Tap \"－\" (bottom right) to view the realm from the sky",
  "點棋子走棋・點物件看介紹・拖曳轉頭・兩指縮放":"Tap a piece to move · Tap an object for info · Drag to look around · Pinch to zoom",
  "最鼎盛時的疆域":"Territory at its height","疆域：開":"Territory: on","疆域：關":"Territory: off","陣法：開":"Array: on","陣法：關":"Array: off","千秋石桌・北斗陣眼":"Qianqiu stone table · Big Dipper Array",
  "北斗七星（開陽、搖光要等千秋歸位才亮）":"Big Dipper (Kaiyang and Yaoguang light up after the Qianqiu Return)","西漢（約前 60 年）":"Western Han (c. 60 BCE)","西域都護府（前 60 年設）":"Protectorate of the Western Regions (est. 60 BCE)",
  "南朝宋（約 449 年）":"Liu Song (c. 449 CE)","唐的都護府（羈縻地區）":"Tang protectorates (loosely ruled)","南方各國（十國）":"Southern states (Ten Kingdoms)","明的羈縻衛所":"Ming frontier garrisons (loosely ruled)",
  "擂台開擂":"The Arena Opens","擂主登台中":"The champion is taking the stage","棋距":"Spacing",
  "望遠鏡：兩指或＋放大（最多 40 倍），拖曳轉方向":"Spyglass: pinch or ＋ to zoom (up to 40×), drag to turn","回到棋盤視角":"Back to the board view",
  "這裡疊了幾顆子，選一顆":"Several pieces are stacked here. Pick one","選哪顆？":"Which one?","兩個位置一樣近，請點準一點":"Two spots are equally close. Tap more precisely",
  "放大":"Zoom in","縮小":"Zoom out",
  "🌌 全盤":"🌌 Full board","🏔 低角度":"🏔 Low angle","🪞 側看上下鏡像":"🪞 Mirror side","🔄 棋盤背面":"🔄 Underside","🔭 從底下仰望":"🔭 Look up","✨ 星空俯瞰":"✨ Star view","🕳 望向黑洞":"🕳 Black hole","🧍 主帥近景":"🧍 General"});
I18N_PAT.push([/^([^\s，。！？「」・：（）到]{2,3})到([^\s，。！？「」・：（）]{2,3})有多遠？$/,(m,T)=>{const a=T(m[1]),b=T(m[2]);return a==null||b==null||I18N_CJK.test(a+b)?null:"How far is it from "+a+" to "+b+"?"}],
  [/^原來我們在這裡・([^\s，。！？「」・：（）]{2,3})$/,(m,T)=>{const a=T(m[1]);return a==null||I18N_CJK.test(a)?null:"We're here · "+a}]);
/* 12/18 W346（PA049）：星門圍城同一關還有一盤沒下完、這次選了別的難度或借將（07bhg gsvAsk 經 07-legend jStart 問） */
Object.assign(I18N_EN,{"接著下原本那盤":"Continue that game","放棄，照這次選的重開":"Abandon it and start over with this choice",
  "借將只算重開的那一盤；接著下原本那盤不借將，也不扣門派貢獻。":"The borrowed ally only joins a new game. Continuing that game has no ally and costs no school merit."});
{const D={易:"Easy",中:"Medium",難:"Hard"};I18N_PAT.push([/^接著下原本那盤（([易中難])）$/,m=>"Continue that game ("+D[m[1]]+")"],
  [/^原本那盤是「([易中難])」；這次選的是「([易中難])」(，還借了將)?。$/,m=>"That game is on "+D[m[1]]+"; this time you picked "+D[m[2]]+(m[3]?", with a borrowed ally":"")+"."],
  [/^這次選的是「([易中難])」，還借了將。$/,m=>"This time you picked "+D[m[1]]+", with a borrowed ally."])}
/* 12/18（#815 預驗）：關卡規定最後一將用某子、用錯子將死的結算視窗（08b） */
Object.assign(I18N_EN,{"這一步沒過":"This step isn't cleared","最後一將用錯了子，這一步不算過。":"The final check used the wrong piece, so this step doesn't count."});
Object.assign(I18N_EN,{"首頁畫風":"Home art style","目前":"Current","寫實":"Realistic","水墨":"Ink","首頁畫風：換回水墨":"Home art style: switch back to ink painting","首頁畫風：換成寫實":"Home art style: switch to realistic",   /* 12/19 首頁畫風（07z hmDir／hmArtBtn、05-settings 首頁畫風那一列） */
  "首頁換成寫實畫風":"Home screen now uses the realistic art","首頁換回水墨畫風":"Home screen back to the ink-painting art"});
/* 12/23（發布候選版實看）：進度、結算、判定這一類「數字＋步／次／題／段」的句子英文版還是中文。
   起因是 07-legend.js 的「你走（4／10 步）」「失誤 0 次」；照同一種寫法掃過 m/*.js，沒有英文的一起補。
   放進 I18N_LATE（見 i18nText），內建和外掛字典都翻不出才用；第二段以後的 T() 翻不出就整句留中文，不會半中半英。 */
{const P1=(n,a,b)=>n+" "+(String(n)==="1"?a:b),mv=n=>P1(n,"move","moves"),NB=s=>i18nCnNum(s)||s,pcs=s=>s.split("、").map(x=>I18N_PN[I18N_PL[x]]||x).join(", "),both=(T,L,f)=>{const R=L.map(x=>T(x));return R.some(x=>x==null)?null:f(...R)};
I18N_LATE.push(
  /* 對局段（jLevel 的 relay、duet、猜著法、殘局題）與結算 */
  [/^你走（(\d+)／(\d+) 步）$/,m=>"Your move ("+m[1]+"/"+m[2]+")"],
  [/^第 (\d+) 段・你走（(\d+)／(\d+) 步）$/,m=>"Section "+m[1]+" · Your move ("+m[2]+"/"+m[3]+")"],
  [/^你走了 (\d+)／(\d+) 步$/,m=>"You made "+m[1]+"/"+m[2]+" moves"],
  [/^失誤 (\d+) 次$/,m=>"Mistakes "+m[1]],
  [/^默契 (\d+) 次$/,m=>"In sync "+(m[1]==="1"?"once":m[1]+" times")],
  [/^([帥仕相俥傌炮兵將士象車馬砲卒、]+)不能丟$/,m=>"don't lose: "+pcs(m[1])],
  [/^走滿 (\d+) 步，([帥仕相俥傌炮兵將士象車馬砲卒、]+)不能丟$/,m=>"Play "+mv(m[1])+" without losing: "+pcs(m[2])],
  [/^([帥仕相俥傌炮兵將士象車馬砲卒、]+)不能丟，這一段重來。( .+)?$/,(m,T)=>{const x=m[2]?T(m[2]):"";return x==null?null:"You must not lose: "+pcs(m[1])+". Retry this section."+(x?" "+x:"")}],
  [/^(\d+) 步內沒有贏下來，這一段重來。$/,m=>"No win within "+mv(m[1])+". Retry this section."],
  [/^(\d+) 步內沒有贏，再試一次。$/,m=>"No win within "+mv(m[1])+". Try again."],
  [/^第 (\d+) ?[／/] ?(\d+) 題・([紅黑])方走$/,m=>"Puzzle "+m[1]+"/"+m[2]+" · "+(m[3]==="紅"?"Red":"Black")+" to move"],
  [/^第 (\d+) ?[／/] ?(\d+) 題$/,m=>"Question "+m[1]+"/"+m[2]],
  [/^([紅黑])方走，找出最好的一步$/,m=>(m[1]==="紅"?"Red":"Black")+" to move: find the best move"],
  [/^答對 (\d+) 題才過關$/,m=>m[1]+" correct to clear"],
  [/^([紅黑])(?:方|先) (\d+) 步殺$/,m=>(m[1]==="紅"?"Red":"Black")+" mates in "+m[2]],
  [/^第 (\d+) 手，這一步對嗎？$/,m=>"Move "+m[1]+": is it right?"],
  [/^錯了 (\d+) 顆（棋盤上是正確的擺法）$/,m=>P1(m[1],"piece","pieces")+" wrong (the board shows the right setup)"],
  [/^：讓了雙傌、雙炮和一俥 · 第 (\d+)／(\d+) 回合(.*)$/,(m,T)=>{const x=m[3]?T(m[3]):"";return x==null?null:": giving up both Horses, both Cannons and a Chariot · Round "+m[1]+"/"+m[2]+(x?" "+x:"")}],
  [/^讓子：先拿掉 (\d+) 顆$/,m=>"Handicap: "+P1(m[1],"piece","pieces")+" removed"],
  [/^對手：(.+)的電腦・你執([紅黑])$/,(m,T)=>both(T,[m[1]],a=>"Opponent: computer, "+a+" · You play "+(m[2]==="紅"?"Red":"Black"))],
  [/^連猜 (\d+) 步([　 ].*)?$/,m=>"Guess "+m[1]+" in a row"+(m[2]?" "+m[2].trim():"")],
  [/^第 (\d+) 回合就將死了，$/,m=>"mated on move "+m[1]+", "],[/^吃了 (\d+) 顆子，$/,m=>"captured "+P1(m[1],"piece","pieces")+", "],
  [/^🎴 這一步沒過，從 (\d+) 步前重下$/,m=>"🎴 Not cleared. Going back "+mv(m[1])],
  [/^🎴 (.+?。)這一步沒過，從 (\d+) 步前重下$/,(m,T)=>both(T,[m[1]],a=>"🎴 "+a+" Not cleared. Going back "+mv(m[2]))],
  [/^將令到手（現在有 (\d+) 枚）$/,m=>"Command token won (you have "+m[1]+")"],
  [/^得到一枚將令！現在有 (\d+) 枚，可以去 🏮 驛站的點將台換東西$/,m=>"You won a Command token! You have "+m[1]+". Trade them at the 🏮 Post Station's Muster Stand"],
  /* 書架與手稿 */
  [/^(🔒 )?第([一二三四五六七八九十\d]+)回還沒打開：第一集 36 關都過了，第二集才會打開。$/,m=>(m[1]||"")+"Chapter "+NB(m[2])+" isn't open yet: clear all 36 stages of Book One first."],
  [/^(🔒 )?第([一二三四五六七八九十\d]+)回還沒打開：先過第([一二三四五六七八九十\d]+)回的棋。$/,m=>(m[1]||"")+"Chapter "+NB(m[2])+" isn't open yet: win the game of Chapter "+NB(m[3])+" first."],
  [/^過了這一回的棋，就能讀第([一二三四五六七八九十\d]+)回。$/,m=>"Win this chapter's game to read Chapter "+NB(m[1])+"."],
  [/^📖 (讀|回到)第([一二三四五六七八九十\d]+)回(?:的正文)?$/,m=>"📖 "+(m[1]==="讀"?"Read":"Back to")+" Chapter "+NB(m[2])],
  [/^🔒 這一卷要 Lv (\d+) 或棋罐 (\d+) 子：下船到 🏮 驛站找人下棋練等，或回前面的回多收幾顆子。$/,m=>"🔒 This volume needs Lv "+m[1]+" or "+m[2]+" pieces in the jar: go ashore to the 🏮 Post Station and play to level up, or collect more pieces in earlier chapters."],
  [/^([\d,]+)／([\d,]+) 修為・累積 ([\d,]+)$/,m=>m[1]+"/"+m[2]+" XP · Total "+m[3]],[/^累積 ([\d,]+) 修為・已到最高等級$/,m=>"Total "+m[1]+" XP · Top level"],
  [/^用 (\d+) 張手稿換一條線索$/,m=>"Trade "+P1(m[1],"manuscript","manuscripts")+" for a clue"],
  [/^📝 散佚手稿 (\d+)／(\d+)：在園子裡點東西有機會撿到，贏施耐庵一盤一定給一張；湊滿 (\d+) 張換一條線索。$/,m=>"📝 Lost manuscripts "+m[1]+"/"+m[2]+": tap things in the gardens to find them, or beat Shi Nai'an for a sure one. "+m[3]+" make a clue."],
  [/^📝 (.+?)邊上掉了一張沾了墨的手稿，像是誰寫故事寫到一半掉的（散佚手稿 (\d+) 張，湊滿 (\d+) 張可以換一條秘境棋友的線索）$/,m=>"📝 An ink-stained page lies here, as if dropped halfway through a story (Lost manuscripts "+m[2]+"; "+m[3]+" make a clue to a hidden friend)"],
  [/^📝 施耐庵塞給你一張手稿：「這一回寫的是別人藏身的地方，你拿去吧。」（散佚手稿 (\d+) 張）$/,m=>"📝 Shi Nai'an slips you a page: \"This chapter tells where someone is hiding. Take it.\" (Lost manuscripts "+m[1]+")"],
  [/^已解 (\d+) 局$/,m=>m[1]+" solved"],
  /* 古戰場 */
  [/^下一場：(.+?) ›$/,(m,T)=>both(T,[m[1]],a=>"Next battle: "+a+" ›")],[/^先打下「(.+?)」(?:才開)?$/,(m,T)=>both(T,[m[1]],a=>"Take \""+a+"\" first")],
  [/^(?:🔒 )?卷([一二三四五六七八九\d]+)先打下 (\d+) 場，卷([一二三四五六七八九\d]+)才會開$/,m=>"Take "+P1(m[2],"battle","battles")+" in Vol. "+NB(m[1])+" to open Vol. "+NB(m[3])],
  [/^讓子對弈：你少了(.+?)，跟第 (\d+) 級「(.+?)」電腦下一盤，贏了才算$/,(m,T)=>both(T,[m[1],m[3]],(a,b)=>"Handicap game: you play without "+a+". Beat the level "+m[2]+" computer ("+b+") to take it")],
  [/^全部 (\d+) 場都打下來，得到稱號「(.+?)」。$/,(m,T)=>both(T,[m[2]],a=>"All "+P1(m[1],"battle","battles")+" taken. Title earned: "+a+".")],
  [/^🏆 (.+?)全部 (\d+) 場戰役都打下來了！得到稱號「(.+?)」。$/,(m,T)=>both(T,[m[1],m[3]],(a,b)=>"🏆 "+a+": all "+P1(m[2],"battle","battles")+" taken! Title earned: "+b+".")],
  /* 出題、合作殘譜、古譜、奇女子 */
  [/^([紅黑])先 (\d+) 步殺$/,m=>(m[1]==="紅"?"Red":"Black")+" first, mate in "+m[2]],
  [/^(✔ 題目做好了：|朋友出的象棋題，|我解開了朋友出的象棋題：)([紅黑])先 (\d+) 步殺(，你解得開嗎？|，一次就對|，走錯 (\d+) 次)?$/,m=>({"✔":"✔ Puzzle ready: ","朋":"A friend's Xiangqi puzzle: ","我":"I solved a friend's Xiangqi puzzle: "})[m[1][0]]+(m[2]==="紅"?"Red":"Black")+" first, mate in "+m[3]+(!m[4]?"":m[5]?", "+P1(m[5],"wrong move","wrong moves"):m[4]==="，一次就對"?", first try":". Can you solve it?")],
  [/^電腦算出要 (\d+) 步才殺得到，比 (\d+) 步多。改成 (\d+) 步，或換一個局面。$/,m=>"The computer needs "+mv(m[1])+" to mate, more than "+m[2]+". Change it to "+m[3]+", or try another position."],
  [/^電腦在這個局面找不到 (\d+) 步內的殺法。$/,m=>"The computer finds no mate within "+mv(m[1])+" here."],
  [/^其實 (\d+) 步就殺得到，要改成 (\d+) 步殺嗎？$/,m=>"It is actually mate in "+m[1]+". Change it to mate in "+m[2]+"?"],
  [/^✔ 電腦確認 (\d+) 步殺得到。(?:這題不只一種殺法，朋友走別的殺法也算對。)?$/,m=>"✔ The computer confirms mate in "+m[1]+"."+(/不只一種/.test(m[0])?" There is more than one mate; your friend's other solutions count too.":"")],
  [/^(改成 )?(\d+) 步殺，開始走正解$/,m=>(m[1]?"Change to mate":"Mate")+" in "+m[2]+": play the solution"],
  [/^你走([紅黑])方，([紅黑])方由電腦應・還剩 (\d+) 步$/,m=>"You play "+(m[1]==="紅"?"Red":"Black")+", the computer answers · "+m[3]+" left"],
  [/^這步之後 (\d+) 步內殺不到，換一步。$/,m=>"No mate within "+mv(m[1])+" after that. Try another move."],
  [/^([🔴⚫]) ([紅黑])方（(.+?)）走・第 (\d+)／(\d+) 步$/u,(m,T)=>{const a=T(m[3])||(I18N_CJK.test(m[3])?null:m[3]);return a==null?null:m[1]+" "+(m[2]==="紅"?"Red":"Black")+" ("+a+") to move · Move "+m[4]+"/"+m[5]}],
  [/^用了 (\d+) 步（最少 (\d+) 步）$/,m=>mv(m[1])+" used (best: "+m[2]+")"],
  [/^從這裡不好走到目標。退回最後一個還在正路上的地方（第 (\d+) 步），再看提示？$/,m=>"It's hard to reach the goal from here. Go back to the last good position (move "+m[1]+") and see a hint?"],
  [/^([紅黑])方走・第 (\d+)／(\d+) 步(・一步都不能錯)?$/,m=>(m[1]==="紅"?"Red":"Black")+" to move · Move "+m[2]+"/"+m[3]+(m[4]?" · no mistakes allowed":"")],
  [/^試走結束（走了 (\d+) 步）$/,m=>"Trial over ("+mv(m[1])+")"],
  [/^今日茶單 (\d+)／3$/,m=>"Today's tea menu "+m[1]+"/3"],
  [/^(.*?)用 1 枚將令寫一張請假條，就能補上昨天、連續 (\d+) 天接回去。可是你現在還沒有將令。$/,(m,T)=>{const a=m[1]?T(m[1]):"";return a==null?null:(a?a+" ":"")+"One Command token buys a leave note that fills in yesterday and keeps your "+m[2]+"-day streak. You have no Command token yet."}],
  [/^續([一二三四五六七八九十\d]+)$/,m=>"Continuation "+NB(m[1])],[/^續局 (\d+)／(\d+)$/,m=>"Continuations "+m[1]+"/"+m[2]],
  /* 輿圖遊歷、消寒圖 */
  [/^第 (\d+)／(\d+) 站( ✔)?$/,m=>"Stop "+m[1]+"/"+m[2]+(m[3]||"")],[/^今天還能走 (\d+) 站$/,m=>P1(m[1],"stop","stops")+" left today"],
  [/^還沒走到這一站：先走第 (\d+) 站「(.+?)」。$/,(m,T)=>both(T,[m[2]],a=>"Not there yet: visit stop "+m[1]+" first ("+a+").")],
  [/^每個朝代有一條真實的路線。.*?一天最多走 (\d+) 站。.*?目前走過 (\d+)／(\d+) 站。$/,m=>"Each dynasty has a real historical route. In the Stone Table gardens, pinch out to see the map and tap a glowing place name to clear a stage there, up to "+m[1]+" stops a day. Finish a route to light the \"🧭 Atlas\" side of that dynasty's seal; finish all 13 for the title \"Travel Ten Thousand Miles\". Visited so far: "+m[2]+"/"+m[3]+" stops."],
  [/^冬至 (.+?) 開始・還有 (\d+) 天$/,m=>"Starts at Winter Solstice, "+m[1]+" · "+P1(m[2],"day","days")+" to go"],
  [/^(❄ 今天是)?([一二三四五六七八九]九)第 (\d+) 天(，消寒圖已染 (\d+)／81 瓣。)?$/,(m,T)=>both(T,[m[2]],a=>(m[1]?"❄ Today: ":"")+a+", day "+m[3]+(m[4]?". "+m[5]+"/81 petals painted.":""))],
  [/^今天是([一二三四五六七八九]九)第 (\d+) 天，消寒圖已染 (\d+)／81 瓣。$/,(m,T)=>both(T,[m[1]],a=>"Today is "+a+", day "+m[2]+". "+m[3]+"/81 petals painted.")],
  [/^已染 (\d+)／81(?: 瓣)?$/,m=>m[1]+"/81 painted"],[/^消寒圖已染 (\d+)／81 瓣$/,m=>m[1]+"/81 petals painted"],[/^下一個冬至還有 (\d+) 天$/,m=>P1(m[1],"day","days")+" to the next Winter Solstice"],
  [/^❄ 解今天這一瓣（([一二三四五六七八九]九)第 (\d+) 瓣）$/,(m,T)=>both(T,[m[1]],a=>"❄ Solve today's petal ("+a+", petal "+m[2]+")")],
  [/^❄ ([一二三四五六七八九]九)第 (\d+) 瓣(染上了)?(（補做）)?$/,(m,T)=>both(T,[m[1]],a=>"❄ "+a+", petal "+m[2]+(m[3]?" painted":"")+(m[4]?" (catch-up)":""))],
  [/^九九過完了，消寒圖已染 (\d+)／81 瓣；沒染的花瓣每天還能補 (\d+) 瓣。$/,m=>"The 81 days are over. "+m[1]+"/81 petals painted; you can still catch up on "+m[2]+" a day."],
  /* 星槎、驛站、四時 */
  [/^⛵ (.+?)還有 (\d+) 題殘局$/,(m,T)=>both(T,[m[1]],a=>"⛵ "+a+": "+P1(m[2],"endgame","endgames")+" left")],
  [/^「今天接著講《石桌往事》第([一二三四五六七八九十\d]+)回。」$/,m=>"\"Today we go on with Stone Table Stories, Chapter "+NB(m[1])+".\""],
  [/^棋話 (\d+)／13 頁$/,m=>"chess notes "+m[1]+"/13"],
  [/^寇船橫在船頭。照這局殺法擋住他——機會還有 (\d+)／3。$/,m=>"The raiders' boat blocks the bow. Stop them with this mating pattern. Tries left: "+m[1]+"/3."],
  [/^紅黑勢力相當的中局，你執([紅黑])：撐過 (\d+) 步，不被將死、車一輛都不能丟（對手：第 (\d+) 級電腦）$/,m=>"An even middlegame, you play "+(m[1]==="紅"?"Red":"Black")+": hold "+mv(m[2])+" without being mated or losing a Chariot (opponent: level "+m[3]+" computer)"],
  [/^接手這盤中局，你執([紅黑])：撐過 (\d+) 步，不被將死、車一輛都不能丟。$/,m=>"Take over this middlegame as "+(m[1]==="紅"?"Red":"Black")+": hold "+mv(m[2])+" without being mated or losing a Chariot."],
  [/^到(.+?)的園子贏(一盤棋|她一盤)就還；(\d+) 天後自動(歸還|寄回驛站)$/,(m,T)=>both(T,[m[1]],a=>"Win a game in the "+a+" garden to get it back; "+(m[4]==="歸還"?"returned":"mailed to the Post Station")+" in "+P1(m[3],"day","days")+" anyway")],
  [/^(.+?)就贖回；(\d+) 天後他自己送回來$/,(m,T)=>both(T,[m[1]],a=>a+" to get it back; he returns it himself in "+P1(m[2],"day","days"))],
  [/^東西還在你的存檔裡，只是暫時被扣著；解開它藏著的殘局（不看答案）就贖回，(\d+) 天後寇首也會自己送回來。$/,m=>"It is still in your save, only held for now. Solve the endgame hidden in it (without viewing the answer) to get it back; the raider chief returns it himself in "+P1(m[1],"day","days")+"."],
  [/^找到 (\d+)／(\d+) 位。還沒找到的藏在各朝代的園子裡；點將台可以用將令換線索。$/,m=>"Found "+m[1]+"/"+m[2]+". The rest hide in the dynasty gardens; trade Command tokens for clues at the Muster Stand."],
  [/^下過 (\d+) 盤$/,m=>P1(m[1],"game","games")+" played"],[/^([贏輸]) (\d+) 盤$/,m=>m[2]+(m[1]==="贏"?" won":" lost")],
  [/^今天路過$/,()=>"Passing through today"],[/^明天就不一定在了$/,()=>"may be gone tomorrow"],
  [/^你已經連續玩了 (\d+) 分鐘囉。(.*?)看看窗外遠的地方，讓眼睛也休息。$/,(m,T)=>{const a=m[2]?T(m[2]):"";return a==null?null:"You've played for "+P1(m[1],"minute","minutes")+" straight. "+(a?a+" ":"")+"Look at something far away outside and rest your eyes."}],
  [/^👪 家長加了 (\d+) 分鐘，好好玩！$/,m=>"👪 Your parent added "+P1(m[1],"minute","minutes")+". Have fun!"],
  [/^這裡換成了([春夏秋冬])天$/,(m,T)=>both(T,[m[1]+"天"],a=>"It is now "+a+" here")],
  [/^真實的([春夏秋冬])天來這裡就能拿到；或在(.+?)下贏 3 盤，自己挑一個。$/,(m,T)=>both(T,[m[1]+"天",m[2]],(a,b)=>"Visit here in real-life "+a+" to get it, or win 3 games in "+b+" and pick one.")],
  [/^([^\p{L}\p{N}]*)四時風物匣收進了(.+?)（真實的([春夏秋冬])天來過這裡）$/u,(m,T)=>both(T,[m[2],m[3]+"天"],(a,b)=>m[1]+"Added to your seasons box: "+a+" (you came here in real-life "+b+")")],
  /* 首頁、統計、週報、設定、線上 */
  [/^已通關 (\d+)／(\d+) 級$/,m=>"Cleared "+m[1]+"/"+m[2]+" levels"],[/^平均每步比最佳著法少 (\d+) 分（(\d+) 步有評到）$/,m=>"On average "+P1(m[1],"pt","pts")+" below the best move ("+P1(m[2],"move","moves")+" rated)"],
  [/^執([紅黑]) (\d+) 勝／(\d+) 盤$/,m=>(m[1]==="紅"?"Red ":"Black ")+m[2]+" won / "+m[3]],[/^📤 匯出這 (\d+) 盤的棋譜（PGN／中文記譜）$/,m=>"📤 Export "+P1(m[1],"game","games")+" (PGN / Chinese notation)"],
  [/^💡 最近(.+?)分數較低（([\d.]+) 分），想練一題嗎？・(.+)$/,(m,T)=>both(T,[m[1],m[3]],(a,b)=>"💡 "+a+" has been lower lately ("+m[2]+" pts). Practice one? · "+b)],
  [/^🔎 可能先看：(.+?)（([\d.]+) 分）・(.+)$/,(m,T)=>both(T,[m[1],m[3]],(a,b)=>"🔎 Maybe start with: "+a+" ("+m[2]+" pts) · "+b)],
  [/^📋 資料還少，先多下幾盤。開局、中局、殘局每項要有 (\d+) 步（至少兩項夠了），才能告訴你先練哪一項；多下幾盤挑戰電腦就有了。$/,m=>"📋 Not enough data yet, so play a few more games. Opening, middlegame and endgame need "+m[1]+" moves each (at least two of them) before the app can say what to practice first. A few games against the computer will do."],
  [/^棋力測驗做了 (\d+) 題殺法、戰術題，滿 (\d+) 題才算得出來（還差 (\d+) 題）$/,m=>m[1]+" mate and tactics puzzles done in the strength test; "+m[2]+" needed ("+m[3]+" to go)"],
  [/^(・)?用過提示或悔棋的 (\d+) 盤不算(?:分數)?(。)?$/,m=>(m[1]?" · ":"")+P1(m[2],"game","games")+" with hints or takebacks not counted"+(m[3]?".":"")],
  [/^車輪戰、盲棋的 (\d+) 盤不算。$/,m=>P1(m[1],"simul or blindfold game","simul or blindfold games")+" not counted."],
  [/^📌 「能長到多高」現在還看不準（大概 (\d+)～(\d+) 分），再多下幾盤才知道；回「我的棋力」照建議先練最弱的那一項。$/,m=>"📌 It's too early to say how high you can go (about "+m[1]+"-"+m[2]+" pts). Play a few more games; in \"My Strength\", practice your weakest area first."],
  [/^（這是「到得了」的情況下估的；也有約 (.+?) 的可能會停在 (\d+) 分以下）$/,m=>"(assuming you get there; there is about a "+m[1]+" chance of staying below "+m[2]+" pts)"],
  [/^大概在 (\d+)～(\d+) 分之間$/,m=>"probably "+m[1]+"-"+m[2]+" pts"],
  [/^每一步比電腦最好的著法平均少幾分（棋力單位，越小越好；中位數 (\d+)；看了 (\d+) 步，含猜著法）$/,m=>"Average pts below the computer's best move (smaller is better; median "+m[1]+"; "+mv(m[2])+" checked, move guessing included)"],
  [/^成長曲線要從你的練習歷程推估：.*?目前有 (\d+) 盤、測驗 (\d+) 次。$/,m=>"The growth curve is estimated from your practice: at least 3 games rated by Pikafish with 8 or more moves each (against the computer or online), or one strength test. So far: "+P1(m[1],"game","games")+", "+P1(m[2],"test","tests")+"."],
  [/^虛線＝家長設定的每天最多 (\d+) 分鐘$/,m=>"dashed line = parent's limit of "+m[1]+" min a day"],
  [/^第 (\d+) 回合(你|對方)走(.+?)之後，局勢(轉成你有利|變成對方有利)(（.+）)?。$/,(m,T)=>both(T,[m[3]],a=>{const x=m[5]?T(m[5]):"";return x==null?null:"After "+(m[2]==="你"?"your":"the opponent's")+" move "+a+" in round "+m[1]+", the game turned "+(m[4]==="轉成你有利"?"your way":"the opponent's way")+(x?" "+x:"")+"."})],
  [/^第 (\d+)／(\d+) 段(對不上檢查碼（可能在路上壞掉了）|收不到)。已收好的 (\d+) 段先留著：轉移碼到 (.+?) 前都有效，網路穩一點再按一次「下載資料」，會從這段接著下。$/,m=>"Part "+m[1]+"/"+m[2]+(m[3]==="收不到"?" did not arrive":" failed its check (it may have been damaged on the way)")+". The "+m[4]+" parts received are kept. The transfer code works until "+m[5]+"; when the network is steadier, tap \"Download data\" again to continue from this part."],
  [/^⬇ 正在下載新版　(\d+)／(\d+)$/,m=>"⬇ Downloading the new version "+m[1]+"/"+m[2]],
  [/^熟面孔（(\d+)／(\d+) 在線上）$/,m=>"Familiar faces ("+m[1]+"/"+m[2]+" online)"],
  [/^(🏆 贏了|輸了|和棋)　積分 ([+\-±]?\d+)　→ (\d+) 分(?:（(升|降)為 (.+?)）)?$/,(m,T)=>{const a=m[5]?T(m[5]):"";return a==null?null:({"輸了":"Lost","和棋":"Draw"}[m[1]]||"🏆 Won")+" · Rating "+m[2]+" → "+m[3]+(m[4]?" ("+(m[4]==="升"?"up":"down")+" to "+a+")":"")}],
  [/^積分 ([+\-±]?\d+) → (\d+) 分$/,m=>"Rating "+m[1]+" → "+m[2]],
  [/^段位積分 \+(\d+)（(\d+) 分・(.+?)）(?: 🎉 升上 (.+?)！)?$/,(m,T)=>both(T,[m[3],m[4]||m[3]],(a,b)=>"Rank points +"+m[1]+" ("+m[2]+" pts · "+a+")"+(m[4]?" 🎉 Promoted to "+b+"!":""))],
  [/^還差 (\d+) 分升「(.+?)」$/,(m,T)=>both(T,[m[2]],a=>P1(m[1],"pt","pts")+" to "+a)],
  [/^剩 (\d+) 分$/,m=>m[1]+" min left"],
  [/^特殊成就 (\d+)／(\d+)$/,m=>"Special feats "+m[1]+"/"+m[2]],[/^⚠ 第 (\d+) 桌被將軍！$/,m=>"⚠ Check on table "+m[1]+"!"],
  [/^(\d+) 步內被將死$/,m=>"mated within "+m[1]],
  /* 星樞圍城、每日星局、天光 */
  [/^那一盤下到第 (\d+) 回合，帶的是：(.+?)。$/,(m,T)=>both(T,[m[2]],a=>"That game is at round "+m[1]+", with: "+a+".")],
  [/^剩餘元氣 (\d+)／(\d+)$/,m=>"HP left "+m[1]+"/"+m[2]],[/^下一波 (\d+) 回合後$/,m=>"Next wave in "+P1(m[1],"round","rounds")],
  [/^最快 (\d+) 回合破解$/,m=>"fastest: "+P1(m[1],"round","rounds")],
  [/^(我的角色：)?定軌力 (\d+)／(\d+)[，・]星芒 (\d+)／(\d+)$/,m=>(m[1]?"My character: ":"")+"Orbit power "+m[2]+"/"+m[3]+" · Starlight "+m[4]+"/"+m[5]],
  /* 檢討、教練、試下 */
  [/^🔎 這盤最關鍵的一步：第 (\d+) 步你走「(.+?)」(?:【(.+?)】)?$/,(m,T)=>both(T,[m[2],m[3]||m[2]],(a,b)=>"🔎 The key move of this game: move "+m[1]+", you played "+a+(m[3]?" ["+b+"]":""))],
  [/^起點局面（第 (\d+) 步之後）。按 ▶ 或往左滑，一步一步看( Pikafish 怎麼預判、在哪裡埋伏)?；點棋子可以自己改走。$/,m=>"Starting position (after move "+m[1]+"). Tap ▶ or swipe left to go move by move"+(m[2]?" and see how Pikafish thinks ahead":"")+"; tap a piece to try your own move."],
  [/^(🧑‍🏫 )?作業第 (\d+)／(\d+) 題(：)?$/u,m=>(m[1]||"")+"Homework "+m[2]+"/"+m[3]+(m[4]?": ":"")],
  [/^輪到你（([紅黑])方?）走・第 (\d+) 步$/,m=>"Your turn ("+(m[1]==="紅"?"Red":"Black")+") · Move "+m[2]],
  [/^同桌對弈下到第 (\d+) 手。要接著下，還是開一盤新的？$/,m=>"Your same-table game is at move "+m[1]+". Continue it, or start a new one?"],
  [/^來源：(.+?)，第 (\d+) 步之後的局面。$/,(m,T)=>both(T,[m[1]],a=>"Source: "+a+", position after move "+m[2]+".")],
  [/^等 (\d+) 場$/,m=>P1(m[1],"battle","battles")+" in all"],[/^測驗 (\d+) 次$/,m=>P1(m[1],"test","tests")],[/^猜著法 (\d+) 局$/,m=>P1(m[1],"guessing game","guessing games")],[/^練習量約 (\d+) 盤$/,m=>"about "+P1(m[1],"game","games")+" of practice"],
  [/^他走了「(.+?)」，你下一手就「(.+?)」。$/,(m,T)=>both(T,[m[1],m[2]],(a,b)=>"He played \""+a+"\"; your next move is \""+b+"\".")],
  [/^亮了 (\d+)／(\d+) 邊$/,m=>m[1]+"/"+m[2]+" sides lit"]);
Object.assign(I18N_LATEX,{"⚖ 裁判看盤…":"⚖ Judging the position…","沒有拿下，這一段重來。":"Not taken. Retry this section.","這一段重來。":"Retry this section.","最後一將用錯了子。":"The final check used the wrong piece.",
  "🎴 這一步沒過":"🎴 Not cleared","就是這一步":"This is the move","不是這一步，再擺一遍看看":"Not this one. Set it up again and look","✔ 對，就是這一步":"✔ Yes, this is the move","他錯在哪一步？":"Which move was his mistake?","覆盤：整盤從頭擺一遍":"Review: replay the whole game from the start",
  "這一盤的棋譜沒有留下來，再下一盤才能覆盤。":"This game's record wasn't kept. Play another one to review it.","散佚手稿":"Lost manuscripts","還有一盤沒下完":"One game is unfinished"})}
/* 12/18 W346（PA080）：石桌往事下滿步數過關的吐司（survive 那句原本也沒有英文，順手補） */
I18N_PAT.push([/^🎉 撐過 (\d+) 步了！回到關卡繼續$/,m=>"🎉 You held out for "+m[1]+" moves! Back to the level"],[/^🤝 下滿 (\d+) 步，算和棋過關！回到關卡繼續$/,m=>"🤝 "+m[1]+" moves played: it counts as a draw and you pass! Back to the level"]);
/* #I18N-PURE-END */
/* 目前語言：store "lang" 只有 "en" 才是英文；其他（沒設定）＝中文，繁簡照 zh.js。函式宣告會提前，設定頁比這個檔先畫也叫得到（只用 store，不碰這個檔的 const） */
function i18nLang(){try{return store.get("lang",null)==="en"?"en":"zh"}catch(e){return"zh"}}
function i18nCur(){if(i18nLang()==="en")return"en";try{return(window.XQ_ZH&&XQ_ZH.mode())||"tw"}catch(e){return"tw"}}
function i18nHtmlLang(){const c=i18nCur();return c==="en"?"en":c==="cn"?"zh-Hans":"zh-Hant"}
/* 鍵值化（第 15 輪 X3）：i18nT("鍵","中文",{n:值})——英文模式而且 I18N_KEY 有這個鍵就回英文（{n} 換成值），否則原樣回中文。
   這個檔的 const 還沒初始化時（比這個檔先畫的頁面）也回中文，之後開機掃描照字典換。模組裡呼叫前先 typeof i18nT==="function" */
function i18nT(k,z,v){try{if(i18nLang()==="en"&&Object.prototype.hasOwnProperty.call(I18N_KEY,k)){let s=I18N_KEY[k];if(v)s=s.replace(/\{(\w+)\}/g,(m,x)=>v[x]!=null?String(v[x]):m);return s}}catch(e){}return z}
/* 12/07 英文漏翻盤查：prompt／confirm／alert 是系統原生對話框，不在網頁裡，開機掃描和 MutationObserver 換不到。英文模式先照字典翻再傳進去；翻不出照原樣。呼叫前先 typeof i18nUi==="function" */
function i18nUi(s){try{if(i18nLang()==="en"){const r=i18nText(String(s));if(r!=null)return r}}catch(e){}return s}
/* 手機系統語言是英文、又還沒選過語言：建議英文（只提示，不自動切） */
function i18nSuggest(){try{if(localStorage.getItem("m_lang")!=null||localStorage.getItem("m_langAuto")!=null)return null;   /* 11/17：第一次打開已經照系統語言自動選過（m.html 開頭，m_langAuto），之後玩家改回中文就不再建議英文 */const L=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""]);return/^en\b/i.test(String(L[0]||""))?"en":null}catch(e){return null}}
/* 設定頁「文字」那排按鈕、頂欄 🌐 都走這裡：k＝"tw" 繁體、"cn" 簡體、"en" English；換了就重新載入 */
function i18nPick(k){const cur=i18nCur();if(k===cur)return;const re=()=>setTimeout(()=>{try{location.reload()}catch(e){}},300);
  if(k==="en"){store.set("lang","en");try{localStorage.setItem("xq_zhMode",JSON.stringify("tw"))}catch(e){}try{toast("🌐 Switching to English…")}catch(e){}re();return}
  try{localStorage.removeItem("m_lang")}catch(e){}
  const zm=(window.XQ_ZH&&XQ_ZH.mode())||"tw";
  try{toast(k==="cn"?"切换成简体中文…":"切換成繁體中文…")}catch(e){}   /* zh-lint-ok：切到簡體時的提示本來就用簡體字（跟 05-settings 原本的一樣） */
  if(window.XQ_ZH&&zm!==k){setTimeout(()=>XQ_ZH.set(k),300);return}
  re()}
/* 頂欄 🌐：三種語言（語言名稱用各自的文字，data-nocc 不讓繁簡轉換、不翻） */
function i18nSheet(){const cur=i18nCur(),L=[["tw","繁體中文","zh-Hant"],["cn","简体中文","zh-Hans"],["en","English","en"]];   /* zh-lint-ok：簡體選項本來就用簡體字顯示 */
  sheet("🌐 語言 Language",b=>{
    b.innerHTML=`<div class="opt" data-nocc style="flex-wrap:wrap">${L.map(([k,l,h])=>`<button type="button" data-lang="${k}" lang="${h}"${cur===k?' class="on" aria-pressed="true"':' aria-pressed="false"'}>${l}</button>`).join("")}</div>
      <p class="muted" id="i18nScopeEn" style="font-size:12.5px;line-height:1.6;margin:10px 2px 0" lang="en"><b>In English:</b> the tab bar and menus, games against the computer, the game page and results, settings, the online lobby, Teatime endgames, the Daily Puzzle, the game library, the Qianqiu Cup, and the main quest Prelude “Classic · First Crossing of the River Chart”: its task cards, chapter name and puzzle hints. The Prelude also has English film captions and dialogue, as do the Starry Night Tea Party greetings and farewells.</p>
      <p class="muted" style="font-size:12.5px;line-height:1.6;margin:4px 2px 0" lang="en"><b>Chinese only for now:</b> other story scenes (Stone Table Tales and the novel), other character lines, scene history notes, the full privacy statement and the guides.</p>
      <p class="muted" data-noi18n style="font-size:12.5px;line-height:1.6;margin:6px 2px 0">英文介面目前涵蓋：底欄與選單、跟電腦對局、對局頁與結果、設定、線上大廳、一盞茶殘局、每日同題、棋譜庫、千秋盃，以及主線楔子「古典・河圖初渡」的任務卡、章名和解題提示；楔子電影與對話、七星星夜茶話會開場與收尾也已翻譯。其他劇情仍只有中文：石桌往事、長篇、其他角色台詞、場景史料、隱私說明全文和說明文件。</p>
      ${(()=>{try{return typeof xqDocShow==="function"&&!xqDocShow("i18n")}catch(e){return false}})()?"":`<button type="button" class="lk" data-xqdoc="i18n" style="margin-top:8px">🌐 About the English UI / 英文介面說明</button>`}`;   /* 11/17 第 19 輪 E19-1：原生版白名單沒有 i18n，按了打不開 → 不畫 */
    b.querySelectorAll("[data-lang]").forEach(x=>x.onclick=()=>{try{vibrate(5)}catch(e){}closeSheet();i18nPick(x.dataset.lang)})})}
/* ================= 畫面：掃描文字節點、屬性，換成英文；原文記起來可以還原 ================= */
const I18N_ATTR=["aria-label","title","placeholder","label","alt"];   /* 11/17 測試員 D Y14：場景圖的 alt（讀螢幕會念）也翻 */   /* 11/17：加 label（下拉選單分組 optgroup 的標題，例如棋子聲音的分類） */
const I18N_ORIG=new WeakMap(),I18N_AORIG=new WeakMap();
/* 不翻的地方：程式、輸入框、棋盤（SVG 上的棋子字）、畫布、頭像圓章（.av 只放得下一個字）、語言選項（data-nocc）、特別標 data-noi18n 的 */
function i18nIsSkip(el){if(!el||el.nodeType!==1)return false;if(/^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE|SVG|CANVAS)$/i.test(el.nodeName))return true;if(/^OPTION$/i.test(el.nodeName)&&!el.hasAttribute("value"))return true;   /* 11/17 測試員 D：下拉選單以前整個不翻（SELECT 在跳過名單），棋子聲音、大廳城市一直是中文；選項有寫 value 的只換顯示的字、值不變，沒寫 value 的照舊不翻（value 預設就是那段字，換了會壞）；語言選單照舊靠 data-nocc 跳過 */
  if(el.hasAttribute&&(el.hasAttribute("data-nocc")||el.hasAttribute("data-noi18n")))return true;return!!(el.classList&&(el.classList.contains("av")||el.classList.contains("xqdoc")))}   /* 11/18 第 33 輪 N33-6：說明文件（05-settings xqDocSheet 的 <article class="xqdoc">）只有中文正本、最上面已有一句英文說明；以前英文介面照樣逐段去翻，字典裡給別處用的短詞套進來就誤傷（「來源：」→ Earn:、「殺法、術語」→ mating patterns, Terms、一句翻一半中英混雜）→ 文件內文整篇不翻，照中文原樣 */
/* 11/17 第 18 輪 D P2-3：開關（<input type="checkbox" class="sw" aria-label="…">）、輸入框的 aria-label、title、placeholder 一直是中文——INPUT、TEXTAREA 在跳過名單裡（裡面的字是玩家打的、不能動），
   整個元素連屬性一起跳過，讀螢幕念「螢幕報讀與鍵盤模式」「匿名送出對局評分」…。改成：這兩種只翻屬性（值照舊不動）；自己或外層標了 data-nocc／data-noi18n、外層在跳過名單裡的照舊不翻 */
/* 11/17 第 19 輪 D P2-3（4.0 無障礙）：棋盤預覽、地圖這類 <svg role="img" aria-label="棋盤"> 整個在跳過名單裡（裡面的棋子字不能翻），連 svg 自己的 aria-label 也一直是中文 → svg 本身跟 INPUT 一樣只翻屬性，裡面的子元素照舊不動 */
/* 11/17 第 21 輪 77：#/weekly 週報 <canvas role="img" aria-label="…的學習週報…"> 也一樣只翻屬性（畫布在跳過名單裡） */
function i18nFieldEl(el){return!!(el&&el.nodeType===1&&/^(INPUT|TEXTAREA|SVG|CANVAS)$/i.test(el.nodeName)&&!el.hasAttribute("data-nocc")&&!el.hasAttribute("data-noi18n")&&!i18nInSkip(el.parentNode))}
function i18nInSkip(n){for(let e=n&&n.nodeType===1?n:n&&n.parentNode;e&&e.nodeType===1;e=e.parentNode)if(i18nIsSkip(e))return true;return false}
/* data-i18n="鍵"：換掉這個元素「自己的」最後一段字（子元素裡的圖示不動，前後空白照留）；data-i18n-n 是 {n}；原文記在 I18N_ORIG，一樣可以還原。字典沒有這個鍵就回 false，照一般字典替換 */
function i18nKeyEl(el){const k=el&&el.getAttribute&&el.getAttribute("data-i18n");if(!k||!Object.prototype.hasOwnProperty.call(I18N_KEY,k))return false;
  let n=null;for(let c=el.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&c.nodeValue.trim())n=c;if(!n)return false;
  const p=el.getAttribute("data-i18n-n"),en=I18N_KEY[k].replace(/\{n\}/g,p==null?"":p),m=String(n.nodeValue).match(/^(\s*)[\s\S]*?(\s*)$/),t=m[1]+en+m[2];
  if(n.nodeValue!==t){const o=I18N_ORIG.get(n);I18N_ORIG.set(n,{o:o&&n.nodeValue===o.t?o.o:n.nodeValue,t});n.nodeValue=t}return true}
/* 11/17 第 20 輪 D N6：沒有中文、只是用了全形斜線「／」的字（文牒「1 MB／about 851 MB」、「3／13」），英文介面換成半形 /（原文記在 I18N_ORIG，一樣可以還原） */
function i18nSlash(n,checked){const v=n.nodeValue;if(!v||v.indexOf("／")<0||I18N_CJK.test(v))return;try{if(i18nLang()!=="en")return}catch(e){return}if(!checked&&i18nInSkip(n))return;const pe=n.parentNode;if(pe&&pe.closest&&pe.closest("[data-noi18n],[data-nocc]"))return;const t=v.replace(/\s*／\s*/g,"/");if(t!==v){I18N_ORIG.set(n,{o:v,t});n.nodeValue=t}}
/* 11/17 iMac 測試員 V P2-1：記譜碑、術語碑「下面國字是Red的路數」——一句話被 <b>紅方</b> 切成好幾段，整句翻不出、只有「紅方」這種短詞翻得出，變成中英混雜（比整句中文更糟）。
   規則：句子裡的粗體／斜體／span 這種行內小段（父元素是 B、STRONG、EM、I、SPAN、A、Q、SMALL、U、MARK），所在的那一句（最近的 P、LI、DD、TD、BLOCKQUOTE、FIGCAPTION）
   其他部分還有中文、而且整句翻不出來，這一小段就不翻——寧可整句維持中文。按鈕、標籤這種不在句子裡的照舊翻 */
function i18nHalf(n,pe,v){try{if(!pe||pe.nodeType!==1||!/^(B|STRONG|EM|I|SPAN|A|Q|SMALL|U|MARK)$/.test(pe.nodeName)||!pe.closest)return false;
  const bl=pe.closest("p,li,dd,td,blockquote,figcaption");if(!bl||bl===pe)return false;const full=String(bl.textContent||"").trim(),me=String(v).trim();
  if(!full||full===me)return false;const rest=full.replace(me,"");if(!I18N_CJK.test(rest))return false;if(i18nText(full)!=null)return false;
  /* 12/10：前半句先翻成英文以後，textContent 是中英混雜、整句查不到字典，粗體那段就一直留中文（猜著法、每週回顧）→ 翻過的文字節點用記下來的原文接回整句再查一次 */
  const og=el=>{if(!el.childNodes)return String(el.textContent||"");let s="";for(const c of el.childNodes){if(c.nodeType===3){const o=I18N_ORIG.get(c);s+=o&&o.t===c.nodeValue?o.o:c.nodeValue}else if(c.nodeType===1)s+=og(c)}return s};
  return i18nText(og(bl).trim())==null}catch(e){return false}}
function i18nTextNode(n,checked){const v=n.nodeValue;if(v&&!I18N_CJK.test(v)&&v.indexOf("／")>=0)return i18nSlash(n,checked);if(!v||!I18N_CJK.test(v))return;if(!checked&&i18nInSkip(n))return;
  const pe=n.parentNode;if(pe&&pe.nodeType===1&&pe.hasAttribute&&pe.hasAttribute("data-i18n")&&i18nKeyEl(pe))return;
  if(i18nHalf(n,pe,v))return;
  if(v.trim().length===1&&pe&&pe.closest&&pe.closest(".xqbot"))return;   /* 12/10 大盤查：小帥身上的棋子字「帥」被翻成 The General，字跑出身體；對話泡泡（整句）照翻 */
  if(v.trim().length===1&&"帥將仕士相象傌馬俥車炮砲包兵卒".includes(v.trim())&&pe&&pe.closest&&pe.closest(".pc"))return;   /* 12/10：圓棋子（span.pc：我的角色換棋子鈕、今日推薦、合作殘譜）上的棋子字不翻；只認棋子字，其他字照翻 */
  const t=i18nLine(v);if(t!=null&&t!==v){I18N_ORIG.set(n,{o:v,t});n.nodeValue=t}}
function i18nEl(el){i18nKeyEl(el);i18nAttrs(el)}
/* 11/17 第 21 輪 77：讀螢幕名稱常是好幾段用「，」接起來的（#/db「局名，類別，Red wins」）；整段翻不出時一段一段翻，翻不出的段（局名、人名）留原文；
   兩段都翻好才用英文逗號，旁邊是中文的照舊用「，」（不會變成「走一步就將軍, 逼對方先解」） */
function i18nParts(v){const P=String(v).split("，");if(P.length<2)return null;let n=0;const T=P.map(p=>{const s=p.trim();if(!s||!I18N_CJK.test(s))return s;const t=i18nText(s);if(t!=null&&!I18N_CJK.test(t)){n++;return t}return s});if(!n)return null;
  let o=T[0];for(let i=1;i<T.length;i++)o+=(I18N_CJK.test(T[i-1])||I18N_CJK.test(T[i])?"，":", ")+T[i];return o}
function i18nAttrs(el){for(const a of I18N_ATTR){const v=el.getAttribute&&el.getAttribute(a);if(!v||!I18N_CJK.test(v)||I18N_AGUARD.includes(v.trim()))continue;let t=i18nLine(v);if(t==null||t===v)t=i18nParts(v);if(t==null||t===v)continue;
  let m=I18N_AORIG.get(el);if(!m){m={};I18N_AORIG.set(el,m)}m[a]={o:v,t};el.setAttribute(a,t)}}
function i18nWalk(n,txt,el){if(!n)return;if(n.nodeType===3){txt(n);return}if(n.nodeType!==1&&n.nodeType!==9&&n.nodeType!==11)return;if(n.nodeType===1){if(i18nIsSkip(n)){if(el===i18nEl&&i18nFieldEl(n))i18nAttrs(n);return}el(n)}
  for(let c=n.firstChild;c;c=c.nextSibling)i18nWalk(c,txt,el)}
/* 把一整塊換成英文（root 預設 body） */
function i18nApply(root){root=root||document.body;if(!root||i18nInSkip(root.nodeType===3?root:root.parentNode))return;i18nWalk(root,n=>i18nTextNode(n,true),i18nEl)}
/* 換回原文：只還原「現在還是我們換上去的那個英文」的地方（之後程式自己改過的不動） */
function i18nRevert(root){root=root||document.body;if(!root)return;
  const tx=n=>{const o=I18N_ORIG.get(n);if(o&&n.nodeValue===o.t)n.nodeValue=o.o;I18N_ORIG.delete(n)},
    at=e=>{const m=I18N_AORIG.get(e);if(!m)return;for(const a in m)if(e.getAttribute(a)===m[a].t)e.setAttribute(a,m[a].o);I18N_AORIG.delete(e)};
  const w=(n)=>{if(!n)return;if(n.nodeType===3)return tx(n);if(n.nodeType===1)at(n);for(let c=n.firstChild;c;c=c.nextSibling)w(c)};w(root)}
let I18N_MO=null,I18N_T0=null;
function i18nWatch(){if(I18N_MO||typeof MutationObserver==="undefined"||!document.body)return;
  I18N_MO=new MutationObserver(ms=>{for(const m of ms){try{if(m.type==="characterData")i18nTextNode(m.target);else if(m.type==="attributes"){if(!i18nInSkip(m.target)||i18nFieldEl(m.target))i18nAttrs(m.target)}
    else for(const x of m.addedNodes){if(x.nodeType===3)i18nTextNode(x);else if(x.nodeType===1&&!i18nInSkip(x))i18nWalk(x,n=>i18nTextNode(n,true),i18nEl);else if(i18nFieldEl(x))i18nAttrs(x)}}catch(e){}}});
  I18N_MO.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:I18N_ATTR})}
/* 讀螢幕播報：先翻再念。結果視窗跳出來時 00-util modal 會當場念視窗裡的字（那時還沒換成英文）：念之前先把那個視窗換好，改念英文 */
function i18nSay(t){const s=String(t==null?"":t);if(!I18N_CJK.test(s))return s;const r=i18nText(s);if(r!=null)return r;
  try{const L=document.querySelectorAll(".modal .box"),bx=L[L.length-1],sp=x=>String(x||"").replace(/\s+/g," ").trim().slice(0,160).trim(),a=bx?sp(bx.innerText):"",b=sp(s);   /* 11/17 測試員 B 第 6 輪 N6-6：modal 念的是切到 160 字的一段，第 160 字剛好是空白時尾巴多一格，跟 s.trim() 對不上 → 播報區留中文全文（星門圍城選關）；兩邊都切完再修尾，長句也接受開頭相同 */
    if(bx&&b&&(a===b||b.length>=40&&a.startsWith(b))){i18nApply(bx);return sp(bx.innerText)}}catch(e){}return s}
/* 英文模式開機：html lang、標題、讀螢幕念法、掃全頁、之後的變化 */
function i18nBoot(){try{document.documentElement.lang=i18nHtmlLang()}catch(e){}
  if(i18nLang()!=="en"){i18nHintOnce();try{i18nTitleWatch()}catch(e){}return}   /* 12/24：中文只用「固定一行放不下就縮字」那段（320 寬「主題訓練」被長的返回鍵擠到剩刪節號） */
  try{I18N_T0=document.title;document.title="Xiangqi Qianqiu";const mt=document.querySelector('meta[name="apple-mobile-web-app-title"]');if(mt)mt.content="Xiangqi Qianqiu"}catch(e){}
  try{if(typeof axmMoveLine==="function")axmMoveLine=i18nMoveLine;if(typeof axmCellLabel==="function")axmCellLabel=i18nCellLabel;if(typeof axmPcName==="function")axmPcName=i18nPcName}catch(e){}
  try{if(typeof axSay==="function"){const o=axSay;axSay=function(t){return o.call(this,i18nSay(t))}}}catch(e){}
  try{if(typeof axsAlert==="function"){const o=axsAlert;axsAlert=function(t){return o.call(this,i18nSay(t))}}}catch(e){}
  /* 11/17 測試員 B 第 6 輪 N6-5：短訊息（00-util toast）先翻再量寬度。原本照中文量（一行放得下就 nowrap），翻成英文變長後被切掉（星門圍城開局「Star Gate Siege · Easy 1 · Trade for the Key Lane (Ea…」） */
  try{if(typeof toast==="function"){const o=toast;toast=function(m){return o.call(this,typeof m==="string"?i18nSay(m):m)}}}catch(e){}
  i18nCss();i18nTabKeys();try{i18nTitleWatch()}catch(e){}
  /* 11/17 測試員 B 第 8 輪 N8-2：開機前就開著的視窗（序局邀局），播報區念的中文等外掛字典載完換成英文（00-util mdSayEn；它自己叫 i18nExtLoad，下一行再叫拿到的是同一個） */
  try{document.querySelectorAll(".modal").forEach(m=>{if(m._ax&&typeof mdSayEn==="function")mdSayEn(m)})}catch(e){}
  try{i18nApply(document.body)}catch(e){}i18nWatch();i18nExtLoad()}
/* 12/23：窄螢幕英文頂欄標題最多兩行（line-clamp），第三行會被藏掉（320 寬、右邊三顆鈕的「East Gate Breakout, Bianliang」）→ 只有超過兩行的才一次小 1px（最小 12px），放得下的維持原本字級 */
function i18nTitleFit(){const T=document.getElementById("title"),B=document.getElementById("topbar");if(!T)return;if(T._i18nZ){T._i18nZ=0;T.style.removeProperty("font-size")}if(T._i18nP){T._i18nP=0;T.style.removeProperty("padding-bottom");T.style.removeProperty("margin-bottom")}   /* 只收自己設的；首頁等處自己設的字級不動 */
  if(innerWidth>480||T.querySelector("button,select,[role=tablist]")||B&&B.classList.contains("clk-nt"))return;
  if(getComputedStyle(T).whiteSpace==="nowrap"){   /* 12/24：360 寬以下有星晷的頁標題固定一行，放不下會被刪節號截掉（「North-South Post Station」）→ 縮到放得下，最小 12px */
    for(let z=Math.ceil(parseFloat(getComputedStyle(T).fontSize))-1;z>=12&&T.scrollWidth>T.clientWidth+1;z--){T._i18nZ=1;T.style.setProperty("font-size",z+"px","important")}return}
  if(i18nLang()!=="en")return;
  const lines=()=>{const r=document.createRange();r.selectNodeContents(T);const Y=[];for(const q of r.getClientRects()){if(q.width<1)continue;const y=(q.top+q.bottom)/2;if(!Y.some(z=>Math.abs(z-y)<8))Y.push(y)}return Y.length};
  /* 12/24：有星晷的頁（標題要跟時辰、船程小字擠同一欄），剛好折成兩行的頁名（驛站「Han dynasty Post Station」）先縮小試一行（最小 12px），還是兩行就回原字級，照舊兩行 */
  if(B&&B.classList.contains("clk-on")&&lines()===2){const f0=Math.ceil(parseFloat(getComputedStyle(T).fontSize));for(let z=f0-1;z>=12&&lines()>1;z--){T._i18nZ=1;T.style.setProperty("font-size",z+"px","important")}if(lines()>1&&T._i18nZ){T._i18nZ=0;T.style.removeProperty("font-size")}}
  for(let z=Math.ceil(parseFloat(getComputedStyle(T).fontSize))-1;z>=12&&lines()>2;z--){T._i18nZ=1;T.style.setProperty("font-size",z+"px","important")}
  if(lines()>2&&B&&!B.classList.contains("clk-on")){T._i18nP=1;for(const k of["padding-bottom","margin-bottom"])T.style.setProperty(k,"0px")}}   /* 縮到 12px 還要三行：第三行由 line-clamp 藏掉，字尾的 3px 留白拿掉，才不會露出第三行的字頂。important：離線標籤那組（07w8 .offt1）的字級帶 !important */
/* 12/24：窄螢幕標題最多兩行，長標題（古譜「竹香齋・第 24 局 竹香齋初集－第03局空庭積翠-(修正圖)」、英文縮到 12px 還放不下的）第三行整行被藏掉，或被長的返回鍵（Back to Game library）擠到蓋住右邊的鈕
   → 先把返回鍵收成「‹」（字還在，讀屏照念），還超過兩行就不限行數（字級不動），讓頂欄長高、整個標題都看得到。有星晷的頁、標題是按鈕的頁不動。用 data-bks 不用 class：上面在看頂欄的 class，改 class 會一直重跑 */
function i18nTitleLong(){const T=document.getElementById("title"),B=document.getElementById("topbar"),K=document.getElementById("back");if(!T)return;
  if(T._i18nC){T._i18nC=0;for(const k of["-webkit-line-clamp","max-height"])T.style.removeProperty(k)}if(T._i18nW){T._i18nW=0;for(const k of["white-space","line-height"])T.style.removeProperty(k)}if(K&&K.dataset.bks){delete K.dataset.bks}
  if(T.querySelector("button,select,[role=tablist]")||B&&(B.classList.contains("clk-nt")||B.classList.contains("clk-on")))return;
  if(innerWidth>480){if(T.scrollWidth>T.clientWidth+1){T._i18nW=1;T.style.setProperty("white-space","normal");T.style.setProperty("line-height","1.15")}return}   /* 平板：原本一行、尾巴變刪節號 → 換成兩行 */
  const bad=()=>{const r=document.createRange(),Y=[];r.selectNodeContents(T);for(const q of r.getClientRects()){if(q.width<1)continue;const y=(q.top+q.bottom)/2;if(!Y.some(z=>Math.abs(z-y)<8))Y.push(y)}return Y.length>2||T.scrollWidth>T.clientWidth+1};
  if(bad()&&K&&!K.hidden){K.dataset.bks="1";if(bad())i18nTitleFit()}
  if(bad()){T._i18nC=1;T.style.setProperty("-webkit-line-clamp","none");T.style.setProperty("max-height","none")}}
function i18nTitleWatch(){const T=document.getElementById("title");if(!T||typeof MutationObserver==="undefined")return;let q=0;const go=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;try{i18nTitleFit();i18nTitleLong()}catch(e){}})};
  new MutationObserver(go).observe(T,{childList:true,subtree:true,characterData:true});if(T.parentNode)new MutationObserver(go).observe(T.parentNode,{attributes:true,attributeFilter:["class"]});addEventListener("resize",go);if(typeof ResizeObserver==="function"){const O=new ResizeObserver(go);O.observe(T.parentNode);O.observe(T)}   /* 12/24：也看標題自己：左右的鈕晚一步長出來或變寬時，整條頂欄的寬度不變，只有標題被擠窄 */
  try{document.fonts.ready.then(go)}catch(e){}go()}
/* 外掛字典（介面補字）：抓到就併進字典，整頁沒翻到的再翻一次；抓不到就只用內建的 */
let I18N_EXT=null;
I18N_WAIT=1;   /* 到外掛字典載完（或載不到）為止，補漏句型先不用 */
function i18nExtLoad(){if(I18N_EXT)return I18N_EXT;if(typeof fetch!=="function"){I18N_WAIT=0;return I18N_EXT=Promise.resolve(0)}
  I18N_EXT=fetch("data/i18n-en.json").then(r=>r.ok?r.json():null).catch(()=>null).then(o=>{I18N_WAIT=0;I18N_CACHE.clear();const n=i18nExtMerge(o);if(document.body){try{i18nApply(document.body)}catch(e){}try{if(typeof axmFix==="function")axmFix(document.body)}catch(e){}try{document.dispatchEvent(new Event("xq-i18n-ext"))}catch(e){}}return n})   /* 11/17 第 21 輪 77：字典比畫面晚到時，11b 用中文組好的讀螢幕名稱（按鈕文字有圖示或・的）照翻好的字重算一次；也通知 07w9 出口標籤照英文寬度重新推回畫面內 */.catch(()=>0);return I18N_EXT}
/* 底欄四顆（m.html 寫死的）照 data-go 標上鍵，不靠字 */
const I18N_TABK={"#/":"tab.home","#/lobby":"tab.online","#/db":"tab.library","#/settings":"tab.settings"};
function i18nTabKeys(){try{document.querySelectorAll("#tabbar [data-go]").forEach(b=>{const k=I18N_TABK[b.getAttribute("data-go")];if(k&&!b.hasAttribute("data-i18n"))b.setAttribute("data-i18n",k)})}catch(e){}}
/* 防爆版：英文字比較長，只在英文模式（html[lang=en]）縮底欄、工具列、分頁的字，按鈕與說明允許換行；不動 m.css */
const I18N_CSS=["html[lang=en] .tabbar button{font-size:10.5px;letter-spacing:-.1px;white-space:nowrap}",
  "html[lang=en] #xqTitle .xqt-logo{font-size:clamp(26px,8.6vw,40px);letter-spacing:.06em;white-space:nowrap;line-height:1.3}",
  "html[lang=en] #xqTitle .xqt-sub{margin-top:8px;letter-spacing:.08em;line-height:1.45;text-wrap:balance}",
  "@media (orientation:landscape) and (max-height:560px){html[lang=en] #xqTitle .xqt-logo{font-size:30px}html[lang=en] #xqTitle .xqt-sub{margin-top:6px}}",   /* 12/12 建置 19 iPad 實機：英文開頭畫面主標「Xiangqi Qianqiu」照中文的 .2em 字距在 320～390 折成兩行，副標 .3em 字距讓「Tales」單獨一行、離主標 g、q 的下伸部太近；英文字距縮、主標不折、副標加間距並平衡換行（版面規則） */
  "html[lang=en] .hub3 .hubc .t{letter-spacing:.02em;font-size:clamp(19px,5.6vw,24px)!important}",   /* 12/12：首頁三張大卡英文標題（Old Manual Study）320 寬超出卡片；字距縮、320 寬 19px，標題照樣不折（版面規則） */
  "@media (max-width:540px){html[lang=en] .me-name b{font-size:15px;line-height:1.15;letter-spacing:0;white-space:normal;text-align:center}}",   /* 12/10：我的角色名牌，英文名字長，跑出木牌被兩邊按鈕蓋住 */
  "html[lang=en] #acts button{font-size:12px;line-height:1.15;white-space:normal;overflow-wrap:break-word}",
  "@media (max-width:359px){html[lang=en] #acts button{white-space:nowrap}}",
  /* 12/12 英文盤查（#731 版面案例在 CI 的 Linux Chrome＋Noto 字型量到）：320 寬對局按鈕列（05-settings actionBar，盲棋多一顆偷看）「Setup」右緣到 323.9 超出外框——
     flex:1 的鈕預設 min-width:auto，六顆的字加起來比列寬就撐出去。窄螢幕英文：寬度照字長分（flex:1 1 auto，長的「Try 3 moves (−5 XP, 2 left)」拿多一點）、
     放不下時可以一起縮（min-width:0）、左右不留內距、字距收一點；字照版面規則最小 12px */
  "@media (max-width:359px){html[lang=en] #acts button{flex:1 1 auto;min-width:0;font-size:12px;padding-left:0;padding-right:0;letter-spacing:-.03em}}",
  /* 12/12 P3 雜項（版面規則：按鈕的字不折不截）：一盞茶、每日同題解題頁（07c-canju）四顆「💡 Hint token (3 left)／Show answer／🔭 Try 3 moves (−5 XP, 2 left)／Skip the pot」
     375～466 寬照上面 white-space:normal 折成兩、三行，320 寬照上面 min-width:0 縮到比字窄、字超出按鈕疊到隔壁。
     英文一律不折（nowrap）、最窄就是字的寬度（min-width:auto，蓋過上面 359px 以下的 min-width:0 和 iPad 兩欄、特大字級的 min-width:0）；整列放不下時按鈕換到下一列（flex-wrap），不縮到比字窄。
     字放得下的（對局五、六顆）照舊一列；上面兩條留著（舊測試鎖字串），這條排在後面、權重相同，後寫的贏 */
  "html[lang=en] #acts{flex-wrap:wrap;row-gap:2px}html[lang=en] #acts>button{white-space:nowrap;min-width:auto}",
  /* 同一次：擂台卡（06-cpu arenaSheet）兩顆鈕一列（m.css .row.ar-row 已經不折、整列可以換行）；英文「⛵ Back to the Star Raft, bound for Tang dynasty」是整句、比 320 寬的卡片還長，
     自己佔一整列、可以換行（跟結果視窗長句同一種處理），旁邊的「🏮 Qianqiu seal album」換到下一列，不被擠折 */
  "html[lang=en] .row.ar-row>#arShip{white-space:normal;flex-basis:100%!important;text-wrap:balance}",   /* 06-cpu 那顆鈕寫在行內的 flex:2（基準 0）要 !important 才蓋得過 */
  /* 同一次：挑戰電腦頂欄分頁鈕 .cpu-seg 的「Ranked」在 Noto 字型超出列；鈕上英文改成 Practice（I18N_KEY cpu.segFree）之外，窄螢幕英文兩顆內距、字距收窄（字 12px，版面規則下限） */
  "@media (max-width:359px){html[lang=en] .cpu-seg button{min-width:0;font-size:12px!important;letter-spacing:-.03em;padding:0 1px!important}}",   /* 12/12 版面閘門第 1 期（#731 審查）：320 寬「Undo (3)」一行 49px、按鈕 60px 放得下，上一條 normal 卻讓它折兩行；窄螢幕改不折（間距 2px，五顆放得下） */
  "html[lang=en] #tbb{flex-wrap:wrap}html[lang=en] #tbb button{flex:1 1 calc(50% - 8px);min-width:0;white-space:normal;padding:8px 6px;font-size:13px}",
  "html[lang=en] .st-tabs button{font-size:12.5px;padding-left:2px;padding-right:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  /* 11/17 第 18 輪 D P3-1：設定四個分頁「Character」內容約 90px、按鈕只有 82px，變成「Charac…」→ 英文時圖示縮成 18px、字 11px、字距收一點（「圖示＋Character」約 74px），不再切字；360px 以下的窄螢幕只留字；overflow 改回 visible，05-settings 用 ::before 撐出的 44 高點選範圍才不會被裁掉。
     「加到主畫面」那類清單項目的小字（.item .tx 裡的 span，m.css 一行加刪節號）英文常比中文長一倍（「Open it from the home screen icon: full screen, and you can play offline」410px 只看得到 247px）→ 英文時可以換行、不切 */
  "html[lang=en] .st-tabs button{font-size:11px;letter-spacing:-.2px;padding-left:1px;padding-right:1px;text-overflow:clip;overflow:visible}html[lang=en] .st-tabs .tic .eic{width:18px;height:18px;vertical-align:-4px}@media (max-width:360px){html[lang=en] .st-tabs .tic{display:none}}",
  "html[lang=en] .item .tx>span{white-space:normal;text-overflow:clip;overflow:visible;line-height:1.35}",
  "html[lang=en] #title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
  /* 11/17 測試員 B 第 6 輪 N6-3：英文窄螢幕（480px 以下）頂欄標題被左邊「‹ Back to Ferry」擠成「Quic…」→ 跟星門圍城頁（07sg2 sg2Css）一樣可以換兩行、字小一點；兩行高度還在 44px 返回鈕之內，頂欄不長高；返回鈕的字照留（玩家要知道回哪裡） */
  "@media (max-width:480px){html[lang=en] #title{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:calc(16px * min(var(--fz,1),1.3));line-height:1.15;letter-spacing:.02em;overflow-wrap:break-word}}",
  /* 11/17 測試員 B 第 7 輪 N7-1：返回鈕太長（「‹ Back to the private room」）會把標題擠到 18px、整個看不到 → 英文窄螢幕返回鈕最多佔頂欄 40%，放不下就刪節號（按鈕的字還在，讀螢幕照念全文），標題至少留得下位置。
     返回鈕本來是 flex（刪節號不作用），這裡改成一行的 block；「‹」照舊大字。星門圍城頁（07sg2 sg2Css：body.gsv-on 只留「‹」）的規則比這條具體，照它的 */
  "@media (max-width:480px){html[lang=en] #back{display:block;max-width:40%;min-width:44px;flex:0 1 auto;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:44px;text-align:left}html[lang=en] #back b{display:inline-block;vertical-align:top;line-height:40px}html[lang=en] body.gsv-on #back{text-align:center}}",
  /* 11/17 測試員 D 第 7 輪 P2-1：快速對局頂欄的「🥇 Ranked／📚 Practice room」切換鈕（08b-cpugame.js .cpu-seg，放在標題位置）被截成「Ran…」「Pra…」；
     英文窄螢幕這一頁返回鈕只留「‹」（跟星門圍城頁一樣，文字還在按鈕裡、讀螢幕照念），切換鈕的字可以換兩行、小一點，不再截斷 */
  "@media (max-width:480px){html[lang=en] .topbar:has(.cpu-seg) #back{font-size:0;padding:0 6px;max-width:none;text-align:center}html[lang=en] .topbar:has(.cpu-seg) #back b{font-size:28px}html[lang=en] .cpu-seg button{white-space:normal;text-overflow:clip;font-size:12.5px;line-height:1.1;padding:0 3px;letter-spacing:-.1px}}",
  /* 11/17 測試員 D 第 7 輪 P3-1：3D 園子縮放提示泡泡（park3d.js .mh-note，右下角「－」左邊）英文多一行，最後一行被左下「▦ 2D board」鈕（06-cpu .pk2d，底下 48px）蓋住 → 英文時整個泡泡抬到那顆鈕上面、字小一點 */
  "html[lang=en] .mh-note{bottom:56px;font-size:12.5px;line-height:1.35}",
  /* 11/17 測試員 D 第 7 輪：快速對局平面棋盤底部「📜 Rules this game: Asian rules (direct capture)」（00-util 棋規徽章 .rule-note）跟右邊「🧊 3D scene」鈕（06-cpu .pk3d-back，m.css 用負邊界疊在同一行）擠在一起，尾巴被蓋住
     → 英文窄螢幕那顆鈕改放下一行靠右（跟 m.css 橫向手機的做法一樣），棋規徽章整句看得到 */
  "@media (max-width:600px){html[lang=en] .rule-note+.pk3d-back{margin-top:2px}html[lang=en] .rule-note+.pk3d-back button{margin-top:0}}",
  /* 12/08 W362（iPhone Duo 外螢幕 466×678 商店截圖：英文練功房棋盤寬只有中文約七成）：一般版面的棋盤（.view.fixed .boardbox）吃剩下的高度，
     英文多了兩塊——對手說明「Looks 2 moves ahead, sometimes misses things…」換成兩行、上一條把「🧊 3D scene」推到下一列——合計約 68pt，棋盤從 225pt 縮到 159pt。
     → 英文窄螢幕：對手說明一行放不下就刪節號（點頭像的介紹卡照樣有全文）；棋規徽章收起時一行、放不下就刪節號，3D 鈕回到同一列靠右（徽章點開看全文時照上一條放下一列）。
     模擬器量：中文 225pt、英文 159→234pt（差 4%，驗收 ≤5%） */
  "@media (max-width:600px){html[lang=en] .view.fixed .player .nm span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}html[lang=en] .rule-note:not([open])+.pk3d-back{margin-top:-46px}html[lang=en] .rule-note:not([open])>summary{display:block!important;max-width:calc(100% - 128px);box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-top:22px!important}}",
  /* 12/08 W63（Duo 外螢幕 466×678 英文設定頁）：書房圖上的「🎒 Move to a new phone」（07s2-setmap smPack，.set-page .shp-spot 最寬 40%、字不換行）字比框寬，尾巴跑出框外
     → 英文時只有這一顆放寬到 52%（它在 x=48% 正中，左右都放得下）。模擬器量：框 107～260 → 93～274，字 103～264 */
  "html[lang=en] .set-page #smPack.shp-spot{max-width:52%}",
  /* 11/17 測試員 D 第 8 輪 P3-2：我的角色頁書齋牆（07z4-studymap.js .mz-lb，m.css 外的模組樣式一行不換行）英文標籤太長：「35 days until Winter Solstice」右邊被切、「Qianqiu seal album」跟「Garden players」貼在一起
     → 英文時標籤可以換行（寬度照字、最多約螢幕 26%）、字小一點；往上長的標籤（.a）底邊不動，不會往下壓到「回棋鎮」出口 */
  "html[lang=en] .mz-lb{white-space:normal;width:max-content;max-width:min(26vw,124px);text-align:center;padding:2px 4px 3px}html[lang=en] .mz-lb b{font-size:11.5px;line-height:1.15;letter-spacing:0}html[lang=en] .mz-lb small{font-size:11px;line-height:1.15}",
  /* 11/17 測試員 D 第 9 輪：書齋牆下方那排（修為、千秋大百科、提示棋、棋罐；07z4 MZ_SPOTS 的 x 只差畫面寬 15～18%）英文還是疊在一起 → 這四個更窄、字再小一點，大百科往下錯開一層；
     07w9 圖上的出口「↩ 回…」（.ex-spot，原本放在 50%／87%，正好壓住千秋印譜、園子棋友那排）英文時搬到左下角走道（走路角色出門也是走那裡，下面沒有標籤） */
  "html[lang=en] :is(#mzXp,#mzCodex,#mzBox,#mzJar) .mz-lb{max-width:min(19vw,82px)}html[lang=en] :is(#mzXp,#mzCodex,#mzBox,#mzJar) .mz-lb :is(b,small){font-size:10.5px}html[lang=en] #mzCodex .mz-lb{margin-top:30px}html[lang=en] .mz-wall>.ex-spot{left:19%!important;top:94%!important;max-width:36%}",
  /* 11/17 測試員 D 第 8 輪 P3-3：3D 封面大標（park3d.js .gt-t，行內 26px、字距 .2em）英文換成兩行後第二行貼到副標 → 英文時大標小一點、字距收、行高拉開，副標再往下一點 */
  "html[lang=en] .gt-t{font-size:22px!important;letter-spacing:.03em!important;line-height:1.2!important;padding:0 18px;text-wrap:balance}html[lang=en] .gt-s{margin-top:10px!important}",
  "html[lang=en] .modal .row button,html[lang=en] .modal .btn,html[lang=en] .opt button,html[lang=en] .pill,html[lang=en] .btn{white-space:normal;line-height:1.25;overflow-wrap:break-word}",
  "html[lang=en] .lvl button span,html[lang=en] .cpu-chip small{font-size:10px;letter-spacing:-.2px}",
  "html[lang=en] .muted,html[lang=en] .sec-t,html[lang=en] .card,html[lang=en] .item .tx span,html[lang=en] .cpu-lb{overflow-wrap:break-word;hyphens:auto}",
  /* 12/11 版面盤查：m.css 的標題列 .fx-tl 中文標題不折行；英文標題可能比外框寬，改成可以縮、可以換行（照 07m5-family.js .fm-row） */
  "html[lang=en] .fx-tl>.fx-t{flex:0 1 auto;white-space:normal;min-width:0}html[lang=en] .sec-t[data-sec=\"live\"]{white-space:normal}",
  /* 評比第 17、18 輪 B5：主線（首頁「下一步」、禮包、任務卡、電影大字、危機題說明）英文比較長，拿掉字距、允許換行；對話場景「（試過）」是 CSS 的字，英文換掉 */
  "html[lang=en] .mnq-next{white-space:normal;letter-spacing:0;font-size:16px;text-align:center}",
  "html[lang=en] #mnqGf h2,html[lang=en] #mnqCard b,html[lang=en] #mnqCard .cd-k,html[lang=en] #mnfPg .mnf-card b{letter-spacing:.02em;overflow-wrap:break-word}",
  "html[lang=en] #mnqGf button,html[lang=en] #mnqCard button,html[lang=en] #mnfPg .mnf-card button{letter-spacing:0;font-size:18px;white-space:normal}",
  "html[lang=en] #mnfPg .mnf-big{white-space:normal;letter-spacing:.02em;font-size:clamp(30px,calc(var(--mnfw,100vw)*.09),56px);line-height:1.1;padding:0 14px}",
  "html[lang=en] #mnfPg .mnf-qs{white-space:normal;font-size:17px}",
  "html[lang=en] #mnfPg .mnf-sub,html[lang=en] #mnfRite .mnf-sub{white-space:normal;overflow-wrap:break-word;letter-spacing:.01em;padding:.4em 14px;box-sizing:border-box;font-size:clamp(16px,4.6vw,22px);line-height:1.45}",
  "html[lang=en] #mnvPg .mnv-o button.tried::after{content:' (tried)'}",
  /* 11/14 頂欄英文：時辰鐘旁的小字比中文長，375 寬會跑到右上角頭像底下；限寬、字縮小、放不下用刪節號（點一下看船齡卡片有全文） */
  "html[lang=en] .clk-sm{max-width:calc(100vw - 214px)}",
  "html[lang=en] .clk-sm>span{min-width:0;overflow:hidden}",
  "html[lang=en] .clk-sm .clk-sl>span,html[lang=en] .clk-sm .clk-ss{font-size:10px;letter-spacing:0;overflow:hidden;text-overflow:ellipsis}",
  "html[lang=en] .clk-sm .clk-sl>b{letter-spacing:0;white-space:nowrap}",
  /* 11/17 第 19 輪 D P2-2：開場電影字幕（07bh #bhxPg .bx-l）字級照中文一句幾個字算、不換行；英文一句長得多 → 英文可以換行、字距收窄、行高收一點 */
  "html[lang=en] #bhxPg .bx-l,html[lang=en] #bhxPg .bx-n,html[lang=en] #bhxPg .bx-cap,html[lang=en] #bhxPg .bx-t{white-space:normal;letter-spacing:.02em;max-width:min(92vw,640px);margin-left:auto;margin-right:auto}",
  "html[lang=en] #bhxPg .bx-l{font-size:min(var(--bxfs,24px),22px);line-height:1.45;margin-bottom:.25em}",
  /* 11/17 第 20 輪 D N2：第二段電影（OP_FILM2）上方的 .fm-cap 不換行、字距 .2em、字級照 22 個中文字算 → "The Seven Stars fall like rain…" 寬 524，超出 375 */
  "html[lang=en] #bhxPg .fm-cap{white-space:normal;letter-spacing:.03em;left:16px;right:16px;font-size:min(15px,4.2vw);line-height:1.45}",
  /* 11/17 第 20 輪 E N20-1：🗺 總覽圖上六個區域標籤是直書紙籤（writing-mode:vertical-rl＋upright），英文變成一個字母一行 → 英文改橫排、自己帶紙底，靠右的兩張（練棋書院、服務亭）往左對齊紙籤右緣 */
  "html[lang=en] #stmOv .lb{writing-mode:horizontal-tb;text-orientation:mixed;width:auto!important;height:auto!important;white-space:nowrap;font-size:3.4cqw;line-height:1.2;letter-spacing:0;padding:.3em .55em;background:#F6EFE2;border:1px solid #d8c8b0;box-shadow:0 1px 3px rgba(60,40,20,.18)}",
  "html[lang=en] #stmOv .lb[data-l=acad],html[lang=en] #stmOv .lb[data-l=svc]{transform:translateX(calc(-100% + 7.5cqw))}",
  /* 11/17 第 20 輪 D N6：#/cpuroom 段位牌「Novice · 50 pts to promotion」比框長（框 max-width 46%、字不換行）→ 英文可以換行 */
  "html[lang=en] .cr-page .shp-spot b{white-space:normal;line-height:1.25;text-align:center}",
  /* 11/17 第 22 輪 S3／R22-2：第 21 輪另外畫一條同形狀的米色長條去蓋，結果標籤下面還是掛著一條空白直條（L 形）→ 改成標籤自己就是一塊招牌：
     從紙條的左上角起，至少跟紙條一樣寬（7.5cqw）、一樣高（19.8cqw），字太長就換行、置中，整條紙條都在招牌底下，看起來是一塊寫了字的紙板，不再有空白直條 */
  "html[lang=en] #stmOv .lb{z-index:1;white-space:normal!important;text-align:center;min-width:calc(7.5cqw + 2px);max-width:27cqw;min-height:calc(19.8cqw + 2px);margin:-1px 0 0 -1px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;line-height:1.15}",
  "html[lang=en] #stmOv .lb[data-l=acad],html[lang=en] #stmOv .lb[data-l=svc]{margin:-1px -1px 0 0}",
  /* 11/17 第 22 輪 S2：大廳左下出口「↩ Back to Cloud Chess Pavilion」比按鈕寬、左右被裁 → 英文出口標籤可以換行、字小一點，整段留在按鈕裡 */
  /* 11/17 第 24 輪 U1：斷網時頂欄的「📴 Offline」牌太寬，標題被擠成直排、牌子中間被時辰鐘蓋住 → 窄螢幕英文只留 📴（讀螢幕名稱照舊完整），07w8 讓牌子疊在時辰鐘上面 */
  "@media (max-width:480px){html[lang=en] #offChip{font-size:0!important;padding:6px 8px!important}html[lang=en] #offChip::before{content:\"📴\";font-size:15px;line-height:1}}",
  /* 11/17 第 24 輪 U3：開局名橫幅英文太長（Elephant Opening 左右被切）→ 字縮小、可以換行 */
  "html[lang=en] .opfx .opc{white-space:normal;max-width:92vw;box-sizing:border-box}html[lang=en] .opfx .txt b{font-size:.62em;line-height:1.12;text-align:center;white-space:normal}html[lang=en] .opfx .who{letter-spacing:.12em}",
  /* 11/17 第 24 輪 U6：名冊頁「Back to the courtyard」右邊被切、攤開的書句尾被截、紅名帖「Player…」被截 → 英文可以換行、靠右的標籤往左對齊 */
  "html[lang=en] .mf-hs span{white-space:normal;max-width:34vw;text-align:center;font-size:12px;line-height:1.2}html[lang=en] #mfDoor span{left:auto;right:0;transform:translateY(-100%)}",
  "html[lang=en] .mf-bd b,html[lang=en] .mf-bd .mf-bm{white-space:normal;overflow:visible;text-overflow:clip;font-size:11.5px;line-height:1.22}html[lang=en] .mf-me b{white-space:nowrap;font-size:11.5px;line-height:1.15;letter-spacing:0;overflow:visible;text-overflow:clip}",
  /* 11/17 第 25 輪 V4：看板最後一行被下緣切半（字再小一點、行距收）；紅名帖「Player 984D」換行後第二行被下面的 Free 蓋住 → 不換行、字縮小 */
  /* 11/17 第 25 輪 V5：375 寬斷網時英文標題被拆成「Xiangqi / Qianq… / u」，u 壓在時辰上 → 窄螢幕英文標題不在字中間斷行，最多兩行、超過就藏掉 */
  /* 11/17 第 26 輪 W1（V5 的退步）：全站 * 是 border-box，頂欄有時辰鐘時 #title 底下留 36px 給鐘的小字（07w8 #topbar.clk-on #title），max-height:2.35em 把這 36px 也算進去 → 標題只剩 40px 高、頂欄壓扁成 52px、鐘被推出畫面上緣、標題疊在時辰字上 → 有鐘時上限改成「兩行 20px＋底下 36px」＝76px（跟 1514 一樣），沒鐘時才用 2.35em */
  "@media (max-width:480px){html[lang=en] #title{overflow-wrap:normal!important;word-break:normal;max-height:2.35em;overflow:hidden!important}html[lang=en] #topbar.clk-on #title{max-height:76px}}",
  /* 12/23：標題前面的小圖示 1.3em 比行高 1.15 還高，把第一行撐高，兩行的標題第二行底下被切掉 5px（古戰場對局、結算）→ 有圖示時高度上限加上圖示多出來的；最多兩行照舊由 line-clamp 管 */
  "@media (max-width:480px){html[lang=en] #title:has(.eic){max-height:calc(2.35em + 13px)}}",
  /* 12/23：行高 1.15 比字矮，g、y、p 的尾巴落在框外被 overflow:hidden 切掉 → 框往下多 3px、外距收回 3px，頂欄高度不變；有時辰鐘的頁底下本來就有留白，不套 */
  "@media (max-width:480px){html[lang=en] #topbar:not(.clk-on) #title:not(:has(button,select,[role=tablist],.cpu-seg)){padding-bottom:3px;margin-bottom:-3px}html[lang=en] #topbar:not(.clk-on) #title:not(:has(.eic)){max-height:calc(2.35em + 3px)}}",
  "@media (max-width:480px){html[lang=en] #topbar #title:has(.cpu-seg){display:block;max-height:none;overflow:visible!important}}",
  /* 11/17 第 27 輪 X3（測試員 D）：#/lobby、#/db、#/settings 這種「標題不顯示、只留時辰鐘」的頁（07w8 clk-nt，標題字是透明的），英文兩行規則照樣把看不見的標題撐成兩行、頂欄 83px，上面空一塊 → 這種頁標題只排一行（頂欄跟中文一樣 63px） */
  "html[lang=en] #topbar.clk-nt #title{white-space:nowrap!important;-webkit-line-clamp:1;max-height:56px}",
  /* 11/17 第 28 輪 N28-5（測試員 B，同 N27-3）：320 寬英文首頁（有時辰鐘）標題被截成「Xi…／Qi…」：標題左邊讓給星晷 62px、右邊又有官階牌，兩行都只剩不到 60px →
     360 寬以下英文改成「標題一行在最上面、整條寬度，星晷和時辰字在下面」：標題不讓左邊（padding-left 6），底下讓 60px 給星晷（56＋4），一行不換；頂欄高 2＋20＋60＋2＋3＝87px。
     連線、斷網都一樣（斷網時 07w8 再在最上面多一條 24px 放離線牌）；放不下照舊由 07w8 offtFit 縮字 */
  "@media (max-width:360px){html[lang=en] #topbar.clk-on:not(.clk-nt) #title{padding-left:6px!important;padding-bottom:60px!important;white-space:nowrap!important;-webkit-line-clamp:1!important;max-height:none!important}}",
  /* 11/17 第 27 輪 N27-1（測試員 B，第 25 輪 V5 的退步）：標題位置放的是按鈕（挑戰電腦「Ranked／Practice room」分頁鈕 .cpu-seg 高 44px），V5 的 max-height:2.35em（37.6px）把鈕的下半截切掉 →
     標題裡有按鈕、選單、分頁的不限高（V5 只管純文字標題）；選擇器強度蓋過 V5 和有時辰鐘時的 76px */
  "@media (max-width:480px){html[lang=en] #topbar #title:has(button,select,[role=tablist]){max-height:none!important}}",
  /* 11/17 第 27 輪 X1：英文檢討頁的狀態列（10-db .dbst）句子比中文長，可以換行、不截斷 */
  "html[lang=en] #stat.dbst{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3;padding-top:2px;padding-bottom:2px}",
  /* 11/17 第 25 輪 R25-5：英文「🧩 The Fragment Hall Is Open」橫幅（07q2 .cpl-door，右下角）太寬，往左蓋到左下的出口 → 英文縮字、可以換行、最寬 40vw，留在右邊 */
  "html[lang=en] .cpl-door{font-size:13px;padding:8px 12px;max-width:40vw;white-space:normal;line-height:1.2;text-align:center}",
  "html[lang=en] .shp-spot.ex-spot{max-width:min(52vw,210px)}html[lang=en] .shp-spot.ex-spot b{white-space:normal;font-size:12.5px;line-height:1.2;letter-spacing:0;text-align:center}",
  /* 12/13 P3 英文小字（AGENTS.md 版面規則：玩家要讀的字最小 12px；按鈕、晶片的字不折不截，放不下就換行，不用刪節號）：上面六處英文字級小於 12px 的舊寫法留著（舊測試鎖字串），
     這一段排在最後、權重相同或更高，後寫的贏。每處都用無頭 Chrome 在 320、375、390、430、466、768、1180 寬，載真的 m.css＋這份 I18N_CSS、App 會顯示的最長英文實量過（字 ≥12、不超框、不重疊、不拆單字）。
     ① 底欄（.tabbar）10.5px → 12px：Home／Online／Library／Settings 一顆 80px 起跳，放得下一行。
     ② 分頁鈕（.st-tabs：設定四分頁、規則說明三分頁、我的戰績）11px → 12px，字距不再收；放不下就在空白處換行（圖示和字分兩行、「My／progress」），不拆單字。
        我的戰績（04-stats #sTabs）在 m.css 用 id 寫死不換行、內距 6px，英文 320～390 寬「Online」整顆被擠出外框（11px 時就超出）→ 英文時一樣可以換行、內距 2px。
     ③④ 書齋牆標籤（07z4 .mz-lb）10.5～11.5px → 12px，內距、行高收一點；字大了幾張會疊在一起，逐張讓開：消寒圖（最上面）從錨點往下長、不超出牆頂；珍品改到錨點上面、讓開千秋印譜；
        棋史卡往右挪、讓開千秋大百科和提示棋；大百科直式放寬到 21vw（「encyclopedia」放得下），iPad 橫式收到 76px（不碰園子棋友）；320 寬（≤359）再把棋罐、提示棋、棋史卡、大百科、園子棋友、珍品各挪一點。
        標籤是入口按鈕的子元素，挪的只是字牌，點選範圍不變。
     ⑤ 選難度級名（08b .lvl）、對局頂欄難度牌小字（.cpu-chip small）10px → 12px：「Expert 3 · Full strength」「Shopkeeper, full strength」在空白處換行；m.css 的 overflow-wrap:anywhere 會拆單字，英文改成放不下才拆。
     ⑥ 時辰鐘船程小字：拿掉刪節號。頂欄裡實際生效的是 00-util TAP44_CSS 的 #topbar 那條（9.5px），這裡用 #topbar.clk-on 蓋過：一律 12px：寬 ≥430 最長「⛵ Northern and Southern dynasties · Day 365 · Shuangjiang」兩行放得進星晷框；寬 <430 英文船程不寫朝代（07w8，開發者 12/13 選單），「⛵ Day 365 · Shuangjiang」兩行內；
        窄螢幕 12px 要三、四行，會頂出頂欄被切，照舊 9.5px，另案處理 */
  "html[lang=en] .tabbar button{font-size:12px;letter-spacing:0}",
  "html[lang=en] .st-tabs button{font-size:12px;letter-spacing:0;white-space:normal;line-height:1.15;text-wrap:balance}html[lang=en] #sTabs button{white-space:normal;padding-left:2px;padding-right:2px}",
  "html[lang=en] .mz-lb{padding:1px 3px}html[lang=en] .mz-lb :is(b,small),html[lang=en] :is(#mzXp,#mzCodex,#mzBox,#mzJar) .mz-lb :is(b,small){font-size:12px;line-height:1.05}",
  "html[lang=en] .mz-wall:not(.scw-l) #mzXh .mz-lb{transform:translate(-50%,0)}html[lang=en] .mz-wall:not(.scw-l) #mzZhen .mz-lb{transform:translate(-50%,-100%)}html[lang=en] #mzHist .mz-lb{transform:translate(-25%,-50%)}html[lang=en] .mz-wall:not(.scw-l) #mzCodex .mz-lb{max-width:min(21vw,90px)}html[lang=en] .scw-l #mzCodex .mz-lb{max-width:76px}",
  "@media (max-width:359px){html[lang=en] .mz-wall:not(.scw-l) #mzJar .mz-lb{transform:translate(-25%,-100%)}html[lang=en] .mz-wall:not(.scw-l) #mzBox .mz-lb{transform:translate(-20%,0)}html[lang=en] .mz-wall:not(.scw-l) #mzHist .mz-lb{transform:translate(-25%,-30%)}html[lang=en] .mz-wall:not(.scw-l) #mzZhen .mz-lb{transform:translate(-50%,-140%)}html[lang=en] .mz-wall:not(.scw-l) #mzCodex .mz-lb{transform:translate(-60%,0)}html[lang=en] .mz-wall:not(.scw-l) #mzLetter .mz-lb{transform:translate(-47%,-100%)}}",
  "html[lang=en] .lvl button span,html[lang=en] .cpu-chip small{font-size:12px;letter-spacing:0;line-height:1.2;overflow-wrap:break-word;text-wrap:balance}",
  "html[lang=en] .clk-sm .clk-sl>span,html[lang=en] .clk-sm .clk-ss{overflow:visible;text-overflow:clip}html[lang=en] .clk-sm .clk-sl>span,html[lang=en] .clk-sm .clk-ss,html[lang=en] #topbar.clk-on .clk-sm .clk-sl>span,html[lang=en] #topbar.clk-on .clk-sm .clk-ss{font-size:12px}",
  /* 12/24 英文截字、折行（AGENTS.md 版面規則）：① 大廳右下「Fragment Hall open」鈕一行放完（字改短，在 07q2），上面 R25-5 那條可以折行的寫法由這條蓋過
     ② 珍品冊、羈絆冊的等級小印：中文一個字放在 17px 圓裡，英文 Rare／Legend 超出圓圈被格子切掉 → 英文改成長條小牌、字 12px；冊頂說明的小格子只有 30px，旁邊就寫著等級名稱，英文不再疊一次小牌 */
  "html[lang=en] .cpl-door{font-size:12.5px;padding:9px 11px;max-width:none;white-space:nowrap;line-height:1.2}",
  "html[lang=en] .rd-seal{width:auto;min-width:17px;height:16px;padding:0 3px;border-width:1px;border-radius:99px;font:800 12px/1 var(--sans,sans-serif);letter-spacing:-.02em;white-space:nowrap}html[lang=en] .rd-tile>.rd-seal{display:none}",
  "html[lang=en] #stmOv .here b{margin-left:.3em}"].join("\n");

function i18nCss(){try{if(document.getElementById("i18nCss"))return;const s=document.createElement("style");s.id="i18nCss";s.textContent=I18N_CSS;(document.head||document.body).appendChild(s)}catch(e){}}
/* 英文系統、還沒選過語言：開 App 4 秒後提示一次（不自動切） */
function i18nHintOnce(){try{if(i18nSuggest()!=="en"||store.get("langHint",false))return;setTimeout(()=>{try{if(store.get("langHint",false))return;store.set("langHint",true);toast("🌐 English UI: Settings ⚙ → 🌐 (top right)")}catch(e){}},4000)}catch(e){}}
if(typeof document!=="undefined"&&document.body)i18nBoot();
/* 11/17 iMac 測試員 I P3-3：簡體只轉字形（OpenCC 台灣→大陸是逐字），用詞還是臺灣的（服务器寫成「伺服器」、屏幕寫成「萤幕」、反馈寫成「回馈」…）。
   zh.js（xiangqi-lab/src）先把整個畫面逐字轉成簡體；這裡在後面再補一層「兩岸用詞」：只在簡體模式、只換下面這些「轉完字以後的簡體寫法」，長的詞先換。
   只放電腦、網路、App 介面的用詞；不放單字（例外：OpenCC 轉出來的罕見棋子字「㐷」「伡」，見表末）、不放棋的術語（車馬炮、將軍、殘局、棋譜…都不在表裡）；「資料」只換「資料庫／資料檔／資料夾／匿名資料」這幾個確定是 data 的詞。 */
const ZH_CN_WORDS=[["意见回馈","意见反馈"],["伺服器","服务器"],["萤幕","屏幕"],["回馈","反馈"],["珐瑯","珐琅"],["影片","视频"],["软体","软件"],["硬体","硬件"],["行动网路","移动网络"],["网路","网络"],   /* zh-lint-ok：簡體模式的兩岸用詞對照表（本來就是簡體） */
  ["预设值","默认值"],["预设","默认"],["登入","登录"],["程式","程序"],["讯息","信息"],["档案","文件"],["匿名资料","匿名数据"],["资料库","数据库"],["资料档","数据文件"],["资料夹","文件夹"],   /* zh-lint-ok */
  ["介面","界面"],["支援","支持"],["设定","设置"],["帐号","账号"],["视窗","窗口"],["搜寻","搜索"],["选单","菜单"],["图示","图标"],["记忆体","内存"],["字型","字体"],["解析度","分辨率"],   /* zh-lint-ok */
  ["连结","链接"],["列印","打印"],["品质","质量"],["滑鼠","鼠标"],["线上","在线"],["储存空间","存储空间"],["储存","保存"],["简讯","短信"],["捷径","快捷方式"],["部落格","博客"],["使用者","用户"],   /* zh-lint-ok */
  ["方向钮","方向按钮"],   /* zh-lint-ok */
  /* 11/24 開發者問「英文和簡體都能正常轉換嗎」：OpenCC 把紅方的「傌」轉成擴充 A 區的罕見字「㐷」、「俥」轉成「伡」——手機常沒有字型（顯示方塊），記譜「傌八進七」變「㐷八进七」。
     大陸習慣紅黑都寫「马」「车」（马八进七、车一平二），只換這兩個罕見字，其他棋子照 OpenCC（帅、将、马、车、炮、砲、兵、卒都正常） */
  ["㐷","马"],["伡","车"],   /* zh-lint-ok */
  ["汇出","导出"],["汇入","导入"],["最佳化","优化"]];   /* zh-lint-ok */
function zhCnWords(s){s=String(s==null?"":s);for(const[a,b]of ZH_CN_WORDS)if(s.includes(a))s=s.split(a).join(b);return s}
(function(){try{if(typeof window==="undefined"||typeof document==="undefined"||!window.XQ_ZH||typeof XQ_ZH.mode!=="function"||XQ_ZH.mode()!=="cn")return;
  const AT=["placeholder","aria-label","title"],fix=n=>{const t=n.nodeValue;if(!t||!/[㐀-鿿]/.test(t))return;const u=zhCnWords(t);if(u!==t)n.nodeValue=u};
  const el=e=>{for(const a of AT){const v=e.getAttribute&&e.getAttribute(a);if(v&&/[㐀-鿿]/.test(v)){const u=zhCnWords(v);if(u!==v)e.setAttribute(a,u)}}};
  const walk=r=>{if(!r)return;if(r.nodeType===3){fix(r);return}if(r.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(r.tagName))return;el(r);r.querySelectorAll&&r.querySelectorAll("[placeholder],[aria-label],[title]").forEach(el);
    const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))fix(n)};
  const go=()=>{walk(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")fix(m.target);else if(m.type==="attributes")el(m.target);else m.addedNodes.forEach(walk)}}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:AT});
    try{const t0=document.title;setTimeout(()=>{document.title=zhCnWords(document.title||t0)},1500)}catch(e){}};
  if(document.body)go();else addEventListener("DOMContentLoaded",go)}catch(e){}})();
/* 11/18 第 30 輪 R30-2、R30-3（測試員）：英文介面小帥（src/bot3d.js）的閒聊有上千句中文（棋諺、公園故事、特級大師資料自動組的「單霞麗：上海／上海隊」…），字典翻不完，
   走路角色頭上（07w 收 xq-bot-said）、小帥自己的泡泡都冒中文。src 不動：英文介面時 ① xq-bot-said 這句翻不成整句英文就攔下（capture、比 07w 早），角色頭上不冒；
   ② 小帥自己的泡泡（.xqbot 底下沒有子元素、有字的那一層）翻譯器翻完還有中文就藏起來（下一句照常）。翻得出的照翻（勝負和、齊轍的台詞已補進字典） */
/* 11/18 第 32 輪 N32-2：英文內文的彎引號 “ ” ‘ ’ 落在中文字型（Noto Sans TC、朝代字型），畫成全形、前面空一大格（例：序幕卡 called the  “Cloud River”）。
   英文介面時，沒有中文字的文字節點，彎引號一律換成直引號 " '（翻譯器的輸出、程式裡直接寫的英文都算；有中文字的節點不動，中文介面完全不動；輸入框不動）。i18nQuote 是純函式 */
function i18nQuote(s){s=String(s==null?"":s);if(I18N_CJK.test(s)||!/[‘’“”]/.test(s))return s;return s.replace(/[“”]/g,'"').replace(/[‘’]/g,"'")}
(function(){try{if(typeof window==="undefined"||typeof document==="undefined"||i18nLang()!=="en")return;
  const fix=n=>{const p=n.parentNode;if(p&&p.nodeType===1&&/^(TEXTAREA|INPUT|SCRIPT|STYLE)$/.test(p.tagName))return;const v=n.nodeValue,u=i18nQuote(v);if(u!==v)n.nodeValue=u};
  const walk=r=>{if(!r)return;if(r.nodeType===3){fix(r);return}if(r.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(r.tagName))return;const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))fix(n)};
  const go=()=>{walk(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")fix(m.target);else m.addedNodes.forEach(walk)}}).observe(document.body,{subtree:true,childList:true,characterData:true})};
  if(document.body)go();else addEventListener("DOMContentLoaded",go)}catch(e){}})();
function i18nBotOk(s){s=String(s||"").trim();if(!s||!I18N_CJK.test(s))return true;const t=i18nText(s);return t!=null&&!I18N_CJK.test(t)}
(function(){try{if(typeof window==="undefined"||typeof document==="undefined"||i18nLang()!=="en")return;
  addEventListener("xq-bot-said",e=>{try{if(!i18nBotOk(e.detail))e.stopImmediatePropagation()}catch(x){}},true);
  let q=0;const chk=()=>{q=0;try{document.querySelectorAll(".xqbot>div").forEach(d=>{if(d.children.length||!d.textContent)return;if(I18N_CJK.test(d.textContent))d.style.opacity="0"})}catch(e){}};
  const go=()=>{try{new MutationObserver(()=>{if(!q)q=requestAnimationFrame(chk)}).observe(document.body,{subtree:true,childList:true,characterData:true})}catch(e){}};
  if(document.body)go();else addEventListener("DOMContentLoaded",go)}catch(e){}})();
