/* Expanded Kerno Tools reference pack.
 * Local learning cards are curated summaries, not substitutes for architecture manuals.
 */
(() => {
  "use strict";
  const additions = [];
  function addPack(prefix, category, kind, source, records) {
    for (const row of records) {
      const [slug,title,summaryId,summaryEn,tags] = row;
      const id = prefix + "-" + slug;
      const filename = kind === "guide"
        ? "docs/learning/" + id + ".md"
        : "docs/references/" + category + "/" + id + ".md";
      const contentId = "# " + title + "\n\n## Ringkasan\n" + summaryId +
        "\n\n## Yang perlu diperiksa\n" +
        "- Cocokkan arsitektur, mode CPU, ukuran operand, dan ABI.\n" +
        "- Periksa privilege, fitur CPU, efek register/flag, dan kemungkinan exception.\n" +
        "- Verifikasi detail implementasi dengan manual resmi sebelum digunakan pada kernel.\n";
      const contentEn = "# " + title + "\n\n## Summary\n" + summaryEn +
        "\n\n## Checks\n" +
        "- Confirm architecture, CPU mode, operand width and ABI.\n" +
        "- Check privilege requirements, CPU features, register/flag effects and possible exceptions.\n" +
        "- Verify implementation details against the official manual before kernel use.\n";
      additions.push({
        id, title, titleId:title, category, kind, filename, source,
        summary:summaryId, summaryId, summaryEn, tags,
        content:contentId, contentId, contentEn
      });
    }
  }

  addPack("x86", "assembly", "reference", "Intel / AMD x86-64 manuals", [
    ["mov","MOV — data movement","Menyalin nilai antara register, memori, atau immediate dengan aturan ukuran operand.","Copies values between registers, memory and immediates under operand-size rules.",["x86-64","data movement"]],
    ["lea","LEA — address calculation","Menghitung alamat efektif tanpa membaca isi memori pada alamat tersebut.","Computes an effective address without reading memory at that address.",["x86-64","addressing"]],
    ["movzx","MOVZX — zero extension","Memperluas operand kecil ke register lebih besar dengan mengisi bit atas menggunakan nol.","Zero-extends a smaller source operand into a wider destination.",["x86-64","integer"]],
    ["movsx","MOVSX — sign extension","Memperluas integer bertanda dengan menyalin bit tanda ke bagian atas operand tujuan.","Sign-extends a smaller signed integer into a wider destination.",["x86-64","integer"]],
    ["movsxd","MOVSXD — 32 to 64 bit","Memperluas nilai 32-bit bertanda menjadi 64-bit; sering muncul pada kode x86-64.","Sign-extends a 32-bit value to 64 bits; common in x86-64 code.",["x86-64","integer"]],
    ["xchg","XCHG — exchange","Menukar isi dua operand; bentuk tertentu yang melibatkan memori memiliki sifat atomik.","Exchanges two operands; memory forms have defined atomic behavior.",["x86-64","atomic"]],
    ["bswap","BSWAP — byte order","Membalik urutan byte pada register 32-bit atau 64-bit untuk konversi endian.","Reverses byte order in a 32-bit or 64-bit register for endian conversion.",["x86-64","endian"]],
    ["add","ADD — integer addition","Menjumlahkan operand dan memperbarui flag aritmetika sesuai hasil operasi.","Adds operands and updates arithmetic flags according to the result.",["x86-64","arithmetic"]],
    ["adc","ADC — add with carry","Menambahkan operand bersama carry flag; berguna untuk aritmetika multiword.","Adds operands plus the carry flag, useful for multiword arithmetic.",["x86-64","arithmetic"]],
    ["sub","SUB — integer subtraction","Mengurangi operand sumber dari tujuan dan memperbarui flag aritmetika.","Subtracts the source from the destination and updates arithmetic flags.",["x86-64","arithmetic"]],
    ["sbb","SBB — subtract with borrow","Mengurangkan operand serta borrow yang direpresentasikan oleh carry flag.","Subtracts an operand and the borrow represented by the carry flag.",["x86-64","arithmetic"]],
    ["inc","INC — increment","Menambah operand satu; instruksi ini tidak memperbarui carry flag.","Increments an operand by one; it does not update CF.",["x86-64","arithmetic"]],
    ["dec","DEC — decrement","Mengurangi operand satu; instruksi ini tidak memperbarui carry flag.","Decrements an operand by one; it does not update CF.",["x86-64","arithmetic"]],
    ["neg","NEG — two's complement","Membentuk negasi aritmetika dengan operasi komplemen dua.","Forms arithmetic negation using two's-complement operation.",["x86-64","arithmetic"]],
    ["imul","IMUL — signed multiply","Perkalian bertanda; bentuk operand menentukan apakah hasil penuh atau terpotong.","Performs signed multiplication; the form determines full or truncated results.",["x86-64","arithmetic"]],
    ["mul","MUL — unsigned multiply","Perkalian tak bertanda dengan pasangan register implisit untuk menampung hasil.","Performs unsigned multiplication using implicit registers for the result.",["x86-64","arithmetic"]],
    ["div","DIV — unsigned divide","Pembagian tak bertanda dengan pembilang berada pada pasangan register implisit.","Performs unsigned division using an implicit register-pair dividend.",["x86-64","arithmetic"]],
    ["idiv","IDIV — signed divide","Pembagian bertanda; perhatikan sign extension pembilang dan kemungkinan divide error.","Performs signed division; prepare the dividend and account for divide errors.",["x86-64","arithmetic"]],
    ["cmp","CMP — compare","Menguji selisih dua operand melalui flag tanpa menyimpan hasil pengurangan.","Compares operands by setting flags as if subtracting, without storing the result.",["x86-64","flags"]],
    ["test","TEST — bit test","Melakukan AND logis untuk mengatur flag tanpa menyimpan hasil AND.","Performs a logical AND to set flags without storing the result.",["x86-64","flags"]],
    ["and","AND — bitwise AND","Mempertahankan bit yang aktif pada kedua operand; sering dipakai sebagai mask.","Keeps bits set in both operands and is commonly used as a mask.",["x86-64","bitwise"]],
    ["or","OR — bitwise OR","Mengaktifkan bit yang aktif pada salah satu operand.","Sets bits that are set in either operand.",["x86-64","bitwise"]],
    ["xor","XOR — exclusive OR","Mengaktifkan bit yang berbeda; XOR register dengan dirinya menghasilkan nol.","Sets differing bits; XORing a register with itself produces zero.",["x86-64","bitwise"]],
    ["not","NOT — bitwise complement","Membalik setiap bit operand dan tidak mengubah flag aritmetika.","Inverts every operand bit and does not modify arithmetic flags.",["x86-64","bitwise"]],
    ["shl","SHL / SAL — shift left","Menggeser bit ke kiri; bit kosong diisi nol dan bit yang keluar memengaruhi carry.","Shifts bits left; vacated bits are zero-filled and the shifted-out bit affects carry.",["x86-64","shift"]],
    ["shr","SHR — logical shift right","Menggeser bit ke kanan secara logis dan mengisi bit tinggi dengan nol.","Shifts bits right logically and zero-fills high bits.",["x86-64","shift"]],
    ["sar","SAR — arithmetic shift right","Menggeser ke kanan sambil mempertahankan bit tanda pada nilai bertanda.","Shifts right while preserving the sign bit for signed values.",["x86-64","shift"]],
    ["rol","ROL — rotate left","Memutar bit ke kiri sehingga bit yang keluar masuk kembali dari sisi lain.","Rotates bits left so shifted-out bits wrap around.",["x86-64","rotate"]],
    ["ror","ROR — rotate right","Memutar bit ke kanan sehingga bit yang keluar masuk kembali dari sisi lain.","Rotates bits right so shifted-out bits wrap around.",["x86-64","rotate"]],
    ["push","PUSH — stack write","Menurunkan stack pointer dan menulis operand ke stack sesuai mode operasi.","Adjusts the stack pointer and writes an operand to the stack.",["x86-64","stack"]],
    ["pop","POP — stack read","Membaca nilai dari stack ke tujuan dan memperbarui stack pointer.","Reads a value from the stack and updates the stack pointer.",["x86-64","stack"]],
    ["call","CALL — procedure call","Menyimpan alamat kembali lalu mentransfer kontrol ke target fungsi.","Saves a return address and transfers control to a procedure target.",["x86-64","control flow"]],
    ["ret","RET — return","Mengambil alamat kembali dari stack; caller dan callee harus mengikuti calling convention.","Pops a return address; caller and callee must follow the calling convention.",["x86-64","control flow"]],
    ["jmp","JMP — unconditional branch","Memindahkan instruction pointer ke target tanpa menguji kondisi flag.","Transfers instruction flow to a target without testing flags.",["x86-64","control flow"]],
    ["jcc","Jcc — conditional branch","Keluarga jump bersyarat yang memeriksa flag seperti ZF, CF, SF, dan OF.","Conditional branches test flags such as ZF, CF, SF and OF.",["x86-64","control flow"]],
    ["cmovcc","CMOVcc — conditional move","Memperbarui operand tujuan hanya jika kondisi berdasarkan flag terpenuhi.","Updates the destination only when a flag-based condition is true.",["x86-64","conditional"]],
    ["setcc","SETcc — condition to byte","Menulis 0 atau 1 ke operand byte berdasarkan kondisi flag.","Writes zero or one to a byte operand according to a flag condition.",["x86-64","conditional"]],
    ["loop","LOOP — counter branch","Mengurangi counter dan melakukan branch selama counter belum nol.","Decrements the counter and branches while it is nonzero.",["x86-64","control flow"]],
    ["cpuid","CPUID — processor identification","Mengambil informasi vendor, fitur, dan kemampuan CPU melalui leaf/subleaf.","Queries processor vendor, feature and capability information through leaves/subleaves.",["x86-64","cpu features"]],
    ["rdtsc","RDTSC — timestamp counter","Membaca timestamp counter ke EDX:EAX; pahami ordering dan virtualisasi sebelum mengukur waktu.","Reads the timestamp counter into EDX:EAX; understand ordering and virtualization before timing.",["x86-64","timing"]],
    ["rdtscp","RDTSCP — ordered timestamp read","Membaca timestamp counter serta TSC_AUX dengan aturan ordering khusus.","Reads the timestamp counter and TSC_AUX with defined ordering behavior.",["x86-64","timing"]],
    ["pause","PAUSE — spin-wait hint","Memberi hint pada CPU di dalam spin loop agar menunggu lebih efisien.","Provides a processor hint inside spin-wait loops for more efficient waiting.",["x86-64","synchronization"]],
    ["mfence","MFENCE — full memory fence","Mengatur urutan operasi load/store terkait menurut model memori x86.","Orders relevant loads and stores according to the x86 memory model.",["x86-64","memory ordering"]],
    ["lfence","LFENCE — load fence","Mengatur ordering load; semantik tambahan bergantung pada arsitektur dan implementasi.","Orders loads; additional semantics depend on architecture and implementation.",["x86-64","memory ordering"]],
    ["sfence","SFENCE — store fence","Mengatur urutan operasi store sesuai aturan memory ordering x86.","Orders stores according to x86 memory-ordering rules.",["x86-64","memory ordering"]],
    ["lock-prefix","LOCK — atomic prefix","Meminta operasi read-modify-write tertentu berjalan atomik terhadap prosesor lain.","Requests atomic execution for supported read-modify-write instructions.",["x86-64","atomic"]],
    ["cmpxchg","CMPXCHG — compare exchange","Membandingkan accumulator dengan tujuan dan dapat menulis nilai baru secara atomik dengan LOCK.","Compares the accumulator with a destination and can update it atomically with LOCK.",["x86-64","atomic"]],
    ["xadd","XADD — exchange and add","Menambahkan sumber ke tujuan dan menyimpan nilai lama tujuan pada sumber.","Adds the source to the destination and returns the old destination in the source.",["x86-64","atomic"]],
    ["cld","CLD — clear direction flag","Membersihkan direction flag sehingga operasi string bergerak ke alamat meningkat.","Clears DF so string operations advance toward increasing addresses.",["x86-64","string operations"]],
    ["std","STD — set direction flag","Mengaktifkan direction flag agar operasi string bergerak ke alamat menurun; pulihkan dengan CLD.","Sets DF so string operations move toward decreasing addresses; restore with CLD.",["x86-64","string operations"]],
    ["rep-movsb","REP MOVSB — copy bytes","Mengulang penyalinan byte dari RSI ke RDI menggunakan RCX sebagai penghitung sesuai DF.","Repeats byte copies from RSI to RDI using RCX as a count, respecting DF.",["x86-64","string operations"]],
    ["hlt","HLT — halt processor","Menghentikan eksekusi sampai event yang diizinkan membangunkan CPU; privileged pada mode proteksi.","Halts execution until an enabled event wakes the CPU; privileged in protected mode.",["x86-64","privileged"]],
    ["cli","CLI — clear interrupt flag","Membersihkan IF untuk menonaktifkan interrupt maskable pada konteks yang diizinkan; privileged.","Clears IF to disable maskable interrupts where permitted; privileged.",["x86-64","privileged"]],
    ["sti","STI — set interrupt flag","Mengaktifkan interrupt maskable; pahami interrupt shadow dan urutan state kritis.","Enables maskable interrupts; understand interrupt shadow and critical-state ordering.",["x86-64","privileged"]],
    ["iretq","IRETQ — interrupt return","Memulihkan konteks eksekusi dari frame interrupt/exception sesuai privilege transition.","Restores execution context from an interrupt/exception frame, including privilege transitions.",["x86-64","interrupts"]],
    ["lgdt","LGDT — load GDT","Memuat alamat dan limit Global Descriptor Table ke GDTR.","Loads the Global Descriptor Table address and limit into GDTR.",["x86-64","segmentation"]],
    ["lidt","LIDT — load IDT","Memuat alamat dan limit Interrupt Descriptor Table ke IDTR.","Loads the Interrupt Descriptor Table address and limit into IDTR.",["x86-64","interrupts"]],
    ["mov-cr","MOV CRx — control registers","Mengakses register kontrol seperti CR0, CR2, CR3, dan CR4 dari konteks privileged.","Accesses control registers such as CR0, CR2, CR3 and CR4 from privileged context.",["x86-64","privileged"]],
    ["invlpg","INVLPG — invalidate TLB","Menginvalidasi translasi TLB untuk alamat linear tertentu dan memerlukan privilege yang sesuai.","Invalidates a TLB translation for a linear address and requires the proper privilege.",["x86-64","paging"]],
    ["syscall","SYSCALL — enter system service","Memindahkan eksekusi ke entry point kernel berdasarkan MSR yang dikonfigurasi dan ABI syscall.","Transfers execution to a kernel entry point configured through MSRs and the syscall ABI.",["x86-64","system call"]],
    ["sysret","SYSRET — return from system service","Mengembalikan eksekusi dari jalur SYSCALL ke konteks user sesuai aturan privilege dan MSR.","Returns from a SYSCALL path to user context under privilege and MSR rules.",["x86-64","system call"]],
    ["swapgs","SWAPGS — exchange GS base","Menukar GS base dengan KernelGSBase pada transisi tertentu; hanya untuk jalur kernel yang dirancang benar.","Swaps GS base with KernelGSBase during specific transitions; use only in a correctly designed kernel path.",["x86-64","privileged"]],
    ["rdmsr","RDMSR — read MSR","Membaca MSR yang diizinkan ke EDX:EAX; index dan akses harus mengikuti manual CPU.","Reads an allowed MSR into EDX:EAX; index and access must follow the processor manual.",["x86-64","privileged"]],
    ["wrmsr","WRMSR — write MSR","Menulis nilai ke MSR; nilai yang salah dapat mengubah konfigurasi CPU secara tidak diinginkan.","Writes an MSR value; invalid values can change CPU configuration unexpectedly.",["x86-64","privileged"]]
  ]);

  addPack("a64", "assembly", "reference", "Arm Architecture Reference Manual", [
    ["mov","A64 MOV — register move","Memindahkan nilai antar register atau menjadi alias assembler dari instruksi data-processing.","Moves values between registers or assembles to a data-processing instruction alias.",["AArch64","data movement"]],
    ["movz","A64 MOVZ — move wide with zero","Menempatkan immediate 16-bit pada posisi tertentu dan mengisi bagian lain dengan nol.","Places a 16-bit immediate in a selected position and zeroes the remaining bits.",["AArch64","immediate"]],
    ["movk","A64 MOVK — move wide keep","Mengganti satu potongan 16-bit dalam register tanpa mengubah potongan lainnya.","Replaces one 16-bit portion of a register while preserving the other portions.",["AArch64","immediate"]],
    ["add","A64 ADD — integer addition","Menjumlahkan operand register atau immediate; varian ADDS memperbarui NZCV flags.","Adds register or immediate operands; ADDS also updates NZCV flags.",["AArch64","arithmetic"]],
    ["subs","A64 SUBS — subtract and flags","Mengurangkan operand dan memperbarui NZCV; CMP merupakan alias dari bentuk tertentu.","Subtracts operands and updates NZCV; CMP is an alias of selected forms.",["AArch64","arithmetic"]],
    ["and","A64 AND — bitwise AND","Melakukan operasi AND bitwise; ANDS juga memperbarui flag kondisi.","Computes bitwise AND; ANDS also updates condition flags.",["AArch64","bitwise"]],
    ["orr","A64 ORR — bitwise OR","Menghasilkan operasi OR bitwise pada bentuk register atau immediate yang valid.","Computes bitwise OR for supported register or immediate forms.",["AArch64","bitwise"]],
    ["eor","A64 EOR — exclusive OR","Menghasilkan XOR untuk operasi mask dan manipulasi bit.","Computes XOR for masking and bit manipulation.",["AArch64","bitwise"]],
    ["ldr","A64 LDR — load register","Memuat data dari memori ke register dengan mode addressing yang didukung.","Loads data from memory into a register using supported addressing modes.",["AArch64","memory"]],
    ["str","A64 STR — store register","Menyimpan nilai register ke memori sesuai ukuran akses dan alignment yang diizinkan.","Stores a register value to memory according to access size and alignment rules.",["AArch64","memory"]],
    ["ldp","A64 LDP — load pair","Memuat dua register dari pasangan alamat memori dalam satu instruksi.","Loads a pair of registers from memory in one instruction.",["AArch64","memory"]],
    ["stp","A64 STP — store pair","Menyimpan dua register ke memori; sering muncul pada prolog/epilog fungsi.","Stores a pair of registers to memory and often appears in function prologues/epilogues.",["AArch64","memory"]],
    ["adr","A64 ADR — PC-relative address","Membentuk alamat relatif terhadap PC dalam jangkauan instruksi ADR.","Forms a PC-relative address within the ADR instruction range.",["AArch64","addressing"]],
    ["adrp","A64 ADRP — page-relative address","Membentuk alamat halaman 4 KiB relatif terhadap PC untuk akses simbol jarak jauh.","Forms a PC-relative 4 KiB page address for distant symbol references.",["AArch64","addressing"]],
    ["b","A64 B — branch","Melakukan branch tanpa syarat ke target relatif PC.","Branches unconditionally to a PC-relative target.",["AArch64","control flow"]],
    ["b-cond","A64 B.cond — conditional branch","Melakukan branch berdasarkan kondisi NZCV seperti EQ, NE, LT, atau GE.","Branches according to NZCV conditions such as EQ, NE, LT or GE.",["AArch64","control flow"]],
    ["bl","A64 BL — branch with link","Memanggil target relatif dan menyimpan alamat kembali pada X30/LR.","Calls a relative target and stores the return address in X30/LR.",["AArch64","control flow"]],
    ["br","A64 BR — branch to register","Melakukan branch ke alamat yang disimpan dalam register.","Branches to an address held in a register.",["AArch64","control flow"]],
    ["ret","A64 RET — return","Mengembalikan kontrol menggunakan register alamat kembali, biasanya X30.","Returns control using a return-address register, commonly X30.",["AArch64","control flow"]],
    ["cbz","A64 CBZ — branch if zero","Melakukan branch jika register bernilai nol tanpa CMP terpisah.","Branches when a register is zero without a separate CMP.",["AArch64","conditional"]],
    ["svc","A64 SVC — supervisor call","Menghasilkan synchronous exception untuk meminta layanan dari level exception lebih tinggi.","Generates a synchronous exception to request service from a higher exception level.",["AArch64","exceptions"]],
    ["wfi","A64 WFI — wait for interrupt","Memberi hint agar PE menunggu interrupt atau event sesuai kontrol sistem.","Hints that the PE may wait for an interrupt or event under system controls.",["AArch64","power"]],
    ["mrs","A64 MRS — read system register","Membaca system register yang aksesnya diizinkan ke register tujuan.","Reads an accessible system register into a general-purpose register.",["AArch64","system registers"]],
    ["msr","A64 MSR — write system register","Menulis system register dengan pembatasan exception level dan aturan arsitektur.","Writes a system register subject to exception-level and architectural restrictions.",["AArch64","system registers"]],
    ["dmb","A64 DMB — data memory barrier","Mengatur urutan observasi akses memori antar observer sesuai domain dan tipe akses.","Orders observation of memory accesses between observers by domain and access type.",["AArch64","memory ordering"]],
    ["dsb","A64 DSB — data synchronization barrier","Menunggu penyelesaian akses memori yang relevan sebelum instruksi berikutnya berjalan.","Waits for relevant memory accesses to complete before subsequent instructions proceed.",["AArch64","memory ordering"]],
    ["isb","A64 ISB — instruction synchronization barrier","Menyinkronkan aliran instruksi setelah perubahan state sistem tertentu.","Synchronizes the instruction stream after selected system-state changes.",["AArch64","memory ordering"]]
  ]);

  addPack("riscv", "assembly", "reference", "RISC-V Unprivileged / Privileged ISA", [
    ["add","RISC-V ADD — register addition","Menjumlahkan dua register dan menyimpan hasil ke register tujuan.","Adds two registers and writes the result to a destination register.",["RISC-V","arithmetic"]],
    ["addi","RISC-V ADDI — immediate addition","Menambahkan immediate bertanda ke register sumber.","Adds a sign-extended immediate to a source register.",["RISC-V","arithmetic"]],
    ["sub","RISC-V SUB — subtraction","Mengurangkan register kedua dari register pertama.","Subtracts the second register from the first.",["RISC-V","arithmetic"]],
    ["and","RISC-V AND — bitwise AND","Melakukan operasi AND bitwise antara dua register.","Performs bitwise AND between two registers.",["RISC-V","bitwise"]],
    ["or","RISC-V OR — bitwise OR","Melakukan operasi OR bitwise antara dua register.","Performs bitwise OR between two registers.",["RISC-V","bitwise"]],
    ["xor","RISC-V XOR — exclusive OR","Melakukan operasi XOR bitwise antara dua register.","Performs bitwise XOR between two registers.",["RISC-V","bitwise"]],
    ["slli","RISC-V SLLI — shift left","Menggeser bit ke kiri dengan jumlah shift immediate dan mengisi bit rendah nol.","Shifts bits left by an immediate amount and zero-fills low bits.",["RISC-V","shift"]],
    ["srli","RISC-V SRLI — logical shift right","Menggeser bit ke kanan secara logis dan mengisi bit tinggi nol.","Performs logical right shift and zero-fills high bits.",["RISC-V","shift"]],
    ["srai","RISC-V SRAI — arithmetic shift right","Menggeser bit ke kanan dengan mempertahankan bit tanda.","Performs arithmetic right shift while preserving the sign bit.",["RISC-V","shift"]],
    ["lw","RISC-V LW — load word","Memuat word 32-bit dari alamat memori dengan aturan sign extension ISA.","Loads a 32-bit word from memory with ISA-defined sign extension.",["RISC-V","memory"]],
    ["sw","RISC-V SW — store word","Menyimpan 32-bit terendah dari register ke alamat memori.","Stores the low 32 bits of a register to memory.",["RISC-V","memory"]],
    ["ld","RISC-V LD — load doubleword","Memuat doubleword 64-bit pada target RV64.","Loads a 64-bit doubleword on RV64 targets.",["RISC-V","memory"]],
    ["sd","RISC-V SD — store doubleword","Menyimpan doubleword 64-bit pada target RV64.","Stores a 64-bit doubleword on RV64 targets.",["RISC-V","memory"]],
    ["beq","RISC-V BEQ — branch if equal","Melakukan branch jika dua register sama.","Branches when two registers are equal.",["RISC-V","control flow"]],
    ["bne","RISC-V BNE — branch if not equal","Melakukan branch jika dua register berbeda.","Branches when two registers are not equal.",["RISC-V","control flow"]],
    ["blt","RISC-V BLT — branch less than","Melakukan branch berdasarkan perbandingan signed less-than.","Branches on a signed less-than comparison.",["RISC-V","control flow"]],
    ["bge","RISC-V BGE — branch greater or equal","Melakukan branch berdasarkan perbandingan signed greater-than-or-equal.","Branches on a signed greater-than-or-equal comparison.",["RISC-V","control flow"]],
    ["jal","RISC-V JAL — jump and link","Melakukan jump PC-relative dan menulis alamat kembali ke register tujuan.","Performs a PC-relative jump and writes a return address to the destination register.",["RISC-V","control flow"]],
    ["jalr","RISC-V JALR — indirect jump and link","Melakukan jump melalui alamat register dan menyimpan alamat kembali.","Performs an indirect jump through a register and saves the return address.",["RISC-V","control flow"]],
    ["lui","RISC-V LUI — load upper immediate","Memuat immediate ke bagian atas register untuk konstruksi konstanta.","Places an immediate in the upper part of a register for constant construction.",["RISC-V","immediate"]],
    ["auipc","RISC-V AUIPC — PC-relative upper immediate","Membentuk nilai relatif terhadap PC untuk akses simbol.","Forms a PC-relative value for symbol access.",["RISC-V","addressing"]],
    ["csrrw","RISC-V CSRRW — CSR read/write","Menukar nilai register umum dengan CSR; akses bergantung pada privilege dan implementasi.","Exchanges a general register with a CSR; access depends on privilege and implementation.",["RISC-V","privileged"]],
    ["csrrs","RISC-V CSRRS — CSR read/set","Membaca CSR sambil mengatur bit jika operasi tulis diizinkan.","Reads a CSR and sets selected bits when writes are permitted.",["RISC-V","privileged"]],
    ["ecall","RISC-V ECALL — environment call","Menghasilkan exception untuk meminta layanan dari execution environment.","Raises an exception to request service from the execution environment.",["RISC-V","exceptions"]],
    ["ebreak","RISC-V EBREAK — breakpoint","Menghasilkan breakpoint exception atau berinteraksi dengan fasilitas debug.","Raises a breakpoint exception or interacts with debug facilities.",["RISC-V","debug"]],
    ["mret","RISC-V MRET — machine return","Mengembalikan eksekusi dari trap machine-mode dan memulihkan privilege dari status register.","Returns from a machine-mode trap and restores privilege from status registers.",["RISC-V","privileged"]],
    ["wfi","RISC-V WFI — wait for interrupt","Memberi hint untuk menunggu interrupt; implementasi dan kontrol privilege memengaruhi perilaku.","Hints that execution may wait for an interrupt; implementation and privilege controls affect behavior.",["RISC-V","power"]]
  ]);

  addPack("cpu", "cpu", "reference", "Processor architecture references", [
    ["gpr-x86","x86-64 general-purpose registers","RAX–R15 menyimpan data umum; ukuran parsial seperti EAX dan AX memiliki aturan zero-extension tertentu.","RAX–R15 hold general data; partial forms such as EAX and AX have defined extension behavior.",["x86-64","registers"]],
    ["rip","RIP — instruction pointer","RIP menunjuk lokasi instruksi berikutnya dan menjadi basis addressing relatif.","RIP identifies the next instruction and serves as a base for relative addressing.",["x86-64","registers"]],
    ["rflags","RFLAGS — processor flags","RFLAGS menyimpan status dan kontrol CPU seperti CF, ZF, SF, OF, IF, dan DF.","RFLAGS stores processor status/control such as CF, ZF, SF, OF, IF and DF.",["x86-64","flags"]],
    ["rsp","RSP — stack pointer","RSP menunjuk puncak stack aktif; alignment dan calling convention harus konsisten.","RSP points to the active stack top; alignment and calling conventions must remain consistent.",["x86-64","stack"]],
    ["rbp","RBP — frame pointer","RBP sering dipakai sebagai frame pointer, tetapi compiler juga dapat memakainya sebagai register umum.","RBP is often a frame pointer, but compilers may also use it as a general register.",["x86-64","stack"]],
    ["segment-registers","Segment registers","CS, DS, ES, SS, FS, dan GS memiliki peran berbeda; di long mode sebagian besar base segmentation diabaikan kecuali FS/GS.","CS, DS, ES, SS, FS and GS have distinct roles; long mode largely ignores base segmentation except FS/GS.",["x86-64","segmentation"]],
    ["cr0","CR0 — control register 0","CR0 mengontrol fitur mode CPU seperti protected mode, paging enable, dan write-protect.","CR0 controls CPU mode features such as protected mode, paging enable and write-protect.",["x86-64","control registers"]],
    ["cr2","CR2 — page fault address","CR2 menyimpan alamat linear yang menyebabkan page fault terakhir pada x86.","CR2 stores the linear address associated with the latest x86 page fault.",["x86-64","control registers"]],
    ["cr3","CR3 — page-table root","CR3 menunjuk struktur root page table aktif; PCID dan paging mode memengaruhi interpretasinya.","CR3 points to the active page-table root; PCID and paging mode affect interpretation.",["x86-64","paging"]],
    ["cr4","CR4 — feature control","CR4 mengaktifkan fitur seperti PAE, PGE, SMEP, SMAP, dan OSXSAVE jika didukung.","CR4 enables features such as PAE, PGE, SMEP, SMAP and OSXSAVE when supported.",["x86-64","control registers"]],
    ["dr0-dr7","DR0–DR7 — debug registers","Register debug mengatur breakpoint hardware dan status debug sesuai model debug CPU.","Debug registers configure hardware breakpoints and debug status under the processor debug model.",["x86-64","debug"]],
    ["efer","EFER MSR","Extended Feature Enable Register mengontrol fitur seperti NX enable dan long-mode enable.","The Extended Feature Enable Register controls features such as NX and long-mode enable.",["x86-64","msr"]],
    ["apic-base","IA32_APIC_BASE MSR","MSR ini mengontrol base address dan enable state Local APIC pada platform x86 yang mendukungnya.","This MSR controls the Local APIC base address and enable state on supported x86 platforms.",["x86-64","apic"]],
    ["tss","Task State Segment","TSS x86-64 terutama menyediakan stack pointer privilege-level dan interrupt stack table.","The x86-64 TSS primarily provides privilege-level stack pointers and an interrupt stack table.",["x86-64","segmentation"]],
    ["a64-x-registers","AArch64 X0–X30","X0–X30 adalah register umum 64-bit; W0–W30 mengakses bagian 32-bit dan men-zero-extend X register.","X0–X30 are 64-bit general-purpose registers; W0–W30 access their 32-bit forms and zero-extend X registers.",["AArch64","registers"]],
    ["a64-sp-pc","AArch64 SP and PC","SP adalah stack pointer dengan aturan alignment, sedangkan PC digunakan implisit pada branch dan addressing.","SP is the stack pointer with alignment rules; PC is used implicitly by branches and addressing.",["AArch64","registers"]],
    ["riscv-x-registers","RISC-V x0–x31","x0 selalu bernilai nol; ABI memberi alias seperti ra, sp, gp, tp, dan a0–a7.","x0 is hardwired to zero; the ABI provides aliases such as ra, sp, gp, tp and a0–a7.",["RISC-V","registers"]],
    ["riscv-csr","RISC-V Control and Status Registers","CSR mengontrol privilege, interrupt, exception, counter dan fitur implementasi sesuai spesifikasi privileged.","CSRs control privilege, interrupts, exceptions, counters and implementation features under the privileged specification.",["RISC-V","CSR"]]
  ]);

  addPack("hw", "hardware", "reference", "Platform and device architecture notes", [
    ["uart-16550","UART 16550","UART menyediakan serial asynchronous; periksa base I/O/MMIO, clock divisor, FIFO, dan register status.","A UART provides asynchronous serial; check I/O/MMIO base, clock divisor, FIFO and status registers.",["serial","device"]],
    ["pic-8259","8259 PIC","PIC lama menggunakan IRQ line dan remapping vector; banyak sistem modern memakai APIC.","The legacy PIC uses IRQ lines and vector remapping; modern systems commonly use APIC.",["interrupts","legacy"]],
    ["local-apic","Local APIC","Local APIC menangani interrupt lokal per CPU termasuk timer dan inter-processor interrupt.","The Local APIC handles per-CPU interrupts including timers and inter-processor interrupts.",["interrupts","APIC"]],
    ["io-apic","I/O APIC","I/O APIC merutekan interrupt eksternal ke Local APIC melalui redirection table.","The I/O APIC routes external interrupts to Local APICs through its redirection table.",["interrupts","APIC"]],
    ["pit-8254","8254 Programmable Interval Timer","PIT adalah timer legacy dengan kanal dan mode counter; masih relevan untuk kompatibilitas awal.","The PIT is a legacy timer with channels and counter modes, still relevant for early compatibility.",["timer","legacy"]],
    ["hpet","High Precision Event Timer","HPET adalah timer platform dengan comparator dan memory-mapped registers; ketersediaannya bergantung platform.","HPET is a platform timer with comparators and memory-mapped registers; availability depends on the platform.",["timer","MMIO"]],
    ["acpi-madt","ACPI MADT","MADT menjelaskan controller interrupt dan CPU interface yang ditemukan firmware untuk OS.","The MADT describes interrupt controllers and CPU interfaces exposed by firmware to the OS.",["ACPI","firmware"]],
    ["acpi-fadt","ACPI FADT","FADT memuat informasi fixed ACPI hardware dan entry point tabel lain; parse revision dan length secara defensif.","The FADT describes fixed ACPI hardware and other table entry points; parse revisions and lengths defensively.",["ACPI","firmware"]],
    ["pci-config","PCI configuration space","PCI configuration space menyimpan vendor/device ID, class code, command/status dan konfigurasi perangkat.","PCI configuration space stores vendor/device IDs, class codes, command/status and device configuration.",["PCI","enumeration"]],
    ["pci-bar","PCI Base Address Register","BAR mengiklankan resource berupa memory region atau I/O port; ukur dan alokasikan sesuai aturan PCI.","BARs advertise resources as memory regions or I/O ports; size and allocate them under PCI rules.",["PCI","memory map"]],
    ["mmio-pio","MMIO vs Port I/O","MMIO memakai address space memori, sedangkan PIO memakai ruang port terpisah pada x86.","MMIO uses memory address space while x86 PIO uses a separate port space.",["hardware","memory"]],
    ["dma","Direct Memory Access","DMA memungkinkan perangkat memindahkan data tanpa CPU menyalin setiap byte; ownership dan cache sync harus benar.","DMA lets devices transfer data without per-byte CPU copying; ownership and cache synchronization must be correct.",["hardware","memory"]],
    ["iommu","IOMMU","IOMMU menerjemahkan dan membatasi akses DMA perangkat ke memori host.","An IOMMU translates and restricts device DMA access to host memory.",["hardware","memory protection"]],
    ["ahci","AHCI SATA controller","AHCI mendefinisikan antarmuka host controller SATA dan struktur command list/FIS.","AHCI defines a SATA host-controller interface and command-list/FIS structures.",["storage","SATA"]],
    ["nvme","NVMe controller","NVMe memakai submission/completion queue di atas PCIe; driver menangani queue dan doorbell.","NVMe uses submission/completion queues over PCIe; drivers manage queues and doorbells.",["storage","PCIe"]],
    ["xhci","xHCI USB controller","xHCI adalah antarmuka host controller USB modern dengan transfer ring dan event ring.","xHCI is a modern USB host-controller interface with transfer and event rings.",["USB","controller"]],
    ["ps2-controller","PS/2 controller","Antarmuka legacy keyboard/mouse; inisialisasi dan status controller bergantung chipset.","A legacy keyboard/mouse interface; initialization and controller status vary by chipset.",["input","legacy"]],
    ["vga-text","VGA text mode memory","VGA text buffer adalah teknik legacy; dukungan firmware/emulator berbeda dari framebuffer modern.","The VGA text buffer is a legacy technique; firmware/emulator support differs from modern framebuffers.",["display","legacy"]],
    ["framebuffer","Linear framebuffer","Framebuffer menyediakan pixel buffer dengan pitch, format pixel, dan dimensi dari boot protocol.","A framebuffer exposes pixel storage with pitch, pixel format and dimensions from the boot protocol.",["display","graphics"]],
    ["e820-map","BIOS E820 memory map","E820 menyajikan peta region memori firmware; cek panjang entry, tipe region dan overlap.","E820 exposes a firmware memory map; check entry lengths, region types and overlaps.",["memory map","BIOS"]]
  ]);

  addPack("boot", "boot", "reference", "Firmware and boot protocol notes", [
    ["bios-post","BIOS POST and handoff","Firmware legacy melakukan inisialisasi dasar lalu menjalankan boot path; detail bergantung firmware dan media.","Legacy firmware performs basic initialization and follows a boot path; details depend on firmware and media.",["BIOS","startup"]],
    ["mbr","Master Boot Record","MBR menyimpan boot code dan partisi legacy pada sektor awal; ukuran dan formatnya terbatas.","MBR stores legacy boot code and partition metadata in the first sector; it has format and size limits.",["partitioning","legacy"]],
    ["gpt","GUID Partition Table","GPT menyimpan header dan partition entry dengan CRC; validasi salinan utama dan cadangan penting.","GPT stores headers and partition entries with CRCs; validating primary and backup copies matters.",["partitioning","firmware"]],
    ["uefi-boot-manager","UEFI Boot Manager","UEFI mengelola boot option dan device path untuk memilih aplikasi EFI.","UEFI manages boot options and device paths to select an EFI application.",["UEFI","boot"]],
    ["uefi-boot-services","UEFI Boot Services","Boot Services menyediakan alokasi memori, event, protocol dan console sebelum ExitBootServices.","Boot Services provide memory, events, protocols and console services before ExitBootServices.",["UEFI","firmware"]],
    ["uefi-runtime-services","UEFI Runtime Services","Runtime Services yang tetap tersedia setelah ExitBootServices memiliki batasan dan aturan virtual address map.","Runtime Services remaining after ExitBootServices have restrictions and virtual-address-map rules.",["UEFI","firmware"]],
    ["efi-pe-coff","EFI PE/COFF image","Aplikasi EFI memakai format PE/COFF dan entry point EFI; ini berbeda dari kernel ELF yang dimuat GRUB.","EFI applications use PE/COFF and an EFI entry point; this differs from an ELF kernel loaded by GRUB.",["UEFI","binary format"]],
    ["secure-boot","UEFI Secure Boot","Secure Boot memverifikasi signature aplikasi boot sesuai database key firmware; kompatibilitas perlu dirancang.","Secure Boot verifies boot-application signatures against firmware key databases; compatibility must be planned.",["UEFI","verification"]],
    ["multiboot2-header","Multiboot2 header","Header harus berada pada batas alignment dan rentang pencarian yang ditentukan spesifikasi Multiboot2.","The header must satisfy Multiboot2 alignment and search-range requirements.",["GRUB","Multiboot2"]],
    ["multiboot2-info","Multiboot2 information structure","Bootloader memberikan tag seperti memory map, command line, module dan framebuffer.","The bootloader provides tags such as memory map, command line, modules and framebuffer.",["GRUB","Multiboot2"]],
    ["eltorito","El Torito boot catalog","El Torito mendefinisikan boot record dan catalog untuk bootable optical-disc image.","El Torito defines boot records and catalogs for bootable optical-disc images.",["ISO","boot"]],
    ["initrd","Initial RAM disk","Initrd/initramfs menyediakan berkas awal sebelum filesystem utama siap.","An initrd/initramfs provides early files before the main filesystem is ready.",["boot","filesystem"]]
  ]);

  addPack("learn", "learning", "guide", "Kerno Academy / OS development curriculum", [
    ["freestanding-c","C freestanding vs hosted","Kernel biasanya dibangun sebagai freestanding program tanpa asumsi runtime sistem operasi host.","A kernel is commonly built as a freestanding program without hosted OS runtime assumptions.",["C","toolchain"]],
    ["calling-convention","Calling convention and ABI","Pelajari register argumen, return value, stack alignment, preserved registers dan aturan C/Assembly.","Study argument registers, return values, stack alignment, preserved registers and C/Assembly interoperability.",["ABI","compiler"]],
    ["linker-sections","Linker sections","Pahami .text, .rodata, .data, .bss, alamat virtual/physical, alignment dan ENTRY symbol.","Understand .text, .rodata, .data, .bss, virtual/physical addresses, alignment and the ENTRY symbol.",["ELF","linker"]],
    ["kernel-stack","Kernel stack layout","Tentukan ukuran, alignment, guard policy, privilege-transition stack dan penggunaan stack per CPU.","Plan size, alignment, guard policy, privilege-transition stacks and per-CPU stack use.",["memory","stack"]],
    ["exceptions-interrupts","Exceptions vs interrupts","Bedakan exception sinkron dari instruksi dengan interrupt asinkron dari perangkat.","Distinguish synchronous instruction-caused exceptions from asynchronous device interrupts.",["CPU","interrupts"]],
    ["gdt-idt-tss","GDT, IDT and TSS","Struktur ini memiliki peran berbeda dalam descriptor, interrupt gate dan privilege stack pada x86.","These structures have distinct roles in descriptors, interrupt gates and x86 privilege stacks.",["x86-64","descriptors"]],
    ["physical-memory","Physical memory manager","Gunakan firmware/bootloader memory map untuk melacak frame usable, reserved dan milik perangkat.","Use the firmware/bootloader memory map to track usable, reserved and device-owned frames.",["memory","allocator"]],
    ["paging-basics","Paging fundamentals","Pelajari page-table hierarchy, page size, permissions, translation cache dan page fault.","Study page-table hierarchy, page size, permissions, translation caches and page faults.",["memory","virtual memory"]],
    ["kernel-heap","Kernel heap design","Kernel heap mengelola alokasi dinamis; definisikan allocator policy, alignment, metadata dan error behavior.","A kernel heap manages dynamic allocation; define allocator policy, alignment, metadata and error behavior.",["memory","allocator"]],
    ["syscall-design","System call ABI","Rancang syscall number, register argumen, validasi pointer, privilege boundary dan error convention.","Design syscall numbers, argument registers, pointer validation, privilege boundaries and error conventions.",["ABI","system call"]],
    ["timer-tick","Timer and clock source","Pisahkan timer interrupt, monotonic clock dan timekeeping serta pahami timer platform.","Separate timer interrupts, monotonic clocks and timekeeping; understand platform timers.",["timer","scheduling"]],
    ["locking-basics","Locks and critical sections","Pelajari spinlock, mutex concept, interrupt masking, atomic operations dan lock ordering.","Study spinlocks, mutex concepts, interrupt masking, atomic operations and lock ordering.",["synchronization","concurrency"]],
    ["smp-basics","SMP bring-up","Pahami bootstrap processor, application processor, per-CPU state dan sinkronisasi awal.","Understand the bootstrap processor, application processors, per-CPU state and early synchronization.",["SMP","multicore"]],
    ["driver-model","Device driver structure","Pisahkan enumerasi perangkat, binding driver, resource management, interrupt dan lifecycle perangkat.","Separate device enumeration, driver binding, resource management, interrupts and device lifecycle.",["drivers","hardware"]]
  ]);

  const templates = [
    {id:"template-paging-header",title:"Paging interface header",filename:"include/paging.h",summary:"Header awal untuk fungsi paging; belum melakukan page-table setup.",summaryId:"Header awal untuk fungsi paging; belum melakukan page-table setup.",summaryEn:"Starter header for paging functions; it does not perform page-table setup.",tags:["C","paging","memory"],content:"#ifndef KERNO_PAGING_H\n#define KERNO_PAGING_H\n#include <stdint.h>\n#define KERNO_PAGE_SIZE 4096u\nvoid paging_init(void);\nint paging_map(uint64_t virtual_address, uint64_t physical_address, uint64_t flags);\n#endif\n"},
    {id:"template-pci-header",title:"PCI device descriptor",filename:"include/pci.h",summary:"Struktur dasar untuk menyimpan identitas fungsi PCI sebelum enumerasi dan driver binding.",summaryId:"Struktur dasar untuk menyimpan identitas fungsi PCI sebelum enumerasi dan driver binding.",summaryEn:"Basic structure for PCI function identity before enumeration and driver binding.",tags:["C","PCI","hardware"],content:"#ifndef KERNO_PCI_H\n#define KERNO_PCI_H\n#include <stdint.h>\nstruct pci_device { uint16_t vendor_id, device_id; uint8_t bus, slot, function, class_code, subclass, prog_if; };\nvoid pci_enumerate(void);\n#endif\n"},
    {id:"template-uart-header",title:"16550 UART interface",filename:"include/uart16550.h",summary:"Antarmuka deklaratif driver serial 16550; base address dan clock harus berasal dari platform.",summaryId:"Antarmuka deklaratif driver serial 16550; base address dan clock harus berasal dari platform.",summaryEn:"Declarative interface for a 16550 serial driver; base address and clock must come from the platform.",tags:["C","UART","serial"],content:"#ifndef KERNO_UART16550_H\n#define KERNO_UART16550_H\n#include <stdint.h>\nvoid uart16550_init(uintptr_t base, uint32_t input_clock, uint32_t baud);\nint uart16550_putc(char value);\nint uart16550_getc_nonblocking(char *value);\n#endif\n"},
    {id:"template-gdt-header",title:"GDT descriptor definitions",filename:"include/gdt.h",summary:"Kerangka definisi descriptor GDT 64-bit; selector, packing dan transisi privilege perlu diverifikasi.",summaryId:"Kerangka definisi descriptor GDT 64-bit; selector, packing dan transisi privilege perlu diverifikasi.",summaryEn:"Starter definitions for 64-bit GDT descriptors; selectors, packing and privilege transitions need verification.",tags:["C","GDT","x86-64"],content:"#ifndef KERNO_GDT_H\n#define KERNO_GDT_H\n#include <stdint.h>\nstruct __attribute__((packed)) gdt_pointer { uint16_t limit; uint64_t base; };\nvoid gdt_init(void);\n#endif\n"},
    {id:"template-timer-header",title:"Platform timer interface",filename:"include/timer.h",summary:"Antarmuka timer; backend PIT, HPET atau APIC timer dibuat terpisah.",summaryId:"Antarmuka timer; backend PIT, HPET atau APIC timer dibuat terpisah.",summaryEn:"Timer abstraction interface; PIT, HPET or APIC timer backends are implemented separately.",tags:["C","timer","hardware"],content:"#ifndef KERNO_TIMER_H\n#define KERNO_TIMER_H\n#include <stdint.h>\nvoid timer_init(uint32_t frequency_hz);\nuint64_t timer_ticks(void);\n#endif\n"},
    {id:"template-allocator-header",title:"Physical frame allocator API",filename:"include/frame_allocator.h",summary:"API awal untuk alokasi frame fisik dengan validasi ownership.",summaryId:"API awal untuk alokasi frame fisik dengan validasi ownership.",summaryEn:"Starter API for physical-frame allocation with ownership validation.",tags:["C","memory","allocator"],content:"#ifndef KERNO_FRAME_ALLOCATOR_H\n#define KERNO_FRAME_ALLOCATOR_H\n#include <stdint.h>\nint frame_allocator_init(uint64_t memory_map_address);\nuint64_t frame_alloc(void);\nint frame_release(uint64_t physical_address);\n#endif\n"},
    {id:"template-driver-checklist",title:"Device driver review checklist",filename:"docs/driver-review-checklist.md",summary:"Checklist pemeriksaan identitas perangkat, resource, register, ordering, error path dan teardown.",summaryId:"Checklist pemeriksaan identitas perangkat, resource, register, ordering, error path dan teardown.",summaryEn:"Checklist for device identity, resources, registers, ordering, error paths and teardown.",tags:["drivers","hardware","checklist"],content:"# Device driver review checklist\n\n- Identify the device and supported revision.\n- Confirm MMIO/PIO regions and resource ownership.\n- Validate access widths, alignment and ordering requirements.\n- Check initialization timeouts and device error states.\n- Define interrupt handling and concurrency rules.\n- Document cleanup and reset behavior.\n- Test in a disposable emulator before using physical hardware.\n"},
    {id:"template-boot-checklist",title:"First boot review checklist",filename:"docs/first-boot-checklist.md",summary:"Urutan pemeriksaan firmware, bootloader, entry point, stack, serial output dan marker kernel.",summaryId:"Urutan pemeriksaan firmware, bootloader, entry point, stack, serial output dan marker kernel.",summaryEn:"Checklist covering firmware, bootloader, entry point, stack, serial output and kernel marker.",tags:["boot","debugging","checklist"],content:"# First boot review checklist\n\n1. Confirm the target architecture and firmware mode.\n2. Validate the bootloader entry and image layout.\n3. Confirm the kernel entry symbol and stack setup.\n4. Emit an early serial marker before complex initialization.\n5. Check memory-map parsing and linker addresses.\n6. Verify the expected kernel-entry marker in the QEMU serial log.\n"}
  ];
  templates.forEach(item=>additions.push(Object.assign({category:"templates",kind:"template",source:"Kerno starter pack"},item)));

  const docs = [
    {id:"docs-nasm-expanded",title:"NASM assembler manual",category:"docs",kind:"reference",summary:"Manual resmi NASM untuk syntax, directive, macro, output format dan fitur assembler.",tags:["NASM","Assembly","manual"],url:"https://www.nasm.us/doc/",source:"nasm.us"},
    {id:"docs-arm-a64",title:"Arm A64 instruction set reference",category:"docs",kind:"reference",summary:"Referensi resmi Arm untuk instruksi A64, encoding, operand dan batas penggunaan per exception level.",tags:["Arm","AArch64","ISA"],url:"https://support.arm.com/documentation/ddi0487/mb/Preface/Using-this-Manual/Part-C--The-A64-Instruction-Set",source:"support.arm.com"},
    {id:"docs-arm-learn",title:"Arm A-profile learning guides",category:"docs",kind:"reference",summary:"Materi resmi Arm tentang AArch64, exception model, memory management, timer dan synchronization.",tags:["Arm","AArch64","learning"],url:"https://www.arm.com/architecture/learn-the-architecture/a-profile",source:"arm.com"},
    {id:"docs-riscv-priv",title:"RISC-V privileged architecture",category:"docs",kind:"reference",summary:"Spesifikasi resmi untuk privilege levels, CSR, traps, virtual memory dan machine-mode behavior.",tags:["RISC-V","privileged","CSR"],url:"https://docs.riscv.org/reference/isa/priv/priv-index.html",source:"docs.riscv.org"},
    {id:"docs-linux-kernel",title:"Linux kernel documentation",category:"docs",kind:"reference",summary:"Dokumentasi subsistem kernel untuk studi desain, API dan implementasi sistem operasi.",tags:["Linux","kernel","documentation"],url:"https://docs.kernel.org/",source:"docs.kernel.org"},
    {id:"docs-tianocore",title:"TianoCore EDK II",category:"docs",kind:"reference",summary:"Proyek firmware UEFI open-source untuk mempelajari implementasi firmware dan ekosistem EDK II.",tags:["UEFI","firmware","EDK II"],url:"https://www.tianocore.org/",source:"tianocore.org"},
    {id:"docs-osdev-paging",title:"OSDev Wiki · Paging",category:"docs",kind:"reference",summary:"Referensi komunitas tentang paging dan translasi alamat virtual; verifikasi dengan manual CPU.",tags:["OSDev","paging","memory"],url:"https://wiki.osdev.org/Paging",source:"wiki.osdev.org"},
    {id:"docs-osdev-pci",title:"OSDev Wiki · PCI",category:"docs",kind:"reference",summary:"Pengantar enumerasi bus PCI dan konfigurasi fungsi perangkat.",tags:["OSDev","PCI","hardware"],url:"https://wiki.osdev.org/PCI",source:"wiki.osdev.org"}
  ];
  docs.forEach(item=>additions.push(item));

  const instructionExamples = {
    "x86-mov":"BITS 64\\nmov rax, rbx             ; copy the value in RBX to RAX\\n",
    "x86-lea":"BITS 64\\nlea rax, [rbx + rcx*4]  ; calculate an address; do not read memory\\n",
    "x86-add":"BITS 64\\nmov rax, 40\\nadd rax, 2               ; RAX = 42\\n",
    "x86-sub":"BITS 64\\nmov rax, 42\\nsub rax, 2               ; RAX = 40\\n",
    "x86-cmp":"BITS 64\\ncmp rax, 0\\nje .is_zero\\n",
    "x86-test":"BITS 64\\ntest rax, rax\\njnz .nonzero             ; inspect zero/non-zero state\\n",
    "x86-and":"BITS 64\\nand rax, 0x0F            ; keep the low four bits\\n",
    "x86-or":"BITS 64\\nor rax, 0x80             ; set bit 7\\n",
    "x86-xor":"BITS 64\\nxor eax, eax             ; clear EAX (32-bit write zero-extends RAX)\\n",
    "x86-shl":"BITS 64\\nshl rax, 1               ; shift left by one bit\\n",
    "x86-shr":"BITS 64\\nshr rax, 1               ; logical right shift\\n",
    "x86-sar":"BITS 64\\nsar rax, 1               ; arithmetic right shift\\n",
    "x86-push":"BITS 64\\npush rbp\\nmov rbp, rsp\\n; restore the frame before returning\\n",
    "x86-pop":"BITS 64\\npop rbp\\nret\\n",
    "x86-call":"BITS 64\\ncall kernel_log\\nret\\n",
    "x86-ret":"BITS 64\\nret                       ; return to the saved caller address\\n",
    "x86-jmp":"BITS 64\\n.loop:\\n    pause\\n    jmp .loop\\n",
    "x86-jcc":"BITS 64\\ncmp rax, rbx\\nje .equal\\njne .different\\n",
    "x86-cmovcc":"BITS 64\\ncmp rax, rbx\\ncmovl rax, rbx            ; copy RBX when signed-less condition is true\\n",
    "x86-setcc":"BITS 64\\ncmp rax, rbx\\nsetne al                 ; AL = 1 when values differ\\n",
    "x86-cpuid":"BITS 64\\nxor eax, eax             ; leaf 0: vendor string and max basic leaf\\ncpuid\\n; result is returned in EAX, EBX, ECX and EDX\\n",
    "x86-pause":"BITS 64\\n.spin:\\n    pause\\n    cmp byte [ready], 1\\n    jne .spin\\n",
    "x86-hlt":"BITS 64\\n.idle:\\n    hlt\\n    jmp .idle                ; kernel idle loop after interrupt state is configured\\n",
    "x86-cli":"BITS 64\\n; privileged kernel code only: preserve/restore interrupt state around a critical section\\ncli\\n; critical section\\nsti\\n",
    "x86-sti":"BITS 64\\n; privileged kernel code only: enable maskable interrupts after IDT and handlers are ready\\nsti\\n",
    "x86-lgdt":"BITS 64\\n; gdt_descriptor must point to a correctly sized GDT descriptor table\\nlgdt [gdt_descriptor]\\n",
    "x86-lidt":"BITS 64\\n; idt_descriptor must point to a correctly initialized IDT\\nlidt [idt_descriptor]\\n",
    "x86-mov-cr":"BITS 64\\n; privileged read of the current page-table root\\nmov rax, cr3\\n",
    "x86-syscall":"BITS 64\\n; example shape only: user-mode syscall ABI must match the kernel entry implementation\\nmov eax, 1\\nsyscall\\n",
    "a64-mov":"mov x0, #42               // put an immediate value in X0\\n",
    "a64-add":"add x0, x1, x2            // X0 = X1 + X2\\n",
    "a64-ldr":"ldr x0, [x1]              // load 64 bits from the address in X1\\n",
    "a64-str":"str x0, [x1]              // store X0 at the address in X1\\n",
    "a64-b":"b kernel_idle             // unconditional PC-relative branch\\n",
    "a64-bl":"bl kernel_log             // call; return address is saved in X30/LR\\n",
    "a64-ret":"ret                       // return using X30/LR by default\\n",
    "a64-svc":"svc #0                    // request a synchronous supervisor call\\n",
    "a64-wfi":"idle_loop:\\nwfi\\nb idle_loop                // wait for an interrupt/event, then check work\\n",
    "riscv-addi":"addi a0, zero, 42         # set argument register a0 to 42\\n",
    "riscv-add":"add a0, a1, a2            # a0 = a1 + a2\\n",
    "riscv-lw":"lw a0, 0(sp)              # load a 32-bit word from the stack\\n",
    "riscv-sw":"sw a0, 0(sp)              # store a 32-bit word at the stack address\\n",
    "riscv-beq":"beq a0, a1, equal          # branch when a0 equals a1\\n",
    "riscv-jal":"jal ra, kernel_log        # call and save return address in ra\\n",
    "riscv-ecall":"ecall                     # request service from the execution environment\\n",
    "template-pci-header":"#include <stdint.h>\\nstruct pci_function {\\n    uint16_t vendor_id, device_id;\\n    uint8_t bus, slot, function;\\n};\\n",
    "template-uart-header":"#include <stdint.h>\\nvoid uart16550_init(uintptr_t base, uint32_t clock_hz, uint32_t baud);\\nint uart16550_putc(char ch);\\n",
    "template-paging-header":"#include <stdint.h>\\n#define PAGE_SIZE 4096u\\nint paging_map(uint64_t virtual_address, uint64_t physical_address, uint64_t flags);\\n"
  };
  Object.assign(instructionExamples, {"x86-movzx":"BITS 64\nmovzx eax, byte [rdi] ; zero-extend an unsigned byte","x86-movsx":"BITS 64\nmovsx rax, byte [rdi] ; sign-extend a signed byte","x86-movsxd":"BITS 64\nmovsxd rax, dword [rdi] ; sign-extend a 32-bit value","x86-xchg":"BITS 64\nxchg rax, rbx ; exchange register values","x86-bswap":"BITS 64\nbswap eax ; reverse byte order","x86-adc":"BITS 64\nadd rax, rbx\nadc rdx, rcx ; include carry in the high-word sum","x86-sbb":"BITS 64\nsub rax, rbx\nsbb rdx, rcx ; subtract borrow from high word","x86-inc":"BITS 64\ninc rax ; CF is not modified","x86-dec":"BITS 64\ndec rax ; CF is not modified","x86-neg":"BITS 64\nneg rax ; two's-complement negation","x86-imul":"BITS 64\nimul rax, rbx ; signed multiply, truncated","x86-mul":"BITS 64\nmul rbx ; unsigned product in RDX:RAX","x86-div":"BITS 64\nxor edx, edx\ndiv rbx ; unsigned divide RDX:RAX by RBX","x86-idiv":"BITS 64\ncqo\nidiv rbx ; signed divide RDX:RAX by RBX","x86-not":"BITS 64\nnot rax ; invert every bit","x86-rol":"BITS 64\nrol rax, 1 ; rotate left","x86-ror":"BITS 64\nror rax, 1 ; rotate right","x86-loop":"BITS 64\nmov ecx, 4\n.loop:\n    ; bounded loop body\n    loop .loop","x86-rdtsc":"BITS 64\nrdtsc ; timestamp in EDX:EAX","x86-rdtscp":"BITS 64\nrdtscp ; timestamp in EDX:EAX, TSC_AUX in ECX","x86-mfence":"BITS 64\nmov [rel data_ready], eax\nmfence ; order prior memory operations","x86-lfence":"BITS 64\nlfence ; order loads per the CPU memory model","x86-sfence":"BITS 64\nsfence ; order stores before publishing a flag","x86-lock-prefix":"BITS 64\nlock add qword [rel counter], 1 ; atomic read-modify-write","x86-cmpxchg":"BITS 64\nmov rax, 7\nlock cmpxchg qword [rel value], rbx ; compare against RAX","x86-xadd":"BITS 64\nmov rax, 1\nlock xadd qword [rel counter], rax ; RAX receives old value","x86-cld":"BITS 64\ncld ; forward direction for string operations","x86-std":"BITS 64\nstd ; reverse direction for string operations\ncld ; restore before ordinary string code","x86-rep-movsb":"BITS 64\ncld\nlea rsi, [rel source]\nlea rdi, [rel destination]\nmov ecx, 16\nrep movsb ; copy RCX bytes from RSI to RDI","x86-iretq":"BITS 64\n; only with a correctly constructed interrupt frame\niretq","x86-invlpg":"BITS 64\n; privileged: invalidate translation for selected page\ninvlpg [rax]","x86-sysret":"BITS 64\n; illustrative only: validate user RIP/RSP and restore flags per ABI\nsysretq","x86-swapgs":"BITS 64\n; privileged transition code only; follow kernel entry/exit design\nswapgs","x86-rdmsr":"BITS 64\nmov ecx, 0xC0000080 ; example MSR index: EFER\nrdmsr ; result in EDX:EAX","x86-wrmsr":"BITS 64\nmov ecx, 0xC0000080 ; example MSR index: EFER\n; load vendor-documented value into EDX:EAX\n; privileged: never write reserved bits\nwrmsr"});
  Object.assign(instructionExamples, {"a64-movz":"movz x0, #0x1234, lsl #16 // write one 16-bit lane and zero other bits","a64-movk":"movk x0, #0xabcd // replace one 16-bit lane; preserve other lanes","a64-subs":"subs x0, x1, x2 // subtract and update NZCV","a64-and":"and x0, x1, x2 // bitwise AND","a64-orr":"orr x0, x1, x2 // bitwise OR","a64-eor":"eor x0, x1, x2 // bitwise exclusive OR","a64-ldp":"ldp x0, x1, [sp] // load pair of 64-bit values","a64-stp":"stp x29, x30, [sp, #-16]! // save frame/link registers and adjust SP","a64-adr":"adr x0, local_label // PC-relative address within ADR range","a64-adrp":"adrp x0, external_symbol // page-relative; often paired with ADD :lo12:","a64-b-cond":"cmp x0, x1\nb.eq values_equal // conditional branch tests NZCV","a64-br":"br x0 // indirect branch to the address in X0","a64-cbz":"cbz x0, value_is_zero // branch when X0 is zero","a64-mrs":"mrs x0, CurrentEL // read current exception level","a64-msr":"msr daifset, #2 // mask IRQ; privilege controlled","a64-dmb":"dmb ish // order data accesses in inner-shareable domain","a64-dsb":"dsb ish // wait for selected data accesses to complete","a64-isb":"isb // synchronize subsequent instruction execution","riscv-sub":"sub a0, a1, a2 # a0 = a1 - a2","riscv-and":"and a0, a1, a2 # bitwise AND","riscv-or":"or a0, a1, a2 # bitwise OR","riscv-xor":"xor a0, a1, a2 # bitwise XOR","riscv-slli":"slli a0, a1, 3 # logical shift left","riscv-srli":"srli a0, a1, 3 # logical right shift; high bits zero-filled","riscv-srai":"srai a0, a1, 3 # arithmetic right shift; sign bit preserved","riscv-ld":"ld a0, 0(sp) # RV64: load 64-bit doubleword","riscv-sd":"sd a0, 0(sp) # RV64: store 64-bit doubleword","riscv-bne":"bne a0, a1, not_equal # branch when registers differ","riscv-blt":"blt a0, a1, signed_less # signed comparison","riscv-bge":"bge a0, a1, at_least # signed greater-or-equal","riscv-jalr":"jalr ra, 0(t0) # indirect call; save return address in RA","riscv-lui":"lui a0, 0x12345 # place upper immediate bits","riscv-auipc":"auipc a0, 0 # add upper immediate to PC","riscv-csrrw":"csrrw t0, mscratch, t1 # privileged CSR read/write exchange","riscv-csrrs":"csrrs t0, mstatus, zero # read mstatus without setting bits","riscv-ebreak":"ebreak # request breakpoint/debug exception","riscv-mret":"mret # return from machine-mode trap handler","riscv-wfi":"idle_loop:\nwfi\nj idle_loop # wait for interrupt/event, then recheck work"});
  const itemSpecificDetails = {"cpu-cr2":{"id":"CR2 menyimpan alamat linear yang memicu page fault terakhir. Handler membaca alamat ini untuk menganalisis kesalahan translasi.","en":"CR2 stores the linear address that caused the latest page fault. The handler reads it to analyze the translation failure."},"cpu-cr3":{"id":"CR3 menunjuk root page table aktif. Pada x86-64 4-level paging, root biasanya PML4; PCID dan mode paging mempengaruhi bit yang dipakai.","en":"CR3 points to the active page-table root. In x86-64 4-level paging, this is usually PML4; PCID and paging mode affect the bits in use."},"cpu-cr4":{"id":"CR4 mengaktifkan fitur seperti PAE, PGE, SMEP, SMAP dan OSXSAVE bila CPU mendukungnya. Periksa CPUID sebelum mengaktifkan fitur.","en":"CR4 enables features such as PAE, PGE, SMEP, SMAP and OSXSAVE when supported. Check CPUID before enabling a feature."},"cpu-efer":{"id":"EFER adalah MSR IA32_EFER. Bit LME mengaktifkan long mode dan NXE mengaktifkan execute-disable pada paging bila didukung CPU.","en":"EFER is IA32_EFER. LME enables long mode and NXE enables execute-disable paging when supported by the CPU."},"cpu-tss":{"id":"Dalam long mode, TSS menyediakan RSP0-RSP2 dan IST1-IST7 untuk stack pada transisi privilege dan interrupt tertentu.","en":"In long mode, the TSS provides RSP0-RSP2 and IST1-IST7 stacks for selected privilege and interrupt transitions."},"hw-uart-16550":{"id":"UART 16550 memakai register RBR/THR, IER, IIR/FCR, LCR, MCR, LSR dan divisor latch. Base address serta clock harus berasal dari konfigurasi platform.","en":"A 16550 UART uses RBR/THR, IER, IIR/FCR, LCR, MCR, LSR and divisor latch. Base address and clock must come from platform configuration."},"hw-pci-bar":{"id":"BAR dapat mewakili I/O atau memory space, 32/64-bit, prefetchable atau non-prefetchable. Ukuran resource ditentukan menurut mekanisme PCI.","en":"A BAR can represent I/O or memory space, 32/64-bit, prefetchable or non-prefetchable. Resource size is determined using PCI rules."},"hw-dma":{"id":"DMA membutuhkan buffer yang dapat diakses perangkat, alignment, sinkronisasi cache dan ownership. Alamat virtual CPU tidak otomatis sama dengan DMA address.","en":"DMA requires device-accessible buffers, alignment, cache synchronization and ownership. A CPU virtual address is not automatically a DMA address."},"hw-nvme":{"id":"NVMe memakai Admin Queue serta I/O Submission/Completion Queue. Driver menyiapkan queue memory, doorbell, interrupt/polling dan DMA mapping.","en":"NVMe uses an Admin Queue and I/O Submission/Completion Queues. Drivers prepare queue memory, doorbells, interrupts/polling and DMA mappings."},"hw-framebuffer":{"id":"Framebuffer memerlukan pitch byte per baris, width/height, pixel format dan base address. Jangan mengasumsikan pitch sama dengan width dikali 4.","en":"A framebuffer requires pitch bytes per row, width/height, pixel format and base address. Do not assume pitch equals width times four."},"boot-multiboot2-header":{"id":"Header Multiboot2 harus aligned 8-byte, berada pada rentang pencarian spesifikasi, memiliki magic/checksum benar dan end tag valid.","en":"A Multiboot2 header must be 8-byte aligned, within the specification search range, have the correct magic/checksum and a valid end tag."},"boot-uefi-boot-services":{"id":"Boot Services berlaku sebelum ExitBootServices. Ambil memory map terbaru serta key yang sesuai; pemanggilan boot service setelah exit tidak valid.","en":"Boot Services operate before ExitBootServices. Acquire the latest memory map and matching key; boot-service calls are invalid after exit."}};
  const categoryDetails = {
    assembly:{
      id:"Referensi instruksi Assembly. Path catatan lokal disimpan di docs/references/assembly/*.md; contoh memakai sintaks arsitektur yang tercantum pada kartu.",
      en:"Assembly instruction reference. Local notes are stored under docs/references/assembly/*.md; examples use the architecture syntax named by the card."
    },
    cpu:{
      id:"Catatan arsitektur/register CPU. Gunakan bersama ABI, manual vendor, dan dokumentasi privilege level; file lokal berada di docs/references/cpu/*.md.",
      en:"CPU architecture/register notes. Use with the ABI, vendor manuals and privilege-level documentation; local files live under docs/references/cpu/*.md."
    },
    hardware:{
      id:"Referensi perangkat/platform. Periksa sumber alamat MMIO/PIO, vendor ID, alignment, interrupt dan aturan cache sebelum menulis driver; catatan ada di docs/references/hardware/*.md.",
      en:"Device/platform reference. Check MMIO/PIO addresses, vendor IDs, alignment, interrupts and cache rules before writing a driver; notes are stored under docs/references/hardware/*.md."
    },
    boot:{
      id:"Catatan firmware dan boot protocol. Bootable ISO, struktur partisi, konfigurasi firmware dan isi initrd adalah hal yang berbeda; catatan ada di docs/references/boot/*.md.",
      en:"Firmware and boot-protocol notes. Bootable ISOs, partition layouts, firmware configuration and initrd contents are separate concerns; notes are stored under docs/references/boot/*.md."
    },
    learning:{
      id:"Materi belajar dan checklist. File Markdown dibuat di docs/learning/ agar mudah dibaca dan dikembangkan bersama proyek.",
      en:"Learning notes and checklists. Markdown files are created under docs/learning/ so they can evolve with the project."
    },
    templates:{
      id:"Template yang dapat diedit. Klik Buat berkas untuk menyalin isi ke path proyek yang ditampilkan pada detail kartu.",
      en:"Editable starter template. Choose Create file to copy its contents to the project path shown in the card details."
    },
    docs:{
      id:"Dokumentasi eksternal. Tombol membuka sumber HTTPS aslinya; Kerno tidak mengunduh atau menyimpan salinan situs secara otomatis.",
      en:"External documentation. The action opens the original HTTPS source; Kerno does not automatically download or mirror the website."
    }
  };
  const existing = Array.isArray(globalThis.KernoToolCatalog) ? globalThis.KernoToolCatalog : [];
  const ids = new Set(existing.map(item=>item.id));
  const unique = additions.filter(item=>!ids.has(item.id));
  const combined = [...existing, ...unique].map(item=>{
    const path = item.filename || "";
    const last = path.split("/").pop() || "";
    const dot = last.lastIndexOf(".");
    const extension = item.url ? "external" : dot > 0 ? last.slice(dot).toLowerCase() : "(no extension)";
    const details = categoryDetails[item.category] || {};
    return Object.freeze(Object.assign({}, item, {
      fileExtension:extension,
      exampleCode:instructionExamples[item.id] || "",
      detailId:(itemSpecificDetails[item.id]&&itemSpecificDetails[item.id].id)||details.id || "",
      detailEn:(itemSpecificDetails[item.id]&&itemSpecificDetails[item.id].en)||details.en || "",
      storageHintId:item.url
        ?"Sumber eksternal; halaman dibuka dari alamat resminya."
        :item.kind==="snippet"
          ?"Sisipkan ke file yang sedang aktif di editor, atau buat file baru menggunakan path cadangan."
          :"Salin ke root proyek pada path yang tercantum; berkas menjadi bagian dari project tree.",
      storageHintEn:item.url
        ?"External source; the original page is opened at its official URL."
        :item.kind==="snippet"
          ?"Insert into the active editor file, or create a new file using the fallback path."
          :"Copied into the project root at the listed path; the file becomes part of the project tree."
    }));
  });
  globalThis.KernoToolCatalog = Object.freeze(combined);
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

  globalThis.KernoToolCatalogMeta = Object.freeze({
    baseCount:existing.length,
    expandedCount:unique.length,
    totalCount:combined.length,
    pack:"Kerno OS Development Reference Pack"
  });
})();
