/* 本機驗證：node astra-storynew-flow.test.js（不需瀏覽器、不碰真實存檔） */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const F = require("./astra-storynew-flow.js");
const P = require("./astra-story-progress.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
function mem(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: k => (m.has(k) ? m.get(k) : null),
           setItem: (k, v) => m.set(k, String(v)),
           removeItem: k => m.delete(k), _m: m };
}
function saveWith(ink, claims) {
  return JSON.stringify({ player: { name: "顧小蓮" },
    story: { chapter: 1, step: 0, unlocked: 1, completed: false },
    gacha: { starInk: ink, claims: claims || [], cards: {} },
    ledger: [{ id: 7, delta: ink, balanceAfter: ink, source: "初始", createdAt: "x" }],
    nextLedgerId: 8 });
}

t("循序鎖：序章開、未讀前章鎖、已讀可重看、支線逐篇門檻防劇透", () => {
  assert.strictEqual(F.chapterUnlocked("ch00", []), true);
  assert.strictEqual(F.chapterUnlocked("ch01", []), false);
  assert.strictEqual(F.chapterUnlocked("ch01", ["ch00"]), true);
  assert.strictEqual(F.chapterUnlocked("ch05", ["ch05"]), true); /* 已讀重看 */
  assert.strictEqual(F.chapterUnlocked("ch12", ["ch00","ch01"]), false);
  assert.strictEqual(F.sideUnlocked("side.duo01", ["ch00","ch01"], {}), false);
  assert.strictEqual(F.sideUnlocked("side.duo01", ["ch00","ch01","ch02"], {}), false);
  assert.strictEqual(F.sideUnlocked("side.duo01", ["ch09"], {}), true);
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch11"], {}), false);
  assert.strictEqual(F.sideUnlocked("side.life01", ["ch12"], {}), true);
  assert.strictEqual(F.sideUnlocked("side.duo01", [], {"side.duo01":1}), true);
  assert.strictEqual(F.nextUnread(["ch00","ch02"]), "ch01");
  assert.strictEqual(F.nextUnread(F.CHAPTERS), "");
});

t("選項解析：內嵌/合併/單行/標籤四種格式", () => {
  const emb = F.parseEmbedded("敘述。\n\n**選項一**\nA.「甲」\nB.「乙」");
  assert.strictEqual(emb.narrative, "敘述。");
  assert.deepStrictEqual(emb.options.map(o=>o.key), ["A","B"]);
  const comb = F.parseCombined("你決定——A.「好啊。」／B.「先牽手。」");
  assert.strictEqual(comb.options.length, 2);
  assert.strictEqual(F.parseOptionLine("A（不插話）").key, "A");
  assert.strictEqual(F.parseOptionLine("B「提醒時間」").key, "B");
  assert.strictEqual(F.parseOptionLine("一般敘述"), null);
  assert.strictEqual(F.isChoiceLabel("選項：面對拒絕——"), true);
  assert.strictEqual(F.isChoiceLabel("**第08節｜背景：同上｜選項**"), true);
});

t("獎勵真發：入帳+ledger+claim，防重領", () => {
  const s = mem({ [F.SAVE_KEY]: saveWith(500) });
  const rw = F.chapterReward("ch00");
  const r1 = F.award(s, rw.claimId, rw.amount, rw.source, 1000);
  assert.strictEqual(r1.ok, true); assert.strictEqual(r1.balance, 600);
  const save = JSON.parse(s.getItem(F.SAVE_KEY));
  assert.strictEqual(save.gacha.starInk, 600);
  assert.ok(save.gacha.claims.includes("storynew-ch00-v1"));
  const last = save.ledger[save.ledger.length-1];
  assert.deepStrictEqual([last.id,last.delta,last.balanceAfter],[8,100,600]);
  assert.strictEqual(save.nextLedgerId, 9);
  const r2 = F.award(s, rw.claimId, rw.amount, rw.source, 2000);
  assert.strictEqual(r2.already, true);
  assert.strictEqual(JSON.parse(s.getItem(F.SAVE_KEY)).gacha.starInk, 600);
});

