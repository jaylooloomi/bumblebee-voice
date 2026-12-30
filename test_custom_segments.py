"""Chromium integration test: stub Kokoro only, run production DSP and WAV output."""
import sys
from playwright.sync_api import expect, sync_playwright

ROOT = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8797').rstrip('/')
MODEL = """
window.calls = []
export const KokoroTTS = {
  async from_pretrained() {
    return {async generate(text, {id}) {
      const n = window.calls.push([text, id])
      if (window.failNext) {
        window.failNext = false
        throw Error('Simulated inference failure')
      }
      if (window.holdNext) {
        window.holdNext = false
        await new Promise(resolve => {window.release = resolve})
      }
      // Different PCM per inference, even if the same voice is requested twice.
      const audio = Float32Array.from({length:12000}, (_,i) => .3*Math.sin(i*(.03+.01*n)))
      return {audio, sampling_rate:24000}
    }}
  }
}
"""
# Inspect dry PCM at the mixer boundary. The final WAV includes random radio noise.
OBSERVE = """
const mix = window.cinema
window.takes = []
window.cinema = (path, options) => {
  window.takes.push(path.map(part => part.file.buffer.getChannelData(0).slice()))
  return mix(path, options)
}
"""
WAV = """async () => {
  const a = document.querySelector('audio')
  if (a.src !== document.querySelector('#save').href) throw Error('wrong download')
  const bytes = await (await fetch(a.src)).arrayBuffer()
  if (bytes.byteLength <= 44 || new DataView(bytes).getUint32(0) !== 0x52494646)
    throw Error('missing WAV')
  return [a.src, ...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
}"""


def exercise(browser):
    page = browser.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://cdn.jsdelivr.net/npm/kokoro-js*/**', lambda route: route.fulfill(
        content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'}, body=MODEL))
    page.goto(ROOT + '/fusion/')
    page.evaluate("() => {" + OBSERVE + "}")
    page.fill('#line', 'First light. Blue sky. Last train.')
    page.click('#go')
    page.click('#segments summary')
    rows = page.locator('#segmentList .segment')
    expect(rows).to_have_count(3)
    assert page.evaluate('window.calls.length') == 3
    before = page.evaluate(WAV)
    lock = rows.first.locator('.lock')
    lock.click()
    expect(rows.first.locator('.replace')).to_be_disabled()
    replace = rows.nth(1).locator('.replace')
    replace.click()
    page.wait_for_function('window.takes.length === 2')
    expect(lock).to_have_attribute('aria-pressed', 'true')
    calls = page.evaluate('window.calls')
    assert len(calls) == 4 and calls[-1][0] == calls[1][0] == 'Blue sky.'
    assert calls[-1][1] != calls[1][1]
    assert page.evaluate("""window.takes[1].map((pcm,i) => {
        const old = window.takes[0][i]
        return pcm.length === old.length && pcm.every((x,j) => x === old[j])
    })""") == [True, False, True]
    saved = page.evaluate(WAV)
    assert before[1:] != saved[1:]
    cast = rows.evaluate_all('els => els.map(el => el.dataset.role)')

    def unchanged():
        expect(lock).to_have_attribute('aria-pressed', 'true')
        expect(replace).to_be_visible()
        assert page.evaluate(WAV) == saved
        assert rows.evaluate_all('els => els.map(el => el.dataset.role)') == cast
        assert page.evaluate('window.takes.length') == 2

    page.evaluate('window.failNext = true')
    replace.click()
    page.wait_for_function('window.calls.length === 5')
    unchanged()

    page.evaluate('window.holdNext = true')
    replace.click()
    page.wait_for_function('!!window.release')
    page.click('#go')
    expect(replace).to_be_visible(timeout=1000)
    unchanged()
    page.evaluate('window.release()')
    page.wait_for_function('!document.body.classList.contains("busy")')
    # Play the retained mix for real while the stale model response arrives.
    page.locator('audio').evaluate('a => {a.currentTime = 0; return a.play()}')
    page.wait_for_function('document.querySelector("audio").currentTime > .15')
    unchanged()
    assert not errors, errors
    print('PASS custom single inference, retained PCM, failure and cancellation rollback')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        exercise(browser)
        browser.close()
