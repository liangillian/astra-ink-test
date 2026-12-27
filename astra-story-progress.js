/* ASTRA:INK 測試服：主線進度統一與存檔遷移修補層（任務A）
   決策：story-new（fo2.*）為唯一正式主線預設；舊 FIRST ORBIT（fo.*／
   astra-first-orbit-v1）封存不刪、不混——舊已讀不換算成新已讀，兩者只在
   同一容器內分命名空間保存。
   安全原則：
   - 來源鍵（舊主線／新版舊鍵／主線偏好）永不刪除；主存檔完全不碰。
   - 首次遷移先寫備份（原始字串原樣保存，含損壞 JSON），備份失敗即中止。
   - 冪等：重跑只做單調聯集（已讀不降級、章節不消失），無變化不寫入。
   - 回滾：rollback() 依備份把來源鍵還原成遷移前原樣（原本不存在的移除），
     並移除統一鍵；備份本身保留，可重複回滾。回滾會捨棄遷移後的新進度，
     故僅供維運手動呼叫，不自動觸發。
   - 新進度雙寫鏡像回 astra-storynew-progress-v1（聯集、只增不減），
     舊頁面／回滾後仍看得到進度。
   - 玩家隔離（2026-12-18 驗收C修復）：統一進度帶 owner（主存檔名字
     hash，與聊天/reader/戀愛世界線同一套）。換玩家時前一位進度封存
     byOwner、新玩家全新或還原自己封存，不串檔；guest 登記認領、
     身分註冊表已知舊名（改名）接續，與戀愛世界線同一語意。來源鍵
     以 sourceOwners 記錄歸屬，他人來源不聯集進目前玩家。 */
