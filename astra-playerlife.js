/* ASTRA:INK 玩家個人生活、住宅與城市探索 (test only, APPROVED DRAFT).
   ASTRA LIFE extension; no duplicate life system. Candidate design/prices/
   festival names PENDING-configurable. Family identity gated by reveal
   stage; private life never auto-known by AI; romance worldline isolated.
   Independent save; never touches legacy saves, affection or 星墨. */
(function (global) {
'use strict';
var KEY = 'astra-playerlife-v1';
var CONFIG = { candidate: true, lifeCoinStart: 300, encounterBase: 0.35,
  encounterPrefBonus: 0.35, shopPrices: { general: 30, city: 60, season: 50,
  event: 80, keepsake: 100 } };
var ROOMS = [['玄關','回家第一眼'],['客廳','休息・節目・接待訪客'],
  ['開放式廚房','料理・飲品・生活事件'],['餐廳','日常用餐・朋友聚餐'],
  ['主臥室','休息・睡前互動'],['更衣室','服裝與造型管理'],
  ['浴室','放鬆日常'],['書房工作區','閱讀・工作紀錄・私人筆記'],
  ['陽台','觀景・夜晚聊天・特殊事件'],['收藏展示區','紀念品・照片・專輯・禮物']];
var STYLES = ['奶油輕奢','現代簡約','日系自然','法式復古','深色藝術','冬日暖居','星空主題'];
var FURNITURE = ['沙發','桌椅','床具','燈飾','地毯','窗簾','植物','掛畫','書架','收藏櫃','季節裝飾','紀念物件'];
var INTERESTS = ['音樂','閱讀','攝影','藝術','電影','料理','甜點','咖啡','運動','旅行','遊戲','時尚','花藝','天文','收藏'];
var VACATION = ['居家休息','城市探索','家庭聚餐','朋友聚會','購物','美食','藝術活動','運動','短途旅行','私人約會'];
var CITIES = [
  { id:'celoria', name:'澄曜 Celoria', role:'經濟娛樂都市', geo:'星瀾國中部平原的娛樂與商業中心', unlocked:true,
    places:['百貨商場','商業街','咖啡廳','高級餐廳','電影院','遊戲廳','運動中心','都市公園','書店','夜景觀景台','星蝕方舟娛樂','ASTRA:INK宿舍','玩家住宅'] },
  { id:'jinsara', name:'璟川 Jinsara', role:'首都文化歷史', geo:'星瀾國首都，老城與新樓並立', unlocked:false,
    places:['國家級美術館','歷史街區','古典音樂廳','藝術拍賣及展覽空間','精品商店','璟庭御邸','傳統茶館','大型表演場館'] },
  { id:'avelora', name:'霽洲 Avelora', role:'海岸度假海洋', geo:'星瀾國南邊海岸，海灘與海濱夜市', unlocked:false,
    places:['海灘','海岸步道','海景咖啡廳','水族館','海濱夜市','海岸音樂祭','璟庭海境度假村','海上活動及觀景區'] },
  { id:'mistvale', name:'霧嶺 Mistvale', role:'山區溫泉冬季', geo:'星瀾國北邊山區，霧、溫泉與雪景', unlocked:false,
    places:['溫泉街','山林步道','雪景觀景區','山間咖啡廳','冬季市集','璟庭雲泉','特色民宿','山區觀星地點'] },
  { id:'solenne', name:'晞和 Solenne', role:'音樂藝術創作', geo:'星瀾國西邊的藝術小城，書店與小型演出空間林立', unlocked:false,
    places:['音樂學院','獨立音樂店','黑膠唱片店','小型Live House','古典音樂廳','藝術工作室','手作商店','璟庭藝居','創作者聚集街區'] }
];
/* 城市逐步開放（2026-12-21 批准修訂，可配置）：廢除四城 ch06 同開。
   地圖可顯示五城名稱與地理定位；造訪依主線/通告/工作/旅行逐城
   開放——澄曜起始生活圈常開，晞和隨音樂創作工作（ch06）、
   璟川隨首都通告與大型場館行程（ch08）、霽洲隨海岸拍攝通告
   （ch10）、霧嶺隨出道後休假旅行（ch12）。未開放可看名稱地理，
   不可造訪、不曝光特殊場所；已探索/已解鎖（unlockCity 由通告/
   工作/旅行事件呼叫）不收回。 */
var CITY_REQ = { celoria: null, solenne: 'ch06', jinsara: 'ch08',
  avelora: 'ch10', mistvale: 'ch12' };
var CITY_OPEN_WHY = { celoria: '生活圈', solenne: '音樂創作工作',
  jinsara: '首都通告', avelora: '海岸拍攝通告', mistvale: '休假旅行' };
/* 特殊場所知情門檻：未認識前不顯示、不可探索（不劇透）。
   reveal＝家世揭露階段（1 酒店背景、2 董事長親屬）；chapter＝主線已讀。 */
var PLACE_REQ = {
  '星蝕方舟娛樂': { chapter: 'ch04' },
  'ASTRA:INK宿舍': { chapter: 'ch05' },
  '玩家住宅': {},
  '璟庭御邸': { reveal: 2 },
  '璟庭海境度假村': { reveal: 1 },
  '璟庭雲泉': { reveal: 1 },
  '璟庭藝居': { reveal: 1 }
};
if (global.AstraCanon) { /* SSOT names/order; places stay local content */
  var canonCities = global.AstraCanon.CANON.cities;
  CITIES.forEach(function (c, i) { if (canonCities[i]) c.name = canonCities[i].name + ' ' + canonCities[i].en; });
}
var PREF = { lujin:['唱片店','Live House','遊戲廳','黑膠唱片店','獨立音樂店'],
  baiyuche:['美術館','音樂廳','茶館','觀星','國家級美術館','古典音樂廳','傳統茶館','山區觀星地點'],
  xiayaoan:['甜點店','運動中心','遊樂園','攝影','都市公園'],
  shenluheng:['咖啡廳','書店','爵士','腕錶店','海景咖啡廳','山間咖啡廳'] };
var MEMBERS = [['lujin','陸燼'],['baiyuche','白予澈'],['xiayaoan','夏曜安'],['shenluheng','沈律衡']];
var SHOPS = ['服飾店','精品店','飾品店','咖啡廳','甜點店','餐廳','花店','書店','音樂商店','家具店','禮品店','便利商店','旅行紀念品店','官方偶像周邊店'];
var GOODS = [['general','一般商品'],['city','城市限定商品'],['season','季節商品'],['event','活動商品'],['keepsake','紀念商品']];
var WARDROBE = ['工作服裝','商務正式服裝','日常休閒服裝','晚宴服裝','旅行服裝','季節服裝','約會服裝','特殊活動服裝'];
var MEMBER_WARDROBE = ['宿舍日常','公司工作','練習服','舞台服','私服','正式禮服','季節服裝','專輯概念服裝','旅行服裝','特殊世界觀服裝'];
var FRIENDS = [['唐小葵','服裝、工作與生活話題'],['林知夏','主管之外，適當情境的職涯建議'],
  ['徐可昕','工作夥伴逐漸成為互相信任的朋友'],['大學同學','畢業後還保持聯絡，偶爾約出來吃飯'],
  ['童年朋友','從小一起長大，聊起以前總是停不下來']];
var FAMILY_ACTS = ['回家吃飯','家庭聚餐','父母生日','節日團聚','陪母親看展覽','與父親討論工作','與姑姑私人聚餐','家庭旅行','酒店活動'];
var VISITS = { lujin:'一起聽音樂・客廳打遊戲・帶外食・聊以前・分享未完成的歌',
  baiyuche:'帶茶或書・欣賞收藏・分享音樂・看展覽資料・陽台聊天',
  xiayaoan:'帶甜點・看電影・玩遊戲・研究料理・拍生活照片',
  shenluheng:'喝咖啡・討論生活未來・合理生活協助・準備晚餐・音樂閱讀' };
var TRIPS = ['玩家獨自旅行','朋友旅行','家庭旅行','ASTRA:INK團體旅行','工作出差','團體巡演','戀人旅行','公司員工旅行'];
var SEASONS = [['春季','花季・春日市集・野餐・輕旅行・戶外攝影'],
  ['夏季','海岸旅行・音樂祭・夏日夜市・水上活動・出道週年'],
  ['秋季','藝術展覽・秋日街景・音樂活動・咖啡閱讀・山區旅行'],
  ['冬季','雪景・溫泉・冬季市集・節日裝飾・年末演出・室內聚會']];
var FESTIVALS = ['新年','情人節','春季花祭','夏日祭典','秋季藝術節','冬季燈光節','年末節慶','成員生日','團體週年','玩家生日','戀愛紀念日'];
var ARCHIVE_CATS = ['我的生活','城市足跡','家庭回憶','朋友時光','旅行紀錄','工作成就','戀愛紀事','收藏物件'];
function defaults() { return { style:'奶油輕奢', rooms:{}, furniture:{}, display:{},
  interests:{}, vacation:{}, city:'celoria', explored:{}, encounters:{},
  lifeCoins:CONFIG.lifeCoinStart, purchases:{}, wardrobe:{}, friends:{},
  revealStage:0, family:{}, visits:{}, trips:{}, season:'春季', festivals:{},
  archive:[], shared:[], sharedMemories:[], log:[] }; }
function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!s || typeof s !== 'object' || Array.isArray(s)) return defaults();
  var d = defaults(); Object.keys(d).forEach(function (k) { var v = s[k]; if (v === undefined) return;
    if (Array.isArray(d[k])) { if (Array.isArray(v)) d[k] = v; }
    else if (d[k] && typeof d[k] === 'object') { if (v && typeof v === 'object' && !Array.isArray(v)) d[k] = v; }
    else if (typeof d[k] === 'number') { if (typeof v === 'number' && isFinite(v)) d[k] = v; }
    else if (typeof v === typeof d[k]) d[k] = v; });
  d.lifeCoins = Math.max(0, d.lifeCoins);
  d.revealStage = Math.max(0, Math.min(2, d.revealStage | 0));
  return d; } catch (e) { return defaults(); } }
