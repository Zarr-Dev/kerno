import importlib.util
import json
import os
import struct
import tempfile
import threading
import unittest
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
DATA_ROOT = tempfile.TemporaryDirectory(prefix="kerno-local-agent-test-")
os.environ["KERNO_DATA_DIR"] = DATA_ROOT.name
SPEC = importlib.util.spec_from_file_location("kerno_local_agent_under_test", REPO / "local-agent" / "local_agent.py")
AGENT = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(AGENT)


def make_iso(path: Path, *, bootable: bool = True, platform_id: int = 0, logical_block_size: int = 2048, boot_image_lba: int = 20, boot_sector_count: int = 1) -> None:
    sectors = 22
    image = bytearray(sectors * 2048)

    pvd = memoryview(image)[16 * 2048:17 * 2048]
    pvd[0] = 1
    pvd[1:6] = b"CD001"
    pvd[6] = 1
    pvd[8:40] = b"KERNO TEST SYSTEM".ljust(32, b" ")
    pvd[40:72] = b"KERNO TEST ISO".ljust(32, b" ")
    struct.pack_into("<I", pvd, 80, sectors)
    struct.pack_into(">I", pvd, 84, sectors)
    struct.pack_into("<H", pvd, 128, logical_block_size)
    struct.pack_into(">H", pvd, 130, logical_block_size)

    boot_record = memoryview(image)[17 * 2048:18 * 2048]
    boot_record[0] = 0
    boot_record[1:6] = b"CD001"
    boot_record[6] = 1
    boot_record[7:30] = b"EL TORITO SPECIFICATION"
    struct.pack_into("<I", boot_record, 71, 19)

    terminator = memoryview(image)[18 * 2048:19 * 2048]
    terminator[0] = 255
    terminator[1:6] = b"CD001"
    terminator[6] = 1

    catalog = memoryview(image)[19 * 2048:20 * 2048]
    validation = catalog[:32]
    validation[0] = 1
    validation[1] = platform_id
    validation[30:32] = bytes((0x55, 0xAA))
    words = struct.unpack("<16H", validation)
    struct.pack_into("<H", validation, 28, (-sum(words)) & 0xFFFF)

    default_entry = catalog[32:64]
    default_entry[0] = 0x88 if bootable else 0x00
    default_entry[1] = 0
    struct.pack_into("<H", default_entry, 6, boot_sector_count)
    struct.pack_into("<I", default_entry, 8, boot_image_lba)

    path.write_bytes(image)


class OriginPolicyTests(unittest.TestCase):
    def test_project_vercel_preview_origin_is_allowed(self):
        self.assertTrue(AGENT.origin_allowed("https://kerno-f866gcqxf-zarr-devs-projects.vercel.app"))
        self.assertTrue(AGENT.origin_allowed("https://kerno-git-codex-feature-123abc-zarr-devs-projects.vercel.app"))

    def test_unrelated_origin_is_rejected(self):
        self.assertFalse(AGENT.origin_allowed("https://attacker.example"))
        self.assertFalse(AGENT.origin_allowed("https://kerno-fake.vercel.app"))
        self.assertFalse(AGENT.origin_allowed("http://kerno-local-zarr-devs-projects.vercel.app"))
        self.assertFalse(AGENT.origin_allowed("https://kerno-fake-zarr-devs-projects.vercel.app:444"))


