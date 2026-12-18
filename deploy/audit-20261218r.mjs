#!/usr/bin/env node
/* ASTRA:INK 全面主動回歸稽核 20261218r — 只讀靜態掃描，不改正式程式、不推送。
   用法: node deploy/audit-20261218r.mjs [out.json]
   掃描: 輸入框/按鈕/選項/跳轉/儲存鍵、無 handler 按鈕候選、死連結、
         未定義函數引用候選、localStorage 鍵不一致、玩家可見開發用語
         (製作人區 producer-tools 與 studio.html 除外)、登記驗證(藝名英文/
         名字中文1-2字備註/顧固定左側)、JS 語法編譯檢查。
   限制: index.html 為壓縮 bundle(單行數萬字)，行號只到行、需以片段定位；
         動態綁定(addEventListener/事件委派/React props)靜態無法全證，
         無 handler 僅列「候選」需瀏覽器實測複核，不直接判死。 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.argv[2] || "/tmp/qa-20261218r/audit-static.json";
const PRODUCER = new Set(["astra-producer-tools.js", "producer-tools.html", "studio.html"]);
const files = fs.readdirSync(ROOT)
  .filter(f => /\.(js|html)$/.test(f) && !/\.test\.js$/.test(f))
  .sort();
const src = {};
for (const f of files) src[f] = fs.readFileSync(path.join(ROOT, f), "utf8");
const lineOf = (s, i) => s.slice(0, i).split("\n").length;
const snip = (s, i, a = 90, b = 160) =>
  s.slice(Math.max(0, i - a), i + b).replace(/\s+/g, " ").trim().slice(0, 260);
const R = { root: ROOT, files, counts: {}, syntax: [], inputs: [], buttonsNoHandler: [],
  deadLinks: [], undefRefs: [], storage: {}, devTerms: [], registration: [], notes: [] };

/* ---- 語法編譯(不執行) ---- */
for (const f of files.filter(f => f.endsWith(".js"))) {
  try { new vm.Script(src[f], { filename: f }); R.syntax.push({ file: f, ok: true }); }
  catch (e) { R.syntax.push({ file: f, ok: false, error: String(e.message).slice(0, 200) }); }
}
for (const f of files.filter(f => f.endsWith(".html"))) {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi; let m, n = 0;
  while ((m = re.exec(src[f]))) {
    if (!m[1].trim()) continue; n++;
    try { new vm.Script(m[1], { filename: f + "#inline" + n }); }
    catch (e) { R.syntax.push({ file: f, inline: n, line: lineOf(src[f], m.index),
      ok: false, error: String(e.message).slice(0, 200) }); }
  }
  R.notes.push(`${f} inline scripts compiled: ${n}`);
}

