"""Offline, deterministic Instagram poster renderer (1080 x 1920)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

CREAM = '#F6F2E8'
INK = '#222824'
MUTED = '#59615B'
ACCENTS = {'green': '#24654E', 'red': '#A13B36'}


def font(size, bold=False):
    candidates = (["DejaVuSans-Bold.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"] if bold else ["DejaVuSans.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf", "C:/Windows/Fonts/arial.ttf"])
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def wrap(draw, text, fnt, width):
    lines = []
    for paragraph in text.splitlines() or ['']:
        line = ''
        for word in paragraph.split():
            # Also split long unbroken words to guarantee width.
            while draw.textlength(word, font=fnt) > width:
                if line:
                    lines.append(line); line = ''
                cut = 1
                while cut < len(word) and draw.textlength(word[:cut+1], font=fnt) <= width:
                    cut += 1
                lines.append(word[:cut]); word = word[cut:]
            candidate = (line + ' ' + word).strip()
            if line and draw.textlength(candidate, font=fnt) > width:
                lines.append(line); line = word
            else:
                line = candidate
        if line:
            lines.append(line)
    return '\n'.join(lines)


def fit(draw, text, box, size, min_size, color, bold=False):
    x, y, w, h = box
    for sz in range(size, min_size-1, -2):
        fnt = font(sz, bold)
        lines = wrap(draw, text, fnt, w)
        spacing = max(3, sz//5)
        bounds = draw.multiline_textbbox((0, 0), lines, font=fnt, spacing=spacing)
        if bounds[2]-bounds[0] <= w and bounds[3]-bounds[1] <= h:
            draw.multiline_text((x-bounds[0], y-bounds[1]), lines, font=fnt, fill=color, spacing=spacing)
            return
    raise ValueError('Poster text does not fit its designated area; shorten the text.')


def render_poster(spec, path: Path):
    im = Image.new('RGB', (1080, 1920), CREAM)
    d = ImageDraw.Draw(im)
    accent = ACCENTS[spec.accent]
    # Keep essential content inside conservative 9:16 overlay margins.
    fit(d, 'THE TESTING ACADEMY  /  FIELD NOTES', (86, 258, 908, 42), 30, 24, accent, True)
    d.line((86, 318, 994, 318), fill=accent, width=4)
    fit(d, spec.headline, (86, 355, 908, 262), 94, 44, INK, True)
    fit(d, spec.subtitle, (86, 644, 908, 112), 40, 20, MUTED)
    for i, point in enumerate(spec.points):
        y = 800 + i * 200
        d.rounded_rectangle((86, y, 994, y+180), radius=22, fill='#FFFCF5', outline='#D9D8D0', width=2)
        d.rounded_rectangle((111, y+25, 183, y+97), radius=14, fill=accent)
        fit(d, f'{i+1:02}', (125, y+44, 50, 38), 31, 24, '#FFFFFF', True)
        fit(d, point.label, (211, y+25, 750, 50), 37, 20, INK, True)
        fit(d, point.detail, (211, y+87, 750, 74), 31, 17, MUTED)
    d.rounded_rectangle((86, 1425, 994, 1570), radius=20, fill=accent)
    fit(d, spec.takeaway, (119, 1450, 842, 98), 43, 20, '#FFFFFF', True)
    fit(d, 'Pramod Dutta  |  TheTestingAcademy', (86, 1602, 908, 45), 30, 23, MUTED)
    im.save(path, 'PNG', optimize=True)
