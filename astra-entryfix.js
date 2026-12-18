(function(){"use strict";
/* 入口可見修復：經紀經營／產業粉絲／星墨日常在主頁與行程頁有明確入口，
   不只藏在日常面板分頁。電腦版探索/行程展開（原 max-w-3xl=768 窄欄）。
   收藏回憶標題防重疊。 */
var css=document.createElement('style');css.id='astra-entryfix-css';
css.textContent=
/* 精緻星軌紫銀小卡：整合六宮格風格，手機四欄小卡不擠 */
'.aef-bar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.45rem;margin:.55rem 0;width:100%;box-sizing:border-box}'+
'@media(min-width:768px){.aef-bar{grid-template-columns:repeat(6,minmax(0,1fr))}}'+
'.aef-btn{min-height:3.6rem;padding:.5rem .2rem;border-radius:.9rem;'+
'border:1px solid rgba(214,209,232,.42);color:#f4f1ff;font-weight:800;font-size:.8rem;letter-spacing:.04em;'+
'background:linear-gradient(160deg,rgba(64,44,112,.72),rgba(18,13,36,.88));'+
'box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 6px 16px rgba(0,0,0,.32);cursor:pointer;'+
'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.22rem;text-align:center}'+
'.aef-btn::before{content:"✦";font-size:.95rem;line-height:1;color:#d9ccff;text-shadow:0 0 10px rgba(167,139,250,.8)}'+
'.aef-btn[data-aef="mg"]::before{content:"♟"}.aef-btn[data-aef="ind"]::before{content:"♪"}'+
'.aef-btn[data-aef="life"]::before{content:"☾"}.aef-btn[data-aef="player"]::before{content:"⌂"}'+
'.aef-btn[data-aef="family"]::before{content:"♡"}.aef-btn[data-aef="content"]::before{content:"▤"}'+
'.aef-btn[data-aef="events"]::before{content:"✧"}.aef-btn[data-aef="ops"]::before{content:"◷"}'+
'.aef-btn[data-aef="core"]::before{content:"◎"}.aef-btn[data-aef="cross"]::before{content:"✦"}'+
'.aef-btn[data-aef="storynew"]::before{content:"☰"}'+
'.aef-btn small{display:none}'+
'@media(min-width:768px){.aef-btn small{display:block;font-size:.66rem;font-weight:600;color:#c9bfe8;letter-spacing:.02em}}'+
'.aef-btn:active{transform:scale(.97)}'+
'.aef-btn:focus-visible{outline:2px solid #e9ddff;outline-offset:2px}'+
'@media (min-width:1024px){'+
'div.max-w-3xl:has(>main .pg-missions),div.max-w-3xl:has(>main .mg-gate),'+
'div.max-w-3xl:has(>main [data-mh="map"]),div.max-w-3xl:has(>main .pg-explore){'+
'max-width:min(90rem,calc(100vw - 5.5rem))!important;width:100%!important}'+
'main .pg-missions,main .mg-gate{max-width:min(90rem,100%)!important;margin-inline:auto!important;padding-inline:1.6rem!important}'+
'main .pg-missions .grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}'+
'@media (min-width:768px) and (max-width:1023px){'+
'div.max-w-3xl:has(>main .pg-missions),div.max-w-3xl:has(>main .mg-gate){max-width:min(64rem,100%)!important}}'+
'.ly-sheet.pg-collect .pg-collect-hero{z-index:0}'+
'.ly-sheet.pg-collect .pg-collect-hero h2{position:relative;z-index:1;line-height:1.25;flex-wrap:wrap}'+
'.ly-sheet.pg-collect .ly-items{position:relative;z-index:1}'+
'.ly-sheet.pg-collect .ly-item[data-kind="memories"]{align-items:flex-start}'+
'.ly-sheet.pg-collect .ly-item b{white-space:normal!important;line-height:1.3;overflow-wrap:anywhere}'+
'.ly-sheet.pg-collect .ly-item b::after{letter-spacing:.28em}'+
'.ly-sheet.pg-collect .pg-collect-hero h2{display:flex!important;align-items:center;'+
'gap:.45rem;flex-wrap:nowrap;position:relative;z-index:2;background:transparent!important}'+
'.ly-sheet.pg-collect .pg-collect-hero h2::after{order:2;flex:none;margin-left:.3rem}'+
'.ly-sheet.pg-collect .pg-collect-hero h2 .astra-gear-btn{order:3;flex:none;'+
'margin-left:auto!important;margin-right:.45rem!important;width:2.1rem;height:2.1rem}'+
'.ly-sheet.pg-collect .pg-collect-hero h2 .ly-close{order:4;flex:none;'+
'position:static!important;margin:0!important;width:1.9rem;height:1.9rem}'+
'@media (max-width:420px){.ly-sheet.pg-collect .pg-collect-hero h2::after{'+
'font-size:.48rem;letter-spacing:.18em}'+
'.ly-sheet.pg-collect .pg-collect-hero h2 .astra-gear-btn{width:1.9rem;height:1.9rem}}'+
'#astra-main-home .mh-entry[data-mh="missions"] .mh-badge{top:auto!important;'+
'bottom:.35rem!important;right:.35rem!important;transform:none!important;z-index:3}';
document.head.appendChild(css);
function open(which){
  if(which==='mg'&&window.AstraManagement)return window.AstraManagement.open();
  if(which==='ind'&&window.AstraIndustry)return window.AstraIndustry.open();
  if(which==='life'&&window.AstraBatch3)return window.AstraBatch3.open();
  if(which==='player'&&window.AstraPlayerLife)return window.AstraPlayerLife.open();
  if(which==='family'&&window.AstraFamily)return window.AstraFamily.open();
  if(which==='content'&&window.AstraContent)return window.AstraContent.open();
  if(which==='events'&&window.AstraEvents)return window.AstraEvents.open();
  if(which==='ops'&&window.AstraOps)return window.AstraOps.open();
  if(which==='core'&&window.AstraCore&&window.AstraCore.open)return window.AstraCore.open();
  if(which==='cross'&&window.AstraBatch4)return window.AstraBatch4.open();
}
function bar(id){
  var d=document.createElement('div');d.className='aef-bar';d.id=id;
  d.setAttribute('aria-label','經紀經營、產業粉絲、星墨日常與玩家生活入口');
  /* 玩家端只放玩家功能；內容儲備/年度營運/跨團盤點/新版核心屬製作人後台，
     僅 ?producer=1 或本機 astra-producer=1 時顯示，不暴露給一般玩家 */
  (function(){var items=[['mg','經紀經營','工作台・邀約'],['ind','產業粉絲','音樂・ORBIT'],['life','星墨日常','生活・情感'],['player','玩家生活','住宅・城市'],['family','成員家庭','家人・紀事'],['events','特別活動','番外・VOL.01']];
  var prod=false;try{prod=/[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){}
  if(prod)items=items.concat([['content','內容儲備','製作人'],['ops','年度營運','製作人'],['core','新版核心','製作人'],['cross','跨團盤點','製作人']]);
  return items;})()
  .forEach(function(x){
    var b=document.createElement('button');b.type='button';b.className='aef-btn';
    b.dataset.aef=x[0];b.innerHTML=x[1]+'<small>'+x[2]+'</small>';
    b.setAttribute('aria-label','開啟'+x[1]);
    b.onclick=function(ev){ev.preventDefault();ev.stopPropagation();open(x[0]);};
    d.appendChild(b);
  });
  return d;
}
function inject(){
  /* 主頁：mh-menu 頂部（六宮格上方）明確可見 */
  var menu=document.querySelector('#astra-main-home .mh-menu');
  if(menu&&!document.getElementById('aef-home'))menu.insertBefore(bar('aef-home'),menu.firstChild);
  /* 行程頁：pg-missions 頂部 */
  var missions=document.querySelector('main .pg-missions');
  if(missions&&!document.getElementById('aef-schedule'))
    missions.insertBefore(bar('aef-schedule'),missions.firstChild);
}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;inject();},300);})
  .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',inject);
setTimeout(inject,600);setTimeout(inject,1800);
window.AstraEntryFix={open:open,inject:inject};
})();
