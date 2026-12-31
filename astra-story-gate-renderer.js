/* ASTRA:INK story-gate shell 整合 renderer（2026-12-22 A 線 K1，
   本機施工，未部署、預設不啟用）
   部署同批移除靜態全文後，story-new shell 只剩 gate mount；本檔：
   1) list() 取得章節目錄（未解鎖 title=null），逐章建 <section>：
      已解鎖才 get() 正文並消毒後放入；鎖定只放通用鎖定標題與
      提示，標題/正文不進 DOM。未知 id（終章 ch13–15 未批准接入
      前不在 flow CHAPTERS）一律不建、不曝光。
   2) 正文 HTML 為原 section 內文（seed body.html），消毒只留
      p/h2/h3/b/strong/em/br/span/div 與 class/data-sn-branch/
      display:none，script/事件屬性/連結/圖片全移除；段落結構與
      選項排版原樣保留，storynew-flow 接手選項/分支/音樂/獎勵/
      記憶/續讀/存檔（同一套 DOM 契約，不另寫閱讀引擎）。
   3) 建完派發 astra-story-gate-ready，flow boot 等此事件才
      initReader（shell 初始無 #ch00，避免誤走 index 流程）。
      list/get 失敗 fail-closed：建通用佔位 section、顯示玩家
      文案，不退回本機全文（shell 本來就沒有全文）。
   誠實邊界：未部署、未移除公開全文前不宣稱防劇透；舊部署/git
   歷史/快取無法召回（見 後端模組）。 */
