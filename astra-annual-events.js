/* ASTRA:INK 年度活動本體（任務C施工線2，2026-12-21；測試服本機，未部署、
   未接玩家端 UI、不推送、正式服不動、零付費、不重置、不刪資產）。
   統一活動定義表 EVENTS：四人生日、聖誕、跨年、情人節、夏季、出道週年，
   另留可擴充節慶欄位（registerEvent）。
   日期單一來源：
   - 限定池日期只引用 astra-ops.js 的 POOL_WINDOWS（node require /
     browser global AstraOps），本檔不另定義任何池窗口日期；
     階段判定直接委派 ops.poolPhaseAt，公告文字也由同一 EVENTS 表
     加 ops 池標籤/窗口標籤產生，防漂移。
   - 四人生日引用 ops.BIRTHDAYS（以 who 對照），不另抄日期。
   - 出道週年固定 8/12（本模組定義，ops 無結構化欄位）。
   誠實狀態：內容槽位目前只是結構（status EMPTY、ref null），實際劇情/
   互動/任務/收藏/獎勵資產待生成與審查；因此預設沒有任何活動能過
   liveGate，也沒有任何活動標 LIVE。獎勵金額 2026-12-21 依既有
   經濟尺度配置（見 REWARD_AMOUNTS，不再 amount=null 停工）：
   單抽 100／十連 1000 星墨、一般玩家日淨約 852、見面禮 1000；
   A 生日/節慶 500（5 抽，2026-12-21 生日由 B300 調 A500）、
   S 夏季/週年 1000（十連量級）、B 300、C 日常 100（1 抽）。
   九項年度全領合計 5500（4生日x500+3節慶x500+2大型x1000），
   約一般玩家 6.5 天日淨、全年日淨收入約 1.8%，不重開經濟、
   不衝擊抽卡經濟（單抽100/十連1000 不變）；
   屬候選可配置值，重大調整（改量級/新增貨幣）才集中製作人，
   一般微調經 rewardAmounts 覆寫即可，不停工等批。
   伺服器權威：evaluateEligibility / verifyClaimRequest 為純函式
   （吃 dateStr + state，回判定與理由），設計成後端可 require 本檔
   重算；前端判定僅供顯示，正式領獎須後端驗證，本機紀錄只是暫定，
   不假裝已具權威（見 SERVER_AUTHORITY）。
   state 形狀（呼叫端持有，本檔不寫 localStorage、不碰玩家存檔）：
   { world:'friendship'|'preRomance'|'romance',
     events:{ [eventId]:{ status, producerApproved, readiness,
                          historyYears:[], unlockRequires:[] } },
     participation:{ [eventId:occurrenceYear]: record },
     claims:{ [claimKey]: record },
     unlocks:{ [key]: true } } */
