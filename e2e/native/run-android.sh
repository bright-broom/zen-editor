#!/usr/bin/env bash
set -euo pipefail

RESULTS="$PWD/e2e/native/results"
FLOW="$PWD/e2e/native/android.yaml"
APK="$PWD/android/app/build/outputs/apk/debug/app-debug.apk"
IMAGE='system-images;android-36;google_apis;x86_64'
PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$HOME/.maestro/bin:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$RESULTS" "$ANDROID_AVD_HOME"

echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' |
  sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules
sudo udevadm trigger --name-match=kvm

yes | sdkmanager --install "$IMAGE" emulator platform-tools >/dev/null || true
echo no | avdmanager create avd --force -n phone -k "$IMAGE" -d pixel_7
emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >"$RESULTS/emulator.log" 2>&1 &
timeout 120 adb wait-for-device
timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done'
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell cmd locale set-app-locales dev.brightbroom.zeneditor --locales en-US || true

curl -fsSL "https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip" -o /tmp/maestro.zip
unzip -q -o /tmp/maestro.zip -d /tmp && mkdir -p "$HOME/.maestro" && cp -r /tmp/maestro/* "$HOME/.maestro/"

printf 'first line\n' >/tmp/sample.md
timeout 120 bash -c 'until adb push /tmp/sample.md /sdcard/Download/sample-0.md; do sleep 3; done'
adb install -r "$APK"

sleep 30
for attempt in 1 2 3; do
  status=0
  timeout 60 adb wait-for-device
  file="sample-$attempt.md"
  adb push /tmp/sample.md "/sdcard/Download/$file"
  adb shell pm clear dev.brightbroom.zeneditor
  MAESTRO_CLI_NO_ANALYTICS=1 maestro test "$FLOW" -e FILE="$file" --test-output-dir "$RESULTS/run-$attempt" || status=$?
  [ "$status" != 0 ] || break
done
adb exec-out screencap -p >"$RESULTS/last.png" || true
adb logcat -d | grep -iE 'zeneditor|capacitor|chromium|AndroidRuntime' | tail -300 >"$RESULTS/logcat.txt" || true
[ "$status" = 0 ]
adb shell cat "/sdcard/Download/$file" | tee "$RESULTS/sample.md"
grep -q 'edited' "$RESULTS/sample.md"
