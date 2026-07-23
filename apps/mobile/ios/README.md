# iOS native project -- not generated in this sandboxed session

This directory intentionally does not yet contain a real Xcode project
(`.xcodeproj`/`.xcworkspace`, `Podfile`, `AppDelegate`, etc.).

Generating a real bare React Native iOS project requires running the React
Native CLI (`npx react-native init` / the community CLI's native-project
templates) with network access to fetch the RN template and CocoaPods
dependencies -- neither of which is available in the sandboxed environment
this repository was scaffolded in (see the T1 completion report,
`docs/t1-completion-report.md`, "Genuine blockers before T2").

**Action required before mobile build verification is meaningful:** a
developer (or CI, once it has real runners with network access) should run
the standard React Native bare-workflow native-project generation for
version 0.75.2 against this `apps/mobile` package, then commit the
resulting `ios/` contents.
