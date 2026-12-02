# Kerno

**All-in-One Operating System Builder IDE**

Kerno is a website-first operating-system development environment. It combines a kernel source editor, project scaffolding, target and memory configuration, native build orchestration, and QEMU testing through a local execution service.

## Current product surface

### Project Hub

The first screen has no account requirement. It provides **New Project**, **Load Project**, and **Settings**, plus a list of recent workspaces stored in the current browser profile.

### Kernel Studio

- Vanilla HTML, CSS and JavaScript frontend.
- Monaco Editor for C, C++, NASM Assembly, GNU Assembly, linker scripts, GRUB configuration, JSON and Markdown.
- Multi-file source tabs, split editor, file tree, source import/export and project ZIP archives.
- OS-focused source scaffolds, including x86_64 Multiboot2 entry code, serial output, text console, memory helpers, a physical-frame allocator starter and an IDT starter.
- Settings categories for General, Appearance, Language, Editor, OS Architecture, Memory, QEMU & Emulator, Toolchain, Boot & Firmware, Diagnostics, Storage, Advanced, Accessibility and Keyboard Shortcuts.
- Separate **IDE defaults** and **current-project configuration**. Applying project settings does not overwrite the defaults used by future projects.

### Machine workspace

The Machine workspace contains a QEMU viewport, serial output and a hardware profile. It also includes optional VirtualBox tools to list registered host VMs, inspect guest details, start an existing VM in a window or headless mode, and request an ACPI shutdown. QEMU and VirtualBox are separate runtimes: QEMU tests Kerno-generated kernel ISOs; VirtualBox manages VMs already registered on the host. The browser communicates with both through Kerno Local Service.

### Native build and ISO export

A local build service can run the configured assembler, C/C++ cross-compilers, linker, GRUB ISO tooling and QEMU. Build results are reported only after the local service verifies the ELF/Multiboot2 output and returns an artifact.

**Current native build gate:** x86_64 + BIOS + GRUB + Multiboot2. The i686, AArch64 and RISC-V selections remain editable scaffolds; they are not currently claimed to produce bootable images.

### External ISO Workbench & ISO Editor (development branch, v0.1.1)

The Machine workspace includes an ISO Workbench for importing external `.iso` images, inspecting ISO9660 and El Torito metadata, extracting an archive, editing the extracted filesystem tree, rebuilding an edited image, and testing compatible images through QEMU. External images are validated independently from Kerno's own kernel build output; they are not expected to contain Kerno-specific kernel paths.

**ISO Editor capabilities in v0.1.1:**
- Browse and search a bounded listing of files in an isolated local workspace.
- Edit UTF-8 text files (up to 2 MiB per file).
- Add files, replace regular files (including binary files up to 16 MiB), and delete regular files.
- Rebuild a new ISO using xorriso `-update_r`; when the source has an El Torito catalog, Kerno asks xorriso to replay its recognized boot configuration.
- Validate the rebuilt ISO structure, recheck detected BIOS/EFI boot entries, and calculate a new SHA-256 checksum before making the rebuilt image current.
- Download the edited ISO and boot BIOS-compatible images through QEMU.

The editor protects file paths reported by xorriso as El Torito boot images or catalog files from direct replacement and deletion. It rejects path traversal and symbolic-link traversal, limits the workspace to 50,000 regular files and 2 GiB of file data, and serializes edits, repacks and QEMU startup in the Local Service. The imported source image is retained; a rebuild creates and validates a separate ISO before advancing the active edited copy.

**Current boot boundary:** direct external-ISO boot is limited to images with a validated El Torito BIOS boot entry. EFI/UEFI metadata is reported and preserved when recognized, but UEFI-only boot is not yet enabled. QEMU starting successfully confirms that the emulator process and display endpoint are active; it does not prove that the guest OS completed boot. The Kerno kernel-entry marker is deliberately not applied to external images.

The staged ISO Workbench roadmap is:
- **v0.1:** external ISO import, ISO9660/El Torito inspection, SHA-256 checks, extraction, and BIOS boot through QEMU.
- **v0.1.1 (current):** ISO file editor, safe add/replace/delete, and boot-preserving remaster through xorriso.
- **v0.2 (planned):** UEFI boot through OVMF firmware and EFI boot-path validation.
- **v0.3 (planned):** a persistent local ISO library with import history and image metadata.
- **v0.4 (planned):** broader ISO editing/remaster workflows and additional boot profiles.

