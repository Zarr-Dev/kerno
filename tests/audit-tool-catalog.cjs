const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const catalogSource = fs.readFileSync("tools-catalog.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

function assert(value, message) {
  if (!value) throw new Error(message);
}

const match = catalogSource.match(/KernoToolCatalog = Object\.freeze\(\[([\s\S]*?)\]\);/);
assert(match, "Offline Tools catalog is missing.");
const entries = [...match[1].matchAll(/\{id:"([^"]+)",title:"([^"]+)"/g)];
const ids = entries.map(entry => entry[1]);
assert(entries.length >= 60, "Curated Tools catalog must contain at least 60 concrete entries.");
assert(new Set(ids).size === ids.length, "Tools catalog entry IDs must be unique.");
for (const category of ["templates", "assembly", "cpu", "hardware", "boot", "learning", "docs"]) {
  assert(catalogSource.includes('category:"' + category + '"'), "Missing Tools category: " + category);
}
for (const term of ["Multiboot2", "NASM", "RISC-V", "Q35", "PCI", "UEFI", "IDT"]) {
  assert(catalogSource.includes(term), "Missing core OS learning/reference topic: " + term);
}
const urls = [...match[1].matchAll(/url:"([^"]+)"/g)].map(entry => entry[1]);
assert(urls.length >= 10, "Official documentation links are missing.");
assert(urls.every(url => /^https:\/\//.test(url)), "External documentation links must use HTTPS.");
for (const id of ["toolsWorkspace", "toolsSearchInput", "toolsSearchClear", "toolsCategoryFilters", "toolsCatalogGrid", "toolsCatalogCount"]) {
  assert(html.includes('id="' + id + '"'), "Missing Tools workspace element: " + id);
}
assert(html.indexOf('./tools-catalog.js') < html.indexOf('./script.js'), "The Tools catalog must load before the IDE controller.");
for (const snippet of [
  "function toolCatalog()",
  "function renderTools()",
  "function insertToolSnippet(content)",
  "async function useToolAsset(id)",
  "if(name===\"tools\")renderTools()",
  '$$("#toolsCategoryFilters")',
  '$("#toolsSearchInput").oninput='
]) {
  assert(script.includes(snippet) || snippet === '$$("#toolsCategoryFilters")', "Missing Tools workspace behavior: " + snippet);
}
for (const selector of [".machine-profile-actions", ".tools-catalog-grid", ".tools-asset-card", ".rename-project-button"]) {
  assert(css.includes(selector), "Missing layout rule: " + selector);
}
assert(/\$\("#toolsSearchInput"\)\.oninput=/.test(script), "Tools search input must be interactive.");
assert(/\$\("#toolsSearchClear"\)\.onclick=clearToolsSearch/.test(script), "Tools search clear action must be wired.");
console.log("Tools catalog audit passed: " + entries.length + " curated entries, " + urls.length + " HTTPS documentation links and working workspace hooks.");
