const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const workbench = fs.readFileSync("ide-workbench.js", "utf8");
const css = fs.readFileSync("ide-workbench.css", "utf8");
function assert(value, message) { if (!value) throw new Error(message); }
assert(html.includes('href="./ide-workbench.css"'), "Workbench stylesheet must be loaded.");
assert(html.includes('src="./ide-workbench.js"'), "Workbench module must be loaded after the app.");
assert(workbench.includes('data-dock-tab="emulator"') && workbench.includes('data-dock-tab="console"') && workbench.includes('data-dock-tab="build"') && workbench.includes('data-dock-tab="terminal"'), "All integrated tool tabs must exist.");
for (const id of ["machineViewport","serialOutput","buildLog","cmdDiagnosticsOutput","startQemuButton","runCmdDiagnosticsButton","openNativeCmdButton"]) assert(workbench.includes('"'+id+'"'), "Missing real existing runtime surface: "+id);
assert(script.includes('show("app")'), "Opening a project must enter the usable browser IDE.");
assert(script.includes('function openProject()') || script.includes('async function openProject()'), "Project opening function must remain present.");
assert(css.includes("resize:horizontal") && css.includes("overflow-x:auto"), "Dock and tab strip must be resizable/scrollable.");
assert(css.includes("flex:0 0 auto;width:390px") && css.includes("resize:horizontal"), "Resizing the dock must change its actual flex width, not only its overflow area.");
assert(workbench.includes("arbitrary shell commands are not executed"), "Do not imply unsafe browser-side shell execution.");
assert(workbench.includes("restoreLegacy") && workbench.includes("window.KernoWorkbenchMove") && script.includes("if(window.KernoWorkbenchMove)window.KernoWorkbenchMove(name)"), "Switching to Machine, Tools or Build must restore their original runtime panels.");
console.log("Kerno workbench audit passed: editor dock, real runtime surfaces, resizable layout and terminal boundary.");
