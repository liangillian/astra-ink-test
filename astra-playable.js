/* ASTRA:INK 完整可玩整合層（測試服）
   目的：把既有系統串成一條玩家旅程——依主線進度給下一步、解鎖狀態、保存檢查。
   不新增大型系統、不改數值、不覆蓋存檔；未完成項目明確標記，不以展示代替功能。 */
(function(){
'use strict';
var CHAPTERS=13;
function readJSON(ls,k){try{return JSON.parse(ls.getItem(k)||'null');}catch(e){return null;}}
function storyRead(ls){
  if(typeof window!=='undefined'&&window.AstraStoryProgress){
    try{var v=window.AstraStoryProgress.legacyView(ls);if(v&&Array.isArray(v.read))return v.read;}catch(e){}
  }
  var p=readJSON(ls,'astra-storynew-progress-v1');
  return p&&Array.isArray(p.read)?p.read:[];
}
function journey(ls){
  var save=readJSON(ls,'astra-ink-share-save-v1');
  var name=save&&save.player&&save.player.name||'';
  var read=storyRead(ls);
  var mgmt=readJSON(ls,'astra-management-v1');
  var events=readJSON(ls,'astra-events-v1');
  var units=readJSON(ls,'astra-units-v1');
  /* reader per-player：只讀目前玩家那份，不串上一位 */
  var reader=(typeof window!=='undefined'&&window.AstraStoryNewFlow&&
    window.AstraStoryNewFlow.loadReader)
    ?window.AstraStoryNewFlow.loadReader(ls,name)
    :readJSON(ls,'astra-storynew-reader-v1');
  var sideReadCount=reader&&reader.sideRead?Object.keys(reader.sideRead).length:0;
  var cards=save&&((save.gacha&&save.gacha.cards)||save.cards||save.collection||save.ownedCards);
  var cardCount=Array.isArray(cards)?cards.length:(cards&&typeof cards==='object'?Object.keys(cards).length:0);
  var steps=[
    {id:'register',label:'經紀人登記（顧＋名字1–2字＋藝名）',done:!!name,href:'index.html'},
    {id:'prologue',label:'序章',done:read.indexOf('ch00')>=0,href:'story-new.html#ch00'},
    {id:'mainline',label:'新版主線（已讀 '+read.length+'/'+CHAPTERS+' 章）',done:read.length>=CHAPTERS,href:'story-new.html'},
    {id:'side',label:'支線19篇（個人/雙人/戀愛/生活，已讀 '+sideReadCount+'/19）',done:sideReadCount>=19,href:'story-new.html#side-stories',
     note:read.indexOf('ch02')>=0?'已解鎖可讀':'讀完第二章後解鎖，避免劇透',locked:read.indexOf('ch02')<0&&sideReadCount===0},
    {id:'chat',label:'角色互動與聊天',done:false,href:'index.html',note:'訊息分頁；AI聊天需登入，未登入為關鍵字回覆'},
    {id:'romance',label:'戀愛養成（好感/告白/交往）',done:false,href:'index.html',
     note:'架構已接、數值候選未定案；告白CG與語音待素材',unfinished:true},
    {id:'management',label:'經紀經營',done:!!mgmt,href:'index.html',note:'主頁「經紀經營」入口，進度獨立保存'},
    {id:'gacha',label:'抽卡（SSR3%/SR17%/R80%，真扣星墨）',done:cardCount>0,href:'index.html',note:'抽卡分頁；餘額不足不能抽'},
    {id:'collection',label:'收藏（已持有 '+cardCount+'）',done:cardCount>0,href:'index.html',note:'收藏分頁，未持有調暗不可放大'},
    {id:'events',label:'特別活動（3項可玩/7項儲備）',done:!!events,href:'index.html',note:'儲備活動明確標記，未開放不假裝可玩'}
  ];
  var next=steps.filter(function(s){return !s.done&&!s.locked&&!s.unfinished;})[0]||null;
  return {name:name,readCount:read.length,cardCount:cardCount,steps:steps,next:next};
}
function render(){
  var bars=document.querySelectorAll('.aef-bar');
  if(!bars.length)return;
  var j=journey(localStorage);
  bars.forEach(function(bar){
    var a=bar.querySelector('[data-aef="journey"]');
    if(!a){a=document.createElement('button');a.type='button';a.className='aef-btn';a.dataset.aef='journey';
      a.addEventListener('click',openPanel);bar.appendChild(a);}
    a.innerHTML='完整體驗旅程<small>'+(j.next?('下一步：'+j.next.label):'主線已讀完，自由體驗')+'</small>';
  });
}
function openPanel(){
  var j=journey(localStorage);
  var old=document.getElementById('astra-journey-panel');if(old)old.remove();
  var d=document.createElement('div');d.id='astra-journey-panel';d.setAttribute('role','dialog');
  d.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(10,8,24,.72);display:flex;align-items:center;justify-content:center;padding:16px';
  var rows=j.steps.map(function(s){
    var tag=s.done?'✓ 已完成':(s.unfinished?'◐ 未完成（已標記）':(s.locked?'🔒 尚未解鎖':'○ 可進行'));
    return '<li style="margin:10px 0"><a href="'+s.href+'" style="color:#e8c87a">'+s.label+'</a>　'+tag+
      (s.note?'<div style="opacity:.75;font-size:13px">'+s.note+'</div>':'')+'</li>';
  }).join('');
  d.innerHTML='<div style="background:#1d1738;color:#f2eefc;max-width:560px;width:100%;max-height:88vh;overflow:auto;border-radius:16px;padding:20px">'+
    '<h2 style="margin-top:0">完整體驗旅程</h2><p>從登記、主線、支線到互動、經紀、抽卡收藏，進度都會保存。未完成項目會明確標記，不會假裝能玩。</p><ul style="padding-left:18px">'+rows+'</ul>'+
    '<button id="astra-journey-close" style="padding:10px 18px;border-radius:999px;border:0;background:#e8c87a;color:#241b45;font-weight:700">關閉</button></div>';
  document.body.appendChild(d);
  d.querySelector('#astra-journey-close').addEventListener('click',function(){d.remove();});
  d.addEventListener('click',function(e){if(e.target===d)d.remove();});
}
if(typeof document!=='undefined'){
  var q=false;
  new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;render();},400);})
    .observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',render);setTimeout(render,800);
}
var api={journey:journey,CHAPTERS:CHAPTERS};
if(typeof window!=='undefined')window.AstraPlayable=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
