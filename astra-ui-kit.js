/* Typography（2027-01-01 蓮定案A）：姓名宋體Bold40直排+代表色線+直排英文+序號；全文規範 goals/files/ASTRA-INK-Typography-Design-System.md。字型須真嵌入子集WOFF2並fonts.check驗證，不得只寫名稱回退黑體。 */
/* ASTRA:INK 紫金星象共用 UI 元件（2027-01-01 蓮素材包）
   _blank 原 PNG、文字程式渲染、原比例 contain 不拉伸。
   九宮格評估：panel/primary 兩端星芒裝飾不可切（README 亦註 panel 非 validated 9-slice），
   故固定寬高比等比縮放，不做 9-slice 拉伸。 */
/* 素材安全區規範（2027-01-01 蓮定案，全遊戲適用）：
   PNG 矩形邊界 != 文字可用範圍。依素材實際外框輪廓、星芒、角落裝飾、內部留白逐件定義內容安全區：
   1) 文字內距以裝飾最內緣為基準再加 >=8px 間距，不得貼框/壓星芒/壓角飾；
   2) 素材內建列裝飾（菱形/分隔線）須與對應文字列垂直置中對齊，欄位固定對齊；
   3) 右下/左下角飾區（星軌/星芒）內不放數值與提示，底部安全內距 >=26px（390基準）；
   4) 長文字自然換行（minmax(0,1fr)+overflow-wrap:anywhere），不得超出安全區、不得靠縮字塞框；
   5) 返回/關閉用共用 aui-circle-back/close 置於畫面角落，不疊在對話/資訊框上；
   6) 新頁面套素材前先量測裝飾範圍（alpha 輪廓+親眼截圖），在元件註解登記安全區數值。 */
