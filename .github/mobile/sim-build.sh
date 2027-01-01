set -eu
out="$PWD/../../evidence"
while read -r game app <&3;do
 echo "Building $game"
 xcodebuild -project "apps/$game/ios/App/App.xcodeproj" -scheme App -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath "$PWD/shared" ONLY_ACTIVE_ARCH=YES ARCHS="$(uname -m)" CODE_SIGNING_ALLOWED=NO build >"$out/$game.log" 2>&1 || { grep -m8 'error:' "$out/$game.log"; exit 1; }
 binary="$PWD/shared/Build/Products/Debug-iphonesimulator/App.app"
 test "$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$binary/Info.plist")" = "$app"
 cmp "$binary/public/index.html" "apps/$game/www/index.html"
 ditto -c -k --keepParent "$binary" "$out/$game.zip"
 rm -rf "$binary"
done 3<ids.txt
cp ids.txt "$out/"
