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
/* 入口圖示改 inline SVG 背景（2026-12-22 健康檢查：♟⌂☾ 等 Unicode
   符號在缺符號字型的裝置顯示窄方框缺字；SVG 不依賴字型） */
'.aef-btn{word-break:keep-all;letter-spacing:.01em}'+
'@media(max-width:480px){.aef-btn{font-size:.74rem}}'+
'.aef-btn::before{content:"";width:1.15rem;height:1.15rem;flex:none;'+
'background:center/contain no-repeat;filter:drop-shadow(0 0 6px rgba(167,139,250,.65))}'+
(function(){
  function uri(body){
    var svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "+
      "fill='none' stroke='#d9ccff' stroke-width='1.8' "+
      "stroke-linecap='round' stroke-linejoin='round'>"+body+"</svg>";
    return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  }
  var icons={
    '':"<path fill='#d9ccff' stroke='none' d='M12 2l2.1 6.4L21 10l-6.9 1.6L12 18l-2.1-6.4L3 10l6.9-1.6z'/>",
    mg:"<rect x='3' y='8' width='18' height='12' rx='2'/><path d='M9 8V6a3 3 0 0 1 6 0v2M3 13h18'/>",
    ind:"<path d='M9 18V6l10-2v11'/><circle cx='6.5' cy='18' r='2.5'/><circle cx='16.5' cy='15' r='2.5'/>",
    life:"<path d='M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'/>",
    player:"<path d='M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z'/>",
    family:"<path d='M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z'/>",
    content:"<path d='M6 3h13v18H6z'/><path d='M9 8h7M9 12h7M9 16h4'/>",
    events:"<path d='M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z'/><path d='M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'/>",
    ops:"<circle cx='12' cy='12' r='9'/><path d='M12 7v5l3.5 2'/>",
    core:"<circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='4.5'/><circle cx='12' cy='12' r='1' fill='#d9ccff'/>",
    storynew:"<path d='M5 4a2 2 0 0 1 2-2h13v18H7a2 2 0 0 0-2 2z'/><path d='M5 20a2 2 0 0 1 2-2h13'/>"
  };
  var out='.aef-btn::before{background-image:'+uri(icons[''])+'}';
  Object.keys(icons).forEach(function(k){
    if(k)out+='.aef-btn[data-aef="'+k+'"]::before{background-image:'+uri(icons[k])+'}';
  });
  return out;
})()+
/* 播放/暫停符號字元補符號字型 fallback，避免缺字方框（狀態判定仍用原字元） */
'.pg-music button::after{font-family:"Segoe UI Symbol","Noto Sans Symbols 2","Apple Symbols",sans-serif}'+
'.aef-btn small{display:none;word-break:normal;overflow-wrap:anywhere}'+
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
  (function(){var items=[['mg','經紀經營','工作台・邀約'],['ind','產業粉絲','音樂・ORBIT'],['life','星墨日常','生活・情感'],['player','玩家生活','住宅・城市'],['family','成員家庭','家人・紀事'],['events','特別活動','番外故事']];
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

/* ── 2026-12-21 UI/操作流程修復（整合線，不依賴美術） ──────────────────
   實測問題（headless 390/820/1280）：
   1) 登記彈窗開啟時，背景主頁按鈕（設定/音樂/任務/導覽）仍排在 Tab
      順序前面，鍵盤與輔助科技會先走進被遮住的背景；表單本身無
      dialog 語意、開啟不移焦點。
   2) 登記驗證失敗只顯示錯誤字，焦點停在 BODY/錯誤欄位、無
      aria-invalid / aria-describedby，手機鍵盤使用者不知道錯哪欄。
   3) 設定鍵 38×40、背景音鍵 28×40（手機）、活動提示「知道了」高 36，
      低於 44px 觸控建議，容易誤觸/點不到。
   4) 入口列按鈕在對應模組未載入時點擊毫無反應（silent dead click）。
   修法：dialog 語意＋焦點圈定＋錯誤聚焦標記＋觸控尺寸下限＋
   未就緒提示。純前端增強，不改存檔/數值/劇情，不動經營與 Studio。 */
(function(){"use strict";
var css=document.createElement('style');css.id='astra-uifix-css';
css.textContent=
'.aef-tap{min-width:2.75rem!important;min-height:2.75rem!important}'+
'button[aria-label="關閉今日活動提示"]{min-height:2.75rem!important;padding-inline:1rem!important}'+
/* 注意：index 既有 [role=dialog][aria-label=登記經紀人資料] 規則含 display:flex!important，
     本段加上 dialog 語意後會觸發它使標題擠成直排；以下以更高特異性覆回 block（headless 實測） */
'.aef-reg-form[role="dialog"][aria-label="登記經紀人資料"]{display:block!important}'+
'.aef-reg-form>h2,.aef-reg-form>p{width:auto!important}'+
/* 活動橫幅：登記期間不壓住送出鍵；手機寬度撐滿、長文不再變圓形 */
'html.fx-register-open #astra-annual-banner{display:none!important}'+
'#astra-annual-banner{width:min(92vw,560px);box-sizing:border-box}'+
'@media (max-width:640px){#astra-annual-banner{border-radius:1.2rem!important}}'+
'input[aria-invalid="true"]{border-color:#ff8a7a!important;box-shadow:0 0 0 2px rgba(255,138,122,.45)!important}'+
'.aef-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 5.5rem);transform:translateX(-50%);'+
'z-index:2147483000;max-width:min(92vw,26rem);padding:.7rem 1.1rem;border-radius:999px;'+
'background:rgba(24,17,44,.94);border:1px solid rgba(214,209,232,.5);color:#f4f1ff;'+
'font-size:.9rem;font-weight:700;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45)}'+
'@media (prefers-reduced-motion:reduce){.aef-btn:active{transform:none}}';
document.head.appendChild(css);

function toast(msg){
  var old=document.getElementById('aef-toast');if(old)old.remove();
  var t=document.createElement('div');t.id='aef-toast';t.className='aef-toast';
  t.setAttribute('role','status');t.textContent=msg;document.body.appendChild(t);
  setTimeout(function(){if(t.parentNode)t.remove();},3200);
}
/* 入口列：模組未就緒不再無聲失效 */
if(window.AstraEntryFix){
  var origOpen=window.AstraEntryFix.open;
  window.AstraEntryFix.open=function(which){
    var r=origOpen(which);
    if(r===undefined)toast('這個功能還在準備中，請稍後再試一次。');
    return r;
  };
}

function regForm(){
  var btns=document.querySelectorAll('button');
  for(var i=0;i<btns.length;i++)
    if(/完成登記/.test(btns[i].textContent||''))return btns[i].closest('form')||btns[i].parentElement;
  return null;
}
var focusedOnce=false;
function enhance(){
  /* 觸控尺寸：設定齒輪與背景音鍵 */
  document.querySelectorAll('button.astra-gear-btn,button[aria-label^="背景音設定"]')
    .forEach(function(b){b.classList.add('aef-tap');});
  var form=regForm();if(!form)return;
  form.classList.add('aef-reg-form');
  if(form.getAttribute('role')!=='dialog'){
    form.setAttribute('role','dialog');form.setAttribute('aria-modal','true');
    form.setAttribute('aria-label','登記經紀人資料');
  }
  /* 桌面（精確指標）開啟即聚焦第一欄；觸控裝置不自動彈鍵盤 */
  if(!focusedOnce&&window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches){
    var first=form.querySelector('input');if(first){first.focus();focusedOnce=true;}
  }
}
/* Tab 圈定：登記彈窗開啟期間，焦點只在表單內循環 */
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Tab')return;
  var form=regForm();if(!form)return;
  var f=[].slice.call(form.querySelectorAll('input,button,a[href],[tabindex]'))
    .filter(function(e){return !e.disabled&&e.tabIndex>=0&&e.offsetParent!==null;});
  if(!f.length)return;
  var idx=f.indexOf(document.activeElement);
  ev.preventDefault();
  var next=ev.shiftKey?(idx<=0?f[f.length-1]:f[idx-1]):(idx<0||idx===f.length-1?f[0]:f[idx+1]);
  next.focus();
},true);
/* 驗證失敗：標記錯誤欄位、錯誤訊息關聯、焦點移至該欄 */
document.addEventListener('click',function(ev){
  var btn=ev.target.closest&&ev.target.closest('button');
  if(!btn||!/完成登記/.test(btn.textContent||''))return;
  setTimeout(function(){
    var form=regForm();if(!form)return;
    var alert=form.querySelector('[role="alert"]');
    var inputs=form.querySelectorAll('input');
    inputs.forEach(function(i){i.removeAttribute('aria-invalid');i.removeAttribute('aria-describedby');});
    if(!alert||!alert.textContent.trim())return;
    if(!alert.id)alert.id='aef-reg-error';
    var bad=/藝名/.test(alert.textContent)?inputs[1]:inputs[0];
    if(bad){bad.setAttribute('aria-invalid','true');bad.setAttribute('aria-describedby',alert.id);bad.focus();}
  },120);
},true);
document.addEventListener('input',function(ev){
  if(ev.target&&ev.target.removeAttribute)ev.target.removeAttribute('aria-invalid');
},true);
var q2=false;
new MutationObserver(function(){if(q2)return;q2=true;setTimeout(function(){q2=false;enhance();},250);})
  .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',enhance);
setTimeout(enhance,600);setTimeout(enhance,1800);
window.AstraUiFix={enhance:enhance,toast:toast,regForm:regForm};
})();
