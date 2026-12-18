// Shared drawing for the admin pages (Halkvakt DECISIONS #1060, #1065): numbers, rows, the period switch and charts that show
// their numbers (axis values, the latest and highest value, and every day's value on hover or tap).
var HVS = (function () {
  var MAN = ["JAN", "FEB", "MAR", "APR", "MAJ", "JUN", "JUL", "AUG", "SEP", "OKT", "NOV", "DEC"];
  var NS = "http://www.w3.org/2000/svg";
  function tal(n) { return new Intl.NumberFormat("sv-SE").format(Math.round(n || 0)).replace(/ /g, " "); }
  function el(tag, klass, text) { var e = document.createElement(tag); if (klass) e.className = klass; if (text != null) e.textContent = text; return e; }
  function svg(tag, attr) { var e = document.createElementNS(NS, tag); for (var k in attr) e.setAttribute(k, attr[k]); return e; }
  function dag(iso) { var d = new Date(iso + "T12:00:00Z"); return d.getUTCDate() + " " + MAN[d.getUTCMonth()]; }
  function andring(nu, fore) {
    if (!fore) return nu ? ["ny", "lika"] : ["oförändrat", "lika"];
    var p = Math.round(((nu - fore) / fore) * 100);
    return p === 0 ? ["oförändrat", "lika"] : [(p > 0 ? "+" : "−") + Math.abs(p) + " %", p > 0 ? "upp" : "ner"];
  }
  function sedan(iso) {
    if (!iso) return "aldrig";
    var min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    return min < 1 ? "nyss" : min < 60 ? min + " min sedan" : min < 2880 ? Math.round(min / 60) + " h sedan" : Math.round(min / 1440) + " dygn sedan";
  }
  function avrunda(max) {   // a round axis top: 1, 2 or 5 times a power of ten
    if (max <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }

  // Key figures: [{etikett, varde, andring:[text, klass]|null, sub}]
  function nyckeltal(n, rader) {
    n.textContent = "";
    rader.forEach(function (r) {
      var k = el("div", "nyckeltal");
      k.appendChild(el("span", "etikett", r.etikett));
      var st = el("span", "stort", r.varde); if (String(r.varde).length > 9) st.style.fontSize = "24px"; k.appendChild(st);
      var f = el("div"); f.style.cssText = "display:flex;gap:8px;align-items:baseline;flex-wrap:wrap";
      if (r.andring) f.appendChild(el("span", r.andring[1], r.andring[0]));
      if (r.sub) f.appendChild(el("span", "sub", r.sub));
      k.appendChild(f); n.appendChild(k);
    });
  }

  // Rows with a bar: [{namn, antal, sub?}]; max optional.
  function stapelrader(n, rader, opt) {
    opt = opt || {}; n.textContent = "";
    if (!rader.length) { n.appendChild(el("p", "under", opt.tomt || "Inget ännu.")); return; }
    var max = opt.max || Math.max.apply(null, rader.map(function (r) { return r.antal; }).concat([1]));
    rader.forEach(function (r) {
      var rad = el("div", "kvitto");
      var namn = el("span", "namn"); namn.appendChild(document.createTextNode(r.namn));
      if (r.sub) { namn.appendChild(el("br")); namn.appendChild(el("span", "meta", r.sub)); }
      rad.appendChild(namn);
      var st = el("div", "stapel" + (r.gul ? " gul" : "")); var b = el("i"); b.style.width = Math.max(1, Math.round(100 * r.antal / max)) + "%"; st.appendChild(b); rad.appendChild(st);
      var h = el("span", "h", r.text != null ? r.text : tal(r.antal)); h.style.marginLeft = "0"; h.style.minWidth = "56px"; h.style.textAlign = "right"; rad.appendChild(h);
      n.appendChild(rad);
    });
  }

  // Line chart with numbers. dagar: ["2026-11-06", …]; serier: [{namn, varden:[…], farg, streckad?}].
  // opt.staplad: one column per day with the series stacked (first at the bottom), labels on the total.
  // opt.grupp {namn, antal}: the sum of the first antal series, in the tooltip and the legend. opt.decimaler: for small averages.
  // opt.enhet: text after each number (" %"). A null value is a gap in the line.
  function kurva(n, dagar, serier, opt) {
    opt = opt || {}; n.textContent = "";
    var H = opt.hojd || 220, W = 870, L = dagar.length;
    var skriv = function (v) { return v == null ? "–" : (opt.decimaler ? v.toLocaleString("sv-SE", { minimumFractionDigits: opt.decimaler, maximumFractionDigits: opt.decimaler }) : tal(v)) + (opt.enhet || ""); };
    var totalt = dagar.map(function (_, i) { return serier.reduce(function (a, se) { return a + se.varden[i]; }, 0); });
    var gruppen = function (f) { return serier.slice(0, opt.grupp.antal).reduce(function (a, se) { return a + f(se); }, 0); };
    var alla = opt.staplad ? totalt : []; if (!opt.staplad) serier.forEach(function (s) { alla = alla.concat(s.varden); });
    var topp = avrunda(Math.max.apply(null, alla.concat([0])) * 1.05);
    var x = function (i) { return opt.staplad ? (i + 0.5) * W / L : L < 2 ? W / 2 : i * W / (L - 1); }, y = function (v) { return H - (v / topp) * H; };
    var ram = el("div", "kurvram");
    var axel = el("div", "kurvaxel");
    [1, 0.5, 0].forEach(function (f) { var s = el("span", "", opt.enhet || (opt.decimaler && topp * f % 1) ? skriv(topp * f) : tal(topp * f)); s.style.top = (100 * (1 - f)) + "%"; axel.appendChild(s); });
    ram.appendChild(axel);
    var yta = el("div", "kurvyta");
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", role: "img", "aria-label": opt.etikett || "Diagram" });
    [0.25, 0.5, 0.75].forEach(function (f) { s.appendChild(svg("line", { x1: 0, x2: W, y1: H * f, y2: H * f, stroke: "#1E282D" })); });
    s.appendChild(svg("line", { x1: 0, x2: W, y1: H - 0.5, y2: H - 0.5, stroke: "#253036" }));
    if (opt.staplad) dagar.forEach(function (_, i) {
      var bas = 0, bredd = W / L * 0.8;
      serier.forEach(function (se) {
        if (!se.varden[i]) return;
        s.appendChild(svg("rect", { x: x(i) - bredd / 2, y: y(bas + se.varden[i]), width: bredd, height: y(bas) - y(bas + se.varden[i]), fill: se.farg }));
        bas += se.varden[i];
      });
    });
    else serier.forEach(function (se) {
      var p = svg("path", { d: se.varden.map(function (v, i) { return v == null ? "" : (i && se.varden[i - 1] != null ? "L" : "M") + x(i) + "," + y(v); }).join(""), fill: "none", stroke: se.farg,
        "stroke-width": se.streckad ? 2 : 3, "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" });
      if (se.streckad) p.setAttribute("stroke-dasharray", "5 5");
      s.appendChild(p);
    });
    var linje = svg("line", { x1: 0, x2: 0, y1: 0, y2: H, stroke: "#6F7C83", "stroke-dasharray": "2 3", "vector-effect": "non-scaling-stroke", visibility: "hidden" });
    s.appendChild(linje);
    yta.appendChild(s);
    // The latest and the highest value of the first series, written on the chart.
    var forsta = opt.staplad ? { varden: totalt } : serier[0], sista = L - 1;
    while (sista > 0 && forsta.varden[sista] == null) sista--;
    var hogst = forsta.varden.indexOf(Math.max.apply(null, forsta.varden));
    [[sista, "Senast"], [hogst, "Högst"]].forEach(function (m, j) {
      if (m[0] < 0 || forsta.varden[m[0]] == null || (j === 1 && m[0] === sista)) return;
      var e = el("span", "kurvetikett", skriv(forsta.varden[m[0]]));
      e.style.left = (100 * x(m[0]) / W) + "%"; e.style.top = (100 * y(forsta.varden[m[0]]) / H) + "%";
      e.title = m[1] + ", " + dag(dagar[m[0]]);
      yta.appendChild(e);
    });
    var tips = el("div", "kurvtips"); tips.hidden = true; yta.appendChild(tips);
    function visa(ev) {
      var r = yta.getBoundingClientRect(), cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      var i = Math.max(0, Math.min(L - 1, opt.staplad ? Math.floor((cx / r.width) * L) : Math.round((cx / r.width) * (L - 1))));
      linje.setAttribute("x1", x(i)); linje.setAttribute("x2", x(i)); linje.setAttribute("visibility", "visible");
      tips.textContent = "";
      tips.appendChild(el("b", "", dag(dagar[i])));
      if (opt.staplad) tips.appendChild(el("span", "", "Alla: " + tal(totalt[i])));
      if (opt.grupp) tips.appendChild(el("span", "", opt.grupp.namn + ": " + tal(gruppen(function (se) { return se.varden[i]; }))));
      serier.forEach(function (se) {
        var rad = el("span"); var p = el("i", "prick"); p.style.background = se.farg; rad.appendChild(p);
        rad.appendChild(document.createTextNode(" " + se.namn + ": " + skriv(se.varden[i]))); tips.appendChild(rad);
      });
      tips.hidden = false;
      tips.style.left = Math.min(Math.max(cx, 70), r.width - 70) + "px";
    }
    yta.addEventListener("mousemove", visa); yta.addEventListener("touchstart", visa, { passive: true });
    yta.addEventListener("mouseleave", function () { tips.hidden = true; linje.setAttribute("visibility", "hidden"); });
    ram.appendChild(yta);
    n.appendChild(ram);
    var ax = el("div", "kurvdagar");
    var steg = Math.max(1, Math.round((L - 1) / 4));
    for (var i = 0; i < L; i += steg) ax.appendChild(el("span", "", dag(dagar[i])));
    if ((L - 1) % steg >= steg / 2) ax.appendChild(el("span", "", dag(dagar[L - 1])));
    n.appendChild(ax);
    var fk = el("div", "forklaring-rad");
    if (opt.grupp) fk.appendChild(el("b", "", opt.grupp.namn + " · " + tal(gruppen(function (se) { return se.summa; }))));
    serier.forEach(function (se) {
      var r = el("span"); var p = el("i", "prick"); p.style.cssText = "width:16px;height:" + (se.streckad ? "0;border-top:2px dashed " + se.farg + ";border-radius:0" : "3px;background:" + se.farg);
      r.appendChild(p); r.appendChild(document.createTextNode(se.namn + (se.summa != null ? " · " + tal(se.summa) : se.text ? " · " + se.text : ""))); fk.appendChild(r);
    });
    n.appendChild(fk);
  }

  // The period switch: knappar in a .val group with data-dagar; fn(dagar) on change.
  function period(grupp, fn) {
    var knappar = grupp.querySelectorAll("button");
    knappar.forEach(function (b) {
      b.addEventListener("click", function () {
        knappar.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        fn(Number(b.dataset.dagar));
      });
    });
  }
  function fonsterText(d) { return d === 1 ? "I dag jämfört med i går." : "Senaste " + d + " dagarna jämfört med " + d + " dagarna innan."; }

  // The question about the municipality is only in app versions from 0.4.3 (Halkvakt DECISIONS #1033, #1054). Until most drivers run
  // such a version, the shared-municipality numbers come from those few phones, and the page says so.
  var FRAGAR_FRAN = [0, 4, 3];
  function fragar(v) { var p = String(v || "").split(".").map(Number); for (var i = 0; i < 3; i++) { if ((p[i] || 0) !== FRAGAR_FRAN[i]) return (p[i] || 0) > FRAGAR_FRAN[i]; } return true; }
  function andelSomFragar(detaljer) {
    var v = detaljer.versioner || [], tot = 0, ja = 0;
    v.forEach(function (x) { tot += x.vaktdagar; if (fragar(x.version)) ja += x.vaktdagar; });
    return tot ? ja / tot : 0;
  }
  function testnotis(n, enheter, detaljer) {
    var a = andelSomFragar(detaljer);
    if (a >= 0.5) { n.hidden = true; return; }
    n.textContent = "Frågan om kommunen finns bara från appversion 0.4.3, som " + (a < 0.01 && a > 0 ? "under 1" : Math.round(100 * a)) +
      " % av förarna kör än (mest TestFlight och interna testet). Talen här kommer från de telefonerna och växer när versionen går ut i App Store och Play.";
    n.hidden = false;
  }

  return { testnotis: testnotis, andelSomFragar: andelSomFragar, tal: tal, el: el, dag: dag, andring: andring, sedan: sedan, nyckeltal: nyckeltal, stapelrader: stapelrader, kurva: kurva, period: period, fonsterText: fonsterText };
})();
