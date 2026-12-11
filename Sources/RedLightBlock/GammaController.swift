import AppKit
import CoreGraphics
import Foundation
import RedLightCore

/// Writes per-channel gamma formulas to every non-excluded active display and reads them back.
/// The window server restores the tables itself when this process exits.
final class GammaController {
    struct Readback {
        let display: CGDirectDisplayID
        let last: ColorGains
    }

    struct DisplayInfo: Identifiable, Equatable {
        let id: CGDirectDisplayID
        let name: String
        let isMain: Bool
    }

    private(set) var lastApplied: ColorGains?
    private(set) var lastExcluded: Set<UInt32> = []

    static func activeDisplays() -> [CGDirectDisplayID] {
        var count: UInt32 = 0
        guard CGGetActiveDisplayList(0, nil, &count) == .success, count > 0 else { return [] }
        var ids = [CGDirectDisplayID](repeating: 0, count: Int(count))
        guard CGGetActiveDisplayList(count, &ids, &count) == .success else { return [] }
        return Array(ids.prefix(Int(count)))
    }

    @MainActor
    static func connectedDisplays() -> [DisplayInfo] {
        let mainID = CGMainDisplayID()
        return NSScreen.screens.compactMap { screen in
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID else {
                return nil
            }
            return DisplayInfo(id: id, name: screen.localizedName, isMain: id == mainID)
        }
    }

    /// Applies `gains` to all active displays not in `excluded`.
    /// Skips the call when unchanged unless `force` is set.
    /// Returns nil when skipped, otherwise whether the readback matched on all filtered displays.
    @discardableResult
    func apply(_ gains: ColorGains, excluded: Set<UInt32> = [], force: Bool) -> Bool? {
        if !force, let last = lastApplied, last == gains, lastExcluded == excluded { return nil }
        lastApplied = gains
        lastExcluded = excluded
        if gains.isNeutral {
            CGDisplayRestoreColorSyncSettings()
            return true
        }
        let all = Self.activeDisplays()
        let filtered = all.filter { !excluded.contains($0) }
        // Restore genuine ColorSync calibration on excluded reference monitors if exclusion changed,
        // then write gamma formulas strictly to non-excluded displays.
        if !excluded.isEmpty {
            CGDisplayRestoreColorSyncSettings()
        }
        for id in filtered {
            CGSetDisplayTransferByFormula(
                id,
                0, CGGammaValue(gains.r), 1,
                0, CGGammaValue(gains.g), 1,
                0, CGGammaValue(gains.b), 1
            )
        }
        if filtered.isEmpty { return true }
        return Self.verify(gains, displays: filtered)
    }

    func restore() {
        lastApplied = .neutral
        CGDisplayRestoreColorSyncSettings()
    }

    /// Invalidate the cache so the next apply always writes.
    func invalidate() { lastApplied = nil }

    static func readBack(displays: [CGDirectDisplayID]? = nil) -> [Readback] {
        (displays ?? activeDisplays()).compactMap { id in
            let n = 256
            var r = [CGGammaValue](repeating: 0, count: n)
            var g = [CGGammaValue](repeating: 0, count: n)
            var b = [CGGammaValue](repeating: 0, count: n)
            var count: UInt32 = 0
            guard CGGetDisplayTransferByTable(id, UInt32(n), &r, &g, &b, &count) == .success, count > 0 else {
                return nil
            }
            let i = Int(count) - 1
            return Readback(display: id, last: ColorGains(r: Double(r[i]), g: Double(g[i]), b: Double(b[i])))
        }
    }

    /// True when every filtered display's last table sample is close to the requested gains.
    static func verify(_ gains: ColorGains, displays: [CGDirectDisplayID]? = nil) -> Bool {
        let rb = readBack(displays: displays)
        return !rb.isEmpty && rb.allSatisfy { $0.last.isClose(to: gains, tolerance: 0.02) }
    }
}
