# CITY LIFE — Android packaging

This repository can generate an Android wrapper around the existing Vite/Three.js game using Capacitor.

## Build from GitHub Actions

1. Open the repository's **Actions** tab.
2. Select **Build CITY LIFE for Android**.
3. Choose **Run workflow**.
4. When it finishes, open the run and download the `city-life-android-builds` artifact.

The workflow creates:
- a debug APK for installation/testing;
- an unsigned release APK;
- an unsigned release AAB.

## Before publishing to Myket

The release APK/AAB produced by this workflow is **not signed with the publisher's private key**. Do not upload the debug APK as the public release.

In Android Studio, open the generated `android` project and use **Build → Generate Signed Bundle / APK** to sign a release with a keystore controlled by the app publisher. Keep the keystore and passwords private and backed up. Never commit them to this repository.

Check Myket's current developer-console requirements for accepted package format, target Android API level, screenshots, app icon, privacy policy, content rating, and ownership/permission of all assets before submission. Store submission is a separate manual step.

## Current limitations

- The app is a landscape Android WebView wrapper around the existing web game, not a native rewrite.
- The current game's browser runtime/startup error must be fixed and tested before release.
- Test touch controls, pause/resume, safe areas, performance, and persistence on real Android devices.
- The workflow build has not yet been executed or device-tested.
