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

## Windows Command Prompt diagnostics

Run `diagnose-windows.cmd` from Command Prompt to check Python, NASM, the x86_64 cross compilers, linker, GRUB ISO builder, xorriso and QEMU. It is read-only: it does not install software or change PATH.

Kerno's **Settings → Toolchain → Host PC & Command Prompt** panel can also inspect host OS, CPU architecture, logical CPU count, memory and PATH-resolved tool availability while the Local Service is connected.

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

All routes require the X-Kerno-Token header. Browser origins are restricted to the service allow-list.

- GET /api/v1/health
- POST /api/v1/toolchain
- POST /api/v1/memory/estimate
- POST /api/v1/build
- GET /api/v1/emulator/status
- POST /api/v1/emulator/start
- POST /api/v1/emulator/stop
- GET /api/v1/artifacts/{artifact_id}
- POST /api/v1/iso/import (raw application/octet-stream; X-Kerno-Project-Id and X-Kerno-Filename headers)

## ISO inspection and import (Local Agent 0.4.0)

The IDE can send an existing ISO image to the loopback service using the authenticated `POST /api/v1/iso/import` endpoint. The upload is streamed as raw `application/octet-stream` bytes; it is not converted to base64 or placed in the source manifest.

Before registering an image, the service checks:
- 2048-byte sector alignment and the ISO9660 Primary Volume Descriptor.
- Both-endian volume-space size fields and the volume-descriptor terminator.
- An El Torito boot record and validation catalog, including its checksum/signature.
- The default boot entry, platform ID and boot-image LBA.
- A SHA-256 digest calculated during upload.

When `xorriso` is available, the service also inventories file paths and extension counts. The import is limited to 8 GiB per image and checks free disk space before writing. Imported files are stored under `~/.kerno-local/artifacts` (Windows: `%USERPROFILE%\\.kerno-local\\artifacts`). A SHA-256-protected JSON registry record is stored beside each artifact. At Local Agent startup, records are restored only when the file remains inside the artifacts directory and its size and SHA-256 still match. The artifact endpoint can serve the registered image to the browser.

A recognized ISO is not necessarily bootable. The current QEMU profile accepts imported images only when the image advertises a valid x86 BIOS El Torito boot entry. EFI-only and data-only images can be inspected but are not reported as BIOS-bootable. Importing an ISO does **not** decompile the operating system into C/C++/Assembly source; it registers the original image for inspection and QEMU testing. Native Kerno builds remain a separate source-to-ISO pipeline.

### Local website origin policy

The service accepts its explicit origin list and HTTPS deployment URLs matching this Kerno project's Vercel team domain. Other websites remain blocked. For a custom domain or local development origin, set `KERNO_ALLOWED_ORIGINS` to a comma-separated list of exact origins, then restart the service.

## Native build health and ISO integrity

Each native build returns phase-by-phase health checks. The builder verifies the ELF64 x86_64 executable and entry segment, Multiboot2 header structure, GRUB compatibility when `grub-file` is available, the staged boot files, ISO9660 descriptors, El Torito validation/catalog entries, and an SHA-256 digest. An ISO is registered for download only after the required validations pass.

Starting QEMU repeats the ISO9660/El Torito and SHA-256 checks. A changed or legacy artifact without a recorded SHA-256 must be rebuilt using the current Local Agent before it can be booted.

After updating Kerno's repository, stop the previous Local Agent process and start it again from the updated `local-agent` folder. The running Python process does not update itself when the website is redeployed. Rebuild old projects to generate the new integrity metadata.

The build health report is a validation gate for the supported packaging format, not a guarantee that all kernel runtime behavior is correct. QEMU boot and the expected serial entry marker are separate checks.

## Current support boundary

The native ISO pipeline and QEMU boot profile currently support x86_64 + BIOS + GRUB + Multiboot2 only. Other architecture templates are source scaffolds and must not be treated as validated build targets.

The browser sends a structured manifest. The service validates relative file paths and project size, resolves executable names through PATH, starts tools using argument arrays (never shell=True), serializes builds with a process-wide build lock, and cleans temporary build workspaces after each request. The exported ISO is stored separately from the temporary compilation folder.

The starter physical memory manager uses a 4 KiB bitmap allocator within its first 1 GiB identity-mapped region. This is not a full kernel memory subsystem.
