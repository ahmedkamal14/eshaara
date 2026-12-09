#!/usr/bin/env python3
"""Normalise every sign image onto one canvas so a card never crops a sign.

Sources disagree on shape: the Old Cairo Deaf Unit frames are 4:3 landscape, the Kaggle number
frames are 9:16 portrait. Every image is fitted whole inside a 900x675 canvas on a neutral
background, so a card can show it with object-contain and the head and both hands stay visible.

Usage:
    python scripts/normalize-sign-images.py <stagedDir>
The staged directory holds one <id>.jpg per sign; the result overwrites public/media/signs/<id>.jpg.
"""
import os
import sys

from PIL import Image

CANVAS = (900, 675)
FILL = (241, 244, 242)
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "media", "signs")


def normalise(path, out_path):
    img = Image.open(path).convert("RGB")
    scale = min(CANVAS[0] / img.width, CANVAS[1] / img.height)
    size = (max(1, int(round(img.width * scale))), max(1, int(round(img.height * scale))))
    img = img.resize(size, Image.LANCZOS)
    canvas = Image.new("RGB", CANVAS, FILL)
    canvas.paste(img, ((CANVAS[0] - size[0]) // 2, (CANVAS[1] - size[1]) // 2))
    canvas.save(out_path, "JPEG", quality=84, optimize=True)


def main():
    staged = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    count = 0
    for name in sorted(os.listdir(staged)):
        if not name.endswith(".jpg"):
            continue
        normalise(os.path.join(staged, name), os.path.join(OUT, name))
        count += 1
    print(f"normalised {count} images to {CANVAS[0]}x{CANVAS[1]}")


if __name__ == "__main__":
    main()
