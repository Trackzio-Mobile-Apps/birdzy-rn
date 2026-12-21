# Birdzy — end-to-end flows

Reviewed: 2026-11-02. Evidence: current local source and existing repository documentation. Device, store and backend behavior needs the acceptance checks below.

Read each flow as **trigger → visible steps → result → recovery**. Use the linked files to locate the real implementation; verify current route/flag availability on the build being handed over.

## Startup, onboarding and account

1. Cold start initializes providers, persisted state, app configuration and session/bootstrap work.
2. The entry navigator selects onboarding, an auth route, post-onboarding or the main app according to saved state.
3. Login, sign-up/social sign-in or the configured guest path establishes the current identity. Continue as guest then opens PostAuthOnboarding.
4. Resume a deferred route only after its authentication requirements are resolved.
5. Logout/account changes must clear account-specific state, pending navigation and cached private data.

**Guest recovery (2026-12-02):** If a stored `guestId` is unknown to the API (`Guest Not Found`), the app clears it and creates a new guest once, then continues to PostAuthOnboarding.

**Session / guest hardening (2026-12-03):** Auth `_hasHydrated` notifies subscribers via `setState`. Guest token refresh reuses the same Guest-Not-Found recreate path. Continue-as-guest timeouts invalidate in-flight guest login (no late silent auth) and still proceed if the session already landed. Delete account resets to Onboarding (same as logout). After bootstrap, losing auth on MainTabs/post-auth/overlays forces Onboarding.

**Recovery to demonstrate:** expired session, slow auth hydration, offline launch, cancelled sign-in, password reset link, guest promotion, logout and a second account, Continue as guest with a stale guestId, guest refresh with stale guestId, delete account landing.

Evidence: [App.tsx](../../App.tsx); [src/features/auth/auth.store.ts](../../src/features/auth/auth.store.ts); [src/navigation/RootNavigator.tsx](../../src/navigation/RootNavigator.tsx).

## Photo identification

1. Enter identification from its registered Home/tab route.
2. Resolve camera or photo permission for the chosen source, keeping their recovery paths separate.
3. Capture/select, crop or review as the current screen requires; retain the exact media intended for upload.
4. Prepare the upload and submit through the app API layer with the current account.
5. Render candidate matches, an empty/no-match state, a usage-limit state, or a recoverable request error.
6. Open details, then save or organize the selected result without confusing archetype and specimen IDs.

**Camera permission screens (Figma 8558:25287):** Android shows the native camera dialog at most twice (deny → in-app "Allow access"; second deny → "Go to settings" from then on); iOS shows it once, then "Go to settings". Both in-app screens use the Figma chrome from `CameraPermissionGateChrome`: back + flash on top, gallery (works), greyed-out shutter and flip camera at the bottom. Only back and gallery respond to taps.

Scanning Tips (Figma dev note 8830:1773):
- Shown once per install (`HAS_SEEN_CAMERA_TIPS`), either when Camera is granted or when Camera is denied (an in-app permission screen is showing) while Gallery permission is granted. On Android 13+ `checkStoragePermission` always reports Gallery as granted.
- Closing Tips with **X** while Camera is denied opens the Gallery picker. Backdrop, “Understood” and X with Camera granted only close.

**Recovery to demonstrate:** first denial, repeated denial/settings return, cancel/back during upload, background/foreground, slow/offline server, no match, duplicate submit and free allowance exhaustion.

Evidence: [src/features/camera/CameraScreen.tsx](../../src/features/camera/CameraScreen.tsx); [src/services/api/features/core.api.ts](../../src/services/api/features/core.api.ts); [src/features/collection/screens/BirdDetailsScreen.tsx](../../src/features/collection/screens/BirdDetailsScreen.tsx).

## Catalogue → detail → save/edit → collection

Browse/search/filter, open the selected birds record, then add to wishlist or a collection. Reopen the saved specimen to edit or remove it. Backend acknowledgement should determine the final durable state; a failed mutation must not leave a permanently optimistic counter or star.

Catalogue card star (`CatalogueScreen`):
- Tapping an empty star fills it immediately.
- Once the backend confirms the add, the app shows the “added” toast and opens Collection → Wishlist. The navigation uses `initial: false`, so Back returns to the Collection list. The Wishlist refetches on focus.
- If the add fails, the star reverts, an error toast appears, and the app stays on Catalogue.
- Tapping a filled star asks for confirmation before removing it, and stays on Catalogue.

From identification, Add to Collection uploads the user photo to `posts/images` and sends that public Storage URL first on `POST /core/specimen/add`, including Identified and Wishlist. Specimen update does not accept image fields. If a specimen already exists, the client creates a new row with the photo and deletes the previous row. Collection display uses the inner photo when fetchAll glues a catalogue folder onto the stored URL. Device confirmation of this save is still open.

**Empty collection Add a bird (2026-12-15):** On a non-Wishlist empty collection, **Add a bird** opens the same **Choose a Method** popup as the Identify tab (Sound / Photo / Step-by-step), then the usual permission gates. Wishlist empty CTA still opens Catalogue.

Check page indexing for the specific endpoint, overlapping pages, filter changes, back navigation, duplicates and private-versus-public IDs. Verify saved media and comments survive a reload. See [API and data](API_AND_DATA.md) for source locations.

## Purchase and restore

Read the selected store offer, start the native purchase, and distinguish cancellation/pending/failure from success. Confirm the transaction using the existing backend pipeline, then reconcile entitlement and finish the transaction at the appropriate point. Restore and restart recovery should converge on the same account entitlement.

