// Sign-in and the shared menu for admin.halkvakt.se.
// The key below is Supabase's publishable key. It is meant to be public: it only lets the browser ask Supabase Auth to
// sign in. Everything else goes through the edge function `admin`, which checks the signed-in user's rights on every call.
(function () {
  var SB = "https://xmpfztykhyvhmrzsnjrc.supabase.co";
  var NYCKEL = "sb_publishable_FGhyCVl0gSpMh21o1BJGMg_bqxvCs1k";
  var API = SB + "/functions/v1/admin";
  var LAGER = "hv-admin";
  var MENY = [["statistik", "Statistik"], ["olyckor", "Olyckor"], ["social", "Sociala medier"], ["mallar", "Mallar och rutiner"], ["projekt", "Bygget"], ["prioriteringar", "Projektkartan"], ["utbyggnad", "Förslag utbyggnad"], ["anvandare", "Användare"], ["claude", "Claude"]];
  // The sidebar groups the pages by job (Halkvakt DECISIONS #1060, #1065): [href, label, menu choice, icon]. A page shows when the
  // user has its menu choice; "" is the overview, which every signed-in user sees.
  var GRUPPER = [
    ["LÄGET", [["./", "Översikt", "", "grid"], ["motorn", "Motorn", "statistik", "cpu"], ["varningar", "Varningar", "statistik", "tri"], ["olyckor", "Olyckor", "olyckor", "olycka"]]],
    ["FÖRARE", [["forare", "Förare och kommuner", "statistik", "pin"], ["samtycken", "Samtycken", "statistik", "check"], ["appversioner", "Appversioner", "statistik", "phone"], ["app", "App", "statistik", "chart"]]],
    ["UTSKICK", [["notiser", "Notiser", "statistik", "bell"], ["erbjudanden", "Erbjudanden", "statistik", "tag"], ["social", "Halkvakt live", "social", "chat"]]],
    ["TILLVÄXT", [["statistik?vy=sajten", "Webb och sök", "statistik", "globe"], ["statistik?vy=annonser", "Annonser", "statistik", "chart"], ["statistik?vy=tidningar", "Tidningar", "statistik", "news"]]],
    ["TEAMET", [["prioriteringar", "Projektkartan", "prioriteringar", "board"], ["projekt", "Bygget", "projekt", "map"], ["mallar", "Mallar och rutiner", "mallar", "file"], ["utbyggnad", "Förslag utbyggnad", "utbyggnad", "plus"], ["releaser", "Releaser", "prioriteringar", "rocket"]]],
    ["KONTO", [["anvandare", "Användare", "anvandare", "users"], ["claude", "Claude", "claude", "spark"]]]
  ];
  var IKON = {
    grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z", cpu: "M6 6h12v12H6zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4",
    tri: "M12 3L22 20H2zM12 10v4M12 17h.01", olycka: "M5 17h14l-2-6H7zM7 11l2-5h6l2 5M7 20v-3M17 20v-3",
    pin: "M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5",
    check: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10M9 12l2 2 4-4", phone: "M7 2h10v20H7zM11 18h2",
    bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4", tag: "M20 12l-8 8-9-9V3h8zM7.5 7.5h.01",
    chat: "M21 12a8 8 0 0 1-12 7l-6 2 2-6a8 8 0 1 1 16-3", globe: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
    chart: "M3 3v18h18M7 15l4-4 3 3 6-6", news: "M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3",
    board: "M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v6h-4z", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
    file: "M14 2H6v20h12V6zM14 2v4h4M8 13h8M8 17h8", plus: "M12 3v18M3 12h18",
    rocket: "M9 15l-3-3c1-5 5-9 12-10c-1 7-5 11-10 12zM6 12l-3 1 2-4h4M12 18l-1 3 4-2v-4M15 9h.01M5 19c0-2 1-3 2-3s2 1 2 2-1 2-4 1",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M22 21v-2a4 4 0 0 0-3-3.9", spark: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
  };
  // The page we are on, as a menu href: "statistik?vy=annonser", "motorn", "./".
  function harSida() {
    var namn = location.pathname.replace(/^.*\//, "").replace(/\.html$/, "") || "./";
    if (namn === "index") namn = "./";
    var vy = new URLSearchParams(location.search).get("vy");
    return vy ? namn + "?vy=" + vy : namn;
  }

  // Menu choices every signed-in user gets. They only show pages that are already public elsewhere, or (claude) only the
  // user's own connections, so the API has no data to guard.
  var OPPNA = ["projekt", "claude"];
  function far(jag, val) { return OPPNA.indexOf(val) >= 0 || jag.menyval.indexOf(val) >= 0; }

  function las() { try { return JSON.parse(localStorage.getItem(LAGER) || "null"); } catch (e) { return null; } }
  function spara(s) { try { if (s) localStorage.setItem(LAGER, JSON.stringify(s)); else localStorage.removeItem(LAGER); } catch (e) {} }
  function nu() { return Math.floor(Date.now() / 1000); }

  function auth(grant, kropp) {
    return fetch(SB + "/auth/v1/token?grant_type=" + grant, {
      method: "POST", headers: { apikey: NYCKEL, "Content-Type": "application/json" }, body: JSON.stringify(kropp)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.access_token) { var e = new Error("inloggning"); e.status = r.status; throw e; }
        var s = { at: d.access_token, rt: d.refresh_token, ut: nu() + (d.expires_in || 3600) };
        spara(s); return s;
      });
    });
  }

  // One refresh at a time: a refresh token can only be used once.
  var pagar = null;
  function nyckel() {
    var s = las();
    if (!s) return Promise.resolve("");
    if (s.ut - 60 > nu()) return Promise.resolve(s.at);
    if (!pagar) {
      pagar = auth("refresh_token", { refresh_token: s.rt })
        .then(function (n) { return n.at; }, function (e) { if (e.status && e.status < 500) spara(null); return ""; })
        .then(function (t) { pagar = null; return t; });
    }
    return pagar;
  }

  function tillInloggning() { location.replace("./"); }

  // api("statistik", {fran: …}) reads; api("anvandare", null, {gor: …}) writes.
  function api(del, fraga, kropp) {
    return nyckel().then(function (t) {
      if (!t) { tillInloggning(); throw new Error("inte inloggad"); }
      var u = API, o = { headers: { Authorization: "Bearer " + t }, cache: "no-store" };
      if (kropp) {
        kropp.del = del; o.method = "POST"; o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(kropp);
      } else {
        var q = ["del=" + encodeURIComponent(del)];
        for (var k in (fraga || {})) q.push(k + "=" + encodeURIComponent(fraga[k]));
        u += "?" + q.join("&");
      }
      return fetch(u, o);
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401) { spara(null); tillInloggning(); }
        if (!r.ok) { var e = new Error(d.fel || "fel"); e.status = r.status; throw e; }
        return d;
      });
    });
  }

  function ikon(d) {
    var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); svg.appendChild(p);
    return svg;
  }
  function ritaMeny(jag) {
    var n = document.getElementById("hv-meny");
    if (!n) return;
    document.body.classList.add("med-meny");
    n.textContent = "";
    var topp = document.createElement("a"); topp.href = "./"; topp.className = "logga";
    // The mark: the triangle with its "!" cut out, as the brand guide asks.
    var ns = "http://www.w3.org/2000/svg", tri = document.createElementNS(ns, "svg");
    tri.setAttribute("viewBox", "0 0 24 24"); tri.setAttribute("class", "tri"); tri.setAttribute("aria-hidden", "true");
    [["path", { d: "M12 3L22 20.5H2Z", "class": "m" }], ["rect", { x: 10.7, y: 8.6, width: 2.6, height: 6.6, rx: 1.3, "class": "u" }], ["circle", { cx: 12, cy: 17.6, r: 1.5, "class": "u" }]]
      .forEach(function (f) { var e = document.createElementNS(ns, f[0]); for (var k in f[1]) e.setAttribute(k, f[1][k]); tri.appendChild(e); });
    var ord = document.createElement("b"); ord.textContent = "HALKVAKT";
    var ad = document.createElement("span"); ad.textContent = "ADMIN";
    topp.appendChild(tri); topp.appendChild(ord); topp.appendChild(ad); n.appendChild(topp);
    var har = harSida();
    GRUPPER.forEach(function (g) {
      var val = g[1].filter(function (v) { return v[2] === "" || far(jag, v[2]); });
      if (!val.length) return;
      var grupp = document.createElement("div"); grupp.className = "grupp";
      var h = document.createElement("span"); h.className = "grupprubrik"; h.textContent = g[0]; grupp.appendChild(h);
      val.forEach(function (v) {
        var a = document.createElement("a"); a.href = v[0];
        a.appendChild(ikon(IKON[v[3]])); a.appendChild(document.createTextNode(v[1]));
        if (v[0] === har) a.setAttribute("aria-current", "page");
        grupp.appendChild(a);
      });
      n.appendChild(grupp);
    });
    var v = document.createElement("span"); v.className = "vem";
    var e = document.createElement("span"); e.className = "meta"; e.textContent = jag.epost;
    var b = document.createElement("button"); b.type = "button"; b.textContent = "Logga ut";
    b.addEventListener("click", function () { spara(null); tillInloggning(); });
    v.appendChild(e); v.appendChild(b); n.appendChild(v);
  }

  // Every page except the start page calls HV.sida("its menu choice", fn). fn runs only if the user has that choice.
  function sida(namn, fn) {
    api("jag").then(function (jag) {
      ritaMeny(jag);
      // Our own visits to halkvakt.se are not counted (Halkvakt DECISIONS #1174): halkvakt.se/oss.html, loaded hidden, marks this
      // browser's visits there today as ours, earlier ones too. Nothing is stored in the browser.
      if (!document.getElementById("hv-oss")) {
        var oss = document.createElement("iframe");
        oss.id = "hv-oss"; oss.hidden = true; oss.src = "https://halkvakt.se/oss.html";
        document.body.appendChild(oss);
      }
      var inne = document.getElementById("hv-innehall"), nej = document.getElementById("hv-nej");
      if (namn && !far(jag, namn)) { if (nej) nej.hidden = false; return; }
      if (inne) inne.hidden = false;
      if (fn) fn(jag);
    }).catch(function () {});
  }

  window.HV = {
    MENY: MENY, API: API, far: far, nyckel: nyckel,
    inloggad: function () { return !!las(); },
    loggaIn: function (epost, losen) { return auth("password", { email: epost, password: losen }); },
    start: function (kod, epost, losen) {
      return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ del: "start", kod: kod, epost: epost, losen: losen }) })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.fel || "fel"); return d; }); });
    },
    api: api, sida: sida
  };
})();
