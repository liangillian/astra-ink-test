/* ASTRA:INK core v2 (test server only)
   Data layer + knowledge/worldline isolation + archive/romance + producer tools.
   Additive module: never overwrites legacy saves. Unconfirmed values stay configurable. */
(function (global) {
'use strict';
var VERSION = '2.0.0-test';
var KEY = 'astra-core-v2';
var MEMBERS = [
  { id: 'lujin', name: '陸燼', core: '從習慣到心動', dateSpot: '音樂創作室', confession: '早就不是朋友了' },
  { id: 'baiyuche', name: '白予澈', core: '從欣賞到偏愛', dateSpot: '美術館與音樂會', confession: '想與妳共度的時間' },
  { id: 'xiayaoan', name: '夏曜安', core: '從信任到並肩', dateSpot: '遊樂園與甜點店', confession: '這一次，換我走向妳' },
  { id: 'shenluheng', name: '沈律衡', core: '從理性到例外', dateSpot: '安靜晚餐與爵士演出', confession: '我的未來，有妳的位置' }
];
var CITIES = [
  ['澄曜 Celoria', '經濟娛樂中心，星蝕方舟娛樂總部、宿舍與主要生活圈', true],
  ['璟川 Jinsara', '首都，政治文化中心', false],
  ['霽洲 Avelora', '海濱度假城市', false],
  ['霧嶺 Mistvale', '山林溫泉與冬季景觀', false],
  ['晞和 Solenne', '藝術、音樂與人文城市', false]
];
var NAME_FIX = (global.AstraCanon && global.AstraCanon.CANON.forbiddenAliases) || { '星璃': '澄曜', '霧港': '璟川', '雪嶺': '霽洲', '璃砂': '霧嶺', '晨汐': '晞和', '星墨娛樂': '星蝕方舟娛樂', '企劃助理': '經紀人' };
if (global.AstraCanon) { CITIES = global.AstraCanon.CANON.cities.map(function(c){return [c.name+' '+c.en, c.role, c.unlocked]}); }
/* Approved outline beats only. Formal dialogue is NOT written here: status DRAFT. */
var CHAPTERS = [
  ['序章', '三週年觀眾席', 'SE130 三週年大型場館，四人替經紀人留了觀眾席座位，故事倒敘回成立前。'],
  ['第一章', '陸燼與夢想的承諾', 'SE126 傍晚至夜間：樂團爭執、義大利麵、酒吧微醺與核心承諾；白予澈在二樓聽見。'],
  ['第二章', '白予澈與企劃', '拜訪白予澈，陸燼不情願唱完；白予澈對企劃產生興趣並推薦沈律衡。'],
  ['第三章', '拒絕、合約與會議', '沈律衡先真正拒絕；途中發現夏曜安與練習生合約；以商業企劃重談後理性加入。'],
  ['第四章', '第一次聚餐', '澄曜璟庭酒店餐廳聚餐、自我介紹與第一次不完美合照；家世不公開。'],
  ['第五章', '我們的名字', '搬入共同宿舍，五人討論共同確定 ASTRA:INK／星墨軌跡。'],
  ['第六章', '不同的聲音', '製作分歧與磨合中，白予澈自然取得隊長位置。'],
  ['第七章', '經紀人不在的時候', '宿舍日常與六組雙人關係發展，成員有獨立生活。'],
  ['第八章', '第一次被世界看見', '形象拍攝與 8/1–8/6 公開企劃，初期關注不爆紅。'],
  ['第九章', '第一首屬於我們的歌', '《Ink the Stars》與專輯六首自主創作，公司部門審查支援。'],
  ['第十章', '出道倒數', 'MV、服裝、彩排與宣傳壓力；前夜宿舍外賣呼應第四章。'],
  ['第十一章', 'FIRST STAGE', 'SE127.08.12 正式出道；經紀人在後台，沒能完整看表演。'],
  ['第十二章', '出道不是終點', '打歌、簽名會、粉絲信、綜藝與新人獎資格期，逐步成長。']
];
var ARCHIVE = ['第一次聚餐合照', '團名手稿', '宿舍 Vlog', '官方形象照', 'Ink the Stars Demo', '出道專輯《FIRST ORBIT》', '出道前夜紀錄', '首次舞台', '第一封粉絲信', 'AMA 年度最佳新人', '三週年票券'];
var HEART = {
  lujin: ['習慣妳在身邊', '原來妳不是理所當然', '開始在意的事', '不只是朋友', '早就不是朋友了', '我們的第一天', '屬於我們的旋律'],
  baiyuche: ['值得留意的人', '工作以外的妳', '開始期待下一次見面', '私人行程', '想與妳共度的時間', '我們的第一天', '只屬於兩人的樂章'],
  xiayaoan: ['妳看見了我的努力', '希望妳也能依靠我', '想讓妳看見的自己', '這一次由我邀請', '這一次，換我走向妳', '我們的第一天', '一起收藏的笑容'],
  shenluheng: ['值得信任的判斷', '工作以外的例外', '開始考慮兩個人的未來', '為妳留下的時間', '我的未來，有妳的位置', '我們的第一天', '一起決定的未來']
};
var GROUPS = [
  ['Aquila', 'SE125 出道的前輩團，力量、隊形與王者感；江春佐、韓翔真、顧蓮司、程燦、唐晴翔、姜綾人、羅予澈、葉透真、白陽向、高理久。'],
  ['Pegasus', '王子系男團；皇甫憐央、沈禮司、賀清聆、桐天朗。出道年份待公開。'],
  ['Delphinus', '清新流線女團；江澪、林夏生、白小栞、沈蘭、蘇美琴。出道年份待公開。']
];
var NPCS = [['裴靜嵐', '創辦人兼董事長'], ['周明修', '總經理'], ['林知夏', '藝人經紀部主管'], ['方以諾', '行銷企劃部主管'], ['程曼音', '音樂總監'], ['高翔', '舞蹈指導老師'], ['陳柏哲（阿哲）', '舞台監督'], ['陳默', '錄音工程師'], ['唐小葵', '造型師'], ['許言寧', '法務主管'], ['梁承岳', '財務行政'], ['蘇以晴', '公關'], ['徐可昕', '隨團助理候選']];

function defaults() {
  var wl = {};
  MEMBERS.forEach(function (m) {
    /* visibility 預設 private：交往不自動公開，公開與否待蓮定規則後
       由玩家明確選擇，告白流程永遠不改 visibility。 */
    wl[m.id] = { affection: 0, bond: 0, stage: 'initial', confession: 'none', anniversary: null, dates: [], heartUnlocked: 0, memory: [], nickname: '', visibility: 'private', publicConfirmedAt: null };
  });
  return {
    schema: 2, version: VERSION, migratedFrom: null, audit: [],
    /* 好感尺度與主存檔一致（affinity，羈絆等級 0/30/80/150/250/400）；
       告白門檻單一來源 confessAffinity=100，與戀愛入口共用。候選值待平衡。 */
    config: { affectionMax: 9999, confessAffinity: 100,
      thresholds: [0, 30, 80, 100, 150, 250, 400, 650],
      /* 選項好感（2026-12-21 批准）：普通+2/貼合+5/重要+8/不喜歡0/
         觸界線-2，逐項表在 storynew CHOICE_AFFINITY（單一來源），
         首次計分、防刷、無每日/終身上限，數值不顯示對話。 */
      choiceEffects: { status: 'APPROVED_2026-12-21',
        scale: { normal: 2, fit: 5, important: 8, zero: 0, boundary: -2 },
        dailyCap: null, lifetimeCap: null, firstScoreOnly: true },
      /* 戀愛規則（2026-12-21 蓮批准，可配置）：各成員世界線獨立、
         不互斥、不自動公開、公開須玩家主動確認、告白加主線進度
         前置、稱呼依階段漸進（親暱稱呼只在交往後）；交往不影響
         其他團員、資源與經營（core 不寫主存檔）。 */
      romanceRules: { mutualExclusion: false, autoPublic: false,
        publicRequiresPlayerConfirm: true,
        confessRequiresChapter: 'ch12',
        nicknameThresholds: [30, 80] },
      status: 'CANDIDATE_NOT_FINAL' },
    knowledge: { hotelFamily: { player: true, lujin: true, baiyuche: true, shenluheng: false, xiayaoan: false, public: false },
                 auntRelation: { player: true, lujin: false, baiyuche: false, shenluheng: false, xiayaoan: false, public: false },
                 dormSource: { player: true, lujin: false, baiyuche: false, shenluheng: false, xiayaoan: false, public: false } },
    /* 戀愛世界線依玩家隔離：romanceOwner＝目前 worldlines 的擁有者
       （playerKeyFor 名字鍵）；換玩家時舊的封存進 worldlinesByOwner，
       不串給新玩家、切回原玩家原樣還原，不刪除任何人的紀錄。 */
    romanceOwner: null, worldlinesByOwner: {},
    currentWorldline: 'common', worldlines: wl,
    archiveUnlocked: [], life: { work: {}, life: {}, bond: {} }, producer: { flags: {} }
  };
}
function merge(base, extra) {
  if (!extra || typeof extra !== 'object') return base;
  Object.keys(extra).forEach(function (k) {
    if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], extra[k]);
    else if (extra[k] !== undefined) base[k] = extra[k];
  });
  return base;
}
var STAGE_NAMES = ['初始關係', '熟悉', '信任', '告白資格',
  '只給你看的一面', '軌道上的同行者', '命定的星軌', '深度羈絆'];