(function (global) {
'use strict';

/* ---------- ops 引用（池日期/生日/狀態語意的唯一來源） ---------- */
var Ops = null;
if (typeof module !== 'undefined' && module.exports &&
    typeof require === 'function') {
  try { Ops = require('./astra-ops.js'); } catch (e) { Ops = null; }
}
function getOps() {
  if (Ops) return Ops;
  if (global && global.AstraOps) return global.AstraOps;
  return null;
}
function poolOf(poolId) {
  var ops = getOps(); if (!ops) return null;
  return ops.POOL_WINDOWS.filter(function (p) { return p.id === poolId; })[0] || null;
}
function birthdayOf(who) {
  var ops = getOps(); if (!ops) return null;
  return ops.BIRTHDAYS.filter(function (b) { return b.who === who; })[0] || null;
}

var SERVER_AUTHORITY = Object.freeze({
  frontend: 'display-only',
  formalClaimRequires: 'backend-verification',
  note: '前端日期/輪次/獎勵資格判定僅供顯示；正式領獎須由後端以同一純函式重算驗證，本機紀錄為暫定，不具權威。'
});
var PREVIEW_DAYS = 7;          /* 預告窗：開始前 7 天內（與 ops 預告語意一致） */
var REVIEW_MIN_SCORE = 85;     /* 審查通過門檻，紀錄須綁內容 hash */
var ANNIVERSARY_MD = '08-12';  /* 出道週年固定日 */
var WORLDS = ['friendship', 'preRomance', 'romance'];

/* ---------- 內容槽位工廠（結構先行，資產待生成審查） ---------- */
function slot(required) {
  return { required: !!required, status: 'EMPTY', ref: null };
}
function contentSlots(taskRequired) {
  return {
    story: slot(true),        /* 劇情 */
    interaction: slot(true),  /* 互動（訊息/陪伴） */
    task: slot(taskRequired), /* 任務 */
    collection: slot(true),   /* 收藏（紀事/紀念物） */
    reward: slot(true)        /* 獎勵（以 rewardVerified 驗證） */
  };
}
function relationshipSlots(romanceOffered) {
  return {
    /* 友情版必須完整：未交往/保持距離/工作夥伴都玩得到完整活動。 */
    friendship: { required: true, status: 'EMPTY', ref: null },
    /* 未交往共用友情版內容，不另做一套、不強制戀愛。 */
    preRomance: { required: false, mode: 'shared-friendship', status: 'SHARED', ref: null },
    /* 戀愛世界線專屬槽：只在 romance 世界出現；有提供就必須做完才可 LIVE。 */
    romance: { required: false, offered: !!romanceOffered, status: 'EMPTY', ref: null }
  };
}
/* 年度獎勵尺度（星墨）：見檔頭經濟依據；candidate 可配置，
   覆寫走 readiness/state 的 rewardAmounts，重大改量級才集中。 */
var REWARD_AMOUNTS = Object.freeze({ S: 1000, A: 500, B: 300, C: 100 });
function rewardAmountFor(scale) {
  return REWARD_AMOUNTS[scale] != null ? REWARD_AMOUNTS[scale]
    : REWARD_AMOUNTS.C;
}
function rewards(scale) {
  var amt = rewardAmountFor(scale);
  return [
    { id: 'memorial', kind: 'collection', amount: null, amountRequired: false,
      label: '活動紀念收藏' },
    { id: 'bonus', kind: 'currency', currency: 'starInk', amount: amt,
      amountRequired: true, scale: scale || 'C', candidate: true,
      label: '活動獎勵：星墨 ' + amt }
  ];
}
/* 九項核心年度活動全領合計（經濟影響量測，純函式）。 */
function annualRewardTotal() {
  return EVENTS.reduce(function (sum, ev) {
    return sum + ev.rewards.reduce(function (a, rw) {
      return a + (rw.amountRequired && typeof rw.amount === 'number'
        ? rw.amount : 0);
    }, 0);
  }, 0);
}
function rerunRules(mode) {
  return {
    annual: true,                 /* 每年一輪，occurrenceYear 區分 */
    catchupMode: mode,            /* 'catchup-window' 補參與窗 / 'rerun-round' 次年復刻輪 */
    catchupDays: mode === 'catchup-window' ? 30 : 0,
    dailyLoginRequired: false,    /* 不強迫每日登入，錯過可補 */
    missedNote: '錯過可於補參與窗或復刻輪取得，不永久絕版'
  };
}
function baseEvent(def) {
  def.defaultStatus = 'PLANNED';
  def.content = contentSlots(def.scale === 'S' || def.scale === 'A');
  def.relationships = relationshipSlots(def.romanceOffered);
  delete def.romanceOffered;
  def.rewards = rewards(def.scale);
  def.unlock = { defined: false, requires: [] }; /* 解鎖條件待製作人定義 */
  def.festival = def.festival || { key: def.id, category: 'seasonal', extensible: true };
  return def;
}

/* ---------- 統一活動定義表 ----------
   dateSource 三型：birthday（引用 ops.BIRTHDAYS）、pool（引用
   ops.POOL_WINDOWS 的 id，日期不在本檔）、fixed（週年 8/12）。
   池活動 name 由 ops 池 label 解析（nameSource），不在本檔另抄。 */
var EVENTS = [
  baseEvent({ id: 'birthday-silas', who: '白予澈', name: '白予澈生日', scale: 'A',
    dateSource: { type: 'birthday', who: '白予澈' }, durationDays: 7,
    rerun: rerunRules('catchup-window'), romanceOffered: true,
    festival: { key: 'birthday', category: 'birthday', extensible: true } }),
  baseEvent({ id: 'birthday-nova', who: '夏曜安', name: '夏曜安生日', scale: 'A',
    dateSource: { type: 'birthday', who: '夏曜安' }, durationDays: 7,
    rerun: rerunRules('catchup-window'), romanceOffered: true,
    festival: { key: 'birthday', category: 'birthday', extensible: true } }),
  baseEvent({ id: 'birthday-noir', who: '沈律衡', name: '沈律衡生日', scale: 'A',
    dateSource: { type: 'birthday', who: '沈律衡' }, durationDays: 7,
    rerun: rerunRules('catchup-window'), romanceOffered: true,
    festival: { key: 'birthday', category: 'birthday', extensible: true } }),
  baseEvent({ id: 'birthday-viren', who: '陸燼', name: '陸燼生日', scale: 'A',
    dateSource: { type: 'birthday', who: '陸燼' }, durationDays: 7,
    rerun: rerunRules('catchup-window'), romanceOffered: true,
    festival: { key: 'birthday', category: 'birthday', extensible: true } }),
  baseEvent({ id: 'christmas', name: null, nameSource: 'pool-label', scale: 'A',
    dateSource: { type: 'pool', poolId: 'christmas' },
    rerun: rerunRules('rerun-round'), romanceOffered: true }),
  baseEvent({ id: 'newyear', name: null, nameSource: 'pool-label', scale: 'A',
    dateSource: { type: 'pool', poolId: 'newyear' },
    rerun: rerunRules('rerun-round'), romanceOffered: true }),
  baseEvent({ id: 'valentine', name: null, nameSource: 'pool-label', scale: 'A',
    dateSource: { type: 'pool', poolId: 'valentine' },
    rerun: rerunRules('rerun-round'), romanceOffered: true }),
  baseEvent({ id: 'summer', name: null, nameSource: 'pool-label', scale: 'S',
    dateSource: { type: 'pool', poolId: 'summer' },
    rerun: rerunRules('rerun-round'), romanceOffered: true }),
  baseEvent({ id: 'anniversary', name: '出道週年', scale: 'S',
    dateSource: { type: 'fixed', md: ANNIVERSARY_MD }, durationDays: 14,
    rerun: rerunRules('catchup-window'), romanceOffered: true,
    festival: { key: 'anniversary', category: 'anniversary', extensible: true } })
];
var CORE_IDS = EVENTS.map(function (e) { return e.id; });

function eventById(id) {
  return EVENTS.filter(function (e) { return e.id === id; })[0] || null;
}
/* 解析玩家安全名稱與日期來源實值（池/生日即時讀 ops，防漂移）。 */
function resolveEvent(eventOrId) {
  var ev = typeof eventOrId === 'string' ? eventById(eventOrId) : eventOrId;
  if (!ev) return null;
  var out = {};
  Object.keys(ev).forEach(function (k) { out[k] = ev[k]; });
  var ds = ev.dateSource || {};
  if (ds.type === 'pool') {
    var pool = poolOf(ds.poolId);
    out.pool = pool;
    out.name = pool ? pool.label : (ev.name || ds.poolId);
    out.kind = pool ? pool.kind : null;
    out.windowLabel = pool ? pool.windowLabel : null;
    out.window = pool ? { start: pool.start, end: pool.end } : null;
  } else if (ds.type === 'birthday') {
    var b = birthdayOf(ds.who);
    out.birthday = b;
    out.md = b ? mdFromSlash(b.date) : null;
    out.windowLabel = b ? b.date : null;
  } else if (ds.type === 'fixed') {
    out.md = ds.md;
    out.windowLabel = (+ds.md.slice(0, 2)) + '/' + (+ds.md.slice(3, 5));
  }
  return out;
}

/* ---------- 日期工具（純函式，UTC 日序） ---------- */
function parseDateStr(ds) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ds || ''));
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return { y: y, mo: mo, d: d, md: m[2] + '-' + m[3] };
}
function dayNum(y, mo, d) { return Math.floor(Date.UTC(y, mo - 1, d) / 86400000); }
function dateStrOfDayNum(n) {
  var d = new Date(n * 86400000);
  function z(x) { return ('0' + x).slice(-2); }
  return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate());
}
function mdFromSlash(s) {
  var m = /^(\d+)\/(\d+)$/.exec(String(s || ''));
  if (!m) return null;
  function z(x) { return ('0' + x).slice(-2); }
  return z(+m[1]) + '-' + z(+m[2]);
}
function claimKeyFor(eventId, occurrenceYear, rewardId) {
  var base = eventId + ':' + occurrenceYear; /* 池活動與 ops claimKey 同格式 */
  return rewardId ? base + ':' + rewardId : base;
}

