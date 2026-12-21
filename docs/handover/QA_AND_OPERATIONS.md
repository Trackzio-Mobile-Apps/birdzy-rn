# Birdzy — QA and operations

Reviewed: 2026-11-02. Evidence: current local source and existing repository documentation. Device, store and backend behavior needs the acceptance checks below.

## Verification levels

- **Source reviewed:** navigation/services/configuration inspected; not proof of execution.
- **Automated:** name the command, exact commit/environment and result; mocked native/network tests do not prove provider or device behavior.
- **Device:** record OS/device, build, account, permission state and successful/recovery path evidence.
- **Release:** attach signed artifact, store/sandbox transaction evidence, backend/config agreement and rollout approval.

This pack was generated from source inspection on 2 November 2026. App tests/builds were not freshly run across all five apps for this documentation-only task. Prior results, where mentioned, remain dated evidence; a checklist starts unchecked until the incoming owner demonstrates it.

## Minimum walkthrough

- [ ] Fresh installation, returning user, expired session, logout and second account.
- [ ] Permission grant/deny/settings recovery for camera, photo, notification and location features that the build exposes.
- [ ] Successful identification, no match, request error, usage limit, background/cancel and retry.
- [ ] Browse/search/filter/paginate; open details; save/edit/remove; refresh and verify durable server state.
- [ ] Purchase cancellation, pending/confirmation failure, restart recovery and restore with approved sandbox accounts.
- [ ] Deep-link/push navigation from terminated, backgrounded and foreground states, including deferred authentication.
- [ ] Theme, large text, keyboard, loading/empty/error UI and platform back navigation.
- [ ] App-specific flows below.

### Auth / session (2026-12-03 audit)

- [ ] Continue as guest with a stale guestId recovers and reaches PostAuthOnboarding.
- [ ] Guest cold-start refresh with a removed guestId recreates once (or logs out if recreate fails).
- [ ] Logout and delete account both land on Onboarding; MainTabs must not remain usable without a token.
- [ ] Forced slow guest login: timeout toast does not leave a silent authenticated session; retry still works.
- [ ] Returning login after completed post-auth skips slides and opens MainTabs.
- [ ] Complete Profile Continue with name/gender/country persists on the profile; Skip still reaches post-auth.
- [ ] Android Back from Catalogue/Feed returns through tab history before exiting; Explore/Settings overlays dismiss to the prior root.

### Sound identification and audio library

- [ ] Test microphone denial, zero-length audio, interrupted recording, playback cleanup, no match, and saving the user recording.
- [ ] DiagnosisLoading Go Back / Android Back / tab away during analyze: no late jump to results or SoundNoMatch.
- [ ] Possible Matches and Sound No Match: Android Back closes the ⋯ menu first, then navigates.
- [ ] SoundNoMatch / Camera BirdDetails: bottom tab bar stays hidden.
- [ ] Sound ID: 60s record, compulsory 9/18/27 crop, analyze Back cancels on crop.
- [ ] Library Unknown / Crop: re-crop of a saved ≥9s clip; reject under 9s; Back from results returns to AudioGallery.

Source: [src/features/camera/screens/SoundIdentifyScreen.tsx](../../src/features/camera/screens/SoundIdentifyScreen.tsx); [src/features/discovery/screens/AudioGalleryScreen.tsx](../../src/features/discovery/screens/AudioGalleryScreen.tsx).

### Step-by-step identification

- [ ] Change each answer and confirm the outgoing request changes. Missing location must not silently become an invented location.

Source: [src/features/discovery/screens/StepByStepScreen.tsx](../../src/features/discovery/screens/StepByStepScreen.tsx); [src/features/discovery/utils/runStepByStepAnalysis.ts](../../src/features/discovery/utils/runStepByStepAnalysis.ts).

### Explore Near You

- [ ] Check map token, denied location, manual search, delayed requests, map-only retry, clusters, full-screen return, pagination, and dark mode.

Source: [src/features/explore/screens/ExploreMapScreen.tsx](../../src/features/explore/screens/ExploreMapScreen.tsx); [src/features/explore/README.md](../../src/features/explore/README.md).

## Commands

- `npm run test:quiet`
- `npm run lint`
- `npm run prettier:check`
- `npm run verify:image-pipeline`

Also run the installed TypeScript compiler and targeted device checks for the changed paths. Review pretest/postinstall/release-note hooks before interpreting command side effects.

## Incident triage

1. Record app/version, platform, environment, account type, entry route and last successful action.
2. Determine whether failure is local permission/native state, stale account/cache, API/provider connectivity, backend contract, store entitlement or remote configuration.
3. Inspect redacted application logs, Crashlytics/error monitoring, the request status/reason and provider/backend status with the relevant owner.
4. Reproduce on a controlled account/device. Do not clear production user data, re-grant credits or repeat ambiguous purchase/upload mutations as a generic recovery step.
5. Implement/review the fix, verify the original failure and a successful path, then document changed behavior and any release/configuration action.

## Useful evidence to retain

A reproducible bug description, expected/actual state, redacted request/response shape, relevant ID type, screenshots/video, test command/output summary, affected commit, rollout/configuration change and who owns the next step. Never include session JWTs, full purchase receipts or personal media in general handover logs.

## Existing QA and operational references

- [docs/ANALYTICS_EVENTS_QA.md](../ANALYTICS_EVENTS_QA.md)
- [docs/sound-recording-device-qa.md](../sound-recording-device-qa.md)

## Explore location search regression

