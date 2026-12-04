#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND_DIR="$ROOT_DIR/frontend"
APK_DIR="$ROOT_DIR/packages/tablet-apk"
ANDROID_DIR="$APK_DIR/android"
RELEASES_DIR="$APK_DIR/releases"

BUILD_TYPE="debug"
if [[ "${1:-}" == "--release" ]]; then
  BUILD_TYPE="release"
elif [[ "${1:-}" == "--debug" || -z "${1:-}" ]]; then
  BUILD_TYPE="debug"
else
  echo "Usage: $0 [--debug|--release]"
  exit 1
fi

echo "==> [1/5] Checking Cloud Supabase environment (frontend/.env.cloud)..."
if [[ ! -f "$FRONTEND_DIR/.env.cloud" ]]; then
  echo "ERROR: $FRONTEND_DIR/.env.cloud not found."
  echo "Create frontend/.env.cloud with your Cloud EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY."
  exit 1
fi

# Load .env.cloud into subshell environment without overwriting frontend/.env
set -a
# shellcheck disable=SC1091
source "$FRONTEND_DIR/.env.cloud"
export EXPO_PUBLIC_TABLET_APK="true"
set +a

if [[ -z "${EXPO_PUBLIC_SUPABASE_URL:-}" || "$EXPO_PUBLIC_SUPABASE_URL" == *"127.0.0.1"* || "$EXPO_PUBLIC_SUPABASE_URL" == *"localhost"* ]]; then
  echo "ERROR: EXPO_PUBLIC_SUPABASE_URL in frontend/.env.cloud must point to your live Cloud Supabase URL, not localhost/127.0.0.1."
  exit 1
fi

echo "==> [2/5] Building @monks/shared and exporting Expo Web bundle (fresh Metro cache)..."
pnpm --dir "$ROOT_DIR" -F @monks/shared build
pnpm --dir "$FRONTEND_DIR" exec expo export --platform web --clear

if grep -rq "127\.0\.0\.1:54321" "$FRONTEND_DIR"/dist/_expo/static/js/web/index-*.js; then
  echo "ERROR: Exported bundle still contains local Supabase URL (127.0.0.1:54321). Aborting APK build."
  exit 1
fi
if ! grep -Fq "$EXPO_PUBLIC_SUPABASE_URL" "$FRONTEND_DIR"/dist/_expo/static/js/web/index-*.js; then
  echo "ERROR: Exported bundle does not contain Cloud EXPO_PUBLIC_SUPABASE_URL ($EXPO_PUBLIC_SUPABASE_URL). Aborting APK build."
  exit 1
fi

echo "==> [3/5] Syncing web bundle into Capacitor Android..."
pnpm --dir "$ROOT_DIR" -F @monks/tablet-apk exec cap sync android

echo "==> [4/5] Verifying Java (JDK 21+) & Android SDK..."
if ! command -v java >/dev/null 2>&1; then
  if [[ -x "$HOME/.local/jdks/jdk-21/bin/java" ]]; then
    export JAVA_HOME="$HOME/.local/jdks/jdk-21"
    export PATH="$JAVA_HOME/bin:$PATH"
  elif [[ -x "$HOME/.local/jdks/jdk-17/bin/java" ]]; then
    export JAVA_HOME="$HOME/.local/jdks/jdk-17"
    export PATH="$JAVA_HOME/bin:$PATH"
  else
    echo "ERROR: 'java' not found. Install JDK 21 (e.g. sudo pacman -S jdk21-openjdk) and set JAVA_HOME."
    exit 1
  fi
fi

if [[ -z "${ANDROID_HOME:-}" && -z "${ANDROID_SDK_ROOT:-}" ]]; then
  if [[ -d "$HOME/Android/Sdk" ]]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  else
    echo "ERROR: ANDROID_HOME is not set and ~/Android/Sdk was not found."
    echo "Install Android SDK command-line tools (platforms;android-35, build-tools;35.0.0) or run the GitHub Actions workflow 'Build Tablet APK'."
    exit 1
  fi
fi

echo "==> [5/5] Compiling Android APK ($BUILD_TYPE)..."
mkdir -p "$RELEASES_DIR"

if [[ "$BUILD_TYPE" == "release" ]]; then
  if [[ ! -f "$ANDROID_DIR/keystore.properties" && -z "${ANDROID_KEYSTORE_PATH:-}" ]]; then
    echo "ERROR: Release build requires $ANDROID_DIR/keystore.properties (or ANDROID_KEYSTORE_PATH env)."
    echo "Run 'pnpm apk:debug' for an instant debug APK, or configure a release keystore."
    exit 1
  fi
  "$ANDROID_DIR/gradlew" -p "$ANDROID_DIR" assembleRelease
  APK_SRC="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
  APK_OUT="$RELEASES_DIR/monks-dream-pos-tablet-release.apk"
else
  "$ANDROID_DIR/gradlew" -p "$ANDROID_DIR" assembleDebug
  APK_SRC="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"
  APK_OUT="$RELEASES_DIR/monks-dream-pos-tablet-debug.apk"
fi

if [[ ! -f "$APK_SRC" ]]; then
  echo "ERROR: Expected APK not found at $APK_SRC"
  exit 1
fi

cp "$APK_SRC" "$APK_OUT"
echo ""
echo "✅ APK built successfully:"
echo "   $APK_OUT"
echo "   Install to USB-connected tablet: adb install -r \"$APK_OUT\""
