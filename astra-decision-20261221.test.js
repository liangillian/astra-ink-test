/* 2026-12-21 蓮批准決策落地驗證：node astra-decision-20261221.test.js
   （不需瀏覽器、不碰真實存檔、不宣稱真機/線上驗證） */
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

t("六雙人歌：完成支線即全解鎖（含第二版），index 無好感60/80門檻", () => {
  const idx = read("index.html");
  assert.ok(!/aff\w*>=(60|80)&&[^\]]{0,40}(eclipse|sunday|checkmate)/.test(idx),
    "index 不得殘留雙人歌好感門檻");
  assert.strictEqual((idx.match(/ok=!!dm\./g) || []).length, 3);
  assert.strictEqual((idx.match(/ok2=!!dm\./g) || []).length, 2);
  const s = mem();
  const expect = { "side.duo01": ["eclipse"], "side.duo02": ["overheat"],
    "side.duo03": ["checkmate-v1", "checkmate-v2"],
    "side.duo04": ["sunday-v1", "sunday-v2"],
    "side.duo05": ["unspoken"], "side.duo06": ["perfect-plan"] };
  Object.keys(expect).forEach(id => {
    const r = F.unlockDuoSong(s, id);
    assert.strictEqual(r.ok, true, id);
    assert.deepStrictEqual(r.songIds, expect[id], id);
    assert.strictEqual(F.unlockDuoSong(s, id).already, true, id + " 冪等");
  });
});

t("雙人歌播放：兩人同場才播，換人/多一人/未解鎖不播", () => {
  assert.strictEqual(F.canPlayDuo("sunday-v2", ["silas", "nova"], ["sunday-v2"]), true);
  assert.strictEqual(F.canPlayDuo("sunday-v2", ["silas"], ["sunday-v2"]), false);
  assert.strictEqual(F.canPlayDuo("checkmate-v2", ["viren", "nova"], ["checkmate-v2"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren", "silas", "nova"], ["eclipse"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren", "silas"], []), false);
});

t("支線門檻：進度開放、戀愛另需好感資格、已讀不收回", () => {
  assert.strictEqual(F.sideUnlocked("side.growth01", ["ch11"], {}), false);
  assert.strictEqual(F.sideUnlocked("side.growth01", ["ch12"], {}), true);
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch12"], {}), false,
    "無好感資格不開");
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch12"], {},
    { affinity: { viren: 99 } }), false);
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch12"], {},
    { affinity: { viren: 100 } }), true);
  assert.strictEqual(F.sideUnlocked("side.romance01", ["ch11"], {},
    { affinity: { viren: 999 } }), false, "進度未到不開");
  assert.strictEqual(F.sideUnlocked("side.romance01", [], { "side.romance01": 1 }), true,
    "已讀不收回");
  const flow = read("astra-storynew-flow.js");
  assert.ok(flow.includes('h.textContent="🔒 故事尚未展開"'),
    "未解鎖支線不顯示原標題");
});

t("城市：逐城開放、名稱地理可見、未開放不可造訪不曝光特殊場所、已解鎖不收回", () => {
  const cities = PL.data.cities;
  const by = id => cities.filter(c => c.id === id)[0];
  assert.strictEqual(PL.logic.cityOpen(by("celoria"), []), true);
  // 廢除四城 ch06 同開：ch06 只開晞和
  assert.strictEqual(PL.logic.cityOpen(by("solenne"), ["ch06"]), true);
  assert.strictEqual(PL.logic.cityOpen(by("jinsara"), ["ch06"]), false);
  assert.strictEqual(PL.logic.cityOpen(by("avelora"), ["ch06"]), false);
  assert.strictEqual(PL.logic.cityOpen(by("mistvale"), ["ch06"]), false);
  assert.strictEqual(PL.logic.cityOpen(by("jinsara"), ["ch08"]), true);
  assert.strictEqual(PL.logic.cityOpen(by("avelora"), ["ch10"]), true);
  assert.strictEqual(PL.logic.cityOpen(by("mistvale"), ["ch12"]), true);
  const disp = PL.logic.cityDisplay(by("jinsara"), []);
  assert.strictEqual(disp.open, false);
  assert.ok(disp.title.includes("璟川") && disp.sub.includes("首都"),
    "地圖可顯示名稱與地理");
  assert.deepStrictEqual(disp.places, [], "未開放不列場所");
  assert.ok(PL.logic.explore("jinsara", "國家級美術館").includes("還沒排進行程"),
    "未開放不可造訪");
  PL.logic.unlockCity("jinsara");
  assert.strictEqual(PL.logic.cityOpen(by("jinsara"), []), true, "已解鎖不收回");
});

