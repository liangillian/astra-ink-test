/* 任務A（2026-12-21）：城市逐城開放／選項好感／經濟上限／戀愛 fail-closed
   node astra-taskA-20261221.test.js（不需瀏覽器、不碰真實存檔） */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const F = require("./astra-storynew-flow.js");
const C = require("./astra-core-v2.js");
const G = require("./astra-gap456.js");
global.localStorage = { _m: {}, getItem(k) { return this._m[k] || null; },
  setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } };
require("./astra-playerlife.js");
const PL = global.AstraPlayerLife;
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");
let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
function mem(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: k => (m.has(k) ? m.get(k) : null),
           setItem: (k, v) => m.set(k, String(v)),
           removeItem: k => m.delete(k), _m: m };
}
function mainSave(aff) {
  const members = {};
  ["viren", "silas", "nova", "noir"].forEach(id =>
    members[id] = { affinity: (aff && aff[id]) || 0 });
  return JSON.stringify({ player: { name: "顧測試" }, members,
    gacha: { starInk: 0, claims: [] }, ledger: [], nextLedgerId: 1 });
}

/* ---------- 1 城市 ---------- */
t("城市：四城不再 ch06 同開，逐城分散開放且可配置", () => {
  assert.deepStrictEqual(PL.logic.CITY_REQ,
    { celoria: null, solenne: "ch06", jinsara: "ch08",
      avelora: "ch10", mistvale: "ch12" });
  const by = id => PL.data.cities.filter(c => c.id === id)[0];
  const ALLCH = ["ch00","ch01","ch02","ch03","ch04","ch05","ch06","ch07",
    "ch08","ch09","ch10","ch11","ch12"];
  const at = ch => ["celoria", "solenne", "jinsara", "avelora", "mistvale"]
    .filter(id => PL.logic.cityOpen(by(id),
      ch ? ALLCH.slice(0, ALLCH.indexOf(ch) + 1) : []));
  assert.deepStrictEqual(at(null), ["celoria"]);
  assert.deepStrictEqual(at("ch06"), ["celoria", "solenne"]);
  assert.deepStrictEqual(at("ch08"), ["celoria", "solenne", "jinsara"]);
  assert.deepStrictEqual(at("ch10"),
    ["celoria", "solenne", "jinsara", "avelora"]);
  assert.deepStrictEqual(at("ch12"),
    ["celoria", "solenne", "jinsara", "avelora", "mistvale"]);
});

t("城市：名稱地理可見、未開放不可造訪/旅行、不曝光特殊場所", () => {
  const by = id => PL.data.cities.filter(c => c.id === id)[0];
  const disp = PL.logic.cityDisplay(by("mistvale"), []);
  assert.ok(disp.title.includes("霧嶺") && disp.sub.includes("山區"));
  assert.deepStrictEqual(disp.places, []);
  assert.ok(!JSON.stringify(disp).includes("璟庭雲泉"), "特殊場所不曝光");
  assert.ok(PL.logic.explore("mistvale", "溫泉街").includes("還沒排進行程"));
  assert.ok(PL.logic.planTrip("玩家獨自旅行", "mistvale").includes("還沒排進行程"));
  // 已開放城市的特殊場所依知情：家世未揭露不顯示璟庭系
  const cel = PL.logic.cityDisplay(by("celoria"), ["ch04","ch05","ch12"]);
  assert.ok(cel.places.includes("星蝕方舟娛樂"));
  const jin = PL.logic.cityDisplay(by("jinsara"), ["ch06","ch08"]);
  assert.ok(!jin.places.includes("璟庭御邸"), "揭露前不顯示");
  assert.ok(/還沒認識|還沒排進行程/.test(PL.logic.explore("jinsara", "璟庭御邸")));
  PL.logic.setReveal(2);
  assert.ok(PL.logic.cityDisplay(by("jinsara"), ["ch06","ch08"])
    .places.includes("璟庭御邸"), "揭露後可見");
  PL.logic.setReveal(0);
});

