
/* ASTRA:INK 劇情播放器 2026-12-27 重構
   章節選擇（只顯示名稱/鎖定/進度）→ 獨立全屏播放器：
   場景背景滿版 + 下方文字框 + 點擊推進（不堆疊）+ 選項銜接
   + 歷史/自動/跳過已讀/進度保存 + 完成結算（觸發原完成列，
   沿用原獎勵/解鎖/存檔邏輯，不改劇本與資料）。 */
(function(){
"use strict";
var F=window.AstraStoryNewFlow; if(!F)return;
var POS_KEY="astra-story-player-v1";
var VERSION="20261229bi"; /* 白予澈舞台3張依動作接入，版號更新避免快取；呈現層 only */
var MEMBERS=["陸燼","白予澈","夏曜安","沈律衡"];
/* 去背人物圖：四人預設+表情(happy/angry/shy/tired)，NPC單張 */
var CAST={"陸燼":"lujin","白予澈":"baiyuche","夏曜安":"xiayaoan","沈律衡":"shenluheng","裴靜嵐":"peijinglan","唐小葵":"tangxiaokui","米米":"mimi","阿光":"aguang","江春佐":"jiangchunzuo","韓翔真":"hanxiangzhen","顧蓮司":"guliansi","程燦":"chengcan","唐晴翔":"tangqingxiang","姜綾人":"jianglingren","羅予澈":"luoyuche","葉辰星":"yechenxing","許承陽":"xuchengyang","林知夏":"linzhixia","林夏生":"linxiasheng","白小栞":"baixiaoshan","沈蘭":"shenlan"};
var NAMES=Object.keys(CAST);
/* 林夏生日常服表情套（2026-12-28 白底5/7/8去背，同768x1152畫布、
   頭部比例/底部錨點一致，表情切換不跳動；6白上衣為alt備選不自動
   切換，避免同段換裝）。缺 shy/angry/tired 專屬臉，暫映射
   shy→default、angry/tired→serious，待補清單明列不假裝齊全。 */
var EXPR_MAP={"林夏生":{"default":"default","happy":"happy","serious":"serious","shy":"default","angry":"serious","tired":"serious"},
/* 白小栞日常服表情套（2026-12-28 白底7=default/5=happy去背，同768x1152
   畫布、眼線/臉中心/底部錨點對齊，表情切換不跳動；7全身裁至大腿半身
   規格與5一致）。缺 serious/shy/angry/tired 專屬臉，暫映射 default，
   待補清單明列不假裝齊全。舞台1-4/花店6為全幅卡面，不去背疊劇情。 */
"白小栞":{"default":"default","happy":"happy","serious":"default","shy":"default","angry":"default","tired":"default"},
/* 沈蘭正式/日常對話服單張（2026-12-28 白底src去背，同768x1152畫布/
   底部錨點；default 單張，
   缺 happy/serious/shy/angry/tired 專屬臉暫映射 default，同段不換裝，
   待補清單明列不假裝齊全。舞台西裝1-6為全幅卡面，不去背疊劇情。 */
"沈蘭":{"default":"default","happy":"default","serious":"default","shy":"default","angry":"default","tired":"default"}};
/* fixes-standee：四人只用蓮提供的 stage cutouts／訓練透明圖
   （MAIN-CUTOUTS.json），不再用舊半身 webp 表情套；情緒改以
   光影（說話亮/非說話暗）與鏡頭遠近表現，不刪改正文。 */
/* 2027-01-01 晚 蓮傳新版立繪兩包（11正式+1待核對，透明原圖）：
   白予澈白紫/夏曜安白金/沈律衡黑銀A 為新舞台預設；舊舞台圖改走
   livehouse 等主題實際使用不刪。陸燼本批無新圖，黑金預設不動。
   桐天朗兩張已安裝登記（tongtianlang-stage-*），待 Pegasus 場景調度。
   白予澈待核對備用站姿登記 pending，未調度。 */
var MEMBER_CUTOUT={"陸燼":"lujin-stage-cutout.png","白予澈":"baiyuche-stage-whitepurple.png",
  "夏曜安":"xiayaoan-stage-whitegold.png","沈律衡":"shenluheng-stage-blacksilver-a.png"};
var MEMBER_TRAINING={"陸燼":"lujin-training.png","白予澈":"baiyuche-training.png",
  "夏曜安":"xiayaoan-training.png","沈律衡":"shenluheng-training.png"};
/* 2027-01-01 蓮傳日常服全身（透明底原圖）：
   日常場景用日常服，舞台/練習維持 stage/training 定案不動。
   沈律衡日常全幅至此補齊，daily-standee-gap 缺口結束。
   陸燼日常＝長髮紅辮 dd6c848f（蓮指定換成這個）；
   黑帽T工裝 717fe2c7/0fcc44d8 錯了棄用，不得加回。 */
var MEMBER_DAILY={"陸燼":"lujin-full-daily.png","白予澈":"baiyuche-full-daily.png",
  "夏曜安":"xiayaoan-full-daily.png","沈律衡":"shenluheng-full-daily.png"};
/* 2027-01-01 蓮傳日常第二套（透明底原圖）：公司工作主題套（daily2 場景調度），
   與日常第一套依場景主題分工、同場景同套不換裝。 */
var MEMBER_DAILY2={"陸燼":"lujin-full-daily2.png","白予澈":"baiyuche-full-daily2.png",
  "夏曜安":"xiayaoan-full-daily2.png","沈律衡":"shenluheng-full-daily2.png"};
/* 2027-01-01 蓮傳居家服四人＋正式服（透明底原圖）：
   居家 bg 帶 homewear 才調度，不取代日常定案、不自動換裝。
   正式 bg 帶 formalwear 才調度；夏曜安正式尚缺、白予澈正式
   aa43b6dc 為 360x541 白底 JPG 無透明未接入，兩人 formalwear
   時退回日常服，不疊白底圖、不自行去背。 */
var MEMBER_HOME={"陸燼":"lujin-full-home.png","白予澈":"baiyuche-full-home.png",
  "夏曜安":"xiayaoan-full-home.png","沈律衡":"shenluheng-full-home.png"};
var MEMBER_FORMAL={"陸燼":"lujin-full-formal.png","白予澈":"baiyuche-stage-whitepurple.png","沈律衡":"shenluheng-full-formal.png","夏曜安":"xiayaoan-full-formal.png"}; /* 白予澈正式分工2027-01-02：宴會/酒店等正式社交優先無麥克風版（zip白予澈/01_白紫舞台服）；拿麥克風版baiyuche-full-formal.png（ASTRA-1402）用於正式演出/舞台相關正式場合，見下方formal variant；坐姿禮服保留後台原用途 */
var HEIGHT_SCALE={"沈律衡":1.085,"陸燼":1.01,"白予澈":0.94,"夏曜安":0.88}; /* fix-night 依187/184/183/176並補償髮髻/髮型造成的頭頂視覺序 */
function standeeSrc(name,expr,bg){
  var c=CAST[name]; if(!c)return "";
  if(MEMBERS.indexOf(name)>=0){
    /* 服裝依故事場景（storyboard outfitFor 共用判定）：宿舍室內
       居家、外出日常1、公司工作日常2、正式場合正式（四人皆有
       透明正式圖）、舞台/訓練定案不動。 */
    var SB0=window.AstraStoryboard;
    var outfit=SB0&&SB0.outfitFor?SB0.outfitFor(bg):"daily";
    /* 2027-01-01 蓮：能用哪張是哪張，依主題/情緒/表情/動作選圖，
       不要一張用到底。強情緒（angry/shy/tired）用表情差分特寫；
       happy 在舞台/正式/公司場景用笑臉差分，日常/居家/訓練保
       服裝主題全身（笑意由全身圖承載）。陸燼舞台 default/serious
       用黑金舞台新圖（冷峻站姿），麥克風版依 livehouse 主題調度。差分皆透明底原圖。 */
    /* 20270101ai 蓮審查：表情差分是舞台服特寫，日常/居家/訓練
       強情緒換上會破壞服裝連續——只在舞台/正式/公司(daily2)
       用差分；日常/居家/訓練保服裝主題全身，情緒以光影鏡頭呈現。 */
    if(name==="陸燼"&&expr==="happy"&&(outfit==="stage"||outfit==="formal"||outfit==="daily2"))
      return "assets/standee/lujin-stage-cutout.png?v="+VERSION; /* fix-night 特寫同套立繪推近，不用舊大頭 */
    if((expr==="angry"||expr==="shy"||expr==="tired"||expr==="happy")&&
       (outfit==="stage"||outfit==="formal"||outfit==="daily2"))
      return "assets/standee/"+c+"-"+expr+".webp?v="+VERSION;
    /* 2027-01-01 蓮糾正：給的圖都可以用的，不是備選。全部新圖
       依場景主題/情緒/表情/動作實際接入；服裝依場景主題連續，
       同場景同套、不為用圖每章換裝——變體只由地點主題決定，
       同類場景跨章一致。白底圖不疊場景，進宣傳看板池作卡面。 */
    var b=String(bg||"");
    var variant=null;
    if(outfit==="stage"){
      /* 陸燼麥克風紅緞版＝livehouse/戶外音樂節現場演唱主題；
         黑金版＝正式舞台。沈律衡左向版＝戶外節慶舞台站位。 */
      if(name==="陸燼"&&/livehouse|outdoor-festival/.test(b))variant="lujin-stage-cutout-b.png";
      /* 新版立繪依主題：沈黑銀B=頒獎/採訪正式舞台、白銀C=戶外節慶；
         夏眨眼演出=電視綜藝觀眾互動、舊舞台=livehouse 現場。 */
      if(name==="沈律衡"){
        if(/award|press|tv-interview|variety/.test(b))variant="shenluheng-stage-blacksilver-b.png";
        else if(/outdoor-festival/.test(b))variant="shenluheng-stage-whitesilver-c.png";
      }
      if(name==="夏曜安"){
        if(/tv-interview|variety|livehouse-audience/.test(b))variant="xiayaoan-stage-wink.png";
        else if(/livehouse|outdoor-festival/.test(b))variant="xiayaoan-stage-cutout.png";
      }
      /* 白予澈舞台3張依動作（2027-01-01 蓮傳，透明原圖）：
         站姿紫銀長外套＝正式舞台預設（baiyuche-stage-cutout）；
         伸手邀請姿＝電視/綜藝/採訪/觀眾互動主題；
         坐姿高腳椅＝後台/休息主題；舊舞台圖＝livehouse/戶外
         音樂節現場主題，全部實際用、不只備選。同場景同套，
         不一章換一套。強情緒仍走表情差分（上方優先）。 */
      if(name==="白予澈"){
        /* 新版：白紫長版=音樂廳/頒獎正式舞台、深紫=livehouse 現場、
           坐姿禮服讀書=後台休息；舊站姿/伸手/坐高腳椅保留原主題。 */
        if(/backstage/.test(b))variant="baiyuche-formal-sitting-book.png";
        else if(/concert-hall|award|gala/.test(b))variant="baiyuche-stage-whitepurple-long.png";
        else if(/tv-interview|variety|press-interview|livehouse-audience/.test(b))variant="baiyuche-stage-reach.png";
        else if(/livehouse|outdoor-festival/.test(b))variant="baiyuche-stage-deeppurple.png";
      }
    }else if(outfit==="formal"){
      /* 沈律衡黑襯衫領帶＝董事長辦公室正式工作；黑西裝＝宴會/音樂廳。 */
      if(name==="沈律衡"&&/comp-004/.test(b))variant="shenluheng-full-formal-b.png";
      /* 白予澈正式分工：正式演出/舞台相關正式場合（音樂廳/室內樂/頒獎/晚會演出）
         用拿麥克風版；宴會/酒店/美術館/茶室/董事長辦公室等正式社交
         用 MEMBER_FORMAL 無麥克風版，不在社交場合拿麥。 */
      if(name==="白予澈"&&/concert-hall|chamber-music|award|formalwear-stage|formal-stage/.test(b))
        variant="baiyuche-full-formal.png";
    }else if(outfit==="home"){
      /* 各人自己套房＝另一套居家；公共客廳/廚房＝主居家套。 */
      if(name==="陸燼"&&/dorm-014/.test(b))variant="lujin-full-home-b.png";
      if(name==="白予澈"&&/dorm-017/.test(b))variant="baiyuche-full-home-b.png";
    }else if(outfit==="daily"){
      if(name==="陸燼"){
        /* 坐箱版＝後台化妝休息/音樂節後台等待的動作主題；
           街頭破褲版＝街道/夜市/便利商店/livehouse外出主題。 */
        if(/comp-008|backstage/.test(b))variant="lujin-sitting-daily.png";
        /* 紅襯衫＝夜晚外出主題（酒吧/頂樓夜景/城市夜色），同場景同套 */
        else if(/scene-003-bar|rooftop-bar|skyline-night|city-002c/.test(b))variant="lujin-daily-redshirt.png";
        else if(/city-|convenience|livehouse|street|night-market/.test(b))variant="lujin-full-daily3.png";
      }else if(name==="白予澈"){
        /* 化妝室/後台休息＝坐姿舞台服（動作主題），與陸燼坐箱同理 */
        if(/comp-008|backstage/.test(b))variant="baiyuche-stage-sitting.png";
      }else if(name==="沈律衡"){
        /* polo＝白天街道咖啡外出；星翼polo＝庭院/花園/露台/果園戶外；
           日常另一角度＝黑膠/茶室/琴房安靜室內主題。 */
        if(/cafe-street|city-007/.test(b))variant="shenluheng-daily-polo.png";
        else if(/courtyard|garden|terrace|strawberry|farm|yard/.test(b))variant="shenluheng-daily-polo-starwing.png";
        else if(/vinyl|tea-room|piano|library|bookstore/.test(b))variant="shenluheng-full-daily-b.png";
      }
    }
    var file=variant||(outfit==="training"?MEMBER_TRAINING[name]
      :outfit==="formal"?(MEMBER_FORMAL[name]||MEMBER_DAILY[name])
      :outfit==="home"?MEMBER_HOME[name]
      :outfit==="daily2"?MEMBER_DAILY2[name]
      :outfit==="stage"?MEMBER_CUTOUT[name]:MEMBER_DAILY[name]);
    return "assets/standee/"+file+"?v="+VERSION;
  }
  /* NPC 另一套同樣依場景主題實際調度，不只登記：林夏生白上衣
     ＝白天戶外/咖啡街道主題（表情仍優先）；林知夏第二套＝
     董事長辦公室/酒店正式場合主題。主線/支線/番外同一播放器
     同一調度，不分線別。 */
  var bb=String(bg||"");
  if(name==="林夏生"&&(!expr||expr==="default")&&/cafe-street|courtyard|garden|terrace|city-007/.test(bb))
    return "assets/standee/linxiasheng-v2.webp?v="+VERSION;
  if(name==="林知夏"&&/comp-004|hotel-|chamber-music|art-museum/.test(bb))
    return "assets/standee/linzhixia-2.webp?v="+VERSION;
  if(EXPR_MAP[name])return "assets/standee/"+c+"-"+(EXPR_MAP[name][expr]||"default")+".webp?v="+VERSION;
  return "assets/standee/"+c+".webp?v="+VERSION;
}
/* 表情依劇情文字逐頁判斷：共用判定在 astra-storyboard.js
   exprsFor（fixes-r），播放器不另建持久表情字典。 */
/* 場景對應（fixes-q 共用判定）：[地點證據,素材,證據等級]
   等級3=明確地點、2=泛稱地點、1=時間/氛圍弱詞。推導時在旁白
   （台詞已剝除）裡找每個地點的第一個有效出現，排除回憶/提及/
   否定/未來行程/比喻/分工清單，再依等級→出現順序→詞長選場景。
   舊版依規則表順序取第一個命中，泛稱（公司/辦公室/廚房）排在
   專稱（經紀人辦公室/音樂工作室/影音室）之前，專稱永遠輪不到；
   且同章內地點切換被 sceneSwitchWanted 的有限清單否決。
   無夜市專用素材：夜市/攤位暫用城市夜景（誠實 interim，見報告），
   不再整章停在辦公室。休息室無專用素材，用後台休息/化妝間圖。 */
var SCENES=[
 [/音樂節(?!目)|戶外舞台|戶外.*主舞台/,"assets/scene/scene-014-outdoor-festival-day.jpg",3],
 [/音樂節目|棚內錄製|電視訪談|電視台|錄影棚|訪談棚/,"assets/scene/comp-013-tv-interview-studio.jpg",3],
 [/綜藝|節目棚|轉盤/,"assets/scene/comp-013b-variety-studio.jpg",3],
 [/美術館|展廳/,"assets/scene/scene-005g-bai-art-museum.jpg",3],
 [/國家劇院|排練廳|音樂廳|演奏廳/,"assets/scene/scene-005f-bai-chamber-music-hall.jpg",3],
 [/樂譜店|唱片行|黑膠唱片/,"assets/scene/scene-005e-bai-vinyl-record-store.jpg",3],
 [/影音遊戲室|影音室|遊戲室|打遊戲|遊戲機/,"assets/scene/dorm-013-media-game-room.jpg",3],
 [/展示櫃/,"assets/scene/dorm-005-display-cabinet.jpg",3],
 [/庭院|院子/,"assets/scene/dorm-008-courtyard.jpg",3],
 [/經紀人辦公室|我的辦公室|二樓辦公室/,"assets/scene/dorm-010-manager-office.jpg",3],
 [/沈律衡(的)?辦公室/,"assets/scene/scene-006-shenluheng-office.jpg",3],
 [/董事長辦公室|董事長[^。]{0,24}辦公室/,"assets/scene/comp-004-chair-office.jpg",3],
 [/音樂工作室|創作室|寫歌[^。]{0,8}房間/,"assets/scene/dorm-012-music-creation-room.jpg",3],
 [/錄音室|混音室|編曲工作室/,"assets/scene/comp-005-recording-studio.jpg",3],
 [/舞蹈練習室|練習室|鏡子前|排舞|編舞/,"assets/scene/comp-006-dance-practice.jpg",3],
 [/攝影棚|形象照/,"assets/scene/comp-009-studio.jpg",3],
 [/媒體採訪區|採訪區|發布會|記者會/,"assets/scene/comp-012-press-interview.jpg",3],
 [/休息室|待機室|後台|化妝間|化妝室/,"assets/scene/comp-008b-backstage-makeup-lounge.jpg",3],
 [/舞台側邊|布幕後|布幕邊/,"assets/scene/comp-008b-backstage-makeup-lounge.jpg",2],
 [/側邊的工作區/,"assets/scene/comp-008b-backstage-makeup-lounge.jpg",3],
 [/場館外|排隊|入口螢幕|入口處|進場的人|人潮往裡|驗票/,"assets/group/concert-1-poster.webp",4],
 [/走上台|站上台|上台|台上|舞台中央|舞台邊緣|舞台上|安可|燈海|升降台|演唱會場館|場館裡|結束隊形/,"assets/ui/ui-bg-stage-portrait.jpg",3],
 [/舞台|場館|應援聲/,"assets/ui/ui-bg-stage-portrait.jpg",1],
 [/Livehouse|樂團.*演出|演出場地/,"assets/scene/scene-004-livehouse.jpg",3],
 [/酒吧|吧台/,"assets/scene/scene-003-bar-two-floor.jpg",3],
 [/便利商店/,"assets/scene/scene-convenience-counter.jpg",3] /* 20261229z：原團體圖烘焙四人，單人對話視覺成多人；改用同圖右側無人櫃台裁切＋模糊襯底衍生圖，原圖保留作團體圖 */,
 [/夜市|攤位|小吃街|逛夜市/,"assets/scene/city-002c-celoria-skyline-night.jpg",3],
 [/歷史街區|石板路|老街|市集|街角|街道|街上/,"assets/scene/city-007-celoria-cafe-street-day.jpg",3],
 [/咖啡館|咖啡店|咖啡廳/,"assets/scene/city-007-celoria-cafe-street-day.jpg",3],
 [/包廂|宴會|酒店餐廳|餐廳[^。]{0,16}訂位|訂了[^。]{0,12}餐廳/,"assets/scene/hotel-022-modern-business-private-dining-night.jpg",3],
 [/酒店房間|飯店房間|客房/,"assets/scene/hotel-012-jarden-twin-room-dusk.jpg",3],
 [/白予澈(的)?房間/,"assets/scene/dorm-017-baiyuche-suite.jpg",3],
 [/沈律衡(的)?房間/,"assets/scene/dorm-018-shenluheng-suite.jpg",3],
 [/陸燼(的)?房間|阿燼(的)?房間/,"assets/scene/dorm-014-lujin-suite.jpg",3],
 [/夏曜安(的)?房間/,"assets/scene/dorm-015-xiayaoan-suite.jpg",3],
 [/會客室|白予澈[^。]{0,10}客廳|茶具|鋼琴[^。]{0,8}客廳/,"assets/scene/scene-005-baiyuche-living.jpg",3],
 [/宿舍門口|宿舍外|宿舍樓下/,"assets/scene/dorm-001-exterior-day.jpg",3],
 [/草莓果園|果園|草莓園/,"assets/scene/scene-015-xia-strawberry-farm.jpg",3],
 [/溫室/,"assets/scene/scene-015p-xia-strawberry-greenhouse.jpg",3],
 [/公司大廳|公司門口|大廳/,"assets/scene/comp-001c-lobby-main.jpg",2],
 [/街機店|投籃機|街機|排名板|籃框/,"assets/scene/dorm-013-media-game-room.jpg",3], /* fixes-t：duo02 街機店投籃曾因獨白提宿舍整段停客廳51頁；影音遊戲室是最接近的機台/螢幕空間 */
 [/棋盤|下棋|棋子|棋局/,"assets/scene/dorm-003-living-room.jpg",2], /* fixes-t：duo03 客廳沙發下棋曾因玄關一詞整段停樓梯61頁；棋局落點是客廳 */
 [/回宿舍的路上|回[^。]{0,6}的路上[^。]{0,12}(擦黑|天色暗)|天已經擦黑|天色擦黑/,"assets/scene/city-002b-celoria-skyline-dusk.jpg",3],
 [/客廳|公共區/,"assets/scene/dorm-003-living-room.jpg",3],
 [/廚房|餐桌|流理台|做飯|洗碗/,"assets/scene/dorm-004-kitchen-dining.jpg",3],
 [/餐廳/,"assets/scene/dorm-004-kitchen-dining.jpg",2],
 [/露台|天台|陽台/,"assets/scene/dorm-020-terrace-night.jpg",3],
 [/我的房間|經紀人房間|經紀人的房間/,"assets/scene/dorm-011-manager-suite-night.jpg",3],
 [/望遠鏡/,"assets/scene/dorm-020b-terrace-telescope-night.jpg",2],
 [/工作室門口|工作室的門|工作室方向|工作室裡|工作室/,"assets/scene/dorm-012-music-creation-room.jpg",2],
 [/會議室|經紀部|辦公室/,"assets/scene/comp-002-management-office.jpg",3],
 [/玄關|樓梯口|樓梯|走廊/,"assets/scene/dorm-009-staircase-hallway.jpg",2],
 [/酒店|飯店/,"assets/scene/hotel-002-jarden-lobby-main.jpg",2],
 [/公司/,"assets/scene/comp-002-management-office.jpg",2],
 [/巷子|後門|器材箱/,"assets/scene/city-002c-celoria-skyline-night.jpg",4], /* fix-night: 無真巷子素材，夜間戶外最接近，不用舞台內景冒充後門 */
 [/頒獎典禮|頒獎台|紅毯/,"assets/ui/ui-bg-stage-portrait.jpg",3],
 [/台下/,"assets/ui/ui-bg-stage-portrait.jpg",1],
 [/化妝/,"assets/scene/comp-008b-backstage-makeup-lounge.jpg",2],
 [/訪談|採訪|記者/,"assets/scene/comp-012-press-interview.jpg",1],
 [/河畔|河邊|夕陽|黃昏/,"assets/scene/city-002b-celoria-skyline-dusk.jpg",2],
 [/車上|車裡/,"assets/scene/city-002c-celoria-skyline-night.jpg",2],
 [/街燈|小店|小吃店/,"assets/scene/city-002c-celoria-skyline-night.jpg",2],
 [/冰箱/,"assets/scene/dorm-004-kitchen-dining.jpg",2],
 [/宿舍/,"assets/scene/dorm-003-living-room.jpg",1],
 [/(^|[。；，、])(深夜|夜晚|晚上|夜色)|有天深夜|散場/,"assets/scene/city-002c-celoria-skyline-night.jpg",1]
];
var CG_CH00="assets/cg/cg-001-prologue-reserved-seat.jpg"; /* fo-v2：三週年留座 CG 移至未來終章，檔案保留不刪；序章不再使用 */
var RENTAL_BG="assets/ui/ui-bg-film-room.jpg"; /* fo-v2 租屋真缺：既有場景無合適租屋圖，不冒用宿舍/酒店/農家；interim 中性室內氛圍圖，待生成租屋背景後替換（見 evidence prologue-v2 生成清單） */
var CH_BG={ch00:RENTAL_BG,ch01:"assets/scene/city-002c-celoria-skyline-night.jpg",ch02:"assets/scene/scene-005-baiyuche-living.jpg",ch03:"assets/scene/comp-006-dance-practice.jpg",ch04:"assets/scene/hotel-002-jarden-lobby-main.jpg",ch05:"assets/scene/dorm-003-living-room.jpg",ch06:"assets/scene/dorm-012-music-creation-room.jpg",ch07:"assets/scene/dorm-003-living-room.jpg",ch08:"assets/scene/comp-009-studio.jpg",ch09:"assets/scene/comp-002-management-office.jpg",ch10:"assets/scene/comp-006-dance-practice.jpg",ch11:"assets/ui/ui-bg-stage-portrait.jpg",ch12:"assets/scene/comp-008b-backstage-makeup-lounge.jpg"};
/* 蓮2026-12-27晚傳入CG接入對應章節段落：[章,起段,訖段,觸發字,null=段落範圍] */
var CG_RULES=[
 /* fo-v2：舊序章三週年 CG 規則移除（移至終章） */
 /* 酒吧：近景=樓下承諾(不露白予澈臉)，寬景=二樓揭露後；文字錨點防分支段號漂移 */
 ["ch01",0,999,/二樓的欄杆邊|白予澈認出了陸燼|夢想嗎/,"assets/cg/cg-008-bar-promise.jpg"],
 ["ch01",0,999,/^(?!.*扶著)(?=.*(?:半夢半醒|我會幫你完成你的夢想|口氣不小))/,"assets/cg/cg-008b-bar-promise-close.jpg"], /* 近景只在承諾段，揭露後不切回 */
 ["ch02",16,999,null,"assets/cg/cg-009-baiyuche-visit.jpg"],
 ["ch04",15,66,null,"assets/cg/cg-002-first-dinner.jpg"],
 ["ch05",19,34,null,"assets/cg/cg-010-group-name-meeting.jpg"],
 ["ch05",18,18,null,"assets/cg/cg-003b-dorm-meeting-v2.jpg"],
 ["ch09",13,999,null,"assets/cg/cg-007-studio-daily.jpg"],
 ["ch10",33,36,null,"assets/cg/cg-011-terrace-night.jpg"],
 ["ch10",26,32,null,"assets/cg/cg-004-debut-eve-dinner.jpg"],
 ["ch11",24,29,null,"assets/cg/cg-006-backstage.jpg"],
 /* cg-005b同場換裝版移出播放（保留檔案備選），出道舞台全段用cg-005 */
 ["ch11",14,23,null,"assets/cg/cg-005-debut-stage.jpg"],
 ["ch12",31,33,null,"assets/cg/cg-006-backstage.jpg"],
 [null,0,999,/露台上夜風|露台.*星空|星空.*露台/,"assets/cg/cg-011-terrace-night.jpg"]
];
/* ===== 動態廣告看板（蓮2026-12-27）=====
   獨立圖層：原場景底圖 + 螢幕/海報/旗幟四邊形內的宣傳圖層（透視矩陣+clip），
   非永久合成、非UI疊圖。電子螢幕8-15秒獨立自動輪播淡入淡出；紙本海報/旗幟
   依日期+章節固定（不即時輪播）。進度連動：tier0未出道只播其他藝人，
   tier1練習生期ASTRA只進公司/宿舍/節目棚，tier2出道後才上街道/音樂節大屏。
   私人CG（聚餐/宿舍/後台/酒吧承諾/留座）不入公開池。
   未來新素材：在PROMO加一列{src,who,tier}即自動入池（登記/授權走既有流程）。 */
var PROMO=[
 {wide:1,src:"assets/promo/astra-four-1.jpg",who:"astra",tier:1},{wide:1,src:"assets/promo/astra-four-2.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-lujin.jpg",who:"astra",tier:1},{src:"assets/promo/astra-baiyuche.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-shenluheng.jpg",who:"astra",tier:1},{src:"assets/promo/astra-xiayaoan.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-chibi.jpg",who:"astra",tier:1},{src:"assets/promo/astra-logo.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-stage.jpg",who:"astra",tier:2},{wide:1,src:"assets/promo/astra-debut.jpg",who:"astra",tier:2},
 {wide:1,src:"assets/promo/astra-debut-v2.jpg",who:"astra",tier:2},
 /* 2027-01-01 蓮傳四人團體日常圖：宣傳看板池（宿舍/公司/節目棚
    tier1），不作劇情立繪、不四人一起塞進單人劇情頁 */
 {src:"assets/promo/astra-four-daily3.png",who:"astra",tier:1},
 {src:"assets/promo/astra-four-daily-v2.png",who:"astra",tier:1},
 {wide:1,src:"assets/promo/astra-four-daily2.jpg",who:"astra",tier:1},
 /* 2027-01-01 蓮：給的圖都可以用的，不是備選。白底圖不疊場景
    假裝透明，進宣傳看板池作海報/螢幕卡面實際輪播（白底在海報
    載體上自然）；團體居家/正式橫圖同理。 */
 {wide:1,src:"assets/promo/astra-four-home.jpg",who:"astra",tier:1},
 {wide:1,src:"assets/promo/astra-four-home2.jpg",who:"astra",tier:1},
 {wide:1,src:"assets/promo/astra-four-formal.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-three-home.png",who:"astra",tier:1},
 {src:"assets/standee/lujin-daily-floral.jpg",who:"astra",tier:1},
 {src:"assets/standee/lujin-daily-floral-b.jpg",who:"astra",tier:1},
 {src:"assets/standee/lujin-full-formal-v2.jpg",who:"astra",tier:1},
 {src:"assets/standee/baiyuche-daily-purple.jpg",who:"astra",tier:1},
 {src:"assets/standee/baiyuche-daily-white.jpg",who:"astra",tier:1},
 {src:"assets/standee/baiyuche-full-formal.jpg",who:"astra",tier:1},
 {src:"assets/standee/baiyuche-full-formal-v2.jpg",who:"astra",tier:1},
 {src:"assets/standee/xiayaoan-daily-yellow.jpg",who:"astra",tier:1},
 {src:"assets/standee/xiayaoan-full-home-b.png",who:"astra",tier:1},
 {src:"assets/standee/shenluheng-full-home-v2.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-xiayaoan-v2.jpg",who:"astra",tier:1},
 {wide:1,src:"assets/promo/astra-album.jpg",who:"astra",tier:2},
 {wide:1,src:"assets/promo/aquila-chibi.jpg",who:"other",tier:0},{wide:1,src:"assets/promo/delphinus-chibi.jpg",who:"other",tier:0},
 {src:"assets/promo/chengmanyin.jpg",who:"other",tier:0},{src:"assets/promo/gaolijiu-1.jpg",who:"other",tier:0},
 {src:"assets/promo/gaolijiu-2.jpg",who:"other",tier:0},{src:"assets/promo/huangfulianang.jpg",who:"other",tier:0},
 {src:"assets/promo/shenlisi.jpg",who:"other",tier:0},
 /* 20270101ai：日蝕星球白底圖不疊場景，進宣傳看板池作海報卡面 */
 {src:"assets/starmap-decor/08-eclipse-planet.jpg",who:"astra",tier:1}
];
for(var _aq=1;_aq<=9;_aq++)PROMO.push({src:"assets/promo/aquila-"+_aq+".jpg",who:"other",tier:0});
/* boards: quad=原圖%座標[左上,右上,右下,左下], kind: led電子輪播/poster紙本/flag旗幟,
   venue: company/dorm/studio/street/festival, focus=手機cover裁切對準看板的object-position-x% */
var BOARDS={
 "assets/scene/comp-013-tv-interview-studio.jpg":{focus:57,boards:[{kind:"led",venue:"studio",sec:11,quad:[[35,20.5],[79.5,20.5],[79.5,47],[35,47]]}]},
 "assets/scene/comp-013b-variety-studio.jpg":{focus:46,boards:[{kind:"led",venue:"studio",sec:9,quad:[[26.5,22],[64.5,22],[64.5,48],[26.5,48]]}]},
 "assets/scene/dorm-013-media-game-room.jpg":{focus:84,boards:[{kind:"led",venue:"dorm",sec:13,quad:[[70.5,16],[96.5,14.5],[96.5,43.5],[70.5,42]]}]},
 "assets/scene/dorm-003-living-room.jpg":{focus:94,boards:[{kind:"led",venue:"dorm",sec:14,quad:[[88.5,27],[100,25],[100,50],[88.5,52]]}]},
 "assets/scene/scene-014-outdoor-festival-day.jpg":{focus:71,boards:[
   {kind:"led",venue:"festival",sec:10,quad:[[59,38],[84,38],[84,57.5],[59,57.5]]},
   {kind:"led",venue:"festival",sec:12,quad:[[41,40],[46,40],[46,57],[41,57]]},
   {kind:"led",venue:"festival",sec:15,quad:[[30,40],[36.5,40],[36.5,56],[30,56]]}]},
 "assets/scene/comp-001c-lobby-main.jpg":{focus:77,boards:[
   {kind:"poster",venue:"company",quad:[[72.5,30],[78.5,30],[78.5,42],[72.5,42]]},
   {kind:"poster",venue:"company",quad:[[72.5,43],[78.5,43],[78.5,52],[72.5,52]]}]},
 "assets/scene/city-007-celoria-cafe-street-day.jpg":{focus:55,boards:[
   {kind:"flag",venue:"street",quad:[[53,10],[58.3,10],[58.3,29],[53,29]]},
   {kind:"flag",venue:"street",quad:[[81.8,17],[84.6,17],[84.6,32],[81.8,32]]},
   {kind:"flag",venue:"street",quad:[[85.2,17],[88,17],[88,32],[85.2,32]]}]}
};
function promoTier(secId){
  if(secId==="ch00")return 0; /* fo-v2 序章=SE126 未出道，宣傳只播其他藝人 */
  /* 進度閘門：以玩家實際已讀為準，出道（讀完ch11）後才tier2公開曝光；
     章節本身再封頂，重讀早期章不提前出現出道宣傳 */
  var read=mainRead();
  var prog=read.indexOf("ch11")>=0?2:(read.indexOf("ch05")>=0?1:0);
  var m=/^ch(\d+)$/.exec(secId||"");
  if(m){var n=+m[1];var cap=n>=11?2:(n>=6?1:0);return Math.min(prog,cap);}
  return prog;
}
function promoPool(venue,tier,aspect){
  var list=PROMO.filter(function(p){
    if(p.tier>tier)return false;
    if(p.who==="astra"&&tier<2&&(venue==="street"||venue==="festival"||venue==="studio"))return false;
    return true;});
  if(aspect>1.35){var w=list.filter(function(p){return p.wide;});if(w.length>=2)list=w;}
  if(aspect<0.85){var t=list.filter(function(p){return !p.wide;});if(t.length>=3)list=t;}
  return list.map(function(p){return p.src;});
}
var bbTimers=[],bbResize=null,bbState={},bbBg=null; /* 看板狀態跨段保留：只依時間輪播，不因翻段重置/輪換 */
function bbStop(clear){bbTimers.forEach(clearTimeout);bbTimers=[];if(bbResize){window.removeEventListener("resize",bbResize);bbResize=null;}if(clear){bbState={};bbBg=null;}}
function quadMatrix(q,w,h){ /* 單位正方形->四邊形 homography, 回傳matrix3d */
  var x1=q[0][0],y1=q[0][1],x2=q[1][0],y2=q[1][1],x3=q[2][0],y3=q[2][1],x4=q[3][0],y4=q[3][1];
  var dx1=x2-x3,dx2=x4-x3,dx3=x1-x2+x3-x4,dy1=y2-y3,dy2=y4-y3,dy3=y1-y2+y3-y4;
  var den=dx1*dy2-dx2*dy1,g=0,hh=0;
  if(Math.abs(den)>1e-9){g=(dx3*dy2-dx2*dy3)/den;hh=(dx1*dy3-dx3*dy1)/den;}
  var a=x2-x1+g*x2,b=x4-x1+hh*x4,c=x1,d=y2-y1+g*y2,e=y4-y1+hh*y4,f=y1;
  return "matrix3d("+(a/w)+","+(d/w)+",0,"+(g/w)+","+(b/h)+","+(e/h)+",0,"+(hh/h)+",0,0,1,0,"+c+","+f+",0,1)";
}
function mountBoards(stage,bgSrc,secId,focusOverride,focusYOverride){
  if(bbBg!==bgSrc)bbStop(true); /* 同場景換段不重置輪播:狀態/timer跨render保留 */
  bbBg=bgSrc;
  var cfg=BOARDS[bgSrc]; if(!cfg)return;
  var bgImg=stage.querySelector(".snp-bg"); if(!bgImg)return;
  var boardFocus=(focusOverride!=null?focusOverride:cfg.focus);
  bgImg.style.objectPosition=boardFocus+"% "+(focusYOverride!=null?focusYOverride:38)+"%"; /* fixes-z 看板與取景 y 同步對齊 */
  var tier=promoTier(secId),reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  function layout(){
    var vw=stage.clientWidth,vh=stage.clientHeight,iw=bgImg.naturalWidth||1179,ih=bgImg.naturalHeight||664;
    var scale=Math.max(vw/iw,vh/ih),dw=iw*scale,dh=ih*scale;
    var ox=(vw-dw)*(boardFocus/100),oy=(vh-dh)*((focusYOverride!=null?focusYOverride:38)/100);
    stage.querySelectorAll(".snp-board").forEach(function(el){
      var q=cfg.boards[+el.dataset.bi].quad.map(function(p){return [ox+p[0]/100*dw,oy+p[1]/100*dh];});
      el.style.clipPath="polygon("+q.map(function(p){return p[0]+"px "+p[1]+"px";}).join(",")+")";
      var qw=Math.max(40,(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])+Math.hypot(q[2][0]-q[3][0],q[2][1]-q[3][1]))/2);
      var qh=Math.max(40,(Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])+Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]))/2);
      el.querySelectorAll("img").forEach(function(im){
        im.style.width=qw+"px";im.style.height=qh+"px";
        im.style.setProperty('transform',quadMatrix(q,qw,qh),'important');});
    });
  }
  cfg.boards.forEach(function(b,bi){
    var _qw=Math.abs(b.quad[1][0]-b.quad[0][0]),_qh=Math.abs(b.quad[3][1]-b.quad[0][1]);var _asp=_qw*1.78/Math.max(_qh,1);var pool=promoPool(b.venue,tier,_asp); if(!pool.length)return;
    var el=document.createElement("div");el.className="snp-board";el.dataset.kind=b.kind;el.dataset.bi=bi;
    var seed=(bi*3+new Date().getDate()+String(secId).split("").reduce(function(a,c){return a+c.charCodeAt(0);},0))%pool.length;
    var stateKey=bgSrc+"|"+secId+"|"+bi;
    var saved=bbState[stateKey];
    var cur=(saved&&pool.indexOf(saved.cur)>=0)?saved.cur:pool[seed%pool.length];
    if(saved&&b.kind==="led"&&Date.now()-saved.at>(b.sec||10)*1000){
      var rest=pool.filter(function(x){return x!==cur;});
      if(rest.length)cur=rest[(seed+Math.floor((Date.now()-saved.at)/((b.sec||10)*1000)))%rest.length];
    }
    bbState[stateKey]={cur:cur,at:(saved&&saved.cur===cur)?saved.at:Date.now()};
    el.innerHTML='<img alt="" src="'+cur+'"><img alt="" style="opacity:0">';if(_asp>2.2)el.classList.add("contain");
    stage.insertBefore(el,stage.querySelector(".snp-shade"));
    if(b.kind!=="led"||reduced)return; /* 紙本/旗幟/減少動態:固定 */
    var bag=pool.filter(function(p){return p!==cur;}),front=0;
    function tick(){
      if(!document.body.contains(el))return;
      if(document.hidden){bbTimers.push(setTimeout(tick,2000));return;}
      if(!bag.length)bag=pool.filter(function(p){return p!==cur;});
      var nxt=bag.splice(Math.floor(Math.random()*bag.length),1)[0];
      var imgs=el.querySelectorAll("img"),back=imgs[1-front];
      var pre=new Image();pre.onload=function(){
        back.src=nxt;back.style.opacity="1";imgs[front].style.opacity="0";
        front=1-front;cur=nxt;bbState[stateKey]={cur:cur,at:Date.now()};};
      pre.src=nxt;
      bbTimers.push(setTimeout(tick,Math.min(15,Math.max(8,b.sec+Math.random()*2-1))*1000));
    }
    bbTimers.push(setTimeout(tick,Math.min(15,b.sec+bi*1.5)*1000));
  });
  if(bgImg.complete&&bgImg.naturalWidth)layout();else bgImg.addEventListener("load",layout);
  bbResize=layout;window.addEventListener("resize",layout);
  layout();
}
/* 旁白範圍：剝除台詞引言與選項標記，台詞提及地點不切場 */
function narrationScope(text){
  return String(text||"")
    .replace(/[「『][^」』]*[」』]/g,"")
    .replace(/（選[A-D]）/g,"")
    .replace(/【[^】]*】/g,"");
}
/* 地點出現是否只是提及：回憶/習慣/否定/未來行程/比喻/分工清單/
   凝視方向/從屬子句，都不是人現在所在的地方 */
