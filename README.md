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

**Stock photos:** get an API key at [pexels.com/api](https://www.pexels.com/api/). Paste it in Settings, run `python3 studio.py set-key <KEY>`, or put `PEXELS_API_KEY=...` in a `.env` file. Follow the [Pexels license](https://www.pexels.com/license/): it's free to use, and crediting the photographer is appreciated.

## Let your coding agent make the slideshows
Give this repo to Claude Code, Codex, Cursor or any coding agent, and ask for what you want:

> Clone https://github.com/saifkhamis/slideshow-studio, set it up, and make me 3 TikTok slideshows about my first marathon. Use my photos in ~/Pictures/marathon.

The agent reads [AGENTS.md](AGENTS.md), starts the editor, finds photos (yours or Pexels), builds the slideshows, checks a preview, and gives you a link for each one. Open the link, tweak anything, and export.

It all goes through `studio.py`, which you can use yourself too:

```bash
python3 studio.py start                    # start the editor in the background
python3 studio.py stock "rainy city"       # search Pexels
python3 studio.py new examples/spec.json   # build a slideshow from a spec, prints the link
python3 studio.py preview <id>             # all slides in one image
python3 studio.py help                     # every command
```

## Where things live
```
server.py          the whole backend (Python standard library + Pillow)
static/            the editor (plain HTML/CSS/JS, one canvas renderer for the stage, thumbnails and export)
studio.py          command line for you and your coding agent
AGENTS.md          how an agent should use it (CLAUDE.md points there)
library/           your photo library (gitignored)
data/              slideshows, templates, uploads, exports, settings (gitignored)
```

The server only listens on 127.0.0.1, so nothing on your network can reach it.

## Note
TikTok's own text editor is still the best place for on-screen text if you want the native look. Design the images here, then add the text in TikTok using the per-slide notes.

Icons are hand-drawn SVG paths in the style of [Lucide](https://lucide.dev) (ISC).

MIT licensed. Fork it and make it yours.
