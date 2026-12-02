const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const readme = fs.readFileSync("README.md", "utf8");
function assert(condition, message) { if (!condition) throw new Error(message); }
assert(!/monaco-editor@[^"]+loader\.js/.test(html), "Monaco loader must not block the initial Project Hub load.");
assert(!/jszip@[^"]+dist\/jszip\.min\.js/.test(html), "JSZip must be loaded only when an archive action needs it.");
for (const id of ["editorLoading", "editorLoadingTitle", "editorLoadingDetail", "editorEngineFallback", "retryEditorButton"]) {
  assert(html.includes('id="' + id + '"'), "Missing editor loading UI: " + id);
}
assert(script.includes("function loadExternalScript("), "Shared lazy script loader is missing.");
assert(script.includes("function loadMonacoEngine("), "Recoverable Monaco loader is missing.");
assert(script.includes("function loadJSZip("), "Lazy JSZip loader is missing.");
assert(script.includes("monacoLoad=null"), "Failed Monaco downloads must be retryable.");
assert(script.includes("formatOnPaste:true") && script.includes('autoIndent:"full"'), "Editor typing ergonomics are incomplete.");
assert(script.includes("setModelMarkers(model"), "Inline structural diagnostics are not registered.");
assert(script.includes('if(language==="json")') && script.includes("JSON.parse(source)"), "JSON syntax diagnostics are missing.");
assert(script.includes('editorText("count"'), "Diagnostic summaries must follow the selected UI language.");
assert(!/Object\.keys\(state\.project\.files\)\.forEach\(ensureModel\)/.test(script), "Opening a project must not eagerly instantiate every source model.");
assert(css.includes(".editor-loading-spinner") && css.includes(".editor-engine-fallback"), "Editor loading and fallback states need dedicated styles.");
assert(readme.includes("not a C/C++ compiler or a semantic language server"), "The limits of live diagnostics must be documented accurately.");
console.log("Editor audit passed: lazy dependencies, lazy models, loading/retry states, JSON validation and bounded diagnostics.");

assert(html.includes('id="virtualboxMachineSelect"') && html.includes('id="virtualboxShutdownButton"'), "VirtualBox host controls are missing.");
assert(script.includes("function refreshVirtualBox") && script.includes("function startVirtualBoxMachine") && script.includes("function shutdownVirtualBoxMachine"), "VirtualBox UI operations are missing.");
assert(script.includes("function runOsReadinessCheck") && html.includes('data-category="readiness"'), "OS readiness check is missing.");
for (const logo of ["assets/languages/rust.webp","assets/languages/c.webp","assets/languages/cpp.webp"]) {
  assert(html.includes(logo), "Hero logo asset is missing: " + logo);
}
assert(html.includes("hero-language-card-rust") && html.includes("hero-language-card-c") && html.includes("hero-language-card-cpp"), "All Hero language cards must be layered.");
assert(css.includes(".hero-language-card-rust") && css.includes(".hero-language-card-c") && css.includes(".hero-language-card-cpp"), "The overlapping language stack must be styled.");
assert(css.includes("@media(prefers-reduced-motion:reduce)") && css.includes("body.reduce-motion .hero-banner"), "Aero motion must respect reduced-motion preferences.");
console.log("Aero Hero, language stack, OS readiness and VirtualBox audits passed.");

assert(html.includes('id="landingAeroShell"'), "The unified Aero landing shell is missing.");
assert(css.includes(".landing-aero-shell:before") && css.includes("repeating-radial-gradient"), "The full-page contour-line treatment is missing.");
assert(css.includes(".landing-aero-shell .welcome-card{") && css.includes(".landing-aero-shell .platform-card{"), "Landing sections still need their unified text-first treatment.");
assert(script.includes("host-workload-grid") && script.includes("physicalCores") && script.includes("storage.freeGiB"), "Host workload diagnostics are missing CPU/storage detail.");
console.log("Unified Aero shell and host hardware diagnostics audits passed.");
