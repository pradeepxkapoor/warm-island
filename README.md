# Warm Island

Type, and a painted island rises from the sea, one letter at a time.

![The whale leaps over the bay](media/whale.jpg)

Everything you see is drawn in code with [three.js](https://threejs.org): no image textures and no 3D model files. Left alone with `?demo=1`, it plays a 45-second film of one day on the island, from a falling star at dawn to lanterns at night, and loops.

| | |
|---|---|
| ![Day](media/day.jpg) | ![Storm](media/storm.jpg) |
| ![Whale](media/whale.jpg) | ![Night](media/night.jpg) |

## Run it

Needs Node 20 or newer and a browser with WebGL 2.

```
npm install
npm start
```

Then open <http://localhost:4177/src/> and type. Add `?demo=1` for the film.

Try the words **whale**, **storm**, **rain** and **night**. Enter starts evening.

## Build it

```
npm run build
```

This writes a self-contained page to `dist/`, ready for any static host.

## Render the film

Needs Chrome and ffmpeg.

```
npm run build
npm start          # leave running
npm run film       # in a second terminal, writes out/warm-island.mp4
```

Each frame is drawn on a virtual 60 fps clock, so the film never stutters, however slow the machine.

### The orchestral score

The film's score is written in Python and played on real recorded instruments. The web page has its own, simpler synthesised sounds.

```
pip install -r score/requirements.txt
python score/fetch.py      # recorded notes, about 165 MB
python score/score.py
python score/mix.py
python score/master.py     # writes score/master.wav, which `npm run film` picks up
```

## Where things are

| File | What it does |
|---|---|
| `src/main.js` | typing, placement, the frame loop |
| `src/film.js` | the 45-second film: shots, events, timing |
| `src/water.js` | the sea, waves and reflections |
| `src/shaders.js` | painted surfaces, grass, sky |
| `src/models.js` | buildings, trees, people, boats |
| `src/post.js` | glow, contact shade, light shafts, colour |
| `src/audio.js` | the page's own sounds |
| `score/` | the film's orchestral score |

`PLAN.md` holds the original shot list.

## Credits

- Orchestra recordings: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) by Versilian Studios, public domain (CC0). They are downloaded by `fetch.py`, not included here.
- [three.js](https://threejs.org), MIT.

## Licence

[MIT](LICENSE)
