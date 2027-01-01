
## Welcher Link für wen (Entscheid 12.12.2026) – Airbnb-Regeln nie verletzen, Links immer ohne «?»
- Interessenten, Freunde, Anfragen per Mail (noch nicht gebucht): https://maennedorf.aava.ch/mieten (Formular am Seitenende, Knopf oben – nicht aufdringlich)
- Plattformgäste (Airbnb, Booking, Interhome): nur https://maennedorf.aava.ch/gaeste – nie /mieten, /direkt oder Startseite
- Direktbucher während des Aufenthalts: https://maennedorf.aava.ch/direkt
- Online-Check-in: /checkin (Plattform), /checkin-airbnb (Airbnb), /checkin-direkt (Direktbucher)
- Layout (12.12.2026): Menü `#topnav` im Titelbild, Steuerung per kleinem Script am Ende von index.html (nicht in app.js); Rechner ab 900 px breit (max. 1180 px) und zweispaltig (Titel links). Formular am Seitenende, kein fixer Anfrage-Knopf (zu aufdringlich). Gleich in Pontresina und Männedorf halten.
- Nach jeder Änderung an CSS/JS die Versionsnummer `?v=JJJJMMTT` in index.html erhöhen (sonst zeigen Browser die alte Fassung aus dem Zwischenspeicher).

## KI-Assistenten (Entscheid 30.12.2026)
- `tools/ki_dateien.py` (gleich in beiden Repos) schreibt aus `tools/ki_fakten.json` und `belegung.json` die Dateien `llms.txt`, `mieten/index.html` und den Text zwischen den Marken `KI-FREI`/`KI-PREIS` der Startseite. Läuft im Workflow «Belegung aktualisieren». Diese Stellen nie von Hand ändern.
- Ändern sich Fakten oder Preishinweise (`config.js`), auch `tools/ki_fakten.json` nachführen und das Skript laufen lassen.
- Anfrage-Link mit Reisedaten: `?von=JJJJ-MM-TT&bis=JJJJ-MM-TT&gaeste=N` füllt nur das Formular, gesendet wird vom Gast. Nur für KI-Assistenten; Bertram gibt weiterhin `/mieten` ohne «?» weiter. Nie an Plattformgäste.

## Google-Suche (30.12.2026)
- Zielsuchen: «Ferienwohnung Pontresina von privat» bzw. «Unterkunft Männedorf von privat». Die Begriffe stehen bewusst in Titel, Beschreibung, Zeile über der H1, H1 und Gastgeber-Text (alle vier Sprachen) – beim Umformulieren erhalten.
- In `#gallery` stehen 8 Fotos als normale Bilder für Google; `app.js` ersetzt sie sofort durch die Galerie. Ändern sich die ersten Fotos in `config.js`, auch dort und in den Strukturdaten (`image`) nachführen.

## Buchungsprozess (Entscheid 01.01.2027)
- `scripts/ical_to_json.py` erkennt neue und stornierte Aufenthalte und startet damit den Claude-Auftrag «Buchungen Männedorf (Cloud)» (Secret `CLAUDE_TOKEN`): `neu`, `storno`, `anreise` (Vortag, gemerkt in `aufenthalte.json`, Feld `anreise`). Claude führt Journal und Outlook-Kalender. Test: Workflow «Claude-Start testen». Gleich aufgebaut in Pontresina.
- Öffentliches Repo: nie Gastnamen, Mailadressen oder Codes in Texten, Eingaben oder Protokollen.
- Samira bekommt Buchung und Storno direkt über ihren eigenen ntfy-Kanal (Secret `NTFY_TOPIC_SAMIRA`), Bertram nur zur Info. Scheitert das, kommt bei Bertram wie früher der WhatsApp-Text. Test: Workflow «Meldung an Samira testen».
