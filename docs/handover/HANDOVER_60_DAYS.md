# Birdzy — 60-day ownership handover

Reviewed: 2026-11-02. Evidence: current local source and existing repository documentation. Device, store and backend behavior needs the acceptance checks below.

Planning starts **2 November 2026**. Sixty calendar days later is **1 January 2027**; confirm the actual last working day and holidays with the team. The phases below are a working sequence, not calendar appointments or claims of completed acceptance.

## Ownership record — complete with real people

- Outgoing mobile maintainer: to confirm.
- Incoming primary mobile owner: to confirm.
- Backup mobile owner: to confirm.
- Product/priority decision owner: to confirm.
- Backend/API owner and incident contact: to confirm.
- QA/device acceptance owner: to confirm.
- Release/signing/store owner: to confirm.
- Firebase/notification/configuration owner: to confirm.
- Billing/provider account owner: to confirm.
- Design/content/support owner: to confirm.

Record team-managed contact details and actual access grants here or link the approved internal access register. Repository read access alone does not transfer operational ownership.

## Days 1–10: inventory, access and first run

- [ ] Agree on primary/backup owners and the actual handover deadline.
- [ ] Review product and flows together; identify what is shipped versus flagged/planned.
- [ ] Capture the exact release branch/commit and disposition of local work.
- [ ] Give the incoming owner repository, API/docs, Firebase, design, stores, CI, signing and provider access as needed.
- [ ] Obtain development environment values through approved storage.
- [ ] Install from a clean checkout and run a development build independently.
- **Exit evidence:** clean-checkout commands, environment/native target, working app, open access blockers and their owners.

## Days 11–20: explain and demonstrate the product

- [ ] Walk through every flow in [FLOWS.md](FLOWS.md), including errors, permissions and entitlement boundaries.
- [ ] Trace one identification request, one save/edit and one purchase/restore through the source.
- [ ] Review analytics, remote configuration, notifications and support paths.
- [ ] Record app-specific caveats from [KNOWN_GAPS.md](KNOWN_GAPS.md).
- **Exit evidence:** walkthrough recording/notes, questions answered, updated flow docs and agreed priorities.

## Days 21–30: transfer development and debugging

- [ ] Incoming owner reproduces and fixes a small real issue with review from the outgoing maintainer.
- [ ] Incoming owner updates the affected docs and changelog in the same change.
- [ ] Run targeted checks and a device recovery path; explain why each check is relevant.
- [ ] Practice diagnosis of a permission issue, API failure and stale/pending purchase state.
- **Exit evidence:** reviewed change, regression evidence and an independent explanation of the fix.

## Days 31–40: shadow a release and recovery

- [ ] Confirm signing, sandbox testers, store products, release commands and artifact access.
- [ ] Prepare a release candidate or controlled internal build with the incoming owner operating the workflow.
- [ ] Exercise interruption/restore and app-specific native/provider flows.
- [ ] Demonstrate where to inspect crash/errors and pause a rollout; document actual rollback constraints.
- **Exit evidence:** signed/internal artifact or documented blocker, run links, QA results and recovery runbook.

## Days 41–50: incoming owner leads

- [ ] Incoming owner handles a real feature/fix and documentation update with minimal prompting.
- [ ] Backup owner completes the clean-checkout setup and one debugging exercise.
- [ ] Reconcile API/provider, product and docs differences; close or assign every known gap.
- [ ] Confirm pending backend/store/vendor actions have reachable owners.
- **Exit evidence:** independent change/release rehearsal, backup coverage and a prioritized remaining backlog.

## Days 51–60: final acceptance and continuity

- [ ] Review product, developer, environment, API, release and operational docs one final time.
- [ ] Verify incoming/backup ownership of credentials, signing, stores, CI, dashboards, design and support access.
- [ ] Record remaining issues with owner, priority, next step and target date.
- [ ] Confirm which exact release/build/commit is now owned by the incoming maintainer.
- [ ] Have product, engineering and release owners acknowledge the handover record.
- [ ] Transfer/remove personal access according to the team’s offboarding process after ownership/recovery access is verified.
- **Exit evidence:** named acceptance, release/build identifier, access register link, remaining backlog and escalation contacts.

## Access and knowledge-transfer checklist

