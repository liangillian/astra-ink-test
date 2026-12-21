/* 本機驗證：node astra-owner-isolation.test.js（不需瀏覽器、不碰真實存檔） */
"use strict";
const assert = require("assert");
const O = require("./astra-owner-isolation.js");
global.AstraOwnerIsolation = O;
const G = require("./astra-gap456.js");
const fs = require("fs");
let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
function mem(init) {
  const m = new Map(Object.entries(init || {}));
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _m: m,
  };
}
const save = (name) => JSON.stringify({ player: { name } });
const A = "顧小蓮", B = "顧小月";
const kA = O.playerKeyFor(A), kB = O.playerKeyFor(B);

t("playerKeyFor 與 gap456 一致；養成鍵/封存鍵判定", () => {
  assert.strictEqual(kA, G.playerKeyFor(A));
  assert.strictEqual(O.playerKeyFor(""), "guest");
  assert.ok(O.isRaisingKey("astra-management-v1"));
  assert.ok(O.isRaisingKey("astra-dialogue-choices-velvet"));
  assert.ok(O.isRaisingKey("astra-qa2-cafe-2026-12-19"));
  assert.ok(!O.isRaisingKey("astra-ink-share-save-v1"), "主存檔不在養成鍵");
  assert.ok(!O.isRaisingKey("astra-private-chat-v1:" + kA), "聊天已分鍵");
  assert.ok(!O.isRaisingKey("astra-story-progress-v2"), "主線已 owner 封存");
  assert.ok(!O.isRaisingKey("astra-bgm-muted"), "裝置偏好不隔離");
  const sk = O.stashKeyFor("astra-management-v1", kA);
  assert.ok(O.isStashKey(sk) && !O.isRaisingKey(sk));
  assert.deepStrictEqual(O.parseStashKey(sk),
    { base: "astra-management-v1", owner: kA });
  assert.ok(!O.isStashKey("astra-private-chat-v1:" + kA));
});

t("舊檔無登記簿：目前玩家接續，不清空不搬移", () => {
  const s = mem({ "astra-ink-share-save-v1": save(A),
    "astra-management-v1": '{"budget":777}',
    "astra-core-v2": '{"archiveUnlocked":["x"]}' });
  const r = O.reconcile(s, {});
  assert.strictEqual(r.action, "adopt");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":777}');
  assert.strictEqual(O.registryOwner(s), kA);
  assert.strictEqual(O.reconcile(s, {}).action, "none", "冪等");
});

t("換玩家不串、切回還原：養成全鍵封存/還原", () => {
  const s = mem({ "astra-ink-share-save-v1": save(A),
    "astra-identity-v1": JSON.stringify({ names: [A], current: A, cloudUserId: "uid-a" }),
    "astra-management-v1": '{"budget":777}',
    "astra-batch3-v1": '{"dates":["a"]}',
    "astra-dialogue-choices-velvet": '{"1":"a"}',
    "astra-music-favorites": '{"Ink the Stars":1}' });
  O.reconcile(s, { cloudUserId: "uid-a" });
  /* 換 B 帳號（主存檔換人 + uid 不同） */
  s.setItem("astra-ink-share-save-v1", save(B));
  const r = O.reconcile(s, { cloudUserId: "uid-b" });
  assert.strictEqual(r.action, "switch");
  assert.strictEqual(s.getItem("astra-management-v1"), null, "B 不繼承 A 預算");
  assert.strictEqual(s.getItem("astra-batch3-v1"), null);
  assert.strictEqual(s.getItem("astra-dialogue-choices-velvet"), null);
  assert.strictEqual(s.getItem(O.stashKeyFor("astra-management-v1", kA)),
    '{"budget":777}', "A 的封存保留");
  /* B 玩出自己的 */
  s.setItem("astra-management-v1", '{"budget":100}');
  /* 切回 A */
  s.setItem("astra-ink-share-save-v1", save(A));
  const r2 = O.reconcile(s, { cloudUserId: "uid-a" });
  assert.strictEqual(r2.action, "switch");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":777}',
    "A 原樣還原");
  assert.strictEqual(s.getItem("astra-dialogue-choices-velvet"), '{"1":"a"}');
  assert.strictEqual(s.getItem(O.stashKeyFor("astra-management-v1", kB)),
    '{"budget":100}', "B 的封存保留");
  /* 再切 B 還原 B */
  s.setItem("astra-ink-share-save-v1", save(B));
  O.reconcile(s, { cloudUserId: "uid-b" });
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":100}');
});

