/* 本機驗證：node astra-story-progress.test.js（不需瀏覽器、不碰真實存檔） */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const P = require("./astra-story-progress.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
function mem(init) {
  const m = new Map(Object.entries(init || {}));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    _m: m
  };
}
const T1 = 1000, T2 = 2000, T3 = 3000;

t("章節對照與 story-new-v2.json 一致（uid/saveKey/13章）", () => {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "story-new-v2.json"), "utf8"));
  assert.strictEqual(d.chapters.length, 13);
  d.chapters.forEach((c, i) => {
    assert.strictEqual(P.CHAPTERS[i][1], c.chapterUid);
    assert.strictEqual(c.saveKey, c.chapterUid + "_done");
    assert.strictEqual(P.CHAPTERS[i][0], "ch" + String(i).padStart(2, "0"));
  });
  const old = JSON.parse(fs.readFileSync(path.join(__dirname, "story-data.json"), "utf8"));
  assert.strictEqual(old.chapters.length, 14); /* 舊版封存資料未動 */
});

t("全新玩家：建立統一進度＋備份，來源鍵不被建立/刪除", () => {
  const s = mem();
  const r = P.migrate(s, { now: T1 });
  assert.strictEqual(r.ok, true); assert.strictEqual(r.changed, true);
  assert.deepStrictEqual(P.validate(r.unified), []);
  assert.strictEqual(s.getItem(P.LEGACY_NEW_KEY), null);
  assert.strictEqual(s.getItem(P.LEGACY_OLD_KEY), null);
  const bk = JSON.parse(s.getItem(P.BACKUP_KEY));
  assert.strictEqual(bk.entries[P.LEGACY_NEW_KEY], null);
});

t("舊玩家：新舊進度分命名空間，舊已讀不換算成新已讀，來源原樣保留", () => {
  const oldRaw = JSON.stringify({ read: { prologue: true, ch1: true, finale: true },
    legacySongs: ["ink", "orbit"], branch: { unspoken: true }, choices: { a: 1 } });
  const newRaw = JSON.stringify({ read: ["ch00", "ch01"], last: "ch01", updatedAt: 5 });
  const s = mem({ [P.LEGACY_OLD_KEY]: oldRaw, [P.LEGACY_NEW_KEY]: newRaw,
                  [P.PREF_KEY]: "classic" });
  const r = P.migrate(s, { now: T1 });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(Object.keys(r.unified.mainline.chapters).sort(),
                         ["fo2.ch1", "fo2.prologue"]);
  assert.deepStrictEqual(Object.keys(r.unified.archive.chapters).sort(),
                         ["fo.ch1", "fo.finale", "fo.prologue"]);
  assert.deepStrictEqual(r.unified.archive.legacySongs, ["ink", "orbit"]);
  assert.strictEqual(r.unified.archive.branch.unspoken, true);
  assert.strictEqual(r.unified.mainline.lastChapterUid, "fo2.ch1");
  assert.strictEqual(s.getItem(P.LEGACY_OLD_KEY), oldRaw);   /* 不覆蓋 */
  assert.strictEqual(s.getItem(P.LEGACY_NEW_KEY), newRaw);
  assert.strictEqual(s.getItem(P.PREF_KEY), "classic");      /* 偏好保留供回滾 */
});

t("冪等：重跑不寫入、不換備份、結果相同", () => {
  const s = mem({ [P.LEGACY_NEW_KEY]: JSON.stringify({ read: ["ch00"], last: "ch00" }) });
  P.migrate(s, { now: T1 });
  const snap = [...s._m.entries()];
  const r2 = P.migrate(s, { now: T2 });
  assert.strictEqual(r2.changed, false);
  assert.deepStrictEqual([...s._m.entries()], snap);
});

t("損壞來源：不覆蓋原字串、備份保留、其餘照常遷移並警告", () => {
  const s = mem({ [P.LEGACY_NEW_KEY]: "{壞掉", [P.LEGACY_OLD_KEY]: JSON.stringify({ read: { ch2: true } }) });
  const r = P.migrate(s, { now: T1 });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(s.getItem(P.LEGACY_NEW_KEY), "{壞掉");
  assert.strictEqual(JSON.parse(s.getItem(P.BACKUP_KEY)).entries[P.LEGACY_NEW_KEY], "{壞掉");
  assert.ok(r.warnings.some(w => w.includes("損壞")));
  assert.ok(r.unified.archive.chapters["fo.ch2"]);
});

t("損壞統一鍵：由來源重建，備份仍是遷移前原樣", () => {
  const s = mem({ [P.LEGACY_NEW_KEY]: JSON.stringify({ read: ["ch03"], last: "ch03" }) });
  P.migrate(s, { now: T1 });
  s.setItem(P.UNIFIED_KEY, "###");
  const r = P.migrate(s, { now: T2 });
  assert.strictEqual(r.ok, true);
  assert.ok(r.unified.mainline.chapters["fo2.ch3"]);
});

