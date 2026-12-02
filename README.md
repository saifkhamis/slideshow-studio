# Slideshow Studio

A free, local editor for TikTok slideshows and Instagram carousels (1080×1920). I built it instead of paying $30 a month for a slideshow tool, and I use it to make the slideshows for my app.

It runs on your computer. There is no account and no cloud, and your photos never leave your machine.

## What it does
- Make 9:16 slideshows from your own photos, Pexels stock photos and app screenshots
- Search Pexels in the app. Photos you pick are saved to your library so you can reuse them
- Text, shape and image layers, plus gradients and an accent colour (wrap words in `[[double brackets]]`)
- Toggle TikTok safe zones, so text stays clear of the caption bar and side buttons
- Save any slide as a template, such as your own end card, and reuse it
- A "used in" tag on every photo, so you don't post the same picture twice
- Notes for each slide's on-screen text, the caption and hashtags, all copyable in one block
- Export as a .zip, as single .jpgs, or to a folder you can AirDrop to your phone
- Uploads have EXIF (location, camera) stripped, and HEIC from iPhone is supported
- Undo/redo, drag to reorder, snapping, keyboard nudges, autosave

## Run it
You need Python 3.9+.

```bash
git clone <this repo> slideshow-studio && cd slideshow-studio
python3 -m pip install -r requirements.txt
python3 server.py --open
```

On macOS you can double-click `start.command` instead. It sets everything up the first time.

Then open http://localhost:5177. Change the port with `STUDIO_PORT=5180 python3 server.py`.

## Add your photos
| Folder | What goes in it |
|---|---|
| `library/photos/` | Your own photos. Drop any .jpg/.png/.webp in |
| `library/screens/` | App or website screenshots. These are fitted on a dark background, not cropped |
| `library/pexels/` | Filled automatically when you pick photos in the Stock tab |

You can also drag photos from your desktop straight into the editor.

**Stock photos:** get an API key at [pexels.com/api](https://www.pexels.com/api/). Paste it in Settings, or set `PEXELS_API_KEY`. Follow the [Pexels license](https://www.pexels.com/license/): it's free to use, and crediting the photographer is appreciated.

## Make slideshows with an AI agent
Each slideshow is a JSON file in `data/slideshows/`, and `new_show.py` builds one from a short spec. That means Claude Code, Codex or any other agent can draft slideshows for you to finish by hand:

```bash
python3 new_show.py examples/spec.json   # prints the editor link
```

See `examples/spec.json` and the top of `new_show.py` for the format.

## Where things live
```
server.py          the whole backend (Python standard library + Pillow)
static/            the editor (plain HTML/CSS/JS, one canvas renderer for the stage, thumbnails and export)
new_show.py        create a slideshow from a JSON spec
library/           your photo library (gitignored)
data/              slideshows, templates, uploads, exports, settings (gitignored)
```

The server only listens on 127.0.0.1, so nothing on your network can reach it.

## Note
TikTok's own text editor is still the best place for on-screen text if you want the native look. Design the images here, then add the text in TikTok using the per-slide notes.

Icons are hand-drawn SVG paths in the style of [Lucide](https://lucide.dev) (ISC).

MIT licensed. Fork it and make it yours.
