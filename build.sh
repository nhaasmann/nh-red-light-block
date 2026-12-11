#!/bin/bash
# Builds dist/NH Lichtschutz.app (release, ad-hoc or Developer ID signed) and dist/NH-Lichtschutz.dmg.
set -euo pipefail
cd "$(dirname "$0")"

APP="dist/NH Lichtschutz.app"
DMG="dist/NH-Lichtschutz.dmg"

swift build -c release
BIN="$(swift build -c release --show-bin-path)/RedLightBlock"

# App icon: NH Unified Chamber Apple-glow .icns (already rendered via Scripts/render_lichtschutz_icon.mjs)
if [ ! -f Resources/AppIcon.icns ] && [ -f Resources/icon_1024.png ]; then
  SET="$(mktemp -d)/AppIcon.iconset"; mkdir -p "$SET"
  for s in 16 32 128 256 512; do
    sips -z $s $s Resources/icon_1024.png --out "$SET/icon_${s}x${s}.png" >/dev/null
    sips -z $((s*2)) $((s*2)) Resources/icon_1024.png --out "$SET/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$SET" -o Resources/AppIcon.icns
fi

rm -rf dist; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$BIN" "$APP/Contents/MacOS/RedLightBlock"
cp Resources/Info.plist "$APP/Contents/Info.plist"
cp Resources/AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"

SIGN_ID="${DEVELOPER_ID:--}"
if [ "$SIGN_ID" = "-" ]; then
  codesign --force --sign - "$APP"
else
  codesign --force --options runtime --timestamp --sign "$SIGN_ID" "$APP"
fi
codesign --verify --verbose "$APP"

# Disk image: the app next to an Applications shortcut, for drag-to-install.
STAGE="$(mktemp -d)/NH Lichtschutz"; mkdir -p "$STAGE"
cp -R "$APP" "$STAGE/"
ln -s /Applications "$STAGE/Applications"
hdiutil create -volname "NH Lichtschutz" -srcfolder "$STAGE" -ov -format UDZO "$DMG" >/dev/null
echo "Built $(pwd)/$APP"
echo "Built $(pwd)/$DMG"
