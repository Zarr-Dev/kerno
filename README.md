# Kerno

<p align="center">
  <strong>Operating System Development Platform</strong><br>
  <em>Design. Build. Boot. Understand.</em>
</p>

<p align="center">
  A focused environment for creating, compiling, validating, and testing operating-system projects — from the first kernel source file to a bootable ISO running in QEMU.
</p>

<p align="center">
  <a href="https://kernomus.vercel.app">Live Website</a> ·
  <a href="docs/kerno-product-architecture.md">Product Architecture</a> ·
  <a href="local-agent/README.md">Local Service Guide</a>
</p>

---

## What is Kerno?

Kerno is an **Operating System Development Platform**. Its purpose is to make low-level OS engineering more approachable without hiding the real toolchain, boot process, or hardware concepts behind a black box.

The long-term product combines three connected parts:

- **Kerno Desktop** — the primary development IDE, designed for source editing and native OS development.
- **Kerno Web** — the companion project and account hub for organizing projects, understanding build results, and managing platform-level features.
- **Kerno Runtime** — the host-side execution layer that detects the user's environment and coordinates compilers, build tools, and QEMU.

The platform is designed around a simple principle:

> **The interface should be approachable; the underlying operating-system workflow should remain real, inspectable, and understandable.**

## The Kerno platform

The target architecture is a unified platform, not two unrelated products. The web interface can be reused inside the desktop shell, while native capabilities are provided by a controlled runtime.

```mermaid
flowchart TB
    USER["Developer"]
    subgraph PLATFORM["KERNO PLATFORM"]
      WEB["Kerno Web<br/>Project & Account Hub"]
      DESKTOP["Kerno Desktop<br/>Primary IDE"]
      IDENTITY["Shared Kerno Identity<br/>(planned)"]
      PROJECTS["Project Metadata & Analysis"]
    end
    subgraph LOCAL["USER'S COMPUTER"]
      SHELL["Desktop Shell<br/>Web UI + Secure IPC"]
      RUNTIME["Kerno Runtime<br/>Environment & Process Manager"]
      TOOLS["GCC / Clang · NASM / GAS<br/>GNU Binutils · GRUB · xorriso"]
      QEMU["QEMU<br/>Virtual Machine"]
      OS["Host Operating System<br/>Windows · Linux · macOS"]
    end
    USER --> WEB
    USER --> DESKTOP
    WEB <--> IDENTITY
    DESKTOP <--> IDENTITY
    WEB <--> PROJECTS
    DESKTOP --> SHELL
    SHELL <--> RUNTIME
    RUNTIME --> TOOLS
    RUNTIME --> QEMU
    RUNTIME --> OS
```

### 1. Kerno Desktop — primary development IDE

The desktop application is the intended home for hands-on OS development:

- Code editor for C, C++, NASM Assembly, GNU Assembly, linker scripts, and boot configuration.
- Project explorer, multi-file tabs, and source navigation.
- Integrated terminal and controlled native process execution.
- Compiler, assembler, linker, and boot-toolchain integration.
- Native build orchestration and bootable ISO generation.
- QEMU machine configuration, boot controls, serial output, and diagnostics.
- Host environment inspection and toolchain health checks.

The desktop shell is intended to reuse Kerno's web-based interface. **Electron is a candidate for the first desktop prototype; the shell choice is not yet a finalized implementation decision.** Tauri remains an alternative to evaluate against packaging, performance, security, and native integration requirements.

### 2. Kerno Web — project and account hub

The website complements the desktop IDE instead of duplicating every native development feature.

Its long-term responsibilities include:

- Account, profile, and session management.
- Project organization and metadata.
- Project configuration summaries and analysis.
- Build reports, boot validation results, and artifact history.
- Documentation, tutorials, and learning resources.
- Project import/export and optional cloud synchronization.
- Future project sharing and membership management.

