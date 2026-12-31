# Barázda

An original farm simulator set in Hungarian landscapes, with a modern interface. It follows the tradition of classic farming games, with its own name, rules, graphics and sounds. It contains no code or graphics from any other game. The images are pre-rendered from original 3D scenes (made in Blender, partly with CC0 materials from Poly Haven); the sounds are generated in code at runtime.

[Download for macOS and Windows (.dmg and .zip)](https://github.com/benedeksebok/barazda/releases)

## Gameplay video

[![Watch the gameplay video: a year on the farm in 95 seconds](screenshots/gameplay-video.webp)](https://youtu.be/XRXMSChrBxI)

A year on a River Bend farm in 95 seconds. Click the image to play it.

## Screenshots

![Start screen with saved games, the available landscapes and scenarios](screenshots/Barazda%20screenshot%2000.png)

![An established farm with pastures, a vineyard, a windmill and the build menu](screenshots/Barazda%20screenshot%2001.webp)

![The cheese price and automatic selling on the market, and the details of a field with its crop rotation](screenshots/Barazda%20screenshot%2002.png)

## What's new in 2.0

- **Processing:** windmill, oil press, wine cellar and cheese dairy. Wine gains value as it ages.
- **Animal products:** milk, wool, eggs and pork go into storage and have their own market prices. Manure replaces fertilizer.
- **Selling rules:** a lowest price and a reserve for each item, and the farm sells on its own.
- **The village:** it grows with your reputation, gets new buildings and paved streets at each level, and opens the Harvest Fair, yearly supply contracts, a wholesale market and your own shop.
- **Life in the village:** people walk the streets, and a flatbed truck takes the goods you sell or deliver to the village, then comes back empty.
- **Upgrades and scenarios:** six upgrades, and three challenges with a deadline (Dry decade, Indebted inheritance, Organic farm).
- **Clearer numbers:** net worth and cash chart, and yearly results for each field.
- **Roads matter:** rain and melting snow turn the ground to mud and slow machines off-road. Silos, cold stores and processing buildings need a road to the village to work at full pace.
- **Convenience:** rename fields, reorder jobs, automatic machine service.
- **Languages:** English and Hungarian. The first start follows the system language; you can switch in the menu.

Saves from 1.0 appear in the menu and are converted when loaded. The original saves are kept unchanged.

## System requirements

### Mac

| | Minimum |
|---|---|
| System | macOS 13 |
| Processor | Apple silicon, M1 |
| Memory | 8 GB |

### Windows

| | Minimum (1366×768 or a small farm) | Recommended (1920×1080) |
|---|---|---|
| System | Windows 10, 64-bit | Windows 10 or 11, 64-bit |
| Processor | 2 cores, about 2.5 GHz | 4 cores, Intel Core i7-6700 or better |
| Memory | 4 GB | 8 GB |
| Graphics | DirectX 11, integrated is fine | DirectX 11 with 2 GB of video memory, or recent integrated graphics |
| Disk space | 500 MB | 500 MB |

The Windows figures are estimates based on measurements on a single PC (Core i7-6700, GeForce RTX 3070); integrated graphics have not been tested. Speed depends mostly on the processor's single-core performance. Very large farms can stutter even on the recommended configuration, especially zoomed out or in full screen at high resolutions; a smaller window helps.

## Running the game

Requires [Node.js](https://nodejs.org) 22 or later.

    npm install
    npm start

## Tests

    npm test

Runs the simulation without a window: every map and scenario, processing, automatic selling, the village, converting old saves, and whether every text has a Hungarian translation.

## Building

| Command | Run it on | Output in the `dist` folder |
|---|---|---|
| `npm run dist:mac` | Mac | `mac-arm64/Barazda.app` and `Barazda-arm64.dmg` |
| `npm run dist:mac-app` | Mac | `mac-arm64/Barazda.app` only |
| `npm run dist:win` | Windows | `Barazda-Setup.exe` (installer) and `Barazda-Portable.exe` |
| `npm run dist:win-zip` | Mac or Windows | `Barazda-Windows.zip`, containing `Barazda.exe` |

Don't copy the `node_modules` and `dist` folders to another computer; run a fresh `npm install` there instead. The installer builder (`makensis`) is an Intel program, so on Apple Silicon Macs `dist:win` only works with Rosetta.

The packages are not signed with a developer certificate. Windows SmartScreen may therefore show a warning, and on other Macs the first launch has to be allowed in the system settings.

## Project structure

- `web/js/data.js`: crops, products, animals, buildings, machines, upgrades, village levels, scenarios, maps and goals. This is the easiest place to tune the game.
- `web/js/sim.js`: the simulation, independent of rendering
- `web/js/render.js`: isometric rendering
- `web/js/photo.js`: the realistic images (terrain, buildings, crops, animals, machines) from the `web/gfx` folder. Setting `ON` to `false` brings back the old, drawn graphics.
- `grafika/render.py` (terrain, buildings), `grafika/elok.py` (crops, animals, machines), `grafika/termeles.py` (processing buildings, products) and `grafika/falu.py` (village buildings, paving, people, truck): the scripts used to create the images in `web/gfx` (Blender 4.5)
- `web/js/ui.js`: panels, input, saving
- `web/js/audio.js`: sounds
- `web/js/i18n.js`: the Hungarian translation; the code contains the English texts
- `web/js/migrate.js`: converts old saves
- `test`: the tests and a 1.0 save used by them
- `electron/main.cjs`: the desktop window
