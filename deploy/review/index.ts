// ASTRA:INK review — Supabase Edge Function（Gemini 複審管道）
// 用途：複審新章節／故事，85 分以上才通過。不套聊天人設、不演角色。
// 鑰匙只讀 Supabase Secrets 的 GEMINI_API_KEY（與 chat-relay 共用），不要寫進程式。
// 部署：Supabase Dashboard -> Edge Functions -> Deploy a new function -> Via Editor，
// 名稱填 review，整份貼上後 Deploy。Verify JWT 關閉（函式自己驗證，見下）。
//
// 呼叫方式（測試專案 astra-ink-test，正式服不動）：
//   POST https://dcdpsrnrvxjptwzactyn.supabase.co/functions/v1/review
//   Headers: Content-Type: application/json
//            x-review-token: <REVIEW_TOKEN>   （若有設定 REVIEW_TOKEN secret）
//            或 Authorization: Bearer <登入玩家的 JWT> + apikey: <publishable key>
//   Body: { "title": "第02章《不同的軌道》", "text": "……章節全文……", "context": "可選：前情提要" }
// 回傳：{ scores:{character,dialogue,emotion,pacing,canon,originality,autonomy,fluency},
//         total, pass, hardFail, issues:[], suggestions:[], model }
// 通過標準：total >= 85 且 hardFail 為空字串。設定破裂／時間線錯誤／未授權改 canon = hardFail，直接不通過。

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.1-flash-lite"];
const MAX_TEXT = 30000; // 章節全文上限（字元），整章一次送審
// 複審額度與聊天額度獨立管理（2026-12-17 補充檢查）：
// - 計數獨立：本函式自己的每日上限（預設60，可用 Secrets REVIEW_DAILY_LIMIT 調整），與 chat-relay 的個人120/全域3000 互不扣減。
// - 緊急停用獨立：Secrets REVIEW_ENABLED=0 只停複審，不影響玩家聊天；反之 AI_CHAT_ENABLED=0 不影響複審。
// - 鑰匙可獨立：優先讀 REVIEW_GEMINI_API_KEY，未設才共用 GEMINI_API_KEY。
//   注意：共用同一把鑰匙時，Google 端免費額度仍是同一池，聊天爆量可能擠壓複審；
//   要完全獨立，需在 Google AI Studio 另建一把鑰匙設為 REVIEW_GEMINI_API_KEY（免費，不新增付費）。
const DAILY_LIMIT = Number(Deno.env.get("REVIEW_DAILY_LIMIT") ?? "60") || 60;
const usage = new Map<string, { day: string; count: number }>();

const RUBRIC = [
  "你是 ASTRA:INK 的劇情複審編輯，只評分與指出問題，不改寫、不演角色、不套任何聊天人設。",
  "評分項目（總分 100）：人物性格 25、對話自然 20、情感合理 15、節奏 10、設定一致 10、原創 10、玩家自主 5、流暢 5。",
  "85 分以上才通過。評分要嚴格：不要因為文字通順就給高分；人物可互換、台詞像訓練玩家、情感跳級、選項無真差異、替玩家決定心動／哭泣／接觸／戀愛，都要扣分並寫進 issues。",
  "硬性不通過（hardFail 寫明原因，不論總分）：設定破裂、時間線錯誤、未授權更改官方設定。",
  "官方設定摘要（評分依據，2026-12-18 新版 FIRST ORBIT，取代舊版企劃助理／出道倒數設定；舊設定出現即 hardFail）：",
  "- 世界：星瀾國 Astravia、星曆 SE；五城澄曜 Celoria（主要生活圈）、璟川 Jinsara（首都）、霽洲 Avelora、霧嶺 Mistvale、晞和 Solenne；星蝕方舟娛樂（ECLIPSE ARC Entertainment）；男團 ASTRA:INK（星墨軌跡），粉絲 ORBIT。不要把台北等現實地名當生活城市。",
  "- 玩家是親自逐一招募四人的經紀人（姓固定顧），不是團員、不是企劃助理；招募序陸燼（青梅竹馬）→白予澈→沈律衡（先真正拒絕、最難招募、最後正式確認）→夏曜安（練習生合約協商，原公司非反派）。時間約四年：SE126 招募、SE127.08.12 出道、SE130.08.12 三週年序章留座倒敘。成員不替玩家做決定。",
  "- 知情分階段：玩家家開璟庭酒店集團、姑姑裴靜嵐是星蝕方舟創辦人兼董事長，兩階段揭露；白予澈早知酒店不說破、陸燼只知酒店不知姑姑；未到揭露點角色提前知道或暗示＝hardFail。",
  "- 陸燼（招募21/出道22/三週年25）主唱 Center：懶散戲謔、音樂執著、行動派關心；看似危險其實可靠；不甜膩、不油膩、不整天調戲玩家。",
  "- 白予澈（23/24/27）隊長製作人：音樂世家、潔癖、矜持優雅果敢、審美語言不談價格；頭髮不可碰；親密是為玩家打破精準規律；不像訓練玩家、不命令式打招呼。",
  "- 夏曜安（19/20/23）主舞門面：活潑嘴甜好勝、團裡唯一的小太陽；有野心自尊，肯定實力比誇漂亮更心動；不幼稚化、不只是可愛弟弟。",
  "- 沈律衡（22/23/26）主 Rapper 低音：商業世家、安靜但有感情、淡而不擅表達、有停頓遲疑與笨拙關心、詭異完美主義；不是機器人、不是霸道總裁、無佔有台詞（如「你是我的人」禁止）。",
  "- 戀愛為獨立世界線：共同主線不預設交往；告白可接受／暫緩／拒絕且不扣分不封鎖；不強制戀愛婚姻同居；跨世界線記憶污染＝hardFail。",
  "- 情感分階段（初識、熟悉、信任、曖昧、戀愛、穩定交往），不跳級告白／接吻／擁抱／佔有；好感高不等於攻略成功；拒絕不是錯答；選項要有真差異。",
  "- 敘述平實像真人說話：不用「心跳好大聲」「屏住呼吸」等套路，不逐句喊團呼，不用火月星夜代稱四人（用本名），不用含糊行話（如「擋好了」「側台」），內心獨白不自稱「企劃助理」，敘述動作主詞要寫名字不用模糊的「他」。",
  "- 演唱會邏輯：歌進行中不能長時間聊天；中場／安可說話才聊天；《Ink the Stars》前奏是交響樂不是鋼琴，台上不可能彈琴；最後一首是《Orbit Line》。",
  "只回傳 JSON，不要 markdown、不要解釋文字，格式：",
  '{"scores":{"character":0,"dialogue":0,"emotion":0,"pacing":0,"canon":0,"originality":0,"autonomy":0,"fluency":0},"total":0,"pass":false,"hardFail":"","issues":["具體問題，引用原句"],"suggestions":["具體修改建議"]}',
  "scores 各項不得超過該項滿分；total 必須等於八項總和；pass 只能在 total>=85 且 hardFail 為空時為 true。",
].join("\n");

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function verifyUser(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return false;
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const keys = [
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY"),
    Deno.env.get("SUPABASE_ANON_KEY"),
    req.headers.get("apikey"),
  ].filter((k): k is string => !!k);
  if (!supabaseUrl || !keys.length) return false;
  for (const anonKey of keys) {
    try {
      const r = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { Authorization: auth, apikey: anonKey },
      });
      if (r.ok) {
        const user = await r.json();
        if (typeof user?.id === "string") return true;
      }
    } catch { /* 試下一把 key */ }
  }
  return false;
}

