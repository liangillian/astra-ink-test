/* ASTRA:INK Single Source of Truth — canon data (test server).
   ALL pages and AI prompts must reference this file. Do not invent alternate
   names, ages, dates or terms elsewhere. Status fields mark DRAFT/PENDING. */
(function (global) {
'use strict';
var CANON = {
  version: '2026-12-18',
  country: { name: '星瀾國', en: 'Astravia', era: '星曆', eraEn: 'Stellar Era (SE)' },
  cities: [
    { name: '澄曜', en: 'Celoria', role: '經濟娛樂中心，星蝕方舟娛樂總部、宿舍與主要生活圈', unlocked: true },
    { name: '璟川', en: 'Jinsara', role: '首都，政治文化中心', unlocked: false },
    { name: '霽洲', en: 'Avelora', role: '海濱度假城市', unlocked: false },
    { name: '霧嶺', en: 'Mistvale', role: '山林溫泉與冬季景觀', unlocked: false },
    { name: '晞和', en: 'Solenne', role: '藝術、音樂與人文城市', unlocked: false }
  ],
  company: { name: '星蝕方舟娛樂', en: 'ECLIPSE ARC Entertainment',
    departments: ['藝人經紀部', '音樂製作部', '行銷企劃部', '演出製作部', '藝人培訓部', '造型設計部', '財務行政部', '法務部'],
    /* 八部門對接人（2026-12-21 核既有文件統一，不重創）：
       status=confirmed 為蓮 2026-12-18 已確認衝突項；DRAFT 為職員設定
       待最終審核；PENDING_HEAD 表示部門主管未定名、對接人非主管，
       不得在文案/UI 把對接人寫成部門主管（高翔明文不任主管）。 */
    departmentLeads: [
      { id: 'agency', department: '藝人經紀部', contact: '林知夏', title: '藝人經紀部主管', status: 'confirmed' },
      { id: 'music', department: '音樂製作部', contact: '程曼音', title: '音樂總監', status: 'DRAFT' },
      { id: 'marketing', department: '行銷企劃部', contact: '方以諾', title: '行銷企劃部主管', status: 'confirmed' },
      { id: 'stage', department: '演出製作部', contact: '陳柏哲', title: '舞台監督', status: 'PENDING_HEAD' },
      { id: 'training', department: '藝人培訓部', contact: '高翔', title: '舞蹈指導老師', status: 'PENDING_HEAD' },
      { id: 'styling', department: '造型設計部', contact: '唐小葵', title: '造型師', status: 'PENDING_HEAD' },
      { id: 'finance', department: '財務行政部', contact: '梁承岳', title: '財務行政主管', status: 'DRAFT' },
      { id: 'legal', department: '法務部', contact: '許言寧', title: '法務主管', status: 'DRAFT' }
    ] },
  group: { name: 'ASTRA:INK', cn: '星墨軌跡', fandom: 'ORBIT', concept: '點燃黑夜，寫下星軌' },
  members: [
    { id: 'lujin', name: '陸燼', birth: 'SE104.11.18', height: 184, weight: 70, role: '主唱、Center', ages: { recruit: 21, debut: 22, thirdAnniversary: 25 }, core: '從習慣到心動', song: 'Velvet Eclipse' },
    { id: 'baiyuche', name: '白予澈', birth: 'SE103.01.17', height: 183, weight: 67, role: '隊長、製作人、副主唱', ages: { recruit: 23, debut: 24, thirdAnniversary: 27 }, core: '從欣賞到偏愛', song: 'Lunar Code' },
    { id: 'xiayaoan', name: '夏曜安', birth: 'SE107.07.18', height: 176, weight: 63, role: '主舞、門面', ages: { recruit: 19, debut: 20, thirdAnniversary: 23 }, core: '從信任到並肩', song: 'Shine Brighter' },
    { id: 'shenluheng', name: '沈律衡', birth: 'SE103.09.27', height: 187, weight: 76, role: '主 Rapper、低音', ages: { recruit: 22, debut: 23, thirdAnniversary: 26 }, core: '從理性到例外', song: 'Silent Crown' }
  ],
  album: { title: 'FIRST ORBIT／初軌', debutDate: 'SE127.08.12',
    tracks: ['Ink the Stars', 'Velvet Eclipse', 'Lunar Code', 'Shine Brighter', 'Silent Crown', 'Orbit Line'] },
  awards: ['AMA 金曜', 'RMA 共鳴', 'PSA 星動'],
  venue: { name: '澄曜星軌大劇場', city: '澄曜 Celoria', fictional: true },
  timeline: [
    ['SE125', 'Aquila 出道'], ['SE126', 'ASTRA:INK 招募成立期（原則 8 月中旬–9/26）'],
    ['SE127.08.12', 'ASTRA:INK 正式出道'], ['SE128.02.20', 'AMA 金曜年度最佳新人獎典禮（評選 SE127 出道週期）'],
    ['SE128', '成長期'], ['SE129', '發展期'], ['SE130.08.12', '三週年大型演唱會，呼應序章']
  ],
  terms: { archive: '星墨紀事 ASTRA:INK ARCHIVE', heartArchive: '心動紀事 HEART ARCHIVE', life: '星墨日常 ASTRA LIFE' },
  forbiddenAliases: { '星璃': '澄曜', '霧港': '璟川', '雪嶺': '霽洲', '璃砂': '霧嶺', '晨汐': '晞和', '星墨娛樂': '星蝕方舟娛樂', '春野佐': '江春佐', '企劃助理': '經紀人' }
};
function promptContext() {
  return '世界觀唯一依據（不得自創版本）：國家' + CANON.country.name + ' ' + CANON.country.en + '，紀年' + CANON.country.era + '。城市：' +
    CANON.cities.map(function (c) { return c.name + ' ' + c.en; }).join('、') + '。公司：' + CANON.company.name + '。團體：' + CANON.group.name + ' ' + CANON.group.cn + '，粉絲 ' + CANON.group.fandom + '。成員：' +
    CANON.members.map(function (m) { return m.name + '（' + m.birth + '，' + m.height + 'cm，' + m.role + '）'; }).join('；') +
    '。出道 ' + CANON.album.debutDate + '，專輯《' + CANON.album.title + '》。未確認設定不得捏造；同姓不推親屬；未揭露的家世不得提及或暗示。';
}
var api = { CANON: CANON, promptContext: promptContext };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraCanon = api;
})(typeof window !== 'undefined' ? window : globalThis);