var S = (typeof localStorage !== 'undefined') ? load() : defaults();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
  return { '&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;' }[c]; }); }
function seedOf(str) { var h = 0; for (var i = 0; i < str.length; i++)
  h = (h * 31 + str.charCodeAt(i)) >>> 0; return h % 1000 / 1000; }
function currentWorldline() { try {
  var core = JSON.parse(localStorage.getItem('astra-core-v2') || 'null');
  return (core && core.currentWorldline) || 'common'; } catch (e) { return 'common'; } }
function setStyle(style) { if (STYLES.indexOf(style) < 0) return '未知風格';
  S.style = style; save(); return '住宅換上了「' + style + '」的風格，回家推開門的感覺都不一樣了。'; }
function toggleInterest(name) { if (INTERESTS.indexOf(name) < 0) return '未知興趣';
  S.interests[name] = !S.interests[name]; save();
  return S.interests[name] ? '已把「' + name + '」記為你的興趣。'
    : '已取消「' + name + '」。'; }
function readChapters() {
  try {
    if (global.AstraStoryProgress && typeof localStorage !== 'undefined') {
      var v = global.AstraStoryProgress.legacyView(localStorage);
      if (v && Array.isArray(v.read)) return v.read;
    }
    if (typeof localStorage !== 'undefined') {
      var p = JSON.parse(localStorage.getItem(
        'astra-storynew-progress-v1') || 'null');
      if (p && Array.isArray(p.read)) return p.read;
    }
  } catch (e) {}
  return [];
}
function cityOpen(city, readOverride) {
  if (!city) return false;
  if (city.unlocked || S.explored[city.id + ':unlock']) return true;
  /* 已去過的城市不收回 */
  var prefix = city.id + '/';
  if (Object.keys(S.explored).some(function (k) {
    return k.indexOf(prefix) === 0; })) return true;
  var req = CITY_REQ[city.id];
  if (!req) return true;
  return (readOverride || readChapters()).indexOf(req) >= 0;
}
function cityOpenByName(name) {
  var city = CITIES.filter(function (c) { return c.name === name; })[0];
  return cityOpen(city);
}
/* 地圖顯示：五城名稱與地理定位可見；未開放只標尚未造訪，
   不列場所、不曝光特殊地點。 */
