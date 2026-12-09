#!/usr/bin/env python3
"""
Fetch the Old Cairo Deaf Unit sign material and turn each published GIF into one still frame.

Source: https://oldcairodeafunit.github.io/ — the teaching site of the Deaf unit in Old Cairo,
Egyptian Sign Language fingerspelling and vocabulary GIFs (letters, family, clothing).

The GIFs show a signer performing one sign per file. For a still image we take the frame where the
hands are furthest from the rest pose (the sign itself, not the start or the end) and, among the
frames that moved that far, the sharpest one, so the hand shape is not motion-blurred.

Usage:
    pip install pillow
    python scripts/fetch-ocu-media.py [outputDir]     # default: ./ocu-frames

Then, to put the frames into the app:
    node scripts/apply-ocu-import.mjs ./ocu-frames

Frame files are named <folder>__<gif name>.jpg so scripts/apply-ocu-import.mjs can match them.
"""
import json
import os
import sys
import urllib.parse
import urllib.request

from PIL import Image, ImageChops, ImageFilter, ImageStat

REPO = "https://raw.githubusercontent.com/OldCairoDeafUnit/OldCairoDeafUnit.github.io/master"
FOLDERS = ("letters", "family_vocab", "clothing_vocab")
TARGET = (720, 540)  # 4:3, matches the card treatment
OUT_DIR = sys.argv[1] if len(sys.argv) > 1 else "ocu-frames"


def sharpness(image):
    return ImageStat.Stat(image.convert("L").filter(ImageFilter.FIND_EDGES)).var[0]


def pick_frame(path):
    gif = Image.open(path)
    count = getattr(gif, "n_frames", 1)
    frames = []
    for i in range(count):
        gif.seek(i)
        frames.append(gif.convert("RGB").copy())
    base = frames[0]
    motion = [ImageStat.Stat(ImageChops.difference(f, base)).mean[0] for f in frames]
    peak = max(motion)
    candidates = list(range(count)) if peak < 1.0 else [i for i, m in enumerate(motion) if m >= 0.85 * peak]
    best = max(candidates, key=lambda i: sharpness(frames[i]))
    return frames[best], best, count


def list_gifs(folder):
    api = "https://api.github.com/repos/OldCairoDeafUnit/OldCairoDeafUnit.github.io/git/trees/master?recursive=1"
    with urllib.request.urlopen(api) as res:
        tree = json.load(res)["tree"]
    return sorted(t["path"] for t in tree if t["type"] == "blob" and t["path"].startswith(folder + "/") and t["path"].lower().endswith(".gif"))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    gifs = []
    for folder in FOLDERS:
        gifs.extend(list_gifs(folder))
    print(f"{len(gifs)} GIFs on the site")
    for path in gifs:
        name = path.replace("/", "__")[:-4]
        out = os.path.join(OUT_DIR, name + ".jpg")
        if os.path.exists(out):
            continue
        url = REPO + "/" + urllib.parse.quote(path)
        tmp = os.path.join(OUT_DIR, name + ".gif")
        urllib.request.urlretrieve(url, tmp)
        frame, index, count = pick_frame(tmp)
        width, height = frame.size
        target_width = int(round(height * 4 / 3))
        if target_width <= width:
            left = (width - target_width) // 2
            frame = frame.crop((left, 0, left + target_width, height))
        frame.resize(TARGET, Image.LANCZOS).save(out, "JPEG", quality=82, optimize=True)
        os.remove(tmp)
        print(f"  {path}  frame {index + 1}/{count} -> {out}")


if __name__ == "__main__":
    main()
