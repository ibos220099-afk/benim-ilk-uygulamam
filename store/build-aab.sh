#!/usr/bin/env bash
# Finwise -> Google Play: builds the signed release bundle (.aab) in one command.
# Usage (Mac / Linux / Windows Git Bash):
#   CAPACITOR_SERVER_URL=https://your-site.vercel.app bash store/build-aab.sh
# Needs: Node 24, pnpm, JDK 21 and the Android SDK (installing Android Studio gives you the SDK).
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

[ -n "${CAPACITOR_SERVER_URL:-}" ] || die "Set CAPACITOR_SERVER_URL to your deployed https site, e.g. CAPACITOR_SERVER_URL=https://finwise.vercel.app bash store/build-aab.sh"
case "$CAPACITOR_SERVER_URL" in https://*) ;; *) die "CAPACITOR_SERVER_URL must start with https://";; esac
command -v node >/dev/null || die "Node.js is not installed"
command -v pnpm >/dev/null || die "pnpm is not installed (npm i -g pnpm)"
command -v keytool >/dev/null || die "JDK 21 is not installed (keytool not found)"
[ -f android/app/google-services.json ] || die "android/app/google-services.json is missing. Download it from Firebase (Project settings > Your apps > Android, package com.finwise.app). Without it push notifications will not work on Android."

if [ -z "${ANDROID_HOME:-}${ANDROID_SDK_ROOT:-}" ] && [ ! -f android/local.properties ]; then
  for guess in "$HOME/Library/Android/sdk" "$HOME/Android/Sdk" "${LOCALAPPDATA:-/nonexistent}/Android/Sdk"; do
    [ -d "$guess" ] && { echo "sdk.dir=$guess" > android/local.properties; break; }
  done
  [ -f android/local.properties ] || die "Android SDK not found. Install Android Studio once, open it, then re-run."
fi

say "Installing dependencies"
pnpm install

say "Syncing Capacitor"
pnpm cap:sync

# ---- signing key (created once; BACK IT UP, you can never update the app without it) ----
if [ ! -f android/key.properties ]; then
  say "Creating your upload keystore (one time)"
  mkdir -p keystore
  read -r -s -p "Choose a keystore password (min 6 chars, write it down!): " PASS; echo
  [ "${#PASS}" -ge 6 ] || die "Password too short"
  keytool -genkeypair -v -storetype PKCS12 -keystore keystore/finwise-upload-keystore.p12 -alias upload \
    -keyalg RSA -keysize 2048 -validity 10000 -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Finwise, O=Finwise, C=TR"
  cat > android/key.properties <<EOF
storePassword=$PASS
keyPassword=$PASS
keyAlias=upload
storeFile=../../keystore/finwise-upload-keystore.p12
EOF
  echo "Keystore saved to ./keystore/finwise-upload-keystore.p12 -> COPY IT AND THE PASSWORD TO A SAFE PLACE NOW."
fi

say "Building release bundle"
( cd android && ./gradlew bundleRelease )

AAB="android/app/build/outputs/bundle/release/app-release.aab"
[ -f "$AAB" ] || die "Build finished but $AAB was not found"
say "DONE. Upload this file in Play Console (Testing > Internal testing > Create release):"
echo "$(pwd)/$AAB"
