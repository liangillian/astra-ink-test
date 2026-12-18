/* 本機驗證：node astra-register-regex.test.js（不需瀏覽器、不碰真實存檔）
   2026-12-18 r 版：登記/設定名字與藝名 regex 三處不一致統一。
   統一規則：名字 /^[\p{Script=Han}]{1,2}$/u（顧固定左側顯示、欄位只填名字）、
   藝名 /^[\p{Script=Han}A-Za-z]{1,12}$/u（全形英文由輸入過濾轉半形）。
   入口共五處：index.html 登記 modal、劇情登記、React 設定表單、
   anf 設定表單、au 星墨日常經紀人資料；另 astra-auditfix.js 輸入過濾。
   舊 au 表單用較窄的 \u4e00-\u9fff，擴充A漢字（U+3400–U+4DBF）被拒，
   本測試鎖定五處同一 regex、合法名字任一表單都通過。 */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }

const indexHtml = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const auditfix = fs.readFileSync(path.join(__dirname, "astra-auditfix.js"), "utf8");
const storyNew = fs.readFileSync(path.join(__dirname, "story-new.html"), "utf8");

const NAME_RE_SRC = String.raw`/^[\p{Script=Han}]{1,2}$/u`;
const STAGE_RE_SRC = String.raw`/^[\p{Script=Han}A-Za-z]{1,12}$/u`;
const nameRe = /^[\p{Script=Han}]{1,2}$/u;
const stageRe = /^[\p{Script=Han}A-Za-z]{1,12}$/u;

const EXT_A = "㐀";        // U+3400 擴充A首字
const EXT_A_END = "䶿";    // U+4DBF 擴充A末字
const EXT_B = "\u{20000}"; // 擴充B（代理對）

t("index.html 五處表單名字 regex 全為同一條", () => {
  const hits = indexHtml.split(NAME_RE_SRC).length - 1;
  assert.strictEqual(hits, 5, "登記 modal/劇情登記/React設定/anf/au 共五處");
});

t("index.html 五處表單藝名 regex 全為同一條", () => {
  const hits = indexHtml.split(STAGE_RE_SRC).length - 1;
  assert.strictEqual(hits, 5, "五處藝名驗證一致");
});

t("舊窄範圍 regex 不再用於名字/藝名驗證與輸入過濾", () => {
  assert.ok(!indexHtml.includes(String.raw`[\u4e00-\u9fff]{1,2}`), "au 名字舊 regex 已移除");
  assert.ok(!indexHtml.includes(String.raw`[\u4e00-\u9fffA-Za-z]{1,12}`), "au 藝名舊 regex 已移除");
  assert.ok(!auditfix.includes(String.raw`[^\u4e00-\u9fff\u3400-\u4dbf]`), "過濾字集已改 Script=Han");
  assert.ok(auditfix.includes(String.raw`[^\p{Script=Han}]/gu`), "名字過濾字集統一");
  assert.ok(auditfix.includes(String.raw`[^\p{Script=Han}A-Za-z]/gu`), "藝名過濾字集統一");
});

t("au 表單（原擴充A被拒處）regex 實測：擴充A名字與藝名通過", () => {
  const seg = indexHtml.slice(indexHtml.indexOf("au-save-profile"));
  const mName = seg.match(/\/\^[^/]+\{1,2\}\$\/[a-z]*/);
  const mStage = seg.match(/\/\^[^/]+\{1,12\}\$\/[a-z]*/);
  assert.ok(mName && mStage, "au handler 內找得到兩條 regex");
  assert.strictEqual(mName[0], NAME_RE_SRC);
  assert.strictEqual(mStage[0], STAGE_RE_SRC);
  const auName = eval(mName[0]), auStage = eval(mStage[0]);
  assert.ok(auName.test(EXT_A), "擴充A單字名字通過");
  assert.ok(auName.test("星" + EXT_A_END), "一般字+擴充A末字通過");
  assert.ok(auStage.test(EXT_A + "Star"), "擴充A+英文藝名通過");
});

t("名字規則：中文1/2字過，3字/英文/空/數字/符號擋", () => {
  for (const ok of ["星", "星月", EXT_A, "星" + EXT_A, EXT_B])
    assert.ok(nameRe.test(ok), "應通過：" + ok);
  for (const ng of ["星月墨", "ab", "a", "", "星1", "星 ", " 星", "星・", "顧星月"])
    assert.ok(!nameRe.test(ng), "應擋下：" + JSON.stringify(ng));
});

t("藝名規則：英文/中文/混排/12字過，13字/空/數字/符號擋", () => {
  for (const ok of ["Star", "星墨", "星Star墨", "Abcdefghijkl", "星墨軌跡點燃黑夜寫下星軌", EXT_A])
    assert.ok(stageRe.test(ok), "應通過：" + ok);
  for (const ng of ["Abcdefghijklm", "星墨軌跡點燃黑夜寫下星軌跡", "", "Star1", "星 墨", "星-墨", "ＡＢＣ"])
    assert.ok(!stageRe.test(ng), "應擋下：" + JSON.stringify(ng));
});

