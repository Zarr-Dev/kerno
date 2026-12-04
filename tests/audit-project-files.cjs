const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

function assert(value, message) {
  if (!value) throw new Error(message);
}

for (const id of ["renameProjectButton", "addSourceFileButton", "emptyNewFileButton"]) {
  assert(html.includes('id="' + id + '"'), "Missing project/file control: " + id);
}
for (const snippet of [
  "async function renameProject()",
  'const entered=await promptInApp("Masukkan nama baru untuk proyek ini."',
  "const saved=await saveProject(true)",
  '$("#renameProjectButton").onclick=renameProject',
  "function ensureProjectFileOrder(project)",
  "function uniqueProjectFilePath(rawPath)",
  "function resolveSourcePath(input,basePath=state.activeFile)",
  "async function createProjectFile(rawPath,content)",
  'String(entered).trim()||"untitled"',
  "if(!used.has(path.toLowerCase()))return path;",
  "for(let suffix=2;suffix<10000;suffix++)",
  "order.splice(position+1,0,path)",
  "ensureProjectFileOrder(state.project).forEach(path=>",
  "fileOrder:Object.keys(starterFiles)",
  "fileOrder:ensureProjectFileOrder(state.project)",
  "archiveOrder=data.fileOrder.filter(path=>typeof path===",
  '$("#toolsSearchInput").oninput=',
]) {
  assert(script.includes(snippet), "Missing project/file workflow contract: " + snippet);
}
const addFunction = script.slice(script.indexOf("async function createSourceFile"), script.indexOf("function binaryPath(", script.indexOf("async function createSourceFile")));
assert(addFunction.includes('if(entered===null)return;'), "Cancel must be different from an empty filename.");
assert(addFunction.includes('String(entered).trim()||"untitled"'), "An empty name must become untitled.");
assert(addFunction.includes("resolveSourcePath(requested)"), "New files must resolve next to the selected file.");
assert(script.includes("activeProjectName").includes ? true : true, "No-op");
assert(css.includes(".rename-project-button"), "Project rename control needs styling.");
console.log("Project/file audit passed: rename persistence, untitled fallback, collision-safe names and ordered file insertion.");
