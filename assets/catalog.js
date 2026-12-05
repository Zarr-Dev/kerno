(function () {
  "use strict";
  // Curated, searchable starter catalogue. Add reviewed records here; never pad the library with duplicates.
  window.KERNO_ASSET_CATALOG = [
  {
    "id": "snippet-multiboot2-header",
    "title": "Multiboot2 header",
    "category": "snippet",
    "kind": "code",
    "language": "asm",
    "path": "boot/multiboot2-header.asm",
    "description": "Small NASM header example. Keep the header correctly aligned and verify its checksum during the native build.",
    "tags": [
      "nasm",
      "boot",
      "multiboot2",
      "x86_64"
    ],
    "content": "BITS 32\nSECTION .multiboot\nALIGN 8\n\nMB2_HEADER_MAGIC equ 0xE85250D6\nMB2_ARCH_I386    equ 0\nMB2_HEADER_LENGTH equ (mb2_header_end - mb2_header)\nMB2_CHECKSUM     equ -(MB2_HEADER_MAGIC + MB2_ARCH_I386 + MB2_HEADER_LENGTH)\n\nmb2_header:\n    dd MB2_HEADER_MAGIC\n    dd MB2_ARCH_I386\n    dd MB2_HEADER_LENGTH\n    dd MB2_CHECKSUM\n    dw 0\n    dw 0\n    dd 8\nmb2_header_end:"
  },
  {
    "id": "snippet-nasm-entry",
    "title": "NASM entry skeleton",
    "category": "snippet",
    "kind": "code",
    "language": "asm",
    "path": "boot/example-entry.asm",
    "description": "Minimal entry-file layout for studying labels, sections and a fail-stop loop. It is not a replacement for Kerno's validated boot entry.",
    "tags": [
      "assembly",
      "nasm",
      "entry",
      "boot"
    ],
    "content": "BITS 32\nSECTION .text\nGLOBAL example_entry\n\nexample_entry:\n    cli\n.halt:\n    hlt\n    jmp .halt"
  },
  {
    "id": "snippet-kernel-cpp",
    "title": "C++ kernel entry",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "src/kernel_entry_example.cpp",
    "description": "C-linkage entry point example so the linker sees a predictable symbol name. Adapt its parameters to the boot protocol.",
    "tags": [
      "cpp",
      "kernel",
      "entry",
      "c-linkage"
    ],
    "content": "#include <stdint.h>\n\nextern \"C\" void kernel_main(uint32_t boot_magic, uintptr_t boot_info) {\n    (void)boot_magic;\n    (void)boot_info;\n\n    for (;;) {\n        __asm__ volatile (\"hlt\");\n    }\n}"
  },
  {
    "id": "snippet-kernel-c",
    "title": "C kernel entry",
    "category": "snippet",
    "kind": "code",
    "language": "c",
    "path": "src/kernel_entry_example.c",
    "description": "Equivalent entry point in C. The final symbol name and calling convention must match the Assembly entry stub.",
    "tags": [
      "c",
      "kernel",
      "entry"
    ],
    "content": "#include <stdint.h>\n\nvoid kernel_main(uint32_t boot_magic, uintptr_t boot_info) {\n    (void)boot_magic;\n    (void)boot_info;\n\n    for (;;) {\n        __asm__ volatile (\"hlt\");\n    }\n}"
  },
  {
    "id": "snippet-linker-script",
    "title": "ELF linker layout",
    "category": "snippet",
    "kind": "code",
    "language": "linker",
    "path": "linker-example.ld",
    "description": "Illustrates the entry symbol and common ELF sections. Review addresses and Multiboot2 placement against the selected boot protocol.",
    "tags": [
      "linker",
      "elf",
      "sections",
      "entry"
    ],
    "content": "ENTRY(_start)\n\nSECTIONS\n{\n    . = 1M;\n\n    .multiboot ALIGN(8) : {\n        KEEP(*(.multiboot))\n    }\n\n    .text ALIGN(4K) : {\n        *(.text .text.*)\n    }\n\n    .rodata ALIGN(4K) : {\n        *(.rodata .rodata.*)\n    }\n\n    .data ALIGN(4K) : {\n        *(.data .data.*)\n    }\n\n    .bss ALIGN(4K) : {\n        *(COMMON)\n        *(.bss .bss.*)\n    }\n}"
  },
  {
    "id": "snippet-grub-config",
    "title": "GRUB Multiboot2 menu",
    "category": "snippet",
    "kind": "code",
    "language": "ini",
    "path": "boot/grub-example.cfg",
    "description": "Example menu entry that asks GRUB to load a Multiboot2 kernel. The path must match the files staged inside the ISO.",
    "tags": [
      "grub",
      "boot",
      "multiboot2",
      "iso"
    ],
    "content": "set timeout=3\nset default=0\n\nmenuentry \"Kerno learning kernel\" {\n    multiboot2 /boot/kernel.elf\n    boot\n}"
  },
  {
    "id": "snippet-serial-port",
    "title": "COM1 serial output helper",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "src/serial-example.cpp",
    "description": "Tiny x86 port-I/O example for sending one byte to a configured serial port. It is a teaching fragment, not a complete UART driver.",
    "tags": [
      "serial",
      "com1",
      "diagnostics",
      "x86"
    ],
    "content": "#include <stdint.h>\n\nstatic inline void outb(uint16_t port, uint8_t value) {\n    __asm__ volatile (\"outb %0, %1\" : : \"a\"(value), \"Nd\"(port));\n}\n\nvoid serial_write_byte(uint8_t value) {\n    constexpr uint16_t COM1_DATA = 0x3F8;\n    outb(COM1_DATA, value);\n}"
  },
  {
    "id": "snippet-vga-text",
    "title": "VGA text buffer",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "src/vga-text-example.cpp",
    "description": "Demonstrates a simple text-cell write to the legacy VGA text buffer. Hardware availability and behavior vary with firmware and emulated display hardware.",
    "tags": [
      "vga",
      "console",
      "text-mode",
      "memory"
    ],
    "content": "#include <stdint.h>\n\nvolatile uint16_t* const VGA_TEXT = reinterpret_cast<volatile uint16_t*>(0xB8000);\n\nvoid vga_write_cell(uint32_t index, char character, uint8_t color) {\n    const uint16_t cell = (static_cast<uint16_t>(color) << 8)\n                        | static_cast<uint8_t>(character);\n    VGA_TEXT[index] = cell;\n}"
  },
  {
    "id": "snippet-idt-entry",
    "title": "IDT gate data structure",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "include/kernel/idt-example.h",
    "description": "A packed 64-bit IDT gate layout example. Descriptor encoding and handler addresses need architecture-specific review before use.",
    "tags": [
      "idt",
      "interrupts",
      "x86_64",
      "descriptor"
    ],
    "content": "#pragma once\n#include <stdint.h>\n\nstruct __attribute__((packed)) IdtGate64 {\n    uint16_t offsetLow;\n    uint16_t selector;\n    uint8_t  ist;\n    uint8_t  attributes;\n    uint16_t offsetMiddle;\n    uint32_t offsetHigh;\n    uint32_t reserved;\n};\n\nstatic_assert(sizeof(IdtGate64) == 16, \"IDT gate must be 16 bytes\");"
  },
  {
    "id": "snippet-gdt-entry",
    "title": "GDT descriptor layout",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "include/kernel/gdt-example.h",
    "description": "Shows the packed fields of a conventional x86 segment descriptor. Descriptor flags and privilege semantics are intentionally left for study.",
    "tags": [
      "gdt",
      "segmentation",
      "x86",
      "descriptor"
    ],
    "content": "#pragma once\n#include <stdint.h>\n\nstruct __attribute__((packed)) GdtEntry {\n    uint16_t limitLow;\n    uint16_t baseLow;\n    uint8_t  baseMiddle;\n    uint8_t  access;\n    uint8_t  limitFlags;\n    uint8_t  baseHigh;\n};\n\nstatic_assert(sizeof(GdtEntry) == 8, \"GDT entry must be 8 bytes\");"
  },
  {
    "id": "snippet-cpuid-vendor",
    "title": "Read CPU vendor string",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "src/cpuid-vendor-example.cpp",
    "description": "Reads the CPU vendor identifier using CPUID leaf 0 on x86. Check CPU support and compiler constraints when adapting this example.",
    "tags": [
      "cpuid",
      "cpu",
      "x86_64",
      "hardware"
    ],
    "content": "#include <stdint.h>\n\nstruct CpuVendor {\n    char text[13]{};\n};\n\nCpuVendor read_cpu_vendor() {\n    uint32_t eax = 0, ebx = 0, ecx = 0, edx = 0;\n    __asm__ volatile (\"cpuid\"\n        : \"+a\"(eax), \"=b\"(ebx), \"=c\"(ecx), \"=d\"(edx)\n        :\n        : \"memory\");\n\n    CpuVendor vendor{};\n    *reinterpret_cast<uint32_t*>(&vendor.text[0]) = ebx;\n    *reinterpret_cast<uint32_t*>(&vendor.text[4]) = edx;\n    *reinterpret_cast<uint32_t*>(&vendor.text[8]) = ecx;\n    vendor.text[12] = '\\0';\n    return vendor;\n}"
  },
  {
    "id": "snippet-memory-constants",
    "title": "Page-size constants",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "include/kernel/page-constants.h",
    "description": "Names common page-size quantities. Defining constants does not enable paging or map physical memory.",
    "tags": [
      "memory",
      "paging",
      "page-size",
      "constants"
    ],
    "content": "#pragma once\n#include <stdint.h>\n\nconstexpr uint64_t PAGE_SIZE_4K = 4ULL * 1024ULL;\nconstexpr uint64_t PAGE_SIZE_2M = 2ULL * 1024ULL * 1024ULL;\nconstexpr uint64_t PAGE_SIZE_1G = 1024ULL * 1024ULL * 1024ULL;\n\nconstexpr bool is_page_aligned(uint64_t address) {\n    return (address % PAGE_SIZE_4K) == 0;\n}"
  },
  {
    "id": "snippet-freestanding-memcpy",
    "title": "Freestanding memcpy",
    "category": "snippet",
    "kind": "code",
    "language": "c",
    "path": "src/memory-copy-example.c",
    "description": "A small byte-copy primitive useful for understanding a freestanding runtime. Verify overlap requirements before using it as a general memory routine.",
    "tags": [
      "freestanding",
      "memory",
      "memcpy",
      "runtime"
    ],
    "content": "#include <stddef.h>\n\nvoid* kerno_memcpy(void* destination, const void* source, size_t count) {\n    unsigned char* out = (unsigned char*)destination;\n    const unsigned char* in = (const unsigned char*)source;\n\n    for (size_t i = 0; i < count; ++i) {\n        out[i] = in[i];\n    }\n    return destination;\n}"
  },
  {
    "id": "snippet-panic",
    "title": "Kernel panic placeholder",
    "category": "snippet",
    "kind": "code",
    "language": "cpp",
    "path": "src/panic-example.cpp",
    "description": "A visible fail-stop placeholder for unrecoverable kernel errors. Add diagnostics and platform-specific shutdown behavior separately.",
    "tags": [
      "panic",
      "diagnostics",
      "kernel"
    ],
    "content": "[[noreturn]] void kernel_panic(const char* reason) {\n    (void)reason;\n    __asm__ volatile (\"cli\");\n    for (;;) {\n        __asm__ volatile (\"hlt\");\n    }\n}"
  },
  {
    "id": "snippet-gas-function",
    "title": "GNU Assembly function",
    "category": "snippet",
    "kind": "code",
    "language": "asm-gas",
    "path": "boot/example-gas.S",
    "description": "Basic GNU assembler syntax with a globally visible symbol. This is a syntax reference, not a complete boot sequence.",
    "tags": [
      "gas",
      "gnu-as",
      "assembly",
      "symbol"
    ],
    "content": ".section .text\n.global kerno_example\n.type kerno_example, @function\n\nkerno_example:\n    ret\n.size kerno_example, .-kerno_example"
  },
  {
    "id": "snippet-makefile",
    "title": "Learning Makefile",
    "category": "snippet",
    "kind": "code",
    "language": "makefile",
    "path": "Makefile.example",
    "description": "A generic Makefile pattern for learning dependencies and build targets. Kerno's currently validated native build pipeline uses its Local Service rather than this file.",
    "tags": [
      "make",
      "build",
      "dependency"
    ],
    "content": "AS := nasm\nCC := x86_64-elf-gcc\nCXX := x86_64-elf-g++\nLD := x86_64-elf-ld\n\n.PHONY: all clean\nall:\n\t@echo \"Connect this learning Makefile to your own reviewed source list.\"\n\nclean:\n\t@echo \"No build output configured.\""
  },
  {
    "id": "snippet-gdb",
    "title": "GDB initial session",
    "category": "snippet",
    "kind": "code",
    "language": "text",
    "path": "debug/kerno.gdb.example",
    "description": "Starter commands for an externally configured GDB/QEMU session. The matching QEMU debug stub must be enabled separately.",
    "tags": [
      "gdb",
      "debug",
      "qemu",
      "symbols"
    ],
    "content": "set architecture i386:x86-64\nset pagination off\n# Load symbols after the kernel ELF has been built.\n# symbol-file out/kernel.elf\n# Connect only to a QEMU debug endpoint you started and trust.\n# target remote 127.0.0.1:1234"
  },
  {
    "id": "snippet-bss",
    "title": "BSS zero-initialized data",
    "category": "snippet",
    "kind": "code",
    "language": "c",
    "path": "src/bss-example.c",
    "description": "Illustrates zero-initialized global data in the BSS section. Startup code and linker layout must preserve the expected semantics.",
    "tags": [
      "bss",
      "linker",
      "memory"
    ],
    "content": "#include <stdint.h>\n\nstatic uint32_t boot_counter;\nstatic uint8_t scratch_buffer[256];\n\nvoid bss_example(void) {\n    boot_counter += 1;\n    scratch_buffer[0] = (uint8_t)boot_counter;\n}"
  },
  {
    "id": "snippet-compiler-flags",
    "title": "Freestanding compile flags",
    "category": "snippet",
    "kind": "code",
    "language": "text",
    "path": "docs/freestanding-flags.example",
    "description": "Documents the role of common freestanding compiler flags. The active Kerno Local Service build configuration remains authoritative.",
    "tags": [
      "gcc",
      "freestanding",
      "compiler",
      "flags"
    ],
    "content": "-ffreestanding\n-fno-builtin\n-fno-stack-protector\n-fno-pic\n-fno-pie\n-mno-red-zone\n\nReview each flag against the ABI, compiler version and kernel design.\nA freestanding build does not provide a standard library automatically."
  },
  {
    "id": "cpu-intel-8086",
    "title": "Intel 8086",
    "category": "cpu",
    "kind": "reference",
    "description": "The 8086 established the original 16-bit x86 instruction-set lineage and segmented memory model used by early PC software.",
    "tags": [
      "intel",
      "x86",
      "16-bit",
      "historic"
    ],
    "era": "1978 · Early x86"
  },
  {
    "id": "cpu-intel-80286",
    "title": "Intel 80286",
    "category": "cpu",
    "kind": "reference",
    "description": "A 16-bit x86 processor associated with protected mode and the PC/AT generation. Useful when studying the transition beyond the original 8086 model.",
    "tags": [
      "intel",
      "x86",
      "16-bit",
      "protected-mode"
    ],
    "era": "1980s · PC/AT"
  },
  {
    "id": "cpu-intel-80386",
    "title": "Intel 80386",
    "category": "cpu",
    "kind": "reference",
    "description": "Introduced 32-bit x86 operation and paging support, forming a key foundation for protected-mode operating systems.",
    "tags": [
      "intel",
      "x86",
      "32-bit",
      "paging"
    ],
    "era": "1980s · 32-bit x86"
  },
  {
    "id": "cpu-intel-80486",
    "title": "Intel 80486",
    "category": "cpu",
    "kind": "reference",
    "description": "An evolution of 32-bit x86 that integrated more execution and memory-system functionality than earlier PC processors.",
    "tags": [
      "intel",
      "x86",
      "32-bit",
      "486"
    ],
    "era": "Late 1980s–1990s"
  },
  {
    "id": "cpu-intel-pentium",
    "title": "Intel Pentium",
    "category": "cpu",
    "kind": "reference",
    "description": "A major 1990s x86 generation. Its history is useful for studying superscalar execution and the evolution of PC platforms.",
    "tags": [
      "intel",
      "pentium",
      "x86",
      "superscalar"
    ],
    "era": "1990s · P5 family"
  },
  {
    "id": "cpu-intel-pentium-pro",
    "title": "Intel Pentium Pro",
    "category": "cpu",
    "kind": "reference",
    "description": "A P6-family design associated with out-of-order execution and the foundations of several later Intel desktop/server generations.",
    "tags": [
      "intel",
      "p6",
      "out-of-order",
      "x86"
    ],
    "era": "1990s · P6 family"
  },
  {
    "id": "cpu-amd-k6",
    "title": "AMD K6",
    "category": "cpu",
    "kind": "reference",
    "description": "An important competing x86 processor family from the late 1990s. Useful for comparing the PC CPU ecosystem beyond Intel.",
    "tags": [
      "amd",
      "k6",
      "x86",
      "historic"
    ],
    "era": "Late 1990s"
  },
  {
    "id": "cpu-intel-pentium-ii",
    "title": "Intel Pentium II",
    "category": "cpu",
    "kind": "reference",
    "description": "A P6-derived generation that became familiar in late-1990s desktop PCs. A useful reference point for legacy chipset and firmware studies.",
    "tags": [
      "intel",
      "pentium-ii",
      "p6",
      "legacy-pc"
    ],
    "era": "Late 1990s"
  },
  {
    "id": "cpu-amd-athlon64",
    "title": "AMD Athlon 64",
    "category": "cpu",
    "kind": "reference",
    "description": "A landmark desktop x86-64 generation that helped bring 64-bit x86 computing to mainstream PCs.",
    "tags": [
      "amd",
      "athlon",
      "x86_64",
      "64-bit"
    ],
    "era": "2000s · x86-64"
  },
  {
    "id": "cpu-intel-core2",
    "title": "Intel Core 2",
    "category": "cpu",
    "kind": "reference",
    "description": "A widely used 64-bit PC generation that helps illustrate the move toward modern multi-core desktop processors.",
    "tags": [
      "intel",
      "core",
      "x86_64",
      "multi-core"
    ],
    "era": "Mid/late 2000s"
  },
  {
    "id": "cpu-intel-nehalem",
    "title": "Intel Nehalem",
    "category": "cpu",
    "kind": "reference",
    "description": "A Core microarchitecture generation associated with a major platform refresh and an integrated memory-controller design.",
    "tags": [
      "intel",
      "nehalem",
      "x86_64",
      "microarchitecture"
    ],
    "era": "Late 2000s"
  },
  {
    "id": "cpu-amd-zen",
    "title": "AMD Zen",
    "category": "cpu",
    "kind": "reference",
    "description": "The modern Zen family is a useful case study in contemporary x86-64 CPU evolution, chiplet design and multi-core products.",
    "tags": [
      "amd",
      "zen",
      "x86_64",
      "modern"
    ],
    "era": "2017 onward"
  },
  {
    "id": "cpu-arm-cortex-a53",
    "title": "ARM Cortex-A53",
    "category": "cpu",
    "kind": "reference",
    "description": "An ARMv8-A 64-bit capable core used in many embedded and mobile platforms. Its ISA and platform boot model differ from x86 PCs.",
    "tags": [
      "arm",
      "cortex-a53",
      "aarch64",
      "embedded"
    ],
    "era": "2010s · ARMv8-A"
  },
  {
    "id": "cpu-riscv",
    "title": "RISC-V RV64",
    "category": "cpu",
    "kind": "reference",
    "description": "An open ISA ecosystem with a modular design. Use it to compare instruction-set architecture and platform boot requirements with x86-64 and AArch64.",
    "tags": [
      "risc-v",
      "rv64",
      "isa",
      "open-isa"
    ],
    "era": "Modern open ISA"
  },
  {
    "id": "hw-vga-text",
    "title": "VGA text memory",
    "category": "hardware",
    "kind": "reference",
    "description": "A legacy text display model often used in early x86 kernel tutorials. Availability and behavior vary with firmware and emulated display hardware.",
    "tags": [
      "vga",
      "display",
      "legacy-pc"
    ],
    "era": "Legacy display"
  },
  {
    "id": "hw-com1",
    "title": "COM1 serial interface",
    "category": "hardware",
    "kind": "reference",
    "description": "A conventional PC serial-port address used for early boot diagnostics. QEMU can capture serial output for observing kernel messages.",
    "tags": [
      "serial",
      "com1",
      "uart",
      "diagnostics"
    ],
    "era": "Legacy I/O"
  },
  {
    "id": "hw-8259-pic",
    "title": "8259A PIC",
    "category": "hardware",
    "kind": "reference",
    "description": "The legacy Programmable Interrupt Controller model found in traditional PC-compatible interrupt designs. Modern systems commonly use additional interrupt-routing hardware.",
    "tags": [
      "pic",
      "interrupt",
      "legacy-pc"
    ],
    "era": "Legacy interrupt controller"
  },
  {
    "id": "hw-pit",
    "title": "8253/8254 PIT",
    "category": "hardware",
    "kind": "reference",
    "description": "The legacy Programmable Interval Timer family used by older PC-compatible systems for timing and periodic events.",
    "tags": [
      "pit",
      "timer",
      "8254",
      "legacy"
    ],
    "era": "Legacy timer"
  },
  {
    "id": "hw-cmos-rtc",
    "title": "CMOS / RTC",
    "category": "hardware",
    "kind": "reference",
    "description": "A traditional PC real-time clock and configuration interface. Access details depend on chipset and platform firmware.",
    "tags": [
      "rtc",
      "cmos",
      "clock",
      "legacy"
    ],
    "era": "Legacy platform"
  },
  {
    "id": "hw-ps2",
    "title": "PS/2 controller",
    "category": "hardware",
    "kind": "reference",
    "description": "A legacy interface associated with keyboard and mouse input on PC-compatible machines. It is useful when studying early input drivers.",
    "tags": [
      "ps2",
      "keyboard",
      "mouse",
      "legacy"
    ],
    "era": "Legacy input"
  },
  {
    "id": "hw-pci",
    "title": "PCI configuration space",
    "category": "hardware",
    "kind": "reference",
    "description": "A standard mechanism for discovering and configuring PCI devices. A complete implementation must account for the platform's PCI access method.",
    "tags": [
      "pci",
      "enumeration",
      "devices"
    ],
    "era": "PC expansion bus"
  },
  {
    "id": "hw-mmio",
    "title": "Memory-mapped I/O",
    "category": "hardware",
    "kind": "reference",
    "description": "A device interface in which registers are exposed through memory addresses. Correct access width, ordering and mapping depend on the device and architecture.",
    "tags": [
      "mmio",
      "memory",
      "device-driver"
    ],
    "era": "Cross-platform concept"
  },
  {
    "id": "hw-acpi",
    "title": "ACPI tables",
    "category": "hardware",
    "kind": "reference",
    "description": "Firmware-provided tables describing platform hardware and configuration. An OS parses them to discover system information and supported power functions.",
    "tags": [
      "acpi",
      "firmware",
      "tables"
    ],
    "era": "Modern PC firmware"
  },
  {
    "id": "hw-bios",
    "title": "Legacy BIOS",
    "category": "hardware",
    "kind": "reference",
    "description": "Traditional PC firmware interface that initializes hardware and selects a boot device before handing control to a bootloader.",
    "tags": [
      "bios",
      "firmware",
      "boot"
    ],
    "era": "Legacy firmware"
  },
  {
    "id": "hw-uefi",
    "title": "UEFI firmware",
    "category": "hardware",
    "kind": "reference",
    "description": "A modern firmware specification with defined boot services and executable image formats. Kerno's current native ISO path is BIOS/GRUB, not UEFI.",
    "tags": [
      "uefi",
      "firmware",
      "boot"
    ],
    "era": "Modern firmware"
  },
  {
    "id": "tool-nasm",
    "title": "NASM",
    "category": "tool",
    "kind": "tool",
    "description": "An x86 assembler used by Kerno's current boot-source pipeline. Verify the executable is on PATH and matches the configured tool name.",
    "tags": [
      "assembler",
      "x86",
      "nasm",
      "required"
    ],
    "docsUrl": "https://www.nasm.us/doc/"
  },
  {
    "id": "tool-gcc",
    "title": "GCC cross compiler",
    "category": "tool",
    "kind": "tool",
    "description": "The C compiler used for freestanding kernel translation units. The Kerno build checks the compiler target triple before compiling.",
    "tags": [
      "compiler",
      "gcc",
      "cross-compiler",
      "required"
    ],
    "docsUrl": "https://gcc.gnu.org/onlinedocs/"
  },
  {
    "id": "tool-gpp",
    "title": "G++ cross compiler",
    "category": "tool",
    "kind": "tool",
    "description": "The C++ compiler used for freestanding kernel translation units. Its target must be x86_64 for the current native build path.",
    "tags": [
      "compiler",
      "g++",
      "cross-compiler",
      "required"
    ],
    "docsUrl": "https://gcc.gnu.org/onlinedocs/"
  },
  {
    "id": "tool-binutils",
    "title": "GNU Binutils",
    "category": "tool",
    "kind": "tool",
    "description": "A collection of low-level binary utilities. Kerno uses the cross-linker and can use inspection tools such as readelf and objcopy.",
    "tags": [
      "binutils",
      "linker",
      "elf",
      "toolchain"
    ],
    "docsUrl": "https://sourceware.org/binutils/"
  },
  {
    "id": "tool-ld",
    "title": "GNU ld linker",
    "category": "tool",
    "kind": "tool",
    "description": "Combines object files according to a linker script and produces the kernel ELF image. Review section placement and the entry symbol.",
    "tags": [
      "ld",
      "linker",
      "elf",
      "required"
    ],
    "docsUrl": "https://sourceware.org/binutils/docs/ld/"
  },
  {
    "id": "tool-grub",
    "title": "GNU GRUB",
    "category": "tool",
    "kind": "tool",
    "description": "The bootloader used by Kerno's validated BIOS/Multiboot2 ISO path. The GRUB menu must refer to the staged kernel path.",
    "tags": [
      "grub",
      "bootloader",
      "multiboot2",
      "required"
    ],
    "docsUrl": "https://www.gnu.org/software/grub/manual/grub/grub.html"
  },
  {
    "id": "tool-xorriso",
    "title": "xorriso",
    "category": "tool",
    "kind": "tool",
    "description": "An ISO image utility used by the GRUB rescue-image packaging workflow. It must be available to grub-mkrescue.",
    "tags": [
      "iso",
      "xorriso",
      "packaging",
      "required"
    ],
    "docsUrl": "https://www.gnu.org/software/xorriso/"
  },
  {
    "id": "tool-qemu",
    "title": "QEMU system emulator",
    "category": "tool",
    "kind": "tool",
    "description": "Emulates a complete machine so the generated guest OS can be started and inspected without physical hardware.",
    "tags": [
      "qemu",
      "emulator",
      "virtual-machine"
    ],
    "docsUrl": "https://www.qemu.org/docs/master/system/index.html"
  },
  {
    "id": "tool-python",
    "title": "Python runtime",
    "category": "tool",
    "kind": "tool",
    "description": "Runs the Kerno Local Service on the host. The service requires Python 3.10 or newer.",
    "tags": [
      "python",
      "local-service",
      "runtime",
      "required"
    ],
    "docsUrl": "https://docs.python.org/3/"
  },
  {
    "id": "tool-make",
    "title": "GNU Make",
    "category": "tool",
    "kind": "tool",
    "description": "A build automation utility commonly used to describe source dependencies and repeatable build targets. It is not required by Kerno's current native build endpoint.",
    "tags": [
      "make",
      "automation",
      "optional"
    ],
    "docsUrl": "https://www.gnu.org/software/make/manual/"
  },
  {
    "id": "tool-gdb",
    "title": "GDB",
    "category": "tool",
    "kind": "tool",
    "description": "A debugger that can inspect symbols and execution when QEMU is separately configured with a debugging endpoint.",
    "tags": [
      "gdb",
      "debugger",
      "optional"
    ],
    "docsUrl": "https://sourceware.org/gdb/current/onlinedocs/gdb.html"
  },
  {
    "id": "tool-git",
    "title": "Git",
    "category": "tool",
    "kind": "tool",
    "description": "Tracks source changes and supports branches, commits and collaboration. Keep generated build artifacts and local pairing tokens out of source control.",
    "tags": [
      "git",
      "version-control",
      "workflow"
    ],
    "docsUrl": "https://git-scm.com/docs"
  },
  {
    "id": "tool-llvm",
    "title": "LLVM / Clang",
    "category": "tool",
    "kind": "tool",
    "description": "An alternative compiler and toolchain ecosystem for low-level development. It is an educational option and is not wired into the current Kerno build pipeline.",
    "tags": [
      "llvm",
      "clang",
      "compiler",
      "optional"
    ],
    "docsUrl": "https://llvm.org/docs/"
  },
  {
    "id": "tool-osdev",
    "title": "OSDev Wiki",
    "category": "tool",
    "kind": "reference",
    "description": "Community-maintained operating-system development notes. Use it as a learning companion and cross-check architecture details with official manuals.",
    "tags": [
      "osdev",
      "learning",
      "community"
    ],
    "docsUrl": "https://wiki.osdev.org/Main_Page"
  }
];
})();
