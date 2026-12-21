/* 戀愛 core 世界線串接驗證：node astra-romance-core.test.js
   （不需瀏覽器、不碰真實存檔、不宣稱真機驗證） */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const C = require("./astra-core-v2.js");
const G = require("./astra-gap456.js");
const F = require("./astra-storynew-flow.js");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");
let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
const clone = v => JSON.parse(JSON.stringify(v));

function mainSave() {
  return {
    player: { name: "顧小蓮" },
    members: {
      viren: { affinity: 120, exp: 50 }, silas: { affinity: 99, exp: 40 },
      nova: { affinity: 30, exp: 10 }, noir: { affinity: 0, exp: 0 }
    },
    starInk: 1234, actionPoints: 4,
    offers: { "mag-xia": "已接受", rest: "已婉拒" },
    cards: ["c1", "c2"]
  };
}

t("告白門檻 100 單一來源一致（core config / gap456 / 入口推導）", () => {
  const d = C.defaults();
  assert.strictEqual(d.config.confessAffinity, 100);
  assert.strictEqual(C.confessThreshold(d), 100);
  assert.strictEqual(G.CONFESS_AFFINITY, 100);
  assert.strictEqual(G.confessThresholdFrom(d), 100);
  assert.strictEqual(G.confessThresholdFrom(null), 100);
  assert.strictEqual(d.config.thresholds[3], 100);
  // 99 不可接受、100 可接受，兩條路徑（core.confess / gap456 confessCore）一致
  const a = C.defaults(); a.worldlines.lujin.affection = 99;
  assert.strictEqual(C.confess(a, "lujin", "accept", "2026-12-18").confession, "none");
  const b = C.defaults();
  assert.strictEqual(G.confessCore(b, "lujin", "accept", 99, "2026-12-18", C.confess).ok, false);
  assert.strictEqual(b.worldlines.lujin.confession, "none");
  assert.strictEqual(G.confessCore(b, "lujin", "accept", 100, "2026-12-18", C.confess, { readChapters: ["ch12"] }).ok, true);
  assert.strictEqual(b.worldlines.lujin.confession, "accepted");
  // fallback（AstraCore 未載入）同門檻
  const c = C.defaults();
  assert.strictEqual(G.confessCore(c, "lujin", "accept", 99, "2026-12-18", null).ok, false);
  assert.strictEqual(G.confessCore(c, "lujin", "accept", 100, "2026-12-18", null, { readChapters: ["ch12"] }).ok, true);
});

t("戀愛入口讀主存檔：好感/熟悉度/告白狀態同一玩家資料來源、只讀不寫", () => {
  const save = mainSave(), before = clone(save);
  const chat = { fam: { viren: 45, silas: 12 } };
  const core = C.defaults();
  core.worldlines.baiyuche.confession = "deferred";
  const data = G.romanceDataFrom(save, chat, core, ["ch12"]);
  const by = Object.fromEntries(data.map(r => [r.core, r]));
  assert.strictEqual(by.lujin.affinity, 120);
  assert.strictEqual(by.lujin.fam, 45);
  assert.strictEqual(by.lujin.eligible, true);
  assert.strictEqual(by.baiyuche.affinity, 99);
  assert.strictEqual(by.baiyuche.eligible, false);
  assert.strictEqual(by.baiyuche.confession, "deferred");
  assert.strictEqual(by.xiayaoan.affinity, 30);
  assert.strictEqual(by.shenluheng.affinity, 0);
  assert.deepStrictEqual(save, before, "入口讀取不改主存檔");
  // 缺存檔/缺欄位不爆、好感歸 0
  assert.ok(G.romanceDataFrom(null, null, null).every(r => r.affinity === 0 && !r.eligible));
});

