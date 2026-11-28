"""重绘六爻应用里的乾隆通宝铜钱。

参考公有领域的清代乾隆通宝正反面照片：
- Wikimedia Commons: Coin. Qing Dynasty. Qianlong Tongbao. Bao Quan. obv.jpg
  https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Qianlong_Tongbao._Bao_Quan._obv.jpg
- Wikimedia Commons: Coin. Qing Dynasty. Qianlong Tongbao. Bao Quan. rev.jpg
  https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Qianlong_Tongbao._Bao_Quan._rev.jpg

仅参考形制与字样，未在应用中嵌入照片。所有图形均为矢量路径。
运行需要 fontTools 与 uharfbuzz：
    python scripts/build-coins.py
"""
from __future__ import annotations

import math
import os
import random
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"

CN_FONT = os.environ.get("LIUYAO_CN_FONT", "C:/Windows/Fonts/simkai.ttf")
MN_FONT = os.environ.get("LIUYAO_MN_FONT", "C:/Windows/Fonts/monbaiti.ttf")

W = 240
C = W / 2
R_OUTER = 116
R_RIM = 104
R_FIELD = 100
HOLE = 54
HOLE_INNER = 46

COPPER = {
    "rim_hi": "#d9b16c",
    "rim_mid": "#a87b3e",
    "rim_lo": "#5a3b1c",
    "field_hi": "#876230",
    "field_mid": "#624620",
    "field_lo": "#3a2814",
    "ink": "#2f1e0e",
    "ink_hi": "#efcf94",
    "patina": "#697454",
    "rust": "#8c4e2b",
}


def load_font(path: str):
    tt = TTFont(path)
    return tt, tt.getBestCmap(), tt.getGlyphSet(), tt.getGlyphOrder()


CN_TT, CN_CMAP, CN_GS, CN_ORDER = load_font(CN_FONT)
MN_TT, MN_CMAP, MN_GS, MN_ORDER = load_font(MN_FONT)


def glyph_path(gs, name: str) -> str:
    pen = SVGPathPen(gs)
    gs[name].draw(pen)
    return pen.getCommands()


def glyph_bounds(gs, name: str):
    pen = BoundsPen(gs)
    gs[name].draw(pen)
    return pen.bounds


def char_paths(ch: str, size: float, cx: float, cy: float, fill: str = COPPER["ink"]):
    name = CN_CMAP[ord(ch)]
    d = glyph_path(CN_GS, name)
    x0, y0, x1, y1 = glyph_bounds(CN_GS, name)
    scale = size / max(x1 - x0, y1 - y0)
    tx = cx - (x0 + x1) / 2 * scale
    ty = cy + (y0 + y1) / 2 * scale
    transform = f"translate({tx:.3f} {ty:.3f}) scale({scale:.6f} {-scale:.6f})"
    return (
        f'<g transform="{transform}">'
        f'<path d="{d}" fill="{COPPER["ink_hi"]}" opacity=".30" transform="translate(0.85 0.85)"/>'
        f'<path d="{d}" fill="{fill}"/>'
        f"</g>"
    )


def shape_manchu(text: str):
    blob = hb.Blob.from_file_path(MN_FONT)
    face = hb.Face(blob)
    font = hb.Font(face)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    buf.direction = "ltr"
    hb.shape(font, buf)
    return font, buf


def manchu_group(text: str, target_height: float, cx: float, cy: float, rotate: int = 90):
    """Shape Manchu horizontally, then lay it vertically with a rotation."""
    font, buf = shape_manchu(text)
    scale = target_height / sum(p.x_advance for p in buf.glyph_positions)
    paths = []
    x_cursor = 0.0
    xs = []
    ys = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = MN_ORDER[info.codepoint]
        d = glyph_path(MN_GS, name)
        x = x_cursor + pos.x_offset
        y = pos.y_offset
        xs.extend([x + glyph_bounds(MN_GS, name)[0], x + glyph_bounds(MN_GS, name)[2]])
        ys.extend([y + glyph_bounds(MN_GS, name)[1], y + glyph_bounds(MN_GS, name)[3]])
        paths.append(f'<path d="{d}" transform="translate({x:.3f} {y:.3f})"/>')
        x_cursor += pos.x_advance

    x0, x1 = min(xs), max(xs)
    y0, y1 = min(ys), max(ys)
    xc, yc = (x0 + x1) / 2, (y0 + y1) / 2
    transform = (
        f"translate({cx:.3f} {cy:.3f}) rotate({rotate}) "
        f"scale({scale:.6f} {-scale:.6f}) translate({-xc:.3f} {-yc:.3f})"
    )
    # The highlight and main path share the same transform. A single path group
    # is duplicated with a tiny offset to fake a raised casting edge.
    return (
        f'<g transform="{transform}" fill="{COPPER["ink_hi"]}" opacity=".28">'
        f'<g transform="translate(0.9 0.9)">{"".join(paths)}</g>'
        f"</g>"
        f'<g transform="{transform}" fill="{COPPER["ink"]}">{"".join(paths)}</g>'
    )