/* ---------- 輪次/階段判定（後端可重算） ----------
   phase: open / preview（開始前7天內）/ catchup（結束後補參與窗）/
   upcoming。池活動完全委派 ops.poolPhaseAt（無 catchup，錯過走復刻輪）。 */
function occurrenceAt(eventOrId, dateStr) {
  var ev = resolveEvent(eventOrId);
  var p = parseDateStr(dateStr);
  if (!ev || !p) return null;
  var today = dayNum(p.y, p.mo, p.d);
  if (ev.dateSource.type === 'pool') {
    var ops = getOps();
    if (!ops || !ev.pool) return null;
    var ph = ops.poolPhaseAt(ev.pool, dateStr);
    if (!ph) return null;
    return { eventId: ev.id, phase: ph.phase, occurrenceYear: ph.occurrenceYear,
      claimKey: ph.claimKey, windowLabel: ph.windowLabel,
      daysLeft: ph.daysLeft != null ? ph.daysLeft : null,
      daysToStart: ph.daysToStart != null ? ph.daysToStart : null,
      startDate: null, endDate: null, catchupEndDate: null };
  }
  if (!ev.md) return null;
  var mo = +ev.md.slice(0, 2), d = +ev.md.slice(3, 5);
  var dur = ev.durationDays || 7;
  var catchupDays = (ev.rerun && ev.rerun.catchupDays) || 0;
  var best = null;
  [p.y - 1, p.y, p.y + 1].forEach(function (y) {
    var start = dayNum(y, mo, d), end = start + dur - 1;
    var catchEnd = end + catchupDays;
    var cand = null;
    if (today >= start && today <= end)
      cand = { phase: 'open', occurrenceYear: y, daysLeft: end - today };
    else if (catchupDays && today > end && today <= catchEnd)
      cand = { phase: 'catchup', occurrenceYear: y, daysLeft: catchEnd - today };
    else if (today < start && start - today <= PREVIEW_DAYS)
      cand = { phase: 'preview', occurrenceYear: y, daysToStart: start - today };
    else if (today < start)
      cand = { phase: 'upcoming', occurrenceYear: y, daysToStart: start - today };
    if (!cand) return;
    cand.startDay = start; cand.endDay = end; cand.catchEndDay = catchEnd;
    /* 優先序：open/catchup/preview 勝 upcoming；同級取最近。 */
    var rank = { open: 0, catchup: 1, preview: 2, upcoming: 3 };
    if (!best || rank[cand.phase] < rank[best.phase] ||
        (rank[cand.phase] === rank[best.phase] &&
         (cand.daysToStart || 0) < (best.daysToStart || 0))) best = cand;
  });
  if (!best) return null;
  return { eventId: ev.id, phase: best.phase, occurrenceYear: best.occurrenceYear,
    claimKey: claimKeyFor(ev.id, best.occurrenceYear),
    windowLabel: ev.windowLabel,
    daysLeft: best.daysLeft != null ? best.daysLeft : null,
    daysToStart: best.daysToStart != null ? best.daysToStart : null,
    startDate: dateStrOfDayNum(best.startDay),
    endDate: dateStrOfDayNum(best.endDay),
    catchupEndDate: catchupDays ? dateStrOfDayNum(best.catchEndDay) : null };
}
function isRerun(eventId, occurrenceYear, historyYears) {
  var ops = getOps();
  if (ops && ops.isRerunOccurrence)
    return ops.isRerunOccurrence(eventId, occurrenceYear, historyYears || []);
  return false;
}

