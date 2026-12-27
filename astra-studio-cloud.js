/* ASTRA:INK Story Studio 雲端草稿 adapter + 審查綁定硬化
   （test only, 2026-12-21 任務C施工線3。未部署、未接真雲端。）
   決策：審查綁定硬化放在本模組（不另開 review 模組），因為複審紀錄
   與雲端草稿同屬製作人私有資料、共用同一權限閘門與 append-only 表。

   Transport 介面（注入式，對應 Supabase REST 形狀）：
     transport.select(table, filters)      -> Promise<row[]>   filters={col:val}
     transport.insert(table, row)          -> Promise<row>     唯一鍵衝突 throw {code:'unique'}
     transport.update(table, filters, patch) -> Promise<row[]> append-only 表 throw {code:'append_only'}
   真雲端用 createSupabaseTransport()（REST /rest/v1/<table>，帶本人 JWT，
   RLS 只允許製作人，見 deploy/studio-cloud-20261221/schema.sql）；
   本機測試用 createFakeTransport()（in-memory，模擬唯一鍵/append-only）。
   憑證不經聊天、不寫死；adapter 不持有 service_role。

   權限：actor={userId, role}。草稿/複審/備份只允許 role='producer'；
   創作任務 claim/heartbeat/complete/fail 允許 producer 或 ai_operator
   （對應 security-v3 producer_allowlist 的兩種 role）；其餘一律拒。
   這是 adapter 層防呆，真正邊界是後端 RLS（未部署前不算安全邊界）。

   不自動發布：雲端草稿狀態仍只走 core 本機狀態機（無 CANON/PUBLISHED）；
   AI 生成經 core.ingestAiDraft 強制 DRAFT 後才上雲。 */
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
    Math.random().toString(36).slice(2, 8);
}
function clone(v) { return JSON.parse(JSON.stringify(v)); }

/* ================= 審查綁定硬化 =================
   複審紀錄必填：bodyHash + model + reviewerKind(independent-model|human)
   + rulesVersion + defects[] + at + runId。
   - 手動輸入分數（無 runId，或 independent-model 無 model）標記
     manual=true、eligible=false，不得作為送批准依據，只能留作備忘。
   - 正文改動 -> bodyHash 變 -> 舊審查自動失效（isReviewCurrent=false）。
   - eligible 只代表「可作為送批准依據的真複審」；是否 >=85 另判。 */
var REVIEW_RULES_VERSION = 'studio-review-v1';
function createReviewRecord(draft, input, at) {
  input = isObj(input) ? input : {};
  if (!isObj(draft)) return { ok: false, reason: '沒有草稿' };
  var score = Number(input.score);
  if (!isFinite(score) || score < 0 || score > 100)
    return { ok: false, reason: '複審分數須為 0–100 的實際分數' };
  var kind = input.reviewerKind;
  if (kind !== 'independent-model' && kind !== 'human')
    return { ok: false, reason: 'reviewerKind 須為 independent-model 或 human' };
  var reviewer = String(input.reviewer || '').trim();
  if (!reviewer || /^(ai|self|auto|system)$/i.test(reviewer))
    return { ok: false, reason: '複審須具名且獨立，不能自審' };
  if (!Array.isArray(input.defects))
    return { ok: false, reason: 'defects[] 必填（無缺陷也要給空陣列）' };
  var model = String(input.model || '').trim();
  var runId = String(input.runId || '').trim();
  var rulesVersion = String(input.rulesVersion || '').trim();
  /* manual 判定：缺 runId、缺 rulesVersion，或模型複審缺 model 名稱，
     都無法證明是真跑過的複審 -> 標記 manual，不可送批准。 */
  var manual = !runId || !rulesVersion ||
    (kind === 'independent-model' && !model);
  var rec = {
    id: uid('rev'), draftId: draft.id,
    bodyHash: Core.hashBody(draft.body),
    version: draft.version || 1,
    score: score, reviewer: reviewer, reviewerKind: kind,
    model: model || null, rulesVersion: rulesVersion || null,
    defects: input.defects.map(function (d) { return String(d); }),
    runId: runId || null, manual: manual, eligible: !manual,
    note: String(input.note || ''), at: nowIso(at || input.at)
  };
  return { ok: true, review: rec };
}
function isReviewCurrent(review, draft) {
  return isObj(review) && isObj(draft) && review.draftId === draft.id &&
    review.bodyHash === Core.hashBody(draft.body);
}
/* 可作為送批准依據：真複審（非 manual）+ 綁目前正文 + 欄位齊全。 */
function isReviewEligible(review, draft) {
  return isReviewCurrent(review, draft) && review.eligible === true &&
    review.manual !== true && !!review.runId && !!review.rulesVersion &&
    Array.isArray(review.defects) &&
    (review.reviewerKind === 'human' || !!review.model);
}
function latestEligibleReview(reviews, draft) {
  var found = null;
  (reviews || []).forEach(function (r) {
    if (isReviewEligible(r, draft)) found = r;
  });
  return found;
}

