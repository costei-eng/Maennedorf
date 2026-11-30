(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var MONATE = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];

  /* ---------- Galerie ---------- */
  var fotos = C.fotos || [];
  var gallery = $("#gallery");
  if (fotos.length) {
    $("#hero").style.backgroundImage =
      "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.6)), url('" + fotos[0].datei + "')";
    fotos.forEach(function (f, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = '<img loading="' + (i < 3 ? "eager" : "lazy") + '" alt="">';
      b.querySelector("img").src = f.datei;
      b.querySelector("img").alt = f.text || "Foto Studio";
      b.addEventListener("click", function () { openLightbox(f); });
      gallery.appendChild(b);
    });
  } else {
    ["Titelbild", "Wohn-Schlafzimmer", "Bad", "Garten / Seesicht", "Eingang / Parkplatz"].forEach(function (t) {
      var d = document.createElement("div");
      d.className = "ph";
      d.textContent = "PLATZHALTER – Foto folgt: " + t;
      gallery.appendChild(d);
    });
  }
  var lb = $("#lightbox");
  function openLightbox(f) {
    lb.querySelector("img").src = f.datei;
    lb.querySelector("img").alt = f.text || "";
    lb.querySelector(".lb-caption").textContent = f.text || "";
    if (lb.showModal) lb.showModal();
  }
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "IMG") lb.close(); });

  /* ---------- Preise ---------- */
  var P = C.preise;
  if (P && P.hinweise && P.hinweise.length) {
    var ul = $("#price-list");
    P.hinweise.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  } else {
    document.querySelectorAll('[data-needs="preise"]').forEach(function (el) { el.hidden = true; });
  }

  /* ---------- Belegung ---------- */
  var busy = {};              // "2026-12-24": true  (belegte Nacht)
  var offset = 0;             // Monatsverschiebung
  var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }

  function renderCalendar() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var cal = $("#calendar"); cal.innerHTML = "";
    var n = window.matchMedia("(min-width: 600px)").matches ? 4 : 2;
    for (var m = 0; m < n; m++) {
      var first = new Date(today.getFullYear(), today.getMonth() + offset + m, 1);
      var box = document.createElement("div"); box.className = "month";
      var h = "<h3>" + MONATE[first.getMonth()] + " " + first.getFullYear() + "</h3><div class='days'>";
      ["Mo","Di","Mi","Do","Fr","Sa","So"].forEach(function (w) { h += "<span class='wd'>" + w + "</span>"; });
      var lead = (first.getDay() + 6) % 7;
      for (var i = 0; i < lead; i++) h += "<span></span>";
      var days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (var d = 1; d <= days; d++) {
        var dt = new Date(first.getFullYear(), first.getMonth(), d);
        var cls = "d";
        if (dt < today) cls += " past"; else if (busy[iso(dt)]) cls += " busy";
        if (+dt === +today) cls += " today";
        h += "<span class='" + cls + "'>" + d + "</span>";
      }
      box.innerHTML = h + "</div>";
      cal.appendChild(box);
    }
    $("#cal-prev").disabled = offset <= 0;
  }
  $("#cal-prev").addEventListener("click", function () { if (offset > 0) { offset--; renderCalendar(); } });
  $("#cal-next").addEventListener("click", function () { if (offset < 12) { offset++; renderCalendar(); } });

  fetch("belegung.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!data || !data.aktualisiert) { $("#cal-placeholder").hidden = false; return; }
      (data.belegt || []).forEach(function (r) {
        for (var d = parse(r[0]); d < parse(r[1]); d.setDate(d.getDate() + 1)) busy[iso(d)] = true;
      });
      $("#cal-stand").textContent = "Stand " + new Date(data.aktualisiert).toLocaleString("de-CH",
        { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    })
    .catch(function () { $("#cal-placeholder").hidden = false; })
    .then(renderCalendar);

  /* ---------- Anfrage ---------- */
  var form = $("#form"), msg = $("#form-msg");
  var todayIso = iso(new Date());
  form.von.min = todayIso; form.bis.min = todayIso;
  form.von.addEventListener("change", function () {
    if (form.von.value) {
      var d = parse(form.von.value); d.setDate(d.getDate() + ((P && P.minNaechte) || 1));
      form.bis.min = iso(d);
      if (!form.bis.value || form.bis.value < form.bis.min) form.bis.value = iso(d);
    }
  });

  function fehler(t) { msg.textContent = t; msg.className = "form-msg err"; }

  /* Versand: mit Web3Forms (Mailadresse bleibt verborgen), sonst Mailprogramm */
  function senden(subject, body) {
    var btn = form.querySelector('button[type="submit"]');
    var mail = form.email ? form.email.value.trim() : "";
    if (C.web3formsKey) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { msg.textContent = "Bitte eine gültige E-Mail-Adresse angeben."; msg.className = "form-msg err"; return; }
      if (form.botcheck && form.botcheck.checked) return;
      btn.disabled = true; msg.textContent = "Wird gesendet …"; msg.className = "form-msg";
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ access_key: C.web3formsKey, subject: subject, from_name: "Website " + (C.objektName || ""),
          name: form.name.value.trim(), email: mail, message: body + "\n\nE-Mail: " + mail })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.success) throw new Error("nok");
        msg.textContent = "Vielen Dank! Ihre Anfrage ist angekommen. Wir antworten Ihnen per E-Mail.";
        msg.className = "form-msg"; form.reset();
      }).catch(function () {
        msg.textContent = "Senden hat leider nicht geklappt. Bitte versuchen Sie es später nochmals.";
        msg.className = "form-msg err";
      }).then(function () { btn.disabled = false; });
      return;
    }
    msg.textContent = "Ihr E-Mail-Programm öffnet sich mit der fertigen Anfrage.";
    msg.className = "form-msg";
    location.href = "mailto:" + C.kontaktEmail + "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.von.value || !form.bis.value) return fehler("Bitte An- und Abreise wählen.");
    var nights = Math.round((parse(form.bis.value) - parse(form.von.value)) / 864e5);
    if (P && nights < P.minNaechte) return fehler("Mindestaufenthalt " + P.minNaechte + " Nächte.");
    if (P && nights > P.maxNaechte) return fehler("Für mehr als " + P.maxNaechte + " Nächte bitte direkt anfragen.");
    if (!form.name.value.trim()) return fehler("Bitte Ihren Namen angeben.");
    for (var d = parse(form.von.value); d < parse(form.bis.value); d.setDate(d.getDate() + 1)) {
      if (busy[iso(d)]) return fehler("Im gewählten Zeitraum ist das Studio leider schon belegt (" +
        d.toLocaleDateString("de-CH") + ").");
    }
    if (!C.kontaktEmail && !C.web3formsKey) return fehler("Kontaktadresse folgt in Kürze – bitte bis dahin über Airbnb anfragen.");
    var f = function (s) { return parse(s).toLocaleDateString("de-CH"); };
    var subject = "Anfrage Gartenstudio Männedorf " + f(form.von.value) + "–" + f(form.bis.value);
    var body = "Guten Tag\n\nIch interessiere mich für das Gartenstudio:\n" +
      "Anreise: " + f(form.von.value) + "\nAbreise: " + f(form.bis.value) +
      " (" + nights + " Nächte)\nGäste: " + form.gaeste.value + "\n\n" +
      (form.text.value.trim() ? form.text.value.trim() + "\n\n" : "") +
      "Freundliche Grüsse\n" + form.name.value.trim();
    senden(subject, body);
  });

  var pl = $("#platforms"), links = "";
  if (C.airbnbUrl) links += '<a href="' + C.airbnbUrl + '" target="_blank" rel="noopener">Auf Airbnb buchen</a>';
  if (C.bookingUrl) links += '<a href="' + C.bookingUrl + '" target="_blank" rel="noopener">Auf Booking.com buchen</a>';
  pl.innerHTML = links;
})();
