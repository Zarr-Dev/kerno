const fs = require("node:fs");
const path = require("node:path");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
const localClient = fs.readFileSync(path.join(__dirname, "..", "local-agent.js"), "utf8");
const agent = fs.readFileSync(path.join(__dirname, "..", "local-agent", "local_agent.py"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
assert(duplicateIds.length === 0, "Duplicate HTML IDs: " + duplicateIds.join(", "));

for (const id of [
  "toolsWorkspace", "toolAssetSearch", "toolAssetCategory", "toolAssetGrid",
  "toolAssetDetail", "toolGlossaryList", "localServiceDiscoveryStatus",
  "detectLocalServiceButton", "runCmdDiagnosticsButton", "openNativeCmdButton",
  "cmdDiagnosticsOutput", "buildPreflightChecks", "buildPreflightSummary",
  "buildFirmware", "buildOptimization", "buildMemory", "buildVcpus",
  "buildMachine", "buildAcceleration", "buildNetwork", "buildSourceCount"
]) {
  assert(ids.includes(id), "Missing Tools / Build UI element: " + id);
}

assert(/data-workspace="tools"/.test(html), "Tools workspace navigation is missing.");
assert(/<script src="\.\.\/assets\/catalog\.js"/.test(html) || /<script src="\.\/assets\/catalog\.js"/.test(html),
  "Asset catalogue must load before the application script.");

for (const fn of [
  "renderToolsWorkspace", "renderToolGlossary", "addToolAssetAsFile",
  "insertToolSnippet", "detectLocalService", "runCommandPromptDiagnostics",
  "openNativeCommandPrompt", "runBuildPreflight"
]) {
  assert(script.includes("function " + fn + "(") || script.includes("async function " + fn + "("),
    "Missing integrated Tools function: " + fn);
}

assert(script.includes("const preflight=await runBuildPreflight(true,!!bootAfter)"),
  "Native build must be gated by the preflight result.");
assert(script.includes('name==="tools"') || script.includes('name==="tools"'),
  "Workspace router must initialize and discover the Tools workspace.");
assert(script.includes('data-workspace==="tools"') || script.includes('b.dataset.workspace===name'),
  "Tools navigation state must be synchronized with the active workspace.");
assert(script.includes('kerno-help') && script.includes("data-help"),
  "Contextual help icons must be available in settings / build UI.");
assert(script.includes("KERNO_GLOSSARY") && script.includes("Pairing token"),
  "Operating-system glossary and pairing instructions are missing.");

for (const method of ["discover", "commandPromptDiagnostics", "openCommandPrompt"]) {
  assert(localClient.includes("async function " + method + "("),
    "Missing Local Service client method: " + method);
  assert(localClient.includes("    " + method + ": " + method + ","),
    "Missing Local Service export: " + method);
}

for (const route of [
  "/api/v1/discovery", "/api/v1/host/cmd-diagnostics", "/api/v1/host/terminal/open"
]) {
  assert(agent.includes(route), "Missing Local Service route: " + route);
}
assert(agent.includes("def command_prompt_diagnostics()"), "Fixed CMD diagnostics handler is missing.");
assert(agent.includes("def open_native_command_prompt()"), "Native CMD launcher is missing.");
assert(agent.includes('[cmd, "/d", "/c", "where.exe", executable_name]'),
  "CMD tool lookup must use fixed argument arrays, not shell command strings.");
assert(agent.includes('[cmd, "/d", "/k"]'), "Native CMD must open as a separate user-controlled window.");
assert(!/data\.get\(["']command["']\)/.test(agent),
  "Local Service must not accept arbitrary browser-provided command strings.");
assert(agent.includes('normalized != "x86_64-elf"'), "Compiler ABI validation must reject host-target GCC triples.");
assert(agent.includes("def validate_native_toolchain(") && agent.includes("verify_elf64_object"), "Native toolchain must run real freestanding C/C++/NASM ABI smoke probes.");
assert(agent.includes("def qemu_capabilities(") && agent.includes("def choose_qemu_acceleration("), "QEMU capability-aware acceleration selection is missing.");
assert(agent.includes("def windows_tool_directories(") && agent.includes("def tool_environment("), "Windows/MSYS2 tool discovery and runtime PATH support are missing.");

assert(css.includes(".kerno-help::after"), "Hover explanation styling is missing.");
assert(css.includes(".tool-asset-grid") && css.includes(".local-service-guide"),
  "Tools workspace styles are incomplete.");
assert(css.includes(".troubleshooting-grid"), "Local Service troubleshooting layout is missing.");
assert(script.includes("const TOOL_ASSET_PAGE_SIZE = 48") && script.includes("filtered.slice(startIndex,startIndex+TOOL_ASSET_PAGE_SIZE)"), "Asset rendering must be paginated for large catalogues.");
assert(html.includes('id="toolAssetPagination"'), "Asset catalogue pagination controls are missing.");

global.window = {};
require(path.join(__dirname, "..", "assets", "catalog.js"));
const assets = global.window.KERNO_ASSET_CATALOG;
assert(Array.isArray(assets) && assets.length >= 50, "Curated catalogue must contain at least 50 reviewed references.");
const assetIds = assets.map(asset => asset.id);
assert(new Set(assetIds).size === assetIds.length, "Catalogue has duplicate IDs.");
for (const asset of assets) {
  assert(asset.title && asset.description && asset.category && asset.tags,
    "Catalogue item is missing required searchable metadata: " + (asset.id || "unknown"));
  assert(["snippet", "cpu", "hardware", "tool"].includes(asset.category),
    "Unknown catalogue category: " + asset.category);
  if (asset.category === "snippet") {
    assert(asset.kind === "code" && asset.content && asset.path,
      "Code snippets need an explicit path and source content: " + asset.id);
  }
}

console.log("Tools integration audit passed: " + ids.length + " unique UI IDs, " +
  assets.length + " catalogue records, glossary, CMD bridge, secure pairing and Build preflight.");