/* ---------- 狀態機（沿用 ops STATUSES 語意） ---------- */
var TRANSITIONS = {
  'IDEA': ['PLANNED', 'BLOCKED'],
  'PLANNED': ['WRITING', 'BLOCKED'],
  'WRITING': ['STORY REVIEW', 'BLOCKED'],
  'STORY REVIEW': ['STORY READY', 'WRITING', 'BLOCKED'],
  'STORY READY': ['ASSET PENDING', 'IMPLEMENTING', 'BLOCKED'],
  'ASSET PENDING': ['IMPLEMENTING', 'BLOCKED'],
  'IMPLEMENTING': ['TESTING', 'BLOCKED'],
  'TESTING': ['TEST PASSED', 'IMPLEMENTING', 'BLOCKED'],
  'TEST PASSED': ['RELEASE READY', 'BLOCKED'],
  'RELEASE READY': ['SCHEDULED', 'BLOCKED'],
  'SCHEDULED': ['LIVE', 'BLOCKED'],
  'LIVE': ['ENDED', 'BLOCKED'],
  'ENDED': ['RERUN', 'ARCHIVED'],
  'RERUN': ['ENDED', 'ARCHIVED', 'BLOCKED'],
  'ARCHIVED': ['RERUN'],
  'BLOCKED': ['PLANNED', 'IMPLEMENTING', 'TESTING']
};
var APPROVAL_REQUIRED = ['RELEASE READY', 'SCHEDULED', 'LIVE', 'RERUN'];

/* ---------- LIVE 閘門 ----------
   readiness（製作人/後端持有，玩家端不露）：
   { status, producerApproved, contentHash,
     content:{story:{status,ref},interaction,task,collection},
     review:{score,hash} 或 reviews:[{score,hash}],
     assetsReady / assets:{ready,missing:[]},
     unlockDefined / unlock:{defined,requires},
     rewardVerified, rewardAmounts:{bonus:n},
     relationships:{friendship:{status},romance:{status}} }
   只有標題與日期（預設槽位）一律擋下並逐項列缺項。 */
function liveGate(eventOrId, readiness) {
  var ev = resolveEvent(eventOrId);
  var r = readiness || {};
  var missing = [];
  function miss(code, label) { missing.push({ code: code, label: label }); }
  if (!ev) {
    return { ok: false, canLive: false, eventId: null,
      missing: [{ code: 'unknown-event', label: '未知活動' }] };
  }
  if (ev.dateSource.type === 'pool' && !ev.pool)
    miss('pool-ref-missing', '限定池引用不存在於 ops.POOL_WINDOWS');
  if (ev.dateSource.type === 'birthday' && !ev.birthday)
    miss('birthday-ref-missing', '生日引用不存在於 ops.BIRTHDAYS');
  var status = r.status || ev.defaultStatus;
  var ops = getOps();
  if (ops && ops.STATUSES.indexOf(status) < 0)
    miss('unknown-status', '未知狀態：' + status);
  else if (status !== 'SCHEDULED' && status !== 'RELEASE READY' &&
           status !== 'ENDED' && status !== 'ARCHIVED')
    miss('status-not-schedulable', '狀態須先走到 RELEASE READY/SCHEDULED（目前 ' + status + '）');
  if (r.producerApproved !== true)
    miss('producer-approval', '未經製作人批准不可 LIVE');
  /* 內容完成：必填槽 READY 且有 ref（只有標題日期不算）。 */
  var content = r.content || {};
  ['story', 'interaction', 'task', 'collection'].forEach(function (k) {
    var def = ev.content[k];
    if (!def || !def.required) return;
    var c = content[k] || def;
    if (c.status !== 'READY' || !c.ref)
      miss('content-' + k, '內容未完成：' + k);
  });
  /* 關係槽：友情版完整必填；戀愛版有提供就必須完成。 */
  var rel = r.relationships || {};
  var fr = rel.friendship || ev.relationships.friendship;
  if (fr.status !== 'READY' || !fr.ref)
    miss('relationship-friendship', '友情版內容未完成（不強制戀愛，友情版須完整）');
  var ro = rel.romance || ev.relationships.romance;
  if (ev.relationships.romance.offered && ro.status !== 'NOT_OFFERED' &&
      (ro.status !== 'READY' || !ro.ref))
    miss('relationship-romance', '戀愛世界線內容已提供但未完成');
  /* 審查：>=85 且紀錄綁目前內容 hash（舊 hash 不沿用）。 */
  var reviews = r.reviews || (r.review ? [r.review] : []);
  if (!reviews.length) miss('review-missing', '無審查紀錄');
  else {
    if (reviews.some(function (x) { return !(x && x.score >= REVIEW_MIN_SCORE); }))
      miss('review-score', '審查未達 ' + REVIEW_MIN_SCORE + ' 分');
    if (!r.contentHash || reviews.some(function (x) {
          return !x || !x.hash || x.hash !== r.contentHash; }))
      miss('review-hash-mismatch', '審查紀錄未綁目前內容 hash');
  }
  /* 資產就緒。 */
  var assetsOk = r.assetsReady === true ||
    (r.assets && r.assets.ready === true &&
     !(r.assets.missing && r.assets.missing.length));
  if (!assetsOk) miss('assets', '資產未就緒');
  /* 解鎖條件已定義。 */
  var unlockOk = r.unlockDefined === true || (r.unlock && r.unlock.defined === true);
  if (!unlockOk) miss('unlock-conditions', '解鎖條件未定義');
  /* 獎勵驗證 + 金額定案。 */
  if (r.rewardVerified !== true) miss('reward-verification', '獎勵未驗證');
  ev.rewards.forEach(function (rw) {
    if (!rw.amountRequired) return;
    var amt = (r.rewardAmounts && r.rewardAmounts[rw.id] != null)
      ? r.rewardAmounts[rw.id] : rw.amount;
    if (!(typeof amt === 'number' && amt >= 0))
      miss('reward-amount-' + rw.id, '獎勵金額未定案：' + rw.id);
  });
  return { ok: missing.length === 0, canLive: missing.length === 0,
    eventId: ev.id, status: status, missing: missing };
}
function canTransition(eventOrId, from, to, ctx) {
  ctx = ctx || {};
  var ops = getOps();
  if (ops && (ops.STATUSES.indexOf(from) < 0 || ops.STATUSES.indexOf(to) < 0))
    return { ok: false, reason: '未知狀態', missing: [] };
  if (!TRANSITIONS[from] || TRANSITIONS[from].indexOf(to) < 0)
    return { ok: false, reason: '不允許的狀態轉換：' + from + ' → ' + to, missing: [] };
  if (APPROVAL_REQUIRED.indexOf(to) >= 0 && ctx.producerApproved !== true)
    return { ok: false, reason: '未經製作人批准不可進入 ' + to, missing: [] };
  if (to === 'LIVE' || to === 'RERUN') {
    var readiness = ctx.readiness || {};
    if (readiness.status == null) readiness = Object.assign({}, readiness, { status: from });
    if (readiness.producerApproved == null)
      readiness = Object.assign({}, readiness, { producerApproved: ctx.producerApproved });
    var gate = liveGate(eventOrId, readiness);
    if (!gate.ok)
      return { ok: false, reason: 'LIVE 閘門未通過', missing: gate.missing };
  }
  return { ok: true, reason: null, missing: [] };
}

