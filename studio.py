#!/usr/bin/env python3
"""Slideshow Studio command line: lets you or a coding agent drive the editor.

  python3 studio.py start                     start the editor (http://localhost:5177) if it isn't running
  python3 studio.py stop                      stop it
  python3 studio.py set-key <PEXELS_KEY>      save a Pexels API key (or set PEXELS_API_KEY / .env)
  python3 studio.py photos                    list library photos as refs you can use in a spec
  python3 studio.py stock "<query>" [page]    search Pexels (portrait), prints pexels:<id> refs
  python3 studio.py new <spec.json>           create a slideshow from a spec, prints its editor link
  python3 studio.py list                      list slideshows (id, slides, title)
  python3 studio.py get <id>                  print a slideshow's JSON
  python3 studio.py preview <id> [out.jpg]    render all slides side by side into one image
  python3 studio.py templates                 list saved templates

Every command except preview starts the editor first if it isn't running. See AGENTS.md for the spec format.
"""
import glob, json, os, signal, subprocess, sys, time, urllib.error, urllib.parse, urllib.request, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIB = HERE / "library"
DATA = HERE / "data"
PORT = os.environ.get("STUDIO_PORT", "5177")
BASE = f"http://localhost:{PORT}"
W, H = 1080, 1920
uid = lambda p: p + "_" + uuid.uuid4().hex[:8]


# ---------- server ----------
def up():
    try:
        urllib.request.urlopen(BASE + "/api/config", timeout=1)
        return True
    except Exception:
        return False


def start(quiet=False):
    if up():
        if not quiet:
            print(f"Studio is running: {BASE}")
        return
    DATA.mkdir(exist_ok=True)
    log = open(DATA / "server.log", "a")
    proc = subprocess.Popen([sys.executable, str(HERE / "server.py")], cwd=HERE, stdout=log, stderr=log,
                            stdin=subprocess.DEVNULL, start_new_session=True)
    (DATA / "server.pid").write_text(str(proc.pid))
    for _ in range(50):
        if up():
            print(f"Studio started: {BASE}  (log: data/server.log)")
            return
        if proc.poll() is not None:
            sys.exit("Studio failed to start, see data/server.log (is Pillow installed? pip install -r requirements.txt)")
        time.sleep(0.2)
    sys.exit("Studio did not answer in 10 s, see data/server.log")


def stop():
    pid_file = DATA / "server.pid"
    if pid_file.exists():
        try:
            os.kill(int(pid_file.read_text()), signal.SIGTERM)
            print("Studio stopped")
        except (ProcessLookupError, ValueError):
            print("Studio was not running")
        pid_file.unlink()
    else:
        print("No server started by studio.py (stop it with Ctrl+C where you ran it)")


def call(method, path, body=None, raw=None, headers=None):
    start(quiet=True)
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    h = headers or ({"Content-Type": "application/json"} if body is not None else {})
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"{method} {path} failed: {e.read().decode()[:300]}")


# ---------- photo refs ----------
def find(folder, name):
    p = folder / name
    if p.is_file():
        return p
    hits = sorted(glob.glob(str(folder / (glob.escape(name) + ".*"))))
    if not hits:
        sys.exit(f"{name!r} not found in {folder.relative_to(HERE)}/ (run: python3 studio.py photos)")
    return Path(hits[0])


def upload(raw, name):
    return call("POST", "/api/upload", raw=raw, headers={"x-file-name": urllib.parse.quote(name)})["url"]


