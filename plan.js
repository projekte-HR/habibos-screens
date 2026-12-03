// Reine Rotationslogik — ohne DOM, damit sie in plan.test.js geprueft werden kann.
// Klassisches Skript (kein ES-Modul), damit die Screens auch per Doppelklick
// ueber file:// laufen — Module blockiert der Browser dort.
var PLAN = (function () {
  const SCREENS = 3;

  /** Alle Slots (Slides) in fester Reihenfolge: Kategorie-Seiten, danach Highlights. */
  function buildSlots(categories, products, cfg) {
    const slots = [];
    const sorted = [...categories].sort((a, b) => a.sort - b.sort);

    // Pro Kategorie Seiten bilden ...
    const perCat = [];
    for (const cat of sorted) {
      const items = products
        .filter((p) => p.category_id === cat.id)
        .sort((a, b) => a.sort - b.sort);
      if (!items.length) continue;
      const per = cfg.itemsPerSlot;
      const pages = Math.ceil(items.length / per);
      perCat.push(
        Array.from({ length: pages }, (_, i) => ({
          kind: "category", cat, items: items.slice(i * per, (i + 1) * per), page: i + 1, pages,
        })),
      );
    }
    // ... und im Reihum-Verfahren einsortieren: so stehen zwei Seiten derselben
    // Kategorie nie nebeneinander und die 3 Screens zeigen nie denselben Titel.
    const maxPages = Math.max(0, ...perCat.map((c) => c.length));
    for (let page = 0; page < maxPages; page++) {
      for (const c of perCat) if (c[page]) slots.push(c[page]);
    }

    // Highlights gleichmaessig zwischen die Kategorien streuen, damit nie alle drei
    // Screens gleichzeitig ein Bild-Slide zeigen.
    const byId = new Map(products.map((p) => [p.id, p]));
    const highlights = cfg.highlights
      .map((h) => ({ kind: "highlight", product: byId.get(h.id), image: h.image, kicker: h.kicker }))
      .filter((h) => h.product);
    if (highlights.length) {
      const gap = Math.max(3, Math.floor(slots.length / highlights.length));
      highlights.forEach((h, i) => slots.splice(Math.min(slots.length, gap * (i + 1) + i), 0, h));
    }

    // Ohne diesen Guard zeigen die 3 Screens bei einer durch 3 teilbaren Slot-Zahl
    // dauerhaft dieselben drei Slots — die Rotation stuende still.
    if (slots.length % SCREENS === 0 && slots.length > 0) slots.push(slots[0]);

    return slots;
  }

  /** Phase aus der Systemuhr — kein Zaehler ab Seitenaufruf, darum driftfrei. */
  function phaseAt(nowMs, cfg) {
    return Math.floor(nowMs / (cfg.intervalSec * 1000));
  }

  /** Millisekunden bis zum naechsten Taktwechsel (fuer den Fortschrittsbalken). */
  function msIntoPhase(nowMs, cfg) {
    return nowMs % (cfg.intervalSec * 1000);
  }

  /** Index in der Slot-Liste fuer screen 1..3. Offsets 0/1/2 sind mod count immer
   *  verschieden, solange count >= 3 und count nicht durch 3 teilbar ist. */
  function slotIndex(phase, screen, count) {
    return (((phase * SCREENS + (screen - 1)) % count) + count) % count;
  }

  /* ---------- Gemeinsame Buehne ueber alle 3 Screens ---------- */
  const STAGE_W = 1920;
  const STAGE_H = 1080;
  const CANVAS_W = STAGE_W * SCREENS;   // 5760 px: die 3 TVs als ein Bild

  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /** 0..1 — wie weit der Flug in der aktuellen Phase ist. */
  function flightProgress(nowMs, cfg) {
    return Math.min(1, msIntoPhase(nowMs, cfg) / cfg.flightMs);
  }

  /** Mitte des fliegenden Gerichts auf der 5760px-Buehne (links ausserhalb -> rechts raus). */
  function flyerX(progress) {
    const pad = 560;
    return -pad + (CANVAS_W + 2 * pad) * easeInOut(progress);
  }

  /** Flugbogen: kommt tief rein, steigt in der Mitte, faellt wieder. */
  function flyerY(progress) {
    return STAGE_H * 0.58 - Math.sin(progress * Math.PI) * STAGE_H * 0.3;
  }

  /** Linke Kante des Screens auf der Buehne. */
  const screenLeft = (screen) => (screen - 1) * STAGE_W;

  /** Hat das Essen diesen Screen schon passiert? Erst dann tauscht er seinen Inhalt. */
  function hasPassed(progress, screen) {
    return flyerX(progress) >= screenLeft(screen) + STAGE_W / 2;
  }

  /** Kamerafahrt fuer die Parallax-Ebenen — laeuft ueber alle Screens durch. */
  function cameraX(phase, progress) {
    return (phase + easeInOut(progress)) * 300;
  }

  return { SCREENS, buildSlots, phaseAt, msIntoPhase, slotIndex,
    STAGE_W, STAGE_H, CANVAS_W, flightProgress, flyerX, flyerY, screenLeft, hasPassed, cameraX };
})();

if (typeof module !== "undefined") module.exports = PLAN;   // fuer plan.test.js
