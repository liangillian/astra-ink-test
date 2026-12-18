/* 本機驗證：node astra-midlow.test.js（不需瀏覽器、不碰真實存檔）
   2026-12-18 中低問題：登記覆層雙層、十連餘額不足提示、
   未解鎖邀約劇透、星墨帳本跨分頁不一致。 */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }

/* ---- 以最小 DOM stub 載入 astra-auditfix.js，取其純邏輯 ---- */
function fakeEl() {
  return {
    style: {}, dataset: {}, textContent: "", innerHTML: "",
    classList: { add() {}, contains: () => false, toggle() {} },
    setAttribute() {}, getAttribute: () => null, appendChild() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, addEventListener() {}, remove() {},
  };
}
function memStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k), _m: m,
  };
}
class FakeStorage {
  constructor() { this._m = new Map(); }
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; }
  setItem(k, v) { this._m.set(k, String(v)); }
  removeItem(k) { this._m.delete(k); }
}
const localStorage = new FakeStorage();
const sandbox = {
  console, setTimeout, clearTimeout,
  localStorage, sessionStorage: memStorage(),
  location: { href: "" },
  NodeFilter: { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 },
  Event: class { constructor(type) { this.type = type; } },
  MutationObserver: class { observe() {} disconnect() {} },
  Storage: FakeStorage,
  document: {
    head: fakeEl(), body: fakeEl(), documentElement: fakeEl(),
    createElement: () => fakeEl(),
    getElementById: () => null,
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {},
    createTreeWalker: () => ({ nextNode: () => null }),
  },
  addEventListener() {},
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, "astra-auditfix.js"), "utf8"),
  sandbox);
const A = sandbox.AstraAuditFix;
assert.ok(A && A.mergeLedgerSave && A.gachaHintText && A.offerLocked,
  "auditfix 匯出中低修復邏輯");

const entry = (id, delta, balanceAfter, source, at) =>
  ({ id, delta, balanceAfter, source, createdAt: at });
const save = (name, starInk, ledger, nextLedgerId) => ({
  player: { name }, gacha: { starInk }, ledger, nextLedgerId,
});

t("帳本跨分頁：舊分頁寫回併回另一分頁的入帳，餘額跟帳本走", () => {
  const stored = save("顧小蓮", 600, [
    entry(1, 500, 500, "迎新星墨", "2026-12-18T01:00:00Z"),
    entry(2, 100, 600, "主線・第一章完成獎勵", "2026-12-18T02:00:00Z"),
  ], 3);
  const stale = save("顧小蓮", 500, [
    entry(1, 500, 500, "迎新星墨", "2026-12-18T01:00:00Z"),
  ], 2);
  A.mergeLedgerSave(stale, stored);
  assert.strictEqual(stale.ledger.length, 2, "缺的帳目併回");
  assert.strictEqual(stale.gacha.starInk, 600, "餘額不被舊分頁蓋回 500");
  assert.strictEqual(stale.ledger[1].balanceAfter, 600);
  assert.strictEqual(stale.nextLedgerId, 3);
});

t("帳本跨分頁：兩分頁同時扣款 id 碰撞，兩筆都留、id 唯一、鏈重算", () => {
  const stored = save("顧小蓮", 400, [
    entry(1, 1000, 1000, "迎新星墨", "2026-12-18T01:00:00Z"),
    entry(2, -600, 400, "商城購買", "2026-12-18T02:00:00Z"),
  ], 3);
  const incoming = save("顧小蓮", 900, [
    entry(1, 1000, 1000, "迎新星墨", "2026-12-18T01:00:00Z"),
    entry(2, -100, 900, "抽卡扣款・初軌星圖單抽", "2026-12-18T02:01:00Z"),
  ], 3);
  A.mergeLedgerSave(incoming, stored);
  assert.strictEqual(incoming.ledger.length, 3, "兩筆扣款都保留");
  const ids = incoming.ledger.map(e => e.id);
  assert.strictEqual(new Set(ids).size, 3, "id 不重複");
  assert.strictEqual(incoming.gacha.starInk, 300, "1000-600-100");
  assert.strictEqual(
    incoming.ledger[incoming.ledger.length - 1].balanceAfter, 300);
  assert.ok(incoming.nextLedgerId > Math.max(...ids));
});

