#!/usr/bin/env python3
"""Liest die iCal-Exporte (Airbnb, Booking.com) und schreibt belegung.json und belegung.ics.

belegung.ics ist ein Kalender-Abo für Samira: jede Buchung als Termin «Gartenstudio belegt»
und am Reinigungstag (Morgen nach Abreise, nie Sonntag) ein Termin «Reinigung Gartenstudio».

Nur belegte Zeiträume werden gespeichert – keine Gastnamen, keine Buchungsdetails.
iCal-Links kommen aus Umgebungsvariablen (GitHub-Secrets ICAL_AIRBNB, ICAL_BOOKING),
weil sie einen geheimen Schlüssel enthalten. Ohne Links passiert nichts.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.parse
import urllib.request

OUT = os.path.join(os.path.dirname(__file__), "..", "belegung.json")
OUT_ICS = os.path.join(os.path.dirname(__file__), "..", "belegung.ics")
OUT_PUFFER = os.path.join(os.path.dirname(__file__), "..", "privat.ics")  # wird von Booking und Airbnb importiert


def read_source(src):
    if src.startswith("http"):
        req = urllib.request.Request(src, headers={"User-Agent": "Mozilla/5.0 (belegung-sync)", "Accept": "text/calendar,*/*"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read().decode("utf-8", "replace")
    with open(src, encoding="utf-8") as f:  # lokale Datei (Test)
        return f.read()


def parse_date(value):
    m = re.match(r"(\d{4})(\d{2})(\d{2})", value)
    return dt.date(int(m[1]), int(m[2]), int(m[3])) if m else None


def events(text):
    text = re.sub(r"\r?\n[ \t]", "", text)  # gefaltete Zeilen zusammenfügen
    for block in re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", text, re.S):
        start = end = None
        summary = ""
        for line in block.splitlines():
            key, _, val = line.partition(":")
            if key.startswith("DTSTART"):
                start = parse_date(val)
            elif key.startswith("DTEND"):
                end = parse_date(val)
            elif key.startswith("SUMMARY"):
                summary = val.strip()
        if start:
            yield start, end or start + dt.timedelta(days=1), summary  # DTEND = Abreisetag (exklusiv)


def merge(ranges):
    out = []
    for s, e in sorted(ranges):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out


def is_stay(start, end, today, summary=""):
    """Alle Belegungen zählen (auch private und manuell gesperrte Buchungen).
    Ausgenommen: der automatische Sperrtag am Ende des Airbnb-Buchungsfensters (ca. 1 Jahr voraus)
    und sehr lange Sperren (> 60 Nächte). Echte Airbnb-Buchungen («Reserved») zählen in jeder Länge
    (01.01.2027: Langzeitbuchung 31.01.–31.05. fehlte sonst in Reinigung und Meldung)."""
    lang_ok = summary.strip().lower().startswith("reserved")
    return (start - today).days < 330 and ((end - start).days <= 60 or lang_ok)


def reinigungstag(abreise):
    """Reinigung am Morgen nach der Abreise, nie an einem Sonntag (dann Montag)."""
    tag = abreise + dt.timedelta(days=1)
    if tag.weekday() == 6:
        tag += dt.timedelta(days=1)
    return tag


def reinigung_samira(abreise):
    """Reinigungstermin für Samira: am Abreisetag; Abreise Sa/So -> Montag."""
    while abreise.weekday() >= 5:
        abreise += dt.timedelta(days=1)
    return abreise


WT = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]


def wa_link(text):
    return "https://wa.me/?text=" + urllib.parse.quote(text)


def write_ics(stays):
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    d = lambda x: x.strftime("%Y%m%d")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gartenstudio Maennedorf//Belegung//DE",
             "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Gartenstudio Männedorf",
             "X-WR-TIMEZONE:Europe/Zurich", "REFRESH-INTERVAL;VALUE=DURATION:PT3H", "X-PUBLISHED-TTL:PT3H"]
    for s, e in stays:
        lines += ["BEGIN:VEVENT", f"UID:belegt-{d(s)}-{d(e)}@gartenstudio", f"DTSTAMP:{now}",
                  f"DTSTART;VALUE=DATE:{d(s)}", f"DTEND;VALUE=DATE:{d(e)}",
                  "SUMMARY:Gartenstudio belegt", "TRANSP:TRANSPARENT", "END:VEVENT",
                  "BEGIN:VEVENT", f"UID:reinigung-{d(e)}@gartenstudio", f"DTSTAMP:{now}",
                  f"DTSTART;VALUE=DATE:{d(reinigungstag(e))}", f"DTEND;VALUE=DATE:{d(reinigungstag(e) + dt.timedelta(days=1))}",
                  "SUMMARY:Reinigung Gartenstudio",
                  "END:VEVENT"]
    lines.append("END:VCALENDAR")
    with open(OUT_ICS, "w", encoding="utf-8", newline="") as f:
        f.write("\r\n".join(lines) + "\r\n")


def alte_puffer():
    """Startdaten der zuletzt veröffentlichten Reinigungstage (aus privat.ics)."""
    try:
        with open(OUT_PUFFER, encoding="utf-8") as f:
            txt = f.read()
        naechte = set()
        for a, b in re.findall(r"DTSTART;VALUE=DATE:(\d{8}).*?DTEND;VALUE=DATE:(\d{8})", txt, re.S):
            t = parse_date(a)
            while t < parse_date(b):
                naechte.add(t)
                t += dt.timedelta(days=1)
        return naechte
    except OSError:
        return set()


def bereinigen(ranges, alt):
    """Verlässliche Aufenthalte bestimmen:
    - eigene Reinigungstage am Ende eines Eintrags abschneiden (falls eine Plattform sie
      mit der Buchung zusammenfasst) – verhindert, dass Puffer weiterwandern;
    - Airbnb-Handsperren («Not available») nur, wenn sie keine echte Buchung überlappen,
      weil Airbnb nebeneinanderliegende Sperren zu einem Block verbindet."""
    out = []
    for s, e, summ in ranges:
        while (e - dt.timedelta(days=1)) in alt and e - dt.timedelta(days=1) > s:
            e -= dt.timedelta(days=1)
        alle = {s + dt.timedelta(days=i) for i in range((e - s).days)}
        if not alle <= alt:  # reiner, zurückimportierter Reinigungsblock ist keine Buchung
            out.append((s, e, summ))
    sicher = [r for r in out if "not available" not in r[2].lower() or "airbnb" not in r[2].lower()]
    # Airbnb-Handsperren lösen keine Reinigung/Nachricht aus: Airbnb verbindet nebeneinander
    # liegende Sperren (inkl. von Hand gesperrter Reinigungstage) zu einem Block, daraus lassen
    # sich Abreisetage nicht sicher ablesen. Sie bleiben aber in belegung.json (Verfügbarkeit).
    return sicher


def puffertage(ranges, today):
    """Nach jedem Aufenthalt (mind. 2 Nächte) die Nacht ab dem Abreisetag sperren, damit die
    Reinigung Zeit hat. Eintägige Sperren erzeugen keinen Puffer – so kann ein importierter
    Puffertag nie einen weiteren Puffer auslösen (Mindestaufenthalt ist 2 Nächte)."""
    return sorted({(r[1], reinigungstag(r[1])) for r in ranges
                   if (r[1] - r[0]).days >= 2 and r[1] >= today and is_stay(r[0], r[1], today, *r[2:3])})


def write_puffer(puffer):
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    d = lambda x: x.strftime("%Y%m%d")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gartenstudio Maennedorf//Reinigungstage//DE",
             "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Gartenstudio Reinigungstage"]
    for s, e in puffer:
        lines += ["BEGIN:VEVENT", f"UID:reinigungstag-{d(s)}@gartenstudio", f"DTSTAMP:{now}",
                  f"DTSTART;VALUE=DATE:{d(s)}", f"DTEND;VALUE=DATE:{d(e)}",
                  "SUMMARY:Reinigungstag (gesperrt)", "END:VEVENT"]
    lines.append("END:VCALENDAR")
    with open(OUT_PUFFER, "w", encoding="utf-8", newline="") as f:
        f.write("\r\n".join(lines) + "\r\n")


OUT_AUF = os.path.join(os.path.dirname(__file__), "..", "aufenthalte.json")
SEITE = "https://maennedorf.aava.ch/reinigung.html"


def melden(titel, text, klick=SEITE):
    thema = os.environ.get("NTFY_TOPIC", "").strip()
    if not thema:
        return
    req = urllib.request.Request(f"https://ntfy.sh/{thema}", data=text.encode("utf-8"), method="POST",
                                 headers={"Title": titel, "Click": klick, "Tags": "broom"})
    try:
        urllib.request.urlopen(req, timeout=20)
    except Exception as exc:
        print(f"Push nicht gesendet ({type(exc).__name__})")


def melden_samira(titel, text):
    """Meldung direkt aufs Handy von Samira (Secret NTFY_TOPIC_SAMIRA). True = angenommen.
    Ohne Kanal oder bei einem Fehler False, dann bekommt Bertram wie bisher den WhatsApp-Text."""
    thema = os.environ.get("NTFY_TOPIC_SAMIRA", "").strip()
    if not thema:
        return False
    daten = {"topic": thema, "title": titel, "message": text, "tags": ["broom"]}
    req = urllib.request.Request("https://ntfy.sh/", data=json.dumps(daten).encode("utf-8"), method="POST",
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as antwort:
            antwort.read()
        print("Meldung an Samira gesendet")
        return True
    except Exception as exc:  # Kanalname nie ausgeben
        print(f"Meldung an Samira NICHT gesendet ({type(exc).__name__} {getattr(exc, 'code', '')})")
        return False


def claude_starten(anlass, an, ab):
    """Startet den Claude-Auftrag «Buchungen Männedorf» (Journal, Kalender). Nur Anlass und Daten, keine Namen.
    True = gestartet. Ohne Schlüssel (Secret CLAUDE_TOKEN) passiert nichts."""
    token, url = os.environ.get("CLAUDE_TOKEN", "").strip(), os.environ.get("CLAUDE_URL", "").strip()
    if not token or not url:
        print(f"Claude nicht gestartet ({anlass}): kein Schlüssel hinterlegt")
        return False
    text = f"ANLASS={anlass} OBJEKT=Maennedorf ANREISE={an} ABREISE={ab}"
    req = urllib.request.Request(url, method="POST", data=json.dumps({"text": text}).encode("utf-8"),
                                 headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json",
                                          "anthropic-version": "2023-06-01",
                                          "anthropic-beta": "experimental-cc-routine-2026-04-01"})
    try:
        with urllib.request.urlopen(req, timeout=30) as antwort:
            antwort.read()
        print(f"Claude gestartet: {text}")
        return True
    except Exception as exc:  # Token und Adresse nie ausgeben
        print(f"Claude NICHT gestartet ({anlass}): {type(exc).__name__} {getattr(exc, 'code', '')}")
        melden("Maennedorf: Claude-Start fehlgeschlagen",
               f"{anlass} {an} bis {ab}. Bitte in Claude «Buchungen Männedorf prüfen» schreiben.")
        return False


def anreisen_starten(neu, alte, today):
    """Am Vortag der Anreise Check-in und Gastdaten übernehmen (Anreiseinfos gehen 2 Tage vorher raus).
    Feld «anreise» = schon gestartet. Scheitert der Start, versucht es der nächste Lauf bis zum Anreisetag."""
    for a in neu:
        fertig = (alte.get((a["an"], a["ab"])) or {}).get("anreise")
        tage = (dt.date.fromisoformat(a["an"]) - today).days
        if fertig or (tage in (0, 1) and claude_starten("anreise", a["an"], a["ab"])):
            a["anreise"] = True


def write_aufenthalte(stays, puffer, today):
    """aufenthalte.json für reinigung.html (WhatsApp an Samira) + Push bei neu/storniert.
    Nur Daten, keine Namen. Erster Lauf = Ausgangslage ohne Meldung."""
    try:
        with open(OUT_AUF, encoding="utf-8") as f:
            alt = json.load(f)
    except (OSError, ValueError):
        alt = None
    jetzt = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    alte = {(a["an"], a["ab"]): a for a in (alt or {}).get("aufenthalte", [])}
    neu = []
    for s, e in stays:
        if (e - s).days < 2:  # Einzelsperren (privat) brauchen keine Reinigung
            continue
        # Laufender Aufenthalt: Portale kürzen den Beginn täglich (vergangene Nächte fallen weg).
        # Gleiche Abreise und früherer Beginn bekannt -> ursprüngliches Anreisedatum behalten, keine Meldung.
        if s <= today:
            frueher = [an for an, ab in alte if ab == e.isoformat() and an < s.isoformat()]
            if frueher:
                s = dt.date.fromisoformat(min(frueher))
        k = (s.isoformat(), e.isoformat())
        neu.append({"an": k[0], "ab": k[1], "reinigung": reinigung_samira(e).isoformat(),
                    "neu_seit": alte[k]["neu_seit"] if k in alte else (jetzt if alt else None)})
    keys = {(a["an"], a["ab"]) for a in neu}
    grenze = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=14)).strftime("%Y-%m-%dT%H:%MZ")
    storno = [{"an": a["an"], "ab": a["ab"], "seit": jetzt} for k, a in alte.items()
              if k not in keys and dt.date.fromisoformat(a["an"]) > today]
    storno += [a for a in (alt or {}).get("storniert", []) if (a["an"], a["ab"]) not in keys and a["seit"] >= grenze]
    storno = list({(a["an"], a["ab"]): a for a in storno}.values())
    if alt is not None:
        anreisen_starten(neu, alte, today)
    if alt and alt.get("aufenthalte") == neu and alt.get("storniert") == storno:
        return
    with open(OUT_AUF, "w", encoding="utf-8") as f:
        json.dump({"stand": jetzt, "aufenthalte": neu, "storniert": storno}, f, ensure_ascii=False, indent=1)
    if alt is None:
        return
    d = lambda x: dt.date.fromisoformat(x).strftime("%d.%m.")
    dy = lambda x: dt.date.fromisoformat(x).strftime("%d.%m.%Y")
    tag = lambda x: f"{WT[dt.date.fromisoformat(x).weekday()]}, {dy(x)}"
    # Viele Änderungen auf einmal sehen nach Kalender-Umstellung aus: Claude dann nicht starten
    aenderungen = [k for k in keys if k not in alte] + [a for a in storno if (a["an"], a["ab"]) in alte]
    claude = len(aenderungen) <= 2
    if not claude:
        print("Claude nicht gestartet: viele Kalenderänderungen auf einmal")
    for a in neu:
        if (a["an"], a["ab"]) not in alte:
            if claude and a["an"] >= today.isoformat():
                claude_starten("neu", a["an"], a["ab"])
            text = f"Buchung Gartenstudio: {d(a['an'])}-{dy(a['ab'])}\nBitte um Reinigung am {tag(a['reinigung'])}"
            if melden_samira("Neue Buchung Gartenstudio", text):
                melden("Neue Buchung Maennedorf - Samira ist informiert", text)
            else:
                melden("Neue Buchung Maennedorf - an Samira weiterleiten", text, wa_link(text))
    for a in storno:
        if (a["an"], a["ab"]) in alte:
            if claude:
                claude_starten("storno", a["an"], a["ab"])
            r = reinigung_samira(dt.date.fromisoformat(a["ab"])).isoformat()
            text = f"Storno Gartenstudio: {d(a['an'])}-{dy(a['ab'])}\nDie Reinigung am {tag(r)} entfällt"
            if melden_samira("Storno Gartenstudio", text):
                melden("Storno Maennedorf - Samira ist informiert", text)
            else:
                melden("Storno Maennedorf - an Samira weiterleiten", text, wa_link(text))


def main(sources):
    today = dt.date.today()
    ranges, ok = [], 0
    for name, src in sources:
        try:
            neu = [r for r in events(read_source(src)) if r[1] > today]  # (start, ende, summary)
            if os.environ.get("DIAGNOSE"):
                for r in neu:
                    print(f"  {name}: {r[0]} – {r[1]} {r[2][:30]}")
            ranges += neu
            ok += 1
        except Exception as exc:  # eine Quelle defekt -> übrige trotzdem nutzen
            code = getattr(exc, "code", "")
            print(f"Warnung: Quelle {name} nicht lesbar ({type(exc).__name__} {code})", file=sys.stderr)
    if not ok:
        sys.exit("Keine Kalenderquelle lesbar – belegung.json bleibt unverändert.")
    data = {
        "aktualisiert": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
        "belegt": [[s.isoformat(), e.isoformat()] for s, e in merge([(r[0], r[1]) for r in ranges])],
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    # Überlappende Sperren (z. B. Airbnb + Booking für dieselbe Buchung) zusammenfassen,
    # damit Samira jede Reinigung nur einmal sieht. Eintägige Sperren ab heute oder früher
    # (automatische «heute geschlossen»-Sperre der Plattformen) weglassen.
    ranges = bereinigen(ranges, alte_puffer())
    puffer = puffertage(ranges, today)
    if ok == len(sources):  # nur mit allen Quellen, sonst würden Puffertage fälschlich frei
        write_puffer(puffer)
    pset = set(puffer)
    raw = [(r[0], r[1]) for r in ranges if is_stay(r[0], r[1], today, r[2])
           and (r[0], r[1]) not in pset  # zurückimportierte Puffertage sind keine Buchung
           and not (r[0] <= today and (r[1] - r[0]).days <= 1)]
    stays = [tuple(x) for x in merge(raw)]
    write_ics(stays)
    if ok == len(sources):
        write_aufenthalte(stays, puffer, today)
    print(f"{len(data['belegt'])} belegte Zeiträume geschrieben, {len(stays)} Aufenthalte im Kalender-Abo, {len(puffer)} Reinigungstage gesperrt.")


if __name__ == "__main__":
    if sys.argv[1:]:
        srcs = [(f"Datei{i}", s) for i, s in enumerate(sys.argv[1:], 1)]
    else:
        srcs = [(k[5:], os.environ.get(k, "")) for k in ("ICAL_AIRBNB", "ICAL_BOOKING")]
    srcs = [(n, s.strip()) for n, s in srcs if s.strip()]
    if not srcs:
        print("Keine iCal-Links hinterlegt (Secrets ICAL_AIRBNB / ICAL_BOOKING) – nichts zu tun.")
        sys.exit(0)
    main(srcs)
