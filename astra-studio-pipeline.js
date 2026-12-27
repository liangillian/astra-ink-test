/* ASTRA:INK Story Studio 管線層（test only, 2026-12-21 施工線 B/C）。
   在 astra-studio-core.js（草稿 DRAFT 閘門）之上補三個本機閉環：
   1) AI 自主營運佇列：brief -> 生成（注入式 generator，預設本機範本）
      -> core.ingestAiDraft 強制 DRAFT -> 自動檢查報告（不冒充複審分數）
      -> 人工自檢/獨立複審 -> 待批准佇列。AI 永遠不能自己送批准。
   2) 人工批准佇列 + 排程/回滾紀錄：批准綁定內容 hash，內容一改佇列
      項目即失效；批准只產生「本機排程/釋出清單紀錄」，不是 CANON、
      不是 PUBLISHED、不是部署；回滾是把本機釋出指標指回上一份清單，
      全程 append-only audit。正式發布仍須蓮批准後另行處理。
   3) 年度節慶/卡池/音樂供應：依年份產生供應槽（生日/週年/節慶），
      每槽含劇情/卡池/音樂/美術交付與前置里程碑、限定池重疊警告、
      就緒率與逾期判定；供應槽就緒不等于上線。
   純邏輯、node 可測、不連雲端、不呼叫付費 AI、不碰玩家存檔。 */
