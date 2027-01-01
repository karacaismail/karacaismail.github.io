set -euo pipefail
out="$PWD/../../evidence"
sudo setfacl -m "u:$(id -un):rw" /dev/kvm
sdkmanager "emulator" 'platforms;android-37.0' 'build-tools;37.0.0' 'system-images;android-35;google_apis;x86_64' > /dev/null
emulator -accel-check
export ANDROID_AVD_HOME="$HOME/.android/avd"
export ANDROID_USER_HOME="$HOME/.android"
mkdir -p "$ANDROID_AVD_HOME"
avdmanager create avd --name test --package 'system-images;android-35;google_apis;x86_64' --device pixel_6 <<<no
if [ ! -f "$ANDROID_AVD_HOME/test.ini" ]; then
  ini=$(find "$HOME" "$ANDROID_HOME" -name test.ini -path "*/avd/*" -print -quit)
  test -n "$ini"
  export ANDROID_AVD_HOME=$(dirname "$ini")
fi
emulator -list-avds | grep -Fx test
emulator @test -no-snapshot -no-window -gpu swiftshader -noaudio -no-boot-anim -memory 2688 >"$out/emulator.log" 2>&1 &
emu=$!
sleep 8
kill -0 "$emu" || { tail -30 "$out/emulator.log"; exit 1; }
adb start-server
node android-build.mjs
timeout 150 adb wait-for-device
timeout 180 bash -c 'until adb shell getprop sys.boot_completed |grep -q 1;do sleep 2;done'
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell svc power stayon true
adb shell settings put system screen_off_timeout 2147483647
adb shell input keyevent 82
adb shell settings put system accelerometer_rotation 0
for key in window_animation_scale transition_animation_scale animator_duration_scale;do adb shell settings put global "$key" 0;done
adb shell dumpsys webviewupdate >"$out/webview.txt"
failed=0
while read -r game app <&3;do
 adb install -r "apps/$game/android/app/build/outputs/apk/debug/$game-debug.apk"
 for type in phone tablet;do
   if [ "$type" = phone ];then adb shell wm size 900x1800; adb shell wm density 360;else adb shell wm size 1200x1600; adb shell wm density 220;fi
   adb shell settings put system user_rotation 0
   adb shell am start -W -n "$app/.MainActivity"
   sleep 3
   for rot in 0 1;do
    adb shell settings put system user_rotation "$rot"
    if ! node view.mjs "$app" "$rot" | tee -a "$out/measurements.txt"; then
      adb logcat -d -t 350 >"$out/$game-error.log"
      failed=1
    fi
    sleep 4
    adb exec-out screencap -p >"$out/$game-$type-$rot.png"
   done
   adb shell am force-stop "$app"
 done
 echo "Checked $game"
done 3<ids.txt
node --input-type=module <<'JS'
import sharp from 'sharp'
import fs from 'node:fs'
const root='../../evidence/'
const files=fs.readdirSync(root).filter(v=>v.endsWith('.png'))
// Four pictures per game: phone and tablet, both ways up.
const games=fs.readFileSync('ids.txt','utf8').trim().split('\n').length
if(files.length!==4*games)throw Error('Missing device screenshots')
for(const file of files){
 const stats=await sharp(root+file).stats()
 if(stats.channels.slice(0,3).every(c=>c.stdev<5))throw Error('Blank screenshot '+file)
}
JS
exit "$failed"