t("無主存檔：獎勵排隊不遺失、佇列去重", () => {
  const s = mem();
  const rw = F.sideReward("side.duo01", "雙人支線");
  const r = F.award(s, rw.claimId, rw.amount, rw.source);
  assert.strictEqual(r.pending, true);
  F.award(s, rw.claimId, rw.amount, rw.source);
  const q = JSON.parse(s.getItem(F.PENDING_REWARD_KEY));
  assert.strictEqual(q.length, 1);
  assert.strictEqual(q[0].claimId, "storynew-side-duo01-v1");
  assert.strictEqual(q[0].amount, 50);
});

t("全章完成獎勵 claim 固定，舊版封存補發計畫（skipped 不算）", () => {
  assert.strictEqual(F.completeReward().claimId, "storynew-first-orbit-complete-v1");
  assert.strictEqual(F.completeReward().amount, 300);
  const partial = F.archiveRewardPlan({ read: { prologue: "skipped", ch1: true, ch2: true } });
  assert.deepStrictEqual(partial.map(p=>p.claimId),
    ["fo-archive-ch1-v1","fo-archive-ch2-v1"]);
  const full = { read: {} };
  F.OLD_IDS.forEach(id => full.read[id] = true);
  const plan = F.archiveRewardPlan(full);
  assert.strictEqual(plan.length, 15);
  assert.strictEqual(plan[14].claimId, "fo-archive-complete-v1");
  assert.deepStrictEqual(F.archiveRewardPlan(null), []);
});

t("共同記憶：排入 pending 佇列、id 去重、參與者正確", () => {
  const s = mem();
  const ev = F.memoryEvent("side.duo05", "白予澈 × 沈律衡《UNSPOKEN》", ["A. 安靜坐著"]);
  assert.deepStrictEqual(ev.participants, ["silas","noir"]);
  assert.ok(ev.content.includes("A. 安靜坐著"));
  assert.strictEqual(F.queueMemory(s, ev), true);
  assert.strictEqual(F.queueMemory(s, ev), false);
  const q = JSON.parse(s.getItem(F.PENDING_EVENT_KEY));
  assert.strictEqual(q.length, 1);
  assert.strictEqual(q[0].id, "storynew-side-duo05");
  /* 第一/二章夏曜安、沈律衡尚未招募，記憶不得寫入其名下（2026-12-18 逐章核對） */
  assert.deepStrictEqual(F.memoryEvent("ch01","第一章",[]).participants,
    ["viren","silas"]);
  assert.deepStrictEqual(F.memoryEvent("ch02","第二章",[]).participants,
    ["viren","silas"]);
  assert.deepStrictEqual(F.memoryEvent("ch04","第四章",[]).participants,
    ["viren","silas","nova","noir"]);
});

t("新玩家判定：登記後無舊進度才導向；老玩家/已導向不導", () => {
  assert.strictEqual(F.isNewPlayer({name:"顧小蓮",onboarded:false,oldProgress:false,storyNewRead:0}), true);
  assert.strictEqual(F.isNewPlayer({name:"",onboarded:false,oldProgress:false,storyNewRead:0}), false);
  assert.strictEqual(F.isNewPlayer({name:"顧小蓮",onboarded:true,oldProgress:false,storyNewRead:0}), false);
  assert.strictEqual(F.isNewPlayer({name:"顧小蓮",onboarded:false,oldProgress:true,storyNewRead:0}), false);
  assert.strictEqual(F.hasOldProgress({story:{chapter:3}}, null), true);
  assert.strictEqual(F.hasOldProgress({story:{chapter:1,step:0}}, {read:{ch1:true}}), true);
  assert.strictEqual(F.hasOldProgress({story:{chapter:1,step:0}}, {read:{}}), false);
});

t("setLast 只記續讀位置不標已讀；visited 不算已讀", () => {
  const s = mem();
  P.setLast(s, "ch03", { now: 1000 });
  assert.deepStrictEqual(P.legacyView(s), { read: [], last: "ch03" });
  P.mark(s, "ch00", "read", { now: 2000 });
  assert.deepStrictEqual(P.legacyView(s).read, ["ch00"]);
  assert.strictEqual(P.legacyView(s).last, "ch00");
});

