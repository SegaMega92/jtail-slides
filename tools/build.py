"""Build a deck offline or initialize a new source directory. Python 3.9+."""
import argparse
import base64
import json
import mimetypes
import re
import shutil
import subprocess
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / ".agents" / "skills"
ASSET = re.compile(r"\{\{asset:([^{}]+)\}\}")


def embed(match, folder):
    name = match[1]
    base = ROOT / "library" if name.startswith("library/") else folder
    path = (ROOT / name if name.startswith("library/") else folder / name).resolve()
    if Path(name).is_absolute() or base.resolve() not in path.parents:
        raise ValueError(f"Asset outside the library or deck: {name}")
    mime = {".svg": "image/svg+xml", ".woff2": "font/woff2"}.get(path.suffix)
    mime = mime or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return "data:" + mime + ";base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def build(name):
    if name == "jtail":
        subprocess.run([sys.executable, str(ROOT / "examples/jtail/build.py")], check=True)
        return
    folder = ROOT / ("starter" if name == "starter" else "decks/" + name)
    config = json.loads((folder / "deck.json").read_text(encoding="utf-8"))
    runtime = (ROOT / "engine/presentation.js").read_text(encoding="utf-8")
    hooks = dict(initScenes="", initArcade="", legacyFields="", storageName="jtail-slides-" + name,
                 downloadName=name + ".html", showScenes=(
                     "document.dispatchEvent(new CustomEvent('slidechange',"
                     "{detail:{index:this.current,slide:this.slides[this.current]}}));"))
    runtime = re.sub(r"@@(\w+)@@", lambda m: hooks[m[1]], runtime)
    pieces = {"title": escape(config["title"]), "runtime": runtime,
              "viewport": (SKILLS / "frontend-slides/viewport-base.css").read_text(encoding="utf-8"),
              "brandStyle": (ROOT / "engine/brand.css").read_text(encoding="utf-8"),
              "fontLicense": (ROOT / "library/fonts/OFL.txt").read_text(encoding="utf-8").replace("--", "—")}
    for key, filename in [("slides", "slides.html"), ("style", "style.css"), ("motion", "motion.js")]:
        pieces[key] = (folder / filename).read_text(encoding="utf-8")
    template = (ROOT / "engine/page.html").read_text(encoding="utf-8")
    page = re.sub(r"@@(\w+)@@", lambda m: pieces[m[1]], template)
    page = ASSET.sub(lambda m: embed(m, folder), page)
    dest = ROOT / "dist" / (name + ".html")
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(page.encode("utf-8"))
    print(dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["new", "build"])
    parser.add_argument("name", help="starter, jtail, or a new lowercase slug")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", args.name):
        parser.error("Use lowercase Latin letters, digits and hyphens")
    try:
        if args.action == "new":
            if args.name in ("starter", "jtail"):
                parser.error("This name is reserved")
            dest = ROOT / "decks" / args.name
            dest.parent.mkdir(exist_ok=True)
            shutil.copytree(ROOT / "starter", dest)
            print(dest)
        else:
            build(args.name)
    except (OSError, KeyError, ValueError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
