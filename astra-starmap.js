
/* ===== 章節星圖 v6（2027-01-01 蓮批准套用測試服）=====
   2027-01-01 星球節點依章節氛圍：ch01熔岩/ch02冰晶/ch04森林/
   ch05紫星球/ch09紫環/ch12星芒羅盤（astra-starmap-planets.json）；
   日蝕白底JPG未接入待透明版。其餘節點/定位/徽章定案不動。
   只改章節頁呈現與互動：攔截「故事篇章／底部故事」入口，
   在主頁呈現星圖（星球錯落、星軌弧線、01 紫星軌背景、
   正式章名常駐獨立文字層、未解鎖？？？不劇透、自動定位
   目前小節、橫式目前進度徽章 98x37 在星球上、右下圓形
   GIF 50x50 連動返回、滑走不拉回）。點星球開資訊卡，
   再進原 story-new 閱讀頁；不改劇情、存檔、解鎖、其他頁。
   進度只讀正式存檔（AstraStoryProgress.legacyView，
   備援 astra-storynew-progress-v1），不建第二套。
   封存入口（先前的篇章）不攔截，維持原行為。
   20270101 lane A：全域 dialog 規則（max-width:min(92vw,430px)＋
   margin/max-height/border）把星圖壓成左側 430 窄欄（390 僅 359），
   qa3 又誤判章節閱讀加「離開章節」膠囊壓住 ✕。星圖改全屏豁免；
   桌面/平板等比加寬欄寬（≥1024→720、640–1023→600、手機 390），
   構圖/章名/徽章同比例放大不拉伸，欄外背景 cover 裁切不變形；
   header/✕/資訊卡/定位 GIF 對齊欄寬置中，徽章與 GIF 呼吸連動不變。
   20270101 starmap-fix（蓮指不對勁）：星球方形深底框根因是全域
   img{background:linear-gradient(...)}＋button 漸層底墊在透明 PNG
   後（素材四角 alpha=0），星圖內 img/node/locate 一律透明底覆寫；
   素材另做低 alpha 霧邊清理、裝飾 webp 重建 alpha。徽章由壓星球
   上緣改到星球上方 8px（98x37 定案尺寸不變）；章名標籤寬度依節點
   x/欄寬逐顆計算、間距 14px、長章名縮字，全 17 節點不壓星球不溢欄；
   root 全屏不透明底（星圖背景 cover＋#0d0620）遮住底層畫面。
   20270101 starmap-motion（蓮）：保留美術/構圖/素材/排版不重設計，
   只疊動態渲染層——目前星球柔和呼吸光暈＋緩慢環繞星光＋星塵微閃、
   星軌金色光粒沿路徑緩流、已完成穩定微光、未解鎖低亮、點選光圈
   擴散；選中（.sel）與實際進度（currentId/徽章）分開判定，點選不
   改進度。克制夢幻：只用 transform/opacity（星軌單一路徑 dashoffset），
   無 JS 逐幀、無新增 blur，顧 iOS Safari 效能與滑動；reduced-motion 全停。
   20270101 starmap-tune2（蓮）：資訊框用蓮給的黑銀星框原素材 frame-star-wide 疊半透明深紫漸層融入星空、
   滑動瀏覽自動收起不遮擋、選中光圈保留柔和呼吸不加特效。
   20270101 starmap-sheet-redo（蓮：黑銀框好醜）：拿掉框素材，資訊框改
   半透明深紫漸層雲霧、無矩形邊界融入星空，文字置中、按鈕細金邊膠囊。
   20270101 starmap-button（蓮）：繼續閱讀改用蓮給的黑銀星芒長按鈕
   原素材 ui-frame/ui-btn-long.webp（1154x357，213x66 等比不拉伸），
   疊半透明深紫漸層融入星空；背景素材維持資訊框雲霧層。
   20270101 starmap-button-d（蓮選 D 長金框流星、調透明度）：
   繼續閱讀改 D——蓮給的 ui/ui-header-management.png 長金框原素材
   ＋ui/ui-dream-streamer.png 兩側流星飾，框層 opacity .62 半透明
   ＋深紫漸層＋radial mask 淡化邊界融入星空，文字保持不透明可讀；
   只改按鈕，星球/背景/軌道/排版/動態不變。
   20270101 starmap-button-fix（蓮）：黑矩形底查明為程式深紫 radial 背景
   （素材透明正常），拿掉背景靠素材內部遮蔽；文字 16px/500 香檳金；
   右上關閉換新素材 circle_close；資訊框開啟非選中星球降透明＋雲霧
   中心加深，解下方資訊與未解鎖星球重疊；標題「章節星圖」改「星圖」。
   20270101 starmap-tune3（蓮）：繼續閱讀黑邊去背精修（邊緣距離 alpha 羽化＋
   深紫去污染，文字/比例不改）；已完成星球提亮與未解鎖明顯區別（資訊框開啟
   時 done 不再降至 .42）；右下「回到目前進度」文字框換新素材 secondary_detail_blank；
   資訊框小標只寫章節（如「第三章」），不加狀態後綴。
   20270101 starmap-translucent（蓮）：通透感與空間層次——按鈕深色底
   分層降不透明讓星空透出（素材依亮度/金色分層處理 alpha：暗色填充
   大幅透、紫色星雲中透、金框/星芒/亮點保留；文字獨立渲染不降），
   不對整個按鈕統一降 opacity。資訊框雲霧/標題漸層/地圖罩層同步降低
   實底；次要操作（關閉/定位）與純裝飾降亮降透，主要閱讀入口、
   目前徽章與選中/目前星球保留焦點。只調透明/光影/層級，
   不換素材（同圖分層版）、不改排版與既有動態。 */