class IsoImportApiTests(unittest.TestCase):
    def setUp(self):
        with AGENT.STATE_LOCK:
            AGENT.ARTIFACTS.clear()
            AGENT.PROJECT_ARTIFACTS.clear()
        for stale in AGENT.ARTIFACTS_DIR.iterdir():
            if stale.is_file():
                stale.unlink()
        self.temp = tempfile.TemporaryDirectory(prefix="kerno-iso-api-test-")
        self.image = Path(self.temp.name) / "api-import.iso"
        make_iso(self.image)
        self.server = AGENT.ThreadingHTTPServer(("127.0.0.1", 0), AGENT.Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.url = "http://127.0.0.1:" + str(self.server.server_address[1])
        self.origin = "https://kerno-f866gcqxf-zarr-devs-projects.vercel.app"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.temp.cleanup()

    def test_options_preflight_allows_kerno_preview_and_iso_headers(self):
        request = urllib.request.Request(
            self.url + "/api/v1/iso/import",
            headers={
                "Origin": self.origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type,x-kerno-token,x-kerno-filename,x-kerno-project-id",
            },
            method="OPTIONS",
        )
        with urllib.request.urlopen(request, timeout=5) as response:
            self.assertEqual(response.status, 204)
            self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), self.origin)
            self.assertIn("X-Kerno-Filename", response.headers.get("Access-Control-Allow-Headers", ""))

    def test_data_only_import_does_not_replace_bootable_project_target_after_restart(self):
        bootable_request = urllib.request.Request(
            self.url + "/api/v1/iso/import",
            data=self.image.read_bytes(),
            headers={
                "Content-Type": "application/octet-stream",
                "X-Kerno-Token": AGENT.PAIRING_TOKEN,
                "X-Kerno-Filename": "working.iso",
                "X-Kerno-Project-Id": "shared-project",
                "Origin": self.origin,
            },
            method="POST",
        )
        with urllib.request.urlopen(bootable_request, timeout=10) as response:
            first = json.loads(response.read().decode("utf-8"))
        bootable_id = first["artifact"]["id"]
        self.assertTrue(first["report"]["bootableBios"])
        self.assertEqual(AGENT.PROJECT_ARTIFACTS["shared-project"], bootable_id)

        data_only = Path(self.temp.name) / "data-only.iso"
        make_iso(data_only, bootable=False)
        data_request = urllib.request.Request(
            self.url + "/api/v1/iso/import",
            data=data_only.read_bytes(),
            headers={
                "Content-Type": "application/octet-stream",
                "X-Kerno-Token": AGENT.PAIRING_TOKEN,
                "X-Kerno-Filename": "data-only.iso",
                "X-Kerno-Project-Id": "shared-project",
                "Origin": self.origin,
            },
            method="POST",
        )
        with urllib.request.urlopen(data_request, timeout=10) as response:
            second = json.loads(response.read().decode("utf-8"))
        data_only_id = second["artifact"]["id"]
        self.assertFalse(second["report"]["bootableBios"])
        self.assertNotEqual(bootable_id, data_only_id)
        self.assertEqual(AGENT.PROJECT_ARTIFACTS["shared-project"], bootable_id)

        AGENT.ARTIFACTS.clear()
        AGENT.PROJECT_ARTIFACTS.clear()
        registry = AGENT.restore_artifact_registry()
        self.assertEqual(registry["restored"], 2)
        self.assertIn(data_only_id, AGENT.ARTIFACTS)
        self.assertIn(bootable_id, AGENT.ARTIFACTS)
        self.assertEqual(AGENT.PROJECT_ARTIFACTS["shared-project"], bootable_id)

    def test_authenticated_iso_stream_is_registered_for_active_project(self):
        body = self.image.read_bytes()
        request = urllib.request.Request(
            self.url + "/api/v1/iso/import",
            data=body,
            headers={
                "Content-Type": "application/octet-stream",
                "X-Kerno-Token": AGENT.PAIRING_TOKEN,
                "X-Kerno-Filename": "synthetic.iso",
                "X-Kerno-Project-Id": "test-project-123",
                "Origin": self.origin,
            },
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=10) as response:
            self.assertEqual(response.status, 200)
            result = json.loads(response.read().decode("utf-8"))
        self.assertEqual(result["status"], "success")
        self.assertTrue(result["report"]["bootableBios"])
        self.assertEqual(result["artifact"]["name"], "synthetic.iso")
        self.assertEqual(result["artifact"]["kind"], "imported-iso")
        artifact_id = result["artifact"]["id"]
        metadata = AGENT.ARTIFACTS[artifact_id]
        self.assertEqual(metadata["project_id"], "test-project-123")
        self.assertTrue(Path(metadata["path"]).is_file())
        self.assertEqual(AGENT.PROJECT_ARTIFACTS["test-project-123"], artifact_id)
        self.assertEqual(AGENT.sha256_file(Path(metadata["path"])), result["artifact"]["sha256"])
        self.assertTrue((AGENT.ARTIFACTS_DIR / (artifact_id + ".json")).is_file())

        # Simulate a Local Agent process restart: the ISO and its verified
        # project association must be recovered from the local registry.
        AGENT.ARTIFACTS.clear()
        AGENT.PROJECT_ARTIFACTS.clear()
        registry = AGENT.restore_artifact_registry()
        self.assertEqual(registry["restored"], 1)
        self.assertIn(artifact_id, AGENT.ARTIFACTS)
        self.assertEqual(AGENT.PROJECT_ARTIFACTS["test-project-123"], artifact_id)
        self.assertEqual(AGENT.ARTIFACTS[artifact_id]["sha256"], result["artifact"]["sha256"])


class ImportedIsoQemuCommandTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="kerno-qemu-import-test-")
        self.root = Path(self.temp.name)
        self.image = self.root / "imported-bootable.iso"
        make_iso(self.image)
        self.fake_qemu = self.root / "qemu-fake"
        self.fake_qemu.write_text(chr(10).join([
            "#!/usr/bin/env python3",
            "import time",
            "time.sleep(20)",
            "",
        ]), encoding="utf-8")
        self.fake_qemu.chmod(0o755)
        self.project_id = "qemu-import-test"
        self.artifact_id = ("ab" * 16)
        report = AGENT.inspect_iso_image(self.image)
        self.metadata = {
            "id": self.artifact_id,
            "project_id": self.project_id,
            "kind": "imported-iso",
            "name": self.image.name,
            "path": str(self.image),
            "size_bytes": self.image.stat().st_size,
            "sha256": AGENT.sha256_file(self.image),
            "iso_report": report,
            "created_at": 1,
        }
        AGENT.ARTIFACTS[self.artifact_id] = self.metadata
        AGENT.PROJECT_ARTIFACTS[self.project_id] = self.artifact_id

        selected_port = None
        for candidate in range(5901, 5990):
            if AGENT.port_available(candidate) and AGENT.port_available(candidate - 200):
                selected_port = candidate
                break
        if selected_port is None:
            raise unittest.SkipTest("No free QEMU VNC/WebSocket test port is available.")
        self.port = selected_port
        self.payload = {
            "project": {
                "id": self.project_id,
                "name": "Imported ISO test",
                "config": {
                    "architecture": "x86_64",
                    "firmware": "bios",
                    "bootloader": "none",
                    "memory": {"guestMiB": 128},
                    "qemu": {
                        "binary": str(self.fake_qemu),
                        "machine": "q35",
                        "cpuModel": "max",
                        "vcpus": 1,
                        "display": "none",
                        "acceleration": "tcg",
                        "network": "none",
                        "vncPort": self.port,
                    },
                },
                "files": {"README.md": "Imported ISO command test"},
            },
            "buildArtifact": {"id": self.artifact_id},
            "settings": {},
        }

    def tearDown(self):
        AGENT.stop_qemu_process()
        with AGENT.STATE_LOCK:
            AGENT.ARTIFACTS.pop(self.artifact_id, None)
            AGENT.PROJECT_ARTIFACTS.pop(self.project_id, None)
        self.temp.cleanup()

    def test_bootable_import_builds_qemu_cdrom_command(self):
        result = AGENT.start_qemu(self.payload)
        self.assertEqual(result["status"], "running")
        command = AGENT.RUNTIME["command"]
        self.assertIn("-cdrom", command)
        self.assertEqual(command[command.index("-cdrom") + 1], str(self.image))
        self.assertEqual(command[command.index("-boot") + 1], "order=d")
        self.assertEqual(command[command.index("-machine") + 1], "q35")
        self.assertEqual(AGENT.RUNTIME["artifact_id"], self.artifact_id)

    def test_nonbootable_import_is_rejected_before_qemu_launch(self):
        data_image = self.root / "data-only.iso"
        make_iso(data_image, bootable=False)
        data_id = "cd" * 16
        AGENT.ARTIFACTS[data_id] = {
            "id": data_id,
            "project_id": self.project_id,
            "kind": "imported-iso",
            "name": data_image.name,
            "path": str(data_image),
            "size_bytes": data_image.stat().st_size,
            "sha256": AGENT.sha256_file(data_image),
            "iso_report": AGENT.inspect_iso_image(data_image),
            "created_at": 2,
        }
        self.payload["buildArtifact"] = {"id": data_id}
        with self.assertRaisesRegex(RuntimeError, "not marked as an x86 BIOS bootable El Torito image"):
            AGENT.start_qemu(self.payload)
        self.assertIsNone(AGENT.RUNTIME.get("process"))
        AGENT.ARTIFACTS.pop(data_id, None)


class IsoRecognitionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="kerno-iso-test-")
        self.root = Path(self.temp.name)
        self.image = self.root / "synthetic.iso"

    def tearDown(self):
        self.temp.cleanup()

    def test_valid_bios_bootable_iso9660_is_recognized(self):
        make_iso(self.image)
        raw = self.image.read_bytes()
        self.assertEqual(raw[17 * 2048 + 71:17 * 2048 + 75], struct.pack("<I", 19))
        self.assertEqual(raw[19 * 2048], 1)
        self.assertEqual(raw[19 * 2048 + 30:19 * 2048 + 32], bytes((0x55, 0xAA)))
        words = struct.unpack("<16H", raw[19 * 2048:19 * 2048 + 32])
        self.assertEqual(sum(words) & 0xFFFF, 0)
        report = AGENT.inspect_iso_image(self.image)
        self.assertEqual(report["format"], "ISO9660")
        self.assertEqual(report["volumeId"], "KERNO TEST ISO")
        self.assertTrue(report["volumeDescriptorTerminator"])
        self.assertTrue(report["elToritoCatalogValid"])
        self.assertTrue(report["bootableBios"])
        self.assertEqual(report["elToritoPlatform"], "x86 BIOS")
        self.assertEqual(report["sectorSizeBytes"], 2048)
        self.assertEqual(report["sectorCount"], 22)

    def test_iso9660_data_disc_without_boot_entry_is_still_recognized(self):
        make_iso(self.image, bootable=False)
        report = AGENT.inspect_iso_image(self.image)
        self.assertEqual(report["format"], "ISO9660")
        self.assertFalse(report["bootableBios"])
        self.assertIn("not a usable in-range bootable image", report["bootabilityReason"])

    def test_efi_only_catalog_is_not_reported_as_bios_bootable(self):
        make_iso(self.image, platform_id=0xEF)
        report = AGENT.inspect_iso_image(self.image)
        self.assertFalse(report["bootableBios"])
        self.assertEqual(report["elToritoPlatform"], "EFI")

    def test_el_torito_boot_image_load_range_must_fit_inside_iso(self):
        make_iso(self.image, boot_image_lba=21, boot_sector_count=8)
        report = AGENT.inspect_iso_image(self.image)
        self.assertTrue(report["elToritoCatalogValid"])
        self.assertFalse(report["bootableBios"])
        self.assertIn("in-range bootable image", report["bootabilityReason"])
        self.assertEqual(report["bootImageLba"], 21)
        self.assertEqual(report["bootImageSectorCount512"], 8)

    def test_invalid_logical_block_size_is_rejected(self):
        make_iso(self.image, logical_block_size=1024)
        with self.assertRaisesRegex(RuntimeError, "logical block size"):
            AGENT.inspect_iso_image(self.image)

    def test_non_iso_file_is_rejected(self):
        self.image.write_bytes(b"not an iso image" * 1024)
        with self.assertRaises(RuntimeError):
            AGENT.inspect_iso_image(self.image)


if __name__ == "__main__":
    unittest.main()
