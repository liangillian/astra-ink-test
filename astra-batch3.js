/* ASTRA:INK batch3 (test server only): chat promptContext, producer roles,
   migration inventory, nav-integrated entry, life event pool, dates/anniversary.
   Additive; never overwrites legacy saves. Server-side enforcement of producer
   roles is PENDING (Supabase RLS/admin allowlist) — local role is NOT a
   security boundary and is labelled as such in UI. */
(function (global) {
'use strict';
var KEY = 'astra-batch3-v1';
var MEMBER_MAP = { lujin:'lujin', viren:'lujin', baiyuche:'baiyuche', silas:'baiyuche',
  xiayaoan:'xiayaoan', nova:'xiayaoan', shenluheng:'shenluheng', noir:'shenluheng' };
var MEMBERS = [
  { id:'lujin', name:'陸燼', core:'主唱・Center', spots:['澄曜・音樂創作室','澄曜・遊戲廳','澄曜・深夜散步'] },
  { id:'baiyuche', name:'白予澈', core:'隊長・製作人', spots:['晞和・音樂廳庭園','澄曜・美術館','澄曜・品茶與觀星'] },
  { id:'xiayaoan', name:'夏曜安', core:'主舞・門面', spots:['澄曜・遊樂園','澄曜・甜點店','澄曜・拍照散步'] },
  { id:'shenluheng', name:'沈律衡', core:'主 Rapper・低音', spots:['澄曜・安靜晚餐','澄曜・爵士演出','澄曜・私人觀景露臺'] }
];
var EVENTS = {
  work: [
    ['確認本週通告','核對四人行程與休息時間，不把人排滿。'],
    ['企劃進度對齊','與行銷企劃部確認宣傳節點。'],
    ['錄音室時段','替新歌留一段安靜的錄音時間。'],
    ['跨部門聯繫','造型、演出、法務各確認一件事。'],
    ['舞台彩排支援','確認動線與耳機，經紀人在舞台旁邊待命。'],
    ['粉絲信整理','把粉絲信分好，交到對的人手上。']
  ],
  life: [
    ['宿舍冰箱補貨','補上四人各自的飲料與宵夜材料。'],
    ['澄曜散步','休假日在澄曜街區慢慢走一圈。'],
    ['給貓添水','琥珀與墨墨的水碗和玩具檢查一遍。'],
    ['休假安排','確認下一個休假日，不排工作。'],
    ['宿舍客廳整理','五座餐桌收好，展示櫃擦一遍。'],
    ['城市探索','在澄曜找一間沒去過的小店。']
  ],
  bond: [
    ['私人訊息','傳一則不談工作的訊息。'],
    ['陪練一段','陪一位成員練完一小段，不打斷。'],
    ['記住喜好','記下一件今天新知道的小事。'],
    ['共同回憶','翻一張舊合照，聊聊當時。'],
    ['安靜陪伴','什麼都不做，陪著待一會兒。'],
    ['謝謝你','認真跟一位成員說一次謝謝。']
  ]
};
var ROLES = { viewer:['view'], editor:['view','edit-draft'], producer:['view','edit-draft','publish-test','flags'], admin:['view','edit-draft','publish-test','flags','roles'] };
function canAccess(role, perm){ return (ROLES[role]||[]).indexOf(perm) >= 0; }
function seedOf(str){ var h=0; for (var i=0;i<str.length;i++){ h=(h*31+str.charCodeAt(i))>>>0; } return h; }
function pickDaily(dateStr){
  var out={};
  Object.keys(EVENTS).forEach(function(cat,ci){
    var pool=EVENTS[cat], s=seedOf(dateStr+cat);
    /* 步距不可與池長有公因數到首尾重複：池長6、步距3時
       k=0 與 k=2 同 idx，每類第一項與第三項重複（C線實測）。
       步距2：idx/idx+2/idx+4 三項相異。 */
    out[cat]=[0,1,2].map(function(k){ var idx=(s+ci*7+k*2)%pool.length; return {id:cat+'-'+idx,title:pool[idx][0],desc:pool[idx][1]}; });
  });
  return out;
}
function anniversaryInfo(anniv, todayStr){
  if(!anniv) return null;
  var a=new Date(anniv+'T00:00:00'), t=new Date((todayStr||new Date(Date.now()+288e5).toISOString().slice(0,10))+'T00:00:00');
  var days=Math.floor((t-a)/86400000);
  var milestones=[1,30,100,365].map(function(d){ return {days:d, reached:days>=d}; });
  return {date:anniv, daysTogether:days, milestones:milestones};
}
/* ---- 戀愛後續（2026-12-21 施工）：告白接受後的紀念日里程碑與
   共同回憶。里程碑到了不會自動慶祝、不扣分、不強制——玩家在
   約會與紀念日頁自己按下慶祝，才寫進該世界線的共同回憶；
   錯過當天之後補慶祝也可以（due 保留到慶祝為止）。
   共同回憶只屬於該成員世界線，聊天注入沿用 buildPromptContext
   的世界線隔離（見 opts.romanceMemories）。 ---- */
var MILESTONE_DAYS=[1,30,100,365];
function dueMilestones(anniv,todayStr,celebrated){
  var info=anniversaryInfo(anniv,todayStr); if(!info)return [];
  var done=Array.isArray(celebrated)?celebrated:[];
  return MILESTONE_DAYS.filter(function(d){
    return info.daysTogether>=d&&done.indexOf(d)<0;});
}
function nextMilestone(anniv,todayStr){
  var info=anniversaryInfo(anniv,todayStr); if(!info)return null;
  for(var i=0;i<MILESTONE_DAYS.length;i++)
    if(info.daysTogether<MILESTONE_DAYS[i])
      return {days:MILESTONE_DAYS[i],inDays:MILESTONE_DAYS[i]-info.daysTogether};
  return null;
}
/* 共同回憶清單（就地修改 list）：同 key 去重、上限 50 筆。 */
function addSharedMemory(list,entry){
  if(!Array.isArray(list)||!entry||!entry.key||!entry.text)
    return {added:false,list:list};
  if(list.some(function(e){return e&&e.key===entry.key;}))
    return {added:false,list:list};
  list.push(entry);
  while(list.length>50)list.shift();
  return {added:true,list:list};
}
function romanceAftercare(wl,todayStr,celebrated,memories){
  if(!wl||wl.confession!=='accepted')return null;
  var info=anniversaryInfo(wl.anniversary,todayStr);
  return {anniversary:wl.anniversary||null,
    daysTogether:info?info.daysTogether:null,
    due:dueMilestones(wl.anniversary,todayStr,celebrated),
    next:nextMilestone(wl.anniversary,todayStr),
    memoryCount:Array.isArray(memories)?memories.length:0};
}
/* Build promptContext strictly from canon + core state; only this character's
   worldline memory, only facts this character already knows.
   Worldline isolation: romance confession/memory are injected ONLY when the
   player is currently in this member's own worldline, in a private (non-group,
   non-dream) chat. In the common worldline, another member's worldline, a
   group chat or a dream, none of it leaks in. Group knowledge is the
   intersection across all speakers (a fact is mentionable only if every
   speaker already knows it); unknown/non-main speakers know nothing. */
function buildPromptContext(canon, coreState, characterRaw, opts){
  opts=opts||{};
  var id=MEMBER_MAP[String(characterRaw||'').toLowerCase()]||null;
  var member=null;
  if(canon&&canon.members) member=canon.members.filter(function(m){return m.id===id;})[0]||null;
  var current=(coreState&&coreState.currentWorldline)||'common';
  var inOwnWorldline=!!id&&current===id&&!opts.group&&!opts.dream;
  var wl=(coreState&&coreState.worldlines&&id&&inOwnWorldline)?coreState.worldlines[id]:null;
  var know={};
  if(coreState&&coreState.knowledge){
    var speakerIds=opts.group&&Array.isArray(opts.speakerIds)&&opts.speakerIds.length
      ? opts.speakerIds.map(function(s){return MEMBER_MAP[String(s||'').toLowerCase()]||null;})
      : [id];
    Object.keys(coreState.knowledge).forEach(function(topic){
      know[topic]=speakerIds.length>0&&speakerIds.every(function(sid){
        return !!sid&&!!(coreState.knowledge[topic]&&coreState.knowledge[topic][sid]);
      });
    });
  }
  return {
    canonVersion: canon?canon.version:null,
    country: canon?canon.country.name+' '+canon.country.en:null,
    cities: canon?canon.cities.map(function(c){return c.name+' '+c.en;}):[],
    company: canon?canon.company.name:null,
    playerRole:'經紀人',
    characterId:id,
    member: member?{name:member.name,birth:member.birth,role:member.role,core:member.core}:null,
    worldline: inOwnWorldline?id:'common',
    currentWorldline: current,
    confession: wl?wl.confession:'none',
    anniversary: wl?wl.anniversary:null,
    knowledge: know,
    /* 共同回憶（探索偶遇等共同世界線經歷）：只有在場成員記得；
       群聊須所有發話者都在場；夢境不注入（夢不是回憶）。 */
    sharedMemories: (function(){
      if(opts.dream||!Array.isArray(opts.sharedMemories))return [];
      var speakers=opts.group&&Array.isArray(opts.speakerIds)&&opts.speakerIds.length
        ? opts.speakerIds.map(function(x){return MEMBER_MAP[String(x||'').toLowerCase()]||null;})
        : [id];
      if(!speakers.length||speakers.some(function(x){return !x;}))return [];
      return opts.sharedMemories.filter(function(e){
        return e&&Array.isArray(e.members)&&typeof e.text==='string'&&
          speakers.every(function(sid){return e.members.indexOf(sid)>=0;});
      }).slice(-5).map(function(e){return e.text;});
    })(),
    /* 戀愛後續共同回憶（約會/里程碑）：只在該成員世界線私人聊天注入。 */
    romanceMemories: (inOwnWorldline&&Array.isArray(opts.romanceMemories))
      ? opts.romanceMemories.filter(function(e){
          return e&&e.member===id&&typeof e.text==='string';})
        .slice(-5).map(function(e){return e.text;}) : [],
    worldlineMemory: wl?(wl.memory||[]).slice(-10)
      .map(function(m){return typeof m==='string'?m:(m&&m.text);})
      .filter(function(t){return typeof t==='string'&&t.trim();}):[],
    storyProgress: typeof opts.storyProgress==='string'?opts.storyProgress.slice(0,200):null,
    dream: !!opts.dream, group: !!opts.group
  };
}
function inventoryFromMap(map){
  var rows=Object.keys(map).sort().map(function(k){
    var v=map[k]==null?'':String(map[k]); var parsed=null;
    try{ parsed=JSON.parse(v); }catch(e){}
    return {key:k, bytes:v.length, json:!!parsed,
      topKeys: parsed&&typeof parsed==='object'?Object.keys(parsed).slice(0,12):[]};
  });
  var checks={
    legacyUnits: !!map['astra-units-v1'],
    coreV2: !!map['astra-core-v2'],
    firstOrbitProgress: Object.keys(map).some(function(k){return k.indexOf('first-orbit')>=0;}),
    batch3: !!map[KEY]
  };
  return {generatedAt:new Date().toISOString(), rows:rows, checks:checks,
    plan:['唯讀盤點，不覆寫既有存檔','舊玩家補填顧姓與藝名（不覆寫原名）','好感以分布盤點後再定換算，不固定倍數、不重置','遷移前備份，失敗回滾']};
}
var api={EVENTS:EVENTS,ROLES:ROLES,canAccess:canAccess,pickDaily:pickDaily,
  anniversaryInfo:anniversaryInfo,dueMilestones:dueMilestones,nextMilestone:nextMilestone,
  addSharedMemory:addSharedMemory,romanceAftercare:romanceAftercare,MILESTONE_DAYS:MILESTONE_DAYS,
  buildPromptContext:buildPromptContext,inventoryFromMap:inventoryFromMap,MEMBERS:MEMBERS};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
global.AstraBatch3=api;
if(typeof document==='undefined') return;

/* ---------- chat-relay promptContext injection ---------- */
function coreState(){ try{return JSON.parse(localStorage.getItem('astra-core-v2')||'null');}catch(e){return null;} }
var origFetch=global.fetch;
if(origFetch&&!global.__astraBatch3Fetch){
  global.__astraBatch3Fetch=true;
  global.fetch=function(url,init){
    try{
      if(typeof url==='string'&&url.indexOf('chat-relay')>=0&&init&&typeof init.body==='string'){
        var body=JSON.parse(init.body);
        var canon=global.AstraCanon&&global.AstraCanon.CANON;
        var plMem=[];try{var pl=JSON.parse(localStorage.getItem('astra-playerlife-v1')||'null');
          if(pl&&Array.isArray(pl.sharedMemories))plMem=pl.sharedMemories;}catch(e2){}
        var romMem=[];try{Object.keys(S.romanceMemories||{}).forEach(function(k){
          (S.romanceMemories[k]||[]).forEach(function(e){romMem.push(e);});});}catch(e3){}
        body.promptContext=buildPromptContext(canon,coreState(),body.character||body.characterId,
          {dream:body.dream,group:body.group,speakerIds:body.speakerCharacterIds,storyProgress:body.storyProgress,
           sharedMemories:plMem,romanceMemories:romMem});
        init=Object.assign({},init,{body:JSON.stringify(body)});
      }
    }catch(e){}
    return origFetch.call(this,url,init);
  };
}

/* ---------- state & UI ---------- */
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
function load(){ var d={role:'viewer',flags:{},eventsDone:{},dates:{},celebrated:{},romanceMemories:{},audit:[]};
  try{ var s=JSON.parse(localStorage.getItem(KEY)||'null');
    if(s&&typeof s==='object'){ if(ROLES[s.role])d.role=s.role;
      ['flags','eventsDone','dates','celebrated','romanceMemories'].forEach(function(k){if(s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k]))d[k]=s[k];});
      if(Array.isArray(s.audit))d.audit=s.audit; } }catch(e){} return d; }
