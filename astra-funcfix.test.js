/* 本機驗證：node astra-funcfix.test.js（不需瀏覽器、不碰真實存檔）
   2026-12-18 功能修復：底部故事/封存標籤/大卡、reader per-player、
   獎勵佇列補發、聊天換人隔離、多分頁、core 告白門檻、經紀跳職涯、
   gufeng 缺 R 機率、重置清乾淨。 */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const F = require("./astra-storynew-flow.js");
const G = require("./astra-gap456.js");
const C = require("./astra-core-v2.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
async function ta(name, fn) { await fn(); passed++; console.log("ok -", name); }
function mem(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: k => (m.has(k) ? m.get(k) : null),
           setItem: (k, v) => m.set(k, String(v)),
           removeItem: k => m.delete(k),
           key: i => [...m.keys()][i] ?? null,
           get length() { return m.size; }, _m: m };
}
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");

(async () => {

t("reader per-player：舊全域只認領一次，換人全新，guest 登記認領", () => {
  const s = mem({ [F.READER_KEY]: JSON.stringify(
    { choices: { "ch00#0": { key: "A" } }, sideRead: { "side.duo01": 1 } }) });
  const a = F.loadReader(s, "顧小蓮");
  assert.ok(a.choices["ch00#0"]);
  assert.strictEqual(s.getItem(F.READER_KEY), null, "舊鍵認領後刪除");
  F.storeReader(s, "顧小蓮", a);
  const b = F.loadReader(s, "顧小月");
  assert.deepStrictEqual(b.choices || {}, {}, "第二位玩家不繼承");
  assert.notStrictEqual(F.readerKeyFor("顧小蓮"), F.readerKeyFor("顧小月"));
  assert.strictEqual(F.playerKeyFor("顧小蓮"), G.playerKeyFor("顧小蓮"),
    "與聊天同一套 hash");
  const s2 = mem();
  F.storeReader(s2, "", { choices: { x: 1 }, sideRead: {} });
  const adopted = F.loadReader(s2, "顧小蓮");
  assert.strictEqual(adopted.choices.x, 1, "guest 登記後認領");
  assert.strictEqual(s2.getItem(F.readerKeyFor("")), null);
});

await ta("獎勵佇列補發：只發本人+guest、失敗保留、已領移除、他人保留", async () => {
  const me = F.playerKeyFor("顧小蓮"), other = F.playerKeyFor("顧小月");
  const s = mem({ [F.PENDING_REWARD_KEY]: JSON.stringify([
    { claimId: "a", amount: 100, source: "s", owner: me },
    { claimId: "b", amount: 50, source: "s", owner: other },
    { claimId: "c", amount: 50, source: "s", owner: "guest" },
    { claimId: "d", amount: 100, source: "s", owner: me }]) });
  let calls = [];
  const r1 = await F.flushQueue(s, item => {
    calls.push(item.claimId);
    if (item.claimId === "c") return Promise.resolve({ ok: false, already: true });
    if (item.claimId === "d") return Promise.resolve({ ok: false });
    return Promise.resolve({ ok: true });
  }, "顧小蓮");
  assert.deepStrictEqual(calls, ["a", "c", "d"], "他人項目不發");
  assert.strictEqual(r1.granted, 100);
  assert.strictEqual(r1.failed, true);
  let q = JSON.parse(s.getItem(F.PENDING_REWARD_KEY));
  assert.deepStrictEqual(q.map(x => x.claimId).sort(), ["b", "d"],
    "失敗 d 與他人 b 保留");
  const r2 = await F.flushQueue(s,
    () => Promise.resolve({ ok: true }), "顧小蓮");
  assert.strictEqual(r2.granted, 100);
  q = JSON.parse(s.getItem(F.PENDING_REWARD_KEY));
  assert.deepStrictEqual(q.map(x => x.claimId), ["b"]);
  const r3 = await F.flushQueue(s,
    () => Promise.reject(new Error("net")), "顧小月");
  assert.strictEqual(r3.failed, true);
  assert.strictEqual(JSON.parse(s.getItem(F.PENDING_REWARD_KEY)).length, 1,
    "例外不遺失");
});

t("聊天換人隔離：只合併已知舊名，未知玩家鍵不碰", () => {
  const oldK = G.playerKeyFor("顧小蓮"), curK = G.playerKeyFor("顧小月");
  const keys = ["astra-private-chat-v1:" + oldK,
    "astra-mailbox-v1:" + oldK,
    "astra-private-chat-v1:" + G.playerKeyFor("陌生人"),
    "astra-private-chat-v1:" + curK,
    "astra-private-chat-v1:guest"];
  const orphans = G.knownOrphanKeys(keys, ["顧小蓮"], curK);
  assert.deepStrictEqual(orphans.sort(),
    ["astra-mailbox-v1:" + oldK, "astra-private-chat-v1:" + oldK].sort());
  assert.deepStrictEqual(G.knownOrphanKeys(keys, [], curK), [],
    "無註冊紀錄不合併任何人");
});

t("上雲只帶目前玩家：聊天/郵箱/reader/佇列他人項目剔除", () => {
  const me = G.playerKeyFor("顧小蓮"), other = G.playerKeyFor("顧小月");
  const s = mem({
    ["astra-private-chat-v1:" + me]: JSON.stringify({ convs: {} }),
    ["astra-private-chat-v1:" + other]: JSON.stringify({ convs: {} }),
    ["astra-mailbox-v1:" + other]: JSON.stringify({ letters: [] }),
    ["astra-storynew-reader-v1:" + other]: "{}",
    "astra-storynew-pending-rewards-v1": JSON.stringify([
      { claimId: "a", owner: me }, { claimId: "b", owner: other }]),
    "astra-ink-share-save-v1": "{}" });
  const out = G.collectSyncData(s, me);
  assert.ok(out["astra-private-chat-v1:" + me]);
  assert.ok(!out["astra-private-chat-v1:" + other]);
  assert.ok(!out["astra-mailbox-v1:" + other]);
  assert.ok(!out["astra-storynew-reader-v1:" + other]);
  assert.deepStrictEqual(
    JSON.parse(out["astra-storynew-pending-rewards-v1"]).map(x => x.claimId),
    ["a"]);
});

t("core 告白門檻一致：100、階段對齊、未達不能接受、拒絕不受限", () => {
  const d = C.defaults();
  assert.strictEqual(C.confessThreshold(d), 100);
  assert.strictEqual(C.confessThreshold(d), G.CONFESS_AFFINITY);
  assert.strictEqual(d.config.thresholds[3], 100);
  assert.strictEqual(C.stageFor(99, d.config.thresholds), "信任");
  assert.strictEqual(C.stageFor(100, d.config.thresholds), "告白資格");
  assert.strictEqual(C.stageFor(400, d.config.thresholds), "命定的星軌");
  d.worldlines.lujin.affection = 80;
  const blocked = C.confess(d, "lujin", "accept", "2026-12-18");
  assert.strictEqual(blocked.confession, "none");
  assert.strictEqual(blocked.confessBlocked, 20);
  C.confess(d, "lujin", "reject", "2026-12-18");
  assert.strictEqual(d.worldlines.lujin.confession, "rejected_reopenable");
  d.worldlines.lujin.affection = 100;
  C.confess(d, "lujin", "accept", "2026-12-18", { readChapters: ["ch12"] });
  assert.strictEqual(d.worldlines.lujin.confession, "accepted");
});

t("gufeng 缺 R：卡池組成與 fallback 降級不灌 SSR", () => {
  const idx = read("index.html");
  const cards = [...idx.matchAll(
    /\{cardId:"([^"]+)",rarity:"(SSR|SR|R)",memberId:"[^"]+",pool:"([^"]+)"\}/g)];
  const gf = cards.filter(c => c[3] === "gufeng");
  assert.strictEqual(gf.filter(c => c[2] === "SSR").length, 2);
  assert.strictEqual(gf.filter(c => c[2] === "SR").length, 8);
  assert.strictEqual(gf.filter(c => c[2] === "R").length, 0);
  assert.ok(idx.includes('o=["R","SR","SSR"]'),
    "fallback 依序降級（R 缺 -> SR），不再全池隨機灌 SSR");
  assert.ok(!idx.includes("i=a.length>0?a:gu.filter((l)=>l.pool===t)"),
    "舊全池 fallback 已移除");
  const bp = read("astra-bigpush.js");
  assert.ok(bp.includes("97%") && bp.includes("本池0種"),
    "機率顯示照實 SSR3/SR97/R0");
});

t("接線：底部故事導 story-new、封存標籤、大卡標籤", () => {
  const flow = read("astra-storynew-flow.js");
  assert.ok(flow.includes('data-cat="home"'), "底部故事攔截");
  assert.ok(flow.includes("舊版封存"), "重看序章/舊目錄標封存");
  assert.ok(flow.includes("mh-rename-main"), "大卡標籤覆蓋層");
  assert.ok(flow.includes("FIRST ORBIT") && flow.includes("故事篇章"));
  assert.ok(flow.includes("acquireFlushLock"), "佇列跨分頁鎖");
});

t("接線：多分頁擋寫入、經紀回工作台、重置全清", () => {
  const qa3 = read("astra-qa3.js");
  assert.ok(qa3.includes("staleTab") && qa3.includes("WATCH_KEYS"));
  assert.ok(qa3.includes("guardActions();domFix()"), "guardActions 已接上");
  const mg = read("astra-management.js");
  assert.ok(mg.includes("cur='work';panel.style.display='flex'"),
    "經紀開啟回工作台不跳職涯");
  const bp = read("astra-bigpush.js");
  assert.ok(bp.includes("clearOverlayKeys") && bp.includes("A.resetGame"),
    "resetGame 攔截全清");
  assert.ok(bp.includes("astra-reset-at-v1"));
  assert.ok(bp.includes("astra-private-config-v1"),
    "私人設定保留不清");
  ["astra-producer-slots-v1", "astra-producer-backup-v1",
   "astra-producer-audit-v1", "astra-story-studio-stage1-drafts-v1"]
    .forEach(k => assert.ok(bp.includes("'" + k + "':1"),
      "重置保留製作人資料 " + k));
  const gap = read("astra-gap456.js");
  assert.ok(gap.includes("astra-reset-at-v1"),
    "雲端舊檔不合併復活已刪紀錄");
});

t("版本號：改過的 overlay 已 bump，story-new 同步", () => {
  const idx = read("index.html"), sn = read("story-new.html");
  ["astra-bigpush", "astra-qa3", "astra-storynew-flow"].forEach(f =>
    assert.ok(idx.includes(f + ".js?v=20261221b"), f));
  ["astra-core-v2", "astra-management", "astra-playable", "astra-gap456",
   "astra-canon", "astra-batch3", "astra-batch4", "astra-industry",
   "astra-playerlife", "astra-family", "astra-content", "astra-events",
   "astra-ops"].forEach(f =>
    assert.ok(idx.includes(f + ".js?v=20261221b"), f));
  assert.ok(sn.includes("astra-storynew-flow.js?v=20261221b"));
});

console.log("\n" + passed + " tests passed");
})().catch(e => { console.error(e); process.exit(1); });
