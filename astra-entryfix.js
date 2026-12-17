(function(){"use strict";
/* 入口可見修復：經紀經營／產業粉絲／星墨日常在主頁與行程頁有明確入口，
   不只藏在日常面板分頁。電腦版探索/行程展開（原 max-w-3xl=768 窄欄）。
   收藏回憶標題防重疊。 */
var css=document.createElement('style');css.id='astra-entryfix-css';
css.textContent=
'.aef-bar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;margin:.7rem 0;width:100%;box-sizing:border-box}'+
'.aef-btn{min-height:3.4rem;padding:.65rem .5rem;border-radius:1rem;border:1px solid rgba(196,167,255,.55);'+
'background:linear-gradient(145deg,rgba(88,62,160,.92),rgba(34,24,68,.96));color:#fff;font-weight:800;'+
'font-size:1rem;letter-spacing:.08em;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.35)}'+
'.aef-btn small{display:block;margin-top:.18rem;font-size:.72rem;font-weight:600;letter-spacing:.04em;color:#d8cff5}'+
'.aef-btn:focus-visible{outline:3px solid #e9ddff;outline-offset:2px}'+
'@media (max-width:420px){.aef-bar{gap:.45rem}.aef-btn{font-size:.92rem;padding:.6rem .25rem}}'+
/* 電腦版：探索(map)/行程(missions) 所在 max-w-3xl 窄欄展開至可用寬 */
'@media (min-width:1024px){'+
'div.max-w-3xl:has(>main .pg-missions),div.max-w-3xl:has(>main .mg-gate),'+
'div.max-w-3xl:has(>main [data-mh="map"]),div.max-w-3xl:has(>main .pg-explore){'+
'max-width:min(90rem,calc(100vw - 5.5rem))!important;width:100%!important}'+
'main .pg-missions,main .mg-gate{max-width:min(90rem,100%)!important;margin-inline:auto!important;padding-inline:1.6rem!important}'+
'main .pg-missions .grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}'+
'}'+
/* 平板 768-1023 探索/行程也放寬，不卡 768 */
'@media (min-width:768px) and (max-width:1023px){'+
'div.max-w-3xl:has(>main .pg-missions),div.max-w-3xl:has(>main .mg-gate){max-width:min(64rem,100%)!important}'+
'}'+
/* 收藏回憶標題重疊：hero 標題與卡片標題分層、卡片文字不壓圖標題 */
'.ly-sheet.pg-collect .pg-collect-hero{z-index:0}'+
'.ly-sheet.pg-collect .pg-collect-hero h2{position:relative;z-index:1;line-height:1.25;flex-wrap:wrap}'+
'.ly-sheet.pg-collect .ly-items{position:relative;z-index:1}'+
'.ly-sheet.pg-collect .ly-item[data-kind="memories"]{align-items:flex-start}'+
'.ly-sheet.pg-collect .ly-item b{white-space:normal!important;line-height:1.3;overflow-wrap:anywhere}'+
'.ly-sheet.pg-collect .ly-item b::after{letter-spacing:.28em}';
document.head.appendChild(css);
function open(which){
  if(which==='mg'&&window.AstraManagement)return window.AstraManagement.open();
  if(which==='ind'&&window.AstraIndustry)return window.AstraIndustry.open();
  if(which==='life'&&window.AstraBatch3)return window.AstraBatch3.open();
  if(which==='player'&&window.AstraPlayerLife)return window.AstraPlayerLife.open();
  if(which==='family'&&window.AstraFamily)return window.AstraFamily.open();
  if(which==='content'&&window.AstraContent)return window.AstraContent.open();
}
function bar(id){
  var d=document.createElement('div');d.className='aef-bar';d.id=id;
  d.setAttribute('aria-label','經紀經營、產業粉絲、星墨日常與玩家生活入口');
  [['mg','經紀經營','工作台・邀約'],['ind','產業粉絲','音樂・ORBIT'],['life','星墨日常','生活・情感'],['player','玩家生活','住宅・城市'],['family','成員家庭','家人・紀事'],['content','內容儲備','分流・優先級']]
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
