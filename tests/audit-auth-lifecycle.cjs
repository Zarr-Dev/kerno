const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const edge = fs.readFileSync("supabase/functions/kerno-delete-account/index.ts", "utf8");
function assert(value, message) { if (!value) throw new Error(message); }

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
assert(!duplicates.length, "Duplicate HTML IDs: " + duplicates.join(", "));
for (const id of [
  "authLoginForm", "authSignupForm", "authRecoveryForm", "authForgotPasswordButton",
  "authRecoveryPassword", "authRecoveryConfirm", "authRecoveryBackLogin",
  "authGithubButton", "authGoogleButton",
  "hubScreen", "hubProjectGrid", "desktopInstallOverlay", "desktopInstallTarget", "desktopInstallBoot"
]) assert(ids.includes(id), "Missing Auth/Hub element: " + id);

assert(html.includes("ACCOUNT ACCESS") && !html.includes("PROJECT ACCESS <i></i> LOCAL PREVIEW"),
  "Auth header must use the simplified account-access hierarchy, not imply a local-only preview.");
assert(html.includes("cdn.simpleicons.org/github") &&
        html.includes('src="./assets/google-logo.webp"') &&
        html.includes('id="authGoogleButton"') &&
        !html.includes("authMicrosoftButton") && !html.includes("Microsoft"),
  "GitHub and Google must be the only visible OAuth providers.");
assert(fs.existsSync("assets/google-logo.webp"),
  "The supplied Google logo asset must be present in the repository.");
assert((html.match(/onerror="this.hidden=true"/g) || []).length === 2,
  "Provider logos need a fallback when the icon CDN is unavailable.");
assert(html.includes('href="https://github.com/Zarr-Dev/kerno/releases"') && html.includes("Kerno Desktop belum dirilis"),
  "Desktop release state must be explicit and link to the official release page.");
assert(!html.includes("Unduh .exe (simulasi)"), "Do not advertise a simulated Desktop installer.");

for (const token of [
  "signUp({email,password", "signInWithPassword({email,password", "signInWithOAuth({provider,options})",
  "resetPasswordForEmail(email", "updateUser({password})", 'event==="PASSWORD_RECOVERY"',
  "client.auth.onAuthStateChange", 'event==="INITIAL_SESSION"', "persistSession:true", "autoRefreshToken:true",
  "async function changeKernoEmail", "async function changeKernoPassword",
  "async function deleteKernoAccount", "async function logoutDemoUser",
  "auth/v1/settings", "external.github===true", "external.google===true",
  "refreshKernoOAuthProviderStatus", "Provider ini belum diaktifkan pada Supabase Auth",
  "KERNO_CONSENT_VERSION", "authLegalConsent", "authAnalyticsOptIn",
  "persistKernoConsent", "terms_accepted_at", "privacy_accepted_at",
  "analytics_opt_in", "analytics_consented_at",
  'options.scopes="read:user user:email"', 'options.scopes="openid email profile"',
  "inspectKernoOAuthCallback", "window.location.origin+window.location.pathname"
]) assert(script.includes(token), "Missing Auth lifecycle implementation: " + token);

assert(script.includes('show("app")'), "Authenticated Web project opening must expose the usable browser IDE.");
assert(!script.includes("azure") && !script.includes("Microsoft"),
  "Microsoft OAuth must be removed from the active authentication flow.");
assert(!script.includes("async function launchBrowserEditorPreview") && !script.includes("openProject(true)"),
  "The browser editor must not be reachable through the Web project gate.");
assert(script.includes("function kernoAuthErrorMessage(error)") && script.includes("Akun yang dibuat melalui Google/GitHub tidak otomatis memiliki password email"), "Email/password failures must explain OAuth-only accounts without exposing credential details.");
assert(html.includes("auth-oauth-password-note") && html.includes("Account Settings"), "Login must explain how OAuth-only users can add an email password.");
assert(script.includes("async function openProject()") && script.includes('show("app")') && !script.includes("showDesktopInstallPrompt(state.project)"),
  "Opening a project must enter the authenticated browser IDE without the obsolete Desktop-only gate.");
assert(!script.includes('$("#desktopInstallLaunchButton").onclick='),
  "The Desktop release link must not be wired to a browser editor action.");