/* ---------- 2 選項好感 ---------- */
t("選項標記：98 組 229 選項全覆蓋 story-new-v2、值域合法、未標記誠實列出", () => {
  const data = JSON.parse(read("story-new-v2.json"));
  let groups = 0, options = 0;
  data.chapters.concat(data.sideStories).forEach(sec => {
    sec.choiceGroups.forEach((g, gi) => {
      groups++;
      const gid = sec.sectionId + "#" + gi;
      assert.ok(F.CHOICE_AFFINITY[gid], gid + " 未標記");
      g.options.forEach(o => {
        options++;
        const d = F.choiceAffinityFor(gid, o);
        assert.ok(d && Object.keys(d).length, gid + ":" + o);
        Object.entries(d).forEach(([m, v]) => {
          assert.ok(["viren", "silas", "nova", "noir"].includes(m));
          assert.ok([8, 5, 2, 0, -2].includes(v), gid + o + m + v);
        });
      });
    });
  });
  assert.strictEqual(groups, 98);
  assert.strictEqual(options, 229);
  assert.strictEqual(Object.keys(F.CHOICE_AFFINITY).length, 98);
  assert.ok(F.CHOICE_EFFECTS.unmarked[0].includes("side.duo05"));
  assert.strictEqual(F.CHOICE_EFFECTS.dailyCap, null);
  assert.strictEqual(F.CHOICE_EFFECTS.lifetimeCap, null);
});

t("選項計分：首次計分、改答案不刷、雙人獨立不平分、負面與非戀愛不懲罰", () => {
  const ls = mem({ "astra-ink-share-save-v1": mainSave() });
  const reader = { choices: {}, choicesScored: {} };
  // 雙人 side.duo01 A：陸燼白予澈各 +5（不平分）
  let r = F.applyChoiceAffinity(ls, "side.duo01#0", "A", reader);
  assert.strictEqual(r.ok, true);
  let save = JSON.parse(ls.getItem("astra-ink-share-save-v1"));
  assert.strictEqual(save.members.viren.affinity, 5);
  assert.strictEqual(save.members.silas.affinity, 5);
  // 重讀改答案 B 不重算、不倒扣
  r = F.applyChoiceAffinity(ls, "side.duo01#0", "B", reader);
  assert.strictEqual(r.already, true);
  save = JSON.parse(ls.getItem("astra-ink-share-save-v1"));
  assert.strictEqual(save.members.viren.affinity, 5);
  // reader 遺失也擋（主存檔 claim）
  r = F.applyChoiceAffinity(ls, "side.duo01#0", "C", {});
  assert.strictEqual(r.already, true);
  // 界線 -2、地板 0
  F.applyChoiceAffinity(ls, "ch01#1", "C", reader);
  save = JSON.parse(ls.getItem("astra-ink-share-save-v1"));
  assert.strictEqual(save.members.viren.affinity, 3);
  // 告白暫緩/拒絕 0，不扣分
  F.applyChoiceAffinity(ls, "side.romance01#1", "C", reader);
  save = JSON.parse(ls.getItem("astra-ink-share-save-v1"));
  assert.strictEqual(save.members.viren.affinity, 3);
  // 未標記不計分；無主存檔 pending 不標記
  assert.strictEqual(F.applyChoiceAffinity(ls, "nope#0", "A", reader).ok, false);
  const empty = mem();
  const r2 = F.applyChoiceAffinity(empty, "ch00#0", "A", {});
  assert.strictEqual(r2.pending, true);
});

t("支線好感無循環依賴：戀愛支線入口不靠其內選項、數值不顯示對話", () => {
  // 入口仍須進度+好感資格；戀愛支線內選項好感在入口之後才取得
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch12"], {},
    { affinity: { viren: 99 } }), false);
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch12"], {},
    { affinity: { viren: 100 } }), true);
  const flow = read("astra-storynew-flow.js");
  assert.ok(!/toast\([^)]*好感/.test(flow), "toast 不顯示好感數值");
  assert.ok(flow.includes("applyChoiceAffinity(ls,gid,o.key,st)"),
    "點擊接線");
});

/* ---------- 3 經濟 ---------- */
t("經濟：小遊戲全域每日領獎 9 次（非單款 3 次）、卡加成保留、達上限可玩無貨幣", () => {
  const idx = read("index.html");
  assert.ok(idx.includes("__globalRewards<9"), "全域 9 次判定");
  assert.ok(idx.includes("Object.values(t.miniGames||{})"), "跨遊戲合計");
  assert.ok(!idx.includes("rewardsLeftToday:Math.max(0,3-"), "舊單款 3 次移除");
  assert.ok(idx.includes("rewardsLeftToday:Math.max(0,9-(__globalRewards+(l?1:0)))"));
  // 達上限 l=false 時星墨/星幣皆 0，但仍回 ok 可玩、成績照記
  assert.ok(idx.includes("let p=l?Yr(") && idx.includes("coins=l?__coinGrant("));
  assert.ok(idx.includes("eqC?{R:5,SR:10,SSR:20}[eqC.rarity]:0"),
    "帶卡加成保留");
  assert.ok(idx.includes("今天小遊戲的獎勵已領滿 9 次"));
});

