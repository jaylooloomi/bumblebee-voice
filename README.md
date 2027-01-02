<h1 align="center">Bumblebee Voice 🐝</h1>

<p align="center"><strong>In an age where anyone can clone a voice, create a cyber voice that's uniquely yours.</strong></p>

<p align="center">
  Let a CRT TV, a walkie-talkie and an FM radio finish one sentence together. Cut recordings into labeled clips, rebuild new lines from them, switch voice effects, mix on four tracks and export WAV.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license MIT"></a>
  <img src="https://img.shields.io/badge/platform-Web%20%7C%20Windows%20%7C%20macOS%20%7C%20Linux-lightgrey" alt="platform Web | Windows | macOS | Linux">
  <img src="https://img.shields.io/badge/Python-3.12-3776AB" alt="Python 3.12">
  <img src="https://img.shields.io/badge/Node-22-339933" alt="Node 22">
  <a href="README.zh-TW.md"><img src="https://img.shields.io/badge/lang-繁體中文-green" alt="繁體中文"></a>
</p>

<p align="center"><a href="https://jaylooloomi.github.io/bumblebee-voice/fusion/"><img src="docs/images/landing-en.jpg" alt="Bumblebee Voice landing page with a line to remix, a mechanical bee and an FM dial" width="100%"></a></p>

<p align="center">
  <b><a href="https://jaylooloomi.github.io/bumblebee-voice/">Try it in the browser</a></b> ·
  <a href="https://jaylooloomi.github.io/bumblebee-voice/studio.html">DJ studio</a> ·
  <a href="https://jaylooloomi.github.io/bumblebee-voice/studio.html#labs">LABS</a> ·
  <a href="https://jaylooloomi.github.io/bumblebee-voice/demo.wav">Demo WAV</a> ·
  <a href="#install">Run locally</a>
</p>

## Use cases

- **Radio-hopping dialogue**: one line spoken by several "stations" (news anchor, patrol cop, FM DJ…) with tuning noise between them.
- **Rebuild lines from your own recordings**: label clips by hand or with synced lyrics (LRC), type a new sentence, and the studio finds and splices the pieces.
- **Text-to-speech in English or Taiwanese Mandarin**: 30 character presets, synthesized in the browser.
- **Four-track mixing**: two turntable decks with scratching, EQ, crossfader and live recording to WAV.

## Install

The GitHub Pages site needs no install. The local Python server adds Whisper transcription, AI rewriting and voice Q&A.

```sh
python3 -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python studio.py
```

Open http://127.0.0.1:8000 in Chrome. Python 3.12 and a recent Chromium are recommended. If no prebuilt `llama-cpp-python` wheel exists for your platform, pip needs CMake and a C++ compiler.

## Usage

| Feature | GitHub Pages | Local Python |
|---|---|---|
| 30 English / Taiwanese Mandarin voice presets, radio-switching styles | ✓ | ✓ |
| Recording, 15 voice effects, waveform editing | ✓ | ✓ |
| Manual labels, LRC splicing, four-track mix, WAV export | ✓ | ✓ |
| Typed Q&A with preset answers | ✓ | ✓ |
| Whisper transcription, spoken questions | — | ✓ |
| AI rewriting, model-picked replies | — | ✓ |

**Make your first line**

1. On the home page pick a performance mode and press play, then open the DJ studio.
2. Open "Record & edit", record "hello, copy that", select the "hello" waveform, type the text and add it to the clip library. Label "copy that" too.
3. Press "Splice from clips", type "copy that, hello", choose "FM → TV" and switch per clip, then search and synthesize. Preview and download.

<p align="center"><a href="https://jaylooloomi.github.io/bumblebee-voice/studio.html"><img src="docs/images/mixer-en.jpg" alt="DJ mixer with the dual-deck demo, transition effects and rain ambience on four waveform tracks" width="100%"></a></p>

**Performance modes**: cinematic tuning, chaos scan, vintage broadcast and mechanical awakening. Samples: [cinematic EN](web/assets/audio/demos/v2-en-cinematic.wav) · [chaos EN](web/assets/audio/demos/v2-en-chaos.wav) · [vintage EN](web/assets/audio/demos/v2-en-vintage.wav) · [core EN](web/assets/audio/demos/v2-en-core.wav) · [cinematic TW](web/assets/audio/demos/v2-tw-cinematic.wav).

The full feature guide (segment editing, SRT export, radio hunting, LABS, backups) is in the [繁體中文 README](README.zh-TW.md). Playback docs are also available in [English](docs/playback/en.md).

## How it works

- Clips are cut from timestamp labels; the next label marks the end.
- Dynamic programming over the text minimizes missing words first, then splice cost (prefers contiguous clips, same source, high recognition confidence). If a word is missing, nothing is exported.
- Output is 44.1 kHz mono PCM 16-bit, with up to 10 ms fades and an optional 415 or 495 ms tuning sweep. Total source audio is capped at 10 minutes.
- English TTS uses [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (28 voices); Taiwanese Mandarin uses [Bopomo Taiwanese VITS](https://huggingface.co/evan1liu/bopomo-taiwanese-vits-onnx/tree/197e66a1a4b512e955850b99c17cc6f57a56527d), both running in the browser via ONNX / WebAssembly.

## Limitations

- First English synthesis downloads about 110 MB; first Mandarin synthesis about 75 MB.
- The local AI downloads Qwen2.5-1.5B-Instruct GGUF Q4_K_M (about 1.1 GB) plus a Whisper model and runs on CPU, so replies can take seconds.
- Whisper word boundaries are estimates; singing and mixed languages need manual correction. Polyphonic characters, names and places may be misread.
- Clips and settings live in the browser (IndexedDB / localStorage). Clearing site data can lose them; download `.bee` backups.
- No movie audio is included. Use recordings you have the right to edit.

## Tests

```sh
node tests/engine/test-hunting.cjs
node tests/engine/test-intent.cjs
node tests/engine/test-projection.cjs
python tests/integration/test_server.py
```

Browser tests (`tests/browser/`) need Chromium and Python Playwright; see the [繁體中文 README](README.zh-TW.md#測試) and [repository layout](docs/repository-layout.md).

## License

[MIT](LICENSE): free to use, modify and use commercially, as long as you keep the author credit and a link to the source.

MIT covers only this project's own code. Third-party parts keep their own licenses:

- The Bopomo Taiwanese VITS model and the Mandarin demo audio made with it: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), non-commercial only.
- The Bopomofo dictionary from [McBopomofo](https://github.com/openvanilla/McBopomofo/tree/master/Source/Data): [MIT](web/assets/dictionaries/McBopomofo.txt).