Only v0.1 and v0.1.1 are implemented in this branch. Later stages remain roadmap items.

Default editor limits are 2 MiB per text file, 16 MiB per file upload, a 2 GiB workspace, 50,000 regular files, and a 2,000-entry editor listing. The imported ISO upload limit remains 4 GiB. The Local Service keeps workspace/import metadata in process memory; after restarting it, re-import the ISO and reopen its editor workspace. See [local-agent/README.md](local-agent/README.md) for API routes, limits and operating details.

## Kerno Academy

The Project Hub now includes a guided Tutorial Center with nine stages: IDE orientation, host setup, project scaffolding, the BIOS/GRUB/Multiboot2 boot chain, kernel source and linker layout, low-level memory/console/interrupt modules, toolchain health, ISO validation, and QEMU boot inspection. Stage completion is saved locally in IndexedDB.

The current course intentionally teaches the validated x86_64 + BIOS + GRUB + Multiboot2 target. The scaffold templates for other architectures are not yet validated native build paths.

## Build health and ISO verification

The editor provides syntax highlighting, indentation, snippets, completions and debounced structural diagnostics for unmatched brackets and unfinished strings/comments. JSON files also receive syntax validation. These lightweight editor checks are not a C/C++ compiler or a semantic language server: misspelled identifiers, type errors and target-specific issues are confirmed by the native compiler during a build. The Local Agent build pipeline reports explicit stages and health checks. Before registering an ISO artifact it validates:

- ELF64 little-endian x86_64 executable type, program-header bounds, and an entry point inside an executable load segment.
- Multiboot2 header alignment, magic, architecture field, length, checksum, and end tag.
- ISO9660 primary volume descriptor and descriptor terminator.
- El Torito boot record/catalog, validation entry checksum/signature, and bootable default entry.
- Required ISO paths: `/boot/kernel.elf` and `/boot/grub/grub.cfg`.
- SHA-256 digest of the generated ISO.

QEMU start repeats the ISO structure and SHA-256 checks before creating a guest process. A running QEMU process is not treated as proof that the kernel executed: Kerno separately watches COM1 serial output for the scaffold's kernel-entry marker.

A build or QEMU health report describes the checks actually performed. It does not prove the operating system is production-ready or that every subsystem is correct.

## Run the website

Kerno uses no frontend framework or build step. Serve the repository root over HTTP:

```bash
python -m http.server 8000
```

Open http://localhost:8000.

Monaco Editor and JSZip are loaded from version-pinned CDNs only when the editor or archive feature is opened; the noVNC client is loaded for the machine display. An internet connection is required for these features. If Monaco cannot load, a basic text editor remains available, but it does not provide syntax highlighting or live diagnostics.

## Host PC and Command Prompt diagnostics

The Toolchain settings include a read-only host scan for CPU model and physical/logical core topology, RAM, free space in Kerno's data directory, available GPU identifiers, virtualization status, Python runtime and PATH-resolved tools. The expanded Light / Medium / Heavy profiles estimate whether the host meets reference resource thresholds for editing, native kernel builds and longer QEMU sessions. They are hardware heuristics, not benchmarks or performance guarantees; no stress test is run. The scan requires Kerno Local Service to be paired.

On Windows, run `local-agent/diagnose-windows.cmd` from Command Prompt to independently check Python, NASM, x86_64 cross GCC/G++, linker, GRUB ISO tooling, xorriso and QEMU. It does not install software or modify PATH.

The local service reports its permission boundary: hardware inspection is read-only; build writes are limited to validated Kerno project inputs and isolated build folders; QEMU and VirtualBox controls are allowlisted. It does not request blanket administrator/root access, expose arbitrary shell execution, install drivers or change firmware. If a host feature needs administrator rights, configure it through the operating system outside Kerno.

## Run Kerno Local Service

The native service is a separate local process. It does not run inside the browser and it must be started by the user on the machine that should compile and run the guest OS.

Requirements:
- Python 3.10 or newer.
- For native x86_64 ISO builds: NASM, `x86_64-elf-g++`, `x86_64-elf-gcc`, `x86_64-elf-ld`, `grub-mkrescue` and `xorriso`.
- For QEMU testing: `qemu-system-x86_64`.
- Optional VirtualBox host integration: Oracle VirtualBox with `VBoxManage` installed. Kerno discovers it from PATH or the standard Windows installation path.