function confessThreshold(state) {
  var v = state && state.config && Number(state.config.confessAffinity);
  return v > 0 ? v : defaults().config.confessAffinity;
}
function stageFor(value, thresholds) {
  var names = STAGE_NAMES;
  var i = 0; (thresholds || defaults().config.thresholds).forEach(function (t, idx) { if (value >= t) i = idx; });
  return names[i];
}
function canKnow(state, topic, who) {
  var t = state && state.knowledge && state.knowledge[topic];
  return !!(t && t[who]);
}
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 與 index/gap456 既有 playerKeyFor 同一演算法（改名產生不同鍵）；
   astra-romance-core.test.js 驗證兩邊一致，避免隔離鍵分岔。 */
function playerKeyFor(name) {
  name = String(name || '').trim();
  if (!name) return 'guest';
  var h = 0;
  for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}
function normalizeWorldlines(state) {
  if (!isObj(state.worldlines)) state.worldlines = defaults().worldlines;
  var fresh = defaults().worldlines;
  MEMBERS.forEach(function (m) {
    if (!isObj(state.worldlines[m.id])) state.worldlines[m.id] = fresh[m.id];
    if (!state.worldlines[m.id].visibility)
      state.worldlines[m.id].visibility = 'private';
    if (state.worldlines[m.id].publicConfirmedAt === undefined)
      state.worldlines[m.id].publicConfirmedAt = null;
  });
}
/* 世界線玩家隔離（就地修改 state）：同玩家/改名（knownOwnerKeys 含
   歷來名字鍵）原樣接續；換玩家封存舊的、還原或新開目前玩家的，
   其他欄位（紀事/設定/知情）不動。舊存檔無 romanceOwner 時由目前
   玩家接續既有世界線（不清空、不猜是誰的）。 */
