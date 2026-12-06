const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const css=fs.readFileSync("styles.css","utf8");
const script=fs.readFileSync("script.js","utf8");
function assert(value,message){if(!value)throw new Error(message);}

const singleSelectorCollectionCalls=[...script.matchAll(/(?<!\$)\$\(\s*["'][^"']+["']\s*\)\s*\.forEach\s*\(/g)].map(m=>m[0]);
assert(!singleSelectorCollectionCalls.length,
  "A querySelector result is being treated as a collection: "+singleSelectorCollectionCalls.join(", "));

for(const expression of [
  '$$("[data-tutorial-step]").forEach',
  '$$("#tutorialContents a").forEach',
  '$$(".wizard-panel").forEach',
  '$$(".wizard-step").forEach',
  'const links=$$("#tutorialContents a")',
  'const targets=$$(".landing-section,.recent-section",$("#welcomeScreen"))'
])assert(script.includes(expression),"Missing collection-safe selector: "+expression);

for(const fn of ["openNewProjectWizard","setLandingTabActive","updateLandingChrome","setupLandingNavigation","scrollLandingTo","renderMemory","createProject"])
  assert(script.includes("function "+fn+"(")||script.includes("async function "+fn+"("),"Missing landing/runtime function: "+fn);
assert(script.includes("function renderWizardPreview(")&&script.includes("renderWizardPreview();")&&!script.includes("refreshWizardPreview("),
  "Wizard preview must call its actual renderer.");
assert(script.includes("renderMemory();")&&script.includes("function renderMemory("),
  "Memory rendering must have an implemented function.");
for(const id of ["memoryMeterFill","memoryReservedLabel","memoryAvailableLabel"])
  assert(script.includes("#"+id),"Memory estimator is missing #"+id+" support.");

const bindStart=script.indexOf("function bindEvents()");
const bindEnd=script.indexOf("\nfunction plainCursor",bindStart);
assert(bindStart>=0&&bindEnd>bindStart,"Could not isolate the global event binding block.");
const bindings=script.slice(bindStart,bindEnd);
const importantButtons=[
  "heroStartButton","heroTutorialButton","welcomeNewProject","welcomeLoadProject",
  "welcomeLoadFolder","welcomeSettingsButton",
  "landingFeaturesButton","landingWorkflowButton","landingTutorialButton",
  "workflowTutorialButton","isoTutorialButton","footerTutorialButton"
];
for(const id of importantButtons)
  assert(bindings.includes("#"+id),"Important landing button is not bound: #"+id);
assert(html.includes('id="themeToggleWelcome"')&&html.includes('data-theme-toggle')&&script.includes("function bindCoreAuthEvents()")&&script.includes('button.addEventListener("click",cycleTheme)'),
  "Landing theme button must use the shared, early-bound theme control.");
assert(bindings.includes('$("#heroStartButton").onclick=()=>enterProjectHub("login")'),
  "Hero primary CTA must open the signup gate before creating a project.");
assert(bindings.includes('$("#heroTutorialButton").onclick=openTutorial'),
  "Hero secondary CTA must open Academy.");

assert(css.includes(".welcome-top.is-scrolled"),"Sticky header glass state is missing.");
assert(css.includes(".landing-nav-link.active::after")||css.includes(".landing-nav-link::after"),
  "Active navigation underline treatment is missing.");
for(const breakpoint of ["@media(max-width:820px)","@media(max-width:620px)"])
  assert(css.includes(breakpoint),"Responsive landing breakpoint missing: "+breakpoint);
assert(html.includes('id="heroBanner"')&&html.includes('id="heroStartButton"'),
  "Hero section or primary CTA is missing.");
console.log("Landing runtime audit passed: collection selectors, memory renderer, primary CTA bindings, header state and responsive rules.");
