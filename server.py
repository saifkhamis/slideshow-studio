"""Slideshow Studio: a local slideshow editor (stdlib server + Pillow).

Run:  python3 server.py --open        then use http://localhost:5177

Everything stays on your computer:
  data/slideshows/<id>.json   one file per slideshow (an AI agent can write these too)
  data/templates.json         saved slide templates
  data/media/                 uploads (EXIF stripped, max 2400px)
  data/exports/               zips
  data/sets/<name>/final/     "Save to folder" exports
  data/config.json            {"pexels_key": "..."}
  library/photos/             your own photos (drop any images in)
  library/pexels/             Pexels photos you picked in the Stock tab
  library/screens/            app screenshots (placed with "fit", not cropped)
"""
import base64, io, json, os, re, shutil, subprocess, sys, time, uuid, webbrowser, zipfile
import urllib.parse, urllib.request
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
LIBRARY = HERE / "library"
DATA = HERE / "data"
SHOWS = DATA / "slideshows"
MEDIA = DATA / "media"
EXPORTS = DATA / "exports"
THUMBS = DATA / "thumbs"
CONFIG = DATA / "config.json"
TEMPLATES = DATA / "templates.json"
SETS = DATA / "sets"
for d in (SHOWS, MEDIA, EXPORTS, THUMBS, SETS, LIBRARY / "photos", LIBRARY / "pexels", LIBRARY / "screens"):
    d.mkdir(parents=True, exist_ok=True)

ROOTS = {
    "photos": LIBRARY / "photos",
    "pexels": LIBRARY / "pexels",
    "screens": LIBRARY / "screens",
    "media": MEDIA,
    "exports": EXPORTS,
    "static": HERE / "static",
}
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
PORT = int(os.environ.get("STUDIO_PORT", "5177"))


def load_json(p, default):
    try:
        return json.loads(Path(p).read_text())
    except Exception:
        return default


def save_json(p, obj):
    tmp = Path(str(p) + ".tmp")
    tmp.write_text(json.dumps(obj, indent=1))
    tmp.replace(p)


def safe_path(root, rel):
    base = ROOTS[root].resolve()
    p = (base / urllib.parse.unquote(rel)).resolve()
    if base != p and base not in p.parents:
        raise PermissionError(rel)
    return p


def slugify(s, n=50):
    s = re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")
    return s[:n].strip("-") or "untitled"


def clean_image(raw, max_side=2400):
    """Decode, apply EXIF rotation, drop all metadata, cap size. Returns (bytes, ext)."""
    im = Image.open(io.BytesIO(raw))
    im = ImageOps.exif_transpose(im)
    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    im.thumbnail((max_side, max_side))
    out = io.BytesIO()
    if has_alpha:
        im.convert("RGBA").save(out, "PNG", optimize=True)
        return out.getvalue(), ".png"
    im.convert("RGB").save(out, "JPEG", quality=92)
    return out.getvalue(), ".jpg"


def heic_to_jpeg(raw):
    try:  # optional: pip install pillow-heif
        from pillow_heif import register_heif_opener
        register_heif_opener()
        return raw
    except ImportError:
        pass
    if not shutil.which("sips"):
        raise ValueError("HEIC needs macOS or `pip install pillow-heif`")
    tmpdir = DATA / "tmp" / uuid.uuid4().hex
    tmpdir.mkdir(parents=True)
    try:
        src, dst = tmpdir / "in.heic", tmpdir / "out.jpg"
        src.write_bytes(raw)
        subprocess.run(["sips", "-s", "format", "jpeg", str(src), "--out", str(dst)],
                       check=True, capture_output=True)
        return dst.read_bytes()
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def usage_index():
    """src url -> list of slideshow titles that use it."""
    idx = {}
    for f in SHOWS.glob("*.json"):
        s = load_json(f, {})
        for sl in s.get("slides", []):
            for l in sl.get("layers", []):
                if l.get("type") == "image" and l.get("src"):
                    idx.setdefault(l["src"], set()).add(s.get("title", "untitled"))
    return {k: sorted(v) for k, v in idx.items()}


