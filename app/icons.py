# Renders the launcher icons (legacy, adaptive foreground, themed monochrome) from one SVG drawing: sixteen of the
# app's hundred shares, coloured by whose hands they are in.
import os
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
RES = os.path.join(HERE, 'res')
BG = '#ffffff'
WIDE, FAM, STATE, CORP, FUND = '#c9c9c4', '#2b50ee', '#b3241d', '#0ba38a', '#d39a14'
GRID = [WIDE, WIDE, WIDE, FAM,
        WIDE, WIDE, FAM,  FAM,
        WIDE, FAM,  STATE, STATE,
        FAM,  STATE, CORP, FUND]

# Drawing in the 108-unit adaptive-icon grid; everything sits inside the 66-unit safe circle.
def art(mono=False):
    s, g = 9.6, 2.5
    o = 54 - (4 * s + 3 * g) / 2
    out = []
    for i, c in enumerate(GRID):
        x, y = o + (i % 4) * (s + g), o + (i // 4) * (s + g)
        if mono:  # one colour: the coloured shares solid, the grey ones faint
            out.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{s}" height="{s}" fill="#ffffff" fill-opacity="{0.45 if c == WIDE else 1}"/>')
        else:
            out.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{s}" height="{s}" fill="{c}"/>')
    return ''.join(out)

def svg(kind, px):
    if kind == 'legacy':  # rounded square, art scaled so the safe zone fills most of the icon
        vb = '20 20 68 68'
        body = f'<rect x="20" y="20" width="68" height="68" rx="14" fill="{BG}"/>' + art()
    elif kind == 'fg':
        vb, body = '0 0 108 108', art()
    else:
        vb, body = '0 0 108 108', art(mono=True)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="{vb}">{body}</svg>'

DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
with sync_playwright() as p:
    exe = os.environ.get('CHROMIUM')
    b = p.chromium.launch(**({'executable_path': exe} if exe else {}))
    pg = b.new_page()
    for d, m in DENS.items():
        out = os.path.join(RES, f'mipmap-{d}'); os.makedirs(out, exist_ok=True)
        for kind, name, base in (('legacy', 'ic_launcher', 48), ('fg', 'ic_launcher_fg', 108), ('mono', 'ic_launcher_mono', 108)):
            px = round(base * m)
            pg.set_viewport_size({'width': px, 'height': px})
            pg.set_content(f'<html><body style="margin:0;background:transparent">{svg(kind, px)}</body></html>')
            pg.locator('svg').screenshot(path=os.path.join(out, name + '.png'), omit_background=True)
    # preview sheet for checking by eye: legacy, adaptive in a circle and a squircle (72 of 108 units show), themed
    mask = lambda r, bg, k: f'<div style="display:inline-block;margin:12px;width:144px;height:144px;border-radius:{r};overflow:hidden;background:{bg}"><div style="margin:-36px">{svg(k, 216)}</div></div>'
    pg.set_viewport_size({'width': 760, 'height': 180})
    pg.set_content(f'<html><body style="margin:0;background:#6d7b8a">{mask("50%", BG, "fg")}{mask("38px", BG, "fg")}{mask("50%", "#2d3b52", "mono")}<div style="display:inline-block;margin:12px">{svg("legacy", 144)}</div></body></html>')
    pg.screenshot(path=os.environ.get('PREVIEW', os.path.join(HERE, 'icon-preview.png')))
    b.close()
print('icons written')
