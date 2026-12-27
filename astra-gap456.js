/* ASTRA:INK 測試服缺口4-6修補層（2026-12-18，additive，不改主存檔格式）
   4 聊天上雲／同步備份／改名不孤兒：
     - 聊天/郵箱鍵以玩家名字 hash 分鍵，改名即孤兒。本層以身分註冊表
       （astra-identity-v1，記歷來名字）把舊名鍵的聊天與郵箱「聯集合併」
       進新名鍵；舊鍵原樣保留當備份，合併冪等（訊息去重、fam 取大）。
       雲端帳號換人（session user id 改變）時不合併，避免串檔。
     - 雲端同步：攔截 player_saves 上傳，改寫為含聊天（剔除 dm-private
       私人對話，私人角色不離開裝置）的信封，帶 rev 與內容 hash；
       上傳前先讀雲端 rev，rev 已被其他裝置推進且內容不同＝衝突，
       先把本機快照存 astra-cloud-conflict-backup-v1，再做聊天/郵箱/
       主線進度聯集合併後以 rev+1 上傳，不盲目覆蓋。內容未變不上傳
       （修舊層 hash 含 updated_at 永遠不同、每 2 分鐘空轉上傳）。
       下載時舊層排除 astra-private-* 不套用聊天，本層自行合併套用。
     - 本機備份：下載套用前、孤兒合併前、每日首次，輪替保存
       astra-local-backup-v1（前一份移 astra-local-backup-prev-v1）。
       伺服器端 rev 欄位+CAS RPC 需部署 SQL（deploy/cloud-rev.sql，
       未執行）；在此之前 rev 存在 save_data 信封內，屬客戶端協調，
       兩個裝置「同時」上傳仍可能競態——誠實標示，非強一致。
   5 AI 讀新主線進度／戀愛讀主存檔好感：
     - chat-relay 請求的 storyProgress 改由統一主線進度
       （astra-story-progress-v2，序章+12章）產生，取代舊八章文字；
       instruction/message 內嵌的舊進度句一併替換。
     - 一般玩家戀愛入口（主頁/行程入口列）：好感讀主存檔
       members[viren|silas|nova|noir].affinity，熟悉度讀聊天 fam；
       告白資格＝好感>=100（沿用既有 intimate 門檻，候選值待平衡），
       未達標顯示還差多少，不再是無條件測試按鈕；告白狀態寫回
       astra-core-v2 worldlines（與星墨日常約會、AI 世界線隔離共用），
       core 的 affection 鏡像主存檔好感，不再各算各的。
     - 世界線依玩家隔離（romanceOwner，改名接續、換人封存不串檔，
       上雲副本剔除他人世界線）；交往只改該成員世界線，不動主存檔
       資源/通告/其他團員，visibility 預設 private 不自動公開。
   6 經紀邀約週刷新／預算週期／主線串接：
     - 邀約以台北時間週一為週界刷新：跨週把上週決定封存進
       offerHistory、清空本週決定；預算每週核發候選 +30（上限 999），
       「申請預算」改為每週一次（舊版一生一次）。
     - 邀約依新主線招募進度解鎖（成員還沒招募到就不能接他的工作）；
       職涯階段由主線已讀推導（careerStory），不強制降級手動階段。
   正式服不動；本檔只進測試服。 */
