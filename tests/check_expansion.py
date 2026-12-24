"""Run local Chromium checks on the feature under its published slug."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check():
    slug = 'aircheckdiary'
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        (Path(tmp)/slug).symlink_to(ROOT/'dist', target_is_directory=True)
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=tmp)) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            for width in (320, 800, 1360):
                p = browser.new_page(viewport={'width': width, 'height': 900})
                p.set_default_timeout(6000)
                p.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body='', content_type='text/javascript'))
                errors = []
                p.on('pageerror', lambda exc: errors.append(str(exc)))
                p.goto(f'http://127.0.0.1:{server.server_port}/{slug}/')
                p.locator('a[href="./across-the-dial/"]').first.click()
                exercise(p)
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert not errors, errors
                if os.getenv('CAPTURE'):
                    p.screenshot(path=os.path.join(os.environ['CAPTURE'], f'{slug}-{width}.png'))
                p.close()
            server.shutdown()
        browser.close()


def exercise(p):
    expect(p.locator('#stats')).to_contain_text('832 starts · 31 reporting codes')
    p.select_option('#code', 'ASN')
    p.locator('#graph button').first.click()
    p.click('#stops summary >> nth=0')
    expect(p.locator('details[open] pre').first).to_contain_text('The Littlest Hobo')
    p.reload()
    expect(p.locator('#code')).to_have_value('ASN')
    expect(p.locator('#day')).to_have_value('1')
    p.fill('#query','nonexistent123')
    expect(p.locator('#count')).to_contain_text('No PGR')
    p.fill('#query','hudson and rex')
    p.locator('#matches button').first.click()
    expect(p.locator('#stats')).to_contain_text('3,430')
    p.select_option('#month','2026-09')
    expect(p.locator('#stats')).to_contain_text('3,053')
    p.locator('#choices button').first.click()
    p.locator('#matches button').first.click()
    expect(p.locator('#stats')).to_contain_text('851 starts')


if __name__ == '__main__':
    check()