assert(script.includes('functions.invoke("kerno-delete-account"'),
  "Account deletion must call the authenticated Edge Function.");
assert(script.includes('storage.from("kerno-avatars")') && script.includes("avatar_path"),
  "Avatar upload and owner-scoped cleanup must remain connected.");
assert(script.includes('$(".auth-card").classList.add("is-recovery")') && script.includes('$(".auth-card").classList.remove("is-recovery")'), "Password recovery mode must isolate its form from OAuth controls.");
assert(css.includes(".auth-forgot-button") && css.includes(".auth-recovery-copy") && css.includes(".desktop-install-meta"),
  "Auth recovery and Desktop project configuration styles are missing.");

for (const origin of [
  "https://kernomus.vercel.app", "https://kerno-drab.vercel.app",
  "https://kerno-zarr-devs-projects.vercel.app",
  "https://kerno-git-main-zarr-devs-projects.vercel.app",
  "https://kerno-g84gy3vqv-zarr-devs-projects.vercel.app"
]) assert(edge.includes(origin), "Delete-account CORS allowlist is missing " + origin);
assert(edge.includes('request.headers.get("authorization")') && edge.includes("auth.getUser(token)") && edge.includes("recentWindowMs"),
  "Deletion must verify the caller token and require recent authentication.");
assert(edge.includes("admin.auth.admin.deleteUser(userId, false)"),
  "Account deletion must use the server-side Auth Admin API.");
assert(fs.existsSync("terms.html")&&fs.existsSync("privacy.html")&&fs.existsSync("legal.css"),"Legal documents must ship.");
assert(html.includes('href="./terms.html"')&&html.includes('href="./privacy.html"'),"Auth needs Terms and Privacy links.");
assert(html.includes("authLegalConsent")&&html.includes("authAnalyticsOptIn"),"Required consent and optional analytics controls are missing.");
assert(!script.includes("repo gist notifications")&&!script.includes("read:org"),"OAuth must not request GitHub repository, gist, notification or organization scopes.");
assert(!html.includes("SUPABASE_SERVICE_ROLE_KEY") && !html.includes("SUPABASE_SECRET_KEYS") &&
       !script.includes("SUPABASE_SERVICE_ROLE_KEY") && !script.includes("SUPABASE_SECRET_KEYS"),
  "Server-side Supabase credentials must never be embedded in browser assets.");

assert(html.includes('id="authLocalCallbackNote"') && script.includes('["localhost","127.0.0.1"].includes(window.location.hostname)'),
  "Local OAuth callback guidance must be shown on local origins.");

assert(script.includes('const KERNO_AUTH_CANONICAL_URL = "https://kernomus.vercel.app/";') &&
       script.includes("function authRedirectUrl()") &&
       script.includes("window.location.origin===canonical.origin"),
  "All noncanonical hosts, including localhost and Vercel previews, must hand off Auth to the canonical origin.");
assert(script.includes("let kernoAuthHydrations = new Map()") &&
       script.includes("kernoAuthHydrations.has(userId)") &&
       script.includes("accountProfileUserId===userId"),
  "Auth event and explicit login paths must share one idempotent profile hydration per account.");
assert(script.includes("initialSessionReady") && script.includes("await finishSupabaseAuth(session.user,{silent:true})"),
  "Startup must wait for INITIAL_SESSION and route existing users to Home.");
assert(script.includes("state.accountProfile=null;state.accountProfileUserId=null") &&
       script.includes("currentOwnerId()===ownerId") &&
       script.includes("renderVersion"),
  "Switching accounts must clear stale profile data and scope asynchronous Home rendering to the active owner.");
assert(script.includes("redirectLocalAuthToHosted") &&
       script.includes('const hosted=new URL(KERNO_AUTH_CANONICAL_URL)') &&
       script.includes("window.location.replace(hosted.toString())") &&
       script.includes('searchParams.set("kerno_auth_action","auth_restart")') &&
       !html.includes("callback kembali ke localhost"),
  "Localhost OAuth failures must be routed by code to the canonical auth domain, without requiring explanatory copy in the Auth UI.");

console.log("Auth lifecycle audit passed: signup/login, email recovery, password update, profile lifecycle, OAuth providers, session restore, CORS, account deletion and authenticated browser IDE access.");