/* ---------- 關係世界線 ---------- */
function worldOf(state) {
  var w = state && (state.world || state.relationship);
  if (w === 'romance' || w === '戀愛') return 'romance';
  if (w === 'friendship' || w === '友情') return 'friendship';
  return 'preRomance';
}
function variantFor(ev, state, requested) {
  var world = worldOf(state);
  if (requested === 'romance' && world !== 'romance')
    return { ok: false, variant: null, reason: 'worldline-isolation' };
  if (world === 'romance' && ev.relationships.romance.offered &&
      requested !== 'friendship')
    return { ok: true, variant: 'romance', reason: null };
  return { ok: true, variant: 'friendship', reason: null };
}

/* ---------- 資格判定（純函式，後端可重算） ---------- */
function eventState(state, eventId) {
  return (state && state.events && state.events[eventId]) || {};
}
function historyYearsOf(state, eventId) {
  var es = eventState(state, eventId);
  if (Array.isArray(es.historyYears)) return es.historyYears.slice();
  var years = [];
  Object.keys((state && state.participation) || {}).forEach(function (k) {
    var rec = state.participation[k];
    if (rec && rec.eventId === eventId &&
        years.indexOf(rec.occurrenceYear) < 0) years.push(rec.occurrenceYear);
  });
  return years;
}
function evaluateEligibility(input) {
  input = input || {};
  var ev = resolveEvent(input.eventId);
  var state = input.state || {};
  var action = input.action || 'participate';
  var reasons = [];
  function out(eligible, occ, extra) {
    var base = { eligible: eligible, action: action,
      eventId: ev ? ev.id : null, date: input.dateStr || null,
      occurrence: occ || null,
      claimKey: occ ? claimKeyFor(ev.id, occ.occurrenceYear, input.rewardId) : null,
      reasons: reasons, authority: SERVER_AUTHORITY };
    return Object.assign(base, extra || {});
  }
  if (!ev) { reasons.push('unknown-event'); return out(false, null); }
  var occ = occurrenceAt(ev, input.dateStr);
  if (!occ) { reasons.push('invalid-date-or-source'); return out(false, null); }
  var es = eventState(state, ev.id);
  var status = es.status || ev.defaultStatus;
  var variant = variantFor(ev, state, input.variant);
  if (!variant.ok) reasons.push(variant.reason);
  var inWindow = occ.phase === 'open' || occ.phase === 'catchup';
  if (!inWindow) reasons.push('not-in-window:' + occ.phase);
  if (occ.phase === 'open' && status !== 'LIVE' && status !== 'RERUN')
    reasons.push('not-live:' + status);
  if (occ.phase === 'catchup' && status !== 'ENDED' && status !== 'LIVE' &&
      status !== 'RERUN' && status !== 'ARCHIVED')
    reasons.push('catchup-not-available:' + status);
  var requires = es.unlockRequires || ev.unlock.requires || [];
  requires.forEach(function (k) {
    if (!state.unlocks || state.unlocks[k] !== true)
      reasons.push('unlock-not-met:' + k);
  });
  var partKey = claimKeyFor(ev.id, occ.occurrenceYear);
  var participated = !!(state.participation && state.participation[partKey]);
  if (action === 'claim') {
    if (!participated) reasons.push('not-participated');
    var reward = ev.rewards.filter(function (x) {
      return x.id === (input.rewardId || 'memorial'); })[0];
    if (!reward) reasons.push('unknown-reward');
    else if (reward.amountRequired) {
      var amt = (es.rewardAmounts && es.rewardAmounts[reward.id] != null)
        ? es.rewardAmounts[reward.id] : reward.amount;
      if (!(typeof amt === 'number' && amt >= 0))
        reasons.push('reward-amount-pending:' + reward.id);
    }
  }
  return out(reasons.length === 0, occ, {
    variant: variant.variant, status: status,
    isRerun: isRerun(ev.id, occ.occurrenceYear, historyYearsOf(state, ev.id)),
    alreadyParticipated: participated,
    alreadyClaimed: !!(state.claims &&
      state.claims[claimKeyFor(ev.id, occ.occurrenceYear, input.rewardId || 'memorial')])
  });
}
/* 後端驗證入口：同一純函式重算，前端送來的判定不採信。 */
function verifyClaimRequest(payload, serverState, dateStr) {
  payload = payload || {};
  var r = evaluateEligibility({ action: 'claim', eventId: payload.eventId,
    rewardId: payload.rewardId, dateStr: dateStr, state: serverState,
    variant: payload.variant });
  if (payload.claimKey && r.claimKey && payload.claimKey !== r.claimKey)
    r.reasons.push('claim-key-mismatch'), r.eligible = false;
  return r;
}