t("接線檢查：index/story-new 載入整合層，舊版資料與入口保留", () => {
  const idx = fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
  const sn = fs.readFileSync(path.join(__dirname,"story-new.html"),"utf8");
  assert.ok(idx.includes("astra-storynew-flow.js"));
  assert.ok(sn.includes("astra-storynew-flow.js"));
  assert.ok(!sn.includes("prog.read.push")); /* 捲動不再標已讀 */
  assert.ok(fs.existsSync(path.join(__dirname,"story-data.json"))); /* 舊封存不刪 */
  F.SIDES.forEach(id => assert.ok(sn.includes("id='"+id+"'"), id));
  F.CHAPTERS.forEach(id => assert.ok(sn.includes('id="'+id+'"'), id));
});

t("逐章核對回歸：第一/二章選項齊全、分支標註與隱藏接線", () => {
  const sn = fs.readFileSync(path.join(__dirname,"story-new.html"),"utf8");
  const flow = fs.readFileSync(path.join(__dirname,"astra-storynew-flow.js"),"utf8");
  const data = JSON.parse(fs.readFileSync(path.join(__dirname,"story-new-v2.json"),"utf8"));
  assert.ok(sn.includes("你們剛才吵什麼了")); /* ch1 選項曾遺失 */
  assert.ok(sn.includes("怎麼把陸燼從沙發上弄起來")); /* ch2 選項曾遺失 */
  assert.ok(!sn.includes("- 狀態：APPROVED DRAFT")); /* ch2 狀態欄不進正文 */
  assert.ok((sn.match(/data-sn-branch/g) || []).length >= 200);
  assert.ok(flow.includes("data-sn-branch"));
  assert.strictEqual(data.chapters.length, 13);
  assert.strictEqual(data.sideStories.length, 19);
  /* 公開/內部分級：內部欄位不進公開 JSON（完整版在製作人備份） */
  assert.ok(!data.timelineStatus && !data.note);
  data.chapters.concat(data.sideStories).forEach(c => {
    assert.ok(c.choiceGroups && c.reward, c.title);
    ["knowledge","art","geminiReview","selfReview","sourceFile","meta","status"]
      .forEach(k => assert.ok(!(k in c), c.title + " 不應含內部欄位 " + k));
  });
});

t("音樂表與雙人歌對應：六首齊全、id 在表內、人物與支線一致", () => {
  const expect = {
    "side.duo01": ["eclipse", ["viren","silas"]],
    "side.duo02": ["overheat", ["viren","nova"]],
    "side.duo03": ["checkmate-v1", ["viren","noir"]],
    "side.duo04": ["sunday-v1", ["silas","nova"]],
    "side.duo05": ["unspoken", ["silas","noir"]],
    "side.duo06": ["perfect-plan", ["nova","noir"]]
  };
  Object.keys(expect).forEach(id => {
    assert.strictEqual(F.DUO_SONGS[id].songId, expect[id][0], id);
    assert.deepStrictEqual(F.DUO_SONGS[id].people, expect[id][1], id);
    assert.ok(F.MUSIC[expect[id][0]].src.startsWith(F.MUSIC_ASSET_BASE), id);
  });
  ["bgm","bgm2","ink","orbit","velvet","lunar","shine","crown",
   "checkmate-v2","sunday-v2"].forEach(id => assert.ok(F.MUSIC[id], id));
  Object.keys(F.DUO_COVERS).forEach(id =>
    assert.ok(F.DUO_SONGS[id], "封面只掛雙人支線 " + id));
});

t("場景音樂判定：序章整首、未解鎖不播雙人歌、未發行個人歌不提前播", () => {
  assert.strictEqual(F.sceneMusicFor("ch00", []), "ink");
  assert.strictEqual(F.sceneMusicFor("ch02", []), "bgm"); /* 清唱不配 velvet/lunar */
  assert.strictEqual(F.sceneMusicFor("ch03", []), "bgm");
  assert.strictEqual(F.sceneMusicFor("ch07", []), "bgm"); /* OVERHEAT 僅伏筆 */
  assert.strictEqual(F.sceneMusicFor("ch08", []), "bgm"); /* 不提前播 ink */
  assert.strictEqual(F.sceneMusicFor("side.duo01", []), "bgm");
  assert.strictEqual(F.sceneMusicFor("side.duo01", ["eclipse"]), "eclipse");
  assert.strictEqual(F.sceneMusicFor("side.duo04", ["sunday-v1"]), "sunday-v1");
  assert.strictEqual(F.sceneMusicFor("side.growth01", ["velvet"]), "bgm");
  /* 雙人同場才播：單人/錯配/三人都不播 */
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren"], ["eclipse"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren","nova"], ["eclipse"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren","silas","nova"], ["eclipse"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse", ["silas","viren"], ["eclipse"]), true);
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren","silas"], []), false);
});