function ensureRomanceOwner(state, ownerKey, knownOwnerKeys) {
  if (!isObj(state) || !ownerKey) return { switched: false, adopted: false };
  if (!isObj(state.worldlinesByOwner)) state.worldlinesByOwner = {};
  normalizeWorldlines(state);
  if (!state.romanceOwner) {
    state.romanceOwner = ownerKey;
    return { switched: false, adopted: true };
  }
  if (state.romanceOwner === ownerKey ||
      (knownOwnerKeys || []).indexOf(state.romanceOwner) >= 0) {
    state.romanceOwner = ownerKey;
    return { switched: false, adopted: false };
  }
  state.worldlinesByOwner[state.romanceOwner] = {
    worldlines: state.worldlines,
    currentWorldline: state.currentWorldline || 'common' };
  var stash = state.worldlinesByOwner[ownerKey];
  if (stash && isObj(stash.worldlines)) {
    state.worldlines = stash.worldlines;
    state.currentWorldline = stash.currentWorldline || 'common';
    delete state.worldlinesByOwner[ownerKey];
  } else {
    state.worldlines = defaults().worldlines;
    state.currentWorldline = 'common';
  }
  state.romanceOwner = ownerKey;
  normalizeWorldlines(state);
  return { switched: true, adopted: false };
}
/* 選項好感 core 鏡像：正式計分走 storynew applyChoiceAffinity
   （寫主存檔 affinity、首次計分防刷）；此處只依批准尺度把單一
   delta 鏡像進 worldline，delta 須在 {8,5,2,0,-2} 內，否則不套用。
   choiceId 保留相容舊呼叫（未標記選項不計分）。 */
function applyChoiceEffect(state, memberId, choiceId, delta) {
  var scale = [8, 5, 2, 0, -2];
  if (scale.indexOf(delta) < 0)
    return { applied: false, status: 'UNMARKED_OR_BAD_DELTA' };
  var w = state.worldlines && state.worldlines[memberId];
  if (!w) return { applied: false, status: 'NO_EFFECT' };
  var max = Number(state.config.affectionMax) || 9999;
  w.affection = Math.max(0, Math.min(max, (Number(w.affection) || 0) + delta));
  return { applied: true, delta: delta, affection: w.affection };
}
/* Confession is a state machine; never auto-accepts, rejection never locks or deducts.
   只改該成員自己的世界線：不動其他團員、不動資源/通告（那些不在
   core 內，本函式也不寫主存檔）、不自動公開（visibility 不變）。 */
