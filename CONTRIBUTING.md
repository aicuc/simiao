# Contributing to Cloud Zen Temple (云禅古寺)

Thank you for your interest in contributing! Adding a new fortune slip, sage future pack, localization language, or acoustic instrument is clean and modular:

## Quick 5-Minute Contribution Ideas (`Good First Issue`)

1. **Add Classical Fortune Slips (`src/data/fortunes.ts`)**: Expand poetic oracle verses, interpretations, and actionable life guidance across the 5 halls.
2. **Add Multilingual UI (`en` / `ja` / `ko` / `zh-TW`)**: Help international visitors experience the 3D Zen sanctuary and fortune interpretations in their native language.
3. **Add Sage / Mentor Future Packs (`src/ai/futurePackEngine.ts`)**: Contribute new historical sage or innovator archetypes to the offline manifestation engine.
4. **3D Procedural Architecture & Audio (`src/engine/` & `src/audio/`)**: Enhance courtyard lantern shaders, rain/snow weather modes, or Web Audio bell harmonics.

## Local Workflow

```bash
git clone https://github.com/aicuc/simiao.git
cd simiao
npm install
npm run dev      # Start Vite dev server
npm run build    # Verify TypeScript (tsc -b) + production bundle
```

Open a Pull Request against `main` — GitHub Actions CI will automatically verify TypeScript compilation and Vite bundling!
