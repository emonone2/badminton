# BADMINTON audio

## Recording

The one supplied MP3, `WhatsApp Video 2026-12-26 at 10.49.47 AM.mp3`, is stored byte-for-byte as `src/audio/badminton.mp3`. It contains about 39.98 seconds of stereo game audio at 44.1 kHz and 128 kb/s. The game uses this recording directly. It never plays the entire soundtrack over a match.

The two channels are nearly identical. The recording mixes voices, crowd, impacts and background chatter. The Voice slider controls recorded speech clips, including any cheering already present within them. The Crowd slider controls the independently playing ambience and reaction clips. No separate music or clean isolated footfalls were identifiable. The existing instrumental themes, footfalls, movement, net, count-in, button and scoring effects remain available.

## Cue map

Times in seconds refer to the decoded MP3. See `src/audio/cues.js` for exact in and out points, levels, and the eleven crowd ambience sections.

| Source starts | Sound | Trigger |
| --- | --- | --- |
| 0.518 | Opening hit | Serve |
| 14.703, 13.088 | Deep racket hits | Player and opponent clears |
| 5.745, 31.095 | Light contact | Drop shots |
| 4.163, 5.011 | Short defensive hits | Dive returns |
| 20.645, 2.127, 16.392 | Sharp cracks | Player smash, opponent smash and jump smash |
| 3.259, 16.554 | Clapping | Point reactions and victory |
| 18.710, 21.537 | Whistles, laughter | Opponent points and shots out |
| 26.801, 36.670 | Cheers, loud crowd | Points and match victory |
| 31.421 | ফাটাও | Countdown |
| 11.560, 6.771, 23.710 | Attack prompts | Selected long returns heading to the player |
| 25.550, 33.238 | Praise | Points, long rallies and game wins |
| 17.013, 8.480 | অস্থির শট and a surprised shout | Winning smash and jump smash |
| 34.995 | Team invitation | Match victory |

Racket sounds follow accepted strikes, independent of when a button is pressed. Incoming encouragement has a cooldown and only plays if there is enough flight time to react. A single speech channel prevents two calls talking over one another. Crowd and music levels ease down during speech. New scenes cancel delayed cues and crossfade the theme. On browsers offering a suitable English voice, an optional device voice selector preserves the previous English announcements. Recorded Bangla is the default even with English menus.

## Playback and checks

The source MP3 is embedded once in each standalone build. The audio context starts on the first interaction. The browser decodes the recording once, checks the first transient for encoder padding, and plays time ranges directly from the decoded stereo buffer. Quiet crowd sections are spliced with equal-power fades. The four original themes are rendered once per scene on demand and looped by Web Audio, including their effect tails. No polling timer is used for playback.

The first recorded crowd reaction starts 90 ms after a point, with spectators beginning to lean forward. Short reactions lead into a separate cheer or applause excerpt once the opening sound has ended. The Crowd slider, mute, and pause controls apply to both excerpts. Replays share the same point event.

Open Settings and move a slider. Releasing Sound effects previews a smash, Crowd previews a cheer and Voice previews a call. Music changes while the current loop plays. The speaker button mutes the entire mix. The game pauses and suspends audio on tab hide. A tap can resume audio if the mobile operating system interrupted it.

Run the following from the repository root after `npm ci`.

- `npm test` checks gameplay, shot selection, callout timing, results, and encoder padding.
- `npx playwright install chromium` installs the test browser when needed. Alternatively set `CHROMIUM_PATH` to an installed Chromium executable.
- `npm run test:audio` builds the game, checks Web Audio sample output, loop seams, gain isolation, mute and transitions, then exercises the standalone game with desktop keyboard and emulated phone touch controls. These checks require WebGL 2 and Web Audio. No running server is needed.
