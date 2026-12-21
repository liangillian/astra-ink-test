/* 本機驗證：node astra-music-anchor.test.js（不需瀏覽器、不碰真實存檔）
   章內段落切歌錨點（r 版）：錨點存在/唯一/順序、切歌目標正確、
   未解鎖不播雙人/個人/團體背景音、退出/背景/開關行為接線（邏輯層；
   真機實聽未驗，headless 屬模擬）。 */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const F = require("./astra-storynew-flow.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }

const html = fs.readFileSync(path.join(__dirname, "story-new.html"), "utf8");
const flow = fs.readFileSync(path.join(__dirname, "astra-storynew-flow.js"), "utf8");

function sectionParas(secId) {
  const re = new RegExp("<section id=[\"']" + secId.replace(/\./g, "\\.") +
    "[\"']>([\\s\\S]*?)</section>");
  const m = html.match(re);
  assert.ok(m, "story-new.html 找不到段落 " + secId);
  return [...m[1].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
    .map(x => x[1].replace(/<[^>]+>/g, ""));
}

t("錨點表完整性：46 錨點、歌在音樂表內、依據齊全", () => {
  assert.strictEqual(F.MUSIC_ANCHORS.length, 46);
  F.MUSIC_ANCHORS.forEach(a => {
    assert.ok(a.sec && a.match && a.kind && a.basis, JSON.stringify(a));
    if (a.kind === "silence") assert.strictEqual(a.song, null, a.match);
    else assert.ok(F.MUSIC[a.song], a.sec + " " + a.song + " 不在音樂表");
    if (a.kind === "duo" || a.kind === "personal" || a.kind === "group")
      assert.ok(Array.isArray(a.present) && a.present.length, a.match);
  });
});

t("錨點存在：match 在該段落正文唯一命中且依段落順序遞增", () => {
  const bySec = {};
  F.MUSIC_ANCHORS.forEach(a => { (bySec[a.sec] = bySec[a.sec] || []).push(a); });
  Object.keys(bySec).forEach(secId => {
    const paras = sectionParas(secId);
    let last = -1;
    bySec[secId].forEach(a => {
      const hits = paras.map((p, i) => p.includes(a.match) ? i : -1)
        .filter(i => i >= 0);
      assert.deepStrictEqual(hits.length, 1,
        secId + " 錨點應唯一命中：" + a.match + " 命中 " + hits.length);
      assert.ok(hits[0] > last, secId + " 錨點順序應遞增：" + a.match);
      last = hits[0];
    });
  });
});

t("必備錨點：ch09 整首 Ink、ch11 舞台、安可 Orbit Line", () => {
  const find = (sec, song) => F.anchorsFor(sec).find(a => a.song === song);
  assert.ok(find("ch09", "ink").match.includes("整首播放"));
  assert.strictEqual(find("ch11", "ink").kind, "performance");
  assert.ok(find("ch00", "orbit").match.includes("Orbit Line"));
  /* 劇情內演出事件不以歌單解鎖擋：未解鎖也播（序章先例） */
  const none = { unlockedIds: [], readChapters: [] };
  assert.strictEqual(F.musicAtAnchor(find("ch09", "ink"), none), "ink");
  assert.strictEqual(F.musicAtAnchor(find("ch11", "ink"), none), "ink");
  assert.strictEqual(F.musicAtAnchor(find("ch00", "orbit"), none), "orbit");
});

t("段內切歌序列：序章 Ink→輕音樂→停→Orbit→輕音樂，往回捲可逆", () => {
  const none = { unlockedIds: [], readChapters: [] };
  const seq = [-1, 0, 1, 2, 3, 4].map(i => F.musicAtPosition("ch00", i, none));
  assert.deepStrictEqual(seq, ["ink", "ink", "bgm", null, "orbit", "bgm"]);
  assert.strictEqual(F.musicAtPosition("ch00", 1, none), "bgm"); /* 回捲中場 */
  assert.strictEqual(F.musicAtPosition("ch09", -1, none), "bgm");
  assert.strictEqual(F.musicAtPosition("ch09", 0, none), "ink");
  assert.strictEqual(F.musicAtPosition("ch09", 1, none), "bgm");
  assert.strictEqual(F.musicAtPosition("ch11", -1, none), "bgm"); /* 後台輕音樂 */
  assert.strictEqual(F.musicAtPosition("ch11", 0, none), "ink");
  assert.strictEqual(F.musicAtPosition("ch11", 1, none), "bgm");
  assert.strictEqual(F.musicAtPosition("ch10", 0, none), "ink"); /* MV */
  assert.strictEqual(F.musicAtPosition("ch10", 1, none), "bgm");
  assert.strictEqual(F.musicAtPosition("ch10", 2, none), "ink"); /* 彩排 */
  assert.strictEqual(F.musicAtPosition("ch10", 3, none), "bgm");
  assert.strictEqual(F.musicAtPosition("ch10", 4, none), null); /* 露台無歌 */
  assert.strictEqual(F.musicAtPosition("ch02", 0, none), null); /* 清唱退場 */
  assert.strictEqual(F.musicAtPosition("ch02", 1, none), "bgm");
  assert.strictEqual(F.musicAtPosition("ch01", 0, none), "bgm2"); /* 酒吧換慢歌 */
  assert.strictEqual(F.musicAtPosition("ch08", 0, none), null); /* 深夜無背景 */
  assert.strictEqual(F.musicAtPosition("ch08", 1, none), "bgm");
});

t("無錨點章節沿用段首判定：未發行/伏筆不提前播", () => {
  const none = { unlockedIds: [], readChapters: [] };
  ["ch03", "ch04", "ch05", "ch06", "ch07", "ch12"].forEach(sec => {
    assert.strictEqual(F.anchorsFor(sec).length, 0, sec);
    assert.strictEqual(F.musicAtPosition(sec, -1, none), "bgm", sec);
  });
});

t("雙人錨點：未解鎖退回輕音樂、已解鎖且兩人同場才播、段首不先播", () => {
  const duoSecs = ["side.duo01", "side.duo02", "side.duo03",
    "side.duo04", "side.duo05", "side.duo06"];
  duoSecs.forEach(sec => {
    const a = F.anchorsFor(sec)[0];
    assert.strictEqual(a.kind, "duo", sec);
    assert.deepStrictEqual(a.present, F.DUO_SONGS[sec].people, sec);
    assert.strictEqual(a.song, F.DUO_SONGS[sec].songId, sec);
    assert.strictEqual(F.musicAtPosition(sec, -1,
      { unlockedIds: [a.song], readChapters: [] }), "bgm", sec + " 段首");
    assert.strictEqual(F.musicAtPosition(sec, 0,
      { unlockedIds: [], readChapters: [] }), "bgm", sec + " 未解鎖");
    assert.strictEqual(F.musicAtPosition(sec, 0,
      { unlockedIds: [a.song], readChapters: [] }), a.song, sec + " 已解鎖");
  });
  /* 錯配/單人/三人不播（canPlayDuo 既有規則） */
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren"], ["eclipse"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse", ["viren", "nova"], ["eclipse"]), false);
  assert.strictEqual(F.canPlayDuo("eclipse",
    ["viren", "silas", "nova"], ["eclipse"]), false);
});

