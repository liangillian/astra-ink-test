# ASTRA:INK 測試服 (astra-ink-test)

獨立測試環境，與正式服隔離。零新增付費。

- 正式服不推、不改正式玩家資料。
- 本測試版已接獨立測試 Supabase 專案 astra-ink-test（dcdpsrnrvxjptwzactyn，publishable key 公開），正式主機計數 0。雲端帳號層（註冊/登入/player_saves 同步）已注入，待 schema 套用與推送後實測；chat-relay 尚未部署到測試專案，聊天 AI 失敗退回關鍵字。
- 圖片/音樂以唯讀方式引用正式 Pages assets，避免複製 108MB；不讀寫玩家資料。
- 劇情抽取僅轉格式，未改正文、未升內容版號，不觸發章節重讀/進度重置；選項忠實保留原始位置與內容。
- 驗收入口：`test.html`（劇情資料/選項/影音對照/fallback）；遊戲入口：`index.html`。
- 來源 index SHA256: f914bd4029d0de2eab67aaf7b93a925446c003a2da1d9305cdf9b6c5d805a2b3