function cityDisplay(city, readOverride) {
  var open = cityOpen(city, readOverride);
  return { open: open, title: city.name,
    sub: city.role + (city.geo ? '・' + city.geo : '') +
      (open ? '' : '（尚未造訪，等行程走到那裡）'),
    places: open ? visiblePlaces(city, readOverride) : [] };
}
function placeVisible(place, readOverride) {
  var req = PLACE_REQ[place];
  if (!req) return true;
  if (req.reveal && S.revealStage < req.reveal) return false;
  if (req.chapter &&
      (readOverride || readChapters()).indexOf(req.chapter) < 0 &&
      !Object.keys(S.explored).some(function (k) {
        return k.slice(-place.length - 1) === '/' + place; }))
    return false;
  return true;
}
function visiblePlaces(city, readOverride) {
  return city.places.filter(function (p) {
    return placeVisible(p, readOverride); });
}
function planVacation(act) { if (VACATION.indexOf(act) < 0) return '未知休假活動';
  S.vacation[act] = (S.vacation[act] || 0) + 1; save();
  return '休假安排好了：「' + act + '」。這一天只屬於你自己。'; }
/* Encounter: conditional + weighted, never guaranteed, solo exploration valid. */
function explore(cityId, place, dateStr) {
  var city = CITIES.filter(function (c) { return c.id === cityId; })[0];
  if (!city) return '找不到城市';
  if (!cityOpen(city))
    return city.name + '還沒排進行程，等通告、工作或旅行走到那裡再慢慢逛。';
  if (city.places.indexOf(place) < 0 || !placeVisible(place))
    return '這個場所還沒認識，先從熟悉的街道逛起。';
  var key = cityId + '/' + place; var firstVisit = !S.explored[key];
  S.explored[key] = (S.explored[key] || 0) + 1;
  if (firstVisit) S.lifeCoins += 15; /* 首次探索生活幣（候選），商店不致死局 */
  var day = dateStr || new Date().toISOString().slice(0, 10);
  var found = [], foundIds = [];
  MEMBERS.forEach(function (m) {
    var pref = (PREF[m[0]] || []).some(function (p) { return place.indexOf(p) >= 0 || p.indexOf(place) >= 0; });
    var p = CONFIG.encounterBase + (pref ? CONFIG.encounterPrefBonus : 0);
    if (seedOf(day + key + m[0]) < p) { found.push(m[1]); foundIds.push(m[0]); }
  });
  if (found.length) { S.encounters[key] = found.join('、'); }
  if (firstVisit) S.archive.push('城市足跡：' + city.name + '・' + place);
  /* 共同記憶（2026-12-21 施工）：只有真的偶遇、一起經歷過的事才寫入，
     並標記在場成員——聊天時只有在場的人記得（batch3 依 members 過濾）。
     一個人探索是私人生活，不寫共同記憶、不自動被任何人知道。
     同日同地同人去重，上限 100 筆。 */
  var remembered = false;
  if (found.length) {
    var memKey = day + '|' + key + '|' + foundIds.join(',');
    if (!S.sharedMemories.some(function (e) { return e && e.key === memKey; })) {
      S.sharedMemories.push({ key: memKey, at: day, city: city.name, place: place,
        members: foundIds.slice(),
        text: day + ' 在' + city.name + '的' + place + '偶遇' + found.join('、') + '，一起逛了一會兒' });
      if (S.sharedMemories.length > 100)
        S.sharedMemories = S.sharedMemories.slice(-100);
      remembered = true;
    }
  }
  save();
  var earn = firstVisit ? '（首次探索，生活幣 +15）' : '';
  return (found.length ? '在' + place + '偶遇' + found.join('、') + '，他剛好也來這裡。' +
      (remembered ? '這件事已經記進你們的共同回憶。' : '')
    : '一個人慢慢逛了' + place + '，悠閒地度過一段自己的時間。') + earn;
}
function unlockCity(cityId) { var city = CITIES.filter(function (c) { return c.id === cityId; })[0];
  if (!city) return '找不到城市'; S.explored[cityId + ':unlock'] = true; save();
  return city.name + ' 已開放探索。'; }
