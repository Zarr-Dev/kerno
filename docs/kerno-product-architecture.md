# Kerno Product and Authentication Architecture

**Status:** Product direction / implementation plan  
**Scope:** Kerno Web, Kerno Desktop, account identity, project metadata, and Kerno Local Service boundaries.

## 1. Product vision

Kerno will become a focused OS-development platform with two user-facing clients that share one account and project identity:

1. **Kerno Web** is the Project Hub and Control Plane. It manages account access, projects, project organization, metadata, analysis, activity, documentation, and import/export.
2. **Kerno Desktop** is the native IDE client. It is the primary text editor where users design and modify kernel source, Assembly, linker scripts, boot configuration, and project files; it also coordinates native build and QEMU workflows.

**Kerno Local Service** remains a distinct host-side runtime. It provides a narrow, authenticated loopback API for toolchain and QEMU operations. It is not a web server, account provider, or general-purpose remote shell.

The terms **Control Plane** and **Execution Plane** describe the separation:
- Control Plane: identity, authorization, project registry, organization, analysis and orchestration.
- Execution Plane: local source workspace, compiler/linker/boot tools, ISO generation and emulator processes.

## 2. Current state versus target state

### Current implementation

- The website is a static HTML/CSS/JavaScript app.
- Project source files and settings are stored in the browser's IndexedDB.
- The browser workspace currently includes source editing, project import/export and build/QEMU controls.
- Native compilation and QEMU are delegated to Kerno Local Service when it is paired.
- There is no online sign-in/sign-up backend and no released Kerno Desktop application yet.

### Target product

| Area | Kerno Web | Kerno Desktop |
|---|---|---|
| Sign in / sign up | Primary entry point | Uses the same Kerno identity |
| Account/profile | Manage profile and sessions | Show signed-in account |
| Project hub | Create, organize, inspect and analyze project metadata | Open and work on a local project |
| Source editing | Not the primary editor | Primary text editor / IDE |
| Native build and ISO | Display reports and artifacts; request supported operations later | Initiate local build pipeline |
| QEMU | View project/session status and reports | Start, control and inspect guest execution |
| Import/export | Project archives and future cloud metadata | Local source/archive import and export |
| Sharing/roles | Project membership and access management | Enforce project permissions when opening synced projects |

The current browser editor should remain available during the transition. Do not remove or disable existing functionality until the desktop client has equivalent, tested capabilities and a safe project migration path.

### Desktop implementation baseline

The first native desktop shell is **Tauri 2 + Rust**, with a Vite-powered frontend in `apps/desktop`. This choice establishes a lightweight native host and a clear boundary for future filesystem, process, and toolchain capabilities. The P0 milestone is only a shell and local-development foundation; it is not yet the full IDE. Windows development starts with `scripts/start-desktop.ps1`. See [Kerno Desktop P0](kerno-desktop-p0.md) for prerequisites, commands, scope, and verification criteria.

The Desktop workspace is isolated from the root Kerno Web application. Do not change the Vercel root directory, root entry point, Web authentication, or Supabase configuration as part of Desktop P0.

## 3. Authentication model

### 3.1 One identity across both clients

Use one Kerno identity provider for the website and desktop application. Authentication is an identity concern; project authorization is a separate policy layer.

Recommended protocol baseline:
- OAuth 2.0 / OpenID Connect where supported.
- Authorization Code flow with PKCE for public clients.
- Verified email before enabling account recovery or sensitive account changes.
- Short-lived access tokens and refresh-token rotation/revocation according to the selected provider.
- Server-side authorization checks for every protected project operation.

A managed provider such as Supabase Auth can be evaluated when the Kerno backend and database are selected. Do not implement a home-grown password database in the static frontend.

### 3.2 Website sign-in

The website should eventually use an HTTPS backend-for-frontend (BFF) or equivalent trusted server boundary:
1. The user selects Sign in or Sign up.
2. The website redirects to the identity provider's hosted authorization page.
3. The provider returns through a registered HTTPS callback using the PKCE flow.
4. The backend validates the response and establishes a session using Secure, HttpOnly, and appropriate SameSite cookies.
5. The web UI receives only the minimum profile and permission data it needs.

Do not put provider client secrets in browser JavaScript. Do not store long-lived refresh tokens in localStorage, URL query parameters, project archives, or Git.

### 3.3 Desktop sign-in

The desktop application must use the same Kerno identity provider:
1. The user chooses Sign in to Kerno inside the desktop application.
2. The app opens the system browser; it must not collect provider credentials in an embedded password form.
3. Authentication uses Authorization Code + PKCE and a registered loopback callback or an application URI scheme with strict state/nonce validation.
4. The application validates the callback and exchanges the authorization code through the provider/backend.
5. Refresh credentials are stored in the operating system's secure credential store (for example, Windows Credential Manager, macOS Keychain, or an appropriate Linux Secret Service implementation).

