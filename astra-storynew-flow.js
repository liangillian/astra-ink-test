/* ASTRA:INK 測試服：缺口1-3 整合層
   1) 新玩家流程：登記後唯一預設進 story-new（新版 FIRST ORBIT）；
      舊版主線封存不刪（存檔/章節/入口保留在「舊版主線（封存）」），
      老玩家不被導向、不動舊進度。
   2) story-new：選項可點並保存、主線循序解鎖、支線已讀保存、
      完成獎勵與共同記憶（寫入既有 astra-pending-shared-events-v1，
      回主頁由聊天層併入共同記憶，id 去重）。
   3) FIRST ORBIT 完成獎勵真發：星墨真的入主存檔（gacha.starInk＋
      ledger），claimId 寫入 gacha.claims 防重領；無主存檔時先排隊，
      回 index 後經 __astraActions.grantStarInk 發放（不直接改 React
      記憶體中的存檔）。舊版封存章節當年完成頁寫「已記入存檔」卻未發，
      一併補發（每章一次，claimId 防重）。
   獎勵額度沿用舊主線既有尺度（章節100／全完成300），支線50；
   集中在 REWARDS 可調，未經批准不改正式服。
   2026-12-18 功能修復：底部「故事」導 story-new、重看序章/舊目錄
   標封存、主頁大卡標籤、reader 與獎勵佇列 per-player、佇列補發
   防重入且失敗不遺失。 */
