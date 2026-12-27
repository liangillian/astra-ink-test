/* ASTRA:INK Studio 無人值守 runtime＋後端批准＋無劇透後台
   （2026-12-21 ABC整合 B/C線；測試服本機，未部署、正式服不動、零付費、
   不重置、不刪資產、無劇透、不標驗收）。
   - tick：定時一輪 = 庫存盤點 -> 需求判定 -> 續接未完成 run（同
     idempotencyKey）-> 額度開關 -> 去重發布檢查 -> 告警彙總 -> 下一輪需求。
     暫停時整輪跳過；額度耗盡停佇列不付費；正式服永不自動發布。
   - 批准防偽：canon/正式發布須後端 UUID 批准（verifier 注入，後端查核）；
     localStorage 匯入夾帶的批准/canon/published 一律剝除；具名手動 audit
     只是備忘，不等於真複審（manual review 不得送批准，見 studio-cloud）。
   - canon 發布：pin 永久版本（core.pinVersion canon，歷史上限不裁剪）；
     發布回滾指回上一份，紀錄 append-only 不刪。
   - dashboard：無劇透彙總（健康/庫存/審查/年度/費用/待決策/異常），
     不輸出正文、標題、brief、秘密欄位。 */
(function (global) {
'use strict';
function req(name, globalName) {
  if (typeof module !== 'undefined' && module.exports &&
      typeof require === 'function') {
    try { return require(name); } catch (e) { return null; }
  }
  return global[globalName] || null;
}
var Core = req('./astra-studio-core.js', 'AstraStudioCore');
var Pipeline = req('./astra-studio-pipeline.js', 'AstraStudioPipeline');
var Autonomy = req('./astra-studio-autonomy.js', 'AstraStudioAutonomy');
var Cloud = req('./astra-studio-cloud.js', 'AstraStudioCloud');
var Providers = req('./astra-ai-providers.js', 'AstraAiProviders');
if (!Core || !Pipeline || !Autonomy)
  throw new Error('astra-studio-core/pipeline/autonomy 必須先載入');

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
function actorOk(by) {
  var who = String(by || '').trim();
  return !!who && !/^(ai|self|auto|system)$/i.test(who);
}
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isUuid(v) { return UUID_RE.test(String(v || '')); }

/* ---------- 匯入防偽 ---------- */
/* 外部 JSON（localStorage 匯入等）不信任：剝除 canon/published 狀態、
   後端批准宣稱、發布紀錄；手動 audit 保留但標 manualMemo，不作審查依據。 */
function sanitizeRuntimeImport(raw) {
  var out = { drafts: [], approvals: [], releases: [], audit: [],
    autonomy: null, stripped: [] };
  if (!isObj(raw)) return out;
  if (Array.isArray(raw.drafts)) {
    out.drafts = Core.sanitizeImport(raw.drafts);
    raw.drafts.forEach(function (d) {
      if (d && /CANON|PUBLISHED/i.test(String(d.status || '')))
        out.stripped.push('draft-status:' + (d.id || '?'));
    });
  }
  if (Array.isArray(raw.approvals) && raw.approvals.length)
    out.stripped.push('approvals:' + raw.approvals.length +
      '（匯入批准不採信，須後端 UUID 查核）');
  if (Array.isArray(raw.releases) && raw.releases.length)
    out.stripped.push('releases:' + raw.releases.length +
      '（匯入發布紀錄不採信）');
  /* autonomy 匯入 fail-closed：緊急停止保留、總開關強制關、暫停強制開，
     匯入檔不能解除緊急停止或自行開啟自動營運（須製作人具名操作）。 */
  if (isObj(raw.autonomy)) {
    var tmpStore = { jobs: [], queue: [], releases: [], reviews: [],
      audit: [] };
    Autonomy.restoreAutonomyState(tmpStore, raw.autonomy, {});
    out.autonomy = Autonomy.exportAutonomyState(tmpStore);
    out.stripped.push('autonomy:匯入 fail-closed（緊急停止保留、' +
      '總開關關閉、排程降級）');
  }
  if (Array.isArray(raw.audit))
    out.audit = raw.audit.filter(isObj).map(function (a) {
      return { action: String(a.action || ''),
        detail: String(a.detail || ''), at: String(a.at || ''),
        manualMemo: true, countsAsReview: false };
    });
  return out;
}

/* ---------- 後端 UUID 批准 ---------- */
/* approval: {id:UUID, draftId, bodyHash, scope:'canon'|'formal'|'test',
   approvedBy, expiresAt}；verifier(approval) 由後端查核（注入），
   本機自填 UUID 無 verifier 背書一律不通過。 */
async function verifyBackendApproval(approval, expect, verifier, at) {
  expect = expect || {};
  if (!isObj(approval)) return { ok: false, reason: '無批准紀錄' };
  if (!isUuid(approval.id))
    return { ok: false, reason: '批准 id 非後端 UUID，不採信' };
  if (expect.draftId && approval.draftId !== expect.draftId)
    return { ok: false, reason: '批准 draftId 不符' };
  if (expect.bodyHash && approval.bodyHash !== expect.bodyHash)
    return { ok: false, reason: '批准未綁目前正文 hash（改文後失效）' };
  if (expect.scope && approval.scope !== expect.scope &&
      !(expect.scope === 'canon' && approval.scope === 'formal'))
    return { ok: false, reason: '批准 scope 不符：' + approval.scope };
  if (!actorOk(approval.approvedBy))
    return { ok: false, reason: '批准須具名製作人' };
  if (approval.expiresAt &&
      new Date(approval.expiresAt).getTime() <= new Date(nowIso(at)).getTime())
    return { ok: false, reason: '批准已過期' };
  if (typeof verifier !== 'function')
    return { ok: false,
      reason: '無後端 verifier 查核，本機 UUID 宣稱不採信（防偽）' };
  var v;
  try { v = await verifier(approval); }
  catch (e) { return { ok: false,
    reason: '後端查核失敗：' + String(e && e.message || e) }; }
  if (v !== true && !(isObj(v) && v.ok === true))
    return { ok: false, reason: '後端查核未通過此批准 UUID' };
  return { ok: true, approvalId: approval.id };
}

/* ---------- canon 發布 / 回滾（永久版本） ---------- */
function ensureRuntime(store) {
  var a = Autonomy.ensureAutonomy(store);
  if (!Array.isArray(store.canonReleases)) store.canonReleases = [];
  return a;
}
function currentCanonRelease(store) {
  ensureRuntime(store);
  for (var i = store.canonReleases.length - 1; i >= 0; i--)
    if (!store.canonReleases[i].rolledBack) return store.canonReleases[i];
  return null;
}
/* 發布 canon：真複審 eligible+>=85 綁 hash、後端 UUID 批准、具名操作、
   同 hash 去重、pin canon 永久保留。target 預設 test；formal 須 scope=formal
   的 D 級明確批准（自主流程永不自動 formal）。未公開內容只進此紀錄，
   不寫公開 repo（呼叫端不得把草稿正文提交公開倉庫）。 */
async function publishCanon(store, drafts, input, deps) {
  input = input || {}; deps = deps || {};
  ensureRuntime(store);
  var gate = Autonomy.autonomyGate(store);
  if (!gate.allowed && gate.code === 'EMERGENCY_STOPPED')
    return { ok: false, code: 'emergency-stopped', reason: gate.reason };
  var draft = (drafts || []).filter(function (d) {
    return d.id === input.draftId; })[0];
  if (!draft) return { ok: false, reason: '找不到草稿' };
  var genMode = draft.generationMode || Core.classifyProvenance(draft);
  if (genMode !== 'real-ai' && genMode !== 'human')
    return { ok: false, code: 'unverified-provenance',
      reason: '草稿來源為 ' + genMode +
        '（模擬/未驗證），不得發布 canon' };
  if (!actorOk(input.by)) return { ok: false, reason: '發布須具名操作' };
  var target = input.target === 'formal' ? 'formal' : 'test';
  var hash = Core.hashBody(draft.body);
  var dup = store.canonReleases.some(function (r) {
    return !r.rolledBack && r.draftId === draft.id && r.bodyHash === hash &&
      r.target === target; });
  if (dup) return { ok: false, code: 'duplicate-publish',
    reason: '同草稿同 hash 已發布（' + target + '），去重擋下' };
  var reviews = deps.reviews || store.reviews || [];
  var eligible = Cloud
    ? Cloud.latestEligibleReview(reviews.map(normalizeReview), draft)
    : null;
  if (!eligible || eligible.score < Core.SCORE_MIN)
    return { ok: false,
      reason: '無綁目前正文的真複審（eligible 且 >=85），手動分數/audit 不算，不能發布 canon' };
  var v = await verifyBackendApproval(input.approval,
    { draftId: draft.id, bodyHash: hash,
      scope: target === 'formal' ? 'formal' : 'canon' },
    deps.verifier, deps.at);
  if (!v.ok) return v;
  Core.snapshotVersion(draft, deps.at);
  var pin = Core.pinVersion(draft, draft.version, 'canon',
    input.approval.approvedBy, deps.at);
  if (!pin.ok) return pin;
  var rel = { id: uid('canon'), draftId: draft.id, version: draft.version,
    bodyHash: hash, target: target, approvalId: input.approval.id,
    publishedBy: String(input.by), at: nowIso(deps.at),
    generationMode: genMode,
    rolledBack: false, permanentVersion: true };
  store.canonReleases.push(rel);
  store.audit.push({ seq: store.audit.length + 1, action: 'canon-publish',
    detail: rel.id + ' draft ' + draft.id + ' v' + draft.version +
      ' target=' + target + ' approval=' + input.approval.id,
    at: nowIso(deps.at) });
  return { ok: true, release: rel };
}
/* pipeline review 形狀 {hash} -> cloud 形狀 {bodyHash,...}，manual 標記保留。 */
function normalizeReview(r) {
  if (!isObj(r)) return r;
  if (r.bodyHash) return r;
  return Object.assign({}, r, { bodyHash: r.hash,
    eligible: r.eligible === true && r.manual !== true && !!r.runId });
}
async function rollbackCanon(store, input, deps) {
  input = input || {}; deps = deps || {};
  ensureRuntime(store);
  if (!actorOk(input.by)) return { ok: false, reason: '回滾須具名操作' };
  var cur = currentCanonRelease(store);
  if (!cur) return { ok: false, reason: '沒有可回滾的 canon 發布紀錄' };
  if (cur.target === 'formal') {
    var v = await verifyBackendApproval(input.approval,
      { draftId: cur.draftId, bodyHash: cur.bodyHash, scope: 'formal' },
      deps.verifier, deps.at);
    if (!v.ok) return { ok: false,
      reason: '正式服回滾須後端 UUID 明確批准：' + v.reason };
  }
  cur.rolledBack = true; cur.rolledBackBy = String(input.by);
  cur.rolledBackAt = nowIso(deps.at);
  cur.rollbackReason = String(input.reason || '');
  var prev = currentCanonRelease(store);
  store.audit.push({ seq: store.audit.length + 1, action: 'canon-rollback',
    detail: cur.id + ' -> ' + (prev ? prev.id : '（無）') + ' by ' + input.by,
    at: nowIso(deps.at) });
  return { ok: true, rolledBack: cur, current: prev,
    note: '回滾只改發布指標，永久版本與紀錄不刪' };
}

/* ---------- 自動修正隔離 ---------- */
/* fixer 只能改正文：狀態/分數/canon 宣稱一律忽略，長度異常擋下，
   錯誤隔離不拖垮批次（autonomy 另有修正迴圈上限）。 */
function isolatedFixer(fixer, opts) {
  opts = opts || {};
  var maxChars = opts.maxChars || 60000;
  return function (draft, defects) {
    var snapshot = { status: draft.status, id: draft.id };
    var out = fixer(JSON.parse(JSON.stringify(draft)), defects);
    var body = typeof out === 'string' ? out
      : (isObj(out) ? String(out.body || '') : '');
    if (body.length > maxChars)
      throw new Error('修正正文異常過長（>' + maxChars + '），隔離擋下');
    if (/CANON_APPROVED|PUBLISHED/.test(body))
      throw new Error('修正正文混入發布狀態宣稱，隔離擋下');
    if (draft.status !== snapshot.status || draft.id !== snapshot.id)
      throw new Error('fixer 竄改草稿狀態，隔離擋下');
    /* 保留修正來源證據欄位（provider/model/runId），狀態/分數宣稱仍剝除。 */
    return { body: body,
      title: isObj(out) && out.title ? String(out.title) : draft.title,
      origin: isObj(out) ? out.origin : undefined,
      provider: isObj(out) ? out.provider : undefined,
      model: isObj(out) ? out.model : undefined,
      runId: isObj(out) ? out.runId : undefined,
      simulation: isObj(out) ? out.simulation : undefined };
  };
}

/* ---------- 無人值守 tick ---------- */
var RESUMABLE = ['QUEUED_NO_GENERATOR', 'QUEUED_QUOTA_EXHAUSTED',
  'QUEUED_PROVIDER_BLOCKED', 'AWAITING_SELF_CHECK', 'AWAITING_REVIEW',
  'NEEDS_FIX', 'PAUSED', 'DISABLED', 'EMERGENCY_STOPPED', 'FAILED'];
/* deps: {generator, selfCheck, reviewer, fixer, generatorName, at,
   demand: [jobSpec...]（庫存需求判定結果）, maxPerTick, quotaLimit}
   generator 須為真生成（Providers.isRealGeneration 由生成器端保證；
   本機範本 payload 會被 closed loop 前的檢查擋下）。 */
function tick(store, drafts, deps) {
  deps = deps || {};
  var a = ensureRuntime(store);
  var at = deps.at;
  var gate = Autonomy.autonomyGate(store);
  var report = { at: nowIso(at), paused: !!a.paused,
    masterEnabled: a.masterEnabled,
    emergencyStop: Object.assign({}, a.emergencyStop),
    gate: gate.code, resumed: [],
    demanded: [], alerts: [], quota: Autonomy.quotaStatus(store),
    inventory: Autonomy.inventory(store, drafts),
    formalAutoPublish: false, paidFallback: false };
  if (!gate.allowed) {
    report.skipped = gate.code.toLowerCase() + ': ' + gate.reason;
    report.nextRoundDemand = [];
    return report;
  }
  /* 真生成守門：包裝 generator，範本/不可證明 payload 直接失敗隔離。 */
  var gen = null;
  if (typeof deps.generator === 'function') {
    gen = function (job) {
      var out = deps.generator(job);
      if (out && typeof out.then === 'function')
        return out.then(function (p) {
          if (Providers && !Providers.isRealGeneration(p))
            throw new Error('非真生成 payload（範本/缺 runId），不計真生成、擋下');
          return p; });
      if (Providers && !Providers.isRealGeneration(out))
        throw new Error('非真生成 payload（範本/缺 runId），不計真生成、擋下');
      return out;
    };
  }
  var loopDeps = Object.assign({}, deps, { generator: gen });
  var maxPerTick = Math.max(1, Math.min(20,
    parseInt(deps.maxPerTick, 10) || 5));
  var ran = 0;
  /* 1) 續接未完成 run（同 key，冪等防重複生成/發布）。 */
  a.runs.filter(function (r) {
    return RESUMABLE.indexOf(r.outcome) >= 0; })
  .slice(0, maxPerTick).forEach(function (r) {
    var res = Autonomy.runClosedLoop(store, drafts,
      { brief: r.brief, kind: r.kind, idempotencyKey: r.idempotencyKey },
      loopDeps);
    report.resumed.push({ key: r.idempotencyKey, outcome: res.outcome });
    ran += 1;
  });
  /* 2) 庫存需求新任務（額度開關：耗盡只登記需求不執行、不付費）。 */
  var demand = Array.isArray(deps.demand) ? deps.demand : [];
  demand.slice(0, Math.max(0, maxPerTick - ran)).forEach(function (spec) {
    if (Autonomy.quotaStatus(store).exhausted) {
      report.demanded.push({ key: spec.idempotencyKey || null,
        outcome: 'QUEUED_QUOTA_EXHAUSTED' });
      return;
    }
    var res = Autonomy.runClosedLoop(store, drafts, spec, loopDeps);
    report.demanded.push({ key: res.idempotencyKey, outcome: res.outcome });
  });
  report.quota = Autonomy.quotaStatus(store);
  report.inventory = Autonomy.inventory(store, drafts);
  report.alerts = Autonomy.listAlerts(store).map(function (x) {
    return { type: x.type, at: x.at }; }); /* 無劇透：不帶 detail 正文 */
  /* 3) 下一輪需求：庫存低於門檻的類別（只給類別與數量，不給內容）。 */
  report.nextRoundDemand = nextRoundDemand(store, drafts, deps.targets);
  return report;
}
function nextRoundDemand(store, drafts, targets) {
  targets = isObj(targets) ? targets : { daily: 3, side_story: 1 };
  var inv = Autonomy.inventory(store, drafts);
  var ready = (inv.draftsByStatus && inv.draftsByStatus.SELF_CHECKED || 0) +
    (inv.draftsByStatus && inv.draftsByStatus.PENDING_PRODUCER || 0);
  return Object.keys(targets).map(function (kind) {
    var need = Math.max(0, targets[kind] - ready);
    return { kind: kind, need: need };
  }).filter(function (x) { return x.need > 0; });
}

/* ---------- 無劇透後台彙總 ---------- */
function dashboard(store, drafts, extra) {
  extra = isObj(extra) ? extra : {};
  var a = ensureRuntime(store);
  var inv = Autonomy.inventory(store, drafts);
  var runsByOutcome = {};
  a.runs.forEach(function (r) {
    runsByOutcome[r.outcome] = (runsByOutcome[r.outcome] || 0) + 1; });
  var pendingDecisions = (store.queue || []).filter(function (q) {
    return q.status === 'PENDING'; }).length +
    (runsByOutcome.AWAITING_PRODUCER || 0);
  return {
    generatedAt: nowIso(extra.at),
    health: { paused: !!a.paused, masterEnabled: a.masterEnabled,
      emergencyStop: { active: a.emergencyStop.active,
        by: a.emergencyStop.by, at: a.emergencyStop.at },
      gate: Autonomy.autonomyGate(store).code,
      providers: Providers ? Providers.healthSummary(extra.providerStates)
        : [],
      formalAutoPublish: false },
    inventory: inv,
    review: { awaitingReview: runsByOutcome.AWAITING_REVIEW || 0,
      awaitingSelfCheck: runsByOutcome.AWAITING_SELF_CHECK || 0,
      needsFix: runsByOutcome.NEEDS_FIX || 0,
      reviewRecords: (store.reviews || []).length },
    annual: extra.annual || null, /* 呼叫端給彙總數字，不給企劃內容 */
    cost: { paidFallback: false, paidSpend: 0,
      quota: Autonomy.quotaStatus(store) },
    pendingDecisions: pendingDecisions,
    anomalies: Autonomy.listAlerts(store).map(function (x) {
      return { type: x.type, at: x.at }; }),
    canonReleases: store.canonReleases.length,
    provenance: inv.draftsByProvenance,
    note: '無劇透彙總：不含正文/標題/brief/秘密；費用恆 0（不付費）'
  };
}

/* async 真 provider 接線：既有閉環為 sync callback，tickAsync 以多趟
   預取（生成/複審/修正結果快取 by brief/hash）餵入同一閉環，續接同
   idempotencyKey 不重複生成。401 憑證待更新：該任務停佇列、告警、
   不重試繞閘、不偽造；429 停佇列等額度。最多 4 趟防無限迴圈。 */
async function tickAsync(store, drafts, deps) {
  deps = deps || {};
  var a = ensureRuntime(store);
  if (!Autonomy.autonomyGate(store).allowed)
    return tick(store, drafts, deps);
  var genCache = {}, selfCache = {}, reviewCache = {}, fixCache = {}, blocked = [];
  var demand = Array.isArray(deps.demand) ? deps.demand.slice() : [];
  var last = null, aggDemanded = [], aggResumed = [];
  for (var pass = 0; pass < 4; pass++) {
    /* 預取生成：需求 + 無草稿的續接 run。 */
    if (typeof deps.generator === 'function') {
      var specs = demand.concat(a.runs.filter(function (r) {
        return RESUMABLE.indexOf(r.outcome) >= 0 && !r.draftId;
      }).map(function (r) {
        return { brief: r.brief, kind: r.kind,
          idempotencyKey: r.idempotencyKey }; }));
      for (var i = 0; i < specs.length; i++) {
        var spec = specs[i], key = spec.kind + '|' + spec.brief;
        if (genCache[key] || blocked.some(function (b) {
          return b.key === key; })) continue;
        if (Autonomy.quotaStatus(store).exhausted) break;
        try {
          var payload = await deps.generator({ brief: spec.brief,
            kind: spec.kind, attempt: 1 });
          if (Providers && !Providers.isRealGeneration(payload))
            throw Object.assign(new Error('非真生成 payload，擋下'),
              { code: 'unproven-generation' });
          genCache[key] = payload;
        } catch (e) {
          blocked.push({ key: key, code: e.code || 'generate-error',
            action: e.action || 'stop' });
          store.audit.push({ seq: store.audit.length + 1,
            action: 'provider-blocked',
            detail: (e.code || 'error') + ' ' + spec.kind +
              '（停佇列，不偽造不付費）', at: nowIso(deps.at) });
        }
      }
    }
    /* 預取自檢（2026-12-22 B線）：async selfCheck 須先預取 by hash，
       否則 sync 閉環拿到 Promise 會停 AWAITING_SELF_CHECK（fail-closed
       但真首跑永遠過不了）。自檢未過/被擋時不預取複審，不耗 Gemini
       額度、不跳審。 */
    if (typeof deps.selfCheck === 'function') {
      for (var si = 0; si < drafts.length; si++) {
        var sh = Core.hashBody(drafts[si].body);
        if (selfCache[sh] || blocked.some(function (b) {
          return b.key === 'selfcheck|' + sh; })) continue;
        if (!a.runs.some(function (r) {
          return r.draftId === drafts[si].id; })) continue;
        try { selfCache[sh] = await deps.selfCheck(drafts[si]); }
        catch (eS) {
          blocked.push({ key: 'selfcheck|' + sh,
            code: eS.code || 'selfcheck-error',
            action: eS.action || 'stop' });
          store.audit.push({ seq: store.audit.length + 1,
            action: 'provider-blocked',
            detail: (eS.code || 'error') +
              ' selfcheck（停待自檢，不假造分數）', at: nowIso(deps.at) });
        }
      }
    }
    function selfPassed(draft) {
      if (typeof deps.selfCheck !== 'function') return true;
      var sc = selfCache[Core.hashBody(draft.body)];
      return !!sc && Number(sc.score) >= Core.SCORE_MIN &&
        Array.isArray(sc.checklist) &&
        sc.checklist.slice(0, Core.SELF_CHECK_COUNT)
          .every(function (v) { return v === true; }) &&
        !(Array.isArray(sc.issues) && sc.issues.length);
    }
    /* 預取複審/修正：對現有草稿 by hash 快取。 */
    if (typeof deps.reviewer === 'function') {
      for (var j = 0; j < drafts.length; j++) {
        var h = Core.hashBody(drafts[j].body);
        if (reviewCache[h] || blocked.some(function (b) {
          return b.key === 'review|' + h; })) continue;
        if (drafts[j].status !== 'SELF_CHECKED' &&
            drafts[j].status !== 'DRAFT') continue;
        /* 只複審閉環追蹤中的草稿，不掃全庫耗額度。 */
        if (!a.runs.some(function (r) {
          return r.draftId === drafts[j].id; })) continue;
        if (!selfPassed(drafts[j])) continue; /* 自檢未過不耗複審額度 */
        try { reviewCache[h] = await deps.reviewer(drafts[j]); }
        catch (e2) {
          blocked.push({ key: 'review|' + h,
            code: e2.code || 'review-error', action: e2.action || 'stop' });
          store.audit.push({ seq: store.audit.length + 1,
            action: 'provider-blocked',
            detail: (e2.code || 'error') +
              ' review（停待複審，不偽造分數）', at: nowIso(deps.at) });
        }
      }
    }
    var syncDeps = Object.assign({}, deps, {
      demand: pass === 0 ? demand : [],
      generator: typeof deps.generator === 'function'
        ? function (job) {
            var p = genCache[job.kind + '|' + job.brief];
            if (!p) throw new Error('生成未就緒（憑證/額度/錯誤停佇列）');
            return p; }
        : undefined,
      selfCheck: typeof deps.selfCheck === 'function'
        ? function (draft) {
            var sc = selfCache[Core.hashBody(draft.body)];
            if (!sc) throw new Error('自檢未就緒（停待自檢）');
            return sc; }
        : undefined,
      reviewer: typeof deps.reviewer === 'function'
        ? function (draft) {
            var r = reviewCache[Core.hashBody(draft.body)];
            if (!r) throw new Error('複審未就緒（停待複審）');
            return r; }
        : undefined,
      fixer: typeof deps.fixer === 'function'
        ? isolatedFixer(function (draft, defects) {
            var fk = Core.hashBody(draft.body);
            if (!fixCache[fk]) {
              /* 同步趟內無法 await：登記待修正，下一趟預取後續接。 */
              fixCache[fk] = { pending: true, defects: defects };
              throw new Error('修正待下一趟預取');
            }
            if (fixCache[fk].pending) throw new Error('修正待預取');
            return fixCache[fk];
          })
        : undefined
    });
    last = tick(store, drafts, syncDeps);
    aggDemanded = aggDemanded.concat(last.demanded);
    aggResumed = aggResumed.concat(last.resumed);
    /* 預取待修正並判斷是否需要下一趟。 */
    var needPass = false;
    if (typeof deps.fixer === 'function') {
      var pendingFix = Object.keys(fixCache).filter(function (k) {
        return fixCache[k].pending; });
      for (var m = 0; m < pendingFix.length; m++) {
        var dft = drafts.filter(function (d) {
          return Core.hashBody(d.body) === pendingFix[m]; })[0];
        if (!dft) { delete fixCache[pendingFix[m]]; continue; }
        try {
          fixCache[pendingFix[m]] = await deps.fixer(dft,
            fixCache[pendingFix[m]].defects || []);
          needPass = true;
        } catch (e3) {
          blocked.push({ key: 'fix|' + pendingFix[m],
            code: e3.code || 'fix-error', action: 'stop' });
          delete fixCache[pendingFix[m]];
        }
      }
    }
    var awaitingSelf = a.runs.some(function (r) {
      return r.outcome === 'AWAITING_SELF_CHECK' &&
        drafts.some(function (d) { return d.id === r.draftId &&
          !selfCache[Core.hashBody(d.body)] &&
          !blocked.some(function (b) {
            return b.key === 'selfcheck|' + Core.hashBody(d.body); }); });
    });
    var awaiting = awaitingSelf || a.runs.some(function (r) {
      return r.outcome === 'AWAITING_REVIEW' &&
        drafts.some(function (d) { return d.id === r.draftId &&
          !reviewCache[Core.hashBody(d.body)] &&
          !blocked.some(function (b) {
            return b.key === 'review|' + Core.hashBody(d.body); }); }); });
    if (!needPass && !awaiting) break;
  }
  /* demanded 以最終 run outcome 為準（多趟續接後更新）。 */
  last.demanded = aggDemanded.map(function (d) {
    var run = a.runs.filter(function (r) {
      return r.idempotencyKey === d.key; })[0];
    return run ? { key: d.key, outcome: run.outcome } : d;
  });
  last.resumed = aggResumed;
  last.providerBlocked = blocked.map(function (b) {
    return { code: b.code, action: b.action }; }); /* 無劇透 */
  last.passes = pass + 1;
  return last;
}

var api = { isUuid: isUuid, sanitizeRuntimeImport: sanitizeRuntimeImport,
  verifyBackendApproval: verifyBackendApproval,
  publishCanon: publishCanon, rollbackCanon: rollbackCanon,
  currentCanonRelease: currentCanonRelease,
  isolatedFixer: isolatedFixer, tick: tick, tickAsync: tickAsync,
  nextRoundDemand: nextRoundDemand, dashboard: dashboard,
  RESUMABLE: RESUMABLE };
global.AstraStudioRuntime = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
