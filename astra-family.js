/* ASTRA:INK 成員家庭、成長背景與家庭互動 (test only, APPROVED DRAFT).
   Candidate family names/ages/jobs/cities are PENDING, checked against
   SSOT astra-canon.js; never presented as canon. Same surname never
   implies kinship. Romance family-knowledge isolated per worldline.
   Independent save; never touches legacy saves, affection or 星墨. */
(function (global) {
'use strict';
var KEY = 'astra-family-v1';
var CONFIG = { candidate: true, ageBaseYear: null /* PENDING: 候選年齡基準年未定 */ };
/* memberId/name/定位/城市候選 from SSOT cities; people all PENDING */
var FAMILIES = [
 { memberId:'lujin', member:'陸燼', kind:'音樂世家', cityCandidate:'澄曜',
   note:'獨生子；家庭支持音樂創作與個人選擇，不強制繼承特定風格；與玩家自幼相識、雙方父母長期私人友誼（首次認識年齡地點 PENDING），非商業聯姻。',
   people:[
    { id:'fam-lujin-father', name:'陸承遠', relation:'父親', ageCandidate:53, jobCandidate:'資深音樂製作人、前樂團吉他手', trait:'直接隨性、重視音樂品質；對陸燼能力有信心，但不無條件認同處事方式' },
    { id:'fam-lujin-mother', name:'江映秋', relation:'母親', ageCandidate:50, jobCandidate:'聲樂教師、前職業歌手', trait:'親切幽默、觀察力強；熟悉陸燼與玩家的童年經歷' }],
   events:['童年照片','第一次接觸樂器','童年音樂約定','家庭聚餐','父親觀看團體演出','母親分享童年故事','帶新作品回家','重訪童年地點'] },
 { memberId:'baiyuche', member:'白予澈', kind:'古典音樂名門', cityCandidate:'晞和',
   note:'自幼古典音樂教育、重視藝術禮儀修養；父母不禁止流行音樂；明確私人界線，冷靜克制不解釋為缺乏關愛。白家是否認識玩家父母與姑姑 PENDING（知情表）；白予寧與顧清棠專業交集為候選，不得提前揭露家世。',
   people:[
    { id:'fam-bai-father', name:'白景衡', relation:'父親', ageCandidate:56, jobCandidate:'古典音樂指揮家', trait:'理性沉穩、重視專業紀律；尊重選擇但要求理解職涯方向' },
    { id:'fam-bai-mother', name:'蘇婉寧', relation:'母親', ageCandidate:53, jobCandidate:'鋼琴演奏家', trait:'優雅溫和細膩、音樂高標準；尊重個人空間' },
    { id:'fam-bai-sister', name:'白予寧', relation:'姊姊', ageCandidate:29, jobCandidate:'藝術策展及文化交流工作者', trait:'成熟敏銳幽默、擅長直接表達；偶爾調侃弟弟，有自己的事業生活' }],
   events:['家庭音樂會','童年鋼琴練習紀錄','古典與流行音樂討論','姊弟藝術展覽','邀請家人觀看演出','家庭茶會','與白予寧交流','家人發現情感變化'] },
 { memberId:'xiayaoan', member:'夏曜安', kind:'溫暖的普通家庭', cityCandidate:'霽洲',
   note:'家人支持夢想也關心健康與職涯穩定；非豪門、不以經濟悲劇塑造成就理由；玩家非監護人，夏曜安已成年獨立。',
   people:[
    { id:'fam-xia-father', name:'夏明哲', relation:'父親', ageCandidate:48, jobCandidate:'社區運動中心教練', trait:'開朗務實有耐心；支持運動與舞蹈興趣' },
    { id:'fam-xia-mother', name:'林晴芳', relation:'母親', ageCandidate:46, jobCandidate:'家庭烘焙工作室經營者', trait:'熱情親切、擅長料理烘焙；關心飲食休息' },
    { id:'fam-xia-sister', name:'夏晴羽', relation:'妹妹', ageCandidate:16, jobCandidate:'學生', minor:true, trait:'活潑直率、有自己的興趣、喜歡吐槽哥哥；未成年僅家庭學業日常內容' }],
   events:['童年舞蹈影片','父親陪伴練習','母親寄送自製甜點','妹妹收藏團體小卡','首次帶團員回家','海岸家庭旅行','家庭生日聚餐','父母觀看大型演出'] },
 { memberId:'shenluheng', member:'沈律衡', kind:'大型商業世家', cityCandidate:'璟川',
   note:'自幼商業管理財務教育；家庭曾期待進入集團，選擇偶像須說明長期規劃與意願，家人可保留但不無條件否定；不得因玩家家世自動取得沈家認同；沈家與璟庭合作 PENDING。',
   people:[
    { id:'fam-shen-father', name:'沈崇岳', relation:'父親', ageCandidate:57, jobCandidate:'大型企業集團董事長', trait:'沉穩嚴謹、重視承諾長期規劃；希望子女理解選擇的責任' },
    { id:'fam-shen-mother', name:'許若蘭', relation:'母親', ageCandidate:54, jobCandidate:'企業基金會負責人', trait:'成熟細膩、社交良好；關心但不過度干涉' },
    { id:'fam-shen-brother', name:'沈律謙', relation:'兄長', ageCandidate:31, jobCandidate:'家族企業高階主管', trait:'成熟務實有幽默感；理解弟弟，有自己的事業目標，非反派非繼承權競爭者' }],
   events:['家族晚餐','職涯選擇討論','兄弟私人談話','父母首次觀看舞台','家庭群組日常','分享個人音樂作品','家人理解偶像事業','家庭工作責任協調'] }
];
var TIMELINE = [
 ['SE126','招募組團：陸家童年友誼自然出現；白家音樂背景與宴會伏筆；夏家練習生轉籍適當出現；沈家職涯選擇關聯；不要求四家同階段全登場'],
 ['SE127','正式出道：家人訊息、觀看舞台、私人聚餐表達支持，反應各異'],
 ['SE128','新人成長：家庭了解偶像工作；返家、探班、私人活動'],
 ['SE129','個人發展：思考職涯未來；家庭給觀點，不代替決定人生'],
 ['SE130','三週年演唱會：家人依行程參與觀看，共同成長回收；不搶玩家觀眾席與終章核心']];
var PLACES = ['陸家住宅','陸承遠音樂工作室','白家住宅','白家音樂室','夏家住宅','家庭烘焙工作室','沈家住宅','沈氏企業辦公空間'];
var DAILY = ['個人工作行程','家庭聚餐','生日','節日活動','私人興趣','家庭群組','通訊互動','旅行','探班','觀看演出','贈送禮物'];
var ARCHIVE = ['童年照片','第一件樂器','家庭手寫留言','舞蹈練習影片','家庭聚餐照片','家庭旅行紀錄','父母觀看演出紀念物','成員分享的家庭故事'];
var RECORD_FIELDS = ['角色ID','正式姓名','年齡基準','出生日期','家庭關係','職業','居住城市','外貌','性格','興趣','個人生活','與玩家關係','首次登場','知情權限','公開資訊','私人資訊','戀愛世界線知情狀態','美術資產狀態'];
/* explicit kinship only; same surname => no relation */
var EXPLICIT_KIN = {};
FAMILIES.forEach(function (f) { f.people.forEach(function (p) {
  EXPLICIT_KIN[f.member + '|' + p.name] = p.relation + '（候選 PENDING）';
  EXPLICIT_KIN[p.name + '|' + f.member] = '家人（候選 PENDING）'; }); });
function relationOf(a, b) { return EXPLICIT_KIN[a + '|' + b] || null; }
function ageAt(person, year) { /* candidate age has no base year yet */
  if (!person || CONFIG.ageBaseYear == null || year == null) return null;
  return person.ageCandidate + (year - CONFIG.ageBaseYear); }
function defaultState() { return { worldline:'common', knowledge:{}, doneEvents:{}, archive:[] }; }
var S = defaultState();
try { var raw = global.localStorage && global.localStorage.getItem(KEY);
  if (raw) { var p = JSON.parse(raw);
    if (p && typeof p === 'object' && !Array.isArray(p)) {
      if (typeof p.worldline === 'string') S.worldline = p.worldline;
      if (p.knowledge && typeof p.knowledge === 'object' && !Array.isArray(p.knowledge)) S.knowledge = p.knowledge;
      if (p.doneEvents && typeof p.doneEvents === 'object' && !Array.isArray(p.doneEvents)) S.doneEvents = p.doneEvents;
      if (Array.isArray(p.archive)) S.archive = p.archive; } } } catch (e) {}
function save() { try { if (global.localStorage) global.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function know(wl, memberId) {
  S.knowledge[wl] = S.knowledge[wl] || {};
  S.knowledge[wl][memberId] = S.knowledge[wl][memberId] || { metFamily:false, romanceKnown:false };
  return S.knowledge[wl][memberId]; }
function meetFamily(memberId) {
  if (!FAMILIES.some(function (f) { return f.memberId === memberId; })) return '找不到這位成員的家庭資料。';
  var k = know('common', memberId);
  if (k.metFamily) return '已經以經紀人／朋友身分認識過家人，不重複結算。';
  k.metFamily = true; save();
  return '以經紀人／朋友身分認識家人（共同主線），不涉及戀愛知情。'; }
function setRomanceKnown(memberId, wl) { /* only that worldline; common untouched */
  if (!wl || wl === 'common') return '戀愛知情只能記在獨立戀愛世界線。';
  know(wl, memberId).romanceKnown = true; save();
  return '已記錄於該戀愛世界線；其他世界線與共同主線不受影響，不催婚、不強制婚姻同居生育。'; }
function romanceKnown(memberId, wl) { var k = S.knowledge[wl] && S.knowledge[wl][memberId];
  return !!(k && k.romanceKnown); }
function doEvent(memberId, ev) { var f = FAMILIES.filter(function (x) { return x.memberId === memberId; })[0];
  if (!f || f.events.indexOf(ev) < 0) return '事件不存在。';
  var id = memberId + ':' + ev; if (S.doneEvents[id]) return '已記錄，不重複結算。';
  S.doneEvents[id] = true; S.archive.push(f.member + '家庭・' + ev); save();
  return '已納入星墨紀事（家庭）：' + ev + '。私人童年資料守知情，粉絲社群不得自動取得。'; }
function aiContext() { return '家庭成員姓名年齡職業城市皆候選 PENDING，不得當正式設定；同姓不推親屬；' +
  '戀愛家庭知情依世界線隔離（目前 ' + S.worldline + '）；未成年僅家庭學業日常；不催婚不強制婚姻同居生育。'; }
var api = { CONFIG:CONFIG, FAMILIES:FAMILIES, TIMELINE:TIMELINE, PLACES:PLACES, DAILY:DAILY,
  ARCHIVE:ARCHIVE, RECORD_FIELDS:RECORD_FIELDS, relationOf:relationOf, ageAt:ageAt,
  meetFamily:meetFamily, setRomanceKnown:setRomanceKnown, romanceKnown:romanceKnown,
  doEvent:doEvent, aiContext:aiContext, state:function () { return S; } };
global.AstraFamily = api;
if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
if (typeof document === 'undefined') return;
/* ---- panel UI (test server) ---- */
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) {
  return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
var css = document.createElement('style'); css.id = 'astra-family-css';
css.textContent = '.afm-wrap{position:fixed;inset:0;z-index:99992;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:44px 10px 10px;box-sizing:border-box}' +
 '.afm-panel{width:min(1100px,100%);max-height:calc(100dvh - 64px);overflow:auto;background:linear-gradient(160deg,#241647,#120b2a);color:#f3efff;border:1px solid rgba(196,167,255,.5);border-radius:18px;padding:16px;box-sizing:border-box}' +
 '.afm-head{display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:-16px;background:#1d1240;padding:10px 0;z-index:2}' +
 '.afm-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.afm-tab,.afm-act{min-height:42px;padding:8px 14px;border-radius:999px;border:1px solid rgba(196,167,255,.55);background:rgba(88,62,160,.55);color:#fff;font-weight:700;cursor:pointer}' +
 '.afm-tab.on{background:#7c5cd6}.afm-grid{display:grid;grid-template-columns:1fr;gap:10px}' +
 '@media(min-width:768px){.afm-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1200px){.afm-grid{grid-template-columns:repeat(3,1fr)}}' +
 '.afm-card{border:1px solid rgba(196,167,255,.35);border-radius:14px;padding:12px;background:rgba(255,255,255,.05)}' +
 '.afm-muted{color:#cfc4f2;font-size:.9rem;line-height:1.6}.afm-msg{min-height:1.4em;color:#ffe9a8}';
document.head.appendChild(css);
var wrap = document.createElement('div'); wrap.className = 'afm-wrap'; wrap.id = 'afm-wrap';
wrap.innerHTML = '<div class="afm-panel" role="dialog" aria-label="成員家庭">' +
 '<div class="afm-head"><h2>成員家庭</h2><button class="afm-act" id="afm-close" style="min-width:76px">關閉</button></div>' +
 '<p class="afm-muted">家人會隨主線與關係慢慢認識；還沒見過的人，先不提前介紹。</p>' +
 '<div class="afm-tabs" id="afm-tabs"></div><p class="afm-msg" id="afm-msg"></p><div id="afm-body"></div></div>';
document.body.appendChild(wrap);
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
var TABS = [['fam','四人家庭'],['time','時間軸・場所'],['love','戀愛知情'],['arch','紀事・資料']];
var cur = 'fam';
function msg(t) { wrap.querySelector('#afm-msg').textContent = t; }
function cards(list) { return '<div class="afm-grid">' + list.map(function (c) {
  return '<div class="afm-card"><b>' + esc(c[0]) + '</b><p class="afm-muted">' + esc(c[1]) + '</p>' + (c[2] || '') + '</div>'; }).join('') + '</div>'; }
function render() {
  wrap.querySelector('#afm-tabs').innerHTML = TABS.map(function (t) {
    return '<button class="afm-tab' + (cur === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('');
  wrap.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { cur = b.dataset.tab; render(); }; });
  var b = wrap.querySelector('#afm-body');
  if (cur === 'fam' && !isProducerFlag()) {
    b.innerHTML = FAMILIES.map(function (f) {
      return '<div class="afm-card"><b>' + esc(f.member) + '的家人</b>' +
       '<p class="afm-muted">' + (S.knowledge && S.knowledge.common && S.knowledge.common[f.memberId] && S.knowledge.common[f.memberId].metFamily ? '已經認識了，之後的相處會記在紀事裡。' : '還沒正式認識，隨主線進度慢慢來。') + '</p>' +
       '<button class="afm-act" data-meet="' + f.memberId + '">以經紀人身分認識' + esc(f.member) + '家人</button></div>';
    }).join('');
    b.querySelectorAll('[data-meet]').forEach(function (x) { x.onclick = function () { msg(meetFamily(x.dataset.meet)); render(); }; });
  } else if (cur === 'fam') {
    b.innerHTML = FAMILIES.map(function (f) {
      return '<h3>' + esc(f.member) + '｜' + esc(f.kind) + '（所在地候選：' + esc(f.cityCandidate) + ' PENDING）</h3>' +
       '<p class="afm-muted">' + esc(f.note) + '</p>' +
       cards(f.people.map(function (p) { return [p.name + '（候選）・' + p.relation,
         '候選 ' + p.ageCandidate + ' 歲（基準年 PENDING）・' + p.jobCandidate + '（候選）｜' + p.trait]; })) +
       '<p>' + f.events.map(function (ev) { return '<button class="afm-act" data-ev="' + f.memberId + '|' + esc(ev) + '">' +
         (S.doneEvents[f.memberId + ':' + ev] ? '✓ ' : '') + esc(ev) + '</button>'; }).join(' ') + '</p>' +
       '<button class="afm-act" data-meet="' + f.memberId + '">以經紀人身分認識' + esc(f.member) + '家人</button>';
    }).join('');
    b.querySelectorAll('[data-ev]').forEach(function (x) { x.onclick = function () {
      var p = x.dataset.ev.split('|'); msg(doEvent(p[0], p[1])); render(); }; });
    b.querySelectorAll('[data-meet]').forEach(function (x) { x.onclick = function () { msg(meetFamily(x.dataset.meet)); }; });
  } else if (cur === 'time') {
    b.innerHTML = '<h3>家庭與主線時間軸</h3>' + cards(TIMELINE) +
     '<h3>家庭場所</h3>' + cards(PLACES.map(function (p) { return [p, '隨主線慢慢認識']; })) +
     '<h3>家庭日常</h3><p class="afm-muted">' + esc(DAILY.join('、')) + '。家人不會每天無條件聯絡，各自有自己的生活。</p>';
  } else if (cur === 'love') {
    b.innerHTML = '<p class="afm-muted">共同主線以經紀人／朋友認識家人；交往後家庭知情只記該戀愛世界線，切換不帶入共同劇情。家庭認同非強制門檻，不催婚、不強制婚姻同居生育。</p>' +
     FAMILIES.map(function (f) { return '<p><button class="afm-act" data-love="' + f.memberId + '">' + esc(f.member) +
       '世界線：家人已知交往（' + (romanceKnown(f.memberId, f.memberId) ? '已記錄' : '未記錄') + '）</button></p>'; }).join('') +
     (isProducerFlag() ? '<p class="afm-muted">同姓檢查：白予澈×白陽向＝' + (relationOf('白予澈','白陽向') || '無親屬關係') +
     '；沈律衡×沈禮司＝' + (relationOf('沈律衡','沈禮司') || '無') +
     '；沈律衡×沈蘭＝' + (relationOf('沈律衡','沈蘭') || '無') +
     '；玩家顧姓×顧蓮司＝' + (relationOf('顧','顧蓮司') || '無') + '。</p>' : '');
    b.querySelectorAll('[data-love]').forEach(function (x) { x.onclick = function () {
      msg(setRomanceKnown(x.dataset.love, x.dataset.love)); render(); }; });
  } else {
    b.innerHTML = '<h3>家庭紀事（星墨紀事）</h3>' + cards(ARCHIVE.map(function (a) { return [a, '私人家庭照片不公開']; })) +
     '<p class="afm-muted">已記錄：' + esc(S.archive.slice(-10).join('；') || '尚無') + '</p>' +
     (isProducerFlag() ? '<h3>正式資料欄位</h3><p class="afm-muted">' + esc(RECORD_FIELDS.join('、')) +
     '。年齡與星曆同步，候選年齡不套用所有年份。</p><p class="afm-muted">' + esc(aiContext()) + '</p>' : '');
  }
}
function openPanel() { wrap.style.display = 'flex'; render(); }
wrap.querySelector('#afm-close').onclick = function () { wrap.style.display = 'none'; };
wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.style.display = 'none'; });
function inject() { if (document.getElementById('afm-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var btn = document.createElement('button'); btn.id = 'afm-entry'; btn.className = 'ab3-tab';
  btn.textContent = '成員家庭'; btn.onclick = openPanel; host.appendChild(btn); }
var q = false;
new MutationObserver(function () { if (q) return; q = true;
  setTimeout(function () { q = false; inject(); }, 400); })
  .observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject); setTimeout(inject, 1000);
api.open = openPanel;
})(typeof window !== 'undefined' ? window : globalThis);