function placeMentionOnly(scope,at,matchText){
  var sentStart=Math.max(scope.lastIndexOf("。",at),scope.lastIndexOf("！",at),
    scope.lastIndexOf("？",at),scope.lastIndexOf("\n",at))+1;
  var sentEnd=scope.length;
  ["。","！","？","\n"].forEach(function(p){
    var i=scope.indexOf(p,at); if(i>=0&&i<sentEnd)sentEnd=i;});
  var sentence=scope.slice(sentStart,sentEnd);
  var before=scope.slice(sentStart,at);
  var after=scope.slice(at+matchText.length,sentEnd);
  if((sentence.match(/負責/g)||[]).length>=2)return true; /* 分工清單不是現在位置 */
  if(/(群組裡傳|群組裡發|傳了[^。]{0,20}照片|發了[^。]{0,20}照片|看著訊息|訊息裡)/.test(sentence))return true; /* fixes-u：群組傳投籃機分數照片/看著訊息，地點是訊息內容不是人所在處 */
  if(/我不知道/.test(before))return true; /* fixes-u：我不知道投籃機前的那句話=未在場的回溯提及 */
  if(/總比[^。]{0,20}$/.test(before))return true; /* fixes-v：總比悶在宿舍裡滑手機=假設比較，地點不是當下位置 */
  if(/(明天起|從明天起|明天開始|今晚[^。]{0,20}明天)/.test(before))return true; /* fixes-t：ch04「明天起，宿舍…都在等著」是未來清單，當下仍在餐廳 */
  if(/、/.test(sentence)&&/(話題|有沒有|能不能|重新排|排過|之間過去|清單)/.test(sentence))return true; /* 話題/排程清單 */
  if(/^那(晚|天|夜)/.test(after))return true; /* 酒吧那晚之後=回憶提及 */
  if(/^(數據|組|師|版本|構想|想法|動線|服|監督|設計|時段|回覆|預算|批准|收發室|臨時|安排|不直接|走流程|段落|經驗)/.test(after))return true; /* 後台數據/化妝組/舞台構想/公司回覆 */
  if(/^(的燈(是)?暗|的冰|的袋子)/.test(after))return true; /* 辦公室燈暗著看/便利商店的冰 */
  /* 20270101ai 便利商店黏住修正：路過看見/話題提及/拎著袋子不是
     人在店裡，不切場；真進店（門口坐下/走進/櫃台結帳）才切，
     且同段後續地點（河邊長椅）不被先出現的便利商店壓過。 */
  if(/便利商店/.test(matchText)&&
     /(有沒有|看見一家|路過|經過|拎著|提著)/.test(before)&&
     !/(門口|走進|進去|櫃台|結帳|店裡)/.test(after))return true;
  if(/便利商店/.test(matchText)&&/(有沒有|話題|清單)/.test(sentence))return true;
  if(/^的路上/.test(after))return true; /* 回公司的路上還沒到 */
  if(/(幾年前|多年前|去年|前年)/.test(before))return true;
  if(/(照片裡|相機裡|回到眼前|浮現在眼前)/.test(sentence))return true;
  if(/那(間|家|座)$/.test(before)&&/(承諾|回憶|想起|記得|忽然)/.test(scope.slice(at,at+40)))return true; /* 那間酒吧和那句承諾 */
  if(/(早上在|昨天在|剛才在)$/.test(before))return true;
  if(/公司門口有車/.test(sentence))return true;
  if(/(要|懂|想|在想|調整|給了他們|熟悉的)$/.test(before)&&/舞台/.test(matchText))return true; /* 要舞台/懂舞台=概念 */
  if(/(給|送)$/.test(before)&&/^(聽|看|走流程)/.test(after))return true; /* 放給公司聽 */
  if(/從$/.test(before)&&/^回來/.test(after))return true; /* 從練習室回來=已離開 */
  if(/公開|放出|帳號/.test(sentence)&&/形象照/.test(matchText))return true;
  if(/試穿|服裝|化妝|造型師|耳返|領口/.test(scope.slice(Math.max(0,at-40),at+20))&&/鏡子前/.test(matchText))return true;
  if(/^裡[^。]{0,14}(會慢慢|會變多|將)/.test(after))return true; /* 展示櫃裡的獎盃會變多=未來 */
  if(/(如|像|得像|像在|如在|像開)$/.test(before))return true; /* 筆直如會議室/像開記者會 */
  if(/^(裡|中|內)[^。]{0,16}(過|反覆)/.test(after))return true; /* 練習室裡跳過的編舞 */
  if(/腦中|腦海|記憶裡/.test(after))return true;
  if(/^的方向/.test(after))return true; /* 看了一眼舞台的方向 */
  if(/^的(練習生|藝人|員工|家|人)/.test(after))return true; /* 公司的練習生/宿舍的家 */
  if(/(走出|離開)$/.test(before)&&/^的時候/.test(after)&&
     /心裡|回想|想起|覺得|踏實/.test(sentence))return true;
  var beforeClean=before.replace(/沒想到|沒辦法|不過|不只|不僅|不小心/g,"");
  if(/(沒有|沒|不|別|不要|未)[^，。]{0,6}$/.test(beforeClean))return true; /* 沒有回後台/不要跑去後台 */
  if(/(要去|準備去|打算去|想去)[^，。]{0,4}$/.test(before))return true;
  if(/(明天|下次|打算|計劃|預定)[^，。]{0,8}$/.test(before)||/(行程：|行程:)/.test(before))return true; /* 明天要去X/行程清單；明天的通告單不是 */
  if(/(縮小成|像一間|像個|彷彿在|好像在|像在|得像)/.test(before))return true; /* 比喻 */
  if(/(回憶|想起|記得|以前|平常|曾經|那時候|當時|照片裡|夢裡|聽說|據說|傳聞|新聞|海報|看板|螢幕|影片|錄影|監看)/.test(before)&&
     !/(現在|今天|此刻)[^。]{0,14}(走進|來到|回到|抵達|坐在|站在|走上台)/.test(before))return true;
  return false;
}
function sceneCandidate(secId,text,prev,idx,ignoreCg){
  text=String(text||"");
  if(!ignoreCg){
    for(var j=0;j<CG_RULES.length;j++){var r=CG_RULES[j];
      if((!r[0]||r[0]===secId)&&(idx==null||(idx>=r[1]&&idx<=r[2]))&&
         (!r[3]||r[3].test(text)))return{bg:r[4],strength:"cg",keyword:"cg-rule"};}
  }
  /* 回憶閃回樂團時期：回到數年前+樂團/未關緊的門，場景回到 Livehouse */
  if(/回到[^。]{0,14}年前|記憶[^。]{0,10}往回走/.test(text)&&
     /樂團|沒有關緊的門/.test(text))
    return{bg:"assets/scene/scene-004-livehouse.jpg",strength:"flashback",keyword:"flashback-band"};
  var scope=narrationScope(text).slice(0,260);
  var best=null;
  SCENES.forEach(function(rule,order){
    var re=new RegExp(rule[0].source,"g"),m;
    while((m=re.exec(scope))){
      if(m[0]&&!placeMentionOnly(scope,m.index,m[0])){
        var bg=rule[1];
        /* 街道類素材是白天圖：夜間街道改城市夜景，不用白天圖演夜市 */
        if(bg==="assets/scene/city-007-celoria-cafe-street-day.jpg"&&
           /夜市|夜色|街燈|晚上|深夜/.test(scope.slice(Math.max(0,m.index-20),m.index+30)))
          bg="assets/scene/city-002c-celoria-skyline-night.jpg";
        /* 地點提及後隨即推門/走進該處：該地點是本段落點，
           優先於更早路過的走廊/門口等過渡空間 */
        var entryBoost=/(推門|走進|來到|回到|進入|進到|推開門)/.test(
          scope.slice(m.index+m[0].length,m.index+m[0].length+45))?1:0;
        var tierAdj=rule[2];
        /* 便利商店是過渡地點：同段後面出現河邊/長椅/車上/宿舍等
           落點時降級，讓落點勝出，不整段黏在櫃台圖。 */
        if(/convenience/.test(bg)&&/(河邊|長椅|車上|車裡|回到宿舍|宿舍門口|海邊公路)/.test(scope.slice(m.index+m[0].length)))tierAdj=1;
        var cand={bg:bg,tier:tierAdj+entryBoost,index:m.index,len:m[0].length,order:order,
          keyword:m[0],strength:rule[2]>=2?"place":"weak"};
        if(!best||cand.tier>best.tier||
           (cand.tier===best.tier&&(cand.index<best.index||
            (cand.index===best.index&&(cand.len>best.len||
             (cand.len===best.len&&cand.order<best.order))))))best=cand;
        break; /* 每條規則只取第一個有效出現 */
      }
      if(!m[0])re.lastIndex++;
    }
  });
  if(best){
    /* 泛稱地點依上下文歸屬：酒店裡的餐廳不是宿舍餐廳，
       白予澈家的客廳不是宿舍客廳，宿舍辦公室不跳公司辦公室 */
    if(best.keyword==="餐廳"&&prev&&prev.indexOf("hotel-")>=0)
      best.bg="assets/scene/hotel-022-modern-business-private-dining-night.jpg";
    if(best.keyword==="客廳"&&prev==="assets/scene/scene-005-baiyuche-living.jpg")
      best.bg=prev;
    if(best.keyword==="辦公室"&&prev&&
       /dorm-010|comp-004|scene-006/.test(prev))best.bg=prev;
    if(/^(玄關|樓梯|樓梯口|走廊)$/.test(best.keyword)&&prev&&
       prev.indexOf("dorm-")<0&&!/宿舍/.test(scope))
      return{bg:prev,strength:"fallback",keyword:""};
    best.bg=sceneVariant(best.bg,scope,prev);
    return best;
  }
  return{bg:(prev&&prev.indexOf("assets/cg/")!==0?prev:null)||
    (CH_BG[secId]&&CH_BG[secId].indexOf("assets/cg/")!==0?CH_BG[secId]:null)||
    "assets/ui/ui-bg-stage-portrait.jpg",strength:"fallback",keyword:""};
}
/* fixes-s 場景多樣性：同一地點已有時段/子空間變體素材時，
   依正文時段詞（清晨/白天/黃昏/夜晚）或子空間詞（鋼琴/電梯/
   觀眾席/排練）選變體，不隨機輪換、不破壞同場景連續性：
   無新時段證據且 prev 是同地點變體時保留 prev。客廳/廚房
   無變體素材，長對話停留同圖是連續性正確結果，不硬換。 */
