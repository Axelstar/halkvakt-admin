// Shared by the social media pages (Halkvakt DECISIONS #1082): draws the post images in the browser with the same code
// that draws them for posting (marknadsforing/bildmall.mjs and svep-mall in the public Halkvakt repo), so an edited word or tip
// is seen exactly as it will be posted. raw.githubusercontent.com serves text/plain, so the module is imported from a Blob.
(function () {
  var RAW = "https://raw.githubusercontent.com/Axelstar/halkvakt/";
  var GRENAR = ["main"];
  var moduler = {}, svepMall = null, filmMall = null;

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

  function modul(fil) {
    return moduler[fil] || (moduler[fil] = hamta("marknadsforing/" + fil).then(function (f) {
      var url = URL.createObjectURL(new Blob([f.text], { type: "text/javascript" }));
      return import(url);
    }));
  }
  /** bildmall.mjs: html(h, T), tipsHtml(t, T), BILDTEXTER, BILDTEXT, bildtexter(), KATEGORIER, TIPS_MAX, FOTOVARDAR. */
  function bildmall() { return modul("bildmall.mjs"); }
  /** textmallar.mjs: TEXTMALLAR, TEXT, textmallar(), fyll() — the fixed lines of the post texts (DECISIONS #1084). */
  function textmallar() { return modul("textmallar.mjs"); }

  /** filmer.mjs: FILMER, langd(), SLUT — the tips' films of the app's screens (DECISIONS #1087). */
  function filmer() { return modul("filmer.mjs"); }

  /** A tip's film playing on a loop, as tipsfilm.mjs records it: film.html with the film and the product book's screenshots. */
  function filmHtml(film) {
    filmMall = filmMall || hamta("marknadsforing/tipsfilm/film.html");
    return filmMall.then(function (f) {
      var bas = '<base href="' + RAW + f.gren + '/marknadsforing/tipsfilm/">';
      var start = "<script>visa(" + JSON.stringify(film).replace(/</g, "\\u003c") + ", " + JSON.stringify(RAW + f.gren + "/docs/produktbok/") +
        ");Promise.all([...document.images].map(function(i){return i.decode().catch(function(){});})).then(spela);<\/script>";
      return f.text.replace("<head>", "<head>" + bas).replace("</body>", start + "</body>");
    });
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
  /** The same for a 1080×1920 film, with controls under it (Malin 9/12): play and pause, the time, a slider and back to the
   *  start, steered through messages to film.html's spela(). */
  function filmRam(omslagTid) {
    var r = ram(), f = r.el.querySelector("iframe"); r.el.classList.add("film"); f.height = 1920;
    var hel = document.createElement("div"), k = document.createElement("div"); k.className = "filmkontroll";
    var spela = document.createElement("button"), start = document.createElement("button"), reg = document.createElement("input"), tidT = document.createElement("span");
    spela.type = start.type = "button"; spela.className = start.className = "liten";
    spela.textContent = "Pausa"; start.textContent = "Till start"; reg.type = "range"; reg.min = 0; reg.step = 0.05; reg.value = 0;
    reg.setAttribute("aria-label", "Var i filmen"); tidT.className = "meta";
    // The frame Instagram and Facebook show in the feed (filmer.mjs omslagTid).
    var omslag = document.createElement("button"); omslag.type = "button"; omslag.className = "liten"; omslag.textContent = "Omslaget i flödet";
    omslag.addEventListener("click", function () { skicka({ typ: "paus" }); skicka({ typ: "till", t: omslagTid || 0 }); });
    k.appendChild(spela); k.appendChild(start); k.appendChild(omslag); k.appendChild(reg); k.appendChild(tidT);
    hel.appendChild(r.el); hel.appendChild(k);
    var paus = false, drar = false, delar = null, del = -1, nyaDelar = null;
    function skicka(d) { if (f.contentWindow) f.contentWindow.postMessage(d, "*"); }
    function sek(x) { return x.toFixed(1).replace(".", ","); }
    window.addEventListener("message", function (e) {
      if (e.source !== f.contentWindow || !e.data || e.data.typ !== "tid") return;
      reg.max = e.data.langd; if (!drar) reg.value = e.data.t;
      // A carousel (Halkvakt DECISIONS #1130): one part plays on a loop, as its slide does when the viewer has swiped to it.
      if (e.data.delar && !delar) { delar = e.data.delar; if (nyaDelar) nyaDelar(delar.length); }
      if (del >= 0 && delar && !paus && (e.data.t >= delar[del][1] || e.data.t < delar[del][0] - 0.1)) skicka({ typ: "till", t: delar[del][0] });
      paus = e.data.paus; spela.textContent = paus ? "Spela" : "Pausa";
      tidT.textContent = sek(e.data.t) + " / " + sek(e.data.langd) + " s";
    });
    spela.addEventListener("click", function () { skicka({ typ: paus ? "spela" : "paus" }); });
    start.addEventListener("click", function () { skicka({ typ: "paus" }); skicka({ typ: "till", t: del >= 0 && delar ? delar[del][0] : 0 }); });
    reg.addEventListener("input", function () { drar = true; skicka({ typ: "paus" }); skicka({ typ: "till", t: Number(reg.value) }); });
    reg.addEventListener("change", function () { drar = false; });
    return { el: hel, visa: r.visa,
      /** Show only part i of the film (a carousel), or the whole film with -1. */
      del: function (i) { del = i; if (i >= 0 && delar) { skicka({ typ: "till", t: delar[i][0] }); skicka({ typ: "spela" }); } },
      /** Called with the number of parts once the film has said them. */
      delarna: function (fn) { nyaDelar = fn; if (delar) fn(delar.length); } };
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

  // The photo bank's themes (Halkvakt sql/175, DECISIONS #1088), in the order the pages show them.
  var TEMAN = { vintervag: "Vinterväg", natt: "Natt och mörker", bro: "Broar", vilt: "Vilt", frost: "Frost och is", dack: "Däck",
    appen: "Appen och telefonen", familj: "Familj och vänner" };
  /** The photo a theme gives next: the active one used longest ago, or never (as posta.mjs picks it). */
  function nastaBild(bilder, tema) {
    return bilder.filter(function (b) { return b.tema === tema && b.aktiv; }).sort(function (a, b) {
      if (!a.senast_anvand !== !b.senast_anvand) return a.senast_anvand ? 1 : -1;
      return a.senast_anvand && a.senast_anvand !== b.senast_anvand ? (a.senast_anvand < b.senast_anvand ? -1 : 1) : a.id - b.id;
    })[0] || null;
  }

  function tid(iso, medDag) {
    var o = { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" };
    if (medDag) { o.weekday = "short"; o.day = "numeric"; o.month = "short"; }
    return new Date(iso).toLocaleString("sv-SE", o);
  }

  window.SOCIAL = { TEMAN: TEMAN, nastaBild: nastaBild, RAW: RAW, bildmall: bildmall, textmallar: textmallar, filmer: filmer, filmHtml: filmHtml, filmRam: filmRam, svepHtml: svepHtml, ram: ram, textXTips: textXTips, tid: tid };
})();
