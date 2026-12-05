const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
const handler = source.match(/async function clearRecentHistory\(\)\s*\{([\s\S]*?)\n\}/);
assert.ok(handler, "clearRecentHistory must be implemented as a dedicated async handler.");
assert.match(source, /\$\("#clearRecentButton"\)\.onclick=clearRecentHistory;/, "The clear-history button must use the dedicated handler.");
assert.match(handler[1], /all\("projects"\)/, "Clear history must inspect every stored project, not only the 12 rendered entries.");
assert.ok(handler[1].includes('get("meta",recentStorageKey(ownerId))'), "History metadata must be namespaced to the active account.");
assert.match(handler[1], /new Set\(/, "Hidden project IDs must be de-duplicated.");
assert.ok(handler[1].includes('put("meta",{key:recentStorageKey(ownerId)'), "The active account's hidden-history set must be persisted.");
assert.ok(handler[1].includes('all("projects")'), "Clear history must inspect all stored records before filtering.");
assert.ok(handler[1].includes('filter(project=>String(project.ownerId||"")===String(ownerId))'), "Clear history must affect only the current account.");
assert.doesNotMatch(handler[1], /clear\("projects"\)/, "Clearing history must not delete project source data.");
assert.match(handler[1], /finally\s*\{[\s\S]*button\.disabled=false/, "The button must be re-enabled after success, failure or cancellation.");
console.log("Recent-history audit passed: only the active account's projects are hidden; local project data remains intact.");
