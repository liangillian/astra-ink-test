/* ASTRA:INK 日常陪伴主畫面（定案 A「經典雜誌」整合，2027-01-01）
   來源：evidence-20270101/home-prototype-final-a（蓮確認定案，未部署版）
   整合方式：只換主頁呈現與導覽。入口沿用既有 [data-mh] 實際點擊、
   朋友圈 AstraMoments、底部導覽 ly-nav（故事/探索/訊息/主頁/抽卡/行程/收藏）
   保留不重複；星軌只放不與底欄重複的特色入口（陪伴場景/成員/音樂/動態/公司）。
   不改劇情/存檔/數值/後端/其他頁面；已刪小遊戲不加回；舊八入口不加回。
   舞台以 390×756 定案構圖等比縮放置中（避開 BGM 列與底欄），場景全幅鋪底，
   臉不裁、姓名直排宋體真嵌入、立繪依身高與場景地板定位。 */
(function () {
  "use strict";
  if (window.__astraDailyHud) return;
  window.__astraDailyHud = "20270101bc-final-a";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var A = "assets/";

  var PERIODS = [
    { id:'morning', label:'晨', word:'清晨', schedTime:'09:00', sched:'公司晨會' },
    { id:'afternoon', label:'午', word:'午后', schedTime:'15:00', sched:'練習室排練' },
    { id:'dusk', label:'暮', word:'黃昏', schedTime:'19:00', sched:'錄音室' },
    { id:'night', label:'夜', word:'深夜', schedTime:'09:00', sched:'明日公司晨會' }
  ];
  /* stage 參數沿定案原型：h 依身高（沈187陸184白183夏176）、x/b 地板透視、bg 裁切、f 光色 */
  var MEMBERS = [
    { key:'lujin', id:'viren', name:'陸燼', en:'LU JIN', idx:'01', accent:'#c04755', role:'主唱 · CENTER',
      scene:A+'scene/dorm-003-living-room.jpg', stand:A+'standee/lujin-full-daily.png', veil:0, closePos:'50% 6%',
      stage:{h:532,x:-52,b:90,bg:'38% 48%',f:'brightness(1.34) contrast(1.05) saturate(1.1) drop-shadow(0 0 16px rgba(255,196,140,.38))',
        amb:'radial-gradient(ellipse 70% 46% at 62% 30%,rgba(255,196,140,.5),transparent 70%)',g:{w:190,x:-55,o:.5}},
      pool:['daily/lujin-daily-sofa-cat.jpg','selfie/lujin/card-selfie-cat-asleep.jpg','selfie/lujin/card-selfie-not-awake.jpg','selfie/lujin/card-selfie-still-awake-at-night.jpg','selfie/lujin/card-selfie-window-seat.jpg','selfie/lujin/card-selfie-studio-break.jpg','selfie/lujin/card-selfie-after-workout.jpg','selfie/lujin/card-selfie-after-shower.jpg','selfie/lujin/card-selfie-wet-hair.jpg','selfie/lujin/card-selfie-fireworks.jpg'],
      greet:['早。貓還沒醒，你倒是先來了。','吃過了嗎？沒吃就跟我一起，別又只喝咖啡。','今天的排練到這裡。走，陪我去買晚餐。','這麼晚還沒睡？……那就再陪我寫完這一段。'],
      tap:['副歌最後一段，我再陪你順一次。','貓剛剛佔了我的位置，你評評理。'] },
    { key:'baiyuche', id:'silas', name:'白予澈', en:'BAI YUCHE', idx:'02', accent:'#c9b8e8', role:'隊長 · 製作人',
      scene:A+'scene/scene-005b-baiyuche-piano-living.jpg', sceneNight:A+'scene/scene-005c-baiyuche-piano-night.jpg', stand:A+'standee/baiyuche-full-daily.png', veil:0, closePos:'56% 6%',
      stage:{h:530,x:-46,b:90,bg:'88% 52%',f:'brightness(1.3) contrast(1.04) saturate(1.07) drop-shadow(0 0 16px rgba(214,204,255,.4))',
        amb:'radial-gradient(ellipse 66% 44% at 30% 34%,rgba(214,204,255,.42),transparent 70%)',g:{w:198,x:-57,o:.55}},
      pool:['daily/baiyuche-daily-tea.jpg','selfie/baiyuche/card-selfie-sit-a-while.jpg','selfie/baiyuche/card-selfie-cafe-afternoon.jpg','selfie/baiyuche/card-selfie-snow-coffee.jpg','selfie/baiyuche/card-selfie-this-book-is-good.jpg','selfie/baiyuche/card-selfie-mirror-piano-room.jpg','selfie/baiyuche/card-selfie-before-going-out.jpg','selfie/baiyuche/card-selfie-seaside-wind.jpg','selfie/baiyuche/card-selfie-night-city.jpg','selfie/baiyuche/card-selfie-backstage-ear-monitor.jpg','selfie/baiyuche/card-selfie-practice-room-peace.jpg'],
      greet:['早安。茶剛泡好，你那杯在窗邊。','午後的行程我排好了，你先休息一會兒。','夕陽落在琴房的時候，聲音最好聽。','夜深了。明天的事，明天再一起面對。'],
      tap:['第三段的剪接很乾淨，我很喜歡。','先把外套掛好，再談工作。'] },
    { key:'xiayaoan', id:'nova', name:'夏曜安', en:'XIA YAOAN', idx:'03', accent:'#e3b96a', role:'主舞 · 門面',
      scene:A+'scene/city-007-celoria-cafe-street-day.jpg', sceneNight:A+'scene/dorm-003-living-room.jpg', stand:A+'standee/xiayaoan-full-daily.png', veil:0, closePos:'52% 6%',
      stage:{h:510,x:-56,b:88,bg:'100% 52%',f:'brightness(1.12) contrast(1.04) saturate(1.11) drop-shadow(0 0 16px rgba(255,224,166,.4))',
        amb:'radial-gradient(ellipse 68% 46% at 58% 26%,rgba(255,224,166,.48),transparent 70%)',g:{w:172,x:-52,o:.55}},
      pool:['daily/xiayaoan-daily-cafe.jpg','selfie/xiayaoan/card-selfie-come-ill-pull-you.jpg','selfie/xiayaoan/card-selfie-today-is-good.jpg','selfie/xiayaoan/card-selfie-ice-melting.jpg','selfie/xiayaoan/card-selfie-sunbathing.jpg','selfie/xiayaoan/card-selfie-beach-sunset.jpg','selfie/xiayaoan/card-selfie-won.jpg'],
      greet:['早安早安！今天也要一起加油！','午餐吃草莓蛋糕好不好？就一次！','排練完啦！你有看到我剛才那個轉身嗎？','還沒睡呀？那我陪你聊五分鐘，就五分鐘。'],
      tap:['草莓寄到了，分你一盒，不許拒絕。','今天也要一起把舞台點亮喔。'] },
    { key:'shenluheng', id:'noir', name:'沈律衡', en:'SHEN LUHENG', idx:'04', accent:'#93a9c4', role:'主 Rapper · 低音',
      scene:A+'scene/scene-006d-shenluheng-office-night.jpg', stand:A+'standee/shenluheng-full-daily.png', veil:0, closePos:'50% 4%',
      stage:{h:540,x:-44,b:92,bg:'82% 54%',f:'brightness(1.42) contrast(1.08) saturate(1.08) drop-shadow(0 0 20px rgba(160,190,240,.55)) drop-shadow(0 6px 14px rgba(0,0,0,.45))',
        amb:'radial-gradient(ellipse 64% 42% at 50% 24%,rgba(160,190,240,.4),transparent 70%)',g:{w:186,x:-55,o:.52}},
      pool:['selfie/shenluheng/card-selfie-sunlight-rest.jpg','selfie/shenluheng/card-selfie-studio-writing.jpg','selfie/shenluheng/card-selfie-wait-for-you.jpg','selfie/shenluheng/card-selfie-still-working.jpg','selfie/shenluheng/card-selfie-messy-hair.jpg','selfie/shenluheng/card-selfie-nap-on-the-way.jpg','selfie/shenluheng/card-selfie-peace-sign-once.jpg'],
      greet:['……早。行程表，我看過了。','下午的會議，資料在你桌上。','天快黑了。回去的路上，小心。','還沒休息？……我也還沒。那就一起。'],
      tap:['明天的隊形，我排好了，不會有缺口。','累了就休息。剩下的，我處理。'] }
  ];
  var PLACES = {
    companion:{ label:'陪伴' },
    dorm:{ label:'宿舍', img:A+'scene/dorm-003-living-room.jpg', pos:'38% 62%' },
    practice:{ label:'練習室', img:A+'scene/comp-006-dance-practice.jpg', pos:'32% 50%' }
  };
  /* 星軌特色節點：不與底部導覽（故事/探索/訊息/抽卡/行程/收藏）重複 */
  var NODES = [
    { name:'陪伴', place:'companion' }, { name:'宿舍', place:'dorm' }, { name:'練習室', place:'practice' },
    { name:'成員', mh:'collect' }, { name:'音樂', mh:'music' }, { name:'動態', act:'moments' },
    { name:'公司', act:'company' }
  ];
  var DEPTS = [
    { id:'desk', name:'工作台', mh:'missions', body:'今日重點、下一個行程與待處理事項。' },
    { id:'artists', name:'藝人管理', mh:null, body:'ASTRA:INK 陸燼・白予澈・夏曜安・沈律衡，及 Aquila、Pegasus、Delphinus。' },
    { id:'sched', name:'行程', mh:'missions', body:'工作行程與每日任務，依時間推進。' },
    { id:'comm', name:'通訊', mh:'chat', body:'公司頻道與私人訊息分開，不混在一起。' },
    { id:'archive', name:'檔案', mh:'collect', body:'回憶膠片、專輯、卡冊與收藏檔案。' },
    { id:'private', name:'私人', act:'moments', body:'私人動態與相處，不進公司檔案。' }
  ];

  function taipeiNow(){
    try{
      var parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(new Date());
      var o={}; parts.forEach(function(p){o[p.type]=+p.value;}); return o;
    }catch(e){ var d=new Date(); return {month:d.getMonth()+1,day:d.getDate(),hour:d.getHours(),minute:d.getMinutes()}; }
  }
  function periodOf(){ var h=taipeiNow().hour; return h>=5&&h<11?0:h>=11&&h<17?1:h>=17&&h<20?2:3; }
  var state = { member:0, period:periodOf(), place:'companion', lineIdx:0, poolIdx:0, sheet:false, zoom:false, orbit:false };
  var ISSUE = { vol:'VOL.01', title:'新年特輯' };
  window.__astraSetIssue = function(vol,title){
    if(vol)ISSUE.vol=vol; if(title)ISSUE.title=title;
    var el=document.querySelector('#astra-daily-hud .adh-issue');
    if(el)el.textContent=ISSUE.vol+' · '+ISSUE.title;
  };

  var css = [
    "@font-face{font-family:'ASTRA Serif TC';src:url(assets/fonts/NotoSerifTC-Regular-subset.woff2) format('woff2');font-weight:400;font-display:swap}",
    "@font-face{font-family:'ASTRA Serif TC';src:url(assets/fonts/NotoSerifTC-Bold-subset.woff2) format('woff2');font-weight:700;font-display:swap}",
    "#astra-daily-hud{position:absolute;inset:0;z-index:5;overflow:hidden;background:#0b0716;color:#fff8ec;font-family:'PingFang TC','Noto Sans TC',sans-serif;--gold:#e9cf9c;--warm:#fff8ec;--muted:#b7a9c9;--serif:'ASTRA Serif TC','Songti TC',serif;--accent:#b23a48}",
    "#astra-main-home.adh-on{overflow:hidden!important}",
    "html:has(#astra-main-home.adh-on),body:has(#astra-main-home.adh-on){overflow:hidden!important;height:100%}",
    "#astra-main-home.adh-on .mh-wrap{visibility:hidden!important}",
    "#astra-main-home.adh-on .mh-backdrop,#astra-main-home.adh-on .mh-shade{display:none!important}",
    "#astra-main-home.adh-on:before,#astra-main-home.adh-on:after{display:none!important;content:none!important;background:none!important}",
    "body.mh-open #kb-hint,body.mh-open #kb-panel,body.mh-open kbd{display:none!important;visibility:hidden!important}",
    "#astra-daily-hud *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
    "#astra-daily-hud img{background:none!important}",
    ".adh-bg{position:absolute;inset:-30px;background:center/cover;transition:opacity .8s;filter:saturate(1.1) contrast(1.03) brightness(1.14)}",
    ".adh-closeup{position:absolute;inset:0;background-size:cover;background-position:center 6%;opacity:0;transform:scale(1.04);transition:opacity .9s ease,transform 1.2s cubic-bezier(.22,.8,.24,1);pointer-events:none;z-index:3}",
    ".adh-ambient{position:absolute;top:0;bottom:0;left:50%;width:100vw;transform:translateX(-50%);z-index:4;pointer-events:none;mix-blend-mode:screen;opacity:1;transition:opacity .6s}",
    ".adh-fg{position:absolute;left:50%;width:100vw;transform:translateX(-50%);bottom:0;height:120px;z-index:4;pointer-events:none;background:none;transition:opacity .6s}",
    ".adh-veil{position:absolute;top:0;bottom:0;left:50%;width:100vw;transform:translateX(-50%);z-index:4;background:none;pointer-events:none;transition:opacity .8s}",
    ".adh-stage{position:absolute;left:50%;top:0;width:390px;height:756px;transform-origin:50% 0;z-index:6}",
    ".adh-light{position:absolute;top:0;bottom:0;left:50%;width:100vw;transform:translateX(-50%);z-index:4;pointer-events:none;transition:opacity .8s}",
    "#astra-daily-hud[data-period='0'] .adh-light{background:linear-gradient(180deg,rgba(18,12,28,.42),rgba(18,12,28,.12) 20%,transparent 34%),radial-gradient(ellipse 90% 52% at 78% 8%,rgba(255,240,205,.34),transparent 62%)}",
    "#astra-daily-hud[data-period='1'] .adh-light{background:linear-gradient(180deg,rgba(18,12,28,.42),rgba(18,12,28,.12) 20%,transparent 34%),radial-gradient(ellipse 90% 54% at 72% 10%,rgba(255,232,190,.3),transparent 62%)}",
    "#astra-daily-hud[data-period='2'] .adh-light{background:linear-gradient(180deg,rgba(18,12,28,.42),rgba(18,12,28,.12) 20%,transparent 34%),radial-gradient(ellipse 88% 52% at 24% 16%,rgba(255,176,110,.32),transparent 64%),linear-gradient(180deg,rgba(255,190,140,.08),transparent 40%)}",
    "#astra-daily-hud[data-period='3'] .adh-light{background:linear-gradient(180deg,rgba(18,12,28,.42),rgba(18,12,28,.12) 20%,transparent 34%),radial-gradient(ellipse 70% 46% at 56% 34%,rgba(255,205,150,.3),transparent 68%)}",
    "#astra-daily-hud[data-period='0'] .adh-bg{filter:saturate(1.08) contrast(1.04) brightness(1.16)}",
    "#astra-daily-hud[data-period='1'] .adh-bg{filter:saturate(1.09) contrast(1.04) brightness(1.15)}",
    "#astra-daily-hud[data-period='2'] .adh-bg{filter:saturate(1.1) contrast(1.05) brightness(1.14)}",
    "#astra-daily-hud[data-period='3'] .adh-bg{filter:saturate(1.12) contrast(1.05) brightness(1.18)}",
    ".adh-glow{position:absolute;left:50%;top:118px;width:300px;height:470px;z-index:8;pointer-events:none;transform:translateX(-46%);background:radial-gradient(ellipse 50% 50% at 50% 42%,rgba(255,220,170,.5),transparent 68%);mix-blend-mode:screen;transition:opacity .6s}",
    ".adh-top{position:absolute;top:0;left:-90px;right:-90px;padding:14px 102px 36px;margin-bottom:-26px;background:linear-gradient(180deg,rgba(10,6,24,.18),rgba(10,6,24,.05) 55%,transparent 100%);display:flex;align-items:center;gap:6px;z-index:40;transition:opacity .6s}",
    ".adh-brand{font-size:9px;letter-spacing:.22em;color:#e8cf9a;white-space:nowrap;text-shadow:0 1px 10px #000}.adh-brand b{display:block;font-size:13px;letter-spacing:.16em;color:#fff6e3}",
    ".adh-res{margin-left:auto;display:flex;gap:10px;font-size:12.5px;font-weight:700;color:#fff3d6;text-shadow:0 1px 8px #000;white-space:nowrap;flex:none}.adh-res>span{display:flex!important;flex-direction:row!important;align-items:center;gap:3px;white-space:nowrap}.adh-res img{width:17px;display:inline-block!important;height:17px;vertical-align:-4px;object-fit:contain}",
    ".adh-icn{width:31px;height:31px;flex:none;border:0;background:url(assets/ui-astra/circle_close_translucent.png) center/contain no-repeat!important;color:#f6e3b4;font-size:14px;cursor:pointer;position:relative;padding:0}",
    ".adh-mast{position:absolute;top:74px;left:20px;right:20px;z-index:20;border-top:1px solid rgba(246,227,180,.75);border-bottom:1px solid rgba(246,227,180,.35);padding:9px 0 7px;display:flex;justify-content:space-between;align-items:baseline;transition:opacity .6s,transform .8s;text-shadow:0 1px 12px #000}",
    ".adh-mast b{font-size:23px;letter-spacing:.22em;color:#fffaf0;text-shadow:0 1px 3px rgba(14,9,26,.85),0 0 18px rgba(14,9,26,.6)}.adh-mast span{font-size:10.5px;font-weight:600;letter-spacing:.3em;color:#ffe9bd;text-shadow:0 1px 3px rgba(14,9,26,.9)}",
    ".adh-standee{position:absolute;left:50%;z-index:10;transform-origin:50% 18%;cursor:pointer;transition:opacity .8s}",
    ".adh-ground{position:absolute;left:50%;z-index:9;background:radial-gradient(ellipse,rgba(0,0,0,.3),transparent 66%);pointer-events:none;transition:opacity .6s;filter:blur(3px)}",
    ".adh-role{position:absolute;left:22px;top:150px;z-index:20;font-family:var(--serif);font-size:12.5px;font-weight:600;letter-spacing:.42em;color:#ffe9bd;text-shadow:0 1px 3px rgba(14,9,26,.92),0 0 16px rgba(14,9,26,.75);transition:opacity .6s;white-space:nowrap}",
    ".adh-hint{position:absolute;left:22px;top:184px;z-index:20;font-family:var(--serif);font-size:11px;letter-spacing:.28em;color:rgba(255,248,236,.94);text-shadow:0 1px 3px rgba(14,9,26,.9),0 0 14px rgba(14,9,26,.7);transition:opacity .6s}",
    ".adh-clock{position:absolute;left:22px;top:212px;z-index:20;font-size:10.5px;letter-spacing:.18em;color:rgba(255,248,236,.9);text-shadow:0 1px 3px rgba(14,9,26,.9),0 0 14px rgba(14,9,26,.7);transition:opacity .6s;white-space:nowrap}",
    ".adh-identity{position:absolute;right:18px;top:142px;z-index:21;display:flex;flex-direction:row-reverse;align-items:flex-start;gap:10px;transition:opacity .6s;text-shadow:0 2px 16px rgba(0,0,0,.62)}",
    ".adh-identity .cn{writing-mode:vertical-rl;font-family:var(--serif);font-weight:700;font-size:42px;line-height:1;letter-spacing:.16em;color:#fffaf0;text-shadow:0 2px 4px rgba(14,9,26,.85),0 0 22px rgba(14,9,26,.65)}",
    ".adh-identity .line{width:1px;align-self:stretch;min-height:118px;background:linear-gradient(180deg,transparent,var(--accent) 14%,var(--accent) 86%,transparent)}",
    ".adh-identity .side{display:flex;flex-direction:column;align-items:center;gap:14px;padding-top:3px}",
    ".adh-identity .en{writing-mode:vertical-rl;font-size:9px;font-weight:600;letter-spacing:.42em;color:rgba(247,241,227,.85)}",
    ".adh-identity .group{writing-mode:vertical-rl;font-size:7.5px;letter-spacing:.34em;color:rgba(233,207,156,.75)}",
    ".adh-identity .idx{font-family:Georgia,serif;font-style:italic;font-size:11px;font-weight:600;color:var(--accent)}",
    ".adh-leftveil{position:absolute;left:0;top:126px;width:228px;height:110px;z-index:19;pointer-events:none;background:none;opacity:0;transition:opacity .6s}",
    ".adh-rightveil{position:absolute;right:0;top:118px;width:118px;height:270px;z-index:19;pointer-events:none;background:none;opacity:0;transition:opacity .6s}",
    "#astra-daily-hud[data-m='1'] .adh-leftveil,#astra-daily-hud[data-m='1'] .adh-rightveil{opacity:1}",
    "#astra-daily-hud[data-m='2'] .adh-rightveil{opacity:.55}",
    "#astra-daily-hud[data-m='1'] .adh-role{color:#fff3d6;text-shadow:0 1px 3px rgba(18,10,30,.95),0 0 16px rgba(18,10,30,.8)}",
    "#astra-daily-hud[data-m='1'] .adh-hint,#astra-daily-hud[data-m='1'] .adh-clock{color:rgba(255,248,236,.96);text-shadow:0 1px 3px rgba(18,10,30,.95),0 0 14px rgba(18,10,30,.85)}",
    "#astra-daily-hud[data-m='1'] .adh-identity .en,#astra-daily-hud[data-m='1'] .adh-identity .group{color:#fff8ec;text-shadow:0 1px 3px rgba(20,12,34,.95),0 0 12px rgba(20,12,34,.85)}",
    "#astra-daily-hud[data-m='1'] .adh-identity .idx{color:#e6dcff;text-shadow:0 1px 3px rgba(20,12,34,.95)}",
    "#astra-daily-hud[data-m='2'] .adh-identity{text-shadow:0 1px 3px rgba(60,40,10,.85),0 2px 18px rgba(60,40,10,.55)}",
    "#astra-daily-hud[data-m='2'] .adh-identity .en,#astra-daily-hud[data-m='2'] .adh-identity .group{color:#fff8ec}",
    ".adh-core{position:absolute;left:14px;top:246px;z-index:22;background:none;border:0;cursor:pointer;color:#ffe9bd;font:inherit;font-size:11px;font-weight:600;letter-spacing:.4em;text-align:center;padding:0;text-shadow:0 1px 3px rgba(14,9,26,.92),0 0 14px rgba(14,9,26,.75);transition:opacity .6s}",
    ".adh-core img{width:46px;height:46px;object-fit:contain;display:block;margin:0 auto 1px;filter:drop-shadow(0 0 10px rgba(246,227,180,.55))}",
    ".adh-sheet{position:absolute;left:14px;right:14px;bottom:36px;height:250px;z-index:25;transition:left .55s cubic-bezier(.22,.8,.24,1),right .55s cubic-bezier(.22,.8,.24,1),height .55s cubic-bezier(.22,.8,.24,1),opacity .6s;filter:drop-shadow(0 10px 20px rgba(0,0,0,.3));text-shadow:0 1px 8px rgba(10,6,24,.85)}",
    ".adh-sheet::before{content:'';position:absolute;inset:0;background:url(assets/home-final/schedule_layered.png) center/100% 100% no-repeat;pointer-events:none}",
    ".adh-sheet>*{position:relative;z-index:1}",
    ".adh-sheet.closed{left:36px;right:36px;height:auto;aspect-ratio:650/127}",
    ".adh-sheet.closed::before{background-image:url(assets/home-final/primary_default_blank_pale.png);background-size:contain;background-position:center}",
    ".adh-handle{display:flex;align-items:baseline;justify-content:space-between;background:none;border:0;cursor:pointer;margin:32px 50px 0 104px;width:calc(100% - 154px);padding:0;text-align:left;font:inherit}",
    ".adh-sheet.closed .adh-handle{position:relative;margin:0;width:100%;height:100%;padding:0;white-space:nowrap}",
    ".adh-handle .kicker{font-family:var(--serif);font-size:16px;font-weight:600;letter-spacing:.18em;color:var(--gold)}",
    ".adh-sheet.closed .adh-handle .kicker{position:absolute;left:calc(50% + 16px);top:50%;transform:translate(-50%,-50%);font-size:17px;font-weight:700;letter-spacing:.14em;color:#fff3d6;text-shadow:0 1px 3px rgba(8,5,18,.95),0 0 14px rgba(8,5,18,.8);white-space:nowrap}",
    ".adh-handle .en{font-size:10px;letter-spacing:.32em;color:var(--muted)}",
    ".adh-sheet.closed .adh-handle .en{display:none}",
    ".adh-handle i{font-style:normal;color:var(--gold);font-size:12px;margin-left:8px}",
    ".adh-sheet.closed .adh-handle>span:last-child{position:absolute;right:52px;top:50%;transform:translateY(-50%);white-space:nowrap}",
    ".adh-sheet.closed .adh-handle i{font-size:13px;margin:0}",
    ".adh-sheet .adh-body{position:absolute;left:58px;right:40px;top:58px;bottom:26px;display:grid;grid-template-rows:repeat(5,1fr);transition:opacity .35s}",
    ".adh-sheet.closed .adh-body{display:none}",
    ".adh-row{display:grid;grid-template-columns:48px minmax(0,1fr) auto;column-gap:12px;align-items:center;min-height:0;background:none;border:0;font:inherit;text-align:left;cursor:pointer;padding:0;width:100%}",
    ".adh-row time{font-size:14px;font-weight:500;letter-spacing:.04em;color:var(--gold);font-variant-numeric:tabular-nums}",
    ".adh-row .name{font-size:14px;font-weight:500;letter-spacing:.02em;color:var(--warm);overflow-wrap:anywhere}",
    ".adh-row .state{font-size:11.5px;letter-spacing:.06em;color:var(--muted);white-space:nowrap;text-align:right}",
    ".adh-row .state.hot{color:var(--gold);font-weight:500}",
    ".adh-storylab{font-size:11px;font-weight:500;letter-spacing:.28em;color:var(--gold);align-self:center}",
    ".adh-storyline{display:flex;align-items:center;justify-content:space-between;gap:14px;min-width:0}",
    ".adh-storyline .title{font-size:15px;font-weight:600;letter-spacing:.06em;color:var(--warm);overflow-wrap:anywhere;min-width:0}",
    ".adh-storyline .go{font-size:11.5px;font-weight:500;letter-spacing:.12em;color:var(--gold);white-space:nowrap}",
    ".adh-affrow{display:grid;grid-template-columns:auto minmax(0,1fr) 30px;column-gap:16px;align-items:center;padding:0 20px 6px 0}",
    ".adh-affrow .lab{font-size:12px;letter-spacing:.1em;color:var(--muted);white-space:nowrap}",
    ".adh-aff{height:3px;background:rgba(255,255,255,.16);border-radius:3px;overflow:hidden}",
    ".adh-aff i{display:block;height:100%;background:linear-gradient(90deg,#b48cff,#e9c8ff);transition:width .6s}",
    ".adh-affrow .num{font-size:13px;color:var(--warm);text-align:right;font-variant-numeric:tabular-nums}",
    ".adh-members{position:absolute;left:14px;right:14px;bottom:-2px;z-index:26;display:flex;gap:7px;transition:opacity .6s}",
    ".adh-members button{flex:1;border:1px solid rgba(246,227,180,.45);border-radius:999px;cursor:pointer;color:#ffffff;font:inherit;font-size:13px;font-weight:700;background-color:rgba(16,11,32,.62);letter-spacing:.2em;padding:10px 0 10px .2em;background:url(assets/home-final/tab_muted_t.png) center/100% 100% no-repeat;transition:filter .3s,color .3s;text-shadow:0 1px 3px rgba(8,5,18,.95),0 0 10px rgba(8,5,18,.85)}",
    ".adh-members button.on{color:#fff6e3;background-color:rgba(74,52,140,.72);border-color:rgba(246,227,180,.85);background-image:url(assets/home-final/tab_selected_t.png);filter:drop-shadow(0 0 9px rgba(180,140,255,.45))}",
    ".adh-talk{text-shadow:0 1px 8px rgba(10,6,24,.85);position:absolute;left:14px;right:14px;bottom:30px;z-index:30;padding:26px 42px 32px 40px;opacity:0;transform:translateY(18px);pointer-events:none;transition:opacity .7s .25s,transform .7s .25s;cursor:pointer;filter:drop-shadow(0 16px 30px rgba(0,0,0,.4))}",
    ".adh-talk::before{content:'';position:absolute;inset:0;background:url(assets/home-final/dialogue_layered.png) center/100% 100% no-repeat;pointer-events:none}",
    ".adh-talk>*{position:relative;z-index:1}",
    ".adh-talk .head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding-bottom:12px}",
    ".adh-talk .who{font-family:var(--serif);font-size:16px;font-weight:600;letter-spacing:.2em;color:var(--gold)}",
    ".adh-talk .en{font-size:10px;letter-spacing:.3em;color:var(--muted)}",
    ".adh-talk p{font-family:var(--serif);font-size:16px;line-height:1.7;letter-spacing:.05em;color:var(--warm);padding:16px 2px 18px;overflow-wrap:anywhere;margin:0}",
    ".adh-talk .foot{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:0 14px 2px 16px;font-size:11.5px;letter-spacing:.12em;color:var(--muted)}",
    ".adh-talk .foot b{font-weight:500;color:var(--gold)}",
    ".adh-back{position:absolute;top:58px;right:14px;width:48px;height:48px;z-index:41;border:0;cursor:pointer;padding:0;background:url(assets/ui-astra/circle_back.png) center/contain no-repeat!important;opacity:0;pointer-events:none;transition:opacity .6s .35s,transform .3s;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45))}",
    "#astra-daily-hud.zoom .adh-closeup{opacity:1;transform:scale(1)}",
    "#astra-daily-hud.zoom .adh-standee{opacity:0;pointer-events:none}",
    "#astra-daily-hud.zoom .adh-mast,#astra-daily-hud.zoom .adh-identity,#astra-daily-hud.zoom .adh-role,#astra-daily-hud.zoom .adh-hint,#astra-daily-hud.zoom .adh-clock,#astra-daily-hud.zoom .adh-core,#astra-daily-hud.zoom .adh-sheet,#astra-daily-hud.zoom .adh-members,#astra-daily-hud.zoom .adh-leftveil,#astra-daily-hud.zoom .adh-rightveil,#astra-daily-hud.zoom .adh-ground,#astra-daily-hud.zoom .adh-ambient,#astra-daily-hud.zoom .adh-fg,#astra-daily-hud.zoom .adh-glow,#astra-daily-hud.zoom .adh-light{opacity:0;pointer-events:none}",
    "#astra-daily-hud.zoom .adh-mast{transform:translateY(-14px)}",
    "#astra-daily-hud.zoom .adh-talk{opacity:1;transform:none;pointer-events:auto}",
    "#astra-daily-hud.zoom .adh-back{opacity:1;pointer-events:auto}",
    ".adh-orbit{position:absolute;inset:0;z-index:50;background:radial-gradient(ellipse at 50% 46%,rgba(16,11,34,.72),rgba(5,4,12,.94) 78%);opacity:0;pointer-events:none;transition:opacity .45s}",
    ".adh-orbit.open{opacity:1;pointer-events:auto}",
    ".adh-orbit svg{position:absolute;left:50%;top:46%;width:min(92vw,560px);height:64vh;transform:translate(-50%,-50%)}",
    ".adh-node{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;background:none;border:0;color:#efe8d8;font:inherit;font-size:15px;letter-spacing:.34em;padding:14px 6px;cursor:pointer;text-shadow:0 2px 12px #000}",
    ".adh-node:before{content:'';display:block;width:7px;height:7px;margin:0 auto 7px;border-radius:50%;background:#f6e3b4;box-shadow:0 0 14px #f6e3b4}",
    ".adh-node.on{color:#f6e3b4}",
    ".adh-orbit-title{position:absolute;left:0;right:0;top:44%;text-align:center;letter-spacing:.5em;font-size:13px;color:#e6d3a3}",
    ".adh-company{position:absolute;inset:0;z-index:60;background:rgba(5,4,12,.72);opacity:0;pointer-events:none;transition:opacity .4s}",
    ".adh-company.open{opacity:1;pointer-events:auto}",
    ".adh-co-panel{position:absolute;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 92px);bottom:96px;background:linear-gradient(180deg,#f4ecd9,#e9dfc8)!important;color:#2a2438!important;border-radius:6px;padding:22px 20px;overflow-y:auto;box-shadow:0 24px 60px rgba(0,0,0,.55)}",
    ".adh-co-panel h2{font-family:Georgia,'Songti TC',serif;font-size:19px;letter-spacing:.14em;margin:0 0 4px;font-weight:500}",
    ".adh-co-sub{font-size:10px;letter-spacing:.34em;color:#8a7a52;margin-bottom:16px}",
    ".adh-co-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}",
    ".adh-co-tabs button{background:transparent!important;background-image:none!important;color:#2a2438!important;border:1px solid rgba(42,36,56,.35);font:inherit;font-size:13px;letter-spacing:.14em;padding:8px 13px;border-radius:999px;cursor:pointer}",
    ".adh-co-tabs button.on{background:#2a2438!important;color:#f4ecd9!important}",
    ".adh-co-body{font-size:14.5px;line-height:1.9;min-height:88px}",
    ".adh-co-go{background:#2a2438!important;color:#f6e3b4!important;border:0;font:inherit;font-size:13px;letter-spacing:.3em;padding:12px 26px;border-radius:999px;cursor:pointer}",
    ".adh-co-close{position:absolute;top:14px;right:16px;background:transparent!important;background-image:none!important;border:0;font-size:18px;color:#2a2438;cursor:pointer;padding:8px}",
    ".adh-co-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:18px}",
    ".adh-co-grid button{background:rgba(42,36,56,.06)!important;background-image:none!important;color:#2a2438!important;border:1px solid rgba(42,36,56,.16);font:inherit;font-size:12.5px;letter-spacing:.18em;padding:13px 0;border-radius:4px;cursor:pointer}",
    "body:has(#astra-main-home.adh-on) div.max-w-3xl{background:none!important}",
    "@media (min-width:600px) and (max-width:1023px){#astra-daily-hud[data-period='0'] .adh-bg{filter:saturate(1.1) contrast(1.04) brightness(1.24)}#astra-daily-hud[data-period='1'] .adh-bg{filter:saturate(1.11) contrast(1.04) brightness(1.23)}#astra-daily-hud[data-period='2'] .adh-bg{filter:saturate(1.12) contrast(1.05) brightness(1.22)}#astra-daily-hud[data-period='3'] .adh-bg{filter:saturate(1.14) contrast(1.05) brightness(1.26)}}",
    "@media (prefers-reduced-motion:reduce){#astra-daily-hud *{transition:none!important}}"
  ].join("\n");

  function $(s, r){ return (r||document).querySelector(s); }
  function route(mh){
    var home = document.getElementById("astra-main-home");
    var btn = home && home.querySelector('[data-mh="' + mh + '"]');
    if (btn) { btn.click(); return true; }
    return false;
  }
  function affinity(m){
    try{
      var sv = JSON.parse(localStorage.getItem("astra-ink-share-save-v1") || "null");
      var v = sv && sv.members && sv.members[m.id] ? Number(sv.members[m.id].affinity) : 0;
      return isFinite(v) ? Math.max(0, Math.round(v)) : 0;
    }catch(e){ return 0; }
  }
  function line(){
    var m = MEMBERS[state.member];
    return state.lineIdx === 0 ? m.greet[state.period] : m.tap[state.lineIdx - 1];
  }

  var root = null, stage = null;
  function fit(){
    if (!stage) return;
    /* iOS 動態工具列：以 visualViewport 為準（回退 innerWidth/Height），
       短視窗等比縮小舞台，頂部品牌/貨幣/右上鈕與底欄全可見可點 */
    var vv = window.visualViewport;
    var vw = vv ? vv.width : window.innerWidth;
    var vh = vv ? vv.height : window.innerHeight;
    var vvTop = vv ? vv.offsetTop : 0;
    var home = document.getElementById("astra-main-home");
    var homeTop = home ? home.getBoundingClientRect().top : 0;
    var measured = 0;
    ["astra-bgm-topbar","astra-test-banner"].forEach(function(id){
      var el = document.getElementById(id);
      if (el && el.offsetParent !== null || el && getComputedStyle(el).position === "fixed")
        measured = Math.max(measured, Math.max(0, el.getBoundingClientRect().bottom - homeTop + 6));
    });
    var topOff = Math.max(measured, 40);
    var nav = document.querySelector('nav[aria-label="主要分頁"]');
    var bottomLim = (vw < 1024 && nav) ? nav.getBoundingClientRect().top : (vvTop + vh);
    var availH = Math.max(240, bottomLim - homeTop - topOff - 8);
    var k = Math.min(vw / 390, availH / 756);
    stage.style.top = topOff + "px";
    stage.style.transform = "translateX(-50%) scale(" + k + ")";
    root.dataset.scale = k.toFixed(3);
    root.dataset.vvh = Math.round(vh);
  }
  function syncWallet(){
    var home = document.getElementById("astra-main-home"); if (!home || !root) return;
    var ink = home.querySelector(".mh-capsule-ink"), coin = home.querySelector(".mh-capsule-coin");
    var num = function(el){ var t = el ? el.textContent.replace(/[^0-9,]/g,"") : ""; return t || "0"; };
    $(".adh-ink-n", root).textContent = num(ink);
    $(".adh-coin-n", root).textContent = num(coin);
  }
  function syncContinue(){
    var home = document.getElementById("astra-main-home"); if (!home || !root) return;
    var sub = home.querySelector('[data-mh="story"] [data-mh-sub]') || home.querySelector('[data-mh-sub]');
    var t = sub ? sub.textContent.trim() : "";
    $(".adh-storytitle", root).textContent = t ? t.replace(/^主線・/,"") : "FIRST ORBIT";
  }
  function commit(){
    var m = MEMBERS[state.member], p = PERIODS[state.period], now = taipeiNow(), aff = affinity(m);
    root.dataset.m = state.member;
    root.dataset.period = state.period;
    root.classList.toggle("zoom", state.zoom);
    var place = PLACES[state.place];
    var bg = $(".adh-bg", root);
    bg.style.backgroundImage = "url(" + (place.img || (state.period>=2&&m.sceneNight?m.sceneNight:m.scene)) + ")"; /* fix-night 深夜/黃昏不配白天背景，構圖不動 */
    bg.style.backgroundPosition = place.img ? place.pos : m.stage.bg;
    var cu = $(".adh-closeup", root);
    cu.style.backgroundImage = "url(" + A + m.pool[state.poolIdx % m.pool.length] + ")";
    cu.style.backgroundPosition = m.closePos;
    cu.dataset.selfie = m.pool[state.poolIdx % m.pool.length].split("/").pop();
    $(".adh-ambient", root).style.background = m.stage.amb;
    $(".adh-veil", root).style.opacity = m.veil;
    var st = $(".adh-standee", root);
    st.src = m.stand; st.alt = m.name;
    st.style.height = m.stage.h + "px";
    st.style.bottom = m.stage.b + "px";
    st.style.transform = "translateX(" + m.stage.x + "%)";
    st.style.filter = "drop-shadow(0 14px 22px rgba(0,0,0,.42)) drop-shadow(0 0 16px rgba(255,214,160,.16)) " + m.stage.f;
    var gr = $(".adh-ground", root);
    gr.style.width = m.stage.g.w + "px"; gr.style.height = "26px";
    gr.style.bottom = (m.stage.b - 8) + "px";
    gr.style.transform = "translateX(" + m.stage.g.x + "%)";
    gr.style.opacity = m.stage.g.o;
    $(".adh-role", root).textContent = m.role;
    $(".adh-clock", root).textContent = now.month + "月" + now.day + "日 " + p.word + " " +
      String(now.hour).padStart(2,"0") + ":" + String(now.minute).padStart(2,"0") +
      (state.place !== 'companion' ? " · " + place.label : "");
    var idn = $(".adh-identity", root);
    idn.style.setProperty("--accent", m.accent);
    $(".adh-identity .cn", root).textContent = m.name;
    $(".adh-identity .en", root).textContent = m.en;
    $(".adh-identity .idx", root).textContent = m.idx;
    $(".adh-issue", root).textContent = ISSUE.vol + " · " + ISSUE.title;
    $(".adh-sched-time", root).textContent = p.schedTime;
    $(".adh-sched-name", root).textContent = p.sched;
    $(".adh-afflab", root).textContent = m.name + " · 好感度";
    $(".adh-aff i", root).style.width = Math.min(100, aff) + "%";
    $(".adh-affnum", root).textContent = aff;
    $(".adh-talk .who", root).textContent = m.name;
    $(".adh-talkline", root).textContent = "「" + line() + "」";
    $(".adh-talkaff", root).textContent = "好感度 " + aff;
    root.querySelectorAll(".adh-members button").forEach(function(b,i){
      b.classList.toggle("on", i === state.member);
    });
    root.querySelectorAll(".adh-node").forEach(function(b){
      b.classList.toggle("on", b.getAttribute("data-place") === state.place);
    });
    $(".adh-sheet", root).classList.toggle("closed", !state.sheet);
    syncWallet(); syncContinue();
  }

  function build(){
    var home = document.getElementById("astra-main-home");
    if (!home || root) return !!home;
    var style = document.createElement("style"); style.id = "astra-daily-hud-css";
    style.textContent = css; document.head.appendChild(style);
    root = document.createElement("section");
    root.id = "astra-daily-hud"; root.setAttribute("aria-label", "日常陪伴主畫面");
    root.innerHTML =
      '<div class="adh-bg"></div><div class="adh-closeup"></div>' +
      '<div class="adh-ambient"></div><div class="adh-light"></div><div class="adh-fg"></div><div class="adh-veil"></div>' +
      '<div class="adh-stage">' +
        '<div class="adh-top"><div class="adh-brand"><b>星蝕方舟娛樂</b>ECLIPSE ARC</div>' +
          '<div class="adh-res"><span><img src="assets/ui/ui-currency-ink.png" alt="星墨"><span class="adh-ink-n">0</span></span>' +
          '<span><img src="assets/ui/ui-currency-coin.png" alt="銀星幣"><span class="adh-coin-n">0</span></span></div>' +
          '<button type="button" class="adh-icn" data-tool="mailbox" aria-label="信箱">✉</button>' +
          '<button type="button" class="adh-icn" data-tool="shop" aria-label="商城">✦</button>' +
          '<button type="button" class="adh-icn" data-tool="settings" aria-label="設定">⚙</button></div>' +
        '<div class="adh-mast"><b>ASTRA:INK</b><span class="adh-issue"></span></div>' +
        '<div class="adh-glow"></div><img class="adh-standee" alt="">' +
        '<div class="adh-leftveil"></div><div class="adh-rightveil"></div><div class="adh-ground"></div>' +
        '<div class="adh-role"></div><div class="adh-hint">輕觸，靠近他</div><div class="adh-clock"></div>' +
        '<div class="adh-identity"><div class="cn"></div><div class="line"></div>' +
          '<div class="side"><span class="idx"></span><span class="en"></span><span class="group">ASTRA:INK</span></div></div>' +
        '<button type="button" class="adh-core" aria-label="星軌選單" aria-expanded="false">' +
          '<img src="assets/ui/ui-emblem-orbit.png" alt="">星軌</button>' +
        '<div class="adh-sheet closed">' +
          '<button type="button" class="adh-handle" aria-label="今日行程，展開或收合">' +
            '<span class="kicker">今日行程</span><span><span class="en">SCHEDULE</span><i>⌄</i></span></button>' +
          '<div class="adh-body">' +
            '<button type="button" class="adh-row" data-go="missions"><time class="adh-sched-time"></time>' +
              '<span class="name adh-sched-name"></span><span class="state hot">進行中</span></button>' +
            '<button type="button" class="adh-row" data-go="missions"><time>今日</time>' +
              '<span class="name">每日任務</span><span class="state">前往 ›</span></button>' +
            '<div class="adh-storylab">故事進度</div>' +
            '<button type="button" class="adh-row" data-go="story" style="grid-template-columns:minmax(0,1fr) auto">' +
              '<span class="adh-storyline"><span class="title adh-storytitle"></span></span>' +
              '<span class="adh-storyline"><span class="go">繼續閱讀 ›</span></span></button>' +
            '<div class="adh-affrow"><span class="lab adh-afflab"></span>' +
              '<span class="adh-aff"><i></i></span><span class="num adh-affnum">0</span></div>' +
          '</div></div>' +
        '<div class="adh-members"></div>' +
        '<button type="button" class="adh-back" aria-label="回到主頁"></button>' +
        '<div class="adh-talk" role="button" aria-label="點一下繼續對話">' +
          '<div class="head"><span class="who"></span><span class="en">PRIVATE TALK</span></div>' +
          '<p class="adh-talkline"></p>' +
          '<div class="foot"><span class="adh-talkaff"></span><b>點一下繼續 ◇</b></div></div>' +
      '</div>' +
      '<div class="adh-orbit" role="menu" aria-label="星軌選單">' +
        '<svg viewBox="0 0 660 440" fill="none" aria-hidden="true">' +
        '<ellipse cx="330" cy="220" rx="300" ry="196" stroke="rgba(230,211,163,.5)"/>' +
        '<ellipse cx="330" cy="220" rx="228" ry="146" stroke="rgba(230,211,163,.28)"/>' +
        '<ellipse cx="330" cy="220" rx="150" ry="94" stroke="rgba(230,211,163,.16)"/></svg>' +
        '<div class="adh-orbit-title">星　軌</div></div>' +
      '<div class="adh-company" role="dialog" aria-label="星蝕方舟娛樂公司後台">' +
        '<div class="adh-co-panel"><button type="button" class="adh-co-close" aria-label="關閉公司後台">✕</button>' +
        '<h2>星蝕方舟娛樂</h2><div class="adh-co-sub">ECLIPSE ARC ENTERTAINMENT</div>' +
        '<div class="adh-co-tabs"></div><div class="adh-co-body"></div>' +
        '<button type="button" class="adh-co-go">前往</button>' +
        '<div class="adh-co-grid"></div></div></div>';
    home.appendChild(root);
    home.classList.add("adh-on");
    stage = $(".adh-stage", root);

    var membersEl = $(".adh-members", root);
    MEMBERS.forEach(function(m, i){
      var b = document.createElement("button"); b.type = "button"; b.textContent = m.name;
      b.setAttribute("aria-label", "切換成員 " + m.name);
      b.addEventListener("click", function(){
        if (state.member === i) return;
        state.member = i; state.lineIdx = 0; state.poolIdx = 0; state.zoom = false; commit();
      });
      membersEl.appendChild(b);
    });

    $(".adh-standee", root).addEventListener("click", function(){
      state.zoom = true; commit();
    });
    $(".adh-back", root).addEventListener("click", function(){
      state.zoom = false; commit();
    });
    $(".adh-talk", root).addEventListener("click", function(){
      var m = MEMBERS[state.member];
      state.lineIdx = (state.lineIdx + 1) % 3;
      state.poolIdx = (state.poolIdx + 1) % m.pool.length;
      commit();
    });
    $(".adh-handle", root).addEventListener("click", function(){
      state.sheet = !state.sheet; commit();
    });
    root.querySelectorAll("[data-go]").forEach(function(b){
      b.addEventListener("click", function(){ route(b.getAttribute("data-go")); });
    });
    root.querySelectorAll("[data-tool]").forEach(function(b){
      b.addEventListener("click", function(){ route(b.getAttribute("data-tool")); });
    });

    var core = $(".adh-core", root), orbit = $(".adh-orbit", root);
    function setOrbit(open){
      state.orbit = open;
      orbit.classList.toggle("open", open);
      core.setAttribute("aria-expanded", String(open));
    }
    core.addEventListener("click", function(){ setOrbit(!state.orbit); });
    NODES.forEach(function(n, i){
      var a = (i / NODES.length) * Math.PI * 2 - Math.PI / 2;
      var b = document.createElement("button"); b.type = "button"; b.className = "adh-node";
      b.textContent = n.name; b.setAttribute("role", "menuitem");
      if (n.place) b.setAttribute("data-place", n.place);
      b.style.left = (50 + Math.cos(a) * 40) + "%";
      b.style.top = (46 + Math.sin(a) * 34) + "%";
      b.addEventListener("click", function(){
        setOrbit(false);
        if (n.place) { state.place = n.place; state.zoom = false; commit(); return; }
        if (n.act === 'company') { $(".adh-company", root).classList.add("open"); return; }
        if (n.act === 'moments') { if (window.AstraMoments) window.AstraMoments.open(); return; }
        route(n.mh);
      });
      orbit.appendChild(b);
    });
    orbit.addEventListener("click", function(e){ if (e.target === orbit) setOrbit(false); });

    var tx = null;
    root.addEventListener("touchstart", function(e){ tx = e.touches[0].clientX; }, { passive:true });
    root.addEventListener("touchend", function(e){
      if (tx === null || state.orbit || state.zoom) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 56){
        state.member = (state.member + (dx < 0 ? 1 : 3)) % 4;
        state.lineIdx = 0; state.poolIdx = 0; commit();
      }
    }, { passive:true });

    var coDept = DEPTS[0];
    var coTabs = $(".adh-co-tabs", root), coGrid = $(".adh-co-grid", root);
    function setDept(d){
      coDept = d;
      $(".adh-co-body", root).textContent = d.body;
      $(".adh-co-go", root).style.display = (d.mh || d.act) ? "" : "none";
      coTabs.querySelectorAll("button").forEach(function(b){
        b.classList.toggle("on", b.getAttribute("data-dept") === d.id); });
    }
    DEPTS.forEach(function(d){
      var b = document.createElement("button"); b.type = "button"; b.textContent = d.name;
      b.setAttribute("data-dept", d.id);
      b.addEventListener("click", function(){ setDept(d); });
      coTabs.appendChild(b);
      var g = document.createElement("button"); g.type = "button"; g.textContent = d.name;
      g.addEventListener("click", function(){ setDept(d); });
      coGrid.appendChild(g);
    });
    setDept(DEPTS[0]);
    $(".adh-co-close", root).addEventListener("click", function(){
      $(".adh-company", root).classList.remove("open"); });
    $(".adh-co-go", root).addEventListener("click", function(){
      $(".adh-company", root).classList.remove("open");
      if (coDept.act === 'moments' && window.AstraMoments) window.AstraMoments.open();
      else if (coDept.mh) route(coDept.mh);
    });

    MEMBERS.forEach(function(m){ var im=new Image(); im.src=m.stand; });
    fit(); commit();
    window.setTimeout(fit, 800); window.setTimeout(fit, 2500);
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", function(){ setTimeout(fit, 120); setTimeout(fit, 600); });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", fit);
      window.visualViewport.addEventListener("scroll", fit);
    }
    window.setInterval(function(){
      if (!home.classList.contains("open")) return;
      fit(); syncWallet(); syncContinue();
      var p = periodOf();
      if (p !== state.period) { state.period = p; commit(); }
    }, 30000);
    return true;
  }
  var tries = 0;
  var iv = window.setInterval(function(){
    if (build() || ++tries > 60) window.clearInterval(iv);
  }, 500);
  build();
})();
