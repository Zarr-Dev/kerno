const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const script=fs.readFileSync("script.js","utf8");
const styles=fs.readFileSync("styles.css","utf8");
function assert(value,message){if(!value)throw new Error(message);}
for(const id of ["sourceTree","machineWorkspace","machineViewport","machineProfilesList","machineControls","settingsDescription"]) {
  if(id==="machineControls")assert(html.includes('class="machine-controls"'),"Machine controls container is missing.");
  else assert(html.includes('id="'+id+'"'),"Missing required UI node: "+id);
}
for(const token of ["application/x-kerno-project-file","function bindSourceTreeDnD(host)","async function moveProjectFile(","async function importDroppedFiles(","function isCriticalProjectPath("])assert(script.includes(token),"Missing drag/drop safety function: "+token);
assert(script.includes("A file with that name already exists. Kerno will not overwrite it."),"Internal file move must never overwrite an existing file.");
assert(script.includes("Move a critical OS file?")&&script.includes("Import into a critical OS folder?"),"Critical boot/linker paths must prompt before moving/importing.");
assert(script.includes("state.tabs=state.tabs.map(path=>path===source?destination:path)")&&script.includes("if(state.splitFile===source)state.splitFile=destination"),"Move must preserve active and split editor file references.");
assert(script.includes("const orphan=window.monaco.editor.getModel(uri)")&&script.includes("orphan.dispose()"),"Reopened or moved files must not reuse an obsolete Monaco model listener.");
assert(script.includes('help.dataset.help=description;help.title=description;')&&script.includes('const help=$(".kerno-help",viewport),description=msg||tr("connectQemuPrompt")'),"Dynamic Machine status text must remain inside contextual tooltips.");
assert(script.includes("application/x-kerno-project-file")&&script.includes("event.dataTransfer.dropEffect=internal?\"move\":\"copy\""),"Tree must distinguish internal moves from external imports.");
assert(script.includes("if(!isAccount){")&&script.includes("help.dataset.help=description"),"Settings category descriptions must be compact help icons.");
assert(script.includes("const row=(label,description,control)=>")&&script.includes("data-help=\"'+esc(description)+'\"")&&!script.includes("'+description+'</small></div><div class=\"setting-control\""),"Setting descriptions must be accessible through help icons, not full-width text.");
assert(script.includes("const group=(title,content,subtitle=\"\")")&&script.includes("subtitle?help(title,subtitle)"),"Settings section explanations must use contextual help icons.");
for(const id of ["machineControlNote","machineMemoryInput","machineVcpusInput","machineAccelerationSelect"])assert(html.includes('id="'+id+'"')||html.includes('for="'+id+'"'),"Machine configuration control missing: "+id);
assert(/class="[^"]*machine-control-help[^"]*"/.test(html)&&html.includes('class="machine-heading-title"')&&html.includes('data-help="Displays the active QEMU guest.'),"Machine descriptions must be compact contextual help.");
assert(styles.includes(".machine-layout{height:100%;min-height:0;grid-template-columns:minmax(0,1fr) minmax(330px,370px)}"),"Machine display needs a wider hardware panel.");
assert(styles.includes(".tree-folder.is-drop-target")&&styles.includes(".source-tree.is-root-drop-target"),"Explorer needs visible drag destination feedback.");
assert(styles.includes(".settings-description-help")&&styles.includes(".setting-copy small{display:none!important}"),"Settings explanatory text should collapse to the help icon.");
assert(styles.includes(".kerno-help::after")&&styles.includes(".machine-viewport{flex:1 1 320px"),"Tooltip and expanded machine viewport styling missing.");
console.log("File drag/drop, critical-path safety, Machine workspace and contextual-help audit passed.");
