/* ASTRA:INK 任務B施工線3：作品發行流程＋活動結構觸發（2026-12-21）
   本機新模組，未部署、未改 index.html／studio.html／industry／events 共用檔，
   正式服不動、零付費、無劇透（未解鎖作品不露標題、活動只露玩家可見說明）。
   作品：依 canon 章節解鎖表（Ch4 成立、Ch5 團名、Ch6 首次共同製作、
   Ch8 公開亮相、Ch9 出道曲製作、Ch10 倒數宣傳、Ch11 正式出道發行
   《FIRST ORBIT》六曲、Ch12 初期發展）整批授權，不逐首請示；
   流程 創作→錄製→排練→宣傳→發行→演出，未成立／未出道不提前正式
   發行與正式演出；已合法發行（含舊 industry 已發行紀錄）永不收回，
   章節進度回退或規則變更都不能撤銷。
   活動：結構化觸發（章節／日期窗口／事業階段／角色關係／知情／前置
   活動與作品／週期／補參與寬限／獎勵），主線・日常・限時・復刻・私人
   分類分開；活動不阻塞主線，錯過可補參與或等復刻，不扣分不封鎖；
   獎勵只發本模組紀事收藏，不動星墨／好感（經濟與 B-lite 定案不重開）。
   Studio：規則覆寫存獨立鍵，提案須獨立審查（作者不得自審），只有重大
   變更（作品發行門檻、獎勵、停用已開放活動、章節門檻大幅調整）才集中
   到製作人佇列；小變更審查通過即生效。規則也不能把正式發行提前到
   出道章之前（canon 守門）。
   存檔：玩家鍵 astra-works-events-v1（依玩家隔離）、規則鍵
   astra-studio-rules-v1；其餘存檔（主線進度／core／industry／events）
   只唯讀。整合方式（整合快照統一處理）：在其他 astra-*.js 之後加一行
   <script src="astra-works-events.js?v=..."></script>，入口自動注入
   #ab3-tabs「作品與活動」；製作人旗標（?producer=1 或 astra-producer=1）
   才多出「規則審查」分頁。 */
