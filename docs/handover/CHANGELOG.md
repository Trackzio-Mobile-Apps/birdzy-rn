# Birdzy — handover change history

## 2026-12-19 — Remaining PRD client mismatches

Re-audited the supplied 19 December PRD against the current `codex/prd-alignment-dec-2026` working tree and fixed remaining client-side mismatches that did not need a new backend contract.

- Rate Us: only a 5-star rating opens the store review path and permanently stops the popup. Ratings 1–4 open feedback; the popup stops only after feedback is submitted. Settings and the dedicated Rate Us screen now persist `HAS_RATED_KEY`.
- Bird Details Calls & Songs: catalog sounds list calls first, then songs. The collapsed preview shows personal recordings alongside one call and one song when those catalog types exist.
- Explore: **Not Now** on the location popup opens Explore without a location, matching the no-location empty state.
- Home inline promotion reappears when Home is focused again. Sticky dismissal remains session-scoped.
- Settings now exposes **Manage Subscription**. Plan comparison and Bird of the Day copy use 3 featured birds/day for premium and 50% discount labeling.
- Feed cards and post details show up to two attached images. The My Posts tab label matches the PRD capitalization.
- Ask AI shows first-use text and image onboarding, persisted locally.
- Unknown library recordings can add or edit notes through the existing specimen `comment` field. Collection limit copy uses 50 birds. Premium collection storage is no longer capped at 100 items per folder. The leftover DiagnosisLoading sound path crops the selected WAV when crop parameters are present.

Docs: PRODUCT, FLOWS, API_AND_DATA, FEATURE_CATALOGUE, QA_AND_OPERATIONS, KNOWN_GAPS, HANDOVER_60_DAYS, [coverage](../prd-coverage-2026-12-19.md).

Validation actually run: full Jest **170 suites / 1,227 tests passed**; `tsc --noEmit --pretty false` passed; changed-source ESLint **0 errors / 217 warnings**. New regressions cover Calls & Songs preview order, Explore Not Now navigation, unknown-recording notes, and the Rate Us 5-star threshold. No native build, device walkthrough, live API, Firebase deployment or store purchase was run.

Still open: audio-only Unknown saves; shared edits across specimen copies; Firebase function deployment; catalogue extra tabs beyond the PRD “currently” list; sound-library spectrogram seek on the list card (Unknown tap already opens the crop/preview spectrogram); device/store acceptance. Owners unassigned.

## 2026-12-18 — Product clarifications DOCX (Ashmita questions)

- Added [docs/product/Birdzy-Product-Clarifications-Ashmita-2026-12-18.docx](../product/Birdzy-Product-Clarifications-Ashmita-2026-12-18.docx): FTUE tooltip resume V1 recommendation; Home discount/upgrade banner logic; Explore bird → Bird Details; empty collection Add a Bird → Identify chooser vs Explore; Sound Library Unknown rename (80 chars); Feed share gaps (dual store links / Android).
- Linked from handover README. No app code change. Validation: docx generated from current source; LibreOffice/PDF render not available on this machine. Owner: product.

## 2026-12-18 — Catalogue quick chips / tags reference doc

- Added [docs/catalogue-quick-chips.md](../catalogue-quick-chips.md): category tab labels (hardcoded in `birds.config`), stats count keys, `getBirdCatalogueTabFilters` request values, filter-sheet fields from `GET /core/archetypes/filteritems`, static fallbacks, and that chips cannot be renamed/deleted (collections can — custom folders only).
- Linked from handover README. No app code change. Validation: doc links via `check_docs.py`. Live `filteritems` enum paste still open; owner unassigned.

## 2026-12-17 — Identify is single-image only (multi-image kept in comments)

- Change: Birdzy identify previously allowed two photos (Add Another Photo, two-photo review, closer-photo tip, two-image submit). Following the Shroomzy single-image flow, it now accepts one photo: `MAX_CAPTURE_IMAGES`, `MAX_REVIEW_PHOTOS` and `MAX_CAMERA_IDENTIFY_IMAGES` are 1; `appendCaptureImage` replaces the previous photo; `CapturePhotoReview` shows only removal and Identify Bird (Add Another / empty slot / Retake hidden); `CameraScreen` no longer passes add/retake handlers or requests the closer-photo tip; `submitProcessedImageForIdentify` and `useIdentifyImagePipeline` submit only the primary image.
- Multi-image code is not deleted: original values/blocks remain as `// multi-image:` comments (captureReview.ts, identificationLimitDisplay.ts, CapturePhotoReview.tsx, CameraScreen.tsx, identifyImageFlow.ts, useIdentifyImagePipeline.ts). `CaptureCloserPhotoModal`, `useCloserPhotoPrompt`, `CameraImageSlots` stay in place.
- Docs: FLOWS, API_AND_DATA, QA_AND_OPERATIONS, HANDOVER_60_DAYS, capture-2026-11-24.md.
- Tests updated: `captureReview`, `captureDesigns`, `captureMultiSubmit`. Validation: Jest `__tests__/camera`, `__tests__/identification`, `src/utils` — 41 suites / 214 tests passed; `tsc --noEmit --moduleResolution bundler --module esnext` clean; scoped ESLint 0 errors (warnings only). Not run: device/live API checks. Owner unassigned.

## 2026-12-17 — Feed review fixes: reply counts, newest comments, load more

- Reply counts: `subscribeToComments` now maps the comment doc's `replyCount` (written by `addReply`); `CommentItem` uses `max(replyCount, loaded replies)` for the "N replies" label and the open-thread toggle, so a comment with replies no longer shows "Reply" / opens the composer.
- Busy posts: comments now use `.orderBy("createdAt","asc").limitToLast(80)` (newest 80, still oldest→newest) so new comments always appear. Post Details shows **View earlier comments** (+80 per tap, max 400) when the window is full; the comments listener re-subscribes without dropping open reply listeners.
- Older posts: main feed and "My posts" listeners take a window (default 40); `FeedScreen` grows it by 40 on `onEndReached` (max 400) and resets on refresh/tab change.
- Source: `feed.service.ts`, `CommentItem.tsx`, `PostDetailsScreen.tsx`, `FeedScreen.tsx`; new test `__tests__/lifecycle/feedPagingAndReplyCount.test.ts`.
- Confirmed from [PRD coverage](../prd-coverage-2026-12-10.md): free caps of 50 saved birds and 1 Ask AI query/day are the intended PRD values (client-enforced; Remote Config `freeSpecimenLimit` can raise the bird cap; Ask AI limit is a code constant). Users already over 50 birds cannot add more. Product owner re-confirmation requested in the PR.
- Validation: `tsc --noEmit` clean; new Jest test passes. Not run: device/Firestore (growing the window re-subscribes and re-reads earlier docs; old comments with no `replyCount` field show "Reply" until opened). Owner unassigned.

## 2026-12-15 — Audit P14/P15 dead aliases + commented crop waveform

- Removed unused deprecated exports: `MushroomDetailsScreen`, `MushroomDetailsScrollSections`, `HomeMushroomCornerSection` (no remaining callers).
- Removed commented waveform/`waveformPeaksFromColumns` blocks in `RecordedSoundPreview` / `SoundRecordingCropContent`.
- Docs: this entry. Validation: prior `tsc --noEmit` clean; aliases had zero importers. Owner unassigned.

## 2026-12-15 — Remaining leftovers / Feed A13–A15 / version / restore CTAs

- Feed: trailing Firestore snapshot coalesce; posts/user posts `.limit(40)`; comments `.limit(80)`; reply listeners only while a thread is expanded (`subscribeToCommentReplies` + PostDetails merge).
- Restored Bird Details “Record this bird's call” CTA and Identification Disclaimer popup (no longer product-hold commented).
- Version: RC `latestAppVersion` / `minimumAppVersion` drive soft/hard update; `VersionUpdateModal` opens store URL; `APP_STORE_ID` / `PLAY_STORE_ID` env feed `appStoreConstants` (listing id value still blank until App Store Connect).
- Wishlist: pre-strip known Specimen rejects (`flightPattern` `Mixed`) before fallback POST; sanitizer test extended.
- Nav: catalogue/explore/collection/camera navigate params prefer `birdId`; `birdSpecimen.service` bridge export.
- Source: `feed.service.ts`, PostDetails/CommentItem, BirdDetail* / BirdDetailsScreen, `version.store.ts`, `appStoreConstants.ts`, RootNavigator, remoteConfig + template, specimenEnumSanitizer, archetype.service, navigate call sites.
- Docs: FLOWS, KNOWN_GAPS, ENVIRONMENT, this entry. Validation: `tsc --noEmit` clean; sanitizer Jest. Device FPS / live RC deploy / store purchase not run. Owner unassigned for backend enum + real iOS listing id.

## 2026-12-15 — Explore / audio list performance pass

- Explore map: `useShallow` store select; `React.memo` map view so collapsed location typing does not rebuild Mapbox; stable `selectionOverlay` + horizontal `getItemLayout`.
- Explore filter results + View all area: sound play/prefetch + photo prefetch + stable `renderItem` (parity with `ExploreResultList`); memo `ExploreAreaCard`.
- Audio gallery: `prefetchMany` after load, `useCallback` play/render, shared `FLATLIST_CONFIG`, stable separator.
- Bird sounds / collection details: memo row, stable `renderItem`, `FLATLIST_CONFIG`.
- Wishlist / My Birds grids: shared `FLATLIST_CONFIG` windowing.
- Source: ExploreMap/Filter/Area screens + AreaCard; AudioGalleryScreen; BirdSoundsScreen; BirdSoundRow; CollectionDetailsScreen; WishlistScreen; MyBirdsScreen.
- Docs: this entry + `KNOWN_GAPS` audit snapshot. Validation: `tsc --noEmit` after edits. Device FPS not measured. Owner unassigned.

## 2026-12-15 — Leftover cleanup + release-log noise / Mapbox typing

- Removed dead Collection **Add New Mineral** modal (never opened; FAB uses Create Collection sheet). Deleted unused `_handleSave` / modal styles / Card+Modal imports.
- Guarded leftover production `console.log`/`warn` on auth rehydrate/login/forgot-password, Remote Config load/get, Catalogue auth-wait, and notification navigation fallback — keeps release JS quieter (perf-adjacent).
- Fixed Explore map SymbolLayer `textFont` readonly-tuple TypeScript error (`string[]` for Mapbox style props).
- Follow-up from leftovers audit: CreatePost unused `Images` import; notification API interceptors no longer log tokens/bodies in release; Feed pull-to-refresh restarts the Firestore subscription (A13); removed mineral `RockOfDayBanner` + `mushrooms.store` re-export barrel; stripped Catalogue dead Explore-banner comment block; gated/deduped `[IAP-DEBUG]` `console.*` where `log.*` already exists.
- **Still open after later same-day follow-up:** mushroom module/filename renames; backend `flightPattern` Mixed enum; real iOS listing id value; ESLint warning backlog; device Mapbox FPS / store purchase.
- Source: also [CreatePostScreen.tsx](../../src/features/feed/screens/CreatePostScreen.tsx), [notification.api.ts](../../src/services/api/features/notification.api.ts), [FeedScreen.tsx](../../src/features/feed/screens/FeedScreen.tsx), [CatalogueScreen.tsx](../../src/features/catalogue/screens/CatalogueScreen.tsx), IAP service/hooks/utils, banners index.
- Docs: this entry; [KNOWN_GAPS](KNOWN_GAPS.md).
- Validation: `tsc --noEmit` clean. Device FPS/heap not measured. Owner unassigned.

## 2026-12-15 — Empty collection Add a bird opens Choose a Method

- Empty collection **Add a bird** used to jump straight into photo identify. It now opens the same **Choose a Method** sheet as the Identify tab (Sound / Photo / Step-by-step). Wishlist empty CTA still goes to Catalogue.
- Source: [CollectionDetailsScreen.tsx](../../src/features/collection/screens/CollectionDetailsScreen.tsx).
- Docs: [FLOWS](FLOWS.md).
- Validation: not device-tested. Owner unassigned.

## 2026-12-15 — Explore View all + single-bird selection card

- Expanded map multi-bird **Birds in This Area** header has **View all** (Figma `8717:61293`). Tapping it opens `ExploreArea` — searchable 2-column grid of the current map selection with the same card sound control as Explore Results (play/prefetch via `useCatalogueCardSound`). A **single** bird (lone selection or tapping one photo pin in a cluster) shows the Figma `8717:61771` floating card (photo, Spotted now, names, wishlist, close) with purple pin chrome and no section header; multi-bird keeps a horizontal `ExploreAreaCard` row.
- Source: [ExploreMapScreen.tsx](../../src/features/explore/screens/ExploreMapScreen.tsx), [ExploreAreaCard.tsx](../../src/features/explore/components/ExploreAreaCard.tsx), [ExploreAreaScreen.tsx](../../src/features/explore/screens/ExploreAreaScreen.tsx), [ExploreMapPin.tsx](../../src/features/explore/components/ExploreMapPin.tsx), [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx), [ExploreStack.tsx](../../src/navigation/ExploreStack.tsx), [types.ts](../../src/navigation/types.ts).
- Docs: [FLOWS](FLOWS.md), [explore README](../../src/features/explore/README.md).
- Validation: explore map suites previously green; sound wiring matches Results. Device walkthrough not run. Owner unassigned.

## 2026-12-15 — Enlarge Explore green cluster discs

- Green activity discs looked too small on device. Shared ladder with Shroomzy/Plantzy raised to **36 → 48 → 60 → 72** (lone **36**); selected disc **72** px (keeps Figma purple fill/stroke). Zoom scaling unchanged.
- Source: [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx). Test: [ExploreMapMinimize.test.tsx](../../__tests__/explore/ExploreMapMinimize.test.tsx).
- Docs: [FLOWS](FLOWS.md), [explore README](../../src/features/explore/README.md). Same sizes applied in Shroom-Ai and plant-app.
- Validation: `npx jest __tests__/explore/ExploreMapMinimize.test.tsx --runInBand --no-coverage` passed (1 suite / 6 tests). `python3 docs/handover/check_docs.py` passed. Device visual check not run. Owner unassigned.

## 2026-12-15 — Faster bird sound tap-to-play

- Audit: first-tap lag was expected for remote bird sounds because `soundRecording.service` downloads the full file to cache before `startPlayer` (streaming remote URLs was removed for Android reliability). Switching clips also waited for stop, then download, serially.
- Fix: shared in-flight download promises; public `prefetch` / `prefetchMany`; warm cache from Bird Details / Bird Sounds (`useBirdSoundDurations`) and Catalogue / Search visible cards; overlap cache resolve with releasing the previous player on `play`.
- Source: [soundRecording.service.ts](../../src/services/audio/soundRecording.service.ts), [useBirdSoundDurations.ts](../../src/features/collection/hooks/useBirdSoundDurations.ts), [useCatalogueCardSound.ts](../../src/features/catalogue/hooks/useCatalogueCardSound.ts), Catalogue/Search screens. Test: [soundPlayback.test.ts](../../__tests__/collection/soundPlayback.test.ts).
- Docs: [FLOWS](FLOWS.md).
- Validation: `npx jest __tests__/collection/soundPlayback.test.ts __tests__/catalogue/cardSoundPlayback.test.tsx --runInBand --no-coverage` passed (2 suites / 16 tests). `python3 docs/handover/check_docs.py` passed. Cold first tap on a never-prefetched URL can still wait on network download; device acceptance open. Owner unassigned.

## 2026-12-15 — Comment out “Record this bird's call” CTA

- Temporarily disabled the Bird Details “Record this bird's call” CTA (`BirdRecordSoundCta` / `BirdRecordSoundCtaNav`) everywhere it appeared, including identification / Possible Matches details. Sounds list and View all remain when recordings exist; the empty-state record card is commented out for easy restore.
- Source: [BirdDetailsScrollSections.tsx](../../src/features/collection/components/BirdDetailsScrollSections.tsx), [BirdDetailSections.tsx](../../src/features/collection/components/BirdDetailSections.tsx), [collection.strings.ts](../../src/config/strings/collection.strings.ts).
- Docs: [FLOWS](FLOWS.md).
- Validation: Source change only; device check not run. Owner unassigned.

## 2026-12-15 — Comment out identification disclaimer popup

- Temporarily disabled the Identification Disclaimer (`IdentificationWarningPopup`) that appeared when opening bird details from identification / Possible Matches. Imports, first-seen focus check, and popup render in `BirdDetailsScreen` are commented out so details open without that modal; the popup component and storage helpers remain for easy restore.
- Source: [BirdDetailsScreen.tsx](../../src/features/collection/screens/BirdDetailsScreen.tsx).
- Docs: [FLOWS](FLOWS.md).
- Validation: Source change only; device check not run. Owner unassigned.

## 2026-12-15 — Sound no-match full screen; Try Again analyzes in place

- Sound no-match now stays on the dedicated `SoundNoMatch` screen (Figma `8890:125343` location off / `8890:125344` location on) instead of a popup. **Try Again** no longer navigates to `DiagnosisLoading`; it re-runs sound identify on the same screen (analyzing spinner/copy), and another empty result remains on `SoundNoMatch`. Matches still open Possible Matches. Diagnosis/crop `"noBird"` paths always route to `SoundNoMatch` (or Sound Identify when there is no recording), never a blank/`noBird` popup state. Sample card light styling aligned to Figma surface-secondary / 8px padding / 100px spectrogram.
- Source: [SoundNoMatchScreen.tsx](../../src/features/camera/screens/SoundNoMatchScreen.tsx), [DiagnosisLoadingScreen.tsx](../../src/features/camera/screens/DiagnosisLoadingScreen.tsx), [useSoundIdentificationFlow.ts](../../src/features/camera/hooks/useSoundIdentificationFlow.ts), [SoundSampleCard.tsx](../../src/features/camera/components/SoundSampleCard.tsx).
- Docs: [FLOWS](FLOWS.md).
- Validation: No new TypeScript errors in the sound no-match files (`tsc` still reports unrelated Explore map `textFont` typing). `python3 docs/handover/check_docs.py` passed. Jest `__tests__/camera/classifySoundIdentifyError.test.ts` passed (1 suite / 3 tests). Device visual walkthrough not run; owner unassigned.

## 2026-12-15 — Explore counts on every disc and photo pins on every selection

- Unclustered green discs now show **1**; clustered discs keep abbreviated counts. Selecting any group shows the count on the disc and a photo pin for **every** species in that selection (not only single-species taps). Same behavior applied in Shroomzy and Plantzy.
- Source: [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx). Test: [ExploreMapMinimize.test.tsx](../../__tests__/explore/ExploreMapMinimize.test.tsx).
- Docs: [FLOWS](FLOWS.md), [explore README](../../src/features/explore/README.md).
- Validation: `npx jest __tests__/explore/ExploreMapMinimize.test.tsx --runInBand --no-coverage` passed (1 suite / 6 tests). Device visual check not run. Owner unassigned.

## 2026-12-15 — Explore selected style, disc size, counts and selection pin

- Selected area matches Figma: fill `rgba(114, 84, 129, 0.20)` (`#725481` @ 0.2), stroke `#785284` 1px (was solid fill). Selected disc fixed at shared **63.82** px (no longer grows with green cluster size). Green activity ladder synced at **24 → 32 → 40 → 52** (lone **24**). Cluster labels use `point_count_abbreviated` with overlap. Single-species taps (including Mapbox clusters that still have `point_count`) show the photo pin again.
- Source: [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx), [ExploreMapScreen.tsx](../../src/features/explore/screens/ExploreMapScreen.tsx). Test: [ExploreMapMinimize.test.tsx](../../__tests__/explore/ExploreMapMinimize.test.tsx).
- Docs: [FLOWS](FLOWS.md), [explore README](../../src/features/explore/README.md). Same disc/pin fixes applied in Shroomzy and Plantzy (Plantzy/Shroomzy keep their orange selection colors).
- Validation: `npx jest __tests__/explore/ExploreMapMinimize.test.tsx --runInBand --no-coverage` passed (1 suite / 6 tests). `python3 docs/handover/check_docs.py` passed. Device visual check not run. Owner unassigned.

## 2026-12-15 — Explore discs enlarged and synced across three apps

- Green activity and selected discs were still too small on device. Shared ladder with Shroomzy/Plantzy: lone point **36**, clusters **36 → 48 → 60 → 80**, selected disc **80** px. Zoom scaling unchanged.
- Source: [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx). Test: [ExploreMapMinimize.test.tsx](../../__tests__/explore/ExploreMapMinimize.test.tsx).
- Docs: [FLOWS](FLOWS.md), [explore README](../../src/features/explore/README.md).
- Validation: `npx jest __tests__/explore/ExploreMapMinimize.test.tsx --runInBand --no-coverage` passed (1 suite / 6 tests). `python3 docs/handover/check_docs.py` passed. Device visual check not run. Owner unassigned.

## 2026-12-15 — Explore green activity discs to shared default size

- Green map activity circles and the selected-area disc looked too small versus Plantzy/Shroomzy. Restored the shared selected-area radius of **63.82** px (Birdzy had used 42) and raised green designed sizes to a **24** px floor (historic fixed default) stepping to **36 / 48 / 63.82**, with lone points at **24**. Zoom scaling via `activityCircleRadius` is unchanged.
- Source: [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx). Test: [ExploreMapMinimize.test.tsx](../../__tests__/explore/ExploreMapMinimize.test.tsx).
- Docs: [FLOWS](FLOWS.md), [explore README](../../src/features/explore/README.md).
- Validation: `npx jest __tests__/explore/ExploreMapMinimize.test.tsx --runInBand --no-coverage` passed (1 suite / 6 tests). `python3 docs/handover/check_docs.py` passed. Device visual check not run. Owner unassigned.

## 2026-12-15 — Fill Explore `GEOCODING_API_KEY` from sister apps

- Device logs showed Mapbox reverse geocode failing (`Unable to search locations`) because Birdzy `.env` / `.env.dev` / `.env.prod` had an empty `GEOCODING_API_KEY` on every local Birdzy branch. Mapbox token was already present. Copied the shared geocode.maps.co key (and confirmed matching base URL) from Plantzy/Shroomzy local env into Birdzy’s three env files; re-ran `node scripts/switch-env.js dev`. No secret values recorded in docs.
- Docs: [ENVIRONMENT](ENVIRONMENT.md).
- Validation: env presence check only (`GEOCODING_API_KEY` PRESENT len=31 after switch). Native rebuild + device reverse-geocode not re-run here. Separate `POST …/explore-map-geojson` ~30s Network Error remains open (backend/auth path; not fixed by this env fill). Owner unassigned.

## 2026-12-14 — Identification result screens product DOCX

- Added [Identification-Result-Screens-Product.docx](../product/Identification-Result-Screens-Product.docx): product-level map of identify API fields to Top 5 Matches and Bird details sections (photo / sound / step-by-step differences). Linked from the handover index. No app behavior change. Device acceptance N/A.

## 2026-12-14 — Sound card duration top-right (Figma 8890:175751)

- Bird detail Sounds preview and the full **Bird Sounds** screen both use shared `BirdSoundRow`. Duration was stacking under the title because `titleRow` defaulted to column. Layout now matches Figma: play control left; title + optional “My Recording” badge; duration pinned top-right (`space-between` + `marginLeft: auto`); date/location meta on the second line.
- Source: [BirdSoundRow.tsx](../../src/features/collection/components/BirdSoundRow.tsx), [BirdSoundsScreen.tsx](../../src/features/collection/screens/BirdSoundsScreen.tsx), [BirdDetailSections.tsx](../../src/features/collection/components/BirdDetailSections.tsx) (`BirdSoundsSection`). Test: [scalableContent.test.tsx](../../__tests__/responsive/scalableContent.test.tsx).
- Docs: [DEVELOPMENT](DEVELOPMENT.md), [FLOWS](FLOWS.md).
- Validation: `npx jest __tests__/responsive/scalableContent.test.tsx __tests__/post-auth-onboarding/planDisplay.test.ts --runInBand --no-coverage` passed (2 suites / 19 tests). `python3 docs/handover/check_docs.py` passed (14 pages / 385 local links). Device visual check not run. Owner unassigned.

## 2026-12-14 — Paywall pack cards horizontal + trial/subscribe CTA copy

- Restored subscription pack cards to a horizontal three-column row matching Figma 8229:5904 (`PostAuthHorizontalPlanCard` / `HORIZONTAL_PLAN_ROW_STYLE`). They had been stacked vertically. Selected pack keeps the gradient ring; unselected packs use the subtle purple border. Popular badge sits on the top edge again. Trial line remains bold `{N} days` + ` free trial` only when the store offer includes trial days.
- CTA labels match Figma 8015:111514 / 8015:111604 via `getSubscriptionCtaLabel`: trial → `Get {N} Days Free Trial`; no trial on yearly/monthly → `Subscribe for {compact price}/year|month` without a duplicated period suffix.
- Source: [PostAuthHorizontalPlanCard.tsx](../../src/features/post-auth-onboarding/components/PostAuthHorizontalPlanCard.tsx), [PostAuthPopularBadge.tsx](../../src/features/post-auth-onboarding/components/PostAuthPopularBadge.tsx), [planDisplay.ts](../../src/features/post-auth-onboarding/utils/planDisplay.ts).
- Docs: [FLOWS](FLOWS.md), [PRODUCT](PRODUCT.md), [FEATURE_CATALOGUE](FEATURE_CATALOGUE.md).
- Validation: `npx jest __tests__/post-auth-onboarding/planDisplay.test.ts --runInBand --no-coverage` passed (1 suite / 16 tests). `python3 docs/handover/check_docs.py` passed (14 pages / 377 local links). Device/store visual acceptance of the paywall not run. Owner unassigned.

