# Birdzy — known gaps and owner decisions

Reviewed: 2026-11-02. Evidence: current local source and existing repository documentation. Device, store and backend behavior needs the acceptance checks below.

Items below are source/documentation findings or explicit verification gaps. They are not a fresh production incident list. Each needs a named owner, current reproduction/evidence, priority, next action and target date during handover.

## 2026-12-15 — App leftovers / performance audit snapshot

Client-side pass cleared dead Collection Add-Mineral modal, Mapbox `textFont` typing, ungarded release console noise (auth/RC/catalogue/nav/IAP-DEBUG/notification API — **tokens no longer logged**), unused CreatePost `Images` import, mineral `RockOfDayBanner` + `mushrooms.store` barrel, Catalogue dead Explore-banner comments, and Feed A13 pull-to-refresh subscription restart.

Same-day Explore/audio list performance pass (source): map `useShallow` + memo map view; filter/area sound+photo prefetch + stable render; AudioGallery / BirdSounds / CollectionDetails / Wishlist / MyBirds `FLATLIST_CONFIG` + memo rows where applicable.

**2026-12-15 follow-up (source):** Feed trailing snapshot coalesce + posts/comments `.limit()` + lazy reply listeners on expand; restored Record CTA + Identification Disclaimer; version check via RC `latestAppVersion` / `minimumAppVersion` + store open URL; `APP_STORE_ID` / `PLAY_STORE_ID` env wired into store constants; wishlist pre-strips known `flightPattern` `Mixed`; navigate params prefer `birdId`; `birdSpecimen.service` bridge. `tsc --noEmit` clean. Device FPS / store purchase not measured.

Still open (do not treat as fixed):

- Module/filename mushroom→bird renames (item 3 below) — nav prefers `birdId`; file renames remain.
- Backend Specimen `flightPattern` enum vs archetype `Mixed` (2026-11-23 item) — client workaround remains until backend ships.
- Real iOS App Store listing id value (env/RC still empty until listing exists); RC version strings empty until product sets them.
- ESLint warning backlog (~800), native Mapbox device FPS, store purchase acceptance.

Owner: not yet assigned. Next: backend enum + App Store listing id; deploy RC version keys when ready.

## 1. Review item

The current workspace includes a large uncommitted Explore/core-API change set. Review and identify the exact commit to hand over; a local working copy is not a released build.

- Owner: not yet assigned.
- Evidence/status: source or historical reference reviewed; current device/release status to confirm.
- Next action: reproduce or reconcile the relevant source/contract, record a decision, and link the verification result.

## 2. Review item

BirdLife species IDs, archetype IDs, and saved specimen IDs serve different purposes. Preserve their mapping in map selection, details, wishlist and saving.

- Owner: not yet assigned.
- Evidence/status: source or historical reference reviewed; current device/release status to confirm.
- Next action: reproduce or reconcile the relevant source/contract, record a decision, and link the verification result.

## 3. Review item

Legacy mushroom/mineral names remain in compatibility **types and filenames** (`mushrooms.types.ts`, `mushroomSpecimen.service.ts`, `mushroomApiMappers.ts`, some internal locals). Public UI/props for report/share/wishlist/collection/Bird of the Day and identify navigations now prefer `bird` / `birdId` / `birdName` with deprecated mushroom aliases. Follow the Bird API payload and adapters rather than interpreting a filename as the current domain.

- Owner: not yet assigned.
- Evidence/status: partial rename applied 2026-12-01 on UI/API surface; file/module renames still open.
- Next action: finish module/filename renames and remove deprecated mushroom aliases once call sites are clean; keep Bird API adapters authoritative.

## 4. Review item

Recent checks in this chat: 79 focused tests, TypeScript, API lint and Android JavaScript bundle passed. A broader run reported four failures in the existing free-scan camera prompt harness. These are historical execution results, not a fresh sign-off for every handover reader.

- Owner: not yet assigned.
- Evidence/status: source or historical reference reviewed; current device/release status to confirm.
- Next action: reproduce or reconcile the relevant source/contract, record a decision, and link the verification result.

## 5. Review item

The Mapbox public token was configured locally. Device rendering, live backend contracts, provider restrictions, and store builds still need an owner-led check.