t("個人錨點：未解鎖退回輕音樂、讀完 ch11 發行後播、本人不在場不播", () => {
  const cases = [["side.growth01", "velvet"], ["side.growth02", "lunar"],
    ["side.growth03", "shine"], ["side.growth04", "crown"]];
  cases.forEach(([sec, song]) => {
    const idx = F.anchorsFor(sec).findIndex(a => a.song === song);
    assert.ok(idx >= 0, sec);
    assert.strictEqual(F.musicAtPosition(sec, idx,
      { unlockedIds: [], readChapters: ["ch10"] }), "bgm", sec + " 未發行");
    assert.strictEqual(F.musicAtPosition(sec, idx,
      { unlockedIds: [], readChapters: ["ch11"] }), song, sec + " 已發行");
    assert.strictEqual(F.musicAtPosition(sec, idx,
      { unlockedIds: [song], readChapters: [] }), song, sec + " 已解鎖");
    assert.strictEqual(F.musicAtPosition(sec, -1,
      { unlockedIds: [song], readChapters: ["ch12"] }), "bgm", sec + " 段首");
  });
  assert.strictEqual(F.canPlayPersonal("velvet", ["silas"],
    { unlockedIds: ["velvet"], readChapters: [] }), false);
  assert.strictEqual(F.canPlayPersonal("velvet", ["viren"],
    { unlockedIds: [], readChapters: [] }), false);
  assert.strictEqual(F.canPlayPersonal("ink", ["viren"],
    { unlockedIds: ["ink"], readChapters: ["ch12"] }), false); /* 非個人歌 */
});

