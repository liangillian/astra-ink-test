/* ASTRA:INK UI 生命週期仲裁（2026-12-21，測試服）
   根因盤點（headless 三版實測）：
   1) 新舊介面雙層：主頁 ensureHomeNav 把電腦版左側導覽的 offsetHeight
      （全高 900px）寫成 --mh-nav-h，主頁內容被推 900px；跨斷點時
      inline gridTemplateColumns 與舊浮層節點不清除，平板/手機殘留
      電腦版導覽。各模組各自 appendChild 浮層、無統一路由清理。
   2) 彈窗堆疊：成就卡只查教學/入職面板、活動橫幅載入即跳、每日
      登入提示由主程式獨立顯示，三者可同時疊在主頁上。
   3) 圖片失敗不分原因：外部圖源（沙盒網路不通）與本機缺圖走同一
      條重試→改路徑→星星佔位鏈，部分 onerror 直接 display:none，
      操作區跟著消失。
   5) 卡片截斷：全域 [role=dialog]{max-width:430px} 把 inset:0 的
      全屏彈窗（成就/入職/教學）窄成 430px 靠左；故事頁返回只在
      頁首，捲下去找不到。
   本模組是唯一仲裁者：斷點分類、路由殘留清除（移除節點/同步
   class，不用 CSS 遮蓋）、彈窗優先序佇列、Esc 只關最上層、
   圖片失敗分類＋本機版本化備援、故事頁單一清楚返回。
   不寫存檔、不改數值、不碰劇情。 */