- Owner: not yet assigned.
- Evidence/status: source or historical reference reviewed; current device/release status to confirm.
- Next action: reproduce or reconcile the relevant source/contract, record a decision, and link the verification result.

## 2026-11-12 — step-by-step static test body removed

The Malaysia test body (`lat` 3.7 / `lng` 101.7, fixed date and size) is no longer forced by `archetypeService.stepByStep` on `codex/dark-mode` (removed in the Nov 23 dark-mode work; param rename/confirm 2026-11-25). Collection Near You, Catalogue Near You, and the wizard post the caller's location, date, and size. `region` is still stripped before the HTTP body, matching the API contract test. **Note:** `main` still contains `STEP_BY_STEP_TEST_REQUEST` until that branch is updated or this fix is merged.

- Owner: not yet assigned.
- Evidence/status: source updated 2026-11-23 / confirmed 2026-11-25 on dark-mode. Live empty-result check on a device is still open.
- Next action: open Collection → Near You with location allowed and confirm the catalogue list is not the generic empty state; merge/remove the override from `main` if that branch is still used for builds.

## 2026-11-23 — Wishlist add fails for birds with flight pattern “Mixed” (backend)

`PUT /core/archetypes/wishlist/add/{archetypeId}` returns HTTP 500 for at least the Besra (`6a61f6c65db631270434c4b1`). The response is `Specimen validation failed: flightPattern.0: 'Mixed' is not a valid enum value for path 'flightPattern.0'.`
- The app sends no body; the server builds the wishlist specimen from the archetype.
- The archetype data and `GET /core/archetypes/filteritems` both treat `Mixed` as a valid flight pattern, but the Specimen schema's `flightPattern` enum does not include it.
- So any archetype whose flight pattern includes `Mixed`, and possibly other values missing from that enum, cannot be wishlisted from the Catalogue, Search or Possible Matches.

- Owner: backend, not yet assigned.
- Evidence/status: Android device logcat (`R9ZWA0A52AK`), 2026-11-23 14:49. The client id and request are correct.
- Next action: align the Specimen `flightPattern` enum with the archetype values: `Flapping`, `Diving`, `Undulating`, `Soaring`, `Mixed`, `Hovering`, `Erratic/zigzag`, `Skimming`, `Gliding`, `Low flight`. Check the other copied enums (habitat, diet, etc.) the same way. Then retest the wishlist add for Besra.
- Client workaround (2026-11-23): on this enum error, `archetypeService.addWishlistArchetype` falls back to `POST /core/specimen/add` with `isWishlisted: true`. The payload is built from the archetype details, and the values the server names as rejected are removed (`specimenEnumSanitizer.ts`).
  - Effect: those wishlist specimens are saved **without** the rejected value. For example, Besra's flight pattern loses “Mixed”.
  - Remove the workaround once the backend enums are fixed.
  - Open question for the backend: whether a specimen-only wishlist row (with no archetype wishlist PUT) is reported as `isWishlisted` on catalogue archetype lists after refetch.

## Shared open decisions

- Identify the primary and backup owner for product, mobile, backend, QA/release, billing, Firebase and design assets.
- Confirm current store builds, supported OS targets, remote rollout/flags and backend/provider contracts.
- Record the location of signing material and service credentials, with access verified by the incoming owner.
- Resolve differences between old generic README/migration notes and this source snapshot; preserve useful history with its date.
- Review local/uncommitted work and choose the exact commits that will be handed over. Do not assume a clean release branch from an edited working tree.

## Close an item only with evidence

Record the actual owner, changed commit/configuration, verification level and result, remaining limitation and closure date. If the backend/store owner must act, keep the item open rather than marking a frontend-only change as a full fix.

## 2026-11-04 native Mapbox verification

Explore now handles binaries missing Mapbox without an import crash, but installing a native rebuild is required for maps. The attempted simulator build was blocked by pre-existing pod deployment targets below Xcode's supported iOS minimum. Reconcile pod deployment targets with the app minimum and installed Xcode, reinstall pods, rebuild the correct flavor, and verify map tiles/selection on a device. Owner unassigned; acceptance open.

## 2026-11-04 audit status update

