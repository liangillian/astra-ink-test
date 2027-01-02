/* ASTRA:INK story-gate 前端逐章 fetch client
   旗標口徑（2026-12-28 backend-ad 修正，見 deploy/FLAGS-20261228.md）：
   stripped shell 內 window.__ASTRA_STORY_GATE__ 已寫 enabled:true，
   url/key 為打包期 placeholder，候選打包時注入公開 URL/publishable
   key 並 rehash（candidate-ac zip 內已注入）；work 原始 shell 未注入、
   線上舊版仍是全文頁，Edge/schema 未部署前不得宣稱防劇透成立。
   cfg.url 為 Supabase base URL，程式接 /functions/v1/story-gate。
   啟用後 fail-closed：讀不到/未授權一律不回正文，
   不退回任何本機全文（本機不應再有全文）。
   玩家文案不含內部用語；錯誤碼只進 console。 */
(function (global) {
'use strict';

var CACHE_PREFIX = 'astra-story-gate-cache-v1:';
var MSG_LOCKED = '這一章還沒展開，讀完前面的章節後再回來。';
var MSG_AUTH = '登入狀態過期了，重新登入後就能繼續讀。';
var MSG_RETRY = '連線還不穩定，稍後再試一次。';
var MSG_UNAVAILABLE = '這一章現在還讀不到，稍後再試一次。';

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/* 失敗分類：locked/auth 不重試；retryable 可由玩家手動再試；
   unavailable（404 未部署/格式異常）fail-closed 不回正文。 */
function classifyStatus(status) {
  if (status === 401) return 'auth';
  if (status === 403) return 'locked';
  if (status === 404) return 'unavailable';
  if (status === 429 || status >= 500) return 'retryable';
  return 'unavailable';
}
function messageFor(kind) {
  return kind === 'locked' ? MSG_LOCKED
    : kind === 'auth' ? MSG_AUTH
    : kind === 'retryable' ? MSG_RETRY : MSG_UNAVAILABLE;
}

function createClient(opts) {
  opts = opts || {};
  var fetchFn = opts.fetchFn ||
    (typeof fetch !== 'undefined' ? fetch : null);
  var endpoint = String(opts.endpoint || '').replace(/\/+$/, '');
  var apikey = opts.apikey || '';
  var getSession = opts.getSession || function () { return null; };
  var storage = opts.storage ||
    (typeof localStorage !== 'undefined' ? localStorage : null);
  var owner = opts.owner || 'guest';
  var log = opts.log || function () {};
  /* session RPC base（begin_chapter/advance_nodes/
     complete_chapter_session）：與 story-gate 同一 Supabase 專案 */
  var rpcBase = String(opts.rpcBase || '').replace(/\/+$/, '');

  function cacheKey(id) { return CACHE_PREFIX + owner + ':' + id; }
  function readCache(id) {
    if (!storage) return null;
    try {
      var v = JSON.parse(storage.getItem(cacheKey(id)) || 'null');
      /* 只認自己寫的已解鎖快取；形狀不符視為無快取 */
      if (isObj(v) && v.chapterId === id && isObj(v.body)) return v;
    } catch (e) {}
    return null;
  }
  function writeCache(ch) {
    if (!storage || !isObj(ch) || !ch.chapter_id || !isObj(ch.body))
      return;
    /* 分段剝除版不快取：後段解鎖後須重新 fetch 全文，
       快取前段版會讓玩家永遠讀不到後段 */
    if (ch.body.segmentStripped) return;
    try {
      storage.setItem(cacheKey(ch.chapter_id), JSON.stringify({
        chapterId: ch.chapter_id, title: ch.title || null,
        body: ch.body, version: ch.version || 1, at: Date.now() }));
    } catch (e) {}
  }
  /* 快取修剪（2026-12-22 B線）：list 回來後，刪除已鎖定或版本
     不符的本機快取，避免進度重置/章節改版後舊正文殘留在裝置上
     被離線讀出。只動自己 owner 命名空間。 */
  function pruneCache(chapters) {
    if (!storage || !Array.isArray(chapters)) return 0;
    var drop = [];
    chapters.forEach(function (c) {
      var hit = readCache(c.chapterId);
      if (!hit) return;
      if (!c.unlocked ||
          (c.version && hit.version && c.version !== hit.version))
        drop.push(cacheKey(c.chapterId));
    });
    drop.forEach(function (k) {
      try { storage.removeItem(k); } catch (e) {} });
    return drop.length;
  }
  function clearCache() {
    if (!storage) return;
    try {
      var drop = [];
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (k && k.indexOf(CACHE_PREFIX + owner + ':') === 0)
          drop.push(k);
      }
      drop.forEach(function (k) { storage.removeItem(k); });
    } catch (e) {}
  }

  function call(payload) {
    var session = getSession();
    if (!session || !session.access_token)
      return Promise.resolve({ ok: false, kind: 'auth',
        message: MSG_AUTH });
    if (!fetchFn || !endpoint)
      return Promise.resolve({ ok: false, kind: 'unavailable',
        message: MSG_UNAVAILABLE });
    return fetchFn(endpoint, {
      method: 'POST',
      headers: { 'apikey': apikey,
        'Authorization': 'Bearer ' + session.access_token,
        'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) {
        var kind = classifyStatus(r.status);
        log('story-gate', payload.action, r.status, kind);
        return { ok: false, kind: kind, status: r.status,
          message: messageFor(kind) };
      }
      return r.json().then(function (j) {
        return { ok: true, data: j };
      }).catch(function () {
        return { ok: false, kind: 'unavailable',
          message: MSG_UNAVAILABLE };
      });
    }).catch(function (err) {
      log('story-gate network', err && err.message);
      return { ok: false, kind: 'retryable', message: MSG_RETRY };
    });
  }

  /* 目錄：未解鎖章 title=null（後端不下發），前端只顯示章序。 */
  function list() {
    return call({ action: 'list' }).then(function (r) {
      if (!r.ok) return r;
      var rows = r.data && r.data.chapters;
      if (!Array.isArray(rows))
        return { ok: false, kind: 'unavailable',
          message: MSG_UNAVAILABLE };
      var chapters = rows.map(function (c) {
        return { chapterId: c.chapterId, ord: c.ord, kind: c.kind,
          unlocked: !!c.unlocked, read: !!c.read,
          version: c.version || null,
          title: c.unlocked ? (c.title || null) : null };
      });
      pruneCache(chapters);
      return { ok: true, chapters: chapters };
    });
  }

  /* 逐章讀取：先查已解鎖快取（離線續讀已讀章），未命中才 fetch。
     403 不寫快取、不回標題/正文；快取版本與後端不一致時以
     list 的 version 為準由呼叫端 clearCache（見 resume）。 */
  function get(chapterId, opts2) {
    opts2 = opts2 || {};
    if (!chapterId || typeof chapterId !== 'string')
      return Promise.resolve({ ok: false, kind: 'unavailable',
        message: MSG_UNAVAILABLE });
    if (!opts2.fresh) {
      var hit = readCache(chapterId);
      if (hit && hit.body && hit.body.segmentStripped) hit = null;
      if (hit) return Promise.resolve({ ok: true, fromCache: true,
        chapter: { chapterId: hit.chapterId, title: hit.title,
          body: hit.body, version: hit.version } });
    }
    return call({ action: 'get', chapterId: chapterId })
      .then(function (r) {
        if (!r.ok) return r;
        var ch = r.data && r.data.chapter;
        if (!isObj(ch) || ch.chapter_id !== chapterId ||
            !isObj(ch.body))
          return { ok: false, kind: 'unavailable',
            message: MSG_UNAVAILABLE };
        writeCache(ch);
        return { ok: true, fromCache: false,
          chapter: { chapterId: ch.chapter_id,
            title: ch.title || null, body: ch.body,
            version: ch.version || 1 } };
      });
  }

  /* 續讀判定（純函式）：hash 指定章已解鎖→該章；鎖定/不存在→
     下一章未讀且已解鎖；全讀完→最後已讀。永不回鎖定章。 */
  function resumeTarget(chapters, hashId) {
    var rows = Array.isArray(chapters) ? chapters : [];
    var byId = {};
    rows.forEach(function (c) { byId[c.chapterId] = c; });
    if (hashId && byId[hashId] && byId[hashId].unlocked)
      return { chapterId: hashId, reason: 'hash' };
    var next = rows.filter(function (c) {
      return c.kind === 'main' && c.unlocked && !c.read;
    })[0];
    if (next) return { chapterId: next.chapterId,
      reason: hashId ? 'locked-fallback' : 'next-unread' };
    var read = rows.filter(function (c) { return c.read; });
    if (read.length) return { chapterId: read[read.length - 1].chapterId,
      reason: 'last-read' };
    var first = rows.filter(function (c) { return c.unlocked; })[0];
    return first ? { chapterId: first.chapterId, reason: 'first' }
      : { chapterId: null, reason: 'none' };
  }

  /* ---- 章節完成權威同步（2026-12-22 A 線 K1 整合） ----
     gate 模式下完成章節須寫 player_story_progress，下一章才解鎖、
     完成獎勵 claim 資格才成立。走既有 session RPC：begin_chapter
     → advance_nodes（批次、整批原子）→ complete_chapter_session
     （event UUID 冪等，呼叫端持久化同一 UUID 重試不重複完成）。
     分段未全解鎖（session=null）不嘗試完成整篇。 */
  function rpc(fn, params) {
    var session = getSession();
    if (!session || !session.access_token)
      return Promise.resolve({ ok: false, kind: 'auth',
        message: MSG_AUTH });
    if (!fetchFn || !rpcBase)
      return Promise.resolve({ ok: false, kind: 'unavailable',
        message: MSG_UNAVAILABLE });
    return fetchFn(rpcBase + '/' + fn, {
      method: 'POST',
      headers: { 'apikey': apikey,
        'Authorization': 'Bearer ' + session.access_token,
        'Content-Type': 'application/json' },
      body: JSON.stringify(params || {})
    }).then(function (r) {
      return r.json().catch(function () { return null; })
        .then(function (j) {
          if (r.ok) return { ok: true, data: j };
          var kind = classifyStatus(r.status);
          log('story-gate rpc', fn, r.status, kind);
          return { ok: false, kind: kind, status: r.status,
            code: (j && j.message) || null,
            message: messageFor(kind) };
        });
    }).catch(function (err) {
      log('story-gate rpc network', fn, err && err.message);
      return { ok: false, kind: 'retryable', message: MSG_RETRY };
    });
  }

  /* 走法（純函式）：必經節點依序、optional（未選分支/選項顯示）
     跳過、錨點帶玩家已選 key。缺選項回 missing，不猜。 */
  function walkPlan(sessionPlan, choices) {
    if (!isObj(sessionPlan) || !Array.isArray(sessionPlan.nodeIds))
      return { ok: false, kind: 'segment' };
    var optional = {};
    (sessionPlan.optionalNodeIds || []).forEach(function (id) {
      optional[id] = true; });
    var anchors = isObj(sessionPlan.anchors) ? sessionPlan.anchors : {};
    var steps = [];
    for (var i = 0; i < sessionPlan.nodeIds.length; i++) {
      var node = sessionPlan.nodeIds[i];
      if (optional[node]) continue;
      var gid = anchors[node];
      if (gid) {
        var c = choices && choices[gid];
        if (!c || !c.key) return { ok: false, kind: 'choice',
          missing: gid };
        steps.push({ node: node, choice: c.key });
      } else steps.push({ node: node, choice: null });
    }
    return { ok: true, steps: steps };
  }

  function syncChapter(chapterId, body, choices, eventId) {
    var plan = walkPlan(body && body.session, choices);
    if (!plan.ok) return Promise.resolve(plan);
    if (!eventId) return Promise.resolve({ ok: false,
      kind: 'unavailable', message: MSG_UNAVAILABLE });
    return rpc('begin_chapter', { p_chapter: chapterId })
      .then(function (r) {
        if (!r.ok) return r;
        var sid = r.data;
        if (!sid || typeof sid !== 'string')
          return { ok: false, kind: 'unavailable',
            message: MSG_UNAVAILABLE };
        return rpc('advance_nodes',
          { p_session: sid, p_steps: plan.steps })
          .then(function (r2) {
            if (!r2.ok) return r2;
            return rpc('complete_chapter_session',
              { p_session: sid, p_event: eventId })
              .then(function (r3) {
                if (!r3.ok) return r3;
                var row = Array.isArray(r3.data) ? r3.data[0] : r3.data;
                return { ok: true, chapterId: chapterId,
                  already: !!(row && row.o_already) };
              });
          });
      });
  }

  /* 進度同步迴圈：本機已完成但後端未記錄者（新完成/遷移後
     後端落後）依序補寫。每完成一章下一章才解鎖，故每輪重查
     list 再 get 正文與 session 走法；任一失敗即停（不跳章），
     下次進閱讀頁以同一 event UUID 重試。已在後端者跳過。
     opts: {completedIds, choices, eventIdFor(id), onBody(id,body)} */
  function syncProgress(opts) {
    opts = opts || {};
    var completed = (opts.completedIds || []).slice();
    var synced = [], skipped = [];
    function round() {
      return list().then(function (r) {
        if (!r.ok) return { ok: false, kind: r.kind,
          message: r.message, synced: synced };
        var byId = {};
        r.chapters.forEach(function (c) { byId[c.chapterId] = c; });
        var next = null;
        for (var i = 0; i < completed.length; i++) {
          var c = byId[completed[i]];
          if (c && !c.read && skipped.indexOf(c.chapterId) < 0)
            { next = c; break; }
        }
        if (!next) return { ok: true, synced: synced, skipped: skipped,
          chapters: r.chapters };
        if (!next.unlocked)
          return { ok: false, kind: 'locked', chapterId: next.chapterId,
            message: MSG_LOCKED, synced: synced };
        return get(next.chapterId, { fresh: true })
          .then(function (g) {
            if (!g.ok) return { ok: false, kind: g.kind,
              chapterId: next.chapterId, message: g.message,
              synced: synced };
            if (opts.onBody) opts.onBody(next.chapterId, g.chapter.body);
            return syncChapter(next.chapterId, g.chapter.body,
              opts.choices || {}, opts.eventIdFor(next.chapterId))
              .then(function (s) {
                /* 分段未全解鎖（session 不下發）：整篇完成同步
                   先跳過不阻塞後續章節，後段解鎖後下次再同步 */
                if (!s.ok && s.kind === 'segment') {
                  skipped.push(next.chapterId);
                  return round();
                }
                if (!s.ok) return { ok: false, kind: s.kind,
                  chapterId: next.chapterId,
                  message: s.message || MSG_RETRY, synced: synced };
                synced.push(next.chapterId);
                return round();
              });
          });
      });
    }
    return round();
  }

  return { list: list, get: get, resumeTarget: resumeTarget,
    clearCache: clearCache, pruneCache: pruneCache,
    rpc: rpc, walkPlan: walkPlan, syncChapter: syncChapter,
    syncProgress: syncProgress,
    _readCache: readCache };
}

/* 瀏覽器 bootstrap：預設停用。部署同批由後台注入設定才啟用；
   啟用前不攔截現行閱讀、不發任何請求。 */
function bootstrap() {
  var cfg = global.__ASTRA_STORY_GATE__;
  if (!isObj(cfg) || cfg.enabled !== true) {
    global.AstraStoryGate = { enabled: false };
    return global.AstraStoryGate;
  }
  var storage = global.localStorage;
  function readSession() {
    try {
      var v = JSON.parse(
        storage.getItem('astra-cloud-session-v1') || 'null');
      var s = v && (v.currentSession || v);
      if (s && s.access_token)
        return { access_token: s.access_token, user: s.user || null };
    } catch (e) {}
    return null;
  }
  var session = readSession();
  var client = createClient({
    endpoint: String(cfg.url || '').replace(/\/+$/, '') +
      '/functions/v1/story-gate',
    rpcBase: String(cfg.url || '').replace(/\/+$/, '') +
      '/rest/v1/rpc',
    apikey: cfg.key || (session && session.access_token) || '',
    getSession: readSession,
    storage: storage,
    owner: (session && session.user && session.user.id) || 'guest',
    log: function () {
      if (global.console && console.info)
        console.info.apply(console, ['[astra-story-gate]'].concat(
          Array.prototype.slice.call(arguments)));
    }
  });
  client.enabled = true;
  global.AstraStoryGate = client;
  return client;
}

var api = { createClient: createClient, classifyStatus: classifyStatus,
  messageFor: messageFor, bootstrap: bootstrap,
  MSG_LOCKED: MSG_LOCKED, MSG_AUTH: MSG_AUTH, MSG_RETRY: MSG_RETRY,
  MSG_UNAVAILABLE: MSG_UNAVAILABLE };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraStoryGateApi = api;
if (typeof document !== 'undefined' && global.localStorage) {
  try { bootstrap(); } catch (e) {
    if (global.console) console.info('[astra-story-gate] bootstrap', e);
  }
}
})(typeof window !== 'undefined' ? window : globalThis);