function earnLifeCoins(n, why) { n = Math.max(0, Math.min(100, parseInt(n, 10) || 0));
  S.lifeCoins += n; save(); return '生活幣 +' + n + (why ? '（' + why + '）' : '') + '，目前 ' + S.lifeCoins + '。'; }
function buy(kind, shop) { var price = CONFIG.shopPrices[kind];
  if (price === undefined || SHOPS.indexOf(shop) < 0) return '未知商品或商店';
  if (S.lifeCoins < price) return '生活幣不足（需 ' + price + '）。去探索新場所走走，就能再賺一些。';
  S.lifeCoins -= price; var key = shop + '/' + kind;
  S.purchases[key] = (S.purchases[key] || 0) + 1; save();
  var label = (GOODS.filter(function (g) { return g[0] === kind; })[0] || [kind, kind])[1];
  return '在' + shop + '買了' + label + '，花生活幣 ' + price + '，剩 ' + S.lifeCoins + '。'; }
function familyVisible() { return S.revealStage >= 1; }
function familyAct(act) { if (!familyVisible())
    return '家裡的事，等時機到了再慢慢說。';
  if (FAMILY_ACTS.indexOf(act) < 0) return '未知家庭活動';
  S.family[act] = (S.family[act] || 0) + 1;
  if(S.archive.indexOf('家庭回憶：' + act)<0)S.archive.push('家庭回憶：' + act); if(S.archive.length>200)S.archive=S.archive.slice(-200); save();
  return act + '完成。飯桌上聊了好多，時間一下子就過去了。'; }
