set -eu
out="$PWD/../../results"
mkdir -p "$out"
kind=$1
udid=$(xcrun simctl list devices available -j | python3 -c 'import json,sys
all=json.load(sys.stdin)["devices"]
for k in reversed(list(all)):
 if "iOS" in k:
  match=next((d for d in all[k] if sys.argv[1] in d["name"]),None)
  if match:
   print(match["udid"]);break' "$kind")
test -n "$udid"
echo "$kind $udid" > sims.txt
xcrun simctl boot "$udid" || true
export HOMEBREW_NO_AUTO_UPDATE=1
xcrun simctl bootstatus "$udid" -b
while read -r game app <&3;do
 ditto -x -k "../../evidence/$game.zip" unpacked
 xcrun simctl install "$udid" unpacked/App.app
 rm -rf unpacked
 xcrun simctl launch "$udid" "$app"
 sleep 4
 xcrun simctl io "$udid" screenshot "$out/$game-$kind.png"
 xcrun simctl terminate "$udid" "$app" || true
done 3<ids.txt
if ! command -v xcodegen >/dev/null;then brew install xcodegen;fi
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
while read -r kind udid <&3;do
  xcodebuild test -project GameChecks.xcodeproj -scheme GameChecks -destination "id=$udid" -parallel-testing-enabled NO -resultBundlePath "$kind.xcresult" >"$out/$kind-ui.log" 2>&1 || { grep -m10 'error:' "$out/$kind-ui.log" || tail -15 "$out/$kind-ui.log"; failed=1; }
  xcrun xcresulttool export attachments --path "$kind.xcresult" --output-path "$out/$kind" || true
done 3< sims.txt
exit "$failed"
