"""Exercise segment controls with real bundled WAVs and no remote speech model."""
import sys
import json
from pathlib import Path
import wave


from playwright.sync_api import expect, sync_playwright

paths = json.loads((Path(__file__).resolve().parents[2] / 'scripts/paths.json').read_text(encoding='utf-8'))

ROOT = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')


def download_pcm(page):
    """Check the user-facing download, not just the blob URL or WAV headers."""
    assert page.evaluate("document.querySelector('audio').src === document.querySelector('#save').href")
    with page.expect_download() as event:
        page.click('#save')
    with wave.open(str(event.value.path()), 'rb') as wav:
        assert wav.getnframes() > wav.getframerate()
        data = wav.readframes(wav.getnframes())
        assert any(data)
        return data


def exercise(browser, language, width):
    page = browser.new_page(viewport={'width': width, 'height': 800})
    page.set_default_timeout(10000)
    errors, remote = [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))

    def local_only(route):
        if route.request.url.startswith(ROOT + '/') or route.request.url.startswith('blob:'):
            route.continue_()
        else:
            remote.append(route.request.url)
            route.abort()

    page.route('**/*', local_only)
    page.goto(ROOT + '/fusion/')
    page.select_option('#lang', language)
    player = page.locator('audio')
    # Make the first pause reproducible on slow CI machines.
    player.evaluate('a => a.defaultPlaybackRate = .5')
    page.click('#go')
    page.wait_for_function("document.querySelector('audio').currentTime > 0")
    expect(player).to_have_attribute('src', '../' + paths[f'fusion/v2-{language}-cinematic.wav'] + '?v=30')
    page.click('#go')
    expect(player).to_have_js_property('paused', True)
    player.evaluate('a => a.playbackRate = a.defaultPlaybackRate = 1')
    original = download_pcm(page)
    page.click('#segments summary')
    rows = page.locator('#segmentList .segment')
    expect(rows).to_have_count(3)

    def cast():
        return rows.evaluate_all('els => els.map(el => el.dataset.role)')

    before = cast()
    assert before == ['am', 'orbit', 'stadium'], before
    lock = rows.first.locator('button.lock')
    lock.click()
    expect(lock).to_have_attribute('aria-pressed', 'true')

    # Each locale must preserve the saved selection and fit the narrow viewport.
    headings = set()
    for locale in ('zh-TW', 'en', 'ja', 'ko'):
        page.select_option('#uiLang', locale)
        headings.add(page.inner_text('#segments summary'))
        expect(lock).to_have_attribute('aria-pressed', 'true')
        assert cast() == before
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), locale
        assert rows.evaluate_all("""els => els.every(row =>
            row.scrollWidth <= row.clientWidth + 1 &&
            [...row.querySelectorAll('button')].every(b => {
                const rect = b.getBoundingClientRect()
                return rect.width > 0 && rect.left >= -1 && rect.right <= innerWidth + 1
            }))"""), (language, width, locale)
    assert len(headings) == 4, headings

    # Observe actual media events so even the shortest segment is covered.
    cuts = page.evaluate('lang => radioDemos[lang].cinematic.cuts', language)
    for i in range(3):
        player.evaluate("""a => {
            window.segmentStart = null
            a.addEventListener('playing', () => window.segmentStart = a.currentTime, {once:true})
        }""")
        rows.nth(i).locator('button.listen').click()
        page.wait_for_function("window.segmentStart !== null && document.querySelector('audio').paused")
        start = page.evaluate('window.segmentStart')
        end = player.evaluate('a => a.currentTime')
        limit = cuts[i + 1] if i < 2 else player.evaluate('a => a.duration')
        assert abs(start - cuts[i]) < .12, (language, i, start, cuts)
        assert start + .2 < end <= limit + .12, (language, i, start, end, limit)

    def remix(button):
        old_src = player.get_attribute('src')
        button.click()
        page.wait_for_function("""old => {
            const a = document.querySelector('audio')
            return a.getAttribute('src') !== old && a.readyState >= 2
        }""", arg=old_src)
        expect(lock).to_have_attribute('aria-pressed', 'true')
        assert cast()[0] == before[0]
        return download_pcm(page)

    changed = remix(rows.nth(1).locator('button.replace'))
    after = cast()
    assert after[1] != before[1] and after[2] == before[2], (before, after)
    assert changed != original
    assert remix(page.locator('#again')) != changed
    assert not remote, remote
    assert not errors, errors
    print('PASS', language, width, before, '->', after, '->', cast())
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        for language, width in [('en', 320), ('tw', 1280)]:
            exercise(browser, language, width)
        browser.close()
