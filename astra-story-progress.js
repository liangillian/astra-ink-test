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
     舊頁面／回滾後仍看得到進度。 */
(function (global) {
  "use strict";

  var UNIFIED_KEY = "astra-story-progress-v2";
  var BACKUP_KEY = "astra-story-progress-backup-v1";
  var LEGACY_NEW_KEY = "astra-storynew-progress-v1"; /* story-new.html 既有鍵 */
  var LEGACY_OLD_KEY = "astra-first-orbit-v1";       /* 舊引擎封存鍵 */
  var PREF_KEY = "astra-mainline-pref-v1";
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

  function emptyUnified(ts) {
    return {
      schema: SCHEMA, version: VERSION,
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
      if (!UID2SEC[uid]) errs.push("未知主線 chapterUid: " + uid);
      else if (!RANK[u.mainline.chapters[uid].state]) errs.push("state 不合法: " + uid);
    });
    if (!isObj(u.archive) || !isObj(u.archive.chapters)) errs.push("archive.chapters 缺失");
    if (u.mainline && u.mainline.lastChapterUid && !UID2SEC[u.mainline.lastChapterUid])
      errs.push("lastChapterUid 未知: " + u.mainline.lastChapterUid);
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
  function collectSources(storage, ts) {
    var warnings = [], main = {}, archive = {}, legacySongs = [], branch = {}, last = "";
    var pNew = parseRaw(readRaw(storage, LEGACY_NEW_KEY));
    if (pNew.corrupt) warnings.push(LEGACY_NEW_KEY + " 損壞，已保留原字串於備份，未覆蓋");
    else if (isObj(pNew.value)) {
      (Array.isArray(pNew.value.read) ? pNew.value.read : []).forEach(function (sec) {
        if (SEC2UID[sec]) main[SEC2UID[sec]] = "read";
        else warnings.push("忽略未知新版章節 id: " + sec);
      });
      if (SEC2UID[pNew.value.last]) last = pNew.value.last;
    }
    var pOld = parseRaw(readRaw(storage, LEGACY_OLD_KEY));
    if (pOld.corrupt) warnings.push(LEGACY_OLD_KEY + " 損壞，已保留原字串於備份，未覆蓋");
    else if (isObj(pOld.value)) {
      var read = isObj(pOld.value.read) ? pOld.value.read : {};
      OLD_IDS.forEach(function (id) { if (read[id]) archive["fo." + id] = "read"; });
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
    var src = collectSources(storage, ts);
    var rawUnified = readRaw(storage, UNIFIED_KEY);
    var pU = parseRaw(rawUnified);
    var u = (!pU.corrupt && !validate(pU.value).length) ? pU.value : emptyUnified(ts);
    if (pU.corrupt) src.warnings.push(UNIFIED_KEY + " 損壞，已由來源鍵重建（原字串在備份）");
    var before = JSON.stringify(u);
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
    var read = (isObj(p.value) && Array.isArray(p.value.read)) ? p.value.read.slice() : [];
    Object.keys(u.mainline.chapters).forEach(function (uid) {
      if (u.mainline.chapters[uid].state !== "read") return;
      var sec = UID2SEC[uid];
      if (sec && read.indexOf(sec) < 0) read.push(sec);
    });
    read = read.filter(function (s) { return !!SEC2UID[s]; })
               .sort(function (a, b) { return a < b ? -1 : 1; });
    var out = { read: read, last: u.mainline.lastSectionId || (isObj(p.value) ? p.value.last || "" : ""),
                updatedAt: ts };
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
    if (!u) {
      var p = parseRaw(readRaw(storage, LEGACY_NEW_KEY));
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
    validate: validate, load: load, migrate: migrate, mark: mark, setLast: setLast,
    legacyView: legacyView, rollback: rollback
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