/* 自檢 -> 複審 -> 送批准 / 退回修正 -> 重審，串 core 狀態機。
   送批准只認 eligible 複審；只有 manual 分數時明確擋下並說明。 */
function submitWithReview(draft, reviews, selfScore, at) {
  if (!isObj(draft)) return { ok: false, reason: '沒有草稿' };
  var rev = latestEligibleReview(reviews, draft);
  if (!rev) {
    var hasManual = (reviews || []).some(function (r) {
      return isReviewCurrent(r, draft) && r.manual;
    });
    return { ok: false, reason: hasManual
      ? '只有手動輸入分數（manual，無 runId/model 佐證），不得作為送批准依據，須跑真複審'
      : '沒有綁目前正文的真複審紀錄（正文改過舊審查失效），不能送待批准' };
  }
  if (draft.status !== 'SELF_CHECKED') {
    var pre = Core.transition(draft, 'SELF_CHECKED', {}, at);
    if (!pre.ok) return pre;
  }
  var r = Core.transition(draft, 'PENDING_PRODUCER',
    { selfScore: selfScore, geminiScore: rev.score }, at);
  if (!r.ok) return r;
  Core.snapshotVersion(draft, at);
  /* 送批准的版本 pin 為 reviewed，永久保留不被歷史上限裁掉。 */
  Core.pinVersion(draft, draft.version, 'reviewed', rev.reviewer, at);
  return { ok: true, draft: draft, review: rev };
}
function returnForRevision(draft, at) {
  /* core 會清自檢分數/複審分數，修正後須重新自檢+複審（舊 review
     因 hash 改變或狀態重置都不再能送批准）。 */
  return Core.transition(draft, 'RETURNED_FOR_REVISION', {}, at);
}

/* ================= transport：in-memory fake（本機可測） =================
   模擬 Supabase 表的唯一鍵與 append-only 約束；不模擬 RLS
   （權限在 adapter 層測，RLS 在 schema.sql，部署後另驗）。 */
var APPEND_ONLY = { studio_versions: true, studio_reviews: true,
  studio_audit: true };
var UNIQUE_KEYS = {
  studio_drafts: [['id']],
  studio_versions: [['draft_id', 'version']],
  studio_reviews: [['id']],
  studio_jobs: [['id'], ['idempotency_key']],
  studio_audit: [['id']]
};
function createFakeTransport() {
  var tables = { studio_drafts: [], studio_versions: [],
    studio_reviews: [], studio_jobs: [], studio_audit: [] };
  function match(row, filters) {
    return Object.keys(filters || {}).every(function (k) {
      return row[k] === filters[k];
    });
  }
  return {
    tables: tables,
    select: function (table, filters) {
      return Promise.resolve(clone((tables[table] || [])
        .filter(function (r) { return match(r, filters); })));
    },
    insert: function (table, row) {
      var keys = UNIQUE_KEYS[table] || [];
      for (var i = 0; i < keys.length; i++) {
        var cols = keys[i];
        var dup = tables[table].some(function (r) {
          return cols.every(function (c) {
            return row[c] !== null && row[c] !== undefined && r[c] === row[c];
          });
        });
        if (dup) {
          var e = new Error('unique violation ' + table + ' ' + cols.join(','));
          e.code = 'unique'; return Promise.reject(e);
        }
      }
      tables[table].push(clone(row));
      return Promise.resolve(clone(row));
    },
    update: function (table, filters, patch) {
      if (APPEND_ONLY[table]) {
        var e = new Error(table + ' append-only，不可 update/delete');
        e.code = 'append_only'; return Promise.reject(e);
      }
      var changed = [];
      tables[table].forEach(function (r) {
        if (match(r, filters)) { Object.assign(r, clone(patch)); changed.push(clone(r)); }
      });
      return Promise.resolve(changed);
    }
  };
}

