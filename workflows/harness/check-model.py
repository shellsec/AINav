"""Offline size check for self-contained Blender GLB exports. No rendering or URI loading.
python check-model.py model.glb --size-mm 180 90 100 --tolerance-mm 1 --json
Scope: one static scene, triangles, no images, extras, scripts or non-material extensions.
glTF 2.0: https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import struct
import sys

MIB = 1024 * 1024
IDENTITY = ((1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0))
MATERIALS = {"KHR_materials_" + k for k in
             ("clearcoat", "emissive_strength", "ior", "specular", "transmission", "unlit")}
# Only fields used by static core meshes and scalar/color PBR materials.
FIELDS = MATERIALS | set("""
asset version minVersion generator copyright name scene scenes nodes mesh meshes primitives attributes
material materials children matrix translation rotation scale indices mode buffer buffers bufferView
bufferViews byteLength byteOffset byteStride target accessors count componentType type normalized min max
extensions extensionsUsed extensionsRequired pbrMetallicRoughness baseColorFactor metallicFactor
roughnessFactor doubleSided emissiveFactor alphaMode alphaCutoff clearcoatFactor clearcoatRoughnessFactor
emissiveStrength ior specularFactor specularColorFactor transmissionFactor POSITION NORMAL TANGENT
""".split())
SCOPE = ("仅检查单场景、无贴图的静态三角网格。按实际引用的顶点和场景变换计算外包尺寸。"
         "未核验材质观感、拓扑可制造性、源文件或授权，不能替代安全扫描和人工验收。")


class Rejected(ValueError):
    pass


def check(ok, message="模型结构或字段不符合此交付规格。"):
    if not ok:
        raise Rejected(message)


def uint(value):
    check(type(value) is int and value >= 0, "索引、长度或偏移量无效。")
    return value


def ref(array, index):
    check(uint(index) < len(array), "模型内的引用越界。")
    return array[index]


def vector(values, length):
    check(isinstance(values, (tuple, list)) and len(values) == length and
          all(type(x) in (float, int) and math.isfinite(x) for x in values), "向量或尺寸数值无效。")
    return values


def unique(pairs):
    obj = dict(pairs)
    check(len(obj) == len(pairs), "JSON 含重复字段。")
    return obj


def inspect(value):
    if isinstance(value, dict):
        for k, child in value.items():
            check(k in FIELDS or re.fullmatch(r"(?:COLOR|TEXCOORD)_\d+", k),
                  "拒绝外部资源、脚本、自定义数据和不支持的字段。")
            if k in ("extensionsUsed", "extensionsRequired", "extensions"):
                check(isinstance(child, dict if k == "extensions" else list) and set(child) <= MATERIALS,
                      "含不支持的扩展。")
            inspect(child)
    elif isinstance(value, list):
        for item in value:
            inspect(item)
    elif isinstance(value, str):
        check(not re.search(r"(?i)//|\\\\|(?:data|file|javascript|vbscript):|[<>\x00-\x1f]", value),
              "拒绝 URL、嵌入式资源和标记。")
    elif type(value) in (int, float):
        check(math.isfinite(value), "JSON 数值异常。")


def unpack(raw):
    check(struct.unpack_from("<4sII", raw) == (b"glTF", 2, len(raw)), "GLB 文件头、版本或长度错误。")
    pos = 12
    chunks = []
    for kind in (b"JSON", b"BIN\0"):
        length, tag = struct.unpack_from("<I4s", raw, pos)
        pos += 8
        check(tag == kind and length and not length % 4 and pos + length <= len(raw), "GLB 块缺失或损坏。")
        chunks.append(memoryview(raw)[pos:pos+length])
        pos += length
    check(pos == len(raw) and len(chunks[0]) <= 8*MIB, "存在额外数据或 JSON 超出上限。")
    doc = json.loads(chunks[0].tobytes().decode("utf8"), object_pairs_hook=unique)
    inspect(doc)
    allowed = {"asset", "scene", "scenes", "nodes", "meshes", "accessors", "bufferViews", "buffers",
               "materials", "extensionsUsed", "extensionsRequired"}
    check(set(doc) <= allowed and doc["asset"]["version"] == "2.0",
          "只接受 glTF 2.0 静态网格，不含动画、骨骼、贴图或其他资源。")
    for key in ("nodes", "scenes", "meshes", "accessors", "buffers", "bufferViews"):
        check(isinstance(doc[key], list) and doc[key] and all(isinstance(x, dict) for x in doc[key]))
    check(len(doc["buffers"]) == len(doc["scenes"]) == 1 and uint(doc.get("scene", 0)) == 0,
          "需提供一个场景和一个内部缓冲区。")
    size = uint(doc["buffers"][0]["byteLength"])
    check(0 <= len(chunks[1])-size <= 3 and not any(chunks[1][size:]), "BIN 块长度或补齐字节错误。")
    return doc, chunks[1][:size]


def local(node):
    check(set(node) <= {"name", "mesh", "children", "matrix", "translation", "rotation", "scale"},
          "只接受静态节点。")
    if "matrix" in node:
        check(not {"translation", "rotation", "scale"}.intersection(node), "矩阵和 TRS 不可同时使用。")
        m = vector(node["matrix"], 16)
        check(m[3::4] == [0, 0, 0, 1], "需提供仿射矩阵。")
        return [m[i::4] for i in range(3)]  # glTF stores columns
    t = vector(node.get("translation", [0]*3), 3)
    s = vector(node.get("scale", [1]*3), 3)
    x, y, z, w = q = vector(node.get("rotation", [0, 0, 0, 1]), 4)
    check(abs(sum(v*v for v in q)-1) < 1e-5, "旋转四元数未归一化。")
    r = ((1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)),
         (2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)),
         (2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)))
    return [[row[j]*s[j] for j in range(3)] + [t[i]] for i, row in enumerate(r)]


def compose(parent, child):
    return [[sum(row[k]*child[k][j] for k in range(3)) + (row[3] if j == 3 else 0)
             for j in range(4)] for row in parent]


def measure(doc, data):
    seen, meshes, accessors, views = set(), set(), set(), set()
    bounds = [[math.inf]*3, [-math.inf]*3]
    vertices = triangles = instances = reads = 0
    unused = bytearray(data)

    def stream(index, attr):
        nonlocal reads
        a = ref(doc["accessors"], index)
        accessors.add(index)
        v = ref(doc["bufferViews"], a["bufferView"])
        views.add(a["bufferView"])
        check("sparse" not in a and uint(v["buffer"]) == 0, "不支持稀疏或外部数据。")
        kind, shape, count = uint(a["componentType"]), a["type"], uint(a["count"])
        reads += count
        check(count and reads <= 20000000, "数据为空或超出本工具的计算上限。")
        if attr == "indices":
            check(kind in (5121, 5123, 5125) and shape == "SCALAR" and "byteStride" not in v)
        else:
            check(kind == 5126 and shape in {"POSITION": ("VEC3",), "NORMAL": ("VEC3",),
                  "TANGENT": ("VEC4",), "TEXCOORD": ("VEC2",), "COLOR": ("VEC3", "VEC4")}[attr],
                  "顶点需为未压缩浮点属性。")
        check(a.get("normalized", False) is False)
        length = 1 if shape == "SCALAR" else int(shape[-1])
        fmt = struct.Struct("<" + {5121:"B", 5123:"H", 5125:"I", 5126:"f"}[kind]*length)
        start, size = uint(v.get("byteOffset", 0)), uint(v["byteLength"])
        offset, stride = uint(a.get("byteOffset", 0)), uint(v.get("byteStride", fmt.size))
        check(stride >= fmt.size and ("byteStride" not in v or (stride <= 252 and stride % 4 == 0)))
        align = fmt.size // length
        check(start % align == offset % align == 0 and start+size <= len(data) and
              offset + (count-1)*stride + fmt.size <= size, "顶点或索引偏移越界或未对齐。")
        # Account for all attribute bytes, including interleaved streams. Only zero padding may remain.
        for byte in range(fmt.size):
            first = start+offset+byte
            unused[first:first+count*stride:stride] = bytes(count)
        return count, (fmt.unpack_from(data, start+offset+i*stride) for i in range(count))

    def primitive(p, world):
        nonlocal vertices, triangles
        check(uint(p.get("mode", 4)) == 4 and "targets" not in p, "仅支持静态三角形。")
        if "material" in p:
            ref(doc.get("materials", []), p["material"])
        attrs = p["attributes"]
        count, points = stream(attrs["POSITION"], "POSITION")
        for name, index in attrs.items():
            if name == "POSITION":
                continue
            n, values = stream(index, name.split("_")[0])
            check(n == count and all(math.isfinite(x) for value in values for x in value), "顶点属性异常。")
        used = bytearray(count)
        total = count
        if "indices" in p:
            total, indices = stream(p["indices"], "indices")
            restart = {5121:255, 5123:65535, 5125:4294967295}[doc["accessors"][p["indices"]]["componentType"]]
            for (idx,) in indices:
                check(idx < count and idx != restart, "三角形顶点索引无效。")
                used[idx] = 1
        else:
            used[:] = b"\1"*count
        check(total % 3 == 0, "三角形顶点数不完整。")
        triangles += total//3
        vertices += sum(used)
        lo, hi = [math.inf]*3, [-math.inf]*3
        for i, point in enumerate(points):
            for axis, value in enumerate(point):
                check(math.isfinite(value), "顶点含非有限值。")
                lo[axis], hi[axis] = min(lo[axis], value), max(hi[axis], value)
            if used[i]:
                x, y, z = point
                for axis, (a, b, c, d) in enumerate(world):
                    value = a*x+b*y+c*z+d
                    check(math.isfinite(value))
                    bounds[0][axis] = min(bounds[0][axis], value)
                    bounds[1][axis] = max(bounds[1][axis], value)
        accessor = doc["accessors"][attrs["POSITION"]]
        for key, actual in (("min", lo), ("max", hi)):
            declared = vector(accessor[key], 3)
            check(all(math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-8) for a, b in zip(actual, declared)),
                  "声明范围与实际顶点不一致。")

    stack = [(root, IDENTITY) for root in doc["scenes"][0]["nodes"]]
    while stack:
        index, parent = stack.pop()
        node = ref(doc["nodes"], index)
        check(index not in seen, "场景节点重复引用或存在环。")
        seen.add(index)
        world = compose(parent, local(node))
        stack.extend((child, world) for child in node.get("children", []))
        if "mesh" in node:
            mesh = ref(doc["meshes"], node["mesh"])
            meshes.add(node["mesh"])
            instances += 1
            check(mesh["primitives"] and "weights" not in mesh)
            for p in mesh["primitives"]:
                primitive(p, world)
    for ids, key in [(seen, "nodes"), (meshes, "meshes"), (views, "bufferViews"), (accessors, "accessors")]:
        check(len(ids) == len(doc[key]), "存在未使用的节点、网格或数据引用。")
    check(not any(unused), "BIN 含未由网格引用的额外数据。")
    size = vector([(bounds[1][i] - bounds[0][i])*1000 for i in (0, 2, 1)], 3)
    check(vertices and triangles and min(size) > 0, "三维模型没有有效的立体外包尺寸。")
    return dict(sizeMm=size, meshes=len(meshes), instances=instances, vertices=vertices, triangles=triangles)


def verify(path, expected=None, tolerance=1):
    result = dict(ok=False, status="blocked", humanReviewRequired=True, axes="X Z Y", errors=[], notes=[SCOPE])
    try:
        if expected is not None:
            check(min(vector(expected, 3)) > 0, "所需尺寸必须为正值。")
            result["expectedMm"] = expected
        check(math.isfinite(tolerance) and tolerance >= 0, "容差必须是非负有限值。")
        result["toleranceMm"] = tolerance
        path = Path(path)
        check(not str(path).startswith(("//", "\\\\")) and path.suffix.lower() == ".glb" and
              not path.is_symlink() and path.is_file(), "请提供本地普通 GLB 文件。")
        check(0 < path.stat().st_size <= 96*MIB, "模型为空或超过 96 MiB。")
        with path.open("rb") as f:
            raw = f.read(96*MIB + 1)
        check(len(raw) <= 96*MIB)
        result.update(sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw))
        result.update(measure(*unpack(raw)))
        size = result["sizeMm"]
        if expected is not None:
            check(all(abs(a-b) <= tolerance for a, b in zip(size, expected)), "实测尺寸超出指定容差。")
        else:
            result["notes"].append("未指定 --size-mm，未比对订单尺寸。")
        result["sizeMm"] = [round(x, 6) for x in size]
        result.update(ok=True, status="machine_pass")
    except Rejected as exc:
        result["errors"].append(str(exc))
    except (OSError, ValueError, TypeError, KeyError, AttributeError, IndexError, struct.error,
            RecursionError, OverflowError):
        result["errors"].append("GLB 文件不可读、字段缺失或格式不受支持。")
    return result


def main():
    parser = argparse.ArgumentParser(description="离线校验静态 GLB 2.0 的网格与场景尺寸。")
    parser.add_argument("model")
    parser.add_argument("--size-mm", type=float, nargs=3, metavar=("宽X", "深Z", "高Y"))
    parser.add_argument("--tolerance-mm", type=float, default=1)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    result = verify(args.model, args.size_mm, args.tolerance_mm)
    if args.json:
        print(json.dumps(result, ensure_ascii=True, allow_nan=False))
    else:
        print("技术检查通过 · 待人审" if result["ok"] else "技术检查未通过")
        if "sizeMm" in result:
            print("宽 × 深 × 高 (mm)", *result["sizeMm"])
        print(*result["errors"], SCOPE, sep="\n")
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
