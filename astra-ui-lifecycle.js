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
  var VERSION = "20261228ah";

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
    if (v && v !== VERSION && /^\d{8}[a-z]+$/.test(v)) return "version";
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
    /* 成員圖（Q版/表情/主圖，外部圖源）失敗時用本機同成員人物圖，
       不拿室內場景圖冒充角色圖（profile 情緒表情格實測錯圖根因：
       chibi/expr 無對映落入預設 scene 大廳圖）。表情對映同名人物圖，
       Q版/主圖用 default 人物圖；人物圖檔已隨包（assets/standee/）。 */
    var member = /viren|lujin|陸燼/.test(s) ? "lujin"
      : /silas|baiyuche|白予澈/.test(s) ? "baiyuche"
      : /nova|xiayaoan|夏曜安/.test(s) ? "xiayaoan"
      : /noir|shenluheng|沈律衡/.test(s) ? "shenluheng" : null;
    /* fixes-ae 日常全幅接入收藏/profile 日常小故事頭圖：全幅圖在
       全幅情境使用（場景烘焙、日常服），不再舞台人物圖縮框冒充；
       沈律衡日常全幅缺口不硬拼，維持人物圖並於報告明列。 */
    if (member && /日常小故事|rain-cat|snow-tea|strawberry|jazz-cat|雨夜黑傘|雪夜天台|甜點店遞|爵士酒吧/.test(s)) {
      var DAILY = { lujin: "assets/daily/lujin-daily-sofa-cat.jpg",
        baiyuche: "assets/daily/baiyuche-daily-library.jpg",
        xiayaoan: "assets/daily/xiayaoan-daily-pajama-game.jpg" };
      if (DAILY[member]) return DAILY[member] + "?v=" + VERSION;
    }
    if (member && /chibi|expr|Q版|表情|養成圖|-main-|rain-cat|snow-tea|strawberry|jazz-cat|日常小故事|雨夜黑傘|雪夜天台|甜點店遞|爵士酒吧|member-profile|成員檔案圖/.test(s)) {
      var expr = /expr-happy|開心/.test(s) ? "happy"
        : /expr-shy|害羞/.test(s) ? "shy"
        : /expr-tired|疲倦|低落/.test(s) ? "tired"
        : /expr-angry|生氣|不爽/.test(s) ? "angry" : "default";
      return "assets/standee/" + member + "-" + expr + ".webp?v=" + VERSION;
    }
    /* 2027-01-01 成員場景圖（練習/錄音/後台/會議/舞台/宿舍/餐廳）
       載入失敗時換本人本機圖，不落入大廳場景圖冒充
       （白予澈錄音室頁面變大廳圖根因）。 */
    if (member && /practice-|studio-|backstage-|meeting-|stage-|dorm-|restaurant-|練習室|錄音室|後台|會議室|舞台|宿舍|餐廳/.test(s)) {
      var SCENE_LOCAL = {
        lujin: { studio: "assets/daily/lujin-daily-studio-score.jpg",
          dorm: "assets/daily/lujin-daily-sofa-cat.jpg" },
        baiyuche: { studio: "assets/daily/baiyuche-daily-studio-desk.jpg",
          dorm: "assets/daily/baiyuche-daily-chess.jpg",
          restaurant: "assets/daily/baiyuche-daily-tea.jpg" },
        xiayaoan: { dorm: "assets/daily/xiayaoan-daily-pajama-game.jpg",
          restaurant: "assets/daily/xiayaoan-daily-cafe.jpg" },
        shenluheng: {}
      };
      var loc = /studio|錄音室/.test(s) ? "studio"
        : /dorm|宿舍/.test(s) ? "dorm"
        : /restaurant|餐廳/.test(s) ? "restaurant" : null;
      var local = loc && SCENE_LOCAL[member] && SCENE_LOCAL[member][loc];
      return (local || ("assets/standee/" + member + "-default.webp")) + "?v=" + VERSION;
    }
    var key = "scene";
    if (/avatar|head|頭像|cur-ic/.test(s)) key = "avatar";
    else if (/card|卡面|gacha|pg-card/.test(s)) key = "card";
    else if (/logo|title|標誌/.test(s)) key = "logo";
    else if (/group|stage|concert|舞台|四人|團/.test(s)) key = "group";
    return LOCAL_FALLBACKS[key] + "?v=" + VERSION;
  }
  /* fallback 人物圖標籤/alt 同步：外部 Q版/日常圖失敗換成本機人物圖時，
     格標籤與 alt 不再描述不存在的 Q版/場景圖（fixes-ab） */
  var MEMBER_NAMES = { lujin: "陸燼", baiyuche: "白予澈",
    xiayaoan: "夏曜安", shenluheng: "沈律衡" };
  var EXPR_NAMES = { happy: "開心", shy: "害羞", tired: "疲倦・低落",
    angry: "生氣", default: "" };
  function fallbackLabel(fallbackSrc) {
    var m = /assets\/standee\/(lujin|baiyuche|xiayaoan|shenluheng)-(default|happy|shy|tired|angry)\.webp/
      .exec(String(fallbackSrc || ""));
    if (!m) return null;
    var name = MEMBER_NAMES[m[1]], expr = EXPR_NAMES[m[2]];
    /* fixes-ac 說明改成品介面文案：不把載入失敗的系統話給玩家看 */
    /* fixes-ag 玩家介面不出現「人物圖」內部詞：只給名字與舞台上的樣子 */
    return { alt: name + (expr ? " " + expr : ""),
      label: name,
      caption: "舞台上的" + name + "。" };
  }
  function syncFallbackLabel(img, fallbackSrc) {
    var info = fallbackLabel(fallbackSrc);
    if (!info || !img) return false;
    if (img.alt !== info.alt) img.alt = info.alt;
    var fig = img.closest && img.closest("figure");
    if (fig) {
      fig.querySelectorAll("span,p,figcaption").forEach(function (el) {
        if (el.querySelector("*")) return; /* 只改純文字節點 */
        var t = (el.textContent || "").trim();
        /* fixes-ac 切換成員時 figure 節點被重用、舊成員標籤已被
           本模組改寫過，不再符合原始 Q版字樣；舊標籤/舊說明
           （含已移除的系統話）一律視為待同步，覆寫為現成員 */
        if (/^Q版養成圖$/.test(t) ||
            /^(陸燼|白予澈|夏曜安|沈律衡)(立繪)?$/.test(t))
          el.textContent = info.label;
        else if (/Q版.*養成畫面的成員卡/.test(t) ||
                 /^Q版[^。]*。養成畫面/.test(t) ||
                 /^外部圖暫時載入不到/.test(t) ||
                 /^(陸燼|白予澈|夏曜安|沈律衡)的舞台立繪。$/.test(t) ||
                 /^舞台上的(陸燼|白予澈|夏曜安|沈律衡)。$/.test(t))
          el.textContent = info.caption;
      });
    }
    return true;
  }
  function imgCtx(img) {
    var host = img.closest && img.closest("[data-mh]");
    return host ? host.getAttribute("data-mh") : "";
  }

  var api = {
    version: VERSION, viewportOf: viewportOf, navReserve: navReserve,
    popupPlan: popupPlan, popupRank: popupRank,
    classifyImage: classifyImage, fallbackFor: fallbackFor,
    fallbackLabel: fallbackLabel, syncFallbackLabel: syncFallbackLabel,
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
    /* fixes-ag 教學卡不堆疊在個人頁：探索角色時延後 STAFF GUIDE */
    var guide = document.getElementById("astra-staff-guide");
    if (guide && visible(guide) &&
        document.querySelector(".pg-member-hero") &&
        !queue.some(function (q) { return q.el === guide; })) {
      guide.remove();
      queue.push({ kind: "staff-guide", el: guide,
                   queuedAt: Date.now() });
    }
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
      /* fixes-ag 個人頁在場時 STAFF GUIDE 繼續延後，不立即復活 */
      if (queue[0].kind === "staff-guide" &&
          document.querySelector(".pg-member-hero")) return;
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
      if (!src || /^(data:|blob:)/.test(src)) return;
      if (img.dataset.uiFallback &&
          /^(assets\/|\.\/assets\/|https?:\/\/127\.0\.0\.1[^ ]*\/assets\/)/.test(src) &&
          !(img.complete && img.naturalWidth === 0)) return;
      if (img.complete && img.naturalWidth === 0) {
        var reason = classifyImage(src, location.origin);
        img.dataset.uiFallback = reason;
        img.dataset.imgReason = reason;
        img.style.removeProperty("display");
        var fb = fallbackFor(src, img.alt, img.className, imgCtx(img));
        img.src = fb; syncFallbackLabel(img, fb);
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
  /* 2026-12-27 全面檢查修復（headless 390 全新玩家實測）：
     只修文本遮字/截斷/重疊，
     不改數值、不碰頭像接線。待頭像 lane 複審（互查不自審）。 */
  function injectFullcheckStyles() {
    if (document.getElementById("astra-fullcheck-20261227")) return;
    var st = document.createElement("style");
    st.id = "astra-fullcheck-20261227";
    st.textContent = [
      /* 按鍵提示條 bottom:72px 壓住底部導覽（實測 y720 蓋 nav） */
      /* fixes-ab profile 頂部黑空區：外部主圖失敗換人物圖時，
         容器接既有舞台圖作底、人物圖 contain 底邊錨點，不再純黑矩形 */
      "div.relative.mt-3.overflow-hidden.rounded-3xl:has(>img.h-80){background:linear-gradient(180deg,rgba(20,13,28,.25),rgba(10,6,16,.55)),url(\"assets/ui/ui-bg-stage-portrait.jpg\") center 30%/cover}",
      "div.relative.mt-3.overflow-hidden.rounded-3xl>img.h-80[src*=\"assets/standee/\"]{object-fit:contain!important;object-position:center bottom!important}",
      /* 日常小故事頭圖 fallback 人物圖：contain＋品牌底，不裁臉不放場景冒充 */
      "section[aria-label$=\"日常小故事\"] img[src*=\"assets/standee/\"]{object-fit:contain!important;object-position:center bottom!important;background:radial-gradient(90% 70% at 50% 30%,rgba(122,84,40,.35),transparent 70%),linear-gradient(180deg,#1c1226,#0a0610)}",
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
      "body:has(>#astra-story-return) main>p{padding-left:3.6rem!important;box-sizing:border-box}",
      /* fixes-ae profile tab 副標截斷（主…/隊…）：tab 內文字允許
         完整顯示，副標縮字級不 ellipsis */
      "button[role='tab']{min-width:0}",
      "button[role='tab'] *{overflow:visible!important;text-overflow:clip!important;white-space:nowrap!important;letter-spacing:0!important}",
      "button[role='tab'] span,button[role='tab'] p{font-size:.58rem!important;line-height:1.3;left:4px!important;right:1px!important;transform:scaleX(.94);transform-origin:left center}",
      /* fixes-ae hero 框比例：350x218 寬扁框人物圖縮小兩側空，
         改直式框讓半身人物圖接近原比例填滿（既有素材內） */
      "div.relative.mt-3.overflow-hidden.rounded-3xl:has(>img.h-80){height:min(54dvh,460px)!important;width:100%!important;max-width:100%!important}",
      "div.relative.mt-3.overflow-hidden.rounded-3xl>img.h-80{height:100%!important;width:100%!important}",
      /* fixes-ae 日常全幅頭圖 cover 填滿，不 contain 縮框 */
      "section[aria-label$=\"日常小故事\"] img[src*=\"assets/daily/\"]{object-fit:cover!important;object-position:center 28%!important}",
      /* fixes-af profile 下半收斂+頭像相框一致：切換列頭像統一
         44px 圓框金環（不再 30x56 矩形 contain 與 24px 標記混排），
         hero 收高讓下半格區進首屏，格區等高/同圓角/同邊框，
         日常小故事頭圖全幅不小框、人物圖 fallback 去背站入舞台底 */
      ".pg-member-switch>button{flex-direction:column;align-items:center;justify-content:center;padding:.5rem .25rem;gap:.3rem;height:auto!important;min-height:76px}",
      ".pg-member-switch>button>span:first-of-type{position:static!important;transform:none!important;flex:1;min-width:0;width:auto!important;left:auto!important;right:auto!important;margin:0!important;text-align:center}",
      ".pg-member-switch>button>span:first-of-type>span:first-child{font-size:.72rem!important;letter-spacing:0!important;white-space:nowrap}",
      ".pg-member-switch>button>span:first-of-type>span:last-child{font-size:.62rem!important;white-space:nowrap}",
      "img[src*=\"assets/standee/\"]{background-image:none!important}",
      ".pg-member-switch>button>img:not(.fx-member-mark){width:36px!important;height:36px!important;flex:0 0 36px;border-radius:50%;clip-path:circle(50%);object-fit:cover!important;object-position:center 12%;border:1.5px solid rgba(232,200,122,.85);background:#171021!important}",
      ".pg-member-switch>button[aria-selected='true']>img:not(.fx-member-mark){border-color:#f6ddae;box-shadow:0 0 0 2px rgba(232,200,122,.45),0 6px 16px rgba(0,0,0,.5)}",
      "div.relative.mt-3.overflow-hidden.rounded-3xl.pg-member-hero:has(>img.h-80){height:318px!important;min-height:0!important;margin-bottom:12px;box-sizing:border-box}","body .pg-member-switch>button>img.fx-member-mark{display:none!important}",
      ".pg-member-hero>img{height:100%!important}",
      ".pg-member-grid{gap:10px;margin-top:0}",
      ".pg-member-grid>div{min-height:88px;height:100%;border-radius:14px!important;border:1px solid rgba(240,205,150,.32)!important;background:linear-gradient(180deg,rgba(34,24,48,.72),rgba(16,11,28,.88))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}",
      ".pg-member-grid::after{display:none}",
      "section[aria-label$=\"日常小故事\"] img{border-radius:0!important}",
      "section[aria-label$=\"日常小故事\"]{border-radius:18px;overflow:hidden}",
      /* fixes-ag 個人頁=魅力/生活/關係探索，非素材庫（蓮2026-12-28）：
         hero 全幅無框下緣溶入頁面、切換去卡、資訊格改定義線、
         日常圖全幅、區塊去卡只留髮絲線、表情庫內部化不進玩家介面 */
      ".ag-profile{overflow-x:hidden}",
      ".ag-profile .pg-member-switch>button{background:transparent!important;border:0!important;outline:none!important;box-shadow:none!important;opacity:.72!important}",
      ".ag-profile .pg-member-switch>button[aria-selected='true']{opacity:1!important}",
      ".ag-profile .pg-member-switch>button[aria-selected='true']>span:first-of-type>span:first-child{color:#f6ddae!important;border-bottom:2px solid #e8c87a;padding-bottom:2px}",
      ".ag-profile div.relative.mt-3.overflow-hidden.rounded-3xl.pg-member-hero:has(>img.h-80){margin:4px -16px 0!important;width:calc(100% + 32px)!important;max-width:none!important;border:none!important;border-radius:0!important;box-shadow:none!important;height:min(38dvh,330px)!important;-webkit-mask-image:linear-gradient(180deg,#000 93%,transparent 100%);mask-image:linear-gradient(180deg,#000 93%,transparent 100%)}",
      ".ag-profile .pg-member-hero.pg-member-profile>div{opacity:1!important;visibility:visible!important;z-index:3!important;display:block!important;height:auto!important;min-height:128px!important;padding-bottom:30px!important}",
      ".ag-profile .pg-member-hero>img{height:100%!important}",
      ".ag-profile .pg-member-hero>img[src*=\"assets/standee/\"]{object-fit:contain!important;object-position:center bottom!important}",
      /* fixes-ah 只修功能性缺陷（現版型將重設，不美化）：
         年齡深底不被人物圖遮、入口點擊區達 48px 不擠成一行字 */
      ".ag-profile .pg-member-hero h2 span{display:inline-block;margin-left:10px;padding:3px 10px;border-radius:999px;background:rgba(10,6,16,.85);color:#ffe9c4!important;font-size:.82rem!important;font-weight:800;vertical-align:middle}",
      ".ag-entries{display:flex;flex-wrap:wrap;gap:8px 18px;padding:10px 2px;border-bottom:1px solid rgba(240,205,150,.28)}",
      ".ag-entries button{background:none;border:none;color:#f6ddae;font-size:14.5px;font-weight:800;letter-spacing:.08em;padding:12px 6px;min-height:48px;cursor:pointer}",
      ".ag-entries button:active{color:#fff3da}",
      ".ag-profile .pg-member-grid{margin-top:6px}",
      ".ag-profile .pg-member-grid>div{background:none!important;border:none!important;border-bottom:1px solid rgba(240,205,150,.18)!important;border-radius:0!important;box-shadow:none!important;min-height:0!important;padding:.72rem .2rem .72rem 2.7rem!important}",
      ".ag-profile>figure{margin:20px -16px 0!important;border:none!important;border-radius:0!important;box-shadow:none!important}",
      ".ag-profile>section{background:none!important;border:none!important;border-top:1px solid rgba(240,205,150,.20)!important;border-radius:0!important;padding-left:2px!important;padding-right:2px!important;box-shadow:none!important}",
      ".ag-profile>section[aria-label$=\"日常小故事\"]{border-radius:0!important}",
      ".ag-internal{display:none!important}"
    ].join("\n");
    document.head.appendChild(st);
  }

  /* fixes-ag 個人頁情感探索層：表情四格/系統說明屬內部測試資料，
     不進玩家介面（ag-internal 分離，節點保留供內部盤點）；
     入口依關係而非素材分類：說話/日常/故事/歌，連到既有區塊。 */
  function transformProfile() {
    var hero = document.querySelector(".pg-member-hero");
    if (!hero || !hero.parentElement) return;
    var root = hero.parentElement;
    root.classList.add("ag-profile");
    var member = hero.getAttribute("data-member") || "";
    root.querySelectorAll("section").forEach(function (sec) {
      var aria = sec.getAttribute("aria-label") || "";
      if (/情緒表情$/.test(aria)) {
        sec.classList.add("ag-internal");
        sec.setAttribute("aria-hidden", "true");
        sec.setAttribute("data-ag-internal", "expression-library");
      }
      if (/日常小故事$/.test(aria)) {
        sec.querySelectorAll("p,span,h2,h3").forEach(function (el) {
          if (el.childNodes.length === 1 &&
              /DAILY STORY/.test(el.textContent || ""))
            el.textContent = el.textContent.replace(/\s*DAILY STORY\s*/, "");
        });
      }
    });
    var img = hero.querySelector("img");
    if (img && /立繪/.test(img.alt || ""))
      img.alt = member || img.alt.replace(/立繪/g, "");
    var nav = root.querySelector(".ag-entries");
    if (nav && nav.getAttribute("data-member") === member) return;
    if (nav) nav.remove();
    nav = document.createElement("nav");
    nav.className = "ag-entries";
    nav.setAttribute("aria-label", member + "的探索入口");
    nav.setAttribute("data-member", member);
    var entries = [
      ["和他說話", null],
      ["日常的一面", "figure"],
      ["他的故事", "的故事"],
      ["他的歌", "卡面故事"]
    ];
    entries.forEach(function (en) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = en[0];
      btn.addEventListener("click", function () {
        if (!en[1]) {
          var msg = null;
          document.querySelectorAll("button").forEach(function (x) {
            if (!msg && /訊息/.test(x.textContent || "") &&
                x.offsetParent) msg = x;
          });
          if (msg) msg.click();
          return;
        }
        var target = en[1] === "figure"
          ? root.querySelector(":scope > figure")
          : null;
        if (!target) root.querySelectorAll("section").forEach(
          function (sec) {
            if (!target &&
                (sec.getAttribute("aria-label") || "")
                  .indexOf(en[1]) >= 0) target = sec;
          });
        if (target) target.scrollIntoView(
          { behavior: "smooth", block: "start" });
      });
      nav.appendChild(btn);
    });
    hero.after(nav);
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
      /* fixes-ac 已是本機人物圖的圖也要同步標籤：切換成員後
         figure 標籤可能仍是上一位成員（圖已換、標籤未換） */
      document.querySelectorAll(
        "img[data-ui-fallback],img[src*=\"assets/standee/\"]"
      ).forEach(function (img) {
        syncFallbackLabel(img, img.getAttribute("src") || "");
      });
      transformProfile();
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
    var fb2 = fallbackFor(src, img.alt, img.className, imgCtx(img));
    img.src = fb2; syncFallbackLabel(img, fb2);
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