## 2026-12-14 — Explore search editor, area lookup, cluster counts and solid selection

- The “Explore within 50 km…” / scope sentence is not rendered under the location card. That was already true in source; this pass confirms it and leaves it off.
- Tapping the location search text keeps that place in the field and shows ✕. Further typing edits the text. ✕ still clears and dismisses. Forward and reverse geocoding include neighborhoods, localities, districts, streets and addresses, and reverse lookup keeps the finest area when a city is also returned.
- Cluster counts on the card map and the expanded map use white text and a dark halo. The font stack is `DIN Offc Pro Medium` (streets-v11 / dark-v10 in this SDK); an earlier mid-pass used `DIN Pro Medium`, which Mapbox drops on these styles so counts never appeared. Selecting a cluster hides green points inside the disc (by leaf id and by distance) and fills the area with solid `#725481`. The count stays on that disc.
- Source: [ExploreLocationSearchBar.tsx](../../src/features/explore/components/ExploreLocationSearchBar.tsx), [geocodingApi.ts](../../src/features/explore/utils/geocodingApi.ts), [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx), [ExploreMapScreen.tsx](../../src/features/explore/screens/ExploreMapScreen.tsx).
- Docs: [FLOWS](FLOWS.md), [API_AND_DATA](API_AND_DATA.md), [explore README](../../src/features/explore/README.md).
- Validation: `npx jest __tests__/explore --runInBand --no-coverage` passed (25 suites / 155 tests). `npx tsc --noEmit` passed. `python3 docs/handover/check_docs.py` passed (14 pages / 367 local links). Device map and search were not re-checked after the font fix. Owner unassigned.

## 2026-12-11 — Explore cluster selection and counts on the prd branch

- Ported the Explore cluster fixes from `codex/explore-near-optimization` onto `prd/free-limits-and-wizard-results`, keeping this branch's selected-area design (purple legend area; the selected group's sightings are removed from the source, as documented in [FLOWS](FLOWS.md)). A tap does not move the camera. Tapping the same cluster again clears it. Expanding while a cluster is still being read keeps the loading panel, and the panel sits above the map's loading cover. An expanded map that finishes idling is no longer left on the loader. Activity circles scale with zoom and keep a 3 dp minimum at wide zoom. Repeated sightings of one species draw as one point. Spotted Now draws only in-season birds once its list has fully loaded; incomplete lists keep every bird. While a group is selected the map layer is frozen, so zooming or panning does not change it.
- Not carried over: the explore branch's version kept a selected group's sightings in the source. This branch keeps prd's removal behaviour. The requirement that the selected cluster stays stable in the clustered source is therefore still open on this branch and needs a product decision.
- Source: [ExploreMapView.nativeMap.tsx](../../src/features/explore/components/ExploreMapView.nativeMap.tsx), [activityCircleRadius.ts](../../src/features/explore/components/activityCircleRadius.ts), [ExploreMapScreen.tsx](../../src/features/explore/screens/ExploreMapScreen.tsx), [exploreGeoJSON.ts](../../src/features/explore/services/exploreGeoJSON.ts).
- Validation: `npx jest __tests__/explore --runInBand --no-coverage` passed, 25 suites / 151 tests. `npx tsc --noEmit` reported no errors. No new test was added for this port. Device checks were not run. Owner unassigned.

## 2026-12-10 — Requirements coverage note

- Added [prd-coverage-2026-12-10.md](../prd-coverage-2026-12-10.md) and linked it from the handover index. It records which 10 December product requirements already matched the source, which free-plan and step-by-step result changes were made on this branch, and which requirements still differ. No app behavior changed in this note. Device acceptance remains open.

## 2026-12-10 — Align free limits and step-by-step results with the product requirements

- Free collection storage now stops at 50 birds, and Ask AI stops at 1 query per day. The plan comparison, upgrade copy, and FAQ described the older 100-bird and 5-message allowances, and identification was still labeled “2/day”. Those now match the live allowances: 30 photo, 10 sound, 10 step-by-step, 2 custom collections, 50 birds, 20 recordings, 1 Ask AI query, and 1 community post.
- Step-by-step Possible Matches show five birds first, then five more at a time up to 25. See less removes the latest five. Sound results still show the full list.
- Updated product and flow notes. Validation: `npx jest __tests__/identification/possibleMatchesFlows.test.tsx --runInBand` passed (1 suite / 10 tests). Device walkthrough was not run. Backend collection and chat quotas were not changed. Owner unassigned.

## 2026-12-10 — Finish the release card-sound path

- Release still had two playback holes after the Nitro keep rules and the Android start-promise patch. A failed cache download handed `MediaPlayer` the original remote URL, which can sit in `prepare()` with the speaker left on. Cached files were also passed as raw paths; Android playback now uses a `file://` URI. `startPlayer` gives up after 12 seconds and stops the player. A failed download throws `SoundPlaybackError` so the card tries the next URL or shows Sound unavailable.
- The JNI implementation `HybridAudioRecorderPlayer` now has the same `@DoNotStrip`/`@Keep` annotations as its generated spec, and the package loads the library through `NitroAudioRecorderPlayerOnLoad` so the loader is a real Java reference. App ProGuard still keeps `com.margelo.nitro.**` and the no-arg constructor.
- The 9 December `app-dev-release.apk` still fails `scripts/check_android_audio_apk.py` (native library present, player class absent). The 10 December interrupted R8 seeds already list the class, its constructor, and the loader as kept. That is not a packaged APK.
- Validation: `npx jest __tests__/collection/soundPlayback.test.ts __tests__/catalogue/cardSoundPlayback.test.tsx --runInBand` passed (2 suites / 13 tests). `npx tsc --noEmit` passed. `python3 docs/handover/check_docs.py` passed (14 pages / 353 local links). The audio patch matches the edited player sources. No new release APK was built. Device playback remains open. Owner unassigned.

## 2026-12-10 — Signed Android card playback audit

- The existing 9 December dev-release R8 `usage.txt` lists `HybridAudioRecorderPlayer` and `NitroAudioRecorderPlayerOnLoad` as removed. The generated JNI loader constructs the implementation by literal class name; debug success does not verify this release path. Existing Nitro keep rules require a fresh release build; comments now explain this constraint. This evidence applies to the local old APK, not an unknown store artifact.
- Added `scripts/check_android_audio_apk.py` to inspect the actual APK’s DEX class definitions and arm64 library. It correctly rejects the old signed artifact, whose native library is present but Kotlin player implementation is absent.
- Persisted a `react-native-audio-recorder-player@4.5.0` patch: Android must mark the start promise resolved only after `MediaPlayer.start()` succeeds, otherwise exceptions leave the promise pending and card UI stuck.
- During temporary old-release device testing, startup crashed in geolocation `removeLocationUpdates(null)` before cards could be reached. Added an Android hunk to the existing geolocation patch: each one-shot callback removes itself, and only clears the shared field if it still owns it; preserves concurrent requests and existing iOS hunks. This Java change has not been built; the user will build.
- Shared card hook now tracks the latest request synchronously, ignores completion/errors after cancel/blur or a newer play, tries distinct alternate sound URLs, and shows a recoverable error if all fail instead of silently switching off. Sanitized failure metadata (card ID/candidate/error type, no URL/token/audio) uses existing opt-in App Logs. Recording export remains Android `__DEV__` only.
- Explore result cards now explicitly enable AppCard’s speaker control when a sound handler exists; previously `hasSound` alone was insufficient. Existing in-progress Explore map edits are preserved.
- Validation: 3 focused suites / 17 tests passed; TypeScript passed; targeted ESLint had no errors (2 existing-style `no-void` warnings); native patch parsed and clean-source application dry-run passed; patched release Kotlin compiled; handover docs and whitespace checks passed. Build stopped at user request; the user will build the APK. New APK retention/device playback acceptance remains open. Production-keystore device acceptance, iOS physical playback and store rollout are not implied.

## 2026-12-10 — Explore Near You follows Shroom’s selection flow

- Compared Shroom’s Explore Near You with Birdzy and brought over the selection behavior Birdzy was still missing. Birdzy keeps its location-only list, 100 km map, BirdLife IDs and no viewport refetch.
- Selecting a cluster removes that group’s green sightings from the map and draws only the legend purple area (20% `#725481` fill, `#785284` stroke). The area is a ground-sized polygon, so zooming out does not blow it up or clear it. Other clusters stay green and shrink with the map instead of covering the city. A lone bird shows its photo pin inside the area. Tapping the area again, or Clear, restores the green sightings.
- Spotted Now and Year-round show only that group. Year-round’s count is the group size; Spotted Now is how many loaded birds are spotted, with “+” while more pages may match. Pages keep loading until the group has cards (eight extra pages at most). If the current tab has none, the screen switches to the other tab once. The expanded map shows a spinner while the cluster is still being read, then the loaded cards. While a group is selected, further pages load from “Load more results for this selection” instead of scrolling the whole place. A reload with cards already on screen dims the list and shows a spinner. No new route was added.
- Updated explore flow, API/data notes, and the explore README. Validation: `npx jest __tests__/explore --runInBand` passed (25 suites / 150 tests). `python3 docs/handover/check_docs.py` passed (14 pages / 353 local links). Device map selection was not run. Owner unassigned.

## 2026-12-10 — Audit failing sound upload and retain diagnostic copies

- Retrieved the exact WAV from the reported Android cache path using ADB. Python wave/header/signal inspection confirmed standard PCM format 1, 16-bit, mono, 22,050 Hz, 323,584 frames (14.675 seconds), 647,212 bytes; non-silent signal. Copied the original and JSON format report to the connected device’s `Download/Birdzy/`. The reported 422 empty embedding is not evidence of a bit-depth mismatch; backend decoding/resampling/model diagnosis remains open. No backend replay performed.
- Removed best-effort validation bypass in `ai.service.ts`. WAV data/header lengths, byte rate, frame alignment and supported encodings are checked before upload; non-WAV fallback AAC is blocked with a recording error because backend currently accepts only PCM16 WAV. Supported integer/float WAV formats are converted to PCM16; no sample-rate conversion is assumed.
- Extended existing local `saveRecordingForTesting.ts` work to retain the exact validated upload and a JSON report (format, duration, signal statistics, SHA-256) in Android debug builds, in addition to the raw copy. Downloads writes fall back to app-external storage under scoped storage. No automatic external saving in release builds. Reports exclude coordinates/authentication.
- Updated sound QA, API/data guide, flows and handover follow-up. Validation: 13 WAV tests passed; TypeScript passed before final documentation edits. Focused regression: 3 suites / 20 tests passed; docs checker passed (14 pages / 353 local links); `git diff --check` passed. New automatic saving has not been installed/device-tested; manual ADB export of the existing file is verified. Backend/QA owners unassigned.

## 2026-12-09 — Match Plantzy’s full-stage iOS cropper

- The iOS photo cropper uses the full screen width and measured space between the 68pt header and 104pt toolbar. Initial zoom covers the stage without stretching; selection and export coordinates follow layout changes. App-specific export modules, quality settings and dismissal handling are retained.
- Validation: focused crop host, geometry and request suites passed: 3 suites / 25 tests, including a measured iOS stage and native export-bounds regression. Targeted component ESLint completed with no errors (existing inline-style warnings). Native simulator/device visual acceptance and signed builds were not run.
- Updated flow, QA and handover acceptance notes. Physical-device acceptance owner remains unassigned.

## 2026-12-09 — Fix Camera 2-photo review/back loop, mic button, 30-scans badge, release ProGuard audio rules, Rate this Match color, and Explore Map cluster/sound/loader issues

- **Camera & 2-photo review (`CapturePhotoReview.tsx`, `CameraScreen.tsx`):**
  - Show `"Retake photos"` instead of `"Add Another Photo"` when 2 photos are selected (`twoUp`), clearing selected photos and returning to Camera; fixed white-on-white button text in dark mode.
  - Fixed Back navigation infinite loop between 2-photo review and Camera by clearing `selectedImages` and `isAddingAnotherPhoto` on `CapturePhotoReview`'s `onBack`.
  - Removed the top-right microphone icon button from `CameraScreen`.
  - Always show `CameraScanCountBadge` (30 scans circle) for free users (`!isPremium`) on the camera screen.
- **Release Android audio playback (`android/app/proguard-rules.pro`):**
  - Added ProGuard/R8 `-keep` rules for `com.margelo.nitro.**` and `com.imxiqi.rnliveaudiostream.**` so `react-native-audio-recorder-player` and live PCM capture are not stripped in release builds.
- **Bird Details (`BirdDetailsScreen.tsx`):**
  - Updated Rate this Match card background to `SEMANTIC_LIGHT.surface.brand1Accent` / `SEMANTIC_DARK.surface.brand1Accent`.
- **Explore Map (`explore.colors.ts`, `ExploreResultList.tsx`, `ExploreMapView.nativeMap.tsx`, `ExploreMapScreen.tsx`):**
  - Updated selected cluster & map outline colors from orange (`#C7630C`/`#F7B23A`) to Birdzy brand colors (`#785284` light / `#16B6B4` dark).
  - Wired `useCatalogueCardSound` into `ExploreResultList` / `ExploreResultCard` so Sound on/off icons appear and play on Spotted Now and Year-round cards.
  - Cleared stale cluster selection when map zoom level changes by >= 0.75 so zoomed-in clusters do not keep showing an outdated count (`30` → `1`).
  - Hid redundant `isMapDataLoading` spinner and `mapDataError` ("No internet connection") banner once bird data has already loaded (`data.length > 0`).
  - Used `selectedBirdsLifeIds` (exact cluster leaves) when filtering `displayedData` for Spotted Now / Year-round after selecting a cluster.
- Docs: Updated this changelog.
- Validation: `npx tsc --noEmit` and `python3 docs/handover/check_docs.py` run. Physical-device release build verification not run; owner unassigned.

## 2026-12-09 — Fix Step-by-Step location/reset/Update CTA, remote audio playback, Bird Details meatball menu, Rate this Match card, and Sound back navigation

- **Step-by-Step (`StepByStepScreen.tsx`, `home.strings.ts`):**
  - Request location permission and fall back to low-accuracy GPS in `handleCurrentLocation` so tapping Current Location no longer fails immediately as unavailable.
  - Prevent `recentLocations[0]` auto-fill and fallback label after `startFresh` ("Try again") so fields stay empty.
  - Show `"Update"` instead of `"Continue"` on the primary CTA when editing a questionnaire answer (`isEditSession`).
- **Audio playback (`soundRecording.service.ts`, `OtherPossibleMatchesScreen.tsx`):**
  - Download remote `http(s)` bird audio URLs to `RNFS.CachesDirectoryPath` with inferred file extensions before passing to `AudioRecorderPlayer.startPlayer`, and set volume after starting playback, bypassing `AudioRecorderPlayer.swift`'s broken remote `Data(contentsOf:)` / background-thread timer path on real devices.
  - Combine `item?.soundUrls` and `item?.match?.soundUrls` on `TopFiveMatchCard` and only render `SoundPlayButton` when at least one valid sound URL exists.
- **WAV 16-bit PCM normalization (`writePcmWav.ts`, `ai.service.ts`):**
  - Verified live-recorded WAVs (`writePcmChunksToWavFile` on iOS and `RNLiveAudioStreamModule.finalizeWav` on Android) already output 16-bit signed PCM WAV (`audioFormat = 1`, `bitsPerSample = 16`).
  - Added `ensurePcm16WavFile` in `writePcmWav.ts` and wired it into `aiService.identifyBirdSound` for `.wav` files so any non-16-bit-PCM WAV (32-bit float, 24-bit PCM, 32-bit int PCM, or 8-bit PCM) is automatically converted to 16-bit signed PCM WAV before upload.
- **Bird Details (`BirdDetailsScreen.tsx`, `BirdDetailSections.tsx`, `SoundIdentifyScreen.tsx`, `identificationEntry.store.ts`):**
  - Hide `Edit` in the meatball menu for free users (`isPremium` required).
  - Align meatball menu visibility with sibling apps (`Shroom-Ai`): only show `Remove from Collection` when the bird is actually in a collection (`addedToCollectionInSession || isViewingFromCollectionList`), not on unsaved identification results; align Wishlist toggle and hide Move/Add-to-another transfer rows.
  - Fix Rate this Match card background color (`colors.surfaceSecondary`) and add bottom spacing when the sticky Add to Collection CTA is absent.
  - Return directly to `BirdDetails` when navigating back from `SoundIdentify` after tapping "Record this bird's call" from Details.
- Docs: Updated this changelog.
- Validation: `npx tsc --noEmit` and `python3 docs/handover/check_docs.py` run (see results). Physical-device verification not run; owner unassigned.
- Follow-up: Verify real-device audio playback, identification crash reproduction (if still occurring on device), and "Record this bird's call" UX expectation with QA.

## 2026-12-09 — Stop sending startTime/duration on sound identification

- Problem: `POST /core/ai/identify-sound` was receiving `startTime` and `duration` from the crop selection. The reported `422` debug payload showed these fields, and the requester asked that they not be sent. The crop selection was never applied to the uploaded file, so the fields only described a window the backend could not rely on.
- Fix: `coreApi.identifySound` (`src/services/api/features/core.api.ts`) now sends only the `files` part and optional `userLocation`. `aiService.identifyBirdSound` (`src/services/ai/ai.service.ts`) dropped its `crop` argument; callers in `useSoundIdentificationFlow.ts` and `DiagnosisLoadingScreen.tsx` no longer compute or pass it and their unused `MAX_SOUND_IDENTIFY_SECONDS` imports were removed.
- Docs: `FLOWS.md`, `DEVELOPMENT.md`, and `KNOWN_GAPS.md` updated. Behaviour change: the crop no longer limits the audio analysed.
- Validation: `npx tsc --noEmit` passed; `npx jest __tests__/api/coreContract.test.ts` passed (33 tests, contract test updated to assert the request without timing fields); `python3 docs/handover/check_docs.py` run. Device identify test not run; owner unassigned.
- Follow-up: decide on on-device WAV trimming vs. full-clip identification (see KNOWN_GAPS).

## 2026-12-09 — Audit and harden sound-identify audio URI and MIME type handling

- Problem: Audited backend request URL construction and sound-identify file URI handling after backend reported a corrupted URL.
- Fix: Guarded `SoundRecordingService.stopRecording` (`src/services/audio/soundRecording.service.ts`) against non-path sentinel strings (e.g. `"Already stopped"`) so it falls back to `this.recordingUri` instead of producing `file://Already stopped`; normalized local paths in `ensureLocalAudioUri` (`src/services/ai/ai.service.ts`) to always include `file://`, stripped query/hash fragments before extracting filename/extension, and mapped `.mp4` recordings (Android) to `audio/mp4`.
- Docs: No product/setup/flow impact; updated this changelog only.
- Validation: `npx tsc --noEmit` passed; `python3 docs/handover/check_docs.py` passed. Device end-to-end backend test not run; owner unassigned.

## 2026-12-09 — Location names, Sound ID recording lock, crop playhead/button, and Custom Location keyboard

- **Location names everywhere:** Switched `src/features/camera/resolveLocationAddress.ts` to use Explore's `reverseGeocodeAddress` (with Mapbox fallback when `GEOCODING_API_KEY` is blank or Nominatim fails), updated `useIdentificationLocation` to avoid writing raw coordinates while reverse geocoding runs and to re-resolve persisted coordinate labels once per coordinate pair, hid coordinate strings in `IdentificationLocationBanner`, `SoundIdentifyScreen`, and `SoundRecordingCropContent` (also removed dark-mode `<...>` brackets around the place label), and resolved human-readable addresses in `CustomLocationInput`.
- **Sound ID recording location lock:** `SoundIdentifyScreen` snapshots the location state when recording starts and keeps the location toggle visible but disabled (and the granted location card read-only) during `phase === "recording"` so location cannot be changed while recording.
- **Sound crop preview & needle:** Removed the cropped start/end timestamps (`showStartLabel`/`showEndLabel`) in `RecordedSoundPreview`, placed a small (`32pt`) `SoundPlayButton` centered inside the cropped frame in both themes, and replaced the 20–30 Hz JS `usePlaybackPlayhead` state loop with a UI-thread Reanimated `withTiming` (`translateX`) animation so the playback needle moves smoothly without flickering, and pauses playback + hides the needle immediately when dragging the crop frame.
- **Sound ID no-match routing & Figma 8890:125343/125344:** Removed `NoBirdDetectedModal` from `SoundRecordingCropContent` and `DiagnosisLoadingScreen`; `"noBird"` sound outcomes now always route to `SoundNoMatchScreen` (including on retry from `DiagnosisLoadingScreen`). Updated `SoundNoMatchScreen` and `SoundSampleCard` to match Figma `8890:125343` when location is off (omit place from the sample card meta row, bordered rounded location toggle card wired to `handleToggleOn`, and disabled `#D1D1D1`/`#B0B0B0` Try Again button) and Figma `8890:125344` when location is on (bordered location card without raw coordinates).
- **Add Custom Location bottom sheet keyboard & current location:** Kept `<KeyboardAvoidingView>` mounted in `AppSheet` (toggling its `enabled` prop instead of conditionally unmounting/remounting `modalContent` when `customKeyboardBottomInset` changes), guarded `ChangeLocationBottomSheet`'s open effect so background `initialQuery` updates do not reset or refocus the input while open, and added the right-side target icon (`ExploreSearchTargetIcon`/`ExploreSearchTargetIconDark`) that clears suggestions/text and overrides with the resolved current device location.
- Docs: Updated `docs/handover/FLOWS.md` and this changelog.
- Validation: `npx tsc --noEmit` passed; Jest `__tests__/modals/changeLocationRecentlyUsed.test.tsx`, `__tests__/explore/geocodingApi.test.ts`, and `__tests__/explore/locationHooks.test.tsx` passed (3 suites / 43 tests); `python3 docs/handover/check_docs.py` passed. Physical-device visual/keyboard/playback check not run; owner unassigned.

## 2026-12-09 — Fix oversized Sound Library recording-limit banner

- Problem: `RecordingLimitBanner` in Sound Library (`src/features/discovery/components/RecordingLimitBanner.tsx`) rendered `AppImage` with `preferRNImage`, `width: "100%"`, and `aspectRatio: 1340 / 704` without an explicit `height`, allowing React Native `Image` to retain the bundled PNG's intrinsic `704` height and stretch the banner across most of the screen.
- Fix: Moved `aspectRatio: 1340 / 704` onto the `TouchableOpacity` wrapper (`styles.wrap`) and gave `AppImage` explicit `width: "100%"` and `height: "100%"` so Yoga computes the banner height from the available width and aspect ratio without intrinsic image height leaking through.
- Docs: No product/setup/flow impact; updated this changelog only.
- Validation: Jest `__tests__/discovery/recordingLimitBanner.test.tsx` passed (1 test); `python3 docs/handover/check_docs.py` passed. Device visual check not run; owner unassigned.

## 2026-12-08 — Identification sound, permission, recovery and quota fixes

- Added Figma sound on/off toggles over Top 5/match photos with independent touch handling. Details navigation validates species IDs, stops nested detail taps propagating, and omits match blobs; existing capture decode protection remains in place. Native crash reproduction/confirmation is still open.
- Updated recorded-sound copy, removed the redundant light preview heading/no-photo note, darkened discarded crop audio, and prevented delayed playback ticks moving the travel line backwards. **Crop presets remain 9/18/27 seconds.**
- Removed Skip from wizard progress in both new/edit sessions. Error Try again resets to question one, including when an edit flag was retained.
- Sound library classifies collection-linked specimen recordings as Identified and the rest Unknown. Unknown opens a preview with no crop controls; Try again opens the method chooser and Sound reveals crop. Existing direct Crop action remains.
- Two denied native microphone requests persist the Settings recovery state; granting access clears it. Separate configurable lifetime free allowances now default to photo 30, sound 10, wizard 10. Mode-specific limit copy uses existing sheet chrome. New config defaults merge with older cached config. No Firebase deployment performed.
- **Possible Matches retains the full fetched list without See more**, per the final user instruction. The provisional five-at-a-time design is deferred. Existing Pro gates remain after Overview/Family.
- Updated PRODUCT, FLOWS, ENVIRONMENT, API_AND_DATA, QA_AND_OPERATIONS, HANDOVER_60_DAYS, and the specialist sound device QA checklist; Figma references are in PRODUCT/FLOWS.
- Validation: focused Jest **12 suites / 75 tests passed**, including full-list retention, photo sound controls/details payload, mode quota isolation/config changes, crop behavior, and two-denial microphone recovery. TypeScript `tsc --noEmit` passed. ESLint completed with zero errors (warnings remain). Handover checker passed (14 pages / 352 local links); `git diff --check` passed.
- Not performed: native build, physical-device playback/visual comparison, reported crash walkthrough, backend collection-link acceptance, or Firebase publication. Product/design, QA, Firebase and backend acceptance owners remain unassigned in HANDOVER_60_DAYS.

## 2026-12-08 — Top 5 → Bird Details open no longer double-decodes the capture

- Opening Bird Details from photo Top 5 could kill the process (looks like the app “closing”) when Top 5 stayed mounted under a heavy details tree and the hero carousel decoded the full local capture twice (sharp + blurRadius).
- Fix: local `file://` / `content://` / Photos capture slides use a solid dark backdrop plus one `contain` decode with Android `resizeMethod="resize"`; remote captures keep the blurred backdrop. CameraStack navigation omits the full `otherMatches` blob (results remain in `useIdentificationResultsStore`; Back still pops to the same Top 5).
- Docs: FLOWS, KNOWN_GAPS. Validation: focused Jest photo carousel + possible-matches flows **2 suites / 16 tests passed**; handover doc checker passed. Device Top 5 → Details walkthrough not run; owner unassigned.

