<div align="center">
  <img src="src/brand.svg" width="96" alt="Golden shuttlecock">
  <h1>BADMINTON</h1>
  <p><strong>ফজলুল হক হলের কোর্টে আজ কার সার্ভ?</strong></p>
  <p>3D singles under the floodlights · বাংলা ও English · Web & Android</p>
  <p>
    <a href="https://emonone2.github.io/badminton/?v=1.6"><strong>▶ সরাসরি খেলো · Play now</strong></a>
    &nbsp; · &nbsp;
    <a href="https://github.com/emonone2/badminton/raw/refs/heads/main/downloads/BADMINTON.apk?v=1.6"><strong>↓ Android APK v1.6</strong></a>
  </p>
  <p>ব্রাউজারে খেলতে ডাউনলোড লাগে না। APK-এর জন্য Android 8.0 বা পরের সংস্করণ লাগবে।</p>
</div>

## কোর্টের এক ঝলক · Screenshots

| খেলোয়াড় বাছাই | রাতের কোর্ট | ম্যাচ জয়ের মুহূর্ত |
| :---: | :---: | :---: |
| ![Bangla home screen with player stats and match choices](docs/screenshots/home.png) | ![Night match with the scoreboard, yellow net and touch controls](docs/screenshots/court.png) | ![Winner raising the racket as spectators applaud](docs/screenshots/victory.png) |

ফজলুল হক হলের উঠানের ছবি থেকে তৈরি কোর্টে সন্ধ্যা নামলেই ফ্লাডলাইট জ্বলে ওঠে। লম্বা ক্লিয়ারে প্রতিপক্ষকে পেছনে পাঠাও, তারপর নেটের কাছে ড্রপ দাও। উঁচু শাটল ফেরত এলে লাফিয়ে স্ম্যাশ করো। জাম্প স্ম্যাশে সরাসরি পয়েন্ট পেলে শটটা আবার দেখবে স্লো মোশনে।

Play a seven-point match against the computer, take on three opponents in a street tournament, or invite a friend for a best-of-three match. Choose **Hall**, **Dhaka**, **Arena** or **League** at dusk or at night.

### প্রথম ম্যাচ · Quick start

1. **নিজের খেলোয়াড় সাজাও।** প্লেয়ার কার্ডে ট্যাপ করে নাম, জার্সি আর র‍্যাকেট বদলাও। ইংরেজিতে খেলতে **EN** চাপো।
2. **শটের দিক ঠিক করো।** বিপক্ষের কোর্টে ট্যাপ করে শট বেছে নাও। সোনালি বৃত্ত তোমার লক্ষ্য দেখায়। নীল বৃত্ত দেখায় শাটল কোথায় পড়বে।
3. **বন্ধুকে ডাকো।** অনলাইন মাল্টিপ্লেয়ারে রুম তৈরি করে ছয় অঙ্কের কোডটা বন্ধুকে দাও। বন্ধু যোগ দিলে দুজনেই **Ready** চাপো। ম্যাচ চলার সময় দুজনেরই গেম খোলা রাখো।

## Play a friend from Android or GitHub Pages

