import AppKit
import CoreGraphics
import RedLightCore

/// Click-through, borderless overlay fallback for macOS setups where hardware gamma tables
/// are ignored by WindowServer (e.g. HDR + auto-brightness on some Apple Silicon displays).
@MainActor
final class OverlayController {
    private var windows: [CGDirectDisplayID: NSWindow] = [:]

    func apply(_ gains: ColorGains, excluded: Set<UInt32>) {
        if gains.isNeutral {
            clear()
            return
        }
        let activeScreens = NSScreen.screens
        var kept = Set<CGDirectDisplayID>()
        let strength = gains.filterLevel
        // Warm crimson-amber veil scaled by filter strength and red brightness.
        let alpha = min(max(strength * 0.72 + (1.0 - gains.r) * 0.22, 0.0), 0.88)
        let tintColor = NSColor(
            srgbRed: CGFloat(gains.r),
            green: CGFloat(gains.g * 0.65),
            blue: CGFloat(gains.b * 0.35),
            alpha: CGFloat(alpha)
        )

        for screen in activeScreens {
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID else {
                continue
            }
            if excluded.contains(id) {
                windows[id]?.orderOut(nil)
                windows.removeValue(forKey: id)
                continue
            }
            kept.insert(id)
            let w = windows[id] ?? makeWindow(for: screen)
            w.setFrame(screen.frame, display: false)
            w.backgroundColor = tintColor
            w.orderFrontRegardless()
            windows[id] = w
        }

        for id in Array(windows.keys) where !kept.contains(id) {
            windows[id]?.orderOut(nil)
            windows.removeValue(forKey: id)
        }
    }

    func clear() {
        for w in windows.values {
            w.orderOut(nil)
        }
        windows.removeAll()
    }

    private func makeWindow(for screen: NSScreen) -> NSWindow {
        let w = NSWindow(
            contentRect: screen.frame,
            styleMask: [.borderless],
            backing: .buffered,
            defer: false,
            screen: screen
        )
        w.isOpaque = false
        w.ignoresMouseEvents = true
        w.hasShadow = false
        w.level = .screenSaver
        w.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        w.isReleasedWhenClosed = false
        return w
    }
}
