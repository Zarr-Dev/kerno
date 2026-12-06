const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const script=fs.readFileSync("script.js","utf8");
const css=fs.readFileSync("styles.css","utf8");
function assert(value,message){if(!value)throw new Error(message);}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
const duplicates=[...new Set(ids.filter((id,index)=>ids.indexOf(id)!==index))];
assert(!duplicates.length,"Duplicate HTML IDs: "+duplicates.join(", "));
for(const id of ["welcomeScreen","authScreen","hubScreen","appScreen","desktopInstallOverlay","hubProjectGrid","authLoginForm","authSignupForm","desktopInstallLaunchButton","authGithubButton","authGoogleButton","authProviderHint"])assert(ids.includes(id),"Missing Hybrid UI element: "+id);
for(const label of ["Project Hub","Masuk","Daftar","Kerno Desktop","Lihat rilis Desktop","WEB WORKSPACE"])assert(html.includes(label),"Missing Hybrid UI label: "+label);
assert(html.includes("Kerno Desktop belum dirilis")&&html.includes("Editor source mendalam")&&!html.includes("Unduh .exe (simulasi)"),"Desktop release boundary must be explicit and must not promise a simulated editor.");
assert(script.includes('["hub","newProject","settings","account","app"].includes(name)&&!state.authenticated'),"Protected application and Account screens must require authentication.");
assert(script.includes("async function handleDemoSignup(event)")&&script.includes("async function handleDemoLogin(event)"),"Local account handlers are missing.");
assert(script.includes("async function handleQuickAuth(event)")&&script.includes('provider==="github"')&&script.includes('provider==="google"'),"GitHub and Google OAuth handlers are missing.");
assert(!script.includes("azure")&&!script.includes("Microsoft")&&!html.includes("authMicrosoftButton"),"Microsoft OAuth must not remain in the active login flow.");
assert(html.includes("cdn.simpleicons.org/github")&&html.includes('src="./assets/google-logo.webp"'),"GitHub and Google provider logos must be available.");
assert(fs.existsSync("assets/google-logo.webp"),"Supplied Google logo asset must exist.");
assert(html.includes("cdn.jsdelivr.net/npm/@supabase/supabase-js@2")&&html.includes("KERNO_SUPABASE_CONFIG"),"Supabase browser SDK and public configuration hook are missing.");
assert(script.includes("signInWithOAuth")&&script.includes("signInWithPassword")&&script.includes("auth.signUp"),"Supabase OAuth and email authentication paths are incomplete.");
assert(script.includes("const DB_VERSION = 2")&&script.includes('createIndex("ownerId","ownerId"'),"IndexedDB owner partition migration is missing.");
assert(script.includes("async function listOwnedProjects")&&script.includes("project.ownerId")&&script.includes("ownerId:currentOwnerId()"),"Projects must be partitioned by the active account.");
assert(script.includes("async function deleteLocalProject(id)")&&script.includes("store.delete(id)"),"Per-project local deletion is missing.");
assert(script.includes('iterations:140000,hash:"SHA-256"'),"Prototype passwords must use salted PBKDF2 hashes.");
assert(script.includes("async function openProject()")&&script.includes('show("app")')&&!script.includes("showDesktopInstallPrompt(state.project)"),"Opening a project must enter the authenticated browser IDE.");
assert(!script.includes("async function launchBrowserEditorPreview")&&!script.includes("openProject(true)"),"Do not add a simulated editor preview or bypass the authenticated project-opening flow.");
assert(script.includes('state.tabs=[];show("hub");'),"Returning from the editor must return to Project Hub.");
assert(css.includes(".hub-project-grid")&&css.includes(".desktop-install-overlay")&&css.includes("@media(max-width:620px)"),"Hub, modal or responsive styles are missing.");
const sourceStart=html.indexOf('<section class="workspace-view" id="sourceWorkspace">');
assert(sourceStart>0&&html.includes('id="monacoPane"',sourceStart)&&html.includes('id="plainEditor"',sourceStart),"Existing source editor workspace must remain.");
assert(script.includes('$("#welcomeNewProject").onclick=startNewProjectFromIntro'),"New project landing action must be auth-gated.");
assert(ids.includes("accountScreen")&&ids.includes("accountFields")&&html.includes("KERNO IDENTITY")&&script.includes("function openAccountSettings(from)"),"A dedicated Account screen, independent from general Settings, is missing.");
assert(!html.includes('class="settings-nav-item" data-category="account"'),"Account must not be presented as a General Settings category.");
for(const symbol of ["refreshKernoAccountProfile","uploadKernoAvatar","removeKernoAvatar","saveKernoProfile","changeKernoEmail","changeKernoPassword","logoutDemoUser","deleteKernoAccount"])assert(script.includes("function "+symbol+"(")||script.includes("async function "+symbol+"("),"Missing account-management action: "+symbol);
assert(script.includes('storage.from("kerno-avatars")')&&script.includes("avatar_path"),"Avatar storage integration is incomplete.");
assert(script.includes('functions.invoke("kerno-delete-account"')&&script.includes("15*60*1000"),"Secure account deletion integration or recent-login check is missing.");
assert(script.includes("auth.reauthenticate()")&&script.includes("accountPasswordNonce")&&script.includes("accountEmailNonce"),"Sensitive credential updates must support reauthentication.");
assert(css.includes(".account-settings")&&css.includes(".account-danger-group"),"Account settings styling is missing.");
assert(html.includes("authLegalConsent")&&html.includes("authAnalyticsOptIn"),"Legal consent controls are missing.");
assert(fs.existsSync("terms.html")&&fs.existsSync("privacy.html"),"Legal documents are missing.");
assert(html.includes('href="./terms.html"')&&html.includes('href="./privacy.html"'),"Legal links are missing from auth.");

assert(script.includes("async function finishSupabaseAuth(user") && script.includes("show(\"hub\")") &&
       script.includes("async function renderProjectHub()") && script.includes("const ownerId=currentOwnerId()"),
  "Every authenticated provider must enter the authenticated Project Hub.");
assert(script.includes("clearKernoAuthenticatedState") && script.includes("resetKernoAccountContext"),
  "Logout and account switching must clear account-scoped in-memory state and editor models.");

console.log("Hybrid flow audit passed: IDs, auth gate, consent, local account isolation, Project Hub, Desktop configuration gate and preserved Desktop editor source.");
