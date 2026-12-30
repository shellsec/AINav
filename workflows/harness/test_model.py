"""Offline fixtures for check-model.py. Run python -B workflows/harness/test_model.py."""
from hashlib import sha256
import json
import math
from pathlib import Path
import runpy
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


SCRIPT = Path(__file__).with_name("check-model.py")
verify = runpy.run_path(str(SCRIPT))["verify"]
GOAL = [180, 90, 100]


def fixture(indexed=True, interleaved=False):
    # An unreferenced vertex changes the declared bounds but must not inflate the rendered size.
    points = [(0, 0, 0), (.09, 0, 0), (0, .1, .09)]
    if indexed:
        points.append((1, 2, 3))
    data = bytearray()
    for point in points:
        data.extend(struct.pack("<3f", *point))
        if interleaved:
            data.extend(struct.pack("<3f", 0, 1, 0))
    views = [{"buffer": 0, "byteLength": len(data)}]
    pos = {"bufferView": 0, "componentType": 5126, "count": len(points), "type": "VEC3",
           "min": [0, 0, 0], "max": list(map(max, zip(*points)))}
    attrs = {"POSITION": 0}
    accessors = [pos]
    primitive = {"attributes": attrs}
    if interleaved:
        views[0]["byteStride"] = 24
        attrs["NORMAL"] = 1
        accessors.append({"bufferView": 0, "byteOffset": 12, "componentType": 5126,
                          "count": len(points), "type": "VEC3"})
    if indexed:
        views.append({"buffer": 0, "byteOffset": len(data), "byteLength": 6})
        primitive["indices"] = len(accessors)
        accessors.append({"bufferView": 1, "componentType": 5123, "count": 3, "type": "SCALAR"})
        data.extend(struct.pack("<3H", 0, 1, 2))
    doc = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}],
           "nodes": [{"mesh": 0, "scale": [2, 1, 1]}], "meshes": [{"primitives": [primitive]}],
           "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(data)}]}
    return doc, data


def glb(doc, data):
    def chunk(kind, payload, pad):
        payload += pad * (-len(payload) % 4)
        return struct.pack("<I4s", len(payload), kind) + payload
    body = chunk(b"JSON", json.dumps(doc).encode(), b" ") + chunk(b"BIN\0", bytes(data), b"\0")
    return struct.pack("<4sII", b"glTF", 2, 12+len(body)) + body


class StaticModel(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "sample.glb"

    def run_check(self, raw, goal=GOAL, tolerance=1):
        self.path.write_bytes(raw)
        return verify(self.path, goal, tolerance)

    def reject(self, raw):
        report = self.run_check(raw)
        self.assertEqual(report["status"], "blocked", report)
        self.assertFalse(report["ok"])
        self.assertTrue(report["errors"])

    def test_indexed_nonindexed_and_interleaved(self):
        for indexed in (False, True):
            for interleaved in (False, True):
                with self.subTest(indexed=indexed, interleaved=interleaved):
                    raw = glb(*fixture(indexed, interleaved))
                    result = self.run_check(raw)
                    self.assertTrue(result["ok"], result)
                    self.assertEqual(result["vertices"], 3)
                    self.assertEqual(result["triangles"], 1)
                    self.assertEqual(result["sha256"], sha256(raw).hexdigest())
                    self.assertEqual(self.path.read_bytes(), raw)

    def test_transformed_instances_and_axes(self):
        doc, data = fixture()
        half = math.sqrt(.5)
        doc["nodes"] = [{"children": [1, 2], "translation": [1, 2, 3], "rotation": [0, 0, half, half]},
                        {"mesh": 0, "matrix": [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]},
                        {"mesh": 0, "translation": [.3, 0, 0], "scale": [-1, 1, 1]}]
        report = self.run_check(glb(doc, data), [100, 90, 300], .001)
        self.assertTrue(report["ok"], report)
        self.assertEqual([report[k] for k in ("meshes", "instances", "triangles")], [1, 2, 2])

    def test_rotated_triangle_not_rotated_local_box(self):
        doc, data = fixture(False)
        doc["nodes"][0] = {"mesh": 0, "rotation": [0, 0, math.sin(math.pi/8), math.cos(math.pi/8)]}
        self.assertTrue(self.run_check(glb(doc, data), [190/math.sqrt(2), 90, 100/math.sqrt(2)], .001)["ok"])

    def test_bad_header_truncation_and_extra_data(self):
        doc, data = fixture()
        raw = glb(doc, data)
        for invalid in (b"", raw[:16], raw[:-1], raw+b"junk", b"glTF\1"+raw[5:],
                        raw.replace(b"BIN\0", b"TEXT"), raw[:-1]+b"X"):
            self.reject(invalid)
        data.extend(b"extra data")
        doc["buffers"][0]["byteLength"] = len(data)
        self.reject(glb(doc, data))

    def test_invalid_references_and_unsupported_features(self):
        changes = [
            lambda d: d.update(animations=[{}]),
            lambda d: d["buffers"][0].update(uri="file:///example.bin"),
            lambda d: d.update(images=[{"uri": "https://example.invalid"}]),
            lambda d: d["asset"].update(generator="https://example.invalid"),
            lambda d: d["nodes"][0].update(extras={"script": "fixture"}),
            lambda d: d.update(extensionsUsed=["EXT_unknown"]),
            lambda d: d["meshes"][0]["primitives"][0].update(mode=1),
            lambda d: d["nodes"][0].update(mesh=-1),
            lambda d: d["nodes"][0].update(children=[0]),
            lambda d: d["nodes"][0].update(rotation=[0, 0, 0, 5]),
            lambda d: d["accessors"][0].update(count=9),
            lambda d: d["accessors"][0].update(max=[.09, .1, .09]),
            lambda d: d["accessors"][0].update(bufferView=True),
            lambda d: d["bufferViews"][0].update(byteStride=11),
            lambda d: d["bufferViews"][0].update(byteOffset=100),
        ]
        for n, mutate in enumerate(changes):
            with self.subTest(case=n):
                doc, data = fixture()
                mutate(doc)
                self.reject(glb(doc, data))

    def test_invalid_numeric_values_and_indices(self):
        doc, data = fixture()
        self.reject(glb(doc, data[:-2]+b"\x04\0"))
        self.reject(glb(doc, struct.pack("<f", float("nan"))+data[4:]))
        for expected, tolerance in [([180, 100, 90], 1), (GOAL, -1), (GOAL, math.inf), ([180, 90, math.nan], 1)]:
            self.assertFalse(self.run_check(glb(doc, data), expected, tolerance)["ok"])

    def test_cli_json_exit_and_tolerance(self):
        self.path.write_bytes(glb(*fixture()))
        for tolerance, code in (("1", 0), ("0.1", 1)):
            proc = subprocess.run([sys.executable, "-B", str(SCRIPT), str(self.path), "--size-mm",
                                   "180.5", "90", "100", "--tolerance-mm", tolerance, "--json"],
                                  timeout=10, capture_output=True)
            self.assertEqual(proc.returncode, code, proc.stderr)
            result = json.loads(proc.stdout)
            self.assertEqual(result["ok"], code == 0)
            self.assertTrue(result["humanReviewRequired"])
            self.assertAlmostEqual(result["sizeMm"][0], 180, places=4)


if __name__ == "__main__":
    unittest.main(verbosity=2)
