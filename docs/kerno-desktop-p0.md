# Kerno Desktop — P0 Local Development Foundation

**Status:** Initial foundation  
**Milestone:** P0 — Desktop shell and local developer workflow  
**Target host:** Windows 10/11 x64  
**Desktop framework:** Tauri 2 + Rust  
**Frontend tooling:** Vite + vanilla JavaScript

## Scope

P0 establishes a native desktop application shell and a repeatable local development workflow. It does not claim to deliver the full IDE.

Included:
- Isolated Desktop workspace under `apps/desktop`.
- Tauri 2 native application shell.
- Vite development server bound to loopback only.
- Basic desktop foundation screen and runtime detection.
- Windows PowerShell launcher at `scripts/start-desktop.ps1`.
- Desktop-only CI validation.

Not included yet:
- File-system project explorer or project persistence.
- Monaco/editor integration.
- Integrated terminal or PTY.
- Compiler/assembler orchestration.
- ISO generation or QEMU controls.
- Desktop account authentication or cloud synchronization.
- Installer signing and release packaging.

## Prerequisites (Windows)

Install:
1. Node.js 22 LTS or newer.
2. Rust stable using [rustup](https://rustup.rs/).
3. Microsoft C++ Build Tools with the MSVC C++ build tools workload and Windows SDK.
4. Microsoft Edge WebView2 Runtime (normally present on supported Windows 10/11 systems).

After installing Rust, open a new PowerShell terminal and verify:

```powershell
node --version
npm --version
rustc --version
cargo --version
```

## Start Kerno Desktop

From the repository root:

```powershell
.\scripts\start-desktop.ps1
```

The launcher checks Node.js, npm, and Cargo, installs the JavaScript dependencies on first run, and starts Tauri development mode.

Equivalent manual commands:

```powershell
cd apps/desktop
npm install
npm run tauri -- dev
```

Keep the terminal open while the application is running. Stop the development process with `Ctrl+C`.

## Development behavior

- HTML/CSS/JavaScript changes are served by Vite and update through the frontend development workflow.
- Rust changes require a native recompilation; Tauri's development process watches the Rust project.
- Changes to native configuration may require restarting the development process.
- `npm run build` builds the frontend only. It does not create a Windows installer.
- Browser preview can be started with `npm run dev`, but native APIs are unavailable there.

## Repository and deployment isolation

The Desktop application is contained in `apps/desktop`. Its dependencies, generated output, Rust target directory, and configuration are scoped to that workspace.

The existing Kerno Web entry point and root-level HTML/CSS/JavaScript files are not moved or replaced. The root Vercel deployment remains the website deployment. Do not change Vercel's root directory or production build settings as part of Desktop P0.

The Desktop CI workflow is path-filtered to Desktop files and its own workflow definition. It does not deploy to Vercel and does not access Supabase secrets.

## P0 verification checklist

- [ ] Node.js, npm, Rust, MSVC build tools, and WebView2 are installed.
- [ ] PowerShell launcher starts Tauri development mode.
- [ ] Kerno Desktop opens in a native window.
- [ ] Frontend changes refresh through Vite.
- [ ] Rust changes trigger a native rebuild.
- [ ] `npm run build` completes successfully.
- [ ] `cargo check --manifest-path src-tauri/Cargo.toml` completes successfully on Windows.
- [ ] Existing Kerno Web root and Vercel production configuration remain unchanged.