(function (global) {
  "use strict";

  var UNIFIED_KEY = "astra-story-progress-v2";
  var BACKUP_KEY = "astra-story-progress-backup-v1";
  var LEGACY_NEW_KEY = "astra-storynew-progress-v1"; /* story-new.html 既有鍵 */
  var LEGACY_OLD_KEY = "astra-first-orbit-v1";       /* 舊引擎封存鍵 */
  var PREF_KEY = "astra-mainline-pref-v1";
  var SAVE_KEY = "astra-ink-share-save-v1";
  var IDENTITY_KEY = "astra-identity-v1";
  var SCHEMA = "astra-story-progress/2";
  var VERSION = 2;

  /* sectionId（story-new.html）<-> chapterUid／saveKey（story-new-v2.json） */
  var CHAPTERS = [
    ["ch00", "fo2.prologue"], ["ch01", "fo2.ch1"], ["ch02", "fo2.ch2"],
    ["ch03", "fo2.ch3"], ["ch04", "fo2.ch4"], ["ch05", "fo2.ch5"],
    ["ch06", "fo2.ch6"], ["ch07", "fo2.ch7"], ["ch08", "fo2.ch8"],
    ["ch09", "fo2.ch9"], ["ch10", "fo2.ch10"], ["ch11", "fo2.ch11"],
    ["ch12", "fo2.ch12"]
  ];
  var SEC2UID = {}, UID2SEC = {};
  CHAPTERS.forEach(function (p) { SEC2UID[p[0]] = p[1]; UID2SEC[p[1]] = p[0]; });
  /* 終章接入預備（2026-12-21 A線）：登記表 ch13–ch15 未發布，
     不進 CHAPTERS／目錄／計數，mark/setLast 仍拒絕；但 validate
     容忍未來 uid——新版存檔在舊版開啟時不被判定損壞而重建，
     終章進度原樣保留、不重置、不曝光（legacyView 只回已發布）。 */
  var FUTURE_CHAPTERS = [["ch13", "fo2.ch13"], ["ch14", "fo2.ch14"],
                         ["ch15", "fo2.ch15"]];
  var FUTURE_UIDS = {};
  FUTURE_CHAPTERS.forEach(function (p) { FUTURE_UIDS[p[1]] = p[0]; });
  /* 舊引擎 legacyId -> 封存 chapterUid（story-data.json），僅供封存命名空間 */
  var OLD_IDS = ["prologue", "ch1", "ch2", "ch3", "ch4", "ch5", "ch6",
                 "ch7", "ch8", "ch9", "ch10", "ch11", "ch12", "finale"];
  var RANK = { visited: 1, read: 2 };

  function now(opts) { return (opts && opts.now) || Date.now(); }
  function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function readRaw(storage, key) {
    try { var v = storage.getItem(key); return v == null ? null : String(v); }
    catch (e) { return null; }
  }
  function parseRaw(raw) {
    if (raw == null || raw === "") return { value: null, corrupt: false };
    try { return { value: JSON.parse(raw), corrupt: false }; }
    catch (e) { return { value: null, corrupt: true }; }
  }

  /* 與 astra-storynew-flow/gap456/core 同一套名字 hash */
  function playerKeyFor(name) {
    name = String(name || "").trim();
    if (!name) return "guest";
    var h = 0;
    for (var i = 0; i < name.length; i++)
      h = ((h << 5) - h + name.charCodeAt(i)) | 0;
    return "p" + (h >>> 0).toString(36) + "-" +
      encodeURIComponent(name).slice(0, 24);
  }
  function currentOwner(storage) {
    var p = parseRaw(readRaw(storage, SAVE_KEY));
    var name = isObj(p.value) && isObj(p.value.player)
      ? String(p.value.player.name || "") : "";
    return playerKeyFor(name);
  }
  function knownOwnerKeys(storage) {
    var p = parseRaw(readRaw(storage, IDENTITY_KEY));
    var names = isObj(p.value) && Array.isArray(p.value.names)
      ? p.value.names : [];
    return names.map(playerKeyFor);
  }
  function emptySlice() {
    return {
      mainline: { engine: "story-new", chapters: {}, lastChapterUid: "", lastSectionId: "" },
      archive: { engine: "classic-first-orbit", chapters: {}, legacySongs: [], branch: {} },
      sideStories: {}
    };
  }
  function sliceOf(u) {
    return { mainline: u.mainline, archive: u.archive,
             sideStories: isObj(u.sideStories) ? u.sideStories : {} };
  }
  /* owner 切換判定：回 true 表示目前進度不屬於目前玩家（須封存切換）。
     guest->具名認領、註冊表已知舊名改名接續，皆不算換人。 */
  function ownerMismatch(u, storage) {
    if (!isObj(u) || !u.owner) return false;
    var cur = currentOwner(storage);
    if (u.owner === cur || u.owner === "guest") return false;
    var known = knownOwnerKeys(storage);
    if (cur !== "guest" && known.indexOf(u.owner) >= 0 &&
        known.indexOf(cur) >= 0) return false;
    return true;
  }
  function ensureOwner(u, storage) {
    if (!isObj(u.byOwner)) u.byOwner = {};
    if (!isObj(u.sourceOwners)) u.sourceOwners = {};
    var cur = currentOwner(storage);
    if (!u.owner || u.owner === "guest" && cur !== "guest") {
      /* 舊存檔無 owner／guest 登記：目前玩家接續，不清空 */
      var prev = u.owner;
      u.owner = cur;
      if (prev === "guest") Object.keys(u.sourceOwners).forEach(function (k) {
        if (u.sourceOwners[k] === "guest") u.sourceOwners[k] = cur;
      });
      return;
    }
    if (!ownerMismatch(u, storage)) {
      if (u.owner !== cur) { /* 改名接續 */
        var old = u.owner; u.owner = cur;
        Object.keys(u.sourceOwners).forEach(function (k) {
          if (u.sourceOwners[k] === old) u.sourceOwners[k] = cur;
        });
      }
      return;
    }
    u.byOwner[u.owner] = sliceOf(u);
    var stash = u.byOwner[cur];
    var slice = isObj(stash) && isObj(stash.mainline) ? stash : emptySlice();
    if (!isObj(slice.archive)) slice.archive = emptySlice().archive;
    u.mainline = slice.mainline; u.archive = slice.archive;
    u.sideStories = isObj(slice.sideStories) ? slice.sideStories : {};
    delete u.byOwner[cur];
    u.owner = cur;
  }

  function emptyUnified(ts) {
    return {
      schema: SCHEMA, version: VERSION, owner: null, byOwner: {},
      sourceOwners: {},
      mainline: { engine: "story-new", chapters: {}, lastChapterUid: "", lastSectionId: "" },
      archive: { engine: "classic-first-orbit", chapters: {}, legacySongs: [], branch: {} },
      sideStories: {},
      migration: null, warnings: [], updatedAt: ts
    };
  }

  function validate(u) {
    var errs = [];
    if (!isObj(u)) return ["統一進度不是物件"];
    if (u.schema !== SCHEMA) errs.push("schema 不是 " + SCHEMA);
    if (u.version !== VERSION) errs.push("version 不是 " + VERSION);
    if (!isObj(u.mainline) || !isObj(u.mainline.chapters)) errs.push("mainline.chapters 缺失");
    else Object.keys(u.mainline.chapters).forEach(function (uid) {
      if (!UID2SEC[uid] && !FUTURE_UIDS[uid])
        errs.push("未知主線 chapterUid: " + uid);
      else if (!RANK[u.mainline.chapters[uid].state]) errs.push("state 不合法: " + uid);
    });
    if (!isObj(u.archive) || !isObj(u.archive.chapters)) errs.push("archive.chapters 缺失");
    if (u.mainline && u.mainline.lastChapterUid &&
        !UID2SEC[u.mainline.lastChapterUid] &&
        !FUTURE_UIDS[u.mainline.lastChapterUid])
      errs.push("lastChapterUid 未知: " + u.mainline.lastChapterUid);
    if (u.owner != null && typeof u.owner !== "string") errs.push("owner 不合法");
    if (u.byOwner != null && !isObj(u.byOwner)) errs.push("byOwner 不合法");
    if (u.sourceOwners != null && !isObj(u.sourceOwners))
      errs.push("sourceOwners 不合法");
    return errs;
  }

  /* 單調合併一章：state 只升不降。來源同步不刷新 updatedAt，確保重跑冪等
     （無實質變化不寫入）；玩家實際閱讀（mark）才 touch。 */
  function mergeChapter(map, uid, state, source, ts, touch) {
    var cur = map[uid];
    if (!cur) { map[uid] = { state: state, source: source, updatedAt: ts }; return true; }
    var changed = false;
    if (RANK[state] > RANK[cur.state]) {
      cur.state = state; cur.source = source; cur.updatedAt = ts; changed = true;
    } else if (touch && ts > (cur.updatedAt || 0)) { cur.updatedAt = ts; changed = true; }
    return changed;
  }

  /* 從來源鍵讀出待合併資料；損壞來源只記 warning、原字串留在備份，不覆蓋 */
  function collectSources(storage, ts, u) {
    var warnings = [], main = {}, archive = {}, legacySongs = [], branch = {}, last = "";
    /* 來源歸屬 gating：已記錄為他人的來源鍵不聯集（換人不串檔）；
       未記錄者由目前玩家認領並記錄。鏡像鍵自帶 owner 時以其為準。 */
    function sourceAllowed(kind, rawOwner) {
      if (!u) return true;
      if (!isObj(u.sourceOwners)) u.sourceOwners = {};
      var recorded = rawOwner || u.sourceOwners[kind];
      if (recorded && recorded !== u.owner) return false;
      u.sourceOwners[kind] = u.owner;
      return true;
    }
    var pNew = parseRaw(readRaw(storage, LEGACY_NEW_KEY));
    if (pNew.corrupt) warnings.push(LEGACY_NEW_KEY + " 損壞，已保留原字串於備份，未覆蓋");
    else if (isObj(pNew.value) && sourceAllowed("new", pNew.value.owner)) {
      (Array.isArray(pNew.value.read) ? pNew.value.read : []).forEach(function (sec) {
        if (SEC2UID[sec]) main[SEC2UID[sec]] = "read";
        else warnings.push("忽略未知新版章節 id: " + sec);
      });
      if (SEC2UID[pNew.value.last]) last = pNew.value.last;
    }
    var pOld = parseRaw(readRaw(storage, LEGACY_OLD_KEY));
    if (pOld.corrupt) warnings.push(LEGACY_OLD_KEY + " 損壞，已保留原字串於備份，未覆蓋");
    else if (isObj(pOld.value) && sourceAllowed("old", pOld.value.owner)) {
      var read = isObj(pOld.value.read) ? pOld.value.read : {};
      OLD_IDS.forEach(function (id) { if (read[id] === true) archive["fo." + id] = "read"; });
      if (Array.isArray(pOld.value.legacySongs)) legacySongs = pOld.value.legacySongs.slice();
      if (isObj(pOld.value.branch)) branch = clone(pOld.value.branch);
    }
    return { main: main, archive: archive, legacySongs: legacySongs,
             branch: branch, last: last, warnings: warnings, ts: ts };
  }

  function ensureBackup(storage, ts) {
    var existing = parseRaw(readRaw(storage, BACKUP_KEY));
    if (isObj(existing.value) && existing.value.schema === "astra-story-progress-backup/1")
      return { ok: true, created: false, backup: existing.value };
    if (existing.corrupt) return { ok: false, error: "既有備份損壞，拒絕覆蓋: " + BACKUP_KEY };
    var entries = {};
    [LEGACY_NEW_KEY, LEGACY_OLD_KEY, PREF_KEY, UNIFIED_KEY].forEach(function (k) {
      entries[k] = readRaw(storage, k);
    });
    var backup = { schema: "astra-story-progress-backup/1", createdAt: ts, entries: entries };
    try { storage.setItem(BACKUP_KEY, JSON.stringify(backup)); }
    catch (e) { return { ok: false, error: "備份寫入失敗，中止遷移: " + e }; }
    return { ok: true, created: true, backup: backup };
  }

  function load(storage) {
    var p = parseRaw(readRaw(storage, UNIFIED_KEY));
    if (p.corrupt || validate(p.value).length) return null;
    return p.value;
  }

  /* 遷移／同步：可重複呼叫。回傳 {ok, changed, unified, warnings, error?} */
  function migrate(storage, opts) {
    var ts = now(opts);
    var bk = ensureBackup(storage, ts);
    if (!bk.ok) return { ok: false, changed: false, error: bk.error };
    var rawUnified = readRaw(storage, UNIFIED_KEY);
    var pU = parseRaw(rawUnified);
    var u = (!pU.corrupt && !validate(pU.value).length) ? pU.value : emptyUnified(ts);
    var before = JSON.stringify(u);
    ensureOwner(u, storage);
    var src = collectSources(storage, ts, u);
    if (pU.corrupt) src.warnings.push(UNIFIED_KEY + " 損壞，已由來源鍵重建（原字串在備份）");
    Object.keys(src.main).forEach(function (uid) {
      mergeChapter(u.mainline.chapters, uid, src.main[uid], LEGACY_NEW_KEY, ts);
    });
    Object.keys(src.archive).forEach(function (uid) {
      mergeChapter(u.archive.chapters, uid, src.archive[uid], LEGACY_OLD_KEY, ts);
    });
    src.legacySongs.forEach(function (s) {
      if (u.archive.legacySongs.indexOf(s) < 0) u.archive.legacySongs.push(s);
    });
    Object.keys(src.branch).forEach(function (k) {
      if (u.archive.branch[k] === undefined) u.archive.branch[k] = src.branch[k];
    });
    if (src.last && !u.mainline.lastSectionId) {
      u.mainline.lastSectionId = src.last;
      u.mainline.lastChapterUid = SEC2UID[src.last];
    }
    if (!u.migration) u.migration = {
      id: "story-progress-v2", migratedAt: ts, backupKey: BACKUP_KEY,
      fromKeys: [LEGACY_NEW_KEY, LEGACY_OLD_KEY, PREF_KEY]
    };
    u.warnings = src.warnings;
    var changed = JSON.stringify(u) !== before;
    if (!changed && rawUnified != null) return { ok: true, changed: false, unified: u, warnings: src.warnings };
    u.updatedAt = ts;
    try { storage.setItem(UNIFIED_KEY, JSON.stringify(u)); }
    catch (e) { return { ok: false, changed: false, error: "統一進度寫入失敗，來源鍵未動: " + e }; }
    return { ok: true, changed: true, unified: u, warnings: src.warnings };
  }

  /* 鏡像回舊新版鍵（聯集只增不減）；備份須先存在，損壞原字串已在備份才可覆寫 */
  function mirrorLegacy(storage, u, ts) {
    var p = parseRaw(readRaw(storage, LEGACY_NEW_KEY));
    var legacyMine = isObj(p.value) &&
      (!p.value.owner || p.value.owner === u.owner ||
       (isObj(u.sourceOwners) && u.sourceOwners.new === u.owner &&
        !p.value.owner));
    var read = (legacyMine && Array.isArray(p.value.read)) ? p.value.read.slice() : [];
    Object.keys(u.mainline.chapters).forEach(function (uid) {
      if (u.mainline.chapters[uid].state !== "read") return;
      var sec = UID2SEC[uid];
      if (sec && read.indexOf(sec) < 0) read.push(sec);
    });
    read = read.filter(function (s) { return !!SEC2UID[s]; })
               .sort(function (a, b) { return a < b ? -1 : 1; });
    var out = { read: read, last: u.mainline.lastSectionId || (isObj(p.value) ? p.value.last || "" : ""),
                updatedAt: ts, owner: u.owner || currentOwner(storage) };
    try { storage.setItem(LEGACY_NEW_KEY, JSON.stringify(out)); return true; }
    catch (e) { return false; }
  }

  function mark(storage, sectionIdOrUid, state, opts) {
    var sec = SEC2UID[sectionIdOrUid] ? sectionIdOrUid : UID2SEC[sectionIdOrUid];
    if (!sec || !RANK[state]) return { ok: false, error: "未知章節或 state: " + sectionIdOrUid };
    var m = migrate(storage, opts);
    if (!m.ok) return m;
    var ts = now(opts), u = m.unified;
    mergeChapter(u.mainline.chapters, SEC2UID[sec], state, "story-new", ts, true);
    if (!isObj(u.sourceOwners)) u.sourceOwners = {};
    u.sourceOwners.new = u.owner;
    u.mainline.lastSectionId = sec;
    u.mainline.lastChapterUid = SEC2UID[sec];
    u.updatedAt = ts;
    try { storage.setItem(UNIFIED_KEY, JSON.stringify(u)); }
    catch (e) { return { ok: false, error: "統一進度寫入失敗: " + e }; }
    return { ok: true, unified: u, mirrored: mirrorLegacy(storage, u, ts) };
  }

  /* 供 story-new.html／入口層沿用舊形狀 {read:[sectionId], last}，讀統一進度 */
  function legacyView(storage) {
    var u = load(storage);
    if (u && ownerMismatch(u, storage)) {
      migrate(storage); /* 封存前一位、切到目前玩家後再讀 */
      u = load(storage);
    }
    if (!u) {
      var p = parseRaw(readRaw(storage, LEGACY_NEW_KEY));
      if (isObj(p.value) && p.value.owner &&
          p.value.owner !== currentOwner(storage))
        return { read: [], last: "" }; /* 他人鏡像不顯示 */
      if (isObj(p.value) && Array.isArray(p.value.read))
        return { read: p.value.read.filter(function (s) { return !!SEC2UID[s]; }),
                 last: SEC2UID[p.value.last] ? p.value.last : "" };
      return { read: [], last: "" };
    }
    return {
      /* 已讀只算 state=read；visited（捲到／續讀位置）不算讀完 */
      read: Object.keys(u.mainline.chapters)
                  .filter(function (uid) { return u.mainline.chapters[uid].state === "read"; })
                  .map(function (uid) { return UID2SEC[uid]; })
                  .filter(Boolean).sort(),
      last: u.mainline.lastSectionId || ""
    };
  }

  /* 只更新續讀位置，不標已讀、不動章節狀態（捲動時用） */
  function setLast(storage, sectionIdOrUid, opts) {
    var sec = SEC2UID[sectionIdOrUid] ? sectionIdOrUid : UID2SEC[sectionIdOrUid];
    if (!sec) return { ok: false, error: "未知章節: " + sectionIdOrUid };
    var m = migrate(storage, opts);
    if (!m.ok) return m;
    var u = m.unified;
    if (u.mainline.lastSectionId === sec) return { ok: true, changed: false, unified: u };
    u.mainline.lastSectionId = sec;
    u.mainline.lastChapterUid = SEC2UID[sec];
    u.updatedAt = now(opts);
    try { storage.setItem(UNIFIED_KEY, JSON.stringify(u)); }
    catch (e) { return { ok: false, error: "統一進度寫入失敗: " + e }; }
    return { ok: true, changed: true, unified: u };
  }

  /* 回滾：還原遷移前來源鍵原樣、移除統一鍵；備份保留（可重複執行）。
     注意：遷移後新增進度會隨統一鍵移除而捨棄，鏡像鍵亦還原為遷移前。 */
  function rollback(storage) {
    var p = parseRaw(readRaw(storage, BACKUP_KEY));
    if (!isObj(p.value) || p.value.schema !== "astra-story-progress-backup/1")
      return { ok: false, error: "無可用備份，未做任何變更" };
    try {
      Object.keys(p.value.entries).forEach(function (k) {
        var v = p.value.entries[k];
        if (v == null) storage.removeItem(k); else storage.setItem(k, v);
      });
    } catch (e) { return { ok: false, error: "回滾寫入失敗（可能部分還原）: " + e }; }
    return { ok: true, restoredKeys: Object.keys(p.value.entries) };
  }

  var api = {
    UNIFIED_KEY: UNIFIED_KEY, BACKUP_KEY: BACKUP_KEY,
    LEGACY_NEW_KEY: LEGACY_NEW_KEY, LEGACY_OLD_KEY: LEGACY_OLD_KEY, PREF_KEY: PREF_KEY,
    CHAPTERS: CHAPTERS, SEC2UID: SEC2UID, UID2SEC: UID2SEC,
    FUTURE_CHAPTERS: FUTURE_CHAPTERS,
    validate: validate, load: load, migrate: migrate, mark: mark, setLast: setLast,
    legacyView: legacyView, rollback: rollback,
    playerKeyFor: playerKeyFor, currentOwner: currentOwner,
    ownerMismatch: ownerMismatch
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.AstraStoryProgress = api;

  /* 瀏覽器：載入即遷移（冪等）；失敗只記 console，不擋遊戲 */
  if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
    try {
      var r = migrate(localStorage);
      if (!r.ok && typeof console !== "undefined") console.warn("[story-progress]", r.error);
    } catch (e) { /* 隱私模式等：靜默降級，舊鍵照常運作 */ }
  }
})(typeof window !== "undefined" ? window : globalThis);
