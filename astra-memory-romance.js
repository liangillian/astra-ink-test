/* ASTRA:INK 任務B施工線2（測試服本機，未部署）：記憶分層＋戀愛後續。
   - 記憶三層：近期（30天內）／長期（逾30天或重要）／永久紀事（里程碑等，
     不過期、不被修剪）。AI 提取依人物／世界線／知情／時間／話題評分，
     每層有配額、總量有上限、近期用過的降權，不全塞、不反覆提同一件。
   - 隔離：private 只屬該成員；present 只有在場者記得（群聊須全員在場）；
     romance 只在該成員獨立世界線私人聊天出現，共同世界線／他人／群聊／
     夢境一律不注入。
   - 後端權威：本檔送出的 promptContext 只是本機預覽；deploy/chat-relay
     會丟棄客戶端記憶宣稱，改由伺服器讀本人存檔＋memory_events 權威表
     重新提取（見 deploy/memory-romance-20261221/）。事件同步走 RPC
     record_memory_event（冪等 event_id），未同步前只標待同步、不假裝成功。
   - 戀愛後續：四人各自相處／主動關心／忙碌簡短關心／分享看法／階段；
     紀念日不是任務，不登入不減分、不催促、不勒索，錯過可補慶祝；
     100／365 天之後里程碑持續（每100天＋每週年）；世界線開始日獨立
     記錄，不與主線進度混算。未交往走完整友情相處，不強制戀愛。
   Additive：獨立存檔鍵，不覆寫既有存檔；舊記憶只唯讀匯入（冪等）。 */
