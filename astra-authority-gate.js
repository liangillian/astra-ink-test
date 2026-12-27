/* ASTRA:INK 舊路徑閘門（2026-12-22 B 線收尾，本機，未部署）
   掛載：index.html / story-new.html 載入 astra-authority-client.js +
   astra-card-registry.js + 本檔。伺服器旗標 authority_config.enabled
   預設關閉（09/11 seed 全停用）：旗標關閉且未遷移 = legacy，舊路徑
   原樣直通、行為與掛載前一致；後端未部署（authority_status 404）
   同樣安全退回 legacy，不顯示任何錯誤給玩家。

   模式機（新舊來源不同時生效、防雙扣雙領）：
   - legacy：未遷移 + 旗標關。舊路徑直通，權威寫入不送。
   - authority：旗標開。已目錄化的經濟操作改走權威 RPC
     （抽卡/碎片兌換/目錄獎勵），未目錄化的經濟/好感操作擋下
     （fail-closed，不回舊路徑）；旗標開啟前須先補目錄覆蓋，
     見交付收尾 B 報告阻塞清單。
   - paused：已遷移 + 旗標被關（回滾止血）。操作排隊等恢復，
     永不回 legacy，避免回滾期間雙領/雙扣。
   - unknown：已登入但狀態查不到（斷網/逾時/登入失效）。經濟操作
     擋下且不排隊（避免日後誤送），非經濟功能不受影響。
   訪客（無登入 session）恆 legacy：權威操作需要登入，訪客進度
   之後登入遷移時由 migrate_legacy 匯入封鎖重領。

   玩家可見文案不含內部/開發/審查用語；模式與錯誤碼只進 console。 */
