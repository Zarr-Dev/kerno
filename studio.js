(() => {
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const API=()=>window.KernoWorkspaceAPI;
let activeTab="overview", deviceFilter="all", deviceQuery="", toolFilter="all", toolQuery="", selectedArch="x86_64", selectedDevice="", toolReport=null;
const DEVICE=[
{id:"dell-u2723qe",kind:"monitor",form:"modern",brand:"DELL",name:"UltraSharp U2723QE",size:"27 inci",panel:"IPS Black · LED-backlit LCD",resolution:"3840 × 2160 4K",refresh:"60 Hz",brightness:"400 cd/m²",ratio:"16:9",detail:"Kontras 2.000:1, hub USB-C dan Power Delivery 90 W.",image:"https://images.tokopedia.net/img/cache/900/VqbcmM/2023/6/10/de7e48ba-bcc6-4ee4-8760-e03d4df75b16.jpg",url:"https://www.dell.com/en-us/shop/dell-ultrasharp-27-4k-usb-c-hub-monitor-u2723qe/apd/210-bdpf/",source:"Dell"},
{id:"samsung-g93sd",kind:"monitor",form:"modern",brand:"SAMSUNG",name:"Odyssey OLED G9 G93SD",size:"49 inci",panel:"OLED · 1800R curved",resolution:"5120 × 1440 DQHD",refresh:"240 Hz",brightness:"250 cd/m² typical",ratio:"32:9",detail:"0,03 ms GTG; area aktif 1.196,7 × 339,2 mm; OLED Glare Free. Monitor super-ultrawide 32:9.",image:"https://images.samsung.com/is/image/samsung/p6pim/be_fr/ls49dg934suxen/gallery/be-fr-odyssey-oled-g9-g93sd-ls49dg934suxen-542849903",url:"https://www.samsung.com/id/monitors/gaming/odyssey-oled-g9-g93sd-49-inch-oled-dual-qhd-ls49dg930sexxd/",source:"Samsung"},
{id:"apple-studio",kind:"monitor",form:"modern",brand:"APPLE",name:"Studio Display",size:"27 inci",panel:"Retina 5K · LED-backlit LCD",resolution:"5120 × 2880",refresh:"60 Hz",brightness:"600 nit",ratio:"16:9",detail:"218 ppi, P3 wide colour, True Tone, kamera 12 MP dan enam speaker.",image:"https://www.ktronix.com/medias/195951064697-001-750Wx750H?context=bWFzdGVyfGltYWdlc3wxOTA4OHxpbWFnZS93ZWJwfGFHUXpMMmc1WWk4eE5UVTVNamc0TVRJeU5UYzFPQzh4T1RVNU5URXdOalEyT1RkZk1EQXhYemMxTUZkNE56VXdTQXw1ZWM1MjQzMjk1ODI5NWQ5MTYxMmE4N2VhODk4Y2FmMTViODlhZTc2Yjc4MDVlODg5OTk4MDZkZDVmZTgxNTFh",url:"https://www.apple.com/id/studio-display/specs/",source:"Apple"},
{id:"sony-f520",kind:"monitor",form:"crt",brand:"SONY",name:"Trinitron GDM-F520",size:"21 inci (19,8 inci area terlihat)",panel:"FD Trinitron CRT · aperture grille",resolution:"Bergantung mode sinyal dan timing",refresh:"Bergantung resolusi dan horizontal scan",brightness:"Tidak dicantumkan pada ringkasan spesifikasi ini",ratio:"4:3 / CRT",detail:"Contoh monitor tabung profesional. Resolusi, refresh, dan ukuran area gambar harus dicocokkan dengan manual model yang tepat; katalog ini tidak menebak satu mode maksimum.",image:"https://static-data2.manualslib.com/product-images/0f2/904901/sony-gdm-f520-trinitron-monitor.jpg",url:"https://www.sony.jp/cat/products/GDM-F520/spec.html",source:"Sony / arsip model"},
{id:"samsung-s90d-55",kind:"tv",form:"tv",brand:"SAMSUNG",name:"OLED S90D · QA55S90DAKXXD",size:"55 inci",panel:"OLED · self-illuminating pixels",resolution:"3840 × 2160 4K",refresh:"100 Hz native · hingga 144 Hz",brightness:"OLED HDR+ · nilai nit tidak dicantumkan di halaman produk",ratio:"16:9",detail:"NQ4 AI Gen2, Motion Xcelerator 144 Hz, Wi-Fi 5, Bluetooth 5.2; tanpa stand 1.225,4 × 708,6 × 39,9 mm. Dimensi dengan stand 1.225,4 × 773,6 × 265,2 mm.",image:"https://images.samsung.com/is/image/samsung/p6pim/levant/qa55s90dauxtw/gallery/levant-oled-s90d-qa55s90dauxtw-540497910",url:"https://www.samsung.com/id/business/tvs/oled-tv/s90d-55-inch-oled-4k-tizen-os-smart-tv-qa55s90dakxxd/",source:"Samsung"},
{id:"lg-c4-42",kind:"tv",form:"tv",brand:"LG",name:"OLED evo C4 · OLED42C4PSA",size:"42 inci",panel:"4K OLED · pixel dimming",resolution:"3840 × 2160",refresh:"120 Hz native · VRR up to 144 Hz",brightness:"OLED HDR · nilai nit tergantung mode",ratio:"16:9",detail:"α9 AI Processor 4K Gen7; empat HDMI 2.1; mendukung input 4K 120 Hz.",url:"https://www.lg.com/id/tv-soundbars/oled-evo/oled42c4psa/",source:"LG"}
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
}
function openTab(tab){activeTab=tab;$$("[data-studio-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.studioTab===tab)));$$("[data-studio-panel]").forEach(p=>p.hidden=p.dataset.studioPanel!==tab);renderActive();}
function renderActive(){
 const p=project(),host=$('[data-studio-panel="'+activeTab+'"]');if(!host)return;
 const status=$("#studioProjectStatus");if(status)status.textContent=p?p.name+" · "+p.config.architecture+" · "+p.config.bootloader.toUpperCase():"No active project";
 if(activeTab==="overview")renderOverview(host,p);
 if(activeTab==="hardware")renderHardware(host);
 if(activeTab==="memory")renderMemory(host,p);
 if(activeTab==="drivers")renderDrivers(host,p);
 if(activeTab==="storage")renderStorage(host,p);
 if(activeTab==="toolbox")renderToolbox(host);
}
function renderOverview(host,p){
 const c=p&&p.config||{},s=settings(),q=c.qemu||{machine:s.qemuMachine,cpuModel:s.qemuCpuModel,vcpus:s.qemuVcpus,display:s.qemuDisplay,displayMode:s.qemuDisplayMode,usbTablet:s.qemuUsbTablet},a=c.architecture||s.defaultArchitecture||"x86_64";
 const targets=[["x86_64","BIOS / GRUB / Multiboot2","Native pipeline available","native"],["i686","BIOS / Multiboot2","Scaffold only; dedicated toolchain and boot validation needed","scaffold"],["aarch64","UEFI / QEMU virt","Scaffold only; no native Kerno pipeline","scaffold"],["riscv64","UEFI / QEMU virt","Scaffold only; no native Kerno pipeline","scaffold"]];
 host.innerHTML='<div class="studio-grid"><article class="studio-card wide"><h3>CPU architecture</h3><p>Target selection sets architecture metadata. A bootable target also needs matching ABI, firmware, entry code, linker layout and toolchain.</p><div class="studio-target-grid">'+targets.map(t=>'<button class="studio-target" type="button" data-studio-target="'+t[0]+'" aria-pressed="'+(a===t[0])+'"><strong>'+t[0]+'</strong><small>'+t[1]+'</small><small>'+t[2]+'</small><em>'+tag(t[3]==="native"?"implemented":"roadmap")+'</em></button>').join("")+'</div><div class="studio-form-grid" style="margin-top:13px"><div class="studio-field"><label>Firmware</label><select id="studioFirmware"><option value="bios">BIOS / Legacy</option><option value="uefi">UEFI</option></select></div><div class="studio-field"><label>Bootloader</label><select id="studioBootloader"><option value="grub">GRUB / Multiboot2</option><option value="uefi-app">UEFI application</option><option value="custom">Custom boot stage</option></select></div><div class="studio-field"><label>Kernel language</label><select id="studioLanguage"><option value="cpp">C++20 freestanding</option><option value="c">C11 freestanding</option></select></div></div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="apply-target">Apply target</button><span class="studio-results-count" id="studioTargetStatus"></span></div><div class="studio-note">Native Build & Boot currently supports x86_64 + BIOS + GRUB / Multiboot2 only. Other selections remain scaffold metadata; Kerno does not silently rewrite custom assembly or linker source.</div></article>'+
 '<article class="studio-card wide"><h3>Boot pipeline</h3><p>Stages that must line up before an operating system can take control.</p><div class="studio-pipeline"><div class="studio-pipeline-step"><b>01 / PLATFORM</b><strong>CPU + firmware</strong><small>Reset state, privilege level and firmware.</small></div><div class="studio-pipeline-step"><b>02 / BOOT</b><strong>Bootloader</strong><small>ELF loading and boot protocol handoff.</small></div><div class="studio-pipeline-step"><b>03 / KERNEL</b><strong>Entry + linker</strong><small>Stack, section layout and early page maps.</small></div><div class="studio-pipeline-step"><b>04 / SUBSYSTEM</b><strong>Memory + devices</strong><small>Allocator, interrupts, buses and drivers.</small></div><div class="studio-pipeline-step"><b>05 / RUNTIME</b><strong>Storage + services</strong><small>VFS, filesystem, scheduler and syscalls.</small></div></div></article>'+
 '<article class="studio-card half"><h3>Virtual motherboard · QEMU</h3><p>Guest platform settings, separate from a monitor reference model.</p><div class="studio-form-grid"><div class="studio-field"><label>Machine model</label><select id="studioMachine"><option value="q35">q35 · PCIe PC</option><option value="pc">pc · Legacy i440FX</option></select></div><div class="studio-field"><label>CPU model</label><select id="studioCpu"><option value="max">max</option><option value="qemu64">qemu64</option><option value="Nehalem">Nehalem</option></select></div><div class="studio-field"><label>vCPU cores</label><input id="studioVcpus" type="number" min="1" max="32" value="'+Number(q.vcpus||2)+'"></div></div><div class="studio-actions"><button class="studio-btn" data-studio-action="apply-machine">Save machine profile</button></div></article>'+
 '<article class="studio-card half"><h3>Virtual graphics adapter</h3><p>These are QEMU guest GPU/framebuffer devices, not physical monitor models.</p><div class="studio-form-grid"><div class="studio-field"><label>GPU adapter</label><select id="studioGpu"><option value="std">Standard VGA</option><option value="virtio">Virtio VGA / GPU</option><option value="qxl">QXL</option><option value="cirrus">Cirrus VGA</option><option value="none">Headless</option></select></div><div class="studio-field"><label>Initial GRUB display mode</label><select id="studioResolution">'+["800x600x32","1024x768x32","1280x720x32","1366x768x32","1600x900x32","1920x1080x32","2560x1440x32"].map(x=>'<option value="'+x+'">'+x.replace("x"," × ").replace("x32"," · 32-bit")+'</option>').join("")+'</select></div><div class="studio-field"><label>Absolute USB pointer</label><select id="studioUsbTablet"><option value="true">USB tablet enabled</option><option value="false">PS/2 pointer</option></select></div></div><div class="studio-actions"><button class="studio-btn" data-studio-action="apply-display">Apply guest display</button></div><div class="studio-note">GRUB requests an initial graphics mode. The guest still needs a framebuffer/graphics driver to control display mode after boot.</div></article></div>';
 $("#studioFirmware").value=c.firmware||"bios";$("#studioBootloader").value=c.bootloader||"grub";$("#studioLanguage").value=c.kernelLanguage||"cpp";$("#studioMachine").value=q.machine||"q35";$("#studioCpu").value=q.cpuModel||"max";$("#studioGpu").value=q.display||"std";$("#studioResolution").value=q.displayMode||"1024x768x32";$("#studioUsbTablet").value=String(q.usbTablet!==false);
}
function renderMachineReference(){
 const mount=$("#machineDeviceReference");if(!mount)return;
 const d=DEVICE.find(item=>item.id===selectedDevice&&["monitor","tv","tablet","phone"].includes(item.kind))
   || DEVICE.find(item=>item.id==="dell-u2723qe");
 if(!d){mount.innerHTML="";return;}
 mount.innerHTML='<section class="studio-machine-reference"><div class="studio-machine-reference-head"><span>DISPLAY REFERENCE</span><button type="button" data-studio-open-catalog>Lihat katalog</button></div>'+
   (d.image?'<img src="'+esc(d.image)+'" alt="'+esc(d.brand+" "+d.name)+'" loading="lazy" onerror="this.hidden=true">':'')+
   '<strong>'+esc(d.brand+" "+d.name)+'</strong>'+
   '<small>'+esc(d.size)+" · "+esc(d.panel)+'</small>'+
   '<div class="studio-machine-reference-specs"><span>'+esc(d.resolution)+'</span><span>'+esc(d.refresh)+'</span><span>'+esc(d.ratio)+'</span></div>'+
   '<a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">Spesifikasi produsen ↗</a>'+
   '<p>Model fisik referensi. Guest tetap menerima adapter virtual QEMU yang dipilih pada konfigurasi mesin.</p></section>';
}
function renderHardware(host){
 const kinds=["all","monitor","tv","tablet","phone"],filtered=DEVICE.filter(d=>(deviceFilter==="all"||d.kind===deviceFilter)&&(d.name+" "+d.brand+" "+d.panel+" "+d.detail).toLowerCase().includes(deviceQuery.toLowerCase()));
 host.innerHTML='<article class="studio-card wide"><h3>Real hardware reference catalog</h3><p>Data and photos below refer to actual commercial models. They are used as appearance/specification references only; QEMU emulates its own guest graphics adapter.</p><div class="studio-catalog-tools"><input class="studio-search" id="studioDeviceSearch" type="search" placeholder="Search brand, model, panel, resolution…" value="'+esc(deviceQuery)+'"><label class="studio-filter">Category <select id="studioDeviceFilter">'+kinds.map(k=>'<option value="'+k+'" '+(deviceFilter===k?"selected":"")+'>'+(k==="all"?"All devices":k)+'</option>').join("")+'</select></label><span class="studio-results-count">'+filtered.length+' models</span></div><div class="studio-device-grid">'+(filtered.length?filtered.map(d=>'<article class="studio-device-card" data-form="'+d.form+'"><div class="studio-device-visual"><div class="studio-hardware studio-hardware-fallback"><div class="studio-hardware-screen"></div><div class="studio-hardware-stand"></div></div>'+(d.image?'<img class="studio-device-photo" loading="lazy" alt="'+esc(d.brand+" "+d.name)+'" src="'+esc(d.image)+'" onerror="this.remove()">':'')+'</div><div class="studio-device-info"><div class="studio-device-brand"><small>'+d.brand+' / '+d.kind.toUpperCase()+'</small><span class="studio-tag">'+esc(d.size)+'</span></div><h3>'+esc(d.name)+'</h3><div class="studio-device-specs">'+[['Panel',d.panel],['Resolution',d.resolution],['Refresh',d.refresh],['Ratio',d.ratio],['Brightness',d.brightness]].map(pair=>'<div class="studio-device-spec"><small>'+pair[0]+'</small><strong>'+esc(pair[1])+'</strong></div>').join("")+'</div><p>'+esc(d.detail)+'</p><div class="studio-device-foot"><a target="_blank" rel="noopener noreferrer" href="'+esc(d.url)+'">Source: '+d.source+' ↗</a><button class="studio-btn" data-studio-device="'+d.id+'">Preview frame</button></div></div></article>').join(""):'<div class="studio-empty">No matching device.</div>')+'</div><div class="studio-note">Panel refresh rate and resolution are hardware reference specifications. QEMU models the virtual GPU, not a particular physical OLED/CRT/IPS panel. Preview framing does not inject a fabricated EDID or force guest resolution.</div></article><article class="studio-card wide"><h3>Selected display reference</h3><p id="studioSelectedDevice">'+(DEVICE.find(d=>d.id===selectedDevice)?.brand+" "+(DEVICE.find(d=>d.id===selectedDevice)?.name)||"No device selected")+'</p></article>';
}
function renderMemory(host,p){
 const m=p&&p.config.memory||{},s=settings(),ram=Number(m.guestMiB||s.guestMemoryMiB||512),pmm=Number(m.pmmLimitMiB||s.pmmLimitMiB||Math.min(ram,1024)),heap=Number(m.heapReserveMiB||s.heapReserveMiB||16),stack=Number(m.stackReserveKiB||s.stackReserveKiB||512);
 host.innerHTML='<div class="studio-grid"><article class="studio-card half"><h3>Guest memory model</h3><p>Guest RAM configures QEMU. PMM cap is compiled into the active bitmap frame allocator. Heap and stack fields currently remain planning budgets, not runtime allocator pools.</p><div class="studio-form-grid"><div class="studio-field"><label>Guest RAM (MiB)</label><input id="studioRam" type="number" min="64" max="32768" step="64" value="'+ram+'"><small>Memory assigned to the QEMU guest.</small></div><div class="studio-field"><label>PMM address cap (MiB)</label><input id="studioPmm" type="number" min="64" max="32768" step="64" value="'+pmm+'"><small>Upper limit for physical-frame bitmap.</small></div><div class="studio-field"><label>Heap budget (MiB)</label><input id="studioHeap" type="number" min="1" max="8192" value="'+heap+'"><small>Planning value; no heap allocator yet.</small></div><div class="studio-field"><label>Initial stack (KiB)</label><input id="studioStack" type="number" min="64" max="1048576" step="64" value="'+stack+'"><small>Budget for initial boot stack.</small></div><div class="studio-field"><label>Kernel link base</label><input id="studioKernelBase" value="'+esc(m.kernelBase||"0x00100000")+'"><small>Page aligned; first GiB identity-map range.</small></div></div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="apply-memory">Save memory plan</button><span id="studioMemoryStatus" class="studio-results-count"></span></div></article><article class="studio-card half"><h3>Memory metadata estimate</h3><p>Bitmap formula for the current 4 KiB-frame allocator.</p><div class="studio-equation"><code>bitmap bytes = (PMM cap / 4096) / 8</code></div><div class="studio-device-specs"><div class="studio-device-spec"><small>Guest RAM</small><strong>'+ram+' MiB</strong></div><div class="studio-device-spec"><small>PMM cap</small><strong>'+pmm+' MiB</strong></div><div class="studio-device-spec"><small>Bitmap metadata</small><strong>'+Math.round(pmm*1024*1024/4096/8/1024)+' KiB</strong></div><div class="studio-device-spec"><small>Heap + stack budget</small><strong>'+(heap+stack/1024).toFixed(2)+' MiB</strong></div></div><div class="studio-note">PMM frame size is fixed at 4 KiB. Boot entry maps first GiB with 2 MiB pages. Dynamic page-table manager, heap allocation/free, reclaim, swap, NUMA and DMA allocator are not implemented. Do not present those settings as ready features.</div></article></div>';
}
function renderDrivers(host){
 host.innerHTML='<div class="studio-grid"><article class="studio-card wide"><h3>Driver and hardware subsystem map</h3><p>Distinguish working code from starter interfaces and roadmap areas.</p><div class="studio-subsystem-grid">'+SUBSYSTEMS.filter(s=>["Drivers","Display","Interrupts","Platform"].includes(s[1])).map(s=>'<article class="studio-subsystem"><div class="studio-device-brand"><h4>'+esc(s[0])+'</h4>'+tag(s[2])+'</div><p>'+esc(s[3])+'</p></article>').join("")+'</div></article><article class="studio-card wide"><h3>Generate driver interface starters</h3><p>Creates source interfaces in the current project. It does not make these drivers operational or access real hardware yet.</p><div class="studio-driver-list">'+[["pci","PCI device registry","Vendor/device ID registry interface."],["ps2","PS/2 keyboard","Scan-code parser scaffold; no IRQ routing."],["virtio-blk","Virtio block device","No device negotiation, DMA or disk I/O."],["virtio-net","Virtio network device","No packet I/O or network stack."],["dma","DMA mapping","Interface only; no cache-coherency implementation."],["acpi","ACPI table reader","No RSDP discovery or table parsing."]].map((x,i)=>'<label class="studio-driver-row"><input type="checkbox" data-studio-driver="'+x[0]+'" '+(i===0?"checked":"")+'><span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span></label>').join("")+'</div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="generate-drivers">Add selected starters</button></div></article><article class="studio-card wide"><h3>Official hardware references</h3><div class="studio-doc-links">'+DOCS.filter(x=>["Linux driver API","Virtio GPU","Linux VFS"].includes(x[0])).map(x=>'<a class="studio-doc-link" href="'+x[2]+'" target="_blank" rel="noopener noreferrer"><strong>'+x[0]+'</strong><small>'+x[1]+'</small></a>').join("")+'</div></article></div>';
}
function renderStorage(host){
 host.innerHTML='<div class="studio-grid"><article class="studio-card half"><h3>Storage architecture</h3><p>Select a starter layer. No filesystem or block driver is claimed as runtime-ready in the current kernel.</p><div class="studio-driver-list">'+[["none","No filesystem","Continue kernel bring-up without filesystem."],["vfs","VFS interface","Inode/file/mount operation contract."],["ramfs","RAMFS scaffold","In-memory directory and node starter."],["fat","FAT32 scaffold","Needs block I/O and FAT chain traversal."],["ext2","Ext2 scaffold","Needs block I/O, superblock and inode reader."]].map((x,i)=>'<label class="studio-driver-row"><input type="radio" name="studioStorage" value="'+x[0]+'" '+(i===0?"checked":"")+'><span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span></label>').join("")+'</div><div class="studio-actions"><button class="studio-btn primary" data-studio-action="generate-storage">Create storage starter</button></div></article><article class="studio-card half"><h3>Storage data flow</h3><div class="studio-pipeline" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="studio-pipeline-step"><b>01</b><strong>Block device</strong><small>Sector I/O, queues, completion.</small></div><div class="studio-pipeline-step"><b>02</b><strong>Filesystem</strong><small>On-disk metadata and directories.</small></div><div class="studio-pipeline-step"><b>03</b><strong>VFS</strong><small>Mount, inode, dentry, operations.</small></div><div class="studio-pipeline-step"><b>04</b><strong>Page cache</strong><small>Cache, writeback and consistency.</small></div></div><div class="studio-note">The boot ISO is not a general-purpose writable filesystem. A guest disk driver and filesystem implementation are separate kernel tasks.</div></article><article class="studio-card wide"><h3>Subsystem status</h3><div class="studio-subsystem-grid">'+SUBSYSTEMS.filter(s=>["Storage","Memory"].includes(s[1])).map(s=>'<article class="studio-subsystem"><div class="studio-device-brand"><h4>'+esc(s[0])+'</h4>'+tag(s[2])+'</div><p>'+esc(s[3])+'</p></article>').join("")+'</div></article></div>';
}
function renderToolbox(host){
 const categories=["all",...new Set(TOOLS.map(t=>t[0]))],filtered=TOOLS.filter(t=>(toolFilter==="all"||t[0]===toolFilter)&&(t[1]+" "+t[2]+" "+t[0]).toLowerCase().includes(toolQuery.toLowerCase()));
 host.innerHTML='<article class="studio-card wide"><h3>OS Developer Toolbox</h3><p>Curated catalogue of compilers, assemblers, linkers, emulators, debugging, testing, memory, driver and storage references. External tools are not installed or executed automatically.</p><div class="studio-catalog-tools"><input id="studioToolSearch" class="studio-search" type="search" placeholder="Search tools…" value="'+esc(toolQuery)+'"><label class="studio-filter">Category <select id="studioToolFilter">'+categories.map(c=>'<option value="'+esc(c)+'" '+(c===toolFilter?"selected":"")+'>'+(c==="all"?"All categories":esc(c))+'</option>').join("")+'</select></label><button class="studio-btn" data-studio-action="scan-tools">Scan host tools</button><span class="studio-results-count">'+filtered.length+' / '+TOOLS.length+' entries</span></div><div class="studio-tool-list">'+filtered.map(t=>{const state=toolReport&&toolReport[t[1]];return '<article class="studio-tool"><div class="studio-tool-head"><strong>'+esc(t[1])+'</strong><span class="studio-tool-state">'+(state?(state.available?"FOUND":"MISSING"):"REFERENCE")+'</span></div><small>'+esc(t[0])+' · '+esc(t[2])+'</small><a href="'+t[3]+'" target="_blank" rel="noopener noreferrer">Official documentation ↗</a></article>';}).join("")+'</div><div class="studio-note">Katalog saat ini memiliki '+TOOLS.length+' entri terkurasi. Ini bukan klaim 1.000 executable siap dipakai; scan hanya melaporkan program yang benar-benar terdeteksi pada PATH host.</div></article><article class="studio-card wide"><h3>Core OS development documents</h3><div class="studio-doc-links">'+DOCS.map(d=>'<a class="studio-doc-link" href="'+d[2]+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(d[0])+'</strong><small>'+esc(d[1])+'</small></a>').join("")+'</div></article>';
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
 try{const result=await API().scanDeveloperTools();toolReport=result&&result.developerTools?result.developerTools:result;notify("Host tool scan complete","Results are based on executables found through the paired Local Service.");}
 catch(e){notify("Tool scan unavailable",e.message||"Start and pair Kerno Local Service first.");}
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
 const action=e.target.closest("[data-studio-action]");if(!action)return;
 if(action.dataset.studioAction==="apply-target")applyTarget();
 if(action.dataset.studioAction==="apply-machine")applyMachine();
 if(action.dataset.studioAction==="apply-display")applyDisplay();
 if(action.dataset.studioAction==="apply-memory")applyMemory();
 if(action.dataset.studioAction==="generate-drivers")generateDrivers();
 if(action.dataset.studioAction==="generate-storage")generateStorage();
 if(action.dataset.studioAction==="scan-tools")scanTools();
}
function handleInput(e){if(e.target.id==="studioDeviceSearch"){deviceQuery=e.target.value;renderHardware($('[data-studio-panel=hardware]'));}if(e.target.id==="studioToolSearch"){toolQuery=e.target.value;renderToolbox($('[data-studio-panel=toolbox]'));}}
function handleChange(e){if(e.target.id==="studioDeviceFilter"){deviceFilter=e.target.value;renderHardware($('[data-studio-panel=hardware]'));}if(e.target.id==="studioToolFilter"){toolFilter=e.target.value;renderToolbox($('[data-studio-panel=toolbox]'));}}
function render(){renderShell();try{selectedDevice=selectedDevice||localStorage.getItem("kerno-studio-device-profile")||"";}catch(_){}renderActive();}
function setTitleRename(){
 const el=$("#activeProjectName");if(!el||el.dataset.studioRename==="1")return;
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