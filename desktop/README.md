# Max’s Wonder Cay Windows playtest

On Windows x64 with Node 24, run `npm ci`, then `npm run build:windows`.
If Electron binaries are missing, run `node node_modules/electron/install.js` before building.
Each build produces a separate directory under release. Keep all files together and launch Max’s Wonder Cay.exe. This is an unsigned development build.

## Playtest

- Start offline and check the boat, water and village load behind the title. Begin voyage, walk, swim and board the boat.
- Press Escape outside the harbor session. Check that motion freezes and resumes without a jump. In a harbor session the simulation continues.
- Check fullscreen, volume, sensitivity, battery saver, reduced effects and FPS. Relaunch and verify preferences. Fullscreen is session-only.
- The desktop harbor listens on 127.0.0.1 port 52187. Each installation has a separate local session. Use a shared browser host for multiplayer.
- Run `node --test tools/two-player-races.test.mjs` for the shared harbor regression suite.

## Before distribution

Test on clean PCs and different GPUs, record sustained performance in the forest and harbor, review asset permissions and bundled notices, and test installation and updates in a private Steam branch. Decide on desktop matchmaking or shared hosting before advertising online multiplayer. No Steamworks credentials or App ID are included.
