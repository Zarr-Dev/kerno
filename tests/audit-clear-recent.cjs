const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
const handler = source.match(/async function clearRecentHistory\(\)\s*\{([\s\S]*?)\n\}/);
assert.ok(handler, "clearRecentHistory must be implemented as a dedicated async handler.");
assert.match(source, /\$\("#clearRecentButton"\)\.onclick=clearRecentHistory;/, "The clear-history button must use the dedicated handler.");
assert.match(handler[1], /all\("projects"\)/, "Clear history must inspect every stored project, not only the 12 rendered entries.");
assert.match(handler[1], /get\("meta","hiddenRecent"\)/, "Previously hidden history IDs must be preserved.");
assert.match(handler[1], /new Set\(/, "Hidden project IDs must be de-duplicated.");
assert.match(handler[1], /put\("meta",\{key:"hiddenRecent"/, "The complete hidden-history set must be persisted.");
assert.doesNotMatch(handler[1], /clear\("projects"\)/, "Clearing history must not delete project source data.");
assert.match(handler[1], /finally\s*\{[\s\S]*button\.disabled=false/, "The button must be re-enabled after success, failure or cancellation.");
console.log("Recent-history audit passed: all projects are hidden persistently without deleting project data.");