async function authorized(req: Request): Promise<boolean> {
  const token = Deno.env.get("REVIEW_TOKEN");
  if (token) return req.headers.get("x-review-token") === token;
  return await verifyUser(req);
}

function checkLimit(): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get("all");
  if (!u || u.day !== day) { usage.set("all", { day, count: 1 }); return true; }
  if (u.count >= DAILY_LIMIT) return false;
  u.count += 1;
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if ((Deno.env.get("REVIEW_ENABLED") ?? "1") === "0") return json({ error: "review_disabled" }, 503);
  const apiKey = Deno.env.get("REVIEW_GEMINI_API_KEY") ?? Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return json({ error: "missing_key" }, 500);
  if (!(await authorized(req))) return json({ error: "unauthorized" }, 401);
  if (!checkLimit()) return json({ error: "daily_limit" }, 429);

  let payload: any;
  try { payload = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const title = String(payload?.title ?? "未命名章節").slice(0, 120);
  const text = String(payload?.text ?? "").slice(0, MAX_TEXT);
  const context = String(payload?.context ?? "").slice(0, 2000);
  if (text.trim().length < 50) return json({ error: "text_too_short" }, 400);

  const prompt = [
    `章節標題：${title}`,
    context ? `前情／脈絡：${context}` : "",
    "章節全文如下，請依評分項目複審：",
    text,
  ].filter(Boolean).join("\n\n");

  let lastStatus = 0;
  let lastError = "";
  for (const model of GEMINI_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 60000);
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: RUBRIC }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 2048,
              responseMimeType: "application/json",
              thinkingConfig: {
                thinkingLevel: model.includes("flash-lite") ? "MINIMAL" : "LOW",
              },
            },
          }),
        },
      );
      clearTimeout(timer);
      if (!r.ok) {
        lastStatus = r.status;
        const errText = await r.text().catch(() => "");
        try { lastError = String(JSON.parse(errText)?.error?.message ?? errText).slice(0, 300); }
        catch { lastError = errText.slice(0, 300); }
        console.error("gemini error", model, r.status, lastError);
        continue;
      }
      const data = await r.json();
      const raw = data?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text ?? "").join("").trim();
      if (!raw) continue;
      let parsed: any;
      try { parsed = JSON.parse(raw); } catch { continue; }
      const caps: Record<string, number> = {
        character: 25, dialogue: 20, emotion: 15, pacing: 10,
        canon: 10, originality: 10, autonomy: 5, fluency: 5,
      };
      const scores: Record<string, number> = {};
      let total = 0;
      for (const k of Object.keys(caps)) {
        const v = Math.max(0, Math.min(caps[k], Number(parsed?.scores?.[k]) || 0));
        scores[k] = v;
        total += v;
      }
      const hardFail = String(parsed?.hardFail ?? "");
      return json({
        title,
        wordCount: text.replace(/\s/g, "").length,
        scores,
        total,
        pass: total >= 85 && !hardFail,
        hardFail,
        issues: Array.isArray(parsed?.issues) ? parsed.issues.map(String).slice(0, 20) : [],
        suggestions: Array.isArray(parsed?.suggestions) ? parsed.suggestions.map(String).slice(0, 20) : [],
        model,
      }, 200);
    } catch (e) {
      console.error("gemini fetch error", model, String(e));
      lastError = String(e).slice(0, 200);
    }
  }
  return json({ error: "gemini_unavailable", geminiStatus: lastStatus, detail: lastError }, 502);
});
