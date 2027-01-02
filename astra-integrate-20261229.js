/* ASTRA:INK 增量整合層 20270101a（探索頁/共用頁面容器捲動架構：高度鏈單一來源
   --astra-chrome-top（BGM＋測試橫幅＋safe-area），app 根容器回滿 100dvh、
   底導覽貼視窗底（舊鏈 body padding 被全屏層歸零＋根高扣橫幅 28px，
   全站底部留 28px 死帶、內容少一截）；header/main 明確 width:100%
   （flex column 子元素 margin-inline:auto 無寬度會 shrink-to-fit，
   820 平板探索 main 只剩 343px、各頁寬度不一致）；main 捲動容器統一
   overscroll contain＋子元素 flex-shrink:0 不再被壓扁裁切（探索 gate
   內容 617px 被壓進 483px 盒、末列沉到導覽下）；探索 hub 文字行標籤
   回靜態流（舊 absolute bottom 偏移在 31px 行高被 overflow 裁掉，
   英文標籤全滅、中文半裁）、行高保觸控；gate 卡拿掉不透明框圖雙外框
   （orbit-ui 同批改來源）、高度 clamp 統一、≥640 兩欄用滿寬度。
   只改呈現架構：入口位置/順序/功能/資料不動。20261229r：故事目錄返回鈕修正見 astra-ui-lifecycle.js presentStoryReturn：目錄時返回鈕浮到播放器根層 z9000 之上並預留品牌空間、閱讀時隱藏避免與回到章節鈕重疊；整合層本身僅版號。q：BGM sheet 視覺層級：sheet 在 app 根層 stacking context（relative+z70/90）內、自身 z 再高也被 body 層設定 z140 蓋住，390 僅露右緣；sheet 開啟時根層 z 改 auto 解除 context，sheet z2147482100 自然在設定之上、鎖定彈窗/封面 z2147482300 之下，與 p Esc 順序一致；功能/存檔/數值不動。p：BGM sheet 與設定同開時 Esc 先關上層 BGM、再取消刪除確認、再關設定；桌面郵箱左緣讓出左導覽。o：設定面板 Esc 關閉（刪除確認開啟時先取消確認、一層一關）＋桌面設定面板左緣讓出左導覽，與鎖定彈窗/封面/BGM sheet/收藏一致；設定功能/存檔/數值不動。n：每日登入通知條持續遮主視覺/上排入口卡且無自動消失：收窄置中、本體不擋點擊、9 秒淡出，× 手動關閉與入帳不動。m：820px 平板本機逐頁回歸 P2：收藏等 .ly-sheet 寬 430 靠左、
   右半全空；平板區間 sheet 置中加寬。l：390px 訊息/收藏 overlay 蓋住手機底導覽、
   收藏標題直排；overlay 高度上收露出底導覽、標題不折字。k：鎖定彈窗/封面 modal 全屏遮罩後，
   點被遮罩的頂部 BGM 列/橫幅位置被基底全屏遮罩 handler 當 backdrop 關閉 modal；
   頂部條帶 click 守門，遮罩一般空白 backdrop dismiss 與 Esc/按鈕關閉保留）
   基底 work/index.html 完整遊戲 + snapshot-20261229-1832/盤點-20261229.md 定案。
   只改呈現層（CSS/JS 注入）：不改核心玩法、機制、劇情、數值、資料、功能；
   已刪小遊戲/多餘卡池只隱藏呈現入口，程式與資料保留、可回復。
   未定案保留現有（公司部門映射、卡牌升級、ia/au 主畫面方向不動）。 */
