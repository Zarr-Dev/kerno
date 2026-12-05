const fs = require("node:fs");

const script = fs.readFileSync("script.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// A querySelector() call returns one Element. Never use it as a collection.
const invalidCollectionCalls = script.match(
  /(?<!\$)\$\((["'][^"']+["'])\)\.(?:forEach|map|filter|reduce|some|every|find)\s*\(/g
) || [];
assert(
  invalidCollectionCalls.length === 0,
  "Single-element $() selectors are being used as collections:\\n" +
    invalidCollectionCalls.join("\\n")
);

for (const snippet of [
  "function renderMemory(){",
  "function renderStorage(){",
  "const stackMiB=stackKiB/1024,reservedMiB=heap+stackMiB+1,availableMiB=ram-reservedMiB;",
  "if(category===\"storage\")renderStorage();",
  '$("[data-tutorial-step]").forEach(card=>',
  '$$("#tutorialContents a").forEach((link,index)=>',
  'const targets=$$(".landing-section,.recent-section",$("#welcomeScreen"));',
  '$$("[data-tutorial-step]").forEach(card=>observer.observe(card));',
  '$$(".wizard-panel").forEach(panel=>',
  '$$(".wizard-step").forEach(button=>'
]) {
  assert(script.includes(snippet), "Missing collection-safe selector: " + snippet);
}

for (const selector of [
  "#heroStartButton",
  "#welcomeNewProject",
  "#wizardPrevButton",
  "#wizardNextButton",
  "#createProjectButton"
]) {
  assert(html.includes('id="' + selector.slice(1) + '"'), "Missing button in HTML: " + selector);
}

for (const snippet of [
  '$("#heroStartButton").onclick=',
  '$("#welcomeNewProject").onclick=',
  '$("#wizardNextButton").onclick=',
  '$("#createProjectButton").onclick=createProject',
  "async function createProject()"
]) {
  assert(script.includes(snippet), "Missing project creation interaction: " + snippet);
}

assert(
  /function boot\(\)\{bindEvents\(\);[\s\S]*?await loadTutorialProgress\(\);applyStartup\(\)/.test(script),
  "Startup must bind events before the tutorial and welcome screens render."
);
assert(
  /\.hero-banner:before\{[^}]*pointer-events:none/.test(css),
  "Hero decoration must not intercept clicks."
);
assert(
  /\.hero-cta-row\{[^}]*z-index:\s*\d+/.test(css),
  "Hero CTA row must sit above decorative artwork."
);
assert(
  /\.hero-primary-cta\{[^}]*pointer-events:\s*auto/.test(css),
  "Primary hero CTA must remain pointer-interactive."
);

console.log("Interaction audit passed: no invalid collection selectors, startup order is intact, and project CTAs remain clickable.");
