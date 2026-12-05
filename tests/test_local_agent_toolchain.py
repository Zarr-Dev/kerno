import importlib
import os
import sys
import tempfile
import unittest
from pathlib import Path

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