var SCENE_VARIANTS={
 "assets/scene/comp-006-dance-practice.jpg":{day:"assets/scene/comp-006b-dance-practice-day.jpg",dusk:"assets/scene/comp-006c-dance-practice-dusk.jpg"},
 "assets/scene/comp-002-management-office.jpg":{day:"assets/scene/comp-002b-management-office-day.jpg"},
 "assets/scene/comp-008b-backstage-makeup-lounge.jpg":{day:"assets/scene/comp-009b-studio-day.jpg"},
 "assets/scene/comp-004-chair-office.jpg":{day:"assets/scene/comp-004c-chair-office-day.jpg",dusk:"assets/scene/comp-004b-chair-office-dusk.jpg"},
 "assets/scene/comp-001c-lobby-main.jpg":{day:"assets/scene/comp-001b-lobby-day.jpg"},
 "assets/scene/scene-006-shenluheng-office.jpg":{dusk:"assets/scene/scene-006c-shenluheng-office-sunset.jpg",night:"assets/scene/scene-006d-shenluheng-office-night.jpg"},
 "assets/scene/scene-005-baiyuche-living.jpg":{piano:"assets/scene/scene-005b-baiyuche-piano-living.jpg",pianoNight:"assets/scene/scene-005c-baiyuche-piano-night.jpg",garden:"assets/scene/scene-005d-baiyuche-garden-living.jpg",tea:"assets/scene/scene-005h-bai-private-tea-room.jpg"},
 "assets/scene/scene-004-livehouse.jpg":{audience:"assets/scene/scene-004d-livehouse-audience.jpg",rehearsal:"assets/scene/scene-004c-livehouse-rehearsal.jpg",show:"assets/scene/scene-004b-livehouse-show.jpg"},
 "assets/scene/hotel-002-jarden-lobby-main.jpg":{reception:"assets/scene/hotel-002b-jarden-lobby-reception.jpg",elevator:"assets/scene/hotel-002c-jarden-lobby-elevator.jpg",lounge:"assets/scene/hotel-002d-jarden-lobby-lounge.jpg"},
 "assets/scene/dorm-011-manager-suite-night.jpg":{day:"assets/scene/dorm-011b-manager-suite-morning.jpg"},
 "assets/scene/comp-005-recording-studio.jpg":{composing:"assets/scene/comp-005b-composing-studio.jpg",mixing:"assets/scene/comp-005c-mixing-studio.jpg"}
};
function sceneVariant(bg,text,prev){
  var map=SCENE_VARIANTS[bg]; if(!map)return bg;
  var t=String(text||"").slice(0,220),key="";
  if(/鋼琴/.test(t))key=/夜|深夜|晚上/.test(t)?"pianoNight":"piano";
  else if(/花園|庭院|院子/.test(t))key="garden";
  else if(/茶室|品茶|茶具/.test(t))key="tea";
  else if(/觀眾席|台下|觀眾/.test(t))key="audience";
  else if(/排練|彩排|練團/.test(t))key="rehearsal";
  else if(/演出|表演|開唱/.test(t))key="show";
  else if(/電梯/.test(t))key="elevator";
  else if(/前台|櫃檯|接待/.test(t))key="reception";
  else if(/休息區|沙發區/.test(t))key="lounge";
  else if(/作曲|編曲桌|寫歌/.test(t))key="composing";
  else if(/混音/.test(t))key="mixing";
  else if(/黃昏|傍晚|夕陽|日落/.test(t))key="dusk";
  else if(/清晨|早上|上午|白天|午後|中午|陽光/.test(t))key="day";
  else if(/深夜|夜晚|晚上|夜色|夜裡/.test(t))key="night";
  if(key&&map[key])return map[key];
  /* 無新證據：同地點變體延續，不跳回基準圖造成閃爍 */
  if(prev&&Object.keys(map).some(function(k){return map[k]===prev;}))return prev;
  return bg;
}
function sceneFor(secId,text,prev,idx){
  return sceneCandidate(secId,text,prev,idx,false).bg;
}
/* fixes-t 客廳多樣性（386 頁）：無客廳變體素材時不硬換圖，
   依正文子空間詞移動同一張橫圖的取景焦點（cover 裁切窗）：
   電視/轉播→電視牆(94,動態看板同時入畫)、沙發/抱枕→沙發區(32)、
   落地窗→窗邊(14)、樓梯/玄關→樓梯口(76)、展示櫃→櫃牆(68)；
   無新證據延續上一焦點不跳鏡。舊版看板 focus94 寫死，客廳
   永遠只看得到右側電視牆、沙發被裁掉。廚房/音樂室同理。 */
function focalEvidence(bg,text){
  var xy=focalEvidenceXY(bg,text);
  return xy?xy[0]:null;
}
/* fixes-z 客廳取景多樣性：同一基準圖依正文子空間同時移動
   cover 裁切窗的 x/y（窗邊光源偏上、沙發茶几偏下、電視牆
   居中、樓梯展示櫃偏上），不新增不存在素材、不為換圖換圖；
   無新證據延續上一取景不跳鏡。回傳 [x%,y%]。 */
function focalEvidenceXY(bg,text){
  var t=String(text||"");
  if(!bg)return null;
  if(bg.indexOf("dorm-003")>=0){
    if(/電視|轉播|晚會|看節目/.test(t))return [94,40];
    if(/落地窗|窗邊|窗外/.test(t))return [14,28];
    if(/展示櫃|獎盃|獎牌/.test(t))return [68,34];
    if(/樓梯|玄關|門口|推門|進門/.test(t))return [76,32];
    if(/吊燈|天花板/.test(t))return [50,20];
    if(/茶几|地毯|圓凳|花瓶/.test(t))return [42,50];
    if(/沙發|抱枕|窩在|躺在|癱在/.test(t))return [32,48];
    return null;
  }
  if(bg.indexOf("dorm-004")>=0){
    if(/冰箱|流理台|洗碗|做飯|下廚/.test(t))return [82,42];
    if(/餐桌|吃飯|晚餐|早餐|宵夜/.test(t))return [45,48];
    if(/落地窗|窗邊/.test(t))return [14,30];
    return null;
  }
  if(bg.indexOf("dorm-012")>=0){
    if(/鋼琴|吉他|樂器/.test(t))return [78,40];
    if(/螢幕|混音|音軌|耳機/.test(t))return [45,38];
    if(/沙發/.test(t))return [20,48];
    return null;
  }
  return null;
}
function focalDefault(bg){
  if(bg&&(bg.indexOf("dorm-003")>=0||bg.indexOf("dorm-004")>=0||
     bg.indexOf("dorm-012")>=0))return 50;
  return null;
}
function playerName(){
  try{var sv=JSON.parse(localStorage.getItem(F.SAVE_KEY)||"{}");
    return sv&&sv.player?String(sv.player.name||"").trim():"";}catch(e){return"";}
}
function playerStage(){
  try{var sv=JSON.parse(localStorage.getItem(F.SAVE_KEY)||"{}");
    return sv&&sv.player?String(sv.player.stageName||sv.player.artName||"").trim():"";}catch(e){return"";}
}
function fillName(t){
  var n=playerName()||"你",st=playerStage()||n;
  return String(t).split("{名字}").join(n).split("{藝名}").join(st)
    .split("顧"+n).join(n);
}
function reader(){
  /* 跨帳號不串檔：只讀目前玩家自己的 reader 鍵，不再挑全域最新 */
  try{var v=JSON.parse(localStorage.getItem(F.readerKeyFor(playerName()))||"null");
    if(v&&typeof v==="object")return v;}catch(e){}
  return {choices:{},sideRead:{}};
}
function mainRead(){
  /* owner驗證：統一進度legacyView已做owner/sourceOwners隔離，優先用它；
     鏡像鍵帶他人owner時絕不回傳（跨帳號不串進度/解鎖/tier） */
  if(window.AstraStoryProgress){try{var v=window.AstraStoryProgress.legacyView(localStorage);
    if(v&&Array.isArray(v.read))return v.read;}catch(e){}}
  try{var p=JSON.parse(localStorage.getItem("astra-storynew-progress-v1")||"{}");
    if(p&&Array.isArray(p.read)){
      var own=F.playerKeyFor(playerName());
      if(p.owner&&p.owner!==own&&p.owner!=="guest")return [];
      return p.read;}}catch(e){}
  return [];
}
function posKey(){return POS_KEY+":"+F.playerKeyFor(playerName());}
function cleanIdx(v,max){
  var n=typeof v==="object"&&v?Number(v.idx):Number(v);
  if(!isFinite(n)||n<0)return 0;
  n=Math.floor(n);
  return max!=null?Math.min(n,Math.max(max,0)):n;
}
function pos(){
  var raw=null;
  try{raw=JSON.parse(localStorage.getItem(posKey())||"null");}catch(e){}
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return{};
  var out={};
  Object.keys(raw).forEach(function(k){
    if(k==="last"){if(typeof raw[k]==="string")out.last=raw[k];return;}
    var v=raw[k];
    out[k]={idx:cleanIdx(v),max:Math.max(cleanIdx(v),
      cleanIdx(typeof v==="object"&&v?v.max:0))};
  });
  return out;
}
function posOf(p,id){var v=p&&p[id];return v?cleanIdx(v):0;}
function posMax(p,id){var v=p&&p[id];
  return v?Math.max(cleanIdx(v),cleanIdx(v.max)):0;}
/* 回顧狀態只留於這個播放器 session，離開或切換章節即丟棄。 */
var replayState=null;
function replaying(id){
  return !!(replayState&&replayState.owner===F.playerKeyFor(playerName())&&replayState.id===id);
}
function savePos(secId,idx){
  if(replaying(secId))return;
  idx=cleanIdx(idx);
  var p=pos(),prev=p[secId]||{idx:0,max:0};
  p[secId]={idx:idx,max:Math.max(prev.max||0,idx)};p.last=secId;
  try{localStorage.setItem(posKey(),JSON.stringify(p));}catch(e){}
}
function titleOf(sec){var h=sec.querySelector("h2");return h?h.textContent.trim():sec.id;}
function secUnavailable(sec){
  /* fixes-s：gate 佔位/錯誤 section 不是已解鎖正文。舊版只看
     本機已讀，錯誤時標題「🔒 故事尚未展開」+「✓ 已讀完」同列
     自相矛盾且無錯誤文字。佔位一律不可開、標題遮罩。 */
  return !sec||!!(sec.dataset&&(sec.dataset.snGatePlaceholder||
    sec.dataset.snGateError))||/^🔒/.test(titleOf(sec));
}
function secError(sec){
  return !!(sec&&sec.dataset&&sec.dataset.snGateError);
}
/* fixes-y 戀愛資格接線：比照 storynew-flow sideCtxNow 經硬化
   讀取（owner/at/型別消毒）組 romanceEligible；後端同批前
   無快取/不合格 fail-closed 仍鎖，不單獨部署宣稱可用。
   fixes-z：雙鍵對映與 maxAge 單一常數皆在 flow sideCtx 內
   處理，player 不另傳天數、不另判鍵名，三處呼叫一致。 */