def resolve(ref):
    """Photo ref -> (url the editor serves, is_screenshot)."""
    kind, _, name = ref.partition(":")
    q = urllib.parse.quote
    if kind == "pexels":
        hits = glob.glob(str(LIB / "pexels" / f"{name}-*.jpg"))
        if hits:
            return "/files/pexels/" + q(os.path.basename(hits[0])), False
        return call("POST", "/api/pexels/save", {"id": int(name), "alt": ""})["url"], False
    if kind == "photo":
        return "/files/photos/" + q(find(LIB / "photos", name).name), False
    if kind == "screen":
        return "/files/screens/" + q(find(LIB / "screens", name).name), True
    if kind == "media":
        return "/files/media/" + q(find(DATA / "media", name).name), False
    if kind == "file":
        p = Path(name).expanduser()
        if not p.is_file():
            sys.exit(f"file not found: {p}")
        return upload(p.read_bytes(), p.name), False
    if kind in ("http", "https"):
        req = urllib.request.Request(ref, headers={"User-Agent": "slideshow-studio/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return upload(r.read(), Path(urllib.parse.urlparse(ref).path).name or "web.jpg"), False
    sys.exit(f"unknown photo ref {ref!r}: use pexels:<id>, photo:<name>, screen:<name>, file:<path> or a https:// URL")


# ---------- spec -> slides ----------
TEXT_STYLES = {
    # classic: white bold text with a soft shadow, readable on photos
    "classic": {"color": "#FFFFFF", "weight": 800, "shadow": True, "box": False},
    # box: black text on white rounded boxes (TikTok's boxed style)
    "box": {"color": "#000000", "weight": 700, "shadow": False, "box": True, "boxColor": "#FFFFFF"},
    # plain: white text, no shadow (for solid or gradient backgrounds)
    "plain": {"color": "#FFFFFF", "weight": 800, "shadow": False, "box": False},
}


def text_layer(s):
    style = TEXT_STYLES.get(s.get("text_style", "classic"))
    if style is None:
        sys.exit(f"text_style must be one of {', '.join(TEXT_STYLES)}")
    size = s.get("text_size", 64)
    h = s.get("text_h", 420)
    cy = H * s.get("text_y", 30) / 100  # centre of the text block, % from the top
    y = max(int(H * 0.10), min(int(cy - h / 2), int(H * 0.80) - h))  # keep inside TikTok's safe area
    L = {"id": uid("txt"), "type": "text", "name": "text", "text": s["text"], "x": 110, "y": y, "w": 860, "h": h,
         "size": size, "accent": s.get("accent", "#22C55E"), "align": s.get("text_align", "center"),
         "valign": "middle", "font": s.get("font", "system"), "lineHeight": 1.2, "boxPad": 24, "boxRadius": 18,
         "opacity": 1, "visible": True}
    L.update(style)
    if "text_color" in s:
        L["color"] = s["text_color"]
    return L


def build_slide(s, templates):
    if "template" in s:
        t = templates.get(s["template"].lower())
        if not t:
            sys.exit(f"no template named {s['template']!r} (run: python3 studio.py templates)")
        sl = json.loads(json.dumps(t))
        sl["id"] = uid("sld")
        for l in sl["layers"]:
            l["id"] = uid(l["type"][:3])
        sl["note"] = s.get("note", "")
        return sl
    sl = {"id": uid("sld"), "note": s.get("note", ""), "layers": [],
          "background": {"type": "color", "color": s.get("background", "#000000")}}
    if isinstance(s.get("background"), list):
        stops = s["background"]
        sl["background"] = {"type": "gradient", "angle": 180,
                            "stops": [{"c": c, "p": i / max(1, len(stops) - 1)} for i, c in enumerate(stops)]}
    if s.get("photo"):
        src, screen = resolve(s["photo"])
        if screen and "background" not in s:
            sl["background"]["color"] = "#0E0E12"
        sl["layers"].append({"id": uid("img"), "type": "image", "name": s["photo"].split(":")[-1][:30], "src": src,
                             "x": 0, "y": 0, "w": W, "h": H, "fit": "contain" if screen else "cover",
                             "focus_x": s.get("focus_x", 50), "focus_y": s.get("focus_y", 50),
                             "zoom": s.get("zoom", 1), "radius": 0, "opacity": 1, "visible": True})
    if s.get("text"):
        sl["layers"].append(text_layer(s))
        sl["note"] = sl["note"] or s["text"].replace("[[", "").replace("]]", "")
    return sl


def new(spec_path):
    spec = json.loads(Path(spec_path).read_text())
    templates = {t["name"].lower(): t["slide"] for t in call("GET", "/api/templates")}
    slides = [build_slide(s, templates) for s in spec["slides"]]
    body = {k: spec.get(k, "") for k in ("title", "caption", "hashtags")}
    body["title"] = body["title"] or "Untitled slideshow"
    show = call("POST", "/api/slideshows", {**body, "slides": slides})
    print(f"Created {show['id']} ({len(slides)} slides): {BASE}/#/edit/{show['id']}")
    return show["id"]


# ---------- preview (approximate; the editor's canvas is the real render) ----------
def font(size, weight):
    from PIL import ImageFont
    for path, idx in (("/System/Library/Fonts/Helvetica.ttc", 1 if weight >= 600 else 0),
                      ("C:/Windows/Fonts/arialbd.ttf" if weight >= 600 else "C:/Windows/Fonts/arial.ttf", 0),
                      ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if weight >= 600
                       else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 0)):
        try:
            return ImageFont.truetype(path, size, index=idx)
        except OSError:
            continue
    return ImageFont.load_default(size)


def local_file(src):
    parts = urllib.parse.unquote(src).split("/")  # /files/<root>/<name>
    root = {"photos": LIB / "photos", "pexels": LIB / "pexels", "screens": LIB / "screens", "media": DATA / "media"}
    return root.get(parts[2]) / "/".join(parts[3:]) if len(parts) > 3 and parts[2] in root else None


def render(sl):
    from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageOps
    bg = sl.get("background", {})
    if bg.get("type") == "gradient" and bg.get("stops"):  # previewed top to bottom whatever the angle
        stops = sorted(((st["p"], ImageColor.getrgb(st["c"])) for st in bg["stops"]), key=lambda t: t[0])
        col = Image.new("RGB", (1, H))
        for y in range(H):
            t = y / (H - 1)
            lo = max([st for st in stops if st[0] <= t] or [stops[0]], key=lambda q: q[0])
            hi = min([st for st in stops if st[0] >= t] or [stops[-1]], key=lambda q: q[0])
            f = 0 if hi[0] == lo[0] else (t - lo[0]) / (hi[0] - lo[0])
            col.putpixel((0, y), tuple(round(a + (b - a) * f) for a, b in zip(lo[1], hi[1])))
        im = col.resize((W, H))
    else:
        im = Image.new("RGB", (W, H), bg.get("color", "#000000"))
    d = ImageDraw.Draw(im)
    for L in sl.get("layers", []):
        if L.get("visible") is False:
            continue
        if L["type"] == "image":
            f = local_file(L.get("src", ""))
            if not f or not f.is_file():
                d.rectangle([L["x"], L["y"], L["x"] + L["w"], L["y"] + L["h"]], fill="#333333")
                continue
            src = ImageOps.exif_transpose(Image.open(f)).convert("RGBA")
            iw, ih = src.size
            k = (min if L.get("fit") == "contain" else max)(L["w"] / iw, L["h"] / ih) * L.get("zoom", 1)
            dw, dh = max(1, round(iw * k)), max(1, round(ih * k))
            dx = L["x"] + (L["w"] - dw) * L.get("focus_x", 50) / 100
            dy = L["y"] + (L["h"] - dh) * L.get("focus_y", 50) / 100
            layer = Image.new("RGBA", (W, H))
            layer.paste(src.resize((dw, dh), Image.LANCZOS), (round(dx), round(dy)))
            mask = Image.new("L", (W, H))
            ImageDraw.Draw(mask).rounded_rectangle([L["x"], L["y"], L["x"] + L["w"], L["y"] + L["h"]], L.get("radius", 0), fill=255)
            im.paste(layer, (0, 0), ImageChops.multiply(layer.split()[-1], mask))
        elif L["type"] == "shape":
            d.rounded_rectangle([L["x"], L["y"], L["x"] + L["w"], L["y"] + L["h"]], L.get("radius", 0), fill=L.get("fill", "#fff"))
        elif L["type"] == "text":
            draw_text(im, L)
            d = ImageDraw.Draw(im)
    return im


def draw_text(im, L):
    from PIL import Image, ImageDraw, ImageFilter
    f = font(int(L["size"]), int(L.get("weight", 700)))
    d = ImageDraw.Draw(im)
    lines = []
    for para in L["text"].split("\n"):
        words, cur = para.split(), ""
        for w in words:
            t = (cur + " " + w).strip()
            if cur and d.textlength(t.replace("[[", "").replace("]]", ""), font=f) > L["w"]:
                lines.append(cur); cur = w
            else:
                cur = t
        lines.append(cur)
    lh = L["size"] * L.get("lineHeight", 1.2)
    y0 = L["y"] + (L["h"] - lh * len(lines)) / 2 if L.get("valign", "middle") == "middle" else L["y"]
    for i, ln in enumerate(lines):
        plain = ln.replace("[[", "").replace("]]", "")
        tw = d.textlength(plain, font=f)
        x = L["x"] + {"left": 0, "right": L["w"] - tw}.get(L.get("align"), (L["w"] - tw) / 2)
        y = y0 + i * lh
        if L.get("box") and plain:
            p = L.get("boxPad", 24)
            d.rounded_rectangle([x - p, y - p * 0.35, x + tw + p, y + lh + p * 0.35], L.get("boxRadius", 16), fill=L.get("boxColor", "#fff"))
        if L.get("shadow"):
            sh = Image.new("RGBA", im.size)
            ImageDraw.Draw(sh).text((x, y + lh / 2 + L["size"] * 0.04), plain, font=f, fill=(0, 0, 0, 150), anchor="lm")
            sh = sh.filter(ImageFilter.GaussianBlur(L["size"] * 0.12))
            im.paste(sh, (0, 0), sh)
            d = ImageDraw.Draw(im)
        acc = False
        for piece in ln.replace("]]", "[[").split("[["):
            if piece:
                d.text((x, y + lh / 2), piece, font=f, fill=L.get("accent", "#22C55E") if acc else L.get("color", "#fff"), anchor="lm")
                x += d.textlength(piece, font=f)
            acc = not acc  # "[[" and "]]" both toggle, so pieces alternate normal / accent


def preview(show_id, out=None):
    from PIL import Image, ImageDraw
    show = json.loads((DATA / "slideshows" / f"{show_id}.json").read_text())
    tw, th, gap = 360, 640, 16
    n = len(show["slides"])
    sheet = Image.new("RGB", (gap + n * (tw + gap), th + gap * 2 + 40), "#16161a")
    d = ImageDraw.Draw(sheet)
    for i, sl in enumerate(show["slides"]):
        x = gap + i * (tw + gap)
        sheet.paste(render(sl).resize((tw, th), Image.LANCZOS), (x, gap))
        d.text((x + tw / 2, th + gap + 20), str(i + 1), font=font(26, 700), fill="#ffffff", anchor="mm")
    out = Path(out or DATA / "previews" / f"{show_id}.jpg")
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out, quality=88)
    print(f"Preview (approximate, fonts differ slightly from the editor): {out}")