(function (global) {
'use strict';

var SAVE_KEY = 'astra-ink-share-save-v1';
var AFF_QUEUE_PREFIX = 'astra-authority-affinity-queue-v1:';
var MSG_BLOCKED = '這個功能現在暫時無法使用，稍後再試一次。';
var MSG_QUEUED = '已經幫你保留下來，稍後會自動處理。';
var MSG_OFFLINE = '連線還不穩定，稍後再試一次。';
var MSG_EXCHANGE_CLOSED = '碎片兌換還沒開放，之後再來看看。';
var MSG_OWNED = '這張卡你已經有了，碎片留給還沒抽到的卡吧。';
var MSG_INSUFFICIENT = '星墨不夠，玩小遊戲、完成任務或明天登入都能拿到星墨。';

/* 目錄獎勵 claimId（09 seed 格式）；年度前端 claimKey 另做對映 */
var ANNUAL_EVENTS = ['birthday-silas', 'birthday-nova', 'birthday-noir',
  'birthday-viren', 'christmas', 'newyear', 'valentine', 'summer',
  'anniversary'];
function catalogClaimId(claimId) {
  if (!claimId || typeof claimId !== 'string') return null;
  if (/^(storynew|fo-archive)-[a-z0-9-]+-v1$/.test(claimId)) return claimId;
  if (/^annual:[a-z-]+:\d{4}:bonus$/.test(claimId)) return claimId;
  var m = /^([a-z-]+):(\d{4})(?::bonus)?$/.exec(claimId);
  if (m && ANNUAL_EVENTS.indexOf(m[1]) >= 0)
    return 'annual:' + m[1] + ':' + m[2] + ':bonus';
  return null;
}
var DELTA_ACTION = { '2': 'choice_good', '5': 'choice_great',
  '8': 'choice_best', '0': 'choice_neutral', '-2': 'choice_bad' };
function actionForDelta(delta) {
  return DELTA_ACTION[String(Math.round(Number(delta) || 0))] || null;
}

/* 狀態查詢失敗分類：404 = 後端未部署，旗標不可能已開，安全 legacy；
   已遷移者任何失敗都 paused（不回 legacy）；其餘 unknown 擋經濟。 */
function classifyStatusError(err, migrated) {
  if (migrated) return 'paused';
  if (err && err.status === 404) return 'legacy';
  return 'unknown';
}

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

function createGate(opts) {
  opts = opts || {};
  var client = opts.client || null;
  var registry = opts.registry || null;
  var storage = opts.storage ||
    (typeof localStorage !== 'undefined' ? localStorage : null);
  var owner = opts.owner || 'guest';
  var hasSession = !!opts.hasSession;
  var log = opts.log || function () {};
  var mode = !client || !hasSession ? 'legacy'
    : client.migrated() ? client.mode() : 'unknown';
  var readyPromise = null;
  var readyResolve = null;
  var lastRefreshAt = 0;

  function readJSON(key) {
    try { return JSON.parse(storage.getItem(key) || 'null'); }
    catch (e) { return null; }
  }
  function writeJSON(key, v) {
    try { storage.setItem(key, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }

  /* ---- 選項好感佇列（story-new 非 legacy 時使用） ---- */
  function affQueue() {
    var q = readJSON(AFF_QUEUE_PREFIX + owner);
    return Array.isArray(q) ? q : [];
  }
  function queueChoiceAffinity(gid, member, delta) {
    var action = actionForDelta(delta);
    if (!action) return { ok: false, error: 'unmapped-delta' };
    var q = affQueue();
    var id = gid + ':' + member;
    if (q.some(function (x) { return x.id === id; }))
      return { ok: true, already: true, queued: true };
    q.push({ id: id, gid: gid, member: member, delta: Number(delta) || 0,
      action: action, at: Date.now() });
    writeJSON(AFF_QUEUE_PREFIX + owner, q);
    flushAffinityQueue();
    return { ok: true, queued: true };
  }
  function legacyApplyAffinity(item) {
    var save = readJSON(SAVE_KEY);
    if (!isObj(save) || !isObj(save.members)) return false;
    if (!Array.isArray(save.gateAffinityClaims))
      save.gateAffinityClaims = [];
    if (save.gateAffinityClaims.indexOf(item.id) >= 0) return true;
    if (!isObj(save.members[item.member])) save.members[item.member] = {};
    var cur = Number(save.members[item.member].affinity) || 0;
    save.members[item.member].affinity =
      Math.max(0, Math.min(9999, cur + item.delta));
    save.gateAffinityClaims.push(item.id);
    save.lastSavedAt = new Date().toISOString();
    return writeJSON(SAVE_KEY, save);
  }
  function flushAffinityQueue() {
    var q = affQueue();
    if (!q.length) return Promise.resolve({ flushed: 0 });
    if (mode === 'legacy') {
      var rest = q.filter(function (item) {
        return !legacyApplyAffinity(item);
      });
      writeJSON(AFF_QUEUE_PREFIX + owner, rest);
      return Promise.resolve({ flushed: q.length - rest.length });
    }
    if (mode === 'authority' && client) {
      /* 交給 client outbox 持久排隊後即可移除本佇列（冪等由 outbox 保證） */
      var items = q.slice();
      writeJSON(AFF_QUEUE_PREFIX + owner, []);
      return Promise.all(items.map(function (item) {
        return client.applyAffinity(item.member, item.action)
          .catch(function () { return null; });
      })).then(function () { return { flushed: items.length }; });
    }
    return Promise.resolve({ flushed: 0 }); /* paused/unknown 保留 */
  }

  /* ---- 模式刷新 ---- */
  function refresh(force) {
    if (!force && mode !== 'unknown' &&
        Date.now() - lastRefreshAt < 30000)
      return Promise.resolve({ mode: mode });
    lastRefreshAt = Date.now();
    if (!client || !hasSession) {
      mode = 'legacy';
      return Promise.resolve({ mode: mode });
    }
    return client.refreshStatus().then(function (st) {
      mode = st.mode;
      log('authority mode:', mode);
      if (mode === 'authority') {
        return client.flush().catch(function () { return null; })
          .then(function () { return flushAffinityQueue(); })
          .then(function () {
            return client.syncMirror().catch(function () { return null; });
          }).then(function () { return { mode: mode }; });
      }
      if (mode === 'legacy') return flushAffinityQueue()
        .then(function () { return { mode: mode }; });
      return { mode: mode };
    }).then(function (r) {
      if (mode === 'legacy' || mode === 'authority')
        return flushGrantQueue(global.__astraActions || {})
          .then(function () { return r; });
      return r;
    }).catch(function (err) {
      mode = classifyStatusError(err, client.migrated());
      log('authority status failed, mode:', mode,
        err && (err.code || err.status));
      if (mode === 'legacy') return flushAffinityQueue()
        .then(function () { return { mode: mode }; });
      return { mode: mode };
    }).then(function (r) {
      if (readyResolve) { readyResolve(r); readyResolve = null; }
      return r;
    });
  }
  function ready() {
    if (!readyPromise) {
      readyPromise = new Promise(function (res) { readyResolve = res; });
      refresh();
      /* 狀態查詢逾時不無限等：5 秒後以 unknown 擋經濟操作 */
      setTimeout(function () {
        if (readyResolve) {
          if (mode === 'unknown') log('authority status timeout');
          readyResolve({ mode: mode }); readyResolve = null;
        }
      }, 5000);
    }
    return readyPromise;
  }
  /* 經濟操作前確保模式已知（已解析則立即回） */
  function ensureMode() {
    if (mode !== 'unknown') return Promise.resolve(mode);
    return ready().then(function () { return mode; });
  }

  function canUseLegacy() { return mode === 'legacy'; }

  /* ---- 結果形狀（與 bundle __astraActions 一致，含 state） ---- */
  function overlayState(state) {
    if (!isObj(state) || !client) return state;
    if (mode !== 'authority' && mode !== 'paused') return state;
    var mirror = client.mirror() || {};
    var out = Object.assign({}, state);
    out.gacha = Object.assign({}, state.gacha || {});
    if (typeof mirror.xingmo === 'number') out.gacha.starInk = mirror.xingmo;
    if (typeof mirror.starcoin === 'number')
      out.gacha.starCoins = mirror.starcoin;
    if (typeof mirror.shard === 'number') out.gacha.shards = mirror.shard;
    if (isObj(mirror.cards)) out.gacha.cards = Object.assign({}, mirror.cards);
    return out;
  }
  function stateOf(actions) {
    if (actions && typeof actions.getState === 'function')
      return Promise.resolve(actions.getState({}))
        .then(function (s) { return overlayState(s); })
        .catch(function () { return undefined; });
    return Promise.resolve(undefined);
  }
  function blocked(actions, message) {
    return stateOf(actions).then(function (state) {
      return { ok: false, message: message, results: [], state: state };
    });
  }

  /* ---- 經濟操作路由/擋下 ---- */
  function routeDraw(actions, arg) {
    var pool = (arg && arg.poolId) || 'standard';
    var count = arg && arg.count;
    if (count !== 1 && count !== 10)
      return blocked(actions, MSG_BLOCKED);
    if (registry && !registry.poolOf(pool))
      return blocked(actions, '這個卡池現在沒有開放，時間到會自動公布。');
    return client.drawGacha(pool, count).then(function (r) {
      if (r && r.pending) return blocked(actions, MSG_QUEUED);
      if (!r || r.ok === false) {
        var msg = r && r.error === 'insufficient_balance'
          ? MSG_INSUFFICIENT
          : r && r.error === 'pool_unavailable'
            ? '這個卡池現在沒有開放，時間到會自動公布。' : MSG_BLOCKED;
        return blocked(actions, msg);
      }
      return client.syncMirror().catch(function () { return null; })
        .then(function () { return stateOf(actions); })
        .then(function (state) {
          var results = (r.cards || []).map(function (c) {
            var reg = registry && registry.cardOf(c.card_id);
            return { cardId: c.card_id, rarity: c.rarity,
              memberId: reg ? reg.memberId : 'group',
              isNew: !!c.is_new,
              shardsGained: Number(c.shards_gained) || 0,
              unlockLevel: Number(c.unlock_level) || 0,
              unlockUp: !!c.unlock_up,
              pityTriggered: !!c.pity_triggered };
          });
          return { ok: true, message: '', results: results, state: state };
        });
    });
  }
  function routeExchange(actions, arg) {
    var cardId = arg && arg.cardId;
    if (!cardId || (registry && !registry.cardOf(cardId)))
      return blocked(actions, '找不到這張卡。');
    return client.exchangeShards(cardId).then(function (r) {
      if (r && r.pending) return blocked(actions, MSG_QUEUED);
      if (!r || r.ok === false) {
        var msg = r && r.error === 'exchange_unavailable'
          ? MSG_EXCHANGE_CLOSED
          : r && r.error === 'already_owned' ? MSG_OWNED
          : r && r.error === 'insufficient_duplicates'
            ? '星墨碎片不夠，之後再來看看。' : MSG_BLOCKED;
        return blocked(actions, msg);
      }
      return client.syncMirror().catch(function () { return null; })
        .then(function () { return stateOf(actions); })
        .then(function (state) {
          return { ok: true, message: '', state: state };
        });
    });
  }
  var GRANT_QUEUE_PREFIX = 'astra-authority-grant-queue-v1:';
  var origGrant = null;
  function grantQueue() {
    var q = readJSON(GRANT_QUEUE_PREFIX + owner);
    return Array.isArray(q) ? q : [];
  }
  /* unknown 模式 grant 先持久待領（claimId 冪等），模式確定後
     依 legacy/authority 擇一結算，pre-marked 標記不遺失獎勵 */
  function queueGrant(arg) {
    if (!arg || !arg.claimId) return false;
    var q = grantQueue();
    if (!q.some(function (x) { return x.claimId === arg.claimId; })) {
      q.push({ claimId: arg.claimId, amount: arg.amount || 0,
        at: Date.now() });
      writeJSON(GRANT_QUEUE_PREFIX + owner, q);
    }
    return true;
  }
  function flushGrantQueue(actions) {
    var q = grantQueue();
    if (!q.length || mode === 'unknown' || mode === 'paused')
      return Promise.resolve({ flushed: 0 });
    writeJSON(GRANT_QUEUE_PREFIX + owner, []);
    return Promise.all(q.map(function (item) {
      var run = mode === 'legacy' && origGrant
        ? origGrant.call(actions, item)
        : routeGrant(actions, item);
      return Promise.resolve(run).then(function (r) {
        if (r && !r.ok && !r.pending && !r.already) queueGrant(item);
        return r;
      }).catch(function () { queueGrant(item); return null; });
    })).then(function () { return { flushed: q.length }; });
  }
  function routeGrant(actions, arg) {
    var rewardId = catalogClaimId(arg && arg.claimId);
    if (!rewardId) {
      /* 未目錄化前綴：伺服器表定金額（12 grant_claim），
         qa2-auto/未知由後端擋下不鑄幣 */
      if (!arg || !arg.claimId) return blocked(actions, MSG_BLOCKED);
      return routeOperation(actions, 'grant_claim',
        { claimId: arg.claimId, amount: arg.amount || 0 });
    }
    return client.claimReward(rewardId).then(function (r) {
      if (r && r.pending)
        return stateOf(actions).then(function (state) {
          return { ok: false, pending: true, message: MSG_QUEUED,
            starInkEarned: 0, state: state };
        });
      if (r && (r.ok || r.error === 'claim_limit')) {
        /* 已領過也回 ok，待領佇列才會清除、不無限重試（不重領） */
        return client.syncMirror().catch(function () { return null; })
          .then(function () { return stateOf(actions); })
          .then(function (state) {
            return { ok: true, already: !!r.already ||
              r.error === 'claim_limit',
              starInkEarned: r.ok && !r.already ? (r.amount || 0) : 0,
              state: state };
          });
      }
      return blocked(actions, MSG_BLOCKED);
    });
  }

  var OP_MSG = { daily_cap: '今天的次數已經用完了，明天再來吧。',
    shop_closed: '這個商城現在沒有開放，時間到會自動公布。',
    insufficient_balance: MSG_INSUFFICIENT,
    already_owned: '這個你已經有了。',
    claim_limit: '這個已經領過了。',
    requirements_not_met: '還沒達到領取條件，之後再來看看。' };
  function applyLocalAffinity(member, delta) {
    if (!member || !delta) return;
    var save = readJSON(SAVE_KEY);
    if (!isObj(save) || !isObj(save.members)) return;
    var targets = member === 'all'
      ? ['viren', 'silas', 'nova', 'noir'] : [member];
    targets.forEach(function (m) {
      if (!isObj(save.members[m])) save.members[m] = {};
      var cur = Number(save.members[m].affinity) || 0;
      save.members[m].affinity =
        Math.max(0, Math.min(9999, cur + delta));
    });
    writeJSON(SAVE_KEY, save);
  }
  function routeOperation(actions, opKind, params, affMember) {
    if (!client || typeof client.operation !== 'function')
      return blocked(actions, MSG_BLOCKED);
    return client.operation(opKind, params).then(function (r) {
      if (r && r.pending)
        return stateOf(actions).then(function (state) {
          return { ok: false, pending: true, message: MSG_QUEUED,
            state: state };
        });
      if (!r || r.ok === false)
        return blocked(actions,
          (r && OP_MSG[r.error]) || MSG_BLOCKED);
      if (!r.already && affMember && r.d_affinity)
        applyLocalAffinity(affMember, r.d_affinity);
      if (!r.already && opKind === 'bond_claim' && r.affinity)
        applyLocalAffinity('all', r.affinity);
      return client.syncMirror().catch(function () { return null; })
        .then(function () { return stateOf(actions); })
        .then(function (state) {
          return Object.assign({}, r, { ok: true, message: '',
            starInkEarned: r.star_ink_earned || r.granted ||
              r.amount || 0, state: state });
        });
    });
  }
  function opRoute(opKind, pick, affOf) {
    return function (actions, arg) {
      return routeOperation(actions, opKind, pick(arg || {}),
        affOf ? affOf(arg || {}) : null);
    };
  }
  var ROUTED = { drawCards: routeDraw, exchangeCard: routeExchange,
    grantStarInk: routeGrant,
    /* K5 §12 未目錄化操作後端路由（12-economy-authority.sql） */
    spendStarInk: opRoute('spend_mailbox', function (a) {
      return { amount: a.amount, memberId: a.memberId || null }; }),
    buyShopItem: opRoute('shop_buy', function (a) {
      return { itemId: a.itemId, currency: a.currency || 'coin' }; }),
    buyGift: opRoute('gift_buy', function (a) {
      return { itemId: a.itemId, memberId: a.memberId }; },
      function (a) { return a.memberId; }),
    claimDailyLogin: opRoute('daily_login', function () { return {}; }),
    claimMission: opRoute('mission_claim', function (a) {
      return { missionId: a.missionId }; }),
    claimAllMissions: opRoute('mission_claim_all',
      function () { return {}; }),
    claimCollectionBond: opRoute('bond_claim', function (a) {
      return { milestone: a.milestone }; }),
    claimCardStory: opRoute('card_story_claim', function (a) {
      return { cardId: a.cardId }; }),
    completeMiniGame: opRoute('minigame_complete', function (a) {
      return { gameId: a.gameId, memberId: a.memberId, score: a.score,
        timeSec: a.timeSec, equippedCardId: a.equippedCardId || null }; },
      function (a) { return a.memberId; }),
    completeQuest: opRoute('quest_complete', function (a) {
      return { questId: a.questId, gameId: a.gameId,
        memberId: a.memberId, mode: a.mode, score: a.score,
        timeSec: a.timeSec, equippedCardId: a.equippedCardId || null }; },
      function (a) { return a.memberId; }),
    applyInteraction: opRoute('interaction', function (a) {
      return { memberId: a.memberId, kind: a.kind, apCost: a.apCost || 0,
        dAffinity: a.dAffinity || 0, giftTier: a.giftTier || null }; },
      function (a) { return a.memberId; }) };
  /* 刻意不路由：舊主線獎勵不目錄化（§12 存檔相容/權益防重領）、
     重置走集中批准。authority/paused/unknown 一律擋下不回舊路徑。 */
  var BLOCKED = ['saveStoryProgress', 'resetGame'];

  function wrapActions(actions) {
    if (!actions || actions.__authorityGateWrapped) return actions;
    actions.__authorityGateWrapped = true;
    Object.keys(ROUTED).forEach(function (name) {
      var orig = actions[name];
      if (typeof orig !== 'function') return;
      if (name === 'grantStarInk') origGrant = orig;
      actions[name] = function (arg) {
        return ensureMode().then(function (m) {
          if (m === 'legacy') return orig.call(actions, arg);
          if (m === 'unknown') {
            if (name === 'grantStarInk' && queueGrant(arg))
              return stateOf(actions).then(function (state) {
                return { ok: false, pending: true,
                  message: MSG_QUEUED, starInkEarned: 0, state: state };
              });
            return blocked(actions, MSG_OFFLINE);
          }
          if (m === 'paused') {
            /* 排隊等恢復（client outbox），不回 legacy */
            return ROUTED[name](actions, arg);
          }
          return ROUTED[name](actions, arg);
        });
      };
      actions[name].__authorityGate = true;
    });
    BLOCKED.forEach(function (name) {
      var orig = actions[name];
      if (typeof orig !== 'function') return;
      actions[name] = function (arg) {
        return ensureMode().then(function (m) {
          if (m === 'legacy') return orig.call(actions, arg);
          return blocked(actions,
            m === 'unknown' ? MSG_OFFLINE : MSG_BLOCKED);
        });
      };
      actions[name].__authorityGate = true;
    });
    /* 展示/帶卡偏好：authority 時以鏡像卡片判定擁有，寫本機偏好 */
    ['setFeaturedCard', 'setEquippedCard'].forEach(function (name) {
      var orig = actions[name];
      if (typeof orig !== 'function') return;
      var field = name === 'setFeaturedCard'
        ? 'featuredCardId' : 'equippedCardId';
      actions[name] = function (arg) {
        return ensureMode().then(function (m) {
          if (m === 'legacy' || m === 'unknown')
            return orig.call(actions, arg);
          var cardId = arg && arg.cardId;
          var cards = (client.mirror() || {}).cards || {};
          if (cardId && !cards[cardId])
            return blocked(actions,
              '要先抽到這張卡，才能這樣設定。');
          var save = readJSON(SAVE_KEY);
          if (isObj(save) && isObj(save.gacha)) {
            save.gacha[field] = cardId || null;
            writeJSON(SAVE_KEY, save);
          }
          return stateOf(actions).then(function (state) {
            return { ok: true, message: '', state: state };
          });
        });
      };
      actions[name].__authorityGate = true;
    });
    if (typeof actions.getState === 'function') {
      var origGet = actions.getState;
      actions.getState = function (arg) {
        return Promise.resolve(origGet.call(actions, arg))
          .then(function (s) { return overlayState(s); });
      };
      actions.getState.__authorityGate = true;
    }
    return actions;
  }

  return {
    mode: function () { return mode; },
    canUseLegacy: canUseLegacy,
    ready: ready,
    refresh: refresh,
    wrapActions: wrapActions,
    queueChoiceAffinity: queueChoiceAffinity,
    flushAffinityQueue: flushAffinityQueue,
    client: client,
    _setMode: function (m) { mode = m; } /* 測試用 */
  };
}

/* ================= 瀏覽器 bootstrap ================= */
function readSession(storage) {
  function parse(raw) {
    try {
      var v = JSON.parse(raw || 'null');
      var s = v && (v.currentSession || v);
      if (s && s.access_token)
        return { access_token: s.access_token,
          refresh_token: s.refresh_token || null,
          user: s.user || (v && v.user) || null };
    } catch (e) {}
    return null;
  }
  var s = parse(storage.getItem('astra-cloud-session-v1'));
  if (s) return s;
  try {
    for (var i = 0; i < storage.length; i++) {
      var k = storage.key(i);
      if (k && k.indexOf('sb-') === 0 && k.indexOf('auth-token') >= 0) {
        s = parse(storage.getItem(k));
        if (s) return s;
      }
    }
  } catch (e) {}
  return null;
}
function readConfig(storage, session) {
  var cfg = {};
  try {
    var saved = JSON.parse(
      storage.getItem('astra-private-config-v1') || 'null');
    if (isObj(saved)) cfg = Object.assign(cfg, saved);
  } catch (e) {}
  if (isObj(global.__ASTRA_SUPABASE__))
    cfg = Object.assign(cfg, global.__ASTRA_SUPABASE__);
  var url = String(cfg.url || cfg.supabaseUrl ||
    'https://dcdpsrnrvxjptwzactyn.supabase.co').replace(/\/+$/, '');
  /* publishable key 未注入時以本人 token 作 apikey（與 memory-romance
     既有作法一致）；資料保護靠登入與 RLS，不靠此欄位保密。 */
  var key = String(cfg.key || cfg.publishableKey || cfg.anonKey ||
    cfg.supabaseAnonKey ||
    (session && session.access_token) || '');
  return { url: url, key: key };
}

function bootstrap() {
  var storage = global.localStorage;
  var session = readSession(storage);
  var owner = (session && session.user && session.user.id) || 'guest';
  var config = readConfig(storage, session);
  var client = null;
  if (global.AstraAuthority && session) {
    /* owner 命名空間 storage：換帳號不串 outbox/遷移狀態，
       也不覆寫前一位的狀態（client 本身以 owner 欄位防串）。 */
    var nsStorage = {
      getItem: function (k) {
        return storage.getItem(k + ':owner:' + owner);
      },
      setItem: function (k, v) {
        storage.setItem(k + ':owner:' + owner, v);
      },
      removeItem: function (k) {
        storage.removeItem(k + ':owner:' + owner);
      }
    };
    client = global.AstraAuthority.createClient({
      storage: nsStorage,
      config: config,
      owner: owner,
      getSession: function () { return readSession(storage); },
      refreshSession: function () {
        var s = readSession(storage);
        if (!s || !s.refresh_token) return Promise.resolve(null);
        return global.fetch(config.url +
            '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          headers: { 'apikey': config.key,
            'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: s.refresh_token })
        }).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) {
          if (!j || !j.access_token) return null;
          try {
            storage.setItem('astra-cloud-session-v1', JSON.stringify({
              currentSession: j, user: j.user || s.user }));
          } catch (e) {}
          return { access_token: j.access_token };
        }).catch(function () { return null; });
      },
      uploadSave: function () {
        /* 遷移前上傳最新主存檔快照（合併既有雲端列，不刪其他鍵） */
        var s = readSession(storage);
        if (!s) return Promise.reject({ code: 'unauthenticated' });
        var headers = { 'apikey': config.key,
          'Authorization': 'Bearer ' + s.access_token,
          'Content-Type': 'application/json' };
        var uid = encodeURIComponent(owner);
        return global.fetch(config.url +
            '/rest/v1/player_saves?user_id=eq.' + uid +
            '&select=save_data', { headers: headers })
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (rows) {
            var data = (rows && rows[0] && isObj(rows[0].save_data))
              ? Object.assign({}, rows[0].save_data) : {};
            [SAVE_KEY, 'astra-first-orbit-v1',
             'astra-member-games-v1', 'astra-affinity-blite-v1']
              .forEach(function (k) {
                var raw = storage.getItem(k);
                if (raw) data[k] = raw;
              });
            return global.fetch(config.url + '/rest/v1/player_saves', {
              method: 'POST',
              headers: Object.assign({}, headers,
                { 'Prefer': 'resolution=merge-duplicates' }),
              body: JSON.stringify({ user_id: owner, save_data: data,
                updated_at: new Date().toISOString() })
            });
          }).then(function (r) {
            if (!r.ok) throw { code: 'upload_failed', status: r.status };
          });
      }
    });
  }
  var gate = createGate({
    client: client,
    registry: global.AstraCardRegistry || null,
    storage: storage,
    owner: owner,
    hasSession: !!session,
    log: function () {
      if (global.console && console.info)
        console.info.apply(console, ['[astra-authority]'].concat(
          Array.prototype.slice.call(arguments)));
    }
  });
  global.AstraAuthorityGate = gate;
  gate.ready();
  /* __astraActions 由 bundle 定義；出現即包閘門（qa3/bigpush 守衛
     與本閘門可疊加，順序不影響模式判定）。 */
  function tryWrap() {
    if (global.__astraActions) gate.wrapActions(global.__astraActions);
  }
  tryWrap();
  var tries = 0;
  var timer = setInterval(function () {
    tryWrap();
    if (++tries > 40) clearInterval(timer);
  }, 500);
  global.addEventListener('online', function () { gate.refresh(true); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) gate.refresh();
  });
  return gate;
}

var api = { createGate: createGate, catalogClaimId: catalogClaimId,
  actionForDelta: actionForDelta,
  classifyStatusError: classifyStatusError,
  /* K5 目錄盤點對照用（astra-economy-catalog.js 回歸測試） */
  ROUTED_ACTIONS: ['drawCards', 'exchangeCard', 'grantStarInk',
    'spendStarInk', 'buyShopItem', 'buyGift', 'claimDailyLogin',
    'claimMission', 'claimAllMissions', 'claimCollectionBond',
    'claimCardStory', 'completeMiniGame', 'completeQuest',
    'applyInteraction'],
  BLOCKED_ACTIONS: ['saveStoryProgress', 'resetGame'],
  MSG_BLOCKED: MSG_BLOCKED, MSG_QUEUED: MSG_QUEUED,
  MSG_OFFLINE: MSG_OFFLINE };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraAuthorityGateApi = api;
if (typeof document !== 'undefined' && global.localStorage) {
  try { bootstrap(); } catch (e) {
    if (global.console) console.info('[astra-authority] bootstrap', e);
  }
}
})(typeof window !== 'undefined' ? window : globalThis);