(function () {
  "use strict";
  if (window.__astraIntegrate20261229) return;
  window.__astraIntegrate20261229 = "20270101ai";

  /* 20270101 閃爍修復（蓮影片：故事篇章紫卡重影閃爍）：
     根因是 observer 互觸循環——astra-playable 每逢 mutation
     無條件重寫「你的旅程」按鈕 innerHTML 為「下一步：序章」，
     astra-auditfix TEXT_MAP 再改寫成「依進度接著讀」，每次
     改寫都產生 mutation 觸發對方，約 400ms 一輪無限重繪，
     整列卡片跟著閃。線上 playable/auditfix 為基底版、不在
     delta 內，故在整合層攔截該按鈕的 innerHTML 寫入：先把
     副標正規化為定案文案，內容與現況相同就不寫入，從源頭
     斷開循環。只影響該按鈕呈現文字，不改進度/功能/資料；
     進度真的改變時內容不同，照常寫入更新。 */
  (function guardJourneyWrite() {
    var proto = Element.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, "innerHTML");
    if (!desc || !desc.set || !desc.get || proto.__astraJourneyGuard) return;
    proto.__astraJourneyGuard = true;
    Object.defineProperty(proto, "innerHTML", {
      configurable: true, enumerable: desc.enumerable,
      get: function () { return desc.get.call(this); },
      set: function (v) {
        if (this.getAttribute && this.getAttribute("data-aef") === "journey" &&
            typeof v === "string") {
          v = v.replace("下一步：序章", "依進度接著讀");
          if (desc.get.call(this) === v) return;
        }
        desc.set.call(this, v);
      }
    });
  })();

  var css = [
    ":root{--astra-bgm-h:34px;--astra-frame:rgba(5,7,14,.76)}",
    "html{scrollbar-gutter:stable}", /* 桌面捲軸出現/消失不推擠背景 */
    /* ---- BGM 置頂一行，不浮內容：全寬條，內容整體下移預留 ---- */
    "#astra-bgm-topbar{position:fixed;top:0;left:0;right:0;height:calc(var(--astra-bgm-h) + env(safe-area-inset-top,0px));",
    "padding-top:env(safe-area-inset-top,0px);z-index:2147482000;display:flex;align-items:center;gap:8px;",
    "padding-left:14px;padding-right:14px;box-sizing:border-box;background:rgba(5,7,14,.94);",
    "border-bottom:1px solid rgba(220,224,238,.18);color:#e9e2d0;font-size:12px;letter-spacing:.08em;",
    "white-space:nowrap;overflow:hidden;cursor:pointer}",
    "#astra-bgm-topbar .ab-note{color:#e6d3a3}",
    "#astra-bgm-topbar .ab-label{overflow:hidden;text-overflow:ellipsis;flex:1}",
    "#astra-bgm-topbar .ab-state{color:#a99f88;font-size:11px}",
    "html.astra-bgm-hide #astra-bgm-topbar{display:none}",
    /* 預留高度：測試條、主頁 HUD、功能頁 header、收藏 sheet 一起下移，不被壓 */
    "body{padding-top:var(--astra-bgm-h)}",
    "/* 2027-01-01 桌面背景跳動修正：BGM列隱藏時body上距固定不切換，避免整頁背景上下跳 */",
    "html.astra-bgm-hide body{padding-top:var(--astra-bgm-h)}",
    "#astra-test-banner,.astra-test-banner{top:var(--astra-bgm-h)!important}",
    "html.astra-bgm-hide #astra-test-banner,html.astra-bgm-hide .astra-test-banner{top:var(--astra-bgm-h)!important}",
    "#astra-main-home.ai-orbit-home .mh-topbar{top:calc(env(safe-area-inset-top,0px) + var(--astra-bgm-h) + 40px)!important}",
    ".ly-sheet-wrap{top:calc(var(--astra-bgm-h) + 30px)!important;height:calc(100dvh - var(--astra-bgm-h) - 30px)!important}",
    /* 訊息頁標題不被 BGM 條＋測試條切 */
    "#astra-chat{padding-top:calc(var(--astra-bgm-h) + 30px)!important;box-sizing:border-box}",
    /* 舊浮動音樂膠囊退場，改由置頂條呈現（點擊仍走既有按鈕） */
    ".ai-home-music{opacity:0!important;pointer-events:none!important}",
    /* ---- 框加深不透明 .76、背景延續不全黑 ---- */
    "html,body{background-color:#0c1120!important}",
    "main article,main section[class*='rounded-'],main div[class*='rounded-3xl'],main div[class*='rounded-2xl'],",
    ".ly-item,#astra-chat .chat-bubble,.mom-card{background-color:var(--astra-frame)!important}",
    "main{background-image:linear-gradient(180deg,transparent,rgba(12,17,32,.84))!important}",
    /* ---- 回憶膠片書房：漸層壓暗保可讀，膠片列半透明透背景 ---- */
    "body .ly-sheet{background-image:linear-gradient(180deg,rgba(5,7,14,.42),rgba(5,7,14,.82))!important}",
    /* ---- 收藏星軌五類節點 ---- */
    "#astra-collect-orbit{display:flex;justify-content:space-between;align-items:flex-end;",
    "margin:6px 10px 14px;padding:10px 6px 4px;border-bottom:1px solid rgba(220,224,238,.16)}",
    "#astra-collect-orbit button{background:none;border:0;color:#a99f88;font:inherit;font-size:12px;",
    "letter-spacing:.14em;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;padding:4px 2px}",
    "#astra-collect-orbit button i{width:9px;height:9px;transform:rotate(45deg);display:block;",
    "border:1px solid rgba(230,211,163,.65);background:rgba(5,7,14,.76)}",
    "#astra-collect-orbit button.on{color:#fff}",
    "#astra-collect-orbit button.on i{background:#e6d3a3;box-shadow:0 0 10px rgba(230,211,163,.8)}",
    "#astra-collect-orbit button:nth-child(1),#astra-collect-orbit button:nth-child(5){transform:translateY(-14px)}",
    "#astra-collect-orbit button:nth-child(2),#astra-collect-orbit button:nth-child(4){transform:translateY(-6px)}",
    /* ---- 卡冊未獲得反黑＋鎖＋？？？，不能點 ---- */
    ".astra-card-locked{position:relative!important;pointer-events:none!important}",
    ".astra-card-locked img{filter:grayscale(1) brightness(.14) blur(2px)!important}",
    ".astra-card-locked::after{content:'🔒 ？？？';position:absolute;inset:0;display:flex;",
    "align-items:center;justify-content:center;color:#d9d0ba;font-size:15px;letter-spacing:.2em;",
    "background:rgba(3,4,9,.55);z-index:9}",
    /* 未獲得不露名/台詞/稀有度字：文字全透明，圖反黑保留輪廓 */
    ".astra-card-locked *:not(img){color:transparent!important;text-shadow:none!important}",
    /* ---- 故事篇章橫幅透明融入 ---- */
    ".astra-story-banner-soft{opacity:.55!important;filter:saturate(.75) brightness(.9);",
    "-webkit-mask-image:linear-gradient(180deg,transparent,#000 18%,#000 82%,transparent);",
    "mask-image:linear-gradient(180deg,transparent,#000 18%,#000 82%,transparent)}",
    /* ---- 行程領完反灰 ---- */
    ".astra-claimed-grey{filter:grayscale(.9);opacity:.55}",
    ".astra-claimed-grey button{background:rgba(90,94,108,.5)!important;color:#c9ccd6!important;",
    "border-color:rgba(180,186,205,.35)!important;pointer-events:none}",
    /* ---- 抽卡星門：黑銀星軌橢圓環＋金光縫（取代紫水晶拱門呈現） ---- */
    ".astra-stargate-rings{position:absolute;left:50%;top:42%;width:min(72vw,340px);aspect-ratio:1;",
    "transform:translate(-50%,-50%);pointer-events:none;z-index:2}",
    ".astra-stargate-rings i{position:absolute;inset:0;border-radius:50%;display:block;",
    "border:1px solid rgba(220,224,238,.75);transform:rotateX(62deg);animation:astra-ring 14s linear infinite}",
    ".astra-stargate-rings i:nth-child(2){inset:9%;border-color:rgba(230,211,163,.85);animation-direction:reverse}",
    ".astra-stargate-rings i:nth-child(3){inset:-7%;border-style:dashed;border-color:rgba(220,224,238,.4)}",
    ".astra-stargate-rings b{position:absolute;left:50%;top:8%;bottom:8%;width:3px;transform:translateX(-50%);",
    "background:linear-gradient(180deg,transparent,#ffe9b0,transparent);box-shadow:0 0 26px 6px rgba(255,217,138,.65)}",
    "@keyframes astra-ring{to{transform:rotateX(62deg) rotate(360deg)}}",
    /* 20261229f：點抽 overlay 本體黑銀化（基底紫底圖＋紫水晶拱門 pseudo 退場，
       改呈現黑銀星軌環；只改呈現，不動抽卡邏輯/機率/結果） */
    "html body .gacha-overlay.gacha-overlay{background-image:linear-gradient(180deg,rgba(5,7,14,.96),rgba(10,13,24,.98))!important}",
    ".gacha-overlay .gacha-anim-stage::before,.gacha-overlay .gacha-anim-stage::after{display:none!important;content:none!important}",
    ".gacha-overlay .gacha-ring{border-color:rgba(220,224,238,.35)!important}",

    /* ---- 人物地板基準：人物圖腳底沉到對話框後，不懸空不踩框 ---- */
    ".astra-floor-actor{bottom:-6%!important;align-self:flex-end}",
    "img.astra-floor-actor{object-position:50% 100%!important}",
    /* 已刪小遊戲／多餘卡池入口隱藏（程式保留） */
    ".astra-hidden-entry{display:none!important}",
    /* ---- 20261229b 回歸修正：測試登入、BGM sheet、鎖定彈窗、抽卡頁首/hero ---- */
    "html body #astra-test-account-btn{top:5px!important;right:10px!important;z-index:2147482200!important;",
    "background:rgba(5,7,14,.92)!important;color:#e9e2d0!important;",
    "border:1px solid rgba(220,224,238,.4)!important;border-radius:999px!important;padding:3px 10px!important}",
    "html body header.pt-safe{margin-top:calc(var(--astra-bgm-h) + 32px)!important}",
    "html.astra-bgm-hide body header.pt-safe{margin-top:calc(var(--astra-bgm-h) + 32px)!important}",
    "html body header.pt-safe:has(div[role='dialog'][aria-label='背景音設定']){display:flex!important;visibility:hidden!important}",
    /* 20261229h：sheet 底上收（bottom 20、max-height 再扣 16）＋
       padding-bottom 加大，捲到底末列留白明確、sheet 不貼視窗底。
       20261229i：h 線上未捲動末列仍貼視窗底被裁（本機精確量測 1920：
       sheet 70–931 距視窗底 28px、捲到底留白 57px 與 h 宣稱一致，
       線上 12px/45px 為視覺估計誤差；但未捲時末列 y915–955 僅露
       16px、列底距視窗底僅 4px 屬實）。sheet 內列上下 padding
       8→6px（列高 40→36、17 列省 68px）＋padding-bottom 56→48，
       桌面全列恰好容納、開 sheet 第一眼末列完整露出不貼邊；390
       仍可捲且捲距縮短（188→約 110px），末列更容易到達。
       不動 BGM 功能、歌單與播放邏輯。 */
    "html body header.pt-safe div[role='dialog'][aria-label='背景音設定']:not(#astra-main-home):not(#astra-chat){position:fixed!important;visibility:visible!important;bottom:20px!important;",
    "top:calc(var(--astra-bgm-h) + 36px)!important;right:12px!important;left:auto!important;",
    "width:min(20rem,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;height:auto!important;",
    "max-height:calc(100dvh - var(--astra-bgm-h) - 64px)!important;z-index:2147482100!important;box-sizing:border-box!important;",
    "margin:0!important;overflow-y:auto!important;overscroll-behavior:contain!important;padding-bottom:48px!important;",
    "scrollbar-width:thin!important;scrollbar-color:rgba(230,211,163,.65) rgba(5,7,14,.4)!important}",
    "html body header.pt-safe div[role='dialog'][aria-label='背景音設定']::-webkit-scrollbar{width:6px}",
    "html body header.pt-safe div[role='dialog'][aria-label='背景音設定']::-webkit-scrollbar-thumb{",
    "background:rgba(230,211,163,.65);border-radius:3px}",
    /* 20261229g：× 原 absolute 在捲動容器內，捲到底上移與右上登入膠囊
       重疊（390 甚至捲出畫面無法關）；改 fixed 釘 sheet 右上，44px 觸控區。
       sheet top=bgm+36/right=12，× top 同 sheet top、right=16 貼齊
       sheet 內緣（20261229i 上移 4px：未捲時 × 底 114、首列 top 115，
       不再壓首列右緣），與登入膠囊（bottom 約 27px）不重疊。
       列尾「…・尚未收錄」span 不折字。 */
    ".astra-bgm-close{position:fixed;top:calc(var(--astra-bgm-h) + 36px);right:16px;",
    "width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border-radius:50%;",
    "border:1px solid rgba(220,224,238,.45);background:rgba(5,7,14,.92);color:#f4f1ff;font-size:17px;",
    "line-height:1;cursor:pointer;z-index:3;pointer-events:auto!important}",
    "html body header.pt-safe div[role='dialog'][aria-label='背景音設定'] button:not(.astra-bgm-close){padding-top:6px!important;padding-bottom:6px!important;min-height:36px!important}",
    "html body header.pt-safe div[role='dialog'][aria-label='背景音設定'] button span{white-space:nowrap}",
    /* 20261229h：音樂封面大圖彈窗（基底 fixed inset-0 z-50）被全域
       dialog 規則 max-width:430px/92vw＋margin:44px 0 24px 壓成左側
       窄欄，左導覽（z 高於 50）壓住圖說左側。只修呈現：全視窗置中、
       圖說完整；不動播放邏輯、歌單與封面素材。所有歌曲封面彈窗同
       aria 後綴一併適用。選擇器尾 :not(#…) 累計 ID 權重，須高於基底
       全域 dialog 規則（[role=dialog]＋8 個 :not(#id)）才壓得過
       max-width/margin。
       20261229j：i 線上回歸 P2，modal 本體全視窗但 z 低於 BGM 置頂條
       （2147482000）與測試登入膠囊（2147482200），頂部列與測試橫幅
       未被遮罩、BGM 列仍可點開 sheet 疊在 modal 下。改採全屏遮罩
       一致性：modal z 2147482300 高於 BGM 列/橫幅/登入膠囊，遮罩
       真正全屏，modal 開啟期間頂部列不可點（JS 另加點擊守門）。 */
    "html body div[role='dialog'][aria-label$='封面完整大圖']:not(#astra-main-home):not(#astra-chat):not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-lock-modal){position:fixed!important;",
    "top:0!important;left:0!important;right:0!important;bottom:0!important;",
    "width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;",
    "margin:0!important;box-sizing:border-box!important;z-index:2147482300!important;",
    "padding:calc(var(--astra-bgm-h) + 16px) 16px 20px!important;",
    "display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important}",
    "html body div[role='dialog'][aria-label$='封面完整大圖']:not(#astra-main-home):not(#astra-chat):not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-lock-modal) img{max-width:min(92vw,880px)!important;",
    "max-height:calc(100dvh - var(--astra-bgm-h) - 150px)!important;width:auto!important;height:auto!important;object-fit:contain!important}",
    "html body div[role='dialog'][aria-label$='封面完整大圖']:not(#astra-main-home):not(#astra-chat):not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-lock-modal) p{max-width:92vw!important;text-align:center!important}",
    /* 20261229j P1：鎖定彈窗原 top=bgm+30（實測 y108，含全域 dialog
       margin）且 z 100001 低於 BGM 列，頂部 BGM 列/測試橫幅未遮罩
       仍可真點，點開的 BGM sheet（header stacking context 內）開在
       彈窗下層被模糊、僅標題列露出。同封面 modal 採全屏遮罩：
       top:0、margin:0、z 2147482300，遮罩覆蓋全視窗含頂部列。 */
    "html body #astra-lock-modal#astra-lock-modal#astra-lock-modal#astra-lock-modal#astra-lock-modal#astra-lock-modal#astra-lock-modal#astra-lock-modal#astra-lock-modal{position:fixed!important;top:0!important;left:0!important;right:0!important;",
    "bottom:0!important;width:auto!important;max-width:none!important;max-height:none!important;height:auto!important;margin:0!important;",
    "z-index:2147482300!important;align-items:center!important;justify-content:center!important;padding:16px!important;box-sizing:border-box!important}",
    "html body #astra-lock-modal .qa3-leave{display:none!important}",
    "html body #astra-ach-toast{top:calc(var(--astra-bgm-h) + 42px)!important}",
    /* 20261229e：專輯/音樂/公司分頁列是 app 根層持久列，音樂頁返回主頁
       overlay 時底層頁狀態仍停音樂、分頁列壓主頁頂部殘影（BGM sheet
       開啟時更明顯）。主頁開啟時整列退場，離開主頁（回音樂頁）自動恢復；
       只隱藏呈現，不動分頁功能與頁面狀態。 */
    "body:has(#astra-main-home.open) #ly-album-tabs{display:none!important}",
    "html body .pg-gacha-hero img.gacha-hero-img{position:absolute!important;right:4%!important;left:auto!important;",
    "top:7%!important;width:42%!important;height:82%!important;object-fit:cover!important;",
    "border-radius:1rem!important;z-index:1}",
    ".pg-gacha-hero>span{width:min(52%,26rem)!important;z-index:2}",
    /* 資產整合：卡框 ::after 不得蓋住卡面圖（同 z-index 後繪覆蓋） */
    ".pg-gacha-hero::after{z-index:0!important}",
    "html body .pg-gacha-hero img.gacha-hero-img{z-index:2!important;object-position:50% 14%!important}",
    "@media (max-width:640px){html body .pg-gacha-hero img.gacha-hero-img{width:44%!important;height:78%!important}",
    ".pg-gacha-hero>span{width:54%!important}}",
    /* 20261229j：任一 modal 開啟期間（JS 偵測加 html.astra-modal-open），
       頂部 BGM 列不可點並壓暗、測試橫幅與登入膠囊一併壓暗，層級
       一致；鎖定彈窗/封面 modal 本身已全屏遮罩在其上，此為其他
       modal 的同等呈現，不動各 modal 功能。 */
    "html.astra-modal-open #astra-bgm-topbar{pointer-events:none!important;filter:brightness(.5) saturate(.7)}",
    "html.astra-modal-open #astra-test-banner,html.astra-modal-open .astra-test-banner,",
    "html.astra-modal-open #astra-test-account-btn{filter:brightness(.5) saturate(.7)}",
    /* 封面 modal 在 app 根層（position:relative;z-index:1 的 stacking
       context）內，自身 z 再高也壓不過 body 直屬的 BGM 列/橫幅/登入
       膠囊（實測命中在 modal、繪製卻在頂部列之下）。封面開啟時把
       含 modal 的 app 根層抬到遮罩層，遮罩才真正全屏；關閉自動還原。 */
    "html body>div:has(div[role='dialog'][aria-label$='封面完整大圖']){z-index:2147482300!important}",
    /* 20261229j P2：左/底導覽選中金色底襯（aria-pressed=true 的金
       漸層）上中文與英文小字原為淺色（主頁白字、HOME/COLLECT
       #c9c4de）幾乎不可見；選中態文字改深棕，英文小字不透明。 */
    "html body nav[aria-label='主要分頁'] .ly-nav button[aria-pressed='true'] .ly-zh{color:#241a08!important}",
    "html body nav[aria-label='主要分頁'] .ly-nav button[aria-pressed='true'] .ly-en{color:rgba(36,26,8,.78)!important;opacity:1!important}",
    /* 桌面左導覽按鈕高 3.5rem(56px)+overflow:hidden，圖示30+中文14
       +英文8+間距約65px，英文小字下半被膠囊下緣裁掉（未選中時
       落在深底仍可見、選中金底深字下半落在深底不可見）。桌面
       統一加高至 4.25rem 並垂直置中，全部按鈕同高不跳動；
       手機底導覽英文小字不呈現、不動。 */
    "@media (min-width:1024px){html body nav[aria-label='主要分頁'] .ly-nav button{height:4.25rem!important;max-height:4.25rem!important;justify-content:center!important}}",
    /* 手機/平板底導覽高度容不下英文小字（實測 en 下緣超出按鈕
       4px、貼視窗底半裁），英文小字為 aria-hidden 裝飾，底導覽
       不呈現、只留圖示＋中文，與既有 orbit 設計一致。 */
    "@media (max-width:1023px){html body nav[aria-label='主要分頁'] .ly-nav button .ly-en{display:none!important}}",
    /* 20261229j P2：音樂頁無對應導覽項（基底 TAB_CAT 把音樂併入
       收藏/專輯，左導覽因此金底高亮「收藏」，與頁面標題「音樂」
       不符易混淆）。音樂分頁啟用時（JS 加 html.astra-music-page）
       收藏不作選中呈現：去金底、文字回未選中色；位置由頁內
       「音樂」分頁籤標示。不改導覽功能與基底分類邏輯。 */
    "html.astra-music-page body nav[aria-label='主要分頁'] .ly-nav button[data-cat='collect']{background:none!important;background-image:none!important;box-shadow:none!important;color:#8f8672!important}",
    "html.astra-music-page body nav[aria-label='主要分頁'] .ly-nav button[data-cat='collect'] .ly-zh{color:#cbc2b2!important}",
    "html.astra-music-page body nav[aria-label='主要分頁'] .ly-nav button[data-cat='collect'] .ly-en{color:#6f6a86!important;opacity:.6!important}",
    "html.astra-music-page body nav[aria-label='主要分頁'] .ly-nav button[data-cat='collect']::after{display:none!important}",
    "html.astra-music-page body nav[aria-label='主要分頁'] .ly-nav button[data-cat='collect']::before{background:rgba(220,224,238,.55)!important;box-shadow:none!important}",
    /* 20261229l：390px 逐頁回歸 P2。訊息 #astra-chat（fixed top30
       高789、底819）與收藏 .ly-sheet（底816）在手機整片蓋住底導覽
       （y761–816），導覽不可見不可點，離開訊息只剩左上無文字圖片鈕。
       手機/平板 overlay 高度上收，底緣停在導覽上方，導覽全程可見
       可點切頁；桌面左導覽不動。收藏 hero 標題在 390 被擠成直排
       （收/藏兩行），標題不折字、字距收斂。只改呈現高度與標題排版，
       不動聊天/收藏功能、資料與定案內容。 */
    "@media (max-width:1023px){html body #astra-chat.open{max-height:calc(100dvh - 118px)!important}",
    "html body .ly-sheet-wrap{max-height:calc(100dvh - var(--astra-bgm-h) - 30px - 88px)!important}",
    ".pg-collect-hero h2{white-space:nowrap!important;letter-spacing:.04em!important}}",
    /* 20261229m：820×1180 平板逐頁回歸 P2。收藏 .ly-sheet 基底寬
       430px 靠左（820 實測 l=0 w=430），右半 390px 全空黑，與其他
       全寬頁不一致；設定/郵箱同用 .ly-sheet 同病。平板區間
       （640–1023）sheet 置中加寬至 min(680px,94vw)，內容格線
       隨寬伸展；手機 <640 與桌面 ≥1024 不動。只改呈現寬度/位置，
       不動收藏/設定/郵箱功能、資料與定案內容。 */
    "@media (min-width:640px) and (max-width:1023px){html body .ly-sheet-wrap>.ly-sheet,html body [role=\"dialog\"]:not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-main-home):not(#astra-chat).ly-sheet{width:min(680px,94vw)!important;max-width:min(680px,94vw)!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important}}",
    /* 20261229n：每日登入通知條（React 靜態橫幅，無自動消失計時，
       auditfix margin-top:9.75rem 推到主視覺上）持續遮主視覺右上與
       上排入口卡上半部，本體擋下層點擊。呈現層收窄置中、本體
       pointer-events:none（× 保留可點）、JS 9 秒後加
       .astra-daily-faded 淡出；獎勵入帳/數值/領取機制不動，
       資訊先完整可見 9 秒且可手動關閉。只認含關閉通知鈕的橫幅，
       對話紀錄同色泡泡不受影響。 */
    "html body div[class*='bg-[#2a2110]']:has(button[aria-label='關閉通知']){pointer-events:none!important;width:100%!important;max-width:min(600px,calc(100vw - 24px))!important;align-self:center!important;box-sizing:border-box!important;transition:opacity .6s ease,transform .6s ease,visibility .6s}",
    "html body div[class*='bg-[#2a2110]']:has(button[aria-label='關閉通知']) button[aria-label='關閉通知']{pointer-events:auto!important}",
    "html body div[class*='bg-[#2a2110]']:has(button[aria-label='關閉通知']).astra-daily-faded{opacity:0!important;visibility:hidden!important;transform:translateY(-8px)}",
    /* 20261229n：1440×1000 桌面逐頁回歸 P2。收藏/設定/郵箱
       .ly-sheet-wrap 全屏不透明蓋住左導覽（1440 實測 nav 中心
       命中 wrap、點導覽不切頁），與主頁/訊息 left:5.5rem 讓位
       不一致；桌面 wrap 左緣讓出導覽寬，sheet 置中隨之微移，
       手機/平板底導覽版不動。只改呈現位置，不動功能資料。 */
    "@media (min-width:1024px){html body .ly-sheet-wrap.open{left:5.5rem!important;width:auto!important}}",
    /* 20261229o：n 線上回歸附帶觀察＋本機 probe（1440/390）證實
       設定面板 #astra-settings.open 為左側 430px sheet、桌面蓋住
       左導覽（nav 中心命中面板、不可點），且 Esc 不關（基底設定
       無 Esc handler、ui-lifecycle 仲裁清單不含設定；郵箱/訊息/
       收藏 sheet 皆有 Esc）。桌面左緣讓出導覽寬（同收藏 wrap n
       修法），手機/平板不動；Esc 見下方 keydown 鏈。只改呈現
       位置與關閉行為，不動設定功能、存檔、數值。 */
    "@media (min-width:1024px){html body #astra-settings.open{left:5.5rem!important}}",
    /* 20261229p：o 複審 P2-4＋本機 probe（1440）證實郵箱
       #astra-mailbox.open inset:0 全屏、nav 中心命中郵箱不可點，
       與設定 o 修法同病。桌面左緣讓出導覽寬（面板置中隨之微移），
       手機/平板底導覽版不動；只改呈現位置，不動郵件功能/資料。 */
    "@media (min-width:1024px){html body #astra-mailbox.open{left:5.5rem!important;width:auto!important}}",
    /* 20261229q：p 殘留 P2。BGM sheet 在 app 根層（body 直屬 div，
       position:relative＋z70（390）/90（桌面）形成 stacking
       context）內，自身 z2147482100 再高也壓不過 body 層的設定
       面板 z140：390 兩者同開時 sheet 交疊區全被設定蓋住、僅露
       右緣（本機 probe 81/81 命中設定），與 p Esc 順序（BGM 在
       設定之上）不一致。修法同封面 modal 抬根層的反向：sheet
       開啟期間根層 z 改 auto 解除 stacking context（根層無
       transform/filter/opacity 等其他 context 觸發），sheet 以
       自身 z2147482100 在設定（140）之上、鎖定彈窗/封面大圖
       （2147482300）之下競爭；根層其餘子元素（導覽 z70、基底頁）
       與設定/主頁（z45）的相對層級不變，sheet 關閉自動還原。
       只改呈現層級，不動播放/設定/刪除流程與任何功能。 */
    "html body>div:has(div[role='dialog'][aria-label='背景音設定']),",
    /* 桌面 ≥1024 主頁開啟時基底 stackfix 以更高特異性把根層釘
       z90（左導覽在主頁 z45 之上）；同等特異性覆蓋為 auto，
       導覽自身 z70/80 仍高於主頁 45、設定左緣已讓出導覽寬，
       左導覽可見可點不退化（verify 1440 量測）。 */
    "html[data-astra-layout] body.mh-open>div:has(nav[aria-label='主要分頁']):has(div[role='dialog'][aria-label='背景音設定']){z-index:auto!important}",
    /* 同輪量測：sheet 本體 pointer-events:none（基底 header 在主頁
       開啟時整列不可點的繼承），視覺抬到設定之上後點擊仍穿透到
       設定/主頁、390 也無法捲動 sheet。sheet 本體恢復可點（子按鈕
       繼承），× 既有 auto 不變；播放邏輯與按鈕行為不動。 */
    "html body header.pt-safe div[role='dialog'][aria-label='背景音設定']{pointer-events:auto!important}",
    /* ===== 20270101a 共用容器/捲動架構（七底導覽入口＋子頁同類） =====
       高度鏈單一來源：頂部固定列 = BGM(34)＋測試橫幅(28)＋safe-area-top。
       舊鏈三處各自預留（body padding-top 橫幅/BGM、根高 calc(100dvh-28)、
       header margin-top bgm+32），且 index 尾全屏層 html,body{padding:0}
       把 body 預留歸零，結果根容器短 28px、底導覽懸空、底部死帶。
       新鏈：根容器滿高 100dvh（vh 後備；內捲容器 overscroll contain，
       iOS 工具列不因文件捲動收合而跳版，PWA/內嵌 webview dvh 即視窗高），
       頂部預留只由 header margin 一處承擔，main flex-1 用滿剩餘空間，
       底導覽自然貼底（pb-safe 吃 safe-area-bottom）。 */
    ":root{--astra-banner-h:28px;",
    "--astra-chrome-top:calc(var(--astra-bgm-h) + var(--astra-banner-h) + env(safe-area-inset-top,0px))}",
    "html body>div>div.h-dvh.h-dvh{height:100vh!important;height:100dvh!important}",
    "#astra-test-banner,.astra-test-banner{top:calc(var(--astra-bgm-h) + env(safe-area-inset-top,0px))!important}",
    "html.astra-bgm-hide #astra-test-banner,html.astra-bgm-hide .astra-test-banner{top:env(safe-area-inset-top,0px)!important}",
    "html body header.pt-safe{margin-top:calc(var(--astra-chrome-top) + 4px)!important}",
    "html.astra-bgm-hide body header.pt-safe{margin-top:calc(var(--astra-banner-h) + env(safe-area-inset-top,0px) + 4px)!important}",
    /* flex column 子元素 margin-inline:auto 且無寬度 → shrink-to-fit：
       820 平板 header 373-394px、探索 main 343px、各頁寬度隨內容變。
       明確 width:100%（既有 max-width 上限保留），寬度只由容器決定。 */
    "body>div>div.h-dvh>header,body>div>div.h-dvh>main{width:100%!important;box-sizing:border-box}",
    /* 統一捲動：main 內捲動容器不把捲動鏈到文件（iOS 橡皮筋/工具列），
       子元素不被 flex 壓扁（壓扁＋overflow visible 會溢出盒外沉到導覽下，
       捲動範圍又算不全）；內容自然高、容器捲動，末列捲得到。 */
    "main div[class*='overflow-y-auto']{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}",
    "main div[class*='overflow-y-auto']>*{flex-shrink:0}",
    /* 探索 hub 文字行：標籤舊 absolute（bottom:2.15rem/.65rem）是圖片卡
       時代定位，文字行高 31px 時英文全被裁、中文半裁。回靜態流：
       中文左、英文右（既有 order），行高保 52px 觸控，漸層遮罩退場
       （::after 定位層會壓在靜態文字上）。收藏 sheet 的 hub 圖卡不在
       main 內、不受影響。 */
    "body.mg-interact main .mgx-hub-card{min-height:52px!important;padding:14px 4px!important;overflow:visible!important}",
    "body.mg-interact main .mgx-hub-card::after{display:none!important;content:none!important}",
    "body.mg-interact main .mgx-hub-zh{position:static!important;order:1;white-space:nowrap}",
    "body.mg-interact main .mgx-hub-en{position:static!important;order:2;white-space:nowrap;margin-left:16px}",
    /* 探索 gate 卡：高度三層衝突（168/176/230＋margin-bottom:30 撐出
       206px 列高）收斂為 clamp；margin 歸零交給 grid gap；≥640 兩欄
       用滿寬度（平板不再單欄窄卡＋兩側大空），hub 清單仍整列在下。 */
    "body.mg-interact .mg-gate-card{height:clamp(168px,24vw,230px)!important;min-height:0!important;margin-bottom:0!important}",
    "@media (min-width:640px){body.mg-interact .mg-gate{grid-template-columns:repeat(2,minmax(0,1fr))!important}",
    "body.mg-interact .mg-gate>.mgx-hub{grid-column:1/-1}}",
    /* header 副標不折行擠高 header（390 折成兩行、header 99px）；
       標題列 min-w-0 已有，副標 nowrap＋ellipsis，資訊不丟行高。 */
    "header.pt-safe>div:first-child p{white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis}",
    /* 探索 header 音樂鈕是圓形圖示鈕（底圖 icon），文字不該露半截 */
    "body.mg-interact header.pt-safe button[aria-label^='背景音設定']{color:transparent!important;font-size:0!important}",
    "@media (prefers-reduced-motion:reduce){.astra-stargate-rings i{animation:none}}",
    /* 20270101 iOS 觸控目標：主頁 HUD 小按鈕實測 24–26×40、膠囊高 40，
       以 ::after 擴大命中至 ≥44×44，視覺尺寸/版面不動（定案構圖不變）。
       星軌節點展開實測 43–60px，補 4px 命中邊距。 */
    ".mh-icon-btn,.mh-shop-entry,.mh-capsule{position:relative}",
    ".mh-icon-btn::after,.mh-shop-entry::after{content:'';position:absolute;inset:-2px -10px}",
    ".mh-capsule::after{content:'';position:absolute;inset:-2px 0}",
    ".ai-orbit.open .ai-node::after{content:'';position:absolute;inset:-4px}",
    /* 20270101aa 三版一致徹查：刪蓮沒說要的舊入口八按鈕與舊紫面板，
       舊紫改黑銀，桌面加寬（根容器 max-w-3xl 鎖 768、sheet 鎖 430）。 */
    ".aef-bar{display:none!important}",
    "#amg-panel,#amg-card{display:none!important}",
    "body main button,body .ly-sheet button,body #astra-chat button{background-image:linear-gradient(180deg,#1b233c,#0d1120)!important;border-color:rgba(220,224,238,.38)!important;color:#eef0ff!important}",
    "body .ly-sheet,body .pg-collect{background-color:#0b0e17!important}",
    "body main [class*='rounded-']{border-color:rgba(220,224,238,.22)!important}",
    "@media (min-width:1024px){body>div>div.h-dvh{max-width:none!important;width:calc(100vw - 5.5rem)!important;margin-left:5.5rem!important;margin-right:0!important}",
    "body .ly-sheet-wrap>.ly-sheet{width:min(1080px,calc(100vw - 11rem))!important;max-width:min(1080px,calc(100vw - 11rem))!important;margin-left:auto!important;margin-right:auto!important}",
    "body #astra-chat .ac-wrap{width:min(1080px,calc(100vw - 11rem))!important;max-width:min(1080px,calc(100vw - 11rem))!important;margin-left:auto!important;margin-right:auto!important}",
    "body #astra-settings.open{width:min(640px,90vw)!important;max-width:min(640px,90vw)!important}",
    "body #astra-main-home .mh-scroll,body #astra-main-home .mh-content{max-width:1200px!important;margin-left:auto!important;margin-right:auto!important}}",
    /* 工作證：素材上直接填字，不上下重複 */
    ".aa-idcard{position:relative;width:100%;aspect-ratio:1104/612}",
    "html.fx-has-u11 body #astra-badge-modal#astra-badge-modal>div::before{display:none!important;content:none!important}",
    ".aa-idcard img{width:100%;height:100%;object-fit:contain;display:block}",
    ".aa-idcard .aa-f{position:absolute;left:41%;color:#232946;font-weight:700;letter-spacing:.06em;white-space:nowrap}",
    ".aa-idcard .aa-name{top:43%;font-size:clamp(15px,4.5vw,22px)}",
    ".aa-idcard .aa-title{top:58%;font-size:clamp(12px,3.6vw,17px)}",
    ".aa-idcard .aa-proj{top:73%;font-size:clamp(11px,3.2vw,15px)}",
    ".aa-idcard .aa-photo{position:absolute;left:11%;top:27%;width:22%;aspect-ratio:1;display:flex;align-items:center;justify-content:center;color:#8a6d3b;font-size:clamp(22px,7vw,40px)}",
    ":root{--bg:#0b0e17!important}",
    "body main{background-color:#0b0e17!important;background-image:linear-gradient(180deg,#101527,#0b0e17)!important}",
    "@media (min-width:1024px){html body div.ly-sheet-wrap.open>div.ly-sheet:not(#astra-main-home):not(#astra-chat):not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-lock-modal):not(#astra-settings){width:min(1080px,calc(100vw - 11rem))!important;max-width:min(1080px,calc(100vw - 11rem))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important}",
    "html body #astra-chat#astra-chat#astra-chat div.ac-wrap.ac-listview:not(#astra-main-home):not(#astra-chat):not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-lock-modal):not(#astra-settings){width:min(1080px,calc(100vw - 11rem))!important;max-width:min(1080px,calc(100vw - 11rem))!important;margin-left:auto!important;margin-right:auto!important}",
    "body .ac-list{width:100%!important;max-width:none!important}}",
    /* 20270102 主頁美術修正（蓮8項）：底欄去紫色方形底——圖示 PNG 內含深紫方底，
       screen 混色讓深紫底透出導覽深底、金徽保留；統一 28px 尺寸/留白/對齊。
       選中態改深紫金髮絲線＋香檳字，不再整塊金色。fx-frame 星芒弧線降噪。 */
    "html body nav[aria-label='主要分頁'] .ly-nav button .fx-nav-icon{width:28px!important;height:28px!important;object-fit:contain!important;background:none!important;background-color:transparent!important;filter:saturate(.95) brightness(1.05);margin:0 auto}",
    "html body nav[aria-label='主要分頁'] .ly-nav button{gap:2px!important;align-items:center!important;justify-content:center!important;background:none!important;background-image:none!important;box-shadow:none!important;border-radius:14px!important}",
    "html body nav[aria-label='主要分頁'] .ly-nav button[aria-pressed='true']{background:linear-gradient(180deg,rgba(88,62,150,.5),rgba(46,32,86,.55))!important;box-shadow:inset 0 0 0 1px rgba(233,207,156,.55),0 0 14px rgba(150,110,255,.22)!important;color:#fff6e3!important}",
    "html body nav[aria-label='主要分頁'] .ly-nav button[aria-pressed='true'] .ly-zh{color:#ffe9bd!important}",
    "html body nav[aria-label='主要分頁'] .ly-nav button[aria-pressed='true'] .ly-en{color:rgba(255,233,189,.8)!important;opacity:1!important}",
    "html body nav[aria-label='主要分頁'] .ly-nav button[aria-pressed='true'] .fx-nav-icon{filter:saturate(1) brightness(1.1) drop-shadow(0 0 6px rgba(233,207,156,.45))}",
    "html body nav[aria-label='主要分頁'] .ly-nav button[data-cat='main']{background:linear-gradient(180deg,rgba(88,62,150,.5),rgba(46,32,86,.55))!important;border:1px solid rgba(233,207,156,.55)!important;color:#ffe9bd!important;box-shadow:0 0 14px rgba(150,110,255,.22)!important}",
    "html body #fx-frame{opacity:.1!important}"

  ].join("\n");
  var style = document.createElement("style");
  style.id = "astra-integrate-20261229";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- BGM 置頂條：只呈現既有播放狀態，點擊委派既有按鈕 ---------- */
  var bar = document.createElement("div");
  bar.id = "astra-bgm-topbar";
  bar.setAttribute("role", "button");
  bar.setAttribute("aria-label", "背景音樂");
  bar.innerHTML = '<span class="ab-note">♪</span><span class="ab-label">BGM</span><span class="ab-state"></span>';
  document.body.appendChild(bar);
  var labelEl = bar.querySelector(".ab-label"), stateEl = bar.querySelector(".ab-state");

  function bgmLabel() {
    var cap = document.querySelector(".ai-home-music");
    if (cap) { var ct = cap.textContent.trim().replace(/^[♪▶❚\s]+/, "");
      if (ct.length > 2) return ct; }
    var audios = [].slice.call(document.querySelectorAll("audio"));
    var playing = audios.filter(function (a) { return !a.paused && a.src; })[0];
    if (playing) {
      var f = playing.src.split("/").pop().replace(/\.mp3.*$/, "");
      if (f === "bgm-starry-night") return "BGM1・星夜輕音樂";
      if (f === "bgm-starry-night-2") return "BGM2・星夜輕音樂 2";
      return f;
    }
    return "BGM1・主畫面背景音樂";
  }
  /* 20261229j：modal 開啟偵測（鎖定彈窗/封面大圖/aria-modal/已知
     modal/抽卡演出；不含 BGM sheet 本身、主頁與訊息 overlay）。
     modal 期間頂部 BGM 列不可點並壓暗，避免 sheet 開在 modal 下層。 */
  function modalOpen() {
    var els = document.querySelectorAll(
      "#astra-lock-modal,div[role='dialog'][aria-label$='封面完整大圖']," +
      "#astra-ach-card,#astra-onboard,#astra-staff-guide,#astra-chapter-done," +
      "#astra-badge-modal,#astra-report-modal,.gacha-overlay," +
      "div[role='dialog'][aria-modal='true']");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.id === "astra-main-home" || el.id === "astra-chat") continue;
      if (el.getAttribute("aria-label") === "背景音設定") continue;
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        var cs = getComputedStyle(el);
        if (cs.display !== "none" && cs.visibility !== "hidden") return true;
      }
    }
    return false;
  }
  function refreshBar() {
    /* 全屏場景不佔一行：載入、登入、劇情播放器、抽卡演出 */
    var fs = document.querySelector(
      "#astra-loading-orbit:not(.done),#astra-login-splash,.gacha-overlay," +
      "[aria-label='返回遊戲主頁']");
    var loadingVisible = false;
    var lo = document.getElementById("astra-loading-orbit");
    if (lo && !lo.classList.contains("done") && lo.getBoundingClientRect().height > 0) loadingVisible = true;
    document.documentElement.classList.toggle("astra-bgm-hide", !!fs || loadingVisible);
    document.documentElement.classList.toggle("astra-modal-open", modalOpen());
    /* 20270101 閃爍修復：同值不重寫 textContent（重寫會產生
       mutation，觸發全站 observer 連鎖重繪）；refreshBar 由
       apply 與 2 秒 interval 高頻呼叫，必須冪等無副作用。 */
    var lbl = bgmLabel();
    if (labelEl.textContent !== lbl) labelEl.textContent = lbl;
    var anyPlaying = [].slice.call(document.querySelectorAll("audio")).some(function (a) { return !a.paused; });
    var st = anyPlaying ? "播放中" : "";
    if (stateEl.textContent !== st) stateEl.textContent = st;
  }
  bar.addEventListener("click", function () {
    if (modalOpen()) return; /* modal 期間頂部列不開 sheet（20261229j） */
    var btn = document.querySelector(".ai-home-music") ||
      document.querySelector('button[aria-label^="背景音設定"]');
    if (btn) btn.click();
    setTimeout(refreshBar, 350);
  });

  /* 20261229k P2：j 全屏遮罩後，鎖定彈窗/封面 modal 遮罩覆蓋頂部
     BGM 列與測試橫幅；玩家點該位置（本意可能是頂部列）命中遮罩
     本體，基底全屏遮罩 capture handler（closeTopModal）與彈窗自身
     backdrop handler 把它當點遮罩空白關閉。頂部條帶（BGM 列＋橫幅
     實際底緣以上）內的遮罩 click 在 window capture 先擋下：modal
     維持、不開 sheet；條帶以下遮罩空白 backdrop dismiss、Esc 與
     按鈕關閉皆保留既有行為。只認遮罩本體，卡片/封面圖/按鈕不擋。 */
  window.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.matches) return;
    var isLock = t.id === "astra-lock-modal";
    var isCover = !isLock &&
      t.matches("div[role='dialog'][aria-label$='封面完整大圖']");
    if (!isLock && !isCover) return;
    var stripBottom = 0;
    [bar, document.getElementById("astra-test-banner") ||
      document.querySelector(".astra-test-banner")].forEach(function (el) {
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.height > 0) stripBottom = Math.max(stripBottom, r.bottom);
    });
    if (stripBottom > 0 && e.clientY < stripBottom) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    }
  }, true);

  /* ---------- 定案呈現修正（冪等，MutationObserver 節流重跑） ---------- */
  var DELETED_GAMES = ["閃耀造型室", "音樂工坊", "方舟音樂工坊", "卡牌連連看", "做應援物",
    "收集應援物", "跑酷", "宿舍麻將", "方舟咖啡館", "團綜咖啡挑戰"];
  var KEEP_GAMES_TEXT = "星軌觀測・找線索・攝影棚・連連看・拼圖・記憶翻牌・節拍，陪他們一起玩";

  function leafText(el) {
    return el.children.length === 0 ? el.textContent.trim() : "";
  }

  function apply() {
    refreshBar();
    /* 20261229n：每日登入通知條呈現 9 秒後淡出（見 CSS 註解）。
       modal/指南開啟或分頁不可見時不啟動計時，關閉後下一次
       apply 才計時，確保資訊先完整可見；只加呈現 class，
       不移除節點、不動入帳與 × 關閉。 */
    var daily = document.querySelector(
      "div[class*='bg-[#2a2110]']:has(button[aria-label='關閉通知'])");
    if (daily) {
      /* 同節點被下一則通知重用（文字改變）時解除淡出、重新計時，
         不讓新通知被上一則的 faded class 藏掉 */
      var dailySig = daily.textContent;
      if (daily.dataset.astraDailySig !== dailySig) {
        daily.dataset.astraDailySig = dailySig;
        daily.dataset.astraDailySeen = "";
        daily.classList.remove("astra-daily-faded");
      }
      if (!daily.dataset.astraDailySeen &&
          document.visibilityState === "visible" && !modalOpen() &&
          daily.getBoundingClientRect().height > 0) {
        daily.dataset.astraDailySeen = "1";
        (function fadeDaily() {
          setTimeout(function () {
            /* 到期時若 modal 開啟/分頁不可見，延後再查，不在
               玩家沒看完時淡出 */
            if (document.visibilityState !== "visible" || modalOpen()) {
              fadeDaily(); return;
            }
            if (daily.textContent === dailySig)
              daily.classList.add("astra-daily-faded");
          }, 9000);
        })();
      }
    }
    /* 20261229n：1440 桌面訊息 P2。#astra-chat.open 被基底寫入
       inline height:0px !important（1440 實測面板高僅 padding
       64px、內容裁掉、關閉鈕命中下層頁面，訊息不可用；820/390
       無此 inline）。開啟狀態下移除該 inline height，面板回
       top:30/bottom:0 全高（實測 970px、關閉鈕命中回面板內）；
       關閉動畫/聊天功能與資料不動。 */
    var chatEl = document.getElementById("astra-chat");
    if (chatEl && chatEl.classList.contains("open") &&
        chatEl.style.getPropertyValue("height") === "0px") {
      chatEl.style.removeProperty("height");
    }
    /* 20261229j：音樂分頁啟用標記，供導覽收藏去高亮（見 CSS） */
    var albumTabs = document.getElementById("ly-album-tabs");
    var musicTab = albumTabs && albumTabs.querySelector(
      'button[data-album-tab="音樂"][aria-pressed="true"]');
    document.documentElement.classList.toggle("astra-music-page",
      !!(musicTab && albumTabs.getBoundingClientRect().height > 0 &&
         !document.querySelector("#astra-main-home.open")));
    /* 橫幅已解鎖進抽卡：預設落在限定池（點既有池頁籤） */
    if (pendingLimitedAt && Date.now() - pendingLimitedAt < 8000) {
      var chip = document.querySelector('[data-astra-pool="limited"]') ||
        [].slice.call(document.querySelectorAll(".gacha-poolchip")).filter(function (c) {
          return /限定卡池/.test(c.textContent);
        })[0];
      var gp = document.querySelector(".pg-gacha");
      if (chip && gp && gp.getBoundingClientRect().height > 0) {
        pendingLimitedAt = 0;
        if (chip.getAttribute("aria-selected") !== "true") chip.click();
      }
    } else if (pendingLimitedAt) pendingLimitedAt = 0;
    /* BGM sheet 關閉鈕（既有 sheet 無關閉鈕） */
    var bd = bgmDialog();
    if (bd && !bd.querySelector(".astra-bgm-close")) {
      var cb = document.createElement("button");
      cb.type = "button"; cb.className = "astra-bgm-close";
      cb.setAttribute("aria-label", "關閉背景音設定");
      cb.textContent = "×";
      cb.addEventListener("click", function () {
        var btn = bgmToggleBtn();
        if (btn) btn.click();
      });
      bd.appendChild(cb);
    }

    /* 訊息只叫「訊息」無副標 */
    document.querySelectorAll("h1,h2,h3,div,span,p").forEach(function (el) {
      var t = leafText(el);
      if (t === "私人訊息" && el.closest("#astra-chat,main,header")) el.textContent = "訊息";
      if (t === "聊天" && el.closest("#astra-chat")) el.textContent = "訊息";
      if (t === "他們傳來的話，都在這裡") el.classList.add("astra-hidden-entry");
    });

    /* 小遊戲：已刪 7 款入口不呈現；入口副標改現行 7 款；無聲推理正名找線索 */
    document.querySelectorAll("button,a,[role='button']").forEach(function (el) {
      var t = (el.getAttribute("aria-label") || "") + " " + el.textContent.trim();
      if (/小遊戲/.test(t) && /卡牌連連看|跑酷|應援物/.test(t)) {
        el.setAttribute("aria-label", "小遊戲，" + KEEP_GAMES_TEXT);
        el.querySelectorAll("span,small").forEach(function (s) {
          if (/卡牌連連看|跑酷|應援物/.test(s.textContent)) s.textContent = KEEP_GAMES_TEXT;
        });
      }
      var name = el.textContent.trim().split(/[\n・]/)[0].trim();
      if (DELETED_GAMES.indexOf(name) >= 0 && el.textContent.trim().length < 40) {
        el.classList.add("astra-hidden-entry");
      }
    });
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var tn;
    while ((tn = walker.nextNode())) {
      if (tn.nodeValue.indexOf("無聲推理") >= 0)
        tn.nodeValue = tn.nodeValue.replace(/無聲推理/g, "找線索");
    }
    /* 已刪小遊戲卡整張不呈現（2027-01-01 lane B：自由小遊戲/任務清單
       的 article 卡標題不是按鈕，舊邏輯只藏按鈕、卡還在；資料不動） */
    document.querySelectorAll("main article").forEach(function (card) {
      var t = card.textContent || "";
      if (t.length > 300) return;
      if (!/開始任務|一起玩|開始玩|故事裡會遇見|目標\s*\d+\s*分/.test(t)) return;
      if (/跑酷追趕|做應援物|收集應援物|卡牌連連看|閃耀造型室|方舟咖啡館|方舟音樂工坊|宿舍麻將|團綜咖啡挑戰/.test(t))
        card.classList.add("astra-hidden-entry");
    });
    /* 攝影棚照片進相簿（2027-01-01 lane B：照片存 studioPhotos 但
       相簿只呈上場景圖鑑、玩家找不到自己拍的；呈現層補列，存檔不動） */
    var albumOn = [].slice.call(document.querySelectorAll("button.on"))
      .some(function (b) { return b.textContent.trim() === "相簿"; });
    if (albumOn) {
      var sheet = document.querySelector(".ly-sheet.pg-collect");
      var sec = sheet && [].slice.call(sheet.querySelectorAll(":scope > section"))
        .filter(function (x) { return x.querySelector("figure"); })[0];
      if (sec) {
        var photos = [];
        try {
          var store = JSON.parse(localStorage.getItem("astra-member-games-v1") || "{}");
          photos = store.studioPhotos || [];
        } catch (e) {}
        var sig = photos.map(function (p) { return p.id; }).join(",");
        var box = sec.querySelector("#ai-studio-photos");
        if (!box) {
          box = document.createElement("div");
          box.id = "ai-studio-photos";
          sec.insertBefore(box, sec.firstChild);
        }
        if (box.dataset.sig !== sig) {
          box.dataset.sig = sig;
          box.innerHTML = "<h3 style='margin:.2rem 0 .5rem'>攝影棚照片（" +
            photos.length + "）</h3>" + (photos.length
            ? photos.slice().reverse().map(function (p) {
                return "<p style='margin:.25rem 0'>" +
                  [p.subjectName, p.theme, p.bg, p.light, p.outfit, p.face]
                    .filter(Boolean).join("・") +
                  "・" + (p.score || 0) + " 分・" + (p.date || "") + "</p>";
              }).join("")
            : "<p>還沒有拍過。去探索的小遊戲・方舟攝影棚拍一張。</p>");
        }
      }
    }
    /* 每日任務列指向已刪跑酷：整列不呈現（任務資料不動） */
    document.querySelectorAll("article,li,div[class*='rounded-3xl']").forEach(function (row) {
        if (!row.querySelector("button")) return;
      if (/今日小遊戲・跑酷/.test(row.textContent)) row.classList.add("astra-hidden-entry");
    });

    /* 抽卡兩池：一般（初軌星圖）／限定（零點星軌）；其餘池入口不呈現，程式保留 */
    document.querySelectorAll("button").forEach(function (b) {
      var aria = b.getAttribute("aria-label") || "";
      var m = aria.match(/卡池《([^》]+)》/);
      if (m) {
        if (m[1] === "初軌星圖") { b.dataset.astraPool = "general"; renamePool(b, "一般卡池"); }
        else if (m[1] === "零點星軌") { b.dataset.astraPool = "limited"; renamePool(b, "限定卡池"); }
        else b.classList.add("astra-hidden-entry");
      }
      var bt = b.textContent.trim();
      if (/^《(星幕橫軌|月下江湖)》・開放中$/.test(bt)) b.classList.add("astra-hidden-entry");
      if (bt === "《初軌星圖》・開放中") b.textContent = "一般卡池・開放中";
      if (bt === "《零點星軌》・開放中") b.textContent = "限定卡池・開放中";
    });
    document.querySelectorAll("div,span,p,h2,h3").forEach(function (el) {
      var t = leafText(el);
      if (!t) return;
      if (t === "《初軌星圖》") el.textContent = "一般卡池";
      else if (t === "《零點星軌》") el.textContent = "限定卡池";
      else if (t.indexOf("橫向卡不在這一池") >= 0) {
        el.textContent = t.replace(/橫向卡不在這一池，在卡池內部的《星幕橫軌》分頁。?/, "");
      } else if (t.indexOf("目前卡池：《初軌星圖》") >= 0) {
        el.textContent = t.replace("目前卡池：《初軌星圖》", "目前卡池：一般卡池");
      } else if (t.indexOf("目前卡池：《零點星軌》") >= 0) {
        el.textContent = t.replace("目前卡池：《零點星軌》", "目前卡池：限定卡池");
      }
      if (t.indexOf("這一池只出這一池的卡") >= 0) {
        el.textContent = "跨年限定卡面都在這裡，可以抽，也可以用碎片兌換。";
      } else if (/^目前卡池：(一般|限定)卡池・/.test(t)) {
        el.textContent = t.replace(/・單抽和十連只抽這一池的卡，不與其他卡池混抽$/, "");
      }
    });
    /* 池頁無門；點抽後星門黑銀星軌環（20261229f：overlay 內無 stargate img，
       拱門為背景/pseudo，舊 img 選擇器從未命中；改以 overlay 本體為準） */
    document.querySelectorAll("img[src*='stargate']").forEach(function (img) {
      if (!img.closest(".gacha-overlay")) img.classList.add("astra-hidden-entry");
    });
    document.querySelectorAll(".gacha-overlay").forEach(function (overlay) {
      overlay.querySelectorAll("img[src*='stargate']").forEach(function (img) {
        img.classList.add("astra-hidden-entry");
      });
      if (!overlay.querySelector(".astra-stargate-rings")) {
        var rings = document.createElement("div");
        rings.className = "astra-stargate-rings";
        rings.innerHTML = "<i></i><i></i><i></i><b></b>";
        overlay.appendChild(rings);
      }
    });

    /* 卡冊未獲得反黑＋鎖＋？？？不能點（20261229t：aria/alt/title 清除；
       20261229u：文字節點一併清除，未獲得卡名/稀有度/成員/描述不經
       DOM 文字與無障礙樹外露。兩段式：先以原判定收集全部鎖卡再清除，
       避免祖先先清文字使後代漏標；寫入皆加守衛（值已清不重寫），
       observer 監看 characterData 與 aria-label/title/alt，React 重渲染
       恢復文字或標籤後再清且不自觸發迴圈。只改呈現，不動資料/已擁有卡/
       玩法；已擁有卡不含未獲得字樣且無 locked class，不進入處理） */
    var lockedCards = [];
    document.querySelectorAll("button,article,div").forEach(function (el) {
      if (!el.querySelector("img")) return;
      var t = el.textContent;
      if (el.classList.contains("astra-card-locked") ||
          (/(未獲得|尚未獲得|尚未擁有|未擁有)/.test(t) && t.length < 120 &&
          (el.className.toString().indexOf("card") >= 0 || el.closest("[class*='card'],[class*='collect']")))) {
        lockedCards.push(el);
      }
    });
    lockedCards.forEach(function (el) {
      el.classList.add("astra-card-locked");
      if (el.getAttribute("aria-disabled") !== "true") el.setAttribute("aria-disabled", "true");
      if (el.hasAttribute("aria-label") && el.getAttribute("aria-label") !== "未獲得的卡片")
        el.setAttribute("aria-label", "未獲得的卡片");
      if (el.hasAttribute("title")) el.removeAttribute("title");
      if (el.hasAttribute("aria-describedby")) el.removeAttribute("aria-describedby");
      el.querySelectorAll("[aria-label],[title],[aria-describedby],img[alt]").forEach(function (n) {
        if (n.hasAttribute("aria-label") && n.getAttribute("aria-label") !== "未獲得的卡片")
          n.setAttribute("aria-label", "未獲得的卡片");
        if (n.hasAttribute("title")) n.removeAttribute("title");
        if (n.hasAttribute("aria-describedby")) n.removeAttribute("aria-describedby");
        if (n.tagName === "IMG" && n.getAttribute("alt")) n.setAttribute("alt", "");
      });
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var textNodes = [], node;
      while ((node = walker.nextNode())) textNodes.push(node);
      textNodes.forEach(function (n) { if (n.nodeValue.trim()) n.nodeValue = ""; });
    });

    /* 行程領完反灰沉底 */
    document.querySelectorAll("button,span,div").forEach(function (b) {
      if (b.children.length || !/^已領取/.test(b.textContent.trim())) return;
      var row = b.closest("article,li");
      if (!row) { row = b.parentElement;
        while (row && row.getBoundingClientRect().width < 300 && row.parentElement) row = row.parentElement; }
      if (!row || row.dataset.astraSunk) return;
      row.classList.add("astra-claimed-grey");
      row.dataset.astraSunk = "1";
      if (row.parentElement) row.parentElement.appendChild(row);
    });

    /* 故事篇章橫幅透明：故事頁頂部橫幅圖 */
    document.querySelectorAll("img").forEach(function (img) {
      var src = img.getAttribute("src") || "";
      if (/banner/.test(src) && img.getBoundingClientRect().width > 200 &&
          /故事|FIRST ORBIT/.test(document.body.textContent.slice(0, 400))) {
        img.classList.add("astra-story-banner-soft");
      }
    });

    /* 人物地板基準：四人 透明圖腳底沉對話框後，身高比例以高度呈現
       沈187 陸184 白183 夏176（相對沈 1 / .984 / .979 / .941） */
    var HEIGHT = { shenluheng: 1, lujin: .984, baiyuche: .979, xiayaoan: .941 };
    document.querySelectorAll("img[src*='stage-cutout'],img[src*='-training.png']").forEach(function (img) {
      img.classList.add("astra-floor-actor");
      var m = (img.getAttribute("src") || "").match(/(shenluheng|lujin|baiyuche|xiayaoan)/);
      if (m && img.parentElement && img.getBoundingClientRect().height > 180) {
        img.style.height = (HEIGHT[m[1]] * 100) + "%";
        img.style.objectFit = "contain";
      }
    });

    /* 收藏星軌五類：sheet 開啟時置頂節點，點擊委派既有分類入口 */
    var sheet = document.querySelector(".ly-sheet");
    if (sheet && sheet.getBoundingClientRect().height > 0 &&
        !sheet.querySelector("#astra-collect-orbit")) {
      var orbit = document.createElement("div");
      orbit.id = "astra-collect-orbit";
      ["回憶", "音樂", "卡冊", "相簿", "紀念品"].forEach(function (name, i) {
        var b = document.createElement("button");
        b.type = "button";
        if (i === 0) b.className = "on";
        b.innerHTML = "<i></i>" + name;
        b.addEventListener("click", function () {
          orbit.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on");
          /* 五類節點委派既有入口：相簿捲到 sheet 場景圖庫、紀念品進回憶（成就徽章） */
          if (name === "相簿") {
            var gal = [].slice.call(sheet.querySelectorAll("div,section,article"))
              .filter(function (el) {
                return el.textContent.indexOf("四人日常遊戲室") >= 0 &&
                  el.getBoundingClientRect().width > 200;
              }).sort(function (a, c) {
                return a.textContent.length - c.textContent.length;
              })[0];
            if (gal) gal.scrollIntoView({ block: "start" });
            return;
          }
          var want = { "回憶": "回憶", "音樂": "專輯", "卡冊": "卡冊",
                       "紀念品": "回憶" }[name] || name;
          var target = [].slice.call(sheet.querySelectorAll("button,.ly-item,[data-tab]"))
            .filter(function (el) {
              return el !== b && !el.closest("#astra-collect-orbit") &&
                el.textContent.trim().indexOf(want) === 0;
            })[0];
          if (target) target.click();
        });
        orbit.appendChild(b);
      });
      sheet.insertBefore(orbit, sheet.firstChild);
    }
  }
  function renamePool(b, name) {
    b.querySelectorAll("*").forEach(function (el) {
      var t = leafText(el);
      if (t === "《初軌星圖》" || t === "《零點星軌》") el.textContent = name;
    });
    if (leafText(b) === "《初軌星圖》" || leafText(b) === "《零點星軌》") b.textContent = name;
  }


  /* ---------- 20261229b/c：第一章鎖定攔截（恢復既有規則，不改抽卡邏輯） ---------- */
  function readJSONB(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function ch1DoneB() {
    var fo = readJSONB("astra-first-orbit-v1");
    if (fo && fo.read && fo.read.ch1) return true;
    var sv = readJSONB("astra-ink-share-save-v1");
    if (sv && sv.story && ((Number(sv.story.chapter) || 1) > 1 ||
        (Number(sv.story.unlocked) || 1) > 1 || sv.story.completed)) return true;
    var keys = ["astra-storynew-progress-v1", "astra-story-progress-v1"];
    for (var i = 0; i < keys.length; i++) {
      var pr = readJSONB(keys[i]);
      var read = pr && (pr.read || pr.chapters || pr.done);
      if (Array.isArray(read) && read.indexOf("ch01") >= 0) return true;
      if (pr && pr.ch01 && (pr.ch01.read || pr.ch01.done)) return true;
    }
    if (window.AstraStoryProgress) {
      try { var v = window.AstraStoryProgress.legacyView(localStorage);
        if (v && Array.isArray(v.read) && v.read.indexOf("ch01") >= 0) return true;
      } catch (e) {}
    }
    return false;
  }
  var pendingLimitedAt = 0;
  /* 主頁六入口中應鎖者（與 auditfix LOCK_MH／onboarding LOCKED 同一組）：
     探索 map／訊息 chat／抽卡 gacha／行程 missions／收藏 collect；
     音樂作品 music 無鎖徽章，不攔截。活動橫幅同抽卡。 */
  var LOCK_MH_C = { map: "探索", chat: "訊息", gacha: "抽卡",
    missions: "行程", collect: "收藏" };
  window.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#astra-lock-modal")) return;
    var banner = t.closest(".mh-event");
    var six = banner ? null : t.closest("#astra-main-home .mh-six [data-mh]");
    var id = banner ? "gacha" : (six ? six.getAttribute("data-mh") : null);
    if (!id || !LOCK_MH_C[id]) return;
    var done = false;
    try { done = ch1DoneB(); } catch (err) { done = false; }
    if (done) {
      if (banner) pendingLimitedAt = Date.now();
      return;
    }
    /* 未完成第一章（或無法判定）：fail-closed，window capture 先於基底
       導航 handler 攔截，背景留主頁，跳與左導覽同一置中鎖定彈窗
       （同 id／卡片／文案／按鈕，不合成點擊導覽以免背景導航穿透）。 */
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    showLockModalB(LOCK_MH_C[id]);
  }, true);
  function showLockModalB(name) {
    var old = document.getElementById("astra-lock-modal");
    if (old) old.remove();
    var m = document.createElement("div");
    m.id = "astra-lock-modal"; m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", name + "完成第一章後開放");
    m.innerHTML = '<div class="alm-card"><img aria-hidden="true" src="assets/ui-astra/locked_blank.png" alt="" style="width:52px;height:52px;object-fit:contain;background:none!important">' +
      "<h2>完成第一章後開放</h2>" +
      "<p>「" + name + "」還沒打開。先去故事頁把第一章讀完，再回來看看。</p>" +
      /* 2027-01-01 蓮定案：「知道了」跳回主畫面，「去讀主線」直接跳目前章節 */
      '<div class="alm-row"><button type="button" class="alm-close">知道了</button>' +
      '<button type="button" class="alm-go">去讀主線</button></div></div>';
    document.body.appendChild(m);
    m.querySelector(".alm-close").addEventListener("click", function () {
      location.href = "index.html";
    });
    m.querySelector(".alm-go").addEventListener("click", function () {
      var read = [];
      var pr = readJSONB("astra-storynew-progress-v1");
      if (pr && Array.isArray(pr.read)) read = pr.read;
      try { if (window.AstraStoryProgress) {
        var v = window.AstraStoryProgress.legacyView(localStorage);
        if (v && Array.isArray(v.read) && v.read.length) read = v.read;
      } } catch (err) {}
      var cur = "ch12";
      for (var i = 0; i <= 12; i++) { var cid = "ch" + (i < 10 ? "0" : "") + i;
        if (read.indexOf(cid) < 0) { cur = cid; break; } }
      location.href = "story-new.html#" + cur;
    });
    m.querySelector(".alm-go").focus();
  }

  /* 2027-01-01 蓮：第一章未完成，日常場景與成員也不可點進
     （原本只鎖主頁六入口與底欄，場景卡／成員 chip 可繞過，
     出現未讀完第一章就能進錄音室找白予澈）。同一鎖定彈窗。 */
  window.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest || t.closest("#astra-lock-modal")) return;
    var card = t.closest(".free-scene-card");
    var chip = t.closest(".free-here-chip");
    if (!card && !chip) return;
    var done = false;
    try { done = ch1DoneB(); } catch (err) { done = false; }
    if (done) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    showLockModalB("探索");
  }, true);

  /* 2027-01-01 人物綁定守衛：日常場景大圖若是別位成員的圖
     （事件圖殘留串人，如白予澈頁面出現沈律衡錄音圖），
     換回目前成員在該場景的本人圖。團體圖不動。 */
  var MEMBER_SCENE_B = {
    "陸燼": { folder: "lujin", practice: "practice-wall", studio: "studio-sing",
      backstage: "backstage-ear-monitor", meeting: "meeting-bored",
      stage: "stage-highnote", dorm: "dorm-guitar", restaurant: "restaurant-coffee" },
    "白予澈": { folder: "baiyuche", practice: "practice-watch", studio: "studio-mix",
      backstage: "backstage-gloves", meeting: "meeting-present",
      stage: "stage-piano", dorm: "dorm-tea", restaurant: "restaurant-wipe-cutlery" },
    "夏曜安": { folder: "xiayaoan", practice: "practice-dance", studio: "studio-harmony",
      backstage: "backstage-makeup", meeting: "meeting-cookie",
      stage: "stage-dance", dorm: "dorm-game", restaurant: "restaurant-strawberry-tart" },
    "沈律衡": { folder: "shenluheng", practice: "practice-formation", studio: "studio-rap",
      backstage: "backstage-tieclip", meeting: "meeting-contract",
      stage: "stage-rap", dorm: "dorm-book", restaurant: "restaurant-dinner" }
  };
  var LOC_NAME_B = { "練習室": "practice", "錄音室": "studio", "舞台後台": "backstage",
    "會議室": "meeting", "舞台": "stage", "宿舍": "dorm", "餐廳": "restaurant" };
  function fixSceneBindingB() {
    var hero = document.querySelector(".free-hero img");
    if (!hero) return;
    var chip = document.querySelector(".free-here-chip.on");
    var intro = document.querySelector(".free-raise-intro");
    if (!chip || !intro) return;
    var name = chip.textContent.trim().replace(/・生病$/, "");
    var info = MEMBER_SCENE_B[name];
    if (!info) return;
    var m = intro.textContent.match(/^你在([^。]+)。/);
    var loc = m && LOC_NAME_B[m[1]];
    if (!loc || !info[loc]) return;
    var src = hero.getAttribute("src") || "";
    var owner = src.match(/\/assets\/(lujin|baiyuche|xiayaoan|shenluheng)\//);
    if (!owner || owner[1] === info.folder) return;
    var want = "https://liangillian.github.io/astra-ink-game/assets/" +
      info.folder + "/" + info[loc] + ".jpg";
    if (src !== want) hero.setAttribute("src", want);
  }
  new MutationObserver(function () { try { fixSceneBindingB(); } catch (e) {} })
    .observe(document.body, { childList: true, subtree: true,
      attributes: true, attributeFilter: ["src", "class"] });
  /* BGM sheet 關閉鈕 + Esc：走既有背景音設定開關，不改播放邏輯 */
  function bgmToggleBtn() {
    return document.querySelector('button[aria-label^="背景音設定"]');
  }
  function bgmDialog() {
    return document.querySelector('div[role="dialog"][aria-label="背景音設定"]');
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    /* 20261229j：鎖定彈窗 Esc 關閉（優先於 BGM sheet，一次關一層） */
    var lock = document.getElementById("astra-lock-modal");
    if (lock && lock.getBoundingClientRect().width > 0) {
      /* 蓮定案：鎖定彈窗不可關，只能點去讀主線 */
      e.preventDefault(); e.stopPropagation(); return;
    }
    /* 20261229k：封面大圖 Esc 關閉（走既有關閉鈕，一次關一層；
       原本 Esc 不關封面，與鎖定彈窗不一致） */
    var cover = document.querySelector(
      "div[role='dialog'][aria-label$='封面完整大圖']");
    if (cover && cover.getBoundingClientRect().width > 0) {
      var cbtn = cover.querySelector("button");
      if (cbtn) { e.preventDefault(); e.stopPropagation(); cbtn.click(); return; }
    }
    /* 20261229p：BGM sheet（z 2147482100）高於設定（z 140），
       兩者同開時 Esc 先關上層 BGM、再處理設定（一層一關，
       與視覺層級一致；o 複審 P2-1）。 */
    var d = bgmDialog();
    if (d) {
      var r = d.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        e.preventDefault(); e.stopPropagation();
        var btn = bgmToggleBtn();
        if (btn) btn.click();
        return;
      }
    }
    /* 20261229o：設定面板 Esc 關閉（走既有 × 關閉鈕，一次關一層；
       刪除確認開啟時先取消確認、不直接關整個面板，與其他 modal
       Esc 一致。原本 Esc 不關設定） */
    var settings = document.getElementById("astra-settings");
    if (settings && settings.classList.contains("open") &&
        settings.getBoundingClientRect().width > 0) {
      var confirmBox = settings.querySelector(".as-confirm");
      e.preventDefault(); e.stopPropagation();
      if (confirmBox && !confirmBox.hidden) {
        var cancel = settings.querySelector('[data-as="delete-cancel"]');
        if (cancel) { cancel.click(); return; }
      }
      var sbtn = settings.querySelector(".as-close");
      if (sbtn) sbtn.click(); else settings.classList.remove("open");
      return;
    }
  }, true);

  var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; try { apply(); } catch (e) {} }, 250);
  }
  /* 20261229u：加 characterData 與鎖卡標籤屬性監看，React 只改文字節點
     或 aria-label/title/alt（無 childList 變動）時也能再清未獲得內容；
     apply 寫入皆有守衛，清除後不自觸發迴圈 */
  new MutationObserver(schedule).observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ["aria-label", "title", "alt", "aria-describedby"]
  });
  /* 20261229z：聊天頭像破圖 fallback（呈現層 only）——頭像圖載入失敗時
     換成姓名首字圓牌，不留破圖、不改聊天邏輯/記憶隔離 */
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || !img.classList.contains("ac-avatar")) return;
    var span = document.createElement("span");
    span.className = "ac-avatar letter" + (img.classList.contains("sm") ? " sm" : "");
    var wrap = img.closest(".ac-ava-wrap");
    span.style.background = (wrap && wrap.style.getPropertyValue("--ac-accent")) || "#c4a7ff";
    span.textContent = (img.getAttribute("alt") || "✦").slice(0, 1);
    img.replaceWith(span);
  }, true);
  document.addEventListener("visibilitychange", schedule);
  setInterval(refreshBar, 2000);
  apply();

  /* 20270101aa：刪舊入口節點＋工作證素材填字（呈現層 only） */
  function aaCleanup() {
    document.querySelectorAll(".aef-bar,#amg-panel").forEach(function (e) { e.remove(); });
    if (window.innerWidth >= 1024) document.querySelectorAll(".ac-wrap").forEach(function (e) {
      e.style.setProperty("width", "min(1080px,calc(100vw - 11rem))", "important");
      e.style.setProperty("max-width", "min(1080px,calc(100vw - 11rem))", "important");
      e.style.setProperty("margin-left", "auto", "important");
      e.style.setProperty("margin-right", "auto", "important");
      e.style.setProperty("flex", "1 1 auto", "important");
    });
    var modal = document.getElementById("astra-badge-modal");
    if (modal && !modal.querySelector(".aa-idcard")) {
      var mp = modal.querySelector("p");
      var mtxt = modal.textContent || "";
      var mname = (mtxt.match(/姓名：([^\s職]+)/) || [])[1] || "";
      var mcard = document.createElement("div");
      mcard.className = "aa-idcard";
      mcard.innerHTML = '<img src="assets/ui/ui-manager-id-card.png" alt="經紀人工作證">' +
        '<span class="aa-photo">✦</span>' +
        '<span class="aa-f aa-name"></span><span class="aa-f aa-title">經紀人</span>' +
        '<span class="aa-f aa-proj">ASTRA:INK</span>';
      mcard.querySelector(".aa-name").textContent = mname;
      var mh2 = modal.querySelector("h2");
      if (mh2) mh2.after(mcard); else modal.firstElementChild.appendChild(mcard);
      if (mp) mp.remove();
      var box = modal.firstElementChild;
      if (box) { box.style.setProperty("background", "linear-gradient(165deg,#161c30,#0b0e17)", "important"); }
    }
    var badge = document.querySelector("#astra-settings .ob-badge");
    if (badge && !badge.querySelector(".aa-idcard")) {
      var txt = badge.textContent || "";
      var name = (txt.match(/姓名：([^\s職]+)/) || [])[1] || "";
      var card = document.createElement("div");
      card.className = "aa-idcard";
      card.innerHTML = '<img src="assets/ui/ui-manager-id-card.png" alt="經紀人工作證">' +
        '<span class="aa-photo">✦</span>' +
        '<span class="aa-f aa-name"></span><span class="aa-f aa-title">經紀人</span>' +
        '<span class="aa-f aa-proj">ASTRA:INK</span>';
      card.querySelector(".aa-name").textContent = name;
      badge.innerHTML = "";
      badge.appendChild(card);
    }
  }
  new MutationObserver(aaCleanup).observe(document.body, { childList: true, subtree: true });
  aaCleanup();

  /* ===== 20270101ai 完整整合（蓮正式指令）：給的圖全部實際用、
     收藏/音樂/小遊戲/行程黑銀、行程定案格式、探索去重、
     成員入口、商城/郵箱/登入去舊紫。只改呈現，不改劇情/
     設定/數值/存檔；定案頁（星圖/舞蹈練習/抽卡星門）不回退。
     星空素材分工（bg/starmap 02-10，webp 衍生檔，原圖保留）：
     02 登入登記、03 抽卡限定、04 收藏、05 訊息、06 商城、
     07 探索橫幅、08 音樂橫幅、09 行程、10 郵箱；
     starmap-decor/01 星圖＋收藏星軌裝飾；08 日蝕白底進
     宣傳池（story-player PROMO）；higanbana-main 作
     《Velvet Eclipse》封面呈現（既有登記用途，授權 UNKNOWN
     不擴大使用）。白予澈正式站姿2027-01-02蓮確認zip待核對
     白紫備用站姿接入（MEMBER_FORMAL），不再退日常1。 */
  var aiCss = document.createElement("style");
  aiCss.id = "astra-ai-20270101";
  aiCss.textContent = [
    /* 黑銀卡片：收藏/音樂/小遊戲/行程/商城/郵箱/登入去舊紫 */
    ".ly-item,.ly-sheet article,.ly-sheet section,.ly-sheet button[class*='rounded'],",
    ".ly-sheet div[class*='rounded-3xl'],.ly-sheet div[class*='rounded-2xl'],",
    "main article,main section[class*='rounded'],main div[class*='rounded-3xl'],",
    "main button[class*='rounded-2xl']{",
    "background-image:linear-gradient(160deg,#16181f,#07080c)!important;",
    "border-color:rgba(220,224,238,.28)!important}",
    ".ly-sheet button[class*='rounded'],main button[class*='rounded-2xl'],main button[class*='rounded-3xl']{",
    "border-color:rgba(220,224,238,.30)!important}",
    "#astra-mailbox article,#astra-mailbox section,[id*='shop'] article,[id*='shop'] section,",
    "div[role='dialog'] article,div[role='dialog'] div[class*='rounded-2xl'],div[role='dialog'] div[class*='rounded-3xl']{",
    "background-image:linear-gradient(160deg,#16181f,#07080c)!important;",
    "border-color:rgba(220,224,238,.28)!important}",
    "#astra-mailbox button,div[role='dialog'] button{background-image:linear-gradient(180deg,#232838,#10131e)!important;",
    "border-color:rgba(220,224,238,.4)!important;color:#eef1f8!important}",
    "html.ai-login body,html.ai-login #root,html.ai-login body>div:first-of-type{background-image:linear-gradient(180deg,rgba(5,7,14,.45),rgba(5,7,14,.88)),",
    "url(assets/bg/starmap/02-purple-orbit-left.webp)!important;background-size:cover!important;",
    "background-position:center!important;background-attachment:fixed!important}",
    ".ai-login-bg{background-image:linear-gradient(180deg,rgba(5,7,14,.55),rgba(5,7,14,.88)),",
    "url(assets/bg/starmap/02-purple-orbit-left.webp)!important;background-size:cover!important;",
    "background-position:center!important}",
    ".ai-page-bg{background-size:cover!important;background-position:center top!important;",
    "background-repeat:no-repeat!important}",
    /* 行程定案：可領金亮領取、不可領前往、領完反灰沉底、百分比進框 */
    "button.ai-claim.ai-claim{background:linear-gradient(180deg,#f0d488,#c9a24d)!important;color:#241a05!important;",
    "border:1px solid #ffe9b0!important;font-weight:800!important;",
    "box-shadow:0 0 14px rgba(230,211,163,.55)!important}",
    "button.ai-go.ai-go{background:linear-gradient(180deg,rgba(38,44,62,.95),rgba(14,17,28,.97))!important;",
    "color:#e8ecf6!important;border:1px solid rgba(220,224,238,.45)!important}",
    ".ai-pct{display:inline-block!important;position:absolute;bottom:8px;right:54px;font-size:11px;font-weight:800;",
    "color:#e6d3a3;background:rgba(5,7,14,.72);border:1px solid rgba(230,211,163,.5);",
    "border-radius:999px;padding:1px 8px;pointer-events:none;z-index:3}",
    ".ai-sched-tabs{display:flex;gap:8px;margin:10px 0 4px}",
    ".ai-sched-tabs button{flex:1;padding:9px;border-radius:999px;cursor:pointer;",
    "background:linear-gradient(180deg,rgba(38,44,62,.95),rgba(14,17,28,.97));",
    "color:#c9cfdf;border:1px solid rgba(220,224,238,.35);font:inherit;font-weight:700}",
    ".ai-sched-tabs button.on{color:#241a05!important;background:linear-gradient(180deg,#f0d488,#c9a24d)!important;",
    "border-color:#ffe9b0}",
    "#astra-collect-orbit{background-image:url(assets/starmap-decor/01-purple-orbit-star.webp);",
    "background-size:contain;background-repeat:no-repeat;background-position:center}",
    ".ai-member-chip{cursor:pointer}",
    ".ai-music-player,.ai-music-player>div{background-image:linear-gradient(160deg,#16181f,#07080c)!important;",
    "border-color:rgba(220,224,238,.3)!important}"
  ].join("");
  document.head.appendChild(aiCss);

  var AI_BG = [
    [/抽卡|限定/, "assets/bg/starmap/03-red-nebula.webp"],
    [/收藏中心|星軌紀行/, "assets/bg/starmap/04-gold-purple-nebula.webp"],
    [/^訊息|訊息\s*CHAT/, "assets/bg/starmap/05-purple-meteors.webp"],
    [/商城/, "assets/bg/starmap/06-gold-purple-crystal-ring.webp"],
    [/探索\s*EXPLORE|ARK LIVE|生活動態/, "assets/bg/starmap/07-landscape-planet-dawn.webp"],
    [/專輯介紹|音樂\s*$/, "assets/bg/starmap/08-landscape-galaxy-planet-vignette.webp"],
    [/目前星墨餘額|日常任務/, "assets/bg/starmap/09-landscape-planet-flare.webp"],
    [/郵箱|信箱/, "assets/bg/starmap/10-landscape-planet-ring.webp"]
  ];
  function aiRowOf(el) {
    var row = el.closest("article,li");
    if (!row) { row = el.parentElement;
      while (row && row.getBoundingClientRect().width < 300 && row.parentElement)
        row = row.parentElement; }
    return row;
  }
  function aiApply() {
    /* 登入/登記：02 紫星軌左構圖作背景，卡片黑銀 */
    var loginVisible = [].slice.call(document.querySelectorAll("button"))
      .some(function (b) { return b.offsetParent &&
        /完成登記，開始遊戲/.test(b.textContent); });
    document.documentElement.classList.toggle("ai-login", loginVisible);
    /* 各頁星空背景依主題接入（不換定案星圖背景） */
    var main = document.querySelector("main");
    if (main) {
      var head = (document.body.textContent || "").slice(0, 600);
      for (var i = 0; i < AI_BG.length; i++) {
        if (AI_BG[i][0].test(head)) {
          var url = "linear-gradient(180deg,rgba(5,7,14,.62),rgba(5,7,14,.92)),url(" +
            AI_BG[i][1] + ")";
          if (main.dataset.aiBg !== AI_BG[i][1]) {
            main.dataset.aiBg = AI_BG[i][1];
            main.classList.add("ai-page-bg");
            main.style.setProperty("background-image", url, "important");
          }
          break;
        }
      }
    }
    /* 探索重複攝影棚圖：第二張換白天攝影棚變體 */
    var studio = [].slice.call(document.querySelectorAll(
      "img[src*='comp-009-studio.jpg']")).filter(function (im) {
        return im.getBoundingClientRect().width > 200; });
    if (studio.length > 1 && !studio[1].dataset.aiSwap) {
      studio[1].dataset.aiSwap = "1";
      studio[1].src = "assets/daily/group-daily-amusement.jpg";
    }
    /* Velvet Eclipse 封面：紅彼岸花金月亮（既有登記用途） */
    document.querySelectorAll("button,article,div").forEach(function (el) {
      if (el.dataset.aiVelvet) return;
      var t = (el.textContent || "").trim();
      if (!/^2?\s*Velvet Eclipse/.test(t) || t.length > 90) return;
      var img = el.querySelector("img");
      if (img && !/higanbana/.test(img.getAttribute("src") || "")) {
        el.dataset.aiVelvet = "1";
        img.src = "assets/bg/higanbana-main.webp";
        img.alt = "Velvet Eclipse 封面";
      }
    });
    /* 行程定案格式 */
    var schedHead = !![].slice.call(document.querySelectorAll("button"))
      .find(function (b) { return b.offsetParent &&
        /^任務（\d+ 個可領）/.test(b.textContent.trim()); });
    if (schedHead) {
      /* 工作行程/每日任務分頁：委派既有 週任務/日常 入口 */
      var tabAnchor = [].slice.call(document.querySelectorAll("button"))
        .find(function (b) { return /^任務（/.test(b.textContent.trim()); });
      if (tabAnchor && !document.querySelector(".ai-sched-tabs")) {
        var tabs = document.createElement("div");
        tabs.className = "ai-sched-tabs";
        tabs.innerHTML = '<button type="button">工作行程</button>' +
          '<button type="button" class="on">每日任務</button>';
        tabs.querySelectorAll("button").forEach(function (b, k) {
          b.addEventListener("click", function () {
            tabs.querySelectorAll("button").forEach(function (x) {
              x.classList.remove("on"); });
            b.classList.add("on");
            var target = [].slice.call(document.querySelectorAll("button"))
              .find(function (x) {
                return k === 0 ? /^週任務/.test(x.textContent.trim())
                               : /^日常（/.test(x.textContent.trim()); });
            if (target) target.click();
          });
        });
        var host = tabAnchor.parentElement;
        if (host && host.parentElement)
          host.parentElement.insertBefore(tabs, host);
      }
      document.querySelectorAll("button").forEach(function (b) {
        var t = b.textContent.trim();
        if (/^(領星墨|領取獎勵|領獎勵)$/.test(t)) {
          b.textContent = "領取"; b.classList.add("ai-claim");
          b.classList.remove("ai-go");
        } else if (/^(去|回首頁|前往)/.test(t) && t.length <= 8 &&
                   !b.classList.contains("ai-go")) {
          b.dataset.aiGoLabel = t; b.textContent = "前往";
          b.classList.add("ai-go");
        } else if (/^已領取/.test(t)) {
          b.classList.remove("ai-claim", "ai-go");
        }
      });
      /* 百分比進框＋已刪小遊戲列隱藏 */
      document.querySelectorAll("article,li").forEach(function (row) {
        var t = row.textContent || "";
        if (/音樂工坊|造型工坊|卡牌連連看|應援|跑酷|麻將|咖啡館/.test(t) &&
            /今日小遊戲|小遊戲・/.test(t)) { row.style.display = "none"; return; }
        var clean = t.replace(/\d+%$/, "");
        var ms = clean.match(/(\d+)\s*\/\s*(\d+)(?!\d)/g);
        var m = ms && ms[ms.length - 1].match(/(\d+)\s*\/\s*(\d+)/);
        if (!m || +m[2] === 0) return;
        var pct = Math.min(100, Math.round(+m[1] / +m[2] * 100)) + "%";
        var badge = row.querySelector(".ai-pct");
        if (!badge) {
          if (getComputedStyle(row).position === "static")
            row.style.position = "relative";
          badge = document.createElement("span");
          badge.className = "ai-pct"; row.appendChild(badge);
        }
        if (badge.textContent !== pct) badge.textContent = pct;
      });
    }
    /* 音樂播放器卡黑銀 */
    document.querySelectorAll("section").forEach(function (el) {
      if (el.dataset.aiMusic) return;
      if (/還沒有選歌|選一首歌開始/.test(el.textContent || "") &&
          el.getBoundingClientRect().width > 280) {
        el.dataset.aiMusic = "1"; el.classList.add("ai-music-player");
      }
    });
    /* 成員入口：主頁成員 chip 點不進→委派收藏>成員>該成員 */
    document.querySelectorAll("div,button,article").forEach(function (el) {
      if (el.dataset.aiMember) return;
      var t = (el.textContent || "").trim().replace(/\s+/g, " ");
      var m = t.match(/^(陸燼|白予澈|夏曜安|沈律衡)\s*LV\.?\d+/);
      if (!m || el.getBoundingClientRect().width > 160) return;
      el.dataset.aiMember = m[1]; el.classList.add("ai-member-chip");
      el.addEventListener("click", function () {
        var name = m[1];
        var collect = [].slice.call(document.querySelectorAll("button"))
          .find(function (b) { return /^收藏/.test(b.textContent.trim()); });
        if (collect) collect.click();
        setTimeout(function () {
          var entry = [].slice.call(document.querySelectorAll(
            "button,article,div")).filter(function (x) {
              return x.offsetParent &&
                x.textContent.trim().startsWith("成員"); }).pop();
          if (entry) entry.click();
          setTimeout(function () {
            var tab = [].slice.call(document.querySelectorAll("button"))
              .find(function (b) {
                return b.offsetParent &&
                  b.textContent.trim().startsWith(name); });
            if (tab) tab.click();
          }, 700);
        }, 700);
      });
    });
  }
  var aiTick = false;
  function aiSchedule() {
    if (aiTick) return; aiTick = true;
    requestAnimationFrame(function () {
      aiTick = false; try { aiApply(); } catch (e) {}
    });
  }
  new MutationObserver(aiSchedule).observe(document.body,
    { childList: true, subtree: true });
  aiApply();
  setInterval(aiSchedule, 1500); /* React 重渲染洗掉徽章/標籤時補回 */
})();
