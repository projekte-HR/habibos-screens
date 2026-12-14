// Reine Logik ohne DOM (klassisches Skript, damit file:// funktioniert).
var PLAN = (function () {
  const SCREENS = 3;

  /** Kategorien eines Screens in Wunschreihenfolge; der letzte Screen faengt den Rest auf. */
  function screenCategories(categories, screen, cfg) {
    const names = cfg.screens[screen - 1].categories;
    const own = names.map((n) => categories.find((c) => c.name === n)).filter(Boolean);
    if (screen !== SCREENS) return own;
    const taken = new Set(cfg.screens.flatMap((s) => s.categories));
    return own.concat(categories.filter((c) => !taken.has(c.name)).sort((a, b) => a.sort - b.sort));
  }

  return { SCREENS, screenCategories };
})();

if (typeof module !== "undefined") module.exports = PLAN;
