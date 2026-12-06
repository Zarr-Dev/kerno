(function(){
"use strict";
function mountKernoWorkbench(){
 const source=document.getElementById("sourceWorkspace");
 if(!source||source.dataset.workbenchMounted==="true")return;
 if(!source.querySelector(".source-editor-area"))return;
 source.dataset.workbenchMounted="true";
 source.classList.add("kerno-workbench");
 const dock=document.createElement("aside");
 dock.className="kerno-ide-dock";dock.id="kernoIdeDock";
 dock.setAttribute("aria-label","Integrated runtime tools");
 dock.innerHTML=
 '<div class="kerno-ide-dock-head"><span class="kerno-ide-dock-title">KERNO TOOL WINDOWS</span><span class="kerno-ide-dock-status" id="kernoDockStatus">Runtime not connected</span></div>'+
 '<div class="kerno-ide-dock-tabs" role="tablist" aria-label="IDE tool windows">'+
 '<button class="kerno-ide-dock-tab" type="button" role="tab" data-dock-tab="emulator" aria-selected="true">▣ Emulator</button>'+
 '<button class="kerno-ide-dock-tab" type="button" role="tab" data-dock-tab="console" aria-selected="false">≋ Console</button>'+
 '<button class="kerno-ide-dock-tab" type="button" role="tab" data-dock-tab="build" aria-selected="false">⚒ Build</button>'+
 '<button class="kerno-ide-dock-tab" type="button" role="tab" data-dock-tab="terminal" aria-selected="false">› Terminal / CMD</button></div>'+
 '<section class="kerno-ide-dock-panel is-active" role="tabpanel" data-dock-panel="emulator" aria-label="QEMU emulator">'+
 '<div id="kernoDockMachineStatus"></div><div id="kernoDockMachineViewport"></div>'+
 '<div class="kerno-ide-dock-actions" id="kernoDockMachineActions"></div>'+
 '<p class="kerno-dock-note">Live guest display comes from your paired Kerno Local Service and QEMU process. The browser does not simulate a running guest.</p></section>'+
 '<section class="kerno-ide-dock-panel" role="tabpanel" data-dock-panel="console" aria-label="Serial console">'+
 '<p class="kerno-dock-note">COM1 serial output streamed from the active QEMU guest.</p><div id="kernoDockSerial"></div></section>'+
 '<section class="kerno-ide-dock-panel" role="tabpanel" data-dock-panel="build" aria-label="Build output">'+
 '<p class="kerno-dock-note">Native build logs and artifact validation returned by the local runtime.</p><div id="kernoDockBuild"></div></section>'+
 '<section class="kerno-ide-dock-panel" role="tabpanel" data-dock-panel="terminal" aria-label="Host terminal and diagnostics">'+
 '<p class="kerno-dock-note">Kerno exposes fixed, permission-checked host diagnostics. Open the native Windows CMD for interactive shell work; arbitrary shell commands are not executed by the website.</p>'+
 '<div class="kerno-ide-dock-actions" id="kernoDockTerminalActions"></div><div id="kernoDockTerminal"></div></section>';
 source.appendChild(dock);
 const origins=new Map();
 function relocate(node,target){
  if(!node||!target)return;
  if(!origins.has(node))origins.set(node,{parent:node.parentElement,next:node.nextSibling});
  target.appendChild(node);
 }
 function restore(node){
  const origin=origins.get(node);if(!origin||!origin.parent)return;
  if(origin.next&&origin.next.parentNode===origin.parent)origin.parent.insertBefore(node,origin.next);
  else origin.parent.appendChild(node);
 }
 const machine=document.getElementById("machineWorkspace");
 const status=machine&&machine.querySelector(".machine-status");
 const viewport=document.getElementById("machineViewport");
 const serial=document.getElementById("serialOutput");
 const serialBox=serial&&serial.closest(".machine-console");
 const buildLog=document.getElementById("buildLog");
 const buildBox=buildLog&&buildLog.closest(".build-log-panel");
 const cmdOutput=document.getElementById("cmdDiagnosticsOutput");
 const cmdBox=cmdOutput&&cmdOutput.closest(".cmd-report-panel");
 const machineNodes=[status,viewport,serialBox,...["connectLocalServiceButton","startQemuButton","stopQemuButton","machineControlNote"].map(id=>document.getElementById(id))].filter(Boolean);
 const buildNodes=[buildBox].filter(Boolean);
 const terminalNodes=[cmdBox,...["runCmdDiagnosticsButton","openNativeCmdButton","copyCmdChecksToolsButton"].map(id=>document.getElementById(id))].filter(Boolean);
 function mountDock(){
  relocate(status,document.getElementById("kernoDockMachineStatus"));
  relocate(viewport,document.getElementById("kernoDockMachineViewport"));
  [ "connectLocalServiceButton","startQemuButton","stopQemuButton","machineControlNote" ].forEach(id=>relocate(document.getElementById(id),document.getElementById("kernoDockMachineActions")));
  relocate(serialBox,document.getElementById("kernoDockSerial"));
  relocate(buildBox,document.getElementById("kernoDockBuild"));
  relocate(cmdBox,document.getElementById("kernoDockTerminal"));
  ["runCmdDiagnosticsButton","openNativeCmdButton","copyCmdChecksToolsButton"].forEach(id=>relocate(document.getElementById(id),document.getElementById("kernoDockTerminalActions")));
 }
 function restoreLegacy(){
  [...terminalNodes,...buildNodes,...machineNodes].reverse().forEach(restore);
  window.dispatchEvent(new Event("resize"));
 }
 window.KernoWorkbenchMove=function(name){if(name==="source")mountDock();else restoreLegacy();};
 mountDock();
 const statusText=document.getElementById("qemuStatusText");
 function refreshStatus(){const el=document.getElementById("kernoDockStatus");if(el&&statusText)el.textContent=statusText.textContent||"Runtime status";}
 if(statusText&&window.MutationObserver)new MutationObserver(refreshStatus).observe(statusText,{childList:true,characterData:true,subtree:true});
 refreshStatus();
 function activate(name){
  dock.querySelectorAll("[data-dock-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.dockTab===name)));
  dock.querySelectorAll("[data-dock-panel]").forEach(p=>p.classList.toggle("is-active",p.dataset.dockPanel===name));
  if(name==="emulator")window.dispatchEvent(new Event("resize"));
 }
 dock.querySelectorAll("[data-dock-tab]").forEach(b=>b.addEventListener("click",()=>activate(b.dataset.dockTab)));
 const appActions=document.querySelector("#appScreen .app-actions");
 if(appActions){
  const focus=document.createElement("button");focus.className="tool-button";focus.type="button";focus.id="kernoFocusModeButton";focus.textContent="Focus IDE";
  focus.addEventListener("click",()=>{
   const active=document.getElementById("appScreen").classList.toggle("kerno-ide-focus");
   focus.textContent=active?"Exit Focus":"Focus IDE";
   if(active){
    const exit=document.createElement("button");exit.type="button";exit.className="kerno-ide-focus-exit";exit.textContent="Exit Focus · Esc";exit.id="kernoFocusExit";
    exit.addEventListener("click",()=>{document.getElementById("appScreen").classList.remove("kerno-ide-focus");exit.remove();focus.textContent="Focus IDE";});
    document.body.appendChild(exit);
   }else{const exit=document.getElementById("kernoFocusExit");if(exit)exit.remove();}
   window.dispatchEvent(new Event("resize"));
  });
  appActions.insertBefore(focus,appActions.firstChild);
 }
 document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&document.getElementById("appScreen").classList.contains("kerno-ide-focus")){
   document.getElementById("appScreen").classList.remove("kerno-ide-focus");
   const exit=document.getElementById("kernoFocusExit");if(exit)exit.remove();
   const focus=document.getElementById("kernoFocusModeButton");if(focus)focus.textContent="Focus IDE";
   window.dispatchEvent(new Event("resize"));
  }
  if(event.altKey&&event.ctrlKey&&["1","2","3","4"].includes(event.key)){
   event.preventDefault();activate(({1:"emulator",2:"console",3:"build",4:"terminal"})[event.key]);
  }
 });
 if("ResizeObserver" in window)new ResizeObserver(()=>window.dispatchEvent(new Event("resize"))).observe(dock);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountKernoWorkbench,{once:true});
else mountKernoWorkbench();
})();