/* ================= transport：Supabase REST（未部署、未實測） =================
   對應 schema.sql 的表；帶本人 JWT，RLS 判定製作人。
   getAccessToken 由呼叫端提供（登入 session），adapter 不存憑證。 */
function createSupabaseTransport(opts) {
  opts = opts || {};
  var base = String(opts.url || '').replace(/\/$/, '');
  var anonKey = String(opts.anonKey || '');
  var fetchImpl = opts.fetchImpl ||
    (typeof fetch !== 'undefined' ? fetch : null);
  function headers(extra) {
    var token = typeof opts.getAccessToken === 'function'
      ? opts.getAccessToken() : '';
    return Object.assign({ apikey: anonKey,
      Authorization: 'Bearer ' + (token || anonKey),
      'Content-Type': 'application/json' }, extra || {});
  }
  function query(filters) {
    var parts = Object.keys(filters || {}).map(function (k) {
      return encodeURIComponent(k) + '=eq.' + encodeURIComponent(filters[k]);
    });
    return parts.length ? '?' + parts.join('&') : '';
  }
  function req(method, path, body, extra) {
    if (!base || !fetchImpl)
      return Promise.reject(new Error('Supabase transport 未設定 url/fetch'));
    return fetchImpl(base + '/rest/v1/' + path, {
      method: method, headers: headers(extra),
      body: body === undefined ? undefined : JSON.stringify(body)
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { /* 非 JSON */ }
        if (!res.ok) {
          var err = new Error('REST ' + method + ' ' + path + ' HTTP ' + res.status);
          err.status = res.status; err.data = data;
          if (res.status === 409) err.code = 'unique';
          throw err;
        }
        return data;
      });
    });
  }
  return {
    select: function (table, filters) {
      return req('GET', table + query(filters) + (query(filters) ? '&' : '?') +
        'select=*');
    },
    insert: function (table, row) {
      return req('POST', table, row, { Prefer: 'return=representation' })
        .then(function (rows) { return Array.isArray(rows) ? rows[0] : rows; });
    },
    update: function (table, filters, patch) {
      return req('PATCH', table + query(filters), patch,
        { Prefer: 'return=representation' });
    }
  };
}

