"""Creates the Android launcher icons from the iOS icon (CFPhone/Assets.xcassets/.../icon-1024.png).
Usage: python3 -I tools/android_icons.py"""
import os
from PIL import Image, ImageDraw

SRC = "CFPhone/Assets.xcassets/AppIcon.appiconset/icon-1024.png"
RES = "android/app/src/main/res"
im = Image.open(SRC).convert("RGB")

# legacy (pre-Android 8) launcher icons: rounded square
for name, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    d = f"{RES}/mipmap-{name}"; os.makedirs(d, exist_ok=True)
    s = im.resize((px, px), Image.LANCZOS)
    m = Image.new("L", (px * 4, px * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, px * 4 - 1, px * 4 - 1), int(px * 4 * 0.2), fill=255)
    m = m.resize((px, px), Image.LANCZOS)
    out = Image.new("RGBA", (px, px), (0, 0, 0, 0)); out.paste(s, (0, 0), m)
    out.save(f"{d}/ic_launcher.png", optimize=True)

# adaptive icon foreground: the whole icon, inset into the safe zone by ic_launcher_fg.xml
os.makedirs(f"{RES}/drawable-nodpi", exist_ok=True)
im.resize((432, 432), Image.LANCZOS).save(f"{RES}/drawable-nodpi/ic_launcher_src.png", optimize=True)
print("icons written")
