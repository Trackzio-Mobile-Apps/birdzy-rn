# Bird Sound Recording — Device QA Checklist

Use this checklist on **physical iOS and Android devices** before release.
Simulator/emulator mic behavior is not sufficient.

## Prerequisites

- [ ] Fresh install or cleared app data
- [ ] `npm run pod:install` completed on iOS after latest Podfile changes
- [ ] Release or release-candidate build (not only Metro debug) for final sign-off

---

## iOS Device

### Permissions & start

- [ ] Microphone permission prompt appears when needed
- [ ] Deny mic → recoverable UI (settings / retry)
- [ ] Grant mic → recording starts
- [ ] Live spectrogram responds to voice/clap (not static/empty)
- [ ] Silence → mostly low-intensity spectrogram (light background)

### Timer & minimum duration

- [ ] Timer advances smoothly (wall-clock based)
- [ ] Stop disabled before **10 seconds**
- [ ] Stop enabled at/after **10 seconds**
- [ ] Guidance text: "Please record at least 10 seconds"

### Pause / resume

- [ ] Pause stops timer and spectrogram updates
- [ ] Resume continues timer and spectrogram from prior duration
- [ ] Repeat: pause → resume → pause → resume → stop
- [ ] WAV plays back with expected duration after stop

### Stop & identification

- [ ] Stop shows "Processing recording…" / "Finalizing audio…"
- [ ] Navigates to crop screen with valid duration
- [ ] Testing copy saved on Android debug builds (`__DEV__` via `SAVE_RECORDINGS_FOR_TESTING` in `src/features/camera/utils/saveRecordingForTesting.ts`): `Download/Birdzy/` (or the app external folder fallback). File is `birdzy-recording-YYYYMMDD-HHMMSS.wav`, raw and uncropped, and plays back with the expected duration. Not yet device-verified.
- [ ] Crop → Identify → loading → results (or expected error modals)
- [ ] Identification does **not** run before processing overlay completes

### Location

- [ ] Location off → enable CTA visible
- [ ] Location on → place name in metadata row
- [ ] Note: location sent at **identify time**, not frozen at record start (product review)

### Lifecycle

- [ ] Back while recording → mic released, no stuck timer
- [ ] Back while paused → mic released
- [ ] App background during recording → recording cancels safely
- [ ] No mic indicator stuck on after leaving screen

### Duration stress

- [ ] **60 s** recording — spectrogram smooth, no crash, stop works
- [ ] **60 s** auto-stop or manual stop at cap — no crash, valid file
- [ ] Crop editor: valid selected preset required; 10/15/25s presets; max identify window 25s; legacy clips shorter than 10s cannot be re-identified
- [ ] During crop analyze: Back cancels analyze and stays on crop (does not jump to entry/results)
- [ ] Library Unknown opens preview without crop options; Try again opens method chooser and Sound opens crop. Crop menu opens editor directly. Duration probe blocks under 10s; a saved 10s clip retains a 10s preset.

### Environments

- [ ] Quiet room (silence behavior)
- [ ] Noisy environment → "Too much background noise" hint when loud
- [ ] Real bird call or realistic playback — visible spectrogram pattern

---

## Android Device

Repeat all iOS checks above, with extra focus on:

- [ ] Pause/resume (Android requires PCM stream re-init — verify no duplicate audio)
- [ ] Release build RECORD_AUDIO permission
- [ ] WAV URI opens correctly (`file://` prefix)

---

## Fallback path (optional)

If testing on a build **without** `RNLiveAudioStream` linked:

- [ ] Static indicator shown (not live frequency view)
- [ ] Copy: "Recording audio…" + "Live frequency view unavailable on this device."
- [ ] Recording still completes and identifies

---

## Performance (SVG — no Skia yet)

On a mid-range device, during a **30 s** recording, observe:

- [ ] UI remains responsive (timer, pause, stop)
- [ ] No progressive slowdown over time
- [ ] No obvious memory growth / OOM

If jank is severe, file a ticket for Skia migration with device model + OS version.

---

## Expected memory profile (primary PCM path)

| Resource | 30 s capture cap |
|----------|-----------|
| PCM chunks | ~1.3 MB Int16 @ 22050 Hz mono |
| Spectrogram buffer | Up to 1300 retained columns; bounded display bitmap |
| WAV at stop | ~1.3 MB PCM data plus WAV header; transient copies released |

---

## Sign-off

| Platform | Device model | OS | Tester | Date | Pass/Fail |
|----------|--------------|-----|--------|------|-----------|
| iOS | | | | | |
| Android | | | | | |


## Dark entry-screen design acceptance — 20 November 2026

- [ ] Compare the first Identify by Sound screen against Figma 9380:170994 using the dark palette: night-sky background, bird/wave illustration, title/subtitle, location row and bottom microphone control.
- [ ] Verify no overlap on short phones/tablets and after rotation; toggle location and start recording through denied/granted/settings paths.
- [ ] Confirm Light entry and later recording/crop controls retain their existing behavior.

Source validation: TypeScript and targeted lint passed; recordingTimer and soundRecording.constants suites passed (8 tests). Physical microphone/device-render acceptance is not claimed.


## Dark crop design acceptance — 20 November 2026

- [ ] Compare Figma 9380:171133: compact copy/chips, 100-point spectrogram, red frame/grips, timestamp/location and Identify CTA.
- [ ] Confirm both themes start with the shortest available crop chip (compulsory). Duration selection cannot clear to full. Drag the fixed window to each boundary, then preview the selected audio by tapping the spectrogram.
- [ ] Check tap/drag arbitration, screen-reader play/pause, disabled/analyzing states and the exact crop range sent for identification.
- [ ] Repeat via SoundIdentify's in-place crop and the standalone SoundCrop route, then check Light's existing default and overlay play control.

