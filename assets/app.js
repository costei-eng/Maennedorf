(function () {
  "use strict";
  /* Gleiche Datei in Maennedorf/assets und Pontresina-/pontresina/assets – Änderungen in beiden übernehmen. */
  var C = window.SITE_CONFIG || {};
  var I = window.I18N || { ui: {} };
  var $ = function (s) { return document.querySelector(s); };
  var LANGS = ["de", "en", "it", "fr"];
  var LOC = { de: "de-CH", en: "en-GB", it: "it-CH", fr: "fr-CH" };

  /* ---------- Sprache: ?lang= → gespeichert → Browser → Deutsch ---------- */
  var lang = "de";
  try {
    var q = new URLSearchParams(location.search).get("lang");
    var s = null; try { s = localStorage.getItem("site_lang"); } catch (e) {}
    // Browsersprache nur für Menschen, nicht für Suchmaschinen (sonst indexiert Google die deutsche Seite englisch)
    var nav = /bot|crawl|spider|slurp|google|bing/i.test(navigator.userAgent) ? "de" : (navigator.language || "de").slice(0, 2);
    lang = [q, s, nav].filter(function (x) { return LANGS.indexOf(x) >= 0; })[0] || "de";
  } catch (e) {}
  var U = function () { return (I.ui && (I.ui[lang] || I.ui.de)) || {}; };
  var fmt = function (t, o) { return String(t || "").replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); };

  var orig = {};
  document.querySelectorAll("[data-i18n]").forEach(function (el) { orig[el.getAttribute("data-i18n")] = el.innerHTML; });

  function applyLang() {
    var d = I[lang] || {};
    document.documentElement.lang = lang === "de" ? "de-CH" : lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      el.innerHTML = (lang !== "de" && d[k]) ? d[k] : orig[k];
    });
    document.querySelectorAll("#langs button").forEach(function (b) {
      b.classList.toggle("on", b.value === lang); b.setAttribute("aria-pressed", b.value === lang);
    });
    try { localStorage.setItem("site_lang", lang); } catch (e) {}
    try {
      var url = new URL(location.href);
      if (lang === "de") url.searchParams.delete("lang"); else url.searchParams.set("lang", lang);
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {}
    renderGallery(); renderPrices(); renderWochen(); renderCalendar(); renderStand(); renderPlatforms();
  }

  var langBox = $("#langs");
  if (langBox) LANGS.forEach(function (l) {
    var b = document.createElement("button");
    b.type = "button"; b.value = l; b.textContent = l.toUpperCase(); b.lang = l;
    b.addEventListener("click", function () { lang = l; applyLang(); });
    langBox.appendChild(b);
  });

  /* ---------- Galerie ---------- */
  var fotos = C.fotos || [];
  var gallery = $("#gallery");
  var caption = function (f) {
    var t = lang !== "de" && I[lang] && I[lang].fotos && I[lang].fotos[f.datei.split("/").pop()];
    return t || f.text || U().foto || "";
  };
  if (fotos.length) $("#hero").style.backgroundImage =
    "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.6)), url('" + fotos[0].datei + "')";
  function renderGallery() {
    gallery.innerHTML = "";
    fotos.forEach(function (f, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = '<img loading="' + (i < 3 ? "eager" : "lazy") + '" alt="">';
      b.querySelector("img").src = f.datei;
      b.querySelector("img").alt = caption(f);
      b.addEventListener("click", function () { openLightbox(f); });
      gallery.appendChild(b);
    });
  }
  var lb = $("#lightbox");
  function openLightbox(f) {
    lb.querySelector("img").src = f.datei;
    lb.querySelector("img").alt = caption(f);
    lb.querySelector(".lb-caption").textContent = caption(f);
    if (lb.showModal) lb.showModal();
  }
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "IMG") lb.close(); });

  /* ---------- Preise ---------- */
  var P = C.preise;
  function renderPrices() {
    if (!(P && P.hinweise && P.hinweise.length)) {
      document.querySelectorAll('[data-needs="preise"]').forEach(function (el) { el.hidden = true; });
      return;
    }
    var tr = lang !== "de" && I[lang] && I[lang].preise;
    var ul = $("#price-list"); ul.innerHTML = "";
    P.hinweise.forEach(function (t, i) {
      var li = document.createElement("li"); li.textContent = (tr && tr[i]) || t; ul.appendChild(li);
    });
  }

  /* ---------- Direktpreise je freie Woche (nur wenn preise.liste gesetzt, erzeugt von tools/ki_dateien.py) ---------- */
  var wochen = [], alleWochen = false;
  var chf = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "'"); };
  function renderWochen() {
    var box = $("#week-prices"); if (!box) return;
    var heute = iso(new Date()), u = U();
    var w = wochen.filter(function (x) { return x[0] > heute && !busy[x[0]]; });
    box.hidden = !w.length; box.innerHTML = "";
    if (!w.length) return;
    var kurz = function (s, j) { return parse(s).toLocaleDateString(LOC[lang], j ? { day: "numeric", month: "numeric", year: "numeric" } : { day: "numeric", month: "numeric" }); };
    var h = "<table><thead><tr><th>" + u.pw + "</th><th>" + u.p2 + "</th><th>" + u.p3 + "</th></tr></thead><tbody>";
    (alleWochen ? w : w.slice(0, 6)).forEach(function (x) {
      h += "<tr><td><button type='button' data-von='" + x[0] + "' data-bis='" + x[1] + "'>" + kurz(x[0]) + " – " + kurz(x[1], true) +
        "</button></td><td>" + chf(x[2]) + "</td><td>" + chf(x[3]) + "</td></tr>";
    });
    h += "</tbody></table>";
    if (!alleWochen && w.length > 6) h += "<button type='button' class='mehr'>" + u.pmehr + " (" + w.length + ")</button>";
    box.innerHTML = h + "<p class='note'>" + u.ptipp + "</p>";
  }
  if ($("#week-prices")) $("#week-prices").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.className === "mehr") { alleWochen = true; renderWochen(); return; }
    var f = $("#form"); f.von.value = b.getAttribute("data-von"); f.von.dispatchEvent(new Event("change"));
    f.bis.value = b.getAttribute("data-bis"); $("#anfrage").scrollIntoView();
  });
  if (P && P.liste) fetch(P.liste, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : []; })
    .then(function (d) { wochen = d; renderWochen(); }).catch(function () {});

  /* ---------- Belegung ---------- */
  var busy = {};              // "2026-12-24": true  (belegte Nacht)
  var offset = 0, stand = null;
  var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }

  function renderCalendar() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var cal = $("#calendar"); cal.innerHTML = "";
    var n = window.matchMedia("(min-width: 600px)").matches ? 4 : 2;
    var u = U();
    for (var m = 0; m < n; m++) {
      var first = new Date(today.getFullYear(), today.getMonth() + offset + m, 1);
      var box = document.createElement("div"); box.className = "month";
      var h = "<h3>" + u.monate[first.getMonth()] + " " + first.getFullYear() + "</h3><div class='days'>";
      u.wt.forEach(function (w) { h += "<span class='wd'>" + w + "</span>"; });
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
  function renderStand() {
    if (stand) $("#cal-stand").textContent = U().stand + " " + new Date(stand).toLocaleString(LOC[lang],
      { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  $("#cal-prev").addEventListener("click", function () { if (offset > 0) { offset--; renderCalendar(); } });
  $("#cal-next").addEventListener("click", function () { if (offset < 12) { offset++; renderCalendar(); } });

  fetch("belegung.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      stand = data && (data.aktualisiert || data.stand);
      if (!stand) { $("#cal-placeholder").hidden = false; return; }
      // zwei Formate: ["2026-12-01", …] (einzelne Nächte) oder [["von","bis"], …] (Zeiträume)
      (data.belegt || []).forEach(function (r) {
        if (typeof r === "string") { busy[r] = true; return; }
        for (var d = parse(r[0]); d < parse(r[1]); d.setDate(d.getDate() + 1)) busy[iso(d)] = true;
      });
      // Lücken zwischen zwei Buchungen, die kürzer als der Mindestaufenthalt sind, sind nicht buchbar
      var min = (P && P.minNaechte) || 1, gap = [], seen = false;
      for (var g = new Date(), k = 0; k < 450; k++, g.setDate(g.getDate() + 1)) {
        if (busy[iso(g)]) {
          if (seen && gap.length && gap.length < min) gap.forEach(function (x) { busy[x] = true; });
          seen = true; gap = [];
        } else gap.push(iso(g));
      }
    })
    .catch(function () { $("#cal-placeholder").hidden = false; })
    .then(function () { renderCalendar(); renderStand(); renderWochen(); });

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

  /* Vorausgefüllte Reisedaten: ?von=JJJJ-MM-TT&bis=JJJJ-MM-TT&gaeste=N (z. B. von KI-Assistenten, 30.12.2026) */
  try {
    var pq = new URLSearchParams(location.search), pv = pq.get("von"), pb = pq.get("bis"), pg = pq.get("gaeste");
    var tag = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(parse(s)) && iso(parse(s)) === s; };
    if (tag(pv) && pv >= todayIso) {
      form.von.value = pv; form.von.dispatchEvent(new Event("change"));
      if (tag(pb) && pb > pv) form.bis.value = pb;
      window.addEventListener("load", function () { setTimeout(function () { $("#anfrage").scrollIntoView(); }, 300); });
    }
    if ([].some.call(form.gaeste.options, function (o) { return o.value === pg; })) form.gaeste.value = pg;
  } catch (e) {}

  function fehler(t) { msg.textContent = t; msg.className = "form-msg err"; }

  /* Versand: mit Web3Forms (Mailadresse bleibt verborgen), sonst Mailprogramm */
  function senden(subject, body, info) {
    var btn = form.querySelector('button[type="submit"]');
    var mail = form.email ? form.email.value.trim() : "";
    if (C.web3formsKey) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fehler(U().mail);
      if (form.botcheck && form.botcheck.checked) return;
      btn.disabled = true; msg.textContent = U().sending; msg.className = "form-msg";
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ access_key: C.web3formsKey, subject: subject, from_name: "Website " + (C.objektName || ""),
          name: form.name.value.trim(), email: mail, message: body + "\n\nE-Mail: " + mail })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.success) throw new Error("nok");
        msg.textContent = U().ok; msg.className = "form-msg"; form.reset();
        // Bestätigungsseite (nur Daten/Gäste, keine Personendaten in der Adresse)
        try { sessionStorage.setItem("anfrage", JSON.stringify(info || {})); } catch (e) {}
        location.href = "danke.html" + (lang !== "de" ? "?lang=" + lang : "");
      }).catch(function () { fehler(U().fail); })
        .then(function () { btn.disabled = false; });
      return;
    }
    msg.textContent = U().mailto; msg.className = "form-msg";
    location.href = "mailto:" + C.kontaktEmail + "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var u = U();
    if (!form.von.value || !form.bis.value) return fehler(u.dates);
    var nights = Math.round((parse(form.bis.value) - parse(form.von.value)) / 864e5);
    if (P && nights < P.minNaechte) return fehler(fmt(u.min, { n: P.minNaechte }));
    if (P && nights > P.maxNaechte) return fehler(fmt(u.max, { n: P.maxNaechte }));
    if (!form.name.value.trim()) return fehler(u.name);
    for (var d = parse(form.von.value); d < parse(form.bis.value); d.setDate(d.getDate() + 1)) {
      if (busy[iso(d)]) return fehler(fmt(u.busy, { d: d.toLocaleDateString(LOC[lang]) }));
    }
    if (!C.kontaktEmail && !C.web3formsKey) return fehler(u.nokontakt);
    // Mail an Bertram immer auf Deutsch, mit Sprache des Gastes
    var f = function (s) { return parse(s).toLocaleDateString("de-CH"); };
    var objekt = C.objektName || "Ferienwohnung";
    var subject = "Anfrage " + objekt + " " + f(form.von.value) + "–" + f(form.bis.value) +
      (lang !== "de" ? " [" + lang.toUpperCase() + "]" : "");
    var body = "Neue Direktanfrage über die Website\n\nObjekt: " + objekt +
      "\nAnreise: " + f(form.von.value) + "\nAbreise: " + f(form.bis.value) +
      " (" + nights + " Nächte)\nGäste: " + form.gaeste.value +
      (function () { var x = wochen.filter(function (k) { return k[0] === form.von.value && k[1] === form.bis.value; })[0];
        return x ? "\nDirektpreis laut Website: CHF " + chf(+form.gaeste.value > 2 ? x[3] : x[2]) : ""; })() +
      "\nSprache des Gastes: " + lang.toUpperCase() + "\nName: " + form.name.value.trim() + "\n\n" +
      (form.text.value.trim() ? "Nachricht:\n" + form.text.value.trim() + "\n" : "");
    senden(subject, body, { von: form.von.value, bis: form.bis.value, n: nights, g: form.gaeste.value });
  });

  function renderPlatforms() {
    var u = U(), links = "";
    if (C.airbnbUrl) links += '<a href="' + C.airbnbUrl + '" target="_blank" rel="noopener">' + u.airbnb + '</a>';
    if (C.bookingUrl) links += '<a href="' + C.bookingUrl + '" target="_blank" rel="noopener">' + u.booking + '</a>';
    if (C.interhomeUrl) links += '<a href="' + C.interhomeUrl + '" target="_blank" rel="noopener">' + u.interhome + '</a>';
    $("#platforms").innerHTML = links;
  }

  /* ---------- fixer Anfrage-Knopf ---------- */
  var cta = document.createElement("a");
  cta.className = "sticky-cta"; cta.href = "#anfrage";
  document.body.appendChild(cta);
  function ctaText() { cta.textContent = U().cta || "Verfügbarkeit anfragen · Bestpreis direkt"; }
  if ("IntersectionObserver" in window) {
    var vis = { hero: true, anfrage: false };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis[e.target.id] = e.isIntersecting; });
      cta.classList.toggle("on", !vis.hero && !vis.anfrage);
    });
    ["#hero", "#anfrage"].forEach(function (q) { if ($(q)) io.observe($(q)); });
  }
  var _apply = applyLang;
  applyLang = function () { _apply(); ctaText(); };
  document.querySelectorAll("#langs button").forEach(function (b) { b.addEventListener("click", ctaText); });

  applyLang();
})();
