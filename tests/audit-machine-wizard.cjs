const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const script=fs.readFileSync("script.js","utf8");
const css=fs.readFileSync("styles.css","utf8");
const readme=fs.readFileSync("README.md","utf8");
function assert(value,message){if(!value)throw new Error(message);}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
const duplicates=[...new Set(ids.filter((id,index)=>ids.indexOf(id)!==index))];
assert(!duplicates.length,"Duplicate HTML IDs: "+duplicates.join(", "));
const required=[
 "wizardStepper","wizardPrevButton","wizardNextButton","createProjectButton","wizardReview","wizardReviewSupport","wizardTargetNotice","wizardPreviewCount","wizardNativeTarget",
 "machineProfilesList","machineNewProfileButton","machineDuplicateProfileButton","machineDeleteProfileButton","machineProfileNameInput","machineMemoryInput","machineVcpusInput",
 "machineTypeSelect","machineCpuSelect","machineDisplaySelect","machineAccelerationSelect","machineNetworkSelect","connectLocalServiceButton","startQemuButton","stopQemuButton"
];
for(const id of required)assert(ids.includes(id),"Missing OS builder control: "+id);
const wizardSteps=[...html.matchAll(/data-wizard-panel="(\d+)"/g)].map(match=>Number(match[1]));
assert(wizardSteps.length===4&&wizardSteps.every((step,index)=>step===index),"The OS wizard must have four ordered steps (0–3).");
for(const name of ["wizardText","wizardConfig","wizardNativeSupport","renderWizardPreview","renderWizardReview","validateWizardStep","setWizardStep","createProject"])
 assert(script.includes("function "+name+"(")||script.includes("async function "+name+"("),"Missing wizard function: "+name);
for(const name of ["createDefaultMachineProfiles","ensureMachineProfiles","activeMachineProfile","syncMachineProfileToConfig","renderMachineProfiles","machineProfileChanged","addMachineProfile","deleteMachineProfile"])
 assert(script.includes("function "+name+"(")||script.includes("async function "+name+"("),"Missing machine profile function: "+name);
assert(script.includes("const MAX_MACHINE_PROFILES=8;"),"Machine profile cap must be explicit.");
assert(script.includes("function openNewProjectWizard("),"All new-project entry points must use the guarded wizard opener.");
assert(script.includes('$("#heroStartButton").onclick=()=>enterProjectHub("login")'),"Hero CTA must require login before entering the Project Hub.");
assert(script.includes('function openNewProjectWizard(returnScreen="hub")')&&script.includes('if(!state.authenticated){showAuthScreen("signup");return;}'),"Project creation must be routed through the authenticated wizard.");
assert(script.includes("function renderWizardPreview(")&&script.includes("renderWizardPreview();")&&!script.includes("refreshWizardPreview("),"Wizard step transitions must call the defined renderWizardPreview function; an undefined preview callback blocks project creation.");
for(const preset of ["Development machine","Legacy PC","Headless test"])assert(script.includes('"'+preset+'"'),"Missing machine preset: "+preset);
assert(script.includes('machines:state.project.machines||[]')&&script.includes('activeMachineId:state.project.activeMachineId||null'),"Project export must include machine profiles and active selection.");
assert(script.includes("p.machines=Array.isArray(m.machines)?m.machines:[]"),"JSON archive import must restore machine profiles.");
assert(script.includes("if(data.activeMachineId)state.project.activeMachineId=data.activeMachineId"),"ZIP import must restore the active machine profile.");
assert(script.includes('return c.architecture==="x86_64"&&c.firmware==="bios"&&c.bootloader==="grub"'),"Native build target gate must remain explicit.");
assert(script.includes('f["docs/starter-template.md"]'),"Selected starter template must be recorded in generated project files.");
assert(script.includes("if(state.qemuRunning)")&&script.includes("state.qemuRunning=true")&&script.includes("state.qemuRunning=false"),"Machine edits must track the active QEMU runtime.");
assert(css.includes(".wizard-stepper")&&css.includes(".machine-profiles-list")&&css.includes(".machine-config-grid"),"Wizard and machine profile styles are incomplete.");
assert(css.includes(".welcome-top.is-scrolled")&&css.includes(".landing-nav-link.active::after")&&css.includes(".hero-banner::after"),"Landing header glass state, active tab underline and hero visual treatment must be present.");
assert((html.includes("One QEMU guest runs at a time")||html.includes("Only one QEMU guest can run at a time"))&&readme.includes("one QEMU guest process at a time"),"The single-QEMU runtime constraint must remain available in Machine help and the README.");
assert(readme.includes("x86_64 + BIOS + GRUB + Multiboot2"),"README must state the validated native target.");
console.log("Kerno OS builder audit passed: four-step wizard, profile persistence, three presets, runtime lock and native-target boundary.");
