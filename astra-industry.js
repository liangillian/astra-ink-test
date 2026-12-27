/* ASTRA:INK 偶像產業、音樂發行與粉絲文化 (test server only, APPROVED DRAFT).
   Candidate names/values are PENDING/configurable, never final balance.
   Public works/events belong to the common worldline; private romance stays
   in its own worldline. Never touches legacy saves, affection or 星墨. */
(function (global) {
'use strict';
var KEY = 'astra-industry-v1';
var CONFIG = { candidate: true, chartWeights: { quality: 3, fame: 2, promo: 2, fans: 2, stage: 1 },
  showWeights: { audio: 4, sales: 3, stage: 2, fans: 1 } };
/* Unified IDs: character/group/work/album/event/scene + SE date + visibility. */
var GROUPS = [
  { id: 'grp-astra', name: 'ASTRA:INK', debut: 'SE127.08.12', fans: 'ORBIT' },
  { id: 'grp-aquila', name: 'Aquila', debut: 'SE125', fans: '尚未公布' },
  { id: 'grp-pegasus', name: 'Pegasus', debut: '尚未公布', fans: '尚未公布' },
  { id: 'grp-delphinus', name: 'Delphinus', debut: '尚未公布', fans: '尚未公布' }
];
var WORKS = [
  ['wrk-ink', 'Ink the Stars', '主打', '四人'], ['wrk-velvet', 'Velvet Eclipse', '陸燼中心', '四人'],
  ['wrk-lunar', 'Lunar Code', '白予澈中心', '四人'], ['wrk-shine', 'Shine Brighter', '夏曜安中心', '四人'],
  ['wrk-silent', 'Silent Crown', '沈律衡中心', '四人'], ['wrk-orbit', 'Orbit Line', '安可', '四人']
].map(function (w) { return { id: w[0], title: w[1], albumId: 'alb-first-orbit', release: 'SE127.08.12',
  singers: w[3], role: w[2], status: 'released', visibility: 'public' }; });
var WORK_TYPES = ['數位單曲','實體單曲','迷你專輯','正規專輯','特別專輯','改版專輯','個人作品',
  '雙人合作曲','跨團合作曲','影視原聲帶','演唱會Live','週年紀念曲','季節節日歌曲'];
var COMEBACK = ['回歸前期：會議概念創作錄音舞蹈封面MV宣傳預購',
  '預告期：公告海報個人預告概念照曲目試聽MV預告倒數直播',
  '正式發行：專輯MV Showcase社群反應榜單更新',
  '宣傳期：音樂節目綜藝簽名見面舞蹈挑戰直播花絮採訪',
  '宣傳結束：成果分析回顧休假紀事下階段企劃'];
var CHARTS = ['即時熱門榜','每日歌曲榜','每週歌曲榜','專輯銷量榜','MV人氣榜','年度音樂榜'];
var FAN_STAGES = ['初次相遇','正式粉絲名稱 ORBIT','官方應援（色・口號・應援棒）',
  '成熟粉絲俱樂部','共同成長'];
var MERCH = ['應援棒','成員娃娃','團體吉祥物','壓克力立牌','徽章','鑰匙圈','明信片','海報',
  '服飾','手提袋','文具','演唱會紀念商品','生日限定商品','週年收藏品'];
var VIDEO_CATS = [['MUSIC','MV・試聽・Live・個人雙人'],['PERFORMANCE','練習室・舞台・演唱會・合作舞台'],
  ['BEHIND','錄音・MV幕後・造型・後台・製作紀錄'],['DAILY','宿舍Vlog・日常・聚餐・休假・旅行'],
  ['VARIETY','團綜・遊戲挑戰・任務・旅行節目'],['SPECIAL','生日・週年・粉絲感謝・節日・年度回顧']];
var AWARDS = [['AMA 金曜音樂大賞','綜合：年度藝人・專輯・歌曲・最佳新人・團體・個人'],
  ['RMA 共鳴音樂獎','創作：作曲・作詞・編曲・製作・創作團體・作品'],
  ['PSA 星動舞台大賞','舞台：最佳舞台・舞蹈・演唱會・粉絲選擇・表演團體']];
var DUOS = ['陸燼 × 白予澈','陸燼 × 夏曜安','陸燼 × 沈律衡','白予澈 × 夏曜安','白予澈 × 沈律衡','夏曜安 × 沈律衡'];
var SOLO = [['陸燼','個人音樂・搖滾合作・現場演出・音樂祭・樂器品牌'],
  ['白予澈','製作作曲編曲・鋼琴・藝術合作・他團製作'],
  ['夏曜安','舞蹈企劃・時尚・綜藝・舞台・攝影生活'],
  ['沈律衡','Rap・歌詞・爵士Hip-Hop・時尚腕錶・跨領域']];
var CITIES = [['澄曜 Celoria','主要活動城市'],['璟川 Jinsara','文化及大型演出'],
  ['霽洲 Avelora','海岸音樂祭・夏日舞台'],['霧嶺 Mistvale','冬季活動・特別旅行'],
  ['晞和 Solenne','音樂廳・藝術合作演出']];
var ANNUAL = [['團體週年 8/12','直播・感謝信・回顧・特別曲・卡面・粉絲活動・紀念商品'],
  ['陸燼生日 11/18','生日直播・慶祝・應援'],
  ['白予澈生日 1/17','生日直播・慶祝・應援'],
  ['夏曜安生日 7/18','生日直播・慶祝・應援'],
  ['沈律衡生日 9/27','生日直播・慶祝・應援'],
  ['季節活動','春季出遊・夏日音樂祭・秋季藝術・冬季旅行・年末舞台・新年企劃']];
function defaults() { return { comebackStage: 0, released: {}, chart: {}, fanStage: 0,
  merch: {}, social: [], video: {}, events: {}, tour: {}, archive: [], log: [],
  promo: 10, fame: 20, fans: 15, quality: 30, stage: 20, lastShowDate: '' }; }
function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!s || typeof s !== 'object' || Array.isArray(s)) return defaults();
  var d = defaults(); Object.keys(d).forEach(function (k) { var v = s[k]; if (v === undefined) return;
    if (Array.isArray(d[k])) { if (Array.isArray(v)) d[k] = v; }
    else if (d[k] && typeof d[k] === 'object') { if (v && typeof v === 'object' && !Array.isArray(v)) d[k] = v; }
    else if (typeof d[k] === 'number') { if (typeof v === 'number' && isFinite(v)) d[k] = v; }
    else if (typeof v === typeof d[k]) d[k] = v; });
  d.comebackStage = Math.max(0, Math.min(COMEBACK.length - 1, d.comebackStage | 0));
  d.fanStage = Math.max(0, Math.min(FAN_STAGES.length - 1, d.fanStage | 0));
  return d; } catch (e) { return defaults(); } }
