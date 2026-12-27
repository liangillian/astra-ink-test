/* ASTRA:INK AI provider 真接入層（2026-12-21 ABC整合 B/C線；測試服本機，
   未部署、正式服不動、零付費、不重置、不刪資產、無劇透、不標驗收）。
   - 日常生成：Cloudflare（免費額度，經後端 relay；憑證只由呼叫端以
     getToken 注入，本檔不存鑰匙、不經聊天傳鑰匙）。
   - 自檢：獨立 self-check 端點（2026-12-22 B線接線；端點未部署，
     status=pending-endpoint）。契約 POST {title,text} ->
     {score,checklist[8] 全 boolean,issues,model,runId}；缺 model/runId
     或清單形狀不符一律 fail-closed，不以 autoCheck/本機範本代替。
   - 獨立複審：Gemini review Edge Function 形狀（deploy/review/index.ts）。
     401/403 = 憑證待更新（credential-pending）：不重試繞閘、不偽造分數、
     不以自評/本機範本代替；等製作人在後台更新憑證後再跑。
   - 其他免費候補（OpenRouter/Groq 等）：只登記為 candidate，須先過
     qualityCheckCandidate 品質檢查且經製作人批准才可啟用，不自動切換。
   - 本機範本（localTemplateGenerator）不是真生成：isRealGeneration 擋下，
     不計入真生成、不進自主閉環發布路徑。
   fetch 可注入（node 測試用 fake；瀏覽器/後端用真 fetch）。 */