Run `npx jest __tests__/explore --runInBand`. The geocoding regression covers missing separate geocoding key with Mapbox available, coordinate order/range validation, no temporary Mapbox cache, minimum query length, cancellation and provider error handling. Explore UI regressions also cover Home banner permission labels and full-banner taps, Catalogue entry button/banner via `useExploreEntry`, equal Spotted Now / Year-round tab halves, empty/filtered empty wording, and Android vs iOS first-ask location copy. On both platforms, also verify suggestion taps while the keyboard is open, no old label restoration after selection, new coordinates driving results, and expanded-map search. These device checks remain open as of 2026-11-04.

### Explore entry and permission UI — 2026-11-11

- [ ] Home: with location off, banner says "Enable Location"; tapping empty banner area opens the permission popup; after grant it says "Explore Map". Rows stay label-only (no counts).
- [ ] Catalogue: "Explore Near You" pill and map banner open the same permission flow; banner hidden while filters are applied; brand outline visible on the map edge in light and dark.
- [ ] Explore map: Spotted Now / Year-round take equal halves; empty list uses body appearance wording; filtered empty mentions filters.
- [ ] Android first-ask popup: "Enable Location Access" / "Allow Location". iOS unchanged: "Improve Identification With Location" / "Continue".

## App audit validation — 2026-11-04

The camera prompt tests now supply the real light-theme context, matching the app host, including the foreground-ready first-visit scenario. Notification regressions cover account isolation, same-account retention, actual service refresh and stale sign-out responses; specimen regressions cover clearing editable arrays. Version-store regression checks the installed native version. Run the full Jest suite plus TypeScript, app-wide ESLint and both image verification scripts.

Device acceptance remains open: sign out/switch accounts while the notification list is loading; open View Plans from the legacy discount route; clear an editable specimen list and reload it; verify native Mapbox tiles, search, expansion and selection on both platforms. Provider/store/backend availability is not established by mocked tests.


## Remote push in background and after app exit

Android registers an FCM background handler at the entry point. For a data-only payload, send high Android priority and include a nonblank `data.title` or `data.body`, plus the existing routing fields. The handler creates the shared Notifee channel before posting the banner. If FCM supplies a notification payload, Android displays that alert itself. Test Android with the app backgrounded and after removing it from Recents. Android Settings → Force stop blocks delivery until the app is reopened.

The iOS app target signs with the development APNs entitlement for Debug and production for Release, including the corresponding dev-bundle configurations where present. Verify the signed entitlement, provisioning profile, APNs topic and server environment together. The scene forwards cold-start notification responses to the installed notification-center delegate. The device API still receives an APNs token on iOS and an FCM token on Android. For a visible iOS banner after force-quit, send an APNs alert. Silent pushes do not provide reliable force-quit delivery.

On physical devices, send both Android payload shapes and a real APNs alert in foreground, background and after app exit. Verify one banner, the intended destination on tap, and the Release/TestFlight build with its production APNs sender. Also check a denied-permission device and Android data-only taps when the app is already running in the background. For direct APNs alerts, verify the sender payload is recognized by the notification delegate and routes to the correct destination.


## Duplicate-call regression acceptance — 11 November 2026

Run `npx jest __tests__/lifecycle --runInBand` for account/session isolation, in-flight sharing, retry, listener ownership and app-specific regression coverage. Tests use mocked native/backend services.

- [ ] Cold-start signed in/out; move Home → catalogue → details → collections and back. Record redacted endpoint/mutation counts per user action. Allow explicit refreshes, expired-cache fetches, paging and documented bounded recovery retries.
- [ ] Switch accounts while requests are delayed; old responses must not restore old account data. Rotate the JWT while a screen is focused.
- [ ] Go offline for an empty/list failure, wait beyond the old retry intervals, restore connectivity and explicitly refresh. There must be no growing timer/request loop.
- [ ] Trigger repeated end-of-list events and rapid like/create/save taps before a render commits; verify one active operation and a working subsequent action/retry.
- [ ] Enter/leave screens quickly, background/foreground, change permission and refresh the push token. Verify one native token/foreground callback, continued registration after JWT rotation and one cold-start destination.
- [ ] Use sandbox purchases to verify failed initialization retry and repeated callbacks; navigate away during identification and update subscription state mid-scan.
- [ ] Capture React Profiler/device performance evidence for the busiest lists. Normal renders are expected when state changes; no FPS or render-count improvement has been measured in this source audit.

Device/backend/sandbox acceptance and QA owner assignment remain open. Automated results are recorded in the handover changelog.


## App-local responsive audit — 12 November 2026

See [Birdzy responsive design audit](../audits/responsiveness-2026-11-11/05-birdzy-responsive-audit.md) for source findings, proposed fixes and the pending QA matrix. Original audit date: 11 November 2026. No application code changed.


## Responsiveness implementation batch 1 — 12 November 2026