Never put a desktop client secret in the installer or application bundle: desktop applications are public clients.

### 3.4 Session and authorization rules

- The web and desktop clients share a stable account subject/user ID, not a shared raw token.
- Logout/revocation must invalidate the relevant refresh session and clear local cached identity.
- A user must not gain project access merely by knowing a project ID.
- Backend APIs must verify the authenticated user and the user's project membership for each read/write operation.
- Roles should be explicit and minimal: owner, editor, and viewer are sufficient for the first collaboration model.
- Account deletion and project deletion are separate operations, with explicit confirmation and a documented data-retention policy.

## 4. Project data boundary

The website should store and manage project metadata first:
- project ID, name, description and tags;
- owner and member IDs;
- target architecture, firmware, bootloader and machine-profile summaries;
- last activity and project health/analysis summaries;
- source/archive location and synchronization status.

The desktop application owns the working source directory and native execution state. Full source synchronization or cloud backup should be a separate feature with explicit user opt-in, size limits, conflict handling and version history. Do not silently upload kernel source files merely because a user signs in.

A first backend schema can be provider-neutral:
- user_profiles: user-facing profile metadata keyed by the identity provider's user ID;
- projects: project registry and non-secret metadata;
- project_members: membership and role assignments;
- project_activity: auditable project-level events;
- desktop_installations (optional later): revocable installation records, without host secrets.

If Supabase is selected, enforce row-level security for every user-owned table. The browser must never receive a service-role key.

## 5. Kerno Local Service security boundary

Kerno Local Service stays separate from cloud authentication:
- Bind only to loopback (127.0.0.1) and validate allowed website/app origins.
- Keep the locally generated pairing token local to the host and rotate/revoke it independently.
- Do not send the pairing token to Kerno Web's account backend or store it in the user's cloud profile.
- Keep using fixed operation endpoints and validated project manifests; do not add arbitrary shell execution.
- Require explicit local pairing and user approval before an app can invoke build or QEMU operations.
- A signed-in account does not automatically authorize access to a particular computer.

## 6. Website information architecture

The future Kerno Web navigation should center on:
- Overview: account status, project summary and recent activity.
- Projects: project list, folders/tags, filters, project details and import/export.
- Analysis: build reports, boot validation, architecture and project health summaries.
- Documentation: guides, reference material and support.
- Account: profile, sign-in methods, active sessions and security controls.

Avoid duplicating the full desktop editor inside the website. The web project view can show source structure and diagnostics summaries without becoming a second full IDE.

## 7. Phased implementation plan

### Phase 0 — Product boundary (now)
- Document Web / Desktop / Local Service responsibilities.
- Keep current browser workspace intact.
- Add product-direction and OS-interface reference sections to the website.
- Fix recent-history behavior without deleting source data.
- Do not display a fake authenticated state.

### Phase 1 — Identity backend
- Select the identity provider and trusted API/BFF deployment model.
- Define account lifecycle, session, email verification, recovery and rate limits.
- Create profile and project-metadata schema with row-level security.
- Implement web sign-up/sign-in/logout and protected account routes.

### Phase 2 — Project Hub
- Move project registry and metadata to the backend.
- Provide project create/import/export and analysis views.
- Preserve existing local IndexedDB projects and provide an explicit migration/import flow.

### Phase 3 — Desktop identity
- Build desktop sign-in using system browser + PKCE.
- Store refresh credentials in the OS credential store.
- Add project open/clone and permission checks without uploading source by default.

### Phase 4 — Editor and runtime migration
- Complete Desktop IDE parity for source editing, native build and QEMU.
- Test Windows host workflows and project portability.
- Only after migration and parity are verified, simplify Kerno Web by removing the browser editor/build controls.

## 8. Explicit non-goals for the current website pass

- Do not create a pretend login form that accepts credentials without a real identity backend.
- Do not move source files into cloud storage automatically.
- Do not embed native compilers or QEMU in the website.
- Do not mix account access tokens with local-service pairing credentials.
- Do not remove the current browser workspace before the Desktop IDE is ready.

## 9. Acceptance criteria for the first real authentication release

- Sign-up, sign-in, email verification, recovery and logout work end-to-end against the selected provider.
- Web and desktop identify the same account subject.
- Session refresh, expiry, logout and revocation behave correctly.
- Unauthorized users cannot read or modify another user's project metadata.
- Project roles are enforced server-side.
- No provider secrets, service-role key, refresh token or local-service pairing token is exposed in frontend bundles or project archives.
- Existing IndexedDB projects can be imported without data loss.
