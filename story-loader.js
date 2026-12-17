/* ASTRA:INK 獨立劇情資料檔載入器（第0階段，測試環境用，未推正式服）
   遊戲端整合方式：正式服批准後，在 FIRST ORBIT 銜接層 script 之前載入本檔，
   以 AstraStory.load('story-data.json') 取代寫死的 var CH=[...]；
   載入失敗時 fallback 到內嵌備份（呼叫端傳入），不讓遊戲開不起來。 */
(function (global) {
  "use strict";
  var SCHEMA = "astra-story/1";

  function validate(data) {
    var errs = [];
    if (!data || data.schema !== SCHEMA) errs.push("schema 不是 " + SCHEMA);
    if (!data || !Array.isArray(data.chapters) || !data.chapters.length) errs.push("chapters 空");
    var seen = {};
    (data.chapters || []).forEach(function (c) {
      if (!c.chapterUid || seen[c.chapterUid]) errs.push("chapterUid 重複/缺: " + c.chapterUid);
      seen[c.chapterUid] = 1;
      (c.nodes || []).forEach(function (n) {
        if (!n.nodeId || seen[n.nodeId]) errs.push("nodeId 重複/缺: " + n.nodeId);
        seen[n.nodeId] = 1;
        if (typeof n.text !== "string" || !n.text) errs.push("node 無文字: " + n.nodeId);
      });
      if (c.choice) (c.choice.options || []).forEach(function (o) {
        if (!o.optionId || seen[o.optionId]) errs.push("optionId 重複/缺: " + o.optionId);
        seen[o.optionId] = 1;
      });
      // 音樂 id 必須在音樂定義表（bgm2/unspoken 教訓）：呼叫端傳入 Mn 時檢查
      if (global.__ASTRA_MUSIC_TABLE__ && c.media) (c.media.bgmCues || []).forEach(function (q) {
        if (!global.__ASTRA_MUSIC_TABLE__[q.musicId]) errs.push("音樂id不在定義表: " + q.musicId);
      });
    });
    return errs;
  }

  /* 統一格式 -> 現行遊戲 CH 格式（beats/choice{q,at,opts[[label,reply]]}） */
  function toLegacyChapters(data) {
    return data.chapters.map(function (c) {
      var out = { id: c.legacyId, no: c.no, title: c.title, sub: c.sub,
                  secs: c.secs, written: c.written,
                  beats: c.nodes.map(function (n) { return n.text; }) };
      if (c.next) out.next = c.next;
      if (c.memory) out.memory = c.memory;
      if (c.choice) {
        out.choice = {};
        if (c.choice.atBeat != null) out.choice.at = c.choice.atBeat;
        out.choice.q = c.choice.question;
        out.choice.opts = c.choice.options.map(function (o) {
          return o.followUp ? [o.label, o.reply, o.followUp] : [o.label, o.reply];
        });
      }
      return out;
    });
  }

  /* 其他類型 -> 統一格式轉換（支線/卡牌/活動共用 nodes+choice 結構） */
  function normalize(raw, type, uidPrefix) {
    // raw.beats: string[]；raw.choice 同主線格式；卡牌另帶 member/cardId，活動帶 eventId/期間
    var nodes = (raw.beats || raw.story || []).map(function (b, i) {
      return { nodeId: uidPrefix + ".n" + String(i + 1).padStart(3, "0"), index: i,
               kind: "narration", speaker: null, text: b, body: b, flags: [] };
    });
    var choice = null;
    if (raw.choice) choice = { choiceId: uidPrefix + ".choice", question: raw.choice.q,
      atBeat: raw.choice.at != null ? raw.choice.at : null,
      options: (raw.choice.opts || []).map(function (o, i) {
        return { optionId: uidPrefix + ".choice.o" + (i + 1), label: o[0], reply: o[1], effects: {} };
      }) };
    return { chapterUid: uidPrefix, legacyId: raw.id || uidPrefix, type: type,
             title: raw.title, status: raw.status || "DRAFT",
             member: raw.member || null, cardId: raw.cardId || null,
             event: raw.event || null, memory: raw.memory || null,
             media: raw.media || null, nodes: nodes, choice: choice };
  }

  /* 舊存檔相容：read 以 legacyId 為鍵不改名；回傳 chapterUid -> 已讀 對照，不寫回、不重置 */
  function mapLegacySave(data, save) {
    var read = (save && save.read) || {}, out = {};
    data.chapters.forEach(function (c) { out[c.chapterUid] = read[c.legacyId] || false; });
    return out;
  }

  function load(url, fallbackChapters) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("story-data HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      var errs = validate(data);
      if (errs.length) throw new Error("story-data 驗證失敗: " + errs.join("; "));
      return { data: data, chapters: toLegacyChapters(data), source: "external" };
    }).catch(function (e) {
      if (fallbackChapters) return { data: null, chapters: fallbackChapters,
                                     source: "fallback", error: String(e) };
      throw e;
    });
  }

  var api = { SCHEMA: SCHEMA, validate: validate, toLegacyChapters: toLegacyChapters,
              normalize: normalize, mapLegacySave: mapLegacySave, load: load };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.AstraStory = api;
})(typeof window !== "undefined" ? window : globalThis);
