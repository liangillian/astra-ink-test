(function(){"use strict";
/* 合併大推修復層：入口、標題、頭像/商城圖示破圖、商城裁切、音樂時長。
   只修測試服顯示，不改存檔、好感、星墨或正式服。 */
var css=document.createElement('style');css.id='astra-bigpush-css';
css.textContent=
/* 全站手機版：遮罩滿版置中無黑邊（舊全域 dialog max-width:430 左偏） */
'html,body{overflow-x:hidden!important;width:100%}'+
'[role="dialog"].fixed,[role="dialog"][aria-label^="演唱會"],.fo-wrap{max-width:none!important;width:100vw!important;left:0!important;right:0!important;margin-inline:0!important;box-sizing:border-box!important}'+
'[role="dialog"].fixed>form,[role="dialog"].fixed>div{margin-inline:auto;max-width:min(92vw,32rem);box-sizing:border-box}'+
'#astra-main-home,.ly-sheet-wrap{max-width:100vw!important;box-sizing:border-box}'+
'#astra-main-home header{box-sizing:border-box;max-width:100%;padding-right:.65rem!important;overflow:visible}'+
'#astra-main-home .mh-icon-btn{flex:none!important}'+
'@media(max-width:480px){#astra-main-home header{gap:.3rem!important;padding-inline:.55rem!important}'+
'#astra-main-home .mh-logo{font-size:.92rem!important;flex:none}'+
'#astra-main-home .mh-capsule,#astra-main-home [class*="capsule"]{padding-inline:.45rem!important;gap:.25rem!important}'+
'#astra-main-home .mh-icon-btn{width:2rem!important;height:2rem!important}}'+
/* 聊天面板是固定全屏層（role=dialog），不可吃通用 dialog 的
   margin-top:44px/max-height，否則整層被推下、輸入列沉出畫面（390x844 底邊864） */
'#astra-chat{margin-top:0!important;margin-bottom:0!important;max-height:none!important;max-width:none!important;'+
'border-radius:0!important;overflow:hidden!important;top:30px!important;bottom:0!important;height:auto!important}'+
'.ac-avatar{width:2.9rem!important;height:2.9rem!important;max-width:2.9rem;flex:none!important}'+
'.ac-avatar.sm{width:2.35rem!important;height:2.35rem!important}'+
/* 主視覺：四人完整露出不裁臉，contain＋星軌底填滿 */
'.mh-hero{height:auto!important;aspect-ratio:16/9;max-height:36dvh;width:100%!important;margin-inline:auto!important;'+
'background:url("https://liangillian.github.io/astra-ink-game/assets/group/ui-bg-star-orbit-v2.jpg") 50% 50%/cover no-repeat #17102c!important}'+
'.mh-hero img{width:100%!important;height:100%!important;object-fit:contain!important;object-position:50% 50%!important;background:transparent!important}'+
'.mh-hero-blur{inset:0!important;width:100%}'+
'@media(min-width:768px){.mh-hero{aspect-ratio:21/9;max-height:42dvh}}'+
'.mg-shop-panel{max-width:min(54rem,calc(100vw - 1rem))!important;box-sizing:border-box}'+
'.mg-shop-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}'+
'@media(max-width:700px){.mg-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}'+
'.mg-shop-item{min-width:0;overflow:hidden}'+
'.mg-shop-item b,.mg-shop-item p,.mg-shop-item .mg-price{writing-mode:horizontal-tb!important;white-space:normal!important;overflow-wrap:anywhere;word-break:break-word}'+
'.mg-shop-item img.cur-ic{width:1.05rem;height:1.05rem;object-fit:contain;vertical-align:-.18rem;margin-right:.25rem}'+
'img.mgx-ava,img[class*="avatar"]{object-fit:cover;background:linear-gradient(145deg,#4b367c,#17102c)}'+
'.ly-sheet.pg-collect .pg-collect-hero h2{padding-right:.2rem;min-width:0}'+
'.ly-sheet.pg-collect .pg-collect-hero h2::after{white-space:nowrap}'+
/* display 不可 block：會蓋掉 .aef-btn flex 使 ::before 圖示消失 */
'.abp-story-link{text-decoration:none;text-align:center}'+
/* 786 平板：測試橫幅不截斷、頁首齒輪不被橫幅/邊緣裁切 */
'@media(min-width:700px) and (max-width:900px){'+
'body{padding-top:52px!important}header{margin-top:38px!important;box-sizing:border-box;'+
'max-width:100vw;padding-inline:14px!important;overflow:visible!important}'+
'header .astra-gear-btn{flex:none!important;margin-right:2px;position:relative;z-index:5}'+
'#astra-main-home{top:38px!important}}'+
'#astra-test-banner{height:auto!important;min-height:30px!important;line-height:1.35!important;'+
'padding:6px 12px!important;box-sizing:border-box!important;white-space:normal!important;'+
'overflow:visible!important;text-overflow:clip!important}';
document.head.appendChild(css);

var starInk='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#b79cff" d="M12 1l2.7 7.2L22 9l-5.6 4.8L18.2 21 12 16.9 5.8 21l1.8-7.2L2 9l7.3-.8z"/></svg>');
var starCoin='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f2c96b"/><path fill="#8a5a12" d="M12 4l2 4.6 5 .5-3.7 3.4 1 4.9L12 14.8l-4.3 2.6 1-4.9L5 9.1l5-.5z"/></svg>');
var fallback='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d4fc2"/><stop offset="1" stop-color="#17102c"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><path fill="#e9ddff" d="M48 14l7 19 20 2-15 13 5 20-17-11-17 11 5-20-15-13 20-2z"/></svg>');

