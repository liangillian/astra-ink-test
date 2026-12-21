/* 2026-12-19 版面修復A + 聊天記憶誤判回歸
   (a) 多分頁橫幅遮聊天列表 (b) 故事頁右緣截切
   (c) 主頁故事篇章卡進度重疊 (E7)「嗯，我在聽」誤記住處 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
let pass = 0;
function t(name, fn) { fn(); pass++; console.log("PASS", name); }

/* ---- 聊天記憶：直接抽 index.html 的 MEM_PATTERNS + cleanFact 實測 ---- */
const index = read("index.html");
const mStart = index.indexOf("var MEM_PATTERNS=[");
const mEnd = index.indexOf("function invalidateMemories");
assert.ok(mStart > 0 && mEnd > mStart, "MEM_PATTERNS 區塊存在");
const sandbox = {};
eval(index.slice(mStart, mEnd).replace("var MEM_PATTERNS", "sandbox.MEM_PATTERNS")
  .replace("function cleanFact", "sandbox.cleanFact = function cleanFact"));
const { MEM_PATTERNS, cleanFact } = sandbox;

/* 與 index extractMemories 相同的萃取迴圈（守衛字串另有來源斷言） */
function extract(text) {
  const found = [];
  const memQuestion = /^(你|妳)[^。！？]{0,12}(記得|知道)/.test(text) ||
    /我(不)?喜歡什麼|我叫什麼|我的生日是幾|約好了嗎|說好了嗎/.test(text);
  const memHypothetical = /^(如果|假如|假設|要是)/.test(text.trim());
  MEM_PATTERNS.forEach((p) => {
    if (memQuestion || memHypothetical) return;
    const m = text.match(p.re);
    if (!m) return;
    const cap = m.slice(1).filter((x) => x)[0];
    let fact = cleanFact(cap) || cleanFact(text);
    if (p.kind === "約定" && fact.length < 2) fact = cleanFact(text);
    if (!fact || fact.length < 1) return;
    if (/^(什麼|嗎|呢|誰|哪|幾號)/.test(fact)) return;
    if (p.kind === "喜歡" && (/^(你|你們|他|她|這|那)/.test(fact) ||
      /不是喜歡|並非喜歡|沒有喜歡/.test(text))) return;
    if (p.kind === "不喜歡" && /不是不喜歡|並非不喜歡|沒有不喜歡/.test(text)) return;
    if (p.kind === "名字" && /^(你|他|她|起床|一下|去|來|幫|醒)/.test(fact)) return;
    if (p.kind === "情感事件") fact = cleanFact(cap);
    found.push({ kind: p.kind, fact });
  });
  return found;
}
const kinds = (text) => extract(text).map((f) => f.kind + ":" + f.fact);

t("E7「嗯，我在聽」不記住處與工作", () => {
  assert.deepStrictEqual(kinds("嗯，我在聽"), []);
});
t("「我在想你」「我想你」不誤記", () => {
  assert.deepStrictEqual(kinds("我在想你"), []);
  assert.deepStrictEqual(kinds("我想你了"), []);
});
t("真住處/工作仍記得", () => {
  assert.ok(kinds("我住在台中北屯").some((s) => s.startsWith("住處與工作:台中北屯")));
  assert.ok(kinds("我在直播棚工作").some((s) => s.startsWith("住處與工作:直播棚工作")));
  assert.ok(kinds("我的工作是經紀人").some((s) => s.startsWith("住處與工作:經紀人")));
});
t("問句/假設不寫入", () => {
  assert.deepStrictEqual(kinds("你記得我喜歡什麼嗎？"), []);
  assert.deepStrictEqual(kinds("如果我喜歡草莓，你會買嗎"), []);
  assert.deepStrictEqual(kinds("約好了嗎？"), []);
});
t("否定反轉不寫入、真喜好照記", () => {
  assert.ok(!kinds("我不是不喜歡草莓").some((s) => s.startsWith("不喜歡")));
  assert.ok(kinds("我喜歡草莓蛋糕").some((s) => s.startsWith("喜歡:草莓蛋糕")));
  assert.ok(kinds("我現在不喜歡辣了").some((s) => s.startsWith("不喜歡:辣")));
  assert.ok(kinds("我現在喜歡黑茶").some((s) => s.startsWith("喜歡:黑茶")));
});
t("別人生日/叫我起床不誤記、自己生日照記", () => {
  assert.ok(!kinds("陸燼生日在十一月").some((s) => s.startsWith("生日")));
  assert.ok(kinds("我的生日是二月八日").some((s) => s.startsWith("生日:二月八日")));
  assert.ok(!kinds("明天叫我起床").some((s) => s.startsWith("名字")));
});
t("index 來源含誤判守衛（非只測副本）", () => {
  assert.ok(index.includes("memQuestion") && index.includes("memHypothetical"));
  assert.ok(!index.includes("{kind:\"住處與工作\",re:/(?:我住在|我在|"));
});

/* ---- 版面 (a)(b)(c)：來源斷言（實際渲染由 headless 截圖驗證） ---- */
const qa3 = read("astra-qa3.js");
t("(a) 多分頁橫幅限寬置中＋捲動區預留空間", () => {
  assert.ok(qa3.includes("width:min(560px,calc(100vw - 24px))"));
  assert.ok(qa3.includes("astra-qa3-banner-open"));
  assert.ok(qa3.includes("--qa3-banner-reserve"));
  assert.ok(!qa3.includes("bottom:92px"));
});
const auditfix = read("astra-auditfix.js");
t("(b) 故事頁 main border-box 不超視窗", () => {
  assert.ok(auditfix.includes("body>main:has(#sn-nav)"));
  assert.ok(auditfix.includes("box-sizing:border-box!important;margin-inline:auto"));
  assert.ok(auditfix.includes("#sn-music-btn{right:max(14px"));
});
t("(c) 故事篇章卡藥丸與進度小字不重疊顯示", () => {
  assert.ok(auditfix.includes(":has(.mh-rename-main small:not(:empty)) [data-mh-sub='story']"));
});

console.log(`\nastra-layout-memory: PASS ${pass} / FAIL 0`);