t("mark：雙寫統一鍵＋鏡像舊鍵只增不減，visited 不降級 read", () => {
  const s = mem({ [P.LEGACY_NEW_KEY]: JSON.stringify({ read: ["ch00", "ch02"], last: "ch02" }) });
  let r = P.mark(s, "ch01", "read", { now: T1 });
  assert.strictEqual(r.ok, true); assert.strictEqual(r.mirrored, true);
  assert.deepStrictEqual(P.legacyView(s), { read: ["ch00", "ch01", "ch02"], last: "ch01" });
  r = P.mark(s, "fo2.ch1", "visited", { now: T2 });
  assert.strictEqual(r.unified.mainline.chapters["fo2.ch1"].state, "read");
  assert.strictEqual(P.mark(s, "ch99", "read").ok, false);
});

t("備份寫入失敗（quota）：中止遷移，統一鍵不寫、來源不動", () => {
  const s = mem({ [P.LEGACY_NEW_KEY]: JSON.stringify({ read: ["ch00"], last: "ch00" }) });
  const orig = s.setItem;
  s.setItem = (k, v) => { if (k === P.BACKUP_KEY) throw new Error("QuotaExceeded"); orig(k, v); };
  const r = P.migrate(s, { now: T1 });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(s.getItem(P.UNIFIED_KEY), null);
});

t("回滾：還原遷移前原樣（含不存在的鍵）、可重複、無備份不動作", () => {
  const newRaw = JSON.stringify({ read: ["ch00"], last: "ch00" });
  const s = mem({ [P.LEGACY_NEW_KEY]: newRaw });
  P.migrate(s, { now: T1 });
  P.mark(s, "ch05", "read", { now: T2 });
  assert.strictEqual(P.rollback(s).ok, true);
  assert.strictEqual(s.getItem(P.LEGACY_NEW_KEY), newRaw);
  assert.strictEqual(s.getItem(P.UNIFIED_KEY), null);
  assert.strictEqual(P.rollback(s).ok, true); /* 冪等 */
  const s2 = mem({ [P.LEGACY_NEW_KEY]: newRaw });
  assert.strictEqual(P.rollback(s2).ok, false);
  assert.strictEqual(s2.getItem(P.LEGACY_NEW_KEY), newRaw);
});

t("未知章節 id 被忽略不崩潰；legacyView 無統一鍵時退回舊鍵", () => {
  const s = mem({ [P.LEGACY_NEW_KEY]: JSON.stringify({ read: ["ch00", "xx"], last: "xx" }) });
  assert.deepStrictEqual(P.legacyView(s), { read: ["ch00"], last: "" });
  const r = P.migrate(s, { now: T3 });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(Object.keys(r.unified.mainline.chapters), ["fo2.prologue"]);
});

t("玩家隔離：換人不串檔、切回還原、來源鏡像不聯集他人已讀", () => {
  const G = require("./astra-gap456.js");
  const save = name => JSON.stringify({ player: { name } });
  const s = mem({ "astra-ink-share-save-v1": save("顧小蓮") });
  P.mark(s, "ch00", "read", { now: T1 });
  P.mark(s, "ch01", "read", { now: T2 });
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00", "ch01"]);
  /* 換 B（註冊表已重置為 B，如雲端換帳號）：全新進度 */
  s.setItem("astra-ink-share-save-v1", save("顧小月"));
  s.setItem("astra-identity-v1",
    JSON.stringify({ names: ["顧小月"], current: "顧小月" }));
  assert.deepStrictEqual(P.legacyView(s), { read: [], last: "" });
  P.mark(s, "ch00", "read", { now: T3 });
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00"]);
  /* 切回 A：A 進度還原、B 的 ch00 不混入（A 本來就有）且 last 不串 */
  s.setItem("astra-ink-share-save-v1", save("顧小蓮"));
  s.setItem("astra-identity-v1",
    JSON.stringify({ names: ["顧小蓮"], current: "顧小蓮" }));
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00", "ch01"]);
  /* 上雲副本只帶目前玩家：byOwner 他人封存不離開裝置，本機不動 */
  const raw = s.getItem(P.UNIFIED_KEY);
  const up = JSON.parse(G.stripOtherOwnersProgress(
    raw, G.playerKeyFor("顧小蓮")));
  assert.strictEqual(up.owner, G.playerKeyFor("顧小蓮"));
  assert.strictEqual(up.byOwner, undefined);
  assert.ok(JSON.parse(raw).byOwner[G.playerKeyFor("顧小月")],
    "本機仍保留 B 封存");
  assert.strictEqual(G.stripOtherOwnersProgress(
    raw, G.playerKeyFor("顧小三")), null, "無自己封存時整鍵不上雲");
});

t("玩家隔離：guest 登記認領、改名接續不清空", () => {
  const save = name => JSON.stringify({ player: { name } });
  const s = mem();
  P.mark(s, "ch00", "read", { now: T1 }); /* guest 先讀序章 */
  s.setItem("astra-ink-share-save-v1", save("顧小蓮"));
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00"], "登記認領");
  P.migrate(s, { now: T2 });
  /* 改名：註冊表含歷來名字，進度接續 */
  s.setItem("astra-identity-v1", JSON.stringify(
    { names: ["顧小蓮", "顧小月"], current: "顧小月" }));
  s.setItem("astra-ink-share-save-v1", save("顧小月"));
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00"], "改名接續");
  P.mark(s, "ch01", "read", { now: T3 });
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00", "ch01"]);
});

console.log("\n" + passed + " tests passed");
