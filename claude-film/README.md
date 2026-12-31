# Claude film: source

A beat-driven motion graphics film (2D + 3D), every frame a pure function of time.

- `music.py` measures the track (kicks, accents, hats, bass, melody) into `data/music.npz`
- `m.py` timeline and easing, `engine.py` 3D on Blender Cycles (`bpy`), `g2.py` 2D on Skia
- `sA.py` page, thinking, machine, type · `sB.py` flat machine, design, UI, data · `sC.py` city, glass, island, wordmark, coda · `sD.py` particles, liquid, runner, twelve styles
- `render.py` one worker, `full.sh DIR W H FPS SPP` whole film (resumable), `mux.sh` copies the original audio stream untouched

Setup: Python 3.13, `pip install bpy==5.3.1 skia-python numba opencv-python-headless OpenEXR uharfbuzz fonttools scipy librosa`.
Fonts go in `fonts/` (Google Fonts, OFL): IBMPlexSansArabic-Bold.ttf, IBMPlexMono-Medium.ttf, Newsreader.ttf.
On a GPU machine: `python render.py out 1920 1080 24 64 -r 0 101.355 -d OPTIX` (or CUDA, HIP, METAL).
The music file is not included.