(function (global) {
'use strict';
var KEY = 'astra-memory-romance-v1';
var MEMBERS = [
  { id:'lujin', name:'陸燼' }, { id:'baiyuche', name:'白予澈' },
  { id:'xiayaoan', name:'夏曜安' }, { id:'shenluheng', name:'沈律衡' }
];
var MEMBER_IDS = MEMBERS.map(function (m) { return m.id; });
var ALIAS = { viren:'lujin', silas:'baiyuche', nova:'xiayaoan', noir:'shenluheng' };
function normId(x) {
  x = String(x || '').toLowerCase();
  return MEMBER_IDS.indexOf(x) >= 0 ? x : (ALIAS[x] || null);
}
function nameOf(id) {
  var m = MEMBERS.filter(function (x) { return x.id === id; })[0];
  return m ? m.name : id;
}
var RECENT_DAYS = 30;
var TIER_QUOTA = { recent: 3, longterm: 3, chronicle: 2 };
var EXTRACT_CAP = 6;
var CHRONICLE_KINDS = ['milestone', 'confession', 'first-date', 'major', 'anniversary'];
var KINDS = CHRONICLE_KINDS.concat(['date', 'encounter', 'chat', 'care',
  'companionship', 'opinion', 'work', 'life', 'note']);
var TOPICS = ['音樂', '舞台', '工作', '休息', '食物', '貓', '旅行', '家人',
  '心情', '約會', '紀念', '日常', '夢想', '健康'];

function dayNum(s) {
  var t = Date.parse(String(s || '').slice(0, 10) + 'T00:00:00Z');
  return isNaN(t) ? null : Math.floor(t / 86400000);
}
function todayTaipei() {
  return new Date(Date.now() + 288e5).toISOString().slice(0, 10);
}
function normText(s) {
  return String(s || '').toLowerCase().replace(/[\s，。！？、；：「」『』（）,.!?;:'"()\-—]/g, '');
}
function hashOf(s) {
  var h = 0; s = String(s || '');
  for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/* ---------- 記憶條目：驗證與分層 ---------- */
function validateEntry(e) {
  if (!e || typeof e !== 'object') return 'bad_entry';
  if (!String(e.text || '').trim()) return 'empty_text';
  if (dayNum(e.at) === null) return 'bad_date';
  if (KINDS.indexOf(e.kind) < 0) return 'bad_kind';
  var present = (Array.isArray(e.present) ? e.present : []).map(normId)
    .filter(Boolean);
  if (!present.length) return 'no_present';
  var wl = e.worldline === 'common' ? 'common' : normId(e.worldline);
  if (!wl) return 'bad_worldline';
  if (e.visibility === 'romance') {
    if (wl === 'common' || present.length !== 1 || present[0] !== wl)
      return 'romance_isolation';
  } else if (e.visibility === 'private') {
    if (present.length !== 1) return 'private_isolation';
    if (wl !== 'common' && wl !== present[0]) return 'private_worldline';
  } else if (e.visibility === 'present') {
    if (wl !== 'common') return 'present_worldline';
  } else return 'bad_visibility';
  if (e.dream) return 'dream_not_memory';
  return null;
}
function normalizeEntry(e) {
  var present = [];
  (Array.isArray(e.present) ? e.present : []).forEach(function (x) {
    var id = normId(x);
    if (id && present.indexOf(id) < 0) present.push(id);
  });
  var topics = (Array.isArray(e.topics) ? e.topics : [])
    .filter(function (t) { return TOPICS.indexOf(t) >= 0; });
  var out = {
    id: String(e.id || ('mem-' + hashOf([e.at, e.kind, present.join(','),
      e.worldline, normText(e.text)].join('|')))),
    at: String(e.at).slice(0, 10),
    kind: e.kind, text: String(e.text).trim().slice(0, 300),
    present: present,
    worldline: e.worldline === 'common' ? 'common' : normId(e.worldline),
    visibility: e.visibility, topics: topics,
    importance: Math.max(0, Math.min(3, Number(e.importance) || 0)),
    pinned: !!e.pinned,
    knowledgeTopic: typeof e.knowledgeTopic === 'string' ? e.knowledgeTopic : null,
    source: String(e.source || 'manual').slice(0, 40),
    /* 可信等級：legacy-* 來源一律未驗證；伺服器回填 trust_level 後以其為準。
       未驗證條目不證明知情/關係（提取與 RPC 皆把關）。 */
    trust: ['player','legacy_unverified','context_verified','system']
      .indexOf(e.trust || e.trust_level) >= 0 ? (e.trust || e.trust_level)
      : (String(e.source || '').indexOf('legacy-') === 0
          ? 'legacy_unverified' : 'player'),
    ownerSub: typeof e.ownerSub === 'string' ? e.ownerSub : null
  };
  return out;
}
/* 內容去重鍵：新舊記憶同內容/同在場/同世界線只留一份（id 不同也去重）；
   里程碑/紀念日帶日期，逐年同文案仍各留一份。 */
function contentKey(e) {
  var base = [normText(e.text),
    (e.present || []).slice().sort().join(','), e.worldline].join('|');
  return (e.kind === 'milestone' || e.kind === 'anniversary')
    ? base + '|' + String(e.at).slice(0, 10) : base;
}
/* 告白資格（好感主線只給資格、非接受）：達門檻＋主線進度才 eligible，
   永遠不回傳 accepted；接受須玩家明確選擇＋伺服器 apply_confession_choice。 */
function confessionEligibility(input) {
  input = input || {};
  var threshold = Number(input.threshold) > 0 ? Number(input.threshold) : 100;
  var affectionMet = (Number(input.affection) || 0) >= threshold;
  var chapterMet = input.chapterDone === true;
  var state = input.confession || 'none';
  return { eligible: affectionMet && chapterMet && state !== 'accepted',
    affectionMet: affectionMet, chapterMet: chapterMet,
    confession: state };
}
/* 關係狀態權威解析：伺服器 player_member_state 有資料時以其為準
   （含 none 覆蓋本機自填 accepted）；伺服器不可用才退本機並標未驗證。 */
function resolveRelationship(server, local) {
  if (server && typeof server.romance_state === 'string') {
    return { accepted: server.romance_state === 'accepted',
      confession: server.romance_state,
      start: server.romance_started_on || null,
      source: 'server', verified: true };
  }
  local = local || {};
  return { accepted: local.confession === 'accepted',
    confession: local.confession || 'none',
    start: local.anniversary || null,
    source: 'local-unverified', verified: false };
}
/* 分層依「今天」即時判定：近期會自然沉入長期；永久紀事永遠不過期。 */
function tierOf(e, todayStr) {
  if (e.pinned || CHRONICLE_KINDS.indexOf(e.kind) >= 0 || e.importance >= 3)
    return 'chronicle';
  var age = dayNum(todayStr || todayTaipei()) - dayNum(e.at);
  if (age !== null && age <= RECENT_DAYS && (Number(e.importance) || 0) < 2)
    return 'recent';
  return 'longterm';
}

/* ---------- AI 提取：隔離先行，再依話題/時間評分，配額＋防反覆 ---------- */
function visibleTo(e, ctx) {
  if (ctx.dream) return false;
  var speakers = ctx.speakers;
  if (!speakers.length || speakers.some(function (s) { return !s; })) return false;
  if (e.knowledgeTopic && e.trust === 'legacy_unverified') return false;
  if (e.knowledgeTopic) {
    var know = ctx.knowledge || {};
    if (!speakers.every(function (s) {
      return know[e.knowledgeTopic] &&
        (know[e.knowledgeTopic] === true || know[e.knowledgeTopic][s]);
    })) return false;
  }
  if (e.visibility === 'romance') {
    /* 戀愛記憶只在權威關係 accepted 時注入；好感資格/自填 accepted 不算 */
    return ctx.confession === 'accepted' && !ctx.group &&
      ctx.worldline === e.worldline &&
      speakers.length === 1 && speakers[0] === e.worldline;
  }
  if (e.visibility === 'private') {
    return !ctx.group && speakers.length === 1 &&
      speakers[0] === e.present[0] &&
      (e.worldline === 'common' || ctx.worldline === e.worldline);
  }
  /* present：群聊須所有發話者都在場；私聊該成員在場即可。
     共同世界線經歷可在任一世界線提起（它本來就發生過），
     但戀愛世界線的私密內容永遠走 romance 分支，不會混進來。 */
  return speakers.every(function (s) { return e.present.indexOf(s) >= 0; });
}
function topicScore(e, topicText) {
  var q = normText(topicText);
  if (!q) return 0;
  var score = 0;
  e.topics.forEach(function (t) { if (q.indexOf(t) >= 0) score += 3; });
  /* 文字關鍵詞重疊（2字滑窗），只作相關性訊號，不作事實宣稱。 */
  var body = normText(e.text), hit = 0;
  for (var i = 0; i + 2 <= q.length && hit < 4; i++) {
    if (body.indexOf(q.slice(i, i + 2)) >= 0) hit++;
  }
  return score + hit;
}
function selectForChat(entries, opts) {
  opts = opts || {};
  var today = opts.today || todayTaipei();
  var speakers = (opts.group && Array.isArray(opts.speakerIds) && opts.speakerIds.length
    ? opts.speakerIds : [opts.character]).map(normId);
  var ctx = {
    speakers: speakers, group: !!opts.group, dream: !!opts.dream,
    worldline: opts.worldline === 'common' ? 'common' : (normId(opts.worldline) || 'common'),
    confession: opts.confession || 'none',
    knowledge: opts.knowledge || {}
  };
  var recentlyUsed = {};
  (Array.isArray(opts.recentlyUsedIds) ? opts.recentlyUsedIds : [])
    .forEach(function (id) { recentlyUsed[id] = true; });
  var seenText = {}, byTier = { recent: [], longterm: [], chronicle: [] };
  (Array.isArray(entries) ? entries : []).forEach(function (raw) {
    if (validateEntry(raw)) return;
    var e = normalizeEntry(raw);
    if (!visibleTo(e, ctx)) return;
    var nt = contentKey(e);
    if (seenText[nt]) return; /* 新舊同內容不重複注入 */
    seenText[nt] = true;
    var age = Math.max(0, dayNum(today) - dayNum(e.at));
    var ts = topicScore(e, opts.topicText || '');
    var score = ts * 10 + e.importance * 4 +
      Math.max(0, 30 - age) / 10 - (recentlyUsed[e.id] && ts < 3 ? 25 : 0);
    byTier[tierOf(e, today)].push({ e: e, score: score, topic: ts });
  });
  var picked = [];
  ['recent', 'longterm', 'chronicle'].forEach(function (tier) {
    byTier[tier].sort(function (a, b) {
      return b.score - a.score || (a.e.at < b.e.at ? 1 : -1);
    });
    byTier[tier].slice(0, TIER_QUOTA[tier]).forEach(function (x) {
      if (picked.length < EXTRACT_CAP)
        picked.push({ id: x.e.id, tier: tier, at: x.e.at, text: x.e.text,
          topics: x.e.topics });
    });
  });
  return picked;
}

/* ---------- 戀愛後續：里程碑持續、階段、主動關心 ---------- */
/* 1/30 天、之後每 100 天與每週年（365 的倍數）持續，不在 365 停住。 */
function milestoneDaysUpTo(days) {
  var set = { 1: true, 30: true };
  for (var k = 100; k <= Math.max(days, 100); k += 100) set[k] = true;
  for (var y = 365; y <= Math.max(days, 365); y += 365) set[y] = true;
  return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
}
function daysTogether(startDate, todayStr) {
  var a = dayNum(startDate), t = dayNum(todayStr || todayTaipei());
  if (a === null || t === null) return null;
  return t - a;
}
function dueMilestones(startDate, todayStr, celebrated) {
  var d = daysTogether(startDate, todayStr);
  if (d === null || d < 0) return [];
  var done = Array.isArray(celebrated) ? celebrated : [];
  return milestoneDaysUpTo(d).filter(function (m) {
    return d >= m && done.indexOf(m) < 0;
  });
}
function nextMilestone(startDate, todayStr) {
  var d = daysTogether(startDate, todayStr);
  if (d === null) return null;
  var all = milestoneDaysUpTo(d + 366);
  for (var i = 0; i < all.length; i++)
    if (d < all[i]) return { days: all[i], inDays: all[i] - d };
  return null; /* 理論上不會發生：里程碑無上限持續 */
}
function romanceStage(days) {
  if (days === null || days === undefined) return null;
  if (days < 30) return { id: 'new', label: '剛在一起', desc: '還在習慣彼此的生活節奏，慢慢來就好。' };
  if (days < 100) return { id: 'settling', label: '漸漸習慣', desc: '開始知道對方忙的時候需要什麼、不需要什麼。' };
  if (days < 365) return { id: 'steady', label: '穩定相處', desc: '不用天天見面，也知道彼此在想什麼。' };
  return { id: 'long', label: '長久陪伴', desc: '一起走過的日子，已經比紀念日本身更重要。' };
}
/* 四人各自的相處方式（依既有人設，不新增劇情事實）。 */
var PROFILES = {
  lujin: {
    companionship: '不太黏人，但會主動約妳吃宵夜、聽他新寫的一段旋律。',
    care: ['今天排練到幾點？別又忘記吃飯，我順路帶一份過去。',
      '妳那個企劃我看完了，不差。累了就先睡，剩下的明天我陪妳對。',
      '剛寫了一段，妳應該會喜歡。忙完再聽，不急。'],
    busyCare: '知道妳忙，不用回。飯記得吃，我晚點再找妳。',
    opinion: '他對新歌的副歌有點不滿意，想聽妳直說，不用哄他。',
    friendship: '像老朋友一樣鬥嘴，關鍵時刻第一個站出來幫妳。'
  },
  baiyuche: {
    companionship: '把行程留出空白給妳，品茶、看展，或只是安靜待著。',
    care: ['今天的會議我排開了半小時，妳先休息。茶我泡好了。',
      '妳昨天說的那件事，我想過了。等妳有空，我們慢慢談。',
      '天氣轉涼，外套帶了嗎？沒帶的話，我讓人送一件過去。'],
    busyCare: '妳忙妳的，不必回覆。需要我時，我在。',
    opinion: '他對舞台視覺有自己的堅持，但想先聽妳的審美判斷。',
    friendship: '公私分明、可靠的隊長，有事找他，他會處理好。'
  },
  xiayaoan: {
    companionship: '精力充沛，會拉妳去吃甜點、拍照，把普通日子過得很熱鬧。',
    care: ['今天練舞超順！第一個就想跟妳說，妳吃飯了沒？',
      '我買了妳喜歡的那家甜點，忙完一起吃，不許偷跑。',
      '妳看起來很累欸。今天換我逗妳開心，保證有效。'],
    busyCare: '妳先忙！我乖乖等，不用急著回我，記得喝水就好。',
    opinion: '他想在編舞裡加一個新動作，想知道妳覺得帥不帥、會不會太冒險。',
    friendship: '小太陽一樣的朋友，開心難過都會第一個分享給妳。'
  },
  shenluheng: {
    companionship: '話不多，但會記住妳的習慣，安靜地陪妳把事情做完。',
    care: ['……今天，辛苦了。晚餐我訂好了，妳不用想。',
      '妳上次說的那本書，我找到了。放妳桌上了。',
      '不用勉強自己。……我在這裡。'],
    busyCare: '忙就先忙。不用回。……記得休息。',
    opinion: '他把新詞改了三版，想聽妳說哪一版最誠實。',
    friendship: '安靜但可靠的朋友，不多話，答應的事一定做到。'
  }
};
/* 主動關心：每天每人至多一則、確定性輪替；沒登入的日子不補發、不催促。 */
function proactiveCare(memberId, todayStr, busy, alreadySentToday) {
  var p = PROFILES[memberId];
  if (!p || alreadySentToday) return null;
  if (busy) return { member: memberId, kind: 'busy-care', text: p.busyCare,
    expectsReply: false };
  var idx = Math.abs(dayNum(todayStr || todayTaipei()) +
    MEMBER_IDS.indexOf(memberId) * 7) % p.care.length;
  return { member: memberId, kind: 'care', text: p.care[idx], expectsReply: false };
}

/* ---------- 存檔（獨立鍵、owner 隔離由 owner-isolation 收錄） ---------- */
function emptyState() {
  return { version: 2, entries: [], celebrated: {}, worldlineStart: {},
    careSent: {}, lastUsed: {}, pendingEvents: [], rejectedEvents: [],
    syncMeta: { attempts: 0, nextRetryAt: 0, lastOwnerSub: null },
    importedLegacy: false };
}
function loadState(storage) {
  var d = emptyState();
  try {
    var s = JSON.parse((storage || global.localStorage).getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      if (Array.isArray(s.entries)) {
        var seenId = {}, seenKey = {};
        d.entries = s.entries.filter(function (e) {
          return !validateEntry(e);
        }).map(normalizeEntry).filter(function (e) {
          var k = contentKey(e);
          if (seenId[e.id] || seenKey[k]) return false;
          seenId[e.id] = true; seenKey[k] = true; return true;
        });
      }
      ['celebrated', 'worldlineStart', 'careSent', 'lastUsed'].forEach(function (k) {
        if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) d[k] = s[k];
      });
      if (Array.isArray(s.pendingEvents)) d.pendingEvents = s.pendingEvents
        .filter(function (e) { return !validateEntry(e); }).map(normalizeEntry);
      if (Array.isArray(s.rejectedEvents)) d.rejectedEvents = s.rejectedEvents;
      if (s.syncMeta && typeof s.syncMeta === 'object') d.syncMeta = {
        attempts: Number(s.syncMeta.attempts) || 0,
        nextRetryAt: Number(s.syncMeta.nextRetryAt) || 0,
        lastOwnerSub: s.syncMeta.lastOwnerSub || null };
      d.importedLegacy = !!s.importedLegacy;
    }
  } catch (e) {}
  return d;
}
function saveState(state, storage) {
  try {
    (storage || global.localStorage).setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) { return false; }
}
/* 修剪：永久紀事永不刪；近期/長期總量上限 400，刪最舊的低重要度。 */
function trimEntries(state, todayStr) {
  var chronicle = state.entries.filter(function (e) {
    return tierOf(e, todayStr) === 'chronicle';
  });
  var rest = state.entries.filter(function (e) {
    return tierOf(e, todayStr) !== 'chronicle';
  }).sort(function (a, b) {
    return (b.importance - a.importance) || (a.at < b.at ? 1 : -1);
  }).slice(0, 400);
  state.entries = chronicle.concat(rest)
    .sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  return state;
}
function addEntry(state, raw, todayStr) {
  var err = validateEntry(raw);
  if (err) return { added: false, error: err };
  var e = normalizeEntry(raw);
  if (state.entries.some(function (x) {
        return x.id === e.id || contentKey(x) === contentKey(e); }))
    return { added: false, error: 'duplicate', entry: e };
  state.entries.push(e);
  if (!state.pendingEvents.some(function (x) { return x.id === e.id; }))
    state.pendingEvents.push(e);
  trimEntries(state, todayStr);
  return { added: true, entry: e };
}
/* 舊記憶唯讀匯入（冪等）：batch3 戀愛回憶、playerlife 共同回憶、
   core 世界線 memory。只讀不改舊鍵；重複匯入靠 id 去重。 */
function importLegacy(state, sources, todayStr) {
  sources = sources || {};
  var added = 0;
  var rom = sources.romanceMemories || {};
  Object.keys(rom).forEach(function (mid) {
    (rom[mid] || []).forEach(function (e) {
      var r = addEntry(state, {
        id: 'legacy-rom-' + hashOf(String(e.key || e.text || '')),
        at: e.at || todayStr || todayTaipei(),
        kind: /milestone/.test(String(e.key || '')) ? 'milestone' : 'date',
        text: e.text, present: [mid], worldline: mid,
        visibility: 'romance', topics: ['約會', '紀念'], source: 'legacy-batch3'
      }, todayStr);
      if (r.added) added++;
    });
  });
  (sources.sharedMemories || []).forEach(function (e) {
    var r = addEntry(state, {
      id: 'legacy-shared-' + hashOf([e.at, e.text].join('|')),
      at: e.at || todayStr || todayTaipei(), kind: 'encounter',
      text: e.text, present: e.members || [], worldline: 'common',
      visibility: 'present', topics: ['日常'], source: 'legacy-playerlife'
    }, todayStr);
    if (r.added) added++;
  });
  var wls = sources.worldlines || {};
  Object.keys(wls).forEach(function (mid) {
    ((wls[mid] && wls[mid].memory) || []).forEach(function (m) {
      var text = typeof m === 'string' ? m : (m && m.text);
      if (!text) return;
      var at = (m && m.at) ? String(m.at).slice(0, 10) : (todayStr || todayTaipei());
      var r = addEntry(state, {
        id: 'legacy-core-' + hashOf(mid + '|' + at + '|' + text),
        at: at, kind: 'note', text: text, present: [mid],
        worldline: mid, visibility: 'romance', topics: [],
        source: 'legacy-core'
      }, todayStr);
      if (r.added) added++;
    });
  });
  state.importedLegacy = true;
  return added;
}

/* ---------- 後端權威事件介面（前端側） ----------
   事件先存本機 pendingEvents；有登入 token 時送 RPC record_memory_event，
   伺服器以 auth.uid() 綁定、冪等 event_id、欄位 allowlist 驗證。
   失敗就留著待同步，UI 如實顯示，不假裝已上雲。 */
/* JWT sub 只作本機佇列 owner 綁定（伺服器仍驗簽）；解不出回 null。 */
function jwtSub(token) {
  try {
    var part = String(token || '').split('.')[1];
    if (!part) return null;
    var b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var json = typeof atob === 'function' ? atob(b64)
      : Buffer.from(b64, 'base64').toString('utf8');
    var payload = JSON.parse(json);
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch (e) { return null; }
}
var PERMANENT_SYNC_ERRORS = ['bad_event', 'bad_date', 'system_only_kind',
  'isolation_violation', 'romance_not_accepted', 'unknown_knowledge_topic',
  'knowledge_not_earned', 'legacy_knowledge_unverified',
  'importance_not_eligible', 'event_reused'];
/* 待同步續接：登入/回線上/換裝置後自動重送（瀏覽器層觸發）。
   - owner 綁定：事件建立時若已知登入者就綁 ownerSub；換帳號時他人
     待同步事件不送、不刪、不串檔，留待原帳號登入再續。
   - 未綁定（訪客建立）事件由首次登入者接續並綁定。
   - 永久錯誤移 rejectedEvents 保留原因（不遺失、不無限重試）；
     暫時錯誤（離線/5xx/429）留 pending 並指數退避。 */
function syncMemoryEvents(state, fetchFn, endpoint, token, opts) {
  opts = opts || {};
  var now = Number(opts.now) || Date.now();
  if (!Array.isArray(state.rejectedEvents)) state.rejectedEvents = [];
  if (!state.syncMeta) state.syncMeta =
    { attempts: 0, nextRetryAt: 0, lastOwnerSub: null };
  if (!state.pendingEvents.length)
    return Promise.resolve({ synced: 0, pending: 0, rejected: 0 });
  if (!fetchFn || !endpoint || !token)
    return Promise.resolve({ synced: 0, pending: state.pendingEvents.length,
      error: 'no_session' });
  var sub = opts.ownerSub || jwtSub(token);
  if (!sub)
    return Promise.resolve({ synced: 0, pending: state.pendingEvents.length,
      error: 'bad_session' });
  if (!opts.force && state.syncMeta.nextRetryAt > now)
    return Promise.resolve({ synced: 0, pending: state.pendingEvents.length,
      error: 'backoff', nextRetryAt: state.syncMeta.nextRetryAt });
  var mine = [], others = [];
  state.pendingEvents.forEach(function (e) {
    if (!e.ownerSub || e.ownerSub === sub) { e.ownerSub = sub; mine.push(e); }
    else others.push(e);
  });
  if (!mine.length)
    return Promise.resolve({ synced: 0, pending: others.length,
      heldForOtherOwner: others.length });
  var batch = mine.slice(0, 50);
  var rest = mine.slice(50);
  return Promise.all(batch.map(function (e) {
    return fetchFn(endpoint.replace(/\/$/, '') + '/rest/v1/rpc/record_memory_event', {
      method: 'POST',
      headers: { apikey: token, Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json' },
      body: JSON.stringify({ p_event: {
        event_id: e.id, kind: e.kind, text: e.text, occurred_on: e.at,
        present_members: e.present, worldline: e.worldline,
        visibility: e.visibility, topics: e.topics,
        importance: e.importance, pinned: e.pinned,
        knowledge_topic: e.knowledgeTopic, source: e.source || 'manual'
      } })
    }).then(function (r) {
      if (!r) return { e: e, status: 'retry' };
      if (r.status === 429 || r.status >= 500)
        return { e: e, status: 'retry' };
      var parse = typeof r.json === 'function'
        ? r.json().catch(function () { return null; })
        : Promise.resolve(null);
      return parse.then(function (body) {
        if (r.ok && body && body.ok) return { e: e, status: 'done' };
        var err = body && body.error;
        if (err && PERMANENT_SYNC_ERRORS.indexOf(err) >= 0)
          return { e: e, status: 'rejected', error: err };
        if (r.ok && !body) return { e: e, status: 'done' };
        return { e: e, status: 'retry' };
      });
    }).catch(function () { return { e: e, status: 'retry' }; });
  })).then(function (results) {
    var keep = others.concat(rest), synced = 0, rejected = 0, retry = 0;
    results.forEach(function (x) {
      if (x.status === 'done') synced++;
      else if (x.status === 'rejected') {
        rejected++;
        state.rejectedEvents.push({ entry: x.e, error: x.error, at: now });
      } else { retry++; keep.push(x.e); }
    });
    state.pendingEvents = keep;
    state.syncMeta.lastOwnerSub = sub;
    if (retry) {
      state.syncMeta.attempts += 1;
      var delay = Math.min(300000,
        5000 * Math.pow(2, Math.min(6, state.syncMeta.attempts - 1)));
      state.syncMeta.nextRetryAt = now + delay;
    } else {
      state.syncMeta.attempts = 0;
      state.syncMeta.nextRetryAt = 0;
    }
    return { synced: synced, rejected: rejected,
      pending: state.pendingEvents.length,
      heldForOtherOwner: others.length };
  });
}
/* 跨裝置合併：伺服器事件併入本機，id/內容雙去重；伺服器 trust 為準，
   已在伺服器的事件從 pending 移除（另一台已同步，這台不重送）。 */
function mergeServerEvents(state, serverEvents) {
  var added = 0, serverIds = {};
  (Array.isArray(serverEvents) ? serverEvents : []).forEach(function (raw) {
    var e = normalizeEntry({
      id: raw.id, at: raw.occurred_on || raw.at, kind: raw.kind,
      text: raw.text, present: raw.present_members || raw.present,
      worldline: raw.worldline, visibility: raw.visibility,
      topics: raw.topics, importance: raw.importance, pinned: raw.pinned,
      knowledgeTopic: raw.knowledge_topic || raw.knowledgeTopic || null,
      source: raw.source || 'manual',
      trust: raw.trust_level || raw.trust });
    if (validateEntry(e)) return;
    serverIds[e.id] = true;
    var existing = state.entries.filter(function (x) {
      return x.id === e.id || contentKey(x) === contentKey(e);
    })[0];
    if (existing) { existing.trust = e.trust; return; }
    state.entries.push(e); added++;
  });
  state.pendingEvents = state.pendingEvents.filter(function (e) {
    return !serverIds[e.id];
  });
  state.entries.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  return added;
}

var api = {
  KEY: KEY, MEMBERS: MEMBERS, PROFILES: PROFILES, TOPICS: TOPICS,
  RECENT_DAYS: RECENT_DAYS, TIER_QUOTA: TIER_QUOTA, EXTRACT_CAP: EXTRACT_CAP,
  validateEntry: validateEntry, normalizeEntry: normalizeEntry,
  tierOf: tierOf, selectForChat: selectForChat,
  milestoneDaysUpTo: milestoneDaysUpTo, daysTogether: daysTogether,
  dueMilestones: dueMilestones, nextMilestone: nextMilestone,
  romanceStage: romanceStage, proactiveCare: proactiveCare,
  emptyState: emptyState, loadState: loadState, saveState: saveState,
  addEntry: addEntry, trimEntries: trimEntries, importLegacy: importLegacy,
  syncMemoryEvents: syncMemoryEvents, mergeServerEvents: mergeServerEvents,
  contentKey: contentKey, confessionEligibility: confessionEligibility,
  resolveRelationship: resolveRelationship, jwtSub: jwtSub,
  nameOf: nameOf, normId: normId,
  todayTaipei: todayTaipei
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraMemoryRomance = api;
if (typeof document === 'undefined') return;

/* ---------- 瀏覽器接線：匯入舊記憶、chat 提取預覽、UI ---------- */
var S = loadState();
function persist() { saveState(S); }
function coreState() {
  try { return JSON.parse(localStorage.getItem('astra-core-v2') || 'null'); }
  catch (e) { return null; }
}
function legacySources() {
  var out = {};
  try {
    var b3 = JSON.parse(localStorage.getItem('astra-batch3-v1') || 'null');
    if (b3) out.romanceMemories = b3.romanceMemories || {};
  } catch (e) {}
  try {
    var pl = JSON.parse(localStorage.getItem('astra-playerlife-v1') || 'null');
    if (pl) out.sharedMemories = pl.sharedMemories || [];
  } catch (e) {}
  var core = coreState();
  if (core) out.worldlines = core.worldlines || {};
  return out;
}
importLegacy(S, legacySources(), todayTaipei());
persist();

/* chat-relay 送出前：以分層提取結果覆寫本機 promptContext 記憶欄位
   （後端仍會丟棄並以伺服器資料重算，這裡只供本機/關鍵字路徑一致），
   並記錄已用 id 供下次降權，避免反覆提同一件。 */
var origFetch = global.fetch;
if (origFetch && !global.__astraMemRomFetch) {
  global.__astraMemRomFetch = true;
  global.fetch = function (url, init) {
    try {
      if (typeof url === 'string' && url.indexOf('chat-relay') >= 0 &&
          init && typeof init.body === 'string') {
        var body = JSON.parse(init.body);
        var core = coreState() || {};
        var character = normId(body.character || body.characterId);
        var picked = selectForChat(S.entries, {
          character: character, group: body.group,
          speakerIds: body.speakerCharacterIds, dream: body.dream,
          worldline: core.currentWorldline || 'common',
          confession: character && core.worldlines &&
            core.worldlines[character]
            ? core.worldlines[character].confession : 'none',
          topicText: body.latestMessage || '',
          knowledge: core.knowledge || {},
          recentlyUsedIds: character ? (S.lastUsed[character] || []) : [],
          today: todayTaipei()
        });
        body.promptContext = body.promptContext || {};
        body.promptContext.layeredMemories = picked;
        body.promptContext.memoryEventIds = picked.map(function (p) { return p.id; });
        if (character && picked.length) {
          S.lastUsed[character] = picked.map(function (p) { return p.id; });
          persist();
        }
        init = Object.assign({}, init, { body: JSON.stringify(body) });
      }
    } catch (e) {}
    return origFetch.call(this, url, init);
  };
}

var css = document.createElement('style');
css.textContent =
'#amr-panel{position:fixed;inset:0;z-index:99991;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:64px 10px 10px;box-sizing:border-box}' +
'#amr-card{background:#17102b;color:#f2ecff;border:1px solid #6d5bd0;border-radius:16px;width:min(760px,96vw);max-height:calc(100dvh - 84px);overflow-y:auto;overscroll-behavior:contain;padding:16px;box-sizing:border-box}' +
'.amr-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}' +
'.amr-tab{background:#241a45;color:#d9d0ff;border:1px solid #6d5bd0;border-radius:999px;padding:8px 14px;cursor:pointer}' +
'.amr-tab.on{background:#6d5bd0;color:#fff}' +
'.amr-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px;margin:10px 0}' +
'.amr-muted{color:#b9aede;font-size:14px;line-height:1.65}' +
'.amr-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;padding:8px 12px;margin:4px 4px 0 0;cursor:pointer}' +
'.amr-act[disabled]{opacity:.45;cursor:not-allowed}' +
'#amr-card textarea,#amr-card input[type=date]{width:100%;box-sizing:border-box;background:#120c26;color:#f2ecff;border:1px solid #463a7d;border-radius:10px;padding:8px;margin:6px 0}';
document.head.appendChild(css);
var panel = document.createElement('div');
panel.id = 'amr-panel';
panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', '回憶與相處');
panel.innerHTML = '<div id="amr-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
  '<h2 style="margin:0">回憶與相處</h2><button class="amr-act" id="amr-close">關閉</button></div>' +
  '<div class="amr-tabs" id="amr-tabs"></div><div id="amr-body"></div></div>';
document.body.appendChild(panel);
panel.querySelector('#amr-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) {
  if (e.target === panel) panel.style.display = 'none';
});
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
var curMember = 'lujin', busyFlag = false, lastLine = '';
var serverMemberState = null; /* player_member_state 本人列（權威，登入後抓） */
function relationshipOf(mid) {
  var core = coreState() || {};
  var wl = (core.worldlines && core.worldlines[mid]) || {};
  var rel = resolveRelationship(
    serverMemberState && serverMemberState[mid], wl);
  if (!rel.start) rel.start = S.worldlineStart[mid] || null;
  return rel;
}
function render() {
  var today = todayTaipei();
  var tabs = panel.querySelector('#amr-tabs');
  tabs.innerHTML = '';
  MEMBERS.forEach(function (m) {
    var b = document.createElement('button');
    b.className = 'amr-tab' + (curMember === m.id ? ' on' : '');
    b.textContent = m.name;
    b.onclick = function () { curMember = m.id; lastLine = ''; render(); };
    tabs.appendChild(b);
  });
  var mid = curMember, p = PROFILES[mid], rel = relationshipOf(mid);
  var mine = S.entries.filter(function (e) { return e.present.indexOf(mid) >= 0; });
  var tiers = { recent: [], longterm: [], chronicle: [] };
  mine.forEach(function (e) { tiers[tierOf(e, today)].push(e); });
  var days = rel.accepted ? daysTogether(rel.start, today) : null;
  var stage = rel.accepted ? romanceStage(days) : null;
  var due = rel.accepted ? dueMilestones(rel.start, today, S.celebrated[mid] || []) : [];
  var next = rel.accepted ? nextMilestone(rel.start, today) : null;
  var care = proactiveCare(mid, today, busyFlag, S.careSent[mid] === today);
  function tierList(label, list) {
    if (!list.length) return '';
    return '<p class="amr-muted"><strong>' + label + '</strong>（' + list.length +
      '）<br>' + list.slice(-5).map(function (e) {
        return esc(e.at) + '　' + esc(e.text);
      }).join('<br>') + '</p>';
  }
  var body = panel.querySelector('#amr-body');
  body.innerHTML =
    '<div class="amr-box"><h3 style="margin-top:0">' + nameOf(mid) + '</h3>' +
    '<p class="amr-muted">' + (rel.accepted
      ? '正式交往中' + (rel.start ? '｜開始交往 ' + esc(rel.start) +
          (days !== null ? '，第 ' + days + ' 天' : '') : '') +
        (stage ? '｜' + stage.label + '：' + stage.desc : '')
      : '朋友與工作夥伴：' + p.friendship + '（不交往也完整，不用勉強。）') +
    '<br>相處方式：' + p.companionship + '</p>' +
    (rel.accepted && !rel.start
      ? '<p class="amr-muted">還沒記下開始交往的日子（和主線進度分開算）。</p>' +
        '<input type="date" id="amr-start" value="' + today + '">' +
        '<button class="amr-act" id="amr-set-start">記下這一天</button>'
      : '') +
    (rel.accepted
      ? '<p class="amr-muted">' + (due.length
          ? '交往 ' + due[due.length - 1] + ' 天到了。想慶祝時再慶祝就好，錯過也不會怎樣。'
          : next ? '下一個紀念是交往 ' + next.days + ' 天，還有 ' + next.inDays +
              ' 天。不用天天登入，日子到了再說。' : '') + '</p>' +
        due.map(function (d) {
          return '<button class="amr-act" data-celebrate="' + d +
            '">慶祝交往 ' + d + ' 天</button>';
        }).join('')
      : '') +
    '<p class="amr-muted">' + (care
      ? nameOf(mid) + '今天想跟妳說：「' + esc(care.text) + '」（不用急著回）'
      : '今天的關心已經送過了，明天再聊。沒登入的日子不會累積催促。') + '</p>' +
    '<label class="amr-muted"><input type="checkbox" id="amr-busy" ' +
      (busyFlag ? 'checked' : '') + ' style="width:auto"> 我今天很忙（他會簡短關心、不等回覆）</label><br>' +
    '<button class="amr-act" id="amr-care" ' + (care ? '' : 'disabled') +
      '>收下他的關心</button>' +
    '<button class="amr-act" id="amr-together">一起待一會</button>' +
    '<button class="amr-act" id="amr-opinion">聽聽他的看法</button>' +
    (lastLine ? '<p class="amr-muted">' + esc(lastLine) + '</p>' : '') +
    '</div>' +
    '<div class="amr-box"><h4 style="margin-top:0">你們的回憶</h4>' +
    (mine.length ? tierList('近期', tiers.recent) +
      tierList('長期', tiers.longterm) + tierList('永久紀事', tiers.chronicle)
      : '<p class="amr-muted">還沒有記下的回憶。一起經歷過的事，會慢慢累積在這裡。</p>') +
    '<textarea id="amr-note" rows="2" placeholder="記下一件和' + nameOf(mid) +
      '一起經歷的事"></textarea>' +
    '<button class="amr-act" id="amr-add-note">記進回憶</button>' +
    '<p class="amr-muted">待同步到伺服器的回憶事件：' + S.pendingEvents.length +
      ' 件（登入後自動同步，未同步前只存在這台裝置）。</p></div>';
  var busy = body.querySelector('#amr-busy');
  if (busy) busy.onchange = function () { busyFlag = busy.checked; render(); };
  var setStart = body.querySelector('#amr-set-start');
  if (setStart) setStart.onclick = function () {
    var v = body.querySelector('#amr-start').value;
    if (dayNum(v) !== null) { S.worldlineStart[mid] = v; persist(); render(); }
  };
  body.querySelectorAll('[data-celebrate]').forEach(function (x) {
    x.onclick = function () {
      var d = Number(x.dataset.celebrate);
      if (!Array.isArray(S.celebrated[mid])) S.celebrated[mid] = [];
      if (S.celebrated[mid].indexOf(d) < 0) S.celebrated[mid].push(d);
      addEntry(S, { at: today, kind: 'milestone',
        text: '慶祝了和' + nameOf(mid) + '交往 ' + d + ' 天',
        present: [mid], worldline: mid, visibility: 'romance',
        topics: ['紀念', '約會'], importance: 3, source: 'romance-aftercare'
      }, today);
      lastLine = '紀念記進永久紀事了。之後的每一天也算數。';
      persist(); render();
    };
  });
  function record(kind, text, topics) {
    addEntry(S, { at: today, kind: kind, text: text, present: [mid],
      worldline: rel.accepted ? mid : 'common',
      visibility: rel.accepted ? 'romance' : 'private',
      topics: topics, source: 'romance-aftercare' }, today);
    persist();
  }
  var careBtn = body.querySelector('#amr-care');
  if (careBtn) careBtn.onclick = function () {
    if (!care) return;
    S.careSent[mid] = today;
    record('care', nameOf(mid) + '主動關心：「' + care.text + '」', ['心情', '日常']);
    lastLine = '收下了。他說不用急著回，妳忙完再說就好。';
    render();
  };
  body.querySelector('#amr-together').onclick = function () {
    record('companionship', '和' + nameOf(mid) + '安靜待了一會，' + p.companionship,
      ['日常', '休息']);
    lastLine = '陪伴的時間記下來了。不用做什麼特別的事，也很好。';
    render();
  };
  body.querySelector('#amr-opinion').onclick = function () {
    record('opinion', p.opinion, ['工作', '音樂']);
    lastLine = p.opinion + '妳的看法他會認真聽，不用附和。';
    render();
  };
  body.querySelector('#amr-add-note').onclick = function () {
    var v = body.querySelector('#amr-note').value.trim();
    if (!v) return;
    record('note', v, ['日常']);
    lastLine = '記進回憶了。';
    render();
  };
}
function openPanel() { panel.style.display = 'flex'; render(); }
global.AstraMemoryRomance.open = openPanel;
/* 回憶入口放星墨日常分頁列（#ab3-tabs），不新增底部導覽；
   星墨日常面板未開啟時不注入，等它出現再掛。 */
function injectNav() {
  if (document.getElementById('amr-entry')) return;
  var host = document.getElementById('ab3-tabs');
  if (!host) return;
  var e = document.createElement('button');
  e.id = 'amr-entry'; e.className = 'ab3-tab';
  e.textContent = '回憶與相處';
  e.setAttribute('aria-label', '回憶與相處');
  e.onclick = function (ev) { ev.preventDefault(); openPanel(); };
  host.appendChild(e);
}
var queued = false;
new MutationObserver(function () {
  if (queued) return; queued = true;
  setTimeout(function () { queued = false; injectNav(); }, 300);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', injectNav);
setTimeout(injectNav, 800); setTimeout(injectNav, 2000);
/* ---------- 待同步自動續接（登入恢復/回線上/切回前景） ----------
   讀既有 Supabase session（sb-*-auth-token）；無登入不送、不假裝成功。
   推送後拉 my_memory_events 合併（跨裝置）並抓 player_member_state
   權威關係；後端未部署時全部靜默退回本機，pending 保留不遺失。 */
var SUPABASE_ENDPOINT = 'https://dcdpsrnrvxjptwzactyn.supabase.co';
var syncInFlight = false;
function readSessionToken() {
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!k || k.indexOf('sb-') !== 0 || k.indexOf('auth-token') < 0)
        continue;
      var raw = JSON.parse(localStorage.getItem(k) || 'null');
      var sess = raw && (raw.currentSession || raw);
      if (sess && sess.access_token) return sess.access_token;
    }
  } catch (e) {}
  return null;
}
function autoSync() {
  if (syncInFlight || !origFetch) return;
  var token = readSessionToken();
  if (!token || !jwtSub(token)) return;
  syncInFlight = true;
  var headers = { apikey: token, Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json' };
  syncMemoryEvents(S, origFetch, SUPABASE_ENDPOINT, token)
    .then(function () {
      return origFetch(SUPABASE_ENDPOINT + '/rest/v1/rpc/my_memory_events', {
        method: 'POST', headers: headers, body: '{}'
      }).then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (arr) {
          if (Array.isArray(arr)) mergeServerEvents(S, arr);
        }).catch(function () {});
    })
    .then(function () {
      return origFetch(SUPABASE_ENDPOINT +
        '/rest/v1/player_member_state?select=member_id,affection,romance_state,romance_started_on',
        { headers: headers })
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (rows) {
          if (Array.isArray(rows)) {
            serverMemberState = {};
            rows.forEach(function (row) {
              if (row && row.member_id)
                serverMemberState[row.member_id] = row;
            });
          }
        }).catch(function () {});
    })
    .then(function () { persist(); syncInFlight = false; })
    .catch(function () { syncInFlight = false; });
}
global.AstraMemoryRomance.autoSync = autoSync;
window.addEventListener('online', autoSync);
document.addEventListener('visibilitychange', function () {
  if (!document.hidden) autoSync();
});
window.addEventListener('storage', function (e) {
  if (e.key && e.key.indexOf('auth-token') >= 0) autoSync();
});
setTimeout(autoSync, 1500);
setInterval(autoSync, 60000);

})(typeof window !== 'undefined' ? window : globalThis);
