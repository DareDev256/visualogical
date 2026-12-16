#!/bin/sh
# Builds Visualogical.app (default ~/Applications/Visualogical.app; set APP=/some/path/Visualogical.app to build elsewhere).
# Needs the Xcode command line tools (swiftc). sips, iconutil and codesign come with macOS.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; R="$(dirname "$D")"
BUNDLE_ID="local.visualogical.app"   # the one place the bundle id lives; the window derives its message names from it
ORB_X=105; PANE=""; SKIP=""          # private/build.env may change these for one person's own copy
[ -f "$R/private/build.env" ] && . "$R/private/build.env"
HOME_DIR="${VISUALOGICAL_HOME:-$R}"  # where the app finds the timeline script (a build from a worktree points at the real checkout)
APP="${APP:-$HOME/Applications/Visualogical.app}"
# Everything compiles to one side first: a failed build leaves the installed app exactly as it was.
NEW="${TMPDIR:-/tmp}/visualogical-build"; mkdir -p "$NEW"
swiftc -O "$D/main.swift" "$D/orb.swift" "$D/bench.swift" -o "$NEW/Visualogical"
clang -O2 "$D/toggle.c" -framework CoreFoundation -o "$NEW/toggle"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
mv -f "$NEW/Visualogical" "$NEW/toggle" "$APP/Contents/MacOS/"
echo "$BUNDLE_ID.port" > "$APP/Contents/Resources/port"

# App icon: every size macOS asks for, cut from the 1024 px master in assets/.
PNG="$R/assets/icon-1024.png"; [ -f "$PNG" ] || PNG="$R/public/assets/icon-1024.png"
if [ -f "$PNG" ]; then
  WORK="$(mktemp -d)"; SET="$WORK/AppIcon.iconset"; mkdir "$SET"
  for s in 16 32 128 256 512; do
    d=$((s * 2))
    sips -z "$s" "$s" "$PNG" --out "$SET/icon_${s}x${s}.png" >/dev/null
    sips -z "$d" "$d" "$PNG" --out "$SET/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$SET" -o "$APP/Contents/Resources/AppIcon.icns"
  rm -rf "$WORK"
fi

cat > "$APP/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>$BUNDLE_ID</string>
<key>CFBundleName</key><string>Visualogical</string>
<key>CFBundleExecutable</key><string>Visualogical</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSUIElement</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
<key>VisualogicalHome</key><string>$HOME_DIR</string>
<key>VisualogicalOrbX</key><string>$ORB_X</string>
$([ -z "$PANE" ] || echo "<key>VisualogicalPane</key><string>$PANE</string>")
$([ -z "$SKIP" ] || echo "<key>VisualogicalSkip</key><string>$SKIP</string>")
</dict></plist>
P
codesign --force --sign - "$APP" >/dev/null 2>&1 || true   # a custom icon file in the bundle makes this fail; the app still runs
echo "$APP"
