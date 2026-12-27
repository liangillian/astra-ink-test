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
    {id:'register',label:'經紀人登記',done:!!name,href:'index.html',note:'寫下你的名字與經紀人藝名'},
    {id:'prologue',label:'序章',done:read.indexOf('ch00')>=0,href:'story-new.html?v=20261227h#ch00'},
    {id:'mainline',label:'主線・招募篇（已讀 '+read.length+'/'+CHAPTERS+' 章）',done:read.length>=CHAPTERS,href:'story-new.html?v=20261227h',note:'從相遇、招募，一路走到出道舞台'},
    {id:'side',label:'支線故事（已讀 '+sideReadCount+'/19 篇）',done:sideReadCount>=19,href:'story-new.html?v=20261227h#side-stories',
     note:read.indexOf('ch05')>=0?'個人、雙人與生活的小故事都在這裡':'隨著主線推進，這些小故事會慢慢展開',locked:read.indexOf('ch05')<0&&sideReadCount===0},
    {id:'chat',label:'訊息與聊天',done:false,href:'index.html',note:'在訊息裡和四人聊聊日常'},
    {id:'romance',label:'戀愛・心動',done:false,href:'index.html',
     note:'感情慢慢累積，告白與交往都在這裡',unfinished:true},
    {id:'management',label:'經紀經營',done:!!mgmt,href:'index.html',note:'工作台、邀約與專輯會議'},
    {id:'gacha',label:'抽卡（SSR 3%・SR 17%・R 80%）',done:cardCount>0,href:'index.html',note:'單抽 100 星墨、十連 1000 星墨；餘額不足不能抽'},
    {id:'collection',label:'收藏（已持有 '+cardCount+' 張）',done:cardCount>0,href:'index.html',note:'卡面與回憶都收在這裡'},
    {id:'events',label:'特別活動',done:!!events,href:'index.html',note:'宿舍日常、休假日與未寄出的信'}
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
    a.innerHTML='你的旅程<small>'+(j.next?('下一步：'+j.next.label):'主線已讀完，慢慢享受日常')+'</small>';
  });
}
function openPanel(){
  var j=journey(localStorage);
  var old=document.getElementById('astra-journey-panel');if(old)old.remove();
  var d=document.createElement('div');d.id='astra-journey-panel';d.setAttribute('role','dialog');
  d.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(10,8,24,.72);display:flex;align-items:center;justify-content:center;padding:16px';
  var rows=j.steps.map(function(s){
    var tag=s.done?'✓ 已完成':(s.locked?'🔒 還沒展開':'○ 可以去看看');
    return '<li style="margin:10px 0"><a href="'+s.href+'" style="color:#e8c87a">'+s.label+'</a>　'+tag+
      (s.note?'<div style="opacity:.75;font-size:13px">'+s.note+'</div>':'')+'</li>';
  }).join('');
  d.innerHTML='<div style="background:#1d1738;color:#f2eefc;max-width:560px;width:100%;max-height:88vh;overflow:auto;border-radius:16px;padding:20px">'+
    '<h2 style="margin-top:0">你的旅程</h2><p>從登記成為經紀人開始，陪四人走過招募、出道與日常。走到哪裡，這裡都記得。</p><ul style="padding-left:18px">'+rows+'</ul>'+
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
  /* 跨分頁：另一分頁登記／讀章／抽卡後，本分頁旅程進度立刻跟上，
     不停留在舊快照（星墨帳本合併在 astra-auditfix.js 寫入層處理） */
  window.addEventListener('storage',function(e){
    if(e.key==='astra-ink-share-save-v1'||
       e.key==='astra-storynew-progress-v1'||
       e.key==='astra-story-progress-v2')render();
  });
}
var api={journey:journey,CHAPTERS:CHAPTERS};
if(typeof window!=='undefined')window.AstraPlayable=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
