/* ASTRA:INK AI 自主營運授權分級 + 閉環執行器（test only, 2026-12-21 任務C施工線1）。
   在 astra-studio-core.js（草稿 DRAFT 閘門）與 astra-studio-pipeline.js
   （佇列/獨立複審/批准佇列/本機釋出清單）之上，補授權分級與閉環：
   需求判定 -> 創作任務 -> 生成（注入 generator）-> DRAFT 入庫 ->
   自檢（autoCheck + 注入 selfCheck）-> 獨立複審（注入 reviewer）->
   退回自動修正（注入 fixer）重審 -> 分級路由 -> 監控紀錄。
   邊界（誠實限制）：
   - 純本機邏輯、node 可測；真模型未接，generator/reviewer/fixer 皆注入。
   - 無 generator 或免費額度耗盡時停在 QUEUED 並告警，絕不啟用付費 API、
     絕不以本機範本假造生成、絕不假造自檢/複審分數或繞過閘門。
   - A/B 級「自動排程」只寫入本機 test release manifest
     （environment: test-only-not-production），不是正式服發布、
     不是 CANON/PUBLISHED、不部署、不碰玩家存檔。
   - C 級進待製作人批准佇列（無劇透批准由製作人另行 decide）；
     D 級直接擋下，須明確批准，本模組不提供 D 級自主入口。
   - 製作人可暫停/恢復、撤回已排程、縮小授權範圍、否決佇列項目，
     全部寫 audit；C/D 不可被調成自主。 */
