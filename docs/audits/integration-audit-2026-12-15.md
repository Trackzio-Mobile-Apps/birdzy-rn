# Integration sync and Birdzy audit — 15 December 2026

## Scope and source state

All five nature apps were fetched from every configured remote and switched to their most recent integration branch, based on fetched history and the new Remote Config merges. InterviewAssistant and the KT documentation archive are outside this nature-app sync. No remote was renamed or replaced, and no force reset/push was used.

| App | Active branch | Pull remote | Final integration HEAD |
| --- | --- | --- | --- |
| Rockzy | `main` | `origin` (Trackzio-Mobile-Apps) | `9cd44702` |
| Insecto | `dev` | `origin` (Trackzio-Mobile-Apps) | `192f2d3` |
| Plantzy | `codex/explore-counts-performance` | `trackzio-mobile` (Trackzio-Mobile-Apps) | `6d1b095` |
| Birdzy | `prd/free-limits-and-wizard-results` | `origin` (Trackzio-Mobile-Apps) | `f1c2b98` (local mirror-integration merge) |
| Shroomzy | `codex/explore-near-optimization` | `origin` (Trackzio-Mobile-Apps) | `faae677` |

Plantzy's older `origin` is TrackzioApps/plant-app; its current integration upstream is `trackzio-mobile`. Birdzy has both organization `origin` and `personal-mirror`. With explicit user approval, personal commit `ef4c88d` was merged into the latest organization integration HEAD `0a39043`, producing `f1c2b98`. Birdzy is two commits ahead of its organization upstream; nothing was pushed.

Existing Plantzy/Shroomzy Explore edits were saved in named `codex-preserve-before-integration-sync-2026-12-15` stashes, then reapplied successfully. Both stashes remain as backups, and the edits remain uncommitted. Birdzy's audit patch was separately stashed before mirror integration and restored; its Mapbox count-style conflict was resolved using the installed SymbolLayer prop type. Its backup stash is also retained. Older branches and unrelated stashes were preserved.

Repeat pulls reported all five current. Shroomzy's configured rebase preference initially refused a repeat pull with local edits; `pull --ff-only --no-rebase origin codex/explore-near-optimization` succeeded without changing those edits.

The code audit and new fixes below are for **Birdzy**. Pulling the other four apps does not establish that their runtime behavior or tests pass.

## Reproduced and corrected

| Finding | Correction | Evidence |
| --- | --- | --- |
| Catalogue requests can repopulate cleared account state (A01) | Reset invalidates list/search/detail/mutation generations; search/context transitions invalidate older list results | Reset and out-of-order read regression cases in `requestOwnership.test.ts` |
| Wishlist A failure can erase successful B (A02) | Roll back only A against current state; preserve unrelated birds, suppress duplicate same-bird requests, honor later explicit synchronization | Rejection and false-response races, duplicate request and reset regressions |
| Parallel AI sends check the same remaining allowance (A07) | Initial/text/suggestion/image requests share one screen queue spanning quota check, response and usage increment; composer disables sending while typing | Queue tests reproduce simultaneous requests with one remaining allowance, plus failure recovery |
| Minimum-only update displays installed version; malformed config or absent store destination can mislead/block users | Validate dotted numeric configuration; display the effective minimum; disable prompts without a destination | Version-store tests for native version, numeric soft update, minimum-only, malformed config and missing URL |
| Mapbox count style rejected by TypeScript before mirror integration | Use the actual SymbolLayer style prop type; mirror also already corrected readonly font arrays | Standard TypeScript check |
| Regression fixtures no longer model current UI/native imports | Two-photo capture checks Retake; horizontal plan test matches documented current design; gallery supplies toast/prefetch/native filesystem stubs; Explore mocks new card/audio dependencies | Whole Jest suite passes after corrections |

The mirror integration also carries its pre-existing sound prefetch, Explore area entry, version configuration, feed bounding and cleanup work. This report distinguishes those imported changes from the new audit fixes. The stale unused `Images` lint error was removed by the imported cleanup.

## Validation

- Full Jest: **159 suites / 1,183 tests passed** (`npm test -- --runInBand --watchman=false`).
- Standard TypeScript: `./node_modules/.bin/tsc --noEmit` passed.
- Whole-source ESLint: **0 errors / 1,020 warnings**. Warnings remain a backlog; broad suppressions/dependency rewrites were not applied.
- Image pipeline/routing scripts passed, reporting their existing RN Image/FastImage exceptions (informational inventories, not proof of visual correctness).
- Dark asset check passed: 410 registry references; relative asset references resolve.
- Handover links/blank examples checked after documentation updates; see CHANGELOG for final count/result.
- Android production JavaScript bundle passed, copying 292 assets. Firebase exports-path warnings fell back to file resolution. A JS bundle is not a native APK or installed-device acceptance.

## Remaining work and acceptance

All owners below remain unassigned. Historical incidents require current reproduction before closure.

| Area | Still pending | Needed to close |
| --- | --- | --- |
| Audio-only Unknown save | Current screen still requires hosted sound and image URLs; no-match/422 may supply neither | Backend upload/audio-only specimen contract and device save/refetch acceptance |
| Sound crop | Selection UI does not physically trim the uploaded recording | Agreed backend clip contract and real audio trim/export implementation/acceptance |
| Recorded WAV 422 | Historical embedding dimension mismatch incident | Backend reproduction with the recorded WAV and current microphone/device verification |
| Clip mutations | Re-identification identity and read-then-PATCH sound deletion remain non-atomic | Stable recording identity and backend atomic edit/delete contract |
| Wishlist enums | Historical `Mixed` enum failure uses lossy client sanitization | Backend enum alignment and live wishlist acceptance |
| Results design | Possible Matches/See more v2 is deferred | Approved design/product behavior |
| Catalogue/Explore performance | Filter-keyed caches/page retention; sequential filtered-card resolution; details/comment ScrollViews | Heap/FPS/latency measurements and an agreed pagination/batch-query budget |
| AI | Cross-device quota, explicit conversation context, deployed database incident and navigation/session lifetime | Backend contract and current live acceptance; screen queue alone is not server enforcement |
| Release/providers | Minified native audio retention, Mapbox/device permissions, store products/purchases and Remote Config publication | Fresh signed native builds and named iOS/Android/store/provider acceptance |
| Ownership/OTA | Owner/access transfer and proposed OTA adoption remain incomplete | Named owners/access evidence and the existing handover/OTA checklists |

No native compilation/install, physical-device UI/audio, store purchase, live API mutation, Firebase deploy, release FPS/heap measurement or production sign-off is claimed. The version-update store-launch failure/retry path also needs device acceptance. See KNOWN_GAPS and HANDOVER_60_DAYS for the historical specialist context and open acceptance.