function romanceRules(state) {
  var r = state && state.config && state.config.romanceRules;
  return isObj(r) ? r : defaults().config.romanceRules;
}
function confess(state, memberId, choice, dateStr, ctx) {
  var w = state.worldlines[memberId]; if (!w) throw new Error('unknown member');
  if (!w.visibility) w.visibility = 'private';
  /* 門檻與戀愛入口一致：好感未達 confessAffinity 不能接受告白，
     狀態不變（defer/reject 不受門檻限制，拒絕不扣分不封鎖） */
  if (choice === 'accept' && (Number(w.affection) || 0) < confessThreshold(state)) {
    w.confessBlocked = confessThreshold(state) - (Number(w.affection) || 0);
    w.confessBlockedReason = 'affinity';
    return w;
  }
  /* 主線進度前置（可配置 confessRequiresChapter；ctx.readChapters
     須由呼叫端以可信存檔進度提供。缺失/非陣列一律不放行
     （fail-closed），舊呼叫未傳 ctx 不得繞過告白門檻；
     defer/reject 不受此限，拒絕不扣分不封鎖） */
  var reqCh = romanceRules(state).confessRequiresChapter;
  if (choice === 'accept' && reqCh &&
      !(ctx && Array.isArray(ctx.readChapters) &&
        ctx.readChapters.indexOf(reqCh) >= 0)) {
    w.confessBlocked = 0;
    w.confessBlockedReason = 'progress';
    return w;
  }
  delete w.confessBlocked;
  delete w.confessBlockedReason;
  if (choice === 'accept') { w.confession = 'accepted'; w.stage = 'lover'; w.anniversary = dateStr || null; }
  else if (choice === 'defer') { w.confession = 'deferred'; }
  else if (choice === 'reject') { w.confession = 'rejected_reopenable'; }
  else throw new Error('unknown choice');
  return w;
}
/* 公開確認（2026-12-21 批准）：交往永不自動公開；改公開須已交往
   且玩家主動確認（playerConfirmed===true），只改該成員世界線，
   不影響其他團員/資源/經營；改回私人同樣須玩家主動操作。 */
function setVisibility(state, memberId, visibility, opts) {
  var w = state && state.worldlines && state.worldlines[memberId];
  if (!w) return { ok: false, reason: 'unknown-member' };
  if (visibility !== 'public' && visibility !== 'private')
    return { ok: false, reason: 'unknown-visibility' };
  opts = opts || {};
  if (romanceRules(state).publicRequiresPlayerConfirm &&
      opts.playerConfirmed !== true)
    return { ok: false, reason: 'needs-player-confirm',
      visibility: w.visibility || 'private' };
  if (visibility === 'public' && w.confession !== 'accepted')
    return { ok: false, reason: 'not-accepted',
      visibility: w.visibility || 'private' };
  w.visibility = visibility;
  w.publicConfirmedAt = visibility === 'public'
    ? (opts.at || new Date().toISOString()) : null;
  return { ok: true, visibility: w.visibility,
    publicConfirmedAt: w.publicConfirmedAt };
}
/* 稱呼階段（漸進，不分階段叫親暱稱呼）：0 正式／1 熟悉／
   2 專屬暱稱／3 交往後親暱。實際暱稱文字由 index callName 擁有，
   門檻與其一致（30/80，可配置）。 */
function nicknameStage(state, memberId) {
  var w = state && state.worldlines && state.worldlines[memberId];
  if (!w) return 0;
  if (w.confession === 'accepted') return 3;
  var th = romanceRules(state).nicknameThresholds || [30, 80];
  var aff = Number(w.affection) || 0;
  if (aff >= (Number(th[1]) || 80)) return 2;
  if (aff >= (Number(th[0]) || 30)) return 1;
  return 0;
}
function addMemory(state, memberId, text) {
  var w = state.worldlines[memberId]; if (!w) throw new Error('unknown member');
  w.memory.push({ at: new Date().toISOString(), text: String(text).slice(0, 500) });
  if (w.memory.length > 200) w.memory = w.memory.slice(-200);
  return w.memory.length;
}
function fixNames(text) {
  var out = String(text);
  Object.keys(NAME_FIX).forEach(function (k) { out = out.split(k).join(NAME_FIX[k]); });
  return out;
}
var api = { VERSION: VERSION, MEMBERS: MEMBERS, CITIES: CITIES, CHAPTERS: CHAPTERS, ARCHIVE: ARCHIVE, HEART: HEART,
  defaults: defaults, merge: merge, stageFor: stageFor, STAGE_NAMES: STAGE_NAMES,
  confessThreshold: confessThreshold, canKnow: canKnow, confess: confess, addMemory: addMemory, fixNames: fixNames,
  romanceRules: romanceRules, setVisibility: setVisibility, nicknameStage: nicknameStage,
  playerKeyFor: playerKeyFor, ensureRomanceOwner: ensureRomanceOwner,
  applyChoiceEffect: applyChoiceEffect,
  open: function () {} /* browser layer replaces with real panel opener */ };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraCore = api;
if (typeof document === 'undefined') return;

