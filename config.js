// Zentrale Konfiguration — hier aendert man alles Wichtige.
var CFG = {
  // Bewegtes Feuer am Rand. false = steht still (schont schwache Geraete).
  fireMotion: true,

  // Kategorien ohne Zutatenzeile (spart Platz; Menues wiederholen nur die Burger).
  hideDesc: ["Menüs"],

  // Die drei TVs. Kategorienamen wie in Supabase; alles, was hier nirgends
  // steht (auch neue Kategorien), landet automatisch auf dem letzten Screen.
  // images: das mittlere Bild wird gross gezeigt.
  screens: [
    { title: "Burger",
      images: ["img/food-burger.png", "img/cut-burger.png", "img/food-doener.png"],
      categories: ["Smashed Burger", "Crispy Chicken Burger", "Menüs"] },
    { title: "Pizza & Extras",
      images: ["img/food-pizza.png", "img/cut-pizza.png"],
      categories: ["Pizza", "Lahmacun", "Fingerfood", "Dips", "Desserts", "Getränke"] },
    { title: "Döner & Grill",
      images: ["img/cut-burger.png", "img/food-doener.png", "img/cut-pizza.png"],
      categories: ["Döner-Spezialitäten", "Lavasteingrill", "Schnitzel", "Vegetarisch & Vegan"] },
  ],

  // Dieselbe Datenquelle wie Website und Kasse. Publishable Key = fuer den Browser gedacht.
  supabaseUrl: "https://yqalfahnzuwypkdqhiij.supabase.co",
  supabaseKey: "sb_publishable_24gnQtpLF5B-_k4aPkAVkw_u47Oatlo",
  pollSec: 60,
};

if (typeof module !== "undefined") module.exports = { CFG };
