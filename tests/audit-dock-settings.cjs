const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const script=fs.readFileSync("script.js","utf8");
const workbench=fs.readFileSync("ide-workbench.js","utf8");
const dockCss=fs.readFileSync("ide-workbench.css","utf8");
const styles=fs.readFileSync("styles.css","utf8");
function assert(value,message){if(!value)throw new Error(message);}
for(const id of ["toggleSourceSidebarButton","sourceSidebarResizer","sourceTabsScrollLeft","sourceTabsScrollRight","settingsDraftStatus","saveSettingsButton"])assert(html.includes('id="'+id+'"'),"Missing UI control "+id);
assert(script.includes("function updateSourceTabScrollButtons()")&&script.includes("function bindSourceSidebarResizer()"),"Explorer and source-tab navigation helpers are missing.");
assert(script.includes('left.style.visibility=overflow?"visible":"hidden"')&&script.includes("updateSourceTabScrollButtons();"),"Source-tab arrow placeholders must preserve the full-width tab strip.");
assert(script.includes("settingsHasChanges()")&&script.includes("requestSettingsExit()")&&script.includes("restoreSettingsBaseline()"),"Settings draft/save/discard lifecycle is incomplete.");
assert(script.includes('cancelValue:"discard"')&&script.includes("dismissValue:null"),"Settings exit dialog must distinguish discard from keeping the editor open.");
assert(script.includes("function applyWorkspaceLayoutSettings()")&&script.includes("KernoWorkbenchSettingsChanged")&&script.includes("KernoWorkbenchDockWidthChanged"),"Workspace settings must be wired into the live dock.");
for(const key of ["explorerVisible","sidebarWidth","dockWidth","dockDefaultPanel","stickyScroll","renderLineHighlight","autoClosingBrackets","formatOnPaste"])assert(script.includes(key),"Missing usable IDE setting "+key);
assert(script.includes('stickyScroll:{enabled:!!state.settings.stickyScroll}')&&script.includes('renderLineHighlight:state.settings.renderLineHighlight'),"Monaco settings do not apply the new editor controls.");
assert(styles.includes(".setting-copy strong")&&styles.includes(".setting-copy small")&&styles.includes(".setting-control"),"Settings title, explanation and control typography need separate styling.");
assert(dockCss.includes(".kerno-ide-toolrail")&&dockCss.includes(".kerno-ide-dock.is-open")&&dockCss.includes(".explorer-collapsed"),"Workbench layout styling missing.");
console.log("Dock, Explorer navigation, Settings draft and editor-preference audit passed.");
