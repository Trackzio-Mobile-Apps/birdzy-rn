# Explore Near You

Ported from Shroomzy's `codex/explore-reliability-fixes` branch (local reference commit `7d57155`), adapted to the Birdzy API contract at https://birds-api.trackzio.com/docs/core-module.

## Updating the feature

- `assets/`: Home map artwork, empty-state artwork and map controls. Replace files in place to update the visuals together; `assets/index.ts` is the asset registry.
- `content/explore.strings.ts`: Home copy, screen labels, empty/filtered/wide empty states and accessibility text.
- `content/explore.colors.ts`: Search border, tab colors, map activity colors, home/catalogue map-banner outline and matching legend colors.
- `content/explore.config.ts`: API paths, supported map filters and map search radius (100 km).
- `useExploreEntry.tsx` / `useExploreLocationToggleFlow.ts` / `useLocationPermissionGranted.ts`: shared Home and Catalogue entry into Explore with the location-permission flow.
- `services/`: Location-only nearby list API, bird GeoJSON API and response processing.
- `components/` (`HomeExploreNearYouSection`, `ExploreEntryButton`, `ExploreTabBar`, …), `screens/`, `hooks/`, `utils/`: Explore-specific UI and behavior. Shared account, wishlist, permission and bird detail components remain integrated with Birdzy.

Species images are supplied by the Birdzy API (`defaultImageUrl`, falling back to `imageUrls`); they are not bundled placeholder sightings.

## Map setup

Set a **public** `MAPBOX_ACCESS_TOKEN` (`pk.*`) in the desired environment file (`.env.dev` / `.env.prod`), then select that environment and rebuild. No token is included or copied from Shroomzy. When no token is configured, the screen keeps location search and nearby results available and explains that the map is unavailable.

The React Native Mapbox dependency and both lockfiles are updated. Android includes the Mapbox Maven repository; the iOS Podfile includes Mapbox's pre/post-install hooks. Run `npm run pod:install` after dependency changes and rebuild the native app. The iOS pods were installed successfully during implementation; a device build and live map rendering still need verification with a token.

## API behavior

- `POST /core/archetypes/explore-near-you`: sends only `{ location: { lat, lng } }`; pagination and `growingNow` / `yearRound` tabs go in query parameters. The legacy wire name `growingNow` is displayed as **Spotted Now**, using `spottedNowCount` and `isSpottedNow` from the bird response.
- `POST /core/archetypes/explore-map-geojson` (no body; bounds and filters in query parameters): always supplies explicit bounds. Filters apply to map activity, not the nearby list. Map activity spans all seasons and is independent of list pagination and tabs.
- Map selections match species using `birdsLifeId`, never an observation ID. A selected group shows matching **loaded** birds; scrolling to the end of the list automatically loads the next page (same as the unselected Spotted Now / Year-round lists).
- Map bounds handle the date line. Invalid coordinates are discarded; multi-value traits preserve OR semantics, including array-valued `birdType`. Map responses are clipped to the configured radius and duplicate observations are removed.
- Search, map and card requests use cancellation and freshness checks. New locations and account cleanup invalidate pending work. Repeated or non-advancing pages stop pagination. Retry-After is preserved for bounded retry of read requests.
- Explore's location stays separate from an in-progress identification. Manual search works without GPS permission; “Retry current location” can request access or open Settings.

## Verification

Explore regressions: `npm test -- __tests__/explore --runInBand`.

Type-check: `npx tsc --noEmit`.

Device checks still required: permission grant/denial and Settings return, offline map retry, cluster selection, zoom/recenter, expanded map, dark mode and wishlist/details return on iOS and Android. The docs contain an inconsistent pagination example (default page 1, example response page 0), so live backend pagination should also be confirmed.

Implementation verification: 30 Explore regressions passed; the default TypeScript check, Explore lint (zero warnings/errors), and Android production JavaScript bundle passed. The full Jest run reported 696 passed and 7 failed across existing spectrogram rendering, camera free-scan prompt, and image-routing performance tests; those tests and their production code were not changed. Native device rendering was not tested.

## Mapbox native module missing (2026-11-04)

If Explore reports `@rnmapbox/maps native code not available`, the installed binary has no `RNMBXModule`. A public token or Metro reload cannot install native code. The Mapbox dependency, Podfile hooks and Android Maven repository are already configured. Rebuild and install the matching app flavor:

- iOS development: `npm run pod:install`, then `npm run ios:dev`.
- iOS production configuration: `npm run pod:install`, then `npm run ios:prod`.
- Android: `npm run android:dev` or `npm run android:prod` for the installed flavor.