# ---------- other commands ----------
def photos():
    for folder, prefix in (("photos", "photo"), ("screens", "screen"), ("pexels", "pexels")):
        files = sorted(p for p in (LIB / folder).glob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".gif"})
        print(f"# library/{folder}/ ({len(files)})")
        for p in files:
            ref = f"pexels:{p.name.split('-')[0]}" if prefix == "pexels" else f"{prefix}:{p.stem}"
            print(f"  {ref:40s} {p.name}")


def stock(query, page=1):
    r = call("GET", f"/api/pexels?q={urllib.parse.quote(query)}&page={page}")
    if r.get("error") == "no_key":
        sys.exit("No Pexels key. Get one free at https://www.pexels.com/api/ then: python3 studio.py set-key <KEY>")
    for p in r["photos"]:
        print(f"pexels:{p['id']:<12} {p['w']}x{p['h']}  by {p['by']}: {p['alt'][:90]}")
        print(f"   look: {p['thumb']}")
    if r.get("next"):
        print(f"(more: python3 studio.py stock {json.dumps(query)} {int(page) + 1})")


def main(a):
    if not a or a[0] in ("-h", "--help", "help"):
        return print(__doc__)
    cmd, args = a[0], a[1:]
    if cmd == "start":
        start()
    elif cmd == "stop":
        stop()
    elif cmd == "set-key":
        call("PUT", "/api/config", {"pexels_key": args[0]}); print("Pexels key saved")
    elif cmd == "photos":
        photos()
    elif cmd == "stock":
        stock(args[0], args[1] if len(args) > 1 else 1)
    elif cmd == "new":
        new(args[0])
    elif cmd == "list":
        for s in call("GET", "/api/slideshows"):
            print(f"{s['id']}  {len(s['slides']):2d} slides  {s.get('title', '')}")
    elif cmd == "get":
        print(json.dumps(call("GET", f"/api/slideshows/{args[0]}"), indent=1))
    elif cmd == "preview":
        preview(args[0], args[1] if len(args) > 1 else None)
    elif cmd == "templates":
        for t in call("GET", "/api/templates"):
            print(t["name"])
    else:
        sys.exit(f"unknown command {cmd!r}\n{__doc__}")


if __name__ == "__main__":
    main(sys.argv[1:])