t("經濟：AP 購買每日合計 3 次星墨星幣共用、其他商品不變、機率保底價格不動", () => {
  const idx = read("index.html");
  assert.ok(idx.includes('__apCombined=e.itemId==="ap1"'));
  assert.ok(idx.includes("dayCap=__apCombined?3:"));
  assert.ok(idx.includes("行動點用星墨和星幣合計每天最多"));
  assert.ok(idx.includes('cap=id==="ap1"?3:'), "商城 UI 剩餘次數同步");
  // 價格與其他商品上限維持
  assert.ok(idx.includes("ap1:{price:120,ink:300,day:3,dayInk:10}"));
  assert.ok(idx.includes("energy:{price:80,ink:250,day:5,dayInk:15}"));
  // 抽卡機率/保底/價格維持（既有字串抽查）
  assert.ok(/SSR[^<]{0,40}3%|3%[^<]{0,40}SSR/.test(idx) ||
    idx.includes("0.03"), "SSR 機率字串存在");
});

/* ---------- 4 戀愛 ---------- */
t("戀愛：舊呼叫未傳進度一律不放行（core/gap456/fallback/入口）", () => {
  const s = C.defaults(); s.worldlines.lujin.affection = 200;
  assert.strictEqual(C.confess(s, "lujin", "accept", "2026-12-21")
    .confession, "none", "core 無 ctx 不放行");
  assert.strictEqual(s.worldlines.lujin.confessBlockedReason, "progress");
  assert.strictEqual(C.confess(s, "lujin", "accept", "2026-12-21", {})
    .confession, "none");
  assert.strictEqual(C.confess(s, "lujin", "accept", "2026-12-21",
    { readChapters: "ch12" }).confession, "none", "非陣列不放行");
  const b = C.defaults();
  assert.strictEqual(G.confessCore(b, "lujin", "accept", 200,
    "2026-12-21", C.confess).ok, false);
  assert.strictEqual(G.confessCore(b, "lujin", "accept", 200,
    "2026-12-21", null).ok, false, "fallback 無 ctx 不放行");
  assert.strictEqual(b.worldlines.lujin.confession, "none");
  const data = G.romanceDataFrom(
    { members: { viren: { affinity: 200 } } }, {}, C.defaults());
  assert.strictEqual(data[0].eligible, false, "入口無進度不可告白");
  // 進度齊全才放行；拒絕/暫緩不受進度限制且不扣分
  assert.strictEqual(G.confessCore(b, "lujin", "accept", 200,
    "2026-12-21", null, { readChapters: ["ch12"] }).ok, true);
  const s2 = C.defaults(); s2.worldlines.xiayaoan.affection = 130;
  C.confess(s2, "xiayaoan", "reject", "2026-12-21");
  assert.strictEqual(s2.worldlines.xiayaoan.affection, 130);
});

t("戀愛：公開只改該世界線、他人聊天/群/經營不污染（後端同規則）", () => {
  const s = C.defaults();
  s.worldlines.lujin.affection = 120;
  C.confess(s, "lujin", "accept", "2026-12-21", { readChapters: ["ch12"] });
  assert.strictEqual(s.worldlines.lujin.visibility, "private");
  assert.strictEqual(C.setVisibility(s, "lujin", "public", {}).ok, false);
  assert.strictEqual(C.setVisibility(s, "lujin", "public",
    { playerConfirmed: true }).ok, true);
  ["baiyuche", "xiayaoan", "shenluheng"].forEach(m => {
    assert.strictEqual(s.worldlines[m].visibility, "private");
    assert.strictEqual(s.worldlines[m].confession, "none");
  });
  const relay = read("deploy/chat-relay/index.ts");
  assert.ok(relay.includes('confession === "accepted"') &&
    relay.includes("affinity < threshold") &&
    relay.includes("!readSet.has(reqCh)"),
    "後端 accepted 須好感+進度齊全，否則降 none");
  assert.ok(relay.includes("!group"), "群聊不進戀愛世界線");
  const flow = read("astra-storynew-flow.js");
  assert.ok(flow.includes("queuePendingConfession"),
    "戀愛支線告白走同一規則佇列");
  const gap = read("astra-gap456.js");
  assert.ok(gap.includes("processPendingConfessions()"));
});

console.log("\n" + passed + " tests passed");
