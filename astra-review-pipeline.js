/* ASTRA:INK 長篇分段複審 + 整篇一致性 + 自主營運失敗閘門
   （2026-12-21 B線安全收斂；本機邏輯，未部署、正式服不動、零付費、
   無劇透、不標驗收完成）。
   原則：
   - 長篇分段送審（每段 ≤ 上限、段間重疊保留前後文），但「各段合格
     ≠ 整篇通過」：必須另有整篇一致性審查（人物/時間線/伏筆/前後文/
     世界觀）且通過，聚合才 pass。
   - 每份複審證據綁內容 hash：段證據綁段 hash、整篇證據綁全文 hash；
     原文一改 hash 不符，舊結果自動失效。缺有效後端簽章（verifyFn
     驗證不過或未提供）不算已驗證 Gemini 複審，一律 manual。
   - Gemini 不可用時：可生成/整理/修正草稿，須複審的內容停在待複審，
     不得跳審發布/canon/LIVE；重試有退避，不無限重打燒額度。
   - 長期防重複/失真/串檔：全文 hash 去重 + 高相似警示；草稿帶
     namespace/worldline 標籤，跨檔引用未授權標籤即擋。
   - 製作人最高控制與一般遊玩分離：製作人預覽是純函式唯讀檢視，
     不寫進度、不解鎖；玩家檢視永遠不含未公開/未解鎖內容。
   本模組不呼叫任何模型；reviewer/hash/verify 皆注入，方便本機測試。 */
