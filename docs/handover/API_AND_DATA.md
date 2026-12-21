# Birdzy — APIs, data and integrations

Reviewed: 2026-11-02. Evidence: current local source and existing repository documentation. Device, store and backend behavior needs the acceptance checks below.

## Request ownership

App API entry/reference: [src/services/api/features/core.api.ts](../../src/services/api/features/core.api.ts). Environment resolution: [src/constants/env.ts](../../src/constants/env.ts). Account/session entry: [src/features/auth/auth.store.ts](../../src/features/auth/auth.store.ts).

Trace the actual client for authorization, refresh, multipart boundaries, timeouts and error normalization. Do not assume every feature uses one transport: provider lookups, Firebase operations and separate appraisal services can differ. An API method existing in source is not proof the endpoint is available on the deployed host.

## Data identities and boundaries

- **Public record/archetype:** the catalogue identity returned by the domain backend.
- **Saved specimen:** the account’s editable saved record, with its own identity and collection membership.
- **Collection:** the grouping identity; do not pass a display name where an object ID is required.
- **Account/guest:** owns private records and entitlements. Clear or invalidate private caches and in-flight work on account changes.
- **Store transaction:** purchase identity used for durable verification/recovery; not interchangeable with a UI offer label.
- **Media:** local preview/capture versus uploaded URL. Preserve the selected media through crop/upload, and do not persist temporary provider URLs as bundled assets.

Birdzy map observations carry a separate observation ID; match list species through `birdsLifeId`, then navigate/save with the archetype or specimen ID required by the target screen.

## API path discovery

These are path declarations found in source, intended as navigation aids for a developer. They are **not** a live availability matrix and may include compatibility helpers. Parameterized URLs and paths assembled dynamically must be checked in the linked source; generated lists alone are not an API contract.

- `/auth/forgot-password` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/guest-login` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/login` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/me` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/parse-google-purchasetoken` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/referrals` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/refresh-auth-token` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/resend-verification-mail` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/reset-password` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/signup` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/social-login/apple` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/social-login/google` — [src/services/api/axios.ts](../../src/services/api/axios.ts)
- `/auth/subscribe/apple` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/subscribe/google` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/unsubscribe/apple` — [src/constants/api.ts](../../src/constants/api.ts)
- `/auth/unsubscribe/google` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/ai/identify` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/ai/identify-sound` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/explore-map-geojson` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/explore-near-you` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/fetchAll` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/filteritems` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/getDetails` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/identified/add` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/specimens-of-the-day` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/stats` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/step-by-step` — [src/constants/api.ts](../../src/constants/api.ts). Callers pass location, seen date, and optional size. `coreApi.stepByStep` posts those fields and does not send the client-only `region` id. Catalogue Near You and the Collection Near You preview use `resolveBirdDiscoveryLocation` (GPS, or the saved birding-region centroid).
- `/core/archetypes/wishlist/add` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/archetypes/wishlist/remove` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/chat` — [src/constants/api.ts](../../src/constants/api.ts). Ask AI still sends text and photos here. When that call returns 500 “ornithological database is currently unreachable” and a photo was attached, the screen falls back to `POST /core/ai/identify` and shows the top bird match. Text-only chat has no fallback.
- `/core/collections/add` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/collections/delete` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/collections/fetchAll` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/collections/getDetails` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/collections/stats` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/collections/update` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/gallery/audio` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/add` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/delete` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/fetchAll` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/filteritems` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/getDetails` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/stats` — [src/constants/api.ts](../../src/constants/api.ts)
- `/core/specimen/update` — [src/constants/api.ts](../../src/constants/api.ts)
- `/device` — [src/constants/api.ts](../../src/constants/api.ts)
- `/gallery/audio` — [src/constants/api.ts](../../src/constants/api.ts)
- `/got-bitten` — [src/constants/api.ts](../../src/constants/api.ts)
- `/maps/geocode` — [src/constants/api.ts](../../src/constants/api.ts)
- `/maps/places/search` — [src/constants/api.ts](../../src/constants/api.ts)
- `/maps/reverse-geocode` — [src/constants/api.ts](../../src/constants/api.ts)
- `/maps/static` — [src/constants/api.ts](../../src/constants/api.ts)

