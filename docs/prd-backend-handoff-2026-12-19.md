# Birdzy PRD — backend and external acceptance handoff

Updated 19 December 2026 on `codex/prd-alignment-dec-2026`. This separates required service work from client features now implemented. Owners remain unassigned. No production writes, rule changes or deployment were performed.

## Required backend support

| Requirement | Existing constraint | Required contract and acceptance |
| --- | --- | --- |
| Save Unknown recording after no-match | Identification failure may return no hosted `soundUrls` or image, while specimen creation requires an image. | Provide authenticated audio upload returning a durable URL and audio-only Unknown specimen creation, with optional name, notes, location and recorded-at metadata. A no-match recording must save, list, play, rename and retry without a fabricated image. Confirm storage quota enforcement. |
| Shared edits across copies in collections | Initial saves create independent specimen rows; there is no supported shared observation identifier or fan-out update contract. | Define a shared identification/observation identity and which edited fields propagate. Keep collection membership, wishlist/identified flags and removal independent. Editing one copy updates its siblings; deleting one copy preserves all others. Client must not group every observation of the same species. |


## Feed/Firebase correction — no new Bird API endpoint needed

Comment/reply operations are now implemented in this repository's Firebase Function, with app integration and restrictive comment rules. The function verifies the existing bearer session through existing `GET /auth/me`, derives the actor from that profile and performs transactional Firestore writes. No Firebase Auth bridge or new API-team endpoint is required.

**Pending external activation:** review the locally prepared `FEED_AUTH_PROFILE_URL` settings, deploy the Firebase function, accept development behavior, release the matching client, then roll out the restrictive comment rules. Function deployment uses Cloud Build and has not been run under the user's no-build instruction. Do not deploy comment rules alone: old clients write directly. See [Firebase package/rollout](../functions/README.md). This is deployment/acceptance work, not an unimplemented API contract.

## Backend hardening and admin follow-up

These do not prevent the completed client UI, but the app cannot guarantee them alone:

- **Idempotent collection creation:** accept a stable per-observation/per-destination request identity or provide a transactional batch. The client retains confirmed destination IDs during the active detail flow and retries only unfinished destinations. A response lost after a successful server write, app termination or a newly opened flow cannot be made exactly-once using client memory.
- **Server-authoritative quotas:** confirm the same 30 photo / 10 sound / 10 questionnaire allowances, 2 custom collections, 50 specimen entries, 20 recordings, 5 daily AI queries and 1 daily post. Define day/timezone and concurrency behavior across devices. Client limits do not replace atomic server checks.
- **Comment moderation dashboard:** the app now submits to the existing `reports` collection with `postId`, `commentId`, optional `replyId`, `targetType`, `reportedBy`, `reason` and `createdAt`. The function uses Admin SDK with verified reporter identity. Confirm the deployed rules and admin dashboard surface the specific comment/reply target. Submission errors are shown and can be retried.
- **Push grouping, only if desired:** in-app likes are already grouped by post with unique actor counts and per-member read state. Server notification records and push deliveries remain individual. Backend aggregation is needed only for push or server-stored grouping, not the PRD's in-app list behavior.

## External configuration and QA, not missing client implementation

- Store owner: configure the real Birdzy iOS listing ID or Remote Config URL. The app shares both store links when configured and never invents a listing. Validate store product prices, weekly/yearly trials and entitlement/restore behavior.
- QA owner: verify native share targets on Android/iOS receive both images and title/app links. Some target apps choose to ignore text when receiving images; this is recipient behavior. `react-native-share` 12.2.0 is installed, locked and CocoaPods-integrated; binaries need a native rebuild before testing.
- QA owner: accept microphone/crop/upload/save, permission/popup queues, quotas, map gestures and multi-collection retry on current devices. Build attempts were stopped at the user's instruction; no completed build or device acceptance is claimed.

## Completed in the app in this follow-up

- Native feed image attachments (up to two), cached in app storage with expiry cleanup, failure handling and duplicate-share suppression; text-only posts use the normal share sheet.
- In-app likes grouped by post, unique actors, newest context, group unread count and all-member read handling.
- Active-flow collection recovery: saved destinations are marked/locked, retained across picker close/Add New/reopen, excluded from retry writes and quota additions; failed destinations remain retryable.
- Owner-aware comment/reply menu, prefilled edit form, delete confirmation, existing-contract comment reporting, error retention/retry and preserved reply threads. Owner mutations are implemented by the Firebase function above; project configuration/deployment and acceptance remain open.

See [PRD coverage](prd-coverage-2026-12-19.md) and [handover changelog](handover/CHANGELOG.md) for actual validation results.