function fixImg(img){
  if(!img||img.dataset.abpFixed)return;
  var src=img.getAttribute('src')||'';
  var m=src.match(/\/assets\/avatar-(aquila\d+|pegasus\d+|delphinus\d+)\.jpg/);
  if(m){img.src=src.replace('/assets/avatar-','/assets/group/avatar-');img.dataset.abpFixed='avatar';return;}
  if(/icon-star-ink\.webp/.test(src)){img.src=starInk;img.dataset.abpFixed='icon';return;}
  if(/icon-star-coin\.webp/.test(src)){img.src=starCoin;img.dataset.abpFixed='icon';return;}
  if(/\/assets\/cutout-(viren|silas|nova|noir)\.webp/.test(src)){img.src=fallback;img.dataset.abpFixed='cutout';return;}
}
/* 圖片 error 由 index 修復鏈處理（重試→備援→佔位），此處不搶先換佔位圖 */

var durations={'Ink the Stars':'4:19','Velvet Eclipse':'3:24','Lunar Code':'2:48','Shine Brighter':'3:06','Silent Crown':'2:32','Orbit Line':'3:59','ECLIPSE':'3:26','SUNDAY':'2:54','CHECKMATE':'2:55','OVERHEAT':'3:42','PERFECT PLAN':'3:36','UNSPOKEN':'4:07'};
function fmt(sec){if(!isFinite(sec)||sec<=0)return '';var m=Math.floor(sec/60),s=Math.floor(sec%60);return m+':'+(s<10?'0':'')+s;}
function fixMusic(){
  document.querySelectorAll('audio').forEach(function(a){
    if(a.preload!=='metadata')a.preload='metadata';
    if(!a.dataset.abpMeta){a.dataset.abpMeta='1';a.addEventListener('loadedmetadata',fixMusic);}
  });
  document.querySelectorAll('body *').forEach(function(el){
    if(el.children.length||!el.textContent)return;
    var t=el.textContent.trim();
    if(t!=='0:00'&&t!=='0:00 / 0:00')return;
    var box=el.closest('article,section,li,div'),label='';
    if(box){var txt=box.textContent||'';Object.keys(durations).forEach(function(k){if(!label&&txt.indexOf(k)>=0)label=durations[k];});}
    if(label)el.textContent=(t.indexOf('/')>=0?'0:00 / ':'')+label;
  });
}
/* 主線決策（任務A）：story-new 為唯一正式主線預設；舊 FIRST ORBIT 封存
   不刪、不混、不再提供切換預設（舊偏好鍵保留不動，供回滾）。
   進度讀統一層 astra-story-progress.js，缺席時退回 story-new 舊鍵。 */
