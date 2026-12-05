const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const baseSource = fs.readFileSync("tools-catalog.js", "utf8");
const expandedSource = fs.readFileSync("tools-catalog-expanded.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

function assert(value, message) {
  if (!value) throw new Error(message);
}

// Execute both data packs exactly as the browser loads them.
const context = vm.createContext({});
vm.runInContext(baseSource, context, { filename: "tools-catalog.js" });
const baseCount = context.KernoToolCatalog?.length || 0;
vm.runInContext(expandedSource, context, { filename: "tools-catalog-expanded.js" });
const entries = Array.from(context.KernoToolCatalog || []);
const categories = Array.from(context.KernoToolCategories || []);
const ids = entries.map(entry => entry.id);

assert(baseCount >= 60, "Base Tools catalog must retain its original curated entries.");
assert(entries.length >= 200, "Expanded Tools library must contain at least 200 concrete records.");
assert(new Set(ids).size === ids.length, "Combined Tools catalog IDs must be unique.");
assert(entries.every(entry => entry.title && entry.category && entry.summary), "Every catalog entry needs a title, category and summary.");
assert(context.KernoToolCatalogMeta?.totalCount === entries.length, "Catalog metadata must match the enriched catalog.");
assert(entries.every(entry => entry.detailId && entry.detailEn && entry.fileExtension), "Every Tools asset must explain its category, language and file extension.");
const assemblyReferences = entries.filter(entry => entry.category === "assembly" && entry.kind === "reference");
assert(assemblyReferences.length >= 110, "The full x86-64, AArch64 and RISC-V instruction reference sets must remain indexed.");
assert(assemblyReferences.every(entry => entry.exampleCode && entry.filename && entry.filename.endsWith(".md")),
  "Every Assembly reference must include a concrete example and a Markdown project destination.");
assert(entries.filter(entry => entry.category === "assembly" && entry.exampleCode).length >= 110,
  "Assembly examples must cover the three supported reference families.");
assert(entries.some(entry => entry.filename === "kernel.cpp" && entry.fileExtension === ".cpp"), "C++ starter path/extension metadata is missing.");
assert(entries.some(entry => entry.filename === "linker.ld" && entry.fileExtension === ".ld"), "Linker script path/extension metadata is missing.");
assert(entries.some(entry => entry.url && entry.fileExtension === "external"), "External documentation must be identified separately from local files.");
assert(categories.every(entry => entry.label && entry.labelEn), "Every Tools category must have Indonesian and English labels.");
for (const category of ["templates", "assembly", "cpu", "hardware", "boot", "learning", "docs"]) {
  assert(categories.some(entry => entry.id === category), "Missing Tools category: " + category);
  assert(entries.some(entry => entry.category === category), "Category has no assets: " + category);
}
for (const term of ["Multiboot2", "NASM", "RISC-V", "Q35", "PCI", "UEFI", "IDT", "AArch64"]) {
  assert(entries.some(entry => (entry.title + " " + entry.summary + " " + (entry.tags || []).join(" ")).includes(term)),
    "Missing core OS learning/reference topic: " + term);
}
const urls = entries.filter(entry => entry.url).map(entry => entry.url);
assert(urls.length >= 15, "Official documentation links are missing.");
assert(urls.every(url => /^https:\/\//.test(url)), "External documentation links must use HTTPS.");
assert(entries.some(entry => entry.category === "assembly" && entry.title.includes("A64")), "AArch64 instruction reference entries are missing.");
assert(entries.some(entry => entry.category === "assembly" && entry.title.includes("RISC-V")), "RISC-V instruction reference entries are missing.");
assert(entries.some(entry => entry.category === "hardware" && entry.title.includes("NVMe")), "NVMe hardware reference is missing.");

for (const id of ["toolsWorkspace", "toolsSearchInput", "toolsSearchClear", "toolsCategoryFilters", "toolsCatalogGrid", "toolsCatalogCount", "toolsLoadMoreButton"]) {
  assert(html.includes('id="' + id + '"'), "Missing Tools workspace element: " + id);
}
const baseTag = html.indexOf('./tools-catalog.js');
const expandedTag = html.indexOf('./tools-catalog-expanded.js');
const controllerTag = html.indexOf('./script.js');
assert(baseTag >= 0 && expandedTag > baseTag && controllerTag > expandedTag,
  "Load the base catalog, expanded catalog, then IDE controller in that order.");
for (const snippet of [
  "function toolCatalog()",
  "function renderTools()",
  "function toolAssetFilePath(item)",
  "function renderToolAssetDetails(item,card,idLocale)",
  "const detail=idLocale?item.detailId:item.detailEn;",
  "const extension=item.fileExtension||toolAssetExtension(toolAssetFilePath(item));",
  "String.fromCharCode(96)",
  "function insertToolSnippet(content)",
  "async function useToolAsset(id)",
  "if(name===\"tools\")renderTools()",
  '$("#toolsSearchInput").oninput=',
  '$("#toolsSearchClear").onclick=clearToolsSearch',
  "const TOOLS_PAGE_SIZE = 30;",
  "matches.slice(0,visibleCount)",
  'item.titleId:item.titleEn',
  'item.contentId:item.contentEn',
  '$("#toolsLoadMoreButton").onclick='
]) {
  assert(script.includes(snippet), "Missing Tools workspace behavior: " + snippet);
}
for (const selector of [".machine-profile-actions", ".tools-catalog-grid", ".tools-asset-card", ".tools-load-more-row", ".tools-asset-details", ".tools-detail-path", ".iso-import-panel", ".iso-import-report", ".rename-project-button"]) {
  assert(css.includes(selector), "Missing layout rule: " + selector);
}
assert(/\$\("#toolsSearchInput"\)\.oninput=/.test(script), "Tools search input must be interactive.");
assert(/\$\("#toolsSearchClear"\)\.onclick=clearToolsSearch/.test(script), "Tools search clear action must be wired.");
assert(/\$\("#toolsLoadMoreButton"\)\.onclick=/.test(script), "Tools progressive loading action must be wired.");
assert(script.includes("Technical details"), "Saved references must include technical details.");
assert(script.includes("Project file location"), "Saved references must identify the project destination.");
assert(script.includes('notify(item.kind==="guide"?"Catatan belajar dibuat":item.kind==="reference"?"Catatan referensi dibuat":"Template ditambahkan",created);switchWorkspace("source")'), "Creating a Tools asset must return to Source so the new file is visible.");
assert(script.includes('notify("Snippet disisipkan",item.title+" → "+state.activeFile);switchWorkspace("source")'), "Inserting a Tools snippet must return to the active editor workspace.");
assert(script.includes("toolAssetFilePath(item)"), "Saved reference notes must use the resolved project path.");
console.log("Tools catalog audit passed: " + baseCount + " base entries + " + (entries.length - baseCount) +
  " expanded entries = " + entries.length + ", with " + urls.length + " HTTPS documentation links and paginated workspace hooks.");
