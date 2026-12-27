/* ASTRA:INK 大型企劃（任務A+，2026-12-21，測試服本機，未部署、未標驗收）
   完整流程：接企劃→選部門/成員/自主模式/排程節奏→定案（遊戲日排程、
   成員與部門衝突預覽）→逐階段執行部門任務（不可連按跳過：任務未做完
   不能推進；不現實等待：推進消耗遊戲日）→事件決策→結案成果。
   跨系統權威（不平行保存真相）：新聞/粉絲/聲望寫 AstraIndustry、
   履歷/年度/後續邀約保留寫 AstraManagementDeep、共同記憶寫 B 線
   AstraMemoryRomance（addEntry 進其 pendingEvents outbox 待後端同步）；
   權威模組不在場時只記 pendingSync 待補送（flushCrossSync），本機
   news/resume/fans 僅為顯示鏡像與舊存檔相容。八部門對接人核 canon
   departmentLeads（高翔/陳柏哲/唐小葵為對接人、部門主管 PENDING，
   不寫成主管）。邊界：正式服不動、零付費、不重置、不刪、不改星墨
   經濟/好感/主線戀愛；數值候選可配置。 */
(function (global) {
'use strict';
var KEY = 'astra-megaproject-v1';
var DEPTS = [
  { id:'agency', name:'藝人經紀', full:'藝人經紀部', lead:'林知夏', title:'藝人經紀部主管', status:'confirmed', trait:'先看人撐不撐得住，再看行程排不排得下' },
  { id:'music', name:'音樂製作', full:'音樂製作部', lead:'程曼音', title:'音樂總監', status:'DRAFT', trait:'耳朵很挑，作品沒到位就不放行' },
  { id:'marketing', name:'行銷企劃', full:'行銷企劃部', lead:'方以諾', title:'行銷企劃部主管', status:'confirmed', trait:'節奏感強，怕宣傳自己打自己' },
  { id:'stage', name:'演出製作', full:'演出製作部', lead:'陳柏哲', title:'舞台監督', status:'PENDING_HEAD', trait:'現場不能靠運氣，備案永遠先準備' },
  { id:'training', name:'藝人培訓', full:'藝人培訓部', lead:'高翔', title:'舞蹈指導老師', status:'PENDING_HEAD', trait:'看重基本功與長期狀態，休息也是訓練' },
  { id:'styling', name:'造型設計', full:'造型設計部', lead:'唐小葵', title:'造型師', status:'PENDING_HEAD', trait:'審美先行，細節不將就' },
  { id:'finance', name:'財務行政', full:'財務行政部', lead:'梁承岳', title:'財務行政主管', status:'DRAFT', trait:'帳目清楚，超支要先講' },
  { id:'legal', name:'法務', full:'法務部', lead:'許言寧', title:'法務主管', status:'DRAFT', trait:'條款先看完，風險不藏著' }
];
var MEMBERS = [
  { id:'lujin', name:'陸燼' }, { id:'baiyuche', name:'白予澈' },
  { id:'xiayaoan', name:'夏曜安' }, { id:'shenluheng', name:'沈律衡' }
];
function memberName(id){var m=MEMBERS.filter(function(x){return x.id===id;})[0];
  return m?m.name:id;}
/* 後續邀約對應既有邀約池（management-deep 權威保留，不另造邀約系統） */
var FOLLOWUP_OFFERS = { album:'ost-lu-bai', single:'live-lu',
  brand:'brand-shen', 'solo-concert':'live-lu', tour:'variety-all' };
function dept(id){ return DEPTS.filter(function(d){return d.id===id;})[0]||null; }
/* 共用架構：專輯/單曲/品牌/個人演唱會/巡演/團體演唱會同一階段機，只換階段與部門槽 */
function st(id,name,slots){ return {id:id,name:name,slots:slots}; }
var TEMPLATES = {
  album:{name:'專輯企劃',kind:'album',stages:[st('concept','概念與選曲',['music','agency']),st('produce','製作錄音',['music','training']),st('visual','視覺與造型',['styling','marketing']),st('release','發行與宣傳',['marketing','legal','finance'])],
    event:{title:'主打歌版本抉擇',desc:'兩版混音都完成了：一版舞台感強，一版更耐聽。宣傳期只能先推一版。',choices:[
      {id:'stage',label:'先推舞台版',quality:6,fans:8,note:'舞台版先行，現場反應熱烈'},
      {id:'listen',label:'先推耐聽版',quality:8,fans:4,note:'耐聽版先行，口碑慢慢發酵'},
      {id:'both',label:'雙版分週釋出',quality:4,fans:10,note:'雙版分週釋出，討論度拉長'}]}},
  single:{name:'單曲企劃',kind:'single',stages:[st('pick','選曲與定位',['music','marketing']),st('record','錄製與影像',['music','styling']),st('promo','打歌宣傳',['marketing','agency'])],
    event:{title:'宣傳窗口撞期',desc:'打歌週撞上大型綜藝邀約，成員行程只夠選一邊做滿。',choices:[
      {id:'musicshow',label:'守住打歌舞台',quality:7,fans:5,note:'守住打歌舞台，粉絲應援集中'},
      {id:'variety',label:'上綜藝擴圈',quality:3,fans:11,note:'綜藝擴圈，新觀眾明顯增加'},
      {id:'split',label:'分組兩邊跑',quality:5,fans:7,note:'分組兩邊跑，辛苦但都顧到'}]}},
  brand:{name:'品牌合作企劃',kind:'brand',stages:[st('vet','品牌審核與條款',['legal','finance']),st('shoot','拍攝與素材',['styling','marketing']),st('launch','上線與粉絲活動',['marketing','agency'])],
    event:{title:'品牌想加拍一支影片',desc:'品牌臨時想多拍一支影片，檔期要從休息日借。',choices:[
      {id:'accept',label:'接下並補休假',quality:6,fans:6,note:'多拍一支，事後補休假'},
      {id:'decline',label:'婉拒守休息',quality:8,fans:2,note:'婉拒加拍，守住休息'},
      {id:'negotiate',label:'談成短版花絮',quality:7,fans:5,note:'改拍短版花絮，兩邊都滿意'}]}},
  'solo-concert':{name:'個人演唱會企劃',kind:'concert',stages:[st('plan','場館與曲目',['stage','music','finance']),st('rehearse','排練與造型',['stage','training','styling']),st('show','正式演出',['stage','agency']),st('wrap','結案與紀事',['finance','marketing'])],
    event:{title:'安可曲目臨時加碼',desc:'彩排時發現安可段落可以再加一首，但體力分配要重算。',choices:[
      {id:'add',label:'加碼並調整前段',quality:8,fans:7,note:'安可加碼，全場沸騰'},
      {id:'keep',label:'維持原曲目',quality:6,fans:4,note:'維持原曲目，穩定完成'},
      {id:'surprise',label:'改成驚喜清唱',quality:9,fans:6,note:'驚喜清唱，成為當晚名場面'}]}},
  tour:{name:'巡演企劃',kind:'tour',stages:[st('route','城市與場館規劃',['stage','finance','legal']),st('prep','排練與物資',['training','styling','agency']),st('legs','巡演執行',['stage','agency','marketing']),st('wrap','巡演結案與回顧',['marketing','finance'])],
    event:{title:'其中一站天氣不穩',desc:'下一站天氣預報不穩，戶外環節可能要改室內。',choices:[
      {id:'indoor',label:'提前改室內版',quality:7,fans:5,note:'提前改室內版，流程順暢'},
      {id:'wait',label:'等預報再決定',quality:4,fans:8,note:'等到最後天氣放晴，氣氛拉滿'},
      {id:'hybrid',label:'室內外雙版本準備',quality:8,fans:6,note:'雙版本準備，工作人員辛苦但穩'}]}}
};
Object.keys(TEMPLATES).forEach(function(k){
  TEMPLATES[k].members = k==='solo-concert' ? ['lujin']
    : MEMBERS.map(function(m){return m.id;});
  TEMPLATES[k].memberSelectable = k==='solo-concert';
});
var MODES = { lead:{name:'交部門主導',quality:2,trust:3,note:'部門自主發揮，信任累積最快'},
  together:{name:'一起跟進',quality:5,trust:2,note:'品質最穩，陪著一起做'},
  intervene:{name:'親自拍板',quality:3,trust:0,note:'方向由妳定，部門信任不增'} };
var PACES = { steady:{name:'穩步排程',quality:4,fans:0,daysPerStage:2},
  rush:{name:'加速推進',quality:0,fans:6,daysPerStage:1},
  rest:{name:'休息優先',quality:6,fans:-2,daysPerStage:3} };
/* 成果標籤依企劃型：專輯/單曲看榜單，品牌看曝光，演唱會/巡演看票房口碑 */
var OUTCOME_LABELS = { album:'榜單', single:'榜單', brand:'品牌曝光',
  'solo-concert':'票房口碑', tour:'巡演熱度' };
function addDaysStr(ds,n){var d=new Date(ds+'T00:00:00Z');
  d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function isObj(x){return x&&typeof x==='object'&&!Array.isArray(x);}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h.toString(36);}
function taipeiToday(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei'}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}}
function ownerOf(storage){try{var s=JSON.parse(storage.getItem('astra-ink-share-save-v1')||'null');
  var n=s&&s.player&&(s.player.id||s.player.name);return n?String(n):'guest';}catch(e){return 'guest';}}
function defaults(){return {schema:1,byOwner:{}};}
function emptyOwner(){return {projects:[],resume:[],news:[],followups:[],npcMemory:{},deptTrust:{},
  fame:0,fans:0,annual:{},memoryOutbox:[],seq:0,gameDay:1};}
function sanitize(raw){var s=isObj(raw)?raw:defaults();if(!isObj(s.byOwner))s.byOwner={};s.schema=1;return s;}

function createStore(storage,opts){
  opts=opts||{}; var todayFn=opts.today||taipeiToday;
  var S; try{S=sanitize(JSON.parse(storage.getItem(KEY)||'null'));}catch(e){S=defaults();}
  function owner(){return opts.owner||ownerOf(storage);}
  function me(){var o=owner();if(!isObj(S.byOwner[o]))S.byOwner[o]=emptyOwner();
    var m=S.byOwner[o];['projects','resume','news','followups','memoryOutbox'].forEach(function(k){if(!Array.isArray(m[k]))m[k]=[];});
    ['npcMemory','deptTrust','annual'].forEach(function(k){if(!isObj(m[k]))m[k]={};});
    if(!(m.gameDay>=1))m.gameDay=1;return m;}
  function save(){try{storage.setItem(KEY,JSON.stringify(S));}catch(e){}return S;}
  function find(id){return me().projects.filter(function(p){return p.id===id;})[0]||null;}
  function npcRemember(deptId,note){var m=me();var n=m.npcMemory[deptId]||{count:0,notes:[]};
    n.count++;n.lastNote=note;n.lastAt=todayFn();n.notes.push({at:todayFn(),note:note});
    if(n.notes.length>20)n.notes=n.notes.slice(-20);m.npcMemory[deptId]=n;
    m.deptTrust[deptId]=(m.deptTrust[deptId]||0)+1;return n;}
  function npcLine(deptId){var d=dept(deptId),n=me().npcMemory[deptId];
    if(!d)return ''; if(!n||!n.count)return d.lead+'：「第一次一起做大型企劃，我先把流程排給妳看。」';
    if(n.count>=4)return d.lead+'：「跟妳配合這麼多次了，妳的節奏我懂。這次也照老規矩，我先準備好。」';
    return d.lead+'：「上次『'+n.lastNote+'』我還記得。這次需要我怎麼配合，妳說。」';}
  function buildSchedule(p,fromGameDay){
    var tpl=TEMPLATES[p.type],per=PACES[p.pace].daysPerStage,start=todayFn();
    var g0=fromGameDay||me().gameDay;
    p.schedule=tpl.stages.map(function(stage,i){return {
      stage:stage.name,stageIndex:i,depts:(p.assignments[i]||[]).slice(),
      members:(p.members||tpl.members).slice(),
      gameStart:g0+i*per,gameEnd:g0+(i+1)*per-1,
      plannedStart:addDaysStr(start,i*per),
      plannedEnd:addDaysStr(start,(i+1)*per-1)};});
    p.plannedStart=start;
    p.plannedEnd=p.schedule.length?p.schedule[p.schedule.length-1].plannedEnd:start;
    p.gameStart=g0;
    p.gameEnd=p.schedule.length?p.schedule[p.schedule.length-1].gameEnd:g0;
    return p.schedule;
  }
  /* 衝突：同遊戲日期間共用部門或成員（排程預覽與推進中皆算） */
  function conflictsFor(p,schedule){
    if(!p)return [];
    var mine=schedule||p.schedule;if(!mine)return [];
    var out=[];
    me().projects.forEach(function(other){
      if(other.id===p.id||other.status!=='in_progress'||!other.schedule)return;
      mine.forEach(function(a){other.schedule.forEach(function(b){
        var aS=a.gameStart!=null?a.gameStart:0,aE=a.gameEnd!=null?a.gameEnd:0;
        var bS=b.gameStart!=null?b.gameStart:0,bE=b.gameEnd!=null?b.gameEnd:0;
        if(aS>bE||bS>aE)return;
        a.depts.forEach(function(d){if(b.depts.indexOf(d)>=0)
          out.push({kind:'dept',dept:d,deptName:dept(d).name,
            lead:dept(d).lead,withProject:other.name,
            stage:a.stage,gameStart:aS,gameEnd:aE});});
        (a.members||[]).forEach(function(m){
          if((b.members||[]).indexOf(m)>=0)
            out.push({kind:'member',member:m,memberName:memberName(m),
              withProject:other.name,stage:a.stage,
              gameStart:aS,gameEnd:aE});});
      });});
    });
    return out;
  }
  function previewConflicts(p){
    var saved=p.schedule,savedStart=p.gameStart,savedEnd=p.gameEnd;
    var sched=buildSchedule(p,me().gameDay);
    var conf=conflictsFor(p,sched);
    p.schedule=saved;p.gameStart=savedStart;p.gameEnd=savedEnd;
    return {schedule:sched,conflicts:conf};
  }
  /* 階段任務：每部門一項執行確認＋成員狀態確認，逐項做完才能推進 */
  function stageTasks(p,stageIdx){
    if(!isObj(p.tasks))p.tasks={};
    if(!Array.isArray(p.tasks[stageIdx])){
      var stage=TEMPLATES[p.type].stages[stageIdx];
      var list=(p.assignments[stageIdx]||[]).map(function(d,i){
        return {id:'t'+stageIdx+'-'+i+'-'+d,dept:d,
          label:dept(d).name+'・'+dept(d).lead+'（'+dept(d).title+'）：'+
            stage.name+'執行確認',done:false};});
      list.push({id:'t'+stageIdx+'-members',dept:null,
        label:'成員狀態確認：'+(p.members||[]).map(memberName).join('、'),
        done:false});
      p.tasks[stageIdx]=list;
    }
    return p.tasks[stageIdx];
  }
  function flushOutbox(){
    var m=me(),MR=global.AstraMemoryRomance;
    if(!m.memoryOutbox.length)return{ok:true,synced:0,pending:0};
    if(!(MR&&MR.addEntry&&MR.loadState&&MR.saveState))
      return{ok:false,synced:0,pending:m.memoryOutbox.length,
        msg:'共同記憶模組尚未就緒，待同步保留不遺失'};
    var ms=MR.loadState(storage),synced=0,keep=[];
    m.memoryOutbox.forEach(function(entry){
      try{var r=MR.addEntry(ms,entry);
        if(r&&(r.added||r.error==='duplicate'))synced++;else keep.push(entry);
      }catch(e){keep.push(entry);}
    });
    if(synced)MR.saveState(ms,storage);
    m.memoryOutbox=keep;save();
    return{ok:keep.length===0,synced:synced,pending:keep.length,
      msg:synced?'共同記憶已補同步 '+synced+' 筆':'共同記憶待同步保留'};
  }
  function mgmtStore(){
    var MD=global.AstraManagementDeep;
    if(!MD)return null;
    if(MD.store)return MD.store;
    if(MD.createStore)return MD.createStore(storage);
    return null;
  }
  /* 結案跨系統寫入（冪等）：industry 新聞/粉絲、mgmt-deep 履歷/邀約
     保留、B 記憶。權威不在場回 pending，flushCrossSync 補送。 */
  function crossSync(p){
    p.sync=p.sync||{};
    var out={memory:!!p.sync.memory,industry:!!p.sync.industry,
      resume:!!p.sync.resume,invite:!!p.sync.invite};
    if(!out.industry&&global.AstraIndustry&&
        global.AstraIndustry.logic&&
        global.AstraIndustry.logic.recordProjectOutcome){
      try{var r=global.AstraIndustry.logic.recordProjectOutcome({
        id:p.id,title:p.name,grade:p.outcome.grade,at:p.completedAt,
        headline:p.headline,fansDelta:Math.round(p.outcome.fanGain/5),
        fameDelta:Math.round(p.outcome.quality/2)});
        if(r.ok)out.industry=true;}catch(e){}
    }
    var ms=mgmtStore();
    if(ms&&!out.resume&&ms.recordExternalWork){
      try{var r2=ms.recordExternalWork({id:p.id,title:p.name,
        memberIds:p.members,grade:p.outcome.grade,date:p.completedAt,
        exposure:Math.round(p.outcome.quality/2),
        fanFit:Math.min(100,p.outcome.quality)});
        if(r2.ok)out.resume=true;}catch(e){}
    }
    if(ms&&!out.invite&&p.followupType&&ms.holdOffer){
      try{var r3=ms.holdOffer(FOLLOWUP_OFFERS[p.followupType],
        {note:'大型企劃「'+p.name+'」結案後續邀約'});
        if(r3.ok)out.invite=true;}catch(e){}
    }
    if(!out.memory){
      var f=flushOutbox();
      if(f.pending===0&&p.memoryEntryId)out.memory=true;
    }
    p.sync=out;
    return out;
  }
  function flushCrossSync(){
    var m=me(),done=0,pending=0;
    m.projects.filter(function(p){return p.status==='completed'&&p.outcome;})
      .forEach(function(p){var before=JSON.stringify(p.sync||{});
        var out=crossSync(p);
        if(JSON.stringify(out)!==before)done++;
        if(!(out.memory&&out.industry&&out.resume&&out.invite))pending++;});
    save();
    return {ok:pending===0,updated:done,pendingProjects:pending};
  }
  return {
    state:function(){return me();}, owner:owner, npcLine:npcLine,
    gameDay:function(){return me().gameDay;},
    /* D10（2026-12-22）：顯示天數接主存檔 save.day；企劃內部
       gameDay 時鐘獨立保留，只作排程/推進計算，不冒充主存檔天數。 */
    mainSaveDay:function(){try{var s=JSON.parse(
      storage.getItem('astra-ink-share-save-v1')||'null');
      var d=s&&Number(s.day);return d>=1?Math.floor(d):1;}
      catch(e){return 1;}},
    displayDay:function(){return this.mainSaveDay();},
    previewConflicts:function(id){var p=find(id);
      return p?previewConflicts(p):null;},
    flushCrossSync:flushCrossSync,
    scheduleOf:function(id){var p=find(id);return p?(p.schedule||buildSchedule(p)):null;},
    conflictsOf:function(id){return conflictsFor(find(id));},
    flushMemoryOutbox:flushOutbox,
    offers:function(){var done=me().projects.filter(function(p){return p.status==='completed';}).length;
      return Object.keys(TEMPLATES).map(function(k){return {type:k,name:TEMPLATES[k].name,
        stages:TEMPLATES[k].stages.length,unlocked:true,
        hint:done?'完成過企劃後，後續邀約會依成果出現':'接下後選部門與節奏，再一步步推進'};});},
    accept:function(type,goal){var tpl=TEMPLATES[type];if(!tpl)return{ok:false,msg:'未知企劃類型'};
      var m=me();m.seq++;
      var p={id:'mega-'+hash(type+todayFn()+m.seq+owner()),type:type,name:tpl.name,goal:goal||'',
        status:'scheduling',stageIndex:0,pace:'steady',assignments:{},modes:{},decisions:[],
        members:tpl.members.slice(),tasks:{},sync:{},
        history:[{at:todayFn(),gameDay:m.gameDay,note:'接下企劃'}],createdAt:todayFn()};
      tpl.stages.forEach(function(s,i){p.assignments[i]=s.slots.slice();
        s.slots.forEach(function(d){if(!p.modes[d])p.modes[d]='together';});});
      m.projects.push(p);save();
      return{ok:true,project:p,msg:'已接下「'+tpl.name+'」。先選每個階段的負責部門、參與成員、自主模式與排程節奏。'};},
    setDept:function(id,stageIdx,slotIdx,deptId){var p=find(id);if(!p)return{ok:false,msg:'找不到企劃'};
      if(p.status!=='scheduling')return{ok:false,msg:'企劃已開始推進，部門安排已鎖定'};
      if(!dept(deptId))return{ok:false,msg:'找不到部門'};
      var arr=p.assignments[stageIdx];if(!arr||slotIdx<0||slotIdx>=arr.length)return{ok:false,msg:'階段或位置不正確'};
      if(arr.indexOf(deptId)>=0&&arr[slotIdx]!==deptId)return{ok:false,msg:'同一階段不要重複排同一個部門'};
      arr[slotIdx]=deptId;if(!p.modes[deptId])p.modes[deptId]='together';save();
      return{ok:true,project:p,msg:dept(deptId).name+' 已排入「'+TEMPLATES[p.type].stages[stageIdx].name+'」。'};},
    setMode:function(id,deptId,mode){var p=find(id);if(!p)return{ok:false,msg:'找不到企劃'};
      if(!MODES[mode])return{ok:false,msg:'模式須為 lead/together/intervene'};
      if(p.status!=='scheduling')return{ok:false,msg:'企劃已開始推進，模式已鎖定'};
      p.modes[deptId]=mode;save();return{ok:true,msg:dept(deptId).name+'：'+MODES[mode].name+'（'+MODES[mode].note+'）'};},
    setPace:function(id,pace){var p=find(id);if(!p||!PACES[pace])return{ok:false,msg:'節奏不正確'};
      if(p.status!=='scheduling')return{ok:false,msg:'企劃已開始推進，節奏已鎖定'};
      p.pace=pace;save();return{ok:true,msg:'排程節奏：'+PACES[pace].name};},
    setMember:function(id,memberId){var p=find(id);if(!p)return{ok:false,msg:'找不到企劃'};
      if(p.status!=='scheduling')return{ok:false,msg:'企劃已開始推進，成員安排已鎖定'};
      if(!TEMPLATES[p.type].memberSelectable)
        return{ok:false,msg:'這件企劃是四人一起參與，成員不用另外選'};
      if(!MEMBERS.some(function(m){return m.id===memberId;}))
        return{ok:false,msg:'找不到這位成員'};
      p.members=[memberId];save();
      return{ok:true,project:p,msg:'這次由'+memberName(memberId)+'擔任主角'};},
    tasksOf:function(id){var p=find(id);
      if(!p||p.status!=='in_progress')return [];
      return stageTasks(p,p.stageIndex);},
    doTask:function(id,taskId){var p=find(id);
      if(!p||p.status!=='in_progress')return{ok:false,msg:'企劃不在推進中'};
      if(p.pendingEvent)return{ok:false,msg:'先處理眼前的狀況，再繼續執行任務'};
      var list=stageTasks(p,p.stageIndex);
      var t=list.filter(function(x){return x.id===taskId;})[0];
      if(!t)return{ok:false,msg:'找不到這一項任務'};
      if(t.done)return{ok:true,duplicate:true,msg:'這一項已經確認過了'};
      t.done=true;t.doneAt=todayFn();t.doneGameDay=me().gameDay;
      var left=list.filter(function(x){return !x.done;}).length;
      save();
      return{ok:true,task:t,remaining:left,
        msg:t.label+'完成。'+(left?'還剩 '+left+' 項確認。'
          :'這一階段的確認都做完了，可以推進結算。')};},
    start:function(id){var p=find(id);if(!p)return{ok:false,msg:'找不到企劃'};
      if(p.status!=='scheduling')return{ok:false,msg:'企劃不在排程階段'};
      p.status='in_progress';p.history.push({at:todayFn(),note:'排程定案（'+PACES[p.pace].name+'），開始推進'});
      var used={};Object.keys(p.assignments).forEach(function(i){p.assignments[i].forEach(function(d){used[d]=1;});});
      p.deptsUsed=Object.keys(used);
      p.deptsUsed.forEach(function(d){npcRemember(d,p.name+'排程定案');});
      buildSchedule(p);
      stageTasks(p,0);
      var conf=conflictsFor(p);
      save();return{ok:true,project:p,schedule:p.schedule,conflicts:conf,
        msg:'排程定案（企劃第 '+p.gameStart+'～'+p.gameEnd+' 天），開始推進第一階段。'+
        (conf.length?'提醒：'+conf.map(function(c){
            return c.kind==='member'?c.memberName:c.deptName;})
          .filter(function(v,i,a){return a.indexOf(v)===i;}).join('、')+
          '同時在「'+conf[0].withProject+'」有排程，衝突階段會多花 1 個遊戲日、品質受影響。':'')};},
    advance:function(id){var p=find(id);if(!p||p.status!=='in_progress')return{ok:false,msg:'企劃不在推進中'};
      var tpl=TEMPLATES[p.type],stage=tpl.stages[p.stageIndex];
      if(p.pendingEvent)return{ok:false,msg:'先處理眼前的狀況：「'+tpl.event.title+'」',pendingEvent:tpl.event};
      /* 不連按跳過：本階段部門/成員確認未逐項做完，不能推進結算 */
      var list=stageTasks(p,p.stageIndex);
      var left=list.filter(function(t){return !t.done;});
      if(left.length)return{ok:false,tasks:list,remaining:left.length,
        msg:'「'+stage.name+'」還有 '+left.length+' 項確認沒做完：'+
          left.map(function(t){return t.label;}).join('；')};
      var sched=p.schedule&&p.schedule[p.stageIndex];
      var conf=sched?conflictsFor(p,[sched]):[];
      var q=58+PACES[p.pace].quality;
      (p.assignments[p.stageIndex]||[]).forEach(function(d){
        q+=MODES[p.modes[d]||'together'].quality+Math.min(6,me().deptTrust[d]||0);
        /* 部門適配真的影響品質：排對口部門 +3，跨界支援 -4（可玩但有代價） */
        q+=stage.slots.indexOf(d)>=0?3:-4;});
      q-=Math.min(9,conf.length*3); /* 成員/部門衝突代價 */
      q=clamp(Math.round(q),0,100);
      /* 不現實等待：推進消耗遊戲日；衝突階段多花 1 天 */
      var consumed=PACES[p.pace].daysPerStage+(conf.length?1:0);
      var m=me();m.gameDay+=consumed;
      if(sched){sched.actualEnd=todayFn();sched.actualGameDay=m.gameDay-1;
        sched.timing=conf.length?'延後':'準時';sched.conflicts=conf.length;}
      p.history.push({at:todayFn(),gameDay:m.gameDay,note:stage.name+'完成（品質 '+q+
        '・企劃第 '+(sched?sched.gameStart:'?')+'～'+(m.gameDay-1)+' 天・'+
        (sched?sched.timing:'')+(conf.length?'・衝突多花 1 天':'')+'）',
        quality:q});
      (p.assignments[p.stageIndex]||[]).forEach(function(d){
        me().deptTrust[d]=(me().deptTrust[d]||0)+MODES[p.modes[d]||'together'].trust;});
      p.stageIndex++;
      if(p.stageIndex<tpl.stages.length)stageTasks(p,p.stageIndex);
      /* 第二階段完成後觸發事件決策（每企劃一次） */
      if(p.stageIndex===2&&tpl.stages.length>2&&!p.eventDone){p.pendingEvent=true;
        save();return{ok:true,project:p,stage:stage,quality:q,pendingEvent:tpl.event,
          gameDay:m.gameDay,conflicts:conf,
          msg:stage.name+'完成了。但有狀況需要妳決定：'+tpl.event.title};}
      if(p.stageIndex>=tpl.stages.length){
        var done=this.complete(id);
        done.quality=q;done.gameDay=m.gameDay;done.conflicts=conf;
        return done;}
      save();return{ok:true,project:p,stage:stage,quality:q,gameDay:m.gameDay,
        conflicts:conf,
        msg:stage.name+'完成（品質 '+q+'，企劃進行到第 '+m.gameDay+' 天），下一階段：'+tpl.stages[p.stageIndex].name};},
    decide:function(id,choiceId){var p=find(id);if(!p||!p.pendingEvent)return{ok:false,msg:'目前沒有待決策的狀況'};
      var ev=TEMPLATES[p.type].event;
      var c=ev.choices.filter(function(x){return x.id===choiceId;})[0];
      if(!c)return{ok:false,msg:'找不到這個選項'};
      p.pendingEvent=false;p.eventDone=true;
      p.decisions.push({event:ev.title,choice:c.label,note:c.note,at:todayFn()});
      p.eventBonus={quality:c.quality,fans:c.fans};
      p.history.push({at:todayFn(),note:ev.title+'：'+c.note});
      (p.deptsUsed||[]).forEach(function(d){npcRemember(d,ev.title+'選了「'+c.label+'」');});
      save();return{ok:true,project:p,msg:c.note+'。可以繼續推進了。'};},
    complete:function(id){var p=find(id);if(!p)return{ok:false,msg:'找不到企劃'};
      if(p.status==='completed')return{ok:true,duplicate:true,project:p,msg:'已經結案過了，成果不會重複計算'};
      if(p.stageIndex<TEMPLATES[p.type].stages.length)return{ok:false,msg:'階段還沒走完，不能結案'};
      var m=me(),qs=p.history.filter(function(h){return h.quality!=null;}).map(function(h){return h.quality;});
      var avg=qs.length?Math.round(qs.reduce(function(a,b){return a+b;},0)/qs.length):60;
      var quality=clamp(avg+((p.eventBonus||{}).quality||0),0,100);
      var grade=quality>=85?'S':quality>=75?'A':quality>=65?'B':'C';
      var fanGain=Math.max(0,Math.round(quality/4)+((p.eventBonus||{}).fans||0)+PACES[p.pace].fans);
      var label=OUTCOME_LABELS[p.type]||'成果';
      var chart=label+(quality>=85?'前段':quality>=75?'中段':
        quality>=65?'後段':'熱議');
      p.status='completed';p.completedAt=todayFn();
      p.outcome={quality:quality,grade:grade,fanGain:fanGain,chart:chart};
      m.fame+=Math.round(quality/2);m.fans+=fanGain;
      var headline='ASTRA:INK「'+p.name+'」結案，評級 '+grade+'，'+chart;
      p.headline=headline;
      m.news.unshift({at:todayFn(),headline:headline,projectId:p.id});
      m.resume.unshift({at:todayFn(),title:p.name,grade:grade,chart:chart,depts:(p.deptsUsed||[]).slice()});
      var year=todayFn().slice(0,4);var an=m.annual[year]||{projects:0,fanGain:0,grades:{}};
      an.projects++;an.fanGain+=fanGain;an.grades[grade]=(an.grades[grade]||0)+1;m.annual[year]=an;
      var rotation=['brand','single','solo-concert','album','tour']
        .filter(function(x){return x!==p.type;});
      var followType=rotation[m.resume.length%rotation.length];
      p.followupType=followType;
      var follow={id:'follow-'+p.id,type:followType,
        title:(grade==='S'||grade==='A'?'後續邀約：品牌與舞台都想再合作':'後續邀約：新的合作機會找上門')+
          '（'+TEMPLATES[followType].name+'）',
        fromProject:p.id,at:todayFn(),status:'offered'};
      m.followups.unshift(follow);
      var memText='完成了跨部門大型企劃「'+p.name+'」（評級 '+grade+'），'+
        (p.decisions.length?p.decisions[0].note+'。':'')+'部門夥伴：'+
        (p.deptsUsed||[]).map(function(d){return dept(d).name;}).join('、');
      var entry={id:'mega-mem-'+p.id,text:memText,at:todayFn(),date:todayFn(),source:'megaproject',
        kind:'milestone',present:(p.members&&p.members.length?p.members:
          ['lujin','baiyuche','xiayaoan','shenluheng']),
        visibility:'present',worldline:'common',topics:['工作','舞台'],importance:3,pinned:true};
      /* 記憶納 B 統一權威：直接 addEntry 進 B 的 pendingEvents outbox；
         B 不在場才進本機待補送佇列，flushCrossSync/開面板補送。 */
      var synced=false;p.memoryEntryId=entry.id;
      try{var MR=global.AstraMemoryRomance;
        if(MR&&MR.addEntry&&MR.loadState&&MR.saveState){
          var ms=MR.loadState(storage);var r=MR.addEntry(ms,entry);
          if(r&&(r.added||r.error==='duplicate')){MR.saveState(ms,storage);synced=true;}}}catch(e){}
      if(!synced&&!m.memoryOutbox.some(function(e){return e.id===entry.id;}))
        m.memoryOutbox.push(entry);
      p.memorySynced=synced;
      p.sync={memory:synced,industry:false,resume:false,invite:false};
      var cross=crossSync(p);
      save();
      return{ok:true,project:p,outcome:p.outcome,news:headline,followup:follow,
        memorySynced:cross.memory,sync:cross,
        msg:'「'+p.name+'」結案，評級 '+grade+'，'+chart+'，粉絲 +'+fanGain+'。'+
          ((cross.industry&&cross.resume&&cross.invite)
            ?'產業新聞、履歷與後續邀約都更新了。'
            :'成果已保存，跨系統紀錄待補同步。')};},
    acceptFollowup:function(fid){var m=me();var f=m.followups.filter(function(x){return x.id===fid;})[0];
      if(!f)return{ok:false,msg:'找不到這份後續邀約'};
      if(f.status==='accepted')return{ok:true,duplicate:true,msg:'已經接下了'};
      f.status='accepted';save();
      var ms=mgmtStore();
      if(ms&&ms.releaseHold){try{ms.releaseHold(FOLLOWUP_OFFERS[f.type]);}catch(e){}}
      var r=this.accept(f.type,'由後續邀約接下');
      return{ok:true,followup:f,project:r.project,msg:'接下後續邀約，新的「'+TEMPLATES[f.type].name+'」進入排程。'};},
    annualSummary:function(year){var m=me();return{year:year||'all',
      annual:year?(m.annual[year]||{projects:0,fanGain:0,grades:{}}):m.annual,
      resume:m.resume.slice(0,20),news:m.news.slice(0,20)};},
    /* 串C AI：只給已發生事實，不含未解鎖/未來劇情 */
    aiContext:function(){var m=me();return{
      completed:m.resume.slice(0,10).map(function(r){return r.title+'（'+r.grade+'）';}),
      inProgress:m.projects.filter(function(p){return p.status!=='completed';})
        .map(function(p){return p.name+'：'+p.status; }),
      deptTrust:Object.assign({},m.deptTrust),
      npcNotes:Object.keys(m.npcMemory).map(function(d){
        return dept(d).lead+'記得：'+(m.npcMemory[d].lastNote||'');})};},
    reload:function(){try{S=sanitize(JSON.parse(storage.getItem(KEY)||'null'));}catch(e){S=defaults();}return me();}
  };
}
var api={KEY:KEY,DEPTS:DEPTS,MEMBERS:MEMBERS,TEMPLATES:TEMPLATES,MODES:MODES,PACES:PACES,
  FOLLOWUP_OFFERS:FOLLOWUP_OFFERS,
  OUTCOME_LABELS:OUTCOME_LABELS,createStore:createStore};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
global.AstraMegaProject=api;
if(typeof document==='undefined')return;

/* ---------- 瀏覽器層：注入既有星墨日常 #ab3-tabs，不新增底部入口 ---------- */
var store=createStore(global.localStorage);
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){
  return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var panel=null,lastMsg='';
function render(){
  var m=store.state(),tpl=TEMPLATES;
  /* 三版響應式：手機單欄、平板雙欄部門卡、電腦寬版；按鈕最小觸控高 */
  var css='<style>.amega-card{width:min(980px,100%)}.amega-grid{display:grid;'+
   'grid-template-columns:1fr;gap:10px}@media(min-width:640px){.amega-grid{'+
   'grid-template-columns:1fr 1fr}}@media(min-width:1024px){.amega-grid{'+
   'grid-template-columns:1fr 1fr 1fr 1fr}}.amega-btn{min-height:40px;'+
   'margin:3px;padding:8px 13px;border-radius:999px;cursor:pointer;'+
   'max-width:100%;white-space:normal}.amega-bar{height:8px;background:#2a1d5c;'+
   'border-radius:99px;overflow:hidden;margin:8px 0}.amega-bar i{display:block;'+
   'height:100%;background:linear-gradient(90deg,#8a76e8,#e8b45a)}</style>';
  var html=css+'<div class="amega-card" style="background:#171031;color:#f2edff;'+
   'border:1px solid #6b57c9;border-radius:16px;max-height:calc(100dvh - 64px);'+
   'overflow:auto;padding:16px;box-sizing:border-box">'+
   '<h2 style="margin:0 0 4px">大型企劃</h2><p style="opacity:.85">第 '+
   store.mainSaveDay()+' 天｜聲望 '+m.fame+'｜粉絲 '+m.fans+
   '｜接企劃→選部門/成員/自主模式→排程→逐項執行確認→事件決策→成果</p>'+
   (lastMsg?'<p style="background:#241a4d;border-radius:10px;padding:10px">'+esc(lastMsg)+'</p>':'')+
   '<h3>可接企劃</h3>'+store.offers().map(function(o){
     return '<button class="amega-btn" data-act="accept" data-type="'+o.type+'">接下'+esc(o.name)+'（'+o.stages+' 階段）</button>';}).join('');
  m.projects.slice().reverse().forEach(function(p){
    var t=tpl[p.type];
    var pct=Math.round(100*Math.min(p.stageIndex,t.stages.length)/t.stages.length);
    html+='<div style="border:1px solid #463a7d;border-radius:12px;padding:12px;margin:10px 0"><b>'+esc(p.name)+
     '</b>｜'+esc(p.status)+'｜階段 '+Math.min(p.stageIndex+1,t.stages.length)+'/'+t.stages.length+
     '｜節奏 '+esc(PACES[p.pace].name)+'｜成員 '+
     esc((p.members||[]).map(memberName).join('、'))+
     '<div class="amega-bar"><i style="width:'+pct+'%"></i></div>';
    if(p.status==='scheduling'){
      if(t.memberSelectable)html+='<p>主角成員：'+MEMBERS.map(function(mm){
        return '<button class="amega-btn" data-act="member" data-id="'+p.id+
         '" data-member="'+mm.id+'"'+
         ((p.members||[])[0]===mm.id?' style="font-weight:800"':'')+'>'+
         esc(mm.name)+'</button>';}).join('')+'</p>';
      t.stages.forEach(function(s,i){
        html+='<p style="margin:8px 0 2px">'+esc(s.name)+'：'+(p.assignments[i]||[]).map(function(d,slot){
          return '<button class="amega-btn" data-act="cycle-dept" data-id="'+p.id+'" data-stage="'+i+'" data-slot="'+slot+
           '" title="點一下換部門">'+
           esc(dept(d).name)+'・'+esc(dept(d).lead)+'（'+esc(dept(d).title)+'）</button>';}).join('')+'</p>';});
      html+='<p>自主模式（點部門切換）：'+DEPTS.map(function(d){
        return '<button class="amega-btn" data-act="cycle-mode" data-id="'+p.id+'" data-dept="'+d.id+
         '">'+esc(d.name)+'：'+
         esc(MODES[p.modes[d.id]||'together'].name)+'</button>';}).join('')+'</p>';
      html+='<p>排程節奏：'+Object.keys(PACES).map(function(k){
        return '<button class="amega-btn" data-act="pace" data-id="'+p.id+'" data-pace="'+k+
         '"'+(p.pace===k?' style="font-weight:800"':'')+'>'+
         esc(PACES[k].name)+'（每階段 '+PACES[k].daysPerStage+' 企劃日）</button>';}).join('')+'</p>';
      var prev=store.previewConflicts(p.id);
      if(prev)html+='<p style="opacity:.9">預覽排程：'+prev.schedule.map(function(sc){
          return esc(sc.stage)+' 企劃第 '+sc.gameStart+'～'+sc.gameEnd+' 天';
        }).join('｜')+(prev.conflicts.length?
          '<br>衝突提醒：'+prev.conflicts.map(function(c){
            return (c.kind==='member'?c.memberName:c.deptName)+
              '與「'+c.withProject+'」同期';})
            .filter(function(v,i,a){return a.indexOf(v)===i;}).join('、')+
          '（衝突階段多花 1 遊戲日）':'')+'</p>';
      html+='<button class="amega-btn" data-act="start" data-id="'+p.id+'" style="font-weight:800">排程定案，開始推進</button>';
    }
    if(p.status==='in_progress'&&p.pendingEvent){
      html+='<p><b>'+esc(t.event.title)+'</b>：'+esc(t.event.desc)+'</p>'+t.event.choices.map(function(c){
        return '<button class="amega-btn" data-act="decide" data-id="'+p.id+'" data-choice="'+c.id+
         '">'+esc(c.label)+'</button>';}).join('');
    } else if(p.status==='in_progress'){
      var tasks=store.tasksOf(p.id);
      html+='<p>目前階段：'+esc(t.stages[p.stageIndex].name)+
       '（逐項確認做完才能推進）</p>'+tasks.map(function(task){
        return '<button class="amega-btn" data-act="task" data-id="'+p.id+
         '" data-task="'+task.id+'"'+(task.done?' disabled style="opacity:.55"':'')+'>'+
         (task.done?'✓ ':'')+esc(task.label)+'</button>';}).join('')+
       '<p><button class="amega-btn" data-act="advance" data-id="'+p.id+'" style="font-weight:800">推進這一階段</button></p>';
    }
    if(p.status==='completed'&&p.outcome)
      html+='<p>成果：評級 '+esc(p.outcome.grade)+'｜品質 '+p.outcome.quality+'｜'+esc(p.outcome.chart)+
       '｜粉絲 +'+p.outcome.fanGain+
       (p.sync&&!(p.sync.industry&&p.sync.resume)?'｜跨系統紀錄待補同步':'')+'</p>';
    if(p.schedule)html+='<p style="opacity:.9">排程：'+p.schedule.map(function(sc){
      return esc(sc.stage)+' 企劃第 '+(sc.gameStart!=null?sc.gameStart:'?')+
        '～'+(sc.gameEnd!=null?sc.gameEnd:'?')+' 天'+
        (sc.timing?'（'+esc(sc.timing)+'）':'');}).join('｜')+'</p>';
    html+='<p style="opacity:.8;font-size:.92em">'+p.history.map(function(h){return esc(h.note);}).join(' → ')+'</p></div>';
  });
  if(m.followups.length)html+='<h3>後續邀約</h3>'+m.followups.map(function(f){
    return '<p>'+esc(f.title)+'（'+esc(f.status)+'）'+(f.status==='offered'?
     ' <button class="amega-btn" data-act="followup" data-id="'+f.id+'">接下</button>':'')+'</p>';}).join('');
  if(m.news.length)html+='<h3>產業新聞</h3>'+m.news.slice(0,5).map(function(n){
    return '<p>'+esc(n.at)+'｜'+esc(n.headline)+'</p>';}).join('');
  if(m.resume.length)html+='<h3>履歷</h3>'+m.resume.slice(0,5).map(function(r){
    return '<p>'+esc(r.at)+'｜'+esc(r.title)+'｜評級 '+esc(r.grade)+'｜'+esc(r.chart)+'</p>';}).join('');
  html+='<h3>部門夥伴</h3><div class="amega-grid">'+DEPTS.map(function(d){
    return '<div style="border:1px solid #463a7d;border-radius:12px;padding:10px"><b>'+
     esc(d.full)+'・'+esc(d.lead)+'</b>（'+esc(d.title)+'，信任 '+(m.deptTrust[d.id]||0)+
     '）<br><span style="opacity:.85">'+esc(d.trait)+'<br>'+
     esc(store.npcLine(d.id))+'</span></div>';}).join('')+'</div>';
  html+='<button class="amega-btn" data-act="close" style="margin-top:10px">關閉</button></div>';
  panel.innerHTML=html;
}
function openPanel(){
  if(!panel){panel=document.createElement('div');panel.id='amega-panel';
    panel.setAttribute('role','dialog');panel.setAttribute('aria-label','大型企劃');
    panel.style.cssText='position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99994;'+
     'display:flex;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box';
    panel.addEventListener('click',function(e){
      var b=e.target.closest?e.target.closest('[data-act]'):null;if(!b)return;
      var act=b.getAttribute('data-act'),id=b.getAttribute('data-id'),r=null;
      if(act==='close'){panel.style.display='none';return;}
      if(act==='accept')r=store.accept(b.getAttribute('data-type'));
      else if(act==='cycle-dept'){var p=store.state().projects.filter(function(x){return x.id===id;})[0];
        var cur=p.assignments[+b.getAttribute('data-stage')][+b.getAttribute('data-slot')];
        var idx=DEPTS.map(function(d){return d.id;}).indexOf(cur);
        for(var k=1;k<=8;k++){r=store.setDept(id,+b.getAttribute('data-stage'),+b.getAttribute('data-slot'),
          DEPTS[(idx+k)%8].id);if(r.ok)break;}}
      else if(act==='cycle-mode'){var p2=store.state().projects.filter(function(x){return x.id===id;})[0];
        var order=['together','lead','intervene'];
        var cur2=p2.modes[b.getAttribute('data-dept')]||'together';
        r=store.setMode(id,b.getAttribute('data-dept'),order[(order.indexOf(cur2)+1)%3]);}
      else if(act==='pace')r=store.setPace(id,b.getAttribute('data-pace'));
      else if(act==='member')r=store.setMember(id,b.getAttribute('data-member'));
      else if(act==='task')r=store.doTask(id,b.getAttribute('data-task'));
      else if(act==='start')r=store.start(id);
      else if(act==='advance')r=store.advance(id);
      else if(act==='decide')r=store.decide(id,b.getAttribute('data-choice'));
      else if(act==='followup')r=store.acceptFollowup(id);
      lastMsg=r&&r.msg?r.msg:'';render();
    });
    document.body.appendChild(panel);}
  panel.style.display='flex';store.reload();store.flushMemoryOutbox();
  store.flushCrossSync();render();
}
function inject(){
  if(document.getElementById('amega-entry'))return;
  var host=document.getElementById('ab3-tabs');if(!host)return;
  var b=document.createElement('button');
  b.id='amega-entry';b.className='ab3-tab';b.textContent='大型企劃';
  b.onclick=openPanel;host.appendChild(b);
}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;inject();},400);})
  .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',inject);setTimeout(inject,1000);
api.open=openPanel;api.store=store;
})(typeof window!=='undefined'?window:globalThis);