function sideCtx(){
  var ctx=F.sideCtx?F.sideCtx(localStorage):{romanceEligible:{}};
  ctx.affinity=F.affinityFromSave(localStorage);
  return ctx;
}
function isOpen(id){
  if(secUnavailable(document.getElementById(id)))return false;
  var read=mainRead(),st=reader();
  if(F.CHAPTERS.indexOf(id)>=0)return read.indexOf(id)>=0||F.chapterUnlocked(id,read);
  if(F.SIDES.indexOf(id)>=0)return !!(st.sideRead&&st.sideRead[id])||F.sideUnlocked(id,read,st.sideRead||{},sideCtx());
  return false;
}
var SPEAKER_FIX={}; /* fo-v2：舊序章前綴定版移除，說話者走 data-speaker */
function segments(sec){
  var st=reader();
  if(replaying(sec.id))st.choices=replayState.choices;
  var out=[],bg=CH_BG[sec.id]||null,lastSpeaker="",
    recentSpeakers=[],lastNonEmptyPresent=[],lastExprs={},
    prevChunkSpeaker="",prevChunkExpr="",exprCarryUsed=true,pendingExprs={},prevFocusY=null;
  var SB=window.AstraStoryboard,presence=SB?SB.newPresence():null,prevBg=bg,nodeIdx=0,prevTod="",prevFocus=null,prevFocusBg="";
  var lastScene=(bg&&bg.indexOf("assets/cg/")!==0)?bg:"assets/ui/ui-bg-stage-portrait.jpg";
  var musicAnchors=F.anchorsFor?F.anchorsFor(sec.id):[],musicAnchor=-1;
  var kids=[].slice.call(sec.children);
  /* fo-v2 序章場景依小節定版（h3 標籤）：租屋/ livehouse 演出/
     後台休息室，不靠關鍵詞猜、不冒用宿舍。後台 interim 用樂團
     練習室（有沙發/樂器）而非化妝間，待生成 livehouse 後台圖。 */
  var CH00_SCENES={"00-01":RENTAL_BG,"00-02":RENTAL_BG,
    "00-03":"assets/scene/scene-004b-livehouse-show.jpg",
    "00-04":"assets/scene/comp-011-band-rehearsal.jpg",
    "00-05":"assets/scene/comp-011-band-rehearsal.jpg",
    "00-06":RENTAL_BG};
  var ch00Bg=sec.id==="ch00"?RENTAL_BG:null;
  /* 交錯選項（duo02/04/06）：同gid選項被分支旁白隔開。
     預掃：首末wrap之間的無標註段落=前一選項的分支反應，
     未選不顯示、選了才接在合併選項之後，不提前劇透。 */
  var wraps={};
  kids.forEach(function(el,i){if(el.classList&&el.classList.contains("sn-choices")){
    var g=el.dataset.choiceGroup;(wraps[g]=wraps[g]||[]).push(i);}});
  var implied={};
  Object.keys(wraps).forEach(function(g){var idxs=wraps[g];if(idxs.length<2)return;
    var lastKey=null;
    for(var i=idxs[0];i<=idxs[idxs.length-1];i++){var el=kids[i];
      if(el.classList&&el.classList.contains("sn-choices")){
        var bs=el.querySelectorAll(".sn-choice-btn");
        if(bs.length)lastKey=bs[bs.length-1].dataset.choiceKey;}
      else if(el.tagName==="P"&&lastKey&&!(el.dataset&&el.dataset.snBranch))
        implied[i]=g+":"+lastKey;}});
  kids.forEach(function(el,elIdx){ if(el.tagName==="P")nodeIdx++;
    if(el.tagName==="H3"&&sec.id==="ch00"){
      var _m=/^(00-0\d)/.exec((el.textContent||"").trim());
      if(_m&&CH00_SCENES[_m[1]]){ch00Bg=CH00_SCENES[_m[1]];
        bg=ch00Bg;lastScene=ch00Bg;}}
    if(el.tagName==="H2"||el.tagName==="H3"||
       el.classList.contains("sn-done-bar")||
       el.classList.contains("sn-branch-hint")||
       el.classList.contains("sn-seg-note")||
       el.classList.contains("sn-lock-note")||
       el.classList.contains("sn-reveal-bar")||
       el.classList.contains("meta")||el.classList.contains("scene")||
       el.classList.contains("music")||el.classList.contains("bg")||
       el.classList.contains("archive")|| /* 演出/meta標記不顯示給玩家 */
       el.classList.contains("sn-seg-hidden"))return; /* 分段門檻後段（含選項）不進播放器 */
    if(el.classList.contains("sn-choices")){
      /* 嵌套選項必須跟隨當前分支；回顧用自己的選擇 map。 */
      var guard=/^(.+):([A-D](?:,[A-D])*)$/.exec(el.dataset.snBranch||"");
      if(guard){
        var parent=st.choices&&st.choices[guard[1]];
        if(!parent||guard[2].split(",").indexOf(parent.key)<0)return;
      }
      var gid=el.dataset.choiceGroup;
      var opts=[].slice.call(el.querySelectorAll(".sn-choice-btn")).map(function(b){
        return {key:b.dataset.choiceKey,text:b.textContent.trim(),btn:b};});
      if(opts.length){
        /* 交錯選項合併：同gid不論隔幾段旁白都併回第一組一次呈現 */
        var prev=null;
        for(var ci=0;ci<out.length;ci++)
          if(out[ci].type==="choice"&&out[ci].gid===gid)prev=out[ci];
        if(prev){
          opts.forEach(function(o){
            if(!prev.opts.some(function(x){return x.key===o.key;}))
              prev.opts.push(o);});
          prev.opts.sort(function(a,b){return a.key<b.key?-1:1;});
        }else{var choicePresent=(presence&&presence.present.length)?
            presence.present.slice():lastNonEmptyPresent.slice();
          out.push({type:"choice",gid:gid,opts:opts,bg:bg,semBg:lastScene,tod:prevTod,focus:(prevFocus!=null?prevFocus:focalDefault(bg)),focusY:prevFocusY, /* fixes-v 選項頁時段光影延續，不回 none */
          present:choicePresent,exprs:Object.assign({},lastExprs),
          cast:(SB&&bg&&bg.indexOf("assets/cg/")!==0)?SB.castFor(choicePresent,"",bg,false):[],
          musicAnchor:musicAnchor,
          prompt:(function(){for(var pi=out.length-1;pi>=0;pi--)
            if(out[pi].type!=="choice"&&out[pi].text)return out[pi].text;return"";})()});}
      }
      return;
    }
    if(el.tagName!=="P")return;
    var br=(el.dataset&&el.dataset.snBranch)||implied[elIdx];
    if(!br&&el.classList&&el.classList.contains("sn-branch")&&
       el.dataset&&el.dataset.branchKey){
      /* 舊 DOM 備援：sn-branch 只有 branchKey 時，gid 取前一組選項 */
      for(var bi=elIdx-1;bi>=0;bi--)
        if(kids[bi].classList&&kids[bi].classList.contains("sn-choices")){
          br=kids[bi].dataset.choiceGroup+":"+el.dataset.branchKey;break;}
    }
    if(br){var m=/^(.+):([A-D](?:,[A-D])*)$/.exec(br);
      if(m){var sel=st.choices&&st.choices[m[1]];
        if(!sel||m[2].split(",").indexOf(sel.key)<0)return;}}
    var text=fillName((el.textContent||"").trim()); if(!text)return;
    if(/^(?:【)?(?:scene|meta|music|bg|archive)[:：]/i.test(text))return;
    if(/^-{3,}$/.test(text)||/^\*\*選項[^*]*\*\*$/.test(text))return;
    text=text.replace(/\*\*/g,"").replace(/\ufffd+/g,""); if(!text.trim())return;
    /* 音樂錨點：段落正文命中錨點子字串起，後續頁面播該錨點的歌
       （分支隱藏段已在上方 return，未選分支的錨點不觸發）。 */
    musicAnchors.forEach(function(a,ai){
      if(text.indexOf(a.match)>=0&&ai>musicAnchor)musicAnchor=ai;});
    var kind="narration",speaker="";
    var b=el.querySelector("b");
    var ALLSP=NAMES.concat(["酒保","服務人員","董事長","經紀人"]);
    function namedSpeaker(t){
      /* 「名字……：「」或「名字說/問/笑…」才認定說話者，
         不再用旁白第一個被提及者亂歸屬名牌 */
      var found="",at=1e9;
      ALLSP.forEach(function(n){
        var re=new RegExp(n+"[^「『。！？]{0,14}(?:說|問|笑|喊|低聲|開口|接話|補了一句|回答|嘟囔|哼了一聲)?[：:]?\\s*[「『]");
        var m=re.exec(t);
        if(m&&m.index<at){at=m.index;found=n;}
      });
      return found;
    }
    /* 名牌定版優先：SPEAKER_FIX/專段定版勝過 lastSpeaker 與
       namedSpeaker 推測（round6複驗：ch00五段曾被上一位說話者蓋掉） */
    var fixSpeaker="";
    Object.keys(SPEAKER_FIX).forEach(function(k){
      if(text.indexOf(k.split("|")[1])===0&&k.split("|")[0]===sec.id)
        fixSpeaker=SPEAKER_FIX[k];});
    if(!fixSpeaker&&sec.id==="ch03"&&text.indexOf("「四人男團。」我說")===0)
      fixSpeaker=playerName()||"你";
    if(!fixSpeaker&&sec.id==="side.duo05"&&text.indexOf("「還沒走？」白予澈")===0)
      fixSpeaker="白予澈";
    /* 逐句綁定（2027-01-01 蓮指令）：段落 data-speaker 是權威
       說話者ID/名稱綁定，勝過粗體名牌、SPEAKER_FIX 前綴表與
       上一位沿用；無綁定段落不得預設陸燼。SPEAKER_FIX 只作
       DB 舊 html（無 data-speaker）備援。 */
    var boundSpeaker=(el.dataset&&el.dataset.speaker)||"";
    if(boundSpeaker)fixSpeaker=boundSpeaker==="你"?(playerName()||"你"):boundSpeaker;
    if(el.classList.contains("mono")){kind="inner";
      text=text.replace(/^獨白[：:]\s*/,"")
        .replace(/^<b>獨白<\/b>[：:]?\s*/,"");}
    else if(b&&b.textContent.trim().length<=10){
      speaker=fillName(b.textContent.trim().replace(/[：:]$/,""));
      kind=speaker==="獨白"?"inner":"dialogue";
      text=text.slice(fillName(b.textContent).length).replace(/^[：:]\s*/,"");
      if(kind==="inner")speaker="";
      if(speaker.indexOf("顧")===0&&playerName())speaker=playerName();
    }else if(fixSpeaker){
      kind="dialogue";speaker=fixSpeaker;
    }else if(/^[「『][^」』]*[」』]\s*我(說|問|笑|喊)/.test(text)){
      kind="dialogue";speaker=playerName()||"你";
    }else if(/^[「『]/.test(text)&&namedSpeaker(text)){
      kind="dialogue";speaker=namedSpeaker(text);
    }else if(/^[「『]/.test(text)){
      kind="dialogue";speaker=lastSpeaker;
    }else if(/[「『]/.test(text)&&namedSpeaker(text)){
      kind="dialogue";speaker=namedSpeaker(text);
    }else if(/^[（(][^）)]{0,30}[）)]\s*[「『]/.test(text)){
      kind="dialogue";speaker=lastSpeaker;
    }
    /* ch01 原稿對話無引號無名牌（陸燼/玩家交替），依段序定版歸屬，避免整章吞成旁白 */
    if(sec.id==="ch01"&&kind==="narration"){var _c1={9:"樂團成員",14:"陸燼",15:"你",16:"陸燼",17:"你",18:"陸燼",21:"你",22:"陸燼",28:"陸燼",29:"你",31:"陸燼",32:"你",34:"陸燼",35:"你",38:"陸燼",39:"你",40:"陸燼",41:"你",43:"你",44:"陸燼",45:"你",47:"你",48:"陸燼",50:"你",51:"陸燼",54:"你",55:"陸燼",56:"你",57:"陸燼",58:"你",60:"陸燼",61:"你",62:"陸燼",65:"酒保",66:"陸燼",67:"你",68:"酒保",70:"你",71:"陸燼",72:"你",74:"陸燼",75:"你",76:"陸燼",79:"你",80:"陸燼",81:"你",82:"陸燼",85:"陸燼",90:"陸燼",93:"陸燼",94:"你",95:"陸燼",97:"你",98:"陸燼",99:"陸燼",103:"陸燼",104:"你",106:"陸燼",111:"你",113:"陸燼",114:"你",125:"白予澈"}[nodeIdx];
      if(_c1){kind="dialogue";speaker=_c1==="你"?(playerName()||"你"):_c1;}}
    /* 說話者歸屬（fixes-r）：段落提示（namedSpeaker 掃到的人）
       不是整段權威；只有粗體名牌/SPEAKER_FIX 定版才 authoritative。
       其餘交 splitTurns 依歸屬子句/代詞回指/兩人輪替逐引言判定，
       上一位說話者與在場名單由播放器跨段傳入。 */
    var authoritative=!!(fixSpeaker||(b&&b.textContent.trim().length<=10&&speaker));
    var prevSpeaker=lastSpeaker;
    var turns=SB&&SB.splitTurns?SB.splitTurns(text,speaker,{
      authoritative:authoritative,prevSpeaker:prevSpeaker,
      present:presence?presence.present.slice():[],
      recentSpeakers:recentSpeakers.slice()})
      :[{speaker:speaker,text:text}];
    var turnSpeakers=turns.map(function(t){return t.speaker;})
      .filter(function(n){return MEMBERS.indexOf(n)>=0;});
    if(turnSpeakers.length){
      lastSpeaker=turnSpeakers[turnSpeakers.length-1];
      turnSpeakers.forEach(function(n){
        recentSpeakers=recentSpeakers.filter(function(x){return x!==n;});
        recentSpeakers.push(n);});
      recentSpeakers=recentSpeakers.slice(-3);
    }else if(speaker&&MEMBERS.indexOf(speaker)>=0)lastSpeaker=speaker;
    turns.forEach(function(turn){
      var tsp=turn.speaker==="我"?(playerName()||"你"):turn.speaker;
      var tkind=tsp?"dialogue":(kind==="inner"?"inner":"narration");
      var chunks=SB?SB.paginate(turn.text,tkind):[turn.text];
      chunks.forEach(function(ck){
        /* 純台詞（無引號原稿對話）與獨白提及地點不切場；
           獨白只有「我坐在/站在某處」的當下位置敘述才算證據 */
        var sceneText=ck;
        if(tkind==="dialogue"&&!/[「『]/.test(ck)&&
           !/^(陸燼|白予澈|夏曜安|沈律衡|裴靜嵐|唐小葵|米米|阿光|（|\()/.test(ck))
          sceneText="";
        if(tkind==="inner"&&!/我(坐在|站在|回到|走進|來到|在[^，。]{0,8}(裡|上|邊))/.test(ck))
          sceneText="";
        var cand=sceneCandidate(sec.id,sceneText,bg,nodeIdx,false);
        var sem=sceneCandidate(sec.id,sceneText,lastScene,nodeIdx,true);
        if(ch00Bg){cand={bg:ch00Bg,strength:"place",keyword:"fo-v2"};
          sem=cand;}
        var prevChunkBg=bg;
        if(!SB||SB.sceneSwitchWanted(ck,sem.bg,lastScene,sem.strength)||out.length===0)
          lastScene=sem.bg;
        if(!SB||SB.sceneSwitchWanted(ck,cand.bg,bg,cand.strength)||out.length===0)
          bg=cand.bg;
        if(bg&&bg.indexOf("assets/cg/")!==0)lastScene=bg;
        var timeHead=/(凌晨|清晨|早上|上午|中午|午後|傍晚|晚上|夜裡|當晚|休息日|休假日|幾天後|第二天|翌日|隔天|加班到|\d+月\d+日|前一晚|出道前一天|典禮前)/.test(ck.slice(0,40));
        var sceneShift=SB?((SB.isStrongTimeShift&&SB.isStrongTimeShift(ck))||
          (bg!==prevChunkBg&&timeHead)):false;
        var present=presence?SB.updatePresence(presence,{text:ck,speaker:tsp,
          speakers:tsp?[tsp]:[],kind:tkind,sceneShift:sceneShift,
          placeKey:(bg&&bg.indexOf("assets/cg/")===0)?lastScene:bg})
          :(tsp?[tsp]:[]);
        if(present.length)lastNonEmptyPresent=present.slice();
        var isCgSeg=!!(bg&&bg.indexOf("assets/cg/")===0);
        var tcast=SB?SB.castFor(present,tkind==="dialogue"?tsp:"",bg,isCgSeg):[];
        /* 表情逐頁判定（fixes-r）：不跨頁持久化、不全員同表情；
           同說話者連續台詞只延續一頁 */
        var chunkExprs=SB&&SB.exprsFor?SB.exprsFor({text:ck,
          speaker:tkind==="dialogue"?tsp:"",present:present,
          prevSpeaker:(tsp&&pendingExprs[tsp])?tsp:prevChunkSpeaker,
          prevExpr:(tsp&&pendingExprs[tsp])||prevChunkExpr,
          carryExpr:!!(tsp&&pendingExprs[tsp])||!exprCarryUsed}):{};
        if(tsp&&MEMBERS.indexOf(tsp)>=0&&chunkExprs[tsp]&&
           chunkExprs[tsp]!=="default"&&prevChunkSpeaker===tsp)
          exprCarryUsed=true; else if(tsp&&chunkExprs[tsp]&&
           chunkExprs[tsp]!=="default")exprCarryUsed=false;
        /* 旁白頁的具名情緒（夏曜安笑得很得意：）延續到緊接的
           同人台詞頁一頁，不持久化到整章 */
        pendingExprs=(tkind!=="dialogue")?chunkExprs:{};
        prevChunkSpeaker=tsp||prevChunkSpeaker;
        prevChunkExpr=(tsp&&chunkExprs[tsp])||"";
        lastExprs=Object.assign({},chunkExprs);
        /* fixes-s 時段光影：同場景（尤其客廳長對話）依正文時段
           詞調整光影，時段在章內延續，不換圖不破連續性 */
        var todM=/(清晨|早上|上午|晨光)/.test(ck)?"morning"
          :/(黃昏|傍晚|夕陽|日落|擦黑)/.test(ck)?"dusk"
          :/(深夜|夜晚|晚上|夜色|夜裡|凌晨|半夜|午夜|跨年夜|聖誕夜|雨夜)/.test(ck)?"night"
          :/(中午|午後|下午|白天|陽光)/.test(ck)?"day":""; /* fixes-t：下午三點曾無 tod，客廳 none 89 頁主因之一 */
        if(todM)prevTod=todM;
        var focXY=focalEvidenceXY(bg,ck);
        var focEv=focXY?focXY[0]:null;
        if(bg!==prevFocusBg){prevFocus=focEv!=null?focEv:focalDefault(bg);
          prevFocusY=focXY?focXY[1]:(prevFocus!=null?38:null);
          prevFocusBg=bg;}
        else if(focXY){prevFocus=focXY[0];prevFocusY=focXY[1];}
        out.push({type:tkind,speaker:tsp,
          speakerId:CAST[tsp]||((tsp==="你"||(playerName()&&tsp===playerName()))?"player":""),
          text:ck,bg:bg,semBg:lastScene,focus:prevFocus,focusY:prevFocusY,
          tod:prevTod,musicAnchor:musicAnchor,cast:tcast.slice(),
          present:present.slice(),exprs:chunkExprs});
      });
    });
  });
  /* 同場景連續旁白/獨白合併成完整閱讀頁：CG 短正文頁合併上限
     放寬到 210 字（fixes-q），讓觀眾席 CG 頁正文填滿下半屏，
     而不是短正文＋大片留白；跨場景只合併回憶/提及型敘述。
     合併時 present 取聯集、cast 依合併後場景重算，不漏人。 */
  var merged=[];
  out.forEach(function(s){
    var last=merged[merged.length-1];
    var lastIsCg=last&&last.bg&&last.bg.indexOf("assets/cg/")===0;
    var cgMemoryHold=lastIsCg&&
      (/(平常|以前|想起|記得|原來|那時候|所以今天)/.test(s.text)||s.type==="inner");
    var bothNarrative=last&&(last.type==="narration"||last.type==="inner")&&
      (s.type==="narration"||s.type==="inner");
    var cgHold=lastIsCg&&(last.bg===s.bg||cgMemoryHold);
    var canMerge=bothNarrative&&(last.type===s.type||cgHold)&&
      (last.bg===s.bg||cgMemoryHold)&&
      !last.speaker&&!s.speaker&&
      (last.text.length+s.text.length)<=(lastIsCg?210:185)&&
      !(SB&&SB.isStrongTimeShift&&SB.isStrongTimeShift(s.text))&&
      !/^(忽然|突然|就在這時|沉默了|安靜下來)/.test(s.text);
    if(canMerge){last.text+=s.text;
      last.musicAnchor=Math.max(last.musicAnchor==null?-1:last.musicAnchor,
        s.musicAnchor==null?-1:s.musicAnchor);
      (s.present||[]).forEach(function(n){
        if(last.present.indexOf(n)<0)last.present.push(n);});
      last.exprs=last.exprs||{};
      Object.keys(s.exprs||{}).forEach(function(n){
        if(s.exprs[n]!=="default"||!last.exprs[n])last.exprs[n]=s.exprs[n];});
      last.present.forEach(function(n){
        if(MEMBERS.indexOf(n)>=0&&!last.exprs[n])last.exprs[n]="default";});
      if(s.semBg)last.semBg=s.semBg;
      if(SB)last.cast=SB.castFor(last.present,"",last.bg,
        !!(last.bg&&last.bg.indexOf("assets/cg/")===0));
      if(last.type==="inner"||s.type==="inner")last.type="inner";}
    else merged.push(s);
  });
  /* fixes-x 直接稱呼回填（共用判定，見 storyboard）：回填後
     重算 cast/exprs，不改正文與頁數 */
  if(SB&&(SB.backfillDirectAddress||SB.backfillRemainingPerson)){
    var backfilled=[];
    if(SB.backfillDirectAddress)
      backfilled=backfilled.concat(SB.backfillDirectAddress(merged));
    if(SB.backfillRemainingPerson)
      backfilled=backfilled.concat(SB.backfillRemainingPerson(merged));
    if(SB.backfillEstablishingDialogue)
      backfilled=backfilled.concat(
        SB.backfillEstablishingDialogue(merged)); /* fixes-z */
    backfilled.forEach(function(i){
      var s=merged[i];
      s.exprs=SB.exprsFor({text:s.text,speaker:s.speaker||"",present:s.present});
      s.cast=SB.castFor(s.present,s.speaker||"",s.bg,
        !!(s.bg&&s.bg.indexOf("assets/cg/")===0));
    });
  }
  /* CG 節制：同一張 CG 不反覆佔頁（選項/首頁/多坐一會兒保留）。
     其餘 CG 頁回退到該頁自己的語意場景 semBg（fixes-q），不是
     CG 之前殘留的舊場景——舊版 ch11 出道舞台段因此整段回退
     後台圖、ch01 酒吧承諾後也回退錯誤場景。 */
  {
    var cgSeenSet={};
    merged.forEach(function(s){
      if(s.bg&&s.bg.indexOf("assets/cg/")===0){
        var firstOfCg=!cgSeenSet[s.bg];cgSeenSet[s.bg]=1;
        var keep=s.type==="choice"||firstOfCg||/多坐了一會兒/.test(s.text||"");
        if(!keep){s.bg=s.semBg||((CH_BG[sec.id]&&CH_BG[sec.id].indexOf("assets/cg/")!==0)?CH_BG[sec.id]:"assets/ui/ui-bg-stage-portrait.jpg");
          if(s.focus==null)s.focus=focalEvidence(s.bg,s.text)||focalDefault(s.bg);
          if(SB)s.cast=SB.castFor(s.present||[],s.speaker||"",s.bg,false);}
      }});
  }
  /* fixes-z 取景正規化：有 focus 必有 focusY（合併/CG 回退
     段不留 null），無 focus 的子空間場景補預設取景 */
  merged.forEach(function(s){
    if(s.focus==null)s.focus=focalDefault(s.bg);
    if(s.focus!=null&&s.focusY==null)s.focusY=38;
  });
  return merged;
}
/* ---------- UI ---------- */
var css=document.createElement("style");css.id="sn-player-css";
/* ===== 六種呈現模式（蓮2026-12-27否決模糊填充後重構）=====
   原理（成熟乙女遊戲共通）：背景/CG滿版出血、人物人物圖大比例錨定畫面下緣
   並延伸至文字漸層之後、文字框=底部漸層而非浮卡、頂部僅留極簡圖示、
   選項置中壓暗背景、章節轉場用標題卡。橫向CG完整構圖置上、正文接續下方，可點⛶放大欣賞；禁止裁人/重複/模糊填充。 */
