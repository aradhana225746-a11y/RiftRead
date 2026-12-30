"""Exercise the built artifact over loopback without any third-party service."""
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class PageHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != '/':
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write((ROOT / 'index.html').read_bytes())


def smoke():
    with ThreadingHTTPServer(('127.0.0.1', 0), PageHandler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.wait_for_function('document.fonts.status==="loaded"')
        assert '77%' in page.inner_text('#bars')
        assert page.locator('#examples tbody tr').count() == 14
        page.screenshot(path=str(ROOT / 'evidence' / 'scouting.png'))
        page.click('#model')
        assert '57 of 92' in page.inner_text('#content')
        page.click('#close')
        page.click('#save')
        page.click('nav [data-page=book]')
        page.fill('textarea', 'Track enemy support at 13:00')
        page.reload()
        page.click('nav [data-page=book]')
        assert '13:00' in page.input_value('textarea')
        with page.expect_download() as download:
            page.click('#notes')
        assert '13:00' in download.value.path().read_text()
        page.click('nav [data-page=library]')
        page.fill('#search', 'IR-09')
        assert page.locator('#history tbody tr').count() == 3
        assert page.locator("#history button").all_text_contents() == ["Explore"] * 3
        page.click('#history button')
        page.select_option('#team', 'Nova Five')
        page.click('#objectives button:nth-child(2)')
        page.click('#sides button:nth-child(2)')
        page.click('#plus')
        assert page.input_value('#minute') == '19'
        page.focus('#gold')
        page.keyboard.press('End')
        assert page.inner_text('#delta') == '+5,000'
        page.click('#upload')
        page.set_input_files('#csv', {'name': 'bad.csv', 'mimeType': 'text/csv', 'buffer': b'bad'})
        page.wait_for_selector('#error:not(:empty)')
        data = (ROOT / 'sample.csv').read_text().splitlines()
        page.set_input_files('#csv', {'name': 'few.csv', 'mimeType': 'text/csv',
                                      'buffer': '\n'.join(data[:3]).encode()})
        page.wait_for_selector('#modal', state='hidden')
        assert page.is_disabled('#save')
        assert 'Collect more' in page.text_content('#advice')
        page.click('#dataset')
        page.click('#reset')
        with page.expect_download() as download:
            page.click('#export')
        assert 'Simulated data' in download.value.path().read_text()
        for width in [320, 390, 768, 1024, 1280]:
            page.set_viewport_size({'width': width, 'height': 920})
            assert page.evaluate('document.body.scrollWidth <= innerWidth'), width
            if width == 390:
                page.wait_for_selector("#toast", state="hidden")
                page.screenshot(path=str(ROOT / 'evidence' / 'mobile.png'), full_page=True)
        assert not errors, errors
        print(
            'PASS: desktop, mobile, model, playbook persistence, downloads, library, filters, invalid CSV, small sample')
        browser.close()
        server.shutdown()


if __name__ == '__main__':
    smoke()
