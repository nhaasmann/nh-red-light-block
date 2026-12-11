<p align="center"><img src="docs/nh-icon.png" width="72" alt="NH Private Health Office">&nbsp;&nbsp;<img src="Resources/icon_512.png" width="72" alt="NH Lichtschutz app icon"></p>

# NH Lichtschutz (v2)

A native macOS menu-bar app from the **NH Private Health Office** (companion to **NH Lichttakt**). It removes blue and green light from your display at night so only the red channel remains, and restores your full screen automatically in the morning.

## What's new in v2

- **NH Unified Chamber Apple-Glow Icon** — rendered with `NHIconEngine` v3.0.0 (`emblem: 'lichtschutz'`, `atmosphere: 'crimson'`).
- **NH Portal ("the mix") macOS UI** — smoked-glass circadian status card, live melanopic reduction readout, quick presets (`Day` / `Amber` / `Red Only`), 60 fps transitions, and a clean 3-tab Settings window (*Spectrum*, *Schedule*, *Displays*).
- **Multi-display exclusion** — exclude colour-critical reference monitors while filtering all other displays.
- **Automatic overlay fallback** — if macOS HDR / auto-brightness ignores hardware gamma tables, a click-through overlay fallback activates automatically.
- **Bilingual (DE / EN)** — follows macOS language automatically or switches in Settings.
- **German Lead-Magnet Site (`web/`)** — Next.js app in the NH Portal visual system for `lichtschutz.nickhaasmann.com` with email-gated Mac download (Supabase + Resend).

## Build from source

Requires Xcode Command Line Tools (Swift 6) on macOS 14+:

```bash
./build.sh
```

Writes `dist/NH Lichtschutz.app` and `dist/NH-Lichtschutz.dmg`. To sign with a Developer ID certificate:

```bash
DEVELOPER_ID="Developer ID Application: ..." ./build.sh
```

## Lead-magnet site (`web/`)

```bash
cd web && npm install && npm run build
```

See `web/supabase/lead_magnet_downloads.sql` for the leads table schema. Real Resend emails are off by default (`RESEND_SEND_ENABLED=true` required in production).

## Credits

Made by Nick Haasmann, **NH Private Health Office**. Schedule timing follows Brown et al. 2022 (*PLOS Biology*) and CIE S 026.

© 2026 NH Private Health Office. All rights reserved.
