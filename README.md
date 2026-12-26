# Barázda

An original farm simulator set in Hungarian landscapes, with a modern interface. It follows the tradition of classic farming games, with its own name, rules, graphics and sounds. It contains no code or graphics from any other game. The images are pre-rendered from original 3D scenes (made in Blender, partly with CC0 materials from Poly Haven); the sounds are generated in code at runtime.

[Download for macOS and Windows (.dmg and .zip)](https://github.com/benedeksebok/barazda/releases)


## Screenshots

![Start screen with saved games and the available landscapes](screenshots/Barazda%20screenshot%2000.png)

![An established farm with a pasture, a vineyard and the build menu](screenshots/Barazda%20screenshot%2001.webp)

![Market prices and the details of a field, with the crops that can be sown](screenshots/Barazda%20screenshot%2002.png)

## Running the game

Requires [Node.js](https://nodejs.org) 22 or later.

    npm install
    npm start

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

- `web/js/data.js`: crops, animals, buildings, machines, maps and goals. This is the easiest place to tune the game.
- `web/js/sim.js`: the simulation, independent of rendering
- `web/js/render.js`: isometric rendering
- `web/js/photo.js`: the realistic images (terrain, buildings, crops, animals, machines) from the `web/gfx` folder. Setting `ON` to `false` brings back the old, drawn graphics.
- `grafika/render.py` (terrain, buildings) and `grafika/elok.py` (crops, animals, machines): the scripts used to create the images in `web/gfx` (Blender 4.5)
- `web/js/ui.js`: panels, input, saving
- `web/js/audio.js`: sounds
- `web/js/migrate.js`: converts old Hungarian-language saves to English
- `electron/main.cjs`: the desktop window

Tests: `npm test`. Economic balance analysis: `node test/balance.cjs folyo`