(function (global) {
'use strict';
var Core = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-studio-core.js') : global.AstraStudioCore;
if (!Core) throw new Error('astra-studio-core.js 必須先載入');

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function nowIso(at) {
  var d = at ? new Date(at) : new Date();
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/* provider 登記表：role 固定，候補不得自行升格。paidFallback 永遠 false。 */
var PROVIDERS = Object.freeze([
  { id: 'cloudflare', role: 'daily-generation', status: 'primary',
    free: true, paidFallback: false,
    note: '日常生成主力（免費額度）；經後端 relay，鑰匙在後端 Secrets' },
  { id: 'selfcheck', role: 'self-check', status: 'pending-endpoint',
    free: true, paidFallback: false,
    note: '自檢端點未部署（O2/O3 前置）；接線已備，缺證據 fail-closed' },
  { id: 'gemini-review', role: 'independent-review', status: 'primary',
    free: true, paidFallback: false,
    note: '獨立複審主力；401 時憑證待後台更新，不偽造不繞閘' },
  { id: 'openrouter-free', role: 'candidate', status: 'candidate',
    free: true, paidFallback: false,
    note: '免費候補：限流/空白/逾時紀錄在案，品質檢查+批准後才可啟用' },
  { id: 'groq-free', role: 'candidate', status: 'candidate',
    free: true, paidFallback: false,
    note: '免費候補：帳號未開通，品質檢查+批准後才可啟用' }
]);
function providerById(id) {
  return PROVIDERS.filter(function (p) { return p.id === id; })[0] || null;
}

/* HTTP 錯誤分類：決定重試/停佇列/等憑證，絕不付費繞過。 */
function classifyHttpError(status) {
  if (status === 401 || status === 403)
    return { code: 'credential-pending', retryable: false,
      action: 'wait-credential',
      reason: '授權失敗（' + status + '）：憑證待製作人在後台更新，' +
        '不重試繞閘、不偽造結果' };
  if (status === 429)
    return { code: 'quota-exhausted', retryable: false,
      action: 'queue-wait-quota',
      reason: '免費額度/限流（429）：停佇列等額度，不啟用付費' };
  if (status >= 500)
    return { code: 'provider-error', retryable: true,
      action: 'retry-with-limit', reason: 'provider 暫時錯誤（' + status + '）' };
  return { code: 'bad-request', retryable: false, action: 'stop',
    reason: '請求錯誤（' + status + '），不重試' };
}
function providerError(status, detail) {
  var c = classifyHttpError(status);
  var e = new Error(c.reason + (detail ? '：' + detail : ''));
  e.code = c.code; e.status = status; e.retryable = c.retryable;
  e.action = c.action; e.paidFallback = false;
  return e;
}

/* 真生成判定：須有 provider+model+server runId，且正文不是本機範本骨架。 */
var TEMPLATE_MARKERS = /本機範本骨架|（開場敘述待寫）|localTemplate/i;
function isRealGeneration(payload) {
  if (!isObj(payload)) return false;
  if (payload.origin !== 'ai') return false;
  var prov = providerById(payload.provider);
  /* 生成來源只認生成角色：自檢/複審 provider 冒充生成一律擋下 */
  if (!prov || (prov.role !== 'daily-generation' &&
      prov.role !== 'candidate')) return false;
  if (!String(payload.model || '').trim()) return false;
  if (!String(payload.runId || '').trim()) return false;
  if (!String(payload.body || '').trim()) return false;
  if (TEMPLATE_MARKERS.test(payload.body)) return false;
  return true;
}

function resolveFetch(opts) {
  if (opts && typeof opts.fetchImpl === 'function') return opts.fetchImpl;
  if (typeof fetch === 'function') return fetch;
  return null;
}
async function authHeaders(opts) {
  var h = { 'Content-Type': 'application/json' };
  if (opts && typeof opts.getToken === 'function') {
    var t = await opts.getToken(); /* 憑證由後端/session 注入，不落檔 */
    if (t) h.Authorization = 'Bearer ' + t;
  }
  if (opts && opts.headers) Object.assign(h, opts.headers);
  return h;
}
async function postJson(opts, payload) {
  var f = resolveFetch(opts);
  if (!f) { var e = new Error('無 fetch 可用，停佇列不假造');
    e.code = 'no-transport'; e.retryable = false; throw e; }
  if (!opts || !opts.endpoint) {
    var e2 = new Error('未設定 provider endpoint（後端 relay），停佇列不假造');
    e2.code = 'no-endpoint'; e2.retryable = false; throw e2; }
  var res = await f(opts.endpoint, { method: 'POST',
    headers: await authHeaders(opts), body: JSON.stringify(payload) });
  var data = null;
  try { data = await res.json(); } catch (ignore) { data = null; }
  if (!res.ok) throw providerError(res.status,
    data && (data.error || data.message) || '');
  return { data: data, headers: res.headers || null, status: res.status };
}
function headerGet(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  return headers[name] || headers[name.toLowerCase()] || null;
}

/* Cloudflare 日常生成器：回傳可直接 ingestAiDraft 的 payload（強制 DRAFT
   由 core 把關）。server 未回 runId/model 視為不可證明真生成，擋下。 */
function createCloudflareGenerator(opts) {
  opts = opts || {};
  return async function generate(job) {
    var r = await postJson(opts, { kind: job.kind, brief: job.brief,
      tier: job.tier || null, attempt: job.attempt || 1,
      model: opts.model || null });
    var d = r.data || {};
    var payload = { title: String(d.title || '（AI 草稿）'),
      chapterUid: String(d.chapterUid || ''),
      body: String(d.body || d.text || ''),
      origin: 'ai', provider: 'cloudflare',
      model: String(d.model || opts.model || ''),
      runId: String(d.runId || d.id ||
        headerGet(r.headers, 'x-run-id') || '') };
    if (!isRealGeneration(payload)) {
      var e = new Error('生成回傳不可證明為真生成（缺 model/runId 或範本骨架），擋下不入庫');
      e.code = 'unproven-generation'; e.retryable = false; throw e;
    }
    return payload;
  };
}

/* 自檢器（2026-12-22 B線）：與生成/複審分開的端點接線。
   嚴格形狀驗證：score 0-100、checklist 至少 8 項且全為 boolean
   （字串 "false" 不得被 Boolean() 洗成 true）、issues 為字串陣列、
   model/runId 必填（證據綁定）。任一不符 throw selfcheck-unverified，
   閉環停 AWAITING_SELF_CHECK，不假造分數、不跳自檢。
   401/403/429 沿 providerError 分類（credential-pending/quota）。 */
function validateSelfCheckPayload(d) {
  var issues = [];
  if (!isObj(d)) return { ok: false, issues: ['自檢回傳非物件'] };
  var score = Number(d.score);
  if (!isFinite(score) || score < 0 || score > 100)
    issues.push('score 不合理：' + d.score);
  var checklist = Array.isArray(d.checklist) ? d.checklist : null;
  if (!checklist || checklist.length < Core.SELF_CHECK_COUNT)
    issues.push('checklist 缺失或少於 ' + Core.SELF_CHECK_COUNT + ' 項');
  else if (!checklist.slice(0, Core.SELF_CHECK_COUNT)
      .every(function (v) { return typeof v === 'boolean'; }))
    issues.push('checklist 須全為 boolean');
  if (d.issues !== undefined && (!Array.isArray(d.issues) ||
      !d.issues.every(function (v) { return typeof v === 'string'; })))
    issues.push('issues 須為字串陣列');
  if (!String(d.model || '').trim()) issues.push('缺 model（證據不齊）');
  if (!String(d.runId || '').trim()) issues.push('缺 runId（證據不齊）');
  return { ok: issues.length === 0, issues: issues, score: score,
    checklist: checklist ? checklist.slice(0, Core.SELF_CHECK_COUNT) : [],
    defects: Array.isArray(d.issues) ? d.issues.slice() : [] };
}
function createSelfChecker(opts) {
  opts = opts || {};
  return async function selfCheck(draft) {
    var r = await postJson(opts, { title: draft.title, text: draft.body });
    var d = r.data || {};
    if (!d.runId) d = Object.assign({}, d,
      { runId: headerGet(r.headers, 'x-run-id') || '' });
    var v = validateSelfCheckPayload(d);
    if (!v.ok) {
      var e = new Error('自檢回傳不可採信：' + v.issues.join('；'));
      e.code = 'selfcheck-unverified'; e.retryable = false;
      e.paidFallback = false; throw e;
    }
    return { score: v.score, checklist: v.checklist, issues: v.defects,
      model: String(d.model), runId: String(d.runId),
      provider: 'selfcheck', at: d.at || nowIso(opts.at) };
  };
}

/* 真閉環 deps 一次接線（生成/自檢/複審三端點分開）。
   endpoint/getToken/fetchImpl 由呼叫端注入（憑證不落檔、不經聊天）；
   任一 endpoint 未設，該段呼叫 throw no-endpoint fail-closed，
   不以其他段代替（chat-relay 不得冒充生成、自檢不得代替複審）。 */
function createClosedLoopDeps(opts) {
  opts = opts || {};
  var common = { getToken: opts.getToken, fetchImpl: opts.fetchImpl,
    headers: opts.headers };
  return {
    generator: createCloudflareGenerator(Object.assign({}, common,
      { endpoint: opts.generateEndpoint, model: opts.generateModel })),
    selfCheck: createSelfChecker(Object.assign({}, common,
      { endpoint: opts.selfCheckEndpoint })),
    reviewer: createGeminiReviewer(Object.assign({}, common,
      { endpoint: opts.reviewEndpoint, context: opts.reviewContext })),
    endpointsConfigured: {
      generate: !!opts.generateEndpoint,
      selfCheck: !!opts.selfCheckEndpoint,
      review: !!opts.reviewEndpoint },
    paidFallback: false };
}

/* Gemini 複審器：回傳綁 hash 所需欄位（model/runId/defects/rulesVersion）。
   server 未回 runId -> runId null，下游標 manual 不得送批准（不偽造）。
   分數一致性檢查：total 須等於八項總和，hardFail 存在即不通過。 */
var REVIEW_RULES_VERSION = 'studio-review-v1';
var SCORE_CAPS = { character: 25, dialogue: 20, emotion: 15, pacing: 10,
  canon: 10, originality: 10, autonomy: 5, fluency: 5 };
function validateReviewPayload(d) {
  var issues = [];
  if (!isObj(d) || !isObj(d.scores)) return { ok: false,
    issues: ['複審回傳缺 scores'] };
  var sum = 0;
  Object.keys(SCORE_CAPS).forEach(function (k) {
    var v = Number(d.scores[k]);
    if (!isFinite(v) || v < 0 || v > SCORE_CAPS[k])
      issues.push('scores.' + k + ' 不合理：' + d.scores[k]);
    else sum += v;
  });
  if (Number(d.total) !== sum)
    issues.push('total(' + d.total + ') != 八項總和(' + sum + ')');
  var hardFail = String(d.hardFail || '');
  var pass = !hardFail && sum >= Core.SCORE_MIN;
  if (d.pass === true && !pass)
    issues.push('pass=true 與分數/hardFail 矛盾，不採信');
  return { ok: issues.length === 0, issues: issues, sum: sum,
    hardFail: hardFail, pass: pass };
}
function createGeminiReviewer(opts) {
  opts = opts || {};
  return async function review(draft) {
    var r = await postJson(opts, { title: draft.title, text: draft.body,
      context: opts.context || '' });
    var d = r.data || {};
    var v = validateReviewPayload(d);
    if (!v.ok) {
      var e = new Error('複審回傳品質檢查未過：' + v.issues.join('；'));
      e.code = 'review-quality'; e.retryable = false; throw e;
    }
    var defects = (Array.isArray(d.issues) ? d.issues.map(String) : [])
      .concat(v.hardFail ? ['hardFail：' + v.hardFail] : []);
    return { score: v.sum, defects: defects,
      model: String(d.model || ''),
      reviewer: String(d.model || ''),
      reviewerKind: 'independent-model',
      runId: String(d.runId || headerGet(r.headers, 'x-run-id') || '') || null,
      rulesVersion: REVIEW_RULES_VERSION,
      provider: 'gemini-review', at: d.at || nowIso(opts.at),
      /* 後端證據透傳（2026-12-21 任務C）：bodyHash/attestation 只認
         server 回傳，客戶端不自製；缺失即 manual（信任層判定）。 */
      bodyHash: String(d.bodyHash || '') || null,
      attestation: (d.attestation && typeof d.attestation === 'object')
        ? d.attestation : null };
  };
}

/* 免費候補品質檢查：探測一次（注入 probe），檢查非空/格式/延遲/重複。
   只給 verdict，不自動啟用；啟用須製作人批准（activateCandidate）。 */
async function qualityCheckCandidate(providerId, probe, opts) {
  opts = opts || {};
  var p = providerById(providerId);
  if (!p) return { ok: false, verdict: 'unknown-provider' };
  if (p.status !== 'candidate')
    return { ok: false, verdict: 'not-candidate',
      reason: providerId + ' 非候補，不走候補品質檢查' };
  if (typeof probe !== 'function')
    return { ok: false, verdict: 'no-probe',
      reason: '無探測函式，不假造品質結論' };
  var t0 = Date.now(), out = null, err = null;
  try { out = await probe(); } catch (e) { err = e; }
  var latencyMs = Date.now() - t0;
  var checks = { responded: !err,
    nonEmpty: !!(out && String(out.body || out.text || '').trim()),
    hasModel: !!(out && String(out.model || '').trim()),
    hasRunId: !!(out && String(out.runId || '').trim()),
    notTemplate: !(out && TEMPLATE_MARKERS.test(String(out.body || ''))),
    latencyOk: latencyMs <= (opts.maxLatencyMs || 30000) };
  var passed = Object.keys(checks).every(function (k) { return checks[k]; });
  return { ok: passed, provider: providerId, checks: checks,
    latencyMs: latencyMs,
    error: err ? String(err.message || err) : null,
    errorCode: err && err.code || null,
    verdict: passed ? 'candidate-quality-passed-awaiting-producer-approval'
      : 'candidate-quality-failed',
    autoActivated: false, paidFallback: false };
}
function activateCandidate(providerId, quality, approvedBy) {
  var who = String(approvedBy || '').trim();
  if (!who || /^(ai|self|auto|system)$/i.test(who))
    return { ok: false, reason: '啟用候補須具名製作人批准' };
  if (!quality || quality.provider !== providerId || quality.ok !== true)
    return { ok: false, reason: '品質檢查未通過，不得啟用候補' };
  return { ok: true, provider: providerId, activatedBy: who,
    scope: 'test-only', note: '僅測試服啟用；正式服另批' };
}

/* provider 健康彙總（無劇透：只回狀態/錯誤碼，不回正文/brief）。 */
function healthSummary(states) {
  states = isObj(states) ? states : {};
  return PROVIDERS.map(function (p) {
    var s = isObj(states[p.id]) ? states[p.id] : {};
    return { id: p.id, role: p.role, status: p.status, free: true,
      paidFallback: false,
      health: s.health || 'unknown',
      lastErrorCode: s.lastErrorCode || null,
      credentialPending: s.lastErrorCode === 'credential-pending',
      quotaExhausted: s.lastErrorCode === 'quota-exhausted' };
  });
}

var api = { PROVIDERS: PROVIDERS, providerById: providerById,
  classifyHttpError: classifyHttpError, isRealGeneration: isRealGeneration,
  createCloudflareGenerator: createCloudflareGenerator,
  createSelfChecker: createSelfChecker,
  validateSelfCheckPayload: validateSelfCheckPayload,
  createClosedLoopDeps: createClosedLoopDeps,
  createGeminiReviewer: createGeminiReviewer,
  validateReviewPayload: validateReviewPayload,
  qualityCheckCandidate: qualityCheckCandidate,
  activateCandidate: activateCandidate, healthSummary: healthSummary,
  REVIEW_RULES_VERSION: REVIEW_RULES_VERSION, SCORE_CAPS: SCORE_CAPS };
global.AstraAiProviders = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