Open the Android app or [BADMINTON](https://emonone2.github.io/badminton/) on both phones. Select Online Multiplayer. Choose Create room on one phone, enter the six digits on the other, then tap Join. Both players should tap Ready and keep the tab visible. The creator runs the match, so closing their tab ends it.

Private rooms on Android and Pages use PeerJS Cloud for signalling and WebRTC for game data. The peers can see each other's IP address. Only share the code with a trusted friend. Service outages, network restrictions and mobile backgrounding can interrupt the game. Try a different network if pairing fails. Quick match and independent server hosting require a Node service.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move | Left stick | WASD or arrows |
| Aim | Tap the far court or drag a shot | 7–9 deep, 4–6 middle, 1–3 short, left to right |
| Clear | Green | J |
| Smash | Red | K |
| Jump smash | Purple jump, then red smash | Hold Space and press K |
| Drop | Yellow | L |
| Dive | Blue | I |
| Jump | Purple jumping-player icon above the stick | Space |
| Zoom in or out | + / − or pinch | + / − |
| Reset zoom | Tap the zoom value | 0 |
| Pause or resume | Pause menu | Esc |

<details>
<summary><strong>Player guide · Rackets, aiming, footwork and replays</strong></summary>

- Tap or press a key to skip the opening. In the locker, tap the full player model to turn it around. After match point the camera frames the winner and spectators. Enable reduced motion in your device settings to skip the animated entrance, orbit and camera moves.
- Tap **EN** for English. The top four icons open the controls guide. The player card selects an athlete. Tap the mode card to change mode, venue and difficulty.
- Open the player card and tap **Edit name, racket & kit**. Tap the preview to turn the player around. Choose a name and colors for the racket, jersey, trim and shorts. Use the rainbow swatch for a custom color. Save to keep this setup on the device. In online matches both players see each other's selected name and kit.
- **Balanced** keeps normal smash timing and reach. **Control** has a 90% power rating and extends reach by 10 cm. **Power** has a 112% rating and reduces reach by 7 cm. The rating changes the target flight time before net clearance is calculated.
- **জাম্প স্ম্যাশ** করতে উঁচু শাটল কাছে এলে Space চেপে K চাপো। ফোনে বেগুনি লাফ বোতাম চেপেই লাল স্ম্যাশ বোতাম চাপো। সরাসরি পয়েন্ট পেলে শটটা স্লো মোশনে দেখাবে।
- **Jump smash** a high return by jumping and pressing Smash as it comes within reach. Aim deep for a flatter, faster flight. A short target may require extra loft to clear the net. The speed shown in the replay is the simulated horizontal launch speed in km/h.
- A winning jump smash or a regular smash winner starting at 19 m/s or faster triggers a 1.85-second slow-motion replay. An opponent’s return, net fault or shot out of bounds cancels the replay. Replays never award another point. The close camera follows the swing unless your device requests reduced motion.
- The 3D athletes turn their heads to track the shuttle and use a two-joint arm solver to reach the contact point. Each customizable racket has a wrapped grip, a shaped frame, grommets and a 20 × 23 string bed.
- **সেটিংস → নেটের রং** থেকে রং বেছে নাও। রংধনু বোতাম চেপে নিজের পছন্দের রং দিতে পারবে। ম্যাচ চলাকালেও বিরতি দিয়ে বদলানো যায়।
- **Settings → Net color** changes both the mesh and the binding. Choose one of seven colors or tap the rainbow picker for a custom shade. Tap yellow to restore the default. This preference is saved on your device and applies to all four venues, including online matches. Each player can use their own color.
- Choose **Dusk** or **Night** on the home screen or in Match setup. You can switch during a local game from the pause menu. All venues start at night unless you chose dusk. Previous daylight settings fall back to night. On all four courts, the two hooded floodlights switch on at dusk. At night they cast a warm golden glow across the net and two moving shadows behind each player. At the Hall, the four lamps on each net post also light up at night. The net extends to the ground on every court and flexes on contact.
- Zoom from **0.8× to 1.6×** with the buttons at the top of the court, a mouse wheel or a two-finger pinch on open court. Tap the number to reset to 1.0×. Time and zoom are saved in this browser.
- Local Quick Match ends at seven points. Classic Singles and online matches use best of three games to 21, win by two, capped at 30. Street Tournament has three successive best-of-three matches of increasing difficulty.
- The golden shuttle marks the server. The two bars under a name show games won. The opening camera move uses the existing countdown. System reduced-motion settings disable the camera sweep.
- **Aim your next shot** by tapping the far court, then tapping a shot. Alternatively drag a shot button and release it. Drag left or right for placement, up for a deep shot and down for a short one. The gold ring shows your target and the blue ring marks the incoming shuttle. Tap your half to cancel the target. A serve stays in the diagonal service box for your score.
- **শটের লক্ষ্য** ঠিক করতে বিপক্ষের কোর্টে ট্যাপ করে শট চাপো, অথবা শট বোতাম টেনে ছাড়ো। ডানে-বাঁয়ে টানলে দিক বদলাবে। ওপরে টানলে শাটল দূরে যাবে, নিচে টানলে নেটের কাছে পড়বে। সোনালি বৃত্ত তোমার লক্ষ্য। লক্ষ্য বাতিল করতে নিজের কোর্টে ট্যাপ করো।
- **Control your own movement** with the stick, WASD or arrows. Accelerate into a run, brake to reverse direction, and move more slowly sideways or backwards. Release to brake over a short distance. In a jump, your horizontal speed carries through to landing. Your position carries over between rallies.
- **Settings → Follow shuttle → On** makes your player sprint to an incoming shuttle and brake near the expected contact point. It starts on by default. You can change it from Match setup or pause and open Settings during a game. Each player’s choice is saved separately. Move, jump or dive to take over until your opponent returns the shuttle. Choose **Off** for manual movement.
- Spectators follow the flight with a short delay. They shift their weight before standing, clap or wave at different tempos and settle into their seats before service. The crowd slider controls their recorded reactions.
- Move to the blue landing ring and time a shot as the shuttle comes within reach. A white outline shows a queued shot. Without a target, tap for automatic placement with a left or right bias from the stick. Jump just before smashing a high return. Low smashes can catch the net. Dive extends your reach and has a cooldown.

</details>

## Offline play

[Download the standalone game](https://github.com/emonone2/badminton/raw/refs/heads/main/index.html). Save as `BADMINTON.html` and open in a current browser with WebGL 2 and hardware acceleration. Some phone file viewers show a preview only. A hosted copy works directly in the browser. All solo modes, fonts, models and audio are bundled into the HTML.

<details>
<summary><strong>Developer guide · Hosting, tests and asset credits</strong></summary>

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
- `npm run test:aim` checks court taps, touch drags, cancellation, keyboard aiming, serving and score updates on a mobile viewport.
- `npm run test:motion` checks the opening, touch navigation, locker rotation and reduced motion.
- `npm run test:environment` checks net colors, time selection, zoom buttons, pinch, simultaneous movement and shot input, keyboard, wheel and settings persistence.
- `npm run test:audio` exercises the mixer, controls and local gameplay.

Install Playwright Chromium with `npx playwright install chromium`, or set `CHROMIUM_PATH` to an existing Chromium executable for the browser tests.

## Implementation and assets

- `src/brand.svg` and `src/opening.svg` draw the launch animation. The Android adaptive icon uses the same shuttle artwork. The build compresses the character models losslessly with DEFLATE and the browser inflates them using fflate (MIT) bundled with Three.js.
- `src/aim.js` maps court and swipe coordinates to legal targets. `src/sport.js` handles drag, gravity, reach, net and boundary checks, shot timing, service and scoring. `server/rooms.mjs` runs the same rules at 60 simulation steps per second. The server accepts validated controls and computes all points. `src/protocol.js` and `src/online.js` send poses at about 20 Hz and full updates at important events. Clients interpolate motion and evaluate the server's trajectory between packets.
- `src/menu-art.js` draws the lobby artwork. `src/surfaces.js` textures the courts and grass. `src/paving.js` adds the concrete paths, curbs and drains.
- `src/campus.js` builds a 3D hall entrance, rounded towers, awnings, grilles, potted plants, chairs, trees and a worn grass court. The reference photos and video are not part of the build. `src/arena.js` contains the other venues. `src/trees.js` builds branching trunks and wind-driven foliage. High graphics settings use a static depth map for the campus. Lower settings project the canopy onto the ground. `src/lighting.js` sets the sun, sky and floodlights. `src/shadows.js` projects each player's current pose onto the court.
- `src/footwork.js` computes alternating steps from distance covered and solves hip and knee angles using the model's leg lengths. Jumping and diving suspend running footfalls.
- `src/assets/` includes custom GLBs with 15 articulated parts. The face mesh is adapted from the [MakeHuman CC0 base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), released in September 2020. `src/model.js` applies kit palettes, accessories and procedural joint poses. `src/crowd.js` instances the detailed spectator model and tracks the shuttle. `src/chairs.js` builds courtside seating. `src/celebration.js` times the reactions and solves knee flexion with fixed ankles during the rise and return to the seat. These are stylized models with shared underlying faces and gestures. They do not reproduce individual people or simulate facial muscles.
- `src/sound.js` uses the uploaded match recording for Bangla calls, racket sounds and crowd reactions. Tap to unlock sound. Music, sound effects, crowd and voice have separate controls. The existing themes and movement sounds cover elements without clean source clips. See [audio guide](AUDIO.md).
- `src/main.js`, `src/icons.js` and `src/style.css` implement bilingual menus, the lobby, HUD and controls. Settings and local records use browser storage where available.
- `npm run build` regenerates the same self-contained HTML at `index.html` and `dist/index.html`. Three.js (MIT), Baloo 2 and Hind Siliguri (SIL Open Font License) notices are embedded. The server uses ws (MIT).

</details>
