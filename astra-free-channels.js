/* ASTRA:INK 免費管道直接接入（2026-12-21 任務C整合修正）。
   不需製作人進後台、不延到旅遊後：測試專案既有 Edge Functions
   chat-relay（Cloudflare 免費生成/聊天）與 review（Gemini 免費複審）
   已部署且以登入 JWT 把關（2026-12-21 線上探測：未授權 POST 皆 401，
   story-gate/producer-gate 404 未部署）。本檔把 Studio 的生成/複審
   直接接上這兩個既有免費管道：憑證只由呼叫端以 getToken 注入
   （登入 session），不經聊天、不落檔、不付費、不假造。
   誠實限制：review 線上版回傳尚無 server runId/attestation（本機
   deploy/review/index.ts 已補，待下次部署生效）；在此之前複審紀錄
   依證據信任層標 manual，不得送批准——接上管道 ≠ 證據已可信。
   生成草稿端點（studio-generate）未部署前，生成任務停佇列不假造；
   chat-relay 為聊天用途，不冒充草稿生成。 */
(function (global) {
'use strict';
var Providers = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-ai-providers.js') : global.AstraAiProviders;
var Trust = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-evidence-trust.js') : global.AstraEvidenceTrust;
if (!Providers || !Trust)
  throw new Error('astra-ai-providers.js 與 astra-evidence-trust.js 必須先載入');

/* 測試專案公開 URL（index.html 已使用同一專案；正式服不動） */
var TEST_PROJECT_URL = 'https://dcdpsrnrvxjptwzactyn.supabase.co';
var ENDPOINTS = Object.freeze({
  review: TEST_PROJECT_URL + '/functions/v1/review',
  chatRelay: TEST_PROJECT_URL + '/functions/v1/chat-relay',
  /* 未部署（探測 404）：部署後才啟用，不先假裝可用 */
  storyGate: TEST_PROJECT_URL + '/functions/v1/story-gate',
  producerGate: TEST_PROJECT_URL + '/functions/v1/producer-gate'
});
/* 免費額度上限（與後端一致的保守值；後端仍是權威，前端帳本只防爆衝） */
var FREE_DAILY_LIMITS = Object.freeze({
  'gemini-review': 60, /* deploy/review/index.ts REVIEW_DAILY_LIMIT 預設 */
  'cloudflare': 3000    /* chat-relay 全域上限（見 review 檔註解） */
});

/* 探測：未授權空 POST。401 = 已部署且擋未登入（不耗額度，auth 先於
   計數）；404 = 未部署；其他狀態如實回報，不推測。 */
async function probeChannels(fetchImpl) {
  var f = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!f) return { ok: false, reason: '無 fetch 可用' };
  var out = {};
  var names = Object.keys(ENDPOINTS);
  for (var i = 0; i < names.length; i++) {
    var name = names[i];
    try {
      var res = await f(ENDPOINTS[name], { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: '{}' });
      out[name] = { status: res.status,
        state: res.status === 401 ? 'deployed-auth-gated'
          : res.status === 404 ? 'not-deployed' : 'unexpected' };
    } catch (e) {
      out[name] = { status: 0, state: 'unreachable',
        error: String(e && e.message || e) };
    }
  }
  return { ok: true, channels: out, paidFallback: false };
}

/* 複審器：直連已部署 review 函式。getToken 回傳登入 session JWT；
   無 token 時後端回 401 -> credential-pending，不重試不偽造分數。 */
function createReviewer(opts) {
  opts = opts || {};
  return Providers.createGeminiReviewer({
    endpoint: opts.endpoint || ENDPOINTS.review,
    getToken: opts.getToken, fetchImpl: opts.fetchImpl,
    context: opts.context, at: opts.at });
}

/* 額度包裝執行：claim -> 呼叫 -> commit/release；429 熔斷至隔日 UTC，
   可重試錯誤依 nextRetry 退避（同 idempotencyKey 不重複扣額度），
   中斷（程序被殺）靠 lease 過期接手。sleep 可注入供測試。 */
async function runWithQuota(ledger, input, fn, opts) {
  opts = opts || {};
  var sleep = opts.sleep || function (ms) {
    return new Promise(function (r) { setTimeout(r, ms); }); };
  var attempt = 0;
  while (true) {
    attempt += 1;
    var claimed = ledger.claim({ provider: input.provider,
      idempotencyKey: input.idempotencyKey, owner: input.owner,
      leaseMs: input.leaseMs, at: opts.at });
    if (!claimed.ok) {
      var e0 = new Error(claimed.reason);
      e0.code = claimed.code; e0.paidFallback = false;
      throw e0;
    }
    if (claimed.idempotent && claimed.claim.status === 'committed')
      return { idempotent: true, resultRef: claimed.claim.resultRef };
    try {
      var result = await fn(attempt);
      ledger.commit(input.idempotencyKey, claimed.claim.leaseToken,
        input.resultRef || null);
      return { result: result, attempts: attempt };
    } catch (e) {
      var code = e && e.code || 'provider-error';
      if (code === 'quota-exhausted' || (e && e.status === 429)) {
        var until = new Date(); until.setUTCHours(24, 0, 0, 0);
        ledger.markProviderLimited(input.provider, until.toISOString());
        ledger.release(input.idempotencyKey, claimed.claim.leaseToken);
        e.paidFallback = false; throw e;
      }
      var retry = Trust.nextRetry(attempt, code);
      if (!retry.retry) {
        ledger.release(input.idempotencyKey, claimed.claim.leaseToken);
        throw e;
      }
      await sleep(retry.delayMs); /* lease 保留，重試同 key 接手 */
    }
  }
}

function createLedger(store) {
  return Trust.createQuotaLedger(store || Trust.createMemoryStore(),
    { dailyLimits: FREE_DAILY_LIMITS });
}

var api = { TEST_PROJECT_URL: TEST_PROJECT_URL, ENDPOINTS: ENDPOINTS,
  FREE_DAILY_LIMITS: FREE_DAILY_LIMITS, probeChannels: probeChannels,
  createReviewer: createReviewer, runWithQuota: runWithQuota,
  createLedger: createLedger };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraFreeChannels = api;
})(typeof window !== 'undefined' ? window : globalThis);
