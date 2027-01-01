set -eu
out="$PWD/../../evidence"
xcodebuild -version
while read -r game app;do
 echo "Building $game"
 if ! xcodebuild -project "apps/$game/ios/App/App.xcodeproj" -scheme App -configuration Release -destination 'generic/platform=iOS' -derivedDataPath "$PWD/device-products" CODE_SIGNING_ALLOWED=NO build >"$out/$game-release.log" 2>&1;then
  grep -m8 'error:' "$out/$game-release.log" || tail -25 "$out/$game-release.log"
  exit 1
 fi
 binary="$PWD/device-products/Build/Products/Release-iphoneos/App.app"
 test "$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$binary/Info.plist")" = "$app"
 cmp "$binary/public/index.html" "apps/$game/www/index.html"
 ditto -c -k --keepParent "$binary" "$out/$game-device-unsigned.zip"
 rm -rf "$binary"
 echo "PASS $game"
done <ids.txt