- The previous camera harness failure is fixed by supplying the required theme context. The final whole-app audit run passed 752 tests/70 suites, including notification-refresh, hydration and empty-list regressions; validation details are recorded in CHANGELOG.
- The previous pod minimum-version blocker is corrected in the Podfile and regenerated Pods project (all generated targets iOS 15.1); this does not by itself establish a successful native build or device map rendering.
- The initial “uncommitted Explore/core” description is historical: the audit began at commit `75d7054`, which already includes that work. Current audit/search changes remain local until reviewed/published.
- App-wide lint initially found 6 unused-import errors and 849 warnings. Errors were removed. Warnings remain (including 65 hook-dependency warnings) and need source-specific review; neither blanket dependency edits nor rule suppression were applied.
- Remote version enforcement still has no implemented latest/minimum-version contract. Installed version reporting is corrected; backend/product owner unassigned for the remote contract.
- Arbitrary discount-code redemption is unsupported. The legacy screen now opens real plans and no longer claims to apply a code. Product/store owner must define redemption eligibility before enabling it.
- Removed unused legacy AI helpers `getMushroomInfo` (hardcoded mineral facts) and `diagnoseRock` (always unsupported) after confirming there were no app callers. Bird details continue through the actual archetype/specimen services.
- Device, store-purchase, provider restrictions and live Bird PATCH/Explore acceptance remain open. A source/test audit cannot certify every deployed service or hardware behavior.

Final audit checks: TypeScript and app-wide ESLint error check passed; 752 whole-app tests plus 2 dedicated Mapbox wrapper regressions passed. Native compilation was interrupted, with build execution handed to the user on request. The 849-warning baseline remains a source-review backlog, not a build failure or a resolved item.

## 2026-11-27 — Explore optimization acceptance and baseline tooling

The [Explore audit/fixes](../audits/explore-optimization-2026-11-27.md) cover request scheduling, coherent TTL/snapshot caches, retry ownership, map-filter/location races, shared pending wishlist state, stable cluster input and image/search work. Targeted regressions pass. Device visuals/gestures/permissions, real map/list coverage, release frame times/heap and CDN policy remain unverified; owner unassigned.

At the initial Explore checkpoint, the full repository suite had two `cameraIdentifyReview.test.tsx` missing-ThemeProvider failures, reproduced on the untouched baseline and optimized branch, plus two AskAIScreen identification-field type errors. Those were left outside the initial Explore-only change and have now been fixed in the follow-up below. No native build or live backend acceptance is claimed.


## 2026-11-27 — Camera test and Ask AI type follow-up resolved

Camera layout fixtures now supply the real theme context/tokens and run in both light and dark modes; camera runtime layout was not changed. Ask AI photo fallback now reads the normalized display `name` and `match.summary`, with scientific-name/no-match fallback coverage, instead of nonexistent top-level fields. Full Jest passes **106 suites / 909 tests** and standard `tsc --noEmit --pretty false` passes. This resolves the previously recorded camera/type blockers, not the deployed chat database issue.

Physical-device/release performance acceptance still needs an available target. The current ADB inventory has no connected Android device; `simctl list devices booted` shows no booted iOS simulator. No current-branch native/device/FPS result was established by this follow-up. Owner unassigned.


## 2026-12-01 — Reported sound/wizard/navigation defects: implementation checkpoint

The current `main` source forwards real wizard answers (the earlier warning that main forces the Malaysia payload is historical). Sound/library/navigation/wizard fixes are described in FLOWS.md and the sound device QA checklist. Source corrections include persistent delete/rename, real Undo, refreshed tab lists, local match-details navigation and recording preview, focused Back handling, stop-guard reset/cancellation, nonblocking result thumbnails, bounded carousel work, location display, future-date rejection and catalogue Wishlist CTA. Language onboarding was explicitly excluded by the user.

Keep these acceptance items open, owner unassigned:

