"""Validate the two Figma snapshots and render an offline gallery."""
import argparse
import json
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "library/icons"


def signature(records):
    value = 2166136261
    entries = sorted(item["id"] + "|" + item["name"] for item in records)
    utf16 = "\n".join(entries).encode("utf-16-le")
    for i in range(0, len(utf16), 2):
        value ^= int.from_bytes(utf16[i:i + 2], "little")
        value = (value * 16777619) & 0xffffffff
    return f"{value:08x}"


def render():
    entries = json.loads((ICONS / "index.json").read_text(encoding="utf-8"))
    sections = json.loads((ICONS / "sections.json").read_text(encoding="utf-8"))
    groups = {"80:1651": "pixelarticons", "80:15622": "best-practices"}
    ids, files, keys = set(), set(), set()
    if {s["id"] for s in sections} != set(groups):
        raise ValueError("Expected both Figma sections")
    for item in entries:
        name, section, path = item["name"], item["section"], item["file"]
        svg = (ICONS / path).resolve()
        if svg.parent != ICONS / section or section not in groups.values() or not name or svg.suffix != ".svg":
            raise ValueError(f"Invalid icon path: {path}")
        if item["id"] in ids or path.casefold() in keys:
            raise ValueError(f"Duplicate icon: {path}")
        ids.add(item["id"])
        files.add(path)
        keys.add(path.casefold())
        node = ET.parse(svg).getroot()
        if node.tag != "{http://www.w3.org/2000/svg}svg" or node.get("viewBox") != item["viewBox"] or not len(node):
            raise ValueError(f"Invalid SVG: {path}")
    if files != {str(p.relative_to(ICONS).as_posix()) for p in ICONS.glob("*/*.svg")}:
        raise ValueError("SVG files and index differ")
    for section in sections:
        records = [r for r in entries if r["section"] == groups[section["id"]]]
        if len(records) != section["count"] or signature(records) != section["signature"]:
            raise ValueError(f"Figma snapshot differs: {section['name']}")
    template = (ROOT / "tools/gallery.html").read_text(encoding="utf-8")
    data = json.dumps(entries, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return template.replace("@@index@@", data), len(entries)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare with the committed gallery")
    args = parser.parse_args()
    source, count = render()
    dest = ICONS / "index.html"
    if args.check:
        if dest.read_text(encoding="utf-8") != source:
            parser.exit(1, "Gallery is stale. Run python3 tools/catalog.py\n")
    else:
        dest.write_bytes(source.encode("utf-8"))
    print(f"{count} SVG · both Figma sections verified")


if __name__ == "__main__":
    main()