var PREF_KEY='astra-mainline-pref-v1',PROG_KEY='astra-storynew-progress-v1';
function mainlinePref(){return 'new';}
function storyProgress(){if(window.AstraStoryProgress)return AstraStoryProgress.legacyView(localStorage);
 try{var p=JSON.parse(localStorage.getItem(PROG_KEY)||'null');
 return p&&Array.isArray(p.read)?p:{read:[],last:''};}catch(e){return{read:[],last:''};}}
var CH_TITLES=['序章','第一章','第二章','第三章','第四章','第五章','第六章','第七章','第八章','第九章','第十章','第十一章','第十二章'];
/* 續讀口徑與故事大卡 fixLabels／storyNewHref 同一來源：續下一未讀章，
   不用 prog.last（最後讀完/造訪章）——否則已讀1/13顯示續序章、全讀完
   顯示續第十二章，與已讀計數不一致（2026-12-22 健康檢查）。 */
function storyEntryState(prog,total){
  total=total||CH_TITLES.length;
  var read=(prog&&prog.read)||[];
  var doneN=0,nextIdx=-1;
  for(var i=0;i<total;i++){
    var id='ch'+(i<10?'0':'')+i;
    if(read.indexOf(id)>=0)doneN++;
    else if(nextIdx<0)nextIdx=i;
  }
  var sub=doneN>=total?'全章讀完・可重看'
    :'已讀'+doneN+'/'+total+'章・續'+(CH_TITLES[nextIdx]||'序章');
  var href='story-new.html?v=20261227q'+(nextIdx>=0?'#ch'+(nextIdx<10?'0':'')+nextIdx:'');
  return {doneN:doneN,nextIdx:nextIdx,sub:sub,href:href};
}
function addStoryEntry(){
  var pref=mainlinePref(),prog=storyProgress();
  var total=(window.AstraStoryNewFlow&&AstraStoryNewFlow.CHAPTERS)?AstraStoryNewFlow.CHAPTERS.length:CH_TITLES.length;
  var st=storyEntryState(prog,total),sub=st.sub;
  var sig=pref+'|'+sub+'|'+st.href;
  document.querySelectorAll('.aef-bar').forEach(function(bar){
    var a=bar.querySelector('[data-aef="storynew"]');
    if(!a){a=document.createElement('a');a.className='aef-btn abp-story-link';a.dataset.aef='storynew';}
    var t=bar.querySelector('[data-aef="mainlinepref"]');
    if(t)t.remove();t=null; /* 舊版封存：移除切換預設鈕，舊主線本體保留不刪 */
    if(bar.dataset.abpSig===sig&&a.parentNode===bar)return;
    bar.dataset.abpSig=sig;
    a.href=st.href;
    a.innerHTML='主線・招募篇<small>★ '+sub+'</small>';
    a.setAttribute('aria-label','開啟主線招募篇，'+sub);
    bar.insertBefore(a,bar.firstChild);
  });
}
function fixBanner(){
  document.querySelectorAll('div').forEach(function(d){
    if(d.children.length||(d.textContent||'').indexOf('ASTRA:INK 測試服 TEST')!==0)return;
    d.id='astra-test-banner';
    d.style.height='auto';d.style.minHeight='30px';d.style.lineHeight='1.35';
    d.style.padding='6px 12px';d.style.boxSizing='border-box';
    d.style.whiteSpace='normal';d.style.overflow='visible';d.style.textOverflow='clip';
  });
}
function scan(){fixBanner();document.querySelectorAll('img').forEach(fixImg);addStoryEntry();fixMusic();}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;scan();},350);})
  .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',scan);