**Transition note:** the current website still contains a browser-based workspace, including editing and local-service controls. Those capabilities will not be removed until the desktop IDE reaches functional parity and a safe project migration path exists. Online account authentication and a released desktop editor are not available yet.

### 3. Kerno Runtime — native environment and execution

A browser cannot safely or directly provide unrestricted access to the host filesystem, compiler processes, or QEMU. Kerno therefore uses a separate local execution layer.

The current implementation is **Kerno Local Service**, a Python service running on the user's computer. It provides controlled operations for:

- Host and toolchain inspection.
- Native compilation and linking.
- ISO creation and validation.
- QEMU process lifecycle and machine configuration.
- Build health checks and artifact reporting.

The future desktop application will communicate with native capabilities through a narrow, permission-controlled bridge. The exact packaging boundary between the desktop runtime and the existing Local Service will be decided during the desktop prototype.

**Security boundary:** Kerno Local Service is not an account server. Its local pairing credential is separate from Kerno account sessions and must never be reused as a cloud access token.

## Current capabilities

| Area | Available today |
|---|---|
| Project Hub | New project, load project, settings, recent workspaces |
| Source editor | Monaco Editor with multi-file tabs, split view, file tree, snippets, completions, and basic diagnostics |
| Project files | Source import/export and ZIP project archives |
| OS scaffolding | x86_64 Multiboot2 starter files and learning scaffolds for other architecture selections |
| Project settings | Architecture, firmware, bootloader, memory planning, toolchain, QEMU, editor, accessibility, and more |
| Machine workspace | QEMU viewport, serial output, hardware profile, and process controls |
| Native build | Local compiler/linker/assembler orchestration and ISO generation |
| ISO validation | ELF, Multiboot2, ISO9660, El Torito, required boot paths, and SHA-256 checks |
| QEMU testing | Local guest process management and serial kernel-entry observation |
| Host tools | Read-only host scan and Windows CMD diagnostics through Local Service |
| Kerno Academy | Nine-stage guided tutorial, with local completion state |

Kerno currently supervises one QEMU guest process at a time. Machine profiles are reusable hardware-configuration presets, not multiple concurrent virtual machines; stop the active guest before switching or editing its profile.

The current editor provides syntax highlighting, indentation, snippets, completions, and debounced structural diagnostics for unmatched brackets and unfinished strings/comments. JSON files also receive syntax validation. These live diagnostics are **not a C/C++ compiler or a semantic language server**: they do not prove that identifiers, types, symbols, or target-specific code are valid. The native compiler remains the source of truth for build-time language and target checks.

### Native build support

The first validated native build path is deliberately narrow:

**Validated native target:** x86_64 + BIOS + GRUB + Multiboot2.


<kbd>x86_64</kbd> + <kbd>BIOS</kbd> + <kbd>GRUB</kbd> + <kbd>Multiboot2</kbd>

The pipeline uses the host's configured cross-toolchain to assemble, compile, link, create an ISO, and validate its boot structure. QEMU can then boot the generated image for inspection.

Other architecture selections — including i686, AArch64, and RISC-V — are currently **editable learning scaffolds**, not claims of validated bootable ISO support.

A successful build or QEMU launch is evidence only for the checks actually performed. It does not mean the resulting kernel is production-ready or that every hardware subsystem is implemented.

## OS interface inspiration

Kerno is intended to make OS development approachable while teaching the design ideas behind operating-system interfaces. These screenshots are visual references, not bootable templates or bundled operating systems.

<table>
  <tr>
    <td width="50%">
      <img src="assets/os-inspiration-risc-os.webp" alt="RISC OS 3.11 desktop screenshot" width="100%">
      <strong>RISC OS 3.11</strong><br>
      <sub>Classic desktop · window management, application icons, utilities, and compact workspaces.</sub>
    </td>
    <td width="50%">
      <img src="assets/os-inspiration-workstation.webp" alt="Classic workstation desktop screenshot" width="100%">
      <strong>Classic workstation desktop</strong><br>
      <sub>Multi-window workspace · file management, network configuration, and utility applications.</sub>
    </td>
  </tr>
