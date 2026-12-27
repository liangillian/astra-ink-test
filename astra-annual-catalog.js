/* ASTRA:INK 年度活動 SABC 目錄＋供應鏈（2026-12-21 ABC整合 B/C線；
   測試服本機，未部署、正式服不動、零付費、不重置、不刪資產、無劇透、
   不標驗收）。
   在 astra-annual-events.js（生日/聖誕/跨年/情人/夏季/出道週年本體、
   LIVE 閘門、復刻補參與）之上補齊目錄層：
   - S/A/B/C 分級模板：專輯回歸、巡演、粉絲邀約、私人 LIVE、卡復刻、
     節慶、日常；每模板含劇情/互動/任務/收藏/粉絲邀約/卡/獎勵槽、
     友情/未交往/戀愛適用、主線/日常/限時/復刻/私人/LIVE 分流。
   - 觸發前置：章節/日期/事業/角色/關係/知情，逐項判定給理由。
   - 日期統一來源：池活動只引用 ops.POOL_WINDOWS（經 annual-events），
     專輯/巡演等未定檔期標 TBD 待製作人定，不在本檔發明日期。
   - 供應連 Studio/美術/音樂/授權/驗證：人工勾選不是唯一證據，
     須附證據（審查綁 hash、授權 GREEN 紀錄、測試 runId）才算就緒。
   - 普通自主 vs 重大批准：C 日常普通內容走 A 級自主、B 規格內走 B 級、
     S/專輯/巡演/核心戀愛走 C 級無劇透批准、付費/經濟走 D 級明確批准。
   - 復刻不絕版、不強迫打卡：dailyLoginRequired 永遠 false，
     錯過走補參與窗/復刻輪（沿用 annual-events rerun 語意）。 */
