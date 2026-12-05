# Kerno Local Service

Kerno Local Service is the native execution companion for the browser IDE.

## Requirements

- Python 3.10+
- x86_64 native build tools for the current build target:
  - NASM
  - x86_64-elf-g++
  - x86_64-elf-gcc
  - x86_64-elf-ld
  - grub-mkrescue
  - xorriso
- QEMU emulator: qemu-system-x86_64

The service can start without the build tools installed, but its toolchain scan will report missing executables and build requests will fail with a clear diagnostic.

## Windows native toolchain setup (MSYS2)

Kerno supports Windows-hosted native tools through the Local Service. The C/C++ compiler must still emit the bare-metal x86_64-elf target; the ordinary MinGW compiler target x86_64-w64-mingw32 is not suitable for this kernel build.

1. Install MSYS2 from its official installer and complete its first update.
2. In the UCRT64 terminal, install QEMU and NASM:

```sh
pacman -Syu
pacman -S --needed mingw-w64-ucrt-x86_64-qemu mingw-w64-ucrt-x86_64-nasm
```

3. In the MINGW64 terminal, install the bare-metal cross compiler and matching Binutils:

```sh
pacman -S --needed mingw-w64-x86_64-elf-gcc mingw-w64-x86_64-elf-binutils
```

4. In the MSYS terminal, install xorriso:

```sh
pacman -S --needed xorriso
```

5. Provide a compatible grub-mkrescue executable (and grub-file if available). Set its exact executable path in Settings → Toolchain → GRUB ISO builder if it is not on PATH.
6. Kerno checks known MSYS2 directories, including C:/msys64/ucrt64/bin, C:/msys64/mingw64/bin and C:/msys64/usr/bin. It also adds the selected executable's adjacent runtime directories to child process PATH so required DLLs can be resolved. Custom installations can be entered as full executable paths in Toolchain settings.
7. Stop and restart the Local Service after changing installed packages or PATH, then run Scan local toolchain.

The MSYS2 UCRT64 QEMU package is the Windows QEMU package documented by QEMU. MSYS2's x86_64-elf GCC and Binutils packages are cross-toolchain packages; do not substitute the ordinary UCRT64/MINGW64 host GCC package.

### WHPX acceleration

On supported Windows x86_64 systems, enable Windows Hypervisor Platform in Windows Features. Kerno asks the installed QEMU binary which accelerators it actually contains and checks the Windows feature state. Automatic mode chooses WHPX only when both checks pass; otherwise it uses TCG software emulation. An explicit WHPX selection fails with a diagnostic if the feature is not confirmed enabled.

Kerno does not silently install packages, change the system PATH, enable Windows features, or request administrator privileges. These are host-level changes controlled by the computer's owner.

## Windows Command Prompt diagnostics

Run `diagnose-windows.cmd` from Command Prompt to check Python, NASM, the x86_64 cross compilers, linker, GRUB ISO builder, xorriso and QEMU. It is read-only: it does not install software or change PATH.

Kerno's **Settings → Toolchain → Host PC & Command Prompt** panel can also inspect host OS, CPU architecture, logical CPU count, memory and PATH-resolved tool availability while the Local Service is connected.

## Automatic discovery, pairing and CMD integration

The Tools workspace checks the loopback discovery endpoint when opened. Discovery reports only the service identity and API version; it never returns the pairing token or host file paths. After the token is saved in **Settings → Advanced → Pairing token**, Kerno can authenticate host diagnostics and build requests.

On Windows, the Tools workspace provides two actions through the paired Local Service:
- **CMD diagnostics** runs a fixed, read-only allow-list of version and PATH checks for the Kerno toolchain.
- **Open Windows CMD** opens a native Command Prompt window in the Kerno local data directory. Commands typed into that window remain under the user's direct control.

The browser does not send arbitrary command strings to the Local Service. On Linux and macOS, use the general host diagnostics and the terminal already available on that system.

## Start

Windows:

```bat
start-local-agent.bat
```

Linux / macOS:

```sh
chmod +x start-local-agent.sh
./start-local-agent.sh
```

The service binds to 127.0.0.1:8765 and prints a pairing token. Paste the token into **Kerno Settings → Advanced → Pairing token**. Keep the terminal process running while building or testing.

## Data directory

By default, local service data is stored in:

```text
~/.kerno-local/
├── pairing.token
├── builds/
├── artifacts/
└── logs/
```

Set KERNO_DATA_DIR to use a different path. Set KERNO_LOCAL_PORT to change the port. Set KERNO_ALLOWED_ORIGINS to add extra trusted website origins as a comma-separated list.

## API

Operational routes require the X-Kerno-Token header. The read-only discovery route is the sole exception and is restricted to approved browser origins and loopback Host headers. Browser origins are restricted to the service allow-list.

- GET /api/v1/discovery (read-only, no token; allow-listed browser origins only)
- GET /api/v1/health
- POST /api/v1/toolchain
- POST /api/v1/memory/estimate
- POST /api/v1/build
- GET /api/v1/emulator/status
- POST /api/v1/emulator/start
- POST /api/v1/emulator/stop
- GET /api/v1/artifacts/{artifact_id}

## Build health and ISO integrity (Local Agent 0.5.0)

Each native build returns phase-by-phase health checks. The builder verifies the ELF64 x86_64 executable and entry segment, Multiboot2 header structure, GRUB compatibility when `grub-file` is available, the staged boot files, ISO9660 descriptors, El Torito validation/catalog entries, and an SHA-256 digest. An ISO is registered for download only after the required validations pass.

Starting QEMU repeats the ISO9660/El Torito and SHA-256 checks. A changed or legacy artifact without a recorded SHA-256 must be rebuilt using the current Local Agent before it can be booted.

After updating Kerno's repository, stop the previous Local Agent process and start it again from the updated `local-agent` folder. The running Python process does not update itself when the website is redeployed. Rebuild old projects to generate the new integrity metadata.

The build health report is a validation gate for the supported packaging format, not a guarantee that all kernel runtime behavior is correct. QEMU boot and the expected serial entry marker are separate checks.

## Current support boundary

The native ISO pipeline and QEMU boot profile currently support x86_64 + BIOS + GRUB + Multiboot2 only. Other architecture templates are source scaffolds and must not be treated as validated build targets.

The browser sends a structured manifest. The service validates relative file paths and project size, resolves executable names through PATH and known Windows tool directories, validates the exact bare-metal compiler ABI with freestanding C/C++ and NASM smoke probes, starts tools using argument arrays (never shell=True), serializes builds with a process-wide build lock, and cleans temporary build workspaces after each request. The exported ISO is stored separately from the temporary compilation folder.

The starter physical memory manager uses a 4 KiB bitmap allocator within its first 1 GiB identity-mapped region. This is not a full kernel memory subsystem.
