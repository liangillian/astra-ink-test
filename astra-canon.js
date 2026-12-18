/* ASTRA:INK Single Source of Truth — canon data (test server).
   ALL pages and AI prompts must reference this file. Do not invent alternate
   names, ages, dates or terms elsewhere. Status fields mark DRAFT/PENDING. */
(function (global) {
'use strict';
var CANON = {
  version: '2026-12-18', status: 'APPROVED_DRAFT_WORLD',
  country: { name: '星瀾國', en: 'Astravia', era: '星曆', eraEn: 'Stellar Era (SE)' },
  cities: [
    { name: '澄曜', en: 'Celoria', role: '經濟娛樂中心，星蝕方舟娛樂總部、宿舍與主要生活圈', unlocked: true },
    { name: '璟川', en: 'Jinsara', role: '首都，政治文化中心', unlocked: false },
    { name: '霽洲', en: 'Avelora', role: '海濱度假城市', unlocked: false },
    { name: '霧嶺', en: 'Mistvale', role: '山林溫泉與冬季景觀', unlocked: false },
    { name: '晞和', en: 'Solenne', role: '藝術、音樂與人文城市', unlocked: false }
  ],
  company: { name: '星蝕方舟娛樂', en: 'ECLIPSE ARC Entertainment',
    departments: ['藝人經紀部', '音樂製作部', '行銷企劃部', '演出製作部', '藝人培訓部', '造型設計部', '財務行政部', '法務部'] },
  group: { name: 'ASTRA:INK', cn: '星墨軌跡', fandom: 'ORBIT', concept: '點燃黑夜，寫下星軌' },
  members: [
    { id: 'lujin', name: '陸燼', birth: 'SE104.11.18', height: 184, weight: 70, role: '主唱、Center', ages: { recruit: 21, debut: 22, thirdAnniversary: 25 }, core: '從習慣到心動', song: 'Velvet Eclipse' },
    { id: 'baiyuche', name: '白予澈', birth: 'SE103.01.17', height: 183, weight: 67, role: '隊長、製作人、副主唱', ages: { recruit: 23, debut: 24, thirdAnniversary: 27 }, core: '從欣賞到偏愛', song: 'Lunar Code' },
    { id: 'xiayaoan', name: '夏曜安', birth: 'SE107.07.18', height: 176, weight: 63, role: '主舞、門面', ages: { recruit: 19, debut: 20, thirdAnniversary: 23 }, core: '從信任到並肩', song: 'Shine Brighter' },
    { id: 'shenluheng', name: '沈律衡', birth: 'SE103.09.27', height: 187, weight: 76, role: '主 Rapper、低音', ages: { recruit: 22, debut: 23, thirdAnniversary: 26 }, core: '從理性到例外', song: 'Silent Crown' }
  ],
  album: { title: 'FIRST ORBIT／初軌', debutDate: 'SE127.08.12',
    tracks: ['Ink the Stars', 'Velvet Eclipse', 'Lunar Code', 'Shine Brighter', 'Silent Crown', 'Orbit Line'] },
  timeline: [
    ['SE125', 'Aquila 出道（月日 PENDING）'], ['SE126', 'ASTRA:INK 招募成立期（原則 8 月中旬–9/26）'],
    ['SE127.08.12', 'ASTRA:INK 正式出道'], ['SE128', '成長期、新人獎相關'], ['SE129', '發展期'], ['SE130.08.12', '三週年大型演唱會，呼應序章']
  ],
  hotel: { name: '璟庭酒店集團', en: 'JARDEN Hotels & Resorts' },
  family: { aunt: '裴靜嵐', father: '裴文謙', mother: '顧清棠', playerSurname: '顧' },
  terms: { archive: '星墨紀事 ASTRA:INK ARCHIVE', heartArchive: '心動紀事 HEART ARCHIVE', life: '星墨日常 ASTRA LIFE' },
  /* 成員家庭候選（PENDING）：姓名年齡職業城市未正式，核對後才可轉正式；同姓不推親屬 */
  familyCandidates: { status:'PENDING', ageBaseYear:null, families:[
    { memberId:'lujin', kind:'音樂世家', cityCandidate:'澄曜', people:[['陸承遠','父親',53],['江映秋','母親',50]] },
    { memberId:'baiyuche', kind:'古典音樂名門', cityCandidate:'晞和', people:[['白景衡','父親',56],['蘇婉寧','母親',53],['白予寧','姊姊',29]] },
    { memberId:'xiayaoan', kind:'溫暖的普通家庭', cityCandidate:'霽洲', people:[['夏明哲','父親',48],['林晴芳','母親',46],['夏晴羽','妹妹',16]] },
    { memberId:'shenluheng', kind:'大型商業世家', cityCandidate:'璟川', people:[['沈崇岳','父親',57],['許若蘭','母親',54],['沈律謙','兄長',31]] } ] },
  forbiddenAliases: { '星璃': '澄曜', '霧港': '璟川', '雪嶺': '霽洲', '璃砂': '霧嶺', '晨汐': '晞和', '星墨娛樂': '星蝕方舟娛樂', '春野佐': '江春佐', '裴景淮': '裴文謙', '企劃助理': '經紀人' }
};
function promptContext() {
  return '世界觀唯一依據（不得自創版本）：國家' + CANON.country.name + ' ' + CANON.country.en + '，紀年' + CANON.country.era + '。城市：' +
    CANON.cities.map(function (c) { return c.name + ' ' + c.en; }).join('、') + '。公司：' + CANON.company.name + '。團體：' + CANON.group.name + ' ' + CANON.group.cn + '，粉絲 ' + CANON.group.fandom + '。成員：' +
    CANON.members.map(function (m) { return m.name + '（' + m.birth + '，' + m.height + 'cm，' + m.role + '）'; }).join('；') +
    '。出道 ' + CANON.album.debutDate + '，專輯《' + CANON.album.title + '》。成員家庭姓名年齡職業城市皆候選 PENDING，不得當正式設定；同姓不推親屬。未確認設定標 PENDING，不得捏造。';
}
var api = { CANON: CANON, promptContext: promptContext };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraCanon = api;
})(typeof window !== 'undefined' ? window : globalThis);
