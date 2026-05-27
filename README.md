# BirdNames

Turn a person's name into Morse code using bird song: short calls for dots (`.`), long calls for dashes (`-`), with a trailing silence of one second for each year of life.

## Web app (standalone)

The browser app lives in [`web/`](web/). It picks a UK garden bird common to the month of your chosen date (from [`Birdnames/birds_by_month.md`](Birdnames/birds_by_month.md)) and plays or exports a WAV file.

### Setup

```bash
cd web
npm install
npm run prepare-assets   # copies data/processed → web/public/audio and generates JSON
npm run dev              # http://localhost:5173
```

### Production build

```bash
cd web
npm run build
npm run preview
```

Static output is in `web/dist/`. Deploy that folder plus the `audio/` assets (included under `dist/` when built after `prepare-assets`).

### Regenerate JSON only

```bash
cd web
npm run generate-data
```

Requires `web/public/audio/processed/` to already exist (from `prepare-assets`).

## Python pipeline (original)

Used to preprocess bird MP3s into short/long WAV chunks and batch-generate memorial files.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
# ffmpeg required for MP3 support

# Process a species song into short/long samples
python src/audio_processor.py

# Interactive single name (stdin: "Name: species silence_seconds")
python src/bird_tweeter.py
```

See [`src/bird_tweeter.py`](src/bird_tweeter.py) for the Morse logic the web app ports. The web app uses **1 second of silence per year** (not `age + 1` as in `memorial_processor.py`).

## Project layout

| Path | Purpose |
|------|---------|
| `data/processed/{species}/` | Short/long WAV samples |
| `Birdnames/birds_by_month.md` | Monthly UK garden bird reference |
| `web/` | Standalone Vite web app |
| `src/` | Python CLI tools |

## Attribution

Monthly bird lists adapted from [Wiggly Wigglers](https://www.wigglywigglers.co.uk/blogs/blog/what-birds-can-typically-be-seen-each-month).