(function (global) {
  "use strict";
  var VERSION = "20261221f";

  /* ---------- 純邏輯（node 測試直接 require） ---------- */
  function viewportOf(width) {
    if (width >= 1024) return "desktop";
    if (width >= 768) return "tablet";
    return "phone";
  }
  /* 主頁底部預留：電腦版是左側導覽，沒有底部導覽要預留；
     平板/手機只認合理高度，量到全高代表量錯對象（殘留） */
  function navReserve(viewport, navHeight) {
    if (viewport === "desktop") return 0;
    var h = Number(navHeight) || 0;
    if (h <= 0 || h > 140) return 0;
    return Math.round(h);
  }
  /* 彈窗優先序：數字小先顯示。blocking 存在時 deferrable 進佇列 */
  var POPUP_PRIORITY = [
    "register", "staff-guide", "chapter-done", "ach-card", "onboard",
    "badge-modal", "report-modal", "stage-intro",
    "annual-banner", "ach-toast", "unlock-toast", "lock-tip", "daily-toast"
  ];
  var BLOCKING = {
    "register": 1, "staff-guide": 1, "chapter-done": 1, "ach-card": 1,
    "onboard": 1, "badge-modal": 1, "report-modal": 1, "stage-intro": 1
  };
  function popupRank(kind) {
    var i = POPUP_PRIORITY.indexOf(kind);
    return i < 0 ? 99 : i;
  }
  /* 給定目前在場彈窗種類，回傳應顯示的與應延後的（依優先序） */
  function popupPlan(kinds) {
    var sorted = kinds.slice().sort(function (a, b) {
      return popupRank(a) - popupRank(b);
    });
    var blocking = sorted.filter(function (k) { return BLOCKING[k]; });
    if (!blocking.length) return { show: sorted, defer: [] };
    var top = blocking[0];
    return {
      show: [top],
      defer: sorted.filter(function (k) { return k !== top; })
    };
  }
  /* 圖片失敗分類：沙盒/外部網路、本機缺圖、路徑錯誤、版本參數 */
  function classifyImage(src, origin) {
    if (!src) return "missing";
    if (/^(data:|blob:)/.test(src)) return "inline";
    var url;
    try { url = new URL(src, origin || "http://localhost/"); }
    catch (e) { return "path"; }
    var sameOrigin = !origin || url.origin === new URL(origin).origin;
    if (!sameOrigin) return "sandbox-network";
    var p = url.pathname;
    if (p.indexOf("//") >= 0 || /\/assets\/ui\//.test(p) ||
        /undefined|null/.test(p)) return "path";
    var v = url.searchParams.get("v");
    if (v && v !== VERSION && /^\d{8}[a-z]$/.test(v)) return "version";
    return "missing";
  }
  /* 合法本機備援（已存在於測試服 assets，帶版本參數防舊快取） */
  var LOCAL_FALLBACKS = {
    avatar: "assets/group/avatar-orbitBerry.jpg",
    /* 未定檔期限定卡不作公開 fallback（未公開素材不曝光） */
    card: "assets/scene/comp-009-studio.jpg",
    scene: "assets/scene/comp-001-lobby.jpg",
    group: "assets/cg/art-20261221-01-group-daily-game-room.jpg",
    logo: "assets/inline/title-logo.webp",
    /* 主頁功能磚各入口專屬本機場景，外部圖失敗時不全變同一張 */
    chat: "assets/scene/scene-005-baiyuche-living.jpg",
    music: "assets/scene/scene-004-livehouse.jpg",
    gacha: "assets/scene/comp-009-studio.jpg",
    map: "assets/scene/comp-001-lobby.jpg",
    collect: "assets/cg/art-20261221-01-group-daily-game-room.jpg",
    missions: "assets/scene/comp-002-management-office.jpg",
    interact: "assets/scene/scene-006-shenluheng-office.jpg",
    shop: "assets/scene/comp-004-chair-office.jpg",
    mailbox: "assets/group/avatar-orbitDance.jpg"
  };
  function fallbackFor(src, alt, cls, ctx, gameHour) {
    /* 入口場景依遊戲時間切換：只切格局一致配對（白予澈午後/夜晚、
       董事長白天/黃昏）；不同視角不自動切。劇情頁由 phase 明確指定。 */
    var art = global.ASTRA_ART_ASSETS;
    if (art && art.resolveSceneVariant && (ctx === "chat" || ctx === "shop")) {
      var hour = gameHour != null ? gameHour :
        (art.taipeiHour ? art.taipeiHour() : null);
      var resolved = art.resolveSceneVariant(
        ctx === "chat" ? "SCENE-005" : "COMP-004", { gameHour: hour });
      if (resolved) return resolved.src + "?v=" + VERSION;
    }
    if (ctx && LOCAL_FALLBACKS[ctx])
      return LOCAL_FALLBACKS[ctx] + "?v=" + VERSION;
    var s = String(src || "") + " " + String(alt || "") + " " + String(cls || "");
    var key = "scene";
    if (/avatar|head|頭像|cur-ic/.test(s)) key = "avatar";
    else if (/card|卡面|gacha|pg-card/.test(s)) key = "card";
    else if (/logo|title|標誌/.test(s)) key = "logo";
    else if (/group|stage|concert|舞台|四人|團/.test(s)) key = "group";
    return LOCAL_FALLBACKS[key] + "?v=" + VERSION;
  }
  function imgCtx(img) {
    var host = img.closest && img.closest("[data-mh]");
    return host ? host.getAttribute("data-mh") : "";
  }

  var api = {
    version: VERSION, viewportOf: viewportOf, navReserve: navReserve,
    popupPlan: popupPlan, popupRank: popupRank,
    classifyImage: classifyImage, fallbackFor: fallbackFor,
    LOCAL_FALLBACKS: LOCAL_FALLBACKS
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.__astraUiLifecycle = api;
  if (typeof document === "undefined") return;

  /* ---------- 瀏覽器仲裁 ---------- */
  var queue = []; /* {kind, el} 被延後的提示節點（已自 DOM 卸下） */
  var lastViewport = null, lastSurface = null, applying = false;

  function visible(el) {
    if (!el || !document.contains(el)) return false;
    var cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.display !== "none" && cs.visibility !== "hidden" &&
      r.width > 2 && r.height > 2;
  }
  function popupNodes() {
    var out = [];
    function add(kind, el) { if (el && visible(el)) out.push({ kind: kind, el: el }); }
    add("register", document.querySelector(
      '[role="dialog"][aria-label="登記經紀人資料"]'));
    add("staff-guide", document.getElementById("astra-staff-guide"));
    add("chapter-done", document.getElementById("astra-chapter-done"));
    add("ach-card", document.getElementById("astra-ach-card"));
    add("onboard", document.getElementById("astra-onboard"));
    add("badge-modal", document.getElementById("astra-badge-modal"));
    add("report-modal", document.getElementById("astra-report-modal"));
    add("stage-intro", document.getElementById("astra-stage-intro"));
    /* 年度公告已改主頁 in-flow 槽位（不浮壓入口）：在主頁內時
       不進彈窗佇列、不被卸下，否則還原時被 append 到 body 變
       靜態孤兒、且擋住每日登入通知還原。 */
    var annual = document.getElementById("astra-annual-banner");
    if (annual && !annual.closest("#astra-main-home"))
      add("annual-banner", annual);
    add("ach-toast", document.getElementById("astra-ach-toast"));
    var unlock = document.getElementById("astra-unlock-toast");
    if (unlock && unlock.classList.contains("show")) add("unlock-toast", unlock);
    add("lock-tip", document.getElementById("astra-lock-tip"));
    /* 主程式每日登入提示：fixed 定位、含該文案的節點（只認最內層） */
    var daily = null;
    document.querySelectorAll("div,section").forEach(function (el) {
      if (el.id) return;
      if (!/每日登入星墨/.test(el.textContent || "")) return;
      /* 主程式提示是 React 版面內的 static 節點（mx-3 橫幅），
         取最內層；React 管理的節點不卸下，佇列時只暫停呈現 */
      var r = el.getBoundingClientRect();
      if (r.width > window.innerWidth * 0.98 ||
          r.height > window.innerHeight * 0.6) return;
      if (!daily || r.width * r.height <
          daily.getBoundingClientRect().width *
          daily.getBoundingClientRect().height) daily = el;
    });
    add("daily-toast", daily);
    return out;
  }
  function arbitratePopups() {
    var nodes = popupNodes();
    var plan = popupPlan(nodes.map(function (n) { return n.kind; }));
    /* 延後：自 DOM 卸下進佇列（不是 CSS 隱藏），阻擋層關閉後依序回來 */
    nodes.forEach(function (n) {
      if (plan.defer.indexOf(n.kind) >= 0 &&
          !queue.some(function (q) { return q.el === n.el; })) {
        if (n.kind === "daily-toast") {
          n.el.style.visibility = "hidden";
          n.el.setAttribute("aria-hidden", "true");
          n.el.dataset.uiQueued = "1";
        } else n.el.remove();
        queue.push(n);
      }
    });
    /* 無阻擋層時，一次只放回優先序最高的一個提示，避免再次堆疊 */
    var hasBlocking = nodes.some(function (n) {
      return BLOCKING[n.kind] && plan.show.indexOf(n.kind) >= 0;
    });
    var showingDeferrable = nodes.some(function (n) {
      return !BLOCKING[n.kind];
    });
    if (!hasBlocking && !showingDeferrable && queue.length) {
      queue.sort(function (a, b) { return popupRank(a.kind) - popupRank(b.kind); });
      var next = queue.shift();
      /* 佇列期間被原模組 timer 移除的節點不再復活 */
      if (next.el && next.el.isConnected === false &&
          next.kind !== "annual-banner") {
        /* toast 類逾時即棄；活動橫幅保留到玩家關閉 */
        if (Date.now() - (next.queuedAt || 0) > 20000) return;
      }
      if (next.kind === "daily-toast") {
        next.el.style.removeProperty("visibility");
        next.el.removeAttribute("aria-hidden");
        delete next.el.dataset.uiQueued;
      } else if (next.kind === "annual-banner") {
        var slot = document.querySelector("#astra-main-home .mh-wrap");
        var anchor = slot && slot.querySelector(".mh-menu");
        if (slot && anchor && anchor.parentNode === slot)
          slot.insertBefore(next.el, anchor);
        else if (slot) slot.appendChild(next.el);
        else document.body.appendChild(next.el);
      } else document.body.appendChild(next.el);
    }
    queue.forEach(function (q) { if (!q.queuedAt) q.queuedAt = Date.now(); });
  }

  function surface() {
    if (document.querySelector("#sn-nav") ||
        document.body.classList.contains("astra-immersive") ||
        visible(document.querySelector("#fo-root .fo-wrap"))) return "story";
    var home = document.getElementById("astra-main-home");
    if (home && home.classList.contains("open")) return "home";
    if (visible(document.getElementById("astra-chat"))) return "chat";
    return "page";
  }
  /* 路由殘留清除：移除節點/同步狀態，不遮蓋 */
  function cleanupStale(vp, surf) {
    /* 單例浮層重複時只留最後一個（最新路由建立的） */
    ["astra-onboard", "astra-ach-card", "astra-ach-toast",
     "astra-annual-banner", "astra-staff-guide", "astra-stage-intro",
     "fx-frame", "astra-chapter-done"].forEach(function (id) {
      var all = document.querySelectorAll("#" + id);
      for (var i = 0; i < all.length - 1; i++) all[i].remove();
    });
    /* 電腦雙欄注入節點在非電腦版/聊天關閉時是殘留 */
    var chat = document.getElementById("astra-chat");
    if (vp !== "desktop" || !chat || !chat.classList.contains("open")) {
      document.querySelectorAll(".ac-dual-list,.ac-dual-empty")
        .forEach(function (el) { el.remove(); });
      if (chat) chat.classList.remove("ac-dual-listonly", "ac-dual-conv");
    }
    /* 主頁開關與 body class 必須一致，否則舊頁/新頁同時露面 */
    var home = document.getElementById("astra-main-home");
    if (home) {
      var open = home.classList.contains("open");
      if (open && !document.body.classList.contains("mh-open") &&
          surf === "home") document.body.classList.add("mh-open");
      if (!open && document.body.classList.contains("mh-open"))
        document.body.classList.remove("mh-open");
      /* 背景選擇器跟著主頁走，主頁關了它不該留 */
      if (!open) document.querySelectorAll(".mh-picker.open")
        .forEach(function (el) { el.classList.remove("open"); });
    }
    /* 故事沉浸：提示類浮層不進故事（進佇列，回主頁再說） */
    if (surf === "story") {
      ["astra-annual-banner", "astra-ach-toast", "astra-stage-intro",
       "astra-lock-tip"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && visible(el) &&
            !queue.some(function (q) { return q.el === el; })) {
          el.remove();
          queue.push({ kind: id.replace("astra-", ""), el: el,
                       queuedAt: Date.now() });
        }
      });
    }
  }
  function syncViewport(vp) {
    document.documentElement.setAttribute("data-astra-viewport", vp);
    var bar = document.querySelector(".ly-nav");
    if (bar && vp === "desktop") bar.style.removeProperty("grid-template-columns");
    var home = document.getElementById("astra-main-home");
    var nav = document.querySelector('nav[aria-label="主要分頁"]');
    if (home) {
      var reserve = navReserve(vp, nav ? nav.offsetHeight : 0);
      home.style.setProperty("--mh-nav-h", reserve + "px");
    }
  }
  /* 故事頁單一清楚返回：沿用既有「回遊戲主頁」連結的行為，
     不強加主頁導覽列；離開故事頁即移除 */
  /* 20261229r：故事目錄返回鈕可見性。播放器根層 #sn-player-root
     fixed z9000 蓋住返回鈕 z500（音樂鈕已有 z9001 前例、返回鈕漏了），
     目錄頁返回鈕幾乎不可見且點不到。目錄（.snp-select）時返回鈕
     浮到根層之上（z9002）、移到左上並為品牌預留頂部空間（品牌標題
     保留、不被壓）；閱讀（.snp-stage）時隱藏返回主頁鈕，避免與頁內
     「回到章節」‹（snp-back，根層內可見可點）重疊，離開閱讀先回目錄
     再回主頁（現況返回鈕在閱讀本就被根層蓋住、不可達，無功能損失）。
     非播放器故事面維持原 top36/z500。只改呈現，不改路由/存檔/劇情。 */
  function presentStoryReturn(btn) {
    if (!btn) return;
    var catalog = document.querySelector(".snp-select");
    var stage = document.querySelector(".snp-stage");
    if (catalog) {
      if (!catalog.dataset.uiReturnSpace) {
        catalog.dataset.uiReturnSpace = "1";
        catalog.style.paddingTop =
          "calc(64px + env(safe-area-inset-top,0px))";
      }
      btn.style.display = "";
      btn.style.zIndex = "9002";
      btn.style.top = "calc(12px + env(safe-area-inset-top,0px))";
    } else if (stage) {
      btn.style.display = "none";
    } else {
      btn.style.display = "";
      btn.style.zIndex = "500";
      btn.style.top = "calc(36px + env(safe-area-inset-top,0px))";
    }
  }
  function syncStoryReturn(surf) {
    var btn = document.getElementById("astra-story-return");
    if (surf !== "story") { if (btn) btn.remove(); return; }
    /* 獨立故事頁（story-new，有章節目錄）：頁內已有頁首/頁尾
       兩份「回遊戲主頁」連結，再加固定鈕變三份且遮住章標題。
       收斂成單一固定返回：移除重複連結、main 預留頂部空間，
       標題與目錄不被遮（版面預留，不是 CSS 遮蓋）。 */
    var standalone = !!document.querySelector("#sn-nav");
    if (standalone) {
      document.querySelectorAll('a[href="index.html"]').forEach(
        function (el) {
          if (/回遊戲主頁|回主頁/.test(el.textContent || "")) {
            var p = el.parentElement;
            el.remove();
            if (p && p.tagName === "P" && !p.textContent.trim())
              p.remove();
          }
        });
      var main = document.querySelector("main");
      if (main && !main.dataset.uiReturnSpace) {
        main.dataset.uiReturnSpace = "1";
        main.style.paddingTop = "88px";
      }
    }
    var link = null;
    document.querySelectorAll("a,button").forEach(function (el) {
      if (!link && /回遊戲主頁|回主頁/.test(el.textContent || "") &&
          el.id !== "astra-story-return") link = el;
    });
    if (!link && !standalone) { if (btn) btn.remove(); return; }
    if (btn) { presentStoryReturn(btn); return; }
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = "astra-story-return";
    btn.textContent = "←";
    btn.title = "返回遊戲主頁";
    btn.setAttribute("aria-label", "返回遊戲主頁");
    btn.style.cssText = "position:fixed;left:max(12px,env(safe-area-inset-left,0px));" +
      "top:calc(36px + env(safe-area-inset-top,0px));z-index:500;" +
      "width:44px;height:44px;padding:0;border-radius:999px;font-size:1.15rem;line-height:1;" +
      "border:1px solid rgba(201,168,106,.65);background:rgba(13,16,34,.92);" +
      "color:#f4efe8;font-weight:900;cursor:pointer;" +
      "box-shadow:0 10px 28px rgba(0,0,0,.45)";
    btn.addEventListener("click", function () {
      if (document.querySelector("#sn-nav")) {
        location.href = "index.html#home"; return;
      }
      var target = null;
      document.querySelectorAll("a,button").forEach(function (el) {
        if (!target && /回遊戲主頁|回主頁/.test(el.textContent || "") &&
            el.id !== "astra-story-return") target = el;
      });
      if (target) target.click();
    });
    document.body.appendChild(btn);
    presentStoryReturn(btn);
  }
  /* 卡片關閉/返回明確：全屏彈窗補 aria-modal 與關閉標籤 */
  function labelCards() {
    ["astra-ach-card", "astra-onboard", "astra-staff-guide",
     "astra-chapter-done", "astra-badge-modal", "astra-report-modal",
     "astra-stage-intro"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.dataset.uiLabeled) return;
      el.dataset.uiLabeled = "1";
      el.setAttribute("aria-modal", "true");
      var btn = el.querySelector("button");
      if (btn && !btn.getAttribute("aria-label"))
        btn.setAttribute("aria-label",
          "關閉：" + (el.getAttribute("aria-label") || btn.textContent.trim()));
    });
  }
  /* 仲裁模組載入前就失敗的圖（error 事件已錯過）也要補備援 */
  function sweepBrokenImages() {
    document.querySelectorAll("img").forEach(function (img) {
      var src = img.getAttribute("src") || "";
      if (!src || /^(data:|blob:)/.test(src) || img.dataset.uiFallback) return;
      if (img.complete && img.naturalWidth === 0) {
        var reason = classifyImage(src, location.origin);
        img.dataset.uiFallback = reason;
        img.dataset.imgReason = reason;
        img.style.removeProperty("display");
        img.src = fallbackFor(src, img.alt, img.className, imgCtx(img));
      }
    });
  }
  /* 全屏功能面板仲裁：各模組面板 z-index 寫死（星墨日常99990
     < 經紀經營99992…），先開經紀經營再開星墨日常會被蓋住
     （C線實測）。改依開啟順序疊放：最新開啟者在最上層，
     關閉後回到前一個面板（子面板流程保留），Esc 關最上層。 */
  var PANEL_SELECTORS = [
    "#ab3-panel", "#amg-panel", "#amd-panel", "#aid-panel",
    "#apl-panel", "#ado-panel", "#awe-panel", "#amr-panel",
    "#ac-panel", "#ab4-panel", "#ag4-panel", "#amega-panel",
    ".afm-wrap", ".act-wrap", ".aev-wrap", ".aop-wrap"
  ];
  var panelOrder = []; /* 由舊到新（元素參照） */
  function visiblePanels() {
    var out = [];
    PANEL_SELECTORS.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (visible(el) && out.indexOf(el) < 0) out.push(el);
      });
    });
    return out;
  }
  function arbitratePanels() {
    var vis = visiblePanels();
    panelOrder = panelOrder.filter(function (el) {
      return vis.indexOf(el) >= 0;
    });
    vis.forEach(function (el) {
      if (panelOrder.indexOf(el) < 0) panelOrder.push(el);
    });
    panelOrder.forEach(function (el, i) {
      el.style.zIndex = String(99990 + i);
      el.dataset.uiPanelRank = String(i);
    });
    return panelOrder.slice();
  }
  /* 2026-12-27 全面檢查修復（headless 390 全新玩家實測，證據
     evidence-20261227/fullcheck/）：只修文本遮字/截斷/重疊，
     不改數值、不碰頭像接線。待頭像 lane 複審（互查不自審）。 */
  function injectFullcheckStyles() {
    if (document.getElementById("astra-fullcheck-20261227")) return;
    var st = document.createElement("style");
    st.id = "astra-fullcheck-20261227";
    st.textContent = [
      /* 按鍵提示條 bottom:72px 壓住底部導覽（實測 y720 蓋 nav） */
      "#kb-hint{bottom:calc(108px + env(safe-area-inset-bottom,0px))!important}",
      "#kb-panel{bottom:calc(168px + env(safe-area-inset-bottom,0px))!important}",
      /* 抽卡池 hero 固定高 336px，池說明文被 overflow:hidden 截斷 */
      ".pg-gacha-hero{height:auto!important;min-height:392px}",
      ".pg-gacha-hero p{white-space:normal!important}",
      /* 商店特價徽章壓住品名（黑茶禮盒/草莓蛋糕被切字）：
         品名列預留右側空間、徽章不覆蓋文字 */
      ".mg-shop-panel [class*='badge'],.mg-shop-panel [class*='sale']{position:static!important;margin-left:.4rem}",
      /* 成就卡文案左側被玫瑰裝飾遮住首字：內文左右留白 */
      "#astra-ach-card p,#astra-ach-card [class*='desc']{padding-left:2.2rem!important;padding-right:2.2rem!important}",
      /* 探索/各頁頁首工作日誌單行截斷（278/247）：允許換行 */
      "p{overflow-wrap:anywhere}",
      /* 固定返回/音樂鈕壓字時保持不透明底，文字不透出混疊 */
      "#astra-story-return{background:rgba(13,16,34,.96)!important}",
      /* 底部導覽上方內容預留，避免收藏頁底圖壓 nav */
      "main{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))}",
      /* ---- 2026-12-27 續修（fullcheck2 證據）：未修項 ---- */
      /* 探索頁首工作日誌 p.truncate nowrap 截斷（278/247）：允許換行 */
      "header p.truncate{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.35}",
      /* 前景裝飾框 z88 壓各頁右側文字（抽卡說明/收藏回憶/商店）：
         降到內容浮層之下並降低不透明度，裝飾不遮字 */
      "#fx-frame{z-index:54!important;opacity:.5!important}",
      /* 抽卡結果說明文右側留白，不被裝飾框星芒壓字 */
      ".gacha-overlay-inner{padding-right:1.3rem}",
      /* 抽卡卡背原圖指向正式服遠端 URL，離線/沙盒全黑：
         改本機星軌門圖（已在 assets/ui），不依賴正式服 */
      ".gacha-cardback,.gacha-orb{background-image:url(\"assets/ui/ui-gacha-stargate.png\"),linear-gradient(160deg,#241a3d,#120d22 62%,#1d1430)!important;background-size:cover,cover!important;background-position:50% 50%!important;background-repeat:no-repeat!important}",
      /* 收藏上方兩卡圖片被 onerror 藏起剩大片空白：恢復顯示填滿卡面 */
      ".ly-sheet-wrap .pg-collect button.mgx-hub-card img{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important}",
      /* 收藏/行程疊層殘影：body 直屬 mgx-hub 是路由殘留（合法 hub
         在 main/浮層內），隱藏殘留不讓它墊在頁面下方 */
      "body>.mgx-hub{display:none!important}",
      /* 收藏浮層高 100dvh 內容捲到 nav 底下：底部停在 nav 上方 */
      ".ly-sheet-wrap.open:has(>.ly-sheet.pg-collect){bottom:72px!important;height:auto!important}",
      /* 設定工作證上方空白 ID 模板圖與下方真工作證重複：隱藏模板 */
      "#astra-settings .ob-badge::before{display:none!important}",
      /* 商店回到最上面浮鈕壓價格：縮小並預留面板底部捲動空間 */
      ".mg-shop-top{padding:.35rem .65rem!important;font-size:.78rem!important;right:.55rem!important;opacity:.94}",
      ".mg-shop{padding-bottom:4.5rem}",
      /* 登記彈窗遮罩寬 359px 露出後方主頁錯位邊：遮罩滿版不透明 */
      "html.fx-register-open body div[role=\"dialog\"][aria-label=\"登記經紀人資料\"]:not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-main-home):not(#astra-chat){inset:0!important;width:100dvw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important}",
      /* 故事頁進場自動捲動頂部文字鑽到固定返回鈕下：捲動預留頂部 */
      "html{scroll-padding-top:104px}",
      "main section[id^='ch']{scroll-margin-top:104px}",
      /* 續讀條文字被固定返回鈕壓住左端：內文右移避開按鈕 */
      "body:has(>#astra-story-return) main>p{padding-left:3.6rem!important;box-sizing:border-box}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function apply() {
    if (applying) return;
    applying = true;
    try {
      injectFullcheckStyles();
      var vp = viewportOf(window.innerWidth);
      var surf = surface();
      if (vp !== lastViewport) { syncViewport(vp); lastViewport = vp; }
      cleanupStale(vp, surf);
      arbitratePanels();
      sweepBrokenImages();
      arbitratePopups();
      syncStoryReturn(surf);
      labelCards();
      lastSurface = surf;
    } catch (e) { /* 仲裁出錯不能擋遊戲 */ }
    applying = false;
  }
  /* Esc 只關最上層阻擋彈窗（登記表單除外：需完成登記） */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var nodes = popupNodes().filter(function (n) {
      return BLOCKING[n.kind] && n.kind !== "register";
    });
    if (!nodes.length) {
      var panels = arbitratePanels();
      if (!panels.length) return;
      var topPanel = panels[panels.length - 1];
      e.preventDefault();
      var closeBtn = null;
      topPanel.querySelectorAll("button").forEach(function (btn) {
        if (!closeBtn && /^\s*關閉\s*$/.test(btn.textContent || ""))
          closeBtn = btn;
      });
      if (closeBtn) closeBtn.click();
      else topPanel.style.display = "none";
      setTimeout(apply, 60);
      return;
    }
    nodes.sort(function (a, b) { return popupRank(a.kind) - popupRank(b.kind); });
    var top = nodes[0].el;
    var btn = top.querySelector(
      ".ob-close,.sg-skip,button[data-cd='home'],button");
    e.preventDefault();
    if (btn) btn.click(); else top.remove();
    setTimeout(apply, 60);
  }, true);
  /* 圖片安全網：被其他 onerror 藏起來的圖，換本機備援並恢復顯示，
     操作區（父層按鈕）不消失 */
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG") return;
    var src = img.getAttribute("src") || "";
    if (!src || /^(data:|blob:)/.test(src)) return;
    if (img.dataset.uiFallback) return;
    var reason = classifyImage(src, location.origin);
    img.dataset.uiFallback = reason;
    img.dataset.imgReason = reason;
    img.style.removeProperty("display");
    img.src = fallbackFor(src, img.alt, img.className, imgCtx(img));
  }, true);

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; apply(); }, 120);
  }
  new MutationObserver(schedule).observe(document.documentElement,
    { childList: true, subtree: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("orientationchange", schedule);
  document.addEventListener("click", function () {
    setTimeout(apply, 80); setTimeout(apply, 450);
  }, true);
  setInterval(apply, 700);
  apply();
  api.apply = apply;
  api.state = function () {
    return { viewport: lastViewport, surface: lastSurface,
             queued: queue.map(function (q) { return q.kind; }),
             panels: panelOrder.map(function (el) {
               return el.id || el.className; }) };
  };
  api.arbitratePanels = arbitratePanels;
})(typeof window !== "undefined" ? window : globalThis);