function setReveal(stage) { S.revealStage = Math.max(0, Math.min(2, stage | 0)); save();
  return '已記錄。'; }
function inviteVisit(memberId, consent) { var m = MEMBERS.filter(function (x) { return x[0] === memberId; })[0];
  if (!m) return '未知成員';
  if (!consent) return m[1] + '在門口等你點頭，才會進來。';
  S.visits[memberId] = (S.visits[memberId] || 0) + 1; save();
  return m[1] + '來拜訪：' + VISITS[memberId] + '。'; }
function planTrip(kind, cityId) { if (TRIPS.indexOf(kind) < 0) return '未知旅行種類';
  var city = CITIES.filter(function (c) { return c.id === cityId; })[0];
  if (!city) return '找不到目的地';
  if (!cityOpen(city))
    return city.name + '還沒排進行程，這趟旅行先緩一緩。';
  var wl = kind === '戀人旅行' ? currentWorldline() : 'common';
  if (kind === '戀人旅行' && wl === 'common') return '戀人旅行，等你們正式交往之後再一起規劃吧。';
  var key = kind + '/' + cityId + '/' + wl;
  S.trips[key] = (S.trips[key] || 0) + 1;
  S.archive.push('旅行紀錄：' + kind + '・' + city.name);
  save();
  return kind + '前往' + city.name + '已安排：住宿和想去的地方都先記下來了。'; }
function displayItem(item, worldline) { var wl = worldline || 'common';
  S.display[item] = wl; save();
  return '「' + item + '」已經擺上展示區，每天回家都能看到。'; }
function visibleDisplay(worldline) { var wl = worldline || currentWorldline();
  return Object.keys(S.display).filter(function (k) {
    return S.display[k] === 'common' || S.display[k] === wl; }); }
function shareLife(text) { var t = String(text).slice(0, 200);
  if (S.shared.indexOf(t) >= 0) return '這件事已經主動分享過了。';
  S.shared.push(t); save();
  return '已經分享出去了，他們會知道這件事。'; }
/* AI context: only chosen interests + shared + common archive; family gated;
   romance items only in their worldline; never surveillance. */
function aiContext(worldline) { var wl = worldline || currentWorldline();
  var lines = ['玩家有獨立生活與職涯，不全圍繞成員。'];
  var ints = INTERESTS.filter(function (i) { return S.interests[i]; });
  if (ints.length) lines.push('玩家主動選擇的興趣：' + ints.join('、'));
  if (S.shared.length) lines.push('玩家主動分享過：' + S.shared.slice(-5).join('；'));
  var arch = S.archive.filter(function (a) {
    if (!familyVisible() && a.indexOf('家庭') >= 0) return false;
    if (a.indexOf('世界線') >= 0 && a.indexOf(wl + '世界線') < 0) return false;
    return true; }).slice(-5);
  if (arch.length) lines.push('已發生的共同/公開紀錄：' + arch.join('；'));
  var mem = S.sharedMemories.slice(-5).map(function (e) { return e && e.text; })
    .filter(Boolean);
  if (mem.length) lines.push('一起經歷過的共同回憶（只有在場的人記得）：' + mem.join('；'));
  if (!familyVisible()) lines.push('不得提及或暗示玩家家世、父母與董事長親屬關係。');
  lines.push('不得假設玩家去了哪裡、買了什麼、與誰見面；私人行程不需報備。');
  return lines.join('\n'); }
