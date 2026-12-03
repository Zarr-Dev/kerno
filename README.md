# Kerno

**All-in-One Operating System Builder IDE**

Kerno is a website-first operating-system development environment. It combines a kernel source editor, project scaffolding, target and memory configuration, native build orchestration, and QEMU testing through a local execution service.

## Project creation wizard

The New OS wizard is hardware-first and has six stages: project identity and starter, virtual machine profile, architecture/firmware/bootloader, kernel design, guest resources, and review. Guest RAM (64–32,768 MiB, 64 MiB steps) and vCPU count (1–32) are available as synchronized sliders and exact numeric fields. A profile is not a retail PC emulation: Q35 and i440FX/PIIX are QEMU machine types. Q35/BIOS/GRUB and i440FX/BIOS/GRUB map to the current x86_64 native pipeline; Q35/UEFI, i686, AArch64 and RISC-V are explicitly marked scaffold-only.

Kernel type (monolithic, microkernel, hybrid or exokernel), purpose, scheduler direction and initial filesystem are recorded in the generated architecture blueprint. Planned subsystems are not represented as implemented code merely because a user selected them.

## Editor safety and Assembly support

- Monaco models and the plain-text fallback track edits; internal navigation offers **Save & leave**, **Leave without saving**, and **Stay in editor**.
- Browser reload/tab close uses the browser's native beforeunload confirmation. Browsers control the wording and do not allow a custom Save button in that native prompt.
- Autosave remains configurable. The editor uses a versioned dirty state so an edit made during a save is not incorrectly marked clean.
- NASM, GNU AS, Z80, MOS 6502 and Motorola 68000 use separate syntax tokenizers and can use an Assembly-specific font family/size. Token colors are configurable in Settings for Dark/Light themes; B/W remains grayscale.

## Hardware and historical source atlas

Architecture Studio contains 65 curated CPU, classic-PC, firmware and OS/kernel topics, cross-referenced with 33 study/work formats (2,145 searchable reference blueprints), plus 29 Assembly and linker starters. Topics include Intel 8086/8088/80286/80386, Z80, 6502, 68000, IBM PC/XT/AT, PIC/PIT/8042/16550/VGA, CP/M, MS-DOS, UNIX V6, MINIX, Linux 0.01, FreeBSD, Plan 9, ReactOS, Haiku and xv6 RISC-V. Each reference entry links to an original manual, source repository, archive or project documentation where available.

The 2,145 count is **source-topic × study-format combinations**, not 2,145 independent datasheets or working drivers. Historical repositories may have different license and completeness terms; verify source revision, license and hardware variant before reusing code. The separate OS Engineering Workflow Library contains 1,024 document templates (64 subsystem areas × 16 work types). Both libraries create editable project files.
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

The Machine workspace contains a QEMU viewport, serial output, a hardware profile and process controls. Its virtual device-frame selector supports modern monitors, CRT monitors, televisions, tablets, phones and projectors. These profiles change the viewport frame and scale only; they do not claim to change the guest's actual display resolution. The frontend uses the local execution service for QEMU lifecycle operations and a noVNC client for the VNC WebSocket stream.

### Native build and ISO export

A local build service can run the configured assembler, C/C++ cross-compilers, linker, GRUB ISO tooling and QEMU. Build results are reported only after the local service verifies the ELF/Multiboot2 output and returns an artifact.

**Current native build gate:** x86_64 + BIOS + GRUB + Multiboot2. The i686, AArch64 and RISC-V selections remain editable scaffolds; they are not currently claimed to produce bootable images.

## Architecture Studio

The Architecture workspace adds a searchable physical-device reference catalog with model, manufacturer, screen class, panel technology, size, resolution, refresh rate and selected manufacturer/specification links. A selected display reference is also shown in the Machine sidebar. These product records describe real display hardware; they do not cause QEMU to emulate the physical panel, EDID, refresh behavior or the original device electronics.

The same workspace exposes the current QEMU guest configuration separately: x86_64 machine profile (q35/pc), CPU model, vCPU count, guest RAM, VGA adapter, initial GRUB graphics mode and optional USB tablet pointer. QEMU's VGA adapters include standard VGA, Virtio VGA, QXL, Cirrus and headless. QXL guest drivers are needed for the best integration and QXL is primarily recommended with SPICE; Kerno's current display stream uses VNC. The initial GRUB graphics mode is a request that depends on the selected adapter and guest support, not a guarantee that a kernel framebuffer driver has initialized that resolution.

The Developer Toolbox contains a curated set of real tool/documentation references and a separate **1,024-entry OS Engineering Workflow Library** (64 engineering domains × 16 document actions). Selecting a workflow creates an editable Markdown design/checklist file in the current project. These are workflow documents, not 1,024 installed executable programs. Host tool scans call Kerno Local Service and report executable detection; they do not install tools. The toolbox also includes local read-only helpers for x86-64 four-level page-table address decoding, PCI BDF configuration-address calculation and ELF header inspection. The ELF file is read in the browser and is not uploaded or executed.