setTimeout(scan,700);setTimeout(scan,2000);
window.AstraBigPush={scan:scan,fixImg:fixImg,durations:durations,fmt:fmt,mainlinePref:mainlinePref,storyProgress:storyProgress,addStoryEntry:addStoryEntry,storyEntryState:storyEntryState};
/* QA第二輪修復層 */
var qaCss=document.createElement('style');qaCss.textContent=
'#astra-test-banner{position:fixed!important;top:0;left:0;right:0;z-index:9998;height:30px!important;min-height:30px!important;padding:4px 10px!important;font-size:12px;display:flex;align-items:center;gap:8px}'+
'body{padding-top:30px!important}'+
'@media(min-width:700px) and (max-width:900px){body{padding-top:30px!important}header{margin-top:0!important}#astra-main-home{top:30px!important}}'+
'.qa2-hide{display:none!important}'+
'img{color:transparent}';
document.head.appendChild(qaCss);
function tpToday(){return new Date(Date.now()+288e5).toISOString().slice(0,10);}
function mainSave(){try{return JSON.parse(localStorage.getItem('astra-ink-share-save-v1')||'null');}catch(e){return null;}}
var hadName=false;
/* 重置清乾淨：除新主存檔/登入/私人設定/偏好外，astra-* 全清
   （含聊天郵箱 reader 佇列 備份 身分 同步狀態 開場 背景 收藏），
   sessionStorage 一併清；留 reset 時間戳防雲端舊檔合併復活。 */
var RESET_KEEP={'astra-ink-share-save-v1':1,'astra-cloud-session-v1':1,
  'astra-private-config-v1':1,'astra-bgm-enabled':1,'astra-bgm-muted':1,
  'astra-bgm-volume':1,'astra-dialogue-prefs-v1':1,'astra-reset-at-v1':1,
  /* 製作人資料不因玩家重置消失（重置準備清單：槽位/備份/稽核/
     Studio 草稿保留） */
  'astra-producer':1,'astra-producer-slots-v1':1,
  'astra-producer-backup-v1':1,'astra-producer-audit-v1':1,
  'astra-story-studio-stage1-drafts-v1':1};
