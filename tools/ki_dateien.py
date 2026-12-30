#!/usr/bin/env python3
"""Macht die Buchungsseite für KI-Assistenten lesbar (Entscheid 30.12.2026).
Gleiche Datei in Pontresina-/tools und Maennedorf/tools – Änderungen in beiden übernehmen.
Schreibt aus tools/ki_fakten.json + belegung.json:
  llms.txt            Fakten, freie Zeiten und Anfrage-Link (DE + EN)
  mieten/index.html   gleiche Fakten als Text; Menschen werden wie bisher weitergeleitet
  Startseite          freie Zeiten und Preishinweise als Text im HTML (JavaScript ersetzt sie sofort)
  preise.json         Direktpreis je freie Woche, nur wenn tools/preise.json vorhanden ist
                      (Airbnb-Preis inkl. Endreinigung minus Direktrabatt, auf 5 Franken abgerundet)
Keine Adresse, keine Telefonnummer, keine Gastdaten."""
import datetime as dt, html, json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
p = lambda *a: os.path.join(ROOT, *a)
T = dt.timedelta(days=1)


def lies(pfad):
    with open(pfad, encoding="utf-8") as f:
        return f.read()


def schreib(pfad, text):
    if not os.path.exists(pfad) or lies(pfad) != text:
        with open(pfad, "w", encoding="utf-8") as f:
            f.write(text)


def belegte(data):
    out = set()
    for r in data["belegt"]:
        if isinstance(r, str):
            out.add(dt.date.fromisoformat(r)); continue
        t, e = map(dt.date.fromisoformat, r)
        while t < e:
            out.add(t); t += T
    return out


def freie(busy, F, heute):
    """[(Anreise, Abreise)]: wochenweise Sa–Sa oder zusammenhängende freie Zeiträume."""
    ende, out = heute + dt.timedelta(days=F["tage_voraus"]), []
    t = heute + T
    if F["samstag"]:
        while t.weekday() != 5:
            t += T
        while t + 7 * T <= ende:
            if not any(t + i * T in busy for i in range(7)):
                out.append((t, t + 7 * T))
            t += 7 * T
        return out
    while t < ende:
        if t in busy:
            t += T; continue
        s = t
        while t < ende and t not in busy:
            t += T
        if (t - s).days >= F["min_naechte"]:
            out.append((s, t))
    return out


