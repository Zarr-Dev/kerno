import os
import tempfile
import unittest
from unittest.mock import patch

os.environ["KERNO_DATA_DIR"] = tempfile.mkdtemp(prefix="kerno-host-diag-tests-")
import local_agent as agent


class LinuxCpuInfoTests(unittest.TestCase):
    def test_parse_physical_and_logical_topology_and_virtualization_flags(self):
        raw = """processor : 0
model name : Example CPU
physical id : 0
core id : 0
cpu MHz : 3200.0
flags : fpu sse vmx

processor : 1
model name : Example CPU
physical id : 0
core id : 0
cpu MHz : 3100.0
flags : fpu sse vmx

processor : 2
model name : Example CPU
physical id : 0
core id : 1
cpu MHz : 3000.0
flags : fpu sse vmx

processor : 3
model name : Example CPU
physical id : 0
core id : 1
cpu MHz : 2900.0
flags : fpu sse vmx
"""
        result = agent.parse_linux_cpuinfo(raw)
        self.assertEqual(result["model"], "Example CPU")
        self.assertEqual(result["physicalCores"], 2)
        self.assertEqual(result["logicalCores"], 4)
        self.assertEqual(result["frequencyMHz"], 3200.0)
        self.assertTrue(result["hardwareVirtualization"])
        self.assertEqual(result["virtualizationExtensions"], ["vmx"])

    def test_parse_empty_or_incomplete_cpuinfo_safely(self):
        result = agent.parse_linux_cpuinfo("")
        self.assertIsNone(result["model"])
        self.assertIsNone(result["physicalCores"])
        self.assertIsNone(result["logicalCores"])
        self.assertIsNone(result["hardwareVirtualization"])

    def test_host_storage_reports_safe_usage_shape(self):
        result = agent.host_storage_info()
        self.assertIn("path", result)
        self.assertIn("freeGiB", result)
        self.assertTrue(result["path"])

    def test_profile_classification_for_capable_host(self):
        cpu = {"physicalCores": 4, "logicalCores": 8}
        memory = {"totalMiB": 16384, "availableMiB": 10000}
        storage = {"freeGiB": 100}
        virtualization = {"accelerated": True}
        tool_names = ("assembler", "crossCompiler", "cCompiler", "linker", "isoBuilder", "xorriso", "qemu")
        tools = {name: {"available": True} for name in tool_names}
        profiles = agent.assess_host_workloads(cpu, memory, storage, virtualization, tools)["profiles"]
        self.assertEqual([p["resourceStatus"] for p in profiles], ["ready", "ready", "ready"])
        self.assertEqual([p["softwareStatus"] for p in profiles], ["ready", "ready", "ready"])
        self.assertEqual(profiles[2]["accelerationStatus"], "ready")

    def test_profile_warns_when_host_is_constrained(self):
        profiles = agent.assess_host_workloads(
            {"physicalCores": 2, "logicalCores": 4},
            {"totalMiB": 8192, "availableMiB": 800},
            {"freeGiB": 3},
            {"accelerated": None},
            {},
        )["profiles"]
        self.assertEqual(profiles[0]["resourceStatus"], "not_recommended")
        self.assertEqual(profiles[1]["resourceStatus"], "not_recommended")
        self.assertEqual(profiles[1]["softwareStatus"], "setup_needed")
        self.assertEqual(profiles[2]["accelerationStatus"], "unverified")

    def test_permission_scope_does_not_grant_blanket_admin(self):
        with patch.object(agent, "host_memory", return_value={"totalMiB": 8192, "availableMiB": 4096}), \
             patch.object(agent, "host_cpu_info", return_value={"model": "Test CPU", "physicalCores": 4, "logicalCores": 8, "hardwareVirtualization": True, "virtualizationExtensions": ["vmx"], "frequencyMHz": None}), \
             patch.object(agent, "host_storage_info", return_value={"path": "/tmp/kerno-test", "totalGiB": 100, "usedGiB": 50, "freeGiB": 50}), \
             patch.object(agent, "host_virtualization_info", return_value={"firmwareEnabled": True, "accelerated": True, "backend": "KVM"}), \
             patch.object(agent, "host_gpu_info", return_value={"available": False, "adapters": [], "detection": "read-only host metadata"}), \
             patch.object(agent, "toolchain_report", return_value={}):
            result = agent.host_diagnostics({})
        self.assertEqual(result["permissions"]["administratorElevation"], "not requested")
        self.assertIn("arbitrary shell", result["permissions"]["notGranted"])
        self.assertEqual(result["logicalCpus"], 8)
        self.assertEqual(len(result["workloads"]["profiles"]), 3)


if __name__ == "__main__":
    unittest.main(verbosity=2)