var S = (typeof localStorage !== 'undefined') ? load() : defaults();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
/* Event chain: one release updates collection/social/chart/fan/video/archive once. */
function releaseWork(id) {
  var w = WORKS.filter(function (x) { return x.id === id; })[0];
  if (!w) return '找不到作品';
  if (S.released[id]) return '《' + w.title + '》已經發行，正在各大榜單上被聽見。';
  S.released[id] = w.release;
  S.social.push('官方公告：《' + w.title + '》正式發行（' + w.release + '）');
  S.video['MUSIC'] = (S.video['MUSIC'] || 0) + 1;
  S.archive.push('發行：《' + w.title + '》');
  S.chart[id] = chartScore(S);
  save();
  return '《' + w.title + '》正式發行：官方公告已經發出，MV 與榜單也陸續更新。';
}
function chartScore(s) { var w = CONFIG.chartWeights;
  return Math.round(s.quality * w.quality + s.fame * w.fame + s.promo * w.promo +
    s.fans * w.fans + s.stage * w.stage); }
function chartRank() { /* deterministic logic, never AI-invented; rivals can win */
  var mine = chartScore(S);
  var rivals = [['Aquila 新作', 260], ['Pegasus 新作', 210], ['Delphinus 新作', 190]];
  var rows = rivals.concat([['ASTRA:INK《Ink the Stars》', mine]])
    .sort(function (a, b) { return b[1] - a[1]; });
  return rows.map(function (r, i) { return (i + 1) + '. ' + r[0] + '（' + r[1] + '）'; }).join('；');
}
function musicShow() { var today = new Date().toISOString().slice(0, 10);
  if (S.lastShowDate === today) return '本週的音樂節目舞台已經演出完畢，下週再見。';
  S.lastShowDate = today; var w = CONFIG.showWeights;
  var score = S.quality * w.audio + S.fame * w.sales + S.stage * w.stage + S.fans * w.fans;
  S.events['music-show'] = (S.events['music-show'] || 0) + 1;
  S.archive.push('音樂節目舞台紀錄（累計 ' + S.events['music-show'] + ' 次）');
  save();
  return '本週舞台評分 ' + score + '（音源、銷量、舞台與粉絲投票綜合）。獎盃會收進公司的展示櫃。';
}
function advanceComeback() {
  if (S.comebackStage >= COMEBACK.length - 1) { S.comebackStage = 0; save();
    return '回歸週期完成，已回到前期規劃下一次企劃。'; }
  S.comebackStage++; save();
  if (S.comebackStage === 2) return '進入正式發行：' + releaseWork('wrk-ink');
  return '回歸推進：' + COMEBACK[S.comebackStage];
}
function advanceFan() {
  if (S.fanStage >= FAN_STAGES.length - 1) return 'ORBIT 陪著四人一路走到現在，週年與紀念活動還會繼續。';
  S.fanStage++; S.archive.push('ORBIT 粉絲文化：' + FAN_STAGES[S.fanStage]); save();
  return 'ORBIT 進入「' + FAN_STAGES[S.fanStage] + '」。應援色與應援棒正式外觀之後公布。';
}
function socialPost(text, visibility) {
  if (visibility === 'private') return '這是私人內容，就留在私人訊息裡，不發到公開社群。';
  var t = String(text).slice(0, 120);
  if (S.social[S.social.length - 1] === t) return '這則動態剛發布過，不重複發布相同內容。';
  S.social.push(t); save();
  return '已發布公開動態，ORBIT 的留言很快就熱鬧起來。';
}
function planTour(city) {
  if (!CITIES.some(function (c) { return c[0] === city; })) return '找不到巡演城市。';
  if (S.tour[city]) return city + ' 巡演已經在企劃中了。';
  S.tour[city] = true; S.archive.push('巡演企劃：' + city); save();
  return '已企劃 ' + city + ' 巡演：場地、場次與周邊慢慢確認，票務由公司同仁協助。';
}
/* 大型企劃結案寫入（2026-12-21）：新聞/粉絲/聲望以本模組為權威，
   megaproject 不再平行保存一份真相；以 projectId 冪等，重送不重複
   加粉絲/發新聞。fansDelta/fameDelta 為候選可配置換算（非星墨）。 */