(function (global) {
'use strict';

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/* 目錄 view-model（純函式）：鎖定章 label 不含標題。 */
function listView(chapters) {
  var rows = Array.isArray(chapters) ? chapters : [];
  return rows.map(function (c, i) {
    var unlocked = !!c.unlocked;
    return {
      chapterId: c.chapterId,
      kind: c.kind || 'main',
      ord: typeof c.ord === 'number' ? c.ord : i,
      unlocked: unlocked,
      read: !!c.read,
      label: unlocked && c.title ? String(c.title)
        : (c.kind === 'side' ? '支線故事' : '主線章節'),
      locked: !unlocked
    };
  });
}

/* 章節 view-model（純函式）：只取 html（或舊 nodes 文字備援）；
   reward/effects/memory/session 等不進顯示 view。 */
function chapterView(chapter) {
  if (!isObj(chapter) || !isObj(chapter.body))
    return { ok: false, html: null, lines: [] };
  if (typeof chapter.body.html === 'string' && chapter.body.html)
    return { ok: true, chapterId: chapter.chapterId || null,
      title: chapter.title || null, html: chapter.body.html, lines: [] };
  if (Array.isArray(chapter.body.nodes)) {
    var lines = chapter.body.nodes.filter(isObj).map(function (n) {
      return { kind: String(n.kind || '敘述'),
        speaker: n.speaker ? String(n.speaker) : '',
        text: String(n.text || '') };
    }).filter(function (l) { return l.text || l.speaker; });
    return { ok: lines.length > 0, chapterId: chapter.chapterId || null,
      title: chapter.title || null, html: null, lines: lines };
  }
  return { ok: false, html: null, lines: [] };
}

/* 建 section 計畫（純函式）：只建 flow 已發布 id（主線 13＋支線
   19），依 flow 順序；list 缺的 id 以鎖定佔位補齊（flow 目錄/
   計數/鎖定邏輯需要完整 section 集合），list 多出的未知 id
   （含終章）不建。 */
function sectionPlan(chapters, flowIds) {
  var byId = {};
  (Array.isArray(chapters) ? chapters : []).forEach(function (c) {
    if (c && c.chapterId) byId[c.chapterId] = c; });
  return (flowIds || []).map(function (id) {
    var c = byId[id];
    return { chapterId: id,
      kind: id.indexOf('side.') === 0 ? 'side' : 'main',
      unlocked: !!(c && c.unlocked),
      read: !!(c && c.read),
      listed: !!c };
  });
}

var ALLOWED_TAGS = { P: 1, H2: 1, H3: 1, B: 1, STRONG: 1, EM: 1,
  BR: 1, SPAN: 1, DIV: 1 };
var DROP_TAGS = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1,
  EMBED: 1, FORM: 1, INPUT: 1, BUTTON: 1, A: 1, IMG: 1, LINK: 1,
  META: 1, VIDEO: 1, AUDIO: 1, SOURCE: 1 };

/* HTML 消毒（瀏覽器 DOMParser）：只留閱讀排版所需標籤/屬性。 */
function sanitizeInto(el, html) {
  var doc = new DOMParser().parseFromString(
    '<body>' + String(html || '') + '</body>', 'text/html');
  function clean(node) {
    var out = [];
    node.childNodes.forEach(function (child) {
      if (child.nodeType === 3) {
        out.push(document.createTextNode(child.textContent));
        return;
      }
      if (child.nodeType !== 1) return;
      var tag = child.tagName;
      if (DROP_TAGS[tag]) return;
      var kids = clean(child);
      if (!ALLOWED_TAGS[tag]) { out.push.apply(out, kids); return; }
      var el2 = document.createElement(tag.toLowerCase());
      var cls = child.getAttribute('class');
      if (cls && /^[a-zA-Z0-9 _-]+$/.test(cls))
        el2.setAttribute('class', cls);
      var branch = child.getAttribute('data-sn-branch');
      if (branch && /^[A-Za-z0-9.#:_-]+$/.test(branch))
        el2.setAttribute('data-sn-branch', branch);
      /* 逐句說話者綁定（2027-01-01）：data-speaker 是權威名牌，
         消毒不得丟棄，否則播放器只能沿用上一位說話者。 */
      var spk = child.getAttribute('data-speaker');
      if (spk && /^[^\s<>"']{1,12}$/.test(spk))
        el2.setAttribute('data-speaker', spk);
      var style = child.getAttribute('style');
      if (style && /^\s*display\s*:\s*none\s*;?\s*$/.test(style))
        el2.setAttribute('style', 'display:none');
      kids.forEach(function (k) { el2.appendChild(k); });
      out.push(el2);
    });
    return out;
  }
  clean(doc.body).forEach(function (n) { el.appendChild(n); });
}

/* 名字佔位符替換：shell 的 inline 腳本在 section 建好前已跑完，
   逐章 fetch 的正文須在此補替換（與 inline 同口徑）。 */
function substituteNames(root) {
  var given = '', stage = '';
  try {
    var u = JSON.parse(localStorage.getItem('astra-units-v1') || 'null');
    if (u && u.profile) { given = u.profile.name || '';
      stage = u.profile.stage || ''; }
    if (!given || !stage) {
      var sv = JSON.parse(localStorage.getItem(
        'astra-ink-share-save-v1') || 'null');
      var pl = sv && sv.player;
      if (pl) {
        if (!given && pl.name)
          given = pl.name.indexOf('顧') === 0 ? pl.name.slice(1) : pl.name;
        if (!stage && pl.preferredNickname) stage = pl.preferredNickname;
      }
    }
  } catch (e) {}
  var full = given ? ('顧' + given) : '經紀人';
  var call = given || '經紀人';
  var art = stage || full;
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  var nodes = [], n;
  while ((n = walker.nextNode())) nodes.push(n);
  nodes.forEach(function (t) {
    if (t.nodeValue.indexOf('{') < 0) return;
    t.nodeValue = t.nodeValue.split('顧{名字}').join(full)
      .split('{名字}').join(call).split('{藝名}').join(art);
  });
}

function placeholderSection(plan, message) {
  var sec = document.createElement('section');
  sec.id = plan.chapterId;
  sec.dataset.snGatePlaceholder = '1';
  var h = document.createElement('h2');
  h.textContent = '🔒 故事尚未展開';
  sec.appendChild(h);
  var p = document.createElement('p');
  p.className = 'sn-lock-note';
  p.textContent = message ||
    '這段故事尚未展開。先陪他們走完眼前的路吧。';
  sec.appendChild(p);
  return sec;
}

function renderMessage(el, message) {
  if (!el || typeof document === 'undefined') return;
  el.textContent = '';
  var p = document.createElement('p');
  p.className = 'sn-gate-message';
  p.textContent = String(message || '');
  el.appendChild(p);
}

/* 舊 mount 介面相容（目錄按鈕）：shell 整合改走 buildSections，
   此函式保留給測試與備援顯示。 */
function renderList(el, chapters, onPick) {
  if (!el || typeof document === 'undefined') return;
  el.textContent = '';
  listView(chapters).forEach(function (row) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = row.locked ? 'sn-gate-locked' : 'sn-gate-open';
    btn.textContent = row.label + (row.read ? '（已讀）' : '');
    btn.disabled = row.locked;
    if (!row.locked && typeof onPick === 'function')
      btn.addEventListener('click', function () { onPick(row.chapterId); });
    el.appendChild(btn);
  });
}
function renderChapter(el, chapter) {
  if (!el || typeof document === 'undefined') return false;
  var view = chapterView(chapter);
  el.textContent = '';
  if (!view.ok) return false;
  if (view.html) { sanitizeInto(el, view.html); return true; }
  if (view.title) {
    var h = document.createElement('h2');
    h.textContent = view.title;
    el.appendChild(h);
  }
  view.lines.forEach(function (line) {
    var p = document.createElement('p');
    p.className = 'sn-gate-line';
    /* nodes 權威 speaker 走 data-speaker 綁定，不拼進正文前綴
       （前綴會被 namedSpeaker 長度限制漏判、名牌重複顯示） */
    if (line.speaker) p.dataset.speaker = line.speaker;
    p.textContent = line.text;
    el.appendChild(p);
  });
  return true;
}

function flowIds() {
  var f = global.AstraStoryNewFlow;
  if (f && Array.isArray(f.CHAPTERS) && Array.isArray(f.SIDES))
    return f.CHAPTERS.concat(f.SIDES);
  return [];
}

function dispatchReady(detail) {
  try {
    global.dispatchEvent(new CustomEvent('astra-story-gate-ready',
      { detail: detail }));
  } catch (e) {}
}

/* shell 整合主流程：建全部已發布 section 後通知 flow 初始化。 */
function mount(opts) {
  opts = opts || {};
  var client = opts.client || global.AstraStoryGate;
  var listEl = opts.listEl ||
    (typeof document !== 'undefined' &&
      document.getElementById('sn-gate-list'));
  var bodyEl = opts.bodyEl ||
    (typeof document !== 'undefined' &&
      document.getElementById('sn-gate-body'));
  if (!client || client.enabled !== true || !listEl || !bodyEl ||
      typeof document === 'undefined')
    return Promise.resolve({ mounted: false });
  if (document.getElementById('ch00'))
    return Promise.resolve({ mounted: false, reason: 'full-text' });

  var ids = flowIds();
  var main = opts.mainEl || document.querySelector('main');
  var sideHead = document.getElementById('side-stories');

  function insertSections(sections) {
    sections.forEach(function (sec) {
      var isSide = sec.id.indexOf('side.') === 0;
      if (!isSide && sideHead && sideHead.parentNode === main)
        main.insertBefore(sec, sideHead);
      else if (listEl.parentNode === main)
        main.insertBefore(sec, listEl);
      else main.appendChild(sec);
    });
  }

  function finish(detail) {
    listEl.style.display = 'none';
    if (detail.ok) bodyEl.style.display = 'none';
    global.AstraStoryGateReady = detail;
    dispatchReady(detail);
    return detail;
  }

  return client.list().then(function (r) {
    if (!r.ok) {
      renderMessage(bodyEl, r.message);
      insertSections(sectionPlan([], ids).map(function (plan) {
        var sec = placeholderSection(plan, r.message);
        sec.dataset.snGateError = '1';
        return sec;
      }));
      return finish({ mounted: true, ok: false, kind: r.kind });
    }
    var plan = sectionPlan(r.chapters, ids);
    global.AstraStoryGateBodies = {};
    global.AstraStoryGateRead = r.chapters
      .filter(function (c) { return c.read; })
      .map(function (c) { return c.chapterId; });
    var jobs = plan.map(function (p) {
      if (!p.unlocked)
        return Promise.resolve(placeholderSection(p));
      return client.get(p.chapterId).then(function (g) {
        if (!g.ok || !chapterView(g.chapter).ok) {
          var sec = placeholderSection(p,
            (g && g.message) || '這一章現在還讀不到，稍後再試一次。');
          sec.dataset.snGateError = '1';
          return sec;
        }
        global.AstraStoryGateBodies[p.chapterId] = g.chapter.body;
        var sec2 = document.createElement('section');
        sec2.id = p.chapterId;
        if (g.chapter.body && g.chapter.body.segmentStripped)
          sec2.dataset.snSegmentStripped = '1';
        renderChapter(sec2, g.chapter);
        substituteNames(sec2);
        return sec2;
      }).catch(function () {
        var sec = placeholderSection(p,
          '這一章現在還讀不到，稍後再試一次。');
        sec.dataset.snGateError = '1';
        return sec;
      });
    });
    return Promise.all(jobs).then(function (sections) {
      insertSections(sections);
      var errors = sections.filter(function (s) {
        return s.dataset.snGateError; }).length;
      if (errors)
        renderMessage(bodyEl, '有幾章現在還讀不到，重新整理後再試一次。');
      return finish({ mounted: true, ok: errors === 0,
        chapters: plan.length, errors: errors });
    });
  }).catch(function () {
    renderMessage(bodyEl, '連線還不穩定，稍後再試一次。');
    insertSections(sectionPlan([], ids).map(function (plan) {
      var sec = placeholderSection(plan,
        '連線還不穩定，稍後再試一次。');
      sec.dataset.snGateError = '1';
      return sec;
    }));
    return finish({ mounted: true, ok: false, kind: 'retryable' });
  });
}

/* 解鎖後補抓：完成前一章後，下一章佔位 section 換成真正文，
   再交 flow addSection 做選項轉換/完成列/音樂錨點。失敗保留
   佔位並標 error，不重複轟炸（force 才重試）。 */
var ensureInFlight = {};
function ensureChapter(chapterId, force) {
  var client = global.AstraStoryGate;
  if (!client || client.enabled !== true ||
      typeof document === 'undefined')
    return Promise.resolve({ ok: false, kind: 'disabled' });
  var sec = document.getElementById(chapterId);
  if (!sec || !sec.dataset.snGatePlaceholder)
    return Promise.resolve({ ok: true, already: true });
  if (sec.dataset.snGateError && !force)
    return Promise.resolve({ ok: false, kind: 'error' });
  if (ensureInFlight[chapterId]) return ensureInFlight[chapterId];
  ensureInFlight[chapterId] = client.get(chapterId, { fresh: true })
    .then(function (g) {
      delete ensureInFlight[chapterId];
      if (!g.ok || !chapterView(g.chapter).ok) {
        sec.dataset.snGateError = '1';
        return { ok: false, kind: g.kind || 'unavailable' };
      }
      global.AstraStoryGateBodies = global.AstraStoryGateBodies || {};
      global.AstraStoryGateBodies[chapterId] = g.chapter.body;
      sec.textContent = '';
      delete sec.dataset.snGatePlaceholder;
      delete sec.dataset.snGateError;
      if (g.chapter.body && g.chapter.body.segmentStripped)
        sec.dataset.snSegmentStripped = '1';
      renderChapter(sec, g.chapter);
      substituteNames(sec);
      var reader = global.AstraStoryNewReader;
      if (reader && reader.addSection) reader.addSection(sec);
      return { ok: true, chapterId: chapterId };
    }).catch(function () {
      delete ensureInFlight[chapterId];
      sec.dataset.snGateError = '1';
      return { ok: false, kind: 'retryable' };
    });
  return ensureInFlight[chapterId];
}

var api = { listView: listView, chapterView: chapterView,
  ensureChapter: ensureChapter,
  sectionPlan: sectionPlan, renderList: renderList,
  renderChapter: renderChapter, renderMessage: renderMessage,
  mount: mount };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraStoryGateRenderer = api;
if (typeof document !== 'undefined') {
  var boot = function () { try { mount(); } catch (e) {} };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
})(typeof window !== 'undefined' ? window : globalThis);
