"""Rebuild the reference and starter, check single-file resources and library integrity."""
import hashlib
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from catalog import render, ICONS, ROOT


class Deck(HTMLParser):
    def __init__(self):
        super().__init__()
        self.slides = 0
        self.resource_errors = []
        self.styles = []
        self.in_style = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.in_style = tag == "style"
        if attrs.get("style"):
            self.styles.append(attrs["style"])
        if tag == "section" and "slide" in attrs.get("class", "").split():
            self.slides += 1
        for attr in ("src", "poster", "xlink:href", "href"):
            if attr not in attrs or (attr == "href" and tag in ("a", "area")):
                continue
            if not attrs[attr].startswith(("data:", "#")):
                self.resource_errors.append((tag, attr, attrs[attr][:100]))


    def handle_data(self, data):
        if self.in_style:
            self.styles.append(data)

    def handle_endtag(self, tag):
        if tag == "style":
            self.in_style = False


def check_deck(path, expected=None):
    page = path.read_text(encoding="utf-8")
    deck = Deck()
    deck.feed(page)
    if deck.resource_errors or deck.slides == 0 or (expected and deck.slides != expected):
        raise ValueError(f"{path.name}: slides={deck.slides}, assets={deck.resource_errors}")
    if re.search(r"@@[\w-]+@@|\{\{asset:|@import\s+(?:url|['\"])", page):
        raise ValueError(f"{path.name}: unresolved include")
    for url in re.findall(r"url\(\s*['\"]?([^'\")\s]+)", "\n".join(deck.styles), re.I):
        if not url.startswith(("data:", "#", "var(")):
            raise ValueError(f"{path.name}: CSS resource {url[:100]}")
    print(f"{path.name}: {deck.slides} slides")


def main():
    for name in ("jtail", "starter"):
        subprocess.run([sys.executable, str(ROOT / "tools/build.py"), "build", name], check=True)
    reference = ROOT / "examples/jtail/presentation.html"
    output = ROOT / "dist/jtail.html"
    if output.read_bytes() != reference.read_bytes():
        raise ValueError("Rebuild differs from the approved reference")
    print("Reference SHA-256:", hashlib.sha256(output.read_bytes()).hexdigest())
    check_deck(output, 8)
    check_deck(ROOT / "dist/starter.html", 2)
    for name in sys.argv[1:]:
        check_deck(Path(name))
    gallery, count = render()
    if (ICONS / "index.html").read_text(encoding="utf-8") != gallery:
        raise ValueError("Stale gallery")
    print(f"{count} SVG icons, both section signatures and offline gallery verified")


if __name__ == "__main__":
    main()
