/* ASTRA:INK 測試服全域養成鍵 owner 隔離（2026-12-19，additive）
   背景：聊天/郵箱/reader 已 per-player 分鍵，主線進度與戀愛世界線
   已 owner 封存；但養成模組（core 非戀愛部分、經紀/產業/玩家生活/
   家族/活動/營運/batch3/4、units、member-games、關係五維、背景/
   收藏/待匯入佇列/開場與導覽進度等）仍是全域單鍵，換玩家會直接
   繼承上一位的養成狀態，上雲也會把別人的養成副本帶進自己帳號。

   作法（不改各模組格式）：作用中鍵永遠放「目前玩家」那一份原樣
   資料；換玩家時把作用中那份封存到 `<鍵>:owner:<playerKey>`，
   再把新玩家封存的那份還原回作用中鍵（沒有就移除作用中鍵，
   模組以預設值新開）。登記簿 astra-raising-owner-v1 記作用中那份
   的擁有者。切回原玩家原樣還原，不刪除任何人的紀錄。
   - 舊檔（無登記簿）：由目前玩家接續既有資料，不清空、不搬移
     （與主線進度/戀愛世界線既有政策一致）。
   - 改名：身分註冊表歷來名字視為同一人，只改登記簿擁有者，
     資料原地接續；雲端帳號 uid 兩邊都有且不同＝換帳號，不算改名。
   - guest：guest 養成在首次登記時由新玩家接續；若新玩家已有
     自己的封存（回鍋玩家），guest 那份另行封存、不併入。
     具名 -> guest（名字清空）封存具名那份，還原 guest 那份。
   - 上雲：封存鍵與登記簿永不上雲（gap456 collectSyncData 剔除）；
     作用中那份若還沒切換（登記簿擁有者 != 目前玩家）也不上雲，
     避免把上一位的養成上傳到新帳號。雲端下載的養成鍵屬目前
     帳號：套用前先封存本機上一位那份，再以雲端那份為作用中。
   本檔須在主程式 bundle 與養成模組之前載入（index/story-new
   head），首次切換在任何模組讀鍵前完成；遊玩中換玩家則切換後
   重整一次，讓已快取狀態的模組重讀（與聊天合併重整同一模式）。
   正式服不動；本檔只進測試服。 */