t("世界線玩家隔離：換人不串檔、切回還原、改名接續、舊存檔接續不清空", () => {
  const core = C.defaults();
  const keyA = C.playerKeyFor("顧小蓮"), keyB = C.playerKeyFor("顧小月");
  assert.strictEqual(keyA, G.playerKeyFor("顧小蓮"), "core/gap456 隔離鍵演算法一致");
  assert.strictEqual(C.playerKeyFor(""), G.playerKeyFor(""));
  // 舊存檔無 romanceOwner：目前玩家接續既有世界線
  core.worldlines.lujin.confession = "accepted";
  core.worldlines.lujin.memory.push({ at: "x", text: "A 的回憶" });
  let r = C.ensureRomanceOwner(core, keyA, [keyA]);
  assert.deepStrictEqual(r, { switched: false, adopted: true });
  assert.strictEqual(core.worldlines.lujin.confession, "accepted");
  // 換玩家 B：看不到 A 的交往/回憶，從空白開始
  r = C.ensureRomanceOwner(core, keyB, [keyB]);
  assert.strictEqual(r.switched, true);
  assert.strictEqual(core.worldlines.lujin.confession, "none");
  assert.strictEqual(core.worldlines.lujin.memory.length, 0);
  assert.strictEqual(core.currentWorldline, "common");
  G.confessCore(core, "baiyuche", "accept", 150, "2026-12-18", C.confess, { readChapters: ["ch12"] });
  assert.strictEqual(core.currentWorldline, "baiyuche");
  // 切回 A：原樣還原，B 的交往不串進來
  r = C.ensureRomanceOwner(core, keyA, [keyA]);
  assert.strictEqual(r.switched, true);
  assert.strictEqual(core.worldlines.lujin.confession, "accepted");
  assert.strictEqual(core.worldlines.lujin.memory[0].text, "A 的回憶");
  assert.strictEqual(core.worldlines.baiyuche.confession, "none");
  // 改名（known 含舊名鍵）：同一人接續，不封存
  const keyA2 = C.playerKeyFor("顧蓮");
  r = C.ensureRomanceOwner(core, keyA2, [keyA, keyA2]);
  assert.strictEqual(r.switched, false);
  assert.strictEqual(core.romanceOwner, keyA2);
  assert.strictEqual(core.worldlines.lujin.confession, "accepted");
  // 其他欄位（紀事/知情/設定）隔離切換不動
  assert.strictEqual(core.knowledge.hotelFamily.public, false);
});

t("交往不改資源/通告/其他團員：主存檔與其他世界線原樣", () => {
  const save = mainSave(), saveBefore = clone(save);
  const core = C.defaults();
  core.worldlines.baiyuche.affection = 99;
  core.worldlines.xiayaoan.confession = "deferred";
  const othersBefore = clone({
    baiyuche: core.worldlines.baiyuche,
    xiayaoan: core.worldlines.xiayaoan,
    shenluheng: core.worldlines.shenluheng,
    knowledge: core.knowledge, config: core.config
  });
  const data = G.romanceDataFrom(save, {}, core);
  const lu = data.find(r => r.core === "lujin");
  const data2 = G.romanceDataFrom(save, {}, core, ["ch12"]);
  const res = G.confessCore(core, "lujin", "accept", lu.affinity, "2026-12-18", C.confess, { readChapters: ["ch12"] });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(core.worldlines.lujin.confession, "accepted");
  assert.strictEqual(core.currentWorldline, "lujin");
  assert.deepStrictEqual(save, saveBefore, "星墨/行動點/通告/卡牌/其他成員好感不動");
  assert.deepStrictEqual({
    baiyuche: core.worldlines.baiyuche,
    xiayaoan: core.worldlines.xiayaoan,
    shenluheng: core.worldlines.shenluheng,
    knowledge: core.knowledge, config: core.config
  }, othersBefore, "其他團員世界線與知情/設定不動");
  // 暫緩/拒絕同樣不扣分、不封鎖、可再談
  G.confessCore(core, "baiyuche", "reject", 99, "2026-12-18", C.confess);
  assert.strictEqual(core.worldlines.baiyuche.confession, "rejected_reopenable");
  assert.strictEqual(core.worldlines.baiyuche.affection, 99);
  G.confessCore(core, "baiyuche", "accept", 100, "2026-12-19", C.confess, { readChapters: ["ch12"] });
  assert.strictEqual(core.worldlines.baiyuche.confession, "accepted");
  assert.strictEqual(core.worldlines.lujin.confession, "accepted",
    "獨立世界線並行，接受一位不取消另一位");
});

