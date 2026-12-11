import XCTest
@testable import RedLightCore

final class LichtschutzV2Tests: XCTestCase {
    func testMelanopicPercentDropsNearZeroAtFullRed() {
        let day = ColorGains.neutral.melanopicPercent
        let amber = ColorGains.amber.melanopicPercent
        let red = ColorGains.red(level: 1.0).melanopicPercent

        XCTAssertEqual(day, 100.0, accuracy: 0.5)
        XCTAssertLessThan(amber, 18.0)
        XCTAssertGreaterThan(amber, 5.0)
        XCTAssertEqual(red, 1.0, accuracy: 0.2)
    }

    func testFilterPresetsMapToExpectedLevels() {
        XCTAssertEqual(FilterPreset.day.level, 0.0)
        XCTAssertEqual(FilterPreset.amber.level, 0.5)
        XCTAssertEqual(FilterPreset.redOnly.level, 1.0)
    }

    func testSettingsDefaultsIncludeOverlayFallbackAndEmptyExclusions() {
        let s = Settings()
        XCTAssertTrue(s.overlayFallbackEnabled)
        XCTAssertTrue(s.excludedDisplayIDs.isEmpty)
        XCTAssertEqual(s.language, .system)
    }
}
