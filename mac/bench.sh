#!/bin/sh
# mac/bench.sh URL out.json   builds a separate bench copy and times the window (README, "Timing")
set -e
D="$(cd "$(dirname "$0")" && pwd)"; B="${BENCH_DIR:-${TMPDIR:-/tmp}/visualogical-bench}/VisualogicalBench.app"
mkdir -p "$B/Contents/MacOS"
swiftc -O "$D/main.swift" "$D/orb.swift" "$D/bench.swift" -o "$B/Contents/MacOS/VisualogicalBench"
cat > "$B/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>local.visualogical.bench</string><key>CFBundleName</key><string>VisualogicalBench</string><key>CFBundleExecutable</key><string>VisualogicalBench</string><key>CFBundlePackageType</key><string>APPL</string><key>LSUIElement</key><true/><key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict></dict></plist>
P
clang -O2 "$D/toggle.c" -framework CoreFoundation -o "$B/Contents/MacOS/toggle"; mkdir -p "$B/Contents/Resources"; echo local.visualogical.bench.port > "$B/Contents/Resources/port"
codesign --force --sign - "$B" >/dev/null 2>&1
exec "$B/Contents/MacOS/VisualogicalBench" "$1" --bench "$2"