(function (global) {
'use strict';
var Core = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-studio-core.js')
  : global.AstraStudioCore;
if (!Core) throw new Error('astra-studio-core.js 必須先載入');

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function nowIso(at) {
  var d = at ? new Date(at) : new Date();
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}
var seq = 0;
function uid(prefix) {
  seq += 1;
  return prefix + '-' + Date.now().toString(36) + '-' + seq + '-' +
    Math.random().toString(36).slice(2, 6);
}

/* ---------------- store ---------------- */
function createStore() {
  return { jobs: [], queue: [], releases: [], audit: [], reviews: [] };
}
function audit(store, action, detail, at) {
  store.audit.push({ seq: store.audit.length + 1, action: action,
    detail: String(detail || ''), at: nowIso(at) });
  if (store.audit.length > 500) store.audit = store.audit.slice(-500);
}
/* 匯入外部 store 一律不信任：批准/排程/釋出紀錄若無對應 audit
   佐證就降級，避免夾帶 JSON 繞過人工批准。 */
function sanitizeStore(raw) {
  var s = createStore();
  if (!isObj(raw)) return s;
  var auditActions = {};
  if (Array.isArray(raw.audit)) {
    s.audit = raw.audit.filter(isObj).slice(-500).map(function (a, i) {
      auditActions[String(a.action || '')] = true;
      return { seq: i + 1, action: String(a.action || ''),
        detail: String(a.detail || ''), at: String(a.at || '') };
    });
  }
  if (Array.isArray(raw.jobs)) s.jobs = raw.jobs.filter(isObj).map(function (j) {
    var js = ['QUEUED', 'DONE', 'FAILED'].indexOf(j.status) >= 0 ? j.status : 'QUEUED';
    return { id: String(j.id || uid('job')), brief: String(j.brief || ''),
      kind: String(j.kind || 'story'), status: js,
      attempts: Math.min(3, Math.max(0, parseInt(j.attempts, 10) || 0)),
      draftId: js === 'DONE' ? (j.draftId || null) : null,
      autoCheck: isObj(j.autoCheck) ? j.autoCheck : null,
      error: j.error ? String(j.error) : null,
      createdAt: String(j.createdAt || '') };
  });
  if (Array.isArray(raw.queue)) s.queue = raw.queue.filter(isObj).map(function (q) {
    var st = String(q.status || 'PENDING');
    if ((st === 'APPROVED' || st === 'SCHEDULED') && !auditActions['approve'])
      st = 'PENDING';
    if (['PENDING', 'APPROVED', 'SCHEDULED', 'REJECTED', 'STALE'].indexOf(st) < 0)
      st = 'PENDING';
    return { id: String(q.id || uid('q')), draftId: String(q.draftId || ''),
      hash: String(q.hash || ''), version: Math.max(1, parseInt(q.version, 10) || 1),
      status: st, decidedBy: st === 'PENDING' ? null : (q.decidedBy || null),
      reason: String(q.reason || ''), scheduledFor: q.scheduledFor || null,
      createdAt: String(q.createdAt || '') };
  });
  if (Array.isArray(raw.reviews)) s.reviews = raw.reviews.filter(isObj).map(function (r) {
    var n = Number(r.score);
    return { id: String(r.id || uid('rev')), draftId: String(r.draftId || ''),
      hash: String(r.hash || ''), reviewer: String(r.reviewer || ''),
      score: (isFinite(n) && n >= 0 && n <= 100) ? n : null,
      note: String(r.note || ''), at: String(r.at || '') };
  });
  if (Array.isArray(raw.releases) && auditActions['release-local']) {
    s.releases = raw.releases.filter(isObj).map(function (r) {
      return { id: String(r.id || uid('rel')), queueId: String(r.queueId || ''),
        draftId: String(r.draftId || ''), hash: String(r.hash || ''),
        version: Math.max(1, parseInt(r.version, 10) || 1),
        scheduledFor: r.scheduledFor || null, releasedAt: String(r.releasedAt || ''),
        rolledBack: !!r.rolledBack };
    });
  }
  return s;
}

/* ---------------- 1) AI 自主佇列 ---------------- */
function enqueueJob(store, brief, kind, at) {
  if (!String(brief || '').trim()) return { ok: false, reason: 'brief 是空的' };
  var job = { id: uid('job'), brief: String(brief), kind: String(kind || 'story'),
    status: 'QUEUED', attempts: 0, draftId: null, autoCheck: null,
    error: null, createdAt: nowIso(at) };
  store.jobs.push(job);
  audit(store, 'job-enqueue', job.id + ' ' + job.kind, at);
  return { ok: true, job: job };
}
/* 預設 generator：本機範本組裝，明確標示不是 AI 生成、不冒充。 */
function localTemplateGenerator(job) {
  return { title: '（草稿）' + job.brief.slice(0, 24), chapterUid: '',
    origin: 'simulation', simulation: true,
    body: '（本機範本骨架，待寫）\n主題：' + job.brief +
      '\n（開場敘述待寫）（台詞待寫）（選項待寫，讀完段落後才出現）' };
}
/* 自動檢查：只回報問題清單，不給分、不代替獨立複審。 */
function autoCheck(body) {
  var text = String(body || ''), issues = [];
  if (!Core.wordCount(text)) issues.push('正文是空的');
  if (/待寫|待補|TODO|XXX/.test(text)) issues.push('仍有待寫/待補標記');
  if (/CANON_APPROVED|PUBLISHED|PENDING_PRODUCER|selfScore|geminiScore/.test(text))
    issues.push('正文混入內部狀態/分數標記');
  if (Core.wordCount(text) > 0 && Core.wordCount(text) < 200)
    issues.push('字數偏短（<200），確認是否為完整場景');
  return { issues: issues, wordCount: Core.wordCount(text),
    hash: Core.hashBody(text), note: '自動檢查不給分，不代替獨立複審' };
}
/* 跑佇列：generator 可注入（未來接 AI 時在此注入，憑證不經聊天）。
   成功一律經 ingestAiDraft 強制 DRAFT；失敗記錄並可重試，上限 3 次。 */
function runJobs(store, drafts, generator, at) {
  var gen = typeof generator === 'function' ? generator : localTemplateGenerator;
  var done = 0, failed = 0;
  store.jobs.forEach(function (job) {
    if (job.status !== 'QUEUED') return;
    job.attempts += 1;
    try {
      var payload = gen(job);
      if (!isObj(payload) || !String(payload.body || '').trim())
        throw new Error('generator 回傳空正文');
      var draft = Core.ingestAiDraft(payload, at);
      drafts.unshift(draft);
      job.draftId = draft.id;
      job.generationMode = draft.generationMode;
      job.autoCheck = autoCheck(draft.body);
      job.status = 'DONE'; job.error = null; done += 1;
      audit(store, 'job-done', job.id + ' -> draft ' + draft.id +
        '（' + draft.generationMode + '，DRAFT，未自動發布）', at);
    } catch (e) {
      job.error = String(e && e.message || e);
      job.status = job.attempts >= 3 ? 'FAILED' : 'QUEUED';
      failed += 1;
      audit(store, 'job-error', job.id + ' ' + job.error, at);
    }
  });
  return { ok: true, done: done, failed: failed };
}

/* ---------------- 2) 獨立複審 + 批准佇列 + 排程/回滾 ---------------- */
/* 複審紀錄綁 hash；審查者不可是草稿作者標記（AI 草稿須具名真人/獨立模型名，
   且不得填 'ai'/'self' 這種自審標記）。分數未達 85 仍記錄，送批准時擋下。 */
/* meta: {runId, rulesVersion, provider, simulation}。真複審 eligible 須
   runId+rulesVersion 齊全且非模擬；手動謄錄分數標 manual-unverified，
   模擬複審標 simulation，兩者皆不得作為自主排程/發布依據。 */
function recordReview(store, draft, reviewer, score, note, at, meta) {
  meta = isObj(meta) ? meta : {};
  if (!isObj(draft)) return { ok: false, reason: '沒有草稿' };
  var who = String(reviewer || '').trim();
  if (!who || /^(ai|self|auto|system)$/i.test(who))
    return { ok: false, reason: '複審須具名且獨立，不能自審' };
  var n = Number(score);
  if (!isFinite(n) || n < 0 || n > 100)
    return { ok: false, reason: '複審分數須為 0–100 的實際分數' };
  var runId = String(meta.runId || '').trim() || null;
  var rulesVersion = String(meta.rulesVersion || '').trim() || null;
  var reviewMode = meta.simulation === true ? 'simulation'
    : (runId && rulesVersion ? 'real-review' : 'manual-unverified');
  var rev = { id: uid('rev'), draftId: draft.id, hash: Core.hashBody(draft.body),
    reviewer: who, score: n, note: String(note || ''), at: nowIso(at),
    runId: runId, rulesVersion: rulesVersion,
    provider: String(meta.provider || '') || null,
    reviewMode: reviewMode, manual: reviewMode !== 'real-review',
    eligible: reviewMode === 'real-review' };
  store.reviews.push(rev);
  audit(store, 'review', draft.id + ' by ' + who + ' score ' + n +
    ' hash ' + rev.hash + ' mode=' + reviewMode, at);
  return { ok: true, review: rev };
}
function latestReview(store, draft) {
  var hash = Core.hashBody(draft.body), found = null;
  store.reviews.forEach(function (r) {
    if (r.draftId === draft.id && r.hash === hash) found = r;
  });
  return found;
}
/* 可作自主排程/發布依據的真複審：eligible＋runId＋rulesVersion＋綁目前 hash。 */
function latestEligibleReview(store, draft) {
  var hash = Core.hashBody(draft.body), found = null;
  (store.reviews || []).forEach(function (r) {
    if (r.draftId === draft.id && r.hash === hash &&
        r.eligible === true && r.runId && r.rulesVersion &&
        r.reviewMode === 'real-review') found = r;
  });
  return found;
}
/* 送待批准：走 core 狀態機（自檢全勾+自檢>=85），複審分數只認
   綁目前 hash 的獨立複審紀錄；內容改過舊複審自動失效。 */
function submitForApproval(store, draft, selfScore, at, opts) {
  opts = isObj(opts) ? opts : {};
  var rev = isObj(draft)
    ? (opts.requireEligibleReview ? latestEligibleReview(store, draft)
       : latestReview(store, draft)) : null;
  if (opts.requireEligibleReview && !rev)
    return { ok: false, reason: '無真複審證據（runId/rulesVersion），' +
      '手動/模擬分數不跳審，不能送待批准' };
  if (!rev) return { ok: false,
    reason: '沒有綁目前內容的獨立複審紀錄（內容改過須重審），不能送待批准' };
  if (draft.status !== 'SELF_CHECKED') {
    var pre = Core.transition(draft, 'SELF_CHECKED', {}, at);
    if (!pre.ok) return pre;
  }
  var r = Core.transition(draft, 'PENDING_PRODUCER',
    { selfScore: selfScore, geminiScore: rev.score }, at);
  if (!r.ok) return r;
  Core.snapshotVersion(draft, at);
  var q = { id: uid('q'), draftId: draft.id, hash: Core.hashBody(draft.body),
    version: draft.version, status: 'PENDING', decidedBy: null, reason: '',
    scheduledFor: null, createdAt: nowIso(at),
    reviewMode: rev.reviewMode || 'manual-unverified',
    generationMode: draft.generationMode ||
      Core.classifyProvenance(draft) };
  store.queue.push(q);
  audit(store, 'queue-submit', q.id + ' draft ' + draft.id + ' v' + q.version, at);
  return { ok: true, queue: q };
}
function findQueue(store, queueId) {
  var f = null;
  store.queue.forEach(function (q) { if (q.id === queueId) f = q; });
  return f;
}
function findDraft(drafts, id) {
  var f = null;
  (drafts || []).forEach(function (d) { if (d.id === id) f = d; });
  return f;
}
/* 人工批准/退回。批准前重驗 hash：送審後內容被改 -> STALE 擋下。
   批准只進本機排程，不改草稿為 CANON/PUBLISHED（core 無此狀態）。 */
function decide(store, drafts, queueId, approve, decidedBy, reason, scheduledFor, at) {
  var q = findQueue(store, queueId);
  if (!q) return { ok: false, reason: '找不到佇列項目' };
  if (q.status !== 'PENDING') return { ok: false, reason: '此項目已處理（' + q.status + '）' };
  var who = String(decidedBy || '').trim();
  if (!who || /^(ai|self|auto|system)$/i.test(who))
    return { ok: false, reason: '批准/退回須具名人工決定，AI 不能自己批准' };
  var draft = findDraft(drafts, q.draftId);
  if (!draft) return { ok: false, reason: '找不到對應草稿' };
  if (Core.hashBody(draft.body) !== q.hash) {
    q.status = 'STALE';
    audit(store, 'queue-stale', q.id + ' 內容已變更，佇列失效', at);
    return { ok: false, reason: '送審後內容已變更，佇列失效，須重新複審送審' };
  }
  q.decidedBy = who; q.reason = String(reason || '');
  if (!approve) {
    q.status = 'REJECTED';
    Core.transition(draft, 'RETURNED_FOR_REVISION', {}, at);
    audit(store, 'reject', q.id + ' by ' + who + ' ' + q.reason, at);
    return { ok: true, queue: q };
  }
  if (scheduledFor && isNaN(new Date(scheduledFor).getTime()))
    return { ok: false, reason: '排程日期格式不對' };
  q.status = scheduledFor ? 'SCHEDULED' : 'APPROVED';
  q.scheduledFor = scheduledFor || null;
  audit(store, 'approve', q.id + ' by ' + who +
    (scheduledFor ? ' scheduled ' + scheduledFor : '') +
    '（本機批准紀錄，未發布、未部署）', at);
  return { ok: true, queue: q };
}
/* 本機釋出清單：只產生可核對的 manifest 紀錄（hash/版本/排程），
   不寫遊戲資料、不部署。回滾把最新一筆標 rolledBack，指標回上一筆。 */
function releaseLocal(store, queueId, at) {
  var q = findQueue(store, queueId);
  if (!q) return { ok: false, reason: '找不到佇列項目' };
  if (q.status !== 'APPROVED' && q.status !== 'SCHEDULED')
    return { ok: false, reason: '未批准不能釋出（' + q.status + '）' };
  var rel = { id: uid('rel'), queueId: q.id, draftId: q.draftId, hash: q.hash,
    version: q.version, scheduledFor: q.scheduledFor,
    releasedAt: nowIso(at), rolledBack: false };
  store.releases.push(rel);
  audit(store, 'release-local', rel.id + ' draft ' + q.draftId + ' v' + q.version +
    ' hash ' + q.hash + '（本機清單，未部署）', at);
  return { ok: true, release: rel };
}
function currentRelease(store) {
  for (var i = store.releases.length - 1; i >= 0; i--)
    if (!store.releases[i].rolledBack) return store.releases[i];
  return null;
}
function rollback(store, reason, at) {
  var cur = currentRelease(store);
  if (!cur) return { ok: false, reason: '沒有可回滾的本機釋出紀錄' };
  cur.rolledBack = true;
  var prev = currentRelease(store);
  audit(store, 'rollback', cur.id + ' -> ' + (prev ? prev.id : '（無）') +
    ' ' + String(reason || ''), at);
  return { ok: true, rolledBack: cur, current: prev };
}

/* ---------------- 3) 年度節慶/卡池/音樂供應 ---------------- */
/* 固定錨點：四人生日與出道週年為已定案公開設定；節慶為供應槽候選，
   主題/規模仍待蓮批准，槽存在不代表已排定上線。 */
var ANCHORS = [
  { key: 'newyear', month: 1, day: 1, name: '新年', scale: 'B', pool: 'rerun', music: 'existing' },
  { key: 'birthday-silas', month: 1, day: 17, name: '白予澈生日', scale: 'B', pool: 'birthday', music: 'existing' },
  { key: 'valentine', month: 2, day: 14, name: '情人節', scale: 'A', pool: 'limited', music: 'new-candidate' },
  { key: 'spring', month: 4, day: 1, name: '春季企劃', scale: 'B', pool: 'limited', music: 'existing' },
  { key: 'birthday-nova', month: 7, day: 18, name: '夏曜安生日', scale: 'B', pool: 'birthday', music: 'existing' },
  { key: 'summer', month: 7, day: 25, name: '夏日企劃', scale: 'S', pool: 'limited', music: 'new-candidate' },
  { key: 'anniversary', month: 8, day: 12, name: '出道週年', scale: 'S', pool: 'anniversary', music: 'new-candidate' },
  { key: 'birthday-noir', month: 9, day: 27, name: '沈律衡生日', scale: 'B', pool: 'birthday', music: 'existing' },
  { key: 'halloween', month: 10, day: 31, name: '萬聖節', scale: 'A', pool: 'limited', music: 'existing' },
  { key: 'birthday-viren', month: 11, day: 18, name: '陸燼生日', scale: 'B', pool: 'birthday', music: 'existing' },
  { key: 'yearend', month: 12, day: 24, name: '年末節慶', scale: 'S', pool: 'limited', music: 'new-candidate' }
];
var LEAD = [ /* 里程碑：距開放日天數 */
  { key: 'story', label: '劇情草稿完成', daysBefore: 60 },
  { key: 'review', label: '獨立複審>=85', daysBefore: 45 },
  { key: 'cards', label: '卡面美術就緒', daysBefore: 30 },
  { key: 'music', label: '音樂就緒/復刻確認', daysBefore: 30 },
  { key: 'test', label: '測試服驗收', daysBefore: 14 },
  { key: 'schedule', label: '排程與公告', daysBefore: 7 }
];
function isoDay(d) { return d.toISOString().slice(0, 10); }
function addDays(d, n) { var x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; }
/* assetStates: {slotKey:{story:'ready'|'pending',cards:...,music:...,art:...}}
   today 可注入以便測試。poolWindowDays 預設 14 天。 */
function buildAnnualSupply(year, assetStates, today, poolWindowDays) {
  var y = parseInt(year, 10);
  if (!(y >= 2026 && y <= 2100)) return { ok: false, reason: '年份不合理' };
  var now = today ? new Date(today) : new Date();
  var win = Math.max(1, parseInt(poolWindowDays, 10) || 14);
  var slots = ANCHORS.map(function (a) {
    var open = new Date(Date.UTC(y, a.month - 1, a.day));
    var close = addDays(open, win - 1);
    var st = (assetStates && assetStates[a.key]) || {};
    var deliverables = ['story', 'cards', 'music', 'art'].map(function (k) {
      return { key: k, status: st[k] === 'ready' ? 'ready' : 'pending' };
    });
    var readyCount = deliverables.filter(function (d) { return d.status === 'ready'; }).length;
    var milestones = LEAD.map(function (m) {
      var due = addDays(open, -m.daysBefore);
      var key = m.key === 'cards' ? 'cards' : m.key === 'music' ? 'music'
        : (m.key === 'story' || m.key === 'review') ? 'story' : null;
      var done = key ? st[key] === 'ready' : false;
      return { key: m.key, label: m.label, due: isoDay(due), done: done,
        overdue: !done && now.getTime() > due.getTime() && now.getTime() < open.getTime() };
    });
    return { key: a.key, name: a.name, scale: a.scale, pool: a.pool,
      musicKind: a.music, open: isoDay(open), close: isoDay(close),
      deliverables: deliverables,
      readiness: Math.round(readyCount / deliverables.length * 100),
      milestones: milestones,
      overdue: milestones.some(function (m) { return m.overdue; }),
      phase: now.getTime() < open.getTime() ? 'upcoming'
        : now.getTime() <= addDays(close, 1).getTime() - 1 ? 'open' : 'ended' };
  });
  /* 公平性警告：兩個限定/生日/週年池窗口重疊（常駐/復刻不計） */
  var warnings = [];
  for (var i = 0; i < slots.length; i++) for (var j = i + 1; j < slots.length; j++) {
    var A = slots[i], B = slots[j];
    if (A.pool === 'rerun' || B.pool === 'rerun') continue;
    if (A.open <= B.close && B.open <= A.close)
      warnings.push(A.name + ' 與 ' + B.name + ' 卡池窗口重疊，評估免費資源與錯開');
  }
  return { ok: true, year: y, slots: slots, warnings: warnings,
    note: '供應槽為候選排程，須蓮批准才排定；就緒率不代表已上線' };
}

var api = { createStore: createStore, sanitizeStore: sanitizeStore,
  enqueueJob: enqueueJob, runJobs: runJobs, autoCheck: autoCheck,
  localTemplateGenerator: localTemplateGenerator,
  recordReview: recordReview, latestReview: latestReview,
  latestEligibleReview: latestEligibleReview,
  submitForApproval: submitForApproval, decide: decide,
  releaseLocal: releaseLocal, rollback: rollback,
  currentRelease: currentRelease,
  buildAnnualSupply: buildAnnualSupply, ANCHORS: ANCHORS, LEAD: LEAD };
global.AstraStudioPipeline = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
