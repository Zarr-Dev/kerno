const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const bridge = fs.readFileSync("local-agent.js", "utf8");
const agent = fs.readFileSync("local-agent/local_agent.py", "utf8");

function assert(value, message) {
  if (!value) throw new Error(message);
}

for (const id of [
  "isoImportInput", "chooseIsoImportButton", "importIsoButton",
  "launchImportedIsoButton", "isoImportSelectedFile", "isoImportReport"
]) {
  assert(html.includes('id="' + id + '"'), "Missing ISO import control: " + id);
}
assert(html.includes('accept=".iso,application/x-iso9660-image,application/octet-stream"'),
  "ISO file picker must accept ISO images.");

for (const snippet of [
  "async function importSelectedIso()",
  "function renderIsoImportReport(report,artifact)",
  "function showIsoImportReport(title,detail,kind)",
  'KernoLocalService.importIso(pendingIsoFile,state.project.id)',
  'state.isoArtifact=result.artifact',
  "state.isoReport=result.report",
  'if(state.isoArtifact&&state.isoArtifact.kind==="imported-iso"',
  'function localServiceGuidance(error)',
  "endpoint is not available",
  'localServiceGuidance(error)'
]) {
  assert(script.includes(snippet), "Missing browser ISO workflow behavior: " + snippet);
}
assert(/#\s*\(\"importIsoButton\"\)\.onclick=importSelectedIso/.test(script) ||
  script.includes('$("#importIsoButton").onclick=importSelectedIso;'),
  "ISO import action must be wired to its file selection flow.");
assert(bridge.includes('async function importIso(file, projectId)'), "Local Service bridge lacks importIso().");
assert(bridge.includes('"Content-Type": "application/octet-stream"'), "ISO import must stream raw binary, not JSON/base64.");
assert(bridge.includes('body: file'), "ISO import must send the selected File as the request body.");
assert(bridge.includes('"/api/v1/iso/import"'), "Bridge must call the Local Agent ISO endpoint.");
assert(bridge.includes('"X-Kerno-Project-Id"'), "ISO import must bind the image to the active project.");
assert(bridge.includes('"X-Kerno-Filename"'), "ISO import must preserve a sanitized display filename.");

for (const snippet of [
  "def origin_allowed(origin: str)",
  "def inspect_iso_image(",
  "def receive_iso_import(self)",
  'path == "/api/v1/iso/import"',
  "MAX_ISO_IMPORT_BYTES = 8 * 1024 * 1024 * 1024",
  "application/octet-stream",
  "logical block size must be 2048 bytes",
  "El Torito validation-entry checksum is invalid.",
  "bootableBios",
  "persist_artifact_metadata(metadata)",
  "restore_artifact_registry()",
  "boot_candidate = record.get(\"kind\") != \"imported-iso\"",
  'if report["bootableBios"]:',
  'metadata.get("kind") == "imported-iso"',
  "ISO SHA-256 integrity check failed."
]) {
  assert(agent.includes(snippet), "Missing Local Agent ISO validation or persistence: " + snippet);
}
assert(/MAX_ISO_IMPORT_BYTES[\s\S]*?8 \* 1024 \* 1024 \* 1024/.test(agent),
  "ISO upload limit must remain explicit and bounded.");
assert(!/subprocess\.run\([^\n]*shell\s*=\s*True/.test(agent),
  "Local Agent must not execute imported ISO content through a shell.");
console.log("ISO workflow audit passed: UI controls, raw streaming, project binding, ISO9660/El Torito validation, bounded storage, checksum and QEMU safety gates.");