- A current Birdzy native build is not installed on the available Android phone; no iOS simulator is booted. Actual microphone/export, red track geometry, swipe Back, large fonts, light/dark UI and release FPS have not been accepted.
- Live gallery derivation must exclude a clip after its URL is PATCHed out of `userCapturedSounds`; ownerless audio rows need a backend-supported write reference. The app reports a failure rather than pretending to delete one.
- Unknown rename is specimen-wide (`commonName`), because there is no per-file rename contract. Confirm whether multiple clips should share a title or backend should introduce file metadata.
- No-reference-image/no-match audio saves still need a backend-supported audio-only specimen contract; existing save requires an image. No fabricated placeholder is sent. Existing catalogue/schema, billing, map/provider and deployed chat issues elsewhere in this file are not closed by this frontend patch.

Automated results and current limitations are recorded in CHANGELOG.md and QA_AND_OPERATIONS.md. Do not infer a native or production sign-off from tests.


## 2026-12-03 — Design-pending sound / matches UI

Product decisions recorded; FE implemented what did not need new design (60s + compulsory crop already present; library re-crop floor + Unknown→SoundCrop; analyze Back cancel). Still open, owner unassigned:

- Possible Matches screen final design (design team).
- Step-by-step Possible Matches “show more” / v2 match-results UI (pending decision).
- Physical trim/replace of a saved library file without re-identify (client has no audio trim pipeline; library crop currently re-identifies after SoundCrop).
- **Crop does not limit identification (2026-12-09):** `POST /core/ai/identify-sound` no longer receives `startTime`/`duration`, so the 9/18/27s crop is a UI selection only and the backend analyses the full uploaded WAV (up to 60s). Owner unassigned: decide whether to trim the WAV on-device before upload (needs an audio trim pipeline) or accept full-clip identification, and confirm the backend's expected clip length.
- **identify-sound `422` on recorded WAV (2026-12-09):** backend returns `422` `Generated embedding dimension mismatch. Expected 1024, got 0.` for app recordings. A separate curl test with a `Lovebirds.mp3` file (no `startTime`/`duration`, with `userLocation`) returned `200`; the app's WAV path has not been retested with a loud bird call. Backend fix/owner unassigned.
- **Save Recording after no-match (2026-12-09):** no-match and 422 responses return no `soundUrls`/`imageUrls`, and the app has no hosted placeholder image, so Save cannot upload or create a specimen. Needs backend response change or audio upload endpoint; owner unassigned.

## 2026-12-03 — End-to-end flow audit (remaining)

Source fixes landed for hydration/guest/session gate, DiagnosisLoading cancel, menu Back, CameraMain entry, results-only Camera reset, post-auth skip for completed users, Complete Profile save, Home published-apps once-per-session, BirdDetails lazy overlays, MainTabs `history` back, Explore/Settings overlay dismiss (see CHANGELOG). Still open, owner unassigned:

- BirdDetails is still a very large ScrollView; lazy overlays help first paint but section virtualization is not done. Local capture heroes no longer double-decode with blurRadius (solid backdrop as of 2026-12-08), but opening details over Top 5 on low-memory devices still needs device confirmation.
- Home session-modal / BOTD / catalogue warm work on focus can still contend on low-end devices.
- Device acceptance for the 2026-12-03 checklist in QA_AND_OPERATIONS is not run.

## 2026-12-01 — Follow-up performance/navigation/functional audit (open)

This audit examined `main` at `a6024ed` plus the local sound/navigation fixes. The detailed [audit dataset](../audits/performance-functional-audit-2026-12-01.json) records 18 findings. A same-day follow-up fixed A03–A06 and A08–A09 in source (see CHANGELOG). Owners remain unassigned for the rest; device/native acceptance is still open.

Source-fixed in the follow-up (still need device confirmation):

- A03: microphone startup/finalization cancels on background and invalidates the session generation.
- A04: ExploreStack registers typed `BirdSounds` for View all sounds.
- A05: sound/wizard/photo no-match reports submit via `sendRatingFeedback`; failure keeps the modal open.
- A06: network/server sound failures are `retryable` and retry the same recording.
- A08: wizard analysis no longer substitutes `0,0` when location is missing.
- A09: Back from wizard edit cancels edit and returns to existing results without re-analyzing.

P1 source follow-up — 15 December 2026 (device acceptance open):