Paywall / post-auth pack cards (Figma 8229:5904) render as a **horizontal** row of glass cards via `PostAuthHorizontalPlanCard`. Selected yearly uses the cyan→purple gradient ring and “Popular” badge; unselected packs use the subtle purple border. Trial line on a pack is bold `{N} days` + regular ` free trial` only when the store offer has trial days (lifetime never shows it).

Primary CTA (Figma 8015:111514 / 8015:111604): when the selected plan is trial-eligible, label is `Get {N} Days Free Trial`; when not (yearly/monthly with a store price), `Subscribe for {price}/year` or `/month` (compact decimals); weekly/lifetime without trial stay `Continue`.

**Recovery to demonstrate:** repeated taps, store success/backend failure, app killed during confirmation, restore after reinstall, guest/account transition and already-owned products. Do not manually grant premium to make a test appear to pass.

Evidence: [src/features/subscription](../../src/features/subscription); [PostAuthHorizontalPlanCard.tsx](../../src/features/post-auth-onboarding/components/PostAuthHorizontalPlanCard.tsx); [planDisplay.ts](../../src/features/post-auth-onboarding/utils/planDisplay.ts).

## Feed, notifications and deep links

Where the registered build exposes the feed, open/create/edit relevant content, verify upload and read-back, then test inbox/push navigation. For deep links, demonstrate terminated, backgrounded and foreground app states, with and without a session. Permission and deferred-auth routing must be part of the walkthrough.

Existing navigation/deep-link references are listed in [the feature catalogue](FEATURE_CATALOGUE.md). Confirm backend/Firebase ownership and moderation behavior during the handover rather than assuming another app's configuration applies.

## Sound identification and audio library

From Home, tap Identify by sound. The microphone permission popup stays on the current screen. Allow requests microphone access and, once granted, opens Sound Identify. Not Now or close stays on the current screen. If microphone access is already granted, the popup is skipped and Sound Identify opens. Record or select audio, choose a crop, and submit. Open a matched bird or the no-match recovery screen; the audio library separates identified and unknown files.

**Sound no-match (Figma 8890:125343 / 8890:125344):** Genuine empty sound results open the dedicated `SoundNoMatch` full screen (sample card, location prompt or place card, empty-state bird art, Try Again / Save Recording) — not a popup. With location off, Try Again stays disabled until location is enabled. **Try Again re-analyzes on that same screen** (spinner + analyzing copy); another empty result stays on `SoundNoMatch`. Matches navigate to Possible Matches. Noise / network failures still use their recoverable modals only.

**Identification disclaimer (2026-12-15 restore):** First open of bird details from identification / Possible Matches shows `IdentificationWarningPopup` until the user marks it seen (`identificationWarning.service`).

**Record this bird's call (2026-12-15 restore):** Bird Details sounds block includes the “Record this bird's call” CTA (`BirdRecordSoundCtaNav`) which opens Sound Identify and sets return-to-previous-tab.

**Acceptance/recovery:** Test microphone denial, zero-length audio, interrupted recording, playback cleanup, no match full screen (not popup), Try Again staying on SoundNoMatch while analyzing, and saving the user recording.

**Note after save (2026-12-02):** Save recording opens Add note. Continue (with or without text) keeps a Note card on Possible Matches / No Match — empty shows “Add a note here”; edit reopensthe popup.

**Identify back / cancel (2026-12-03):** DiagnosisLoading cancels in-flight analyze on blur, Android Back, and Go Back (no late replace onto results after leaving). Possible Matches and Sound No Match close the ⋯ menu on Android Back before navigating (same as Audio Library). Camera stack starts on `CameraMain` (legacy Gate no longer races Identify entry). Tab bar stays hidden on SoundNoMatch / Camera BirdDetails / crop / gate routes. Photo/sound/wizard results **reset** the Camera stack to a single results (or SoundNoMatch) route so Back leaves identify cleanly instead of reopening a stale camera.

**Sound ID + library crop:** The 8 December implementation below supersedes the earlier compulsory 9/18/27-second crop and pending show-more notes.

**Post-auth / tabs (2026-12-03):** Login/guest/sign-up for users who already finished post-auth slides land on MainTabs. Android Back on MainTabs uses tab history before exit; Explore map and Settings main dismiss their root overlay stacks. Complete Profile Continue saves optional profile fields before post-auth.

Evidence: [src/features/camera/screens/SoundIdentifyScreen.tsx](../../src/features/camera/screens/SoundIdentifyScreen.tsx); [src/features/discovery/screens/AudioGalleryScreen.tsx](../../src/features/discovery/screens/AudioGalleryScreen.tsx); [src/features/camera/components/SoundRecordingNoteCard.tsx](../../src/features/camera/components/SoundRecordingNoteCard.tsx).

## Step-by-step identification

Choose observation location, date, and bird size; submit the answers and review nearby species. The current implementation forwards actual answers and uses page 1 for this endpoint.

Location question (Figma 9380:170051): the user types directly in the Custom Location field. Once 3 characters are typed, a dropdown opens under the field. It shows “Searching…” while the request runs (300 ms debounce), then the address suggestions, or “No matching places” if the search returns none or fails. Suggestions use Explore's `src/features/explore/utils/geocodingApi.ts`: geocode.maps.co when `GEOCODING_API_KEY` is set, otherwise Mapbox Geocoding v6 with `MAPBOX_ACCESS_TOKEN`. The shared `src/utils/geocodingApi.ts` returns nothing without the geocode.maps.co key. While the keyboard is open, Continue floats 16px above it (Figma dev note 9380:170789). Tapping one, or pressing search on the keyboard (which uses the first suggestion, or else a geocode of the typed text), sets the answer and adds it to Recently Used. As in the bottom sheet this replaces, a failed geocode keeps the typed text with 0,0 coordinates. Current location and Recently Used work as before.

**Acceptance/recovery:** Change each answer and confirm the outgoing request changes. Missing location must not silently become an invented location.

