const assert = require("node:assert/strict");
const { buildSlots, phaseAt, slotIndex, SCREENS,
  flightProgress, flyerX, flyerY, hasPassed, cameraX, CANVAS_W, STAGE_H } = require("./plan.js");

const cfg = { intervalSec: 15, itemsPerSlot: 8, highlights: [{ id: 1, image: "a.jpg" }] };
const cats = [{ id: 1, name: "A", sort: 1 }, { id: 2, name: "B", sort: 2 }, { id: 3, name: "Leer", sort: 3 }];
const prod = [];
for (let i = 1; i <= 20; i++) prod.push({ id: i, category_id: i <= 12 ? 1 : 2, name: "P" + i, sort: i });

const slots = buildSlots(cats, prod, cfg);
// 12 Artikel -> 2 Seiten, 8 Artikel -> 1 Seite, + 1 Highlight; leere Kategorie fliegt raus
assert.equal(slots.filter((s) => s.kind === "category").length, 3);
assert.equal(slots.filter((s) => s.kind === "highlight").length, 1);
assert.equal(slots[0].items.length, 8);        // A, Seite 1
assert.equal(slots[1].items.length, 8);        // B, Seite 1 — nicht A, Seite 2
assert.equal(slots[2].items.length, 4);        // A, Seite 2
assert.ok(slots.every((s) => s.kind !== "category" || s.items.length <= cfg.itemsPerSlot));

// Guard: Slot-Zahl nie durch 3 teilbar
assert.notEqual(slots.length % SCREENS, 0);
assert.notEqual(buildSlots(cats, prod, { ...cfg, highlights: [] }).length % SCREENS, 0);

// In jeder Phase zeigen die 3 Screens verschiedene Slots
for (let p = 0; p < 500; p++) {
  const idx = [1, 2, 3].map((s) => slotIndex(p, s, slots.length));
  assert.equal(new Set(idx).size, SCREENS, "Phase " + p + " doppelt: " + idx);
}

// Zwei Seiten derselben Kategorie stehen nie nebeneinander
for (let i = 0; i + 1 < slots.length; i++) {
  const [a, b] = [slots[i], slots[i + 1]];
  if (a.kind === "category" && b.kind === "category") assert.notEqual(a.cat.id, b.cat.id);
}

// Nie drei Bild-Slides gleichzeitig: in keinem 3er-Fenster liegen 3 Highlights
const big = buildSlots(
  Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: "C" + i, sort: i })),
  Array.from({ length: 40 }, (_, i) => ({ id: i + 1, category_id: (i % 10) + 1, name: "P" + i, sort: i })),
  { ...cfg, highlights: [1, 2, 3, 4].map((id) => ({ id, image: id + ".jpg" })) },
);
for (let i = 0; i < big.length; i++) {
  const win = [0, 1, 2].map((k) => big[(i + k) % big.length]);
  assert.ok(win.filter((s) => s.kind === "highlight").length < 3, "3 Highlights gleichzeitig bei " + i);
}

// Jeder Slot kommt im Durchlauf auch vor
const seen = new Set();
for (let p = 0; p < slots.length * 3; p++) for (const s of [1, 2, 3]) seen.add(slotIndex(p, s, slots.length));
assert.equal(seen.size, slots.length);

// Driftfrei: gleiche Uhrzeit -> gleiche Phase, egal wann die Seite geladen wurde
const t = Date.parse("2026-12-01T18:42:07.300Z");
assert.equal(phaseAt(t, cfg), phaseAt(t, cfg));
assert.equal(phaseAt(t, cfg) + 1, phaseAt(t + 15000, cfg));
assert.equal(phaseAt(t, cfg), phaseAt(t + 7000, cfg) - (Math.floor((t % 15000 + 7000) / 15000)));

console.log("plan.test.js ok —", slots.length, "Slots");

/* ---------- Flug ueber die drei Screens ---------- */

const fcfg = { ...cfg, flightMs: 2600 };

// Flug startet links ausserhalb und endet rechts ausserhalb der 5760px-Buehne
assert.ok(flyerX(0) < 0);
assert.ok(flyerX(1) > CANVAS_W);
// monoton: das Essen fliegt nur vorwaerts
for (let i = 1; i <= 100; i++) assert.ok(flyerX(i / 100) > flyerX((i - 1) / 100));
// Bogen: in der Mitte am hoechsten (kleinstes y)
assert.ok(flyerY(0.5) < flyerY(0) && flyerY(0.5) < flyerY(1));
assert.ok(flyerY(0.5) > 0 && flyerY(0) < STAGE_H);

// Die Screens tauschen der Reihe nach — 1 vor 2 vor 3
const passAt = (screen) => {
  for (let i = 0; i <= 1000; i++) if (hasPassed(i / 1000, screen)) return i / 1000;
  return 1;
};
assert.ok(passAt(1) < passAt(2) && passAt(2) < passAt(3));
assert.ok(passAt(3) < 1, "Screen 3 muss noch in der Phase tauschen");

// Flug ist vorbei, lange bevor die naechste Phase beginnt
const t0 = 1_000_000 * fcfg.intervalSec * 1000;
assert.equal(flightProgress(t0, fcfg), 0);
assert.equal(flightProgress(t0 + fcfg.flightMs, fcfg), 1);
assert.equal(flightProgress(t0 + fcfg.intervalSec * 1000 - 1, fcfg), 1);
assert.ok(fcfg.flightMs < fcfg.intervalSec * 1000);

// Kamera laeuft vorwaerts und ohne Sprung beim Phasenwechsel
assert.ok(cameraX(5, 0.5) > cameraX(5, 0));
assert.ok(Math.abs(cameraX(5, 1) - cameraX(6, 0)) < 1e-9);

console.log("Flug-Check ok — Screen-Tausch bei", passAt(1), passAt(2), passAt(3));
