# Future Game Asset Library

This folder is a **local asset shelf** for future features and prototypes. These files are not wired into the current game's UI or precached by the service worker; adding them here does not make the live game heavier.

## Included vector sheets

- `space/simple-space.svg` — ships, small spacecraft, satellites, enemy craft, meteors, stars and simple effects.
- `space/space-shooter.svg` — space-shooter ships, enemies, projectiles, pickups, UI and effects.
- `space/space-shooter-expansion.svg` — additional space-shooter artwork.
- `effects/explosions.svg` — explosion and impact artwork.
- `backgrounds/elements.svg` — scenery and background elements.
- `ui/sci-fi-interface.svg` — sci-fi panels, bars, buttons and interface pieces.

## Included individual PNG assets

- `space/ships/` — 12 player ship variants.
- `space/enemies/` — 18 enemy and UFO sprites (14 enemy ships plus 4 UFOs).
- `space/meteors/` — 10 meteor sprites in multiple sizes and tones.
- `space/powerups/` — 15 shield, bolt, star and pickup icons.
- `space/planets/` — 10 high-resolution planet renders.
- `effects/explosions/` — 5 sequential explosion frames.
- `ui/sci-fi/` — sci-fi UI panels, progress-bar pieces and color states.

## Included audio

- `audio/sci-fi/` — computer ambience, engine loop, explosion, force-field and laser effects.
- `models/space-kit/` — GLB astronaut, alien, spacecraft and modular corridor props.
- `models/space-station/` — GLB computer and station-interior props.
- `audio/interface/` — click, confirmation, open, back and error sounds.

## Collection size

- 85 individual PNG sprites and UI pieces.
- 3D GLB models for space scenes and station interiors.
- 6 SVG vector sheets containing many additional individual designs.
- 10 OGG sound effects.
- 11 pack license/source text files.
- Approximately 5 MB total, kept outside the game's startup cache.

## Sources and licenses

All artwork and audio in this collection are from Kenney asset packs. The included source license files are in `licenses/`. The packs state **Creative Commons Zero (CC0 1.0)** and allow personal, educational and commercial use. Kenney credit is optional but appreciated.

Source library: https://github.com/eturner58/game-assets
Original artist and pack pages: https://kenney.nl/assets

## Use

- Browse the SVG sheets directly or open them in a vector editor.
- Use the individual PNGs as ready-to-use transparent sprites.
- Preview OGG audio in an audio player before assigning it to a game event.
- Copy only the assets needed by a feature into the app's active asset path.
- Do not add this entire library to the service-worker precache. Load only the small files actually used by the game.