t("戀愛：世界線獨立不互斥、告白進度前置、拒絕不扣分不封鎖", () => {
  const s = C.defaults();
  assert.strictEqual(s.config.romanceRules.mutualExclusion, false);
  assert.strictEqual(s.config.romanceRules.autoPublic, false);
  s.worldlines.lujin.affection = 120;
  const blocked = C.confess(s, "lujin", "accept", "2026-12-21",
    { readChapters: ["ch11"] });
  assert.strictEqual(blocked.confession, "none");
  assert.strictEqual(blocked.confessBlockedReason, "progress");
  C.confess(s, "lujin", "accept", "2026-12-21", { readChapters: ["ch12"] });
  assert.strictEqual(s.worldlines.lujin.confession, "accepted");
  assert.strictEqual(s.worldlines.lujin.visibility, "private", "不自動公開");
  s.worldlines.baiyuche.affection = 150;
  C.confess(s, "baiyuche", "accept", "2026-12-21", { readChapters: ["ch12"] });
  assert.strictEqual(s.worldlines.baiyuche.confession, "accepted",
    "不互斥：第二條世界線可成立");
  assert.strictEqual(s.worldlines.lujin.confession, "accepted", "不影響他人");
  const s2 = C.defaults();
  s2.worldlines.xiayaoan.affection = 130;
  C.confess(s2, "xiayaoan", "reject", "2026-12-21", { readChapters: ["ch12"] });
  assert.strictEqual(s2.worldlines.xiayaoan.affection, 130, "拒絕不扣分");
  C.confess(s2, "xiayaoan", "accept", "2026-12-21", { readChapters: ["ch12"] });
  assert.strictEqual(s2.worldlines.xiayaoan.confession, "accepted", "拒絕不封鎖");
});

t("戀愛公開：須玩家主動確認、未交往不可公開、只改該世界線", () => {
  const s = C.defaults();
  s.worldlines.lujin.affection = 120;
  assert.strictEqual(C.setVisibility(s, "lujin", "public",
    { playerConfirmed: true }).ok, false, "未交往不可公開");
  C.confess(s, "lujin", "accept", "2026-12-21", { readChapters: ["ch12"] });
  assert.strictEqual(C.setVisibility(s, "lujin", "public", {}).reason,
    "needs-player-confirm");
  assert.strictEqual(s.worldlines.lujin.visibility, "private");
  const r = C.setVisibility(s, "lujin", "public",
    { playerConfirmed: true, at: "2026-12-21T00:00:00Z" });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(s.worldlines.lujin.publicConfirmedAt, "2026-12-21T00:00:00Z");
  assert.strictEqual(s.worldlines.baiyuche.visibility, "private", "不影響他人");
  assert.strictEqual(C.setVisibility(s, "lujin", "private",
    { playerConfirmed: true }).ok, true);
  assert.strictEqual(s.worldlines.lujin.publicConfirmedAt, null);
  /* gap456 fallback 同規則 */
  const core = C.defaults();
  core.worldlines.shenluheng.confession = "accepted";
  assert.strictEqual(G.setVisibilityCore(core, "shenluheng", "public", {}).ok, false);
  assert.strictEqual(G.setVisibilityCore(core, "shenluheng", "public",
    { playerConfirmed: true }).ok, true);
});

t("稱呼漸進：30/80 階段、親暱只在交往後", () => {
  const s = C.defaults();
  const stages = [0, 29, 30, 79, 80, 500].map(v => {
    s.worldlines.lujin.affection = v;
    return C.nicknameStage(s, "lujin");
  });
  assert.deepStrictEqual(stages, [0, 0, 1, 1, 2, 2]);
  s.worldlines.lujin.confession = "accepted";
  assert.strictEqual(C.nicknameStage(s, "lujin"), 3);
});

t("gap456 告白：進度未到擋下且不落狀態、進度到可接受", () => {
  const core = C.defaults();
  const r1 = G.confessCore(core, "lujin", "accept", 120, "2026-12-21",
    C.confess, { readChapters: ["ch05"] });
  assert.strictEqual(r1.ok, false);
  assert.strictEqual(r1.reason, "progress");
  assert.strictEqual(core.worldlines.lujin.confession, "none");
  const r2 = G.confessCore(core, "lujin", "accept", 120, "2026-12-21",
    C.confess, { readChapters: ["ch12"] });
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(core.worldlines.lujin.visibility, "private");
  const data = G.romanceDataFrom(
    { members: { viren: { affinity: 120 } } }, {}, C.defaults(), ["ch05"]);
  assert.strictEqual(data[0].eligible, false, "進度未到入口不可告白");
});

t("選項好感批准尺度：+2/+5/+8/0/-2、無上限、首次計分", () => {
  assert.deepStrictEqual(F.CHOICE_EFFECTS.scale,
    { normal: 2, fit: 5, important: 8, zero: 0, boundary: -2 });
  assert.deepStrictEqual(C.defaults().config.choiceEffects.scale,
    F.CHOICE_EFFECTS.scale);
  assert.strictEqual(F.CHOICE_EFFECTS.dailyCap, null);
  assert.strictEqual(F.CHOICE_EFFECTS.lifetimeCap, null);
});

console.log("\n" + passed + " tests passed");