/* ---- 輸入框 / 選項盤點 ---- */
for (const f of files) {
  const s = src[f];
  const pats = [/<input\b[^>]{0,300}/gi, /\.jsx\("input",\{[^}]{0,300}/g,
    /<select\b[^>]{0,200}/gi, /\.jsx\("select",\{[^}]{0,200}/g,
    /<textarea\b[^>]{0,200}/gi, /\.jsx\("textarea",\{[^}]{0,200}/g];
  for (const re of pats) { let m;
    while ((m = re.exec(s))) {
      const ph = (m[0].match(/placeholder[:=]\s*["']([^"']*)["']/) || [])[1] || "";
      const al = (m[0].match(/aria-label[:=]\s*["']([^"']*)["']/) || [])[1] || "";
      const ty = (m[0].match(/type[:=]\s*["']([^"']*)["']/) || [])[1] || "";
      R.inputs.push({ file: f, line: lineOf(s, m.index), kind: m[0].slice(0, 24),
        type: ty, placeholder: ph, ariaLabel: al,
        hasHandlerNear: /onChange|onInput|oninput|onchange|addEventListener/.test(s.slice(m.index, m.index + 500)) });
    } }
}
R.counts.inputs = R.inputs.length;
R.counts.inputsNoHandlerNear = R.inputs.filter(i => !i.hasHandlerNear).length;

/* ---- 按鈕無 handler 候選 ----
   HTML/template <button ...> 與 JSX .jsx("button",{...})：
   後續 700 字內無 onClick/onclick/type=submit/id=/data- 委派鉤子者列候選。 */
let btnTotal = 0;
for (const f of files) {
  const s = src[f];
  for (const re of [/<button\b/gi, /\.jsx\("button",\{/g, /\.jsxs\("button",\{/g]) {
    let m;
    while ((m = re.exec(s))) {
      btnTotal++;
      const win = s.slice(m.index, m.index + 700);
      const tagEnd = win.indexOf(">") > 0 && re.source.startsWith("<") ? win.indexOf(">") : 400;
      const head = win.slice(0, Math.max(tagEnd, 120));
      if (/onClick|onclick|type[:=]\s*["']submit["']/.test(head)) continue;
      if (/\bid[:=]|data-[a-z-]+(\s|[:=>])/.test(head)) continue; // 可能委派/事後綁定(含裸 data- 屬性)
      R.buttonsNoHandler.push({ file: f, line: lineOf(s, m.index), snippet: snip(s, m.index, 20, 200) });
    } }
}
R.counts.buttons = btnTotal;
R.counts.buttonsNoHandlerCandidates = R.buttonsNoHandler.length;

/* ---- 跳轉 / 死連結 ---- */
const localFiles = new Set(fs.readdirSync(ROOT));
for (const f of files) {
  const s = src[f];
  const re = /(?:href|src)\s*[:=]\s*["']([^"']{1,200})["']/g; let m;
  while ((m = re.exec(s))) {
    const u = m[1];
    if (/^(https?:|data:|blob:|mailto:|tel:|\$\{|#)/.test(u)) {
      if ((u === "#" && !/["']\s*\+/.test(s.slice(m.index, m.index + 60))) || u.startsWith("javascript:"))
        R.deadLinks.push({ file: f, line: lineOf(s, m.index), url: u, kind: "placeholder" });
      continue;
    }
    const clean = u.split(/[?#]/)[0].replace(/^\.\//, "");
    if (clean && !clean.includes("/") && /\.(html|js|json|png|jpg|jpeg|webp|mp3|css)$/.test(clean)
        && !localFiles.has(clean))
      R.deadLinks.push({ file: f, line: lineOf(s, m.index), url: u, kind: "missing-local-file" });
    if (clean.includes("/") && /\.(html|js)$/.test(clean) && !fs.existsSync(path.join(ROOT, clean)))
      R.deadLinks.push({ file: f, line: lineOf(s, m.index), url: u, kind: "missing-local-path" });
  }
  const re2 = /location\.(?:href\s*=|assign\(|replace\()\s*["']([^"']+)["']/g;
  while ((m = re2.exec(s))) {
    const clean = m[1].split(/[?#]/)[0];
    if (clean.endsWith(".html") && !localFiles.has(clean.replace(/^\.\//, "")))
      R.deadLinks.push({ file: f, line: lineOf(s, m.index), url: m[1], kind: "location-missing" });
  }
}
R.counts.deadLinks = R.deadLinks.length;

/* ---- 未定義函數引用候選: inline onclick="fn(" / window.X 讀取 ---- */
const defined = new Set();
for (const f of files) {
  const s = src[f];
  for (const re of [/function\s+([A-Za-z_$][\w$]*)\s*\(/g,
      /window\.([A-Za-z_$][\w$]*)\s*=/g, /global\.([A-Za-z_$][\w$]*)\s*=/g,
      /(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\()/g]) {
    let m; while ((m = re.exec(s))) defined.add(m[1]);
  }
}
const BUILTIN = new Set(["alert","confirm","prompt","event","void","return","if","for","while"]);
for (const f of files) {
  const s = src[f];
  const re = /on(?:click|change|input|submit)\s*=\s*["']\s*([A-Za-z_$][\w$]*)\s*\(/g; let m;
  while ((m = re.exec(s)))
    if (!defined.has(m[1]) && !BUILTIN.has(m[1]))
      R.undefRefs.push({ file: f, line: lineOf(s, m.index), name: m[1], kind: "inline-handler" });
  const re2 = /window\.([A-Za-z_$][\w$]*)\s*(?:\(|\.)/g;
  while ((m = re2.exec(s)))
    if (!defined.has(m[1]) && !/^(localStorage|location|document|navigator|innerWidth|innerHeight|addEventListener|removeEventListener|matchMedia|requestAnimationFrame|cancelAnimationFrame|setTimeout|setInterval|clearTimeout|clearInterval|Audio|Image|URL|history|screen|devicePixelRatio|scrollTo|open|close|getComputedStyle|HTMLInputElement|Event|CustomEvent|MutationObserver|IntersectionObserver|ResizeObserver|fetch|console|performance|crypto|speechSynthesis|visualViewport|parent|top|self|name|origin|sessionStorage|dispatchEvent|getSelection|scrollBy|scrollX|scrollY|atob|btoa|confirm|alert|prompt|event)$/.test(m[1]))
      R.undefRefs.push({ file: f, line: lineOf(s, m.index), name: "window." + m[1], kind: "window-read" });
}
/* 去重 window-read(同名同檔只留首筆+計數) */
{
  const seen = new Map();
  for (const u of R.undefRefs) {
    const k = u.file + "|" + u.name + "|" + u.kind;
    if (seen.has(k)) seen.get(k).count++;
    else { u.count = 1; seen.set(k, u); }
  }
  R.undefRefs = [...seen.values()];
}
R.counts.undefRefCandidates = R.undefRefs.length;

/* ---- localStorage / sessionStorage 鍵 ---- */
const keys = new Map(); // key -> {get:[],set:[],remove:[]}
const constKey = {};    // 檔案內常數名 -> 字面鍵 (KEY/SAVE_KEY 等)
for (const f of files) {
  const s = src[f];
  let m;
  const cre = /(?:^|[,;\s])([A-Z][A-Z0-9_]*(?:KEY|BAK|SAVE|SAFE)[A-Z0-9_]*|KEY|BAK|SAVE|SAFE)\s*=\s*["'](astra-[^"']+)["']/g;
  while ((m = cre.exec(s))) { const d = (constKey[f] ||= {});
    if (d[m[1]] && d[m[1]] !== m[2]) d[m[1]] = null; /* 同檔多作用域重定義不同鍵: 不猜 */
    else if (d[m[1]] !== null) d[m[1]] = m[2]; }
}
for (const f of files) {
  const s = src[f]; let m;
  const re = /(localStorage|sessionStorage|LS)\.(getItem|setItem|removeItem)\(\s*(?:["']([^"']+)["']|([A-Za-z_$][\w$.]*))/g;
  while ((m = re.exec(s))) {
    let k = m[3];
    if (!k && m[4]) k = (constKey[f] || {})[m[4]] || ("<" + m[4] + ">");
    if (!k) continue;
    if (!keys.has(k)) keys.set(k, { get: [], set: [], remove: [], store: m[1] });
    const op = m[2] === "getItem" ? "get" : m[2] === "setItem" ? "set" : "remove";
    keys.get(k)[op].push(`${f}:${lineOf(s, m.index)}`);
  }
  /* 直接屬性存取 localStorage.xxx */
  const re2 = /localStorage\.([A-Za-z_$][\w$]*)\s*=(?!=)/g;
  while ((m = re2.exec(s))) {
    if (!keys.has(m[1])) keys.set(m[1], { get: [], set: [], remove: [], store: "localStorage" });
    keys.get(m[1]).set.push(`${f}:${lineOf(s, m.index)} (prop)`);
  }
}
for (const f of files) { /* React helper: bo(key,def)=讀, go(key,val,setter)=寫 */
  const s = src[f]; let m;
  const re = /\b(bo|go|Bl)\(\s*["'](astra-[^"']+)["']/g;
  while ((m = re.exec(s))) {
    if (!keys.has(m[2])) keys.set(m[2], { get: [], set: [], remove: [], store: "localStorage" });
    keys.get(m[2])[(m[1] === "bo" || m[1] === "readJSON") ? "get" : "set"] /* Bl=寫 */.push(`${f}:${lineOf(s, m.index)} (${m[1]})`);
  }
}
R.storage.keys = [...keys.entries()].map(([k, v]) => ({ key: k, ...v,
  getN: v.get.length, setN: v.set.length, removeN: v.remove.length }))
  .sort((a, b) => a.key.localeCompare(b.key));
R.storage.onlyRead = R.storage.keys.filter(k => k.getN && !k.setN).map(k => k.key);
R.storage.onlyWritten = R.storage.keys.filter(k => k.setN && !k.getN).map(k => k.key);
/* 近似重複: 去版本尾綴後同名 */
{
  const groups = {};
  for (const k of R.storage.keys) {
    const base = k.key.replace(/[-_]v\d+$/i, "").replace(/[-_]\d{4,}.*$/, "");
    (groups[base] ||= []).push(k.key);
  }
  R.storage.nearDupGroups = Object.entries(groups).filter(([, v]) => v.length > 1)
    .map(([base, v]) => ({ base, keys: v }));
}
R.counts.storageKeys = R.storage.keys.length;

/* ---- 玩家可見開發用語(製作人區除外; 跳過註解行) ---- */
const TERMS = [
  ["DRAFT", /\bDRAFT\b/], ["PENDING", /\bPENDING\b/], ["TODO/FIXME", /\b(TODO|FIXME)\b/],
  ["測試", /測試/], ["觸發", /觸發/], ["好感+數字", /好感[度]?\s*[+＋\-－]\s*\d/],
  ["好感數字", /好感[度]?\s*[:：]?\s*\d+\s*(\/|$|["'，。）)])/],
  ["debug", /\bdebug\b/i], ["占位", /占位/],
  ["未實作", /未實作|尚未實作|開發中|施工中/],
];
for (const f of files) {
  if (PRODUCER.has(f)) continue;
  const lines = src[f].split("\n");
  lines.forEach((ln, i) => {
    const t = ln.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
    for (const [name, re] of TERMS) {
      let m; const g = new RegExp(re.source, "g");
      while ((m = g.exec(ln))) {
        /* 只收字串字面/HTML 文字附近者: 前後 120 字內有引號或 >文字< */
        const ctx = ln.slice(Math.max(0, m.index - 120), m.index + 120);
        if (!/["'`>]/.test(ctx)) continue;
        R.devTerms.push({ file: f, line: i + 1, term: name,
          snippet: ln.slice(Math.max(0, m.index - 70), m.index + 90).replace(/\s+/g, " ").trim().slice(0, 200) });
        if (R.devTerms.length > 4000) break;
      }
    }
  });
}
R.counts.devTermHits = R.devTerms.length;
R.devTermByTerm = {};
for (const d of R.devTerms) R.devTermByTerm[d.term] = (R.devTermByTerm[d.term] || 0) + 1;

/* ---- 登記驗證專項 ---- */
function check(name, ok, detail) { R.registration.push({ name, ok: !!ok, detail }); }
const idx = src["index.html"] || "", fix = src["astra-auditfix.js"] || "";
check("名字中文1-2字 regex (React 主表單/序章/彈窗)",
  (idx.match(/\\p\{Script=Han\}\]\{1,2\}/g) || []).length >= 3,
  `index.html Script=Han{1,2} 出現 ${(idx.match(/\\p\{Script=Han\}\]\{1,2\}/g) || []).length} 次`);
check("藝名中英1-12 regex (含 A-Za-z)",
  (idx.match(/\\p\{Script=Han\}A-Za-z\]\{1,12\}/g) || []).length >= 3,
  `index.html Han+A-Za-z{1,12} 出現 ${(idx.match(/\\p\{Script=Han\}A-Za-z\]\{1,12\}/g) || []).length} 次`);
check("名字欄備註「此欄僅限中文 1–2 字」",
  fix.includes("此欄僅限中文 1–2 字"), "astra-auditfix.js 注入備註; 依 placeholder=請輸入名字 判定");
check("藝名欄備註「中英 1–12 字」",
  fix.includes("中英 1–12 字"), "astra-auditfix.js 注入備註; 依 placeholder=請輸入藝名 判定");
check("顧固定左側 (aria-hidden 顧 + input)",
  (idx.match(/"aria-hidden":"true",children:"顧"/g) || []).length >= 3
    && idx.includes('anf-surname') && idx.includes('au-name'),
  `React 顧左側 ${(idx.match(/"aria-hidden":"true",children:"顧"/g) || []).length} 處 + anf 表單 + au 表單`);
check("輸入即時清理: 名字只留中文截2字/貼全名去顧",
  /cleanNameInput/.test(fix) && fix.includes('nv.charAt(0)==="顧"'),
  "astra-auditfix.js cleanNameInput; 組字中(isComposing)不攔");
check("輸入即時清理: 藝名保留英文/全形轉半形/截12",
  fix.includes("A-Za-z") && fix.includes("\\uff21"),
  "astra-auditfix.js cleanNameInput isStage 分支");
check("au- 資料表單 regex 與主表單一致性",
  !idx.includes("[\\u4e00-\\u9fff]{1,2}") && !idx.includes("[\\u4e00-\\u9fffA-Za-z]{1,12}")
  && (idx.match(/\\p\{Script=Han\}\]\{1,2\}/g) || []).length >= 5
  && (idx.match(/\\p\{Script=Han\}A-Za-z\]\{1,12\}/g) || []).length >= 5,
  "r 版統一 Script=Han，舊窄範圍已移除（擴充A不再被拒）");

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
console.log(JSON.stringify({ counts: R.counts, syntaxFail: R.syntax.filter(s => !s.ok),
  devTermByTerm: R.devTermByTerm, registration: R.registration,
  onlyRead: R.storage.onlyRead, onlyWritten: R.storage.onlyWritten,
  nearDupGroups: R.storage.nearDupGroups, out: OUT }, null, 1));
