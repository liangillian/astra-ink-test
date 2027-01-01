/* ASTRA:INK 美術必修＋回歸修正層 2027-01-01 夜（bd）
   只修呈現/載入時序/遮擋；不改玩法、數值、劇情、存檔、後端。
   鎖定畫面（星圖定案/舞蹈練習/登入主視覺/主頁 final-a）不重設計，
   星圖只修層級（底導覽可達）。已刪小遊戲與八舊入口不加回。 */
(function () {
  "use strict";
  if (window.__astraFix20270101Night) return;
  window.__astraFix20270101Night = "20270101bd";

  var css = [
    /* 鍵盤提示：手機/平板不出現（觸控裝置無鍵盤），桌面縮小靠右不遮內容 */
    "@media (max-width:1023px){#kb-hint,#kb-panel{display:none!important}}",
    "@media (min-width:1024px){#kb-hint{max-width:19rem!important;font-size:11px!important;padding:.4rem .7rem!important;opacity:.88}}",
    /* 訊息：頭像與模式圖首開即顯示（eager 由 JS 設），框減重、臉放大 */
    ".ac-avatar{object-fit:cover!important;object-position:center 18%!important;background:#241a45!important}",
    ".ac-tab-btn img,.ac-memory-btn img{object-fit:contain!important;background:transparent!important}",
    ".ac-tab-btn,.ac-memory-btn{background:rgba(24,17,48,.85)!important}",
    /* 私聊：角色場景淡背景（JS 依對話對象注入 --ac-chat-bg），泡泡不再純黑灰 */
    ".ac-thread,.ac-chat-body,.ac-messages{background:linear-gradient(180deg,rgba(10,7,20,.72),rgba(10,7,20,.88)),var(--ac-chat-bg,none) center/cover no-repeat #14102a!important}",
    ".ac-bubble,.ac-msg .bubble{background:rgba(42,32,74,.88)!important;color:#f4efff!important;border:1px solid rgba(196,167,255,.35)!important}",
    ".ac-bubble.mine,.ac-msg.mine .bubble{background:linear-gradient(135deg,rgba(122,92,214,.9),rgba(72,50,140,.9))!important}",
    /* 收藏：COLLECTION 疊字移除、星軌紀行空框給圖、底部照片不裁臉 */
    ".ly-sheet.pg-collect .pg-collect-hero h2::after{content:none!important}",
    ".pg-collect-hero img{object-position:center 18%!important}",
    ".ly-sheet-wrap .ly-item img,.ly-sheet-wrap .mgx-hub-card img{object-position:center 22%!important}",
    "@media (min-width:1024px){.ly-sheet-wrap .ly-items{padding-bottom:6rem!important}}",
    /* 行程 pill：不折行、不被切、1280 不拉滿 */
    ".pg-missions button{white-space:nowrap!important}",
    ".pg-missions .aui-tab{width:auto!important;min-width:6.5rem;padding-inline:1rem!important;overflow:visible!important}",
    "@media (min-width:1024px){.pg-missions{max-width:56rem!important;margin-inline:auto!important}.pg-missions .pg-claimall{max-width:34rem!important}}",
    /* 朋友圈/ARK sheet：820/1280 置中滿版不露底層 */
    ".mom-sheet{margin-inline:auto!important}",
    "@media (min-width:761px){.mom-sheet{max-width:56rem!important;box-shadow:0 0 0 100vmax rgba(8,5,18,.96)!important}}",
    ".ly-sheet-wrap.open .ly-sheet{left:0!important;right:0!important}",
    /* 音樂：封面感，首屏預設曲目由 JS 填；封面圖放大 */
    ".pg-music img,.music-cover img{object-fit:cover!important;object-position:center 20%!important}",
    /* 抽卡：大卡文字不半切、卡面不黑 */
    ".gacha-hero-img{object-fit:cover!important;object-position:center 16%!important;background:#1d1430!important}",
    ".gacha-thumb{object-fit:cover!important;object-position:center 14%!important;background:#241a45!important}",
    ".pg-gacha{padding-bottom:7rem!important}",
    /* 星圖 overlay 不蓋底導覽（定案構圖不動，只留導覽高） */
    "@media (max-width:1023px){html body #astra-starmap#astra-starmap#astra-starmap{bottom:calc(64px + env(safe-area-inset-bottom,0px))!important}}",
    /* 載入墨墨：軌道收進畫面、邊緣羽化不矩形切邊 */
    "#astra-loading-orbit .alo-orbit{width:min(66vw,400px)!important}",
    "#astra-loading-orbit .alo-momo{width:34%!important;-webkit-mask-image:radial-gradient(72% 72% at 50% 50%,#000 78%,transparent 100%);mask-image:radial-gradient(72% 72% at 50% 50%,#000 78%,transparent 100%)}",
    /* 探索：空紫圓（背景音鍵圖示被藏）恢復圖示；gate 卡真場景滿版 */
    "body.mg-interact header button[aria-label^='背景音設定'] svg{opacity:1!important}",
    "body.mg-interact .mg-gate-card .mg-gate-scene{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;object-position:center 38%!important;opacity:.85!important}",
    /* 動態系統說明卡藏起（玩家不看系統話） */
    ".ly-sheet .ly-sub{display:none!important}",
    /* 卡冊/抽卡文字牆：機率說明收合為可捲小字，不占首屏主視覺 */
    ".pg-gacha .gacha-rules,.pg-gacha [class*='prob']{max-height:7.5rem;overflow-y:auto;font-size:.8rem!important;line-height:1.55!important}",
    "body.mg-interact .mg-gate-card{position:relative!important}",
    "body.mg-interact .mg-gate-card .mgx-hub-en{position:absolute!important;left:.9rem!important;bottom:2.3rem!important;z-index:3!important;text-shadow:0 2px 10px #000}",
    "body.mg-interact .mg-gate-card .mgx-hub-zh{position:absolute!important;left:.9rem!important;bottom:.7rem!important;z-index:3!important;font-size:1.15rem!important;text-shadow:0 2px 10px #000}",
    "body.mg-interact .mg-gate-card::after{z-index:2!important}",
    "header button[aria-label^='背景音設定']::after{content:'♪';color:#e9dcc0;font-size:18px;line-height:1}",
    /* 登記頁：四人完整、表單不壓臉（底圖已換直式，表單下移） */
    "html body [role='dialog'][aria-label='登記經紀人資料']{align-items:flex-end!important;background-size:100% auto,100% auto,100% auto,100% auto!important;background-position:0 0,0 0,0 0,50% 0!important}",
    "html body [role='dialog'][aria-label='登記經紀人資料']>form{margin-bottom:calc(.75rem + env(safe-area-inset-bottom,0px))!important;background:rgba(13,16,34,.88)!important}"
  ].join("\n");
  var style = document.createElement("style");
  style.id = "astra-fix-20270101-night-css";
  style.textContent = css;
  document.head.appendChild(style);

  /* 預載訊息頭像/模式圖，首開不空圓空橢圓 */
  ["assets/ui/ui-btn-chat.jpg", "assets/ui/ui-btn-dream.jpg", "assets/ui/ui-btn-memory.jpg",
   "assets/avatar/avatar-lujin.png", "assets/group/avatar-baiyuche-circle.jpg"].forEach(function (src) {
    var i = new Image(); i.src = src;
  });

  var DELETED = /卡牌連連看|跑酷|做應援物|收集應援物|閃耀造型室|音樂工坊|宿舍麻將|方舟咖啡館|團綜咖啡挑戰/;
  var GAMES7 = "星軌觀測・找線索・攝影棚・連連看・拼圖・記憶翻牌・節拍";
  var bannerSeen = false;
  try { bannerSeen = sessionStorage.getItem("astra-fix-daily-banner-seen") === "1"; } catch (e) {}

  function fix() {
    /* 已刪小遊戲文案（DOM/隱藏舊層）改為定案 7 款，不加回玩法 */
    document.querySelectorAll("button,a,li,p,span,div").forEach(function (el) {
      if (el.children.length || !el.textContent || !DELETED.test(el.textContent)) return;
      if (/小遊戲/.test(el.textContent) && el.textContent.length < 80)
        el.textContent = el.textContent.replace(/（[^）]*）/, "（" + GAMES7 + "）")
          .replace(/卡牌連連看・拼圖・翻牌・節拍・跑酷・(做應援物|收集應援物)/, GAMES7);
    });
    /* 訊息頭像 eager */
    document.querySelectorAll(".ac-avatar,.ac-tab-btn img,.ac-memory-btn img").forEach(function (img) {
      if (img.loading !== "eager") img.loading = "eager";
      img.decoding = "sync";
    });
    /* 每日登入橫幅：同 session 只出現一次，之後每頁不重現 */
    document.querySelectorAll("p,div").forEach(function (el) {
      if (!el.children.length && /每日登入星墨/.test(el.textContent || "")) {
        var bar = el.closest("div");
        if (bannerSeen && bar) bar.style.display = "none";
        else if (bar && !bar.dataset.fixBanner) {
          bar.dataset.fixBanner = "1";
          try { sessionStorage.setItem("astra-fix-daily-banner-seen", "1"); } catch (e) {}
          bannerSeen = true;
        }
      }
    });
    /* 音樂首屏空播放器：填預設曲目封面與歌名（不自動播放，點歌才播） */
    document.querySelectorAll("p,h3,h4,div,span").forEach(function (el) {
      if (!el.children.length && (el.textContent || "").trim() === "還沒有選歌") {
        el.textContent = "《Ink the Stars》";
        var wrap = el.closest("section,main,div");
        var cover = [...document.querySelectorAll("div")].find(function(d){return d.children.length===0&&(d.textContent||"").trim()==="♪"&&d.getBoundingClientRect().width>=60;});
        if (cover && !cover.querySelector("img")) {
          cover.innerHTML = '<img src="assets/music/ink-the-stars-cover.webp" alt="Ink the Stars 封面" ' +
            'style="width:100%;height:100%;object-fit:cover;object-position:center 18%;border-radius:inherit">';
        }
        var kicker = wrap && [...wrap.querySelectorAll("p")].find(function (p) {
          return /選一首歌開始/.test(p.textContent || ""); });
        if (kicker) kicker.textContent = "ASTRA:INK 全員・出道主打";
      }
    });
    /* 私聊背景依對象 */
    var head = document.querySelector(".ac-thread-head,.ac-chat-head,h2");
    var thread = document.querySelector(".ac-thread,.ac-chat-body,.ac-messages");
    if (thread && head) {
      var t = head.textContent || "";
      var bg = /白予澈/.test(t) ? "assets/scene/scene-005c-baiyuche-piano-night.jpg"
        : /夏曜安/.test(t) ? "assets/scene/dorm-003-living-room.jpg"
        : /沈律衡/.test(t) ? "assets/scene/scene-006d-shenluheng-office-night.jpg"
        : /陸燼/.test(t) ? "assets/scene/dorm-003-living-room.jpg" : "";
      if (bg) thread.style.setProperty("--ac-chat-bg", "url(" + bg + ")");
    }
    /* ARK/動態系統說明文字藏起 */
    document.querySelectorAll("p,div").forEach(function(el){
      if(!el.children.length&&/每位角色依習慣與真實時間/.test(el.textContent||""))el.style.display="none";});
    /* 收藏星軌紀行空框：確保 logo 圖 eager 滿版 */
    document.querySelectorAll(".mgx-hub-card img,.ly-item img").forEach(function (img) {
      img.loading = "eager";
    });
  }
  var pending = false;
  function schedule() {
    if (pending) return; pending = true;
    requestAnimationFrame(function () { pending = false; try { fix(); } catch (e) {} });
  }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", schedule);
  schedule();
  setInterval(schedule, 2500);
})();
