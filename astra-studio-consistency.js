/* ASTRA:INK Studio 長期一致性檢查（2026-12-21 交付準備C，本機未部署）。
   去重（近重複，不只 exact hash）＋角色失真＋時間線＋串檔的純邏輯檢查，
   供自主營運閉環在自檢/複審前先擋、也供長期 audit 掃全庫。
   邊界：不含任何劇情/canon 內容——角色禁語、知情解鎖、時間軸錨點全由
   呼叫端 ctx 注入（製作人/後端權威資料），本檔不發明設定、不給分、
   不代替 Gemini 獨立複審；issue 只回代碼與識別碼，不回正文（無劇透）。 */
(function (global) {
'use strict';
var Core = (typeof module !== 'undefined' && module.exports)
  ? require('./astra-studio-core.js') : global.AstraStudioCore;
if (!Core) throw new Error('astra-studio-core.js 必須先載入');
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/* ---------- 近重複：正規化字元 n-gram Jaccard ---------- */
function normalizeText(body) {
  return String(body || '').toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}
function shingles(body, n) {
  var s = normalizeText(body), size = n || 8, out = {};
  if (s.length <= size) { if (s) out[s] = true; return out; }
  for (var i = 0; i + size <= s.length; i++) out[s.slice(i, i + size)] = true;
  return out;
}
function similarity(a, b, n) {
  var A = shingles(a, n), B = shingles(b, n);
  var ka = Object.keys(A), kb = Object.keys(B);
  if (!ka.length || !kb.length) return 0;
  var inter = 0;
  ka.forEach(function (k) { if (B[k]) inter += 1; });
  return inter / (ka.length + kb.length - inter);
}
var NEAR_DUP_THRESHOLD = 0.92;
/* 在既有草稿中找 exact/near 重複（排除自己）。回 [{id,kind,similarity}] */
function findDuplicates(draft, existing, opts) {
  opts = opts || {};
  var threshold = typeof opts.threshold === 'number'
    ? opts.threshold : NEAR_DUP_THRESHOLD;
  var hash = Core.hashBody(draft && draft.body);
  var out = [];
  (existing || []).forEach(function (d) {
    if (!isObj(d) || d.id === (draft && draft.id)) return;
    if (Core.hashBody(d.body) === hash) {
      out.push({ id: d.id, kind: 'exact', similarity: 1 }); return;
    }
    var sim = similarity(draft && draft.body, d.body, opts.shingleSize);
    if (sim >= threshold)
      out.push({ id: d.id, kind: 'near', similarity: Math.round(sim * 1000) / 1000 });
  });
  return out.sort(function (x, y) { return y.similarity - x.similarity; });
}

/* ---------- 單篇檢查 ----------
   ctx: {
     chapter: number（本篇所在章序，未知給 null 則跳過知情/時間線章序檢查）,
     ownerId, worldlineId: 期望歸屬（串檔檢查）,
     characters: [{ id, name, aliases:[], forbiddenPhrases:[],
                    knowledge:[{ term, unlockChapter }] }],
     timeline: [{ chapter, date:'YYYY-MM-DD' }]（錨點，章序與日期須同向）,
     draftDate: 'YYYY-MM-DD', ageClaims:[{characterId, age, atDate}],
     birthdates: { characterId:'YYYY-MM-DD' },
     existingDrafts: []（近重複比對庫）
   }
   回 { ok, issues:[{code,severity:'block'|'warn',detail}] }；detail 不含正文。 */
function checkDraft(draft, ctx) {
  ctx = isObj(ctx) ? ctx : {};
  var issues = [];
  function add(code, severity, detail) {
    issues.push({ code: code, severity: severity, detail: detail });
  }
  if (!isObj(draft) || !Core.wordCount(draft.body)) {
    add('empty-body', 'block', '正文是空的');
    return { ok: false, issues: issues };
  }
  var body = String(draft.body);
  /* 串檔：歸屬不符（owner/worldline）一律擋，防跨玩家/跨世界線污染。 */
  if (ctx.ownerId && draft.ownerId && draft.ownerId !== ctx.ownerId)
    add('cross-owner', 'block', '草稿 owner 與目標 owner 不符（串檔擋下）');
  if (ctx.worldlineId && draft.worldlineId &&
      draft.worldlineId !== ctx.worldlineId)
    add('cross-worldline', 'block', '草稿 worldline 與目標不符（串檔擋下）');
  if (ctx.ownerId && !draft.ownerId)
    add('owner-missing', 'warn', '草稿未標 owner，入庫前須補歸屬');
  /* 去重（近重複）。 */
  if (Array.isArray(ctx.existingDrafts)) {
    findDuplicates(draft, ctx.existingDrafts, ctx).forEach(function (dup) {
      add(dup.kind === 'exact' ? 'duplicate-exact' : 'duplicate-near',
        'block', '與既有草稿 ' + dup.id + ' ' +
        (dup.kind === 'exact' ? '內容完全相同'
          : '近重複 similarity=' + dup.similarity));
    });
  }
  /* 角色失真：禁語/OOC 標記（清單由 ctx 注入）＋知情提前揭露。 */
  (ctx.characters || []).forEach(function (c) {
    if (!isObj(c)) return;
    (c.forbiddenPhrases || []).forEach(function (phrase) {
      if (phrase && body.indexOf(String(phrase)) >= 0)
        add('character-distortion', 'block',
          '角色 ' + (c.id || c.name || '?') + ' 出現禁語/OOC 標記（' +
          String(phrase).slice(0, 20) + '）');
    });
    (c.knowledge || []).forEach(function (k) {
      if (!isObj(k) || !k.term) return;
      if (typeof ctx.chapter === 'number' &&
          typeof k.unlockChapter === 'number' &&
          ctx.chapter < k.unlockChapter &&
          body.indexOf(String(k.term)) >= 0)
        add('knowledge-leak', 'block',
          '角色 ' + (c.id || c.name || '?') + ' 知情詞彙在第 ' +
          ctx.chapter + ' 章提前出現（解鎖章 ' + k.unlockChapter + '）');
    });
  });
  /* 時間線：錨點章序/日期同向；本篇日期不得倒退於較早章錨點之後。 */
  var anchors = (ctx.timeline || []).filter(isObj).slice()
    .sort(function (x, y) { return x.chapter - y.chapter; });
  for (var i = 1; i < anchors.length; i++) {
    if (anchors[i].date && anchors[i - 1].date &&
        anchors[i].date < anchors[i - 1].date)
      add('timeline-anchor-conflict', 'block',
        '時間軸錨點第 ' + anchors[i - 1].chapter + ' 章日期晚於第 ' +
        anchors[i].chapter + ' 章（設定衝突，待製作人決策）');
  }
  if (typeof ctx.chapter === 'number' && ctx.draftDate) {
    anchors.forEach(function (a) {
      if (a.chapter < ctx.chapter && a.date && ctx.draftDate < a.date)
        add('timeline-regression', 'block',
          '本篇日期早於第 ' + a.chapter + ' 章錨點日期（時間倒退）');
      if (a.chapter > ctx.chapter && a.date && ctx.draftDate > a.date)
        add('timeline-overshoot', 'block',
          '本篇日期晚於第 ' + a.chapter + ' 章錨點日期（時間超前）');
    });
  }
  /* 年齡宣稱 vs 生日（ctx 注入生日；只算整歲，不發明設定）。 */
  (ctx.ageClaims || []).forEach(function (claim) {
    if (!isObj(claim)) return;
    var birth = ctx.birthdates && ctx.birthdates[claim.characterId];
    var at = claim.atDate || ctx.draftDate;
    if (!birth || !at || typeof claim.age !== 'number') return;
    var b = new Date(birth + 'T00:00:00Z'), t = new Date(at + 'T00:00:00Z');
    if (isNaN(b.getTime()) || isNaN(t.getTime())) return;
    var age = t.getUTCFullYear() - b.getUTCFullYear() -
      ((t.getUTCMonth() < b.getUTCMonth() ||
        (t.getUTCMonth() === b.getUTCMonth() &&
         t.getUTCDate() < b.getUTCDate())) ? 1 : 0);
    if (age !== claim.age)
      add('age-mismatch', 'block',
        '角色 ' + claim.characterId + ' 年齡宣稱 ' + claim.age +
        ' 與生日推算 ' + age + ' 不符');
  });
  return { ok: !issues.some(function (x) { return x.severity === 'block'; }),
    issues: issues };
}

/* ---------- 長期全庫 audit（無劇透：只回 id/代碼/計數） ----------
   掃：exact/near 重複對、模擬/未驗證混入排程或 canon、複審 hash 失效、
   佇列孤兒/失效、run 宣稱已排程卻無紀錄、歸屬混雜。 */
function auditLongTerm(store, drafts, ctx) {
  ctx = isObj(ctx) ? ctx : {};
  store = isObj(store) ? store : {};
  drafts = Array.isArray(drafts) ? drafts : [];
  var issues = [];
  function add(code, severity, detail) {
    issues.push({ code: code, severity: severity, detail: detail });
  }
  var byId = {};
  drafts.forEach(function (d) { if (isObj(d)) byId[d.id] = d; });
  for (var i = 0; i < drafts.length; i++) {
    for (var j = i + 1; j < drafts.length; j++) {
      var a = drafts[i], b = drafts[j];
      if (!isObj(a) || !isObj(b)) continue;
      if (Core.hashBody(a.body) === Core.hashBody(b.body)) {
        add('duplicate-exact', 'block', a.id + ' 與 ' + b.id + ' 內容相同');
      } else {
        var sim = similarity(a.body, b.body, ctx.shingleSize);
        if (sim >= (ctx.threshold || NEAR_DUP_THRESHOLD))
          add('duplicate-near', 'warn', a.id + ' 與 ' + b.id +
            ' 近重複 similarity=' + (Math.round(sim * 1000) / 1000));
      }
    }
  }
  var provenance = {};
  drafts.forEach(function (d) {
    if (!isObj(d)) return;
    var mode = d.generationMode || Core.classifyProvenance(d);
    provenance[mode] = (provenance[mode] || 0) + 1;
  });
  var autonomy = isObj(store.autonomy) ? store.autonomy : {};
  (autonomy.testReleases || []).forEach(function (r) {
    if (!isObj(r) || r.status === 'REVOKED') return;
    var d = byId[r.draftId];
    if (!d) { add('release-orphan', 'warn', '排程 ' + r.id + ' 草稿不存在'); return; }
    var mode = d.generationMode || Core.classifyProvenance(d);
    if (mode !== 'real-ai')
      add('simulation-scheduled', 'block',
        '排程 ' + r.id + ' 草稿來源為 ' + mode + '，非真生成不得排程');
    if (r.hash !== Core.hashBody(d.body))
      add('release-hash-stale', 'warn', '排程 ' + r.id + ' hash 與目前正文不符');
  });
  (store.canonReleases || []).forEach(function (r) {
    if (!isObj(r) || r.rolledBack) return;
    var d = byId[r.draftId];
    if (d && (d.generationMode || Core.classifyProvenance(d)) !== 'real-ai' &&
        (d.generationMode || Core.classifyProvenance(d)) !== 'human')
      add('simulation-published', 'block',
        'canon 發布 ' + r.id + ' 草稿來源非真生成/人工');
  });
  (store.reviews || []).forEach(function (r) {
    if (!isObj(r)) return;
    var d = byId[r.draftId];
    if (!d) { add('review-orphan', 'warn', '複審 ' + r.id + ' 草稿不存在'); return; }
    var hash = r.bodyHash || r.hash;
    if (hash && hash !== Core.hashBody(d.body))
      add('review-stale', 'warn', '複審 ' + r.id + ' 綁舊版正文，須重審');
    if (r.eligible === true && !r.runId)
      add('review-unproven-eligible', 'block',
        '複審 ' + r.id + ' 宣稱 eligible 卻無 runId（不採信）');
  });
  (store.queue || []).forEach(function (q) {
    if (!isObj(q) || q.status !== 'PENDING') return;
    var d = byId[q.draftId];
    if (!d) add('queue-orphan', 'warn', '佇列 ' + q.id + ' 草稿不存在');
    else if (q.hash !== Core.hashBody(d.body))
      add('queue-stale', 'warn', '佇列 ' + q.id + ' 內容已改，須重新複審送審');
  });
  (autonomy.runs || []).forEach(function (r) {
    if (!isObj(r)) return;
    if (r.outcome === 'TEST_SCHEDULED' && !r.releaseId)
      add('run-release-missing', 'warn', 'run ' + r.id + ' 宣稱已排程卻無 releaseId');
    if (r.outcome === 'SIMULATION_COMPLETE' && r.releaseId)
      add('simulation-scheduled', 'block', '模擬 run ' + r.id + ' 不得有排程紀錄');
  });
  var owners = {};
  drafts.forEach(function (d) {
    if (isObj(d) && d.ownerId) owners[d.ownerId] = true;
  });
  if (ctx.ownerId && Object.keys(owners).some(function (o) {
    return o !== ctx.ownerId;
  })) add('cross-owner', 'block', '庫內存在非目標 owner 的草稿（串檔）');
  return { ok: !issues.some(function (x) { return x.severity === 'block'; }),
    issues: issues, provenance: provenance,
    counts: { drafts: drafts.length,
      reviews: (store.reviews || []).length,
      queue: (store.queue || []).length,
      testReleases: (autonomy.testReleases || []).length,
      canonReleases: (store.canonReleases || []).length },
    note: '長期 audit 只回代碼/識別碼/計數，不含正文；不給分、不代替複審' };
}

var api = { normalizeText: normalizeText, similarity: similarity,
  findDuplicates: findDuplicates, checkDraft: checkDraft,
  auditLongTerm: auditLongTerm, NEAR_DUP_THRESHOLD: NEAR_DUP_THRESHOLD };
global.AstraStudioConsistency = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
