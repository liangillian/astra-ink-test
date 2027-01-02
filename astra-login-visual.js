/* ASTRA:INK 登入主視覺（ar 三介面之一，2027-01-01 定案整合）
   星軌開場（既有載入）後停留登入主視覺：四人團體舞台圖全幅、
   標語、FIRST ORBIT 序章、黑銀長鈕「登入並進入星軌」、
   次要「使用其他帳號登入」、頁腳公司全稱；無貨幣無選單。
   只改呈現：進入沿用既有主畫面流程，其他帳號開既有設定/帳號入口。
   每個分頁 session 顯示一次。 */
(function () {
  "use strict";
  if (window.__astraLoginVisual) return;
  window.__astraLoginVisual = "20270101az";
  try { if (sessionStorage.getItem("astra-login-visual-seen")) return; } catch (e) {}

  var css = [
    "#astra-login-visual{position:fixed;inset:0;z-index:2147481500;background:#07060d;color:#f2ecdf;overflow:hidden;opacity:0;transition:opacity .35s ease}",
    "#astra-login-visual.show{opacity:1}",
    "#astra-login-visual img.alsv-bg{position:absolute;inset:0;width:100%;height:100%;width:100%!important;height:100%!important;object-fit:cover!important;object-position:50% 22%;background:none!important}",
    "#astra-login-visual .alsv-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,4,12,.34),transparent 34%,transparent 54%,rgba(5,4,12,.86) 88%)}",
    ".alsv-copy{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 54px);text-align:center;padding:0 28px}",
    ".alsv-kicker{letter-spacing:.5em;text-indent:.5em;font-size:11px;color:#e6d3a3;text-shadow:0 1px 10px #000}",
    ".alsv-slogan{font-family:Georgia,'Songti TC',serif;font-size:23px;font-weight:500;letter-spacing:.06em;white-space:nowrap;margin:14px 0 8px;text-shadow:0 3px 24px #000}",
    ".alsv-sub{font-size:13.5px;letter-spacing:.2em;color:#efe8d8;text-shadow:0 2px 12px #000;margin-bottom:30px}",
    ".alsv-enter{display:block;margin:0 auto;width:min(300px,78vw);height:56px;border:0;background:url(assets/ui-frame/ui-btn-long.webp) center/100% 100% no-repeat;color:#f6e3b4;font:inherit;font-size:15px;letter-spacing:.34em;text-indent:.34em;cursor:pointer}",
    ".alsv-alt{display:block;margin:16px auto 0;background:none;border:0;color:rgba(242,236,223,.78);font:inherit;font-size:12.5px;letter-spacing:.24em;cursor:pointer;text-shadow:0 1px 8px #000}",
    ".alsv-foot{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);text-align:center;font-size:9.5px;letter-spacing:.34em;color:rgba(242,236,223,.62)}",
    "@media (min-width:1024px){#astra-login-visual img.alsv-bg{object-position:50% 30%}.alsv-slogan{font-size:34px}}"
  ].join("\n");

  function show() {
    if (document.getElementById("astra-login-visual")) return;
    var style = document.createElement("style"); style.textContent = css;
    document.head.appendChild(style);
    var el = document.createElement("section");
    el.id = "astra-login-visual"; el.setAttribute("aria-label", "登入");
    el.innerHTML =
      '<img class="alsv-bg" src="assets/promo/astra-stage.jpg" alt="陸燼、白予澈、夏曜安、沈律衡在星空舞台上">' +
      '<div class="alsv-shade"></div>' +
      '<div class="alsv-copy"><div class="alsv-kicker">FIRST ORBIT · 序章</div>' +
      '<div class="alsv-slogan">以星為墨，寫下我們的軌跡。</div>' +
      '<div class="alsv-sub">觀眾席的位置，永遠留給你</div>' +
      '<button type="button" class="alsv-enter">登入並進入星軌</button>' +
      '<button type="button" class="alsv-alt">使用其他帳號登入</button></div>' +
      '<div class="alsv-foot">星蝕方舟娛樂 · ECLIPSE ARC ENTERTAINMENT</div>';
    document.body.appendChild(el);
    requestAnimationFrame(function(){ el.classList.add("show"); });
    function close(after) {
      try { sessionStorage.setItem("astra-login-visual-seen", "1"); } catch (e) {}
      el.style.opacity = "0";
      window.setTimeout(function(){ el.remove(); if (after) after(); }, 300);
    }
    el.querySelector(".alsv-enter").addEventListener("click", function(){ close(); });
    el.querySelector(".alsv-alt").addEventListener("click", function(){
      close(function(){
        var home = document.getElementById("astra-main-home");
        var btn = home && home.querySelector('[data-mh="settings"]');
        if (btn) btn.click();
      });
    });
  }
  /* 等既有星軌開場/載入結束、主畫面出現後再停留登入頁 */
  var tries = 0;
  var iv = window.setInterval(function(){
    tries++;
    var home = document.getElementById("astra-main-home");
    var loading = document.getElementById("astra-loading-orbit");
    var loadingDone = !loading || loading.classList.contains("done") ||
      loading.getBoundingClientRect().height === 0;
    if ((home && home.classList.contains("open") && loadingDone && tries > 2) || tries > 60) {
      window.clearInterval(iv); show();
    }
  }, 200);
})();
