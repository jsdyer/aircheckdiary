from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / 'aircheckdiary').symlink_to(ROOT / 'dist', target_is_directory=True)
        server = ThreadingHTTPServer(('127.0.0.1',0), partial(Quiet, directory=tmp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('AIR_CHROMIUM'))
                page = browser.new_page(viewport={'width':1280,'height':900})
                errors=[]
                page.on('pageerror',lambda exc: errors.append(str(exc)))
                page.goto(f'http://127.0.0.1:{server.server_port}/aircheckdiary/')
                # Defaults track the latest edition. Keep known broadcasts tied to their date.
                archive = json.loads((ROOT/'dist/data/archive.json').read_text())
                expect(page.locator('#date')).to_have_value(archive['editions'][-1]['first'])
                expect(page.locator('#lineup .hour')).to_have_count(6)
                page.locator('#date').select_option('2026-09-01')
                titles = page.locator('.slot h3')
                expect(titles).to_have_text(['Password','Jeopardy! Masters'])
                expect(page).to_have_title('CJCH vs CIVT · 2026-09-01 · Local TV logs · CoolCode')
                expect(page.locator('#compHeading')).to_have_text('CJCH vs CIVT at local time')
                expect(page.locator('#archivePeriod')).to_have_text('Television logs · September 2026')
                page.locator('.detail summary').first.click()
                expect(page.locator('.rawrow').first).to_contain_text('#731')
                page.locator('#time').select_option('79200')
                expect(titles).to_have_text(['Jeopardy! Masters','Password'])
                page.locator('#a').select_option('CBHT')
                page.locator('#b').select_option('CBUT')
                page.locator('#time').select_option('72000')
                expect(titles).to_have_text(['Still Standing','Still Standing'])
                expect(page.locator('#compHeading')).to_contain_text('CBHT vs CBUT')
                expect(page).to_have_title('CBHT vs CBUT · 2026-09-01 · Local TV logs · CoolCode')
                page.locator('#query').fill('Password')
                expect(page.locator('.hit').first).to_contain_text('Password')
                page.locator('.hit').first.click()
                expect(titles.first).to_have_text('Password')
                link=page.url
                page.goto(link)
                expect(titles.first).to_have_text('Password')
                (ROOT / 'browser-checks').mkdir(exist_ok=True)
                page.screenshot(path=ROOT/'browser-checks/desktop.png')
                page.set_viewport_size({'width':390,'height':844})
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.screenshot(path=ROOT/'browser-checks/mobile.png')

                page.goto(link.split('?')[0]+'?a=CJCH&b=CIVT&date=2026-09-01&t=72000')
                expect(page.locator('#prevDay')).to_be_disabled()
                expect(page.locator('.hour[aria-pressed=true] b')).to_have_text(['Password','Jeopardy! Masters'])
                before_nav = page.url
                page.locator('a[href="#evening"]').click()
                expect(page.locator('#evening')).to_be_focused()
                assert page.url == before_nav
                ten = page.locator('.hour[data-time="79200"]')
                expect(ten.locator('b')).to_have_text(['Jeopardy! Masters','Password'])
                ten.click()
                expect(page.locator('#comparison')).to_be_focused()
                expect(ten).to_have_attribute('aria-pressed','true')
                expect(page.locator('#time')).to_have_value('79200')
                expect(titles).to_have_text(['Jeopardy! Masters','Password'])
                page.locator('#swap').click()
                expect(titles).to_have_text(['Password','Jeopardy! Masters'])
                expect(ten.locator('b')).to_have_text(['Password','Jeopardy! Masters'])
                assert 't=79200' in page.url and 'a=CIVT' in page.url and 'b=CJCH' in page.url
                page.reload()
                expect(titles).to_have_text(['Password','Jeopardy! Masters'])
                expect(ten).to_have_attribute('aria-pressed','true')
                page.locator('#nextDay').click()
                expect(page.locator('#date')).to_have_value('2026-09-02')
                expect(page.locator('#guideDate')).to_contain_text('Sep 2, 2026')
                page.locator('#prevDay').click()
                expect(titles).to_have_text(['Password','Jeopardy! Masters'])
                expect(page.locator('#date')).to_have_value('2026-09-01')
                expect(page.locator('#prevDay')).to_be_disabled()
                if len(archive['editions']) > 1:
                    previous, current = archive['editions'][:2]
                    page.locator('#date').select_option(previous['last'])
                    expect(page.locator('#time')).to_be_enabled()
                    page.locator('#nextDay').click()
                    expect(page.locator('#date')).to_have_value(current['first'])
                    expect(page.locator('#zipLink')).to_have_attribute('href', current['url'])
                    expect(page.locator('#time')).to_have_value('79200')
                page.locator('#date').select_option(archive['last'])
                expect(page.locator('#nextDay')).to_be_disabled()
                expect(page.locator('#time')).to_be_enabled()
                expect(page.locator('#time')).to_have_value('79200')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

                # The challenge link is a fixed historic example even after monthly updates.
                page.locator('#playChallenge').click()
                expect(page.locator('#stations strong')).to_have_text(['39 spots','38 spots'])
                expect(page.locator('#result')).to_be_hidden()
                quiz_url = page.url
                page.locator('#tie').click()
                expect(page.locator('#verdict')).to_contain_text('You got it! A tie! 12m 55s')
                expect(page.locator('#verdict')).to_contain_text('2 × 15s = 1 × 30s')
                expect(page.locator('.bandHead span')).to_have_text(["Dragons' Den"]*2)
                expect(page.locator('#math small')).to_have_text(['2m 55s of promotions excluded']*2)
                expect(page.locator('.track .ad')).to_have_count(77)
                assert 'quiz=' not in page.url and 'view=ads' in page.url
                result_url = page.url
                page.locator('#nextSpot').click()
                expect(page.locator('#scrub')).to_have_value('439')
                expect(page.locator('#onNow')).to_contain_text('Inspect line 462')
                page.locator('#onNow button').last.click()
                expect(page.locator('#evidence .timecode')).to_have_text('CBUT_202610_113259242.log')
                expect(page.locator('#evidence pre')).to_contain_text('2COM')
                page.locator('#scrub').press('ArrowRight')
                expect(page.locator('#scrub')).to_have_value('440')
                expect(page.locator('#evidence')).to_be_empty()
                page.locator('#prevSpot').click()
                expect(page.locator('#scrub')).to_have_value('439')
                page.locator('#play').click()
                page.wait_for_function("Number(document.querySelector('#scrub').value) > 440")
                page.locator('#play').click()
                expect(page.locator('#play')).to_contain_text('Play')
                page.goto(result_url + '&second=600')
                expect(page.locator('#scrub')).to_have_value('600')
                expect(page.locator('#onNow')).to_contain_text('Bluenose RV Centre')
                page.locator('#math summary').first.click()
                expect(page.locator('#math .rawrow')).to_have_count(51)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#again').click()
                expect(page.locator('#guess')).to_be_visible()
                assert 'date=2026-10-01' not in page.url
                page.goto(quiz_url)
                page.locator('#guessA').click()
                expect(page.locator('#verdict')).to_contain_text('Surprise!')
                page.locator('#exit').click()
                expect(page.locator('#onAir')).to_be_hidden()
                assert 'view=ads' not in page.url
                expect(titles).to_have_text(["Dragons' Den"]*2)
                page.locator('#tryHour').click()
                expect(page.locator('#result')).to_be_visible()
                page.locator('#swap').click()
                expect(page.locator('.bandHead strong').first).to_contain_text('38 spots')
                page.goto(result_url.replace('72000','107999'))
                expect(page.locator('#copied')).to_contain_text('reporting-day boundary')
                expect(page.locator('#result')).to_be_hidden()
                page.set_viewport_size({'width':320,'height':700})
                page.goto(quiz_url)
                expect(page.locator('#guess')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#guessB').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()
if __name__ == '__main__':
    main()
