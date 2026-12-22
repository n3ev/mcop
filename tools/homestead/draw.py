#!/usr/bin/env python3
"""Draw the homestead's sprites: python3 tools/homestead/draw.py  (needs pillow)

Original pixel art, one character per pixel, saved to
public/assets/textures/homestead/. The cabin is built block by block from the
site's own block textures plus the windows and door drawn here.
"""
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2] / 'public/assets/textures'
OUT = ROOT / 'homestead'
OUT.mkdir(exist_ok=True)

PAL = {
    '.': None, 'k': '#1b120b', 'K': '#2e1d10', 'b': '#4a2f1a', 'B': '#6b4526', 'n': '#8a5c34', 'N': '#a87545',
    'w': '#f6efe0', 'W': '#d8cdb8', 'g': '#9aa0a6', 'G': '#5d636b', 'd': '#3a3f46',
    'r': '#8e2323', 'R': '#b83232', 'e': '#d95050', 'o': '#c8701f', 'O': '#e58f35', 'y': '#ffc04a', 'Y': '#ffe89a',
    'p': '#f2a0a0', 'c': '#3f7d8f', 'C': '#69b3bd', 'l': '#a8dbe0', 't': '#7a6a3c', 'T': '#a8935a', 's': '#c9b57e',
    'm': '#46682c', 'M': '#6f9a3f', 'q': '#e8795f', 'Q': '#b94f40', 'z': '#fff7d1',
}


