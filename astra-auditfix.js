(function(){"use strict";
/* 2026-12-18 全站品質審查修復層（測試服）：
   1440 導航金條/黑幕、390/820 主頁底欄、鎖定彈窗、toast 遮擋、
   舊文案、390 橫幅與齒輪、設定/工作證對比、入口名實。
   只修顯示與攔截，不改存檔格式、數值、正史。 */
var css=document.createElement("style");css.id="astra-auditfix-css";
css.textContent=[
":root{--astra-nav-h:calc(3.95rem + env(safe-area-inset-bottom,0px))}",
/* ---- 1440：.ly-nav 原被 position:fixed+width:100% 撐滿全寬（金條），
        改回 nav 內的靜態直欄；按鈕只佔左欄寬 ---- */
"@media(min-width:1024px){",
" nav[aria-label='主要分頁'] .ly-nav{position:static!important;left:auto!important;top:auto!important;bottom:auto!important;width:100%!important;max-width:100%!important;height:100%!important;box-sizing:border-box}",
" nav[aria-label='主要分頁'] .ly-nav button{width:100%!important;max-width:100%!important;box-sizing:border-box}",
"}",
/* ---- 390/820（<1024）：主頁也顯示底欄，主頁內容讓出底欄高度 ---- */
"@media(max-width:1023px){",
" body.mh-open:not(.astra-immersive) nav[aria-label='主要分頁']{display:flex!important;position:fixed!important;left:0!important;right:0!important;top:auto!important;bottom:0!important;width:100%!important;max-width:46rem!important;margin-inline:auto!important;height:var(--astra-nav-h)!important;z-index:70!important;box-sizing:border-box}",
" body.mh-open:not(.astra-immersive) nav[aria-label='主要分頁'] .ly-nav{position:static!important;width:100%!important;height:100%!important;display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr))!important;align-items:center!important;box-sizing:border-box}",
" body.astra-immersive nav[aria-label='主要分頁']{display:none!important}",
" body.mh-open #astra-main-home{bottom:var(--astra-nav-h)!important}",
" body.mh-open>div:has(nav[aria-label='主要分頁']){position:relative!important;z-index:70!important;pointer-events:none!important}",
" body.mh-open nav[aria-label='主要分頁']{pointer-events:auto!important}",
" #astra-main-home{top:var(--astra-banner-h,28px)!important}",
"}",
/* ---- 390 橫幅單行＋頂欄齒輪不折行不溢出 ---- */
"#astra-test-banner{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis}",
"@media(max-width:480px){",
" #astra-test-banner{font-size:10px!important;padding:0 6.9rem 0 .55rem!important;letter-spacing:0!important}",
" #astra-test-account-btn{font-size:10px!important;padding:2px 7px!important;right:5px!important;max-width:6.6rem}",
" #astra-main-home .mh-wrap{width:100%!important;max-width:100%!important;box-sizing:border-box!important}",
" #astra-main-home .mh-topbar{display:flex!important;align-items:center!important;gap:.28rem!important;width:100%!important;max-width:100%!important;box-sizing:border-box!important;padding-inline:.55rem!important;overflow:hidden!important}",
" #astra-main-home .mh-topbar>*{min-width:0!important}",
" #astra-main-home .mh-logo,#astra-main-home .mh-titlebox{flex:0 1 auto!important;overflow:hidden!important;white-space:nowrap!important}",
" #astra-main-home .mh-capsule{flex:none!important;padding:.28rem .42rem!important;font-size:.78rem!important}",
" #astra-main-home .mh-shop-entry{flex:none!important;padding:.28rem .45rem!important}",
" #astra-main-home .mh-icon-btn{flex:none!important;width:2rem!important;height:2rem!important}",
" #astra-main-home .mh-gear svg{width:1.25rem!important;height:1.25rem!important;color:#f5efe4!important;stroke:#f5efe4!important;display:block}",
" #astra-main-home .mh-logo small,#astra-main-home .mh-wordmark small{display:none!important}",
" #astra-main-home .mh-capsule img{width:1rem!important;height:1rem!important}",
"}",
/* ---- toast：不擋點擊、不壓底欄、短停留 ---- */
"#sn-flow-toast,#astra-ach-toast,#astra-unlock-toast,#astra-lock-tip{pointer-events:none!important}",
"#sn-flow-toast{top:calc(var(--astra-banner-h,28px) + 10px)!important;bottom:auto!important;max-width:min(92vw,26rem)!important}",
"body:has(#sn-player-root) #sn-flow-toast{top:calc(84px + env(safe-area-inset-top,0px))!important}",
"#astra-ach-toast{top:calc(var(--astra-banner-h,28px) + 10px)!important}",
"#astra-lock-tip{bottom:calc(var(--astra-nav-h) + 12px)!important}",
/* 每日登入橫幅（React 靜態節點被紫銀樣式放大成浮卡）：主頁開啟時
   下移避開頁首貨幣欄/商城/設定，不遮頂部中央（2026-12-22 健康檢查） */
"body.mh-open div[class*='bg-[#2a2110]']{margin-top:9.75rem!important;pointer-events:auto!important;position:relative!important;z-index:120!important}",
"div[class*='bg-[#2a2110]']>p{margin-top:0!important}",
"div[class*='bg-[#2a2110]'] button[aria-label='關閉通知']{min-width:44px!important;min-height:44px!important;flex:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:1.15rem!important;line-height:1!important;pointer-events:auto!important}",
/* ---- 設定金色按鈕：深色字高對比、圓角收斂 ---- */
"#astra-settings .as-btn{background:linear-gradient(120deg,#e9dcc0,#c9a86a)!important;color:#241a05!important;border-radius:1rem!important}",
"#astra-settings .as-btn .as-txt,#astra-settings .as-btn b{color:#241a05!important}",
"#astra-settings .as-btn small{color:#5a4632!important;font-weight:700}",
"#astra-settings .as-btn svg{color:#5a4632!important;stroke:#5a4632!important}",
"#astra-settings .as-btn[data-ag='delete'],#astra-settings .as-btn.as-danger{color:#7a1020!important}",
"#astra-settings .as-btn[data-ag='delete'] small,#astra-settings .as-btn.as-danger small{color:#8a2432!important}",
/* ---- 工作證照片：深底金徽，不露白底空圖 ---- */
".ob-photo{background:radial-gradient(circle at 50% 35%,#3a2a6b,#17102c 75%)!important;border:1px solid rgba(201,168,106,.65)!important;border-radius:.8rem!important;overflow:hidden}",
".ob-photo img{width:100%!important;height:100%!important;object-fit:contain!important;background:transparent!important}",
/* ---- 主頁六宮格入口名牌（與底欄同名，名實相符） ---- */
".auditfix-entry-name{position:absolute;left:.45rem;bottom:.45rem;z-index:4;pointer-events:none;background:rgba(10,12,26,.88);border:1px solid rgba(201,168,106,.65);color:#f5efe4;font-size:.72rem;font-weight:900;letter-spacing:.14em;padding:.16rem .55rem;border-radius:999px}",
"#astra-main-home .mh-six .mh-entry{position:relative}",
/* ---- 鎖定彈窗 ---- */
"#astra-lock-modal{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:1rem;box-sizing:border-box;background:rgba(5,3,12,.72);backdrop-filter:blur(3px)}",
"#astra-lock-modal .alm-card{width:min(24rem,100%);background:linear-gradient(165deg,#241b45,#120e24);border:1px solid rgba(201,168,106,.7);border-radius:1.25rem;padding:1.4rem;color:#f4f1ff;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,.6)}",
"#astra-lock-modal h2{margin:.4rem 0 .5rem;font-size:1.15rem;color:#ffe9a8}",
"#astra-lock-modal p{margin:0 0 1.1rem;color:#d8d0f2;line-height:1.7;font-size:.92rem}",
"#astra-lock-modal .alm-row{display:flex;gap:.6rem}",
"#astra-lock-modal button{flex:1;padding:.8rem .6rem;border-radius:999px;font:inherit;font-weight:900;cursor:pointer}",
"#astra-lock-modal .alm-go{border:0;background:linear-gradient(120deg,#e9dcc0,#c9a86a);color:#241a05}",
"#astra-lock-modal .alm-close{background:rgba(246,227,180,.16)!important;border:1px solid rgba(246,227,180,.85)!important;color:#fff6e3!important}",
/* ---- 2026-12-19 版面修復A(b)：故事頁右緣截切 ----
   story-new 的 main 是 content-box：max-width:760px+padding 48px，
   視窗 768-807px 時總寬 808px 超出右緣，導覽與繼續閱讀列被切。
   統一 border-box＋寬度不超視窗；音樂鈕留安全邊距。 */
"body>main:has(#sn-nav){width:100%!important;max-width:760px!important;box-sizing:border-box!important;margin-inline:auto!important}",
"body>main:has(#sn-nav) section,#sn-top,#sn-nav,#sn-resume{box-sizing:border-box!important;max-width:100%!important}",
"#sn-nav a{box-sizing:border-box;max-width:100%}",
"#sn-resume{overflow-wrap:anywhere}",
"#sn-music-btn{right:max(14px,env(safe-area-inset-right,0px))!important;max-width:calc(100vw - 28px)!important;box-sizing:border-box!important}",
"main,header,#astra-main-home .mh-wrap{box-sizing:border-box}",
/* ---- 2026-12-19 版面修復A(c)：主頁故事篇章卡進度重疊 ----
   .mh-rename-main small（已讀 x/13・續第N章）與 batch3 的
   [data-mh-sub=story] 藥丸（續第N章）同位置疊字；有完整進度
   小字時藥丸只留螢幕閱讀器，畫面只顯示一份進度。 */
"#astra-main-home .mh-rename-main{box-sizing:border-box!important;padding-right:6%!important}",
"#astra-main-home .mh-rename-main small{max-width:92%;overflow:hidden;text-overflow:ellipsis}",
"#astra-main-home .mh-mainstory:has(.mh-rename-main small:not(:empty)) [data-mh-sub='story']{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:nowrap!important;border:0!important;background:transparent!important}",
"#astra-main-home .mh-mainstory [data-mh-sub='story']{max-width:85%!important;overflow:hidden;text-overflow:ellipsis}"
].join("\n");
document.head.appendChild(css);

/* ---- splash 黑幕：同 session 只播一次，回主頁不再黑屏擋操作 ---- */
try{
  var splash=document.getElementById("astra-login-splash");
  if(sessionStorage.getItem("astra-splash-seen")==="1"){
    if(splash)splash.remove();
  }else{
    sessionStorage.setItem("astra-splash-seen","1");
    if(splash){
      splash.addEventListener("click",function(){
        splash.style.pointerEvents="none";});
      setTimeout(function(){splash.style.transition="opacity .3s ease";
        splash.style.opacity="0";splash.style.pointerEvents="none";},1300);
      setTimeout(function(){if(splash.parentNode)splash.remove();},1700);
    }
  }
}catch(e){}

/* ---- 解鎖判定（含新版主線 ch01；舊判定漏新版進度） ---- */
function readJSON(k){try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}}
function playerName(){
  var s=readJSON("astra-ink-share-save-v1");
  return s&&s.player?String(s.player.name||""):"";
}
function callName(){
  var s=readJSON("astra-ink-share-save-v1");
  var p=s&&s.player?s.player:{};
  return String(p.preferredNickname||p.name||"經紀人").replace(/^顧/,"")||"經紀人";
}
function ch1Done(){
  var fo=readJSON("astra-first-orbit-v1");
  if(fo&&fo.read&&fo.read.ch1)return true;
  var s=readJSON("astra-ink-share-save-v1");
  if(s&&s.story&&((Number(s.story.chapter)||1)>1||
     (Number(s.story.unlocked)||1)>1||s.story.completed))return true;
  var keys=["astra-storynew-progress-v1","astra-story-progress-v1"];
  for(var i=0;i<keys.length;i++){
    var p=readJSON(keys[i]);
    var read=p&&(p.read||p.chapters||p.done);
    if(Array.isArray(read)&&read.indexOf("ch01")>=0)return true;
    if(p&&p.ch01&&(p.ch01.read||p.ch01.done))return true;
  }
  if(window.AstraStoryProgress){
    try{var v=AstraStoryProgress.legacyView(localStorage);
      if(v&&Array.isArray(v.read)&&v.read.indexOf("ch01")>=0)return true;
    }catch(e){}
  }
  return false;
}
function isLocked(){return !!playerName()&&!ch1Done();}

/* ---- 鎖定彈窗：底欄與主頁入口一律攔截，背景不可操作 ---- */
var LOCK_CATS={interact:"探索",chat:"訊息",gacha:"抽卡",missions:"行程",collect:"收藏"};
var LOCK_MH={map:"探索",chat:"訊息",gacha:"抽卡",missions:"行程",collect:"收藏"};
var lastFocus=null;
function closeLockModal(){
  var m=document.getElementById("astra-lock-modal");
  if(m)m.remove();
  document.removeEventListener("keydown",lockKeys,true);
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
function lockKeys(e){
  var m=document.getElementById("astra-lock-modal");
  if(!m)return;
  if(e.key==="Escape"){e.preventDefault();return;} /* 蓮定案：鎖定彈窗不可關，只能去讀主線 */
  if(e.key==="Tab"){
    var btns=m.querySelectorAll("button");
    if(!btns.length)return;
    var first=btns[0],last=btns[btns.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  /* 彈窗開啟時擋掉 Alt+數字等全域快捷鍵，避免繞過鎖定 */
  if(e.altKey)e.preventDefault();
}
function openLockModal(name){
  closeLockModal();
  lastFocus=document.activeElement;
  var m=document.createElement("div");
  m.id="astra-lock-modal";m.setAttribute("role","dialog");
  m.setAttribute("aria-modal","true");
  m.setAttribute("aria-label",(name||"這個地方")+"完成第一章後開放");
  m.innerHTML='<div class="alm-card"><img aria-hidden="true" src="assets/ui-astra/locked_blank.png" alt="" style="width:52px;height:52px;object-fit:contain;background:none!important">'+
    "<h2>完成第一章後開放</h2>"+
    "<p>「"+(name||"這個地方")+"」還沒打開。先去故事頁把第一章讀完，再回來看看。</p>"+
    /* 2027-01-01 蓮定案：「知道了」跳回主畫面，「去讀主線」直接跳目前章節 */
    '<div class="alm-row"><button type="button" class="alm-close">知道了</button>'+
    '<button type="button" class="alm-go">去讀主線</button></div></div>';
  document.body.appendChild(m);
  m.querySelector(".alm-close").addEventListener("click",function(){
    location.href="index.html";
  });
  m.querySelector(".alm-go").addEventListener("click",function(){
    var read=[];
    try{var p=readJSON("astra-storynew-progress-v1");
      if(p&&Array.isArray(p.read))read=p.read;}catch(e){}
    try{if(window.AstraStoryProgress){var v=window.AstraStoryProgress.legacyView(localStorage);
      if(v&&Array.isArray(v.read)&&v.read.length)read=v.read;}}catch(e){}
    var cur="ch12";
    for(var i=0;i<=12;i++){var id="ch"+(i<10?"0":"")+i;
      if(read.indexOf(id)<0){cur=id;break;}}
    location.href="story-new.html?v=20261228ah#"+cur;
  });
  document.addEventListener("keydown",lockKeys,true);
  m.querySelector(".alm-go").focus();
}
document.addEventListener("click",function(e){
  if(!isLocked())return;
  if(e.target.closest&&e.target.closest("#astra-lock-modal"))return;
  var navBtn=e.target.closest?e.target.closest(".ly-nav button[data-cat]"):null;
  if(navBtn&&LOCK_CATS[navBtn.dataset.cat]){
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    openLockModal(LOCK_CATS[navBtn.dataset.cat]);return;
  }
  var mh=e.target.closest?e.target.closest("#astra-main-home [data-mh]"):null;
  if(mh&&LOCK_MH[mh.dataset.mh]){
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    openLockModal(LOCK_MH[mh.dataset.mh]);return;
  }
  /* 主頁其他卡片（無 data-mh）同樣攔截，避免抽卡等繞過鎖定 */
  var btn=e.target.closest?e.target.closest("button,a,[role='button']"):null;
  if(btn){
    var bt=((btn.getAttribute("aria-label")||"")+" "+(btn.textContent||"")).trim();
    var names=["探索","訊息","抽卡","行程","收藏"];
    for(var i=0;i<names.length;i++){
      if(bt.indexOf(names[i])===0||bt.indexOf(names[i]+" ")>=0&&bt.indexOf("完成第一章")>=0){
        e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
        openLockModal(names[i]);return;
      }
    }
  }
},true);
document.addEventListener("keydown",function(e){
  if(!isLocked()||!e.altKey)return;
  var map={"2":"探索","3":"訊息","5":"抽卡","6":"行程","7":"收藏"};
  if(map[e.key]){e.preventDefault();e.stopPropagation();openLockModal(map[e.key]);}
},true);

/* ---- 舊文案與入口名實（只改玩家可見文字節點） ---- */
var TEXT_MAP=[
  ["章節檢測報告","章節目錄"],
  ["逐章字數與 85 分檢測結果","主線章節與閱讀進度"],
  ["檢測報告","章節目錄"],
  ["企劃助理","經紀人"],
  ["新任企劃","經紀人"],
  ["新人入職任務","經紀人任務"],["入職任務","經紀人任務"],["三新版主線","新版主線"],
  ["新人入職指南","經紀人指南"],
  ["重看新人教學","重看經紀人教學"],
  ["新人工作證","經紀人工作證"],
  ["希望被叫的稱呼","經紀人藝名"],
  ["希望被叫","經紀人藝名"],
  ["STAFF GUIDE 四步介紹","經紀人指南・四步介紹"],
  ["舊版主線完成獎勵補發","主線獎勵補發"],
  ["點燃黑夜，寫下星軌。We are ASTRA:INK！","ASTRA:INK"],
  ["點燃黑夜，寫下星軌。大家好，我們是 ASTRA:INK！","大家好，我們是 ASTRA:INK。"],
  ["ORBIT 同行，星光不墜！",""],
  ["Chapter 01 — 《星光尚未抵達》・開始","主線・序章開始"],
  ["Chapter 01 — 《星光尚未抵達》","主線・序章"],
  ["下一步：序章","依進度接著讀"],
  ["番外・VOL.01","特別活動・番外"],
  ["主線進度：第","先前的篇章（封存）：第"],
  ["繼續主線：第","繼續先前的篇章：第"],
  ["主線第 ","先前的篇章（封存）第 "],
  ["回報問題・BUG","回報問題"]
];
var NAME_MAP={VIREN:"陸燼",SILAS:"白予澈",NOVA:"夏曜安",NOIR:"沈律衡"};
function fixTextNode(t){
  var v=t.nodeValue;
  if(!v||!v.trim())return;
  var orig=v;
  for(var i=0;i<TEXT_MAP.length;i++)
    if(v.indexOf(TEXT_MAP[i][0])>=0)v=v.split(TEXT_MAP[i][0]).join(TEXT_MAP[i][1]);
  v=v.replace(/\b(VIREN|SILAS|NOVA|NOIR)\b/g,function(m){return NAME_MAP[m];});
  if(v.indexOf("{name}")>=0)v=v.split("{name}").join(callName());
  if(v.indexOf("{名字}")>=0)v=v.split("{名字}").join(callName());
  if(v.indexOf("{藝名}")>=0)v=v.split("{藝名}").join(callName());
  if(v!==orig)t.nodeValue=v;
}
var ENTRY_NAMES={chat:"訊息",music:"音樂",gacha:"抽卡",map:"探索",collect:"收藏",missions:"行程"};
var emblem="data:image/svg+xml;utf8,"+encodeURIComponent(
 '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">'+
 '<rect width="96" height="96" fill="#17102c"/>'+
 '<ellipse cx="48" cy="48" rx="36" ry="15" fill="none" stroke="#c9a86a" stroke-width="2" transform="rotate(-18 48 48)"/>'+
 '<path fill="#e9dcc0" d="M48 22l4.5 12.5L65 36l-10 8.5 3 13L48 50l-10 7.5 3-13-10-8.5 12.5-1.5z"/></svg>');
function scan(){
  try{
    var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{
      acceptNode:function(n){
        var p=n.parentElement;
        if(!p)return NodeFilter.FILTER_REJECT;
        var tag=p.tagName;
        if(tag==="SCRIPT"||tag==="STYLE"||tag==="TEXTAREA"||tag==="INPUT")
          return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }});
    var nodes=[],n;
    while((n=walker.nextNode()))nodes.push(n);
    nodes.forEach(fixTextNode);
    /* 工作證白底圖換深底金徽 */
    document.querySelectorAll(".ob-photo img").forEach(function(img){
      if(img.dataset.auditfix)return;
      img.dataset.auditfix="1";img.src=emblem;img.alt="";
    });
    /* 六宮格名牌＋aria 名實 */
    document.querySelectorAll("#astra-main-home .mh-six [data-mh]").forEach(function(el){
      var name=ENTRY_NAMES[el.dataset.mh];
      if(!name)return;
      if(!el.querySelector(".auditfix-entry-name")){
        var s=document.createElement("span");
        s.className="auditfix-entry-name";s.textContent=name;
        s.setAttribute("aria-hidden","true");el.appendChild(s);
      }
      var label=el.getAttribute("aria-label")||"";
      if(label&&label.indexOf(name)!==0)
        el.setAttribute("aria-label",name+"・"+label);
    });
    /* 故事大卡已讀計數由 astra-storynew-flow fixLabels 單一權威
       同步（讀統一進度）；本模組不再寫 sub，避免三方 MutationObserver
       輪流覆寫造成計數閃爍（C線實測 0/13↔2/13）。 */
    /* 主頁開啟時底欄選中態同步到「主頁」 */
    if(document.body.classList.contains("mh-open")){
      document.querySelectorAll(".ly-nav button[data-cat]").forEach(function(b){
        var on=b.dataset.cat==="main";
        if(b.getAttribute("aria-pressed")!==String(on))
          b.setAttribute("aria-pressed",String(on));
        b.classList.toggle("ly-on",on);
      });
    }
    /* 每日登入通知關閉鈕：✕(U+2715) 易缺字，改 ×(U+00D7)；
       觸控尺寸與 pointer-events 由上方 CSS 保證可點。 */
    document.querySelectorAll(
      "div[class*='bg-[#2a2110]'] button[aria-label='關閉通知']")
      .forEach(function(b){
        if((b.textContent||"").trim()==="✕")b.textContent="×";
      });
    /* 長群名以…截斷時，title 補全名供懸停/長按查看（2026-12-22 健康檢查） */
    document.querySelectorAll("#astra-chat .ac-name").forEach(function(el){
      var t=(el.textContent||"").trim();
      if(t&&el.title!==t)el.title=t;
    });
    var journey=document.querySelector('#astra-main-home [data-aef="journey"]');
    if(journey&&!journey.getAttribute("aria-label"))
      journey.setAttribute("aria-label","開啟完整體驗旅程，依主線進度接著下一步");
    /* 名字／藝名欄位備註（欄位後方小字） */
    document.querySelectorAll('input[placeholder="請輸入名字"],input[placeholder="請輸入藝名"]').forEach(function(inp){
      var host=inp.closest("label")||inp;
      var nxt=host.nextElementSibling;
      if(nxt&&nxt.classList&&nxt.classList.contains("astra-field-note"))return;
      var note=document.createElement("span");
      note.className="astra-field-note";
      note.textContent=inp.placeholder==="請輸入名字"
        ?"此欄僅限中文 1–2 字":"中英 1–12 字";
      note.style.cssText="display:block;margin:.3rem .2rem 0;font-size:.78rem;font-weight:700;color:rgba(245,239,228,.62);text-align:left";
      if(host.parentNode)host.parentNode.insertBefore(note,host.nextSibling);
    });
  }catch(e){}
}
var q=false;
new MutationObserver(function(){
  if(q)return;q=true;
  setTimeout(function(){q=false;scan();},400);
}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",scan);
setTimeout(scan,800);setTimeout(scan,2200);

/* ---- 取名防呆：名字只留1-2中文字（貼上全名自動去顧）、藝名中英1-12 ---- */
/* 藝名允許中文與英文字母（全形英文自動轉半形）；組字中不攔截，避免 iOS 中文鍵盤打英文被清掉 */
/* 統一規則（與 index.html 五處表單同一 regex）：名字 /^[\p{Script=Han}]{1,2}$/u、
   藝名 /^[\p{Script=Han}A-Za-z]{1,12}$/u。過濾字集同為 Script=Han，
   含擴充A（U+3400–U+4DBF）等所有漢字，不再用較窄的 \u4e00-\u9fff 範圍，
   避免合法名字在某表單被擋、另一表單通過。 */
var ASTRA_NAME_RE=/^[\p{Script=Han}]{1,2}$/u;
var ASTRA_STAGE_RE=/^[\p{Script=Han}A-Za-z]{1,12}$/u;
/* 截斷不再靜默：名字超過2字/藝名超過12字被自動移除時，短暫提示玩家 */
var nameHintTimer=null;
function showNameHint(msg){
  try{
    var hint=document.getElementById("astra-name-hint");
    if(!hint){
      hint=document.createElement("div");hint.id="astra-name-hint";
      hint.setAttribute("role","status");
      hint.style.cssText="position:fixed;left:50%;transform:translateX(-50%);"+
        "bottom:calc(5.5rem + env(safe-area-inset-bottom,0px));z-index:100002;"+
        "max-width:min(92vw,26rem);padding:.55rem .9rem;border-radius:999px;"+
        "border:1px solid rgba(201,168,106,.65);background:rgba(10,12,26,.94);"+
        "color:#f5efe4;font-size:.85rem;line-height:1.5;text-align:center;"+
        "pointer-events:none;box-shadow:0 10px 28px rgba(0,0,0,.45)";
      document.body.appendChild(hint);
    }
    hint.textContent=msg;hint.style.display="block";
    if(nameHintTimer)clearTimeout(nameHintTimer);
    nameHintTimer=setTimeout(function(){hint.style.display="none";},2600);
  }catch(err){}
}
function cleanNameInput(e){
  if(e.isComposing)return;
  var el=e.target;
  if(!el||el.tagName!=="INPUT")return;
  var ph=el.getAttribute("placeholder")||"";
  var label=el.getAttribute("aria-label")||"";
  var v=el.value||"",nv=v;
  var isStage=ph.indexOf("藝名")>=0||label.indexOf("藝名")>=0||
    el.getAttribute("data-anf")==="preferred"||el.id==="au-stage";
  var isName=!isStage&&(ph.indexOf("請輸入名字")>=0||label.indexOf("經紀人姓名")>=0||
    el.getAttribute("data-anf")==="name"||el.id==="au-name");
  if(isName){
    nv=v.replace(/[^\p{Script=Han}]/gu,"");
    if(Array.from(nv).length>1&&nv.charAt(0)==="顧")nv=nv.slice(1);
    if(Array.from(nv).length>2)
      showNameHint("名字只能填 1–2 個中文字，多出的字已自動移除。");
    nv=Array.from(nv).slice(0,2).join("");
  }else if(isStage){
    nv=v.replace(/[\uff21-\uff3a\uff41-\uff5a]/g,function(c){
      return String.fromCharCode(c.charCodeAt(0)-0xfee0);});
    nv=nv.replace(/[^\p{Script=Han}A-Za-z]/gu,"");
    if(Array.from(nv).length>12)
      showNameHint("藝名只能填中英 1–12 字，多出的字已自動移除。");
    nv=Array.from(nv).slice(0,12).join("");
  }else return;
  if(nv!==v){
    var pos=Math.max(0,(el.selectionStart||nv.length)-(v.length-nv.length));
    var setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value");
    if(setter&&setter.set)setter.set.call(el,nv);else el.value=nv;
    try{el.setSelectionRange(pos,pos);}catch(err){}
    el.dispatchEvent(new Event("input",{bubbles:true}));
  }
}
document.addEventListener("input",cleanNameInput,true);
document.addEventListener("compositionend",cleanNameInput,true);
/* ---- 抽卡保底明示：機率/十連/50抽/跨池繼承/古風例外，常駐可見 ---- */
function pityNote(){
  var g=document.querySelector(".pg-gacha");
  if(!g||document.getElementById("astra-pity-note"))return;
  var d=document.createElement("div");
  d.id="astra-pity-note";d.setAttribute("role","note");
  d.style.cssText="margin:.6rem 0;padding:.7rem .9rem;border:1px solid rgba(201,168,106,.65);border-radius:1rem;background:rgba(10,12,26,.88);color:#f5efe4;font-size:.86rem;line-height:1.7";
  d.textContent="機率與保底：SSR 3%・SR 17%・R 80%（古風池《月下江湖》無 R 卡，為 SSR 3%・SR 97%）；十連保底至少 1 張 SR 以上；累計 50 抽未出 SSR，第 50 抽保底 SSR，出 SSR 後保底計數歸零；保底計數跨卡池繼承、不因換池重置。單抽 100 星墨、十連 1000 星墨，餘額不足不能抽。";
  var anchor=g.querySelector('[aria-label="星墨與保底進度"]');
  if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(d,anchor.nextSibling);
  else g.insertBefore(d,g.firstChild);
}
var pityQ=false;
new MutationObserver(function(){if(pityQ)return;pityQ=true;setTimeout(function(){pityQ=false;pityNote();},350);})
  .observe(document.documentElement,{childList:true,subtree:true});
setTimeout(pityNote,900);

/* ---- 中低問題修復（2026-12-18）：登記雙層／十連提示／邀約劇透／帳本跨分頁 ----
   全部只做顯示去重、提示與帳本合併，不改數值、不改存檔格式；
   玩家文字不寫觸發條件與開發用語（抽卡機率揭露保留在上方保底說明）。 */
var SAVE_KEY="astra-ink-share-save-v1";

/* 1) 登記覆層晚到雙層閃爍：開場已有內嵌登記表單時，主畫面的登記
      彈窗不要再疊上來；開場表單離開後彈窗自動恢復，永遠只留一層。
      MutationObserver 回呼在繪製前執行，晚到的彈窗不會閃一幀。 */
function dedupeRegistration(){
  try{
    var modal=document.querySelector(
      '[role="dialog"][aria-label="登記經紀人資料"]');
    if(!modal)return;
    var gate=false;
    document.querySelectorAll('input[placeholder="請輸入名字"]')
      .forEach(function(inp){
        if(gate||(inp.closest&&inp.closest('[role="dialog"]')))return;
        var el=inp;
        for(var i=0;i<4&&el;i++,el=el.parentElement){
          var tx=el.textContent||"";
          if(tx.length<400&&tx.indexOf("登記經紀人資料")>=0){
            gate=true;break;
          }
        }
      });
    if(gate){
      if(modal.style.display!=="none"){
        modal.dataset.auditfixRegHidden="1";modal.style.display="none";
      }
    }else if(modal.dataset.auditfixRegHidden){
      delete modal.dataset.auditfixRegHidden;modal.style.display="";
    }
  }catch(e){}
}

/* 2) 十連（與單抽）餘額不足無提示：按鈕 disabled 點了沒反應，
      改在按鈕下方常駐一行還差多少、去哪裡攢，餘額夠了自動消失。 */
function gachaHintText(bal){
  if(bal==null||!isFinite(bal)||bal>=1000)return "";
  if(bal>=100)return "星墨還差 "+(1000-bal)+
    " 才能十連抽。可以先單抽，或去行程領任務星墨、讀主線慢慢攢。";
  return "星墨還差 "+(100-bal)+
    " 才能單抽（十連抽需要 1000）。去行程領任務星墨，或讀主線慢慢攢。";
}
function gachaHint(){
  try{
    var btns=document.querySelectorAll("button.gacha-bigbtn");
    if(!btns.length)return;
    var ten=null;
    btns.forEach(function(b){
      if(/十連/.test((b.getAttribute("aria-label")||"")+" "+
        (b.textContent||"")))ten=b; /* 取最後一顆：結果覆層的再十連優先 */
    });
    if(!ten||!ten.parentElement||!ten.parentElement.parentNode)return;
    var s=readJSON(SAVE_KEY);
    var bal=s&&s.gacha?Number(s.gacha.starInk):null;
    var txt=gachaHintText(bal);
    var note=document.getElementById("astra-gacha-ink-hint");
    if(!txt){if(note)note.remove();return;}
    var grid=ten.parentElement;
    if(!note){
      note=document.createElement("p");
      note.id="astra-gacha-ink-hint";note.setAttribute("role","status");
      note.style.cssText="margin:.55rem 0 0;padding:.6rem .85rem;"+
        "border:1px solid rgba(245,192,78,.55);border-radius:1rem;"+
        "background:rgba(36,26,5,.88);color:#ffd98a;font-size:.86rem;"+
        "font-weight:700;line-height:1.65;text-align:center";
    }
    if(note.parentNode!==grid.parentNode||note.previousSibling!==grid)
      grid.parentNode.insertBefore(note,grid.nextSibling);
    if(note.textContent!==txt)note.textContent=txt;
    if(ten.getAttribute("aria-describedby")!=="astra-gacha-ink-hint")
      ten.setAttribute("aria-describedby","astra-gacha-ink-hint");
  }catch(e){}
}

/* 3) 未解鎖邀約可見（劇透）：經紀面板原本把邀約名稱、成員、台詞
      全顯示出來，只擋點擊。未送到的邀約整格換成不透露內容的占位，
      不寫章節與條件；面板重繪後由 observer 在繪製前重新遮罩。 */
var OFFER_UNLOCK={"night-lu-bai":2,"mag-xia":3,"variety-all":5};
function readSections(){
  try{
    if(window.AstraStoryProgress){
      var v=AstraStoryProgress.legacyView(localStorage);
      if(v&&Array.isArray(v.read))return v.read;
    }
  }catch(e){}
  var p=readJSON("astra-storynew-progress-v1");
  return p&&Array.isArray(p.read)?p.read:[];
}
function offerLocked(id,read){
  var need=OFFER_UNLOCK[id];
  if(!need)return false;
  return (read||[]).indexOf("ch"+(need<10?"0":"")+need)<0;
}
function maskLockedOffers(){
  try{
    var panel=document.getElementById("amg-panel");
    if(!panel)return;
    var read=readSections();
    panel.querySelectorAll("[data-offer]").forEach(function(btn){
      if(!offerLocked(btn.dataset.offer,read))return;
      var box=btn.closest?btn.closest(".amg-box"):null;
      if(!box||box.dataset.auditfixMasked)return;
      box.dataset.auditfixMasked="1";
      box.innerHTML='<h4 style="margin:0 0 6px">尚未送到的邀約</h4>'+
        '<p class="amg-muted">這份工作還在路上。等你們再往前走一點，'+
        '邀約就會送到工作台。</p>';
    });
  }catch(e){}
}

/* 4) 星墨帳本跨分頁不一致：主存檔是整包覆寫，舊分頁寫回會蓋掉
      另一分頁剛入帳／扣款的帳目。寫入主存檔前先把已存檔裡有、
      這份沒有的帳目併回來（同玩家、非重置才併），id 碰撞重編，
      餘額鏈重算，星墨餘額跟著帳本走，兩邊看到同一本帳。 */
function ledgerKey(e){
  return [e&&e.id,e&&e.delta,e&&e.source,e&&e.createdAt].join("|");
}
function mergeLedgerSave(incoming,stored){
  if(!incoming||!stored||typeof incoming!=="object"||
     typeof stored!=="object")return incoming;
  var inName=incoming.player&&incoming.player.name;
  var stName=stored.player&&stored.player.name;
  if(!inName||inName!==stName)return incoming; /* 重置／換玩家不併 */
  if(!Array.isArray(incoming.ledger)||!incoming.ledger.length||
     !Array.isArray(stored.ledger)||!stored.ledger.length)
    return incoming; /* 刻意清空帳本不復活 */
  var have={};
  incoming.ledger.forEach(function(e){if(e)have[ledgerKey(e)]=1;});
  var missing=stored.ledger.filter(function(e){
    return e&&!have[ledgerKey(e)];});
  if(incoming.gacha&&stored.gacha&&Array.isArray(stored.gacha.claims)){
    if(!Array.isArray(incoming.gacha.claims))incoming.gacha.claims=[];
    stored.gacha.claims.forEach(function(c){
      if(incoming.gacha.claims.indexOf(c)<0)incoming.gacha.claims.push(c);});
  }
  if(!missing.length)return incoming;
  var merged=incoming.ledger.concat(missing);
  merged.sort(function(a,b){
    var ta=Date.parse(a&&a.createdAt||"")||0;
    var tb=Date.parse(b&&b.createdAt||"")||0;
    if(ta!==tb)return ta-tb;
    return (Number(a&&a.id)||0)-(Number(b&&b.id)||0);
  });
  var seen={},maxId=0;
  merged.forEach(function(e){
    maxId=Math.max(maxId,Number(e&&e.id)||0);});
  merged.forEach(function(e){
    var id=Number(e.id)||0;
    if(seen[id])e.id=++maxId;
    seen[e.id]=1;
  });
  var bal=(Number(merged[0].balanceAfter)||0)-
    (Number(merged[0].delta)||0);
  merged.forEach(function(e){
    bal+=Number(e.delta)||0;e.balanceAfter=bal;});
  incoming.ledger=merged;
  if(incoming.gacha&&typeof incoming.gacha==="object")
    incoming.gacha.starInk=bal;
  incoming.nextLedgerId=Math.max(Number(incoming.nextLedgerId)||0,
    maxId+1);
  return incoming;
}
try{
  if(window.Storage&&Storage.prototype&&
     !Storage.prototype.__astraLedgerMerge){
    var origSetItem=Storage.prototype.setItem;
    Storage.prototype.__astraLedgerMerge=1;
    Storage.prototype.setItem=function(k,v){
      if(k===SAVE_KEY&&typeof v==="string"&&
         v.indexOf('"ledger"')>=0){
        try{
          var storedRaw=this.getItem(k);
          if(storedRaw&&storedRaw!==v&&
             storedRaw.indexOf('"ledger"')>=0){
            var inc=JSON.parse(v),sto=JSON.parse(storedRaw);
            var before=inc&&Array.isArray(inc.ledger)?
              inc.ledger.length:-1;
            mergeLedgerSave(inc,sto);
            if(inc&&Array.isArray(inc.ledger)&&
               inc.ledger.length!==before)v=JSON.stringify(inc);
          }
        }catch(e){/* 合併失敗照原樣寫入，不擋存檔 */}
      }
      return origSetItem.call(this,k,v);
    };
  }
}catch(e){}

/* 即時修復巡檢：DOM 一變就在繪製前處理（登記去重／邀約遮罩／
   十連提示），三者都冪等，不會因自己的修改無限觸發。 */
function midlowFix(){dedupeRegistration();maskLockedOffers();gachaHint();}
try{
  new MutationObserver(midlowFix)
    .observe(document.documentElement,{childList:true,subtree:true});
}catch(e){}
document.addEventListener("DOMContentLoaded",midlowFix);
setTimeout(midlowFix,300);setTimeout(midlowFix,1200);
/* 另一分頁改了存檔／進度：本分頁的提示與遮罩立刻跟上新帳目 */
window.addEventListener("storage",function(e){
  if(e.key===SAVE_KEY||e.key==="astra-storynew-progress-v1"||
     e.key==="astra-story-progress-v2")midlowFix();
});

window.AstraAuditFix={scan:scan,ch1Done:ch1Done,isLocked:isLocked,
  openLockModal:openLockModal,closeLockModal:closeLockModal,
  dedupeRegistration:dedupeRegistration,gachaHint:gachaHint,
  gachaHintText:gachaHintText,maskLockedOffers:maskLockedOffers,
  offerLocked:offerLocked,mergeLedgerSave:mergeLedgerSave,
  cleanNameInput:cleanNameInput,nameRe:ASTRA_NAME_RE,stageRe:ASTRA_STAGE_RE};
})();