/* ---------- 參與與領獎（冪等；回新 state，不改輸入） ---------- */
function clone(x) { return JSON.parse(JSON.stringify(x || {})); }
function participate(state, eventId, dateStr, opts) {
  opts = opts || {};
  var next = clone(state);
  next.participation = next.participation || {};
  var check = evaluateEligibility({ action: 'participate', eventId: eventId,
    dateStr: dateStr, state: state || {}, variant: opts.variant });
  if (!check.occurrence)
    return { ok: false, already: false, state: next, record: null,
      reasons: check.reasons, authority: SERVER_AUTHORITY };
  var key = claimKeyFor(eventId, check.occurrence.occurrenceYear);
  if (next.participation[key])
    return { ok: true, already: true, state: next,
      record: next.participation[key], reasons: [], authority: SERVER_AUTHORITY };
  if (!check.eligible)
    return { ok: false, already: false, state: next, record: null,
      reasons: check.reasons, authority: SERVER_AUTHORITY };
  var record = { eventId: eventId, occurrenceYear: check.occurrence.occurrenceYear,
    claimKey: key, variant: check.variant, phase: check.occurrence.phase,
    catchup: check.occurrence.phase === 'catchup',
    isRerun: check.isRerun, participatedAt: dateStr };
  next.participation[key] = record;
  return { ok: true, already: false, state: next, record: record,
    reasons: [], authority: SERVER_AUTHORITY };
}
function claimReward(state, eventId, rewardId, dateStr) {
  rewardId = rewardId || 'memorial';
  var next = clone(state);
  next.claims = next.claims || {};
  var check = evaluateEligibility({ action: 'claim', eventId: eventId,
    rewardId: rewardId, dateStr: dateStr, state: state || {} });
  if (!check.occurrence)
    return { ok: false, alreadyClaimed: false, state: next, record: null,
      reasons: check.reasons, requiresBackendVerification: true,
      authority: SERVER_AUTHORITY };
  var key = claimKeyFor(eventId, check.occurrence.occurrenceYear, rewardId);
  if (next.claims[key])
    return { ok: true, alreadyClaimed: true, state: next,
      record: next.claims[key], reasons: [],
      requiresBackendVerification: true, authority: SERVER_AUTHORITY };
  if (!check.eligible)
    return { ok: false, alreadyClaimed: false, state: next, record: null,
      reasons: check.reasons, requiresBackendVerification: true,
      authority: SERVER_AUTHORITY };
  var ev = resolveEvent(eventId);
  var reward = ev.rewards.filter(function (x) { return x.id === rewardId; })[0];
  var es = eventState(state, eventId);
  var amount = reward.amountRequired
    ? ((es.rewardAmounts && es.rewardAmounts[rewardId] != null)
        ? es.rewardAmounts[rewardId] : reward.amount)
    : null;
  var record = { claimKey: key, eventId: eventId,
    occurrenceYear: check.occurrence.occurrenceYear, rewardId: rewardId,
    kind: reward.kind, amount: amount, claimedAt: dateStr,
    provisional: true, requiresBackendVerification: true };
  next.claims[key] = record;
  return { ok: true, alreadyClaimed: false, state: next, record: record,
    reasons: [], requiresBackendVerification: true, authority: SERVER_AUTHORITY };
}

/* ---------- 歷年歸檔（新年度與舊復刻分開） ---------- */
function archiveByYear(state) {
  var out = {};
  function bucket(y) {
    if (!out[y]) out[y] = { year: y, newEvents: [], rerunEvents: [], claims: [] };
    return out[y];
  }
  Object.keys((state && state.participation) || {}).forEach(function (k) {
    var rec = state.participation[k];
    if (!rec) return;
    var b = bucket(rec.occurrenceYear);
    (rec.isRerun ? b.rerunEvents : b.newEvents).push(rec);
  });
  Object.keys((state && state.claims) || {}).forEach(function (k) {
    var rec = state.claims[k];
    if (rec) bucket(rec.occurrenceYear).claims.push(rec);
  });
  return out;
}

