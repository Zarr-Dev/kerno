const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8"),script=fs.readFileSync("script.js","utf8"),css=fs.readFileSync("styles.css","utf8"),workbench=fs.readFileSync("ide-workbench.js","utf8");
function assert(value,message){if(!value)throw new Error(message);}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),dupes=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
assert(!dupes.length,"Duplicate IDs: "+dupes.join(", "));
for(const id of ["accountScreen","accountFields","hubAccountButton","hubRailAccountButton","appAccountButton","hubWorkflowTitle","hubToolchainButton","sourceNewFileForm","sourceNewFilePath","sourceTabsScrollLeft","sourceTabsScrollRight","sourceSidebarResizer"])assert(ids.includes(id),"Missing UX element "+id);
assert(script.includes("function openAccountSettings(from)")&&script.includes('show("account")')&&script.includes('const host=isAccount?$("#accountFields"):$("#settingsFields")'),"Dedicated Account route and render target are missing.");
assert(!html.includes('class="settings-nav-item" data-category="account"'),"Account should stay separate from general Settings.");
assert(html.includes("YOUR FIRST KERNEL")&&html.includes('data-guide-stage="2"')&&html.includes('data-guide-stage="4"')&&html.includes('data-guide-stage="6"')&&html.includes('data-guide-stage="8"'),"Home learning journey is incomplete.");
assert(script.includes("async function commitNewSourceFile(event)")&&!script.includes('promptInApp("Enter a relative path for the new source file."'),"New-file creation must not open a modal.");
assert(script.includes("b.draggable=true")&&script.includes('addEventListener("drop"')&&script.includes("state.tabs.splice"),"Open tabs must support drag reordering.");
assert(script.includes('scrollBy({left:-280')&&script.includes('scrollBy({left:280'),"Open tabs must be horizontally scrollable.");
assert(script.includes("function bindSourceSidebarResizer()")&&script.includes("setPointerCapture"),"File Explorer splitter is not interactive.");
assert(script.includes('$("#hubAccountButton").onclick=()=>openAccountSettings("hub")')&&script.includes('$("#appAccountButton").onclick=()=>openAccountSettings("app")'),"Account buttons are not wired.");
assert(css.includes(".hub-rail-button[data-tooltip]::after")&&css.includes(".hub-workflow-steps"),"Hover labels and Home guide need styling.");
assert(css.includes(".source-sidebar-resizer")&&css.includes(".source-tabs-shell")&&css.includes(".source-new-file-form"),"Editor layout styles are incomplete.");
assert(css.includes("grid-template-columns:minmax(0,1fr) minmax(0,.94fr)")&&css.includes(".auth-screen{overflow:hidden!important}"),"Desktop auth screen needs compact no-page-scroll layout.");
assert(workbench.includes("Fixed, permission-checked host diagnostics")&&workbench.includes("not in the browser"),"Terminal security boundary must remain documented.");
console.log("Workspace UX audit passed.");