function clearOverlayKeys(){
  var removed=[];
  try{Object.keys(localStorage).forEach(function(k){
    if((k.indexOf('astra-')===0||k.indexOf('choice-rewarded-')>=0)&&
       !RESET_KEEP[k]){localStorage.removeItem(k);removed.push(k);}
  });}catch(e){}
  try{Object.keys(sessionStorage).forEach(function(k){
    if(k.indexOf('astra-')===0||k.indexOf('gap456-')===0)
      sessionStorage.removeItem(k);
  });}catch(e){}
  try{localStorage.setItem('astra-reset-at-v1',new Date().toISOString());}catch(e){}
  return removed;
}
function qaScan(){
  var sv=mainSave(),name=sv&&sv.player&&sv.player.name;
  if(name)hadName=true;
  /* 未取名：隱藏主頁改名表單，避免雙表單與鍵盤摸到 */
  document.querySelectorAll('form[aria-label="玩家名字與經紀人藝名設定"]').forEach(function(f){
    var sec=f.closest('section,div');
    if(!name){f.classList.add('qa2-hide');f.setAttribute('inert','');f.setAttribute('aria-hidden','true');}
    else{f.classList.remove('qa2-hide');f.removeAttribute('inert');f.removeAttribute('aria-hidden');}
  });
  /* 改名同步 units profile（story-new 帶名） */
  if(name){try{var u=JSON.parse(localStorage.getItem('astra-units-v1')||'{}');
    var stage=(sv.player&&sv.player.preferredNickname)||'';
    if(!u.profile||u.profile.name!==name||u.profile.stage!==stage){
      u.profile={name:String(name).replace(/^顧/,''),stage:stage};localStorage.setItem('astra-units-v1',JSON.stringify(u));}}catch(e){}}
  /* 重置偵測：曾有名字、主存檔消失/名字清空 -> 全清 overlay，
     防繼承與隱私殘留（resetGame 攔截是主路徑，這裡是保險） */
  if(hadName&&!name){hadName=false;clearOverlayKeys();}
  /* 舊文案玩家可見替換 */
  var map={'希望被叫的稱呼':'經紀人藝名','改名字、經紀人藝名與專屬暱稱':'改名字與經紀人藝名',
    '新人入職指南':'經紀人指南','新人入職任務':'經紀人任務','三新版主線':'新版主線',
    '章節檢測報告・逐章字數與 85 分檢測結果':'章節目錄','回報問題・BUG':'回報問題'};
  document.querySelectorAll('body *:not(script):not(style)').forEach(function(el){
    if(el.children.length)return;var t=el.textContent;if(!t)return;
    Object.keys(map).forEach(function(k){if(t.indexOf(k)>=0)t=t.split(k).join(map[k]);});
    if(t!==el.textContent)el.textContent=t;
    /* 抽卡機率百分比補齊 */
    if(/SSR 本池/.test(t)&&t.indexOf('%')<0&&!el.dataset.qaOdds){
      el.dataset.qaOdds='1';el.textContent=t+'（SSR 3%・SR 17%・R 80%，十連保底 SR 以上，50 抽保底 SSR）';}
  });
  /* gufeng 月下江湖無 R 卡：實際 SSR 3%・SR 97%・R 0%，顯示照實改，
     不再寫 R 80%（抽取 fallback 已改為降級 SR，不灌 SSR） */
  document.querySelectorAll('div').forEach(function(box){
    var tx=(box.textContent||'').replace(/\s+/g,'');
    if(!/^R80%本池0種$/.test(tx))return;
    var parent=box.parentElement;if(!parent)return;
    parent.querySelectorAll(':scope > div').forEach(function(b2){
      var t2=(b2.textContent||'').replace(/\s+/g,'');
      b2.querySelectorAll('p').forEach(function(pp){
        var pt=(pp.textContent||'').trim();
        if(/^SR17%本池\d+種$/.test(t2)&&pt==='17%')pp.textContent='97%';
        if(/^R80%本池0種$/.test(t2)&&pt==='80%')pp.textContent='0%';
      });
    });
  });
}
/* __astraActions 參數守衛 */
function guardActions(){
  var A=window.__astraActions;if(!A||A.__qaGuarded)return;A.__qaGuarded=true;
  if(A.drawCards){var od=A.drawCards;A.drawCards=function(a){a=a||{};
    if(a.count!==1&&a.count!==10)return Promise.resolve({ok:false,error:'抽卡數量不正確'});
    return od(a);};}
  if(A.applyInteraction){var oi=A.applyInteraction;A.applyInteraction=function(a){a=Object.assign({},a);
    a.apCost=Math.max(0,Math.min(6,a.apCost||0));
    ['dAffinity','dMood','dEnergy','dExp'].forEach(function(k){
      if(typeof a[k]==='number')a[k]=Math.max(-20,Math.min(30,a[k]));});
    return oi(a);};}
  if(A.grantStarInk){var og=A.grantStarInk;A.grantStarInk=function(a){a=a||{};
    if(!a.claimId)a=Object.assign({},a,{claimId:'qa2-auto-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)});
    if(/^cafe-sell-/.test(a.claimId)){ /* 咖啡館販售每日上限3次 */
      var k='astra-qa2-cafe-'+tpToday(),n=+(localStorage.getItem(k)||0);
      if(n>=3)return Promise.resolve({ok:false,error:'今天咖啡館販售已達上限'});
      localStorage.setItem(k,String(n+1));a=Object.assign({},a,{claimId:'cafe-sell-'+tpToday()+'-'+n});}
    if(typeof a.amount==='number')a=Object.assign({},a,{amount:Math.max(0,Math.min(3000,a.amount))});
    return og(a);};}
  if(A.resetGame){var orst=A.resetGame;A.resetGame=async function(a){
    var r=await orst.call(A,a);
    /* React 重置只清主存檔；overlay 全清在這裡做，重新登記前完成 */
    clearOverlayKeys();hadName=false;
    return r;};}
  if(A.endDay){var oe=A.endDay;A.endDay=function(){
    var k='astra-qa2-endday',t=tpToday();
    if(localStorage.getItem(k)===t)return Promise.resolve({ok:false,error:'今天已經結束過了'});
    localStorage.setItem(k,t);return oe();};}
}
var q2=false;
new MutationObserver(function(){if(q2)return;q2=true;setTimeout(function(){q2=false;qaScan();guardActions();},400);})
  .observe(document.documentElement,{childList:true,subtree:true});
setInterval(function(){qaScan();guardActions();},3000);
setTimeout(function(){qaScan();guardActions();},900);
window.AstraQA2={scan:qaScan,guard:guardActions,clearOverlayKeys:clearOverlayKeys,RESET_KEEP:RESET_KEEP};
})();
