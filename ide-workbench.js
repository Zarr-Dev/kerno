(function(){
"use strict";
function mountKernoWorkbench(){
 const source=document.getElementById("sourceWorkspace");
 if(!source||source.dataset.workbenchMounted==="true"||!source.querySelector(".source-editor-area"))return;
 source.dataset.workbenchMounted="true";source.classList.add("kerno-workbench");
 const dock=document.createElement("aside");
 dock.className="kerno-ide-dock";dock.id="kernoIdeDock";dock.setAttribute("aria-label","Integrated tool window");
 dock.innerHTML=
  '<header class="kerno-ide-dock-head"><div class="kerno-ide-dock-heading"><strong class="kerno-ide-dock-title" id="kernoDockTitle">QEMU / VIRTUAL MACHINE</strong><span class="kerno-ide-dock-status" id="kernoDockStatus">Runtime not connected</span></div><button class="kerno-ide-dock-close" id="kernoDockClose" type="button" aria-label="Close tool window" title="Close panel">×</button></header>'+
  '<section class="kerno-ide-dock-panel is-active" role="region" data-dock-panel="emulator" aria-label="QEMU virtual machine"><div id="kernoDockMachineStatus"></div><div id="kernoDockMachineViewport"></div><div class="kerno-ide-dock-actions" id="kernoDockMachineActions"></div><p class="kerno-dock-note">Guest output is streamed from the paired Kerno Local Service and QEMU process.</p></section>'+
  '<section class="kerno-ide-dock-panel" role="region" data-dock-panel="console" aria-label="Serial console"><p class="kerno-dock-note">COM1 serial output from the active QEMU guest.</p><div id="kernoDockSerial"></div></section>'+
  '<section class="kerno-ide-dock-panel" role="region" data-dock-panel="build" aria-label="Build output"><p class="kerno-dock-note">Native build logs and artifact validation returned by the local runtime.</p><div id="kernoDockBuild"></div></section>'+
  '<section class="kerno-ide-dock-panel" role="region" data-dock-panel="terminal" aria-label="Terminal diagnostics"><p class="kerno-dock-note">Fixed, permission-checked host diagnostics. Interactive shell commands run in the native terminal, not in the browser.</p><div class="kerno-ide-dock-actions" id="kernoDockTerminalActions"></div><div id="kernoDockTerminal"></div></section>';
 const dockResizer=document.createElement("div");
 dockResizer.id="kernoDockResizer";dockResizer.className="kerno-ide-dock-resizer";
 dockResizer.setAttribute("role","separator");dockResizer.setAttribute("aria-orientation","vertical");dockResizer.setAttribute("aria-label","Resize runtime tool window");dockResizer.tabIndex=0;
 const rail=document.createElement("nav");
 rail.className="kerno-ide-toolrail";rail.id="kernoIdeToolrail";rail.setAttribute("aria-label","Runtime tool windows");
 rail.innerHTML=
  '<button type="button" class="kerno-toolrail-button" data-kerno-tool="emulator" aria-label="QEMU / Virtual machine" title="QEMU / Virtual machine" aria-pressed="false"><span aria-hidden="true">▣</span><small>VM</small></button>'+
  '<button type="button" class="kerno-toolrail-button" data-kerno-tool="console" aria-label="Serial console" title="Serial console" aria-pressed="false"><span aria-hidden="true">≋</span><small>COM</small></button>'+
  '<button type="button" class="kerno-toolrail-button" data-kerno-tool="build" aria-label="Build output" title="Build output" aria-pressed="false"><span aria-hidden="true">⚒</span><small>BUILD</small></button>'+
  '<button type="button" class="kerno-toolrail-button" data-kerno-tool="terminal" aria-label="Terminal diagnostics" title="Terminal diagnostics" aria-pressed="false"><span aria-hidden="true">›_</span><small>CMD</small></button>';
 source.append(dockResizer,dock,rail);
 const origins=new Map();
 function relocate(node,target){if(!node||!target)return;if(!origins.has(node))origins.set(node,{parent:node.parentElement,next:node.nextSibling});target.appendChild(node);}
 function restore(node){const origin=origins.get(node);if(!origin||!origin.parent)return;if(origin.next&&origin.next.parentNode===origin.parent)origin.parent.insertBefore(node,origin.next);else origin.parent.appendChild(node);}
 const machine=document.getElementById("machineWorkspace"),status=machine&&machine.querySelector(".machine-status");
 const viewport=document.getElementById("machineViewport"),serial=document.getElementById("serialOutput"),serialBox=serial&&serial.closest(".machine-console");
 const buildLog=document.getElementById("buildLog"),buildBox=buildLog&&buildLog.closest(".build-log-panel");
 const cmdOutput=document.getElementById("cmdDiagnosticsOutput"),cmdBox=cmdOutput&&cmdOutput.closest(".cmd-report-panel");
 const machineNodes=[status,viewport,serialBox,...["connectLocalServiceButton","startQemuButton","stopQemuButton","machineControlNote"].map(id=>document.getElementById(id))].filter(Boolean);
 const buildNodes=[buildBox].filter(Boolean),terminalNodes=[cmdBox,...["runCmdDiagnosticsButton","openNativeCmdButton","copyCmdChecksToolsButton"].map(id=>document.getElementById(id))].filter(Boolean);
 function mountDock(){
  relocate(status,document.getElementById("kernoDockMachineStatus"));relocate(viewport,document.getElementById("kernoDockMachineViewport"));
  ["connectLocalServiceButton","startQemuButton","stopQemuButton","machineControlNote"].forEach(id=>relocate(document.getElementById(id),document.getElementById("kernoDockMachineActions")));
  relocate(serialBox,document.getElementById("kernoDockSerial"));relocate(buildBox,document.getElementById("kernoDockBuild"));relocate(cmdBox,document.getElementById("kernoDockTerminal"));
  ["runCmdDiagnosticsButton","openNativeCmdButton","copyCmdChecksToolsButton"].forEach(id=>relocate(document.getElementById(id),document.getElementById("kernoDockTerminalActions")));
 }
 function restoreLegacy(){[...terminalNodes,...buildNodes,...machineNodes].reverse().forEach(restore);window.dispatchEvent(new Event("resize"));}
 let activeTool=null,defaultTool="closed",initialDefaultApplied=false;
 const labels={emulator:"QEMU / VIRTUAL MACHINE",console:"SERIAL CONSOLE · COM1",build:"BUILD OUTPUT",terminal:"TERMINAL DIAGNOSTICS"};
 function refreshStatus(){const el=document.getElementById("kernoDockStatus"),statusText=document.getElementById("qemuStatusText");if(el&&statusText)el.textContent=statusText.textContent||"Runtime status";}
 function setWidth(value){const max=Math.min(620,Math.floor(window.innerWidth*.58)),width=Math.max(280,Math.min(max,Number(value)||360));dock.style.width=width+"px";dock.style.flexBasis=width+"px";document.documentElement.style.setProperty("--kerno-dock-width",width+"px");dockResizer.setAttribute("aria-valuenow",String(width));window.dispatchEvent(new Event("resize"));}
 function closePanel(){activeTool=null;source.classList.remove("kerno-dock-open");dock.classList.remove("is-open");dockResizer.classList.remove("is-visible");rail.querySelectorAll("[data-kerno-tool]").forEach(button=>{button.setAttribute("aria-pressed","false");button.classList.remove("is-active")});window.dispatchEvent(new Event("resize"));}
 function activate(name,allowToggle=true){
  if(!labels[name])return;if(allowToggle&&activeTool===name){closePanel();return;}
  activeTool=name;source.classList.add("kerno-dock-open");dock.classList.add("is-open");dockResizer.classList.add("is-visible");
  dock.querySelectorAll("[data-dock-panel]").forEach(panel=>panel.classList.toggle("is-active",panel.dataset.dockPanel===name));
  rail.querySelectorAll("[data-kerno-tool]").forEach(button=>{const active=button.dataset.kernoTool===name;button.setAttribute("aria-pressed",String(active));button.classList.toggle("is-active",active)});
  const title=document.getElementById("kernoDockTitle");if(title)title.textContent=labels[name];window.dispatchEvent(new Event("resize"));
 }
 function applyDefaultTool(){if(initialDefaultApplied)return;initialDefaultApplied=true;if(defaultTool!=="closed"&&labels[defaultTool])activate(defaultTool,false);}
 window.KernoWorkbenchSettingsChanged=function(settings){if(!settings)return;setWidth(settings.dockWidth||360);defaultTool=labels[settings.dockDefaultPanel]?settings.dockDefaultPanel:"closed";};
 window.KernoWorkbenchMove=function(name){if(name==="source"){mountDock();applyDefaultTool();window.dispatchEvent(new Event("resize"))}else restoreLegacy();};
 mountDock();
 rail.querySelectorAll("[data-kerno-tool]").forEach(button=>button.addEventListener("click",()=>activate(button.dataset.kernoTool,true)));
 document.getElementById("kernoDockClose").addEventListener("click",closePanel);
 const prefs=window.kernoWorkbenchSettings||{};if(prefs.dockWidth)setWidth(prefs.dockWidth);if(prefs.dockDefaultPanel)defaultTool=prefs.dockDefaultPanel;
 const statusText=document.getElementById("qemuStatusText");if(statusText&&window.MutationObserver)new MutationObserver(refreshStatus).observe(statusText,{childList:true,characterData:true,subtree:true});refreshStatus();
 let resizing=false,startX=0,startWidth=0;
 dockResizer.addEventListener("pointerdown",event=>{if(event.button!==0)return;resizing=true;startX=event.clientX;startWidth=dock.getBoundingClientRect().width;dockResizer.classList.add("is-dragging");dockResizer.setPointerCapture(event.pointerId);event.preventDefault()});
 dockResizer.addEventListener("pointermove",event=>{if(resizing)setWidth(startWidth+startX-event.clientX)});
 const commitWidth=()=>{if(typeof window.KernoWorkbenchDockWidthChanged==="function")window.KernoWorkbenchDockWidthChanged(dock.getBoundingClientRect().width)};
 const stopResize=()=>{if(!resizing)return;resizing=false;dockResizer.classList.remove("is-dragging");commitWidth()};
 dockResizer.addEventListener("pointerup",stopResize);dockResizer.addEventListener("pointercancel",stopResize);
 dockResizer.addEventListener("keydown",event=>{
  if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();setWidth(dock.getBoundingClientRect().width+(event.key==="ArrowLeft"?20:-20));commitWidth()}
  if(event.key==="Home"){event.preventDefault();setWidth(280);commitWidth()}
  if(event.key==="End"){event.preventDefault();setWidth(Math.min(620,window.innerWidth*.58));commitWidth()}
 });
 dockResizer.addEventListener("dblclick",()=>setWidth(360));
 const appActions=document.querySelector("#appScreen .app-actions");
 if(appActions){
  const focus=document.createElement("button");focus.className="tool-button";focus.type="button";focus.id="kernoFocusModeButton";focus.textContent="Focus IDE";
  focus.addEventListener("click",()=>{const active=document.getElementById("appScreen").classList.toggle("kerno-ide-focus");focus.textContent=active?"Exit Focus":"Focus IDE";if(active){const exit=document.createElement("button");exit.type="button";exit.className="kerno-ide-focus-exit";exit.textContent="Exit Focus · Esc";exit.id="kernoFocusExit";exit.addEventListener("click",()=>{document.getElementById("appScreen").classList.remove("kerno-ide-focus");exit.remove();focus.textContent="Focus IDE"});document.body.appendChild(exit)}else{const exit=document.getElementById("kernoFocusExit");if(exit)exit.remove()}window.dispatchEvent(new Event("resize"))});
  appActions.insertBefore(focus,appActions.firstChild);
 }
 document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&activeTool){closePanel();return}
  if(event.key==="Escape"&&document.getElementById("appScreen").classList.contains("kerno-ide-focus")){document.getElementById("appScreen").classList.remove("kerno-ide-focus");const exit=document.getElementById("kernoFocusExit");if(exit)exit.remove();const focus=document.getElementById("kernoFocusModeButton");if(focus)focus.textContent="Focus IDE";window.dispatchEvent(new Event("resize"))}
  if(event.altKey&&event.ctrlKey&&["1","2","3","4"].includes(event.key)){event.preventDefault();activate(({1:"emulator",2:"console",3:"build",4:"terminal"})[event.key],true)}
 });
 if("ResizeObserver" in window)new ResizeObserver(()=>window.dispatchEvent(new Event("resize"))).observe(dock);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountKernoWorkbench,{once:true});
else mountKernoWorkbench();
})();