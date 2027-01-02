"""Builds the 1280x640 social preview / Open Graph image. Usage: python3 -I tools/social_preview.py"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1280, 640
def font(size, bold=False):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else "")]:
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()

bg = Image.new("RGB", (W, H), (14, 17, 22))
d = ImageDraw.Draw(bg)
for y in range(H):                                  # vertical gradient
    t = y / H
    d.line([(0, y), (W, y)], fill=(int(14 + 10 * t), int(17 + 18 * t), int(22 + 22 * t)))
glow = Image.new("RGB", (W, H), (0, 0, 0))
ImageDraw.Draw(glow).ellipse((760, -120, 1400, 520), fill=(40, 190, 170))
glow = glow.filter(ImageFilter.GaussianBlur(140))
bg = Image.blend(bg, Image.composite(glow, bg, glow.convert("L")), 0.55)
d = ImageDraw.Draw(bg)

# icon
icon = Image.open("docs/icon.png").convert("RGBA").resize((150, 150), Image.LANCZOS)
bg.paste(icon, (80, 100), icon)
d.text((255, 100), "CF Mobile", font=font(76, True), fill=(255, 255, 255))
d.text((258, 192), "Codeforces app for Android & iPhone", font=font(30), fill=(150, 225, 214))

y = 310
for line in ["Read problems, write C++, compile", "& test on your phone, then submit."]:
    d.text((84, y), line, font=font(34), fill=(225, 230, 236)); y += 52

x = 84
for label, col in [("Android APK", (61, 220, 132)), ("iPhone IPA", (10, 132, 255)), ("Free & open source", (170, 178, 190))]:
    w = int(d.textlength(label, font=font(24, True))) + 44
    d.rounded_rectangle((x, 470, x + w, 522), 26, outline=col, width=3)
    d.text((x + 22, 482), label, font=font(24, True), fill=col)
    x += w + 16

# phones on the right, running off the bottom edge
def phone(name, scale_h):
    im = Image.open(f"docs/screenshots/{name}.png").convert("RGBA")
    return im.resize((int(im.width * scale_h / im.height), scale_h), Image.LANCZOS)
for name, x0, y0, hh in [("problem", 870, 150, 700), ("code", 1040, 70, 740)]:
    p = phone(name, hh)
    shadow = Image.new("RGBA", p.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((0, 0, p.width, p.height), 60, fill=(0, 0, 0, 120))
    bg.paste(shadow.filter(ImageFilter.GaussianBlur(18)), (x0 - 10, y0 + 12), shadow.filter(ImageFilter.GaussianBlur(18)))
    bg.paste(p, (x0, y0), p)

os.makedirs("site/assets", exist_ok=True)
bg.save("docs/social-preview.png", optimize=True)
bg.save("site/assets/og-image.png", optimize=True)
print("saved", bg.size)