/* ---------- browser layer ---------- */
function load() {
  var d = defaults();
  try { merge(d, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) {}
  /* 舊尺度 config（門檻千級）遷移到主存檔好感尺度，關係狀態不動 */
  if (!d.config || !Array.isArray(d.config.thresholds) ||
      d.config.thresholds.some(function (x) { return x >= 1000; }) ||
      !(Number(d.config.confessAffinity) > 0)) {
    d.config = defaults().config;
    d.audit.push({ at: new Date().toISOString(),
      action: 'config-affection-scale-migrate' });
  }
  if (!d.migratedFrom) {
    try {
      var units = JSON.parse(localStorage.getItem('astra-units-v1') || 'null');
      if (units) { d.migratedFrom = 'astra-units-v1'; d.legacyProfile = units.profile || null; d.audit.push({ at: new Date().toISOString(), action: 'migrate-readonly', from: 'astra-units-v1' }); }
    } catch (e) {}
  }
  return d;
}
var S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
/* 戀愛入口與主存檔同一資料來源：好感讀主存檔 members[英文id].affinity
   鏡像進 core（不各算各的）；開啟面板前先重讀 core（gap456 可能剛
   做完換玩家隔離）並確認世界線擁有者，避免舊玩家狀態被覆寫回去。 */
var MAIN_ID = { lujin: 'viren', baiyuche: 'silas', xiayaoan: 'nova', shenluheng: 'noir' };
function readStored(key) {
  try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
  catch (e) { return null; }
}
function syncRomanceFromMain() {
  S = load();
  var main = readStored('astra-ink-share-save-v1') || {};
  var name = (main.player && String(main.player.name || '').trim()) || '';
  var reg = readStored('astra-identity-v1');
  var known = ((reg && reg.names) || []).map(function (n) { return playerKeyFor(n); });
  ensureRomanceOwner(S, playerKeyFor(name), known);
  MEMBERS.forEach(function (m) {
    var rec = main.members && main.members[MAIN_ID[m.id]];
    if (rec && typeof rec.affinity === 'number')
      S.worldlines[m.id].affection = rec.affinity;
  });
  save();
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

var css = document.createElement('style');
css.textContent =
'#au-panel{padding:56px 14px 14px!important;box-sizing:border-box}' +
'#au-card{max-height:calc(100dvh - 84px)!important;overflow-y:auto!important;overscroll-behavior:contain}' +
'#au-close{flex:0 0 auto!important;width:auto!important;min-width:76px;height:42px;white-space:nowrap;padding:9px 18px!important}' +
'#ac-btn{position:fixed;right:14px;bottom:148px;z-index:129;background:linear-gradient(135deg,#3b2a7a,#7a62d6);color:#fff;border:1px solid #d9c8ff;border-radius:999px;padding:10px 16px;font-weight:700;cursor:pointer;box-shadow:0 6px 24px rgba(80,40,180,.4)}' +
'#ac-panel{position:fixed;inset:0;z-index:99993;background:rgba(12,8,32,.74);display:none;align-items:flex-start;justify-content:center;padding:56px 14px 14px;box-sizing:border-box}' +
'#ac-card{background:linear-gradient(180deg,#241a4d,#171233);color:#f3efff;border:1px solid #8f76e8;border-radius:20px;width:100%;max-width:860px;max-height:calc(100dvh - 84px);overflow-y:auto;overscroll-behavior:contain;padding:18px;box-sizing:border-box}' +
'#ac-head{position:sticky;top:-18px;background:#241a4d;padding:10px 0 8px;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;gap:12px}' +
'#ac-close{flex:0 0 auto;width:auto;min-width:76px;height:42px;white-space:nowrap;background:#b388ff;color:#1c123f;border:0;border-radius:999px;padding:9px 18px;font-weight:800;cursor:pointer}' +
'.ac-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.ac-tab{background:#35256e;color:#e9e2ff;border:1px solid #7a62d6;border-radius:999px;padding:7px 12px;cursor:pointer}.ac-tab.on{background:#b388ff;color:#1c123f;font-weight:800}' +
'.ac-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.ac-box{background:rgba(255,255,255,.06);border:1px solid rgba(190,170,255,.35);border-radius:14px;padding:12px;margin:8px 0}' +
'.ac-muted{opacity:.8;font-size:.92em;line-height:1.65}.ac-act{background:#b388ff;color:#1c123f;border:0;border-radius:999px;padding:9px 16px;font-weight:800;cursor:pointer;margin:4px 6px 4px 0;white-space:nowrap}' +
'#ac-card input,#ac-card textarea,#ac-card select{width:100%;box-sizing:border-box;background:#120d2c;color:#fff;border:1px solid #7a62d6;border-radius:10px;padding:10px;margin:6px 0}' +
'.ac-entry{margin:10px 14px;background:linear-gradient(135deg,#3b2a7a,#7a62d6);color:#fff;border:1px solid #d9c8ff;border-radius:999px;padding:10px 16px;font-weight:700;cursor:pointer}' +
'@media(max-width:640px){#ac-card{max-width:100%;padding:14px}#ac-panel{padding:52px 8px 8px}.ac-grid{grid-template-columns:1fr}#ac-btn{bottom:142px}}' +
'@media(min-width:1024px){#ac-card{max-width:1080px}.ac-grid{grid-template-columns:repeat(3,1fr)}}';
document.head.appendChild(css);

var btn = document.createElement('button'); btn.id = 'ac-btn'; btn.textContent = '新版核心';
btn.setAttribute('aria-label', '開啟新版核心：主線、星墨日常、紀事、戀愛世界線');
var panel = document.createElement('div'); panel.id = 'ac-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'ASTRA:INK 新版核心');
panel.innerHTML = '<div id="ac-card"><div id="ac-head"><div><h2 style="margin:0">ASTRA:INK 新版核心</h2><div class="ac-muted">陪他們從招募走到出道，日常與紀事都在這裡</div></div><button id="ac-close">關閉</button></div><div class="ac-tabs" id="ac-tabs"></div><div id="ac-body"></div></div>';
document.body.appendChild(btn); document.body.appendChild(panel);
function openPanel() { syncRomanceFromMain(); panel.style.display = 'flex'; render(); }
api.open = openPanel; global.AstraCore = api;
btn.onclick = openPanel;
panel.querySelector('#ac-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) { if (e.target === panel) panel.style.display = 'none'; });

function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
var TABS = [['story', '新版主線'], ['life', '星墨日常'], ['archive', '紀事'], ['romance', '戀愛世界線'], ['world', '城市與團體']];
if (isProducerFlag()) TABS = TABS.concat([['producer', '製作人工具'], ['data', '資料與遷移']]);
var cur = 'story', curMember = 'lujin';
function boxes(items) { return '<div class="ac-grid">' + items.map(function (x) { return '<div class="ac-box"><h4>' + esc(x[0]) + '</h4><p class="ac-muted">' + esc(x[1]) + '</p></div>'; }).join('') + '</div>'; }

function render() {
  var t = panel.querySelector('#ac-tabs'); t.innerHTML = '';
  TABS.forEach(function (x) {
    var b = document.createElement('button'); b.className = 'ac-tab' + (cur === x[0] ? ' on' : ''); b.textContent = x[1];
    b.onclick = function () { cur = x[0]; render(); }; t.appendChild(b);
  });
  var b = panel.querySelector('#ac-body');
  if (cur === 'story') {
    /* 未讀章不顯示標題與概要（2026-12-22 修復：先前全章概要可直接
       點開，屬提前揭露）；已讀進度讀 storynew 權威進度，製作人全開。 */
    var readSet = {};
    try {
      var prog = global.AstraStoryProgress
        ? global.AstraStoryProgress.legacyView(localStorage)
        : JSON.parse(localStorage.getItem(
            'astra-storynew-progress-v1') || 'null');
      ((prog && prog.read) || []).forEach(function (id) {
        readSet[id] = true; });
    } catch (e) {}
    b.innerHTML = '<p class="ac-muted">主線章節目錄；還沒讀到的章節，先不展開。</p>' +
      CHAPTERS.map(function (c, i) {
        var secId = 'ch' + String(i).padStart(2, '0');
        if (!isProducerFlag() && !readSet[secId])
          return '<div class="ac-box"><strong>' + esc(c[0]) +
            '</strong> <span class="ac-muted">讀完上一章後展開</span></div>';
        return '<details class="ac-box"><summary><strong>' + esc(c[0]) +
          '《' + esc(c[1]) + '》</strong> <span class="ac-muted">點開看本章概要</span></summary><p class="ac-muted">' +
          esc(c[2]) + '</p></details>';
      }).join('');
  } else if (cur === 'life') {
    var cols = [['work', 'WORK 工作', ['確認通告', '企劃進度', '跨部門聯繫']], ['life', 'LIFE 生活', ['宿舍日常', '城市探索', '休假安排']], ['bond', 'BOND 情感', ['私人訊息', '陪伴互動', '共同回憶']]];
    b.innerHTML = '<p class="ac-muted">不強迫每日全完成、未登入不扣分；角色有獨立作息與拒絕權。</p><div class="ac-grid">' +
      cols.map(function (c) { return '<div class="ac-box"><h4>' + c[1] + '</h4>' + c[2].map(function (x, i) {
        var id = c[0] + '-' + i; return '<label style="display:block;margin:8px 0"><input type="checkbox" data-life="' + id + '" ' + (S.life[c[0]][id] ? 'checked' : '') + ' style="width:auto"> ' + esc(x) + '</label>';
      }).join('') + '</div>'; }).join('') + '</div>';
    b.querySelectorAll('[data-life]').forEach(function (cb) { cb.onchange = function () { var p = cb.dataset.life.split('-'); S.life[p[0]][cb.dataset.life] = cb.checked; save(); }; });
  } else if (cur === 'archive') {
    b.innerHTML = '<h3>星墨紀事 ARCHIVE（主線免費，與抽卡分開）</h3>' + boxes(ARCHIVE.map(function (x, i) {
      return [S.archiveUnlocked.indexOf(i) >= 0 ? x : '未解鎖紀事', S.archiveUnlocked.indexOf(i) >= 0 ? '已收藏' : '隨主線進度慢慢收藏'];
    })) + '<h3>心動紀事 HEART ARCHIVE</h3><p class="ac-muted">核心情感紀事不強制抽卡；未解鎖不提前顯示標題與 CG。</p>' +
      boxes(MEMBERS.map(function (m) { return [m.name, '已解鎖 ' + S.worldlines[m.id].heartUnlocked + ' / ' + HEART[m.id].length + ' 節點']; }));
  } else if (cur === 'romance') {
    var m = MEMBERS.filter(function (x) { return x.id === curMember; })[0], w = S.worldlines[curMember];
    /* 玩家可見文字不外露內部數值/狀態碼：只給階段與關係的自然說法 */
    var relText = { accepted: '正式交往中', deferred: '告白先擱置，慢慢來',
      rejected_reopenable: '維持原本關係（可再談）' }[w.confession] || '尚未告白';
    b.innerHTML = '<div class="ac-tabs">' + MEMBERS.map(function (x) { return '<button class="ac-tab' + (curMember === x.id ? ' on' : '') + '" data-m="' + x.id + '">' + x.name + '</button>'; }).join('') + '</div>' +
      '<div class="ac-box"><h3>' + m.name + '｜' + m.core + '</h3><p class="ac-muted">約會方向：' + m.dateSpot + '<br>關係：' + relText + (w.anniversary ? '｜紀念日 ' + esc(w.anniversary) : '') + '<br>你們的階段：' + stageFor(w.affection, S.config.thresholds) +
      (w.confession === 'accepted' ? '<br>這是只屬於你們兩個人的事，不會自動公開。' +
        '<br>目前狀態：' + (w.visibility === 'public' ? '已公開' : '未公開') : '') + '</p>' +
      (w.confession === 'accepted'
        ? '<button class="ac-act" id="ac-visibility">' +
          (w.visibility === 'public' ? '改回未公開' : '公開我們的關係') +
          '</button>' : '') +
      '<p class="ac-muted">告白須綜合主線、個人故事與玩家意願，不因數值自動交往；拒絕不扣分、不封鎖。' +
      ((Number(w.affection) || 0) < confessThreshold(S)
        ? '感情還在慢慢累積，不用急著定義。' : '') + '</p>' +
      '<button class="ac-act" data-confess="accept"' +
      ((Number(w.affection) || 0) < confessThreshold(S) ? ' disabled' : '') +
      '>接受告白</button><button class="ac-act" data-confess="defer">需要時間</button><button class="ac-act" data-confess="reject">維持原本關係</button>' +
      '<button class="ac-act" id="ac-switch">切到此世界線</button></div>' +
      '<div class="ac-box"><h4>AI 記憶（此世界線獨立）</h4><p class="ac-muted">共 ' + w.memory.length + ' 筆，只屬於' + m.name + '世界線，不與其他成員互讀。</p><textarea id="ac-mem" rows="2" placeholder="記下一件共同經歷"></textarea><button class="ac-act" id="ac-addmem">加入記憶</button></div>';
    b.querySelectorAll('[data-m]').forEach(function (x) { x.onclick = function () { curMember = x.dataset.m; render(); }; });
    b.querySelectorAll('[data-confess]').forEach(function (x) { x.onclick = function () { syncRomanceFromMain(); var prog = readStored('astra-storynew-progress-v1'); var wAfter = confess(S, curMember, x.dataset.confess, new Date().toISOString().slice(0, 10), { readChapters: (prog && prog.read) || [] }); if (x.dataset.confess === 'accept' && !wAfter.confessBlocked && !wAfter.confessBlockedReason) S.currentWorldline = curMember; S.audit.push({ at: new Date().toISOString(), action: 'confession-' + x.dataset.confess, member: curMember, via: 'core-romance' }); save(); render(); }; });
    var visBtn = b.querySelector('#ac-visibility');
    if (visBtn) visBtn.onclick = function () {
      var target = S.worldlines[curMember].visibility === 'public' ? 'private' : 'public';
      var ask = target === 'public'
        ? '確定要公開你們的關係嗎？公開後大家都會知道。'
        : '確定要改回未公開嗎？';
      if (!window.confirm(ask)) return;
      var r = setVisibility(S, curMember, target, { playerConfirmed: true });
      if (r.ok) { S.audit.push({ at: new Date().toISOString(), action: 'visibility-' + target, member: curMember, via: 'core-romance' }); save(); }
      render();
    };
    b.querySelector('#ac-switch').onclick = function () { S.currentWorldline = curMember; save(); render(); };
    b.querySelector('#ac-addmem').onclick = function () { var v = b.querySelector('#ac-mem').value.trim(); if (v) { addMemory(S, curMember, v); save(); render(); } };
  } else if (cur === 'world') {
    b.innerHTML = '<h3>星瀾國五城市</h3>' + boxes(CITIES.map(function (c) {
      var open = c[2] || (global.AstraPlayerLife && global.AstraPlayerLife.logic.cityOpenByName &&
        global.AstraPlayerLife.logic.cityOpenByName(c[0]));
      return [c[0], c[1] + (open ? '' : '（尚未造訪）')];
    })) +
      '<h3>其他團體</h3>' + boxes(GROUPS) + '<h3>星蝕方舟娛樂 NPC</h3>' + boxes(NPCS);
  } else if (cur === 'producer') {
    b.innerHTML = '<div class="ac-box"><h3>製作人工具（本機測試版）</h3><p class="ac-muted">伺服器後台權限與營運控制仍待施工；此處只管理本機測試設定，不影響正式服與其他玩家。</p>' +
      '<label>好感上限（候選）<input id="ac-max" type="number" value="' + S.config.affectionMax + '"></label>' +
      '<label>告白門檻好感（候選，與戀愛入口共用）<input id="ac-confess" type="number" value="' + confessThreshold(S) + '"></label>' +
      '<button class="ac-act" id="ac-savecfg">儲存設定</button><button class="ac-act" id="ac-export">匯出核心資料 JSON</button>' +
      '<p class="ac-muted">審計紀錄 ' + S.audit.length + ' 筆；知情權限：酒店家世公開=' + canKnow(S, 'hotelFamily', 'public') + '，姑姑關係公開=' + canKnow(S, 'auntRelation', 'public') + '（揭露前不提前顯示）。</p></div>';
    b.querySelector('#ac-savecfg').onclick = function () { var v = parseInt(b.querySelector('#ac-max').value, 10); var c = parseInt(b.querySelector('#ac-confess').value, 10); if (v > 0) S.config.affectionMax = v; if (c > 0) { S.config.confessAffinity = c; S.config.thresholds[3] = c; } S.audit.push({ at: new Date().toISOString(), action: 'config-affection', value: v, confessAffinity: S.config.confessAffinity }); save(); render(); };
    b.querySelector('#ac-export').onclick = function () {
      var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'astra-core-v2-export.json'; a.click(); URL.revokeObjectURL(a.href);
    };
  } else {
    b.innerHTML = '<div class="ac-box"><h3>資料相容與遷移</h3><p class="ac-muted">核心資料獨立存於 astra-core-v2，不覆寫既有存檔、卡牌、星墨與聊天。舊版星墨日常資料以唯讀方式遷移' + (S.migratedFrom ? '（已遷移自 ' + esc(S.migratedFrom) + '）' : '') + '。正式遷移前仍須盤點既有玩家分布，不重置、不固定倍數換算。</p>' +
      '<button class="ac-act" id="ac-backup">下載備份</button></div>';
    b.querySelector('#ac-backup').onclick = function () {
      var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'astra-core-v2-backup.json'; a.click(); URL.revokeObjectURL(a.href);
    };
  }
}

/* Integrate entry into existing navigation pages instead of only floating:
   inject a contextual entry when 探索/行程/收藏/主頁 content is present. */
function injectEntry() {
  if (document.getElementById('ac-entry')) return;
  var main = document.querySelector('main') || document.body;
  var e = document.createElement('button'); e.id = 'ac-entry'; e.className = 'ac-entry';
  e.textContent = '星墨日常・新版核心'; e.onclick = openPanel;
  main.insertBefore(e, main.firstChild);
}
/* Correct legacy wrong names anywhere they render (cached/old modules). */
function fixDomNames() {
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  var n; while ((n = walker.nextNode())) { var v = fixNames(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  /* Old terms also hide in attributes (aria-label/title/placeholder), which
     text-node fixing never reaches — screen readers and tooltips included. */
  document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(function (el) {
    ['aria-label', 'title', 'placeholder'].forEach(function (attr) {
      var cur = el.getAttribute(attr);
      if (!cur) return;
      var fixed = fixNames(cur);
      if (fixed !== cur) el.setAttribute(attr, fixed);
    });
  });
}
var queued = false;
new MutationObserver(function () {
  if (queued) return; queued = true;
  setTimeout(function () { queued = false; injectEntry(); fixDomNames(); }, 300);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', function () { injectEntry(); fixDomNames(); });
setTimeout(function () { injectEntry(); fixDomNames(); }, 800);
save();
})(typeof window !== 'undefined' ? window : globalThis);