t("雙人歌解鎖：寫 index 既有旗標鍵、冪等防重領、UNSPOKEN 不動舊封存進度", () => {
  const s = mem({ [F.SAVE_KEY]: saveWith(0) });
  const r1 = F.unlockDuoSong(s, "side.duo01");
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(s.getItem("astra-duet-met-eclipse:share-local"), "1");
  assert.strictEqual(F.unlockDuoSong(s, "side.duo01").already, true);
  F.unlockDuoSong(s, "side.duo04");
  assert.strictEqual(s.getItem("astra-duet-met-sunday:share-local"), "1");
  F.unlockDuoSong(s, "side.duo03");
  assert.strictEqual(s.getItem("astra-duet-met-checkmate:share-local"), "1");
  F.unlockDuoSong(s, "side.duo02");
  assert.strictEqual(s.getItem("astra-overheat-chapter-done:share-local"), "1");
  F.unlockDuoSong(s, "side.duo06");
  assert.strictEqual(s.getItem("astra-perfect-plan-chapter-done:share-local"), "1");
  const s2 = mem({ "astra-first-orbit-v1":
    JSON.stringify({ read: { ch1: true }, branch: {} }) });
  assert.strictEqual(F.unlockDuoSong(s2, "side.duo05").ok, true);
  const old = JSON.parse(s2.getItem("astra-first-orbit-v1"));
  assert.strictEqual(old.branch.unspoken, true);
  assert.strictEqual(old.read.ch1, true); /* 舊封存進度保留 */
  assert.strictEqual(F.unlockDuoSong(s2, "side.duo05").already, true);
  assert.strictEqual(F.unlockDuoSong(s, "side.life01").ok, false);
});

t("星墨紀事解鎖：併入 core archiveUnlocked、保留其他欄位、冪等", () => {
  const s = mem({ [F.CORE_KEY]:
    JSON.stringify({ archiveUnlocked: [0], worldlines: { lujin: {} } }) });
  const r = F.unlockArchive(s, F.CHAPTER_ARCHIVE.ch12);
  assert.deepStrictEqual(r.added, [8, 9]);
  const core = JSON.parse(s.getItem(F.CORE_KEY));
  assert.deepStrictEqual(core.archiveUnlocked, [0, 8, 9]);
  assert.ok(core.worldlines.lujin);
  assert.deepStrictEqual(F.unlockArchive(s, [8, 9]).added, []);
  const fresh = mem();
  assert.deepStrictEqual(F.unlockArchive(fresh, [10]).added, [10]);
  /* 紀事 candidate 章節不擅自對應 */
  ["ch01","ch02","ch03","ch06"].forEach(id =>
    assert.ok(!F.CHAPTER_ARCHIVE[id], id));
});

t("選項好感批准尺度：無每日/終身上限、首次計分", () => {
  assert.deepStrictEqual(F.CHOICE_EFFECTS.scale,
    { normal: 2, fit: 5, important: 8, zero: 0, boundary: -2 });
  assert.strictEqual(F.CHOICE_EFFECTS.dailyCap, null);
  assert.strictEqual(F.CHOICE_EFFECTS.lifetimeCap, null);
  assert.strictEqual(F.CHOICE_EFFECTS.firstScoreOnly, true);
});

t("接線檢查：音樂引擎/封面/解鎖回補在 flow 內，story-new 正文未加破圖", () => {
  const flow = fs.readFileSync(path.join(__dirname,"astra-storynew-flow.js"),"utf8");
  assert.ok(flow.includes("IntersectionObserver"));
  assert.ok(flow.includes("pagehide"));
  assert.ok(flow.includes("object-fit:contain"));
  assert.ok(flow.includes("backfillUnlocks"));
  assert.ok(flow.includes("收進歌單了"));
});

console.log("\n" + passed + " tests passed");
