# Kitlift

Two things for drummers with no studio, in one web page:

- **Play drums**: a kit seen from above or a soundpad, with a recorder
- **Enhance drum recording**: makes drum performances recorded on a phone sound better

On iPhone, open the site in Safari, then Share and *Add to Home Screen*.

## Play drums

- Kick, snare, three toms, hi-hat, two crashes, ride, china, cowbell and tambourine, played by touch, mouse or keyboard
- The same sounds on a soundpad with sixteen pads, on the keys 1234, QWER, ASDF and ZXCV
- Records what you play as one audio track, up to five minutes, and saves it as an MP3

## Enhance drum recording

Open a video or an audio file, pick the sound you like, save the result.

- Finds every kick and snare hit and reinforces only those moments
- Can add a recorded kick or snare on every hit, on a track of its own with its own level
- Can take the snare out and leave the rest of the kit playing
- Cleans clang and wash from cheap cymbals
- Seven switchable filters, four reverb settings, level-matched before and after
- Adds special effects for fun: old radio, distortion, 8-bit, vinyl, underwater, robot, dub echo, jet
- Replaces the sound in .mov and .mp4 videos without touching the picture
- Everything runs in the browser: files are never uploaded

## Run it locally

No build step. Serve the folder with any web server, for example `python3 -m http.server`, then open the address it prints.

## Credits

| Part | Licence |
|---|---|
| `lib/decode-aac.js`, `lib/src/aac.wasm.js`: [FAAD2](https://github.com/knik0/faad2) AAC decoder in WebAssembly, from [audiojs/decode](https://github.com/audiojs/decode). Code from FAAD2 is copyright (c) Nero AG, www.nero.com | GPL 2.0, see `lib/LICENSE-decode-aac.txt` |
| `lib/alac.js`: port of Apple's [ALAC](https://github.com/macosforge/alac) decoder | Apache 2.0 |
| `lib/mediabunny.js`, `lib/aac-encoder.js`: [Mediabunny](https://github.com/Vanilagy/mediabunny) | MPL 2.0 |
| `lame.min.js`: [lamejs](https://github.com/zhuker/lamejs) MP3 encoder | LGPL 3.0 |
| Departure Mono and Redaction 50 fonts | OFL 1.1, see `fonts/` |
| Hit-detection network in `lib/drums.js` and room-removal network in `lib/room.js`, trained on [E-GMD](https://magenta.tensorflow.org/datasets/e-gmd) by Google Magenta | Dataset CC BY 4.0 |
| Snare-removal network in `lib/snare.js`, trained on [Swirly Drums](https://github.com/sfzinstruments/karoryfer.swirly-drums), [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) and [Unruly Drums](https://github.com/sfzinstruments/karoryfer.unruly-drums) by Karoryfer Samples, with rhythms and hits from E-GMD | Samples CC0, E-GMD CC BY 4.0 |
| Drum sounds in `sounds/`: [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) by Karoryfer Samples; cowbell and tambourine from [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) by Versilian Studios | CC0 |

The rest of the code is released under the GNU GPL 3.0, see `LICENSE`.