Start the service:

**Windows:** run `local-agent/start-local-agent.bat`.

**Linux/macOS:** run `local-agent/start-local-agent.sh`.

The service binds only to `127.0.0.1:8765`. On startup it prints a pairing token. Copy that token into **Kerno Settings → Advanced → Pairing token**, keep the terminal service running, then use **Test local service** or **Connect local service** in Kerno.

The service stores its token and working files under `~/.kerno-local` (or the `KERNO_DATA_DIR` override). It exposes a loopback-only API, validates source paths and project-size limits, uses argument arrays rather than shell command strings, limits concurrent builds with a build lock, and manages QEMU process shutdown.

For a hosted Kerno website, the local service checks its Origin against the allow-list in `local-agent/local_agent.py`. Set `KERNO_ALLOWED_ORIGINS` to a comma-separated list of additional trusted website origins when self-hosting.

## VirtualBox host integration

VirtualBox support is optional and requires Oracle VirtualBox with `VBoxManage` installed. Kerno can list registered VMs, inspect guest OS / RAM / CPU details, start a selected VM in GUI or headless mode, and request a normal ACPI shutdown. It does not create or delete VMs, change VM hardware, mount images, modify virtual disks, or force-stop a guest. A guest OS may ignore an ACPI request; save work and use the guest's own shutdown controls when needed. VirtualBox is not used to boot Kerno's generated ISO.

## Native build scope and kernel limitations

The first native pipeline is intentionally narrow: x86_64, BIOS firmware, GRUB and Multiboot2. The generated x86_64 entry stub establishes a 1 GiB identity map before entering long mode. The physical-frame allocator starter consumes the Multiboot2 memory map and manages 4 KiB frames within that 1 GiB mapped region. It maintains separate free/used and allocated-frame bitmaps so a frame that was never allocated by the PMM cannot be released through its public release function.

The starter IDT installs a fail-stop default handler, while external interrupts remain disabled. It is not a complete interrupt controller, scheduler, virtual-memory subsystem, heap allocator, SMP implementation or production kernel. Review and test every hardware-facing module before using it outside a disposable emulator.

The RAM and reservation settings are project planning and QEMU configuration inputs. They do not reserve host memory. The local service can report host-memory availability, but the guest allocator is a separate kernel subsystem.

## Data and privacy

- Workspace files and settings are stored in the browser's IndexedDB.
- Project archives can be exported as ZIP files.
- Native builds and QEMU run locally only after the pairing token is configured.
- The local service token is a local capability credential. Do not commit it to Git or share it.
- The local service does not accept arbitrary shell command strings from the frontend.

## Repository layout

```text
kerno/
├── index.html
├── styles.css
├── script.js
├── local-agent.js
├── novnc-client.js
├── tests/
│   ├── test_iso_manager.py
│   └── test_iso_editor.py
└── local-agent/
    ├── iso_manager.py
    ├── iso_editor.py
    ├── local_agent.py
    ├── start-local-agent.bat
    ├── start-local-agent.sh
    └── README.md
```

## Development checks

The GitHub Actions validation workflow checks:
- JavaScript syntax for the browser scripts.
- Python syntax for the Local Service, ISO manager and ISO Editor.
- Eleven mocked VirtualBox tests covering inventory parsing, UUID validation, registered-VM selection, GUI/headless start, and ACPI-only shutdown.
- ISO9660 / El Torito parser tests.
- ISO Editor path, symlink, text/binary file-operation tests.
- An xorriso integration test that builds a BIOS-bootable ISO, edits its filesystem tree, rebuilds it, reopens it, and verifies the edited files and preserved BIOS boot entry.
- HTML structure, bilingual UI coverage, and editor-loading diagnostics.

Automated ISO integration tests do not replace a boot test on the user's host with its installed QEMU build, firmware, display backend and target hardware.

## Roadmap

1. Expand architecture-specific boot paths and validated toolchain profiles.
2. Add deeper kernel diagnostics and symbol/debug workflows.
3. Add robust process supervision, build cancellation and persistent artifact history.
4. Expand QEMU serial/VNC observability and machine profiles.
5. Validate each target through automated ISO and emulator boot tests.

## License

To be decided.
