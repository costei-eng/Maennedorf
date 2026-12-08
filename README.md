# Gartenstudio Männedorf – Vermietungs-Website

Schlanke, statische Seite (HTML/CSS/JS, ohne Build), fürs Handy gestaltet.

| Datei | Zweck |
|---|---|
| `config.js` | **Alle Angaben, die Bertram pflegt:** Kontakt-Mail, Buchungslinks, Preishinweise, Fotoliste |
| `index.html` | Texte der Seite (Beschreibung, Ausstattung, Lage) |
| `assets/style.css` | Farben/Schrift im Stil von aava.ch (oben in `:root`) |
| `fotos/` | Bilder, Anleitung in `fotos/LIESMICH.md` |
| `belegung.json` | belegte Nächte, wird automatisch geschrieben |
| `scripts/ical_to_json.py` + `.github/workflows/belegung.yml` | holt alle 3 h die Belegung aus Airbnb/Booking (iCal) |

## Online stellen (GitHub Pages, gratis)
1. Pull Request mergen.
2. Settings → Pages → «Deploy from a branch» → `main` / `/ (root)` → Save.
3. Nach 1–2 Min.: `https://costei-eng.github.io/Maennedorf/`
   (Hinweis: GitHub Pages im Gratis-Konto braucht ein **öffentliches** Repo.)

## Belegungskalender verbinden
1. iCal-Link holen: Airbnb-App → Kalender → Verfügbarkeit → «Kalender exportieren»;
   Booking Extranet → Tarife & Verfügbarkeit → Kalender synchronisieren → Export-Link.
2. GitHub → Settings → Secrets and variables → Actions → «New repository secret»:
   `ICAL_AIRBNB` und `ICAL_BOOKING`.
3. Actions → «Belegung aktualisieren» → «Run workflow». Danach läuft es alle 3 Stunden.

Gespeichert werden nur belegte Daten, keine Gastnamen. Die iCal-Links bleiben geheim (Secrets).

## Lokal ansehen
`python3 -m http.server` und http://localhost:8000 öffnen.

## Online-Gästebuch (für Gäste im Studio)
`gaeste/index.html` → https://costei-eng.github.io/Maennedorf/gaeste/ (nicht verlinkt, `noindex`, 4 Sprachen).
Kontakte und WLAN stehen nur verschlüsselt drin (JSON {"kontakte":[...],"wlan":[Netz,Passwort]}) (`LOCKED`, AES-GCM, Schlüssel aus dem Gäste-Code).
Gäste erhalten den Code vor der Anreise. Ändern: `node tools/kontakte_entschluesseln.mjs gaeste/index.html <code>`,
JSON anpassen, `node tools/kontakte_verschluesseln.mjs <datei.json> <code>` und `LOCKED` ersetzen.
Code und Klartext nie ins Repo (Code steht in Bertrams OneDrive-Notiz).

## Sprachen (DE/EN/IT/FR, seit 08.12.2026)
Deutsch steht in `index.html` und `config.js`. Englisch, Italienisch, Französisch stehen in `assets/i18n.js`
(gleiche Schlüssel `t..` wie die `data-i18n`-Attribute in `index.html`; Preis-Hinweise in derselben Reihenfolge wie `config.js`, Bildtexte nach Dateiname).
Wird ein deutscher Text geändert, dort alle drei Sprachen nachführen. Sprachlinks: `?lang=en`, `?lang=it`, `?lang=fr`.
`assets/app.js` ist identisch mit `Pontresina-/pontresina/assets/app.js` – Änderungen in beiden übernehmen.
Anfrage-Mails an Bertram kommen immer auf Deutsch, mit Sprache des Gastes im Betreff (z. B. [EN]).

## Google
Strukturdaten (schema.org VacationRental), Vorschaubild für WhatsApp/Social (og:), `sitemap.xml`.
Nach Einrichten der Google Search Console dort die Sitemap `https://costei-eng.github.io/Maennedorf/sitemap.xml` einreichen.