/* ---- 以最小 DOM stub 載入 astra-auditfix.js，取輸入過濾與統一 regex ---- */
function fakeEl() {
  return {
    style: {}, dataset: {}, textContent: "", innerHTML: "",
    classList: { add() {}, contains: () => false, toggle() {} },
    setAttribute() {}, getAttribute: () => null, appendChild() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, addEventListener() {}, remove() {},
  };
}
class FakeStorage {
  constructor() { this._m = new Map(); }
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; }
  setItem(k, v) { this._m.set(k, String(v)); }
  removeItem(k) { this._m.delete(k); }
}
class FakeInput {
  constructor(attrs, value) {
    this.tagName = "INPUT"; this._attrs = attrs || {};
    this._value = value; this.selectionStart = value.length; this.id = attrs.id || "";
  }
  get value() { return this._value; }
  set value(v) { this._value = v; }
  getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; }
  setSelectionRange() {}
  dispatchEvent() { return true; }
}
const sandbox = {
  console, setTimeout: () => 0, clearTimeout,
  localStorage: new FakeStorage(), sessionStorage: new FakeStorage(),
  location: { href: "" },
  NodeFilter: { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 },
  Event: class { constructor(type) { this.type = type; } },
  MutationObserver: class { observe() {} disconnect() {} },
  Storage: FakeStorage, HTMLInputElement: FakeInput,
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
vm.runInContext(auditfix, sandbox);
const A = sandbox.AstraAuditFix;
assert.ok(A && A.cleanNameInput && A.nameRe && A.stageRe, "auditfix 匯出統一 regex 與過濾");

t("auditfix 匯出 regex 與表單 regex 完全相同", () => {
  assert.strictEqual(String(A.nameRe), NAME_RE_SRC);
  assert.strictEqual(String(A.stageRe), STAGE_RE_SRC);
});

function clean(attrs, value) {
  const el = new FakeInput(attrs, value);
  A.cleanNameInput({ target: el, isComposing: false });
  return el.value;
}
const NAME_ATTRS = { placeholder: "請輸入名字", "aria-label": "經紀人姓名，請輸入名字" };
const STAGE_ATTRS = { placeholder: "請輸入藝名" };

t("名字輸入過濾：英文/數字剔除、貼全名去顧、3字截2、擴充字保留", () => {
  assert.strictEqual(clean(NAME_ATTRS, "星a月1"), "星月");
  assert.strictEqual(clean(NAME_ATTRS, "顧星月"), "星月", "貼上顧+2字自動去顧");
  assert.strictEqual(clean(NAME_ATTRS, "星月墨"), "星月");
  assert.strictEqual(clean(NAME_ATTRS, EXT_A + "星"), EXT_A + "星", "擴充A不被清掉");
  assert.strictEqual(clean(NAME_ATTRS, EXT_B + "星"), EXT_B + "星", "擴充B不拆代理對");
  assert.strictEqual(clean({ id: "au-name", placeholder: "請輸入名字" }, EXT_A), EXT_A,
    "au 名字欄擴充A保留（原被拒案例）");
  assert.strictEqual(clean({ "data-anf": "name" }, "星月"), "星月");
});

t("藝名輸入過濾：全形轉半形、符號剔除、13字截12、擴充字保留", () => {
  assert.strictEqual(clean(STAGE_ATTRS, "Ｓｔａｒ"), "Star", "全形英文轉半形");
  assert.strictEqual(clean(STAGE_ATTRS, "星-墨 1"), "星墨");
  assert.strictEqual(clean(STAGE_ATTRS, "Abcdefghijklm"), "Abcdefghijkl");
  assert.strictEqual(clean({ id: "au-stage", placeholder: "請輸入藝名" }, EXT_A + "Star"),
    EXT_A + "Star", "au 藝名欄擴充A保留");
  assert.strictEqual(clean({ "data-anf": "preferred" }, "星墨"), "星墨");
});

t("過濾後的值必通過對應 regex（合法不被擋、非法不放行）", () => {
  for (const raw of ["星", "星月", "顧星月", EXT_A, "星a月"])
    assert.ok(nameRe.test(clean(NAME_ATTRS, raw)), "名字過濾後通過：" + raw);
  for (const raw of ["Star", "Ｓｔａｒ", "星墨", EXT_A + "Star"])
    assert.ok(stageRe.test(clean(STAGE_ATTRS, raw)), "藝名過濾後通過：" + raw);
  assert.strictEqual(clean(NAME_ATTRS, "abc"), "", "純英文名字清成空，送出時被 regex 擋");
  assert.ok(!nameRe.test(clean(NAME_ATTRS, "abc")));
});

t("欄位備註與顧固定左側顯示齊全", () => {
  assert.ok(auditfix.includes("此欄僅限中文 1–2 字"), "名字欄備註");
  assert.ok(auditfix.includes("中英 1–12 字"), "藝名欄備註");
  assert.ok(indexHtml.includes('class="anf-surname"'), "anf 表單顧固定顯示");
  assert.ok(indexHtml.includes('aria-hidden="true" style="flex:0 0 auto;font-weight:900">顧</span>'),
    "au 表單顧固定顯示");
  assert.ok((indexHtml.split('children:"顧"').length - 1) >= 2, "React 表單顧固定顯示");
});

t("名字 maxlength=4（貼顧+2字不截錯名），藝名 maxlength=12", () => {
  for (const s of ['placeholder:"請輸入名字",maxLength:4', "value:fe,maxLength:4",
                   "value:a,maxLength:4", 'data-anf="name" autocomplete="off" maxlength="4"',
                   'id="au-name" maxlength="4"'])
    assert.ok(indexHtml.includes(s), "名字欄 maxlength：" + s);
  assert.ok(indexHtml.includes('id="au-stage" maxlength="12"'), "au 藝名 maxlength=12");
  assert.ok(indexHtml.includes('data-anf="preferred" autocomplete="off" maxlength="12"'),
    "anf 藝名 maxlength=12");
});

t("story-new.html 無名字/藝名輸入框（無第六處入口）", () => {
  assert.ok(!/<input/.test(storyNew), "story-new 無 input");
  assert.ok(!storyNew.includes("請輸入名字"), "story-new 無登記欄位");
});

console.log("\n" + passed + " passed");
