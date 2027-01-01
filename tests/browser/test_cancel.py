"""Cancel a stalled English synthesis and immediately play the bundled preview."""
import sys
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

paths = json.loads((Path(__file__).resolve().parents[2] / 'scripts/paths.json').read_text(encoding='utf-8'))

root = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')
# Hold the real dynamic import or the model promise until after preview playback.
# No production model download is needed and no timer determines when it resolves.
mock_module = """
const hold = () => new Promise(resolve => { window.releaseLoad = resolve })
if (window.stall === 'import') await hold()
export const KokoroTTS = {
  async from_pretrained(name, options) {
    if (window.stall !== 'import') await hold()
    options.progress_callback?.({status:'progress', total:2000000, loaded:1800000})
    if (window.stall === 'failure') throw new Error('late model failure')
    return {generate() { window.staleGeneration = true; throw new Error('stale') }}
  }
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for stage in ('import', 'model', 'failure'):
        page = browser.new_page()
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(
            content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'},
            body=mock_module))
        page.goto(root + '/fusion/')
        page.evaluate('stage => window.stall = stage', stage)
        # Keep the short preview active while Chromium is under CI load.
        page.locator("audio").evaluate("a => a.defaultPlaybackRate = .5")
        default_line = page.input_value('#line')
        page.fill('#line', 'Please cancel this test')
        page.click('#go')
        page.wait_for_function('() => !!window.releaseLoad')
        assert page.is_disabled('#line')
        page.click('#go')
        page.wait_for_function("""() => !document.body.classList.contains('busy')
            && !document.querySelector('main form :disabled')""", timeout=1000)
        page.fill('#line', default_line)
        page.click('#go')
        page.wait_for_selector('#result:visible')
        page.wait_for_function("() => document.querySelector('audio').currentTime > 0")
        player = page.locator('audio')
        src = '../' + paths['fusion/v2-en-cinematic.wav'] + '?v=30'
        assert player.get_attribute('src') == src
        status = page.locator('output').text_content()
        start = player.evaluate('a => a.currentTime')
        page.evaluate('window.releaseLoad()')
        page.wait_for_function('start => document.querySelector("audio").currentTime > start + .2', arg=start)
        assert page.locator('output').text_content() == status
        assert page.is_visible('#receiver') and page.is_visible('#result')
        assert player.get_attribute('src') == page.get_attribute('#save', 'href') == src
        assert not page.evaluate('window.staleGeneration')
        assert not errors, errors
        page.close()
        print('PASS cancel during', stage)
    browser.close()