/* ---------- 公告（由同一 EVENTS 表產生，池標籤/窗口同源 ops） ----------
   只含名稱與日期窗，不含內容槽/企劃/解鎖條件。未 LIVE/未批准預告
   的活動不產生公告；池窗口與生日日期為公開資訊，比照 ops 既有提示。 */
function announcementFor(eventOrId, dateStr, state) {
  var ev = resolveEvent(eventOrId);
  if (!ev) return null;
  var occ = occurrenceAt(ev, dateStr);
  if (!occ) return null;
  var es = eventState(state || {}, ev.id);
  var status = es.status || ev.defaultStatus;
  var isBirthdayToday = ev.dateSource.type === 'birthday' &&
    occ.phase === 'open' && occ.startDate === dateStr;
  var visible = status === 'LIVE' || status === 'RERUN' ||
    (status === 'SCHEDULED' && es.producerApproved === true &&
     occ.phase === 'preview') ||
    (status === 'ENDED' && occ.phase === 'catchup') ||
    (ev.dateSource.type === 'pool' &&
     (occ.phase === 'open' || occ.phase === 'preview')) ||
    isBirthdayToday;
  if (!visible) return null;
  var when = ev.dateSource.type === 'pool'
    ? '（' + ev.windowLabel + '）'
    : '（' + (occ.startDate || ev.windowLabel) + '）';
  if (isBirthdayToday && status !== 'LIVE' && status !== 'RERUN')
    return '今天是' + ev.who + '的生日' + when;
  if (occ.phase === 'open')
    return '活動進行中｜' + ev.name + when +
      (occ.daysLeft != null ? '，還剩 ' + occ.daysLeft + ' 天' : '');
  if (occ.phase === 'catchup')
    return '補參與開放中｜' + ev.name + '（至 ' + occ.catchupEndDate + '）';
  if (occ.phase === 'preview')
    return '即將開始｜' + ev.name + when + '，' + occ.daysToStart + ' 天後';
  return null;
}

/* ---------- 玩家端視圖（只露 LIVE/批准預告/生日提示/池階段） ---------- */
function playerEventView(dateStr, state) {
  state = state || {};
  var p = parseDateStr(dateStr);
  if (!p) return { date: null, live: [], preview: [], catchup: [],
    birthdays: [], pools: [], authority: SERVER_AUTHORITY };
  var live = [], preview = [], catchup = [], birthdays = [];
  EVENTS.forEach(function (raw) {
    var ev = resolveEvent(raw);
    var occ = occurrenceAt(ev, dateStr);
    if (!occ) return;
    var es = eventState(state, ev.id);
    var status = es.status || ev.defaultStatus;
    if (ev.dateSource.type === 'birthday' &&
        occ.phase === 'open' && occ.startDate === dateStr)
      birthdays.push({ eventId: ev.id, who: ev.who, date: ev.windowLabel });
    var safe = { id: ev.id, name: ev.name, scale: ev.scale,
      phase: occ.phase, occurrenceYear: occ.occurrenceYear,
      claimKey: occ.claimKey, windowLabel: ev.windowLabel,
      startDate: occ.startDate, endDate: occ.endDate,
      daysLeft: occ.daysLeft, daysToStart: occ.daysToStart,
      rerun: status === 'RERUN' ||
        isRerun(ev.id, occ.occurrenceYear, historyYearsOf(state, ev.id)),
      variant: variantFor(ev, state).variant,
      announcement: announcementFor(ev, dateStr, state) };
    if ((status === 'LIVE' || status === 'RERUN') && occ.phase === 'open')
      live.push(safe);
    else if (status === 'ENDED' && occ.phase === 'catchup') {
      safe.catchupEndDate = occ.catchupEndDate;
      catchup.push(safe);
    } else if (status === 'SCHEDULED' && es.producerApproved === true &&
               occ.phase === 'preview') {
      /* 預告只露標題與日期，不露內容組成。 */
      preview.push({ id: ev.id, name: ev.name, phase: 'preview',
        occurrenceYear: occ.occurrenceYear, windowLabel: ev.windowLabel,
        startDate: occ.startDate, daysToStart: occ.daysToStart,
        announcement: safe.announcement });
    }
  });
  var ops = getOps();
  var pools = ops ? ops.poolStatusesAt(dateStr)
    .filter(function (x) { return x.phase !== 'upcoming'; })
    .map(function (x) {
      return { id: x.id, label: x.label, kind: x.kind,
        windowLabel: x.windowLabel, phase: x.phase,
        occurrenceYear: x.occurrenceYear, claimKey: x.claimKey,
        daysLeft: x.daysLeft != null ? x.daysLeft : null,
        daysToStart: x.daysToStart != null ? x.daysToStart : null,
        rerunNote: x.rerunNote,
        announcement: announcementFor(x.id, dateStr, state) };
    }) : [];
  return { date: dateStr, live: live, preview: preview, catchup: catchup,
    birthdays: birthdays, pools: pools, authority: SERVER_AUTHORITY };
}

