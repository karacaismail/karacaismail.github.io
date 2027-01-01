set -eu
out="$PWD/../../evidence"
sudo setfacl -m "u:$(id -un):rw" /dev/kvm
sdkmanager "emulator" 'platforms;android-37.0' 'build-tools;37.0.0' 'system-images;android-35;google_apis;x86_64' > /dev/null
emulator -accel-check
echo no | avdmanager create avd --name test --package 'system-images;android-35;google_apis;x86_64' --device pixel_6
emulator @test -no-snapshot -no-window -gpu swiftshader -noaudio -no-boot-anim -memory 2048 >"$out/emulator.log" 2>&1 &
node android-build.mjs
adb wait-for-device
until adb shell getprop sys.boot_completed |grep -q 1;do sleep 2;done
adb shell input keyevent 82
adb shell settings put system accelerometer_rotation 0
while read -r game app;do
 adb install -r "apps/$game/android/app/build/outputs/apk/debug/$game-debug.apk"
 for type in phone tablet;do
   if [ "$type" = phone ];then adb shell wm size 900x1800; adb shell wm density 360;else adb shell wm size 1200x1600; adb shell wm density 220;fi
   adb shell settings put system user_rotation 0
   adb shell am start -W -n "$app/.MainActivity"
   sleep 3
   for rot in 0 1;do
    adb shell settings put system user_rotation "$rot"
    sleep 1
    adb exec-out screencap -p >"$out/$game-$type-$rot.png"
    adb shell pidof "$app"
   done
   adb shell am force-stop "$app"
 done
 echo "PASS $game"
done <ids.txt
