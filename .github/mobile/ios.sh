set -eu
out="$PWD/../../evidence"
xcrun simctl list devices available
xcrun simctl list devices available -j | python3 -c 'import json,sys
devices=[d for k,g in json.load(sys.stdin)["devices"].items() if "iOS" in k for d in g]
for kind in ("iPhone","iPad"):
 print(kind,next(d["udid"] for d in devices if kind in d["name"]))' > sims.txt
cat sims.txt
while read -r kind udid;do xcrun simctl boot "$udid" || true; done < sims.txt
failed=0
while read -r game app;do
 echo "Building $game"
 if ! xcodebuild -project "apps/$game/ios/App/App.xcodeproj" -scheme App -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath "$PWD/out/$game" ONLY_ACTIVE_ARCH=YES ARCHS="$(uname -m)" CODE_SIGNING_ALLOWED=NO build >"$out/$game.log" 2>&1;then
  grep -m8 'error:' "$out/$game.log" || tail -25 "$out/$game.log"
  exit 1
 fi
 binary="$PWD/out/$game/Build/Products/Debug-iphonesimulator/App.app"
 ditto -c -k --keepParent "$binary" "$out/$game.zip"
 while read -r kind udid;do
   xcrun simctl bootstatus "$udid" -b
   xcrun simctl install "$udid" "$binary"
   xcrun simctl launch "$udid" "$app"
   sleep 4
   xcrun simctl io "$udid" screenshot "$out/$game-$kind.png"
   xcrun simctl terminate "$udid" "$app" || failed=1
 done < sims.txt
 echo "PASS $game"
done <ids.txt
exit "$failed"