t("life05 每則對應：段落依序切歌、未解鎖雙人退回輕音樂換人換歌", () => {
  const list = F.anchorsFor("side.life05");
  assert.deepStrictEqual(list.map(a => a.song),
    ["ink", "orbit", "velvet", "lunar", "shine", "crown",
     "eclipse", "sunday-v1", "checkmate-v1", "overheat",
     "perfect-plan", "unspoken"]);
  const full = { unlockedIds: ["eclipse", "sunday-v1", "checkmate-v1",
    "overheat", "perfect-plan", "unspoken"], readChapters: ["ch12"] };
  assert.deepStrictEqual(list.map((a, i) =>
    F.musicAtPosition("side.life05", i, full)), list.map(a => a.song));
  const none = { unlockedIds: [], readChapters: [] };
  assert.deepStrictEqual(list.map((a, i) =>
    F.musicAtPosition("side.life05", i, none)),
    list.map(() => "bgm")); /* 全未解鎖全退輕音樂 */
});

t("退出/背景/開關/淡入淡出接線（邏輯層，headless 模擬）", () => {
  assert.ok(flow.includes('window.addEventListener("pagehide",stopMusic)'));
  assert.ok(flow.includes("visibilitychange"));
  assert.ok(flow.includes("if(document.hidden)stopMusic()"));
  assert.ok(flow.includes("else resumeMusic()")); /* 回前景恢復（核對 src＋補音量） */
  assert.ok(flow.includes('window.addEventListener("pageshow",resumeMusic)'));
  assert.ok(flow.includes("MUSIC_PREF_KEY")); /* 開關偏好保存 */
  assert.ok(flow.includes("evalMusicPosition(true)")); /* 重開接回目前位置 */
  assert.ok(flow.includes("fadeTo(0,swap)")); /* 換歌淡出再淡入不閃黑 */
  assert.ok(flow.includes("armGesture")); /* 自動播放被擋等首次操作 */
  assert.ok(flow.includes("snLocked")); /* 鎖定段落不切歌 */
  assert.ok(flow.includes("data-sn-music-anchor") ||
    flow.includes("snMusicAnchor"));
});

t("音檔路徑：絕對路徑與 index 一致，測試服相對路徑會 404 不可用", () => {
  /* 2026-12-18 驗收實測：astra-ink-test/assets/music/* 16 首＋3 封面
     全 404，正式服 astra-ink-game/assets/music/* 全 200。 */
  assert.strictEqual(F.MUSIC_ASSET_BASE,
    "https://liangillian.github.io/astra-ink-game/assets/music/");
  assert.strictEqual(Object.keys(F.MUSIC).length, 16);
  Object.values(F.MUSIC).forEach(d =>
    assert.ok(d.src.startsWith(F.MUSIC_ASSET_BASE) && d.src.endsWith(".mp3"), d.src));
  Object.values(F.DUO_COVERS).forEach(d =>
    assert.ok(d.src.startsWith(F.MUSIC_ASSET_BASE), d.src));
  const index = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  Object.entries(F.MUSIC).forEach(([id, d]) =>
    assert.ok(index.includes(d.src), id + " 音檔 URL 須與 index 音樂表一致"));
  Object.values(F.DUO_COVERS).forEach(d =>
    assert.ok(index.includes(d.src), "封面 URL 須與 index 一致 " + d.src));
});

t("淡出中斷恢復接線：stopMusic 對齊 src、resumeMusic 補音量、同 src 不重載", () => {
  /* headless 捲動模擬實測（2026-12-18）：淡出 600ms 內切背景或關音樂，
     swap 回呼被 clearInterval 吃掉，舊版回前景播上一首且同位置不自癒。 */
  assert.ok(flow.includes("function loadSong(songId)"));
  assert.ok(flow.includes("if(audio.src!==def.src)"));
  assert.ok(flow.includes("function resumeMusic()"));
  assert.ok(flow.includes("else{tryPlay();fadeTo(def.volume);}"));
  assert.ok(flow.includes("if(audio.src!==MUSIC[songId].src)loadSong(songId)"));
});

t("邊界：雙人歌取消好感門檻（2026-12-21批准）、選項好感仍PENDING", () => {
  assert.strictEqual(F.CHOICE_EFFECTS.affinityPerChoice, null);
  assert.ok(F.CHOICE_EFFECTS.status.includes("PENDING"));
  /* ECLIPSE/SUNDAY/CHECKMATE 完成支線寫 metKey 即全解鎖，無好感門檻 */
  assert.strictEqual(F.DUO_SONGS["side.duo01"].metKey, "eclipse");
  assert.strictEqual(F.DUO_SONGS["side.duo03"].metKey, "checkmate");
  assert.strictEqual(F.DUO_SONGS["side.duo04"].metKey, "sunday");
});

console.log("\n" + passed + " tests passed");