Close the old app before opening the rebuilt installation. Verify Explore on that installation: map tiles, search, selection and expanded map, plus nearby results. Do not treat a JavaScript bundle as native-linking verification.

`ExploreMapView.tsx` checks `NativeModules.RNMBXModule` before loading the SDK-backed `ExploreMapView.nativeMap.tsx`. Older binaries display an update message while location search and nearby results remain accessible. This fallback does not provide an interactive map; a native rebuild is required. No environment variable names or loading behavior changed.

## Explore location search recovery — 2026-11-04

Explore previously refused to search when `GEOCODING_API_KEY` was blank, even with a working `MAPBOX_ACCESS_TOKEN`. Forward suggestions now prefer the configured geocode.maps.co provider when its base URL and key are present; otherwise they use Mapbox Geocoding v6 with the existing public token. This follows Plantzy's configured-provider/fallback approach while retaining Explore's cancellation and debounce. No active environment values, variable names or loading rules changed; existing blank templates already include both keys.

Mapbox requests start after three characters and 300 ms without edits, with provider pacing and a 12-second timeout. Temporary Mapbox suggestions are not cached or persisted. Provider failures remain visible; an invalid configured primary key does not silently switch providers. Reverse lookup still requires the original geocoding provider. Search uses HTTP and works independently of the native Mapbox module; the interactive map still requires a native rebuild.

Selection now protects the chosen label from delayed blur callbacks. Validate on iOS and Android: type a city, choose a result with the keyboard open, confirm nearby results and map center update, clear/retype, and repeat in the expanded map. Live token check returned HTTP 200 with five Chennai features; device interaction remains unverified.

## Filter Results screen — 2026-11-24

Applying at least one filter from the Explore map's filter sheet now opens **Results** (`screens/ExploreFilterResultsScreen.tsx`, route `ExploreFilterResults`), built from Figma `Plant app (Dark mode)` node 8947:19104 and adapted to birds. It contains back, a name search, the filter button with a count badge, a **Results** title, removable filter chips (`components/ExploreFilterChips.tsx`) and a 2-column grid that reuses the Explore bird card (`ExploreResultCard`: image, wishlist star, common + scientific name). Chip colours use Birdzy's brand border token, not the plant app's yellow.

The API decides how results are found. `explore-near-you` accepts only a location, so filters cannot be sent to it. `explore-map-geojson` does accept `birdSize`, `birdType`, `conservationStatus` and `habitat`, and its results are clipped to the 100 km radius. Results therefore show nearby birds whose `birdsLifeId` appears in the filtered map activity (`utils/filteredNearbyResults.ts`). `hooks/useNearbyBirdsForFilters.ts` reads the `yearRound` nearby list, 20 per page, until every filtered species is found, the list ends or 15 pages have been read. If the 15-page limit stops it early, a note says that farther matches may be missing. The search box only filters the loaded results by common or scientific name; it does not call the API.

Filters stay in the Explore store, so the map and Results always use the same filters. Removing a chip or re-applying filters on Results also refreshes map activity. When the last filter is removed, the screen returns to the map. Filter-sheet options come from `exploreService.getExploreFilterOptions()`, which both screens use.

Verification: `npm test -- __tests__/explore --runInBand` passed: 13 suites and 64 tests, including the new `filteredNearbyResults.test.tsx`. `npx tsc --noEmit` reported no errors in `src/features/explore` or `src/navigation`; the errors it did report are in other parts of the repo (`mushrooms-reactNative/`, AskAI) and were already there. The screen has not been run on a device. Still to check on iOS and Android: Results rendering in light and dark mode, chip wrapping with large font scale, the badge count, wishlist toggling, opening bird details and coming back, and live filtered results for a real location.

## Minimize button on the expanded map — 2026-11-24

The expanded map has a 32 px **Minimize map** button directly below the target (recenter) button, 4 px apart in the bottom-right corner, as in Figma `Bird Identifier App` node 9376:269342 (`arrow-shrink-01-sharp`). Tapping it returns to the map inside the screen, the same as the ✕ in the header. Light mode uses `assets/icons/arrow-shrink.svg`, whose geometry matches the Figma asset. Dark mode uses the new `assets/icons/arrow-shrink-dark.svg`, the same shape with a white stroke. Both render at 20 px.