(function (global) {
'use strict';

/* ---------- 純邏輯（node 可測） ---------- */
var CHAT_PREFIX = 'astra-private-chat-v1:';
var MAIL_PREFIX = 'astra-mailbox-v1:';
var IDENTITY_KEY = 'astra-identity-v1';
var LOCAL_BACKUP_KEY = 'astra-local-backup-v1';
var LOCAL_BACKUP_PREV_KEY = 'astra-local-backup-prev-v1';
var CONFLICT_BACKUP_KEY = 'astra-cloud-conflict-backup-v1';
var CHAPTER_TITLES = ['序章','第一章','第二章','第三章','第四章','第五章','第六章',
  '第七章','第八章','第九章','第十章','第十一章','第十二章'];
var MEMBERS = [
  { core:'lujin', main:'viren', name:'陸燼', coreLine:'主唱・Center' },
  { core:'baiyuche', main:'silas', name:'白予澈', coreLine:'隊長・製作人' },
  { core:'xiayaoan', main:'nova', name:'夏曜安', coreLine:'主舞・門面' },
  { core:'shenluheng', main:'noir', name:'沈律衡', coreLine:'主 Rapper・低音' }
];
var CONFESS_AFFINITY = 100; /* 沿用既有 intimate 門檻；候選值，待平衡定案 */
var WEEKLY_BUDGET_GRANT = 30; /* 候選值，待平衡定案 */
var BUDGET_CAP = 999;
/* 邀約解鎖所需新主線已讀章節（sectionId 索引：ch00=0…ch12=12） */
var OFFER_UNLOCK = { 'rest':0, 'night-lu-bai':2, 'mag-xia':3, 'variety-all':5 };

function playerKeyFor(name) {
  name = String(name || '').trim();
  if (!name) return 'guest';
  var h = 0;
  for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
function msgKey(m) {
  if (!isObj(m)) return JSON.stringify(m);
  if (m.id != null && m.id !== '') return 'id:' + m.id;
  return [m.from || m.sender || '', m.text || '', m.at || m.ts || m.time || ''].join('|');
}
function msgTime(m) {
  var t = m && (m.at || m.ts || m.time);
  var n = typeof t === 'number' ? t : Date.parse(t || '');
  return isFinite(n) ? n : 0;
}
/* 聊天聯集合併：b 併入 a 的副本回傳，不改原物件。冪等。 */
function mergeChatStores(a, b) {
  var out = isObj(a) ? clone(a) : { convs:{}, fam:{}, gain:{date:'',per:{}}, seeded:false };
  if (!isObj(out.convs)) out.convs = {};
  if (!isObj(out.fam)) out.fam = {};
  if (!isObj(b)) return out;
  var bConvs = isObj(b.convs) ? b.convs : {};
  Object.keys(bConvs).forEach(function (cid) {
    var src = bConvs[cid];
    if (!isObj(src)) return;
    if (!isObj(out.convs[cid])) { out.convs[cid] = clone(src); return; }
    var dst = out.convs[cid];
    var dstMsgs = Array.isArray(dst.msgs) ? dst.msgs : (dst.msgs = []);
    var seen = {};
    dstMsgs.forEach(function (m) { seen[msgKey(m)] = true; });
    (Array.isArray(src.msgs) ? src.msgs : []).forEach(function (m) {
      var k = msgKey(m);
      if (!seen[k]) { seen[k] = true; dstMsgs.push(clone(m)); }
    });
    dstMsgs.sort(function (x, y) { return msgTime(x) - msgTime(y); });
    Object.keys(src).forEach(function (k) {
      if (k === 'msgs') return;
      if (dst[k] === undefined) dst[k] = clone(src[k]);
      else if (typeof src[k] === 'number' && typeof dst[k] === 'number')
        dst[k] = Math.max(dst[k], src[k]);
    });
  });
  var bFam = isObj(b.fam) ? b.fam : {};
  Object.keys(bFam).forEach(function (id) {
    var v = Number(bFam[id]) || 0;
    if (v > (Number(out.fam[id]) || 0)) out.fam[id] = v;
  });
  if (isObj(b.gain) && isObj(out.gain)) {
    if (String(b.gain.date || '') > String(out.gain.date || '')) out.gain = clone(b.gain);
  } else if (isObj(b.gain)) out.gain = clone(b.gain);
  out.seeded = !!(out.seeded || b.seeded);
  Object.keys(b).forEach(function (k) {
    if (['convs','fam','gain','seeded'].indexOf(k) >= 0) return;
    if (out[k] === undefined) out[k] = clone(b[k]);
    else if (isObj(out[k]) && isObj(b[k])) {
      Object.keys(b[k]).forEach(function (kk) {
        if (out[k][kk] === undefined) out[k][kk] = clone(b[k][kk]);
      });
    }
  });
  return out;
}
function countChatMsgs(store) {
  if (!isObj(store) || !isObj(store.convs)) return 0;
  return Object.keys(store.convs).reduce(function (n, cid) {
    var c = store.convs[cid];
    return n + (c && Array.isArray(c.msgs) ? c.msgs.length : 0);
  }, 0);
}
/* 郵箱聯集合併：以 dir+from+title+body 去重，領取旗標取 OR，id 衝突重編。 */
function mergeMailboxStores(a, b) {
  var out = isObj(a) && Array.isArray(a.letters) ? clone(a) : { letters: [] };
  if (!isObj(b) || !Array.isArray(b.letters)) return out;
  function keyOf(l) {
    return [l.dir || '', l.from || '', l.title || '', l.body || ''].join('|');
  }
  var byKey = {}, maxId = 0;
  out.letters.forEach(function (l) {
    byKey[keyOf(l)] = l;
    if (typeof l.id === 'number' && l.id > maxId) maxId = l.id;
  });
  b.letters.forEach(function (l) {
    if (!isObj(l)) return;
    var hit = byKey[keyOf(l)];
    if (hit) {
      ['claimed','read','giftClaimed'].forEach(function (f) {
        if (l[f]) hit[f] = l[f];
      });
      return;
    }
    var nl = clone(l);
    if (typeof nl.id !== 'number' ||
        out.letters.some(function (x) { return x.id === nl.id; }))
      nl.id = ++maxId;
    else if (nl.id > maxId) maxId = nl.id;
    out.letters.push(nl);
    byKey[keyOf(nl)] = nl;
  });
  Object.keys(b).forEach(function (k) {
    if (k !== 'letters' && out[k] === undefined) out[k] = clone(b[k]);
  });
  return out;
}
/* 上雲前剔除私人對話：私人角色內容不離開裝置。回傳新字串。 */
function stripPrivateChat(raw) {
  try {
    var s = JSON.parse(raw);
    if (isObj(s) && isObj(s.convs) && s.convs['dm-private']) {
      delete s.convs['dm-private'];
      return JSON.stringify(s);
    }
  } catch (e) {}
  return raw;
}
/* 養成封存鍵（<鍵>:owner:<playerKey>，見 astra-owner-isolation.js）
   與養成登記簿、主存檔本機備份永不上雲/不進同步備份：封存裡是
   其他玩家的養成副本，備份裡可能是上一位的主存檔。 */
var SYNC_EXCLUDE = /^(astra-cloud-session|astra-private-config|astra-safe-session|sb-|astra-local-backup|astra-cloud-conflict-backup|astra-sync-state|astra-device-id|astra-raising-owner|astra-ink-share-save-backup)/;
function isRaisingStashKey(k) {
  return typeof k === 'string' && /:owner:(guest|p[^:]+)$/.test(k);
}
function isSyncKey(k) {
  return typeof k === 'string' && k.indexOf('astra-') === 0 &&
    !SYNC_EXCLUDE.test(k) && !isRaisingStashKey(k);
}
/* per-player 鍵的擁有者後綴（聊天/郵箱/reader）；非 per-player 回 null */
function ownerSuffixOf(k) {
  var prefixes = [CHAT_PREFIX, MAIL_PREFIX, 'astra-storynew-reader-v1:'];
  for (var i = 0; i < prefixes.length; i++)
    if (k.indexOf(prefixes[i]) === 0) return k.slice(prefixes[i].length);
  return null;
}
/* 已知舊名孤兒鍵：只認註冊表歷來名字（改名接續），未知玩家的鍵
   一律不合併（換人隔離）；原鍵保留不刪。 */
function knownOrphanKeys(keys, knownNames, curKey) {
  var known = {};
  (knownNames || []).forEach(function (n) {
    if (n) known[playerKeyFor(n)] = true;
  });
  return (keys || []).filter(function (k) {
    var suffix = ownerSuffixOf(k);
    return suffix != null && suffix !== curKey && !!known[suffix] &&
      (k.indexOf(CHAT_PREFIX) === 0 || k.indexOf(MAIL_PREFIX) === 0);
  });
}
/* 改名接續主線進度（2026-12-27 全系統實測：改名只搬聊天/郵箱，
   reader 與 story-progress 留在舊 owner，主線已讀 2/13 變 0/13）。
   store 為 {key: rawString} 純物件，回傳有變更的鍵清單；冪等。 */
function migrateStoryKeys(store, knownNames, curKey) {
  var changed = [];
  if (!isObj(store) || !curKey) return changed;
  var oldKeys = [];
  (knownNames || []).forEach(function (n) {
    var k = playerKeyFor(n);
    if (n && k !== curKey && oldKeys.indexOf(k) < 0) oldKeys.push(k);
  });
  if (!oldKeys.length) return changed;
  function parse(raw) { try { var v = JSON.parse(raw || 'null'); return isObj(v) ? v : null; } catch (e) { return null; } }
  /* reader：choices/sideRead/sideFront/reveal/songUnlocks 聯集、memories 去重 */
  var readerKey = 'astra-storynew-reader-v1:' + curKey;
  var reader = parse(store[readerKey]) || {};
  var readerTouched = false;
  oldKeys.forEach(function (ok2) {
    var old = parse(store['astra-storynew-reader-v1:' + ok2]);
    if (!old) return;
    ['choices','sideRead','sideFront','songUnlocks'].forEach(function (f) {
      if (!isObj(old[f])) return;
      if (!isObj(reader[f])) reader[f] = {};
      Object.keys(old[f]).forEach(function (kk) {
        if (reader[f][kk] === undefined) { reader[f][kk] = clone(old[f][kk]); readerTouched = true; }
      });
    });
    if (isObj(old.reveal)) {
      if (!isObj(reader.reveal)) reader.reveal = {};
      Object.keys(old.reveal).forEach(function (kk) {
        var v = Number(old.reveal[kk]) || 0;
        if (v > (Number(reader.reveal[kk]) || 0)) { reader.reveal[kk] = v; readerTouched = true; }
      });
    }
    if (Array.isArray(old.memories)) {
      if (!Array.isArray(reader.memories)) reader.memories = [];
      var seen = {};
      reader.memories.forEach(function (m) { seen[(m && (m.id || m.text)) || ''] = true; });
      old.memories.forEach(function (m) {
        var id = (m && (m.id || m.text)) || '';
        if (id && !seen[id]) { seen[id] = true; reader.memories.push(clone(m)); readerTouched = true; }
      });
    }
    if (Array.isArray(old.archive)) {
      if (!Array.isArray(reader.archive)) reader.archive = [];
      old.archive.forEach(function (a) {
        if (reader.archive.indexOf(a) < 0) { reader.archive.push(a); readerTouched = true; }
      });
    }
  });
  if (readerTouched) {
    reader.owner = curKey;
    store[readerKey] = JSON.stringify(reader);
    changed.push(readerKey);
  }
  /* story-progress v2：byOwner 舊名進度併入新名，owner 跟著換 */
  var prog = parse(store['astra-story-progress-v2']);
  if (prog && isObj(prog.byOwner)) {
    var progTouched = false;
    if (!isObj(prog.byOwner[curKey])) prog.byOwner[curKey] = {};
    var dst = prog.byOwner[curKey];
    oldKeys.forEach(function (ok2) {
      var src = prog.byOwner[ok2];
      if (!isObj(src)) return;
      if (isObj(src.mainline)) {
        if (!isObj(dst.mainline)) dst.mainline = { engine: 'story-new', chapters: {} };
        if (!isObj(dst.mainline.chapters)) dst.mainline.chapters = {};
        var srcCh = isObj(src.mainline.chapters) ? src.mainline.chapters : {};
        Object.keys(srcCh).forEach(function (uid) {
          var cur = dst.mainline.chapters[uid];
          if (!cur || (srcCh[uid] && srcCh[uid].state === 'read' && cur.state !== 'read')) {
            dst.mainline.chapters[uid] = clone(srcCh[uid]); progTouched = true;
          }
        });
        ['lastChapterUid','lastSectionId'].forEach(function (f) {
          if (!dst.mainline[f] && src.mainline[f]) { dst.mainline[f] = src.mainline[f]; progTouched = true; }
        });
      }
      ['archive','sideStories'].forEach(function (f) {
        if (isObj(src[f]) && !isObj(dst[f])) { dst[f] = clone(src[f]); progTouched = true; }
      });
    });
    if (oldKeys.indexOf(prog.owner) >= 0) { prog.owner = curKey; progTouched = true; }
    if (progTouched) {
      store['astra-story-progress-v2'] = JSON.stringify(prog);
      changed.push('astra-story-progress-v2');
    }
  }
  /* storynew-progress 鏡像：owner 是舊名就換新名（read 不動） */
  var mirror = parse(store['astra-storynew-progress-v1']);
  if (mirror && oldKeys.indexOf(mirror.owner) >= 0) {
    mirror.owner = curKey;
    store['astra-storynew-progress-v1'] = JSON.stringify(mirror);
    changed.push('astra-storynew-progress-v1');
  }
  return changed;
}
function collectSyncData(storage, curKey) {
  var out = {};
  /* 養成作用中那份若還沒切換（登記簿擁有者 != 目前玩家），
     整批養成鍵不上雲，不把上一位的養成上傳到新帳號；
     切換完成（owner-isolation tick/雲端套用）後才恢復上傳。 */
  var raisingStale = false;
  if (curKey && global.AstraOwnerIsolation) {
    try {
      var regOwner = global.AstraOwnerIsolation.registryOwner(storage);
      raisingStale = !!regOwner && regOwner !== curKey;
    } catch (e) {}
  }
  for (var i = 0; i < storage.length; i++) {
    var k = storage.key(i);
    if (!isSyncKey(k)) continue;
    if (raisingStale && global.AstraOwnerIsolation.isRaisingKey(k))
      continue;
    /* 上雲/備份只帶目前玩家：別人的聊天/郵箱/reader 不跟著走 */
    var suffix = ownerSuffixOf(k);
    if (curKey && suffix != null && suffix !== curKey) continue;
    var v = storage.getItem(k);
    if (k.indexOf(CHAT_PREFIX) === 0) v = stripPrivateChat(v);
    if (curKey && k === 'astra-core-v2') v = stripOtherOwnersCore(v, curKey);
    if (curKey && k === 'astra-story-progress-v2') {
      v = stripOtherOwnersProgress(v, curKey);
      if (v == null) continue; /* 他人進度整鍵不上雲 */
    }
    if (curKey && (k === 'astra-storynew-progress-v1' ||
                   k === 'astra-first-orbit-v1')) {
      /* 來源鏡像/封存鍵自帶 owner 且屬他人時不上雲 */
      try {
        var so = JSON.parse(v || 'null');
        if (isObj(so) && so.owner && so.owner !== curKey) continue;
      } catch (e) {}
    }
    if (curKey && k === 'astra-storynew-pending-rewards-v1') {
      try {
        var q = JSON.parse(v || '[]');
        if (Array.isArray(q)) v = JSON.stringify(q.filter(function (x) {
          return !x.owner || x.owner === 'guest' || x.owner === curKey;
        }));
      } catch (e) {}
    }
    out[k] = v;
  }
  return out;
}
function hashString(s) {
  var h1 = 0x811c9dc5, h2 = 0x01000193;
  for (var i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + s.charCodeAt(i), 31) >>> 0;
  }
  return h1.toString(36) + '-' + h2.toString(36) + '-' + s.length;
}
function syncHash(data) {
  var keys = Object.keys(data).sort();
  return hashString(keys.map(function (k) { return k + '=' + data[k]; }).join('\n'));
}
/* rev 決策：cloudRev=雲端現有 rev（無列=null），knownRev=本機上次同步 rev，
   cloudHash/localHash 內容雜湊。回傳 upload/skip/conflict。 */
function revDecision(cloudRev, knownRev, cloudHash, localHash) {
  if (cloudRev == null) return 'upload';
  if (cloudHash && cloudHash === localHash) return 'skip';
  if (knownRev != null && cloudRev === knownRev) return 'upload';
  if (knownRev == null && cloudRev === 0) return 'upload';
  return 'conflict';
}
/* 台北週界：回傳該週週一日期字串 YYYY-MM-DD */
function weekKeyOf(date) {
  var tp = new Date(date.getTime() + 8 * 3600e3);
  var dow = tp.getUTCDay(); /* 0=日 */
  var monday = new Date(Date.UTC(tp.getUTCFullYear(), tp.getUTCMonth(),
    tp.getUTCDate() - ((dow + 6) % 7)));
  return monday.toISOString().slice(0, 10);
}
/* 經紀狀態週期推進（就地修改 S，回傳事件清單）。首次採用只立週界不清空、
   不核發，讓既有決定與預算原樣接續；跨週才刷新+核發。 */
function advanceManagementWeek(S, now) {
  var events = [];
  var wk = weekKeyOf(now || new Date());
  function scrubBudgetLog() {
    /* 經紀模組內部以 budgetLog 是否含「預算申請核准」判斷一生一次；
       新週期把歷史紀錄改字（金額日期保留），申請額度才會每週重置 */
    if (Array.isArray(S.budgetLog))
      S.budgetLog = S.budgetLog.map(function (x) {
        return String(x).replace(/預算申請核准/g, '預算申請通過（歷史）');
      });
  }
  if (!S.offerWeek) {
    S.offerWeek = wk; S.budgetWeek = wk; scrubBudgetLog();
    if (S.budgetApplied) { S.budgetApplied = false; events.push('budget-cycle-start'); }
    events.push('week-adopted:' + wk);
    return events;
  }
  if (S.offerWeek !== wk) {
    if (!isObj(S.offerHistory)) S.offerHistory = {};
    if (S.offers && Object.keys(S.offers).length)
      S.offerHistory[S.offerWeek] = clone(S.offers);
    S.offers = {};
    S.offerWeek = wk;
    events.push('offers-refreshed:' + wk);
  }
  if (S.budgetWeek !== wk) {
    S.budgetWeek = wk; scrubBudgetLog();
    S.budgetApplied = false;
    var grant = Math.min(WEEKLY_BUDGET_GRANT, Math.max(0, BUDGET_CAP - (S.budget || 0)));
    S.budget = (S.budget || 0) + grant;
    if (!Array.isArray(S.budgetLog)) S.budgetLog = [];
    S.budgetLog.push(wk + ' 週預算核發 +' + grant);
    events.push('budget-granted:+' + grant);
  }
  return events;
}
/* 主線已讀 -> 職涯階段推導（0 招募期 SE126 / 1 出道 SE127 / 2 新人成長 SE128）。
   ch11 出道、ch12 出道後成長；SE129/130 屬未來主線，不由現行章節推導。 */
function careerStageFromRead(readSections) {
  var max = -1;
  (readSections || []).forEach(function (s) {
    var m = /^ch(\d{2})$/.exec(String(s));
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  if (max >= 12) return 2;
  if (max >= 11) return 1;
  return 0;
}
function offerLockReason(offerId, readSections) {
  var need = OFFER_UNLOCK[offerId];
  if (need == null || need === 0) return '';
  var read = {};
  (readSections || []).forEach(function (s) { read[s] = true; });
  var sec = 'ch' + (need < 10 ? '0' : '') + need;
  if (read[sec]) return '';
  return '讀到' + CHAPTER_TITLES[need] + '、認識他之後，這份邀約就會送到工作台。';
}
function storyProgressText(readSections, lastSection) {
  var read = (readSections || []).filter(function (s) {
    var m = /^ch(\d{2})$/.exec(String(s));
    return !!m && CHAPTER_TITLES[parseInt(m[1], 10)] !== undefined;
  });
  if (!read.length)
    return '新版主線（招募篇，序章加十二章）尚未開始閱讀；招募與出道事件都還沒發生，不要假裝已經歷。';
  var idx = read.map(function (s) { return parseInt(s.slice(2), 10); });
  var max = Math.max.apply(null, idx);
  var lastIdx = /^ch\d{2}$/.test(String(lastSection || ''))
    ? parseInt(String(lastSection).slice(2), 10) : max;
  var total = CHAPTER_TITLES.length;
  var done = read.length >= total;
  return '新版主線（招募篇）已讀 ' + read.length + '/' + total + ' 章，目前讀到' +
    CHAPTER_TITLES[lastIdx] + '，最遠讀到' + CHAPTER_TITLES[max] +
    (done ? '，全篇已讀完' : '；後面的章節還沒讀，不要提前透露，也不要把舊版八章進度當成現在的進度') + '。';
}
function affinityStage(aff) {
  if (aff >= 100) return '特別親近';
  if (aff >= 80) return '親近，專屬暱稱已解鎖';
  if (aff >= 30) return '漸漸熟悉，私人話題已解鎖';
  if (aff > 0) return '剛認識不久，保持客氣';
  return '還不熟，公事公辦';
}
/* --- 戀愛 core 純邏輯（node 可測，瀏覽器層共用同一份） --- */
/* 告白門檻單一來源：core config.confessAffinity（預設 100） */
function confessThresholdFrom(core) {
  var v = core && core.config && Number(core.config.confessAffinity);
  return v > 0 ? v : CONFESS_AFFINITY;
}
/* 戀愛入口讀主存檔（同一玩家資料來源）：好感＝主存檔 affinity、
   熟悉度＝該玩家聊天 fam、告白狀態＝core 該成員世界線。
   只讀不寫，不動資源/通告/其他團員。 */
function romanceDataFrom(save, chat, core, readChapters) {
  save = isObj(save) ? save : {};
  chat = isObj(chat) ? chat : {};
  core = isObj(core) ? core : {};
  var threshold = confessThresholdFrom(core);
  return MEMBERS.map(function (m) {
    var aff = save.members && save.members[m.main] &&
      typeof save.members[m.main].affinity === 'number'
      ? save.members[m.main].affinity : 0;
    var fam = chat.fam && Number(chat.fam[m.main]) || 0;
    var wl = core.worldlines && core.worldlines[m.core] || {};
    return {
      core: m.core, main: m.main, name: m.name, coreLine: m.coreLine,
      affinity: aff, fam: fam, stage: affinityStage(aff),
      confession: wl.confession || 'none',
      anniversary: wl.anniversary || null,
      /* 交往不自動公開（2026-12-21 批准）：visibility 預設 private，
         公開須玩家主動確認；告白另加主線進度前置（可配置） */
      visibility: wl.visibility || 'private',
      isPublic: wl.visibility === 'public',
      publicConfirmedAt: wl.publicConfirmedAt || null,
      /* 進度缺失不放行（fail-closed）：未傳 readChapters 不可告白 */
      eligible: aff >= threshold &&
        Array.isArray(readChapters) &&
        readChapters.indexOf(
          (core.config && core.config.romanceRules &&
           core.config.romanceRules.confessRequiresChapter) ||
          'ch12') >= 0
    };
  });
}
/* 告白寫入 core（就地修改 core）：只鏡像該成員好感、只改該成員
   世界線與目前世界線指標；不寫主存檔（資源/通告/其他團員權益
   不受交往影響）、不改 visibility（不自動公開）。
   coreConfess＝AstraCore.confess（門檻把關）；未載入時用同門檻 fallback。 */
function confessCore(core, memberCore, choice, affinity, today, coreConfess, ctx) {
  if (!isObj(core) || !isObj(core.worldlines) ||
      !isObj(core.worldlines[memberCore]))
    return { ok: false, reason: 'no-core' };
  var w = core.worldlines[memberCore];
  affinity = Number(affinity);
  if (choice === 'accept' && !isFinite(affinity))
    return { ok: false, reason: 'affinity', worldline: w };
  w.affection = isFinite(affinity) ? affinity : (Number(w.affection) || 0);
  if (coreConfess) {
    var after = coreConfess(core, memberCore, choice, today, ctx);
    if (choice === 'accept' && after &&
        (after.confessBlocked || after.confessBlockedReason))
      return { ok: false, reason: after.confessBlockedReason || 'blocked',
        worldline: w };
  } else if (choice === 'accept' &&
             affinity < confessThresholdFrom(core)) {
    return { ok: false, reason: 'affinity', worldline: w };
  } else if (choice === 'accept' &&
             !(ctx && Array.isArray(ctx.readChapters) &&
               ctx.readChapters.indexOf(
                 (core.config && core.config.romanceRules &&
                  core.config.romanceRules.confessRequiresChapter) ||
                 'ch12') >= 0)) {
    return { ok: false, reason: 'progress', worldline: w };
  } else if (choice === 'accept') {
    w.confession = 'accepted'; w.stage = 'lover'; w.anniversary = today;
  } else if (choice === 'defer') w.confession = 'deferred';
  else if (choice === 'reject') w.confession = 'rejected_reopenable';
  else return { ok: false, reason: 'unknown-choice' };
  if (!w.visibility) w.visibility = 'private';
  if (choice === 'accept') core.currentWorldline = memberCore;
  if (!Array.isArray(core.audit)) core.audit = [];
  core.audit.push({ at: new Date().toISOString(),
    action: 'confession-' + choice, member: memberCore,
    via: 'romance-entry' });
  return { ok: true, worldline: w };
}
/* 公開確認（與 core setVisibility 同規則的 fallback）：須已交往
   且玩家主動確認，只改該成員世界線。 */
function setVisibilityCore(core, memberCore, visibility, opts) {
  var w = core && core.worldlines && core.worldlines[memberCore];
  if (!isObj(w)) return { ok: false, reason: 'unknown-member' };
  if (visibility !== 'public' && visibility !== 'private')
    return { ok: false, reason: 'unknown-visibility' };
  opts = opts || {};
  if (opts.playerConfirmed !== true)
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
/* 上雲/備份的 core 副本只帶目前玩家的戀愛世界線：封存的其他玩家
   世界線（worldlinesByOwner）不離開裝置；目前世界線若屬他人，
   換成自己封存的那份，沒有就整段剔除，不把別人的交往上傳到
   自己的帳號。本機原檔不動。 */
function stripOtherOwnersCore(raw, curKey) {
  try {
    var s = JSON.parse(raw);
    if (!isObj(s)) return raw;
    var stash = isObj(s.worldlinesByOwner)
      ? s.worldlinesByOwner[curKey] : null;
    if (s.romanceOwner && s.romanceOwner !== curKey) {
      if (stash && isObj(stash.worldlines)) {
        s.worldlines = stash.worldlines;
        s.currentWorldline = stash.currentWorldline || 'common';
        s.romanceOwner = curKey;
      } else {
        delete s.worldlines;
        delete s.currentWorldline;
        delete s.romanceOwner;
      }
    }
    delete s.worldlinesByOwner;
    return JSON.stringify(s);
  } catch (e) { return raw; }
}
/* 上雲/備份的主線進度副本只帶目前玩家：byOwner 封存的其他玩家進度
   不離開裝置；目前進度若屬他人，換成自己封存的那份，沒有就回 null
   （整鍵不上雲），不把別人的已讀上傳到自己帳號。本機原檔不動。 */
function stripOtherOwnersProgress(raw, curKey) {
  try {
    var s = JSON.parse(raw);
    if (!isObj(s)) return raw;
    if (s.owner && s.owner !== curKey) {
      var stash = isObj(s.byOwner) ? s.byOwner[curKey] : null;
      if (stash && isObj(stash.mainline)) {
        s.mainline = stash.mainline;
        if (isObj(stash.archive)) s.archive = stash.archive;
        s.sideStories = isObj(stash.sideStories) ? stash.sideStories : {};
        s.owner = curKey;
      } else return null;
    }
    delete s.byOwner;
    if (isObj(s.sourceOwners)) Object.keys(s.sourceOwners).forEach(
      function (k) { if (s.sourceOwners[k] !== curKey) delete s.sourceOwners[k]; });
    return JSON.stringify(s);
  } catch (e) { return raw; }
}

var api = {
  playerKeyFor: playerKeyFor, mergeChatStores: mergeChatStores,
  mergeMailboxStores: mergeMailboxStores, countChatMsgs: countChatMsgs,
  stripPrivateChat: stripPrivateChat, isSyncKey: isSyncKey,
  isRaisingStashKey: isRaisingStashKey,
  collectSyncData: collectSyncData, knownOrphanKeys: knownOrphanKeys,
  ownerSuffixOf: ownerSuffixOf, syncHash: syncHash,
  migrateStoryKeys: migrateStoryKeys,
  revDecision: revDecision, weekKeyOf: weekKeyOf,
  advanceManagementWeek: advanceManagementWeek,
  careerStageFromRead: careerStageFromRead, offerLockReason: offerLockReason,
  storyProgressText: storyProgressText, affinityStage: affinityStage,
  confessThresholdFrom: confessThresholdFrom,
  romanceDataFrom: romanceDataFrom, confessCore: confessCore,
  setVisibilityCore: setVisibilityCore,
  stripOtherOwnersCore: stripOtherOwnersCore,
  stripOtherOwnersProgress: stripOtherOwnersProgress,
  MEMBERS: MEMBERS, CONFESS_AFFINITY: CONFESS_AFFINITY,
  WEEKLY_BUDGET_GRANT: WEEKLY_BUDGET_GRANT, OFFER_UNLOCK: OFFER_UNLOCK
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraGap456 = api;
if (typeof document === 'undefined') return;

/* ---------- 瀏覽器層 ---------- */
var LS = global.localStorage;
function readJSON(key) {
  try { var v = LS.getItem(key); return v ? JSON.parse(v) : null; }
  catch (e) { return null; }
}
function mainSave() { return readJSON('astra-ink-share-save-v1'); }
function playerName() {
  var s = mainSave();
  return (s && s.player && String(s.player.name || '').trim()) || '';
}
function cloudUserId() {
  var s = readJSON('astra-cloud-session-v1');
  return (s && s.user && s.user.id) || '';
}
function readSections() {
  try {
    if (global.AstraStoryProgress)
      return global.AstraStoryProgress.legacyView(LS);
  } catch (e) {}
  var p = readJSON('astra-storynew-progress-v1');
  return p && Array.isArray(p.read) ? p : { read: [], last: '' };
}
function snapshotLocal(reason) {
  try {
    var data = collectSyncData(LS, playerKeyFor(playerName()));
    var hash = syncHash(data);
    var cur = readJSON(LOCAL_BACKUP_KEY);
    if (cur && cur.hash === hash) return false;
    if (cur) LS.setItem(LOCAL_BACKUP_PREV_KEY, JSON.stringify(cur));
    LS.setItem(LOCAL_BACKUP_KEY, JSON.stringify({
      schema: 'astra-local-backup/1', at: new Date().toISOString(),
      reason: reason || '', hash: hash, data: data
    }));
    return true;
  } catch (e) { return false; }
}

/* --- 4a 改名不孤兒：身分註冊表 + 孤兒鍵聯集合併 --- */
var reconcileState = { lastName: '', mergedSig: '' };
function reconcileIdentity(initial) {
  var name = playerName();
  if (!name) return { merged: 0 };
  var reg = readJSON(IDENTITY_KEY);
  if (!isObj(reg)) reg = { names: [], current: '', cloudUserId: '', migrated: {} };
  if (!Array.isArray(reg.names)) reg.names = [];
  if (!isObj(reg.migrated)) reg.migrated = {};
  var uid = cloudUserId();
  var accountSwitched = !!(reg.cloudUserId && uid && reg.cloudUserId !== uid);
  if (accountSwitched) {
    /* 換帳號：不合併前一位的聊天，只重新登記目前這位 */
    reg = { names: [name], current: name, cloudUserId: uid, migrated: {} };
    try { LS.setItem(IDENTITY_KEY, JSON.stringify(reg)); } catch (e) {}
    reconcileState.lastName = name;
    return { merged: 0, accountSwitched: true };
  }
  var renamed = !!(reg.current && reg.current !== name);
  var knownNames = reg.names.slice();
  if (reg.names.indexOf(name) < 0) reg.names.push(name);
  reg.current = name;
  if (uid) reg.cloudUserId = uid;

  var curKey = playerKeyFor(name);
  var allKeys = [];
  for (var i = 0; i < LS.length; i++) {
    var k = LS.key(i);
    if (k) allKeys.push(k);
  }
  /* 換人隔離：只合併註冊表已知舊名（改名）；未知玩家的聊天/郵箱
     不合併、不刪除，留在原鍵。guest 只在「首次登記且裝置上沒有
     其他具名玩家紀錄」時接續，避免把上一位的 guest 紀錄給新人。 */
  var orphans = knownOrphanKeys(allKeys, knownNames, curKey);
  var namedOrphans = allKeys.filter(function (k2) {
    var s = ownerSuffixOf(k2);
    return s != null && s !== curKey && s !== 'guest' &&
      (k2.indexOf(CHAT_PREFIX) === 0 || k2.indexOf(MAIL_PREFIX) === 0);
  });
  if (!knownNames.length && !namedOrphans.length) {
    allKeys.forEach(function (k2) {
      if (k2 === CHAT_PREFIX + 'guest' || k2 === MAIL_PREFIX + 'guest')
        orphans.push(k2);
    });
  }
  var mergedMsgs = 0, mergedLetters = 0, changed = false;
  if (orphans.length) {
    var chatTargetKey = CHAT_PREFIX + curKey;
    var mailTargetKey = MAIL_PREFIX + curKey;
    var chatCur = readJSON(chatTargetKey);
    var mailCur = readJSON(mailTargetKey);
    var chatBefore = countChatMsgs(chatCur);
    var mailBefore = mailCur && Array.isArray(mailCur.letters) ? mailCur.letters.length : 0;
    var chatOut = chatCur, mailOut = mailCur, touched = [];
    orphans.forEach(function (k) {
      var raw = LS.getItem(k);
      var sig = k + ':' + hashString(raw || '');
      if (reg.migrated[sig]) return; /* 已合併過同一份內容，冪等跳過 */
      var parsed = null;
      try { parsed = JSON.parse(raw); } catch (e) {}
      if (!isObj(parsed)) return;
      if (k.indexOf(CHAT_PREFIX) === 0 && isObj(parsed.convs)) {
        chatOut = mergeChatStores(chatOut, parsed); touched.push(sig);
      } else if (k.indexOf(MAIL_PREFIX) === 0 && Array.isArray(parsed.letters)) {
        mailOut = mergeMailboxStores(mailOut, parsed); touched.push(sig);
      }
    });
    if (touched.length) {
      snapshotLocal('before-orphan-merge');
      try {
        if (chatOut && countChatMsgs(chatOut) !== chatBefore || chatOut !== chatCur)
          LS.setItem(chatTargetKey, JSON.stringify(chatOut));
        if (mailOut && mailOut !== mailCur)
          LS.setItem(mailTargetKey, JSON.stringify(mailOut));
        touched.forEach(function (sig) { reg.migrated[sig] = Date.now(); });
        changed = true;
      } catch (e) {}
      mergedMsgs = countChatMsgs(chatOut) - chatBefore;
      mergedLetters = (mailOut && Array.isArray(mailOut.letters)
        ? mailOut.letters.length : 0) - mailBefore;
    }
  }
  /* 改名接續主線進度（reader/story-progress），與聊天/郵箱同批 */
  var storyChanged = false;
  try {
    var storyStore = {};
    for (var si = 0; si < LS.length; si++) {
      var sk = LS.key(si);
      if (sk && (sk.indexOf('astra-storynew-reader-v1:') === 0 ||
          sk === 'astra-story-progress-v2' ||
          sk === 'astra-storynew-progress-v1'))
        storyStore[sk] = LS.getItem(sk);
    }
    var storyKeys = migrateStoryKeys(storyStore, knownNames, curKey);
    if (storyKeys.length) {
      snapshotLocal('before-story-rename-merge');
      storyKeys.forEach(function (k) { LS.setItem(k, storyStore[k]); });
      storyChanged = true; changed = true;
    }
  } catch (e) {}
  try { LS.setItem(IDENTITY_KEY, JSON.stringify(reg)); } catch (e) {}
  reconcileState.lastName = name;
  if (changed && (mergedMsgs > 0 || storyChanged)) {
    /* 聊天層在載入時已把舊（空）store 讀進記憶體；合併後需重整一次
       才看得到接續的紀錄。initial 時自動重整（session 內只一次）；
       遊玩中改名則提示，不擅自打斷。 */
    var sig2 = 'gap456-reload:' + curKey + ':' + mergedMsgs;
    var already = false;
    try { already = sessionStorage.getItem(sig2) === '1'; } catch (e) {}
    if (initial && !already) {
      try { sessionStorage.setItem(sig2, '1'); } catch (e) {}
      setTimeout(function () { location.reload(); }, 300);
    } else if (!initial) {
      showBanner('名字已更新，聊天與郵箱紀錄已接續到新名字。重新整理後即可看到完整紀錄。',
        '重新整理', function () { location.reload(); });
    }
  }
  return { merged: mergedMsgs, letters: mergedLetters, renamed: renamed };
}

/* --- 4b 雲端同步 rev 信封（攔截 player_saves） --- */
var syncState = { knownRev: null, lastHash: '', deviceId: '' };
try {
  syncState.deviceId = LS.getItem('astra-device-id-v1') || '';
  if (!syncState.deviceId) {
    syncState.deviceId = 'd' + Math.random().toString(36).slice(2, 10);
    LS.setItem('astra-device-id-v1', syncState.deviceId);
  }
  var savedSync = readJSON('astra-sync-state-v1');
  if (isObj(savedSync)) {
    syncState.knownRev = typeof savedSync.rev === 'number' ? savedSync.rev : null;
    syncState.lastHash = savedSync.hash || '';
  }
} catch (e) {}
function persistSyncState() {
  try {
    LS.setItem('astra-sync-state-v1', JSON.stringify({
      rev: syncState.knownRev, hash: syncState.lastHash,
      deviceId: syncState.deviceId, at: new Date().toISOString()
    }));
  } catch (e) {}
}
function envelopeOf(saveData) {
  if (isObj(saveData) && isObj(saveData.__astraSync)) return saveData.__astraSync;
  return null;
}
function dataOf(saveData) {
  var out = {};
  if (!isObj(saveData)) return out;
  Object.keys(saveData).forEach(function (k) {
    if (isSyncKey(k)) out[k] = saveData[k];
  });
  return out;
}
/* 下載套用：聊天/郵箱/身分/主線進度做聯集合併，其餘鍵交給舊層覆蓋套用。
   合併前先快照本機，套用失敗也有備份可還原。 */
function applyCloudMerge(cloudData, cloudUpdatedAt) {
  /* 重置後：重置時間之前的雲端舊檔不合併，避免已刪紀錄復活 */
  try {
    var resetAt = LS.getItem('astra-reset-at-v1');
    if (resetAt && cloudUpdatedAt && String(cloudUpdatedAt) < resetAt)
      return;
  } catch (e) {}
  snapshotLocal('before-cloud-pull');
  var name = playerName();
  var curKey = playerKeyFor(name);
  var reg0 = readJSON(IDENTITY_KEY);
  var knownSuffix = {};
  ((reg0 && reg0.names) || []).forEach(function (n) {
    if (n) knownSuffix[playerKeyFor(n)] = true;
  });
  function cloudKeyAllowed(k) {
    /* 雲端混入的養成封存鍵/登記簿不套用（本機封存不被雲端覆蓋） */
    if (isRaisingStashKey(k) || k === 'astra-raising-owner-v1')
      return false;
    var s = ownerSuffixOf(k);
    if (s == null) return true;
    return s === curKey || s === 'guest' || !!knownSuffix[s];
  }
  /* 養成鍵：雲端那份屬目前帳號。套用前先把本機上一位那份封存
     （owner-isolation），不直接覆蓋遺失，也不把兩人養成聯集。 */
  try {
    if (global.AstraOwnerIsolation)
      global.AstraOwnerIsolation.applyCloudRaising(LS, cloudData, curKey);
  } catch (e) {}
  Object.keys(cloudData).forEach(function (k) {
    try {
      if (!cloudKeyAllowed(k)) return; /* 雲端混入的他人鍵不併入 */
      if (k.indexOf(CHAT_PREFIX) === 0) {
        var incoming = null;
        try { incoming = JSON.parse(cloudData[k]); } catch (e) {}
        if (!isObj(incoming)) return;
        /* 雲端聊天鍵若是舊名，先併進目前名字鍵，不製造新孤兒 */
        var targetKey = name ? CHAT_PREFIX + curKey : k;
        var merged = mergeChatStores(readJSON(targetKey), incoming);
        LS.setItem(targetKey, JSON.stringify(merged));
      } else if (k.indexOf(MAIL_PREFIX) === 0) {
        var inc2 = null;
        try { inc2 = JSON.parse(cloudData[k]); } catch (e) {}
        if (!isObj(inc2)) return;
        var targetKey2 = name ? MAIL_PREFIX + curKey : k;
        LS.setItem(targetKey2,
          JSON.stringify(mergeMailboxStores(readJSON(targetKey2), inc2)));
      } else if (k === IDENTITY_KEY) {
        var incReg = null;
        try { incReg = JSON.parse(cloudData[k]); } catch (e) {}
        var curReg = readJSON(IDENTITY_KEY);
        if (isObj(incReg)) {
          var names = {};
          ((curReg && curReg.names) || []).concat(incReg.names || [])
            .forEach(function (n) { if (n) names[n] = true; });
          LS.setItem(IDENTITY_KEY, JSON.stringify({
            names: Object.keys(names),
            current: name || incReg.current || '',
            cloudUserId: cloudUserId() || incReg.cloudUserId || '',
            migrated: Object.assign({}, incReg.migrated || {},
              (curReg && curReg.migrated) || {})
          }));
        }
      } else if (k === 'astra-story-progress-v2') {
        /* 統一進度 owner 隔離：本機進度屬他人、雲端屬目前玩家時，
           以雲端為目前玩家進度，本機他人進度封存進 byOwner 不遺失、
           不聯集串檔；同 owner 才交給 migrate 只增不減聯集。 */
        var localU = readJSON(k), cloudU = null;
        try { cloudU = JSON.parse(cloudData[k]); } catch (e) {}
        if (!isObj(localU)) LS.setItem(k, cloudData[k]);
        else if (isObj(cloudU) && localU.owner && localU.owner !== curKey &&
                 (!cloudU.owner || cloudU.owner === curKey)) {
          if (!isObj(cloudU.byOwner)) cloudU.byOwner = {};
          if (!cloudU.byOwner[localU.owner]) cloudU.byOwner[localU.owner] = {
            mainline: localU.mainline, archive: localU.archive,
            sideStories: localU.sideStories || {} };
          if (isObj(localU.byOwner)) Object.keys(localU.byOwner)
            .forEach(function (o) {
              if (!cloudU.byOwner[o]) cloudU.byOwner[o] = localU.byOwner[o];
            });
          cloudU.owner = curKey;
          LS.setItem(k, JSON.stringify(cloudU));
        }
      } else if (k === 'astra-storynew-progress-v1' ||
                 k === 'astra-first-orbit-v1') {
        /* 來源鍵：雲端屬目前帳號。owner 標記不符目前玩家者不併入；
           本機鏡像屬他人時以雲端取代，不把兩人已讀聯集。套用後把
           統一層 sourceOwners 指向目前玩家，讓 migrate 正確聯集。 */
        var cloudSrc = null;
        try { cloudSrc = JSON.parse(cloudData[k]); } catch (e) {}
        if (isObj(cloudSrc) && cloudSrc.owner &&
            cloudSrc.owner !== curKey) return;
        var localSrc = readJSON(k);
        if (k === 'astra-storynew-progress-v1' && isObj(localSrc) &&
            isObj(cloudSrc) && (!localSrc.owner ||
            localSrc.owner === curKey)) {
          var read = {};
          (localSrc.read || []).concat(cloudSrc.read || [])
            .forEach(function (s2) { read[s2] = true; });
          LS.setItem(k, JSON.stringify({
            read: Object.keys(read).sort(),
            last: localSrc.last || cloudSrc.last || '', owner: curKey
          }));
        } else {
          LS.setItem(k, cloudData[k]);
        }
        var uni = readJSON('astra-story-progress-v2');
        if (isObj(uni) && (!uni.owner || uni.owner === curKey)) {
          if (!isObj(uni.sourceOwners)) uni.sourceOwners = {};
          uni.sourceOwners[k === 'astra-first-orbit-v1' ? 'old' : 'new'] =
            curKey;
          LS.setItem('astra-story-progress-v2', JSON.stringify(uni));
        }
      }
    } catch (e) {}
  });
  try {
    if (global.AstraStoryProgress) global.AstraStoryProgress.migrate(LS);
  } catch (e) {}
}

var origFetch = global.fetch;
if (origFetch && !global.__astraGap456Fetch) {
  global.__astraGap456Fetch = true;
  global.fetch = function (url, init) {
    var u = typeof url === 'string' ? url : (url && url.url) || '';
    try {
      /* 5 AI 讀新主線進度 */
      if (u.indexOf('chat-relay') >= 0 && init && typeof init.body === 'string') {
        var body = JSON.parse(init.body);
        var prog = readSections();
        var text = storyProgressText(prog.read, prog.last);
        body.storyProgress = text;
        if (isObj(body.promptContext)) body.promptContext.storyProgress = text;
        if (isObj(body.world)) body.world.storyProgress = text;
        ['instruction', 'message'].forEach(function (f) {
          if (typeof body[f] === 'string') {
            body[f] = body[f]
              .replace(/主線進行中：目前在第\s*\d+\s*章，已解鎖到第\s*\d+\s*章（共\s*8\s*章），後面的章節還沒解鎖，不要提前透露/g, text)
              .replace(/主線\s*8\s*章已全部完成，ASTRA:INK\s*已出道/g, text);
          }
        });
        init = Object.assign({}, init, { body: JSON.stringify(body) });
        return origFetch.call(this, url, init);
      }
      /* 4b 雲端下載：記錄 rev + 合併聊天等舊層不套用的鍵 */
      if (u.indexOf('/rest/v1/player_saves') >= 0 &&
          (!init || !init.method || init.method === 'GET')) {
        return origFetch.call(this, url, init).then(function (res) {
          try {
            res.clone().json().then(function (rows) {
              if (Array.isArray(rows) && rows.length && isObj(rows[0].save_data)) {
                var env = envelopeOf(rows[0].save_data);
                if (env && typeof env.rev === 'number') {
                  syncState.knownRev = env.rev;
                  syncState.lastHash = env.hash || syncState.lastHash;
                  persistSyncState();
                }
                applyCloudMerge(dataOf(rows[0].save_data),
                  (env && env.updatedAt) || rows[0].updated_at);
                reconcileIdentity(false);
              }
            }).catch(function () {});
          } catch (e) {}
          return res;
        });
      }
      /* 4b 雲端上傳：改寫為 rev 信封，衝突先合併不盲覆蓋 */
      if (u.indexOf('/rest/v1/player_saves') >= 0 && init &&
          init.method === 'POST' && typeof init.body === 'string') {
        var payload = JSON.parse(init.body);
        var self = this;
        var getUrl = u.split('?')[0] +
          '?user_id=eq.' + encodeURIComponent(payload.user_id) +
          '&select=save_data,updated_at';
        return origFetch.call(self, getUrl, { headers: init.headers })
          .then(function (r) { return r.ok ? r.json() : []; })
          .catch(function () { return null; })
          .then(function (rows) {
            if (rows === null) {
              /* 讀不到雲端 rev 就不盲目覆蓋；本機進度與備份都還在 */
              return new Response(JSON.stringify({ error: 'sync-rev-unreadable' }),
                { status: 409, headers: { 'Content-Type': 'application/json' } });
            }
            var cloudRow = rows && rows.length ? rows[0] : null;
            var cloudEnv = cloudRow ? envelopeOf(cloudRow.save_data) : null;
            var cloudRev = cloudRow ? (cloudEnv ? cloudEnv.rev : 0) : null;
            var cloudData = cloudRow ? dataOf(cloudRow.save_data) : {};
            var cloudHash = cloudEnv ? cloudEnv.hash : syncHash(cloudData);
            var localData = collectSyncData(LS, playerKeyFor(playerName()));
            var localHash = syncHash(localData);
            var decision = revDecision(cloudRev, syncState.knownRev,
              cloudHash, localHash);
            if (decision === 'skip') {
              syncState.knownRev = cloudRev;
              syncState.lastHash = localHash;
              persistSyncState();
              return new Response(null, { status: 200 });
            }
            if (decision === 'conflict') {
              try {
                LS.setItem(CONFLICT_BACKUP_KEY, JSON.stringify({
                  schema: 'astra-cloud-conflict-backup/1',
                  at: new Date().toISOString(), cloudRev: cloudRev,
                  knownRev: syncState.knownRev, localData: localData
                }));
              } catch (e) {}
              /* 聊天/郵箱/進度聯集合併雲端版本後再上傳；主存檔等其餘鍵
                 以本機為準（玩家正在這台玩），雲端版留在衝突備份可還原 */
              applyCloudMerge(cloudData,
                cloudEnv && cloudEnv.updatedAt);
              localData = collectSyncData(LS, playerKeyFor(playerName()));
              localHash = syncHash(localData);
            }
            var nextRev = Math.max(cloudRev == null ? 0 : cloudRev, syncState.knownRev || 0) + 1;
            var outData = Object.assign({}, localData, {
              __astraSync: {
                rev: nextRev, hash: localHash, deviceId: syncState.deviceId,
                updatedAt: new Date().toISOString(),
                conflictMerged: decision === 'conflict'
              }
            });
            var outBody = JSON.stringify({
              user_id: payload.user_id, save_data: outData,
              updated_at: new Date().toISOString()
            });
            return origFetch.call(self, url,
              Object.assign({}, init, { body: outBody })).then(function (res) {
              if (res.ok) {
                syncState.knownRev = nextRev;
                syncState.lastHash = localHash;
                persistSyncState();
              }
              return res;
            });
          });
      }
    } catch (e) { /* 修補層失敗不擋原請求 */ }
    return origFetch.call(this, url, init);
  };
}

/* --- 6 經紀邀約週期 + 主線串接 --- */
function persistManagement(S) {
  try { LS.setItem('astra-management-v1', JSON.stringify(S)); } catch (e) {}
}
function syncManagement() {
  var M = global.AstraManagement;
  if (!M || !M.logic || !M.logic.state) return [];
  var S = M.logic.state();
  var events = advanceManagementWeek(S, new Date());
  var prog = readSections();
  var stage = careerStageFromRead(prog.read);
  if (S.careerStory !== stage) { S.careerStory = stage; events.push('career-story:' + stage); }
  if (typeof S.career === 'number' && S.career < stage) {
    S.career = stage; events.push('career-advanced:' + stage);
  }
  if (events.length) persistManagement(S);
  return events;
}
function wrapManagement() {
  var M = global.AstraManagement;
  if (!M || !M.logic || M.logic.__gap456) return;
  M.logic.__gap456 = true;
  var origDecide = M.logic.decideOffer;
  M.logic.decideOffer = function (id, action) {
    syncManagement();
    var prog = readSections();
    var lock = offerLockReason(id, prog.read);
    if (lock && action !== 'hold') return '這份邀約還沒送到：' + lock;
    var r = origDecide.call(M.logic, id, action);
    persistManagement(M.logic.state());
    return r;
  };
  /* 申請預算改每週一次（舊邏輯以 budgetLog 是否含核准字樣判斷一生一次） */
  M.logic.applyBudget = function (n) {
    syncManagement();
    var S = M.logic.state();
    if (S.budgetApplied)
      return '本週公司預算已經申請過了，下週一再申請新的；先用現有預算安排。';
    n = Math.max(0, Math.min(50, parseInt(n, 10) || 0));
    S.budgetApplied = true;
    S.budget = Math.min(BUDGET_CAP, (S.budget || 0) + n);
    if (!Array.isArray(S.budgetLog)) S.budgetLog = [];
    S.budgetLog.push(weekKeyOf(new Date()) + ' 公司預算申請核准 +' + n);
    persistManagement(S);
    return '公司企劃預算 +' + n + '，財務行政部已經核准撥款。每週可以申請一次。';
  };
}

/* --- 5 戀愛一般玩家入口 --- */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c];
  });
}
function showBanner(text, btnText, onClick) {
  var old = document.getElementById('astra-gap456-banner');
  if (old) old.remove();
  var d = document.createElement('div');
  d.id = 'astra-gap456-banner';
  d.setAttribute('role', 'status');
  d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:92px;z-index:99998;' +
    'background:#241a4a;color:#f2ecff;border:1px solid #8b6fd8;border-radius:16px;' +
    'padding:14px 16px;display:flex;gap:12px;align-items:center;' +
    'box-shadow:0 12px 40px rgba(0,0,0,.45);font-size:14px;line-height:1.6';
  var span = document.createElement('span');
  span.style.flex = '1'; span.textContent = text;
  var b = document.createElement('button');
  b.type = 'button'; b.textContent = btnText;
  b.style.cssText = 'padding:10px 16px;border-radius:999px;border:0;' +
    'background:#7c5cd6;color:#fff;font-weight:800;white-space:nowrap;cursor:pointer';
  b.onclick = onClick;
  var x = document.createElement('button');
  x.type = 'button'; x.textContent = '稍後';
  x.style.cssText = 'padding:10px 12px;border-radius:999px;border:1px solid #554a7a;' +
    'background:transparent;color:#cfc4ee;cursor:pointer';
  x.onclick = function () { d.remove(); };
  d.appendChild(span); d.appendChild(b); d.appendChild(x);
  document.body.appendChild(d);
}
function coreState() { return readJSON('astra-core-v2'); }
/* 告白門檻單一來源：core config.confessAffinity（預設 100） */
function confessThreshold() {
  var core = coreState();
  if (global.AstraCore && global.AstraCore.confessThreshold)
    return global.AstraCore.confessThreshold(core);
  return confessThresholdFrom(core);
}
/* 世界線玩家隔離：換玩家（改名除外，身分註冊表歷來名字視為同一人）
   時把前一位的戀愛世界線封存、新開/還原目前玩家的，不串檔。
   在 tick 與所有戀愛讀寫前執行，其他模組讀到的也是目前玩家的。 */
function reconcileRomanceOwner() {
  var core = coreState();
  if (!isObj(core) || !global.AstraCore ||
      !global.AstraCore.ensureRomanceOwner) return core;
  var reg = readJSON(IDENTITY_KEY);
  var known = ((reg && reg.names) || []).map(function (n) {
    return playerKeyFor(n);
  });
  var before = core.romanceOwner;
  var res = global.AstraCore.ensureRomanceOwner(
    core, playerKeyFor(playerName()), known);
  if (res.switched || res.adopted || core.romanceOwner !== before) {
    try { LS.setItem('astra-core-v2', JSON.stringify(core)); } catch (e) {}
  }
  return core;
}
function romanceData() {
  var chat = readJSON(CHAT_PREFIX + playerKeyFor(playerName())) || {};
  return romanceDataFrom(mainSave() || {}, chat, coreState() || {},
    readSections().read);
}
/* core affection 鏡像主存檔好感，讓星墨日常/AI 世界線讀同一份 */
function syncCoreAffinity() {
  reconcileRomanceOwner();
  var core = coreState();
  if (!isObj(core) || !isObj(core.worldlines)) return;
  var changed = false;
  romanceData().forEach(function (r) {
    var wl = core.worldlines[r.core];
    if (isObj(wl) && wl.affection !== r.affinity) {
      wl.affection = r.affinity; changed = true;
    }
  });
  if (changed) {
    try { LS.setItem('astra-core-v2', JSON.stringify(core)); } catch (e) {}
  }
}
/* 戀愛支線告白佇列（storynew reader.pendingConfessions）：以同一
   confess() 規則處理（好感＋主線進度 fail-closed）；accept 未達
   資格先保留、達資格才成立，defer/reject 立即成立且不扣分。
   手動在戀愛入口操作時清掉該成員佇列，避免之後被舊佇列翻轉。 */
var READER_PREFIX = 'astra-storynew-reader-v1:';
function pendingConfessions() {
  var r = readJSON(READER_PREFIX + playerKeyFor(playerName()));
  return r && Array.isArray(r.pendingConfessions)
    ? r.pendingConfessions : [];
}
function savePendingConfessions(list) {
  var key = READER_PREFIX + playerKeyFor(playerName());
  var r = readJSON(key);
  if (!isObj(r)) return;
  r.pendingConfessions = list;
  try { LS.setItem(key, JSON.stringify(r)); } catch (e) {}
}
function processPendingConfessions() {
  var list = pendingConfessions();
  if (!list.length) return 0;
  var main2core = { viren: 'lujin', silas: 'baiyuche',
    nova: 'xiayaoan', noir: 'shenluheng' };
  var keep = [], done = 0;
  list.forEach(function (item) {
    var core = main2core[item.member] || item.member;
    if (item.choice === 'accept') {
      var data = romanceData().filter(function (r) {
        return r.core === core; })[0];
      if (!data || !data.eligible) { keep.push(item); return; }
    }
    confess(core, item.choice);
    done++;
  });
  if (done) savePendingConfessions(keep);
  return done;
}
function confess(memberCore, choice) {
  reconcileRomanceOwner();
  savePendingConfessions(pendingConfessions().filter(function (x) {
    var main2core = { viren: 'lujin', silas: 'baiyuche',
      nova: 'xiayaoan', noir: 'shenluheng' };
    return (main2core[x.member] || x.member) !== memberCore;
  }));
  var data = romanceData().filter(function (r) { return r.core === memberCore; })[0];
  if (!data) return '找不到這位成員。';
  if (choice === 'accept' && !data.eligible)
    return '和' + data.name + '還沒走到那一步。再多一起經歷一些日常，慢慢來。';
  var core = coreState();
  if (!isObj(core) || !isObj(core.worldlines) || !isObj(core.worldlines[memberCore]))
    return '先去星墨日常走走，之後再回來這裡。';
  var today = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  /* 純邏輯 confessCore：鏡像好感走 core 門檻，只改該成員世界線，
     不寫主存檔、不自動公開；被門檻擋下不落盤 */
  var res = confessCore(core, memberCore, choice, data.affinity, today,
    global.AstraCore && global.AstraCore.confess,
    { readChapters: readSections().read });
  if (!res.ok)
    return '和' + data.name + '還沒走到那一步，慢慢來。';
  try { LS.setItem('astra-core-v2', JSON.stringify(core)); } catch (e) {}
  syncCoreAffinity();
  if (choice === 'accept')
    return '你和' + data.name + '正式交往了，紀念日是 ' + today +
      '。這是只屬於你們兩個人的事。';
  if (choice === 'defer')
    return '先把話放在心裡，慢慢來。' + data.name + '不會因此疏遠你。';
  return '維持原本的關係也很好。之後想清楚了，還可以再談。';
}

var panel = null, curMember = 'lujin';
function renderRomance() {
  if (!panel) return;
  syncCoreAffinity();
  var data = romanceData();
  var cur = data.filter(function (r) { return r.core === curMember; })[0] || data[0];
  var prog = readSections();
  var backup = readJSON(LOCAL_BACKUP_KEY);
  panel.querySelector('#ag4-tabs').innerHTML = data.map(function (r) {
    return '<button type="button" class="ag4-tab' +
      (r.core === cur.core ? ' on' : '') + '" data-m="' + r.core + '">' +
      esc(r.name) + '</button>';
  }).join('');
  var pct = Math.min(100, Math.round(cur.affinity / confessThreshold() * 100));
  var relText = cur.confession === 'accepted'
    ? '正式交往中' + (cur.anniversary ? '｜紀念日 ' + esc(cur.anniversary) : '')
    : cur.confession === 'deferred' ? '告白先擱置，慢慢來'
    : cur.confession === 'rejected_reopenable' ? '維持原本關係（可再談）'
    : '尚未告白';
  panel.querySelector('#ag4-body').innerHTML =
    '<div class="ag4-box"><h3 style="margin:0 0 6px">' + esc(cur.name) +
    '｜' + esc(cur.coreLine) + '</h3>' +
    '<p class="ag4-muted">' + esc({'特別親近':'你們已經特別親近，說話不用繞彎子。','親近，專屬暱稱已解鎖':'你們很親近，他有只對你用的稱呼。','漸漸熟悉，私人話題已解鎖':'漸漸熟悉起來，私下也會聊些心裡話。','剛認識不久，保持客氣':'剛認識不久，還帶著一點客氣。','還不熟，公事公辦':'還在互相認識的階段，先從工作開始。'}[cur.stage]||cur.stage) + '<br>關係：' + relText + '</p>' +
    '<div class="ag4-bar"><i style="width:' + pct + '%"></i></div>' +
    '<p class="ag4-muted">' + (cur.eligible
      ? '時機似乎到了。要不要接受告白，由你決定。'
      : '感情還在慢慢累積。一起工作、聊天、度過日常，關係會自然變近。') +
    '</p>' +
    (cur.confession === 'accepted'
      ? '<p class="ag4-muted">約會與紀念日可在「星墨日常・約會與紀念日」查看。這是只屬於你們兩個人的事，不會自動公開。目前狀態：' +
        (cur.isPublic ? '已公開' : '未公開') + '</p>' +
        '<button type="button" class="ag4-act" id="ag4-visibility">' +
        (cur.isPublic ? '改回未公開' : '公開我們的關係') + '</button>'
      : '<button type="button" class="ag4-act" data-confess="accept"' +
        (cur.eligible ? '' : ' disabled') + '>接受告白</button>' +
        '<button type="button" class="ag4-act" data-confess="defer">需要時間</button>' +
        '<button type="button" class="ag4-act" data-confess="reject">維持原本關係</button>') +
    '<p class="ag4-muted" id="ag4-msg" role="status"></p></div>' +
    '<div class="ag4-box"><h4 style="margin:0 0 6px">進度與備份</h4>' +
    '<p class="ag4-muted">主線招募篇已讀 ' + prog.read.filter(function (s) { return /^ch\d{2}$/.test(s); }).length + '／' + CHAPTER_TITLES.length + ' 章。<br>' +
    '雲端同步：' + (syncState.knownRev == null ? '尚未同步，登入後會自動備份進度' : '已同步') + '<br>' +
    '本機備份：' + (backup ? esc(String(backup.at).slice(0, 16).replace('T', ' ')) : '尚無') + '</p>' +
    '<button type="button" class="ag4-act" id="ag4-backup-now">立即備份本機進度</button>' +
    '<button type="button" class="ag4-act" id="ag4-download">下載備份檔</button>' +
    (backup ? '<button type="button" class="ag4-act" id="ag4-restore">還原最近備份</button>' : '') +
    '</div>';
  panel.querySelectorAll('[data-m]').forEach(function (b) {
    b.onclick = function () { curMember = b.dataset.m; renderRomance(); };
  });
  var visBtn = panel.querySelector('#ag4-visibility');
  if (visBtn) visBtn.onclick = function () {
    var target = cur.isPublic ? 'private' : 'public';
    if (!window.confirm(target === 'public'
      ? '確定要公開你們的關係嗎？公開後大家都會知道。'
      : '確定要改回未公開嗎？')) return;
    reconcileRomanceOwner();
    var core = coreState();
    if (!isObj(core)) return;
    var r = (global.AstraCore && global.AstraCore.setVisibility)
      ? global.AstraCore.setVisibility(core, cur.core, target,
          { playerConfirmed: true })
      : setVisibilityCore(core, cur.core, target,
          { playerConfirmed: true });
    if (r.ok) {
      if (!Array.isArray(core.audit)) core.audit = [];
      core.audit.push({ at: new Date().toISOString(),
        action: 'visibility-' + target, member: cur.core,
        via: 'romance-entry' });
      try { LS.setItem('astra-core-v2', JSON.stringify(core)); } catch (e) {}
    }
    renderRomance();
  };
  panel.querySelectorAll('[data-confess]').forEach(function (b) {
    b.onclick = function () {
      var msg = confess(cur.core, b.dataset.confess);
      renderRomance();
      var el = panel.querySelector('#ag4-msg');
      if (el) el.textContent = msg;
    };
  });
  var bn = panel.querySelector('#ag4-backup-now');
  if (bn) bn.onclick = function () {
    snapshotLocal('manual');
    renderRomance();
  };
  var dl = panel.querySelector('#ag4-download');
  if (dl) dl.onclick = function () {
    var blob = new Blob([JSON.stringify({
      exportedAt: new Date().toISOString(), data: collectSyncData(LS)
    }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'astra-ink-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  var rs = panel.querySelector('#ag4-restore');
  if (rs) rs.onclick = function () {
    var bk = readJSON(LOCAL_BACKUP_KEY);
    if (!bk || !isObj(bk.data)) return;
    if (!global.confirm('還原 ' + String(bk.at).slice(0, 16).replace('T', ' ') + ' 的本機備份？目前進度會先另存一份，還原後頁面會重新整理。'))
      return;
    snapshotLocal('before-restore');
    Object.keys(bk.data).forEach(function (k) {
      if (isSyncKey(k)) {
        try { LS.setItem(k, String(bk.data[k])); } catch (e) {}
      }
    });
    /* 還原後作用中養成鍵是備份那位玩家的：登記簿指向他，
       避免 owner-isolation 下次 tick 誤把還原資料封存給別人 */
    try {
      var bkSave = JSON.parse(bk.data['astra-ink-share-save-v1'] || 'null');
      var bkName = bkSave && bkSave.player && bkSave.player.name;
      if (global.AstraOwnerIsolation)
        global.AstraOwnerIsolation.adoptRegistry(LS, bkName || '');
      else LS.removeItem('astra-raising-owner-v1');
    } catch (e) {}
    location.reload();
  };
}
function openRomance() {
  if (!panel) {
    var css = document.createElement('style');
    css.textContent =
      '#ag4-panel{position:fixed;inset:0;z-index:99994;display:none;align-items:flex-start;' +
      'justify-content:center;background:rgba(10,6,24,.72);padding:64px 10px 10px;box-sizing:border-box}' +
      '#ag4-card{background:#17102b;color:#f2ecff;border:1px solid #6d5bd0;border-radius:16px;' +
      'width:min(720px,96vw);max-height:calc(100dvh - 84px);overflow-y:auto;padding:16px;box-sizing:border-box}' +
      '.ag4-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}' +
      '.ag4-tab{background:#241a45;color:#d9d0ff;border:1px solid #6d5bd0;border-radius:999px;' +
      'padding:8px 14px;cursor:pointer;min-height:40px}' +
      '.ag4-tab.on{background:#6d5bd0;color:#fff}' +
      '.ag4-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px;margin:10px 0}' +
      '.ag4-muted{color:#b9aede;font-size:14px;line-height:1.65}' +
      '.ag4-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;' +
      'padding:10px 14px;margin:4px 4px 0 0;cursor:pointer;min-height:42px}' +
      '.ag4-act[disabled]{opacity:.45;cursor:not-allowed}' +
      '.ag4-bar{height:8px;background:#2a1d5c;border-radius:99px;overflow:hidden;margin:8px 0}' +
      '.ag4-bar i{display:block;height:100%;background:linear-gradient(90deg,#8a76e8,#e8b45a)}';
    document.head.appendChild(css);
    panel = document.createElement('div');
    panel.id = 'ag4-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '戀愛與心動紀事');
    panel.innerHTML = '<div id="ag4-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
      '<h2 style="margin:0">戀愛・心動</h2>' +
      '<button type="button" class="ag4-act" id="ag4-close">關閉</button></div>' +
      '<div class="ag4-tabs" id="ag4-tabs"></div><div id="ag4-body"></div></div>';
    document.body.appendChild(panel);
    panel.querySelector('#ag4-close').onclick = function () {
      panel.style.display = 'none';
    };
    panel.addEventListener('click', function (e) {
      if (e.target === panel) panel.style.display = 'none';
    });
  }
  panel.style.display = 'flex';
  renderRomance();
}
function injectRomanceEntry() {
  document.querySelectorAll('.aef-bar').forEach(function (bar) {
    if (bar.querySelector('[data-aef="romance"]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'aef-btn';
    b.dataset.aef = 'romance';
    b.innerHTML = '戀愛・心動<small>告白・交往・紀念日</small>';
    b.setAttribute('aria-label', '開啟戀愛與心動：告白、交往與紀念日');
    b.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation(); openRomance();
    };
    bar.appendChild(b);
  });
}

/* 經紀面板按鈕走模組內部函式，不經 logic 包裝；以 capture 階段攔截
   未解鎖邀約的點擊（hold 保留討論不受限），其餘放行原邏輯。 */
document.addEventListener('click', function (e) {
  try {
    var offerBtn = e.target.closest && e.target.closest('#amg-panel [data-offer]');
    if (offerBtn) {
      syncManagement();
      var lock = offerLockReason(offerBtn.dataset.offer, readSections().read);
      if (lock && offerBtn.dataset.act !== 'hold') {
        e.preventDefault(); e.stopPropagation();
        showBanner('這份邀約還沒送到：' + lock, '知道了', function () {
          var b = document.getElementById('astra-gap456-banner');
          if (b) b.remove();
        });
      }
      return;
    }
    if (e.target.closest &&
        e.target.closest('#amg-entry,[data-aef="mg"]')) syncManagement();
  } catch (err) {}
}, true);

/* --- 啟動與輪巡（改名/跨週在遊玩中發生也要接住） --- */
function tick(initial) {
  try {
    var name = playerName();
    if (initial || (name && name !== reconcileState.lastName))
      reconcileIdentity(!!initial);
    wrapManagement();
    syncManagement();
    reconcileRomanceOwner();
    processPendingConfessions();
    injectRomanceEntry();
  } catch (e) {}
}
snapshotLocal('auto');
tick(true);
document.addEventListener('DOMContentLoaded', function () { tick(false); });
setInterval(function () { tick(false); }, 3000);
var q = false;
new MutationObserver(function () {
  if (q) return;
  q = true;
  setTimeout(function () { q = false; injectRomanceEntry(); }, 400);
}).observe(document.documentElement, { childList: true, subtree: true });

api.openRomance = openRomance;
api.romanceData = romanceData;
api.confess = confess;
api.reconcileIdentity = reconcileIdentity;
api.snapshotLocal = snapshotLocal;
api.syncState = function () { return clone(syncState); };
api.syncManagement = syncManagement;
global.AstraGap456 = api;
})(typeof window !== 'undefined' ? window : globalThis);
