"""Cuts src/fonts/mplus1-heading-ja.woff2 out of M PLUS 1 (SIL Open Font License).

The app sets Japanese headings and main buttons in one heavy weight of M PLUS 1, next to Archivo
for letters and figures. Only the characters that the Japanese wording uses are kept, so run this
again when tests/headingFont.test.ts says that a character is missing:

    pip install fonttools brotli
    curl -Lo MPLUS1.ttf 'https://github.com/google/fonts/raw/main/ofl/mplus1/MPLUS1%5Bwght%5D.ttf'
    python3 scripts/subset-heading-font.py MPLUS1.ttf
"""
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "src/fonts"
WEIGHT = 880

wording = "".join((ROOT / f"src/i18n/{name}.ts").read_text("utf-8") for name in ("messages", "hands"))
kanji = set(re.findall(r"[\u3400-\u9fff]", wording))
kana = {chr(c) for c in [*range(0x3041, 0x3097), *range(0x3099, 0x3100)]}
marks = set("　、。「」『』・〜！？：＋−＝（）％々")
chars = "".join(sorted(kanji | kana | marks))

# Full-width marks carry half an em of air, which tears holes into a short heading: set them to
# their own width, with this much space (in 1/1000 em) to the left and right.
TIGHT = {"、": (40, 200), "。": (40, 200), "？": (70, 80), "！": (90, 90), "・": (110, 110), "：": (110, 110), "「": (150, 40), "『": (150, 40), "（": (150, 40), "」": (40, 150), "』": (40, 150), "）": (40, 150)}


def tighten(font: TTFont) -> None:
    glyf, metrics, names = font["glyf"], font["hmtx"], font.getBestCmap()
    for char, (left, right) in TIGHT.items():
        name = names[ord(char)]
        glyph = glyf[name]
        shift = left - glyph.xMin
        if glyph.isComposite():
            for part in glyph.components:
                part.x += shift
        else:
            glyph.coordinates.translate((shift, 0))
        glyph.recalcBounds(glyf)
        metrics[name] = (glyph.xMax + right, glyph.xMin)


font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {"wght": WEIGHT})
options = subset.Options()
options.flavor = "woff2"
options.layout_features = ["kern", "ccmp"]
options.name_IDs = [0, 1, 2, 13, 14]
options.drop_tables += ["STAT", "DSIG"]
cutter = subset.Subsetter(options)
cutter.populate(text=chars)
cutter.subset(font)
tighten(font)
out = FONTS / "mplus1-heading-ja.woff2"
subset.save_font(font, str(out), options)

have = "".join(chr(c) for c in sorted(font.getBestCmap()))
(FONTS / "mplus1-heading-ja.chars.txt").write_text(have, "utf-8")
print(f"{len(have)} characters, {out.stat().st_size / 1024:.0f} KB; not in the font: {''.join(sorted(set(chars) - set(have))) or 'none'}")