- [ ] Git repository, protected branches, review process and issue tracker.
- [ ] Figma/design files, bundled assets, content owners and copy/translation source.
- [ ] Dev/prod API contracts, backend owner, test accounts and service status/debugging access.
- [ ] Firebase projects, native app registration, Firestore/Storage, messaging, Crashlytics, analytics and Remote Config.
- [ ] Google/Apple sign-in configuration and allowed app/signing identities.
- [ ] App Store Connect / Play Console, sandbox testers, subscription/consumable products and server notifications.
- [ ] Android keystore/upload key and iOS certificates/profiles, with recovery and renewal responsibility.
- [ ] CI/build runner, required secret names, artifact storage, previous good build and release monitoring.
- [ ] Maps/geocoding, attribution, external media, feedback and any app-specific services.
- [ ] QA devices, platform accounts, hardware/tool-specific testing and support escalation.

## Acceptance evidence log

For each phase append: date, operator, app/branch/commit, environment/build, action performed, evidence link, result, blocker and follow-up owner. Do not check boxes based only on the creation of these documents.

## Explore-specific transfer

- [ ] Mapbox account/token restrictions and billing owner, geocoding provider access, map API contract and species/observation ID mapping.
- [ ] Actual device evidence for map loading/retry, selection, expansion, location denial and explicit place search.

- [ ] 2026-11-04: Incoming mobile owner (unassigned) to verify the rebuilt iOS/Android Mapbox module, interactive Explore and missing-module fallback; device acceptance remains open.

- [ ] 2026-11-04: API/mobile owner (unassigned) to confirm successful authenticated POST map GeoJSON response on the Bird deployment after the GET 404 correction.

- [ ] 2026-11-04: Mobile owner (unassigned) to verify Explore city search/selection with keyboard open, clear/retype and expanded map on both platforms. Provider HTTP acceptance passed; device interaction remains open.

- [ ] 2026-11-04 audit: Assign mobile/backend/QA owners and verify account-isolated notifications, actual Firestore refresh, specimen list clearing, discount-to-plans navigation, and rebuilt native maps on both platforms. Mock/service checks are recorded in CHANGELOG; device/store acceptance remains open.

- [ ] 2026-11-04: User will run native builds. Audit build was stopped at user request; record resulting build links, map/device checks and release acceptance here.

- [ ] 2026-11-04: eMudhra patch acceptance — assign mobile/release and QA owners; verify patched iOS Firestore dependencies, production archive, Firebase device flows, TestFlight, published version and user update adoption. Builds are user-run; release/device acceptance remains open. See [remediation guide](../firebase-emudhra.md).

## Remote push acceptance — 2026-11-09