Evidence: [src/features/discovery/screens/StepByStepScreen.tsx](../../src/features/discovery/screens/StepByStepScreen.tsx); [src/features/discovery/utils/runStepByStepAnalysis.ts](../../src/features/discovery/utils/runStepByStepAnalysis.ts).

## Settings appearance

Open Settings → Preferences → Appearance. Choose Light theme, Dark theme, or Use System theme. The selected theme is stored on the device and applied across the app. It remains after logout. System uses the current device appearance and updates when the device appearance changes.

**Acceptance/recovery:** Confirm the Appearance row is visible, each option updates the open screen and the next screen, a saved choice survives a restart, and System follows a device appearance change. iOS needs a native rebuild before `UIUserInterfaceStyle` Automatic is on the installed binary.

Evidence: [src/features/settings/screens/SettingsScreen.tsx](../../src/features/settings/screens/SettingsScreen.tsx); [src/features/settings/screens/AppearanceScreen.tsx](../../src/features/settings/screens/AppearanceScreen.tsx); [src/app/ThemeProvider.tsx](../../src/app/ThemeProvider.tsx).

## Explore Near You

Open Explore from the Home banner (whole panel tappable), the Spotted Now / Year-round rows, or Catalogue's "Explore Near You" button and map banner. Under the **Explore Near You** heading the banner shows: "Discover bird sightings, hotspots, and species around your area." Home and Catalogue share [useExploreEntry](../../src/features/explore/useExploreEntry.tsx): location access is requested first ("Enable Location Access" on Android, existing iOS App Review wording), then the map opens. **Not Now** opens Explore without a location so the user can search or enable access from the map. The Home / Catalogue banner reads "Enable Location" while access is off and "Explore Map" when it is on; the Catalogue banner is hidden while catalogue filters are applied. On the map, switch Spotted Now / Year-round (equal halves of the tab row), select a group, and open bird details. Map filters affect map activity; seasonal tabs affect the nearby list.

Explore screen layout (Figma 9376:267165):
- The location search and filter sit in a row above the map: 48 high, 20 side margins. Suggestions overlay the map. Focusing the search text keeps the current place in an editor and shows ✕ inside the field; further typing edits that text. ✕ clears the draft and dismisses the field (target/recenter returns when unfocused). Suggestions include neighborhoods, localities, districts, streets and addresses as well as cities.
- The map is a 2:1 card with radius 12 and a Border-0 outline. Controls are 32px chips: +/− at the top left, locate/expand at the bottom right. The expanded full-screen map keeps its own overlaid search bar. Green activity discs use a **36 → 48 → 60 → 72** px ladder (lone **36**); the selected-area disc is the shared Explore default of **72** px and uses the orange selected-area colors. Every green disc shows a count (abbreviated for clusters; **1** for a lone sighting). A selected group removes green sightings inside that disc, keeps the count on the disc, and shows a photo pin for each species in the selection. Spotted Now and Year-round then list only that group; Clear restores the place-wide lists.
- **Birds in This Area (2026-12-15):** Multi-bird expanded selection shows a header with **View all** (Figma `8717:61293`, 12px medium). **View all** opens `ExploreArea` — a searchable 2-column grid of that selection; cards show the sound control when recordings exist (same as Explore Results). A lone selected bird, or tapping one photo pin inside a cluster, shows the floating card from Figma `8717:61771` (photo, Spotted now tag, names, wishlist star, close) with purple pin chrome — no section header.
- Below the map: a centred legend with a dot separator, then the “Current Location:” card (value right-aligned). Selecting a cluster replaces the value with the reverse-geocoded place name for that area when available.
- Spotted Now / Year-round result cards keep a fixed grid column width so a short list (for example three cards) does not stretch the last card full width. Scrolling to the last cards (including under a map selection) automatically loads the next page; there is no manual “Load more” control.
- Cards show the common name as the title and the scientific name underneath. The radius note under the location card (“Explore within 50 km…” / “Map filters affect activity within … km”) is not shown. Partial membership copy under the map is not shown.
- The search-bar target icon re-reads the device location, even after a searched place was chosen.
  - The label first shows “Current Location”, then is replaced by the detected place (“Area, City, Region” when a neighborhood, locality or district is known, e.g. “Indiranagar, Bengaluru, Karnataka”; otherwise “City, Region”), on the right of the “Current Location:” card and in the search bar. Reverse lookup reads several Mapbox results and keeps the finest area rather than the city alone. A selected map area uses that same place line for the tapped area.
  - The city comes from `reverseGeocodeAddress`: geocode.maps.co when `GEOCODING_API_KEY` is set, otherwise Mapbox Geocoding v6 reverse.
  - If the lookup fails, the label stays “Current Location”.

**Acceptance/recovery:** Check map token, denied location from Home and Catalogue, Android first-ask copy, custom location sheet, manual search, delayed requests, map-only retry, clusters, full-screen return, pagination, empty/filtered empty states, and dark mode.

Evidence: [src/features/explore/screens/ExploreMapScreen.tsx](../../src/features/explore/screens/ExploreMapScreen.tsx); [src/features/explore/useExploreEntry.tsx](../../src/features/explore/useExploreEntry.tsx); [src/features/explore/README.md](../../src/features/explore/README.md).

## Walkthrough record to complete with the incoming owner

For each flow, record the build/environment, test account role, starting state, successful steps, recovery demonstrated, screenshot/video or test evidence, open defect and the person who can answer follow-ups. Keep tokens, receipts, personal media and account passwords out of the walkthrough notes.

## Explore location search recovery — 2026-11-04

