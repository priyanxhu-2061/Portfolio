"""Turn assets/me.jpg into the black and white hero cutout, assets/me-cutout.webp.

    pip install "rembg[cpu]" pillow numpy
    python tools/cutout.py

The first run downloads the background-removal model (about 930 MB).
Only the background, colour and tone change. The face is not altered.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove

ASSETS = Path(__file__).resolve().parent.parent / "assets"

photo = Image.open(ASSETS / "me.jpg").convert("RGB")
alpha = remove(photo, session=new_session("birefnet-portrait"), only_mask=True).convert("L")

# Pull the edge in slightly so no sky shows around the hair.
a = np.asarray(alpha.filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float32) / 255
a = np.clip((a - 0.18) / 0.78, 0, 1)

# Black and white, with the shadows lifted a little so dark hair reads on black.
rgb = np.asarray(photo, dtype=np.float32) / 255
grey = rgb @ np.array([0.40, 0.42, 0.18], dtype=np.float32)
grey = np.clip(grey, 0, 1) ** 0.86
grey = 0.55 * grey + 0.45 * grey * grey * (3 - 2 * grey)  # gentle contrast curve
grey = np.clip(0.03 + 1.04 * grey, 0, 1)

out = np.dstack([grey, a])
cut = Image.fromarray((out * 255).round().astype(np.uint8), "LA").convert("RGBA")
cut = cut.crop(Image.fromarray(((a > 0.05) * 255).astype(np.uint8)).getbbox())
cut.save(ASSETS / "me-cutout.webp", quality=88, method=6)
print("Saved assets/me-cutout.webp", cut.size, "- put this size in the <img> tag in index.html")