t("改名接續：同 uid 改名不封存不清空", () => {
  const s = mem({ "astra-ink-share-save-v1": save(A),
    "astra-identity-v1": JSON.stringify({ names: [A], current: A, cloudUserId: "uid-a" }),
    "astra-management-v1": '{"budget":777}' });
  O.reconcile(s, { cloudUserId: "uid-a" });
  s.setItem("astra-ink-share-save-v1", save("顧蓮心"));
  const r = O.reconcile(s, { cloudUserId: "uid-a" });
  assert.strictEqual(r.action, "rename");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":777}');
  assert.strictEqual(O.registryOwner(s), O.playerKeyFor("顧蓮心"));
});

t("guest：首次登記接續；具名清空封存、guest 不串具名", () => {
  const s = mem({ "astra-management-v1": '{"budget":55}' });
  assert.strictEqual(O.reconcile(s, {}).action, "adopt"); /* guest 舊檔 */
  assert.strictEqual(O.registryOwner(s), "guest");
  s.setItem("astra-ink-share-save-v1", save(A));
  assert.strictEqual(O.reconcile(s, {}).action, "guest-adopt");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":55}',
    "guest 進度接續不丟");
  /* 名字清空回 guest：A 封存，guest 新開 */
  s.setItem("astra-ink-share-save-v1", save(""));
  assert.strictEqual(O.reconcile(s, {}).action, "switch");
  assert.strictEqual(s.getItem("astra-management-v1"), null);
  s.setItem("astra-management-v1", '{"budget":1}');
  /* A 回來：還原 A，guest 另行封存不併入 */
  s.setItem("astra-ink-share-save-v1", save(A));
  assert.strictEqual(O.reconcile(s, {}).action, "switch");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":55}');
  assert.strictEqual(s.getItem(O.stashKeyFor("astra-management-v1", "guest")),
    '{"budget":1}');
});

t("雲端套用：先封存上一位、雲端那份為作用中；封存鍵不套用", () => {
  const s = mem({ "astra-ink-share-save-v1": save(B),
    "astra-management-v1": '{"budget":777}' });
  O.adoptRegistry(s, A); /* 作用中是 A 的，現在登入 B 拉雲端 */
  const applied = O.applyCloudRaising(s, {
    "astra-management-v1": '{"budget":100}',
    [O.stashKeyFor("astra-batch3-v1", kA)]: '{"evil":1}',
    "astra-raising-owner-v1": '{"owner":"' + kA + '"}',
    "astra-ink-share-save-v1": save(B),
  }, kB);
  assert.deepStrictEqual(applied, ["astra-management-v1"]);
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":100}');
  assert.strictEqual(s.getItem(O.stashKeyFor("astra-management-v1", kA)),
    '{"budget":777}', "A 本機那份封存不遺失");
  assert.strictEqual(s.getItem(O.stashKeyFor("astra-batch3-v1", kA)), null,
    "雲端封存鍵不套用");
  assert.strictEqual(O.registryOwner(s), kB);
  /* 舊層已先套用（作用中==雲端）不誤封存 */
  const s2 = mem({ "astra-management-v1": '{"budget":100}' });
  O.adoptRegistry(s2, A);
  O.applyCloudRaising(s2, { "astra-management-v1": '{"budget":100}' }, kB);
  assert.strictEqual(s2.getItem(O.stashKeyFor("astra-management-v1", kA)),
    null);
});

