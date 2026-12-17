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

  /** A film or a swipe post finished on the canvas (Halkvakt DECISIONS #1148): the recorded file, or its pictures two seconds each. It
   *  answers the same messages as film.html's spela(). The file comes from raw.githubusercontent.com without its type, hence the blob. */
  function fardigHtml(film) {
    var bas = RAW + "main/marknadsforing/", data = JSON.stringify({ fil: film.fil ? bas + "tipsfilm/" + film.fil : null,
      bilder: (film.bilder || []).map(function (b) { return bas + "foton/" + b; }) }).replace(/</g, "\\u003c");
    return '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#080B0D;width:1080px;height:1920px;display:grid;place-items:center;overflow:hidden}' +
      "video,img{display:block;width:1080px}img{display:none}</style></head><body><script>(" + function (d) {
        var v = null, bild = [], t = 0, paus = false, forra = 0, sagt = 0;
        if (d.fil) {
          v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; document.body.appendChild(v);
          fetch(d.fil).then(function (r) { return r.blob(); }).then(function (b) {
            v.src = URL.createObjectURL(new Blob([b], { type: "video/mp4" })); if (!paus) v.play();
          });
        } else bild = d.bilder.map(function (u) { var i = document.createElement("img"); i.src = u; document.body.appendChild(i); return i; });
        function langd() { return v ? v.duration || 0 : bild.length * 2; }
        window.addEventListener("message", function (e) {
          var m = e.data || {};
          if (m.typ === "paus") { paus = true; if (v) v.pause(); }
          if (m.typ === "spela") { paus = false; if (v) v.play(); }
          if (m.typ === "till") { t = Math.min(Math.max(+m.t || 0, 0), Math.max(0, langd() - 0.05)); if (v) v.currentTime = t; }
        });
        requestAnimationFrame(function steg(nu) {
          if (v) t = v.currentTime; else { if (forra && !paus) t = (t + (nu - forra) / 1000) % langd(); bild.forEach(function (i, n) { i.style.display = n === Math.floor(t / 2) ? "block" : "none"; }); }
          forra = nu;
          if (nu - sagt > 80) { sagt = nu; parent.postMessage({ typ: "tid", t: t, langd: langd(), paus: paus }, "*"); }
          requestAnimationFrame(steg);
        });
      } + ")(" + data + ");<\/script></body></html>";
  }

  /** The SMHI warning's reel (Halkvakt DECISIONS #1147) with example warnings: the area is the counties' outlines, the times invented. */
  var smhiData = null;
  function smhiExempel(T) {
    smhiData = smhiData || Promise.all([modul("smhifilm.mjs"), hamta("marknadsforing/svep-mall/lanskonturer.json").then(function (f) { return JSON.parse(f.text); })]);
    return smhiData.then(function (d) {
      var geo = { type: "MultiPolygon", coordinates: ["13", "14"].reduce(function (a, k) { return a.concat(d[1][k].map(function (r) { return [r]; })); }, []) };
      return d[0].smhiHtml([{ event: "Ishalka", niva: "Gul", omrade: "Halland och Västra Götaland", start: "2026-12-14T23:00:00Z", slut: "2026-12-15T09:00:00Z", geo: geo }], d[1], T, true);
    });
  }

  /** A tip's film playing on a loop, as tipsfilm.mjs records it: film.html with the film and the product book's screenshots. */
  function filmHtml(film) {
    if (film.fil || film.bilder) return Promise.resolve(fardigHtml(film));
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

  /** One example of each image in the swipe post (Halkvakt DECISIONS #1142): svepExempel("lan", T) is the page to show. */
  var svepEx = null;
  function svepExempel(bild, T) {
    svepEx = svepEx || hamta("marknadsforing/svep-mall/exempel.json").then(function (f) { return JSON.parse(f.text); });
    return svepEx.then(function (ex) { return svepHtml(Object.assign({}, ex[bild], { texter: T })); });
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
    var paus = false, drar = false;
    function skicka(d) { if (f.contentWindow) f.contentWindow.postMessage(d, "*"); }
    function sek(x) { return x.toFixed(1).replace(".", ","); }
    window.addEventListener("message", function (e) {
      if (e.source !== f.contentWindow || !e.data || e.data.typ !== "tid") return;
      reg.max = e.data.langd; if (!drar) reg.value = e.data.t;
      paus = e.data.paus; spela.textContent = paus ? "Spela" : "Pausa";
      tidT.textContent = sek(e.data.t) + " / " + sek(e.data.langd) + " s";
    });
    spela.addEventListener("click", function () { skicka({ typ: paus ? "spela" : "paus" }); });
    start.addEventListener("click", function () { skicka({ typ: "paus" }); skicka({ typ: "till", t: 0 }); });
    reg.addEventListener("input", function () { drar = true; skicka({ typ: "paus" }); skicka({ typ: "till", t: Number(reg.value) }); });
    reg.addEventListener("change", function () { drar = false; });
    return { el: hel, visa: r.visa };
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

  window.SOCIAL = { TEMAN: TEMAN, nastaBild: nastaBild, RAW: RAW, bildmall: bildmall, textmallar: textmallar, filmer: filmer, filmHtml: filmHtml, filmRam: filmRam, svepHtml: svepHtml, svepExempel: svepExempel, smhiExempel: smhiExempel, ram: ram, textXTips: textXTips, tid: tid };
})();