(function(){
"use strict";
var A="assets/ui-astra/";
var css=[
":root{--aui-gold:#f6e3b4;--aui-gold2:#e8c87e;--aui-ink:#fff;--aui-muted:#d9c9f2;--aui-safe-gap:8px;--aui-safe-bottom:26px}",
".aui-btn{position:relative;z-index:0;display:inline-flex;align-items:center;justify-content:center;",
"border:0;background:transparent!important;box-shadow:none;cursor:pointer;padding:0;",
"color:var(--aui-gold);font-family:inherit;font-weight:500;letter-spacing:.08em;text-indent:.08em;",
"text-shadow:0 1px 3px rgba(0,0,0,.55);transition:filter .2s,transform .2s;-webkit-tap-highlight-color:transparent}",
".aui-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;",
"background:center/contain no-repeat}",
".aui-btn:hover{filter:brightness(1.12)}.aui-btn:active{transform:scale(.97)}",
".aui-btn:focus-visible{outline:1px solid var(--aui-gold2);outline-offset:3px}",
/* 主要：650x127 */
".aui-primary{width:min(260px,78vw);max-width:100%;aspect-ratio:650/127;font-size:16px}",
".aui-primary::before{background-image:url("+A+"primary_default_blank.png)}",
".aui-primary.aui-glow::before{background-image:url("+A+"primary_glow_blank.png)}",
".aui-primary.aui-muted::before{background-image:url("+A+"primary_muted_blank.png)}",
".aui-primary.aui-breathe{animation:aui-breathe 4.8s ease-in-out infinite}",
"@keyframes aui-breathe{0%,100%{filter:brightness(1)}50%{filter:brightness(1.13)}}",
/* 次要：依素材比例 */
".aui-secondary{height:44px;font-size:13px;color:var(--aui-ink)}",
".aui-secondary-back{width:102px;aspect-ratio:192/83}.aui-secondary-back::before{background-image:url("+A+"secondary_back_blank.png)}",
".aui-secondary-cancel{width:122px;aspect-ratio:230/83}.aui-secondary-cancel::before{background-image:url("+A+"secondary_cancel_blank.png)}",
".aui-secondary-detail{width:140px;aspect-ratio:265/84}.aui-secondary-detail::before{background-image:url("+A+"secondary_detail_blank.png)}",
/* 小型頁籤 */
".aui-tab{width:104px;aspect-ratio:222/87;font-size:12px;color:var(--aui-muted)}",
".aui-tab::before{background-image:url("+A+"tab_all_blank.png)}",
".aui-tab[aria-selected='true'],.aui-tab.aui-selected{color:var(--aui-gold)}",
".aui-tab[aria-selected='true']::before,.aui-tab.aui-selected::before{background-image:url("+A+"tab_selected_blank.png)}",
".aui-tab.aui-locked{color:#9a93ad}.aui-tab.aui-locked::before{background-image:url("+A+"tab_locked_blank.png)}",
/* 狀態 */
".aui-state{width:172px;aspect-ratio:332/96;font-size:13px}",
".aui-state::before{background-image:url("+A+"unselected_blank.png)}",
".aui-state.aui-selected{color:var(--aui-gold)}.aui-state.aui-selected::before{background-image:url("+A+"selected_blank.png)}",
".aui-state.aui-locked,.aui-btn:disabled{color:#9a93ad;cursor:default;filter:saturate(.35) brightness(.8)}",
".aui-state.aui-locked::before{background-image:url("+A+"locked_blank.png)}",
".aui-primary:disabled::before{background-image:url("+A+"locked_blank.png)}",
".aui-primary:disabled{animation:none}",
/* 圓形 */
".aui-circle{width:48px;height:48px;border:0;background:center/contain no-repeat;cursor:pointer;padding:0;",
"transition:filter .2s,transform .2s;-webkit-tap-highlight-color:transparent}",
".aui-circle:hover{filter:brightness(1.15)}.aui-circle:active{transform:scale(.95)}",
".aui-circle-back{background-image:url("+A+"circle_back.png)}",
".aui-circle-close{background-image:url("+A+"circle_close.png)}",
".aui-circle-home{background-image:url("+A+"circle_home.png)}",
".aui-circle-menu{background-image:url("+A+"circle_menu.png)}",
/* 裝飾/面板（固定比例，不九宮格拉伸） */
".aui-panel{position:relative;width:min(340px,90vw);aspect-ratio:668/150;",
"background:url("+A+"panel_blank.png) center/contain no-repeat}",
".aui-divider{display:block;width:200px;aspect-ratio:262/61;background:url("+A+"divider.png) center/contain no-repeat}",
".aui-decor{display:inline-block;background:center/contain no-repeat;pointer-events:none}",
".aui-decor-compass{width:56px;aspect-ratio:182/186;background-image:url("+A+"compass.png)}",
".aui-decor-moon{width:44px;aspect-ratio:133/180;background-image:url("+A+"moon.png)}",
".aui-decor-orbit{width:72px;aspect-ratio:236/186;background-image:url("+A+"orbit.png)}",
".aui-decor-galaxy{width:64px;aspect-ratio:218/194;background-image:url("+A+"galaxy.png)}",
".aui-decor-sparkles{width:44px;aspect-ratio:140/178;background-image:url("+A+"sparkles.png)}",
"@media (prefers-reduced-motion:reduce){.aui-primary.aui-breathe{animation:none}}"
].join("");
var s=document.createElement("style");s.id="astra-ui-kit";s.textContent=css;document.head.appendChild(s);

/* 全遊戲通用自動套用：依文字/aria 分類，特殊定案頁排除 */
var EXCLUDE="#astra-lock-modal,#astra-starmap,#astra-collect-orbit,#astra-daily-hud,#astra-login-visual,#astra-moments,nav[aria-label='主要分頁'],.film,.memory-film,#story-player,.rest-room,#loading,.astra-loading";
function classify(el){
 if(el.dataset.auiDone||el.closest(EXCLUDE))return;
 var t=(el.textContent||"").replace(/\s+/g,"").trim();
 var lab=el.getAttribute("aria-label")||"";
 if(!t&&/關閉/.test(lab)){el.classList.add("aui-circle","aui-circle-close");el.dataset.auiDone=1;return;}
 if(!t&&/返回/.test(lab)){el.classList.add("aui-circle","aui-circle-back");el.dataset.auiDone=1;return;}
 if(!t&&/首頁|主頁/.test(lab)){el.classList.add("aui-circle","aui-circle-home");el.dataset.auiDone=1;return;}
 if(!t&&/選單|菜單/.test(lab)){el.classList.add("aui-circle","aui-circle-menu");el.dataset.auiDone=1;return;}
 if(el.hasAttribute("aria-selected")||el.hasAttribute("aria-pressed")){
   el.classList.add("aui-btn","aui-tab");el.dataset.auiDone=1;return;}
 if(/^(確認|開始|繼續閱讀|繼續|購買|兌換)$/.test(t)){
   el.classList.add("aui-btn","aui-primary");el.dataset.auiDone=1;return;}
 if(/^(返回|取消|關閉|知道了|查看詳情|詳情)$/.test(t)){
   el.classList.add("aui-btn","aui-secondary",t==="查看詳情"||t==="詳情"?"aui-secondary-detail":t==="取消"?"aui-secondary-cancel":"aui-secondary-back");
   el.dataset.auiDone=1;return;}
}
function scan(){document.querySelectorAll("button").forEach(classify);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan);else scan();
var pend=false;
new MutationObserver(function(){if(pend)return;pend=true;setTimeout(function(){pend=false;scan();},300);})
 .observe(document.documentElement,{childList:true,subtree:true});
window.AstraUI={version:"20270101ay",assets:A,
 primary:function(t,cls){return '<button type="button" class="aui-btn aui-primary aui-breathe '+(cls||"")+'">'+t+"</button>";}};
})();
