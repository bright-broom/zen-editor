#!/usr/bin/env bash
set -euo pipefail

DEVICE="$1"
LANGUAGE="$2"
BUNDLE=dev.brightbroom.zeneditor
NATIVE="$PWD/e2e/native"
RESULTS="$NATIVE/results"
APP="$PWD/ios/App/build/Build/Products/Debug-iphonesimulator/App.app"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=300000
mkdir -p "$RESULTS"

if [ "$LANGUAGE" = ja ]; then
  LOCALE=ja_JP
  LABELS=(-e OPEN='ファイルを開く' -e BROWSE='ブラウズ' -e CANCEL='キャンセル' -e SAVE='保存' -e HIDE_KEYBOARD='キーボードを閉じる' -e ON_MY_IPHONE='このiPhone内')
else
  LOCALE=en_US
  LABELS=(-e OPEN='Open file' -e BROWSE='Browse' -e CANCEL='Cancel' -e SAVE='Save' -e HIDE_KEYBOARD='Hide keyboard' -e ON_MY_IPHONE='On My iPhone')
fi

curl -fsSL "https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip" -o /tmp/maestro.zip
unzip -q -o /tmp/maestro.zip -d /tmp

UDID="$(xcrun simctl create ZenTest "$DEVICE")"
xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl spawn "$UDID" defaults write -g AppleLanguages -array "$LANGUAGE"
xcrun simctl spawn "$UDID" defaults write -g AppleLocale "$LOCALE"
xcrun simctl shutdown "$UDID"
xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
xcrun simctl install "$UDID" "$APP"
DOCUMENTS="$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)/Documents"
mkdir -p "$DOCUMENTS"

capture() { xcrun simctl io "$UDID" screenshot "$RESULTS/$1.png" >/dev/null 2>&1; }
open_file() {
  xcrun simctl openurl "$UDID" "$(python3 -c 'import pathlib,sys; print(pathlib.Path(sys.argv[1]).as_uri())' "$DOCUMENTS/$1")"
  sleep 5
}

printf 'first line\n' >"$DOCUMENTS/sample.md"
status=0
maestro_test() { /tmp/maestro/bin/maestro --device "$UDID" test "${LABELS[@]}" --test-output-dir "$RESULTS/$1" "$NATIVE/$1.yaml"; }
if [[ "$DEVICE" == iPad* ]]; then
  xcrun simctl launch "$UDID" "$BUNDLE"
  sleep 10
  open_file sample.md
else
  maestro_test ios-slow-tap || status=$?
  xcrun simctl terminate "$UDID" "$BUNDLE" || true
  maestro_test ios-files || true
  maestro_test ios-open || status=$?
fi
maestro_test ios || status=$?
capture last
cat "$DOCUMENTS/sample.md" | tee "$RESULTS/sample.md"
grep -q 'edited' "$RESULTS/sample.md" || status=1

cp "$NATIVE/samples/$LANGUAGE/"* "$DOCUMENTS/"
rm "$DOCUMENTS/sample.md"
xcrun simctl terminate "$UDID" "$BUNDLE" || true
xcrun simctl uninstall "$UDID" "$BUNDLE"
xcrun simctl install "$UDID" "$APP"
DOCUMENTS="$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)/Documents"
mkdir -p "$DOCUMENTS"
cp "$NATIVE/samples/$LANGUAGE/"* "$DOCUMENTS/"
xcrun simctl launch "$UDID" "$BUNDLE"
sleep 10
for file in "$NATIVE/samples/$LANGUAGE/"*.csv; do open_file "$(basename "$file")"; done
capture shot-table
for file in "$NATIVE/samples/$LANGUAGE/"*.md; do open_file "$(basename "$file")"; done
capture shot-edit
/tmp/maestro/bin/maestro --device "$UDID" test "${LABELS[@]}" --test-output-dir "$RESULTS/shots" "$NATIVE/ios-screenshots.yaml" || status=$?
capture last-shot
exit "$status"
