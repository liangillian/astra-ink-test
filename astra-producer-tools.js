/* ASTRA:INK 製作人測試工具（測試服專用・本機）
   隔離原則：
   - 只讀寫這台裝置的 localStorage，程式內不呼叫任何網路（無 fetch/XHR）。
   - 僅 ?producer=1 或本機 astra-producer=1 時由 producer-tools.html 啟用；
     這是「不暴露給一般玩家」的入口閘門，不是安全邊界（同 astra-batch3 註記）。
   - 每次修改前先把受影響鍵的原始字串快照到 astra-producer-backup-v1，
     可用 undoLast() 還原；所有操作寫入 astra-producer-audit-v1。
   - 若本機有雲端登入 session（astra-cloud-session-v1），修改預設被擋下：
     回主頁時雲端同步可能把本機存檔上傳覆蓋雲端。須明確 ackCloud 才放行，
     且應只用測試帳號。工具本身永遠不寫雲端。
   - 測試存檔槽/匯出永遠排除 session 與私人設定鍵，不複製憑證類資料。 */
(function (global) {
  "use strict";

  var KEYS = {
    save: "astra-ink-share-save-v1",
    unified: "astra-story-progress-v2",
    legacyNew: "astra-storynew-progress-v1",
    legacyOld: "astra-first-orbit-v1",
    core: "astra-core-v2",
    batch3: "astra-batch3-v1",
    events: "astra-events-v1",
    pendingEvents: "astra-pending-shared-events-v1",
    cloudSession: "astra-cloud-session-v1",
    producerFlag: "astra-producer",
    backup: "astra-producer-backup-v1",
    audit: "astra-producer-audit-v1",
    slots: "astra-producer-slots-v1",
    mark: "astra-producer-test-mark-v1",
    testPreset: "astra-producer-test-preset-v1"
  };
  /* 永不進測試槽/匯出/匯入的鍵（憑證與私人設定） */
  var EXCLUDED = {};
  ["astra-cloud-session-v1", "astra-private-config-v1",
   "astra-producer-slots-v1", "astra-producer-backup-v1",
   "astra-producer-audit-v1",
   "astra-producer-test-preset-v1"].forEach(function (k) { EXCLUDED[k] = 1; });

  var CHAPTERS = ["ch00", "ch01", "ch02", "ch03", "ch04", "ch05", "ch06",
    "ch07", "ch08", "ch09", "ch10", "ch11", "ch12"];
  var SEC2UID = {};
  CHAPTERS.forEach(function (sec, i) {
    SEC2UID[sec] = i === 0 ? "fo2.prologue" : "fo2.ch" + i;
  });
  var SIDES = ["side.growth01", "side.growth02", "side.growth03", "side.growth04",
    "side.duo01", "side.duo02", "side.duo03", "side.duo04", "side.duo05", "side.duo06",
    "side.romance01", "side.romance02", "side.romance03", "side.romance04",
    "side.life01", "side.life02", "side.life03", "side.life04", "side.life05"];
  /* 主存檔 members 用英文 id；astra-core-v2 worldlines 用拼音 id */
  var MEMBERS = [
    { saveId: "viren", coreId: "lujin", name: "陸燼" },
    { saveId: "silas", coreId: "baiyuche", name: "白予澈" },
    { saveId: "nova", coreId: "xiayaoan", name: "夏曜安" },
    { saveId: "noir", coreId: "shenluheng", name: "沈律衡" }
  ];
  /* astra-events.js 現行活動（2026-12-18 盤點；playable 者才有章節可標） */
  var EVENTS = [
    { id: "event.vol01.before-orbit", name: "BEFORE ORBIT 星軌之前", playable: false, worldline: "common" },
    { id: "event.vol01.off-orbit-dorm", name: "OFF ORBIT 宿舍禁止事項", playable: true, worldline: "common" },
    { id: "event.vol01.summer", name: "海風與盛夏", playable: false, worldline: "common" },
    { id: "event.vol01.winter", name: "雪落之時", playable: false, worldline: "common" },
    { id: "event.vol01.off-camera", name: "鏡頭之外", playable: false, worldline: "common" },
    { id: "event.vol01.day-off", name: "今天不營業", playable: true, worldline: "common" },
    { id: "event.vol01.sports", name: "星蝕運動會", playable: false, worldline: "common" },
    { id: "event.vol01.masquerade", name: "午夜假面", playable: false, worldline: "parallel" },
    { id: "event.vol01.unsent", name: "未寄出的信", playable: true, worldline: "common" },
    { id: "event.vol01.anniversary", name: "與星同行", playable: false, worldline: "common" }
  ];

  function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function readJSON(ls, k) {
    try { return JSON.parse(ls.getItem(k) || "null"); } catch (e) { return null; }
  }
  function writeJSON(ls, k, v) {
    try { ls.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function clampInt(v, lo, hi) {
    v = Math.floor(Number(v) || 0);
    return Math.max(lo, Math.min(hi, v));
  }
  function todayTaipei(now) {
    var d = new Date((now || Date.now()) + 8 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function shiftDate(dateStr, deltaDays) {
    var t = Date.parse(dateStr + "T00:00:00Z");
    if (isNaN(t)) return dateStr;
    return new Date(t + deltaDays * 86400000).toISOString().slice(0, 10);
  }
  /* 與 astra-storynew-flow 相同的 per-player 分鍵（reader 狀態） */
  function playerKeyFor(name) {
    name = String(name || "").trim();
    if (!name) return "guest";
    var h = 0;
    for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
    return "p" + (h >>> 0).toString(36) + "-" + encodeURIComponent(name).slice(0, 24);
  }
  function memberOf(id) {
    return MEMBERS.filter(function (m) {
      return m.saveId === id || m.coreId === id;
    })[0] || null;
  }

  function isProducer(search, ls) {
    if (/[?&]producer=1/.test(String(search || ""))) return true;
    try { return ls.getItem(KEYS.producerFlag) === "1"; } catch (e) { return false; }
  }
  function hasCloudSession(ls) {
    try { return !!ls.getItem(KEYS.cloudSession); } catch (e) { return false; }
  }

  /* 修改前快照（保留最近 5 次）＋審計＋測試標記 */
  function snapshotBefore(ls, keys, label) {
    var entries = {};
    keys.forEach(function (k) {
      var v = null;
      try { v = ls.getItem(k); } catch (e) {}
      entries[k] = v == null ? null : String(v);
    });
    var list = readJSON(ls, KEYS.backup);
    if (!Array.isArray(list)) list = [];
    list.push({ at: new Date().toISOString(), label: label, entries: entries });
    writeJSON(ls, KEYS.backup, list.slice(-5));
  }
  function audit(ls, action, detail) {
    var list = readJSON(ls, KEYS.audit);
    if (!Array.isArray(list)) list = [];
    list.push({ at: new Date().toISOString(), action: action, detail: detail || "" });
    writeJSON(ls, KEYS.audit, list.slice(-200));
    writeJSON(ls, KEYS.mark, {
      marked: true, lastAction: action, at: new Date().toISOString(),
      note: "此裝置存檔曾經製作人測試工具修改（本機標記，不上傳）"
    });
  }
  function guard(ls, opts) {
    if (hasCloudSession(ls) && !(opts && opts.ackCloud)) {
      return { ok: false, error: "cloud-session",
        message: "本機有雲端登入 session：回主頁時同步可能把測試存檔上傳覆蓋雲端。" +
          "請先登出或改用測試帳號；確定要用測試帳號繼續時勾選確認。" };
    }
    return null;
  }
  function loadSave(ls) {
    var s = readJSON(ls, KEYS.save);
    return isObj(s) ? s : null;
  }
  function saveSave(ls, s) {
    s.lastSavedAt = new Date().toISOString();
    return writeJSON(ls, KEYS.save, s);
  }

  /* ---------- 跳章（story-new 統一進度＋舊鏡像鍵同步） ---------- */
  function emptyUnified() {
    return { schema: "astra-story-progress/2", version: 2,
      mainline: { engine: "story-new", chapters: {}, lastChapterUid: "", lastSectionId: "" },
      archive: { engine: "classic-first-orbit", chapters: {}, legacySongs: [], branch: {} },
      sideStories: {}, migration: null, warnings: [], updatedAt: Date.now() };
  }
  function jumpChapter(ls, targetSec, mode, opts) {
    var g = guard(ls, opts); if (g) return g;
    mode = mode || "read-up-to";
    if (mode !== "clear-all" && CHAPTERS.indexOf(targetSec) < 0)
      return { ok: false, error: "未知章節: " + targetSec };
    snapshotBefore(ls, [KEYS.unified, KEYS.legacyNew, KEYS.save], "jumpChapter:" + mode + ":" + targetSec);
    var u = readJSON(ls, KEYS.unified);
    if (!isObj(u) || !isObj(u.mainline)) u = emptyUnified();
    if (!isObj(u.mainline.chapters)) u.mainline.chapters = {};
    var ts = Date.now();
    if (mode === "clear-all") {
      u.mainline.chapters = {};
      u.mainline.lastSectionId = ""; u.mainline.lastChapterUid = "";
    } else {
      var idx = CHAPTERS.indexOf(targetSec);
      CHAPTERS.forEach(function (sec, i) {
        var uid = SEC2UID[sec];
        var shouldRead = mode === "only" ? i === idx : i <= idx;
        if (shouldRead) {
          var prev = u.mainline.chapters[uid];
          u.mainline.chapters[uid] = { state: "read",
            firstSeenAt: (prev && prev.firstSeenAt) || ts, updatedAt: ts,
            source: "producer-tools" };
        } else if (mode === "read-up-to" && i > idx) {
          delete u.mainline.chapters[uid];
        }
      });
      u.mainline.lastSectionId = targetSec;
      u.mainline.lastChapterUid = SEC2UID[targetSec];
    }
    u.updatedAt = ts;
    if (!writeJSON(ls, KEYS.unified, u))
      return { ok: false, error: "統一進度寫入失敗" };
    /* 鏡像回 story-new 舊鍵（與 astra-story-progress.mirrorLegacy 同形狀） */
    var read = CHAPTERS.filter(function (sec) {
      var c = u.mainline.chapters[SEC2UID[sec]];
      return c && c.state === "read";
    });
    writeJSON(ls, KEYS.legacyNew,
      { read: read, last: u.mainline.lastSectionId || "", updatedAt: ts });
    /* 選配：舊引擎章節指標（封存主線 story.chapter/unlocked） */
    if (opts && opts.oldEngine && mode !== "clear-all") {
      var s = loadSave(ls);
      if (s) {
        if (!isObj(s.story)) s.story = {};
        var n = CHAPTERS.indexOf(targetSec);
        s.story.chapter = Math.max(1, n);
        s.story.unlocked = Math.max(Number(s.story.unlocked) || 1, n + 1);
        s.story.step = 0;
        saveSave(ls, s);
      }
    }
    audit(ls, "jumpChapter", mode + " " + (targetSec || ""));
    return { ok: true, read: read, last: u.mainline.lastSectionId };
  }

  /* 支線已讀（reader per-player 鍵 sideRead＋統一 sideStories） */
  function setSideRead(ls, sideId, isRead, opts) {
    var g = guard(ls, opts); if (g) return g;
    if (SIDES.indexOf(sideId) < 0) return { ok: false, error: "未知支線: " + sideId };
    var s = loadSave(ls);
    var name = s && isObj(s.player) ? String(s.player.name || "") : "";
    var readerKey = "astra-storynew-reader-v1:" + playerKeyFor(name);
    snapshotBefore(ls, [readerKey, KEYS.unified], "setSideRead:" + sideId);
    var r = readJSON(ls, readerKey);
    if (!isObj(r)) r = {};
    if (!isObj(r.sideRead)) r.sideRead = {};
    if (isRead) r.sideRead[sideId] = true; else delete r.sideRead[sideId];
    r.updatedAt = Date.now();
    writeJSON(ls, readerKey, r);
    var u = readJSON(ls, KEYS.unified);
    if (isObj(u)) {
      if (!isObj(u.sideStories)) u.sideStories = {};
      if (isRead) u.sideStories[sideId] = { state: "read", updatedAt: Date.now(), source: "producer-tools" };
      else delete u.sideStories[sideId];
      u.updatedAt = Date.now();
      writeJSON(ls, KEYS.unified, u);
    }
    audit(ls, "setSideRead", sideId + "=" + !!isRead);
    return { ok: true, readerKey: readerKey };
  }

  /* ---------- 事件觸發 ---------- */
  function triggerMemory(ls, content, participants, opts) {
    var g = guard(ls, opts); if (g) return g;
    content = String(content || "").trim().slice(0, 220);
    if (!content) return { ok: false, error: "共同記憶內容不可空白" };
    snapshotBefore(ls, [KEYS.pendingEvents], "triggerMemory");
    var q = readJSON(ls, KEYS.pendingEvents);
    if (!Array.isArray(q)) q = [];
    var ev = { id: "producer-test-" + Date.now(), content: content,
      summary: content,
      participants: (participants && participants.length ? participants : ["viren", "silas", "nova", "noir"]),
      source: "producer-tools", type: "story", time: Date.now() };
    q.push(ev);
    if (!writeJSON(ls, KEYS.pendingEvents, q.slice(-60)))
      return { ok: false, error: "事件佇列寫入失敗" };
    audit(ls, "triggerMemory", ev.id);
    return { ok: true, event: ev, queued: Math.min(q.length, 60) };
  }
  function completeEvent(ls, eventId, chapterCount, opts) {
    var g = guard(ls, opts); if (g) return g;
    var ev = EVENTS.filter(function (e) { return e.id === eventId; })[0];
    if (!ev) return { ok: false, error: "未知活動: " + eventId };
    if (!ev.playable)
      return { ok: false, error: ev.name + " 尚未 playable（RESERVE/PLANNED），標記完成不會有可玩內容" };
    chapterCount = clampInt(chapterCount, 1, 99);
    snapshotBefore(ls, [KEYS.events, KEYS.batch3], "completeEvent:" + eventId);
    var st = readJSON(ls, KEYS.events);
    if (!isObj(st)) st = { done: {}, parallel: {}, archive: [] };
    if (!isObj(st.done)) st.done = {};
    if (!isObj(st.parallel)) st.parallel = {};
    if (!Array.isArray(st.archive)) st.archive = [];
    var bucket = ev.worldline === "parallel" ? st.parallel : st.done;
    var chapters = [];
    for (var i = 0; i < chapterCount; i++) chapters.push(i);
    bucket[eventId] = { chapters: chapters,
      choices: (bucket[eventId] && bucket[eventId].choices) || {} };
    if (!st.archive.some(function (a) { return a && a.eventId === eventId; }))
      st.archive.push({ eventId: eventId, name: ev.name, worldline: ev.worldline });
    writeJSON(ls, KEYS.events, st);
    var b3 = readJSON(ls, KEYS.batch3);
    if (isObj(b3)) {
      if (!isObj(b3.eventsDone)) b3.eventsDone = {};
      b3.eventsDone[eventId] = true;
      writeJSON(ls, KEYS.batch3, b3);
    }
    audit(ls, "completeEvent", eventId + " chapters=" + chapterCount);
    return { ok: true, eventId: eventId, chapters: chapterCount,
      note: "章數為手動指定；與實際 STORIES 章數不符時進度顯示可能不滿，屬測試標記" };
  }

  /* ---------- 好感調整 ---------- */
  function setAffinity(ls, memberId, value, opts) {
    var g = guard(ls, opts); if (g) return g;
    var m = memberOf(memberId);
    if (!m) return { ok: false, error: "未知成員: " + memberId };
    var s = loadSave(ls);
    if (!s) return { ok: false, error: "找不到主存檔（先進遊戲登記一次）" };
    value = clampInt(value, 0, 9999);
    snapshotBefore(ls, [KEYS.save, KEYS.core], "setAffinity:" + m.saveId);
    if (!isObj(s.members)) s.members = {};
    if (!isObj(s.members[m.saveId])) s.members[m.saveId] = {};
    var before = Number(s.members[m.saveId].affinity) || 0;
    s.members[m.saveId].affinity = value;
    if (!saveSave(ls, s)) return { ok: false, error: "主存檔寫入失敗" };
    var coreSynced = false;
    if (!opts || opts.syncCore !== false) {
      var c = readJSON(ls, KEYS.core);
      if (isObj(c) && isObj(c.worldlines) && isObj(c.worldlines[m.coreId])) {
        c.worldlines[m.coreId].affection = value;
        coreSynced = writeJSON(ls, KEYS.core, c);
      }
    }
    audit(ls, "setAffinity", m.name + " " + before + "->" + value);
    return { ok: true, member: m.name, before: before, after: value, coreSynced: coreSynced };
  }

  /* ---------- 資源調整（星墨走 ledger 留痕） ---------- */
  function setResources(ls, patch, mode, opts) {
    var g = guard(ls, opts); if (g) return g;
    var s = loadSave(ls);
    if (!s) return { ok: false, error: "找不到主存檔（先進遊戲登記一次）" };
    patch = patch || {};
    mode = mode === "add" ? "add" : "set";
    snapshotBefore(ls, [KEYS.save], "setResources:" + mode);
    if (!isObj(s.gacha)) s.gacha = {};
    var result = {};
    ["starInk", "starCoins", "shards", "pitySsr"].forEach(function (k) {
      if (patch[k] == null || patch[k] === "") return;
      var cur = Number(s.gacha[k]) || 0;
      var next = clampInt(mode === "add" ? cur + Number(patch[k]) : patch[k], 0, 99999999);
      if (k === "starInk" && next !== cur) {
        if (!Array.isArray(s.ledger)) s.ledger = [];
        var nid = Number(s.nextLedgerId) ||
          s.ledger.reduce(function (a, e) { return Math.max(a, (Number(e && e.id) || 0) + 1); }, 1);
        s.ledger.push({ id: nid, delta: next - cur, balanceAfter: next,
          source: "製作人測試工具（本機）", createdAt: new Date().toISOString() });
        s.nextLedgerId = nid + 1;
      }
      s.gacha[k] = next;
      result[k] = next;
    });
    if (patch.ap != null && patch.ap !== "") {
      s.ap = clampInt(mode === "add" ? (Number(s.ap) || 0) + Number(patch.ap) : patch.ap, 0, 99);
      result.ap = s.ap;
    }
    if (!isObj(s.members)) s.members = {};
    [["energyAll", "energy"], ["moodAll", "mood"]].forEach(function (pair) {
      if (patch[pair[0]] == null || patch[pair[0]] === "") return;
      MEMBERS.forEach(function (m) {
        if (!isObj(s.members[m.saveId])) s.members[m.saveId] = {};
        var cur = Number(s.members[m.saveId][pair[1]]) || 0;
        s.members[m.saveId][pair[1]] =
          clampInt(mode === "add" ? cur + Number(patch[pair[0]]) : patch[pair[0]], 0, 100);
      });
      result[pair[0]] = patch[pair[0]];
    });
    if (!saveSave(ls, s)) return { ok: false, error: "主存檔寫入失敗" };
    audit(ls, "setResources", mode + " " + JSON.stringify(result));
    return { ok: true, result: result };
  }

  /* ---------- 時間推進 ---------- */
  function advanceTime(ls, days, mode, opts) {
    var g = guard(ls, opts); if (g) return g;
    var s = loadSave(ls);
    if (!s) return { ok: false, error: "找不到主存檔（先進遊戲登記一次）" };
    days = clampInt(days, 1, 365);
    mode = mode === "simulate" ? "simulate" : "direct";
    var today = (opts && opts.today) || todayTaipei();
    snapshotBefore(ls, [KEYS.save], "advanceTime:" + mode + ":" + days);
    var before = Number(s.day) || 1;
    if (mode === "direct") {
      s.day = before + days;
      s.ap = 6; s.apDate = today; s.dayDate = today;
      s.gifts = { day: s.day, counts: {} };
      if (!saveSave(ls, s)) return { ok: false, error: "主存檔寫入失敗" };
      audit(ls, "advanceTime", "direct +" + days + " day " + before + "->" + s.day);
      return { ok: true, mode: mode, dayBefore: before, dayAfter: s.day,
        note: "直接推進不模擬心情漂移；行動點補滿 6、送禮計數重置" };
    }
    /* simulate：把 dayDate/apDate 倒退，下次開遊戲由 apDaily 自然跨日
       （含心情漂移與行動點補滿），day 本身不先改 */
    s.dayDate = shiftDate(today, -days);
    s.apDate = shiftDate(today, -days);
    if (!saveSave(ls, s)) return { ok: false, error: "主存檔寫入失敗" };
    audit(ls, "advanceTime", "simulate backdate " + days + "d to " + s.dayDate);
    return { ok: true, mode: mode, dayBefore: before, dayAfter: before + days,
      note: "已倒退日期；下次開主頁時遊戲會自動跨 " + days + " 天（含心情變化）" };
  }

  /* ---------- 製作人 preset 後端授權請求（本工具不發網路） ----------
     診斷（2026-12-21）：本機 romance preset 只改 localStorage，
     chat-relay 以權威進度＋好感 fail-closed 驗證，權威表無 ch12
     就把 accepted 降 none——這是正確防竄改，?producer=1／存檔
     宣稱都不是授權。合法路徑：登入製作人帳號後，由有 session 的
     製作人頁面把下方 payload 以本人 JWT 送 producer-gate
     （test_preset.set/clear），後端驗 is_producer 後寫隔離表
     producer_test_presets（有時效、稽核），不動一般進度/好感。
     本工具維持無網路隔離，只產生 payload 與本機意圖紀錄。 */
  function buildProducerPresetRequest(memberId, op, hours) {
    var m = memberOf(memberId);
    if (!m) return { ok: false, error: "未知成員: " + memberId };
    if (op !== "set" && op !== "clear")
      return { ok: false, error: "未知 preset 操作: " + op };
    var payload = { action: "test_preset." + op, character: m.coreId };
    if (op === "set") payload.hours = clampInt(hours || 24, 1, 72);
    return { ok: true, endpoint: "producer-gate", payload: payload,
      note: "須以製作人本人登入 session 送出；未送出前聊天後端仍依" +
        "一般規則把本機 accepted 降 none，屬預期行為不是故障" };
  }

  /* ---------- 結局測試預設（測試標記，非正史結局判定） ---------- */
  function endingPreset(ls, kind, memberId, opts) {
    var g = guard(ls, opts); if (g) return g;
    if (kind === "main-complete") {
      /* 最後一章由已發布清單推導，終章接入後自動跟上不寫死 */
      var lastSec = CHAPTERS[CHAPTERS.length - 1];
      var r = jumpChapter(ls, lastSec, "read-up-to", opts);
      if (!r.ok) return r;
      snapshotBefore(ls, [KEYS.save], "endingPreset:main-complete");
      var s = loadSave(ls);
      if (s) {
        if (!isObj(s.story)) s.story = {};
        s.story.completed = true;
        s.story.chapter = Math.max(Number(s.story.chapter) || 1,
          CHAPTERS.length - 1);
        s.story.unlocked = Math.max(Number(s.story.unlocked) || 1,
          CHAPTERS.length);
        s.story.step = 0;
        saveSave(ls, s);
      }
      audit(ls, "endingPreset", "main-complete");
      return { ok: true, kind: kind,
        note: "全章已讀＋舊引擎 completed；獎勵 claim 未自動發放（避免與真完成重複領取判定混淆）" };
    }
    if (kind === "romance") {
      var m = memberOf(memberId);
      if (!m) return { ok: false, error: "未知成員: " + memberId };
      var a = setAffinity(ls, m.saveId, 400, opts);
      if (!a.ok) return a;
      snapshotBefore(ls, [KEYS.core], "endingPreset:romance:" + m.coreId);
      var c = readJSON(ls, KEYS.core);
      if (!isObj(c)) return { ok: false, error: "找不到 astra-core-v2（先開一次新版核心面板）" };
      if (!isObj(c.worldlines)) c.worldlines = {};
      if (!isObj(c.worldlines[m.coreId])) c.worldlines[m.coreId] = {};
      var w = c.worldlines[m.coreId];
      w.affection = 400; w.confession = "accepted"; w.stage = "lover";
      w.anniversary = (opts && opts.today) || todayTaipei();
      c.currentWorldline = m.coreId;
      writeJSON(ls, KEYS.core, c);
      /* 本機意圖紀錄（排除於槽位/匯出，不同步雲端、不構成授權） */
      var intent = readJSON(ls, KEYS.testPreset);
      if (!isObj(intent)) intent = {};
      intent[m.coreId] = { preset: "romance_accepted",
        at: new Date().toISOString(), backendActivated: false };
      writeJSON(ls, KEYS.testPreset, intent);
      audit(ls, "endingPreset", "romance " + m.name);
      var req = buildProducerPresetRequest(m.coreId, "set",
        opts && opts.presetHours);
      return { ok: true, kind: kind, member: m.name,
        backend: req,
        note: "好感 400＋core 告白 accepted/lover（本機畫面測試）；" +
          "聊天後端須另經 producer-gate test_preset.set 授權，" +
          "未授權時 accepted 被降 none 為預期防竄改行為" };
    }
    if (kind === "reset") {
      snapshotBefore(ls, [KEYS.save], "endingPreset:reset");
      var s2 = loadSave(ls);
      if (s2 && isObj(s2.story)) { s2.story.completed = false; saveSave(ls, s2); }
      audit(ls, "endingPreset", "reset completed=false");
      return { ok: true, kind: kind, note: "僅取消 completed；章節已讀不動，要清章節用跳章 clear-all" };
    }
    return { ok: false, error: "未知結局預設: " + kind };
  }

  /* ---------- 測試存檔管理（槽位/匯出/匯入/還原） ---------- */
  function collectKeys(ls) {
    var out = {};
    for (var i = 0; i < ls.length; i++) {
      var k = ls.key(i);
      if (!k || k.indexOf("astra-") !== 0 || EXCLUDED[k]) continue;
      try { out[k] = ls.getItem(k); } catch (e) {}
    }
    return out;
  }
  function loadSlots(ls) {
    var s = readJSON(ls, KEYS.slots);
    return isObj(s) ? s : {};
  }
  function saveSlot(ls, name, opts) {
    var g = guard(ls, opts); if (g) return g;
    name = String(name || "").trim().slice(0, 40);
    if (!name) return { ok: false, error: "槽位名稱不可空白" };
    var slots = loadSlots(ls);
    slots[name] = { at: new Date().toISOString(), entries: collectKeys(ls) };
    if (!writeJSON(ls, KEYS.slots, slots))
      return { ok: false, error: "槽位寫入失敗（localStorage 可能已滿）" };
    audit(ls, "saveSlot", name);
    return { ok: true, name: name, keys: Object.keys(slots[name].entries).length };
  }
  function applyEntries(ls, entries, label) {
    var keys = Object.keys(entries).filter(function (k) { return !EXCLUDED[k]; });
    snapshotBefore(ls, keys, label);
    keys.forEach(function (k) {
      if (entries[k] == null) ls.removeItem(k);
      else ls.setItem(k, String(entries[k]));
    });
    /* 養成 owner 登記簿（astra-owner-isolation）：槽位/匯入若含
       登記簿已隨 entries 還原；舊槽位沒有登記簿時移除現有登記簿，
       讓還原那位玩家在下次載入接續作用中養成鍵，不被誤封存給別人 */
    if (!("astra-raising-owner-v1" in entries)) {
      try { ls.removeItem("astra-raising-owner-v1"); } catch (e) {}
    }
    return keys;
  }
  function restoreSlot(ls, name, opts) {
    var g = guard(ls, opts); if (g) return g;
    var slots = loadSlots(ls);
    if (!slots[name]) return { ok: false, error: "找不到槽位: " + name };
    var keys = applyEntries(ls, slots[name].entries, "restoreSlot:" + name);
    audit(ls, "restoreSlot", name);
    return { ok: true, name: name, keys: keys.length,
      note: "槽位外的 astra- 鍵未刪除；還原前狀態可用「還原上一步」退回" };
  }
  function deleteSlot(ls, name, opts) {
    var g = guard(ls, opts); if (g) return g;
    var slots = loadSlots(ls);
    if (!slots[name]) return { ok: false, error: "找不到槽位: " + name };
    delete slots[name];
    writeJSON(ls, KEYS.slots, slots);
    audit(ls, "deleteSlot", name);
    return { ok: true, name: name };
  }
  function exportAll(ls) {
    return { schema: "astra-producer-test-export/1",
      exportedAt: new Date().toISOString(), entries: collectKeys(ls) };
  }
  function importAll(ls, data, opts) {
    var g = guard(ls, opts); if (g) return g;
    if (!isObj(data) || data.schema !== "astra-producer-test-export/1" ||
        !isObj(data.entries))
      return { ok: false, error: "匯入格式不符（需 astra-producer-test-export/1）" };
    var skipped = Object.keys(data.entries).filter(function (k) {
      return EXCLUDED[k] || k.indexOf("astra-") !== 0;
    });
    var entries = {};
    Object.keys(data.entries).forEach(function (k) {
      if (!EXCLUDED[k] && k.indexOf("astra-") === 0) entries[k] = data.entries[k];
    });
    var keys = applyEntries(ls, entries, "importAll");
    audit(ls, "importAll", keys.length + " keys, skipped " + skipped.length);
    return { ok: true, keys: keys.length, skipped: skipped };
  }
  function undoLast(ls, opts) {
    var g = guard(ls, opts); if (g) return g;
    var list = readJSON(ls, KEYS.backup);
    if (!Array.isArray(list) || !list.length)
      return { ok: false, error: "沒有可還原的快照" };
    var last = list[list.length - 1];
    Object.keys(last.entries).forEach(function (k) {
      if (last.entries[k] == null) ls.removeItem(k);
      else ls.setItem(k, String(last.entries[k]));
    });
    writeJSON(ls, KEYS.backup, list.slice(0, -1));
    audit(ls, "undoLast", last.label);
    return { ok: true, label: last.label, at: last.at };
  }
  function clearMark(ls, opts) {
    var g = guard(ls, opts); if (g) return g;
    try { ls.removeItem(KEYS.mark); } catch (e) {}
    return { ok: true, note: "已清除本機測試標記（審計紀錄保留）" };
  }

  /* ---------- 唯讀摘要（UI 顯示） ---------- */
  function summary(ls) {
    var s = loadSave(ls);
    var u = readJSON(ls, KEYS.unified);
    var read = [];
    if (isObj(u) && isObj(u.mainline) && isObj(u.mainline.chapters)) {
      read = CHAPTERS.filter(function (sec) {
        var c = u.mainline.chapters[SEC2UID[sec]];
        return c && c.state === "read";
      });
    }
    var slots = loadSlots(ls);
    var backups = readJSON(ls, KEYS.backup);
    return {
      hasSave: !!s,
      playerName: s && isObj(s.player) ? String(s.player.name || "") : "",
      day: s ? Number(s.day) || 1 : null,
      ap: s ? Number(s.ap) || 0 : null,
      starInk: s && isObj(s.gacha) ? Number(s.gacha.starInk) || 0 : null,
      storyCompleted: !!(s && isObj(s.story) && s.story.completed),
      affinity: MEMBERS.map(function (m) {
        return { name: m.name, saveId: m.saveId,
          value: s && isObj(s.members) && isObj(s.members[m.saveId])
            ? Number(s.members[m.saveId].affinity) || 0 : null };
      }),
      chaptersRead: read,
      lastChapter: isObj(u) && isObj(u.mainline) ? u.mainline.lastSectionId || "" : "",
      cloudSession: hasCloudSession(ls),
      marked: !!readJSON(ls, KEYS.mark),
      slots: Object.keys(slots).map(function (n) {
        return { name: n, at: slots[n].at,
          keys: Object.keys(slots[n].entries || {}).length };
      }),
      backupCount: Array.isArray(backups) ? backups.length : 0,
      lastBackup: Array.isArray(backups) && backups.length
        ? backups[backups.length - 1].label : ""
    };
  }

  var api = { KEYS: KEYS, EXCLUDED: EXCLUDED, CHAPTERS: CHAPTERS,
    SEC2UID: SEC2UID, SIDES: SIDES, MEMBERS: MEMBERS, EVENTS: EVENTS,
    isProducer: isProducer, hasCloudSession: hasCloudSession,
    playerKeyFor: playerKeyFor, todayTaipei: todayTaipei,
    jumpChapter: jumpChapter, setSideRead: setSideRead,
    triggerMemory: triggerMemory, completeEvent: completeEvent,
    setAffinity: setAffinity, setResources: setResources,
    advanceTime: advanceTime, endingPreset: endingPreset,
    buildProducerPresetRequest: buildProducerPresetRequest,
    saveSlot: saveSlot, restoreSlot: restoreSlot, deleteSlot: deleteSlot,
    exportAll: exportAll, importAll: importAll, undoLast: undoLast,
    clearMark: clearMark, summary: summary };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.AstraProducerTools = api;
})(typeof window !== "undefined" ? window : globalThis);