(function (global) {
'use strict';
function str(v) { return String(v == null ? '' : v); }
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/* ---------- 分段 ---------- */
var DEFAULT_SEGMENT_MAX = 12000; // 段上限（review 函式硬上限 30000，留 context 餘裕）
var DEFAULT_OVERLAP = 800;
function splitSegments(text, opts) {
  opts = opts || {};
  var max = Math.max(1000, opts.maxChars || DEFAULT_SEGMENT_MAX);
  var overlap = Math.min(Math.max(0, opts.overlapChars == null
    ? DEFAULT_OVERLAP : opts.overlapChars), Math.floor(max / 2));
  text = str(text);
  if (text.length <= max) {
    return [{ index: 0, start: 0, end: text.length, text: text }];
  }
  var segs = [], start = 0;
  while (start < text.length) {
    var end = Math.min(text.length, start + max);
    if (end < text.length) {
      // 優先在段落/句界切，避免切在句子中間
      var window = text.slice(start + Math.floor(max * 0.6), end);
      var cut = Math.max(window.lastIndexOf('\n\n'),
        window.lastIndexOf('。'), window.lastIndexOf('\n'));
      if (cut > 0) end = start + Math.floor(max * 0.6) + cut + 1;
    }
    segs.push({ index: segs.length, start: start, end: end,
      text: text.slice(start, end) });
    if (end >= text.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return segs;
}

/* ---------- 整篇一致性本機預檢（不取代 Gemini 整篇審）----------
   registry 由製作人/設定提供：人物名、禁用現實地名、伏筆開/收標記、
   時間標記順序、知情揭露順序。預檢抓硬錯誤，語意一致性仍送整篇審。 */
function consistencyPrecheck(text, registry) {
  text = str(text); registry = isObj(registry) ? registry : {};
  var issues = [];
  (registry.forbiddenTerms || []).forEach(function (t) {
    if (t && text.indexOf(t) >= 0)
      issues.push({ kind: 'world', detail: '出現禁用詞「' + t + '」' });
  });
  (registry.characterAliases || []).forEach(function (pair) {
    // pair: {canonical, forbidden:[...]} 用錯稱呼/舊名
    (pair.forbidden || []).forEach(function (f) {
      if (f && text.indexOf(f) >= 0)
        issues.push({ kind: 'character',
          detail: '「' + f + '」應為「' + pair.canonical + '」' });
    });
  });
  // 時間標記須依 registry.timelineOrder 順序出現（倒敘段以 flashback 豁免）
  var order = registry.timelineOrder || [];
  var lastPos = -1, lastMark = null;
  order.forEach(function (mark) {
    var pos = text.indexOf(mark);
    if (pos < 0) return;
    if (pos < lastPos && text.slice(Math.max(0, pos - 40), pos)
        .indexOf('倒敘') < 0 && text.slice(Math.max(0, pos - 40), pos)
        .indexOf('回憶') < 0) {
      issues.push({ kind: 'timeline',
        detail: '時間標記「' + mark + '」出現在「' + lastMark + '」之前' });
    }
    if (pos > lastPos) { lastPos = pos; lastMark = mark; }
  });
  // 伏筆：回收標記出現前必須先有埋設標記
  (registry.foreshadows || []).forEach(function (f) {
    var openPos = f.open ? text.indexOf(f.open) : -1;
    var closePos = f.close ? text.indexOf(f.close) : -1;
    if (closePos >= 0 && (openPos < 0 || openPos > closePos))
      issues.push({ kind: 'foreshadow',
        detail: '伏筆「' + (f.id || f.close) + '」未埋先收' });
  });
  // 知情揭露：揭露句出現前，角色不得已使用該資訊（registry 提供句式）
  (registry.knowledgeReveals || []).forEach(function (k) {
    var revealPos = k.reveal ? text.indexOf(k.reveal) : -1;
    (k.usesBeforeReveal || []).forEach(function (u) {
      var usePos = text.indexOf(u);
      if (usePos >= 0 && (revealPos < 0 || usePos < revealPos))
        issues.push({ kind: 'knowledge',
          detail: '知情「' + (k.topic || '') + '」揭露前已被使用' });
    });
  });
  return { ok: issues.length === 0, issues: issues };
}

/* ---------- 證據綁定與聚合 ----------
   hashFn(text)->hash 字串（後端證據為 sha256，呼叫端注入同一算法）。
   verifyFn(canonicalPayload, sig, keyId)->bool，由後端驗證管道注入；
   未注入或驗證不過，證據只算 manual，不得作為通過依據。 */
function evidenceValid(rec, expectedHash, opts) {
  opts = opts || {};
  if (!isObj(rec)) return { valid: false, reason: 'missing' };
  if (!str(rec.runId)) return { valid: false, reason: 'missing_run_id' };
  if (str(rec.bodyHash) !== str(expectedHash))
    return { valid: false, reason: 'stale_hash' }; // 原文已改，舊審失效
  var att = isObj(rec.attestation) ? rec.attestation : null;
  if (!att || att.alg !== 'HMAC-SHA256' || !str(att.sig) ||
      att.issuedBy !== 'backend')
    return { valid: false, reason: 'unsigned' };
  if (typeof opts.verifyFn !== 'function')
    return { valid: false, reason: 'unverified' };
  var ok = false;
  try {
    ok = opts.verifyFn(rec, str(att.sig), str(att.keyId)) === true;
  } catch (e) { ok = false; }
  return ok ? { valid: true } : { valid: false, reason: 'bad_signature' };
}
function recPass(rec) {
  var score = Number(rec && rec.score);
  return isFinite(score) && score >= 85 && !str(rec && rec.hardFail);
}
/* plan: splitSegments 結果；segmentReviews: 與段同序的證據陣列；
   wholeReview: 整篇一致性證據（綁全文 hash，scope 必須 'whole'）；
   precheck: consistencyPrecheck 結果（有硬錯誤整篇不通過）。 */
function aggregateReview(input) {
  input = isObj(input) ? input : {};
  var hashFn = input.hashFn;
  if (typeof hashFn !== 'function')
    return { pass: false, reasons: ['missing_hash_fn'] };
  var text = str(input.text);
  var segments = input.segments || splitSegments(text, input.segmentOpts);
  var reviews = input.segmentReviews || [];
  var reasons = [];
  segments.forEach(function (seg, i) {
    var rec = reviews[i];
    var v = evidenceValid(rec, hashFn(seg.text), input);
    if (!v.valid) {
      reasons.push('segment_' + i + '_' + v.reason);
    } else if (!recPass(rec)) {
      reasons.push('segment_' + i + '_below_bar');
    }
  });
  // 整篇審不可缺：各段合格不代表人物/時間線/伏筆/世界觀前後一致
  var whole = input.wholeReview;
  if (!isObj(whole) || whole.scope !== 'whole') {
    reasons.push('whole_review_missing');
  } else {
    var wv = evidenceValid(whole, hashFn(text), input);
    if (!wv.valid) reasons.push('whole_' + wv.reason);
    else if (!recPass(whole)) reasons.push('whole_below_bar');
  }
  if (input.precheck && !input.precheck.ok)
    reasons.push('precheck_failed');
  return { pass: reasons.length === 0, reasons: reasons,
    segmentCount: segments.length };
}

/* ---------- AI 自主營運：複審不可用時的失敗機制 ----------
   允許：generate/organize/fix 草稿、排入待複審佇列。
   禁止：publish/canon/live（須複審者不得跳審）。
   重試退避：30m→2h→8h→24h 上限，不無限重打燒免費額度。 */
var REVIEW_REQUIRED_ACTIONS = ['publish', 'canon', 'live', 'release'];
var DRAFT_ACTIONS = ['generate', 'organize', 'fix', 'queue_review'];
function autonomyGate(action, state) {
  state = isObj(state) ? state : {};
  if (DRAFT_ACTIONS.indexOf(action) >= 0)
    return { allowed: true, reason: 'draft_work_always_allowed' };
  if (REVIEW_REQUIRED_ACTIONS.indexOf(action) >= 0) {
    if (!state.reviewerAvailable)
      return { allowed: false, reason: 'reviewer_unavailable_no_skip',
        queue: 'pending_review' };
    if (!state.reviewPassed)
      return { allowed: false, reason: 'review_not_passed' };
    if (state.tier === 'C' && !state.producerApproved)
      return { allowed: false, reason: 'tier_c_needs_producer' };
    if (state.tier === 'D' && !state.producerApproved)
      return { allowed: false, reason: 'tier_d_needs_producer' };
    return { allowed: true, reason: 'reviewed' };
  }
  return { allowed: false, reason: 'unknown_action' };
}
function reviewRetryDelayMs(attempt) {
  var steps = [30 * 60e3, 2 * 3600e3, 8 * 3600e3, 24 * 3600e3];
  return steps[Math.min(Math.max(0, attempt | 0), steps.length - 1)];
}

/* ---------- 長期防重複 / 失真 / 串檔 ---------- */
function tokenSet(text) {
  var s = new Set();
  str(text).replace(/\s+/g, '').split('').forEach(function (c, i, a) {
    if (i + 1 < a.length) s.add(c + a[i + 1]); // 字元 bigram，中文適用
  });
  return s;
}
function similarity(a, b) {
  var A = tokenSet(a), B = tokenSet(b);
  if (!A.size || !B.size) return 0;
  var hit = 0;
  A.forEach(function (t) { if (B.has(t)) hit++; });
  return hit / Math.max(A.size, B.size);
}
/* drafts: [{id, hash, text, namespace, worldline}]；
   candidate 同形。回傳 {ok, issues[]}：hash 相同=重複擋下；
   相似度 ≥0.92 警示（疑似改寫重複/失真）；namespace/worldline
   與引用來源不一致=串檔擋下。 */
function contaminationCheck(candidate, drafts, opts) {
  opts = opts || {};
  var issues = [];
  (drafts || []).forEach(function (d) {
    if (!isObj(d) || d.id === candidate.id) return;
    if (candidate.hash && d.hash && candidate.hash === d.hash)
      issues.push({ kind: 'duplicate', withId: d.id });
    else if (candidate.text && d.text &&
        similarity(candidate.text, d.text) >= (opts.similarityBar || 0.92))
      issues.push({ kind: 'near_duplicate', withId: d.id });
  });
  (candidate.references || []).forEach(function (ref) {
    if (ref.namespace && candidate.namespace &&
        ref.namespace !== candidate.namespace)
      issues.push({ kind: 'cross_namespace', withId: ref.id || null });
    if (ref.worldline && candidate.worldline &&
        ref.worldline !== candidate.worldline && !ref.sharedCanon)
      issues.push({ kind: 'cross_worldline', withId: ref.id || null });
  });
  return { ok: issues.length === 0, issues: issues };
}

/* ---------- 製作人 / 玩家檢視分離（純函式，不寫任何狀態）----------
   items: [{id, published, unlockChapter, ...}]
   player: 只回已發布且已解鎖（progress 含 unlockChapter 或無門檻）。
   producer: 全回並標 _previewOnly；呼叫端不得把結果寫回進度——
   本函式不 mutate 輸入（回傳淺拷貝），預覽不構成解鎖。 */
function visibleItems(items, viewer, progress) {
  var done = new Set(progress || []);
  return (items || []).filter(function (it) {
    if (!isObj(it)) return false;
    if (viewer === 'producer') return true;
    if (!it.published) return false;
    if (it.unlockChapter && !done.has(it.unlockChapter)) return false;
    return true;
  }).map(function (it) {
    var copy = Object.assign({}, it);
    if (viewer === 'producer' &&
        (!it.published || (it.unlockChapter && !done.has(it.unlockChapter))))
      copy._previewOnly = true;
    return copy;
  });
}

var api = {
  splitSegments: splitSegments,
  consistencyPrecheck: consistencyPrecheck,
  evidenceValid: evidenceValid,
  aggregateReview: aggregateReview,
  autonomyGate: autonomyGate,
  reviewRetryDelayMs: reviewRetryDelayMs,
  similarity: similarity,
  contaminationCheck: contaminationCheck,
  visibleItems: visibleItems,
  DEFAULT_SEGMENT_MAX: DEFAULT_SEGMENT_MAX,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraReviewPipeline = api;
})(typeof window !== 'undefined' ? window : globalThis);