- A01: reset now invalidates catalogue list/search/detail, collection mutation and wishlist request ownership; old responses/errors cannot restore a cleared session. New search and cache/clear transitions invalidate previous list reads. Regression tests cover reset and out-of-order responses.
- A02: wishlist failure rolls back only the affected bird in current state, preserving successful operations on other birds. Duplicate requests for the same bird are blocked while pending; explicit external add/remove supersedes older rollback ownership.
- A07: initial, text/suggestion and image sends share a screen-local serial queue, including allowance checks and usage writes. Failed tasks release the next task. This is not server-authoritative quota enforcement or a cross-device reservation. Device/navigation acceptance remains open.

Still open P2 functional/data:

- A10–A12: audio-only Unknown saves require an image; re-identification drops original recording/specimen identity rather than updating it; read-then-PATCH sound-array deletions are not atomic across writers.
- A13–A14: **2026-12-15:** Feed posts/user-posts use trailing snapshot coalesce (keeps latest within 300ms) and a `.limit(40)` window that grows by 40 on scroll-to-end (max 400; updated 2026-12-17). Pull-to-refresh still bumps `subscriptionEpoch`. Device acceptance of stale-snapshot edge cases remains open.

Measurement/contract follow-up:

- A15: **2026-12-15 (source):** comments query `.limitToLast(80)` (newest) with a "View earlier comments" +80 control and `replyCount` for labels (updated 2026-12-17); reply `onSnapshot` only while a thread is expanded (`subscribeToCommentReplies`). Post details still render comments in a ScrollView (not virtualized). Device heap/FPS on large threads remains open.
- A16: Explore filtered-card resolution can make 15 sequential year-round page reads (300 cards), with the existing partial-result indicator at the cap. Prefer filtered/batch ID lookup; do not claim latency/FPS improvement without measurements.
- A17: filter-keyed catalogue caches have no cap/TTL and page trimming is a no-op. Measure retained heap before choosing cache/page budgets.
- A18: AI sends only the current message/images with no explicit conversation ID/history. Verify server context/session behavior before claiming multi-turn context is broken or supported.

Seven isolated diagnostic scenarios reproduced six findings (A01 has two scenarios). A direct real StackRouter check also returned null for Explore's BirdSounds action. All 133 existing Jest suites / 1,035 tests and standard TypeScript passed. Whole-source ESLint reports **1 error / 987 warnings**; the error is an unused Images import in CreatePostScreen.tsx:60. This differs from the earlier zero-error scoped lint. No new native build, device interaction, FPS/TTI/heap profiling, live API writes or store acceptance ran in this audit. The diagnostic harness was temporary and intentionally asserted bad outcomes; it was removed from the normal regression suite.

## 19 December 2026 — PRD app-side completion and required backend handoff

Native image sharing, in-app like grouping, active-flow collection partial-save retry and comment ownership UI/services are now implemented in source. This supersedes earlier descriptions that those app integrations were absent. Comment edit/delete remains blocked by deployed owner authentication. Audio-only Unknown saves and shared edits across specimen copies remain backend requirements. Exactly-once save guarantees across lost responses/restarts need server idempotency. See the [definitive backend/external list](../prd-backend-handoff-2026-12-19.md).

Owners remain unassigned. Native build attempts stopped at user request; no completed native build, device/store acceptance or deployed backend verification. Source tests do not close these acceptance items.

## 19 December 2026 — Feed Firebase implementation supersedes comment-auth blocker

The comment-auth item is resolved in source using the repository's Firebase HTTPS function and existing `/auth/me` contract. No new Bird API endpoint is required. Handler tests and real emulator transactions/rules pass. Configure/deploy the function and coordinate the matching client/rules rollout; live issuer integration and production deployment remain unverified. Existing broader post/legacy/storage policy findings remain outside this comment-subtree change. Owner unassigned. [Rollout](../../functions/README.md).

## 19 December 2026 — remaining PRD client pass

Source now covers Rate Us stop rules, Calls & Songs preview/order, Explore Not Now, Settings Manage Subscription, Ask AI first-use tips, unknown-recording notes, two-image feed display and related copy/limit mismatches. Still open, owner unassigned: audio-only Unknown saves; shared edits across specimen copies; Firebase deployment; catalogue tabs beyond the PRD current set; list-card spectrogram seek; native/device/store acceptance.
