import importlib
import os
import struct
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

_TEST_DATA = tempfile.TemporaryDirectory(prefix="kerno-agent-tests-")
os.environ["KERNO_DATA_DIR"] = _TEST_DATA.name
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "local-agent"))
local_agent = importlib.import_module("local_agent")


class CrossCompilerTargetTests(unittest.TestCase):
    def test_accepts_bare_metal_x86_64_elf(self):
        local_agent.validate_cross_compiler_target("x86_64-elf", "GCC")

    def test_rejects_windows_mingw_host_compiler(self):
        with self.assertRaisesRegex(RuntimeError, "bare-metal x86_64-elf"):
            local_agent.validate_cross_compiler_target("x86_64-w64-mingw32", "GCC")

    def test_rejects_cygwin_host_compiler(self):
        with self.assertRaises(RuntimeError):
            local_agent.validate_cross_compiler_target("x86_64-pc-cygwin", "GCC")

    def test_rejects_linux_host_compiler(self):
        with self.assertRaises(RuntimeError):
            local_agent.validate_cross_compiler_target("x86_64-linux-gnu", "GCC")

    def test_rejects_noncanonical_elf_target_suffix(self):
        with self.assertRaises(RuntimeError):
            local_agent.validate_cross_compiler_target("x86_64-elf-linux", "GCC")


class QemuAccelerationTests(unittest.TestCase):
    def test_windows_prefers_whpx_only_when_feature_enabled(self):
        self.assertEqual(
            local_agent.choose_qemu_acceleration("auto", ["tcg", "whpx"], "Windows", whpx_available=True),
            "whpx",
        )

    def test_windows_falls_back_to_tcg_when_whpx_disabled(self):
        self.assertEqual(
            local_agent.choose_qemu_acceleration("auto", ["tcg", "whpx"], "Windows", whpx_available=False),
            "tcg",
        )

    def test_linux_uses_kvm_only_when_accessible(self):
        self.assertEqual(
            local_agent.choose_qemu_acceleration("auto", ["tcg", "kvm"], "Linux", kvm_available=True),
            "kvm",
        )
        self.assertEqual(
            local_agent.choose_qemu_acceleration("auto", ["tcg", "kvm"], "Linux", kvm_available=False),
            "tcg",
        )

    def test_macos_uses_hvf_when_available(self):
        self.assertEqual(
            local_agent.choose_qemu_acceleration("auto", ["tcg", "hvf"], "Darwin"),
            "hvf",
        )

    def test_explicit_unavailable_accelerator_fails_clearly(self):
        with self.assertRaisesRegex(RuntimeError, "not available"):
            local_agent.choose_qemu_acceleration("whpx", ["tcg"], "Windows")

    def test_explicit_whpx_requires_windows_feature(self):
        with self.assertRaisesRegex(RuntimeError, "not confirmed enabled"):
            local_agent.choose_qemu_acceleration("whpx", ["tcg", "whpx"], "Windows", whpx_available=False)


class BinaryImageValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="kerno-binary-validation-")
        self.root = Path(self.temp.name)

    def tearDown(self):
        self.temp.cleanup()

    def _valid_kernel_elf(self):
        data = bytearray(120)
        data[:16] = b"\x7fELF" + bytes((2, 1, 1)) + bytes(9)
        struct.pack_into("<HH", data, 16, 2, 62)  # ET_EXEC / EM_X86_64
        struct.pack_into("<Q", data, 24, 0x100000)
        struct.pack_into("<Q", data, 32, 64)
        struct.pack_into("<H", data, 54, 56)
        struct.pack_into("<H", data, 56, 1)
        struct.pack_into("<IIQQQQQQ", data, 64, 1, 5, 0, 0x100000, 0x100000, len(data), len(data), 0x1000)
        path = self.root / "kernel.elf"
        path.write_bytes(data)
        return path

    def _valid_multiboot2_image(self, end_tag=(0, 0, 8)):
        data = bytearray(128)
        offset = 8
        magic, architecture, length = 0xE85250D6, 0, 24
        checksum = (-(magic + architecture + length)) & 0xFFFFFFFF
        struct.pack_into("<IIII", data, offset, magic, architecture, length, checksum)
        struct.pack_into("<HHI", data, offset + 16, *end_tag)
        path = self.root / "multiboot-kernel.elf"
        path.write_bytes(data)
        return path

    def test_accepts_real_elf64_magic_and_executable_load_segment(self):
        report = local_agent.verify_elf64_x86_64(self._valid_kernel_elf())
        self.assertEqual(report["type"], "ET_EXEC")
        self.assertEqual(report["machine"], "EM_X86_64")
        self.assertEqual(report["entryPoint"], "0x100000")

    def test_rejects_non_elf_magic(self):
        kernel = self._valid_kernel_elf()
        data = bytearray(kernel.read_bytes())
        data[:4] = b"NOPE"
        kernel.write_bytes(data)
        with self.assertRaisesRegex(RuntimeError, "complete ELF image"):
            local_agent.verify_elf64_x86_64(kernel)

    def test_accepts_multiboot2_end_tag_with_size_eight(self):
        local_agent.verify_multiboot2_header(self._valid_multiboot2_image())

    def test_rejects_invalid_multiboot2_end_tag_flags(self):
        with self.assertRaisesRegex(RuntimeError, "end tag"):
            local_agent.verify_multiboot2_header(self._valid_multiboot2_image((0, 1, 8)))

    def test_validates_iso9660_boot_record_and_el_torito_catalog(self):
        image = self.root / "test.iso"
        data = bytearray(64 * 2048)

        primary = bytearray(2048)
        primary[0] = 1
        primary[1:6] = b"CD001"
        primary[6] = 1
        data[16 * 2048:17 * 2048] = primary

        boot_record = bytearray(2048)
        boot_record[0] = 0
        boot_record[1:6] = b"CD001"
        boot_record[6] = 1
        boot_id = b"EL TORITO SPECIFICATION"
        self.assertEqual(len(boot_id), 23)
        boot_record[7:30] = boot_id
        struct.pack_into("<I", boot_record, 71, 20)
        data[17 * 2048:18 * 2048] = boot_record

        terminator = bytearray(2048)
        terminator[0] = 255
        terminator[1:6] = b"CD001"
        terminator[6] = 1
        data[18 * 2048:19 * 2048] = terminator

        catalog = bytearray(2048)
        validation = bytearray(32)
        validation[0] = 1
        validation[30:32] = b"\x55\xaa"
        words_without_checksum = sum(
            struct.unpack_from("<H", validation, offset)[0]
            for offset in range(0, 32, 2) if offset != 28
        )
        struct.pack_into("<H", validation, 28, (-words_without_checksum) & 0xFFFF)
        catalog[:32] = validation
        catalog[32] = 0x88
        data[20 * 2048:21 * 2048] = catalog
        image.write_bytes(data)

        with mock.patch.object(local_agent, "run_capture", return_value="/boot/kernel.elf\n/boot/grub/grub.cfg"):
            report = local_agent.verify_iso_image(image, "/usr/bin/xorriso", self.root, [])
        self.assertEqual(report["bootCatalogLba"], 20)
        self.assertEqual(report["elTorito"], "validation catalog and bootable default entry valid")


class ToolchainReportTests(unittest.TestCase):
    def test_report_preserves_frontend_tool_keys(self):
        report = local_agent.toolchain_report({})
        self.assertIn("tools", report)
        for key in ("assembler", "crossCompiler", "cCompiler", "linker", "isoBuilder", "xorriso", "qemu"):
            self.assertIn(key, report["tools"])
        self.assertIn("accelerators", report["qemuCapabilities"])
        self.assertIn("abi", report["tools"]["cCompiler"])
        self.assertEqual(report["buildTarget"], "x86_64-elf")


if __name__ == "__main__":
    unittest.main()
