/*
 * ============================================================
 *  EINSTELLUNGEN – die einzige Datei, die Bertram anpassen muss
 *  (am Handy: GitHub-App oder github.com → Datei → Stift-Symbol)
 *  Alles mit «PLATZHALTER» ist noch offen.
 * ============================================================
 */
window.SITE_CONFIG = {
  objektName: "Gartenstudio Männedorf",

  // Adresse für das Anfrageformular, solange kein Web3Forms-Schlüssel gesetzt ist
  kontaktEmail: "",   // leer: Anfragen laufen über Web3Forms, Adresse bleibt verborgen

  // Web3Forms-Schlüssel (web3forms.com). Ist er gesetzt, geht die Anfrage direkt per Web3Forms
  // an Bertram, die Mailadresse bleibt verborgen und kontaktEmail kann leer bleiben.
  // Impressum (Seite rechtliches.html). Gesetzlich nötig: Name und Postadresse.
  impressum: { name: "Bertram Henning", strasse: "Glärnischstrasse 123", ort: "8708 Männedorf" },

  // Gratis-Storno bei Direktbuchung (Tage vor Anreise), erscheint auf der Danke-Seite
  stornoTage: 14,

  web3formsKey: "41301d19-b551-4ef5-968a-095491fa10aa",

  // Buchungs-Links (öffnen am Handy direkt die App)
  airbnbUrl: "https://www.airbnb.ch/rooms/1611794",
  bookingUrl: "",   // bewusst leer (Entscheid 30.11.2026: nur Airbnb)

  // Preise: auf Anfrage (Entscheid 29.11.2026). Keine Beträge auf der Seite.
  preise: {
    hinweise: [
      "Preise auf Anfrage.",
      "Bestpreis bei Direktbuchung: rund 10 % günstiger als auf Airbnb und Booking.com.",
      "Übernachtungssteuer inklusive.",
      "Ab 7 Nächten 15 % und ab 28 Nächten 30 % günstiger.",
      "Kostenlose Stornierung bis 14 Tage vor Anreise.",
      "Direktbuchung: Anzahlung 30 % bei Buchung, Kaution CHF 300 (wird nach der Abreise zurückbezahlt)."
    ],
    minNaechte: 2,
    maxNaechte: 30
  },

  // Fotos: Dateien in den Ordner /fotos hochladen und hier eintragen.
  // Erstes Foto = Titelbild. Reihenfolge = Reihenfolge in der Galerie.
  // Quelle: Airbnb-Shooting 2018 (OneDrive), verkleinert, ohne GPS-Daten.
  fotos: [
    { datei: "fotos/01_studio.jpg", text: "Wohn-Schlafzimmer mit Doppelbett 180×200" },
    { datei: "fotos/02_wohnraum.jpg", text: "Sitzecke mit TV und Fenster zum Garten" },
    { datei: "fotos/03_sitzecke.jpg", text: "Sofa, Sitzecke und Einbauschränke" },
    { datei: "fotos/04_sofa.jpg", text: "Sofa und Tisch, Blick zum Eingang" },
    { datei: "fotos/05_eingang.jpg", text: "Eingang mit Garderobe" },
    { datei: "fotos/06_dusche.jpg", text: "Ebenerdige Dusche" },
    { datei: "fotos/07_bad.jpg", text: "Bad mit Lavabo und WC" },
    { datei: "fotos/08_zugang_seesicht.jpg", text: "Zugang durch den Garten mit Sicht auf den Zürichsee" },
  ]
};