Explore previously refused to search when `GEOCODING_API_KEY` was blank, even with a working `MAPBOX_ACCESS_TOKEN`. Forward suggestions now prefer the configured geocode.maps.co provider when its base URL and key are present; otherwise they use Mapbox Geocoding v6 with the existing public token. This follows Plantzy's configured-provider/fallback approach while retaining Explore's cancellation and debounce. No active environment values, variable names or loading rules changed; existing blank templates already include both keys.

Mapbox requests start after three characters and 300 ms without edits, with provider pacing and a 12-second timeout. Temporary Mapbox suggestions are not cached or persisted. Provider failures remain visible; an invalid configured primary key does not silently switch providers. Reverse lookup still requires the original geocoding provider. Search uses HTTP and works independently of the native Mapbox module; the interactive map still requires a native rebuild.

Selection now protects the chosen label from delayed blur callbacks. Validate on iOS and Android: type a city, choose a result with the keyboard open, confirm nearby results and map center update, clear/retype, and repeat in the expanded map. Live token check returned HTTP 200 with five Chennai features; device interaction remains unverified.

## Audit corrections — 2026-11-04

Feed notifications now belong to a stored account owner. Switching accounts or signing out clears the prior account's notification/read state; late subscription callbacks and refresh responses are ignored. Opening the notification list refreshes through the existing Firestore feed service instead of a placeholder. Same-account refresh preserves read IDs. The first post-upgrade ownership assignment clears unscoped legacy notification cache.

The legacy Discount Code route now offers “View Plans” and opens SubscriptionMain. It explicitly says a supplied code has not been applied; the store controls actual eligibility and final price. There is no implemented arbitrary coupon redemption contract.

Specimen PATCH transport preserves explicit empty editable arrays (including collections, habitat and captured sounds); omitted values remain unchanged and immutable image fields remain excluded. A caller must intentionally supply an empty list to clear it.


## 2026-11-13 — Identification match-card and photo design update

Photo identification shows a five-result Top 5 screen with a location panel and photo-left View Details cards. Step-by-step Possible Matches show five birds first, then five more at a time up to 25, with See less removing the latest five. Sound Possible Matches keep the full list. Both keep their existing not-found/report/edit-answer and recording save/note/player actions. Catalogue-return alternatives keep their previous cards. Detail captures remain unbadged and catalogue photos show Reference. Bounded photo-result summaries persist locally in existing App Logs. See [design scope, implementation and validation](../identification-figma-2026-11-13.md); native/backend acceptance remains open.

## Top 5 database image autoplay — 24 November 2026

Top 5 match cards display all available database/reference image URLs from the match payload (including nested match.imageUrls/images and defaultImageUrl). Rockzy/Shroomzy resolve database filenames using the existing storage URL helper. Uploaded identification photos and local file/content/Photos URIs are excluded. No sample images or static species image lists are added. Each 100pt image carousel advances every four seconds and wraps; touching/dragging/pressing that carousel stops automatic movement for that card until its image list changes. Manual swiping and details/wishlist actions remain available. Single-image cards stay still; failed images are removed independently and all-failed/empty sets show No image. Autoplay pauses off-screen/on background and is disabled for reduced motion.


## Birdzy capture — 24 November 2026

Camera/gallery → shared themed crop → one/two-photo review. Add Another Photo requests a one-time icon-free closer-photo tip and then captures another image. Both photos submit together; a confirmed new crop at the two-photo cap replaces the second without losing the first on cancellation. See [capture guide](../capture-2026-11-24.md).


## Crop and Top 5 port — 25 November 2026

Crop starts with the full photo and supports resizable corner bounds. Identification Top 5 now exposes Report no matches through the app’s existing feedback form; old notes saying it stays hidden are superseded. See [scope and acceptance](../top5-crop-port-2026-11-25.md).

## Settings bottom-sheet previews — 20 November 2026

Settings → Previews → Bottom sheets opens a gallery in the current Light/Dark appearance. It lists every registered AppSheet type, all nine limit/upgrade categories, 50%/70% offers, custom/post/comment action sheets, password create/change, location add/change, removal, plan selection/switching and promotional sheet variants. Select a row to open the real component; close/backdrop/drag follow that sheet's normal dismissal rules. Community Rules can be dismissed with its close control even though backdrop dismissal is disabled.

Preview-only collection pickers use local sample collections. Create/rename/remove, native permission requests and manual geocoding are intercepted in the Settings preview context; callbacks for purchases, passwords, ratings, feedback, reports and other sample actions only close the preview. Plan information may still come from existing read-only pricing hooks. Preview form inputs are interactive but do not submit user changes. The preview context defaults off and is scoped to the gallery.

Post details retains real post/comment/reply data. In dark appearance it follows Figma 9406:7143 spacing, 116-point comment field, compact Send state and bottom action row. Comment/reply More opens Reply / Copy text actions; Reply uses the existing inline composer, Copy text copies only that selected comment/reply. No comment deletion/reporting API is added.


## Home offer fallback and identification name sound — 20 November 2026

For non-premium users who have not dismissed the inline Home offer, Dark shows the active discount banner only while the offer is active and its displayed countdown is positive. In an inactive/disabled discount phase or at zero countdown, show the full-price Upgrade to Pro banner (Figma 9375:212476). Subscribe now opens SubscriptionMain with the plan modal and `discount50: false`; the close control retains existing dismissal behavior. The existing Light banner selection/artwork is preserved.

In dark identification/Bird Details, available name sound playback remains in the 48-point control at the right edge of the full-width name row, 20 points from the page edge (Figma 9375:213219). It uses dark fill, border-0 and a white volume glyph. Existing sound availability, play/stop handler and accessibility labels are retained; no sound button is fabricated when no sound URL exists.

## 2026-11-27 — Explore optimization behavior

