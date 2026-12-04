import importlib.util
import os
import struct
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
DATA_ROOT = tempfile.TemporaryDirectory(prefix="kerno-local-agent-test-")
os.environ["KERNO_DATA_DIR"] = DATA_ROOT.name
SPEC = importlib.util.spec_from_file_location("kerno_local_agent_under_test", REPO / "local-agent" / "local_agent.py")
AGENT = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(AGENT)


def make_iso(path: Path, *, bootable: bool = True, platform_id: int = 0) -> None:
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
    struct.pack_into("<H", default_entry, 6, 1)
    struct.pack_into("<I", default_entry, 8, 20)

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


class IsoRecognitionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="kerno-iso-test-")
        self.root = Path(self.temp.name)
        self.image = self.root / "synthetic.iso"

    def tearDown(self):
        self.temp.cleanup()

    def test_valid_bios_bootable_iso9660_is_recognized(self):
        make_iso(self.image)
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
        self.assertIn("not a usable bootable image", report["bootabilityReason"])

    def test_efi_only_catalog_is_not_reported_as_bios_bootable(self):
        make_iso(self.image, platform_id=0xEF)
        report = AGENT.inspect_iso_image(self.image)
        self.assertFalse(report["bootableBios"])
        self.assertEqual(report["elToritoPlatform"], "EFI")

    def test_non_iso_file_is_rejected(self):
        self.image.write_bytes(b"not an iso image" * 1024)
        with self.assertRaises(RuntimeError):
            AGENT.inspect_iso_image(self.image)


if __name__ == "__main__":
    unittest.main()