css.textContent=
"#sn-player-root{position:fixed;inset:0;z-index:9000;background:#0b0714;color:#f4f1ff;font-family:system-ui,sans-serif}"+
".snp-select{height:100dvh;overflow-y:auto;background:linear-gradient(rgba(20,12,8,.18),rgba(20,12,8,.55) 60%,rgba(16,10,8,.78)),url(assets/ui/ui-bg-stage-portrait.jpg) center/cover;padding:calc(18px + env(safe-area-inset-top,0px)) 18px 40px;box-sizing:border-box}"+
".snp-select h1{color:#e8c87a;font-size:26px;margin:8px 0 4px;letter-spacing:.06em}"+
".snp-sub{color:#f3e2c8;text-shadow:0 1px 6px rgba(0,0,0,.8);margin:0 0 16px;font-size:14px}"+
".snp-tabs{display:flex;gap:10px;margin:0 0 14px}"+
".snp-tab{flex:1;padding:12px;border-radius:999px;border:1px solid rgba(240,205,150,.65);background:rgba(30,20,14,.38);color:#fff6e8;text-shadow:0 1px 4px rgba(0,0,0,.7);font-size:16px;font-weight:700}"+
".snp-tab.on{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14;text-shadow:none}"+
".snp-continue{display:block;width:100%;padding:14px;margin:0 0 14px;border-radius:14px;border:1px solid rgba(240,205,150,.8);background:rgba(74,47,20,.45);color:#ffe9c4;text-shadow:0 1px 4px rgba(0,0,0,.7);font-size:16px;font-weight:700}"+
".snp-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:15px 16px;margin:0 0 10px;border-radius:14px;border:1px solid rgba(240,205,150,.38);background:rgba(26,18,12,.42);color:#fff6e8;text-shadow:0 1px 5px rgba(0,0,0,.75);font-size:16px;box-sizing:border-box}"+
".snp-row.locked{opacity:.55}.snp-row .t{flex:1;font-weight:700}"+
".snp-row .s{color:#f0d9b5;font-size:13px}"+
/* --- 舞台與背景：滿版出血，無填充層 --- */
".snp-stage{position:absolute;inset:0;overflow:hidden;background:#0b0714}"+
"#sn-player-root img.snp-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover!important;object-position:center 36%;background:transparent!important;border:none!important;padding:0!important;filter:contrast(1.04) saturate(1.05)}"+
/* CG模式：滿版cover+焦點緩移；⛶切完整構圖鑑賞（墨色襯底+金線框，非模糊） */
".snp-stage[data-mode='cg']{display:flex;flex-direction:column;background:radial-gradient(2px 2px at 18% 72%,rgba(246,221,174,.55) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 82% 64%,rgba(246,221,174,.45) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 64% 88%,rgba(246,221,174,.4) 50%,transparent 51%),radial-gradient(2px 2px at 34% 92%,rgba(246,221,174,.35) 50%,transparent 51%),radial-gradient(90% 42% at 50% 78%,rgba(122,84,40,.28),transparent 70%),radial-gradient(120% 60% at 50% 0%,#2a1a33,#171021 46%,#0b0714)}"+
".snp-cg-head{flex:0 0 auto;padding:calc(62px + env(safe-area-inset-top,0px)) 26px 4px; /* fixes-x 品牌字下移避開右上按鈕群（按鈕底52px） */background:linear-gradient(180deg,#24162f,#171021)}"+".snp-cg-head .k{color:rgba(232,200,122,.82);font-size:10.5px;font-weight:800;letter-spacing:.22em;margin-bottom:8px;white-space:nowrap} /* fixes-y 品牌字間隙餘裕：.30→.22em，右緣與按鈕群間隙 3px→約20px */"+".snp-cg-head .t{color:#fff6e8;font-size:22px;font-weight:800;letter-spacing:.08em;line-height:1.25}"+".snp-cg-head .line{width:58px;height:2px;background:#e8c87a;margin-top:10px}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{position:relative;inset:auto;flex:0 1 auto;width:100%;height:auto;max-height:56dvh;margin-top:14px;object-fit:contain!important /* fixes-x CG 貼近標題、正文框隨內容收縮，下方露出語意場景襯底而非深色空框 */;object-position:center;box-shadow:0 18px 50px rgba(0,0,0,.55);border-top:1px solid rgba(232,200,122,.55)!important;border-bottom:1px solid rgba(232,200,122,.55)!important}"+
".snp-stage[data-mode='cg'] .snp-shade{display:none}"+
".snp-stage[data-mode='cg'] .snp-box{position:relative;flex:1 1 auto;justify-content:center;min-height:0;max-height:none;margin:16px 16px calc(16px + env(safe-area-inset-bottom,0px));padding:22px 24px 16px;border:1px solid rgba(232,200,122,.38);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.5),inset 0 1px 0 rgba(246,221,174,.14);background:radial-gradient(60% 40% at 50% 58%,rgba(122,84,40,.16),transparent 70%),linear-gradient(180deg,rgba(20,13,28,.88),rgba(10,6,16,.95))} /* fixes-v CG 正文閱讀框：下半改框定頁面，拱門空場收斂為框外襯底 */"+""+".snp-stage[data-mode='cg'] .snp-text{position:relative;z-index:1;font-size:20px;line-height:2.05; /* fixes-z CG框內空距收斂 */letter-spacing:.01em;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.snp-stage[data-mode='cg'] .snp-text::-webkit-scrollbar{display:none}"+".snp-stage[data-mode='cg'] .snp-cg-folio{position:static;flex:0 0 auto;margin-top:18px;padding-top:12px}"+".snp-cg-folio .folio-hint{letter-spacing:.12em;color:rgba(240,217,181,.55);font-size:10.5px}"+".snp-cgfull-hint{position:absolute;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:7;padding:8px 16px;border-radius:999px;background:rgba(16,10,20,.72);border:1px solid rgba(240,205,150,.45);color:#ffe9c4;font-size:12.5px;letter-spacing:.14em;pointer-events:none;white-space:nowrap}"+".snp-cg-folio{margin-top:auto;padding-top:12px;display:flex;align-items:center;gap:12px;color:rgba(240,217,181,.72);font-size:11px;font-weight:700;letter-spacing:.24em}"+".snp-cg-folio::before{content:'';flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(232,200,122,.55))}"+".snp-cg-folio .folio-next{color:#e8c87a;font-size:14px;letter-spacing:0}"+
".snp-stage.cg-full{background:radial-gradient(2px 2px at 18% 18%,rgba(246,221,174,.5) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 82% 82%,rgba(246,221,174,.4) 50%,transparent 51%),radial-gradient(120% 60% at 50% 50%,#1d1229,#07040f 72%)}"+
"#sn-player-root .snp-stage.cg-full img.snp-bg.cg{position:absolute;left:0;top:0;width:100vw;height:100dvh;max-height:none;margin-top:0;object-fit:contain!important;object-position:center;transform:none;box-shadow:none;border:none!important}"+
".snp-stage.cg-full .snp-cg-head,.snp-stage.cg-full .snp-choices,.snp-stage.cg-full .snp-titlecard{display:none!important}.snp-stage.cg-full .snp-box{opacity:0;pointer-events:none}.snp-stage.cg-full .snp-top .ttl,.snp-stage.cg-full #snp-back,.snp-stage.cg-full #snp-menu{opacity:0;pointer-events:none}.snp-stage.cg-full #snp-cgfull{background:rgba(16,10,20,.75)}"+
".snp-stage[data-tod='night'] img.snp-bg:not(.cg){filter:brightness(.62) saturate(.85) contrast(1.06)}"+".snp-stage[data-tod='morning'] img.snp-bg:not(.cg){filter:brightness(1.12) sepia(.16) saturate(1.06)}"+".snp-stage[data-tod='day'] img.snp-bg:not(.cg){filter:brightness(1.04) saturate(1.05)}"+".snp-stage[data-tod='dusk'] img.snp-bg:not(.cg){filter:brightness(.84) sepia(.38) saturate(1.14)}"+".snp-shade{position:absolute;inset:0;pointer-events:none;z-index:1;background:linear-gradient(rgba(10,6,16,.42),transparent 16%,transparent 46%,rgba(10,6,14,.55) 72%,rgba(8,5,12,.92))}"+
".snp-stage[data-mode='dialogue'] .snp-shade{background:linear-gradient(rgba(10,6,16,.40),transparent 18%,transparent 52%,rgba(10,6,14,.48) 76%,rgba(8,5,12,.90))}"+
/* --- 看板圖層（既有動態廣告，保留） --- */
".snp-board{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}"+
".snp-board.contain{background:linear-gradient(135deg,#1b2440,#0d1226)}"+
".snp-board.contain img{object-fit:contain!important}"+
".snp-board img{position:absolute;left:0;top:0;object-fit:cover!important;object-position:center 18%;transform-origin:0 0;transition:opacity .9s ease;filter:brightness(1.04) saturate(1.05);background:transparent!important;border:none!important;padding:0!important}"+
/* --- 人物圖：大比例、錨定下緣、延伸至文字漸層後 --- */
/* fixes-ab 演出邏輯（蓮裁示）：同場景站位/比例/錨點/前後層級穩定，
   發言者只變明暗不重排；多人只用同規格半身套（default），
   胸像特寫套只用單人獨立近景/日常切入框；不 CSS 裁切/遮罩拼規格。 */
".snp-cast{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}"+
".snp-fig{position:absolute;display:block;transition:filter .45s}.snp-fig.enter{animation:snpFigIn .45s ease both}.snp-cast.shot-solo .snp-fig.enter{animation:snpFigFade .45s ease both}@keyframes snpFigIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}@keyframes snpFigFade{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.snp-fig.enter{animation:none}}"+
".snp-fig::after{content:'';position:absolute;left:14%;right:14%;bottom:-1dvh;height:3dvh;border-radius:50%;background:radial-gradient(50% 50% at 50% 50%,rgba(0,0,0,.5),transparent 70%);z-index:-1}"+
"#sn-player-root img.snp-standee{width:100%;height:100%;object-fit:contain!important;object-position:center bottom!important;background:transparent!important;background-image:none!important;border:none!important;padding:0!important;margin:0;filter:brightness(.94) saturate(.96) drop-shadow(0 10px 24px rgba(0,0,0,.55));transition:filter .45s}"+
/* fixes-ac 鏡頭重構：同場景全員同框、固定舞台隊形（手臂朝外：
   夏曜安/白予澈/沈律衡/陸燼），依各人物圖臉部錨點定位，說話者
   臉完整入畫；發言只變明暗（說話者亮、聆聽者暗），站位/比例/
   錨點/層級不隨說話者重排。舊中景窗三人 74vw 使邊緣說話者
   被切半、中心聆聽者搶焦點，已移除。 */
"#sn-player-root .snp-cast.has-speaker img.snp-standee{filter:brightness(.55) saturate(.8) drop-shadow(0 10px 24px rgba(0,0,0,.55))}"+
"#sn-player-root .snp-cast.has-speaker img.snp-standee.speaking{filter:brightness(1.13) saturate(1.06) drop-shadow(0 12px 28px rgba(0,0,0,.6))}"+
".snp-cast.shot-est .snp-fig,.snp-cast.shot-med .snp-fig,.snp-cast.shot-pair .snp-fig{height:62dvh}"+
/* fixes-ad 站位求解（LEFTS/WIDTHS 同步）：出血<=3vw、pair重疊17vw、
   寬鏡重疊<=25vw（舊62vw四人出血左-78/右492、重疊124-142px）；
   bottom31dvh 腰線落對話框上緣後，不浮空。 */
".snp-cast[data-n='4'] .snp-fig{width:44vw;bottom:31dvh}"+
".snp-cast[data-n='3'] .snp-fig{width:50vw;bottom:31dvh}"+
".snp-cast[data-n='2'] .snp-fig{width:60vw;bottom:31dvh}"+
/* 單人近景：特寫套獨立鏡頭，固定框底邊錨點，表情切換不位移 */
".snp-cast.shot-solo .snp-fig{width:min(88vw,460px);height:60dvh;left:50%;transform:translateX(-50%);bottom:18dvh;z-index:3}"+
".snp-cast.shot-solo img.snp-standee{filter:brightness(1.06) saturate(1.03) drop-shadow(0 14px 30px rgba(0,0,0,.6))}"+
/* 日常切入框：缺日常服人物圖的暫時演出（明標於報告/缺口清單，
   不把舞台姿勢假裝站在宿舍/錄音室）；框位置尺寸穩定，換
   說話者只換內容。fixes-ac 圖改 contain 完整呈現不裁切，
   在場者改直式小卡（臉與上身完整）不再圓形裁切。 */
".snp-cutin{position:absolute;left:14px;bottom:calc(33dvh + env(safe-area-inset-bottom,0px));z-index:2;width:50vw;height:29dvh;border-radius:18px;overflow:hidden;border:1px solid rgba(232,200,122,.55);box-shadow:0 16px 40px rgba(0,0,0,.55);background:radial-gradient(90% 70% at 50% 30%,rgba(122,84,40,.35),transparent 70%),linear-gradient(180deg,rgba(28,18,36,.92),rgba(10,6,16,.96));pointer-events:none}"+
".snp-cutin img{width:100%;height:100%;object-fit:contain!important;object-position:center bottom!important;background:transparent!important;border:none!important;padding:0!important}"+
".snp-cutin img.daily-full{object-fit:cover!important;object-position:center 24%!important}"+
".snp-cutin .cap{position:absolute;left:0;right:0;bottom:0;padding:14px 10px 7px;background:linear-gradient(transparent,rgba(8,5,13,.88));color:#f6ddae;font-size:12px;font-weight:800;letter-spacing:.18em;text-align:center}"+
".snp-cutin-others{position:absolute;left:calc(22px + 50vw);bottom:calc(33dvh + env(safe-area-inset-bottom,0px));z-index:2;display:flex;gap:6px;pointer-events:none}"+
".snp-cutin-others .chip{display:flex;flex-direction:column;align-items:center;width:56px;border-radius:12px;overflow:hidden;border:1px solid rgba(255,246,232,.4);background:radial-gradient(90% 70% at 50% 26%,rgba(122,84,40,.32),transparent 70%),linear-gradient(180deg,rgba(28,18,36,.9),rgba(10,6,16,.96));opacity:.78}"+
".snp-cutin-others .chip img{width:56px;height:72px;object-fit:contain!important;object-position:center bottom;background:transparent!important;padding:0!important}"+
".snp-cutin-others .chip i{font-style:normal;color:#f6ddae;font-size:11px;font-weight:800;letter-spacing:.08em;padding:2px 0 4px}"+
/* --- 頂部：極簡圖示+章名，進度貼頂緣 --- */
".snp-prog{position:absolute;top:0;left:0;right:0;height:3px;background:rgba(255,255,255,.22);z-index:5}"+
".snp-prog i{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#e8c87a,#f6ddae);transition:transform .3s}"+
".snp-top{position:absolute;top:calc(8px + env(safe-area-inset-top,0px));left:10px;right:10px;padding-right:52px;display:flex;gap:8px;align-items:flex-start;z-index:6;box-sizing:border-box}"+ /* 20270101 頂欄高於標題卡(z5)：標題卡 2.4s 期間回到章節/劇情選單仍可點；選單/回顧(z6,後置 DOM)仍在其上 */
".snp-top .ttl{flex:0 1 auto;margin-right:auto;min-width:0;max-width:100%;white-space:normal;overflow:visible;line-height:1.3;color:#ffe9a8;font-weight:700;text-shadow:0 1px 3px #000;font-size:13px;letter-spacing:.03em;overflow-wrap:anywhere;background:rgba(16,10,20,.62);padding:6px 10px;border-radius:10px;border:1px solid rgba(240,205,150,.28)} /* fixes-z 金字標題加深色襯底，淺色場景（客廳天花板）對比成立；共用版面 */ /* fixes-y 長章名（如戀愛篇雙標題）頂部換行完整顯示，不 ellipsis 截斷；兩行高<按鈕44px */"+
".snp-btn{padding:7px 10px;white-space:nowrap;border-radius:999px;border:1px solid rgba(240,205,150,.45);background:rgba(16,10,20,.42);color:#fff6e8;text-shadow:0 1px 4px rgba(0,0,0,.7);font-size:13px;font-weight:700}"+
".snp-btn.on{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14;text-shadow:none}"+
".snp-iconbtn{width:44px;height:44px;padding:0;border-radius:50%;font-size:16px;line-height:1;flex:0 0 auto}"+
".snp-menu{position:absolute;inset:0;z-index:6;background:rgba(10,6,16,.45)}"+
".snp-menu-panel{position:absolute;top:calc(56px + env(safe-area-inset-top,0px));right:12px;width:min(240px,72vw);display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;border:1px solid rgba(240,205,150,.5);background:rgba(24,16,28,.92);box-shadow:0 18px 50px rgba(0,0,0,.5)}"+
".snp-menu-panel button{padding:13px 14px;border-radius:12px;border:1px solid rgba(240,205,150,.35);background:rgba(255,240,214,.07);color:#fff6e8;font-size:15px;font-weight:700;text-align:left}"+
".snp-menu-panel button.on{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14}"+
/* --- 文字區：底部漸層（非浮卡），依模式微調 --- */
".snp-box{position:absolute;left:0;right:0;bottom:0;z-index:3;cursor:pointer;box-sizing:border-box;padding:30px 22px calc(18px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,rgba(10,6,16,.78) 30%,rgba(8,5,13,.97) 72%);min-height:23dvh; /* fixes-x 文字框收短，舞台台階與人物圖下緣多露 */max-height:48dvh;display:flex;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}"+
/* fixes-ab 旁白/獨白不縮放人物（站位穩定，舊 .97 縮放造成跳動） */
".snp-stage[data-mode='narration'] .snp-box,.snp-stage[data-mode='inner'] .snp-box{min-height:34dvh}"+
".snp-name{align-self:flex-start;color:#f6ddae;font-weight:800;font-size:16px;letter-spacing:.14em;margin:0 0 8px;padding-bottom:5px;border-bottom:2px solid #e8c87a;text-shadow:0 2px 8px #000}"+
".snp-name.inner-name{color:#d9c8ff;border-bottom-color:rgba(217,200,255,.7);font-size:13px;letter-spacing:.3em}"+
".snp-text{font-size:clamp(16.5px,4.5vw,19px);line-height:1.9;white-space:pre-wrap;color:#fff8ec;text-shadow:0 1px 8px rgba(0,0,0,.9)}"+
".snp-text.inner{color:#efe3ff;border-left:2px solid rgba(217,200,255,.55);padding-left:14px}"+
".snp-stage[data-mode='narration'] .snp-text{font-size:clamp(17px,4.7vw,20px)}"+
".snp-next{margin-top:auto;padding-top:12px;text-align:right;color:#e8c87a;font-size:12.5px;letter-spacing:.08em;animation:snpPulse 1.4s infinite}"+
"@keyframes snpPulse{50%{opacity:.35}}"+
/* --- 選項模式：置中、壓暗、提示與選項同組 --- */
".snp-stage[data-mode='cg'] .snp-choices{position:relative;inset:auto;flex:1 1 auto;justify-content:flex-start;align-items:stretch;margin:16px 16px calc(16px + env(safe-area-inset-bottom,0px));padding:22px 24px 16px;border:1px solid rgba(232,200,122,.38);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.5);background:radial-gradient(60% 40% at 50% 58%,rgba(122,84,40,.16),transparent 70%),linear-gradient(180deg,rgba(20,13,28,.88),rgba(10,6,16,.95))} /* fixes-v CG 選項同閱讀框 */"+".snp-stage[data-mode='cg'] .snp-choices::before{content:'你的選擇';color:rgba(232,200,122,.88);font-size:11px;font-weight:800;letter-spacing:.42em;padding-bottom:12px;border-bottom:1px solid rgba(232,200,122,.35)}"+".snp-stage[data-mode='cg'] .snp-choice{width:100%}"+".snp-stage[data-mode='cg'] .snp-choice-prompt{font-size:18px;line-height:1.85;letter-spacing:.02em;text-align:left;margin:4px 0 10px}"+
".snp-choices{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px;padding:calc(64px + env(safe-area-inset-top,0px)) 20px calc(4.5dvh + env(safe-area-inset-bottom,0px));background:radial-gradient(90% 70% at 50% 46%,rgba(10,6,16,.1),rgba(8,5,13,.42))}"+
"#sn-player-root .snp-stage[data-mode='choice'] img.snp-standee{filter:brightness(.98) saturate(.98) drop-shadow(0 10px 24px rgba(0,0,0,.6))}"+
".snp-choice-prompt{color:#fff3da;font-size:16px;line-height:1.8;letter-spacing:.02em;text-shadow:0 2px 10px #000;margin:auto 0 2px;max-width:560px;padding:14px 18px;border-radius:16px;border:1px solid rgba(240,205,150,.35);background:linear-gradient(180deg,rgba(16,10,20,.62),rgba(16,10,20,.45))}"+".snp-stage[data-mode='cg'] .snp-choice:first-of-type{margin-top:auto}"+".snp-choice{min-height:60px;display:flex;align-items:center;justify-content:center}"+
".snp-choice{text-wrap:balance;width:min(88vw,540px);padding:17px 20px;border-radius:999px;border:1px solid rgba(240,205,150,.8);background:rgba(24,16,28,.72);color:#fff6e8;text-shadow:0 1px 5px rgba(0,0,0,.8);font-size:16px;font-weight:700;text-align:center;line-height:1.55;box-shadow:0 10px 34px rgba(0,0,0,.45)}"+
".snp-choice.picked,.snp-choice:active{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14;text-shadow:none}"+
/* --- 轉場標題卡 --- */
/* fixes-v 標題卡：實底 #08050d 清零鬼影（u 版 .985 仍可辨讀底層正文） */
".snp-titlecard{position:absolute;inset:0;z-index:5;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(70% 45% at 50% 50%,rgba(122,84,40,.20),transparent 70%),linear-gradient(#08050d,#08050d) /* fixes-v 標題卡鬼影清零：實底不透光，底層正文不可辨讀；暖光暈只在實底之上 */;animation:snpCard 2.4s ease forwards}"+
".snp-titlecard .k{color:#f6ddae;letter-spacing:.5em;font-size:12px;font-weight:800;text-shadow:0 2px 10px #000}"+
".snp-titlecard .t{color:#ffffff;font-size:clamp(24px,7vw,36px);font-weight:800;letter-spacing:.1em;text-shadow:0 3px 18px #000,0 0 2px #000;padding:10px 18px;border:1px solid rgba(240,205,150,.55);border-radius:14px;background:rgba(16,10,20,.88)}"+
".snp-error-banner{margin:0 0 14px;padding:14px 16px;border-radius:14px;border:1px solid rgba(255,180,150,.75);background:rgba(60,18,14,.88);color:#ffe9dd;font-size:15px;font-weight:700;line-height:1.6;text-shadow:0 1px 5px rgba(0,0,0,.8)}"+
".snp-stage[data-mode='cg'] .snp-box::before{content:'✦';position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);font-size:64px;line-height:1;color:rgba(232,200,122,.10);pointer-events:none}"+".snp-stage[data-mode='cg'] .snp-cg-folio{position:relative;z-index:1}"+
".snp-end>*:not(img){position:relative;z-index:2}"+
".snp-titlecard .line{width:64px;height:2px;background:linear-gradient(90deg,transparent,#e8c87a,transparent)}"+
"@keyframes snpCard{0%{opacity:0}18%{opacity:1}72%{opacity:1}100%{opacity:0;visibility:hidden}}"+
".snp-history{position:absolute;inset:0;z-index:6;background:rgba(14,9,20,.9);overflow-y:auto;padding:70px 22px 40px;box-sizing:border-box}"+
".snp-history p{line-height:1.9;color:#fdf3e0}.snp-history .who{color:#e8c87a;font-weight:800}"+
".snp-end{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:16px;background:linear-gradient(transparent 22%,rgba(8,5,13,.72) 62%,rgba(8,5,13,.95));padding:24px 24px calc(7dvh + env(safe-area-inset-bottom,0px));text-align:center}"+".snp-stage[data-mode='cg'] .snp-end{position:relative;inset:auto;flex:1 1 auto;background:linear-gradient(180deg,rgba(28,18,36,.45),rgba(10,6,16,.68))}"+
".snp-end h2{color:#e8c87a;margin:0;letter-spacing:.08em}.snp-end p{color:#fff6e8;text-shadow:0 2px 10px #000}.snp-end button{min-width:220px;padding:14px;border-radius:999px;border:1px solid rgba(240,205,150,.8);background:rgba(24,16,28,.72);color:#ffe9c4;font-size:16px;font-weight:700}"+
"@media (min-width:700px){.snp-box{min-height:20dvh;padding:72px max(22px,calc(50vw - 360px)) calc(26px + env(safe-area-inset-bottom,0px))}.snp-text{font-size:20px;line-height:1.95}}"+
"@media (orientation:landscape){.snp-box{min-height:36dvh;max-height:58dvh;padding-top:40px}#sn-player-root .snp-cast[data-n='1'] img.snp-standee{height:88dvh!important;max-height:88dvh!important}}"+
".snp-present{display:flex;gap:6px;margin-left:auto}"+
".snp-present img{width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:center 12%;opacity:.72;border:1px solid rgba(255,246,232,.4);background:transparent!important}"+
".snp-player-notice{position:absolute;left:50%;transform:translateX(-50%);top:calc(118px + env(safe-area-inset-top,0px));z-index:20;width:max-content;max-width:86vw;white-space:nowrap;padding:10px 18px;border-radius:999px;background:rgba(16,10,20,.88);border:1px solid rgba(232,200,122,.6);color:#fff6e8;font-size:14px;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.5)}"+
".snp-titlecard .t{max-width:86vw;text-align:center;line-height:1.5;padding:0 12px;box-sizing:border-box}"+
".snp-titlecard .t.long{font-size:clamp(19px,5.4vw,26px);letter-spacing:.04em}"+
".snp-stage[data-mode='cg'] .snp-box{justify-content:flex-start!important;padding-top:26px!important}.snp-stage[data-mode='cg'] .snp-cg-folio{margin-top:auto!important;padding-top:18px}" /* fixes-u：正文貼齊 CG 下緣（原置中造成圖底到正文186px空拱門），folio 釘底成框，不裁CG不模糊填充 */+".snp-stage[data-mode='cg'] .snp-choices{justify-content:center!important}.snp-stage[data-mode='cg'] .snp-choice:first-of-type{margin-top:18px!important}"+
".snp-stage[data-mode='cg'] .snp-box{justify-content:flex-start!important;padding:22px 24px 14px!important} /* fixes-x CG 正文框隨內容高度收縮：短正文不再撐出四成深色空框，下方露出語意場景，不裁不模糊不重複 CG */"+".snp-cg-orn{display:flex;align-items:center;gap:14px;color:rgba(232,200,122,.8);font-size:17px;line-height:1;flex:0 0 auto;height:20px;margin-top:10px; /* fixes-z 星飾帶收薄，框內空距 136px 目標 <100 */background:radial-gradient(2.5px 2.5px at 10% 72%,rgba(246,221,174,.85) 50%,transparent 51%),radial-gradient(2px 2px at 30% 28%,rgba(246,221,174,.65) 50%,transparent 51%),radial-gradient(2.5px 2.5px at 70% 62%,rgba(246,221,174,.75) 50%,transparent 51%),radial-gradient(2px 2px at 90% 24%,rgba(246,221,174,.6) 50%,transparent 51%)}.snp-cg-orn::before,.snp-cg-orn::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(232,200,122,.5),transparent)}.snp-choices .snp-cg-orn{display:none}"+".snp-stage[data-mode='cg'] .snp-box .snp-cg-folio{margin-top:8px!important;padding-top:8px!important}.snp-stage[data-mode='cg'] .snp-text{flex:0 1 auto}"+".snp-stage[data-mode='cg'] .snp-box::after{display:none} /* fixes-x 移除框底星飾空帶 */"+".snp-stage[data-mode='cg'] .snp-top .ttl{visibility:hidden}"+
".snp-stage[data-mode='cg']{justify-content:flex-start}"+
".snp-stage[data-mode='cg'] .snp-box{flex:0 1 auto!important;display:flex;flex-direction:column;min-height:0;margin:14px 16px 0} /* fixes-x 框高隨正文，長正文時收縮捲動 */"+
".snp-stage[data-mode='cg'] .snp-end{flex:1 1 auto!important;justify-content:center;padding:28px 24px calc(28px + env(safe-area-inset-bottom,0px));background:radial-gradient(2px 2px at 18% 30%,rgba(246,221,174,.55) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 82% 22%,rgba(246,221,174,.45) 50%,transparent 51%),radial-gradient(90% 55% at 50% 68%,rgba(122,84,40,.30),transparent 70%),linear-gradient(180deg,rgba(28,18,36,.55),rgba(10,6,16,.92))}"+".snp-end h2{font-size:26px}.snp-end p{font-size:16px;line-height:1.8;margin:0}.snp-end button{min-width:min(80vw,380px);padding:16px 20px}"+
".snp-stage[data-mode='cg'] .snp-choices{flex:1 1 auto;min-height:0;margin:14px 16px calc(14px + env(safe-area-inset-bottom,0px));padding:20px 24px 16px;justify-content:flex-start!important;gap:12px;overflow:hidden} /* fixes-x CG選項：容器收在畫面內 */"+".snp-stage[data-mode='cg'] .snp-choice-prompt{flex:0 1 auto;min-height:0;overflow-y:auto;margin:4px 0 2px;font-size:16.5px;line-height:1.7;padding:12px 16px;scrollbar-width:none}.snp-stage[data-mode='cg'] .snp-choice-prompt::-webkit-scrollbar{display:none} /* fixes-x 長prompt在框內捲動，不把選項推出畫面 */"+".snp-stage[data-mode='cg'] .snp-choice{flex:0 0 auto;min-height:52px;padding:12px 18px;font-size:15.5px;line-height:1.45}.snp-stage[data-mode='cg'] .snp-choice:first-of-type{margin-top:4px!important}.snp-stage[data-mode='cg'] .snp-choices .snp-cg-folio{flex:0 0 auto;margin-top:6px} /* fixes-x 選項鈕與folio必可見 */"+
"body:has(#sn-player-root) #sn-music-btn{top:calc(8px + env(safe-area-inset-top,0px));right:10px;bottom:auto;z-index:9001;width:44px;height:44px;border-radius:50%;background:rgba(16,10,20,.42)!important;border:1px solid rgba(240,205,150,.45)!important;color:#fff6e8!important;box-shadow:none!important}";
/* fixes-ab CG閱讀/標題卡/正文框收斂：品牌開場保留但壓縮，
   閱讀正文卡填滿下半（減268px裝飾露出），檢視模式純圖，
   正文框高依內容，標題卡以舞台圖層收下半黑留白（實底不透字） */