Bird's Spotted Now/Year-round tabs, selected-location map scope, map-only trait filters, dedicated filtered Results, details/sound routes and direct wishlist toggle remain. The header Refresh control reloads map and cards while retaining current cards; a failed continuation retries that page. Pending stars are shared across duplicate/recycled cards, survive access-token refresh and ignore obsolete session completions.

Compact/expanded search shares a draft and only the visible field reads suggestions. Late place-name updates do not restart the coordinate search or replace typing. Cluster selection retains the source and extracts unique BirdLife IDs in bounded batches; native fallback, fixed highlight geometry and minimize controls remain. Explore photos use FastImage with a small low-priority prefetch buffer. Native/device visual and performance acceptance remains open.

## 2026-11-27 — Ask AI photo fallback fields

When the existing BirdBot database-unreachable/photo fallback runs, it formats the normalized identification's display `name`, adds a different scientific name once in brackets, and includes `match.summary` when present. A missing name still yields the existing clearer-photo message. The legacy service bridge does not expose top-level `commonName` or `summary`; no endpoint, usage limit, chat/Got Bitten routing or identification schema was changed.

### Detail hero and crop update — 1 December 2026

Birdzy detail carousel autoplay stops permanently for that mounted carousel after touch, drag or arrow interaction; no idle resume is scheduled. A fresh mount can autoplay. The new crop UI hides Rotate in both themes and retains Retake/Confirm placement. See [behavior and QA](../capture-2026-11-24.md#2026-12-01--detail-autoplay-stops-on-interaction-rotate-hidden).

## Wishlist feedback — 1 December 2026

Wishlist removal is immediate only on Top 5; other screens require confirmation before removal (corrected 3 December 2026). Success copy is `Bird added to Wishlist` / `Bird removed from Wishlist`. This supersedes earlier wishlist-popup acceptance steps; historical device observations retain their original scope. See [implementation, validation and pending QA](../wishlist-toasts-2026-12-01.md). Focused Jest: 21 tests passed; native/device acceptance remains open.


## 2026-12-01 — Step-by-step custom location selection

Birdzy’s inline location suggestions occupy layout space beneath the input, keeping rows inside their parent touch bounds on iOS and Android. Selecting a suggestion commits its label and coordinates before blurring the input and dismissing the keyboard. Current-location and recent-location choices remain available below the list. Device acceptance remains open.

## 2026-12-02 — Sound recording window, compulsory crop, mute icons

Sound identification allows up to **60 seconds** of recording. After stop, users must pick a **9 / 18 / 27s** crop (both themes default to the shortest available chip; clearing the chip is disabled). As of 2026-12-09 identify **does not send** `startTime` / `duration`; it uploads the full recorded WAV plus `userLocation`, so the chosen crop does not limit the audio the backend analyses (see [known gaps](KNOWN_GAPS.md)). Wizard Possible Matches no longer offers **Add bird manually**. As a testing aid on Android debug builds (`__DEV__`), the raw recorded WAV is also copied to `Download/Birdzy/` (with an app-external fallback) when the crop step opens (`SAVE_RECORDINGS_FOR_TESTING`; not device-verified). Catalogue/search and Bird Details speaker controls start muted; tapping one unmutes it and mutes any other sound icon on that screen.

## 2026-12-01 — Sound recording maximum and crop markers

Sound identification previously used a 30-second maximum (superseded 2026-12-02 by the 60-second window + compulsory crop above). The auto-finalize interval reads the latest callback through a ref instead of restarting when error callbacks change during renders. The displayed timer and returned duration are capped; JS/Android PCM retention bounds follow the configured max. Pause/resume retains the same session budget. Both red crop markers extend to the graph height and stay inside its left/right bounds.

## 2026-12-01 — Sound crop playback line

The recorded-sound crop preview shows a red playback line over the recorded graph in both themes, starting at the crop start and bounded to the selected end (updated 2026-12-09 to drive the needle on the UI thread via Reanimated `withTiming` / `translateX` without JS state flickering, remove the cropped start/end timing markers, and place a small `32pt` play button inside the cropped frame). Stopping or changing the selection hides the playback line. Crop boundaries remain independent.

## Crop and Top 5 fixes — 1 December 2026

Implemented in Birdzy on `main`: one-finger dragging translates the crop frame within the visible image, corners resize and two fingers retain photo zoom/pan. Full-image initial selection must first be resized or the photo zoomed to allow translation. The editor header has an opaque #111111 background and the stage clips overflow. The existing transition preview stays rendered below the safe-area/navigation region; app-specific processing and native crop export are preserved.

Top 5 cards open their corresponding details page from the whole container; wishlist taps stop propagation. Carousel photo components are limited to current/adjacent pages (two initially, at most three) with Android resize decoding and no fade. The first vertical drag pauses autoplay for the remainder of this screen session using a ref, avoiding render/animation work during repeated scroll reversals; manual photo paging stays available. The five-card list keeps cards mounted without native clipping. Autoplay wraps directly to the first page without sweeping unloaded pages.

Report no matches stretches to the available width with a 32-point minimum height, 24-point radius, one-point themed border and room for larger text. Successful reporting uses a toast. On Top 5, wishlist feedback is toast-only; other screens require confirmation before removal. Collection limits, request guards and failure behavior remain.
The existing shared removal adapter already renders no popup and runs the removal immediately. Its screen/hook completion now also clears the legacy confirmation-visible flag.
Photo, sound and wizard result cards share the press/scroll behavior; existing recording, wizard metadata and navigation are retained. Sound match cards no longer show a play control under View Details; recording playback stays on the Sample / My Recording controls.


## 2026-12-01 — Sound library, wizard and Back recovery

- Sound recording status says **Listening for birds...**. Captures keep the existing 9-second minimum / **60-second** maximum, then require a 9/18/27s crop before identify. A second recording on the same screen resets its stop guard. Back cancels pending startup/finalization; late completion cannot reopen crop. Recording timestamps reset for each new session.
- Photo/sound/wizard results navigate as soon as the response is ready; database thumbnails load independently. The old hidden-image decode wait (up to five additional seconds) is removed. Sound results retain both returned audio and image URLs.
- Photo Top 5, sound and wizard match cards open **BirdDetails inside CameraStack**, with BirdSounds registered there too. Explore details also register **BirdSounds** in ExploreStack so View all sounds works and Back returns to the same bird. Sound list rows (detail preview and Bird Sounds screen) share `BirdSoundRow` (Figma 8890:175751): duration sits top-right on the title row, not under the name. Back from Camera details pops to the original results instance, preserving the sound graph, recording, answers and scroll position. An unsaved sound result carries its recording to the Sample / My Recording row in details. Native swipe Back uses the same stack history. CameraStack details params stay light (no full `otherMatches` copy); the identification results store keeps the match list. Local capture heroes use a solid backdrop rather than a second full-resolution blur decode so opening details over Top 5 does not OOM on large photos.
- Results opened from Unknown retain their **Home → AudioGallery** origin, including no-match retries. Wizard results return to StepByStep to review answers; **Back while editing an answer cancels the edit** and returns to the existing results without starting another analysis. Results with no stack history recover to Home. Only the focused screen registers a custom Android Back handler; a library menu consumes Back to close itself first.
- Sound identify network/server failures keep the recording and offer **Retry identification**. Genuine empty sound results use the **SoundNoMatch** full screen (Try Again re-analyzes in place). High-noise outcomes still offer record-again. Report no matches submits the typed message through the feedback API and only toasts success after acknowledgement.
- Step-by-step analysis requires a finite wizard location; Skip without a location no longer posts invented `0,0` coordinates. Continue stays disabled until location has coordinates; missing location surfaces a clear analyze failure.
- Match-card carousels pause during drag/momentum and resume when the list settles (a card already touched still honors its permanent manual-interaction stop). Initial/batch/window rendering is bounded; prefetch only warms the first five thumbnails.
- Bird Sound Library reloads on focus and ignores stale load responses after leaving. **Identified** opens its saved specimen details; **Unknown** opens sound identification. Unknown Rename updates the saved specimen common name. Delete loads the latest specimen and PATCHes only its `userCapturedSounds`, removing the selected URL after server success. It never deletes the bird or other clips; a failed/missing-owner delete remains visible with an error. Menus render in the screen rather than overlapping a native confirmation modal. Undo on a newly saved unknown recording deletes that newly created specimen before dismissing the saved state.
- Wizard current-location selection displays the resolved place in its row, with loading and failure recovery. Today/past dates are selectable; future dates and forward navigation beyond the current month are disabled, with a store-level date guard. Catalogue/search details expose Add to Wishlist (the former Add bird manually CTA is removed).
- Language onboarding is excluded at the user's explicit request; existing onboarding is unchanged.

Implementation is source/test verified. Physical microphone, live gallery writes, light/dark visual geometry and release scrolling/FPS still need device acceptance; see QA_AND_OPERATIONS.md.

## Wishlist confirmation scope — 3 December 2026

Top 5 Matches adds/removes immediately with toast feedback. On every other screen, tapping a filled Wishlist star opens the removal confirmation popup before changing state or sending the removal request. Cancel, Close and Android Back leave the item saved. Confirm runs once, closes the popup and retains existing success/error feedback. Adding stays immediate. Details pages reached from Top 5 still require confirmation because they are outside the Top 5 screen.

Birdzy changes remain on main. Catalogue, Search, Wishlist and Bird Details recover their existing popups; Explore confirms through the shared host and rechecks account ownership afterward. Photo Top 5 explicitly opts out; sound/wizard Possible Matches require confirmation. Existing unrelated local auth/navigation work is preserved.

Shared RemoveFromWishlistConfirmation defaults to confirmationRequired=true and reuses the app’s existing dialog layout; explicit false is reserved for Top 5. WishlistRemovalConfirmationHost and the UI-only wishlistRemovalConfirmation service cover direct star handlers that did not previously own a dialog. They resolve confirmation/cancellation without changing API or data-layer semantics; duplicate pending prompts are rejected and stale callbacks cannot dismiss a newer prompt.

## Wishlist popup design and menu restoration — 3 December 2026

Compared the catalogue/details popup with d06d377’s parent and restored that exact component layout, including its dark trash illustration, translucent dim, single question and top-right CloseIcon. Loading/duplicate guards remain. The Catalogue details meatball already includes the saved-state Remove from Wishlist action; it is retained. Changes remain on main.

All removal popups retain an X in the top-right corner. X/Cancel/Back dismiss without removal; successful confirmation closes through the guarded handler. No extra item-name subtitle is introduced. Only Top 5 skips confirmation.

## 2026-12-04 — report acknowledgement and synchronized Top 5 photos

Implemented: Report No Matches closes its form and shows “Sending your report…” immediately. Success is shown by toast only after the existing API accepts the report; failure uses a toast and enables retry. Duplicate sends are blocked while pending and after success. Backend latency itself is unchanged.

Top 5 photo cards share one four-second screen clock. All expected cards, including the fifth, must have their current and next photos decoded before any advance. Photos remain mounted during native horizontal slides; decoded loop copies avoid swapping the displayed image source. At most four photos per card are decoded at once. Vertical scrolling pauses the shared clock and resumes it afterwards; a manual horizontal swipe stops only that card. Background, navigation blur and reduced motion suppress autoplay.

Validation: Five focused Jest suites passed (26 tests), including existing match card and flow integration.. Regression tests cover a slow fifth image, shared timing, loop rebasing, photo loading failures, pause/resume, immediate slow-request acknowledgement, duplicate prevention, failed requests and retries. Native device scrolling/FPS, visual blinking, real backend delivery and release builds were not verified. QA acceptance remains open; owner unassigned. Repeat continuous up/down scrolling through at least three image loops, including unequal gallery sizes and slow network, and verify fifth-card synchronization and toast-only reporting.

## 2026-12-04 — Explore location and navigation recovery

A manually chosen place is remembered only in memory within the account session; reentry opens it without waiting for GPS or another permission gate. Session invalidation discards the remembered place, including in an already-mounted screen. Identification's separate location flow remains separate.

On entry without a manual place, Explore tries a last-known fix (3 s native limit plus a 1 s JS guard), then a recent fix (8 s plus guard) if no usable fix was available. An old usable fix can refine in the background only if the device moved at least 500 m and no search, new selection, blur or session change intervened. Android uses Play Services fused location with the library's fallback if unavailable; iOS provider configuration is unchanged. A missing fix still remains possible.

GPS failures and denied explicit retries show inline recovery, including with an existing selected place. Explicit retry can request permission when requestable; the helper is asked not to show a blocking settings alert for blocked access. Search and navigation invalidate pending GPS/permission results; a filter sheet or another screen must not be covered by late recovery UI. Filter-option responses also cannot open sheets after blur.

The search draft survives blur/late labels and compact/expanded handoff. Native select-all and autocorrection are disabled; suggestions are bound to the current query. The original reported Seattle/Tarnos incident is not claimed reproduced on Birdzy.

Birdzy has an expanded selected-group preview with **View all** → `ExploreArea`, plus filtered Results after map filters. Results / area headings use live counts; grids search common/scientific names. Focused Results hardware back closes an open filter sheet first, otherwise pops once. The shared back manager already removes hidden Catalogue handlers. Native cluster labels now respect collisions; existing fixed circle radii, selected-area design, 100 km map and recenter behavior are retained.

## 2026-12-07 — Explore V1

Birdzy retains its location-only list endpoint, map-only traits, BirdLife IDs, selected-location 100 km data scope and existing Home/Catalogue entry flow. Spotted Now and Year-round switch the nearby list. The map stays the selected place and is not reduced to the active tab. While a cluster is selected, those two tabs show that group’s cards and counts (Year-round is the group size; Spotted Now is how many of its loaded birds are spotted). Clear, or tapping the purple area, restores the place-wide counts. The Current Location row describes that context; the selected area matches the purple legend swatch in both themes.

Tapping the selected group deselects it; a different group replaces it. Expanding while a cluster is still being read keeps its loading panel, which sits above the map's loading cover. Spotted Now draws only in-season birds once its list has fully loaded; while the list is incomplete every bird stays. While a group is selected the map layer is frozen, so zoom and pan do not change it. Open: the selected group's sightings are still removed from the source by design on this branch (see the 2026-12-11 changelog entry). Tab changes retain geographical context, while camera gestures/cluster splits do not replace the grid. Taps no longer auto-zoom. The selected area keeps its ground size if the user zooms. Native clusters use point-count labels; the selected group’s green sightings are removed until it is cleared. V2 interaction guidance/directions are deferred. See CHANGELOG and the updated audit for validation/open native acceptance.

## 2026-12-08 — Explore map UI polish

Header refresh “?” removed. Cluster counts restored. As of 2026-12-10 the selected area is the translucent purple legend swatch and its green sightings are removed. Selected Current Location value uses reverse-geocoded place name. Search focus shows ✕ instead of auto-clearing; ✕ dismisses. Grid cards keep equal column width with few results. Partial “tab species resolved” line removed. Device acceptance remains open.

## Identification and recording updates — 8 December 2026

Implemented source behavior (device acceptance remains open):
- Top 5 cards have independent sound on/off controls over the photo and retain synchronized photo scrolling. Details taps stop event propagation and navigate with the species ID, without the nested match payload; the details screen fetches the species data.
- Step-by-step Possible Matches show five birds first, then five more at a time up to 25. See less removes the latest five. Sound Possible Matches still show the full fetched list.
- Step-by-step has no Skip beside the progress bar, including editing. Try again from a failed wizard starts at question one with fresh answers.
- Recording copy follows the supplied crop design. Unselected spectrogram regions are darkened; playback progress ignores delayed backwards player ticks. Historical crop presets were 9/18/27 seconds with a 27-second maximum; superseded by the 19 December 2026 PRD alignment below.
- Sound library membership uses a linked collection specimen ID: linked recordings are Identified; the rest are Unknown. Opening Unknown shows a recording preview without crop controls and a Try again CTA. Try again opens Choose a Method; Sound reveals the crop editor for that recording. The separate Crop menu still opens the editor directly.
- Two native microphone denials (or native blocked status) select the existing Manage Settings recovery popup. Granting permission clears the persisted denial count.
- Free lifetime allowances are separate: photo 30, sound 10, step-by-step 10 by default; Premium remains unlimited. Existing five-failure grace is retained independently per mode. Limit sheets retain their existing chrome with mode-specific copy. The existing Pro gates begin after the free Overview/Family content; no earlier gate was added.

Design references: [Top 5](https://www.figma.com/design/wkpRZxcGSwbl6nOU2VvESd/Bird-Identifier-App?node-id=9976-62770), [recording crop](https://www.figma.com/design/wkpRZxcGSwbl6nOU2VvESd/Bird-Identifier-App?node-id=10253-41495), [provisional possible matches](https://www.figma.com/design/wkpRZxcGSwbl6nOU2VvESd/Bird-Identifier-App?node-id=10416-23847), [sound flow](https://www.figma.com/design/wkpRZxcGSwbl6nOU2VvESd/Bird-Identifier-App?node-id=8890-176470).

## Full-stage iOS cropper — 9 December 2026

iOS camera identification uses Plantzy’s full-width photo viewport, measured between the safe-area-aware title bar and bottom controls. The photo initially covers the stage without distortion. Pinch, move, corner resize, Confirm and Retake retain their existing contracts. Existing Android frame sizing is retained for Birdzy, Rockzy and Insecto; Shroomzy includes the pending Plantzy port.

### Sound upload format diagnostics — 10 December 2026

Before identification, WAV header/data consistency and supported encoding are validated. Unsupported/non-WAV recordings are rejected locally; supported 8/24/32-bit integer and 32-bit float WAVs are converted to 16-bit PCM. The live capture path is mono at 22,050 Hz. Android debug builds attempt to save both raw and validated upload copies to `Download/Birdzy/`, falling back to `Android/data/<applicationId>/files/Birdzy/`. Upload copies use `birdzy-upload-*.wav` with `.wav.json` diagnostics. Saving is best effort and does not prevent identification; release builds do not export automatically. The newly added automatic export is pending device acceptance.

### Card speaker recovery — 10 December 2026

Catalogue, Search, Explore list and match-card speaker controls use the shared card playback hook. A second tap cancels the active/pending sound, switching cards starts the latest request, and blur invalidates late callbacks. Remote sounds are played from a cached file URI. A failed or empty download does not stream the original URL; distinct alternate URLs are tried, and total failure resets the icon and displays Sound unavailable. If the native player does not start within 12 seconds, the card gives up and stops the player. Explore list cards explicitly opt into AppCard’s speaker control. Android release playback requires rebuilding with Nitro JNI keep rules and the player start-promise patch; debug playback alone is insufficient acceptance.

**Sound tap latency (2026-12-15):** Remote clips still must land in the disk cache before play (not streamed). Bird Details / Bird Sounds prefetch listed remote URLs on mount; Catalogue and Search prefetch the first sound of visible cards. Prefetch and play share one download promise. Switching clips overlaps cache resolve with stopping the previous player. A cold tap on an uncached URL can still wait on the network download.


## 15 December 2026 — audit recovery rules

- Catalogue reset/logout invalidates outstanding reads and local mutation completion. Switching search/list/cache context ignores earlier list results. A failed wishlist operation restores only that bird; successful changes to another bird stay visible. Same-bird duplicate network toggles are blocked while pending.
- Ask AI initial, text/suggestion and image sends run in order through one screen queue. Each checks the daily allowance after earlier replies finish and their usage writes complete. A failed request releases the queue; the composer send button is disabled while a reply is being generated. Backend conversation identity and authoritative multi-device quotas remain unverified.
- Version prompts ignore malformed Remote Config version strings and remain disabled without a platform store destination. A minimum-only update displays that minimum version. No Firebase values were deployed by this audit.

## Single-image identify — 17 December 2026

Birdzy identify is single-image only, matching Shroomzy. Camera/gallery → crop → one-photo review → **Identify Bird**. The review shows removal (returns to camera) and Identify Bird only: no Add Another Photo, no empty second slot, no "Retake photos" and no closer-photo tip. A newly confirmed crop replaces any previous selection. The multi-image flow (two-photo review, Add Another Photo, closer-photo tip, second image submission) is preserved as `// multi-image:` comments and cap constants (`MAX_CAPTURE_IMAGES`, `MAX_REVIEW_PHOTOS`, `MAX_CAMERA_IDENTIFY_IMAGES`) so it can be restored. Supersedes the two-photo behavior in the 24 November capture section above.

## 19 December 2026 PRD flow corrections

Acquisition popups begin on open 2 then every fifth open. Sound identification exports the selected 10/15/25-second WAV segment before upload; results show five matches. Initial identification collection save locks Identified and allows additional Wishlist/custom selections; each destination is a separate specimen. Partial saves are reported, with no atomic rollback. Sticky Home promotion dismissal survives Home remounts within the JS session. See [coverage](../prd-coverage-2026-12-19.md) for remaining contracts and acceptance.

## 19 December 2026 app-side follow-up

Share prepares up to two cached image files, then opens the native sheet with text/store links; failure shows an error. Likes on one post appear in one notification row; opening it reads all members. Collection Save keeps the picker open on partial failure, marks successful destinations Saved and retries only remaining selections. Comment menus expose owner Edit/Delete and viewer Report; edit preloads text, delete requires confirmation, and failed edit/report keeps the draft. Deleted parent threads preserve other users' replies. See [backend handoff](../prd-backend-handoff-2026-12-19.md).

## Firebase comment flow correction — 19 December 2026

Create/reply/like/edit/delete/report now use Firebase HTTPS with the existing app session. Firebase verifies that session via existing `/auth/me`; the caller cannot select an actor/owner identity. Native Firestore listeners keep the same IDs and live updates. Create/counters/notifications are atomic, deletes decrement once, desired-state likes are idempotent, and the app prevents simultaneous likes on the same comment/reply. A failed request preserves drafts and allows retry. The new rules require the matching client rollout; [deployment is pending](../../functions/README.md).

## Remaining PRD client corrections — 19 December 2026

Rate Us: 5 stars opens the store review path and stops future prompts; 1–4 stars require submitted feedback before the prompt stops. Bird Details Calls & Songs preview personal recordings plus one call and one song; View all lists calls, then songs. Ask AI first visit explains text and photo questions. Settings → Manage Subscription opens the subscription screen. Unknown library long-press includes Notes. Feed cards show both post images when present. Home inline promotion returns on the next Home focus; the sticky banner stays dismissed for the session.