</table>

## Host environment and toolchain detection

Kerno is designed to work with the development environment already available on the user's computer. The runtime should identify the host before attempting a build.

The current Toolchain settings provide a read-only host scan for:

- Operating system and CPU architecture.
- Logical CPU count and available memory information.
- Python runtime and command environment.
- Development tools resolved through the host PATH.

The Windows diagnostic script checks known tools such as Python, NASM, x86_64 cross GCC/G++, linker, GRUB ISO tooling, xorriso, and QEMU. It reports discovered paths and version output; it does not install software or modify PATH.

The long-term environment inspector will expand this into explicit compatibility checks, missing-dependency guidance, and compiler smoke tests for each supported host profile.

## Run the website

Kerno currently uses vanilla HTML, CSS, and JavaScript. No frontend framework or build step is required.

```bash
git clone https://github.com/Zarr-Dev/kerno.git
cd kerno
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

Monaco Editor and JSZip are loaded from version-pinned CDNs when the relevant features are opened. The noVNC client is loaded for the machine display. An internet connection is required for these features. If Monaco cannot load, a basic text editor remains available without syntax highlighting or live diagnostics.

## Run Kerno Local Service

The Local Service is a separate process. It must run on the computer that will compile the kernel and execute QEMU.

### Requirements

- Python 3.10 or newer.
- For the native x86_64 ISO pipeline: NASM, `x86_64-elf-gcc`, `x86_64-elf-g++`, `x86_64-elf-ld`, `grub-mkrescue`, and `xorriso`.
- For emulator testing: `qemu-system-x86_64`.

### Start the service

**Windows — Command Prompt:**

```bat
local-agent\start-local-agent.bat
```

**Linux / macOS:**

```bash
./local-agent/start-local-agent.sh
```

The service binds to `127.0.0.1:8765`. On startup, it prints a pairing token. Copy that token into **Kerno Settings → Advanced → Pairing token**, keep the service running, then use **Test local service** or **Connect local service** in Kerno.

The service stores its token and working files under `~/.kerno-local` (or the `KERNO_DATA_DIR` override). It validates source paths and project-size limits, uses fixed argument arrays rather than arbitrary shell command strings, limits concurrent builds with a build lock, and manages QEMU process shutdown.

For a hosted Kerno website, the Local Service checks the request Origin against the allow-list in `local-agent/local_agent.py`. Set `KERNO_ALLOWED_ORIGINS` to a comma-separated list of additional trusted website origins when self-hosting.

For Windows-specific checks, run `local-agent/diagnose-windows.cmd`. See the [Local Service guide](local-agent/README.md) for further details.

## Build validation and kernel scope

Before registering an ISO artifact, the native build pipeline validates:

- ELF64 little-endian x86_64 executable type, program-header bounds, and an entry point inside an executable load segment.
- Multiboot2 header alignment, magic, architecture field, length, checksum, and end tag.
- ISO9660 primary volume descriptor and descriptor terminator.
- El Torito boot record and catalog, validation-entry checksum/signature, and bootable default entry.
- Required ISO paths: `/boot/kernel.elf` and `/boot/grub/grub.cfg`.
- SHA-256 digest of the generated ISO.

QEMU start repeats ISO structure and SHA-256 checks before creating a guest process. A running QEMU process alone is not treated as proof that the kernel executed: Kerno separately watches COM1 serial output for the scaffold's kernel-entry marker.

The current x86_64 entry stub establishes a 1 GiB identity map before entering long mode. The physical-frame allocator starter consumes the Multiboot2 memory map and manages 4 KiB frames within that mapped region. The starter IDT installs a fail-stop default handler while external interrupts remain disabled.

This is an educational kernel foundation, not a complete operating system. It does not yet provide a complete interrupt controller, scheduler, virtual-memory subsystem, heap allocator, SMP implementation, or production-ready hardware support. Review and test hardware-facing modules in a disposable emulator before extending them.

RAM and reservation settings are project planning and QEMU configuration inputs; they do not reserve host memory. The guest allocator is a separate kernel subsystem.

## Project data and privacy

- Current workspace files and settings are stored in the browser's IndexedDB.
- Project source can be exported as ZIP archives.
- Native compilation and QEMU run locally after the Local Service is paired.
- Cloud source synchronization is a future, opt-in capability; signing in must not silently upload source code.
- The Local Service pairing token is a local capability credential. Never commit it to Git or share it.
- The browser API does not expose arbitrary shell execution.

The planned account system will use one Kerno identity across Web and Desktop. Public clients should use a standards-based authorization flow such as OAuth 2.0 / OpenID Connect Authorization Code with PKCE. Desktop refresh credentials should be stored using the host operating system's secure credential store. Project authorization must be checked server-side; knowing a project ID must not grant access.

See [the product and authentication architecture](docs/kerno-product-architecture.md) for the planned identity, session, project-metadata, and migration boundaries.

## Roadmap

The roadmap prioritizes a reliable OS-development workflow before adding platform complexity.

| Stage | Focus | Outcome |
|---|---|---|
| **Now** | Web foundation | Clear project hub, project analysis, documentation, import/export, and reliable current browser workspace |
| **Next** | Native runtime architecture | Environment detection, toolchain profiles, process management, and secure native bridge design |
| **Then** | Desktop prototype | Reuse the web UI inside a desktop shell and connect filesystem, terminal, compiler, and QEMU |
| **After** | Unified identity | Real Web/Desktop sign-in, sessions, project authorization, and account controls |
| **Later** | Platform ecosystem | Optional project sync, richer kernel diagnostics, debugger workflows, collaboration, and additional validated targets |

### Engineering principles

1. **Real toolchains, not simulated success.** Report only the build and runtime checks that actually passed.
2. **Local-first development.** Users should be able to create and test a local kernel without requiring a cloud account.
3. **Safe native boundaries.** Expose narrow, permission-controlled operations instead of arbitrary shell execution.
4. **Progressive architecture.** Preserve existing projects and working features while the desktop application matures.
5. **Validated targets.** Mark experimental architecture scaffolds clearly until native build and boot tests pass.

## Repository layout

```text
kerno/
├── index.html                  # Website and current browser workspace
├── styles.css                  # Interface styling
├── script.js                   # Main application logic
├── local-agent.js              # Browser-side Local Service client
├── novnc-client.js             # noVNC integration
├── assets/
│   ├── catalog.js
│   ├── os-inspiration-risc-os.webp
│   └── os-inspiration-workstation.webp
├── docs/
│   └── kerno-product-architecture.md
├── local-agent/
│   ├── local_agent.py           # Native Local Service
│   ├── start-local-agent.bat
│   ├── start-local-agent.sh
│   ├── diagnose-windows.cmd
│   └── README.md
├── tests/
│   ├── audit-*.cjs
│   └── test_local_agent_toolchain.py
└── .github/
    └── workflows/
        └── validate.yml