Source checks: 4 crop/finalization/timer/constants suites / 15 tests passed; TypeScript and targeted lint passed. Real gesture/audio/device acceptance remains open.


## 2026-12-01 — Functional regression acceptance (open)

Automated checks cover repeated sessions/60-second finalization, cancellation while starting/finalizing, recording-preserving detail navigation, carousel pause/resume, gallery mutations and calendar restrictions. This is not physical-device sign-off.

- [ ] Record → crop → identify → View Details: Sample / My Recording plays; header and system/swipe Back return to the same sound results, graph and list position. Repeat with no prior camera history.
- [ ] Record twice without leaving the screen: both stop at 60 seconds and export playable audio. Pause/resume and Back during permission/startup/finalization must leave no microphone activity or late navigation.
- [ ] Check red markers at both track boundaries and during dragging in light/dark; markers and playback line remain above the graph and inside its frame.
- [ ] Open Identified → saved detail. Open Unknown → identify → detail → Back → results → Back → library; repeat through no-match/retry.
- [ ] Delete an unknown clip from its menu and swipe action, then reload/relaunch: it remains absent, while its bird and other recordings remain. Server error leaves it present. Rename survives reload; menu stays inside the screen and Back closes it.
- [ ] Save an unknown result, Undo, then reload: it is absent on the server. Confirm server gallery membership after the final `userCapturedSounds` URL is removed.
- [ ] Wizard current location fills its row. Today/past can be selected; tomorrow and next-month navigation are disabled. Both Catalogue Search and wizard Add manually details show Wishlist.
- [ ] Scroll long sound/wizard results while images load: no automatic image paging during drag/momentum, no blank cards, and responsive details/player/wishlist actions. Measure release FPS on a mid-range phone; source-level bounds do not establish an FPS result.

Available target inventory on 2026-12-01: one Android phone was connected, but its installed app list contained no Birdzy package; no iOS simulator was booted. The existing dev-release APK was not installed as evidence for these source edits. Native build/install, screenshots, microphone behavior and backend mutation acceptance remain open; QA owner unassigned.

## PCM16 incident audit and file retrieval — 10 December 2026

The reported `bird-sound-1796875629673.wav` was retrieved from the physical Android device and checked with Python `wave` plus direct sample inspection: PCM format 1, 16-bit little-endian, mono, 22,050 Hz, 14.675 seconds, 647,212 bytes, peak 3,635 and RMS 630.05. This is valid non-silent PCM16. WAV and JSON report were manually copied to Files → Downloads → Birdzy. The backend 422 empty embedding remains unresolved; request replay and backend/model inspection were not performed.

Android debug builds attempt raw copies at stop and exact validated upload copies before the request. Upload copies include a `.wav.json` report; look for `[SoundRecord] saved recording for testing` in Metro to find the actual destination. Scoped storage can deny direct Downloads writes; fallback is the app’s external files directory. Automatic export is not enabled in release. Source changes require installing/reloading an updated build and remain device-unverified.

Retrieve a cached file from a debuggable build if Downloads is unavailable (substitute the actual filename/package):

```sh
adb exec-out run-as com.trackzio.birds.dev cat cache/bird-sound-1796875629673.wav > recording.wav
adb pull /sdcard/Android/data/com.trackzio.birds.dev/files/Birdzy ./birdzy-recordings
```

- [ ] Record then identify; verify raw copy, upload copy and report, including fallback on scoped-storage devices.
- [ ] Verify upload report SHA-256 matches the saved WAV; listen to the file and compare duration.
- [ ] Truncated, empty and unsupported audio must fail locally, with no upload.
- [ ] AAC fallback is currently blocked (no transcoder); verify recovery via primary PCM recording.
- [ ] Backend owner to reproduce with the saved WAV and confirm sample-rate requirements; do not assume a bit-depth issue from an embedding error.

## Signed Android card playback — 10 December 2026

The old local dev-release artifact’s R8 usage report removed the Nitro audio implementation and library loader. Source now keeps Nitro classes by name; a fresh minified build must be installed to apply this. The native Android start-promise patch must be applied by `patch-package` at dependency installation. Confirm the new R8 mapping retains `com.margelo.nitro.audiorecorderplayer.HybridAudioRecorderPlayer` and `NitroAudioRecorderPlayerOnLoad`, and `usage.txt` does not list either as a removed class.

- [ ] On a physical phone with Metro unavailable, open Catalogue/Search and tap a card speaker: native media playback starts; tapping again stops. Repeat another card, rapid same-card taps, navigation away during load, and natural completion.
- [ ] Repeat Explore list and top-match cards. No sound URL means no speaker; failed first URL can use a distinct next URL; all failures show Sound unavailable.
- [ ] Signed build shows no stuck active icon when native start fails or does not begin within 12 seconds, including a failed sound download. Settings → App Logs can capture sanitized CardSound failure metadata if log capture is enabled; no recording files are exported automatically in release.
- [ ] Verify device media volume and output route when native playback is active but audible output is uncertain.

The signing certificate itself does not grant audio playback permissions; the critical debug/release difference here is R8 shrinking and the artifact contents. A dev-release check uses the configured dev certificate and does not establish production-keystore or iOS acceptance.

Audit follow-up: the old release also crashed at startup with `Listener must not be null` in geolocation. The Android one-shot callback now unsubscribes itself instead of the shared mutable callback field; native rebuild/acceptance is pending. User requested that builds be left to them; no new signed APK playback pass is claimed.

## 19 December 2026 selected audio acceptance

- [ ] Verify a nonzero crop start exports the selected segment, not the full original WAV. Inspect uploaded duration and listen to the saved recording on each platform. Automated PCM frame/header coverage passes; physical-device acceptance remains open.
