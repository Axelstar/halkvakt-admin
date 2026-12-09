// Shared by the social media pages (Halkvakt FÖRSLAG DECISIONS #1082): draws the post images in the browser with the same code
// that draws them for posting (marknadsforing/bildmall.mjs and svep-mall in the public Halkvakt repo), so an edited word or tip
// is seen exactly as it will be posted. raw.githubusercontent.com serves text/plain, so the module is imported from a Blob.
(function () {
  var RAW = "https://raw.githubusercontent.com/Axelstar/halkvakt/";
  // The image code is on main once Halkvakt PR is merged; until then the branch has it.
  var GRENAR = ["main", "claude/social-tips-bildtexter"];
  var modul = null, svepMall = null;

  function hamta(fil) {
    var i = 0;
    function nasta() {
      if (i >= GRENAR.length) return Promise.reject(new Error("finns inte"));
      var gren = GRENAR[i++];
      return fetch(RAW + gren + "/" + fil, { cache: "no-store" }).then(function (r) {
        return r.ok ? r.text().then(function (t) { return { text: t, gren: gren }; }) : nasta();
      }, nasta);
    }
    return nasta();
  }

  /** bildmall.mjs: html(h, T), tipsHtml(t, T), BILDTEXTER, BILDTEXT, bildtexter(), KATEGORIER, TIPS_MAX. */
  function bildmall() {
    return modul || (modul = hamta("marknadsforing/bildmall.mjs").then(function (f) {
      var url = URL.createObjectURL(new Blob([f.text], { type: "text/javascript" }));
      return import(url);
    }));
  }

  /** The swipe template with its data and the words, ready for an iframe's srcdoc. */
  function svepHtml(data) {
    svepMall = svepMall || hamta("marknadsforing/svep-mall/halkvakt-svep.html");
    return svepMall.then(function (f) {
      var bas = '<base href="' + RAW + f.gren + '/marknadsforing/svep-mall/">';
      var init = "<script>window.HALKVAKT_SVEP = " + JSON.stringify(data).replace(/</g, "\\u003c") + ";<\/script>";
      return f.text.replace("<head>", "<head>" + bas).replace("<script>", init + "<script>");
    });
  }

  /** A frame that shows a 1080×1350 page scaled to its width. Returns {el, visa(html)}. */
  function ram() {
    var el = document.createElement("div"); el.className = "bildram";
    var f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts"); f.setAttribute("tabindex", "-1"); f.setAttribute("aria-hidden", "true");
    f.width = 1080; f.height = 1350; el.appendChild(f);
    function skala() { var w = el.clientWidth; if (w) f.style.transform = "scale(" + (w / 1080) + ")"; }
    if (window.ResizeObserver) new ResizeObserver(skala).observe(el); else window.addEventListener("resize", skala);
    setTimeout(skala, 0);
    return { el: el, visa: function (html) { f.srcdoc = html; skala(); } };
  }

  // X for a tip, as posta.mjs textXTips(): the Instagram text whole if it fits, otherwise whole lines and #halkvakt last.
  function textXTips(textIg) {
    var hel = textIg.trim(), langd = function (s) { return Array.from(s).length; };
    if (langd(hel) <= 280) return hel;
    var svans = "\n\n#halkvakt", kropp = [], rader = hel.split("\n");
    for (var i = 0; i < rader.length; i++) {
      if (langd(kropp.concat([rader[i]]).join("\n").trim() + svans) > 280) break;
      kropp.push(rader[i]);
    }
    return kropp.join("\n").trim() + svans;
  }

  function tid(iso, medDag) {
    var o = { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" };
    if (medDag) { o.weekday = "short"; o.day = "numeric"; o.month = "short"; }
    return new Date(iso).toLocaleString("sv-SE", o);
  }

  window.SOCIAL = { RAW: RAW, bildmall: bildmall, svepHtml: svepHtml, ram: ram, textXTips: textXTips, tid: tid };
})();