## 2026-12-08 — Selected area uses the neighborhood place line

- The Explore “Current Location:” value and a tapped map area now use the same label: neighborhood, city, and region when the neighborhood is known (for example “Indiranagar, Bengaluru, Karnataka”). City and region remain when there is no neighborhood. Updated FLOWS.
- Validation: Jest `__tests__/explore/geocodingApi.test.ts` passed (7 tests). Device reverse-geocode of a selected cluster was not run. Owner unassigned.

## 2026-12-08 — Spotted Now and Year-round cards fill the row

- Those tab grids stay two columns. Each card uses equal flex so a full row reaches the right edge, with a 12-point gap. A lone last card keeps a matching empty cell so it stays half width.
- Updated this changelog only. Device grid check not run. Owner unassigned.

## 2026-12-08 — Explore Spotted Now and Year-round follow the earlier map page

- On the Explore map, Spotted Now and Year-round again use the list counts from `codex/explore-near-optimization` (`tabs.spottedNowCount` and `tabs.yearRoundCount`). Switching tabs reloads that seasonal list and leaves the place’s map in place. A selected map area no longer replaces those two counts.
- List requests still send the active tab. The map request is no longer filtered to that tab’s species. Updated FLOWS and API_AND_DATA. Validation: Jest `__tests__/explore/explore.store.test.ts` passed (26 tests); handover doc checker passed. Device tab walkthrough not run. Owner unassigned.

## 2026-12-08 — Sync org and personal-mirror main

- Merged `personal-mirror/main` into local `main` after the remotes diverged. Kept org Explore map behavior (auto-pagination, orange geographic selection, cluster count labels, search label-on-focus with ✕ clear, adaptive result grid). Took personal-mirror Home layout restores (identify/discovery/corner/wizard/tool cards, Other Apps grid, Explore Near You banner fixed height / no font scaling).
- Docs: CHANGELOG, FLOWS (org Explore), DEVELOPMENT (Home layout). Reverted personal-only Explore Near Me doc claims that conflicted with org map behavior.
- Validation: `python3 docs/handover/check_docs.py` OK; `npm test -- __tests__/explore __tests__/home/HomeExploreNearYouSection.test.tsx --runInBand` passed after restoring org Explore tests (25 explore suites + Home banner). Device acceptance not run; owner unassigned.

## 2026-12-08 — Explore auto-load next page on scroll end

- Removed the manual “Load more results for this selection” footer. Explore result lists (including a selected map group) call `loadMore` automatically via FlatList `onEndReached` when the user scrolls near the end; a footer spinner still shows while the next page loads.
- Docs: Explore README, FLOWS. Validation: `npm test -- __tests__/explore --runInBand` **25 suites / 145 tests passed**; handover doc checker passed. Device scroll pagination not run; owner unassigned.

## 2026-12-08 — Explore map UI polish

- Removed the Explore header control that rendered as “?” (invalid Feather `refresh` icon).
- Cluster markers show point-count labels again; selected cluster is solid orange (covers green) and keeps the count.
- Selected area Current Location row reverse-geocodes the cluster center to a place name instead of coordinates.
- Spotted Now / Year-round grid cards use a fixed column width so a lone last-row card does not stretch full width.
- Location search no longer clears on focus; ✕ appears while focused and clears/dismisses on tap.
- Removed the “Map shows the tab species resolved…” partial-membership line under the map.
- Docs: FLOWS, Explore README. Validation: focused Explore Jest **4 suites / 13 tests passed** (`ExploreMapMinimize`, `ExploreLocationSearchBar`, `ExploreMapView`, `wishlistToast`); handover doc checker passed. Device map/search walkthrough not run; owner unassigned.

## 2026-12-03 — Sound ID 60s/crop decisions + library re-crop floor

- Confirmed live-record path already uses **60s max** + compulsory **9/18/27s** crop (≤27s to backend). Hardened crop math so a window never drops below 9s when the source is ≥9s (covers re-cropping an already-cropped library clip). Identify payload clamps to `MAX_SOUND_IDENTIFY_SECONDS`.
- Sound ID Back while analyzing cancels analysis and stays on crop (header + Android Back); phase Back priorities ordered so analyze cancel wins over leave-to-entry.
- Bird Sound Library Unknown open/Crop menu now opens **SoundCrop** after duration probe (blocks &lt;9s). Results/No Match carry `returnTo: AudioGallery`.
- Possible Matches / step-by-step “show more” UI left pending design (not implemented).
- Docs: FLOWS, sound-recording-device-qa, KNOWN_GAPS, QA. Validation: focused Jest sound crop + library probe; `tsc --noEmit`. Device mic/library walkthrough not run; owner unassigned.

## 2026-12-08 — Restore Home screen layout from explore-near-optimization

- Restored the Home UI from `codex/explore-near-optimization`: identify cards, discovery cards, bird corner, wizard banner, tool cards, the Home greeting and Other Apps heading, and the Other Apps grid. Rows stay side by side at a fixed height, titles do not follow the system font scale, and Other Apps stays two columns.
- Kept the later Home behavior on `main`: published apps still load once per session after interactions, and Bird of the Day still opens with `birdId` / `birdName` / `birdImage`. The removed “Add bird manually” string was not brought back.
- Updated DEVELOPMENT. Validation: no Home layout unit tests exist; lints on the restored files were clean and the handover doc checker passed. Device visual check of Home was not run. Owner unassigned.

## 2026-12-08 — Restore Explore Near You home banner layout

- Restored `src/features/explore/components/HomeExploreNearYouSection.tsx` from `codex/explore-near-optimization` (`25db390`). Home and Catalogue still use this component. The banner is a fixed design height again, copy is absolutely centered, title/button/row text does not follow the system font scale, and the map art stays visible at large font scales. Entry points, button labels, and Explore map/location code on `main` are unchanged.
- No flow, API, or environment change. FLOWS still describes the same banner copy and taps.
- Validation: Jest `__tests__/home/HomeExploreNearYouSection.test.tsx` passed (4 tests). Device visual check of the Home and Catalogue banners was not run. Owner unassigned.

## 2026-12-03 — Flow audit follow-through (stack, perf, post-auth, profile)

- Beyond navigation-only fixes: identify now **resets** Camera stack to results-only (`resetCameraStackToResults`) so Back no longer resurfaces CameraMain with stale capture.
- Returning users who already completed post-auth go to **MainTabs** instead of replaying slides.
- Complete Profile Continue persists name/age/gender/country via `updateProfile` (Skip still bypasses).
- Home published-apps fetch runs once per session after interactions (less focus thrash).
- BirdDetails mounts report/collection/upgrade overlays only when opened.
- MainTabs `backBehavior="history"`; Explore map + Settings main use `usePopParentStackOnBack`.
- Docs: FLOWS, QA_AND_OPERATIONS, KNOWN_GAPS. Validation: `tsc --noEmit` passed; focused Jest for identify reset, post-auth skip, MainTabs backBehavior passed. Device acceptance not run; owner unassigned.

## 2026-12-03 — End-to-end flow audit fixes (auth → identify → back)

- Audited auth bootstrap, identify/sound, tabs/overlays, back navigation and tests. Fixed highest-impact smoothness/reliability issues:
  - Auth `_hasHydrated` uses `setState` so RootNavigator subscribers see hydration.
  - Guest refresh recovers stale `guestId` (`Guest Not Found`) by recreating once (same as guest login).
  - Continue-as-guest timeouts invalidate in-flight guest login; late success cannot silently authenticate; already-landed sessions still proceed. Guest nav delay default lowered to 150ms.
  - RootNavigator session-loss gate resets protected roots to Onboarding when auth clears after bootstrap.
  - Delete account lands on Onboarding (aligned with logout).
  - DiagnosisLoading cancels analyze on blur / Android Back / Go Back so late results cannot replace after leave.
  - Possible Matches + Sound No Match: Android Back closes ⋯ menu first.
  - Camera stack `initialRouteName=CameraMain`; tab bar hide list includes SoundNoMatch / BirdDetails / crop / gate.
- Docs: FLOWS, QA_AND_OPERATIONS. Validation: focused Jest **6 suites / 9 tests passed** (guest recovery, guest epoch, camera entry, diagnosis cancel markers, results menu back, backHandlerFocus); `tsc --noEmit` passed; handover doc checker run with this change. Native/device acceptance not run; owner unassigned.
- Still open (audit, not fixed here): BirdDetails mount weight, Home focus thrash, photo/sound stack reset to results-only (Back still may land on CameraMain), root-tab Android exit policy, returning users replaying post-auth slides, CompleteProfile not saving profile.

## 2026-12-02 — Sound note card shows after Continue (including empty)

- After Save recording → note popup → Continue, Possible Matches and Sound No Match now always show the Figma note field (8913:91056 / 10196:67341). Empty notes keep the white bordered card with “Add a note here”; filled notes show the text. Tap opens the existing Add note popup to edit.
- Docs: FLOWS. Validation: TypeScript/lint on touched files; device visual not run; owner unassigned.

## 2026-12-02 — Guest login recovers from stale guestId

- Continue as guest failed when a persisted/invalid `guestId` hit `POST /auth/guest-login` (`Guest Not Found`, HTTP 500). Store now clears that id and retries once with `{}` to create a new guest. Guest response mapping requires `token` / `guestId` / `guest`. `resetToPostAuthOnboarding` uses the root navigation ref (or walks parents) so AuthStack/Onboarding both reach PostAuthOnboarding.
- Docs: API_AUTH, FLOWS. Validation: probed live `birds-api` empty body → 200, bad guestId → Guest Not Found; Jest `guestLoginRecovery` passed. Device Continue-as-guest walkthrough not run; owner unassigned.

## 2026-12-02 — Remove Add bird manually; 60s sound crop rules; mute sound icons

- Removed the wizard Possible Matches **Add bird manually** CTA and its Catalogue SearchFilter navigation; cant-find copy and Report no matches remain.
- Sound identification recording max is **60 seconds** again. Crop to **9 / 18 / 27s** is compulsory in both themes (no full-recording identify path); identify always sends `startTime` + `duration` (max 27s). Spectrogram retention raised for the 60s window.
- Catalogue/search speaker and Bird Details name speaker start **muted**; tap unmutes. Dark catalogue icons were inverted and are corrected. Bird Details name speaker and Sounds section share one exclusive `playingId` so only one clip is unmuted at a time.
- Docs: FLOWS, QA_AND_OPERATIONS, DEVELOPMENT, HANDOVER_60_DAYS, sound-recording-device-qa. Validation: focused Jest passed for wizard/sound possible-matches filters, sound crop, constants, timer, and 60s recording lifecycle; handover doc checker passed. One unrelated photo Top 5 flow test timed out once under the full suite. Native/device mic and visual mute acceptance not run; owner unassigned.

## 2026-12-01 — Remove play control under Top 5 / sound match View Details

- Sound Possible Matches cards that reuse `TopFiveMatchCard` no longer show a play button below View Details. Timestamp/place metadata remains; Sample / My Recording playback is unchanged.
- Updated `possibleMatchesFlows` expectation and FLOWS. Validation: focused Jest for possible-matches flow.

## 2026-12-01 — Rename mushroom UI/API surface to bird

- Renamed user-facing and public prop/API leftovers from mushroom → bird where they were still showing in identification, report, share, wishlist/collection sheets and Bird of the Day: `ReportModal` variant `"bird"`, `shareBird`, `identifyBird`, `birdId`/`birdName`/`birdImage` props (deprecated mushroom aliases kept), Explore/identify navigations prefer `birdId`, AppSheet add-to-collection payload accepts `birdId`.
- Legacy service/type filenames (`mushroomSpecimen.service`, `mushrooms.types`, `mushroomApiMappers`, etc.) and some internal variable names remain for a later pass; Bird API adapters stay authoritative.
- Docs: FLOWS not behavior-changed; KNOWN_GAPS notes the partial rename. Validation: standard TypeScript `--noEmit` passed after the rename.

## 2026-12-01 — Audit follow-up fixes (navigation, sound, reports, wizard)

- Closed the clear client P1/P2 items from the earlier audit that were still open on local `main`: Explore `BirdSounds` registration (A04); cancel microphone startup/finalization on background (A03); send no-match reports through `sendRatingFeedback` and keep the modal open on failure (A05); classify network/server sound failures as retryable and keep the recording (A06); never invent wizard `0,0` when location is missing (A08); Back from wizard edit cancels without re-submitting analysis (A09).
- Relevant code: `ExploreStack`/`types`, `useBirdRecording`, `classifySoundIdentifyError`, sound crop/DiagnosisLoading error modals, Possible Matches / SoundNoMatch report handlers, `runStepByStepAnalysis`, `StepByStepScreen`, wizard location answer validation. Updated FLOWS, KNOWN_GAPS and QA_AND_OPERATIONS.
- Still open from that audit (not fixed here): A01–A02 catalogue wishlist races, A07 Ask AI send queue, A10–A12 audio-only save / unknown re-id / concurrent delete contracts, A13–A18 feed/explore/catalogue/AI performance-contract items. Device/native acceptance remains open.
- Validation actually run: focused Jest **5 suites / 12 tests passed** (classifier, wizard location, recording background cancel, Explore BirdSounds registration, no-match feedback); standard TypeScript `--noEmit` passed; handover docs checker passed. Native/device/live API acceptance not run.

## 2026-12-01 — Broad performance, navigation and functional audit (report only)

- Audited the current local `main` source after the sound/navigation fixes. Added [18 prioritized findings](../audits/performance-functional-audit-2026-12-01.json): 14 reproduced/source-level functional issues, 3 performance risks and 1 AI context contract check. Updated KNOWN_GAPS, QA_AND_OPERATIONS and HANDOVER_60_DAYS with open ownership and recommended acceptance work.
- Reproduced seven diagnostic scenarios: unregistered Explore BirdSounds route, wishlist A failure erasing successful B, late wishlist rollback after reset, late catalogue response after reset, concurrent recording deletion lost update, skipped wizard location becoming 0,0, and microphone startup completing after background. The temporary diagnostic suite intentionally asserted current bad outcomes and was removed from normal tests. A direct actual StackRouter check independently returned null for Explore BirdSounds navigation.
- Fresh validation: **133 Jest suites / 1,035 tests passed**; standard TypeScript passed; whole-source ESLint **1 error / 987 warnings** (unused Images import in CreatePostScreen.tsx:60). The earlier zero-error result covered changed files only. Existing production source and tests were left unchanged by this audit.
- Performance recommendations are not claimed measured gains. No new native build, installed-app interaction, live backend write, FPS/TTI/heap or purchase sandbox test ran. Owners are unassigned and all new findings remain open. Preserve existing Explore cancellation/cache bounds, result prefetch bounds and restore-request coalescing while addressing them.

## 2026-12-01 — Sound library, identification and navigation functional fixes

