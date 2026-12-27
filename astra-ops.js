/* ASTRA:INK 年度營運與長期內容管理 (test only, 2026-12-18).
   APPROVED DRAFT 整合：S/A/B/C 規模、年度行事曆、生日、卡池公平、音樂復刻、
   星墨紀事年度收藏、ASTRA REWIND、新玩家追趕、活動任務、公告、AI 工作台、
   15 步流程、16 種活動狀態、製作人權限、V1.0/V1.X/V2.0。
   營運後台簡版：本機狀態調整與審計紀錄（astra-ops-v1），不碰玩家存檔/好感/星墨；
   正式發行/部署仍須製作人批准，LIVE 前有批准門控。 */
(function (global) {
'use strict';
var SCALES = {
 S:{name:'大型版本活動',size:'6–10章共同＋4篇個人、主題卡池、主題歌/新版、新場景CG、紀事、介面裝飾、任務小遊戲',use:'週年・大型演唱會・夏/冬旅行・大型跨團・平行世界',freq:'每年2–4次',days:'14–21天'},
 A:{name:'中型主題活動',size:'3–6章、主題卡面、少量美術、任務、紀念收藏',use:'品牌・團綜・回歸・節日・城市特輯',freq:'依排程',days:'10–14天'},
 B:{name:'小型角色活動',size:'1–3章、專屬訊息、語音/信件、紀念卡/既有資產、簡單獎勵',use:'生日・個人生活・家庭・戀愛紀念・日常陪伴',freq:'固定生日＋日常',days:'3–7天'},
 C:{name:'日常內容更新',size:'聊天話題、宿舍事件、城市偶遇、郵件、日常對話、收藏描述、節日問候',use:'不要求每次新卡池',freq:'持續',days:'常駐'}
};
var STATUSES = ['IDEA','PLANNED','WRITING','STORY REVIEW','STORY READY','ASSET PENDING',
 'IMPLEMENTING','TESTING','TEST PASSED','RELEASE READY','SCHEDULED','LIVE','ENDED',
 'ARCHIVED','RERUN','BLOCKED'];
var STATUS_ZH = {'IDEA':'靈感儲備','PLANNED':'企劃完成','WRITING':'劇情編寫','STORY REVIEW':'劇情審查',
 'STORY READY':'劇情完成','ASSET PENDING':'資產待完成','IMPLEMENTING':'程式整合','TESTING':'測試中',
 'TEST PASSED':'測試通過','RELEASE READY':'等待正式發行','SCHEDULED':'已排定發行','LIVE':'活動進行中',
 'ENDED':'活動結束','ARCHIVED':'已歸檔','RERUN':'復刻中','BLOCKED':'待解決問題'};
/* 年度行事曆候選；scale 為建議規模，status 為目前儲備狀態（可本機調整） */
var CALENDAR = [
 {month:1,title:'冬日樂章',scale:'B',focus:'白予澈生日 1/17',items:'生日特輯・冬季音樂會・茶會雪景・新年回顧・冬季卡池復刻',status:'PLANNED'},
 {month:2,title:'未寄出的信',scale:'A',focus:'情感及陪伴',items:'情人節・四人書信・戀愛限定＋友情版・手寫信收藏（未進戀愛線也可參與）',status:'TEST PASSED'},
 {month:3,title:'春日漫遊',scale:'A',focus:'城市生活',items:'花季・公園城市探索・野餐攝影・春季服裝・輕量日常',status:'IDEA'},
 {month:4,title:'鏡頭之外',scale:'A',focus:'時尚品牌',items:'雜誌・香氛・腕錶服裝・個人訪談・時尚卡池・經紀人工作事件',status:'PLANNED'},
 {month:5,title:'星蝕運動會',scale:'S',focus:'公司跨團',items:'四團混合隊伍・競賽・公司合照・跨團日常（大型可隔年）',status:'IDEA'},
 {month:6,title:'OFF ORBIT',scale:'A',focus:'宿舍團綜',items:'宿舍禁止事項・料理・遊戲之夜・交換興趣・今天不營業・團體休假',status:'TEST PASSED'},
 {month:7,title:'海風與盛夏',scale:'S',focus:'夏曜安生日 7/18',items:'生日特輯・霽洲旅行・海岸團綜・夏日卡池歌曲・旅行紀事（生日與大型錯開）',status:'PLANNED'},
 {month:8,title:'與星同行',scale:'S',focus:'出道週年 8/12・年度最高優先',items:'週年劇情・粉絲感謝・直播・特別舞台・紀念卡・音樂回顧・年度紀事',status:'PLANNED'},
 {month:9,title:'夜色與節奏',scale:'B',focus:'沈律衡生日 9/27',items:'生日特輯・爵士・秋日咖啡・個人創作・成熟時尚・私人短篇',status:'PLANNED'},
 {month:10,title:'午夜假面',scale:'S',focus:'平行世界',items:'假面舞會/古風/奇幻・神祕身分・特殊服裝卡池（每年可換主題）',status:'IDEA'},
 {month:11,title:'不滅的旋律',scale:'B',focus:'陸燼生日 11/18',items:'生日特輯・樂團回憶・音樂創作・Live House・搖滾卡面・童年番外',status:'PLANNED'},
 {month:12,title:'雪落之時',scale:'S',focus:'冬季旅行年度回顧',items:'霧嶺旅行・年末節慶・冬季服裝・年度音樂回顧・成員年度信・年末收藏',status:'PLANNED'}
];
var RHYTHM = ['第1週 活動預告及新內容介紹','第2週 主要活動故事開放',
 '第3週 附加故事・個人互動・活動任務','第4週 回顧・獎勵結算・下一期預告',
 '休息期：常駐番外・復刻・日常更新・小型登入獎勵・音樂欣賞・維護・意見整理（不要求每月大型）'];
var BIRTHDAYS = [
 {who:'陸燼',date:'11/18',theme:'音樂・童年・自由・私人回憶',items:'童年回憶・音樂工作室・樂團照片・禮物・共同慶祝・私人表演',
  lines:'陸燼：「又不是第一次過生日，搞這麼隆重幹嘛？」玩家：「那你不要禮物了？」陸燼：「……我又沒這樣說。」'},
 {who:'白予澈',date:'1/17',theme:'音樂・藝術・冬日・私人時間',items:'私人音樂會・展覽・茶會・家庭祝福・手寫樂譜・冬季照片',
  lines:'白予澈：「禮物的話，其實不需要特別準備。」玩家：「那你想要什麼？」白予澈：「今天的時間，可以留一點給我嗎？」（依關係階段）'},
 {who:'夏曜安',date:'7/18',theme:'夏日・甜點・熱鬧・成長',items:'驚喜派對・蛋糕・遊樂園・海岸旅行・家庭祝福・粉絲應援',
  lines:'夏曜安：「今天我是不是可以吃兩塊蛋糕？」沈律衡：「你剛才已經吃了兩塊。」夏曜安：「那是試吃！」'},
 {who:'沈律衡',date:'9/27',theme:'成熟・私人生活・音樂・時間',items:'私人晚餐・爵士・腕錶紀念物・家庭訊息・職涯回顧・安靜陪伴',
  lines:'玩家：「生日願望呢？」沈律衡：「沒有特別想要的東西。」玩家：「那總有想做的事情吧？」沈律衡：「今天先不安排工作。」'},
 {who:'玩家',date:'選填',theme:'不強制真實年份・可選啟用',items:'四人個人＋團體＋同事＋家庭祝福・免費紀念禮物・專屬故事；依進度知情，戀愛線額外私人祝福；可補領不永久失去',lines:''}
];
var BIRTHDAY_REWARDS = '年度紀念卡・生日信・專屬稱號・生日紀事・主頁對話・主題背景・合理免費星墨；核心劇情不要求抽生日 SSR';
var POOLS = [
 {k:'常駐卡池',v:'基礎角色・日常/公司/宿舍造型・部分常駐故事卡，長期取得'},
 {k:'專輯卡池',v:'FIRST ORBIT 初軌六曲概念（Ink the Stars／Velvet Eclipse／Lunar Code／Shine Brighter／Silent Crown／Orbit Line），整合既有資產'},
 {k:'活動卡池',v:'大型/中型活動：夏日・冬日・時尚・團綜・跨團'},
 {k:'生日卡池',v:'每人每年一張主要生日紀念 SSR，依美術產能與經濟平衡'},
 {k:'週年卡池',v:'團體成長年度紀念，團體卡＋個人卡'},
 {k:'平行世界卡池',v:'古風・幻想・王子・假面舞會，故事記憶獨立管理'},
 {k:'復刻卡池',v:'過往限定再取得，不降低已持有稀有度或價值'}
];
var FAIRNESS = ['先盤點既有抽卡・保底・稀有度','新增卡池明示：開放/結束日期・卡片清單・稀有度・實際機率・保底規則與是否繼承・重複處理・復刻可能性',
 '避免同時過多限定卡池；生日/週年/大型重疊評估免費資源','不未公開機率、不暗中調整個人機率','不要求抽指定卡才能懂共同主線',
 '真實付費須另確認法規・平台政策・消費者保護・付款安全'];
var CARD_REUSE = '分類：常駐・專輯概念・日常自拍・古風・新年・聖誕・冬季・時尚・特殊服裝・雙人・團體紀念。'+
 '每卡確認角色・稀有度・原名・卡池・是否已發行/已持有・歌曲・故事・可用活動・世界線・美術審核。'+
 '已發行不因重分類消失、不未授權改持有資料；同卡可回顧展示不必重生。';
var MUSIC = [
 {k:'正式專輯',v:'共同世界線；記錄日期・名稱・曲目・主打・分工・風格・MV舞台・封面・主線對應'},
 {k:'個人歌曲',v:'角色獨立音樂方向，不代表退團'},
 {k:'雙人合作',v:'六組各有音樂特色與創作關係'},
 {k:'活動歌曲',v:'季節・團綜・週年・特殊舞台・品牌・平行世界'},
 {k:'特殊版本',v:'Acoustic／Piano／Live／Instrumental／Winter／Anniversary；優先既有重編，不每活動新歌'},
 {k:'聲線管理',v:'音域・音色・咬字・演唱・情緒・適合曲風・合法授權來源・模型版本・試聽審核；不用未授權真人聲線，未經製作人審核不定案'}
];
var RERUN = {types:'完整復刻（故事＋部分任務）・故事復刻・卡池復刻・紀念復刻',
 rules:'保留原始時間年齡不改寫成現在；已完成保留進度收藏；新玩家補讀；獎勵是否重得事先公告；防重複領取異常'};
var ARCHIVE_YEAR = '每年獨立年度紀事：主線・專輯歌曲・演出・團照・成員/玩家生日・旅行・品牌・團綜・粉絲・獎項・私人回憶；'+
 '不因新年度清除；戀愛依世界線、平行獨立分類。';
var REWIND = {name:'ASTRA REWIND｜星軌回望（候選名）',
 items:'已閱讀故事・最常陪伴成員・已解鎖/最常播放歌曲・完成活動・探索城市・收藏卡片・解鎖紀事・工作成就・戀愛回憶',
 rules:'僅實際記錄不虛構；不以時數・消費・登入天數評價喜愛程度'};
var NEWPLAYER = '常駐主線・常駐個人故事・活動回顧・背景番外・新手資源・系統教學・過往歌曲管道・復刻卡池・基礎收藏；重要關係世界觀不永久限定早期活動';
var TASKS = ['夏日旅行：讀旅行故事・海岸遊戲・收集紀念','團體綜藝：宿舍事件・料理/遊戲挑戰',
 '品牌合作：概念會議・拍攝企劃','生日：讀生日故事・選祝福・紀念物','週年：回顧音樂・週年故事・紀念舞台',
 '原則：主題化、避免大量重複、不強制清體力、不要求鬧鐘/特定時間登入取核心故事'];
var NOTICES = {cats:'版本更新・活動預告・卡池資訊・音樂發行・角色生日・系統維護・問題修正・補償・復刻・製作人公告',
 rule:'現實營運公告與世界內公告（星蝕方舟娛樂/角色）分開，不混淆來源'};
var WORKBENCH = [
 ['營運企劃','年度排程・主題・規模・順序・資源需求'],
 ['編劇','活動故事・對話・個人支線・日常・私人視角'],
 ['劇情審查','一致性・OOC・星曆・知情・世界線・銜接'],
 ['美術管理','資產盤點・卡面/場景需求・提示詞・外貌一致・審核狀態'],
 ['音樂管理','企劃・歌詞候選・曲風・聲線規格・再利用・授權版本'],
 ['經濟平衡','星墨/星幣發放・獎勵・卡池保底・重複領取檢查'],
 ['技術測試','解鎖・閱讀・獎勵・存檔・跨裝置・隔離・安全・回歸'],
 ['營運審核','整合結果，產出發行報告供製作人確認']];
var WORKFLOW = ['從儲備庫選候選活動','檢查時間軸及角色設定','建立活動企劃','撰寫完整故事',
 '劇情審查及修正','盤點既有美術及音樂','建立缺少資產清單','配置任務及獎勵','整合測試服',
 '功能及回歸測試','產出發行報告','等待製作人正式發行批准','依授權正式部署','監測活動異常','結算及回顧歸檔'];
var PRODUCER = {auto:'候選活動規劃・一般劇情・角色日常・資產分類・測試服施工・劇情審查・問題修正・活動報告',
 approve:'正式服部署・正式活動發行・重大角色設定・核心世界觀・重大主線轉折・真實金錢支出・付費商品上架・正式聲線定案・不可逆資料操作・玩家資料批次修改・核心經濟重大調整'};
var VERSIONS = [
 {v:'V1.0 FIRST ORBIT',items:'共同主線・角色故事・戀愛・核心經營・聊天・收藏'},
 {v:'V1.X',items:'BEFORE ORBIT・OFF ORBIT・家庭童年番外・季節旅行・品牌合作・跨團・平行世界・生日週年'},
 {v:'V2.0',items:'SE130 後新主線，FIRST ORBIT 完成後規劃；不提前解散・退團・婚姻・重大悲劇'},
 {v:'長期擴充',items:'住宅布置・完整衣櫃・深度城市・大型巡演・其他團專屬・完整影音（依需求評估）'}];
var NOW = ['統一活動儲備資料','活動分類及狀態管理','年度候選行事曆','既有卡面及音樂資產對照',
 '活動與主線時間軸對照','共用活動框架規劃'];
/* ---- local producer state (test only) ---- */
var KEY='astra-ops-v1';
function load(){try{var s=JSON.parse(global.localStorage.getItem(KEY));
  if(!s||typeof s!=='object'||Array.isArray(s))return {};
  if(!s.status||typeof s.status!=='object'||Array.isArray(s.status))s.status={};
  if(!Array.isArray(s.audit))s.audit=[];return s;}catch(e){return {status:{},audit:[]};}}
function save(s){try{global.localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
function statusOf(m){var s=load();return (s.status&&s.status[m])||CALENDAR[m-1].status;}
function setStatus(month,status,approved){
  if(!(month>=1&&month<=12))return {ok:false,reason:'月份需為 1～12'};
  if(STATUSES.indexOf(status)<0)return {ok:false,reason:'未知狀態'};
  if((status==='LIVE'||status==='SCHEDULED'||status==='RELEASE READY')&&!approved)
    return {ok:false,reason:'正式發行須製作人批准（勾選批准後再設定）'};
  var s=load();s.status=s.status||{};s.status[month]=status;
  s.audit=s.audit||[];s.audit.push({month:month,status:status,approved:!!approved,at:new Date().toISOString()});
  save(s);return {ok:true};
}

/* ---- 年度活動玩家端接線（2026-12-21 任務C）----
   行事曆原本只存製作人狀態，玩家端看不到也不受日期驅動。本段把
   「日期 + 製作人狀態」換算成玩家可見資訊，規則：
   - 當月活動只有狀態 LIVE / RERUN 才對玩家顯示（標題＋週節奏），
     PLANNED/IDEA/TESTING 等儲備狀態一律不顯示，items/focus 等
     企劃內容永不進玩家端（無劇透）。
   - 下月活動只有 SCHEDULED（已批准排定）且距月初 <=7 天才預告，
     只露標題與月份。
   - 限定池窗口鏡像 index.html 既有 b1 定義（christmas/newyear/
     valentine/summer），不另定日期；測試會比對 index 字串防漂移。
     預告＝開始前 7 天內；復刻＝同一池次年再開，獎勵去重鍵
     poolId:occurrenceYear，已完成/已領不重複（規則文字玩家端已公告：
     限定錯過可於復刻取得、不永久絕版）。
   - 四人生日（公開設定日期）當天顯示生日提示。
   純函式吃 'YYYY-MM-DD' 字串，node 可測；瀏覽器端以本機日期組裝。 */
var POOL_WINDOWS = [
 {id:'christmas',label:'雪國星鈴夜',kind:'聖誕限定',start:'12-01',end:'12-26',windowLabel:'12/1–12/26'},
 {id:'newyear',label:'零點星軌',kind:'跨年限定',start:'12-27',end:'01-03',windowLabel:'12/27–1/3'},
 {id:'valentine',label:'緋紅星語',kind:'情人節限定',start:'02-01',end:'02-15',windowLabel:'2/1–2/15'},
 {id:'summer',label:'盛夏星浪',kind:'夏日限定',start:'07-01',end:'08-31',windowLabel:'7/1–8/31'}
];
var PREVIEW_DAYS = 7;
var RERUN_PLAYER_NOTE = '限定卡錯過後可於復刻或補收集途徑取得，不會永久絕版';
function parseDateStr(ds){
  var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ds||''));
  if(!m)return null;
  var y=+m[1],mo=+m[2],d=+m[3];
  if(mo<1||mo>12||d<1||d>31)return null;
  return {y:y,mo:mo,d:d,md:m[2]+'-'+m[3]};
}
function dayNum(y,mo,d){return Math.floor(Date.UTC(y,mo-1,d)/86400000);}
function mdParts(md){return {mo:+md.slice(0,2),d:+md.slice(3,5)};}
/* 單一限定池在某日的階段：open / preview（開始前7天內）/ upcoming。
   occurrenceYear＝這一輪的起始年份（跨年池 1 月屬前一年那輪），
   claimKey 供獎勵/完成去重：同池同輪只領一次，復刻新輪新鍵。 */
function poolPhaseAt(pool,ds){
  var p=parseDateStr(ds);if(!p||!pool)return null;
  var wrap=pool.start>pool.end;
  var inWin=wrap?(p.md>=pool.start||p.md<=pool.end)
               :(p.md>=pool.start&&p.md<=pool.end);
  var sp=mdParts(pool.start),ep=mdParts(pool.end);
  if(inWin){
    var occY=(wrap&&p.md<=pool.end)?p.y-1:p.y;
    var endY=wrap?occY+1:occY;
    return {id:pool.id,label:pool.label,kind:pool.kind,
      windowLabel:pool.windowLabel,phase:'open',
      occurrenceYear:occY,claimKey:pool.id+':'+occY,
      daysLeft:dayNum(endY,ep.mo,ep.d)-dayNum(p.y,p.mo,p.d),
      rerunNote:RERUN_PLAYER_NOTE};
  }
  /* 下一輪開始日：今年開始日已過（且不在窗內）就看明年。 */
  var startY=p.y;
  if(dayNum(p.y,sp.mo,sp.d)<=dayNum(p.y,p.mo,p.d))startY=p.y+1;
  var daysToStart=dayNum(startY,sp.mo,sp.d)-dayNum(p.y,p.mo,p.d);
  return {id:pool.id,label:pool.label,kind:pool.kind,
    windowLabel:pool.windowLabel,
    phase:daysToStart<=PREVIEW_DAYS?'preview':'upcoming',
    occurrenceYear:startY,claimKey:pool.id+':'+startY,
    daysToStart:daysToStart,rerunNote:RERUN_PLAYER_NOTE};
}
function poolStatusesAt(ds){
  return POOL_WINDOWS.map(function(pool){return poolPhaseAt(pool,ds);})
    .filter(Boolean);
}
/* 是否復刻輪：historyYears 為過去實際開過的起始年份清單；
   本輪年份不在清單且清單有更早年份＝復刻。無歷史資料不宣稱復刻。 */
function isRerunOccurrence(poolId,occurrenceYear,historyYears){
  if(!Array.isArray(historyYears)||!historyYears.length)return false;
  if(historyYears.indexOf(occurrenceYear)>=0)return false;
  return historyYears.some(function(y){return y<occurrenceYear;});
}
function monthPhaseLabel(day){
  if(day<=7)return RHYTHM[0].replace(/^第1週 /,'');
  if(day<=14)return RHYTHM[1].replace(/^第2週 /,'');
  if(day<=21)return RHYTHM[2].replace(/^第3週 /,'');
  return RHYTHM[3].replace(/^第4週 /,'');
}
/* 玩家端年度視圖。overrides＝{month:status}（測試/製作人本機狀態），
   未給就讀 statusOf（本機 astra-ops-v1）。只回玩家安全欄位。 */
function annualPlayerView(ds,overrides){
  var p=parseDateStr(ds);
  if(!p)return {date:null,current:null,preview:null,birthdays:[],pools:[]};
  function st(m){
    if(overrides&&overrides[m])return overrides[m];
    return statusOf(m);
  }
  var cur=null,curStatus=st(p.mo);
  if(curStatus==='LIVE'||curStatus==='RERUN'){
    cur={month:p.mo,title:CALENDAR[p.mo-1].title,
      phase:monthPhaseLabel(p.d),rerun:curStatus==='RERUN'};
  }
  var preview=null;
  var nextMo=p.mo===12?1:p.mo+1;
  var nextY=p.mo===12?p.y+1:p.y;
  var daysToNextMonth=dayNum(nextY,nextMo,1)-dayNum(p.y,p.mo,p.d);
  if(!cur&&st(nextMo)==='SCHEDULED'&&daysToNextMonth<=PREVIEW_DAYS){
    preview={month:nextMo,title:CALENDAR[nextMo-1].title,
      daysToStart:daysToNextMonth};
  }
  var bdays=BIRTHDAYS.filter(function(b){
    var m=/^(\d+)\/(\d+)$/.exec(b.date||'');
    return m&&+m[1]===p.mo&&+m[2]===p.d;
  }).map(function(b){return {who:b.who,date:b.date};});
  return {date:ds,current:cur,preview:preview,birthdays:bdays,
    pools:poolStatusesAt(ds).filter(function(x){return x.phase!=='upcoming';})};
}
function todayStr(){
  var d=new Date();
  function z(n){return ('0'+n).slice(-2);}
  return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());
}
function validate(){
  var errs=[];
  if(CALENDAR.length!==12)errs.push('calendar!=12');
  CALENDAR.forEach(function(c,i){if(c.month!==i+1)errs.push('month order '+c.month);
    if(!SCALES[c.scale])errs.push('scale '+c.month);
    if(STATUSES.indexOf(c.status)<0)errs.push('status '+c.month);});
  if(STATUSES.length!==16)errs.push('statuses!=16');
  if(WORKFLOW.length!==15)errs.push('workflow!=15');
  if(WORKBENCH.length!==8)errs.push('workbench!=8');
  if(BIRTHDAYS.length!==5)errs.push('birthdays!=5');
  return errs;
}
global.AstraOps={SCALES:SCALES,STATUSES:STATUSES,CALENDAR:CALENDAR,
 BIRTHDAYS:BIRTHDAYS,POOLS:POOLS,WORKFLOW:WORKFLOW,VERSIONS:VERSIONS,
 POOL_WINDOWS:POOL_WINDOWS,poolPhaseAt:poolPhaseAt,
 poolStatusesAt:poolStatusesAt,isRerunOccurrence:isRerunOccurrence,
 annualPlayerView:annualPlayerView,
 statusOf:statusOf,setStatus:setStatus,validate:validate};
if(typeof module!=='undefined'&&module.exports)module.exports=global.AstraOps;
if(typeof document==='undefined')return;
/* ---- panel UI ---- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var css=document.createElement('style');css.id='astra-ops-css';
css.textContent='.aop-wrap{position:fixed;inset:0;z-index:99992;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:44px 10px 10px;box-sizing:border-box}'+
 '.aop-panel{width:min(1100px,100%);max-height:calc(100dvh - 64px);overflow:auto;background:linear-gradient(160deg,#241647,#120b2a);color:#f3efff;border:1px solid rgba(196,167,255,.5);border-radius:18px;padding:16px;box-sizing:border-box}'+
 '.aop-head{display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:-16px;background:#1d1240;padding:10px 0;z-index:2}'+
 '.aop-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.aop-tab,.aop-act{min-height:42px;padding:8px 14px;border-radius:999px;border:1px solid rgba(196,167,255,.55);background:rgba(88,62,160,.55);color:#fff;font-weight:700;cursor:pointer}'+
 '.aop-tab.on{background:#7c5cd6}.aop-grid{display:grid;grid-template-columns:1fr;gap:10px}'+
 '@media(min-width:768px){.aop-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1200px){.aop-grid{grid-template-columns:repeat(3,1fr)}}'+
 '.aop-card{border:1px solid rgba(196,167,255,.35);border-radius:14px;padding:12px;background:rgba(255,255,255,.05)}'+
 '.aop-muted{color:#cfc4f2;font-size:.9rem;line-height:1.6}.aop-hi{color:#ffe9a8;font-weight:800}'+
 '.aop-sel{min-height:40px;border-radius:10px;background:#2a1b52;color:#fff;border:1px solid rgba(196,167,255,.55);padding:6px;max-width:100%}';
document.head.appendChild(css);
var wrap=document.createElement('div');wrap.className='aop-wrap';wrap.id='aop-wrap';
wrap.innerHTML='<div class="aop-panel" role="dialog" aria-label="年度營運後台">'+
 '<div class="aop-head"><h2>年度營運・後台簡版</h2><button class="aop-act" id="aop-close" style="min-width:76px">關閉</button></div>'+
 '<p class="aop-muted">APPROVED DRAFT 候選排程，可調整；FIRST ORBIT 主線與核心功能優先。'+
 '本機狀態調整只存測試服（astra-ops-v1），不碰玩家存檔；正式發行/部署須製作人批准。</p>'+
 '<div class="aop-tabs" id="aop-tabs"></div><div id="aop-body"></div></div>';
document.body.appendChild(wrap);
wrap.querySelector('#aop-close').onclick=function(){wrap.style.display='none';};
var TABS=[['cal','年度行事曆'],['scale','規模・狀態'],['birth','生日・卡池'],
 ['music','音樂・復刻・紀事'],['flow','流程・權限・版本']];
var cur='cal';
function card(t,body){return '<div class="aop-card"><b>'+esc(t)+'</b><p class="aop-muted">'+body+'</p></div>';}
function render(){
  wrap.querySelector('#aop-tabs').innerHTML=TABS.map(function(t){
    return '<button class="aop-tab'+(cur===t[0]?' on':'')+'" data-tab="'+t[0]+'">'+t[1]+'</button>';}).join('');
  wrap.querySelectorAll('[data-tab]').forEach(function(b){b.onclick=function(){cur=b.dataset.tab;render();};});
  var b=wrap.querySelector('#aop-body');
  if(cur==='cal'){
    b.innerHTML='<div class="aop-grid">'+CALENDAR.map(function(c){
      var st=statusOf(c.month);
      return '<div class="aop-card"><b>'+c.month+'月｜'+esc(c.title)+'</b> <span class="aop-hi">'+c.scale+'級</span>'+
       '<p class="aop-muted">'+esc(c.focus)+'<br>'+esc(c.items)+'<br>狀態：'+esc(st)+' '+esc(STATUS_ZH[st])+'</p>'+
       '<select class="aop-sel" data-month="'+c.month+'" aria-label="'+c.month+'月活動狀態">'+
       STATUSES.map(function(s){return '<option value="'+s+'"'+(s===st?' selected':'')+'>'+s+' '+STATUS_ZH[s]+'</option>';}).join('')+
       '</select></div>';}).join('')+'</div>'+
     '<p class="aop-muted"><label><input type="checkbox" id="aop-approve"> 製作人已批准正式發行（RELEASE READY／SCHEDULED／LIVE 需勾選）</label></p>'+
     '<p class="aop-muted" id="aop-msg"></p><h3>每月節奏</h3><div class="aop-grid">'+
     RHYTHM.map(function(r){return card(r,'');}).join('')+'</div>';
    b.querySelectorAll('select[data-month]').forEach(function(sel){
      sel.onchange=function(){
        var ok=b.querySelector('#aop-approve').checked;
        var r=setStatus(+sel.dataset.month,sel.value,ok);
        b.querySelector('#aop-msg').textContent=r.ok?
          sel.dataset.month+'月狀態已更新為 '+sel.value+'（本機紀錄）':('未更新：'+r.reason);
        if(!r.ok)render();
      };});
  }else if(cur==='scale'){
    b.innerHTML='<h3>活動規模</h3><div class="aop-grid">'+Object.keys(SCALES).map(function(k){
      var s=SCALES[k];return card(k+'級 '+s.name,esc(s.size)+'<br>適用：'+esc(s.use)+
      '<br>'+esc(s.freq)+'・期間 '+esc(s.days));}).join('')+'</div>'+
     '<h3>活動狀態（劇情/美術/音樂/程式分開記錄）</h3><div class="aop-grid">'+
     STATUSES.map(function(s){return card(s,esc(STATUS_ZH[s]));}).join('')+'</div>';
  }else if(cur==='birth'){
    b.innerHTML='<h3>生日制度</h3><div class="aop-grid">'+BIRTHDAYS.map(function(x){
      return card(x.who+'｜'+x.date,esc(x.theme)+'<br>'+esc(x.items)+(x.lines?'<br>'+esc(x.lines):''));}).join('')+'</div>'+
     '<p class="aop-muted">共通獎勵：'+esc(BIRTHDAY_REWARDS)+'</p>'+
     '<h3>卡池制度</h3><div class="aop-grid">'+POOLS.map(function(p){return card(p.k,esc(p.v));}).join('')+'</div>'+
     '<h3>公平性</h3><div class="aop-grid">'+FAIRNESS.map(function(f){return card(f,'');}).join('')+'</div>'+
     '<p class="aop-muted">卡面再利用：'+esc(CARD_REUSE)+'</p>';
  }else if(cur==='music'){
    b.innerHTML='<h3>音樂發行與聲線</h3><div class="aop-grid">'+
     MUSIC.map(function(m){return card(m.k,esc(m.v));}).join('')+'</div>'+
     '<div class="aop-grid">'+card('復刻制度',esc(RERUN.types)+'<br>'+esc(RERUN.rules))+
     card('星墨紀事年度收藏',esc(ARCHIVE_YEAR))+
     card(REWIND.name,esc(REWIND.items)+'<br>'+esc(REWIND.rules))+
     card('新玩家追趕',esc(NEWPLAYER))+
     card('公告',esc(NOTICES.cats)+'<br>'+esc(NOTICES.rule))+'</div>'+
     '<h3>活動任務</h3><div class="aop-grid">'+TASKS.map(function(t){return card(t,'');}).join('')+'</div>';
  }else{
    b.innerHTML='<h3>AI 營運工作台（整合 Story Studio，不必八個獨立代理）</h3><div class="aop-grid">'+
     WORKBENCH.map(function(w,i){return card((i+1)+'. '+w[0],esc(w[1]));}).join('')+'</div>'+
     '<h3>自動化流程 15 步</h3><div class="aop-grid">'+
     WORKFLOW.map(function(w,i){return card('STEP '+('0'+(i+1)).slice(-2),esc(w));}).join('')+'</div>'+
     '<div class="aop-grid">'+card('AI 可自主',esc(PRODUCER.auto))+
     card('須製作人批准',esc(PRODUCER.approve))+'</div>'+
     '<h3>長期版本</h3><div class="aop-grid">'+
     VERSIONS.map(function(v){return card(v.v,esc(v.items));}).join('')+'</div>'+
     '<h3>目前優先執行</h3><div class="aop-grid">'+
     NOW.map(function(n,i){return card((i+1)+'. '+n,'');}).join('')+'</div>';
  }
}
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
function openPanel(){if(!isProducerFlag())return false;wrap.style.display='flex';render();}
/* 玩家端年度提示：只顯示 annualPlayerView 的玩家安全欄位（當月已
   批准活動/下月預告/生日/限定池開放或預告），儲備企劃不露面。
   當日可關閉，關閉紀錄只存日期鍵，不碰玩家存檔。 */
function annualBannerLines(view){
  var lines=[];
  if(view.current)lines.push((view.current.rerun?'復刻進行中｜':'活動進行中｜')+
    view.current.title+'・'+view.current.phase);
  if(view.preview)lines.push('即將開始｜'+view.preview.title+
    '（'+view.preview.month+'月，'+view.preview.daysToStart+'天後）');
  view.birthdays.forEach(function(b){
    lines.push('今天是'+b.who+'的生日');});
  view.pools.forEach(function(x){
    lines.push(x.phase==='open'
      ?('限定卡池開放中｜'+x.label+'（'+x.windowLabel+'，還剩'+x.daysLeft+'天）')
      :('限定卡池預告｜'+x.label+'（'+x.windowLabel+'，'+x.daysToStart+'天後開放）'));
  });
  return lines;
}
function showAnnualBanner(){
  try{
    var ds=todayStr();
    var view=annualPlayerView(ds);
    var lines=annualBannerLines(view);
    if(!lines.length)return false;
    var dismissKey='astra-annual-banner-dismissed-'+ds;
    try{if(global.localStorage.getItem(dismissKey)==='1')return false;}catch(e){}
    if(document.getElementById('astra-annual-banner'))return false;
    /* 彈窗統一順序：登記/教學/成就/章節完成/故事沉浸期間不跳活動
       橫幅，延後重試，阻擋層關閉後才出現（不與其他彈窗堆疊） */
    if(document.querySelector('#astra-staff-guide,#astra-ach-card,'+
        '#astra-onboard,#astra-chapter-done,#sn-nav,'+
        '[role="dialog"][aria-label="登記經紀人資料"]')||
        document.body.classList.contains('astra-immersive')){
      setTimeout(showAnnualBanner,1500);return false;
    }
    var bar=document.createElement('div');
    bar.id='astra-annual-banner';
    bar.setAttribute('role','status');
    /* 公告改主頁 in-flow 槽位（成員列之後、入口列之前）：推開
       內容、不浮壓入口/故事卡；無主頁容器時才退回 fixed。 */
    var slot=document.querySelector('#astra-main-home .mh-wrap');
    var inFlow=!!slot;
    bar.style.cssText=inFlow
      ?('position:static;margin:.35rem .75rem .6rem;display:flex;gap:10px;'+
        'align-items:center;background:rgba(23,27,52,.96);color:#f5efe4;'+
        'border:1px solid rgba(201,168,106,.55);border-radius:1rem;'+
        'padding:9px 8px 9px 16px;font:600 13px/1.5 system-ui,sans-serif;'+
        'box-sizing:border-box')
      :('position:fixed;left:50%;transform:translateX(-50%);'+
        'bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:9000;'+
        'max-width:min(92vw,560px);display:flex;gap:10px;align-items:center;'+
        'background:rgba(23,27,52,.96);color:#f5efe4;'+
        'border:1px solid rgba(201,168,106,.55);border-radius:1rem;'+
        'padding:9px 8px 9px 16px;font:600 13px/1.5 system-ui,sans-serif;'+
        'box-shadow:0 14px 36px rgba(0,0,0,.45)');
    var text=document.createElement('span');
    text.textContent=lines.join('　・　');
    var btn=document.createElement('button');
    btn.type='button';btn.textContent='知道了';
    btn.setAttribute('aria-label','關閉今日活動提示');
    btn.style.cssText='flex:none;min-width:44px;min-height:44px;padding:6px 14px;'+
      'border-radius:999px;border:0;background:#c9a86a;color:#171225;'+
      'font-weight:800;cursor:pointer';
    btn.onclick=function(){
      try{global.localStorage.setItem(dismissKey,'1');}catch(e){}
      bar.remove();
    };
    bar.appendChild(text);bar.appendChild(btn);
    if(inFlow){
      var anchor=slot.querySelector('.mh-menu')||slot.firstChild;
      if(anchor&&anchor.parentNode===slot)slot.insertBefore(bar,anchor);
      else slot.appendChild(bar);
    }else document.body.appendChild(bar);
    return true;
  }catch(e){return false;}
}
if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',showAnnualBanner);
else showAnnualBanner();

global.AstraOps={open:openPanel,SCALES:SCALES,STATUSES:STATUSES,CALENDAR:CALENDAR,
 BIRTHDAYS:BIRTHDAYS,POOLS:POOLS,WORKFLOW:WORKFLOW,VERSIONS:VERSIONS,
 POOL_WINDOWS:POOL_WINDOWS,poolPhaseAt:poolPhaseAt,
 poolStatusesAt:poolStatusesAt,isRerunOccurrence:isRerunOccurrence,
 annualPlayerView:annualPlayerView,
 statusOf:statusOf,setStatus:setStatus,validate:validate};
})(typeof window!=='undefined'?window:globalThis);