(function () {
  "use strict";
  if (window.__astraStarmap20261229w) return;
  window.__astraStarmap20261229w = true;
  var A = "assets/starmap/";
  var NODES = [
    {id:"ch00",type:"big",k:"序章",t:"簽字畫押",x:120,y:300,size:128,tilt:-6,a:"p2-blue.png",side:"right"},
    {id:"ch01",type:"big",k:"第一章",t:"陸燼",x:252,y:520,size:140,tilt:5,a:"06-lava-planet.png",side:"left"},
    {id:"ch02",type:"big",k:"第二章",t:"白予澈",x:112,y:745,size:134,tilt:-8,a:"05-ice-crystal-planet.png",side:"right"},
    {id:"ch03",type:"big",k:"第三章",t:"理性與夢想",x:250,y:965,size:142,tilt:7,a:"p6-galaxy.png",side:"left"},
    {id:"ch04",type:"big",k:"第四章",t:"第一次聚餐",x:116,y:1185,size:130,tilt:-5,a:"07-forest-planet.png",side:"right"},
    {id:"ch05",type:"big",k:"第五章",t:"我們的名字",x:248,y:1405,size:138,tilt:9,a:"03-purple-planet.png",side:"left"},
    {id:"ch06",type:"big",k:"第六章",t:"不同的聲音",x:114,y:1625,size:132,tilt:-7,a:"p1-purple-ring.png",side:"right"},
    {id:"ch07",type:"big",k:"第七章",t:"經紀人不在的時候",x:246,y:1845,size:140,tilt:6,a:"p9-ringmoon.png",side:"left"},
    {id:"ch08",type:"big",k:"第八章",t:"第一次被世界看見",x:118,y:2065,size:136,tilt:-6,a:"p6-galaxy.png",side:"right"},
    {id:"ch09",type:"big",k:"第九章",t:"第一首屬於我們的歌",x:248,y:2290,size:158,tilt:5,a:"04-purple-ring-planet.png",side:"left"},
    {id:"side.growth01",type:"small",k:"個人成長支線",t:"陸燼《把話說完》",x:108,y:2500,size:72,tilt:-8,a:"s1.png",side:"right",req:"ch09"},
    {id:"side.growth02",type:"small",k:"個人成長支線",t:"白予澈《留一格空白》",x:262,y:2635,size:68,tilt:9,a:"s4.png",side:"left",req:"ch09"},
    {id:"side.growth03",type:"small",k:"個人成長支線",t:"夏曜安《拍子之外》",x:112,y:2770,size:70,tilt:-5,a:"s6.png",side:"right",req:"ch09"},
    {id:"side.growth04",type:"small",k:"個人成長支線",t:"沈律衡《不完美的隊形》",x:258,y:2905,size:66,tilt:7,a:"s8.png",side:"left",req:"ch09"},
    {id:"ch10",type:"big",k:"第十章",t:"出道倒數",x:150,y:3130,size:142,tilt:-9,a:"p4-darkblue.png",side:"right"},
    {id:"ch11",type:"big",k:"第十一章",t:"FIRST STAGE",x:252,y:3355,size:138,tilt:6,a:"p6-galaxy.png",side:"left"},
    {id:"ch12",type:"big",k:"第十二章",t:"出道不是終點",x:118,y:3580,size:146,tilt:-6,a:"02-purple-star-compass.png",side:"right"}
  ];
  var MAIN = NODES.filter(function (n) { return n.type === "big"; })
    .map(function (n) { return n.id; });
  var MAP_H = 3850, MAP_W = 390;
  var root = null, scrollEl = null, mapEl = null, wrapEl = null,
      svgEl = null, sheetEl = null, locateBtn = null;
  var scale = 1, currentId = "ch00", nodeState = {}, archiveUntil = 0, sheetScrollTop = 0;

  function readProgress() {
    try {
      if (window.AstraStoryProgress && AstraStoryProgress.legacyView) {
        var v = AstraStoryProgress.legacyView(localStorage);
        if (v && Array.isArray(v.read)) return v.read.slice();
      }
    } catch (e) {}
    try {
      var p = JSON.parse(localStorage.getItem("astra-storynew-progress-v1") || "null");
      if (p && Array.isArray(p.read)) return p.read.slice();
    } catch (e) {}
    return [];
  }
  function derive(read) {
    var set = {};
    read.forEach(function (id) { set[id] = true; });
    nodeState = {}; currentId = null;
    MAIN.forEach(function (id, i) {
      if (set[id]) { nodeState[id] = "done"; return; }
      /* fo-v2：新版 ch01 未交付，未讀者待續鎖定（已讀者上方 done） */
      if (id === "ch01") { nodeState[id] = "locked"; return; }
      var prevOk = i === 0 || set[MAIN[i - 1]];
      if (prevOk && !currentId) { nodeState[id] = "current"; currentId = id; }
      else nodeState[id] = "locked";
    });
    if (!currentId) currentId = MAIN[MAIN.length - 1];
    NODES.forEach(function (n) {
      if (n.type !== "small") return;
      nodeState[n.id] = set[n.id] ? "done"
        : (set[n.req] ? "open" : "locked");
    });
  }
  function smoothPath(pts) {
    var d = "M " + pts[0][0] + " " + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1],
          p3 = pts[i + 2] || p2;
      d += " C " + (p1[0] + (p2[0] - p0[0]) / 6) + " " +
        (p1[1] + (p2[1] - p0[1]) / 6) + ", " +
        (p2[0] - (p3[0] - p1[0]) / 6) + " " +
        (p2[1] - (p3[1] - p1[1]) / 6) + ", " + p2[0] + " " + p2[1];
    }
    return d;
  }
  function layout() {
    if (!scrollEl) return;
    /* 等比加寬：欄寬隨裝置放大，星球/章名/徽章同比例（不拉伸）；
       941px 寬背景原圖在 720 欄內仍為縮小呈現，不糊不變形。 */
    var vw = scrollEl.clientWidth;
    var cap = vw >= 1024 ? 720 : vw >= 640 ? 600 : MAP_W;
    scale = Math.min(vw, cap) / MAP_W;
    mapEl.style.transform = "scale(" + scale + ")";
    wrapEl.style.width = (MAP_W * scale) + "px";
    wrapEl.style.height = (MAP_H * scale) + "px";
    root.style.setProperty("--asm-col", (MAP_W * scale) + "px");
  }
  function render() {
    derive(readProgress());
    mapEl.querySelectorAll(".asm-node,.asm-decor").forEach(function (e) { e.remove(); });
    /* 20270101ai：01 紫星軌星芒裝飾（starmap-decor）接入星圖，
       與定案背景同主題，置於星軌兩側不擋星球章名 */
    [[330,420,42,"s9.png"],[42,860,48,"s3.png"],[335,1290,40,"s10.png"],
     [52,640,120,"../starmap-decor/01-purple-orbit-star.webp"],
     [338,2380,120,"../starmap-decor/01-purple-orbit-star.webp"],
     [52,3300,120,"../starmap-decor/01-purple-orbit-star.webp"],
     [40,1730,52,"s7.png"],[332,2160,46,"s12.png"],[44,2560,44,"s3.png"],
     [330,3010,48,"s9.png"],[42,3460,46,"s7.png"]].forEach(function (d) {
      var i = document.createElement("img");
      i.className = "asm-decor"; i.alt = ""; i.src = A + d[3];
      i.style.cssText = "left:" + (d[0] - d[2] / 2) + "px;top:" +
        (d[1] - d[2] / 2) + "px;width:" + d[2] + "px";
      mapEl.appendChild(i);
    });
    var raw = NODES.map(function (p) { return [p.x, p.y]; }), pts = [];
    raw.forEach(function (p, i) {
      pts.push(p);
      if (i < raw.length - 1) {
        var q = raw[i + 1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2,
            dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy),
            off = (i % 2 ? -1 : 1) * (22 + ((i * 19) % 20));
        pts.push([mx - dy / L * off, my + dx / L * off]);
      }
    });
    var curIdx = NODES.findIndex(function (n) { return n.id === currentId; });
    var donePts = pts.slice(0, curIdx * 2 + 1);
    svgEl.innerHTML =
      '<defs><filter id="asm-glow"><feGaussianBlur stdDeviation="3.5" result="b"/>' +
      '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
      '<path d="' + smoothPath(pts) + '" fill="none" stroke="rgba(216,185,120,.24)" stroke-width="5" stroke-linecap="round" filter="url(#asm-glow)"/>' +
      '<path d="' + smoothPath(pts) + '" fill="none" stroke="rgba(246,225,175,.8)" stroke-width="1.4" stroke-dasharray="1 7" stroke-linecap="round"/>' +
      '<path class="asm-flow" d="' + smoothPath(pts) + '" fill="none" stroke="rgba(255,217,138,.55)" stroke-width="2.6" stroke-dasharray="0.1 26" stroke-linecap="round"/>' +
      (donePts.length > 1
        ? '<path d="' + smoothPath(donePts) + '" fill="none" stroke="#ffe9b8" stroke-width="2.2" stroke-linecap="round" filter="url(#asm-glow)"/>'
        : "");
    NODES.forEach(function (n) {
      var st = nodeState[n.id];
      var locked = st === "locked";
      var title = locked ? "？？？" : n.t;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "asm-node " + n.type + " " + st +
        (n.id === currentId && st !== "current" ? " current" : "");
      b.dataset.id = n.id;
      b.style.cssText = "left:" + n.x + "px;top:" + n.y + "px;width:" + n.size + "px";
      b.setAttribute("aria-label", n.k + " " + title);
      /* 章名寬度依節點位置逐顆算：標籤與星球間距 14px、距欄緣 10px，
         不壓星球、不溢出 390 欄；長章名（≥8 字）縮字避免折行壓鄰節點 */
      var labCap = n.type === "small" ? 164 : 152;
      var labAvail = n.side === "right"
        ? MAP_W - 10 - (n.x + n.size / 2 + 28)
        : (n.x - n.size / 2 - 28) - 10;
      var labW = Math.max(72, Math.min(labCap, Math.floor(labAvail)));
      b.innerHTML =
        '<img src="' + A + n.a + '" alt="" style="transform:rotate(' + n.tilt + 'deg)">' +
        (n.id === currentId
          ? '<span class="asm-orbit" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '<span class="asm-dust" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
            '<span class="asm-badge" aria-hidden="true"><img src="' + A +
            'current-progress-btn.png" alt=""></span>' : "") +
        '<span class="asm-lab ' + n.side + (title.length >= 8 ? " asm-long" : "") +
        '" style="width:' + labW + 'px">' + (n.k===title?"":'<span class="asm-k">' + n.k + "</span>") +
        (locked ? '<img class="asm-lock" src="assets/ui-astra/locked_blank.png" alt="未解鎖">' : "") + '<span class="asm-t">' + title +
        "</span></span>";
      b.addEventListener("click", function () { openSheet(n, st, b); });
      mapEl.appendChild(b);
    });
    layout(); updateLocate();
  }
  function openSheet(n, st, btn) {
    mapEl.querySelectorAll(".asm-node").forEach(function (x) {
      x.classList.remove("sel");
    });
    btn.classList.add("sel");
    var rip = document.createElement("span");
    rip.className = "asm-ripple"; rip.setAttribute("aria-hidden", "true");
    btn.appendChild(rip);
    setTimeout(function () { rip.remove(); }, 980);
    var locked = st === "locked";
    sheetEl.querySelector(".asm-s-k").textContent = (n.k===n.t&&!locked)?"":n.k;
    sheetEl.querySelector(".asm-s-t").textContent = locked ? "？？？" : n.t;
    sheetEl.querySelector(".asm-s-p").textContent = locked
      ? "完成前面的章節後，這顆星球會亮起來。"
      : st === "done" ? "這一章已經讀完，可以隨時回來重看。"
      : "沿著星軌繼續他們的故事。";
    var go = sheetEl.querySelector(".asm-s-b");
    /* 全域 lockify 曾把 disabled 鎖定鈕轉成 .astra-locked 並攔截點擊，
       切換章節時必須清殘留，否則繼續/重新閱讀被誤擋（時序 bug） */
    go.classList.remove("astra-locked");
    go.removeAttribute("aria-disabled");
    go.disabled = locked;
    go.textContent = st === "done" ? "重新閱讀"
      : locked ? "尚未解鎖" : "繼續閱讀";
    go.onclick = locked ? null : function () {
      location.href = "story-new.html?v=20261228ah#" + n.id;
    };
    sheetScrollTop = scrollEl ? scrollEl.scrollTop : 0;
    sheetEl.classList.add("open");
    root.classList.add("sheet-open");
  }
  function closeSheet() { if (sheetEl) sheetEl.classList.remove("open"); if (root) root.classList.remove("sheet-open"); }
  function targetTop() {
    var n = NODES.filter(function (x) { return x.id === currentId; })[0];
    var viewH = scrollEl.clientHeight;
    var headerH = 118, bottomH = 40;
    var centerY = headerH + (viewH - headerH - bottomH) * 0.46;
    var max = scrollEl.scrollHeight - viewH;
    return Math.max(0, Math.min(max, n.y * scale - centerY));
  }
  function locate() {
    var dest = targetTop();
    var dist = Math.abs(scrollEl.scrollTop - dest);
    var reduced = window.matchMedia &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || dist < 4) {
      scrollEl.scrollTo({top: dest, behavior: "auto"});
    } else {
      if (dist > scrollEl.clientHeight * 1.1) {
        scrollEl.scrollTo({
          top: Math.max(0, dest - scrollEl.clientHeight * 0.85),
          behavior: "auto"});
      }
      requestAnimationFrame(function () {
        scrollEl.scrollTo({top: dest, behavior: "smooth"});
      });
    }
    window.__astraStarmapLocate = {currentId: currentId, dest: dest};
    updateLocate();
  }
  function updateLocate() {
    if (!locateBtn || !scrollEl) return;
    var n = NODES.filter(function (x) { return x.id === currentId; })[0];
    var y = n.y * scale - scrollEl.scrollTop;
    locateBtn.classList.toggle("away",
      !(y > 110 && y < scrollEl.clientHeight - 90));
  }
  function build() {
    if (root) return;
    var style = document.createElement("style");
    style.textContent = [
      "#astra-starmap{position:fixed;inset:0;z-index:2147481000;",
      "background:linear-gradient(180deg,rgba(13,6,32,.58),rgba(13,6,32,.72)),",
      "url(" + A + "bg-01-purple-orbit-s.webp) center top/cover no-repeat #0d0620;",
      "color:#f3e9ff;font-family:'PingFang TC','Microsoft JhengHei',sans-serif;",
      "display:none}",
      "#astra-starmap.open{display:block}",
      /* 全域 dialog 規則（[role=dialog]＋8 個 :not(#id)，max-width:430px/
         max-height/margin/border/radius）不得壓星圖：重複 ID 提高權重豁免，
         星圖恆全屏（同封面 modal/鎖定彈窗修法）。 */
      "html body #astra-starmap#astra-starmap#astra-starmap#astra-starmap#astra-starmap#astra-starmap#astra-starmap#astra-starmap#astra-starmap#astra-starmap{",
      "position:fixed!important;inset:0!important;width:auto!important;height:auto!important;",
      "max-width:none!important;max-height:none!important;margin:0!important;",
      "border:0!important;border-radius:0!important;box-shadow:none!important;",
      /* root 全屏不透明：星圖背景 cover＋暗色實底，底層畫面不露出
         （登記頁/BGM 全域 chrome 在其上，屬既有行為不在此列） */
      "background-color:#0d0620!important;isolation:isolate;overflow:hidden!important}",
      /* 全域 img/button 漸層底不得墊在透明星球/裝飾/徽章/GIF 後成方框 */
      "#astra-starmap .asm-node,#astra-starmap .asm-node>img,",
      "#astra-starmap .asm-decor,#astra-starmap .asm-badge img,",
      "#astra-starmap .asm-locate,#astra-starmap .asm-locate img{",
      "background:none!important;background-color:transparent!important;",
      "box-shadow:none!important}",
      /* qa3 舊版誤加的離開膠囊在星圖內不呈現（星圖自有 ✕ 返回） */
      "#astra-starmap .qa3-leave{display:none!important}",
      "#astra-starmap .asm-scroll{position:absolute;inset:0;overflow-y:auto;",
      "scrollbar-width:none;overscroll-behavior:contain}",
      "#astra-starmap .asm-scroll::-webkit-scrollbar{display:none}",
      "#astra-starmap .asm-wrap{position:relative;margin:0 auto;",
      "box-shadow:0 0 90px rgba(5,2,18,.45)}",
      "#astra-starmap .asm-map{position:absolute;left:0;top:0;width:390px;height:3850px;",
      "transform-origin:top left;background:url(" + A + "bg-01-purple-orbit-s-mirror.webp)",
      "center top/390px auto repeat-y}",
      "#astra-starmap .asm-map::after{content:'';position:absolute;inset:0;",
      "background:linear-gradient(180deg,rgba(13,6,32,.12),rgba(13,6,32,.28));",
      "pointer-events:none}",
      "#astra-starmap .asm-head{position:absolute;top:0;z-index:8;box-sizing:border-box;",
      /* 全域 main,header 桌面 width:100%!important/max-width 90rem 不得撐開星圖標題 */
      "left:50%;width:var(--asm-col,390px)!important;max-width:var(--asm-col,390px)!important;",
      "margin:0!important;transform:translateX(-50%);",
      "padding:calc(54px + env(safe-area-inset-top)) 22px 96px;",
      "background:linear-gradient(180deg,rgba(10,4,28,.70) 0%,rgba(10,4,28,.38) 42%,rgba(10,4,28,.12) 72%,transparent 100%);",
      "pointer-events:none}",
      "#astra-starmap .asm-head small{letter-spacing:.35em;color:#d8b978;font-size:10px}",
      "#astra-starmap .asm-head h1{font-size:25px;margin:5px 0 0}",
      "#astra-starmap .asm-head p{color:#cbb8ea;font-size:12px;margin:4px 0 0}",
      "#astra-starmap .asm-back{position:absolute;z-index:9;pointer-events:auto;",
      "top:calc(52px + env(safe-area-inset-top));width:44px;height:44px;",
      "right:calc(50% - var(--asm-col,390px)/2 + 16px);padding:0;",
      "border:0;border-radius:50%;cursor:pointer;color:transparent;font-size:0;",
      "background:url(assets/ui-astra/circle_close_translucent.png) center/contain no-repeat transparent!important;",
      "filter:brightness(.92) saturate(.94);",
      "box-shadow:none!important;transition:filter .2s,transform .2s;",
      "-webkit-tap-highlight-color:transparent}",
      "#astra-starmap .asm-back:hover{filter:brightness(1.08) saturate(1)}",
      "#astra-starmap .asm-back:active{transform:scale(.95)}",
      "#astra-starmap svg{position:absolute;inset:0;z-index:1}",
      "#astra-starmap .asm-decor{position:absolute;z-index:1;opacity:.48;filter:brightness(.85) saturate(.9);pointer-events:none}",
      "#astra-starmap .asm-node{position:absolute;z-index:3;transform:translate(-50%,-50%);",
      "background:none;border:0;cursor:pointer;padding:0;transition:opacity .35s ease}",
      /* 資訊框開啟時非選中星球（含未解鎖）降透明，不與下方資訊圖層重疊干擾 */
      "#astra-starmap.sheet-open .asm-node:not(.sel){opacity:.55}",
      "#astra-starmap.sheet-open .asm-node.done:not(.sel){opacity:.92}",
      "#astra-starmap.sheet-open .asm-node.locked:not(.sel){opacity:.34}",
      "#astra-starmap .asm-node>img{display:block;width:100%;",
      "filter:drop-shadow(0 0 18px rgba(200,160,255,.5));transition:transform .35s}",
      "#astra-starmap .asm-node.sel>img{transform:scale(1.04)!important;",
      "filter:drop-shadow(0 0 22px rgba(220,190,255,.75)) brightness(1.12)}",
      "#astra-starmap .asm-lab{position:absolute;top:50%;transform:translateY(-50%);",
      "width:152px;text-align:left;text-shadow:0 2px 10px #000,0 0 18px rgba(0,0,0,.95);",
      "line-height:1.35;pointer-events:none}",
      "#astra-starmap .asm-k{display:block;color:#e8c87e;font-size:11px;letter-spacing:.16em}",
      "#astra-starmap .asm-t{display:block;color:#fff6e3;font-weight:600;overflow-wrap:anywhere}",
      "#astra-starmap .asm-node.big .asm-t{font-size:18px}",
      "#astra-starmap .asm-node.small .asm-lab{width:164px}",
      "#astra-starmap .asm-node.small .asm-t{font-size:14px;font-weight:500;color:#efe4ff}",
      "#astra-starmap .asm-lab.right{left:calc(100% + 28px)}",
      "#astra-starmap .asm-lab.left{right:calc(100% + 28px);text-align:right}",
      "#astra-starmap .asm-node.big .asm-lab.asm-long .asm-t{font-size:15.5px}",
      "#astra-starmap .asm-node.done .asm-k::after{content:' · 已完成';color:#b7f0c8}",
"#astra-starmap .asm-node.done>img{filter:brightness(1.24) saturate(1.14) drop-shadow(0 0 18px rgba(255,222,150,.7))}",
      "#astra-starmap .asm-node.done .asm-t{color:#ffffff}",
      "#astra-starmap .asm-node.done::before{content:'';position:absolute;left:50%;top:50%;",
      "width:122%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;",
      "pointer-events:none;background:radial-gradient(circle,transparent 60%,rgba(255,226,160,.16) 76%,transparent 86%);",
      "animation:asm-done-glow 7s ease-in-out infinite}",
      "@keyframes asm-done-glow{0%,100%{opacity:.55}50%{opacity:.9}}",
      "#astra-starmap .asm-node.locked>img{filter:grayscale(.88) brightness(.30) saturate(.5)}",
      "#astra-starmap .asm-lock{width:20px;height:20px;object-fit:contain;vertical-align:-4px;margin-right:4px;background:none!important}",
      "#astra-starmap .asm-node.locked .asm-t{color:#a99ac9}",
      "#astra-starmap .asm-node.current::before{content:'';position:absolute;left:50%;top:50%;",
      "width:118%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;",
      "pointer-events:none;border:1px solid rgba(240,210,140,.52);",
      "background:radial-gradient(circle,transparent 60%,rgba(255,233,184,.11) 74%,transparent 84%);",
      "animation:asm-breathe 4.8s ease-in-out infinite}",
      "@keyframes asm-breathe{0%,100%{opacity:.34;transform:translate(-50%,-50%) scale(.985)}",
      "50%{opacity:.68;transform:translate(-50%,-50%) scale(1.015)}}",
      /* 目前星球環繞星光：三顆星光緩慢繞行（26s 一圈，transform only） */
      "#astra-starmap .asm-orbit{position:absolute;left:50%;top:50%;width:140%;",
      "aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;z-index:2;",
      "animation:asm-orbit 26s linear infinite;will-change:transform}",
      "#astra-starmap .asm-orbit i{position:absolute;width:5px;height:5px;border-radius:50%;",
      "background:radial-gradient(circle,#fff8e0 0%,rgba(255,220,150,.9) 45%,transparent 72%);",
      "box-shadow:0 0 8px 2px rgba(255,220,150,.55)}",
      "#astra-starmap .asm-orbit i:nth-child(1){left:50%;top:0}",
      "#astra-starmap .asm-orbit i:nth-child(2){left:6%;top:74%;width:4px;height:4px}",
      "#astra-starmap .asm-orbit i:nth-child(3){left:90%;top:70%;width:3.5px;height:3.5px}",
      "@keyframes asm-orbit{from{transform:translate(-50%,-50%) rotate(0deg)}",
      "to{transform:translate(-50%,-50%) rotate(360deg)}}",
      /* 星塵微閃：五點細塵 opacity 緩閃，不位移不快閃 */
      "#astra-starmap .asm-dust{position:absolute;left:50%;top:50%;width:124%;",
      "aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;z-index:2}",
      "#astra-starmap .asm-dust i{position:absolute;width:3px;height:3px;border-radius:50%;",
      "background:#ffeec4;box-shadow:0 0 6px 1px rgba(255,230,170,.6);",
      "animation:asm-twinkle 4.2s ease-in-out infinite}",
      "#astra-starmap .asm-dust i:nth-child(1){left:14%;top:20%}",
      "#astra-starmap .asm-dust i:nth-child(2){left:82%;top:14%;animation-delay:1.1s}",
      "#astra-starmap .asm-dust i:nth-child(3){left:90%;top:58%;animation-delay:2s}",
      "#astra-starmap .asm-dust i:nth-child(4){left:8%;top:66%;animation-delay:.6s}",
      "#astra-starmap .asm-dust i:nth-child(5){left:64%;top:90%;animation-delay:2.7s}",
      "@keyframes asm-twinkle{0%,100%{opacity:.15}50%{opacity:.9}}",
      /* 星軌金粒沿路徑緩流（單一路徑 dashoffset，36s 一循環） */
      "#astra-starmap .asm-flow{animation:asm-flow 36s linear infinite}",
      "@keyframes asm-flow{to{stroke-dashoffset:-261}}",
      /* 選中光圈：點選短暫擴散後留柔和銀紫細環（與進度金環區分） */
      "#astra-starmap .asm-node.sel::after{content:'';position:absolute;left:50%;top:50%;",
      "width:118%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;",
      "pointer-events:none;z-index:2;border:1px solid rgba(205,190,255,.65);",
      "animation:asm-selring 4.8s ease-in-out infinite}",
      "@keyframes asm-selring{0%,100%{opacity:.42;transform:translate(-50%,-50%) scale(.99)}",
      "50%{opacity:.78;transform:translate(-50%,-50%) scale(1.03)}}",
      "#astra-starmap .asm-ripple{position:absolute;left:50%;top:50%;width:112%;",
      "aspect-ratio:1;transform:translate(-50%,-50%) scale(.74);border-radius:50%;",
      "pointer-events:none;z-index:5;border:1.5px solid rgba(255,233,184,.85);",
      "animation:asm-ripple .95s ease-out 1 forwards}",
      "@keyframes asm-ripple{0%{opacity:.8;transform:translate(-50%,-50%) scale(.74)}",
      "100%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}}",
      /* 徽章在目前星球上方（不壓星球本體/章名），140x55 微調尺寸不變 */
      "#astra-starmap .asm-badge{position:absolute;left:50%;bottom:calc(100% + 16px);",
      "width:140px;height:55px;transform:translateX(-50%);pointer-events:none;z-index:4;",
      "animation:asm-badge 2.6s ease-in-out infinite}",
      "#astra-starmap .asm-badge img{display:block;width:140px;height:55px;object-fit:contain}",
      "@keyframes asm-badge{0%,100%{filter:drop-shadow(0 2px 8px rgba(0,0,0,.5));",
      "transform:translateX(-50%) translateY(0)}",
      "50%{filter:drop-shadow(0 2px 10px rgba(232,200,126,.48));",
      "transform:translateX(-50%) translateY(-3px)}}",
      "#astra-starmap .asm-locate{position:absolute;z-index:9;width:104px;",
      "display:flex;flex-direction:column;align-items:center;gap:0;",
      "right:calc(50% - var(--asm-col,390px)/2 + 2px);",
      "bottom:calc(16px + env(safe-area-inset-bottom));padding:0;border:0;background:none;",
      "cursor:pointer;line-height:1;transition:transform .2s;",
      "animation:asm-sync 2.6s ease-in-out infinite}",
      "#astra-starmap .asm-locate img{display:block;width:50px;height:50px;margin-bottom:-7px;pointer-events:none;opacity:.88;filter:brightness(.92)}",
      /* 定位文字框統一新素材包 secondary_detail_blank（原比例 contain，不拉伸） */
      "#astra-starmap .asm-locate .asm-locate-lab{position:relative;isolation:isolate;",
      "display:flex;align-items:center;justify-content:center;",
      "width:98px;height:31px;font-size:10px;letter-spacing:.08em;text-indent:.08em;",
      "color:#f6e3b4;background:none;",
      "border:0;border-radius:0;white-space:nowrap;pointer-events:none;",
      "text-shadow:0 1px 5px rgba(0,0,0,.85),0 0 10px rgba(20,8,48,.8)}",
      /* 定位框底分層透（暗底透、金紋留），文字獨立層不降透明 */
      "#astra-starmap .asm-locate .asm-locate-lab::before{content:'';position:absolute;inset:0;z-index:-1;",
      "background:url(assets/ui-astra/secondary_detail_blank_translucent.png) center/contain no-repeat;pointer-events:none}",
      "#astra-starmap .asm-locate:active{transform:scale(.94)}",
      "#astra-starmap .asm-locate.away{animation:asm-sync-away 2.6s ease-in-out infinite}",
      "@keyframes asm-sync{0%,100%{filter:drop-shadow(0 4px 12px rgba(0,0,0,.55))}",
      "50%{filter:drop-shadow(0 4px 18px rgba(232,200,126,.65))}}",
      "@keyframes asm-sync-away{0%,100%{filter:drop-shadow(0 4px 14px rgba(232,200,126,.45))}",
      "50%{filter:drop-shadow(0 4px 24px rgba(255,233,184,.95))}}",
      /* 資訊框：無框素材、無矩形邊界——半透明深紫雲霧漸層融入星空 */
      "#astra-starmap .asm-sheet{position:absolute;left:50%;z-index:10;box-sizing:border-box;",
      "width:min(calc(var(--asm-col,390px) - 8px),560px);text-align:center;",
      "bottom:calc(78px + env(safe-area-inset-bottom));padding:44px 52px 40px;",
      "background:radial-gradient(ellipse 76% 74% at 50% 52%,rgba(42,24,96,.84) 0%,",
      "rgba(32,17,74,.70) 42%,rgba(24,13,58,.38) 66%,rgba(18,9,44,.14) 84%,rgba(16,7,38,0) 98%);",
      "border:0;border-radius:0;box-shadow:none;",
      "-webkit-mask-image:radial-gradient(ellipse 76% 72% at 50% 50%,#000 42%,rgba(0,0,0,.5) 70%,transparent 98%);",
      "mask-image:radial-gradient(ellipse 76% 72% at 50% 50%,#000 42%,rgba(0,0,0,.5) 70%,transparent 98%);",
      "text-shadow:0 1px 12px rgba(0,0,0,.8);",
      "transform:translate(-50%,140%);opacity:0;pointer-events:none;",
      "transition:transform .45s ease,opacity .35s ease,visibility 0s linear .45s;",
      "visibility:hidden}",
      "#astra-starmap .asm-sheet::before{content:\"\";display:block;width:72px;height:1px;",
      "margin:0 auto 14px;background:linear-gradient(90deg,transparent,rgba(232,200,126,.85),transparent)}",
      "#astra-starmap .asm-sheet.open{transform:translate(-50%,0);opacity:1;",
      "pointer-events:auto;visibility:visible;transition:transform .45s ease,opacity .35s ease}",
      "#astra-starmap .asm-s-k{display:block;color:#e8c87e;letter-spacing:.34em;font-size:10px;text-indent:.34em}",
      "#astra-starmap .asm-s-t{font-size:21px;font-weight:600;letter-spacing:.14em;text-indent:.14em;",
      "margin:8px 0 6px;line-height:1.45;color:#fff}",
      "#astra-starmap .asm-s-p{color:#e6d9f8;font-size:13px;line-height:1.75;margin:0;letter-spacing:.04em}",
      /* D 外框等比縮至 78%（300×72→234×56），紋樣不變形；文字同章節標題字體 */
      "#astra-starmap .asm-s-b{position:relative;z-index:0;margin:12px auto 0;",
      "display:flex;align-items:center;justify-content:center;",
      "width:min(260px,calc(var(--asm-col,390px) - 72px));height:auto;aspect-ratio:650/127;padding:0;",
      "border:0;border-radius:0;box-shadow:none;",
      /* 黑矩形根因是程式疊的深紫 radial 背景（邊緣 alpha 仍高、切齊按鈕盒），
         素材本身透明形狀正常（洋紅底檢查）且內部近不透明可遮後方，故背景全透明 */
      "background:transparent!important;",
      "text-shadow:0 1px 3px rgba(0,0,0,.55);",
      "color:#f6e3b4!important;font-family:inherit;font-weight:500;",
      "font-size:16px;letter-spacing:.08em;text-indent:.08em;cursor:pointer;",
      "transition:filter .2s,transform .2s;animation:asm-btn-breathe 4.8s ease-in-out infinite}",
      "#astra-starmap .asm-s-b::before{opacity:1;background-image:url(assets/ui-astra/primary_default_blank_translucent.png)}",
      "@keyframes asm-btn-breathe{0%,100%{filter:brightness(1)}50%{filter:brightness(1.13)}}",
      "#astra-starmap .asm-s-b:hover{filter:brightness(1.18)}",
      "#astra-starmap .asm-s-b:active{transform:scale(.97)}",
      "#astra-starmap .asm-s-b:disabled{color:#b8a9cc!important;filter:grayscale(.6) brightness(.8);cursor:default;animation:none}",
      "#astra-starmap .asm-s-b:disabled::before{opacity:.55}",
      "@media (min-width:1024px){#astra-starmap .asm-head h1{font-size:30px}",
      "#astra-starmap .asm-head p{font-size:13px}#astra-starmap .asm-s-t{font-size:20px}}",
      "@media (prefers-reduced-motion:reduce){",
      "#astra-starmap .asm-node.current::before,#astra-starmap .asm-badge,",
      "#astra-starmap .asm-locate,#astra-starmap .asm-orbit,#astra-starmap .asm-dust i,",
      "#astra-starmap .asm-flow,#astra-starmap .asm-node.done::before,",
      "#astra-starmap .asm-node.sel::after,#astra-starmap .asm-ripple,\n#astra-starmap .asm-s-b{animation:none}}"
    ].join("");
    document.head.appendChild(style);
    root = document.createElement("div");
    root.id = "astra-starmap";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "星圖");
    root.innerHTML =
      '<div class="asm-scroll"><div class="asm-wrap"><div class="asm-map">' +
      '<svg width="390" height="3850" viewBox="0 0 390 3850"></svg>' +
      "</div></div></div>" +
      "<div class=\"asm-head\"><small>ASTRA:INK · FIRST ORBIT</small><h1>星圖</h1>" +
      "<p>沿著星軌，走向他們的故事</p></div>" +
      '<button type="button" class="asm-back" aria-label="返回">✕</button>' +
      '<button type="button" class="asm-locate" aria-label="返回目前進度">' +
      '<img src="' + A + 'current-progress-icon-transparent.gif" alt="目前進度定位圖示">' +
      '<span class="asm-locate-lab" aria-hidden="true">回到目前進度</span></button>' +
      '<div class="asm-sheet"><small class="asm-s-k"></small>' +
      '<h2 class="asm-s-t"></h2><p class="asm-s-p"></p>' +
      '<button type="button" class="asm-s-b aui-btn aui-primary aui-breathe">繼續閱讀</button></div>';
    document.body.appendChild(root);
    scrollEl = root.querySelector(".asm-scroll");
    wrapEl = root.querySelector(".asm-wrap");
    mapEl = root.querySelector(".asm-map");
    svgEl = root.querySelector("svg");
    sheetEl = root.querySelector(".asm-sheet");
    locateBtn = root.querySelector(".asm-locate");
    root.querySelector(".asm-back").addEventListener("click", close);
    locateBtn.addEventListener("click", locate);
    var tick = false;
    scrollEl.addEventListener("scroll", function () {
      /* 滑動瀏覽其他星球時資訊框自動收起，不遮擋星圖（選中環保留） */
      if (sheetEl.classList.contains("open") &&
          Math.abs(scrollEl.scrollTop - sheetScrollTop) > 28) closeSheet();
      if (tick) return; tick = true;
      requestAnimationFrame(function () { tick = false; updateLocate(); });
    }, {passive: true});
    window.addEventListener("resize", function () {
      if (root.classList.contains("open")) { layout(); updateLocate(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("open")) close();
    }, true);
  }
  function open() {
    build();
    root.classList.add("open");
    root.classList.remove("sheet-open");
    sheetEl.classList.remove("open");
    render();
    var imgs = Array.prototype.slice.call(mapEl.querySelectorAll("img"));
    var ready = Promise.all(imgs.map(function (img) {
      return img.complete ? Promise.resolve()
        : new Promise(function (r) { img.onload = img.onerror = r; });
    }));
    var timeout = new Promise(function (r) { setTimeout(r, 1200); });
    Promise.race([ready, timeout]).then(function () {
      layout();
      locate();
    });
  }
  function close() { if (root) root.classList.remove("open"); }
  window.__astraStarmap = {open: open, close: close,
    get currentId() { return currentId; }};

  /* 入口攔截：window capture 先於既有 document 導航監聽；
     封存入口點擊後的合成點擊放行，維持先前的篇章原行為。 */
  window.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (root && root.contains(t)) return;
    if (t.closest('[data-aef="archive"]')) {
      archiveUntil = Date.now() + 700;
      return;
    }
    if (Date.now() < archiveUntil) return;
    var storyBtn = t.closest('[data-mh="story"]');
    var navBtn = t.closest(
      'nav[aria-label="主要分頁"] .ly-nav button');
    var isStory = !!storyBtn;
    if (!isStory && navBtn) {
      var tx = (navBtn.textContent || "").replace(/\s+/g, "");
      isStory = navBtn.dataset.cat === "home" ||
        tx.indexOf("故事") === 0 ||
        (tx.indexOf("STORY") >= 0 && tx.length <= 12);
    }
    if (!isStory) return;
    e.preventDefault();
    e.stopPropagation();
    try { localStorage.setItem("astra-mainline-pref-v1", "new"); } catch (err) {}
    open();
  }, true);
})();