Implemented on `feat/responsiveness`: scalable wrapping shared action labels, scalable stacked sound-row copy, scrollable camera permission content bounded above the bottom controls and below the top controls, measured-parent detail paging, list-card page reconciliation and host-sized screen backgrounds. See [implementation contracts](DEVELOPMENT.md#responsive-implementation-foundation--12-november-2026) and [audit progress](../audits/responsiveness-2026-11-11/05-birdzy-responsive-audit.md#implementation-progress--12-november-2026).

Automated validation: 8 focused Jest suites / 25 tests passed; `tsc --noEmit --pretty false` passed; scoped ESLint completed with 0 errors / 20 warnings. Node 22.23.1 was used from the existing nvm installation. Renderer tests verify props, callbacks and paging offsets, not Yoga or native visual rendering. No native build, simulator/device, screen-reader or full font/display matrix was run.

Device acceptance remains open, owner unassigned:

- [ ] At 320×568, 360×800, 393×852 and 430×932, enlarge OS text to 200%/maximum and combine with display enlargement. Long shared-button labels must wrap without clipping; inspect parent fixed-height overrides, especially nested popups.
- [ ] Deny camera permission, inspect allow-access and settings variants, scroll from explanation to CTA, trigger loading and return from Settings. Back/gallery must remain reachable and enlarged content must not hide under camera chrome; repeat in short/wide app windows.
- [ ] Open bird sounds with a long title, My Recording badge, timer and long location metadata; confirm full text, play/pause, countdown and list scroll in both themes.
- [ ] On bird details, select a nonfirst image and resize the active window or tablet column; confirm image, dots and next/previous actions agree. Repeat while loading and after fewer images are returned.
- [ ] On a list card with multiple photos, swipe, resize and let auto-advance resume; confirm selection, page alignment and missing-image fallback.
- [ ] Verify raster and custom-SVG ScreenContainer backgrounds cover actual screen/column bounds after resize without seams or unwanted safe-area padding.

Remaining audit work includes core-detail/home semantic text scaling, purchase/legal layouts, custom tab labels, generic/legacy carousels, AppModal/AppSheet and sound-identification short-height states. These are not closed by shared-component changes.


## Responsive device handoff — 12 November 2026

The full responsive source pass is implemented on `feat/responsiveness`; [audit status](../audits/responsiveness-2026-11-11/05-birdzy-responsive-audit.md#full-audit-implementation-pass--12-november-2026) maps every finding to its changes. The requester will perform simulator/device checks and explicitly asked the agent to skip further simulator testing. All checkboxes below remain open until actual evidence is recorded.

Automated results: full Jest run: 91 suites / 822 tests passed, with one API-services suite / two tests failing. The same two failures reproduce on an extracted clean HEAD `30dcbbf`: the branch's temporary step-by-step API payload differs from the expected location; these services were not changed. TypeScript passed. Scoped lint has no errors, with warnings remaining. Documentation/whitespace and final bundle checks are recorded in CHANGELOG.

Requester checklist (both platforms and themes):

- [ ] Default text at 320×568, 360×640, 360×800, 375×812, 393×852 and 430×932 logical windows; repeat key paths at 200%/maximum text and display enlargement. Keep width and height stress cases separate.
- [ ] Home: full titles/descriptions, stacked identification/discovery/corner cards, nearby map panel and labeled FAB. Header and tab labels must grow without hiding Identify or the last list row.
- [ ] Onboarding/post-auth: every slide, Skip/Continue/guest/auth actions, denied/loading/settings-return location/notification states and short-window copy fallback. Confirm no duplicated safe padding or artwork covering copy.
- [ ] Purchase: monthly/yearly/lifetime, discount/original price, longest localized amount/currency, trial/no-trial, loading/retry, disabled/busy selection, subscribe/restore and every legal link. Stacked plans and complete disclosure must be scroll-reachable. Use the approved sandbox account for actual transaction tests.
- [ ] Catalogue/search/wishlist/all collection variants/explore/other apps: normal and large-text column changes, long names, empty/error/loading, last items, filters and star actions. Confirm no half-width cards in one-column mode or FlatList column-change errors.
- [ ] Bird details: long names/facts, overview tabs, range/map sections, sound library and recording labels. Swipe a nonfirst image, resize or change display settings, refresh to fewer images, then verify arrows/dots/current photo agree.
- [ ] Camera/microphone/location/photo permissions: explanation and both actions at large text; keyboard where applicable; close/back/gallery stay reachable. Camera tip grid and standalone popup content must scroll on short windows.
- [ ] Sound: idle/record/pause/resume/processing, compulsory 9/18/27s crop (no full-recording identify), denied mic, no-match/retry/save-note and audio gallery. Check long location/metadata, mute/unmute exclusivity, play/pause/timer and cropped waveform gestures inside scrolling content.
- [ ] Forms/sheets: feedback/report/create/rename/move/add collection/custom location with keyboard, multiline errors and long input. Verify focused field, final error, primary action and close stay reachable; custom keyboard lifts must not be doubled.
- [ ] Device rotation/window resize where reachable, Android gesture/three-button bars, cutouts, tablet column and safe insets. Background art fills its current host; map/preview/crop geometry remains consistent.

Record exact build, OS/device, logical viewport, font/display setting, locale, tier/variant and screenshot/video for each result. This handoff does not claim device success or release sign-off. The earlier simulator attempt stopped in CocoaPods framework copy/generated-header tasks before app visual verification; generated headers were regenerated afterward, and no new simulator attempt was made following the request to skip checks.

Final code-only handoff checks: iOS and Android production JavaScript bundles compiled successfully. Installed Firebase export-resolution fallback warnings remain. Native build/device testing is delegated to the requester; no simulator was launched for these final bundle checks. The final TypeScript check and whitespace/documentation checks passed.


## 2026-11-13 — Identification Figma acceptance

See [implementation and six design targets](../identification-figma-2026-11-13.md). Simulator/device checks were skipped at the user's request. QA owner unassigned:

- [ ] Compare light/dark photo Top 5 and detail reference/unbadged capture layouts at small/standard/large widths and large text/display scaling.
- [ ] Check photo/View Details navigation preserves the capture, full candidates and existing Back behavior; exercise immediate wishlist removal and toast success/failure/retry.
- [ ] Confirm sound and step-by-step Possible Matches use the new cards and retain all results, playback, not-found/report, manual/edit-answer and recording save/note actions, including pinned short lists.
- [ ] Verify location permissions/settings/custom location, carousel swipe/arrows/rotation, failed/replaced photos and collection save/reopen.
- [ ] Restart and inspect/export/copy/clear saved summaries in App Logs. Email/share requires the user's existing UI action; no automated send is implemented.

Live backend/provider, signed builds and release acceptance remain open.

Automated validation (2026-11-13): focused Jest passed 8 suites / 51 tests, including mounted sound/wizard screens and their preserved not-found sections; changed-file lint passed with 0 errors (81 warnings); native Babel/SVG transforms passed for 9 source modules / 8 assets. Handover checker passed 14 pages / 312 links and blank templates; whitespace checks passed.

Final validation (2026-11-13): `tsc --noEmit --pretty false` passed on the final implementation; the unchanged responsiveness baseline also passed. Production iOS JavaScript bundle passed and copied 292 assets. This verifies JavaScript packaging, not a signed native build or device rendering.

## Top 5 database image autoplay — 24 November 2026

On iOS and Android, identify a subject whose match has multiple database photos; confirm each Top 5 card cycles every four seconds, then swipe/touch a carousel and confirm it stays manual. Verify Light/Dark, details/wishlist navigation, background/foreground, leaving/returning, System reduced motion, one/zero photos and broken URLs. Live API/database contents and device gesture/visual acceptance are unverified; owner unassigned.


## Birdzy capture — 24 November 2026

Capture regressions: 12 suites / 58 tests passed, TypeScript bundler-resolution check passed, scoped ESLint zero errors (31 warnings), Android crop module compile and Swift parse passed. Full iOS/app builds and device/backend acceptance remain open. See [capture guide](../capture-2026-11-24.md).


## Crop and Top 5 port — 25 November 2026

Port regressions passed (8 suites / 49 tests). Device visual, gesture/EXIF/export, live upload/feedback and native build acceptance remain open. See [scope and acceptance](../top5-crop-port-2026-11-25.md).

## Dark asset cleanup acceptance — 18 November 2026

Automated checks: `npm run verify:dark-assets`, `node scripts/verify-app-image-routing.js`, `npx tsc --noEmit`, and `npx jest src/features/theme src/features/quiz/data/quizImageMap.test.ts --runInBand --watchman=false`. The source guard prevents known removed paths and non-dark registry aliases; it does not classify image content.

Device acceptance is open (owner unassigned). The master theme gate is on and Appearance is visible. Check both themes on phone/tablet: all onboarding pages and native stats/copy/CTAs; auth and personality backgrounds; Home Identify banner, bird/AI cards and sound-library row; Identify tab and Go Pro; feed header; discount/rate/feedback and permission sheets; bird-of-the-day and sound-limit popups; all seven subscription slides; quiz intro/analysis/results. Confirm no mushroom artwork or baked-in mushroom text, and no overlapping copy or incorrect cropping. Native SVG fidelity, white panels in supplied dark artwork and contrast remain unverified. iOS Automatic appearance needs a native rebuild before it is on an installed binary.


## Supplied dark artwork acceptance — 20 November 2026

Run `npm run verify:dark-assets` for missing paths, supplied dark asset presence, unchanged light/shared registry mappings, obsolete-file checks, and absence of the root `Dark Mode/` dump. Run `npm run verify:image-pipeline` for bundled image routing. On iOS/Android phones and tablets, switch Light → Dark → Light and inspect all five onboarding pages: one illustration from the background only, readable native copy, no duplicate top artwork, working Next/Get started/auth buttons. Compare light onboarding with the previous build, including its split auth artwork. Review dark Home cards, Ask AI, feed/collection/catalogue empty states, post-auth notification/gift pages, permission sheets and upgrade sheets for crop and contrast. Device acceptance and native builds remain open.


### Dark pagination and CTA acceptance — 20 November 2026

On phone and tablet, verify dark onboarding pagination has equal 8×8 circles: selected teal `#16B6B4`, unselected teal at 20% opacity. Swipe between pages to check color interpolation and confirm primary buttons use the teal fill. Switch to Light and confirm existing purple CTA and light dot colors. Source token assertions and targeted lint passed; rendered device acceptance remains open.


### Dark Home Figma acceptance — 20 November 2026

Check Home in Dark with an active offer: wizard background `#072C38`, Identify by Photo `#0E2230` with dark inner artwork, readable Bird of the Day/Ask AI/Library cards, 50% offer with crowned bird on the right and live timer/CTA on the left, sticky countdown with teal border/pills and nest, teal/purple Go Pro header. Verify premium header state, expired-offer branch, close controls and subscription navigation. Explore should show an undimmed dark map with teal edge, markers, dark panel/button borders and working permission/entry actions. Compare Light before/after on iOS/Android phones/tablets; check narrow layouts, text wrapping and image cropping. Static asset/geometry checks are not device-render acceptance.


### Dark CTA / Catalogue / details acceptance — 20 November 2026

Compare Light → Dark → Light on iOS/Android phones/tablets. Check shared primary buttons, subscription intro/purchase CTAs, post-auth onboarding and camera Identify for teal/white contrast and disabled/loading behavior. Bird of the Day View details must open details; Refresh must retain its limit/upgrade behavior. Inspect Catalogue idle/focused/filled search borders and cursor, teal selected tabs, dynamic grid images/names, single-line labels and dark card edges. Tap sound to play, tap the mute icon to stop, and scroll/navigate away to confirm existing cleanup. Verify Details dark page/cards, Overview contrast, traits, selected size indicators, sounds and locked-section premium overlays; Get Premium must retain its subscription destination. Native visual fidelity and real playback remain device acceptance tasks.

The image pipeline audit currently exits nonzero for the existing raw Image/import finding in `SettingsAccountDialog.tsx`; the separate AppImage routing verifier passes. This finding is outside the requested screens.


### Dark tab/feed/community/background sweep — 20 November 2026

On iOS/Android phones/tablets, inspect plain dark page/sheet/form backgrounds for `#091B21`; check auth/profile, collection/edit and add/remove sheets, subscription retry UI, notifications, create-post/post-details and community rules. Keep supplied image backgrounds visible and verify accent-panel and focused-search contrast. Open all five bottom actions: dark selected line and label, 48-point Identify scan circle, safe-area spacing, repeated-tab reset and chooser navigation; compare Light tab sizing/artwork against the prior build.

Ask AI should show the night-sky illustration without the old dimming, readable prompt cards, and working composer/upload/send. Feed should retain its header art, dark cards and teal tabs/Create action. Open Community Rules, scroll through real configured content, dismiss via close, then agree via Okay and confirm existing feed behavior. Check details Add to Collection destination. Native visual/navigation acceptance remains open; token/source checks do not establish runtime completion.


### Post details and Settings sheet gallery acceptance — 20 November 2026

Open Settings → Previews → Bottom sheets in Light and Dark, then open every row. Check sample collection rows and selection, create/rename/remove forms, notification/location prompts, rating/feedback/report, community rules scrolling, all nine upgrade types, both offers, both password/location modes, plan selector/switch, promotion variants and post/comment menus. Actions must only close or update local preview state: verify no collection/account mutation, permission prompt/settings launch, password change, purchase or report submission. Plan/pricing reads may still occur. Ensure each sheet can close and reopen; check keyboard dismissal and back navigation.

Open a real post in Dark and verify 52-point header, 8-point author/content gaps, 116-point comment field, 32-point Send pill with a disabled grey state, 16-point bottom action icons and inset replies. Send comments/replies, toggle likes, expand/collapse replies and test More → Reply / Copy text for both comment and reply. Confirm selected text is copied correctly and subscription/navigation behavior is unchanged. Compare Light against the previous build. Native render and end-to-end acceptance remain open.


### Inactive Home banner and name-sound checks — 20 November 2026

For a non-premium account in Dark, inspect Home during an active positive discount countdown, inactive cooldown, zero countdown and disabled timer state. Confirm the full-price banner shows Upgrade to Pro, supplied crowned bird and teal Subscribe now in the latter states, without 50% discount copy. Check localized annual pricing, missing-price behavior, banner dismissal and `discount50: false` plan navigation. Verify premium users remain excluded and Light retains its prior banner.

Open dark identification results/Bird Details with a playable sound and with a long common/scientific name: volume control remains 48×48 at the row's right edge with 20-point page inset, dark fill/grey border and visible white glyph. Test play/stop/end and no-sound eligibility, then compare Light. Native store-price/layout/audio acceptance remains open.


### First sound-identification screen — 20 November 2026

Open Identify by Sound from Home and the Identify chooser in Dark. Check the night-sky background at the top, 219×168 bird/wave illustration, title/subtitle without the extra tagline, readable bordered location row, grey/white off toggle and bottom 48-point teal microphone circle in its 72-point target. Check short phones, tablets, safe areas and rotation for copy/record overlap. Enable location and edit an existing location through the current flow. Tap record and verify permission denial/grant/settings recovery, live recording, pause/stop/minimum length, crop and identification behavior. Compare Light entry against the prior build. Source geometry and timer tests do not establish physical microphone or device-render acceptance.


### Dark sound crop UI — 20 November 2026

Record a clip longer than 27 seconds and inspect both the in-place crop phase and standalone SoundCrop route in Dark: whole recording initially selected, all available duration chips, 100-point spectrogram, red frame/grips, teal endpoint labels, real timestamp/location and sticky Identify CTA. Select 9/18/27 seconds; drag the fixed window to both ends and confirm bounds/labels. Tap the selected chip to restore full. Tap the spectrogram to preview/pause; verify taps do not move selection and drags do not accidentally trigger playback. Check screen-reader play/pause action, analyzing/disabled states and long/short clips with fewer available chips.

Verify Identify always sends selected crop start/duration (configured presets, never omit crop / never >27s), and still handles no-bird/noise/limit states. Confirm real PCM spectrogram content for up to 60s recordings, safe areas and short/tablet layouts. Confirm both themes require a crop chip before Identify. Automated crop/finalization/timer tests do not establish physical-device gesture/audio acceptance.


### Dark crop location-card follow-up — 20 November 2026

Inspect the sound crop screen in Dark with location off and with a long location: the full-width card is light grey with dark 14/20 text, a thin border and 8-point corners; a known place is blue/underlined inside angle brackets and can wrap without clipping. Tap to edit the known place and test the off toggle's permission flow. Check analyzing-disabled behavior and unchanged Light rendering. Device acceptance remains open.

## 2026-11-27 — Explore optimization acceptance

- [ ] Confirm strict Bird list HTTP body `{ location }`, existing endpoint/tab query and map-only trait filters. No bbox/radius/Mushroom/Plant fields should leak into the list body.
- [ ] Fail page two, retry and verify page two is resent with page one retained. A duplicate-only/non-advancing page must stop reads while preserving backend totals.
- [ ] Revalidate page one after TTL while an older page two would still be fresh: never mix snapshots. Check fresh tab/back re-entry reuse, original cache ages, forced Refresh and account isolation.
- [ ] Apply map filters during a tab debounce; the delayed tab must not restore old map filters. Change location in filtered Results; the first new read must be page one and must not merge previous-location cards.
- [ ] Tap stars in duplicate/recycled cards, rotate access tokens and log out during pending work. One mutation per account/species, shared rollback, successful token-refresh reconciliation and no old-session publication are required.
- [ ] Verify compact/expanded search draft preservation, no hidden input reads, no late label overwrite, permission/settings recovery, native unavailable fallback and minimize controls in both themes.
- [ ] Test dense selection for correct BirdLife membership/source stability and visible photos on slow networks. Capture release-device HTTP timings, first visible map/cards/photo, frame times and peak memory on iOS/Android.

Owner unassigned. Source/mocked regressions are separate from device/backend acceptance; see [the audit](../audits/explore-optimization-2026-11-27.md) and CHANGELOG for actual executed checks.

## 2026-11-27 — Camera review and Ask AI full-check follow-up

The camera layout unit fixtures provide ThemeContext with actual light/dark tokens; the banner/slot stacking and gesture-inset CTA checks now execute in both modes. Ask AI photo fallback tests exercise the actual normalized Bird identification result, nested summary, scientific-only label and no-match response. Camera runtime layout, AI routing and request contracts were not changed.

Executed: full Jest **106 suites / 909 tests passed**, standard `tsc --noEmit --pretty false` passed, and the new helper/camera/formatter regression files linted with zero errors or warnings using the installed React Native ESLint config. Native/device acceptance is separate: at inspection ADB listed no Android devices and no iOS simulator was booted. Reconnect/select a target before physical UI/performance checks; owner unassigned.

### 2026-11-26 — main / Top 5 merge validation

Integration source: `origin/main` `c3f500e`. Focused Jest: 38 suites, 192 tests passed. Babel syntax checks passed for changed JS/TS. Resolved dark-mode / responsive layout overlaps while retaining the photo Top 5 flow, scrollable sound/permission surfaces, scalable action labels, and complete common names. Updated test providers for the new theme/safe-area/icon dependencies. Firebase media URL normalization now preserves uploaded-photo provenance, so captures retain their sharp foreground and blurred backdrop. TypeScript check still reports two existing AskAIScreen MushroomIdentification field errors (commonName and summary).

Pending device QA: light/dark Top 5 result navigation, portrait/landscape user photos and reference slides, capture/crop/add-another flow, sound entry/crop controls where supported, and collection add/reopen. Native builds not run.

## Wishlist feedback — 1 December 2026

Wishlist add/remove actions use toast feedback without confirmation popups. Success copy is `Bird added to Wishlist` / `Bird removed from Wishlist`. This supersedes earlier wishlist-popup acceptance steps; historical device observations retain their original scope. See [implementation, validation and pending QA](../wishlist-toasts-2026-12-01.md). Focused Jest: 21 tests passed; native/device acceptance remains open.


## Crop and Top 5 validation — 1 December 2026

Automated results are recorded in CHANGELOG.md. Tests use mocked APIs and native modules. Native builds, visual acceptance and release-build FPS profiling have not run.

Open acceptance on Android/iOS, light/dark and large fonts: repeatedly scroll up/down for 60 seconds with many reference images; verify no blank cards and manual paging/details navigation; tap card whitespace/name/image/details and check the matching result; tap wishlist without navigation, then remove and verify toast-only feedback and correct state on failure/rapid taps. Resize/translate/pinch the crop selection, verify solid navigation backgrounds throughout transition and compare exported pixels. Submit a no-match report and verify the success toast and responsive button. Owner unassigned.


## 2026-12-01 — Sound/library/wizard/navigation validation

Executed on the local patch: full Jest `./node_modules/.bin/jest --runInBand --watchman=false` **133 suites / 1,035 tests passed**; standard `tsc --noEmit --pretty false` passed; changed TS/TSX ESLint **0 errors / 163 warnings**; Prettier applied to changed TS/TSX; `git diff --check` and handover link/blank-template checker passed. The original full run found eight failures in two existing Explore wishlist fixtures (missing Toast context/callable auth store); those mocks were corrected and the full suite then passed. Tests use mocked native modules and APIs.

New regressions cover re-record/auto-finalize, cancellation while native startup or WAV finalization is pending, focus/blur Back subscriptions, navigation carrying the current recording, list-scroll carousel pause/resume, persistent isolated gallery mutation/failure behavior and future-date blocking. Existing sound, permissions, API, collections, onboarding, billing, catalogue, Explore and account suites were included in the full run.

Device inventory: Android ADB discovered one phone; `agent-device apps` showed no installed Birdzy package. No iOS simulator was booted. A prior dev-release APK exists locally but was not installed or treated as verification of this patch. No native build, screenshot comparison, physical audio export, live backend write test or measured FPS was run. The remaining acceptance sequence is in [sound-recording-device-qa](../sound-recording-device-qa.md#2026-12-01--functional-regression-acceptance-open); owner unassigned.

Language onboarding is excluded at the user's request. Backend-only gaps (ownerless audio references, per-file rename metadata, audio-only unknown-save support and the existing wishlist enum issue) remain explicitly open in KNOWN_GAPS.md.


## 2026-12-01 — Broad follow-up audit validation

Audit scope: performance risks, navigation, Explore, identification, recordings, catalogue/account changes, AI chat, feed/comments, Home prewarming, and purchase-restore ownership. Production source was not changed by the audit. See the [prioritized findings and source references](../audits/performance-functional-audit-2026-12-01.json).

Executed separately:

- Whole regression suite: **133 suites / 1,035 tests passed** (`jest --runInBand --watchman=false`).
- Standard TypeScript: passed (`tsc --noEmit --pretty false`).
- Whole `src` lint: **1 error / 987 warnings**. The error is unused `Images` at `src/features/feed/screens/CreatePostScreen.tsx:60`; it is outside the previous changed-file lint scope. Warnings are not all functional bugs and need source-specific triage.
- Temporary diagnostics: **7 scenarios reproduced defective outcomes**, covering Explore's missing sound route, wishlist cross-operation rollback, two post-reset writes, simultaneous sound-array deletions, skipped-location payload and pending microphone startup after background. These are evidence of open bugs, not seven fixed regressions. The temporary test suite was removed after capture; the regular suite count above excludes it.
- Actual React Navigation StackRouter check with the source's Explore route names: BirdSounds navigation returned null.

No new device/native/store/backend acceptance was performed. Performance observations are source-level bounds/retention risks, not measured frame drops or startup delays. Next measurements: cold Home usable time; Explore filter-to-card p50/p95 plus request counts/bytes; identification crop/upload/server/render phase timings; release frame times on long result/feed scrolling; heap/listener retention after 20 browse/back cycles and logout. Use fixed datasets and the same release build/device before and after each optimization. Do not infer an APK-size issue from repository asset size or propose blanket memoization from code shape alone.

## 2026-12-01 — Audit follow-up source fixes validation

Closed in source (A03–A06, A08–A09): Explore BirdSounds registration; background cancel of pending mic startup; real no-match report submit; retryable sound network/server errors; wizard location without invented `0,0`; wizard edit Back cancel without re-analyze. Still open: A01–A02, A07, A10–A18 (see KNOWN_GAPS).

Focused Jest run for this follow-up: classifier, wizard location payload, recording background cancel, Explore BirdSounds registration and no-match feedback. Device/native/live report/API acceptance not run; owner unassigned.

## Wishlist confirmation checks — 3 December 2026

Focused Jest: 6 suites / 34 tests passed for confirmation/Cancel, duplicate and failed requests, closing, stale-callback handling, toast copy and the applicable Top 5/explore/match-hook regressions. Targeted ESLint: no errors / 23 warnings in the checked files. Changed TS/TSX syntax and confirmation relative-import checks passed. Native builds, live API calls and iOS/Android visual acceptance were not run.

Open device QA (owner unassigned): Catalogue/Search, Wishlist/collections, Details and Explore where available show the existing confirmation design on a filled-star tap. Verify no request/state/toast before confirmation; Cancel/Close/Back do nothing; Remove runs once, closes and shows result feedback; errors preserve saved state. Check light/dark, rapid taps and modal presentation after closing menus. Top 5 must add/remove on first tap with a toast and no confirmation. Other match lists and details opened from Top 5 require confirmation. Existing collection deletion and explicit Undo remain separate.

## Wishlist popup presentation regression — 3 December 2026

Focused Jest: 4 suites / 27 tests passed, including restored popup copy, light/dark top-right X positioning and cancellation, confirmation guards and applicable menu/Top 5/deferred-opening regressions. Targeted ESLint passed with no errors; warnings remain in existing/restored screen code. Changed TS/TSX syntax and popup relative-import checks passed. Device screenshots, native builds and live API checks were not run.

Open visual acceptance (owner unassigned): on catalogue details, add then open the meatball and verify Remove from Wishlist; verify one wishlist row, prior question/button wording, intended translucent dim and a visible top-right X in light/dark. X, Cancel and Android Back must preserve the star and send no API request; Confirm closes and uses existing result feedback. Check iOS menu-to-popup handoff for an orphaned/doubled backdrop. Check Wishlist-context entry and the Top 5 immediate/toast exception.

## 2026-12-04 — report acknowledgement and synchronized Top 5 photos

Implemented: Report No Matches closes its form and shows “Sending your report…” immediately. Success is shown by toast only after the existing API accepts the report; failure uses a toast and enables retry. Duplicate sends are blocked while pending and after success. Backend latency itself is unchanged.

Top 5 photo cards share one four-second screen clock. All expected cards, including the fifth, must have their current and next photos decoded before any advance. Photos remain mounted during native horizontal slides; decoded loop copies avoid swapping the displayed image source. At most four photos per card are decoded at once. Vertical scrolling pauses the shared clock and resumes it afterwards; a manual horizontal swipe stops only that card. Background, navigation blur and reduced motion suppress autoplay.

Validation: Five focused Jest suites passed (26 tests), including existing match card and flow integration.. Regression tests cover a slow fifth image, shared timing, loop rebasing, photo loading failures, pause/resume, immediate slow-request acknowledgement, duplicate prevention, failed requests and retries. Native device scrolling/FPS, visual blinking, real backend delivery and release builds were not verified. QA acceptance remains open; owner unassigned. Repeat continuous up/down scrolling through at least three image loops, including unequal gallery sizes and slow network, and verify fifth-card synchronization and toast-only reporting.

2026-12-04 validation follow-up: Handover checker passed (14 pages, 352 links); TypeScript and shared-code ESLint passed. Changes remain on main; unrelated sound/Explore work was preserved.

## 2026-12-04 — Explore ten-issue acceptance

- Location: last-known/recent success, unavailable/timeout, permission denial and no Play Services; retain a usable place and inline retry/search/settings. Test late GPS, refinement and permission completion after typing, manual selection, blur and account change.
- Payloads: list body must contain location only on both tabs and pagination, even with map traits applied; no Mushroom v2/radius/bbox list migration. Validate deployed map trait matching separately.
- Cache: complete tab round trip and reversed coordinate property order must not refetch fresh data. Repeat after TTL, Refresh, wishlist invalidation and account change to require correct revalidation.
- Wishlist: one specimen preflight and one successful add mutation, preserving other birds, identified rows, existing toast/removal confirmation and conflict/specimen fallback behavior.
- Results: search common/scientific name, zero results and clear. Expanded map **View all** → `ExploreArea` grid of the selection; lone/focused pin shows the floating single-bird card.
- Map: dense labels in both themes and compact/expanded views; no forced label overlap. Existing lone-point radius is 10 dp, so Mushroom's vanishing-circle scale path is not applicable. Measure HTTP/map-ready/frame/heap time before claiming any wide-map speedup.
- Modal/search: fail a location request with filters open, navigate while options load, type Seattle immediately after timeout, blur/refocus and expand/collapse mid-query. No blocked screen, overwritten characters or stale-place selection.
- Back: focused Results closes its sheet first and pops one level next; blurred screens release shared back ownership. Expanded-map minimize and native-unavailable fallback remain functional.
- Retention: choose a manual city, leave and reenter without GPS; logout/session invalidation must remove it, including while mounted.

Actual automated validation is recorded in CHANGELOG. No Android device was attached during this audit. Live API, native builds, non-Play-Services/iOS behavior, the original typing incident and wide-map performance remain open, owner unassigned.

## 2026-12-07 — Explore V1 acceptance still open

Verify both Home/Catalogue entries; custom location and loading; tap/tap-again/new-cluster selection; pan/zoom/split without grid changes; tab changes retaining the geographical area; new location clearing selection; clustering through 16/max zoom 18 and orange highlights in both themes. Check partial seasonal data and coincident points without assuming unique-species cluster numbers. Plant radius/filter decisions are app-specific. No apps were launched or native builds performed. Scoped checks are recorded in CHANGELOG; live/device/performance owner remains unassigned.

## 8 December identification regression acceptance

Physical-device checks still required: open details repeatedly from all Top 5 cards with large captures; confirm one navigation per tap and no native crash; toggle sounds without opening details or moving scroll position; confirm the full Possible Matches list; verify both themes, crop discarded-area darkness, handle geometry and continuous playhead; deny microphone twice, reopen and use Settings, then grant and return; exercise Unknown preview and all method choices; exhaust each free mode independently and verify Premium bypass. Test Remote Config limits and unchanged 9/18/27 presets in both environments after an approved deployment. Pro gating after Family is retained in source and requires device acceptance. No native build/device or visual comparison was run for this change.

Automated validation for this update: 12 focused Jest suites / 75 tests passed; changed-source ESLint completed with no errors (warnings remain). Handover link/example validation and `git diff --check` passed. Final TypeScript result is recorded in CHANGELOG.

## iOS cropper parity — 9 December 2026

Automated: crop host, geometry and request suites passed (25 tests). Check covers full-width sizing after measured stage layout and positive in-bounds native export coordinates. Targeted component ESLint completed with no errors (existing inline-style warnings).

Device acceptance remains open: compare camera and gallery crop entry with Plantzy on a small iPhone, notched iPhone and landscape; use portrait and landscape photos; verify safe areas, pinch/pan, corner resize, Confirm, Retake and dismissal. Repeat Feed camera entry where available and smoke-check Android. No native build or device result is claimed.


## 15 December 2026 — merged integration audit

See [the integration audit](../audits/integration-audit-2026-12-15.md) for branch selection, backup stashes, reproducible checks and unresolved acceptance. Automated regression coverage now includes catalogue reset/out-of-order reads, independent wishlist rollback/duplicate requests, ordered AI allowance checks, and invalid/missing-destination version prompts. Native, store, live backend and physical-device acceptance remain open.

## Single-image identify — 17 December 2026

Device check (owner unassigned): capture or gallery → crop → review must show one photo and Identify Bird only (no Add Another Photo, no empty second slot). No closer-photo tip after crop or on return to camera. Identify must send a single image. Removing the photo returns to camera; a second crop (e.g. back then recapture) replaces the first. Automated: `__tests__/camera/captureReview.test.ts`, `captureDesigns.test.tsx`, `captureMultiSubmit.test.ts`.

## 19 December 2026 PRD regression checklist

Automated source checks are in the changelog. Device acceptance remains open: verify opens 1/2/7 popup order and granted/blocked permission paths; 5/6 Ask AI boundary and midnight reset; stop disabled under 10s and automatic at 60s; 10/15/25 selection playback and actual uploaded duration; sound save under Identified; Identified cannot be unchecked; 49 existing entries plus two destinations triggers upgrade; partial multi-save failure is reported; sticky dismissal survives Home reload; selected map cluster is orange in both themes; all configured platform store links appear in feed shares; Switch Plan is absent. Test native image attachments only after the integration recorded in [coverage](../prd-coverage-2026-12-19.md) exists.

## 19 December 2026 app-side follow-up acceptance

Automated checks cover attachment preparation/failure/cancel, grouped likes/read state, collection partial-save retry and comment mutation ownership/payloads. Native/device acceptance remains open. Verify two attached images with app links, cancelled share without error, grouped likes opening the correct post and clearing the group badge, failure after the first collection write followed by retry without a duplicate, edit draft preservation on permission/network failure, reply-delete counters and comment-report admin target visibility. Native builds were stopped on user instruction; do not run further builds for this task.

## Firebase Feed validation — 19 December 2026

Full app Jest: **169 suites / 1,223 tests passed**. Firebase handler tests: **10 passed**. Actual demo-project Firestore emulator: **4 passed**, including report anti-forgery, readable comments/replies, denied raw client writes, and real Admin create/edit/delete transactions/counters. The first simultaneous whole-app run hit two unrelated 5-second rendering timeouts; the rerun after that contention passed without timeout/configuration changes. No builds, deployment, production writes or live-session acceptance were performed.

After configuration/deployment, verify real `/auth/me` accepts the session for the intended Firebase environment, legacy comment ownership, other-user denial, notifications, offline retry and old-client rollout compatibility. See [Firebase rollout](../../functions/README.md).

## Remaining PRD client corrections — 19 December 2026

Automated: full Jest **170 suites / 1,227 tests passed**; TypeScript passed; changed-source ESLint **0 errors / 217 warnings**. Device acceptance remains open: 5-star Rate Us stops future prompts; 1–4 stars keep the schedule until feedback is submitted; Calls & Songs preview shows a call and a song; Explore Not Now lands on the map without results; Settings Manage Subscription opens plans/status; Ask AI first visit shows text then image tips; unknown library Notes persist after reload; feed cards show two images; Home inline banner returns after leaving and reopening Home.