```

## Development checks

GitHub Actions runs the repository validation workflow on pushes to `main`, pull requests, and manual dispatch. It checks:

- Browser JavaScript and Local Service Python syntax.
- HTML IDs and the nine ordered Academy tutorial stages.
- Bilingual UI copy.
- Editor loading and diagnostics.
- Landing-page interactions and runtime guards.
- Recent-history clearing behavior.
- OS project wizard and machine profiles.
- Tools, CMD integration, and build preflight.
- Local Service compiler ABI and QEMU acceleration tests.

These checks do not replace a full native build on every supported host OS, a visual browser test, a QEMU boot test, or physical-hardware validation.

## License

To be decided.


## Authentication acceptance testing

Kerno Web uses Supabase Auth for identity and session management. Project source files remain in the local browser workspace (IndexedDB); signing in does not upload project source to Supabase. The deep source editor, native compiler/build pipeline, ISO creation, terminal and QEMU are reserved for the Kerno Desktop client. Until an official Desktop installer is published, opening a project in Kerno Web shows its configuration and the Desktop release gate instead of opening the browser editor.

### Supabase Auth configuration checklist

- Set the Supabase Site URL to `https://kernomus.vercel.app`.
- Add each active Kerno Vercel origin as an allowed redirect URL: `https://kernomus.vercel.app/**`, `https://kerno-drab.vercel.app/**`, `https://kerno-zarr-devs-projects.vercel.app/**`, and `https://kerno-git-main-zarr-devs-projects.vercel.app/**`. Add the local development origin separately when testing locally.
- The OAuth callback URI that must be registered in each identity-provider console is `https://waizbdcqvsvtwqbwojhr.supabase.co/auth/v1/callback`. This is different from the Kerno app redirect URLs above.
- Confirm email/password sign-up and email confirmations are enabled; ensure the Auth email template redirects through the requested `emailRedirectTo` URL.
- When Supabase is configured, all auth flows initiated on `localhost` (email/password login, email signup, password recovery, Google, and GitHub) hand off to `https://kernomus.vercel.app` before making the Auth request. Credentials are never copied into the handoff URL. OAuth PKCE starts only after the user reaches the hosted origin so its verifier and callback stay together. Do not manually redirect an in-progress OAuth callback between origins.
- Kerno requests identity-only scopes: GitHub `read:user user:email`; Google `openid email profile`. No repository, Gmail, Drive, contacts, or file scopes are requested.
- Migration `kerno_auth_consent_preferences` stores Terms/Privacy version and timestamps and a separate optional analytics opt-in (default false). No analytics SDK is currently active; that checkbox records permission preference only.
- Enable each social provider under Supabase Dashboard → Authentication → Sign In / Providers, and enter its OAuth Client ID and Client Secret there: **Google** uses the Google Cloud Web OAuth client; **Microsoft** uses Azure / Microsoft Entra ID and the Supabase provider name `azure`; **GitHub** uses a GitHub OAuth App. Register the Supabase callback URI above in each provider's OAuth application. Do not place provider secrets or Supabase service/secret keys in the browser or Git repository.
- Kerno now reads the public Auth settings endpoint (`/auth/v1/settings`) and disables a social-login button only when Supabase explicitly reports that provider as inactive. It also converts the raw `provider is not enabled` response into an actionable message.
- Keep the `kerno-delete-account` Edge Function JWT verification enabled. Its CORS allowlist must match the active Kerno domains.

### Manual end-to-end acceptance test

Use a newly created disposable test identity and a mailbox you control. Do not use the primary account or a workspace containing important projects for destructive tests.

1. Sign up using a new email address and verify the confirmation email, including the redirect back to Kerno.
2. Sign in with the new account, refresh the page, confirm the session is restored, and sign out.
3. Sign in again; change the display name; upload a supported JPG, PNG, or WebP avatar (maximum 2 MiB); then remove the avatar.
4. Request an email change and complete all confirmation steps delivered by Supabase. Re-authenticate when prompted.
5. Change the password, sign out, and verify that the new password works while the old password no longer does.
6. Test “Lupa kata sandi?” using the recovery email, follow the link, set a new password, and sign in again.
7. Repeat OAuth login for each provider only after that provider has been configured in Supabase and its redirect URI is registered with that provider.
8. Test account deletion only with a disposable test user that owns no important project. Verify that the user can no longer sign in and that the profile/avatar are removed.

The automated CI audit checks source structure, event wiring, redirect/recovery paths, provider controls, CORS allowlist, and the Desktop-only editor boundary. It cannot receive mail, complete third-party OAuth consent, or prove real-user account deletion; those checks require the controlled manual test above.