(function (global) {
'use strict';

var KEY = 'astra-works-events-v1';
var RULES_KEY = 'astra-studio-rules-v1';
var MAIN_SAVE_KEY = 'astra-ink-share-save-v1';
var CORE_KEY = 'astra-core-v2';
var INDUSTRY_KEY = 'astra-industry-v1';
var EVENTS_KEY = 'astra-events-v1';
var PROGRESS_KEY = 'astra-story-progress-v2';
var LEGACY_PROGRESS_KEY = 'astra-storynew-progress-v1';

var CONFIG = {
  candidate: true, /* 候選可配置值，非最終平衡；經 Studio 規則審查調整 */
  formedChapter: 4, debutChapter: 11, growthChapter: 12,
  albumStageChapters: { create: 6, record: 9, rehearsal: 9, promo: 10, release: 11, perform: 11 },
  duoStageChapters: { create: 11, record: 11, rehearsal: 11, promo: 11, release: 11, perform: 11 }
};
var MEMBERS = { lujin: '陸燼', baiyuche: '白予澈', xiayaoan: '夏曜安', shenluheng: '沈律衡' };
var STAGES = [
  { id: 'create', name: '創作', desc: '詞曲與編曲方向定下來，四人一起把歌做成自己的樣子。' },
  { id: 'record', name: '錄製', desc: '進錄音室把正式版本錄好，製作人逐段確認。' },
  { id: 'rehearsal', name: '排練', desc: '編舞、走位與現場演唱一起練到穩。' },
  { id: 'promo', name: '宣傳', desc: '預告、形象與社群節奏排好，讓大家慢慢期待。' },
  { id: 'release', name: '發行', desc: '正式上架，公告發出，ORBIT 第一時間就能聽見。' },
  { id: 'perform', name: '演出', desc: '站上舞台把這首歌唱給現場的大家聽。' }
];
/* 作品目錄：專輯六曲沿用 canon《FIRST ORBIT》曲目與 industry id；
   雙人曲沿用既有定案歌名與組合。2026-12-21 批准：六首雙人歌
   一律完成對應支線（sideStory）即全解鎖（含 SUNDAY/CHECKMATE
   第二版），取消好感 60／80 門檻——本模組不得再以好感擋製作；
   聽歌解鎖旗標由 storynew-flow 完成支線時寫入、index 判定，
   本模組只管出道後製作流程與對應支線對照，不另造解鎖一套。
   發行前置（2026-12-21 補強）：雙人歌製作每一階段都須先完成對應
   支線（讀 reader sideRead/songUnlocks 既有紀錄，不另造旗標），
   未完成不露歌名、不開始製作；階段只能依序推進（創作→錄製→
   排練→宣傳→發行→演出），發行/演出另須已出道（Ch11），
   規則覆寫也不能提前。已開始/已發行者不因門檻補強被收回。 */
var WORKS = [
  { id: 'wrk-ink', title: 'Ink the Stars', kind: 'album', role: '主打', members: ['lujin', 'baiyuche', 'xiayaoan', 'shenluheng'] },
  { id: 'wrk-velvet', title: 'Velvet Eclipse', kind: 'album', role: '陸燼中心', members: ['lujin', 'baiyuche', 'xiayaoan', 'shenluheng'] },
  { id: 'wrk-lunar', title: 'Lunar Code', kind: 'album', role: '白予澈中心', members: ['lujin', 'baiyuche', 'xiayaoan', 'shenluheng'] },
  { id: 'wrk-shine', title: 'Shine Brighter', kind: 'album', role: '夏曜安中心', members: ['lujin', 'baiyuche', 'xiayaoan', 'shenluheng'] },
  { id: 'wrk-silent', title: 'Silent Crown', kind: 'album', role: '沈律衡中心', members: ['lujin', 'baiyuche', 'xiayaoan', 'shenluheng'] },
  { id: 'wrk-orbit', title: 'Orbit Line', kind: 'album', role: '安可', members: ['lujin', 'baiyuche', 'xiayaoan', 'shenluheng'] },
  { id: 'wrk-eclipse', title: 'ECLIPSE', kind: 'duo', role: '雙人曲', members: ['lujin', 'baiyuche'], sideStory: 'side.duo01', songIds: ['eclipse'] },
  { id: 'wrk-sunday', title: 'SUNDAY｜把今天留給自己', kind: 'duo', role: '雙人曲', members: ['baiyuche', 'xiayaoan'], sideStory: 'side.duo04', songIds: ['sunday-v1', 'sunday-v2'] },
  { id: 'wrk-checkmate', title: 'CHECKMATE', kind: 'duo', role: '雙人曲', members: ['lujin', 'shenluheng'], sideStory: 'side.duo03', songIds: ['checkmate-v1', 'checkmate-v2'] },
  { id: 'wrk-overheat', title: 'OVERHEAT', kind: 'duo', role: '雙人曲', members: ['lujin', 'xiayaoan'], sideStory: 'side.duo02', songIds: ['overheat'] },
  { id: 'wrk-perfect-plan', title: 'PERFECT PLAN', kind: 'duo', role: '雙人曲', members: ['shenluheng', 'xiayaoan'], sideStory: 'side.duo06', songIds: ['perfect-plan'] },
  { id: 'wrk-unspoken', title: 'UNSPOKEN', kind: 'duo', role: '雙人曲', members: ['baiyuche', 'shenluheng'], sideStory: 'side.duo05', songIds: ['unspoken'] }
];
function workById(id) { return WORKS.filter(function (w) { return w.id === id; })[0] || null; }

/* 活動目錄：沿用 VOL.01 既有十項（astra-events.js），補結構化觸發。
   categories 可多重（限時＋復刻）；window 為每年月日窗口（可跨年）；
   graceDays＝窗口結束後補參與天數；reward 只發紀事收藏。
   日期未定案者（運動會）window=null 且預設停用，等 Studio 排程啟用，
   不自行發明日期。平行世界（午夜假面）預設停用、私人命名空間。 */
var EVENT_CATALOG = [
  { id: 'event.vol01.before-orbit', name: 'BEFORE ORBIT 星軌之前', categories: ['main', 'private'],
    visibility: 'private', cycle: 'once', window: null, graceDays: 0, enabledByDefault: true,
    desc: '在相遇之前，四個人各自走過的路，一篇篇慢慢翻開。',
    trigger: { minChapter: 4, career: 'formed' },
    reward: { kind: 'archive', label: '紀事收藏：早期樂譜與練習筆記' } },
  { id: 'event.vol01.off-orbit-dorm', name: 'OFF ORBIT 宿舍禁止事項', categories: ['daily'],
    visibility: 'public', cycle: 'weekly', window: null, graceDays: 0, enabledByDefault: true,
    desc: '宿舍共同生活的團綜日常，冰箱所有權之類的大事。',
    trigger: { minChapter: 5, career: 'formed' },
    reward: { kind: 'archive', label: '紀事收藏：宿舍公約與生活合照' } },
  { id: 'event.vol01.day-off', name: '今天不營業', categories: ['daily', 'private'],
    visibility: 'private', cycle: 'weekly', window: null, graceDays: 0, enabledByDefault: true,
    desc: '難得的休假日，誰都不用趕通告，慢慢過一天。',
    trigger: { minChapter: 7, career: 'formed' },
    reward: { kind: 'archive', label: '紀事收藏：休假日記' } },
  { id: 'event.vol01.unsent', name: '未寄出的信', categories: ['private'],
    visibility: 'private', cycle: 'once', window: null, graceDays: 0, enabledByDefault: true,
    desc: '有些話寫下來了，卻還沒決定要不要寄出。',
    trigger: { minChapter: 6, career: 'formed', minAffectionAny: 30 },
    reward: { kind: 'archive', label: '紀事收藏：未寄出的信（私人）' } },
  { id: 'event.vol01.summer', name: '海風與盛夏', categories: ['limited', 'rerun'],
    visibility: 'public', cycle: 'annual', window: { start: '07-01', end: '08-31' }, graceDays: 14,
    enabledByDefault: true, desc: '盛夏的海邊，工作和休假的界線都變得柔軟。',
    trigger: { minChapter: 11, career: 'debuted' },
    reward: { kind: 'archive', label: '紀事收藏：海岸合照與旅行明信片' } },
  { id: 'event.vol01.winter', name: '雪落之時', categories: ['limited', 'rerun'],
    visibility: 'public', cycle: 'annual', window: { start: '12-01', end: '01-15' }, graceDays: 14,
    enabledByDefault: true, desc: '冬雪落下的時候，一起去看雪、泡溫泉、逛市集。',
    trigger: { minChapter: 11, career: 'debuted' },
    reward: { kind: 'archive', label: '紀事收藏：雪景照片與冬季明信片' } },
  { id: 'event.vol01.off-camera', name: '鏡頭之外', categories: ['main'],
    visibility: 'public', cycle: 'once', window: null, graceDays: 0, enabledByDefault: true,
    desc: '品牌合作與時尚拍攝，鏡頭之外的四個人。',
    trigger: { minChapter: 12, career: 'growth', prereqWorkReleased: 'any' },
    reward: { kind: 'archive', label: '紀事收藏：雜誌封面與拍攝花絮' } },
  { id: 'event.vol01.anniversary', name: '與星同行', categories: ['limited', 'rerun'],
    visibility: 'public', cycle: 'annual', window: { start: '08-12', end: '08-19' }, graceDays: 7,
    enabledByDefault: true, desc: '每年出道紀念日，和 ORBIT 一起回顧這一年的軌跡。',
    trigger: { minChapter: 11, career: 'debuted' },
    reward: { kind: 'archive', label: '紀事收藏：週年照片與粉絲信' } },
  { id: 'event.vol01.sports', name: '星蝕運動會', categories: ['limited', 'rerun'],
    visibility: 'public', cycle: 'annual', window: null, graceDays: 7, enabledByDefault: false,
    desc: '公司全藝人齊聚的運動會，日期由公司排程公布。',
    trigger: { minChapter: 11, career: 'debuted' },
    reward: { kind: 'archive', label: '紀事收藏：運動會合照與獎牌' } },
  { id: 'event.vol01.masquerade', name: '午夜假面', categories: ['private'],
    visibility: 'private', cycle: 'once', window: null, graceDays: 0, enabledByDefault: false,
    desc: '平行世界的午夜舞會，和現代的日常分開保存。',
    trigger: { minChapter: 11, career: 'debuted', flags: ['parallelOpen'] },
    reward: { kind: 'archive', label: '紀事收藏：平行世界紀事（獨立保存）' } }
];
function eventById(id) { return EVENT_CATALOG.filter(function (e) { return e.id === id; })[0] || null; }

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function readJSON(storage, key) {
  try { var v = storage.getItem(key); return v ? JSON.parse(v) : null; }
  catch (e) { return null; }
}
function taipeiToday() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei',
      year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch (e) { return new Date().toISOString().slice(0, 10); }
}
/* 週一週鍵（台北日期字串運算，與 management/deptops 同語意） */
function weekKeyOf(dateStr) {
  var d = new Date(String(dateStr || taipeiToday()) + 'T00:00:00Z');
  if (isNaN(d.getTime())) d = new Date(taipeiToday() + 'T00:00:00Z');
  var dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}
function addDays(dateStr, n) {
  var d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) { /* b - a（天） */
  return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
}

/* ---------- 情境（唯讀其他存檔） ---------- */
function chapterFromProgress(storage) {
  var chapter = 0, prologueRead = false;
  var unified = readJSON(storage, PROGRESS_KEY);
  var chapters = unified && isObj(unified.mainline) && isObj(unified.mainline.chapters)
    ? unified.mainline.chapters : null;
  if (chapters) {
    Object.keys(chapters).forEach(function (uid) {
      if (!chapters[uid] || chapters[uid].state !== 'read') return;
      if (uid === 'fo2.prologue') { prologueRead = true; return; } /* 序章是未來倒敘，不算出道進度 */
      var m = /^fo2\.ch(\d+)$/.exec(uid);
      if (m) chapter = Math.max(chapter, parseInt(m[1], 10));
    });
    return { chapter: chapter, prologueRead: prologueRead };
  }
  var legacy = readJSON(storage, LEGACY_PROGRESS_KEY);
  (legacy && Array.isArray(legacy.read) ? legacy.read : []).forEach(function (sec) {
    if (sec === 'ch00') { prologueRead = true; return; }
    var m = /^ch(\d+)$/.exec(String(sec));
    if (m) chapter = Math.max(chapter, parseInt(m[1], 10));
  });
  return { chapter: chapter, prologueRead: prologueRead };
}
function careerOf(chapter) {
  if (chapter >= CONFIG.growthChapter) return 'growth';
  if (chapter >= CONFIG.debutChapter) return 'debuted';
  if (chapter >= CONFIG.formedChapter) return 'formed';
  return 'pre-formation';
}
var CAREER_RANK = { 'pre-formation': 0, formed: 1, debuted: 2, growth: 3 };
var CAREER_NAME = { 'pre-formation': '招募成立前', formed: '成立訓練期', debuted: '正式出道後', growth: '初期發展期' };

function deriveContext(storage, dateStr) {
  var prog = chapterFromProgress(storage);
  var core = readJSON(storage, CORE_KEY) || {};
  var affection = {}, confession = {};
  Object.keys(MEMBERS).forEach(function (id) {
    var w = isObj(core.worldlines) && isObj(core.worldlines[id]) ? core.worldlines[id] : {};
    affection[id] = typeof w.affection === 'number' ? w.affection : 0;
    confession[id] = w.confession || 'none';
  });
  var industry = readJSON(storage, INDUSTRY_KEY) || {};
  var releasedWorks = isObj(industry.released) ? Object.keys(industry.released) : [];
  var eventsState = readJSON(storage, EVENTS_KEY) || {};
  var completedEvents = [];
  ['done', 'parallel'].forEach(function (bucket) {
    if (isObj(eventsState[bucket])) Object.keys(eventsState[bucket]).forEach(function (id) {
      if (completedEvents.indexOf(id) < 0) completedEvents.push(id);
    });
  });
  /* 雙人支線完成紀錄：沿用 storynew-flow reader（sideRead/songUnlocks，
     依玩家隔離鍵）與統一進度 sideStories，只唯讀、不另造旗標。 */
  var mainSave = readJSON(storage, MAIN_SAVE_KEY) || {};
  var ownerName = mainSave.player && mainSave.player.name;
  var reader = readJSON(storage,
    'astra-storynew-reader-v1:' + playerKeyFor(ownerName)) || {};
  var completedSideStories = [];
  if (isObj(reader.sideRead)) Object.keys(reader.sideRead).forEach(function (id) {
    if (reader.sideRead[id]) completedSideStories.push(id);
  });
  var unified = readJSON(storage, PROGRESS_KEY) || {};
  if (isObj(unified.sideStories)) Object.keys(unified.sideStories)
    .forEach(function (id) {
      var v = unified.sideStories[id];
      var done = v === true || (isObj(v) &&
        (v.state === 'read' || v.state === 'done' || v.state === 'completed' || v.read));
      if (done && completedSideStories.indexOf(id) < 0)
        completedSideStories.push(id);
    });
  var unlockedSongs = isObj(reader.songUnlocks)
    ? Object.keys(reader.songUnlocks).filter(function (id) {
        return !!reader.songUnlocks[id]; }) : [];
  return {
    completedSideStories: completedSideStories, unlockedSongs: unlockedSongs,
    chapter: prog.chapter, prologueRead: prog.prologueRead,
    formed: prog.chapter >= CONFIG.formedChapter,
    debuted: prog.chapter >= CONFIG.debutChapter,
    career: careerOf(prog.chapter),
    date: dateStr || taipeiToday(),
    affection: affection, confession: confession,
    knowledge: isObj(core.knowledge) ? core.knowledge : {},
    releasedWorks: releasedWorks, completedEvents: completedEvents, flags: {}
  };
}
function normalizeCtx(ctx) {
  var c = isObj(ctx) ? clone(ctx) : {};
  c.chapter = typeof c.chapter === 'number' ? c.chapter : 0;
  c.formed = c.chapter >= CONFIG.formedChapter;
  c.debuted = c.chapter >= CONFIG.debutChapter;
  c.career = careerOf(c.chapter);
  c.date = c.date || taipeiToday();
  c.affection = isObj(c.affection) ? c.affection : {};
  c.confession = isObj(c.confession) ? c.confession : {};
  c.knowledge = isObj(c.knowledge) ? c.knowledge : {};
  c.completedSideStories = Array.isArray(c.completedSideStories)
    ? c.completedSideStories : [];
  c.unlockedSongs = Array.isArray(c.unlockedSongs) ? c.unlockedSongs : [];
  c.releasedWorks = Array.isArray(c.releasedWorks) ? c.releasedWorks : [];
  c.completedEvents = Array.isArray(c.completedEvents) ? c.completedEvents : [];
  c.flags = isObj(c.flags) ? c.flags : {};
  return c;
}

/* ---------- 作品流程 ---------- */
function stageGateChapter(work, stageId, rules) {
  var base = (work.kind === 'duo' ? CONFIG.duoStageChapters : CONFIG.albumStageChapters)[stageId];
  var over = rules && isObj(rules.workGates) && isObj(rules.workGates[work.id])
    ? rules.workGates[work.id][stageId] : undefined;
  var gate = typeof over === 'number' ? over : base;
  /* canon 守門：正式發行／演出不得提前到出道章之前，規則也不能改 */
  if (stageId === 'release' || stageId === 'perform')
    gate = Math.max(gate, CONFIG.debutChapter);
  return gate;
}
function duoSideDone(work, ctx) {
  if (!work || work.kind !== 'duo') return true;
  if ((ctx.completedSideStories || []).indexOf(work.sideStory) >= 0) return true;
  /* songUnlocks 是完成支線時寫入的既有解鎖旗標，任一版本在即算完成 */
  return (work.songIds || []).some(function (id) {
    return (ctx.unlockedSongs || []).indexOf(id) >= 0; });
}
function workTitleVisible(work, ctx, workState) {
  if (workState && (workState.stage > 0 || workState.releasedAt)) return true;
  if (work.kind === 'duo' && !duoSideDone(work, ctx)) return false;
  return ctx.chapter >= stageGateChapter(work, 'create');
}
function visibleTitle(work, ctx, workState) {
  return workTitleVisible(work, ctx, workState) ? '《' + work.title + '》' : '尚未公開的作品企劃';
}
/* 下一步可否推進；回傳玩家可見理由（不露未解鎖標題與內部條件數值） */
function workGateCheck(work, stageId, ctx, rules, workState) {
  var reasons = [];
  var gate = stageGateChapter(work, stageId, rules);
  /* 雙人歌前置：對應支線未完成不開始製作（已開始/已發行不收回） */
  var alreadyStarted = workState &&
    (workState.stage > 0 || workState.releasedAt);
  if (work.kind === 'duo' && !alreadyStarted && !duoSideDone(work, ctx))
    reasons.push('先陪他們把那段故事走完，這首雙人歌的製作才會開始。');
  if (ctx.chapter < gate)
    reasons.push(stageId === 'release' || stageId === 'perform'
      ? '團體正式出道之後，這一步才會開始。'
      : '隨著你們的故事往前走，這一步會自然到來。');
  if ((stageId === 'release' || stageId === 'perform') && !ctx.debuted)
    reasons.push('還沒正式出道，正式作品不會提前推出。');
  return { ok: reasons.length === 0, reasons: reasons, gateChapter: gate };
}

/* ---------- 活動觸發 ---------- */
function effectiveEvent(ev, rules) {
  var over = rules && isObj(rules.events) && isObj(rules.events[ev.id]) ? rules.events[ev.id] : {};
  var out = clone(ev);
  if (typeof over.enabled === 'boolean') out.enabledByDefault = over.enabled;
  if (typeof over.minChapter === 'number') out.trigger.minChapter = over.minChapter;
  if (over.window === null || isObj(over.window)) out.window = over.window;
  if (typeof over.graceDays === 'number') out.graceDays = over.graceDays;
  if (typeof over.rewardLabel === 'string' && over.rewardLabel) out.reward.label = over.rewardLabel;
  return out;
}
/* 年度窗口階段；跨年窗口（12-01~01-15）1 月屬前一年輪次 */
function annualWindowPhase(window, graceDays, dateStr) {
  if (!window) return { phase: 'open', occurrence: null };
  var year = parseInt(dateStr.slice(0, 4), 10);
  function range(y) {
    var start = y + '-' + window.start;
    var endYear = window.end < window.start ? y + 1 : y;
    return { start: start, end: endYear + '-' + window.end, occurrence: String(y) };
  }
  var candidates = [range(year - 1), range(year), range(year + 1)];
  for (var i = 0; i < candidates.length; i++) {
    var r = candidates[i];
    var graceEnd = addDays(r.end, graceDays || 0);
    if (dateStr >= r.start && dateStr <= r.end)
      return { phase: 'open', occurrence: r.occurrence, start: r.start, end: r.end,
        daysLeft: daysBetween(dateStr, r.end) };
    if (dateStr > r.end && dateStr <= graceEnd)
      return { phase: 'makeup', occurrence: r.occurrence, start: r.start, end: r.end,
        graceEnd: graceEnd, daysLeft: daysBetween(dateStr, graceEnd) };
  }
  var next = candidates.filter(function (r) { return r.start > dateStr; })[0];
  return { phase: 'upcoming', occurrence: next ? next.occurrence : null,
    start: next ? next.start : null, daysUntil: next ? daysBetween(dateStr, next.start) : null };
}
function occurrenceOf(ev, dateStr, phaseInfo) {
  if (ev.cycle === 'once') return 'once';
  if (ev.cycle === 'weekly') return 'week:' + weekKeyOf(dateStr);
  return 'year:' + (phaseInfo && phaseInfo.occurrence ? phaseInfo.occurrence : dateStr.slice(0, 4));
}
function triggerReasons(ev, ctx) {
  var t = ev.trigger || {}, reasons = [];
  if (typeof t.minChapter === 'number' && ctx.chapter < t.minChapter)
    reasons.push('隨著主線故事往前走，這個活動會自然開放。');
  if (t.career && CAREER_RANK[ctx.career] < CAREER_RANK[t.career])
    reasons.push(t.career === 'formed' ? '四個人聚齊、團體成立之後才會開始。'
      : '正式出道之後，這個活動才會舉行。');
  if (typeof t.minAffectionAny === 'number') {
    var best = Math.max.apply(null, Object.keys(MEMBERS).map(function (id) {
      return ctx.affection[id] || 0;
    }));
    if (best < t.minAffectionAny) reasons.push('和他們再熟悉一點之後，這件事才會發生。');
  }
  if (t.knowledge && t.knowledge.topic) {
    var topic = ctx.knowledge[t.knowledge.topic] || {};
    if (!topic[t.knowledge.who || 'player']) reasons.push('還不是知道這件事的時候。');
  }
  (t.prereqEvents || []).forEach(function (id) {
    if (ctx.completedEvents.indexOf(id) < 0) reasons.push('先經歷過前一個活動，這裡才會接著開放。');
  });
  if (t.prereqWorkReleased === 'any' && ctx.releasedWorks.length === 0)
    reasons.push('第一首正式作品發行之後，這個活動才會開始。');
  else if (typeof t.prereqWorkReleased === 'string' && t.prereqWorkReleased !== 'any' &&
      ctx.releasedWorks.indexOf(t.prereqWorkReleased) < 0)
    reasons.push('對應的作品發行之後，這個活動才會開始。');
  (t.flags || []).forEach(function (f) {
    if (!ctx.flags[f]) reasons.push('這個活動還沒有開放。');
  });
  return reasons;
}
/* participation：本模組已參與紀錄 map（key=eventId:occurrence） */
function evaluateEvent(evRaw, ctxRaw, participation, rules) {
  var ctx = normalizeCtx(ctxRaw);
  var ev = effectiveEvent(evRaw, rules);
  var phase = ev.cycle === 'annual'
    ? annualWindowPhase(ev.window, ev.graceDays, ctx.date)
    : { phase: 'open', occurrence: null };
  var occurrence = occurrenceOf(ev, ctx.date, phase);
  var doneKey = ev.id + ':' + occurrence;
  var already = !!(participation && participation[doneKey]);
  var reasons = triggerReasons(ev, ctx);
  var status;
  if (!ev.enabledByDefault) status = 'scheduled';       /* Studio 未排程，不對玩家開放 */
  else if (already) status = 'completed';
  else if (reasons.length) status = 'locked';
  else if (phase.phase === 'upcoming') status = 'upcoming';
  else if (phase.phase === 'makeup') status = 'makeup'; /* 補參與，不扣分 */
  else status = 'available';
  return { event: ev, status: status, occurrence: occurrence, phase: phase,
    reasons: reasons, canParticipate: status === 'available' || status === 'makeup',
    blocking: false }; /* 活動永遠不阻塞主線 */
}

/* ---------- 玩家存檔（依玩家隔離，比照 deptops/core 語意） ---------- */
function playerKeyFor(name) {
  name = String(name || '').trim();
  if (!name) return 'guest';
  var h = 0;
  for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}
function currentOwner(storage) {
  if (global.AstraOwnerIsolation && global.AstraOwnerIsolation.currentOwner) {
    try { return global.AstraOwnerIsolation.currentOwner(storage); } catch (e) {}
  }
  var main = readJSON(storage, MAIN_SAVE_KEY);
  return playerKeyFor(main && main.player && main.player.name);
}
function defaults() {
  return { schema: 1, owner: null, byOwner: {}, works: {}, participation: {},
    rewards: [], archive: [] };
}
function sanitize(raw) {
  var d = defaults();
  if (!isObj(raw)) return d;
  if (typeof raw.owner === 'string') d.owner = raw.owner;
  if (isObj(raw.byOwner)) d.byOwner = raw.byOwner;
  if (isObj(raw.works)) {
    Object.keys(raw.works).forEach(function (id) {
      if (!workById(id) || !isObj(raw.works[id])) return;
      var w = raw.works[id];
      var stage = Math.max(0, Math.min(STAGES.length,
        typeof w.stage === 'number' ? w.stage | 0 : 0));
      /* 已發行永不收回：有 releasedAt 就至少停在發行完成（stage>=5） */
      if (w.releasedAt) stage = Math.max(stage, 5);
      d.works[id] = { stage: stage,
        releasedAt: typeof w.releasedAt === 'string' ? w.releasedAt : null,
        legacy: !!w.legacy,
        performances: Math.max(0, typeof w.performances === 'number' ? w.performances | 0 : 0),
        history: Array.isArray(w.history) ? w.history.slice(-50) : [] };
    });
  }
  if (isObj(raw.participation)) d.participation = raw.participation;
  if (Array.isArray(raw.rewards)) d.rewards = raw.rewards.slice(-300);
  if (Array.isArray(raw.archive)) d.archive = raw.archive.slice(-300);
  return d;
}

function createStore(storage, rulesStore) {
  var S = sanitize(readJSON(storage, KEY));
  function save() { try { storage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function ensureOwner() {
    var owner = currentOwner(storage);
    if (!S.owner) { S.owner = owner; save(); return; }
    if (S.owner === owner) return;
    var snapshot = sanitize(S); delete snapshot.byOwner;
    S.byOwner[S.owner] = snapshot;
    var restored = S.byOwner[owner] ? sanitize(S.byOwner[owner]) : defaults();
    restored.byOwner = S.byOwner; restored.owner = owner;
    S = restored; save();
  }
  function rules() { return rulesStore ? rulesStore.appliedRules() : null; }
  function workState(id) {
    if (!S.works[id]) S.works[id] = { stage: 0, releasedAt: null, legacy: false, performances: 0, history: [] };
    return S.works[id];
  }
  /* 舊 industry 已合法發行者併入且不收回（即使目前章節未到出道） */
  function syncLegacy(ctx) {
    var changed = false;
    (ctx.releasedWorks || []).forEach(function (id) {
      if (!workById(id)) return;
      var w = workState(id);
      if (!w.releasedAt) {
        w.releasedAt = 'legacy'; w.legacy = true;
        w.stage = Math.max(w.stage, 5); changed = true;
        w.history.push({ stage: 'release', at: ctx.date, legacy: true });
      }
    });
    if (changed) save();
    return changed;
  }
  function context(dateStr) {
    ensureOwner();
    var ctx = deriveContext(storage, dateStr);
    syncLegacy(ctx);
    /* 本模組已發行也算已發行（活動前置用），聯集只增不減 */
    Object.keys(S.works).forEach(function (id) {
      if (S.works[id].releasedAt && ctx.releasedWorks.indexOf(id) < 0)
        ctx.releasedWorks.push(id);
    });
    return ctx;
  }
  function worksView(ctxRaw) {
    var ctx = normalizeCtx(ctxRaw || context());
    return WORKS.map(function (w) {
      var ws = S.works[w.id] || { stage: 0, releasedAt: null, performances: 0 };
      var next = ws.stage < STAGES.length ? STAGES[ws.stage] : null;
      var check = next ? workGateCheck(w, next.id, ctx, rules(), ws)
        : workGateCheck(w, 'perform', ctx, rules(), ws);
      return { work: w, title: visibleTitle(w, ctx, ws),
        titleVisible: workTitleVisible(w, ctx, ws),
        stage: ws.stage, released: !!ws.releasedAt, legacy: !!ws.legacy,
        performances: ws.performances || 0,
        nextStage: next, canAdvance: check.ok, reasons: check.reasons,
        sideStoryDone: duoSideDone(w, ctx) };
    });
  }
  function advanceWork(workId, ctxRaw) {
    ensureOwner();
    var work = workById(workId);
    if (!work) return { ok: false, msg: '找不到這件作品企劃。' };
    var ctx = normalizeCtx(ctxRaw || context());
    syncLegacy(ctx);
    var ws = workState(workId);
    /* 演出完成後可再次演出（正式演出仍須已出道） */
    if (ws.stage >= STAGES.length) {
      var again = workGateCheck(work, 'perform', ctx, rules(), ws);
      if (!again.ok) return { ok: false, msg: again.reasons.join('') };
      ws.performances += 1;
      ws.history.push({ stage: 'perform', at: ctx.date });
      save();
      return { ok: true, msg: visibleTitle(work, ctx, ws) + '再次站上舞台，ORBIT 的應援聲把場館填滿了。',
        stage: ws.stage, performances: ws.performances };
    }
    var stage = STAGES[ws.stage];
    var check = workGateCheck(work, stage.id, ctx, rules(), ws);
    if (!check.ok)
      return { ok: false, msg: visibleTitle(work, ctx, ws) + '的「' + stage.name + '」還不能開始。' + check.reasons.join('') };
    ws.stage += 1;
    ws.history.push({ stage: stage.id, at: ctx.date });
    if (stage.id === 'release') {
      ws.releasedAt = ctx.date;
      S.archive.push({ at: ctx.date, text: '作品發行：' + visibleTitle(work, ctx, ws) });
    }
    if (stage.id === 'perform') {
      ws.performances += 1;
      S.archive.push({ at: ctx.date, text: '正式演出：' + visibleTitle(work, ctx, ws) });
    }
    if (S.archive.length > 300) S.archive = S.archive.slice(-300);
    save();
    var lines = {
      create: visibleTitle(work, ctx, ws) + '的創作定下來了，四人的聲音在 demo 裡已經很像一個團體。',
      record: visibleTitle(work, ctx, ws) + '錄製完成，製作人把最後一段聽完，點了點頭。',
      rehearsal: visibleTitle(work, ctx, ws) + '排練完成，編舞和走位都穩下來了。',
      promo: visibleTitle(work, ctx, ws) + '的宣傳排好了，預告一支一支慢慢放出去。',
      release: visibleTitle(work, ctx, ws) + '正式發行，公告發出的那一刻，ORBIT 的留言瞬間熱鬧起來。',
      perform: visibleTitle(work, ctx, ws) + '在舞台上唱完了，燈光暗下來之前，四個人一起向台下鞠躬。'
    };
    return { ok: true, msg: lines[stage.id], stage: ws.stage, released: !!ws.releasedAt };
  }
  function eventsView(ctxRaw, category) {
    var ctx = normalizeCtx(ctxRaw || context());
    return EVENT_CATALOG
      .filter(function (ev) { return !category || ev.categories.indexOf(category) >= 0; })
      .map(function (ev) { return evaluateEvent(ev, ctx, S.participation, rules()); })
      .filter(function (v) { return v.status !== 'scheduled'; }); /* 未排程不露面 */
  }
  function participate(eventId, ctxRaw) {
    ensureOwner();
    var ev = eventById(eventId);
    if (!ev) return { ok: false, msg: '找不到這個活動。' };
    var ctx = normalizeCtx(ctxRaw || context());
    var view = evaluateEvent(ev, ctx, S.participation, rules());
    if (view.status === 'completed')
      return { ok: false, msg: '「' + ev.name + '」這一輪已經參加過了，紀錄都收好了。' };
    if (!view.canParticipate) {
      var why = view.status === 'upcoming'
        ? '「' + ev.name + '」還沒開始，時間到了會再提醒妳，錯過也能補參加。'
        : '「' + ev.name + '」現在還不能參加。' + view.reasons.join('');
      return { ok: false, msg: why, status: view.status };
    }
    var makeup = view.status === 'makeup';
    var key = ev.id + ':' + view.occurrence;
    var rec = { eventId: ev.id, name: ev.name, occurrence: view.occurrence,
      at: ctx.date, makeup: makeup, visibility: ev.visibility,
      categories: ev.categories.slice() };
    S.participation[key] = rec;
    /* 獎勵去重：同活動同輪次只發一次；復刻新輪次可再領新紀事 */
    var rewardKey = 'reward:' + key;
    var reward = null;
    if (!S.rewards.some(function (r) { return r.key === rewardKey; })) {
      reward = { key: rewardKey, eventId: ev.id, occurrence: view.occurrence,
        label: view.event.reward.label, at: ctx.date };
      S.rewards.push(reward);
      S.archive.push({ at: ctx.date, text: reward.label });
      if (S.archive.length > 300) S.archive = S.archive.slice(-300);
    }
    save();
    return { ok: true, makeup: makeup, reward: reward,
      msg: (makeup ? '補參加完成：' : '參加完成：') + '「' + ev.name +
        '」的紀錄收進星墨紀事了。' + (ev.visibility === 'private' ? '這是私人紀錄，不會公開。' : '') };
  }
  return { state: function () { ensureOwner(); return S; },
    context: context, worksView: worksView, advanceWork: advanceWork,
    eventsView: eventsView, participate: participate, syncLegacy: syncLegacy };
}

/* ---------- Studio 規則管理＋獨立審查（重大才集中製作人） ----------
   change 形狀（擇一）：
   {type:'event', eventId, field:'enabled'|'minChapter'|'window'|'graceDays'|'rewardLabel', value}
   {type:'workGate', workId, stage, value:minChapter}
   不存在「撤銷發行」這種變更：已合法發行永不收回。 */
function validateChange(change) {
  if (!isObj(change)) return '變更格式不正確';
  if (change.type === 'event') {
    if (!eventById(change.eventId)) return '找不到活動';
    if (['enabled', 'minChapter', 'window', 'graceDays', 'rewardLabel'].indexOf(change.field) < 0)
      return '不支援的規則欄位';
    if (change.field === 'enabled' && typeof change.value !== 'boolean') return 'enabled 須為布林';
    if (change.field === 'minChapter' &&
        !(typeof change.value === 'number' && change.value >= 0 && change.value <= 12))
      return '章節門檻須在 0–12';
    if (change.field === 'graceDays' &&
        !(typeof change.value === 'number' && change.value >= 0 && change.value <= 60))
      return '補參與天數須在 0–60';
    if (change.field === 'rewardLabel' &&
        !(typeof change.value === 'string' && change.value.trim())) return '獎勵說明不可空白';
    if (change.field === 'window' && change.value !== null) {
      var w = change.value;
      if (!isObj(w) || !/^\d{2}-\d{2}$/.test(w.start || '') || !/^\d{2}-\d{2}$/.test(w.end || ''))
        return '窗口須為 MM-DD';
    }
    return null;
  }
  if (change.type === 'workGate') {
    if (!workById(change.workId)) return '找不到作品';
    if (!STAGES.some(function (s) { return s.id === change.stage; })) return '找不到流程階段';
    if (!(typeof change.value === 'number' && change.value >= 0 && change.value <= 12))
      return '章節門檻須在 0–12';
    if ((change.stage === 'release' || change.stage === 'perform') &&
        change.value < CONFIG.debutChapter)
      return '正式發行／演出不得提前到出道章之前（canon 守門）';
    return null;
  }
  return '不支援的變更類型';
}
function classifyChange(change, applied) {
  if (change.type === 'workGate') return { major: true, why: '作品流程門檻屬重大變更' };
  var ev = effectiveEvent(eventById(change.eventId), applied);
  if (change.field === 'rewardLabel') return { major: true, why: '獎勵變更屬重大變更' };
  if (change.field === 'enabled' && change.value === false && ev.enabledByDefault)
    return { major: true, why: '停用已開放活動屬重大變更' };
  if (change.field === 'minChapter' &&
      Math.abs(change.value - (ev.trigger.minChapter || 0)) >= 2)
    return { major: true, why: '章節門檻大幅調整屬重大變更' };
  return { major: false, why: '一般排程／小幅調整，獨立審查通過即可' };
}
function rulesDefaults() {
  return { schema: 1, version: 0, applied: { events: {}, workGates: {} },
    proposals: [], history: [] };
}
function createRulesStore(storage) {
  var raw = readJSON(storage, RULES_KEY);
  var S = isObj(raw) ? raw : rulesDefaults();
  if (!isObj(S.applied)) S.applied = { events: {}, workGates: {} };
  if (!isObj(S.applied.events)) S.applied.events = {};
  if (!isObj(S.applied.workGates)) S.applied.workGates = {};
  if (!Array.isArray(S.proposals)) S.proposals = [];
  if (!Array.isArray(S.history)) S.history = [];
  if (typeof S.version !== 'number') S.version = 0;
  function save() { try { storage.setItem(RULES_KEY, JSON.stringify(S)); } catch (e) {} }
  function audit(p, actor, action, at) {
    p.audit = p.audit || [];
    p.audit.push({ actor: actor, action: action, at: at || taipeiToday() });
  }
  function applyChange(change) {
    S.history.push({ version: S.version, applied: clone(S.applied), at: taipeiToday() });
    if (S.history.length > 50) S.history = S.history.slice(-50);
    if (change.type === 'event') {
      if (!isObj(S.applied.events[change.eventId])) S.applied.events[change.eventId] = {};
      S.applied.events[change.eventId][change.field] = clone(change.value);
    } else {
      if (!isObj(S.applied.workGates[change.workId])) S.applied.workGates[change.workId] = {};
      S.applied.workGates[change.workId][change.stage] = change.value;
    }
    S.version += 1;
  }
  function propose(author, change, reason, at) {
    if (!author || !String(author).trim()) return { ok: false, msg: '提案需要署名，審查才知道是誰提的。' };
    var err = validateChange(change);
    if (err) return { ok: false, msg: err };
    var cls = classifyChange(change, S.applied);
    var p = { id: 'rule-' + (S.proposals.length + 1) + '-' + Date.now().toString(36),
      author: String(author).trim(), change: clone(change),
      reason: String(reason || ''), major: cls.major, majorWhy: cls.why,
      status: 'pending_review', reviewer: null, producer: null,
      createdAt: at || taipeiToday(), audit: [] };
    audit(p, p.author, 'propose', at);
    S.proposals.push(p); save();
    return { ok: true, proposal: p,
      msg: cls.major ? '已送獨立審查；這是重大變更，審查通過後還會集中到製作人決定。'
                     : '已送獨立審查，通過後即生效，不用等製作人逐項處理。' };
  }
  function find(id) { return S.proposals.filter(function (p) { return p.id === id; })[0] || null; }
  function review(id, reviewer, approve, at) {
    var p = find(id);
    if (!p) return { ok: false, msg: '找不到這件提案。' };
    if (!reviewer || !String(reviewer).trim()) return { ok: false, msg: '審查需要署名。' };
    if (String(reviewer).trim() === p.author)
      return { ok: false, msg: '作者不能審自己的提案，請換一位審查者。' };
    if (p.status !== 'pending_review')
      return { ok: false, msg: '這件提案目前不在待審查狀態。' };
    p.reviewer = String(reviewer).trim();
    audit(p, p.reviewer, approve ? 'review-approve' : 'review-reject', at);
    if (!approve) { p.status = 'rejected'; save(); return { ok: true, proposal: p, msg: '提案已退回，規則維持原樣。' }; }
    if (p.major) {
      p.status = 'pending_producer'; save();
      return { ok: true, proposal: p, msg: '獨立審查通過；重大變更已集中到製作人佇列，批准後才生效。' };
    }
    applyChange(p.change); p.status = 'applied'; save();
    return { ok: true, proposal: p, msg: '獨立審查通過，規則已生效（版本 ' + S.version + '）。' };
  }
  function producerDecide(id, producer, approve, at) {
    var p = find(id);
    if (!p) return { ok: false, msg: '找不到這件提案。' };
    if (!producer || !String(producer).trim()) return { ok: false, msg: '製作人決定需要署名。' };
    if (p.status !== 'pending_producer')
      return { ok: false, msg: '這件提案不在製作人佇列（只有重大變更才集中到這裡）。' };
    p.producer = String(producer).trim();
    audit(p, p.producer, approve ? 'producer-approve' : 'producer-reject', at);
    if (!approve) { p.status = 'rejected'; save(); return { ok: true, proposal: p, msg: '製作人未批准，規則維持原樣。' }; }
    applyChange(p.change); p.status = 'applied'; save();
    return { ok: true, proposal: p, msg: '製作人批准，規則已生效（版本 ' + S.version + '）。' };
  }
  function rollbackLast(actor) {
    var prev = S.history.pop();
    if (!prev) return { ok: false, msg: '沒有可回復的規則版本。' };
    S.applied = prev.applied; S.version = prev.version; save();
    return { ok: true, msg: '規則已回復到版本 ' + S.version + '（' + (actor || 'Studio') +
      ' 操作）；已合法發行的作品與已領紀事不受影響、不收回。' };
  }
  return { state: function () { return S; },
    appliedRules: function () { return clone(S.applied); },
    propose: propose, review: review, producerDecide: producerDecide,
    rollbackLast: rollbackLast,
    queues: function () {
      return { review: S.proposals.filter(function (p) { return p.status === 'pending_review'; }),
        producer: S.proposals.filter(function (p) { return p.status === 'pending_producer'; }) };
    } };
}

var api = { KEY: KEY, RULES_KEY: RULES_KEY, CONFIG: CONFIG, MEMBERS: MEMBERS,
  STAGES: STAGES, WORKS: WORKS, EVENT_CATALOG: EVENT_CATALOG,
  workById: workById, eventById: eventById, careerOf: careerOf,
  deriveContext: deriveContext, normalizeCtx: normalizeCtx,
  stageGateChapter: stageGateChapter, workGateCheck: workGateCheck, duoSideDone: duoSideDone,
  visibleTitle: visibleTitle, effectiveEvent: effectiveEvent,
  annualWindowPhase: annualWindowPhase, evaluateEvent: evaluateEvent,
  validateChange: validateChange, classifyChange: classifyChange,
  defaults: defaults, sanitize: sanitize, playerKeyFor: playerKeyFor,
  weekKeyOf: weekKeyOf, createStore: createStore, createRulesStore: createRulesStore,
  open: function () {} };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraWorksEvents = api;
if (typeof document === 'undefined') return;

/* ---------- browser layer ---------- */
var rulesStore = createRulesStore(global.localStorage);
var store = createStore(global.localStorage, rulesStore);
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function isProducer() {
  try { return /[?&]producer=1/.test(location.search) ||
    global.localStorage.getItem('astra-producer') === '1'; } catch (e) { return false; }
}
var css = document.createElement('style');
css.textContent =
'#awe-panel{position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99993;display:none;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box}' +
'#awe-card{background:#17102e;color:#f2ecff;border:1px solid #7a5fd0;border-radius:16px;max-width:920px;width:100%;max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box}' +
'.awe-muted{color:#c9bdf0;font-size:14px;line-height:1.6;white-space:pre-line}.awe-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}' +
'.awe-tab,.awe-act{background:#2a1c52;color:#f2ecff;border:1px solid #7a5fd0;border-radius:10px;padding:8px 12px;cursor:pointer;margin:2px;min-height:40px}' +
'.awe-tab.on{background:#5b3ea8}.awe-act[disabled]{opacity:.45;cursor:default}' +
'.awe-grid{display:grid;grid-template-columns:1fr;gap:10px}' +
'@media(min-width:640px){.awe-grid{grid-template-columns:1fr 1fr}}' +
'.awe-box{background:#201544;border:1px solid #4a3488;border-radius:12px;padding:12px}' +
'.awe-input{background:#120b2a;color:#f2ecff;border:1px solid #7a5fd0;border-radius:8px;padding:8px;margin:2px}';
document.head.appendChild(css);
var panel = document.createElement('div'); panel.id = 'awe-panel';
panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '作品發行與活動');
panel.innerHTML = '<div id="awe-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
'<h2 style="margin:0">作品與活動</h2><button class="awe-act" id="awe-close">關閉</button></div>' +
'<p class="awe-muted" id="awe-sub"></p><div class="awe-tabs" id="awe-tabs"></div>' +
'<div id="awe-body"></div><p class="awe-muted" id="awe-msg" role="status"></p></div>';
document.body.appendChild(panel);
panel.querySelector('#awe-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) { if (e.target === panel) panel.style.display = 'none'; });
var cur = 'works', eventCat = '';
var CAT_NAME = { main: '主線', daily: '日常', limited: '限時', rerun: '復刻', 'private': '私人' };
var STATUS_NAME = { available: '可以參加', makeup: '補參加中', completed: '本輪已參加',
  upcoming: '即將開始', locked: '尚未開放' };
function msg(t) { panel.querySelector('#awe-msg').textContent = t; }
function boxes(items) { return '<div class="awe-grid">' + items.map(function (x) {
  return '<div class="awe-box"><h4 style="margin:0 0 6px">' + esc(x[0]) + '</h4>' +
    '<p class="awe-muted">' + esc(x[1]) + '</p>' + (x[2] || '') + '</div>'; }).join('') + '</div>'; }

function render() {
  var ctx = store.context();
  panel.querySelector('#awe-sub').textContent =
    '目前階段：' + CAREER_NAME[ctx.career] + '。作品一步一步做，活動錯過也能補參加，不會影響主線。';
  var tabs = [['works', '作品流程'], ['events', '活動'], ['archive', '紀事回顧']];
  if (isProducer()) tabs.push(['studio', '規則審查']);
  var tabHost = panel.querySelector('#awe-tabs'); tabHost.innerHTML = '';
  tabs.forEach(function (x) {
    var b = document.createElement('button');
    b.className = 'awe-tab' + (cur === x[0] ? ' on' : ''); b.textContent = x[1];
    b.onclick = function () { cur = x[0]; render(); }; tabHost.appendChild(b);
  });
  var body = panel.querySelector('#awe-body');
  if (cur === 'works') {
    body.innerHTML = boxes(store.worksView(ctx).map(function (v) {
      var progress = STAGES.map(function (s, i) {
        return (i < v.stage ? '✓' : (i === v.stage ? '→' : '・')) + s.name;
      }).join('　');
      var who = v.titleVisible
        ? v.work.role + '・' + v.work.members.map(function (id) { return MEMBERS[id]; }).join('、')
        : '企劃進行中，公開時就會知道是什麼了';
      var btn = v.nextStage
        ? '<button class="awe-act" data-adv="' + v.work.id + '"' +
          (v.canAdvance ? '' : ' disabled') + '>推進「' + v.nextStage.name + '」</button>'
        : '<button class="awe-act" data-adv="' + v.work.id + '"' +
          (v.canAdvance ? '' : ' disabled') + '>再次演出</button>';
      return [v.title, who + '\n' + progress +
        (v.released ? '\n已發行' + (v.performances ? '・演出 ' + v.performances + ' 次' : '') : '') +
        (v.canAdvance ? '' : '\n' + v.reasons.join('')), btn];
    }));
    body.querySelectorAll('[data-adv]').forEach(function (x) {
      x.onclick = function () { var r = store.advanceWork(x.dataset.adv); msg(r.msg); render(); };
    });
  } else if (cur === 'events') {
    var cats = [['', '全部']].concat(Object.keys(CAT_NAME).map(function (c) { return [c, CAT_NAME[c]]; }));
    body.innerHTML = '<div class="awe-tabs">' + cats.map(function (c) {
      return '<button class="awe-tab' + (eventCat === c[0] ? ' on' : '') +
        '" data-cat="' + c[0] + '">' + c[1] + '</button>';
    }).join('') + '</div>' + boxes(store.eventsView(ctx, eventCat || undefined).map(function (v) {
      var when = v.phase.phase === 'open' && v.phase.daysLeft != null
        ? '（還剩 ' + v.phase.daysLeft + ' 天）'
        : v.phase.phase === 'makeup' ? '（補參加到 ' + v.phase.graceEnd + '）'
        : v.phase.phase === 'upcoming' && v.phase.start ? '（' + v.phase.start + ' 開始）' : '';
      return [v.event.name,
        v.event.categories.map(function (c) { return CAT_NAME[c]; }).join('・') +
        '｜' + STATUS_NAME[v.status] + when + '\n' + v.event.desc +
        (v.reasons.length ? '\n' + v.reasons.join('') : ''),
        '<button class="awe-act" data-join="' + v.event.id + '"' +
          (v.canParticipate ? '' : ' disabled') + '>' +
          (v.status === 'makeup' ? '補參加' : '參加') + '</button>'];
    }));
    body.querySelectorAll('[data-cat]').forEach(function (x) {
      x.onclick = function () { eventCat = x.dataset.cat; render(); };
    });
    body.querySelectorAll('[data-join]').forEach(function (x) {
      x.onclick = function () { var r = store.participate(x.dataset.join); msg(r.msg); render(); };
    });
  } else if (cur === 'archive') {
    var S = store.state();
    body.innerHTML = '<h3>星墨紀事（作品與活動）</h3><p class="awe-muted">' +
      esc(S.archive.slice(-20).map(function (a) { return a.at + '　' + a.text; }).join('\n') ||
        '還沒有紀錄。完成作品流程或參加活動後，會收在這裡。') + '</p>';
  } else { /* studio：規則管理＋獨立審查，重大才集中製作人 */
    var q = rulesStore.queues();
    var actor = '<label class="awe-muted">署名 <input class="awe-input" id="awe-actor" placeholder="你的名字"></label>';
    function actorName() { return body.querySelector('#awe-actor').value; }
    var list = EVENT_CATALOG.map(function (ev) {
      var eff = effectiveEvent(ev, rulesStore.appliedRules());
      return [ev.name, (eff.enabledByDefault ? '已開放' : '未排程／停用') +
        '・章節門檻 ' + (eff.trigger.minChapter || 0) +
        (eff.window ? '・窗口 ' + eff.window.start + '～' + eff.window.end : ''),
        '<button class="awe-act" data-toggle="' + ev.id + '">' +
        (eff.enabledByDefault ? '提案停用' : '提案啟用') + '</button>'];
    });
    function proposalRows(rows, kind) {
      if (!rows.length) return '<p class="awe-muted">目前沒有待處理提案。</p>';
      return boxes(rows.map(function (p) {
        var target = p.change.type === 'event'
          ? (eventById(p.change.eventId) || {}).name + '・' + p.change.field + ' → ' + JSON.stringify(p.change.value)
          : (workById(p.change.workId) || {}).title + '・' + p.change.stage + ' 門檻 → Ch' + p.change.value;
        var btns = kind === 'review'
          ? '<button class="awe-act" data-review-ok="' + p.id + '">審查通過</button>' +
            '<button class="awe-act" data-review-no="' + p.id + '">退回</button>'
          : '<button class="awe-act" data-prod-ok="' + p.id + '">製作人批准</button>' +
            '<button class="awe-act" data-prod-no="' + p.id + '">不批准</button>';
        return [target, '作者：' + p.author + (p.major ? '・重大（' + p.majorWhy + '）' : '・一般') +
          (p.reason ? '\n理由：' + p.reason : ''), btns];
      }));
    }
    body.innerHTML = '<h3>Studio 規則管理</h3><p class="awe-muted">提案須由另一人獨立審查；' +
      '只有重大變更才集中到製作人佇列。規則版本 ' + rulesStore.state().version + '。</p>' + actor +
      '<h4>活動規則</h4>' + boxes(list) +
      '<h4>待獨立審查（' + q.review.length + '）</h4>' + proposalRows(q.review, 'review') +
      '<h4>製作人佇列・重大變更（' + q.producer.length + '）</h4>' + proposalRows(q.producer, 'producer') +
      '<button class="awe-act" id="awe-rollback">回復上一版規則</button>';
    body.querySelectorAll('[data-toggle]').forEach(function (x) {
      x.onclick = function () {
        var eff = effectiveEvent(eventById(x.dataset.toggle), rulesStore.appliedRules());
        var r = rulesStore.propose(actorName(),
          { type: 'event', eventId: x.dataset.toggle, field: 'enabled', value: !eff.enabledByDefault },
          'Studio 排程調整');
        msg(r.msg); render();
      };
    });
    [['data-review-ok', function (id) { return rulesStore.review(id, actorName(), true); }],
     ['data-review-no', function (id) { return rulesStore.review(id, actorName(), false); }],
     ['data-prod-ok', function (id) { return rulesStore.producerDecide(id, actorName(), true); }],
     ['data-prod-no', function (id) { return rulesStore.producerDecide(id, actorName(), false); }]
    ].forEach(function (pair) {
      body.querySelectorAll('[' + pair[0] + ']').forEach(function (x) {
        x.onclick = function () { var r = pair[1](x.getAttribute(pair[0])); msg(r.msg); render(); };
      });
    });
    body.querySelector('#awe-rollback').onclick = function () {
      var r = rulesStore.rollbackLast(actorName()); msg(r.msg); render();
    };
  }
}
function openPanel() { panel.style.display = 'flex'; render(); }
function inject() {
  if (document.getElementById('awe-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var btn = document.createElement('button');
  btn.id = 'awe-entry'; btn.className = 'ab3-tab'; btn.textContent = '作品與活動';
  btn.onclick = openPanel; host.appendChild(btn);
}
var queued = false;
new MutationObserver(function () {
  if (queued) return; queued = true;
  setTimeout(function () { queued = false; inject(); }, 400);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject); setTimeout(inject, 1000);
api.open = openPanel;
api.store = store; api.rulesStore = rulesStore;
})(typeof window !== 'undefined' ? window : globalThis);