t("帳本合併護欄：重置／換玩家／刻意清空不復活，無缺帳不動餘額", () => {
  const stored = save("顧小蓮", 600, [
    entry(1, 600, 600, "迎新星墨", "2026-12-18T01:00:00Z")], 2);
  const reset = save("", 0, [], 1);
  A.mergeLedgerSave(reset, stored);
  assert.strictEqual(reset.ledger.length, 0, "重置不復活舊帳");
  const other = save("顧小月", 50, [
    entry(1, 50, 50, "迎新星墨", "2026-12-18T01:00:00Z")], 2);
  A.mergeLedgerSave(other, stored);
  assert.strictEqual(other.gacha.starInk, 50, "別人的帳不併");
  const cleared = save("顧小蓮", 0, [], 1);
  A.mergeLedgerSave(cleared, stored);
  assert.strictEqual(cleared.ledger.length, 0, "刻意清空不復活");
  const same = save("顧小蓮", 999, [
    entry(1, 600, 600, "迎新星墨", "2026-12-18T01:00:00Z")], 2);
  A.mergeLedgerSave(same, stored);
  assert.strictEqual(same.gacha.starInk, 999, "無缺帳時不改餘額");
});

t("帳本合併接線：localStorage 寫主存檔自動合併，其他鍵不動", () => {
  const KEY = "astra-ink-share-save-v1";
  localStorage.setItem(KEY, JSON.stringify(save("顧小蓮", 600, [
    entry(1, 500, 500, "迎新星墨", "2026-12-18T01:00:00Z"),
    entry(2, 100, 600, "每日登入獎勵", "2026-12-18T02:00:00Z"),
  ], 3)));
  /* 舊分頁整包寫回（只有第一筆帳） */
  localStorage.setItem(KEY, JSON.stringify(save("顧小蓮", 500, [
    entry(1, 500, 500, "迎新星墨", "2026-12-18T01:00:00Z"),
  ], 2)));
  const out = JSON.parse(localStorage.getItem(KEY));
  assert.strictEqual(out.ledger.length, 2);
  assert.strictEqual(out.gacha.starInk, 600);
  localStorage.setItem("other-key", "x");
  assert.strictEqual(localStorage.getItem("other-key"), "x");
});

t("十連提示：還差多少寫清楚，夠了不顯示", () => {
  assert.strictEqual(A.gachaHintText(1000), "");
  assert.strictEqual(A.gachaHintText(1500), "");
  assert.strictEqual(A.gachaHintText(null), "");
  assert.ok(A.gachaHintText(999).includes("還差 1 才能十連抽"));
  assert.ok(A.gachaHintText(100).includes("還差 900 才能十連抽"));
  assert.ok(A.gachaHintText(99).includes("還差 1 才能單抽"));
  assert.ok(A.gachaHintText(0).includes("十連抽需要 1000"));
});

t("邀約鎖定判定：未讀到對應章節前鎖定，保留休假永遠開放", () => {
  assert.strictEqual(A.offerLocked("rest", []), false);
  assert.strictEqual(A.offerLocked("night-lu-bai", ["ch00", "ch01"]), true);
  assert.strictEqual(
    A.offerLocked("night-lu-bai", ["ch00", "ch01", "ch02"]), false);
  assert.strictEqual(A.offerLocked("mag-xia", ["ch02"]), true);
  assert.strictEqual(A.offerLocked("variety-all", ["ch04"]), true);
  assert.strictEqual(A.offerLocked("variety-all", ["ch05"]), false);
  assert.strictEqual(A.offerLocked("unknown", []), false);
});

t("接線與沉浸文案：去重／遮罩／提示／跨分頁都在，玩家文字無條件劇透", () => {
  const af = fs.readFileSync(
    path.join(__dirname, "astra-auditfix.js"), "utf8");
  assert.ok(af.includes("dedupeRegistration") &&
    af.includes('aria-label="登記經紀人資料"'), "登記雙層去重");
  assert.ok(af.includes("尚未送到的邀約") &&
    af.includes("maskLockedOffers"), "邀約遮罩");
  const maskText = af.slice(af.indexOf("尚未送到的邀約"),
    af.indexOf("尚未送到的邀約") + 200);
  assert.ok(!/第[一二三四五六]章|ch0\d|陸燼|白予澈|夏曜安|沈律衡/
    .test(maskText), "遮罩文字不露成員與章節條件");
  assert.ok(af.includes("astra-gacha-ink-hint") &&
    af.includes("aria-describedby"), "十連提示掛在按鈕上");
  assert.ok(af.includes('window.addEventListener("storage"'),
    "跨分頁刷新");
  assert.ok(af.includes("SSR 3%") && af.includes("十連保底"),
    "抽卡機率揭露保留");
  const pl = fs.readFileSync(
    path.join(__dirname, "astra-playable.js"), "utf8");
  assert.ok(pl.includes("addEventListener('storage'"),
    "playable 旅程跨分頁刷新");
});

console.log("\n" + passed + " tests passed");
process.exit(0);
