# Birdzy requirements coverage — 10 December 2026

Historical snapshot; the [19 December PRD alignment](prd-coverage-2026-12-19.md) supersedes its requirements and current-state descriptions.

Compared the 10 December 2026 product requirements with the source on `prd/free-limits-and-wizard-results`. This is a source comparison. It is not a device or store acceptance record.

## What already matched

These areas were already present and follow the requirements:

- Home, first-run navigation, search, identification entry, Explore Near You, Bird of the Day, Ask AI, Bird Sound Library, subscription promotions, and Our Other Apps.
- Photo identification with one required image and an optional second, crop and retake, Top 5 matches, wishlist, Bird Details, and reporting when identification fails.
- Sound identification with start, pause, resume, and stop. The shortest recording is 9 seconds and the longest is 1 minute. Location stays locked while recording is in progress. After stop, the crop step offers 9, 18, and 27 second windows.
- Step-by-step identification asks location, date, and size, and those questions cannot be skipped. Answers can be edited and the results refresh.
- Catalogue browsing, search, filters, wishlist, and empty states.
- Collection with Identified, Wishlist, and custom collections. Free users can create 2 custom collections. Names must be unique. Rename, delete, move, and add to another collection exist.
- Bird Sound Library with Identified and Unknown recordings, search, playback, notes, rename, delete, and retry. Free storage is 20 recordings.
- Ask AI with suggested questions, text, and a photo.
- Community feed with All and My Posts, create, edit, delete, report, likes, comments, replies, and community rules. Free users can create one post per day.
- Weekly, yearly, and lifetime subscription plans, restore purchase, and plan management. Lifetime does not offer Switch Plan.

Free identification allowances were already 30 photo, 10 sound, and 10 step-by-step. Premium remains unlimited for those modes.

## What was changed to match the requirements

These source values disagreed with the requirements and were updated on this branch:

| Requirement | Previous source | Current source |
| --- | --- | --- |
| Free birds saved across collections | 100 | 50 |
| Ask AI for free users | 5 queries per day | 1 query per day |
| Plan comparison for identification | “2/day” | 30 photo, 10 sound, 10 questions |
| Plan comparison for collections | 2 collections, 100 sightings | 2 collections, 50 birds |
| Plan comparison for Ask AI | 5 messages per day | 1 query per day |
| Plan comparison for recordings | Not listed | 20, unlimited for premium |
| Step-by-step results | The full returned list | Five birds first, then five more at a time, up to 25. See less removes the latest five. |

Upgrade copy and FAQ text were updated with the 50-bird and 1-query limits. Product and flow notes were updated in `docs/handover/PRODUCT.md` and `docs/handover/FLOWS.md`.

Focused check: `npx jest __tests__/identification/possibleMatchesFlows.test.tsx --runInBand` passed (1 suite / 10 tests). A phone walkthrough was not run.

The server’s own collection and chat quotas were not changed. If the backend still allows more than 50 birds or more than one Ask AI query, only this client enforces the new caps.

## Differences that remain

| Requirement | Current app |
| --- | --- |
| Step-by-step offers Add Bird Manually when matches exist but none is the bird | That action is not offered. Report no matches remains. |
| The chosen sound crop is what gets identified | The crop step is required on screen. The upload sends the full recording, and the 9/18/27 second window is not applied to the file the server receives. |
| Identified collection is split into By Sound, By Image, and Step by Step | Identified birds are one list. The identification method is stored, and there is no switch for those three groups. |
| Undo immediately after moving or adding a bird to another collection | Move and add exist. There is no undo for that action. |
| Bird Details separates Calls and Songs | Species sounds and personal recordings play. They are not split into those two categories. |
| A selected Explore cluster is orange | The selected area uses the purple legend color. |
| Panning the Explore map has no limit and Current Location reloads birds for the new view | The map stays on the selected place. Panning and zooming do not refetch the list. |
| Tapping one bird marker opens a preview card on the map | A lone sighting shows a photo pin, and the birds for the selection appear in the list under the map. There is no separate preview card on the marker. |
| Own comments can be edited or deleted, and other people’s comments can be reported | The comment menu can reply and copy. |
| Several likes on one post become one notification | Likes and comments are listed separately. |

Sound Possible Matches still show the full list. Only step-by-step results use the five-at-a-time list.

## Not claimed

Device, production-keystore, and iOS acceptance were not run for this comparison. Release card-sound playback still needs a fresh minified APK; that work is recorded separately in `docs/handover/RELEASE.md` and `docs/sound-recording-device-qa.md`.