/* fix-night CG留白：電影式星空襯底（非純黑、非模糊填充），圖寬滿、正文貼下緣 */
css.textContent+="#sn-player-root img.snp-bg[src*='concert-1-poster']{object-fit:contain!important;object-position:center 30%!important;background:radial-gradient(90% 50% at 50% 34%,rgba(150,90,40,.35),transparent 72%),linear-gradient(180deg,#24162f,#0d0716)!important}"+
".snp-stage[data-mode='cg']{justify-content:center!important;padding-top:9dvh;box-sizing:border-box;background:radial-gradient(2px 2px at 14% 12%,rgba(246,221,174,.8) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 84% 20%,rgba(246,221,174,.6) 50%,transparent 51%),radial-gradient(2px 2px at 68% 86%,rgba(246,221,174,.55) 50%,transparent 51%),radial-gradient(90% 46% at 50% 64%,rgba(150,90,40,.34),transparent 72%),linear-gradient(180deg,#2b1a3a,#171021 42%,#0d0716)}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{width:100%;max-height:52dvh}"+
".snp-stage[data-mode='cg'] .snp-box{margin-top:0!important;border-top:0!important;border-radius:0 0 18px 18px!important}";
css.textContent+=".snp-cg-head{padding:calc(54px + env(safe-area-inset-top,0px)) 26px 2px}.snp-cg-head .k{margin-bottom:4px}.snp-cg-head .t{font-size:20px}.snp-cg-head .line{margin-top:6px}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{margin-top:10px}"+
".snp-stage[data-mode='cg'] .snp-box{flex:1 1 auto!important;justify-content:center!important;margin:12px 16px calc(14px + env(safe-area-inset-bottom,0px));min-height:0}"+
".snp-stage[data-mode='cg'] .snp-text{flex:0 1 auto}"+
".snp-box{min-height:0;padding-top:26px}.snp-stage[data-mode='narration'] .snp-box,.snp-stage[data-mode='inner'] .snp-box{min-height:0}"+
".snp-titlecard{justify-content:center;padding-bottom:10dvh;box-sizing:border-box}"+
".snp-titlecard::before{content:'';position:absolute;inset:0;background:url(assets/ui/ui-bg-stage-portrait.jpg) center 32%/cover;opacity:.42;-webkit-mask-image:linear-gradient(180deg,#000 55%,transparent 96%);mask-image:linear-gradient(180deg,#000 55%,transparent 96%)}"+
".snp-titlecard>*{position:relative;z-index:1}"+
".snp-titlecard .hint{position:absolute;left:0;right:0;bottom:calc(26px + env(safe-area-inset-bottom,0px));text-align:center;color:rgba(240,217,181,.66);font-size:12px;letter-spacing:.3em}";
/* fixes-ac 正文框/CG 圖文比例重排：
   - 正文框預留高度、內容靠底，人物圖腰線落在漸層後，頭部可上提
     收斂上半空場；長旁白框內捲動、文字不壓臉（臉在框上方）。
   - CG 正文卡高度依內容（不再 flex 填滿下半造成卡內空 228px、
     img→text 175px），正文緊接 CG 下緣，folio 釘畫面底，
     卡下露出語意場景襯底而非空白卡。CG 完整構圖不裁不放大。 */
css.textContent+=".snp-box{min-height:31dvh}"+
".snp-box .snp-name{margin-top:auto}"+
".snp-box>.snp-text{margin-top:auto}"+
".snp-box .snp-name+.snp-text{margin-top:0}"+
".snp-next{margin-top:10px}"+
".snp-stage[data-mode='narration'] .snp-box,.snp-stage[data-mode='inner'] .snp-box{min-height:30dvh;background:linear-gradient(transparent,rgba(10,6,16,.88) 22%,rgba(8,5,13,.98) 55%)}"+
".snp-stage[data-mode='cg'] .snp-box{flex:0 1 auto!important;justify-content:flex-start!important;margin:10px 16px 0;padding:18px 22px 14px;min-height:0;max-height:calc(100% - 58px);overflow-y:auto}"+
".snp-stage[data-mode='cg'] .snp-box>.snp-text{margin-top:0;font-size:19px;line-height:1.95}"+
".snp-stage[data-mode='cg'] .snp-choices{flex:0 1 auto!important;justify-content:flex-start!important;margin:10px 16px 0;max-height:calc(100% - 58px)}"+
".snp-stage[data-mode='cg'] .snp-box::before{display:none}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{margin-top:14px}"+
/* fixes-ad CG 圖文構圖：橫向 CG contain 完整構圖不裁不重複不模糊
   填充；正文卡緊接 CG，卡下改語意場景 plate（框定場景建立鏡頭，
   非 CG 重複、非空襯底）填滿下半，folio 壓 plate 下緣漸層。
   舊版卡下 sceneReveal 331px 約四成空舞台襯底。 */
/* fixes-ae 氛圍層（場景別、克制、靜態完整）：環境光/景深前景/
   微動態依場景種類，不全場景同特效；動畫只 transform/opacity，
   reduced-motion 全關仍保留靜態光影層次。 */
".snp-ambient{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}"+
".snp-ambient::before,.snp-ambient::after{content:'';position:absolute;inset:-12%;pointer-events:none}"+
".snp-ambient[data-kind='stage']::before{background:conic-gradient(from 200deg at 18% -6%,transparent 0deg,rgba(255,214,150,.13) 9deg,transparent 20deg),conic-gradient(from 140deg at 82% -6%,transparent 0deg,rgba(255,190,170,.11) 9deg,transparent 20deg),radial-gradient(60% 34% at 50% 0%,rgba(255,220,170,.14),transparent 70%);animation:snpBeam 11s ease-in-out infinite alternate}"+
".snp-ambient[data-kind='stage']::after{background-image:radial-gradient(1.6px 1.6px at 22% 30%,rgba(255,240,210,.75) 50%,transparent 51%),radial-gradient(1.2px 1.2px at 64% 22%,rgba(255,240,210,.6) 50%,transparent 51%),radial-gradient(1.4px 1.4px at 82% 44%,rgba(255,240,210,.55) 50%,transparent 51%),radial-gradient(1.1px 1.1px at 38% 52%,rgba(255,240,210,.5) 50%,transparent 51%),radial-gradient(1.3px 1.3px at 52% 36%,rgba(255,240,210,.65) 50%,transparent 51%);animation:snpDust 16s linear infinite alternate}"+
".snp-ambient[data-kind='home']::before{background:linear-gradient(105deg,rgba(255,196,130,.16),transparent 42%),radial-gradient(70% 40% at 78% 8%,rgba(255,214,160,.13),transparent 70%);animation:snpGlow 13s ease-in-out infinite alternate}"+
".snp-ambient[data-kind='home']::after{background:radial-gradient(90% 60% at 50% 112%,rgba(20,10,6,.34),transparent 62%)}"+
".snp-ambient[data-kind='city']::before{background:radial-gradient(56% 30% at 84% 16%,rgba(150,190,255,.13),transparent 70%),radial-gradient(44% 26% at 12% 30%,rgba(255,170,190,.09),transparent 70%);animation:snpGlow 9s ease-in-out infinite alternate}"+
".snp-ambient[data-kind='city']::after{background-image:radial-gradient(1.3px 1.3px at 18% 18%,rgba(210,230,255,.7) 50%,transparent 51%),radial-gradient(1.1px 1.1px at 72% 12%,rgba(255,230,200,.65) 50%,transparent 51%),radial-gradient(1.2px 1.2px at 88% 34%,rgba(210,230,255,.55) 50%,transparent 51%);animation:snpDust 18s linear infinite alternate}"+
".snp-ambient[data-kind='studio']::before{background:linear-gradient(180deg,rgba(170,205,255,.10),transparent 38%),radial-gradient(50% 30% at 50% 0%,rgba(200,225,255,.10),transparent 70%)}"+
".snp-ambient[data-kind='cafe']::before{background:radial-gradient(64% 36% at 24% 6%,rgba(255,205,150,.16),transparent 70%),linear-gradient(100deg,rgba(255,190,130,.08),transparent 48%);animation:snpGlow 14s ease-in-out infinite alternate}"+
".snp-fg{position:absolute;left:0;right:0;bottom:0;height:26dvh;z-index:2;pointer-events:none;background:radial-gradient(46% 90% at -6% 108%,rgba(6,4,10,.5),transparent 62%),radial-gradient(46% 90% at 106% 108%,rgba(6,4,10,.5),transparent 62%)}"+
"@keyframes snpBeam{from{opacity:.72;transform:translateX(-1.2%)}to{opacity:1;transform:translateX(1.2%)}}"+
"@keyframes snpDust{from{transform:translateY(0)}to{transform:translateY(-14px)}}"+
"@keyframes snpGlow{from{opacity:.78}to{opacity:1}}"+
"@media (prefers-reduced-motion:reduce){.snp-ambient::before,.snp-ambient::after{animation:none!important}}"+
/* 人物環境光融合：依場景色溫輕微調整，保留原畫 */
".snp-stage[data-amb='home'] img.snp-standee,.snp-stage[data-amb='cafe'] img.snp-standee{filter:brightness(1.0) sepia(.10) saturate(1.02) drop-shadow(0 10px 24px rgba(0,0,0,.5))}"+
".snp-stage[data-amb='city'] img.snp-standee{filter:brightness(.96) saturate(.94) hue-rotate(-4deg) drop-shadow(0 10px 24px rgba(0,0,0,.55))}"+
".snp-stage[data-amb='studio'] img.snp-standee{filter:brightness(1.0) saturate(.96) hue-rotate(-3deg) drop-shadow(0 10px 24px rgba(0,0,0,.5))}";

/* fixes-af 去卡片堆疊（導演原則：依劇情景別、靜態精緻、
   reduced-motion 沿用 ae、iOS 只 transform/opacity/漸層，
   不加 backdrop-filter/大面積 blur）：
   CG=完整構圖全幅+場景襯底+去背人物圖入景+底部漸層正文；
   選項提示去卡；日常圖全幅 CG 式；結算融圖；章節列去卡；
   舞台正文框收斂高度，人物腰線不被大片黑框吞。 */
css.textContent+=
"#sn-player-root img{background-image:none!important}"+ /* fixes-af fx-img-contain 漸層底填滿透明區=假矩形去背，全劇情圖清底 */
".snp-cg-head{display:none}"+
".snp-stage[data-mode='cg'] .snp-top .ttl{visibility:visible}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{margin-top:calc(56px + env(safe-area-inset-top,0px));max-height:38dvh;border:none!important;box-shadow:none;-webkit-mask-image:linear-gradient(180deg,#000 82%,transparent 100%);mask-image:linear-gradient(180deg,#000 82%,transparent 100%)}"+
".snp-stage[data-mode='cg'] .snp-box{position:absolute;left:0;right:0;bottom:0;z-index:3;margin:0;padding:72px 24px calc(36px + env(safe-area-inset-bottom,0px));border:none;border-radius:0;box-shadow:none;background:linear-gradient(transparent,rgba(10,6,16,.72) 42%,rgba(8,5,13,.97))}"+
".snp-stage[data-mode='cg'] .snp-text{font-size:19px;line-height:1.95}"+
".snp-stage[data-mode='cg'] .snp-choices{position:absolute;left:0;right:0;bottom:0;z-index:3;margin:0;padding:72px 22px calc(42px + env(safe-area-inset-bottom,0px));border:none;border-radius:0;box-shadow:none;background:linear-gradient(transparent,rgba(10,6,16,.66) 36%,rgba(8,5,13,.96))}"+
".snp-stage[data-mode='cg'] .snp-choices::before{border-bottom:none;padding-bottom:2px}"+
".snp-choice-prompt{border:none;border-radius:0;background:none;padding:0 0 0 14px;border-left:2px solid rgba(232,200,122,.75);text-align:left}"+
".snp-stage[data-mode='cg'] .snp-choice-prompt{padding:0 0 0 14px}"+
".snp-choices{background:linear-gradient(transparent 30%,rgba(10,6,16,.55) 62%,rgba(8,5,13,.94))}"+
".snp-cutin{left:0;right:0;bottom:0;width:100%;height:100%;border:none;border-radius:0;box-shadow:none;background:none}"+
".snp-daily-scene img.daily-full{width:100%;height:100%;object-fit:cover!important;object-position:center 20%!important}"+
".snp-daily-scene::after{content:'';position:absolute;inset:0;background:linear-gradient(rgba(10,6,16,.38),transparent 22%,transparent 46%,rgba(8,5,13,.9) 82%)}"+
".snp-daily-standee img{position:absolute;bottom:3dvh;height:78dvh;width:auto;max-width:88vw;left:50%;transform:translateX(-50%);object-fit:contain!important;object-position:center bottom!important;filter:drop-shadow(0 14px 28px rgba(0,0,0,.6))}"+
".snp-daily-standee[data-side='left'] img{left:44%;height:74dvh}"+
".snp-cutin-others{left:auto;right:16px;bottom:calc(31dvh + env(safe-area-inset-bottom,0px));gap:10px}"+
".snp-cutin-others .chip{width:48px;border:none;border-radius:0;background:none;opacity:1;overflow:visible}"+
".snp-cutin-others .chip img{width:44px;height:44px;border-radius:50%;clip-path:circle(50%);object-fit:cover!important;object-position:center 12%;border:1.5px solid rgba(232,200,122,.85);box-shadow:0 6px 18px rgba(0,0,0,.55);background:#171021}"+
".snp-cutin-others .chip i{padding:3px 0 0;text-shadow:0 1px 6px #000}"+
".snp-present img{width:44px;height:44px;border:1.5px solid rgba(232,200,122,.85);opacity:1}"+
".snp-box{min-height:0;padding-top:48px}"+
".snp-stage[data-mode='narration'] .snp-box,.snp-stage[data-mode='inner'] .snp-box{min-height:0}"+
".snp-titlecard .t{border:none;background:none}"+
".snp-row{border:none;border-bottom:1px solid rgba(240,205,150,.28);border-radius:0;background:linear-gradient(90deg,rgba(26,18,12,.34),transparent 78%);margin:0;padding:16px 6px}"+
".snp-stage[data-mode='cg'] .snp-end{background:linear-gradient(transparent,rgba(10,6,16,.7) 44%,rgba(8,5,13,.97));justify-content:flex-end;padding-bottom:calc(9dvh + env(safe-area-inset-bottom,0px))}"+
".snp-end button{min-height:56px;height:auto;flex:0 0 auto}"+
"@media (prefers-reduced-motion:reduce){.snp-next{animation:none}}";


/* fixes-ag 乙女演出系統（蓮2026-12-28定案：非背景/人物/CG/文字分區塊拼貼）：
   CG=獨立完整鏡頭，單一敘事畫面。橫幅完整構圖全幅呈現，下緣溶入墨色
   文字層，鏡頭依語意移動（establish 拉開定場/push 內心與對話緩推/
   settle 選項落定/hold 同圖延續微漂移），不疊語意場景、不疊人物圖頭部。
   品牌星軌只作極淡星塵，不每畫面重複拱門。reduced-motion 全關鏡頭。
   fixes-ah（蓮拒絕現介面方向後收斂）：只保留完整構圖不裁邊——
   鏡頭 scale<=1 由微縮推至 1、不 mask 溶邊；版型空帶/章節列/
   正文位置不局部美化，待整體重設。 */
