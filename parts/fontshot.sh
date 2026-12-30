#!/bin/sh
# Screenshot the font preview headlessly (needs the local server on :8765).
# usage: parts/fontshot.sh <fonts> <scenes> <out.png> [extra-query, e.g. k=7]
#   fonts:  comma list, e.g. classic,font_heavy.js   (files live in parts/)
#   scenes: comma list, e.g. hud,era   (see parts/fontpreview.html for the list; 'all' = everything)
# The image is trimmed to its content. Keep it to ~3 images per shot so it stays legible when you view it.
F="$1"; S="$2"; OUT="$3"; X="$4"
TMP=$(mktemp -d)
rm -f "$OUT"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --user-data-dir="$TMP" --window-size=1300,4200 --virtual-time-budget=20000 \
  --screenshot="$OUT" "http://localhost:8765/parts/fontpreview.html?f=$F&s=$S&$X" >/dev/null 2>&1 &
PID=$!
# headless Chrome sometimes writes the screenshot and then never exits: wait for the file, then stop it
i=0; while [ $i -lt 90 ]; do
  if [ -s "$OUT" ]; then sleep 1; break; fi
  if ! kill -0 $PID 2>/dev/null; then break; fi
  sleep 1; i=$((i+1))
done
kill $PID 2>/dev/null; sleep 0.3; kill -9 $PID 2>/dev/null; pkill -f "$TMP" 2>/dev/null
rm -rf "$TMP"
[ -s "$OUT" ] || { echo "no screenshot produced"; exit 1; }
python3 - "$OUT" <<'PY'
import sys
from PIL import Image, ImageChops
p=sys.argv[1];im=Image.open(p).convert('RGB')
bg=Image.new('RGB',im.size,im.getpixel((im.width-1,im.height-1)))
bb=ImageChops.difference(im,bg).getbbox()
if bb: im=im.crop((0,0,min(im.width,bb[2]+8),min(im.height,bb[3]+8)))
im.save(p);print(p,im.size)
PY