function recordProjectOutcome(o) {
  o = o || {};
  if (!o.id) return { ok: false, msg: '缺少企劃 id' };
  S.projectOutcomes = (S.projectOutcomes && typeof S.projectOutcomes === 'object'
    && !Array.isArray(S.projectOutcomes)) ? S.projectOutcomes : {};
  if (S.projectOutcomes[o.id])
    return { ok: true, duplicate: true, msg: '這件企劃成果已經記入產業紀事' };
  var fansDelta = Math.max(0, Math.round(Number(o.fansDelta) || 0));
  var fameDelta = Math.max(0, Math.round(Number(o.fameDelta) || 0));
  S.fans += fansDelta; S.fame += fameDelta;
  var headline = String(o.headline || '').slice(0, 160);
  if (headline) S.social.push(headline);
  S.archive.push('大型企劃結案：' + String(o.title || o.id) +
    (o.grade ? '（評級 ' + o.grade + '）' : ''));
  S.projectOutcomes[o.id] = { at: o.at || '', grade: o.grade || '',
    fansDelta: fansDelta, fameDelta: fameDelta, headline: headline };
  save();
  return { ok: true, fans: S.fans, fame: S.fame,
    msg: '產業新聞與粉絲反應已更新' };
}
global.AstraIndustry = { config: CONFIG, data: { groups: GROUPS, works: WORKS, duos: DUOS },
  logic: { releaseWork: releaseWork, chartScore: chartScore, chartRank: chartRank,
    musicShow: musicShow, advanceComeback: advanceComeback, advanceFan: advanceFan,
    socialPost: socialPost, planTour: planTour,
    recordProjectOutcome: recordProjectOutcome },
  state: function () { return S; } };
