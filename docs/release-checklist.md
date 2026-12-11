# TrustLens Android Release Checklist

## Before you start
- You have a Google Play Console account with the TrustLens app created.
- You have the release keystore at `apps/mobile/android/trustlens-release.jks` and `key.properties`.
- You have Flutter and Android SDK installed on a Mac or Linux machine.
- You are on the branch you want to release.

## 1. Update the version
Edit `apps/mobile/pubspec.yaml`:
```yaml
version: 0.9.0+1
```
Increment `versionCode` (the number after `+`) for each release. Keep `version` (the `0.9.0` part) in sync with what you want users to see.

## 2. Create the keystore (first time only)
If you do not have a keystore:
```bash
chmod +x scripts/create-keystore.sh
bash scripts/create-keystore.sh
```
Enter the passwords when prompted. This creates:
- `apps/mobile/android/trustlens-release.jks`
- `apps/mobile/android/key.properties`

**Never commit these files.** Add them to `.gitignore` — they are already listed there.

## 3. Build the App Bundle
```bash
cd apps/mobile/android
./gradlew bundleRelease
```
The signed bundle is at `app/build/outputs/bundle/release/app-release.aab`.

If `key.properties` is missing, the build fails with a clear message telling you to create it from `scripts/create-keystore.sh`. It does not fall back to debug signing.

## 4. Verify the build locally (optional but recommended)
Install the bundle on a device to check it works:
```bash
# Install the bundle on a connected device
adb install-multiple app/build/outputs/bundle/release/app-release.aab

# Or extract the APK to inspect
unzip -q app/build/outputs/bundle/release/app-release.aab -d /tmp/release-check
ls /tmp/release-check/base/
```

## 5. Upload to Play Console
- Go to Play Console → Release → Production (or Internal testing for first upload).
- Click **Create new release**.
- Upload `app-release.aab`.
- Fill in the release notes.
- Review and roll out to the internal track first.

## 6. Test on the internal track
- Add your test account as an internal tester.
- Install the app from the Play internal testing link on a clean device.
- Test the main flows: check a message, check a link, change language, check family alerts.
- Confirm the app name shows as **TrustLens** on the device.

## 7. Promote to production
- When the internal track tests pass, promote the release to Production in Play Console.
- Select the same bundle you uploaded for internal testing.

## 8. Roll back (if needed)
If a bad release goes out:
1. In Play Console, go to Release → Production.
2. Find the bad release and click **Roll back**.
3. Select the last known good release to roll back to.
4. Publish the roll back.
5. Fix the issue, bump the version, and build a new bundle.

## CI release (GitHub Actions)
For automated builds from a Git tag, see `.github/workflows/android-release.yml`.

Set these secrets in GitHub repo settings:
- `ANDROID_KEYSTORE_BASE64` — base64 of `trustlens-release.jks`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` — `trustlens`
- `ANDROID_KEY_PASSWORD`

The workflow decodes the keystore, writes `key.properties`, runs `./gradlew bundleRelease`, and uploads the `.aab` as a GitHub release artifact.