def texture(seed: int):
    rng = random.Random(seed)
    bits = []
    # Fine casting pits and patina flecks.
    for _ in range(95):
        angle = rng.random() * 6.283185
        radius = rng.uniform(18, R_FIELD - 7)
        x = C + math.cos(angle) * radius
        y = C + math.sin(angle) * radius
        if abs(x - C) < HOLE / 2 + 4 and abs(y - C) < HOLE / 2 + 4:
            continue
        size = rng.uniform(0.35, 2.2)
        color = rng.choice([COPPER["patina"], COPPER["rust"], COPPER["ink_hi"], "#3c2a17"])
        opacity = rng.uniform(0.08, 0.28)
        bits.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{size:.2f}" fill="{color}" opacity="{opacity:.2f}"/>')
    # Broad, soft patina blooms near the rim.
    for _ in range(11):
        angle = rng.random() * 6.283185
        radius = rng.uniform(R_FIELD - 30, R_FIELD - 5)
        x = C + math.cos(angle) * radius
        y = C + math.sin(angle) * radius
        rx = rng.uniform(7, 20)
        ry = rng.uniform(3, 9)
        bits.append(
            f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="{rx:.2f}" ry="{ry:.2f}" '
            f'fill="{rng.choice([COPPER["patina"], COPPER["rust"], "#3d2b16"])}" '
            f'opacity="{rng.uniform(0.06, 0.15):.2f}" '
            f'transform="rotate({rng.uniform(-60, 60):.1f} {x:.2f} {y:.2f})"/>'
        )
    # A few old scratches.
    for i in range(6):
        x1 = rng.uniform(26, 214)
        y1 = rng.uniform(26, 214)
        x2 = x1 + rng.uniform(-28, 28)
        y2 = y1 + rng.uniform(-18, 18)
        bits.append(
            f'<path d="M{x1:.1f} {y1:.1f} L{x2:.1f} {y2:.1f}" '
            f'stroke="{rng.choice(["#f1d395", "#3b2a17"])}" stroke-width=".6" '
            f'opacity="{rng.uniform(0.07, 0.16):.2f}" stroke-linecap="round"/>'
        )
    return "".join(bits)


def defs(seed: int):
    return f"""
<defs>
  <radialGradient id="rim" cx="34%" cy="27%" r="78%">
    <stop offset="0%" stop-color="{COPPER['rim_hi']}"/>
    <stop offset="52%" stop-color="{COPPER['rim_mid']}"/>
    <stop offset="100%" stop-color="{COPPER['rim_lo']}"/>
  </radialGradient>
  <radialGradient id="field" cx="42%" cy="36%" r="76%">
    <stop offset="0%" stop-color="{COPPER['field_hi']}"/>
    <stop offset="62%" stop-color="{COPPER['field_mid']}"/>
    <stop offset="100%" stop-color="{COPPER['field_lo']}"/>
  </radialGradient>
  <radialGradient id="hole" cx="38%" cy="30%" r="85%">
    <stop offset="0%" stop-color="#2a2118"/>
    <stop offset="55%" stop-color="#15110d"/>
    <stop offset="100%" stop-color="#080706"/>
  </radialGradient>
  <linearGradient id="holeEdge" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#f0d298" stop-opacity=".55"/>
    <stop offset="48%" stop-color="#7f5a2d" stop-opacity=".35"/>
    <stop offset="100%" stop-color="#2a1c10" stop-opacity=".9"/>
  </linearGradient>
  <clipPath id="fieldClip"><circle cx="{C}" cy="{C}" r="{R_RIM - 1}"/></clipPath>
  <clipPath id="coinClip"><circle cx="{C}" cy="{C}" r="{R_OUTER}"/></clipPath>
</defs>
"""


