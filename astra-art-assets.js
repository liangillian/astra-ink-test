/* ASTRA:INK 新增美術素材接入（2026-12-21 蓮提供2圖，測試服本機）
   ART-20261221-01 四人日常遊戲室CG（16:9）
   兩圖不在原88項/115檔編號內，屬新增素材，不冒充88項完成；
   未發布素材不進公開包。
   顯示一律 object-fit:contain 等比不拉伸，手機/平板/電腦共用。 */
(function (global) {
'use strict';
var ASSETS = [
  { id: 'ART-20261221-01', kind: 'cg', title: '四人日常遊戲室',
    src: 'assets/cg/art-20261221-01-group-daily-game-room.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated' },
  /* SCENE-003 酒吧一二樓・夜晚 蓮2026-12-26提供：前景深紫沙發低桌酒杯/
     左吧檯酒牆/二樓欄杆包廂與樓梯右/環形吊燈暖光，與清單Ch1承諾場景
     規格吻合（一二樓同框）；單張圖依蓮2026-12-26規則不分早上/晚上，
     只由劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-003', kind: 'scene', title: '酒吧一二樓・夜晚',
    src: 'assets/scene/scene-003-bar-two-floor.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-night-below-2560-spec' },
  { id: 'SCENE-004', kind: 'scene', title: '陸燼原樂團Livehouse',
    src: 'assets/scene/scene-004-livehouse.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* SCENE-004B/C 蓮2026-12-24提供兩張Livehouse：不取代既有Ch1主場景，
     B暖紅星幕作演出中、C冷紫鍵盤作開場前彩排；無明顯水印不裁切，
     1179x664低於2560規格不放大冒充。生成工具待確認。 */
  { id: 'SCENE-004B', kind: 'scene', title: '陸燼原樂團Livehouse・演出中',
    src: 'assets/scene/scene-004b-livehouse-show.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-show-variant-below-2560-spec' },
  { id: 'SCENE-004C', kind: 'scene', title: '陸燼原樂團Livehouse・開場前彩排',
    src: 'assets/scene/scene-004c-livehouse-rehearsal.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-rehearsal-variant-below-2560-spec' },
  /* SCENE-004D 蓮2026-12-25提供Livehouse：吧檯左/觀眾桌椅前景/紅光舞台右，
     與004主場景、004B演出中、004C彩排實看不同視角不同格局，distinct-angle
     只由劇情phase指定、不冒充時間版；無人物、右下放大未見水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-004D', kind: 'scene', title: '陸燼原樂團Livehouse・觀眾席吧檯側',
    src: 'assets/scene/scene-004d-livehouse-audience.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-audience-angle-below-2560-spec' },
  /* SCENE-005/006 蓮2026-12-21提供並批准裁底：原檔1179x664保留不動，
     遊戲版裁去底部10%水印區為1179x597，等比不拉伸（object-fit:contain）；
     仍低於2560x1440規格，不放大冒充。生成工具待蓮確認。 */
  { id: 'SCENE-005', kind: 'scene', title: '白予澈接待空間',
    src: 'assets/scene/scene-005-baiyuche-living.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  /* SCENE-005B 蓮2026-12-24提供鋼琴客廳：與SCENE-005規格吻合（平台鋼琴/
     沙發/書牆/落地窗/午後光），無床非DORM-017套房、無電視牆非DORM-003
     宿舍客廳；作白予澈接待空間午後變體，不取代既有Ch2主場景。
     無人物、無明顯水印不裁切，1179x664低於2560規格不放大。 */
  { id: 'SCENE-005B', kind: 'scene', title: '白予澈接待空間・午後鋼琴客廳',
    src: 'assets/scene/scene-005b-baiyuche-piano-living.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-afternoon-variant-below-2560-spec' },
  /* SCENE-005C 蓮2026-12-24提供夜晚鋼琴客廳：月相牆飾/編曲工作站/小提琴/
     棋盤/繡球花/落地窗滿月夜景，與005B午後版分工（白天拜訪/夜晚獨處編曲），
     不取代既有Ch2主場景。無人物、無明顯水印不裁切，1179x664不放大。 */
  { id: 'SCENE-005C', kind: 'scene', title: '白予澈接待空間・夜晚鋼琴客廳',
    src: 'assets/scene/scene-005c-baiyuche-piano-night.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-night-variant-below-2560-spec' },
  /* SCENE-005D 蓮2026-12-25提供白予澈客廳修正版，取代同日上一張
     （上一張原檔保留為superseded、不再接入）：落地窗庭院左/沙發前景/
     書牆與唱片機後/皮革扶手椅中/午後光，與005主場景、005B午後鋼琴、
     005C夜晚實看不同視角不同格局，distinct-angle只由劇情phase指定、
     不冒充時間版自動切換、不取代Ch2主場景。無人物、右下放大未見
     明顯水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-005D', kind: 'scene', title: '白予澈接待空間・午後書牆客廳',
    src: 'assets/scene/scene-005d-baiyuche-garden-living.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* SCENE-005E 白予澈古典黑膠唱片店・白天（儲備）蓮2026-12-26提供並標示白予澈場景：唱盤耳機百合花前景左/黑膠唱片櫃中/拱窗皮革扶手椅留聲機左後/唱片牆吊燈右。
     與SCENE-005系列同一白予澈生活圈不同區域、distinct-area分工，不取代
     Ch2主場景；單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-005E', kind: 'scene', title: '白予澈古典黑膠唱片店・白天',
    src: 'assets/scene/scene-005e-bai-vinyl-record-store.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-005F 白予澈室內樂演奏廳・白天（儲備）蓮2026-12-26提供並標示白予澈場景：觀眾席前景/平台鋼琴舞台中/譜架座椅大提琴右/拱窗畫作花藝左後/深木牆面暖光。
     與SCENE-005系列同一白予澈生活圈不同區域、distinct-area分工，不取代
     Ch2主場景；單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-005F', kind: 'scene', title: '白予澈室內樂演奏廳・白天',
    src: 'assets/scene/scene-005f-bai-chamber-music-hall.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-005G 白予澈藝術博物館・白天（儲備）蓮2026-12-26提供並標示白予澈場景：大理石花台長凳左前景/雕塑與畫作兩側/長廊展廳中/落地窗日光左/抽象畫右牆。
     與SCENE-005系列同一白予澈生活圈不同區域、distinct-area分工，不取代
     Ch2主場景；單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-005G', kind: 'scene', title: '白予澈藝術博物館・白天',
    src: 'assets/scene/scene-005g-bai-art-museum.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-005H 白予澈高級私人茶室・夜晚（儲備）蓮2026-12-26提供並標示白予澈場景：紙燈籠花藝左/低桌茶具座墊中/掛軸盆景左後/圓窗庭園石燈楓樹右後。
     與SCENE-005系列同一白予澈生活圈不同區域、distinct-area分工，不取代
     Ch2主場景；單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-005H', kind: 'scene', title: '白予澈高級私人茶室・夜晚',
    src: 'assets/scene/scene-005h-bai-private-tea-room.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-night-below-2560-spec' },
  { id: 'SCENE-006', kind: 'scene', title: '沈律衡辦公接待空間',
    src: 'assets/scene/scene-006-shenluheng-office.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  /* SCENE-006B 蓮2026-12-24提供辦公接待：深木書牆/獎盃/大理石茶几/黑皮沙發/
     落地窗黃昏城市，與SCENE-006規格吻合；作沈律衡辦公接待黃昏變體，
     不取代既有Ch3主場景。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。 */
  { id: 'SCENE-006B', kind: 'scene', title: '沈律衡辦公接待空間・黃昏',
    src: 'assets/scene/scene-006b-shenluheng-office.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-dusk-variant-below-2560-spec' },
  /* SCENE-006C 蓮2026-12-25提供沈律衡辦公黃昏會議區：深棕皮沙發左/
     書牆抽象畫後/大理石茶几中/辦公桌椅右後/落地窗粉紫落日城市，
     與006夜晚主場景、006B黃昏實看不同視角不同格局，distinct-angle
     只由劇情phase指定、不冒充時間版自動切換、不取代Ch3主場景。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。 */
  { id: 'SCENE-006C', kind: 'scene', title: '沈律衡辦公接待空間・黃昏會議區',
    src: 'assets/scene/scene-006c-shenluheng-office-sunset.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* SCENE-006D 蓮2026-12-25提供沈律衡辦公夜晚會議區：深棕皮沙發左/
     書牆抽象畫後/百合大理石茶几中/辦公桌椅右後/落地窗城市夜景/望遠鏡右，
     與006C黃昏會議區同房間語言但視角與家具擺位不同，distinct-angle
     只由劇情phase指定、不冒充時間版自動切換、不取代Ch3主場景。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。 */
  { id: 'SCENE-006D', kind: 'scene', title: '沈律衡辦公接待空間・夜晚會議區',
    src: 'assets/scene/scene-006d-shenluheng-office-night.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP 公司場景 蓮2026-12-21提供：原檔1179x664保留不動，
     遊戲版裁去底部10%水印區為1179x597，等比不拉伸（object-fit:contain）；
     仍低於2560x1440規格，不放大冒充。生成工具待蓮確認。 */
  { id: 'COMP-001', kind: 'scene', title: '公司大廳',
    src: 'assets/scene/comp-001-lobby.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  /* COMP-001B/C 蓮2026-12-24提供兩張公司大廳比較選主版：
     C第二張選作白天主版（星芒牆飾置中清楚/舞台螢幕與金唱片牆/電梯與
     接待沙發構圖完整/日光中性），B第一張紫調獎盃櫃版作活動接待變體。
     兩張無人物、未見明顯水印不裁切，1179x664低於2560規格不放大。 */
  { id: 'COMP-001B', kind: 'scene', title: '公司大廳・紫調獎盃櫃',
    src: 'assets/scene/comp-001b-lobby-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-event-variant-below-2560-spec' },
  { id: 'COMP-001C', kind: 'scene', title: '公司大廳・白天主版',
    src: 'assets/scene/comp-001c-lobby-main.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-main-day-below-2560-spec' },
  { id: 'COMP-004', kind: 'scene', title: '董事長辦公室',
    src: 'assets/scene/comp-004-chair-office.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  /* COMP-004B 蓮2026-12-24提供董事長辦公室黃昏版：黑大理石辦公桌/書牆獎盃/
     百合茶几/落地窗黃昏城市，作COMP-004黃昏變體，不取代既有裁底版。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。 */
  { id: 'COMP-004B', kind: 'scene', title: '董事長辦公室・黃昏',
    src: 'assets/scene/comp-004b-chair-office-dusk.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-dusk-variant-below-2560-spec' },
  /* COMP-004C 蓮2026-12-24提供董事長辦公室白天版：深木書牆/獎盃金唱片/
     紫灰大理石畫/紫繡球茶几/落地窗白天城市，與004B黃昏版分工
     （白天正式會面/黃昏重要決策），不取代既有裁底版。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。 */
  { id: 'COMP-004C', kind: 'scene', title: '董事長辦公室・白天',
    src: 'assets/scene/comp-004c-chair-office-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-day-variant-below-2560-spec' },
  { id: 'COMP-002', kind: 'scene', title: '藝人經紀部辦公區',
    src: 'assets/scene/comp-002-management-office.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  /* COMP-002B 蓮2026-12-24提供經紀部辦公區白天版：開放辦公桌/舞台照片牆/
     玻璃會議室星芒螢幕/落地窗日光，作COMP-002白天變體，不取代既有裁底版。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。 */
  { id: 'COMP-002B', kind: 'scene', title: '藝人經紀部辦公區・白天',
    src: 'assets/scene/comp-002b-management-office-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-day-variant-below-2560-spec' },
  { id: 'COMP-009', kind: 'scene', title: '形象照攝影棚',
    src: 'assets/scene/comp-009-studio.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  /* COMP-009B 蓮2026-12-24提供攝影棚白天版：白色無縫背景/柔光箱/相機腳架/
     化妝鏡燈/服裝架/百合茶几，作COMP-009白天形象照變體，不取代既有裁底版。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。 */
  { id: 'COMP-009B', kind: 'scene', title: '形象照攝影棚・白天',
    src: 'assets/scene/comp-009b-studio-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-day-variant-below-2560-spec' },
  /* DORM-008/009 蓮2026-12-24提供並批准直接接入：008裁底部10%水印區1179x597，
     009無明顯水印原尺寸1179x664；等比不拉伸，低於2560規格不放大冒充。 */
  /* DORM-001 宿舍外觀・白天 蓮2026-12-26提供：四層獨棟暖灰石牆深木格柵/
     落地窗陽台/屋頂露台涼棚遮陽傘/庭院圍牆大門繡球花櫻花左，與清單
     四層獨棟母版吻合（停車區未入鏡不冒充）；單張圖不分早上/晚上，
     只由劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-001', kind: 'scene', title: '宿舍外觀・白天',
    src: 'assets/scene/dorm-001-exterior-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-day-below-2560-spec' },
  /* DORM-003 宿舍1F客廳・白天 蓮2026-12-26提供：L型米白沙發茶几地毯左/
     落地窗日光/玻璃展示櫃後/電視牆右/樓梯入口右後，與清單剛入住客廳
     吻合（非DORM-013影音遊戲室）；單張圖不分早上/晚上，只由劇情phase
     指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格
     不放大。生成工具待確認。 */
  { id: 'DORM-003', kind: 'scene', title: '宿舍1F客廳・白天',
    src: 'assets/scene/dorm-003-living-room.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-day-below-2560-spec' },
  /* DORM-004 宿舍1F開放廚房與餐廳・白天 蓮2026-12-26提供：五座餐桌
     前景/廚房中島深木櫥櫃後/玻璃酒櫃冰箱右/環形吊燈/落地窗庭院左，
     與清單五座規格吻合（白板未入鏡不冒充）；單張圖不分早上/晚上，
     只由劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-004', kind: 'scene', title: '宿舍1F開放廚房與餐廳・白天',
    src: 'assets/scene/dorm-004-kitchen-dining.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-day-below-2560-spec' },
  /* DORM-005 宿舍1F紀念展示櫃空櫃母版・白天 蓮2026-12-26提供：深木框
     玻璃展示櫃佔畫面中央/暖色內燈空層板無獎盃無專輯無物件/左落地窗
     盆栽/右樓梯入口，與清單空櫃母版吻合；單張圖不分早上/晚上，只由
     劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-005', kind: 'scene', title: '宿舍1F紀念展示櫃・白天',
    src: 'assets/scene/dorm-005-display-cabinet.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-day-below-2560-spec' },
  /* DORM-010 宿舍2F經紀人辦公室・白天 蓮2026-12-26標示提供：深木書牆
     獎盃檔案左/辦公桌筆電檯燈中/落地窗日光城市右/沙發茶几右前，與清單
     經紀人辦公室吻合（白板未入鏡不冒充）；單張圖不分早上/晚上，只由
     劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-010', kind: 'scene', title: '宿舍2F經紀人辦公室・白天',
    src: 'assets/scene/dorm-010-manager-office.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-day-below-2560-spec' },
  /* DORM-012 宿舍2F小型音樂創作室・夜晚 蓮2026-12-26標示提供：沙發茶几
     左前/DAW工作站雙螢幕監聽喇叭中/電容麥克風電吉他木吉他右/夜景窗左，
     與公司錄音室區分、與清單小型創作室吻合；單張圖不分早上/晚上，
     只由劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-012', kind: 'scene', title: '宿舍2F小型音樂創作室・夜晚',
    src: 'assets/scene/dorm-012-music-creation-room.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-night-below-2560-spec' },
  /* DORM-014 宿舍3F陸燼私人套房・夜晚 蓮2026-12-26標示提供：黑紅灰
     配色/落地窗夜景皮椅左/書桌衣帽間後/大床紅毯中右/電吉他右前，
     與清單陸燼套房吻合；單張圖不分早上/晚上，只由劇情phase指定。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'DORM-014', kind: 'scene', title: '宿舍3F陸燼私人套房・夜晚',
    src: 'assets/scene/dorm-014-lujin-suite.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-night-below-2560-spec' },
  /* DORM-015 宿舍3F夏曜安私人套房・白天 蓮2026-12-26標示提供：奶油暖黃
     淺木/床草莓抱枕照片牆左/書桌中/陽台落地窗中右/吉他電子琴右/
     草莓碗前景，與清單夏曜安套房吻合；單張圖不分早上/晚上，只由
     劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-015', kind: 'scene', title: '宿舍3F夏曜安私人套房・白天',
    src: 'assets/scene/dorm-015-xiayaoan-suite.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-day-below-2560-spec' },
  /* DORM-017 宿舍4F白予澈私人套房・黃昏 蓮2026-12-26提供：霧灰紫月相
     畫作繡球花床左/落地窗陽台黃昏城市中/書桌衣帽間右/茶几沙發前景，
     與清單白予澈套房吻合（電子琴未入鏡不冒充）；單張圖不分早上/晚上，
     只由劇情phase指定。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-017', kind: 'scene', title: '宿舍4F白予澈私人套房・黃昏',
    src: 'assets/scene/dorm-017-baiyuche-suite.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-dusk-below-2560-spec' },
  /* DORM-018 宿舍4F沈律衡私人套房・夜晚 蓮2026-12-26提供：深木炭灰
     大床山景畫左/書桌落地窗城市夜景中/書牆棋盤衣帽間右/茶几棋子前景，
     與清單沈律衡套房吻合；單張圖不分早上/晚上，只由劇情phase指定。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'DORM-018', kind: 'scene', title: '宿舍4F沈律衡私人套房・夜晚',
    src: 'assets/scene/dorm-018-shenluheng-suite.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-single-night-below-2560-spec' },
  /* DORM-020 宿舍4F公共露台・夜晚主視角 蓮2026-12-26提供：櫻花繡球花左/
     L型沙發茶几燭燈前景/遮陽傘餐桌中後/吧檯高腳椅右/城市夜景星空後，
     與清單DORM-020露台夜景吻合；與DORM-020B同一露台不同視角
     distinct-angle、兩圖皆夜景不硬分早上/晚上（日景為原定DORM-019、
     仍待CSS差分不冒充），只由劇情phase terrace指定。無人物、右下放大
     未見明顯水印不裁切、1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-020', kind: 'scene', title: '宿舍4F公共露台・夜晚',
    src: 'assets/scene/dorm-020-terrace-night.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-night-below-2560-spec' },
  /* DORM-020B 宿舍4F公共露台・夜晚望遠鏡視角 蓮2026-12-26提供：紫藤串燈左上/
     沙發茶几燭燈前景/遮陽傘餐桌中後/望遠鏡欄杆右/城市夜景星空後，與
     DORM-020同一露台不同視角distinct-angle、兩圖皆夜景不硬分早上/晚上，
     只由劇情phase terraceTelescope指定。無人物、右下放大未見明顯水印
     不裁切、1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-020B', kind: 'scene', title: '宿舍4F公共露台・夜晚望遠鏡視角',
    src: 'assets/scene/dorm-020b-terrace-telescope-night.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-night-below-2560-spec' },
  /* DORM-020C 宿舍4F公共露台・夢境 蓮2026-12-26提供：藤蔓串燈左上/
     沙發茶几燭燈前景/餐桌中後/望遠鏡欄杆右/城市夜景星空後/四周霧氣
     夢境氛圍，與DORM-020/020B同一露台夢境變體distinct-angle、只由
     劇情phase dreamTerrace指定、不自動時間切換、不冒充日景DORM-019。
     無人物、右下放大未見明顯水印不裁切、1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'DORM-020C', kind: 'scene', title: '宿舍4F公共露台・夢境',
    src: 'assets/scene/dorm-020c-terrace-dream.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-dream-below-2560-spec' },
  { id: 'DORM-008', kind: 'scene', title: '宿舍庭院與停車區',
    src: 'assets/scene/dorm-008-courtyard.jpg',
    width: 1179, height: 597, aspect: '1179:597', status: 'received-integrated-watermark-cropped-below-2560-spec' },
  { id: 'DORM-009', kind: 'scene', title: '宿舍樓梯與走廊',
    src: 'assets/scene/dorm-009-staircase-hallway.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* COMP-011 樂團排練室 蓮2026-12-24提供：新增編號（非COMP-005錄音室、
     非COMP-006舞蹈練習室）；無人物、無明顯水印不裁切，
     1179x664低於2560規格不放大冒充。生成工具待確認。 */
  { id: 'COMP-011', kind: 'scene', title: '樂團排練室',
    src: 'assets/scene/comp-011-band-rehearsal.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* COMP-005 音樂製作部／正式錄音室 蓮2026-12-24提供：混音台/雙螢幕波形/
     監聽喇叭/玻璃隔音錄音間/電容麥克風/吉他，紫色氛圍光與既有場景一致；
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-005', kind: 'scene', title: '音樂製作部・正式錄音室',
    src: 'assets/scene/comp-005-recording-studio.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* COMP-005B 音樂製作部／編曲工作室 蓮2026-12-25提供錄音室：與COMP-005
     實看不同視角不同格局（錄音間右/吉他鍵盤左/編曲桌中，COMP-005為
     錄音間左/大型混音台中/吉他右），屬distinct-angle分工（編曲製作/
     正式錄音），禁止冒充時間版自動切換，只由劇情phase指定。暖木深灰
     與既有場景一致；無人物、右下放大未見明顯水印不裁切，1179x665
     低於2560規格不放大。生成工具待確認。 */
  { id: 'COMP-005B', kind: 'scene', title: '音樂製作部・編曲工作室',
    src: 'assets/scene/comp-005b-composing-studio.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP-005C 音樂製作部／混音室 蓮2026-12-25提供混音室：大型混音台居中/
     雙椅/玻璃錄音間後中/吉他左/皮沙發右/暖金光，與COMP-005（紫光/錄音間左/
     吉他右）及005B（編曲桌/錄音間右）實看不同視角不同格局，屬distinct-angle
     分工（混音），禁止冒充時間版自動切換，只由劇情phase指定。無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-005C', kind: 'scene', title: '音樂製作部・混音室',
    src: 'assets/scene/comp-005c-mixing-studio.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP-006 舞蹈練習室 蓮2026-12-24提供：整面鏡牆/把杆/木地板/落地窗
     黃昏城市/音響/星芒牆飾，紫色氛圍光與既有場景一致；無人物、
     右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-006', kind: 'scene', title: '舞蹈練習室',
    src: 'assets/scene/comp-006-dance-practice.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* COMP-006B 舞蹈練習室・白天星芒牆 蓮2026-12-25提供舞蹈室：與COMP-006
     實看不同視角不同格局（落地窗左/星芒牆後/鏡牆把杆右，COMP-006為
     落地窗後/門左/鏡牆右黃昏紫光），屬distinct-angle分工（白天練習/
     黃昏主版），禁止冒充時間版自動切換，只由劇情phase指定。無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-006B', kind: 'scene', title: '舞蹈練習室・白天星芒牆',
    src: 'assets/scene/comp-006b-dance-practice-day.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP-006C 舞蹈練習室・黃昏鋼琴側 蓮2026-12-26提供：電子琴左/照片牆
     紫光線條左/落地窗黃昏城市後中/鏡牆把杆右，與COMP-006黃昏主版、
     COMP-006B白天星芒牆實看不同視角不同格局，屬distinct-angle分工，
     禁止冒充時間版自動切換，只由劇情phase duskPiano/pianoSide指定。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-006C', kind: 'scene', title: '舞蹈練習室・黃昏鋼琴側',
    src: 'assets/scene/comp-006c-dance-practice-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP-008 造型化妝間 蓮2026-12-24提供：化妝鏡燈排/造型椅/舞台服裝架/
     裝備箱/休息沙發/星芒牆飾，紫灰暖光與既有公司場景一致；無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-008', kind: 'scene', title: '造型化妝間',
    src: 'assets/scene/comp-008-makeup-room.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* COMP-008B 後台化妝休息室 蓮2026-12-26提供：化妝鏡燈排左/造型椅/
     紫光舞台門後中/服裝架裝備箱中右/皮沙發茶几右/照片牆，與COMP-008
     同語言但視角格局不同，屬distinct-angle分工（演出後台休息/公司造型
     化妝），禁止冒充時間版自動切換，只由劇情phase指定。無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-008B', kind: 'scene', title: '後台化妝休息室',
    src: 'assets/scene/comp-008b-backstage-makeup-lounge.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP-012 媒體訪談發布會 蓮2026-12-26提供：攝影機與媒體席前景/
     四張訪談椅與繡球花邊桌中/幾何背板與舞台燈後/右側接待區，
     新增編號（非COMP-009形象照攝影棚），只由劇情phase指定、
     不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'COMP-012', kind: 'scene', title: '媒體訪談發布會',
    src: 'assets/scene/comp-012-press-interview.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* COMP-012B 媒體訪談舞台 蓮2026-12-26提供：攝影機與媒體席前景/
     抬高舞台四張高腳椅與繡球花邊桌中/幾何背板與舞台燈後，與
     COMP-012同背板語言但座位舞台格局不同，屬distinct-angle分工
     （舞台訪談/平面發布會），只由劇情phase指定、不冒充時間版自動
     切換。無人物、右下放大未見明顯水印不裁切，1179x665低於2560
     規格不放大。生成工具待確認。 */
  { id: 'COMP-012B', kind: 'scene', title: '媒體訪談舞台',
    src: 'assets/scene/comp-012b-press-interview-stage.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* SCENE-014 戶外音樂節主舞台・白天 蓮2026-12-26提供：草地野餐墊與
     裝備箱前景/護欄/大型戶外舞台與星軌LED螢幕中/樂器與音響陣列/
     白帳篷與紫色旗幟左/樹蔭山景藍天後，新增編號（非SCENE-011大型
     演唱會觀眾席、非SCENE-012舞台後台），只由劇情phase指定、不冒充
     時間版自動切換。旗幟無可讀文字。無人物、右下放大未見明顯水印
     不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  /* COMP-013 電視訪談棚 蓮2026-12-26提供：攝影機與監看螢幕前景/
     圓形抬高舞台四張訪談椅與繡球花邊桌中/藍色星軌LED背板與弧形
     燈帶後/獎盃展示架兩側，與COMP-012發布會、COMP-012B訪談舞台
     不同格局，屬distinct-angle分工（電視錄影棚/平面發布會/舞台訪談），
     只由劇情phase指定、不冒充時間版自動切換。無人物、右下放大未見
     明顯水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'COMP-013', kind: 'scene', title: '電視訪談棚',
    src: 'assets/scene/comp-013-tv-interview-studio.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* COMP-013B 綜藝節目棚 蓮2026-12-26提供：攝影機與監看螢幕前景/
     沙發茶几與四張高腳椅中/藍色LED背板與星形燈飾後/轉盤與題板右，
     與COMP-013電視訪談棚同屬錄影棚但格局不同，屬distinct-angle分工
     （綜藝錄影/電視訪談），只由劇情phase指定、不冒充時間版自動切換。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'COMP-013B', kind: 'scene', title: '綜藝節目棚',
    src: 'assets/scene/comp-013b-variety-studio.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  { id: 'SCENE-014', kind: 'scene', title: '戶外音樂節主舞台・白天',
    src: 'assets/scene/scene-014-outdoor-festival-day.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* SCENE-014B 戶外音樂節後台帳篷・黃昏 蓮2026-12-26提供：帳篷內沙發與
     裝備箱茶几前景/化妝鏡與服裝架左/裝備箱中/帳篷外草地護欄與主舞台右後，
     與SCENE-014同一音樂節不同區域、distinct-angle分工（後台帳篷/主舞台），
     只由劇情phase指定、不冒充時間版自動切換。旗幟無可讀文字。無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-014B', kind: 'scene', title: '戶外音樂節後台帳篷・黃昏',
    src: 'assets/scene/scene-014b-outdoor-festival-backstage-tent.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* SCENE-015 夏家草莓果園・白天（儲備）蓮2026-12-26提供：草莓田壟與
     白花紅果左中/土路中/鄉間獨棟木屋與涼棚右/溫室中後/山林藍天後/
     木桌草莓籃草帽澆水壺木箱手套右前生活痕跡，依2026-12-25夏曜安
     家庭定案作專屬場景儲備接入；家鄉名稱/家庭成員/住宅格局仍PENDING
     不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖，只由劇情phase
     指定、不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015', kind: 'scene', title: '夏家草莓果園・白天',
    src: 'assets/scene/scene-015-xia-strawberry-farm.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-below-2560-spec' },
  /* SCENE-015B 夏家廚房餐廳・白天（儲備）蓮2026-12-26提供：鄉間廚房左/
     木餐桌草莓蛋糕與草莓碗前景/冰箱照片中/敞開木門外草莓田與溫室右後，
     與SCENE-015同一夏家不同區域、distinct-area分工（廚房餐廳/果園），
     依夏曜安家庭定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING
     不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖，只由劇情phase
     指定、不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015B', kind: 'scene', title: '夏家廚房餐廳・白天',
    src: 'assets/scene/scene-015b-xia-kitchen-dining.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-below-2560-spec' },
  /* SCENE-015C 夏家客廳・白天（儲備）蓮2026-12-26提供：格紋沙發與
     照片書櫃左/木茶几草莓與雛菊前景/電視與大窗田野山景右後/立扇右，
     與SCENE-015果園、015B廚房餐廳同一夏家不同區域、distinct-area分工，
     依夏曜安家庭定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING
     不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖，只由劇情phase
     指定、不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015C', kind: 'scene', title: '夏家客廳・白天',
    src: 'assets/scene/scene-015c-xia-living-room.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-below-2560-spec' },
  /* SCENE-015D 夏家客廳・露台側白天（儲備）蓮2026-12-26提供另一版：
     格紋沙發與書櫃照片牆左/木茶几繡球花前景/電視與大窗田野山景中後/
     敞開露台門與涼棚長椅右，與SCENE-015C同客廳語言但視角格局不同
     （無立扇草莓抱枕、多露台門繡球花掛鐘），distinct-angle分工，
     依夏曜安家庭定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING
     不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖，只由劇情phase
     指定、不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015D', kind: 'scene', title: '夏家客廳・露台側白天',
    src: 'assets/scene/scene-015d-xia-living-room-terrace.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-angle-below-2560-spec' },
  /* SCENE-015E 夏曜安老家房間・白天（儲備）蓮2026-12-26提供：格紋床與
     柴犬抱枕左/大窗田野溫室山景中後/書桌獎盃獎牌耳機右/吉他籃球足球
     啞鈴行李袋前景，生活痕跡完整，與SCENE-015果園、015B廚房餐廳、
     015C/D客廳同一夏家不同區域、distinct-area分工，依夏曜安家庭定案
     作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING不鎖死，
     《回到夏天的地方》DRAFT未施工、不提前解鎖，只由劇情phase指定、
     不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015E', kind: 'scene', title: '夏曜安老家房間・白天',
    src: 'assets/scene/scene-015e-xia-bedroom.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-below-2560-spec' },
  /* SCENE-015F 夏家院子烤肉・黃昏（儲備）蓮2026-12-26提供：烤肉爐與
     備料桌左/串燈樹蔭/木長桌長椅草莓與格紋桌布前景/鄉間木屋涼棚右/
     草莓田溫室山景黃昏後，生活痕跡完整，與SCENE-015果園、015B廚房餐廳、
     015C/D客廳、015E老家房間同一夏家不同區域、distinct-area分工，
     依夏曜安家庭定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING
     不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖（陸燼院子烤肉
     僅劇情儲備），只由劇情phase指定、不冒充時間版自動切換。無人物、
     右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015F', kind: 'scene', title: '夏家院子烤肉・黃昏',
    src: 'assets/scene/scene-015f-xia-yard-barbecue.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-below-2560-spec' },
  /* SCENE-015G 夏家田間自行車道・白天（儲備）蓮2026-12-26提供：鄉間小屋與
     繡球花石牆左/樹蔭自行車道中/木欄水圳與田野右/溫室與山林藍天後，
     生活痕跡完整，與SCENE-015果園、015B廚房餐廳、015C/D客廳、015E老家
     房間、015F院子同一夏家鄉間不同區域、distinct-area分工，依夏曜安家庭
     定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING不鎖死，
     《回到夏天的地方》DRAFT未施工、不提前解鎖，只由劇情phase指定、
     不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015G', kind: 'scene', title: '夏家田間自行車道・白天',
    src: 'assets/scene/scene-015g-xia-field-bike-path.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-below-2560-spec' },
  /* SCENE-015H 夏家鄉間小路・黃昏（儲備）蓮2026-12-26與白天版同批提供：
     鄉間小屋繡球花石牆長椅左/樹蔭小路中/木欄水圳田野右/溫室山林落日後，
     與SCENE-015G白天版同地點同格局同視角 matched-pair（白天版同批重傳、
     SHA與已接入015G相同不重複接入），依劇情時段/遊戲時間切換、劇情phase
     優先；無夜晚版不冒充，night落回白天預設。依夏曜安家庭定案作專屬場景
     儲備；家鄉名稱/家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》
     DRAFT未施工、不提前解鎖。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015H', kind: 'scene', title: '夏家鄉間小路・黃昏',
    src: 'assets/scene/scene-015h-xia-country-road-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-matched-pair-dusk-below-2560-spec' },
  /* SCENE-015I 夏家家鄉車站・黃昏（儲備）蓮2026-12-26提供：木造車站月台左/
     長椅格紋毯皮箱繡球花前景/鐵軌平交道警示燈右/田野溫室山林落日後/櫻花右上，
     與SCENE-015果園、015B廚房餐廳、015C/D客廳、015E老家房間、015F院子、
     015G/H鄉間小路同一夏家鄉間不同區域、distinct-area分工，依夏曜安家庭定案
     作專屬場景儲備（家鄉車站）；家鄉名稱/家庭成員/住宅格局仍PENDING不鎖死，
     《回到夏天的地方》DRAFT未施工、不提前解鎖。單張圖依蓮2026-12-26時段規則
     不分早上/晚上，只由劇情phase指定。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015I', kind: 'scene', title: '夏家家鄉車站・黃昏',
    src: 'assets/scene/scene-015i-xia-hometown-station-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-dusk-below-2560-spec' },
  /* SCENE-015J 夏家農產販售小店市集・白天（儲備）蓮2026-12-26提供：
     木造小店與繡球花左/草莓木箱果醬罐前景/石板市集街道中/蔬菜攤棚
     竹籃右/樹蔭山景藍天後，與SCENE-015果園、015B廚房餐廳、015C/D客廳、
     015E老家房間、015F院子、015G/H鄉間小路、015I家鄉車站同一夏家鄉間
     不同區域、distinct-area分工，依夏曜安家庭定案作專屬場景儲備
     （家族農產販售小店）；家鄉名稱/家庭成員/住宅格局仍PENDING不鎖死，
     《回到夏天的地方》DRAFT未施工、不提前解鎖。單張圖依蓮2026-12-26
     時段規則不分早上/晚上，只由劇情phase指定。招牌小字不可讀、不作
     店名定版。無人物、右下放大未見明顯水印不裁切，1179x665低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015J', kind: 'scene', title: '夏家農產販售小店市集・早上',
    src: 'assets/scene/scene-015j-xia-farm-market-shop.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015Q 夏家農產販售小店市集・晚上（儲備）蓮2026-12-26提供第二張市集圖：
     紅白條紋遮棚小店與草莓懸吊盆栽左/磅秤草莓木箱果醬罐前景/石板市集街道中/
     蔬果攤棚西瓜鳳梨竹籃右/樹蔭山景後。與SCENE-015J早上版同一夏家農產市集
     不同視角，依蓮2026-12-26兩圖規則分早上/晚上（中午落回早上圖）、
     劇情phase優先；兩圖實看皆明亮日光、第二圖光影較暖，依定案作晚上版
     不冒充夜景。家鄉名稱/家庭成員/住宅格局仍PENDING不鎖死，
     《回到夏天的地方》DRAFT未施工、不提前解鎖。無人物、右下放大未見明顯
     水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015Q', kind: 'scene', title: '夏家農產販售小店市集・晚上',
    src: 'assets/scene/scene-015q-xia-farm-market-evening.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-paired-evening-below-2560-spec' },
  /* SCENE-015K 夏家溪流橋・白天（儲備）蓮2026-12-26提供：樹蔭步道與
     木欄左/溪流岩石中右/石橋中後/田野溫室村落山林藍天後，與SCENE-015
     果園、015B廚房餐廳、015C/D客廳、015E老家房間、015F院子、015G/H
     鄉間小路、015I家鄉車站、015J農產市集同一夏家鄉間不同區域、
     distinct-area分工，依夏曜安家庭定案作專屬場景儲備；家鄉名稱/
     家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、
     不提前解鎖。與SCENE-015L黃昏版同地點同格局同視角matched-pair，
     依蓮2026-12-26時段規則兩圖分早上/晚上（中午落回早上圖）、劇情
     phase優先。無人物、右下放大未見明顯水印不裁切，1179x665低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015K', kind: 'scene', title: '夏家溪流橋・白天',
    src: 'assets/scene/scene-015k-xia-stream-bridge.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-matched-pair-day-below-2560-spec' },
  /* SCENE-015L 夏家溪流橋・黃昏（儲備）蓮2026-12-26提供：櫻花樹蔭步道與
     木欄左/溪流岩石中右/石橋中後/田野溫室村落山林落日後，與SCENE-015K
     白天版同地點同格局同視角matched-pair，依蓮2026-12-26時段規則兩圖
     分早上/晚上（早上/中午→015K、晚上→015L）、劇情phase優先
     （streamBridgeDusk等→015L）。依夏曜安家庭定案作專屬場景儲備；家鄉
     名稱/家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT
     未施工、不提前解鎖。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015L', kind: 'scene', title: '夏家溪流橋・黃昏',
    src: 'assets/scene/scene-015l-xia-stream-bridge-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-reserve-matched-pair-dusk-below-2560-spec' },
  /* SCENE-015M 夏家草莓包裝倉庫・白天（儲備）蓮2026-12-26提供：貨架
     包裝盒左/不鏽鋼包裝桌草莓盒秤前景/大窗溫室草莓田中後/冷藏櫃與
     紙箱推車右，生活痕跡完整，與SCENE-015果園、015B廚房餐廳、015C/D
     客廳、015E老家房間、015F院子、015G/H鄉間小路、015I家鄉車站、
     015J農產市集、015K/L溪流橋同一夏家鄉間不同區域、distinct-area
     分工，依夏曜安家庭定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局
     仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖。
     單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情phase指定。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'SCENE-015M', kind: 'scene', title: '夏家草莓包裝倉庫・白天',
    src: 'assets/scene/scene-015m-xia-strawberry-packing-warehouse.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015N 夏家住宅外觀・白天（儲備）蓮2026-12-26提供：草莓田與
     溫室左/石板路木門前景/鄉間獨棟住宅門廊繡球花右/山林藍天後，與
     SCENE-015果園、015B廚房餐廳、015C/D客廳、015E老家房間、015F院子、
     015G/H鄉間小路、015I家鄉車站、015J農產市集、015K/L溪流橋、015M
     包裝倉庫同一夏家鄉間不同區域、distinct-area分工，依夏曜安家庭定案
     作專屬場景儲備（住宅與庭院）；家鄉名稱/家庭成員/住宅格局仍PENDING
     不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖。單張圖依蓮
     2026-12-26時段規則不分早上/晚上，只由劇情phase指定。無人物、右下
     放大未見明顯水印不裁切，1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015N', kind: 'scene', title: '夏家住宅外觀・白天',
    src: 'assets/scene/scene-015n-xia-house-exterior.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015O 夏家農具倉庫・白天（儲備）蓮2026-12-26提供：工作桌草帽
     澆水壺草莓木箱左/敞開大門外田野溫室山景中後/貨架梯子中右/鏟耙
     水管獨輪車右，生活痕跡完整，與SCENE-015系列同一夏家鄉間不同區域、
     distinct-area分工，依夏曜安家庭定案作專屬場景儲備；家鄉名稱/家庭
     成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、不
     提前解鎖。單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015O', kind: 'scene', title: '夏家農具倉庫・白天',
    src: 'assets/scene/scene-015o-xia-tool-barn.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015P 夏家草莓種植溫室・白天（儲備）蓮2026-12-26提供並標示草莓種植溫室內部：高架草莓
     栽培槽紅果白花兩側/玻璃溫室走道中/秤剪刀草莓籃前景/山景藍天後，
     與SCENE-015系列同一夏家鄉間不同區域、distinct-area分工，依夏曜安
     家庭定案作專屬場景儲備；家鄉名稱/家庭成員/住宅格局仍PENDING不
     鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖。單張圖依蓮
     2026-12-26時段規則不分早上/晚上，只由劇情phase指定。無人物、右下
     放大未見明顯水印不裁切，1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015P', kind: 'scene', title: '夏家草莓種植溫室・白天',
    src: 'assets/scene/scene-015p-xia-strawberry-greenhouse.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015R 夏家觀光採草莓溫室・白天（儲備）蓮2026-12-26提供並標示
     「這邊是給觀光客採草莓的」：拱形玻璃溫室/高架草莓栽培槽紅果白花
     兩側/寬走道中/採果籃手套剪刀澆水壺格紋桌布前景/吊燈風扇/田野山景後。
     與SCENE-015P草莓種植溫室分工（015P種植栽培、015R觀光採果），同屬
     夏家鄉間不同區域、distinct-area；家鄉名稱/家庭成員/住宅格局仍
     PENDING不鎖死，《回到夏天的地方》DRAFT未施工、不提前解鎖。單張圖
     依蓮2026-12-26時段規則不分早上/晚上，只由劇情phase指定。無人物、
     右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'SCENE-015R', kind: 'scene', title: '夏家觀光採草莓溫室・白天',
    src: 'assets/scene/scene-015r-xia-tourist-strawberry-picking-greenhouse.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015S 夏家鄉間學校操場・白天（儲備）蓮2026-12-26提供：樹蔭長椅左/紅色跑道與草地操場中/鄉間校舍與籃球架足球門後/洗手台右前景/山林藍天後。
     與SCENE-015系列同一夏家鄉間不同區域、distinct-area分工；家鄉名稱/
     家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、
     不提前解鎖。單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015S', kind: 'scene', title: '夏家鄉間學校操場・白天',
    src: 'assets/scene/scene-015s-xia-country-school-playground.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015T 夏家鄉間雜貨店・白天（儲備）蓮2026-12-26提供：木造貨架糖果餅乾玻璃罐與電扇左/櫃檯零食飲料冰櫃中/敞開木門外街道樹蔭右後。
     與SCENE-015系列同一夏家鄉間不同區域、distinct-area分工；家鄉名稱/
     家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、
     不提前解鎖。單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015T', kind: 'scene', title: '夏家鄉間雜貨店・白天',
    src: 'assets/scene/scene-015t-xia-country-grocery-store.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015U 夏家鄉間籃球場・白天（儲備）蓮2026-12-26提供：樹蔭長椅籃球與運動包左前景/斑駁戶外籃球場中/籃框右/鐵絲網田野村落山林藍天後。
     與SCENE-015系列同一夏家鄉間不同區域、distinct-area分工；家鄉名稱/
     家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、
     不提前解鎖。單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015U', kind: 'scene', title: '夏家鄉間籃球場・白天',
    src: 'assets/scene/scene-015u-xia-country-basketball-court.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-day-below-2560-spec' },
  /* SCENE-015V 夏家星空觀景台・夜晚（儲備）蓮2026-12-26提供：木涼亭長椅提燈左/觀景望遠鏡與欄杆中/山下小鎮燈火與銀河星空後。
     與SCENE-015系列同一夏家鄉間不同區域、distinct-area分工；家鄉名稱/
     家庭成員/住宅格局仍PENDING不鎖死，《回到夏天的地方》DRAFT未施工、
     不提前解鎖。單張圖依蓮2026-12-26時段規則不分早上/晚上，只由劇情
     phase指定。無人物、右下放大未見明顯水印不裁切，1179x664低於2560
     規格不放大。生成工具待確認。 */
  { id: 'SCENE-015V', kind: 'scene', title: '夏家星空觀景台・夜晚',
    src: 'assets/scene/scene-015v-xia-star-observatory-night.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-reserve-distinct-area-single-night-below-2560-spec' },
  /* DORM-011 經紀人休息套房・夜晚 蓮2026-12-24提供夜晚臥室：雙人床/紫灰毛毯/
     床頭照片牆/窗邊書桌筆電/單人沙發/落地窗城市夜景，判定玩家（經紀人）
     宿舍休息套房夜晚版；清晨版 DORM-011B 已於2026-12-25接入同格局切換；
     仍為雙人床與清單原規格單人床不同，不冒充規格全符。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-011', kind: 'scene', title: '經紀人休息套房・夜晚',
    src: 'assets/scene/dorm-011-manager-suite-night.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-night-variant-below-2560-spec' },
  /* DORM-011B 經紀人休息套房・清晨 蓮2026-12-25提供清晨臥室：與夜晚版
     同格局同視角（床左/照片牆/窗邊書桌中/落地窗與單人沙發右/紫灰毛毯），
     清晨日光入窗、窗外綠樹城市；作同一場景時間版，依劇情時段/遊戲時間
     與夜晚版切換。仍為雙人床，與清單原規格單人床不同，不冒充全符。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'DORM-011B', kind: 'scene', title: '經紀人休息套房・清晨',
    src: 'assets/scene/dorm-011b-manager-suite-morning.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-morning-variant-below-2560-spec' },
  /* DORM-013 宿舍影音遊戲室 蓮2026-12-25提供客廳遊戲室：L型沙發/茶几
     爆米花餅乾手把/大電視牆黃昏城市/主機手把/桌上足球/飛鏢/滑板/懶骨頭，
     判定2F影音遊戲室（非DORM-003剛入住客廳、非展示櫃）；螢幕非空白為
     黃昏城市畫面，不冒充規格blank screen。無人物、右下放大未見明顯水印
     不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'DORM-013', kind: 'scene', title: '宿舍影音遊戲室',
    src: 'assets/scene/dorm-013-media-game-room.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* CITY-002B 澄曜天際線・黃昏河畔 蓮2026-12-25提供黃昏河畔城市：
     陽台欄杆前景/河面橋樑/玻璃高樓群/落日山影，判定CITY-002澄曜
     天際線黃昏變體；原規格為白天版，白天版仍待生成不冒充全符，
     本圖只作黃昏/探索轉場場景。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'CITY-002B', kind: 'scene', title: '澄曜天際線・黃昏河畔',
    src: 'assets/scene/city-002b-celoria-skyline-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-dusk-variant-below-2560-spec' },
  /* CITY-002C 澄曜天際線・夜晚河畔 蓮2026-12-25提供夜晚河畔：
     與黃昏版同格局同視角（陽台欄杆前景左/河面橋樑中/玻璃高樓群右/
     山影後），滿月星空、城市燈火與河面倒影；作同一場景時間版，
     依劇情時段/遊戲時間與黃昏版切換。白天版仍待生成不冒充全符。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'CITY-002C', kind: 'scene', title: '澄曜天際線・夜晚河畔',
    src: 'assets/scene/city-002c-celoria-skyline-night.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-night-variant-below-2560-spec' },
  /* CITY-007 澄曜街景・白天（咖啡街）蓮2026-12-25提供：咖啡店露天座左/
     精品櫥窗/紫色星芒旗幟/林蔭寬人行道延伸至右，作澄曜城市探索白天場景；
     夜景CITY-008依清單由本母圖CSS調色，不另生成冒充。無人物、右下放大
     未見明顯水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'CITY-007', kind: 'scene', title: '澄曜街景・白天咖啡街',
    src: 'assets/scene/city-007-celoria-cafe-street-day.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-below-2560-spec' },
  /* HOTEL-001 澄曜璟庭酒店外觀・黃昏入口 蓮2026-12-25提供酒店門口：
     黑大理石雨棚/旋轉門/水晶吊燈大廳透光/行李車紫繡球/濕石板倒影/
     黑色轎車，判定清單HOTEL-001（dusk warm lights規格吻合）；招牌區
     無可讀文字、品牌標誌待HOTEL-BRAND定版後合成，不提前揭露家世。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-001', kind: 'scene', title: '澄曜璟庭酒店外觀・黃昏入口',
    src: 'assets/scene/hotel-001-jarden-exterior-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-dusk-exterior-below-2560-spec' },
  /* 蓮2026-12-25再傳4張酒店入口：建築/雨棚/視角互不相同，實看非同一
     入口時間版，禁止自動時間切換。古典拱形玻璃雨棚白石建築判定
     HOTEL-004 璟川璟庭御邸外觀（首都古典風、隨城市開放）；
     依蓮2026-12-25指示分配不同地點，不作同棟時間版：
     黃昏車道作HOTEL-009澄曜璟庭宴會車道入口、白天玻璃帷幕作
     HOTEL-010澄曜璟庭商務探索入口、夜晚弧形庭園作HOTEL-011
     澄曜璟庭庭園夜宴入口；各為獨立地點、只由劇情指定。招牌區皆無可讀文字、品牌待定版合成，
     不提前揭露家世。無人物、右下放大未見明顯水印不裁切，
     1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-004', kind: 'scene', title: '璟川璟庭御邸外觀・黃昏',
    src: 'assets/scene/hotel-004-jarden-yudi-exterior-dusk.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-dusk-exterior-below-2560-spec' },
  { id: 'HOTEL-009', kind: 'scene', title: '澄曜璟庭・宴會車道入口（黃昏）',
    src: 'assets/scene/hotel-001b-jarden-exterior-driveway-dusk.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-location-below-2560-spec' },
  { id: 'HOTEL-010', kind: 'scene', title: '澄曜璟庭・商務探索入口（白天）',
    src: 'assets/scene/hotel-001c-jarden-exterior-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-location-below-2560-spec' },
  { id: 'HOTEL-011', kind: 'scene', title: '澄曜璟庭・庭園夜宴入口（夜晚）',
    src: 'assets/scene/hotel-001d-jarden-exterior-night.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-location-below-2560-spec' },
  /* HOTEL-006 霽洲璟庭海境外觀・白天 蓮2026-12-25提供海濱酒店，
     指定霽洲地點、與其他城市酒店區分：木構大雨棚/石柱/棕櫚/瀑布水景/
     海岸藍天，判定清單HOTEL-006（隨霽洲開放）；招牌區無可讀文字、
     品牌標誌待HOTEL-BRAND定版後合成，不提前揭露家世。無人物、
     右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-006', kind: 'scene', title: '霽洲璟庭海境外觀・白天',
    src: 'assets/scene/hotel-006-jarden-haijing-avelora-exterior-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-day-exterior-below-2560-spec' },
  /* HOTEL-006B 霽洲璟庭海境戶外泳池區・白天 蓮2026-12-25提供，
     指定與前一張入口搭配：無邊際泳池/躺椅傘座/涼亭沙發/棕櫚粉花/
     海岸藍天，木構石材方燈與入口同一度假酒店語言。屬同一地點
     不同區域（入口/泳池），只由劇情 phase 指定，不冒充時間版切換。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格
     不放大。生成工具待確認。 */
  { id: 'HOTEL-006B', kind: 'scene', title: '霽洲璟庭海境戶外泳池區・白天',
    src: 'assets/scene/hotel-006b-jarden-haijing-avelora-pool-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-006C 霽洲璟庭海境大廳・白天 蓮2026-12-25提供海濱大廳，
     與入口006/泳池006B搭配：木構挑高屋頂/藤編吊燈/石柱/藤椅沙發/
     開放式海景露台/石材木紋櫃檯，同一度假酒店語言。屬同一地點
     不同區域（入口/泳池/大廳），只由劇情 phase 指定，不冒充時間版。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格
     不放大。生成工具待確認。 */
  { id: 'HOTEL-006C', kind: 'scene', title: '霽洲璟庭海境大廳・白天',
    src: 'assets/scene/hotel-006c-jarden-haijing-avelora-lobby-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-008 晞和璟庭藝居外觀・白天 蓮2026-12-25提供古典酒店，
     指定不同地點：白石古典建築/深綠遮棚/拱形入口/水晶吊燈透光/
     戶外茶座，判定清單HOTEL-008（晞和藝術音樂城、隨城市開放）；
     與澄曜現代酒店、璟川御邸、霽洲海境區分，不冒充時間版。
     招牌區無可讀文字、品牌待定版合成，不提前揭露家世。無人物、
     右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-008', kind: 'scene', title: '晞和璟庭藝居外觀・白天',
    src: 'assets/scene/hotel-008-jarden-yiju-exterior-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-day-exterior-below-2560-spec' },
  /* HOTEL-008B 晞和璟庭藝居大廳・白天 蓮2026-12-25提供古典大廳，
     與HOTEL-008深綠遮棚古典外觀搭配：白石拱廊/深綠絲絨沙發窗簾/
     水晶吊燈/深木櫃檯/繡球花，同一地點不同區域（外觀/大廳），
     只由劇情phase entrance/lobby指定，不冒充時間版切換。無人物、
     右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-008B', kind: 'scene', title: '晞和璟庭藝居大廳・白天',
    src: 'assets/scene/hotel-008b-jarden-yiju-lobby-day.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-002 澄曜璟庭酒店大廳・挑高主大廳 蓮2026-12-25提供酒店大廳：
     挑高水晶吊燈/旋轉門左/黑大理石櫃檯右星芒牆/電梯廳後/休息區左，
     判定清單HOTEL-002主大廳，與002B/C/D不同視角distinct-angle，
     只由劇情phase指定，不冒充時間版。無人物、右下放大未見明顯
     水印不裁切，1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-002', kind: 'scene', title: '澄曜璟庭酒店大廳・挑高主大廳',
    src: 'assets/scene/hotel-002-jarden-lobby-main.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* HOTEL-002B/C/D 澄曜璟庭酒店大廳不同視角 蓮2026-12-25傳3張：
     B櫃檯星芒牆左/水晶吊燈/休息區右，C櫃檯左/電梯廳正面中/休息區右，
     D休息區左/電梯廳中/櫃檯右。視角區域不同，distinct-angle只由劇情
     phase指定（reception/elevator/lounge），不冒充時間版自動切換。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-002B', kind: 'scene', title: '澄曜璟庭酒店大廳・櫃檯星芒牆',
    src: 'assets/scene/hotel-002b-jarden-lobby-reception.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  { id: 'HOTEL-002C', kind: 'scene', title: '澄曜璟庭酒店大廳・電梯廳正面',
    src: 'assets/scene/hotel-002c-jarden-lobby-elevator.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  { id: 'HOTEL-002D', kind: 'scene', title: '澄曜璟庭酒店大廳・休息區側面',
    src: 'assets/scene/hotel-002d-jarden-lobby-lounge.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-angle-below-2560-spec' },
  /* HOTEL-014 現代商務飯店｜室內大廳 蓮2026-12-25傳入現代大廳並
     明確標示「現代商務飯店｜室內大廳」，依此命名分配：環形吊燈/
     旋轉門左/電梯廳後/淺灰大理石櫃檯右/休息區左前。與HOTEL-010
     商務探索入口配成同一現代商務飯店不同區域，不再作HOTEL-002
     旗艦大廳視角；只由劇情phase lobby/businessLobby指定，不依遊戲
     時間自動切換。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-014', kind: 'scene', title: '現代商務飯店｜室內大廳',
    src: 'assets/scene/hotel-014-modern-business-hotel-lobby.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-007 霧嶺璟庭雲泉大廳・木質 蓮2026-12-25提供木質大廳：
     木格柵櫃檯右/休息區沙發左/書牆閱覽區後/落地窗綠意，暖木石材
     與霧嶺山林溫泉酒店語言吻合，依蓮不同地點不同圖判定HOTEL-007
     大廳（外觀/溫泉區仍待圖，不冒充）；與澄曜大理石大廳、晞和
     古典大廳、霽洲海濱大廳區分。無人物、右下放大未見明顯水印
     不裁切，1179x664低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-007', kind: 'scene', title: '霧嶺璟庭雲泉大廳・木質',
    src: 'assets/scene/hotel-007-jarden-yunquan-mistvale-lobby-wood.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-distinct-location-below-2560-spec' },
  /* HOTEL-012 澄曜璟庭雙床客房・黃昏 蓮2026-12-25提供雙床客房：
     雙床右/書桌電視左/落地窗城市黃昏中/木紋牆板暖光，與澄曜現代
     商務酒店語言一致；作旗艦酒店客房區域，只由劇情phase twinRoom
     指定，不冒充時間版自動切換。無人物、右下放大未見明顯水印不裁切，
     1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-012', kind: 'scene', title: '澄曜璟庭雙床客房・黃昏',
    src: 'assets/scene/hotel-012-jarden-twin-room-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-013 澄曜璟庭大床客房・黃昏 蓮2026-12-25提供大床客房：
     大床左/床尾凳/落地窗城市黃昏中/書桌電視右/木紋牆板暖光，
     與HOTEL-012雙床客房同屬旗艦酒店客房區域、房型不同，只由劇情
     phase kingRoom指定，不冒充時間版自動切換。無人物、右下放大
     未見明顯水印不裁切，1179x664低於2560規格不放大。工具待確認。 */
  { id: 'HOTEL-013', kind: 'scene', title: '澄曜璟庭大床客房・黃昏',
    src: 'assets/scene/hotel-013-jarden-king-room-dusk.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-015 澄曜璟庭套房客廳・黃昏 蓮2026-12-25提供套房客廳：
     客廳沙發茶几左/落地窗城市黃昏/電視牆中/臥室大床右，木紋
     牆板灰毯繡球花與HOTEL-012/013客房同系列；作旗艦酒店套房
     區域，只由劇情phase suiteLiving指定，不冒充時間版自動切換。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格
     不放大。生成工具待確認。 */
  { id: 'HOTEL-015', kind: 'scene', title: '澄曜璟庭套房客廳・黃昏',
    src: 'assets/scene/hotel-015-jarden-suite-living-dusk.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-016 澄曜璟庭套房浴室・黃昏 蓮2026-12-25提供浴室：
     雙洗手台大理石檯左/玻璃淋浴間中/獨立浴缸落地窗城市黃昏右，
     灰大理石金邊繡球花與HOTEL-015套房客廳同系列；作旗艦酒店
     套房區域，只由劇情phase suiteBathroom指定，不冒充時間版
     自動切換。無人物、右下放大未見明顯水印不裁切，1179x664
     低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-016', kind: 'scene', title: '澄曜璟庭套房浴室・黃昏',
    src: 'assets/scene/hotel-016-jarden-suite-bathroom-dusk.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-017 澄曜璟庭客房走廊・夜晚 蓮2026-12-25提供走廊：
     電梯左/客房門右/星軌紋地毯中/盡頭城市夜景，木門灰大理石
     繡球花與HOTEL-012/013/015客房套房同系列；作旗艦酒店客房
     樓層區域，只由劇情phase corridor指定，不冒充時間版自動切換。
     無人物、右下放大未見明顯水印不裁切，1179x664低於2560規格
     不放大。生成工具待確認。 */
  { id: 'HOTEL-017', kind: 'scene', title: '澄曜璟庭客房走廊・夜晚',
    src: 'assets/scene/hotel-017-jarden-corridor-night.jpg',
    width: 1179, height: 664, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-017B 澄曜璟庭客房走廊・反向夜晚 蓮2026-12-25提供走廊反向：
     與HOTEL-017同一走廊反方向視角，客房門左右/星軌紋地毯中/
     盡頭電梯門，木門壁燈繡球花邊桌與前一張成對；只由劇情
     phase corridorReverse指定，不冒充時間版自動切換。無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-017B', kind: 'scene', title: '澄曜璟庭客房走廊・反向夜晚',
    src: 'assets/scene/hotel-017b-jarden-corridor-reverse-night.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-018 現代商務飯店｜自助餐廳・白天 蓮2026-12-25提供自助餐廳：
     環形吊燈與HOTEL-014現代商務大廳同系列，落地窗座位左/自助餐檯右/
     繡球花餐桌前景，與HOTEL-010入口、014大廳配成同一現代商務飯店
     不同區域，只由劇情phase buffet指定，不冒充時間版自動切換。
     無人物、右下放大未見明顯水印不裁切，1179x665低於2560規格
     不放大。生成工具待確認。 */
  { id: 'HOTEL-018', kind: 'scene', title: '現代商務飯店｜自助餐廳・白天',
    src: 'assets/scene/hotel-018-modern-business-buffet-day.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-020 現代商務飯店｜屋頂酒吧・夜晚 蓮2026-12-25提供屋頂酒吧：
     吧檯高腳椅左/藤編沙發座位右/遮陽傘/城市夜景天際線後，繡球花
     與方燈與HOTEL-014/018現代商務系列一致，與HOTEL-010入口、014大廳、
     018自助餐廳（019健身房並行）配成同一現代商務飯店不同區域，只由
     劇情phase rooftopBar指定，不冒充時間版自動切換。無人物、右下放大
     未見明顯水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-020', kind: 'scene', title: '現代商務飯店｜屋頂酒吧・夜晚',
    src: 'assets/scene/hotel-020-modern-business-rooftop-bar-night.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-019 現代商務飯店｜健身房・白天 蓮2026-12-25提供健身房：
     落地窗跑步機左/重訓區右/木紋牆板城市晨光，與HOTEL-010入口、
     014大廳、018自助餐廳、020屋頂酒吧配成同一現代商務飯店不同
     區域，只由劇情phase gym指定，不冒充時間版自動切換。無人物、
     右下放大未見明顯水印不裁切，1179x665低於2560規格不放大。
     生成工具待確認。 */
  { id: 'HOTEL-019', kind: 'scene', title: '現代商務飯店｜健身房・白天',
    src: 'assets/scene/hotel-019-modern-business-gym-day.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-021 現代商務飯店｜室內泳池・黃昏 蓮2026-12-25提供室內泳池：
     躺椅遮陽傘左/泳池中/落地窗城市黃昏右，黑大理石牆與方燈與
     HOTEL-014/018/019/020現代商務系列一致，同一地點不同區域，只由
     劇情phase indoorPool指定，不冒充時間版自動切換。無人物、右下放大
     未見明顯水印不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-021', kind: 'scene', title: '現代商務飯店｜室內泳池・黃昏',
    src: 'assets/scene/hotel-021-modern-business-indoor-pool-dusk.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* HOTEL-022 現代商務飯店｜包廂・夜晚 蓮2026-12-25提供包廂：
     圓桌百合繡球花藝居中/環形水晶吊燈/深木格柵牆/大理石紋畫/
     玻璃隔間外城市夜景，環形吊燈與HOTEL-014大廳、018自助餐廳
     同系列，同一現代商務飯店不同區域，只由劇情phase privateDining
     指定，不冒充時間版自動切換。無人物、右下放大未見明顯水印
     不裁切，1179x665低於2560規格不放大。生成工具待確認。 */
  { id: 'HOTEL-022', kind: 'scene', title: '現代商務飯店｜包廂・夜晚',
    src: 'assets/scene/hotel-022-modern-business-private-dining-night.jpg',
    width: 1179, height: 665, aspect: '16:9', status: 'received-integrated-paired-area-below-2560-spec' },
  /* DAILY 全幅日常圖（2026-12-28 backend-ad 接入）：既有正式服素材
     複製進 work/assets/daily/，JPG 無透明、場景已烘焙、半身構圖，
     只作全幅 CG/收藏/對景 cutin，**不是**日常服透明人物圖、不可疊
     場景冒充站位。沈律衡無日常服圖（缺口見 backend-ad REPORT）。 */
  { id: 'DAILY-LUJIN-SOFA-CAT', kind: 'daily', member: '陸燼', scene: 'dorm-living',
    title: '陸燼・沙發抱貓', src: 'assets/daily/lujin-daily-sofa-cat.jpg',
    width: 1086, height: 1448, aspect: '3:4', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-LUJIN-WINDOW-BOOK', kind: 'daily', member: '陸燼', scene: 'dorm-window',
    title: '陸燼・窗邊看書', src: 'assets/daily/lujin-daily-window-book.jpg',
    width: 1179, height: 1290, aspect: '1179:1290', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-LUJIN-STUDIO-SCORE', kind: 'daily', member: '陸燼', scene: 'recording-studio',
    title: '陸燼・錄音室寫譜', src: 'assets/daily/lujin-daily-studio-score.jpg',
    width: 1086, height: 1448, aspect: '3:4', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-BAIYUCHE-LIBRARY', kind: 'daily', member: '白予澈', scene: 'library',
    title: '白予澈・午後書房', src: 'assets/daily/baiyuche-daily-library.jpg',
    width: 1179, height: 1290, aspect: '1179:1290', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-BAIYUCHE-CHESS', kind: 'daily', member: '白予澈', scene: 'dorm-living',
    title: '白予澈・棕毛衣下棋', src: 'assets/daily/baiyuche-daily-chess.jpg',
    width: 1179, height: 884, aspect: '1179:884', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-BAIYUCHE-TEA', kind: 'daily', member: '白予澈', scene: 'window-tea',
    title: '白予澈・窗邊下午茶', src: 'assets/daily/baiyuche-daily-tea.jpg',
    width: 1086, height: 1448, aspect: '3:4', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-BAIYUCHE-STUDIO-DESK', kind: 'daily', member: '白予澈', scene: 'recording-studio',
    title: '白予澈・錄音室桌前', src: 'assets/daily/baiyuche-daily-studio-desk.jpg',
    width: 1179, height: 1290, aspect: '1179:1290', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-XIAYAOAN-PAJAMA-GAME', kind: 'daily', member: '夏曜安', scene: 'dorm-living',
    title: '夏曜安・睡衣打電動', src: 'assets/daily/xiayaoan-daily-pajama-game.jpg',
    width: 1179, height: 1290, aspect: '1179:1290', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-XIAYAOAN-CAFE', kind: 'daily', member: '夏曜安', scene: 'cafe',
    title: '夏曜安・咖啡廳下午茶', src: 'assets/daily/xiayaoan-daily-cafe.jpg',
    width: 1179, height: 1290, aspect: '1179:1290', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-XIAYAOAN-BOOKSTORE', kind: 'daily', member: '夏曜安', scene: 'bookstore',
    title: '夏曜安・書店看漫畫', src: 'assets/daily/xiayaoan-daily-bookstore.jpg',
    width: 1086, height: 1448, aspect: '3:4', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-GROUP-HOTPOT', kind: 'group-daily', member: 'group', scene: 'dorm-dining',
    title: '四人日常・火鍋', src: 'assets/daily/group-daily-hotpot.jpg',
    width: 1599, height: 898, aspect: '1599:898', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-GROUP-ROOFTOP', kind: 'group-daily', member: 'group', scene: 'rooftop-night',
    title: '四人日常・天台夜晚', src: 'assets/daily/group-daily-rooftop.jpg',
    width: 1599, height: 898, aspect: '1599:898', status: 'received-integrated-fullframe-not-standee' },
  { id: 'DAILY-GROUP-AMUSEMENT', kind: 'group-daily', member: 'group', scene: 'amusement-park',
    title: '四人日常・遊樂園', src: 'assets/daily/group-daily-amusement.jpg',
    width: 1599, height: 898, aspect: '1599:898', status: 'received-integrated-fullframe-not-standee' },
  /* PEGASUS-HEQINGLING-CLOSEUP 賀清聆特寫/CG：蓮2026-12-28提供並標示
     賀清聆（Pegasus）。1179x1179不透明、胸像特寫、鋼琴背景烘焙，
     只作頭像/特寫獨立鏡頭與Pegasus輕量日常收藏，不混多人半身構圖、
     不是透明人物圖。原檔保留於art-originals/group/，授權UNKNOWN待確認。 */
  { id: 'PEGASUS-HEQINGLING-CLOSEUP', kind: 'cg', member: '賀清聆', scene: 'piano-closeup',
    title: '賀清聆・鋼琴特寫', src: 'assets/cg/pegasus-heqingling-closeup.jpg',
    width: 1179, height: 1179, aspect: '1:1', status: 'received-integrated-closeup-not-standee-license-unknown' },
  /* 桐天朗（Pegasus）三圖：蓮2026-12-28提供標示。直式卡面1024x1536、
     橫式CG/宣傳1179x664x2，不透明背景烘焙，非透明人物圖，不混多人半身。
     原檔保留art-originals/group/，授權UNKNOWN待確認。 */
  { id: 'PEGASUS-TONGTIANLANG-CARD', kind: 'card', member: '桐天朗', scene: 'card-portrait',
    title: '桐天朗・直式卡面', src: 'assets/cards/pegasus-tongtianlang-card.jpg',
    width: 1024, height: 1536, aspect: '2:3', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'PEGASUS-TONGTIANLANG-CG-1', kind: 'cg', member: '桐天朗', scene: 'promo-wide',
    title: '桐天朗・橫式CG 1', src: 'assets/cg/pegasus-tongtianlang-cg-1.jpg',
    width: 1179, height: 664, aspect: '1179:664', status: 'received-integrated-cg-promo-not-standee-license-unknown' },
  { id: 'PEGASUS-TONGTIANLANG-CG-2', kind: 'cg', member: '桐天朗', scene: 'promo-wide',
    title: '桐天朗・橫式CG 2', src: 'assets/cg/pegasus-tongtianlang-cg-2.jpg',
    width: 1179, height: 664, aspect: '1179:664', status: 'received-integrated-cg-promo-not-standee-license-unknown' },
  /* 江澪（Delphinus）四圖：蓮2026-12-28提供標示。全身禮服941x1672、
     特寫1179x1179、日常咖啡940x1672、舞台941x1672，不透明背景烘焙，
     非透明人物圖，各依情境使用不混多人半身。原檔art-originals/group/，授權UNKNOWN。 */
  { id: 'DELPHINUS-JIANGLING-FULLDRESS', kind: 'card', member: '江澪', scene: 'fulldress',
    title: '江澪・全身禮服', src: 'assets/cards/delphinus-jiangling-fulldress.jpg',
    width: 941, height: 1672, aspect: '941:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-JIANGLING-CLOSEUP', kind: 'cg', member: '江澪', scene: 'closeup',
    title: '江澪・特寫', src: 'assets/cg/delphinus-jiangling-closeup.jpg',
    width: 1179, height: 1179, aspect: '1:1', status: 'received-integrated-closeup-not-standee-license-unknown' },
  { id: 'DELPHINUS-JIANGLING-CAFE', kind: 'daily', member: '江澪', scene: 'cafe',
    title: '江澪・日常咖啡', src: 'assets/daily/delphinus-jiangling-cafe.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-JIANGLING-STAGE', kind: 'card', member: '江澪', scene: 'stage',
    title: '江澪・舞台', src: 'assets/cards/delphinus-jiangling-stage.jpg',
    width: 941, height: 1672, aspect: '941:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  /* 江澪三圖2：蓮2026-12-28確認街頭日常/黑西裝/墨綠禮服，940-941x1672
     不透明，私人動態/卡面使用，非透明人物圖。原檔art-originals/group/，授權UNKNOWN。 */
  { id: 'DELPHINUS-JIANGLING-STREET', kind: 'daily', member: '江澪', scene: 'street',
    title: '江澪・街頭日常', src: 'assets/daily/delphinus-jiangling-street.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-JIANGLING-BLACKSUIT', kind: 'card', member: '江澪', scene: 'black-suit',
    title: '江澪・黑西裝', src: 'assets/cards/delphinus-jiangling-blacksuit.jpg',
    width: 941, height: 1672, aspect: '941:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-JIANGLING-GREENDRESS', kind: 'card', member: '江澪', scene: 'green-dress',
    title: '江澪・墨綠禮服', src: 'assets/cards/delphinus-jiangling-greendress.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  /* 林夏生八圖：蓮2026-12-28標示，舞台/海邊/街頭/白底人物圖池，不透明非透明人物圖，私人動態/卡面，授權UNKNOWN。 */
  { id: 'DELPHINUS-LINXIASHENG-1', kind: 'daily', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材1', src: 'assets/daily/delphinus-linxiasheng-1.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-2', kind: 'daily', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材2', src: 'assets/daily/delphinus-linxiasheng-2.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-3', kind: 'daily', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材3', src: 'assets/daily/delphinus-linxiasheng-3.jpg',
    width: 941, height: 1672, aspect: '941:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-4', kind: 'daily', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材4', src: 'assets/daily/delphinus-linxiasheng-4.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-5', kind: 'card', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材5', src: 'assets/cards/delphinus-linxiasheng-5.jpg',
    width: 1024, height: 1536, aspect: '1024:1536', status: 'received-integrated-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-6', kind: 'card', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材6', src: 'assets/cards/delphinus-linxiasheng-6.jpg',
    width: 1024, height: 1536, aspect: '1024:1536', status: 'received-integrated-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-7', kind: 'card', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材7', src: 'assets/cards/delphinus-linxiasheng-7.jpg',
    width: 1024, height: 1536, aspect: '1024:1536', status: 'received-integrated-not-standee-license-unknown' },
  { id: 'DELPHINUS-LINXIASHENG-8', kind: 'card', member: '林夏生', scene: 'stage-seaside-street-white',
    title: '林夏生・素材8', src: 'assets/cards/delphinus-linxiasheng-8.jpg',
    width: 1024, height: 1536, aspect: '1024:1536', status: 'received-integrated-not-standee-license-unknown' },
  /* 林夏生去背人物圖（2026-12-28 standee-ae lane）：白底5/7/8精細去背+
     alpha清理，統一768x1152畫布/底部錨點，接入劇情人物圖系統
     （storyboard在場/表情/服裝調度+story-player站位）；6白上衣為
     alt備選不自動切換（同段不換裝）。原圖1舞台/2-3海邊/4街頭為
     全幅日常/CG/卡面，不去背。授權沿原圖UNKNOWN，未升級。 */
  { id: 'DELPHINUS-LINXIASHENG-STANDEE-DEFAULT', kind: 'standee', member: '林夏生', scene: 'daily-casual-default',
    title: '林夏生・人物圖預設', src: 'assets/standee/linxiasheng-default.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-integrated-story-license-unknown', derivedFrom: 'DELPHINUS-LINXIASHENG-5' },
  { id: 'DELPHINUS-LINXIASHENG-STANDEE-HAPPY', kind: 'standee', member: '林夏生', scene: 'daily-casual-happy',
    title: '林夏生・人物圖開心', src: 'assets/standee/linxiasheng-happy.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-integrated-story-license-unknown', derivedFrom: 'DELPHINUS-LINXIASHENG-8' },
  { id: 'DELPHINUS-LINXIASHENG-STANDEE-SERIOUS', kind: 'standee', member: '林夏生', scene: 'daily-casual-serious',
    title: '林夏生・人物圖認真', src: 'assets/standee/linxiasheng-serious.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-integrated-story-license-unknown', derivedFrom: 'DELPHINUS-LINXIASHENG-7' },
  { id: 'DELPHINUS-LINXIASHENG-STANDEE-ALT', kind: 'standee', member: '林夏生', scene: 'daily-casual-alt-white-top',
    title: '林夏生・人物圖備選白上衣', src: 'assets/standee/linxiasheng-v2.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-reserve-not-auto-switch-license-unknown', derivedFrom: 'DELPHINUS-LINXIASHENG-6' },
  /* 白小栞七圖（2026-12-28 實看分類）：1-4藍色泡泡舞台服全幅、5白底
     粉外套比YA半身、6花店綠毛衣抱花全幅、7白底粉外套全身。舞台/花店
     不去背（私人動態/卡面）；白底5/7去背見下。授權UNKNOWN未升級。 */
  { id: 'DELPHINUS-BAIXIAOSHAN-1', kind: 'daily', member: '白小栞', scene: 'stage',
    title: '白小栞・舞台1', src: 'assets/daily/delphinus-baixiaoshan-1.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-BAIXIAOSHAN-2', kind: 'daily', member: '白小栞', scene: 'stage',
    title: '白小栞・舞台2', src: 'assets/daily/delphinus-baixiaoshan-2.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-BAIXIAOSHAN-3', kind: 'daily', member: '白小栞', scene: 'stage',
    title: '白小栞・舞台3', src: 'assets/daily/delphinus-baixiaoshan-3.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-BAIXIAOSHAN-4', kind: 'daily', member: '白小栞', scene: 'stage',
    title: '白小栞・舞台4', src: 'assets/daily/delphinus-baixiaoshan-4.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-fullframe-not-standee-license-unknown' },
  { id: 'DELPHINUS-BAIXIAOSHAN-5', kind: 'card', member: '白小栞', scene: 'whitebg-casual-happy',
    title: '白小栞・白底日常比YA', src: 'assets/cards/delphinus-baixiaoshan-5.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-standee-source-license-unknown' },
  { id: 'DELPHINUS-BAIXIAOSHAN-6', kind: 'card', member: '白小栞', scene: 'florist',
    title: '白小栞・花店抱花', src: 'assets/cards/delphinus-baixiaoshan-6.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-BAIXIAOSHAN-7', kind: 'card', member: '白小栞', scene: 'whitebg-casual-fullbody',
    title: '白小栞・白底日常全身', src: 'assets/cards/delphinus-baixiaoshan-7.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-standee-source-license-unknown' },
  /* 白小栞去背人物圖（2026-12-28 standee lane，同林夏生 standee-ae 方法）：
     白底7/5精細去背+alpha清理，統一768x1152畫布、眼線/臉中心/底部
     錨點對齊（7全身裁至大腿半身與5同規格），接入劇情人物圖系統
     （storyboard在場/表情/日常服調度+story-player站位/非發言降亮）。
     缺serious/shy/angry/tired專屬臉暫映射default。授權沿原圖UNKNOWN。 */
  { id: 'DELPHINUS-BAIXIAOSHAN-STANDEE-DEFAULT', kind: 'standee', member: '白小栞', scene: 'daily-casual-default',
    title: '白小栞・人物圖預設', src: 'assets/standee/baixiaoshan-default.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-integrated-story-license-unknown', derivedFrom: 'DELPHINUS-BAIXIAOSHAN-7' },
  { id: 'DELPHINUS-BAIXIAOSHAN-STANDEE-HAPPY', kind: 'standee', member: '白小栞', scene: 'daily-casual-happy',
    title: '白小栞・人物圖開心', src: 'assets/standee/baixiaoshan-happy.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-integrated-story-license-unknown', derivedFrom: 'DELPHINUS-BAIXIAOSHAN-5' },
  /* 沈蘭六圖ASTRA-0192：蓮2026-12-28，舞台西裝，授權UNKNOWN。 */
  { id: 'DELPHINUS-SHENLAN-1', kind: 'card', member: '沈蘭', scene: 'stage-suit',
    title: '沈蘭・舞台西裝1', src: 'assets/cards/delphinus-shenlan-1.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-2', kind: 'card', member: '沈蘭', scene: 'stage-suit',
    title: '沈蘭・舞台西裝2', src: 'assets/cards/delphinus-shenlan-2.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-3', kind: 'card', member: '沈蘭', scene: 'stage-suit',
    title: '沈蘭・舞台西裝3', src: 'assets/cards/delphinus-shenlan-3.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-4', kind: 'card', member: '沈蘭', scene: 'stage-suit',
    title: '沈蘭・舞台西裝4', src: 'assets/cards/delphinus-shenlan-4.jpg',
    width: 941, height: 1672, aspect: '941:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-5', kind: 'card', member: '沈蘭', scene: 'stage-suit',
    title: '沈蘭・舞台西裝5', src: 'assets/cards/delphinus-shenlan-5.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-6', kind: 'card', member: '沈蘭', scene: 'stage-suit',
    title: '沈蘭・舞台西裝6', src: 'assets/cards/delphinus-shenlan-6.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' }
,
  { id: 'DELPHINUS-SHENLAN-LIBRARY', kind: 'daily', member: '沈蘭', scene: 'library',
    title: '沈蘭・日常圖書館', src: 'assets/daily/delphinus-shenlan-library.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-daily-moments-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-PRACTICE', kind: 'daily', member: '沈蘭', scene: 'practice',
    title: '沈蘭・練習室日常', src: 'assets/daily/delphinus-shenlan-practice.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-daily-moments-license-unknown' },
  /* 沈蘭白底人物圖源圖ASTRA-0726：蓮2026-12-28，深藍襯衫正式/日常對話服，
     授權UNKNOWN原檔保留。精細去背768x1152底部錨點接入劇情人物圖；
     舞台西裝1-6不混用。 */
  { id: 'DELPHINUS-SHENLAN-STANDEE-SRC', kind: 'card', member: '沈蘭', scene: 'whitebg-formal-standee-source',
    title: '沈蘭・白底正式日常人物圖源圖', src: 'assets/cards/delphinus-shenlan-standee-src.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-standee-source-license-unknown' },
  { id: 'DELPHINUS-SHENLAN-STANDEE-DEFAULT', kind: 'standee', member: '沈蘭', scene: 'formal-daily-default',
    title: '沈蘭・人物圖預設', src: 'assets/standee/shenlan-default.webp',
    width: 768, height: 1152, aspect: '2:3', status: 'derived-standee-integrated-story-license-unknown', derivedFrom: 'DELPHINUS-SHENLAN-STANDEE-SRC' },
  /* 蘇美琴二圖 ASTRA-0727~0728：蓮2026-12-28提供，授權UNKNOWN原檔保留 */
  { id: 'DELPHINUS-SUMEIQIN-1', kind: 'card', member: '蘇美琴', scene: 'stage',
    title: '蘇美琴・舞台1', src: 'assets/cards/delphinus-sumeiqin-1.jpg',
    width: 940, height: 1672, aspect: '940:1672', status: 'received-integrated-card-not-standee-license-unknown' },
  { id: 'DELPHINUS-SUMEIQIN-2', kind: 'card', member: '蘇美琴', scene: 'closeup',
    title: '蘇美琴・特寫2', src: 'assets/cards/delphinus-sumeiqin-2.jpg',
    width: 1179, height: 1179, aspect: '1:1', status: 'received-integrated-card-not-standee-license-unknown' },
  /* 紅彼岸花抽象圖 ASTRA-0729~0730：main/alt同SHA同一張，alt備選不重複打包。
     用途Velvet Eclipse/ECLIPSE封面底圖與章節轉場/卡面邊框背景，不作一般場景。授權UNKNOWN。 */
  { id: 'BG-HIGANBANA-MAIN', kind: 'bg', member: 'ASTRA:INK', scene: 'velvet-eclipse-cover-transition',
    title: '紅彼岸花・Velvet Eclipse封面底圖', src: 'assets/bg/higanbana-main.jpg',
    width: 1179, height: 1290, aspect: '1179:1290', status: 'received-integrated-cover-transition-not-scene-license-unknown' }
];
/* ASTRA-0173 小莓莓頭像候選 A/B（24頭像之一）：蓮2026-12-21提供，
   棕色長髮、粉紫瞳、1:1不透明。已選定 B 眨眼耳機版定版（小尺寸臉部辨識與亮度較佳），
   正式檔名 assets/group/avatar-orbitBerry.jpg 已寫入並接入 index orbitBerry；
   A 保留候選備選不刪。生成工具待蓮確認。 */
var CANDIDATES = []; /* 候選素材不進公開包，獨立保存於製作人私人目錄 */

/* ---- 場景時間版一致性（2026-12-24 蓮確認後審查） ----
   只有格局/家具/門窗/視角實看一致的配對才允許同一連續場景自動切換；
   不同視角或活動變體只能在場景邊界由劇情明確指定，不得冒充時間切換。
   優先序：劇情明確 phase/time > 劇情時段 > 遊戲時間（台北小時）> 預設。
   主線固定場景（SCENE-004/005/006 Ch1-Ch3）不因玩家現實時間被換掉。 */
var SCENE_VARIANTS = {
  /* SCENE-003 酒吧一二樓單張夜晚，依蓮2026-12-26規則一圖不分時段，
     只由劇情phase指定、不自動時間切換。 */
  'SCENE-003': { layoutGroup:'bar-two-floor', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'SCENE-003', bar:'SCENE-003', twoFloorBar:'SCENE-003', promiseBar:'SCENE-003', lounge:'SCENE-003' }, defaultId:'SCENE-003',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'sofa-low-table-foreground-bar-left-balcony-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* DORM-001/003/004 宿舍核心單張白天，一圖不分時段，只由劇情phase
     指定；三者與DORM-008庭院/009樓梯/011套房/013遊戲室同宿舍不同區域
     distinct-area分工，phase互通。 */
  'DORM-001': { layoutGroup:'dorm-exterior', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-001', exterior:'DORM-001', dormExterior:'DORM-001', houseFront:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-001',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'gate-center-four-storey-house-back-rooftop-terrace-top', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-003': { layoutGroup:'dorm-living-room', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-003', livingRoom:'DORM-003', living:'DORM-003', exterior:'DORM-001', dormExterior:'DORM-001', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-003',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-left-coffee-table-center-tv-wall-right', objectPosition:'48% 50%', portraitFit:'cover-anchor' } },
  'DORM-004': { layoutGroup:'dorm-kitchen-dining', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-004', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-004',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'five-seat-table-foreground-kitchen-island-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-005': { layoutGroup:'dorm-display-cabinet', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-005', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-005',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'empty-display-cabinet-center-plant-left-staircase-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* DORM-010/012/014/015 宿舍2F辦公室/創作室與3F陸燼/夏曜安套房，
     單張圖一圖不分時段，只由劇情phase指定；與宿舍核心區域phase互通。 */
  'DORM-010': { layoutGroup:'dorm-manager-office', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-010', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-010',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'desk-center-bookshelf-left-window-right-sofa-front', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-012': { layoutGroup:'dorm-music-creation-room', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-012', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', managerOffice:'DORM-010', office:'DORM-010', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-012',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-left-daw-desk-center-guitars-mic-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-014': { layoutGroup:'dorm-lujin-suite', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-014', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-014',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'leather-chair-left-bed-center-right-guitar-right', objectPosition:'52% 50%', portraitFit:'cover-anchor' } },
  'DORM-015': { layoutGroup:'dorm-xiayaoan-suite', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-015', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-015',
    composition:{ portraitAnchor:'center-right', dialogue:'bottom', focal:'bed-strawberry-pillow-left-balcony-center-guitar-piano-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* DORM-017/018 宿舍4F白予澈/沈律衡私人套房，單張圖一圖不分時段，
     只由劇情phase指定；與宿舍核心區域phase互通。 */
  'DORM-017': { layoutGroup:'dorm-baiyuche-suite', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-017', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-017',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'moon-art-bed-left-balcony-city-center-desk-wardrobe-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-018': { layoutGroup:'dorm-shenluheng-suite', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-018', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C' }, defaultId:'DORM-018',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'bed-left-desk-night-window-center-bookshelf-chess-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* DORM-020/020B 宿舍4F公共露台夜晚兩視角，同一露台distinct-angle，
     兩圖皆夜景不硬分早上/晚上（日景DORM-019仍待CSS差分），只由劇情
     phase指定；與宿舍核心區域phase互通。 */
  'DORM-020': { layoutGroup:'dorm-terrace-night', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'DORM-020', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018' }, defaultId:'DORM-020',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-coffee-table-foreground-umbrella-dining-center-bar-right-city-night-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-020B': { layoutGroup:'dorm-terrace-telescope-night', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'DORM-020B', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018' }, defaultId:'DORM-020B',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-coffee-table-foreground-umbrella-dining-center-telescope-right-city-night-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'DORM-020C': { layoutGroup:'dorm-terrace-dream', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'DORM-020C', dream:'DORM-020C', terraceTelescope:'DORM-020B', stargazingTerrace:'DORM-020B', terraceReverse:'DORM-020B', dreamTerrace:'DORM-020C', terraceDream:'DORM-020C', dreamRooftop:'DORM-020C', terrace:'DORM-020', rooftopTerrace:'DORM-020', dormTerrace:'DORM-020', terraceNight:'DORM-020', exterior:'DORM-001', dormExterior:'DORM-001', livingRoom:'DORM-003', living:'DORM-003', kitchen:'DORM-004', dining:'DORM-004', kitchenDining:'DORM-004', displayCabinet:'DORM-005', trophyCabinet:'DORM-005', memorialCabinet:'DORM-005', courtyard:'DORM-008', staircase:'DORM-009', hallway:'DORM-009', managerSuite:'DORM-011', mediaRoom:'DORM-013', gameRoom:'DORM-013', managerOffice:'DORM-010', office:'DORM-010', musicRoom:'DORM-012', creationRoom:'DORM-012', dormStudio:'DORM-012', lujinRoom:'DORM-014', luRoom:'DORM-014', virenRoom:'DORM-014', xiayaoanRoom:'DORM-015', xiaRoom:'DORM-015', novaRoom:'DORM-015', baiyucheRoom:'DORM-017', baiRoom:'DORM-017', silasRoom:'DORM-017', shenluhengRoom:'DORM-018', shenRoom:'DORM-018', noirRoom:'DORM-018' }, defaultId:'DORM-020C',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-coffee-table-foreground-dining-center-telescope-right-fog-frame', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-004': { layoutGroup:'livehouse-stage', consistency:'phase-props', autoTimeSwitch:false,
    phases:{ rehearsal:'SCENE-004C', show:'SCENE-004B', audience:'SCENE-004D', barSide:'SCENE-004D', main:'SCENE-004' }, defaultId:'SCENE-004',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'stage-center', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-004D': { layoutGroup:'livehouse-audience-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ audience:'SCENE-004D', barSide:'SCENE-004D', main:'SCENE-004', show:'SCENE-004B', rehearsal:'SCENE-004C' }, defaultId:'SCENE-004D',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'bar-left-stage-right', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'SCENE-005': { layoutGroup:'bai-piano-living', consistency:'matched-pair', autoTimeSwitch:true,
    times:{ day:'SCENE-005B', afternoon:'SCENE-005B', dusk:'SCENE-005C', night:'SCENE-005C' },
    phases:{ main:'SCENE-005', visit:'SCENE-005B', compose:'SCENE-005C', gardenLiving:'SCENE-005D', morningGarden:'SCENE-005D', vinylStore:'SCENE-005E', classicalVinyl:'SCENE-005E', baiVinyl:'SCENE-005E', recordStore:'SCENE-005E', chamberHall:'SCENE-005F', recitalHall:'SCENE-005F', baiChamberHall:'SCENE-005F', chamberMusic:'SCENE-005F', artMuseum:'SCENE-005G', baiMuseum:'SCENE-005G', museumGallery:'SCENE-005G', gallery:'SCENE-005G', teaRoom:'SCENE-005H', privateTeaRoom:'SCENE-005H', baiTeaRoom:'SCENE-005H', teaHouse:'SCENE-005H' }, defaultId:'SCENE-005',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'piano-right-sofa-left', objectPosition:'72% 50%', portraitFit:'cover-anchor' } },
  'SCENE-005D': { layoutGroup:'bai-garden-living-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'SCENE-005D', gardenLiving:'SCENE-005D', morningGarden:'SCENE-005D', visit:'SCENE-005B', compose:'SCENE-005C', vinylStore:'SCENE-005E', classicalVinyl:'SCENE-005E', baiVinyl:'SCENE-005E', recordStore:'SCENE-005E', chamberHall:'SCENE-005F', recitalHall:'SCENE-005F', baiChamberHall:'SCENE-005F', chamberMusic:'SCENE-005F', artMuseum:'SCENE-005G', baiMuseum:'SCENE-005G', museumGallery:'SCENE-005G', gallery:'SCENE-005G', teaRoom:'SCENE-005H', privateTeaRoom:'SCENE-005H', baiTeaRoom:'SCENE-005H', teaHouse:'SCENE-005H' }, defaultId:'SCENE-005D',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'garden-window-left-bookshelf-right', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'SCENE-005E': { layoutGroup:'bai-vinyl-store', consistency:'distinct-area', autoTimeSwitch:false,
    phases:{ main:'SCENE-005E', visit:'SCENE-005B', compose:'SCENE-005C', gardenLiving:'SCENE-005D', vinylStore:'SCENE-005E', classicalVinyl:'SCENE-005E', baiVinyl:'SCENE-005E', recordStore:'SCENE-005E', chamberHall:'SCENE-005F', recitalHall:'SCENE-005F', baiChamberHall:'SCENE-005F', chamberMusic:'SCENE-005F', artMuseum:'SCENE-005G', baiMuseum:'SCENE-005G', museumGallery:'SCENE-005G', gallery:'SCENE-005G', teaRoom:'SCENE-005H', privateTeaRoom:'SCENE-005H', baiTeaRoom:'SCENE-005H', teaHouse:'SCENE-005H' }, defaultId:'SCENE-005E',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'vinyl-cabinets-center-turntable-left', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'SCENE-005F': { layoutGroup:'bai-chamber-hall', consistency:'distinct-area', autoTimeSwitch:false,
    phases:{ main:'SCENE-005F', visit:'SCENE-005B', compose:'SCENE-005C', gardenLiving:'SCENE-005D', vinylStore:'SCENE-005E', classicalVinyl:'SCENE-005E', baiVinyl:'SCENE-005E', recordStore:'SCENE-005E', chamberHall:'SCENE-005F', recitalHall:'SCENE-005F', baiChamberHall:'SCENE-005F', chamberMusic:'SCENE-005F', artMuseum:'SCENE-005G', baiMuseum:'SCENE-005G', museumGallery:'SCENE-005G', gallery:'SCENE-005G', teaRoom:'SCENE-005H', privateTeaRoom:'SCENE-005H', baiTeaRoom:'SCENE-005H', teaHouse:'SCENE-005H' }, defaultId:'SCENE-005F',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'grand-piano-stage-center', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-005G': { layoutGroup:'bai-art-museum', consistency:'distinct-area', autoTimeSwitch:false,
    phases:{ main:'SCENE-005G', visit:'SCENE-005B', compose:'SCENE-005C', gardenLiving:'SCENE-005D', vinylStore:'SCENE-005E', classicalVinyl:'SCENE-005E', baiVinyl:'SCENE-005E', recordStore:'SCENE-005E', chamberHall:'SCENE-005F', recitalHall:'SCENE-005F', baiChamberHall:'SCENE-005F', chamberMusic:'SCENE-005F', artMuseum:'SCENE-005G', baiMuseum:'SCENE-005G', museumGallery:'SCENE-005G', gallery:'SCENE-005G', teaRoom:'SCENE-005H', privateTeaRoom:'SCENE-005H', baiTeaRoom:'SCENE-005H', teaHouse:'SCENE-005H' }, defaultId:'SCENE-005G',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'gallery-corridor-center', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-005H': { layoutGroup:'bai-tea-room', consistency:'distinct-area', autoTimeSwitch:false,
    phases:{ main:'SCENE-005H', visit:'SCENE-005B', compose:'SCENE-005C', gardenLiving:'SCENE-005D', vinylStore:'SCENE-005E', classicalVinyl:'SCENE-005E', baiVinyl:'SCENE-005E', recordStore:'SCENE-005E', chamberHall:'SCENE-005F', recitalHall:'SCENE-005F', baiChamberHall:'SCENE-005F', chamberMusic:'SCENE-005F', artMuseum:'SCENE-005G', baiMuseum:'SCENE-005G', museumGallery:'SCENE-005G', gallery:'SCENE-005G', teaRoom:'SCENE-005H', privateTeaRoom:'SCENE-005H', baiTeaRoom:'SCENE-005H', teaHouse:'SCENE-005H' }, defaultId:'SCENE-005H',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'tea-table-center-garden-window-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-006': { layoutGroup:'shen-office-angles', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'SCENE-006', dusk:'SCENE-006B', meeting:'SCENE-006C', sunsetMeeting:'SCENE-006C', nightMeeting:'SCENE-006D', night:'SCENE-006D' }, defaultId:'SCENE-006',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'desk-window', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-006C': { layoutGroup:'shen-office-meeting-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'SCENE-006C', meeting:'SCENE-006C', sunsetMeeting:'SCENE-006C', nightMeeting:'SCENE-006D', night:'SCENE-006D', dusk:'SCENE-006B' }, defaultId:'SCENE-006C',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-left-desk-right-sunset', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'SCENE-006D': { layoutGroup:'shen-office-night-meeting-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'SCENE-006D', nightMeeting:'SCENE-006D', night:'SCENE-006D', meeting:'SCENE-006C', sunsetMeeting:'SCENE-006C', dusk:'SCENE-006B' }, defaultId:'SCENE-006D',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-left-desk-right-night', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'COMP-001': { layoutGroup:'lobby-main', consistency:'matched-pair', autoTimeSwitch:false,
    phases:{ main:'COMP-001C', event:'COMP-001B', legacy:'COMP-001' }, defaultId:'COMP-001C',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'reception-left-star', objectPosition:'38% 50%', portraitFit:'cover-anchor' } },
  'COMP-002': { layoutGroup:'management-office', consistency:'similar-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-002', day:'COMP-002B' }, defaultId:'COMP-002',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'desks-meeting-glass', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-004': { layoutGroup:'chair-office', consistency:'matched-pair', autoTimeSwitch:true,
    times:{ day:'COMP-004C', afternoon:'COMP-004C', dusk:'COMP-004B', night:'COMP-004B' },
    phases:{ main:'COMP-004', meeting:'COMP-004C', decision:'COMP-004B' }, defaultId:'COMP-004',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'desk-center-window-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-009': { layoutGroup:'photo-studio', consistency:'matched-pair', autoTimeSwitch:false,
    phases:{ main:'COMP-009', day:'COMP-009B' }, defaultId:'COMP-009',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'backdrop-center', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'COMP-005': { layoutGroup:'music-studio-angles', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-005', record:'COMP-005', compose:'COMP-005B', mix:'COMP-005C', mixing:'COMP-005C' }, defaultId:'COMP-005',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'desk-center-booth-right', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'COMP-005C': { layoutGroup:'music-mixing-studio-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-005C', mix:'COMP-005C', mixing:'COMP-005C', record:'COMP-005', compose:'COMP-005B' }, defaultId:'COMP-005C',
    composition:{ portraitAnchor:'center-right', dialogue:'bottom', focal:'console-center-booth-back', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* COMP-006 黃昏主版/COMP-006B 白天星芒牆不同視角，distinct-angle
     只由劇情 phase 指定，遊戲時間不自動切換。 */
  'COMP-006': { layoutGroup:'dance-practice-angles', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-006', dusk:'COMP-006', day:'COMP-006B', practice:'COMP-006B', duskPiano:'COMP-006C', pianoSide:'COMP-006C' }, defaultId:'COMP-006',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'star-wall-center-mirror-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-006C': { layoutGroup:'dance-practice-dusk-piano-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-006C', duskPiano:'COMP-006C', pianoSide:'COMP-006C', dusk:'COMP-006', day:'COMP-006B', practice:'COMP-006B' }, defaultId:'COMP-006C',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'piano-left-mirror-right-dusk-windows-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-008': { layoutGroup:'makeup-room-angles', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-008', makeup:'COMP-008', backstage:'COMP-008B', lounge:'COMP-008B', dressingRoom:'COMP-008B' }, defaultId:'COMP-008',
    composition:{ portraitAnchor:'center-right', dialogue:'bottom', focal:'makeup-mirrors-left-wardrobe-back', objectPosition:'38% 50%', portraitFit:'cover-anchor' } },
  'COMP-008B': { layoutGroup:'backstage-makeup-lounge-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-008B', backstage:'COMP-008B', lounge:'COMP-008B', dressingRoom:'COMP-008B', makeup:'COMP-008' }, defaultId:'COMP-008B',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'makeup-mirrors-left-sofa-right-stage-door-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-012': { layoutGroup:'press-interview-angles', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-012', press:'COMP-012', interview:'COMP-012', pressConference:'COMP-012', media:'COMP-012', stage:'COMP-012B', interviewStage:'COMP-012B', tvStudio:'COMP-013', tvInterview:'COMP-013', variety:'COMP-013B', varietyShow:'COMP-013B' }, defaultId:'COMP-012',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'four-chairs-center-cameras-foreground', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-012B': { layoutGroup:'press-interview-stage-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-012B', stage:'COMP-012B', interviewStage:'COMP-012B', press:'COMP-012', interview:'COMP-012', pressConference:'COMP-012', tvStudio:'COMP-013', tvInterview:'COMP-013', variety:'COMP-013B', varietyShow:'COMP-013B' }, defaultId:'COMP-012B',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'four-stools-stage-center-cameras-foreground', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-013': { layoutGroup:'tv-interview-studio-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-013', tvStudio:'COMP-013', tvInterview:'COMP-013', studio:'COMP-013', variety:'COMP-013B', varietyShow:'COMP-013B', press:'COMP-012', interview:'COMP-012', pressConference:'COMP-012', stage:'COMP-012B', interviewStage:'COMP-012B' }, defaultId:'COMP-013',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'four-chairs-round-stage-center-cameras-foreground', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'COMP-013B': { layoutGroup:'variety-studio-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'COMP-013B', variety:'COMP-013B', varietyShow:'COMP-013B', gameShow:'COMP-013B', tvStudio:'COMP-013', tvInterview:'COMP-013', press:'COMP-012', interview:'COMP-012', pressConference:'COMP-012', stage:'COMP-012B', interviewStage:'COMP-012B' }, defaultId:'COMP-013B',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'sofa-left-stools-right-star-lights-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-014': { layoutGroup:'outdoor-festival-areas', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'SCENE-014', festival:'SCENE-014', outdoorFestival:'SCENE-014', outdoorStage:'SCENE-014', day:'SCENE-014', backstage:'SCENE-014B', backstageTent:'SCENE-014B', festivalBackstage:'SCENE-014B' }, defaultId:'SCENE-014',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'festival-stage-center-lawn-foreground', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'SCENE-014B': { layoutGroup:'outdoor-festival-backstage-tent-angle', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'SCENE-014B', backstage:'SCENE-014B', backstageTent:'SCENE-014B', festivalBackstage:'SCENE-014B', festival:'SCENE-014', outdoorFestival:'SCENE-014', outdoorStage:'SCENE-014' }, defaultId:'SCENE-014B',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'tent-sofa-left-stage-right-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015': { layoutGroup:'xia-home-reserve-areas', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', day:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', kitchenDining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'strawberry-rows-left-house-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015B': { layoutGroup:'xia-kitchen-dining-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015B', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', kitchenDining:'SCENE-015B', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015B',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'dining-table-foreground-farm-door-right', objectPosition:'52% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015C': { layoutGroup:'xia-living-room-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015C', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', kitchenDining:'SCENE-015B', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015C',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'plaid-sofa-left-window-field-right', objectPosition:'48% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015D': { layoutGroup:'xia-living-room-terrace-reserve', consistency:'distinct-angle-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015D', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', kitchenDining:'SCENE-015B', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015D',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'plaid-sofa-left-terrace-door-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015E': { layoutGroup:'xia-bedroom-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015E', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015E',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'plaid-bed-left-window-field-desk-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015F': { layoutGroup:'xia-yard-barbecue-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015F', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E' }, defaultId:'SCENE-015F',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'barbecue-left-long-table-foreground-house-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015G白天/015H黃昏實看同地點同格局同視角，matched-pair可依
     劇情時段/遊戲時間自動切換、劇情phase優先；無夜晚版，night不冒充。 */
  'SCENE-015G': { layoutGroup:'xia-country-road-reserve', consistency:'matched-pair-reserve', autoTimeSwitch:true,
    times:{ day:'SCENE-015G', afternoon:'SCENE-015G', dusk:'SCENE-015H' },
    phases:{ main:'SCENE-015G', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F' }, defaultId:'SCENE-015G',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'house-hydrangea-left-bike-path-center-field-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015H': { layoutGroup:'xia-country-road-reserve', consistency:'matched-pair-reserve', autoTimeSwitch:true,
    times:{ day:'SCENE-015G', afternoon:'SCENE-015G', dusk:'SCENE-015H' },
    phases:{ main:'SCENE-015H', countryRoadDusk:'SCENE-015H', bikePathDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', bikePath:'SCENE-015G', fieldPath:'SCENE-015G', xiaBikePath:'SCENE-015G', countryRoad:'SCENE-015G', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', xiaKitchen:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', xiaLiving:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', xiaLivingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', oldRoom:'SCENE-015E', hometownRoom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', xiaYard:'SCENE-015F', courtyard:'SCENE-015F' }, defaultId:'SCENE-015H',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'house-hydrangea-left-country-road-center-sunset-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015I 家鄉車站單張黃昏，依蓮2026-12-26規則一圖不分時段，
     distinct-area只由劇情phase指定、不自動時間切換。 */
  'SCENE-015I': { layoutGroup:'xia-hometown-station-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015I', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H' }, defaultId:'SCENE-015I',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'station-platform-left-railway-crossing-right-sunset-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015J早上/SCENE-015Q晚上農產販售小店市集，依蓮2026-12-26兩圖規則分早上/晚上，
     distinct-area只由劇情phase指定、不自動時間切換。 */
  'SCENE-015J': { layoutGroup:'xia-farm-market-shop-reserve', consistency:'paired-reserve', autoTimeSwitch:true,
    phases:{ main:'SCENE-015J', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I' }, defaultId:'SCENE-015J',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'farm-shop-strawberries-left-market-street-center-vegetable-stalls-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015Q 農產販售小店市集晚上版，與015J早上版成對依時段切換、phase優先。 */
  'SCENE-015Q': { layoutGroup:'xia-farm-market-shop-reserve', consistency:'paired-reserve', autoTimeSwitch:true,
    phases:{ main:'SCENE-015Q', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', terraceLiving:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I'  }, defaultId:'SCENE-015Q',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'strawberry-stall-left-market-street-center-produce-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015K白天/015L黃昏實看同地點同格局同視角，matched-pair依
     蓮2026-12-26規則兩圖分早上/晚上（中午落回早上圖），劇情phase優先。 */
  'SCENE-015K': { layoutGroup:'xia-stream-bridge-reserve', consistency:'matched-pair-reserve', autoTimeSwitch:true,
    times:{ day:'SCENE-015K', afternoon:'SCENE-015K', dusk:'SCENE-015L' },
    phases:{ main:'SCENE-015K', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q' }, defaultId:'SCENE-015K',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'tree-shade-path-left-stream-bridge-center-field-mountains-back', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  'SCENE-015L': { layoutGroup:'xia-stream-bridge-reserve', consistency:'matched-pair-reserve', autoTimeSwitch:true,
    times:{ day:'SCENE-015K', afternoon:'SCENE-015K', dusk:'SCENE-015L' },
    phases:{ main:'SCENE-015L', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q' }, defaultId:'SCENE-015L',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'cherry-blossom-path-left-stream-bridge-center-sunset-field-mountains-back', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015M 草莓包裝倉庫單張白天，依蓮2026-12-26規則一圖不分時段，
     distinct-area只由劇情phase指定、不自動時間切換。 */
  'SCENE-015M': { layoutGroup:'xia-strawberry-packing-warehouse-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015M', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L' }, defaultId:'SCENE-015M',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'packing-table-strawberries-foreground-greenhouse-window-back-cold-storage-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015N 單張白天，依蓮2026-12-26規則一圖不分時段，distinct-area只由劇情phase指定、不自動時間切換。 */
  'SCENE-015N': { layoutGroup:'xia-house-exterior-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015N', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015N',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'strawberry-field-greenhouse-left-stone-path-center-house-porch-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015O 單張白天，依蓮2026-12-26規則一圖不分時段，distinct-area只由劇情phase指定、不自動時間切換。 */
  'SCENE-015O': { layoutGroup:'xia-tool-barn-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015O', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V' }, defaultId:'SCENE-015O',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'workbench-strawberries-left-open-barn-door-field-center-tools-wheelbarrow-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015P 單張白天，依蓮2026-12-26規則一圖不分時段，distinct-area只由劇情phase指定、不自動時間切換。 */
  'SCENE-015P': { layoutGroup:'xia-strawberry-greenhouse-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015P', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O' }, defaultId:'SCENE-015P',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'raised-strawberry-beds-both-sides-glass-greenhouse-aisle-center-mountains-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015R 觀光採草莓溫室單張白天，與015P種植溫室distinct-area分工，
     依蓮2026-12-26規則一圖不分時段，只由劇情phase指定、不自動時間切換。 */
  'SCENE-015R': { layoutGroup:'xia-tourist-strawberry-picking-greenhouse-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015R', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O' }, defaultId:'SCENE-015R',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'picking-basket-gloves-foreground-raised-strawberry-beds-both-sides-arched-greenhouse-aisle-center', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015S 夏家鄉間學校操場・白天單張，distinct-area儲備，依蓮2026-12-26規則
     一圖不分時段，只由劇情phase指定、不自動時間切換。 */
  'SCENE-015S': { layoutGroup:'xia-country-school-playground-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015S', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O' }, defaultId:'SCENE-015S',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'shade-bench-left-track-field-center-schoolhouse-back-washbasin-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015T 夏家鄉間雜貨店・白天單張，distinct-area儲備，依蓮2026-12-26規則
     一圖不分時段，只由劇情phase指定、不自動時間切換。 */
  'SCENE-015T': { layoutGroup:'xia-country-grocery-store-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015T', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O' }, defaultId:'SCENE-015T',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'candy-jars-shelves-left-counter-fridge-center-open-door-street-right', objectPosition:'48% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015U 夏家鄉間籃球場・白天單張，distinct-area儲備，依蓮2026-12-26規則
     一圖不分時段，只由劇情phase指定、不自動時間切換。 */
  'SCENE-015U': { layoutGroup:'xia-country-basketball-court-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015U', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O' }, defaultId:'SCENE-015U',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'basketball-bench-left-worn-court-center-hoop-right-mountains-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* SCENE-015V 夏家星空觀景台・夜晚單張，distinct-area儲備，依蓮2026-12-26規則
     一圖不分時段，只由劇情phase指定、不自動時間切換。 */
  'SCENE-015V': { layoutGroup:'xia-star-observatory-reserve', consistency:'distinct-area-reserve', autoTimeSwitch:false,
    phases:{ main:'SCENE-015V', touristPicking:'SCENE-015R', strawberryPicking:'SCENE-015R', pickingGreenhouse:'SCENE-015R', visitorGreenhouse:'SCENE-015R', schoolPlayground:'SCENE-015S', countrySchool:'SCENE-015S', xiaSchool:'SCENE-015S', schoolyard:'SCENE-015S', groceryStore:'SCENE-015T', countryStore:'SCENE-015T', xiaGrocery:'SCENE-015T', generalStore:'SCENE-015T', basketballCourt:'SCENE-015U', countryCourt:'SCENE-015U', xiaBasketball:'SCENE-015U', hoopCourt:'SCENE-015U', starObservatory:'SCENE-015V', stargazingDeck:'SCENE-015V', xiaObservatory:'SCENE-015V', nightViewpoint:'SCENE-015V', greenhouse:'SCENE-015P', strawberryGreenhouse:'SCENE-015P', xiaGreenhouse:'SCENE-015P', glasshouse:'SCENE-015P', cultivationGreenhouse:'SCENE-015P', plantingGreenhouse:'SCENE-015P', strawberryFarm:'SCENE-015', xiaHome:'SCENE-015', hometown:'SCENE-015', kitchen:'SCENE-015B', dining:'SCENE-015B', living:'SCENE-015C', livingRoom:'SCENE-015C', livingTerrace:'SCENE-015D', bedroom:'SCENE-015E', xiaBedroom:'SCENE-015E', yard:'SCENE-015F', barbecue:'SCENE-015F', courtyard:'SCENE-015F', bikePath:'SCENE-015G', countryRoad:'SCENE-015G', countryRoadDusk:'SCENE-015H', duskRoad:'SCENE-015H', hometownStation:'SCENE-015I', xiaStation:'SCENE-015I', station:'SCENE-015I', stationDusk:'SCENE-015I', farmShop:'SCENE-015J', market:'SCENE-015J', xiaMarket:'SCENE-015J', produceShop:'SCENE-015J', marketMorning:'SCENE-015J', farmShopMorning:'SCENE-015J', marketEvening:'SCENE-015Q', farmShopEvening:'SCENE-015Q', xiaMarketEvening:'SCENE-015Q', streamBridge:'SCENE-015K', xiaStream:'SCENE-015K', creekBridge:'SCENE-015K', riverBridge:'SCENE-015K', streamBridgeDusk:'SCENE-015L', xiaStreamDusk:'SCENE-015L', creekBridgeDusk:'SCENE-015L', riverBridgeDusk:'SCENE-015L', packingWarehouse:'SCENE-015M', strawberryWarehouse:'SCENE-015M', xiaWarehouse:'SCENE-015M', packingRoom:'SCENE-015M', houseExterior:'SCENE-015N', xiaHouse:'SCENE-015N', homeExterior:'SCENE-015N', residence:'SCENE-015N', toolBarn:'SCENE-015O', toolShed:'SCENE-015O', farmTools:'SCENE-015O', barn:'SCENE-015O' }, defaultId:'SCENE-015V',
    composition:{ portraitAnchor:'center-right', dialogue:'bottom', focal:'bench-lantern-left-telescope-railing-center-town-lights-milky-way-back', objectPosition:'52% 50%', portraitFit:'cover-anchor' } },
  /* DORM-011 清晨/夜晚實看同格局同視角（床左/照片牆/書桌中/落地窗沙發右），
     屬 matched-pair，可依劇情時段/遊戲時間自動切換；劇情 phase 優先。 */
  'DORM-011': { layoutGroup:'manager-suite', consistency:'matched-pair', autoTimeSwitch:true,
    times:{ day:'DORM-011B', afternoon:'DORM-011B', dusk:'DORM-011', night:'DORM-011' },
    phases:{ morning:'DORM-011B', day:'DORM-011B', night:'DORM-011' }, defaultId:'DORM-011B',
    composition:{ portraitAnchor:'center-right', dialogue:'bottom', focal:'bed-left-window-right', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'DORM-013': { layoutGroup:'dorm-media-game-room', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'DORM-013' }, defaultId:'DORM-013',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-left-tv-right', objectPosition:'42% 50%', portraitFit:'cover-anchor' } },
  /* CITY-002 黃昏/夜晚實看同格局同視角，matched-pair 可自動切換；
     白天版未生成，day/afternoon 不冒充、落回黃昏預設。 */
  'CITY-002': { layoutGroup:'celoria-skyline', consistency:'matched-pair', autoTimeSwitch:true,
    times:{ dusk:'CITY-002B', night:'CITY-002C' },
    phases:{ dusk:'CITY-002B', night:'CITY-002C', main:'CITY-002B' }, defaultId:'CITY-002B',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'river-center-skyline-right', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'CITY-007': { layoutGroup:'celoria-cafe-street', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'CITY-007', day:'CITY-007' }, defaultId:'CITY-007',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'cafe-left-sidewalk-center', objectPosition:'42% 50%', portraitFit:'cover-anchor' } },
  /* 蓮2026-12-25：酒店圖可在不同地點放不同圖。HOTEL-001旗艦主入口、
     009宴會車道、010商務探索、011庭園夜宴為不同地點，不作同棟
     時間版、不依遊戲時間自動切換；場景邊界由劇情/探索地點指定。 */
  'HOTEL-001': { layoutGroup:'jarden-celoria-flagship-entrance', consistency:'distinct-location', autoTimeSwitch:false,
    phases:{ main:'HOTEL-001', dusk:'HOTEL-001', banquet:'HOTEL-009', business:'HOTEL-010', gardenNight:'HOTEL-011' }, defaultId:'HOTEL-001',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'canopy-center-revolving-door-right', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  'HOTEL-009': { layoutGroup:'jarden-celoria-banquet-driveway', consistency:'distinct-location', autoTimeSwitch:false,
    phases:{ main:'HOTEL-009', banquet:'HOTEL-009' }, defaultId:'HOTEL-009',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'driveway-left-canopy-center', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'HOTEL-010': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-010', entrance:'HOTEL-010', business:'HOTEL-010', explore:'HOTEL-010', lobby:'HOTEL-014', businessLobby:'HOTEL-014', buffet:'HOTEL-018', restaurant:'HOTEL-018', rooftopBar:'HOTEL-020', rooftop:'HOTEL-020', gym:'HOTEL-019', fitness:'HOTEL-019', indoorPool:'HOTEL-021', pool:'HOTEL-021', privateDining:'HOTEL-022', privateRoom:'HOTEL-022' }, defaultId:'HOTEL-010',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'canopy-center-glass-right', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'HOTEL-011': { layoutGroup:'jarden-celoria-garden-night', consistency:'distinct-location', autoTimeSwitch:false,
    phases:{ main:'HOTEL-011', gardenNight:'HOTEL-011', banquet:'HOTEL-011' }, defaultId:'HOTEL-011',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'curved-canopy-center-garden-right', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  'HOTEL-004': { layoutGroup:'jarden-yudi-exterior', consistency:'single', autoTimeSwitch:false,
    phases:{ main:'HOTEL-004', dusk:'HOTEL-004' }, defaultId:'HOTEL-004',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'arched-canopy-center-revolving-door-right', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-006 霽洲海境入口＋006B戶外泳池區＋006C大廳：同一地點
     不同區域，只由劇情 phase 指定（entrance/pool/lobby），不自動時間切換。 */
  'HOTEL-006': { layoutGroup:'jarden-haijing-avelora', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-006', day:'HOTEL-006', entrance:'HOTEL-006', pool:'HOTEL-006B', lobby:'HOTEL-006C' }, defaultId:'HOTEL-006',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'wood-canopy-center-sea-left', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-008 晞和藝居外觀＋008B古典大廳：同一地點不同區域，
     只由劇情phase entrance/lobby指定，不自動時間切換。 */
  'HOTEL-008': { layoutGroup:'jarden-yiju-solenne', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-008', day:'HOTEL-008', entrance:'HOTEL-008', lobby:'HOTEL-008B' }, defaultId:'HOTEL-008',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'green-awning-center-arched-door-right', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-002 主大廳＋002B/C/D三視角 distinct-angle，只由劇情phase指定區域，
     遊戲時間不自動切換冒充時間版。 */
  'HOTEL-002': { layoutGroup:'jarden-lobby-angles', consistency:'distinct-angle', autoTimeSwitch:false,
    phases:{ main:'HOTEL-002', reception:'HOTEL-002B', elevator:'HOTEL-002C', lounge:'HOTEL-002D' }, defaultId:'HOTEL-002',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'chandelier-center-elevator-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-014 現代商務飯店｜室內大廳：蓮2026-12-25標示命名，與
     HOTEL-010商務入口同一地點不同區域，phase lobby指定。 */
  'HOTEL-014': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-014', lobby:'HOTEL-014', businessLobby:'HOTEL-014', entrance:'HOTEL-010', business:'HOTEL-010', buffet:'HOTEL-018', restaurant:'HOTEL-018', rooftopBar:'HOTEL-020', rooftop:'HOTEL-020', gym:'HOTEL-019', fitness:'HOTEL-019', indoorPool:'HOTEL-021', pool:'HOTEL-021', privateDining:'HOTEL-022', privateRoom:'HOTEL-022' }, defaultId:'HOTEL-014',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'ring-chandeliers-center-reception-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-007 霧嶺雲泉木質大廳：獨立地點隨霧嶺開放，外觀/溫泉區待圖。 */
  'HOTEL-007': { layoutGroup:'jarden-yunquan-mistvale-lobby', consistency:'distinct-location', autoTimeSwitch:false,
    phases:{ main:'HOTEL-007', lobby:'HOTEL-007' }, defaultId:'HOTEL-007',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'wood-reception-right-lounge-left', objectPosition:'55% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-012 雙床客房：旗艦酒店客房區域，phase twinRoom 指定，
     黃昏單版不依遊戲時間自動切換冒充時間版。 */
  'HOTEL-012': { layoutGroup:'jarden-celoria-twin-room', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-012', twinRoom:'HOTEL-012', dusk:'HOTEL-012' }, defaultId:'HOTEL-012',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'twin-beds-right-window-center', objectPosition:'58% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-013 大床客房：與雙床房型不同、phase kingRoom指定，
     黃昏單版不依遊戲時間自動切換冒充時間版。 */
  'HOTEL-013': { layoutGroup:'jarden-celoria-king-room', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-013', kingRoom:'HOTEL-013', dusk:'HOTEL-013' }, defaultId:'HOTEL-013',
    composition:{ portraitAnchor:'center-right', dialogue:'bottom', focal:'king-bed-left-window-center', objectPosition:'42% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-015 套房客廳：旗艦酒店套房區域，phase suiteLiving指定，
     黃昏單版不依遊戲時間自動切換冒充時間版。 */
  'HOTEL-015': { layoutGroup:'jarden-celoria-suite-living', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-015', suiteLiving:'HOTEL-015', suite:'HOTEL-015', dusk:'HOTEL-015', suiteBathroom:'HOTEL-016', bathroom:'HOTEL-016' }, defaultId:'HOTEL-015',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'sofa-left-tv-center-bedroom-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-016 套房浴室：與套房客廳同一套房不同區域，phase
     suiteBathroom指定，黃昏單版不依遊戲時間自動切換冒充時間版。 */
  'HOTEL-016': { layoutGroup:'jarden-celoria-suite-bathroom', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-016', suiteBathroom:'HOTEL-016', bathroom:'HOTEL-016', suiteLiving:'HOTEL-015', dusk:'HOTEL-016' }, defaultId:'HOTEL-016',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'vanity-left-shower-center-tub-window-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-017/017B 客房走廊：同一走廊正反方向成對視角，
     phase corridor望向盡頭夜景、corridorReverse反向望向電梯門，
     不依遊戲時間自動切換冒充時間版。 */
  'HOTEL-017': { layoutGroup:'jarden-celoria-corridor', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-017', corridor:'HOTEL-017', hallway:'HOTEL-017', night:'HOTEL-017', corridorReverse:'HOTEL-017B', reverse:'HOTEL-017B', towardElevator:'HOTEL-017B' }, defaultId:'HOTEL-017',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'elevator-left-doors-right-carpet-center', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  'HOTEL-017B': { layoutGroup:'jarden-celoria-corridor', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-017B', corridorReverse:'HOTEL-017B', reverse:'HOTEL-017B', towardElevator:'HOTEL-017B', corridor:'HOTEL-017', hallway:'HOTEL-017' }, defaultId:'HOTEL-017B',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'doors-both-sides-carpet-center-elevator-end', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-018 現代商務自助餐廳：與入口010/大廳014同一地點不同區域，
     phase buffet指定，白天單版不依遊戲時間自動切換冒充時間版。 */
  'HOTEL-018': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-018', buffet:'HOTEL-018', restaurant:'HOTEL-018', day:'HOTEL-018', lobby:'HOTEL-014', entrance:'HOTEL-010', rooftopBar:'HOTEL-020', rooftop:'HOTEL-020', gym:'HOTEL-019', indoorPool:'HOTEL-021', privateDining:'HOTEL-022' }, defaultId:'HOTEL-018',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'tables-left-buffet-counter-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-020 現代商務屋頂酒吧：與入口010/大廳014/自助餐廳018同一
     地點不同區域，phase rooftopBar指定，夜晚單版不依遊戲時間自動切換。 */
  'HOTEL-020': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-020', rooftopBar:'HOTEL-020', rooftop:'HOTEL-020', bar:'HOTEL-020', night:'HOTEL-020', lobby:'HOTEL-014', entrance:'HOTEL-010', buffet:'HOTEL-018', gym:'HOTEL-019', indoorPool:'HOTEL-021', privateDining:'HOTEL-022' }, defaultId:'HOTEL-020',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'bar-left-sofa-right-skyline-back', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-019 現代商務健身房：與入口010/大廳014/餐廳018/酒吧020
     同一地點不同區域，phase gym指定，白天單版不依遊戲時間自動切換。 */
  'HOTEL-019': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-019', gym:'HOTEL-019', fitness:'HOTEL-019', day:'HOTEL-019', lobby:'HOTEL-014', entrance:'HOTEL-010', buffet:'HOTEL-018', rooftopBar:'HOTEL-020', indoorPool:'HOTEL-021', privateDining:'HOTEL-022' }, defaultId:'HOTEL-019',
    composition:{ portraitAnchor:'center', dialogue:'bottom', focal:'treadmills-left-weights-right', objectPosition:'50% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-021 現代商務室內泳池：與入口010/大廳014/餐廳018/健身房019/
     屋頂酒吧020同一地點不同區域，phase indoorPool指定，黃昏單版不依
     遊戲時間自動切換。 */
  'HOTEL-021': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-021', indoorPool:'HOTEL-021', pool:'HOTEL-021', dusk:'HOTEL-021', lobby:'HOTEL-014', entrance:'HOTEL-010', buffet:'HOTEL-018', gym:'HOTEL-019', rooftopBar:'HOTEL-020', privateDining:'HOTEL-022' }, defaultId:'HOTEL-021',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'loungers-left-pool-center-city-window-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } },
  /* HOTEL-022 現代商務包廂：與入口010/大廳014/自助餐廳018/健身房019/
     屋頂酒吧020/室內泳池021同一地點不同區域，phase privateDining
     指定，夜晚單版不依遊戲時間自動切換。 */
  'HOTEL-022': { layoutGroup:'modern-business-hotel-celoria', consistency:'paired-area', autoTimeSwitch:false,
    phases:{ main:'HOTEL-022', privateDining:'HOTEL-022', privateRoom:'HOTEL-022', banquetRoom:'HOTEL-022', night:'HOTEL-022', lobby:'HOTEL-014', entrance:'HOTEL-010', buffet:'HOTEL-018', gym:'HOTEL-019', rooftopBar:'HOTEL-020', indoorPool:'HOTEL-021' }, defaultId:'HOTEL-022',
    composition:{ portraitAnchor:'center-left', dialogue:'bottom', focal:'round-table-center-chandelier-top-city-window-right', objectPosition:'45% 50%', portraitFit:'cover-anchor' } }
};

/* ---- 場景時段分版（2026-12-26 蓮定案，取代先前 distinct-angle 不自動切換） ----
   有複數場景圖片的場景全部翻成早上/中午/晚上；只有兩種圖片分早上/晚上；
   一種圖片不分（無 dayparts、永遠同一張）。時段界線：早上 06-11、中午 11-17、
   晚上 17-06。優先序不變：劇情 phase > 劇情時段 > 遊戲時間 > 預設，
   主線固定場景被 phase 指定時不因現實/遊戲時間換圖。
   下表以場景主編號為鍵；單一視角/區域編號（如 SCENE-004D、HOTEL-018）
   本身是一種圖片、不另分版，只由 phase 指定。 */
var SCENE_DAYPARTS = {
  /* 三種以上：早上/中午/晚上 */
  'SCENE-004': { morning:'SCENE-004C', noon:'SCENE-004', evening:'SCENE-004B' },
  'SCENE-005': { morning:'SCENE-005D', noon:'SCENE-005B', evening:'SCENE-005C' },
  'SCENE-006': { morning:'SCENE-006', noon:'SCENE-006B', evening:'SCENE-006D' },
  'COMP-001':  { morning:'COMP-001C', noon:'COMP-001', evening:'COMP-001B' },
  'COMP-004':  { morning:'COMP-004C', noon:'COMP-004', evening:'COMP-004B' },
  'COMP-005':  { morning:'COMP-005B', noon:'COMP-005C', evening:'COMP-005' },
  'COMP-006':  { morning:'COMP-006B', noon:'COMP-006C', evening:'COMP-006' },
  'COMP-012':  { morning:'COMP-012', noon:'COMP-013', evening:'COMP-013B' },
  'HOTEL-001': { morning:'HOTEL-010', noon:'HOTEL-009', evening:'HOTEL-011' },
  'HOTEL-002': { morning:'HOTEL-002', noon:'HOTEL-002B', evening:'HOTEL-002D' },
  'HOTEL-006': { morning:'HOTEL-006', noon:'HOTEL-006B', evening:'HOTEL-006C' },
  'HOTEL-010': { morning:'HOTEL-010', noon:'HOTEL-018', evening:'HOTEL-020' },
  /* 兩種：早上/晚上 */
  'COMP-002':  { morning:'COMP-002B', evening:'COMP-002' },
  'COMP-009':  { morning:'COMP-009B', evening:'COMP-009' },
  'COMP-008':  { morning:'COMP-008', evening:'COMP-008B' },
  'SCENE-014': { morning:'SCENE-014', evening:'SCENE-014B' },
  'SCENE-015C':{ morning:'SCENE-015C', evening:'SCENE-015D' },
  'SCENE-015D':{ morning:'SCENE-015C', evening:'SCENE-015D' },
  'SCENE-015G':{ morning:'SCENE-015G', evening:'SCENE-015H' },
  'SCENE-015J':{ morning:'SCENE-015J', evening:'SCENE-015Q' },
  'SCENE-015Q':{ morning:'SCENE-015J', evening:'SCENE-015Q' },
  'SCENE-015H':{ morning:'SCENE-015G', evening:'SCENE-015H' },
  'SCENE-015K':{ morning:'SCENE-015K', evening:'SCENE-015L' },
  'SCENE-015L':{ morning:'SCENE-015K', evening:'SCENE-015L' },
  'DORM-011':  { morning:'DORM-011B', evening:'DORM-011' },
  'CITY-002':  { morning:'CITY-002B', evening:'CITY-002C' },
  'HOTEL-008': { morning:'HOTEL-008', evening:'HOTEL-008B' },
  'HOTEL-015': { morning:'HOTEL-015', evening:'HOTEL-016' },
  'HOTEL-017': { morning:'HOTEL-017', evening:'HOTEL-017B' },
  'HOTEL-017B':{ morning:'HOTEL-017', evening:'HOTEL-017B' }
  /* 一種圖片不分：DORM-008/009/013、CITY-007、COMP-011、SCENE-015/015B/
     015E/015F/015I/015J/015M、HOTEL-004/007/009/011/012/013/014/016/018/019/020/021/022
     及各單一視角編號，皆無 dayparts。 */
};
Object.keys(SCENE_DAYPARTS).forEach(function (key) {
  var rule = SCENE_VARIANTS[key]; if (!rule) return;
  rule.dayparts = SCENE_DAYPARTS[key];
  rule.autoTimeSwitch = true;
  /* 舊 times 別名同步到新時段，舊呼叫（day/afternoon/dusk/night）不失效 */
  rule.times = {
    morning: rule.dayparts.morning, day: rule.dayparts.morning,
    noon: rule.dayparts.noon || rule.dayparts.morning,
    afternoon: rule.dayparts.noon || rule.dayparts.morning,
    evening: rule.dayparts.evening, dusk: rule.dayparts.evening,
    night: rule.dayparts.evening
  };
});
function daypartBucket(hour){
  var h=Number(hour); if(!isFinite(h)) return null; h=((h%24)+24)%24;
  if(h>=6&&h<11) return 'morning'; if(h>=11&&h<17) return 'noon';
  return 'evening';
}
var DAYPART_ALIASES = { morning:'morning', day:'morning', noon:'noon',
  afternoon:'noon', evening:'evening', dusk:'evening', night:'evening' };

function assetById(id){ for(var i=0;i<ASSETS.length;i++) if(ASSETS[i].id===id) return ASSETS[i]; return null; }
function timeBucket(hour){
  var h=Number(hour); if(!isFinite(h)) return null; h=((h%24)+24)%24;
  if(h>=6&&h<12) return 'day'; if(h>=12&&h<17) return 'afternoon';
  if(h>=17&&h<20) return 'dusk'; return 'night';
}
function resolveSceneVariant(baseId, ctx){
  ctx=ctx||{}; var rule=SCENE_VARIANTS[baseId];
  if(!rule){ var direct=assetById(baseId); return direct?{id:direct.id,src:direct.src,reason:'direct',composition:null}:null; }
  var id=null, reason='default';
  if(ctx.phase && rule.phases && rule.phases[ctx.phase]){ id=rule.phases[ctx.phase]; reason='story-phase'; }
  else if(ctx.storyTime && rule.dayparts && rule.dayparts[DAYPART_ALIASES[ctx.storyTime]||ctx.storyTime]){
    id=rule.dayparts[DAYPART_ALIASES[ctx.storyTime]||ctx.storyTime]||rule.dayparts.morning; reason='story-time'; }
  else if(ctx.storyTime && rule.times && rule.times[ctx.storyTime]){ id=rule.times[ctx.storyTime]; reason='story-time'; }
  else if(rule.autoTimeSwitch && ctx.gameHour!=null && rule.dayparts){
    var bucket=daypartBucket(ctx.gameHour);
    if(bucket && (rule.dayparts[bucket]||rule.dayparts.morning)){ id=rule.dayparts[bucket]||rule.dayparts.morning; reason='game-time'; }
  }
  if(!id) id=rule.defaultId;
  var asset=assetById(id);
  return asset?{id:asset.id,src:asset.src,reason:reason,layoutGroup:rule.layoutGroup,
    consistency:rule.consistency,autoTimeSwitch:!!rule.autoTimeSwitch,
    composition:rule.composition}:null;
}
function taipeiHour(now){
  try{ return Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',
    hour:'2-digit',hour12:false}).format(now||new Date()))%24; }
  catch(e){ return (now||new Date()).getHours(); }
}

/* 玩家可見清單：未定檔期的限定卡（pool-pending）未公開，
   不進任何玩家展示區；定案公布後才由卡池/收藏正式接入。 */
function playerVisibleAssets() {
  return ASSETS.filter(function (a) {
    return !/pool-pending/.test(a.status || '');
  });
}
/* 場景圖庫防劇透（2026-12-27）：儲備場景對新玩家鎖定。
   儲備 = status 含 reserve（夏家 SCENE-015 系、白予澈 SCENE-005E–H）
   或酒店 HOTEL-*（標題含璟庭品牌，提前顯示會揭露家世）。
   這些場景尚未進入任何已發布劇情段落，沒有「讀到某章就解鎖」的
   對應關係可推定，故 fail-closed：只有存檔裡有該場景的明確解鎖
   紀錄才顯示圖與名稱；未來劇情段落走到該場景時，把場景 id 寫入
   RESERVE_UNLOCK_KEY（陣列）或進度/存檔的 unlockedScenes 即可。
   已解鎖玩家與一般場景完全不受影響。 */
var RESERVE_UNLOCK_KEY = 'astra-scene-gallery-unlocked-v1';
function isReserveScene(a) {
  return !!a && a.kind === 'scene' &&
    (/reserve/.test(a.status || '') || /^HOTEL-/.test(a.id || ''));
}
function collectUnlockIds(out, v) {
  if (Array.isArray(v)) v.forEach(function (x) {
    if (typeof x === 'string' && x) out[x] = true; });
  else if (v && typeof v === 'object') {
    collectUnlockIds(out, v.ids);
    Object.keys(v).forEach(function (k) { if (v[k] === true) out[k] = true; });
  }
}
function unlockedSceneIds(storage) {
  var out = {};
  var ls = storage;
  if (!ls) { try { ls = global.localStorage; } catch (e) {} }
  if (!ls || typeof ls.getItem !== 'function') return out;
  function read(key) {
    try { return JSON.parse(ls.getItem(key) || 'null'); } catch (e) { return null; }
  }
  collectUnlockIds(out, read(RESERVE_UNLOCK_KEY));
  [read('astra-storynew-progress-v1'),
   read('astra-ink-share-save-v1')].forEach(function (rec) {
    if (!rec || typeof rec !== 'object') return;
    [rec, rec.story].forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      collectUnlockIds(out, o.unlockedScenes);
      collectUnlockIds(out, o.seenScenes);
      collectUnlockIds(out, o.unlockScenes);
    });
  });
  return out;
}
function sceneGalleryLocked(a, unlocked) {
  if (!isReserveScene(a)) return false;
  var set = unlocked || unlockedSceneIds();
  if (Array.isArray(set)) return set.indexOf(a.id) < 0;
  return !(set && set[a.id]);
}
/* 圖庫條目：鎖定時遮罩名稱與圖源，呼叫端拿不到劇透字串；
   id 僅供程式邏輯，renderInto 不會把鎖定條目的 id 寫進 DOM。 */
function galleryEntries(unlocked) {
  var set = unlocked || unlockedSceneIds();
  return playerVisibleAssets().map(function (a) {
    var locked = sceneGalleryLocked(a, set);
    return { id: a.id, locked: locked, reserve: isReserveScene(a),
      title: locked ? '未解鎖' : a.title,
      src: locked ? null : a.src,
      width: a.width, height: a.height };
  });
}
function renderInto(host, unlocked) {
  if (!host || host.querySelector('[data-astra-art-assets]')) return false;
  var sec = document.createElement('section');
  sec.setAttribute('data-astra-art-assets', '20261221');
  sec.setAttribute('aria-label', '場景與日常圖');
  sec.style.cssText = 'display:grid;gap:12px;padding:12px;max-width:960px;margin:0 auto';
  galleryEntries(unlocked).forEach(function (a) {
    var fig = document.createElement('figure');
    fig.style.cssText = 'margin:0';
    if (a.locked) {
      fig.setAttribute('data-scene-locked', '1');
      fig.setAttribute('aria-label', '未解鎖場景');
      var box = document.createElement('div');
      box.style.cssText = 'width:100%;aspect-ratio:16/9;display:flex;' +
        'flex-direction:column;align-items:center;justify-content:center;gap:6px;' +
        'border-radius:12px;background:rgba(20,16,38,.72);color:#c9c3da;' +
        'border:1px solid rgba(196,167,255,.35);text-align:center;padding:12px;' +
        'box-sizing:border-box';
      var lock = document.createElement('div');
      lock.textContent = '✦ 未解鎖';
      lock.style.cssText = 'font-size:1rem;letter-spacing:.18em';
      var hint = document.createElement('div');
      hint.textContent = '走過那段故事後，就會收進來。';
      hint.style.cssText = 'font-size:.78rem;opacity:.85';
      box.appendChild(lock); box.appendChild(hint); fig.appendChild(box);
    } else {
      var img = document.createElement('img');
      img.src = a.src; img.alt = a.title; img.loading = 'lazy';
      img.width = a.width; img.height = a.height;
      img.style.cssText = 'width:100%;height:auto;object-fit:contain;display:block;border-radius:12px';
      fig.appendChild(img);
    }
    var cap = document.createElement('figcaption');
    cap.textContent = a.title;
    fig.appendChild(cap); sec.appendChild(fig);
  });
  host.appendChild(sec);
  return true;
}
function tryInject() {
  /* 只注入收藏頁本體。先前 fallback 到星墨日常分頁列父層，
     導致主頁/登記彈窗後方直接列出素材標題（含未公開限定卡）。
     找不到收藏頁就不注入，等玩家真的打開收藏再說。 */
  var host = document.querySelector('.ly-sheet.pg-collect');
  if (!host) return false;
  return renderInto(host);
}
global.ASTRA_ART_ASSETS = { list: ASSETS.slice(), candidates: CANDIDATES.slice(),
  playerVisibleAssets: playerVisibleAssets, renderInto: renderInto,
  tryInject: tryInject, SCENE_VARIANTS: SCENE_VARIANTS,
  resolveSceneVariant: resolveSceneVariant, timeBucket: timeBucket,
  SCENE_DAYPARTS: SCENE_DAYPARTS, daypartBucket: daypartBucket,
  taipeiHour: taipeiHour, assetById: assetById,
  isReserveScene: isReserveScene, unlockedSceneIds: unlockedSceneIds,
  sceneGalleryLocked: sceneGalleryLocked, galleryEntries: galleryEntries,
  RESERVE_UNLOCK_KEY: RESERVE_UNLOCK_KEY };
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', tryInject);
  else tryInject();
  /* 收藏頁由主程式動態建立，出現時才注入；不停止觀察，
     收藏頁重建時依當下解鎖狀態重新渲染（已注入的 host 不重複） */
  var mo = new MutationObserver(function () { tryInject(); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
}
if (typeof module !== 'undefined' && module.exports)
  module.exports = { ASSETS: ASSETS, CANDIDATES: CANDIDATES,
    playerVisibleAssets: playerVisibleAssets, SCENE_VARIANTS: SCENE_VARIANTS,
    resolveSceneVariant: resolveSceneVariant, timeBucket: timeBucket,
    SCENE_DAYPARTS: SCENE_DAYPARTS, daypartBucket: daypartBucket,
    taipeiHour: taipeiHour, assetById: assetById,
    isReserveScene: isReserveScene, unlockedSceneIds: unlockedSceneIds,
    sceneGalleryLocked: sceneGalleryLocked, galleryEntries: galleryEntries,
    renderInto: renderInto, RESERVE_UNLOCK_KEY: RESERVE_UNLOCK_KEY };
})(typeof window !== 'undefined' ? window : globalThis);