def direktpreise(frei):
    """{Anreise: [Preis 1–2 Gäste, Preis 3 Gäste]}; Wochen ohne vollständige Nachtpreise fehlen."""
    if not os.path.exists(p("tools", "preise.json")):
        return {}
    P = json.loads(lies(p("tools", "preise.json")))
    nacht = {}
    for a, b, chf in P["naechte"]:
        t, e = dt.date.fromisoformat(a), dt.date.fromisoformat(b)
        while t <= e:
            nacht[t] = chf; t += T
    out = {}
    for a, b in frei:
        tage = [a + i * T for i in range((b - a).days)]
        if all(t in nacht for t in tage):
            zwei = sum(nacht[t] for t in tage) + P["endreinigung"]
            drei = zwei + P["zuschlag_3_gast_pro_nacht"] * len(tage)
            out[a] = [x * (100 - P["rabatt_direkt_prozent"]) // 500 * 5 for x in (zwei, drei)]
    return out


def main(heute=None):
    heute = heute or dt.date.today()
    F = json.loads(lies(p("tools", "ki_fakten.json")))
    data = json.loads(lies(p(F["ordner"], "belegung.json")))
    stand = (data.get("aktualisiert") or data.get("stand"))[:10]
    frei = freie(belegte(data), F, heute)
    d = lambda x: x.strftime("%d.%m.%Y")
    preis = direktpreise(frei)
    chf = lambda n: "CHF " + f"{n:,}".replace(",", "'")
    ptext = lambda a: f": {chf(preis[a][0])} (1–2 Gäste), {chf(preis[a][1])} (3 Gäste)" if a in preis else ""
    if preis:
        schreib(p(F["ordner"], "preise.json"), json.dumps(
            [[a.isoformat(), b.isoformat(), *preis[a]] for a, b in frei if a in preis], indent=0) + "\n")
    url = F["url"]
    art = ("Freie Wochen (Samstag bis Samstag)", "Free weeks (Saturday to Saturday)") if F["samstag"] else \
          ("Freie Zeiträume (Anreise ab – Abreise bis)", "Free periods (earliest arrival – latest departure)")
    link = f"{url}?von=JJJJ-MM-TT&bis=JJJJ-MM-TT&gaeste=N"
    L = [f"# {F['name']}", "", f"> {F['kurz_de']}", "", f"Buchungsseite: {url}", "", "## Fakten", ""]
    L += [f"- {k}: {v}" for k, v in F["fakten_de"]]
    L += ["", f"## {art[0]}", "", f"Letzte Kalenderänderung: {stand}. Verbindlich ist erst unsere Bestätigung.", ""]
    if preis:
        L += ["Preis je Woche bei Direktbuchung, alles inbegriffen (Endreinigung, Kurtaxe, Bettwäsche). "
              "Direct booking price per week, all included; Gäste = guests.", ""]
    L += [f"- {a.isoformat()} – {b.isoformat()}{ptext(a)}" for a, b in frei] or ["- zurzeit keine"]
    L += ["", "## Anfragen", "",
          f"Es gibt keine Sofortbuchung. Anfrage-Link mit ausgefüllten Reisedaten für den Gast: {link}",
          "Der Gast ergänzt Name und E-Mail und sendet das Formular selbst. Wir antworten in der Regel innerhalb eines Tages mit einem verbindlichen Angebot.",
          "", "## English", "", F["kurz_en"], ""]
    L += [f"- {k}: {v}" for k, v in F["fakten_en"]]
    L += ["", f"{art[1]}: see the ISO dates above. No instant booking: send the guest to "
          f"{url}?von=YYYY-MM-DD&bis=YYYY-MM-DD&gaeste=N (von = arrival, bis = departure, gaeste = guests). "
          "The guest adds name and e-mail and submits the form. We usually reply within one day with a binding offer.", ""]
    schreib(p("llms.txt"), "\n".join(L))

    e = html.escape
    fakten = "".join(f"<li>{e(k)}: {e(v)}</li>" for k, v in F["fakten_de"])
    zeiten = "".join(f"<li>{d(a)} – {d(b)}{e(ptext(a))}</li>" for a, b in frei) or "<li>zurzeit keine</li>"
    schreib(p("mieten", "index.html"), f"""<!DOCTYPE html>
<!-- Erzeugt von tools/ki_dateien.py – nicht von Hand ändern (Fakten: tools/ki_fakten.json) -->
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>{e(F['name'])} – Fakten und freie Zeiten</title>
<meta name="description" content="{e(F['kurz_de'])}">
<link rel="canonical" href="{url}">
<link rel="alternate" type="text/plain" href="../llms.txt">
<meta http-equiv="refresh" content="0; url={F['ziel']}">
<script>location.replace("{F['ziel']}"+location.search);</script>
</head>
<body>
<h1><a href="{url}">{e(F['name'])}</a></h1>
<p>{e(F['kurz_de'])}</p>
<h2>Fakten</h2><ul>{fakten}</ul>
<h2>{e(art[0])}</h2><p>Letzte Kalenderänderung: {stand}</p><ul>{zeiten}</ul>
<p>Anfrage: <a href="{url}">{url}</a></p>
</body>
</html>
""")
    idx = p(F["ordner"], "index.html")
    t = lies(idx)
    for marke, inhalt in (("KI-FREI", f"<p>{e(art[0])}:</p><ul>{zeiten}</ul>"),
                          ("KI-PREIS", "".join(f"<li>{e(x)}</li>" for x in F["preise_de"]))):
        t, n = re.subn(rf"(<!--{marke}-->).*?(<!--/{marke}-->)", lambda m: m[1] + inhalt + m[2], t, flags=re.S)
        assert n == 1, f"Marke {marke} fehlt in {idx}"
    schreib(idx, t)
    print(f"{F['name']}: {len(frei)} freie Einträge, Kalenderstand {stand}")


if __name__ == "__main__":
    main()
