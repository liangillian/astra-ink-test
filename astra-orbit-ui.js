/* ASTRA:INK 星軌整合層 20261228ap（ai21，ao 複審 P2 證據謂詞強化在 verify/ak、視覺 P2 保留明標、無 veil 微調）（未部署、deployable:false）
   基準 baseline-ui-prototype-aj-20261228（蓮非常滿意，最低基準）：
   A 舞台沉浸 + C 星軌選單，B 膠片只用於收藏／回憶。
   本層只改呈現與空間選擇，不改存檔、數值、劇情、路由：所有入口
   沿用既有 [data-mh]／.ly-nav／.ly-item[data-tab] 實際點擊。
   素材全用既有本地檔，依原構圖比例呈現，不重生成、不拉伸。
   ai9 修獨立審查 P0/P1：人物圖矩形塊（全域 img 漸層底）、回憶膠片頁
   真整合、星軌對側節點可讀＋頂部膠囊退場、各功能頁深紫／紫膠囊／
   圓角卡／舊圖示底欄（選擇器逐頁實測命中）、主頁裁切與基準文案、
   route fallback、檔案／私聊精確定位、判頁誤標、桌面適配。 */
(function () {
  "use strict";
  if (window.__astraOrbitUI) return;
  var VERSION = "20261228ap";
  var EASE = "cubic-bezier(.22,1,.36,1)";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var MENU = [
    { id: "story",   name: "故事", sub: "FIRST ORBIT · 主線", mh: "story",    nav: "home" },
    { id: "member",  name: "成員", sub: "他們四個人", mh: null },
    { id: "chat",    name: "訊息", sub: "私聊與群組", mh: "chat",    nav: "chat", badge: "chat" },
    { id: "map",     name: "探索", sub: "想去哪裡 · 去找他們", mh: "map", nav: "interact" },
    { id: "music",   name: "音樂", sub: "專輯與單曲", mh: "music",   nav: "collect" },
    { id: "missions",name: "行程", sub: "今天的工作", mh: "missions", nav: "missions", badge: "missions" },
    { id: "collect", name: "回憶", sub: "收藏與膠片", mh: "collect", nav: "collect" },
    { id: "gacha",   name: "抽卡", sub: "星門開啟", mh: "gacha",     nav: "gacha" }
  ];
  var MEMBERS = [
    { id: "viren", name: "陸燼", role: "主唱 · CENTER", img: "assets/daily/lujin-daily-window-book.jpg",
      pos: "50% 22%", line: "「座位留好了。你來，我就唱給你聽。」" },
    { id: "silas", name: "白予澈", role: "隊長 · 製作人", img: "assets/daily/baiyuche-daily-tea.jpg",
      pos: "50% 20%", line: "「茶還熱著。坐下，慢慢說。」" },
    { id: "nova", name: "夏曜安", role: "主舞 · 門面", img: "assets/daily/xiayaoan-daily-cafe.jpg",
      pos: "50% 24%", line: "「草莓蛋糕分你一半，不許拒絕。」" },
    { id: "noir", name: "沈律衡", role: "主 RAPPER · 低音", img: "assets/scene/scene-006d-shenluheng-office-night.jpg",
      pos: "50% 30%", standee: "assets/standee/shenluheng-default.webp",
      line: "「……你來了。軌道我都算好了。」" }
  ];
  /* 回憶膠片影格：基準 aj 同組 CG＋序章留座，圖說不劇透 */
  var FILM = [
    { img: "assets/cg/cg-005-debut-stage.jpg", cap: "出道舞台" },
    { img: "assets/cg/cg-002-first-dinner.jpg", cap: "第一次聚餐" },
    { img: "assets/cg/cg-006-backstage.jpg", cap: "後台" },
    { img: "assets/cg/cg-011-terrace-night.jpg", cap: "露台的夜" },
    { img: "assets/cg/cg-001-prologue-reserved-seat.jpg", cap: "留給你的座位" }
  ];

  /* ---------- 共通品牌樣式：黑銀細光、襯線標題、同一緩動 ---------- */
  var css = [
    ":root{--ai-ink:#07060d;--ai-paper:#f2ecdf;--ai-dim:#a99f88;--ai-gold:#e6d3a3;",
    "--ai-line:rgba(230,211,163,.28);--ai-silver:rgba(220,224,238,.16);--ai-ease:" + EASE + ";",
    "--bg:#07060d;--surface:#0d0b16;--ink-panel:#0d0b16;--ink-panel-2:#100d1a;",
    "--line:rgba(220,224,238,.16);--border:rgba(220,224,238,.16);--dim:#a99f88;",
    "--gold:#e6d3a3;--gold-soft:#e6d3a3}",
    "html,body{background-color:var(--ai-ink)!important;background-image:none!important}",
    "h1,h2{font-family:Georgia,'Songti TC','PMingLiU',serif;font-weight:500;letter-spacing:.06em}",
    /* 全域 fx 層給每張 img 墊紫藍漸層底（人物圖矩形塊、圖示紫方塊的來源）：
       本層全面清除，透明人物圖與圖示直接融入場景 */
    "img{background-image:none!important;background-color:transparent!important}",
    "div.mx-auto{background-image:none!important;background-color:transparent!important}",
    "header,main{background-image:none!important;background-color:transparent!important}",
    "main>div{background-image:none!important}",
    "main button,header button,.ly-sheet button,#astra-chat button,.mom-overlay button:not(.mom-ava){",
    "background-image:none!important;box-shadow:none!important}",
    /* 功能頁共通去紫：圓角卡→髮絲線、紫膠囊→文字線、金色實心 pill→金線描邊 */
    "main article,main section[class*='rounded-'],main div[class*='rounded-3xl'],",
    "main div[class*='rounded-2xl']{background-image:none!important;",
    "background-color:rgba(255,255,255,.02)!important;border:1px solid var(--ai-silver)!important;",
    "border-radius:3px!important;box-shadow:none!important}",
    "main button[class*='rounded-full'],header button[class*='rounded-full']{",
    "border-radius:3px!important;background-color:transparent!important;",
    "border:1px solid rgba(220,224,238,.22)!important;color:#d9d0ba!important;",
    "letter-spacing:.14em;font-weight:500!important}",
    "main button[class*='bg-[#f5c04e]'],main button[class*='bg-[#ff6a2a]'],main .pg-claimall{",
    "color:var(--ai-gold)!important;border-color:var(--ai-line)!important;",
    "background-color:rgba(230,211,163,.06)!important}",
    "main article [class~='bg-[#f5c04e]']{background:linear-gradient(90deg,#a98f5f,#e6d3a3)!important}",
    "main article [class~='bg-[#2c2542]']{background:rgba(255,255,255,.08)!important}",
    "main h2,main h3{font-family:Georgia,'Songti TC',serif;font-weight:500!important;",
    "letter-spacing:.14em;color:var(--ai-paper)}",
    "header{border-bottom:1px solid var(--ai-silver)!important}",
    "header .font-display{font-family:Georgia,serif;font-weight:500!important;letter-spacing:.18em}",
    "header .astra-gear-btn{background:transparent!important;border:1px solid var(--ai-silver)!important}",
    ".fx-orbit-tl,.fx-orbit-br{opacity:.5}",

    /* ===== 主頁：舞台沉浸（取代卡片堆疊） ===== */
    "#astra-main-home.ai-orbit-home{overflow:hidden;background:#07060d}",
    "#astra-main-home.ai-orbit-home .mh-backdrop,#astra-main-home.ai-orbit-home .mh-shade,",
    "#astra-main-home.ai-orbit-home .mh-hero,#astra-main-home.ai-orbit-home .mh-members,",
    "#astra-main-home.ai-orbit-home .mh-menu,#astra-main-home.ai-orbit-home .mh-event,",
    "#astra-main-home.ai-orbit-home .mh-event-real{display:none!important}",
    ".ai-stage{position:absolute;inset:0;overflow:hidden}",
    /* 裁切還原基準：不放大、緩慢微漂移，兩側成員臉部留在畫面內 */
    "#astra-main-home .ai-stage img{width:100%;height:100%;object-fit:cover!important;",
    "background:none!important;object-position:50% 10%;display:block;",
    "filter:brightness(1.08) saturate(1.04);transform:scale(1);",
    "transition:transform 2.4s var(--ai-ease),filter .9s var(--ai-ease);",
    "animation:ai-drift 30s ease-in-out infinite alternate}",
    "@keyframes ai-drift{from{transform:scale(1) translateY(0)}to{transform:scale(1.025) translateY(-.8%)}}",
    ".ai-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,",
    "rgba(5,4,12,.42),transparent 26%,transparent 52%,rgba(5,4,12,.88) 94%)}",
    "#astra-main-home.ai-orbit-open .ai-stage img{filter:brightness(.78) saturate(.95)}",
    "#astra-main-home.ai-leaving .ai-stage img{transform:scale(1.06);filter:brightness(.55)}",
    "#astra-main-home.ai-orbit-home .mh-wrap{position:absolute;inset:0;max-width:none;margin:0;",
    "min-height:0;padding:0;pointer-events:none}",
    /* 頂部還原基準留白：品牌左、貨幣與入口右同列，幽靈文字無膠囊底；
       星軌展開時整排退場 */
    "#astra-main-home.ai-orbit-home .mh-topbar{position:absolute;",
    "top:calc(env(safe-area-inset-top,0px) + 40px);left:22px;right:22px;",
    "display:flex;flex-direction:row;justify-content:space-between;align-items:flex-start;",
    "pointer-events:auto;z-index:6;background:transparent!important;backdrop-filter:none!important;",
    "box-shadow:none!important;border:0!important;",
    "transition:opacity .55s var(--ai-ease),transform .7s var(--ai-ease)}",
    "#astra-main-home.ai-orbit-open .mh-topbar{opacity:0;transform:translateY(-10px);pointer-events:none}",
    "#astra-main-home.ai-orbit-home .fx-emblem{display:none!important}",
    "#astra-main-home.ai-orbit-home .mh-wordmark-main{font-family:Georgia,serif;letter-spacing:.34em;",
    "font-size:15px;color:#fff!important;font-style:normal!important;text-shadow:0 2px 18px #000}",
    "#astra-main-home.ai-orbit-home .mh-wordmark-sub{display:block;letter-spacing:.5em;font-size:9px;",
    "color:#d8c493;margin-top:5px}",
    "#astra-main-home.ai-orbit-home .mh-top-actions{display:flex;gap:14px;align-items:center;",
    "margin-left:auto}",
    "#astra-main-home.ai-orbit-home .mh-capsule,#astra-main-home.ai-orbit-home .mh-icon-btn{",
    "background:transparent!important;border:0!important;border-radius:0!important;padding:6px 0!important;",
    "color:var(--ai-paper);backdrop-filter:none!important;box-shadow:none!important;",
    "font-size:12.5px;letter-spacing:.08em;text-shadow:0 2px 12px #000}",
    "#astra-main-home.ai-orbit-home .mh-plus{display:none!important}",
    "#astra-main-home.ai-orbit-home .cur-ic{width:18px;height:18px}",
    "#astra-main-home.ai-orbit-home .mh-shop-entry strong{letter-spacing:.3em;font-weight:500;font-size:12px}",
    /* 經紀人任務入口：幽靈髮絲線，星軌展開時退場 */
    "#astra-onboard-entry{background:transparent!important;background-image:none!important;",
    "border:1px solid var(--ai-silver)!important;border-radius:3px!important;filter:none!important;",
    "font-weight:500!important;letter-spacing:.14em;color:#efe8d8!important;",
    "transition:opacity .55s var(--ai-ease)}",
    "#astra-onboard-entry img{width:18px;height:18px;object-fit:contain}",
    "body.ai-orbiting #astra-onboard-entry{opacity:0!important;pointer-events:none!important}",
    ".ai-home-copy{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 128px);",
    "z-index:5;transition:opacity .6s var(--ai-ease),transform .8s var(--ai-ease)}",
    "#astra-main-home.ai-orbit-open .ai-home-copy{opacity:0;transform:translateY(26px);pointer-events:none}",
    ".ai-home-copy .ai-kicker{letter-spacing:.42em;font-size:11px;color:var(--ai-gold)}",
    ".ai-home-copy h1{font-size:34px;line-height:1.28;margin:10px 0 8px;color:#fff;text-shadow:0 3px 24px #000}",
    ".ai-home-copy p{margin:0;font-size:14px;line-height:1.7;color:#efe8d8;text-shadow:0 2px 14px #000;max-width:300px}",
    ".ai-line-btn{background:none;border:0;color:#fff;font:inherit;font-size:15px;letter-spacing:.24em;",
    "padding:12px 0;cursor:pointer;text-align:left}",
    ".ai-line-btn i{display:inline-block;width:44px;height:1px;background:var(--ai-gold);",
    "vertical-align:middle;margin-left:12px;position:relative;transition:width .5s var(--ai-ease)}",
    ".ai-line-btn i:after{content:'';position:absolute;right:0;top:-2.5px;width:5px;height:5px;",
    "border-radius:50%;background:#fff;box-shadow:0 0 10px #fff}",
    ".ai-line-btn:active i{width:62px}",
    ".ai-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 110px);",
    "transform:translate(-50%,8px);z-index:120;background:rgba(7,6,13,.92);",
    "border:1px solid var(--ai-line);color:#efe8d8;font-size:13px;letter-spacing:.14em;",
    "padding:10px 18px;border-radius:3px;opacity:0;pointer-events:none;",
    "transition:opacity .45s var(--ai-ease),transform .45s var(--ai-ease)}",
    ".ai-toast.on{opacity:1;transform:translate(-50%,0)}",

    /* ===== 星軌選單（空間選擇，非底部導覽） =====
       8 節點幾何：基準底 168px、ry 54、step .40，對側（d=±4）落在
       bottom≈112px 不沉底、不被核心與前景星飾遮；透明度下限 .56 可讀 */
    "body.mh-open nav[aria-label='主要分頁'],body.mh-open .ly-nav{opacity:0!important;pointer-events:none!important;transform:translateY(14px)}",
    ".ly-nav{transition:opacity .6s var(--ai-ease),transform .8s var(--ai-ease)}",
    ".ai-orbit{position:absolute;inset:0;z-index:8;pointer-events:none}",
    ".ai-orbit.open{pointer-events:auto}",
    ".ai-orbit-dim{position:absolute;inset:0;opacity:0;transition:opacity .8s var(--ai-ease);",
    "background:radial-gradient(ellipse at 50% 78%,transparent 0,rgba(4,3,10,.34) 44%,rgba(4,3,10,.84) 100%),",
    "linear-gradient(180deg,rgba(4,3,10,.55),transparent 30%,transparent 58%,rgba(4,3,10,.72))}",
    ".ai-orbit.open .ai-orbit-dim{opacity:1}",
    ".ai-orbit-svg{position:absolute;left:50%;bottom:-196px;width:660px;height:660px;",
    "transform:translateX(-50%) scale(.55) rotate(-14deg);opacity:0;",
    "transition:transform 1s var(--ai-ease),opacity .7s var(--ai-ease)}",
    ".ai-orbit.open .ai-orbit-svg{transform:translateX(-50%) scale(1) rotate(0);opacity:1}",
    ".ai-node{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 168px);width:66px;",
    "margin-left:-33px;text-align:center;background:none;border:0;color:#e8e0cc;cursor:pointer;padding:6px 0;",
    "font:inherit;transition:transform 1s var(--ai-ease),opacity .6s var(--ai-ease);will-change:transform}",
    ".ai-node .ai-star{display:block;width:9px;height:9px;margin:14px auto 0;background:#fff;",
    "transform:rotate(45deg);box-shadow:0 0 12px var(--ai-gold),0 0 3px #fff;",
    "transition:transform .6s var(--ai-ease)}",
    ".ai-node .ai-node-name{display:block;font-size:12.5px;letter-spacing:.3em;margin-top:7px;",
    "text-indent:.3em;text-shadow:0 2px 10px #000,0 0 16px rgba(0,0,0,.9);transition:opacity .4s}",
    ".ai-node .ai-node-badge{position:absolute;top:0;right:8px;min-width:16px;height:16px;padding:0 4px;",
    "border-radius:999px;background:#e5484d;color:#fff;font-size:10px;line-height:16px}",
    ".ai-node .ai-node-badge[hidden]{display:none}",
    ".ai-node.focus{color:#fff}.ai-node.focus .ai-star{transform:rotate(45deg) scale(1.9)}",
    ".ai-node.focus .ai-node-name{opacity:0}",
    ".ai-node .ai-halo{position:absolute;left:50%;top:14px;width:18px;height:18px;margin-left:-9px;",
    "border-radius:50%;background:radial-gradient(circle,#fff8e6,rgba(230,211,163,0) 70%);",
    "opacity:0;transition:opacity .5s,transform .5s var(--ai-ease)}",
    ".ai-node.focus .ai-halo{opacity:.9;transform:scale(3.2)}",
    ".ai-orbit-label{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 344px);",
    "text-align:center;opacity:0;transform:translateY(14px);pointer-events:none;",
    "transition:.7s var(--ai-ease)}",
    ".ai-orbit.open .ai-orbit-label{opacity:1;transform:none}",
    ".ai-orbit-label b{font-family:Georgia,'Songti TC',serif;font-weight:500;font-size:27px;",
    "letter-spacing:.3em;text-indent:.3em;color:#fff;text-shadow:0 3px 22px #000}",
    ".ai-orbit-label p{margin:8px 0 0;font-size:12.5px;color:#d9d0ba;letter-spacing:.16em;text-shadow:0 2px 12px #000}",
    ".ai-enter{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 300px);",
    "transform:translate(-50%,10px);opacity:0;background:none;border:0;color:var(--ai-gold);",
    "font:inherit;font-size:13px;letter-spacing:.42em;text-indent:.42em;cursor:pointer;padding:12px;",
    "transition:.6s var(--ai-ease)}",
    ".ai-orbit.open .ai-enter{opacity:1;transform:translate(-50%,0)}",
    ".ai-core{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 30px);",
    "transform:translateX(-50%);z-index:12;width:64px;height:64px;border-radius:50%;border:0;",
    "background:none;cursor:pointer;padding:0}",
    ".ai-core img{width:100%;height:100%;object-fit:contain;background:none!important;",
    "filter:drop-shadow(0 0 16px rgba(230,211,163,.55));transition:transform 1s var(--ai-ease)}",
    ".ai-core.open img{transform:rotate(180deg) scale(.82)}",
    ".ai-core-hint{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);",
    "text-align:center;font-size:10px;letter-spacing:.44em;text-indent:.44em;color:#cbbd97;z-index:11;",
    "transition:opacity .5s;pointer-events:none}",

    /* ===== 成員沉浸頁 ===== */
    "#ai-member{position:fixed;inset:0;width:100dvw;height:100dvh;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;overflow:hidden!important;z-index:90;background:#07060d;opacity:0;pointer-events:none;",
    "transform:scale(1.04);transition:opacity .7s var(--ai-ease),transform .9s var(--ai-ease)}",
    "#ai-member.on{opacity:1;pointer-events:auto;transform:scale(1)}",
    "#ai-member .ai-member-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover!important;background:none!important;",
    "transition:opacity .55s var(--ai-ease),transform 1.2s var(--ai-ease)}",
    /* 沈律衡人物圖：透明底直接入場景，無矩形塊（基準 06 幾何） */
    "#ai-member .ai-member-standee{position:absolute;right:-30px;bottom:110px;height:62%;opacity:0;",
    "background:none!important;background-image:none!important;background-color:transparent!important;",
    "filter:drop-shadow(0 18px 34px rgba(0,0,0,.55));",
    "transition:opacity .8s var(--ai-ease);pointer-events:none}",
    ".ai-member-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,",
    "rgba(5,4,12,.35),transparent 26%,transparent 42%,rgba(5,4,12,.92) 88%)}",
    ".ai-back{position:absolute;top:calc(env(safe-area-inset-top,0px) + 36px);left:14px;z-index:6;",
    "background:none;border:0;color:#efe8d8;font:inherit;font-size:13px;letter-spacing:.3em;",
    "cursor:pointer;padding:12px;text-shadow:0 2px 12px #000}",
    ".ai-member-copy{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 168px);z-index:4}",
    ".ai-member-copy .ai-role{letter-spacing:.42em;font-size:11px;color:var(--ai-gold)}",
    ".ai-member-copy h2{font-size:44px;margin:8px 0 6px;color:#fff;text-shadow:0 3px 26px #000}",
    ".ai-member-copy p{margin:0;font-size:14px;line-height:1.75;color:#f2ecdf;",
    "text-shadow:0 2px 14px #000;max-width:310px}",
    ".ai-member-meta{margin-top:12px;font-size:12px;letter-spacing:.18em;color:#d9d0ba}",
    ".ai-member-meta b{color:#fff;font-weight:500}",
    ".ai-member-actions{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 118px);",
    "display:flex;gap:26px;z-index:5}",
    ".ai-member-actions button{background:none;border:0;border-bottom:1px solid var(--ai-line);",
    "color:#fff;font:inherit;font-size:13px;letter-spacing:.28em;padding:8px 2px;cursor:pointer}",
    ".ai-member-nav{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 66px);",
    "display:flex;gap:20px;z-index:5}",
    ".ai-member-nav button{background:none;border:0;color:#a99f88;font:inherit;font-size:13px;",
    "letter-spacing:.28em;padding:10px 2px;cursor:pointer;position:relative}",
    ".ai-member-nav button.on{color:#fff}",
    ".ai-member-nav button.on:after{content:'';position:absolute;left:50%;bottom:2px;width:4px;height:4px;",
    "margin-left:-2px;border-radius:50%;background:var(--ai-gold);box-shadow:0 0 8px var(--ai-gold)}",
    ".ai-side{position:absolute;top:0;bottom:210px;width:70px;z-index:3;background:none;border:0;cursor:pointer}",
    ".ai-side.prev{left:0}.ai-side.next{right:0}",

    /* ===== 回憶膠片頁（基準 07：齒孔連續、16/9 影格、圖說左下） ===== */
    "#ai-film{position:fixed;inset:0;z-index:95;background:linear-gradient(180deg,#0b0a12,#050408);",
    "opacity:0;pointer-events:none;transform:scale(1.03);",
    "transition:opacity .7s var(--ai-ease),transform .9s var(--ai-ease)}",
    "#ai-film.on{opacity:1;pointer-events:auto;transform:scale(1)}",
    ".ai-film-head{position:absolute;top:calc(env(safe-area-inset-top,0px) + 96px);left:24px;right:24px;z-index:3}",
    ".ai-film-head h2{font-size:28px;letter-spacing:.24em;margin:0;color:#fff}",
    ".ai-film-head p{margin:6px 0 0;font-size:12.5px;letter-spacing:.24em;color:#c9bfa5}",
    ".ai-film-scroll{position:absolute;top:196px;bottom:104px;left:0;right:0;overflow-y:auto;",
    "scrollbar-width:none;-webkit-overflow-scrolling:touch}",
    ".ai-film-scroll::-webkit-scrollbar{display:none}",
    ".ai-film-track{display:flex;flex-direction:column;gap:14px;padding:6px 34px 26px;",
    "max-width:640px;margin:0 auto}",
    ".ai-film-frame{position:relative;margin:0;background:#050408;padding:10px 0}",
    ".ai-film-frame:before,.ai-film-frame:after{content:'';position:absolute;top:0;bottom:0;width:16px;",
    "background:repeating-linear-gradient(180deg,#1c1a24 0 10px,#050408 10px 22px)}",
    ".ai-film-frame:before{left:-24px}.ai-film-frame:after{right:-24px}",
    ".ai-film-frame img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover!important;",
    "background:none!important}",
    ".ai-film-frame figcaption{position:absolute;left:14px;bottom:20px;font-size:13px;",
    "letter-spacing:.24em;color:#f2ecdf;text-shadow:0 2px 12px #000}",
    ".ai-film-foot{position:absolute;left:24px;right:24px;",
    "bottom:calc(env(safe-area-inset-bottom,0px) + 34px);display:flex;",
    "justify-content:space-between;align-items:center;z-index:3}",
    ".ai-film-foot button{background:none;border:0;border-bottom:1px solid var(--ai-line);",
    "color:#fff;font:inherit;font-size:13px;letter-spacing:.28em;padding:8px 2px;cursor:pointer}",

    /* ===== 功能頁底欄：黑銀細光、星芒指示（選擇器實測命中） ===== */
    "nav:has(>.ly-nav){background:rgba(7,6,13,.94)!important;background-image:none!important;",
    "border-top:1px solid var(--ai-silver)!important;box-shadow:none!important;backdrop-filter:blur(10px)}",
    "body .ly-nav{background:none!important;background-image:none!important}",
    "body .ly-nav button{background:none!important;background-image:none!important;",
    "border:0!important;border-radius:0!important;box-shadow:none!important;color:#8f8672!important;",
    "position:relative;transition:color .45s var(--ai-ease)}",
    ".ly-nav button .ly-zh{letter-spacing:.24em;font-weight:500}",
    ".ly-nav button .ly-en{letter-spacing:.3em;opacity:.55}",
    "body .ly-nav button.ly-on,body .ly-nav button[aria-current='page']{color:#fff!important}",
    ".ly-nav button.ly-on:after,.ly-nav button[aria-current='page']:after{content:'';position:absolute;",
    "left:50%;bottom:4px;width:4px;height:4px;margin-left:-2px;transform:rotate(45deg);",
    "background:var(--ai-gold);box-shadow:0 0 9px var(--ai-gold)}",
    ".ly-nav button img.fx-nav-icon{background:none!important;filter:saturate(.45) brightness(.92)}",
    ".ly-nav button.ly-on img.fx-nav-icon{filter:saturate(.9) drop-shadow(0 0 8px rgba(230,211,163,.5))}",

    /* 頁面進場：連續動態（淡入＋微升，不跳切） */
    "@keyframes ai-page-in{from{opacity:.25;transform:translateY(10px)}to{opacity:1;transform:none}}",
    "body.ai-page-enter main{animation:ai-page-in .65s var(--ai-ease)}",

    /* ===== 劇情列表（story-new shell；播放器演出不動，D1 未批准） ===== */
    ".snp-select{background-color:#07060d!important;",
    "background-image:linear-gradient(180deg,rgba(5,4,12,.66),rgba(5,4,12,.9))!important}",
    ".snp-sub{color:var(--ai-gold)!important;letter-spacing:.42em!important}",
    ".snp-continue{background:transparent!important;background-image:none!important;",
    "border:1px solid var(--ai-line)!important;border-radius:3px!important;color:#fff!important;",
    "letter-spacing:.2em;box-shadow:none!important}",
    ".snp-tabs{border-bottom:1px solid var(--ai-silver)}",
    ".snp-tab{background:transparent!important;background-image:none!important;border:0!important;",
    "border-bottom:1px solid transparent!important;border-radius:0!important;color:#a99f88!important;",
    "letter-spacing:.3em;font-family:Georgia,'Songti TC',serif;box-shadow:none!important}",
    ".snp-tab.on{color:#fff!important;border-bottom-color:var(--ai-gold)!important}",
    ".snp-row{border-bottom:1px solid var(--ai-silver)!important;background:transparent!important;",
    "background-image:none!important;border-radius:0!important;box-shadow:none!important}",
    ".snp-row .t{font-family:Georgia,'Songti TC',serif;letter-spacing:.08em;font-weight:500!important}",
    ".snp-row.locked{opacity:.45}",
    "#sn-nav a{background:transparent!important;border:1px solid var(--ai-silver);color:#d9d0ba!important;",
    "letter-spacing:.14em}",
    "#sn-nav a.read{border-color:var(--ai-line);color:var(--ai-gold)!important}",

    /* ===== 私聊／訊息：髮絲線列表、銀環頭像、墨色氣泡 ===== */
    "#astra-chat>div{background:#07060d!important;background-image:none!important}",
    "#astra-chat .ac-listview,#astra-chat .ac-wrap{background:linear-gradient(180deg,#0b0a14,#07060d)!important}",
    "#astra-chat .ac-head{background:transparent!important;background-image:none!important;",
    "border-bottom:1px solid var(--ai-silver)!important}",
    "#astra-chat .ac-head-main{font-family:Georgia,'Songti TC',serif;letter-spacing:.14em}",
    "#astra-chat .ac-wordmark-sub{color:#d8c493!important;letter-spacing:.5em}",
    "#astra-chat .ac-round-btn,#astra-chat .ac-iconbtn{background:transparent!important;",
    "border:1px solid var(--ai-silver)!important;color:#efe8d8!important}",
    "#astra-chat .ac-memory-btn{background:transparent!important;border:1px solid var(--ai-line)!important;",
    "border-radius:3px!important;color:var(--ai-gold)!important;letter-spacing:.2em}",
    /* 群組橢圓圖卡分頁 → 文字分頁 */
    "#astra-chat .ac-tab-btn{background:transparent!important;border:0!important;",
    "border-bottom:1px solid transparent!important;border-radius:0!important;height:auto!important;",
    "padding:12px 0!important;color:#a99f88;letter-spacing:.34em;text-indent:.34em;",
    "font-family:Georgia,'Songti TC',serif;font-size:14px}",
    "#astra-chat .ac-tab-btn img{display:none!important}",
    "#astra-chat .ac-tab-btn:after{content:attr(aria-label)}",
    "#astra-chat .ac-tab-btn.on{color:#fff;border-bottom-color:var(--ai-gold)!important}",
    "#astra-chat .ac-sec-slash{background:var(--ai-silver)!important;height:1px!important}",
    "#astra-chat .ac-sec-name{letter-spacing:.3em;color:#d9d0ba}",
    "#astra-chat .ac-row{border-bottom:1px solid rgba(220,224,238,.1)!important;",
    "background:transparent!important;background-image:none!important;border-radius:0!important;",
    "box-shadow:none!important}",
    "#astra-chat .ac-main{background:transparent!important;background-image:none!important}",
    "#astra-chat .ac-name{font-family:Georgia,'Songti TC',serif;letter-spacing:.1em;font-weight:500!important}",
    "#astra-chat .ac-ava-wrap{background:none!important;background-image:none!important;",
    "border:1px solid var(--ai-line)!important;border-radius:50%!important;box-shadow:none!important;",
    "padding:2px!important}",
    "#astra-chat .ac-ava-wrap:before,#astra-chat .ac-ava-wrap:after{display:none!important}",
    "#astra-chat .ac-avatar{border:0!important;border-radius:50%!important;box-shadow:none!important;",
    "background:none!important}",
    "#astra-chat .ac-msgs{background:transparent!important;background-image:none!important}",
    "#astra-chat .ac-day{color:#a99f88!important;letter-spacing:.3em}",
    "#astra-chat .ac-bubble{background:rgba(255,255,255,.04)!important;border-radius:3px 14px 14px 14px!important;",
    "box-shadow:none!important;border:1px solid rgba(220,224,238,.14)!important;color:#f2ecdf!important}",
    "#astra-chat .ac-msg.me .ac-bubble,#astra-chat .ac-msg.self .ac-bubble{",
    "border-radius:14px 3px 14px 14px!important;border-color:var(--ai-line)!important;",
    "background:rgba(230,211,163,.07)!important}",
    "#astra-chat .ac-chip{background:transparent!important;border:1px solid rgba(220,224,238,.22)!important;",
    "border-radius:3px!important;color:#d9d0ba!important;letter-spacing:.16em}",
    "#astra-chat .ac-inputbar{background:rgba(7,6,13,.94)!important;",
    "border-top:1px solid var(--ai-silver)!important}",
    "#astra-chat .ac-inputbar input,#astra-chat .ac-inputbar textarea{",
    "background:rgba(255,255,255,.04)!important;border:1px solid rgba(220,224,238,.16)!important;",
    "border-radius:3px!important;color:#f2ecdf!important}",
    "#astra-chat .ac-send{background:transparent!important;border:1px solid var(--ai-line)!important;",
    "border-radius:3px!important;color:var(--ai-gold)!important;letter-spacing:.3em}",
    "#astra-chat .ac-search input{background:rgba(255,255,255,.04)!important;",
    "border:1px solid rgba(220,224,238,.16)!important;border-radius:3px!important}",

    /* ===== 朋友圈：滿版、髮絲分隔（非膠片） ===== */
    ".mom-overlay{position:fixed!important;inset:0!important;width:100%!important;",
    "height:100dvh!important;border-radius:0!important;background:#07060d!important;",
    "background-image:none!important}",
    ".mom-sheet{width:100%!important;max-width:560px;margin:0 auto;",
    "background:linear-gradient(180deg,#0b0a14,#07060d)!important}",
    ".mom-head h2,.mom-head h3{font-family:Georgia,'Songti TC',serif;letter-spacing:.2em;font-weight:500!important}",
    ".mom-close{background:transparent!important;border:1px solid var(--ai-silver)!important;color:#efe8d8!important}",
    ".mom-sched{color:#a99f88!important;letter-spacing:.1em}",
    ".mom-tabs{background:transparent!important;background-image:none!important;",
    "border-top:1px solid var(--ai-silver);border-bottom:1px solid var(--ai-silver)}",
    ".mom-tabs button{background:transparent!important;border:0!important;",
    "border-bottom:1px solid transparent!important;border-radius:0!important;color:#a99f88!important;",
    "letter-spacing:.26em;box-shadow:none!important}",
    ".mom-tabs button.on,.mom-tabs button.active,.mom-tabs button[aria-selected='true']{",
    "color:#fff!important;border-bottom-color:var(--ai-gold)!important;background:transparent!important}",
    ".mom-person img{border-radius:50%!important;border:1px solid var(--ai-silver)}",
    ".mom-post{border-bottom:1px solid rgba(220,224,238,.12)!important;background:transparent!important;",
    "background-image:none!important;border-radius:0!important;box-shadow:none!important}",
    ".mom-name{font-family:Georgia,'Songti TC',serif;letter-spacing:.1em;font-weight:500!important;",
    "background:transparent!important;color:#f2ecdf!important}",
    ".mom-badge{background:transparent!important;border:1px solid var(--ai-silver)!important;",
    "border-radius:3px!important;color:#a99f88!important}",
    ".mom-badge.pub{border-color:var(--ai-line)!important;color:var(--ai-gold)!important}",
    ".mom-imgs img,.mom-fig img{border-radius:2px!important}",
    ".mom-fig{background:#050408!important;border:1px solid var(--ai-silver)!important;",
    "border-radius:2px!important}",
    ".mom-ava{background-color:transparent!important;",
    "border:1px solid var(--ai-line)!important;box-shadow:none!important}",
    ".mom-comments{background:transparent!important;border:0!important;",
    "border-left:1px solid var(--ai-silver)!important;border-radius:0!important}",

    /* ===== 抽卡：星門情境、文字線分頁 ===== */
    ".pg-gacha{background:linear-gradient(180deg,#0b0a14,#07060d)!important}",
    ".gacha-tabbar{background:transparent!important;background-image:none!important;",
    "border-bottom:1px solid var(--ai-silver)}",
    ".gacha-tab{background:transparent!important;background-image:none!important;border:0!important;",
    "border-bottom:1px solid transparent!important;border-radius:0!important;box-shadow:none!important;",
    "color:#a99f88!important;letter-spacing:.26em;font-family:Georgia,'Songti TC',serif;font-weight:500!important}",
    ".gacha-tab.on,.gacha-tab.active,.gacha-tab[aria-selected='true']{background:transparent!important;",
    "color:#fff!important;border-bottom-color:var(--ai-gold)!important}",
    "main .pg-gacha-hero{border-radius:2px!important;background-color:#050408!important}",
    ".gacha-hero-img{border-radius:0!important}",
    ".gacha-poolchip{background:transparent!important;background-image:none!important;",
    "border:1px solid rgba(220,224,238,.22)!important;border-radius:3px!important;",
    "color:#d9d0ba!important;letter-spacing:.1em;font-weight:500!important;box-shadow:none!important}",
    ".gacha-poolchip[class*='bg-[#f5c04e]']{color:var(--ai-gold)!important;",
    "border-color:var(--ai-line)!important;background-color:rgba(230,211,163,.06)!important}",
    ".gacha-thumb{border-radius:2px!important;border:1px solid var(--ai-silver)}",

    /* ===== 探索：場景全幅＋文字行（非圓角卡堆疊） ===== */
    ".mg-gate-card{border-radius:2px!important;border:1px solid var(--ai-silver)!important;",
    "background:#050408!important;background-image:none!important;box-shadow:none!important;overflow:hidden}",
    ".mg-gate-card img.mg-gate-banner{width:100%;height:196px;object-fit:cover!important;",
    "background:none!important;transition:transform 1.4s var(--ai-ease)}",
    ".mg-gate-card:nth-child(2) img.mg-gate-banner{object-position:50% 78%}",
    ".mg-gate-card:active img{transform:scale(1.045)}",
    ".mgx-hub{background:transparent!important;border:0!important}",
    ".mgx-hub-grid{display:block!important}",
    ".mgx-hub-card{width:100%;display:flex!important;justify-content:space-between;align-items:center;",
    "background:transparent!important;background-image:none!important;border:0!important;",
    "border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "box-shadow:none!important;padding:17px 4px!important;text-align:left}",
    ".mgx-hub-zh{font-family:Georgia,'Songti TC',serif;letter-spacing:.18em;color:#f2ecdf;",
    "font-weight:500!important}",
    ".mgx-hub-en{color:var(--ai-gold)!important;letter-spacing:.34em;font-size:10px;order:2}",

    /* ===== 行程／活動：文字行、髮絲線 ===== */
    ".pg-missions{background:linear-gradient(180deg,#0b0a14,#07060d)!important}",
    ".aef-btn{background:transparent!important;background-image:none!important;border:0!important;",
    "border-bottom:1px solid rgba(220,224,238,.12)!important;border-radius:0!important;",
    "box-shadow:none!important;letter-spacing:.08em;color:#efe8d8!important;font-weight:500!important}",
    ".aef-btn img{filter:saturate(.5) brightness(.95)}",
    ".aef-archive{border-bottom:1px solid var(--ai-silver);color:#a99f88;letter-spacing:.1em}",
    "main .pg-balance{background-color:transparent!important;border-radius:3px!important}",
    ".pg-balance .font-display{font-family:Georgia,serif;font-weight:500!important}",
    "body[data-ai-page='missions'] main article{background-color:transparent!important;",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important}",

    /* ===== 收藏 sheet：滿版黑銀清單；膠片齒孔只給回憶 ===== */
    ".ly-sheet-wrap{background:rgba(4,3,10,.74)!important;background-image:none!important;padding:0!important}",
    ".ly-sheet{width:100%!important;max-width:560px;margin:0 auto;",
    "background:linear-gradient(180deg,#0c0a14,#07060d)!important;",
    "border-top:1px solid var(--ai-line)!important;border-radius:0!important;box-shadow:none!important}",
    ".pg-collect-hero{background:transparent!important;background-image:none!important;",
    "border:0!important;border-radius:0!important;box-shadow:none!important}",
    ".ly-sheet h2{font-family:Georgia,'Songti TC',serif;font-weight:500!important;letter-spacing:.3em}",
    ".ly-close{background:transparent!important;border:1px solid var(--ai-silver)!important;",
    "color:#efe8d8!important}",
    ".ly-items{display:block!important}",
    ".ly-item{width:100%;display:block;text-align:left;background:transparent!important;",
    "background-image:none!important;border:0!important;",
    "border-bottom:1px solid rgba(220,224,238,.12)!important;border-radius:0!important;",
    "box-shadow:none!important;padding:16px 22px!important;color:#f2ecdf!important}",
    ".ly-item b{font-family:Georgia,'Songti TC',serif;font-weight:500!important;",
    "letter-spacing:.16em;font-size:16px!important}",
    ".ly-item b svg{color:var(--ai-gold)!important}",
    ".ly-item span{color:#a99f88!important;font-weight:400!important}",
    ".ly-item[data-ai-kind='memories']{position:relative;padding-left:36px!important;",
    "padding-right:36px!important;background:#050408!important}",
    ".ly-item[data-ai-kind='memories']:before,.ly-item[data-ai-kind='memories']:after{content:'';",
    "position:absolute;top:0;bottom:0;width:13px;z-index:2;",
    "background:repeating-linear-gradient(180deg,#1c1a24 0 9px,#050408 9px 20px)}",
    ".ly-item[data-ai-kind='memories']:before{left:4px}",
    ".ly-item[data-ai-kind='memories']:after{right:4px}",


    /* ===== specificity 升級：既有 fx 層同權重 !important 且注入較晚，
       本塊以更高權重確保去紫真的命中（逐頁實測） ===== */
    "body main button,body header button,body .ly-sheet button,body #astra-chat button,",
    "body .mom-overlay button:not(.mom-ava){background-image:none!important;box-shadow:none!important}",
    "body main article,body main section[class*='rounded-'],body main div[class*='rounded-3xl'],",
    "body main div[class*='rounded-2xl']{background-image:none!important;",
    "background-color:rgba(255,255,255,.02)!important;border-color:var(--ai-silver)!important;",
    "border-radius:3px!important;box-shadow:none!important}",
    "body main button[class*='rounded-full'],body header button[class*='rounded-full']{",
    "border-radius:3px!important;background-color:transparent!important;color:#d9d0ba!important}",
    "body main button[class*='bg-[#f5c04e]'],body main button[class*='bg-[#ff6a2a]'],",
    "body main .pg-claimall{color:var(--ai-gold)!important;",
    "background-color:rgba(230,211,163,.06)!important;border:1px solid var(--ai-line)!important}",
    "body nav .ly-nav button{background:none!important;background-image:none!important;",
    "border-radius:0!important;color:#8f8672!important}",
    "body nav .ly-nav button.ly-on{color:#fff!important;background:none!important;",
    "background-image:none!important}",
    "body main .gacha-tab{background:transparent!important;background-image:none!important;",
    "border-radius:0!important;color:#a99f88!important}",
    "body main .gacha-tab.on,body main .gacha-tab.active{color:#fff!important}",
    "body main .gacha-poolchip{background:transparent!important;background-image:none!important;",
    "border-radius:3px!important;color:#d9d0ba!important}",
    "body main .gacha-poolchip[class*='bg-[#f5c04e]']{color:var(--ai-gold)!important;",
    "background-color:rgba(230,211,163,.06)!important}",
    "body main .pg-gacha-hero{border-radius:2px!important;background-color:#050408!important;min-height:340px}",
    "body main .gacha-hero-img{position:absolute;right:0;top:0;height:100%;width:64%;",
    "object-fit:cover!important;border-radius:0!important}",
    "body .ly-sheet-wrap.open{padding:0!important;background:rgba(4,3,10,.74)!important;",
    "background-image:none!important}",
    "body .ly-sheet{width:100vw!important;max-width:560px!important;left:0!important;right:auto!important;flex:none!important;",
    "background:linear-gradient(180deg,#0c0a14,#07060d)!important;border-radius:0!important}",
    "body .ly-sheet .ly-items{display:block!important}",
    "body .ly-sheet .ly-item{width:100%;display:block;background:transparent!important;",
    "background-image:none!important;border:0!important;",
    "border-bottom:1px solid rgba(220,224,238,.12)!important;border-radius:0!important;",
    "padding:16px 22px!important;color:#f2ecdf!important;box-shadow:none!important}",
    "body .ly-sheet .ly-item[data-ai-kind='memories']{background:#050408!important;",
    "padding-left:36px!important;padding-right:36px!important}",
    "body .ly-sheet .pg-collect-hero{background:transparent!important;background-image:none!important;",
    "border:0!important;border-radius:0!important}",
    "body .mom-overlay{position:fixed!important;inset:0!important;width:100vw!important;max-width:none!important;left:0!important;",
    "height:100dvh!important;border-radius:0!important;background:#07060d!important;",
    "background-image:none!important}",
    "body .mom-sheet{width:100vw!important;max-width:560px!important;margin:0 auto;",
    "background:linear-gradient(180deg,#0b0a14,#07060d)!important}",
    "body .mom-tabs{background:transparent!important;background-image:none!important}",
    "body .mom-tabs button{background:transparent!important;background-image:none!important;",
    "border-radius:0!important;color:#a99f88!important}",
    "body .mom-tabs button.on,body .mom-tabs button.active{color:#fff!important;",
    "background:transparent!important;background-image:none!important}",
    "body main .mgx-hub-card{background:transparent!important;background-image:none!important;",
    "border-radius:0!important}",
    "body main .aef-btn{background:transparent!important;background-image:none!important;",
    "border-radius:0!important;color:#efe8d8!important}",

    "body .ly-sheet .ly-item{height:auto!important;min-height:0!important;aspect-ratio:auto!important;",
    "flex-direction:column!important;justify-content:flex-start!important;gap:4px}",
    "body .ly-sheet .ly-item:focus-visible{outline:1px solid var(--ai-line);outline-offset:-1px}",
    "body .ly-sheet>*:not(.ly-items):not(.pg-collect-hero) img{border-radius:2px!important}",
    /* 經紀人任務：移出頂部留白，作品牌下方文字入口；星軌展開退場 */
    "#astra-main-home #astra-onboard-entry{position:absolute;left:22px;",
    "top:calc(env(safe-area-inset-top,0px) + 122px);width:auto!important;",
    "padding:7px 2px!important;border:0!important;border-bottom:1px solid var(--ai-line)!important;",
    "border-radius:0!important;font-size:12.5px;pointer-events:auto;z-index:6}",
    "body .ai-home-music{background:rgba(7,6,13,.34)!important;background-image:none!important;",
    "border:1px solid var(--ai-silver)!important;transition:opacity .55s var(--ai-ease)}",
    "body.ai-orbiting .ai-home-music{opacity:0!important;pointer-events:none!important}",

    "body main .gacha-tab[aria-selected='true']{color:#fff!important;",
    "border-bottom:1px solid var(--ai-gold)!important;background:transparent!important}",
    "body main .pg-gacha-hero>span{background:linear-gradient(90deg,rgba(5,4,11,.94) 34%,rgba(5,4,11,.35) 72%,transparent)!important;z-index:1}",
    "body main .gacha-hero-img{z-index:0}",
    "body main .pg-gacha-hero .text-\\[#ffd98a\\]{color:#d9d0ba!important;font-weight:500!important}",
    ".mom-sched>*{background:transparent!important;background-image:none!important;",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "color:#d9d0ba!important}",

    "body .ly-sheet .ly-item b{display:flex!important;flex-direction:row!important;align-items:center!important;gap:10px}",
    "body .ly-sheet .ly-item span{margin-top:6px!important}",

    /* ===== ai10 複審殘留 P0：底層清紫／fx 前景退場 =====
       body::before 是整屏深紫星軌底圖（功能頁下方四分之一紫帶來源），
       #fx-frame 是 z54 前景星環（遮星軌節點／底欄／各頁右緣） */
    "body::before,body::after{background-image:linear-gradient(180deg,#0b0a14,#07060d)!important;",
    "background-color:#07060d!important}",
    "#fx-frame{display:none!important}",
    ".fx-orbit-tl,.fx-orbit-br{display:none!important}",
    /* 功能頁內容區撐滿 main，不留紫帶空帶 */
    "body main{display:flex!important;flex-direction:column!important}",
    "body main>div{flex:1 1 auto!important;min-height:0!important;height:auto!important;max-height:none!important;",
    "background-image:linear-gradient(180deg,#0b0a14,#07060d)!important}",
    "body main{background-image:none!important;background-color:transparent!important}",
    /* 膠片頁底層不透：收藏 sheet 不得透出 */
    "body #ai-film{background-color:#050408!important;z-index:120!important}",
    "body.ai-film-open .ly-sheet-wrap{visibility:hidden!important}",
    /* 主頁頂部：寬度不溢出、入口收斂、任務文字行不橫過人物 */
    "body #astra-main-home.ai-orbit-home .mh-topbar{left:22px!important;right:22px!important;",
    "width:auto!important;max-width:none!important}",
    "body #astra-main-home.ai-orbit-home .mh-top-actions{gap:10px!important}",
    "body #astra-main-home.ai-orbit-home .mh-capsule,",
    "body #astra-main-home.ai-orbit-home .mh-icon-btn{width:auto!important;min-width:0!important;",
    "height:34px!important;padding:4px 0!important}",
    "body #astra-main-home.ai-orbit-home .mh-icon-btn{width:30px!important}",
    "body #astra-main-home #astra-onboard-entry{top:calc(env(safe-area-inset-top,0px) + 116px)!important;",
    "left:22px!important;background:transparent!important;background-image:none!important;",
    "border:0!important;border-bottom:1px solid var(--ai-line)!important;border-radius:0!important;",
    "box-shadow:none!important;padding:6px 2px!important}",
    "body .ai-home-music{position:absolute!important;right:22px!important;",
    "top:calc(env(safe-area-inset-top,0px) + 112px)!important;width:38px!important;height:38px!important;",
    "border-radius:50%!important;color:#efe8d8!important;z-index:6}",
    /* 星軌節點：不貼邊、標籤可讀 */
    "body .ai-node{width:60px;margin-left:-30px}",
    "body .ai-node .ai-node-name{font-size:12px;letter-spacing:.24em;text-indent:.24em;",
    "color:#efe8d8;text-shadow:0 1px 8px #000,0 0 14px #000,0 2px 4px #000}",
    /* 音樂：紫播放卡／紫水晶分頁 → 黑銀髮絲線 */
    "body .ai-subtab{background:transparent!important;background-image:none!important;border:0!important;",
    "border-bottom:1px solid transparent!important;border-radius:0!important;color:#a99f88!important;",
    "letter-spacing:.26em;font-family:Georgia,'Songti TC',serif;font-weight:500!important;",
    "box-shadow:none!important}",
    "body .pg-music section,body .pg-music article{background-image:none!important;",
    "background-color:rgba(255,255,255,.02)!important;border:1px solid var(--ai-silver)!important;",
    "border-radius:3px!important;box-shadow:none!important}",
    "body .pg-music article{border:0!important;border-bottom:1px solid var(--ai-silver)!important;",
    "border-radius:0!important;background-color:transparent!important}",
    "body .pg-music input[type='range']{accent-color:#e6d3a3}",
    /* 抽卡 hero：圖上文下，文字不壓白圖 */
    "body main .pg-gacha-hero{display:flex!important;flex-direction:column!important;",
    "min-height:0!important;height:auto!important;background:#050408!important;",
    "border:1px solid var(--ai-silver)!important;border-radius:2px!important}",
    "body main .pg-gacha-hero .gacha-hero-img{position:relative!important;order:0;",
    "width:100%!important;height:196px!important;right:auto!important;top:auto!important;",
    "object-fit:cover!important;object-position:50% 30%!important;filter:brightness(.92)!important}",
    "body main .pg-gacha-hero>span{position:relative!important;order:1;inset:auto!important;",
    "width:100%!important;height:auto!important;background:#07060d!important;",
    "background-image:none!important;padding:16px 18px 18px!important}",
    "body main .gacha-tabbar{background:transparent!important;background-color:transparent!important;",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important}",
    /* 探索：標籤還原、hub 空框收成文字行 */
    "body .mg-gate-card{position:relative!important;height:168px!important}",
    "body .mg-gate-card img.mg-gate-banner{height:168px!important;filter:brightness(.82)}",
    "body .mg-gate-card .astra-gate-label{display:block!important;position:absolute!important;",
    "left:18px!important;bottom:14px!important;width:auto!important;height:auto!important;",
    "font-family:Georgia,'Songti TC',serif;font-size:20px;letter-spacing:.24em;color:#fff!important;",
    "text-shadow:0 2px 14px #000;opacity:1!important;visibility:visible!important;z-index:2}",
    "body .mgx-hub-card{height:auto!important;min-height:0!important;aspect-ratio:auto!important;",
    "background-image:none!important;background-color:transparent!important}",
    "body .mgx-hub-card img{display:none!important}",
    /* 收藏：圓角 hero／紫膠囊／華麗徽章 → 黑銀清單 */
    "body .ly-sheet .pg-collect-hero{background-image:none!important;background-color:transparent!important;",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "height:auto!important;min-height:0!important;padding:18px 22px 14px!important}",
    "body .ly-sheet .ly-close{background:transparent!important;background-image:none!important;",
    "border:1px solid var(--ai-silver)!important;border-radius:3px!important;color:#efe8d8!important;",
    "width:38px!important;height:38px!important;box-shadow:none!important}",
    "body .ly-sheet .astra-gear-btn{background:transparent!important;background-image:none!important;",
    "border:1px solid var(--ai-silver)!important;border-radius:3px!important;",
    "width:38px!important;height:38px!important;box-shadow:none!important}",
    "body .ly-sheet .mgx-hub{padding:0 22px!important}",
    "body .ly-sheet .mgx-hub-card{padding:15px 0!important;border-bottom:1px solid var(--ai-silver)!important}",
    "body .ly-sheet .ly-item{border:0!important;",
    "border-bottom:1px solid rgba(220,224,238,.12)!important;border-radius:0!important;",
    "background-color:transparent!important;box-shadow:none!important}",
    "body .ly-sheet .ly-item::before,body .ly-sheet .ly-item::after{box-shadow:none!important}",
    "body .ly-sheet .ly-item[data-ai-kind='memories']{background-color:#050408!important}",
    /* 朋友圈：標題不壓頭圖、空頭像還原、照片不 pillarbox */
    "body .mom-cover{position:relative!important;height:124px!important;overflow:hidden!important}",
    "body .mom-cover>img{width:100%!important;height:100%!important;object-fit:cover!important;",
    "object-position:50% 38%!important;background-image:none!important;filter:brightness(.72)}",
    "body .mom-cover::after{content:'';position:absolute;inset:0;pointer-events:none;",
    "background:linear-gradient(180deg,rgba(5,4,12,.52),transparent 45%,rgba(5,4,12,.78))}",
    "body .mom-head{position:absolute!important;left:20px!important;right:20px!important;",
    "bottom:12px!important;top:auto!important;z-index:3}",
    "body .mom-head h3{color:#fff!important;text-shadow:0 2px 16px #000}",
    "body .mom-head p{color:#e8e0cc!important;text-shadow:0 2px 12px #000}",
    "body .mom-overlay button.mom-ava{background-size:cover!important;background-position:center!important;",
    "border-radius:50%!important;border:1px solid var(--ai-line)!important}",
    "body .mom-fig{border:0!important;background:#050408!important}",
    "body .mom-fig img,body .mom-imgs img{width:100%!important;height:auto!important;",
    "aspect-ratio:4/5;object-fit:cover!important;object-position:50% 22%!important;",
    "background-image:none!important;background-color:#050408!important}",
    /* 底欄：華麗徽章 → 黑銀星芒，英文不裁切 */
    "body nav:has(>.ly-nav){background:rgba(7,6,13,.96)!important;background-image:none!important;",
    "border-top:1px solid var(--ai-silver)!important}",
    "body .ly-nav{height:auto!important;min-height:62px;padding:6px 2px calc(env(safe-area-inset-bottom,0px) + 6px)!important;",
    "background:none!important;background-image:none!important}",
    "body .ly-nav button{display:flex!important;flex-direction:column!important;align-items:center!important;",
    "justify-content:flex-start!important;gap:3px;height:auto!important;min-height:50px;",
    "padding:2px 0 0!important;background:none!important;background-image:none!important}",
    "body .ly-nav button img.fx-nav-icon,body .ly-nav button svg{display:none!important}",
    "body .ly-nav button::before{content:'';width:8px;height:8px;transform:rotate(45deg);",
    "background:rgba(220,224,238,.55);box-shadow:none;margin:4px 0 2px}",
    "body .ly-nav button.ly-on::before,body .ly-nav button[aria-current='page']::before{",
    "background:#fff;box-shadow:0 0 10px var(--ai-gold),0 0 3px #fff}",
    "body .ly-nav button .ly-zh{font-size:12px;line-height:1.25;letter-spacing:.24em;text-indent:.24em}",
    "body .ly-nav button .ly-en{font-size:7.5px;line-height:1.3;letter-spacing:.18em;text-indent:.18em;",
    "opacity:.6;white-space:nowrap}",
    "body .ly-nav button.ly-on::after,body .ly-nav button[aria-current='page']::after{display:none!important}",
    /* 桌面：左溝黑銀、空白鍵膠囊退場、舞台構圖見人臉 */
    "body.mh-open #kb-hint,body.mh-open #kb-panel,body.mh-open kbd{display:none!important}",
    ".ai-home-copy>*:not(.ai-kicker):not(h1):not(p):not(.ai-line-btn){display:none!important}",
    ".ai-line-btn>*:not(i){display:none!important}",
    ".ai-line-btn::after,.ai-line-btn::before{content:none!important;display:none!important}",
    "body #astra-main-home .ai-stage img{object-position:50% 12%!important}",

    "body #astra-main-home.ai-orbit-home .mh-topbar{flex-wrap:nowrap!important;align-items:flex-start!important}",
    "body #astra-main-home.ai-orbit-home .mh-wordmark{flex:none!important}",
    "body #astra-main-home.ai-orbit-home .mh-top-actions{flex-wrap:nowrap!important;gap:7px!important;",
    "margin-left:auto!important}",
    "body #astra-main-home.ai-orbit-home .mh-capsule{font-size:11.5px!important;white-space:nowrap!important}",
    "body #astra-main-home.ai-orbit-home .mh-icon-btn{width:26px!important}",
    "body .ai-home-music{top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 148px)!important;",
    "background:rgba(7,6,13,.38)!important}",
    "body .ai-core{width:72px;height:72px}",
    "body .ai-core img{transform:scale(1.55)}",
    "body .ai-core.open img{transform:rotate(180deg) scale(1.27)}",
    "body main .gacha-tab{border:0!important;border-bottom:1px solid transparent!important}",
    "body main .gacha-tab[aria-selected='true']{border-bottom-color:var(--ai-gold)!important}",
    "body main .gacha-poolchip{border:0!important;",
    "border-bottom:1px solid rgba(220,224,238,.16)!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;text-align:left!important}",
    "@media (min-width:1024px){body.mh-open #astra-main-home{left:0!important;width:100vw!important}",
    "body.mh-open nav:has(>.ly-nav){background:transparent!important;border:0!important}}",
    "@media (min-width:1024px){.ai-home-copy{left:8vw;max-width:520px;bottom:18vh}",
    "#astra-main-home .ai-stage img{object-position:50% 16%}",
    ".ai-member-copy{left:8vw}.ai-member-nav,.ai-member-actions{left:8vw;right:auto;gap:30px}",
    "#ai-member .ai-member-img{object-position:50% 18%!important}",
    ".ai-film-head{left:8vw}.ai-film-foot{left:8vw;right:8vw}",
    "body nav:has(>.ly-nav){background:rgba(7,6,13,.96)!important;border-right:1px solid var(--ai-silver)!important}",
    "body .ly-nav{flex-direction:column!important;justify-content:center!important;gap:18px;height:100%!important}",
    "#astra-main-home .ai-stage img{object-position:50% 10%!important}}",

    /* ===== ai11 複審視覺 FAIL：盒框系統清（髮絲線、無卡片）=====
       根源：fx/lifecycle 層以更高權重給矩形邊框，ai10 只改邊框色/圓角，
       盒框仍在。本塊以 body+頁面類別高權重把四邊框收成單條底髮絲線，
       背景透明、無圓角無陰影；選中態只留金色底線。 */
    "body main .pg-gacha button,body main .pg-music button,body main .pg-missions button,",
    "body main button.mgx-hub-card,body .ly-sheet-wrap .pg-collect button.mgx-hub-card,",
    "body header button,body .ly-sheet .ly-close,body .ly-sheet .astra-gear-btn{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;box-shadow:none!important}",
    "body header button,body .ly-sheet .ly-close,body .ly-sheet .astra-gear-btn{border-bottom:0!important}",
    "body main .pg-gacha section,body main .pg-gacha article,body main .pg-music section,",
    "body main .pg-music article,body main .pg-missions section,body main .pg-missions article,",
    "body main .pg-gacha div[class*='rounded-'],body main .pg-music div[class*='rounded-'],",
    "body main .pg-missions div[class*='rounded-'],body main .pg-music p[class*='rounded-']{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;box-shadow:none!important}",
    /* 抽卡：分頁/卡池選中金線、hero 無框、縮圖無框 */
    "body main .pg-gacha button.gacha-tab[aria-selected='true'],",
    "body main .pg-gacha button.gacha-poolchip[class*='bg-[#f5c04e]']{",
    "border-bottom:1px solid var(--ai-gold)!important;color:#fff!important}",
    "body main .pg-gacha .pg-gacha-hero{border:0!important;border-bottom:1px solid var(--ai-silver)!important;",
    "background:transparent!important}",
    "body main .pg-gacha img.gacha-hero-img,body main .pg-gacha img.gacha-thumb{border:0!important;",
    "border-radius:0!important;background:transparent!important}",
    "body main .pg-gacha button.gacha-poolchip{text-align:left!important;padding-left:2px!important}",
    /* 音樂：深紫封面塊/薰衣草字/紫鈕全清，黑銀髮絲線 */
    "body main .pg-music p,body main .pg-music span{color:#a99f88!important}",
    "body main .pg-music h2,body main .pg-music h3,body main .pg-music h4{color:#f2ecdf!important}",
    "body main .pg-music button{color:#d9d0ba!important}",
    "body main .pg-music button[class*='bg-[#f5c04e]']{color:var(--ai-gold)!important;",
    "border-bottom:1px solid var(--ai-gold)!important}",
    "body main .pg-music div[class*='h-20']{background:transparent!important;color:var(--ai-gold)!important;",
    "border:0!important;border-bottom:1px solid var(--ai-line)!important;border-radius:0!important}",
    "body main .pg-music input[type='range']{accent-color:#e6d3a3!important;background:transparent!important}",
    "body main .pg-music input[type='range']::-webkit-slider-runnable-track{height:1px;background:rgba(220,224,238,.3)}",
    "body main .pg-music input[type='range']::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;",
    "width:14px;height:14px;border-radius:50%;background:#e6d3a3!important;border:0!important;",
    "box-shadow:0 0 10px rgba(230,211,163,.65);margin-top:-6.5px}",
    "body main .pg-music input[type='range']::-moz-range-thumb{width:14px;height:14px;border-radius:50%;",
    "background:#e6d3a3!important;border:0!important}",
    /* 探索：場景圖無框滿版、hub 文字行髮絲線 */
    "body main button.mg-gate-card{border:0!important;border-radius:0!important;box-shadow:none!important}",
    "body main button.mgx-hub-card{border-bottom:1px solid var(--ai-silver)!important;",
    "padding:15px 2px!important;height:auto!important;min-height:0!important}",
    /* 行程：餘額/領取/任務分頁髮絲線，領取金字金線 */
    "body main .pg-missions .pg-balance{border:0!important;",
    "border-bottom:1px solid var(--ai-silver)!important;background:transparent!important}",
    "body main .pg-missions button.pg-claimall,body main .pg-missions button[class*='bg-[#ff6a2a]']{",
    "color:var(--ai-gold)!important;border-bottom:1px solid var(--ai-gold)!important;background:transparent!important}",
    "body main .pg-missions button[class*='bg-[#f5c04e]']{color:var(--ai-gold)!important;",
    "border-bottom:1px solid var(--ai-gold)!important}",
    /* 收藏：hub 圖卡競態根修——lifecycle 規則
       .ly-sheet-wrap .pg-collect button.mgx-hub-card img{display:block!important}
       權重高於 ai10 的 body .ly-sheet .mgx-hub-card img，polish inline
       未到（≤1.5s）時 hero 圖卡露出（錄屏與專拍不一致）。本規則權重
       再加 body 前綴，樣式表層即恆定隱藏，不依賴 polish 時序。 */
    "body .ly-sheet-wrap .pg-collect button.mgx-hub-card img{display:none!important}",
    "body .ly-sheet-wrap .pg-collect button.mgx-hub-card{background:transparent!important;",
    "background-image:none!important;height:auto!important;min-height:0!important;",
    "padding:14px 2px!important;text-align:left!important}",
    "body .ly-sheet .ly-item{border:0!important;",
    "border-bottom:1px solid rgba(220,224,238,.12)!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;box-shadow:none!important}",
    "body .ly-sheet .ly-item[data-ai-kind='memories']{background:#050408!important}",
    "body .ly-sheet .pg-collect-hero{padding:10px 22px 8px!important;border:0!important;",
    "border-bottom:1px solid var(--ai-silver)!important;background:transparent!important}",
    /* 主頁頂部不擠：品牌字距收斂、貨幣列縮小，FIRST ORBIT 不被壓字 */
    "body #astra-main-home.ai-orbit-home .mh-wordmark-main{letter-spacing:.22em!important;font-size:14px!important}",
    "body #astra-main-home.ai-orbit-home .mh-wordmark-sub{letter-spacing:.34em!important;font-size:8.5px!important}",
    "body #astra-main-home.ai-orbit-home .mh-top-actions{gap:7px!important}",
    "body #astra-main-home.ai-orbit-home .mh-capsule{font-size:11px!important;letter-spacing:.04em!important}",
    "body #astra-main-home.ai-orbit-home .cur-ic{width:15px!important;height:15px!important}",
    "body #astra-main-home.ai-orbit-home .mh-shop-entry strong{letter-spacing:.18em!important;font-size:11.5px!important}",
    "body #astra-main-home.ai-orbit-home .mh-icon-btn{width:24px!important}",
    /* 經紀人任務移出人物胸前：落主文案下方暗部左側文字行，不遮人不被遮 */
    "body #astra-main-home #astra-onboard-entry{top:auto!important;",
    "bottom:calc(env(safe-area-inset-bottom,0px) + 78px)!important;left:24px!important;",
    "text-shadow:0 1px 8px #000,0 0 16px rgba(0,0,0,.9)}",
    /* SE130 kicker 不被人物腿部吃掉：強陰影＋左下 veil 加深 */
    ".ai-home-copy .ai-kicker{text-shadow:0 1px 8px #000,0 0 18px rgba(0,0,0,.95),0 2px 4px #000}",
    ".ai-veil{background:linear-gradient(180deg,rgba(5,4,12,.42),transparent 24%,transparent 46%,",
    "rgba(5,4,12,.72) 72%,rgba(5,4,12,.92) 94%),",
    "linear-gradient(90deg,rgba(5,4,12,.5),transparent 62%)!important}",
    /* 桌面：舞台圖 contain 全臉入畫＋同圖模糊底填兩側（不裁白予澈臉），
       星軌節點依寬度展開（layout rx 上限 340），標籤不小簇疊字 */
    "@media (min-width:1024px){body #astra-main-home .ai-stage{background:#07060d}",
    "body #astra-main-home .ai-stage::before{content:'';position:absolute;inset:-40px;",
    "background:url(assets/promo/astra-stage.jpg) center 18%/cover;",
    "filter:blur(30px) brightness(.42) saturate(.9)}",
    "body #astra-main-home .ai-stage img{position:relative;object-fit:contain!important;",
    "object-position:50% 50%!important;animation:none!important}",
    ".ai-orbit-label{bottom:calc(env(safe-area-inset-bottom,0px) + 400px)}",
    ".ai-enter{bottom:calc(env(safe-area-inset-bottom,0px) + 352px)}",
    "body #astra-main-home #astra-onboard-entry{left:8vw!important}}",


    /* ai11b：fx 層 body.mg-interact .mgx-hub-card 紫框 !important 權重
       (0,2,1) 高於前塊 (0,1,3)，探索/音樂/行程盒框因此未清（CDP
       matched styles 實測）。本塊同加 mg-interact 再疊元素權重壓過；
       收藏清單框是 outline（非 border），一併清，focus-visible 保留。 */
    "body.mg-interact main button.mgx-hub-card,body.mg-interact main .pg-music button,",
    "body.mg-interact main .pg-missions button,body.mg-interact main .pg-gacha button,",
    "body.mg-interact main .pg-music section,body.mg-interact main .pg-music article,",
    "body.mg-interact main .pg-missions section,body.mg-interact main .pg-missions article,",
    "body.mg-interact main .pg-gacha section,body.mg-interact main .pg-gacha article{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body.mg-interact main button.mg-gate-card{border:0!important;border-radius:0!important;",
    "outline:none!important;box-shadow:none!important}",
    "body.mg-interact main .pg-music button[class*='bg-[#f5c04e]'],",
    "body.mg-interact main .pg-missions button[class*='bg-[#f5c04e]'],",
    "body.mg-interact main .pg-missions button.pg-claimall,",
    "body.mg-interact main .pg-gacha button.gacha-tab[aria-selected='true'],",
    "body.mg-interact main .pg-gacha button.gacha-poolchip[class*='bg-[#f5c04e]']{",
    "border-bottom:1px solid var(--ai-gold)!important}",
    "body main .pg-gacha button{color:#d9d0ba!important}",
    "body main .pg-gacha button.gacha-tab[aria-selected='true']{color:#fff!important}",
    "body .ly-sheet .ly-item{outline:none!important}",
    "body .ly-sheet .ly-item:focus-visible{outline:1px solid var(--ai-line)!important;outline-offset:-1px}",
    "body .ly-sheet{border:0!important;box-shadow:none!important;padding-top:0!important}",
    "body .ly-sheet .pg-collect-hero{margin-top:0!important}",


    /* ai11c：音樂/行程 fx 屬性選擇器（button[aria-label]、article[aria-label]、
       section[aria-label]>div>div[class]）權重高於類別規則，且經收藏進音樂
       時 body 無 mg-interact。本塊以屬性+元素權重壓過，深紫封面一併清。 */
    "body main .pg-music button[aria-label],body main .pg-music button[class],",
    "body main .pg-missions button[class],body main .pg-gacha button[class],",
    "body main .pg-missions article[aria-label],body main .pg-music article[class],",
    "body main .pg-music section[aria-label] div[class]{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body main .pg-music button[class*='bg-[#f5c04e]'],",
    "body main .pg-missions button[class*='bg-[#f5c04e]'],",
    "body main .pg-missions button.pg-claimall[class]{border-bottom:1px solid var(--ai-gold)!important}",


    /* ai11d：音樂分頁框/薰衣草 kicker/行程餘額 outline/頁首黑方塊 */
    "body main button.ai-subtab[class],body header button[class]{border:0!important;",
    "border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body header button[class]{border-bottom:0!important}",
    "body main .pg-music p[class],body main .pg-music span[class]{color:#a99f88!important}",
    "body main .pg-music h2[class],body main .pg-music h3[class],body main .pg-music h4[class]{color:#f2ecdf!important}",
    "body main .pg-missions section[class],body main .pg-music section[class],",
    "body main .pg-gacha section[class]{border:0!important;",
    "border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body main .pg-missions p[class],body main .pg-missions span[class]{color:#a99f88!important}",
    "body main .pg-missions h2[class],body main .pg-missions h3[class]{color:#f2ecdf!important}",


    /* ai11e：封面 fx 選擇器 (0,4,3) 仍高於 ai11c (0,3,4)；重複屬性
       選擇器疊權重壓過音樂鈕/封面/行程文 */
    "body main .pg-music button[class][class],body main .pg-missions button[class][class],",
    "body main .pg-music section[aria-label] > div:first-child > div[class][class],",
    "body main .pg-missions article[aria-label][class]{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body main .pg-music button[class*='bg-[#f5c04e]'][class]{border-bottom:1px solid var(--ai-gold)!important}",


    /* ai11f：音樂控制列 fx section[aria-label]>div:nth-child(4)>button:not()
       (0,4,3)；三重屬性疊權重壓過隨機/禁音/加入/播放鈕 */
    "body main .pg-music div button[class][class][class],",
    "body main .pg-missions div button[class][class][class]{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body main .pg-music div button[class*='bg-[#f5c04e]'][class][class]{",
    "border-bottom:1px solid var(--ai-gold)!important;color:var(--ai-gold)!important}",


    /* ai11g：音樂分頁框（不在 main 內）、頁首黑方塊、播放器紫弧裝飾 */
    "body button.ai-subtab[class][class],body header button[class][class][class]{",
    "border:0!important;border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "outline:none!important;background:transparent!important;background-image:none!important;",
    "box-shadow:none!important}",
    "body header button[class][class][class]{border-bottom:0!important}",
    "body main .pg-music section::before,body main .pg-music section::after{display:none!important}",


    "body main .pg-music span[class][class],body main .pg-music div[class][class]{color:#d9d0ba!important}",


    /* ai11h：收藏首項 autofocus 金框改金色底線；hub 內容靠上不留空帶 */
    "body .ly-sheet button.ly-item[class][class]:focus-visible{outline:none!important;",
    "border-bottom:1px solid var(--ai-gold)!important;color:#fff!important}",
    "body .ly-sheet .mgx-hub-card{align-items:flex-start!important;justify-content:flex-start!important;",
    "padding:12px 2px!important}",


    /* ===== ai12 修 ai11 複審 P0/P1（aj 最低基準）=====
       P0 根源：專輯/音樂/公司分頁列 #ly-album-tabs 是 app 根層持久列，
       回主頁時 header/main 隱藏、它沒隱藏，塌到頂部 y9，home 自 y30
       起蓋住下半 → 半截字殘影。主頁開啟時整列退場（CSS＋syncPage
       inline 雙保險），離開主頁恢復。 */
    "body.mh-open #ly-album-tabs,body:has(#astra-main-home.open) #ly-album-tabs{display:none!important}",
    /* 系統 toast 收斂：成就/解鎖/劇情/入口/儲存 toast 全部墨底髮絲線，
       不再紫色膠囊（inline style 無 !important，本層 !important 壓過） */
    "#sn-flow-toast,#aef-toast,.aef-toast,#astra-storage-toast,#astra-ach-toast,",
    "#astra-unlock-toast,#astra-lock-tip,.snp-player-notice{background:rgba(7,6,13,.94)!important;",
    "background-image:none!important;border:1px solid var(--ai-line)!important;",
    "border-radius:3px!important;color:#efe8d8!important;font-weight:500!important;",
    "letter-spacing:.12em;box-shadow:0 12px 32px rgba(0,0,0,.5)!important}",
    /* 收藏：sheet 外圈金框清、hub 卡高度還原（上方留白根源）、
       圖庫段加段標與間距，首圖不再在底部被切半 */
    "body .ly-sheet-wrap .ly-sheet.pg-collect[class]{border:0!important;",
    "border-top:1px solid var(--ai-silver)!important;box-shadow:none!important}",
    "body .ly-sheet-wrap .pg-collect button.mgx-hub-card[class][class]{height:auto!important;",
    "min-height:0!important;aspect-ratio:auto!important;justify-content:flex-start!important;",
    "align-items:flex-start!important;padding:14px 2px!important;min-height:62px!important;",
    "flex-direction:column!important;overflow:visible!important;gap:4px!important}",
    "body .ly-sheet-wrap .pg-collect button.mgx-hub-card .mgx-hub-en{display:block!important}",
    "body .ly-sheet .pg-collect>section:not(.mgx-hub),body .ly-sheet.pg-collect>section:not(.mgx-hub){margin-top:52px!important}",
    "body .ly-sheet.pg-collect>section:not(.mgx-hub)::before{content:'場景圖庫';display:block;",
    "margin:0 22px 6px;padding-top:18px;border-top:1px solid var(--ai-silver);",
    "font-family:Georgia,'Songti TC',serif;font-size:15px;letter-spacing:.34em;color:#e6d3a3}",
    "body .ly-sheet.pg-collect>section:not(.mgx-hub) figure{margin:0 0 18px!important;padding:0 22px!important}",
    "body .ly-sheet.pg-collect>section:not(.mgx-hub) figure img{width:100%!important;height:auto!important;",
    "aspect-ratio:16/9;object-fit:cover!important;background:transparent!important;border-radius:2px!important}",
    /* 抽卡：深藍紫面板清、分頁一列（縮圖列不再被底欄切半）、卡池名去薰衣草 */
    "body main .pg-gacha .gacha-tabbar[class]{display:flex!important;background:transparent!important;",
    "background-image:none!important;border:0!important;border-bottom:1px solid var(--ai-silver)!important}",
    "body main .pg-gacha .gacha-tabbar .gacha-tab{flex:1 1 0!important;white-space:nowrap!important;",
    "font-size:13px!important;padding:12px 2px!important}",
    "body main .pg-gacha button.gacha-poolchip{color:#c9bfa5!important}",
    "body main .pg-gacha{padding-bottom:110px!important}",
    "body main .pg-gacha button.gacha-poolchip{padding:10px 2px!important}",
    "body main .pg-gacha .pg-gacha-hero>span{padding:12px 18px 14px!important}",
    /* 行程/音樂小紫：圖示與字收斂黑銀金（全元素掃描由 polish 兜底） */
    "body main .pg-missions svg,body main .pg-music svg{color:#e6d3a3!important;filter:none!important}",
    "body main .pg-music label[class][class],body main .pg-balance span,body main .pg-balance p{color:#c9bfa5!important}",
    "body main .pg-missions button span{color:#e6d3a3!important;filter:none!important;text-shadow:none!important}",
    "body main .pg-missions button{color:#efe8d8!important}",
    "body .ly-sheet .ly-item span,body .ly-sheet .pg-collect-hero span{color:#a99f88!important}",
    "body main .pg-gacha .gacha-thumb{transform:translateY(12px)}",
    "body main h2,body main h3,body main h4{text-shadow:none!important}",
    "body main .pg-music h3::before,body main .pg-missions h3::before{color:#e6d3a3!important;text-shadow:none!important}",
    "body main .pg-missions button.pg-claimall{background:transparent!important;",
    "background-image:none!important}",
    /* 主頁頂部不擁擠：貨幣移至品牌下方小字列，右側只留商城/郵箱/設定 */
    "body #astra-main-home.ai-orbit-home .mh-capsule{position:absolute!important;top:48px!important;",
    "height:26px!important;padding:2px 0!important}",
    "body #astra-main-home.ai-orbit-home .mh-capsule-ink{left:0!important}",
    "body #astra-main-home.ai-orbit-home .mh-capsule-coin{left:64px!important}",
    "body #astra-main-home.ai-orbit-home .mh-top-actions{gap:12px!important}",
    "body #astra-main-home.ai-orbit-home .mh-topbar{overflow:visible!important}",
    "body #astra-main-home.ai-orbit-home .mh-capsule.mh-shop-entry{position:relative!important;top:auto!important;left:auto!important;height:40px!important}",
    /* 桌面：舞台全幅 cover（無模糊空柱）、播放鈕靠文案欄、頂部右距對齊 */
    "@media (min-width:1024px){body #astra-main-home .ai-stage::before{display:none!important}",
    "body #astra-main-home .ai-stage{background:linear-gradient(90deg,#07060d 0,rgba(7,6,13,.94) 30%,rgba(7,6,13,0) 52%)!important}",
    "body #astra-main-home .ai-stage img{position:absolute!important;right:0!important;top:0!important;",
    "width:74vw!important;height:100%!important;object-fit:cover!important;",
    "object-position:50% 12%!important;animation:none!important}",
    "body .ai-core{left:63vw!important}body .ai-node{left:63vw!important}",
    "body .ai-orbit-svg{left:63vw!important}body .ai-enter{left:63vw!important}",
    "body .ai-core-hint,body .ai-orbit-label{left:37vw!important;right:auto!important;width:52vw!important}",
    "body .ai-home-music{right:8vw!important;bottom:18vh!important}",
    "body #astra-main-home.ai-orbit-home .mh-topbar{right:8vw!important}}",


    /* ===== ai13 修 ai12 複審 P1（aj 最低基準）=====
       (1) 行程分類圖示薰衣草：圖示是 .aef-btn::before 的 inline SVG
       data URI（stroke #d9ccff＋紫 drop-shadow），computed color/stroke
       量不到字形色。樣式表層去色成黑銀星芒（grayscale 保分類字形、
       金色微光），不依 polish 掃描。 */
    "body .aef-btn::before,body a.aef-btn::before{filter:grayscale(1) brightness(1.18) contrast(1.04) drop-shadow(0 0 6px rgba(230,211,163,.38))!important}",
    "body .aef-btn small{color:#a99f88!important}",
    "body .aef-btn:focus-visible{outline:1px solid var(--ai-line)!important;outline-offset:2px!important}",
    /* (2) 音樂分頁紫膠囊閃現：#ly-album-tabs 由 app 動態建立/重繪，
       ai-subtab class 與 polish inline 未到時（約 70ms 採樣實證
       bg rgb(58,42,110)）露出 fx 紫膠囊。改 ID 恆定樣式表，
       建立當幀即髮絲線，不依 polish 競態。 */
    "#ly-album-tabs button{background:transparent!important;background-image:none!important;",
    "background-color:transparent!important;border:0!important;",
    "border-bottom:1px solid var(--ai-silver)!important;border-radius:0!important;",
    "box-shadow:none!important;text-shadow:none!important;color:#a99f88!important}",
    "#ly-album-tabs button[aria-pressed='true']{background:transparent!important;",
    "background-image:none!important;background-color:transparent!important;",
    "border:0!important;border-bottom:1px solid var(--ai-gold)!important;",
    "border-radius:0!important;box-shadow:none!important;color:#fff!important}",
    "#ly-album-tabs button svg{color:#e6d3a3!important;filter:none!important}",
    /* (3) 收藏 EN 薰衣草是偽元素（h2::after COLLECTION #b9b3cf、
       b::after attr(data-en) #a49db5），全元素掃描量不到；恆定改
       金銀小字。回憶下黑空帶：清單列壓縮＋圖庫段距收斂，首圖
       完整入畫不切條、不留純黑空帶。 */
    "body .ly-sheet.pg-collect .pg-collect-hero h2::after,",
    "body .ly-sheet.pg-collect .ly-item b::after{color:#c9bfa5!important}",
    "body .ly-sheet.pg-collect .ly-item>span{color:#a99f88!important}",
    "body .ly-sheet.pg-collect .ly-item b svg,",
    "body .ly-sheet.pg-collect .pg-collect-hero h2 svg{color:#e6d3a3!important}",
    "body .ly-sheet .ly-item{padding-top:9px!important;padding-bottom:9px!important}",
    "body .ly-sheet.pg-collect>section:not(.mgx-hub){margin-top:18px!important}",
    "body .ly-sheet.pg-collect>section:not(.mgx-hub)::before{padding-top:12px!important;",
    "margin-bottom:4px!important}",
    "body .ly-sheet.pg-collect>section:not(.mgx-hub) figure img{height:124px!important;",
    "aspect-ratio:auto!important}",
    /* (3b) 收藏轉場疊字：hideFilm 原立即移除 ai-film-open，膠片
       opacity 淡出 0.7s 期間 sheet 已 visible → 半透明疊字（採樣
       實證 opacity .61→0 時 sheet visible）。關閉期間 sheet 保持
       hidden 至淡出結束（JS ai-film-closing 延遲揭開）。 */
    "body.ai-film-closing .ly-sheet-wrap{visibility:hidden!important}",
    /* (4) 其餘 toast 內層：解鎖 toast 圖示/更多鈕紫漸層、成就小字
       一併收斂（觸發證據見 verify6 逐型實觸發截圖）。 */
    "#astra-unlock-toast .ut-ic{background:transparent!important;color:#e6d3a3!important;",
    "border:1px solid var(--ai-line)!important;border-radius:3px!important}",
    "#astra-unlock-toast .ut-more{background:transparent!important;background-image:none!important;",
    "color:#e6d3a3!important;border:1px solid var(--ai-line)!important;border-radius:3px!important}",
    "#astra-unlock-toast .ut-sub,#astra-ach-toast div{color:#c9bfa5!important}",
    "#astra-ach-toast small{color:#e6d3a3!important}",
    "#astra-lock-tip{border-radius:3px!important}",
    /* fx 後置同權重規則（unlock radius 999px）以 body 前綴加權壓過 */
    "body #sn-flow-toast,body #aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,",
    "body .snp-player-notice{background:rgba(7,6,13,.94)!important;",
    "background-image:none!important;border:1px solid var(--ai-line)!important;",
    "border-radius:3px!important;color:#efe8d8!important;",
    "box-shadow:0 12px 32px rgba(0,0,0,.5)!important}",
    /* React 成就/錯誤通知（bg-[#2a2110] 被 fx 轉紫）同收斂 */
    "body div[class*='bg-[#2a2110]'],body div[class*='bg-[#3a1620]']{",
    "background:rgba(7,6,13,.94)!important;background-image:none!important;",
    "border:1px solid var(--ai-line)!important;border-radius:3px!important;",
    "color:#efe8d8!important;box-shadow:none!important}",
    "body div[class*='bg-[#2a2110]'] svg{fill:#e6d3a3!important;color:#e6d3a3!important}",
    "body div[class*='bg-[#2a2110]'] button{color:#c9bfa5!important}",
    "body #astra-lock-modal .alm-card{background:rgba(7,6,13,.96)!important;",
    "background-image:none!important;border:1px solid var(--ai-line)!important;",
    "border-radius:3px!important;color:#efe8d8!important;box-shadow:none!important}",
    "body #astra-lock-modal .alm-card button{background:transparent!important;",
    "background-image:none!important;border:1px solid var(--ai-silver)!important;",
    "border-radius:3px!important;color:#efe8d8!important}",
    "body #astra-lock-modal .alm-card button.alm-go{border-color:var(--ai-gold)!important;",
    "color:#e6d3a3!important}",
    /* (5) 桌面左黑欄沉浸構圖：舞台圖全幅 cover 鋪滿視口（含 polish
       translateX(-88px) 補償寬），左側改圖上漸層 veil＋文案疊圖，
       不再 26% 純黑空欄；四人臉在上半構圖內。 */
    "@media (min-width:1024px){body #astra-main-home .ai-stage{background:#07060d!important}",
    "body #astra-main-home .ai-stage img{width:calc(100vw + 88px)!important;left:0!important;",
    "right:auto!important;object-position:58% 3%!important}",
    "body #astra-main-home .ai-veil{background:linear-gradient(90deg,rgba(5,4,12,.9) 0,",
    "rgba(5,4,12,.62) 30%,rgba(5,4,12,.12) 56%,transparent 72%),",
    "linear-gradient(180deg,rgba(5,4,12,.42),transparent 26%,transparent 52%,rgba(5,4,12,.88) 94%)!important}",
    "body .ai-home-music{right:4vw!important}}",

    /* ===== ai14 修 ai13 複審 P1（aj 最低基準）=====
       (1) toast 排隊車道：各型 toast 原各自定位（unlock top10 疊品牌＋
       頂部裁切、storage bottom96 疊主文案、ach 疊頁首＋lock-tip 雙框）。
       統一 fixed 車道：top 由 JS queueToasts() 依出現序累計高度排隊，
       基準 152px 在品牌／貨幣列之下、主文案之上；寬度統一不裁字。 */
    "body #sn-flow-toast,body #aef-toast,body .aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,",
    "body .snp-player-notice,body div[class*='bg-[#2a2110]']{position:fixed!important;left:50%!important;right:auto!important;",
    "bottom:auto!important;width:min(92vw,430px)!important;max-width:92vw!important;",
    "margin:0!important;transform:translateX(-50%)!important;box-sizing:border-box!important;",
    "padding:12px 16px!important;text-align:left!important;line-height:1.55!important;",
    "overflow:visible!important;z-index:100002!important;background:rgba(7,6,13,.98)!important}",
    "body #astra-unlock-toast .ut-title,body #astra-unlock-toast .ut-sub{overflow:visible!important;",
    "line-height:1.5!important}",
    "body #astra-unlock-toast .ut-more{flex:none!important;align-self:flex-start!important}",
    /* (2) 暱稱卡深紫卡面＋紫膠囊鈕收斂：React dialog（aria-label 開始叫你）
       卡面 bg-[#171221]＋accent 邊框光暈、鈕 bg-[#ff6a2a] 被 fx 轉紫。
       改墨底髮絲線、圖上 veil 墨色、鈕金線描邊 radius3 非膠囊。 */
    "body div[role='dialog'][aria-label*='開始叫你']>div{background:rgba(7,6,13,.97)!important;",
    "background-image:none!important;border:1px solid var(--ai-line)!important;",
    "border-radius:3px!important;box-shadow:0 18px 48px rgba(0,0,0,.6)!important;color:#efe8d8!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] span[class*='bg-gradient-to-t']{",
    "background-image:linear-gradient(180deg,transparent,rgba(5,4,12,.92))!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] button{background:transparent!important;",
    "background-image:none!important;border:1px solid var(--ai-gold)!important;",
    "border-radius:3px!important;color:#e6d3a3!important;box-shadow:none!important;",
    "letter-spacing:.18em!important;font-weight:500!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] span[style]{color:#e6d3a3!important}",
    "body div[role='dialog'][aria-label*='開始叫你']>div>div:first-child{background:#07060d!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] img{display:block!important;background:#07060d!important}",
    /* (3) 行程餘額徽章紫：fx-currency 紫水晶圖＋cur-ic 疊在標籤左、
       1380 紫 text-shadow、details 紫底＋summary 薰衣草。圖去色黑銀、
       數字金白無紫暈、明細墨底髮絲線。 */
    "body main .pg-balance img.fx-currency{display:none!important}",
    "body main .pg-balance img.cur-ic{filter:grayscale(1) brightness(1.25) contrast(1.05) drop-shadow(0 0 6px rgba(230,211,163,.35))!important;",
    "vertical-align:-4px!important;margin-right:6px!important}",
    "body main .pg-balance .font-display{color:#f2ecdf!important;",
    "text-shadow:0 2px 14px rgba(0,0,0,.65),0 0 18px rgba(230,211,163,.22)!important}",
    "body main .pg-balance details{background:transparent!important;background-image:none!important;",
    "border:0!important;border-top:1px solid var(--ai-silver)!important;border-radius:0!important}",
    "body main .pg-balance summary{color:#c9bfa5!important}",
    /* (4) 桌面星軌：左側節點落在 veil 暗部小字難讀、聚焦菱形壓夏曜安臉、
       播放鈕孤懸右側。veil 左側減暗、節點列下移（聚焦星低於臉部）、
       節點字加底襯、播放鈕移至文案欄「繼續故事」旁。 */
    "@media (min-width:1024px){body #astra-main-home .ai-veil{background:linear-gradient(90deg,rgba(5,4,12,.78) 0,",
    "rgba(5,4,12,.44) 30%,rgba(5,4,12,.08) 56%,transparent 72%),",
    "linear-gradient(180deg,rgba(5,4,12,.42),transparent 26%,transparent 52%,rgba(5,4,12,.88) 94%)!important}",
    "body .ai-node{bottom:calc(env(safe-area-inset-bottom,0px) + 64px)!important}",
    "body .ai-node .ai-node-name{font-size:13.5px!important;color:#fff!important;",
    "text-shadow:0 1px 6px #000,0 0 14px rgba(0,0,0,.95),0 0 3px #000!important}",
    "body .ai-node .ai-star{box-shadow:0 0 16px var(--ai-gold),0 0 5px #fff!important}",
    "body .ai-orbit-label{bottom:calc(env(safe-area-inset-bottom,0px) + 330px)!important}",
    "body .ai-enter{bottom:calc(env(safe-area-inset-bottom,0px) + 282px)!important}",
    "body .ai-home-music{left:318px!important;right:auto!important;",
    "bottom:calc(env(safe-area-inset-bottom,0px) + 138px)!important}}",


    /* ===== ai15 視覺整頓（蓮 2026-12-28 21:21：方向認可不推翻）=====
       原生遊戲介面思維：去黑矩形/細框/卡片/浮窗/重複容器，資訊不全有框；
       層級靠字級、留白、明暗與焦點；各頁不同空間光色與節奏，
       共同品牌只留黑銀細光＋星芒＋同一緩動，非每頁黑底金框。 */
    /* 全域去框：容器透明無邊，靠間距與明暗分層 */
    "body main article,body main section[class*='rounded-'],body main div[class*='rounded-3xl'],",
    "body main div[class*='rounded-2xl'],body main div[class*='rounded-xl']{border:0!important;",
    "background-color:transparent!important;border-radius:0!important;box-shadow:none!important}",
    "body main button[class*='rounded-full'],body header button[class*='rounded-full'],",
    "body main button[class*='rounded-']{border:0!important;border-radius:0!important}",
    "body header{border-bottom:0!important;background:linear-gradient(180deg,rgba(5,4,12,.72),transparent)!important}",
    "body main{font-size:15.5px;line-height:1.68;color:#e9e2d2}",
    "body main h2{font-size:23px!important;letter-spacing:.12em!important}",
    "body main h3{font-size:17px!important}",
    "body main small,body main .text-xs{color:#9d947e!important}",
    "::-webkit-scrollbar{width:3px;height:3px}::-webkit-scrollbar-thumb{background:rgba(230,211,163,.28);border-radius:3px}",
    "::-webkit-scrollbar-track{background:transparent}",
    /* 底欄：不再是網站導覽列，融入頁面底部光暈，EN 退場只留星芒焦點 */
    "body nav .ly-nav{background:linear-gradient(180deg,transparent,rgba(4,3,10,.88) 42%)!important;",
    "border-top:0!important;box-shadow:none!important;backdrop-filter:none!important}",
    "body nav .ly-nav button .ly-en{display:none!important}",
    "body nav .ly-nav button .ly-zh{font-size:14px!important;letter-spacing:.3em!important}",
    "body nav .ly-nav button{opacity:.62}body nav .ly-nav button.ly-on{opacity:1}",
    /* 主頁融合：光暈順舞台燈光，文案是畫面的一部分；次要資訊退場 */
    "body #astra-main-home .ai-veil{background:radial-gradient(ellipse 90% 46% at 50% -6%,rgba(255,240,205,.16),transparent 62%),",
    "linear-gradient(180deg,rgba(5,4,12,.5),transparent 24%,transparent 46%,rgba(5,4,12,.62) 72%,rgba(4,3,10,.94) 97%)!important}",
    "body .ai-home-copy{bottom:calc(env(safe-area-inset-bottom,0px) + 118px)!important}",
    "body .ai-home-copy h1{font-family:Georgia,'Songti TC',serif;font-size:37px!important;",
    "line-height:1.34!important;letter-spacing:.04em;font-weight:500}",
    "body .ai-home-copy p{font-size:14.5px!important;color:rgba(242,236,223,.88)!important}",
    "body #astra-main-home.ai-orbit-home .mh-top-actions,",
    "body #astra-main-home.ai-orbit-home .mh-capsule{opacity:.8}",
    "body #astra-main-home #astra-onboard-entry{border-bottom:0!important;opacity:.78;",
    "font-size:12px!important;letter-spacing:.2em!important}",
    "body .ai-home-music{border:0!important;background:transparent!important;opacity:.85;",
    "box-shadow:none!important}",
    "body .ai-core-hint{opacity:.75}",
    /* 次要通知：不再是黑矩形浮窗，星芒＋文字浮在漸層光暈上，不壓主構圖 */
    "body #sn-flow-toast,body #aef-toast,body .aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,",
    "body .snp-player-notice,body div[class*='bg-[#2a2110]']{border:0!important;",
    "background:linear-gradient(90deg,transparent,rgba(7,6,13,.82) 14%,rgba(7,6,13,.82) 86%,transparent)!important;",
    "border-radius:0!important;box-shadow:none!important;padding:10px 26px!important}",
    "body #astra-unlock-toast .ut-ic,body #astra-unlock-toast .ut-more{border:0!important}",
    "body div[role='dialog'][aria-label*='開始叫你']>div,body #astra-lock-modal .alm-card{border:0!important;",
    "background:linear-gradient(180deg,rgba(16,13,24,.97),rgba(7,6,13,.97))!important;border-radius:0!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] button,body #astra-lock-modal .alm-card button{border:0!important;",
    "border-top:1px solid var(--ai-line)!important}",
    /* 各頁氛圍：同一品牌、不同空間光色與情緒 */
    "body[data-ai-page='story'] main>div,body .snp-select{background-image:linear-gradient(180deg,rgba(10,7,16,.58),rgba(5,4,12,.9) 62%,#05040c),url('assets/scene/city-002c-celoria-skyline-night.jpg')!important;",
    "background-size:cover!important;background-position:50% 0!important}",
    "body[data-ai-page='missions'] main>div{background-image:radial-gradient(ellipse 110% 52% at 50% -8%,rgba(148,168,205,.14),transparent 64%),linear-gradient(180deg,#0d1019,#07080f)!important}",
    "body[data-ai-page='collect'] main>div{background-image:radial-gradient(ellipse 100% 60% at 50% 0,rgba(230,211,163,.07),transparent 60%),linear-gradient(180deg,#0a0908,#050408)!important}",
    "body[data-ai-page='chat'] main>div{background-image:radial-gradient(ellipse 100% 50% at 50% -6%,rgba(255,214,170,.08),transparent 62%),linear-gradient(180deg,#100c12,#07060d)!important}",
    "body[data-ai-page='gacha'] main>div{background-image:radial-gradient(ellipse 90% 56% at 50% 6%,rgba(150,130,220,.16),transparent 66%),linear-gradient(180deg,#0d0a1a,#05040e)!important}",
    "body[data-ai-page='explore'] main>div{background-image:radial-gradient(ellipse 110% 50% at 50% -8%,rgba(150,205,200,.11),transparent 64%),linear-gradient(180deg,#0a1114,#06090c)!important}",
    "body[data-ai-page='music'] main>div{background-image:radial-gradient(ellipse 100% 54% at 50% -6%,rgba(230,211,163,.1),transparent 62%),linear-gradient(180deg,#0e0b10,#060509)!important}",
    /* 故事入口：舞台光下讀章節，繼續閱讀是焦點不是按鈕框，章節靠留白 */
    "body .snp-continue{border:0!important;background:transparent!important;text-align:left!important;",
    "font-family:Georgia,'Songti TC',serif;font-size:19px!important;letter-spacing:.14em!important;",
    "padding:18px 2px!important;color:#fff!important}",
    "body .snp-tabs{border-bottom:0!important;margin-top:10px}",
    "body .snp-tab{border-bottom:0!important;font-size:16px!important;padding:12px 4px!important}",
    "body .snp-tab.on{color:#fff!important;text-shadow:0 0 18px rgba(230,211,163,.45)}",
    "body .snp-row{border-bottom:0!important;padding:17px 2px!important}",
    "body .snp-row .t{font-size:18.5px!important}",
    "body .snp-row.locked{opacity:.34}",
    /* 任務行程：工作日的冷光秩序，分類是文字星圖非圖示格子牆 */
    "body .aef-btn{border-bottom:0!important;padding:14px 6px!important;font-size:14.5px!important}",
    "body .aef-btn small{font-size:11px!important;letter-spacing:.18em}",
    "body main .pg-balance{padding:26px 2px 8px!important}",
    "body main .pg-balance .font-display{font-size:44px!important}",
    "body main .pg-claimall{border:0!important;background:transparent!important;font-size:16px!important;",
    "letter-spacing:.12em!important;padding:14px 2px!important}",
    "body[data-ai-page='missions'] main article{border-bottom:0!important;padding:16px 2px!important}",
    /* 收藏：檔案室的靜，條目靠字級與留白，回憶膠片保留 */
    "body .ly-sheet{background:linear-gradient(180deg,#0a0908,#050408)!important;border-top:0!important}",
    "body .ly-sheet .ly-item{border-bottom:0!important;padding:19px 24px!important}",
    "body .ly-sheet .ly-item b{font-size:18px!important}",
    "body .ly-sheet .ly-item span{font-size:13.5px!important;line-height:1.65}",
    "body .ly-close{border:0!important;background:transparent!important}",
    "body .ly-sheet figure img,body .ly-sheet>*:not(.ly-items):not(.pg-collect-hero) img{border-radius:0!important}",
    /* 私聊/朋友圈：親密暖暗，氣泡靠明暗不靠框，列表靠留白 */
    "body #astra-chat .ac-head{border-bottom:0!important}",
    "body #astra-chat .ac-round-btn,body #astra-chat .ac-iconbtn,body #astra-chat .ac-memory-btn{border:0!important}",
    "body #astra-chat .ac-row{border-bottom:0!important;padding:15px 4px!important}",
    "body #astra-chat .ac-name{font-size:16.5px!important}",
    "body #astra-chat .ac-bubble{border:0!important;background:rgba(255,255,255,.055)!important;",
    "border-radius:2px 16px 16px 16px!important;padding:11px 15px!important;font-size:15px!important;line-height:1.65}",
    "body #astra-chat .ac-msg.me .ac-bubble,body #astra-chat .ac-msg.self .ac-bubble{border:0!important;",
    "background:rgba(230,211,163,.1)!important;border-radius:16px 2px 16px 16px!important}",
    "body #astra-chat .ac-chip{border:0!important;background:rgba(255,255,255,.045)!important}",
    "body #astra-chat .ac-inputbar{border-top:0!important;background:linear-gradient(180deg,transparent,rgba(7,6,13,.94) 38%)!important}",
    "body #astra-chat .ac-inputbar input,body #astra-chat .ac-inputbar textarea,body #astra-chat .ac-search input{border:0!important;",
    "background:rgba(255,255,255,.055)!important;border-radius:20px!important}",
    "body #astra-chat .ac-send{border:0!important}",
    "body .mom-tabs{border-top:0!important;border-bottom:0!important}",
    "body .mom-post{border-bottom:0!important;padding:22px 4px!important}",
    "body .mom-fig{border:0!important;background:transparent!important}",
    "body .mom-imgs img,body .mom-fig img{border-radius:0!important}",
    "body .mom-badge{border:0!important;background:rgba(255,255,255,.045)!important}",
    "body .mom-comments{border-left:0!important;background:rgba(255,255,255,.03)!important;padding:12px 14px!important}",
    "body .mom-close{border:0!important}",
    /* 抽卡/探索/音樂：星門、城市、唱片各自情境，去框全幅 */
    "body .gacha-tabbar{border-bottom:0!important}",
    "body main .gacha-poolchip{border:0!important;background:rgba(255,255,255,.045)!important;",
    "border-radius:20px!important;padding:9px 16px!important}",
    "body main .pg-gacha-hero{border-radius:0!important;min-height:380px!important}",
    "body .gacha-thumb{border:0!important;border-radius:0!important}",
    "body .mg-gate-card{border:0!important;background:transparent!important;margin-bottom:30px!important}",
    "body .mg-gate-card img.mg-gate-banner{height:230px!important}",
    "body main .mgx-hub-card{border-bottom:0!important;padding:19px 4px!important}",
    "body #ly-album-tabs button{border-bottom:0!important;font-size:15px!important}",
    "body #ly-album-tabs button[aria-pressed='true']{border-bottom:0!important;",
    "text-shadow:0 0 16px rgba(230,211,163,.5)}",
    /* 成員檔案：人物為焦點，資訊退成文字層，不再卡片格 */
    "body[data-ai-page='member'] main article,body[data-ai-page='profile'] main article{border:0!important;",
    "background:transparent!important;padding:16px 2px!important}",


    /* ai15b 親看修正：領取字級失控、收藏髮絲線殘留、主頁任務與文案重疊 */
    "body main .pg-claimall{font-size:15.5px!important;line-height:1.6!important;height:auto!important;white-space:normal!important}",
    "body main .pg-claimall *{font-size:15.5px!important;line-height:1.6!important}",
    "body .ly-sheet .ly-item,body .ly-sheet .mgx-hub-card{border-bottom:0!important}",
    "body .ly-sheet .ly-item{padding:15px 24px!important}",
    "body #astra-main-home #astra-onboard-entry{bottom:calc(env(safe-area-inset-bottom,0px) + 62px)!important;top:auto!important}",
    "body main .pg-gacha-hero{min-height:320px!important}",

    /* ===== ai16 真素材框（蓮明令原版框全不留）=====
       CSS 黑矩形/細框/卡片/浮窗全刪，換她給的黑銀紫星芒真框：
       去白邊裁切後存 assets/ui-frame/，依情境分工，不貼圖充數。 */
    "body #sn-flow-toast,body #aef-toast,body .aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,body .snp-player-notice{",
    "background:url('assets/ui-frame/frame-star-wide.webp') center/100% 100% no-repeat!important;",
    "border:0!important;padding:22px 34px!important;color:#f2ecdf!important}",
    "body div[role='dialog'][aria-label*='開始叫你']>div,body #astra-lock-modal .alm-card{",
    "background:url('assets/ui-frame/frame-star-vertical.webp') center/100% 100% no-repeat!important;",
    "border:0!important;padding:34px 30px!important}",
    "body .ly-sheet{background:url('assets/ui-frame/bg-film-room.webp') center/cover no-repeat!important;border:0!important}",
    "body .snp-continue{background:url('assets/ui-frame/ui-btn-long.webp') center/100% 100% no-repeat!important;",
    "padding:20px 34px!important;text-align:center!important}",
    "body main .pg-gacha-hero{background:url('assets/ui-frame/frame-gacha-stage.webp') center/cover no-repeat!important}",
    "body main .pg-balance{background:url('assets/ui-frame/frame-clipboard.webp') center/100% 100% no-repeat!important;",
    "padding:64px 30px 34px!important}",
    "body main button[class*='bg-[#f5c04e]'],body main button[class*='bg-[#ff6a2a]']{",
    "background:url('assets/ui-frame/ui-btn-pointed.webp') center/100% 100% no-repeat!important;",
    "border:0!important;padding:14px 30px!important;color:#f2ecdf!important}",
    "body .ly-sheet .ly-item[data-ai-kind='memories']{background:url('assets/ui-frame/frame-film-card.webp') center/100% 100% no-repeat!important;",
    "padding:24px 34px!important}",
    /* 20270101a：frame-film-card 為不透明面板圖，掛在照片卡底只露雙邊框
       且隨卡寬拉伸；探索入口回全幅場景＋單銀邊（框素材仍用於回憶列） */
    "body .mg-gate-card{background:#050408!important;background-image:none!important;",
    "border:1px solid var(--ai-silver)!important;padding:0!important}",
    "body[data-ai-page='music'] main>div{background-image:url('assets/ui-frame/frame-record.webp')!important;",
    "background-size:cover!important;background-position:center!important}",
    "body[data-ai-page='story'] main>div,body .snp-select{background-image:linear-gradient(180deg,rgba(10,7,16,.42),rgba(5,4,12,.86) 62%,#05040c),url('assets/ui-frame/bg-star-city.webp')!important;",
    "background-size:cover!important;background-position:50% 0!important}",
    /* ai16b：polish 原會 inline 剝掉真框，改由 polish 掛框（見下）；此處補呈現 */
    "body .ai-enter{background:url('assets/ui-frame/frame-star-button.webp') center/100% 100% no-repeat!important;",
    "border:0!important;padding:18px 44px!important;color:#f2ecdf!important}",
    "body #ai-film{background-image:linear-gradient(180deg,rgba(5,4,12,.55),rgba(5,4,12,.88)),url('assets/ui-frame/frame-film-star.webp')!important;",
    "background-size:cover!important;background-position:center!important}",
    "body .mom-overlay{background-image:linear-gradient(180deg,rgba(5,4,12,.5),rgba(5,4,12,.9)),url('assets/ui-frame/frame-film-star.webp')!important;",
    "background-size:cover!important;background-position:center!important}",
    "body main .pg-gacha-hero{padding:20px 18px!important}",
    "body main .pg-gacha-hero>span{background:transparent!important;background-image:none!important}",
    "body .mg-gate-card{padding:0!important}",
    "body .mg-gate-card img.mg-gate-banner{height:100%!important;object-fit:cover!important}",
    "body main .pg-balance img.cur-ic{filter:none!important}",
    "body .snp-continue{font-size:15px!important;white-space:nowrap!important;padding:20px 26px!important}",
    /* ===== ai16c 修 ai15/ai16b 複審 P1（不得降標準）=====
       (1) 音樂假 UI：music-sheet artwork 本身含空膠囊列/盾牌/假進度條，
       與真控制無法區分，不適用於播放面板（原素材保留不刪、不再呈現）；
       播放面板改透明 veil 疊在 frame-record 真框頁底上，標題加頂距
       不被框頂裁，真控制不與圖內圖形重疊。
       (2) CSS 框根源是 fx 的 1px 金 outline（border 量測量不到）：
       全域清 outline（focus-visible 保留），暱稱外層 dialog 金邊圓角、
       成就 React 通知細金邊、成員四格細框一併清；暱稱卡紫洗以中性
       墨 veil 壓 artwork、人物圖 lighten 混色去黑矩形內嵌。 */
    "body main *,body header *,body nav *,body .ly-sheet *,body #ly-album-tabs *{outline:none!important}",
    "body main *:focus-visible,body header *:focus-visible,body nav *:focus-visible,body .ly-sheet *:focus-visible{outline:1px solid var(--ai-gold)!important;outline-offset:2px}",
    "body div[class*='bg-[#2a2110]'],body div[class*='bg-[#3a1620]']{",
    "background:url('assets/ui-frame/frame-star-wide.webp') center/100% 100% no-repeat!important;",
    "border:0!important;outline:none!important;border-radius:0!important;box-shadow:none!important;",
    "padding:20px 32px!important;color:#f2ecdf!important}",
    "body div[role='dialog'][aria-label*='開始叫你'][class]{border:0!important;outline:none!important;",
    "border-radius:0!important;box-shadow:none!important;background:rgba(4,3,10,.8)!important;background-image:none!important}",
    "body div[role='dialog'][aria-label*='開始叫你']>div{outline:none!important;",
    "background:linear-gradient(180deg,rgba(7,6,13,.62),rgba(7,6,13,.8) 52%,rgba(7,6,13,.95) 76%,rgba(7,6,13,.97)),url('assets/ui-frame/frame-star-vertical.webp') center/100% 100% no-repeat!important}",
    "body div[role='dialog'][aria-label*='開始叫你']>div>div:first-child{background:transparent!important;background-image:none!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] img{background:transparent!important;mix-blend-mode:lighten!important;",
    "-webkit-mask-image:radial-gradient(ellipse 98% 72% at 50% 36%,#000 52%,transparent 96%)!important;",
    "mask-image:radial-gradient(ellipse 98% 72% at 50% 36%,#000 52%,transparent 96%)!important}",
    "body main .pg-member-grid>div{border:0!important;outline:none!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;box-shadow:none!important;padding:14px 2px!important}",
    "body[data-ai-page='music'] main .pg-music{padding-top:34px!important}",
    "body main .pg-music>section{border:0!important;outline:none!important;border-radius:0!important;",
    "background:linear-gradient(180deg,rgba(5,4,12,.42),rgba(5,4,12,.68))!important;background-color:transparent!important;",
    "box-shadow:none!important;padding:20px 18px 24px!important;margin-top:18px!important}",
    "body main .pg-music section button,body main .pg-music section input{outline:none!important}",

    /* ===== al 修 ai16c/ak 複驗 P2（授權內自主修，aj 基準不降）=====
       抽卡 hero 空膠囊假控件：artwork 膠囊列以上下 veil 遮罩（原素材不刪、
       不回復 CSS 框），真按鈕 drawbar 以 flex order 提前至 hero 下首屏；
       行程 clipboard 膠囊列/絲帶以 veil 遮、內容下移避絲帶、領取鈕縮高；
       暱稱人物圖 mask 羽化加強＋內縮，矩形邊消失；14h fo-item 四卡去框；
       音樂面板改 radial veil 無硬矩形邊、歌單列上移不被底欄壓；
       toast 字級放大；收藏 film-room veil 加深、故事 star-city veil 減輕
       露城市光；聚焦標籤上移離人物腿部。 */
    "body .fo-item{border:0!important;outline:none!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;box-shadow:none!important}",
    "body .fo-item b{color:#f2ecdf!important}body .fo-item span{color:#c9bfa5!important}",
    "body .ly-cat{border:0!important;outline:none!important;border-radius:0!important;",
    "background:transparent!important;background-image:none!important;box-shadow:none!important}",
    "body #sn-flow-toast,body #aef-toast,body .aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,",
    "body .snp-player-notice,body div[class*='bg-[#2a2110]'],body div[class*='bg-[#3a1620]']{",
    "font-size:15.5px!important;line-height:1.62!important;padding:24px 38px!important}",
    "body #astra-unlock-toast .ut-title{font-size:16px!important}",
    "body #astra-unlock-toast .ut-sub{font-size:14.5px!important}",
    "body .ai-toast{font-size:14.5px!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] img{width:84%!important;margin:0 auto!important;",
    "-webkit-mask-image:radial-gradient(ellipse 86% 60% at 50% 30%,#000 34%,transparent 80%)!important;",
    "mask-image:radial-gradient(ellipse 86% 60% at 50% 30%,#000 34%,transparent 80%)!important}",
    "body[data-ai-page='story'] main>div,body .snp-select{background-image:linear-gradient(180deg,rgba(10,7,16,.16),rgba(5,4,12,.58) 62%,#05040c),url('assets/ui-frame/bg-star-city.webp')!important;",
    "background-size:cover!important;background-position:50% 82%!important}",
    "body main .pg-music>section{background:radial-gradient(ellipse 96% 92% at 50% 42%,rgba(5,4,12,.52),rgba(5,4,12,.18) 68%,transparent 86%)!important;",
    "background-color:transparent!important;padding:14px 18px 16px!important;margin-top:10px!important}",
    "body main .pg-balance{padding:84px 30px 26px!important}",
    "body main .pg-balance .font-display{font-size:42px!important}",
    "body main .gacha-poolchip{padding:7px 2px!important}",
    "body .gacha-drawbar{font-size:13px!important}",
    "@media (max-width:1023px){body .ai-orbit-label{bottom:calc(env(safe-area-inset-bottom,0px) + 392px)!important}",
    "body .ai-enter{bottom:calc(env(safe-area-inset-bottom,0px) + 338px)!important}}",
    /* ===== am 修 al 獨立複審 P2 殘留（aj 基準不降）=====
       抽卡標題內縮避膠囊邊、十連下緣留白、卡池列底圖尖角以漸層 veil 壓；
       行程 clipboard 頂部空暗槓 veil 加深＋內容上移、任務鈕不折行；
       暱稱圖下緣 mask 羽化加強＋卡面下段 veil 埋 artwork 橫線；
       音樂面板 veil 放輕、record 背景左移避右上夾紙；
       toast 車道避 hero 標題（JS queueToasts 量測標題下緣起排）＋內距收斂；
       收藏 film-room veil 再加深、故事 star-city veil 再放輕露城市光。 */
    "body main .pg-gacha-hero>span{padding:10px 10px 2px 20px!important}",
    "body main .gacha-poolchip{text-shadow:0 1px 8px rgba(0,0,0,.9)!important}",
    "body main .pg-balance{padding:72px 30px 24px!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] img{width:80%!important;",
    "-webkit-mask-image:radial-gradient(ellipse 82% 54% at 50% 28%,#000 30%,transparent 72%)!important;",
    "mask-image:radial-gradient(ellipse 82% 54% at 50% 28%,#000 30%,transparent 72%)!important}",
    "body div[role='dialog'][aria-label*='開始叫你'] span[class*='bg-gradient-to-t']{",
    "background-image:linear-gradient(180deg,transparent 52%,rgba(5,4,12,.58) 80%,transparent 100%)!important}",
    "body[data-ai-page='story'] main>div,body .snp-select{background-image:linear-gradient(180deg,rgba(10,7,16,.06),rgba(5,4,12,.42) 62%,rgba(5,4,12,.88) 100%),url('assets/ui-frame/bg-star-city.webp')!important;",
    "background-size:cover!important;background-position:50% 88%!important}",
    "body main .pg-music>section{background:radial-gradient(ellipse 96% 92% at 50% 42%,rgba(5,4,12,.38),rgba(5,4,12,.1) 68%,transparent 82%)!important}",
    "body #sn-flow-toast,body #aef-toast,body .aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,",
    "body .snp-player-notice,body div[class*='bg-[#2a2110]'],body div[class*='bg-[#3a1620]']{padding:18px 34px!important}",
    /* ===== an 修 am 獨立複審 P2 殘留（aj 基準不降）=====
       音樂右上夾紙：右上 veil 加大加深＋record 構圖左移至 0% 把夾紙
       推向右緣外，中段加暖光 radial 並放輕面板 veil 解暗區（不換圖、
       不做假 UI）；toast 車道改避 ly-cat（JS 量測，見 queueToasts）＋
       內距收斂；聚焦標籤微上移 8px＋柔和光暈襯字（aj 構圖不動，
       標籤仍在軀幹前方屬 aj 原設計，光暈使層次分明不硬貼）；
       收藏 veil 上段放輕露 film-room 質感、下段保深；故事中段
       veil 放輕露星芒城市光、底段保深護文字；抽卡卡池 veil 加深
       壓極淡尖角輪廓。 */
    "body main .pg-music>section{background:radial-gradient(ellipse 96% 92% at 50% 42%,rgba(5,4,12,.3),rgba(5,4,12,.06) 68%,transparent 80%)!important}",
    "body #sn-flow-toast,body #aef-toast,body .aef-toast,body #astra-storage-toast,",
    "body #astra-ach-toast,body #astra-unlock-toast,body #astra-lock-tip,",
    "body .snp-player-notice,body div[class*='bg-[#2a2110]'],body div[class*='bg-[#3a1620]']{padding:8px 26px!important;line-height:1.45!important}",
    "body[data-ai-page='story'] main>div,body .snp-select{background-image:linear-gradient(180deg,rgba(10,7,16,.04),rgba(5,4,12,.3) 55%,rgba(5,4,12,.72) 82%,rgba(5,4,12,.9) 100%),url('assets/ui-frame/bg-star-city.webp')!important;",
    "background-size:cover!important;background-position:50% 78%!important}",
    "body main .gacha-poolchip{text-shadow:0 1px 10px rgba(0,0,0,.95),0 0 18px rgba(0,0,0,.8)!important}",
    "@media (max-width:1023px){body .ai-orbit-label{bottom:calc(env(safe-area-inset-bottom,0px) + 400px)!important;",
    "background:radial-gradient(ellipse 52% 96% at 50% 50%,rgba(5,4,12,.36),transparent 72%)!important}",
    "body .ai-orbit-label b{font-size:26px!important;text-shadow:0 3px 22px #000,0 0 30px rgba(0,0,0,.85)!important}",
    "body .ai-orbit-label p{margin-top:6px!important}",
    "body .ai-enter{bottom:calc(env(safe-area-inset-bottom,0px) + 346px)!important}}",
    "@media (prefers-reduced-motion:reduce){.ai-stage img{animation:none}",
    ".ai-orbit-svg,.ai-node,#ai-member,#ai-film{transition-duration:.01s!important}}"
  ].join("\n");

  function injectCss() {
    if (document.getElementById("astra-orbit-ui-css")) return;
    var st = document.createElement("style");
    st.id = "astra-orbit-ui-css";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(), s = window.getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== "none" &&
      s.visibility !== "hidden" && s.opacity !== "0";
  }
  function readSave() {
    try { return JSON.parse(window.localStorage.getItem("astra-ink-share-save-v1") || "null") || {}; }
    catch (e) { return {}; }
  }
  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "ai-toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }

  /* ---------- 主頁星軌 ---------- */
  var home = null, orbit = null, nodes = [], focus = 0, open = false, built = false;

  function layout() {
    var desk = window.innerWidth >= 1024;
    var rx = desk ? Math.min(296, window.innerWidth * 0.24)
      : Math.min(340, Math.max(136, window.innerWidth * 0.28)),
      ry = desk ? 62 : 50, n = MENU.length;
    nodes.forEach(function (node, i) {
      var d = i - focus;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      var a = Math.PI / 2 + d * 0.38;
      var x = Math.cos(a) * rx, y = -(Math.sin(a) - 1) * ry;
      var s = 1 - Math.abs(d) * 0.07;
      node.style.transform = "translate(" + x + "px," + (open ? y : 140) + "px) scale(" + (open ? s : 0.4) + ")";
      node.style.opacity = open ? String(Math.max(desk ? 0.92 : 0.72, 1 - (desk ? 0.02 : 0.07) * Math.abs(d))) : "0";
      node.style.zIndex = String(20 - Math.abs(d));
      node.style.pointerEvents = open ? "auto" : "none";
      node.classList.toggle("focus", d === 0);
      node.setAttribute("aria-hidden", open ? "false" : "true");
      node.tabIndex = open ? 0 : -1;
    });
    var label = orbit && $(".ai-orbit-label", orbit);
    if (label) {
      $("b", label).textContent = MENU[focus].name;
      $("p", label).textContent = MENU[focus].sub;
    }
    syncBadges();
  }
  function syncBadges() {
    if (!home) return;
    MENU.forEach(function (m, i) {
      if (!m.badge || !nodes[i]) return;
      var src = home.querySelector('[data-mh-badge="' + m.badge + '"]');
      var dst = nodes[i].querySelector(".ai-node-badge");
      if (!dst) return;
      var v = src && !src.hidden ? src.textContent.trim() : "";
      dst.textContent = v;
      dst.hidden = !v;
    });
  }
  function setFocus(i) { focus = (i + MENU.length) % MENU.length; layout(); }
  function setOpen(v) {
    open = !!v;
    document.body.classList.toggle("ai-orbiting", open);
    if (!orbit) return;
    orbit.classList.toggle("open", open);
    home.classList.toggle("ai-orbit-open", open);
    var core = $(".ai-core", home);
    if (core) { core.classList.toggle("open", open); core.setAttribute("aria-expanded", String(open)); }
    var hint = $(".ai-core-hint", home);
    if (hint) hint.style.opacity = open ? "0" : "1";
    layout();
  }
  /* 入口路由：先既有 [data-mh]，找不到退回底部導覽對應分類，
     再不行給玩家明確回饋並重開星軌，絕不靜默失敗 */
  function routeMh(id, navCat) {
    var btn = home && id && home.querySelector('[data-mh="' + id + '"]');
    if (btn) { btn.click(); return true; }
    var nav = navCat && document.querySelector('.ly-nav button[data-cat="' + navCat + '"]');
    if (nav) { nav.click(); return true; }
    return false;
  }
  function enter() {
    var m = MENU[focus];
    setOpen(false);
    if (m.id === "member") {
      window.setTimeout(function () { showMember(0); }, reduced ? 0 : 360);
      return;
    }
    home.classList.add("ai-leaving");
    window.setTimeout(function () {
      home.classList.remove("ai-leaving");
      if (!routeMh(m.mh, m.nav)) {
        toast("「" + m.name + "」入口暫時打不開，再試一次");
        setOpen(true);
      }
    }, reduced ? 0 : 380);
  }

  function buildHome() {
    home = document.getElementById("astra-main-home");
    if (!home || built) return !!home;
    built = true;
    home.classList.add("ai-orbit-home");
    home.setAttribute("data-ai-orbit", VERSION);
    /* 品牌副字還原基準 FIRST ORBIT（主頁＋聊天品牌列） */
    $$(".mh-wordmark-sub,.ac-wordmark-sub").forEach(function (el) {
      el.textContent = "FIRST ORBIT";
    });

    var stage = document.createElement("div");
    stage.className = "ai-stage";
    stage.innerHTML = '<img src="assets/promo/astra-stage.jpg" alt="陸燼、白予澈、夏曜安、沈律衡在星空舞台上">' +
      '<div class="ai-veil"></div>';
    home.insertBefore(stage, home.firstChild);

    /* 主文案還原基準原文，不被活動文案覆寫 */
    var copy = document.createElement("div");
    copy.className = "ai-home-copy";
    copy.innerHTML = '<div class="ai-kicker">SE130 · 08.12</div>' +
      "<h1>安可之後，<br>星軌還在轉。</h1>" +
      "<p>陸燼把觀眾席那個位置，又留給了你。</p>" +
      '<button type="button" class="ai-line-btn" data-ai-continue>繼續故事<i></i></button>';
    home.appendChild(copy);
    copy.querySelector("[data-ai-continue]").addEventListener("click", function () {
      home.classList.add("ai-leaving");
      window.setTimeout(function () {
        home.classList.remove("ai-leaving");
        if (!routeMh("story", "home")) toast("故事入口暫時打不開，再試一次");
      }, reduced ? 0 : 320);
    });

    orbit = document.createElement("div");
    orbit.className = "ai-orbit";
    orbit.setAttribute("role", "menu");
    orbit.setAttribute("aria-label", "星軌選單");
    orbit.innerHTML = '<div class="ai-orbit-dim"></div>' +
      '<svg class="ai-orbit-svg" viewBox="0 0 660 660" fill="none" aria-hidden="true">' +
      '<ellipse cx="330" cy="330" rx="308" ry="122" stroke="rgba(230,211,163,.5)"/>' +
      '<ellipse cx="330" cy="330" rx="244" ry="92" stroke="rgba(230,211,163,.28)"/>' +
      '<ellipse cx="330" cy="330" rx="172" ry="60" stroke="rgba(230,211,163,.16)"/></svg>' +
      '<div class="ai-orbit-label"><b>故事</b><p></p></div>' +
      '<button type="button" class="ai-enter">進入</button><div class="ai-nodes"></div>';
    home.appendChild(orbit);

    var nodesEl = $(".ai-nodes", orbit);
    MENU.forEach(function (m, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ai-node";
      b.setAttribute("role", "menuitem");
      b.setAttribute("data-ai-menu", m.id);
      b.setAttribute("aria-label", m.name + "，" + m.sub);
      b.innerHTML = '<i class="ai-halo"></i><i class="ai-star"></i>' +
        '<span class="ai-node-name">' + m.name + "</span>" +
        '<span class="ai-node-badge" hidden></span>';
      b.addEventListener("click", function () {
        if (focus === i) enter(); else setFocus(i);
      });
      nodesEl.appendChild(b);
    });
    nodes = $$(".ai-node", orbit);
    $(".ai-enter", orbit).addEventListener("click", enter);
    $(".ai-orbit-dim", orbit).addEventListener("click", function () { setOpen(false); });

    var core = document.createElement("button");
    core.type = "button";
    core.className = "ai-core";
    core.setAttribute("aria-label", "星軌選單");
    core.setAttribute("aria-expanded", "false");
    core.innerHTML = '<img src="assets/ui/ui-emblem-orbit.png" alt="">';
    core.addEventListener("click", function () { setOpen(!open); });
    home.appendChild(core);
    var hint = document.createElement("div");
    hint.className = "ai-core-hint";
    hint.textContent = "星軌";
    home.appendChild(hint);

    var tx = null;
    orbit.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    orbit.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 36) setFocus(focus + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (!open || !home.classList.contains("open")) return;
      if (e.key === "ArrowRight") setFocus(focus + 1);
      else if (e.key === "ArrowLeft") setFocus(focus - 1);
      else if (e.key === "Enter" && document.activeElement === document.body) enter();
      else if (e.key === "Escape") setOpen(false);
    });
    window.addEventListener("resize", layout);
    layout();
    window.setInterval(function () {
      if (home.classList.contains("open")) syncBadges();
      polish();
    }, 1500);
    window.setInterval(queueToasts, 350);
    return true;
  }

  /* ---------- 成員沉浸 ---------- */
  var memberEl = null, mi = 0;
  function buildMember() {
    if (memberEl) return memberEl;
    memberEl = document.createElement("section");
    memberEl.className = "ai-member";
    memberEl.id = "ai-member";
    memberEl.setAttribute("role", "region");
    memberEl.setAttribute("aria-label", "成員");
    memberEl.innerHTML =
      '<img class="ai-member-img" alt="">' +
      '<img class="ai-member-standee" alt="">' +
      '<div class="ai-member-veil"></div>' +
      '<button type="button" class="ai-back" data-ai-member-back>← 回主頁</button>' +
      '<button type="button" class="ai-side prev" aria-label="上一位"></button>' +
      '<button type="button" class="ai-side next" aria-label="下一位"></button>' +
      '<div class="ai-member-copy"><div class="ai-role"></div><h2></h2><p></p>' +
      '<div class="ai-member-meta"></div></div>' +
      '<div class="ai-member-actions">' +
      '<button type="button" data-ai-member-chat>私聊</button>' +
      '<button type="button" data-ai-member-profile>檔案</button></div>' +
      '<nav class="ai-member-nav" aria-label="切換成員"></nav>';
    document.body.appendChild(memberEl);
    var nav = $(".ai-member-nav", memberEl);
    MEMBERS.forEach(function (m, i) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = m.name;
      b.addEventListener("click", function () { showMember(i); });
      nav.appendChild(b);
    });
    $(".ai-side.prev", memberEl).addEventListener("click", function () { showMember(mi - 1); });
    $(".ai-side.next", memberEl).addEventListener("click", function () { showMember(mi + 1); });
    $("[data-ai-member-back]", memberEl).addEventListener("click", hideMember);
    $("[data-ai-member-chat]", memberEl).addEventListener("click", function () {
      var name = MEMBERS[mi].name;
      hideMember();
      if (!routeMh("chat", "chat")) { toast("訊息入口暫時打不開"); return; }
      /* 私聊精確定位：姓名欄完全相等且非群組列，不以包含比對誤點 */
      pollClick(function () {
        return $$("#astra-chat button.ac-row[data-ac='open']").filter(function (r) {
          var nm = r.querySelector(".ac-name");
          var id = r.getAttribute("data-id") || "";
          return nm && nm.textContent.trim() === name && id.indexOf("group-") !== 0;
        })[0];
      }, function () { toast("找不到" + name + "的對話，先從列表選"); });
    });
    $("[data-ai-member-profile]", memberEl).addEventListener("click", function () {
      hideMember();
      if (!routeMh("collect", "collect")) { toast("收藏入口暫時打不開"); return; }
      /* 檔案精確定位：收藏 sheet 的 data-tab="成員" 項目 */
      pollClick(function () {
        return $('.ly-sheet .ly-item[data-tab="成員"]');
      }, function () { toast("成員檔案入口暫時打不開"); });
    });
    var mx = null;
    memberEl.addEventListener("touchstart", function (e) { mx = e.touches[0].clientX; }, { passive: true });
    memberEl.addEventListener("touchend", function (e) {
      if (mx === null) return;
      var dx = e.changedTouches[0].clientX - mx; mx = null;
      if (Math.abs(dx) > 44) showMember(mi + (dx < 0 ? 1 : -1));
    }, { passive: true });
    return memberEl;
  }
  function pollClick(find, onFail) {
    var tries = 0;
    var t = window.setInterval(function () {
      var el = null;
      try { el = find(); } catch (e) {}
      if (el && visible(el)) { window.clearInterval(t); el.click(); }
      else if (++tries > 24) { window.clearInterval(t); if (onFail) onFail(); }
    }, 160);
  }
  function showMember(i) {
    buildMember();
    mi = (i + MEMBERS.length) % MEMBERS.length;
    var m = MEMBERS[mi];
    var img = $(".ai-member-img", memberEl);
    var apply = function () {
      img.src = m.img;
      img.alt = m.name;
      img.style.setProperty("object-position", m.pos, "important");
      img.style.opacity = "1";
      img.style.transform = "scale(1)";
      var st = $(".ai-member-standee", memberEl);
      if (m.standee) { st.src = m.standee; st.alt = m.name; st.style.opacity = "1"; }
      else { st.removeAttribute("src"); st.style.opacity = "0"; }
      $(".ai-role", memberEl).textContent = m.role;
      $("h2", memberEl).textContent = m.name;
      $(".ai-member-copy p", memberEl).textContent = m.line;
      var save = readSave();
      var data = (save.members && save.members[m.id]) || {};
      var aff = Math.max(0, Math.min(9999, Number(data.affinity) || 0));
      var mood = data.mood == null ? "" : " · 心情 " + Math.round(Number(data.mood) || 0);
      $(".ai-member-meta", memberEl).innerHTML =
        "羈絆 <b>" + aff + "</b>" + mood;
      $$(".ai-member-nav button", memberEl).forEach(function (b, j) {
        b.classList.toggle("on", j === mi);
      });
      memberEl.classList.add("on");
    };
    if (memberEl.classList.contains("on") && !reduced) {
      img.style.opacity = "0";
      img.style.transform = "scale(1.05)";
      window.setTimeout(apply, 240);
    } else apply();
  }
  function hideMember() { if (memberEl) memberEl.classList.remove("on"); }

  /* ---------- 回憶膠片頁：收藏「回憶」真進入，可捲動；
     原故事集／結局／存檔入口保留在膠片頁底部直達 ---------- */
  var filmEl = null, filmBypass = false, filmCloseTimer = 0;
  function buildFilm() {
    if (filmEl) return filmEl;
    filmEl = document.createElement("section");
    filmEl.id = "ai-film";
    filmEl.setAttribute("role", "region");
    filmEl.setAttribute("aria-label", "回憶");
    filmEl.innerHTML =
      '<button type="button" class="ai-back" data-ai-film-back>← 回收藏</button>' +
      '<div class="ai-film-head"><h2>回憶</h2><p>膠片裡的那些夜晚</p></div>' +
      '<div class="ai-film-scroll"><div class="ai-film-track">' +
      FILM.map(function (f) {
        return '<figure class="ai-film-frame"><img src="' + f.img + '" alt="' + f.cap + '">' +
          "<figcaption>" + f.cap + "</figcaption></figure>";
      }).join("") +
      '</div></div>' +
      '<div class="ai-film-foot">' +
      '<button type="button" data-ai-film-through>故事集 · 結局與存檔</button>' +
      '<button type="button" data-ai-film-home>回主頁</button></div>';
    document.body.appendChild(filmEl);
    $("[data-ai-film-back]", filmEl).addEventListener("click", hideFilm);
    $("[data-ai-film-home]", filmEl).addEventListener("click", function () {
      hideFilm();
      var close = $(".ly-sheet .ly-close");
      if (close) close.click();
      var nav = document.querySelector('.ly-nav button[data-cat="main"]');
      if (nav) nav.click();
    });
    $("[data-ai-film-through]", filmEl).addEventListener("click", function () {
      var item = $('.ly-sheet .ly-item[data-tab="回憶"]');
      hideFilm();
      if (item) { filmBypass = true; item.click(); filmBypass = false; }
      else if (!routeMh("collect", "collect")) toast("回憶入口暫時打不開");
    });
    return filmEl;
  }
  function showFilm() {
    buildFilm();
    window.clearTimeout(filmCloseTimer);
    document.body.classList.remove("ai-film-closing");
    var sc = $(".ai-film-scroll", filmEl);
    if (sc) sc.scrollTop = 0;
    filmEl.classList.add("on");
    document.body.classList.add("ai-film-open");
    syncPage();
  }
  function hideFilm() {
    var wasOpen = filmOpen();
    if (filmEl) filmEl.classList.remove("on");
    if (!wasOpen) {
      document.body.classList.remove("ai-film-open");
      document.body.classList.remove("ai-film-closing");
      return;
    }
    /* ai13：膠片淡出期間 sheet 保持 hidden，淡出結束才揭開，
       不再半透明疊字；reduced-motion 時立即揭開。 */
    document.body.classList.add("ai-film-closing");
    window.clearTimeout(filmCloseTimer);
    filmCloseTimer = window.setTimeout(function () {
      document.body.classList.remove("ai-film-open");
      document.body.classList.remove("ai-film-closing");
      syncPage();
    }, reduced ? 30 : 740);
    syncPage();
  }
  function filmOpen() { return !!(filmEl && filmEl.classList.contains("on")); }

  /* ---------- 頁面情境標記（只認實際可見的覆蓋層，不誤標） ---------- */
  function tagSheetItems() {
    $$(".ly-sheet .ly-item").forEach(function (item) {
      var tab = item.getAttribute("data-tab") || "";
      var kind = tab === "回憶" ? "memories"
        : tab === "成員" ? "member"
        : tab === "專輯" ? "album"
        : tab === "抽卡" ? "cards" : "";
      if (kind) item.setAttribute("data-ai-kind", kind);
    });
  }

  /* fx 層漸層以更高權重注入時，inline !important 收斂（只改呈現） */
  /* ai14 toast 排隊車道：所有系統 toast 統一排在品牌／貨幣列之下
     （基準 top 152px，含測試橫幅＋safe-area），依出現序累計高度
     往下排，互不疊框、不疊品牌與主文案；消失後自動上移補位。
     只改位置，不改各 toast 的觸發、內容與存檔。 */
  var toastSeq = 0;
  function queueToasts() {
    var sels = "#sn-flow-toast,#aef-toast,.aef-toast,#astra-storage-toast," +
      "#astra-ach-toast,#astra-unlock-toast,#astra-lock-tip,.snp-player-notice," +
      "div[class*='bg-[#2a2110]']";
    var list = $$(sels).filter(function (el) {
      var s = window.getComputedStyle(el), r = el.getBoundingClientRect();
      return s.display !== "none" && s.visibility !== "hidden" &&
        parseFloat(s.opacity) > 0.05 && r.height > 0 && el.textContent.trim();
    });
    list.forEach(function (el) {
      if (!el.dataset.aiToastSeq) el.dataset.aiToastSeq = String(++toastSeq);
    });
    list.sort(function (a, b) {
      return Number(a.dataset.aiToastSeq) - Number(b.dataset.aiToastSeq);
    });
    var top = 152;
    /* am：兩 toast 疊壓 hero 標題（14h 標題字從兩框間擠出）——
       量測可見 hero 標題（主線故事）下緣，車道自標題下方起排，
       不疊標題；無標題頁維持 152 基準（品牌／貨幣列之下）。 */
    var heroTitle = $$("main *").filter(function (e) {
      if (e.children.length > 2 || e.closest(".ai-home-copy,#astra-main-home")) return false;
      var t = e.textContent.trim();
      if (t.indexOf("主線故事") < 0 || t.length > 40) return false;
      var r = e.getBoundingClientRect();
      return r.width > 80 && r.height > 10 && r.top > 60 && r.top < 420;
    })[0];
    if (heroTitle) {
      var hb = Math.round(heroTitle.getBoundingClientRect().bottom) + 10;
      if (hb > top) top = Math.min(hb, 340);
      /* an：標題下方車道暫壓 ly-cat 上排——量測可見 ly-cat 下緣與
         底欄上緣，若 ly-cat 下方空區放得下整列 toast（不壓標題、
         不壓 ly-cat、不壓底欄），車道改排該空區；放不下維持標題
         下方車道（暫態覆蓋，內距已收斂縮小壓幅）。 */
      var cats = $$(".ly-cat").map(function (e) { return e.getBoundingClientRect(); })
        .filter(function (r) { return r.width > 0 && r.height > 0 && r.top > 0 && r.top < window.innerHeight; });
      var navEl = $(".ly-nav");
      var navTop = navEl ? navEl.getBoundingClientRect().top : window.innerHeight;
      var totalH = list.reduce(function (acc, el) {
        return acc + Math.round(el.getBoundingClientRect().height) + 8;
      }, -8);
      if (cats.length && list.length) {
        var below = Math.round(Math.max.apply(null, cats.map(function (r) { return r.bottom; }))) + 6;
        if (below > top && below + totalH <= navTop - 6) top = below;
      }
    }
    list.forEach(function (el) {
      el.style.setProperty("top", top + "px", "important");
      el.setAttribute("data-ai-toast-slot", String(top));
      top += Math.round(el.getBoundingClientRect().height) + 8;
    });
    return list.length;
  }
  function polish() {
    queueToasts();
    /* ai15：不強制黑漸層，各頁氛圍背景由樣式表依 data-ai-page 決定 */
    var root = document.querySelector("div.mx-auto");
    if (root) {
      root.style.setProperty("background-image", "none", "important");
      root.style.setProperty("background-color", "transparent", "important");
    }
    document.body.style.setProperty("background-image", "none", "important");
    document.body.style.setProperty("background-color", "#07060d", "important");
    $$(".gacha-hero-img").forEach(function (el) {
      el.style.setProperty("opacity", "1", "important");
      el.style.setProperty("filter", "brightness(1.06)", "important");
      el.style.setProperty("position", "absolute", "important");
      el.style.setProperty("right", "0", "important");
      el.style.setProperty("top", "0", "important");
      el.style.setProperty("width", "64%", "important");
      el.style.setProperty("height", "100%", "important");
      el.style.setProperty("object-fit", "cover", "important");
    });
    $$(".pg-gacha-hero>span span").forEach(function (el) {
      el.style.setProperty("color", "#e8e0cc", "important");
      el.style.setProperty("font-weight", "500", "important");
    });
    $$(".gacha-tab").forEach(function (el) {
      var sel = el.getAttribute("aria-selected") === "true" ||
        el.classList.contains("on") || el.classList.contains("active");
      el.style.setProperty("color", sel ? "#ffffff" : "#a99f88", "important");
      el.style.setProperty("background-color", "transparent", "important");
    });
    var task = document.getElementById("astra-onboard-entry");
    if (task) {
      task.style.setProperty("background-image", "none", "important");
      task.style.setProperty("background-color", "transparent", "important");
    }
    $$(".gacha-tab,.gacha-poolchip").forEach(function (el) {
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("border-radius", "0", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-bottom", "0", "important");
    });
    $$("main button[class*='rounded-full']").forEach(function (el) {
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    $$(".pg-balance,.pg-claimall").forEach(function (el) {
      var claim = el.classList.contains("pg-claimall");
      /* al：clipboard artwork 膠囊列/絲帶在內容區，以 veil 遮罩下半，
         1380 與標籤落在 veil 上不壓膠囊；領取鈕縮高不再黑矩形大塊 */
      el.style.setProperty("background-image",
        claim ? "url('assets/ui-frame/ui-btn-round.webp')"
          : "linear-gradient(180deg,rgba(5,4,12,.42) 0,rgba(5,4,12,.86) 13%,rgba(5,4,12,.96) 26%,rgba(5,4,12,.97) 100%),url('assets/ui-frame/frame-clipboard.webp')", "important");
      el.style.setProperty("background-size", "100% 100%", "important");
      el.style.setProperty("background-position", "center", "important");
      el.style.setProperty("background-repeat", "no-repeat", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border-radius", "0", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-bottom", "0", "important");
      if (claim) {
        el.style.setProperty("color", "#f2ecdf", "important");
        el.style.setProperty("font-size", "14.5px", "important");
        el.style.setProperty("line-height", "1.5", "important");
        el.style.setProperty("padding", "10px 18px", "important");
        el.style.setProperty("min-height", "54px", "important");
        el.style.setProperty("height", "auto", "important");
        $$("*", el).forEach(function (d) {
          d.style.setProperty("font-size", "14.5px", "important");
          d.style.setProperty("line-height", "1.5", "important");
        });
      }
    });
    $$(".ly-sheet .ly-item").forEach(function (el) {
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("min-height", "0", "important");
      if (el.getAttribute("data-ai-kind") === "memories") {
        el.style.setProperty("background-image",
          "url('assets/ui-frame/frame-film-card.webp')", "important");
        el.style.setProperty("background-size", "100% 100%", "important");
        el.style.setProperty("background-repeat", "no-repeat", "important");
        el.style.setProperty("background-color", "transparent", "important");
      } else {
        el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("background-color", "transparent", "important");
      }
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-bottom", "0", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    var sheet = $(".ly-sheet");
    if (sheet) {
      sheet.style.setProperty("background-image",
        "linear-gradient(180deg,rgba(5,4,12,.63),rgba(5,4,12,.8) 42%,rgba(5,4,12,.93)),url('assets/ui-frame/bg-film-room.webp')", "important");
      sheet.style.setProperty("background-size", "cover", "important");
      sheet.style.setProperty("background-position", "center", "important");
      sheet.style.setProperty("border-radius", "0", "important");
      sheet.style.setProperty("width", "100vw", "important");
      sheet.style.setProperty("max-width", "560px", "important");
      sheet.style.setProperty("left", "0", "important");
      sheet.style.setProperty("right", "auto", "important");
      sheet.style.setProperty("border", "0", "important");
      sheet.style.setProperty("border-top", "0", "important");
      sheet.style.setProperty("box-shadow", "none", "important");
    }
    var mom = $(".mom-overlay");
    if (mom) {
      mom.style.setProperty("background-image", "none", "important");
      mom.style.setProperty("background-color", "#07060d", "important");
      mom.style.setProperty("border-radius", "0", "important");
      mom.style.setProperty("width", "100vw", "important");
      mom.style.setProperty("max-width", "none", "important");
      mom.style.setProperty("left", "0", "important");
      var momSheet = $(".mom-sheet", mom);
      if (momSheet) {
        momSheet.style.setProperty("width", "100vw", "important");
        momSheet.style.setProperty("max-width", "560px", "important");
      }
    }
    /* 主頁音樂鈕（無 class）標記，星軌展開時一併退場 */
    if (home) {
      $$("button", home).forEach(function (btn) {
        if (btn.className || btn.id || btn.closest(".mh-topbar,.ai-orbit,.ai-home-copy")) return;
        var r = btn.getBoundingClientRect();
        if (r.width > 24 && r.width < 60 && r.height > 24 && r.height < 60) {
          btn.classList.add("ai-home-music");
          btn.style.setProperty("background-image", "none", "important");
          btn.style.setProperty("background-color", "rgba(7,6,13,.34)", "important");
          btn.style.setProperty("border", "1px solid rgba(220,224,238,.22)", "important");
        }
      });
    }
    /* 音樂／專輯／公司分頁（無 class）標記為文字分頁，去紫水晶 */
    $$("button").forEach(function (btn) {
      var t = btn.textContent.trim().replace(/^[\u2606\u266a\u25ce\s]+/, "");
      if (["專輯介紹", "音樂", "公司介紹"].indexOf(t) >= 0 && !btn.closest(".ly-nav,.ai-orbit")) {
        btn.classList.add("ai-subtab");
        btn.style.setProperty("background-image", "none", "important");
        btn.style.setProperty("background-color", "transparent", "important");
        btn.style.setProperty("border-radius", "0", "important");
      }
    });
    /* 探索兩入口換不同既有場景（原同攝影棚圖），標籤由 CSS 還原顯示 */
    var gateImg = { map: "assets/scene/city-007-celoria-cafe-street-day.jpg",
                    games: "assets/daily/group-daily-amusement.jpg" };
    $$(".mg-gate-card[data-gate]").forEach(function (card) {
      var img = card.querySelector("img.mg-gate-banner"), src = gateImg[card.getAttribute("data-gate")];
      if (img && src && img.getAttribute("src") !== src) img.setAttribute("src", src);
    });

    /* fx 層高權重規則以 inline !important 收斂（只改呈現） */
    var mainEl = document.querySelector("main");
    if (mainEl && document.body.classList.contains("mh-open")) {
      mainEl.style.removeProperty("display");
      mainEl.style.removeProperty("flex-direction");
    } else if (mainEl) {
      mainEl.style.setProperty("display", "flex", "important");
      mainEl.style.setProperty("flex-direction", "column", "important");
      mainEl.style.setProperty("padding-bottom", "0", "important");
    }
    $$("main>div:not(.ac-entry)").forEach(function (el) {
      el.style.setProperty("flex", "1 1 auto", "important");
      el.style.setProperty("min-height", "0", "important");
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("max-height", "none", "important");
    });
    $$(".pg-gacha-hero").forEach(function (el) {
      /* al：hero artwork 上下膠囊列以 veil 遮罩，說明文落在 veil 上
         不溢進膠囊、空膠囊不再看似按鈕（原素材保留） */
      el.style.setProperty("background-image",
        "linear-gradient(180deg,rgba(5,4,12,.95) 0,rgba(5,4,12,.5) 7%,rgba(5,4,12,0) 16%,rgba(5,4,12,0) 34%,rgba(5,4,12,.97) 44%,rgba(5,4,12,.98) 100%),url('assets/ui-frame/frame-gacha-stage.webp')", "important");
      el.style.setProperty("background-size", "100% 100%", "important");
      el.style.setProperty("background-position", "center", "important");
      el.style.setProperty("padding", "16px 18px 12px", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-bottom", "0", "important");
      el.style.setProperty("display", "flex", "important");
      el.style.setProperty("flex-direction", "column", "important");
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("min-height", "0", "important");
      var gi = el.querySelector(".gacha-hero-img"), gt = el.querySelector(":scope>span");
      if (gi) {
        gi.style.setProperty("position", "relative", "important");
        gi.style.setProperty("order", "0", "important");
        gi.style.setProperty("width", "100%", "important");
        gi.style.setProperty("height", "52px", "important");
        gi.style.setProperty("right", "auto", "important");
        gi.style.setProperty("top", "auto", "important");
      }
      if (gt) {
        gt.style.setProperty("position", "relative", "important");
        gt.style.setProperty("order", "1", "important");
        gt.style.setProperty("width", "100%", "important");
        gt.style.setProperty("height", "auto", "important");
        gt.style.setProperty("background-image", "none", "important");
        gt.style.setProperty("background-color", "transparent", "important");
        gt.style.setProperty("padding", "10px 10px 2px 20px", "important");
        Array.prototype.forEach.call(gt.querySelectorAll("span,p"), function (d, di) {
          d.style.setProperty("font-size", di === 0 ? "23px" : "13.5px", "important");
          d.style.setProperty("line-height", di === 0 ? "1.3" : "1.55", "important");
        });
      }
    });
    /* ai16c：暱稱外層金邊圓角＋成員四格底線，fx 樣式表權重高於本層
       CSS，改 polish inline !important 清（量測 border 全 0） */
    $$("div[role='dialog'][aria-label*='開始叫你']").forEach(function (el) {
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("outline", "none", "important");
      el.style.setProperty("border-radius", "0", "important");
      el.style.setProperty("box-shadow", "none", "important");
      el.style.setProperty("background-color", "rgba(4,3,10,.8)", "important");
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("left", "0", "important");
      el.style.setProperty("right", "0", "important");
      el.style.setProperty("top", "0", "important");
      el.style.setProperty("width", "100vw", "important");
      el.style.setProperty("max-width", "none", "important");
      el.style.setProperty("height", "100dvh", "important");
    });
    $$(".pg-member-grid>div").forEach(function (el) {
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-bottom", "0", "important");
      el.style.setProperty("outline", "none", "important");
      el.style.setProperty("border-radius", "0", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("box-shadow", "none", "important");
    });
    /* ai16c：ui-btn-pointed 真呈現位置＝抽卡單抽/十連主按鈕
       （原 CSS 選擇器被 polish 去框 inline 剝掉、從未呈現） */
    $$(".gacha-bigbtn").forEach(function (el) {
      el.style.setProperty("background-image",
        "url('assets/ui-frame/ui-btn-pointed.webp')", "important");
      el.style.setProperty("background-size", "100% 100%", "important");
      el.style.setProperty("background-position", "center", "important");
      el.style.setProperty("background-repeat", "no-repeat", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("outline", "none", "important");
      el.style.setProperty("border-radius", "0", "important");
      el.style.setProperty("box-shadow", "none", "important");
      el.style.setProperty("color", "#f2ecdf", "important");
      el.style.setProperty("padding", "10px 18px 16px", "important");
      el.style.setProperty("font-size", "15px", "important");
      el.style.setProperty("line-height", "1.5", "important");
      el.style.setProperty("white-space", "normal", "important");
      el.style.setProperty("min-height", "88px", "important");
      Array.prototype.forEach.call(el.querySelectorAll("*"), function (d) {
        d.style.setProperty("font-size", "13px", "important");
        d.style.setProperty("line-height", "1.35", "important");
      });
    });
    /* al：抽卡真按鈕（單抽/十連 drawbar）以 flex order 提前至 hero 正下方，
       首屏可見可點，不動 React DOM 結構與 handler */
    $$(".gacha-drawbar").forEach(function (bar) {
      var parent = bar.parentElement;
      if (!parent) return;
      parent.style.setProperty("display", "flex", "important");
      parent.style.setProperty("flex-direction", "column", "important");
      Array.prototype.forEach.call(parent.children, function (kid) {
        kid.style.setProperty("flex", "none", "important");
        kid.style.setProperty("order",
          kid.classList.contains("pg-gacha-hero") ? "0"
          : kid.classList.contains("gacha-drawbar") ? "1" : "2", "important");
      });
      bar.style.setProperty("margin-top", "8px", "important");
    });
    /* am：卡池列淡尖角輪廓是 stage-grid 底圖圖形透出，以上下漸層
       veil 壓在卡池列容器上（非 CSS 框、邊緣淡出），文字靠陰影可讀 */
    $$(".gacha-poolchip").forEach(function (chip) {
      var wrap = chip.parentElement;
      if (!wrap || wrap.dataset.aiChipVeil) return;
      wrap.dataset.aiChipVeil = "1";
      wrap.style.setProperty("background-image",
        "linear-gradient(180deg,transparent,rgba(5,4,12,.84) 10%,rgba(5,4,12,.84) 90%,transparent)", "important");
      wrap.style.setProperty("padding", "6px 2px", "important");
      wrap.style.setProperty("margin-top", "6px", "important");
    });
    /* am：行程「任務（N 個可領）／星墨紀錄」鈕不折行不擠壓底欄 */
    $$(".pg-missions button").forEach(function (btn) {
      var t = btn.textContent.trim();
      if (!/^任務（|^星墨紀錄$/.test(t)) return;
      btn.style.setProperty("white-space", "nowrap", "important");
      btn.style.setProperty("font-size", "15px", "important");
      btn.style.setProperty("line-height", "1.4", "important");
      btn.style.setProperty("padding", "12px 4px", "important");
      btn.style.setProperty("min-height", "0", "important");
      btn.style.setProperty("height", "auto", "important");
    });
    $$(".pg-collect-hero").forEach(function (el) {
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    $$(".ly-sheet .ly-close,.ly-sheet .astra-gear-btn").forEach(function (el) {
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    /* 探索入口圖改掛卡片底圖（fx 會把 img src 換回攝影棚圖） */
    $$(".mg-gate-card[data-gate]").forEach(function (card) {
      var src = gateImg[card.getAttribute("data-gate")];
      if (!src) return;
      /* 20270101a：不再掛不透明框圖底（雙外框＋拉伸），照片全幅 */
      card.style.setProperty("background-image", "none", "important");
      card.style.setProperty("padding", "0", "important");
      var img = card.querySelector("img.mg-gate-banner");
      if (img) {
        if (img.getAttribute("src") !== src) img.setAttribute("src", src);
        img.style.setProperty("opacity", "1", "important");
        img.style.setProperty("height", "100%", "important");
        img.style.setProperty("object-fit", "cover", "important");
      }
    });

    /* ai16c 情境真框：音樂 record 底＋透明 veil 播放面板（music-sheet
       artwork 含假控件不適用，見 ai16c CSS 註）、行程 desk-grid、
       抽卡 stage-grid 頁底、貨幣真圖示（星墨瓶／銀星幣） */
    $$(".pg-music").forEach(function (el) {
      el.style.setProperty("background-image",
        "radial-gradient(ellipse 54% 36% at 102% 4%,rgba(5,4,12,.97),rgba(5,4,12,.9) 52%,rgba(5,4,12,0) 80%),radial-gradient(ellipse 74% 42% at 38% 40%,rgba(230,211,163,.1),rgba(230,211,163,0) 68%),linear-gradient(180deg,rgba(5,4,12,.16),rgba(5,4,12,.34) 48%,rgba(5,4,12,.55)),url('assets/ui-frame/frame-record.webp')", "important");
      el.style.setProperty("background-size", "cover", "important");
      el.style.setProperty("background-position", "center", "important");
      var sec = el.querySelector("section");
      if (sec) {
        sec.style.setProperty("background-image",
          "radial-gradient(ellipse 96% 92% at 50% 42%,rgba(5,4,12,.3),rgba(5,4,12,.06) 68%,rgba(5,4,12,0) 80%)", "important");
        sec.style.setProperty("background-color", "transparent", "important");
        sec.style.setProperty("border", "0", "important");
        sec.style.setProperty("outline", "none", "important");
        sec.style.setProperty("border-radius", "0", "important");
        sec.style.setProperty("box-shadow", "none", "important");
        sec.style.setProperty("padding", "14px 18px 16px", "important");
      }
      el.style.setProperty("padding-top", "18px", "important");
      el.style.setProperty("padding-bottom", "104px", "important");
      el.style.setProperty("background-position", "0% center", "important");
    });
    $$(".pg-missions").forEach(function (el) {
      el.style.setProperty("background-image",
        "linear-gradient(180deg,rgba(5,4,12,.55),rgba(5,4,12,.9)),url('assets/ui-frame/frame-desk-grid.webp')", "important");
      el.style.setProperty("background-size", "cover", "important");
      el.style.setProperty("background-position", "center top", "important");
    });
    var gachaRoot = document.querySelector(".gacha-tabbar");
    if (gachaRoot) {
      var gp = gachaRoot.closest("main>div") || gachaRoot.parentElement;
      if (gp) {
        gp.style.setProperty("background-image",
          "linear-gradient(180deg,rgba(5,4,12,.58),rgba(5,4,12,.94)),url('assets/ui-frame/frame-stage-grid.webp')", "important");
        gp.style.setProperty("background-size", "cover", "important");
        gp.style.setProperty("background-position", "center top", "important");
      }
    }
    $$("#astra-main-home .cur-ic").forEach(function (img, i) {
      var want = i === 0 ? "assets/ui-frame/ui-ink-bottle.webp" : "assets/ui-frame/ui-silver-coin.webp";
      if (img.getAttribute("src") !== want) img.setAttribute("src", want);
    });
    $$(".mom-overlay").forEach(function (el) {
      el.style.setProperty("background-image",
        "linear-gradient(180deg,rgba(5,4,12,.5),rgba(5,4,12,.9)),url('assets/ui-frame/frame-film-star.webp')", "important");
      el.style.setProperty("background-size", "cover", "important");
      el.style.setProperty("background-position", "center", "important");
      el.style.setProperty("border", "0", "important");
    });
    $$(".pg-balance img.cur-ic").forEach(function (img) {
      if (img.getAttribute("src") !== "assets/ui-frame/ui-ink-bottle.webp")
        img.setAttribute("src", "assets/ui-frame/ui-ink-bottle.webp");
    });
    /* 音樂播放卡／文章列 inline 去紫（fx 高權重） */
    $$(".pg-music section,.pg-music article").forEach(function (el) {
      if (!(el.tagName === "SECTION" && el === el.closest(".pg-music")?.querySelector("section")))
        el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-bottom", "0", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    $$("header button").forEach(function (el) {
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("border", "0", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    /* 桌面主頁空白鍵小膠囊退場 */
    if (home && home.classList.contains("open")) {
      $$("span,button,div").forEach(function (el) {
        if (el.children.length === 0 && el.textContent.trim() === "空白鍵")
          el.style.setProperty("display", "none", "important");
      });
    }

    /* 收藏 hub 圓角圖卡 → 文字行；音樂播放鈕圖示還原 */
    $$(".ly-sheet .mgx-hub-card").forEach(function (el) {
      el.style.setProperty("background-image", "none", "important");
      el.style.setProperty("background-color", "transparent", "important");
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("min-height", "62px", "important");
      el.style.setProperty("border-radius", "0", "important");
    });
    $$(".pg-music section button").forEach(function (btn) {
      if (!btn.textContent.trim() && !btn.querySelector("svg,img") &&
          !btn.querySelector(".ai-play-glyph")) {
        var g = document.createElement("span");
        g.className = "ai-play-glyph";
        g.textContent = "▶";
        g.setAttribute("aria-hidden", "true");
        btn.appendChild(g);
      }
    });

    $$(".ly-sheet .mgx-hub-card img").forEach(function (el) {
      el.style.setProperty("display", "none", "important");
    });
    if (home && home.classList.contains("open")) {
      if (window.innerWidth >= 1024) {
        home.style.setProperty("position", "fixed", "important");
        home.style.setProperty("inset", "0", "important");
        home.style.setProperty("left", "0", "important");
        home.style.setProperty("width", "calc(100vw + 88px)", "important");
        home.style.setProperty("height", "100dvh", "important");
      }
      $$("span,button,div,kbd").forEach(function (el) {
        var t = el.textContent.trim();
        if (t === "空白鍵" || t === "⌨空白鍵") {
          var n = el;
          for (var i = 0; i < 3 && n; i++) {
            n.style.setProperty("display", "none", "important");
            n = n.parentElement;
            if (n && (n.classList.contains("ai-home-copy") || n.id === "astra-main-home")) break;
          }
        }
      });
    }

    /* 桌面主頁：底欄左溝退場、舞台滿版、繼續故事旁按鍵膠囊退場 */
    var navEl = document.querySelector("nav:has(>.ly-nav)");
    if (navEl) {
      if (document.body.classList.contains("mh-open")) {
        navEl.style.setProperty("display", "none", "important");
      } else {
        navEl.style.removeProperty("display");
      }
    }
    if (home && home.classList.contains("open") && window.innerWidth >= 1024) {
      home.style.setProperty("transform", "translateX(-88px)", "important");
      $$(".ai-home-copy *").forEach(function (el) {
        if (el.closest(".ai-line-btn") || el.classList.contains("ai-kicker")) return;
        var t = el.textContent.trim();
        if (t.length <= 5 && el.children.length <= 2 && t &&
            !/安可|星軌|陸燼|SE130|繼續/.test(t)) {
          el.style.setProperty("display", "none", "important");
        }
      });
    }

    if (home && home.classList.contains("open") && window.innerWidth >= 1024) {
      $$(".mh-topbar,.ai-home-copy,#astra-onboard-entry").forEach(function (el) {
        el.style.setProperty("left", "110px", "important");
      });
      $$("span,button,div,kbd,a").forEach(function (el) {
        var t = el.textContent.trim();
        if (t.length <= 12 && t.indexOf("空白") >= 0 && el.children.length <= 2 &&
            true) {
          el.style.setProperty("display", "none", "important");
        }
      });
    }

    /* ai12 全元素去紫兜底：薰衣草字/圖示與紫色背景色塊逐元素量測收斂
       （verify 同口徑全掃 main/header/nav/sheet/album-tabs）。
       主頁開啟時不掃（舞台圖與品牌金字不受影響，也省效能）。 */
    if (!document.body.classList.contains("mh-open")) {
      $$("main *,header *,nav *,.ly-sheet *,#ly-album-tabs *").forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= window.innerHeight) return;
        var st = window.getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden") return;
        var leaf = el.children.length === 0 || el.tagName === "svg" || el.tagName === "SVG" ||
          (el.children.length <= 2 && Array.prototype.some.call(el.childNodes, function (n) {
            return n.nodeType === 3 && n.textContent.trim(); }));
        if (st.textShadow && st.textShadow !== "none") {
          var sm = st.textShadow.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (sm && Number(sm[3]) - Number(sm[1]) > 40)
            el.style.setProperty("text-shadow", "none", "important");
        }
        if (st.filter && st.filter.indexOf("drop-shadow") >= 0) {
          var fm = st.filter.match(/[0-9]+/g);
          if (fm && Number(fm[2]) - Number(fm[0]) > 30)
            el.style.setProperty("filter", "none", "important");
        }
        if (st.boxShadow && st.boxShadow !== "none") {
          var bm2 = st.boxShadow.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (bm2 && Number(bm2[3]) - Number(bm2[1]) > 40)
            el.style.setProperty("box-shadow", "none", "important");
        }
        if (leaf) {
          var cm = st.color.match(/\d+/g);
          if (cm) {
            var c = cm.map(Number);
            if (c[2] - c[0] > 14 && c[2] > 120) {
              var glyph = /^[♪✦✧☆◎\s]+$/.test(el.textContent || "");
              el.style.setProperty("color", glyph ? "#e6d3a3" : "#c9bfa5", "important");
            }
          }
        }
        var scm = st.stroke && st.stroke.match(/[0-9]+/g);
        if (scm && Number(scm[2]) - Number(scm[0]) > 14 && Number(scm[2]) > 120)
          el.style.setProperty("stroke", "#e6d3a3", "important");
        var fcm = st.fill && st.fill.match(/[0-9]+/g);
        if (fcm && Number(fcm[2]) - Number(fcm[0]) > 14 && Number(fcm[2]) > 120)
          el.style.setProperty("fill", "#e6d3a3", "important");
        if (r.width > 80 && r.height > 24) {
          var bm = st.backgroundColor.match(/[\d.]+/g);
          if (bm) {
            var bg = bm.map(Number);
            var alpha = bg.length > 3 ? bg[3] : 1;
            if (alpha > 0.2 && bg[2] - bg[0] > 12 && bg[2] - bg[1] > 8) {
              el.style.setProperty("background-color", "transparent", "important");
              if (st.backgroundImage.indexOf("url(") < 0)
                el.style.setProperty("background-image", "none", "important");
            }
          }
        }
      });
    }
  }
  function syncPage() {
    var page = "home";
    if (filmOpen()) page = "film";
    else if (memberEl && memberEl.classList.contains("on")) page = "member";
    else if (!document.body.classList.contains("mh-open")) {
      var active = $(".ly-nav button.ly-on, .ly-nav button[aria-current='page']");
      page = active ? (active.getAttribute("data-cat") || "page") : "page";
      var mom = $(".mom-overlay");
      var chat = $("#astra-chat");
      if (mom && visible(mom)) page = "moments";
      else if (chat && visible(chat) && chat.querySelector(".ac-wrap")) page = "chat";
      else if (visible($(".ly-sheet-wrap.open"))) page = "collect-sheet";
    }
    if (document.body.getAttribute("data-ai-page") !== page) {
      document.body.setAttribute("data-ai-page", page);
      document.body.classList.remove("ai-page-enter");
      void document.body.offsetWidth;
      document.body.classList.add("ai-page-enter");
    }
    var albumTabs = document.getElementById("ly-album-tabs");
    if (albumTabs) {
      if (page === "home") albumTabs.style.setProperty("display", "none", "important");
      else albumTabs.style.removeProperty("display");
    }
    tagSheetItems();
    polish();
  }

  function init() {
    injectCss();
    buildHome();
    syncPage();
    /* 監聽收斂：只看 body 直接子節點（覆蓋層插入）與 body class，
       不做全域 subtree class 監聽 */
    var queued = false;
    function queueSync() {
      if (queued) return; queued = true;
      window.setTimeout(function () {
        queued = false;
        if (!built) buildHome();
        syncPage();
      }, 200);
    }
    if (window.MutationObserver) {
      new MutationObserver(queueSync).observe(document.body,
        { childList: true, attributes: true, attributeFilter: ["class"] });
    }
    /* 回憶項目：先進膠片頁（capture 攔截，原入口由膠片頁底部直達） */
    document.addEventListener("click", function (e) {
      var item = e.target.closest && e.target.closest('.ly-item[data-tab="回憶"]');
      if (item && !filmBypass) {
        e.preventDefault();
        e.stopPropagation();
        showFilm();
      }
    }, true);
    document.addEventListener("click", function (e) {
      var navBtn = e.target.closest && e.target.closest(".ly-nav button[data-cat]");
      if (navBtn && navBtn.getAttribute("data-cat") !== "main") {
        setOpen(false); hideMember(); hideFilm();
      }
      window.setTimeout(syncPage, 420);
    }, true);
    window.addEventListener("hashchange", queueSync);
  }

  window.__astraOrbitUI = {
    version: VERSION, deployable: false,
    open: function () { buildHome(); setOpen(true); },
    close: function () { setOpen(false); },
    setFocus: setFocus, enter: enter,
    showMember: showMember, hideMember: hideMember,
    showFilm: showFilm, hideFilm: hideFilm,
    state: function () {
      return { version: VERSION, deployable: false, built: built, open: open,
        focus: MENU[focus].id, member: MEMBERS[mi].name,
        memberOpen: !!(memberEl && memberEl.classList.contains("on")),
        filmOpen: filmOpen(),
        page: document.body.getAttribute("data-ai-page") };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
