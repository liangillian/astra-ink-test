/* ASTRA:INK K5 前端權威接線（2026-12-21 本機施工；2026-12-22 已掛入
   index/story-new，經 astra-authority-gate.js 閘門，未部署）
   原則：
   - 伺服器旗標（authority_status）是唯一切換依據；本機旗標只做快取。
   - 一旦遷移完成永不回 legacy 路徑：伺服器停用時進入 paused（排隊等
     恢復），避免新舊來源同時生效造成雙扣/雙領/不同步。
   - 每筆操作先把 event UUID 寫進持久 outbox 才送出；逾時/斷網/重登/
     跨裝置都用同一 UUID 重送，伺服器冪等回 already，不重扣不重領。
   - 金額/機率/好感值不由前端傳入（RPC 介面無此參數）。
   - 舊 gift 好感停用：前端直接擋下不排隊，後端目錄亦停用。
   掛入：index.html / story-new.html 載入本檔 + astra-card-registry.js +
   astra-authority-gate.js，gate 注入 url/key/session/uploadSave 並閘門
   舊路徑。旗標未開（authority_config.enabled=false）時不送任何權威寫入，
   舊路徑照常；已遷移者旗標關閉時 paused，永不回 legacy。 */
(function (global) {
'use strict';

var STATE_KEY = 'astra-authority-v1'; /* astra-* 隨雲端存檔同步，跨裝置接續 outbox */
var MEMBER_MAP = { viren: 'lujin', silas: 'baiyuche',
                   nova: 'xiayaoan', noir: 'shenluheng' };
var BUSINESS_ERRORS = ['insufficient_balance', 'claim_limit',
  'reward_unavailable', 'requirements_not_met', 'pool_unavailable',
  'pool_empty', 'action_unavailable', 'daily_cap', 'unknown_member',
  'exchange_unavailable', 'insufficient_duplicates', 'unknown_card',
  'ambiguous_card_rarity', 'bad_count', 'event_reuse_mismatch',
  'legacy_save_not_found', 'legacy_balance_out_of_range',
  'already_owned', 'shop_closed', 'item_unavailable', 'shard_cap',
  'amount_too_small', 'unknown_milestone', 'unknown_claim',
  'unlock_not_maxed', 'unknown_game', 'unknown_quest',
  'mission_unavailable', 'bad_amount', 'bad_request',
  'unknown_operation', 'exchange_unavailable'];

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function defaultUuid() {
  if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function createClient(opts) {
  opts = opts || {};
  var storage = opts.storage || global.localStorage;
  var fetchFn = opts.fetchFn || (global.fetch && global.fetch.bind(global));
  var config = opts.config || {}; /* {url, key} publishable 設定，外部注入 */
  var getSession = opts.getSession || function () { return null; };
  var refreshSession = opts.refreshSession || function () { return Promise.resolve(null); };
  var uploadSave = opts.uploadSave || function () { return Promise.resolve(); };
  var uuid = opts.uuid || defaultUuid;
  var owner = opts.owner || 'guest';
  var timeoutMs = opts.timeoutMs || 15000;

  function load() {
    try {
      var s = JSON.parse(storage.getItem(STATE_KEY) || 'null');
      if (isObj(s) && s.owner === owner) return s;
    } catch (e) {}
    return { owner: owner, mode: 'legacy', migrated: false,
             migrationEvent: null, outbox: [], mirror: {}, lastSyncAt: 0 };
  }
  function save(s) {
    try { storage.setItem(STATE_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  var state = load();

  function rpc(fn, params) {
    var session = getSession();
    if (!session || !session.access_token)
      return Promise.reject({ code: 'unauthenticated' });
    var call = fetchFn(config.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'apikey': config.key, 'Content-Type': 'application/json',
                 'Authorization': 'Bearer ' + session.access_token },
      body: JSON.stringify(params || {})
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (r.ok) return j;
        var msg = (j && (j.message || j.msg || j.error)) || ('HTTP ' + r.status);
        throw { code: msg, status: r.status };
      });
    });
    /* 逾時視為「結果未知」：不刪 outbox，之後同 UUID 重送對帳 */
    return Promise.race([call, new Promise(function (_, rej) {
      setTimeout(function () { rej({ code: 'timeout_unknown' }); }, timeoutMs);
    })]);
  }
  function rpcWithRefresh(fn, params) {
    return rpc(fn, params).catch(function (e) {
      if (e && (e.status === 401 || e.code === 'unauthenticated'))
        return refreshSession().then(function (s) {
          if (!s) throw e;
          return rpc(fn, params); /* 同一 event UUID，不產生新操作 */
        });
      throw e;
    });
  }

  /* 切換判定：只信伺服器。回傳 mode: legacy | authority | paused */
  function refreshStatus() {
    return rpcWithRefresh('authority_status', {}).then(function (st) {
      if (st && st.migrated) state.migrated = true;
      if (state.migrated)
        state.mode = st && st.enabled ? 'authority' : 'paused';
      else
        state.mode = st && st.enabled ? 'authority' : 'legacy';
      save(state);
      return { mode: state.mode, migrated: state.migrated,
               enabled: !!(st && st.enabled) };
    });
  }

  /* 遷移：先上傳雲端存檔（快照最新）→ migrate_legacy（event 先持久化） */
  function ensureMigrated() {
    if (state.migrated) return Promise.resolve({ already: true });
    if (!state.migrationEvent) { state.migrationEvent = uuid(); save(state); }
    return uploadSave().then(function () {
      return rpcWithRefresh('migrate_legacy',
        { p_event: state.migrationEvent });
    }).then(function (r) {
      state.migrated = true; state.mode = 'authority'; save(state);
      return syncMirror().then(function () { return r; });
    });
  }

  function syncMirror() {
    return rpcWithRefresh('my_wallet', {}).then(function (rows) {
      var m = {};
      (rows || []).forEach(function (r) { m[r.currency] = Number(r.balance) || 0; });
      /* 卡片鏡像（player_cards 本人可讀）：顯示用，伺服器仍為權威；
         讀不到不擋錢包同步，保留舊鏡像。 */
      var prevCards = state.mirror && state.mirror.cards;
      if (prevCards) m.cards = prevCards;
      state.mirror = m; state.lastSyncAt = Date.now(); save(state);
      return syncCards().then(function () { return state.mirror; });
    });
  }
  function syncCards() {
    var session = getSession();
    if (!session || !session.access_token || !config.url)
      return Promise.resolve(null);
    return Promise.resolve().then(function () {
      return fetchFn(config.url +
        '/rest/v1/player_cards?select=card_id,copies,unlock_level', {
      method: 'GET',
      headers: { 'apikey': config.key,
                 'Authorization': 'Bearer ' + session.access_token }
    }).then(function (r) {
      if (!r.ok) return null;
      return r.text().then(function (t) {
        var rows = null; try { rows = JSON.parse(t); } catch (e) {}
        if (!Array.isArray(rows)) return null;
        var cards = {}; var unlocks = {};
        rows.forEach(function (r) {
          if (r && r.card_id) {
            cards[r.card_id] = Number(r.copies) || 0;
            unlocks[r.card_id] = Number(r.unlock_level) || 0;
          }
        });
        state.mirror = state.mirror || {};
        state.mirror.cards = cards; state.mirror.unlocks = unlocks;
        save(state);
        return cards;
      });
      });
    }).catch(function () { return null; });
  }

  var RPC_FOR = {
    claim_reward: function (p, ev) { return { p_reward_id: p.rewardId, p_event: ev }; },
    draw_gacha: function (p, ev) { return { p_pool: p.pool, p_count: p.count, p_event: ev }; },
    apply_affinity: function (p, ev) {
      return { p_member: MEMBER_MAP[p.member] || p.member,
               p_action: p.action, p_event: ev }; },
    convert_duplicate_to_shards: function (p, ev) {
      return { p_card: p.cardId, p_count: p.count, p_event: ev }; },
    exchange_shards_for_card: function (p, ev) {
      return { p_card: p.cardId, p_event: ev }; },
    economy_operation: function (p, ev) {
      return { p_kind: p.opKind, p_params: p.params || {}, p_event: ev }; }
  };

  /* 排入 outbox（先持久化 event UUID）並嘗試送出。
     legacy/paused 時只排隊不送出，絕不改走舊路徑。 */
  function enqueue(kind, params) {
    if (kind === 'apply_affinity' && params && params.action === 'gift')
      return Promise.resolve({ ok: false, error: 'gift_disabled' });
    var op = { eventId: uuid(), kind: kind, params: params || {},
               attempts: 0, createdAt: Date.now() };
    state.outbox.push(op); save(state);
    return flush().then(function () {
      var left = state.outbox.filter(function (o) {
        return o.eventId === op.eventId; })[0];
      if (!left) return op.result || { ok: true };
      return { ok: false, pending: true, eventId: op.eventId,
               error: left.lastError || 'pending' };
    });
  }

  var flushing = null;
  function flush() {
    if (flushing) return flushing;
    if (state.mode !== 'authority') return Promise.resolve({ sent: 0 });
    var sent = 0;
    function next() {
      var op = state.outbox[0];
      if (!op) return { sent: sent };
      if (!state.migrated)
        return ensureMigrated().then(next);
      op.attempts++; save(state);
      return rpcWithRefresh(op.kind, RPC_FOR[op.kind](op.params, op.eventId))
        .then(function (r) {
          op.result = r;
          state.outbox.shift(); sent++; save(state);
          if (r && typeof r.balance === 'number')
            state.mirror.xingmo = r.balance;
          if (r && typeof r.shard_balance === 'number')
            state.mirror.shard = r.shard_balance;
          save(state);
          return next();
        })
        .catch(function (e) {
          var code = e && e.code;
          if (code === 'migration_required') {
            state.migrated = false; save(state);
            return ensureMigrated().then(next);
          }
          if (code === 'authority_disabled') {
            /* 已遷移者停在 paused 等恢復，不回 legacy 雙領 */
            state.mode = state.migrated ? 'paused' : 'legacy';
            save(state);
            return { sent: sent, paused: true };
          }
          if (BUSINESS_ERRORS.indexOf(code) >= 0) {
            op.result = { ok: false, error: code };
            state.outbox.shift(); save(state);
            return next();
          }
          /* 斷網/逾時/5xx：結果未知，保留 op 同 UUID 之後重送 */
          op.lastError = code || 'network';
          save(state);
          return { sent: sent, pending: state.outbox.length };
        });
    }
    flushing = Promise.resolve().then(next).then(function (r) {
      flushing = null; return r;
    }, function (e) { flushing = null; throw e; });
    return flushing;
  }

  return {
    refreshStatus: refreshStatus,
    ensureMigrated: ensureMigrated,
    syncMirror: syncMirror,
    syncCards: syncCards,
    flush: flush,
    claimReward: function (rewardId) {
      return enqueue('claim_reward', { rewardId: rewardId }); },
    drawGacha: function (pool, count) {
      return enqueue('draw_gacha', { pool: pool, count: count }); },
    applyAffinity: function (member, action) {
      return enqueue('apply_affinity', { member: member, action: action }); },
    convertDuplicate: function (cardId, count) {
      return enqueue('convert_duplicate_to_shards',
        { cardId: cardId, count: count }); },
    exchangeShards: function (cardId) {
      return enqueue('exchange_shards_for_card', { cardId: cardId }); },
    /* K5 §12 未目錄化操作統一入口（12-economy-authority.sql）：
       金額/折扣/資格伺服器重算，event UUID outbox 冪等重送 */
    operation: function (opKind, params) {
      return enqueue('economy_operation',
        { opKind: opKind, params: params || {} }); },
    canUseLegacy: function () {
      return state.mode === 'legacy' && !state.migrated; },
    mode: function () { return state.mode; },
    migrated: function () { return state.migrated; },
    pendingCount: function () { return state.outbox.length; },
    mirror: function () { return Object.assign({}, state.mirror); },
    _state: function () { return state; }
  };
}

var api = { createClient: createClient, STATE_KEY: STATE_KEY,
            MEMBER_MAP: MEMBER_MAP };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraAuthority = api;
})(typeof window !== 'undefined' ? window : globalThis);
