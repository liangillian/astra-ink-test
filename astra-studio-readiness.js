/* ASTRA:INK AI 自主營運閉環就緒度（2026-12-22 交付收尾 C；本機，未部署、
   正式服不動、零付費、無劇透）。
   把「真生成→入庫→複審→發布→監控→回滾」逐段誠實分標：
   real-ready（真實可跑）／local-logic-only（本機邏輯與測試完成、真運作
   待部署接線）／blocked（前置未備，停下不假造）。
   本模組不連網、不呼叫 AI、不產生分數；env 旗標只能由部署驗證結果
   填入（探測/真複審證據），預設全 false＝現況誠實分標。Gemini 不可用
   時複審段永遠 blocked，不跳審、不以自評或模擬代替。 */
(function (global) {
'use strict';

/* 現況預設（2026-12-22 核查）：生成草稿端點未部署、review 線上舊版
   授權層 401 待 O3、雲端入庫/簽章/排程/監控/回滾 schema 本機備妥
   未部署。任一旗標翻 true 必須有對應部署後真實證據。 */
var CURRENT_ENV = Object.freeze({
  generatorEndpointDeployed: false, /* studio-generate 未部署；chat-relay 是聊天用途，不冒充草稿生成 */
  reviewerDeployed: false,          /* 本機修復版 review 未部署（線上舊版 401） */
  reviewerCredentialOk: false,      /* REVIEW_TOKEN 輪替＋GEMINI_API_KEY 待 O3 一次確認 */
  cloudStoreDeployed: false,        /* studio cloud schema 待 O2 集中遷移 */
  attestationDeployed: false,       /* EVIDENCE_SIGNING_SECRET 待 O3 */
  schedulerDeployed: false,
  monitoringDeployed: false,
  cloudRollbackDeployed: false
});

var STAGES = [
  { id: 'generate', label: '真生成', needs: ['generatorEndpointDeployed'],
    local: 'Cloudflare 生成器接線＋來源分標＋額度帳本本機完成（fake fetch 測試）',
    blocker: '草稿生成端點未部署；chat-relay 為聊天用途不得冒充生成',
    next: 'O2/O3 集中部署 studio-generate 後以普通日常內容真跑一輪留證據' },
  { id: 'ingest', label: '入庫', needs: ['cloudStoreDeployed'],
    local: '本機 store/版本/hash/去重/一致性檢查完成並測試',
    blocker: '雲端草稿庫 schema 未部署，本機 localStorage 不是真入庫',
    next: 'O2 安全 v3 同批部署 studio cloud schema 後驗證跨裝置讀回' },
  { id: 'review', label: '獨立複審', needs: ['reviewerDeployed', 'reviewerCredentialOk'],
    local: '複審器接線＋證據綁 hash＋401 停待複審不跳審，本機 17 情境 PASS',
    blocker: 'Gemini 複審授權層未恢復（線上舊版 401）；無真分數不假造',
    next: 'O3 部署本機修復版＋Secrets 一次確認後真複審，≥85 且無 hardFail 才往下' },
  { id: 'publish', label: '發布', needs: ['cloudStoreDeployed', 'attestationDeployed', 'schedulerDeployed'],
    local: '分級 A–D/排程/製作人開關/緊急停止本機閉環完成；模擬永不發布',
    blocker: '後端簽章與排程未部署，前端自稱批准不算證據',
    next: 'O2/O3 後以 A 級日常內容走測試發布→監控→回滾全程留痕' },
  { id: 'monitor', label: '監控', needs: ['monitoringDeployed'],
    local: 'dashboard/inventory/長期 audit 本機完成（無劇透彙總）',
    blocker: '線上健康檢查與告警未部署；本機彙總不是線上監控',
    next: '集中部署後接每日健康檢查與 provider 額度/熔斷告警' },
  { id: 'rollback', label: '回滾', needs: ['cloudRollbackDeployed'],
    local: '本機撤回/回滾/否決在緊急停止中仍可用，已實測',
    blocker: '雲端回滾 SQL 備妥未部署，未驗證真資料回滾',
    next: 'O2 部署後以指定測試資料演練回滾並核對範圍' }
];

function assessReadiness(env) {
  var e = {};
  Object.keys(CURRENT_ENV).forEach(function (k) {
    e[k] = !!(env && env[k] === true);
  });
  var stages = STAGES.map(function (s) {
    var missing = s.needs.filter(function (k) { return !e[k]; });
    return { id: s.id, label: s.label,
      status: missing.length ? 'local-logic-only' : 'real-ready',
      missing: missing, local: s.local,
      blocker: missing.length ? s.blocker : null,
      next: missing.length ? s.next : null };
  });
  var realReady = stages.filter(function (s) {
    return s.status === 'real-ready';
  }).length;
  return { stages: stages, realReady: realReady, total: stages.length,
    closedLoopReal: realReady === stages.length,
    note: realReady === stages.length
      ? '全段真實可跑（仍須實際跑完一輪留證據才算里程碑完成）'
      : '本機邏輯完成、真實閉環未通；模擬不冒充真實，複審不可用不跳審' };
}

/* 探測結果（free-channels probeChannels 形狀）→ env 建議值。
   探測只證明端點存在且擋未登入，不證明憑證可用或證據可信：
   reviewerDeployed 只在 review 回 401（已部署舊版）時也不翻 true，
   因為本機修復版未部署前真複審仍不可用——此函式永遠不翻任何旗標，
   只回報觀察，避免探測被誤讀成就緒。 */
function observeProbe(probe) {
  var ch = (probe && probe.channels) || {};
  function state(name) { return ch[name] ? ch[name].state : 'unknown'; }
  return { review: state('review'), chatRelay: state('chatRelay'),
    storyGate: state('storyGate'), producerGate: state('producerGate'),
    flipsAnyFlag: false,
    note: '探測僅供觀察；就緒旗標須以部署後真複審/真生成證據翻轉' };
}

var api = { CURRENT_ENV: CURRENT_ENV, STAGES: STAGES,
  assessReadiness: assessReadiness, observeProbe: observeProbe };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraStudioReadiness = api;
})(typeof window !== 'undefined' ? window : globalThis);