var S=load();
function save(){ try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} }
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function audit(action){ S.audit.push({at:new Date().toISOString(),role:S.role,action:action}); if(S.audit.length>200)S.audit=S.audit.slice(-200); }

var css=document.createElement('style');
css.textContent=
'#au-btn,#ac-btn,#ac-entry{display:none!important}'+
'#ab3-panel{position:fixed;inset:0;z-index:99990;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:64px 10px 10px;box-sizing:border-box}'+
'#ab3-card{background:#17102b;color:#f2ecff;border:1px solid #6d5bd0;border-radius:16px;width:min(960px,96vw);max-height:calc(100dvh - 84px);overflow-y:auto;overscroll-behavior:contain;padding:16px;box-sizing:border-box}'+
'.ab3-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}'+
'.ab3-tab{background:#241a45;color:#d9d0ff;border:1px solid #6d5bd0;border-radius:999px;padding:8px 14px;cursor:pointer}'+
'.ab3-tab.on{background:#6d5bd0;color:#fff}'+
'.ab3-grid{display:grid;grid-template-columns:1fr;gap:10px}'+
'@media(min-width:640px){.ab3-grid{grid-template-columns:1fr 1fr}}'+
'@media(min-width:1024px){.ab3-grid{grid-template-columns:1fr 1fr 1fr}}'+
'.ab3-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px}'+
'.ab3-muted{color:#b9aede;font-size:14px;line-height:1.6}'+
'.ab3-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;padding:8px 12px;margin:4px 4px 0 0;cursor:pointer}'+
'.ab3-act[disabled]{opacity:.45;cursor:not-allowed}'+
'#ab3-nav-entry{cursor:pointer}';
document.head.appendChild(css);

