# Sound and music

Petunya includes 18 original generated audio assets, shared by the multiplayer client and solo practice. Enable sound using the speaker button; the main menu and Settings contain separate master, music, ambience and effects sliders. Audio starts after a user gesture, defaults to off, remembers the browser's preferences and stops in hidden tabs. Muting while a file loads cannot cause it to play later.

The score changes between the menu, settlement building and wartime. Harbor ambience accompanies the ship-first opening; village ambience begins when the nation has citizens. Selecting units, marching selected troops, visible nearby combat, port founding, construction, research, trade, treaties and victory use their own effects. Multiplayer action cues follow accepted commands. New connections establish a sound baseline instead of replaying old events. The mix caps overlapping effects at six voices, rate-limits repeated cues and briefly lowers music under troop acknowledgements.

All assets are static MP3 files. The browser makes no paid generation requests and contains no provider credentials. The package is 3,585,695 bytes (about 3.6 MB), loaded on demand; switching music releases old loop buffers. The assets have normalized levels, the engine fades transitions and compresses the final mix, and a missing file does not stop gameplay. Shared preferences use the `petunya-audio-v1` browser storage key, separate from saved campaigns.

## Generated assets and cost

Seven clips came directly from ElevenLabs `eleven_text_to_sound_v3`: harbor, village, marching, troop acknowledgement, skirmish, cannon and harbor bell. The specified durations total 40 seconds. Its response headers reported 440 credits in total.

Eight short effects came through Pollinations using `elevenlabs/eleven-text-to-sound-v3`. Three music cues used `stability-ai/stable-audio-3-medium`, selected from Pollinations' live model catalog as a low-cost suitable music generator. The observed account balance change for these eleven requests was 0.141 Pollen. These are recorded results from this authoring run, not a promise about future provider pricing.

The final files are in `apps/web/public/assets/audio/`. [audio-plan.json](audio-plan.json) records the full prompts, providers, models and requested durations. [audio-assets.json](audio-assets.json) records original and final hashes, actual durations, sizes and reported credits. The original provider outputs and request sidecars are retained locally in ignored `artifacts/audio-generation/`.

FFmpeg converted the originals to 44.1 kHz MP3, used conservative loudness targets and peak limiting, and joined the start/end of ambience and music with a 0.6-second circular crossfade. Audio files are delivered without source metadata. No cloned voice or third-party soundtrack was used.

## Regenerate deliberately

Install FFmpeg and FFprobe. Put `ELEVENLABS_API_KEY` (or `elevenlabs_api`) and `POLLINATIONS_API_KEY` in the ignored root `env.local`, or export them in the environment. Never use `VITE_` names for these keys or upload them to the public client.

```sh
# Processes existing originals; makes no generation requests.
node tools/audio-assets.mjs --export

# Explicitly generates missing originals, then exports. This can spend credits.
node tools/audio-assets.mjs --generate
```

The generator checks current Pollinations prices, stops if the full-plan estimate exceeds 0.2 Pollen or ElevenLabs durations exceed 40 seconds, reuses existing valid originals, and does not automatically retry failed requests. Use a new asset ID for a changed prompt so revisions remain reviewable. Generation is never part of installation, tests, builds or deployment.

## Verification

All 18 final MP3s decode with FFmpeg. Automated checks cover manifest/catalog parity, hashes, opt-in behavior, malformed preferences, lazy loading, effect concurrency, hidden tabs, scene transitions, stale asynchronous playback, missing files and reconnect event deduplication. `npm run content:check` includes the audio manifest. Browser listening and mobile audio acceptance remain pending because Chromium cannot start in the current execution sandbox; no subjective listening approval is claimed.

API contracts: [ElevenLabs sound effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert), [Pollinations audio models](https://gen.pollinations.ai/audio/models) and [Pollinations API](https://gen.pollinations.ai/).
