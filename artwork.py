"""Draw original layered vector landscape for the scouting banner."""
import random
from pathlib import Path

rng = random.Random(204)
out = ['''<svg viewBox="0 0 1000 250" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
<linearGradient id="sky" x2="0.25" y2="1">
<stop offset="0" stop-color="#182723"/><stop offset=".64" stop-color="#586f45"/><stop offset="1" stop-color="#bed666"/></linearGradient>
<linearGradient id="sun" x2="0" y2="1"><stop offset="0" stop-color="#edff88"/><stop offset="1" stop-color="#caff39"/></linearGradient>
<linearGradient id="fade"><stop offset="0" stop-color="#121817"/><stop offset=".24" stop-color="#121817" stop-opacity=".94"/><stop offset=".63" stop-color="#121817" stop-opacity="0"/></linearGradient>
</defs>
<path fill="url(#sky)" d="M0 0H1000V250H0z"/>
<circle cx="735" cy="128" r="103" fill="url(#sun)"/>
<g stroke="#e3ff8a" fill="none" opacity=".4"><circle cx="735" cy="128" r="113"/><circle cx="735" cy="128" r="133" stroke-dasharray="1 8"/></g>''']
for i in range(42):
    x, y = rng.randint(200, 1060), rng.randrange(15, 205)
    out.append(f'<path d="M{x} {y}l-135 5 91 -6 22 -5 83 3Z" fill="#dff5a1" opacity=".11"/>')
for level, color in enumerate(['#66794b', '#435c42', '#304a39', '#1e342e', '#101e1c']):
    y = 155 + level * 20
    edges = []
    for x in range(0, 1021, 10):
        y = max(80 + level * 19, min(190 + level * 14, y + rng.randrange(-17, 17)))
        height = int(y + (210 + level * 13 - y) * max(0.0, 1 - abs(x - 720) / 135))
        edges.append((x, height))
    out.append(f'<path fill="{color}" d="M0 260' + ''.join(f'L{x} {h}' for x, h in edges) + 'V260Z"/>')
    if level >= 2:
        for x, h in edges:
            k = rng.randint(6, 17) * level / 3
            out.append(
                f'<path fill="{color}" transform="translate({x} {h + 5}) scale({k / 20:.2f})" d="M0 -30L-4 -17L-2 -18L-7 -10L-4 -11L-10 2H10L4 -11L7 -10L2 -18L4 -17Z"/>')
out.append('''<g fill="#101c1c" transform="translate(745 115) rotate(-9)">
<!-- Tail, shoulders and horned head -->
<path d="M-26 0Q-14 -12 17 -5C52 1 45 35 97 30Q135 25 148 0Q144 30 104 37C49 47 43 13 15 15L-6 17Q-23 21 -35 7L-55 4L-63 12L-81 13L-85 7L-70 2L-68 -3L-49 -7L-25 -24L-36 -10L-10 -25L-21 -9Z"/>
<path d="M-13 2Q6 -31 30 -51L65 -57L87 -78L85 -64L163 -83Q122 -59 129 -41Q100 -44 94 -21Q63 -28 55 -4Q36 -16 28 8Z"/>
<path d="M-12 1L-47 -30L-71 -37L-92 -62L-91 -49L-160 -79L-117 -43L-128 -46Q-97 -22 -113 -9Q-83 -24 -79 -9Q-61 -22 -36 6Z"/>
<path d="M-19 11l-18 21 -14 2 8 -6 12 -24M10 8l8 22 -13 11 9 -2 5 -4 10 -4 -6 -21M-43 5l-21 16 -12 -3 10 -2 9 -10"/>
<path fill="#425339" d="M-7 0L32 -47L66 -54L29 -41L15 -18L48 -41L24 -16L21 -6ZM-32 -6L-82 -44L-62 -33L-48 -30ZM44 12Q63 34 95 33Q67 38 44 12"/>
<path fill="#eaff74" d="M-67 2l9 -2 -6 4z"/>
</g>
<path d="M0 0H1000V250H0z" fill="url(#fade)"/>
</svg>''')
Path(__file__).with_name('assets').joinpath('ridge.svg').write_text('\n'.join(out), encoding='utf-8')
