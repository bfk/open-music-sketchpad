"""Rebuilds app/glyphs.js from Bravura: python3 tools/glyphs.py <folder with bravura.otf and metadata.json>
Needs fonttools. The npm package @vexflow-fonts/bravura has both files. Only needed to add a symbol. Anything VexFlow might draw has to be listed here."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

# our name: SMuFL name, code point, lift in staff spaces (clefs are placed from the bottom line)
WANT = {
    'treble': ('gClef', 0xE050, 1), 'alto': ('cClef', 0xE05C, 2), 'bass': ('fClef', 0xE062, 3), 'unpitched': ('unpitchedPercussionClef1', 0xE069, 2),
    'whole': ('noteheadWhole', 0xE0A2, 0), 'half': ('noteheadHalf', 0xE0A3, 0), 'black': ('noteheadBlack', 0xE0A4, 0),
    'flag8up': ('flag8thUp', 0xE240, 0), 'flag8down': ('flag8thDown', 0xE241, 0), 'flag16up': ('flag16thUp', 0xE242, 0), 'flag16down': ('flag16thDown', 0xE243, 0),
    'flat': ('accidentalFlat', 0xE260, 0), 'natural': ('accidentalNatural', 0xE261, 0), 'sharp': ('accidentalSharp', 0xE262, 0),
    'dsharp': ('accidentalDoubleSharp', 0xE263, 0), 'dflat': ('accidentalDoubleFlat', 0xE264, 0),
    'rest1': ('restWhole', 0xE4E3, 0), 'rest2': ('restHalf', 0xE4E4, 0), 'rest4': ('restQuarter', 0xE4E5, 0), 'rest8': ('rest8th', 0xE4E6, 0), 'rest16': ('rest16th', 0xE4E7, 0),
    'dot': ('augmentationDot', 0xE1E7, 0), 'stacUp': ('articStaccatoAbove', 0xE4A2, 0), 'stacDown': ('articStaccatoBelow', 0xE4A3, 0), 'accUp': ('articAccentAbove', 0xE4A0, 0), 'accDown': ('articAccentBelow', 0xE4A1, 0), 'tenUp': ('articTenutoAbove', 0xE4A4, 0), 'tenDown': ('articTenutoBelow', 0xE4A5, 0), 'fermata': ('fermataAbove', 0xE4C0, 0),
    'xwhole': ('noteheadXWhole', 0xE0A7, 0), 'xhalf': ('noteheadXHalf', 0xE0A8, 0), 'xblack': ('noteheadXBlack', 0xE0A9, 0), 'three': ('tuplet3', 0xE883, 0),
    'ppp': ('dynamicPPP', 0xE52A, 0), 'pp': ('dynamicPP', 0xE52B, 0), 'p': ('dynamicPiano', 0xE520, 0), 'mp': ('dynamicMP', 0xE52C, 0),
    'mf': ('dynamicMF', 0xE52D, 0), 'f': ('dynamicForte', 0xE522, 0), 'ff': ('dynamicFF', 0xE52F, 0), 'fff': ('dynamicFFF', 0xE530, 0),
    'flag32up': ('flag32ndUp', 0xE244, 0), 'flag32down': ('flag32ndDown', 0xE245, 0), 'rest32': ('rest32nd', 0xE4E8, 0),
    **{f'n{i}': (f'timeSig{i}', 0xE080 + i, 0) for i in range(10)},
}
src = sys.argv[1]
font, meta = TTFont(src + '/bravura.otf'), json.load(open(src + '/metadata.json'))
cmap, gs, em = font.getBestCmap(), font.getGlyphSet(), font['head'].unitsPerEm
out, k = {}, 1000 / em  # 1000 units to four staff spaces, so 250 to a space
for name, (smufl, code, lift) in WANT.items():
    pen = SVGPathPen(gs, ntos=lambda v: str(round(v)))
    gs[cmap[code]].draw(TransformPen(pen, (k, 0, 0, -k, 0, -250 * lift)))
    b, a = meta['glyphBBoxes'][smufl], meta['glyphsWithAnchors'].get(smufl, {})
    # box: left, top, right, bottom in staff spaces, y downwards, measured from where the symbol is placed
    g = {'u': code, 'd': pen.getCommands(), 'box': [b['bBoxSW'][0], round(-b['bBoxNE'][1] - lift, 3), b['bBoxNE'][0], round(-b['bBoxSW'][1] - lift, 3)]}
    st = {q: a[q] for q in ('stemUpSE', 'stemDownNW') if q in a}
    if st: g['stem'] = st
    out[name] = g
e = meta['engravingDefaults']
keep = ['staffLineThickness', 'stemThickness', 'beamThickness', 'beamSpacing', 'legerLineThickness', 'legerLineExtension', 'thinBarlineThickness', 'thickBarlineThickness', 'slurEndpointThickness', 'slurMidpointThickness', 'tieEndpointThickness', 'tieMidpointThickness', 'tupletBracketThickness']
rows = ',\n'.join(f' {json.dumps(n)}: {json.dumps(g)}' for n, g in out.items())
open('app/glyphs.js', 'w').write('/* Outlines and measurements from Bravura ' + str(meta['fontVersion']) + ', SIL Open Font License 1.1: see licenses/bravura-OFL.txt.\n   Built by tools/glyphs.py. Paths are 250 units to a staff space; boxes and measures are in staff spaces. */\n'
    'const MEASURE = ' + json.dumps({q: e[q] for q in keep}) + ';\nconst GLYPHS = {\n' + rows + '\n};\n')
print(len(out), 'symbols')