def list_media():
    used = usage_index()
    groups = []

    def add(name, root, files):
        items = []
        for p in files:
            rel = p.relative_to(ROOTS[root]).as_posix()
            url = f"/files/{root}/{urllib.parse.quote(rel)}"
            items.append({"name": p.stem, "url": url, "thumb": f"/thumb/{root}/{urllib.parse.quote(rel)}",
                          "used": used.get(url, []), "mtime": p.stat().st_mtime})
        if items:
            groups.append({"name": name, "items": items})

    def imgs(d, pattern="*"):
        return [p for p in d.glob(pattern) if p.suffix.lower() in IMG_EXT and p.is_file()] if d.exists() else []

    add("Uploads", "media", sorted(imgs(MEDIA), key=lambda p: -p.stat().st_mtime))
    add("My photos", "photos", sorted(imgs(ROOTS["photos"])))
    add("Pexels library", "pexels", sorted(imgs(ROOTS["pexels"]), key=lambda p: -p.stat().st_mtime))
    add("Screenshots", "screens", sorted(imgs(ROOTS["screens"])))
    return groups


def make_thumb(root, rel):
    src = safe_path(root, rel)
    key = re.sub(r"[^A-Za-z0-9._-]", "_", f"{root}_{rel}") + f"_{int(src.stat().st_mtime)}.jpg"
    out = THUMBS / key
    if not out.exists():
        im = ImageOps.exif_transpose(Image.open(src))
        im.thumbnail((420, 420))
        if im.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", im.size, (14, 14, 18))
            im = im.convert("RGBA")
            bg.paste(im, mask=im.split()[-1])
            im = bg
        im.convert("RGB").save(out, "JPEG", quality=80)
    return out


def pexels_key():
    """Settings page key, then PEXELS_API_KEY from the environment or a .env file next to server.py."""
    key = load_json(CONFIG, {}).get("pexels_key") or os.environ.get("PEXELS_API_KEY")
    env = HERE / ".env"
    if not key and env.exists():
        for line in env.read_text().splitlines():
            k, _, v = line.partition("=")
            if k.strip() == "PEXELS_API_KEY":
                key = v.strip().strip("'\"")
    return key


