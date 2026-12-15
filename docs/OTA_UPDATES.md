# Birdzy OTA updates

Reviewed 15 December 2026. Status: adoption plan only. OTA is not installed or activated by this documentation change.

## Existing documentation and canonical guides

The KT folder already contained the shared guides. They have been updated in place rather than duplicated:

- [Developer setup and operations](../../KT%20docs/OTA-Updates-Developer-Guide-All-Apps.docx)
- [Product value and release decisions](../../KT%20docs/OTA-Updates-Product-All-Apps.docx)

The repository had no OTA guide in the checked documentation paths. General background also exists in `../../Engineering-Handbook/Volume-3-React-Native-CLI/handbook.md` under Release Builds and OTA Updates; that is not evidence that Birdzy uses OTA.

## Current implementation evidence

- [package.json](../package.json) declares React Native 0.81.4 and no Expo Updates, CodePush, Hot Updater or Stallion dependency among the checked clients.
- [app.json](../app.json) contains the React Native registration name/displayName, with no Expo/EAS update project configuration.
- [AppDelegate.swift](../ios/Birdzy/AppDelegate.swift) loads `main.jsbundle` in release, with no OTA loader in the inspected entry.
- [MainApplication.kt](../android/app/src/main/java/com/trackzio/birds/MainApplication.kt) uses the default React Native host.
- [Babel](../babel.config.js) reads `.env` through react-native-dotenv; [Metro](../metro.config.js) uses the React Native configuration plus SVG transformation.

These observations cover the current checkout, not every previously distributed binary. No branch switch was performed.

## Benefit and scope

A compatible OTA client could provide a shorter release path for eligible fixes to existing match/result UI, collection handling, audio-result presentation and navigation. It cannot fix missing native audio classes stripped by R8, change JNI/Nitro libraries, add microphone permissions, or upgrade Mapbox/Firebase native SDKs. Those require a new binary. OTA also cannot undo a payment or server-side account change.

## Implementation sequence

1. Establish a working Android/iOS release baseline and select Expo modules/Updates versions compatible with RN 0.81.4. The provider is a recommendation pending a successful spike, not an approved installed dependency.
2. On an isolated implementation branch, install Expo modules and expo-updates using the version-specific existing-React-Native guide. Preserve native package registrations, Firebase, deep links, SVG, aliases and Reanimated. Do not blindly apply current-template native diffs or run prebuild --clean.
3. Create an organization-owned Birdzy update project and separate DEV, production-intent dogfood and production streams. Record the native runtime, update URL, channel header and environment mapping. A channel does not switch native Firebase configuration.
4. Preserve top-level app.json name/displayName. Prove the `.env` Babel loader exports the intended API host; `eas --environment` alone does not replace that plugin. Protect publisher credentials and any OTA private signing key outside the repository.
5. Integrate Android/iOS native loading, embedded fallback and update resource export. Ship an internal release binary without Metro, then an approved store binary. Existing installations without the OTA client cannot receive OTA patches.
6. Publish a small existing-screen fix to the production-intent dogfood channel; record IDs/runtime/export hash. Complete both-platform acceptance below before expanding.
7. Release the same tested compatible payload to a limited production cohort. Expand only with sufficient eligible launches and critical-path evidence. Rehearse previous/embedded update rollback first.

Exact provider commands, setup prerequisites and source links are in the canonical developer guide. They were not executed here. A project/channel name is not a compatibility guard; native runtime and platform must also match.

## Birdzy acceptance and rollback

- [ ] Embedded bundle launches offline; download failure leaves a usable version.
- [ ] Compatible update downloads/applies; wrong app/platform/runtime is excluded.
- [ ] No reload interrupts sound recording/playback, photo crop/upload, purchase or unsaved edits.
- [ ] Photo identify, sound identify/no-match, Step by Step, Explore, save/reopen, deep links and purchase/restore work on minified Android and release iOS builds.
- [ ] Card audio passes existing native/R8 release checks; a JavaScript patch is not evidence of native repair.
- [ ] Saved collections, recordings, quota data and pending receipts remain readable after update and rollback.
- [ ] Update ID/channel/runtime/native version and matching source maps are visible to support/monitoring.
- [ ] Active rollout can be reverted and a compatible prior or embedded update restored; online/offline behavior is recorded.
- [ ] Signing/tampered-update rejection is tested if update signing is selected; signing plan availability and key rotation ownership are confirmed.

Never assume deletion of a hosted release removes cached bundles from devices. Rollback needs a client check/apply and cannot reverse persistent mutations. If data is no longer compatible, use a tested fix forward; a broken native updater may need a store release.

## Ownership and documentation

Release owner, project/account access, channel names, runtime policy, signing custody, cost approval and QA acceptance remain unassigned. Record actual decisions and successful device evidence in the [release guide](handover/RELEASE.md) and [handover checklist](handover/HANDOVER_60_DAYS.md). Keep the KT guides canonical; update this Birdzy-specific plan when the implementation changes.

## Official references

- [Existing RN integration](https://docs.expo.dev/bare/installing-updates/)
- [Expo module prerequisite](https://docs.expo.dev/bare/installing-expo-modules/)
- [Runtime compatibility](https://docs.expo.dev/eas-update/runtime-versions/)
- [Environment handling](https://docs.expo.dev/eas/environment-variables/usage/)
- [Staged rollout](https://docs.expo.dev/eas-update/rollouts/)
- [Rollback](https://docs.expo.dev/eas-update/rollbacks/)
- [Apple software requirements](https://developer.apple.com/app-store/review/guidelines/#software-requirements)
- [Google Play dynamic-code policy](https://support.google.com/googleplay/android-developer/answer/9888379)
