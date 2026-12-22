# Zero to Infinite

A mobile-first incremental energy game built with plain HTML, CSS, and JavaScript. Its cosmic workshop interface pairs a glowing, animated energy core with thumb-friendly navigation between play, upgrades, goals, and ascension. Local synthesized effects keep the game self-contained on desktop and touch screens. No framework, build step, external library, or account is required.

## Play

Open \`index.html\` in a local web server, or publish the repository with GitHub Pages.

For GitHub Pages:
1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the \`main\` branch and \`/(root)\`, then save.
4. Open the published URL on your phone.

The game is designed for touch screens and can be added to a mobile home screen in browsers that support web app installation.

## Current systems

- Tap the energy core to generate energy, with layered synthesized sound, animated feedback, and gentle haptics on compatible phones.
- Mobile bottom navigation keeps Play, Shop, Goals, and Ascension one tap away.
- Toggle game sounds on or off; the preference is remembered on the device.
- Buy Pulse Strength, Mining Drones, Flux Reactors, and Void Engines.
- Use ×1, ×10, or MAX purchase modes.
- Machines generate energy while the game is open and while you are away.
- Offline earnings are capped at 8 hours.
- Reach lifetime-energy milestones for permanent output bonuses.
- Activate Overdrive for 2× output for 30 seconds, with a 5-minute cooldown.
- Ascend after earning 25,000 energy in a run to gain permanent Core Shards.
- Progress is saved in the browser with local storage.
- A service worker caches the game shell for repeat/offline visits.

## Save data

Progress is stored on the device and browser where the game is played. Clearing browser site data or switching devices does not transfer the save. The reset button permanently clears the local save.

## Project structure

- \`index.html\` — app layout
- \`styles.css\` — responsive visual design
- \`game.js\` — game logic, progression, and saves
- \`manifest.webmanifest\` — installable app metadata
- \`sw.js\` — offline app-shell cache
- \`icons/icon.svg\` — app icon
- \`assets/kenney/\` — locally bundled energy coin and gem sprites
- \`assets/kenney-icons.svg\` — local Kenney CC0 interface icon atlas

## Art assets

- Three sprites from Kenney's **Platformer Art Deluxe** pack are bundled locally under \`assets/kenney/\`.
- Eighteen matching Kenney interface icons are bundled in \`assets/kenney-icons.svg\` for upgrades, milestones, controls, and navigation.
- Both asset groups are stored locally and included in the service-worker cache, so the game does not hotlink art at runtime.
- Sources and license details are documented in [ASSET_CREDITS.md](./ASSET_CREDITS.md).
