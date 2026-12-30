"""Record a silent, captioned walkthrough of the actual browser UI with FFmpeg."""
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def record():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        page.set_content((ROOT / 'index.html').read_text())
        page.wait_for_function('document.fonts.status==="loaded"')
        page.add_style_tag(content='''
          #caption {position:fixed;bottom:0;left:0;width:100%;padding:19px 0;
          color:white;background:#070a0b;text-align:center;font:600 20px Arial;
          z-index:99999;border-top:2px solid #c2fa56;pointer-events:none}
          body {padding-bottom:85px}
        ''')
        encoder = subprocess.Popen([
            'ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '6',
            '-i', '-', '-an', '-vcodec', 'libx264', '-threads', '3', '-preset', 'fast',
            '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '24', '-movflags', '+faststart',
            'RiftRead-demo.mp4'
        ], stdin=subprocess.PIPE)

        def frame(count):
            image = page.screenshot()
            for _ in range(count):
                encoder.stdin.write(image)

        def caption(text, seconds=4):
            page.evaluate("""text=>{
              let box=document.getElementById('caption')||document.createElement('div');
              box.id='caption'; box.textContent=text; document.body.append(box)
            }""", text)
            page.wait_for_timeout(340)
            frame(seconds * 6)

        def pan(y):
            start = page.evaluate('scrollY')
            for n in range(1, 7):
                page.evaluate('y=>scrollTo(0,y)', start + (y - start) * n / 6)
                frame(1)

        caption('RiftRead   /   Will Ironclad fight for Dragon at minute 14?')
        page.click('#upload')
        frame(18)
        page.set_input_files('#csv', str(ROOT / 'sample.csv'))
        page.wait_for_selector('#modal', state='hidden')
        page.wait_for_timeout(3000)
        page.click("#sides button:first-child")
        page.fill("#minute", "14")
        page.locator("#minute").blur()
        assert "77%" in page.inner_text("#bars")
        caption('We imported fictional scouting notes. Real teams can use the same seven CSV columns.', 5)
        pan(320)
        caption('With even gold, the nearest matches give Contest a 77% weighted share.', 5)
        page.click('#sweep button:first-child')
        caption('Put Ironclad 3,000 gold behind. The same call now looks much less certain.', 5)
        pan(795)
        caption('Check the match IDs and gold gaps. Lower distance means a closer comparison.', 5)
        caption('The baseline wins here, 59 to 57. Review the footage before locking in a call.', 5)
        pan(270)
        page.click('#sweep button:nth-child(3)')
        page.click('#save')
        page.wait_for_timeout(3000)
        caption('Save the setup and its evidence for the next practice block.')
        pan(0)
        page.click('nav [data-page=book]')
        page.fill('textarea',
                  '13:00 | Support calls river vision. Jungle holds the exit. Review the flank after the scrim.')
        caption('Add role assignments, then export the playbook for the team.', 5)
        with page.expect_download():
            page.click('#notes')
        page.click('nav [data-page=library]')
        page.fill('#search', 'IR-09')
        caption('Search a single game to revisit each objective decision.')
        page.click('#history button')
        page.click('#objectives button:last-child')
        page.select_option('#team', 'Nova Five')
        caption('New opponent, new objective. The model recomputes locally, with no API key.', 5)
        caption("Built with Codex. PyCharm inspected the Python build tools and SVG artwork.", 4)
        encoder.stdin.close()
        assert encoder.wait() == 0
        browser.close()


if __name__ == '__main__':
    record()
