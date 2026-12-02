#!/bin/zsh
# macOS: double-click to start Slideshow Studio and open it in your browser.
cd "$(dirname "$0")"
PORT=${STUDIO_PORT:-5177}
if curl -s -o /dev/null "localhost:$PORT"; then open "http://localhost:$PORT"; exit 0; fi
if [ ! -d .venv ]; then python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt; fi
exec .venv/bin/python server.py --open
