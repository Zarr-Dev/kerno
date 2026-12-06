const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const workbench = fs.readFileSync("ide-workbench.js", "utf8");
const css = fs.readFileSync("ide-workbench.css", "utf8");
function assert(value, message) { if (!value) throw new Error(message); }
assert(html.includes('href="./ide-workbench.css"'), "Workbench stylesheet must be loaded.");
assert(html.includes('src="./ide-workbench.js"'), "Workbench module must be loaded after the app.");
for (const name of ["emulator","console","build","terminal"]) assert(workbench.includes('data-kerno-tool="'+name+'"'), "Tool icon missing: "+name);
assert(!workbench.includes("kerno-ide-dock-tabs") && !workbench.includes("data-dock-tab"), "Runtime tools must not be displayed as text tabs.");
for (const id of ["machineViewport","serialOutput","buildLog","cmdDiagnosticsOutput","startQemuButton","runCmdDiagnosticsButton","openNativeCmdButton"]) assert(workbench.includes('"'+id+'"'), "Missing real existing runtime surface: "+id);
assert(workbench.includes("function closePanel()") && workbench.includes("function activate(name,allowToggle=true)") && workbench.includes("if(allowToggle&&activeTool===name)"), "Tool icons must toggle windows open and closed.");
assert(workbench.includes("kerno-ide-dock-resizer") && workbench.includes("pointerdown") && workbench.includes("ArrowLeft"), "Right dock must be resizable with pointer and keyboard.");
assert(script.includes('show("app")'), "Opening a project must enter the usable browser IDE.");
assert(script.includes('function openProject()') || script.includes('async function openProject()'), "Project opening function must remain present.");
assert(css.includes("kerno-ide-toolrail") && css.includes(".kerno-ide-dock.is-open") && css.includes("overflow-x:auto"), "Icon rail, on-demand dock and scrollable editor tabs need styles.");
assert(workbench.includes("Fixed, permission-checked host diagnostics") && workbench.includes("not in the browser"), "Terminal UI must retain the permission-checked native execution boundary.");
assert(workbench.includes("restoreLegacy") && workbench.includes("window.KernoWorkbenchMove") && script.includes("if(window.KernoWorkbenchMove)window.KernoWorkbenchMove(name)"), "Switching workspace must restore its original runtime panels.");
console.log("Kerno workbench audit passed: icon rail, on-demand panels, resizable dock, existing runtime surfaces and terminal boundary.");
