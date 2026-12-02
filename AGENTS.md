# Slideshow Studio: guide for coding agents

You are helping someone make TikTok slideshows or Instagram carousels (1080×1920, 9:16) in Slideshow Studio, a local editor in this repo. You build the slideshows with `studio.py`, and the person opens the link you give them, adjusts anything they want, and exports. Everything stays on their computer.

## 1. Set up (first time only)
```bash
python3 -m pip install -r requirements.txt     # only dependency: Pillow
python3 studio.py start                         # starts the editor in the background at http://localhost:5177
```
If port 5177 is taken, set `STUDIO_PORT=5180` (for every command). Every command starts the editor by itself if it isn't running.

**Pexels (stock photos):** needed only for `stock` search. If `python3 studio.py stock "x"` says there is no key, ask the person for one (free at https://www.pexels.com/api/) and run `python3 studio.py set-key <KEY>`. Never print the key back or commit it.

## 2. Commands
| Command | What it does |
|---|---|
| `python3 studio.py photos` | Lists the person's library as refs: `photo:<name>` (their own photos), `screen:<name>` (screenshots), `pexels:<id>` (saved stock) |
| `python3 studio.py stock "<query>" [page]` | Searches Pexels for portrait photos. Prints `pexels:<id>`, the photographer, a description and a thumbnail URL |
| `python3 studio.py new <spec.json>` | Creates a slideshow and prints its editor link |
| `python3 studio.py preview <id> [out.jpg]` | Renders every slide side by side into one image (default `data/previews/<id>.jpg`) |
| `python3 studio.py list` / `get <id>` | Lists slideshows / prints one as JSON |
| `python3 studio.py templates` | Lists templates the person saved in the editor |
| `python3 studio.py stop` | Stops the editor if `studio.py` started it |

## 3. The spec
Write a JSON file (put drafts in `data/specs/`, which is gitignored) and run `python3 studio.py new data/specs/<name>.json`.

```json
{
  "title": "5 things i wish i knew before my first marathon",
  "caption": "which one surprised you most?",
  "hashtags": "#running #marathon #runningtips",
  "slides": [
    {"photo": "pexels:2526878", "text": "5 things i wish i knew before my first [[marathon]]", "text_y": 30},
    {"photo": "photo:my-race-morning", "text": "1. you wont sleep the night before", "text_style": "box"},
    {"photo": "screen:my-app-home", "note": "text to add in TikTok"},
    {"background": ["#1B5E3B", "#0E0E12"], "text": "follow for part 2", "text_style": "plain"},
    {"template": "My end card"}
  ]
}
```

**Slide fields** (all optional, but a slide needs at least one of photo, text, background or template):

| Field | Meaning |
|---|---|
| `photo` | `pexels:<id>` (saved automatically the first time), `photo:<name>`, `screen:<name>`, `file:/absolute/path.jpg` (copied in, EXIF stripped) or an `https://` image URL |
| `focus_x`, `focus_y` | Which part of the photo stays in frame when it's cropped to 9:16, 0-100 (50 = centre). Use `focus_y` 30-40 for faces |
| `zoom` | 1 = fill the frame; 1.2 = zoom in |
| `text` | Text drawn on the slide. `\n` = line break. Wrap words in `[[double brackets]]` for the accent colour |
| `text_style` | `classic` (white with a shadow, the default, for photos), `box` (black on white boxes, like TikTok's boxed text), `plain` (white, for colour backgrounds) |
| `text_y` | Where the centre of the text sits, % from the top (default 30). It is kept between 10% and 80% |
| `text_size` | Font size in px on the 1080-wide canvas (default 64; 52-80 reads well) |
| `text_color`, `accent`, `text_align`, `font` | Optional: hex colour, accent hex, `left`/`center`/`right`, `system`/`rounded`/`serif`/`mono`/`impact` |
| `background` | A hex colour or a list of hex colours for a top-to-bottom gradient |
| `note` | The on-screen line for the person to type in TikTok themselves (shown in the editor's Post text panel). Defaults to `text` |
| `template` | Inserts a template the person saved in the editor, by name |

Screenshots (`screen:`) are fitted on a dark background, not cropped.

## 4. How to make a good slideshow
1. **Ask first** if they haven't said: the topic or niche, who it's for, how many slideshows, whether they want text baked in or will add it in TikTok, and whether to use their own photos (`photos` shows what's there) or stock.
2. **Hook on slide 1.** Make it specific and short (under 12 words). A question or a "things I wish I knew" list works well. The first slide decides whether anyone swipes.
3. **5-8 slides, one idea per slide, under 25 words each.** Write like a person talking, not like an ad.
4. **One photo per slide, and never repeat a photo** across slides or slideshows. Prefer the person's own photos, then stock. With `stock`, open the `look:` thumbnail URLs when you can view images, so you pick photos that fit the words.
5. **Safe zones:** TikTok covers the top ~10%, the bottom ~20% and a strip on the right with its own buttons and caption. Keep text at `text_y` 25-60.
6. **Check your work:** run `preview`, look at the image, and fix crops (`focus_y`) or text that sits on a busy part of the photo. The preview is close but not exact: the editor is the real render.
7. **Hand over** the editor link for each slideshow, plus the title, the text for each slide, the caption and hashtags. Tell them to export from the editor's **Download** menu (zip, single JPGs, or "Save to folder" for AirDrop).

To change a slideshow you made, write a new spec and create it again, or tell the person what to change in the editor. Don't edit `data/slideshows/*.json` while the person has that slideshow open, or their next autosave will overwrite your change.

## 5. Rules
- Only use photos the person owns or stock photos (Pexels). Don't pull random images off the web unless they say the image is theirs or licensed.
- Don't commit anything in `data/` or `library/`: those are the person's slideshows and photos (already gitignored).
- Use `studio.py`. The HTTP API in `server.py` is there if you need something it doesn't cover (`/api/slideshows`, `/api/media`, `/api/pexels`, `/api/upload`, `/api/templates`).
