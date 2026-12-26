# BADMINTON

A portrait-first, offline-capable Three.js singles game based on the supplied gameplay footage. The default Old Dhaka venue has a wooden court, shopfronts, tea stands, spectators, paired floodlights and suspended string lights. Choose Arena or Midnight for alternate settings.

## Play

Open the bundled `dist/index.html` in a modern WebGL 2 browser. The separate `BADMINTON.html` download is the same file. Use a browser that permits local HTML files, or serve the game over HTTP. Some mobile file viewers only display a preview. Keep hardware acceleration on.

- The menu opens in Bangla. Tap **EN** to switch to English. Settings and match records persist in local storage when the browser permits it.
- Use the arrows to cycle modes. Tap the large mode card to choose the difficulty, court and movement assistance. Tap the player card to change athletes. The four icons at the top open the controls guide.
- **Quick Match** ends at seven points. **Classic Singles** is best of three games to 21, win by two, capped at 30. **Street Tournament** is three successive best-of-three matches against different players, with escalating difficulty up to Pro.
- The red dot marks the server. After the countdown, press a shot to serve. Yellow serves short. The blue ring predicts where the incoming shuttle will land. The top scoreboard shows rally points with games won below.
- Auto chase is on by default. Release the joystick or movement keys to let your player follow the incoming shuttle. You still need to time each shot. Tap as it comes within reach. A white outline shows a queued shot. Hold left or right to aim. An early shot expires if the shuttle takes too long to arrive.
- A smash from a low position can catch the net. Jump just before smashing to attack a high return. Use a dive for a wide or low return. The blue button dims while you recover.

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move / aim | Left stick | WASD or arrows |
| Clear | Green | J |
| Smash | Red | K |
| Drop | Yellow | L |
| Dive | Blue | I |
| Jump | Jump button | Space |
| Pause / resume | Pause menu | Esc |

## Sound

Tap anywhere in the game to start audio. Settings has separate Music, Sound effects, Crowd and Voice levels. The game uses the supplied Bangla recording for match commentary, racket sounds and spectators. The existing music and movement effects fill the remaining roles. See [audio guide and cue map](AUDIO.md) for the recording analysis, controls and browser tests.

## Develop and deploy

Use Node.js 22 or later and npm. No environment variables, account or backend are needed.

```sh
npm ci
npm test
npm start
```

The server builds the standalone game then listens on port 3000 on all interfaces. Set `PORT` to override the port. For an existing build, run `node server.mjs`. To update it after editing source files, run `npm run build` and reload the browser. For static hosting, upload the contents of `dist/` unchanged. No external script, texture, font or audio downloads are required to play.

## Implementation

- `src/sport.js` runs rally state, analytical shuttle flight with gravity and drag, reach-based racket contacts, AI, service and scoring. The simulation uses steps no larger than 1/120 s. Automated Node tests live in `test/`.
- `src/model.js`, `src/arena.js` and `src/view.js` generate original geometry, articulated player rigs, court textures, lighting, shadows, shot trails and camera motion. The athletes are stylized. The game uses procedural animation instead of external character models or motion capture.
- `src/main.js`, `src/icons.js` and `src/style.css` implement bilingual menus, control artwork, keyboard and multi-pointer input.
- `src/sound.js` mixes the uploaded MP3 and original Web Audio themes. The default recorded Bangla callouts work without installed voices. Optional English device voices may need network access.
- Graphics settings cap render resolution. Software rendering can be slow and uses simplified materials. No specific frame rate is guaranteed.

The build uses Three.js (MIT), Baloo 2 and Hind Siliguri (SIL Open Font License). Their license texts are embedded in the HTML. esbuild is used at build time. The supplied MP3 is embedded in the game. The reference video is not bundled.
