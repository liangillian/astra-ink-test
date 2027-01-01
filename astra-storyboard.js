/* ASTRA:INK 劇情分鏡引擎（蓮 2026-12-28 長期規範）
   原則：先理解故事再決定每頁演出。
   1) 分頁依語意/情緒/對話節奏，不依固定字數硬切；不切斷句子與「」對話。
   2) 人物出場依在場狀態機：說話/進場動作才入場，離場動作退場；
      正文「提到」某人不代表在場，不顯示其圖片。
   3) 素材調度分型：場景背景/人物圖/CG/回憶/宣傳/卡面不混用；
      四人預設人物圖為舞台服（含光效），只在舞台/後台/節目場景顯示，
      日常場景寧可用場景+文字演出，不放錯誤服裝；CG 已含人物不疊人物圖。
   4) 場景連續性：弱關鍵字（夜晚等時間詞）不翻場景，強地點/移動線索才切換。
   本模組為純邏輯（瀏覽器+Node 共用），播放器與審查工具共用同一套判定，
   未來新增劇情自動適用；演出資料由正文即時推導，不另建矛盾正文來源。 */
(function (root) {
  "use strict";
  var MEMBERS = ["陸燼", "白予澈", "夏曜安", "沈律衡"];
  var NPCS = ["裴靜嵐", "唐小葵", "米米", "阿光", "江春佐", "韓翔真", "顧蓮司",
    "程燦", "唐晴翔", "姜綾人", "羅予澈", "葉辰星", "許承陽", "高理久", "林知夏",
    "皇甫憐央", "沈禮司", "賀清聆", "桐天朗",
    "江澪", "林夏生", "白小栞", "沈蘭", "蘇美琴"];
  /* 有去背人物圖檔的人（assets/standee/*.webp 實檔對照 2026-12-28）；
     無人物圖者只追蹤在場、不顯示圖片，不拿卡面/CG 硬湊。林夏生/白小栞為
     日常服表情套（同768x1152畫布/底部錨點），舞台場景不穿日常服上場。
     沈蘭為深藍襯衫正式/日常對話服單張 default（無表情差分），同調度；
     舞台西裝卡面（delphinus-shenlan-1~6）不混用、不去背疊劇情。 */
  var STANDEE_AVAILABLE = ["裴靜嵐", "唐小葵", "米米", "阿光", "江春佐", "韓翔真",
    "顧蓮司", "程燦", "唐晴翔", "姜綾人", "羅予澈", "葉辰星", "許承陽",
    "林知夏", "林夏生", "白小栞", "沈蘭"];
  var EXPR_NPCS = ["林夏生", "白小栞", "沈蘭"]; /* 表情調度 NPC（沈蘭單張default，缺臉映射default） */
  var ALL = MEMBERS.concat(NPCS);

  /* ---------- 語意分句：尊重引號與括號，不切斷對話 ---------- */
  function splitSentences(text) {
    var out = [], cur = "", depth = 0, i, ch;
    var OPEN = "「『（(", CLOSE = "」』）)";
    for (i = 0; i < text.length; i++) {
      ch = text[i]; cur += ch;
      if (OPEN.indexOf(ch) >= 0) depth++;
      else if (CLOSE.indexOf(ch) >= 0) depth = Math.max(0, depth - 1);
      if (depth === 0 && "。！？…".indexOf(ch) >= 0) {
        /* 連續標點與收尾引號併入本句 */
        while (i + 1 < text.length && "。！？…」』）".indexOf(text[i + 1]) >= 0) {
          cur += text[++i];
          if (CLOSE.indexOf(text[i]) >= 0) depth = Math.max(0, depth - 1);
        }
        if (cur.trim()) out.push(cur);
        cur = "";
      }
    }
    if (cur.trim()) out.push(cur);
    return out;
  }

  var SCENE_SHIFT = /翌日|隔天|第二天|幾天後|一週後|回到|來到|抵達|走進|推開門|場景|時間回到|當晚|清晨|傍晚時分|轉眼/;
  var EMOTION_TURN = /忽然|突然|就在這時|沉默了|安靜下來|心跳|愣住|怔住/;

  /* ---------- 語意分頁 ----------
     旁白/獨白：1-3 句一頁（目標 ≤84 字），情緒轉折/場景轉換前斷頁；
     對話：引號句與其歸屬動作同頁，不同人物接話自然換頁（由節點層處理）；
     單句過長（>150）只在引號外分號/破折號處分，不切句子中間語意。 */
  function paginate(text, kind) {
    text = String(text || "").trim();
    if (!text) return [];
    var sents = splitSentences(text);
    /* 對話輪次切分：「A。」他說，「B。」→ 兩輪，避免長牆 */
    var turns=[]; sents.forEach(function(sn){
      var parts=sn.split(/(?<=」[^「」]{0,12}[，,])(?=「)/);
      parts.forEach(function(x){if(x)turns.push(x);});});
    sents=turns;
    if (sents.length <= 1) return splitLong(text);
    var limit = kind === "dialogue" ? 72 : 88;
    var pages = [], cur = "";
    sents.forEach(function (s) {
      var shift = SCENE_SHIFT.test(s) || EMOTION_TURN.test(s);
      if (cur && (cur.length + s.length > limit || (shift && cur.length >= 24))) {
        pages.push(cur); cur = s;
      } else cur += s;
    });
    if (cur) pages.push(cur);
    var out = [];
    pages.forEach(function (p) { splitLong(p).forEach(function (x) { out.push(x); }); });
    return out;
  }
  function splitLong(text) {
    if (text.length <= 150) return [text];
    /* 只在引號外的；或——處分，且兩側各 ≥40 字 */
    var depth = 0, best = -1;
    for (var i = 0; i < text.length - 40; i++) { if (i < 40) { var c0=text[i]; if ("「『（(".indexOf(c0)>=0) depth++; else if ("」』）)".indexOf(c0)>=0) depth=Math.max(0,depth-1); continue; }
      var ch = text[i];
      if ("「『（(".indexOf(ch) >= 0) depth++;
      else if ("」』）)".indexOf(ch) >= 0) depth = Math.max(0, depth - 1);
      else if (depth === 0 && (ch === "；" || (ch === "—" && text[i + 1] === "—")))
        best = i;
      if (best > 0 && i > text.length / 2) break;
    }
    if (best < 0) return [text]; /* 無安全切點：整段保留，文字框捲動，不刪字 */
    var cut = text[best] === "；" ? best + 1 : best;
    return splitLong(text.slice(0, cut)).concat(splitLong(text.slice(cut)));
  }


  /* ---------- 敘事類型＋多人同段輪次拆分（名牌逐人） ----------
     「白予澈端著茶經過，淡淡補了一句：「…」」是旁白＋對話，
     不能整段掛在角色名牌下；實質敘述與引言分頁呈現。
     一段內多人接話時依「名字＋動作/說：『…』」拆成逐人輪次；
     不丟字、不切引號。純引言或短舞台指示維持單輪。 */
  function isNarrativeLead(s) {
    s = String(s || "").trim();
    if (s.length < 8) return false;
    if (/^[（(][^）)]*[）)]$/.test(s)) return false; /* 純表情/動作指示跟台詞同頁 */
    if (s.length >= 12 && /[，,]/.test(s)) return true; /* 含子句的實質敘述不掛名牌 */
    return /(補了一句|說|問|笑|喊|開口|接話|回答|嘟囔|低聲|經過|走來|看向|抬頭|低頭|轉身|站|坐|靠|拿|端|放下|伸手|抱|扶|抬|低|轉|跑|指|望|皺|挑|聳|攤|揮|拍|敲|推|拉|喝|吃|咬|摸|揉|抓|握|托|撐|蹲|躺|趴|探|湊|退|停|愣|怔|沉默|安靜|嘆|哼|咳|吸|呼|垂|揚|勾|抿|眨|瞪|盯|瞥|掃|環顧|打量|凝視|注視|看|補充|傳|點頭|支|補刀|舉|合|倚|走|追|攔|擋|遞|接|收|藏|掏|翻|寫|讀|唱|彈|跳|練|睡|醒|哭|怒|急|慌|呆|瞇|眯|撇|努|咬牙|皺眉|挑眉|揚眉|垂眼|抬眼|側頭|歪頭|搖頭|點頭|聳肩|攤手|揮手|招手|拍手|鼓掌|跺腳|踢|踩|跨|邁|挪|退後|上前|靠近|湊近|俯身|彎腰|直起|挺直|放鬆|繃緊|僵住|頓住|停住|怔住|愣住|讓出|塞進|塞|遞給|交給|放到|拿起|放下)/.test(s);
  }
  /* 說話者歸屬（fixes-r 共用判定）：引言前的歸屬證據分級——
     具名主語＋說話動詞/冒號 > 代詞（他/她）＋說話動詞回指前文
     主語 > 兩人對話輪替（上一位不是這位）> 呼叫端提示。
     舊版只取引號前 42 字內最後出現的名字，且隔句號即排除，
     「沈律衡站在門口……他平靜地說：「音量。」」因此被整段
     提示的另一人（夏曜安）蓋掉；段首無歸屬引言也沿用上一位
     說話者，兩人對話的接話全標成同一人。 */
  var SPEECH_VERB = "(?:說|問|喊|叫|笑|應|答|念著|念|嘀咕|嘟囔|抗議|哀嚎|歡呼|開口|接話|回答|補了一句|補充|低聲|揚聲|小聲|平靜地說|淡淡地說|心虛地笑|笑著說|笑著|哼了一聲|嘆了口氣|接著說|繼續說|提醒|宣布|問道|說道|笑道)";
  function subjectBefore(s, upto) {
    /* 回指代詞的主語：upto 之前最後一個以主語身分出現的名字
       （句首/逗號後＋動作），賓語位置（看向/遞給…＋名）不算 */
    var best = "", bestAt = -1;
    ALL.concat(["我"]).forEach(function (n) {
      var from = 0, at;
      while ((at = s.indexOf(n, from)) >= 0 && at < upto) {
        from = at + n.length;
        var before = s.slice(Math.max(0, at - 6), at);
        var after = s.slice(at + n.length, at + n.length + 10);
        if (/(看向|望向|盯著|遞給|交給|拍了拍|扶住|拉住|對著|朝著|向著|身邊|旁邊|面前|懷裡)$/.test(before)) continue;
        if (at === 0 || /[。！？，、；：\n（(]$/.test(before) ||
            /^(立刻|已經|忽然|慢慢|輕輕|也|還|先|又|就|才|把|被|從|在|靠|坐|站|走|看|笑|說|問|拿|端|抱|低|抬|轉|伸|戴|穿|披|擦|掃|洗|倒|拎|哀|抗|嘀|揚|湊|探|舉|指|皺|挑|聳|攤|揮|拍|敲|摸|揉|抓|握|托|撐|蹲|躺|趴|退|停|愣|怔|沉默|安靜|嘆|哼|咳|垂|揚|勾|抿|眨|瞪|盯|瞥|掃|點頭|搖頭|經過|開口|接話|回答|補|傳|合|倚|追|攔|擋|藏|掏|翻|俯|彎|僵|頓|起身|閉|睜|聽|要|負責|的)/.test(after)) {
          if (at > bestAt) { bestAt = at; best = n; }
        }
      }
    });
    return best;
  }
  function attributeLead(lead) {
    /* lead = 引號前的全部文字（同段）；只看結尾歸屬子句，
       且以最接近引號的名字為準（舊正則取最早可匹配者，
       「陸燼回了一個句號，白予澈回：」誤歸陸燼） */
    lead = String(lead || "");
    var tail = lead.slice(-80), best = "", bestAt = -1, bestPronoun = false;
    ALL.concat(["我", "他", "她"]).forEach(function (n) {
      var from = 0, at;
      while ((at = tail.indexOf(n, from)) >= 0) {
        from = at + n.length;
        var rest = tail.slice(at + n.length);
        if (new RegExp("^[^「『。！？]{0,20}?" + SPEECH_VERB +
            "[：:,，]?\\s*$").test(rest) &&
            !MEMBERS.some(function (o) { return o !== n && rest.indexOf(o) >= 0; })) {
          if (at > bestAt) { bestAt = at; best = n;
            bestPronoun = (n === "他" || n === "她"); }
        }
      }
    });
    if (best) {
      if (bestPronoun)
        return subjectBefore(lead, lead.length - (tail.length - bestAt)) || "";
      return best;
    }
    /* 冒號收尾子句的主語：「沈律衡走進來…看了一眼螢幕：」
       「夏曜安舉著手機…配文：」「白予澈擦著展示櫃…頭也不抬：」 */
    if (/[：:]\s*$/.test(tail)) {
      var segStart = Math.max(tail.lastIndexOf("。"), tail.lastIndexOf("！"),
        tail.lastIndexOf("？"), tail.lastIndexOf("」"), tail.lastIndexOf("』")) + 1;
      var seg = tail.slice(segStart);
      var subj = subjectBefore(seg, seg.length);
      if (subj) return subj;
      var pm = /(他|她)/.exec(seg);
      if (pm) return subjectBefore(lead,
        lead.length - (tail.length - (segStart + pm.index)));
    }
    return "";
  }
  function splitTurns(text, initialSpeaker, opts) {
    opts = opts || {};
    text = String(text || "");
    var quotes = [], re = /[「『][^」』]*[」』]/g, m;
    while ((m = re.exec(text))) quotes.push({ start: m.index, end: m.index + m[0].length });
    if (!quotes.length) return [{ speaker: initialSpeaker || "", text: text }];
    var lastTurnSpeaker = opts.prevSpeaker || "";
    var recent = (opts.recentSpeakers || []).slice();
    function resolveSpeaker(lead, leadSeg, isFirst, quoteText) {
      /* 權威綁定（data-speaker/粗體名牌/SPEAKER_FIX）勝過一切
         推測：歸屬子句掃到的最後名字可能是賓語（夏曜安合約），
         不得蓋掉逐句綁定的說話者（2027-01-01 蓮指令） */
      if (opts.authoritative && isFirst && initialSpeaker) return initialSpeaker;
      leadSeg = String(leadSeg == null ? lead : leadSeg);
      var presentMembers = (opts.present || []).filter(function (n) {
        return MEMBERS.indexOf(n) >= 0; });
      /* 代詞反應子句（他想了想/被說服了：）的他是上一句的
         受話者，不是上一段旁白主語 */
      if (/^\s*(他|她)(想了想|愣|怔|笑|點頭|搖頭|沉默|頓了頓|居然|被)/.test(leadSeg)) {
        var reactOthers = recent.filter(function (n) {
          return n !== lastTurnSpeaker && MEMBERS.indexOf(n) >= 0; });
        if (reactOthers.length) return reactOthers[reactOthers.length - 1];
        if (presentMembers.length === 2 && lastTurnSpeaker)
          return presentMembers[0] === lastTurnSpeaker ?
            presentMembers[1] : presentMembers[0];
      }
      var attr = attributeLead(lead);
      if (attr) return attr;
      /* 呼格判定：「白予澈，副歌就是要衝」說話者不是被叫的人；
         對在場成員說「你們」的是玩家視角 */
      var qt = String(quoteText || "");
      var voc = /^[「『](陸燼|白予澈|夏曜安|沈律衡)[，,、]/.exec(qt);
      if (voc && presentMembers.length === 2 &&
          presentMembers.indexOf(voc[1]) >= 0)
        return presentMembers[0] === voc[1] ? presentMembers[1] : presentMembers[0];
      if (/你們/.test(qt) && presentMembers.length >= 2 && !lastTurnSpeaker)
        return "我";
      /* 引言前子句有具名主語在行動，說話者多半是該主語，
         不做輪替（陸燼轉過來笑著，「白予澈，…」） */
      var segSubj = subjectBefore(leadSeg, leadSeg.length);
      if (segSubj && leadSeg.trim().length >= 6) return segSubj;
      /* 兩人對話輪替：僅限無主語子句的接話引言 */
      if (lastTurnSpeaker && MEMBERS.indexOf(lastTurnSpeaker) >= 0 &&
          leadSeg.trim().length < 24) {
        if (presentMembers.length === 2 &&
            presentMembers.indexOf(lastTurnSpeaker) >= 0)
          return presentMembers[0] === lastTurnSpeaker ?
            presentMembers[1] : presentMembers[0];
        var others = recent.filter(function (n) {
          return n !== lastTurnSpeaker && MEMBERS.indexOf(n) >= 0; });
        if (others.length && presentMembers.length <= 3)
          return others[others.length - 1];
      }
      if (isFirst && initialSpeaker &&
          (!leadSeg.trim() || /^[（(][^）)]*[）)]\s*$/.test(leadSeg.trim())))
        return initialSpeaker;
      return initialSpeaker && !leadSeg.trim() ? initialSpeaker : "";
    }
    if (quotes.length === 1) {
      var q = quotes[0], lead = text.slice(0, q.start), tail = text.slice(q.end);
      var out1 = [];
      if (isNarrativeLead(lead)) out1.push({ speaker: "", text: lead });
      var spoken = (out1.length ? "" : lead) + text.slice(q.start, q.end);
      var sp1 = resolveSpeaker(lead, lead, true, text.slice(q.start, q.end)) || initialSpeaker || "";
      /* 引言後若是實質敘述而非「他說。」等短歸屬，另作旁白頁 */
      var tailNarrative = tail.trim().length >= 12 &&
        !/^(他|她|我)?(說|問|笑|喊|低聲說|補了一句)[。！？…]?$/.test(tail.trim());
      out1.push({ speaker: sp1, text: spoken + (tailNarrative ? "" : tail) });
      if (tailNarrative) out1.push({ speaker: "", text: tail });
      return out1.filter(function (t) { return t.text.trim(); });
    }
    var names = ALL.concat(["我"]);
    var turns = [], cursor = 0, quoteIdx = 0;
    quotes.forEach(function (q) {
      var winStart = Math.max(cursor, q.start - 42);
      var win = text.slice(winStart, q.start);
      var bestName = "", bestAt = -1;
      names.forEach(function (n) {
        var at = win.lastIndexOf(n);
        if (at < 0) return;
        var between = win.slice(at + n.length);
        /* 名字與引號之間若隔著句號，多半是上一句旁白提及，不歸屬 */
        if (/[。！？]/.test(between)) return;
        if (at > bestAt) { bestAt = at; bestName = n; }
      });
      var turnStart = bestName ? winStart + bestAt : q.start;
      /* 歸屬看引號前完整前文（含代詞回指與輪替），不只看最後名字 */
      var speaker = resolveSpeaker(text.slice(0, q.start),
        text.slice(cursor, q.start), quoteIdx === 0,
        text.slice(q.start, q.end)) ||
        bestName || "";
      quoteIdx++;
      if (speaker) {
        lastTurnSpeaker = speaker;
        recent = recent.filter(function (n) { return n !== speaker; });
        recent.push(speaker);
      }
      var pre = text.slice(cursor, turnStart);
      if (pre.trim()) {
        /* 輪次之間的實質敘述是旁白，不掛在上一位或下一位名牌下；
           只有短連接詞才併回上一輪，避免碎頁。 */
        if (pre.trim().length >= 8 || /[。！？]/.test(pre) || !turns.length)
          turns.push({ speaker: "", text: pre });
        else turns[turns.length - 1].text += pre;
      }
      var lead = text.slice(turnStart, q.start);
      if (isNarrativeLead(lead)) {
        turns.push({ speaker: "", text: lead });
        turns.push({ speaker: speaker, text: text.slice(q.start, q.end) });
      } else {
        turns.push({ speaker: speaker, text: text.slice(turnStart, q.end) });
      }
      cursor = q.end;
    });
    var tail = text.slice(cursor);
    if (tail && turns.length) {
      var tailNarrative2 = tail.trim().length >= 12 &&
        !/^(他|她|我)?(說|問|笑|喊|低聲說|補了一句)[。！？…]?$/.test(tail.trim());
      if (tailNarrative2) turns.push({ speaker: "", text: tail });
      else turns[turns.length - 1].text += tail;
    }
    /* 同一說話者連續輪次合併，避免碎頁 */
    var merged = [];
    turns.forEach(function (t) {
      if (merged.length && merged[merged.length - 1].speaker === t.speaker)
        merged[merged.length - 1].text += t.text;
      else merged.push(t);
    });
    return merged.filter(function (t) { return t.text.trim(); });
  }

  /* ---------- 在場狀態機（fixes-q 共用判定） ----------
     原則：旁白裡以名字作主語做動作/狀態、身體或聲音被描寫、集體
     「四個人」做動作、或開口說話，都是在場證據；回憶/照片/螢幕/
     訊息/習慣性敘述裡提到名字不是。弱時間詞（清晨/當晚/回到）
     不清場——同行的人一起移動；只有強時間跳躍/視角切換才清場，
     否則「回到待機室」會把全團清掉、下一頁只剩說話者。 */
  /* fixes-v ENTER 補進門/來得(最|很|比)：具名進場證據 */
  var ENTER = /(走進|推門|進門|進來|走來|跑來|出現|來得(最|很|比)|坐在|坐下|站著|站在|站起|靠在|蹲在|趴在|躺在|癱在|倚在|回來了|到了|探頭|冒出來|走在|停在|端著|抱著|扶著)/;
  var ACTION_AFTER = /^(從|在|靠|坐|站|走|跑|看|望|笑|說|問|喊|拿|端|抱|扶|拉|推|低|抬|轉|伸|放|遞|接|喝|吃|咬|寫|讀|唱|跳|彈|練|睡|醒|哭|皺|挑|聳|攤|揮|拍|敲|摸|揉|抓|握|托|撐|蹲|躺|趴|探|湊|退|停|愣|怔|沉默|安靜|嘆|哼|咳|垂|揚|勾|抿|眨|瞪|盯|瞥|掃|環顧|打量|凝視|注視|點頭|搖頭|經過|開口|接話|回答|補|傳|舉|合|倚|追|攔|擋|藏|掏|翻|俯|彎|僵|頓|起身|聳肩|挑眉|皺眉|揚眉|垂眼|抬眼|側頭|歪頭|打哈欠|閉|睜|聽|要|需要|負責|戴|穿|披|晃|念|扯|擦|洗|倒|拎|哀嚎|抗議|嘀咕|揚聲|歡呼|摘|重新|準時|抱著|點了|點餐|憋|拉著|硬拉|圈了|立刻|忽然|慢慢|輕輕|小聲|低聲|認真|平靜|淡淡|最|也|還|先|又|就|才|把|被|給|跟|對|向|往|朝)/;
  var BODY_AFTER = /^的(聲音|低音|和聲|笑聲|手|手指|眼睛|眼神|肩|背影|身影|接收器|耳返|呼吸|心跳|動作|舞蹈|走位|即興|控制|爆發|安定|名字被|歌聲)/;
  var OBJECT_BEFORE = /(看向|望向|盯著|拍了拍|扶住|拉住|遞給|交給|靠在|坐在|站在|走到|來到|回到|身邊|旁邊|面前|對面|懷裡|看著|望著|對著|朝著|向著|圍著|拉著|硬拉著|圍住)$/; /* fixes-u：大家圍著夏曜安/硬拉著白予澈出門，賓語本人也在場 */
  var LEAVE_AFTER = /^[^，。「」『』]{0,12}(先走了|走出去|走了出去|起身離開|轉身離開|離開了|回房間|回房休息|上樓去|下樓去|先回去了|回去了|退場|下台|跑去洗澡|去洗漱|去睡覺|先睡了|往樓上走|往樓下走|告辭|被叫走)/;
  var ABSENT_BEFORE = /(想起|回憶|照片裡|相機裡|螢幕上|大螢幕|夢裡|聽說|據說|傳聞|海報上|看板上|影片裡|錄影裡|監看螢幕|群組裡|聊天視窗|訊息裡)/;
  var HABITUAL = /(平常|總是|習慣|的時候不|創作的時候|寫歌的時候|工作的時候)/;
  var ALIAS={"阿燼":"陸燼","燼哥":"陸燼","白白":"白予澈","阿白":"白予澈","安安":"夏曜安","律衡哥":"沈律衡"}; /* fixes-z 予澈哥只在呼格對映（見下），不進一般在場掃描：提及他沒出來不是在場 */
  var STRONG_TIME_SHIFT = /(翌日|隔天|第二天|幾天後|一週後|時間回到|凌晨一點|休息日早上|休假日|【玩家視角[^】]*不在場】)/;
  function isStrongTimeShift(text){ return STRONG_TIME_SHIFT.test(String(text||"").slice(0,80)); }
  function newPresence() { return { present: [], lastSpeaker: "", pendingLeave: "", seen: {}, tick: 0,
    assignments: null, montage: false, lastPlaceKey: "", lastMontagePresent: [] }; }
  /* 分處蒙太奇（fixes-r）：分工清單（X負責廚房、Y負責庭院…）或
     平行地點敘述（X在廚房、Y在庭院）成立後，四人不再全程同框；
     每頁 present = 該地點負責人＋本頁實際行動/說話者，同地點
     連續頁保留上一頁在場者（代詞主語頁不掉人），地點切換清掉
     其他地點的人。集體重聚（四個人癱在沙發/一起…）或強時間
     轉場解除蒙太奇。地點以共用詞彙對應背景素材名，不綁章節。 */
  var PLACE_KEYS = [
    [/廚房|冰箱/, "kitchen"], [/展示櫃/, "display"], [/客廳|沙發/, "living"],
    [/庭院|院子/, "courtyard"], [/影音|遊戲室/, "media"], [/音樂|創作室|寫歌/, "music"],
    [/練習室|排舞/, "practice"], [/錄音|混音/, "recording"], [/辦公室/, "office"],
    [/餐廳|餐桌/, "dining"], [/玄關/, "entry"], [/樓梯/, "stairs"],
    [/舞台|台上/, "stage"], [/後台|待機室|休息室|化妝/, "backstage"],
    [/房間|臥室/, "room"], [/垃圾|跑腿|採買|外送/, "roving"]];
  function placeKeysOf(s) {
    var out = [];
    PLACE_KEYS.forEach(function (r) { if (r[0].test(s) && out.indexOf(r[1]) < 0) out.push(r[1]); });
    return out;
  }
  function bgPlaceKeys(bg) {
    var b = String(bg || "");
    var map = [["kitchen", "kitchen"], ["display-cabinet", "display"],
      ["living-room", "living"], ["courtyard", "courtyard"],
      ["media-game", "media"], ["music-creation", "music"],
      ["dance-practice", "practice"], ["recording-studio", "recording"],
      ["office", "office"], ["dining", "dining"], ["stairs", "stairs"],
      ["stage", "stage"], ["backstage", "backstage"], ["suite", "room"]];
    var out = [];
    map.forEach(function (r) { if (b.indexOf(r[0]) >= 0) out.push(r[1]); });
    return out;
  }
  function parseAssignments(text) {
    var found = {}, count = 0, re, m;
    re = /(陸燼|白予澈|夏曜安|沈律衡)(?:負責|去|到|在)([^，,。；;、]{1,14})/g;
    while ((m = re.exec(text))) {
      var keys = placeKeysOf(m[2]);
      if (!keys.length) continue;
      if (!found[m[1]]) { found[m[1]] = []; count++; }
      keys.forEach(function (k) { if (found[m[1]].indexOf(k) < 0) found[m[1]].push(k); });
    }
    /* 至少兩人被分到（可不同）地點才算分處；單人去向不啟動 */
    var places = {};
    Object.keys(found).forEach(function (n) {
      found[n].forEach(function (k) { if (k !== "roving") places[k] = 1; }); });
    if (count >= 2 && Object.keys(places).length >= 2) return found;
    if (count >= 3) return found;
    return null;
  }
  /* seg: {text, speaker, speakers, kind, sceneShift} → 本段在場名單 */
  function updatePresence(st, seg) {
    var text = seg.text || "";
    st.tick++;
    var prevPresent = st.present.slice();
    if (seg.sceneShift) { st.present = []; st.pendingLeave = "";
      st.assignments = null; st.montage = false; st.lastMontagePresent = []; }
    var speakers = (seg.speakers || (seg.speaker ? [seg.speaker] : []))
      .filter(function (n) { return ALL.indexOf(n) >= 0; });
    var actors = [];
    function add(n) {
      if (st.present.indexOf(n) < 0) st.present.push(n);
      st.seen[n] = st.tick;
      if (actors.indexOf(n) < 0) actors.push(n);
    }
    function remove(n) { st.present = st.present.filter(function (x) { return x !== n; }); }
    /* 集體離場/清場敘述優先於集體入場 */
    if (/(四個人|四人|他們四個)[^。]{0,10}(各自回房|回房休息|各自離開|各自的房間|各自房間)/.test(text) ||
        /(宿舍|客廳|房間)安靜下來/.test(text) && /關掉|關了/.test(text)) {
      MEMBERS.forEach(remove);
    } else if (/(四個人|四人|他們四個|全員|五個人|我們五個)(?![^。]{0,6}(格子|名字|記得|特別留|商量))[^。]{0,14}(坐在|站在|站成|站起來|走上台|走下台|走|喝|聊天|看|笑|收尾|互相|一起|沒有回|癱|並肩|鞠躬|定格|輪流|用四種|都笑|誰也沒有|分|聲音合|伸出手|疊上去|靠著|排成|討論)/.test(text) &&
        !ABSENT_BEFORE.test(text.slice(0, 40))) {
      MEMBERS.forEach(add); /* 「四個人坐在舞台邊緣」= 全員在場，不等逐一開口 */
    }
    /* fixes-u：看著蛋糕和四個人（四人是被看見的在場者）、我們在會議室
       裡吵了很久（玩家與四人同場）皆為集體在場；訊息/照片提及不算 */
    if (!ABSENT_BEFORE.test(text.slice(0, 40)) &&
        (/(看著|望著)[^。]{0,24}四個人/.test(text) ||
         /我們[^。]{0,8}在[^。]{0,14}(吵|開會|討論|排練)/.test(text)))
      MEMBERS.forEach(add);
    var leavePending = [];
    var scanNames = ALL.concat(Object.keys(ALIAS));
    scanNames.forEach(function (raw) {
      var n = ALIAS[raw] || raw, from = 0, at;
      while ((at = text.indexOf(raw, from)) >= 0) {
        from = at + raw.length;
        var sentStart = Math.max(text.lastIndexOf("。", at), text.lastIndexOf("！", at),
          text.lastIndexOf("？", at), text.lastIndexOf("\n", at)) + 1;
        var before = text.slice(Math.max(sentStart, at - 24), at);
        var after = text.slice(at + raw.length, at + raw.length + 28);
        if (/^(不在|沒來|還沒到|缺席|不在場)/.test(after)) { remove(n); continue; }
        if (ABSENT_BEFORE.test(before) ||
            /^(在|從)?(訊息|電話|群組|貼圖|留言)裡/.test(after)) continue;
        if (LEAVE_AFTER.test(after)) {
          if (speakers.indexOf(n) >= 0) leavePending.push(n); else remove(n);
          continue;
        }
        if (HABITUAL.test(before + raw + after.slice(0, 10)) && !ENTER.test(after)) continue;
        if (ENTER.test(after.slice(0, 14)) || ACTION_AFTER.test(after) ||
            BODY_AFTER.test(after) || OBJECT_BEFORE.test(before) ||
            /^的?(房裡|房間裡|房內)/.test(after)) add(n);
        /* fixes-u：夏曜安房裡，他把短片看完——本人房內蒙太奇在場 */
      }
    });
    var onlyWith = /只剩[^。]{0,8}和(陸燼|白予澈|夏曜安|沈律衡|裴靜嵐|唐小葵|米米|阿光)/.exec(text);
    if (onlyWith) st.present = [onlyWith[1]];
    if (/只剩(下)?(一個人|他|她)/.test(text) && speakers.length === 1)
      st.present = st.present.filter(function (x) { return x === speakers[0]; });
    if (/(門口|身邊|旁邊)已經沒人了|已經沒人了/.test(text) && st.lastSpeaker &&
        speakers.indexOf(st.lastSpeaker) < 0) remove(st.lastSpeaker);
    if (st.pendingLeave) { remove(st.pendingLeave); st.pendingLeave = ""; }
    speakers.forEach(function (n) { add(n); st.lastSpeaker = n; });
    /* fixes-z 呼格受話者：台詞以「名字，…」或「名字！你…」
       直接稱呼在場成員時，受話者必在場（予澈哥，休息為什麼
       只有十五分鐘）；「白予澈？」是提及詢問、非呼格，不套用，
       說話者本人不重複計。 */
    if (speakers.length) {
      var vocM = /^[「『]?(陸燼|白予澈|夏曜安|沈律衡|阿燼|燼哥|白白|阿白|予澈哥|安安|律衡哥)(，|,|、|！(?=[你妳]))/.exec(
        text.trim());
      /* 呼格在引號外且後接引言（白予澈，只附一句：「…」）
         是旁白主語敘述、非直接稱呼，不套用 */
      if (vocM && text.trim().charAt(0) !== "「" &&
          text.trim().charAt(0) !== "『" && /[「『]/.test(text))
        vocM = null;
      if (vocM) {
        var vocName = vocM[1] === "予澈哥" ? "白予澈" : (ALIAS[vocM[1]] || vocM[1]);
        if (speakers.indexOf(vocName) < 0) add(vocName);
      }
    }
    leavePending.forEach(function (n) { st.pendingLeave = n; });
    /* 分處蒙太奇狀態遷移（fixes-r） */
    var justAssigned = false;
    var newAssign = parseAssignments(text);
    if (newAssign && /(分工|負責|分頭|各自)/.test(text)) {
      st.assignments = newAssign; st.montage = true; justAssigned = true;
      Object.keys(newAssign).forEach(add); /* 分工當下人還聚在一起 */
    } else if (newAssign && !st.montage &&
        /(、|，|；)/.test(text) && Object.keys(newAssign).length >= 2) {
      st.assignments = newAssign; st.montage = true;
    }
    var regroup = /(四個人|四人|全員|大家|五個人|我們五個)[^。]{0,16}(癱|坐在|集合|聚|一起|回來|吃飯|開會|並肩|圍)/.test(text) ||
      /(掃完|做完|忙完|收工)[^。]{0,20}(四個人|大家|一起|沙發|客廳)/.test(text);
    if (regroup && !justAssigned) {
      st.montage = false; st.assignments = null; st.lastMontagePresent = [];
      if (/(四個人|四人|全員|五個人|我們五個)/.test(text)) MEMBERS.forEach(add);
    }
    if (st.montage && st.assignments && !justAssigned) {
      var placeKey = seg.placeKey || "";
      var hereKeys = bgPlaceKeys(placeKey).concat(placeKeysOf(
        text.replace(/[「『][^」』]*[」』]/g, "")));
      var base = [];
      Object.keys(st.assignments).forEach(function (n) {
        var mine = st.assignments[n].some(function (k) {
          return k !== "roving" && hereKeys.indexOf(k) >= 0; });
        if (mine && base.indexOf(n) < 0) base.push(n);
      });
      actors.forEach(function (n) { if (base.indexOf(n) < 0) base.push(n); });
      /* 同地點連續頁：代詞/省略主語頁沿用上一頁同地點在場者，
         但不把其他地點的人帶進來；地點一換即清場重算 */
      if (placeKey && placeKey === st.lastPlaceKey)
        st.lastMontagePresent.forEach(function (n) {
          if (base.indexOf(n) < 0) base.push(n); });
      /* 本頁沒人行動也無地點負責人（純玩家旁白）時不虛構在場者 */
      st.present = base.filter(function (n) { return ALL.indexOf(n) >= 0; });
      st.lastMontagePresent = st.present.slice();
    }
    if (seg.placeKey) st.lastPlaceKey = seg.placeKey;
    /* fixes-w 代詞連續：時間轉場後「那天晚上，他在…放完歌…兩個人」
       且轉場前在場恰一人時，他即該人（具名連續證據，非硬猜）；
       轉場前多人或無「兩個人」同場證據時不套用，維持空場 */
    if (seg.sceneShift && !st.present.length && !speakers.length &&
        prevPresent.length === 1 && MEMBERS.indexOf(prevPresent[0]) >= 0 &&
        /^(那天晚上|那晚|當晚|那天)[^。]{0,8}他/.test(text) &&
        (/兩個人/.test(text) || /他[^。]{0,36}她/.test(text))) add(prevPresent[0]);
    /* NPC 在場過期：長時間未再出現且非說話者，視為已離場，
       不讓造型師/前輩團成員殘留在後續章節頁面 */
    st.present = st.present.filter(function (n) {
      return MEMBERS.indexOf(n) >= 0 || speakers.indexOf(n) >= 0 ||
        (st.tick - (st.seen[n] || 0)) <= 14;
    });
    if (st.present.length > 8) {
      var keep = speakers.slice();
      var rest = st.present.filter(function (n) { return keep.indexOf(n) < 0; })
        .sort(function (a, b) { return (st.seen[b] || 0) - (st.seen[a] || 0); });
      st.present = keep.concat(rest.slice(0, 8 - keep.length));
    }
    return st.present.slice();
  }

  /* ---------- 表情判定（fixes-r 共用判定） ----------
     舊版 exprs 是跨頁持久字典：任一頁出現「笑/！」就把說話者
     （甚至旁白提到的所有人）寫成 happy 且永不清除，於是整章
     全員 happy（life02 84/119、ch11 45/56 頁 exprs 全 happy）。
     新版逐頁判定、不持久化：
     - 具名主語＋情緒詞同子句 → 只給那個人；
     - 說話者看說話方式（笑著說/吼/小聲/哀嚎/平靜地說→default）
       與台詞本身（哈哈→happy；單一「！」不等于開心）；
     - 聆聽者預設 default，只有被具名描寫反應才給表情，
       不跟說話者同表情；
     - 集體情緒（四個人都笑/大家笑出聲）才全員同表情；
     - 同一說話者連續台詞頁可延續一頁表情（prev 僅傳一頁）。 */
  /* fixes-s：default 95.9% 過高是線索表太窄，不是聆聽者該跟著
     同表情。擴充仍只認正文明確描寫：具名子句（含「笑著的X」
     前綴）、說話方式、台詞明確情緒詞；無描寫者維持 default，
     不依角色性格虛構表情、不全員同表情。順序：冷笑/不服先於
     笑，臉紅/委屈先於開心，避免複合詞誤判。 */
  /* fixes-t：說話者 non-default 僅 14.6%（840/984 頁 default），
     漏判主因是情緒節點描寫不在舊線索表：低下頭/抿嘴/別開視線/
     欲言又止（shy）、眼皮往下沉/閉目養神（tired）、忍著笑/掩住
     笑意/嘴角動了一下/揮手/湊過去（happy）、沉下臉/握緊拳
     （angry）。仍只認正文明確描寫；挑眉（挑釁/意外/玩笑皆可）、
     沉默、單一驚嘆號不判，聆聽者仍須具名描寫才給表情。 */
  /* fixes-u：愣住/受寵若驚/輕咳掩飾/急得團團轉是驚慌節點（素材無驚訝
     表情，歸 shy 的慌張臉）；半閉眼/快睡著/吐氣/出神歸 tired；
     熱情/驕傲/神情緩和歸 happy。仍只認具名子句與台詞明示，
     挑眉/點頭/沉默單獨出現仍不判。 */
  /* fixes-w 明示語意擴充：冷眼神/攥緊拳（angry）、臉頰發燙/尷尬/
     手忙腳亂/倒吸一口氣/心跳漏拍（shy）、懶洋洋/哈欠連連/倦意/
     肩膀垮（tired，懶洋洋地笑歸 happy）、眉眼帶笑/嘴角翹起（happy）；
     揮手/停頓經逐頁核對有誤歸屬（台下/老闆揮手、他人停頓）不入表；仍只認具名
     子句與台詞明示，挑眉/點頭/沉默/盯著單獨出現仍不判 */
  var EXPR_CUES = [
    ["angry", /(笑得有點危險|危險地笑|冷哼|嗤笑|眉頭(緊鎖|深鎖)|咬緊牙關|拳頭緊握|握緊拳頭|指節發白|臉沉下來|神色沉下來|氣得|眼神[^，。]{0,4}(冷|銳利|凌厲)|臉色[^，。]{0,3}(難看|鐵青)|攥緊|捏緊拳|拳頭[^，。]{0,4}(攥|握緊|捏緊)|生氣|怒氣|火氣|火大|不爽|不服|瞪(?!大)|吼|冷聲|冷笑|沉聲|沉下臉|沉著臉|板著臉|黑著臉|冷下臉|臉色沉|皺眉|眉頭皺|皺著眉|皺起眉|不耐煩|咬牙|握緊拳|攥緊拳|吵架|爭執|抗議|哀嚎|撇嘴|鼓起臉|翻白眼|哼了一聲|嘖了一聲|抱著手臂|抱起手臂|雙手抱胸|一臉不情願|眉頭[^，。]{0,5}皺起來)/],
    ["shy", /(聲音低下來|指節(有點緊|微微收緊|收緊)|手心(都)?出汗|攥著[^，。]{0,6}扶手|驚訝|吃驚|錯愕|愕然|震驚|目瞪口呆|呆住|睜大眼睛|眼睛睜大|倒抽一口氣|呼吸一滯|說不出話|哽住|眼睛濕潤|泛淚|淚光|偏過頭去|臉頰[^，。]{0,4}(紅|燙|熱)|尷尬|窘迫|手忙腳亂|結巴|倒吸一口氣|屏住呼吸|心跳[^，。]{0,4}(快|漏了|漏拍)|眼眶[^，。]{0,4}(濕|泛紅)|鼻子一酸|聲音[^，。]{0,3}(發抖|顫抖)|瞪大眼睛|瞪大雙眼|眼睛瞪大|手足無措|不知所措|坐立不安|忐忑|愣住|愣了|怔住|怔了|受寵若驚|輕咳|咳了一聲|急得|慌了|臉紅|臉熱|臉頰發熱|耳尖[^，。]{0,4}紅|耳根[^，。]{0,4}紅|害羞|不好意思|別過臉|別開臉|別開視線|移開視線|躲開視線|低下頭|垂下眼|垂著眼|抿著嘴|抿嘴|咬著嘴唇|咬唇|支吾|心虛|委屈|聲音變小|聲音低下去|聲音發顫|低頭躲|不敢看|不敢抬頭|眼神閃躲|欲言又止|張了張嘴|遲疑|猶豫|手指發抖|手在抖|緊張|哽咽|鼻酸|眼眶[^，。]{0,3}紅|眼睛都直了|眼睛直了|聲音高了八度|聲音都變了)/],
    ["tired", /(剛睡醒|呵欠|困意|睏意|眼皮沉重|打盹|瞌睡|聲音沙啞|嗓子啞|啞著嗓子|扶額|長嘆|嘆息|眼下青黑|眼圈發青|很累的證明|懶洋洋|哈欠連連|連打哈欠|忍不住打哈欠|倦意|睡意|眼皮[^，。]{0,4}重|揉眉心|肩膀垮|垮下肩膀|趴在桌上|趴在桌邊|無精打采|有氣無力|垂頭喪氣|眼皮打架|昏昏欲睡|半閉著眼睛|快睡著|半夢半醒|吐出一口氣|長長吐出|出神|疲憊|疲倦|精疲力竭|睏|打哈欠|打了個哈欠|揉[^，。]{0,4}(眼睛|太陽穴|眉心)|黑眼圈|沒睡|眼睛還睜不太開|眼皮[^，。]{0,6}(往下沉|沉|睜不開)|閉目養神|累得|累了|嘆了口氣|嘆氣|沒精神|癱在|癱倒|聲音發啞|靠著牆閉眼|閉著眼睛[^，。]{0,8}(靠|躺|坐)|苦笑|無奈地|無奈笑)/],
    ["happy", /(滿意地|放得開|自在地|哼歌|哼著歌|興致勃勃|期待|勝負欲|神采奕奕|兩眼放光|目光發亮|憋笑|忍俊不禁|噗嗤|咧嘴|含笑|眼含笑意|眉眼舒展|神情柔和|柔和下來|嘴角[^，。]{0,10}弧度|眉眼帶笑|眼裡帶笑|嘴角[^，。]{0,4}翹|翹起嘴角|湊過來|湊到[^，。]{0,6}前|嘴角[^，。]{0,3}壓不住|壓不住笑|感嘆|讚嘆|比讚|比了個大拇指|眉開眼笑|躍躍欲試|迫不及待|熱情|驕傲|神情緩和|表情緩和|嘴角帶笑|笑|開心|高興|興奮|雀躍|眼睛一亮|眼睛發亮|眼睛[^，。]{0,4}亮|亮亮的|嘴角[^，。]{0,4}揚|嘴角動了一下|勾起[^，。]{0,4}嘴角|眉眼彎|歡呼|得意|感動|嘿嘿|哈哈|舉手歡呼|舉起手|揮著手|用力揮手|回揮|跳起來|眼睛彎|鼓掌|拍手|鬆了口氣|鬆口氣|湊過去|湊近)/]];
  function cueExpr(s) {
    s = String(s || "").replace(/(沒有|沒|並不|不是|不)(生氣|笑|哭|緊張|害羞|撒嬌|耍賴)/g, " ")
      .replace(/我(愣了一下|怔住|笑了|哭了|緊張|心跳)/g, " "); /* fixes-x 玩家自身反應不歸成員 */
    /* fixes-x 否定情緒不判（他沒有生氣只是平靜地說）；感嘆不是嘆氣 */
    /* 忍著笑/掩住笑意是笑，不是低頭害羞：先於 shy 的低下頭判定 */
    if (/(忍著笑|掩住笑|笑意|笑得肩膀|笑出聲|懶洋洋地笑)/.test(s) &&
        !/(冷笑|苦笑)/.test(s)) return "happy";
    for (var i = 0; i < EXPR_CUES.length; i++)
      if (EXPR_CUES[i][1].test(s)) return EXPR_CUES[i][0];
    return "";
  }
  function exprsFor(seg) {
    var text = String(seg.text || ""), speaker = seg.speaker || "";
    var present = (seg.present || []).filter(function (n) {
      return MEMBERS.indexOf(n) >= 0 || EXPR_NPCS.indexOf(n) >= 0; });
    var out = {};
    present.forEach(function (n) { out[n] = "default"; });
    if (!present.length) return out;
    var narration = text.replace(/[「『][^」』]*[」』]/g, " ");
    var dialogue = (text.match(/[「『][^」』]*[」』]/g) || []).join("");
    /* fixes-y 無引號台詞頁（支線原稿）：說話者已定版且全文非
       旁白主語句時，整段即台詞，台詞明示判定同引號台詞 */
    if (!dialogue && speaker &&
        !/^(陸燼|白予澈|夏曜安|沈律衡|裴靜嵐|唐小葵|米米|阿光)(?![哥姐，、])/.test(text) &&
        !/^(我|她|他)(立刻|忽然|慢慢|輕輕|也|還|先|又|就|才)?(說|問|笑|看|站|坐|走|轉|低|抬|喊|點頭|搖頭)/.test(text)) {
      /* fixes-z 代詞後動詞須緊鄰：舊版 8 字內任一動詞使
         「我的沒問題。……謝謝妳問。」被誤判旁白（沒問題的問） */
      dialogue = text;
      narration = ""; /* 全文即台詞：要求別人小聲等台詞內容不作說話方式 */
    }
    /* 集體情緒：明確全員/大家一起的情緒才全員同表情 */
    var collective = /(四個人|四人|全員|大家|五個人|眾人|所有人)[^。]{0,8}(都|一起|同時)[^。]{0,6}(笑|歡呼|沉默|安靜)/.exec(narration) ||
      /(大家|眾人|全員|四個人)[^。]{0,6}(笑出聲|笑成一團|哈哈大笑)/.exec(narration); /* fixes-w 集體笑出聲明示 */
    if (collective && /(笑|歡呼)/.test(collective[0])) {
      present.forEach(function (n) { out[n] = "happy"; });
      return out;
    }
    /* 具名主語子句：名字後 24 字內（同子句）的情緒詞歸該人；
       賓語位置（看向/遞給＋名）與照片/訊息提及不算 */
    present.forEach(function (n) {
      var from = 0, at;
      while ((at = narration.indexOf(n, from)) >= 0) {
        from = at + n.length;
        var before = narration.slice(Math.max(0, at - 8), at);
        if (/(看向|望向|遞給|交給|照片裡|訊息裡|群組裡|螢幕上)$/.test(before)) continue;
        /* 前綴情緒（笑著的夏曜安／臉紅的沈律衡）同子句歸該人 */
        var prefix = narration.slice(Math.max(0, at - 14), at)
          .split(/[。！？；]/).pop();
        var preEx = /(笑|臉紅|害羞|委屈|疲憊|生氣|皺眉)[^，。]{0,3}的$/.test(prefix)
          ? cueExpr(prefix) : "";
        if (preEx) { out[n] = preEx; break; }
        var clause = narration.slice(at + n.length, at + n.length + 56)
          .split(/[。！？]/)[0];
        /* fixes-x 代詞承接：具名主語次句以他/她承接情緒描寫
           （白予澈第二個到。他…微微一笑／夏曜安…他擦著汗笑／
           夏曜安…他壓著聲音歡呼），同頁無其他成員介入時歸該人；
           次句主語換人或出現其他成員名字即不延伸 */
        var restAll = narration.slice(at + n.length, at + n.length + 130);
        var sentEnd = restAll.search(/[。！？]/);
        if (sentEnd >= 0) {
          var nextSent = restAll.slice(sentEnd + 1);
          if (/^(他|她|他的|她的)/.test(nextSent)) {
            var ext = nextSent.split(/[。！？]/)[0];
            var otherInExt = MEMBERS.some(function (o) {
              return o !== n && ext.indexOf(o) >= 0; });
            if (!otherInExt && ext.length <= 64) clause += "。" + ext;
          }
        }
        /* 子句中出現另一位成員名字後，情緒詞多半屬後者 */
        var otherAt = -1;
        MEMBERS.forEach(function (o) {
          if (o === n) return;
          var oi = clause.indexOf(o);
          if (oi >= 0 && (otherAt < 0 || oi < otherAt)) otherAt = oi;
        });
        if (otherAt >= 0) clause = clause.slice(0, otherAt);
        var ex = cueExpr(clause);
        if (ex) { out[n] = ex; break; }
      }
    });
    /* 說話者：說話方式在引言前子句（代詞主語亦然），
       台詞內容只認明確笑聲/情緒詞，驚嘆號本身不判 happy */
    if (speaker && out[speaker] === "default") {
      var leadCue = narration.slice(-48);
      /* lead 裡若有其他成員具名描寫，情緒多半屬他，不借給說話者：
         只取最後一位其他成員名字之後的子句判說話方式 */
      var cutAt = -1;
      MEMBERS.forEach(function (o) {
        if (o === speaker) return;
        var oi = leadCue.lastIndexOf(o);
        if (oi > cutAt && leadCue.lastIndexOf(speaker) < oi) cutAt = oi;
      });
      if (cutAt >= 0) leadCue = leadCue.slice(cutAt);
      var manner = cueExpr(leadCue);
      var calm = /(平靜|淡淡|冷靜|認真|平穩|字字清楚)地?(說|問|回答|回)/.test(leadCue);
      if (calm) manner = ""; /* 明寫平靜：不被同句其他詞帶成情緒臉 */
      /* 興奮動作＋感嘆/追問（跳起來問宵夜、坐直了說就是那個感覺） */
      if (!manner && !calm && /(跳起來|坐直|站起來|舉手|揮手|眼睛一亮|眼睛發亮)/.test(leadCue) &&
          /[！？]/.test(dialogue)) manner = "happy";
      /* 小聲/嘀咕是耳語節點；低聲/輕聲只在遲疑、短句、道謝時判 shy，
         一般低聲陳述（沈律衡低聲說這一點我能理解）維持 default */
      if (!manner && !calm && dialogue &&
          /(小聲|嘀咕|嘟囔|壓低聲音|聲音很低|聲音低低的|沒看她)/.test(leadCue) && /* fixes-x （小聲）/聲音很低/沒看她同耳語遲疑節點；只看引言前子句，台詞要求別人小聲不算 */
          !/(哇|太好|好耶|好強|好厲害)/.test(dialogue)) manner = "shy";
      if (!manner && !calm && /(低聲|輕聲)/.test(leadCue) &&
          (/[……]/.test(dialogue) || /謝謝|對不起/.test(dialogue)))
        manner = "shy";
      if (!manner && !calm && /(^|[^，。])(喊|大喊|揚聲喊)[：:]?$/.test(leadCue.trim()) &&
          /！/.test(dialogue) && !/(氣死|閉嘴|不要吵|夠了)/.test(dialogue)) manner = "happy"; /* fixes-x 喊著下戰帖是興奮非怒吼 */
      if (!manner && dialogue) {
        if (/[？?][！!]|[！!][？?]/.test(dialogue)) manner = "shy"; /* fixes-y ？！驚訝錯愕（素材無驚訝臉，歸 shy 慌張臉，同具名驚訝判定） */
        else if (/居然[^」』]{0,12}！/.test(dialogue)) manner = "shy"; /* fixes-y 居然…！意外驚訝 */
        else if (/(完美|成交|進了|收到|開工|努力|加練|超帥|好帥|感謝|願望|中秋|新年|真的海|空氣是甜的|隊長好|對上了|看吧|喊起來|希望大家喜歡)[^」』]{0,16}！/.test(dialogue)) manner = "happy"; /* fixes-y/z 台詞明示：達成/努力/讚嘆/感謝/慶祝/確認得意＋感嘆，單一！仍不判 */
        else if ((dialogue.match(/謝謝/g) || []).length >= 3) manner = "happy"; /* fixes-z 公開致詞連續道謝（頒獎感言）是感激節點，非平實陳述 */
        else if (/……謝謝/.test(dialogue)) manner = "shy"; /* fixes-x 遲疑道謝 */
        else if (/(就是累|我累了|好累|太累|多累啊|真的累|有點累|累死了)/.test(dialogue) &&
                 !/(不累嗎|累不累|你[^」』]{0,4}累)/.test(dialogue)) manner = "tired"; /* fixes-x 自述累；問別人累不算 */
        else if (/(我是期待|好期待|太期待|真期待|他們在喊我們的名字|生日快樂！|這麼好笑|真好笑|太好笑|謝謝妳)/.test(dialogue)) manner = "happy"; /* fixes-x 自述期待/被喊名字/生日祝福/個人道謝 */
        else if (/(哈哈|嘿嘿|太好了|好耶|謝謝你|謝謝大家|謝謝！|謝謝[^」』]{0,6}！|加油！|真的嗎？！|好開心|好好吃|太好吃|好喜歡|我喜歡|太棒了|好厲害|算你厲害|誰怕誰|也不怕|一點都不冷|好強|哇[！。]|耶！|可愛！|嫉妒我|吃醋了|偏一點才可愛|好幸福|太幸福|好感動|哇塞|太強了|好香|太香了|開心死了|高興死了|幸福死了|真喜歡|最喜歡|太好看了|好看！)/.test(dialogue)) /* fixes-v/w 台詞明示擴充 */
          manner = "happy";
        else if (/(氣死|煩死了|不要吵|閉嘴|夠了！|才不要|哪裡俗了|不服|哪有人這樣|哼！|嘖|吵死了|煩不煩)/.test(dialogue.replace(/學著閉嘴/g, ""))) manner = "angry"; /* fixes-y 學著閉嘴是自嘲非怒斥 */
        else if (/(好想哭|想哭|快哭了|不好意思|別看我|不要看|別這樣看|別用那種眼神看我|對不起|抱歉|我哪有|才沒有|才不是|心跳快到|差點哭出來)/.test(dialogue)) manner = "shy";
        /* 遲疑開頭的短句（……謝謝／……是妳）與平實道謝是 shy 節點，
           長陳述不因省略號整段判 shy */
        else if (/^[「『]……/.test(dialogue) && dialogue.length <= 22 &&
                 !/[？]/.test(dialogue)) manner = "shy";
        else if (/謝謝/.test(dialogue) && dialogue.length <= 24) manner = "shy";
        else if (/(好累|想睡|好睏|睏|累死了|就該睡覺|眼皮好重)/.test(dialogue)) manner = "tired";
      }
      if (manner) out[speaker] = manner;
      else if (seg.prevSpeaker === speaker && seg.prevExpr &&
               seg.prevExpr !== "default" && seg.carryExpr)
        out[speaker] = seg.prevExpr; /* 連續台詞延續一頁 */
    }
    return out;
  }

  /* ---------- 素材調度：服裝/場景相符才顯示人物圖 ----------
     2027-01-01 蓮傳齊日常1/2、居家、正式（陸燼/沈律衡透明底；
     白予澈正式白底JPG未接入、夏曜安正式尚缺，正式場合兩人退
     日常1，不疊白底、不自行去背）。依故事場景分服裝，不再只
     准舞台場景出人；舞台/訓練定案不動。
     training 練習室/樂團排練；stage 舞台/節目/後台/採訪/攝影棚；
     home 宿舍室內/夏家室內（拖鞋居家服）；formal 酒店宴會大廳/
     董事長辦公室/音樂廳/美術館/茶室；daily2 公司工作場景
     （辦公室/大廳/錄音室/經紀人辦公室，第二套較俐落）；
     daily 其餘外出（街道/咖啡/便利商店/果園/宿舍外/庭院等）。 */
  var STAGE_BG = /(stage|livehouse|festival|tv-interview|variety|backstage|press-interview|comp-009-studio|comp-012)/;
  function outfitFor(bg) {
    var b = String(bg || "");
    if (/homewear/.test(b)) return "home";
    if (/formalwear/.test(b)) return "formal";
    if (/daily2/.test(b)) return "daily2";
    if (/dance-practice|band-rehearsal|training/.test(b)) return "training";
    if (STAGE_BG.test(b)) return "stage";
    if (/dorm-00[3459]|dorm-01[1234578]|dorm-020|scene-015[b-e]-/.test(b)) return "home";
    if (/hotel-00[12346789]|hotel-01[3-9]|hotel-02[0-2]|comp-004|chamber-music|art-museum|private-tea-room/.test(b)) return "formal";
    if (/comp-00[125]|comp-005|dorm-010|shenluheng-office/.test(b)) return "daily2";
    return "daily";
  }
  function standeeAllowed(name, bg, isCg) {
    if (isCg) return false; /* CG 已含人物場景，不疊人物圖 */
    if (!bg) return false;
    if (MEMBERS.indexOf(name) >= 0) return true; /* 四套服裝依 outfitFor 調度，逐人在場才入鏡 */
    if (STANDEE_AVAILABLE.indexOf(name) < 0) return false; /* 無去背人物圖不硬湊卡面 */
    if (name === "林夏生" || name === "白小栞" || name === "沈蘭") return !STAGE_BG.test(bg); /* 日常/正式對話服不進舞台演出段，同段不換裝 */
    return true; /* 其餘 NPC 人物圖為日常服（既有行為） */
  }
  function castFor(present, speaker, bg, isCg) {
    /* 說話者必在 cast（舊版 cast 由說話者入場前名單推導，
       多人段後段說話者會被自己的人物圖漏掉）；其次成員優先於 NPC */
    return present.filter(function (n) { return standeeAllowed(n, bg, isCg); })
      .sort(function (a, b) {
        return ((b === speaker) - (a === speaker)) ||
          ((MEMBERS.indexOf(b) >= 0) - (MEMBERS.indexOf(a) >= 0));
      })
      .slice(0, 4);
  }

  /* ---------- 分鏡（fixes-ad，蓮原則）：同場景站位/比例/錨點/
     層級穩定，發言只變明暗不重排；多人對話不擠壓四人同框，
     改固定相鄰雙人分鏡（說話者所在 pair，pair 內位置不隨
     說話者互換）；建立鏡頭/旁白/獨白/選項才全員寬鏡交代
     在場者；單人特寫獨立鏡頭。切 pair 是分鏡切換，不是
     同鏡頭內重排。 ---------- */
  function shotFor(slots, speaker, type, entered, counterpart) {
    slots = (slots || []).slice(0, 4);
    if (!slots.length) return { kind: "", display: [] };
    if (slots.length === 1) return { kind: "solo", display: slots };
    /* 2027-01-01 蓮：單人劇情只出現單人、只有一人講話只出現
       一人。對話頁只出說話者（在場其他人不陪站）；旁白/獨白/
       選項建立鏡頭才依在場名單逐人出現（幾人在場出幾人）。 */
    if (type === "dialogue" && speaker && slots.indexOf(speaker) >= 0)
      return { kind: "solo", display: [speaker] };
    /* 20270101ai：玩家台詞（說話者不在 slots）單人對話只出對話
       對象；對象不明且在場多人時依在場名單建立鏡頭，不假裝單人。 */
    if (type === "dialogue" && counterpart && slots.indexOf(counterpart) >= 0)
      return { kind: "solo", display: [counterpart] };
    return { kind: entered ? "est" : "med", display: slots };
  }

  /* ---------- 場景連續性：證據分級才切換（fixes-q） ----------
     candidate 由呼叫端依旁白地點證據推導並標 strength：
     cg/place/move/flashback = 明確地點或移動，本身即切換證據
     （舊版再用有限 PLACE 清單否決，導致影音室/庭院/展示櫃/
     夜市/休息室/台上等明確地點全被擋下、整章停在舊圖）；
     weak = 時間/氛圍詞，只在同時有移動或場景轉換線索時切；
     fallback = 無證據，不切。提及/否定/未來/比喻的排除在
     呼叫端推導 candidate 時已做，不在此重複猜。 */
  var STRONG_MOVE = /(走進|來到|回到|抵達|推開|進了|到了|離開|前往|搭車|下車|上樓|下樓|就在|去了|又是一個|休假日|那晚之後|之後，|一樓是|只亮著|沿著)/;
  function sceneSwitchWanted(text, candidate, prev, evidence) {
    if (!candidate || candidate === prev) return false;
    if (!prev) return true;
    if (candidate.indexOf("assets/cg/") === 0) return true;
    if (evidence === "place" || evidence === "move" ||
        evidence === "cg" || evidence === "flashback") return true;
    if (evidence === "fallback") return false;
    if (prev.indexOf("assets/cg/") === 0) return true; /* CG 是敘事節點，下一語意場景要能離開 CG */
    var head = String(text || "").slice(0, 60);
    /* fixes-v：weak 候選（宿舍/舞台/台下等泛稱提及）只認移動/轉場
       線索才切；舊版 head 出現地點詞就切，獨白假設句「總比悶在
       宿舍裡滑手機」因此誤切客廳並觸發清場。明確地點走 place
       證據分支，不受此限。 */
    return STRONG_MOVE.test(head) || SCENE_SHIFT.test(head);
  }

  /* fixes-x 直接稱呼回填：開場旁白宣布＋玩家台詞直接對「你們」
     說話，緊接次頁同場景成員回應，證明受話者當時已在場
     （ch07 攝影機宣布→夏曜安湊鏡頭/陸燼抬眼）。只回填緊鄰
     次頁在場者之前的空頁連續段，且該段須含直接稱呼、無強時間
     跳躍/訊息照片蒙太奇證據；建立鏡頭、群組訊息、未來行程、
     懸念未揭露不套用，不提前顯示未入畫的人 */
  function backfillDirectAddress(segs) {
    var changed = [];
    for (var i = 0; i < segs.length; i++) {
      if ((segs[i].present || []).length) continue;
      var j = i;
      while (j < segs.length && !(segs[j].present || []).length) j++;
      if (j >= segs.length) break;
      var run = segs.slice(i, j), next = segs[j];
      var runText = run.map(function (x) { return x.text || ""; }).join("");
      var nextMembers = (next.present || []).filter(function (n) {
        return MEMBERS.indexOf(n) >= 0; });
      var sameBg = run.every(function (x) { return x.bg === next.bg; });
      if (nextMembers.length && sameBg && /你們/.test(runText) &&
          !STRONG_TIME_SHIFT.test(runText) &&
          !/(幾天後|之後|蒙太奇|群組|訊息|照片|傳來|行程表|晚上八點|還沒|未揭露)/.test(runText)) {
        run.forEach(function (x, k) {
          x.present = nextMembers.slice(); changed.push(i + k); });
      }
      i = j;
    }
    return changed;
  }

  /* fixes-y 只剩一人回填：正文明寫「只剩下一個人」是明確在場
     敘述（非懸念提及），緊接同場景次頁揭露恰一位成員坐在該處，
     證明該人於此段已在場；只回填該句起至揭露前的空頁，
     句前他人離場/玩家走廊段不回填。群組訊息/照片/蒙太奇/
     強時間跳躍不套用（life02 亮燈懸念無此句，維持空場）。 */
  function backfillRemainingPerson(segs) {
    var changed = [];
    for (var i = 0; i < segs.length; i++) {
      if ((segs[i].present || []).length) continue;
      var j = i;
      while (j < segs.length && !(segs[j].present || []).length) j++;
      if (j >= segs.length) break;
      var next = segs[j];
      var nextMembers = (next.present || []).filter(function (n) {
        return MEMBERS.indexOf(n) >= 0; });
      if (nextMembers.length === 1) {
        for (var k = i; k < j; k++) {
          var run = segs.slice(k, j);
          var runText = run.map(function (x) {
            return x.text || ""; }).join("");
          if (/只剩(下)?(一個人|他一個人|她一個人)/.test(
                segs[k].text || "") &&
              run.every(function (x) { return x.bg === next.bg; }) &&
              !STRONG_TIME_SHIFT.test(runText) &&
              !/(幾天後|蒙太奇|群組|訊息|照片|傳來)/.test(runText)) {
            run.forEach(function (x, m) {
              x.present = nextMembers.slice();
              changed.push(k + m); });
            break;
          }
        }
      }
      i = j;
    }
    return changed;
  }

  /* fixes-z 開場建立鏡頭回填：章首空頁是地點/物件建立敘述，
     緊接同背景台詞以呼格直接稱呼某成員、且建立頁提及該
     受話者（白予澈的時間表貼在白板上→「予澈哥，休息為什麼
     只有十五分鐘？」），證明說話者與受話者於建立鏡頭已在場；
     只回填章首連續空頁。懸念發現（推門才看見）、訊息/照片、
     強時間跳躍、背景不同不套用，不提前揭露未入畫的人。 */
  function backfillEstablishingDialogue(segs) {
    var changed = [];
    if (!segs.length || (segs[0].present || []).length) return changed;
    var j = 0;
    while (j < segs.length && !(segs[j].present || []).length) j++;
    if (j >= segs.length || j > 2) return changed;
    var next = segs[j];
    if (!next.speaker || MEMBERS.indexOf(next.speaker) < 0)
      return changed;
    var vocM = /^[「『]?(陸燼|白予澈|夏曜安|沈律衡|阿燼|燼哥|白白|阿白|予澈哥|安安|律衡哥)(，|,|、)/.exec(
      String(next.text || "").trim());
    if (!vocM) return changed;
    var addressee = vocM[1] === "予澈哥" ? "白予澈" : (ALIAS[vocM[1]] || vocM[1]);
    var run = segs.slice(0, j);
    var runText = run.map(function (x) { return x.text || ""; }).join("");
    if (!run.every(function (x) { return x.bg === next.bg; }))
      return changed;
    if (runText.indexOf(addressee) < 0) return changed;
    if (STRONG_TIME_SHIFT.test(runText) ||
        /(幾天後|蒙太奇|群組|訊息|照片|傳來|推門|才發現|還沒|未揭露)/.test(runText))
      return changed;
    var present = (next.present || []).filter(function (n) {
      return MEMBERS.indexOf(n) >= 0; });
    if (present.indexOf(next.speaker) < 0) present.push(next.speaker);
    if (present.indexOf(addressee) < 0) present.push(addressee);
    run.forEach(function (x, k) {
      x.present = present.slice(); changed.push(k); });
    return changed;
  }

  /* ---------- 呈現模式 ---------- */
  function modeFor(seg, isCg, castCount) {
    if (seg.type === "choice") return "choice";
    if (isCg) return "cg";
    if (seg.type === "inner") return "inner";
    if (seg.type === "dialogue" && castCount > 0) return "dialogue";
    return "narration";
  }

  var api = {
    MEMBERS: MEMBERS, ALL: ALL, splitSentences: splitSentences,
    paginate: paginate, splitTurns: splitTurns, newPresence: newPresence, updatePresence: updatePresence,
    standeeAllowed: standeeAllowed, outfitFor: outfitFor, castFor: castFor, shotFor: shotFor, exprsFor: exprsFor,
    NPCS: NPCS, STANDEE_AVAILABLE: STANDEE_AVAILABLE, EXPR_NPCS: EXPR_NPCS,
    parseAssignments: parseAssignments, attributeLead: attributeLead,
    sceneSwitchWanted: sceneSwitchWanted, modeFor: modeFor,
    backfillDirectAddress: backfillDirectAddress,
    backfillRemainingPerson: backfillRemainingPerson,
    backfillEstablishingDialogue: backfillEstablishingDialogue,
    SCENE_SHIFT: SCENE_SHIFT, STRONG_TIME_SHIFT: STRONG_TIME_SHIFT,
    isStrongTimeShift: isStrongTimeShift
  };
  root.AstraStoryboard = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
