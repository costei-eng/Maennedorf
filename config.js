/*
 * ============================================================
 *  EINSTELLUNGEN – die einzige Datei, die Bertram anpassen muss
 *  (am Handy: GitHub-App oder github.com → Datei → Stift-Symbol)
 *  Alles mit «PLATZHALTER» ist noch offen.
 * ============================================================
 */
window.SITE_CONFIG = {
  // Kontakt für Anfragen. Leer lassen = Formular zeigt Hinweis «Kontakt folgt».
  // PLATZHALTER: Adresse für Anfragen (öffentlich sichtbar!)
  kontaktEmail: "",

  // Buchungs-Links (öffnen am Handy direkt die App)
  airbnbUrl: "https://www.airbnb.ch/rooms/1611794",
  // PLATZHALTER: Link zum Booking.com-Inserat
  bookingUrl: "",

  // Preise (Stand Booking-Soll 24.11.2026). Leer lassen = Preisblock ausblenden.
  preise: {
    stand: "November 2026",
    nachtSoDo: 120,
    nachtFrSa: 130,
    reinigung: 70,
    minNaechte: 2,
    maxNaechte: 30,
    rabattWoche: 15,
    rabattMonat: 30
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
