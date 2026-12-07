const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const script=fs.readFileSync("script.js","utf8");
const css=fs.readFileSync("styles.css","utf8");
function assert(value,message){if(!value)throw new Error(message);}

const signupStart=script.indexOf("async function handleDemoSignup(event)");
const signupEnd=script.indexOf("async function handleDemoLogin(event)",signupStart);
const signup=script.slice(signupStart,signupEnd);
assert(signupStart>=0&&signupEnd>signupStart,"Cannot isolate email signup.");
assert(!signup.includes("redirectLocalAuthToHosted"),"Email signup must not navigate away before submitting credentials.");
assert(signup.includes("client.auth.signUp({email,password")&&signup.includes("emailRedirectTo:authRedirectUrl()"),"Email signup must call Supabase directly.");
assert(signup.includes('loginEmail.value=email')&&signup.includes('showAuthScreen("login")'),"Email confirmation state must preserve the address and return to Login.");

const commitStart=script.indexOf("async function commitSettingsDraft()");
const themeStart=script.indexOf("\nfunction applyTheme()",commitStart);
const commit=script.slice(commitStart,themeStart);
assert(commitStart>=0&&themeStart>commitStart,"Cannot isolate Settings commit.");
assert(commit.includes('if(state.settingsReturn==="app"&&state.project)'),"Project configuration writes must require the IDE Settings route.");
assert(script.includes("let kernoSettingsSaveInFlight = false")&&script.includes("async function applySettings()"),"Settings commits need a re-entry guard.");
assert(script.includes("finally{\n    kernoSettingsSaveInFlight=false;\n  }"),"Settings lock must always be released.");
assert(script.includes("function returnFromSettings()")&&script.includes("state.settingsReturn=null"),"Settings exit must clear route context.");
assert(script.includes('if(!settingsHasChanges()){returnFromSettings();return true;}'),"Clean Settings must exit immediately.");
assert(script.includes('if(choice==="discard"){restoreSettingsBaseline();returnFromSettings();return true;}'),"Discard must restore the baseline and exit.");
assert(script.includes("if(choice===true)return await applySettings();"),"Save from the exit dialog must use the regular commit flow.");

const railStart=html.indexOf('<aside class="hub-rail"');
const railEnd=html.indexOf("</aside>",railStart);
const rail=html.slice(railStart,railEnd);
for(const id of ["hubIntroButton","hubProjectsButton","hubAcademyButton","hubToolchainButton","hubSettingsButton","hubRailAccountButton","hubLogoutButton"]){
 const pos=rail.indexOf('id="'+id+'"');
 assert(pos>=0,"Missing Hub action "+id);
 const tagEnd=rail.indexOf(">",pos);
 assert(rail.slice(pos,tagEnd).includes("data-tooltip="),"Missing hover label for "+id);
}
assert((rail.match(/class="kerno-icon"/g)||[]).length>=5,"Hub rail must use the shared SVG icon system.");
const navStart=html.indexOf('<nav class="settings-nav" id="settingsNav"');
const navEnd=html.indexOf("</nav>",navStart);
const nav=html.slice(navStart,navEnd);
assert((nav.match(/class="kerno-icon"/g)||[]).length===14,"All Settings categories must use consistent SVG icons.");
assert(css.includes(".hub-rail-button[data-tooltip]:hover::after")&&css.includes(".hub-rail-button[data-tooltip]:focus-visible::after"),"Hover and keyboard tooltips must be visible.");
assert(css.includes("overflow:visible")&&css.includes(".settings-nav-item:hover"),"Navigation must expose tooltips and clear hover states.");
assert(css.includes(".kerno-icon{")&&css.includes("stroke-linecap:round")&&css.includes("stroke-linejoin:round"),"Icon stroke geometry must be shared.");
console.log("Auth, Settings lifecycle, project/global scope, navigation hover and icon consistency audit passed.");
