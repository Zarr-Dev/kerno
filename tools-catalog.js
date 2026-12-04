/* Kerno offline-first Tools catalog.
 * Entries are curated learning aids/templates. Standards and processor manuals
 * remain authoritative; links open the upstream documentation.
 */
globalThis.KernoToolCatalog = Object.freeze([
  {id:"template-cpp-entry",title:"C++ kernel entry",category:"templates",kind:"template",filename:"kernel.cpp",summary:"A small freestanding C++ entry point. Add your own runtime setup and hardware initialization.",tags:["C++","kernel","entry","freestanding"],content:`#include <stdint.h>

extern "C" void kernel_main(uint32_t boot_magic, uint32_t boot_info) {
    (void)boot_magic;
    (void)boot_info;

    // Initialize the kernel subsystems here.
    for (;;) {
        __asm__ volatile ("hlt");
    }
}
`},
  {id:"template-c-entry",title:"C kernel entry",category:"templates",kind:"template",filename:"kernel.c",summary:"A plain C entry function for a freestanding kernel project.",tags:["C","kernel","entry"],content:`#include <stdint.h>

void kernel_main(uint32_t boot_magic, uint32_t boot_info) {
    (void)boot_magic;
    (void)boot_info;

    // Initialize memory, interrupts and drivers after validating boot data.
    for (;;) {
        __asm__ volatile ("hlt");
    }
}
`},
  {id:"template-nasm-halt",title:"NASM halt loop",category:"templates",kind:"template",filename:"halt-loop.asm",summary:"A minimal x86 halt loop for a kernel that has already entered the expected CPU mode.",tags:["NASM","x86","halt"],content:`BITS 64
SECTION .text
GLOBAL kernel_idle

kernel_idle:
    hlt
    jmp kernel_idle
`},
  {id:"template-gas-entry",title:"GNU Assembly entry skeleton",category:"templates",kind:"template",filename:"entry.S",summary:"GNU assembler syntax entry skeleton. The symbol and CPU mode must match the boot protocol and linker script.",tags:["GAS","Assembly","entry"],content:`.section .text
.global _start
.type _start, @function

_start:
    cli
    # Establish a valid stack before calling C/C++ code.
    // Replace this placeholder with a stack symbol from your linker script.
1:
    hlt
    jmp 1b
`},
  {id:"template-linker",title:"ELF linker script skeleton",category:"templates",kind:"template",filename:"linker.ld",summary:"A starting layout for kernel sections. Validate addresses, alignment and boot protocol before building.",tags:["ELF","linker","sections"],content:`ENTRY(_start)

SECTIONS
{
    . = 1M;

    .text ALIGN(4K) : {
        KEEP(*(.multiboot))
        *(.text .text.*)
    }

    .rodata ALIGN(4K) : {
        *(.rodata .rodata.*)
    }

    .data ALIGN(4K) : {
        *(.data .data.*)
    }

    .bss ALIGN(4K) : {
        *(COMMON)
        *(.bss .bss.*)
    }
}
`},
  {id:"template-grub",title:"GRUB Multiboot2 menu",category:"templates",kind:"template",filename:"boot/grub.cfg",summary:"A simple GRUB menu entry. The kernel must contain a valid Multiboot2 header.",tags:["GRUB","Multiboot2","boot"],content:`set timeout=3
set default=0

menuentry "Kerno OS" {
    multiboot2 /boot/kernel.elf
    boot
}
`},
  {id:"template-makefile",title:"Cross-compile Makefile",category:"templates",kind:"template",filename:"Makefile",summary:"A starter Makefile for separate compiler, assembler and linker steps. Adjust source paths for your project.",tags:["Makefile","GCC","NASM","build"],content:`ARCH ?= x86_64
CC   ?= x86_64-elf-gcc
CXX  ?= x86_64-elf-g++
AS   ?= nasm
LD   ?= x86_64-elf-ld

CFLAGS   := -ffreestanding -fno-stack-protector -fno-pic -mno-red-zone -Wall -Wextra
CXXFLAGS := $(CFLAGS) -fno-exceptions -fno-rtti
LDFLAGS  := -T linker.ld -nostdlib

.PHONY: all clean
all: kernel.elf

kernel.o: kernel.cpp
	$(CXX) $(CXXFLAGS) -c $< -o $@

kernel.elf: kernel.o
	$(LD) $(LDFLAGS) $^ -o $@

clean:
	rm -f *.o kernel.elf
`},
  {id:"template-idt-struct",title:"x86-64 IDT gate structure",category:"templates",kind:"template",filename:"include/idt.h",summary:"A data-layout starting point for a 64-bit interrupt descriptor. Confirm packing and selector values against the processor manual.",tags:["C","x86-64","IDT","interrupts"],content:`#ifndef KERNO_IDT_H
#define KERNO_IDT_H

#include <stdint.h>

struct __attribute__((packed)) idt_gate {
    uint16_t offset_low;
    uint16_t selector;
    uint8_t  ist;
    uint8_t  attributes;
    uint16_t offset_middle;
    uint32_t offset_high;
    uint32_t reserved;
};

#endif
`},
  {id:"template-serial-header",title:"Serial logging interface",category:"templates",kind:"template",filename:"include/serial.h",summary:"A small interface for a serial driver. Implement the functions for the target machine and UART configuration.",tags:["C","UART","serial","debug"],content:`#ifndef KERNO_SERIAL_H
#define KERNO_SERIAL_H

void serial_init(void);
void serial_write(const char *text);

#endif
`},
  {id:"template-memory-notes",title:"Kernel memory map notes",category:"templates",kind:"template",filename:"docs/memory-map.md",summary:"A checklist for recording physical memory regions and ownership during boot.",tags:["memory","physical","map","docs"],content:`# Kernel memory map

Record the bootloader-provided memory map before allocating physical pages.

| Region | Start | End | Owner / purpose |
| --- | --- | --- | --- |
| Kernel image |  |  | Reserved |
| Boot information |  |  | Read, then reserve as required |
| Firmware / ACPI |  |  | Preserve until parsed |
| Usable RAM |  |  | Candidate for allocator |
| MMIO |  |  | Device mappings, not ordinary RAM |

- Check every range for overflow and overlap.
- Align allocations to the architecture's page size.
- Keep physical addresses separate from virtual addresses.
- Do not assume all installed RAM is usable by the kernel.
`},
  {id:"template-debug-checklist",title:"First boot debugging checklist",category:"templates",kind:"template",filename:"docs/first-boot-checklist.md",summary:"A structured checklist for validating each stage instead of debugging the whole boot path at once.",tags:["debugging","boot","checklist"],content:`# First boot checklist

- [ ] Confirm the target architecture, firmware and boot protocol agree.
- [ ] Inspect the ELF class, machine and entry point.
- [ ] Verify the Multiboot2 header is present and correctly aligned.
- [ ] Check the linker map and section addresses.
- [ ] Confirm the bootloader passes the expected information structure.
- [ ] Initialize a valid stack before calling compiled code.
- [ ] Write a simple marker to the serial console.
- [ ] Test in QEMU and retain the serial log.
- [ ] Add one subsystem at a time.
`},

  {id:"asm-mov",title:"MOV · copy data",category:"assembly",kind:"snippet",summary:"Copies a value from a source operand to a destination operand. MOV does not perform a memory-to-memory copy in common x86 forms.",tags:["x86","data movement","registers"],content:"mov rax, rbx\n"},
  {id:"asm-lea",title:"LEA · calculate an address",category:"assembly",kind:"snippet",summary:"Computes an effective address and places the result in a register; it does not read the memory at that address.",tags:["x86","addressing","registers"],content:"lea rdi, [rel message]\n"},
  {id:"asm-add",title:"ADD · integer addition",category:"assembly",kind:"snippet",summary:"Adds the source operand to the destination and updates arithmetic status flags.",tags:["x86","arithmetic","flags"],content:"add rax, rcx\n"},
  {id:"asm-sub",title:"SUB · integer subtraction",category:"assembly",kind:"snippet",summary:"Subtracts the source operand from the destination and updates arithmetic status flags.",tags:["x86","arithmetic","flags"],content:"sub rsp, 16\n"},
  {id:"asm-and",title:"AND · bit mask",category:"assembly",kind:"snippet",summary:"Applies a bitwise AND. Commonly used to test or clear selected bits.",tags:["x86","bitwise","mask"],content:"and rax, 0xFFFF\n"},
  {id:"asm-or",title:"OR · set selected bits",category:"assembly",kind:"snippet",summary:"Applies a bitwise OR. Commonly used to set selected bits in a value.",tags:["x86","bitwise","mask"],content:"or rax, 1\n"},
  {id:"asm-xor",title:"XOR · toggle / clear bits",category:"assembly",kind:"snippet",summary:"Applies a bitwise XOR. XOR reg, reg is a common way to clear a general-purpose register.",tags:["x86","bitwise","registers"],content:"xor eax, eax\n"},
  {id:"asm-cmp",title:"CMP · compare operands",category:"assembly",kind:"snippet",summary:"Performs a subtraction for flag updates but does not store the arithmetic result.",tags:["x86","comparison","flags"],content:"cmp rax, rbx\n"},
  {id:"asm-test",title:"TEST · bit test",category:"assembly",kind:"snippet",summary:"Performs a bitwise AND for flags without storing the result. Often used to test whether a bit is set.",tags:["x86","comparison","bitwise"],content:"test rax, rax\n"},
  {id:"asm-jcc",title:"Jcc · conditional branch",category:"assembly",kind:"snippet",summary:"Transfers control when the selected condition derived from flags is true. Choose the condition suffix deliberately.",tags:["x86","control flow","branch"],content:"cmp rax, 0\nje .is_zero\n"},
  {id:"asm-call-ret",title:"CALL / RET · function flow",category:"assembly",kind:"snippet",summary:"CALL records a return address; RET returns to it. Follow the target ABI and stack-alignment rules.",tags:["x86","control flow","stack"],content:"call kernel_subsystem_init\n; function body\nret\n"},
  {id:"asm-push-pop",title:"PUSH / POP · stack values",category:"assembly",kind:"snippet",summary:"Stores a value on the stack or restores a value from it. Keep the stack balanced.",tags:["x86","stack","registers"],content:"push rbx\n; preserve and use RBX\npop rbx\n"},
  {id:"asm-hlt",title:"HLT · halt until an event",category:"assembly",kind:"snippet",summary:"Halts the current logical processor until an enabled event. Its use depends on interrupt state and execution privilege.",tags:["x86","kernel","idle"],content:".idle:\n    hlt\n    jmp .idle\n"},
  {id:"asm-cli-sti",title:"CLI / STI · interrupt flag",category:"assembly",kind:"snippet",summary:"Changes the x86 interrupt-enable flag. Use only in the appropriate privileged kernel context and keep critical sections short.",tags:["x86","interrupts","privileged"],content:"cli\n; short critical section\nsti\n"},
  {id:"asm-iretq",title:"IRETQ · return from an interrupt",category:"assembly",kind:"snippet",summary:"Restores the interrupt-return frame in 64-bit mode. The saved frame layout must match the interrupt entry stub.",tags:["x86-64","interrupts","return"],content:"iretq\n"},
  {id:"asm-wfi",title:"WFI · wait for interrupt",category:"assembly",kind:"snippet",summary:"AArch64 and RISC-V use architecture-specific wait-for-interrupt instructions. This is a concept reference, not x86 syntax.",tags:["AArch64","RISC-V","idle"],content:"// AArch64 example only\nwfi\n"},

  {id:"cpu-x86-gpr",title:"x86-64 general-purpose registers",category:"cpu",kind:"reference",summary:"RAX–RDI are commonly used as general-purpose registers; RSP tracks the stack and RIP identifies the next instruction. Register use is also constrained by the calling convention.",tags:["x86-64","GPR","RIP","RSP"]},
  {id:"cpu-rflags",title:"RFLAGS and condition flags",category:"cpu",kind:"reference",summary:"RFLAGS contains control and status bits. ZF, CF, SF and OF are especially important for conditional branches and arithmetic.",tags:["x86","flags","ZF","CF","OF"]},
  {id:"cpu-control-registers",title:"Control registers CR0 / CR3 / CR4",category:"cpu",kind:"reference",summary:"Control registers configure processor operating modes and address translation. CR3 is associated with the current paging-structure root on x86.",tags:["x86","CR0","CR3","CR4","paging"]},
  {id:"cpu-segment-registers",title:"Segment registers and descriptors",category:"cpu",kind:"reference",summary:"CS, SS, DS, ES, FS and GS have architecture-specific roles. In 64-bit mode, segmentation is mostly flattened, while FS/GS bases remain useful.",tags:["x86","segments","GDT","TSS"]},
  {id:"cpu-gdt",title:"GDT · Global Descriptor Table",category:"cpu",kind:"reference",summary:"The GDT stores segment descriptors and system descriptors such as the TSS descriptor. Long-mode code still needs correctly configured descriptors.",tags:["x86","GDT","TSS","descriptors"]},
  {id:"cpu-idt",title:"IDT · Interrupt Descriptor Table",category:"cpu",kind:"reference",summary:"The IDT maps interrupt and exception vectors to handler entry points. Gate format, privilege checks and stack switching depend on mode.",tags:["x86","IDT","interrupts","exceptions"]},
  {id:"cpu-aarch64",title:"AArch64 register overview",category:"cpu",kind:"reference",summary:"AArch64 provides X0–X30 general-purpose registers, SP and PC semantics; exception level and system registers shape kernel execution.",tags:["ARM64","AArch64","X registers","EL"]},
  {id:"cpu-riscv",title:"RISC-V integer register map",category:"cpu",kind:"reference",summary:"RISC-V defines x0–x31 with ABI names such as zero, ra, sp, gp, tp, a0–a7, s0–s11 and t0–t6.",tags:["RISC-V","registers","ABI"]},
  {id:"cpu-riscv-priv",title:"RISC-V privilege modes",category:"cpu",kind:"reference",summary:"Machine, Supervisor and User privilege levels provide distinct execution environments. An implementation may support a subset of modes.",tags:["RISC-V","privilege","M-mode","S-mode","U-mode"]},

  {id:"hw-q35",title:"Q35 virtual motherboard",category:"hardware",kind:"reference",summary:"A modern QEMU x86 machine model with PCI Express-oriented topology. Device availability still depends on the QEMU version and machine options.",tags:["QEMU","x86","Q35","PCIe"]},
  {id:"hw-i440fx",title:"PC / i440FX compatibility machine",category:"hardware",kind:"reference",summary:"A legacy-style PC platform model useful for compatibility experiments and older device layouts.",tags:["QEMU","PC","i440FX","legacy"]},
  {id:"hw-virt",title:"QEMU Virt platform",category:"hardware",kind:"reference",summary:"A generic virtual platform commonly used for AArch64 and RISC-V system emulation. It is not a physical motherboard model.",tags:["QEMU","AArch64","RISC-V","virt"]},
  {id:"hw-pci",title:"PCI / PCI Express discovery",category:"hardware",kind:"reference",summary:"PCI enumeration discovers buses, devices and functions through configuration space. Learn vendor/device IDs, class codes and BARs before writing drivers.",tags:["PCI","PCIe","enumeration","BAR"]},
  {id:"hw-uart",title:"16550-compatible UART",category:"hardware",kind:"reference",summary:"A widely emulated serial controller used for early kernel diagnostics. Register layout and base address depend on the platform.",tags:["UART","serial","COM1","debug"]},
  {id:"hw-apic",title:"APIC and interrupt routing",category:"hardware",kind:"reference",summary:"Local APIC and I/O APIC components support interrupt delivery and routing on common x86 systems. Exact topology is platform-specific.",tags:["x86","APIC","interrupts","timer"]},
  {id:"hw-acpi",title:"ACPI tables and platform description",category:"hardware",kind:"reference",summary:"ACPI tables describe platform devices and power-management interfaces. Validate table signatures, lengths, checksums and address ranges.",tags:["ACPI","firmware","tables","hardware"]},
  {id:"hw-framebuffer",title:"Framebuffer basics",category:"hardware",kind:"reference",summary:"A linear framebuffer exposes pixel memory with width, height, pitch and pixel-format metadata. Do not assume legacy VGA text mode exists on modern firmware.",tags:["graphics","framebuffer","pixels","boot protocol"]},
  {id:"hw-memory-map",title:"Physical memory map",category:"hardware",kind:"reference",summary:"Firmware or bootloader memory maps classify usable RAM and reserved ranges. Reserve the kernel, modules, boot structures and device memory.",tags:["RAM","memory map","allocator","MMIO"]},

  {id:"boot-bios",title:"BIOS startup path",category:"boot",kind:"reference",summary:"Legacy BIOS startup uses a compatibility-oriented firmware path. Boot sectors and real-mode assumptions differ from UEFI systems.",tags:["BIOS","real mode","boot sector"]},
  {id:"boot-uefi",title:"UEFI boot path",category:"boot",kind:"reference",summary:"UEFI loads an EFI application from a system partition and exposes boot services before ExitBootServices. It does not use the legacy BIOS boot-sector path.",tags:["UEFI","EFI application","boot services"]},
  {id:"boot-grub",title:"GRUB bootloader concepts",category:"boot",kind:"reference",summary:"GRUB loads supported kernels and passes boot information according to a selected protocol. Keep the loader configuration consistent with the kernel.",tags:["GRUB","loader","menuentry"]},
  {id:"boot-multiboot2",title:"Multiboot2 handoff",category:"boot",kind:"reference",summary:"Multiboot2 defines a header and information-tag format for bootloader-to-kernel handoff. Validate the header location and parse tags defensively.",tags:["Multiboot2","boot protocol","header","tags"]},
  {id:"boot-elf",title:"ELF kernel image structure",category:"boot",kind:"reference",summary:"ELF program headers describe loadable segments; section headers aid linking and analysis. The loader relies on the executable format and boot protocol together.",tags:["ELF","segments","program headers","linker"]},
  {id:"boot-flow",title:"Power-on to kernel entry",category:"learning",kind:"guide",summary:"Trace the stages: firmware → boot manager/loader → image validation and loading → CPU state setup → kernel entry → early initialization.",tags:["boot flow","firmware","loader","kernel entry"]},

  {id:"learn-freestanding",title:"Freestanding C/C++ environment",category:"learning",kind:"guide",summary:"A kernel does not automatically receive a hosted runtime, standard streams, heap, process model or startup code. Establish the runtime assumptions explicitly.",tags:["C","C++","freestanding","runtime"]},
  {id:"learn-interrupts",title:"Interrupt and exception lifecycle",category:"learning",kind:"guide",summary:"Understand vector assignment, gate descriptors, saved processor state, handler ABI, acknowledgement and safe return from the interrupt frame.",tags:["interrupts","IDT","exceptions","handler"]},
  {id:"learn-paging",title:"Virtual memory and paging",category:"learning",kind:"guide",summary:"Separate virtual addresses from physical addresses. Learn page-table levels, permissions, mapping alignment and translation-cache invalidation.",tags:["paging","virtual memory","MMU","TLB"]},
  {id:"learn-pmm",title:"Physical page allocator concepts",category:"learning",kind:"guide",summary:"Track free physical frames from the firmware memory map. Reserve kernel and boot allocations, use page-aligned ranges and check arithmetic overflow.",tags:["PMM","allocator","frames","memory"]},
  {id:"learn-debug",title:"Kernel debugging workflow",category:"learning",kind:"guide",summary:"Start with reproducible QEMU settings, serial markers and a known-good kernel. Inspect ELF metadata and build logs before changing multiple subsystems.",tags:["QEMU","serial","ELF","debugging"]},

  {id:"docs-nasm",title:"NASM documentation",category:"docs",kind:"reference",summary:"Official NASM manual and release documentation, including directives, syntax and command-line options.",tags:["NASM","assembler","manual"],url:"https://www.nasm.us/docs/",source:"nasm.us"},
  {id:"docs-intel",title:"Intel 64 / IA-32 Software Developer Manuals",category:"docs",kind:"reference",summary:"Primary reference for x86 instruction semantics, system programming, paging, interrupts, virtualization and model-specific registers.",tags:["Intel","x86-64","instruction set","system programming"],url:"https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html",source:"intel.com"},
  {id:"docs-amd",title:"AMD64 Architecture Programmer's Manuals",category:"docs",kind:"reference",summary:"AMD's architecture manuals cover application programming, system programming and the AMD64 instruction set.",tags:["AMD64","x86-64","manual"],url:"https://www.amd.com/content/dam/amd/en/documents/processor-tech-docs/programmer-references/24592.pdf",source:"amd.com"},
  {id:"docs-gas",title:"GNU Assembler manual",category:"docs",kind:"reference",summary:"GNU as syntax, symbols, directives, object formats and target-dependent features.",tags:["GNU as","GAS","Binutils"],url:"https://sourceware.org/binutils/docs/as.html",source:"sourceware.org"},
  {id:"docs-ld",title:"GNU Linker manual",category:"docs",kind:"reference",summary:"GNU ld options, linker scripts, section placement, symbol handling and output formats.",tags:["GNU ld","linker","Binutils"],url:"https://sourceware.org/binutils/docs/ld.html",source:"sourceware.org"},
  {id:"docs-qemu",title:"QEMU System Emulation manual",category:"docs",kind:"reference",summary:"Official QEMU documentation for machine models, devices, boot options, storage, display, networking and monitor commands.",tags:["QEMU","emulator","machine"],url:"https://www.qemu.org/docs/master/system/index.html",source:"qemu.org"},
  {id:"docs-grub",title:"GNU GRUB manual",category:"docs",kind:"reference",summary:"Official GRUB 2.14 manual for configuration, command-line tools and bootloader behavior.",tags:["GRUB","bootloader","manual"],url:"https://www.gnu.org/software/grub/manual/grub/grub.html",source:"gnu.org"},
  {id:"docs-uefi",title:"UEFI and ACPI specifications",category:"docs",kind:"reference",summary:"Specification library from the UEFI Forum. Check the exact version that matches the target platform.",tags:["UEFI","ACPI","specification"],url:"https://uefi.org/specifications",source:"uefi.org"},
  {id:"docs-riscv",title:"RISC-V ISA specifications",category:"docs",kind:"reference",summary:"The official RISC-V specification library, including unprivileged and privileged architecture material.",tags:["RISC-V","ISA","specification"],url:"https://docs.riscv.org/reference/isa/unpriv/unpriv-index.html",source:"docs.riscv.org"},
  {id:"docs-osdev-start",title:"OSDev Wiki · Getting Started",category:"docs",kind:"reference",summary:"A community-maintained guide to choosing a first kernel path and locating core OS-development topics.",tags:["OSDev","learning","beginner"],url:"https://wiki.osdev.org/Getting_Started",source:"wiki.osdev.org"},
  {id:"docs-osdev-tutorials",title:"OSDev Wiki · Tutorials index",category:"docs",kind:"reference",summary:"A subject and difficulty index for kernel basics, memory management, interrupts, graphics and other OS topics. Review each article's warnings and freshness.",tags:["OSDev","tutorials","learning"],url:"https://wiki.osdev.org/Tutorials",source:"wiki.osdev.org"},
  {id:"docs-osdev-barebones",title:"OSDev Wiki · Bare Bones",category:"docs",kind:"reference",summary:"An introductory bootable-kernel tutorial. It explicitly warns that the example is minimal and not a complete production kernel design.",tags:["OSDev","GRUB","Multiboot","kernel"],url:"https://wiki.osdev.org/Bare_Bones",source:"wiki.osdev.org"},
  {id:"docs-acpi",title:"ACPI specification library",category:"docs",kind:"reference",summary:"Official ACPI specifications and published revisions from the UEFI Forum.",tags:["ACPI","hardware","firmware"],url:"https://uefi.org/specifications",source:"uefi.org"}
]);
globalThis.KernoToolCategories = Object.freeze([
  {id:"all",label:"Semua",labelEn:"All"},
  {id:"templates",label:"Template",labelEn:"Templates"},
  {id:"assembly",label:"Assembly",labelEn:"Assembly"},
  {id:"cpu",label:"CPU & Register",labelEn:"CPU & Registers"},
  {id:"hardware",label:"Hardware",labelEn:"Hardware"},
  {id:"boot",label:"Boot & Firmware",labelEn:"Boot & Firmware"},
  {id:"learning",label:"Materi",labelEn:"Learning"},
  {id:"docs",label:"Dokumentasi",labelEn:"Documentation"}
]);