css.textContent+=
".snp-stage[data-mode='cg']{background:radial-gradient(90% 46% at 50% 30%,rgba(122,84,40,.20),transparent 72%),linear-gradient(180deg,#150d20,#0b0714 58%,#07040f)}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{margin-top:9dvh;max-height:52dvh;-webkit-mask-image:none;mask-image:none;transform-origin:50% 50%}"+
"@keyframes snpCgEstablish{from{transform:scale(.965) translateY(1.2%);opacity:.92}to{transform:scale(1) translateY(0);opacity:1}}"+
"@keyframes snpCgPush{from{transform:scale(.982) translateY(.6%)}to{transform:scale(1) translateY(0)}}"+
"@keyframes snpCgSettle{from{transform:scale(.985);opacity:.88}to{transform:scale(1);opacity:1}}"+
"@keyframes snpCgHold{from{transform:scale(.99) translateX(-.4%)}to{transform:scale(.995) translateX(.4%)}}"+
".snp-stage[data-mode='cg'][data-cgshot='establish'] img.snp-bg.cg{animation:snpCgEstablish 2.6s ease-out both}"+
".snp-stage[data-mode='cg'][data-cgshot='push'] img.snp-bg.cg{animation:snpCgPush 7s ease-out both}"+
".snp-stage[data-mode='cg'][data-cgshot='settle'] img.snp-bg.cg{animation:snpCgSettle 1.4s ease-out both}"+
".snp-stage[data-mode='cg'][data-cgshot='hold'] img.snp-bg.cg{animation:snpCgHold 9s ease-in-out both}"+
".snp-stage[data-mode='cg'] .snp-top .ttl{visibility:hidden}"+
".snp-stage[data-mode='cg'] .snp-cg-head{display:block;padding:calc(64px + env(safe-area-inset-top,0px)) 26px 0;background:none}"+
".snp-stage[data-mode='cg'] .snp-box{position:relative;flex:0 1 auto;margin:auto 0;padding:44px 26px 30px;background:linear-gradient(transparent,rgba(9,5,15,.52) 42%,rgba(7,4,12,.92) 86%)}"+
".snp-stage[data-mode='cg'][data-cgtype='inner'] .snp-box{padding-left:34px;padding-right:34px}"+
".snp-stage[data-mode='cg'][data-cgtype='inner'] .snp-text{font-size:18.5px;line-height:2.05;color:#f3eaff}"+
".snp-stage[data-mode='cg'][data-cgtype='narration'] .snp-text{font-size:19.5px;line-height:2.0}"+
".snp-stage[data-mode='cg'] .snp-cg-folio{position:absolute;left:26px;right:26px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:4}"+
".snp-stage[data-mode='cg'] .snp-choices{position:relative;flex:0 1 auto;margin:auto 0;padding:44px 24px 34px;background:linear-gradient(transparent,rgba(9,5,15,.58) 38%,rgba(7,4,12,.94) 84%)}"+
".snp-stage[data-mode='cg'] .snp-choice{border:none;border-top:1px solid rgba(240,205,150,.38);border-radius:0;background:linear-gradient(90deg,rgba(232,200,122,.10),transparent 72%);box-shadow:none;justify-content:flex-start;text-align:left;padding:16px 10px}"+
".snp-stage[data-mode='cg'] .snp-choice.picked{background:linear-gradient(90deg,rgba(232,200,122,.34),transparent 78%);color:#ffe9c4}"+
".snp-stage[data-mode='cg'] .snp-end{background:linear-gradient(transparent,rgba(9,5,15,.66) 46%,rgba(7,4,12,.97) 84%)}"+
".snp-box{padding:64px 22px calc(14px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent 0,rgba(10,6,16,.42) 44%,rgba(8,5,13,.94) 84%)}"+
".snp-next{padding-top:6px}"+
"@media (prefers-reduced-motion:reduce){.snp-stage[data-mode='cg'] img.snp-bg.cg{animation:none!important}}";

/* fixes-standee（2027-01-01 蓮演出規範）：
   1) 對話區穩定框不跳：非 CG 頁文字框固定高 30dvh（旁白/獨白/
      對話同高），長文框內捲動，翻頁框頂不位移；立繪地板基線
      因此固定，對話框漸層遮小腿、不遮臉。
   2) 遠景（旁白/獨白/選項）人物壓暗退後，說話者亮、非說話暗。
   3) 橫 CG 直手機：完整構圖 contain 不裁不模糊，正文緊接 CG
      下緣（不再沉底留大片空黑），folio 釘底，空餘為星塵襯底。 */
css.textContent+=
".snp-stage:not([data-mode='cg']) .snp-box{height:30dvh;min-height:30dvh;max-height:30dvh;padding:34px 22px calc(14px + env(safe-area-inset-bottom,0px));z-index:6;background:linear-gradient(180deg,rgba(12,8,20,.76),rgba(8,5,13,.95) 38%);border-top:1px solid rgba(240,205,150,.38);box-shadow:0 -18px 44px rgba(0,0,0,.45)}"+
".snp-stage[data-mode='narration'] .snp-box,.snp-stage[data-mode='inner'] .snp-box{min-height:30dvh}"+
".snp-name{flex:0 0 auto}.snp-box .snp-text{flex:1 1 auto;min-height:0;overflow-y:auto;scrollbar-width:none}.snp-box .snp-text::-webkit-scrollbar{display:none}"+
"#sn-player-root .snp-cast.shot-wide img.snp-standee{filter:brightness(.78) saturate(.9) drop-shadow(0 8px 20px rgba(0,0,0,.5))}"+
"#sn-player-root .snp-cast.shot-close img.snp-standee{filter:brightness(1.12) saturate(1.05) drop-shadow(0 14px 30px rgba(0,0,0,.6))}"+
".snp-stage[data-mode='cg']{justify-content:center}.snp-cg-head{display:none!important}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{margin-top:0;max-height:46dvh}"+
".snp-stage[data-mode='cg'] .snp-box{position:relative;left:auto;right:auto;bottom:auto;flex:0 1 auto;margin:16px 24px 0;padding:18px 2px 6px;background:none;min-height:0;max-height:38dvh}"+
".snp-stage[data-mode='cg'] .snp-choices{position:relative;left:auto;right:auto;bottom:auto;flex:0 1 auto;margin:16px 24px 0;padding:10px 2px 6px;background:none}"+
".snp-stage[data-mode='cg'] .snp-cg-folio{margin-top:auto}"+
"@media (orientation:landscape){.snp-stage:not([data-mode='cg']) .snp-box{height:36dvh;min-height:36dvh;max-height:36dvh}}"+
/* fix-night CG最終覆寫：星空紫金襯底取代上下純黑，圖文一組置中 */
".snp-stage[data-mode='cg']{justify-content:center!important;background:radial-gradient(2px 2px at 12% 10%,rgba(246,221,174,.9) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 86% 16%,rgba(246,221,174,.7) 50%,transparent 51%),radial-gradient(2px 2px at 70% 88%,rgba(246,221,174,.6) 50%,transparent 51%),radial-gradient(100% 52% at 50% 42%,rgba(168,96,44,.42),transparent 74%),linear-gradient(180deg,#3a2148,#211331 46%,#120a20)!important}"+
"#sn-player-root .snp-stage[data-mode='cg'] img.snp-bg.cg{box-shadow:0 22px 60px rgba(0,0,0,.6);border-top:1px solid rgba(232,200,122,.65)!important;border-bottom:1px solid rgba(232,200,122,.65)!important}";
document.head.appendChild(css);
var root=document.createElement("div");root.id="sn-player-root";
document.body.appendChild(root);
var main=document.querySelector("main"); if(main)main.style.display="none";
var tab="main",cur=null,segs=[],idx=0,autoTimer=null,auto=false,cgFull=false;
var shotState={place:"",slots:[],win:0,kind:"",display:[]};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function playerNotice(msg){
  var host=root.querySelector(".snp-select,.snp-stage")||root;
  var old=host.querySelector(".snp-player-notice");if(old)old.remove();
  var d=document.createElement("div");d.className="snp-player-notice";
  d.setAttribute("role","status");d.textContent=msg;
  var tabs=host.querySelector(".snp-tabs");
  if(tabs&&tabs.nextSibling)host.insertBefore(d,tabs.nextSibling);else host.appendChild(d);
  setTimeout(function(){if(d.parentNode)d.remove();},4200);
}
document.addEventListener("astra-player-notice",function(e){
  if(e&&e.detail&&e.detail.message)playerNotice(e.detail.message);});
function chapterList(){bbStop(true);stopAuto();replayState=null;
  try{if(window.AstraStoryNewReader&&window.AstraStoryNewReader.setMusicPosition)
    window.AstraStoryNewReader.setMusicPosition(null,-1);}catch(e){}
  var read=mainRead(),st=reader(),p=pos();
  var ids=tab==="main"?F.CHAPTERS:F.SIDES;
  var anyError=ids.some(function(id){
    return secError(document.getElementById(id));});
  /* fixes-t error 過度遮罩：載入失敗時，已解鎖/已讀章節保留標題
     （主線用 CH_TITLES、支線用先前成功載入時快取的已知標題），
     未解鎖仍遮罩防劇透；狀態分清已讀/進度/未解鎖＋暫時無法載入，
     玩家知道自己讀到哪。快取只存已解鎖標題、依玩家隔離。 */
  var titleCacheKey="astra-story-known-titles-v1:"+F.playerKeyFor(playerName());
  var titleCache={};
  try{titleCache=JSON.parse(localStorage.getItem(titleCacheKey)||"{}")||{};}catch(e){}
  var listCtx=sideCtx();
  var rows=ids.map(function(id){
    var sec=document.getElementById(id); if(!sec)return"";
    var done=tab==="main"?read.indexOf(id)>=0:!!(st.sideRead&&st.sideRead[id]);
    var open=done||(tab==="main"?F.chapterUnlocked(id,read)
      :F.sideUnlocked(id,read,st.sideRead||{},listCtx));
    var at=posOf(p,id);
    if(secUnavailable(sec)){
      var known=open?(titleCache[id]||
        (tab==="main"&&F.CH_TITLES?F.CH_TITLES[F.CHAPTERS.indexOf(id)]:"")):"";
      var estate=!open?(F.CHAPTER_PENDING&&F.CHAPTER_PENDING[id]?"待續":"🔒 未解鎖"):
        ((done?"✓ 已讀完":(at>0?"讀到第 "+(at+1)+" 段":"未讀"))+
         (secError(sec)?"・暫時無法載入":""));
      return '<button class="snp-row locked" data-id="'+id+
        '" aria-disabled="true"><span class="t">'+esc(known||"？？？")+'</span>'+
        '<span class="s">'+estate+"</span></button>";
    }
    if(open&&titleOf(sec))titleCache[id]=titleOf(sec);
    var state=done?"✓ 已讀完":(!open?(F.CHAPTER_PENDING&&F.CHAPTER_PENDING[id]?"待續":"🔒 未解鎖"):(at>0?"讀到第 "+(at+1)+" 段":"未讀"));
    return '<button class="snp-row'+(open?"":" locked")+'" data-id="'+id+'"'+(open?"":' aria-disabled="true"')+'>'+
      '<span class="t">'+esc(open?titleOf(sec):"？？？")+'</span><span class="s">'+state+"</span></button>"; /* 未解鎖標題遮罩防劇透 */
  }).join("");
  try{localStorage.setItem(titleCacheKey,JSON.stringify(titleCache));}catch(e){}
  var errBanner=anyError?'<div class="snp-error-banner" role="alert">'+
    "故事載入失敗，請稍後再試。你的閱讀進度還在，不會消失。</div>":"";
  var last=p.last,hadLast=!!p.last,cont="";
  var readNow=mainRead();
  if(last&&readNow.indexOf(last)>=0){
    var li=F.CHAPTERS.indexOf(last),foundNext=false;
    for(var ci=li+1;ci<F.CHAPTERS.length;ci++)
      if(readNow.indexOf(F.CHAPTERS[ci])<0&&isOpen(F.CHAPTERS[ci])){last=F.CHAPTERS[ci];foundNext=true;break;}
    if(!foundNext){var firstUnread=F.CHAPTERS.filter(function(id){return readNow.indexOf(id)<0&&isOpen(id);})[0];last=firstUnread||null;}
  }
  var sideDone=last&&st.sideRead&&st.sideRead[last];
  if(!last||sideDone||!document.getElementById(last)||!isOpen(last)){
    last=F.CHAPTERS.filter(function(id){return readNow.indexOf(id)<0&&isOpen(id);})[0]||null;}
  if(last&&document.getElementById(last)&&isOpen(last)){
    var lsec=document.getElementById(last);
    cont='<button class="snp-continue" id="snp-cont">▶ '+(posOf(p,last)>0?"繼續閱讀":"開始閱讀")+'・'+esc(titleOf(lsec))+"</button>";
  }
  root.innerHTML='<div class="snp-select"><p class="snp-sub" style="margin:0;letter-spacing:.28em;font-weight:800">ASTRA:INK</p><h1>FIRST ORBIT</h1>'+
    '<p class="snp-sub">從招募開始，一步一步陪他們走到出道舞台。</p>'+errBanner+cont+
    '<div class="snp-tabs"><button class="snp-tab'+(tab==="main"?" on":"")+'" data-tab="main">主線故事</button>'+
    '<button class="snp-tab'+(tab==="side"?" on":"")+'" data-tab="side">支線故事</button></div>'+rows+"</div>";
  root.querySelectorAll(".snp-tab").forEach(function(b){
    b.onclick=function(){tab=b.dataset.tab;chapterList();};});
  root.querySelectorAll(".snp-row").forEach(function(b){
    b.onclick=function(){
      if(b.classList.contains("locked")){
        playerNotice(secError(document.getElementById(b.dataset.id))
          ?"故事載入失敗，請稍後再試。"
          :(F.CHAPTER_PENDING&&F.CHAPTER_PENDING[b.dataset.id]
            ?(F.CHAPTER_PENDING_NOTE||"下一章還在路上。")
            :"這段故事尚未展開。"));return;}
      openChapter(b.dataset.id);};});
  var c=document.getElementById("snp-cont");
  if(c)c.onclick=function(){openChapter(last,true);};
}
function openChapter(id,resume){
  if(!isOpen(id)){chapterList();return false;} /* 深連結/續讀/程式呼叫皆不可繞過解鎖 */
  cur=document.getElementById(id); if(!cur)return false;
  var rs=reader();
  var done=F.CHAPTERS.indexOf(id)>=0?mainRead().indexOf(id)>=0:
    !!(rs.sideRead&&rs.sideRead[id]);
  replayState=done?{id:id,owner:F.playerKeyFor(playerName()),choices:Object.create(null)}:null;
  segs=segments(cur);
  if(!segs.length){chapterList();return false;}
  var p=pos(); idx=replaying(id)?0:cleanIdx(posOf(p,id),Math.max(segs.length-1,0));
  render();
}
function stopAuto(){auto=false;clearInterval(autoTimer);autoTimer=null;}
function render(){
  stopAutoKeep();
  if(idx>=segs.length)return finish();
  var s=segs[idx]; savePos(cur.id,idx);
  /* 音樂跟著播放器頁面走（章節＋錨點），不靠被隱藏長頁的捲動判定 */
  try{if(window.AstraStoryNewReader&&window.AstraStoryNewReader.setMusicPosition)
    window.AstraStoryNewReader.setMusicPosition(cur.id,
      s.musicAnchor==null?-1:s.musicAnchor);}catch(e){}
  var isCg=!!(s.bg&&s.bg.indexOf("assets/cg/")===0);
  var castNames=isCg?[]:(s.cast||[]); /* cast為唯一權威（舞台類場景才入鏡站位） */
  /* fixes-ac 演出邏輯（共用，適用所有劇情；D1 未批准，
     2A-8A 有條件批准範圍內的構圖收斂，非最終美術）：
     1) 同場景全員同框、固定舞台隊形與臉部錨點，說話者臉
        完整入畫；換說話者只變明暗，不重排/不縮放/不切窗。
     2) 建立鏡頭（場景進入）與中景同框同站位，差別只在
        說話者明暗焦點；單人近景為特寫套獨立鏡頭。
     3) 多人只用同規格半身套（default）；特寫套不混多人半身。
        半身表情差分/日常服人物圖缺口明列報告，不硬拼素材。
     4) 日常場景缺日常服人物圖：舞台姿勢不假裝站在宿舍/錄音室，
        改固定切入框（暫時演出，缺口見報告），框不移動。 */
  var presentCast=(s.present||[]).filter(function(n){return CAST[n];});
  var dailyShot=!isCg&&!castNames.length&&s.type==="dialogue"&&
    s.speaker&&CAST[s.speaker]&&presentCast.indexOf(s.speaker)>=0;
  /* 固定舞台隊形（依人物圖姿勢：舉手/指向朝外、中央兩人手臂
     朝下不遮臉），不隨說話者/present 排序變動；同地點成員
     進出只增刪槽位、保留相對站位。FACE_X 為各 default 人物圖
     臉部中心在圖寬的比例（實測），LAYER 為固定前後層級。 */
  var FORMATION=["夏曜安","白予澈","沈律衡","陸燼"];
  var FACE_X={"夏曜安":.40,"白予澈":.55,"沈律衡":.58,"陸燼":.62,"林夏生":.45,"白小栞":.51,"沈蘭":.52};
  var LAYER={"夏曜安":2,"白予澈":4,"沈律衡":3,"陸燼":1,"林夏生":2,"白小栞":2,"沈蘭":2};
  /* fixes-ad 站位求解：LEFTS 為 fig 左緣(vw)，faceX=left+FACE_X*W。
     出血<=3vw(12px)、pair 重疊 17vw(66px)、寬鏡重疊<=25vw(98px)；
     舊 FACES 14/39/64/87+62vw 出血 -78/+102px、重疊 124-142px。 */
  var LEFTS={2:[-3,43],3:[-2,25,52],4:[-2,17,36,55]};
  var WIDTHS={2:60,3:50,4:44};
  var place=s.placeKey||s.bg||"";
  var formation=function(list){return list.slice().sort(function(a,b){
    var ia=FORMATION.indexOf(a),ib=FORMATION.indexOf(b);
    return (ia<0?99:ia)-(ib<0?99:ib);});};
  var castSet=castNames.length?castNames:presentCast;
  if(shotState.place!==place||!shotState.slots.length){
    shotState={place:place,slots:formation(castSet),win:0,enteredIdx:idx};
  }else{
    var kept=shotState.slots.filter(function(n){return castSet.indexOf(n)>=0;});
    var added=formation(castSet.filter(function(n){return kept.indexOf(n)<0;}));
    shotState.slots=formation(kept.concat(added));
  }
  var slots=shotState.slots;
  var shotKind="",display=[];
  if(!isCg&&castNames.length){
    /* fixes-ad 分鏡共用邏輯（storyboard shotFor）：對話雙人
       分鏡不擠壓、旁白/建立全員寬鏡、單人特寫獨立鏡頭；
       同鏡頭內站位/比例/錨點/層級穩定，發言只變明暗。 */
    var SB2=window.AstraStoryboard;
    /* 20270101ai：玩家台詞的對話對象＝同場景相鄰成員台詞說話者
       （先看下一句、再看上一句），單人對話只出對象不四人同框 */
    var counterpart="";
    if(s.type==="dialogue"&&MEMBERS.indexOf(s.speaker)<0){
      for(var ci=idx+1;ci<Math.min(segs.length,idx+4)&&!counterpart;ci++)
        if(segs[ci].bg===s.bg&&MEMBERS.indexOf(segs[ci].speaker)>=0)counterpart=segs[ci].speaker;
      for(var cj=idx-1;cj>=Math.max(0,idx-4)&&!counterpart;cj--)
        if(segs[cj].bg===s.bg&&MEMBERS.indexOf(segs[cj].speaker)>=0)counterpart=segs[cj].speaker;
    }
    var shot=SB2&&SB2.shotFor?SB2.shotFor(slots,s.speaker||"",s.type,
      idx===shotState.enteredIdx,counterpart)
      :{kind:slots.length===1?"solo":"med",display:slots.slice(0,4)};
    shotKind=shot.kind;display=shot.display;
  }
  /* fixes-standee 鏡頭語意（遠/中/近）：旁白·獨白=遠景全員
     （場景與文字為焦點，人物壓暗退後）；一般對話=中景雙人；
     情緒節點（收起玩笑/低聲/安靜接話/忽然看向觀眾席）=說話者
     近景特寫。回憶敘述與散場空舞台不貼立繪（人不在當下畫面）。 */
  if(!isCg&&display.length&&(s.type==="narration"||s.type==="inner")&&
     /平常開演前|空下來的舞台|觀眾陸續離席/.test(s.text||"")){
    display=[];shotKind="";
  }else if(!isCg&&s.type==="dialogue"&&MEMBERS.indexOf(s.speaker)>=0&&
     /收起玩笑|安靜了一會兒|忽然看向觀眾席|認真地看著台下/.test(s.text||"")){
    display=[s.speaker];shotKind="close";
  }else if(!isCg&&display.length&&(s.type==="narration"||s.type==="inner"||s.type==="choice")){
    shotKind="wide";
  }
  var prevDisplay=shotState.display||[];
  shotState.kind=shotKind;shotState.display=display.slice();
  var hasSpeaker=s.type==="dialogue"&&display.indexOf(s.speaker)>=0;
  var standee=display.length?'<div class="snp-cast shot-'+shotKind+
    (hasSpeaker?" has-speaker":"")+
    '" data-n="'+display.length+'">'+display.map(function(n,i){
      var expr=((shotKind==="solo"&&(MEMBERS.indexOf(n)>=0||EXPR_MAP[n]))||EXPR_MAP[n])?
        (s.exprs&&s.exprs[n]):"default"; /* 多人同規格半身套不混特寫；林夏生表情套同畫布可多人切換不跳動 */
      var style="",faceX="";
      /* fixes-standee 全身 cutout 站位：同地板基線（bottom 一致，
         對話框漸層可遮小腿下緣、不遮臉）、高度依身高比例
         沈187陸184白183夏176（夏明顯最矮）；遠景全員較小退後、
         中景雙人、近景單人放大。站位固定隊形不隨說話者重排，
         說話者只變亮+前層+微放大。 */
      var hs=HEIGHT_SCALE[n]||1;
      /* 2027-01-01 蓮糾正：框在人物前面遮下半身，人物站在場景
         地板（腳底在框後方低處），不得把人物抬到框上緣、腳踩框。
         b=腳底距畫面底（框高30dvh，腳在框後），h 相應放大保頭部位置。 */
      /* 2027-01-01 蓮糾正四人右邊三個很擠：四人鏡頭縮小一號
         (wide/est h70->57、med h74->61，w 同步收窄)，中心均分
         15.5/38.5/61.5/84.5vw 拉開間距；同地板 b 不變、身高比例不變、
         對話框仍在人物前面遮下半身。 */
      var LAYOUT={wide:{h:57,b:4,lefts:{4:[-24.5,-1.5,21.5,44.5],3:[-30,2,34],2:[-24,28],1:[2]},w:{4:80,3:96,2:100,1:96}},
        pair:{h:78,b:3,lefts:{2:[-28,28],1:[-2]},w:{2:104,1:104}},
        close:{h:80,b:3,lefts:{1:[-4]},w:{1:108}},
        solo:{h:80,b:3,lefts:{1:[-4]},w:{1:108}}, /* fix-night 同房間單人錨點統一不跳格 */
        est:{h:57,b:4,lefts:{4:[-24.5,-1.5,21.5,44.5],3:[-30,2,34],2:[-24,28],1:[2]},w:{4:80,3:96,2:100,1:96}},
        med:{h:61,b:3.5,lefts:{4:[-26.5,-3.5,19.5,42.5],3:[-32,0,32],2:[-26,26],1:[0]},w:{4:84,3:100,2:104,1:100}}};
      var lay=LAYOUT[shotKind]||LAYOUT.med;
      var cnt=display.length;
      var left=(lay.lefts[cnt]||lay.lefts[1])[i];
      var wid=(lay.w[cnt]||40);
      if(left==null){left=50-wid/2;}
      faceX=+(left+(FACE_X[n]!=null?FACE_X[n]:.5)*wid).toFixed(1);
      var speaking=(n===s.speaker&&s.type==="dialogue");
      style=' style="left:'+left.toFixed(1)+'vw;width:'+wid+'vw;height:'+
        (lay.h*hs).toFixed(1)+'dvh;bottom:'+lay.b+'dvh;z-index:'+
        (speaking?5:(LAYER[n]!=null?LAYER[n]:2))+
        (speaking?';transform:scale(1.03);transform-origin:50% 100%':';transform:none')+'"'; /* fo-v2: solo CSS translateX(-50%) 不得殘留到 inline layout（玩家台詞對象切臉修正） */
      return '<span class="snp-fig'+(prevDisplay.indexOf(n)<0?" enter":"")+'" data-name="'+esc(n)+'"'+
        (faceX!==""?' data-face-x="'+faceX+'"':"")+style+'>'+
        '<img class="snp-standee'+(n===s.speaker&&s.type==="dialogue"?" speaking":"")+
        '" src="'+standeeSrc(n,expr,s.bg)+'" alt="'+esc(n)+
        '" onerror="this.style.display=\'none\'"></span>';
    }).join("")+"</div>":"";
  var mode=isCg?"cg":(s.type==="choice"?"choice":
    ((display.length||dailyShot)&&s.type==="dialogue"?"dialogue":s.type));
  var bust="";
  /* fixes-ae 日常全幅接入：說話者有日常全幅圖時，cutin 改全幅
     日常照片（日常服、自身場景烘焙，cover 填滿）而非舞台服
     人物圖站進日常場景；依場景關鍵字對景選圖。沈律衡無日常
     全幅，維持人物圖暫時演出明標（缺口不硬拼）。 */
  var DAILY_FULL={"陸燼":{dorm:"assets/daily/lujin-daily-sofa-cat.jpg",
      studio:"assets/daily/lujin-daily-studio-score.jpg",
      window:"assets/daily/lujin-daily-window-book.jpg"},
    "白予澈":{dorm:"assets/daily/baiyuche-daily-chess.jpg",
      studio:"assets/daily/baiyuche-daily-studio-desk.jpg",
      window:"assets/daily/baiyuche-daily-tea.jpg",
      library:"assets/daily/baiyuche-daily-library.jpg"},
    "夏曜安":{dorm:"assets/daily/xiayaoan-daily-pajama-game.jpg",
      cafe:"assets/daily/xiayaoan-daily-cafe.jpg",
      window:"assets/daily/xiayaoan-daily-bookstore.jpg"}};
  var dailyFull="";
  if(dailyShot&&DAILY_FULL[s.speaker]){
    var bgk=String(s.bg||"")+" "+String(s.placeKey||"");
    var dm=DAILY_FULL[s.speaker];
    dailyFull=/studio|recording|錄音/.test(bgk)&&dm.studio?dm.studio
      :/cafe|咖啡/.test(bgk)&&dm.cafe?dm.cafe
      :/library|書房/.test(bgk)&&dm.library?dm.library
      :/window|窗/.test(bgk)&&dm.window?dm.window:(dm.dorm||"");
  }
  if(dailyShot){
    var others=presentCast.filter(function(n){return n!==s.speaker;}).slice(0,3);
    /* fixes-af 去浮卡：日常全幅圖作 CG 式全幅場景（人物與自身
       場景烘焙，不冒充去背人物圖、不縮成圓角小框）；無日常圖者
       用已驗 alpha 去背人物圖大比例站入語意場景（左/中/右依
       在場順序），不帶背景矩形。暫時演出明標保留供盤點。
       在場其他人改統一頭像圓框（金環 44px），不再直式小卡。 */
    var AVATAR={"陸燼":"viren","白予澈":"silas","夏曜安":"nova","沈律衡":"noir"};
    var slotSide=others.length?"left":"center";
    bust=(dailyFull
      ?'<div class="snp-cutin snp-daily-scene" data-temporary="daily-fullframe"><img class="daily-full" src="'+
        dailyFull+'" alt="" onerror="this.style.display=\'none\'"></div>'
      :'<div class="snp-cutin snp-daily-standee" data-outfit="daily" data-side="'+slotSide+'"><img src="'+
        standeeSrc(s.speaker,s.exprs&&s.exprs[s.speaker],String(s.bg||"")+" daily")+'" alt="'+esc(s.speaker)+
        '" onerror="this.style.display=\'none\'"></div>')
      +(others.length?'<div class="snp-cutin-others" aria-label="在場">'+
      others.map(function(n){var av=AVATAR[n]?"assets/group/avatar-"+AVATAR[n]+".jpg":standeeSrc(n,"default");
        return '<span class="chip"><img src="'+av+'" alt="'+esc(n)+
        '" onerror="this.style.display=\'none\'"><i>'+esc(n)+
        "</i></span>";}).join("")+
      "</div>":"");
  }
  var name="";
  if(s.type==="dialogue"&&s.speaker)
    name='<div class="snp-name">'+esc(s.speaker)+"</div>";
  var bodyText=s.text||"";
  if(s.type==="dialogue"){
    var qi=bodyText.search(/[「『]/);
    if(qi>=2&&qi<=28)
      bodyText='<span class="snp-lead">'+esc(bodyText.slice(0,qi))+"</span>"+esc(bodyText.slice(qi));
    else bodyText=esc(bodyText);
  }else bodyText=esc(bodyText);
  var body='<div class="snp-text'+(s.type==="inner"?" inner":"")+'">'+bodyText+"</div>";
  var orn=isCg?'<div class="snp-cg-orn" aria-hidden="true">✦</div>':"";
  var folio=isCg?'<div class="snp-cg-folio"><span>'+(idx+1)+' / '+segs.length+'</span><span class="folio-hint">⛶ 放大</span><span class="folio-next">▾</span></div>':"";
  var choices=s.type==="choice"?'<div class="snp-choices">'+
    (s.prompt?'<p class="snp-choice-prompt">'+esc(s.prompt)+"</p>":"")+
    s.opts.map(function(o,i){
    var first=!replaying(cur.id)&&(reader().choices||{})[s.gid];
    return '<button class="snp-choice" data-i="'+i+'"'+
      (first&&first.key!==o.key?' disabled aria-disabled="true"':'')+
      '>'+esc(o.text.replace(/^[A-D][.、]\s*/,''))+"</button>";
  }).join("")+"</div>":"";
  /* fixes-ag CG 單一鏡頭：不再組裝語意場景襯底與人物圖 plate
     ——那是分層拼貼。CG 本身就是這一頁的完整畫面，文字層壓在
     畫面下緣溶入處。鏡頭依語意：換圖/旁白定場 establish、
     內心與對話緩推 push、選項落定 settle、同圖旁白延續 hold
     微漂移。規則適用所有 CG 章節與未來素材。 */
  var prevSeg=idx>0?segs[idx-1]:null;
  var cgSame=!!(isCg&&prevSeg&&prevSeg.bg===s.bg);
  var cgShot=!isCg?"":(s.type==="choice"?"settle"
    :!cgSame?"establish"
    :(s.type==="inner"||s.type==="dialogue")?"push":"hold");
  /* fixes-t 舞台取景：有人物人物圖時舞台背景拉近（拱門星空不再占上半屏），
     無人物建立鏡頭保留完整拱門；焦點 object-position 同 style 合併 */
  var bgStyle=(!isCg&&s.focus!=null?"object-position:"+s.focus+"% "+(s.focusY!=null?s.focusY:38)+"%;":"")+ /* fixes-z 子空間取景 y */
    (!isCg&&castNames.length&&s.bg&&s.bg.indexOf("ui-bg-stage")>=0?
     "transform:scale(1.3);transform-origin:50% 12%;" /* fixes-ac 舞台取景改拱門/星軌/聚光燈填上半，不再台階地板空場 */:"");
  var card=(idx===0&&s.type!=="choice")?'<div class="snp-titlecard"><div class="k">ASTRA:INK</div><div class="t'+(titleOf(cur).length>12?' long':'')+'">'+esc(titleOf(cur))+'</div><div class="line"></div></div>':"";
  var ambKind=/stage|livehouse|concert|舞台/.test(String(s.bg||"")+String(s.placeKey||""))?"stage"
    :/dorm|living|kitchen|宿舍|客廳|廚房/.test(String(s.bg||"")+String(s.placeKey||""))?"home"
    :/studio|recording|錄音/.test(String(s.bg||"")+String(s.placeKey||""))?"studio"
    :/cafe|bookstore|咖啡|書店/.test(String(s.bg||"")+String(s.placeKey||""))?"cafe"
    :/city|street|night|城市/.test(String(s.bg||"")+String(s.placeKey||""))?"city":"home";
  root.innerHTML='<div class="snp-stage'+(cgFull&&isCg?" cg-full":"")+'" data-mode="'+mode+'" data-tod="'+(s.tod||"")+'" data-amb="'+ambKind+'"'+(isCg?' data-cgshot="'+cgShot+'" data-cgtype="'+s.type+'"':"")+'>'+
    (isCg?'<div class="snp-cg-head"><div class="k">ASTRA:INK · FIRST ORBIT</div><div class="t">'+esc(titleOf(cur))+'</div><div class="line"></div></div>':"")+
    '<img class="snp-bg'+(isCg?" cg":"")+'"'+(bgStyle?' style="'+bgStyle+'"':"")+' onerror="this.onerror=null;this.src=\'assets/scene/city-002c-celoria-skyline-night.jpg\'" src="'+(s.bg||CH_BG[cur.id]||"assets/scene/city-002c-celoria-skyline-night.jpg")+'" alt="">'+
    '<div class="snp-shade"></div>'+(isCg?"":'<div class="snp-ambient" data-kind="'+ambKind+'" aria-hidden="true"></div>')+standee+bust+(isCg?"":'<div class="snp-fg" aria-hidden="true"></div>')+
    '<div class="snp-prog"><i style="transform:scaleX('+((idx+1)/segs.length)+')"></i></div>'+
    '<div class="snp-top"><button class="snp-btn snp-iconbtn" id="snp-back" aria-label="回到章節">‹</button>'+
    '<span class="ttl">'+esc((replaying(cur.id)?"劇情回顧｜":"")+titleOf(cur))+"</span>"+
    (isCg?'<button class="snp-btn snp-iconbtn" id="snp-cgfull" aria-label="放大CG看完整構圖" title="放大CG看完整構圖">⛶</button>':"")+
    '<button class="snp-btn snp-iconbtn" id="snp-menu" aria-label="劇情選單">☰</button></div>'+
    choices+
    (s.type==="choice"?"":'<div class="snp-box" id="snp-box">'+name+body+
    (isCg?orn:'<div class="snp-next">▾</div>')+'</div>')+
    (isCg&&!cgFull?folio:"")+card+
    (cgFull&&isCg?'<div class="snp-cgfull-hint">完整構圖・點任意處返回</div>':"")+
    "</div>";
  document.getElementById("snp-back").onclick=function(e){e.stopPropagation();stopAuto();chapterList();};
  var tc=root.querySelector(".snp-titlecard");
  if(tc)tc.onclick=function(e){e.stopPropagation();tc.remove();};
  var cf=document.getElementById("snp-cgfull");
  if(cf)cf.onclick=function(e){e.stopPropagation();cgFull=!cgFull;render();};
  document.getElementById("snp-menu").onclick=function(e){e.stopPropagation();openMenu();};
  root.querySelectorAll(".snp-choice").forEach(function(b){
    b.onclick=function(e){e.stopPropagation();
      if(b.disabled)return;root.querySelectorAll(".snp-choice").forEach(function(x){x.disabled=true;});
      b.classList.add("picked");
      var o=s.opts[+b.dataset.i];
      if(replaying(cur.id)){
        /* 不觸發 DOM 原選項 click，也不入正式 reader/affinity/confession。 */
        replayState.choices[s.gid]={key:o.key,text:o.text};
      }else{
        var first=(reader().choices||{})[s.gid];
        if(first&&first.key!==o.key){render();return;}
        if(o.btn)o.btn.click();
        var confirmed=(reader().choices||{})[s.gid];
        if(!confirmed||confirmed.key!==o.key){render();return;}
      }
      var gid=s.gid;segs=segments(cur);
      var at=segs.findIndex(function(x){return x.type==="choice"&&x.gid===gid;});
      idx=(at>=0?at:idx)+1; setTimeout(render,320);};});
  var boxEl=document.getElementById("snp-box");
  if(boxEl)boxEl.onclick=function(e){e.stopPropagation();idx++; render();};
  var stageEl=root.querySelector(".snp-stage");
  if(stageEl)stageEl.onclick=function(e){if(e.target.closest("button,.snp-choices,.snp-titlecard,.snp-menu,.snp-history"))return;
    if(cgFull){cgFull=false;render();return;}
    if(s.type!=="choice"){idx++;render();}};
  mountBoards(root.querySelector(".snp-stage"),s.bg,cur.id,s.focus,s.focusY);
  if(auto)startAuto();
}
function stopAutoKeep(){clearInterval(autoTimer);autoTimer=null;}
function startAuto(){stopAutoKeep();
  autoTimer=setInterval(function(){
    if(segs[idx]&&segs[idx].type==="choice"){stopAuto();render();return;}
    idx++;render();},Math.min(6500,Math.max(2400,((segs[idx]&&segs[idx].text)||"").length*60)));}
