/* ASTRA QA round3 patch layer: consistency guards, no new features */
(function(){
'use strict';
var SAVE='astra-ink-share-save-v1';
function taipeiToday(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}}
function readSave(){try{var r=localStorage.getItem(SAVE);return r?JSON.parse(r):null}catch(e){return null}}
var invLast=0,invTimer=0;
function invalidate(){
 /* 節流合併：action 後 invalidate 會觸發 refetch，refetch 又可能呼叫
    action；不節流會互觸成迴圈，登記點擊直接卡死。1.5 秒最多一次，
    期間的呼叫合併成尾隨一次。 */
 var now=Date.now();
 if(now-invLast<1500){
   if(!invTimer)invTimer=setTimeout(function(){invTimer=0;invalidate();},1600);
   return;
 }
 invLast=now;
 try{var qc=window.__astraQueryClient;if(qc&&qc.invalidateQueries){qc.invalidateQueries({queryKey:['game-state']});qc.invalidateQueries({queryKey:['mission-center']})}}catch(e){}
}
/* 1 daily login monotonic + Taipei date guard */
function guardLogin(){
 var A=window.__astraActions;if(!A||A.__qa3Login||typeof A.claimDailyLogin!=='function')return;
 var orig=A.claimDailyLogin;A.__qa3Login=1;
 A.claimDailyLogin=async function(arg){
   var s=readSave();var last=s&&s.gacha&&s.gacha.lastLoginDate;
   var today=taipeiToday();
   var req=(arg&&(arg.date||arg.today))||today;
   if(req>today)req=today;
   if(last&&req<=last)return{ok:true,granted:0,already:true,date:last};
   if(s&&s.gacha&&Array.isArray(s.gacha.claims)&&s.gacha.claims.indexOf('login:'+req)>=0)return{ok:true,granted:0,already:true,date:req};
   var r=await orig.call(A,Object.assign({},arg,{date:req,today:req}));
   invalidate();return r;
 };
}
/* 2 balance/progress central refresh after any action + storage */
var staleTab=false,staleReason='';
var READONLY_ACTIONS={getState:1};
function guardActions(){
 var A=window.__astraActions;if(!A||A.__qa3Wrap)return;A.__qa3Wrap=1;
 Object.keys(A).forEach(function(k){if(typeof A[k]!=='function'||A[k].__qa3)return;var o=A[k];
  A[k]=async function(){
   /* 多分頁：另一分頁已改存檔/重置時，本分頁擋寫入，避免舊狀態覆蓋 */
   if(staleTab&&!READONLY_ACTIONS[k])
     return{ok:false,error:'stale-tab',message:'另一個分頁已更新進度，請重新整理後再繼續。'};
   var r=await o.apply(A,arguments);
   /* 唯讀查詢不 invalidate，避免 refetch 與查詢互觸成迴圈卡死登記 */
   if(!READONLY_ACTIONS[k])invalidate();return r};
  A[k].__qa3=1;});
}
/* 3 cross-tab: 主存檔與 overlay 關鍵鍵被另一分頁改動 -> 警告+擋寫入 */
var tabWarned=false;
var WATCH_KEYS=/^(astra-ink-share-save-v1|astra-story-progress-v2|astra-storynew-progress-v1|astra-storynew-reader-v1(:.*)?|astra-storynew-pending-rewards-v1|astra-private-chat-v1:.*|astra-mailbox-v1:.*|astra-identity-v1|astra-core-v2|astra-management-v1|astra-first-orbit-v1|astra-reset-at-v1)$/;
window.addEventListener('storage',function(e){
 if(!e.key||!WATCH_KEYS.test(e.key)||e.newValue===e.oldValue)return;
 invalidate();
 /* 佇列/聊天等高頻鍵只刷新不擋；主存檔/重置/身分變更才擋寫入 */
 var hard=e.key===SAVE||e.key==='astra-reset-at-v1'||
   e.key==='astra-identity-v1';
 if(hard){staleTab=true;staleReason=e.key;}
 if(!tabWarned){tabWarned=true;
  showBanner(e.key==='astra-reset-at-v1'
    ?'另一個分頁已重置紀錄。為避免舊進度寫回，請重新整理。'
    :'偵測到另一個分頁更新了進度。為避免覆蓋，請重新整理後再繼續。',
   '重新整理',function(){location.reload()});}
});
/* 4 corrupt save warning UI */
function corruptCheck(){
 var raw=null;try{raw=localStorage.getItem(SAVE)}catch(e){}
 var bad=false;if(raw){try{JSON.parse(raw)}catch(e){bad=true}}
 if(window.__astraSaveProtected||bad){
  if(document.getElementById('astra-qa3-corrupt'))return;
  var d=document.createElement('div');d.id='astra-qa3-corrupt';d.setAttribute('role','alertdialog');d.setAttribute('aria-label','存檔損壞警告');
  d.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(10,6,24,.92);display:flex;align-items:center;justify-content:center;padding:20px';
  d.innerHTML='<div style="max-width:420px;background:#1d1438;color:#f2ecff;border:1px solid #8b6fd8;border-radius:20px;padding:24px;line-height:1.7"><h2 style="margin:0 0 8px">存檔讀取異常</h2><p>本機存檔無法正常讀取，原始資料已保留備份，不會直接刪除。請先不要進行會覆蓋進度的操作。</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button id="qa3-restore" style="flex:1;padding:12px;border-radius:999px;border:0;background:#7c5cd6;color:#fff;font-weight:800">嘗試還原備份</button><button id="qa3-download" style="flex:1;padding:12px;border-radius:999px;border:1px solid #8b6fd8;background:transparent;color:#f2ecff;font-weight:800">下載損壞原文</button><button id="qa3-dismiss" style="flex:1;padding:12px;border-radius:999px;border:1px solid #554a7a;background:transparent;color:#cfc4ee">我知道了</button></div></div>';
  document.body.appendChild(d);
  d.querySelector('#qa3-dismiss').onclick=function(){d.remove()};
  d.querySelector('#qa3-download').onclick=function(){var raw2=localStorage.getItem('astra-ink-share-save-backup-v1-raw')||localStorage.getItem(SAVE)||'';var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw2],{type:'text/plain'}));a.download='astra-save-corrupt.txt';a.click()};
  d.querySelector('#qa3-restore').onclick=function(){var b=localStorage.getItem('astra-ink-share-save-backup-v1');if(b){try{JSON.parse(b);localStorage.setItem(SAVE,b);location.reload();return}catch(e){}}alert('沒有可用的備份存檔，損壞原文仍保留。')};
 }
}
function showBanner(msg,btn,fn){
 if(document.getElementById('astra-qa3-banner'))return;
 var d=document.createElement('div');d.id='astra-qa3-banner';d.setAttribute('role','alert');
 /* 2026-12-19 版面修復A(a)：舊版全寬固定橫幅直接蓋住聊天列表底部
    （列與引導卡被遮、捲不到）。改置中限寬、貼底欄上方，並在主要
    捲動區預留等高 padding-bottom，讓列表能捲到橫幅上方完整露出。 */
 d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);width:min(560px,calc(100vw - 24px));box-sizing:border-box;bottom:calc(var(--astra-nav-h,63px) + 10px + env(safe-area-inset-bottom,0px));z-index:99998;background:#241a4a;color:#f2ecff;border:1px solid #8b6fd8;border-radius:16px;padding:10px 12px;display:flex;gap:10px;align-items:center;font-size:14px;box-shadow:0 12px 40px rgba(0,0,0,.45)';
 d.innerHTML='<span style="flex:1;min-width:0;line-height:1.55"></span>';
 d.querySelector('span').textContent=msg;
 var b=document.createElement('button');b.textContent=btn;b.style.cssText='flex:none;padding:9px 14px;border-radius:999px;border:0;background:#7c5cd6;color:#fff;font-weight:800;white-space:nowrap';
 b.onclick=fn;d.appendChild(b);document.body.appendChild(d);
 var st=document.getElementById('astra-qa3-banner-space');
 if(!st){st=document.createElement('style');st.id='astra-qa3-banner-space';
  st.textContent='html.astra-qa3-banner-open #astra-chat .ac-list,'+
   'html.astra-qa3-banner-open #astra-chat .ac-msgs,'+
   'html.astra-qa3-banner-open #astra-main-home .mh-wrap,'+
   'html.astra-qa3-banner-open main{padding-bottom:var(--qa3-banner-reserve,190px)!important;scroll-padding-bottom:var(--qa3-banner-reserve,190px)}'+
   'html.astra-qa3-banner-open #astra-stage-intro{bottom:calc(var(--qa3-banner-reserve,190px) - 4px)!important}';
  document.head.appendChild(st);}
 function reserve(){
  var navH=parseFloat(getComputedStyle(document.documentElement)
    .getPropertyValue('--astra-nav-h'));
  if(!navH||navH<20)navH=63; /* 變數是 calc(3.95rem+...)，parseFloat 只拿到 3.95 */
  document.documentElement.style.setProperty('--qa3-banner-reserve',
    Math.ceil(d.offsetHeight+navH+22)+'px');}
 document.documentElement.classList.add('astra-qa3-banner-open');
 reserve();window.addEventListener('resize',reserve);
}
/* 5 chapter leave button + tutorial single layer + nav aria-current */
function domFix(){
 /* tutorial/guide overlays: keep only topmost visible, below bottom nav */
 var sg=document.getElementById('astra-staff-guide');
 if(sg&&sg.dataset.qa3Hidden){delete sg.dataset.qa3Hidden;sg.style.removeProperty('display');}
 var guides=[].slice.call(document.querySelectorAll('#kb-panel,#kb-hint')).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).display!=='none'});
 guides.forEach(function(e,i){e.style.zIndex='60';if(i<guides.length-1){e.dataset.qa3Hidden='1';e.style.display='none'}});
 /* reading dialog leave button */
 var dialogs=[].slice.call(document.querySelectorAll('[role=dialog]')).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0});
 dialogs.forEach(function(dlg){
  var label=dlg.getAttribute('aria-label')||'';
  var isReading=/章|序章|故事|閱讀|FIRST ORBIT/.test(label)||/下一段|下一頁/.test(dlg.textContent||'');
  if(dlg.id==='astra-lock-modal')return; /* 鎖定彈窗只留知道了/去讀主線，不加離開章節 */
  if(dlg.id==='astra-starmap')return; /* 章節星圖自有 ✕ 返回，非閱讀頁；原誤判加離開膠囊壓住 ✕ 並溢出欄外 */
  if(!isReading||dlg.querySelector('.qa3-leave'))return;
  if(/登記|設定|商城|抽卡|郵箱|信箱/.test(label))return;
  var b=document.createElement('button');b.className='qa3-leave';b.type='button';b.textContent='離開章節（進度已保留）';
  b.style.cssText='position:absolute;top:44px;right:12px;z-index:80;max-width:calc(100% - 24px);box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:9px 14px;border-radius:999px;border:1px solid rgba(200,180,255,.7);background:rgba(24,16,52,.82);color:#f2ecff;font-weight:800;font-size:13px';
  if(getComputedStyle(dlg).position==='static')dlg.style.position='relative';
  b.onclick=function(){
    var back=[].slice.call(dlg.querySelectorAll('button')).find(function(x){return /返回故事目錄|返回目錄|關閉|離開/.test(x.textContent||'')&&x!==b});
    if(back){back.click();return}
    var nav=document.querySelector('nav[aria-label="主要分頁"]');
    var story=nav&&[].slice.call(nav.querySelectorAll('button')).find(function(x){return /^故事/.test((x.textContent||'').trim())});
    if(story)story.click();
  };
  dlg.appendChild(b);
 });
 /* nav aria-current sync from visual selected state */
 var nav=document.querySelector('nav[aria-label="主要分頁"]');
 if(nav){nav.querySelectorAll('button').forEach(function(b){
   var sel=b.classList.contains('active')||b.getAttribute('aria-selected')==='true'||/text-\[#|bg-\[|font-black/.test(b.className)&&b.querySelector('[class*=bg-]');
   if(b.dataset.qa3Cur!==String(!!sel)){b.dataset.qa3Cur=String(!!sel);if(sel)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 });}
 /* gacha rates / mailbox dialogs get explicit back button if missing */
 dialogs.forEach(function(dlg){
  var label=dlg.getAttribute('aria-label')||'';
  if(!/機率|郵箱|信箱/.test(label)||dlg.querySelector('.qa3-back'))return;
  var hasBack=[].slice.call(dlg.querySelectorAll('button')).some(function(x){return /返回|關閉|✕|×/.test(x.textContent||'')});
  if(hasBack)return;
  var b=document.createElement('button');b.className='qa3-back';b.type='button';b.textContent='返回';
  b.style.cssText='position:absolute;top:12px;left:12px;z-index:80;padding:9px 16px;border-radius:999px;border:1px solid rgba(200,180,255,.7);background:rgba(24,16,52,.85);color:#f2ecff;font-weight:800';
  if(getComputedStyle(dlg).position==='static')dlg.style.position='relative';
  b.onclick=function(){dlg.style.display='none';dlg.classList.remove('open')};
  dlg.appendChild(b);
 });
}
function tick(){guardLogin();guardActions();domFix()}
document.addEventListener('DOMContentLoaded',function(){corruptCheck();tick()});
setTimeout(function(){corruptCheck();tick()},800);
setInterval(tick,5000);
var q=false;new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;domFix()},250)}).observe(document.documentElement,{childList:true,subtree:true});
var lastInv=0;document.addEventListener('click',function(){var n=Date.now();if(n-lastInv>3000){lastInv=n;setTimeout(invalidate,600)}},true);
window.__astraQA3={taipeiToday:taipeiToday,invalidate:invalidate,corruptCheck:corruptCheck,isStale:function(){return staleTab},staleReason:function(){return staleReason}};
})();