- Addressed the reported client issues: recording/listening copy; persistent Unknown delete/rename with a non-overlapping menu and failure handling; library refresh and correct Identified/Unknown destinations; return-to-library context; per-session recording stop-guard/timestamp reset and cancellation races; red crop-marker bounds/layering; recording-preserving detail navigation; Sample / My Recording in unsaved sound details; current-location label/error handling; future-date rejection; catalogue/search/Add-manually Wishlist CTA; carousel pause during list drag/momentum and bounded result rendering/prefetch.
- Registered BirdDetails/BirdSounds in CameraStack so details Back pops to the original sound/wizard/photo results instance instead of reconstructing photo Top 5 in another tab. Focus-scoped the shared Android Back subscriptions. Removed hidden thumbnail decode gates from DiagnosisLoading and sound crop results. Sound results preserve returned image URLs as well as audio URLs. Saving Unknown has a server-backed Undo rather than only dismissing local state.
- Repaired two existing Explore wishlist test fixtures: Toast context mock and callable auth-store selector mock. Production Explore wishlist code was unchanged.
- Language onboarding was explicitly excluded by the user; onboarding implementation was left unchanged.
- Relevant code: camera recording hooks/screens/components, CameraStack/navigation types/shared Back handler, BirdDetailsScreen, discovery gallery/actions/menu/calendar/wizard/store, recording fields on compatibility types. Updated FLOWS, API_AND_DATA, QA_AND_OPERATIONS, KNOWN_GAPS, HANDOVER_60_DAYS and the existing sound-recording-device-qa guide (including stale 60-second guidance).
- Validation actually run: full Jest **133 suites / 1,035 tests passed** (`--runInBand --watchman=false`); standard TypeScript `--noEmit --pretty false` passed; scoped ESLint on changed TS/TSX **0 errors / 163 warnings** (inline-style/no-void/dependency and existing style warnings remain); changed TS/TSX formatted with installed Prettier; `git diff --check` passed; handover checker passed **14 pages / 348 local links**, with the existing optional sibling-repository note.
- Regression coverage includes second recording/30-second finalize, cancellation during asynchronous startup/finalization, focus/blur Back registration, sound-recording context in detail navigation, carousel pause/resume, isolated persisted delete/rename and failure recovery, disabled future dates, and empty-library theming/actions.
- Figma references inspected: [recording status](https://www.figma.com/design/wkpRZxcGSwbl6nOU2VvESd/Bird-Identifier-App?node-id=8890-125340) and [sound-match detail](https://www.figma.com/design/wkpRZxcGSwbl6nOU2VvESd/Bird-Identifier-App?node-id=8890-125361). No static design assets were changed or downloaded.
- Unresolved follow-up: one connected Android phone had no Birdzy package installed; no iOS simulator was booted. Native build/install, physical microphone/export, actual track geometry, gesture recovery, live gallery PATCH/delete/rename/Undo acceptance and release FPS remain **unverified**, owner unassigned. No production/server/store fix or deployment is claimed. Gallery rows without specimen references, specimen-wide rename semantics and audio-only/no-image Unknown saves still need backend contract acceptance. Existing backend/map/store/chat gaps remain open.

## 2026-12-01 — Sync origin/main into birdzy-identification-figma

Merged `origin/main` (`1dba145`, Explore Near You optimization + Ask AI photo reply fields) into `codex/birdzy-identification-figma`. Kept Top 5 / capture / wishlist-toast docs and behavior; Explore list now uses shared `useExploreWishlist` with toast success/error feedback instead of alerts. Conflict markers cleared. Native/device acceptance still open.


## 2026-11-24 — Shared crop and two-photo capture

- Applied Mushroom-style light/dark crop, vertical one/two-photo review and Add Another Photo replacement/cancellation handling. Added BirdCrop native edited-JPEG exporter, kept existing multi-image API and added submit/busy guards. Birdzy's closer-photo popup has no illustration and shows only once per install after Add Another Photo; its seen flag survives account changes. Updated flow, source, setup, data, QA and handover docs.
- Validation: 12 focused Jest suites / 58 tests passed; diagnostic TypeScript bundler-resolution check passed; scoped ESLint zero errors / 31 warnings. Android module Kotlin compile, Swift syntax parse and native autolinking inspection and pod installation passed. Full app/iOS builds, device visual/EXIF/export and live backend acceptance not run; owner unassigned. Native pod setup result recorded in the capture guide.


## 2026-11-24 — Top 5 database image autoplay

- Top 5 match cards display all available database/reference image URLs from the match payload (including nested match.imageUrls/images and defaultImageUrl). Rockzy/Shroomzy resolve database filenames using the existing storage URL helper. Uploaded identification photos and local file/content/Photos URIs are excluded. No sample images or static species image lists are added. Each 100pt image carousel advances every four seconds and wraps; touching/dragging/pressing that carousel stops automatic movement for that card until its image list changes. Manual swiping and details/wishlist actions remain available. Single-image cards stay still; failed images are removed independently and all-failed/empty sets show No image. Autoplay pauses off-screen/on background and is disabled for reduced motion.
- Validation: carousel/helper plus available affected card/flow Jest regressions passed (3 suites / 15 tests). Targeted lint completed with existing screen/card warnings and no errors. Handover documentation checker passed (14 pages, 312 local links). No native builds or device tests run.
- Follow-up: On iOS and Android, identify a subject whose match has multiple database photos; confirm each Top 5 card cycles every four seconds, then swipe/touch a carousel and confirm it stays manual. Verify Light/Dark, details/wishlist navigation, background/foreground, leaving/returning, System reduced motion, one/zero photos and broken URLs. Live API/database contents and device gesture/visual acceptance are unverified; owner unassigned.


## 2026-11-25 — Step-by-step uses caller answers (no static test body)

- Confirmed `archetypeService.stepByStep` forwards the caller body (wizard location/date/size, or Near You discovery coords). The temporary Malaysia test override (`lat` 3.7 / `lng` 101.7, fixed date and sizes) is not present on this branch.
- Renamed the unused-looking `_body` parameter to `body` and noted that no fixed test location may be substituted.
- Affected: `src/services/archetype/archetype.service.ts`. FLOWS already describe forwarding real answers.
- Validation: `__tests__/api/coreServices.test.ts` (step-by-step forward case). Device retest open — reload the JS bundle if an older build still posts the Malaysia body.

## 2026-11-23 — Explore target icon detects the current city

- Before:
  - `useExploreLocation.attempt()` returned early whenever a location had been set. The first automatic fix sets one, so the search-bar target icon (`retryLocation`) did nothing after load.
  - The device label was hard-coded to “Current Location”.
- `attempt(force)`: `retryLocation` (target icon and retry button) now forces a fresh device read. Automatic and app-foreground attempts keep the old behaviour.
- After the fix, `reverseGeocodeAddress` replaces “Current Location” with “City, Region”. The label is shown on the right of the “Current Location:” card and in the search bar. The update is skipped if the user picked another place meanwhile, and the placeholder is kept on failure.
- `reverseGeocodeAddress` (Explore) now falls back to the new `reverseMapboxCity` (Mapbox Geocoding v6 `/reverse`, types place/locality/district/region, limit 1) when geocode.maps.co is not configured. This mirrors the forward-search fallback. `GEOCODING_API_KEY` is empty in all `.env*` files; `MAPBOX_ACCESS_TOKEN` is set.
- Affected: `useExploreLocation.ts`, `src/features/explore/utils/geocodingApi.ts`, `FLOWS.md`. No env names or values changed.
- Validation: TypeScript is clean for `src/features/explore`. ESLint shows 0 errors (6 existing warnings). Explore tests pass (56/56). Not run on device. The live Mapbox reverse response was not exercised.

## 2026-11-23 — Explore “Selected Area” is teal in dark mode

- The device check showed the legend already matched the Figma values (`#785284` ring, 20% purple fill), but on the dark page it read as black. Design asked for teal `rgba(22, 182, 180, 1)` in dark mode.
- Dark mode now uses a `#16B6B4` ring with a 20% `#16B6B4` fill (`rgba(22,182,180,0.2)`) for:
  - the legend swatch (`selectedSwatchDark`);
  - the map's selected-area circle (`SELECTED_CIRCLE_DARK`).
  - New `EXPLORE_COLORS.selectedStrokeDark`, `selectedFillDark` and `selectedBackgroundDark` keep the two in sync.
- Light mode stays purple (`#785284` ring, 20% `#725481` fill).
- Affected: `explore.colors.ts`, `ExploreMapScreen.tsx`, `ExploreMapView.nativeMap.tsx`. No API change.
- Validation: TypeScript is clean for `src/features/explore`. ESLint shows 0 errors (6 existing warnings). Explore tests pass (56/56). Not re-run on device.

## 2026-11-23 — Explore Near You: header, spacing, search target icon, legend colours

- Follow-up after a second on-device screenshot.
- Header (Figma Top Navigation Bar): 52 high, px12, back in a p8 wrapper. The title is Satoshi Bold 18/24, left-aligned from x=60 (was a larger centred title).
- Spacing:
  - The tab bar no longer adds 8px on top (16 after the location card, as Figma).
  - Tabs are fixed at 32 high (were 40).
  - The card grid starts 16 below the tabs (was 24), with px20 (was 16).
- Map: the Mapbox scale bar is hidden (`scaleBarEnabled={false}`). It sat under the +/− chips and is not in Figma. The Mapbox logo and attribution remain, as Mapbox terms require.
- Search bar: the right-hand icon is the Figma `target-03`, 24px, `#5D5D5D` light / `#D1D1D1` dark, via new `ExploreSearchTargetIcon(Dark)` copies. Tapping it calls `retryLocation()` to go back to the device location (`onUseCurrentLocation` prop on both the collapsed and expanded bars). The × clear button now shows only while typing.
- Colours (`explore.colors.ts`):
  - `selectedStroke` `#402122` → `#785284`. The legend's “Selected Area” swatch was nearly invisible in dark; it now matches Figma.
  - `activeTab` (light) `#402122` → `#785284`, per Figma. Dark still uses `textBrand`.
- Affected: `ExploreMapScreen.tsx`, `ExploreTabBar.tsx`, `ExploreResultList.tsx`, `ExploreMapView.nativeMap.tsx`, `ExploreLocationSearchBar.tsx`, `explore.colors.ts`, `explore/assets/index.ts`, and the new `icons/target-search(-dark).svg`.
- Validation: TypeScript is clean for `src/features/explore`. ESLint shows 0 errors (6 existing warnings). Explore tests pass (56/56). Not re-run on device.

## 2026-11-23 — Explore Near You layout matches Figma 9376:267165

- Compared against an on-device screenshot (Android, dark). The Figma frame lists light-token fallbacks over a dark page, so the dark colours follow the existing dark tokens.
- `ExploreMapScreen`:
  - The search bar and filter moved **out of the map overlay** into their own row (px20, pt8, gap 8, raised `zIndex`). The filter is a 48px circle with a 24px icon.
  - The map is a card: 20 side margins, 8 top, `aspectRatio: 2` (was a full-width 280px block), radius 12, 1px Border-0, clipped.
  - Legend: centred, gap 8, 6px dot separator, Body/14 Regular `textPrimary`.
  - “Current Location:” card: radius 12 (was a pill), p12, gap 12. The label is `textSecondary` and the value is `textPrimary` Regular, right-aligned (was semibold, left).
  - 16px before the tabs; tab margin 20 (was 16).
  - The `EXPLORE_SCOPE_DESCRIPTION` note (“Map filters affect activity within 100 km…”) is no longer rendered. The string still exists.
- `ExploreMapView.nativeMap`:
  - Controls are 32px chips (were 40), with +/− at 7/7 top-left and locate/expand at 7/7 bottom-right (were top 64 / 8).
  - The expanded map keeps +/− at top 64 below its overlaid search bar.
- `ExploreLocationSearchBar`:
  - 48 high (was 44), gap 12, 24px pin icon, Satoshi Regular 16 with −0.16 spacing.
  - Border-0 instead of the purple `EXPLORE_COLORS.searchBorder`. Dark fill is `#091421`.
  - The suggestions dropdown is now absolutely positioned 56 below the bar, so it overlays the map instead of pushing the layout down.
- Result cards and the expanded “Birds in This Area” cards: the common name is the title, the scientific name the subtitle, falling back to the scientific name as title.
- Not done:
  - The Figma sound button on Explore cards. Explore results carry no sound URLs.
  - White card and star surfaces from the light-token frame; cards stay on the dark card style.
- Affected: `ExploreMapScreen.tsx`, `ExploreMapView.nativeMap.tsx`, `ExploreLocationSearchBar.tsx`, `ExploreResultList.tsx`, `FLOWS.md`. No API change.
- Validation: TypeScript is clean for `src/features/explore`. ESLint shows 0 errors. Explore tests pass (56/56). Not re-run on device after the change.

## 2026-11-23 — Feed limit sheet: “Go pro” rendered at title size

- “Go pro” in the feed limit title rendered at body size. The atom `Text` re-applies its default body typography and line height to nested spans, overriding the parent's 28/36. The nested span now repeats `feedLimitTitle` (Satoshi Bold 28/36) along with the `textBrand` colour.
- Affected: `AppSheet.tsx`. Validation: TypeScript is clean for the file; ESLint shows 0 errors. Not run on device.

## 2026-11-23 — Feed daily post-limit sheet matches Figma 9406:7158

- `AppSheet` `limitReached` with `limitType: "feed"` (Create Post at the daily limit) now renders a dedicated `FeedLimitContent` (Figma 9406:7173):
  - Title “Get unlimited posts daily- **Go pro** now”: Satoshi Bold 28/36, centred, max 315 wide. Only “Go pro” is in `textBrand` (Text & icon-Brand 1: `#725481` light / `#009DA7` dark). Before, it used the orange `MUSHROOM_COLORS.ACCENT_ORANGE` mushroom-app accent on “Go pro+ now”.
  - Description “As a free user, you're allowed to create one post daily. Go Pro for more posting options!”: Satoshi Regular 14/20, `textSecondary`, 4px under the title.
  - CTA 24px below: 44 tall, 16/10 padding, radius 24, Satoshi Medium 16/24, `primaryCTA` fill. Before: min 50, 16px vertical padding, bold. The label still comes from the selected plan (`getSubscriptionCtaLabel`, e.g. “Get 7 Days Free Trial”).
  - Side padding is 12 (Figma 351 content width).
- The feed copy is defined in `AppSheet` (`FEED_LIMIT_COPY`), because `SUBSCRIPTION_CAROUSEL_ITEMS` id 7 is also used by onboarding and upgrade surfaces. Those keep their existing text.
- Unchanged: the supplied full-bleed background/illustration art (`unlimited posts.png` dark, `feed_popup_bg.png` light), the shared 28px close chip (Figma: 24px Surface-Secondary/Border-0), and all other limit types.
- Affected: `AppSheet.tsx`. No API change.
- Validation: TypeScript is clean for the file. ESLint shows 0 errors (42 existing warnings). Sheet/limit/subscription tests pass (52/52). Not run on device.

## 2026-11-23 — Feed “Delete post” popup matches Figma 9406:7136

- `AppModal` type `deletePost` (Feed and Post Details), following Figma 9406:7139/7140/7141:
  - Icon: 64px trash with an 8px gap to the title. Dark uses the teal Figma `DeleteAccountTrashDark` vector (was the purple `trash_dark.png` at 48px in a 72px box); light uses `trash_light` at 64px.
  - Title: Satoshi Bold 20/28, centred, `textPrimary`.
  - Buttons: 32px below the title, 12px apart.
    - Primary label “Yes, Remove” → **“Delete”**. 16/12 padding (48px tall).
    - “No, Thanks”: 16/10 padding (44px), Border-0.
    - Both are radius 24, Satoshi Medium 16/24 (was semibold label style, radius 30, both 48px).
  - Popup frame: 20px content padding. The close control is a 24px chip 16 from the top/right: dark `#091421` / `#333` with a `#D1D1D1` X, light `#F6F6F6` / `#E7E7E7` with a `#5D5D5D` X.
- The Figma frame uses light-mode tokens over a dark screen (purple icon and button, white “No, Thanks”, invisible title). The dark colours follow the already-approved dark delete/remove popups. The CTA keeps the shared dark teal primary, now without glow.
- `deleteCollection` is unchanged; it shares only the old styles.
- Affected: `AppModal.tsx`. No API change.
- Validation: TypeScript is clean for the file. ESLint shows 0 errors. Modal/feed tests pass (17/17). Not run on device.

## 2026-11-23 — Scanning Tips: Gallery-granted trigger and X → Gallery

- Implements the two missing parts of Figma dev note 8830:1773.
- (a) `CameraScreen` opens Scanning Tips immediately when Camera is denied and Gallery permission is granted (`checkStoragePermission`).
  - “Camera denied” means an Allow Access or Go to Settings inline screen is showing and no native dialog is open.
  - It uses the same once-per-install `HAS_SEEN_CAMERA_TIPS` flag as the Camera-granted trigger, so Tips are shown once in total.
- (b) `CameraTipsModal` gets an optional `onCloseButtonPress` for the X button only (defaults to `onClose`). `CameraScreen` uses it to close Tips and call `openGallery()` when Camera is not granted. Backdrop and “Understood” only close.
- Note: on Android 13+ `checkStoragePermission` always reports granted, so (a) applies to every Camera denial there.
- Affected: `CameraScreen.tsx`, `CameraTipsModal.tsx`, `FLOWS.md`. No API change.
- Validation: TypeScript is clean for the changed files. ESLint shows 0 errors. Birdzy camera tests pass, including the 4 permission-flow tests. The one existing failure, `cameraIdentifyReview.test.tsx`, renders `CameraIdentifyReview` without a `ThemeProvider` and is unrelated to these files. Not run on device.

## 2026-11-23 — Camera permission flow checked against Figma 8558:25287

- New `__tests__/camera/identifyCameraPermission.test.ts` encodes the Figma rules for `identifyCameraPermission.helpers.ts` (4/4 pass):
  - Case 1 (deny → Allow Access → native again → deny → Go to Settings);
  - Case 2 (visit 1 deny → Allow Access; visit 2 native → deny → Go to Settings; visit 3+ Go to Settings);
  - OS-blocked → Go to Settings;
  - iOS: one native dialog, then Go to Settings. That is an OS limitation, so iOS has no Allow Access step.
- Scanning Tips: shown once (`HAS_SEEN_CAMERA_TIPS`), only after camera permission is granted. This matches the dev note.
- Not implemented from the dev note:
  - (a) open Scanning Tips immediately when Gallery permission is granted while Camera is denied;
  - (b) closing Tips with X auto-opens the Gallery sheet. `handleTipsClose` only closes.
- No app code changed. Not run on device.

## 2026-11-23 — Delete Account popup: Figma trash icon in dark mode

- `DeleteAccountConfirmation` (Settings → Delete Account) used the purple/yellow raster `trash_dark.png` in dark mode.
- Dark mode now renders the Figma 9603:38239 “Illustration/ trash” vector at 64×64: a `#16B6B4` bin on a `#072C38` ellipse. It is the same shape as the wishlist icon, but that one uses `#009DA7`.
  - New file `src/assets/dark/figma/delete_account_trash.svg`, exported as `DeleteAccountTrashDark`.
- `SettingsAccountDialog` gets an optional `iconNode` prop. A rendered icon takes precedence over the `icon` image source. Log Out is unaffected.
- Light mode is unchanged (`trash_light.webp`).
- Still on `trash_dark.png`: `RemoveFromWishlistModal`, `RemoveFromCollectionModal`, `AppModal`.
- Affected: `DeleteAccountConfirmation.tsx`, `SettingsAccountDialog.tsx`, `src/assets/index.ts`, the new SVG. No API change.
- Validation: TypeScript and ESLint are clean for the changed files. `verify-dark-assets.js` passes. Not run on device.

## 2026-11-23 — Remove-from-wishlist popup: Figma trash icon in dark mode

- `RemoveFromWishlistConfirmation` (Bird Details, Catalogue, Search) used the purple/yellow raster `trash_dark.png` at 48px in dark mode.
- Dark mode now renders the Figma 9399:158787 “Illustration/ trash” vector: a `#009DA7` bin on a `#072C38` ellipse, at 64×64, with an 8px gap to the title (was 12).
  - New file `src/assets/dark/figma/remove_wishlist_trash.svg` (Figma export with fixed size), exported as `RemoveWishlistTrashDark`.
- Light mode is unchanged (`trash_light.webp`).
- Not changed: `RemoveFromWishlistModal`, `RemoveFromCollectionModal`, `DeleteAccountConfirmation` and `AppModal` still use `trash_dark.png` in dark mode.
- Affected: `RemoveFromWishlistConfirmation.tsx`, `src/assets/index.ts`, the new SVG. No API change.
- Validation: TypeScript is clean for the changed files. ESLint shows 0 errors (1 existing warning). `verify-dark-assets.js` passes. Not run on device.

## 2026-11-23 — Wishlist add works around the backend “Mixed” enum error

- `archetypeService.addWishlistArchetype` handles a backend `Specimen validation failed … is not a valid enum value for path …` error with a new private `addWishlistViaSpecimen` fallback.
  - It loads the archetype details and builds a specimen with `buildMushroomSpecimenAddFromRaw(…, { isIdentified: false, isWishlisted: true })`.
  - It removes every value the server named as rejected, then `POST /core/specimen/add`. If the server names more values, it strips those and retries, up to 5 rounds.
  - Any other error is rethrown as before, so the toast still shows the real reason.
- New `src/services/archetype/specimenEnumSanitizer.ts`: parses the rejected values (including several per message and nested paths) and strips them from a payload without mutating the original.
  - The payload builder is required lazily inside the fallback, to avoid a load-time import cycle (`collection.utils → archetype.service → editMushroomDetails.utils`).
- App Logs: `[Wishlist] add: enum validation, using specimen fallback`, then `… specimen fallback success` (with attempt and removed values) or `… specimen fallback failed`.
- Trade-off: the saved wishlist specimen omits the rejected value (e.g. Besra's “Mixed” flight pattern). The backend fix in `KNOWN_GAPS.md` is still needed.
- Affected: `archetype.service.ts`, the new `specimenEnumSanitizer.ts`, and the new `__tests__/collection/specimenEnumSanitizer.test.ts`. No endpoint or env change; uses the existing `specimen/add` endpoint.
- Validation:
  - New sanitizer tests pass (5/5). Collection, wishlist lifecycle and core contract suites pass (84/84 together).
  - TypeScript: no errors in changed files (the 2 existing `AskAIScreen.tsx` errors remain). ESLint clean.
  - Not run on device. Starring Besra from the Catalogue needs retesting.

## 2026-11-23 — Wishlist failure root cause found (backend enum mismatch)

- Device logcat shows `PUT /core/archetypes/wishlist/add/6a61f6c65db631270434c4b1` (Besra) returning 500. The reason is `Specimen validation failed: flightPattern.0: 'Mixed' is not a valid enum value`.
- The client is correct: archetype id, endpoint, and an empty body as designed. The earlier `custom_id` suspicion is ruled out.
- Logged as a backend item in `KNOWN_GAPS.md`. No app code changed in this entry.
- Also noted: App Logs only collect after logging is enabled in Settings → App Logs (`isEnabled` defaults to `false`). The Metro / `adb logcat` console mirror is the reliable source on dev builds.

## 2026-11-23 — Wishlist failures show the real reason instead of “Failed to add to wishlist”

- Problem: `mushroomsRepository.toggleFavorite` caught every error and returned `false`, so the store and screens could only show the generic add/remove failure toast. The real reasons from `archetypeService.addWishlistArchetype` were lost. Known reasons:
  - “This is already identified, can't wishlist.” (any specimen for the archetype is identified)
  - “This bird is already in your collection. The server couldn't add it to wishlist.”
  - the server `reason`
  - network or HTTP errors
- Fix:
  - The repository now rethrows (still `console.error` + service App Logs).
  - `useBirdsStore.toggleFavorite` keeps the message in a new `lastFavoriteError` field, cleared at the start of each toggle, and still returns `null`.
  - The Catalogue, Search and Possible Matches failure toasts now show `lastFavoriteError ?? <generic string>`.
- Wishlist failures no longer set the store `error`. That field drives list-load UI (the uncommitted Catalogue empty state shows it as “Can't load birds near you”).
- Catalogue App Logs `[Wishlist] catalogue star result` now records `reason`.
- Not confirmed: why the device add fails. One code-level suspect: catalogue card ids come from `getBirdCardId` (`archetypeId → custom_id → _id → id`). If list items lack `archetypeId`, the wishlist PUT and specimen lookup would get `custom_id`. The new toast/log reason will show which case applies.
- Affected: `mushrooms.repository.ts`, `birds.store.ts`, `CatalogueScreen.tsx`, `SearchScreen.tsx`, `OtherPossibleMatchesScreen.tsx`. No API change.
- Validation: there are no TypeScript errors in changed files (the 2 existing `AskAIScreen.tsx` errors remain). ESLint shows 0 errors. Wishlist tests pass (37/37). Not run on device.

## 2026-11-23 — Catalogue star: fill, toast, then open Wishlist

- Requested flow: tap star → star fills → “added” toast → Collection → Wishlist.
- Implementation:
  - The star still fills optimistically through `toggleFavorite`.
  - On an “added” result, `CatalogueScreen` shows the success toast, then calls `navigation.getParent()?.navigate("Collection", { screen: "Wishlist", initial: false })`. This keeps `CollectionMain` under the Wishlist so Back works.
  - Navigation waits for backend confirmation, so the Wishlist (which refetches on focus) already contains the bird.
  - Failed adds keep the error toast, revert the star, and stay on Catalogue. Removing a star is unchanged (confirmation, stays on Catalogue).
- The earlier `[Wishlist] catalogue star …` App Logs diagnostics remain, to help if the tap still produces nothing on device.
- Affected: `CatalogueScreen.tsx`, `FLOWS.md`. No API change.
- Validation: TypeScript is clean for the file. ESLint shows 0 errors and 13 existing warnings (the new hook-dependency warning was fixed). Not run on device. Whether the earlier “nothing happens on tap” symptom remains is unconfirmed.

## 2026-11-23 — Catalogue star: diagnostics for “no wishlist add, no toast, star not filled” (open)

- Reported: tapping the star on a Catalogue card does not add the bird, shows no toast, and the star stays empty.
- Static review found no fault in the code path:
  - `AppCard` star button: top-right with `zIndex 2`, `stopPropagation`; no overlap with the sound button.
  - `birds.store.toggleFavorite` fills the star optimistically before any network call, then always returns “added”, “removed” or `null`.
  - `CatalogueScreen` shows a success or error toast for each of those results. `ToastProvider` has no filtering.
  - The star images are fine: a red outline and a red fill.
  - `__tests__/lifecycle/wishlistCollectionRefresh.test.ts` and `__tests__/api/coreContract.test.ts` pass (37/37).
- Two causes fit the symptoms:
  - (a) the tap never reaches the star on device;
  - (b) the request hangs. `addWishlistArchetype` first resolves existing and wishlisted specimens before the PUT, with no timeout. This alone would not keep the star empty.
- Added diagnostics in `CatalogueScreen` (Settings → App Logs):
  - `[Wishlist] catalogue star pressed`, with archetype id, name and previous state.
  - `[Wishlist] catalogue star result`, with “added”/“removed”/“failed”, duration in ms, and the store error.
  - These sit alongside the existing `[Wishlist] add: …` service logs. No behaviour change.
- Side effect to note: a failed toggle sets `useBirdsStore.error`. The uncommitted catalogue empty-state change reads that as `listError` (“Can't load birds near you”).
- Affected: `CatalogueScreen.tsx`. No API change.
- Validation: TypeScript is clean for the file. ESLint shows 0 errors. Not run on device. Root cause not yet confirmed.

## 2026-11-23 — Dark primary buttons: glow removed everywhere

- `getDarkPrimaryCtaStyle` (`src/design-system/modalTokens.ts`) no longer adds the `#FFAE00` shadow (26%, 12.5 blur, offset 0/2) or Android `elevation: 6`. It keeps only the `#16B6B4` fill and 24 radius.
- This covers every dark primary button built on it: the shared Button/PrimaryButton/AppButton variants, `getPopupPrimaryCtaStyle` popups, subscription, camera review, post-auth and others (about 20 files). Requested by the design owner after the green haze showed under the “Select a collection” Done button.
- The per-button override added earlier today in `AddToCollectionModal` has been removed, since the shared fix makes it unnecessary. `ONBOARDING_CTA_NO_SHADOW` is still in place and has no effect now.
- Not changed: the separate Bird of the Day `#FFDD24` gold glow in `BirdOfTheDayModal.tsx`. Light mode is unchanged.
- Affected: `modalTokens.ts`, `AddToCollectionModal.tsx`, `DEVELOPMENT.md`. No API change.
- Validation: there are no TypeScript errors in changed files. The only errors under `src/` are 2 existing ones in `AskAIScreen.tsx` (already modified before this session), plus errors in the untracked `mushrooms-reactNative/` folder. ESLint shows 0 errors. Not run on device.

## 2026-11-23 — Select a collection: no glow on the Done button

- In dark mode the Done button in `AddToCollectionModal` had the shared CTA glow from `getPopupPrimaryCtaStyle` → `getDarkPrimaryCtaStyle`: `#FFAE00` shadow at 26% opacity, 12.5 blur, Android `elevation: 6`. On the teal fill it showed as a greenish shadow. Figma 9380:111844 has a flat button.
- That button now overrides the shadow and elevation to 0. The teal fill and 24px radius are kept.
- Not changed: about 20 other files still use the shared dark CTA style and its glow.
- Affected: `AddToCollectionModal.tsx`. No API change.
- Validation: TypeScript is clean for the Birdzy file (the only errors reported are in the untracked `mushrooms-reactNative/` folder). ESLint shows 0 errors and 1 existing warning. Not run on device.

## 2026-11-23 — Bird Sound Library Unknown tab: badge, card highlight, Rename/Delete menu

- Figma 9380:111772. The dark colours were sampled from the render.
- “My Recording” badge: dark is `#072C38` with `#16B6B4` text (was pink/brown). 4px vertical padding (was 2), 12/16 Medium. Light colours are unchanged.
- New Rename / Delete menu (`AudioGalleryCardMenu`, Figma 9380:111794):
  - It opens on **long-press** of an Unknown card. Figma has no visible trigger, so long-press was chosen.
  - Size and position: 120 wide, 4px under the card, right-aligned. It flips above the card near the screen bottom.
  - Style: radius 8, gap 4, rows with 12/8 padding, 20px icon, 14/20 label.
  - Dark: `#091421` fill with a `#333` border and a white 7% shadow. Rename is `#D1D1D1`, Delete is `#EF4444`.
  - It is drawn in a transparent Modal so it overlays the following rows. Tapping outside closes it.
  - Rename runs the existing edit flow. Delete opens the existing delete confirmation.
- While its menu is open, the card has a `#01474F` border in dark (theme CTA in light).
- The existing swipe Edit/Delete actions are kept.
- Affected: `AudioGalleryScreen.tsx`, `AudioGalleryCard.tsx`, the new `AudioGalleryCardMenu.tsx`, `home.strings.ts` (`menuRename`, `menuDelete`). No API change.
- Validation: TypeScript is clean. ESLint shows 0 errors: 1 new inline-style warning in the menu, plus the screen's 9 existing warnings. Not run on device.
- QA: check the menu position on Android. `measureInWindow` combined with a `statusBarTranslucent` Modal can be offset by the status-bar height if the app is not edge-to-edge.

## 2026-11-23 — Bird Sound Library matches Figma in dark mode

- Figma 9380:111722. The dark colours were sampled from the render, because the export only lists light fallbacks.
- `AudioGalleryScreen`:
  - Tabs: dark active is `#009DA7` (text and 2px underline), dark inactive is `#D1D1D1`. Before, both modes used brown `#402122` and grey `#5D5D5D`.
  - Tab size and type: 32 high with 12 side padding. Labels 16/24, Medium when active and Regular with −0.16 spacing otherwise.
  - Dark search field fill is `#091421`, with the Border-0 `#333333` border.
  - Spacing: 20 side padding (was 16), 8 above search (was 4), 24 search → tabs (was 12).
  - The dark loading spinner uses the theme CTA.
- `AudioGalleryCard`:
  - Dark play button is `#16B6B4` with a `#091B21` play/pause glyph. Before, it was brown with a white glyph.
  - Dark scientific name and meta are `#D1D1D1` (was `#5D5D5D`).
  - The scientific name is no longer italic, in both modes, as in Figma. Name 16/24, captions 12/16.
  - Text layout: the name group sits at the top and the meta line at the bottom of the 64px row.
  - Unknown-tab cards, the swipe area and the empty thumbnail used light pink `#F5EBEB` in dark; they now use the dark surface. The edit icon is `#D1D1D1` in dark.
- Light colours are unchanged apart from the non-italic scientific name.
- Not changed, no dark Figma for these: the “My Recording” badge (pink/brown) on Unknown cards, and the empty-state “Identify by Sound” button (pink/brown).
- Affected: `AudioGalleryScreen.tsx`, `AudioGalleryCard.tsx`. No API change.
- Validation: TypeScript is clean. ESLint shows 0 errors and 9 existing warnings, none on changed lines. Not run on device.

## 2026-11-23 — Bird size scale: light silhouettes and Figma radios in dark mode

- `size_scale.svg` had `#111111` hard-coded, so the bird silhouettes stayed black in dark mode. Its fill and stroke are now `currentColor`, and both callers pass a colour: `#F6F6F6` in dark (Figma 9380:170241), `#111111` in light, so light mode is unchanged.
  - Callers: `WizardSizePicker` (step-by-step “How big was the bird?”, Figma 9380:170233) and `BirdDetailSections` (collection bird details size scale).
- Step-by-step size radios in dark mode (Figma 9380:170248): selected is a teal `#16B6B4` (`rgba(22, 182, 180, 1)`) 2px ring with a 10px dot, on design request; the Figma render shows `#785284`; unselected is `#D1D1D1` fill with a `#B0B0B0` ring. Before, dark used the theme CTA and Border-0 with no fill. Light is unchanged.
- The size pill radius is now explicitly 24 (Figma Tag/Filter). The border stays `#41EDE9`.
- Affected: `size_scale.svg`, `WizardSizePicker.tsx`, `BirdDetailSections.tsx`. No API change.
- Validation: TypeScript is clean. ESLint shows 0 errors and 7 existing warnings, none on changed lines. Not run on device.

## 2026-11-23 — Step-by-step location suggestions use the Explore search (Mapbox fallback)

- Root cause of “no suggestions”: `WizardLocationSearchField` called the shared `src/utils/geocodingApi.ts`. That needs `GEOCODING_API_KEY`, which is empty in `.env`, `.env.dev` and `.env.prod`, so it returned `[]` without sending any request. `MAPBOX_ACCESS_TOKEN` is set in all three. Only presence was checked; values were not read.
- The field now imports `searchAddressSuggestions` and `geocodeAddress` from `src/features/explore/utils/geocodingApi.ts`. It uses geocode.maps.co when that key is set, otherwise Mapbox Geocoding v6, and returns the same result shape. Superseded requests are cancelled with an `AbortController`.
- Not changed: `ChangeLocationBottomSheet` and other callers of the shared util still use geocode.maps.co only. They return no suggestions until `GEOCODING_API_KEY` is set or they are switched the same way.
- Affected: `WizardLocationSearchField.tsx`, `FLOWS.md`. No env names or values changed.
- Validation: `npx jest __tests__/explore/geocodingApi.test.ts` passes (6/6, including the Mapbox fallback with no geocoding key). TypeScript is clean. ESLint shows the same 2 existing warnings. Not run on device; live Mapbox results are not verified.

## 2026-11-23 — Step-by-step location: suggestions open after 3 letters; Continue above keyboard

- `WizardLocationSearchField` now opens its dropdown as soon as 3+ characters are typed. Before, it only appeared after results came back, so slow, empty or failed searches showed nothing.
  - The dropdown shows “Searching…” from the first keystroke, covering the 300 ms debounce, then the suggestions. If there are none it shows “No matching places”. That includes a failed request or missing `GEOCODING_API_*` config (the env var names are present in all `.env*` files; values not checked).
  - Earlier results stay visible while a new search runs.
  - New strings: `stepByStep.searchingLocations` and `stepByStep.noLocationMatches`.
- Figma dev note 9380:170789: “The continue button should float above the keyboard”.
  - Question view wrapped in `KeyboardAvoidingView`: iOS uses `padding`; Android already uses `adjustResize`.
  - Footer bottom padding is 16 while the keyboard is open, instead of the home-indicator inset.
- Affected: `WizardLocationSearchField.tsx`, `StepByStepScreen.tsx`, `home.strings.ts`, `FLOWS.md`. No API change.
- Validation: TypeScript is clean. ESLint shows 5 warnings of the existing `void` / inline-style kinds. Not run on device.
- Follow-up: device QA on iOS and Android for the dropdown, real search results, and the keyboard lift. If it always shows “No matching places”, check that the build loads `GEOCODING_API_BASE_URL` and `GEOCODING_API_KEY`.

## 2026-11-23 — Step-by-step location question matches Figma

- Custom Location is now typed inline (Figma 9380:170051), using the new `WizardLocationSearchField` instead of opening `ChangeLocationBottomSheet`.
  - The field is a 40px pill: radius 100, 16/8 padding, gap 12. The cursor is teal `#16B6B4` in dark mode.
  - Suggestions use the same `searchAddressSuggestions` search, with a 3-character minimum and 300 ms debounce.
  - The dropdown sits 4px under the field: radius 12, 12 padding, gap 8, rows with 4 padding at 16/24. It shows up to 3 rows (136 tall) and scrolls beyond that. Border-0 outline, with a white 15% shadow in dark and black 8% in light.
  - Pressing search on the keyboard uses the first suggestion, or else geocodes the typed text.
- The Current location pill uses the same Figma pill shape. Before, it had a 12px radius with 20/16 padding.
- Question body: top padding 20 and gap 20 (was 12 / 24). Footer: 20 side padding and 16 top (was 16 / 8).
- Footer button label: “Next” → “Continue”, as in Figma (`stepByStep.next`, used only here).
- Progress header: gap 8 (was 16). Dark track `#091421` and dark fill `#009DA7`. Light colours are unchanged.
- Not done: the Figma footer fade (transparent → `#091B21`). The footer sits below the scroll area, not over it, so the fade would not be visible.
- Affected: `StepByStepScreen.tsx`, the new `WizardLocationSearchField.tsx`, `WizardProgressHeader.tsx`, `home.strings.ts`, `FLOWS.md`. Same geocoding API; no API change.
- Validation: TypeScript is clean. ESLint shows 4 warnings: 2 in the new field (`void` and inline style, the repo's usual pattern) and 2 already in the screen. Not run on device. Typing, suggestions, dropdown overlap on Android, and keyboard behaviour need device QA.

## 2026-11-23 — Step-by-step intro bird: no white box in dark mode

- The “Let’s Find Your Bird” intro used `find_your_bird.png`, which has an opaque white background, so dark mode showed a white box behind the bird.
- Dark mode now uses the new `src/assets/dark/figma/wizard_find_your_bird.png` (300×274, registered as `Images.wizardFindYourBirdDark` and listed in `docs/dark-assets-manifest.json`). It matches Figma 9380:170609: transparent background and a `#072C38` ground shadow. The bird art is unchanged.
- How it was made: Figma's export is only 150×137 and the vector uses about 20 masked layers, so the dark file was made from the light PNG. The white background, including the enclosed gap under the belly, was made transparent, with edge un-blending so no white halo remains. The light `#CCDADC` shadow was recoloured to `#072C38`, keeping its soft edges.
- Light mode is unchanged.
- Affected: `StepByStepScreen.tsx`, `src/assets/index.ts`, the new dark PNG, `dark-assets-manifest.json`, `DEVELOPMENT.md`. No API change.
- Validation: `scripts/verify-dark-assets.js` passes. TypeScript is clean. ESLint shows the file's 2 existing warnings. The result was checked visually on `#091B21` in a preview render. Not run on device.
- Follow-up: replace it with a design-supplied transparent export if one is provided.

## 2026-11-23 — Choose a Method: scan-bird icon is teal in dark mode

- The popup hero used the purple raster `identify_option_icon.png` in both modes. In dark mode it is now drawn from the Figma 9380:171047 “Scan” vectors with `react-native-svg`:
  - `#16B6B4` scan frame with a 2.4 stroke, and a `#16B6B4` bird.
  - A `#072C38` 29.29×17.35 ellipse at the bottom centre.
  - All inside a 64px box, with the 48px scan box 6px above centre.
- Light mode still uses the existing PNG.
- Affected: `ChooseMethodPopup.tsx`. No API change.
- Validation: TypeScript and ESLint are clean for the file. Not run on device.

## 2026-11-23 — Sound results: note pencil and “Recording saved” toast match Figma

- Note text: it was 14/20 italic `textPrimary`. It is now Figma Body/16px/Regular: Satoshi Regular 16/24 with −0.16 spacing, `textSecondary` (`#D1D1D1` dark / `#5D5D5D` light). It shows on one line with a tail ellipsis and doesn't scale with the system font size.
- Note card pencil (Figma 9380:171249, `pencil-edit-01`): it was brand-tinted at 16px. It is now in a 20px frame with the 14.83px glyph, white in dark and `#5D5D5D` in light.
- “Recording saved to Unknown.” toast now follows the Figma “Toast message” in both modes. Before, it was a bordered success banner with an underlined green Undo and a text “×”, 24 from the bottom.
  - Layout: 48 high, 20 from each side (335 wide), 8px radius, 12/4 padding, gap 16. No border. Soft shadow (4,4 / 4 blur / 8% black).
  - Placement: the bottom offset is `max(safe-area bottom, 32) + 12`. Figma's 44 is a 32px home-indicator bar plus a 12px gap. A fixed 44 did not clear the bottom inset on every device.
  - Colours: light uses a `#EBFFF2` fill. Dark uses `rgba(18, 47, 30, 1)` (`#122F1E`), on design request. The message is Satoshi Medium 14/20 `#22C55E` in both modes.
  - Dark actions: Undo and the X are white and the divider is `#333333`, so they stay visible on the dark fill.
  - Actions: a 32px-high Undo button with 8px side padding and 24px radius, Satoshi Medium 14/20 `#091B21`, not underlined. Then a 1×32 `#B0B0B0` divider, then a 20px `#5D5D5D` close X.
  - Undo and close behave as before.
- Affected: `OtherPossibleMatchesScreen.tsx`. No API change.
- Validation: TypeScript is clean for the file. ESLint shows only the file's 10 existing warnings, none on changed lines. Not run on device.
- Follow-up: confirm the dark Undo, divider and X colours with design. Only the dark fill was given; the others were chosen so they stay readable.

## 2026-11-23 — Sound “Add note” popup matches Figma

- `AddSoundNotePopup` now follows Figma 9380:171302 (on 9380:171250).
  - Card: 335 max width, 16px radius, 1px Border-0 outline, `surfacePrimary` fill.
  - Sections: header pt20/pb16/px20 with gap 8, body px20/py4, footer pt16/pb20/px20.
  - Close chip: absolute, 16 from the top and right, 24px. Light: `#F6F6F6` fill, `#E7E7E7` border, `#5D5D5D` X. Dark: Figma dark Surface-Secondary `#091421` fill, Border-0 `#333333` border, white X.
  - Text: title Satoshi Bold 20/28. Subtitle Satoshi Regular 16/24 with −0.16 spacing (was 14/20).
  - Textarea: 100px high, 12px radius, 16px side padding and 10px top/bottom padding, 16/24 text, `#949494` placeholder. Light: `#F6F6F6` fill, `#E7E7E7` border, `#091B21` text. Dark, on design request: `rgba(9, 27, 33, 1)` (`#091B21`) fill, Border-0 `#333333` outline, white typed text.
  - Continue: `#785284` in light and teal `rgba(22, 182, 180, 1)` (`#16B6B4`) in dark, as requested by design. No glow, 10/16 padding, 24px radius, Satoshi Medium 16/24 white.
  - Text in the popup does not scale with the system font size.
- Dark mode was checked against the Figma render. Card `#091B21`, outline `#333333`, and placeholder `#949494` all match. On design request, the dark Continue button is teal `#16B6B4`, not the Figma render's `#785284`. The subtitle is now fixed to Figma `#5D5D5D` in both modes (dark was `#D1D1D1`).
- Kept on purpose: Figma's “Add note” title is `#091B21` on the `#091B21` card, so it can't be seen. The app keeps the title `textPrimary` (white in dark) so it stays readable. The Figma frame should be fixed.
- Light mode: the Continue fill changes from `#725481` to the Figma `#785284`, and the popup now has the 1px `#E7E7E7` outline.
- Affected: `AddSoundNotePopup.tsx`. The shared `TextArea` molecule is no longer used here. No API change.
- Validation: TypeScript is clean for the file. ESLint shows 1 inline-style warning (busy opacity). Not run on device.

## 2026-11-23 — Recorded sound crop: dark location card uses dark tokens

- The Figma crop frame 9380:171315 shows dark mode with light-mode tokens. The heading is `#091B21` on `#091B21`, so it can't be seen. The subtitle is `#5D5D5D` and the location card is `#F6F6F6`. The design owner chose proper dark tokens. The heading stays `textPrimary` (white) and the subtitle stays `textSecondary` (grey 200). In dark mode the location card now uses `surfaceSecondary` (`#091B21`) with a 1px `borderPrimary` (`#333333`) border, 8px radius and `textPrimary` copy. Before, it was hard-coded to `#F6F6F6` / `#E7E7E7` with `#091B21` text. The link stays `#007AFF`. Light mode is unchanged.
- Affected: `SoundRecordingCropContent.tsx`. No API change.
- Validation: TypeScript is clean for the file. ESLint shows only the file's existing inline-style warnings. Not run on device.
- Follow-up: the Figma frame should be fixed to use dark-mode variables.

## 2026-11-23 — Recording timer pill uses teal

- The recording timer pill used the create-button brown (`#402122`), then briefly Surface-brand-1 `#785284`. On design request it now uses teal `rgba(22, 182, 180, 1)` (`#16B6B4`) with white time text, in both themes. Only that fill changed.
- Affected: `RecordingTimer.tsx`. No API change.
- Validation: not run on device.

## 2026-11-23 — Microphone permission icon follows Brand 1 by theme

- The microphone stayed purple in dark mode. It now uses Figma “Text & icon-Brand 1”: `#785284` in light and `#009DA7` in dark. The shadow uses “Surface-brand 2 Accent”: `#C1D8DB` in light and `#072C38` in dark.
- Affected: `MicrophonePermissionPopup.tsx`. No API change.
- Validation: not run on device.

## 2026-11-23 — Microphone permission icon uses the Figma purple

- The microphone glyph was clipped by a white rectangle, so the icon did not stay the Figma purple `#785284`. The clip is removed and the path fill is `#785284`. The ellipse stays `#C1D8DB`.
- Affected: `src/assets/common/icons/microphone-popup/mic.svg`. No API change.
- Validation: not run on device.

## 2026-11-23 — Microphone permission icon matches Figma

- The permission popup was using a raster microphone that did not match Figma 9380:170991. It now uses the Figma ellipse and microphone SVGs in the 64px slot.
- Affected: `MicrophonePermissionPopup.tsx`, `src/assets/common/icons/microphone-popup/`. No API change.
- Validation: not run on device.

## 2026-11-23 — Identify by sound opens the microphone popup first

- Home and other Identify by sound entry points were skipping the microphone popup and opening the recorder. The popup now stays on the current screen. Allow continues to Sound Identify after access is granted. Not Now stays put. An already-granted microphone skips the popup.
- The popup matches Figma 9380:170991: 16px card radius and border, 24px close chip, 20/28 title, 16/24 subtitle, and 16/24 medium button labels. Copy is unchanged.
- Affected: `IdentificationEntryProvider.tsx`, `MicrophonePermissionPopup.tsx`, `FLOWS.md`. No API change.
- Validation: not run on device.

## 2026-11-23 — Identification congratulations adds “Keep going!”

- The milestone sheet still uses the existing title, identified-count line, and Back to Home button. A second subtitle line, “Keep going!”, now sits under the count, matching Figma 9376:243399.
- Affected: `AppSheet.tsx`, `modals.strings.ts`. No API change.
- Validation: not run on device.

## 2026-11-23 — Possible Matches shows the accuracy score

- Each photo match card on Possible Matches now shows the percent and “Accuracy Score”. The percent is `similarityScore` from `POST /core/ai/identify`, already mapped to `accuracy` as 0–100. A match with no score still shows only the name.
- Affected: `OtherPossibleMatchesScreen.tsx`, `camera.strings.ts`. No API change.
- Validation: not run on device.

## 2026-11-23 — Diagnosis loading uses the dark background

- In dark mode the analyzing screen called `AskAIScreenBackground` without `isDark`, so it painted the light sky and white fade over the dark page. It now passes `isDark` and uses the supplied Ask AI night background. Light mode is unchanged.
- Affected: `DiagnosisLoadingScreen.tsx`. No API change.
- Validation: not run on device.

## 2026-11-23 — Ask AI photo falls back when BirdBot chat is down

- Device log on 2026-11-23: an Ask AI photo reached `POST /core/chat` and the server returned 500, reason “The ornithological database is currently unreachable.” Text chat still depends on that database. A photo that hits this 500 now calls `POST /core/ai/identify` and shows the top match. If identify also fails, the original chat error is still shown.
- Affected: `AskAIScreen.tsx`, `API_AND_DATA.md`.
- Validation: not retested on device after the fallback.

## 2026-11-23 — Ask AI chat bubbles match Figma 9403:59208

- Dark user bubbles are `#01474F` with white 14/20 text. Dark AI bubbles are `#091421` with a `#333333` border and `#D1D1D1` 14/20 text. Both use a 20pt radius. Light bubbles are unchanged.
- Affected: `AskAIScreen.tsx`. No API or send-flow change.
- Validation: not run on device.

## 2026-11-23 — Ask AI greeting type matches Figma 9403:59273

- The empty Ask AI heading “Hello, how can I help you?” is 18/24 bold. The subtitle “Choose a question or ask anything about bird.” is 12/16 medium, `#D1D1D1` in dark. The shared title token had been rendering the heading at 24px.
- Affected: `AskAIEmptyState.tsx`. No flow or API change.
- Validation: not run on device.

## 2026-11-23 — Delete collection dialog matches Figma 9399:176896

- Dark delete-collection popup is a 335pt card on `#091B21` with a `#333333` border and 16pt radius. The backdrop is `rgba(0, 0, 0, 0.6)`. The trash illustration is the 64pt teal icon. The title is 20/28. **Yes, Delete** is `#16B6B4` with `#091B21` text. **No, Thanks** is outlined. The close control is a 24pt chip on `#091421`.
- Affected: `DeleteCollectionConfirmation.tsx`. Copy and delete behavior are unchanged. Light mode still uses the existing popup chrome.
- Validation: not run on device.

## 2026-11-23 — Collection options menu matches Figma 9399:177008

- The three-dot menu on a collection is an 8pt-radius dropdown. Rows are 14/20 with 12×8 padding and an 8pt icon gap. “Rename collection” uses secondary text (`#5D5D5D` light, `#D1D1D1` dark). “Delete” and the trash icon are `#EF4444`. Light fill is `#F6F6F6` with an `#E7E7E7` border. Dark fill is `#091B21` with a `#333333` border and the Figma white 7% shadow.
- Affected: `CollectionDetailsScreen.tsx`, `collection.strings.ts`. No API or navigation change. The delete confirmation copy is unchanged.
- Validation: not run on device.

## 2026-11-23 — Duplicate collection name matches Figma 9399:176750

- Typing a name that already exists on Collection (including Identified, Wishlist, and Near You) keeps the Create sheet open. The field border turns `#EF4444`, a 16pt alert icon appears, and the line “This collection name has been used.” is shown at 12/16. Save stays disabled (`#333333` / `#6D6D6D` in dark). The same inline state is used when create fails with a duplicate-key response. Other create failures still toast.
- Affected: `AppSheet.tsx`, `CollectionScreen.tsx`. No API change.
- Validation: not run on device.

## 2026-11-23 — Create collection sheet matches Figma 9399:176742

- Dark Create collection sheet title is “Create new collection” at 20/28. The subtitle matches the frame. The name field is a 48pt pill on `#091421` with a `#333333` border. Empty Save is `#333333` with `#6D6D6D` text. The close control is a 24pt chip on `#091421`. Sheet fill stays `#091B21` and the backdrop stays `rgba(0, 0, 0, 0.6)`.
- Affected: `AppSheet.tsx`, `collection.strings.ts`. No API change.
- Validation: not run on device.

## 2026-11-23 — Near You uses the real step-by-step location

- Collection → Near You opens Catalogue on the Near You tab, which is the intended navigation. The empty “Oops! No birds found.” state came from `POST /core/archetypes/step-by-step`: `archetypeService.stepByStep` ignored the caller and always posted a fixed test body (`lat` 3.7, `lng` 101.7, date 2026-06-26, sizes Small and Medium-Small). It now posts the location, date, and size the caller built. Catalogue Near You and the collection preview build that body from `resolveBirdDiscoveryLocation`.
- Updated API_AND_DATA and KNOWN_GAPS. The client-only `region` field is still omitted from the HTTP body.
- Validation: `__tests__/api/coreServices.test.ts` passed (3 tests). Device log on 2026-11-23: Collection → Near You opens Catalogue, GPS returns `No location provider available` (code 2), and `step-by-step` is not called. The empty state now shows that location message instead of only “Oops! No birds found.”

## 2026-11-23 — Collection dark page matches Figma 9399:176895

- Dark Collection page fill is now `#091421` (Figma surface-secondary). Cards are `#091B21` with a `#333333` border, 16/24 titles, an 8pt photo grid of 64pt tiles, and a Create chip of `rgba(7, 44, 56, 1)` with `rgba(22, 182, 180, 1)` text, matching Figma 9399:176895. The screen title is 20/28. Light Collection colors are unchanged. The shared dark surface token stays `#091B21`.
- Affected files: `src/constants/colorConstants.ts`, `src/features/collection/components/CollectionCard.tsx`, `src/features/collection/screens/CollectionScreen.tsx`. No flow, API, or environment change.
- Validation: not run (no device screenshot against the Figma frame). Owner for a dark-mode Collection visual check is unassigned.

## 2026-11-20 — remove root Dark Mode design dump

- Deleted the untracked root `Dark Mode/` folder (~55MB design source). App dark assets remain under `src/assets/dark/supplied/` and `src/assets/dark/figma/`. Manifest `suppliedAssets` is now a path list; `verify:dark-assets` checks those files exist and fails if `Dark Mode/` returns. Updated DEVELOPMENT, QA, and HANDOVER_60_DAYS.
- Validation: `npm run verify:dark-assets` passed (402 registry references; 46 obsolete paths absent).

## 2026-11-20 — Explore Near You banner description

- Home / Catalogue Explore Near You card description under the heading is now "Discover bird sightings, hotspots, and species around your area." (`EXPLORE_HOME_STRINGS.description`). In dark mode the subtitle uses primary/white text (same as the heading); light mode keeps secondary grey. Dark-mode card/banner fill is `#091B21` (`homeSurfaceDark`), matching other apps. Updated FLOWS and PRODUCT.
- Validation: `HomeExploreNearYouSection` Jest — 4 tests passed. Not run: device visual check of wrap on small phones.

## 2026-11-20 — Appearance picker touch targets

- Settings → Appearance rows nested a touchable `RadioButton` inside a row pressable, so taps on the radio often did not change the theme. Rows now use a single `Pressable` with a non-interactive radio indicator, primary label color, and 52dp row height. `RadioButton` supports `interactive={false}` for the same pattern in Accordion. Settings toggles gained extra hit slop.
- Validation: not run (device). Theme Jest suites not re-run this change.

## 2026-11-19 — show Appearance and enable dark mode

- Settings → Appearance was hidden because `isDarkModeEnabledForApp()` returned false, and a Light Remote Config arm also hid the row and locked the theme. Dark mode is now on for the whole app. Appearance offers Light, Dark, and System on every build. `theme_default` only sets the first theme when the user has not chosen one. A stored Light value with no explicit choice can follow the system default. iOS `UIUserInterfaceStyle` is Automatic.
- Updated product, flow, development, QA, Firebase setup, and theme-experiment docs.
- Validation: 4 theme Jest suites / 15 tests passed; handover link checker passed. Not run: native rebuild, phone/tablet light/dark walkthrough. iOS Automatic appearance is not on an already installed binary until that binary is rebuilt. Owner for device contrast/cropping remains unassigned.

## 2026-11-18 — remove inherited mushroom artwork and dark fallbacks

- Re-audited 308 bundled PNG/WebP files with contact sheets/full-size spot checks. Deleted 46 identified mushroom or obsolete assets, including 44 rasters and both unused legacy subscription SVG backgrounds. Added `docs/dark-assets-manifest.json` and `npm run verify:dark-assets` to prevent broken references, deleted files returning and light assets behind Dark aliases.
- Remapped dark backgrounds, onboarding, cards, banners, quiz/personality, AI avatars, feed and popup artwork to supplied bird/generic resources. Home identify copy is now native/localized; dark onboarding has native illustrations/stats; neutral transparent gift/error art uses shared names rather than fake dark aliases. Quiz IDs remain unchanged, use a generic bird mascot and ignore inherited remote mushroom image overrides. Dark rollout gates remain unchanged.
- Updated development, API/data, QA, handover ownership, specialist asset audit/checklist and scripts guidance. Distinct bird quiz archetype art remains product follow-up, owner unassigned.
- Validation: TypeScript passed; 4 targeted Jest suites / 14 tests passed; dark-asset guard passed (387 registry references, 46 removed files); standalone image routing passed (322 bundled entries); targeted ESLint passed with inline-style warnings; documentation checker and `git diff --check` passed. The broader image-pipeline audit retains its pre-existing SettingsAccountDialog Image/import finding from the earlier check.
- Not run: native builds or phone/tablet acceptance. Full SVG preview could not be completed: local-file browser preview was blocked by browser URL policy; no bypass attempted. Simple existing SVG icons were retained. Native contrast/cropping and SVG fidelity remain open, owner unassigned.

## 2026-11-18 — audit and wire suitable dark assets

- Created `codex/dark-mode` from local `main`. Corrected dark subscription carousel entries, paywall background selection, Home Go Pro, Identify tab, bird-of-the-day header/popup assets and sound-identification popup art. Light variants and rollout gates are unchanged.
- Audited all 59 dark-folder PNG/WebP files visually. Several contain inherited mushroom artwork or white backgrounds; these are explicitly recorded as follow-up in DEVELOPMENT and HANDOVER_60_DAYS. Retained raster paywall background because its SVG uses filters/blending; existing simple SVG icons remain vectors.
- Validation: `tsc --noEmit` passed; theme Jest suites passed (3 suites, 12 tests); standalone `verify-app-image-routing.js` passed (329 bundled entries); documentation checker passed; `git diff --check` passed. `npm run verify:image-pipeline` failed on pre-existing direct Image usage/import in unchanged SettingsAccountDialog.tsx; its chained routing check was run independently and passed.
- Not verified: native builds, phone/tablet rendering, cropping, SVG fidelity, dark contrast. Owner unassigned for artwork replacement and iOS/Android acceptance before enabling the master gate.

## 2026-11-12 — Sound matches header + step-by-step test payload

- Sound Possible Matches header: the ⋯ menu used a fixed-width middle spacer, so it sat next to back instead of the top-right. Middle slot is now `flex: 1` (`OtherPossibleMatchesScreen`).
- Step-by-step kept loading when live wizard location/size produced empty or stalled searches. The temporary shared test body from an earlier uncommitted chat was missing from `archetype.service.ts`. Restored `STEP_BY_STEP_TEST_REQUEST` (`lat` 3.7 / `lng` 101.7, `seenDate` 2026-06-26, `birdSize` `["Small","Medium-Small"]`) for every `stepByStep` call. Wizard loading path skips GPS resolution while that override is active so DiagnosisLoading cannot hang on location.
- Docs: API_AND_DATA + KNOWN_GAPS note the temporary override must be removed before release.
- Validation: source review of prior chat + current call sites. No device re-run of step-by-step or sound matches in this change; Metro was already running on a connected Android device.

## 2026-11-02 — establish the handover documentation baseline

- Added app-specific product, end-to-end flow, development, API/data, environment, QA/operations and release guides with source references.
- Added the 60-day ownership/access plan, known-gap register and documentation-maintenance instructions.
- Added blank dev/prod variable inventories. Existing environment files and credential values are not replaced by this documentation task.
- Preserved and linked existing specialist docs. Source snapshot: `main` / `d82a859`, including uncommitted local work where present.
- Validation for this entry: documentation links, script names, referenced local paths, template values and scope are checked by the handover validation script. No fresh all-app build/device/store/API verification is claimed.

Future fixes must append a dated entry describing behavior, relevant document updates, actual checks and remaining limitations. See [MAINTENANCE.md](MAINTENANCE.md).

## 2026-11-02 — prepare documentation-only publication

- Kept the Explore/core API implementation and other existing application changes out of this documentation commit.
- Marked local-only source references as unpublished paths instead of publishing links to absent source files.
- Revalidated the handover documentation links and blank environment examples.

## 2026-11-04 — Explore missing native Mapbox recovery

- Fixed the import-time crash when an installed binary lacks `RNMBXModule`: the public map component checks native availability before requiring the SDK-backed component. Shows an update message while nearby search/results remain available. Normal linked builds retain the existing interactive map.
- Split SDK-backed rendering into `src/features/explore/components/ExploreMapView.nativeMap.tsx`; documented native rebuild commands and recovery in the feature README and DEVELOPMENT.md. Owner/device acceptance remains open in HANDOVER_60_DAYS.md. No token or environment loading changes.
- Validation: TypeScript passed; both map files passed ESLint; all 30 Explore tests passed (4 suites); handover checker passed. These tests do not prove device map rendering or exercise the new UI fallback directly.
- Native verification attempted: Xcode simulator build of Birdzy-Dev/Debug-Dev failed before compilation because existing pod targets declare unsupported iOS deployment versions (8–13.4 with this Xcode requiring at least 15.0). No simulator was booted. Native rebuild/install and live map/fallback acceptance remain unverified; mobile owner unassigned.

## 2026-11-04 — Explore map POST correction

- User reported GET 404 for map GeoJSON. Compared Shroomzy source and changed Birdzy to POST with undefined body and unchanged bbox/filter query parameters. Preserved cancellation and separate map cooldown. Updated request regression assertions, feature README, API guides and open handover acceptance.
- Validation: all 30 Explore tests passed (4 suites); TypeScript and targeted ESLint passed. Handover link/example checker and whitespace checks passed. No authenticated live Bird POST or device map rendering verified; API/mobile owner unassigned for acceptance. No environment or token changes.

## 2026-11-04 — Explore location search repair

- Audited Explore and compared Plantzy/Shroomzy geocoding implementations. Found the separate geocoding key blank in active/dev/prod settings while Mapbox was configured. Added Mapbox Geocoding v6 forward suggestions when the original provider is unconfigured, following Plantzy's fallback approach. Existing configured primary provider remains preferred; no keys or environment loader changes. Temporary Mapbox results are not cached/persisted.
- Fixed delayed input blur restoring an obsolete selected location label by reading the latest selected label and clearing pending blur timers on selection. Updated feature README, ENVIRONMENT, FLOWS, QA and handover acceptance.
- Validation: live request with configured public token returned HTTP 200 and five Chennai features (credential not logged). All 36 Explore tests passed in 5 suites, including six provider regressions; TypeScript passed. Tests' fake clock was corrected to advance monotonically across cases so shared pacing does not stall later assertions. Targeted lint and documentation/whitespace checks run.
- Device keyboard, suggestion taps, clear/retype, expanded-map selection and nearby refresh remain open for incoming mobile owner (unassigned). No native rebuild/device test performed in this change; existing native build limitations remain separate.

## 2026-11-04 — Birdzy app-wide leftover audit

- Audited the existing known gaps, current routes/services, full Jest suite, TypeScript, app-wide ESLint, image routing and iOS pod setup. Initial full test result was 741 passed/4 failed (68 suites); all four failures were camera test hosts missing the required ThemeContext. Both ordinary and first-foreground test hosts now use the actual light theme.
- Notifications: added persisted account ownership, clearing on account changes/logout, guards for late subscription/refresh callbacks, and hydration protection against another account's saved state. Do not persist transient loading. Replaced no-op list refresh with the existing Firestore fetch service. Regressions cover isolation, same-owner retention, refresh, delayed sign-out results and late hydration.
- Specimen PATCH now preserves explicit empty editable arrays rather than losing requests to clear lists. Immutable/unknown fields remain excluded. Added a contract regression; live backend clearing acceptance is still open.
- Corrected installed app-version reporting through react-native-device-info. Latest/minimum version enforcement still needs a real backend/product contract. Changed the unsupported coupon “Apply” action to honest View Plans navigation; no arbitrary code redemption is claimed. Removed unused AI methods returning mineral facts/unsupported rock diagnosis after confirming no app callers.
- Removed six unused-import lint errors. The initial app-wide lint run also reported 849 warnings (419 inline styles, 240 no-void, 65 hook-dependency, 56 unused variables, 37 bitwise, 28 shadowing, 3 nested components, 1 consistent-this). Those warnings are not suppressed or claimed resolved.
- Raised outdated pod deployment targets to React Native's supported minimum in the Podfile hook. `npm run pod:install` passed (166 pods), and generated pod targets were all iOS 15.1. The pre-existing Hermes xattr cleanup emitted permission warnings but did not fail installation. Native build result is recorded below when complete; pod installation is not device acceptance.
- Updated API, flow, development, environment, QA, known-gap and handover documents. Restored links to Explore files now tracked in the repository, replacing historical docs-only publication caveats.
- Validation: final whole-app Jest run passed 752 tests in 70 suites, including the five notification regressions. Targeted API/collection/notification run passed 43 tests; installed-version regression and camera prompt tests passed. TypeScript and app-wide lint were rerun after the changes; final results follow below. Image pipeline and AppImage routing checks passed. Documentation link/blank-example and whitespace checks passed.
- Remaining acceptance: actual iOS/Android keyboard/location/map flows, Firestore account switching on devices, store price/offer eligibility and live Bird API mutation semantics. Mobile/backend/product/store/QA owners remain unassigned. No push or release performed by this audit.

### Final audit validation / build handoff

TypeScript completed successfully and app-wide ESLint completed with zero errors (`--quiet`; existing warnings remain). Added Mapbox wrapper regressions: both missing-native recovery and linked-native prop forwarding passed (2 tests), in addition to the full 752-test/70-suite run. The last TypeScript run includes the final service cleanup and notification persistence changes; runtime/device acceptance is still separate. Android dev release pre-check passed.

The iOS build progressed beyond the old deployment-target error into native compilation, but no successful build is claimed. The initial unrestricted build was interrupted to reduce resource pressure; the resumed two-job build was stopped when the user said they will run builds. Build and device acceptance are handed back to the user. No release/push performed.

## 2026-11-04 — Fix normal push failing on the personal mirror

- Reproduced the configuration behind the supplied GH013 report: origin had organization and personal push URLs. Organization main was already synchronized; the personal mirror rejected an earlier commit containing Mapbox public `pk.*` values. No secret `sk.*` values found in the inspected current/historical environment files; no values logged.
- Kept origin pointed at the organization repo and preserved the personal repository as the separate local `personal-mirror` remote. No force push, history rewrite, push-protection bypass, app code or token change. Documented local setup and explicit mirror limitations in RELEASE.md.
- Validation: organization fetch, push preview and actual pull/push passed before the change. Standard origin pull/push was rerun after separation; final result recorded below. Documentation checker and whitespace checks run. Explicit personal-mirror publication remains blocked by its historical push-protection finding and was not attempted.

Final verification: `git pull --ff-only origin main` returned Already up to date; `git push origin main:main` returned Everything up-to-date after remote separation. The two documentation updates remain uncommitted; remote configuration is already effective locally.

## 2026-11-04 — eMudhra Apple Firestore security patch

- Previous local FirebaseFirestore: 12.8.0. Added a Firebase 12.19.0 base override and exact FirebaseFirestore 12.19.3 requirement, preserving current React Native Firebase JS APIs and the CocoaPods integration. This is a temporary native override needing native compatibility acceptance, not a tested wrapper major upgrade.
- Initial global 12.19.3 attempt could not resolve the separately versioned Analytics pod; the final base-plus-Firestore-pin approach uses published component versions. Lockfile/dependency verification results are recorded below after resolution.
- No Android App Distribution Gradle plugin references found in the app build configuration; no Android security dependency edit needed for this finding. No app logic, credentials, environment loading or JS package versions changed. Existing unrelated local work preserved.
- Updated environment/release docs, added [app-specific security remediation instructions](../firebase-emudhra.md), and recorded open release ownership/acceptance. Builds, device tests, store uploads and rollout are not run; the user handles builds.

Validation completed: CocoaPods update passed; FirebaseFirestore and FirebaseFirestoreInternal both resolve to 12.19.3; installed Manifest.lock matches the repository lock; Podfile SHA-1/checksum and Ruby syntax passed. Handover link/blank-example validation and whitespace checks passed. No builds/device tests/releases performed. Branch base: `main` at `1ca722a82760236f7b397ad74c33ee2f5bcfb15c` selected after fetching all remote heads and comparing their most recent commits; no default/dev-branch assumption.

## 2026-11-06 — save the identification photo with Add to Collection

- Identification Add to Collection now uploads the user photo to the already-allowed `posts/images` Storage path and stores the public `storage.googleapis.com` URL. Identified, Wishlist, and custom collections send that URL first on `POST /core/specimen/add`. Specimen update is not given image fields. An existing specimen is replaced by a new row so the photo can be stored. Display unwraps a catalogue path glued onto the photo URL.
- Updated [FLOWS.md](FLOWS.md) and [API_AND_DATA.md](API_AND_DATA.md). No Storage rules deploy and no environment or credential change.
- Validation: `npx jest __tests__/collection/userCollectionPhoto.test.ts __tests__/collection/birdSpecimenPayloads.test.ts --no-coverage` passed 2 suites / 12 tests. No device add, carousel, or live API check was run. Owner for that acceptance is unassigned.

## 2026-11-04 — Developer Firebase upgrade handoff

Created [a consolidated five-app upgrade plan](../NATURE_APPS_FIREBASE_UPGRADE_PLAN.md) explaining the iOS security patch, exact Podfile/lock changes, per-app source branches and security commits, conditional Android App Distribution plugin work, production archive routes, tooling caveats and open release/QA ownership. Rechecked current local wrappers, locks and package scripts and consulted the official Firebase advisory. No dependency/application changes or builds performed in this documentation change. Validation: handover checker passed (14 pages, 284 local links); new document links and all five referenced security commit lockfiles checked; git diff --check passed. Store binaries, device acceptance and rollout remain unverified.

## 2026-11-04 — Cursor and Claude security handoff prompts

Added separate copy-ready Cursor Agent and Claude/Claude Code prompts to [the five-app Firebase upgrade plan](../NATURE_APPS_FIREBASE_UPGRADE_PLAN.md). Prompts start with the existing security branches, avoid duplicate/broad upgrades, preserve local work and credentials, distinguish Android plugin use from SDK metadata, and keep user-run builds and release approval explicit. No application or dependency change. Validation: documentation checker, new document local-link checks and whitespace checks passed. Prompts were reviewed as text; they were not executed in Cursor or Claude.

## 2026-11-04 — Generic product-level security brief

Rewrote the upgrade document as a reusable product/release brief at the user's request. Removed app names, code locations, commands, branch/commit details and implementation instructions. Retained the issue, affected platform/service or tooling, patched component targets, validation/release actions and generic Cursor/Claude assessment prompts. Included other technologies to avoid applying native Android conclusions to every framework. Updated the handover index. No application or dependency changes. Validation: documentation checker, document structure/content checks and whitespace checks passed; prompts were not executed and no release status was newly certified.

## 2026-11-04 — Word security brief

Created [the Word version](../eMudhra_Security_Update_Brief.docx) of the generic product/release brief, including separate copy-ready Cursor and Claude prompts. Preserved generic platform scope and removed app-specific/code locations from the deliverable. Validation: final DOCX rendered to four pages and every page visually inspected; title styling, prompt lists, content presence, generic scope and document links checked. No app/dependency changes, builds or releases performed.

## 2026-11-09 — Background and cold-start push notifications

- Added Android data-only FCM display through the existing Notifee channel and aligned Debug and Release iOS APNs entitlements with their signing environments. The scene forwards cold-start notification responses to the installed notification-center delegate. Added data title/body fallback in the foreground and deduplicated the FCM tap listener.
- Updated [QA_AND_OPERATIONS.md](../../docs/handover/QA_AND_OPERATIONS.md) with the payload, signing and device QA cases.
- JS/TS syntax checks and the mocked Android background-handler smoke check passed. Xcode project and entitlement lint passed. SceneDelegate Swift syntax parsing passed.
- The repository-wide TypeScript check and handover link checker passed.
- Open with owner unassigned: signed builds and physical-device delivery and tap validation using the real server payloads. Direct APNs routing remains unverified.


## 2026-11-11 — Duplicate-call lifecycle audit and fixes

Concurrent profile requests share one in-flight result per account and JWT. A finished request cannot restore a replaced account. The visible profile loader also settles when a concurrent silent refresh applies the shared JWT result first. Device POSTs share only overlapping identical account/token/payload requests; settled requests can be retried. Token-refresh subscriptions share one native connection across mounted owners, retain it through JWT rotation, and dispose connections that resolve after cleanup. These guards limit side effects, rather than suppressing normal React state updates.

Collection loading has one pending load per screen/account, no separate mount+focus fetch, no recursive error timers, and no hidden-screen wishlist fetch followed by another focus fetch. A wishlist mutation that arrives while an older collection read is still open refreshes once after that read finishes, instead of keeping the stale counts. Catalogue appends and collection creation acquire synchronous guards. Overlapping likes share one mutation/owner notification. Foreground FCM setup has reference-counted ownership and late-setup cancellation; cold-start routing is consumed once. General API dedup keys include the session and exclude independently cancellable and multipart requests. IAP connection failure can be retried without an old rejection clearing a newer attempt. Existing identify attempt controls and receipt processing guards were inspected and retained.

Updated docs/handover/DEVELOPMENT.md, docs/handover/QA_AND_OPERATIONS.md, this changelog and HANDOVER_60_DAYS. Existing unrelated local Insecto Firestore/iOS work is preserved. No dependency, backend contract or environment change was introduced by this audit.

Follow-up audit: a visible `getProfile` that was abandoned after an account change cleared without resetting `isLoading`, which could leave the loader stuck. Ownership is now per visible load; a superseded or abandoned call clears only its own loader. Added a lifecycle regression for that case.

Validation: `npx jest __tests__/lifecycle --runInBand --no-coverage` passed (10 suites, 26 tests), including delayed wishlist refresh and the abandoned getProfile loader case. `python3 docs/handover/check_docs.py` reported OK (14 handover pages, 289 local links). Physical-device navigation, real push delivery, sandbox billing, release builds and render profiling were not run. QA/release owner remains unassigned; complete the documented acceptance checklist. Changes remain local.

## 2026-11-11 — Explore Near You entry, tabs, empty state and Android location copy

Ported the Shroomzy `fix/explore_bugs` Explore UI fixes into Birdzy (birds wording; Spotted Now instead of Growing Now):

- Home banner: whole panel tappable; "Enable Location" when location is off, "Explore Map" when on; no row counts. Shared [useExploreEntry](../../src/features/explore/useExploreEntry.tsx) + [useLocationPermissionGranted](../../src/features/explore/useLocationPermissionGranted.ts).
- Catalogue: "Explore Near You" pill and map banner above category tabs use the same entry hook; banner hidden while filters are applied; brand orange/yellow outline on the map edge.
- Explore tabs: Spotted Now / Year-round equal halves via [ExploreTabBar](../../src/features/explore/components/ExploreTabBar.tsx).
- Empty state: design wording (default / filtered / wide) and `EmptyState` `appearance="body"`.
- Android first-ask location popup: "Enable Location Access" with "Allow Location"; iOS App Review copy unchanged.

Updated [FLOWS.md](FLOWS.md), [QA_AND_OPERATIONS.md](QA_AND_OPERATIONS.md), [explore README](../../src/features/explore/README.md) and this changelog. No environment or credential changes.

Validation: `npx jest` on the seven new Explore/Home UI suites passed (7 suites / 21 tests). `python3 docs/handover/check_docs.py` reported OK (14 handover pages, 297 local links). Existing broader Explore API suites and device acceptance for Home/Catalogue entry, Android popup and map outline were not run; QA owner unassigned.

## 2026-11-09 — Camera permission copy aligned with Figma

- Compared the identify camera permission flow with Figma (node 8558:25287). Updated the shared camera permission copy in `src/config/strings/modals.strings.ts`: subtitle now reads "To identify birds around you, Birds AI needs access to your camera." and the button reads "Allow access" (sentence case). Used by the inline Allow Access screen and the camera permission prompt that reuses `getCameraPermissionUiCopy()`.
- Permission screen UI now matches Figma 8558:25313 / 8558:25342. New `src/features/camera/components/CameraPermissionGateChrome.tsx` renders the 40px back and flash buttons on top and, at the bottom, gallery (works; disabled while the native dialog is open), a greyed-out shutter (#B0B0B0) and a flip-camera button. Flash and flip are display-only. Screen background is now Figma grey/950 via the new `APP_COLORS.cameraPermissionSurface` (#091B21), and the permission content is centered on the full screen. The old take-photo PNG had a baked-in #111 background, so the inline state uses a new transparent `src/assets/camera/take_photo_illustration.svg` built from Figma 8567:1851 vectors; `CameraPermissionPopup` still uses the PNG.
- Validation: TypeScript has no Birdzy errors (the untracked `mushrooms-reactNative/` folder reports its own errors); ESLint `--quiet` on changed files passed. On a connected Android phone (Birdzy dev, Metro): revoked camera access, denied twice, and checked that Allow access and Go to settings both match Figma; gallery button opened the gallery and back returned to the screen. Not checked on iOS. Jest filtered to "camera": 64 Birdzy tests passed; the 5 failing suites are all in the untracked `mushrooms-reactNative/` folder. Handover docs checker passed.
- Follow-up pixel pass (Figma 8558:25313): `CameraPermissionInlineState` now uses the Figma popup layout exactly — max 335 wide (shrinks on narrow screens), header pt20/pb16/px20 gap 8, footer pt16/pb20/px20, so the text→button gap is 32 (was 16). Explicit Figma type: body Satoshi-Regular 16/24 −0.16 `#D1D1D1`, title Satoshi-Bold 20/28 white, button Satoshi-Medium 16/24 white on `#785284` (new tokens `cameraPermissionCta`, `cameraPermissionTextSecondary`; previously theme primary/`#725481`). Text uses `allowFontScaling={false}` (repo convention) so line breaks match Figma. Content stays centered on the full screen with a symmetric inset from `getCameraPermissionGateContentInset()` so it never overlaps the top/bottom bars on short screens. Re-checked both screens on the Android phone after resetting the denial count; TypeScript/ESLint clean on changed files.
- Still open: the "gallery granted + camera denied → Scanning Tips → close opens gallery" Figma dev-note case is not implemented; iOS allows only one native camera prompt, so Case 1's second native dialog is Android-only.

## 2026-11-11 — Sync org and personal-mirror main

- Org `origin/main` and `personal-mirror/main` had diverged after separate merges (Explore/lifecycle/security on org; UI polish / camera permission on personal). Merged personal-mirror into local main, resolved Explore banner + Bird details title conflicts by keeping org entry/location behavior and identification photo flow while retaining personal responsive banner scaling and `allowFontScaling` polish.
- Updated this changelog. No environment or credential changes.
- Validation: `python3 docs/handover/check_docs.py` reported OK (14 handover pages, 297 local links). Push both remotes to the same tip after the merge commit. Device acceptance not re-run in this sync.


## 2026-11-12 — App-local responsive audit documentation

Added/linked the [Birdzy responsive audit](../audits/responsiveness-2026-11-11/05-birdzy-responsive-audit.md) in this app’s documentation, retaining the original 2026-11-11 evidence and pending runtime verification. Source-link paths were checked after distribution. No application code or configuration changed; no build/device tests run. Named owners and device acceptance remain open.


## 2026-11-12 — Responsiveness implementation batch 1

Started implementation on the existing `feat/responsiveness` branch from `30dcbbf`. Shared Button labels wrap instead of shrinking; BirdSoundRow semantic copy scales and stacks; CameraPermissionInlineState scales and CameraScreen scrolls it within separate camera-chrome/safe-area bounds. CatalogueDetailCarousel uses measured parent width, preserves/clamps its selected page on resize/list shrink and ignores late old-width momentum events. CardImageCarousel reconciles page offsets after resize and native content-size updates, preserves manual-scroll pause behavior and prevents page shrinkage. ScreenContainer backgrounds follow the actual host bounds. No dependency, environment, API, purchase or audio-service contract changed.

Updated DEVELOPMENT, QA_AND_OPERATIONS, HANDOVER_60_DAYS and the audit's dated implementation status. Original audit evidence is preserved as a historical snapshot. Core-detail/home scaling, purchase/legal, tabs, modals/sheets, legacy generic carousels and sound-state height remain open; named Design/Development/QA owners unassigned.

Validation actually run: 8 Jest suites / 25 tests passed (`__tests__/responsive`, accountDialog, birdSoundListItems, soundPlayback, cameraIdentifyReview, captureFrameLayout and SubscriptionPaywallScreen) using `--runInBand --no-coverage`; `tsc --noEmit --pretty false` passed; scoped ESLint on eight changed source files: 0 errors / 20 warnings. New regressions cover 320/393/430 measured-parent widths, page preservation/list shrink, stale-width momentum events and scalable action/sound/permission copy with handler/busy state retention. Native text layout, full app test suite, builds, simulator/device and screen-reader acceptance were not run. Follow-up is the documented per-platform acceptance and remaining audit backlog, not a claim of full responsiveness completion.


## 2026-11-12 — Complete prioritized Birdzy responsive source pass

Continued on `feat/responsiveness` from batch 1; all nine prioritized audit areas now have source fixes. Semantic font opt-outs were removed across home/details/feed/search/filter/post-auth/purchase content, with intrinsic/wrapping controls, cards and details. Home rows and catalogue/search/collection/wishlist/explore/other-app grids share a compact/large-text column policy. Paywall/post-auth layouts scroll, plans stack, financial/renewal/legal text remains complete, and legal/restore/selection handlers are retained. Sound entry/record/no-match/crop and permission/popup content scroll. AppSheet sizes to current window and measured keyboard-avoiding bounds, clamps short windows, and avoids replaying entrance animation on resize. Standalone/legacy modals/sheets, backgrounds, image paging, map dimensions, labeled FABs, search fields and navigation labels received the corresponding responsive changes.

Updated the audit's dated status, DEVELOPMENT, QA_AND_OPERATIONS and HANDOVER_60_DAYS. Earlier audit evidence and batch statuses remain historical; current source completion and unverified visual acceptance are clearly separated. The requester explicitly asked to skip further simulator checks and will handle them. Changes remain local/uncommitted. No API, environment, dependency, billing/audio-service or native source contract changed.

Actual validation: full Jest run: 91 suites / 822 tests passed, one suite / two API payload tests failed. Those same two failures reproduce against extracted clean HEAD `30dcbbf`; the temporary step-by-step service payload is outside this change. TypeScript passed. Scoped ESLint completed with 0 errors / 398 warnings before the final sheet dependency cleanup. New tests cover resize/page preservation, shrinking image lists, scalable long content, stacked pricing, legal/restore callbacks, column policy and short-window overlay bounds. An iOS JavaScript bundle compiled successfully with installed Firebase package-export fallback warnings.

An attempted native iOS simulator build failed in Turf XCFramework copy and missing generated RCTAppDependencyProvider header tasks, before app visual checks. Codegen successfully regenerated the ignored header afterward; simulator work was then stopped at requester direction, and only the temporary QA simulator was shut down. No native build success, visual/device pass, transaction, screen-reader run or release acceptance is claimed. Follow-up: requester executes the documented matrix and reports any remaining device-specific issues; Design/release owners and actual acceptance evidence remain open.

Final handoff checks: production-mode JavaScript bundle compilation completed successfully for both iOS and Android on the final source (`--dev false --max-workers 2`), without launching either platform. Both emitted the installed Firebase package-export fallback warnings; asset copying was omitted for these final code-only checks. The full Jest result remained 822 passed / 2 clean-HEAD-reproduced API failures, and the final reviewed TypeScript check emitted no diagnostics. Handover checker passed (14 pages, 307 local links); the audit's 732 local link targets resolve. `git diff --check` passed. Explicit `allowFontScaling={false}` attributes are absent from src TSX files after the migration. No native/device acceptance is claimed.


## 2026-11-13 — Birdzy identification Figma implementation

Implemented supplied light/dark photo Top 5 cards/location presentation and unbadged-capture/Reference detail-photo designs. Added View Details/new cards to sound and step-by-step Possible Matches while retaining their existing not-found/report/add-manually/edit-answer and audio playback/save/note flows and full result lists. Photo summaries persist locally (20 entries, bounded public names/counts) and integrate with existing App Logs exports/clear. Catalogue-return alternate cards, endpoints, dependencies, environment and quota policy are unchanged.

See [implementation, design references and validation](../identification-figma-2026-11-13.md), [flows](FLOWS.md) and [QA](QA_AND_OPERATIONS.md). Work remains local on `codex/birdzy-identification-figma`, based on responsiveness commit `93f7f5a`. Simulator/device checks were intentionally skipped. QA/release owners, live-backend and signed-build acceptance remain unassigned/open. Actual automated results are appended on completion.

Automated validation (2026-11-13): focused Jest passed 8 suites / 51 tests, including mounted sound/wizard screens and their preserved not-found sections; changed-file lint passed with 0 errors (81 warnings); native Babel/SVG transforms passed for 9 source modules / 8 assets. Handover checker passed 14 pages / 312 links and blank templates; whitespace checks passed.

Final validation (2026-11-13): `tsc --noEmit --pretty false` passed on the final implementation; the unchanged responsiveness baseline also passed. Production iOS JavaScript bundle passed and copied 292 assets. This verifies JavaScript packaging, not a signed native build or device rendering.


## 2026-11-25 — Port Mushroom crop and UI corrections (902ec0b)

- Applied full-photo initial crop, resizable corners and the applicable review, popup/report/menu and saved-photo corrections, adapted to Birdzy native/storage/navigation contracts. Updated the flow/data/QA and owner acceptance documentation where present. No environment or native dependency changes.
- Actual validation: focused Jest passed 8 suites / 49 tests. TypeScript passed with --noEmit --moduleResolution bundler --module esnext. Scoped ESLint has zero errors. Handover checker passed (14 pages / 323 local links). Native builds, device visual/export, live backend and release acceptance not run; owner unassigned. See [port guide](../top5-crop-port-2026-11-25.md).

## 2026-11-26 — Sharp user photos with blurred carousel backdrop

Birdzy user-photo details slides now contain the full sharp photo over its own blurred cover backdrop. Reference photos retain cover rendering. Updated `../top5-crop-port-2026-11-25.md` with behavior and QA. Focused Jest: 7 tests in 2 suites passed; device/native validation not run. Commit and push authorized on 2026-11-26. Device acceptance and owner assignment remain open.
Documentation link check passed (optional sibling portfolio links unavailable). Diff whitespace check passed.

## 2026-11-20 — Supplied dark artwork and onboarding duplicates

- Retained the original root `Dark Mode/` folder and copied matching PNGs byte-for-byte into `src/assets/dark/supplied/`. Replaced dark-only registry routes for onboarding/auth, Home, Ask AI, feed/catalogue/collection empty states, post-auth illustrations, upgrade and permission sheets. Existing light/shared registry routes are unchanged and protected by the asset verifier.
- Removed the extra dark onboarding top illustration overlay; the supplied backgrounds already include artwork. Dark auth uses its full background without the light bird-circle overlay. Light auth keeps its existing split layout. Dark Android tablet slides show native copy. Home dark cards use supplied composite artwork without duplicate icons.
- Updated DEVELOPMENT.md, QA_AND_OPERATIONS.md, HANDOVER_60_DAYS.md and asset provenance/guard documentation. No environment/API change.
- Validation: `npm run verify:dark-assets` passed (395 registry references, 46 obsolete paths absent, retained-source parity and light-route checks); `npm run verify:image-pipeline` passed with its existing SettingsAccountDialog raw Image audit finding; targeted ESLint passed with 0 errors / 44 warnings; `python3 docs/handover/check_docs.py` passed (14 pages, 302 local links; optional sibling portfolio link unavailable); `git diff --check` passed.
- Not performed: native builds or simulator/physical-device render checks. Owner unassigned: complete phone/tablet iOS/Android cropping, copy/CTA, contrast and light/dark switching acceptance in QA_AND_OPERATIONS.md. Earlier local Appearance/settings/radio/accordion changes were preserved.


## 2026-11-20 — Figma dark pagination and teal primary CTA

- Implemented Figma nodes 9373:171149 (selected) and 9373:171150 (unselected) using the existing 8×8 animated pagination circles. Dark selected fill is `#16B6B4`; unselected is the same teal at 20% opacity.
- Added dark-specific app tokens and applied the teal primary CTA fill to the design-system theme, legacy dark theme and onboarding CTA constant. Light CTA and pagination colors are unchanged. No environment/API change. Updated development, QA and handover acceptance notes.
- Validation: loaded actual TypeScript theme modules with the installed compiler and asserted dark CTA/dot values, legacy dark CTA, onboarding dark CTA and unchanged light CTA/dot values; all passed. Targeted ESLint passed without errors or warnings. `python3 docs/handover/check_docs.py` and `git diff --check` passed.
- Not performed: simulator/device render verification or native builds. Owner unassigned: accept animation, contrast and phone/tablet light/dark appearance on both platforms.

## 2026-11-20 — Dark Home surfaces and Figma promotions

- Applied the requested dark wizard background `#072C38` and Identify by Photo background `#0E2230`; selected the supplied dark photo panel. Dark sound identification uses the teal fill and 60% white panel shown in Figma. Light branches retain their existing values/assets.
- Implemented Home Figma nodes 9375:227597, 9375:212474 and 9375:212475: crowned-bird 335×160 offer with native left-aligned headline/timer/teal CTA, teal bordered sticky countdown with pill timers/nest/badge, teal-to-purple Go Pro/premium header with medal, matching Bird of the Day/Ask AI/Library cards, and dark Explore surfaces/map. Corrected the previous Bird of the Day mapping from a 72×72 icon to the 323×272 composite card. Existing countdown state, offer eligibility, navigation and dismiss callbacks remain connected.
- Added `DarkHomePromotions.tsx`, dark-specific Home tokens and local Figma map artwork. Retained original `Dark Mode/` files and recorded new runtime-copy provenance. Updated development, QA and handover acceptance notes. No environment/API change.
- Validation: `tsc --noEmit --pretty false` passed; targeted ESLint returned 0 errors / 34 warnings; dark asset verifier passed (400 registry references, 46 obsolete paths absent, original-copy parity and light-route guards); image-pipeline verifier passed with the existing SettingsAccountDialog raw Image audit finding. Confirmed nonempty local assets and expected banner/card/photo/library/medal dimensions. Documentation checker passed (14 pages, 302 links, one optional sibling portfolio link unavailable); `git diff --check` passed.
- Not performed: native builds, simulator screenshots or physical-device tests. Owner unassigned: complete dark Home promotion/Explore action, geometry and contrast acceptance and Light regression checks on iOS/Android phones/tablets. Figma image inspection and source dimensions do not establish device-render fidelity.

## 2026-11-20 — Shared dark CTAs, Bird of the Day, Catalogue and details

- Implemented Figma CTA nodes 9375:212793 / 9375:212792: shared dark primary fill `#16B6B4`, white medium text, 24-point corners and soft glow; Bird of the Day View details uses the dark surface/border and Refresh retains primary styling. Updated shared buttons, popup helpers, subscription CTA constants/intro, camera Identify and post-auth overrides. Light button branches retain their original tokens.
- Replaced inherited dark semantic cream/grey primary values with the referenced bird palette (`#091B21`, `#091421`, `#072C38`, teal brand/focus colors, white inverse text). Catalogue node 9399:156319 now uses dark card surfaces, teal active tabs, single-line names and 12/16 scientific-name copy. Search node 9399:156329 uses the dark focused fill and teal edge/cursor. Bundled exact Figma search/volume/mute SVGs; play/stop handlers and dynamic species imagery/content remain unchanged.
- Applied Details node 9399:159869 dark surfaces/CTA tokens and reused `SubscribeToPremiumCard` for dark locked-section overlays, with bird-specific native copy and a teal Get Premium CTA. Kept Light overlays, existing premium criteria and navigation. Updated asset provenance, development, QA and acceptance notes. No environment/API change.
- Validation: TypeScript `tsc --noEmit --pretty false` passed. Targeted ESLint completed with 0 errors / 114 warnings. Runtime source assertions compared the entire Light semantic palette/theme and Light detail/card/subscription CTA constants with HEAD and passed; asserted dark surface/CTA/focus values also passed. Dark asset guard passed (400 registry references; 46 obsolete paths absent; Light-route/source-copy guards); Figma SVGs are nonempty, parse successfully and retain intrinsic dimensions inside 24-point render slots. Separate AppImage routing verifier passed. Handover checker passed (14 pages, 302 local links, optional sibling portfolio link unavailable); `git diff --check` passed.
- Combined `npm run verify:image-pipeline` did not pass: its existing SettingsAccountDialog raw Image/import audit finding exits nonzero before the routing stage. This corrects earlier entries that described the audit output as passing; the separate routing check passes. The out-of-scope finding remains open, owner unassigned.
- Not performed: native build, simulator/device screenshots, real audio playback or purchase tests. Owner unassigned: accept shared dark-token consumers, Bird of the Day actions, Catalogue search/play/stop, locked Details navigation and Light regression on iOS/Android phones/tablets. Source checks do not establish rendered fidelity.

## 2026-11-20 — Dark background sweep, bottom tabs, Ask AI and feed/community

- Reviewed Figma nodes 9380:171015, 9380:186844, 9403:59273, 9406:7211 and 9406:7208. References include mixed light/dark styles; applied the requested dark native palette while retaining their layout/artwork and preserving Light branches.
- Standardized plain dark defaults to `#091B21` through semantic surfaces and explicit auth/profile, feed/card, collection/edit, sheet/modal, location-input, subscription retry and tooltip overrides. Kept supplied background images, designed accent panels and the focused search state; camera/media preview backgrounds remain functional media surfaces.
- Updated dark bottom tabs: 16-point side icons, 14/20 labels, full tab-width 2-point teal selection line, 56-point row plus safe area, and 48-point native teal Identify circle using exact locally bundled Figma bird/frame SVGs. Removed the runtime use of a full-screen background as the dark Identify tab icon. Existing tab analytics/reset/measurement and chooser behavior remain connected. Light tab geometry/artwork unchanged.
- Ask AI retains supplied night-sky art at full opacity without the old fade. Feed keeps its header art/dynamic content, with dark cards and teal active tabs/Create label. Community Rules keeps configured scrollable content, existing agree/close behavior and dark native surfaces/teal CTA. Updated developer, QA, acceptance and specialist Feed docs; no environment/API change. Original `Dark Mode/` folder remains intact.
- Validation: TypeScript `tsc --noEmit --pretty false` passed. Targeted ESLint completed with 0 errors / 141 warnings. Source assertions verified plain dark theme/feed/sheet/collection backgrounds, teal tab selection and the distinct focus token; full Light theme and audited Light flow constants match HEAD. Dark asset guard passed (400 registry references, 46 obsolete paths absent, original-copy/Light-route guards); standalone AppImage routing verifier passed. SVG assets are nonempty, parse correctly and preserve intrinsic dimensions in the 24-point scan slot. Handover checker passed (14 pages, 302 local links; one optional sibling portfolio link unavailable); `git diff --check` passed.
- Not performed: native build, simulator/device render or navigation/send/create/agree tests. Owner unassigned: complete iOS/Android phone/tablet dark background, tab safe-area/chooser/reset, Ask AI, feed/details/create, Community Rules and Light regression acceptance in QA_AND_OPERATIONS.md. The existing SettingsAccountDialog image-pipeline audit finding remains open.

## 2026-11-20 — Figma post details and Settings bottom-sheet gallery

- Applied Figma node 9406:7143 as dark-only post-details overrides: compact 52-point header, 8-point author/content gaps, 116-point comment field, 32-point Send pill with disabled styling, 16-point bottom action icons and separate reply header/body rows. Dynamic post/avatar/comment data and existing send/like/share handlers remain in place; Light geometry is retained.
- Added CommentActionSheet with Reply and Copy text from comment/reply More controls, using the existing reply composer and system clipboard. No comment deletion/report endpoint was introduced.
- Added Settings → Previews → Bottom sheets and the typed BottomSheetGallery route. The gallery covers all 15 AppSheet types, all nine limit categories, 50%/70% offer/promotion variants and standalone post/comment action, password, location, removal, plan-selection and plan-switch sheets. A typed Registry and LimitType Record enforce complete registered/limit coverage when types change.
- Added SheetPreviewContext (default false, provided only by the gallery). Preview collection queries use local fixtures; collection create/rename/remove, permission requests/effects and manual location geocoding return before external actions. Other sample callbacks close previews without purchase/account/report/password changes. Pricing hooks may still read plan information. Corrected the Switch Plan dark panel's previously fixed white surface while exposing it in the gallery. Original dark artwork folder remains intact; no environment/API change.
- Updated flow, development, feature-catalogue, QA, handover acceptance and specialist Feed notes.
- Validation: TypeScript `tsc --noEmit --pretty false` passed. Targeted ESLint returned 0 errors / 47 warnings. Executed eight actual extracted preview handlers in an isolated JavaScript context without service/native/network globals: create, rename, notification enable, location enable, both AppSheet collection loaders, standalone geocoding submit and removal all returned/used fixtures successfully. Dark asset guard passed (400 registry references, 46 obsolete paths absent, Light-route/source-copy guards); standalone AppImage routing verifier passed. Handover checker passed (14 pages, 306 local links; optional sibling portfolio link unavailable); `git diff --check` passed.
- Not performed: native build, device/simulator renders, opening every sheet, actual clipboard/comment/reply/purchase/permission tests. Owner unassigned: complete the gallery action-isolation, keyboard/dismissal and post-details acceptance in QA_AND_OPERATIONS.md on iOS/Android phones/tablets in Light/Dark. The pre-existing SettingsAccountDialog image-pipeline audit finding remains open.

## 2026-11-20 — Inactive Home offer and identification sound-control alignment

- Implemented Figma 9375:212476 as HomeFullPriceBanner, reusing the supplied crowned-bird background and native Upgrade to Pro / unlimited features / teal Subscribe now content. Annual price/monthly equivalent use the full-price plan hook and existing formatter; no sample price is hardcoded and unavailable price rows are omitted.
- Dark Home shows this banner when the discount phase is inactive/disabled or the displayed countdown reaches zero. Preserved premium exclusion, dismissal, analytics and full-price navigation (`discount50: false`, plan modal open). Existing Light banner/artwork and active-flag behavior remain unchanged.
- Fixed Figma 9375:213219 dark identification/Bird Details name-sound control: full-width name container with 20-point insets, flexible name copy, non-shrinking 48×48 button at the right edge, `#091B21` fill / `#333333` border and white glyph at its intrinsic dimensions within a 24-point slot. Existing sound availability/play/stop/end logic and Light styles remain unchanged.
- Updated flow/development/feature-catalogue/QA/acceptance notes. No environment/API change; original Dark Mode folder retained.
- Validation: TypeScript passed; targeted ESLint completed with 0 errors / 79 warnings. Executed the actual Home conditional for active-positive, inactive-cooldown, active-zero, inactive-zero and unchanged Light-active cases; all five passed. Source geometry assertions confirmed full-width dark name row, page inset, fixed/non-shrinking 48-point control, dark fill and 24-point icon slot. Dark asset verifier passed (400 references, 46 obsolete paths absent, Light-route/source-copy guards); standalone AppImage routing and handover links/examples passed (14 pages, 307 links; optional sibling portfolio link unavailable); `git diff --check` passed.
- Not performed: native builds/device renders, store-price purchase/navigation or real sound playback. Owner unassigned: complete phone/tablet iOS/Android long-name icon, playback, inactive-banner price/CTA and Light regression acceptance. Existing SettingsAccountDialog image-pipeline audit finding remains open.

## 2026-11-20 — Figma first sound-identification screen

- Implemented dark entry phase from Figma 9380:170994: retained supplied night-sky background and bird/wave artwork, reference hero/copy/location arrangement, removed the extra dark tagline and anchored the 72-point record target with 48-point teal microphone circle near the safe-area bottom. Bundled the exact Figma microphone SVG at intrinsic dimensions within its 24-point slot. Short-screen spacing reduces the reference 100-point top gap when needed.
- Dark location row uses readable dark surface/border with a grey track/white thumb; existing location, microphone permission, start-recording, minimum-duration, live recording, crop and identification handlers remain connected. Light entry and later recording/crop visual branches retained. Original Dark Mode folder preserved; new runtime copies/provenance added. No environment/API change.
- Updated development, QA, handover acceptance and specialist physical-device sound QA notes.
- Validation: TypeScript passed; targeted ESLint completed with 0 errors / 8 warnings. Existing recordingTimer and soundRecording.constants Jest suites passed (2 suites / 8 tests). Confirmed 438×336 hero and 750×1174 background dimensions, nonempty 17.5×21.5 SVG, reference aspect ratios and available-height fit at 812/667/568-point screen sizes. Dark asset guard passed (402 registry references; 46 obsolete paths absent; Light-route/source-copy checks); standalone AppImage routing passed. Handover checker passed (14 pages, 307 local links; optional sibling portfolio link unavailable); `git diff --check` passed.
- Not performed: native build, device/simulator rendering or physical microphone/location tests. Owner unassigned: complete the linked first-screen and sound-device acceptance checklist on iOS/Android phones/tablets. Existing SettingsAccountDialog combined image-pipeline audit finding remains open.

## 2026-11-20 — Figma recorded-sound crop UI

- Implemented Figma 9380:171133 dark crop layout in the shared recorded-sound content/preview: compact title/body spacing without duplicate headings/tagline, duration chips, 100-point rounded spectrogram, full-height red frame and grip handles, teal time endpoints, real session metadata/location and existing sticky Identify CTA. Both crop entry points use the supplied dark popup background.
- Dark begins with the full recording; selecting 9/18/27 seconds creates the existing fixed-length crop, and tapping the selected chip restores full. Dragging still moves the clamped fixed window. Dark preview now uses a tap gesture on the spectrogram with accessible play/pause guidance, replacing the large center overlay. Light keeps its previous default, overlay play control and crop geometry. Actual recorded spectrogram columns remain dynamic; no sample recording image replaces audio data.
- Bundled the exact Figma grip SVG at intrinsic dimensions and recorded provenance. Existing playback/trim/identification services, microphone logic and recording controls remain connected. Updated developer, QA, specialist sound-device and handover acceptance notes. No environment/API change; original Dark Mode folder retained.
- Validation: TypeScript passed; targeted ESLint completed with 0 errors / 16 warnings. Crop, recording finalization, timer and constants Jest suites passed (4 suites / 15 tests). Executed actual crop state initializers/selection handler to verify Dark full default, selection, same-chip reset and unchanged Light default/selection. Asset guard passed (402 registry references, 46 obsolete paths absent, Light/source-copy guards); standalone AppImage routing passed; handover checker passed (14 pages, 307 local links; optional sibling portfolio link unavailable); `git diff --check` passed. Grip asset is nonempty with a 13×5 intrinsic SVG rotated inside its 9×20 handle slot.
- Not performed: native builds/device renders, tap/drag arbitration, real playback/trim/identification or screen-reader tests. Owner unassigned: complete physical iOS/Android phone/tablet and Light regression acceptance in the sound-device and handover QA guides. Existing SettingsAccountDialog image-pipeline audit finding remains open.

## 2026-11-20 — Dark crop location card matches Figma

- Updated SoundRecordingCropContent's dark location view to Figma 9380:171133: light-grey `#F6F6F6` fill, `#E7E7E7` border, 8-point corners, 12-point padding and dark 14/20 text. Known locations remain blue/underlined and now include the reference angle brackets. The location-off variant has matching card contrast and a grey/white toggle.
- Fixed style precedence so the explicit card fill overrides the generic dark surface. This narrow reference-specific treatment supersedes the prior generic dark location card; Light styling and enable/edit/analyzing handlers are unchanged. Updated development, QA and handover acceptance notes; no API/environment change.
- Validation: TypeScript passed; targeted ESLint completed with 0 errors / 9 warnings; handover checker passed (14 pages, 307 links; optional sibling portfolio link unavailable); `git diff --check` passed. No device render or permission/edit-location interaction test performed. Owner unassigned: accept long-place wrapping and Light/Dark location states on iOS/Android.

## 2026-11-27 — Explore optimization audit and fixes

- Audited Birdzy independently on `codex/explore-near-optimization`, based on fetched `origin/codex/dark-mode` (`9850d3c`), using an isolated worktree. Preserved the location-only `explore-near-you` POST, 100 km map scope, map-only Bird traits, BirdLife identities, Spotted Now/Year-round labels, bounded Year-round filtered resolver, direct wishlist toggle, sound/details navigation and native fallback/minimize controls. No Mushroom v2/viewport/fruiting-season or Plant locked-bbox/provider/season flow was copied.
- Added 12-entry / three-minute original-age caches for list/page/map responses, snapshot-bound continuation reuse, targeted page retry and an explicit coordinated Refresh. Private snapshots invalidate on wishlist events/account changes; only same-session scoped map geography survives screen exit. Stalled pages stop continuation without fabricating backend totals.
- Start ready list dispatch before map-state publication; retain 300 ms endpoint spacing and bound concurrent reads to two. Map unions run independently behind the gate and cancel siblings on failure. Read-only bounded rate recovery remains; no automatic mutation retry was added.
- Fixed stale map filters after a tab debounce, and filtered Results using the previous location's imperative page snapshot. Shared pending stars now survive duplicate/recycled cards and normal access-token refresh while old logout completions are rejected. Session invalidation happens before awaited logout cleanup.
- Native selection streams unique BirdLife IDs and keeps the clustered source stable. Explore images use FastImage with a small low-priority buffer and tight list windows; other callers retain existing dual-cache warming with bounded hints. Search drafts are shared between compact/expanded presentations, hidden reads cancel and late place names do not restart a coordinate search or overwrite typing. List/map boundaries reject malformed native data and deduplicate repeated first-page cards.
- Docs updated: [audit](../audits/explore-optimization-2026-11-27.md), feature README, API_AND_DATA, FLOWS, DEVELOPMENT, QA_AND_OPERATIONS, KNOWN_GAPS and HANDOVER_60_DAYS. No dependency, environment/token, deployment or API-schema change.
- Baseline Explore: **14 suites / 65 tests passed**. Post-change scoped run (`__tests__/explore` plus `__tests__/utils/prefetchImages.test.ts`, `--runInBand --no-coverage --testTimeout=15000`): **20 suites / 101 tests passed** (2.175 seconds).
- Full post-change Jest: **104 suites passed / 1 failed; 901 tests passed / 2 failed** (105 suites, 903 tests; 14.647 seconds). Repeated the full suite on the untouched original checkout at the same `9850d3c` baseline: **99 suites passed / 1 failed; 869 tests passed / 2 failed** (100 suites, 871 tests; 18.162 seconds). Both failures are the same existing `cameraIdentifyReview.test.tsx` cases missing ThemeProvider: photo/slot stacking and gesture-inset CTA position. No new full-suite failure was found; those unrelated camera fixtures were not changed.
- Explicit installed React Native ESLint config over Explore and changed shared production files: **0 errors / 20 warnings**. TypeScript (`--moduleResolution bundler`) currently reports two unrelated AskAIScreen legacy `MushroomIdentification` field errors (`commonName`, `summary`); no changed Explore/source errors were reported in that run. `git diff --check` passed; handover checker passed (**14 pages / 308 local links**, optional sibling portfolio links noted).
- No live API calls, native builds, device acceptance, release FPS/heap measurement or production speed improvement was verified. Backend/CDN and iOS/Android acceptance remain open; owner unassigned.

Baseline TypeScript comparison was also executed on the untouched `9850d3c` checkout: its diagnostics exactly match the two AskAIScreen errors from the optimized worktree. No new TypeScript diagnostic was introduced.

## 2026-11-27 — Fix remaining camera tests and Ask AI type errors

- Camera review tests now provide the real ThemeContext/tokens and run banner/slot stacking plus gesture-inset CTA assertions in light and dark modes. The CameraIdentifyReview runtime component was not changed to hide missing application context.
- Ask AI's existing Bird photo fallback now formats normalized `name`, `scientificName` and `match.summary` through `birdPhotoReply.ts`. Removed reads of nonexistent top-level `commonName`/`summary` without casts, new endpoint reads, schema additions or changes to chat/Got Bitten routing/usage limits. Regression inputs include the actual Bird normalizer's output, scientific-only and no-match cases.
- Actual validation: targeted camera/formatter checks passed **2 suites / 8 tests**. Full Jest (`--runInBand --no-coverage --testTimeout=15000`) passed **106 suites / 909 tests** (12.061 seconds). Both standard `tsc --noEmit --pretty false` and the bundler-resolution check passed. Explicit installed RN ESLint over the new helper/regression files passed with **0 errors / 0 warnings**. Whitespace and handover links are checked before publication.
- Updated FLOWS, API_AND_DATA, DEVELOPMENT, QA_AND_OPERATIONS, KNOWN_GAPS, HANDOVER_60_DAYS and specialist API_DOMAIN_MAPPING. Prior baseline failures in earlier entries remain historical evidence, now resolved.
- Device availability was checked: ADB reports no connected Android device; no iOS simulator was booted. No current-branch native build/device/FPS/heap or live backend result is claimed. Target selection/reconnection and native/release acceptance remain open; owner unassigned.

## 2026-11-26 — Sync latest main into Top 5

Merged `origin/main` at `c3f500e` into the existing Top 5 work branch. Resolved dark-mode / responsive layout overlaps while retaining the photo Top 5 flow, scrollable sound/permission surfaces, scalable action labels, and complete common names. Updated test providers for the new theme/safe-area/icon dependencies. Firebase media URL normalization now preserves uploaded-photo provenance, so captures retain their sharp foreground and blurred backdrop. TypeScript check still reports two existing AskAIScreen MushroomIdentification field errors (commonName and summary).

Validation: 38 Jest suites / 192 tests passed (camera, identification/carousel and responsive checks for Birdzy; camera, collection, image-processing and carousel checks for Mushroom). Babel parsed all changed JS/TS source/test files (Birdzy 163; Mushroom 62). No native build or device acceptance run. Owner/release acceptance remain open. See QA and handover entries below.
Dark asset verification passed: 410 registry references, 46 obsolete assets absent, all relative source asset references resolved. Documentation link checker passed (optional sibling portfolio links unavailable). Final diff whitespace check passed.

## 2026-12-01 — Stop detail autoplay after interaction; hide crop Rotate

Birdzy: touch, swipe/drag or arrow activation stops detail-carousel autoplay for the mounted gallery, with no resume timer. Removed the new crop screen’s Rotate control in both themes while keeping its layout slot and native processing. Source Figma untouched. Updated [capture behavior and QA](../capture-2026-11-24.md#2026-12-01--detail-autoplay-stops-on-interaction-rotate-hidden). Focused Jest: 23 tests passed, including actual carousel interaction and crop export without rotation. No native build/device visual acceptance run; owner and acceptance remain open. Commit and push authorized on 1 December 2026.
Babel parsed all 6 changed/new JS/TS files. Handover link checker passed (optional sibling portfolio links unavailable). Final diff whitespace check passed.

## 2026-12-01 — Wishlist feedback uses concise toasts

Birdzy: removed wishlist confirmation UI in favor of immediate actions and `Bird added to Wishlist` / `Bird removed from Wishlist` notifications. Existing state reconciliation and error handling remain; Insecto now prevents duplicate row requests and retains failed-removal rows. Updated flow/QA guidance where present; see [wishlist toast behavior](../wishlist-toasts-2026-12-01.md). Focused Jest: 5 suites / 21 tests passed with mocked APIs. Native builds, live-backend mutation and device acceptance were not run. Owner/release acceptance remain open; commit and push authorized on 1 December 2026.
Final validation: Babel parsed 15 local changed/new JS/TS files (including the earlier uncommitted carousel work); diff whitespace check passed. Handover documentation checker passed; optional sibling portfolio links are unavailable in these checkouts.

Publication authorized 1 December 2026: commit the verified carousel/crop and wishlist changes together and push the existing Top 5 branch. Validation remains 102 carousel/crop and 76 wishlist tests across all five apps; no native/device acceptance is claimed.


## 2026-12-01 — Step-by-step custom-location row selection

- Kept WizardLocationSearchField suggestions inside parent layout bounds so native touch handling can reach the location names. Commit the selected label/coordinates before keyboard dismissal. Updated flow and acceptance documentation.
- Validation: scoped ESLint passed with 0 errors / 2 existing warnings; handover checker passed (14 pages / 347 links). No device test performed. Owner unassigned: accept keyboard-open first-tap selection on Android and iOS.

## 2026-12-01 — 30-second sound maximum and red crop marker alignment

- Replaced the 60-second maximum with 30 seconds, prevented renders from resetting the auto-stop interval, bounded PCM retention on JS/Android, and clamped timer/result metadata. Aligned both graph markers inside the frame at full height. Updated flow and handover acceptance notes.
- Validation: 4 focused sound suites / 15 tests passed; TypeScript `tsc --noEmit` passed; native patch parser and diff whitespace checks passed; patched Android recorder Java compilation passed; scoped ESLint passed with 0 errors / 10 warnings; handover checker passed (14 pages / 347 links). Physical-device/native-export acceptance remains open; owner unassigned. Large-file loading tests deferred by request.

## 2026-12-01 — Birdzy crop native setup investigation

- Compared exporter sources with Shroomzy; its documented fix was a rebuilt native binary and correct project Metro server. Birdzy installed Pods lacked bird-crop despite the tracked lock entry. Refreshed Pods successfully; BirdCrop sources now appear in the generated Pods project. Android generated PackageList includes BirdCropPackage; crop Kotlin compilation passed. No crop source change was needed.
- No device was connected and no simulator was booted. New binaries must be built/installed to validate the reported failure; owner unassigned. CocoaPods generated sorting-only app project changes were removed.

## 2026-12-01 — Sound crop preview playback line

- Reused Top 5’s usePlaybackPlayhead hook for the recorded-sound preview; passed the current audio URI and added optional starting-offset support. The red playback line is visible while playing and stays within the selected crop range. Updated flow and handover acceptance notes.
- Validation: TypeScript passed; existing sound playback/crop tests passed (2 suites / 8 tests); scoped lint passed with 0 errors / 9 warnings; handover checker and diff whitespace checks passed. Device playback/visual acceptance remains open; owner unassigned.

## 2026-12-01 — Crop and Top 5 interaction/performance fixes

Ported the reviewed Rockzy fixes with app-specific navigation/API/native export retained: bounded frame translation and opaque/clipped crop header; fully pressable match cards with independent wishlist; bounded carousel image mounting, Android resize/no fade, directional horizontal scrolling and scroll-triggered autoplay pause. Report button supports larger text and successful report feedback uses a toast. Existing immediate wishlist behavior retained; legacy confirmation state cleanup is explicit where present. Updated flow/QA and handover acceptance notes. No environment or API contract changes.

Validation: Focused Jest: eight suites / 48 tests passed across crop geometry/host/request, carousel, report feedback, card interaction, immediate wishlist and photo/sound/wizard identification flow checks. The broader flow test initially timed out under the concurrent run; isolated retry passed (30-second test timeout, actual suite 4.746 seconds). Targeted ESLint: no errors / 27 warnings. TS/TSX syntax parsing and diff whitespace checks passed. Handover link/example check passed (14 pages / 347 local links; one optional sibling link unavailable). Native builds/device gestures/live API tests/FPS profiling not run. Device acceptance and measured scrolling improvement remain open; owner unassigned.

## 2026-12-03 — Restore Wishlist removal confirmation outside Top 5

Corrected the earlier global toast-only implementation. Birdzy changes remain on main. Catalogue, Search, Wishlist and Bird Details recover their existing popups; Explore confirms through the shared host and rechecks account ownership afterward. Photo Top 5 explicitly opts out; sound/wizard Possible Matches require confirmation. Existing unrelated local auth/navigation work is preserved. Shared RemoveFromWishlistConfirmation defaults to confirmationRequired=true and reuses the app’s existing dialog layout; explicit false is reserved for Top 5. WishlistRemovalConfirmationHost and the UI-only wishlistRemovalConfirmation service cover direct star handlers that did not previously own a dialog. They resolve confirmation/cancellation without changing API or data-layer semantics; duplicate pending prompts are rejected and stale callbacks cannot dismiss a newer prompt. Shared confirmation runs only on an explicit Remove tap, guards duplicate submission, closes after the handler, and reports unhandled failure through existing feedback. Updated flow/QA, wishlist specialist notes and handover acceptance. No environment/API changes.

Validation: Focused Jest: 6 suites / 34 tests passed for confirmation/Cancel, duplicate and failed requests, closing, stale-callback handling, toast copy and the applicable Top 5/explore/match-hook regressions. Targeted ESLint: no errors / 23 warnings in the checked files. Changed TS/TSX syntax and confirmation relative-import checks passed. Native builds, live API calls and iOS/Android visual acceptance were not run. Documentation link/example check passed (14 pages, 352 local links; one optional sibling link unavailable). Diff whitespace check passed. Route regressions explicitly verify photo Top 5 skips confirmation while sound/wizard results require it. Device acceptance remains open; owner unassigned.

## 2026-12-03 — Restore historical Wishlist popup design and details menu

Compared the catalogue/details popup with d06d377’s parent and restored that exact component layout, including its dark trash illustration, translucent dim, single question and top-right CloseIcon. Loading/duplicate guards remain. The Catalogue details meatball already includes the saved-state Remove from Wishlist action; it is retained. Changes remain on main. Top-right X is explicitly covered in light/dark and dismisses without removing. Retained confirmation guards and the Top 5-only toast exception. Updated flow, QA, wishlist specialist and handover acceptance notes. No environment/API changes.

Validation: Focused Jest: 4 suites / 27 tests passed, including restored popup copy, light/dark top-right X positioning and cancellation, confirmation guards and applicable menu/Top 5/deferred-opening regressions. Targeted ESLint passed with no errors; warnings remain in existing/restored screen code. Changed TS/TSX syntax and popup relative-import checks passed. Device screenshots, native builds and live API checks were not run. Documentation link/example check passed: 14 pages / 352 local links, with one optional sibling link unavailable. Diff whitespace check passed; branch remains main. Device acceptance owner remains unassigned.

## 2026-12-04 — report acknowledgement and synchronized Top 5 photos

Implemented: Report No Matches closes its form and shows “Sending your report…” immediately. Success is shown by toast only after the existing API accepts the report; failure uses a toast and enables retry. Duplicate sends are blocked while pending and after success. Backend latency itself is unchanged.

Top 5 photo cards share one four-second screen clock. All expected cards, including the fifth, must have their current and next photos decoded before any advance. Photos remain mounted during native horizontal slides; decoded loop copies avoid swapping the displayed image source. At most four photos per card are decoded at once. Vertical scrolling pauses the shared clock and resumes it afterwards; a manual horizontal swipe stops only that card. Background, navigation blur and reduced motion suppress autoplay.

Validation: Five focused Jest suites passed (26 tests), including existing match card and flow integration.. Regression tests cover a slow fifth image, shared timing, loop rebasing, photo loading failures, pause/resume, immediate slow-request acknowledgement, duplicate prevention, failed requests and retries. Native device scrolling/FPS, visual blinking, real backend delivery and release builds were not verified. QA acceptance remains open; owner unassigned. Repeat continuous up/down scrolling through at least three image loops, including unequal gallery sizes and slow network, and verify fifth-card synchronization and toast-only reporting.

2026-12-04 validation follow-up: Handover checker passed (14 pages, 352 links); TypeScript and shared-code ESLint passed. Changes remain on main; unrelated sound/Explore work was preserved.

## 2026-12-04 — Explore ten-issue audit and fixes on main

- Audited against untouched main `6fc406d` in an isolated worktree, preserving unrelated sound-identification/wishlist edits in the main checkout. Bird's list remains location-only, map traits remain map-only, selected-location radius remains 100 km and BirdLife IDs/Spotted Now/Year-round behavior remain unchanged; no Mushroom v2/bbox list or View all flow was copied.
- Location now uses Android fused-provider selection, JS-bounded/coalesced native lookups and last-known-first/fresh refinement. Manual places are retained only in memory for the account session. Typing, blur, place choice and session changes invalidate stale GPS/refinement/permission work. Explicit retries preserve native permission requests when possible but use inline settings recovery instead of blocked/system-off Alerts.
- Removed native select-all and delayed blur-label restoration, disabled correction and bound suggestions to the current query. Late filter-option responses cannot present a sheet over another screen. Results adds focused, sheet-first hardware-back ownership on top of the already focus-aware shared manager.
- Wishlist add reuses one identity-filtered specimen preflight; identified-specimen safeguards, actual-conflict rereads and specimen-create fallback remain. Cache location identity no longer depends on coordinate property order. Fresh completed tab round trips were already cached and now have explicit regression coverage.
- Removed forced cluster-label overlap; retained Bird's existing fixed visible circle sizes. Birdzy has no Mushroom-style View all title with a fixed count; added Results name-search/empty/clear/header coverage instead. Wide-map latency and the original Seattle/Tarnos incident are not claimed reproduced or measured.
- Updated Explore README, existing optimization audit, API_AND_DATA, FLOWS, DEVELOPMENT, QA_AND_OPERATIONS and HANDOVER_60_DAYS. No environment variable name/loading change; Android provider configuration requires a native rebuild.
- Actual validation: untouched baseline **144 suites / 1,067 tests passed** and standard TypeScript passed. Final isolated whole-app Jest **149 suites / 1,111 tests passed** (10.103 s), standard `tsc --noEmit --pretty false` passed, explicit installed React Native lint on changed JS/TS files **0 errors / 18 warnings**, handover checker **14 pages / 349 local links** passed, whitespace check passed. Jest used `--forceExit` for repository async handles. Unrelated working-tree edits were not part of this isolated validation or fix commit.
- Open, owner unassigned: iOS/Android device walkthroughs, deployed map-filter acceptance, no-Play-Services behavior, original typing incident and cold/warm wide-map HTTP/map-ready/FPS/heap timing. `adb devices -l` showed no attached device. No native build or measured performance improvement is claimed.

## 2026-12-07 — Explore V1 frontend changes

Birdzy retains its location-only list endpoint, map-only traits, BirdLife IDs, selected-location 100 km data scope and existing Home/Catalogue entry flow. Map membership now follows the selected tab through existing list pages. Selected geographical bounds remain across tab-source changes rather than retaining only the originating tab’s species IDs. The Current Location row describes that context; selection/legend are orange in both themes.

Single selection toggles on repeat, survives tab/cluster-source changes and no longer auto-zooms. Native clustering uses 50 px / zoom 16, camera max 18, plain circles instead of misleading point-count labels. Existing APIs resolve seasonal membership with bounded cancellation-aware reads and explicit partial coverage. Cached provider suggestions avoid a second debounce. See the updated Explore guide/audit for app-specific scope and deferred V2 work.

Validation: Dec 4: 25 Explore suites / 145 tests passed; final targeted 3 suites / 33 tests passed. Changed-file lint: zero errors / 10 warnings; changed JS/TS parsed. Final changed-file parse/lint and documentation checks only; no native build/app launch or whole-app verification after the credit-limit request. Live backend/native/map-performance acceptance remains open, owner unassigned. Unrelated work in the original checkouts is excluded.

Finalization note (2026-12-07): no native app/build was run. Retained targeted 3 suites / 33 passing tests; changed-file lint had zero errors / 10 warnings and JS/TS parsed. No new full-suite/typecheck pass is claimed.

## 2026-12-09 — Save raw recorded WAV to Android device in debug builds

Problem/change: testers had no way to retrieve the bird-sound WAV produced after recording. On Android debug builds (`__DEV__` only), when the crop step opens, the raw uncropped WAV is now also copied (fire-and-forget, never blocks identification) to `Download/Birdzy/` with an app-external fallback. Files are named `birdzy-recording-YYYYMMDD-HHMMSS.wav`. The upload path is unchanged; release builds and iOS are unaffected.

Validation: `npx tsc --noEmit` passed. No device run, native build, or Android storage check was performed; the Android Downloads write may fall back to the app-external folder depending on OS version. Open, owner unassigned: confirm the Android path on a physical device.

## 2026-12-15 — iOS local Xcode and index recovery

- Confirmed only 5.6 GiB free and command-line developer selection pointed to CommandLineTools. Removed the affected Birdzy regenerable index cache (580 MiB); no gRPC source changes. Updated `scripts/with-brew-ruby.sh` to select installed Xcode when CLI tools are selected, preserving explicit overrides.
- Validation: shell syntax check and wrapper `xcodebuild -version` passed (Xcode 27.2). Podfile.lock matches Pods/Manifest.lock. Diagnostic build stopped at user request; build/runtime acceptance remains unverified. See [Development](DEVELOPMENT.md).
- Follow-up: owner unassigned; additional disk cleanup and next user-run iOS acceptance remain open.

## 2026-12-15 — OTA planning documentation

Found the two existing all-app OTA DOCX guides in the sibling KT docs folder and updated them in place. Added [Birdzy OTA plan](../OTA_UPDATES.md) and linked it from README/RELEASE/HANDOVER_60_DAYS. Source checks: package manifest, app registration, Babel/Metro and native bundle entry. Provider commands and current store-policy references were checked against official documentation. Validation: rendered/reviewed the two updated DOCX guides and checked local document links; no SDK install, app test/build, OTA publish, purchase or production configuration change. Provider selection, compatible native spike, owners and device acceptance remain open.


## 2026-12-15 — integration sync and verified Birdzy audit fixes

- Fetched all configured remotes for the five nature apps and pulled their recent integration branches: Rockzy `main`, Insecto `dev`, Plantzy `codex/explore-counts-performance` via `trackzio-mobile`, Birdzy `prd/free-limits-and-wizard-results`, Shroomzy `codex/explore-near-optimization`. Preserved/reapplied existing Plantzy/Shroomzy Explore edits with backup stashes; repeat pulls confirm all current. Shroomzy repeat required `--no-rebase` with `--ff-only` because of its local rebase preference.
- By explicit user instruction, merged personal Birdzy commit `ef4c88d` into the organization integration branch (`f1c2b98`). No push/deploy performed. Audit patch remains local for review; backup stash retained. Resolved restored Mapbox count-style conflict against the actual SymbolLayer style type.
- Fixed catalogue reset/search/detail/mutation ownership and per-bird wishlist rollback (A01/A02), including duplicate same-bird requests and explicit synchronization superseding old rollback. Added regression coverage. Serialized Ask AI initial/text/suggestion/image sends across quota check/reply/usage write (A07); failed tasks release the next send. Hardened version prompts for invalid config, absent store destination and minimum-only required-version display.
- Updated outdated capture/horizontal-plan expectations and gallery/Explore native test boundaries. Relevant docs: FLOWS, ENVIRONMENT, KNOWN_GAPS, QA_AND_OPERATIONS, HANDOVER_60_DAYS and [the detailed integration/audit report](../audits/integration-audit-2026-12-15.md). No new environment variable or secret value was introduced by these audit fixes.
- Actual validation: full Jest **159 suites / 1,183 tests passed**; standard `tsc --noEmit` passed; whole-source ESLint **0 errors / 1,020 warnings**. Image-pipeline/routing and dark-assets scripts passed (informational image exceptions retained). Android production JS bundle completed successfully with 292 assets; installed Firebase packages emitted exports-path fallback warnings. This does not establish native compilation or device acceptance. Handover checker passed **14 pages / 448 local links**, blank examples valid, one optional portfolio link noted. `git diff --check` passed.
- Still open/unassigned: backend audio-only upload/save, physical crop/clip identity/atomic mutations, historical WAV/enum incidents, deferred results design, live AI context/server quota, provider/store/Remote Config publication, signed native/device/performance acceptance and owner/access/OTA transfer. The other four apps were synced, not runtime-audited by this patch.

## 2026-12-19 — Supplied PRD client alignment

On `codex/prd-alignment-dec-2026`, updated five-query free Ask AI allowance/copy; open-2 acquisition popup cadence and blocked-notification Settings eligibility; 10s recording minimum and 10/15/25s crop selection; real PCM16 crop export before sound upload and Top 5 sound results; initial multi-destination identification saves with locked Identified and per-destination free-entry accounting; V1 move/add-another and subscription-switch suppression; specimen editing access; orange Explore selection; session-persistent sticky promotion dismissal/phase label; 50% popup discount; app-link-only bird shares and feed text with title/all image URLs/all configured platform links.

Preserved pre-existing local handover/catalogue/product-document edits. Saved the supplied PRD and added [current coverage/open contracts](../prd-coverage-2026-12-19.md); updated product, flows, API/data, environment, device QA, QA/operations and handover acceptance. The older December 10 coverage is explicitly historical.

Validation actually run: full Jest **162 suites / 1,200 tests passed**; `tsc --noEmit --pretty false` passed; changed-source ESLint **0 errors / 180 warnings**; `python3 docs/handover/check_docs.py` passed (14 pages / 460 local links, blank templates; optional sibling portfolio checkout note); `git diff --check` passed. Added regressions for selected PCM frames/header, invalid crop rejection, popup schedule and share payloads. Initial runs exposed obsolete crop/color expectations, corrected before the passing full run.

Unresolved: audio-only Unknown upload/create; shared edits across separate specimen rows; atomic multi-destination saves/partial-failure recovery; comment ownership/edit/delete/report contract with backend-only auth; native multiple-image share attachments (current payload shares image URLs); grouped likes; missing iOS listing configuration. Owners unassigned. No native build/device/microphone, live backend writes, remote deployment, store purchase/trial/restore or production acceptance ran. See the coverage report for exact scope and next acceptance steps.

## 2026-12-19 — Complete remaining app-side PRD work

Continued on `codex/prd-alignment-dec-2026`. Feed sharing now prepares and attaches up to two image files through pinned `react-native-share` 12.2.0, retains title/description/configured store links, handles cancellation and download failure, suppresses duplicate share presses, and prunes expired app-cache share files. Manifest, npm/yarn lockfiles and iOS Podfile.lock updated; CocoaPods installation completed.

Like notifications now group by post with unique actor counts, newest context, group badge counts and all-member read behavior. Initial collection saving retains confirmed destination/specimen IDs during the active details flow, marks saved destinations, preserves progress through picker close/Add New/reopen, excludes completed destinations from retry/quota additions, blocks concurrent saves and resets ownership when the viewed identification changes. Uncertain server responses/process termination still require backend idempotency.

Comments/replies now have ownership-aware Edit/Copy/Delete or Copy/Report actions, prefilled edit form, delete confirmation, checked transaction services and existing-contract moderation reports. Deleted parents retain other people's reply threads; empty deleted threads are hidden. Shared ReportModal retains drafts and displays inline errors after a failed submission. Owner edit/delete success still requires the deployed Firebase/backend identity contract; no rules were relaxed or deployed.

Validation actually run: full Jest **168 suites / 1,215 tests passed**; `tsc --noEmit --pretty false` passed. Final scoped ESLint passed with **0 errors / 122 warnings**; documentation checks passed (14 handover pages / 468 local links, blank templates; one optional sibling-portfolio checkout note); `git diff --check` passed. New regressions cover two native attachments/cancel/download failure, notification grouping/read state, failed destination retry without duplicates/concurrent-save exclusion, comment ownership/counters/report failures, ownership-specific menus and edit draft retention/retry.

Both native build attempts were stopped on the user's explicit instruction. No completed native build, device walkthrough, live backend writes, store purchase or deployment is claimed. No further builds were run. The iOS toolchain emitted CoreSimulator/CoreDevice mismatch diagnostics before cancellation; native acceptance remains open.

Updated product/flows/API/development/release/QA/feature catalogue/handover guidance and [current coverage](../prd-coverage-2026-12-19.md). The [backend and external handoff](../prd-backend-handoff-2026-12-19.md) distinguishes required audio-only save, shared-specimen-edit and comment-auth contracts from backend hardening/admin checks and store/device configuration. Owners remain unassigned. Existing local user documentation was preserved.

## 2026-12-19 — Feed is frontend + Firebase: complete comment write ownership

Replaced the previously proposed external comment-auth dependency with a repository-owned Firebase Function. All comment/reply creates, desired-state likes, edits, deletes and reports use the function; it validates the existing backend-issued session through existing `GET /auth/me`, takes actor ID/name/avatar from the verified profile, rejects caller identity/path manipulation and performs atomic Firestore writes. No new Bird API endpoint, custom-token bridge or native dependency is required. Create/counters/notifications are transactional, repeated deletes do not decrement twice, and the app applies confirmed like state with same-target press guards. Proposed nested comment/reply rules deny all raw client writes while retaining public reads. Other existing post/legacy/storage policies were not widened or certified.

Added the Node 22 Firebase package and lockfile, required server-only `FEED_AUTH_PROFILE_URL` parameter/blank examples, codebase/emulator configuration and staged rollout guide. The mobile endpoint derives from the native Firebase project. No configuration value, token or profile was committed/logged.

Validation actually run: **169 app Jest suites / 1,223 tests passed**; **10 Firebase handler tests passed**; **4 actual demo-project Firestore emulator rule/transaction tests passed**. An initial app test run during concurrent work hit two rendering timeouts; the subsequent full run passed without changing timeouts. TypeScript passed; scoped ESLint passed with **0 errors / 3 warnings**; documentation checks passed (14 handover pages / 482 local links, blank templates; optional sibling checkout note); syntax/export checks and `git diff --check` passed. No build, Firebase deployment, live backend/profile write or production data mutation ran. Existing earlier native build attempts remain cancelled.

Deployment/acceptance remains open, Firebase/release owner unassigned: configure project-specific issuer URL, deploy function, verify existing sessions in development, release the matching app, then stage restrictive rules with old-client minimum-version coordination. Deploying rules alone would break old direct-write clients. Managed deployment uses Cloud Build and was not invoked under the user's no-build instruction. Updated the [backend handoff](../prd-backend-handoff-2026-12-19.md) so Feed no longer appears as a new Bird API requirement; [Firebase implementation/rollout](../../functions/README.md) is authoritative.

Firebase follow-up: ignored local dev/prod function verifier URLs were prepared from existing app environment host settings (values omitted); review mapping before deployment. Comment/reply report context is Admin-only under the proposed reports rule, with an actual emulator anti-forgery regression. Legacy post reports retain their existing four-field payload compatibility.

## 2026-12-21 — Birdzy dev Feed service-only invoker change

Applied with the user's explicit approval to `projects/birdzy-app-dev/locations/us-central1/services/feedcommentmutation` only: Cloud Run `invokerIamDisabled` is now `true`. The inherited domain-restricted-sharing organization policy was left intact; no organization/project policy, production service, other app, Firestore rule, bearer-auth handler or deployment source was changed. The application revision template was compared before/after (excluding the generated revision name) and was unchanged. Cloud Run created configuration revision `feedcommentmutation-00002-x9k` from the existing image; no build or function redeploy ran.

Validation actually run: the configuration operation completed successfully and the service condition is `CONDITION_SUCCEEDED`. Both the Cloud Run URL and Firebase `cloudfunctions.net` URL returned HTTP **401** for missing app tokens and HTTP **401** for an invalid probe token (four negative authentication checks). These requests were rejected before mutation; no user records were written. Successful authenticated comment mutation/device acceptance was not tested.

The existing shared function source still declares `invoker: "public"`. A future Firebase CLI deployment can therefore attempt the `allUsers` IAM binding again and encounter the same organization-policy rejection, even though this service-only HTTP setting is active. Review the dev deployment's invoker management before the next deployment. Source was intentionally not changed because approval was limited to the Birdzy dev Cloud Run setting. No redeploy is needed to activate the setting applied here.

Google's documented service-only approach: https://docs.cloud.google.com/run/docs/authenticating/public . Rollback, if authorized later: enable the Cloud Run IAM invoker check again on this exact service (`invokerIamDisabled=false`), leaving its handler intact. Other deployment/runtime acceptance remains open; owner unassigned.