/* ================= adapter ================= */
function createCloudAdapter(opts) {
  opts = opts || {};
  var transport = opts.transport;
  if (!transport) throw new Error('需要注入 transport');
  var actor = isObj(opts.actor) ? opts.actor : {};
  function deny(roles) {
    if (roles.indexOf(actor.role) < 0)
      return { ok: false, code: 'forbidden',
        reason: '權限不足：Studio 雲端草稿只允許製作人（目前 role=' +
          (actor.role || 'anon') + '）' };
    return null;
  }
  function audit(action, detail, at) {
    return transport.insert('studio_audit', {
      id: uid('aud'), actor_user_id: actor.userId || null,
      actor_role: actor.role || 'anon', action: action,
      detail: String(detail || ''), at: nowIso(at)
    }).catch(function () { /* audit 失敗不擋主流程，但不假裝成功 */ });
  }

  function draftRow(draft, at) {
    return {
      id: draft.id, title: draft.title, chapter_uid: draft.chapterUid,
      version: draft.version, status: draft.status,
      pending_approval: !!draft.pendingApproval, body: draft.body,
      body_hash: Core.hashBody(draft.body), origin: draft.origin,
      self_check: clone(draft.selfCheck || {}),
      self_score: draft.selfScore, gemini_score: draft.geminiScore,
      created_at: new Date(draft.createdAt || Date.now()).toISOString(),
      updated_at: nowIso(at)
    };
  }
  function versionRow(draftId, h) {
    return { draft_id: draftId, version: h.version, title: h.title,
      body: h.body, body_hash: h.hash, word_count: h.wordCount,
      pinned: !!h.pinned, kind: h.pinned ? h.kind : null,
      pinned_by: h.pinnedBy || null, pinned_at: h.pinnedAt || null,
      at: h.at || nowIso() };
  }

  /* 存草稿 + 版本歷史同步（append-only）：
     - 先比對雲端既有版本：同版號不同 hash = 衝突，整筆中止、不覆蓋。
     - opts.baseHash：呼叫端上次同步的雲端 body_hash；雲端已被別人
       改過（hash 不等於 baseHash 也不等於本次）= 衝突，不覆蓋。 */
  function saveDraft(draft, saveOpts, at) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    saveOpts = saveOpts || {};
    if (!isObj(draft)) return Promise.resolve({ ok: false, reason: '沒有草稿' });
    var clean = Core.sanitizeDraft(draft, { keepLocalState: true });
    return Promise.all([
      transport.select('studio_drafts', { id: clean.id }),
      transport.select('studio_versions', { draft_id: clean.id })
    ]).then(function (res) {
      var existing = res[0][0] || null, cloudVersions = res[1];
      var byVersion = {};
      cloudVersions.forEach(function (v) { byVersion[v.version] = v; });
      var conflicts = [];
      clean.history.forEach(function (h) {
        var cv = byVersion[h.version];
        if (cv && cv.body_hash !== h.hash)
          conflicts.push({ version: h.version, localHash: h.hash,
            cloudHash: cv.body_hash });
      });
      var newHash = Core.hashBody(clean.body);
      if (existing && saveOpts.baseHash &&
          existing.body_hash !== saveOpts.baseHash &&
          existing.body_hash !== newHash)
        conflicts.push({ version: null, localHash: newHash,
          cloudHash: existing.body_hash, baseHash: saveOpts.baseHash });
      if (conflicts.length) {
        return audit('save-conflict', clean.id + ' 衝突 ' +
          JSON.stringify(conflicts), at).then(function () {
          return { ok: false, code: 'conflict', conflicts: conflicts,
            reason: '版本衝突：雲端已有不同內容，未覆蓋，須人工比對合併' };
        });
      }
      var inserts = clean.history.filter(function (h) {
        return !byVersion[h.version];
      }).map(function (h) {
        return transport.insert('studio_versions', versionRow(clean.id, h));
      });
      /* pinned 升級（reviewed->canon 等）雲端版本列 append-only 不可改：
         以新 audit + 草稿列 pinned 摘要記錄；版本列 kind 以首次上雲為準，
         部署版 schema 另有 studio_version_pins 事件表建議（見 schema 註解）。
         本機 history 的 pinned 仍是權威，loadDraft 時合併 audit 事件。 */
      return Promise.all(inserts).then(function () {
        var row = draftRow(clean, at);
        row.pinned_versions = clean.history.filter(function (h) {
          return h.pinned;
        }).map(function (h) {
          return { version: h.version, kind: h.kind,
            pinnedBy: h.pinnedBy, pinnedAt: h.pinnedAt };
        });
        var write = existing
          ? transport.update('studio_drafts', { id: clean.id }, row)
          : transport.insert('studio_drafts', row);
        return write.then(function () {
          return audit('save-draft', clean.id + ' v' + clean.version +
            ' hash ' + newHash, at);
        }).then(function () {
          return { ok: true, draftId: clean.id, version: clean.version,
            bodyHash: newHash, versionsAppended: inserts.length };
        });
      });
    });
  }

  function rowToDraft(row, versionRows) {
    var pins = {};
    (row.pinned_versions || []).forEach(function (p) { pins[p.version] = p; });
    var history = versionRows.slice()
      .sort(function (a, b) { return a.version - b.version; })
      .map(function (v) {
        var pin = pins[v.version];
        return { version: v.version, title: v.title, body: v.body,
          hash: v.body_hash, at: v.at,
          pinned: !!(v.pinned || pin),
          kind: (pin && pin.kind) || v.kind || null,
          pinnedBy: (pin && pin.pinnedBy) || v.pinned_by || '',
          pinnedAt: (pin && pin.pinnedAt) || v.pinned_at || '' };
      });
    /* 製作人私有雲端 = 本機標記流程的延伸，pinned 沿用；
       但狀態仍經 core sanitize，夾帶 PUBLISHED 等一律降 DRAFT。 */
    return Core.sanitizeDraft({
      id: row.id, title: row.title, chapterUid: row.chapter_uid,
      version: row.version, status: row.status, body: row.body,
      origin: row.origin, selfCheck: row.self_check,
      selfScore: row.self_score, geminiScore: row.gemini_score,
      history: history,
      createdAt: Date.parse(row.created_at) || Date.now(),
      updatedAt: Date.parse(row.updated_at) || Date.now()
    }, { keepLocalState: true });
  }
  function loadDraft(id) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    return Promise.all([
      transport.select('studio_drafts', { id: id }),
      transport.select('studio_versions', { draft_id: id })
    ]).then(function (res) {
      if (!res[0][0]) return { ok: false, reason: '雲端找不到草稿 ' + id };
      var bad = res[1].filter(function (v) {
        return Core.hashBody(v.body) !== v.body_hash;
      });
      if (bad.length) return { ok: false, code: 'hash_mismatch',
        reason: '雲端版本 hash 與正文不符（v' +
          bad.map(function (v) { return v.version; }).join(',v') +
          '），拒絕載入，須人工檢查' };
      return { ok: true, draft: rowToDraft(res[0][0], res[1]) };
    });
  }
  function listDrafts() {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    return transport.select('studio_drafts', {}).then(function (rows) {
      return { ok: true, drafts: rows.map(function (r) {
        return { id: r.id, title: r.title, chapterUid: r.chapter_uid,
          version: r.version, status: r.status, bodyHash: r.body_hash,
          updatedAt: r.updated_at };
      }) };
    });
  }

  /* 複審紀錄上雲（append-only）；manual 紀錄可存備忘但 eligible=false。 */
  function saveReview(draft, input, at) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    var made = createReviewRecord(draft, input, at);
    if (!made.ok) return Promise.resolve(made);
    var r = made.review;
    return transport.insert('studio_reviews', {
      id: r.id, draft_id: r.draftId, version: r.version,
      body_hash: r.bodyHash, score: r.score, reviewer: r.reviewer,
      reviewer_kind: r.reviewerKind, model: r.model,
      rules_version: r.rulesVersion, defects: r.defects,
      run_id: r.runId, manual: r.manual, eligible: r.eligible,
      note: r.note, at: r.at
    }).then(function () {
      return audit('review', r.draftId + ' by ' + r.reviewer + ' score ' +
        r.score + (r.manual ? ' (manual，不可送批准)' : ''), at);
    }).then(function () { return { ok: true, review: r }; });
  }
  function listReviews(draftId) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    return transport.select('studio_reviews', { draft_id: draftId })
      .then(function (rows) {
        return { ok: true, reviews: rows.map(function (r) {
          return { id: r.id, draftId: r.draft_id, version: r.version,
            bodyHash: r.body_hash, score: r.score, reviewer: r.reviewer,
            reviewerKind: r.reviewer_kind, model: r.model,
            rulesVersion: r.rules_version, defects: r.defects,
            runId: r.run_id, manual: r.manual, eligible: r.eligible,
            note: r.note, at: r.at };
        }) };
      });
  }

  /* 備份：exportBundle 匯出全部草稿+版本+複審，附 bundle checksum
     （FNV，僅完整性檢查、非安全簽章）。restoreBundle 先驗 checksum
     與每版 hash，再走匯入降級規則（狀態/分數/pinned 不信任），
     然後逐筆 saveDraft（衝突不覆蓋，逐筆回報）。 */
  function bundleChecksum(bundle) {
    return Core.hashBody(JSON.stringify(bundle.drafts) +
      JSON.stringify(bundle.reviews));
  }
  function exportBundle(at) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    return Promise.all([
      transport.select('studio_drafts', {}),
      transport.select('studio_versions', {}),
      transport.select('studio_reviews', {})
    ]).then(function (res) {
      var drafts = res[0].map(function (row) {
        return rowToDraft(row, res[1].filter(function (v) {
          return v.draft_id === row.id;
        }));
      });
      var bundle = { format: 'astra-studio-bundle-v1',
        exportedAt: nowIso(at), drafts: drafts,
        reviews: res[2] };
      bundle.checksum = bundleChecksum(bundle);
      return audit('export-bundle', drafts.length + ' drafts', at)
        .then(function () { return { ok: true, bundle: bundle }; });
    });
  }
  function restoreBundle(bundle, at) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    if (!isObj(bundle) || bundle.format !== 'astra-studio-bundle-v1' ||
        !Array.isArray(bundle.drafts))
      return Promise.resolve({ ok: false, reason: '備份格式不對' });
    if (bundle.checksum !== bundleChecksum(bundle))
      return Promise.resolve({ ok: false, code: 'checksum_mismatch',
        reason: '備份 checksum 不符，拒絕還原' });
    var badHash = [];
    bundle.drafts.forEach(function (dr) {
      (dr.history || []).forEach(function (h) {
        if (h.hash && Core.hashBody(h.body) !== h.hash)
          badHash.push(dr.id + ' v' + h.version);
      });
    });
    if (badHash.length)
      return Promise.resolve({ ok: false, code: 'hash_mismatch',
        reason: '備份內版本 hash 不符：' + badHash.join(', ') + '，拒絕還原' });
    /* 降級：sanitizeImport 清狀態/分數、unpin 宣稱並 audit。 */
    var downgraded = Core.sanitizeImport(bundle.drafts);
    var results = [];
    var chain = Promise.resolve();
    downgraded.forEach(function (dr) {
      chain = chain.then(function () {
        return saveDraft(dr, {}, at).then(function (r) {
          results.push({ draftId: dr.id, ok: r.ok,
            code: r.code || null, reason: r.reason || null });
        });
      });
    });
    return chain.then(function () {
      return audit('restore-bundle', JSON.stringify(results), at);
    }).then(function () {
      return { ok: results.every(function (r) { return r.ok; }),
        results: results, drafts: downgraded,
        note: '還原一律降回 DRAFT、清分數、unpin，須重新自檢/複審' };
    });
  }

  /* AI 生成直入庫：generator 回傳直接經 core.ingestAiDraft（強制 DRAFT、
     清分數）-> snapshot -> 上雲，不經人工複製貼上。generator 可 async。 */
  function ingestFromGenerator(generator, job, at) {
    var d = deny(['producer', 'ai_operator']); if (d) return Promise.resolve(d);
    if (typeof generator !== 'function')
      return Promise.resolve({ ok: false, reason: '需要 generator 函式' });
    return Promise.resolve()
      .then(function () { return generator(job || {}); })
      .then(function (payload) {
        if (!isObj(payload) || !String(payload.body || '').trim())
          return { ok: false, reason: 'generator 回傳空正文，未入庫' };
        var draft = Core.ingestAiDraft(payload, at);
        Core.snapshotVersion(draft, at);
        /* ai_operator 不能直接 saveDraft（producer 限定）時，草稿仍回傳
           本機佇列；producer 身分則直接上雲。 */
        if (actor.role !== 'producer')
          return { ok: true, draft: draft, cloud: null,
            note: 'ai_operator 產生 DRAFT，未上雲（待製作人存入）' };
        return saveDraft(draft, {}, at).then(function (r) {
          return { ok: r.ok, draft: draft, cloud: r,
            reason: r.reason || null };
        });
      })
      .catch(function (e) {
        return { ok: false, reason: 'generator 失敗：' +
          String(e && e.message || e) };
      });
  }

  /* ===== 創作任務佇列（雲端狀態）=====
     idempotencyKey 唯一：重複 enqueue 回既有 job，不重複生成。
     claim 發 lease+token；heartbeat 續 lease；lease 過期他人可接手；
     舊 token（被接手後）complete/fail 一律拒，防重複生成/覆寫。
     complete 冪等：已 DONE 回既有 draftId，不再生成。 */
  var MAX_ATTEMPTS = 3;
  function jobView(r) {
    return { id: r.id, brief: r.brief, kind: r.kind, status: r.status,
      attempts: r.attempts, idempotencyKey: r.idempotency_key,
      draftId: r.draft_id, error: r.error,
      leaseOwner: r.lease_owner, leaseUntil: r.lease_until,
      createdAt: r.created_at, updatedAt: r.updated_at };
  }
  function enqueueJob(input, at) {
    var d = deny(['producer']); if (d) return Promise.resolve(d);
    input = isObj(input) ? input : {};
    if (!String(input.brief || '').trim())
      return Promise.resolve({ ok: false, reason: 'brief 是空的' });
    var key = String(input.idempotencyKey || '').trim() || uid('idem');
    return transport.select('studio_jobs', { idempotency_key: key })
      .then(function (rows) {
        if (rows[0]) return { ok: true, job: jobView(rows[0]),
          deduplicated: true };
        var row = { id: uid('job'), brief: String(input.brief),
          kind: String(input.kind || 'story'), status: 'QUEUED',
          attempts: 0, idempotency_key: key, draft_id: null, error: null,
          lease_owner: null, lease_token: null, lease_until: null,
          created_at: nowIso(at), updated_at: nowIso(at) };
        return transport.insert('studio_jobs', row)
          .then(function () {
            return audit('job-enqueue', row.id + ' key=' + key, at);
          })
          .then(function () { return { ok: true, job: jobView(row) }; })
          .catch(function (e) {
            if (e.code !== 'unique') throw e;
            return transport.select('studio_jobs',
              { idempotency_key: key }).then(function (rows2) {
              return { ok: true, job: jobView(rows2[0]),
                deduplicated: true };
            });
          });
      });
  }
  function claimJob(workerId, leaseMs, at) {
    var d = deny(['producer', 'ai_operator']); if (d) return Promise.resolve(d);
    var now = at ? new Date(at).getTime() : Date.now();
    var leaseUntil = new Date(now + (leaseMs || 60000)).toISOString();
    return transport.select('studio_jobs', {}).then(function (rows) {
      var candidate = rows.filter(function (r) {
        return r.status === 'QUEUED' ||
          (r.status === 'RUNNING' && r.lease_until &&
            Date.parse(r.lease_until) <= now);
      }).sort(function (a, b) {
        return String(a.created_at).localeCompare(String(b.created_at));
      })[0];
      if (!candidate) return { ok: true, job: null, note: '沒有可接手的任務' };
      var token = uid('lease');
      var resumed = candidate.status === 'RUNNING';
      return transport.update('studio_jobs', { id: candidate.id }, {
        status: 'RUNNING', lease_owner: String(workerId || actor.userId || ''),
        lease_token: token, lease_until: leaseUntil,
        attempts: (candidate.attempts || 0) + 1,
        updated_at: nowIso(at)
      }).then(function (changed) {
        return audit('job-claim', candidate.id + (resumed ? ' lease過期接手' : ''),
          at).then(function () {
          return { ok: true, job: jobView(changed[0]), leaseToken: token,
            resumed: resumed };
        });
      });
    });
  }
  function withLease(jobId, leaseToken, fn) {
    return transport.select('studio_jobs', { id: jobId }).then(function (rows) {
      var job = rows[0];
      if (!job) return { ok: false, reason: '找不到任務 ' + jobId };
      if (job.status === 'DONE') return fn(job, true);
      if (job.status !== 'RUNNING' || job.lease_token !== leaseToken)
        return { ok: false, code: 'lease_lost',
          reason: 'lease 已失效或被接手，舊 worker 不可再寫入（防重複生成）' };
      return fn(job, false);
    });
  }
  function heartbeat(jobId, leaseToken, leaseMs, at) {
    var d = deny(['producer', 'ai_operator']); if (d) return Promise.resolve(d);
    var now = at ? new Date(at).getTime() : Date.now();
    return withLease(jobId, leaseToken, function (job, done) {
      if (done) return { ok: false, reason: '任務已完成' };
      return transport.update('studio_jobs', { id: jobId }, {
        lease_until: new Date(now + (leaseMs || 60000)).toISOString(),
        updated_at: nowIso(at)
      }).then(function (changed) {
        return { ok: true, job: jobView(changed[0]) };
      });
    });
  }
  /* complete：payload 經 ingestAiDraft 入庫（producer 上雲）後標 DONE。
     已 DONE 直接回既有 draftId（冪等，不重複生成/入庫）。 */
  function completeJob(jobId, leaseToken, payload, at) {
    var d = deny(['producer', 'ai_operator']); if (d) return Promise.resolve(d);
    return withLease(jobId, leaseToken, function (job, done) {
      if (done) return { ok: true, job: jobView(job),
        deduplicated: true, note: '已完成，回既有草稿，不重複生成' };
      if (!isObj(payload) || !String(payload.body || '').trim())
        return { ok: false, reason: '生成結果空正文，未完成任務' };
      var draft = Core.ingestAiDraft(payload, at);
      Core.snapshotVersion(draft, at);
      var save = actor.role === 'producer'
        ? saveDraft(draft, {}, at)
        : Promise.resolve({ ok: true, note: 'ai_operator 未上雲' });
      return save.then(function (r) {
        if (!r.ok) return r;
        return transport.update('studio_jobs', { id: jobId }, {
          status: 'DONE', draft_id: draft.id, error: null,
          lease_owner: null, lease_token: null, lease_until: null,
          updated_at: nowIso(at)
        }).then(function (changed) {
          return audit('job-done', jobId + ' -> draft ' + draft.id +
            '（DRAFT，未自動發布）', at).then(function () {
            return { ok: true, job: jobView(changed[0]), draft: draft };
          });
        });
      });
    });
  }
  function failJob(jobId, leaseToken, error, at) {
    var d = deny(['producer', 'ai_operator']); if (d) return Promise.resolve(d);
    return withLease(jobId, leaseToken, function (job, done) {
      if (done) return { ok: false, reason: '任務已完成，不可標失敗' };
      var exhausted = (job.attempts || 0) >= MAX_ATTEMPTS;
      return transport.update('studio_jobs', { id: jobId }, {
        status: exhausted ? 'FAILED' : 'QUEUED',
        error: String(error || 'unknown'),
        lease_owner: null, lease_token: null, lease_until: null,
        updated_at: nowIso(at)
      }).then(function (changed) {
        return audit('job-fail', jobId + ' ' + String(error || '') +
          (exhausted ? '（達重試上限）' : '（可重試）'), at)
          .then(function () {
            return { ok: true, job: jobView(changed[0]),
              retryable: !exhausted };
          });
      });
    });
  }

  return { saveDraft: saveDraft, loadDraft: loadDraft,
    listDrafts: listDrafts, saveReview: saveReview,
    listReviews: listReviews, exportBundle: exportBundle,
    restoreBundle: restoreBundle,
    ingestFromGenerator: ingestFromGenerator,
    enqueueJob: enqueueJob, claimJob: claimJob, heartbeat: heartbeat,
    completeJob: completeJob, failJob: failJob };
}

var api = { createCloudAdapter: createCloudAdapter,
  createFakeTransport: createFakeTransport,
  createSupabaseTransport: createSupabaseTransport,
  createReviewRecord: createReviewRecord,
  isReviewCurrent: isReviewCurrent, isReviewEligible: isReviewEligible,
  latestEligibleReview: latestEligibleReview,
  submitWithReview: submitWithReview,
  returnForRevision: returnForRevision,
  REVIEW_RULES_VERSION: REVIEW_RULES_VERSION };
global.AstraStudioCloud = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