t("不自動公開：預設 private、告白不改 visibility、知情 public 不變", () => {
  const core = C.defaults();
  Object.values(core.worldlines).forEach(w =>
    assert.strictEqual(w.visibility, "private"));
  G.confessCore(core, "lujin", "accept", 200, "2026-12-18", C.confess, { readChapters: ["ch12"] });
  assert.strictEqual(core.worldlines.lujin.visibility, "private");
  assert.strictEqual(C.canKnow(core, "hotelFamily", "public"), false);
  assert.strictEqual(C.canKnow(core, "auntRelation", "public"), false);
  const data = G.romanceDataFrom(mainSave(), {}, core);
  assert.ok(data.every(r => r.isPublic === false && r.visibility === "private"));
  // 舊世界線缺 visibility：告白補 private，不會變 public
  const old = C.defaults();
  delete old.worldlines.lujin.visibility;
  G.confessCore(old, "lujin", "defer", 10, "2026-12-18", C.confess);
  assert.strictEqual(old.worldlines.lujin.visibility, "private");
});

t("上雲副本只帶目前玩家世界線：他人封存剔除、本機原檔不動", () => {
  const keyA = G.playerKeyFor("顧小蓮"), keyB = G.playerKeyFor("顧小月");
  const core = C.defaults();
  C.ensureRomanceOwner(core, keyA, [keyA]);
  G.confessCore(core, "lujin", "accept", 150, "2026-12-18", C.confess, { readChapters: ["ch12"] });
  C.ensureRomanceOwner(core, keyB, [keyB]); // B 在同一裝置
  const raw = JSON.stringify(core);
  const forB = JSON.parse(G.stripOtherOwnersCore(raw, keyB));
  assert.strictEqual(forB.romanceOwner, keyB);
  assert.strictEqual(forB.worldlines.lujin.confession, "none",
    "B 上雲不帶 A 的交往");
  assert.ok(!("worldlinesByOwner" in forB));
  const forA = JSON.parse(G.stripOtherOwnersCore(raw, keyA));
  assert.strictEqual(forA.romanceOwner, keyA);
  assert.strictEqual(forA.worldlines.lujin.confession, "accepted",
    "A 自己的封存世界線可上自己的雲");
  assert.strictEqual(JSON.parse(raw).worldlinesByOwner[keyA]
    .worldlines.lujin.confession, "accepted", "本機原檔不動");
  // 目前世界線屬他人且自己無封存：整段剔除不外流
  const only = C.defaults();
  C.ensureRomanceOwner(only, keyA, [keyA]);
  G.confessCore(only, "lujin", "accept", 150, "2026-12-18", C.confess, { readChapters: ["ch12"] });
  const stripped = JSON.parse(
    G.stripOtherOwnersCore(JSON.stringify(only), keyB));
  assert.ok(!("worldlines" in stripped) && !("romanceOwner" in stripped));
  assert.strictEqual(G.stripOtherOwnersCore("not json", keyB), "not json");
});

t("選項好感批准尺度：+2/+5/+8/0/-2、未標記不套用、不外露", () => {
  assert.deepStrictEqual(F.CHOICE_EFFECTS.scale,
    { normal: 2, fit: 5, important: 8, zero: 0, boundary: -2 });
  assert.strictEqual(F.CHOICE_EFFECTS.dailyCap, null);
  assert.strictEqual(F.CHOICE_EFFECTS.lifetimeCap, null);
  const core = C.defaults();
  assert.deepStrictEqual(core.config.choiceEffects.scale,
    F.CHOICE_EFFECTS.scale);
  core.worldlines.lujin.affection = 50;
  const r = C.applyChoiceEffect(core, "lujin", "any-choice");
  assert.strictEqual(r.applied, false);
  assert.strictEqual(core.worldlines.lujin.affection, 50, "未標記不擅自加減好感");
  assert.strictEqual(C.applyChoiceEffect(core, "lujin", "x", 5).applied, true);
  assert.strictEqual(core.worldlines.lujin.affection, 55);
  // 玩家可見戀愛面板不外露好感數字/狀態碼（core 與 gap456 入口）
  const coreSrc = read("astra-core-v2.js");
  assert.ok(!coreSrc.includes("'好感 ' + w.affection"), "core 面板不顯示好感數字");
  assert.ok(!coreSrc.includes("esc(w.confession)"), "core 面板不顯示狀態碼");
  const gapSrc = read("astra-gap456.js");
  assert.ok(!/好感[^<']*'\s*\+\s*cur\.affinity/.test(gapSrc),
    "gap456 入口不顯示好感數字");
});

console.log("\n" + passed + " tests passed");