def pexels_search(q, page):
    key = pexels_key()
    if not key:
        return {"error": "no_key"}
    url = "https://api.pexels.com/v1/search?" + urllib.parse.urlencode(
        {"query": q, "page": page, "per_page": 40, "orientation": "portrait"})
    req = urllib.request.Request(url, headers={"Authorization": key, "User-Agent": "slideshow-studio/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read())
    return {"photos": [{"id": p["id"], "alt": p.get("alt") or "", "w": p["width"], "h": p["height"],
                        "thumb": p["src"]["medium"], "large": p["src"]["large2x"],
                        "page": p["url"], "by": p.get("photographer", "")}
                       for p in data.get("photos", [])],
            "next": bool(data.get("next_page"))}


def pexels_save(pid, alt):
    pid = int(pid)
    dest_dir = ROOTS["pexels"]
    existing = list(dest_dir.glob(f"{pid}-*.jpg"))
    if existing:
        p = existing[0]
    else:
        url = f"https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg?auto=compress&cs=tinysrgb&w=1600"
        req = urllib.request.Request(url, headers={"User-Agent": "slideshow-studio/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read()
        data, _ = clean_image(raw, 1600)
        p = dest_dir / f"{pid}-{slugify(alt)}.jpg"
        p.write_bytes(data)
    return {"url": f"/files/pexels/{urllib.parse.quote(p.name)}", "name": p.stem}


def export(show_id, body):
    show = load_json(SHOWS / f"{show_id}.json", None)
    if show is None:
        raise FileNotFoundError(show_id)
    slides = body.get("slides", [])
    title = slugify(show.get("title"))
    stamp = time.strftime("%Y%m%d-%H%M%S")
    zpath = EXPORTS / f"{title}-{stamp}.zip"
    decoded = []
    for s in slides:
        b64 = s["data"].split(",", 1)[1]
        decoded.append((f"{int(s['n']):02d}.jpg", base64.b64decode(b64)))
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_STORED) as z:
        for name, raw in decoded:
            z.writestr(name, raw)
    result = {"zip": f"/files/exports/{zpath.name}", "zip_name": zpath.name}
    folder = body.get("set_folder")
    if folder:
        folder = slugify(folder, 80)
        final = SETS / folder / "final"
        final.mkdir(parents=True, exist_ok=True)
        if body.get("replace_folder"):
            for old in final.glob("*.jpg"):
                old.unlink()
        for name, raw in decoded:
            (final / name).write_bytes(raw)
        post = SETS / folder / "post.md"
        if not post.exists():
            post.write_text(post_md(show))
        show["set_folder"] = folder
        save_json(SHOWS / f"{show_id}.json", show)
        result["folder"] = str(final)
    return result


def post_md(show):
    lines = [f"Made in Slideshow Studio {time.strftime('%Y-%m-%d')}", "",
             f"# {show.get('title', '')}", ""]
    for i, sl in enumerate(show.get("slides", []), 1):
        lines.append(f"**Slide {i}:** {sl.get('note', '').strip()}")
    lines += ["", f"**Caption:** {show.get('caption', '').strip()}",
              f"**Hashtags:** {show.get('hashtags', '').strip()}", ""]
    return "\n".join(lines)


def reveal(target):
    """Show a file or folder in the system file manager."""
    if sys.platform == "darwin":
        subprocess.run(["open", "-R", str(target)] if target.is_file() else ["open", str(target)])
    elif os.name == "nt":
        subprocess.run(["explorer", "/select,", str(target)] if target.is_file() else ["explorer", str(target)])
    else:
        subprocess.run(["xdg-open", str(target if target.is_dir() else target.parent)])


class H(BaseHTTPRequestHandler):
    server_version = "SlideshowStudio/1.0"

    def log_message(self, fmt, *args):
        if not self.path.startswith(("/thumb/", "/files/")):
            sys.stderr.write("%s %s\n" % (self.command, self.path))

    # --- helpers
    def send(self, code, body=b"", ctype="application/json", extra=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        elif isinstance(body, str):
            body = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store" if ctype == "application/json" else "max-age=3600")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return self.rfile.read(n) if n else b""

    def jbody(self):
        raw = self.body()
        return json.loads(raw) if raw else {}

    def file(self, p, download=False):
        if not p.is_file():
            return self.send(404, {"error": "not found"})
        ext = p.suffix.lower()
        ctype = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
                 ".gif": "image/gif", ".zip": "application/zip", ".js": "text/javascript",
                 ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml"}.get(ext, "application/octet-stream")
        extra = {"Content-Disposition": f'attachment; filename="{p.name}"'} if download else None
        data = p.read_bytes()
        if ext in (".js", ".css", ".html"):
            self.send_response(200)
            self.send_header("Content-Type", ctype + "; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return
        self.send(200, data, ctype, extra)

    # --- routes
    def route(self, method):
        u = urllib.parse.urlparse(self.path)
        path, qs = u.path, urllib.parse.parse_qs(u.query)
        parts = [p for p in path.split("/") if p]
        try:
            if method == "GET" and path in ("/", "/index.html"):
                return self.file(HERE / "static" / "index.html")
            if method == "GET" and parts[:1] == ["static"]:
                return self.file(safe_path("static", "/".join(parts[1:])))
            if method == "GET" and parts[:1] == ["files"] and len(parts) >= 3:
                return self.file(safe_path(parts[1], "/".join(parts[2:])), download="dl" in qs)
            if method == "GET" and parts[:1] == ["thumb"] and len(parts) >= 3:
                return self.file(make_thumb(parts[1], "/".join(parts[2:])))

            if parts[:2] == ["api", "slideshows"]:
                if len(parts) == 2 and method == "GET":
                    out = []
                    for f in SHOWS.glob("*.json"):
                        s = load_json(f, None)
                        if s:
                            out.append(s)
                    out.sort(key=lambda s: -s.get("updated", 0))
                    return self.send(200, out)
                if len(parts) == 2 and method == "POST":
                    s = self.jbody()
                    s["id"] = uuid.uuid4().hex[:12]
                    s.setdefault("title", "Untitled slideshow")
                    s.setdefault("slides", [])
                    s["created"] = s["updated"] = time.time()
                    save_json(SHOWS / f"{s['id']}.json", s)
                    return self.send(200, s)
                sid = re.sub(r"[^a-z0-9]", "", parts[2])
                f = SHOWS / f"{sid}.json"
                if len(parts) == 3 and method == "GET":
                    s = load_json(f, None)
                    return self.send(200, s) if s else self.send(404, {"error": "not found"})
                if len(parts) == 3 and method == "PUT":
                    s = self.jbody()
                    s["id"] = sid
                    s["updated"] = time.time()
                    save_json(f, s)
                    return self.send(200, {"ok": True, "updated": s["updated"]})
                if len(parts) == 3 and method == "DELETE":
                    if f.exists():
                        trash = DATA / "trash"
                        trash.mkdir(exist_ok=True)
                        f.replace(trash / f.name)
                    return self.send(200, {"ok": True})
                if len(parts) == 4 and parts[3] == "export" and method == "POST":
                    return self.send(200, export(sid, self.jbody()))

            if path == "/api/media" and method == "GET":
                return self.send(200, list_media())
            if path == "/api/upload" and method == "POST":
                name = urllib.parse.unquote(self.headers.get("x-file-name") or "upload")
                raw = self.body()
                if name.lower().endswith((".heic", ".heif")):
                    raw = heic_to_jpeg(raw)
                data, ext = clean_image(raw)
                p = MEDIA / f"{slugify(Path(name).stem, 40)}-{uuid.uuid4().hex[:6]}{ext}"
                p.write_bytes(data)
                return self.send(200, {"url": f"/files/media/{p.name}", "name": p.stem})
            if path == "/api/pexels" and method == "GET":
                return self.send(200, pexels_search(qs.get("q", [""])[0], int(qs.get("page", ["1"])[0])))
            if path == "/api/pexels/save" and method == "POST":
                b = self.jbody()
                return self.send(200, pexels_save(b["id"], b.get("alt", "")))
            if path == "/api/templates":
                if method == "GET":
                    return self.send(200, load_json(TEMPLATES, []))
                if method == "PUT":
                    save_json(TEMPLATES, self.jbody())
                    return self.send(200, {"ok": True})
            if path == "/api/config":
                cfg = load_json(CONFIG, {})
                if method == "GET":
                    return self.send(200, {"has_pexels_key": bool(pexels_key())})
                if method == "PUT":
                    cfg.update({k: v for k, v in self.jbody().items() if k in ("pexels_key",)})
                    save_json(CONFIG, cfg)
                    return self.send(200, {"ok": True})
            if path == "/api/sets" and method == "GET":
                return self.send(200, sorted((p.name for p in SETS.iterdir() if p.is_dir()), reverse=True))
            if path == "/api/reveal" and method == "POST":
                b = self.jbody()
                target = (SETS / slugify(b["set_folder"], 80) / "final") if b.get("set_folder") else EXPORTS
                if b.get("zip"):
                    target = safe_path("exports", b["zip"])
                if not target.suffix:
                    target.mkdir(parents=True, exist_ok=True)
                reveal(target)
                return self.send(200, {"ok": True})
            return self.send(404, {"error": "no route"})
        except PermissionError:
            return self.send(403, {"error": "forbidden"})
        except FileNotFoundError:
            return self.send(404, {"error": "not found"})
        except Exception as e:  # surface to the UI
            import traceback; traceback.print_exc()
            return self.send(500, {"error": str(e)})

    def do_GET(self): self.route("GET")
    def do_POST(self): self.route("POST")
    def do_PUT(self): self.route("PUT")
    def do_DELETE(self): self.route("DELETE")


if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    print(f"Slideshow Studio running at http://localhost:{PORT}  (Ctrl+C to stop)")
    if "--open" in sys.argv:
        webbrowser.open(f"http://localhost:{PORT}")
    srv.serve_forever()
