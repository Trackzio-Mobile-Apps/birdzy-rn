# Birdzy Feed — Firebase comment writes

This package implements `feedCommentMutation`, an HTTPS Firebase Function in `us-central1`. It covers comment/reply create, edit, delete, like and report while native Firestore listeners keep reading the same documents. No new Bird API endpoint, Firebase Auth native dependency or client-held server credential is needed.

The function validates the existing app bearer session using the existing Bird API `GET /auth/me` contract. Its configured issuer URL is server-controlled, HTTPS only, has no redirects and must end in `/auth/me`. The verified profile supplies user ID/name/avatar. Request bodies cannot supply an owner ID. Tokens and profiles are not logged or returned. Do not point the verifier at a client-supplied URL.

## Configuration

Use Node 22. Run `npm ci --prefix functions`. Copy `.env.example` to `.env.birdzy-app-dev` or `.env.birdzy-app`, and set `FEED_AUTH_PROFILE_URL` to the corresponding existing API base plus `/auth/me`. Parameterized configuration requires this value during deployment; the handler rejects missing/invalid settings. Local project configuration files are ignored. During this change, ignored dev/prod verifier files were prepared from the existing app environment host configuration; values are not printed or checked in. Review that mapping before deployment. No secret values belong in source/docs.

The app derives the function URL from its native Firebase project (`birdzy-app-dev` or `birdzy-app`). There is no new app environment variable, Remote Config switch, API-base override or unauthenticated fallback.

## Request

`POST https://us-central1-<firebase-project>.cloudfunctions.net/feedCommentMutation`

Headers: `Authorization: Bearer <existing app session>`, `Content-Type: application/json`.

JSON: `action` (`create`, `edit`, `delete`, `like`, `report`), `postId`, `commentId`; optional `replyId`; `content` for create/edit (1–5000 characters), `reason` for report (1–2000), boolean `liked` for like. IDs allow letters/digits/underscore/hyphen, up to 128 characters. Response: `{ success: true, changed: boolean }`, with `liked` on like responses. Errors return a safe message and HTTP status; no internal exceptions/token data are exposed.

Create writes verified identity, parent count and post-owner notification in one Admin transaction. Reusing the same generated document ID/content does not duplicate it. Likes set the desired state, rather than replaying a toggle. Edits require the stored owner. Parent deletion clears content/likes, marks `isDeleted`, decrements once and preserves others' replies. Reply deletion decrements once. Reported target context is stored in the existing `reports` collection with verified reporter identity.

## Test without builds/deployment

- `npm run test:feed-functions` from the repository root: isolated issuer/ownership/schema/transaction tests.
- `firebase emulators:exec --only firestore --project demo-birdzy-feed --config firebase.feed-emulator.json 'node --test functions/test/firestoreRules.emulator.js'`: actual Admin transactions and client-denial rules in a demo project. No live data.
- Root Jest tests cover native-project routing, auth headers, account changes, error handling and UI delegation.

## Staged rollout — do not deploy rules alone

1. Configure the correct per-project issuer URL. Review that the target really authenticates existing app sessions and returns the documented `user` profile.
2. Deploy only this codebase to development: `firebase deploy --project birdzy-app-dev --only functions:birdzy-feed`. Requires the Firebase project owner, Functions/Cloud Run deployment permissions and enabled project billing. Cloud deployment invokes Google's managed build service; it has **not** been run because the user instructed no builds.
3. Accept the app + function against development with valid/expired sessions, old comments, other-user denial, create/reply/likes, counters, report delivery and offline/retry. No writes to production are implied.
4. Release the matching client before tightening comment rules. Old binaries write directly and will fail after the read-only comment rules are deployed. Coordinate the minimum-supported-version rollout and owner acceptance.
5. Then deploy the reviewed Firestore rules for the intended project. Repeat the staged process for production only after acceptance.

The existing broad post/legacy/storage policies are outside this comment-write change and remain in the Firebase security handoff. These changes do not certify all Firebase resources as secured. The comment subtree itself is read-only to SDK clients under the new rules; authenticated Admin code performs writes.

No deployment, native build or live-user data mutation was performed for this implementation.


## Birdzy dev access setting applied — 21 December 2026

For **`birdzy-app-dev` only**, `feedcommentmutation` now uses the [documented service-only public-access configuration](https://docs.cloud.google.com/run/docs/authenticating/public): Cloud Run `invokerIamDisabled=true`. Existing app bearer-token authentication is unchanged. This avoids changing the organization sharing policy. Production and other apps were not changed. No `allUsers` IAM grant or new build was performed.

Both endpoint aliases reject missing/invalid app tokens with HTTP 401. This is negative-authentication verification, not acceptance of successful comment operations. Configuration revision: `feedcommentmutation-00002-x9k`, using the same application template/image.

**Future deployment caveat:** this source still sets `invoker: "public"`; Firebase CLI can retry the prohibited `allUsers` binding on a future deploy. Coordinate dev-only invoker management before deploying again. No redeploy is needed for the live access change just applied. Shared function source was not changed under the service-only approval. Rollback is to re-enable the IAM invoker check on this exact service if authorized.
