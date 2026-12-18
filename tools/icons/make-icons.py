"""Genera los íconos de la PWA: etiqueta blanca con 'MC' en máquina de escribir.
Uso: python tools/icons/make-icons.py  (requiere Pillow; baja Courier Prime, OFL)."""
import io, pathlib, urllib.request
from PIL import Image, ImageDraw, ImageFont

FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/courierprime/CourierPrime-Bold.ttf"
OUT = pathlib.Path(__file__).resolve().parents[2] / "public" / "icons"
font_bytes = urllib.request.urlopen(FONT_URL).read()

def icon(size: int, path: str, pad: float) -> None:
    s = size * 4  # supersampling
    im = Image.new("RGB", (s, s), "#f4f2ec")
    d = ImageDraw.Draw(im)
    m = int(s * pad)
    d.rectangle([m, int(s * 0.3), s - m, int(s * 0.7)], fill="#ffffff")
    stitch, y1, y2 = s // 40, int(s * 0.3) + s // 30, int(s * 0.7) - s // 30
    for x in range(m + stitch, s - m - stitch, stitch * 2):  # costura punteada arriba y abajo
        d.line([x, y1, x + stitch, y1], fill="#1a1a1a", width=max(2, s // 220))
        d.line([x, y2, x + stitch, y2], fill="#1a1a1a", width=max(2, s // 220))
    f = ImageFont.truetype(io.BytesIO(font_bytes), int(s * 0.2))
    d.text((s / 2, s / 2), "MC", font=f, fill="#1a1a1a", anchor="mm")
    im.resize((size, size), Image.LANCZOS).save(OUT / path)

OUT.mkdir(parents=True, exist_ok=True)
icon(192, "icon-192.png", 0.12)
icon(512, "icon-512.png", 0.12)
icon(512, "icon-maskable-512.png", 0.2)
icon(180, "apple-touch-icon.png", 0.12)
print("ok", sorted(p.name for p in OUT.iterdir()))
