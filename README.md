# BADMINTON

Play singles in Bangla or English on a Three.js court. Choose a local opponent or play another person through the Node.js server. The **Hall** venue is based on the supplied courtyard photos. You can also play in Dhaka, Arena or League (formerly Night).

## Play now

**[Android APK v1.2 ডাউনলোড করুন](https://github.com/emonone2/badminton/raw/refs/heads/main/downloads/BADMINTON.apk)** · Android 8.0+

**[Play in your browser](https://emonone2.github.io/badminton/?v=1.2)** — open on mobile or desktop without downloading.

**[মোবাইলে সরাসরি খেলো](https://emonone2.github.io/badminton/?v=1.2)** — ডাউনলোড লাগবে না। বন্ধুর সঙ্গে খেলতে Online Multiplayer থেকে রুম তৈরি করে কোড শেয়ার করো। দুজনেই পেজ খোলা রাখো।

[Download the standalone game](https://github.com/emonone2/badminton/raw/refs/heads/main/index.html). Save as `BADMINTON.html` and open in a current browser with WebGL 2 and hardware acceleration. Some phone file viewers show a preview only. A hosted copy works directly in the browser. All solo modes, fonts, models and audio are bundled into the HTML.

- Tap **EN** for English. The top four icons open the controls guide. The player card selects an athlete. Tap the mode card to change mode, venue and difficulty.
- Open the player card and tap **Edit name, racket & kit**. Tap the preview to turn the player around. Choose a name and colors for the racket, jersey, trim and shorts. Use the rainbow swatch for a custom color. Save to keep this setup on the device. In online matches both players see each other's selected name and kit.
- **Balanced** keeps normal smash timing and reach. **Control** has a 90% power rating and extends reach by 10 cm. **Power** has a 112% rating and reduces reach by 7 cm. The rating changes the target flight time before net clearance is calculated.
- A winning smash with an initial horizontal speed of at least 19 m/s triggers a 1.85-second slow-motion replay before the next point. A replay never awards another point.
- Choose **Dusk** or **Night** on the home screen or in Match setup. You can switch during a local game from the pause menu. All venues start at night unless you chose dusk. Previous daylight settings fall back to night. On all four courts, the two hooded floodlights switch on at dusk. At night they cast a warm golden glow across the net and two moving shadows behind each player. At the Hall, the four lamps on each net post also light up at night. The yellow net extends to the ground on every court.
- Zoom from **0.8× to 1.6×** with the buttons at the top of the court, a mouse wheel or a two-finger pinch on open court. Tap the number to reset to 1.0×. Time and zoom are saved in this browser.
- Local Quick Match ends at seven points. Classic Singles and online matches use best of three games to 21, win by two, capped at 30. Street Tournament has three successive best-of-three matches of increasing difficulty.
- The red dot marks the server. After the countdown, use a shot to serve. Yellow serves short. Serve direction follows the score. Move into position yourself between rallies.
- **Control your own movement** with the stick, WASD or arrows. Accelerate into a run, brake to reverse direction, and move more slowly sideways or backwards. Release to stop immediately. Your position carries over between rallies.
- **Settings → Follow shuttle → On** makes your player sprint to an incoming shuttle and brake near the expected contact point. It starts on by default. You can change it from Match setup or pause and open Settings during a game. Each player’s choice is saved separately. Move, jump or dive to take over until your opponent returns the shuttle. Choose **Off** for manual movement.
- Spectators sit on courtside chairs, follow the shuttle, stand up and applaud after a point. The crowd slider controls their recorded reactions.
- Move to the blue landing ring and time a shot as the shuttle comes within reach. A white outline shows a queued shot. Use left and right to aim. Jump just before smashing a high return. Low smashes can catch the net. Dive extends your reach and has a cooldown.

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move and aim | Left stick | WASD or arrows |
| Clear | Green | J |
| Smash | Red | K |
| Drop | Yellow | L |
| Dive | Blue | I |
| Jump | Purple jumping-player icon above the stick | Space |
| Zoom in or out | + / − or pinch | + / − |
| Reset zoom | Tap the zoom value | 0 |
| Pause or resume | Pause menu | Esc |

## Play a friend from Android or GitHub Pages

Open the Android app or [BADMINTON](https://emonone2.github.io/badminton/) on both phones. Select Online Multiplayer. Choose Create room on one phone, enter the six digits on the other, then tap Join. Both players should tap Ready and keep the tab visible. The creator runs the match, so closing their tab ends it.

Private rooms on Android and Pages use PeerJS Cloud for signalling and WebRTC for game data. The peers can see each other's IP address. Only share the code with a trusted friend. Service outages, network restrictions and mobile backgrounding can interrupt the game. Try a different network if pairing fails. Quick match and independent server hosting require a Node service.

## Optional dedicated server

[Set up the web service on Render](https://render.com/deploy?repo=https://github.com/emonone2/badminton). This opens a deployment flow. You need an authorized hosting account. Review the service name and current plan availability, apply the blueprint, and wait for the health check. Use the public **HTTPS URL assigned by the host** on both devices. A sleeping free instance can take time to start.

1. Choose **Online Multiplayer** on both devices. For a private game choose **Create room** on one. Copy the room code and share it with the second player.
2. Enter the code or just the six digits and select **Join** on the other device. Both players choose **Ready to start**. Both players see the host's venue and time of day. Zoom is independent on each device. If both pick the same athlete, the guest gets the next one.
3. Alternatively, choose **Quick match** in both online menus to pair with the next available player. This starts a full match automatically. There is no AI fallback.
4. Each player appears on the near side of their own screen. The HUD shows names, score, service, ping and match time. Either player can pause. Both players must resume to continue.
5. Brief network drops pause play and trigger automatic reconnection. Keep the tab open. A room expires 30 seconds after a detected disconnect, after 10 minutes without input, or on explicit leave. Refreshing the page loses the in-memory seat token.

To switch GitHub Pages to a dedicated server, select More → Server / Quick match. To use multiplayer from a downloaded file or static copy, enter the trusted Node service's base HTTPS address in the online menu. On an unknown static host this field appears after a failed connection. The simplest option is to open the Node site directly.

## Run locally or self-host

Use Node.js 22 or newer with npm.

```sh
npm ci --include=dev
npm test
npm start
```

The app builds the HTML and starts one HTTP server on all interfaces on port 3000. Set `PORT` to override. On the same Wi-Fi, open the host computer's LAN address with that port on both devices. Allow LAN connections to this service if needed.

For another public Node host, use `npm ci --include=dev && npm run build` to build and `node server.mjs` to run. Serve `/` and `/health` over HTTPS. Forward WebSocket upgrades for `/play` on the same host. Use one process and one replica. Rooms live in memory, so restarts end active games. The room code is an invitation, not an account login.

## Validation

- `npm test` exercises game physics, scoring, human movement, AI, sound cues and real WebSocket clients, including authentication on resume, room limits, invalid inputs, disconnects and mirrored views.
- `npm run test:match` runs a real-time two-socket match lasting about 2½ minutes. Both clients must receive all 42 point events and the same 21–0, 21–0 result.
- `npm run test:online` runs separate desktop and touch Chromium contexts through room creation, service, a point, recorded sound playback, pause, reconnect and leave.
- `npm run test:environment` checks time selection, zoom buttons, pinch, simultaneous movement and shot input, keyboard, wheel and settings persistence.
- `npm run test:audio` exercises the mixer, controls and local gameplay.

Install Playwright Chromium with `npx playwright install chromium`, or set `CHROMIUM_PATH` to an existing Chromium executable for the browser tests.

## Implementation and assets

- `src/sport.js` handles drag, gravity, reach, net and boundary checks, shot timing, service and scoring. `server/rooms.mjs` runs the same rules at 60 simulation steps per second. The server accepts validated controls and computes all points. `src/protocol.js` and `src/online.js` send poses at about 20 Hz and full updates at important events. Clients interpolate motion and evaluate the server's trajectory between packets.
- `src/menu-art.js` draws the lobby artwork. `src/surfaces.js` textures the courts and grass. `src/paving.js` adds the concrete paths, curbs and drains.
- `src/campus.js` builds a 3D hall entrance, rounded towers, awnings, grilles, potted plants, chairs, trees and a worn grass court. The reference photos and video are not part of the build. `src/arena.js` contains the other venues. `src/trees.js` builds branching trunks and wind-driven foliage. High graphics settings use a static depth map for the campus. Lower settings project the canopy onto the ground. `src/lighting.js` sets the sun, sky and floodlights. `src/shadows.js` projects each player's current pose onto the court.
- `src/footwork.js` computes alternating steps from distance covered and solves hip and knee angles using the model's leg lengths. Jumping and diving suspend running footfalls.
- `src/assets/` includes custom GLBs with 15 articulated parts. The face mesh is adapted from the [MakeHuman CC0 base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), released in September 2020. `src/model.js` applies kit palettes, accessories and procedural joint poses. `src/crowd.js` instances the detailed spectator model and tracks the shuttle. `src/chairs.js` builds courtside seating. `src/celebration.js` times the reactions and solves knee flexion with fixed ankles during the rise and return to the seat. These are stylized models with shared underlying faces and gestures. They do not reproduce individual people or simulate facial muscles.
- `src/sound.js` uses the uploaded match recording for Bangla calls, racket sounds and crowd reactions. Tap to unlock sound. Music, sound effects, crowd and voice have separate controls. The existing themes and movement sounds cover elements without clean source clips. See [audio guide](AUDIO.md).
- `src/main.js`, `src/icons.js` and `src/style.css` implement bilingual menus, the lobby, HUD and controls. Settings and local records use browser storage where available.
- `npm run build` regenerates the same self-contained HTML at `index.html` and `dist/index.html`. Three.js (MIT), Baloo 2 and Hind Siliguri (SIL Open Font License) notices are embedded. The server uses ws (MIT).
