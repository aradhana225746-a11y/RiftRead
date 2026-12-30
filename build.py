"""Generate reproducible fictional scouting notes and a portable offline build."""
import base64
import csv
import io
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HEADER = 'team,match,minute,objective,side,gold,response'.split(',')
TEAMS = ('Ironclad', 'Nova Five', 'Ghost Harbor')
ACTIONS = ('Contest', 'Trade', 'Yield')


def generate():
    rng = random.Random(921)
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator='\n')
    writer.writerow(HEADER)
    for index, team in enumerate(TEAMS):
        for match in range(1, 49):
            side = rng.choice(['Blue', 'Red'])
            gold = rng.choice([-3000, -1500, 0, 1500, 3000])
            for minute, target in [(13, 'Dragon'), (17, 'Herald'), (26, 'Baron')]:
                gold = max(-4500, min(4500, gold + rng.choice([-1000, 0, 1000])))
                pressure = (0.55, 0.32, 0.44)[index] + gold / 12000
                if target == 'Dragon' and index == 0:
                    pressure += 0.2
                if target == 'Herald' and index == 1:
                    pressure -= 0.2
                roll = rng.random()
                if roll < pressure:
                    response = 'Contest'
                elif rng.random() < (0.74 if index != 2 else 0.36):
                    response = 'Trade'
                else:
                    response = 'Yield'
                writer.writerow([team, f'{team[:2].upper()}-{match:02}', minute + rng.randint(-1, 2),
                                 target, side, gold, response])
    return buf.getvalue()


def build():
    data = generate()
    (ROOT / 'sample.csv').write_text(data, encoding='utf-8')
    page = (ROOT / 'template.html').read_text(encoding='utf-8')
    for token, name in [('STYLE', 'style.css'), 
                        ('ENGINE', 'engine.js'), ('APP', 'app.js')]:
        page = page.replace('@@' + token, (ROOT / name).read_text(encoding='utf-8'))
    dragon = base64.b64encode((ROOT / 'assets/dragon.png').read_bytes()).decode()
    page = page.replace('@@SCENE', dragon)
    font = base64.b64encode((ROOT / 'assets/display.ttf').read_bytes()).decode()
    page = page.replace('@@FONT', font).replace('@@DATA', data.strip())
    license_text = (ROOT / 'assets/OFL.txt').read_text(encoding='utf-8')
    page = page.replace('</body>', '<script type="text/plain" id="font-license">' + license_text + '</script></body>')
    if '@@' in page:
        raise ValueError('Unresolved build token')
    (ROOT / 'index.html').write_text(page, encoding='utf-8')


if __name__ == '__main__':
    build()