Verification: `npm test -- __tests__/explore --runInBand` passed: 14 suites and 65 tests, including the new `ExploreMapMinimize.test.tsx`. That test uses a mocked Mapbox to check that the button appears only when the map is expanded, sits right after the target button and closes the expanded map. Not yet checked on a device on iOS or Android, in light or dark mode.

## Request/cache optimization — 2026-11-27

See [the audit and implementation record](../../../docs/audits/explore-optimization-2026-11-27.md). Bird's location-only list endpoint, 100 km map scope, BirdLife IDs, map-only filters and bounded Year-round Results resolution remain unchanged. The store now owns TTL/LRU first-page, snapshot-bound continuation and account-scoped map caches, targeted pagination retry and explicit map/list Refresh. Session cleanup invalidates async owners before storage awaits; shared pending stars survive recycling and token refresh. Native cluster geography stays stable, photos use an Explore-only FastImage slot, and only the visible search input requests suggestions. Native/device performance acceptance remains open.

## Reliability audit against main — 2026-12-04

The follow-up audit keeps Birdzy's location-only list endpoint, selected-location 100 km map, map-only traits, BirdLife IDs, Spotted Now/Year-round tabs, confirmation/toast behavior and native-module fallback. It does not adopt Mushroom's v2 endpoint, bbox list body or viewport-driven refetching.

Explore now tries a last-known device fix before a recent fix, uses Android's fused provider when available, and bounds native waits in JavaScript. Manual places are retained in memory for the account session and skip another permission/GPS gate on reentry. Beginning a typed search, covering the screen or changing sessions invalidates old GPS/refinement ownership. Explicit permission retry still requests access when possible; a blocked/failed lookup uses inline recovery rather than automatic blocking alerts.

Typing survives blur, late place labels and presentation handoff; native select-all/autocorrect are disabled and suggestions belong to the current query. Filter-option responses cannot present a sheet over another screen. Results owns hardware back only while focused, closing its sheet before popping one level. Results search filters loaded cards. Expanded map **View all** opens `ExploreArea` (searchable grid of the selection).

Wishlist add reuses one specimen preflight while retaining Bird-specific archetype matching, identified-specimen protection and backend-conflict/specimen fallback. Cache location identity is independent of coordinate property order. Complete tab round trips already reuse fresh list/map snapshots and are now covered explicitly. Cluster labels use native collision placement; Bird's existing fixed marker radii remain unchanged.

See [dated audit](../../../docs/audits/explore-optimization-2026-11-27.md#2026-12-04--ten-issue-audit-on-main), [handover flows](../../../docs/handover/FLOWS.md#2026-12-04--explore-location-and-navigation-recovery) and the latest CHANGELOG validation. No live map-speed improvement or original Seattle/Tarnos incident reproduction is claimed; device/backend acceptance remains open.

## 2026-12-07 — V1 alignment

Birdzy retains its location-only list endpoint, map-only traits, BirdLife IDs, selected-location 100 km data scope and existing Home/Catalogue entry flow. Map membership now follows the selected tab through existing list pages. Selected geographical bounds remain across tab-source changes rather than retaining only the originating tab’s species IDs. The Current Location row describes that context; selection/legend are orange in both themes.

Single sticky geographic selection, tap-again deselection and native cluster circles are implemented. As of 2026-12-14 a selected cluster removes green sightings inside the disc and shows the solid selected color, with the point count still drawn on it. Cluster count labels use `DIN Offc Pro Medium` for the SDK’s streets-v11 / dark-v10 styles. Spotted Now / Year-round show that group. See docs/audits/explore-optimization-2026-11-27.md and handover CHANGELOG for validation and deferred backend/native/V2 acceptance.

## 2026-12-08 — Map UI polish

- Header no longer shows the broken refresh “?” control.
- Every green disc shows a count (abbreviated for clusters; 1 for a lone sighting) and scales with zoom. Green activity discs use a **36 → 48 → 60 → 72** px ladder (lone **36**); the selected disc is **72** px with Figma fill rgba(114,84,129,0.20) and stroke #785284. A selected group removes its green sightings, keeps the count, and shows a photo pin for each species. Spotted Now and Year-round list that group until it is cleared. Expanded selection: **View all** → `ExploreArea`; a lone selected bird uses the Figma floating card (`8717:61771`).
- Selecting an area reverse-geocodes the center into the Current Location value.
- Spotted Now / Year-round cards use fixed column widths (no full-width orphan card).
- Search focus keeps the label and shows ✕; ✕ clears and dismisses. Typing edits the label instead of replacing it on the first character.
- Partial membership status line under the map is removed.
- The radius sentence under the location card is not shown.