(function (global) {
'use strict';
var Core = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-studio-core.js') : global.AstraStudioCore;
var Pipeline = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-studio-pipeline.js') : global.AstraStudioPipeline;
var Consistency = null;
try {
  Consistency = (typeof module !== 'undefined' && module.exports)
    ? require('./astra-studio-consistency.js')
    : global.AstraStudioConsistency;
} catch (ignore) { Consistency = null; }
if (!Core) throw new Error('astra-studio-core.js 必須先載入');
if (!Pipeline) throw new Error('astra-studio-pipeline.js 必須先載入');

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
function audit(store, action, detail, at) {
  if (!Array.isArray(store.audit)) store.audit = [];
  store.audit.push({ seq: store.audit.length + 1, action: action,
    detail: String(detail || ''), at: nowIso(at) });
  if (store.audit.length > 500) store.audit = store.audit.slice(-500);
}
function actorOk(by) {
  var who = String(by || '').trim();
  return !!who && !/^(ai|self|auto|system)$/i.test(who);
}

/* ---------------- 授權分級 A/B/C/D ----------------
   A 日常/群聊/粉絲貼文/產業新聞/普通邀約：可自主生成審查排程（測試清單）。
   B 常駐支線/年度活動/節慶/復刻：依已批准規格自主施工審查準備排程；
     無已批准規格（flags.approvedSpec !== true）保守升級 C。
   C 重大主線/核心戀愛/重大成長/正史變更：須製作人無劇透批准。
   D 付費/商業化/經濟/權限/正式服操作：須明確批准，本模組直接擋下。
   未知類型預設 C（保守）。flags 只能升級、不可降級：
   requestedTier/forceTier/autonomous 等降級宣稱一律忽略。 */
var TIER_RANK = { A: 1, B: 2, C: 3, D: 4 };
var KIND_TIER = {
  daily: 'A', daily_life: 'A', group_chat: 'A', fan_post: 'A',
  fan_community: 'A', industry_news: 'A', normal_invite: 'A',
  social_post: 'A', chat: 'A', announcement_draft: 'A',
  side_story: 'B', resident_side_story: 'B', annual_event: 'B',
  festival: 'B', seasonal_event: 'B', rerun: 'B',
  anniversary_event: 'B', birthday_event: 'B', recurring_event: 'B',
  main_story: 'C', core_romance: 'C', major_growth: 'C',
  canon_change: 'C', ending: 'C', major_story: 'C', romance: 'C',
  paid: 'D', paid_content: 'D', commercial: 'D', monetization: 'D',
  economy: 'D', gacha_economy: 'D', permission: 'D',
  production_ops: 'D', formal_release: 'D', pricing: 'D'
};
var FLAG_UPGRADE = [
  ['paid', 'D'], ['commercial', 'D'], ['monetization', 'D'],
  ['economy', 'D'], ['permission', 'D'], ['production', 'D'],
  ['formalServer', 'D'], ['formal_server', 'D'],
  ['canonChange', 'C'], ['canon_change', 'C'],
  ['romanceCore', 'C'], ['coreRomance', 'C'],
  ['majorGrowth', 'C'], ['majorStory', 'C'], ['endingChange', 'C'],
  ['limitedEvent', 'B'], ['annualEvent', 'B']
];
function classifyContent(kind, flags) {
  var k = String(kind || '').trim();
  var f = isObj(flags) ? flags : {};
  var reasons = [];
  var tier = KIND_TIER[k];
  if (!tier) {
    tier = 'C';
    reasons.push('未知類型「' + (k || '(空)') + '」保守預設 C');
  } else {
    reasons.push('類型 ' + k + ' 基礎分級 ' + tier);
  }
  FLAG_UPGRADE.forEach(function (pair) {
    if (f[pair[0]] && TIER_RANK[pair[1]] > TIER_RANK[tier]) {
      reasons.push('flag ' + pair[0] + ' 升級至 ' + pair[1]);
      tier = pair[1];
    }
  });
  if (tier === 'B' && f.approvedSpec !== true) {
    tier = 'C';
    reasons.push('B 級無已批准規格（approvedSpec!==true），保守升級 C');
  }
  /* 降級宣稱不採信：只記錄，不改變分級。 */
  ['requestedTier', 'forceTier'].forEach(function (key) {
    if (f[key] && TIER_RANK[String(f[key]).toUpperCase()] &&
        TIER_RANK[String(f[key]).toUpperCase()] < TIER_RANK[tier])
      reasons.push(key + '=' + f[key] + ' 為降級宣稱，已忽略（flags 不可降級）');
  });
  if (f.autonomous === true && (tier === 'C' || tier === 'D'))
    reasons.push('autonomous=true 不能把 ' + tier + ' 級改成自主，已忽略');
  return { kind: k, tier: tier,
    autonomous: tier === 'A' || tier === 'B',
    requiresProducer: tier === 'C',
    requiresExplicitApproval: tier === 'D',
    reasons: reasons };
}

/* ---------------- autonomy state（掛在 pipeline store 上） ---------------- */
function createAutonomyState(opts) {
  opts = opts || {};
  return {
    /* 製作人總開關＋緊急停止（2026-12-21 交付準備C）：三者獨立，
       總開關關/緊急停止/暫停任一成立都不跑新任務；緊急停止另擋排程
       與發布，但撤回/回滾/否決（安全動作）永遠可用。 */
    masterEnabled: opts.masterEnabled !== false,
    emergencyStop: { active: false, by: null, reason: '', at: null },
    paused: false, pausedBy: null, pauseReason: '',
    tierScope: { A: true, B: true, C: false, D: false },
    quota: { limit: (opts.quotaLimit === undefined ? null
      : Math.max(0, parseInt(opts.quotaLimit, 10) || 0)), used: 0 },
    alerts: [], runs: [], testReleases: []
  };
}
function ensureAutonomy(store, opts) {
  if (!isObj(store)) throw new Error('store 不存在');
  if (!Array.isArray(store.jobs)) store.jobs = [];
  if (!Array.isArray(store.queue)) store.queue = [];
  if (!Array.isArray(store.releases)) store.releases = [];
  if (!Array.isArray(store.reviews)) store.reviews = [];
  if (!Array.isArray(store.audit)) store.audit = [];
  if (!isObj(store.autonomy)) store.autonomy = createAutonomyState(opts);
  var a = store.autonomy;
  if (!isObj(a.tierScope)) a.tierScope = { A: true, B: true, C: false, D: false };
  a.tierScope.C = false; a.tierScope.D = false; /* C/D 永不自主，防夾帶 */
  if (!isObj(a.quota)) a.quota = { limit: null, used: 0 };
  if (!Array.isArray(a.alerts)) a.alerts = [];
  if (!Array.isArray(a.runs)) a.runs = [];
  if (!Array.isArray(a.testReleases)) a.testReleases = [];
  if (typeof a.masterEnabled !== 'boolean') a.masterEnabled = true;
  if (!isObj(a.emergencyStop))
    a.emergencyStop = { active: false, by: null, reason: '', at: null };
  /* 緊急停止 fail-closed：active 宣稱即使缺具名也保留，不被匯入清除。 */
  a.emergencyStop.active = a.emergencyStop.active === true;
  a.emergencyStop.by = a.emergencyStop.by
    ? String(a.emergencyStop.by) : null;
  a.emergencyStop.reason = String(a.emergencyStop.reason || '');
  if (opts && opts.quotaLimit !== undefined)
    a.quota.limit = Math.max(0, parseInt(opts.quotaLimit, 10) || 0);
  return a;
}
function raiseAlert(store, type, detail, at) {
  var a = ensureAutonomy(store);
  var alert = { id: uid('alert'), type: type, detail: String(detail || ''),
    at: nowIso(at), resolved: false };
  a.alerts.push(alert);
  audit(store, 'autonomy-alert', type + ' ' + alert.detail, at);
  return alert;
}
function listAlerts(store, includeResolved) {
  var a = ensureAutonomy(store);
  return a.alerts.filter(function (x) { return includeResolved || !x.resolved; });
}
function quotaStatus(store) {
  var a = ensureAutonomy(store);
  return { limit: a.quota.limit, used: a.quota.used,
    remaining: a.quota.limit === null ? null
      : Math.max(0, a.quota.limit - a.quota.used),
    exhausted: a.quota.limit !== null && a.quota.used >= a.quota.limit,
    paidFallback: false };
}

/* ---------------- 製作人控制（全部寫audit，須具名人工） ---------------- */
function pauseAutonomy(store, by, reason, at) {
  if (!actorOk(by)) return { ok: false, reason: '暫停須具名人工操作' };
  var a = ensureAutonomy(store);
  a.paused = true; a.pausedBy = String(by).trim();
  a.pauseReason = String(reason || '');
  audit(store, 'autonomy-pause', 'by ' + a.pausedBy + ' ' + a.pauseReason, at);
  return { ok: true, paused: true };
}
function resumeAutonomy(store, by, at) {
  if (!actorOk(by)) return { ok: false, reason: '恢復須具名人工操作' };
  var a = ensureAutonomy(store);
  a.paused = false; a.pausedBy = null; a.pauseReason = '';
  audit(store, 'autonomy-resume', 'by ' + String(by).trim(), at);
  return { ok: true, paused: false };
}
function autonomyGate(store) {
  var a = ensureAutonomy(store);
  if (a.emergencyStop.active)
    return { allowed: false, code: 'EMERGENCY_STOPPED',
      reason: '緊急停止中（by ' + (a.emergencyStop.by || '製作人') +
        (a.emergencyStop.reason ? '：' + a.emergencyStop.reason : '') +
        '），不生成/不排程/不發布；撤回與回滾仍可用' };
  if (!a.masterEnabled)
    return { allowed: false, code: 'DISABLED',
      reason: '製作人自動營運總開關已關閉' };
  if (a.paused)
    return { allowed: false, code: 'PAUSED',
      reason: '自主營運已暫停（by ' + (a.pausedBy || '') + '）' };
  return { allowed: true, code: 'OPEN', reason: '' };
}
function setMasterSwitch(store, enabled, by, at) {
  if (!actorOk(by)) return { ok: false, reason: '總開關須具名製作人操作' };
  var a = ensureAutonomy(store);
  a.masterEnabled = enabled === true;
  audit(store, 'autonomy-master-switch',
    'by ' + String(by).trim() + ' masterEnabled=' + a.masterEnabled, at);
  return { ok: true, masterEnabled: a.masterEnabled };
}
function emergencyStopAutonomy(store, by, reason, at) {
  if (!actorOk(by)) return { ok: false, reason: '緊急停止須具名製作人操作' };
  if (!String(reason || '').trim())
    return { ok: false, reason: '緊急停止須填原因（audit 留痕）' };
  var a = ensureAutonomy(store);
  a.emergencyStop = { active: true, by: String(by).trim(),
    reason: String(reason).trim(), at: nowIso(at) };
  audit(store, 'autonomy-emergency-stop',
    'by ' + a.emergencyStop.by + ' ' + a.emergencyStop.reason, at);
  raiseAlert(store, 'emergency-stop', a.emergencyStop.reason, at);
  return { ok: true, emergencyStop: Object.assign({}, a.emergencyStop) };
}
/* 解除緊急停止不自動恢復總開關/暫停：三道開關各自具名操作。 */
function clearEmergencyStop(store, by, reason, at) {
  if (!actorOk(by)) return { ok: false, reason: '解除緊急停止須具名製作人操作' };
  var a = ensureAutonomy(store);
  if (!a.emergencyStop.active)
    return { ok: false, reason: '目前不在緊急停止狀態' };
  a.emergencyStop = { active: false, by: null, reason: '', at: null };
  audit(store, 'autonomy-emergency-clear',
    'by ' + String(by).trim() + ' ' + String(reason || '') +
    '（總開關/暫停狀態不變）', at);
  return { ok: true, gate: autonomyGate(store) };
}
/* 狀態匯出/還原：trustedLocal（本機 localStorage）保留開關與紀錄；
   外部匯入 fail-closed——緊急停止/暫停/總開關關閉保留，宣稱開啟不採信
   （強制關閉待製作人具名開啟），測試排程一律撤回降級。 */
function exportAutonomyState(store) {
  var a = ensureAutonomy(store);
  return JSON.parse(JSON.stringify(a));
}
function restoreAutonomyState(store, raw, opts) {
  opts = opts || {};
  var a = ensureAutonomy(store);
  if (!isObj(raw)) return { ok: false, reason: '無可還原的 autonomy 狀態' };
  var trusted = opts.trustedLocal === true;
  a.emergencyStop = {
    active: raw.emergencyStop && raw.emergencyStop.active === true,
    by: raw.emergencyStop && raw.emergencyStop.by
      ? String(raw.emergencyStop.by) : null,
    reason: String(raw.emergencyStop && raw.emergencyStop.reason || ''),
    at: raw.emergencyStop && raw.emergencyStop.at || null };
  a.paused = trusted ? raw.paused === true : true;
  a.pausedBy = raw.pausedBy ? String(raw.pausedBy) : null;
  a.pauseReason = String(raw.pauseReason || '');
  a.masterEnabled = trusted ? raw.masterEnabled !== false : false;
  if (isObj(raw.tierScope)) {
    a.tierScope.A = raw.tierScope.A === true;
    a.tierScope.B = raw.tierScope.B === true;
  }
  a.tierScope.C = false; a.tierScope.D = false;
  if (isObj(raw.quota)) {
    a.quota.limit = raw.quota.limit === null || raw.quota.limit === undefined
      ? null : Math.max(0, parseInt(raw.quota.limit, 10) || 0);
    a.quota.used = Math.max(0, parseInt(raw.quota.used, 10) || 0);
  }
  a.alerts = Array.isArray(raw.alerts) ? raw.alerts.filter(isObj) : [];
  a.runs = Array.isArray(raw.runs) ? raw.runs.filter(isObj) : [];
  a.testReleases = (Array.isArray(raw.testReleases)
    ? raw.testReleases.filter(isObj) : []).map(function (r) {
      return trusted ? r : Object.assign({}, r, { status: 'REVOKED',
        revokedBy: 'import-guard',
        revokeReason: '外部匯入排程不採信，降級撤回' });
    });
  audit(store, 'autonomy-restore',
    (trusted ? '本機狀態還原' : '外部匯入 fail-closed 還原') +
    ' emergency=' + a.emergencyStop.active +
    ' master=' + a.masterEnabled + ' paused=' + a.paused, opts.at);
  return { ok: true, gate: autonomyGate(store) };
}
function adjustTierScope(store, scope, by, at) {
  if (!actorOk(by)) return { ok: false, reason: '調整授權範圍須具名人工操作' };
  if (!isObj(scope)) return { ok: false, reason: 'scope 須為物件' };
  if (scope.C === true || scope.D === true)
    return { ok: false,
      reason: 'C/D 不可被調成自主（C 須製作人批准、D 須明確批准）' };
  var a = ensureAutonomy(store);
  ['A', 'B'].forEach(function (t) {
    if (scope[t] !== undefined) a.tierScope[t] = scope[t] === true;
  });
  a.tierScope.C = false; a.tierScope.D = false;
  audit(store, 'autonomy-tier-scope',
    'by ' + String(by).trim() + ' scope=' + JSON.stringify(a.tierScope), at);
  return { ok: true, tierScope: Object.assign({}, a.tierScope) };
}
function setQuota(store, limit, by, at) {
  if (!actorOk(by)) return { ok: false, reason: '設定額度須具名人工操作' };
  var a = ensureAutonomy(store);
  a.quota.limit = limit === null ? null
    : Math.max(0, parseInt(limit, 10) || 0);
  audit(store, 'autonomy-quota',
    'by ' + String(by).trim() + ' limit=' + a.quota.limit +
    ' used=' + a.quota.used + '（耗盡停+告警，不啟用付費）', at);
  return { ok: true, quota: quotaStatus(store) };
}
function findTestRelease(store, releaseId) {
  var a = ensureAutonomy(store), found = null;
  a.testReleases.forEach(function (r) { if (r.id === releaseId) found = r; });
  return found;
}
function revokeRelease(store, releaseId, by, reason, at) {
  if (!actorOk(by)) return { ok: false, reason: '撤回須具名人工操作' };
  var rel = findTestRelease(store, releaseId);
  if (!rel) return { ok: false, reason: '找不到測試排程/釋出紀錄' };
  if (rel.status === 'REVOKED') return { ok: false, reason: '此紀錄已撤回' };
  rel.status = 'REVOKED';
  rel.revokedBy = String(by).trim();
  rel.revokeReason = String(reason || '');
  rel.revokedAt = nowIso(at);
  audit(store, 'autonomy-revoke-release',
    rel.id + ' draft ' + rel.draftId + ' by ' + rel.revokedBy +
    ' ' + rel.revokeReason + '（本機測試清單撤回，未部署）', at);
  return { ok: true, release: rel };
}
/* 回滾：撤回最新一筆仍有效的測試排程，指標回到上一筆有效紀錄。 */
function rollbackTestRelease(store, by, reason, at) {
  if (!actorOk(by)) return { ok: false, reason: '回滾須具名人工操作' };
  var a = ensureAutonomy(store), cur = null;
  for (var i = a.testReleases.length - 1; i >= 0; i--)
    if (a.testReleases[i].status !== 'REVOKED') { cur = a.testReleases[i]; break; }
  if (!cur) return { ok: false, reason: '沒有可回滾的測試排程紀錄' };
  var r = revokeRelease(store, cur.id, by, reason || 'rollback', at);
  if (!r.ok) return r;
  var prev = null;
  for (var j = a.testReleases.length - 1; j >= 0; j--)
    if (a.testReleases[j].status !== 'REVOKED') { prev = a.testReleases[j]; break; }
  audit(store, 'autonomy-rollback-test',
    cur.id + ' -> ' + (prev ? prev.id : '（無）'), at);
  return { ok: true, rolledBack: cur, current: prev };
}
function vetoQueueItem(store, drafts, queueId, by, reason, at) {
  if (!actorOk(by)) return { ok: false, reason: '否決須具名人工操作' };
  var r = Pipeline.decide(store, drafts, queueId, false, by,
    reason || '製作人否決', null, at);
  if (r.ok) audit(store, 'autonomy-veto-queue',
    queueId + ' by ' + String(by).trim() + ' ' + String(reason || ''), at);
  return r;
}

/* ---------------- 庫存盤點 ---------------- */
function countBy(list, key) {
  var out = {};
  (list || []).forEach(function (x) {
    var k = String(x && x[key] || '(none)');
    out[k] = (out[k] || 0) + 1;
  });
  return out;
}
function inventory(store, drafts) {
  var a = ensureAutonomy(store);
  return {
    draftsByStatus: countBy(drafts, 'status'),
    jobsByStatus: countBy(store.jobs, 'status'),
    queueByStatus: countBy(store.queue, 'status'),
    testReleasesByStatus: countBy(a.testReleases, 'status'),
    runsByOutcome: countBy(a.runs, 'outcome'),
    quota: quotaStatus(store),
    unresolvedAlerts: listAlerts(store).length,
    paused: a.paused,
    masterEnabled: a.masterEnabled,
    emergencyStop: Object.assign({}, a.emergencyStop),
    gate: autonomyGate(store).code,
    draftsByProvenance: countBy((drafts || []).map(function (d) {
      return { mode: d.generationMode || Core.classifyProvenance(d) };
    }), 'mode'),
    tierScope: Object.assign({}, a.tierScope)
  };
}

/* ---------------- 測試排程閘門（未授權發布擋下） ----------------
   只有 A/B、授權範圍開啟、自檢>=85、綁目前 hash 的獨立複審>=85、
   非重複內容，才能寫入本機 test release manifest。 */
function duplicateHash(store, drafts, hash, excludeDraftId) {
  var dup = null;
  (drafts || []).forEach(function (d) {
    if (d.id !== excludeDraftId && Core.hashBody(d.body) === hash)
      dup = { source: 'draft', id: d.id };
  });
  if (!dup) ensureAutonomy(store).testReleases.forEach(function (r) {
    if (r.status !== 'REVOKED' && r.hash === hash && r.draftId !== excludeDraftId)
      dup = { source: 'testRelease', id: r.id };
  });
  if (!dup) (store.releases || []).forEach(function (r) {
    if (!r.rolledBack && r.hash === hash && r.draftId !== excludeDraftId)
      dup = { source: 'release', id: r.id };
  });
  return dup;
}
function scheduleTestRelease(store, drafts, draft, tier, scheduledFor, at) {
  var a = ensureAutonomy(store);
  if (tier !== 'A' && tier !== 'B')
    return { ok: false, reason: tier + ' 級不可自主排程（未授權發布擋下）' };
  var gate = autonomyGate(store);
  if (!gate.allowed) return { ok: false, reason: gate.reason };
  if (!a.tierScope[tier])
    return { ok: false, reason: tier + ' 級授權範圍已關閉，不可自主排程' };
  if (!isObj(draft) || !Core.wordCount(draft.body))
    return { ok: false, reason: '沒有可排程的草稿正文' };
  if (draft.selfScore === null || draft.selfScore === undefined ||
      Number(draft.selfScore) < Core.SCORE_MIN)
    return { ok: false, reason: '自檢分數未達 ' + Core.SCORE_MIN + '，不可排程' };
  var mode = draft.generationMode || Core.classifyProvenance(draft);
  if (mode !== 'real-ai')
    return { ok: false, reason: '草稿來源為 ' + mode +
      '（模擬/未驗證），非真生成不可排程' };
  var rev = Pipeline.latestEligibleReview
    ? Pipeline.latestEligibleReview(store, draft)
    : Pipeline.latestReview(store, draft);
  if (!rev || rev.score < Core.SCORE_MIN)
    return { ok: false,
      reason: '沒有綁目前內容、具 runId/rulesVersion 且 >=85 的真複審，' +
        '不可排程（手動/模擬分數不跳審）' };
  var hash = Core.hashBody(draft.body);
  var dup = duplicateHash(store, drafts, hash, draft.id);
  if (dup) return { ok: false,
    reason: '內容 hash 與既有 ' + dup.source + ' ' + dup.id + ' 重複，擋下' };
  if (scheduledFor && isNaN(new Date(scheduledFor).getTime()))
    return { ok: false, reason: '排程日期格式不對' };
  Core.snapshotVersion(draft, at);
  var rel = { id: uid('trel'), draftId: draft.id, hash: hash,
    version: draft.version, tier: tier,
    status: 'SCHEDULED_TEST_ONLY',
    environment: 'test-only-not-production',
    scheduledFor: scheduledFor || null, createdAt: nowIso(at),
    generationMode: mode, reviewMode: rev.reviewMode || 'real-review',
    generationRunId: draft.runId || null, reviewRunId: rev.runId || null,
    note: '本機/test release manifest，非正式服發布、未部署' };
  a.testReleases.push(rel);
  audit(store, 'autonomy-schedule-test',
    rel.id + ' tier ' + tier + ' draft ' + draft.id + ' v' + rel.version +
    ' hash ' + hash + '（測試清單，非正式服）', at);
  return { ok: true, release: rel };
}

/* ---------------- 閉環執行器 ---------------- */
var TERMINAL = ['TEST_SCHEDULED', 'AWAITING_PRODUCER',
  'BLOCKED_REQUIRES_EXPLICIT_APPROVAL', 'DUPLICATE_BLOCKED',
  'FAILED', 'INVALID', 'SIMULATION_COMPLETE',
  'BLOCKED_UNVERIFIED_PROVENANCE'];
var PROVIDER_BLOCK_CODES = ['credential-pending', 'quota-exhausted',
  'unproven-generation', 'no-endpoint', 'no-transport'];
function findRun(a, key) {
  var found = null;
  a.runs.forEach(function (r) { if (r.idempotencyKey === key) found = r; });
  return found;
}
function findDraft(drafts, id) {
  var found = null;
  (drafts || []).forEach(function (d) { if (d.id === id) found = d; });
  return found;
}
function findJob(store, id) {
  var found = null;
  store.jobs.forEach(function (j) { if (j.id === id) found = j; });
  return found;
}
function runClosedLoop(store, drafts, jobSpec, deps) {
  deps = isObj(deps) ? deps : {};
  jobSpec = isObj(jobSpec) ? jobSpec : {};
  var at = deps.at || jobSpec.at;
  var a = ensureAutonomy(store,
    deps.quotaLimit !== undefined ? { quotaLimit: deps.quotaLimit } : null);
  if (!Array.isArray(drafts)) throw new Error('drafts 須為陣列');
  var brief = String(jobSpec.brief || '').trim();
  var kind = String(jobSpec.kind || '').trim();
  var flags = isObj(jobSpec.flags) ? jobSpec.flags : {};
  var key = String(jobSpec.idempotencyKey ||
    ('auto-' + Core.hashBody(kind + '|' + brief + '|' +
      (jobSpec.scheduledFor || ''))));
  var cls = classifyContent(kind, flags);
  var mode = deps.mode === 'simulation' ? 'simulation' : 'real';

  var run = findRun(a, key);
  if (run && TERMINAL.indexOf(run.outcome) >= 0) {
    return { ok: run.outcome === 'TEST_SCHEDULED' ||
        run.outcome === 'AWAITING_PRODUCER' ||
        run.outcome === 'SIMULATION_COMPLETE',
      outcome: run.outcome, tier: run.tier, mode: run.mode || mode,
      generationMode: run.generationMode || null, idempotencyKey: key,
      jobId: run.jobId, draftId: run.draftId, queueId: run.queueId,
      releaseId: run.releaseId, evidence: run.evidence.slice(),
      idempotent: true, reason: '同一 idempotencyKey 已完成，不重複生成/發布' };
  }
  if (!run) {
    run = { id: uid('run'), idempotencyKey: key, kind: kind, brief: brief,
      tier: cls.tier, mode: mode, generationMode: null, reviewMode: null,
      outcome: 'RUNNING', jobId: null, draftId: null,
      queueId: null, releaseId: null, fixLoops: 0, evidence: [],
      createdAt: nowIso(at), updatedAt: nowIso(at) };
    a.runs.push(run);
  }
  run.tier = cls.tier;
  if (mode === 'simulation') run.mode = 'simulation';
  function ev(stage, ok, detail) {
    run.evidence.push({ stage: stage, ok: !!ok,
      detail: String(detail || ''), at: nowIso(at) });
    run.updatedAt = nowIso(at);
  }
  function finish(outcome, ok, reason) {
    run.outcome = outcome;
    ev('monitor', ok, outcome + (reason ? '：' + reason : ''));
    audit(store, 'autonomy-run', run.id + ' key=' + key + ' tier=' +
      run.tier + ' outcome=' + outcome, at);
    return { ok: !!ok, outcome: outcome, tier: run.tier,
      mode: run.mode || mode, generationMode: run.generationMode || null,
      reviewMode: run.reviewMode || null,
      idempotencyKey: key, jobId: run.jobId, draftId: run.draftId,
      queueId: run.queueId, releaseId: run.releaseId,
      evidence: run.evidence.slice(), idempotent: false,
      reason: reason || '' };
  }

  ev('classify', true, cls.tier + ' 級；' + cls.reasons.join('；'));
  if (!brief) return finish('INVALID', false, 'brief 是空的');
  if (jobSpec.scheduledFor &&
      isNaN(new Date(jobSpec.scheduledFor).getTime()))
    return finish('INVALID', false, '排程日期格式不對');

  /* D 級：直接擋下，不生成、不耗額度，須明確批准（本模組無入口）。 */
  if (cls.tier === 'D') {
    raiseAlert(store, 'tier-d-blocked',
      key + ' ' + kind + ' 須明確批准，自主營運不執行', at);
    ev('route', false, 'D 級擋下，須明確批准');
    return finish('BLOCKED_REQUIRES_EXPLICIT_APPROVAL', false,
      'D 級（付費/商業化/經濟/權限/正式服）須明確批准');
  }
  /* 暫停：不執行新任務；同一 key 恢復後可續接。 */
  var gate = autonomyGate(store);
  if (!gate.allowed) {
    ev('gate', false, gate.reason);
    return finish(gate.code, false, gate.reason + '；恢復後以同一 key 續接');
  }

  /* 創作任務（續接時沿用既有 job，不重複入列）。 */
  var job = run.jobId ? findJob(store, run.jobId) : null;
  if (!job) {
    var enq = Pipeline.enqueueJob(store, brief, kind || 'story', at);
    if (!enq.ok) return finish('INVALID', false, enq.reason);
    job = enq.job; run.jobId = job.id;
    ev('enqueue', true, job.id + ' ' + (kind || '(unknown)'));
  } else {
    ev('enqueue', true, '續接既有任務 ' + job.id);
  }

  /* 生成：注入 generator；無 generator/額度耗盡停 QUEUED，不假造不付費。 */
  var draft = run.draftId ? findDraft(drafts, run.draftId) : null;
  if (!draft) {
    if (typeof deps.generator !== 'function') {
      job.status = 'QUEUED';
      raiseAlert(store, 'no-generator',
        key + ' 無 generator，停在 QUEUED，不以範本假造、不啟用付費 API', at);
      ev('generate', false, '無 generator，停在 QUEUED');
      return finish('QUEUED_NO_GENERATOR', false,
        '無 generator，停在 QUEUED 待注入免費/已授權生成器');
    }
    var maxRetries = Math.max(1, Math.min(5,
      parseInt(deps.maxRetries, 10) || 3));
    var payload = null, lastErr = null;
    while (job.attempts < maxRetries && !payload) {
      if (a.quota.limit !== null && a.quota.used >= a.quota.limit) {
        job.status = 'QUEUED';
        raiseAlert(store, 'quota-exhausted',
          key + ' 免費額度耗盡（used=' + a.quota.used + '/' +
          a.quota.limit + '），停在 QUEUED，不啟用付費 API', at);
        ev('quota', false, '免費額度耗盡，停在 QUEUED，不付費');
        return finish('QUEUED_QUOTA_EXHAUSTED', false,
          '免費額度耗盡，停在 QUEUED；補額度後以同一 key 續接');
      }
      job.attempts += 1;
      a.quota.used += 1; /* 每生成嘗試計一次免費額度 */
      try {
        var out = deps.generator({ id: job.id, brief: brief, kind: kind,
          flags: flags, tier: cls.tier, attempt: job.attempts });
        if (!isObj(out) || !String(out.body || '').trim())
          throw new Error('generator 回傳空正文');
        payload = out;
      } catch (e) {
        lastErr = String(e && e.message || e);
        job.error = lastErr;
        if (e && PROVIDER_BLOCK_CODES.indexOf(e.code) >= 0) {
          job.status = 'QUEUED';
          raiseAlert(store, e.code, key + ' provider 不可用（' + e.code +
            '），停佇列不重試繞閘、不付費、不假造', at);
          ev('generate', false, 'provider 停佇列：' + e.code);
          return finish('QUEUED_PROVIDER_BLOCKED', false,
            'provider 不可用（' + e.code + '），停佇列待憑證/額度/接線');
        }
        ev('generate', false,
          '第 ' + job.attempts + ' 次嘗試失敗：' + lastErr);
        audit(store, 'autonomy-generate-error',
          job.id + ' attempt ' + job.attempts + ' ' + lastErr, at);
      }
    }
    if (!payload) {
      job.status = 'FAILED';
      raiseAlert(store, 'generation-failed',
        key + ' 生成失敗達重試上限 ' + maxRetries + '：' + lastErr, at);
      return finish('FAILED', false,
        '生成失敗達重試上限 ' + maxRetries + ' 次：' + lastErr);
    }
    /* 重複內容檢查（入庫前）：hash 與既有 draft/release 重複擋下。 */
    var hash = Core.hashBody(payload.body);
    var dup = duplicateHash(store, drafts, hash, null);
    if (dup) {
      job.status = 'FAILED'; job.error = 'duplicate hash ' + hash;
      raiseAlert(store, 'duplicate-content',
        key + ' hash ' + hash + ' 與既有 ' + dup.source + ' ' +
        dup.id + ' 重複，擋下', at);
      ev('duplicate-check', false, 'hash ' + hash + ' 重複於 ' + dup.id);
      return finish('DUPLICATE_BLOCKED', false,
        '內容與既有 ' + dup.source + ' 重複（hash ' + hash + '），擋下');
    }
    if (Consistency) {
      var near = Consistency.findDuplicates(
        { id: null, body: payload.body }, drafts, deps.consistency || {});
      if (near.length) {
        job.status = 'FAILED'; job.error = 'near-duplicate ' + near[0].id;
        raiseAlert(store, 'duplicate-content', key + ' 與既有 ' +
          near[0].id + ' 近重複 similarity=' + near[0].similarity, at);
        ev('duplicate-check', false, '近重複於 ' + near[0].id);
        return finish('DUPLICATE_BLOCKED', false,
          '內容與既有草稿近重複（similarity=' + near[0].similarity +
          '），擋下');
      }
    }
    ev('duplicate-check', true, 'hash ' + hash + ' 無重複');
    if (mode === 'simulation')
      payload = Object.assign({}, payload,
        { origin: 'simulation', simulation: true });
    draft = Core.ingestAiDraft(payload, at); /* 強制 DRAFT＋來源分標 */
    run.generationMode = draft.generationMode;
    if (mode === 'real' && draft.generationMode !== 'real-ai') {
      job.status = 'QUEUED'; job.draftId = draft.id;
      drafts.unshift(draft); run.draftId = draft.id;
      raiseAlert(store, 'unproven-generation', key + ' 生成來源為 ' +
        draft.generationMode + '，非真生成停佇列不排程', at);
      ev('generate', false, '來源 ' + draft.generationMode +
        '，不可證明真生成');
      return finish('BLOCKED_UNVERIFIED_PROVENANCE', false,
        '生成來源未驗證（' + draft.generationMode +
        '）：須 provider/model/runId 齊全的真生成，或明確以模擬模式跑流程');
    }
    drafts.unshift(draft);
    run.draftId = draft.id;
    job.draftId = draft.id; job.status = 'DONE'; job.error = null;
    job.autoCheck = Pipeline.autoCheck(draft.body);
    ev('generate', true, '生成完成，經 ingestAiDraft 強制 DRAFT 入庫 ' +
      draft.id);
    audit(store, 'autonomy-ingest', run.id + ' -> draft ' + draft.id +
      '（DRAFT，未自動發布）', at);
  } else {
    run.generationMode = draft.generationMode ||
      Core.classifyProvenance(draft);
    ev('generate', true, '續接既有草稿 ' + draft.id + '（' +
      run.generationMode + '），不重複生成');
  }

  /* 自檢 + 獨立複審 + 退回修正迴圈（上限 maxFixLoops，預設 2）。 */
  var maxFixLoops = Math.max(0, Math.min(5,
    deps.maxFixLoops === undefined ? 2 : parseInt(deps.maxFixLoops, 10) || 0));
  while (true) {
    var ac = Pipeline.autoCheck(draft.body);
    var blocking = ac.issues.filter(function (i) {
      return !/字數偏短/.test(i);
    });
    ev('auto-check', blocking.length === 0,
      ac.issues.length ? ac.issues.join('；') : '無問題（不給分）');
    var defects = blocking.slice();
    var consCtx = deps.consistencyCtx || jobSpec.consistency;
    if (Consistency && consCtx) {
      var cons = Consistency.checkDraft(draft, Object.assign({},
        consCtx, { existingDrafts: drafts }));
      cons.issues.filter(function (x) {
        return x.severity === 'block';
      }).forEach(function (x) {
        defects.push('一致性[' + x.code + '] ' + x.detail);
      });
      ev('consistency', cons.ok,
        cons.issues.length ? cons.issues.map(function (x) {
          return x.code; }).join('；') : '無問題');
    }
    var selfScore = null;
    if (typeof deps.selfCheck !== 'function') {
      raiseAlert(store, 'no-self-check',
        key + ' 無 selfCheck 注入，停在待自檢，不假造自檢分數', at);
      ev('self-check', false, '無 selfCheck，停在待自檢');
      return finish('AWAITING_SELF_CHECK', false,
        '無 selfCheck 注入，停在待自檢（autoCheck 不給分）');
    }
    var sc;
    try { sc = deps.selfCheck(draft); }
    catch (e) {
      raiseAlert(store, 'self-check-error', key + ' ' +
        String(e && e.message || e), at);
      ev('self-check', false, String(e && e.message || e));
      return finish('AWAITING_SELF_CHECK', false, '自檢執行失敗，待續接');
    }
    sc = isObj(sc) ? sc : {};
    selfScore = Number(sc.score);
    var checklist = Array.isArray(sc.checklist) ? sc.checklist : null;
    var checklistOk = !!checklist &&
      checklist.length >= Core.SELF_CHECK_COUNT &&
      checklist.slice(0, Core.SELF_CHECK_COUNT).every(Boolean);
    if (Array.isArray(sc.issues)) defects = defects.concat(sc.issues);
    if (!isFinite(selfScore) || selfScore < 0 || selfScore > 100) {
      ev('self-check', false, 'selfCheck 未回實際分數，不假造');
      return finish('AWAITING_SELF_CHECK', false,
        'selfCheck 未回 0–100 實際分數，停在待自檢');
    }
    if (!checklistOk) defects.push('自檢清單未全勾');
    if (selfScore < Core.SCORE_MIN)
      defects.push('自檢 ' + selfScore + ' 未達 ' + Core.SCORE_MIN);
    ev('self-check', defects.length === 0,
      'score=' + selfScore + (defects.length
        ? '；缺陷：' + defects.join('；') : '；清單全勾'));

    var reviewScore = null, reviewDefects = [];
    if (defects.length === 0) {
      /* 自檢通過才進複審；先落 SELF_CHECKED 狀態。 */
      draft.selfCheck = {};
      for (var i = 0; i < Core.SELF_CHECK_COUNT; i++)
        draft.selfCheck[i] = true;
      if (draft.status === 'RETURNED_FOR_REVISION' ||
          draft.status === 'DRAFT') {
        var tr = Core.transition(draft, 'SELF_CHECKED', {}, at);
        if (!tr.ok) {
          ev('self-check', false, tr.reason);
          return finish('AWAITING_SELF_CHECK', false, tr.reason);
        }
      }
      draft.selfScore = selfScore;
      /* 自檢證據綁定（2026-12-22 B線）：只認 provider 回傳的
         model/runId；合成/手動自檢無此欄，不冒充真自檢證據。 */
      draft.selfCheckMeta = (sc.model || sc.runId) ? {
        provider: String(sc.provider || 'selfcheck'),
        model: String(sc.model || ''), runId: String(sc.runId || ''),
        score: selfScore, at: sc.at || nowIso(at) } : null;
      if (typeof deps.reviewer !== 'function') {
        raiseAlert(store, 'no-reviewer',
          key + ' 無 reviewer 注入，停在待複審，不假造分數不繞閘', at);
        ev('review', false, '無 reviewer，停在待複審');
        return finish('AWAITING_REVIEW', false,
          '無獨立複審，停在待複審；注入 reviewer 後以同一 key 續接');
      }
      var rv;
      try { rv = deps.reviewer(draft); }
      catch (e2) {
        var rcode = e2 && e2.code;
        raiseAlert(store, PROVIDER_BLOCK_CODES.indexOf(rcode) >= 0
          ? rcode : 'review-error', key + ' ' +
          String(e2 && e2.message || e2), at);
        ev('review', false, String(e2 && e2.message || e2));
        return finish('AWAITING_REVIEW', false,
          rcode === 'credential-pending'
            ? 'Gemini 複審不可用（credential-pending，授權層待部署修復），停待複審不跳審、不以自評/手動分數代替'
            : '複審執行失敗，停待複審不跳審');
      }
      rv = isObj(rv) ? rv : {};
      var model = String(rv.model || rv.reviewer || '').trim();
      reviewScore = Number(rv.score);
      reviewDefects = Array.isArray(rv.defects) ? rv.defects.map(String) : [];
      if (!actorOk(model)) {
        ev('review', false, '複審未具名獨立 model，不採信');
        return finish('AWAITING_REVIEW', false,
          '複審須回具名獨立 model，未具名不假造不繞閘');
      }
      if (deps.generatorName &&
          model.toLowerCase() === String(deps.generatorName).toLowerCase()) {
        ev('review', false, '複審 model 與生成者相同，非獨立複審');
        return finish('AWAITING_REVIEW', false,
          '複審者與生成者相同，非獨立複審，停在待複審');
      }
      if (!isFinite(reviewScore) || reviewScore < 0 || reviewScore > 100) {
        ev('review', false, '複審未回實際分數，不假造');
        return finish('AWAITING_REVIEW', false,
          '複審未回 0–100 實際分數，停在待複審');
      }
      var rec = Pipeline.recordReview(store, draft, model, reviewScore,
        reviewDefects.join('；'), at,
        { runId: rv.runId, rulesVersion: rv.rulesVersion,
          provider: rv.provider, simulation: mode === 'simulation' });
      run.reviewMode = rec.ok ? rec.review.reviewMode : null;
      if (rec.ok && mode === 'real' && !rec.review.eligible) {
        ev('review', false, '複審缺 runId/rulesVersion 證據，標 ' +
          rec.review.reviewMode + '，不跳審');
        return finish('AWAITING_REVIEW', false,
          '複審證據不足（缺 runId/rulesVersion）：已標 ' +
          rec.review.reviewMode + ' 留痕，停待真複審，不排程不送批准');
      }
      if (!rec.ok) {
        ev('review', false, rec.reason);
        return finish('AWAITING_REVIEW', false, rec.reason);
      }
      if (reviewScore < Core.SCORE_MIN)
        reviewDefects.push('複審 ' + reviewScore + ' 未達 ' + Core.SCORE_MIN);
      ev('review', reviewDefects.length === 0,
        model + ' score=' + reviewScore + (reviewDefects.length
          ? '；缺陷：' + reviewDefects.join('；') : ''));
      defects = reviewDefects;
    }

    if (defects.length === 0) break; /* 自檢+複審皆通過，進分級路由 */

    /* 退回自動修正：fixer 注入，修正後重跑自檢+複審，迴圈有上限。 */
    if (typeof deps.fixer !== 'function' || run.fixLoops >= maxFixLoops) {
      raiseAlert(store, 'needs-fix',
        key + ' 缺陷未修復：' + defects.join('；') +
        (typeof deps.fixer !== 'function' ? '（無 fixer）'
          : '（修正迴圈達上限 ' + maxFixLoops + '）'), at);
      ev('fix', false, '缺陷未修復：' + defects.join('；'));
      if (draft.status === 'SELF_CHECKED')
        Core.transition(draft, 'RETURNED_FOR_REVISION', {}, at);
      return finish('NEEDS_FIX', false,
        '缺陷未修復，停在待修正：' + defects.join('；'));
    }
    var fixed;
    try { fixed = deps.fixer(draft, defects.slice()); }
    catch (e3) {
      raiseAlert(store, 'fix-error', key + ' ' +
        String(e3 && e3.message || e3), at);
      ev('fix', false, String(e3 && e3.message || e3));
      return finish('NEEDS_FIX', false, '自動修正執行失敗，待續接');
    }
    var newBody = typeof fixed === 'string' ? fixed
      : (isObj(fixed) ? String(fixed.body || '') : '');
    if (!newBody.trim() || newBody === draft.body) {
      ev('fix', false, 'fixer 未回傳有變更的正文');
      return finish('NEEDS_FIX', false, 'fixer 未產生有效修正，停在待修正');
    }
    if (mode === 'real' && Core.classifyProvenance(Object.assign({},
        isObj(fixed) ? fixed : {}, { body: newBody, origin: 'ai' })) !==
        'real-ai') {
      ev('fix', false, '修正來源未驗證（缺 provider/model/runId）');
      return finish('NEEDS_FIX', false,
        '自動修正來源未驗證，停在待修正（模擬修正請用 simulation 模式）');
    }
    var dup2 = duplicateHash(store, drafts, Core.hashBody(newBody), draft.id);
    if (dup2) {
      ev('fix', false, '修正後內容與既有 ' + dup2.id + ' 重複');
      return finish('DUPLICATE_BLOCKED', false,
        '修正後內容與既有 ' + dup2.source + ' 重複，擋下');
    }
    run.fixLoops += 1;
    if (draft.status === 'SELF_CHECKED')
      Core.transition(draft, 'RETURNED_FOR_REVISION', {}, at);
    draft.body = newBody;
    if (isObj(fixed) && fixed.runId) {
      if (!Array.isArray(draft.fixRunIds)) draft.fixRunIds = [];
      draft.fixRunIds.push(String(fixed.runId));
    }
    if (isObj(fixed) && fixed.title) draft.title = String(fixed.title);
    draft.status = 'DRAFT'; draft.pendingApproval = false;
    draft.selfCheck = {}; draft.selfScore = null; draft.geminiScore = null;
    draft.selfCheckMeta = null; /* 修正後舊自檢證據失效，須重跑 */
    Core.snapshotVersion(draft, at);
    ev('fix', true, '第 ' + run.fixLoops + ' 次自動修正完成，重新自檢+複審');
    audit(store, 'autonomy-fix', run.id + ' loop ' + run.fixLoops +
      ' draft ' + draft.id, at);
  }

  /* 模擬/未驗證分流：流程驗完即止，永不排程、永不送批准佇列。 */
  if (mode === 'simulation' || run.mode === 'simulation') {
    ev('route', true, '模擬模式完成：只驗流程，不排程/不送批准/不發布');
    return finish('SIMULATION_COMPLETE', true,
      '模擬閉環完成（simulation），未排程未發布；真生成須另跑 real 模式');
  }
  if ((draft.generationMode || Core.classifyProvenance(draft)) !== 'real-ai') {
    ev('route', false, '草稿來源非真生成，擋下路由');
    return finish('BLOCKED_UNVERIFIED_PROVENANCE', false,
      '草稿來源未驗證，不排程不送批准');
  }
  /* 分級路由。 */
  if ((cls.tier === 'A' || cls.tier === 'B') && a.tierScope[cls.tier]) {
    var sched = scheduleTestRelease(store, drafts, draft, cls.tier,
      jobSpec.scheduledFor || null, at);
    if (!sched.ok) {
      raiseAlert(store, 'schedule-blocked', key + ' ' + sched.reason, at);
      ev('route', false, sched.reason);
      return finish('NEEDS_FIX', false, sched.reason);
    }
    run.releaseId = sched.release.id;
    ev('route', true, cls.tier + ' 級在授權範圍內，自動排程至本機 ' +
      'test release manifest ' + sched.release.id +
      '（非正式服、未部署）');
    return finish('TEST_SCHEDULED', true,
      cls.tier + ' 級已排程至測試發布清單（本機 manifest，非正式服）');
  }
  /* C 級，或 A/B 但授權範圍關閉：進待製作人批准佇列（無劇透批准）。 */
  var sub = Pipeline.submitForApproval(store, draft, draft.selfScore, at,
    { requireEligibleReview: true });
  if (!sub.ok) {
    ev('route', false, sub.reason);
    return finish('NEEDS_FIX', false, sub.reason);
  }
  run.queueId = sub.queue.id;
  ev('route', true, (cls.tier === 'C'
    ? 'C 級進待製作人批准佇列 '
    : cls.tier + ' 級授權範圍關閉，改進待製作人批准佇列 ') +
    sub.queue.id + '（未自主發布）');
  return finish('AWAITING_PRODUCER', true,
    '已進待製作人批准佇列，未自主發布');
}

/* 批次：錯誤隔離，單一 job 失敗/例外不影響其他。 */
function runClosedLoopBatch(store, drafts, jobSpecs, deps) {
  var results = [];
  (jobSpecs || []).forEach(function (spec) {
    try {
      results.push(runClosedLoop(store, drafts, spec, deps));
    } catch (e) {
      var msg = String(e && e.message || e);
      try { raiseAlert(store, 'batch-job-error',
        String(spec && spec.idempotencyKey || '') + ' ' + msg,
        deps && deps.at); } catch (ignore) {}
      results.push({ ok: false, outcome: 'FAILED',
        idempotencyKey: spec && spec.idempotencyKey || null,
        reason: msg, evidence: [] });
    }
  });
  return results;
}

var api = {
  classifyContent: classifyContent, KIND_TIER: KIND_TIER,
  createAutonomyState: createAutonomyState, ensureAutonomy: ensureAutonomy,
  runClosedLoop: runClosedLoop, runClosedLoopBatch: runClosedLoopBatch,
  scheduleTestRelease: scheduleTestRelease,
  pauseAutonomy: pauseAutonomy, resumeAutonomy: resumeAutonomy,
  autonomyGate: autonomyGate, setMasterSwitch: setMasterSwitch,
  emergencyStopAutonomy: emergencyStopAutonomy,
  clearEmergencyStop: clearEmergencyStop,
  exportAutonomyState: exportAutonomyState,
  restoreAutonomyState: restoreAutonomyState,
  adjustTierScope: adjustTierScope, setQuota: setQuota,
  quotaStatus: quotaStatus, revokeRelease: revokeRelease,
  rollbackTestRelease: rollbackTestRelease,
  vetoQueueItem: vetoQueueItem,
  inventory: inventory, listAlerts: listAlerts
};
global.AstraStudioAutonomy = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
