#!/usr/bin/env python3
"""Liest die iCal-Exporte (Airbnb, Booking.com) und schreibt belegung.json.

Nur belegte Zeiträume werden gespeichert – keine Gastnamen, keine Buchungsdetails.
iCal-Links kommen aus Umgebungsvariablen (GitHub-Secrets ICAL_AIRBNB, ICAL_BOOKING),
weil sie einen geheimen Schlüssel enthalten. Ohne Links passiert nichts.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.request

OUT = os.path.join(os.path.dirname(__file__), "..", "belegung.json")


def read_source(src):
    if src.startswith("http"):
        req = urllib.request.Request(src, headers={"User-Agent": "belegung-sync"})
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
        for line in block.splitlines():
            key, _, val = line.partition(":")
            if key.startswith("DTSTART"):
                start = parse_date(val)
            elif key.startswith("DTEND"):
                end = parse_date(val)
        if start:
            yield start, end or start + dt.timedelta(days=1)  # DTEND = Abreisetag (exklusiv)


def merge(ranges):
    out = []
    for s, e in sorted(ranges):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out


def main(sources):
    today = dt.date.today()
    ranges, ok = [], 0
    for src in sources:
        try:
            ranges += [r for r in events(read_source(src)) if r[1] > today]
            ok += 1
        except Exception as exc:  # eine Quelle defekt -> übrige trotzdem nutzen
            print(f"Warnung: Quelle nicht lesbar ({type(exc).__name__})", file=sys.stderr)
    if not ok:
        sys.exit("Keine Kalenderquelle lesbar – belegung.json bleibt unverändert.")
    data = {
        "aktualisiert": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
        "belegt": [[s.isoformat(), e.isoformat()] for s, e in merge(ranges)],
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{len(data['belegt'])} belegte Zeiträume geschrieben.")


if __name__ == "__main__":
    srcs = sys.argv[1:] or [os.environ.get(k, "") for k in ("ICAL_AIRBNB", "ICAL_BOOKING")]
    srcs = [s for s in srcs if s.strip()]
    if not srcs:
        print("Keine iCal-Links hinterlegt (Secrets ICAL_AIRBNB / ICAL_BOOKING) – nichts zu tun.")
        sys.exit(0)
    main(srcs)