(function (global) {
'use strict';
function req(name, globalName) {
  if (typeof module !== 'undefined' && module.exports &&
      typeof require === 'function') {
    try { return require(name); } catch (e) { return null; }
  }
  return global[globalName] || null;
}
var Annual = req('./astra-annual-events.js', 'AstraAnnualEvents');
var Ops = req('./astra-ops.js', 'AstraOps');
if (!Annual) throw new Error('astra-annual-events.js 必須先載入');

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

var TRACKS = ['main', 'daily', 'limited', 'rerun', 'private', 'live'];
var SLOT_KEYS = ['story', 'interaction', 'task', 'collection',
  'fanInvite', 'card', 'reward'];
function slots(requiredKeys) {
  var out = {};
  SLOT_KEYS.forEach(function (k) {
    out[k] = { required: requiredKeys.indexOf(k) >= 0,
      status: 'EMPTY', ref: null }; });
  return out;
}
function triggers(t) {
  t = t || {};
  return { chapter: t.chapter || null,        /* 前置章節 id */
    dateWindow: t.dateWindow || null,          /* 'pool:<id>' 或 'fixed:MM-DD' 或 'TBD' */
    career: t.career || null,                  /* 事業里程碑 key */
    characters: t.characters || [],            /* 需已登場角色 */
    relationship: t.relationship || 'any',     /* any|friendship|romance-offered */
    knowledge: t.knowledge || [] };            /* 知情前置 key（不提前揭露） */
}
function template(def) {
  def.slots = slots(def.requiredSlots || ['story', 'interaction', 'reward']);
  delete def.requiredSlots;
  def.triggers = triggers(def.triggers);
  def.relationships = { friendship: true, preRomance: 'shared-friendship',
    romance: def.romanceOffered ? 'offered' : 'not-offered' };
  delete def.romanceOffered;
  def.rerun = { annual: def.annual !== false, neverOutOfPrint: true,
    dailyLoginRequired: false,
    catchup: '補參與窗或復刻輪取得，不永久絕版、不強迫打卡' };
  delete def.annual;
  def.rewardAmount = Annual.rewardAmountFor
    ? Annual.rewardAmountFor(def.scale) : null;
  def.rewardCurrency = 'starInk';
  def.supply = { studio: true, art: def.art !== false,
    music: !!def.music, license: true, verification: true };
  delete def.art; delete def.music;
  return def;
}

/* 目錄模板（結構先行，內容待生成審查；無任何模板預設 LIVE）。 */
var TEMPLATES = [
  template({ id: 'album-comeback', name: '專輯回歸', scale: 'S',
    category: 'album', tracks: ['main', 'limited', 'live'],
    requiredSlots: ['story', 'interaction', 'task', 'collection',
      'fanInvite', 'card', 'reward'], romanceOffered: true, music: true,
    triggers: { dateWindow: 'TBD', career: 'album-ready',
      characters: ['陸燼', '白予澈', '夏曜安', '沈律衡'] },
    approval: 'major' }),
  template({ id: 'tour', name: '巡演', scale: 'S', category: 'tour',
    tracks: ['main', 'limited', 'live', 'rerun'],
    requiredSlots: ['story', 'interaction', 'task', 'collection',
      'fanInvite', 'card', 'reward'], romanceOffered: true, music: true,
    triggers: { dateWindow: 'TBD', career: 'tour-ready',
      characters: ['陸燼', '白予澈', '夏曜安', '沈律衡'] },
    approval: 'major' }),
  template({ id: 'fan-meet-invite', name: '粉絲見面邀約', scale: 'A',
    category: 'fan', tracks: ['limited', 'live', 'rerun'],
    requiredSlots: ['interaction', 'task', 'collection', 'fanInvite',
      'card', 'reward'], romanceOffered: false,
    triggers: { dateWindow: 'TBD', career: 'debuted' },
    approval: 'spec' }),
  template({ id: 'private-live', name: '私人 LIVE', scale: 'B',
    category: 'live', tracks: ['private', 'live', 'rerun'],
    requiredSlots: ['interaction', 'collection', 'reward'],
    romanceOffered: true,
    triggers: { dateWindow: 'TBD', relationship: 'any' },
    approval: 'spec' }),
  template({ id: 'card-rerun', name: '限定卡復刻', scale: 'B',
    category: 'card', tracks: ['limited', 'rerun'],
    requiredSlots: ['collection', 'card', 'reward'],
    romanceOffered: false,
    triggers: { dateWindow: 'TBD' }, approval: 'spec' }),
  template({ id: 'festival-daily', name: '節慶日常', scale: 'C',
    category: 'festival', tracks: ['daily', 'rerun'],
    requiredSlots: ['interaction', 'reward'], romanceOffered: true,
    triggers: { dateWindow: 'TBD' }, approval: 'ordinary' }),
  template({ id: 'daily-life', name: '日常陪伴', scale: 'C',
    category: 'daily', tracks: ['daily'], annual: false,
    requiredSlots: ['interaction'], romanceOffered: true,
    triggers: {}, approval: 'ordinary' })
];
function templateById(id) {
  return TEMPLATES.filter(function (t) { return t.id === id; })[0] || null;
}

/* 既有年度本體（annual-events EVENTS）映射到同一目錄視圖，日期不另抄。 */
function coreCatalog() {
  return Annual.EVENTS.map(function (ev) {
    var r = Annual.resolveEvent(ev);
    return { id: ev.id, name: r.name, scale: ev.scale, category: 'annual',
      windowLabel: r.windowLabel || null,
      dateSource: ev.dateSource.type,
      rewardAmount: Annual.rewardAmountFor(ev.scale),
      rewardCurrency: 'starInk',
      tracks: ['limited', 'rerun'].concat(
        ev.scale === 'S' ? ['main', 'live'] : []),
      approval: ev.scale === 'S' ? 'major' : 'spec',
      rerun: ev.rerun, source: 'astra-annual-events' };
  });
}
function catalog() {
  return coreCatalog().concat(TEMPLATES.map(function (t) {
    return { id: t.id, name: t.name, scale: t.scale, category: t.category,
      windowLabel: t.triggers.dateWindow === 'TBD' ? '檔期待製作人定' : null,
      dateSource: 'template', tracks: t.tracks.slice(),
      approval: t.approval, rerun: t.rerun, rewardAmount: t.rewardAmount,
      rewardCurrency: t.rewardCurrency, source: 'astra-annual-catalog' };
  }));
}
function scaleSummary() {
  var out = { S: 0, A: 0, B: 0, C: 0 };
  catalog().forEach(function (c) { if (out[c.scale] !== undefined) out[c.scale]++; });
  return out;
}

/* 觸發前置判定（純函式，後端可重算）。
   state: {chaptersDone:[], career:{}, charactersMet:[],
           world:'friendship'|'preRomance'|'romance', knowledge:{},
           dateStr, poolOpen:{poolId:bool}} */
function evaluateTrigger(templateOrId, state) {
  var t = typeof templateOrId === 'string'
    ? templateById(templateOrId) : templateOrId;
  state = isObj(state) ? state : {};
  if (!t) return { eligible: false, reasons: ['unknown-template'] };
  var reasons = [], tr = t.triggers;
  if (tr.chapter &&
      (state.chaptersDone || []).indexOf(tr.chapter) < 0)
    reasons.push('chapter-not-done:' + tr.chapter);
  if (tr.career && !(state.career && state.career[tr.career]))
    reasons.push('career-not-ready:' + tr.career);
  tr.characters.forEach(function (who) {
    if ((state.charactersMet || []).indexOf(who) < 0)
      reasons.push('character-not-met:' + who);
  });
  tr.knowledge.forEach(function (k) {
    if (!(state.knowledge && state.knowledge[k]))
      reasons.push('knowledge-not-unlocked:' + k);
  });
  if (tr.dateWindow === 'TBD' && !state.producerScheduled)
    reasons.push('date-tbd:檔期待製作人排定，不自行發明日期');
  if (tr.dateWindow && tr.dateWindow.indexOf('pool:') === 0) {
    var poolId = tr.dateWindow.slice(5);
    var pool = Ops ? Ops.POOL_WINDOWS.filter(function (p) {
      return p.id === poolId; })[0] : null;
    if (!pool) reasons.push('pool-ref-missing:' + poolId);
    else if (state.dateStr && Ops.poolPhaseAt) {
      var phase = Ops.poolPhaseAt(pool, state.dateStr);
      if (!phase || phase.phase !== 'open')
        reasons.push('pool-not-open:' + poolId);
    }
  }
  /* 戀愛槽只在戀愛世界線；友情版永遠完整可玩，不強制戀愛。 */
  var world = state.world || 'preRomance';
  var variant = (world === 'romance' &&
    t.relationships.romance === 'offered') ? 'romance' : 'friendship';
  return { eligible: reasons.length === 0, templateId: t.id,
    scale: t.scale, variant: variant, reasons: reasons,
    dailyLoginRequired: false, neverOutOfPrint: true };
}

/* 供應就緒：證據制，人工勾選（checked:true）單獨不算。
   evidence: {studio:{reviewScore,reviewHash,contentHash,runId},
     art:{license:'GREEN'|'YELLOW'|'RED', assetIds:[]},
     music:{license, trackIds:[]}, verification:{testRunId, passed},
     manualChecked:bool} */
function supplyReadiness(templateOrId, evidence) {
  var t = typeof templateOrId === 'string'
    ? templateById(templateOrId) : templateOrId;
  evidence = isObj(evidence) ? evidence : {};
  if (!t) return { ok: false, missing: ['unknown-template'] };
  var missing = [];
  var st = evidence.studio || {};
  if (!(st.reviewScore >= 85) || !st.reviewHash ||
      st.reviewHash !== st.contentHash || !st.runId)
    missing.push('studio-review:須真複審>=85綁hash附runId');
  if (t.supply.art) {
    var art = evidence.art || {};
    if (art.license !== 'GREEN' ||
        !(Array.isArray(art.assetIds) && art.assetIds.length))
      missing.push('art-license:美術授權須GREEN且有資產清單');
  }
  if (t.supply.music) {
    var mu = evidence.music || {};
    if (mu.license !== 'GREEN' ||
        !(Array.isArray(mu.trackIds) && mu.trackIds.length))
      missing.push('music-license:音樂授權須GREEN且有曲目清單');
  }
  var vf = evidence.verification || {};
  if (!vf.testRunId || vf.passed !== true)
    missing.push('verification:須測試runId且通過');
  if (evidence.manualChecked && missing.length)
    missing.push('manual-checkbox-only:人工勾選非唯一證據');
  return { ok: missing.length === 0, templateId: t.id, scale: t.scale,
    missing: missing,
    route: routeApproval(t, evidence) };
}
/* 普通自主 vs 重大批准路由（對齊 autonomy A/B/C/D）。 */
function routeApproval(templateOrId, evidence) {
  var t = typeof templateOrId === 'string'
    ? templateById(templateOrId) : templateOrId;
  evidence = isObj(evidence) ? evidence : {};
  if (!t) return { tier: 'C', reason: '未知模板保守升級 C' };
  if (evidence.paid || evidence.economyChange)
    return { tier: 'D', reason: '付費/經濟變更須明確批准' };
  if (t.approval === 'major' || t.scale === 'S')
    return { tier: 'C', reason: '重大活動（S/專輯/巡演）須製作人無劇透批准' };
  if (t.approval === 'spec')
    return evidence.approvedSpec
      ? { tier: 'B', reason: '規格已批准，B 級自主排程測試' }
      : { tier: 'C', reason: '無已批准規格，保守升級 C' };
  return { tier: 'A', reason: '普通日常內容 A 級自主（測試先行）' };
}

/* 年度計畫彙總（無劇透：只給 id/規模/檔期狀態/缺項類別）。 */
function planYear(year, evidenceById) {
  evidenceById = isObj(evidenceById) ? evidenceById : {};
  return { year: year, scaleSummary: scaleSummary(),
    items: catalog().map(function (c) {
      var t = templateById(c.id);
      return { id: c.id, scale: c.scale, category: c.category,
        windowLabel: c.windowLabel, tracks: c.tracks,
        approval: c.approval,
        supply: t ? supplyReadiness(t, evidenceById[c.id]).missing
          : ['see-annual-liveGate'],
        neverOutOfPrint: true, dailyLoginRequired: false };
    }),
    note: '檔期 TBD 待製作人定；池日期只引用 ops.POOL_WINDOWS 統一來源' };
}

function validate() {
  var errs = [], seen = {};
  catalog().forEach(function (c) {
    if (seen[c.id]) errs.push('duplicate:' + c.id);
    seen[c.id] = true;
    if (['S', 'A', 'B', 'C'].indexOf(c.scale) < 0)
      errs.push('scale:' + c.id);
    c.tracks.forEach(function (tr) {
      if (TRACKS.indexOf(tr) < 0) errs.push('track:' + c.id + ':' + tr);
    });
    if (c.rerun && c.rerun.dailyLoginRequired !== false)
      errs.push('daily-login:' + c.id);
  });
  TEMPLATES.forEach(function (t) {
    if (t.relationships.friendship !== true)
      errs.push('friendship-incomplete:' + t.id);
  });
  return errs;
}

var api = { TEMPLATES: TEMPLATES, TRACKS: TRACKS, SLOT_KEYS: SLOT_KEYS,
  templateById: templateById, catalog: catalog, coreCatalog: coreCatalog,
  scaleSummary: scaleSummary, evaluateTrigger: evaluateTrigger,
  supplyReadiness: supplyReadiness, routeApproval: routeApproval,
  planYear: planYear, validate: validate };
global.AstraAnnualCatalog = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
