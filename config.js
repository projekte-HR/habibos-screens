// Zentrale Konfiguration — hier aendert man alles Wichtige.
var CFG = {
  // Takt: wie lange eine Phase steht, bevor alle 3 Screens wechseln (Sekunden).
  intervalSec: 15,

  // Hoechstzahl Gerichte pro Slide. Laengere Kategorien werden automatisch auf
  // mehrere Slides aufgeteilt, damit nie Text abgeschnitten wird.
  itemsPerSlot: 6,

  // Uebergang in ms (muss kleiner als intervalSec * 1000 sein).
  fadeMs: 450,

  // Der Flug des Gerichts ueber alle 3 Screens beim Wechsel.
  // Jeder Screen tauscht seinen Inhalt genau dann, wenn das Essen bei ihm vorbeikommt.
  flightMs: 5000,

  // Gerichte, die fliegen — pro Flug eines, der Reihe nach.
  // Nur ein Eintrag = immer dasselbe Gericht.
  flyers: [
    "img/food-burger.png",
    "img/food-doener.png",
    "img/food-pizza.png",
  ],

  // Dieselbe Datenquelle wie Website und Kasse. Publishable Key = fuer den
  // Browser gedacht, steht auch im ausgelieferten Website-Bundle.
  supabaseUrl: "https://yqalfahnzuwypkdqhiij.supabase.co",
  supabaseKey: "sb_publishable_24gnQtpLF5B-_k4aPkAVkw_u47Oatlo",

  // Alle wie viele Sekunden neu bei Supabase nachfragen.
  pollSec: 60,

  // Highlight-Slides: Produkt-ID aus Supabase + Bild aus /img.
  // Bild austauschen = Datei in /img ersetzen, Dateiname gleich lassen.
  highlights: [
    { id: 14, image: "img/highlight-cheeseburger-menu.svg", kicker: "Bestseller Nr. 1" },
    { id: 10, image: "img/highlight-chili-cheese.svg", kicker: "Scharf & cremig" },
    { id: 13, image: "img/highlight-truffelburger.svg", kicker: "Hausfavorit" },
    { id: 32, image: "img/highlight-lavasteingrill.svg", kicker: "Vom Lavasteingrill" },
  ],
};

if (typeof module !== "undefined") module.exports = { CFG };