- [ ] Owner unassigned. Verify Android foreground, background and Recents-exit delivery and taps, plus signed iOS Debug and TestFlight/APNs delivery and taps. See [the device QA notes](../../docs/handover/QA_AND_OPERATIONS.md#remote-push-in-background-and-after-app-exit). Builds and physical-device checks are open.


## Duplicate-call lifecycle acceptance — 11 November 2026

- [x] Implemented source guards and automated lifecycle regressions for the audited request/listener/mutation paths.
- [ ] Owner unassigned. Complete the duplicate-call device/backend/sandbox checklist in QA_AND_OPERATIONS.md, attach build/device/network-trace evidence and profile list renders on both platforms.
- [ ] Owner unassigned. Resolve the remaining project-wide test/compiler baseline issues recorded in CHANGELOG.md before release acceptance.

## Explore entry UI acceptance — 11 November 2026

- [x] Source: shared `useExploreEntry`, Home/Catalogue banners, equal Spotted Now / Year-round tabs, empty-state wording/style, Android first-ask copy.
- [ ] Owner unassigned. Complete the Explore entry and permission UI checklist in QA_AND_OPERATIONS.md on physical devices (Android + iOS).


## Responsive audit distribution — 12 November 2026

- [x] [Birdzy audit](../audits/responsiveness-2026-11-11/05-birdzy-responsive-audit.md) is available in this app’s docs; source links checked.
- [ ] Named Design/Development/QA owners and runtime acceptance remain unassigned/open. Report distribution does not verify fixes or device behavior.


## Responsive implementation batch 1 — 12 November 2026

- [x] Started fixes on the existing `feat/responsiveness` branch: shared action text, sound rows, camera permission scrolling, active carousel resize alignment and screen backgrounds.
- [x] Automated focused regression: 8 suites / 25 tests passed; TypeScript passed; scoped lint has 0 errors / 20 warnings.
- [ ] Owner unassigned: complete [batch-1 device acceptance](QA_AND_OPERATIONS.md#responsiveness-implementation-batch-1--12-november-2026), including native text growth, keyboard/chrome interaction and large-window resizing. No native build or device test run for this batch.
- [ ] Design/Development/QA owners unassigned: remaining audit issues and full per-platform sign-off stay open. No Figma or provider-access status changed.


## Full responsiveness pass — 12 November 2026

- [x] Source implementation covers all nine prioritized Birdzy findings, including semantic text, purchase/legal, permissions, sound states, active/legacy carousels, adaptive grids, sheets/popups/backgrounds and intrinsic tab height.
- [x] New automated responsive regressions and full Jest run completed; 822 tests passed, two unrelated API payload failures reproduced on clean HEAD. TypeScript passed; scoped lint has no errors.
- [ ] Requester will perform [simulator/device acceptance](QA_AND_OPERATIONS.md#responsive-device-handoff--12-november-2026); agent checks skipped at explicit requester direction. Actual device/build/setting evidence and named QA owner remain unrecorded.
- [ ] Design and release acceptance remain open. Source completion is not a claim of full visual/device verification.
- [ ] Existing step-by-step API payload/test disagreement remains open outside this responsive change; API/release owner unassigned.


## 2026-11-13 — Birdzy identification Figma implementation

Implemented supplied light/dark photo Top 5 cards/location presentation and unbadged-capture/Reference detail-photo designs. Added View Details/new cards to sound and step-by-step Possible Matches while retaining their existing not-found/report/add-manually/edit-answer and audio playback/save/note flows and full result lists. Photo summaries persist locally (20 entries, bounded public names/counts) and integrate with existing App Logs exports/clear. Catalogue-return alternate cards, endpoints, dependencies, environment and quota policy are unchanged.

See [implementation, design references and validation](../identification-figma-2026-11-13.md), [flows](FLOWS.md) and [QA](QA_AND_OPERATIONS.md). Work remains local on `codex/birdzy-identification-figma`, based on responsiveness commit `93f7f5a`. Simulator/device checks were intentionally skipped. QA/release owners, live-backend and signed-build acceptance remain unassigned/open. Actual automated results are appended on completion.

Automated validation (2026-11-13): focused Jest passed 8 suites / 51 tests, including mounted sound/wizard screens and their preserved not-found sections; changed-file lint passed with 0 errors (81 warnings); native Babel/SVG transforms passed for 9 source modules / 8 assets. Handover checker passed 14 pages / 312 links and blank templates; whitespace checks passed.

Final validation (2026-11-13): `tsc --noEmit --pretty false` passed on the final implementation; the unchanged responsiveness baseline also passed. Production iOS JavaScript bundle passed and copied 292 assets. This verifies JavaScript packaging, not a signed native build or device rendering.

## Top 5 database image autoplay — 24 November 2026

- [x] Added database-image carousels and automated timer/interaction/failure/lifecycle regressions.
- [ ] Owner unassigned: accept live payloads and iOS/Android gesture/visual behavior using QA_AND_OPERATIONS.md.


## Birdzy capture — 24 November 2026

Implemented Mushroom-style crop and two-photo flow with an icon-free Birdzy tip. Automated regressions and Android module compilation passed. Owner unassigned: accept light/dark UI, first-time tip across restart/account changes, exported pixels/EXIF and live two-photo identification on iOS and Android. See [capture guide](../capture-2026-11-24.md).


## 2026-11-25 — Mushroom correction port

Implemented the applicable crop, review/report/menu and saved-photo fixes from 902ec0b on the Top 5 branch; 8 suites / 49 tests passed. Owner unassigned: device/backend/native/release acceptance remains open in [the port guide](../top5-crop-port-2026-11-25.md).

- 2026-11-26: Birdzy local carousel backdrop fix implemented; focused Jest 7 tests in 2 suites passed. iOS/Android visual acceptance and reviewer ownership remain open/unassigned. See [carousel behavior and QA](../top5-crop-port-2026-11-25.md#2026-11-26--user-photo-carousel-backdrop). Commit and push authorized on 2026-11-26.

## Dark asset acceptance — 18 November 2026

- [x] Re-audited bundled raster artwork, removed identified mushroom/obsolete resources and replaced dark routes with audited supplied dark assets. Added a repeatable asset-reference guard. See [development guidance](DEVELOPMENT.md#dark-asset-selection--18-november-2026).
- [x] Replaced inherited quiz photographs with a generic bird mascot and stopped legacy remote mushroom images overriding the bundled artwork. Existing archetype IDs remain unchanged.
- [ ] Owner unassigned: accept phone/tablet light/dark renders and contrast/cropping on iOS and Android before enabling the master gate.
- [ ] Owner unassigned: supply distinct bird archetype artwork and define a bird-specific remote quiz-image contract.


## Supplied dark artwork acceptance — 20 November 2026

- [x] Connected dark artwork through dark-only routes under `src/assets/dark/supplied/`; removed duplicate dark onboarding and Home illustrations. Root `Dark Mode/` design dump removed; supplied-path and light-route guards remain.
- [ ] Owner unassigned: accept iOS/Android phone/tablet dark artwork, onboarding copy/CTA placement, and Light → Dark → Light regression checks in QA_AND_OPERATIONS.md. Native builds/device walkthroughs remain unverified; no access or ownership change is claimed.

- [x] 20 November 2026: checked Figma selected/unselected pagination nodes and implemented dark teal CTA/dot tokens; source assertions confirm light CTA/dot tokens remain unchanged.
- [ ] Owner unassigned: verify dark pagination animation and teal primary CTA on iOS/Android phones/tablets and complete the Light regression check.


## Dark Home Figma acceptance — 20 November 2026

- [x] Implemented dark Home surface overrides, corresponding composite artwork, native discount/countdown/header promotion styling and Explore map asset from the supplied Figma nodes. Kept Light routes and root artwork folder.
- [ ] Owner unassigned: accept Home promotion geometry/contrast, live timers, dismiss/subscription actions and premium/expired-offer states on iOS/Android phones/tablets, including Light regression checks. No native-build/device acceptance or access grant is claimed.


## Shared dark CTA / Catalogue / details acceptance — 20 November 2026

- [x] Implemented referenced CTA, Catalogue/search/sound and details dark styles; reused premium card and preserved API/navigation/playback handlers. Source assertions confirmed the complete Light theme and Light semantic/detail/card tokens are unchanged.
- [ ] Owner unassigned: accept all shared dark-token consumers, Bird of the Day actions, real Catalogue play/stop/search and premium Details on iOS/Android phones/tablets; check Light regression and disabled/loading states. Native builds and device walkthrough remain unverified.
- [ ] Owner unassigned: resolve the existing SettingsAccountDialog image-pipeline audit finding before claiming the combined image-pipeline check passes.


## Dark background / tab / feed flow acceptance — 20 November 2026

- [x] Audited shared and explicit plain dark surface routes; set `#091B21`, retained artwork and Light mappings, corrected dark bottom navigation geometry/Identify art, feed accents and Ask AI background visibility. Community Rules uses the shared dark surface throughout its native content.
- [ ] Owner unassigned: accept iOS/Android phone/tablet plain-background consistency, bottom navigation safe areas/chooser/reset, Ask AI send/upload, feed create/details and community rules scroll/agree/close, plus Light regressions. Native builds/device walkthrough not performed.


## Post details / Settings sheet gallery acceptance — 20 November 2026

- [x] Added a Settings-accessible sheet gallery, exhaustive registered/limit mappings, standalone variants and preview context guards for collection, location and permission effects. Implemented referenced dark post-details geometry and comment/reply Reply/Copy actions.
- [ ] Owner unassigned: open every preview in Light/Dark on iOS/Android phone/tablet and confirm all actions are local; verify closing, keyboard and plan-price-unavailable states. Complete real comment/reply/copy/like/share and Light regression checks. Native builds/device checks not performed.


## Inactive offer / name-sound acceptance — 20 November 2026

- [x] Implemented dark full-price Home banner selection with live full-price plan data and dark name-sound alignment/contrast; retained Light branches and existing playback/subscription handlers.
- [ ] Owner unassigned: accept active/off/zero/disabled timer states, live localized/missing prices, full-price navigation and long-name sound layout/playback on iOS/Android phones/tablets. Native builds/device/store/audio checks not performed.


## Sound identification entry acceptance — 20 November 2026

- [x] Implemented dark first-screen artwork/layout from Figma 9380:170994 and retained Light/recording/crop branches. Source dimensions and short-screen spacing checked; recording timer/minimum-duration regression suites passed.
- [ ] Owner unassigned: accept phone/tablet Light/Dark rendering, short-screen/rotation spacing, location and real microphone permission/recording transitions on iOS/Android. Native builds/device tests remain open.


## Recorded-sound crop acceptance — 20 November 2026

- [x] Implemented dark crop design 9380:171133 for both crop entry points, full-recording default and chip reset, red frame/grips and tap-to-preview. Preserved Light defaults/controls and existing trim/identify services.
- [ ] Owner unassigned: verify tap-versus-drag gestures, crop bounds, real preview/identify audio, short/tablet layouts and screen-reader actions on iOS/Android physical devices; complete Light regressions. Native builds/device renders remain unverified.

- [x] 20 November 2026: matched the dark crop location view to the explicit light-card Figma reference, with dark text and blue underlined location.
- [ ] Owner unassigned: accept location-off/known/long-place states, edit/permission actions and Light regression on iOS/Android crop screens.

### 2026-11-27 — Explore optimization ownership/acceptance

- [x] Audited Bird Explore independently of Mushroom/Plant product flows, starting at `9850d3c`; preserved location-only API, map-only filters, BirdLife identifiers and Results resolution. Source fixes and targeted async/cache/card/native-map regressions added in an isolated branch/worktree.
- [ ] Owner unassigned: verify live backend count/pagination/season coverage and perform iOS/Android compact/expanded visual, permission, wishlist and release-performance acceptance. No native build/device/FPS/heap result was established by this change.
- [ ] Owner unassigned: decide CDN thumbnail/cache policy and any future persistent-map architecture using real measurements. Environment/provider changes were not inferred from Plantzy.

- [x] Scoped verification: 20 suites / 101 tests passed; explicit RN lint 0 errors / 20 warnings; handover links passed. Full-suite failures were compared with the untouched `9850d3c` checkout: the same two camera ThemeProvider failures exist on both, with no newly failing suite.
- [x] Follow-up: resolved the camera fixture and AskAIScreen type errors; full Jest 106 suites / 909 tests and standard TypeScript passed. Native/backend/release performance acceptance for Explore remains open; owner unassigned.


### 2026-11-27 — Full-check follow-up and device availability

- [x] Fixed themed camera-review fixture coverage (both modes) and normalized Ask AI photo reply fields; full suite 106/106 and 909/909 tests passed, with standard TypeScript passing.
- [ ] Owner unassigned: physical-device acceptance requires a connected phone or agreed simulator target; no Android device is currently connected and no iOS simulator was booted at inspection. Release FPS/heap and live API acceptance remain open.

- 2026-11-26: latest `origin/main` (`c3f500e`) integrated into Top 5; 38 focused Jest suites / 192 tests pass. Merge conflicts resolved while preserving Top 5 capture/carousel behavior. Device/build acceptance and named reviewer remain open/unassigned; see QA_AND_OPERATIONS.md for limits.

- 2026-12-01: Birdzy detail autoplay stops after first interaction, with no resume; crop Rotate hidden in light/dark. 23 focused Jest tests passed. iOS/Android visual acceptance and named reviewer remain open/unassigned. See [behavior/QA](../capture-2026-11-24.md#2026-12-01--detail-autoplay-stops-on-interaction-rotate-hidden). Commit and push authorized on 1 December 2026.

- 2026-12-01: Birdzy immediate wishlist actions and concise category toasts implemented; 21 focused Jest tests passed. Native/device/live-backend acceptance and named QA owner remain open/unassigned. See [wishlist feedback and acceptance](../wishlist-toasts-2026-12-01.md). Commit and push authorized; earlier crop/carousel work retained.


- 2026-12-01: Implemented step-by-step custom-location suggestion touch-bound fix and commit-before-blur ordering. Owner unassigned: verify first-tap selection with keyboard open on iOS/Android, including scrolling and light/dark appearance. Device validation not performed.

- 2026-12-01: Implemented 30-second sound maximum, stable auto-finalize timer, bounded PCM retention, and full-height inset red crop markers. Owner unassigned: accept real microphone stop/export, pause/resume, and graph alignment on both platforms after a native rebuild. Large-file loading checks deferred by request.
- 2026-12-02: Recording max restored to 60s with compulsory 9/18/27s crop (max identify clip 27s); Add bird manually removed; catalogue/details sound icons start muted with exclusive unmute. Owner unassigned: device mic + mute exclusivity acceptance.

- 2026-12-01: Added Top 5-style playback tracking to recorded-sound crop preview, including nonzero selection starts. Owner unassigned: accept real-device playback line position, stop/replay and crop changes in light/dark on iOS and Android.

## 1 December 2026 — Crop and Top 5 acceptance

Birdzy source changes implemented on `main`. Automated validation is tracked in CHANGELOG.md. Native crop/export, continuous-scroll/FPS, report-toast visibility and wishlist device acceptance remain open; owner unassigned. No release approval or access ownership is inferred.


## 2026-12-01 — Sound/library/wizard/navigation bug-fix acceptance

- [x] Implemented reported client fixes, excluding language onboarding at the user's request; see FLOWS.md and sound-recording-device-qa.md.
- [x] Reviewed Figma recording/detail references for copy and sample-recording placement. No new design assets were introduced.
- [ ] QA/release owner unassigned: install a current native build, then accept microphone/export, both library tabs, persistent mutations, Sample playback, Back/gesture recovery, calendar/location/Wishlist UI and release-scroll FPS in light/dark on Android/iOS.
- [ ] Backend owner unassigned: verify gallery derivation after removing a sound reference; resolve ownerless rows, per-file rename semantics and audio-only unknown-save contract. Earlier wishlist enum workaround still needs backend resolution.
- [ ] Product/mobile reviewer unassigned: review and commit this local patch; no store build/deploy/merge or release approval inferred.


## 2026-12-01 — Broad audit progress and corrective ownership

- [x] Completed source/diagnostic audit across Explore, identification/recordings, catalogue/account reset, navigation, AI and feed; logged 18 prioritized findings with source references in the audit dataset.
- [x] Captured seven defect-reproducing scenarios, unhandled Explore sound routing, full-suite/TypeScript results and the broader lint baseline. This establishes findings, not closure.
- [ ] Mobile owner unassigned: resolve P1 account/wishlist/microphone/navigation/report/error/chat issues; then verify recovery with offline, rapid actions, logout and background transitions.
- [ ] Backend owner unassigned: recording identity/atomic removal/audio-only save, report persistence, filtered species batch lookup and explicit AI conversation ownership.
- [ ] QA/performance owner unassigned: build/install current source and record phase latency, frame times, heap/listeners and store sandbox acceptance. Three performance risks remain unmeasured; no release sign-off inferred.

## 3 December 2026 — Wishlist confirmation scope

Source corrected and focused automated checks passed: only Top 5 skips confirmation; other Wishlist star removals require it. Birdzy device acceptance owner remains unassigned. iOS/Android confirmation presentation, Cancel/Back, error/duplicate-tap and Top 5 exception acceptance are open. No access or release sign-off is inferred.

## 3 December 2026 — Historical wishlist popup/menu restoration

Birdzy prior-popup/history comparison and focused regression checks completed. Native visual acceptance of backdrop, question copy, top-right close and catalogue meatball removal remains open; owner unassigned. No release/device sign-off is inferred.

## 2026-12-04 — report acknowledgement and synchronized Top 5 photos

Implemented: Report No Matches closes its form and shows “Sending your report…” immediately. Success is shown by toast only after the existing API accepts the report; failure uses a toast and enables retry. Duplicate sends are blocked while pending and after success. Backend latency itself is unchanged.

Top 5 photo cards share one four-second screen clock. All expected cards, including the fifth, must have their current and next photos decoded before any advance. Photos remain mounted during native horizontal slides; decoded loop copies avoid swapping the displayed image source. At most four photos per card are decoded at once. Vertical scrolling pauses the shared clock and resumes it afterwards; a manual horizontal swipe stops only that card. Background, navigation blur and reduced motion suppress autoplay.

Validation: Five focused Jest suites passed (26 tests), including existing match card and flow integration.. Regression tests cover a slow fifth image, shared timing, loop rebasing, photo loading failures, pause/resume, immediate slow-request acknowledgement, duplicate prevention, failed requests and retries. Native device scrolling/FPS, visual blinking, real backend delivery and release builds were not verified. QA acceptance remains open; owner unassigned. Repeat continuous up/down scrolling through at least three image loops, including unequal gallery sizes and slow network, and verify fifth-card synchronization and toast-only reporting.

2026-12-04 validation follow-up: Handover checker passed (14 pages, 352 links); TypeScript and shared-code ESLint passed. Changes remain on main; unrelated sound/Explore work was preserved.

### 2026-12-04 — Explore audit on main

- [x] Audited all ten Mushroom reports against Birdzy main rather than copying app-specific endpoint, radius, filters or View all behavior. Fixed GPS/retry ownership, interrupted typing, remembered places, redundant wishlist preflight, cache identity, label collisions and Results/sheet back ownership; added regression coverage.
- [ ] Owner unassigned: device/live-backend acceptance for both themes/presentations, provider/permission recovery, manual retention/session cleanup, deployed filters, original typing report and wide-map HTTP/render/FPS/heap timing. Native build and measured performance claims remain unverified.
- [ ] Owner unassigned: accept unrelated sound-identification/wishlist work already uncommitted in the main checkout separately; it is not included in this Explore fix commit or isolated validation.

### 2026-12-07 — Explore V1 handover

- [x] Frontend V1 selection, geography, tab datasets, clustering and app-specific entry/filter/radius changes implemented on `main`; scoped checks recorded in CHANGELOG.
- [ ] Owner unassigned: live tab/trait datasets, coincident-coordinate precision, both themes/presentations, native interactions and measured map performance. No build/app launch requested; device acceptance remains open.
- [ ] V2 directions, inline filtering redesign, multi-selection/custom clustering and detailed guidance remain deferred.

## 8 December identification acceptance

- Source implementation and automated regression work: completed locally; see CHANGELOG for actual check results.
- [ ] QA owner (unassigned): validate both themes on physical iOS/Android for Top 5 details crash, sound toggles, crop darkening/grips/playhead, two-denial Settings recovery, and Unknown → Try again → method → crop.
- [ ] Product/design owner (unassigned): finalize the deferred Possible Matches See more design. Crop presets stay 9/18/27 seconds.
- [ ] Firebase owner (unassigned): review/publish the new Remote Config parameters in each intended environment; no deployment performed.
- [ ] Backend owner (unassigned): confirm gallery specimen links represent collection membership and plan authoritative per-mode quotas; local ledgers do not enforce limits across reinstall/devices.

## iOS cropper parity acceptance — 9 December 2026

Implementation and focused automated crop regression checks completed. Incoming owner and physical-iPhone visual acceptance are unassigned/open; follow the iOS cropper parity checklist in QA_AND_OPERATIONS.md before a store release.

## Sound incident acceptance — 10 December 2026

- [x] Retrieved exact failing WAV from connected Android device, inspected PCM header/signal and exported WAV + report manually to Downloads/Birdzy.
- [ ] Backend owner (unassigned): reproduce 422 with supplied PCM16 WAV; verify required sample rate and empty embedding behavior.
- [ ] QA owner (unassigned): install updated source and verify automatic raw/upload export and scoped-storage fallback; verify malformed audio errors and supported conversion on physical devices.

## Signed card playback acceptance — 10 December 2026

- [x] Audited old local dev-release R8 output: native Nitro audio implementation and loader removed; matched generated JNI literal class lookup.
- [x] Source follow-up: cached `file://` playback, no remote fallback after a failed download, 12-second start deadline, and `@DoNotStrip`/`@Keep` plus a Java reference to the Nitro loader. The 9 December APK still lacks the player class.
- [ ] QA/release owner (unassigned): verify fresh minified build retains implementation/loader, test catalogue/search/explore/match card playback without Metro, and record APK/signing variant/device evidence. Production-keystore/store and iOS device acceptance remain open.

- 2026-12-10 signed-audio audit: user took over builds; fresh APK acceptance remains open. Temporary old-release test hit a separate geolocation null-listener startup crash; Android callback ownership patch added, native compilation pending. Original debug APK restoration is part of audit cleanup.

### 2026-12-15 iOS local recovery

- Xcode wrapper selection fixed; affected Birdzy index cache removed. Owner: unassigned.
- Open acceptance: free sufficient disk space and verify next iOS launch. Build was stopped at user request; no successful build/device acceptance claimed.

## OTA adoption ownership — 15 December 2026

- [ ] Assign provider/project/channel/runtime and cost owners for the [OTA plan](../OTA_UPDATES.md).
- [ ] Demonstrate eligible Android/iOS native baseline, staged publish, update identification, offline fallback and rollback.
- [ ] Record publisher/signing access and purchase/recording interruption safeguards.

All items remain open; no OTA implementation or device acceptance is claimed.


## 15 December 2026 — integration sync and Birdzy audit follow-up

- [x] Fetched configured remotes for all five nature apps, selected latest integration branches from remote history, and pulled with fast-forward-only updates. Plantzy/Shroomzy local Explore edits were reapplied without conflict; named backup stashes retained.
- [x] Integrated Birdzy personal-mirror commit `ef4c88d` into `prd/free-limits-and-wizard-results` by explicit user instruction; merge `f1c2b98`. Audit changes remain local/unpublished.
- [x] Implemented catalogue request ownership/per-bird wishlist rollback, ordered Ask AI sends, robust version configuration handling, typed Mapbox count styling and updated test fixtures for the current UI/native boundaries. Actual checks are recorded in the linked audit.
- [ ] Mobile/QA owners unassigned: accept logout during requests, concurrent wishlist operations, queued AI sends/quota, store-link failures and map labels on current iOS/Android builds.
- [ ] Backend/product/design/release owners unassigned: remaining audio-only save, physical sound trimming, atomic clip edits/deletion, backend incidents, deferred results designs and native/store performance acceptance remain open. No access or release approval is inferred.

See [the integration and audit report](../audits/integration-audit-2026-12-15.md).

2026-12-17: Identify switched to single-image only (multi-image code kept in comments). Device acceptance of capture → crop → review → Identify on iOS/Android remains open; owner unassigned.

## 19 December 2026 PRD acceptance progress

- [x] Compared the supplied PRD against source and implemented the client changes in [coverage](../prd-coverage-2026-12-19.md) on `codex/prd-alignment-dec-2026`.
- [x] Full automated Jest run passed 162 suites / 1,200 tests.
- [ ] Mobile/backend/Firebase/store owners unassigned: resolve the explicit open contracts in the coverage report, including audio-only saves, shared specimen edits, comment ownership, native feed attachments and grouped notifications.
- [ ] QA/release owner unassigned: accept iOS/Android recording/crop, popup queues, collection saves, map styling, premium entitlement and actual store purchases. No access grants, native acceptance or release approval were established.

## 19 December 2026 app-side completion follow-up

- [x] Implemented native feed attachments, in-app grouped likes, active-flow partial collection-save recovery and ownership-aware comment/reply UI/service calls.
- [x] Installed and locked the native share dependency and integrated CocoaPods.
- [ ] Backend/Firebase owner unassigned: [required contracts](../prd-backend-handoff-2026-12-19.md), especially audio-only saves, shared specimen edits and owner-authorized comment writes.
- [ ] Store/QA owner unassigned: listing configuration and native/device/store acceptance. Build attempts stopped on user instruction; no completed build or device result.

2026-12-19 app-side follow-up validation: 168 suites / 1,215 tests, TypeScript, scoped lint (0 errors / 122 warnings), documentation checks and whitespace checks passed. Native build completion and device/store acceptance remain explicitly open.

## 19 December 2026 — Feed Firebase correction

- [x] Implemented Firebase-owned comment/reply writes, verified existing-session identity, owner checks, atomic counters/notifications, and restrictive nested comment rules.
- [x] App Jest 169 suites / 1,223 tests; 10 handler tests; 4 real demo-emulator rule/transaction tests passed.
- [ ] Firebase/release owner unassigned: configure `FEED_AUTH_PROFILE_URL`, stage function deployment, live-session acceptance and matching app/rules rollout. No new Bird API comment endpoint is needed. No builds/deployments were performed in this follow-up.

## 19 December 2026 — remaining PRD client pass

- [x] Closed additional client mismatches listed in [coverage](../prd-coverage-2026-12-19.md): Rate Us stop rules, Calls & Songs preview, Explore Not Now, Manage Subscription, Ask AI tips, unknown notes and related copy/limits.
- [x] Full Jest 170 suites / 1,227 tests and TypeScript passed.
- [ ] QA/backend/Firebase owners unassigned: device acceptance, audio-only saves, shared specimen edits and Firebase deployment remain open.


## 21 December 2026 — Birdzy dev Feed invocation acceptance

- [x] User explicitly approved the service-only Cloud Run IAM invoker change; applied only to Birdzy dev `feedcommentmutation`.
- [x] Verified service readiness, unchanged application template and four 401 responses for missing/invalid app tokens across both URL aliases.
- [ ] Owner unassigned: accept valid-session comment operations and review dev invoker handling before the next Firebase deployment. No builds, production changes, organization-policy changes or Firestore-rule deployment were performed.