t("上雲剔除：封存/登記簿/主存檔備份不上雲；未切換養成不上雲", () => {
  const s = mem({ "astra-ink-share-save-v1": save(B),
    "astra-management-v1": '{"budget":777}',
    [O.stashKeyFor("astra-batch3-v1", kA)]: '{"dates":["a"]}',
    "astra-ink-share-save-backup-v1": save(A) });
  O.adoptRegistry(s, A); /* 作用中養成還是 A 的 */
  let out = G.collectSyncData(s, kB);
  assert.ok(!out["astra-management-v1"], "未切換：A 養成不上 B 的雲");
  assert.ok(!out[O.stashKeyFor("astra-batch3-v1", kA)], "封存不上雲");
  assert.ok(!out["astra-raising-owner-v1"], "登記簿不上雲");
  assert.ok(!out["astra-ink-share-save-backup-v1"], "主存檔備份不上雲");
  assert.ok(out["astra-ink-share-save-v1"]);
  assert.ok(!G.isSyncKey(O.stashKeyFor("astra-management-v1", kA)));
  /* 切換完成後 B 自己的養成正常上雲 */
  O.reconcile(s, { cloudUserId: "uid-b" });
  s.setItem("astra-management-v1", '{"budget":100}');
  out = G.collectSyncData(s, kB);
  assert.strictEqual(out["astra-management-v1"], '{"budget":100}');
  assert.ok(!out[O.stashKeyFor("astra-management-v1", kA)]);
});

t("切換中途配額失敗：回滾、登記簿不假裝切換", () => {
  const s = mem({ "astra-ink-share-save-v1": save(B),
    "astra-identity-v1": JSON.stringify({ names: [A], current: A, cloudUserId: "uid-a" }),
    "astra-management-v1": '{"budget":777}',
    "astra-batch3-v1": '{"dates":["a"]}' });
  O.adoptRegistry(s, A);
  const origSet = s.setItem;
  s.setItem = (k, v) => {
    if (k === O.stashKeyFor("astra-batch3-v1", kA))
      throw new Error("QuotaExceededError");
    origSet(k, v);
  };
  const r = O.reconcile(s, { cloudUserId: "uid-b" });
  assert.strictEqual(r.action, "error");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":777}',
    "作用中資料回滾未丟");
  assert.strictEqual(s.getItem("astra-batch3-v1"), '{"dates":["a"]}');
  assert.strictEqual(O.registryOwner(s), kA, "登記簿仍是 A");
});

t("index/story-new 在模組前載入隔離層", () => {
  const idx = fs.readFileSync(__dirname + "/index.html", "utf8");
  const iso = idx.indexOf("astra-owner-isolation.js");
  assert.ok(iso > 0 && iso < idx.indexOf("astra-core-v2.js"),
    "index head 先載入");
  assert.ok(iso < idx.indexOf("astra-gap456.js"));
  const sn = fs.readFileSync(__dirname + "/story-new.html", "utf8");
  assert.ok(sn.indexOf("astra-owner-isolation.js") > 0 &&
    sn.indexOf("astra-owner-isolation.js") <
    sn.indexOf("astra-story-progress.js"), "story-new 先載入");
});

t("製作人槽位：舊槽無登記簿還原後移除登記簿、新槽含登記簿一致還原", () => {
  const T = require("./astra-producer-tools.js");
  const s = mem({ "astra-ink-share-save-v1": save(A),
    "astra-management-v1": '{"budget":777}' });
  O.reconcile(s, {});
  assert.ok(T.saveSlot(s, "槽A", {}).ok);
  /* 換 B 玩一陣子 */
  s.setItem("astra-ink-share-save-v1", save(B));
  s.setItem("astra-identity-v1", JSON.stringify(
    { names: [A], current: A, cloudUserId: "uid-a" }));
  O.reconcile(s, { cloudUserId: "uid-b" });
  s.setItem("astra-management-v1", '{"budget":100}');
  /* 還原槽A：登記簿隨槽還原為 A，作用中養成是 A 的 */
  assert.ok(T.restoreSlot(s, "槽A", {}).ok);
  assert.strictEqual(O.registryOwner(s), kA);
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":777}');
  /* 舊格式匯入（無登記簿）：登記簿移除，載入時由還原玩家接續 */
  const imp = T.importAll(s, { schema: "astra-producer-test-export/1",
    entries: { "astra-ink-share-save-v1": save(B),
      "astra-management-v1": '{"budget":100}' } }, {});
  assert.ok(imp.ok);
  assert.strictEqual(O.registryOwner(s), null);
  assert.strictEqual(O.reconcile(s, {}).action, "adopt");
  assert.strictEqual(s.getItem("astra-management-v1"), '{"budget":100}',
    "還原資料不被誤封存");
});

console.log("\n" + passed + " passed");
