const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const bridge = fs.readFileSync("local-agent.js", "utf8");
const agent = fs.readFileSync("local-agent/local_agent.py", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

function assert(value, message) {
  if (!value) throw new Error(message);
}

for (const id of [
  "isoImportInput",
  "chooseIsoImportButton",
  "importIsoButton",
  "launchImportedIsoButton",
  "isoImportSelectedFile",
  "isoImportReport"
]) {
  assert(html.includes('id="' + id + '"'), "Missing ISO import UI control: " + id);
}
for (const snippet of [
  "function setPendingIsoFile(file)",
  "function renderIsoImportReport(report,artifact)",
  "async function importSelectedIso()",
  "async function launchImportedIso()",
  "renderArtifactDownload(result.artifact)",
  "Entry detected · QEMU test required",
  "Entry terdeteksi · perlu uji QEMU",
  'KernoLocalService.importIso(pendingIsoFile,state.project.id)',
  'requestPayload.buildArtifact=state.isoArtifact',
  '$(\"#chooseIsoImportButton\").onclick=',
  '$(\"#importIsoButton\").onclick=importSelectedIso',
  '$(\"#launchImportedIsoButton\").onclick=launchImportedIso',
  "function localServiceGuidance(error)",
  "The running Local Agent does not provide the ISO import endpoint",
  "logicalBlockSizeBytes",
  "report.fileCount",
  "Token pairing belum diisi"
]) {
  assert(script.includes(snippet), "Missing ISO/local-service browser behavior: " + snippet);
}
for (const snippet of [
  "async function importIso(file, projectId)",
  '"/api/v1/iso/import"',
  '"X-Kerno-Project-Id"',
  "const maxBytes = 8 * 1024 * 1024 * 1024;"
]) {
  // The size-limit copy is in the bridge, while the API route constant is
  // enforced by the local agent.
  assert(bridge.includes(snippet), "Missing local-agent browser bridge behavior: " + snippet);
}
for (const snippet of [
  "def origin_allowed(origin: str)",
  "kerno-[a-z0-9-]+-zarr-devs-projects",
  "logical block size must be 2048 bytes",
  "def inspect_iso_image(",
  "def receive_iso_import(",
  "def persist_artifact_metadata(metadata: dict)",
  "def restore_artifact_registry()",
  "restore_artifact_registry()",
  'boot_candidate = record.get("kind") != "imported-iso"',
  "persist_artifact_metadata(metadata)",
  "RUNTIME.get(\"artifact_id\") == artifact_id",
  "different ISO artifact",
  'path == "/api/v1/iso/import"',
  "MAX_ISO_IMPORT_BYTES",
  '"kind": "imported-iso"',
  'metadata.get("kind") == "imported-iso"',
  "imported_report[\"bootableBios\"]",
  "boot_image_sector_count",
  "boot_image_lba * 2048 + boot_image_bytes <= size",
  "bootImageSectorCount512",
  "hashlib.sha256()",
  "X-Kerno-Project-Id"
]) {
  assert(agent.includes(snippet), "Missing ISO backend validation: " + snippet);
}
assert(agent.includes('self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Kerno-Token, X-Kerno-Filename, X-Kerno-Project-Id")'),
  "ISO upload custom headers must be covered by the CORS preflight response.");
assert(agent.includes('MAX_ISO_IMPORT_BYTES = 8 * 1024 * 1024 * 1024'), "ISO import size must be bounded to 8 GiB.");
assert(agent.includes('raise RuntimeError("This ISO is recognized, but it is not marked as an x86 BIOS bootable El Torito image. "'),
  "QEMU must reject recognized data/EFI-only images when the active runtime is BIOS-only.");
for (const selector of [".iso-import-panel", ".iso-import-report", ".iso-import-summary-grid", ".iso-import-file-list"]) {
  assert(css.includes(selector), "Missing ISO import layout rule: " + selector);
}
assert(/MAX_ISO_IMPORT_BYTES/.test(agent) && /remaining = length[\s\S]*?self\.rfile\.read\(min\(1024 \* 1024, remaining\)\)/.test(agent),
  "ISO uploads must be streamed in bounded chunks instead of read into one large buffer.");
console.log("ISO import audit passed: UI, browser bridge, project-bound streaming API, origin policy, ISO9660/El Torito checks and BIOS QEMU gate.");