if (typeof document === 'undefined') return;
var css = document.createElement('style');
css.textContent = '#aid-panel{position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99992;display:none;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box}' +
'#aid-card{background:#17102e;color:#f2ecff;border:1px solid #7a5fd0;border-radius:16px;max-width:920px;width:100%;max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box}' +
'.aid-muted{color:#c9bdf0;font-size:14px;line-height:1.6}.aid-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}' +
'.aid-tab,.aid-act{background:#2a1c52;color:#f2ecff;border:1px solid #7a5fd0;border-radius:10px;padding:8px 12px;cursor:pointer;margin:2px}' +
'.aid-tab.on{background:#5b3ea8}.aid-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}' +
'.aid-box{background:#201544;border:1px solid #4a3488;border-radius:12px;padding:12px}';
document.head.appendChild(css);
var panel = document.createElement('div'); panel.id = 'aid-panel'; panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', '偶像產業音樂與粉絲文化');
panel.innerHTML = '<div id="aid-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">產業與粉絲</h2><button class="aid-act" id="aid-close">關閉</button></div>' +
'<p class="aid-muted">星瀾國娛樂圈的日常：發行、榜單、舞台與 ORBIT</p>' +
'<div class="aid-tabs" id="aid-tabs"></div><div id="aid-body"></div><p class="aid-muted" id="aid-msg" role="status"></p></div>';
document.body.appendChild(panel);
panel.querySelector('#aid-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) { if (e.target === panel) panel.style.display = 'none'; });
var TABS = [['works','作品發行'],['comeback','回歸榜單'],['orbit','ORBIT周邊'],
  ['social','社群影音'],['tour','活動巡演'],['annual','頒獎年度']];
var cur = 'works';
function boxes(items) { return '<div class="aid-grid">' + items.map(function (x) {
  return '<div class="aid-box"><h4 style="margin:0 0 6px">' + esc(x[0]) + '</h4><p class="aid-muted">' +
    esc(x[1]) + '</p>' + (x[2] || '') + '</div>'; }).join('') + '</div>'; }
function msg(t) { panel.querySelector('#aid-msg').textContent = t; }
function render() {
  var tabs = panel.querySelector('#aid-tabs'); tabs.innerHTML = '';
  TABS.forEach(function (x) { var b = document.createElement('button');
    b.className = 'aid-tab' + (cur === x[0] ? ' on' : ''); b.textContent = x[1];
    b.onclick = function () { cur = x[0]; render(); }; tabs.appendChild(b); });
  var b = panel.querySelector('#aid-body');
  if (cur === 'works') {
    b.innerHTML = '<h3>FIRST ORBIT｜初軌（SE127.08.12 出道）</h3>' +
      boxes(WORKS.map(function (w) { return [w.title, w.role + '・' + w.singers +
        (S.released[w.id] ? '・已發行' : ''),
        '<button class="aid-act" data-rel="' + w.id + '">發行</button>']; })) +
      '<h3>作品種類與四團獨立發展</h3><p class="aid-muted">' + esc(WORK_TYPES.join('、')) + '</p>' +
      boxes(GROUPS.map(function (g) { return [g.name, '出道 ' + g.debut + '・粉絲 ' + g.fans]; })) +
      '<p class="aid-muted">實體專輯有不同版本，隨附的小卡是 ORBIT 收藏的樂趣之一。</p>';
    b.querySelectorAll('[data-rel]').forEach(function (x) { x.onclick = function () {
      msg(releaseWork(x.dataset.rel)); render(); }; });
  } else if (cur === 'comeback') {
    b.innerHTML = '<h3>回歸週期</h3><p class="aid-muted">目前：' + esc(COMEBACK[S.comebackStage]) + '</p>' +
      '<button class="aid-act" id="aid-cb">推進回歸</button>' +
      '<h3>音樂排行榜</h3><p class="aid-muted">' + esc(CHARTS.join('、')) +
      '<br>' + esc(chartRank()) + '</p>' +
      '<button class="aid-act" id="aid-promo">加強宣傳企劃</button>' +
      '<h3>音樂節目</h3><p class="aid-muted">出道、回歸、合作與年末舞台，每一次站上舞台都是新的考驗。</p>' +
      '<button class="aid-act" id="aid-show">參加本週舞台</button>';
    b.querySelector('#aid-cb').onclick = function () { msg(advanceComeback()); render(); };
    b.querySelector('#aid-promo').onclick = function () {
      if (S.promo >= 30) { msg('宣傳投入已達本期上限，榜單回到作品與舞台本身。'); return; }
      S.promo = Math.min(30, S.promo + 2); save();
      msg('宣傳企劃已加強，接下來就看作品和舞台本身了。'); render(); };
    b.querySelector('#aid-show').onclick = function () { msg(musicShow()); render(); };
  } else if (cur === 'orbit') {
    b.innerHTML = '<h3>ORBIT 粉絲俱樂部</h3><p class="aid-muted">目前：' +
      esc(FAN_STAGES[S.fanStage]) + '。身為經紀人，你在後台看著公告發出後的反應。</p>' +
      '<button class="aid-act" id="aid-fan">陪 ORBIT 走到下一階段</button>' +
      '<h3>應援棒設計會議</h3><p class="aid-muted">夏曜安：「可以做成星星的形狀嗎？」陸燼：「不要太大。」' +
      '白予澈：「星軌與標誌結合更有辨識度。」沈律衡：「先確認重量、續航和成本。」外觀與應援色還在會議桌上討論。</p>' +
      '<h3>官方周邊</h3>' + boxes(MERCH.map(function (m) {
        return [m, S.merch[m] ? '已企劃，準備中' : '成員也會參與設計',
          '<button class="aid-act" data-merch="' + esc(m) + '">企劃</button>']; }));
    b.querySelector('#aid-fan').onclick = function () { msg(advanceFan()); render(); };
    b.querySelectorAll('[data-merch]').forEach(function (x) { x.onclick = function () {
      S.merch[x.dataset.merch] = true; save(); render();
      msg('已企劃「' + x.dataset.merch + '」，樣品確認後就會公布。'); }; });
  } else if (cur === 'social') {
    b.innerHTML = '<h3>官方社群</h3><p class="aid-muted">' +
      esc(S.social.slice(-5).join('；') || '尚無動態') + '</p>' +
      '<button class="aid-act" id="aid-post">發布日常動態</button>' +
      '<p class="aid-muted">夏曜安宿舍甜點照：「今天的練習結束！」陸燼：「冰箱裡剩下那個也是你的？」' +
      '沈律衡：「已經被吃掉了。」白予澈：「先確認燼的房間。」</p>' +
      '<h3>ASTRA:ON 影音中心</h3>' + boxes(VIDEO_CATS.map(function (v) {
        return [v[0], v[1] + '（紀錄 ' + (S.video[v[0]] || 0) + '）',
          '<button class="aid-act" data-vid="' + v[0] + '">新增紀錄</button>']; })) +
      '<p class="aid-muted">團綜《OFF ORBIT》、直播聊天室、見面會簽名會整合於此與行程。</p>';
    b.querySelector('#aid-post').onclick = function () {
      msg(socialPost('成員日常動態', 'public')); render(); };
    b.querySelectorAll('[data-vid]').forEach(function (x) { x.onclick = function () {
      S.video[x.dataset.vid] = (S.video[x.dataset.vid] || 0) + 1; save(); render();
      msg(x.dataset.vid + ' 已新增一則影音紀錄。'); }; });
  } else if (cur === 'tour') {
    b.innerHTML = '<h3>演唱會與五城巡演</h3>' + boxes(CITIES.map(function (c) {
        return [c[0], c[1] + (S.tour[c[0]] ? '・已企劃' : ''),
          '<button class="aid-act" data-city="' + esc(c[0]) + '">企劃巡演</button>']; })) +
      '<h3>粉絲見面會與簽名會</h3><p class="aid-muted">專輯簽名・小型見面・問答・遊戲・生日・週年・城市巡迴；' +
      '你負責確認場地、流程與四人的休息時間。</p>' +
      '<button class="aid-act" id="aid-fanmeet">企劃見面會</button>' +
      '<p class="aid-muted">售票行政由公司執行，紀錄進星墨紀事。</p>';
    b.querySelectorAll('[data-city]').forEach(function (x) { x.onclick = function () {
      msg(planTour(x.dataset.city)); render(); }; });
    b.querySelector('#aid-fanmeet').onclick = function () {
      var firstMeet = !S.events['fanmeet'];
      S.events['fanmeet'] = (S.events['fanmeet'] || 0) + 1;
      if (firstMeet) S.archive.push('粉絲見面會企劃'); save(); render();
      msg('見面會已企劃：演出、問答、遊戲、合照與簽名，許星遙也早早排好假了。'); };
  } else {
    b.innerHTML = '<h3>年度頒獎</h3>' + boxes(AWARDS) +
      '<p class="aid-muted">AMA 年度最佳新人是今年的方向。</p>' +
      '<h3>個人發展</h3>' + boxes(SOLO) +
      '<h3>六組雙人與跨團</h3><p class="aid-muted">' + esc(DUOS.join('；')) +
      '。跨團：Aquila舞台、Pegasus音樂、Delphinus合唱、全藝人紀念曲、年末舞台。</p>' +
      '<h3>年度固定活動</h3>' + boxes(ANNUAL) +
      '<h3>產業紀事</h3><p class="aid-muted">' + esc(S.archive.slice(-8).join('；') || '尚無紀錄') + '</p>';
  }
}
function openPanel() { panel.style.display = 'flex'; render(); }
function inject() { if (document.getElementById('aid-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var btn = document.createElement('button'); btn.id = 'aid-entry'; btn.className = 'ab3-tab';
  btn.textContent = '產業粉絲'; btn.onclick = openPanel; host.appendChild(btn); }
var q = false;
new MutationObserver(function () { if (q) return; q = true;
  setTimeout(function () { q = false; inject(); }, 400); })
  .observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject); setTimeout(inject, 1000);
global.AstraIndustry.open = openPanel;
})(typeof window !== 'undefined' ? window : globalThis);
