#!/usr/bin/env python3
"""
Optimise images in /media (run locally after uploading new images; needs Pillow).

  pip install pillow
  python3 scripts/optimize-media.py

For every jpg/png in media/ it creates (originals are never modified or deleted):
  media/<name>.webp       max 1600px wide, used automatically by the build via <picture>
  media/og/<name>.jpg     1200x630 social-share image (WhatsApp/Facebook ignore very large files)
It also creates the small logo/icon files used in the header and for iOS.
"""
import os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIA = os.path.join(ROOT, "media")
OG_DIR = os.path.join(MEDIA, "og")
os.makedirs(OG_DIR, exist_ok=True)

def flat(img):
    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[-1])
        return bg
    return img.convert("RGB")

saved = 0
for name in sorted(os.listdir(MEDIA)):
    base, ext = os.path.splitext(name)
    if ext.lower() not in (".jpg", ".jpeg", ".png"):
        continue
    src = os.path.join(MEDIA, name)
    if base == "og-default":
        continue
    img = flat(Image.open(src))
    w, h = img.size
    # WebP copy
    out = os.path.join(MEDIA, base + ".webp")
    if not os.path.exists(out):
        im = img.copy()
        if w > 1600:
            im = im.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
        im.save(out, "WEBP", quality=78, method=6)
        saved += os.path.getsize(src) - os.path.getsize(out)
    # Social image 1200x630 (cover crop)
    og = os.path.join(OG_DIR, base + ".jpg")
    if not os.path.exists(og):
        ImageOps.fit(img, (1200, 630), Image.LANCZOS, centering=(0.5, 0.4)).save(og, "JPEG", quality=80, optimize=True, progressive=True)

# Small logo + icons
mark = os.path.join(ROOT, "dikshan-mark.png")
if os.path.exists(mark):
    m = Image.open(mark).convert("RGBA")
    m.resize((72, 72), Image.LANCZOS).save(os.path.join(ROOT, "dikshan-mark-72.png"), optimize=True)
    bg = Image.new("RGBA", (180, 180), (251, 252, 253, 255))
    inner = m.resize((140, 140), Image.LANCZOS)
    bg.paste(inner, (20, 20), inner)
    bg.convert("RGB").save(os.path.join(ROOT, "apple-touch-icon.png"), optimize=True)

print(f"Done. Approx. bytes saved by WebP copies: {saved:,}")
