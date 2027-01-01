set -eu
out="$PWD/../../evidence"
xcrun simctl list devices available -j | python3 -c 'import json,sys
devices=[d for k,g in json.load(open("/dev/stdin"))["devices"].items() if "iOS" in k for d in g]
for kind in ("iPhone","iPad"):
 print(kind,next(d["udid"] for d in devices if kind in d["name"]))' > sims.txt
while read -r kind udid;do xcrun simctl boot "$udid" || true; done < sims.txt
if ! command -v xcodegen >/dev/null;then brew install xcodegen;fi
while read -r game app;do
 echo "Building $game"
 xcodebuild -project "apps/$game/ios/App/App.xcodeproj" -scheme App -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath "$PWD/shared" ONLY_ACTIVE_ARCH=YES ARCHS="$(uname -m)" CODE_SIGNING_ALLOWED=NO build >"$out/$game.log" 2>&1 || { grep -m8 'error:' "$out/$game.log"; exit 1; }
 binary="$PWD/shared/Build/Products/Debug-iphonesimulator/App.app"
 test "$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$binary/Info.plist")" = "$app"
 cmp "$binary/public/index.html" "apps/$game/www/index.html"
 ditto -c -k --keepParent "$binary" "$out/$game.zip"
 while read -r kind udid;do
   xcrun simctl bootstatus "$udid" -b
   xcrun simctl install "$udid" "$binary"
 done < sims.txt
 rm -rf "$binary"
done <ids.txt
mkdir -p Harness Tests
echo 'import UIKit
@main class Harness: UIResponder, UIApplicationDelegate {var window: UIWindow?}' > Harness/Harness.swift
cat > project.yml <<'YAML'
name: GameChecks
options:
  bundleIdPrefix: io.github.karacaismail.check
  deploymentTarget:
    iOS: "16.0"
settings:
  GENERATE_INFOPLIST_FILE: YES
  TARGETED_DEVICE_FAMILY: "1,2"
  SWIFT_VERSION: "5.0"
targets:
  Harness:
    platform: iOS
    type: application
    sources: [Harness]
  GameUITests:
    platform: iOS
    type: bundle.ui-testing
    sources: [Tests]
    dependencies:
      - target: Harness
    settings:
      TEST_TARGET_NAME: Harness
schemes:
  GameChecks:
    build:
      targets:
        Harness: all
    test:
      targets: [GameUITests]
YAML
cat >Tests/Checks.swift <<'SWIFT'
import XCTest
final class Checks: XCTestCase {
  @MainActor func testGames() {
    let ids = [
SWIFT
awk '{print "      (\""$1"\",\""$2"\"),"}' ids.txt >> Tests/Checks.swift
cat >>Tests/Checks.swift <<'SWIFT'
    ]
    for (name,id) in ids {
      let app = XCUIApplication(bundleIdentifier: id)
      app.launch()
      let device = XCUIDevice.shared
      for landscape in [false,true] {
        device.orientation = landscape ? .landscapeLeft : .portrait
        let board = app.webViews.firstMatch
        XCTAssertTrue(board.waitForExistence(timeout: 10), name)
        XCTAssertTrue(app.buttons.firstMatch.waitForExistence(timeout: 10), name)
        Thread.sleep(forTimeInterval: 0.9)
        XCTAssertEqual(app.frame.width > app.frame.height, landscape, name)
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name + (landscape ? "-landscape" : "-portrait")
        shot.lifetime = .keepAlways
        add(shot)
      }
      app.terminate()
    }
  }
}
SWIFT
xcodegen generate
failed=0
while read -r kind udid;do
  xcodebuild test -project GameChecks.xcodeproj -scheme GameChecks -destination "id=$udid" -parallel-testing-enabled NO -resultBundlePath "$kind.xcresult" >"$out/$kind-ui.log" 2>&1 || { grep -m10 'error:' "$out/$kind-ui.log" || tail -15 "$out/$kind-ui.log"; failed=1; }
  xcrun xcresulttool export attachments --path "$kind.xcresult" --output-path "$out/$kind" || true
done < sims.txt
exit "$failed"