function toggleAuto(){auto=!auto;render();}
function skipRead(){
  /* 跳過已讀：整章已讀完→直接到結算；未讀完→跳到自己到過的最遠段，
     但停在第一個未答選項前，不跳過未讀/未選內容 */
  var read=mainRead(),st=reader();
  var done=F.CHAPTERS.indexOf(cur.id)>=0?read.indexOf(cur.id)>=0:!!(st.sideRead&&st.sideRead[cur.id]);
  if(done){idx=segs.length;render();return;}
  var target=Math.min(posMax(pos(),cur.id),segs.length-1);
  for(var i=idx;i<=target;i++){
    if(segs[i]&&segs[i].type==="choice"&&!(st.choices&&st.choices[segs[i].gid])){
      target=i;break;}
  }
  idx=Math.max(idx,target);render();
}
function openMenu(){
  var d=document.createElement("div");d.className="snp-menu";
  d.innerHTML='<div class="snp-menu-panel">'+
    '<button id="snp-m-hist">劇情回顧</button>'+
    '<button id="snp-m-auto" class="'+(auto?"on":"")+'">自動播放'+(auto?"・開":"")+'</button>'+
    '<button id="snp-m-skip">跳過已讀</button>'+
    '<button id="snp-m-close">關閉</button></div>';
  root.firstChild.appendChild(d);
  d.onclick=function(e){if(e.target===d)d.remove();};
  d.querySelector("#snp-m-close").onclick=function(){d.remove();};
  d.querySelector("#snp-m-hist").onclick=function(){d.remove();history();};
  d.querySelector("#snp-m-auto").onclick=function(){d.remove();toggleAuto();};
  d.querySelector("#snp-m-skip").onclick=function(){d.remove();skipRead();};
}
function history(){
  var html=segs.slice(0,idx+1).filter(function(s){return s.type!=="choice";})
    .map(function(s){return "<p>"+(s.speaker?'<span class="who">'+esc(s.speaker)+"：</span>":"")+
      esc(s.text)+"</p>";}).join("");
  var d=document.createElement("div");d.className="snp-history";
  d.innerHTML='<button class="snp-btn" id="snp-hclose">← 返回劇情</button>'+html;
  root.firstChild.appendChild(d);
  d.querySelector("#snp-hclose").onclick=function(){d.remove();};
}
function finish(){
  bbStop(true);stopAuto();
  var btn=cur.querySelector(".sn-done-btn");
  var readNow=mainRead(),stNow=reader();
  var already=F.CHAPTERS.indexOf(cur.id)>=0?readNow.indexOf(cur.id)>=0
    :!!(stNow.sideRead&&stNow.sideRead[cur.id]);
  var isGrowth=F.GROWTH_SIDES&&F.GROWTH_SIDES.indexOf(cur.id)>=0;
  var fs0=isGrowth&&F.sideFrontState?F.sideFrontState(cur.id,mainRead(),stNow.sideRead,stNow.sideFront):null;
  var frontOnly0=!!(fs0&&fs0.isGrowth&&!fs0.fullyUnlocked&&!fs0.complete);
  /* 成長前段（主線ch11以下後段未開、或sideFront已記錄）完成鈕停用
     不是選項未答：不誤報「還有選擇未完成」，不提前寫sideFront */
  var inReplay=replaying(cur.id);
  var blocked=btn&&btn.disabled&&!already&&!frontOnly0;
  savePos(cur.id,blocked?Math.max(segs.length-1,0):0); /* 回顧不寫入游標 */
  if(!inReplay&&btn&&!btn.disabled)btn.click(); /* 原結算：已讀/獎勵/解鎖/記憶 */
  var isMain=F.CHAPTERS.indexOf(cur.id)>=0;
  var ni=isMain?F.CHAPTERS.indexOf(cur.id)+1:-1;
  var next=ni>0&&ni<F.CHAPTERS.length?F.CHAPTERS[ni]:null;
  var nextOpen=next&&F.chapterUnlocked(next,mainRead());
  var stAfter=reader(); /* 結算後重讀sideFront，訊息依最新狀態 */
  var fs=isGrowth&&F.sideFrontState?F.sideFrontState(cur.id,mainRead(),stAfter.sideRead,stAfter.sideFront):null;
  var frontOnly=!!(fs&&fs.isGrowth&&!fs.fullyUnlocked);
  var head=inReplay?"・劇情回顧":frontOnly?"・前段讀完":"・讀完";
  var note=inReplay?"劇情回顧完成；正式選擇與進度不變。":frontOnly?(F.FRONT_DONE_NOTE||"前段讀完了。後面的故事，會隨著主線往前走，在合適的時候展開。")
    :already?(isMain?"這一章已經讀完了。":"這一篇已經讀完了。")
    :(blocked?"還有一個選擇等著你，選完再往下走。"
    :isMain?(nextOpen?"星墨 +"+((F.REWARDS&&F.REWARDS.chapter)||100)+"，下一章《"+titleOf(document.getElementById(next))+"》已展開。"
      :(next&&F.CHAPTER_PENDING&&F.CHAPTER_PENDING[next]
        ?"星墨 +"+((F.REWARDS&&F.REWARDS.chapter)||100)+"。"+(F.CHAPTER_PENDING_NOTE||"")
        :"星墨 +"+((F.REWARDS&&F.REWARDS.chapter)||100)+"。"))
    :"星墨 +"+((F.REWARDS&&F.REWARDS.side)||50)+"。");
  var endIsCg=(CH_BG[cur.id]||"").indexOf("assets/cg/")===0;
  root.innerHTML='<div class="snp-stage" data-mode="'+(endIsCg?"cg":"transition")+'">'+

    '<img class="snp-bg'+(endIsCg?" cg":"")+'" src="'+
    (CH_BG[cur.id]||"assets/ui/ui-bg-stage-portrait.jpg")+'" alt="">'+
    '<div class="snp-end">'+
    '<h2 style="position:relative;z-index:2">'+esc(titleOf(cur))+head+'</h2>'+
    "<p>"+note+"</p>"+
    (nextOpen?'<button id="snp-next">下一章 →</button>':"")+
    '<button id="snp-list">回到章節選擇</button>'+
    '<div class="snp-cg-folio" style="position:static;margin-top:18px;width:100%"><span>ASTRA:INK</span><span>FIRST ORBIT</span></div></div></div>';
  var nb=document.getElementById("snp-next");
  if(nb)nb.onclick=function(){openChapter(next);};
  document.getElementById("snp-list").onclick=chapterList;
}
window.AstraStoryPlayer={open:openChapter,list:chapterList,boards:BOARDS,promo:PROMO,promoPool:promoPool,promoTier:promoTier,version:VERSION,cleanIdx:cleanIdx,posKey:posKey,reader:reader,skipRead:skipRead,state:function(){return{idx:idx,segs:segs,cur:cur&&cur.id,shot:{kind:shotState.kind,slots:shotState.slots.slice(),win:shotState.win,display:shotState.display.slice()}};},
  segments:function(id){return segments(document.getElementById(id));},
  sceneFor:sceneFor,sceneCandidate:sceneCandidate,isOpen:isOpen,mainRead:mainRead};
/* 深連結：#ch00 直達章節、#side-stories 開支線分頁。
   P0修復：等 flow 在 DOMContentLoaded 完成選項轉換/完成列建立後
   才開啟，否則深連結進章時選項未轉換、結算鈕不存在。
   gate shell 則等 astra-story-gate-ready。 */
function bootPlayer(){
  var h=(location.hash||"").replace("#","");
  if(h==="side-stories"){tab="side";chapterList();return;}
  if(h&&document.getElementById(h)&&(F.CHAPTERS.indexOf(h)>=0||F.SIDES.indexOf(h)>=0)){
    var read=mainRead(),st=reader();
    var open=F.CHAPTERS.indexOf(h)>=0?F.chapterUnlocked(h,read)
      :F.sideUnlocked(h,read,st.sideRead||{},sideCtx());
    if(open){openChapter(h,true);return;}
  }
  chapterList();
}
/* 20270101a s 獨立複審 P1：線上 t 基底故事頁未載入
   astra-storyboard.js（work 故事頁有 script tag、線上沒有），
   直接換 player 會讓 presence/shotFor 靜默降級。缺席時由
   player 自行載入同版 storyboard 再 boot；載入失敗/逾時照常
   boot（既有 guard 降級），不擋閱讀。呈現層 only。 */
function startBoot(){
  if(!document.getElementById("ch00")&&document.getElementById("sn-gate-body")
     &&!window.AstraStoryGateReady){
    window.addEventListener("astra-story-gate-ready",bootPlayer,{once:true});
    setTimeout(function(){if(!root.innerHTML)bootPlayer();},20000);
  }else if(document.readyState==="loading"){
    document.addEventListener("DOMContentLoaded",bootPlayer);
  }else bootPlayer();
}
if(!window.AstraStoryboard&&document.createElement){
  var booted=false,bootOnce=function(){if(!booted){booted=true;startBoot();}};
  var sb=document.createElement("script");
  sb.src="astra-storyboard.js?v="+VERSION;
  sb.onload=bootOnce;sb.onerror=bootOnce;
  setTimeout(bootOnce,3000);
  (document.head||document.documentElement).appendChild(sb);
}else startBoot();
})();
