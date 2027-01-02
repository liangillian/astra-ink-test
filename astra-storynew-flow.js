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
  /* 終章接入預備（2026-12-21 A線）：草稿 v3 未經獨立複審與最終
     批准，維持未接入、未發布——不在 CHAPTERS／目錄／計數／hash
     路由出現，玩家端不顯示任何終章存在訊息（不提前曝光）。
     登記表（後端模組）為 ch13–ch15
     三章；接入時只需把已批准章節依序加入 CHAPTERS／CH_TITLES
     並在 story-new.html 加 section，導覽／計數／續讀／下一章／
     完成判定全部由 CHAPTERS 推導自動跟上（無論最終以一章或
     三章接入）。完成獎勵 claim 依已發布章數版本化：現行 13 章
     全讀的 v1 claim 不變，接入後的新全章完成用新 claim，老玩家
     不會因已領 v1 而漏領、也不會重領同一份。 */
  var FINALE_PREP = {published:false,
    registryChapterIds:["ch13","ch14","ch15"],
    requiresChapter:"ch12",
    gate:"independent-review>=85 + final-approval"};
  /* 終章呈現統一方案（2026-12-21 交付準備A線；只做 registry／
     純函式準備，未發布前不進目錄、不曝光、不改現行 13 章計數）：
     對外章目＝序章＋第一至十二章＋終章（共 14 個章目），終章
     分上／中／下三個閱讀單元；內部閱讀單元＝13＋3＝16。
     內部 id／chapterUid／存檔鍵維持 ch13–ch15／fo2.ch13–ch15
     不變（改名不影響存檔）；對外標題只用「終章・上/中/下」，
     不用第十三至十五章、不用副標題（防劇透）。
     計數：對外分母 14，終章三單元全讀才算對外 +1；單元進度
     另以「終章 x／3」呈現，讀完上／中即有回饋、不灌水分母。
     獎勵：每單元沿用章節尺度 100 星墨、claim
     storynew-ch13/14/15-v1 各一次；16 單元全讀完成獎勵沿用
     300、claim 由 completeClaimIdFor(16) 版本化，與現行 13 章
     v1 claim 分開，老玩家不漏領不重領。共同記憶／紀事以單元
     為單位（id storynew-ch13 等），不合併成一筆、不壓劇情。 */
  var FINALE_UNITS = [
    {id:"ch13",part:"上",externalLabel:"終章・上",
     chapterUid:"fo2.ch13",requiredChapter:"ch12"},
    {id:"ch14",part:"中",externalLabel:"終章・中",
     chapterUid:"fo2.ch14",requiredChapter:"ch13"},
    {id:"ch15",part:"下",externalLabel:"終章・下",
     chapterUid:"fo2.ch15",requiredChapter:"ch14"}];
  /* 方案狀態（純函式，供接入時接線與測試；published=false 期間
     玩家端不得呼叫呈現）。read 可含未來 id，只認登記三單元。 */
  function finaleSchemeState(read){
    read=read||[];
    var base=publishedRead(read).length;
    var units=FINALE_UNITS.filter(function(u){
      return read.indexOf(u.id)>=0;}).length;
    var finaleComplete=units>=FINALE_UNITS.length;
    return {published:FINALE_PREP.published,
      externalTotal:14,internalTotal:16,
      externalRead:base+(finaleComplete?1:0),
      internalRead:base+units,
      finaleUnitsRead:units,finaleUnitsTotal:FINALE_UNITS.length,
      finaleComplete:finaleComplete,
      complete:base>=CHAPTERS.length&&finaleComplete,
      unitReward:REWARDS.chapter,
      unitClaimIds:FINALE_UNITS.map(function(u){
        return "storynew-"+u.id+"-v1";}),
      completeReward:REWARDS.complete,
      completeClaimId:completeClaimIdFor(16)};
  }
  /* 只算已發布章節：存檔若含未來/未知 id（新版存檔在舊版開啟、
     手改存檔），不灌水計數、不誤判全章完成、不倒退已讀。 */
  function publishedRead(read){
    return CHAPTERS.filter(function(id){
      return (read||[]).indexOf(id)>=0;});
  }
  function completionState(read){
    var done=publishedRead(read);
    return {publishedTotal:CHAPTERS.length,readCount:done.length,
      complete:done.length>=CHAPTERS.length,
      next:nextUnread(read),
      finalePublished:FINALE_PREP.published};
  }
  function completeClaimIdFor(total){
    total=Number(total)||CHAPTERS.length;
    return total<=13?"storynew-first-orbit-complete-v1"
      :"storynew-first-orbit-complete-"+total+"ch-v2";
  }
  var SIDES = ["side.growth01","side.growth02","side.growth03","side.growth04",
    "side.duo01","side.duo02","side.duo03","side.duo04","side.duo05","side.duo06",
    "side.romance01","side.romance02","side.romance03","side.romance04",
    "side.life01","side.life02","side.life03","side.life04","side.life05"];
  var OLD_IDS = ["prologue","ch1","ch2","ch3","ch4","ch5","ch6","ch7","ch8",
                 "ch9","ch10","ch11","ch12","finale"];
  var ALL4 = ["viren","silas","nova","noir"];
  var CHAPTER_PEOPLE = {"ch00":["viren"], /* fo-v2 序章僅陸燼出場 */"ch01":["viren","silas"],"ch02":["viren","silas"]};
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
  /* 雙人封面圖六首齊全（2027-01-01 資產修復：ECLIPSE/SUNDAY/
     CHECKMATE 專屬封面原圖在庫，親眼核對身分與歌名後以 webp
     衍生接入 assets/music/，與音樂頁封面同源；原圖保留。
     完整顯示不裁切、圖中無主人公；載入失敗整塊移除不留破圖。 */
  var DUO_COVERS = {
    "side.duo01":{src:"assets/music/eclipse-cover.webp",
      alt:"《ECLIPSE》封面：陸燼與白予澈背靠背，日蝕光環"},
    "side.duo02":{src:"assets/music/overheat-cover-v2.webp",
      alt:"《OVERHEAT》封面：陸燼與夏曜安踩著滑板衝過夜晚霓虹街道"},
    "side.duo03":{src:"assets/music/checkmate-cover.webp",
      alt:"《CHECKMATE》封面：陸燼與沈律衡棋盤對弈"},
    "side.duo04":{src:"assets/music/sunday-cover.webp",
      alt:"《SUNDAY》封面：白予澈與夏曜安午後街道"},
    "side.duo05":{src:"assets/music/unspoken-cover.webp",
      alt:"《UNSPOKEN》封面：白予澈與沈律衡"},
    "side.duo06":{src:"assets/music/perfect-plan-cover-v1.webp",
      alt:"《PERFECT PLAN》封面：夕陽街道的便利商店門口，沈律衡與夏曜安"}
  };
  /* 章節→星墨紀事（astra-core-v2 ARCHIVE 索引）：只接名稱與章節
     archiveUnlock 文案明確對得上的；ch01/02/03/06 紀事仍 candidate/
     DRAFT 待批，不擅自對應。雙人支線 archiveUnlock 亦 PENDING，
     先記 reader archive，標題定案後再接 core 索引。 */
  var CORE_KEY = "astra-core-v2";
  var CHAPTER_ARCHIVE = { /* fo-v2：三週年票券索引10移至未來終章，舊玩家已得保留不收回 */"ch04":[0],"ch05":[1],"ch07":[2],
    "ch08":[3],"ch09":[4],"ch10":[6],"ch11":[5,7],"ch12":[8,9]};
  /* 選項好感後端結算（2026-12-28 client 暴露後端化，本機、未部署）：
     逐項數值表與尺度已移出公開 client，只存在後端
     後端模組（Edge，未部署）；client 只保留
     選項組清單（gid＝sectionId#組序 → 選項鍵，無成員、無數值），
     用來擋未標記組與組延遲結算佇列。選了只排入存檔
     choiceAffinityPending（中性延遲結算），不寫本機好感、不回
     delta；訪客/離線照常閱讀與記錄，登入且後端啟用注入設定後
     由 settlePendingChoiceAffinity 送 {gid,key} 結算，首次選擇
     為準、重讀改答案不重排。舊存檔 choiceAffinityClaims／
     reader.choicesScored 語意不變（已結算），不刪不改義。
     後端與鏡像同步接通前單獨部署本改版，好感會延遲顯示——
     部署順序見 後端模組。 */
  var CHOICE_GROUPS = {
    "ch00#0":"AB", "ch00#1":"AB", "ch01#0":"ABC", "ch01#1":"ABC",
    "ch02#0":"AB", "ch02#1":"AB", "ch03#0":"ABC", "ch03#1":"ABC",
    "ch03#2":"ABC", "ch04#0":"AB", "ch04#1":"AB", "ch05#0":"AB",
    "ch05#1":"AB", "ch06#0":"AB", "ch06#1":"AB", "ch07#0":"AB",
    "ch07#1":"AB", "ch08#0":"AB", "ch08#1":"AB", "ch09#0":"AB",
    "ch09#1":"AB", "ch10#0":"AB", "ch10#1":"AB", "ch11#0":"ABC",
    "ch12#0":"ABC", "side.growth01#0":"ABC", "side.growth01#1":"ABC", "side.growth01#2":"ABC",
    "side.growth01#3":"ABC", "side.growth02#0":"ABC", "side.growth02#1":"ABC", "side.growth02#2":"ABC",
    "side.growth02#3":"ABC", "side.growth03#0":"ABC", "side.growth03#1":"ABC", "side.growth03#2":"ABC",
    "side.growth03#3":"ABC", "side.growth04#0":"ABC", "side.growth04#1":"ABC", "side.growth04#2":"ABC",
    "side.growth04#3":"ABC", "side.duo01#0":"ABC", "side.duo02#0":"ABC", "side.duo03#0":"ABC",
    "side.duo04#0":"ABC", "side.duo05#0":"ABCD", "side.duo06#0":"ABC", "side.romance01#0":"AB",
    "side.romance01#1":"ABC", "side.romance01#2":"AB", "side.romance01#3":"AB", "side.romance02#0":"AB",
    "side.romance02#1":"AB", "side.romance02#2":"ABC", "side.romance02#3":"AB", "side.romance02#4":"AB",
    "side.romance03#0":"AB", "side.romance03#1":"ABC", "side.romance03#2":"AB", "side.romance03#3":"AB",
    "side.romance04#0":"AB", "side.romance04#1":"ABC", "side.romance04#2":"AB", "side.romance04#3":"AB",
    "side.life01#0":"AB", "side.life01#1":"AB", "side.life01#2":"AB", "side.life01#3":"AB",
    "side.life02#0":"AB", "side.life02#1":"AB", "side.life02#2":"AB", "side.life02#3":"AB",
    "side.life03#0":"AB", "side.life03#1":"AB", "side.life03#2":"AB", "side.life03#3":"AB",
    "side.life03#4":"AB", "side.life04#0":"AB", "side.life04#1":"AB", "side.life04#2":"AB",
    "side.life04#3":"AB", "side.life04#4":"AB", "side.life04#5":"AB", "side.life04#6":"AB",
    "side.life04#7":"AB", "side.life04#8":"AB", "side.life05#0":"AB", "side.life05#1":"AB",
    "side.life05#2":"AB", "side.life05#3":"AB", "side.life05#4":"AB", "side.life05#5":"AB",
    "side.life05#6":"AB", "side.life05#7":"AB", "side.life05#8":"AB", "side.life05#9":"AB",
    "side.life05#10":"AB", "side.life05#11":"AB"};
  var CHOICE_SETTLEMENT = {mode:"server",firstScoreOnly:true,
    pendingField:"choiceAffinityPending"};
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
  function isMarkedChoice(gid,key){
    return typeof CHOICE_GROUPS[gid]==="string"&&
      CHOICE_GROUPS[gid].indexOf(key)>=0;
  }
  /* 舊玩家選項缺口診斷（只診斷不發放）：ch05–ch12 共 14 組選項
     修復前為純文字，當時讀完的玩家該批選擇未記錄（已定案不補
     好感，見總表 D9；重讀後現在選仍可首次排入結算）。本函式只算
     「已讀且未結算」的章／組數，供星墨補償方案核定資格與金額時
     使用；不寫存檔、不發獎、不改好感。scored 可傳 gid 陣列、
     reader.choicesScored 物件，或主存檔 choiceAffinityClaims
     陣列（choice-affinity:<gid>）。 */
  var LEGACY_GAP_CHAPTERS = ["ch05","ch06","ch07","ch08","ch09",
    "ch10","ch11","ch12"];
  function legacyChoiceGap(read,scored){
    var scoredSet={};
    if(Array.isArray(scored))scored.forEach(function(x){
      scoredSet[String(x).replace(/^choice-affinity:/,"")]=true;});
    else if(isObj(scored))Object.keys(scored).forEach(function(k){
      if(scored[k])scoredSet[k]=true;});
    var chapters=[];
    LEGACY_GAP_CHAPTERS.forEach(function(sec){
      if((read||[]).indexOf(sec)<0)return;
      var groups=Object.keys(CHOICE_GROUPS).filter(function(g){
        return g.indexOf(sec+"#")===0&&!scoredSet[g];}).sort();
      if(groups.length)chapters.push({sectionId:sec,groups:groups});
    });
    return {chapters:chapters,
      chapterCount:chapters.length,
      groupCount:chapters.reduce(function(a,c){
        return a+c.groups.length;},0),
      affinityBackfill:false};
  }
  function pendingChoiceAffinity(save){
    if(!isObj(save)||!Array.isArray(save.choiceAffinityPending))return [];
    return save.choiceAffinityPending.filter(function(x){
      return isObj(x)&&isMarkedChoice(x.gid,x.key);});
  }
  /* 首次選擇排入延遲結算：只記 {gid,key}，不計分、不回數值。
     已結算（舊 claim／choicesScored）或已排隊者回 already，
     重讀改答案不重排（首次選擇為準）。無主存檔回 pending 且
     不標記，待存檔建立後由閱讀頁初始化依 reader.choices 補排
     （訪客流程不壞：選擇本身已記在 reader.choices）。 */
  function applyChoiceAffinity(ls,gid,key,reader){
    if(!isMarkedChoice(gid,key))return {ok:false,error:"unmarked"};
    var claim="choice-affinity:"+gid;
    var save=readJSON(ls,SAVE_KEY);
    if(!isObj(save)||!isObj(save.members))
      return {ok:false,pending:true,error:"no-save"};
    if(!Array.isArray(save.choiceAffinityClaims))
      save.choiceAffinityClaims=[];
    if(save.choiceAffinityClaims.indexOf(claim)>=0||
       (reader&&isObj(reader.choicesScored)&&reader.choicesScored[gid]))
      return {ok:false,already:true};
    var pending=pendingChoiceAffinity(save);
    if(pending.some(function(x){return x.gid===gid;})||
       (reader&&isObj(reader.choicesPending)&&reader.choicesPending[gid]))
      return {ok:false,already:true,pending:true};
    pending.push({gid:gid,key:key,at:Date.now()});
    save.choiceAffinityPending=pending;
    save.lastSavedAt=new Date().toISOString();
    if(!writeJSON(ls,SAVE_KEY,save))
      return {ok:false,pending:true,error:"write-failed"};
    if(reader){if(!isObj(reader.choicesPending))reader.choicesPending={};
      reader.choicesPending[gid]=key;}
    return {ok:true,pending:true,queued:true,applied:{}};
  }
  /* 延遲結算送出（後端啟用後）：只送 {gid,key}，後端查表計分，
     回 settled/already/rejected 的 gid 清單（不回 delta）。
     settled/already 移入舊 claim 欄位並標 choicesScored；
     rejected（版本不一致的未標記組）與失敗一律保留 pending，
     不丟玩家選擇。未登入/未注入設定回 pending 不發請求。
     opts:{fetchFn,endpoint,apikey,getSession,reader}；
     getSession 回 {access_token} 或 token 字串。 */
  function settlePendingChoiceAffinity(ls,opts){
    opts=opts||{};
    var save=readJSON(ls,SAVE_KEY);
    if(!isObj(save)||!isObj(save.members))
      return Promise.resolve({ok:false,pending:true,error:"no-save"});
    var pending=pendingChoiceAffinity(save);
    if(!pending.length)
      return Promise.resolve({ok:true,settled:[],already:[],rejected:[]});
    var session=typeof opts.getSession==="function"?opts.getSession():null;
    var token=typeof session==="string"?session:
      (session&&(session.access_token||session.accessToken))||"";
    var fetchFn=opts.fetchFn||
      (typeof fetch!=="undefined"?fetch:null);
    if(!token||!opts.endpoint||!fetchFn)
      return Promise.resolve({ok:false,pending:true,
        error:!token?"unauth":"unconfigured",queued:pending.length});
    var headers={"Content-Type":"application/json",
      Authorization:"Bearer "+token};
    if(opts.apikey)headers.apikey=opts.apikey;
    return fetchFn(opts.endpoint,{method:"POST",headers:headers,
      body:JSON.stringify({choices:pending.map(function(x){
        return {gid:x.gid,key:x.key};})})})
    .then(function(r){
      return r.json().catch(function(){return null;})
        .then(function(body){return {status:r.status,ok:r.ok,body:body};});
    })
    .then(function(res){
      var body=isObj(res.body)?res.body:{};
      var done={};
      (Array.isArray(body.settled)?body.settled:[]).forEach(function(g){
        done[g]="settled";});
      (Array.isArray(body.already)?body.already:[]).forEach(function(g){
        done[g]="already";});
      if(!res.ok&&!Object.keys(done).length)
        return {ok:false,pending:true,error:"settle-failed",
          status:res.status,queued:pending.length};
      var fresh=readJSON(ls,SAVE_KEY);
      if(!isObj(fresh)||!isObj(fresh.members))
        return {ok:false,pending:true,error:"no-save"};
      if(!Array.isArray(fresh.choiceAffinityClaims))
        fresh.choiceAffinityClaims=[];
      var reader=opts.reader;
      pendingChoiceAffinity(fresh).forEach(function(x){
        if(!done[x.gid])return;
        var claim="choice-affinity:"+x.gid;
        if(fresh.choiceAffinityClaims.indexOf(claim)<0)
          fresh.choiceAffinityClaims.push(claim);
        if(reader){if(!isObj(reader.choicesScored))reader.choicesScored={};
          reader.choicesScored[x.gid]=x.key;
          if(isObj(reader.choicesPending))
            delete reader.choicesPending[x.gid];}
      });
      fresh.choiceAffinityPending=pendingChoiceAffinity(fresh)
        .filter(function(x){return !done[x.gid];});
      fresh.lastSavedAt=new Date().toISOString();
      if(!writeJSON(ls,SAVE_KEY,fresh))
        return {ok:false,pending:true,error:"write-failed"};
      return {ok:res.ok,pending:!res.ok||fresh.choiceAffinityPending.length>0,
        settled:body.settled||[],already:body.already||[],
        rejected:body.rejected||[],
        queued:fresh.choiceAffinityPending.length};
    })
    .catch(function(){
      return {ok:false,pending:true,error:"network",
        queued:pending.length};});
  }
  var MUSIC_PREF_KEY = "astra-storynew-music-v1";

  function isObj(v){return !!v&&typeof v==="object"&&!Array.isArray(v);}
  function readJSON(ls,k){try{var v=JSON.parse(ls.getItem(k)||"null");return v;}catch(e){return null;}}
  function writeJSON(ls,k,v){try{ls.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
  function claimIdFor(kind,id){
    if(kind==="chapter")return "storynew-"+id+"-v1";
    if(kind==="side")return "storynew-"+String(id).replace(/\./g,"-")+"-v1";
    if(kind==="complete")return completeClaimIdFor(CHAPTERS.length);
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

  /* 日常任務「讀一段主線」連動（2026-12-27）：新版主線閱讀原本
     不寫 missionEvents，日常 story 進度永遠不動、今日全勤也跟著
     卡住。逐段揭示／完成章節時以去重 key 記錄 story 活動（同
     bundle kn 的形狀）；今日已完成章節（archive.at 為台北今日）
     但尚無紀錄者追溯補 5 段，key 去重、只補一次。 */
  function taipeiDate(now){
    return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",
      year:"numeric",month:"2-digit",day:"2-digit"}).format(
      now?new Date(now):new Date());
  }
  function weekKeyOf(dateStr){
    var t=new Date(dateStr+"T00:00:00Z").getTime();
    if(!Number.isFinite(t))return dateStr;
    var day=new Date(t).getUTCDay(),off=day===0?-6:1-day;
    return new Date(t+off*86400000).toISOString().slice(0,10);
  }
  function recordStoryMission(ls,secId,seg,now,amount){
    var save=readJSON(ls,SAVE_KEY);
    if(!isObj(save))return {ok:false,added:false};
    if(!Array.isArray(save.missionEvents))save.missionEvents=[];
    var date=taipeiDate(now);
    var key="story:"+date+":"+secId+":"+seg;
    if(save.missionEvents.some(function(e){return e&&e.key===key;}))
      return {ok:true,added:false};
    save.missionEvents.push({key:key,activity:"story",localDate:date,
      weekKey:weekKeyOf(date),amount:amount||1});
    if(save.missionEvents.length>600)
      save.missionEvents=save.missionEvents.slice(-600);
    return {ok:writeJSON(ls,SAVE_KEY,save),added:true};
  }
  function backfillStoryMission(ls,archive,now){
    var date=taipeiDate(now),added=0;
    (Array.isArray(archive)?archive:[]).forEach(function(a){
      if(!a||!a.id||!a.at)return;
      if(taipeiDate(a.at)!==date)return;
      if(recordStoryMission(ls,a.id,"retro",now,5).added)added++;
    });
    return added;
  }

  /* ---- 循序鎖：已讀永遠可重看；未讀須前一章已讀。支線須讀完第二章 ---- */
  /* fo-v2：新版 ch01（公司面談/四人企劃揭露）未交付前，舊 ch01
     不得接在 v2 序章後（樂團事件重複）。未讀玩家鎖定待續；
     已讀舊 ch01 玩家祖父條款保留重看與後續進度，不收回。 */
  var CHAPTER_PENDING = {"ch01":true};
  var CHAPTER_PENDING_NOTE = "下一章還在路上。先陪他把明天等來，故事會接著往下走。";
  function chapterUnlocked(sec,read){
    var i=CHAPTERS.indexOf(sec);if(i<0)return false;
    if(i===0)return true;
    read=read||[];
    if(CHAPTER_PENDING[sec])return read.indexOf(sec)>=0;
    return read.indexOf(sec)>=0||read.indexOf(CHAPTERS[i-1])>=0;
  }
  /* 支線逐篇門檻防劇透：戀愛/家世/歌曲後期內容不因讀完第二章全開 */
  /* 解鎖分批（2026-12-21 B-lite 依時間因果分散，避免 ch12 集中）：
     life02 宿舍日常 ch05（搬宿舍後）；duo02 投籃呼應 ch07 群組
     「下一局換我」、duo04 休假歌 ch07；life03 五城市工作行程
     ch08（公開形象後）、duo06 休假路線 ch08；duo01/duo03 錄音
     與彩排 ch09（專輯期）；duo05 錄音後雨夜 ch10；life04 生日
     節日與 life05 卡面歌曲（出道舞台起）ch11。
     D2（2026-12-22 蓮批准修 W1–W3、防提前揭露、已讀不收回；
     成長分段 2026-12-27 蓮再定案，取代「全鎖終章」）：成長四篇
     依正文年份分段開放，不堆後期——入口 ch09（專輯製作期，
     SE126 段）、SE127.08.12 出道 Showcase 段須 ch11、SE128
     新人獎後段須 ch12（新人獎年）、SE129 發展期特別舞台段
     非終章事件，須 ch12＋讀完前段（requiresFront 前置）依序
     展開、不等終章；僅 SE130 段含三週年演唱會當天後台與
     演出，屬終章・下（ch15）／序章同一事件，才加終章條件
     （finaleEvent 註明）。未解鎖段不曝光、不計選項、不發完成
     獎勵；life01 拆分觸發：
     上篇（出道前）ch09 開放、下篇（出道後）須讀完 ch11，
     標題改中性不提前揭露。已讀（sideRead）全篇不收回。 */
  var SIDE_REQ={"side.growth01":"ch09","side.growth02":"ch09",
    "side.growth03":"ch09","side.growth04":"ch09",
    "side.duo01":"ch09","side.duo02":"ch07","side.duo03":"ch09",
    "side.duo04":"ch07","side.duo05":"ch10","side.duo06":"ch08",
    "side.romance01":"ch12","side.romance02":"ch12",
    "side.romance03":"ch12","side.romance04":"ch12",
    "side.life01":"ch09","side.life02":"ch05","side.life03":"ch08",
    "side.life04":"ch11","side.life05":"ch11"};
  function sideRequiredChapter(sideId){return SIDE_REQ[sideId]||"ch12";}
  /* 篇內分段門檻（2026-12-27 成長分段定案）：marker 為閱讀頁段首
     辨識（年份段首／下篇標題），requiredChapter 為須先讀完的主線
     章節（以主線進度作時間／事業成就代理，storyYear 標正文年份）；
     requiresFront＝另須讀完本篇前段才依序展開（SE129 發展期段，
     非終章事件、不等終章）；finaleEvent＝正文確涉終章事件才加
     終章條件（僅 SE130 三週年演唱會當天段）。與 story-new-v2.json
     segmentGates 逐字一致（測試核對）；純函式供 DOM 與測試共用。
     已讀全篇（sideRead）一律全開、不收回。 */
  function growthGates(){
    return [{marker:"SE127.08.12",requiredChapter:"ch11",storyYear:127},
      {marker:"SE128",requiredChapter:"ch12",storyYear:128},
      {marker:"SE129",requiredChapter:"ch12",storyYear:129,
        requiresFront:true},
      {marker:"SE130",requiredChapter:"ch15",storyYear:130,
        finaleEvent:true}];
  }
  var SIDE_SEGMENT_GATES={
    "side.growth01":growthGates(),"side.growth02":growthGates(),
    "side.growth03":growthGates(),"side.growth04":growthGates(),
    "side.life01":[{marker:"《宿舍門鈴》",requiredChapter:"ch11"}]};
  function sideSegmentState(sideId,read,sideRead,sideFront){
    var done=!!(sideRead&&sideRead[sideId]);
    var gates=(SIDE_SEGMENT_GATES[sideId]||[]).map(function(g){
      var out={marker:g.marker,requiredChapter:g.requiredChapter,
        unlocked:done||((read||[]).indexOf(g.requiredChapter)>=0&&
          (!g.requiresFront||!!(sideFront&&sideFront[sideId])))};
      if(g.storyYear)out.storyYear=g.storyYear;
      if(g.requiresFront)out.requiresFront=true;
      if(g.finaleEvent)out.finaleEvent=true;
      return out;});
    return {gates:gates,grandfathered:done,
      fullyUnlocked:gates.every(function(g){return g.unlocked;})};
  }
  /* 成長支線前段回饋（2026-12-22 B線；2026-12-27 分段定案後
     前段＝SE126–SE128 段，讀完前段依序展開 SE129 發展期段，
     SE130 三週年段待終章・下）：前段讀完先給進度提示＋階段
     紀錄，不發星墨、不標整篇完成、不寫共同記憶、不解歌；整篇
     獎勵（50）與完成記憶仍在全段解鎖後 completeSide 一次結算。
     前段選項組＝SE129 段首之前的 #0/#1（四篇一致，測試對
     story-new.html 位置核對）。 */
  var GROWTH_SIDES=["side.growth01","side.growth02",
    "side.growth03","side.growth04"];
  var SIDE_FRONT_GROUPS={"side.growth01":2,"side.growth02":2,
    "side.growth03":2,"side.growth04":2};
  /* 前段（SE126–SE128）是否已全開：SE127.08.12／SE128 兩道門檻
     皆解鎖才算；未全開時前段完成鈕只顯示中性等待文案，不要求
     玩家回答還看不到的隱藏段選項。 */
  function frontSegmentsOpen(sideId,read,sideRead){
    return sideSegmentState(sideId,read,sideRead,{}).gates
      .filter(function(g){return !g.requiresFront&&!g.finaleEvent;})
      .every(function(g){return g.unlocked;});
  }
  function frontChoiceGroupIds(sideId){
    var n=SIDE_FRONT_GROUPS[sideId]||0,out=[];
    for(var i=0;i<n;i++)out.push(sideId+"#"+i);
    return out;
  }
  function sideFrontState(sideId,read,sideRead,sideFront){
    var seg=sideSegmentState(sideId,read,sideRead,sideFront);
    var complete=!!(sideRead&&sideRead[sideId]);
    var frontDone=complete||!!(sideFront&&sideFront[sideId]);
    return {isGrowth:GROWTH_SIDES.indexOf(sideId)>=0,
      frontDone:frontDone,complete:complete,
      fullyUnlocked:seg.fullyUnlocked,
      stage:complete?"complete"
        :(frontDone?(seg.fullyUnlocked?"front-done-open"
          :"front-done-waiting"):"front")};
  }
  /* 階段紀錄（非劇透）：只用玩家已解鎖可見的篇名＋「前段」，
     不引用後段標題/年份/內容；id 與整篇紀錄分開、冪等。 */
  function frontStageRecord(sideId,title){
    if(GROWTH_SIDES.indexOf(sideId)<0)return null;
    return {id:sideId+"#front",stage:"front",
      title:String(title||"")+"（前段）"};
  }
  var FRONT_DONE_NOTE="前段讀完了。後面的故事，會隨著主線往前走，在合適的時候展開。";
  /* 戀愛支線（2026-12-21 批准）：主線進度＋該成員後端資格
     （門檻只在後端 後端模組，2026-12-28 後端化）
     才開放；已讀不收回。ctx={romanceEligible:{viren,...}}，
     無後端資格快取一律 fail-closed 鎖定。 */
  var ROMANCE_SIDE_MEMBER={"side.romance01":"viren","side.romance02":"silas",
    "side.romance03":"nova","side.romance04":"noir"};
  var ROMANCE_GATE={requiredChapter:"ch12",eligibility:"server"};
  /* fixes-y 資格快取硬化讀取（與 astra-affinity-blite 同規格同步）：
     驗 v/owner/at（缺失/未來>5min 不符）＋欄位型別消毒白名單，
     任一不符 fail-closed 回空（入口鎖定），不退回竄改值。
     maxAgeMs 為政策參數：預設經 ELIGIBILITY_MAX_AGE_MS
     （5A 定案 30 天）傳入；未給 maxAgeMs 的底層讀取只回報
     ageMs、不自行發明天數。
     消毒白名單含 romanceEligible（edge-prep-x 準備版漏列，
     照抄會使戀愛接線仍恆鎖）與後端雙鍵（viren…/lujin…）。 */
  var ELIGIBILITY_KEY="astra-affinity-eligibility-v1";
  /* fixes-z maxAge 單一政策位：5A 已定案 30 天；改政策只改
     此常數（blite 同名常數須同步，測試鎖定兩處相等），
     sideCtx/player 呼叫端一律經此傳入，不散落硬編天數。 */
  var ELIGIBILITY_MAX_AGE_MS=30 * 24 * 60 * 60 * 1000;/*5A 30天*/
  /* fixes-z 雙鍵契約：後端同 entry 同時發 main 鍵
     （viren/silas/nova/noir）與 core 鍵（lujin/baiyuche/
     xiayaoan/shenluheng），任一鍵可讀、與 core/gap 一致；
     兩鍵同欄位布林值衝突時該欄位 fail-closed 為 false
     （不取任一邊的 true），非布林欄位以 main 鍵優先。 */
  var ELIGIBILITY_ALIAS={viren:"lujin",silas:"baiyuche",
    nova:"xiayaoan",noir:"shenluheng",
    lujin:"viren",baiyuche:"silas",xiayaoan:"nova",
    shenluheng:"noir"};
  function eligibilityMemberRow(members,id){
    if(!isObj(members))return null;
    var main=ELIGIBILITY_ALIAS[id]&&
      ["viren","silas","nova","noir"].indexOf(id)<0?
      ELIGIBILITY_ALIAS[id]:id;
    var a=members[main],b=members[ELIGIBILITY_ALIAS[main]];
    if(!isObj(a)&&!isObj(b))return null;
    if(!isObj(a))return b;
    if(!isObj(b))return a;
    var out={};
    Object.keys(b).forEach(function(k){out[k]=b[k];});
    Object.keys(a).forEach(function(k){out[k]=a[k];});
    ELIGIBILITY_BOOL.forEach(function(f){
      if(typeof a[f]==="boolean"&&typeof b[f]==="boolean"&&
         a[f]!==b[f])out[f]=false;});
    return out;
  }
  var ELIGIBILITY_MEMBERS=ALL4.concat(
    ["lujin","baiyuche","xiayaoan","shenluheng"]);
  var ELIGIBILITY_BOOL=["routeEligible","deepEligible",
    "confessEligible","romanceEligible"];
  var ELIGIBILITY_STAGES=["初始關係","熟悉","信任","告白資格",
    "只給你看的一面","軌道上的同行者","命定的星軌","深度羈絆"];
  var ELIGIBILITY_CHAT_STAGES=["特別親近","親近，專屬暱稱已解鎖",
    "漸漸熟悉，私人話題已解鎖","剛認識不久，保持客氣"];
  function sanitizeEligibilityMembers(members){
    var out={};
    if(!isObj(members))return out;
    ELIGIBILITY_MEMBERS.forEach(function(m){
      var v=members[m]; if(!isObj(v))return;
      var row={};
      ELIGIBILITY_BOOL.forEach(function(f){
        if(typeof v[f]==="boolean")row[f]=v[f];});
      if(Number.isInteger(v.nicknameStage))
        row.nicknameStage=Math.max(0,Math.min(2,v.nicknameStage));
      if(Number.isInteger(v.stageIndex))
        row.stageIndex=Math.max(0,Math.min(7,v.stageIndex));
      if(Number.isInteger(v.bondLevel)&&v.bondLevel>=0)
        row.bondLevel=Math.min(99,v.bondLevel);
      if(typeof v.progressPct==="number"&&isFinite(v.progressPct))
        row.progressPct=Math.max(0,Math.min(100,v.progressPct));
      if(ELIGIBILITY_STAGES.indexOf(v.stage)>=0)row.stage=v.stage;
      if(ELIGIBILITY_CHAT_STAGES.indexOf(v.chatStage)>=0)
        row.chatStage=v.chatStage;
      if(Object.keys(row).length)out[m]=row;
    });
    return out;
  }
  function readEligibilityCache(raw,opts){
    opts=opts||{};
    var v=raw;
    if(typeof raw==="string"){
      try{v=JSON.parse(raw);}catch(e){return eligFail("bad-json");}
    }
    if(!isObj(v))return eligFail("empty");
    if(v.v!==1)return eligFail("bad-version");
    if(typeof v.owner!=="string"||!v.owner)
      return eligFail("owner-mismatch");
    if(typeof opts.owner==="string"&&opts.owner&&v.owner!==opts.owner)
      return eligFail("owner-mismatch");
    var now=typeof opts.now==="number"?opts.now:Date.now();
    if(typeof v.at!=="number"||!isFinite(v.at))
      return eligFail("missing-at");
    var ageMs=now-v.at;
    if(ageMs<-5*60*1000)return eligFail("future-at",ageMs);
    if(typeof opts.maxAgeMs==="number"&&ageMs>opts.maxAgeMs)
      return eligFail("expired",ageMs);
    var members=sanitizeEligibilityMembers(v.members);
    if(!Object.keys(members).length)
      return eligFail("no-valid-members",ageMs);
    return {ok:true,members:members,ageMs:ageMs,owner:v.owner,at:v.at};
    function eligFail(reason,age){
      return {ok:false,reason:reason,members:{},
        ageMs:age==null?null:age};
    }
  }
  /* 戀愛入口 ctx：只認硬化讀取通過且 romanceEligible===true；
     無快取/竄改/換 owner/型別不符一律 false（fail-closed）。 */
  function romanceCtxFromCache(raw,opts){
    var r=readEligibilityCache(raw,opts),out={};
    ALL4.forEach(function(id){
      var row=r.ok?eligibilityMemberRow(r.members,id):null;
      out[id]=!!(row&&row.romanceEligible===true);});
    return {romanceEligible:out};
  }
  function sideCtx(ls,opts){
    opts=opts||{};
    var raw=null;
    try{raw=ls.getItem(ELIGIBILITY_KEY);}catch(e){}
    return romanceCtxFromCache(raw,{
      owner:opts.owner||playerKeyFor(savePlayerName(ls)),
      now:opts.now,
      maxAgeMs:typeof opts.maxAgeMs==="number"?opts.maxAgeMs:
        ELIGIBILITY_MAX_AGE_MS});
  }
  function sideUnlocked(sideId,read,sideRead,ctx){
    if(sideRead&&sideRead[sideId])return true;
    if((read||[]).indexOf(sideRequiredChapter(sideId))<0)return false;
    var member=ROMANCE_SIDE_MEMBER[sideId];
    if(member){
      if(!(ctx&&ctx.romanceEligible&&
        ctx.romanceEligible[member]===true))return false;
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
  /* 章節目錄標籤：與章節實際狀態同一來源（已讀✓／未展開🔒／
     可讀無前綴）。只用章號、不露副標題，未展開不劇透。 */
  function navLabelFor(sec,read){
    var i=CHAPTERS.indexOf(sec);if(i<0)return "";
    read=read||[];
    if(read.indexOf(sec)>=0)return "✓ "+CH_TITLES[i];
    if(!chapterUnlocked(sec,read))
      return CHAPTER_PENDING[sec]&&read.indexOf("ch00")>=0
        ?CH_TITLES[i]+"・待續":"🔒 "+CH_TITLES[i];
    return CH_TITLES[i];
  }
  /* hash 路由判定（純函式）：只認閱讀頁自己的錨點；其他 hash
     （登入回跳等）foreign 不碰。鎖定/不存在章節回 fallback=
     下一章未讀（全讀完 ch12），不把玩家丟在鎖定內容或空白處。 */
  function resolveReaderHash(hash,read,sideRead,sideCtx){
    read=read||[];
    var fallback=nextUnread(read)||CHAPTERS[CHAPTERS.length-1];
    var id=String(hash||"").replace(/^#/,"");
    try{id=decodeURIComponent(id);}catch(e){}
    if(!id)return {kind:"none",id:"",fallback:fallback};
    if(id==="side-stories")
      return {kind:"side-head",id:id,fallback:fallback};
    if(CHAPTERS.indexOf(id)>=0){
      return chapterUnlocked(id,read)
        ? {kind:"chapter",id:id,fallback:fallback}
        : {kind:"locked",id:id,fallback:fallback};
    }
    if(SIDES.indexOf(id)>=0){
      return sideUnlocked(id,read,sideRead||{},sideCtx||{})
        ? {kind:"side",id:id,fallback:fallback}
        : {kind:"locked",id:id,fallback:fallback};
    }
    if(/^ch\d+$/.test(id)||/^side\./.test(id))
      return {kind:"invalid",id:id,fallback:fallback};
    return {kind:"foreign",id:id,fallback:fallback};
  }

  /* ---- 選項文字解析（純函式，供測試） ---- */
  var OPT_RE=/^([ABCD])(?:[.．]\s*|(?=[「（]))(.+)$/;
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
      var m=p.match(/^(.*?)([ABCD])[.．]\s*(.+)$/);
      if(!m)return;
      if(i===0&&m[1])label=m[1].replace(/[—\-：:]\s*$/,"").trim();
      opts.push({key:m[2],text:m[2]+". "+m[3].trim()});
    });
    return opts.length>=2?{label:label,options:opts}:null;
  }
  function parseEmbedded(text){
    var t=String(text||"");
    /* cleanDevCopy 在轉換前已剝除 **，標籤行可能只剩「選項一」；
       兩種寫法都認，否則 ch05–ch12 內嵌選項全變純文字、
       好感/選擇記憶缺失且讀完按鈕不設防（2026-12-21 A線實測）。 */
    if(t.indexOf("選項")<0||t.indexOf("\n")<0)return null;
    var lines=t.split("\n"),head=-1;
    for(var i=0;i<lines.length;i++)
      if(/^(\*\*)?選項[一二三四五](（[^）]*）)?(\*\*)?$/
           .test(lines[i].trim())){head=i;break;}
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
  /* 發獎入口：先真發；無存檔/寫入失敗才排隊（claimId 去重，不重領）。
     權威閘門（2026-12-22）：非 legacy 不直接寫舊存檔餘額，改排進
     待領佇列，回主頁後經閘門 grantStarInk 路由 claim_reward
     （paused/unknown 保留佇列，永不回舊路徑雙領）。 */
  function award(ls,claimId,amount,source,now){
    var gate=(typeof global!=="undefined")&&global.AstraAuthorityGate;
    if(gate&&typeof gate.canUseLegacy==="function"&&!gate.canUseLegacy()){
      queueReward(ls,claimId,amount,source);
      return {ok:false,pending:true,queued:true,error:"authority-gate"};
    }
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
    if(secId==="ch00")return "bgm"; /* fo-v2 日常輕音樂，不提前播 Ink */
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
    {sec:"ch00",match:"數週前",song:"bgm2",kind:"bgm",basis:"fo-v2 回憶段低干擾輕音樂"},
    {sec:"ch00",match:"回到現在",song:"bgm",kind:"bgm",basis:"fo-v2 回到今天日常輕音樂"},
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
    {sec:"side.growth03",match:"出道 Showcase。《Ink the Stars》的前奏響起",song:"ink",kind:"performance",basis:"出道 Showcase《Ink the Stars》前奏響起（正文已改團歌；《Shine Brighter》留三週年演唱會錨點）"},
    {sec:"side.growth03",match:"SE128，新人獎之後，夏曜安接到一檔綜藝",song:"bgm",kind:"bgm",basis:"時間跳至 SE128 日常回輕音樂"},
    {sec:"side.growth03",match:"演唱會當天，《Shine Brighter》的前奏響起",song:"shine",kind:"personal",present:["viren","silas","nova","noir"],basis:"三週年演唱會前奏響起"},
    {sec:"side.growth03",match:"演出結束，後台。夏曜安抱著水瓶",song:"bgm",kind:"bgm",basis:"演出結束回輕音樂"},
    {sec:"side.growth04",match:"《Silent Crown》的新詞唱出來的時候",song:"crown",kind:"personal",present:["viren","silas","nova","noir"],basis:"特別舞台新詞唱出（SE129 已發行曲）"},
    {sec:"side.growth04",match:"演出結束，四個人回到後台。沈律衡接過水",song:"bgm",kind:"bgm",basis:"演出結束回輕音樂"},
    {sec:"side.duo01",match:"這一遍，陸燼把進歌的時間往後留了半拍",song:"eclipse",kind:"duo",present:["viren","silas"],basis:"定版段完整播放（musicCues；爭執段不放完整歌曲）"},
    {sec:"side.duo02",match:"第二局開始前，夏曜安先做了兩個深呼吸",song:"overheat",kind:"duo",present:["viren","nova"],basis:"第二局起墊《OVERHEAT》（musicCues）"},
    {sec:"side.duo03",match:"後半局下得快了起來",song:"checkmate-v1",kind:"duo",present:["viren","noir"],basis:"後半局墊《CHECKMATE》（musicCues）"},
    {sec:"side.duo04",match:"回程的路上，夏曜安靠在椅背上哼歌",song:"sunday-v1",kind:"duo",present:["silas","nova"],basis:"回程哼唱引入第一版（musicCues；舞台第二版留舞台段）"},
    {sec:"side.duo05",match:"雨聲慢慢小了。白予澈彈完最後一段",song:"unspoken",kind:"duo",present:["silas","noir"],basis:"共通結尾後完整播放（musicCues；選 D 時此段隱藏）"},
    {sec:"side.duo05",match:"回到家，我在群裡發了句「到了」",song:"unspoken",kind:"duo",present:["silas","noir"],basis:"D 變體結尾後完整播放（musicCues；選 A/B/C 時此段隱藏）"},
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
      return "bgm"; /* fo-v2 段首日常輕音樂 */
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
    FINALE_PREP:FINALE_PREP,FINALE_UNITS:FINALE_UNITS,
    finaleSchemeState:finaleSchemeState,publishedRead:publishedRead,
    completionState:completionState,completeClaimIdFor:completeClaimIdFor,
    CH_TITLES:CH_TITLES,SIDES:SIDES,OLD_IDS:OLD_IDS,
    chapterUnlocked:chapterUnlocked,CHAPTER_PENDING:CHAPTER_PENDING,
    CHAPTER_PENDING_NOTE:CHAPTER_PENDING_NOTE,migratePrologueV2:migratePrologueV2,sideUnlocked:sideUnlocked,sideRequiredChapter:sideRequiredChapter,
    SIDE_SEGMENT_GATES:SIDE_SEGMENT_GATES,sideSegmentState:sideSegmentState,
    GROWTH_SIDES:GROWTH_SIDES,SIDE_FRONT_GROUPS:SIDE_FRONT_GROUPS,
    frontChoiceGroupIds:frontChoiceGroupIds,sideFrontState:sideFrontState,
    frontSegmentsOpen:frontSegmentsOpen,
    frontStageRecord:frontStageRecord,FRONT_DONE_NOTE:FRONT_DONE_NOTE,
    SIDE_REQ:SIDE_REQ,ROMANCE_SIDE_MEMBER:ROMANCE_SIDE_MEMBER,ROMANCE_GATE:ROMANCE_GATE,
    ELIGIBILITY_KEY:ELIGIBILITY_KEY,
    ELIGIBILITY_MAX_AGE_MS:ELIGIBILITY_MAX_AGE_MS,
    eligibilityMemberRow:eligibilityMemberRow,
    sanitizeEligibilityMembers:sanitizeEligibilityMembers,
    readEligibilityCache:readEligibilityCache,
    romanceCtxFromCache:romanceCtxFromCache,sideCtx:sideCtx,
    affinityFromSave:affinityFromSave,duoSongIds:duoSongIds,
    nextUnread:nextUnread,navLabelFor:navLabelFor,
    resolveReaderHash:resolveReaderHash,parseOptionLine:parseOptionLine,
    parseCombined:parseCombined,parseEmbedded:parseEmbedded,
    isChoiceLabel:isChoiceLabel,grantDirect:grantDirect,queueReward:queueReward,
    award:award,flushQueue:flushQueue,playerKeyFor:playerKeyFor,
    readerKeyFor:readerKeyFor,loadReader:loadReader,storeReader:storeReader,
    chapterReward:chapterReward,sideReward:sideReward,
    completeReward:completeReward,archiveRewardPlan:archiveRewardPlan,
    queueMemory:queueMemory,memoryEvent:memoryEvent,
    MUSIC:MUSIC,MUSIC_ASSET_BASE:MUSIC_ASSET_BASE,
    DUO_SONGS:DUO_SONGS,DUO_COVERS:DUO_COVERS,
    CHAPTER_ARCHIVE:CHAPTER_ARCHIVE,CHOICE_GROUPS:CHOICE_GROUPS,
    CHOICE_SETTLEMENT:CHOICE_SETTLEMENT,isMarkedChoice:isMarkedChoice,
    applyChoiceAffinity:applyChoiceAffinity,
    pendingChoiceAffinity:pendingChoiceAffinity,
    settlePendingChoiceAffinity:settlePendingChoiceAffinity,
    LEGACY_GAP_CHAPTERS:LEGACY_GAP_CHAPTERS,legacyChoiceGap:legacyChoiceGap,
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
    isNewPlayer:isNewPlayer,hasOldProgress:hasOldProgress,claimIdFor:claimIdFor,
    taipeiDate:taipeiDate,recordStoryMission:recordStoryMission,
    backfillStoryMission:backfillStoryMission};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  global.AstraStoryNewFlow=api;

  if(typeof document==="undefined"||typeof localStorage==="undefined")return;
  var ls=localStorage;

  function toast(msg){
    /* 播放器內分級：選項/完成/獎勵等系統話不壓劇情（靠選中態與結算頁）；
       鎖定/載入失敗等需要玩家知道的訊息，改走播放器內通知，不吞沒。 */
    if(document.getElementById("sn-player-root")){
      if(/已記錄你的選擇|本章讀完|這篇讀完了|星墨|已入帳|已收藏|收進歌單/.test(msg))return;
      document.dispatchEvent(new CustomEvent("astra-player-notice",
        {detail:{message:msg}}));
      return;
    }
    var d=document.getElementById("sn-flow-toast");
    if(!d){d=document.createElement("div");d.id="sn-flow-toast";
      d.setAttribute("role","status");
      d.style.cssText="position:fixed;left:50%;bottom:calc(3.95rem + env(safe-area-inset-bottom,0px) + 12px);transform:translateX(-50%);"+
        "z-index:10000;background:#2c1e4d;color:#f4f1ff;border:1px solid #a78bfa;pointer-events:none;"+
        "border-radius:16px;padding:10px 16px;font-weight:700;max-width:min(86vw,420px);font-size:14px;line-height:1.55;"+
        "text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45)";
      document.body.appendChild(d);}
    d.style.top="auto";
    d.style.bottom="calc(3.95rem + env(safe-area-inset-bottom,0px) + 12px)";
    d.textContent=msg;d.style.display="block";
    clearTimeout(d._t);d._t=setTimeout(function(){d.style.display="none";},2400);
  }
  /* fo-v2 序章內容版本遷移：舊 ch00 選擇/游標快照保留後重置，
     read/獎勵 claim/已結算標記不動（不重發）；未結算舊 ch00
     pending 結算移除（舊選項語意與新版不同，不以新 gid 結算）。
     contentVersions 標記後不再重跑，v2 選擇不被清。 */
  function migratePrologueV2(ls,st){
    if(!isObj(st))return false;
    if(isObj(st.contentVersions)&&st.contentVersions.ch00==="fo-v2")
      return false;
    var legacy={};
    ["ch00#0","ch00#1"].forEach(function(gid){
      if(isObj(st.choices)&&st.choices[gid]){
        legacy[gid]=st.choices[gid];delete st.choices[gid];}});
    var posKey="astra-story-player-v1:"+playerKeyFor(savePlayerName(ls));
    var pos=readJSON(ls,posKey);
    if(isObj(pos)&&isObj(pos.ch00)&&
       (Number(pos.ch00.idx)>0||Number(pos.ch00.max)>0)){
      legacy.pos={idx:Number(pos.ch00.idx)||0,
        max:Number(pos.ch00.max)||0};
      pos.ch00={idx:0,max:0};writeJSON(ls,posKey,pos);
    }
    var save=readJSON(ls,SAVE_KEY);
    if(isObj(save)&&Array.isArray(save.choiceAffinityPending)){
      var before=save.choiceAffinityPending.length;
      save.choiceAffinityPending=save.choiceAffinityPending.filter(
        function(x){return !x||(x.gid!=="ch00#0"&&x.gid!=="ch00#1");});
      if(save.choiceAffinityPending.length!==before)
        writeJSON(ls,SAVE_KEY,save);
    }
    if(Object.keys(legacy).length){
      legacy.from="ch00-legacy";legacy.at=Date.now();
      st.legacyCh00=legacy;
    }
    if(!isObj(st.contentVersions))st.contentVersions={};
    st.contentVersions.ch00="fo-v2";
    return true;
  }
  function readerState(){
    var s=loadReader(ls,savePlayerName(ls));
    if(!isObj(s))s={};
    if(!isObj(s.choices))s.choices={};
    if(!isObj(s.sideRead))s.sideRead={};
    if(!isObj(s.sideFront))s.sideFront={};
    if(!isObj(s.reveal))s.reveal={};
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
    if(!p||!Array.isArray(p.read))return [];
    var own=playerKeyFor(savePlayerName(ls));
    if(p.owner&&p.owner!==own&&p.owner!=="guest")return [];
    return p.read;
  }

  /* ================= story-new 閱讀頁 ================= */
  function initReader(){
    var secs=CHAPTERS.map(function(id){return document.getElementById(id);})
      .filter(Boolean);
    if(!secs.length)return false;
    var sideSecs=SIDES.map(function(id){return document.getElementById(id);})
      .filter(Boolean);
    var st=readerState();
    migratePrologueV2(ls,st);
    /* 補計：先前已選但未計分（功能上線前/當時無主存檔）的選擇，
       首次計分一次；已計分者 applyChoiceAffinity 內部擋下不重算。 */
    Object.keys(st.choices).forEach(function(gid){
      var c=st.choices[gid];
      if(c&&c.key&&applyChoiceAffinity(ls,gid,c.key,st).ok)
        queuePendingConfession(st,gid,c.key);
    });
    saveReader(st);
    /* 延遲結算送出：部署同批注入
       __ASTRA_CHOICE_SETTLEMENT__={enabled:true,url,key} 才啟用
       （url=Supabase base URL，程式接 /functions/v1/choice-affinity；
       注入須在本檔 script 之前：index.html 與 story-new shell 兩處；
       現況未注入，見 deploy/FLAGS-20261228.md）；
       未注入/訪客不發請求，pending 保留不遺失。結算成功後存
       reader 標記；好感顯示由權威鏡像同步（不在此寫本機好感）。 */
    try{
      var settleCfg=global.__ASTRA_CHOICE_SETTLEMENT__;
      if(isObj(settleCfg)&&settleCfg.enabled===true&&settleCfg.url){
        settlePendingChoiceAffinity(ls,{
          endpoint:String(settleCfg.url).replace(/\/+$/,"")+
            "/functions/v1/choice-affinity",
          apikey:settleCfg.key||"",
          reader:st,
          getSession:function(){
            try{
              var v=JSON.parse(ls.getItem("astra-cloud-session-v1")||"null");
              var sess=v&&(v.currentSession||v);
              return sess&&sess.access_token?sess:null;
            }catch(e){return null;}
          }}).then(function(){saveReader(st);})
          .catch(function(){});
      }
    }catch(e){}
    /* 今日已讀完主線但日常 story 未計：追溯補記（去重，只補一次） */
    backfillStoryMission(ls,st.archive);

    var css=document.createElement("style");css.id="sn-flow-css";
    css.textContent=
      /* 2026-12-27 蓮截圖修復：頁首收卡片、標題不醜斷行、
         支線連結成鈕、續讀條避音樂鈕、文字不壓背景圖 */
      ".sn-head{background:rgba(20,14,40,.94);border:1px solid rgba(196,167,255,.38);border-radius:16px;padding:20px 22px 16px;margin:0 0 16px;box-shadow:0 12px 32px rgba(0,0,0,.35)}"+
      ".sn-head h1{font-size:clamp(27px,7.4vw,40px);line-height:1.22;margin:0 0 10px;letter-spacing:.04em;word-break:keep-all}"+
      ".sn-head p{margin:6px 0;line-height:1.75}"+
      ".sn-head a[href=\"#side-stories\"]{display:inline-flex;align-items:center;min-height:44px;padding:6px 18px;margin-top:6px;background:#3a2a6b;border:1px solid rgba(232,200,122,.65);border-radius:999px;text-decoration:none;font-weight:800;box-sizing:border-box}"+
      "#sn-resume{padding-right:76px!important;box-sizing:border-box;line-height:1.7}"+
      "#sn-resume a{white-space:nowrap;font-weight:900}"+
      ".sn-done-bar{padding-right:64px;box-sizing:border-box}"+
      "@media(max-width:600px){main{padding-left:16px!important;padding-right:16px!important}.sn-head{padding:18px 20px 14px}}"+
      ".sn-choices{display:flex;flex-direction:column;gap:8px;margin:12px 0}"+
      ".sn-choice-btn{text-align:left;background:#3a2a6b;color:#f2eefc;"+
      "border:1px solid rgba(196,167,255,.45);border-radius:12px;padding:12px 14px;"+
      "font:inherit;line-height:1.6;cursor:pointer;width:100%}"+
      ".sn-choice-btn[aria-pressed=\"true\"]{background:#6d4fc2;border-color:#e8c87a;"+
      "box-shadow:0 0 0 1px #e8c87a inset}"+
      ".sn-choice-label{color:#e8c87a;font-weight:800;margin:14px 0 4px}"+
      ".sn-locked>*:not(h2):not(.sn-lock-note){display:none!important}"+
      ".sn-seg-hidden{display:none!important}"+
      ".sn-seg-note{background:#241b45;border:1px dashed rgba(196,167,255,.6);"+
      "border-radius:12px;padding:14px;color:#cfc4f5}"+
      ".sn-locked{padding:16px}"+
      ".sn-locked h2{margin:0 0 10px;line-height:1.35}"+
      ".sn-lock-note{background:#241b45;border:1px dashed rgba(196,167,255,.6);"+
      "border-radius:12px;margin:0;padding:12px 14px;line-height:1.7;color:#cfc4f5}"+
      ".sn-done-bar{margin-top:18px;border-top:1px solid rgba(196,167,255,.35);"+
      "padding-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}"+
      ".sn-done-btn{background:#e8c87a;color:#241b45;border:0;border-radius:999px;"+
      "padding:12px 20px;font:inherit;font-weight:900;cursor:pointer}"+
      ".sn-done-btn[disabled]{opacity:.55;cursor:default}"+
      ".sn-next-btn{background:transparent;color:#e8c87a;border:1px solid #e8c87a;"+
      "border-radius:999px;padding:11px 18px;font:inherit;font-weight:800;cursor:pointer}"+
      "#sn-nav a{display:inline-flex;align-items:center;min-height:44px;"+
      "padding:8px 14px;box-sizing:border-box}"+
      "#sn-nav a.sn-nav-locked{opacity:.45}"+
      "#sn-nav a.sn-nav-current{background:#e8c87a;color:#241b45;"+
      "font-weight:900;box-shadow:0 0 0 2px rgba(232,200,122,.55)}"+
      "#sn-nav a:focus-visible,.sn-choice-btn:focus-visible,"+
      ".sn-done-btn:focus-visible,.sn-next-btn:focus-visible{"+
      "outline:3px solid #e8c87a;outline-offset:2px}"+
      /* 固定返回鈕（ui-lifecycle）高約44px+top36，錨點捲動預留，
         章標題不被遮；頁尾預留音樂鈕高度，末段按鈕不被蓋 */
      "section[id],#side-stories{scroll-margin-top:96px}"+
      "main{padding-bottom:76px}"+
      "@media(max-width:600px){section{padding-left:36px!important;padding-right:36px!important}}"+
      ".sn-read-tag{color:#ffe9a8;font-weight:800}"+
      ".sn-branch[hidden]{display:none!important}"+
      ".sn-reveal-hidden{display:none!important}"+
      ".sn-reveal-bar{margin:16px 64px 4px 0}"+
      ".sn-reveal-btn{width:100%;min-height:48px;background:#3a2a6b;"+
      "color:#ffe9a8;border:1px solid #e8c87a;border-radius:999px;"+
      "font:inherit;font-weight:900;cursor:pointer;padding:12px 18px}"+
      ".sn-reveal-btn[disabled]{opacity:.55;cursor:default}"+
      ".sn-reveal-btn:focus-visible{outline:3px solid #e8c87a;outline-offset:2px}"+
      ".sn-branch-hint{color:#a99bd8;font-size:.88rem;margin:2px 0 10px}"+
      ".sn-cg{margin:12px 0}.sn-cg img{display:block;width:100%;height:auto;"+
      "object-fit:contain;border-radius:12px}"+
      "#sn-music-btn{position:fixed;right:14px;width:44px;height:44px;"+
      "bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:10001;"+
      "background:#2c1e4d;color:#f4f1ff;border:1px solid #a78bfa;"+
      "border-radius:999px;padding:0;display:grid;place-items:center;"+
      "cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.45)}"+
      "#sn-music-btn svg{width:22px;height:22px;display:block}"+
      "#sn-music-btn .sn-music-slash{display:none}"+
      "#sn-music-btn.is-off{color:#9d92c4}"+
      "#sn-music-btn.is-off .sn-music-slash{display:block}"+
      "#sn-music-btn .sn-sr-only{position:absolute;width:1px;height:1px;"+
      "overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}";
    document.head.appendChild(css);

    /* ---- 開發文案清理：字數/複審/DRAFT 不外露給玩家 ---- */
    function cleanDevCopy(){
      document.title="FIRST ORBIT・主線故事";
      var h1=document.querySelector("main h1");
      if(h1)h1.innerHTML="FIRST ORBIT <br>主線故事";
      /* 頁首（標題/引言/支線連結）收進卡片，文字不直接壓背景圖、
         不被固定返回鈕與裝飾線遮 */
      if(h1&&h1.parentNode&&!h1.parentNode.classList.contains("sn-head")){
        var head=document.createElement("div");head.className="sn-head";
        h1.parentNode.insertBefore(head,h1);head.appendChild(h1);
        /* 目錄/續讀條會插在標題與引言之間，改挑 main 直屬 p
           （排除續讀條）收進卡片，引言與支線連結不落卡外 */
        var ps=document.querySelectorAll("main > p"),moved=0;
        for(var i=0;i<ps.length&&moved<3;i++){
          if(ps[i].id==="sn-resume")continue;
          head.appendChild(ps[i]);moved++;
        }
      }
      document.querySelectorAll("main > p,.sn-head > p").forEach(function(p){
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
      document.querySelectorAll("section p,main > p,.sn-head > p").forEach(function(p){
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
      /* key 可為多選共用段（如 duo05 共通結尾 "A,B,C"，D 走變體） */
      var keys=String(key).split(",");
      if(!branchByGroup[gid])branchByGroup[gid]={};
      keys.forEach(function(k){
        var arr=(branchByGroup[gid][k]=branchByGroup[gid][k]||[]);
        if(arr.indexOf(el)<0)arr.push(el);
      });
      el.classList.add("sn-branch");el.dataset.branchKey=key;
      /* fixes-s 統一分支契約：播放器只認 data-sn-branch，
         內嵌選項分支也要寫，否則兩分支全進播放器合併同頁 */
      el.dataset.snBranch=gid+":"+key;
      var saved=st.choices[gid];
      el.hidden=!(saved&&keys.indexOf(saved.key)>=0);
    }
    function refreshBranches(gid){
      var saved=st.choices[gid];
      var map=branchByGroup[gid]||{},seen=[];
      Object.keys(map).forEach(function(k){
        map[k].forEach(function(el){
          if(seen.indexOf(el)>=0)return;seen.push(el);
          var keys=String(el.dataset.branchKey||"").split(",");
          el.hidden=!(saved&&keys.indexOf(saved.key)>=0);
        });
      });
      document.querySelectorAll(
        '.sn-branch-hint[data-choice-group="'+gid+'"]')
        .forEach(function(h){h.hidden=!!saved;});
    }
    function splitBranchPara(gid,p){
      var text=p.textContent||"";
      var re=/（選([ABCD])）/g,m,parts=[],last=0,lastKey=null;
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
        if(next&&next.tagName==="P"&&/（選[ABCD]）/.test(next.textContent||""))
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

    /* 正史只寫第一次。已讀章的分支回顧由全屏播放器暫存，不能走本結算入口。
       本層只保護本機閱讀器；跨裝置首筆與結算仍需後端原子性保證。 */
    function selectCanonicalChoice(secId,gid,o){
      var sec=document.getElementById(secId);
      if(!sec||sectionDone(sec))return false;
      var latest=loadReader(ls,savePlayerName(ls));
      var prior=latest.choices&&latest.choices[gid];
      if(prior||st.choices[gid]){
        if(prior)st.choices[gid]=prior;
        return st.choices[gid].key===o.key;
      }
      st.choices[gid]={key:o.key,text:o.text,at:Date.now()};
      if(!storeReader(ls,savePlayerName(ls),st)){
        delete st.choices[gid];toast("選擇尚未儲存，請再試一次。");return false;
      }
      var scored=applyChoiceAffinity(ls,gid,o.key,st);
      if(scored.ok)queuePendingConfession(st,gid,o.key);
      saveReader(st);
      return true;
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
          if(wrap.classList.contains("sn-seg-hidden"))return;
          if(!selectCanonicalChoice(secId,gid,o))return;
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
        if(wrap.classList.contains("sn-seg-hidden"))return;
        if(!selectCanonicalChoice(secId,gid,o))return;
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
      var m=/^(.+):([A-D](?:,[A-D])*)$/.exec(el.dataset.snBranch||"");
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
    /* 播放器接線（2026-12-28 fixes-p）：播放器開啟時 main 被隱藏、
       長頁捲動判定失效（rect 全 0，永遠停在序章 ink）。播放器翻頁
       以 setMusicPosition 明確告知章節＋錨點序號後，捲動判定讓位，
       不再被 resize/observer 的 eval 蓋回。secId=null=章節列表（輕音樂）。 */
    var playerMusic=null;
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
      /* 44×44 圖示鈕：SVG 音符，關閉時加斜線＋變暗，狀態可辨識；
         aria-label/aria-pressed 與螢幕閱讀器文字保留開關語意。 */
      musicBtn.innerHTML=
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '+
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" '+
        'aria-hidden="true"><path d="M9 18V5l12-2v13"/>' +
        '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' +
        '<path class="sn-music-slash" d="M3 3l18 18"/></svg>' +
        '<span class="sn-sr-only">'+(musicOn?"音樂：開":"音樂：關")+"</span>";
      musicBtn.classList.toggle("is-off",!musicOn);
      musicBtn.title=musicOn?"音樂：開（點按關閉）":"音樂：關（點按開啟）";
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
      if(playerMusic){playPosition(playerMusic.sec,playerMusic.anchor,force);return;}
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
        var bm=w&&w.dataset.snBranch&&/^(.+):([A-D](?:,[A-D])*)$/.exec(w.dataset.snBranch);
        if(bm){var sel=st.choices[bm[1]];
          if(!sel||bm[2].split(",").indexOf(sel.key)<0)return true;}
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
      if(sectionDone(sec))return; /* 不准已讀回顧重複結算 */
      if(sec.dataset.snGatePlaceholder||sec.dataset.snGateError){
        toast("這一章還沒載入好，稍後再試一次。");return;}
      var secId=sec.id;
      if(global.AstraStoryProgress)
        global.AstraStoryProgress.mark(ls,secId,"read");
      else{
        var p=readJSON(ls,"astra-storynew-progress-v1")||{read:[],last:""};
        if(p.read.indexOf(secId)<0)p.read.push(secId);
        p.last=secId;writeJSON(ls,"astra-storynew-progress-v1",p);
      }
      recordStoryMission(ls,secId,"complete");
      var rw=chapterReward(secId);
      var r=award(ls,rw.claimId,rw.amount,rw.source);
      recordMemory(secId,titleOf(sec));
      recordArchive(secId,titleOf(sec));
      var msg="本章讀完・"+awardMsg(r,rw.amount);
      if(CHAPTER_ARCHIVE[secId]){
        var ar=unlockArchive(ls,CHAPTER_ARCHIVE[secId]);
        if(ar.ok&&ar.added.length)msg+="；星墨紀事已收藏";
      }
      if(completionState(mainRead()).complete){
        var cr=completeReward();
        var r2=award(ls,cr.claimId,cr.amount,cr.source);
        msg+="；全章完成・"+awardMsg(r2,cr.amount);
      }
      toast(msg);
      /* refreshLocks 內含 syncNav：✓標籤/解鎖/計數/下一章同步 */
      refreshLocks();refreshDoneBars();
      /* 讀完 ch11 起專輯歌解鎖，重估目前位置音樂 */
      evalMusicPosition(true);
      /* gate 模式：寫權威進度（下一章解鎖/獎勵資格）＋補抓
         新解鎖章節正文；legacy 模式兩者皆 no-op */
      syncGateProgress();ensureUnlockedPlaceholders();
    }
    function frontChoicesAnswered(secId){
      return frontChoiceGroupIds(secId).every(function(g){
        return !!st.choices[g];});
    }
    /* 前段完成：只記階段與紀錄。刻意不呼叫 award／recordMemory／
       unlockDuoSong，不寫 sideRead（整篇未完成、計數不增加）。 */
    function completeSideFront(sec){
      var state=sideFrontState(sec.id,mainRead(),st.sideRead,st.sideFront);
      if(!state.isGrowth||state.complete||state.fullyUnlocked)return;
      if(!frontSegmentsOpen(sec.id,mainRead(),st.sideRead)){
        toast("後面的故事，會隨著主線往前走，在合適的時候展開。");return;}
      if(!frontChoicesAnswered(sec.id)){
        toast("先做出選擇，再讀完前段。");return;}
      if(!st.sideFront[sec.id]){
        st.sideFront[sec.id]=Date.now();
        var rec=frontStageRecord(sec.id,titleOf(sec));
        if(rec&&!st.archive.some(function(a){return a.id===rec.id;}))
          st.archive.push({id:rec.id,stage:rec.stage,
            title:rec.title,at:Date.now()});
        saveReader(st);
      }
      toast(FRONT_DONE_NOTE);
      refreshLocks();refreshDoneBars();renderMemories();
    }
    function completeSide(sec){
      if(sectionDone(sec))return;
      if(sec.dataset.snGatePlaceholder||sec.dataset.snGateError){
        toast("這一篇還沒載入好，稍後再試一次。");return;}
      if(!sideSegmentState(sec.id,mainRead(),st.sideRead,st.sideFront).fullyUnlocked){
        toast("後段會隨著主線往前走，在合適的時候展開。");return;}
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
      syncGateProgress();ensureUnlockedPlaceholders();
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
          nx.dataset.nextSec=CHAPTERS[idx+1];
          if(CHAPTER_PENDING[CHAPTERS[idx+1]]&&
             mainRead().indexOf(CHAPTERS[idx+1])<0)
            nx.textContent="下一章・待續";
          nx.addEventListener("click",function(){
            if(!chapterUnlocked(CHAPTERS[idx+1],mainRead())){
              toast(CHAPTER_PENDING[CHAPTERS[idx+1]]&&
                mainRead().indexOf(sec.id)>=0
                ?CHAPTER_PENDING_NOTE:"先讀完本章，下一章就會展開。");
              return;
            }
            goTo(CHAPTERS[idx+1],{hash:"push",scroll:"smooth"});
          });
          bar.appendChild(nx);
        }
      }
      btn.addEventListener("click",function(){
        if(isSide){
          var fs=sideFrontState(sec.id,mainRead(),st.sideRead,st.sideFront);
          if(fs.isGrowth&&!fs.fullyUnlocked&&!fs.complete)
            completeSideFront(sec);
          else completeSide(sec);
        }else completeChapter(sec);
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
        /* 未載入、鎖定或載入失敗不能提供可領獎的完成操作；保留已讀標記。 */
        var gate=d.sec&&d.sec.dataset;
        if(gate&&(gate.snGatePlaceholder||gate.snGateError||gate.snLocked)){
          d.btn.disabled=true;
          d.btn.textContent=gate.snGateError?"故事暫時無法載入":"故事尚未展開";
          d.tag.textContent=done?"已讀":"";
          return;
        }
        var answered=choicesAnswered(id);
        var segOpen=!d.isSide||
          sideSegmentState(id,read,st.sideRead,st.sideFront).fullyUnlocked;
        var fs=d.isSide?sideFrontState(id,read,st.sideRead,st.sideFront)
          :null;
        if(fs&&fs.isGrowth&&!segOpen&&!done){
          var frontAnswered=frontChoicesAnswered(id);
          var frontOpen=frontSegmentsOpen(id,read,st.sideRead);
          d.btn.disabled=fs.frontDone||!frontOpen||!frontAnswered;
          d.btn.textContent=fs.frontDone?"✓ 前段已讀完"
            :(!frontOpen?"後段會隨主線展開"
            :(!frontAnswered?"先做出選擇，再讀完前段"
              :"讀完前段"));
          d.tag.textContent=fs.frontDone?"前段已讀":"";
          return;
        }
        d.btn.disabled=done||!answered||!segOpen;
        d.btn.textContent=done?"✓ 已讀完（獎勵已領）"
          :(!segOpen?"後段會隨主線展開"
          :(!answered?"先做出選擇，再按讀完"
            :(d.isSide?"讀完這篇・領星墨 +"+REWARDS.side
                      :"讀完本章・領星墨 +"+REWARDS.chapter)));
        d.tag.textContent=done?"已讀":"";
      });
    }

    /* ---- 章節目錄同步＋hash 路由（單一權威） ----
       根因：先前目錄標籤只在頁面載入時由 inline script 用當時
       進度渲染，讀完章節只更新計數、✓/解鎖標籤不更新；捲動與
       「下一章」只 scrollIntoView、不寫 hash，hash 停在進站的
       #ch00，重載/返回都回到錯章。本引擎統一擁有 current：
       明確導覽（目錄/下一章/續讀）pushState 進歷史、被動捲動
       跨章 replaceState 不洗歷史、hashchange（返回/前進/手改）
       依 hash 捲動、鎖定或不存在的 hash 導向下一未讀章不劇透。 */
    var currentSecId="";
    var userInteracted=false;
    ["pointerdown","wheel","keydown","touchstart"].forEach(function(ev){
      window.addEventListener(ev,function(){userInteracted=true;},
        {passive:true});
    });
    function sideCtxNow(){
      /* fixes-y 資格讀後端結算快取（門檻不在公開包）經硬化讀取：
         owner/at/型別不符 fail-closed；無快取同樣鎖定。 */
      return sideCtx(ls);
    }
    function progLast(){
      if(global.AstraStoryProgress){
        try{var v=global.AstraStoryProgress.legacyView(ls);
          if(v&&v.last)return v.last;}catch(e){}
      }
      var p=readJSON(ls,"astra-storynew-progress-v1");
      if(p&&p.owner&&p.owner!==playerKeyFor(savePlayerName(ls))&&
         p.owner!=="guest")return "";
      return p&&p.last?p.last:"";
    }
    function syncNav(){
      var read=mainRead();
      var count=document.getElementById("sn-count");
      if(count)count.textContent=
        "已讀 "+publishedRead(read).length+"／"+CHAPTERS.length+" 章";
      document.querySelectorAll("#sn-nav a[data-ch]").forEach(function(a){
        var id=a.dataset.ch,open=chapterUnlocked(id,read),
            done=read.indexOf(id)>=0,isCur=currentSecId===id;
        a.textContent=navLabelFor(id,read);
        a.classList.toggle("read",done);
        a.classList.toggle("sn-nav-locked",!open);
        a.classList.toggle("sn-nav-current",isCur);
        a.setAttribute("aria-disabled",open?"false":"true");
        if(isCur)a.setAttribute("aria-current","true");
        else a.removeAttribute("aria-current");
        a.setAttribute("aria-label",
          CH_TITLES[CHAPTERS.indexOf(id)]+
          (open?(done?"，已讀":""):"，故事尚未展開")+
          (isCur?"，目前章節":""));
      });
      var sideDone=SIDES.filter(function(id){
        return st.sideRead[id];}).length;
      var sideLink=document.querySelector(
        '#sn-nav a[href="#side-stories"]');
      if(sideLink){
        sideLink.textContent="支線故事（已讀 "+sideDone+"／19）";
        var sideCur=currentSecId==="side-stories"||
          SIDES.indexOf(currentSecId)>=0;
        sideLink.classList.toggle("sn-nav-current",sideCur);
        if(sideCur)sideLink.setAttribute("aria-current","true");
        else sideLink.removeAttribute("aria-current");
      }
      document.querySelectorAll(".sn-next-btn").forEach(function(btn){
        var nx=btn.dataset.nextSec;
        if(!nx)return;
        var open=chapterUnlocked(nx,read);
        btn.textContent=open?"下一章 →":"🔒 下一章・讀完本章後展開";
        btn.setAttribute("aria-disabled",open?"false":"true");
      });
      var resume=document.getElementById("sn-resume");
      if(!resume){
        /* 續讀 banner 即時建立（2026-12-21 A線）：全新玩家同一
           session 讀完第一章後不必 reload 才出現；插入在目錄後、
           以目前章節為錨補償位移，閱讀位置不跳動。 */
        var navEl=document.getElementById("sn-nav");
        if(navEl&&navEl.parentNode){
          var anchorEl=document.getElementById(currentSecId);
          var beforeTop=anchorEl?anchorEl.getBoundingClientRect().top:null;
          resume=document.createElement("p");resume.id="sn-resume";
          resume.innerHTML="上次讀到 <b></b>　<a>繼續閱讀 →</a>";
          resume.hidden=true;
          navEl.parentNode.insertBefore(resume,navEl.nextSibling);
          if(anchorEl&&beforeTop!==null&&
             beforeTop<(window.innerHeight||0)*0.42){
            var delta=anchorEl.getBoundingClientRect().top-beforeTop;
            if(delta)window.scrollBy(0,delta);
          }
        }
      }
      if(resume){
        var last=progLast();
        if(last&&CHAPTERS.indexOf(last)>=0&&
           chapterUnlocked(last,read)){
          var sec=document.getElementById(last);
          var h=sec&&sec.querySelector("h2");
          var full=h&&!sec.dataset.snLocked
            ?h.textContent.trim():CH_TITLES[CHAPTERS.indexOf(last)];
          var b=resume.querySelector("b"),ra=resume.querySelector("a");
          if(b)b.textContent=full;
          if(ra)ra.href="#"+last;
          resume.hidden=false;
        }else resume.hidden=true;
      }
      var ci=CHAPTERS.indexOf(currentSecId);
      document.title=(ci>=0?CH_TITLES[ci]+"・":"")+
        "FIRST ORBIT・主線故事";
    }
    function writeHash(id,mode){
      if(!id||mode==="none")return;
      var url="#"+id;
      if(location.hash===url)return;
      try{
        if(mode==="push")history.pushState(null,"",url);
        else history.replaceState(null,"",url);
      }catch(e){location.hash=id;}
    }
    function scrollToId(id,behavior){
      var el=document.getElementById(id);
      if(el)el.scrollIntoView({behavior:behavior||"auto",block:"start"});
    }
    function setCurrent(id,opts){
      opts=opts||{};
      currentSecId=id;
      if(CHAPTERS.indexOf(id)>=0&&global.AstraStoryProgress&&
         global.AstraStoryProgress.setLast)
        global.AstraStoryProgress.setLast(ls,id);
      writeHash(id,opts.hash||"replace");
      syncNav();
      if(opts.scroll)scrollToId(id,opts.scroll);
      evalMusicPosition(false);
    }
    function goTo(id,opts){
      var r=resolveReaderHash("#"+id,mainRead(),st.sideRead,sideCtxNow());
      if(r.kind==="locked"){toast("這段故事尚未展開。");return false;}
      if(r.kind!=="chapter"&&r.kind!=="side"&&r.kind!=="side-head")
        return false;
      setCurrent(r.id,opts||{hash:"push",scroll:"smooth"});
      return true;
    }
    function applyHash(opts){
      opts=opts||{};
      var r=resolveReaderHash(location.hash,mainRead(),
        st.sideRead,sideCtxNow());
      if(r.kind==="foreign"){
        /* 登入回跳等非閱讀錨點不碰；目錄仍同步目前位置 */
        if(!currentSecId){
          var last=progLast();
          currentSecId=CHAPTERS.indexOf(last)>=0&&
            chapterUnlocked(last,mainRead())?last:CHAPTERS[0];
        }
        syncNav();return;
      }
      if(r.kind==="none"){
        setCurrent(CHAPTERS[0],{hash:"none",scroll:false});
        if(opts.scrollTop)window.scrollTo(0,0);
        return;
      }
      if(r.kind==="locked"||r.kind==="invalid"){
        if(r.kind==="locked")toast("這段故事尚未展開。");
        setCurrent(r.fallback,{hash:"replace",scroll:"auto"});
        return;
      }
      setCurrent(r.id,{hash:"none",scroll:"auto"});
    }
    window.addEventListener("hashchange",function(){
      applyHash({scrollTop:true});
    });
    var scrollTrackQueued=false;
    function trackScroll(){
      if(scrollTrackQueued)return;scrollTrackQueued=true;
      var done=false;
      var run=function(){
        if(done)return;done=true;scrollTrackQueued=false;
        var bandY=(window.innerHeight||0)*0.42,found=null;
        var head=document.getElementById("side-stories");
        var all=secs.concat(head?[head]:[]).concat(sideSecs);
        for(var i=0;i<all.length;i++){
          var r=all[i].getBoundingClientRect();
          if(r.top<=bandY&&r.bottom>bandY){found=all[i];break;}
        }
        if(!found||found.id===currentSecId)return;
        var res=resolveReaderHash("#"+found.id,mainRead(),
          st.sideRead,sideCtxNow());
        if(res.kind==="chapter"||res.kind==="side"||
           res.kind==="side-head")
          setCurrent(found.id,{hash:"replace",scroll:false});
        /* 鎖定段落經過時保留上一章 current/hash，不跳章不劇透 */
      };
      if(window.requestAnimationFrame)window.requestAnimationFrame(run);
      setTimeout(run,80);
    }
    window.addEventListener("scroll",trackScroll,{passive:true});

    /* ---- 循序鎖 ---- */
    function lockNote(sec,msg){
      var n=sec.querySelector(".sn-lock-note");
      if(!n){n=document.createElement("p");n.className="sn-lock-note";
        var h=sec.querySelector("h2");
        if(h&&h.nextSibling)sec.insertBefore(n,h.nextSibling);
        else sec.appendChild(n);}
      n.textContent=msg;
    }
    /* D2 篇內分段：未達門檻的後段整段隱藏（含標題/選項），
       只留一句中性提示，不露年份、標題或內容；已讀全開不收回。 */
    function refreshSegments(sec,read){
      var gates=SIDE_SEGMENT_GATES[sec.id];
      var old=sec.querySelector(".sn-seg-note");if(old)old.remove();
      if(!gates)return;
      var state=sideSegmentState(sec.id,read,st.sideRead,st.sideFront);
      var gateByMarker={};
      state.gates.forEach(function(g){gateByMarker[g.marker]=g;});
      var hiding=false,firstHidden=null;
      [].slice.call(sec.children).forEach(function(el){
        if(el.classList&&el.classList.contains("sn-done-bar"))return;
        var text=(el.textContent||"").trim();
        gates.forEach(function(g){
          var isMarker=g.marker.indexOf("SE")===0
            ? text.indexOf(g.marker)===0
            : text.indexOf(g.marker)>=0&&el.tagName==="H3";
          if(isMarker)hiding=!gateByMarker[g.marker].unlocked;
        });
        el.classList.toggle("sn-seg-hidden",hiding);
        if(hiding){
          el.setAttribute("aria-hidden","true");
          if(!firstHidden)firstHidden=el;
          el.querySelectorAll("button").forEach(function(b){b.disabled=true;});
        }else{
          el.removeAttribute("aria-hidden");
          el.querySelectorAll(".sn-choice-btn").forEach(function(b){
            b.disabled=false;});
        }
      });
      if(firstHidden){
        var note=document.createElement("p");note.className="sn-seg-note";
        note.textContent=(st.sideFront&&st.sideFront[sec.id])
          ?FRONT_DONE_NOTE
          :"後面的故事，會隨著主線往前走，在合適的時候展開。";
        sec.insertBefore(note,firstHidden);
      }
    }

    /* ---- 逐段揭示（2026-12-27 蓮截圖回報）----
       未讀章節一次顯示一段，點「下一段」才跳下一段；選項段
       未答時不能跳過，答完自動揭示分支段。已讀章全文回看。
       進度存 reader state，離開回來續讀同一段。 */
    function revealUnits(sec){
      return [].slice.call(sec.children).filter(function(el){
        if(el.tagName==="H2")return false;
        var c=el.classList;if(!c)return true;
        if(c.contains("meta")||c.contains("sn-cg")||
           c.contains("sn-done-bar")||c.contains("sn-lock-note")||
           c.contains("sn-seg-note")||c.contains("sn-reveal-bar")||
           c.contains("sn-branch-hint")||c.contains("sn-seg-hidden"))
          return false;
        if(el.hidden)return false;
        return true;
      });
    }
    function sectionDone(sec){
      return SIDES.indexOf(sec.id)>=0?!!st.sideRead[sec.id]
        :mainRead().indexOf(sec.id)>=0;
    }
    function refreshReveal(sec){
      var bar=sec.querySelector(":scope > .sn-reveal-bar");
      var doneBar=sec.querySelector(":scope > .sn-done-bar");
      var units=revealUnits(sec);
      var full=sectionDone(sec)||!!sec.dataset.snLocked||
        !!sec.dataset.snGatePlaceholder||!!sec.dataset.snGateError;
      if(full||!units.length){
        units.forEach(function(el){el.classList.remove("sn-reveal-hidden");});
        if(bar)bar.remove();
        if(doneBar)doneBar.style.display="";
        return;
      }
      var count=Number(st.reveal[sec.id])||1;
      count=Math.max(1,Math.min(count,units.length));
      st.reveal[sec.id]=count;
      units.forEach(function(el,i){
        el.classList.toggle("sn-reveal-hidden",i>=count);});
      /* 分段未解鎖段與選項提示跟隨逐段隱藏，不提前露出 */
      [].slice.call(sec.children).forEach(function(el,idx,all){
        if(el.classList.contains("sn-seg-hidden"))
          el.classList.add("sn-reveal-hidden");
        if(el.classList.contains("sn-branch-hint")){
          var prev=all[idx-1];
          el.classList.toggle("sn-reveal-hidden",
            !prev||prev.classList.contains("sn-reveal-hidden")||
            prev.classList.contains("sn-seg-hidden"));
        }
      });
      if(doneBar)doneBar.style.display=count<units.length?"none":"";
      if(count>=units.length){if(bar)bar.remove();return;}
      if(!bar){
        bar=document.createElement("div");bar.className="sn-reveal-bar";
        var btn=document.createElement("button");btn.type="button";
        btn.className="sn-reveal-btn";bar.appendChild(btn);
        btn.addEventListener("click",function(){
          var u=revealUnits(sec);
          var cur=Number(st.reveal[sec.id])||1;
          if(cur>=u.length)return;
          st.reveal[sec.id]=cur+1;saveReader(st);
          recordStoryMission(ls,sec.id,cur+1);
          refreshReveal(sec);
          var nb=sec.querySelector(":scope > .sn-reveal-bar .sn-reveal-btn");
          var target=nb||sec.querySelector(":scope > .sn-done-bar");
          if(target)target.scrollIntoView({behavior:"smooth",block:"nearest"});
          evalMusicPosition(false);
        });
        sec.appendChild(bar);
      }
      var last=units[count-1];
      if(last.nextSibling!==bar)sec.insertBefore(bar,last.nextSibling);
      var btn2=bar.querySelector(".sn-reveal-btn");
      var gid=last.classList&&last.classList.contains("sn-choices")
        ?last.dataset.choiceGroup:null;
      var waitingChoice=!!(gid&&!st.choices[gid]);
      btn2.disabled=waitingChoice;
      btn2.textContent=waitingChoice?"先做出選擇"
        :"下一段 ▾（"+count+"／"+units.length+"）";
      btn2.setAttribute("aria-label",waitingChoice
        ?"先做出選擇，才能繼續下一段"
        :"顯示下一段，目前第 "+count+" 段，共 "+units.length+" 段");
    }
    function refreshReveals(){
      secs.concat(sideSecs).forEach(refreshReveal);
    }
    /* 選項答完自動揭示分支段（button handler 先跑、此處後跑） */
    document.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest(".sn-choice-btn");
      if(!b)return;
      var sec=b.closest("section[id]");if(!sec||sectionDone(sec))return;
      var units=revealUnits(sec);
      var count=Number(st.reveal[sec.id])||1;
      var wrap=b.closest(".sn-choices");
      if(wrap&&units[count-1]===wrap&&count<units.length){
        st.reveal[sec.id]=count+1;saveReader(st);
        recordStoryMission(ls,sec.id,count+1);
      }
      refreshReveal(sec);
    });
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
          lockNote(sec,sec.dataset.snGateError
            ?"故事載入失敗，請稍後再試。你的閱讀進度還在。"
            :"這段故事尚未展開。先陪他們走完眼前的路吧。");
        }else{
          if(h&&h.dataset.snTitle)h.textContent=h.dataset.snTitle;
          sec.removeAttribute("aria-label");
          var n=sec.querySelector(".sn-lock-note");if(n)n.remove();
        }
      });
      var sideCtx=sideCtxNow();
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
          lockNote(sec,sec.dataset.snGateError
            ?"故事載入失敗，請稍後再試。你的閱讀進度還在。"
            :"這段故事尚未展開。隨著主線往前走，會在合適的時候遇見它。");
        }else{
          if(h&&h.dataset.snTitle)h.textContent=h.dataset.snTitle;
          sec.removeAttribute("aria-label");
          var n=sec.querySelector(".sn-lock-note");if(n)n.remove();
        }
        refreshSegments(sec,read);
      });
      var sideHead=document.getElementById("side-stories");
      if(sideHead){
        var doneCount=SIDES.filter(function(id){return st.sideRead[id];}).length;
        sideHead.textContent="支線故事（已讀 "+doneCount+"／19 篇）";
      }
      /* 目錄標籤/計數/目前章節與鎖定狀態同一權威同步 */
      syncNav();
      refreshReveals();
    }
    document.addEventListener("click",function(e){
      var a=e.target.closest&&e.target.closest(
        '#sn-nav a[data-ch],#sn-nav a[href="#side-stories"],'+
        '#sn-resume a,main > p a[href="#side-stories"]');
      if(!a)return;
      e.preventDefault();
      var id=a.dataset.ch||
        (a.getAttribute("href")||"").replace(/^#/,"");
      goTo(id,{hash:"push",scroll:"smooth"});
    },true);

    /* ---- 共同記憶清單（本機可見，回主頁同步進聊天記憶） ---- */
    function renderMemories(){
      /* 記憶盒插在第一章之前；讀完章節時它長高會把正在讀的
         位置往下推（實測跳約250px）。以目前章節為錨補償位移，
         玩家視線不跳。 */
      var anchor=document.getElementById(currentSecId)||
        document.querySelector("main section");
      var before=anchor?anchor.getBoundingClientRect().top:null;
      var old=document.getElementById("sn-memories");
      if(old)old.remove();
      var stageRecs=st.archive.filter(function(a){
        return a.stage==="front"&&
          !st.sideRead[String(a.id).replace(/#front$/,"")];});
      if(st.memories.length||stageRecs.length){
        var box=document.createElement("section");box.id="sn-memories";
        if(st.memories.length){
          var h=document.createElement("h2");h.textContent="共同記憶";
          box.appendChild(h);
          var ul=document.createElement("ul");
          st.memories.slice().reverse().forEach(function(m){
            var li=document.createElement("li");li.textContent=m.text;
            ul.appendChild(li);
          });
          box.appendChild(ul);
        }
        if(stageRecs.length){
          var sh=document.createElement("h2");sh.textContent="階段紀錄";
          box.appendChild(sh);
          var sul=document.createElement("ul");
          stageRecs.slice().reverse().forEach(function(a){
            var li=document.createElement("li");
            li.textContent=a.title+"・後面的故事會隨主線展開";
            sul.appendChild(li);
          });
          box.appendChild(sul);
        }
        var main=document.querySelector("main");
        var first=main.querySelector("section");
        if(first)main.insertBefore(box,first);else main.appendChild(box);
      }
      if(anchor&&before!==null&&document.contains(anchor)&&
         before<(window.innerHeight||0)*0.42){
        var delta=anchor.getBoundingClientRect().top-before;
        if(delta)window.scrollBy(0,delta);
      }
    }
    var _record=recordMemory;
    recordMemory=function(secId,title){_record(secId,title);renderMemories();};

    /* ---- gate shell 晚到 section 整合（2026-12-22 A 線 K1） ----
       完成前一章後 renderer 補抓下一章正文換掉佔位，呼叫此函式
       做與初始載入相同的選項轉換/分支/封面/音樂錨點/完成列。 */
    function addSection(sec){
      if(!sec||!sec.id)return false;
      var isSide=SIDES.indexOf(sec.id)>=0;
      if(CHAPTERS.indexOf(sec.id)<0&&!isSide)return false;
      var h=sec.querySelector("h2");
      if(h)delete h.dataset.snTitle;
      groupsBySec[sec.id]=[];delete sec._snGroup;delete sec._snLastKey;
      transformSection(sec);hideBranches(sec);
      sec.querySelectorAll("[data-sn-branch]").forEach(function(el){
        var m=/^(.+):([A-D](?:,[A-D])*)$/.exec(el.dataset.snBranch||"");
        if(m)registerBranch(m[1],m[2],el);
      });
      if(DUO_COVERS[sec.id]&&!sec.querySelector(".sn-cg")){
        var fig=document.createElement("figure");fig.className="sn-cg";
        var img=document.createElement("img");
        img.src=DUO_COVERS[sec.id].src;img.alt=DUO_COVERS[sec.id].alt;
        img.loading="lazy";
        img.addEventListener("error",function(){fig.remove();});
        fig.appendChild(img);
        if(h&&h.nextSibling)sec.insertBefore(fig,h.nextSibling);
        else sec.appendChild(fig);
      }
      var list=anchorsFor(sec.id);
      if(list.length){
        var paras=[].slice.call(sec.querySelectorAll(":scope > p"));
        anchorEls[sec.id]=list.map(function(anchor,idx){
          var el=paras.filter(function(pp){
            return (pp.textContent||"").indexOf(anchor.match)>=0;})[0]||null;
          if(el)el.dataset.snMusicAnchor=anchor.song||"silence";
          return {anchor:anchor,el:el,idx:idx};
        }).filter(function(x){return !!x.el;});
        anchorEls[sec.id].forEach(function(x){secObserver.observe(x.el);});
      }
      if(!sec.querySelector(".sn-done-bar"))addDoneBar(sec,isSide);
      secObserver.observe(sec);
      refreshLocks();refreshDoneBars();evalMusicPosition(false);
      return true;
    }
    function gateClient(){
      var c=global.AstraStoryGate;
      return c&&c.enabled===true?c:null;
    }
    function ensureUnlockedPlaceholders(force){
      var R=global.AstraStoryGateRenderer;
      if(!R||!R.ensureChapter||!gateClient())return;
      var read=mainRead(),ctx=sideCtxNow();
      CHAPTERS.concat(SIDES).forEach(function(id){
        var sec=document.getElementById(id);
        if(!sec||!sec.dataset.snGatePlaceholder)return;
        var open=CHAPTERS.indexOf(id)>=0
          ?chapterUnlocked(id,read)
          :sideUnlocked(id,read,st.sideRead,ctx);
        if(open)R.ensureChapter(id,force);
      });
    }
    /* 權威進度同步：本機已完成章節依序寫入後端（event UUID
       持久化，失敗下次以同一 UUID 重試、冪等不重複完成）。
       獎勵 claim 在回主頁補發，資格以此進度為準；同步失敗
       佇列保留不遺失。legacy/訪客模式 no-op。 */
    var gateSyncing=false;
    function syncGateProgress(){
      var c=gateClient();
      if(!c||!c.syncProgress||gateSyncing)
        return Promise.resolve({ok:false,kind:"disabled"});
      gateSyncing=true;
      var read=mainRead();
      var completed=CHAPTERS.filter(function(id){
          return read.indexOf(id)>=0;})
        .concat(SIDES.filter(function(id){return !!st.sideRead[id];}));
      var key="astra-story-gate-sync-v1:"+
        playerKeyFor(savePlayerName(ls));
      var store=readJSON(ls,key)||{};
      function eventIdFor(id){
        if(!store[id]){
          store[id]=(global.crypto&&crypto.randomUUID)
            ?crypto.randomUUID()
            :"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,
              function(ch){var r=Math.random()*16|0;
                return (ch==="x"?r:(r&0x3|0x8)).toString(16);});
          writeJSON(ls,key,store);
        }
        return store[id];
      }
      return c.syncProgress({completedIds:completed,choices:st.choices,
        eventIdFor:eventIdFor,
        onBody:function(id,body){
          global.AstraStoryGateBodies=global.AstraStoryGateBodies||{};
          global.AstraStoryGateBodies[id]=body;}})
        .then(function(r){gateSyncing=false;
          ensureUnlockedPlaceholders(true);return r;})
        .catch(function(){gateSyncing=false;
          return {ok:false,kind:"retryable"};});
    }

    /* gate shell：inline 目錄腳本在 section 建好前執行，主線
       章節連結缺失時在此補齊（標籤由 syncNav 統一渲染） */
    (function ensureNavLinks(){
      var nav=document.getElementById("sn-nav");
      if(!nav||nav.querySelector("a[data-ch]"))return;
      var sideLink=nav.querySelector('a[href="#side-stories"]');
      CHAPTERS.forEach(function(id,i){
        var a=document.createElement("a");
        a.href="#"+id;a.dataset.ch=id;a.textContent=CH_TITLES[i];
        if(sideLink)nav.insertBefore(a,sideLink);
        else nav.appendChild(a);
      });
    })();
    refreshLocks();refreshDoneBars();renderMemories();
    /* 鎖定收合/選項轉換/記憶盒都改變版面高度，瀏覽器原生錨點
       跳轉位置已失效；以 hash 為準重新對齊目前章節 */
    applyHash({});
    evalMusicPosition(false);
    setTimeout(function(){
      if(!userInteracted&&currentSecId&&
         location.hash==="#"+currentSecId)
        scrollToId(currentSecId,"auto");
    },350);
    global.AstraStoryNewReader={state:function(){return readerState();},
      current:function(){return currentSecId;},
      syncNav:syncNav,goTo:goTo,addSection:addSection,
      syncGateProgress:syncGateProgress,
      ensureUnlockedPlaceholders:ensureUnlockedPlaceholders,
      refresh:function(){refreshLocks();refreshDoneBars();syncNav();},
      music:function(){return {on:musicOn,section:curSecId,song:curSongId,
        anchor:curAnchorIdx,
        paused:audio.paused,src:audio.currentSrc||audio.src||""};},
      setMusicPosition:function(secId,anchorIdx){
        playerMusic={sec:secId||"__list",
          anchor:(anchorIdx==null?-1:anchorIdx)};
        playPosition(playerMusic.sec,playerMusic.anchor,false);}};
    /* gate 模式：補寫本機已完成進度＋補抓已解鎖佔位章節 */
    syncGateProgress();ensureUnlockedPlaceholders();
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
    var oldFo=readJSON(ls,OLD_FO_KEY);
    var cur=playerKeyFor(savePlayerName(ls));
    var recorded=(isObj(oldFo)&&oldFo.owner)||null;
    if(!recorded){
      var uni=readJSON(ls,"astra-story-progress-v2");
      if(isObj(uni)&&isObj(uni.sourceOwners))recorded=uni.sourceOwners.old||null;
    }
    if(recorded&&recorded!==cur&&recorded!=="guest")return;
    var plan=archiveRewardPlan(oldFo);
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
    return "story-new.html?v=20261228ah"+(nx?"#"+nx:"");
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
      location.href="story-new.html?v=20261228ah#ch00";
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
        var doneCount=publishedRead(read).length;
        var sub=doneCount>=CHAPTERS.length
          ?"主線・全章讀完，可重看"
          :"主線・已讀 "+doneCount+"／"+CHAPTERS.length+" 章"+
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
        /* sub 小字與 aria 同一權威同步，不讓其他模組覆寫閃爍 */
        var subEl=btn.querySelector('[data-mh-sub="story"]');
        if(subEl&&subEl.textContent!==sub)subEl.textContent=sub;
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

    /* 舊版主線（封存）入口：收合在入口列下方，不與新主線並列
       成磚混淆新玩家；舊版不刪、展開後仍可重看。 */
    function addArchiveEntry(){
      document.querySelectorAll(".aef-bar").forEach(function(bar){
        if(bar.parentNode&&bar.parentNode.querySelector(
             ':scope > .aef-archive'))return;
        var old=bar.querySelector('[data-aef="archive"]');
        if(old)old.remove();
        var d=document.createElement("details");
        d.className="aef-archive";
        d.style.cssText="margin:.35rem 0 .55rem;color:#c9bfe8;"+
          "font-size:.82rem";
        var sum=document.createElement("summary");
        sum.textContent="先前的篇章（封存・可重看）";
        sum.style.cssText="cursor:pointer;padding:.45rem .2rem;"+
          "min-height:44px;box-sizing:border-box;display:flex;"+
          "align-items:center";
        var b=document.createElement("button");b.type="button";
        b.className="aef-btn";b.dataset.aef="archive";
        b.innerHTML="開啟先前的篇章<small>進度保留</small>";
        b.setAttribute("aria-label","開啟先前的篇章（可重看）");
        b.style.cssText="width:100%;margin-top:.35rem";
        d.appendChild(sum);d.appendChild(b);
        if(bar.nextSibling)bar.parentNode.insertBefore(d,bar.nextSibling);
        else bar.parentNode.appendChild(d);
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

  var readerInited=false;
  function boot(){
    if(document.getElementById("ch00")){
      if(!readerInited){readerInited=true;initReader();}
      return;
    }
    /* gate shell：初始無 section，等 renderer 建完 section 派發
       ready 才 initReader；誤走 initIndex 會把新玩家導向迴圈 */
    var gate=global.AstraStoryGate;
    if(gate&&gate.enabled===true&&
       document.getElementById("sn-gate-body")){
      var start=function(){
        if(readerInited)return;readerInited=true;initReader();};
      if(global.AstraStoryGateReady)start();
      else{
        window.addEventListener("astra-story-gate-ready",start,
          {once:true});
        setTimeout(function(){
          if(readerInited)return;
          if(document.getElementById("ch00"))start();
          else{
            var el=document.getElementById("sn-gate-body");
            if(el)el.textContent="故事載入還不穩定，重新整理後再試一次。";
          }
        },20000);
      }
      return;
    }
    initIndex();
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",boot);
  else boot();
})(typeof window!=="undefined"?window:globalThis);