### Memory, drivers and storage scope

The Memory panel persists guest RAM, PMM address cap, heap/stack planning budgets and kernel link base. The native build validates the PMM cap against guest RAM and compiles the cap into the existing 4 KiB bitmap physical-frame allocator. Heap and stack values are budgets only; dynamic heap allocation/free, general page-table management, reclaim, swap, NUMA and DMA mapping remain incomplete.

The Driver and Storage panels can generate starter source/header files for PCI matching, PS/2, Virtio block/network, DMA, ACPI, VFS, RAMFS, FAT32 and Ext2. These are explicitly scaffolds unless a subsystem is marked implemented in the status map. Creating a starter does not silently claim hardware detection, DMA or filesystem read/write behavior.

## Virtual Labs and diagnostics

The landing page includes a Quick Panel with global Dark, Light and Black & White theme selection plus an optional Aero interface layer. Theme styling covers the landing page, tutorial center, settings, source editor, machine workspace and build views. The visual preferences for Aero and the virtual device frame are stored in the browser's Kerno IndexedDB metadata.

The Diagnostics lab checks browser capabilities and, when Kerno Local Service is paired, reads host hardware, installed toolchain executables and QEMU process status from the local API. A missing Local Service or pairing token is reported as unavailable rather than simulated as a passing result.

The Architecture readiness panel distinguishes the supported x86_64 + BIOS + GRUB + Multiboot2 native build path from i686, AArch64 and RISC-V scaffolds. It does not mark scaffold targets as bootable.

## Linux kernel preparation

The Linux lab can import, edit and export a partial `.config` seed for x86_64, ARM64 or RISC-V, run basic static checks for malformed lines, duplicate options and selected architecture flags, and export a minimal external-module starter (`.c`, `Kbuild`, `Makefile` and instructions). These checks are not the Linux kernel Kconfig system. Complete and validate the configuration against the exact kernel source tree (for example with the appropriate `make ARCH=... olddefconfig`). Kerno's current Local Service does not yet build full Linux kernel trees or external modules.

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

The Toolchain settings include a read-only host scan for the operating system, CPU architecture, logical CPU count, memory, Python runtime, command environment and PATH-resolved development tools. The scan requires Kerno Local Service to be paired.

On Windows, run `local-agent/diagnose-windows.cmd` from Command Prompt to independently check Python, NASM, x86_64 cross GCC/G++, linker, GRUB ISO tooling, xorriso and QEMU. It does not install software or modify PATH.

Kerno does not expose arbitrary shell execution through its browser API. Native build and QEMU operations use fixed argument arrays and validated project manifests.

## Run Kerno Local Service

The native service is a separate local process. It does not run inside the browser and it must be started by the user on the machine that should compile and run the guest OS.

Requirements:
- Python 3.10 or newer.
- For native x86_64 ISO builds: NASM, `x86_64-elf-g++`, `x86_64-elf-gcc`, `x86_64-elf-ld`, `grub-mkrescue` and `xorriso`.
- For emulator testing: `qemu-system-x86_64`.

Start the service:

**Windows:** run `local-agent/start-local-agent.bat`.

**Linux/macOS:** run `local-agent/start-local-agent.sh`.

The service binds only to `127.0.0.1:8765`. On startup it prints a pairing token. Copy that token into **Kerno Settings → Advanced → Pairing token**, keep the terminal service running, then use **Test local service** or **Connect local service** in Kerno.

The service stores its token and working files under `~/.kerno-local` (or the `KERNO_DATA_DIR` override). It exposes a loopback-only API, validates source paths and project-size limits, uses argument arrays rather than shell command strings, limits concurrent builds with a build lock, and manages QEMU process shutdown.

For a hosted Kerno website, the local service checks its Origin against the allow-list in `local-agent/local_agent.py`. Set `KERNO_ALLOWED_ORIGINS` to a comma-separated list of additional trusted website origins when self-hosting.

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
├── enhancements.css
├── script.js
├── enhancements.js
├── local-agent.js
├── novnc-client.js
└── local-agent/
    ├── local_agent.py
    ├── start-local-agent.bat
    ├── start-local-agent.sh
    └── README.md
```

## Development checks

The GitHub Actions validation workflow checks:
- JavaScript syntax for the browser scripts.
- Python syntax for the local service.

These syntax checks do not replace a native toolchain build, QEMU boot test, visual browser test or hardware test.

## Roadmap

1. Expand architecture-specific boot paths and validated toolchain profiles.
2. Add deeper kernel diagnostics and symbol/debug workflows.
3. Add robust process supervision, build cancellation and persistent artifact history.
4. Expand QEMU serial/VNC observability and machine profiles.
5. Validate each target through automated ISO and emulator boot tests.

## License

To be decided.