(function (global) {
  "use strict";

  var SAVE_KEY = "astra-ink-share-save-v1";
  var READER_KEY = "astra-storynew-reader-v1";
  var PENDING_REWARD_KEY = "astra-storynew-pending-rewards-v1";
  var PENDING_EVENT_KEY = "astra-pending-shared-events-v1";
  var ONBOARDED_KEY = "astra-storynew-onboarded-v1";
  var PREF_KEY = "astra-mainline-pref-v1";
  var OLD_FO_KEY = "astra-first-orbit-v1";
  var REWARDS = { chapter: 100, side: 50, complete: 300, archiveChapter: 100, archiveComplete: 300 };
  var CHAPTERS = ["ch00","ch01","ch02","ch03","ch04","ch05","ch06","ch07",
                  "ch08","ch09","ch10","ch11","ch12"];
  var CH_TITLES = ["序章","第一章","第二章","第三章","第四章","第五章","第六章",
                   "第七章","第八章","第九章","第十章","第十一章","第十二章"];
  var SIDES = ["side.growth01","side.growth02","side.growth03","side.growth04",
    "side.duo01","side.duo02","side.duo03","side.duo04","side.duo05","side.duo06",
    "side.romance01","side.romance02","side.romance03","side.romance04",
    "side.life01","side.life02","side.life03","side.life04","side.life05"];
  var OLD_IDS = ["prologue","ch1","ch2","ch3","ch4","ch5","ch6","ch7","ch8",
                 "ch9","ch10","ch11","ch12","finale"];
  var ALL4 = ["viren","silas","nova","noir"];
  var CHAPTER_PEOPLE = {"ch00":ALL4,"ch01":["viren","silas"],"ch02":["viren","silas"]};
  var SIDE_PEOPLE = {
    "side.growth01":["viren"],"side.growth02":["silas"],
    "side.growth03":["nova"],"side.growth04":["noir"],
    "side.duo01":["viren","silas"],"side.duo02":["viren","nova"],
    "side.duo03":["viren","noir"],"side.duo04":["silas","nova"],
    "side.duo05":["silas","noir"],"side.duo06":["nova","noir"],
    "side.romance01":["viren"],"side.romance02":["silas"],
    "side.romance03":["nova"],"side.romance04":["noir"]
  };

  /* ---- 音樂定義：id／音檔與 index 音樂表一致（新增 id 必須同步補表，
     2026-12-17 bgm2/unspoken 缺表曾讓主頁崩潰的教訓）。音檔用與 index
     相同的正式服 assets 絕對路徑：測試服 repo 沒有 assets/，相對路徑
     會解析到 astra-ink-test/assets/... 全數 404（2026-12-18 驗收實測
     16 首＋3 封面皆 404，正式服同路徑皆 200）；載入失敗靜默停播。 ---- */
  var MUSIC_ASSET_BASE =
    "https://liangillian.github.io/astra-ink-game/assets/music/";
  var MUSIC = {
    "bgm":{title:"星夜輕音樂",src:MUSIC_ASSET_BASE+"bgm-starry-night.mp3",volume:0.32},
    "bgm2":{title:"星夜輕音樂 2",src:MUSIC_ASSET_BASE+"bgm-starry-night-2.mp3",volume:0.3},
    "ink":{title:"Ink the Stars",src:MUSIC_ASSET_BASE+"ink-the-stars.mp3",volume:0.85},
    "orbit":{title:"Orbit Line",src:MUSIC_ASSET_BASE+"orbit-line.mp3",volume:0.85},
    "velvet":{title:"Velvet Eclipse",src:MUSIC_ASSET_BASE+"velvet-eclipse.mp3",volume:0.5},
    "lunar":{title:"Lunar Code",src:MUSIC_ASSET_BASE+"lunar-code.mp3",volume:0.5},
    "shine":{title:"Shine Brighter",src:MUSIC_ASSET_BASE+"shine-brighter.mp3",volume:0.5},
    "crown":{title:"Silent Crown",src:MUSIC_ASSET_BASE+"silent-crown.mp3",volume:0.5},
    "eclipse":{title:"ECLIPSE",src:MUSIC_ASSET_BASE+"eclipse.mp3",volume:0.6},
    "overheat":{title:"OVERHEAT",src:MUSIC_ASSET_BASE+"overheat.mp3",volume:0.6},
    "checkmate-v1":{title:"CHECKMATE",src:MUSIC_ASSET_BASE+"checkmate-v1.mp3",volume:0.6},
    "checkmate-v2":{title:"CHECKMATE",src:MUSIC_ASSET_BASE+"checkmate-v2.mp3",volume:0.6},
    "sunday-v1":{title:"SUNDAY｜把今天留給自己",src:MUSIC_ASSET_BASE+"sunday-v1-activity.mp3",volume:0.6},
    "sunday-v2":{title:"SUNDAY｜把今天留給自己",src:MUSIC_ASSET_BASE+"sunday-v2-stage.mp3",volume:0.6},
    "unspoken":{title:"UNSPOKEN",src:MUSIC_ASSET_BASE+"unspoken.mp3",volume:0.6},
    "perfect-plan":{title:"PERFECT PLAN",src:MUSIC_ASSET_BASE+"perfect-plan.mp3",volume:0.6}
  };
  /* 雙人支線→雙人歌（2026-12-21 蓮批准：六首一律完成對應支線即
     全解鎖，含 SUNDAY/CHECKMATE 第二版，取消好感 60／80 門檻；
     已解鎖不收回，播放仍守兩人同場）。解鎖旗標寫 index 既有判定
     讀的鍵（不另造一套）：metKey=astra-duet-met-<k>:<saveId>；
     doneKey=astra-<k>:<saveId>；branch=舊封存 branch.unspoken。 */
  var DUO_SONGS = {
    "side.duo01":{songId:"eclipse",people:["viren","silas"],metKey:"eclipse"},
    "side.duo02":{songId:"overheat",people:["viren","nova"],doneKey:"overheat-chapter-done"},
    "side.duo03":{songId:"checkmate-v1",also:["checkmate-v2"],people:["viren","noir"],metKey:"checkmate"},
    "side.duo04":{songId:"sunday-v1",also:["sunday-v2"],people:["silas","nova"],metKey:"sunday"},
    "side.duo05":{songId:"unspoken",people:["silas","noir"],branchKey:"unspoken"},
    "side.duo06":{songId:"perfect-plan",people:["nova","noir"],doneKey:"perfect-plan-chapter-done"}
  };
  /* 既有封面圖（僅三首有定案封面；其餘雙人 CG/背景 ART PENDING，不勉強用圖）。
     完整顯示不裁切、圖中無主人公；載入失敗整塊移除不留破圖。 */
  var DUO_COVERS = {
    "side.duo02":{src:MUSIC_ASSET_BASE+"overheat-cover-v2.png",
      alt:"《OVERHEAT》封面：陸燼與夏曜安踩著滑板衝過夜晚霓虹街道"},
    "side.duo05":{src:MUSIC_ASSET_BASE+"unspoken-cover.jpg",
      alt:"《UNSPOKEN》封面：白予澈與沈律衡"},
    "side.duo06":{src:MUSIC_ASSET_BASE+"perfect-plan-cover-v1.png",
      alt:"《PERFECT PLAN》封面：夕陽街道的便利商店門口，沈律衡與夏曜安"}
  };
  /* 章節→星墨紀事（astra-core-v2 ARCHIVE 索引）：只接名稱與章節
     archiveUnlock 文案明確對得上的；ch01/02/03/06 紀事仍 candidate/
     DRAFT 待批，不擅自對應。雙人支線 archiveUnlock 亦 PENDING，
     先記 reader archive，標題定案後再接 core 索引。 */
  var CORE_KEY = "astra-core-v2";
  var CHAPTER_ARCHIVE = {"ch00":[10],"ch04":[0],"ch05":[1],"ch07":[2],
    "ch08":[3],"ch09":[4],"ch10":[6],"ch11":[5,7],"ch12":[8,9]};
  /* 選項好感（2026-12-21 蓮批准）：普通 +2／貼合性格或需求 +5／
     重要時刻 +8／不喜歡或中性 0／觸碰界線 -2。逐項標記主線 13 章
     與支線 19 篇全部 98 組、229 個選項（依 story-new-v2.json
     choiceGroups 順序，gid＝sectionId#組序，與閱讀頁 DOM 分組一致）；
     雙人選項兩人各自獨立計分、不平分。無每日上限、無終身 50 上限；
     首次計分後重讀改答案不重算（applyChoiceAffinity 防刷）。
     數值不顯示在對話/toast。未標記：side.duo05 正文 D「先回去」
     未列入 choiceGroups、閱讀頁無按鈕，不可及，故不計分；
     story-new.html 以外（舊版封存、聊天快捷選項）不在本表範圍。
     戀愛支線入口仍須先達好感資格，其內選項好感不回頭解鎖自己
     （無循環依賴）；告白暫緩/拒絕一律 0，不因非戀愛選擇扣分。 */
  var CHOICE_EFFECTS = {status:"APPROVED_2026-12-21",
    scale:{normal:2,fit:5,important:8,zero:0,boundary:-2},
    dailyCap:null,lifetimeCap:null,firstScoreOnly:true,
    unmarked:["side.duo05#0:D（正文未列 choiceGroups、無按鈕，不可及）"]};
  var CHOICE_AFFINITY = {
    "ch00#0":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:5,silas:5,nova:8,noir:5}},
    "ch00#1":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:2,silas:2,nova:2,noir:2}},
    "ch01#0":{A:{viren:2},B:{viren:5},C:{viren:5}},
    "ch01#1":{A:{viren:2},B:{viren:8},C:{viren:-2}},
    "ch02#0":{A:{viren:8},B:{viren:5}},
    "ch02#1":{A:{silas:2,viren:2},B:{silas:5,viren:2}},
    "ch03#0":{A:{noir:5,silas:2},B:{noir:5,silas:2},C:{noir:0,silas:0}},
    "ch03#1":{A:{nova:5},B:{nova:8},C:{nova:5}},
    "ch03#2":{A:{noir:5},B:{noir:8},C:{noir:5}},
    "ch04#0":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:5,silas:2,nova:5,noir:5}},
    "ch04#1":{A:{viren:2,silas:2,nova:5,noir:2},B:{viren:5,silas:2,nova:2,noir:8}},
    "ch05#0":{A:{viren:5,silas:5,nova:2,noir:5},B:{viren:2,silas:2,nova:5,noir:2}},
    "ch05#1":{A:{viren:2,silas:2,nova:5,noir:2},B:{viren:2,silas:5,nova:2,noir:5}},
    "ch06#0":{A:{viren:2,silas:2,nova:8,noir:2},B:{viren:2,silas:2,nova:5,noir:5}},
    "ch06#1":{A:{viren:2,silas:5,nova:2,noir:2},B:{viren:2,silas:2,nova:2,noir:5}},
    "ch07#0":{A:{viren:2,silas:2,nova:5,noir:5},B:{viren:2,silas:2,nova:0,noir:5}},
    "ch07#1":{A:{viren:2,silas:2,nova:5,noir:2},B:{viren:2,silas:2,nova:2,noir:5}},
    "ch08#0":{A:{viren:2,silas:2,nova:0,noir:5},B:{viren:2,silas:5,nova:5,noir:2}},
    "ch08#1":{A:{viren:0,silas:2,nova:5,noir:2},B:{viren:2,silas:5,nova:2,noir:5}},
    "ch09#0":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:5,silas:5,nova:5,noir:5}},
    "ch09#1":{A:{viren:2,silas:5,nova:2,noir:2},B:{viren:2,silas:2,nova:5,noir:2}},
    "ch10#0":{A:{nova:5},B:{nova:0,noir:2}},
    "ch10#1":{A:{nova:2},B:{nova:8}},
    "ch11#0":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:5,silas:5,nova:5,noir:5},C:{viren:5,silas:2,nova:5,noir:2}},
    "ch12#0":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:2,silas:5,nova:2,noir:5},C:{viren:5,silas:2,nova:2,noir:2}},
    "side.growth01#0":{A:{viren:5},B:{viren:2},C:{viren:0}},
    "side.growth01#1":{A:{viren:8},B:{viren:0},C:{viren:2}},
    "side.growth01#2":{A:{viren:5},B:{viren:2},C:{viren:5}},
    "side.growth01#3":{A:{viren:5},B:{viren:8},C:{viren:2}},
    "side.growth02#0":{A:{silas:5},B:{silas:8},C:{silas:2}},
    "side.growth02#1":{A:{silas:5},B:{silas:5},C:{silas:-2}},
    "side.growth02#2":{A:{silas:2},B:{silas:5},C:{silas:5,viren:2,nova:2,noir:2}},
    "side.growth02#3":{A:{silas:2},B:{silas:5},C:{silas:8}},
    "side.growth03#0":{A:{nova:0},B:{nova:8},C:{nova:2}},
    "side.growth03#1":{A:{nova:8},B:{nova:5},C:{nova:2}},
    "side.growth03#2":{A:{nova:5},B:{nova:2},C:{nova:5}},
    "side.growth03#3":{A:{nova:8},B:{nova:2},C:{nova:0}},
    "side.growth04#0":{A:{noir:5},B:{noir:2},C:{noir:5}},
    "side.growth04#1":{A:{noir:8},B:{noir:5},C:{noir:0}},
    "side.growth04#2":{A:{noir:5},B:{noir:2},C:{noir:5}},
    "side.growth04#3":{A:{noir:8},B:{noir:2},C:{noir:5}},
    "side.duo01#0":{A:{viren:5,silas:5},B:{viren:2,silas:2},C:{viren:5,silas:5}},
    "side.duo02#0":{A:{viren:2,nova:2},B:{viren:2,nova:0},C:{viren:5,nova:5}},
    "side.duo03#0":{A:{viren:2,noir:5},B:{viren:2,noir:-2},C:{viren:2,noir:5}},
    "side.duo04#0":{A:{silas:2,nova:2},B:{silas:5,nova:5},C:{silas:5,nova:2}},
    "side.duo05#0":{A:{silas:5,noir:5},B:{silas:5,noir:5},C:{silas:0,noir:0}},
    "side.duo06#0":{A:{nova:5,noir:5},B:{nova:2,noir:5},C:{nova:2,noir:2}},
    "side.romance01#0":{A:{viren:5},B:{viren:2}},
    "side.romance01#1":{A:{viren:8},B:{viren:0},C:{viren:0}},
    "side.romance01#2":{A:{viren:5},B:{viren:5}},
    "side.romance01#3":{A:{viren:5},B:{viren:2}},
    "side.romance02#0":{A:{silas:2},B:{silas:5}},
    "side.romance02#1":{A:{silas:5},B:{silas:5}},
    "side.romance02#2":{A:{silas:8},B:{silas:0},C:{silas:0}},
    "side.romance02#3":{A:{silas:5},B:{silas:5}},
    "side.romance02#4":{A:{silas:8},B:{silas:5}},
    "side.romance03#0":{A:{nova:5},B:{nova:2}},
    "side.romance03#1":{A:{nova:8},B:{nova:0},C:{nova:0}},
    "side.romance03#2":{A:{nova:5},B:{nova:2}},
    "side.romance03#3":{A:{nova:8},B:{nova:5}},
    "side.romance04#0":{A:{noir:5},B:{noir:8}},
    "side.romance04#1":{A:{noir:8},B:{noir:0},C:{noir:0}},
    "side.romance04#2":{A:{noir:5},B:{noir:5}},
    "side.romance04#3":{A:{noir:2},B:{noir:5}},
    "side.life01#0":{A:{viren:2,silas:2,nova:0,noir:5},B:{viren:2,silas:2,nova:5,noir:2}},
    "side.life01#1":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:2,silas:2,nova:5,noir:2}},
    "side.life01#2":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:2,silas:2,nova:2,noir:5}},
    "side.life01#3":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:2,silas:2,nova:0,noir:5}},
    "side.life02#0":{A:{viren:2,silas:5,nova:5,noir:5},B:{viren:2,silas:2,nova:5,noir:2}},
    "side.life02#1":{A:{nova:2,noir:2},B:{nova:2,noir:5}},
    "side.life02#2":{A:{viren:2,silas:5,nova:2,noir:2},B:{viren:2,silas:5,nova:2,noir:2}},
    "side.life02#3":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:5,silas:2,nova:5,noir:2}},
    "side.life03#0":{A:{viren:2,silas:2,nova:5,noir:2},B:{viren:2,silas:5,nova:2,noir:5}},
    "side.life03#1":{A:{viren:2,silas:8,nova:2,noir:2},B:{viren:2,silas:2,nova:5,noir:5}},
    "side.life03#2":{A:{viren:5,silas:2,nova:5,noir:2},B:{viren:2,silas:5,nova:2,noir:5}},
    "side.life03#3":{A:{viren:2,silas:2,nova:5,noir:2},B:{viren:2,silas:2,nova:2,noir:5}},
    "side.life03#4":{A:{viren:2,silas:2,nova:2,noir:8},B:{viren:5,silas:2,nova:2,noir:2}},
    "side.life04#0":{A:{silas:5},B:{silas:8}},
    "side.life04#1":{A:{nova:5},B:{nova:8}},
    "side.life04#2":{A:{noir:8},B:{noir:5}},
    "side.life04#3":{A:{viren:8},B:{viren:5}},
    "side.life04#4":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:2,silas:5,nova:2,noir:2}},
    "side.life04#5":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:5,silas:5,nova:5,noir:5}},
    "side.life04#6":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:2,silas:5,nova:2,noir:2}},
    "side.life04#7":{A:{viren:2,silas:2,nova:2,noir:2},B:{viren:5,silas:5,nova:5,noir:5}},
    "side.life04#8":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:5,silas:5,nova:5,noir:5}},
    "side.life05#0":{A:{viren:2,silas:2,nova:5,noir:2},B:{viren:2,silas:5,nova:2,noir:2}},
    "side.life05#1":{A:{viren:5,silas:5,nova:5,noir:5},B:{viren:2,silas:2,nova:2,noir:2}},
    "side.life05#2":{A:{viren:8},B:{viren:5}},
    "side.life05#3":{A:{silas:5},B:{silas:5}},
    "side.life05#4":{A:{nova:8},B:{nova:5}},
    "side.life05#5":{A:{noir:5},B:{noir:5}},
    "side.life05#6":{A:{viren:2,silas:2},B:{viren:5,silas:5}},
    "side.life05#7":{A:{silas:2,nova:2},B:{silas:5,nova:5}},
    "side.life05#8":{A:{viren:2,noir:2},B:{viren:5,noir:5}},
    "side.life05#9":{A:{viren:2,nova:2},B:{viren:5,nova:5}},
    "side.life05#10":{A:{nova:2,noir:5},B:{nova:5,noir:8}},
    "side.life05#11":{A:{silas:5,noir:5},B:{silas:5,noir:5}}
  };
  /* 戀愛支線告白組：首次選擇排入 reader.pendingConfessions，
     回主頁由 gap456 以同一告白規則（好感＋主線進度 fail-closed）
     處理；重讀改答案不重排、不翻轉已成立的交往。 */
  var ROMANCE_CONFESS_GROUPS={"side.romance01#1":"viren",
    "side.romance02#2":"silas","side.romance03#1":"nova",
    "side.romance04#1":"noir"};
  var CONFESS_CHOICE={A:"accept",B:"defer",C:"reject"};
  function queuePendingConfession(reader,gid,key){
    var member=ROMANCE_CONFESS_GROUPS[gid];
    if(!member||!CONFESS_CHOICE[key]||!isObj(reader))return false;
    if(!Array.isArray(reader.pendingConfessions))
      reader.pendingConfessions=[];
    if(reader.pendingConfessions.some(function(x){return x.gid===gid;}))
      return false;
    reader.pendingConfessions.push({gid:gid,member:member,
      choice:CONFESS_CHOICE[key],at:Date.now()});
    return true;
  }
  function choiceAffinityFor(gid,key){
    var g=CHOICE_AFFINITY[gid];
    return g&&isObj(g[key])?g[key]:null;
  }
  /* 首次計分：寫主存檔 members[].affinity（與戀愛入口同一來源），
     claim 記在主存檔 choiceAffinityClaims＋reader.choicesScored 雙保險；
     已計分（任一標記存在）改答案不重算、不倒扣。無主存檔回 pending
     且不標記，待存檔建立後由閱讀頁初始化補計。夾 0..9999。 */
  function applyChoiceAffinity(ls,gid,key,reader){
    var deltas=choiceAffinityFor(gid,key);
    if(!deltas)return {ok:false,error:"unmarked"};
    var claim="choice-affinity:"+gid;
    var save=readJSON(ls,SAVE_KEY);
    if(!isObj(save)||!isObj(save.members))
      return {ok:false,pending:true,error:"no-save"};
    if(!Array.isArray(save.choiceAffinityClaims))
      save.choiceAffinityClaims=[];
    if(save.choiceAffinityClaims.indexOf(claim)>=0||
       (reader&&isObj(reader.choicesScored)&&reader.choicesScored[gid]))
      return {ok:false,already:true,deltas:deltas};
    var applied={};
    Object.keys(deltas).forEach(function(id){
      if(!isObj(save.members[id]))save.members[id]={};
      var cur=Number(save.members[id].affinity)||0;
      save.members[id].affinity=
        Math.max(0,Math.min(9999,cur+deltas[id]));
      applied[id]=save.members[id].affinity-cur;
    });
    save.choiceAffinityClaims.push(claim);
    save.lastSavedAt=new Date().toISOString();
    if(!writeJSON(ls,SAVE_KEY,save))
      return {ok:false,pending:true,error:"write-failed"};
    if(reader){if(!isObj(reader.choicesScored))reader.choicesScored={};
      reader.choicesScored[gid]=key;}
    return {ok:true,deltas:deltas,applied:applied};
  }
  var MUSIC_PREF_KEY = "astra-storynew-music-v1";

  function isObj(v){return !!v&&typeof v==="object"&&!Array.isArray(v);}
  function readJSON(ls,k){try{var v=JSON.parse(ls.getItem(k)||"null");return v;}catch(e){return null;}}
  function writeJSON(ls,k,v){try{ls.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
  function claimIdFor(kind,id){
    if(kind==="chapter")return "storynew-"+id+"-v1";
    if(kind==="side")return "storynew-"+String(id).replace(/\./g,"-")+"-v1";
    if(kind==="complete")return "storynew-first-orbit-complete-v1";
    if(kind==="archive")return "fo-archive-"+id+"-v1";
    if(kind==="archiveComplete")return "fo-archive-complete-v1";
    return "storynew-"+kind+"-"+id+"-v1";
  }

  /* ---- per-player：與聊天同一套名字 hash 分鍵，換人不串 ---- */
  function playerKeyFor(name){
    name=String(name||"").trim();
    if(!name)return "guest";
    var h=0;
    for(var i=0;i<name.length;i++)h=((h<<5)-h+name.charCodeAt(i))|0;
    return "p"+(h>>>0).toString(36)+"-"+encodeURIComponent(name).slice(0,24);
  }
  function readerKeyFor(name){return READER_KEY+":"+playerKeyFor(name);}
  function savePlayerName(ls){
    var save=readJSON(ls,SAVE_KEY);
    return isObj(save)&&isObj(save.player)?String(save.player.name||"").trim():"";
  }
  /* reader 狀態：per-player 鍵。舊全域鍵只認領一次（認領後刪除，
     第二位玩家拿到全新狀態）；guest 狀態在登記後認領一次，
     已具名玩家的狀態絕不被另一位具名玩家認領。 */
  function loadReader(ls,name){
    var key=readerKeyFor(name);
    var cur=readJSON(ls,key);
    if(isObj(cur))return cur;
    var legacy=readJSON(ls,READER_KEY);
    if(isObj(legacy)){
      legacy.owner=playerKeyFor(name);
      writeJSON(ls,key,legacy);
      try{ls.removeItem(READER_KEY);}catch(e){}
      return legacy;
    }
    if(name){
      var guest=readJSON(ls,readerKeyFor(""));
      if(isObj(guest)){
        guest.owner=playerKeyFor(name);
        writeJSON(ls,key,guest);
        try{ls.removeItem(readerKeyFor(""));}catch(e){}
        return guest;
      }
    }
    return {};
  }
  function storeReader(ls,name,state){
    state.owner=playerKeyFor(name);
    return writeJSON(ls,readerKeyFor(name),state);
  }

  /* ---- 循序鎖：已讀永遠可重看；未讀須前一章已讀。支線須讀完第二章 ---- */
  function chapterUnlocked(sec,read){
    var i=CHAPTERS.indexOf(sec);if(i<0)return false;
    if(i===0)return true;
    read=read||[];
    return read.indexOf(sec)>=0||read.indexOf(CHAPTERS[i-1])>=0;
  }
  /* 支線逐篇門檻防劇透：戀愛/家世/歌曲後期內容不因讀完第二章全開 */
  var SIDE_REQ={"side.growth01":"ch12","side.growth02":"ch12",
    "side.growth03":"ch12","side.growth04":"ch12",
    "side.duo01":"ch09","side.duo02":"ch09","side.duo03":"ch09",
    "side.duo04":"ch09","side.duo05":"ch09","side.duo06":"ch09",
    "side.romance01":"ch12","side.romance02":"ch12",
    "side.romance03":"ch12","side.romance04":"ch12",
    "side.life01":"ch12","side.life02":"ch05","side.life03":"ch06",
    "side.life04":"ch11","side.life05":"ch12"};
  function sideRequiredChapter(sideId){return SIDE_REQ[sideId]||"ch12";}
  /* 戀愛支線（2026-12-21 批准）：主線進度＋該成員好感資格
     （門檻與告白同一來源，預設 100，可配置）才開放；已讀不收回。
     ctx={affinity:{viren,silas,nova,noir},confessAffinity}。 */
  var ROMANCE_SIDE_MEMBER={"side.romance01":"viren","side.romance02":"silas",
    "side.romance03":"nova","side.romance04":"noir"};
  var ROMANCE_GATE={requiredChapter:"ch12",affinityFrom:"confessAffinity",
    defaultAffinity:100};
  function sideUnlocked(sideId,read,sideRead,ctx){
    if(sideRead&&sideRead[sideId])return true;
    if((read||[]).indexOf(sideRequiredChapter(sideId))<0)return false;
    var member=ROMANCE_SIDE_MEMBER[sideId];
    if(member){
      var need=ctx&&Number(ctx.confessAffinity)>0
        ?Number(ctx.confessAffinity):ROMANCE_GATE.defaultAffinity;
      var aff=ctx&&ctx.affinity?Number(ctx.affinity[member])||0:0;
      if(aff<need)return false;
    }
    return true;
  }
  /* 主存檔好感（戀愛門檻讀同一資料來源，不各算各的） */
  function affinityFromSave(ls){
    var save=readJSON(ls,SAVE_KEY),out={};
    ALL4.forEach(function(id){
      var rec=isObj(save)&&isObj(save.members)?save.members[id]:null;
      out[id]=rec&&typeof rec.affinity==="number"?rec.affinity:0;
    });
    return out;
  }
  function nextUnread(read){
    for(var i=0;i<CHAPTERS.length;i++)
      if((read||[]).indexOf(CHAPTERS[i])<0)return CHAPTERS[i];
    return "";
  }

  /* ---- 選項文字解析（純函式，供測試） ---- */
  var OPT_RE=/^([ABC])(?:[.．]\s*|(?=[「（]))(.+)$/;
  function parseOptionLine(text){
    var m=String(text||"").trim().match(OPT_RE);
    return m?{key:m[1],text:m[1]+". "+m[2].trim()}:null;
  }
  function parseCombined(text){
    var t=String(text||"").trim();
    if(t.indexOf("／")<0)return null;
    var parts=t.split("／").map(function(s){return s.trim();});
    var label="",opts=[];
    parts.forEach(function(p,i){
      var m=p.match(/^(.*?)([ABC])[.．]\s*(.+)$/);
      if(!m)return;
      if(i===0&&m[1])label=m[1].replace(/[—\-：:]\s*$/,"").trim();
      opts.push({key:m[2],text:m[2]+". "+m[3].trim()});
    });
    return opts.length>=2?{label:label,options:opts}:null;
  }
  function parseEmbedded(text){
    var t=String(text||"");
    if(t.indexOf("**選項")<0||t.indexOf("\n")<0)return null;
    var lines=t.split("\n"),head=-1;
    for(var i=0;i<lines.length;i++)
      if(/^\*\*選項/.test(lines[i].trim())){head=i;break;}
    if(head<0)return null;
    var opts=[];
    for(var j=head+1;j<lines.length;j++){
      var o=parseOptionLine(lines[j]);if(o)opts.push(o);
    }
    if(opts.length<2)return null;
    return {narrative:lines.slice(0,head).join("\n").trim(),
            label:lines[head].trim().replace(/\*\*/g,""),options:opts};
  }
  function isChoiceLabel(text){
    var t=String(text||"").trim();
    return /^選項[：:]/.test(t)||/^\*\*選項/.test(t)||/^選項[一二三]/.test(t)||
           /選項\*\*$/.test(t);
  }

  /* ---- 獎勵真發（直接寫主存檔版；story-new 頁使用） ---- */
  function grantDirect(ls,claimId,amount,source,now){
    amount=Math.floor(Number(amount)||0);
    if(!claimId||amount<=0)return {ok:false,error:"bad-claim"};
    var save=readJSON(ls,SAVE_KEY);
    if(!isObj(save)||!isObj(save.gacha))return {ok:false,pending:true,error:"no-save"};
    var g=save.gacha;
    if(!Array.isArray(g.claims))g.claims=[];
    if(g.claims.indexOf(claimId)>=0)return {ok:false,already:true,amount:0};
    g.claims.push(claimId);
    g.starInk=(Number(g.starInk)||0)+amount;
    if(!Array.isArray(save.ledger))save.ledger=[];
    var nid=Number(save.nextLedgerId)||
      save.ledger.reduce(function(a,e){return Math.max(a,(Number(e&&e.id)||0)+1);},1);
    save.ledger.push({id:nid,delta:amount,balanceAfter:g.starInk,source:source,
      createdAt:new Date(now||Date.now()).toISOString()});
    save.nextLedgerId=nid+1;
    save.lastSavedAt=new Date(now||Date.now()).toISOString();
    if(!writeJSON(ls,SAVE_KEY,save)){
      return {ok:false,pending:true,error:"write-failed"};
    }
    return {ok:true,amount:amount,balance:g.starInk};
  }
  function queueReward(ls,claimId,amount,source,owner){
    var q=readJSON(ls,PENDING_REWARD_KEY);
    if(!Array.isArray(q))q=[];
    var own=owner||playerKeyFor(savePlayerName(ls));
    if(q.some(function(x){return x.claimId===claimId&&
      (x.owner||"guest")===own;}))return q;
    q.push({claimId:claimId,amount:amount,source:source,at:Date.now(),
      owner:own});
    writeJSON(ls,PENDING_REWARD_KEY,q);
    return q;
  }
  /* 發獎入口：先真發；無存檔/寫入失敗才排隊（claimId 去重，不重領） */
  function award(ls,claimId,amount,source,now){
    var r=grantDirect(ls,claimId,amount,source,now);
    if(r.pending)queueReward(ls,claimId,amount,source);
    return r;
  }
  /* 佇列補發（純邏輯，grantFn 回 Promise<{ok,already}>）：
     - 只發目前玩家的項目；guest 項目登記後可領（同一人流程），
       另一位具名玩家的項目原樣保留、絕不發給目前玩家。
     - 成功或已領過才移除；失敗保留該項與後續，下次再試，不遺失。
     - 逐項依序發，避免平行重複。回傳 {granted,kept,failed}。 */
  function flushQueue(ls,grantFn,currentName){
    var q=readJSON(ls,PENDING_REWARD_KEY);
    if(!Array.isArray(q)||!q.length)
      return Promise.resolve({granted:0,kept:0,failed:false});
    var own=playerKeyFor(currentName);
    var mine=[],keep=[];
    q.forEach(function(item){
      var o=item&&item.owner?item.owner:"guest";
      if(o===own||o==="guest")mine.push(item);else keep.push(item);
    });
    var granted=0,failed=false;
    function persist(rest){
      writeJSON(ls,PENDING_REWARD_KEY,keep.concat(rest));
    }
    function next(i){
      if(i>=mine.length){persist([]);return {granted:granted,
        kept:keep.length,failed:failed};}
      var item=mine[i];
      return Promise.resolve()
        .then(function(){return grantFn(item);})
        .then(function(res){
          if(res&&(res.ok||res.already)){granted+=res.ok?item.amount:0;
            return next(i+1);}
          failed=true;persist(mine.slice(i));
          return {granted:granted,kept:keep.length+mine.length-i,
            failed:true};
        })
        .catch(function(){
          failed=true;persist(mine.slice(i));
          return {granted:granted,kept:keep.length+mine.length-i,
            failed:true};
        });
    }
    return next(0);
  }
  function chapterReward(sec){
    var i=CHAPTERS.indexOf(sec);
    return {claimId:claimIdFor("chapter",sec),amount:REWARDS.chapter,
      source:"主線・"+(CH_TITLES[i]||sec)+"完成獎勵"};
  }
  function sideReward(sideId,title){
    return {claimId:claimIdFor("side",sideId),amount:REWARDS.side,
      source:"支線・"+(title||sideId)+"完成獎勵"};
  }
  function completeReward(){
    return {claimId:claimIdFor("complete"),amount:REWARDS.complete,
      source:"FIRST ORBIT 主線全章完成獎勵"};
  }
  /* 舊版封存補發計畫：只算真的讀完（skipped 不算），全讀完再加完成獎勵 */
  function archiveRewardPlan(oldFo){
    var read=isObj(oldFo)&&isObj(oldFo.read)?oldFo.read:{};
    var plan=[];
    OLD_IDS.forEach(function(id){
      if(read[id]===true)plan.push({claimId:claimIdFor("archive",id),
        amount:REWARDS.archiveChapter,source:"FIRST ORBIT 先前的篇章・完成獎勵"});
    });
    if(plan.length===OLD_IDS.length)plan.push({claimId:claimIdFor("archiveComplete"),
      amount:REWARDS.archiveComplete,source:"FIRST ORBIT 先前的篇章・全章完成獎勵"});
    return plan;
  }

  /* ---- 共同記憶：排入既有 pending 佇列（聊天層併入、id 去重） ---- */
  function queueMemory(ls,ev){
    var q=readJSON(ls,PENDING_EVENT_KEY);
    if(!Array.isArray(q))q=[];
    if(q.some(function(x){return x&&x.id===ev.id;}))return false;
    q.push(ev);
    return writeJSON(ls,PENDING_EVENT_KEY,q.slice(-60));
  }
  function memoryEvent(sec,title,choiceTexts){
    var people=CHAPTER_PEOPLE[sec]||SIDE_PEOPLE[sec]||ALL4;
    var content="讀完《"+title+"》";
    if(choiceTexts&&choiceTexts.length)
      content+="；你的選擇："+choiceTexts.join("；");
    return {id:"storynew-"+String(sec).replace(/\./g,"-"),
      content:content.slice(0,220),summary:content.slice(0,220),
      participants:people.slice(),source:"story-new",type:"story",
      time:Date.now()};
  }

  /* ---- 場景音樂判定（純函式）：未解鎖不播、雙人歌僅該兩人同場、
     未發行/未解鎖個人歌不提前播（ch02 清唱、ch03、ch07、ch08 依
     musicCues 只用輕音樂）。序章整首 Ink the Stars；其餘章節輕音樂
     鋪底，章內段落切歌見下方 MUSIC_ANCHORS（段落錨點）。 ---- */
  function canPlayDuo(songId,present,unlockedIds){
    var sideId=Object.keys(DUO_SONGS).filter(function(k){
      var d=DUO_SONGS[k];
      return d.songId===songId||(d.also||[]).indexOf(songId)>=0;})[0];
    if(!sideId)return false;
    if((unlockedIds||[]).indexOf(songId)<0)return false;
    var pair=DUO_SONGS[sideId].people;
    return Array.isArray(present)&&present.length===2&&
      pair.every(function(p){return present.indexOf(p)>=0;});
  }
  function sceneMusicFor(secId,unlockedIds){
    if(secId==="ch00")return "ink";
    var duo=DUO_SONGS[secId];
    if(duo&&canPlayDuo(duo.songId,SIDE_PEOPLE[secId],unlockedIds))
      return duo.songId;
    return "bgm";
  }
  function unlockedSongIds(reader){
    return isObj(reader)&&isObj(reader.songUnlocks)
      ?Object.keys(reader.songUnlocks):[];
  }

  /* ---- 章內段落切歌錨點（r 版）：只接正文／musicCues 明確寫出
     「播放／響起／唱／輕音樂接上或停下」的段落；僅提及歌名、創作
     進度、Demo 片段者不播（ch09 §31 六首依序播放依 musicCues 其餘
     五首不提前完整播放、ch03 舞曲/Demo 片段與 ch06 Demo 無素材、
     ch07 OVERHEAT 僅伏筆、ch08 不提前播 Ink，皆不設錨點）。
     match 為該段落正文子字串（段內唯一，測試逐一核對 story-new.html）；
     捲動越過錨點段落即切歌，往回捲回上一錨點／段首音樂。
     kind：performance=劇情內演出/播放事件（序章、ch09 整首、ch10 MV
     與彩排、ch11 舞台，照序章既有先例不以歌單解鎖擋劇情本身）；
     group/personal/duo=背景音用法，須已解鎖才播，否則退回輕音樂
     （個人/團體專輯歌以讀完 ch11 出道發行或 songUnlocks 為解鎖；
     雙人歌僅已解鎖且該兩人同場，present 須恰為該兩人）；
     bgm/bgm2=輕音樂；silence=正文明寫音樂停下/無歌，淡出停播。 ---- */
  var PERSONAL_SONGS = {"velvet":"viren","lunar":"silas",
    "shine":"nova","crown":"noir"};
  var MUSIC_ANCHORS = [
    {sec:"ch00",match:"是《Ink the Stars》。不是鋼琴開頭",song:"ink",kind:"performance",basis:"序章第一首從頭唱到尾"},
    {sec:"ch00",match:"中場休息時，強烈的燈光退下去，輕音樂慢慢接上",song:"bgm",kind:"bgm",basis:"中場輕音樂接上"},
    {sec:"ch00",match:"輕音樂停下，燈光重新亮起",song:null,kind:"silence",basis:"後半場輕音樂停下（未指名歌曲，不捏造）"},
    {sec:"ch00",match:"《Orbit Line》的前奏響起來",song:"orbit",kind:"performance",basis:"安可《Orbit Line》前奏響起"},
    {sec:"ch00",match:"歌聲結束後，掌聲久久沒有停",song:"bgm",kind:"bgm",basis:"歌聲結束、散場回輕音樂"},
    {sec:"ch01",match:"酒吧的音樂換了一首，更慢了",song:"bgm2",kind:"bgm",basis:"酒吧音樂換更慢一首（musicCues 選項後換更慢一首）"},
    {sec:"ch02",match:"他沒有伴奏，就站在會客室中央",song:null,kind:"silence",basis:"陸燼清唱音樂完全退場（musicCues 明文，不配未解鎖個人歌）"},
    {sec:"ch02",match:"我想做的，是一個四人男團",song:"bgm",kind:"bgm",basis:"企劃說明段輕音樂緩緩回來（musicCues）"},
    {sec:"ch08",match:"深夜，我回自己住處前",song:null,kind:"silence",basis:"深夜無背景音樂（musicCues）"},
    {sec:"ch08",match:"隔天集合，陸燼照常遲到三分鐘",song:"bgm",kind:"bgm",basis:"隔天回日常輕音樂"},
    {sec:"ch09",match:"完成版《Ink the Stars》整首播放",song:"ink",kind:"performance",basis:"§34 完成版整首播放（musicCues 明文）"},
    {sec:"ch09",match:"歌放完，工作室安靜了幾秒",song:"bgm",kind:"bgm",basis:"歌放完回輕音樂"},
    {sec:"ch10",match:"正式拍攝開始。《Ink the Stars》的前奏響起",song:"ink",kind:"performance",basis:"MV 拍攝前奏響起（musicCues MV 段播放工作版）"},
    {sec:"ch10",match:"拍攝空檔，行銷企劃部主管",song:"bgm",kind:"bgm",basis:"拍攝空檔回輕音樂"},
    {sec:"ch10",match:"第一次完整彩排，夏曜安的走位慢了半拍",song:"ink",kind:"performance",basis:"彩排音樂重新響起（musicCues 彩排段播放伴奏）"},
    {sec:"ch10",match:"彩排結束，陳柏哲把注意事項逐條交代完",song:"bgm",kind:"bgm",basis:"彩排結束回輕音樂"},
    {sec:"ch10",match:"露台上夜風很涼",song:null,kind:"silence",basis:"露台段無歌（musicCues）"},
    {sec:"ch11",match:"燈光暗下，前奏響起",song:"ink",kind:"performance",basis:"舞台段《Ink the Stars》整首完整播放 §16–§23（musicCues）"},
    {sec:"ch11",match:"最後一個音落下，四個人定格在結束隊形",song:"bgm",kind:"bgm",basis:"舞台結束後回輕音樂（musicCues）"},
    {sec:"side.growth01",match:"音樂響起，他走進燈光裡",song:"velvet",kind:"personal",present:["viren","silas","nova","noir"],basis:"三週年舞台唱到《Velvet Eclipse》尾音（SE127 後已發行中心曲）"},
    {sec:"side.growth02",match:"《Lunar Code》的四拍安靜落下時",song:"lunar",kind:"personal",present:["viren","silas","nova","noir"],basis:"特別舞台《Lunar Code》四拍安靜（SE129 已發行曲重編）"},
    {sec:"side.growth02",match:"演出結束，四個人回到後台。白予澈接過毛巾",song:"bgm",kind:"bgm",basis:"演出結束回輕音樂"},
    {sec:"side.growth03",match:"出道 Showcase。《Shine Brighter》的前奏響起",song:"shine",kind:"personal",present:["viren","silas","nova","noir"],basis:"出道 Showcase 前奏響起（SE127.08.12 後已發行）"},
    {sec:"side.growth03",match:"SE128，新人獎之後，夏曜安接到一檔綜藝",song:"bgm",kind:"bgm",basis:"時間跳至 SE128 日常回輕音樂"},
    {sec:"side.growth03",match:"演唱會當天，《Shine Brighter》的前奏響起",song:"shine",kind:"personal",present:["viren","silas","nova","noir"],basis:"三週年演唱會前奏響起"},
    {sec:"side.growth03",match:"演出結束，後台。夏曜安抱著水瓶",song:"bgm",kind:"bgm",basis:"演出結束回輕音樂"},
    {sec:"side.growth04",match:"《Silent Crown》的新詞唱出來的時候",song:"crown",kind:"personal",present:["viren","silas","nova","noir"],basis:"特別舞台新詞唱出（SE129 已發行曲）"},
    {sec:"side.growth04",match:"演出結束，四個人回到後台。沈律衡接過水",song:"bgm",kind:"bgm",basis:"演出結束回輕音樂"},
    {sec:"side.duo01",match:"這一遍，陸燼把進歌的時間往後留了半拍",song:"eclipse",kind:"duo",present:["viren","silas"],basis:"定版段完整播放（musicCues；爭執段不放完整歌曲）"},
    {sec:"side.duo02",match:"第二局開始前，夏曜安先做了兩個深呼吸",song:"overheat",kind:"duo",present:["viren","nova"],basis:"第二局起墊《OVERHEAT》（musicCues）"},
    {sec:"side.duo03",match:"後半局下得快了起來",song:"checkmate-v1",kind:"duo",present:["viren","noir"],basis:"後半局墊《CHECKMATE》（musicCues）"},
    {sec:"side.duo04",match:"回程的路上，夏曜安靠在椅背上哼歌",song:"sunday-v1",kind:"duo",present:["silas","nova"],basis:"回程哼唱引入第一版（musicCues；舞台第二版留舞台段）"},
    {sec:"side.duo05",match:"雨聲慢慢小了。白予澈彈完最後一段",song:"unspoken",kind:"duo",present:["silas","noir"],basis:"共通結尾後完整播放（musicCues）"},
    {sec:"side.duo06",match:"下午，他們真的什麼都沒做。便利商店門口",song:"perfect-plan",kind:"duo",present:["nova","noir"],basis:"河邊段引入《PERFECT PLAN》（musicCues）"},
    {sec:"side.life05",match:"出道舞台的燈亮起之前",song:"ink",kind:"group",present:ALL4,basis:"每則播放對應歌曲（musicCues）；出道舞台段"},
    {sec:"side.life05",match:"演唱會結束後的深夜，四個人不約而同聚到露台",song:"orbit",kind:"group",present:ALL4,basis:"安可唱《Orbit Line》段（musicCues 每則對應）"},
    {sec:"side.life05",match:"深夜的練習室，陸燼一個人對著鏡子練《Velvet Eclipse》",song:"velvet",kind:"personal",present:["viren"],basis:"個人歌僅該成員同場（musicCues）"},
    {sec:"side.life05",match:"錄音室裡，白予澈在彈《Lunar Code》的前奏",song:"lunar",kind:"personal",present:["silas"],basis:"個人歌僅該成員同場（musicCues）"},
    {sec:"side.life05",match:"練習室的午後，夏曜安對著鏡子練《Shine Brighter》",song:"shine",kind:"personal",present:["nova"],basis:"個人歌僅該成員同場（musicCues）"},
    {sec:"side.life05",match:"深夜的客廳，沈律衡一個人坐在沙發上，戴著耳機聽《Silent Crown》",song:"crown",kind:"personal",present:["noir"],basis:"個人歌僅該成員同場（musicCues）"},
    {sec:"side.life05",match:"錄音室裡，陸燼和白予澈在錄《ECLIPSE》的和聲段",song:"eclipse",kind:"duo",present:["viren","silas"],basis:"雙人歌僅該兩人同場（musicCues）"},
    {sec:"side.life05",match:"休假日，夏曜安硬拉著白予澈出門",song:"sunday-v1",kind:"duo",present:["silas","nova"],basis:"雙人歌僅該兩人同場（musicCues）"},
    {sec:"side.life05",match:"宿舍客廳，陸燼和沈律衡在下棋",song:"checkmate-v1",kind:"duo",present:["viren","noir"],basis:"雙人歌僅該兩人同場（musicCues）"},
    {sec:"side.life05",match:"休息日，陸燼和夏曜安在滑板場較勁",song:"overheat",kind:"duo",present:["viren","nova"],basis:"雙人歌僅該兩人同場（musicCues）"},
    {sec:"side.life05",match:"沈律衡把行程排到分秒不差",song:"perfect-plan",kind:"duo",present:["nova","noir"],basis:"雙人歌僅該兩人同場（musicCues）"},
    {sec:"side.life05",match:"雨夜的宿舍客廳，白予澈和沈律衡並排坐在落地窗邊",song:"unspoken",kind:"duo",present:["silas","noir"],basis:"雙人歌僅該兩人同場（musicCues）"}
  ];
  function anchorsFor(secId){
    return MUSIC_ANCHORS.filter(function(a){return a.sec===secId;});
  }
  /* 專輯歌解鎖：讀完 ch11（出道發行）或已記入 songUnlocks。
     未解鎖不作背景音；劇情內 performance 事件不受此擋（見上）。 */
  function albumSongUnlocked(songId,ctx){
    ctx=ctx||{};
    if((ctx.unlockedIds||[]).indexOf(songId)>=0)return true;
    var debut=CHAPTERS.indexOf("ch11");
    return (ctx.readChapters||[]).some(function(id){
      return CHAPTERS.indexOf(id)>=debut;});
  }
  function canPlayPersonal(songId,present,ctx){
    var owner=PERSONAL_SONGS[songId];
    if(!owner)return false;
    if(Array.isArray(present)&&present.length&&
       present.indexOf(owner)<0)return false;
    return albumSongUnlocked(songId,ctx);
  }
  /* 錨點實際播什麼（純函式）：未解鎖雙人/個人/團體背景音退回輕音樂，
     silence 回 null（淡出停播）。ctx={unlockedIds,readChapters}。 */
  function musicAtAnchor(anchor,ctx){
    if(!anchor)return "bgm";
    if(anchor.kind==="silence")return null;
    if(anchor.kind==="bgm"||anchor.kind==="performance")return anchor.song;
    if(anchor.kind==="duo")
      return canPlayDuo(anchor.song,anchor.present,
        (ctx||{}).unlockedIds)?anchor.song:"bgm";
    if(anchor.kind==="personal")
      return canPlayPersonal(anchor.song,anchor.present,ctx)
        ?anchor.song:"bgm";
    if(anchor.kind==="group")
      return albumSongUnlocked(anchor.song,ctx)?anchor.song:"bgm";
    return "bgm";
  }
  /* 段內位置→音樂：anchorIndex=-1 為段首（第一個錨點之前）。
     有錨點的段落段首一律輕音樂（雙人支線爭執/引入前不先播雙人歌、
     成長支線未發行段不先播個人歌），序章段首整首 Ink 先例保留；
     無錨點段落沿用 sceneMusicFor。 */
  function musicAtPosition(secId,anchorIndex,ctx){
    var list=anchorsFor(secId);
    if(!list.length)
      return sceneMusicFor(secId,(ctx||{}).unlockedIds);
    if(anchorIndex==null||anchorIndex<0)
      return secId==="ch00"?"ink":"bgm";
    return musicAtAnchor(list[Math.min(anchorIndex,list.length-1)],ctx);
  }
  /* 雙人歌解鎖：寫 index 既有旗標鍵、冪等防重領；saveId 取主存檔
     （裝置存檔預設 share-local，與 index 未登入預設一致）。 */
  function duoUnlockKey(ls,duo){
    if(duo.branchKey)return OLD_FO_KEY+":branch."+duo.branchKey;
    var save=readJSON(ls,SAVE_KEY);
    var saveId=isObj(save)&&typeof save.saveId==="string"&&save.saveId
      ?save.saveId:"share-local";
    if(duo.metKey)return "astra-duet-met-"+duo.metKey+":"+saveId;
    return "astra-"+duo.doneKey+":"+saveId;
  }
  function duoSongIds(duo){return [duo.songId].concat(duo.also||[]);}
  function unlockDuoSong(ls,sideId){
    var duo=DUO_SONGS[sideId];
    if(!duo)return {ok:false,error:"not-duo"};
    var title=MUSIC[duo.songId].title,songIds=duoSongIds(duo);
    if(duo.branchKey){
      var old=readJSON(ls,OLD_FO_KEY);
      if(!isObj(old))old={};
      if(!isObj(old.branch))old.branch={};
      if(old.branch[duo.branchKey])
        return {ok:false,already:true,songId:duo.songId,songIds:songIds,title:title};
      old.branch[duo.branchKey]=true;
      if(!writeJSON(ls,OLD_FO_KEY,old))
        return {ok:false,error:"write-failed",songId:duo.songId,songIds:songIds,title:title};
      return {ok:true,songId:duo.songId,songIds:songIds,title:title};
    }
    var key=duoUnlockKey(ls,duo);
    try{
      if(ls.getItem(key)==="1")
        return {ok:false,already:true,songId:duo.songId,songIds:songIds,title:title,key:key};
      ls.setItem(key,"1");
    }catch(e){return {ok:false,error:"write-failed",songId:duo.songId,songIds:songIds,title:title};}
    return {ok:true,songId:duo.songId,songIds:songIds,title:title,key:key};
  }
  /* 星墨紀事解鎖：併入 astra-core-v2 archiveUnlocked（保留其他欄位、
     冪等）；core 載入時 merge defaults，partial 寫入安全。 */
  function unlockArchive(ls,indices){
    var core=readJSON(ls,CORE_KEY);
    if(!isObj(core))core={};
    if(!Array.isArray(core.archiveUnlocked))core.archiveUnlocked=[];
    var added=[];
    (indices||[]).forEach(function(i){
      if(core.archiveUnlocked.indexOf(i)<0){
        core.archiveUnlocked.push(i);added.push(i);}
    });
    if(added.length&&!writeJSON(ls,CORE_KEY,core))
      return {ok:false,added:[],error:"write-failed"};
    return {ok:true,added:added};
  }

  /* ---- 新玩家判定（純函式）：登記後、無任何舊進度、未導向過 ---- */
  function isNewPlayer(state){
    if(!state||!state.name)return false;
    if(state.onboarded)return false;
    if(state.oldProgress)return false;
    if(state.storyNewRead>0)return false;
    return true;
  }
  function hasOldProgress(save,oldFo){
    var st=isObj(save)&&isObj(save.story)?save.story:{};
    if(st.completed||Number(st.chapter)>1||Number(st.step)>0)return true;
    /* 任何遊玩痕跡都算老玩家（換裝置雲端同步途中也不誤導向） */
    if(isObj(save)){
      if(Number(save.day)>1)return true;
      var g=isObj(save.gacha)?save.gacha:{};
      if(Number(g.totalPulls)>0)return true;
      if(isObj(g.cards)&&Object.keys(g.cards).length)return true;
      var mem=isObj(save.members)?save.members:{};
      var aff=Object.keys(mem).reduce(function(a,id){
        return a+(Number(mem[id]&&mem[id].affinity)||0);},0);
      if(aff>0)return true;
    }
    var read=isObj(oldFo)&&isObj(oldFo.read)?oldFo.read:{};
    return OLD_IDS.some(function(id){return !!read[id];});
  }

  var api={SAVE_KEY:SAVE_KEY,READER_KEY:READER_KEY,
    PENDING_REWARD_KEY:PENDING_REWARD_KEY,PENDING_EVENT_KEY:PENDING_EVENT_KEY,
    ONBOARDED_KEY:ONBOARDED_KEY,REWARDS:REWARDS,CHAPTERS:CHAPTERS,
    CH_TITLES:CH_TITLES,SIDES:SIDES,OLD_IDS:OLD_IDS,
    chapterUnlocked:chapterUnlocked,sideUnlocked:sideUnlocked,sideRequiredChapter:sideRequiredChapter,
    SIDE_REQ:SIDE_REQ,ROMANCE_SIDE_MEMBER:ROMANCE_SIDE_MEMBER,ROMANCE_GATE:ROMANCE_GATE,
    affinityFromSave:affinityFromSave,duoSongIds:duoSongIds,
    nextUnread:nextUnread,parseOptionLine:parseOptionLine,
    parseCombined:parseCombined,parseEmbedded:parseEmbedded,
    isChoiceLabel:isChoiceLabel,grantDirect:grantDirect,queueReward:queueReward,
    award:award,flushQueue:flushQueue,playerKeyFor:playerKeyFor,
    readerKeyFor:readerKeyFor,loadReader:loadReader,storeReader:storeReader,
    chapterReward:chapterReward,sideReward:sideReward,
    completeReward:completeReward,archiveRewardPlan:archiveRewardPlan,
    queueMemory:queueMemory,memoryEvent:memoryEvent,
    MUSIC:MUSIC,MUSIC_ASSET_BASE:MUSIC_ASSET_BASE,
    DUO_SONGS:DUO_SONGS,DUO_COVERS:DUO_COVERS,
    CHAPTER_ARCHIVE:CHAPTER_ARCHIVE,CHOICE_EFFECTS:CHOICE_EFFECTS,
    CHOICE_AFFINITY:CHOICE_AFFINITY,choiceAffinityFor:choiceAffinityFor,
    applyChoiceAffinity:applyChoiceAffinity,
    ROMANCE_CONFESS_GROUPS:ROMANCE_CONFESS_GROUPS,
    queuePendingConfession:queuePendingConfession,
    CORE_KEY:CORE_KEY,MUSIC_PREF_KEY:MUSIC_PREF_KEY,
    canPlayDuo:canPlayDuo,sceneMusicFor:sceneMusicFor,
    MUSIC_ANCHORS:MUSIC_ANCHORS,PERSONAL_SONGS:PERSONAL_SONGS,
    anchorsFor:anchorsFor,albumSongUnlocked:albumSongUnlocked,
    canPlayPersonal:canPlayPersonal,musicAtAnchor:musicAtAnchor,
    musicAtPosition:musicAtPosition,
    unlockedSongIds:unlockedSongIds,unlockDuoSong:unlockDuoSong,
    unlockArchive:unlockArchive,
    isNewPlayer:isNewPlayer,hasOldProgress:hasOldProgress,claimIdFor:claimIdFor};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  global.AstraStoryNewFlow=api;

  if(typeof document==="undefined"||typeof localStorage==="undefined")return;
  var ls=localStorage;

  function toast(msg){
    var d=document.getElementById("sn-flow-toast");
    if(!d){d=document.createElement("div");d.id="sn-flow-toast";
      d.setAttribute("role","status");
      d.style.cssText="position:fixed;left:50%;bottom:calc(3.95rem + env(safe-area-inset-bottom,0px) + 12px);transform:translateX(-50%);"+
        "z-index:10000;background:#2c1e4d;color:#f4f1ff;border:1px solid #a78bfa;pointer-events:none;"+
        "border-radius:999px;padding:10px 18px;font-weight:700;max-width:92vw;"+
        "text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45)";
      document.body.appendChild(d);}
    d.textContent=msg;d.style.display="block";
    clearTimeout(d._t);d._t=setTimeout(function(){d.style.display="none";},2400);
  }
  function readerState(){
    var s=loadReader(ls,savePlayerName(ls));
    if(!isObj(s))s={};
    if(!isObj(s.choices))s.choices={};
    if(!isObj(s.sideRead))s.sideRead={};
    if(!Array.isArray(s.memories))s.memories=[];
    if(!isObj(s.songUnlocks))s.songUnlocks={};
    if(!Array.isArray(s.archive))s.archive=[];
    return s;
  }
  function saveReader(s){s.updatedAt=Date.now();
    storeReader(ls,savePlayerName(ls),s);}
  function mainRead(){
    if(global.AstraStoryProgress){
      try{var v=global.AstraStoryProgress.legacyView(ls);
        if(v&&Array.isArray(v.read))return v.read;}catch(e){}
    }
    var p=readJSON(ls,"astra-storynew-progress-v1");
    return p&&Array.isArray(p.read)?p.read:[];
  }

  /* ================= story-new 閱讀頁 ================= */
  function initReader(){
    var secs=CHAPTERS.map(function(id){return document.getElementById(id);})
      .filter(Boolean);
    if(!secs.length)return false;
    var sideSecs=SIDES.map(function(id){return document.getElementById(id);})
      .filter(Boolean);
    var st=readerState();
    /* 補計：先前已選但未計分（功能上線前/當時無主存檔）的選擇，
       首次計分一次；已計分者 applyChoiceAffinity 內部擋下不重算。 */
    Object.keys(st.choices).forEach(function(gid){
      var c=st.choices[gid];
      if(c&&c.key&&applyChoiceAffinity(ls,gid,c.key,st).ok)
        queuePendingConfession(st,gid,c.key);
    });
    saveReader(st);

    var css=document.createElement("style");css.id="sn-flow-css";
    css.textContent=
      ".sn-choices{display:flex;flex-direction:column;gap:8px;margin:12px 0}"+
      ".sn-choice-btn{text-align:left;background:#3a2a6b;color:#f2eefc;"+
      "border:1px solid rgba(196,167,255,.45);border-radius:12px;padding:12px 14px;"+
      "font:inherit;line-height:1.6;cursor:pointer;width:100%}"+
      ".sn-choice-btn[aria-pressed=\"true\"]{background:#6d4fc2;border-color:#e8c87a;"+
      "box-shadow:0 0 0 1px #e8c87a inset}"+
      ".sn-choice-label{color:#e8c87a;font-weight:800;margin:14px 0 4px}"+
      ".sn-locked>*:not(h2):not(.sn-lock-note){display:none!important}"+
      ".sn-lock-note{background:#241b45;border:1px dashed rgba(196,167,255,.6);"+
      "border-radius:12px;padding:14px;color:#cfc4f5}"+
      ".sn-done-bar{margin-top:18px;border-top:1px solid rgba(196,167,255,.35);"+
      "padding-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}"+
      ".sn-done-btn{background:#e8c87a;color:#241b45;border:0;border-radius:999px;"+
      "padding:12px 20px;font:inherit;font-weight:900;cursor:pointer}"+
      ".sn-done-btn[disabled]{opacity:.55;cursor:default}"+
      ".sn-next-btn{background:transparent;color:#e8c87a;border:1px solid #e8c87a;"+
      "border-radius:999px;padding:11px 18px;font:inherit;font-weight:800;cursor:pointer}"+
      "#sn-nav a.sn-nav-locked{opacity:.45}"+
      ".sn-read-tag{color:#ffe9a8;font-weight:800}"+
      ".sn-branch[hidden]{display:none!important}"+
      ".sn-branch-hint{color:#a99bd8;font-size:.88rem;margin:2px 0 10px}"+
      ".sn-cg{margin:12px 0}.sn-cg img{display:block;width:100%;height:auto;"+
      "object-fit:contain;border-radius:12px}"+
      "#sn-music-btn{position:fixed;right:14px;"+
      "bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:10001;"+
      "background:#2c1e4d;color:#f4f1ff;border:1px solid #a78bfa;"+
      "border-radius:999px;padding:10px 16px;font:inherit;font-weight:700;"+
      "cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.45)}";
    document.head.appendChild(css);

    /* ---- 開發文案清理：字數/複審/DRAFT 不外露給玩家 ---- */
    function cleanDevCopy(){
      document.title="FIRST ORBIT・主線故事";
      var h1=document.querySelector("main h1");
      if(h1)h1.textContent="FIRST ORBIT 主線故事";
      document.querySelectorAll("main > p").forEach(function(p){
        var t=p.textContent||"";
        if(t.indexOf("測試服")>=0&&t.indexOf("舊版保留")>=0)
          p.textContent="從招募開始，一步一步陪他們走到出道舞台。";
        var a=p.querySelector('a[href="#side-stories"]');
        if(a)a.textContent="↓ 支線故事";
      });
      var sideLink=document.querySelector('#sn-nav a[href="#side-stories"]');
      if(sideLink)sideLink.textContent="支線故事";
      document.querySelectorAll("section .meta").forEach(function(m){
        var t=(m.textContent||"").trim();
        if(/字|Gemini|複審|DRAFT|審查/.test(t)){
          var keep=t.split("｜")[0].trim();
          if(keep&&!/字|Gemini|複審|DRAFT/.test(keep))m.textContent=keep;
          else m.remove();
        }
      });
      document.querySelectorAll("section p,main > p").forEach(function(p){
        var t=(p.textContent||"").trim();
        if(t.length<220&&/DRAFT|待蓮審查|APPROVED DRAFT|正式服未動|未部署/.test(t))
          p.remove();
      });
      var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),ns=[],nd;
      while((nd=walker.nextNode()))ns.push(nd);
      ns.forEach(function(t){
        if(t.nodeValue.indexOf("**")>=0)
          t.nodeValue=t.nodeValue.split("**").join("");
      });
    }
    cleanDevCopy();

    /* ---- 選項結果：選了才顯示該分支，未選分支不先寫出來 ---- */
    var branchByGroup={};
    function registerBranch(gid,key,el){
      if(!branchByGroup[gid])branchByGroup[gid]={};
      var arr=(branchByGroup[gid][key]=branchByGroup[gid][key]||[]);
      if(arr.indexOf(el)<0)arr.push(el);
      el.classList.add("sn-branch");el.dataset.branchKey=key;
      var saved=st.choices[gid];
      el.hidden=!(saved&&saved.key===key);
    }
    function refreshBranches(gid){
      var saved=st.choices[gid];
      var map=branchByGroup[gid]||{};
      Object.keys(map).forEach(function(k){
        map[k].forEach(function(el){el.hidden=!(saved&&saved.key===k);});
      });
      document.querySelectorAll(
        '.sn-branch-hint[data-choice-group="'+gid+'"]')
        .forEach(function(h){h.hidden=!!saved;});
    }
    function splitBranchPara(gid,p){
      var text=p.textContent||"";
      var re=/（選([ABC])）/g,m,parts=[],last=0,lastKey=null;
      while((m=re.exec(text))){
        if(lastKey)parts.push({key:lastKey,text:text.slice(last,m.index).trim()});
        else if(m.index>0)parts.push({key:null,text:text.slice(0,m.index).trim()});
        lastKey=m[1];last=m.index+m[0].length;
      }
      if(lastKey)parts.push({key:lastKey,text:text.slice(last).trim()});
      if(parts.filter(function(x){return x.key;}).length<2)return false;
      parts.forEach(function(part){
        if(!part.text)return;
        var np=document.createElement("p");
        np.className=p.className;np.textContent=part.text;
        p.parentNode.insertBefore(np,p);
        if(part.key)registerBranch(gid,part.key,np);
      });
      p.remove();
      return true;
    }
    function hideBranches(sec){
      var children=[].slice.call(sec.children);
      for(var i=0;i<children.length;i++){
        var el=children[i];
        if(!el.classList||!el.classList.contains("sn-choices"))continue;
        var gid=el.dataset.choiceGroup;
        var btns=el.querySelectorAll(".sn-choice-btn");
        var next=children[i+1];
        var handled=false;
        if(next&&next.tagName==="P"&&/（選[ABC]）/.test(next.textContent||""))
          handled=splitBranchPara(gid,next);
        if(!handled&&btns.length===1&&next&&next.tagName==="P"&&
           !next.classList.contains("meta")){
          /* 支線交錯排版：按鈕後第一段是該選項的反應 */
          registerBranch(gid,btns[0].dataset.choiceKey,next);
          handled=true;
        }
        if(!handled&&btns.length>=2){
          var n1=children[i+1],n2=children[i+2],n3=children[i+3];
          if(n1&&n2&&n3&&n1.tagName==="P"&&n2.tagName==="P"&&
             /^(不管|無論)/.test((n3.textContent||"").trim())){
            registerBranch(gid,btns[0].dataset.choiceKey,n1);
            registerBranch(gid,btns[1].dataset.choiceKey,n2);
            handled=true;
          }
        }
        if(handled&&branchByGroup[gid]&&!st.choices[gid]){
          var hint=document.createElement("p");
          hint.className="sn-branch-hint";hint.dataset.choiceGroup=gid;
          hint.textContent="選一個，看看接下來會發生什麼。";
          el.parentNode.insertBefore(hint,el.nextSibling);
        }
      }
    }

    /* ---- 選項可點化 ---- */
    var groupsBySec={};
    function cleanChoiceLabel(label){
      var t=String(label||"").replace(/\*\*/g,"").trim();
      if(!t||/背景：|音樂：|CG|分支|世界線|知情|存檔/.test(t))return "";
      var m=t.match(/^選項[一二三四五](?:（([^）]*)）)?$/);
      if(m)return (m[1]&&!/操作者|玩家|影響|記憶/.test(m[1]))?m[1]:"";
      return t.replace(/^選項[：:]/,"").replace(/[—\-]+\s*$/,"").trim();
    }
    function makeChoices(secId,label,options,anchor){
      label=cleanChoiceLabel(label);
      var idx=(groupsBySec[secId]=groupsBySec[secId]||[]).length;
      var gid=secId+"#"+idx;
      groupsBySec[secId].push(gid);
      var wrap=document.createElement("div");wrap.className="sn-choices";
      wrap.dataset.choiceGroup=gid;
      if(anchor.dataset&&anchor.dataset.snBranch)wrap.dataset.snBranch=anchor.dataset.snBranch;
      if(label){var lab=document.createElement("p");
        lab.className="sn-choice-label";lab.textContent=label;wrap.appendChild(lab);}
      options.forEach(function(o){
        var b=document.createElement("button");b.type="button";
        b.className="sn-choice-btn";b.textContent=o.text;
        b.dataset.choiceKey=o.key;
        var saved=st.choices[gid];
        b.setAttribute("aria-pressed",saved&&saved.key===o.key?"true":"false");
        b.addEventListener("click",function(){
          st.choices[gid]={key:o.key,text:o.text,at:Date.now()};
          var scored=applyChoiceAffinity(ls,gid,o.key,st);
          if(scored.ok)queuePendingConfession(st,gid,o.key);
          saveReader(st);
          wrap.querySelectorAll(".sn-choice-btn").forEach(function(x){
            x.setAttribute("aria-pressed",x===b?"true":"false");});
          toast("已記錄你的選擇："+o.text);
          refreshBranches(gid);
          refreshDoneBars();
        });
        wrap.appendChild(b);
      });
      anchor.parentNode.insertBefore(wrap,anchor.nextSibling);
      return wrap;
    }
    function makeChoiceButton(secId,gid,o,anchor){
      var wrap=document.createElement("div");wrap.className="sn-choices";
      wrap.dataset.choiceGroup=gid;
      var b=document.createElement("button");b.type="button";
      b.className="sn-choice-btn";b.textContent=o.text;
      b.dataset.choiceKey=o.key;
      var saved=st.choices[gid];
      b.setAttribute("aria-pressed",saved&&saved.key===o.key?"true":"false");
      b.addEventListener("click",function(){
        st.choices[gid]={key:o.key,text:o.text,at:Date.now()};
        var scored=applyChoiceAffinity(ls,gid,o.key,st);
        if(scored.ok)queuePendingConfession(st,gid,o.key);
        saveReader(st);
        document.querySelectorAll(
          '.sn-choices[data-choice-group="'+gid+'"] .sn-choice-btn')
          .forEach(function(x){
            x.setAttribute("aria-pressed",
              x.dataset.choiceKey===o.key?"true":"false");});
        toast("已記錄你的選擇："+o.text);
        refreshBranches(gid);
        refreshDoneBars();
      });
      wrap.appendChild(b);
      anchor.parentNode.insertBefore(wrap,anchor.nextSibling);
      return wrap;
    }
    function transformSection(sec){
      var secId=sec.id;
      var paras=[].slice.call(sec.querySelectorAll(":scope > p"));
      var i=0;
      while(i<paras.length){
        var p=paras[i],text=p.textContent||"";
        var emb=parseEmbedded(text);
        if(emb){ /* 主線內嵌選項：敘述保留、選項變按鈕 */
          p.textContent=emb.narrative;
          makeChoices(secId,emb.label,emb.options,p);
          i++;continue;
        }
        var comb=p.classList.contains("choice")?parseCombined(text):null;
        if(comb){makeChoices(secId,comb.label,comb.options,p);
          p.remove();i++;continue;}
        if(isChoiceLabel(text)){
          /* 標籤段＋後續 A/B/C 段（可跨多個標籤段） */
          var labels=[text.trim().replace(/\*\*/g,"")],opts=[],j=i+1,last=p;
          while(j<paras.length){
            var t2=paras[j].textContent||"";
            var o=parseOptionLine(t2);
            if(o){opts.push(o);last=paras[j];j++;continue;}
            if(isChoiceLabel(t2)&&!opts.length){
              labels.push(t2.trim().replace(/\*\*/g,""));last=paras[j];j++;continue;}
            break;
          }
          if(opts.length>=2){
            makeChoices(secId,labels[labels.length-1],opts,last);
            for(var k=i;k<j;k++)paras[k].remove();
            i=j;continue;
          }
        }
        if(p.classList.contains("choice")&&parseOptionLine(text)){
          /* 支線交錯排版：選項段與反應段交替（A→反應→B→反應→C）。
             按鈕留在原地（反應就在下面），同組互斥以 key 順序分組：
             key 回到 A 或倒退即新的一組。 */
          var o2=parseOptionLine(text);
          if(sec._snGroup===undefined||o2.key==="A"||o2.key<=sec._snLastKey){
            sec._snGroup=(groupsBySec[secId]=groupsBySec[secId]||[]).length;
            groupsBySec[secId].push(secId+"#"+sec._snGroup);
          }
          sec._snLastKey=o2.key;
          makeChoiceButton(secId,secId+"#"+sec._snGroup,o2,p);
          p.remove();i++;continue;
        }
        i++;
      }
    }
    secs.concat(sideSecs).forEach(transformSection);
    secs.concat(sideSecs).forEach(hideBranches);
    /* 資料層分支標註（成長/雙人多段反應、戀愛告白三分支與交往後日常）：
       data-sn-branch="secId#groupIdx:key"，未選分支全隱藏、匯合段不標 */
    document.querySelectorAll("[data-sn-branch]").forEach(function(el){
      var m=/^(.+):([ABC])$/.exec(el.dataset.snBranch||"");
      if(m)registerBranch(m[1],m[2],el);
    });
    cleanDevCopy();

    /* ---- 雙人封面圖：完整不裁切；未解鎖段落由 .sn-locked 隱藏 ---- */
    Object.keys(DUO_COVERS).forEach(function(sideId){
      var sec=document.getElementById(sideId);
      if(!sec||sec.querySelector(".sn-cg"))return;
      var fig=document.createElement("figure");fig.className="sn-cg";
      var img=document.createElement("img");
      img.src=DUO_COVERS[sideId].src;img.alt=DUO_COVERS[sideId].alt;
      img.loading="lazy";
      img.addEventListener("error",function(){fig.remove();});
      fig.appendChild(img);
      var h=sec.querySelector("h2");
      if(h&&h.nextSibling)sec.insertBefore(fig,h.nextSibling);
      else sec.appendChild(fig);
    });

    /* ---- 場景音樂：捲到哪段播哪段、章內越過段落錨點切歌
       （MUSIC_ANCHORS；往回捲切回上一錨點/段首）、未解鎖段落不播、
       換歌淡入淡出不閃黑、離開頁面停、切背景暫停回來恢復、自動
       播放被擋等首次操作再播。開關偏好保存；主動關閉維持關閉。 ---- */
    var musicOn=true;
    try{musicOn=ls.getItem(MUSIC_PREF_KEY)!=="off";}catch(e){}
    var audio=new Audio();audio.loop=true;audio.preload="none";
    var curSecId="",curSongId="",curAnchorIdx=-1,curMusicKey="";
    var fadeTimer=null,gestureArmed=false;
    /* 錨點段落定位：以正文子字串找段內第一個命中的直接子段落，
       不依賴段落序號（選項轉換會增刪段落）。找不到的錨點跳過不誤播，
       完整性由 astra-music-anchor.test.js 對 story-new.html 核對。 */
    var anchorEls={};
    secs.concat(sideSecs).forEach(function(sec){
      var list=anchorsFor(sec.id);
      if(!list.length)return;
      var paras=[].slice.call(sec.querySelectorAll(":scope > p"));
      anchorEls[sec.id]=list.map(function(anchor,idx){
        var el=paras.filter(function(p){
          return (p.textContent||"").indexOf(anchor.match)>=0;})[0]||null;
        if(el)el.dataset.snMusicAnchor=anchor.song||"silence";
        return {anchor:anchor,el:el,idx:idx};
      }).filter(function(x){return !!x.el;});
    });
    var musicBtn=document.createElement("button");musicBtn.type="button";
    musicBtn.id="sn-music-btn";
    function paintMusicBtn(){
      musicBtn.textContent=musicOn?"音樂：開":"音樂：關";
      musicBtn.setAttribute("aria-pressed",musicOn?"true":"false");
      musicBtn.setAttribute("aria-label",musicOn?"關閉場景音樂":"開啟場景音樂");
    }
    paintMusicBtn();document.body.appendChild(musicBtn);
    function fadeTo(target,done){
      clearInterval(fadeTimer);
      var from=audio.volume,start=Date.now();
      fadeTimer=setInterval(function(){
        var x=Math.min(1,(Date.now()-start)/600);
        audio.volume=Math.max(0,Math.min(1,from+(target-from)*x));
        if(x>=1){clearInterval(fadeTimer);if(done)done();}
      },50);
    }
    function tryPlay(){
      if(!musicOn||!curSongId)return;
      var p=audio.play();
      if(p&&p.catch)p.catch(function(){armGesture();});
    }
    function armGesture(){
      if(gestureArmed)return;gestureArmed=true;
      var retry=function(){
        gestureArmed=false;
        document.removeEventListener("pointerdown",retry,true);
        document.removeEventListener("keydown",retry,true);
        tryPlay();
      };
      document.addEventListener("pointerdown",retry,true);
      document.addEventListener("keydown",retry,true);
    }
    function musicCtx(){
      return {unlockedIds:unlockedSongIds(st),readChapters:mainRead()};
    }
    /* 播目前位置（段落＋錨點序號，-1=段首）的音樂。
       同位置不重播；同歌不重啟只補音量；silence 淡出停播；
       音樂關閉時仍記錄目前位置，重新開啟接回該處的歌。 */
    function playPosition(secId,anchorIdx,force){
      var key=secId+"#"+anchorIdx;
      if(key===curMusicKey&&!force)return;
      curMusicKey=key;curSecId=secId;curAnchorIdx=anchorIdx;
      var songId=musicAtPosition(secId,anchorIdx,musicCtx());
      if(songId===curSongId){
        if(songId&&musicOn){
          /* 淡出中被切背景/關音樂打斷時 src 可能還停在上一首，
             同歌分支也要核對 src，否則會播錯歌且同位置永不自癒 */
          if(audio.src!==MUSIC[songId].src)loadSong(songId);
          else{tryPlay();fadeTo(MUSIC[songId].volume);}
        }
        return;
      }
      curSongId=songId;
      if(!songId){ /* silence：淡出後停，不閃黑 */
        if(audio.paused||!audio.src)audio.pause();
        else fadeTo(0,function(){audio.pause();});
        return;
      }
      var def=MUSIC[songId];
      if(!def){audio.pause();return;}
      var swap=function(){loadSong(songId);};
      if(audio.paused||!audio.src)swap();
      else fadeTo(0,swap);
    }
    /* 以閱讀帶（視窗 42% 高）判定目前段落與已越過的最後錨點；
       鎖定段落不切歌（不劇透未解鎖內容），段落之間維持現況。 */
    function evalMusicPosition(force){
      var bandY=(window.innerHeight||0)*0.42;
      var all=secs.concat(sideSecs),cur=null;
      for(var i=0;i<all.length;i++){
        var r=all[i].getBoundingClientRect();
        if(r.top<=bandY&&r.bottom>bandY){cur=all[i];break;}
      }
      if(!cur){
        if(!curSecId)playPosition("ch00",-1,force);
        return;
      }
      if(cur.dataset.snLocked==="1")return;
      var idx=-1,list=anchorEls[cur.id]||[];
      for(var j=0;j<list.length;j++){
        var el=list[j].el;
        if(el.hidden||!el.getClientRects().length)continue;
        if(el.getBoundingClientRect().top<=bandY)idx=list[j].idx;
      }
      playPosition(cur.id,idx,force);
    }
    /* 載入指定歌並淡入。同 src 不重設（silence 後回同一首輕音樂
       不從頭重播）；src 不同才換檔。 */
    function loadSong(songId){
      var def=MUSIC[songId];if(!def){audio.pause();return;}
      if(audio.src!==def.src){
        audio.src=def.src;
        audio.onerror=function(){audio.pause();};
      }
      audio.volume=0;
      tryPlay();if(musicOn)fadeTo(def.volume);
    }
    /* 回前景/回頁面恢復：核對 src 與目前歌一致、音量補回目標值
       （淡入中被打斷時音量會停在中途，不補就一直小聲）。 */
    function resumeMusic(){
      if(!musicOn||!curSongId)return;
      var def=MUSIC[curSongId];if(!def)return;
      if(audio.src!==def.src)loadSong(curSongId);
      else{tryPlay();fadeTo(def.volume);}
    }
    function stopMusic(){
      clearInterval(fadeTimer);audio.pause();
      /* 淡出換歌中途被停（切背景/關音樂/pagehide）：swap 回呼已被
         clearInterval 吃掉，先把 src 對齊目前歌（保持暫停、音量 0），
         回來才播對歌，不停在上一首。 */
      var def=curSongId?MUSIC[curSongId]:null;
      if(def&&audio.src!==def.src){
        audio.src=def.src;audio.volume=0;
        audio.onerror=function(){audio.pause();};
      }
    }
    musicBtn.addEventListener("click",function(){
      musicOn=!musicOn;paintMusicBtn();
      try{ls.setItem(MUSIC_PREF_KEY,musicOn?"on":"off");}catch(e){}
      if(musicOn)evalMusicPosition(true);
      else stopMusic();
    });
    var musicEvalQueued=false;
    function queueMusicEval(){
      if(musicEvalQueued)return;musicEvalQueued=true;
      var done=false;
      var run=function(){
        if(done)return;done=true;musicEvalQueued=false;
        evalMusicPosition(false);
      };
      /* rAF 在背景分頁/headless 可能停滯，setTimeout 保底競速 */
      if(window.requestAnimationFrame)window.requestAnimationFrame(run);
      setTimeout(run,80);
    }
    var secObserver=new IntersectionObserver(function(){
      queueMusicEval();
    },{rootMargin:"-40% 0px -55% 0px"});
    secs.concat(sideSecs).forEach(function(s){secObserver.observe(s);});
    Object.keys(anchorEls).forEach(function(secId){
      anchorEls[secId].forEach(function(x){secObserver.observe(x.el);});
    });
    window.addEventListener("scroll",queueMusicEval,{passive:true});
    window.addEventListener("resize",queueMusicEval);
    document.addEventListener("visibilitychange",function(){
      if(document.hidden)stopMusic();
      else resumeMusic();
    });
    window.addEventListener("pagehide",stopMusic);
    window.addEventListener("pageshow",resumeMusic);

    /* ---- 已完成進度回補：接線前讀完的雙人支線/章節，旗標與紀事
       補寫（冪等、不跳提示、不重領獎勵） ---- */
    (function backfillUnlocks(){
      var changed=false;
      Object.keys(DUO_SONGS).forEach(function(sideId){
        var ids=duoSongIds(DUO_SONGS[sideId]);
        if(st.sideRead[sideId]&&ids.some(function(id){
             return !st.songUnlocks[id];})){
          var r=unlockDuoSong(ls,sideId);
          if(r.ok||r.already){
            ids.forEach(function(id){
              if(!st.songUnlocks[id])
                st.songUnlocks[id]=st.sideRead[sideId];});
            changed=true;
          }
        }
      });
      mainRead().forEach(function(secId){
        if(CHAPTER_ARCHIVE[secId])unlockArchive(ls,CHAPTER_ARCHIVE[secId]);
      });
      if(changed)saveReader(st);
    })();

    /* ---- 完成列：讀完才標已讀＋發獎＋共同記憶 ---- */
    function titleOf(sec){
      var h=sec.querySelector("h2");
      return h?h.textContent.trim():sec.id;
    }
    function choicesAnswered(secId){
      return (groupsBySec[secId]||[]).every(function(g){
        if(st.choices[g])return true;
        /* 藏在未選分支裡的選項組（如戀愛交往後日常）不擋讀完 */
        var w=document.querySelector('.sn-choices[data-choice-group="'+g+'"]');
        var bm=w&&w.dataset.snBranch&&/^(.+):([ABC])$/.exec(w.dataset.snBranch);
        if(bm){var sel=st.choices[bm[1]];if(!sel||sel.key!==bm[2])return true;}
        return false;
      });
    }
    function choiceTexts(secId){
      return (groupsBySec[secId]||[]).map(function(g){
        return st.choices[g]?st.choices[g].text:"";}).filter(Boolean);
    }
    function recordMemory(secId,title){
      var ev=memoryEvent(secId,title,choiceTexts(secId));
      if(st.memories.some(function(m){return m.id===ev.id;}))return;
      st.memories.push({id:ev.id,text:ev.content,at:Date.now()});
      saveReader(st);
      queueMemory(ls,ev);
    }
    function awardMsg(r,amount){
      if(r.ok)return "星墨 +"+amount+" 已入帳（餘額 "+r.balance+"）";
      if(r.already)return "這份獎勵已經領過了";
      return "星墨 +"+amount+"，回到主頁後入帳";
    }
    function recordArchive(secId,title){
      if(st.archive.some(function(a){return a.id===secId;}))return false;
      st.archive.push({id:secId,title:title,at:Date.now()});
      saveReader(st);
      return true;
    }
    function completeChapter(sec){
      var secId=sec.id;
      if(global.AstraStoryProgress)
        global.AstraStoryProgress.mark(ls,secId,"read");
      else{
        var p=readJSON(ls,"astra-storynew-progress-v1")||{read:[],last:""};
        if(p.read.indexOf(secId)<0)p.read.push(secId);
        p.last=secId;writeJSON(ls,"astra-storynew-progress-v1",p);
      }
      var rw=chapterReward(secId);
      var r=award(ls,rw.claimId,rw.amount,rw.source);
      recordMemory(secId,titleOf(sec));
      recordArchive(secId,titleOf(sec));
      var msg="本章讀完・"+awardMsg(r,rw.amount);
      if(CHAPTER_ARCHIVE[secId]){
        var ar=unlockArchive(ls,CHAPTER_ARCHIVE[secId]);
        if(ar.ok&&ar.added.length)msg+="；星墨紀事已收藏";
      }
      if(mainRead().length>=CHAPTERS.length){
        var cr=completeReward();
        var r2=award(ls,cr.claimId,cr.amount,cr.source);
        msg+="；全章完成・"+awardMsg(r2,cr.amount);
      }
      toast(msg);
      refreshLocks();refreshDoneBars();
      /* 讀完 ch11 起專輯歌解鎖，重估目前位置音樂 */
      evalMusicPosition(true);
      var navCount=document.getElementById("sn-count");
      if(navCount)navCount.textContent="已讀 "+mainRead().length+"／"+CHAPTERS.length+" 章";
    }
    function completeSide(sec){
      st.sideRead[sec.id]=Date.now();saveReader(st);
      var rw=sideReward(sec.id,titleOf(sec));
      var r=award(ls,rw.claimId,rw.amount,rw.source);
      recordMemory(sec.id,titleOf(sec));
      recordArchive(sec.id,titleOf(sec));
      var msg="這篇讀完了・"+awardMsg(r,rw.amount);
      if(DUO_SONGS[sec.id]){
        var ur=unlockDuoSong(ls,sec.id);
        if(ur.ok||ur.already){
          (ur.songIds||[ur.songId]).forEach(function(id){
            if(!st.songUnlocks[id])st.songUnlocks[id]=Date.now();});
          saveReader(st);
          if(ur.ok)msg+="；《"+ur.title+"》收進歌單了";
          /* 解鎖當下重估目前位置：已越過雙人錨點且兩人同場立刻換播，
             還在錨點之前維持輕音樂（不提前播）。 */
          evalMusicPosition(true);
        }
      }
      toast(msg);
      refreshLocks();refreshDoneBars();
    }
    var doneBars={};
    function addDoneBar(sec,isSide){
      var bar=document.createElement("div");bar.className="sn-done-bar";
      var btn=document.createElement("button");btn.type="button";
      btn.className="sn-done-btn";bar.appendChild(btn);
      var tag=document.createElement("span");tag.className="sn-read-tag";
      bar.appendChild(tag);
      if(!isSide){
        var idx=CHAPTERS.indexOf(sec.id);
        if(idx>=0&&idx<CHAPTERS.length-1){
          var nx=document.createElement("button");nx.type="button";
          nx.className="sn-next-btn";nx.textContent="下一章 →";
          nx.addEventListener("click",function(){
            var t=document.getElementById(CHAPTERS[idx+1]);
            if(t)t.scrollIntoView({behavior:"smooth",block:"start"});
          });
          bar.appendChild(nx);
        }
      }
      btn.addEventListener("click",function(){
        if(isSide)completeSide(sec);else completeChapter(sec);
      });
      sec.appendChild(bar);
      doneBars[sec.id]={bar:bar,btn:btn,tag:tag,isSide:isSide,sec:sec};
    }
    secs.forEach(function(s){addDoneBar(s,false);});
    sideSecs.forEach(function(s){addDoneBar(s,true);});
    function refreshDoneBars(){
      var read=mainRead();
      Object.keys(doneBars).forEach(function(id){
        var d=doneBars[id];
        var done=d.isSide?!!st.sideRead[id]:read.indexOf(id)>=0;
        var answered=choicesAnswered(id);
        d.btn.disabled=done||!answered;
        d.btn.textContent=done?"✓ 已讀完（獎勵已領）"
          :(!answered?"先做出選擇，再按讀完"
            :(d.isSide?"讀完這篇・領星墨 +"+REWARDS.side
                      :"讀完本章・領星墨 +"+REWARDS.chapter));
        d.tag.textContent=done?"已讀":"";
      });
    }

    /* ---- 循序鎖 ---- */
    function lockNote(sec,msg){
      var n=sec.querySelector(".sn-lock-note");
      if(!n){n=document.createElement("p");n.className="sn-lock-note";
        var h=sec.querySelector("h2");
        if(h&&h.nextSibling)sec.insertBefore(n,h.nextSibling);
        else sec.appendChild(n);}
      n.textContent=msg;
    }
    function refreshLocks(){
      var read=mainRead();
      secs.forEach(function(sec,i){
        var open=chapterUnlocked(sec.id,read);
        sec.classList.toggle("sn-locked",!open);
        sec.dataset.snLocked=open?"":"1";
        var h=sec.querySelector("h2");
        if(h&&!h.dataset.snTitle)h.dataset.snTitle=h.textContent;
        if(!open){
          if(h)h.textContent="🔒 故事尚未展開";
          sec.setAttribute("aria-label","故事尚未展開");
          lockNote(sec,"這段故事尚未展開。先陪他們走完眼前的路吧。");
        }else{
          if(h&&h.dataset.snTitle)h.textContent=h.dataset.snTitle;
          sec.removeAttribute("aria-label");
          var n=sec.querySelector(".sn-lock-note");if(n)n.remove();
        }
      });
      var sideCtx={affinity:affinityFromSave(ls),
        confessAffinity:(global.AstraCore&&
          global.AstraCore.confessThreshold)
          ?global.AstraCore.confessThreshold(
             readJSON(ls,CORE_KEY)):ROMANCE_GATE.defaultAffinity};
      sideSecs.forEach(function(sec,idx){
        var open=sideUnlocked(sec.id,read,st.sideRead,sideCtx);
        sec.classList.toggle("sn-locked",!open);
        sec.dataset.snLocked=open?"":"1";
        var h=sec.querySelector("h2");
        if(h&&!h.dataset.snTitle)h.dataset.snTitle=h.textContent;
        if(!open){
          /* 未解鎖不顯示原標題，避免家世/戀愛等標題本身劇透 */
          if(h)h.textContent="🔒 故事尚未展開";
          sec.setAttribute("aria-label","故事尚未展開");
          lockNote(sec,"這段故事尚未展開。隨著主線往前走，會在合適的時候遇見它。");
        }else{
          if(h&&h.dataset.snTitle)h.textContent=h.dataset.snTitle;
          sec.removeAttribute("aria-label");
          var n=sec.querySelector(".sn-lock-note");if(n)n.remove();
        }
      });
      document.querySelectorAll("#sn-nav a[data-ch]").forEach(function(a){
        var open=chapterUnlocked(a.dataset.ch,read);
        a.classList.toggle("sn-nav-locked",!open);
        a.setAttribute("aria-disabled",open?"false":"true");
        if(open)a.removeAttribute("aria-label");
        else a.setAttribute("aria-label","故事尚未展開");
      });
      var sideHead=document.getElementById("side-stories");
      if(sideHead){
        var doneCount=SIDES.filter(function(id){return st.sideRead[id];}).length;
        sideHead.textContent="支線故事（已讀 "+doneCount+"／19 篇）";
      }
    }
    document.addEventListener("click",function(e){
      var a=e.target.closest&&e.target.closest("#sn-nav a[data-ch]");
      if(a&&a.getAttribute("aria-disabled")==="true"){
        e.preventDefault();
        toast("這段故事尚未展開。");
      }
    },true);

    /* ---- 共同記憶清單（本機可見，回主頁同步進聊天記憶） ---- */
    function renderMemories(){
      var old=document.getElementById("sn-memories");
      if(old)old.remove();
      if(!st.memories.length)return;
      var box=document.createElement("section");box.id="sn-memories";
      var h=document.createElement("h2");h.textContent="共同記憶";
      box.appendChild(h);
      var ul=document.createElement("ul");
      st.memories.slice().reverse().forEach(function(m){
        var li=document.createElement("li");li.textContent=m.text;
        ul.appendChild(li);
      });
      box.appendChild(ul);
      var main=document.querySelector("main");
      var first=main.querySelector("section");
      if(first)main.insertBefore(box,first);else main.appendChild(box);
    }
    var _record=recordMemory;
    recordMemory=function(secId,title){_record(secId,title);renderMemories();};

    refreshLocks();refreshDoneBars();renderMemories();
    evalMusicPosition(false);
    global.AstraStoryNewReader={state:function(){return readerState();},
      refresh:function(){refreshLocks();refreshDoneBars();},
      music:function(){return {on:musicOn,section:curSecId,song:curSongId,
        anchor:curAnchorIdx,
        paused:audio.paused,src:audio.currentSrc||audio.src||""};}};
    return true;
  }

  /* ================= index 主頁 ================= */
  /* grantStarInk 已領過回 ok:false（granted 0），與失敗同形；
     以主存檔 claims 判定 already，佇列才不會把已領項目無限重試、
     也不會把真失敗當成功丟掉。 */
  function claimAlready(claimId){
    var save=readJSON(ls,SAVE_KEY);
    return !!(isObj(save)&&isObj(save.gacha)&&
      Array.isArray(save.gacha.claims)&&
      save.gacha.claims.indexOf(claimId)>=0);
  }
  function grantOne(item){
    var actions=global.__astraActions;
    if(!actions||!actions.grantStarInk)
      return Promise.resolve({ok:false,error:"no-actions"});
    if(claimAlready(item.claimId))
      return Promise.resolve({ok:false,already:true});
    return Promise.resolve(actions.grantStarInk({amount:item.amount,
      source:item.source,claimId:item.claimId}))
      .then(function(res){
        if(res&&res.ok)return {ok:true};
        if(claimAlready(item.claimId))return {ok:false,already:true};
        return {ok:false,error:"grant-failed"};
      });
  }
  var flushing=false;
  var TAB_ID="t"+Math.random().toString(36).slice(2,10);
  var FLUSH_LOCK_KEY="astra-storynew-flush-lock-v1";
  function acquireFlushLock(){
    try{
      var cur=readJSON(ls,FLUSH_LOCK_KEY);
      if(cur&&cur.tab!==TAB_ID&&Date.now()-(cur.at||0)<15000)return false;
      writeJSON(ls,FLUSH_LOCK_KEY,{tab:TAB_ID,at:Date.now()});
      var chk=readJSON(ls,FLUSH_LOCK_KEY);
      return !!(chk&&chk.tab===TAB_ID);
    }catch(e){return true;}
  }
  function releaseFlushLock(){
    try{var cur=readJSON(ls,FLUSH_LOCK_KEY);
      if(cur&&cur.tab===TAB_ID)ls.removeItem(FLUSH_LOCK_KEY);}catch(e){}
  }
  function flushPendingRewards(){
    if(flushing)return; /* 輪巡每 800ms 呼叫，防重入重複發 */
    var q=readJSON(ls,PENDING_REWARD_KEY);
    if(!Array.isArray(q)||!q.length)return;
    var actions=global.__astraActions;
    if(!actions||!actions.grantStarInk)return; /* 等 React 就緒再試 */
    if(!acquireFlushLock())return; /* 另一分頁正在補發 */
    flushing=true;
    flushQueue(ls,grantOne,savePlayerName(ls)).then(function(r){
      flushing=false;releaseFlushLock();
      if(r&&r.granted>0)toast("星墨 +"+r.granted+" 已入帳");
    },function(){flushing=false;releaseFlushLock();});
  }
  var backfilling=false;
  function grantViaActions(plan,done){
    var actions=global.__astraActions;
    if(!actions||!actions.grantStarInk||!plan.length){if(done)done(0);return;}
    var total=0,items=plan.slice();
    (function next(){
      if(!items.length){if(done)done(total);return;}
      var it=items.shift();
      grantOne(it).then(function(res){
        if(res&&res.ok)total+=it.amount;next();
      },function(){next();});
    })();
  }
  function archiveBackfill(){
    if(backfilling)return; /* 輪巡重入防護：同一批不平行補發兩次 */
    var plan=archiveRewardPlan(readJSON(ls,OLD_FO_KEY));
    if(!plan.length)return;
    var save=readJSON(ls,SAVE_KEY);
    var claims=isObj(save)&&isObj(save.gacha)&&Array.isArray(save.gacha.claims)
      ?save.gacha.claims:[];
    plan=plan.filter(function(p){return claims.indexOf(p.claimId)<0;});
    if(!plan.length)return;
    backfilling=true;
    grantViaActions(plan,function(total){
      backfilling=false;
      if(total>0)toast("星墨 +"+total+" 已入帳");
    });
  }
  function storyNewHref(){
    var read=mainRead(),nx=nextUnread(read);
    return "story-new.html"+(nx?"#"+nx:"");
  }
  function initIndex(){
    /* 新玩家：登記完成（有名字）且無舊進度 → 唯一預設進 story-new */
    var redirected=false;
    function checkNewPlayer(){
      if(redirected)return;
      var save=readJSON(ls,SAVE_KEY);
      var name=isObj(save)&&isObj(save.player)?String(save.player.name||"").trim():"";
      var state={name:name,
        onboarded:ls.getItem(ONBOARDED_KEY)==="1",
        oldProgress:hasOldProgress(save,readJSON(ls,OLD_FO_KEY)),
        storyNewRead:mainRead().length};
      if(!isNewPlayer(state))return;
      redirected=true;
      try{
        ls.setItem(PREF_KEY,"new");
        ls.setItem(ONBOARDED_KEY,"1");
        /* 舊開場序章封存：只標已看過不再自動播，資料不刪、設定可重看 */
        ls.setItem("astra-opening-seen-v1","1");
      }catch(e){}
      location.href="story-new.html#ch00";
    }
    checkNewPlayer();
    var tries=0;
    var timer=setInterval(function(){
      tries++;checkNewPlayer();
      flushPendingRewards();archiveBackfill();
      if(tries>40)clearInterval(timer);
    },800);

    /* 主頁「故事篇章」大卡：預設改走 story-new；舊版經封存入口進 */
    var bypassArchive=false;
    document.addEventListener("click",function(e){
      var arch=e.target.closest&&e.target.closest('[data-aef="archive"]');
      if(arch){
        e.preventDefault();e.stopPropagation();
        bypassArchive=true;
        var btn=document.querySelector('[data-mh="story"]');
        if(btn)btn.click();
        else toast("先前的篇章暫時打不開，請從主頁故事篇章進入");
        setTimeout(function(){bypassArchive=false;},600);
        return;
      }
      var storyBtn=e.target.closest&&e.target.closest('[data-mh="story"]');
      if(storyBtn&&!bypassArchive){
        e.preventDefault();e.stopPropagation();
        try{ls.setItem(PREF_KEY,"new");}catch(err){}
        location.href=storyNewHref();
        return;
      }
      /* 底部「故事」：導新版主線，不再進舊目錄（舊版經封存入口） */
      var navBtn=e.target.closest&&e.target.closest(
        'nav[aria-label="主要分頁"] .ly-nav button[data-cat="home"],'+
        'nav[aria-label="主要分頁"] .ly-nav button');
      if(navBtn&&!bypassArchive){
        var navText=(navBtn.textContent||"").replace(/\s+/g,"");
        var isStory=navBtn.dataset.cat==="home"||
          navText.indexOf("故事")===0||navText.indexOf("STORY")>=0&&
          navText.length<=12;
        if(isStory){
          e.preventDefault();e.stopPropagation();
          try{ls.setItem(PREF_KEY,"new");}catch(err){}
          location.href=storyNewHref();
        }
      }
    },true);

    /* ---- 標籤一致：大卡/重看序章/舊目錄 ---- */
    function fixLabels(){
      /* 主頁大卡：圖上烘字是舊章節，疊新版標籤（CSS .mh-rename-main
         早已備好但元素一直沒建），小字跟新版進度走 */
      document.querySelectorAll('[data-mh="story"]').forEach(function(btn){
        var read=mainRead(),nx=nextUnread(read);
        var sub=read.length>=CHAPTERS.length
          ?"主線・全章讀完，可重看"
          :"主線・已讀 "+read.length+"／"+CHAPTERS.length+" 章"+
           (nx?"・續"+CH_TITLES[CHAPTERS.indexOf(nx)]:"");
        var lab=btn.querySelector(".mh-rename-main");
        if(!lab){
          lab=document.createElement("span");
          lab.className="mh-rename mh-rename-main";
          lab.setAttribute("aria-hidden","true");
          lab.innerHTML='<span class="mh-rn-en">FIRST ORBIT</span>'+
            "<b>故事篇章</b><small></small>";
          btn.appendChild(lab);
        }
        var sm=lab.querySelector("small");
        if(sm&&sm.textContent!==sub)sm.textContent=sub;
        var aria="故事篇章，FIRST ORBIT 主線，"+sub;
        if(btn.getAttribute("aria-label")!==aria)
          btn.setAttribute("aria-label",aria);
      });
      /* 重看序章是舊開場，標封存（功能保留、仍可重看） */
      document.querySelectorAll("button").forEach(function(btn){
        var tx=(btn.textContent||"").trim();
        if(/^重看序章/.test(tx)&&tx.indexOf("先前的篇章")<0){
          btn.textContent=tx.replace(/\s*▶\s*$/,"")+"（先前的篇章）▶";
          btn.setAttribute("aria-label",
            "重看序章〈群星為此刻而亮〉（先前的篇章）");
        }
        if(tx==="返回故事目錄（進度已保留）")
          btn.textContent="返回先前的篇章目錄（進度已保留）";
      });
      /* 舊目錄標題標封存（refreshStory 重寫 innerHTML 後由 observer 補） */
      var box=document.getElementById("fo-story");
      if(box){
        box.setAttribute("aria-label","FIRST ORBIT 先前的篇章");
        var en=box.querySelector(".fo-en");
        if(en&&en.textContent.indexOf("先前的篇章")<0)
          en.textContent="FIRST ORBIT・先前的篇章";
        var h=box.querySelector("h3");
        if(h&&h.textContent.indexOf("先前的篇章")<0)
          h.textContent=h.textContent.trim()+"（先前的篇章）";
      }
    }

    /* aef 入口列補「舊版主線（封存）」小入口，舊版不刪、仍可重看 */
    function addArchiveEntry(){
      document.querySelectorAll(".aef-bar").forEach(function(bar){
        if(bar.querySelector('[data-aef="archive"]'))return;
        var b=document.createElement("button");b.type="button";
        b.className="aef-btn";b.dataset.aef="archive";
        b.innerHTML="先前的篇章<small>可重看</small>";
        b.setAttribute("aria-label","開啟先前的篇章（可重看）");
        bar.appendChild(b);
      });
    }
    var q=false;
    new MutationObserver(function(){
      if(q)return;q=true;
      setTimeout(function(){q=false;addArchiveEntry();fixLabels();
        checkNewPlayer();},350);
    }).observe(document.documentElement,{childList:true,subtree:true});
    setTimeout(function(){addArchiveEntry();fixLabels();},900);
    global.AstraStoryNewFlowIndex={checkNewPlayer:checkNewPlayer,
      flushPendingRewards:flushPendingRewards,archiveBackfill:archiveBackfill,
      storyNewHref:storyNewHref,fixLabels:fixLabels};
  }

  function boot(){
    if(document.getElementById("ch00"))initReader();
    else initIndex();
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",boot);
  else boot();
})(typeof window!=="undefined"?window:globalThis);
