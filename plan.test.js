const assert = require("node:assert/strict");
const { screenCategories } = require("./plan.js");
const { CFG } = require("./config.js");

const names = [...CFG.screens.flatMap((s) => s.categories), "Neue Kategorie"];
const cats = names.map((name, i) => ({ id: i + 1, name, sort: i }));
const shown = [1, 2, 3].flatMap((n) => screenCategories(cats, n, CFG).map((c) => c.name));

// jede Kategorie genau einmal auf genau einem TV, auch neue
assert.deepEqual([...shown].sort(), [...names].sort());
assert.ok(screenCategories(cats, 3, CFG).some((c) => c.name === "Neue Kategorie"));

console.log("plan.test.js ok");
