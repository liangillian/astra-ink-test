/* ASTRA:INK 經紀人職涯與團體經營 (test server only, APPROVED DRAFT).
   ASTRA MANAGEMENT｜星軌經紀 is a candidate name (PENDING).
   Candidate values are configurable test values, NOT final balance.
   Company budget is isolated from 星墨/星幣; never touches legacy saves,
   affection, main story or romance progress. No choice blocks story/romance. */
(function (global) {
'use strict';
var KEY = 'astra-management-v1';
var CONFIG = {
  candidate: true,
  offerRefresh: 'weekly-candidate',
  budgetStart: 100, budgetCap: 999,
  dims: ['音樂創作','舞台表演','大眾知名度','商業影響力','粉絲連結'],
  abilities: ['企劃能力','溝通能力','商務能力','危機處理','業界聲望']
};
var CAREER = [
  ['SE126','企劃的起點','招募四人、提出企劃、爭取預算、合約轉籍、住宿培訓'],
  ['SE127','第一次正式出道','形象公開、FIRST ORBIT、MV宣傳、出道舞台'],
  ['SE128','新人成長期','音樂節目綜藝、見面會、品牌、新人獎、培養徐可昕'],
  ['SE129','團體多元發展','個人雙人、回歸、大型品牌、跨團、個人職涯、公關'],
  ['SE130','三週年大型演唱會','大型演唱會企劃與未來方向；非遊戲結束']
];
var OFFERS = [
  {id:'mag-xia',name:'時尚雜誌封面',partner:'星瀾時尚雜誌（虛構）',members:['夏曜安'],type:'個人工作',
   time:'半天',gain:'個人人氣＋15、團體知名度＋3（候選）',stamina:-10,
   opinion:'夏曜安：「封面？！真的嗎？那我可以先看看拍攝概念嗎？」',risk:'造型概念需確認',negotiable:true,
   fx:{'大眾知名度':3,'商業影響力':2},ability:'商務能力',budget:6},
  {id:'night-lu-bai',name:'深夜音樂節目',partner:'澄曜音樂頻道（虛構）',members:['陸燼','白予澈'],type:'團體工作',
   time:'深夜',gain:'音樂口碑＋12、團體知名度＋8（候選）',stamina:-20,
   opinion:'陸燼：「現場唱？那可以。別叫我對嘴就行。」',risk:'深夜錄製影響休息',negotiable:true,
   fx:{'音樂創作':4,'大眾知名度':3},ability:'企劃能力',budget:4},
  {id:'variety-all',name:'熱門團體綜藝',partner:'星瀾綜藝台（虛構）',members:['ASTRA:INK 全員'],type:'團體工作',
   time:'一天',gain:'團體知名度＋18、粉絲活躍＋12（候選）',stamina:-25,
   opinion:'沈律衡：「先確認錄製時間，別跟下週的排練撞上。」',risk:'與排練衝突需協商',negotiable:true,
   fx:{'大眾知名度':5,'粉絲連結':4},ability:'溝通能力',budget:8},
  {id:'rest',name:'保留休假',partner:'—',members:['ASTRA:INK 全員'],type:'生活行程',
   time:'一天',gain:'體力＋20、心情＋10（候選）',stamina:20,
   opinion:'夏曜安：「真的放假？那我們要不要一起出去玩！」',risk:'無；休假有價值',negotiable:false,
   fx:{'粉絲連結':1},ability:'溝通能力',budget:0}
];
var WEEK = ['週一 團體練習','週二 錄音／個人行程','週三 部門會議','週四 舞蹈排練','週五 媒體／品牌','週六 演出／見面會','週日 休假／生活'];
var ALBUM_STAGES = ['方向概念會議','創作選曲','錄音編曲舞蹈','造型封面MV','預告宣傳','正式發行','回歸舞台','成果分析紀錄'];
var ALBUM_TRACKS = ['Ink the Stars','Velvet Eclipse','Lunar Code','Shine Brighter','Silent Crown','Orbit Line'];
var DIRECTIONS = [
  ['live','優先現場音樂表現',{'音樂創作':5,'舞台表演':2},'陸燼重視現場；製作時間增加'],
  ['concept','優先完整專輯概念',{'音樂創作':4,'粉絲連結':2},'白予澈整合架構；需更多溝通'],
  ['stage','優先舞台舞蹈特色',{'舞台表演':5,'大眾知名度':2},'夏曜安舞台記憶點；排練負荷上升'],
  ['market','優先市場商業發展',{'商業影響力':5,'大眾知名度':3},'沈律衡評估成本資源；口碑需守住'],
  ['integrate','整合四人提案',{'音樂創作':3,'舞台表演':3,'粉絲連結':2},'非永遠最佳：時間、預算、溝通成本最高']
];
var BRANDS = [
  ['陸燼','音樂設備・街頭時尚・耳機・搖滾文化'],['白予澈','藝術文化・香氛・精品・鋼琴'],
  ['夏曜安','運動・潮流服飾・甜點・攝影'],['沈律衡','腕錶・男裝・咖啡・科技']];
var PR_EVENT = {title:'演出後短影片被剪輯流傳',
  desc:'網路出現陸燼態度不佳的短影片，只保留部分畫面。先查證，不未查證公開指責。',
  options:[['verify','先確認完整影片及現場工作人員說法','危機處理'],
           ['discuss','與公關部門討論是否需要回應','溝通能力'],
           ['observe','暫時觀察輿論，同時確認陸燼狀態','危機處理'],
           ['explain','若確有不當，安排合理說明及改善','業界聲望']]};
var ASSISTANT = ['新人助理','熟悉團隊','可靠夥伴','成熟經紀人才'];
var EVENTS = ['小型公開演出','出道 Showcase','粉絲見面會','音樂祭','專場演出','城市巡演','大型演唱會','週年紀念演唱會'];
var ACHIEVEMENTS = [
  ['group','正式組團'],['album','完成首張專輯'],['debut','正式出道'],['music-show','首次音樂節目'],
  ['fanmeet','首次粉絲見面會'],['brand','首次重要品牌合作'],['award','首次獲獎'],
  ['solo','首次個人活動'],['concert','首次大型演唱會'],['anniv','三週年紀念'],
  ['dream','《夢想的起點》完成首次團體企劃'],['trust','《第一份信任》'],
  ['behind','《幕後的名字》完成首次出道企劃'],['heard','《讓作品被聽見》'],
  ['delegate','《值得託付》培養能獨立工作的助理'],['chaos','《在混亂之中》處理突發事件'],
  ['stage-out','《舞台之外》完成大型演出企劃'],['applause','《屬於妳的掌聲》職涯里程碑']];

function defaults(){var d={career:0,mode:'mixed',
  delegate:{routine:true,general:true,important:false,album:false,big:false,prNotify:true},
  offers:{},week:{},albumStage:0,direction:'',dims:{},abilities:{},
  budget:CONFIG.budgetStart,budgetLog:[],assistant:0,assistantXp:0,
  achievements:{},archive:[],pr:[],brands:[],events:{},log:[],delegateDate:'',assistDate:'',budgetApplied:false};
  CONFIG.dims.forEach(function(x){d.dims[x]=0;});
  CONFIG.abilities.forEach(function(x){d.abilities[x]=0;});return d;}
function load(){try{var s=JSON.parse(localStorage.getItem(KEY)||'null');
  if(!s||typeof s!=='object'||Array.isArray(s))return defaults();
  var d=defaults();Object.keys(d).forEach(function(k){var v=s[k];if(v===undefined)return;
    if(Array.isArray(d[k])){if(Array.isArray(v))d[k]=v;}
    else if(d[k]&&typeof d[k]==='object'){if(v&&typeof v==='object'&&!Array.isArray(v))d[k]=Object.assign({},d[k],v);}
    else if(typeof d[k]==='number'){if(typeof v==='number'&&isFinite(v))d[k]=v;}
    else if(typeof v===typeof d[k])d[k]=v;});
  d.career=Math.max(0,Math.min(CAREER.length-1,d.career|0));
  d.albumStage=Math.max(0,Math.min(ALBUM_STAGES.length-1,d.albumStage|0));
  d.budget=Math.max(0,Math.min(CONFIG.budgetCap,d.budget));
  CONFIG.dims.forEach(function(k){if(typeof d.dims[k]!=='number')d.dims[k]=0;});
  CONFIG.abilities.forEach(function(k){if(typeof d.abilities[k]!=='number')d.abilities[k]=0;});
  return d;}catch(e){return defaults();}}
var S=(typeof localStorage!=='undefined')?load():defaults();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function unlock(id){if(!S.achievements[id]){S.achievements[id]=new Date(Date.now()+288e5).toISOString().slice(0,10);
  var a=ACHIEVEMENTS.filter(function(x){return x[0]===id;})[0];
  if(a)S.archive.push('成就：'+a[1]);}}
function applyFx(fx){Object.keys(fx||{}).forEach(function(k){S.dims[k]=(S.dims[k]||0)+fx[k];});}
function decideOffer(id,action){
  var o=OFFERS.filter(function(x){return x.id===id;})[0];if(!o)return '找不到邀約';
  if(S.offers[id]==='已接受')return '「'+o.name+'」已接受並結算，不重複扣預算或加數值。';
  if(action==='accept'&&S.offers[id]==='已婉拒')return '「'+o.name+'」已婉拒；本週邀約不重複結算，下週刷新再評估。';
  if(action==='hold'){S.offers[id]='保留討論';save();return '已保留至後續討論，不阻斷主線。';}
  if(action==='decline'){S.offers[id]='已婉拒';S.log.push('婉拒：'+o.name);save();
    return '已婉拒。不同選擇各有優勢，沒有永遠正確。';}
  if(action==='negotiate'&&o.negotiable){S.offers[id]='協商中';save();
    return '已提出協商時間／條件，等待合作方回覆。';}
  if(action==='delegate'){if(S.offers[id]==='交助理處理')return '已交助理處理，不重複計算。';S.offers[id]='交助理處理';S.assistantXp+=1;maybeAssistant();save();
    return '已交由'+(S.assistant>0?'徐可昕':'公司行政及經紀部門')+'處理例行協調，重要決策仍由你確認。';}
  // accept
  if(S.budget<o.budget)return '公司企劃預算不足（需 '+o.budget+'）。可申請預算、調整規模或延後，不耗星墨。';
  S.budget-=o.budget;S.budgetLog.push(o.name+' -'+o.budget);
  S.offers[id]='已接受';applyFx(o.fx);S.abilities[o.ability]=(S.abilities[o.ability]||0)+1;
  S.archive.push('工作：'+o.name+'（'+o.members.join('、')+'）');
  if(id==='mag-xia')unlock('brand'); if(id==='variety-all')unlock('music-show');
  save();return '已接受「'+o.name+'」。'+o.opinion+' 公司預算 -'+o.budget+'（與星墨隔離）。';
}
function maybeAssistant(){var need=[0,3,7,12];
  while(S.assistant<3&&S.assistantXp>=need[S.assistant+1]){S.assistant++;
    S.archive.push('徐可昕成長：'+ASSISTANT[S.assistant]);
    if(S.assistant>=2)unlock('delegate');}}
function chooseDirection(id){var d=DIRECTIONS.filter(function(x){return x[0]===id;})[0];
  if(!d)return '';if(S.direction===id)return '已選「'+d[1]+'」，不重複結算。';
  var first=!S.direction;S.direction=id;if(first)applyFx(d[2]);
  if(first&&id==='integrate'){S.budget=Math.max(0,S.budget-10);S.budgetLog.push('整合方案溝通成本 -10');}
  if(first)S.abilities['企劃能力']++;
  S.archive.push('專輯會議方向：'+d[1]+(first?'':'（調整方向，數值不重複結算）'));save();
  return '已選「'+d[1]+'」。'+d[3]+'。成員仍保留專業意見，不永遠同意玩家。';}
function advanceAlbum(){if(S.albumStage>=ALBUM_STAGES.length-1){unlock('album');save();
    return '專輯週期完成，成果已記入星墨紀事。';}
  S.albumStage++;if(S.albumStage===5)unlock('debut');save();
  return '進入階段：'+ALBUM_STAGES[S.albumStage]+'。';}
function resolvePR(id){var o=PR_EVENT.options.filter(function(x){return x[0]===id;})[0];
  if(!o)return '';if(S.pr.indexOf(id)>=0)return '這一步已做過，可再組合其他步驟。';
  S.pr.push(id);S.abilities[o[2]]=(S.abilities[o[2]]||0)+1;
  if(S.pr.length>=2)unlock('chaos');save();
  return '已執行：'+o[1]+'。流程可組合，不必互斥。';}
function delegateRun(){var today=new Date(Date.now()+288e5).toISOString().slice(0,10);
  if(S.delegateDate===today)return '今天的委託整理已完成，明天再整理新的行程與邀約。';
  var done=[];
  if(S.delegate.routine)done.push('例行文件／提醒／交通已自動處理');
  if(S.delegate.general)done.push('一般邀約已依規則整理安排');
  if(S.delegate.important)done.push('重要邀約已整理，仍等你確認（不擅自接受重大合約）');
  if(S.delegate.prNotify)done.push('公關事件將通知你，不擅自回應');
  if(done.length){S.delegateDate=today;S.assistantXp+=1;maybeAssistant();}save();
  return done.length?done.join('；')+'。委託不耗付費貨幣、不決定戀愛、重要劇情保留補讀。'
    :'目前未開啟委託項目，可切換混合模式設定。';}
function applyBudget(n){if(S.budgetApplied||S.budgetLog.some(function(x){return String(x).indexOf('預算申請核准')>=0;})){
    S.budgetApplied=true;save();return '本期公司預算已申請核准過，不重複撥款；先用現有預算安排。';}
  n=Math.max(0,Math.min(50,parseInt(n,10)||0));S.budgetApplied=true;
  S.budget=Math.min(CONFIG.budgetCap,S.budget+n);
  S.budgetLog.push('公司預算申請核准 +'+n);save();
  return '公司企劃預算 +'+n+'（公司審核分配，與玩家星墨／星幣完全隔離）。';}

global.AstraManagement={config:CONFIG,logic:{decideOffer:decideOffer,chooseDirection:chooseDirection,
  advanceAlbum:advanceAlbum,resolvePR:resolvePR,delegateRun:delegateRun,applyBudget:applyBudget,
  state:function(){return S;},offers:OFFERS,career:CAREER}};
if(typeof document==='undefined')return;

/* ---- UI ---- */
var css=document.createElement('style');
css.textContent='#amg-panel{position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99992;display:none;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box}'+
'#amg-card{background:#171031;color:#f2edff;border:1px solid #6b57c9;border-radius:16px;width:min(980px,100%);max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box}'+
'.amg-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.amg-tab{background:#2a1d5c;color:#e8e0ff;border:1px solid #6b57c9;border-radius:999px;padding:8px 14px;cursor:pointer}.amg-tab.on{background:#6b57c9;color:#fff}'+
'.amg-grid{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:640px){.amg-grid{grid-template-columns:1fr 1fr}}@media(min-width:1024px){.amg-grid{grid-template-columns:1fr 1fr 1fr}}'+
'.amg-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px}.amg-muted{color:#b9aede;font-size:14px;line-height:1.6}'+
'.amg-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;padding:8px 12px;margin:4px 4px 0 0;cursor:pointer;min-height:40px}.amg-act[disabled]{opacity:.45}'+
'.amg-bar{height:8px;background:#2a1d5c;border-radius:99px;overflow:hidden}.amg-bar i{display:block;height:100%;background:linear-gradient(90deg,#8a76e8,#e8b45a)}';
document.head.appendChild(css);
var panel=document.createElement('div');panel.id='amg-panel';panel.setAttribute('role','dialog');
panel.setAttribute('aria-label','經紀人職涯與團體經營');
panel.innerHTML='<div id="amg-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">經紀經營</h2><button class="amg-act" id="amg-close">關閉</button></div>'+
'<p class="amg-muted">星軌經紀工作台・公司預算與星墨分開管理</p>'+
'<div class="amg-tabs" id="amg-tabs"></div><div id="amg-body"></div><p class="amg-muted" id="amg-msg" role="status"></p></div>';
document.body.appendChild(panel);
panel.querySelector('#amg-close').onclick=function(){panel.style.display='none';};
panel.addEventListener('click',function(e){if(e.target===panel)panel.style.display='none';});
var TABS=[['work','工作台'],['offers','邀約與週行程'],['album','專輯會議'],['brand','發展品牌公關'],['career','職涯與助理'],['budget','預算活動成就']];
var cur='work';
function boxes(items){return '<div class="amg-grid">'+items.map(function(x){
  return '<div class="amg-box"><h4 style="margin:0 0 6px">'+esc(x[0])+'</h4><p class="amg-muted">'+esc(x[1])+'</p>'+(x[2]||'')+'</div>';}).join('')+'</div>';}
function msg(t){panel.querySelector('#amg-msg').textContent=t;}
function bars(obj){return Object.keys(obj).map(function(k){
  var v=obj[k];return '<p class="amg-muted" style="margin:6px 0 2px">'+esc(k)+' '+v+'</p><div class="amg-bar"><i style="width:'+Math.min(100,v*10)+'%"></i></div>';}).join('');}
function render(){
  var t=panel.querySelector('#amg-tabs');t.innerHTML='';
  TABS.forEach(function(x){var b=document.createElement('button');
    b.className='amg-tab'+(cur===x[0]?' on':'');b.textContent=x[1];
    b.onclick=function(){cur=x[0];render();};t.appendChild(b);});
  var b=panel.querySelector('#amg-body');
  if(cur==='work'){
    b.innerHTML='<h3>今日重要事項</h3>'+boxes([
      ['目前職涯階段',CAREER[S.career][0]+' '+CAREER[S.career][1]+'｜'+CAREER[S.career][2],
       CAREER.map(function(c,i){return '<button class="amg-act" data-career="'+i+'">'+c[0]+'</button>';}).join('')],
      ['待處理邀約',OFFERS.filter(function(o){return !S.offers[o.id];}).length+' 份未決定；重要決策完整劇情、一般可委託、例行自動化'],
      ['公司企劃預算',S.budget+'（與星墨／星幣隔離，不耗抽卡貨幣）'],
      ['助理回報',S.assistant>0?'徐可昕（'+ASSISTANT[S.assistant]+'）整理行程與邀約中':'公司行政及經紀部門協助例行工作'],
      ['經營模式','目前：'+({self:'自主經營',delegate:'委託處理',mixed:'混合模式'}[S.mode]),
       ['self','delegate','mixed'].map(function(m){return '<button class="amg-act" data-mode="'+m+'">'+({self:'自主',delegate:'委託',mixed:'混合'}[m])+'</button>';}).join('')+
       '<button class="amg-act" id="amg-delegate">執行委託整理</button>'],
      ['委託範圍','例行自動 '+(S.delegate.routine?'開':'關')+'・一般自動 '+(S.delegate.general?'開':'關')+'・重要確認・公關通知 '+(S.delegate.prNotify?'開':'關'),
       [['routine','例行'],['general','一般'],['prNotify','公關通知']].map(function(x){
         return '<button class="amg-act" data-del="'+x[0]+'">'+x[1]+'切換</button>';}).join('')]
    ])+'<p class="amg-muted">休假也是行程的一部分，未登入不會造成永久損失。</p>';
    b.querySelectorAll('[data-career]').forEach(function(x){x.onclick=function(){
      S.career=+x.dataset.career;save();render();msg('職涯階段：'+CAREER[S.career][0]+' '+CAREER[S.career][1]);};});
    b.querySelectorAll('[data-mode]').forEach(function(x){x.onclick=function(){S.mode=x.dataset.mode;save();render();};});
    b.querySelectorAll('[data-del]').forEach(function(x){x.onclick=function(){
      S.delegate[x.dataset.del]=!S.delegate[x.dataset.del];save();render();};});
    b.querySelector('#amg-delegate').onclick=function(){msg(delegateRun());render();};
  }else if(cur==='offers'){
    var _acc=OFFERS.filter(function(o){return S.offers[o.id]==='已接受';}).length;
    var _dec=OFFERS.filter(function(o){return S.offers[o.id]==='已婉拒';}).length;
    var _pend=OFFERS.length-_acc-_dec;
    b.innerHTML='<h3>本週結算</h3><div class="amg-box"><p class="amg-muted">公司企劃預算餘額 '+S.budget+'（與星墨／星幣隔離，不耗星墨）｜邀約：已接受並結算 '+_acc+' 份、已婉拒 '+_dec+' 份、待決定 '+_pend+' 份。接受當下即扣預算並加數值，重複點擊不重複結算；婉拒本週不重複結算。邀約每週一（台北時間）刷新，跨週封存上週決定並核發週預算。</p><p class="amg-muted">最近預算明細：'+esc(S.budgetLog.slice(-5).join('；')||'尚無紀錄')+'</p></div>'+'<h3>本週工作邀約（候選數值）</h3>'+boxes(OFFERS.map(function(o){
      return [o.name+'｜'+o.members.join('、'),
        o.partner+'・'+o.type+'・時間 '+o.time+'・預算成本 '+o.budget+'・'+o.gain+'・體力 '+(o.stamina>0?'+':'')+o.stamina+
        '・風險：'+o.risk+'・'+o.opinion+(S.offers[o.id]?'・狀態：'+S.offers[o.id]:''),
        [['accept','接受'],['decline','婉拒'],['negotiate','協商'],['delegate','交助理'],['hold','保留討論']]
        .map(function(a){return '<button class="amg-act" data-offer="'+o.id+'" data-act="'+a[0]+'">'+a[1]+'</button>';}).join('')];
    }))+'<h3>週行程</h3>'+boxes(WEEK.map(function(w,i){
      return [w,S.week[i]||'未安排（可保留休假，休假有價值）',
        '<button class="amg-act" data-week="'+i+'">安排／休假切換</button>'];}));
    b.querySelectorAll('[data-offer]').forEach(function(x){x.onclick=function(){
      msg(decideOffer(x.dataset.offer,x.dataset.act));render();};});
    b.querySelectorAll('[data-week]').forEach(function(x){x.onclick=function(){
      var i=x.dataset.week;S.week[i]=S.week[i]?'':'已安排／保留休假';save();render();};});
  }else if(cur==='album'){
    b.innerHTML='<h3>專輯企劃會議</h3><p class="amg-muted">白予澈：「先確認下一張專輯的方向吧。」陸燼想做現場更強、夏曜安要舞蹈記憶點、沈律衡提醒成本。經紀人，妳怎麼想？</p>'+
      boxes(DIRECTIONS.map(function(d){return [d[1],d[3]+(S.direction===d[0]?'（已選）':''),
        '<button class="amg-act" data-dir="'+d[0]+'">支持此方向</button>'];}))+
      '<h3>專輯週期</h3><p class="amg-muted">目前：'+ALBUM_STAGES[S.albumStage]+'（'+(S.albumStage+1)+'/8）</p>'+
      '<div class="amg-bar"><i style="width:'+((S.albumStage+1)/8*100)+'%"></i></div>'+
      '<button class="amg-act" id="amg-album-next">推進下一階段</button>'+
      '<h3>FIRST ORBIT｜初軌（曲目固定）</h3>'+boxes(ALBUM_TRACKS.map(function(x,i){
        return [(i+1)+'. '+x,'自主創作：陸燼旋律、 白予澈編曲製作、夏曜安舞台、沈律衡 Rap 敘事'];}));
    b.querySelectorAll('[data-dir]').forEach(function(x){x.onclick=function(){msg(chooseDirection(x.dataset.dir));render();};});
    b.querySelector('#amg-album-next').onclick=function(){msg(advanceAlbum());render();};
  }else if(cur==='brand'){
    b.innerHTML='<h3>團體發展維度（可同時成長）</h3>'+bars(S.dims)+
      '<h3>品牌適性（非限制，虛構品牌）</h3>'+boxes(BRANDS.map(function(x){
        return [x[0],x[1],'<button class="amg-act" data-brand="'+esc(x[0])+'">評估合作</button>'];}))+
      '<h3>公關事件</h3><div class="amg-box"><h4 style="margin:0 0 6px">'+esc(PR_EVENT.title)+'</h4><p class="amg-muted">'+esc(PR_EVENT.desc)+'</p>'+
      PR_EVENT.options.map(function(o){return '<button class="amg-act" data-pr="'+o[0]+'">'+esc(o[1])+(S.pr.indexOf(o[0])>=0?' ✓':'')+'</button>';}).join('')+'</div>'+
      '<p class="amg-muted">媒體與粉絲 ORBIT 非單一意見；社群守公開權限，不提前家世與感情。許星遙為代表性粉絲 NPC。</p>';
    b.querySelectorAll('[data-brand]').forEach(function(x){x.onclick=function(){
      if(S.brands.indexOf(x.dataset.brand)<0)S.brands.push(x.dataset.brand);
      unlock('brand');save();render();
      msg('已評估 '+x.dataset.brand+' 的品牌合作：看形象、意願、條件、時間與長期影響，不只看最高收益。');};});
    b.querySelectorAll('[data-pr]').forEach(function(x){x.onclick=function(){msg(resolvePR(x.dataset.pr));render();};});
  }else if(cur==='career'){
    b.innerHTML='<h3>經紀人能力（不作主線戀愛門檻）</h3>'+bars(S.abilities)+
      '<h3>四年職涯</h3>'+boxes(CAREER.map(function(c){return [c[0]+' '+c[1],c[2]];}))+
      '<h3>經紀助理徐可昕</h3><div class="amg-box"><p class="amg-muted">目前：'+ASSISTANT[S.assistant]+
      '（經驗 '+S.assistantXp+'）出道後加入，獨立職涯非工具。</p>'+
      '<p class="amg-muted">徐可昕：「前輩，我是不是還要再確認一次交通時間？」玩家：「妳已經確認過幾次了？」「……三次。」「那就相信自己的判斷吧。」</p>'+
      '<button class="amg-act" id="amg-assist">指導並委託一項工作</button></div>'+
      '<p class="amg-muted">公司八部門：藝人經紀、音樂製作、行銷企劃、演出製作、藝人培訓、造型設計、財務行政、法務。林知夏為直接主管；親屬不繞制度。</p>';
    b.querySelector('#amg-assist').onclick=function(){
      var today=new Date(Date.now()+288e5).toISOString().slice(0,10);
      if(S.assistDate===today){msg('今天已指導並委託過一項工作，明天再安排下一項。');return;}
      S.assistDate=today;S.assistantXp+=2;maybeAssistant();save();render();
      msg('徐可昕完成一項委託工作。目前階段：'+ASSISTANT[S.assistant]+'。');};
  }else{
    b.innerHTML='<h3>公司企劃預算（隔離）</h3><div class="amg-box"><p class="amg-muted">餘額 '+S.budget+
      '｜用途：音樂、MV、造型、舞台、宣傳、場地、交通、專業人員。高預算不保證最佳。</p>'+
      '<button class="amg-act" id="amg-budget">申請預算 +20</button>'+
      '<p class="amg-muted">'+esc(S.budgetLog.slice(-5).join('；')||'尚無紀錄')+'</p></div>'+
      '<h3>大型活動成長</h3>'+boxes(EVENTS.map(function(e,i){
        return [e,S.events[e]?'已企劃':'依進度逐步開放',
          '<button class="amg-act" data-event="'+esc(e)+'">企劃</button>'];}))+
      '<h3>成就與星墨紀事</h3>'+boxes(ACHIEVEMENTS.map(function(a){
        return [a[1],S.achievements[a[0]]?'已解鎖 '+S.achievements[a[0]]:'未解鎖（不劇透細節）'];}))+
      '<h3>經營紀事</h3><p class="amg-muted">'+esc(S.archive.slice(-8).join('；')||'尚無紀錄')+'</p>';
    b.querySelector('#amg-budget').onclick=function(){msg(applyBudget(20));render();};
    b.querySelectorAll('[data-event]').forEach(function(x){x.onclick=function(){
      var already=!!S.events[x.dataset.event];S.events[x.dataset.event]=true;
      if(x.dataset.event.indexOf('大型')>=0||x.dataset.event.indexOf('週年')>=0)unlock('concert');
      if(x.dataset.event==='粉絲見面會')unlock('fanmeet');
      if(!already)S.archive.push('活動企劃：'+x.dataset.event);save();render();
      msg('已企劃「'+x.dataset.event+'」：主題、場地、曲目、舞台、宣傳、粉絲與預算由你整合，成員保留專業意見。');};});
  }
}
/* 經紀經營每次開啟回工作台，不停在上次的職涯/其他分頁 */
function openPanel(){cur='work';panel.style.display='flex';render();}
function inject(){if(document.getElementById('amg-entry'))return;
  var host=document.getElementById('ab3-tabs');if(!host)return;
  var b=document.createElement('button');b.id='amg-entry';b.className='ab3-tab';
  b.textContent='經紀經營';b.onclick=openPanel;host.appendChild(b);}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;inject();},400);})
  .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',inject);setTimeout(inject,1000);
global.AstraManagement.open=openPanel;
})(typeof window!=='undefined'?window:globalThis);
