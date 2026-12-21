# Birdzy PRD alignment — 19 December 2026

Source: [supplied PRD](product/Birdzy-PRD-2026-12-19.md). Branch: `codex/prd-alignment-dec-2026`, based on the existing `fix/feed-reply-count-and-paging` checkout. Existing uncommitted documentation and product clarifications were preserved. This is a source implementation and automated-validation record, not a production/device acceptance certificate.

## Implemented in this change

- Ask AI: five free queries per local day, retaining the existing serial send queue. FAQ, upgrade explanation and plan comparison agree. Backend quota and cross-device enforcement remain separate.
- Subscription/notification acquisition popups start on app open 2, then 7, 12, 17 with the existing configurable interval (default 5). Subscription is suppressed for premium; notification is suppressed when granted, while blocked permission can use the Settings CTA. Existing deferral order and seven-day rating gate remain.
- Sound: ten-second minimum, sixty-second maximum, mandatory 10/15/25-second selection; matching library re-crop floor and guidance. The selected PCM frames are exported as a valid PCM16 WAV before identification, including downloaded library WAV files. Upload failures retain retry behavior. Sound matches are limited to five. The result preview uses the cropped file and saved server sound URLs consequently refer to the cropped upload. Non-WAV legacy library files remain unsupported by the existing PCM16 identification contract.
- Initial identification save: Identified is selected and locked; Wishlist and multiple custom collections can be selected. Each destination creates a separate specimen using the existing save service; sound URLs are carried with the specimen. The free 50-entry budget includes every selected destination. A failed count read prevents free-user confirmation. Add New remains available. Selection of additional destinations is confined to initial identification; move/add-to-another actions are hidden in V1.
- Specimen edit entry is available from identification and non-Wishlist collections, without a premium-only gate.
- Home sticky promotion dismissal survives Home remounts within the JS session. Its countdown label follows the active/inactive offer phase. Existing 24h active/24h inactive cycle is retained; subscription popup discount is 50%.
- Explore selected-area/pin/legend colors use orange in light and dark themes.
- Bird information sharing sends only the app link. Feed share text includes title, description, all image URLs and all configured iOS/Android app links on either platform. Native image attachments are implemented in the follow-up below.
- Subscription status hides Switch Plan for every plan, matching the PRD's explicit V2 deferral. Existing purchase/restore flows remain.

## Source coverage retained

| PRD area | Source review |
| --- | --- |
| FTUE | Catalogue → Identifier → Collection → Feed; Back/Next, first-step Skip, final Got it, outside-dismiss persistence already present. |
| Photo | One image in V1 already enforced; crop/review, location, Top 5 and no-match/report flows present. |
| Questionnaire | Mandatory location/date/size; editable retained answers; five-at-a-time results up to 25 already present. Manual add is explicitly V2. |
| Home/Bird of the Day | Entry points, first-run guidance, premium promotion suppression and featured-bird flow present. Device popup overlap and daily-limit acceptance remain open. |
| Explore | Permission/custom/Not Now, compact/expanded map, cluster selection, search/filter and bird detail routing already present. Native map gestures and coverage require device acceptance. |
| Catalogue/collections | Category browsing, fuzzy search/filter, wishlist, unique custom names, rename/delete, empty collection method chooser present. Identified method subgroups and sorting remain V2. |
| Library | Identified/Unknown, playback, seek, notes, rename/delete/retry and 20 free recording allowance present, with service gaps below. |
| Ask AI/feed | Four specified prompts, image/text input, two-image posts, daily free posting allowance, likes/comments/replies, report/hide and notifications present. |
| Subscription | Store-backed pricing, trials, premium entitlement, paywalls and restore present. Store configuration and purchase acceptance are not verified here. |

## 19 December app-side completion follow-up

Native feed sharing now attaches up to two downloaded image files and includes title, description and configured store links. The pinned `react-native-share` dependency and iOS pods are installed. Text-only posts retain standard sharing. Image preparation failure is reported; the app does not silently pretend it attached images.

In-app like notifications are grouped by post with unique actor counts and newest activity context. Reading a group marks every underlying notification read. Badge counts reflect unread groups. Comments/follows remain individual.

Initial collection saves retain completed destinations during the active details flow, lock their rows, and retry only remaining destinations. Confirmed saves are excluded from additional quota accounting. Close/reopen and Add New retain progress. The server still needs idempotency for response-loss/app-termination guarantees.

Comment/reply menus now distinguish ownership: own Edit/Copy/Delete and other Copy/Report, retaining Reply. Editing is prefilled; delete is confirmed. A deleted parent retains other people's replies; empty deleted threads are hidden. Comment reports use the existing moderation collection. Edit/report forms retain drafts and show retryable errors. The subsequent Firebase correction implements owner mutations through an authenticated Firebase Function; project deployment/acceptance remains open.

## Remaining backend and external acceptance

The definitive list is [backend/external handoff](prd-backend-handoff-2026-12-19.md): audio-only Unknown saves and cross-collection edit propagation; Firebase function deployment/acceptance; backend idempotency/quota and admin follow-up; actual iOS listing configuration and device/store acceptance. In-app grouping, native image-share integration, retry UI and comment UI are no longer outstanding app-side implementations.

## Validation

Full Jest: 162 suites / 1,200 tests passed after updating old crop/color expectations. Includes PCM crop payload/header, popup schedule and share payload regressions. This is the initial alignment result; follow-up TypeScript, tests and source lint/document checks are recorded in the handover changelog after execution. No native build, physical-device, live API or store purchase validation is claimed.


Follow-up validation: full Jest **168 suites / 1,215 tests passed** and TypeScript passed on the app-side completion state. Native share dependency and CocoaPods integration completed; Android/iOS build attempts were cancelled at the user's instruction, with no completed build/device result. See the handover changelog for scoped lint and documentation checks.


## Firebase Feed correction — same branch

Comment/reply create, likes, edit, delete and report now call a repository-owned Firebase HTTPS function. It validates the existing bearer token using existing `/auth/me`, derives actor identity, checks ownership and updates documents/counters/notifications transactionally. Raw SDK clients cannot write the comment subtree under the proposed rules. Read listeners/legacy IDs are retained. This removes the need for a new Bird API comment endpoint or Firebase Auth identity bridge. Deployment is staged and still pending; no builds/deployment were run. See [Firebase implementation and rollout](../functions/README.md).

Firebase correction validation: app Jest **169 suites / 1,223 tests**, **10 handler tests**, **4 real demo-emulator rules/transaction tests**, TypeScript and scoped lint (0 errors / 3 warnings) passed. Local project verifier configuration is prepared and ignored. Firebase deployment/live acceptance remains pending; no build or deployment was run.

## 19 December remaining client mismatch follow-up

A second source pass against the supplied PRD closed additional client gaps: Rate Us 5-star vs 1–4 feedback stop rules; Calls & Songs collapsed call+song preview with calls-then-songs ordering; Explore Not Now opening the map without a location; Home inline banner reappearance; Settings Manage Subscription; two-image feed display; Ask AI first-use text/image tips; unknown-recording notes; 50-bird limit copy; premium unlimited collection storage; and cropped DiagnosisLoading sound upload when crop parameters exist.

Validation: full Jest **170 suites / 1,227 tests passed**; TypeScript passed; changed-source ESLint **0 errors / 217 warnings**. Device, store, live API and Firebase deployment remain unverified.

Still not client-complete: audio-only Unknown specimen creation; shared specimen edits across collections; catalogue tabs beyond All / Raptors / Songbirds / Water birds; in-list spectrogram seek (Unknown already opens the preview spectrogram).