## External service configuration

- Core/domain API: resolve this app’s origin from [src/constants/env.ts](../../src/constants/env.ts).
- Firebase: review tracked native configuration, rules/indexes and Firebase initialization before changes to feeds, notifications or media.
- Billing: [src/features/subscription](../../src/features/subscription) owns the client purchase/restore path; store product setup and backend confirmation still need console/backend ownership.
- [src/features/explore/services/explore.api.ts](../../src/features/explore/services/explore.api.ts)
- [src/services/ai/ai.service.ts](../../src/services/ai/ai.service.ts)

## Change approach for an API contract

1. Capture an approved example of the request/response, keeping credentials and personal data out of the document.
2. Confirm method, route, base URL, auth, query/body fields, identifier type and page-index convention.
3. Update request/response types, transport, mapper, state lifecycle and every affected screen call site together.
4. Distinguish completed-empty, permission/limit, server/network failure and malformed data; keep retry behavior appropriate to read versus mutation semantics.
5. Test stale response/account switching, pagination duplicates and rollback after failed optimism.
6. Update this guide, the relevant specialist API doc and [CHANGELOG.md](CHANGELOG.md), including any required backend deployment coordination.

## Identification photo on specimen add — 2026-11-06

`POST /core/specimen/add` receives `imageUrls` with the user photo first, then catalogue URLs, plus `userCapturedImages` for that same photo. The stored URL is `https://storage.googleapis.com/{bucket}/posts/images/...`, not a token download URL. `PATCH /core/specimen/update` must not include `imageUrls`, `images`, `image_urls`, or `userCapturedImages`. No new Storage rule is required. `fetchAll` may prefix a catalogue folder onto the stored URL; the client displays the inner `https://` URL. Live backend acceptance of this payload is not yet recorded.

## Explore map method correction — 2026-11-04

Explore uses `POST /core/archetypes/explore-map-geojson` with no request body; explicit `bbox` and scalar trait filters remain query parameters. This matches the Shroomzy client in `Shroom-Ai/src/services/api/features/explore.api.ts`. The previously implemented GET returned a user-reported 404 from the Bird API. The client still expects a raw GeoJSON FeatureCollection and preserves authentication, cancellation and independent map rate limiting. A successful authenticated POST against the deployed Bird backend remains to be verified; the method change is verified by mocked client tests, not a live response.

## Audit corrections — 2026-11-04

`flattenBirdSpecimenUpdate` now preserves explicit empty arrays for editable list fields, instead of silently discarding clearing requests. Unknown/immutable fields remain excluded. Mock contract regressions cover this; live clearing semantics still require backend acceptance.

Notification-list refresh uses `feedService.fetchFeedNotificationDocuments` and the existing Firestore subscription remains active. Refresh results are scoped to the current owner/generation; stale responses cannot repopulate a different account's state. No new HTTP endpoint was invented.


## Birdzy capture — 24 November 2026

The existing multi-photo identify request still receives up to two raw selected image URIs via DiagnosisLoading. No endpoint or schema changes. The local has_seen_closer_photo_v1 preference is per install, retained across logout. See [capture guide](../capture-2026-11-24.md).


## Crop and Top 5 port — 25 November 2026

No endpoint/schema changes. No-match feedback includes the user message and shown candidate names, sent through the existing product feedback service. Saved user-photo paths/URLs follow the app-specific policy documented in the port guide. See [scope and acceptance](../top5-crop-port-2026-11-25.md).

## Quiz artwork cleanup — 18 November 2026

The existing quiz/archetype IDs have not changed. Bundled mushroom photographs have been removed; all eight legacy IDs currently use Birdzy's generic bird mascot. `quizImageMap.ts` no longer consumes `quizMushroomImage_*` Remote Config values or the inherited mushroom URL defaults for display; its remote image map is empty, and rendering uses curated bundled artwork. Backend/API payloads and Remote Config key definitions are unchanged. Distinct approved bird artwork and a bird-specific remote image contract are open product work (owner unassigned).

## 2026-11-27 — Explore API ownership and caching