var panel=document.createElement('div'); panel.id='ab3-panel'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-label','星墨日常');
panel.innerHTML='<div id="ab3-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="margin:0">星墨日常</h2><button class="ab3-act" id="ab3-close">關閉</button></div><div class="ab3-tabs" id="ab3-tabs"></div><div id="ab3-body"></div></div>';
document.body.appendChild(panel);
panel.querySelector('#ab3-close').onclick=function(){panel.style.display='none';};
panel.addEventListener('click',function(e){if(e.target===panel)panel.style.display='none';});

var TABS=[['life','日常事件'],['dates','約會與紀念日']];
if(isProducerFlag())TABS=TABS.concat([['producer','製作人後台'],['migrate','遷移盤點']]);
var cur='life', curMember='lujin';
function openPanel(){ panel.style.display='flex'; render(); }
function boxes(items){return '<div class="ab3-grid">'+items.map(function(x){return '<div class="ab3-box"><h4 style="margin:0 0 6px">'+esc(x[0])+'</h4><p class="ab3-muted">'+esc(x[1])+'</p>'+(x[2]||'')+'</div>';}).join('')+'</div>';}

function render(){
  if(!isProducerFlag()&&(cur==='producer'||cur==='migrate'))cur='life';
  var t=panel.querySelector('#ab3-tabs');
  var keep=Array.prototype.slice.call(t.querySelectorAll('#amg-entry,#aid-entry,#apl-entry,#afm-entry,#ab4-entry'));
  t.innerHTML='';
  TABS.forEach(function(x){ var b=document.createElement('button'); b.className='ab3-tab'+(cur===x[0]?' on':''); b.textContent=x[1];
    b.onclick=function(){cur=x[0];render();}; t.appendChild(b); });
  keep.forEach(function(k){t.appendChild(k);});
  var b=panel.querySelector('#ab3-body');
  var today=new Date(Date.now()+288e5).toISOString().slice(0,10);
  if(cur==='life'){
    var daily=pickDaily(today);
    b.innerHTML='<p class="ab3-muted">今天的澄曜天氣晴朗。挑幾件順手的事做就好，忙不過來也沒關係，明天還會有新的日常。</p>'+
      [['work','WORK 工作'],['life','LIFE 生活'],['bond','BOND 情感']].map(function(c){
        return '<h3>'+c[1]+'</h3>'+boxes(daily[c[0]].map(function(ev){
          var done=!!S.eventsDone[today+':'+ev.id];
          return [ev.title,ev.desc+(done?'（已完成）':''),'<button class="ab3-act" data-ev="'+ev.id+'" '+(done?'disabled':'')+'>完成</button>'];
        }));
      }).join('');
    b.querySelectorAll('[data-ev]').forEach(function(x){x.onclick=function(){S.eventsDone[today+':'+x.dataset.ev]=true;audit('event-'+x.dataset.ev);save();render();};});
  } else if(cur==='dates'){
    var core=coreState()||{worldlines:{}};
    var m=MEMBERS.filter(function(x){return x.id===curMember;})[0];
    var wl=(core.worldlines&&core.worldlines[curMember])||{confession:'none',anniversary:null};
    var info=anniversaryInfo(wl.anniversary,today);
    var myDates=S.dates[curMember]||[];
    var myMem=S.romanceMemories[curMember]||[];
    var after=romanceAftercare(wl,today,S.celebrated[curMember]||[],myMem);
    var afterHtml='';
    if(after){
      afterHtml='<p class="ab3-muted">'+(after.due.length
        ? '交往 '+after.due[after.due.length-1]+' 天的紀念到了，想慶祝的時候再慶祝就好，不用趕在今天。'
        : after.next?'下一個紀念是交往 '+after.next.days+' 天，還有 '+after.next.inDays+' 天。'
        : '重要的日子都一起走過了，之後的每一天也算數。')+
        '<br>你們的共同回憶已經記下 '+after.memoryCount+' 件。</p>'+
        after.due.map(function(d){return '<button class="ab3-act" data-celebrate="'+d+'">慶祝交往 '+d+' 天</button>';}).join('')+
        (myMem.length?'<p class="ab3-muted">最近的回憶：'+esc(myMem.slice(-3).map(function(e){return e.text;}).join('；'))+'</p>':'');
    }
    b.innerHTML='<div class="ab3-tabs">'+MEMBERS.map(function(x){return '<button class="ab3-tab'+(curMember===x.id?' on':'')+'" data-m="'+x.id+'">'+x.name+'</button>';}).join('')+'</div>'+
      '<div class="ab3-box"><h3 style="margin-top:0">'+m.name+'｜'+m.core+'</h3><p class="ab3-muted">'+esc({accepted:'正式交往中',deferred:'告白先擱置，慢慢來',rejected_reopenable:'維持原本的關係'}[wl.confession]||'還在慢慢熟悉彼此')+
      (info?'｜紀念日 '+esc(info.date)+'，交往第 '+info.daysTogether+' 天':'｜先從日常陪伴開始')+
      '<br>一起去過的地方，已經記下 '+myDates.length+' 次。</p>'+afterHtml+
      boxes(m.spots.map(function(s,i){return [s,['音樂與燈光都很剛好的地方。','適合慢慢走、慢慢聊的角落。','他私下常去、也很放鬆的地方。'][i%3],'<button class="ab3-act" data-date="'+i+'">記錄一次約會</button>'];}))+
      '<p class="ab3-muted">想靠近的時候先問一聲，他的回答就是答案。</p>'+
      '<button class="ab3-act" data-touch="hand">問他：可以牽手嗎？</button><button class="ab3-act" data-touch="hug">問他：可以抱一下嗎？</button><p class="ab3-muted" id="ab3-touch"></p></div>';
    b.querySelectorAll('[data-m]').forEach(function(x){x.onclick=function(){curMember=x.dataset.m;render();};});
    b.querySelectorAll('[data-date]').forEach(function(x){x.onclick=function(){
      if(!Array.isArray(S.dates[curMember]))S.dates[curMember]=[];
      var spot=m.spots[+x.dataset.date];
      if(!S.dates[curMember].some(function(d){return d.at===today&&d.spot===spot;})){
        S.dates[curMember].push({at:today,spot:spot});
        if(!Array.isArray(S.romanceMemories[curMember]))S.romanceMemories[curMember]=[];
        addSharedMemory(S.romanceMemories[curMember],
          {key:'date|'+curMember+'|'+today+'|'+spot,member:curMember,at:today,
           text:today+' 和'+m.name+'一起去了'+spot});
        audit('date-'+curMember);save();}render();};});
    b.querySelectorAll('[data-celebrate]').forEach(function(x){x.onclick=function(){
      var d=+x.dataset.celebrate;
      if(!Array.isArray(S.celebrated[curMember]))S.celebrated[curMember]=[];
      if(S.celebrated[curMember].indexOf(d)<0)S.celebrated[curMember].push(d);
      if(!Array.isArray(S.romanceMemories[curMember]))S.romanceMemories[curMember]=[];
      addSharedMemory(S.romanceMemories[curMember],
        {key:'milestone|'+curMember+'|'+d,member:curMember,at:today,
         text:'慶祝了和'+m.name+'交往 '+d+' 天（'+today+'）'});
      audit('milestone-'+curMember+'-'+d);save();render();};});
    b.querySelectorAll('[data-touch]').forEach(function(x){x.onclick=function(){
      var lover=wl.confession==='accepted';
      b.querySelector('#ab3-touch').textContent=lover?'他點了點頭，伸出手等妳。':'他有點不好意思，說現在先這樣就好——沒關係，慢慢來。';
      audit('touch-ask-'+x.dataset.touch);save();};});
  } else if(cur==='producer'){
    var flags=['lifeEvents','dates','heartArchive','aiCanonContext'];
    b.innerHTML='<div class="ab3-box"><h3 style="margin-top:0">製作人後台（權限架構・測試版）</h3>'+
      '<p class="ab3-muted">角色權限：viewer 檢視／editor 編輯草稿／producer 發布測試與功能旗標／admin 角色管理。'+
      '目前為本機測試角色，<strong>不是安全邊界</strong>；伺服器強制（Supabase RLS＋admin allowlist）待施工，正式營運控制不在此開放。</p>'+
      '<label>目前角色 <select id="ab3-role">'+Object.keys(ROLES).map(function(r){return '<option '+(S.role===r?'selected':'')+'>'+r+'</option>';}).join('')+'</select></label>'+
      '<p class="ab3-muted">權限：'+(ROLES[S.role]||[]).join('、')+'</p>'+
      flags.map(function(f){return '<label style="display:block;margin:8px 0"><input type="checkbox" data-flag="'+f+'" '+(S.flags[f]!==false?'checked':'')+' '+(canAccess(S.role,'flags')?'':'disabled')+' style="width:auto"> '+f+'</label>';}).join('')+
      '<button class="ab3-act" id="ab3-export" '+(canAccess(S.role,'publish-test')?'':'disabled')+'>匯出後台設定 JSON</button>'+
      '<p class="ab3-muted">審計紀錄 '+S.audit.length+' 筆（最近：'+esc(S.audit.length?S.audit[S.audit.length-1].action:'無')+'）</p></div>';
    b.querySelector('#ab3-role').onchange=function(e){S.role=e.target.value;audit('role-'+S.role);save();render();};
    b.querySelectorAll('[data-flag]').forEach(function(x){x.onchange=function(){S.flags[x.dataset.flag]=x.checked;audit('flag-'+x.dataset.flag+'-'+x.checked);save();};});
    var ex=b.querySelector('#ab3-export'); if(ex)ex.onclick=function(){
      var blob=new Blob([JSON.stringify({role:S.role,flags:S.flags,audit:S.audit},null,2)],{type:'application/json'});
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='astra-producer-config.json';a.click();URL.revokeObjectURL(a.href);};
  } else {
    var map={}; try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);map[k]=localStorage.getItem(k);}}catch(e){}
    var inv=inventoryFromMap(map);
    b.innerHTML='<div class="ab3-box"><h3 style="margin-top:0">既有玩家遷移盤點（唯讀）</h3>'+
      '<p class="ab3-muted">只讀本機存檔鍵名與大小，不覆寫、不上傳。舊版日常：'+inv.checks.legacyUnits+'｜核心 v2：'+inv.checks.coreV2+'｜主線進度：'+inv.checks.firstOrbitProgress+'</p>'+
      boxes(inv.rows.slice(0,30).map(function(r){return [r.key,r.bytes+' bytes'+(r.json?'｜JSON：'+r.topKeys.join('、'):'')];}))+
      '<p class="ab3-muted">遷移原則：'+inv.plan.join('；')+'。</p>'+
      '<button class="ab3-act" id="ab3-inv">下載盤點報告 JSON</button></div>';
    b.querySelector('#ab3-inv').onclick=function(){
      var blob=new Blob([JSON.stringify(inv,null,2)],{type:'application/json'});
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='astra-migration-inventory.json';a.click();URL.revokeObjectURL(a.href);};
  }
}

