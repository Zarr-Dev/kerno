(() => {
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const API=()=>window.KernoWorkspaceAPI;
let activeTab="overview", deviceFilter="all", deviceQuery="", toolFilter="all", toolQuery="", workflowQuery="", workflowCategory="all", workflowPage=0, referenceQuery="", referenceCategory="all", referencePage=0, selectedArch="x86_64", selectedDevice="", toolReport=null;
const DEVICE=[
{id:"dell-u2723qe",kind:"monitor",form:"modern",brand:"DELL",name:"UltraSharp U2723QE",size:"27 inci",panel:"IPS Black · LED-backlit LCD",resolution:"3840 × 2160 4K",refresh:"60 Hz",brightness:"400 cd/m²",ratio:"16:9",detail:"Kontras 2.000:1, hub USB-C dan Power Delivery 90 W.",image:"https://cdn1.technopark.ru/technopark/photos_resized/product/1000_1000/750313/1_750313.jpg?timestamp=2024-07-25_19-54-29",url:"https://www.dell.com/en-us/shop/dell-ultrasharp-27-4k-usb-c-hub-monitor-u2723qe/apd/210-bdpf/",source:"Dell"},
{id:"samsung-g93sd",kind:"monitor",form:"modern",brand:"SAMSUNG",name:"Odyssey OLED G9 G93SD",size:"49 inci",panel:"OLED · 1800R curved",resolution:"5120 × 1440 DQHD",refresh:"240 Hz",brightness:"250 cd/m² typical",ratio:"32:9",detail:"0,03 ms GTG; area aktif 1.196,7 × 339,2 mm; OLED Glare Free. Monitor super-ultrawide 32:9.",image:"https://images.samsung.com/is/image/samsung/p6pim/be_fr/ls49dg934suxen/gallery/be-fr-odyssey-oled-g9-g93sd-ls49dg934suxen-542849903",url:"https://www.samsung.com/id/monitors/gaming/odyssey-oled-g9-g93sd-49-inch-oled-dual-qhd-ls49dg930sexxd/",source:"Samsung"},
{id:"apple-studio",kind:"monitor",form:"modern",brand:"APPLE",name:"Studio Display",size:"27 inci",panel:"Retina 5K · LED-backlit LCD",resolution:"5120 × 2880",refresh:"60 Hz",brightness:"600 nit",ratio:"16:9",detail:"218 ppi, P3 wide colour, True Tone, kamera 12 MP dan enam speaker.",image:"https://www.ktronix.com/medias/195951064697-001-750Wx750H?context=bWFzdGVyfGltYWdlc3wxOTA4OHxpbWFnZS93ZWJwfGFHUXpMMmc1WWk4eE5UVTVNamc0TVRJeU5UYzFPQzh4T1RVNU5URXdOalEyT1RkZk1EQXhYemMxTUZkNE56VXdTQXw1ZWM1MjQzMjk1ODI5NWQ5MTYxMmE4N2VhODk4Y2FmMTViODlhZTc2Yjc4MDVlODg5OTk4MDZkZDVmZTgxNTFh",url:"https://www.apple.com/id/studio-display/specs/",source:"Apple"},
{id:"sony-f520",kind:"monitor",form:"crt",brand:"SONY",name:"Trinitron GDM-F520",size:"21 inci (19,8 inci area terlihat)",panel:"FD Trinitron CRT · aperture grille",resolution:"Bergantung mode sinyal dan timing",refresh:"Bergantung resolusi dan horizontal scan",brightness:"Tidak dicantumkan pada ringkasan spesifikasi ini",ratio:"4:3 / CRT",detail:"Contoh monitor tabung profesional. Resolusi, refresh, dan ukuran area gambar harus dicocokkan dengan manual model yang tepat; katalog ini tidak menebak satu mode maksimum.",image:"https://classic.pasocomclub.co.jp/img/1100000031802.jpg",url:"https://www.sony.jp/cat/products/GDM-F520/spec.html",source:"Sony / arsip model"},
{id:"samsung-s90d-55",kind:"tv",form:"tv",brand:"SAMSUNG",name:"OLED S90D · QA55S90DAKXXD",size:"55 inci",panel:"OLED · self-illuminating pixels",resolution:"3840 × 2160 4K",refresh:"100 Hz native · hingga 144 Hz",brightness:"OLED HDR+ · nilai nit tidak dicantumkan di halaman produk",ratio:"16:9",detail:"NQ4 AI Gen2, Motion Xcelerator 144 Hz, Wi-Fi 5, Bluetooth 5.2; tanpa stand 1.225,4 × 708,6 × 39,9 mm. Dimensi dengan stand 1.225,4 × 773,6 × 265,2 mm.",image:"https://images.samsung.com/is/image/samsung/p6pim/levant/qa55s90dauxtw/gallery/levant-oled-s90d-qa55s90dauxtw-540497910",url:"https://www.samsung.com/id/business/tvs/oled-tv/s90d-55-inch-oled-4k-tizen-os-smart-tv-qa55s90dakxxd/",source:"Samsung"},
{id:"lg-c4-42",kind:"tv",form:"tv",brand:"LG",name:"OLED evo C4 · OLED42C4PSA",size:"42 inci",panel:"4K OLED · pixel dimming",resolution:"3840 × 2160",refresh:"120 Hz native · VRR up to 144 Hz",brightness:"OLED HDR · nilai nit tergantung mode",ratio:"16:9",detail:"α9 AI Processor 4K Gen7; empat HDMI 2.1; mendukung input 4K 120 Hz.",url:"https://www.lg.com/id/tv-soundbars/oled-evo/oled42c4psa/",source:"LG"},
{id:"ipad-m5-13",kind:"tablet",form:"tablet",brand:"APPLE",name:"iPad Pro 13-inch M5",size:"13 inci",panel:"Ultra Retina XDR · tandem OLED",resolution:"2752 × 2064 · 264 ppi",refresh:"ProMotion 10–120 Hz",brightness:"1000 nit full-screen · 1600 nit HDR peak",ratio:"4:3 approx.",detail:"Apple M5; Thunderbolt / USB 4; Wi-Fi and Wi-Fi + Cellular models.",image:"https://image.vandenborre.be/WEB/images/products/superzoom/apple_ipad-pro-m5-13-1tb-nt-spb_7647662_1.jpg",url:"https://support.apple.com/id-id/125407",source:"Apple"},
{id:"tab-s10-ultra",kind:"tablet",form:"tablet",brand:"SAMSUNG",name:"Galaxy Tab S10 Ultra",size:"14,6 inci",panel:"Dynamic AMOLED 2X · anti-reflection",resolution:"2960 × 1848 WQXGA+",refresh:"120 Hz",brightness:"Not listed in cited spec page",ratio:"16:10 approx.",detail:"Dimensity 9300+, Wi-Fi 7, 5,4 mm body thickness.",image:"https://static01.galaxus.com/productimages/3/2/5/4/9/8/6/1/2/8/9/6/8/5/6/7/9/3/4/c893f91a-b17c-41e1-8e11-516d04b97c91_cropped.jpg_sea.jpeg",url:"https://www.samsung.com/id/tablets/galaxy-tab-s/galaxy-tab-s10-ultra-gray-256gb-sm-x920nzaaxid/",source:"Samsung"},
{id:"iphone-16-pro",kind:"phone",form:"phone",brand:"APPLE",name:"iPhone 16 Pro",size:"6,3 inci",panel:"Super Retina XDR · OLED",resolution:"2622 × 1206 · 460 ppi",refresh:"ProMotion up to 120 Hz",brightness:"1000 nit typical · 2000 nit outdoor peak",ratio:"19.5:9 approx.",detail:"A18 Pro, Dynamic Island, Always-On display, P3 colour.",image:"https://cdn.mwave.com.au/images/400/apple_iphone_16_pro_128gb_black_titanium_ac78350_59058.jpg",url:"https://support.apple.com/id-id/121031",source:"Apple"}
];
const TOOLS=[
["Build","GCC / cross-GCC","C compiler and freestanding cross builds","https://gcc.gnu.org/"],
["Build","Clang / LLVM","Compiler and backend infrastructure","https://clang.llvm.org/"],
["Build","GNU Make","Makefile build orchestration","https://www.gnu.org/software/make/manual/"],
["Build","CMake","Cross-platform build generation","https://cmake.org/documentation/"],
["Build","Ninja","Incremental build runner","https://ninja-build.org/"],
["Build","Meson","Build definitions and dependencies","https://mesonbuild.com/"],
["Build","ccache","Compiler result cache","https://ccache.dev/"],
["Build","SCons","Python-based build system","https://scons.org/"],
["Assembler & linker","NASM","x86 and x86-64 assembler","https://www.nasm.us/"],
["Assembler & linker","GNU as","GNU assembler","https://sourceware.org/binutils/docs/as/"],
["Assembler & linker","GNU ld","Linker and linker scripts","https://sourceware.org/binutils/docs/ld/"],
["Assembler & linker","LLD","LLVM linker","https://lld.llvm.org/"],
["Assembler & linker","objcopy","Object-file conversion","https://sourceware.org/binutils/docs/binutils/objcopy.html"],
["Assembler & linker","objdump","Disassembly and object inspection","https://sourceware.org/binutils/docs/binutils/objdump.html"],
["Assembler & linker","readelf","ELF headers, sections and segments","https://sourceware.org/binutils/docs/binutils/readelf.html"],
["Assembler & linker","nm","Symbol table inspection","https://sourceware.org/binutils/docs/binutils/nm.html"],
["Assembler & linker","addr2line","Address-to-source mapping","https://sourceware.org/binutils/docs/binutils/addr2line.html"],
["Boot & firmware","GNU GRUB","Bootloader and Multiboot","https://www.gnu.org/software/grub/manual/grub/grub.html"],
["Boot & firmware","OVMF","UEFI firmware for QEMU","https://github.com/tianocore/tianocore.github.io/wiki/OVMF"],
["Boot & firmware","EDK II","UEFI development kit","https://github.com/tianocore/edk2"],
["Boot & firmware","UEFI specs","Boot services, runtime services and protocols","https://uefi.org/specifications"],
["Boot & firmware","GNU-EFI","EFI application support library","https://sourceforge.net/projects/gnu-efi/"],
["Virtual machines","QEMU System","Full system emulation and virtualization","https://www.qemu.org/docs/master/system/"],
["Virtual machines","QEMU Monitor","Runtime device and machine control","https://www.qemu.org/docs/master/system/monitor.html"],
["Virtual machines","QEMU disk image","Create and inspect virtual disks","https://www.qemu.org/docs/master/tools/qemu-img.html"],
["Virtual machines","KVM","Linux kernel virtualization","https://www.kernel.org/doc/html/latest/virt/kvm/index.html"],
["Virtual machines","VirtualBox","Hosted virtual machine manager","https://www.virtualbox.org/manual/"],
["Virtual machines","Bochs","x86 PC emulator and debugger","https://bochs.sourceforge.io/doc/docbook/"],
["Debugging","GDB","Source debugger and remote targets","https://sourceware.org/gdb/documentation/"],
["Debugging","gdbserver","Remote debugger stub","https://sourceware.org/gdb/onlinedocs/gdb/Server.html"],
["Debugging","QEMU GDB stub","Debug guest CPU state","https://www.qemu.org/docs/master/system/gdb.html"],
["Debugging","KGDB","Linux kernel source debugging","https://docs.kernel.org/dev-tools/kgdb.html"],
["Debugging","strace","Linux system-call tracing","https://strace.io/"],
["Debugging","ltrace","Dynamic library call tracing","https://man7.org/linux/man-pages/man1/ltrace.1.html"],
["Debugging","perf","Linux performance profiling","https://perf.wiki.kernel.org/"],
["Debugging","ftrace","Kernel function tracing","https://docs.kernel.org/trace/ftrace.html"],
["Debugging","trace-cmd","Capture ftrace events","https://trace-cmd.org/"],
["Debugging","bpftrace","High-level eBPF tracing","https://bpftrace.org/"],
["Debugging","drgn","Programmable Linux kernel debugger","https://drgn.readthedocs.io/"],
["Static analysis & tests","Clang Static Analyzer","Path-sensitive C/C++ analysis","https://clang.llvm.org/docs/ClangStaticAnalyzer.html"],
["Static analysis & tests","clang-tidy","C/C++ lint and refactoring","https://clang.llvm.org/extra/clang-tidy/"],
["Static analysis & tests","Cppcheck","Static analysis for C/C++","https://cppcheck.sourceforge.io/manual.html"],
["Static analysis & tests","Sparse","C semantic checker","https://sparse.docs.kernel.org/"],
["Static analysis & tests","Smatch","Linux kernel static analysis","https://smatch.sourceforge.net/"],
["Static analysis & tests","KUnit","In-kernel unit test framework","https://docs.kernel.org/dev-tools/kunit/index.html"],
["Static analysis & tests","kselftest","Linux kernel self-test suite","https://docs.kernel.org/dev-tools/kselftest.html"],
["Static analysis & tests","LLVM lit","Integrated test runner","https://llvm.org/docs/CommandGuide/lit.html"],
["Static analysis & tests","AddressSanitizer","Memory error detector on supported builds","https://clang.llvm.org/docs/AddressSanitizer.html"],
["Static analysis & tests","UBSan","Undefined-behaviour checks","https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html"],
["Memory","Linux MM docs","Page allocator, page tables, slab, vmalloc and reclaim","https://docs.kernel.org/mm/"],
["Memory","pahole","Inspect C structure layout and BTF","https://github.com/acmel/dwarves"],
["Memory","Valgrind","Dynamic memory analysis for user processes","https://valgrind.org/docs/manual/"],
["Drivers","Linux driver API","Device model, buses, DMA, interrupts and drivers","https://docs.kernel.org/driver-api/"],
["Drivers","PCI utilities","Inspect PCI IDs and topology","https://mj.ucw.cz/sw/pciutils/"],
["Drivers","Device Tree Compiler","Compile and decompile DTB","https://git.kernel.org/pub/scm/utils/dtc/dtc.git"],
["Drivers","libusb","USB device access library","https://libusb.info/"],
["Drivers","USB-IF documents","USB specifications and references","https://www.usb.org/documents"],
["Drivers","Virtio specification","Paravirtual device protocol","https://docs.oasis-open.org/virtio/virtio/"],
["Drivers","ACPI specifications","Platform tables and power interfaces","https://uefi.org/specifications"],
["Storage","Linux VFS docs","Inodes, dentries, file operations and mounts","https://docs.kernel.org/filesystems/vfs.html"],
["Storage","Kbuild external modules","Build modules against a prepared kernel tree","https://docs.kernel.org/kbuild/modules.html"],
["Storage","e2fsprogs","Ext filesystem utilities","https://e2fsprogs.sourceforge.net/"],
["Storage","xorriso","Create and inspect ISO 9660 images","https://www.gnu.org/software/xorriso/"],
["Storage","mtools","FAT filesystem utilities","https://www.gnu.org/software/mtools/"],
["Storage","GNU Parted","Partition table tooling","https://www.gnu.org/software/parted/"],
["Network","Wireshark","Inspect packet captures","https://www.wireshark.org/docs/"],
["Network","tcpdump","Packet capture and filtering","https://www.tcpdump.org/manpages/tcpdump.1.html"],
["Network","iproute2","Linux interfaces and routes","https://wiki.linuxfoundation.org/networking/iproute2"],
["Network","lwIP","Lightweight TCP/IP stack reference","https://www.nongnu.org/lwip/2_1_x/index.html"],
["Architecture & docs","OSDev Wiki","Community OS development reference","https://wiki.osdev.org/"],
["Architecture & docs","Linux Kernel docs","Official kernel developer docs","https://docs.kernel.org/"],
["Architecture & docs","Intel SDM","Instruction set and system programming","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["Architecture & docs","AMD64 manuals","AMD architecture manuals","https://www.amd.com/en/search/documentation/hub.html"],
["Architecture & docs","RISC-V specs","ISA and privileged architecture specs","https://riscv.org/technical/specifications/"],
["Architecture & docs","Arm documentation","Architecture and programmer guides","https://developer.arm.com/documentation"],
["Architecture & docs","System V ABI","ELF and processor ABI reference","https://refspecs.linuxfoundation.org/elf/elf.pdf"],
["Architecture & docs","DWARF standard","Debug information format","https://dwarfstd.org/"]
];
const DOCS=[
["QEMU system","Machine, CPU, display and input-device options","https://www.qemu.org/docs/master/system/"],
["Virtio GPU","2D/3D device variants and backend choices","https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html"],
["Linux memory management","Page tables, physical memory, page allocator and slab","https://docs.kernel.org/mm/"],
["Linux driver API","Device model, buses, DMA and interrupts","https://docs.kernel.org/driver-api/"],
["Linux Kbuild","External module build requirements","https://docs.kernel.org/kbuild/modules.html"],
["Linux VFS","Inodes, dentries, file operations and mounts","https://docs.kernel.org/filesystems/vfs.html"],
["UEFI Boot Services","Firmware services before ExitBootServices","https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html"],
["UEFI Runtime Services","Firmware services after ExitBootServices","https://uefi.org/specs/UEFI/2.10/08_Services_Runtime_Services.html"],
["OSDev Wiki","OS architecture and boot chain community reference","https://wiki.osdev.org/"]
];
const WORKFLOW_DOMAINS=[
["boot-chain","Boot chain","Boot & firmware","Map reset, firmware, bootloader, kernel entry and handoff responsibilities.","https://wiki.osdev.org/Boot_Sequence"],
["multiboot2","Multiboot2","Boot & firmware","Define the Multiboot2 header, information tags, alignment, entry contract and GRUB handoff.","https://www.gnu.org/software/grub/manual/multiboot2/multiboot.html"],
["uefi","UEFI","Boot & firmware","Plan EFI applications, image loading, memory map, boot services and ExitBootServices ordering.","https://uefi.org/specifications"],
["bios","Legacy BIOS","Boot & firmware","Document legacy reset flow, real mode, firmware services, MBR and protected-mode transition boundaries.","https://wiki.osdev.org/BIOS"],
["x86-64","x86-64 architecture","CPU & ISA","Define long-mode entry assumptions, canonical addresses, control registers and ABI constraints.","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["i686","i686 architecture","CPU & ISA","Document 32-bit protected-mode execution, segmentation assumptions and 32-bit calling conventions.","https://wiki.osdev.org/Protected_Mode"],
["aarch64","AArch64 architecture","CPU & ISA","Plan exception levels, register state, address translation and the platform boot contract.","https://developer.arm.com/documentation"],
["riscv64","RISC-V 64","CPU & ISA","Define privilege modes, CSRs, page translation mode and platform firmware handoff.","https://riscv.org/technical/specifications/"],
["cpu-features","CPU feature detection","CPU & ISA","Specify instruction discovery, capability flags, fallback policy and feature-dependent code paths.","https://wiki.osdev.org/CPUID"],
["gdt","Global Descriptor Table","Interrupts & privilege","Document segment descriptors, code/data selectors, TSS descriptors and CPU load sequence.","https://wiki.osdev.org/Global_Descriptor_Table"],
["idt","Interrupt Descriptor Table","Interrupts & privilege","Define vector ownership, gate types, privilege transitions, error-code handling and exception stubs.","https://wiki.osdev.org/Interrupt_Descriptor_Table"],
["pic","8259 PIC","Interrupts & privilege","Plan legacy interrupt remapping, masking, end-of-interrupt handling and compatibility behavior.","https://wiki.osdev.org/8259_PIC"],
["apic","Local and I/O APIC","Interrupts & privilege","Map interrupt routing, local APIC timer, I/O APIC inputs, vector allocation and processor affinity.","https://wiki.osdev.org/APIC"],
["timers","Clock and timers","Interrupts & privilege","Choose PIT, HPET, APIC timer or TSC roles; define monotonic time and calibration tests.","https://wiki.osdev.org/Timers"],
["smp","Symmetric multiprocessing","CPU & scheduling","Design processor discovery, startup sequencing, per-CPU state and shared-memory synchronization.","https://wiki.osdev.org/Symmetric_Multiprocessing"],
["context-switch","Context switching","CPU & scheduling","Specify saved register state, stack ownership, address-space switch and resumption invariants.","https://wiki.osdev.org/Context_Switching"],
["syscall-abi","System call ABI","Kernel core","Define syscall numbers, argument registers, return conventions, validation and compatibility rules.","https://wiki.osdev.org/System_Calls"],
["privilege-levels","Privilege levels","Interrupts & privilege","Describe user/kernel boundaries, ring transitions, stack switching and fault isolation.","https://wiki.osdev.org/Privilege_Ring"],
["pmm","Physical Memory Manager","Memory management","Plan the physical frame allocator, usable memory map, reserved regions, bitmap and allocation invariants.","https://docs.kernel.org/core-api/mm-api.html"],
["page-tables","Page tables","Memory management","Design paging levels, page sizes, permissions, address-space ownership and mapping lifecycle.","https://wiki.osdev.org/Paging"],
["virtual-memory","Virtual memory","Memory management","Define address spaces, virtual regions, faults, mapping lifetime and kernel/user separation.","https://docs.kernel.org/mm/"],
["heap","Kernel heap","Memory management","Plan dynamic allocation API, alignment, fragmentation policy, ownership and failure behavior.","https://docs.kernel.org/core-api/memory-allocation.html"],
["slab","Slab and object allocators","Memory management","Design object caches, size classes, per-CPU caches, poisoning and allocator diagnostics.","https://docs.kernel.org/mm/slab.html"],
["numa","NUMA topology","Memory management","Model nodes, CPU locality, memory distance and allocation fallback policy.","https://docs.kernel.org/mm/numa.html"],
["dma","DMA mapping","Memory & I/O","Specify device-visible addresses, mapping lifetime, direction, alignment and cache synchronization.","https://docs.kernel.org/core-api/dma-api.html"],
["iommu","IOMMU","Memory & I/O","Plan device DMA isolation, IOVA spaces, mapping permissions and fault reporting.","https://docs.kernel.org/driver-api/vfio.html"],
["cache-coherency","Cache coherency","Memory & I/O","Document cache line ownership, DMA synchronization and architecture-specific memory ordering.","https://docs.kernel.org/core-api/wrappers/memory-barriers.html"],
["pci-pcie","PCI and PCIe","Buses & devices","Map enumeration, configuration space, BAR sizing, capabilities, interrupts and driver binding.","https://wiki.osdev.org/PCI"],
["acpi","ACPI tables","Buses & devices","Plan RSDP discovery, RSDT/XSDT traversal, checksums, MADT, FADT and table lifetime.","https://uefi.org/specifications"],
["device-tree","Device Tree","Buses & devices","Define compatible strings, address/size cells, interrupt properties and driver matching.","https://devicetree.org/specifications/"],
["usb","USB host controllers","Buses & devices","Plan xHCI/EHCI controller discovery, transfer rings, endpoint state and enumeration flow.","https://www.usb.org/documents"],
["hid","Human Interface Devices","Buses & devices","Specify HID report descriptors, usages, input events, key mapping and pointer semantics.","https://www.usb.org/hid"],
["ps2","PS/2 keyboard and mouse","Buses & devices","Document controller initialization, scan-code sets, IRQ routing and input decoding.","https://wiki.osdev.org/PS/2_Keyboard"],
["uart","UART and serial","Display & I/O","Define baud rate, FIFO, line status, polling/IRQ mode and debug output contract.","https://wiki.osdev.org/Serial_Ports"],
["framebuffer","Framebuffer console","Display & graphics","Plan framebuffer discovery, pixel format, pitch, clipping, glyph rendering and mode ownership.","https://wiki.osdev.org/Printing_To_Screen"],
["gpu","GPU and display adapters","Display & graphics","Compare VGA, Virtio GPU and QXL adapter contracts; separate physical monitor specs from guest GPU devices.","https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html"],
["virtio","Virtio transport","Buses & devices","Document feature negotiation, device status, virtqueues, descriptors and notification ordering.","https://docs.oasis-open.org/virtio/virtio/"],
["block-layer","Block I/O layer","Storage & filesystems","Define block device discovery, request queues, sector addressing, completion and error semantics.","https://docs.kernel.org/block/index.html"],
["nvme","NVMe storage","Storage & filesystems","Plan PCI discovery, admin queue setup, I/O queues, namespaces and command completion.","https://nvmexpress.org/specifications/"],
["sata-ahci","SATA and AHCI","Storage & filesystems","Document AHCI controller discovery, port state, command lists, DMA and timeout recovery.","https://www.intel.com/content/www/us/en/io/serial-ata/serial-ata.html"],
["vfs","Virtual File System","Storage & filesystems","Design vnode/inode, dentries, mounts, file operations and filesystem registration.","https://docs.kernel.org/filesystems/vfs.html"],
["ramfs","RAM filesystem","Storage & filesystems","Plan in-memory inode allocation, directory lookup, read/write semantics and lifetime management.","https://docs.kernel.org/filesystems/ramfs-rootfs-initramfs.html"],
["fat32","FAT32 filesystem","Storage & filesystems","Specify BPB parsing, cluster chains, FAT traversal, directory entries and corruption checks.","https://wiki.osdev.org/FAT"],
["ext2","Ext2 filesystem","Storage & filesystems","Map superblocks, group descriptors, inode tables, block addressing and directory entries.","https://www.kernel.org/doc/html/latest/filesystems/ext2.html"],
["page-cache","Page cache","Storage & filesystems","Define cache indexing, dirty pages, writeback, invalidation and coherency with block I/O.","https://docs.kernel.org/mm/page_cache.html"],
["storage-integrity","Storage integrity","Storage & filesystems","Plan checksums, journaling/ordering assumptions, error recovery and crash consistency.","https://docs.kernel.org/filesystems/"],
["ethernet","Ethernet MAC","Networking","Specify frame buffers, MAC address, link state, receive/transmit rings and packet ownership.","https://docs.kernel.org/networking/"],
["tcp-ip","TCP/IP stack","Networking","Design packet parsing, routing, ARP/ND, UDP/TCP state and socket-facing interfaces.","https://www.rfc-editor.org/"],
["network-drivers","Network drivers","Networking","Plan descriptor rings, interrupt moderation, offloads, packet lifetimes and reset behavior.","https://docs.kernel.org/networking/netdevices.html"],
["scheduler","Scheduler","CPU & scheduling","Define task states, run queues, preemption, time slices, priorities and fairness invariants.","https://docs.kernel.org/scheduler/"],
["ipc","Inter-process communication","Kernel core","Compare pipes, message queues, shared memory, signals and synchronization semantics.","https://wiki.osdev.org/IPC"],
["locks","Locks and atomics","Kernel core","Choose spinlocks, mutexes, atomics, lock ordering and interrupt-context rules.","https://docs.kernel.org/locking/"],
["elf-loader","ELF loader","Kernel core","Specify ELF validation, segments, relocation policy, entry point and user address-space mapping.","https://refspecs.linuxfoundation.org/elf/elf.pdf"],
["module-loader","Kernel modules","Kernel core","Plan module format, symbols, relocation, dependency resolution and unload safety.","https://docs.kernel.org/kbuild/modules.html"],
["security","Kernel security model","Security & reliability","Define trust boundaries, attack surface, validation, isolation and safe failure behavior.","https://docs.kernel.org/security/"],
["capabilities","Capabilities and permissions","Security & reliability","Model authority, credential checks, object permissions and least-privilege transitions.","https://docs.kernel.org/security/"],
["kernel-logging","Kernel logging","Debug & observability","Define log levels, serial/console sinks, ring buffer behavior and early-boot diagnostics.","https://docs.kernel.org/core-api/printk-basics.html"],
["panic-dump","Panic and crash dumps","Debug & observability","Plan panic path, bounded diagnostics, register capture, dump format and recovery policy.","https://docs.kernel.org/admin-guide/kdump/"],
["kconfig","Kconfig","Build & configuration","Organize config symbols, dependencies, defaults, choice groups and architecture-specific options.","https://docs.kernel.org/kbuild/kconfig-language.html"],
["kbuild","Kbuild","Build & configuration","Define object aggregation, composite objects, external modules and generated dependency files.","https://docs.kernel.org/kbuild/"],
["linker-abi","Linker script and ABI","Build & configuration","Specify section placement, symbols, alignment, relocation model, entry point and binary interface.","https://sourceware.org/binutils/docs/ld/Scripts.html"],
["compiler-flags","Compiler and ABI flags","Build & configuration","Choose freestanding flags, code model, stack protector policy, exceptions, RTTI and debug metadata.","https://gcc.gnu.org/onlinedocs/gcc/Code-Gen-Options.html"],
["gdb-qemu","GDB and QEMU debugging","Debug & testing","Plan remote debugging, breakpoints, symbols, reset behavior and reproducible guest states.","https://www.qemu.org/docs/master/system/gdb.html"],
["ci-test-matrix","CI and test matrix","Debug & testing","Define syntax checks, unit tests, boot tests, architecture gates, artifacts and regression criteria.","https://docs.kernel.org/dev-tools/kunit/index.html"]
];
const WORKFLOW_ACTIONS=[
["architecture-map","Architecture map","Create a component map, boundaries, dependencies and responsibility table."],
["interface-contract","Interface contract","Specify public functions, structures, ownership, error codes and caller/callee rules."],
["data-structures","Data structure design","Describe structures, field meaning, alignment, lifetime and invariants."],
["state-machine","State machine","Define states, transitions, events, invalid transitions and recovery paths."],
["init-sequence","Initialization sequence","Order initialization phases, prerequisites, rollback behavior and readiness conditions."],
["implementation-plan","Implementation plan","Break the subsystem into small implementation milestones and explicit dependencies."],
["header-skeleton","Header/API checklist","Generate a header design checklist for names, types, includes, ABI and documentation."],
["source-skeleton","Source-file checklist","Generate a source implementation checklist with functions, invariants and unresolved TODOs."],
["invariants","Invariant checklist","List assumptions that must remain true before, during and after operations."],
["verification","Verification checklist","Define static checks, build gates, runtime observations and pass/fail evidence."],
["debug-plan","Debugging plan","Plan logs, trace points, breakpoints, failure reproduction and isolation steps."],
["test-matrix","Test matrix","Create normal, boundary, invalid-input, regression and failure-recovery cases."],
["resource-budget","Resource budget","Estimate memory, CPU time, stack, queues, metadata and upper bounds."],
["threat-review","Safety and threat review","Document trust boundaries, malformed input risks, privilege, isolation and defensive validation."],
["performance-plan","Performance profile plan","Define measurements, workloads, counters, baselines and bottleneck hypotheses."],
["documentation","Developer documentation","Create a contributor-facing reference with purpose, interfaces, lifecycle and limitations."]
];
const WORKFLOW_TOTAL=WORKFLOW_DOMAINS.length*WORKFLOW_ACTIONS.length;
const ENGINEERING_WORKFLOWS=WORKFLOW_DOMAINS.flatMap(domain=>WORKFLOW_ACTIONS.map(action=>({
 key:domain[0]+":"+action[0],domain,action,title:action[1]+" · "+domain[1]
})));
const REFERENCE_SUBJECTS=[
["intel-8086","CPU & ISA","Intel 8086","16-bit x86 with segmented addressing and a 20-bit physical address bus in the original design.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["intel-8088","CPU & ISA","Intel 8088","8086-compatible execution core with an 8-bit external data bus; used in the original IBM PC.","IBM PC Technical Reference","https://www.si.edu/object/documentation-ibm-pc-technical-reference%3Anmah_1813465"],
["intel-80286","CPU & ISA","Intel 80286","Introduced protected mode and a 24-bit physical address space while retaining 16-bit programming conventions.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["intel-80386","CPU & ISA","Intel 80386DX","32-bit x86 with paging, protected mode and virtual-8086 support. The original programmer manual is a historical primary reference.","Intel 80386 Programmer’s Reference Manual","https://pdos.csail.mit.edu/6.828/2016/readings/i386.pdf","https://cpu.retromuseum.org/images/blogs/computer_lecture/80386_DX.jpg"],
["intel-386sx","CPU & ISA","Intel 80386SX","386-family processor with a 16-bit external data bus and narrower external memory interface than the 386DX.","Intel 80386 Programmer’s Reference Manual","https://pdos.csail.mit.edu/6.828/2016/readings/i386.pdf"],
["intel-80486","CPU & ISA","Intel 80486 family","486 variants differ in FPU, cache and clock behavior; use the exact model's reference before assuming a feature.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["pentium-p5","CPU & ISA","Intel Pentium P5","Superscalar x86 family with dual instruction pipelines and split L1 caches.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["pentium-pro","CPU & ISA","Intel Pentium Pro P6","P6 family introduced out-of-order execution and a closely coupled second-level cache package in early models.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["pentium-ii","CPU & ISA","Intel Pentium II","P6-derived family with MMX support; package, cache arrangement and instruction support vary by subfamily.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["pentium-iii","CPU & ISA","Intel Pentium III","P6-derived processor family that added SSE. Check the model before assuming cache or bus details.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["pentium-4","CPU & ISA","Intel Pentium 4 / NetBurst","Deeply pipelined x86 design; SSE2/SSE3 support depends on model generation.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["amd-k6","CPU & ISA","AMD K6 family","AMD x86 family compatible with the broad 32-bit PC software ecosystem; MMX and cache features differ among models.","AMD processor documentation","https://www.amd.com/en/search/documentation/hub.html"],
["amd-k7","CPU & ISA","AMD Athlon K7","Seventh-generation x86 design; motherboard chipset, bus and cache details depend on platform.","AMD processor documentation","https://www.amd.com/en/search/documentation/hub.html"],
["amd-k8","CPU & ISA","AMD K8 / Athlon 64","Introduced AMD64 extensions and an integrated memory controller in the x86-64 desktop/server lineage.","AMD64 Architecture Programmer’s Manual","https://www.amd.com/en/search/documentation/hub.html"],
["intel-core2","CPU & ISA","Intel Core 2","Core microarchitecture family with model-dependent cache, virtualization and SIMD feature sets.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["zilog-z80","CPU & ISA","Zilog Z80","8-bit processor with a 16-bit address space and distinct register set, relevant to CP/M-era microcomputers.","Zilog Z80 CPU User Manual","https://www.zilog.com/docs/z80/um0080.pdf"],
["mos-6502","CPU & ISA","MOS Technology 6502","8-bit processor with a 16-bit address bus and compact addressing modes; variants differ in details.","6502 instruction reference","https://www.6502.org/tutorials/6502opcodes.html"],
["motorola-68000","CPU & ISA","Motorola 68000","16/32-bit family with 32-bit registers and 24-bit external addressing on original parts.","Motorola 68K documentation","https://www.nxp.com/products/processors-and-microcontrollers/legacy-mpu-mcus/68k-processors:68K"],
["arm7tdmi","CPU & ISA","ARM7TDMI","32-bit ARM core with Thumb instruction set support; useful for classic embedded and handheld systems.","Arm architecture documentation","https://developer.arm.com/documentation"],
["riscv-rv64","CPU & ISA","RISC-V RV64","Open instruction-set architecture; privilege level, extensions and platform ABI must be specified separately.","RISC-V specifications","https://riscv.org/technical/specifications/"],

["ibm-pc5150","Classic PC hardware","IBM PC 5150","Original IBM PC platform documentation covers motherboard, BIOS, memory map, interrupt vectors and I/O interfaces.","IBM PC Technical Reference · Smithsonian","https://www.si.edu/object/documentation-ibm-pc-technical-reference%3Anmah_1813465","https://ids.si.edu/ids/deliveryService?id=NMAH-AHB2016q152473"],
["ibm-pcxt","Classic PC hardware","IBM PC/XT 5160","XT-era expansion and storage design illustrates BIOS disk services, DMA, PIC routing and ISA devices.","IBM PC hardware reference library","https://www.computinghistory.org.uk/det/44000/IBM-Personal-Computer-Hardware-Reference-Library-Technical-Reference/"],
["ibm-pcat","Classic PC hardware","IBM PC/AT 5170","AT-class systems popularized 286 protected-mode hardware, RTC/CMOS conventions and a 16-bit ISA platform.","IBM PC hardware reference library","https://www.computinghistory.org.uk/det/44000/IBM-Personal-Computer-Hardware-Reference-Library-Technical-Reference/"],
["isa-bus","Classic PC hardware","ISA expansion bus","Legacy PC expansion bus with 8-bit and 16-bit variants, memory/I/O cycles and legacy interrupt/DMA wiring.","IBM PC Technical Reference","https://www.si.edu/object/documentation-ibm-pc-technical-reference%3Anmah_1813465"],
["intel-8087","Classic PC hardware","Intel 8087 numeric coprocessor","Early x86 floating-point coprocessor extending 8086/8088 systems with x87 operations.","Intel architecture manuals","https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
["intel-8259a","Classic PC hardware","Intel 8259A PIC","Programmable interrupt controller with priority, masking and end-of-interrupt behavior; PC/AT systems cascade controllers.","8259 PIC reference","https://wiki.osdev.org/8259_PIC"],
["intel-8254","Classic PC hardware","Intel 8254 PIT","Programmable interval timer with counter channels and operating modes; classic PCs used it for periodic timing.","PIT reference","https://wiki.osdev.org/Programmable_Interval_Timer"],
["ps2-8042","Classic PC hardware","8042 / PS/2 controller","Legacy keyboard-controller interface used for scan-code input and A20 control on many x86 PC platforms.","PS/2 controller reference","https://wiki.osdev.org/I8042_PS/2_Controller"],
["ns16550","Classic PC hardware","8250 / 16450 / 16550 UART","Register-compatible UART family used for serial consoles and early kernel diagnostics; FIFO capabilities differ by variant.","TI PC16550D datasheet","https://www.ti.com/lit/ds/symlink/pc16550d.pdf"],
["intel-8237","Classic PC hardware","8237 DMA controller","Legacy DMA controller family; channel width, page registers and 64 KiB boundary constraints matter for ISA-era transfers.","ISA DMA reference","https://wiki.osdev.org/ISA_DMA"],
["nec-765","Classic PC hardware","NEC 765 floppy controller","765-compatible floppy controller family; command phases, DMA interaction and drive timing vary by implementation.","Floppy controller reference","https://wiki.osdev.org/Floppy_Disk_Controller"],
["mda-cga-ega","Classic PC hardware","MDA / CGA / EGA adapters","Early PC display generations used distinct text/graphics modes, memory apertures, I/O ports and scan timing.","IBM PC Technical Reference","https://www.si.edu/object/documentation-ibm-pc-technical-reference%3Anmah_1813465"],
["ibm-vga","Classic PC hardware","IBM VGA","VGA defined a widely adopted PC display register model and planar memory behavior; SVGA adapters extended it.","VGA hardware reference","https://wiki.osdev.org/VGA_Hardware"],
["vesa-vbe","Classic PC hardware","VESA BIOS Extensions","VBE exposed graphics mode information and linear framebuffer access through firmware services on compatible adapters.","VBE reference","https://wiki.osdev.org/Printing_To_Screen"],
["intel-i440fx","Classic PC hardware","Intel 82441FX / i440FX","Classic PCI/ISA host bridge model used in older PC chipsets and QEMU's legacy PC machine.","QEMU PC system documentation","https://www.qemu.org/docs/master/system/qemu-manpage.html"],
["piix3","Classic PC hardware","Intel PIIX3 southbridge","PIIX3 provides classic southbridge functions and appears in QEMU's standard PC system model.","QEMU PC system documentation","https://www.qemu.org/docs/master/system/qemu-manpage.html"],
["pci-pcie","Classic PC hardware","PCI / PCI Express","Enumerate configuration space, BARs, capabilities and interrupt routing; PCIe adds a packetized serial fabric.","Linux PCI documentation","https://docs.kernel.org/PCI/"],
["ata-ide","Classic PC hardware","ATA / IDE PIO","Legacy ATA task-file registers, device selection and PIO transfer phases provide a first block-device study.","Linux libata documentation","https://docs.kernel.org/driver-api/libata.html"],
["ahci","Classic PC hardware","AHCI SATA controller","AHCI defines host-controller registers, command lists, command tables and DMA-based SATA transfers.","Linux libata documentation","https://docs.kernel.org/driver-api/libata.html"],
["ne2000","Classic PC hardware","NE2000-compatible NIC","Classic ISA/PCI Ethernet adapter family useful for studying packet buffers and device I/O; clone behavior varies.","Network driver overview","https://wiki.osdev.org/Network_Driver"],
["soundblaster16","Classic PC hardware","Creative Sound Blaster 16","Popular ISA audio adapter with DSP commands, DMA channels and IRQ-based completion; model and clone behavior vary.","QEMU emulated PC device list","https://www.qemu.org/docs/master/system/qemu-manpage.html"],
["adlib-opl2","Classic PC hardware","AdLib / Yamaha OPL2","FM-synthesis device accessed through legacy I/O ports; useful for studying timer-driven device programming.","QEMU emulated PC device list","https://www.qemu.org/docs/master/system/qemu-manpage.html"],
["apic","Classic PC hardware","Local APIC / I/O APIC","APIC replaces much of the legacy PIC routing for modern multiprocessor x86 systems; local and I/O APIC roles differ.","Linux generic IRQ documentation","https://docs.kernel.org/core-api/genericirq.html"],
["acpi-uefi","Firmware & platform","ACPI and UEFI","ACPI describes platform devices and power management; UEFI defines firmware services and image handoff. They are distinct specifications.","UEFI Forum specifications","https://uefi.org/specifications"],

["cpm-early","Historic OS & kernels","CP/M early releases","Computer History Museum preserves source material for early CP/M releases; some versions are scans/incomplete and archive terms must be observed.","Computer History Museum CP/M source archive","https://computerhistory.org/blog/early-digital-research-cpm-source-code/"],
["cpm-22","Historic OS & kernels","CP/M 2.2","A widely referenced classic microcomputer OS release with BIOS/BDOS boundaries and disk parameter structures.","Computer History Museum CP/M source archive","https://computerhistory.org/blog/early-digital-research-cpm-source-code/"],
["msdos-125","Historic OS & kernels","MS-DOS 1.25","Microsoft's archive contains original source and binaries for MS-DOS 1.25; source is provided for historical reference under the repository license.","Microsoft MS-DOS source archive","https://github.com/microsoft/MS-DOS"],
["msdos-20","Historic OS & kernels","MS-DOS 2.0","MS-DOS 2.0 expanded the DOS storage and directory model; the historical source archive includes assembly and documentation.","Microsoft MS-DOS source archive","https://github.com/microsoft/MS-DOS"],
["msdos-40","Historic OS & kernels","MS-DOS 4.0","Microsoft and IBM published MS-DOS 4.00 source under MIT in 2024; the repository includes historic source variants and documents.","Microsoft Open Source announcement","https://opensource.microsoft.com/blog/2024/04/25/open-sourcing-ms-dos-4-0/"],
["freedos","Historic OS & kernels","FreeDOS kernel","Open-source DOS-compatible kernel; project archives include source and documents, with 8086-oriented build variants.","FreeDOS kernel source and documentation","https://kernel.fdos.org/"],
["unix-v6","Historic OS & kernels","UNIX Version 6","Landmark teaching source for PDP-11; MIT's xv6 course points to original V6 sources and PDP-11/40 handbook.","The Unix Heritage Society / MIT xv6 course","https://www.tuhs.org/Archive/Distributions/Research/Dennis_v6/"],
["minix-1","Historic OS & kernels","MINIX 1.x","Teaching system with source published alongside the original operating-systems textbook; useful for process and system-call study.","MINIX project","https://www.minix3.org/"],
["minix-3","Historic OS & kernels","MINIX 3","Educational/research microkernel system; source and documents help study service isolation.","MINIX 3 source repository","https://github.com/Stichting-MINIX-Research-Foundation/minix"],
["linux-001","Historic OS & kernels","Linux 0.01","Preserved mirror of the earliest Linux source; useful for historical reading, not as a modern secure or supported base.","Linux 0.01 source mirror","https://github.com/mirror/linux-0.01"],
["linux-20","Historic OS & kernels","Linux 2.0 series","Historical milestone in Linux kernel development; compare device support and architecture code with later versions.","Linux kernel source history","https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git"],
["linux-26","Historic OS & kernels","Linux 2.6 series","Major historical development era with many driver and subsystem changes; use versioned source tags to study exact behavior.","Linux kernel source history","https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git"],
["linux-current","Historic OS & kernels","Current Linux kernel documentation","Living reference for memory management, core APIs, device drivers, Kbuild, filesystems and debugging.","Linux kernel documentation","https://docs.kernel.org/"],
["xv6-riscv","Historic OS & kernels","xv6 RISC-V","MIT's compact Unix-like teaching OS modeled on Unix V6 and ported to RISC-V for operating-systems education.","MIT 6.1810 xv6 course and source","https://pdos.csail.mit.edu/6.S081/2026/xv6.html"],
["freebsd","Historic OS & kernels","FreeBSD","Complete BSD system with an active source tree and architecture handbook; useful for studying current kernel organization.","FreeBSD source repository","https://github.com/freebsd/freebsd-src"],
["netbsd","Historic OS & kernels","NetBSD","Portable BSD system; source tree illustrates machine-dependent and machine-independent code organization.","NetBSD source repository","https://github.com/NetBSD/src"],
["openbsd","Historic OS & kernels","OpenBSD","Security-oriented BSD system with an active source tree and architecture-specific code.","OpenBSD source repository","https://github.com/openbsd/src"],
["plan9","Historic OS & kernels","Plan 9 from Bell Labs","Research OS that explored per-process namespaces and uniform file interfaces; source is preserved for study.","Plan 9 source archive","https://9p.io/plan9/"],
["reactos","Historic OS & kernels","ReactOS","Open-source project aiming for Windows NT compatibility; useful for studying subsystem compatibility and driver interfaces.","ReactOS source repository","https://github.com/reactos/reactos"],
["haiku","Historic OS & kernels","Haiku","Open-source desktop OS inspired by BeOS, with a modern source tree and kernel/device architecture to inspect.","Haiku source repository","https://github.com/haiku/haiku"],
["gnu-hurd","Historic OS & kernels","GNU Hurd","GNU kernel built on Mach; useful for comparing server-oriented microkernel architecture with monolithic designs.","GNU Hurd project","https://www.gnu.org/software/hurd/"]
];
const REFERENCE_FORMATS=[
["architecture-note","Architecture brief","Summarize the component role, dependencies, execution context and ownership.","md"],
["register-map","Register reference sheet","Record register names, bit fields, access rules and source-page references. Verify every field against the linked manual.","md"],
["instruction-template","Assembly instruction example","Create a small annotated Assembly study file for the selected ISA. Mark privileged instructions and prerequisites explicitly.","asm"],
["gas-template","GNU AS example","Create an architecture-aware GNU assembler starter with syntax notes and ABI assumptions.","s"],
["instruction-table","Instruction family map","Organize instruction groups, operand forms, flags/status effects and architecture extensions.","md"],
["memory-map","Memory map worksheet","Map physical, virtual, MMIO, ROM, framebuffer and reserved regions; do not assume addresses without platform evidence.","md"],
["boot-sequence","Reset-to-kernel boot trace","Document reset state, firmware handoff, bootloader stages, entry registers and the kernel's first instruction.","md"],
["firmware-interface","Firmware contract","List firmware tables, boot services, runtime services, handoff data and lifetime rules.","md"],
["interrupt-map","Interrupt routing map","Document vectors, controller inputs, masking, acknowledgement and CPU delivery paths.","md"],
["descriptor-tables","Descriptor and privilege notes","Record GDT/IDT or architecture-specific exception metadata, privilege transitions and required alignment.","md"],
["bus-topology","Bus topology reference","Map bridges, buses, slots, device discovery paths, address windows and interrupt routing.","md"],
["pci-driver-plan","PCI driver probe template","Create a driver-probe plan for vendor/device matching, BAR validation, capabilities and resource cleanup.","c"],
["pio-mmio-plan","PIO / MMIO register access","Describe access mechanism, width, ordering, volatile semantics, mapping lifetime and side effects.","md"],
["timer-driver","Timer driver plan","Specify clock source, frequency calculation, wraparound, calibration, IRQ delivery and monotonic time.","md"],
["serial-console","Serial console starter","Generate a serial-console study source with port/register assumptions and a QEMU validation checklist.","c"],
["display-driver","Display / framebuffer plan","Define framebuffer discovery, pitch, pixel format, resolution negotiation, clipping and console drawing.","md"],
["storage-driver","Storage driver plan","Describe discovery, command queues, DMA ownership, completion, timeouts and block-device registration.","md"],
["filesystem-layout","Filesystem format notes","Record on-disk structures, endian rules, block/sector sizes, allocation metadata and corruption checks.","md"],
["dma-contract","DMA ownership contract","Define device-visible addresses, direction, cache synchronization, buffer lifetime and IOMMU assumptions.","md"],
["irq-handler","Interrupt handler skeleton","Create an annotated handler outline with save/restore requirements, acknowledgement and deferred-work policy.","asm"],
["context-switch","Context-switch worksheet","List saved state, stack layout, register ABI, address-space changes and switch invariants.","md"],
["paging-setup","Paging setup plan","Document paging levels, page sizes, entry flags, canonical-address rules and TLB invalidation needs.","md"],
["allocator-design","Allocator design worksheet","Define frame/heap metadata, alignment, ownership, failure behavior, fragmentation and invariants.","md"],
["syscall-abi","System-call ABI sheet","Specify call numbers, argument registers, validation, return convention and user/kernel boundary.","md"],
["linker-layout","Linker sections template","Create a linker-section plan for entry, text, rodata, data, bss, alignment and physical/virtual addresses.","ld"],
["compiler-flags","Freestanding build profile","Record compiler target, ABI, code model, PIC/PIE, stack protector, unwind and debug-symbol decisions.","md"],
["qemu-profile","QEMU machine profile note","List machine type, CPU, RAM, virtual devices, display backend and options to verify against local QEMU version.","md"],
["gdb-plan","GDB/QEMU debug plan","Plan breakpoints, symbols, reset strategy, serial logging and reproducible failure checkpoints.","md"],
["history-comparison","Historical design comparison","Compare this subject with a later platform, noting only source-supported architectural differences.","md"],
["source-reading","Source-reading guide","Create a guided path through files/functions, with questions and a short glossary for the linked source tree.","md"],
["verification-matrix","Verification matrix","Define static, build, emulator and regression checks with observable pass/fail evidence.","md"],
["risk-review","Compatibility and risk review","List undocumented assumptions, version drift, emulation differences and recovery behavior.","md"],
["hardware-inventory","Hardware inventory entry","Record model, era, bus, address space, interrupt/DMA roles and docs links; distinguish model facts from family inference.","md"]
];
const REFERENCE_TOTAL=REFERENCE_SUBJECTS.length*REFERENCE_FORMATS.length;
const REFERENCE_BLUEPRINTS=REFERENCE_SUBJECTS.flatMap(subject=>REFERENCE_FORMATS.map(format=>({
 key:subject[0]+":"+format[0],subject,format,title:format[1]+" · "+subject[2]
})));
const ASSEMBLY_TEMPLATES=[
["x86-nasm-halt","x86-64","NASM","Halt loop","asm","BITS 64\nSECTION .text\nGLOBAL kerno_halt_loop\nkerno_halt_loop:\n    cli\n.halt:\n    hlt\n    jmp .halt\n"],
["x86-nasm-cpuid","x86-64","NASM","CPUID vendor query","asm","BITS 64\nSECTION .text\nGLOBAL kerno_cpuid_vendor\n; Returns vendor chunks in EBX, EDX, ECX. Preserve RBX for the System V ABI.\nkerno_cpuid_vendor:\n    push rbx\n    xor eax, eax\n    cpuid\n    ; Copy EBX, EDX and ECX into a caller-provided buffer here.\n    pop rbx\n    ret\n"],
["x86-nasm-com1","x86-64","NASM","COM1 transmit byte","asm","BITS 64\nSECTION .text\n; Requires COM1 initialization and kernel I/O privilege.\n; Input byte: DIL. Port 0x3FD is the line-status register.\nGLOBAL kerno_com1_write_byte\nkerno_com1_write_byte:\n.wait_tx:\n    mov dx, 0x3FD\n    in al, dx\n    test al, 0x20\n    jz .wait_tx\n    mov dx, 0x3F8\n    mov al, dil\n    out dx, al\n    ret\n"],
["x86-nasm-memcpy","x86-64","NASM","REP MOVSB copy","asm","BITS 64\nSECTION .text\nGLOBAL kerno_memcpy\n; void *kerno_memcpy(void *dst, const void *src, size_t n)\n; System V AMD64: RDI=dst, RSI=src, RDX=n. DF must be clear.\nkerno_memcpy:\n    mov rcx, rdx\n    mov rax, rdi\n    cld\n    rep movsb\n    ret\n"],
["x86-nasm-gdt","x86-64","NASM","GDT and pointer","asm","BITS 64\nSECTION .rodata\nALIGN 8\nkerno_gdt:\n    dq 0x0000000000000000\n    dq 0x00AF9A000000FFFF ; 64-bit code descriptor\n    dq 0x00CF92000000FFFF ; data descriptor\nkerno_gdt_end:\nkerno_gdt_pointer:\n    dw kerno_gdt_end - kerno_gdt - 1\n    dq kerno_gdt\n"],
["x86-nasm-idt","x86-64","NASM","IDT gate layout notes","asm","BITS 64\nSECTION .rodata\n; IDT gate descriptors are 16 bytes in long mode.\n; This is a layout note, not a complete installable IDT.\nstruc IDT_GATE\n    .offset_low:  resw 1\n    .selector:    resw 1\n    .ist:         resb 1\n    .attributes:  resb 1\n    .offset_mid:  resw 1\n    .offset_high: resd 1\n    .reserved:    resd 1\nendstruc\n"],
["x86-nasm-pic","x86-64","NASM","8259 PIC remap outline","asm","BITS 64\nSECTION .text\n; Educational outline only: mask/restore policy and IRQ handlers are platform-specific.\n; ICW sequence is normally written to ports 0x20/0x21 and 0xA0/0xA1.\nGLOBAL kerno_pic_remap_placeholder\nkerno_pic_remap_placeholder:\n    ; Implement controller initialization only after defining vector ownership.\n    ret\n"],
["x86-nasm-paging","x86-64","NASM","CR3 and paging inspection","asm","BITS 64\nSECTION .text\nGLOBAL kerno_read_cr3\nkerno_read_cr3:\n    mov rax, cr3\n    ret\n"],
["x86-nasm-syscall","x86-64","NASM","SYSCALL entry outline","asm","BITS 64\nSECTION .text\nGLOBAL kerno_syscall_entry\nkerno_syscall_entry:\n    ; Requires STAR/LSTAR/FMASK MSR setup and a trusted per-CPU kernel stack.\n    swapgs\n    ; Save user RSP and switch to the kernel stack before general dispatch.\n    ; A complete entry must preserve ABI state and validate the user return frame.\n    ud2 ; Deliberately traps until the complete entry/return contract is implemented.\n"],
["x86-gas-entry","x86-64","GNU AS","Function prologue","s",".section .text\n.globl kerno_example_entry\n.type kerno_example_entry,@function\nkerno_example_entry:\n    pushq %rbp\n    movq %rsp, %rbp\n    # Preserve the System V AMD64 stack alignment contract before calling C.\n    nop\n    leave\n    ret\n.size kerno_example_entry, .-kerno_example_entry\n"],
["x86-gas-io","x86-64","GNU AS","Port I/O helper","s",".section .text\n.globl kerno_inb\n.type kerno_inb,@function\n# uint8_t kerno_inb(uint16_t port); port arrives in DI.\nkerno_inb:\n    movw %di, %dx\n    xorl %eax, %eax\n    inb %dx, %al\n    ret\n.size kerno_inb, .-kerno_inb\n"],
["x86-gas-cpuid","x86-64","GNU AS","CPUID leaf zero","s",".section .text\n.globl kerno_cpuid_leaf0\n.type kerno_cpuid_leaf0,@function\nkerno_cpuid_leaf0:\n    pushq %rbx\n    xorl %eax, %eax\n    cpuid\n    popq %rbx\n    ret\n.size kerno_cpuid_leaf0, .-kerno_cpuid_leaf0\n"],
["aarch64-entry","AArch64","GNU AS","EL1 entry outline","S",".section .text.boot\n.align 4\n.global _start\n_start:\n    msr daifset, #0xf\n    adrp x0, kerno_stack_top\n    add x0, x0, :lo12:kerno_stack_top\n    mov sp, x0\n    bl kernel_main\n1:  wfe\n    b 1b\n"],
["aarch64-vectors","AArch64","GNU AS","Exception vector table outline","S",".section .text.vectors,\"ax\"\n.align 11\n.global kerno_exception_vectors\nkerno_exception_vectors:\n    // Vector slots are 128 bytes; fill every slot for each EL/source.\n    b kerno_sync_current_el_sp0\n    .space 124\n    b kerno_irq_current_el_sp0\n    .space 124\n    // Complete all 16 slots and verify VBAR_EL1 alignment before enabling IRQs.\n"],
["riscv-entry","RISC-V RV64","GNU AS","Supervisor entry outline","S",".section .text.init\n.align 2\n.globl _start\n_start:\n    la sp, kerno_stack_top\n    call kernel_main\n1:  wfi\n    j 1b\n"],
["riscv-trap","RISC-V RV64","GNU AS","Supervisor trap entry outline","S",".section .text\n.align 2\n.globl kerno_trap_vector\nkerno_trap_vector:\n    csrrw sp, sscratch, sp\n    # Save the required integer register context before calling C code.\n    csrr t0, scause\n    csrr t1, sepc\n    csrr t2, stval\n    j kerno_trap_dispatch\n"],
["riscv-csr","RISC-V RV64","GNU AS","Read hart identifier","S",".section .text\n.globl kerno_read_hart_id\nkerno_read_hart_id:\n    csrr a0, mhartid\n    ret\n"],
["x86-linker","x86-64","GNU ld","ELF kernel sections","ld","ENTRY(_start)\nSECTIONS\n{\n  . = 0x00100000;\n  .multiboot : ALIGN(8) { KEEP(*(.multiboot)) }\n  .text : ALIGN(4K) { *(.text .text.*) }\n  .rodata : ALIGN(4K) { *(.rodata .rodata.*) }\n  .data : ALIGN(4K) { *(.data .data.*) }\n  .bss : ALIGN(4K) { *(COMMON) *(.bss .bss.*) }\n}\n"]
,
["z80-cpm-entry","Zilog Z80","z80asm","CP/M transient-program outline","z80",".org 0x0100\n_start:\n    ; CP/M .COM files are conventionally loaded at 0100h.\n    ld a,0\n    ret\n"],
["z80-port-input","Zilog Z80","z80asm","Port input outline","z80",".org 0x0100\n_start:\n    ; Select a port from the target board's documentation.\n    in a,(0x00)\n    ret\n"],
["mos6502-reset","MOS 6502","ca65","Reset routine outline","6502",".segment \"CODE\"\n.export reset\nreset:\n    sei\n    cld\n    ldx #$FF\n    txs\n    nop\n    jmp reset\n"],
["mos6502-mmio","MOS 6502","ca65","Memory-mapped I/O read","6502",".segment \"CODE\"\n.export read_device_status\nread_device_status:\n    ; Replace this address only after checking the board memory map.\n    lda $D000\n    rts\n"],
["m68k-entry","Motorola 68000","GNU AS m68k","Supervisor-mode entry study","m68k",".section .text\n.globl reference_entry\nreference_entry:\n    moveq #0,%d0\n    nop\n    rts\n"],
["m68k-exception","Motorola 68000","GNU AS m68k","Exception handler outline","m68k",".section .text\n.globl reference_exception\nreference_exception:\n    ; Verify the exception stack frame for the exact 68000-family CPU.\n    rte\n"],
["x86-8086-real-mode","Intel 8086/8088","NASM 16-bit","Real-mode halt loop","asm","BITS 16\nSECTION .text\nGLOBAL reference_entry\nreference_entry:\n    cli\n.halt:\n    hlt\n    jmp .halt\n"],
["x86-386-protected","Intel 80386","NASM 32-bit","Protected-mode register save","asm","BITS 32\nSECTION .text\nGLOBAL reference_save_context\nreference_save_context:\n    pushad\n    ; Save segment registers and define stack/descriptor contracts separately.\n    popad\n    ret\n"],
["pc-8259-eoi","IBM PC / 8259A","NASM x86","Legacy PIC EOI outline","asm","BITS 16\nSECTION .text\nGLOBAL reference_pic_eoi\nreference_pic_eoi:\n    ; Send EOI only after the corresponding IRQ handler has completed.\n    mov al, 0x20\n    out 0x20, al\n    ret\n"],
["pc-vga-text","IBM PC / VGA","NASM x86","VGA text memory note","asm","BITS 32\nSECTION .text\nGLOBAL reference_vga_text_base\nreference_vga_text_base:\n    mov eax, 0xB8000\n    ret\n"],
["pc-16550-uart","16550 UART","NASM x86","UART transmitter-ready poll","asm","BITS 16\nSECTION .text\nGLOBAL reference_uart_tx_ready\nreference_uart_tx_ready:\n    mov dx, 0x3FD\n    in al, dx\n    test al, 0x20\n    ret\n"]];
const SUBSYSTEMS=[
["Physical Memory Manager","Memory","implemented","Bitmap frame allocator: 4 KiB frames, Multiboot2 map, reserved kernel and adjustable PMM cap."],
["COM1 serial","Drivers","implemented","Early serial output for QEMU diagnostics."],
["VGA text console","Display","implemented","x86 text-mode console starter."],
["IDT fallback","Interrupts","starter","IDT setup exists; PIC/APIC routing and complete per-vector handlers are missing."],
["PCI device registry","Drivers","starter","Registry interface only; PCI configuration-space scan not implemented."],
["PS/2 keyboard","Drivers","roadmap","Controller, scan-code parser, IRQ routing and keymap still missing."],
["Virtio block","Storage","roadmap","Needs PCI transport, feature negotiation, virtqueues, DMA and completion."],
["Virtio network","Network","roadmap","Needs queues, packet buffers and a network stack."],
["VFS interface","Storage","starter","Vnode, file operation, mount and filesystem contract only."],
["RAMFS","Storage","roadmap","Needs inode allocation, directory tree and writable semantics."],
["FAT32","Storage","roadmap","Needs BPB parser, FAT traversal and block I/O."],
["Ext2","Storage","roadmap","Needs superblock, group descriptor, inode and block layer."],
["Kernel heap","Memory","roadmap","Budget is configured; dynamic allocator and free/coalescing not yet active."],
["Page-table manager","Memory","starter","Boot maps first 1 GiB with 2 MiB pages; dynamic page-table management missing."],
["DMA mapping","Drivers","roadmap","Needs DMA masks, address translation and cache coherence."],
["ACPI parser","Platform","roadmap","RSDP, XSDT/RSDT, checksums and table parser not implemented."]
];
const DRIVER_FILES={
pci:[["include/kernel/driver.h","#pragma once\n#include <stdint.h>\ntypedef struct { uint16_t vendor_id; uint16_t device_id; uint8_t class_code; uint8_t subclass; } kerno_pci_identity_t;\ntypedef struct { const char* name; int (*probe)(const kerno_pci_identity_t*); } kerno_driver_match_t;\n/* Registry contract only; PCI config-space access is not implemented. */\n"],["src/drivers/pci_registry.cpp","#include \"kernel/driver.h\"\nextern \"C\" int kerno_pci_registry_match(const kerno_pci_identity_t* id,const kerno_driver_match_t* list,unsigned int count){if(!id||!list)return -1;for(unsigned int i=0;i<count;++i)if(list[i].probe&&list[i].probe(id))return (int)i;return -1;}\n"]],
ps2:[["src/drivers/ps2_keyboard.cpp","#include <stdint.h>\n/* Starter: controller commands, IRQ and scan-code translation are not implemented. */\nextern \"C\" int kerno_ps2_keyboard_decode(uint8_t scan,uint16_t* key){(void)scan;if(key)*key=0;return 0;}\n"]],
"virtio-blk":[["src/drivers/virtio_block.cpp","#include <stdint.h>\n/* Starter only. No device negotiation, DMA, queue setup or disk I/O. */\ntypedef struct { uint64_t sector; uint32_t sectors; uint32_t status; } kerno_virtio_block_request_t;\nextern \"C\" int kerno_virtio_block_submit(const kerno_virtio_block_request_t* request){(void)request;return -1;}\n"]],
"virtio-net":[["src/drivers/virtio_net.cpp","/* Virtio-net scaffold only; no packet I/O or network stack. */\nextern \"C\" int kerno_virtio_net_initialize(void){return -1;}\n"]],
dma:[["include/kernel/dma.h","#pragma once\n#include <stdint.h>\ntypedef struct { uintptr_t physical; uintptr_t virtual_address; uint32_t length; } kerno_dma_mapping_t;\n/* Contract only; cache coherency and DMA address translation are unimplemented. */\n"],["src/drivers/dma.cpp","#include \"kernel/dma.h\"\nextern \"C\" int kerno_dma_mapping_validate(const kerno_dma_mapping_t* m){return m&&m->length&&m->physical?1:0;}\n"]],
acpi:[["src/platform/acpi.cpp","#include <stdint.h>\n/* ACPI parser starter: RSDP discovery, checksums and table parsing are not implemented. */\nextern \"C\" int kerno_acpi_validate_signature(const char* signature){return signature&&signature[0]!=0;}\n"]]
};
const STORAGE_FILES={
vfs:[["include/kernel/vfs.h","#pragma once\n#include <stdint.h>\n#include <stddef.h>\ntypedef struct kerno_vnode kerno_vnode_t;\ntypedef struct { int (*lookup)(kerno_vnode_t*,const char*,kerno_vnode_t**); int (*read)(kerno_vnode_t*,uint64_t,void*,size_t); int (*write)(kerno_vnode_t*,uint64_t,const void*,size_t); } kerno_vnode_ops_t;\nstruct kerno_vnode { uint64_t inode_number; uint32_t mode; uint64_t size; const kerno_vnode_ops_t* operations; };\n/* VFS contract only; mount table and filesystem are not implemented. */\n"],["src/storage/vfs.cpp","#include \"kernel/vfs.h\"\nextern \"C\" int kerno_vfs_node_read(kerno_vnode_t* node,uint64_t offset,void* buffer,size_t length){if(!node||!node->operations||!node->operations->read||!buffer||offset>node->size)return -1;return node->operations->read(node,offset,buffer,length);}\n"]],
ramfs:[["src/storage/ramfs.cpp","#include <stdint.h>\n/* RAMFS starter; no directory tree, file storage or write policy yet. */\ntypedef struct { uint64_t inode; uint64_t size; uint32_t type; } kerno_ramfs_node_t;\nextern \"C\" int kerno_ramfs_validate_node(const kerno_ramfs_node_t* node){return node&&node->inode?1:0;}\n"]],
fat:[["src/storage/fat.cpp","#include <stdint.h>\n/* FAT32 BPB validation starter; no disk I/O, FAT traversal or mount. */\ntypedef struct { uint16_t bytes_per_sector; uint8_t sectors_per_cluster; uint32_t fat_size; } kerno_fat_bpb_t;\nextern \"C\" int kerno_fat_validate_bpb(const kerno_fat_bpb_t* b){return b&&b->bytes_per_sector==512&&b->sectors_per_cluster&&b->fat_size;}\n"]],
ext2:[["src/storage/ext2.cpp","#include <stdint.h>\n/* Ext2 metadata validation starter; no disk reads or VFS mount. */\nextern \"C\" int kerno_ext2_check_magic(uint16_t magic){return magic==0xEF53;}\n"]]
};
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function notify(title,message){
  let stack=$("#studioToastStack");
  if(!stack){stack=document.createElement("div");stack.id="studioToastStack";stack.className="studio-toast-stack";document.body.append(stack);}
  const toast=document.createElement("div");toast.className="studio-toast";toast.setAttribute("role","status");
  const copy=document.createElement("div"),strong=document.createElement("strong"),small=document.createElement("small");
  strong.textContent=title||"Kerno";copy.append(strong);
  if(message){small.textContent=message;copy.append(small);}
  const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label","Dismiss notification");close.addEventListener("click",()=>toast.remove());
  toast.append(copy,close);stack.append(toast);window.setTimeout(()=>toast.remove(),4800);
}
function project(){return API()&&API().getProject?API().getProject():null;}
function settings(){return API()&&API().getSettings?API().getSettings():{};}
function tag(s){return '<span class="studio-tag '+(s==="implemented"?"native":s==="starter"?"scaffold":"")+'">'+({implemented:"Aktif",starter:"Starter source",roadmap:"Roadmap"}[s]||s)+'</span>';}
function renderShell(){
 const host=$("#architectureWorkspace");if(!host||host.dataset.studioMounted)return;host.dataset.studioMounted="1";
 host.innerHTML='<div class="studio-shell"><header class="studio-heading"><div><span class="studio-kicker">KERNO / OS ENGINEERING WORKSPACE</span><h1>Architecture Studio</h1><p>Rancang target mesin, pahami hardware, susun subsistem kernel, dan kelola toolchain dari satu tempat.</p></div><span class="studio-status"><i></i><span id="studioProjectStatus">Loading workspace…</span></span></header>'+
 '<nav class="studio-tabs" role="tablist"><button class="studio-tab" data-studio-tab="overview" aria-selected="true">Overview</button><button class="studio-tab" data-studio-tab="hardware" aria-selected="false">Hardware catalog</button><button class="studio-tab" data-studio-tab="memory" aria-selected="false">Memory</button><button class="studio-tab" data-studio-tab="drivers" aria-selected="false">Drivers & devices</button><button class="studio-tab" data-studio-tab="storage" aria-selected="false">Storage & data</button><button class="studio-tab" data-studio-tab="toolbox" aria-selected="false">Developer toolbox</button></nav>'+
 '<section class="studio-panel" data-studio-panel="overview"></section><section class="studio-panel" data-studio-panel="hardware" hidden></section><section class="studio-panel" data-studio-panel="memory" hidden></section><section class="studio-panel" data-studio-panel="drivers" hidden></section><section class="studio-panel" data-studio-panel="storage" hidden></section><section class="studio-panel" data-studio-panel="toolbox" hidden></section></div>';
 host.addEventListener("click",handleClick);host.addEventListener("input",handleInput);host.addEventListener("change",handleChange);
 if(!host.dataset.localeListener){host.dataset.localeListener="1";document.addEventListener("kerno-language-change",()=>localizeStudio(host));}
}
function openTab(tab){activeTab=tab;$$("[data-studio-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.studioTab===tab)));$$("[data-studio-panel]").forEach(p=>p.hidden=p.dataset.studioPanel!==tab);renderActive();}
function localizeStudio(root){
 const scope=root||$("#architectureWorkspace");if(!scope)return;
 const id=document.documentElement.lang==="id";
 const copy={
  "Architecture Studio":"Studio Arsitektur","KERNO / OS ENGINEERING WORKSPACE":"KERNO / WORKSPACE REKAYASA OS",
  "Rancang target mesin, pahami hardware, susun subsistem kernel, dan kelola toolchain dari satu tempat.":"Rancang target mesin, pahami perangkat keras, susun subsistem kernel, dan kelola toolchain dari satu tempat.",
  "Overview":"Ringkasan","Hardware catalog":"Katalog perangkat keras","Memory":"Memori","Drivers & devices":"Driver & perangkat","Storage & data":"Penyimpanan & data","Developer toolbox":"Peralatan pengembang",
  "CPU architecture":"Arsitektur CPU","Hardware & device catalog":"Katalog hardware & perangkat","Physical display reference":"Referensi layar fisik","OS Developer Toolbox":"Peralatan pengembang OS",
  "OS Engineering Workflow Library":"Pustaka alur kerja rekayasa OS","Core OS development documents":"Dokumentasi inti pengembangan OS","Interactive engineering utilities":"Utilitas rekayasa interaktif",
  "x86-64 virtual-address translator":"Penerjemah alamat virtual x86-64","PCI BDF decoder":"Dekoder PCI BDF","ELF header inspector":"Pemeriksa header ELF",
  "Source-linked reference atlas":"Atlas referensi bersumber","SOURCE-LINKED REFERENCE ATLAS":"ATLAS REFERENSI BERSUMBER",
  "CPU, legacy hardware & operating-system history":"CPU, hardware lawas & sejarah sistem operasi",
  "ASSEMBLY TEMPLATE BENCH":"KATALOG TEMPLATE ASSEMBLY","Architecture-specific source starters":"Template source khusus arsitektur",
  "Create study file":"Buat file pembelajaran","Add source to project →":"Tambahkan source ke proyek →","Open source ↗":"Buka sumber ↗",
  "All reference groups":"Semua kelompok referensi","All categories":"Semua kategori","All areas":"Semua area","Previous":"Sebelumnya","Next":"Berikutnya",
  "Create a design/checklist file":"Buat file rancangan/daftar periksa","Create document in project →":"Buat dokumen di proyek →","Scan tool host":"Pindai tool di host",
  "Search memory manager, APIC, PCIe, VFS, ELF loader…":"Cari memory manager, APIC, PCIe, VFS, ELF loader…",
  "Search tool, purpose or category…":"Cari tool, fungsi, atau kategori…",
  "Search 8086, 80386, IBM PC, CP/M, MS-DOS, Linux…":"Cari 8086, 80386, IBM PC, CP/M, MS-DOS, Linux…",
  "Choose an OS project first":"Pilih proyek OS terlebih dahulu","No active project":"Tidak ada proyek aktif","No project open":"Belum ada proyek yang dibuka",
  "Native build target":"Target build native","Scaffold only":"Hanya scaffold","Reference only":"Referensi saja","Implemented":"Sudah diimplementasikan","Starter":"Kerangka awal","Roadmap":"Rencana pengembangan",
  "Apply target":"Terapkan target","Apply machine":"Terapkan mesin","Apply display":"Terapkan tampilan","Apply memory":"Terapkan memori","Generate drivers":"Buat kerangka driver","Generate storage":"Buat kerangka storage",
  "Documentation":"Dokumentasi","Project structure":"Struktur proyek","Machine profile":"Profil mesin","Reference model":"Model referensi","Product specifications":"Spesifikasi produk","Virtual hardware":"Hardware virtual",
  "CPU & ISA":"CPU & ISA","Classic PC hardware":"Hardware PC klasik","Firmware & platform":"Firmware & platform","Historic OS & kernels":"OS & kernel lawas",
  "FOUND":"DITEMUKAN","MISSING":"TIDAK ADA","REFERENCE":"REFERENSI",
  "This is a product reference, not a QEMU device.":"Ini referensi produk fisik, bukan perangkat QEMU.",
  "A hardware profile is a visual reference only.":"Profil perangkat keras ini hanya sebagai referensi visual.",
  "Physical panel specifications do not change the guest display adapter.":"Spesifikasi panel fisik tidak mengubah adapter display guest.",
  "These are workflow documents, not installed executable tools.":"Ini dokumen alur kerja, bukan tool executable yang terpasang.",
  "The selected profile is a QEMU machine model, not a retail computer emulation.":"Profil yang dipilih adalah model mesin QEMU, bukan emulasi komputer komersial.",
  "Kelompok referensi: ":"Reference group: ","Reference group: ":"Kelompok referensi: ",
  "Konteks historis / hardware: ":"Historical / hardware context: ","Historical / hardware context: ":"Konteks historis / hardware: "
 };
 const reverse=Object.fromEntries(Object.entries(copy).map(([english,indonesian])=>[indonesian,english]));
 const map=id?copy:reverse;
 const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(node=>{
  const trimmed=node.nodeValue.trim();
  if(map[trimmed]){node.nodeValue=node.nodeValue.replace(trimmed,map[trimmed]);return;}
  if(id){
   const page=trimmed.match(/^Page ([0-9]+) \/ ([0-9]+) · Showing ([0-9]+)–([0-9]+) of ([0-9,]+)$/);
   if(page){node.nodeValue=node.nodeValue.replace(trimmed,"Halaman "+page[1]+" · Menampilkan "+page[3]+"–"+page[4]+" dari "+page[5]);return;}
   if(trimmed.includes("source topics")&&trimmed.includes("reference blueprints"))node.nodeValue=node.nodeValue.replace("source topics","topik sumber").replace("working formats","format kerja").replace("reference blueprints","rancangan referensi").replace("These are combinations of sourced topics and editable study formats, not independently verified datasheets or executable drivers.","Jumlah tersebut adalah kombinasi topik dan format kerja, bukan datasheet terverifikasi atau driver siap pakai.");
   if(trimmed.includes("curated examples for x86-64 NASM"))node.nodeValue=node.nodeValue.replace("curated examples for","contoh terkurasi untuk").replace("and linker scripts. Each starter is editable and labels platform requirements.","dan linker script. Setiap starter dapat diedit serta mencantumkan kebutuhan platform.");
  }else{
   const page=trimmed.match(/^Halaman ([0-9]+) · Menampilkan ([0-9]+)–([0-9]+) dari ([0-9,]+)$/);
   if(page){node.nodeValue=node.nodeValue.replace(trimmed,"Page "+page[1]+" · Showing "+page[2]+"–"+page[3]+" of "+page[4]);return;}
   if(trimmed.includes("topik sumber")&&trimmed.includes("rancangan referensi"))node.nodeValue=node.nodeValue.replace("topik sumber","source topics").replace("format kerja","working formats").replace("rancangan referensi","reference blueprints").replace("Jumlah tersebut adalah kombinasi topik dan format kerja, bukan datasheet terverifikasi atau driver siap pakai.","These are combinations of sourced topics and editable study formats, not independently verified datasheets or executable drivers.");
   if(trimmed.includes("contoh terkurasi untuk x86-64 NASM"))node.nodeValue=node.nodeValue.replace("contoh terkurasi untuk","curated examples for").replace("dan linker script. Setiap starter dapat diedit serta mencantumkan kebutuhan platform.","and linker scripts. Each starter is editable and labels platform requirements.");
  }
 });
 const dictionary=id?copy:reverse;
 scope.querySelectorAll("[placeholder]").forEach(node=>{if(dictionary[node.placeholder])node.placeholder=dictionary[node.placeholder];});
 scope.querySelectorAll("[title]").forEach(node=>{if(dictionary[node.title])node.title=dictionary[node.title];});
}
function renderActive(){
 const p=project(),host=$('[data-studio-panel="'+activeTab+'"]');if(!host)return;
 const status=$("#studioProjectStatus");if(status)status.textContent=p?p.name+" · "+p.config.architecture+" · "+p.config.bootloader.toUpperCase():"No active project";
 if(activeTab==="overview")renderOverview(host,p);
 if(activeTab==="hardware")renderHardware(host);
 if(activeTab==="memory")renderMemory(host,p);
 if(activeTab==="drivers")renderDrivers(host,p);
 if(activeTab==="storage")renderStorage(host,p);
 if(activeTab==="toolbox")renderToolbox(host);
 localizeStudio($("#architectureWorkspace"));
}
function renderOverview(host,p){
 const c=p&&p.config||{},s=settings(),q=c.qemu||{machine:s.qemuMachine,cpuModel:s.qemuCpuModel,vcpus:s.qemuVcpus,display:s.qemuDisplay,displayMode:s.qemuDisplayMode,usbTablet:s.qemuUsbTablet},a=c.architecture||s.defaultArchitecture||"x86_64";
 const targets=[["x86_64","BIOS / GRUB / Multiboot2","Native pipeline available","native"],["i686","BIOS / Multiboot2","Scaffold only; dedicated toolchain and boot validation needed","scaffold"],["aarch64","UEFI / QEMU virt","Scaffold only; no native Kerno pipeline","scaffold"],["riscv64","UEFI / QEMU virt","Scaffold only; no native Kerno pipeline","scaffold"]];
 host.innerHTML='<div class="studio-grid"><article class="studio-card wide"><h3>CPU architecture</h3><p>Target selection sets architecture metadata. A bootable target also needs matching ABI, firmware, entry code, linker layout and toolchain.</p><div class="studio-target-grid">'+targets.map(t=>'<button class="studio-target" type="button" data-studio-target="'+t[0]+'" aria-pressed="'+(a===t[0])+'"><strong>'+t[0]+'</strong><small>'+t[1]+'</small><small>'+t[2]+'</small><em>'+tag(t[3]==="native"?"implemented":"roadmap")+'</em></button>').join("")+'</div><div class="studio-form-grid" style="margin-top:13px"><div class="studio-field"><label>Firmware</label><select id="studioFirmware"><option value="bios">BIOS / Legacy</option><option value="uefi">UEFI</option></select></div><div class="studio-field"><label>Bootloader</label><select id="studioBootloader"><option value="grub">GRUB / Multiboot2</option><option value="uefi-app">UEFI application</option><option value="custom">Custom boot stage</option></select></div><div class="studio-field"><label>Kernel language</label><select id="studioLanguage"><option value="cpp">C++20 freestanding</option><option value="c">C11 freestanding</option></select></div></div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="apply-target">Apply target</button><span class="studio-results-count" id="studioTargetStatus"></span></div><div class="studio-note">Native Build & Boot currently supports x86_64 + BIOS + GRUB / Multiboot2 only. Other selections remain scaffold metadata; Kerno does not silently rewrite custom assembly or linker source.</div></article>'+
 '<article class="studio-card wide"><h3>Boot pipeline</h3><p>Stages that must line up before an operating system can take control.</p><div class="studio-pipeline"><div class="studio-pipeline-step"><b>01 / PLATFORM</b><strong>CPU + firmware</strong><small>Reset state, privilege level and firmware.</small></div><div class="studio-pipeline-step"><b>02 / BOOT</b><strong>Bootloader</strong><small>ELF loading and boot protocol handoff.</small></div><div class="studio-pipeline-step"><b>03 / KERNEL</b><strong>Entry + linker</strong><small>Stack, section layout and early page maps.</small></div><div class="studio-pipeline-step"><b>04 / SUBSYSTEM</b><strong>Memory + devices</strong><small>Allocator, interrupts, buses and drivers.</small></div><div class="studio-pipeline-step"><b>05 / RUNTIME</b><strong>Storage + services</strong><small>VFS, filesystem, scheduler and syscalls.</small></div></div></article>'+
 '<article class="studio-card half"><h3>Virtual motherboard · QEMU</h3><p>Guest platform settings, separate from a monitor reference model.</p><div class="studio-form-grid"><div class="studio-field"><label>Machine model</label><select id="studioMachine"><option value="q35">q35 · PCIe PC</option><option value="pc">pc · Legacy i440FX</option><option value="virt">virt · ARM/RISC-V scaffold</option></select></div><div class="studio-field"><label>CPU model</label><select id="studioCpu"><option value="max">max</option><option value="qemu64">qemu64</option><option value="Nehalem">Nehalem</option></select></div><div class="studio-field"><label>vCPU cores</label><input id="studioVcpus" type="number" min="1" max="32" value="'+Number(q.vcpus||2)+'"></div></div><div class="studio-actions"><button class="studio-btn" data-studio-action="apply-machine">Save machine profile</button></div></article>'+
 '<article class="studio-card half"><h3>Virtual graphics adapter</h3><p>These are QEMU guest GPU/framebuffer devices, not physical monitor models.</p><div class="studio-form-grid"><div class="studio-field"><label>GPU adapter</label><select id="studioGpu"><option value="std">Standard VGA</option><option value="virtio">Virtio VGA / GPU</option><option value="qxl">QXL</option><option value="cirrus">Cirrus VGA</option><option value="none">Headless</option></select></div><div class="studio-field"><label>Initial GRUB display mode</label><select id="studioResolution">'+["800x600x32","1024x768x32","1280x720x32","1366x768x32","1600x900x32","1920x1080x32","2560x1440x32"].map(x=>'<option value="'+x+'">'+x.replace("x"," × ").replace("x32"," · 32-bit")+'</option>').join("")+'</select></div><div class="studio-field"><label>Absolute USB pointer</label><select id="studioUsbTablet"><option value="true">USB tablet enabled</option><option value="false">PS/2 pointer</option></select></div></div><div class="studio-actions"><button class="studio-btn" data-studio-action="apply-display">Apply guest display</button></div><div class="studio-note">GRUB requests an initial graphics mode. The guest still needs a framebuffer/graphics driver to control display mode after boot.</div></article></div>';
 $("#studioFirmware").value=c.firmware||"bios";$("#studioBootloader").value=c.bootloader||"grub";$("#studioLanguage").value=c.kernelLanguage||"cpp";$("#studioMachine").value=q.machine||"q35";$("#studioCpu").value=q.cpuModel||"max";$("#studioGpu").value=q.display||"std";$("#studioResolution").value=q.displayMode||"1024x768x32";$("#studioUsbTablet").value=String(q.usbTablet!==false);
}
function renderMachineReference(){
 const mount=$("#machineDeviceReference");if(!mount)return;
 const displays=DEVICE.filter(item=>["monitor","tv","tablet","phone"].includes(item.kind));
 const d=displays.find(item=>item.id===selectedDevice)||displays.find(item=>item.id==="dell-u2723qe");
 if(!d){mount.innerHTML="";return;}
 mount.innerHTML='<section class="studio-machine-reference"><div class="studio-machine-reference-head"><span>DISPLAY REFERENCE</span><button type="button" data-studio-open-catalog>Katalog ↗</button></div>'+
   '<label class="studio-machine-reference-label">Model fisik<select id="studioMachineDeviceSelect">'+displays.map(item=>'<option value="'+esc(item.id)+'" '+(item.id===d.id?"selected":"")+'>'+esc(item.brand+" · "+item.name)+'</option>').join("")+'</select></label>'+
   (d.image?'<img src="'+esc(d.image)+'" alt="'+esc(d.brand+" "+d.name)+'" loading="lazy" onerror="this.hidden=true">':'')+
   '<strong>'+esc(d.brand+" "+d.name)+'</strong>'+
   '<small>'+esc(d.size)+" · "+esc(d.panel)+'</small>'+
   '<div class="studio-machine-reference-specs"><span>'+esc(d.resolution)+'</span><span>'+esc(d.refresh)+'</span><span>'+esc(d.ratio)+'</span></div>'+
   '<a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">Spesifikasi produsen ↗</a>'+
   '<p>Model fisik referensi. Guest tetap memakai adapter virtual QEMU yang dipilih pada konfigurasi mesin.</p></section>';
}
function renderHardware(host){
 const kinds=["all","monitor","tv","tablet","phone"],filtered=DEVICE.filter(d=>(deviceFilter==="all"||d.kind===deviceFilter)&&(d.name+" "+d.brand+" "+d.panel+" "+d.detail).toLowerCase().includes(deviceQuery.toLowerCase()));
 host.innerHTML='<article class="studio-card wide"><h3>Real hardware reference catalog</h3><p>Data and photos below refer to actual commercial models. They are used as appearance/specification references only; QEMU emulates its own guest graphics adapter.</p><div class="studio-catalog-tools"><input class="studio-search" id="studioDeviceSearch" type="search" placeholder="Search brand, model, panel, resolution…" value="'+esc(deviceQuery)+'"><label class="studio-filter">Category <select id="studioDeviceFilter">'+kinds.map(k=>'<option value="'+k+'" '+(deviceFilter===k?"selected":"")+'>'+(k==="all"?"All devices":k)+'</option>').join("")+'</select></label><span class="studio-results-count">'+filtered.length+' models</span></div><div class="studio-device-grid">'+(filtered.length?filtered.map(d=>'<article class="studio-device-card" data-form="'+d.form+'"><div class="studio-device-visual"><div class="studio-hardware studio-hardware-fallback"><div class="studio-hardware-screen"></div><div class="studio-hardware-stand"></div></div>'+(d.image?'<img class="studio-device-photo" loading="lazy" alt="'+esc(d.brand+" "+d.name)+'" src="'+esc(d.image)+'" onerror="this.remove()">':'')+'</div><div class="studio-device-info"><div class="studio-device-brand"><small>'+d.brand+' / '+d.kind.toUpperCase()+'</small><span class="studio-tag">'+esc(d.size)+'</span></div><h3>'+esc(d.name)+'</h3><div class="studio-device-specs">'+[['Panel',d.panel],['Resolution',d.resolution],['Refresh',d.refresh],['Ratio',d.ratio],['Brightness',d.brightness]].map(pair=>'<div class="studio-device-spec"><small>'+pair[0]+'</small><strong>'+esc(pair[1])+'</strong></div>').join("")+'</div><p>'+esc(d.detail)+'</p><div class="studio-device-foot"><a target="_blank" rel="noopener noreferrer" href="'+esc(d.url)+'">Source: '+d.source+' ↗</a><button class="studio-btn" data-studio-device="'+d.id+'">Preview frame</button></div></div></article>').join(""):'<div class="studio-empty">No matching device.</div>')+'</div><div class="studio-note">Panel refresh rate and resolution are hardware reference specifications. QEMU models the virtual GPU, not a particular physical OLED/CRT/IPS panel. Preview framing does not inject a fabricated EDID or force guest resolution.</div></article><article class="studio-card wide"><h3>Selected display reference</h3><p id="studioSelectedDevice">'+(DEVICE.find(d=>d.id===selectedDevice)?.brand+" "+(DEVICE.find(d=>d.id===selectedDevice)?.name)||"No device selected")+'</p></article>';
}
function renderPageTranslation(){
 const input=$("#studioVirtualAddress"),out=$("#studioVirtualAddressResult");if(!input||!out)return;
 const raw=input.value.trim().replace(/^0x/i,"");
 if(!/^[0-9a-f]{1,16}$/i.test(raw)){out.textContent="Masukkan alamat hexadecimal 1–16 digit.";return;}
 try{
  const address=BigInt("0x"+raw),upper=address>>48n,canonical=upper===0n||upper===0xffffn;
  const idx=(shift)=>Number((address>>BigInt(shift))&0x1ffn);
  const offset4k=Number(address&0xfffn),offset2m=Number(address&0x1fffffn);
  const hex=n=>"0x"+n.toString(16).toUpperCase();
  out.textContent=(canonical?"Canonical 48-bit VA":"Non-canonical 48-bit VA")+
   "\nPML4 index: "+idx(39)+" · PDPT: "+idx(30)+" · PD: "+idx(21)+" · PT: "+idx(12)+
   "\n4 KiB page offset: "+hex(offset4k)+" · 2 MiB page offset: "+hex(offset2m);
 }catch(_){out.textContent="Alamat tidak dapat diproses pada browser ini.";}
}
function renderPciBdf(){
 const input=$("#studioPciBdf"),out=$("#studioPciBdfResult");if(!input||!out)return;
 const match=input.value.trim().match(/^([0-9a-f]{1,2}):([0-9a-f]{1,2})\.([0-7])$/i);
 if(!match){out.textContent="Format BDF: BB:DD.F (contoh 00:1f.2).";return;}
 const bus=parseInt(match[1],16),device=parseInt(match[2],16),fn=parseInt(match[3],16);
 if(device>31){out.textContent="Nomor device PCI harus berada pada rentang 00–1f.";return;}
 const config=0x80000000|(bus<<16)|(device<<11)|(fn<<8);
 out.textContent="Bus "+bus+" · Device "+device+" · Function "+fn+"\nPCI configuration address (register 0): 0x"+(config>>>0).toString(16).toUpperCase().padStart(8,"0");
}
async function inspectElfFile(file){
 const name=$("#studioElfFileName"),out=$("#studioElfResult");
 if(!file||!out)return;
 if(name)name.textContent=file.name;
 out.textContent="Reading ELF header…";
 try{
  const buffer=await file.slice(0,64).arrayBuffer(),bytes=new Uint8Array(buffer);
  if(bytes.length<52||bytes[0]!==0x7f||bytes[1]!==0x45||bytes[2]!==0x4c||bytes[3]!==0x46)throw new Error("File does not start with the ELF magic bytes.");
  const elfClass=bytes[4]===1?"ELF32":bytes[4]===2?"ELF64":"Unknown class";
  const little=bytes[5]===1,endian=little?"little-endian":bytes[5]===2?"big-endian":"unknown byte order";
  if(elfClass==="Unknown class"||endian==="unknown byte order")throw new Error("Unsupported ELF class or byte order.");
  const view=new DataView(buffer),u16=(offset)=>view.getUint16(offset,little),machine=u16(18),type=u16(16);
  const entry=elfClass==="ELF64"?(little?view.getBigUint64(24,true):view.getBigUint64(24,false)):BigInt(little?view.getUint32(24,true):view.getUint32(24,false));
  const machineName=({3:"EM_386",40:"EM_ARM",62:"EM_X86_64",183:"EM_AARCH64",243:"EM_RISCV"})[machine]||"Machine "+machine;
  const typeName=({1:"ET_REL · relocatable",2:"ET_EXEC · executable",3:"ET_DYN · shared object",4:"ET_CORE · core"})[type]||"ELF type "+type;
  out.textContent="Valid ELF signature\nClass: "+elfClass+" · "+endian+"\nMachine: "+machineName+"\nType: "+typeName+"\nEntry point: 0x"+entry.toString(16).toUpperCase()+"\nFile size: "+file.size.toLocaleString("id-ID")+" bytes";
 }catch(error){out.textContent="ELF inspection failed: "+(error.message||"Invalid file.");}
}
function renderStudioMath(root){
 const scope=root||document;
 scope.querySelectorAll("[data-studio-latex]").forEach(node=>{
  const tex=node.dataset.studioLatex||"";
  if(window.katex&&typeof window.katex.render==="function"){
   try{window.katex.render(tex,node,{displayMode:true,throwOnError:false,strict:"ignore",trust:false});node.dataset.mathState="rendered";}
   catch(_){node.dataset.mathState="fallback";}
  }else{
   node.dataset.mathState="fallback";
   node.setAttribute("aria-label","Persamaan LaTeX: "+tex);
  }
 });
}
function renderMemory(host,p){
 const m=p&&p.config.memory||{},s=settings(),ram=Number(m.guestMiB||s.guestMemoryMiB||512),pmm=Number(m.pmmLimitMiB||s.pmmLimitMiB||Math.min(ram,1024)),heap=Number(m.heapReserveMiB||s.heapReserveMiB||16),stack=Number(m.stackReserveKiB||s.stackReserveKiB||512);
 host.innerHTML='<div class="studio-grid"><article class="studio-card half"><h3>Guest memory model</h3><p>Guest RAM configures QEMU. PMM cap is compiled into the active bitmap frame allocator. Heap and stack fields currently remain planning budgets, not runtime allocator pools.</p><div class="studio-form-grid"><div class="studio-field"><label>Guest RAM (MiB)</label><input id="studioRam" type="number" min="64" max="32768" step="64" value="'+ram+'"><small>Memory assigned to the QEMU guest.</small></div><div class="studio-field"><label>PMM address cap (MiB)</label><input id="studioPmm" type="number" min="64" max="32768" step="64" value="'+pmm+'"><small>Upper limit for physical-frame bitmap.</small></div><div class="studio-field"><label>Heap budget (MiB)</label><input id="studioHeap" type="number" min="1" max="8192" value="'+heap+'"><small>Planning value; no heap allocator yet.</small></div><div class="studio-field"><label>Initial stack (KiB)</label><input id="studioStack" type="number" min="64" max="1048576" step="64" value="'+stack+'"><small>Budget for initial boot stack.</small></div><div class="studio-field"><label>Kernel link base</label><input id="studioKernelBase" value="'+esc(m.kernelBase||"0x00100000")+'"><small>Page aligned; first GiB identity-map range.</small></div></div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="apply-memory">Save memory plan</button><span id="studioMemoryStatus" class="studio-results-count"></span></div></article><article class="studio-card half"><h3>Memory metadata estimate</h3><p>Bitmap formula for the current 4 KiB-frame allocator.</p><div class="studio-equation" data-studio-latex="B_{bitmap}=\\left\\lceil\\frac{M_{cap}\\cdot 2^{20}}{4096\\cdot 8}\\right\\rceil"><code>bitmap bytes = ceil(PMM cap × 1,048,576 / (4096 × 8))</code></div><div class="studio-equation" data-studio-latex="N_{frames}=\\left\\lfloor\\frac{M_{cap}\\cdot 2^{20}}{2^{12}}\\right\\rfloor"><code>frame count = floor(PMM cap bytes / 4 KiB)</code></div><div class="studio-equation" data-studio-latex="\\frac{1\\,\\mathrm{GiB}}{2\\,\\mathrm{MiB}}=512"><code>1 GiB / 2 MiB = 512 large-page entries</code></div><div class="studio-device-specs"><div class="studio-device-spec"><small>Guest RAM</small><strong>'+ram+' MiB</strong></div><div class="studio-device-spec"><small>PMM cap</small><strong>'+pmm+' MiB</strong></div><div class="studio-device-spec"><small>Bitmap metadata</small><strong>'+Math.round(pmm*1024*1024/4096/8/1024)+' KiB</strong></div><div class="studio-device-spec"><small>Heap + stack budget</small><strong>'+(heap+stack/1024).toFixed(2)+' MiB</strong></div></div><div class="studio-note">PMM frame size is fixed at 4 KiB. Boot entry maps first GiB with 2 MiB pages. Dynamic page-table manager, heap allocation/free, reclaim, swap, NUMA and DMA allocator are not implemented. Do not present those settings as ready features.</div></article></div>';
 renderStudioMath(host);
}
function renderDrivers(host){
 host.innerHTML='<div class="studio-grid"><article class="studio-card wide"><h3>Driver and hardware subsystem map</h3><p>Distinguish working code from starter interfaces and roadmap areas.</p><div class="studio-subsystem-grid">'+SUBSYSTEMS.filter(s=>["Drivers","Display","Interrupts","Platform"].includes(s[1])).map(s=>'<article class="studio-subsystem"><div class="studio-device-brand"><h4>'+esc(s[0])+'</h4>'+tag(s[2])+'</div><p>'+esc(s[3])+'</p></article>').join("")+'</div></article><article class="studio-card wide"><h3>Generate driver interface starters</h3><p>Creates source interfaces in the current project. It does not make these drivers operational or access real hardware yet.</p><div class="studio-driver-list">'+[["pci","PCI device registry","Vendor/device ID registry interface."],["ps2","PS/2 keyboard","Scan-code parser scaffold; no IRQ routing."],["virtio-blk","Virtio block device","No device negotiation, DMA or disk I/O."],["virtio-net","Virtio network device","No packet I/O or network stack."],["dma","DMA mapping","Interface only; no cache-coherency implementation."],["acpi","ACPI table reader","No RSDP discovery or table parsing."]].map((x,i)=>'<label class="studio-driver-row"><input type="checkbox" data-studio-driver="'+x[0]+'" '+(i===0?"checked":"")+'><span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span></label>').join("")+'</div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="generate-drivers">Add selected starters</button></div></article><article class="studio-card wide"><h3>Official hardware references</h3><div class="studio-doc-links">'+DOCS.filter(x=>["Linux driver API","Virtio GPU","Linux VFS"].includes(x[0])).map(x=>'<a class="studio-doc-link" href="'+x[2]+'" target="_blank" rel="noopener noreferrer"><strong>'+x[0]+'</strong><small>'+x[1]+'</small></a>').join("")+'</div></article></div>';
}
function renderStorage(host){
 host.innerHTML='<div class="studio-grid"><article class="studio-card half"><h3>Storage architecture</h3><p>Select a starter layer. No filesystem or block driver is claimed as runtime-ready in the current kernel.</p><div class="studio-driver-list">'+[["none","No filesystem","Continue kernel bring-up without filesystem."],["vfs","VFS interface","Inode/file/mount operation contract."],["ramfs","RAMFS scaffold","In-memory directory and node starter."],["fat","FAT32 scaffold","Needs block I/O and FAT chain traversal."],["ext2","Ext2 scaffold","Needs block I/O, superblock and inode reader."]].map((x,i)=>'<label class="studio-driver-row"><input type="radio" name="studioStorage" value="'+x[0]+'" '+(i===0?"checked":"")+'><span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span></label>').join("")+'</div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="generate-storage">Create storage starter</button></div></article><article class="studio-card half"><h3>Storage data flow</h3><div class="studio-pipeline" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="studio-pipeline-step"><b>01</b><strong>Block device</strong><small>Sector I/O, queues, completion.</small></div><div class="studio-pipeline-step"><b>02</b><strong>Filesystem</strong><small>On-disk metadata and directories.</small></div><div class="studio-pipeline-step"><b>03</b><strong>VFS</strong><small>Mount, inode, dentry, operations.</small></div><div class="studio-pipeline-step"><b>04</b><strong>Page cache</strong><small>Cache, writeback and consistency.</small></div></div><div class="studio-note">The boot ISO is not a general-purpose writable filesystem. A guest disk driver and filesystem implementation are separate kernel tasks.</div></article><article class="studio-card wide"><h3>Subsystem status</h3><div class="studio-subsystem-grid">'+SUBSYSTEMS.filter(s=>["Storage","Memory"].includes(s[1])).map(s=>'<article class="studio-subsystem"><div class="studio-device-brand"><h4>'+esc(s[0])+'</h4>'+tag(s[2])+'</div><p>'+esc(s[3])+'</p></article>').join("")+'</div></article></div>';
}
function renderReferenceAtlas(){
 const categories=["all",...new Set(REFERENCE_SUBJECTS.map(x=>x[1]))];
 const results=REFERENCE_BLUEPRINTS.filter(item=>(referenceCategory==="all"||item.subject[1]===referenceCategory)&&(item.title+" "+item.subject[3]+" "+item.subject[4]+" "+item.subject[5]).toLowerCase().includes(referenceQuery.toLowerCase()));
 const pages=Math.max(1,Math.ceil(results.length/24)),page=Math.max(0,Math.min(referencePage,pages-1)),visible=results.slice(page*24,(page+1)*24);
 return '<article class="studio-card wide"><div class="studio-workflow-heading"><div><span class="studio-section-kicker">SOURCE-LINKED REFERENCE ATLAS</span><h3>CPU, legacy hardware & operating-system history</h3><p><strong>'+REFERENCE_SUBJECTS.length+' source topics × '+REFERENCE_FORMATS.length+' working formats = '+REFERENCE_TOTAL.toLocaleString("id-ID")+' reference blueprints.</strong> These are combinations of sourced topics and editable study formats, not independently verified datasheets or executable drivers.</p></div><span class="studio-workflow-count">'+REFERENCE_TOTAL.toLocaleString("id-ID")+' BLUEPRINTS</span></div>'+
 '<div class="studio-catalog-tools"><input id="studioReferenceSearch" class="studio-search" type="search" placeholder="Search 8086, 80386, IBM PC, CP/M, MS-DOS, Linux…" value="'+esc(referenceQuery)+'"><label class="studio-filter">Category <select id="studioReferenceCategory">'+categories.map(c=>'<option value="'+esc(c)+'" '+(c===referenceCategory?"selected":"")+'>'+(c==="all"?"All reference groups":esc(c))+'</option>').join("")+'</select></label><span class="studio-results-count">'+results.length.toLocaleString("id-ID")+' results</span></div>'+
 '<div class="studio-reference-grid">'+visible.map(item=>{const t=item.subject,f=item.format;return '<article class="studio-reference-card"><div class="studio-reference-meta"><span>'+esc(t[1])+'</span><span>'+esc(t[0])+'</span></div>'+(t[6]?'<img class="studio-reference-image" src="'+esc(t[6])+'" alt="'+esc(t[2])+'" loading="lazy" onerror="this.hidden=true">':'')+'<strong>'+esc(item.title)+'</strong><p>'+esc(t[3])+'</p><div class="studio-reference-source"><span>'+esc(t[4])+'</span><a href="'+esc(t[5])+'" target="_blank" rel="noopener noreferrer">Open source ↗</a></div><div class="studio-reference-actions"><span>'+esc(f[3].toUpperCase())+' · '+esc(f[1])+'</span><button type="button" class="studio-btn" data-reference-blueprint="'+esc(item.key)+'">Create study file</button></div></article>';}).join("")+'</div>'+
 '<div class="studio-workflow-pagination"><span>Page '+(page+1)+' / '+pages+' · Showing '+(visible.length?page*24+1:0)+'–'+(page*24+visible.length)+' of '+results.length+'</span><div><button type="button" class="studio-btn" data-studio-action="reference-prev" '+(page===0?"disabled":"")+'>Previous</button><button type="button" class="studio-btn" data-studio-action="reference-next" '+(page>=pages-1?"disabled":"")+'>Next</button></div></div>'+
 '<div class="studio-note">Each generated file cites the original source and includes a reading/verification checklist. Check revision, license and compatibility before using historical code in a current OS.</div></article>';
}
function renderAssemblyTemplateBench(){
 return '<article class="studio-card wide"><div class="studio-workflow-heading"><div><span class="studio-section-kicker">ASSEMBLY TEMPLATE BENCH</span><h3>Architecture-specific source starters</h3><p>'+ASSEMBLY_TEMPLATES.length+' curated examples for x86-64 NASM, GNU AS, AArch64, RISC-V RV64 and linker scripts. Each starter is editable and labels platform requirements.</p></div><span class="studio-workflow-count">'+ASSEMBLY_TEMPLATES.length+' STARTERS</span></div><div class="studio-assembly-grid">'+ASSEMBLY_TEMPLATES.map(item=>'<article class="studio-assembly-card"><div class="studio-reference-meta"><span>'+esc(item[1])+'</span><span>'+esc(item[2])+'</span></div><strong>'+esc(item[3])+'</strong><p>'+esc(item[4].toUpperCase())+' · '+esc(item[2])+'</p><button type="button" class="studio-btn" data-assembly-template="'+esc(item[0])+'">Add source to project →</button></article>').join("")+'</div><div class="studio-note">Templates are educational starters, not a complete boot environment. Verify ABI, CPU mode, privilege level and platform handoff before assembling.</div></article>';
}
function referenceAssemblyExtension(subject,format){
 const name=(subject[2]+" "+subject[3]).toLowerCase();
 if(format[3]!=="asm"&&format[3]!=="s")return format[3]||"md";
 if(name.includes("z80")||name.includes("cpm"))return format[3]==="asm"?"z80":"md";
 if(name.includes("6502"))return format[3]==="asm"?"6502":"md";
 if(name.includes("68000"))return format[3]==="asm"?"m68k":"md";
 if(name.includes("aarch64")||name.includes("risc-v")||name.includes("riscv")||name.includes("arm7"))return "S";
 if(name.includes("8086")||name.includes("8088")||name.includes("80286")||name.includes("ibm pc")||name.includes("isa")||name.includes("8259")||name.includes("8254")||name.includes("8042")||name.includes("8237")||name.includes("16550")||name.includes("floppy")||name.includes("vga")||name.includes("cga")||name.includes("ega"))return format[3]==="s"?"s":"asm";
 if(name.includes("80386")||name.includes("386")||name.includes("80486")||name.includes("pentium")||name.includes("amd k6")||name.includes("amd k7"))return format[3]==="s"?"s":"asm";
 if(name.includes("x86")||name.includes("core 2")||name.includes("amd64"))return format[3]==="s"?"s":"asm";
 return "md";
}
function referenceAssemblySource(subject,extension){
 const name=(subject[2]+" "+subject[3]).toLowerCase();
 if(extension==="z80")return "; "+subject[2]+" · Z80 study starter\n; Confirm the assembler syntax and target board before use.\n.org 0x0100\n_start:\n    nop\n    ret\n";
 if(extension==="6502")return "; "+subject[2]+" · MOS 6502 study starter\n; The memory map and reset-vector placement are board-specific.\n.segment \"CODE\"\n.export reference_entry\nreference_entry:\n    sei\n    cld\n    nop\n    rts\n";
 if(extension==="m68k")return "; "+subject[2]+" · Motorola 68000 study starter\n.section .text\n.globl reference_entry\nreference_entry:\n    moveq #0,%d0\n    nop\n    rts\n";
 if(extension==="S"&&(name.includes("aarch64")||name.includes("arm64")))return "// "+subject[2]+" · AArch64 GNU AS study starter\n.section .text\n.global reference_entry\nreference_entry:\n    nop\n1:  wfe\n    b 1b\n";
 if(extension==="S"&&(name.includes("risc-v")||name.includes("riscv")))return "# "+subject[2]+" · RISC-V GNU AS study starter\n.section .text\n.globl reference_entry\nreference_entry:\n    nop\n1:  wfi\n    j 1b\n";
 if(extension==="S"&&name.includes("arm7"))return "@ "+subject[2]+" · ARM GNU AS study starter\n.syntax unified\n.cpu arm7tdmi\n.text\n.global reference_entry\nreference_entry:\n    nop\n1:  b 1b\n";
 if(name.includes("8086")||name.includes("8088")||name.includes("80286")||name.includes("ibm pc")||name.includes("isa")||name.includes("8259")||name.includes("8254")||name.includes("8042")||name.includes("8237")||name.includes("16550")||name.includes("floppy")||name.includes("vga")||name.includes("cga")||name.includes("ega"))return "; "+subject[2]+" · x86 16-bit NASM study starter\nBITS 16\nSECTION .text\nGLOBAL reference_entry\nreference_entry:\n    cli\n.halt:\n    hlt\n    jmp .halt\n";
 if(name.includes("80386")||name.includes("386")||name.includes("80486")||name.includes("pentium")||name.includes("amd k6")||name.includes("amd k7"))return "; "+subject[2]+" · x86 32-bit NASM study starter\nBITS 32\nSECTION .text\nGLOBAL reference_entry\nreference_entry:\n    pushad\n    ; Save/restore requirements depend on the calling convention.\n    popad\n    ret\n";
 if(extension==="s")return "# "+subject[2]+" · GNU AS x86-64 study starter\n.section .text\n.globl reference_entry\nreference_entry:\n    nop\n    ret\n";
 return "; "+subject[2]+" · x86-64 NASM study starter\nBITS 64\nSECTION .text\nGLOBAL reference_entry\nreference_entry:\n    nop\n    ret\n";
}
async function createReferenceBlueprint(key){
 const item=REFERENCE_BLUEPRINTS.find(x=>x.key===key);
 if(!item){notify("Reference template not found","Refresh Architecture Studio and try again.");return;}
 const p=project();if(!p){notify("Open an OS project first","Reference files are created inside the active workspace.");return;}
 const subject=item.subject,format=item.format,extension=referenceAssemblyExtension(subject,format);
 const path="docs/references/"+subject[0]+"/"+format[0]+"."+extension;
 const lines=[
 "# "+format[1]+": "+subject[2],"","**Reference group:** "+subject[1],"",
 "**Historical / hardware context:** "+subject[3],"",
 "**Original source:** ["+subject[4]+"]("+subject[5]+")","",
 "## Purpose",format[2],"",
 "## Reading and implementation notes",
 "- [ ] Open the original source and confirm the exact revision/model.",
 "- [ ] Record page, section, register table or source file used for each technical claim.",
 "- [ ] Separate family-level assumptions from model-specific behavior.",
 "- [ ] Mark privilege level, execution mode, ABI and firmware handoff requirements.",
 "- [ ] Note differences between real hardware and the selected QEMU machine/device.",
 "- [ ] Do not mark a subsystem implemented until code and tests demonstrate it.","",
 "## Project target",
 "- Architecture: "+(p.config.architecture||"not selected"),
 "- Firmware: "+(p.config.firmware||"not selected"),
 "- Bootloader: "+(p.config.bootloader||"not selected"),"",
 "## Open questions",
 "- [ ] Which features are guaranteed by the cited source?",
 "- [ ] Which details vary by stepping, board revision or implementation?",
 "- [ ] What can QEMU demonstrate, and what requires physical hardware?","",
 "## Validation evidence","- Static analysis: pending","- Native build: pending","- Emulator test: pending","- Physical hardware test: not claimed","",
 "## Status","Study blueprint only. Not a datasheet transcription, driver implementation or verified hardware specification."
 ];
 let content=lines.join("\n");
 if(["asm","s","S","z80","6502","m68k"].includes(extension)){
  content=referenceAssemblySource(subject,extension)+"\n; Source reference: "+subject[5]+"\n; "+format[2]+"\n";
 }else if(extension==="ld"){
  content="/* Linker planning scaffold for "+subject[2]+". Verify address map. */\nENTRY(_start)\nSECTIONS\n{\n  . = 0x00100000;\n  .text : ALIGN(4K) { *(.text .text.*) }\n  .rodata : ALIGN(4K) { *(.rodata .rodata.*) }\n  .data : ALIGN(4K) { *(.data .data.*) }\n  .bss : ALIGN(4K) { *(COMMON) *(.bss .bss.*) }\n}\n/* Source: "+subject[5]+" */\n";
 }else if(extension==="c"){
  content="#include <stdint.h>\n\n/* Study starter: "+subject[2]+".\n * No hardware access is implemented by this template.\n * Reference: "+subject[5]+"\n */\nvoid kerno_reference_probe(void) {\n    /* TODO: verify register map, ownership, IRQ and cleanup contracts. */\n}\n";
 }else if(format[3]==="asm"||format[3]==="s"){
  content=lines.join("\n")+"\n\n## Assembly dialect note\nThe selected source topic does not have a matching starter dialect in Kerno's current Assembly bench. This file remains a Markdown study blueprint rather than producing source in an unrelated ISA.\n";
 }
 const ok=await API().createFile(path,content,{open:true});
 if(ok)notify("Reference file created",path);else notify("File was not created","The path may already exist, or the project is not open.");
}
async function addAssemblyTemplate(id){
 const item=ASSEMBLY_TEMPLATES.find(x=>x[0]===id);
 if(!item){notify("Assembly template not found");return;}
 if(!project()){notify("Open an OS project first","Assembly templates are added to the active source tree.");return;}
 const folder="src/arch/"+(item[1]==="x86-64"?"x86_64":item[1]==="AArch64"?"aarch64":item[1]==="RISC-V RV64"?"riscv64":"reference");
 const path=folder+"/"+item[0]+"."+item[4];
 const ok=await API().createFile(path,item[5],{open:true});
 if(ok)notify("Source template added",path);else notify("Source was not added","The file may already exist. Choose another template or open the existing file.");
}
function renderToolbox(host){
 const categories=["all",...new Set(TOOLS.map(t=>t[0]))];
 const filtered=TOOLS.filter(t=>(toolFilter==="all"||t[0]===toolFilter)&&(t[1]+" "+t[2]+" "+t[0]).toLowerCase().includes(toolQuery.toLowerCase()));
 const workflowAreas=["all",...new Set(WORKFLOW_DOMAINS.map(d=>d[2]))];
 const workflows=ENGINEERING_WORKFLOWS.filter(w=>(workflowCategory==="all"||w.domain[2]===workflowCategory)&&(w.title+" "+w.domain[3]+" "+w.action[2]).toLowerCase().includes(workflowQuery.toLowerCase()));
 const pageCount=Math.max(1,Math.ceil(workflows.length/24)),page=Math.max(0,Math.min(workflowPage,pageCount-1)),visible=workflows.slice(page*24,(page+1)*24);

 host.innerHTML=
 '<article class="studio-card wide"><h3>OS Developer Toolbox</h3><p>Referensi terkurasi untuk compiler, assembler, linker, emulator, debugger, analisis statis, memori, driver, storage dan jaringan. Tautan dokumentasi mengarah ke proyek atau dokumentasi resminya; pemindaian hanya menilai executable yang benar-benar diperiksa Local Service.</p><div class="studio-catalog-tools"><input id="studioToolSearch" class="studio-search" type="search" placeholder="Cari nama tool, fungsi, atau kategori…" value="'+esc(toolQuery)+'"><label class="studio-filter">Kategori <select id="studioToolFilter">'+categories.map(c=>'<option value="'+esc(c)+'" '+(c===toolFilter?"selected":"")+'>'+(c==="all"?"Semua kategori":esc(c))+'</option>').join("")+'</select></label><button class="studio-btn" data-studio-action="scan-tools">Scan tool host</button><span class="studio-results-count">'+filtered.length+' / '+TOOLS.length+' referensi</span></div><div class="studio-tool-list">'+filtered.map(t=>{const probe=toolReport?toolReport[t[1]]:null;return '<article class="studio-tool"><div class="studio-tool-head"><strong>'+esc(t[1])+'</strong><span class="studio-tool-state">'+(probe?(probe.available?"FOUND":"MISSING"):"REFERENCE")+'</span></div><small>'+esc(t[0])+' · '+esc(t[2])+'</small><a href="'+t[3]+'" target="_blank" rel="noopener noreferrer">Dokumentasi resmi ↗</a></article>';}).join("")+'</div><div class="studio-note">Jumlah referensi executable: '+TOOLS.length+'. Label REFERENCE berarti tool belum diperiksa oleh endpoint Local Service; MISSING/FOUND hanya ditampilkan bila endpoint benar-benar mengembalikan hasil untuk tool tersebut.</div></article>'+
 '<article class="studio-card wide"><div class="studio-workflow-heading"><div><h3>OS Engineering Workflow Library</h3><p>Perpustakaan dokumen kerja per subsistem OS. Kombinasi area dan jenis pekerjaan menghasilkan <strong>'+WORKFLOW_TOTAL.toLocaleString("id-ID")+' template</strong> yang bisa dibuat langsung ke proyek. Template ini adalah dokumen perancangan/checklist, bukan aplikasi executable atau driver yang otomatis berfungsi.</p></div><span class="studio-workflow-count">'+WORKFLOW_TOTAL.toLocaleString("id-ID")+' TEMPLATES</span></div><div class="studio-catalog-tools"><input id="studioWorkflowSearch" class="studio-search" type="search" placeholder="Cari memory manager, APIC, PCIe, VFS, ELF loader…" value="'+esc(workflowQuery)+'"><label class="studio-filter">Area <select id="studioWorkflowCategory">'+workflowAreas.map(c=>'<option value="'+esc(c)+'" '+(c===workflowCategory?"selected":"")+'>'+(c==="all"?"Semua area":esc(c))+'</option>').join("")+'</select></label><span class="studio-results-count">'+workflows.length.toLocaleString("id-ID")+' hasil</span></div><div class="studio-workflow-grid">'+visible.map(w=>'<article class="studio-workflow-card"><div class="studio-workflow-card-meta"><span>'+esc(w.domain[2])+'</span><span>'+esc(w.action[0])+'</span></div><strong>'+esc(w.title)+'</strong><p>'+esc(w.domain[3])+'</p><button class="studio-btn" type="button" data-studio-workflow="'+esc(w.key)+'">Buat dokumen di proyek →</button></article>').join("")+'</div><div class="studio-workflow-pagination"><span>Halaman '+(page+1)+' / '+pageCount+' · Menampilkan '+(visible.length?(page*24+1):0)+'–'+(page*24+visible.length)+' dari '+workflows.length+'</span><div><button class="studio-btn" type="button" data-studio-action="workflow-prev" '+(page===0?"disabled":"")+'>Sebelumnya</button><button class="studio-btn" type="button" data-studio-action="workflow-next" '+(page>=pageCount-1?"disabled":"")+'>Berikutnya</button></div></div><div class="studio-note">Pilih satu kartu untuk membuat file Markdown di <code>docs/engineering/workflows/</code>. Isi template memuat ruang lingkup, kontrak, langkah kerja, checklist verifikasi, risiko, metrik dan referensi untuk subsistem yang dipilih. File tersimpan bersama proyek melalui IndexedDB.</div></article>'+
 renderAssemblyTemplateBench()+renderReferenceAtlas()+'<article class="studio-card wide"><h3>Core OS development documents</h3><div class="studio-doc-links">'+DOCS.map(d=>'<a class="studio-doc-link" href="'+d[2]+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(d[0])+'</strong><small>'+esc(d[1])+'</small></a>').join("")+'</div></article>'+
 '<article class="studio-card wide"><h3>Interactive engineering utilities</h3><p>Small client-side tools for architecture work. Calculations stay in this browser and do not alter the project until you explicitly apply a setting.</p><div class="studio-utility-grid">'+
 '<section class="studio-utility"><h4>x86-64 virtual-address translator</h4><p>Decode 48-bit canonical addresses into 4-level paging indices for 4 KiB pages and the directory index for a 2 MiB large page.</p><label>Virtual address (hex)<input id="studioVirtualAddress" value="0x0000000040123456" spellcheck="false"></label><div id="studioVirtualAddressResult" class="studio-utility-result" aria-live="polite">PML4 · PDPT · PD · PT · page offset will appear here.</div></section>'+
 '<section class="studio-utility"><h4>PCI BDF decoder</h4><p>Decode Bus:Device.Function and calculate the legacy PCI configuration-address value for register 0.</p><label>BDF (hex)<input id="studioPciBdf" value="00:1f.2" spellcheck="false"></label><div id="studioPciBdfResult" class="studio-utility-result" aria-live="polite">Bus 0 · Device 31 · Function 2 · config address 0x8000FA00.</div></section>'+
 '<section class="studio-utility"><h4>ELF header inspector</h4><p>Read an ELF file locally in the browser and report class, byte order, machine, file type and entry address. The file is not uploaded or executed.</p><div class="studio-utility-actions"><input id="studioElfFile" type="file" accept=".elf,application/octet-stream"><span id="studioElfFileName">No ELF selected</span></div><div id="studioElfResult" class="studio-utility-result" aria-live="polite">Choose a kernel ELF to inspect its header.</div></section>'+
 '</div><div class="studio-note">These utilities are read-only helpers. They do not replace target-specific CPU manuals, linker validation, QEMU boot tests or a native debugger.</div></article>';
 renderPageTranslation();renderPciBdf();
}
async function createWorkflowDocument(key){
 const item=ENGINEERING_WORKFLOWS.find(w=>w.key===key);
 if(!item){notify("Template tidak ditemukan","Muat ulang Architecture Studio lalu coba lagi.");return;}
 const domain=item.domain,action=item.action;
 const path="docs/engineering/workflows/"+domain[0]+"/"+action[0]+".md";
 const markdown=[
 "# "+action[1]+": "+domain[1],
 "",
 "**Area:** "+domain[2],
 "",
 "## Tujuan",
 action[2],
 "",
 "## Ruang lingkup subsistem",
 domain[3],
 "",
 "## Konteks arsitektur",
 "- Arsitektur target proyek: "+(project()?.config?.architecture||settings().defaultArchitecture||"belum dipilih"),
 "- Boot protocol / firmware: "+(project()?.config?.bootloader||settings().defaultBootloader||"belum dipilih")+" / "+(project()?.config?.firmware||settings().defaultFirmware||"belum dipilih"),
 "- Komponen yang sudah tersedia dan yang masih scaffold harus dipisahkan secara eksplisit.",
 "",
 "## Desain dan keputusan",
 "- [ ] Tuliskan prasyarat dan komponen yang menjadi dependensi.",
 "- [ ] Tentukan pemilik data, lifetime objek, dan aturan ownership.",
 "- [ ] Definisikan kontrak API, nilai balik, error path, dan batas privilege.",
 "- [ ] Tentukan urutan initialization dan kondisi siap.",
 "- [ ] Catat keputusan yang belum tervalidasi.",
 "",
 "## Rencana implementasi",
 "1. Petakan struktur data dan kontrak header.",
 "2. Implementasikan satu jalur minimal yang dapat diuji.",
 "3. Tambahkan validasi input, pemeriksaan batas dan recovery path.",
 "4. Hubungkan dengan subsystem lain hanya setelah kontraknya stabil.",
 "5. Dokumentasikan batas kemampuan dan pekerjaan lanjutan.",
 "",
 "## Invariants / acceptance criteria",
 "- [ ] Tidak membaca atau menulis di luar rentang memori/perangkat yang diizinkan.",
 "- [ ] Alignment, ukuran, dan tipe data konsisten dengan target ABI.",
 "- [ ] Kegagalan dilaporkan melalui error code atau log yang dapat ditelusuri.",
 "- [ ] Tidak menandai stub, mock atau scaffold sebagai implementasi aktif.",
 "- [ ] Semua dependency dan konfigurasi build dinyatakan eksplisit.",
 "",
 "## Test plan",
 "- [ ] Static checks / compiler warnings.",
 "- [ ] Normal-path test pada emulator target.",
 "- [ ] Boundary case dan malformed input.",
 "- [ ] Failure injection / unavailable device path.",
 "- [ ] Regression test terhadap boot dan subsystem yang bergantung.",
 "",
 "## Risiko dan pertanyaan terbuka",
 "- [ ] Periksa concurrency, reentrancy, interrupt context dan lock ordering bila relevan.",
 "- [ ] Periksa cache coherency, DMA dan lifetime buffer bila melibatkan perangkat.",
 "- [ ] Periksa backward compatibility dan migrasi konfigurasi.",
 "",
 "## Referensi",
 "- "+domain[4],
 "- QEMU: https://www.qemu.org/docs/master/system/",
 "- Linux kernel documentation: https://docs.kernel.org/",
 "",
 "## Status",
 "Belum diimplementasikan. Dokumen ini adalah template kerja yang harus diisi dan diverifikasi oleh pengembang."
 ].join("\n");
 const ok=await API().createFile(path,markdown,{open:true});
 if(ok)notify("Dokumen workflow dibuat",path);
 else notify("Dokumen belum dibuat","Path mungkin sudah ada. Buka file yang sudah tersedia atau gunakan nama proyek lain.");
}

async function applyTarget(){
 const p=project(),arch=window.KernoStudioPendingArchitecture|| (p&&p.config.architecture)||settings().defaultArchitecture||"x86_64";
 const patch={architecture:arch,firmware:$("#studioFirmware").value,bootloader:$("#studioBootloader").value,kernelLanguage:$("#studioLanguage").value,qemu:{machine:["aarch64","riscv64"].includes(arch)?"virt":($("#studioMachine").value||"q35")}};
 if(p){const ok=await API().updateProjectConfig(patch);if(ok){$("#studioTargetStatus").textContent=arch==="x86_64"&&patch.firmware==="bios"&&patch.bootloader==="grub"?"Native target selected; source/ABI still need validation.":"Project metadata saved · scaffold only.";renderActive();}}
 else {const ok=await API().updateDefaults({defaultArchitecture:arch,defaultFirmware:patch.firmware,defaultBootloader:patch.bootloader,defaultKernelLanguage:patch.kernelLanguage});if(ok)$("#studioTargetStatus").textContent="New project defaults saved.";}
}
async function applyMachine(){
 const vcpus=Number($("#studioVcpus").value);if(!Number.isInteger(vcpus)||vcpus<1||vcpus>32){alert("vCPU must be 1–32.");return;}
 const qemu={machine:$("#studioMachine").value,cpuModel:$("#studioCpu").value,vcpus};
 const ok=project()?await API().updateProjectConfig({qemu}):await API().updateDefaults({qemuMachine:qemu.machine,qemuCpuModel:qemu.cpuModel,qemuVcpus:qemu.vcpus});
 if(ok)notify("Machine profile saved","Changes take effect on the next QEMU session or new project.");
}
async function applyDisplay(){
 const qemu={display:$("#studioGpu").value,displayMode:$("#studioResolution").value,usbTablet:$("#studioUsbTablet").value==="true"};
 const ok=project()?await API().updateProjectConfig({qemu}):await API().updateDefaults({qemuDisplay:qemu.display,qemuDisplayMode:qemu.displayMode,qemuUsbTablet:qemu.usbTablet});
 if(ok)notify("Guest display configuration saved","QEMU adapter and GRUB initial mode are stored for the active project or future projects.");
}
async function applyMemory(){
 const guestMiB=Number($("#studioRam").value),pmmLimitMiB=Number($("#studioPmm").value),heapReserveMiB=Number($("#studioHeap").value),stackReserveKiB=Number($("#studioStack").value),kernelBase=$("#studioKernelBase").value.trim();
 if(![guestMiB,pmmLimitMiB,heapReserveMiB,stackReserveKiB].every(Number.isInteger)||guestMiB<64||guestMiB>32768||pmmLimitMiB<64||pmmLimitMiB>guestMiB||heapReserveMiB<1||heapReserveMiB>8192||stackReserveKiB<64||stackReserveKiB>1048576){alert("Check RAM, PMM cap, heap and stack ranges. PMM cap cannot exceed guest RAM.");return;}
 const base=parseInt(kernelBase,16);if(!/^0x[0-9a-fA-F]{6,16}$/.test(kernelBase)||base<0x100000||base>=0x40000000||base%4096){alert("Kernel base must be hexadecimal, page-aligned and inside first 1 GiB.");return;}
 const values={guestMiB,pmmLimitMiB,heapReserveMiB,stackReserveKiB,kernelBase};
 const ok=project()?await API().updateProjectConfig({memory:values}):await API().updateDefaults({guestMemoryMiB:guestMiB,pmmLimitMiB,heapReserveMiB,stackReserveKiB,kernelBase});
 if(ok){$("#studioMemoryStatus").textContent="Saved · PMM cap is applied during the next native build.";renderActive();}
}
async function createFiles(list){
 let created=0,skipped=0;
 for(const f of list){const ok=await API().createFile(f[0],f[1],{open:false});if(ok)created++;else skipped++;}
 notify(created?"Starter files added":"No new files created",created+" file(s) created; "+skipped+" skipped because they already exist or are invalid.");
 renderActive();
}
async function generateDrivers(){
 const selected=$$("[data-studio-driver]:checked").map(x=>x.dataset.studioDriver),files=[];
 selected.forEach(k=>(DRIVER_FILES[k]||[]).forEach(f=>files.push(f)));
 if(files.length)await createFiles(files);else notify("No driver starter selected");
}
async function generateStorage(){
 const key=$("input[name=studioStorage]:checked")?.value||"none",files=STORAGE_FILES[key]||[];
 if(files.length)await createFiles(files);else notify("Choose a storage starter first");
}
async function scanTools(){
 const btn=$('[data-studio-action="scan-tools"]');if(btn){btn.disabled=true;btn.textContent="Scanning…";}
 try{
  const result=await API().scanDeveloperTools();
  toolReport=result&&result.tools&&result.tools.developerTools?result.tools.developerTools:(result&&result.developerTools?result.developerTools:(result&&result.tools?result.tools:result));
  notify("Host tool scan complete","Status berasal dari executable yang diperiksa Local Service; tool yang tidak dipindai tetap berlabel REFERENCE.");
 }catch(e){notify("Tool scan unavailable",e.message||"Start and pair Kerno Local Service first.");}
 finally{renderToolbox($('[data-studio-panel=toolbox]'));}
}
function selectDevice(id){
 const d=DEVICE.find(x=>x.id===id);if(!d)return;selectedDevice=id;
 try{localStorage.setItem("kerno-studio-device-profile",id);}catch(_){}
 const frame=d.form==="crt"?"crt":d.kind==="phone"?"phone":d.kind==="tablet"?"tablet":d.kind==="tv"?"tv":"modern";
 if(window.KernoVirtualLab&&window.KernoVirtualLab.setDevice)window.KernoVirtualLab.setDevice(frame);
 notify("Display reference selected",d.brand+" "+d.name+" · frame preview only.");
 renderHardware($('[data-studio-panel=hardware]'));
 renderMachineReference();
}
function handleClick(e){
 const openCatalog=e.target.closest("[data-studio-open-catalog]");if(openCatalog){const nav=$('.workspace-nav-item[data-workspace="architecture"]');if(nav)nav.click();openTab("hardware");return;}
 const tab=e.target.closest("[data-studio-tab]");if(tab){openTab(tab.dataset.studioTab);return;}
 const target=e.target.closest("[data-studio-target]");if(target){window.KernoStudioPendingArchitecture=target.dataset.studioTarget;$$("[data-studio-target]").forEach(b=>b.setAttribute("aria-pressed",String(b===target)));if($("#studioFirmware")&&["aarch64","riscv64"].includes(target.dataset.studioTarget))$("#studioFirmware").value="uefi";if($("#studioBootloader")&&["aarch64","riscv64"].includes(target.dataset.studioTarget))$("#studioBootloader").value="uefi-app";if($("#studioMachine")&&["aarch64","riscv64"].includes(target.dataset.studioTarget))$("#studioMachine").value="virt";return;}
 const device=e.target.closest("[data-studio-device]");if(device){selectDevice(device.dataset.studioDevice);return;}
 const workflow=e.target.closest("[data-studio-workflow]");if(workflow){createWorkflowDocument(workflow.dataset.studioWorkflow);return;}
 const reference=e.target.closest("[data-reference-blueprint]");if(reference){createReferenceBlueprint(reference.dataset.referenceBlueprint);return;}
 const assembly=e.target.closest("[data-assembly-template]");if(assembly){addAssemblyTemplate(assembly.dataset.assemblyTemplate);return;}
 const action=e.target.closest("[data-studio-action]");if(!action)return;
 if(action.dataset.studioAction==="apply-target")applyTarget();
 if(action.dataset.studioAction==="apply-machine")applyMachine();
 if(action.dataset.studioAction==="apply-display")applyDisplay();
 if(action.dataset.studioAction==="apply-memory")applyMemory();
 if(action.dataset.studioAction==="generate-drivers")generateDrivers();
 if(action.dataset.studioAction==="generate-storage")generateStorage();
 if(action.dataset.studioAction==="scan-tools")scanTools();
 if(action.dataset.studioAction==="reference-prev"){referencePage=Math.max(0,referencePage-1);renderToolbox($('[data-studio-panel="toolbox"]'));}
 if(action.dataset.studioAction==="reference-next"){const total=REFERENCE_BLUEPRINTS.filter(x=>(referenceCategory==="all"||x.subject[1]===referenceCategory)&&(x.title+" "+x.subject[3]+" "+x.subject[4]).toLowerCase().includes(referenceQuery.toLowerCase())).length;referencePage=Math.min(Math.max(0,Math.ceil(total/24)-1),referencePage+1);renderToolbox($('[data-studio-panel="toolbox"]'));}
 if(action.dataset.studioAction==="elf-open")$("#studioElfFile")?.click();
 if(action.dataset.studioAction==="workflow-prev"){workflowPage=Math.max(0,workflowPage-1);renderToolbox($('[data-studio-panel=toolbox]'));}
 if(action.dataset.studioAction==="workflow-next"){workflowPage=Math.max(0,Math.min(Math.ceil(ENGINEERING_WORKFLOWS.filter(w=>(workflowCategory==="all"||w.domain[2]===workflowCategory)&&(w.title+" "+w.domain[3]+" "+w.action[2]).toLowerCase().includes(workflowQuery.toLowerCase())).length/24)-1,workflowPage+1));renderToolbox($('[data-studio-panel=toolbox]'));}
}
function rerenderSearchKeepingFocus(input,render){
 const id=input.id,start=input.selectionStart,end=input.selectionEnd,value=input.value;
 render();
 const next=$("#"+id);
 if(next){next.focus();if(typeof start==="number"&&typeof next.setSelectionRange==="function")next.setSelectionRange(start,end);}
}
function handleInput(e){
 if(e.target.id==="studioDeviceSearch"){
  deviceQuery=e.target.value;
  rerenderSearchKeepingFocus(e.target,()=>renderHardware($('[data-studio-panel=hardware]')));
 }
 if(e.target.id==="studioToolSearch"){
  toolQuery=e.target.value;
  rerenderSearchKeepingFocus(e.target,()=>renderToolbox($('[data-studio-panel=toolbox]')));
 }
 if(e.target.id==="studioWorkflowSearch"){
  workflowQuery=e.target.value;workflowPage=0;
  rerenderSearchKeepingFocus(e.target,()=>renderToolbox($('[data-studio-panel=toolbox]')));
 }
 if(e.target.id==="studioVirtualAddress")renderPageTranslation();
 if(e.target.id==="studioPciBdf")renderPciBdf();
 if(e.target.id==="studioReferenceSearch"){
  referenceQuery=e.target.value;referencePage=0;
  rerenderSearchKeepingFocus(e.target,()=>renderToolbox($('[data-studio-panel="toolbox"]')));
 }
}
function handleChange(e){
 if(e.target.id==="studioMachineDeviceSelect"){selectDevice(e.target.value);return;}
 if(e.target.id==="studioDeviceFilter"){deviceFilter=e.target.value;renderHardware($('[data-studio-panel=hardware]'));}
 if(e.target.id==="studioToolFilter"){toolFilter=e.target.value;renderToolbox($('[data-studio-panel=toolbox]'));}
 if(e.target.id==="studioWorkflowCategory"){workflowCategory=e.target.value;workflowPage=0;renderToolbox($('[data-studio-panel=toolbox]'));}
 if(e.target.id==="studioReferenceCategory"){referenceCategory=e.target.value;referencePage=0;renderToolbox($('[data-studio-panel="toolbox"]'));}
 if(e.target.id==="studioElfFile")inspectElfFile(e.target.files&&e.target.files[0]);
}
function render(){renderShell();try{selectedDevice=selectedDevice||localStorage.getItem("kerno-studio-device-profile")||"dell-u2723qe";}catch(_){selectedDevice=selectedDevice||"dell-u2723qe";}renderActive();renderMachineReference();}
function setTitleRename(){
 const el=$("#activeProjectName");if(!el||el.tagName!=="BUTTON"||el.dataset.studioRename==="1")return;
 el.dataset.studioRename="1";el.title="Klik untuk mengganti nama proyek";el.style.cursor="text";
 const begin=()=>{
  const p=project();if(!p||el.dataset.editing==="1")return;
  const input=document.createElement("input");
  input.id="activeProjectName";input.className="studio-inline-rename";input.maxLength=48;
  input.value=p.name;input.setAttribute("aria-label","Nama proyek");
  el.replaceWith(input);input.focus();input.select();let done=false;
  const finish=async save=>{
   if(done)return;done=true;
   const value=input.value.trim();
   if(save&&value&&value!==p.name){
    const ok=await API().renameProject(value);
    if(!ok)notify("Nama proyek tidak valid","Gunakan 1–48 karakter: huruf, angka, spasi, titik, tanda hubung atau garis bawah.");
   }
   const latest=project(),button=document.createElement("button");
   button.id="activeProjectName";button.type="button";button.className="project-name-button";
   button.title="Klik untuk mengganti nama proyek";button.textContent=latest?latest.name:p.name;
   input.replaceWith(button);setTitleRename();
  };
  input.addEventListener("keydown",e=>{
   if(e.key==="Enter"){e.preventDefault();finish(true);}
   if(e.key==="Escape"){e.preventDefault();finish(false);}
  });
  input.addEventListener("blur",()=>finish(true));
 };
 el.addEventListener("click",begin);
 el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();begin();}});
}
function activeFolder(){
 const p=project(),path=$("#editorBreadcrumb")?.textContent||"";
 if(!p||!p.files||!(path in p.files))return "";
 return path.includes("/")?path.slice(0,path.lastIndexOf("/")):"";
}
function beginInlineFileCreation(){
 const tree=$("#sourceTree");if(!tree||!project())return;
 tree.querySelector(".studio-inline-create")?.remove();
 const folder=activeFolder(),dest=folder?Array.from(tree.querySelectorAll(".tree-folder")).find(x=>x.dataset.folderPath===folder):null;
 const host=dest?dest.querySelector(".folder-contents"):tree,row=document.createElement("div");
 row.className="studio-inline-create";row.innerHTML='<span>＋</span><input aria-label="New file name" placeholder="untitled.cpp" spellcheck="false"><small>Enter</small>';host.append(row);
 const input=$("input",row);input.focus();let done=false;
 const commit=async()=>{if(done)return;done=true;let name=input.value.trim()||"untitled.cpp";if(folder&&!name.includes("/"))name=folder+"/"+name;const ok=await API().createFile(name,undefined,{open:true});if(!ok)notify("File not created","The path is invalid or a file with that name already exists.");row.remove();};
 input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();commit();}if(e.key==="Escape"){e.preventDefault();row.remove();}});
 input.addEventListener("blur",()=>{if(input.value.trim())commit();else row.remove();});
}
function installTreeDragDrop(){
 const tree=$("#sourceTree");if(!tree||tree.dataset.studioDnd==="1")return;tree.dataset.studioDnd="1";
 tree.addEventListener("dragstart",e=>{const file=e.target.closest(".tree-file");if(!file||!file.dataset.path)return;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/kerno-path",file.dataset.path);file.classList.add("studio-dragging");});
 tree.addEventListener("dragend",e=>{e.target.closest(".tree-file")?.classList.remove("studio-dragging");$$(".studio-drop-target",tree).forEach(x=>x.classList.remove("studio-drop-target"));tree.classList.remove("studio-root-drop");});
 tree.addEventListener("dragover",e=>{if(!Array.from(e.dataTransfer.types||[]).includes("text/kerno-path"))return;e.preventDefault();const f=e.target.closest(".tree-folder");$$(".studio-drop-target",tree).forEach(x=>x.classList.remove("studio-drop-target"));if(f)f.classList.add("studio-drop-target");else tree.classList.add("studio-root-drop");});
 tree.addEventListener("dragleave",e=>{const f=e.target.closest(".tree-folder");if(f&&!f.contains(e.relatedTarget))f.classList.remove("studio-drop-target");if(!tree.contains(e.relatedTarget))tree.classList.remove("studio-root-drop");});
 tree.addEventListener("drop",async e=>{const old=e.dataTransfer.getData("text/kerno-path");if(!old)return;e.preventDefault();const f=e.target.closest(".tree-folder"),dir=f?f.dataset.folderPath||"":"",base=old.split("/").pop(),next=dir?dir+"/"+base:base;$$(".studio-drop-target",tree).forEach(x=>x.classList.remove("studio-drop-target"));tree.classList.remove("studio-root-drop");if(next===old)return;const p=project();if(!p||!(old in p.files))return;if(p.files[next]!==undefined){notify("Move cancelled","A file with that name already exists in the target folder.");return;}
 const critical=["boot/","include/kernel/","src/","linker.ld"].some(x=>old===x.slice(0,-1)||old.startsWith(x)||next===x.slice(0,-1)||next.startsWith(x));
 if(critical&&!window.confirm("This path is part of the OS boot, kernel headers or source layout. Moving it may break linker/build references. Continue?"))return;
 const ok=await API().moveFile(old,next);if(ok)notify("File moved",old+" → "+next);else notify("Move failed","The project file could not be moved.");
 });
}
function install(){
 renderShell();setTitleRename();["#addSourceFileButton","#emptyNewFileButton"].forEach(s=>{const b=$(s);if(b&&b.dataset.studioInline!=="1"){b.dataset.studioInline="1";b.onclick=e=>{e.preventDefault();e.stopPropagation();beginInlineFileCreation();};}});
 $$(".workspace-nav-item").forEach(b=>{if(b.dataset.studioNav==="1")return;b.dataset.studioNav="1";b.addEventListener("click",()=>{if(b.dataset.workspace==="architecture")render();});});
 installTreeDragDrop();if($("#sourceTree"))new MutationObserver(installTreeDragDrop).observe($("#sourceTree"),{childList:true,subtree:true});
 if($(".app-topbar"))new MutationObserver(setTitleRename).observe($(".app-topbar"),{childList:true,subtree:true});
 render();renderMachineReference();window.KernoStudio=Object.freeze({render,openTab,beginInlineFileCreation,devices:DEVICE,toolCount:TOOLS.length,workflowTemplateCount:64*16,subsystems:SUBSYSTEMS});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});else install();
})();