`explore-near-you` remains a location-only Bird POST with tab/page query parameters; it was not replaced by Mushroom v2. Bird trait filters/radius are used only for map GeoJSON, and the filtered Results screen still resolves Year-round pages locally against map BirdLife IDs (maximum 15 pages). The map continues to cover the selected location's existing radius; gestures do not introduce viewport queries.

First-page, continuation and map responses have separate 12-entry / three-minute in-memory caches. Continuations include their page-one snapshot identity. Cache reads do not extend the original expiry. Private list/page caches clear on screen exit or wishlist invalidation; geography may remain only in the same account/session and clears across scope/full reset. Invalidated responses cannot refill old snapshots. Failed pagination retries that page without dropping earlier cards; `paginationStalled` stops repeated/empty/non-advancing pages without changing backend totals. Refresh bypasses both result caches while retaining cards; map retry is independent.

Endpoint gates retain 300 ms spacing and now limit simultaneous reads to two per endpoint. Independent map bbox/habitat reads share cancellation, preserving trait/query semantics. Read-only rate recovery remains bounded; wishlist mutations are not automatically retried. Boundary validation rejects malformed Bird IDs/photo values/counts/pagination and unusable nonempty map responses, and deduplicates first-page cards without changing server totals.

Development-only `getExploreDiagnostics()` / `resetExploreDiagnostics()` expose bounded aggregate request timing/outcome/cache counters, without coordinates, IDs, URLs, tokens or payloads. See [the audit](../audits/explore-optimization-2026-11-27.md) for validation and open backend/device evidence.

## 2026-11-27 — Normalized photo replies in Ask AI

The existing `aiService.identifyMushroom` Bird compatibility method returns normalized identification entries with `name`, `scientificName` and the raw matched record in `match`. Ask AI photo fallback consumes `name` / `match.summary`, not nonexistent top-level `commonName` / `summary`. A formatter regression uses the real Bird normalizer to exercise this boundary. This is a client display correction; requests and backend schemas remain unchanged.


## 2026-12-01 — Recording edits use the specimen contract

No gallery-delete endpoint was introduced. `audioGalleryActions.ts` resolves `file.specimen.specimenId`, GETs the latest specimen, and PATCHes `userCapturedSounds` with the selected recording URL removed (including an explicit empty array for the final recording). Missing owner, missing sound list or stale URL produces a recoverable error instead of a cosmetic deletion. Other specimen fields, collection membership and recordings are preserved. Unknown Rename PATCHes `commonName`; all clips sharing that specimen share its name because the current gallery contract has no per-file title field. Identified rows open the specimen directly; Unknown rows use existing identify-sound multipart upload and retain a return-to-library route.

Sound identification keeps both `data.soundUrls` and `data.imageUrls` through DiagnosisLoading. Its current recording travels with match-detail navigation, so preview does not depend on the specimen already having been saved. Unknown-save Undo DELETEs only the newly created unknown specimen. Delete/rename/undo are validated with mocked services; deployed gallery derivation after PATCH and the owner/reference completeness still need live backend acceptance. Audio-only unknown saving when the service supplies no reference image remains an existing contract gap; the client does not invent a bird image or claim a save succeeded.

## 2026-12-04 — Explore reliability audit

Birdzy list requests remain `POST /core/archetypes/explore-near-you` with only `{ location: { lat, lng } }`; radius and filters are stripped at transport. No Mushroom v2/bbox list change is applicable. Trait filters remain map-only, with independent filtered Year-round resolution against BirdLife IDs. Pan/zoom does not add viewport list requests and the selected-location map radius remains 100 km.

A completed tab round trip reuses fresh list/map snapshots without reads; search locations are now canonicalized to `{ lat, lng }` so object property order cannot miss those caches. Existing three-minute original-age expiry, bounded LRU, continuation ownership, session/wishlist invalidation and explicit Refresh remain unchanged.

Wishlist add reuses one specimen preflight for current-wishlist and eligibility checks. Existing identity filtering, identified-specimen protections, real-conflict rereads and specimen-create fallback remain intact. No backend mutation or live response was used to establish acceptance during this audit.

## 2026-12-07 — Explore V1 data ownership

