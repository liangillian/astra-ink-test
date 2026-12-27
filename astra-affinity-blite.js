/* ASTRA:INK 日常好感 B-lite（2026-12-21 蓮批准；測試服本機，未部署）
單一規則來源：前端與後端權威（B 線）共用本檔 RULES 與純函式，
後端引用方式：import/require 本檔取 RULES + chatGranted/apGranted/
giftReward/patGranted/mergeStates，勿在 SQL/Edge 另抄數字。
原則：聊天不限次、只遞減好感不冷淡不停回不降回覆品質；
基礎值不下修、AP 只軟遞減不雙降；送禮兩入口同一表同一計數；
dislike 好感 0，僅明確越界 -2。正式服不動、零付費、無劇透。 */
(function (global) {
'use strict';

var RULES = Object.freeze({
version: 'blite-20261221',
timezone: 'Asia/Taipei',
chat: Object.freeze({ fullUntil: 10, halfUntil: 30, halfCap: 1,
/* 前10全額；11-30減半封頂+1；30後0（只熟悉度，熟悉度由聊天系統照常+1） */
duplicateAffinity: 0, boundaryFloor: -2}),
pat: Object.freeze({ perUse: 2, dailyCap: 6}),
ap: Object.freeze({ fullUntilTotal: 15, /* 每人每日 AP 好感前15全額，超出部分減半（無條件捨去） */
appliesToApCostOnly: true, giftAndPatExcluded: true}),
gift: Object.freeze({
supplyPerDay: 3, /* 禮物補給（商城小禮物）3/日，不下修 */
sendPerMemberPerDay: 10, /* 送禮每人10/日，兩入口合計，不下修 */
/* 統一表：AP 送慰問品與商城送禮同一喜好/心情/收益/交易規則，
入口演出（台詞/畫面）可異。fav 心情>=99 時好感雙倍（沿用商城規則，兩入口一致）。 */
tiers: Object.freeze({
fav: Object.freeze({ affinity: 6, mood: 3, doubleAffinityAtMood: 99}),
like: Object.freeze({ affinity: 3, mood: 2}),
neutral: Object.freeze({ affinity: 1, mood: 1}),
dislike: Object.freeze({ affinity: 0, mood: -2}),
boundary: Object.freeze({ affinity: -2, mood: -2}) /* 僅明確越界禮物；現行品項無此級 */
}),
tierAliases: Object.freeze({ love: 'fav', dis: 'dislike', ok: 'neutral'})
}),
/* 一次性/其他來源納預算：維持原值，只記錄來源（ledger），不遞減不回收 */
ledgerSources: Object.freeze(['card-story', 'collection-bond', 'activity',
'mailbox', 'minigame', 'quest', 'shop-supply-gift', 'chat', 'pat', 'ap', 'gift'])
});

var STORAGE_KEY = 'astra-affinity-blite-v1'; /* 已列入 owner-isolation RAISING_KEYS：
換玩家封存/還原；作用中一份隨 astra-* 同步上雲（切裝置接續），封存鍵不上雲。 */
var MAIN_SAVE_KEY = 'astra-ink-share-save-v1';
var MEMBERS = ['viren', 'silas', 'nova', 'noir'];

/* ---------- 純函式（後端可直接引用） ---------- */
function taipeiDate(now) {
var d = now? new Date(now): new Date();
try {
return new Intl.DateTimeFormat('en-CA', { timeZone: RULES.timezone,
year: 'numeric', month: '2-digit', day: '2-digit'}).format(d);
} catch (e) {
return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
'-' + String(d.getDate()).padStart(2, '0');
}
}
function normalizeText(t) {
return String(t == null? '': t).toLowerCase()
.replace(/[\s　]+/g, '')
.replace(/[，。！？、；：「」『』（）()\[\]{}<>《》"'`~～…·・,.!?;:\-_=+|\\/@#$%^&*]/g, '');
}
function contentHash(memberId, text) {
var s = memberId + '|' + normalizeText(text), h = 2166136261;
for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
return (h >>> 0).toString(36) + '-' + s.length;
}
/* countBefore = 今天已計分則數（去重後）；回傳本則好感 */
function chatGranted(baseDelta, countBefore) {
var d = Number(baseDelta) || 0;
if (d <= 0) return Math.max(d, RULES.chat.boundaryFloor); /* 負面不遞減、越界下限-2 */
var n = countBefore + 1;
if (n <= RULES.chat.fullUntil) return d;
if (n <= RULES.chat.halfUntil)
return Math.min(RULES.chat.halfCap, Math.ceil(d / 2));
return 0;
}
function patGranted(grantedToday) {
return Math.max(0, Math.min(RULES.pat.perUse, RULES.pat.dailyCap - (grantedToday || 0)));
}
/* totalBefore = 今天該成員已得 AP 好感；基礎值不動，超出15的部分減半 */
function apGranted(baseDelta, totalBefore) {
var d = Number(baseDelta) || 0;
if (d <= 0) return d;
var full = Math.min(d, Math.max(0, RULES.ap.fullUntilTotal - (totalBefore || 0)));
return full + Math.floor((d - full) / 2);
}
function giftTier(tier) {
return RULES.gift.tierAliases[tier] || tier;
}
function giftReward(tier, memberMood) {
var t = RULES.gift.tiers[giftTier(tier)] || RULES.gift.tiers.neutral;
var dbl =!!(t.doubleAffinityAtMood && (memberMood || 0) >= t.doubleAffinityAtMood);
return { tier: giftTier(tier), affinity: dbl? t.affinity * 2: t.affinity,
mood: t.mood, double: dbl};
}
function playerKeyFor(name) { /* 與 owner-isolation 同演算法 */
name = String(name || '').trim();
if (!name) return 'guest';
var h = 0;
for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}

/* ---------- 持久化狀態（owner 隔離 + 跨裝置同步鍵） ---------- */
function emptyDay() {
var d = {};
MEMBERS.forEach(function (m) {
d[m] = { chatCount: 0, chatHashes: [], patGranted: 0, apTotal: 0, giftSent: 0};
});
return d;
}
function emptyState(owner, date) {
return { v: 1, owner: owner, date: date, day: emptyDay(),
ledger: [], claims: {}, totalsBySource: {}};
}
function isObj(v) { return!!v && typeof v === 'object' &&!Array.isArray(v);}

function createStore(storage, opts) {
opts = opts || {};
var nowFn = opts.now || function () { return Date.now();};
function owner() {
if (opts.owner) return opts.owner;
try {
var s = JSON.parse(storage.getItem(MAIN_SAVE_KEY) || 'null');
return playerKeyFor(s && s.player && s.player.name);
} catch (e) { return 'guest';}
}
function load() {
var own = owner(), today = taipeiDate(nowFn()), st = null;
try { st = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');} catch (e) {}
if (!isObj(st) || st.owner!== own) {
/* owner 不符（隔離未先跑/切帳號）：不繼承他人計數，新開一份。
他人那份由 owner-isolation 封存鍵保管，不在此刪除。 */
st = emptyState(own, today);
}
if (st.date!== today) { st.date = today; st.day = emptyDay();}
if (!isObj(st.day)) st.day = emptyDay();
MEMBERS.forEach(function (m) {
if (!isObj(st.day[m])) st.day[m] = emptyDay()[m];
if (!Array.isArray(st.day[m].chatHashes)) st.day[m].chatHashes = [];
});
if (!Array.isArray(st.ledger)) st.ledger = [];
if (!isObj(st.claims)) st.claims = {};
if (!isObj(st.totalsBySource)) st.totalsBySource = {};
return st;
}
function save(st) {
try { storage.setItem(STORAGE_KEY, JSON.stringify(st));} catch (e) {}
return st;
}
function record(st, memberId, source, amount, claimId) {
if (claimId) {
if (st.claims[claimId]) return false; /* 一次性來源防重記 */
st.claims[claimId] = 1;
}
st.ledger.push({ date: st.date, member: memberId, source: source,
amount: amount, claimId: claimId || null});
if (st.ledger.length > 500) st.ledger = st.ledger.slice(-500);
var key = source + ':' + memberId;
st.totalsBySource[key] = (st.totalsBySource[key] || 0) + amount;
return true;
}

return {
/* 聊天：回傳實際好感。重複相同內容（同成員同日正規化 hash）好感0且不計則數；
回覆本身不受影響（呼叫端照常回、熟悉度照常+1）。 */
chatDelta: function (memberId, baseDelta, text) {
if (MEMBERS.indexOf(memberId) < 0) return Number(baseDelta) || 0;
var st = load(), d = st.day[memberId];
var hash = contentHash(memberId, text);
if ((Number(baseDelta) || 0) > 0 && normalizeText(text) &&
d.chatHashes.indexOf(hash) >= 0) { save(st); return 0;}
var granted = chatGranted(baseDelta, d.chatCount);
if ((Number(baseDelta) || 0) > 0) {
d.chatCount += 1;
if (normalizeText(text)) {
d.chatHashes.push(hash);
if (d.chatHashes.length > 300) d.chatHashes = d.chatHashes.slice(-300);
}
}
record(st, memberId, 'chat', granted);
save(st);
return granted;
},
/* 互動中央攔截（applyInteraction）：摸頭/AP/送禮統一在此結算。
input {memberId,kind,apCost,dAffinity,dMood,memberMood,giftTier}
回傳 {dAffinity,dMood,blocked?,source}；blocked 時呼叫端應拒絕交易。 */
settleInteraction: function (input, previewOnly) {
var memberId = input.memberId, kind = String(input.kind || '');
var out = { dAffinity: Number(input.dAffinity) || 0,
dMood: Number(input.dMood) || 0, source: null, blocked: false};
if (MEMBERS.indexOf(memberId) < 0) return out;
var st = load(), d = st.day[memberId];
if (kind === '摸摸頭') {
out.source = 'pat';
out.dAffinity = patGranted(d.patGranted);
if (!previewOnly) { d.patGranted += out.dAffinity;
record(st, memberId, 'pat', out.dAffinity); save(st);}
return out;
}
if (kind.indexOf('送禮') === 0 || kind.indexOf('送慰問品') === 0) {
out.source = 'gift';
if (d.giftSent >= RULES.gift.sendPerMemberPerDay) {
out.blocked = true; out.dAffinity = 0; return out;
}
if (input.giftTier) {
var r = giftReward(input.giftTier, input.memberMood);
out.dAffinity = r.affinity; out.dMood = r.mood; out.double = r.double;
}
if (!previewOnly) { d.giftSent += 1;
record(st, memberId, 'gift', out.dAffinity); save(st);}
return out;
}
if ((Number(input.apCost) || 0) > 0) {
out.source = 'ap';
out.dAffinity = apGranted(out.dAffinity, d.apTotal);
if (!previewOnly) { d.apTotal += Math.max(0, out.dAffinity);
record(st, memberId, 'ap', out.dAffinity); save(st);}
return out;
}
return out;
},
giftUsed: function (memberId) {
var st = load();
return MEMBERS.indexOf(memberId) < 0? 0: st.day[memberId].giftSent;
},
/* 商城送禮結算後登記（與 AP 送禮同一計數/同一表） */
recordGift: function (memberId, tier, memberMood) {
var st = load(), r = giftReward(tier, memberMood);
if (MEMBERS.indexOf(memberId) >= 0) {
st.day[memberId].giftSent += 1;
record(st, memberId, 'gift', r.affinity);
save(st);
}
return r;
},
/* 卡面/收藏/活動/郵箱/小遊戲等：維持原值，記錄來源；claimId 防重記 */
recordSource: function (memberId, source, amount, claimId) {
var st = load();
var ok = record(st, memberId, source, Number(amount) || 0, claimId);
save(st);
return ok;
},
state: function () { return load();}
};
}

/* 跨裝置合併（後端權威/同步衝突時引用）：計數取大、hash/claim 取聯集，
防切裝置把當日計數洗回低值。同 owner 同日才合併，否則取較新日期那份。 */
function mergeStates(a, b) {
if (!isObj(a)) return b;
if (!isObj(b)) return a;
if (a.owner!== b.owner) return a.date >= b.date? a: b;
if (a.date!== b.date) return a.date > b.date? a: b;
var out = emptyState(a.owner, a.date);
MEMBERS.forEach(function (m) {
var x = (a.day && a.day[m]) || {}, y = (b.day && b.day[m]) || {};
var hashes = {};
(x.chatHashes || []).concat(y.chatHashes || []).forEach(function (h) { hashes[h] = 1;});
out.day[m] = {
chatCount: Math.max(x.chatCount || 0, y.chatCount || 0),
chatHashes: Object.keys(hashes).slice(-300),
patGranted: Math.max(x.patGranted || 0, y.patGranted || 0),
apTotal: Math.max(x.apTotal || 0, y.apTotal || 0),
giftSent: Math.max(x.giftSent || 0, y.giftSent || 0)
};
});
out.claims = Object.assign({}, a.claims, b.claims);
out.ledger = (a.ledger || []).concat(b.ledger || []).slice(-500);
out.totalsBySource = {};
[a.totalsBySource || {}, b.totalsBySource || {}].forEach(function (t) {
Object.keys(t).forEach(function (k) {
out.totalsBySource[k] = Math.max(out.totalsBySource[k] || 0, t[k]);
});
});
return out;
}

var api = { RULES: RULES, STORAGE_KEY: STORAGE_KEY, MEMBERS: MEMBERS,
taipeiDate: taipeiDate, normalizeText: normalizeText, contentHash: contentHash,
chatGranted: chatGranted, patGranted: patGranted, apGranted: apGranted,
giftReward: giftReward, playerKeyFor: playerKeyFor,
createStore: createStore, mergeStates: mergeStates, emptyState: emptyState};

if (typeof module!== 'undefined' && module.exports) module.exports = api;
if (global && global.localStorage) {
var store = createStore(global.localStorage);
api.chatDelta = store.chatDelta;
api.settleInteraction = store.settleInteraction;
api.giftUsed = store.giftUsed;
api.recordGift = store.recordGift;
api.recordSource = store.recordSource;
api.state = store.state;
global.AstraAffinityBlite = api;
}
})(typeof window!== 'undefined'? window: globalThis);