def rim_nicks():
    rng = random.Random(71)
    bits = []
    for _ in range(7):
        angle = rng.uniform(0, 6.283185)
        radius = R_OUTER - rng.uniform(0.6, 3.2)
        x = C + math.cos(angle) * radius
        y = C + math.sin(angle) * radius
        size = rng.uniform(2.0, 5.5)
        bits.append(
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{size:.1f}" '
            f'fill="#4a3017" opacity="{rng.uniform(0.18, 0.4):.2f}"/>'
        )
    return "".join(bits)


def base(seed: int):
    tex = texture(seed)
    return f"""
<g clip-path="url(#coinClip)">
  <circle cx="{C}" cy="{C}" r="{R_OUTER}" fill="url(#rim)"/>
  <circle cx="{C}" cy="{C}" r="{R_RIM}" fill="url(#field)"/>
  <g clip-path="url(#fieldClip)">{tex}</g>
  <circle cx="{C}" cy="{C}" r="{R_RIM}" fill="none" stroke="#3b2815" stroke-width="2.4"/>
  <circle cx="{C}" cy="{C}" r="{R_RIM + 3}" fill="none" stroke="#f1d197" stroke-opacity=".24" stroke-width=".9"/>
  <circle cx="{C}" cy="{C}" r="{R_OUTER - 1.4}" fill="none" stroke="#f4d69c" stroke-opacity=".30" stroke-width="1.2"/>
  <path d="M44 49 A102 102 0 0 1 169 26" fill="none" stroke="#fff0c9" stroke-opacity=".16" stroke-width="4" stroke-linecap="round"/>
  <path d="M195 193 A104 104 0 0 1 55 213" fill="none" stroke="#24170c" stroke-opacity=".34" stroke-width="5" stroke-linecap="round"/>
  {rim_nicks()}
  <rect x="{C - HOLE / 2 - 4}" y="{C - HOLE / 2 - 4}" width="{HOLE + 8}" height="{HOLE + 8}" rx="2.5" fill="none" stroke="#3b2815" stroke-width="2"/>
  <rect x="{C - HOLE / 2}" y="{C - HOLE / 2}" width="{HOLE}" height="{HOLE}" rx="1.5" fill="url(#hole)" stroke="url(#holeEdge)" stroke-width="2.4"/>
  <rect x="{C - HOLE_INNER / 2}" y="{C - HOLE_INNER / 2}" width="{HOLE_INNER}" height="{HOLE_INNER}" rx="1" fill="#080706" opacity=".62"/>
  <path d="M{C - HOLE / 2 + 2} {C + HOLE / 2 - 5} V{C - HOLE / 2 + 2} H{C + HOLE / 2 - 5}" fill="none" stroke="#d7b476" stroke-opacity=".20" stroke-width="1.2"/>
  <path d="M{C + HOLE / 2 - 3} {C - HOLE / 2 + 4} V{C + HOLE / 2 - 3} H{C - HOLE / 2 + 4}" fill="none" stroke="#000" stroke-opacity=".50" stroke-width="1.4"/>
</g>
"""


def front_svg():
    chars = (
        char_paths("乾", 47, C, 60)
        + char_paths("隆", 47, C, 180)
        + char_paths("通", 44, 181, C)
        + char_paths("寶", 44, 59, C)
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}">'
        '<title>乾隆通寶 · 字面</title>'
        '<desc>參考公有領域乾隆通寶照片重繪的矢量銅錢，字面為「乾隆通寶」。</desc>'
        f"{defs(11)}"
        f"{base(11)}"
        f"{chars}"
        f"</svg>\n"
    )


def back_svg():
    manchu = (
        manchu_group("ᠪᠣᠣ", 76, 57, C, 90)
        + manchu_group("ᠴᡳᠣᠸᠠᠨ", 88, 183, C, 90)
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}">'
        '<title>乾隆通寶 · 背面</title>'
        '<desc>參考公有領域乾隆通寶照片重繪的矢量銅錢，背面為滿文「寶泉」局名。</desc>'
        f"{defs(23)}"
        f"{base(23)}"
        f"{manchu}"
        f"</svg>\n"
    )


def main():
    OUT.mkdir(exist_ok=True)
    (OUT / "coin-front.svg").write_text(front_svg(), encoding="utf-8")
    (OUT / "coin-back.svg").write_text(back_svg(), encoding="utf-8")
    print("wrote assets/coin-front.svg and assets/coin-back.svg")


if __name__ == "__main__":
    main()
