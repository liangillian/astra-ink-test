(function(){"use strict";
/* 合併大推修復層：入口、標題、頭像/商城圖示破圖、商城裁切、音樂時長。
   只修測試服顯示，不改存檔、好感、星墨或正式服。 */
var css=document.createElement('style');css.id='astra-bigpush-css';
css.textContent=
'.aef-bar{grid-template-columns:repeat(3,minmax(0,1fr))}'+
'@media(max-width:640px){.aef-bar{grid-template-columns:repeat(2,minmax(0,1fr))}}'+
'.mg-shop-panel{max-width:min(54rem,calc(100vw - 1rem))!important;box-sizing:border-box}'+
'.mg-shop-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}'+
'@media(max-width:700px){.mg-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}'+
'.mg-shop-item{min-width:0;overflow:hidden}'+
'.mg-shop-item b,.mg-shop-item p,.mg-shop-item .mg-price{writing-mode:horizontal-tb!important;white-space:normal!important;overflow-wrap:anywhere;word-break:break-word}'+
'.mg-shop-item img.cur-ic{width:1.05rem;height:1.05rem;object-fit:contain;vertical-align:-.18rem;margin-right:.25rem}'+
'img.mgx-ava,img[class*="avatar"]{object-fit:cover;background:linear-gradient(145deg,#4b367c,#17102c)}'+
'.ly-sheet.pg-collect .pg-collect-hero h2{padding-right:.2rem;min-width:0}'+
'.ly-sheet.pg-collect .pg-collect-hero h2::after{white-space:nowrap}'+
'.abp-story-link{text-decoration:none;display:block;text-align:center}'+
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
document.addEventListener('error',function(ev){
  var t=ev.target;
  if(t&&t.tagName==='IMG'&&!t.dataset.abpFallback){t.dataset.abpFallback='1';fixImg(t);if(!t.dataset.abpFixed)t.src=fallback;}
},true);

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
function addStoryEntry(){
  document.querySelectorAll('.aef-bar').forEach(function(bar){
    if(bar.querySelector('[data-aef="storynew"]'))return;
    var a=document.createElement('a');a.className='aef-btn abp-story-link';a.dataset.aef='storynew';
    a.href='story-new.html';a.innerHTML='新版主線<small>序章・支線19篇</small>';
    a.setAttribute('aria-label','開啟新版主線與支線');
    bar.appendChild(a);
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
window.AstraBigPush={scan:scan,fixImg:fixImg,durations:durations,fmt:fmt};
})();