def sprite(name, rows):
    w = max(map(len, rows))
    im = Image.new('RGBA', (w, len(rows)))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if PAL[ch]:
                im.putpixel((x, y), tuple(int(PAL[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    if name:
        im.save(OUT / f'{name}.png')
    return im


def strip(name, frames):
    ims = [sprite(None, f) for f in frames]
    w, h = ims[0].size
    out = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims):
        out.paste(im, (i * w, 0))
    out.save(OUT / f'{name}.png')


sprite('note-block', [
    'KKKKKKKKKKKKKKKK',
    'KnBnBBnBBnBnBBnK',
    'KBbbbbbbbbbbbbBK',
    'KnbKKKKKKKKKKbnK',
    'KBbKbbbbbkbbKbBK',
    'KBbKbbbbbkkbKbnK',
    'KnbKbbbbbkbkKbBK',
    'KBbKbbbbbkbbKbBK',
    'KBbKbbbbbkbbKbnK',
    'KnbKbbkkkkbbKbBK',
    'KBbKbkkkkkbbKbBK',
    'KBbKbbkkkbbbKbnK',
    'KnbKKKKKKKKKKbBK',
    'KBbbbbbbbbbbbbBK',
    'KnBBnBnBBnBBnBnK',
    'KKKKKKKKKKKKKKKK',
])

CHEST = [
    'kkkkkkkkkkkkkk',
    'kOoOoOOoOoOOok',
    'koooooooooooOk',
    'kOoooooooooook',
    'koooookkkooook',
    'kkkkkkkgwkkkkk',
    'kKKKKKkgGkKKKk',
    'koooookgGkoook',
    'kOooookkkoooOk',
    'kooooooooooook',
    'kOoooooooooook',
    'koooooooooooOk',
    'kOoOoOOoOoOook',
    'kkkkkkkkkkkkkk',
]
sprite('chest', CHEST)
sprite('chest-open', [
    'kkkkkkkkkkkkkk',
    'kKbKbKKbKbKKbk',
    'kbKKKKKKKKKKKk',
    'kKKKKkkkKKKKbk',
    'kkkkkkgwkkkkkk',
    'k............k'.replace('.', 'k'),
    'kkyykkkkCCkkkk',
    'kyYYykkClCCkek',
    'kkkkkkkkkkkkkk',
    'kOooooooooooOk',
    'kooooooooooook',
    'kOoooooooooook',
    'koooooooooooOk',
    'kOoOoOOoOoOook',
    'kkkkkkkkkkkkkk',
])

# a ginger cat, sitting; the tail flicks and the eyes blink
CAT = [
    '................',
    '...kk....kk.....',
    '..kOOk..kOOk....',
    '..kOpOkkOpOk....',
    '..kOOoOOoOOk....',
    '..kOkOOOOkOk....',
    '..kOkOwwOkOk....',
    '..kOOwppwOOk....',
    '...kOwwwwOk.....',
    '...kOOwwOOok....',
    '..kOoOwwOoOOk...',
    '..kOOOwwOOooOk..',
    '..kOoOwwOoOOOkk.',
    '..kOOOwwOOOooOOk',
    '..kwwOwwOwwOOOk.',
    '..kkkkkkkkkkkk..',
]
blink = list(CAT)
blink[5] = '..kOOOOOOOOk....'
blink[6] = '..kOkOwwOkOk....'
tail = list(CAT)
tail[10] = '..kOoOwwOoOOk.kk'
tail[11] = '..kOOOwwOOooOkOk'
tail[12] = '..kOoOwwOoOOOOk.'
tail[13] = '..kOOOwwOOOooOk.'
strip('cat', [CAT, tail, blink])

sprite('bed', [
    'kk..............................',
    'kNk.............................',
    'kNkkkkkkk.......................',
    'kNkwwwwwWkkkkkkkkkkkkkkkkkkkk...',
    'kNkwwwwwwWeeeeeeeeeeeeeeeeeeRk..',
    'kNkwwwwwwWRRRRRRRRRRRRRRRRRRRkkk',
    'kNkWWWWWWWRRRRRRRRRRRRRRRRRRRkNk',
    'kNkwwwwwwwRRRRRRRRRRRRRRRRRRrkNk',
    'kNkWWWWWWWrRrRrRrRrRrRrRrRrRrkNk',
    'kNnnnnnnnnnnnnnnnnnnnnnnnnnnnnNk',
    'kNBBBBBBBBBBBBBBBBBBBBBBBBBBBBNk',
    'kNkkkkkkkkkkkkkkkkkkkkkkkkkkkkNk',
    'kBk..........................kBk',
    'kkk..........................kkk',
])

F = [
    ['.......y........', '......yy...y....', '..y...yYy.......', '.....yYYy..y....', '....yYYYYy......', '....OyYYYyO.....',
     '...OyYzYYYyO....', '...OyYzzzYyO....', '..OOyYzzzYyOO...'],
    ['................', '....y...y.......', '.......yy...y...', '......yYYy......', '..y..yYYYy......', '....OyYYYYyO....',
     '....OyYYzYyO....', '...OyYzzzYyO....', '..OOyYzzzYyOO...'],
    ['.........y......', '...y............', '.....yy..y......', '.....yYyy.......', '....yYYYYy..y...', '...OyYYYyO......',
     '...OyYYzYyO.....', '...OyYzzzYyO....', '..OOyYzzzYyOO...'],
]
LOGS = ['.kkkkkkkkkkkkkk.', 'kNnBbkBnnBkbBnNk', 'kNBbbkKbbKkbbBNk', '.kkkkkkkkkkkkkk.', '..GgGgGgGgGgGg..']
strip('campfire', [f + LOGS for f in F])

FISH = {
    'cod': ('tTsW', ['................', '................', '................', '......kkkk......', '....kkttttkk..kk', '...kttTTTTttkkTk', '..kTwkTTTTTTTTtk',
                     '..kTkkTTTTTTTtk.', '..kssssTTTssTTtk', '...kkssssskkkkTk', '.....kkkkk....kk']),
    'salmon': ('', ['................', '................', '......kkkk......', '....kkQQQQkk..kk', '...kQQqqqqQQkkQk', '..kqwkqqqqqqqqQk', '..kqkkqqqqqqqQk.',
                    '..kWWWWqqqWWqqQk', '...kkWWWWWkkkkQk', '.....kkkkk....kk']),
    'pufferfish': ('', ['......y..y..y...', '....y.kkkkk.....', '.....kyyyyyk.y..', '...ykyyyyyyyk...', '..k.kywkyywkykk.', '.kykkykkyykkyyyk', '..kykyyyyyyyykk.',
                        '....kyYkkYYyk...', '...y.kYYYYYk.y..', '......kkkkk.....', '.....y..y..y....']),
    'boot': ('', ['................', '...kkkkkk.......', '...kNnnBk.......', '...kNnnBk.......', '...kNnnBk.......', '...kNnnBk.......', '...kNnnBkk......',
                  '...kNnnnnBkkk...', '...kNnnnnnnnBk..', '...kBBBBBBBBBk..', '...kkkkkkkkkkk..']),
}
for name, (_, rows) in FISH.items():
    sprite(name, rows)
sprite('bobber', ['..k..', '.kek.', 'keRRk', 'kRRrk', 'kwwWk', '.kWk.', '..k..'])

# ── the cabin ──
B = 16
tex = {n: Image.open(ROOT / 'blocks' / f'{n}.png').convert('RGBA') for n in ('planks', 'log', 'topbar', 'stone', 'gravel')}
shade = lambda im, k: ImageEnhance.Brightness(im).enhance(k)
WINDOW = sprite(None, [
    'KKKKKKKKKKKKKKKK', 'KnnnnnnnnnnnnnnK', 'KnyyyyyKKyyyyynK', 'KnyYYYyKKyYYYynK', 'KnyYzYyKKyYzYynK', 'KnyYYYyKKyYYYynK', 'KnyyyyyKKyyyyynK',
    'KnKKKKKKKKKKKKnK', 'KnKKKKKKKKKKKKnK', 'KnyyyyyKKyyyyynK', 'KnyYYYyKKyYYYynK', 'KnyYYyyKKyYYyynK', 'KnyyyyOKKyyyyOnK', 'KnOOOOOKKOOOOOnK', 'KnnnnnnnnnnnnnnK', 'KKKKKKKKKKKKKKKK'])
DOOR = sprite(None, ['KKKKKKKKKKKKKKKK', 'KBnnnnnnnnnnnnBK', 'KnKKKKKnnKKKKKnK', 'KnKyyyKnnKyyyKnK', 'KnKyYyKnnKyYyKnK', 'KnKyyyKnnKyyyKnK', 'KnKKKKKnnKKKKKnK', 'KBnnnnnnnnnnnnBK']
              + ['KnbbbbbnnbbbbbnK', 'KnbBBBbnnbBBBbnK', 'KnbBBBbnnbBBBbnK', 'KnbBBBbnnbBBBbnK', 'KnbbbbbnnbbbbbnK', 'KBnnnnnnnnnnnnBK', 'KnnnnnnnnnnnkgnK', 'KBnnnnnnnnnnkknK']
              + ['KnbbbbbnnbbbbbnK', 'KnbBBBbnnbBBBbnK'] + ['KnbBBBbnnbBBBbnK'] * 9 + ['KnbbbbbnnbbbbbnK', 'KBnnnnnnnnnnnnBK', 'KBnnnnnnnnnnnnBK', 'KBBBBBBBBBBBBBBK', 'KKKKKKKKKKKKKKKK'])
W_, H_ = 11, 9
cab = Image.new('RGBA', (W_ * B, H_ * B))
put = lambda im, x, y: cab.alpha_composite(im, (int(x * B), int(y * B)))
for y in range(3):                                   # chimney, behind the roof
    put(shade(tex['stone'], 0.62), 8, y + 0.5)
for row in range(5):                                 # gable: planks under a stepped dark oak roof
    y = 1 + row
    left = 5 - row - 0.5 if row else 4.5
    for i in range(int(row * 2 + 2)):
        x = left + i - (0 if row else 0)
        if x + 1 > W_ or x < 0:
            continue
        put(shade(tex['planks'], 0.74), x, y)
    for x in (left - 0.5, left + row * 2 + 1.5):
        if -0.01 <= x <= W_ - 1:
            put(shade(tex['topbar'], 1.05), x, y)
put(shade(tex['topbar'], 1.05), 4.5, 0.6)
put(shade(tex['topbar'], 1.05), 5.5, 0.6)
for x in range(W_):                                  # eaves
    if 0 <= x:
        put(shade(tex['topbar'], 0.82), x, 5)
for y in (6, 7, 8):                                  # walls
    for x in range(1, W_ - 1):
        put(shade(tex['planks'], 0.86) if y < 8 else shade(tex['stone'], 0.7), x, y)
    for x in (1, W_ - 2):
        put(shade(tex['log'], 0.95), x, y)
put(WINDOW, 5, 3)
put(WINDOW, 2.5, 6.4)
put(WINDOW, 7.5, 6.4)
put(DOOR, 5, 7)
dark = Image.new('RGBA', (B * (W_ - 2), 3), (0, 0, 0, 90))   # shadow under the eaves
cab.alpha_composite(dark, (B, 6 * B))
cab.save(OUT / 'cabin.png')
print('drew', len(list(OUT.glob('*.png'))), 'sprites')

# the ground the homestead stands on: grass over loose dirt with a ragged
# underside, twelve blocks wide so the repeat isn't obvious
_grass = Image.open(ROOT / 'blocks/grass-side.png').convert('RGBA')
_dirt = Image.open(ROOT / 'blocks/dirt.png').convert('RGBA')
_stone = Image.open(ROOT / 'blocks/stone.png').convert('RGBA')
ground = Image.new('RGBA', (16 * 12, 16 * 3))
for x in range(12):
    ground.paste(_grass, (x * 16, 0))
    ground.paste(ImageEnhance.Brightness(_stone if x in (4, 9) else _dirt).enhance(0.86), (x * 16, 16))
    if x in (1, 2, 5, 8, 9, 10):
        ground.paste(ImageEnhance.Brightness(_stone if x in (2, 9) else _dirt).enhance(0.7), (x * 16, 32))
ground.save(OUT / 'ground.png')
Image.open(OUT / 'cat.png').crop((0, 0, 16, 16)).save(OUT / 'cat-face.png')
