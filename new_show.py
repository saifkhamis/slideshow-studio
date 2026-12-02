"""Create a slideshow from a small JSON spec (the server must be running).

Usage: python3 new_show.py examples/spec.json        -> prints the editor URL

Handy for AI agents (Claude Code, Codex, ...): have the agent write the spec, run this,
then open the link and finish the slideshow by hand.

Photo refs:
  "photo:<file>"     a file in library/photos/   (your own photos)
  "pexels:<id>"      a Pexels photo you already saved from the Stock tab (library/pexels/<id>-*.jpg)
  "screen:<file>"    a file in library/screens/  (fit on a dark background, not cropped)
  "media:<file>"     a file in data/media/       (uploads)
  {"template": "<name>"}                         any template you saved in the editor
"""
import glob, json, os, sys, urllib.parse, urllib.request, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIB = HERE / "library"
BASE = "http://localhost:" + os.environ.get("STUDIO_PORT", "5177")
u = lambda p: p + "_" + uuid.uuid4().hex[:8]


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def find(folder, name):
    p = folder / name
    if p.is_file():
        return p
    hits = sorted(glob.glob(str(folder / (glob.escape(name) + ".*"))))
    if not hits:
        sys.exit(f"{name!r} not found in {folder.relative_to(HERE)}/")
    return Path(hits[0])


def resolve(ref):
    kind, _, name = ref.partition(":")
    q = urllib.parse.quote
    if kind == "pexels":
        hits = glob.glob(str(LIB / "pexels" / f"{name}-*.jpg"))
        if not hits:
            sys.exit(f"pexels {name} is not in library/pexels (pick it once in the Stock tab first)")
        return "/files/pexels/" + q(os.path.basename(hits[0])), False
    if kind == "photo":
        return "/files/photos/" + q(find(LIB / "photos", name).name), False
    if kind == "screen":
        return "/files/screens/" + q(find(LIB / "screens", name).name), True
    if kind == "media":
        return "/files/media/" + q(find(HERE / "data" / "media", name).name), False
    sys.exit(f"unknown photo ref {ref!r} (use photo:, pexels:, screen: or media:)")


def fresh(slide):
    slide = json.loads(json.dumps(slide))
    slide["id"] = u("sld")
    for l in slide["layers"]:
        l["id"] = u(l["type"][:3])
    return slide


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    spec = json.loads(Path(sys.argv[1]).read_text())
    templates = {t["name"].lower(): t["slide"] for t in call("GET", "/api/templates")}
    slides = []
    for s in spec["slides"]:
        if "template" in s:
            t = templates.get(s["template"].lower())
            if not t:
                sys.exit(f"no template {s['template']!r} (save it from the editor's Templates button first)")
            sl = fresh(t)
            sl["note"] = s.get("note", "")
        else:
            src, screen = resolve(s["photo"])
            sl = {"id": u("sld"), "note": s.get("note", ""),
                  "background": {"type": "color", "color": "#0E0E12" if screen else "#000000"},
                  "layers": [{"id": u("img"), "type": "image", "name": s.get("name", s["photo"].split(":")[-1][:30]),
                              "src": src, "x": 0, "y": 0, "w": 1080, "h": 1920,
                              "fit": "contain" if screen else "cover", "focus_x": s.get("focus_x", 50),
                              "focus_y": s.get("focus_y", 50), "zoom": s.get("zoom", 1), "radius": 0,
                              "opacity": 1, "visible": True}]}
        slides.append(sl)
    show = call("POST", "/api/slideshows", {k: spec.get(k, "") for k in ("title", "caption", "hashtags", "set_folder")} | {"slides": slides})
    print(f"{BASE}/#/edit/{show['id']}")


if __name__ == "__main__":
    main()
