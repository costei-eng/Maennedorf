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
  // PLATZHALTER: noch keine Fotos im Repo
  fotos: [
    // { datei: "fotos/01_studio.jpg", text: "Wohn-Schlafzimmer mit Gartenfenster" },
  ]
};