/* Integrate ONE entry into existing bottom nav; hide floating duplicates. */
function injectNav(){
  if(document.getElementById('ab3-nav-entry'))return;
  var labels=['故事','探索','訊息','主頁','抽卡','行程','收藏'];
  var btns=Array.prototype.slice.call(document.querySelectorAll('button,a'));
  var navBtn=btns.filter(function(x){return labels.indexOf((x.textContent||'').trim())>=0;})[0];
  if(!navBtn||!navBtn.parentElement)return;
  var e=navBtn.cloneNode(false); e.id='ab3-nav-entry'; e.textContent='日常';
  e.setAttribute('aria-label','星墨日常');
  e.onclick=function(ev){ev.preventDefault();openPanel();};
  navBtn.parentElement.appendChild(e);
}
var queued=false;
new MutationObserver(function(){ if(queued)return; queued=true;
  setTimeout(function(){queued=false;injectNav();},300);
}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',injectNav);
setTimeout(injectNav,800); setTimeout(injectNav,2000);
global.AstraBatch3.open=openPanel;
})(typeof window!=='undefined'?window:globalThis);

/* ---- verification fixes: sheet under banner / mailbox+settings bottom /
   visible chapter label / activity text under music bar ---- */
(function(){
if(typeof document==='undefined')return;
var CHAPTERS=["星光尚未抵達","不同的軌道","笑容之外","黑夜的聲音","休止符","沉默的重量","星群交會","聚光燈之外","偏離軌道","我們的軌道","燈光亮起之前","此刻群星閃耀"];
var st=document.createElement('style');st.id='ab3-verify-fix';
st.textContent=
'.ly-sheet{max-height:calc(100dvh - 120px)!important;overflow-y:auto!important;padding-top:28px!important;box-sizing:border-box}'+
'#astra-mailbox{padding:48px 0 28px!important;box-sizing:border-box}'+
'#astra-mailbox .mb-panel{height:calc(100dvh - 110px)!important;max-height:calc(100dvh - 110px)!important;margin-bottom:12px!important}'+
'[role="dialog"]:not(#astra-main-home):not(#astra-chat){max-height:calc(100dvh - 110px)!important;overflow-y:auto!important;margin-top:44px!important;margin-bottom:24px!important;box-sizing:border-box}'+
'main{padding-bottom:180px!important}'+
'.ab3-chapter-label{display:block;font-size:13px;opacity:.92;margin-top:2px}';
document.head.appendChild(st);
function fix(){
 /* visible chapter name on home story card */
 var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;
 while((n=walker.nextNode())){
   var v=n.nodeValue; if(!v||v.indexOf('Chapter')<0)continue;
   var nv=v.replace(/Chapter\s*0?(\d{1,2})\s*[—\-–]?\s*《[^》]+》/g,function(m,num){
     var name=CHAPTERS[Number(num)-1]; return name?m.replace(/《[^》]+》/,'《'+name+'》'):m;});
   if(nv!==v)n.nodeValue=nv;
 }
 document.querySelectorAll('button,[aria-label]').forEach(function(el){
   var lab=el.getAttribute&&el.getAttribute('aria-label')||'';
   var m=lab.match(/Chapter\s*0?(\d{1,2})[^《]*《([^》]+)》/);
   if(!m)return;
   var name=CHAPTERS[Number(m[1])-1]||m[2];
   var txt=(el.textContent||'');
   if(txt.indexOf('《'+name+'》')>=0)return;
   if(el.querySelector&&el.querySelector('.ab3-chapter-label'))return;
   var span=document.createElement('span');span.className='ab3-chapter-label';
   span.textContent='Chapter '+('0'+m[1]).slice(-2)+' — 《'+name+'》・繼續';
   el.appendChild(span);
 });
 /* activity card: keep clear of fixed music bar */
 document.querySelectorAll('div,section,article').forEach(function(el){
   if(el.children.length>12)return;
   var t=el.textContent||'';
   if(t.indexOf('雪國星鈴夜')>=0&&t.length<400){
     el.style.scrollMarginBottom='1rem'; el.style.marginBottom='.75rem';
   }
 });
}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;fix();},350);})
 .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',fix);