/* ---------- 可擴充節慶：驗證後註冊（池活動不得自帶日期） ---------- */
function validateEventDef(def) {
  var errs = [];
  if (!def || !def.id) errs.push('missing-id');
  else if (eventById(def.id)) errs.push('duplicate-id:' + def.id);
  var ops = getOps();
  if (ops && def && def.scale && !ops.SCALES[def.scale])
    errs.push('unknown-scale:' + def.scale);
  var ds = (def && def.dateSource) || {};
  if (ds.type === 'pool') {
    if (!poolOf(ds.poolId)) errs.push('unknown-pool:' + ds.poolId);
    if (def.start || def.end || ds.start || ds.end)
      errs.push('pool-dates-must-come-from-ops');
  } else if (ds.type === 'birthday') {
    if (!birthdayOf(ds.who)) errs.push('unknown-birthday:' + ds.who);
  } else if (ds.type === 'fixed') {
    if (!/^\d{2}-\d{2}$/.test(ds.md || '')) errs.push('invalid-fixed-md');
  } else errs.push('unknown-date-source:' + ds.type);
  if (def && def.rerun && def.rerun.dailyLoginRequired)
    errs.push('daily-login-not-allowed');
  return errs;
}
function registerEvent(def) {
  var errs = validateEventDef(def);
  if (errs.length) return { ok: false, errors: errs, event: null };
  var ev = baseEvent({
    id: def.id, who: def.who || null,
    name: def.name || null,
    nameSource: def.dateSource.type === 'pool' ? 'pool-label' : null,
    scale: def.scale || 'C', dateSource: def.dateSource,
    durationDays: def.durationDays || 7,
    rerun: def.rerun || rerunRules('catchup-window'),
    romanceOffered: !!def.romanceOffered,
    festival: def.festival || { key: def.id, category: 'festival', extensible: true }
  });
  EVENTS.push(ev);
  return { ok: true, errors: [], event: ev };
}
function unregisterEvent(id) {
  if (CORE_IDS.indexOf(id) >= 0) return { ok: false, reason: 'core-event' };
  var i = EVENTS.findIndex(function (e) { return e.id === id; });
  if (i < 0) return { ok: false, reason: 'unknown-event' };
  EVENTS.splice(i, 1);
  return { ok: true };
}

/* ---------- 自我驗證（結構一致性，不宣稱內容完成） ---------- */
function validate() {
  var errs = [];
  var ops = getOps();
  if (!ops) errs.push('ops-missing');
  var seen = {};
  EVENTS.forEach(function (ev) {
    if (seen[ev.id]) errs.push('duplicate-id:' + ev.id);
    seen[ev.id] = true;
    if (ops && !ops.SCALES[ev.scale]) errs.push('scale:' + ev.id);
    ['story', 'interaction', 'task', 'collection', 'reward'].forEach(function (k) {
      if (!ev.content[k]) errs.push('slot:' + ev.id + ':' + k);
    });
    if (!ev.relationships.friendship.required)
      errs.push('friendship-not-required:' + ev.id);
    if (ev.rerun.dailyLoginRequired) errs.push('daily-login:' + ev.id);
    if (ev.dateSource.type === 'pool' && !poolOf(ev.dateSource.poolId))
      errs.push('pool-ref:' + ev.id);
    if (ev.dateSource.type === 'birthday' && !birthdayOf(ev.dateSource.who))
      errs.push('birthday-ref:' + ev.id);
    ev.rewards.forEach(function (rw) {
      if (claimKeyFor(ev.id, 2000, rw.id).indexOf(':2000:') < 0)
        errs.push('claim-key:' + ev.id + ':' + rw.id);
      if (rw.amountRequired &&
          !(typeof rw.amount === 'number' && rw.amount > 0))
        errs.push('reward-amount:' + ev.id + ':' + rw.id);
    });
  });
  if (ops) Object.keys(TRANSITIONS).forEach(function (s) {
    if (ops.STATUSES.indexOf(s) < 0) errs.push('transition-status:' + s);
    TRANSITIONS[s].forEach(function (to) {
      if (ops.STATUSES.indexOf(to) < 0) errs.push('transition-target:' + to);
    });
  });
  return errs;
}

var api = {
  EVENTS: EVENTS, WORLDS: WORLDS, TRANSITIONS: TRANSITIONS,
  PREVIEW_DAYS: PREVIEW_DAYS, REVIEW_MIN_SCORE: REVIEW_MIN_SCORE,
  ANNIVERSARY_MD: ANNIVERSARY_MD, SERVER_AUTHORITY: SERVER_AUTHORITY,
  REWARD_AMOUNTS: REWARD_AMOUNTS, rewardAmountFor: rewardAmountFor,
  annualRewardTotal: annualRewardTotal,
  eventById: eventById, resolveEvent: resolveEvent,
  occurrenceAt: occurrenceAt, claimKeyFor: claimKeyFor, isRerun: isRerun,
  liveGate: liveGate, canTransition: canTransition,
  playerEventView: playerEventView, announcementFor: announcementFor,
  evaluateEligibility: evaluateEligibility,
  verifyClaimRequest: verifyClaimRequest,
  participate: participate, claimReward: claimReward,
  archiveByYear: archiveByYear,
  validateEventDef: validateEventDef, registerEvent: registerEvent,
  unregisterEvent: unregisterEvent, validate: validate
};
global.AstraAnnualEvents = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
