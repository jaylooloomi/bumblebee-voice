"""Exercise editing, playback and real file exports with the built-in voice sets."""
import re
import sys
import wave
from array import array

from playwright.sync_api import expect, sync_playwright

ROOT = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8797').rstrip('/')


def download(page, button, suffix):
    with page.expect_download() as event:
        button.click()
    item = event.value
    assert item.suggested_filename.lower().endswith(suffix), item.suggested_filename
    return item.path()


def samples(page, button):
    with wave.open(str(download(page, button, '.wav')), 'rb') as wav:
        assert (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) == (1, 2, 44100)
        pcm = array('h', wav.readframes(wav.getnframes()))
        assert len(pcm) == wav.getnframes() and any(pcm)
        return pcm


def seconds(stamp):
    h, m, s, ms = map(int, re.fullmatch(r'(\d\d):(\d\d):(\d\d),(\d{3})', stamp).groups())
    return 3600*h + 60*m + s + ms/1000


def subtitles(page, button, lines, length):
    raw = download(page, button, '.srt').read_text(encoding='utf-8-sig')
    blocks = re.split(r'\n\s*\n', raw.strip())
    assert len(blocks) == len(lines), raw
    starts, last = [], 0
    for i, block in enumerate(blocks):
        number, timing, text = block.split('\n', 2)
        assert int(number) == i+1 and lines[i] in text, block
        start, end = map(seconds, timing.split(' --> '))
        assert last <= start < end, timing
        starts.append(start)
        last = end
    assert starts[0] == 0 and abs(last - length/44100) <= .002, raw
    return starts


def exercise(browser, language, width):
    page = browser.new_page(viewport={'width': width, 'height': 820})
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.route('https://cdn.jsdelivr.net/**', lambda route: route.abort())
    page.goto(ROOT + '/fusion/')
    page.select_option('#lang', language)
    page.click('#go')
    page.click('#segments > summary')
    player = page.locator('audio')
    player.evaluate('a => a.pause()')
    save = page.locator('#save')
    original = samples(page, save)
    toolbar = page.locator('.editBar button')
    expect(toolbar).to_have_count(4)
    undo, redo, reset, srt = [toolbar.nth(i) for i in range(4)]
    expect(undo).to_be_disabled()
    expect(redo).to_be_disabled()
    rows = page.locator('#segmentList .segment')
    row = rows.nth(1)
    panel = row.locator('.tools')
    panel.locator('summary').click()
    voice, gain, gap = [panel.locator('select.' + key) for key in ('voice', 'gain', 'gap')]
    loop, clip = [panel.locator('button.' + key) for key in ('loop', 'clip')]
    lines = rows.locator('.listen small').all_text_contents()
    assert len(lines) == 3 and all(lines)
    expect(voice).to_have_value('orbit')

    def edit(control, value=None):
        old = player.get_attribute('src')
        if value is None:
            control.click()
        else:
            control.select_option(value)
        page.wait_for_function("""old => {
          const a = document.querySelector('audio')
          return a.getAttribute('src') !== old && a.readyState >= 2 &&
            a.src === document.querySelector('#save').href && !document.body.classList.contains('busy')
        }""", arg=old)
        player.evaluate('a => a.pause()')
        if not panel.evaluate('d => d.open'):
            panel.locator('summary').click()

    edit(voice, 'walkie')
    expect(row).to_have_attribute('data-role', 'walkie')
    normal = samples(page, save)
    assert normal != original
    baseline = subtitles(page, srt, lines, len(normal))
    edit(gain, '0.5')
    quiet = samples(page, save)
    assert len(quiet) == len(normal)
    # Measure the inside of the selected line, excluding noisy tuning transitions.
    a = round((baseline[1]+.10)*44100)
    b = round((baseline[1]+.45)*44100)
    assert sum(x*x for x in quiet[a:b]) < sum(x*x for x in normal[a:b])
    edit(gap, '0.5')
    spaced = samples(page, save)
    assert len(spaced) - len(quiet) == 22050
    starts = subtitles(page, srt, lines, len(spaced))
    assert starts[:2] == baseline[:2] and abs(starts[2] - baseline[2] - .5) < .002
    segment = samples(page, clip)
    # SRT rounds to milliseconds, WAV clips use exact frames. Verify both.
    offset = spaced.tobytes().find(segment.tobytes())
    assert offset >= 0 and offset % 2 == 0
    assert abs(offset//2 - starts[1]*44100) <= 23
    assert abs(offset//2 + len(segment) - starts[2]*44100) <= 23

    # Observe an actual jump back into the second line, not just the icon state.
    player.evaluate("""a => {
        a.playbackRate = .75
        window.jumps = []
        a.addEventListener('seeking', () => window.jumps.push(a.currentTime))
    }""")
    loop.click()
    page.wait_for_function('window.jumps.length >= 2')
    jumps = page.evaluate('window.jumps')
    assert all(starts[1]-.002 <= t < starts[1]+.30 for t in jumps[:2]), jumps
    loop.click()
    expect(player).to_have_js_property('paused', True)

    labels = set()
    for locale in ('zh-TW', 'en', 'ja', 'ko'):
        page.select_option('#uiLang', locale)
        expect(voice).to_have_value('walkie')
        expect(gain).to_have_value('0.5')
        expect(gap).to_have_value('0.5')
        labels.add(loop.get_attribute('aria-label') or loop.inner_text())
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), locale
        assert page.locator('.editBar, .tools[open]').evaluate_all(
            'els => els.length >= 2 && els.every(e => e.scrollWidth <= e.clientWidth + 1)'
        ), locale
    assert len(labels) == 4, labels

    edit(undo)
    expect(gap).to_have_value('0')
    assert samples(page, save) == quiet
    edit(redo)
    expect(gap).to_have_value('0.5')
    assert samples(page, save) == spaced
    edit(reset)
    expect(voice).to_have_value('orbit')
    expect(gain).to_have_value('1')
    expect(gap).to_have_value('0')
    assert samples(page, save) == original
    edit(undo)
    assert samples(page, save) == spaced
    assert not errors, errors
    print('PASS edit', language, width, 'SRT starts', starts, 'clip frames', len(segment))
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        for language, width in [('en', 320), ('tw', 1280)]:
            exercise(browser, language, width)
        browser.close()