setTimeout(fix,900);setTimeout(fix,2500);
})();

/* ---- verifyfix2: collection close under test banner / visible chapter /
   activity text covered by sticky music bar (2026-12-18) ----
   Root causes found in live DOM:
   1) .ly-sheet is bottom-anchored inside a full-viewport wrap; only
      max-height+padding were set before, so a tall sheet still starts
      under the fixed 30px test banner and its close button is covered.
      Move the whole wrap below the banner and keep the sheet header
      (with .ly-close) sticky while the sheet scrolls.
   2) The dynamic chapter text lives in [data-mh-sub="story"], which is
      .mh-sr-only (1px/clipped); the previously appended label sat after
      the full-height card image inside an overflow:hidden button, so it
      was clipped below the card. Make the existing dynamic node itself
      a visible absolute overlay on the card instead.
   3) #astra-home-music is position:sticky;bottom:.5rem after .mh-wrap,
      so at scroll-top it floats over the activity line. Put it back in
      normal flow after the wrap (with bottom-nav clearance) so it can
      never overlay the activity text. */
(function(){
if(typeof document==='undefined')return;
var st=document.createElement('style');st.id='ab3-verify-fix2';
st.textContent=
/* 1) collection sheet: whole wrap starts below the 30px test banner */
'.ly-sheet-wrap{top:38px!important;height:calc(100dvh - 38px)!important;bottom:0!important}'+
'.ly-sheet{max-height:100%!important;margin-top:0!important;margin-bottom:0!important;overflow-y:auto!important;overscroll-behavior:contain;box-sizing:border-box;padding-top:14px!important}'+
'.ly-sheet h2{position:sticky;top:-14px;z-index:3;background:#171221;padding:10px 0 8px;margin-top:-6px}'+
'.ly-sheet .ly-close{position:relative;z-index:4;flex:none}'+
/* 2) visible dynamic chapter label on the home story card */
'#astra-main-home .mh-mainstory{position:relative!important}'+
'#astra-main-home .mh-mainstory .ab3-chapter-label{display:none!important}'+
'#astra-main-home .mh-mainstory [data-mh-sub="story"]{position:absolute!important;left:7.5%;bottom:9%;z-index:3;'+
'width:auto!important;height:auto!important;margin:0!important;padding:4px 10px!important;overflow:visible!important;'+
'clip:auto!important;clip-path:none!important;white-space:nowrap;border-radius:999px;'+
'background:rgba(10,7,20,.78);border:1px solid rgba(216,200,255,.45);color:#f3efff;'+
'font-size:13px;font-weight:700;letter-spacing:.04em;line-height:1.35;pointer-events:none;'+
'text-shadow:0 1px 6px rgba(0,0,0,.8)}'+
/* 3) music bar in flow, never sticky-over the activity line */
'#astra-main-home .mh-wrap{padding-bottom:.75rem!important}'+
'#astra-main-home .mh-event-real{margin-bottom:.75rem!important;scroll-margin-bottom:1rem}'+
'#astra-home-music{position:static!important;margin:.7rem auto calc(.75rem + env(safe-area-inset-bottom,0px))!important}';
document.head.appendChild(st);
function syncStoryLabel(){
  var sub=document.querySelector('#astra-main-home [data-mh-sub="story"]');
  var btn=document.querySelector('#astra-main-home [data-mh="story"]');
  if(!sub||!btn)return;
  var t=(sub.textContent||'').trim();
  var cur=btn.getAttribute('aria-label')||'';
  /* 已讀計數 aria 由 storynew-flow 單一權威寫入，不覆寫防閃爍 */
  if(t&&cur.indexOf('FIRST ORBIT')<0)
    btn.setAttribute('aria-label','故事篇章，'+t+'，主線・支線・日常・番外');
}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;syncStoryLabel();},300);})
 .observe(document.documentElement,{childList:true,subtree:true,characterData:true});
document.addEventListener('DOMContentLoaded',syncStoryLabel);
setTimeout(syncStoryLabel,900);setTimeout(syncStoryLabel,2500);
})();
