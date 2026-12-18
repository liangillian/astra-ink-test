# ASTRA:INK UI 融合層（2026-12-18）— 接入與回滾說明

方向：B 現代時尚／星空舞台／乙女浪漫為主，融合 A 精品編輯／墨軌品牌符號。
實作方式：`index.html`、`studio.html`、`story-new.html` 各在 `</body>` 前新增一段
`<style id="astra-ui-fusion-20261218">` + `<script id="astra-ui-fusion-20261218-js">`。
只做視覺與素材接入：不刪功能、不改劇情／存檔／數值／音樂。移除該段即完整回滾；
施工前備份在 `astra-ink-test-backups/ui-fusion-20261218/`（repo 外，不推送）。

## 全站覆蓋
登記（工作證儀式感）／主頁（舞台編輯排版）／主線支線（電影寬幅＋對白）／
互動聊天（立繪＋私密氣泡）／探索宿舍／經紀行程（精品行程表）／抽卡收藏（卡面核心、
SSR 金框／SR 紫框／R 細框）／商城活動／檔案設定／郵箱彈窗／導覽膠囊／資源膠囊，
統一深空底、香檳金細線、玫瑰舞台光、宋體標題、未閉合星軌 SVG 前景框、
hover／active／focus 回饋、頁面轉場、減少動態支援。
頁面氛圍：JS 偵測目前頁面寫入 `html[data-fx-page]`，各頁 accent 色微調
（劇情玫瑰、抽卡紫、探索青、行程金、收藏紫藍…），`window.__astraFusion.page()` 可查。

## 圖片完整性
大圖一律 `object-fit:contain`（主頁 hero 容器 aspect-ratio 跟素材原始比例、JS 自動校正；
劇情場景、卡面、抽卡 hero、登記主視覺、探索／經營卡圖、聊天圖片、收藏相簿、章節完成圖）。
頭像／小臉圖維持 cover（臉部裁切為設計意圖）；劇情淡化背景層維持 cover。
渲染寬 ≥200px 的圖由 JS 自動標記 `.fx-img-contain`，新頁面圖片自動受保護。

## 素材接入（P0 清單接入點已備好，不重複要求）
既有 37 張 UI 圖沿用（見素材清單盤點），只缺以下。檔案放進 `assets/ui/` 後，
把融合層 JS registry（`window.__astraFusion.assets`）對應項 `ready` 改 `true` 即自動接入；
未到貨前全部 CSS/SVG 暫代，不出現破圖、不發 404 請求。

| 編號 | 檔案 | 規格 | 接入點（已寫好） |
|---|---|---|---|
| U01 | assets/ui/ui-bg-stage-portrait.png | 1440×2560 | 全站直式星空舞台底圖 `--fx-bg-portrait` |
| U02 | assets/ui/ui-emblem-orbit.png | 1024×1024 透明 | 主頁標題徽記 `.fx-emblem`（暫代 SVG 星軌） |
| U03 | assets/ui/ui-icon-{story,explore,messages,home,gacha,schedule,collect}.png | 512×512 透明 ×7 | 底部導覽圖示（依標籤自動對應，失敗自動移除） |
| U04 | assets/ui/ui-badge-starseal.png | 512×512 透明 | 主頁入口星章底座 `.mh-ic` |
| U05 | assets/ui/ui-currency-{ink,coin}.png | 512×512 透明 ×2 | 資源膠囊 `.pg-balance` 前綴圖示 |
| U06 | assets/ui/ui-btn-ribbon.png | 1600×400 透明 | 主頁主 CTA 緞帶底圖 |
| U07 | assets/ui/ui-mark-{lujin,baiyuche,xiayaoan,shenluheng}.png | 512×512 透明 ×4 | 四人專屬記號（registry 已登記，套用點待卡面角標版型確認） |
| U08 | assets/ui/ui-frame-stage-foreground.png | 1440×2560 透明 | 全站前景裝飾框 `#fx-frame`（暫代 SVG 星軌） |
| U09 | assets/ui/ui-frame-{ssr,sr,r}.png | 900×1260 透明 ×3 | 抽卡／收藏分級卡框 |
| U10 | assets/ui/ui-gacha-stargate.png | 1440×1440 透明 | 抽卡演出星門（registry 已登記） |
| U11 | assets/ui/ui-manager-id-card.png | 1260×800 | 經紀人工作證底圖（registry 已登記） |
| U12 | assets/ui/ui-dialog-corner.png | 1024×1024 透明 | 對話框裝飾角（registry 已登記） |
| U13 | assets/ui/ui-empty-state.png | 1024×1024 透明 | 空狀態插圖 `.free-empty` |
| U14 | assets/ui/ui-loading-orbit.png | 1024×1024 透明 | 載入星軌環（registry 已登記） |

生成提示詞見 `ASTRA-INK-UI美術素材生成清單-2026-12-18.md`（P0=U01–U08 先行）。

## 驗證（2026-12-18 本機 Chromium headless）
- 手機 390×844／平板 820×1180／電腦 1440×1000 截圖：登記、主頁、story-new 皆正常，
  導覽 active 金色膠囊、星軌裝飾、宋體標題生效。
- 探針：`data-fx-page=home`、`#fx-frame` 已注入、大圖 3/3 `object-fit:contain`、
  registry U01–U14 齊全、無融合層 JS 錯誤。
- 與施工前備份同條件對照：星星佔位磚、hero 偏暗為 file:// 遠端素材既有現象，非本次回歸。
- 未驗：線上測試服實際畫面（待父代理統一推送後）、各頁逐一點擊（功能未改動）、
  P0 素材到貨後接入效果。正式服未動、未推送 GitHub。