Birdzy retains its location-only list endpoint, map-only traits, BirdLife IDs, selected-location 100 km data scope and existing Home/Catalogue entry flow. Spotted Now and Year-round change the list request’s tab and, with nothing selected, show both returned counts. The map request stays on the selected place and is not reduced to the active tab. A selected cluster filters the visible cards on both tabs to that group’s BirdLife IDs and replaces the two counts with the group’s spotted and year-round counts until Clear. The map drops sightings inside that disc and draws the solid selected color. The Current Location row describes that context.

No new endpoint/schema fields. Native cluster point counts are not species counts; plain circles avoid that ambiguity. Existing tab-list responses establish seasonal membership, reusing matching reads and stopping bounded/non-progressing work with explicit partial coverage. Geo context and grid continuations stay anchored across map gestures. Live backend acceptance remains open.

## Identification data handling — 8 December 2026

Possible Matches retains the complete fetched list; five-at-a-time See more is deferred. Top 5 details passes the archetype ID and identification context, and uses the details screen's existing archetype fetch instead of serializing match blobs into native navigation state. Sound library merges/deduplicates the returned identified/unknown file arrays by file ID and classifies by `specimen.specimenId`, the available collection-link field. No server API or schema was changed; backend ownership of that field and real collection-save refresh must be accepted on device.

## Sound upload incident — 10 December 2026

`POST /core/ai/identify-sound` returned 422: “Generated embedding dimension mismatch. Expected 1024, got 0.” The exact WAV retrieved from the connected Android device was valid format-1 signed little-endian PCM16, mono, 22,050 Hz, 14.675 seconds and non-silent. No backend request replay was performed. Backend owner (unassigned) must inspect decoder output/sample rate, model input requirements and empty-embedding handling using the original WAV; bit-depth conversion alone does not explain this incident. Client preflight now rejects malformed/unsupported audio instead of silently uploading it. AAC fallback recording is not transcoded and is rejected under the current PCM16-only contract.

## Single-image identify — 17 December 2026

DiagnosisLoading now receives only the primary `image` (no `images` array) from camera/gallery identify; `extraImages` is ignored. One free-quota check per submission. No endpoint or schema change; the multi-image request path remains in code/comments. External Ask AI/feed/quiz return contracts are unchanged.

## 19 December 2026 selected-audio and collection writes

Sound identify still uses the existing multipart endpoint without start/duration fields. The client now exports selected PCM16 frames into a new WAV and uploads that file. Library URLs are downloaded before WAV validation/export. Initial multi-collection save makes one specimen-create request per selected destination, retaining existing captured-photo and sound fields. These requests are not transactional; shared-edit propagation has no supported contract. See [coverage](../prd-coverage-2026-12-19.md).

## 19 December 2026 comments, grouping and retry

`feedService.editComment/deleteComment` use owner-checked Firestore transactions; deployed rules must also authorize the backend user's identity. Parent deletion writes `isDeleted: true`, clears content/likes and decrements post count once, retaining reply addresses. Reply deletion removes the reply and clamps the parent count at zero. Comment reports use existing `reports` with target IDs/type and propagate write failure. In-app notification grouping retains raw notification IDs/read state. Collection retry remembers confirmed destination/specimen IDs for the mounted flow; it is not a server idempotency contract. [Backend requirements](../prd-backend-handoff-2026-12-19.md).

## 19 December 2026 — Firebase-owned comment mutations

This supersedes the earlier comment-auth blocker. App comments/replies now use `src/services/firebase/feedCommentMutation.service.ts` → Firebase HTTPS `feedCommentMutation` in `functions/src`. The function validates the existing app session using existing `GET /auth/me`, derives actor identity server-side and performs transactional create/edit/delete/desired-like writes, counters and notifications. Reports carry verified reporter identity. Proposed nested comment/reply rules allow reads and deny raw client writes. No new Bird API endpoint or Firebase Auth native dependency is required. Deployment is pending, with a required client/rules rollout order in [the Firebase package](../../functions/README.md).

## Unknown recording notes — 19 December 2026

Unknown library notes read and write the existing specimen `comment` field through `GET/PATCH` specimen details. No new gallery endpoint was added. Audio-only Unknown creation remains a backend requirement.