(function (global) {
'use strict';

/* ---------- 純邏輯（node 可測） ---------- */
var REGISTRY_KEY = 'astra-raising-owner-v1';
var IDENTITY_KEY = 'astra-identity-v1';
var MAIN_SAVE_KEY = 'astra-ink-share-save-v1';
var STASH_MARK = ':owner:';
/* 全域養成鍵盤點（2026-12-19）：
   已隔離、不在此列：聊天/郵箱/reader（per-player 分鍵）、
   astra-story-progress-v2（byOwner）、core 戀愛世界線
   （worldlinesByOwner，隨 core 整份封存仍正確）、
   pending-rewards（項目 owner 欄位）、storynew-progress/
   first-orbit（owner 欄位）、Xa() saveId 分鍵（章節完成/雙人見面）。
   裝置偏好不隔離：bgm/dialogue-prefs/layout/opening-enabled/
   storynew-music、producer、私人設定、session/sync/device。 */
var RAISING_KEYS = [
  'astra-core-v2',            /* 紀事/日常/知情/legacyProfile（戀愛在內） */
  'astra-batch3-v1',          /* 星墨日常事件/約會紀念日 */
  'astra-batch4-v1',          /* 完成紀錄 */
  'astra-management-v1',      /* 經紀職涯/邀約/預算 */
  'astra-industry-v1',        /* 產業生態 */
  'astra-playerlife-v1',      /* 玩家生活/住宅 */
  'astra-family-v1',          /* 成員家庭 */
  'astra-events-v1',          /* 活動番外進度 */
  'astra-ops-v1',             /* 營運/年度 */
  'astra-units-v1',           /* 其他團+profile */
  'astra-member-games-v1',    /* 互動玩法/邀約紀錄 */
  'astra-rel-dims-v1',        /* 關係五維 */
  'astra-home-background-v2', /* 主頁背景選擇（解鎖制） */
  'astra-home-bg-festival-v1',
  'astra-music-favorites',    /* 收藏歌曲 */
  'astra-pending-dms-v1',     /* 待匯入私訊佇列 */
  'astra-pending-shared-events-v1', /* 待匯入共同事件佇列 */
  'astra-opening-seen-v1',    /* 開場/導覽進度（per-player） */
  'astra-opening-progress-v1',
  'astra-opening-choice-done',
  'astra-last-view-v1',
  'astra-staff-guide-v1',
  'astra-mainline-pref-v1',
  'astra-storynew-onboarded-v1',
  'astra-qa2-endday'          /* 每日結束領獎防重 */,
  'astra-affinity-blite-v1'   /* B-lite 好感每日計數/去重/ledger（owner 隔離） */,
  'astra-memory-romance-v1'   /* 記憶分層/戀愛後續/待同步事件（owner 隔離） */
];
var RAISING_PREFIXES = [
  'astra-dialogue-choices-',  /* 沉浸章選項紀錄 */
  'astra-qa2-cafe-'           /* 每日咖啡領獎計數 */
];
var RAISING_SET = {};
RAISING_KEYS.forEach(function (k) { RAISING_SET[k] = true; });

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 與 index/gap456/core 既有 playerKeyFor 同一演算法 */
function playerKeyFor(name) {
  name = String(name || '').trim();
  if (!name) return 'guest';
  var h = 0;
  for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}
function isRaisingKey(k) {
  if (typeof k !== 'string' || k.indexOf(STASH_MARK) >= 0) return false;
  if (RAISING_SET[k]) return true;
  for (var i = 0; i < RAISING_PREFIXES.length; i++)
    if (k.indexOf(RAISING_PREFIXES[i]) === 0) return true;
  return false;
}
/* 封存鍵 -> {base, owner}；非封存鍵回 null */
function parseStashKey(k) {
  if (typeof k !== 'string') return null;
  var i = k.indexOf(STASH_MARK);
  if (i <= 0) return null;
  var base = k.slice(0, i), owner = k.slice(i + STASH_MARK.length);
  if (!owner || owner.indexOf(':') >= 0 || !isRaisingKey(base)) return null;
  return { base: base, owner: owner };
}
function isStashKey(k) { return !!parseStashKey(k); }
function stashKeyFor(base, owner) { return base + STASH_MARK + owner; }

function readJSON(storage, key) {
  try { var v = storage.getItem(key); return v ? JSON.parse(v) : null; }
  catch (e) { return null; }
}
function allKeys(storage) {
  var out = [];
  for (var i = 0; i < storage.length; i++) {
    var k = storage.key(i);
    if (k) out.push(k);
  }
  return out;
}
function playerName(storage) {
  var s = readJSON(storage, MAIN_SAVE_KEY);
  return (s && s.player && String(s.player.name || '').trim()) || '';
}
function currentOwner(storage) { return playerKeyFor(playerName(storage)); }
function registryOwner(storage) {
  var r = readJSON(storage, REGISTRY_KEY);
  return (r && typeof r.owner === 'string' && r.owner) || null;
}
function writeRegistry(storage, owner) {
  storage.setItem(REGISTRY_KEY, JSON.stringify({
    schema: 'astra-raising-owner/1', owner: owner,
    at: new Date().toISOString()
  }));
}
function knownOwnerKeys(storage) {
  var reg = readJSON(storage, IDENTITY_KEY);
  var out = {};
  ((reg && reg.names) || []).forEach(function (n) {
    if (n) out[playerKeyFor(n)] = true;
  });
  return out;
}
function hasStashFor(storage, owner) {
  return allKeys(storage).some(function (k) {
    var p = parseStashKey(k);
    return p && p.owner === owner;
  });
}

/* 換玩家切換：封存作用中那份給 from，還原 to 的封存（或移除作用中
   鍵新開）。先寫封存再動作用中鍵；中途失敗（配額等）以記憶體快照
   回滾已動的鍵，登記簿最後才寫，失敗時不假裝切換完成。 */
function switchOwner(storage, from, to, known) {
  var keys = allKeys(storage);
  var active = keys.filter(isRaisingKey);
  /* to 的封存：優先 to 本人，其次歷來名字（改名前的封存） */
  var restore = {}; /* base -> stashKey */
  keys.forEach(function (k) {
    var p = parseStashKey(k);
    if (!p) return;
    if (p.owner === to) restore[p.base] = k;
    else if (known && known[p.owner] && !restore[p.base] &&
             p.owner !== from)
      restore[p.base] = k;
  });
  var snapshot = {};
  active.concat(Object.keys(restore).map(function (b) { return restore[b]; }))
    .forEach(function (k) { snapshot[k] = storage.getItem(k); });
  snapshot[REGISTRY_KEY] = storage.getItem(REGISTRY_KEY);
  var stashed = [], restored = [];
  try {
    active.forEach(function (k) {
      storage.setItem(stashKeyFor(k, from), storage.getItem(k));
      stashed.push(k);
    });
    active.forEach(function (k) { storage.removeItem(k); });
    Object.keys(restore).forEach(function (base) {
      storage.setItem(base, storage.getItem(restore[base]));
      storage.removeItem(restore[base]);
      restored.push(base);
    });
    writeRegistry(storage, to);
  } catch (e) {
    Object.keys(snapshot).forEach(function (k) {
      try {
        if (snapshot[k] == null) storage.removeItem(k);
        else storage.setItem(k, snapshot[k]);
      } catch (e2) {}
    });
    /* 回滾本次新寫的封存（快照外） */
    stashed.forEach(function (k) {
      try { storage.removeItem(stashKeyFor(k, from)); } catch (e2) {}
    });
    return { action: 'error', from: from, to: to,
             error: String(e && e.message || e) };
  }
  return { action: 'switch', from: from, to: to,
           stashed: stashed, restored: restored };
}

/* 主入口：依目前玩家（主存檔名字）確保作用中養成鍵屬於他。
   opts: {cloudUserId} 目前雲端 session uid（換帳號判定用）。
   回傳 {action: adopt|none|rename|guest-adopt|switch|error, from, to} */
function reconcile(storage, opts) {
  opts = opts || {};
  var to = currentOwner(storage);
  var from = registryOwner(storage);
  if (!from) {
    /* 舊檔無登記簿：目前玩家接續既有資料，不清空不搬移 */
    try { writeRegistry(storage, to); } catch (e) {
      return { action: 'error', from: null, to: to,
               error: String(e && e.message || e) };
    }
    return { action: 'adopt', from: null, to: to };
  }
  if (from === to) return { action: 'none', from: from, to: to };
  var known = knownOwnerKeys(storage);
  var identity = readJSON(storage, IDENTITY_KEY);
  var accountSwitched = !!(identity && identity.cloudUserId &&
    opts.cloudUserId && identity.cloudUserId !== opts.cloudUserId);
  /* 改名：from 是歷來名字、非換帳號 -> 同一人，資料原地接續。
     （本機改名時新名尚未進註冊表，gap456 tick 後才補；以 from
     在歷來名字內 + uid 未變判定，與聊天孤兒合併同一政策。） */
  if (from !== 'guest' && to !== 'guest' && known[from] &&
      !accountSwitched) {
    try { writeRegistry(storage, to); } catch (e) {
      return { action: 'error', from: from, to: to,
               error: String(e && e.message || e) };
    }
    return { action: 'rename', from: from, to: to };
  }
  /* guest 首次登記接續：新玩家沒有自己的封存時，guest 那份
     直接歸他（不清空）；已有封存＝回鍋玩家，走正常切換，
     guest 那份另行封存不併入。 */
  if (from === 'guest' && to !== 'guest' && !hasStashFor(storage, to)) {
    try { writeRegistry(storage, to); } catch (e) {
      return { action: 'error', from: from, to: to,
               error: String(e && e.message || e) };
    }
    return { action: 'guest-adopt', from: from, to: to };
  }
  return switchOwner(storage, from, to, known);
}

/* 雲端下載套用養成鍵：cloudData 的養成鍵屬目前帳號玩家。
   作用中那份若屬上一位（登記簿 != cur）且與雲端那份不同，
   先封存給上一位再覆蓋；相同（舊層已先套用）不重複封存誤標。
   封存鍵/登記簿混在雲端資料裡一律不套用。回傳套用鍵清單。 */
function applyCloudRaising(storage, cloudData, curKey) {
  var applied = [];
  if (!isObj(cloudData) || !curKey) return applied;
  var from = registryOwner(storage);
  Object.keys(cloudData).forEach(function (k) {
    if (!isRaisingKey(k)) return;
    var incoming = cloudData[k];
    if (incoming == null) return;
    var active = storage.getItem(k);
    if (from && from !== curKey && active != null &&
        active !== String(incoming)) {
      try { storage.setItem(stashKeyFor(k, from), active); } catch (e) {}
    }
    try {
      storage.setItem(k, String(incoming));
      applied.push(k);
    } catch (e) {}
  });
  if (applied.length) {
    try { writeRegistry(storage, curKey); } catch (e) {}
  }
  return applied;
}

/* 備份/槽位還原後：作用中養成鍵已是還原那份玩家的，
   登記簿直接指向他，避免下次 reconcile 誤封存。 */
function adoptRegistry(storage, name) {
  var owner = playerKeyFor(name);
  try { writeRegistry(storage, owner); } catch (e) {}
  return owner;
}

var api = {
  REGISTRY_KEY: REGISTRY_KEY, RAISING_KEYS: RAISING_KEYS,
  RAISING_PREFIXES: RAISING_PREFIXES,
  playerKeyFor: playerKeyFor, isRaisingKey: isRaisingKey,
  isStashKey: isStashKey, parseStashKey: parseStashKey,
  stashKeyFor: stashKeyFor, currentOwner: currentOwner,
  registryOwner: registryOwner, reconcile: reconcile,
  applyCloudRaising: applyCloudRaising, adoptRegistry: adoptRegistry
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraOwnerIsolation = api;
if (typeof document === 'undefined') return;

/* ---------- 瀏覽器層 ---------- */
var LS = global.localStorage;
function cloudUserId() {
  var s = readJSON(LS, 'astra-cloud-session-v1');
  return (s && s.user && s.user.id) || '';
}
var initial = true;
function tick() {
  var res;
  try { res = reconcile(LS, { cloudUserId: cloudUserId() }); }
  catch (e) { return; }
  /* 遊玩中換玩家：模組已快取上一位狀態，切換後重整一次重讀；
     首次載入（head）在模組讀鍵前完成，不需重整。同一轉換
     10 秒內只重整一次，防異常狀態下重整迴圈。 */
  if (!initial && res && res.action === 'switch') {
    var guardKey = 'astra-owner-switch-reload:' + res.from + '>' + res.to;
    var last = 0;
    try { last = Number(sessionStorage.getItem(guardKey)) || 0; } catch (e) {}
    if (Date.now() - last > 10000) {
      try { sessionStorage.setItem(guardKey, String(Date.now())); } catch (e) {}
      setTimeout(function () { location.reload(); }, 300);
    }
  }
  initial = false;
}
tick();
setInterval(tick, 3000);
global.addEventListener('focus', tick);
global.addEventListener('storage', function (e) {
  if (!e.key || e.key === MAIN_SAVE_KEY ||
      e.key === 'astra-cloud-session-v1') tick();
});
api.tick = tick;
})(typeof window !== 'undefined' ? window : globalThis);
