/* ASTRA:INK 證據信任層（2026-12-21 任務C整合修正；測試服本機，未部署、
   正式服不動、零付費、不重置、不刪資產、無劇透、不標驗收完成）。
   核心原則：欄位完整 ≠ 證據。runId/model/hash/批准只要是客戶端自己填的
   （localStorage、手動 audit、匯入 JSON），一律只是備忘，不得作為送批准、
   LIVE、canon 發布依據。可信證據只有兩種來源：
   1) 後端建立並簽章的 attestation（HMAC-SHA256，鑰匙只在後端 Secrets，
      驗證經後端 endpoint 或注入的 verifyFn；前端沒有鑰匙、不能自簽）。
   2) 本次 session 從後端讀回的紀錄 id（backendEvidenceIds，呼叫端以
      已驗證的後端查詢結果傳入；本模組不接受客戶端自稱）。
   驗證失敗但宣稱 eligible/approved 者標 forged-suspect 並寫 audit 建議。
   另含：免費額度 claim/lease/冪等帳本（多程序共用 store 的 CAS 語意，
   後端對應 deploy/studio-trust-20261221/schema.sql 的 RPC）、canon/草稿
   永久保存與容量 pin 策略、年度活動 LIVE 自主閘門（A/B 依 ABCD 授權
   自主、不逐項人工；C 須可信製作人批准；D 永遠擋）。 */