global.AstraPlayerLife = { config: CONFIG,
  data: { rooms: ROOMS, styles: STYLES, cities: CITIES, interests: INTERESTS },
  logic: { setStyle: setStyle, toggleInterest: toggleInterest, planVacation: planVacation,
    explore: explore, unlockCity: unlockCity, buy: buy, familyAct: familyAct,
    cityOpen: cityOpen, cityOpenByName: cityOpenByName,
    cityDisplay: cityDisplay, CITY_REQ: CITY_REQ, CITY_OPEN_WHY: CITY_OPEN_WHY,
    PLACE_REQ: PLACE_REQ, placeVisible: placeVisible,
    visiblePlaces: visiblePlaces, readChapters: readChapters,
    setReveal: setReveal, inviteVisit: inviteVisit, planTrip: planTrip,
    displayItem: displayItem, visibleDisplay: visibleDisplay, shareLife: shareLife, earnLifeCoins: earnLifeCoins,
    sharedMemories: function () { return S.sharedMemories.slice(); },
    aiContext: aiContext }, state: function () { return S; } };
if (typeof document === 'undefined') return;
var css = document.createElement('style');
css.textContent = '#apl-panel{position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99992;display:none;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box}' +
'#apl-card{background:#17102e;color:#f2ecff;border:1px solid #7a5fd0;border-radius:16px;max-width:920px;width:100%;max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box}' +
'.apl-muted{color:#c9bdf0;font-size:14px;line-height:1.6}.apl-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}' +
'.apl-tab,.apl-act{background:#2a1c52;color:#f2ecff;border:1px solid #7a5fd0;border-radius:10px;padding:8px 12px;cursor:pointer;margin:2px}' +
'.apl-tab.on{background:#5b3ea8}.apl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}' +
'.apl-box{background:#201544;border:1px solid #4a3488;border-radius:12px;padding:12px}';
document.head.appendChild(css);
var panel = document.createElement('div'); panel.id = 'apl-panel'; panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', '玩家個人生活住宅與城市探索');
panel.innerHTML = '<div id="apl-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">玩家生活</h2><button class="apl-act" id="apl-close">關閉</button></div>' +
'<p class="apl-muted">澄曜的家・下班後屬於自己的小天地</p>' +
'<div class="apl-tabs" id="apl-tabs"></div><div id="apl-body"></div><p class="apl-muted" id="apl-msg" role="status"></p></div>';
document.body.appendChild(panel);
panel.querySelector('#apl-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) { if (e.target === panel) panel.style.display = 'none'; });
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
var TABS = [['home','住宅布置'],['city','五城探索'],['shop','商店衣櫃'],
  ['social','朋友家庭'],['trip','旅行節日'],['archive','生活紀事']];
var cur = 'home';
function boxes(items) { return '<div class="apl-grid">' + items.map(function (x) {
  return '<div class="apl-box"><h4 style="margin:0 0 6px">' + esc(x[0]) + '</h4><p class="apl-muted">' +
    esc(x[1]) + '</p>' + (x[2] || '') + '</div>'; }).join('') + '</div>'; }
function msg(t) { panel.querySelector('#apl-msg').textContent = t; }
function render() {
  var tabs = panel.querySelector('#apl-tabs'); tabs.innerHTML = '';
  TABS.forEach(function (x) { var b = document.createElement('button');
    b.className = 'apl-tab' + (cur === x[0] ? ' on' : ''); b.textContent = x[1];
    b.onclick = function () { cur = x[0]; render(); }; tabs.appendChild(b); });
  var b = panel.querySelector('#apl-body');
  if (cur === 'home') {
    b.innerHTML = '<h3>澄曜住宅</h3>' +
      '<p class="apl-muted">目前風格：' + esc(S.style) + '。陽台看得到澄曜的夜景。</p>' +
      STYLES.map(function (s) { return '<button class="apl-act" data-style="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') +
      boxes(ROOMS) + '<h3>家具與展示</h3><p class="apl-muted">' + esc(FURNITURE.join('、')) +
      '<br>展示中：' + esc(visibleDisplay().join('、') || '尚無') + '</p>' +
      '<button class="apl-act" id="apl-disp">展示首張專輯</button>' +
      '<h3>興趣</h3>' +
      INTERESTS.map(function (i) { return '<button class="apl-act" data-int="' + esc(i) + '">' +
        (S.interests[i] ? '✓ ' : '') + esc(i) + '</button>'; }).join('') +
      '<h3>休假</h3>' + VACATION.map(function (v) {
        return '<button class="apl-act" data-vac="' + esc(v) + '">' + esc(v) + '</button>'; }).join('');
    b.querySelectorAll('[data-style]').forEach(function (x) { x.onclick = function () { msg(setStyle(x.dataset.style)); render(); }; });
    b.querySelectorAll('[data-int]').forEach(function (x) { x.onclick = function () { msg(toggleInterest(x.dataset.int)); render(); }; });
    b.querySelectorAll('[data-vac]').forEach(function (x) { x.onclick = function () { msg(planVacation(x.dataset.vac)); render(); }; });
    b.querySelector('#apl-disp').onclick = function () { msg(displayItem('首張專輯《FIRST ORBIT》')); render(); };
  } else if (cur === 'city') {
    b.innerHTML = '<h3>星瀾國五大城市</h3>' + boxes(CITIES.map(function (c) {
      var disp = cityDisplay(c), open = disp.open;
      return [disp.title, disp.sub,
        open ? disp.places.slice(0, 6).map(function (p) {
          return '<button class="apl-act" data-place="' + esc(c.id + '|' + p) + '">' + esc(p) + '</button>'; }).join('')
          : (isProducerFlag() ? '<button class="apl-act" data-unlock="' + c.id + '">測試解鎖</button>' : '<span class="apl-muted">尚未造訪</span>')];
    })) + '<p class="apl-muted">在街角遇見誰要看緣分；一個人逛街，也很自在。</p>';
    b.querySelectorAll('[data-place]').forEach(function (x) { x.onclick = function () {
      var parts = x.dataset.place.split('|'); msg(explore(parts[0], parts[1])); render(); }; });
    b.querySelectorAll('[data-unlock]').forEach(function (x) { x.onclick = function () { msg(unlockCity(x.dataset.unlock)); render(); }; });
  } else if (cur === 'shop') {
    b.innerHTML = '<h3>城市商店（生活幣 ' + S.lifeCoins + '）</h3>' +
      boxes(SHOPS.map(function (s) { return [s, '一般/城市限定/季節/活動/紀念',
        '<button class="apl-act" data-shop="' + esc(s) + '">買一般商品</button>']; })) +
      '<h3>你的衣櫃</h3><p class="apl-muted">' + esc(WARDROBE.join('、')) + '。</p>' +
      WARDROBE.map(function (w) { return '<button class="apl-act" data-ward="' + esc(w) + '">' +
        (S.wardrobe[w] ? '✓ ' : '') + esc(w) + '</button>'; }).join('') +
      '<h3>成員服裝收藏</h3><p class="apl-muted">' + esc(MEMBER_WARDROBE.join('、')) + '。</p>';
    b.querySelectorAll('[data-shop]').forEach(function (x) { x.onclick = function () { msg(buy('general', x.dataset.shop)); render(); }; });
    b.querySelectorAll('[data-ward]').forEach(function (x) { x.onclick = function () {
      S.wardrobe[x.dataset.ward] = !S.wardrobe[x.dataset.ward]; save(); render();
      msg('衣櫃「' + x.dataset.ward + '」已整理好。'); }; });
  } else if (cur === 'social') {
    b.innerHTML = '<h3>朋友與私人社交</h3>' + boxes(FRIENDS.map(function (f) {
        return [f[0], f[1], '<button class="apl-act" data-friend="' + esc(f[0]) + '">下午茶</button>']; })) +
      '<h3>家庭生活</h3>' +
      (familyVisible() ? FAMILY_ACTS.map(function (a) {
          return '<button class="apl-act" data-fam="' + esc(a) + '">' + esc(a) + '</button>'; }).join('') +
        '<p class="apl-muted">姑姑：「我也不想休假還要聽員工回報。」「那妳先把手機放下來吃飯。」</p>'
        : '<p class="apl-muted">家裡的事，等時機到了再慢慢說。</p>') +
      (isProducerFlag() ? '<button class="apl-act" id="apl-reveal">測試推進揭露階段</button>' : '') +
      '<h3>邀請成員來坐坐</h3>' + MEMBERS.map(function (m) {
        return '<button class="apl-act" data-visit="' + m[0] + '">邀請' + m[1] + '</button>'; }).join('');
    b.querySelectorAll('[data-friend]').forEach(function (x) { x.onclick = function () {
      S.friends[x.dataset.friend] = (S.friends[x.dataset.friend] || 0) + 1; save(); render();
      msg('和' + x.dataset.friend + '喝了下午茶，聊了很多近況。'); }; });
    b.querySelectorAll('[data-fam]').forEach(function (x) { x.onclick = function () { msg(familyAct(x.dataset.fam)); render(); }; });
    var rv = b.querySelector('#apl-reveal'); if (rv) rv.onclick = function () { msg(setReveal(S.revealStage + 1)); render(); };
    b.querySelectorAll('[data-visit]').forEach(function (x) { x.onclick = function () { msg(inviteVisit(x.dataset.visit, true)); render(); }; });
  } else if (cur === 'trip') {
    b.innerHTML = '<h3>旅行</h3>' + boxes(TRIPS.map(function (t) {
        return [t, '住宿、行程與想帶回來的紀念品',
          '<button class="apl-act" data-trip="' + esc(t) + '">去澄曜</button>']; })) +
      '<h3>四季城市變化</h3>' + boxes(SEASONS) +
      '<h3>節日</h3>' +
      FESTIVALS.map(function (f) { return '<button class="apl-act" data-fest="' + esc(f) + '">' +
        (S.festivals[f] ? '✓ ' : '') + esc(f) + '</button>'; }).join('');
    b.querySelectorAll('[data-trip]').forEach(function (x) { x.onclick = function () { msg(planTrip(x.dataset.trip, 'celoria')); render(); }; });
    b.querySelectorAll('[data-fest]').forEach(function (x) { x.onclick = function () {
      var firstFest = !S.festivals[x.dataset.fest];
      S.festivals[x.dataset.fest] = true;
      if (firstFest) S.archive.push('節日：' + x.dataset.fest); save(); render();
      msg(x.dataset.fest + '已記進生活紀事。'); }; });
  } else {
    b.innerHTML = '<h3>生活紀事</h3><p class="apl-muted">分類：' +
      esc(ARCHIVE_CATS.join('、')) + '<br>' + esc(S.archive.slice(-10).join('；') || '尚無紀錄') + '</p>' +
      '<button class="apl-act" id="apl-share">主動分享今天看展</button>' +
      (isProducerFlag() ? '<h3>AI 知情預覽</h3><p class="apl-muted">' + esc(aiContext()).replace(/\n/g, '<br>') + '</p>' : '') +
      '<p class="apl-muted">家會一直在這裡等你回來。</p>';
    b.querySelector('#apl-share').onclick = function () { msg(shareLife('今天休假去看展覽')); render(); };
  }
}
function openPanel() { panel.style.display = 'flex'; render(); }
function inject() { if (document.getElementById('apl-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var btn = document.createElement('button'); btn.id = 'apl-entry'; btn.className = 'ab3-tab';
  btn.textContent = '玩家生活'; btn.onclick = openPanel; host.appendChild(btn); }
var q = false;
new MutationObserver(function () { if (q) return; q = true;
  setTimeout(function () { q = false; inject(); }, 400); })
  .observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject); setTimeout(inject, 1000);
global.AstraPlayerLife.open = openPanel;
})(typeof window !== 'undefined' ? window : globalThis);
