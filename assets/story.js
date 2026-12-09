// Sant eller falskt as two Instagram stories (Halkvakt sql/175, DECISIONS #1088): the question, posted with Instagram's poll sticker
// on top, and the answer. Drawn on a canvas so that admin can hand over the images as files: Instagram's API cannot put a poll on a
// story, so a person posts them from the phone. 1080 × 1920, the story format. The poll sticker goes in the empty space at the bottom.
(function () {
  var W = 1080, H = 1920;
  var MARK = new Path2D("M55.196 6 L96.196 77 A6 6 0 0 1 91 86 L9 86 A6 6 0 0 1 3.804 77 L44.804 6 A6 6 0 0 1 55.196 6 Z M46.4 32 L53.6 32 L52 58 L48 58 Z M45.6 68 A4.4 4.4 0 1 0 54.4 68 A4.4 4.4 0 1 0 45.6 68 Z");
  var SANS = '"Instrument Sans","Helvetica Neue",Arial,sans-serif', MONO = '"IBM Plex Mono",ui-monospace,Menlo,monospace';

  function rader(ctx, text, max) {
    var ord = String(text).split(/\s+/), ut = [], rad = "";
    ord.forEach(function (o) { var p = rad ? rad + " " + o : o; if (ctx.measureText(p).width > max && rad) { ut.push(rad); rad = o; } else rad = p; });
    if (rad) ut.push(rad);
    return ut;
  }
  // Writes wrapped text from y and returns the y under it.
  function skriv(ctx, text, x, y, max, storlek, hojd) {
    var r = rader(ctx, text, max);
    r.forEach(function (t, i) { ctx.fillText(t, x, y + i * storlek * hojd); });
    return y + r.length * storlek * hojd;
  }
  function marke(ctx, x, y, w, farg) {
    ctx.save(); ctx.translate(x, y); ctx.scale(w / 94, w / 94); ctx.translate(-3, -3); ctx.fillStyle = farg; ctx.fill(MARK, "evenodd"); ctx.restore();
  }
  function bild(url) {
    return new Promise(function (ok) {
      if (!url) return ok(null);
      var i = new Image(); i.crossOrigin = "anonymous";
      i.onload = function () { ok(i); }; i.onerror = function () { ok(null); };
      i.src = url.replace(/([?&])h=\d+/, "$1h=1920").replace(/([?&])w=\d+/, "$1w=1080");
    });
  }

  /** Draws the question ("fraga") or the answer ("svar") for s on the canvas. foto is the photo's address or null. */
  function rita(canvas, s, sida, foto) {
    canvas.width = W; canvas.height = H;
    return Promise.all([document.fonts.load("600 80px " + SANS), document.fonts.load("600 40px " + MONO), bild(foto)]).then(function (r) {
      var img = r[2], ctx = canvas.getContext("2d");
      ctx.fillStyle = "#080B0D"; ctx.fillRect(0, 0, W, H);
      if (img) {
        var k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
        ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "rgba(8,11,13,.72)"); g.addColorStop(0.45, "rgba(8,11,13,.82)"); g.addColorStop(1, "rgba(8,11,13,.92)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = "#FFC94A"; ctx.fillRect(W - 28, 0, 28, H);
      ctx.textBaseline = "top"; ctx.textAlign = "left";
      marke(ctx, 80, 150, 54, "#FFC94A");
      ctx.font = "600 32px " + MONO; ctx.fillStyle = "#E9EFF2"; ctx.letterSpacing = "5px"; ctx.fillText("HALKVAKT", 152, 160);
      var x = 80, max = W - 200;
      if (sida === "fraga") {
        ctx.font = "600 46px " + MONO; ctx.fillStyle = "#FFC94A"; ctx.letterSpacing = "6px"; ctx.fillText("SANT ELLER FALSKT?", x, 420);
        ctx.letterSpacing = "0px"; ctx.font = "600 88px " + SANS; ctx.fillStyle = "#E9EFF2";
        skriv(ctx, s.pastaende, x, 520, max, 88, 1.12);
        ctx.font = "500 30px " + MONO; ctx.fillStyle = "#A9B5BB"; ctx.letterSpacing = "3px";
        ctx.fillText("SVARET KOMMER I NÄSTA STORY", x, 1760);
      } else {
        ctx.font = "600 190px " + SANS; ctx.fillStyle = s.sant ? "#1FB25A" : "#FF8A7A"; ctx.letterSpacing = "0px";
        ctx.fillText(s.sant ? "SANT" : "FALSKT", x - 8, 380);
        ctx.font = "500 44px " + SANS; ctx.fillStyle = "#A9B5BB";
        var y = skriv(ctx, "”" + s.pastaende + "”", x, 620, max, 44, 1.25);
        ctx.font = "600 62px " + SANS; ctx.fillStyle = "#E9EFF2";
        y = skriv(ctx, s.forklaring, x, y + 60, max, 62, 1.2);
        ctx.font = "500 30px " + MONO; ctx.fillStyle = "#FFC94A"; ctx.letterSpacing = "3px";
        ctx.fillText("KÄLLA: " + String(s.kalla).toUpperCase(), x, y + 50);
        ctx.letterSpacing = "0px"; ctx.font = "500 40px " + SANS; ctx.fillStyle = "#E9EFF2";
        skriv(ctx, "Halkvakt varnar för halka, vilt och olyckor med rösten när du kör. Gratis för iPhone och Android.", x, 1580, max, 40, 1.3);
        ctx.font = "500 30px " + MONO; ctx.fillStyle = "#A9B5BB"; ctx.letterSpacing = "3px"; ctx.fillText("HALKVAKT.SE", x, 1790);
      }
      ctx.letterSpacing = "0px";
      return { foto: img ? foto : null };
    });
  }

  /** Saves the canvas as a PNG file. */
  function ladda(canvas, namn) {
    canvas.toBlob(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = namn; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }, "image/png");
  }

  window.STORY = { rita: rita, ladda: ladda };
})();