(function (global) {
'use strict';
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function nowIso(at) {
  var d = at ? new Date(at) : new Date();
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}
function str(v) { return String(v == null ? '' : v).trim(); }

/* ---------- attestation canonical payload ----------
   後端（Edge Function）與驗證端必須用同一份欄位順序與格式簽章；
   改欄位 = 改版 attestationVersion，舊簽章自然失效。 */
var ATTESTATION_VERSION = 'evidence-v1';
var EVIDENCE_FIELDS = ['kind', 'draftId', 'version', 'bodyHash', 'score',
  'model', 'runId', 'rulesVersion', 'reviewerKind', 'tier', 'specId',
  'decision', 'at'];
function canonicalEvidencePayload(rec) {
  rec = isObj(rec) ? rec : {};
  var parts = [ATTESTATION_VERSION];
  EVIDENCE_FIELDS.forEach(function (f) {
    var v = rec[f];
    parts.push(f + '=' + (v == null ? '' : String(v)));
  });
  return parts.join('\n');
}

/* 信任判定：fail-closed。無 verifyFn 且不在 backendEvidenceIds 內，
   即使欄位齊全、附了看似簽章的字串，也不信任。 */
function classifyTrust(rec, opts) {
  opts = opts || {};
  if (!isObj(rec)) return { trust: 'manual', reasons: ['紀錄不存在'] };
  var reasons = [];
  var att = isObj(rec.attestation) ? rec.attestation : null;
  if (att && att.alg === 'HMAC-SHA256' && str(att.sig) &&
      att.issuedBy === 'backend') {
    if (typeof opts.verifyFn === 'function') {
      var ok = false;
      try {
        ok = opts.verifyFn(canonicalEvidencePayload(rec), str(att.sig),
          str(att.keyId)) === true;
      } catch (e) { ok = false; }
      if (ok) return { trust: 'backend', via: 'attestation', reasons: [] };
      return { trust: 'forged-suspect',
        reasons: ['attestation 簽章驗證失敗，疑似偽造'] };
    }
    reasons.push('附 attestation 但無後端驗證管道，前端不自行信任');
  } else if (att) {
    reasons.push('attestation 格式不完整或非後端簽發');
  }
  var ids = opts.backendEvidenceIds;
  var id = str(rec.evidenceId || rec.id);
  if (id && ids && typeof ids.has === 'function' && ids.has(id))
    return { trust: 'backend', via: 'backend-record', reasons: [] };
  if (rec.eligible === true || rec.approved === true ||
      rec.source === 'backend')
    return { trust: 'forged-suspect',
      reasons: reasons.concat(['客戶端自稱 eligible/approved/backend，' +
        '無後端簽章或後端紀錄佐證']) };
  return { trust: 'manual',
    reasons: reasons.concat(['僅客戶端紀錄（localStorage/手動 audit），' +
      '欄位完整也不構成證據']) };
}

/* 複審可否作為送批准/LIVE 依據：可信 + 綁目前正文 hash + 欄位齊全。
   pass（≥85 且無 hardFail）與 eligible 分開回報，不混為一談。 */
function classifyReview(rec, draft, opts) {
  var t = classifyTrust(rec, opts);
  var reasons = t.reasons.slice();
  rec = isObj(rec) ? rec : {};
  if (!str(rec.runId)) reasons.push('缺 runId');
  if (!str(rec.rulesVersion)) reasons.push('缺 rulesVersion');
  if (rec.reviewerKind === 'independent-model' && !str(rec.model))
    reasons.push('模型複審缺 model');
  if (draft && str(rec.bodyHash) !== str(draft.bodyHash))
    reasons.push('bodyHash 與目前正文不符（改文後舊審查失效）');
  var score = Number(rec.score);
  var pass = isFinite(score) && score >= 85 && !str(rec.hardFail) &&
    !(Array.isArray(rec.defects) &&
      rec.defects.some(function (d) { return /^hardFail/.test(String(d)); }));
  var eligible = t.trust === 'backend' && reasons.length === 0;
  return { trust: t.trust, via: t.via || null, eligible: eligible,
    pass: pass, score: isFinite(score) ? score : null, reasons: reasons,
    audit: t.trust === 'forged-suspect'
      ? { action: 'evidence-forged-suspect', runId: str(rec.runId) || null,
          at: nowIso(opts && opts.at) } : null };
}

/* 製作人批准同理：打字輸入名字/勾選 approved 不是批准證據；
   須後端 attestation（decision=approved）或後端紀錄。 */
function classifyApproval(rec, opts) {
  var t = classifyTrust(rec, opts);
  var reasons = t.reasons.slice();
  rec = isObj(rec) ? rec : {};
  if (str(rec.decision) !== 'approved') reasons.push('decision 非 approved');
  if (!str(rec.specId) && !str(rec.draftId)) reasons.push('缺 specId/draftId');
  return { trust: t.trust, via: t.via || null,
    approved: t.trust === 'backend' && reasons.length === 0,
    reasons: reasons };
}

/* localStorage/匯入淨化：剝除一切自稱的信任欄位，降級為 manual 備忘，
   保留內容本身（不刪資產），回傳 audit 建議供呼叫端記錄。 */
function sanitizeImportedEvidence(records, opts) {
  var audit = [];
  var out = (Array.isArray(records) ? records : []).map(function (r) {
    if (!isObj(r)) return r;
    var c = Object.assign({}, r);
    var claimed = c.eligible === true || c.approved === true ||
      c.source === 'backend' || isObj(c.attestation);
    delete c.eligible; delete c.approved; delete c.attestation;
    if (c.source === 'backend') c.source = 'imported';
    c.manual = true; c.trust = 'manual';
    if (claimed) audit.push({ action: 'evidence-import-downgraded',
      id: str(c.evidenceId || c.id) || null, at: nowIso(opts && opts.at),
      detail: '匯入紀錄自稱可信，已降級 manual，須後端重新驗證' });
    return c;
  });
  return { records: out, audit: audit };
}

/* ---------- 免費額度 claim / lease / 冪等帳本 ----------
   store 介面：{ state, transact(mutator) }，transact 須原子執行 mutator
   並回傳其結果（本機共用物件模擬多程序；後端以 SQL RPC + row lock
   實作同一語意）。claim 先占額度再呼叫 provider：中斷不重複扣、
   重試同 idempotencyKey 回同一 claim、lease 過期可接手且舊 token
   不得 commit。429 = provider 限流熔斷至 resetAt，絕不付費繞過。 */
function createMemoryStore() {
  var state = { claims: {}, providerLimitedUntil: {}, seq: 0 };
  return { state: state,
    transact: function (fn) { return fn(state); } };
}
var NON_RETRYABLE = { 'credential-pending': 1, 'quota-exhausted': 1,
  'bad-request': 1, 'no-endpoint': 1, 'no-transport': 1,
  'review-quality': 1, 'unproven-generation': 1 };
function nextRetry(attempt, errorCode) {
  if (NON_RETRYABLE[errorCode]) return { retry: false, delayMs: 0,
    reason: errorCode + ' 不重試（停佇列/等憑證/等額度）' };
  if (attempt >= 3) return { retry: false, delayMs: 0,
    reason: '重試上限 3 次已達，停佇列告警' };
  return { retry: true, delayMs: Math.min(30000, 1000 * Math.pow(2, attempt)),
    reason: '指數退避重試（同 idempotencyKey，不重複扣額度）' };
}
function copyClaim(c) { return c ? Object.assign({}, c) : c; }
function createQuotaLedger(store, opts) {
  opts = opts || {};
  var limits = opts.dailyLimits || {}; /* provider -> 每日免費上限 */
  function dayOf(at) { return nowIso(at).slice(0, 10); }
  function claim(input) {
    input = input || {};
    var provider = str(input.provider), key = str(input.idempotencyKey);
    var owner = str(input.owner) || 'worker';
    if (!provider || !key) return { ok: false, code: 'bad-claim',
      reason: 'provider 與 idempotencyKey 必填' };
    var now = input.at ? new Date(input.at).getTime() : Date.now();
    var leaseMs = Number(input.leaseMs) > 0 ? Number(input.leaseMs) : 120000;
    return store.transact(function (s) {
      var existing = s.claims[key];
      if (existing && existing.status !== 'released') {
        if (existing.status === 'committed')
          return { ok: true, claim: copyClaim(existing), idempotent: true,
            reason: '已 commit，重試回同一結果不重複扣額度' };
        if (existing.leaseUntil > now && existing.owner !== owner)
          return { ok: false, code: 'lease-held', claim: copyClaim(existing),
            reason: 'lease 未過期，其他程序處理中' };
        /* lease 過期或同 owner 重試：接手，換 token 使舊 token 失效 */
        existing.owner = owner;
        existing.leaseUntil = now + leaseMs;
        existing.leaseToken = 'lt-' + (++s.seq) + '-' + now.toString(36);
        existing.attempts += 1;
        return { ok: true, claim: copyClaim(existing), resumed: true };
      }
      var limitedUntil = s.providerLimitedUntil[provider] || 0;
      if (limitedUntil > now) return { ok: false, code: 'quota-exhausted',
        reason: 'provider 限流熔斷中（429），停佇列等免費額度，不付費',
        retryAfter: new Date(limitedUntil).toISOString() };
      var limit = Number(limits[provider]);
      if (isFinite(limit) && limit >= 0) {
        var day = dayOf(input.at), used = 0;
        Object.keys(s.claims).forEach(function (k) {
          var c = s.claims[k];
          if (c.provider === provider && c.day === day &&
              c.status !== 'released') used += 1;
        });
        if (used >= limit) return { ok: false, code: 'quota-exhausted',
          reason: '今日免費額度已用完（' + used + '/' + limit +
            '），停佇列，不啟用付費' };
      }
      var c = { idempotencyKey: key, provider: provider, day: dayOf(input.at),
        owner: owner, status: 'claimed', attempts: 1,
        leaseToken: 'lt-' + (++s.seq) + '-' + now.toString(36),
        leaseUntil: now + leaseMs, createdAt: nowIso(input.at),
        resultRef: null, paidFallback: false };
      s.claims[key] = c;
      return { ok: true, claim: copyClaim(c) };
    });
  }
  function finish(key, leaseToken, status, resultRef) {
    return store.transact(function (s) {
      var c = s.claims[str(key)];
      if (!c) return { ok: false, code: 'unknown-claim' };
      if (c.status === 'committed')
        return { ok: true, claim: c, idempotent: true };
      if (c.leaseToken !== leaseToken)
        return { ok: false, code: 'stale-lease',
          reason: 'lease 已被接手，舊 token 不得寫入' };
      c.status = status; c.resultRef = resultRef || null;
      return { ok: true, claim: copyClaim(c) };
    });
  }
  return {
    claim: claim,
    commit: function (k, t, ref) { return finish(k, t, 'committed', ref); },
    release: function (k, t) { return finish(k, t, 'released', null); },
    markProviderLimited: function (provider, untilAt) {
      return store.transact(function (s) {
        s.providerLimitedUntil[str(provider)] =
          new Date(untilAt).getTime() || Date.now();
        return { ok: true, paidFallback: false };
      });
    },
    usage: function (provider, at) {
      var day = dayOf(at), used = 0;
      Object.keys(store.state.claims).forEach(function (k) {
        var c = store.state.claims[k];
        if (c.provider === provider && c.day === day &&
            c.status !== 'released') used += 1;
      });
      return { provider: provider, day: day, used: used,
        limit: isFinite(Number(limits[provider]))
          ? Number(limits[provider]) : null, paidFallback: false };
    }
  };
}

/* ---------- canon / 草稿永久保存、容量與 pin ----------
   pinned（canon/published/reviewed 或製作人 pin）永久保留、永不裁剪；
   未 pin 草稿超過容量時只「歸檔」（冷存/export），不硬刪；歸檔前須
   已有 export 紀錄，否則擋下。容量以版數+bytes 雙限，報告先行。 */
var PIN_KINDS = { canon: 1, published: 1, reviewed: 1 };
function isPinned(v) {
  return !!v && (v.pinned === true || !!PIN_KINDS[str(v.kind)]);
}
function planRetention(versions, policy) {
  policy = policy || {};
  var maxUnpinned = Number(policy.maxUnpinned) > 0
    ? Number(policy.maxUnpinned) : 30;
  var maxBytes = Number(policy.maxBytes) > 0
    ? Number(policy.maxBytes) : 20 * 1024 * 1024;
  var list = (Array.isArray(versions) ? versions : []).slice()
    .sort(function (a, b) { return String(b.at || '')
      .localeCompare(String(a.at || '')); }); /* 新到舊 */
  var keep = [], archive = [], blocked = [], bytes = 0, unpinnedKept = 0;
  list.forEach(function (v) {
    var size = Number(v.bytes) || String(v.body || '').length * 2;
    if (isPinned(v)) { keep.push(v); bytes += size; return; }
    if (unpinnedKept < maxUnpinned && bytes + size <= maxBytes) {
      keep.push(v); bytes += size; unpinnedKept += 1; return;
    }
    if (!v.exportedAt) { blocked.push({ version: v,
      reason: '未 export 備份，不得歸檔（永久保存策略：先備份後歸檔）' });
      keep.push(v); bytes += size; return; }
    archive.push(v);
  });
  return { keep: keep, archive: archive, blocked: blocked,
    pinnedCount: keep.filter(isPinned).length,
    keptBytes: bytes, maxBytes: maxBytes, maxUnpinned: maxUnpinned,
    overCapacity: bytes > maxBytes,
    note: 'archive 為冷存歸檔非刪除；pinned 永不裁剪；' +
      '超容量先報告製作人，不自行刪草稿' };
}

/* ---------- 年度活動 LIVE 自主閘門（ABCD 授權） ----------
   A 日常、B 年度/節慶（須已批准規格）：閘門全過即自主 LIVE，
   不逐項人工批准。C 重大：須可信製作人批准。D 付費/經濟/權限：
   本閘門永遠擋。內容/審查/資產/解鎖/獎勵五閘門缺一不可，
   審查與規格批准都必須是可信證據（見 classifyTrust）。 */
function evaluateLiveGate(input, opts) {
  input = input || {}; opts = opts || {};
  var tier = str(input.tier || 'C').toUpperCase();
  var missing = [];
  if (tier === 'D') return { canLive: false, mode: 'blocked', tier: tier,
    missing: ['D 級（付費/商業/經濟/權限/正式服）無自主入口，' +
      '須製作人明確批准另行處理'] };
  var content = isObj(input.content) ? input.content : {};
  ['story', 'interaction', 'task', 'collection', 'reward'].forEach(
    function (slot) {
      if (!content[slot] || content[slot].status !== 'READY')
        missing.push('內容槽位未完成：' + slot);
    });
  var review = classifyReview(input.review, input.draft, opts);
  if (!review.eligible) missing.push('複審非可信證據：' +
    review.reasons.join('；'));
  else if (!review.pass) missing.push('複審未通過（<' +
    '85 或 hardFail），分數 ' + review.score);
  var assets = Array.isArray(input.assets) ? input.assets : [];
  if (!assets.length) missing.push('資產清單為空');
  assets.forEach(function (a) {
    if (!a || a.status !== 'READY') missing.push('資產未就緒：' +
      str(a && a.id));
    else if (a.license !== 'GREEN') missing.push('資產授權非 GREEN：' +
      str(a.id) + '（' + str(a.license) + '）');
  });
  var unlock = isObj(input.unlock) ? input.unlock : {};
  if (!str(unlock.rule) || unlock.backendVerifiable !== true)
    missing.push('解鎖規則缺失或不可後端驗證');
  var reward = isObj(input.reward) ? input.reward : {};
  if (!str(reward.idempotencyKey) ||
      reward.requiresBackendVerification !== true)
    missing.push('獎勵缺冪等鍵或未標後端驗證');
  var mode = 'autonomous';
  if (tier === 'B') {
    var spec = classifyApproval(input.approvedSpec, opts);
    if (!spec.approved) { mode = 'needs-producer';
      missing.push('B 級缺可信已批准規格，保守升級 C：' +
        spec.reasons.join('；')); }
  } else if (tier === 'C') {
    var appr = classifyApproval(input.approval, opts);
    mode = 'needs-producer';
    if (!appr.approved) missing.push('C 級缺可信製作人批准：' +
      appr.reasons.join('；'));
    else mode = 'producer-approved';
  } else if (tier !== 'A') {
    mode = 'needs-producer';
    missing.push('未知分級 ' + tier + '，保守以 C 處理');
  }
  return { canLive: missing.length === 0, mode: mode, tier: tier,
    missing: missing, review: review,
    note: 'A/B 閘門全過自主 LIVE 不逐項人工；未過只列缺項停佇列，' +
      '不假造證據、不繞閘' };
}

var api = { ATTESTATION_VERSION: ATTESTATION_VERSION,
  canonicalEvidencePayload: canonicalEvidencePayload,
  classifyTrust: classifyTrust, classifyReview: classifyReview,
  classifyApproval: classifyApproval,
  sanitizeImportedEvidence: sanitizeImportedEvidence,
  createMemoryStore: createMemoryStore,
  createQuotaLedger: createQuotaLedger, nextRetry: nextRetry,
  isPinned: isPinned, planRetention: planRetention,
  evaluateLiveGate: evaluateLiveGate };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraEvidenceTrust = api;
})(typeof window !== 'undefined' ? window : globalThis);
