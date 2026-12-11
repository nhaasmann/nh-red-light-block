import RedLightCore
import SwiftUI

/// NH Portal ("the mix") + red-only-safe accents:
/// Crimson stays crisp even when green and blue display channels are at 0%.
let brandRed = Color(red: 0.91, green: 0.259, blue: 0.125)      // NH Lichtschutz crimson #E84220
let smokedGlass = Color(red: 0.082, green: 0.086, blue: 0.098)  // NH smoked glass #151619
let smokedGlassHi = Color(red: 0.149, green: 0.161, blue: 0.18) // #26292E
let warmSand = Color(red: 0.97, green: 0.92, blue: 0.86)        // legible on smoked glass & in red-only mode

enum Fmt {
    private static let hm: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "HH:mm"
        return f
    }()

    static func time(_ d: Date) -> String { hm.string(from: d) }

    static func minutes(_ m: Int) -> String {
        let n = ((m % 1440) + 1440) % 1440
        return String(format: "%02d:%02d", n / 60, n % 60)
    }
}

extension AppState {
    func timeBinding(_ key: WritableKeyPath<RedLightCore.Settings, Int>) -> Binding<Date> {
        Binding(
            get: {
                Calendar.current.date(bySettingHour: self.settings[keyPath: key] / 60,
                                      minute: self.settings[keyPath: key] % 60, second: 0, of: Date()) ?? Date()
            },
            set: { d in
                let c = Calendar.current.dateComponents([.hour, .minute], from: d)
                self.settings[keyPath: key] = (c.hour ?? 0) * 60 + (c.minute ?? 0)
            }
        )
    }

    var phaseSubtitle: String {
        let l = lang
        if isPaused, let p = pausedUntil {
            return L10n.t("Pausiert bis \(Fmt.time(p))", "Paused until \(Fmt.time(p))", lang: l)
        }
        if effectiveMode == .manual {
            let pct = Int((settings.manualLevel * 100).rounded())
            return L10n.t("Manuell · \(pct)% Filter", "Manual · \(pct)% filter", lang: l)
        }
        let next = effectiveMode == .auto ? result.nextChange.map(Fmt.time) : nil
        switch result.phase {
        case .morning:
            return next.map { L10n.t("Ungefiltert bis \($0)", "Unfiltered until \($0)", lang: l) }
                ?? L10n.t("Ungefiltert", "Unfiltered", lang: l)
        case .day:
            return next.map { L10n.t("Ungefiltert · Wechsel \($0)", "Unfiltered · next \($0)", lang: l) }
                ?? L10n.t("Ungefiltert", "Unfiltered", lang: l)
        case .evening:
            return next.map { L10n.t("Blau reduziert · Wechsel \($0)", "Blue reduced · next \($0)", lang: l) }
                ?? L10n.t("Blau reduziert", "Blue reduced", lang: l)
        case .night:
            return next.map { L10n.t("Blau & Grün aus bis \($0)", "Blue & green off until \($0)", lang: l) }
                ?? L10n.t("Blau & Grün aus", "Blue & green off", lang: l)
        case .off:
            return L10n.t("Filter ist aus", "Filter is off", lang: l)
        }
    }
}

struct MenuView: View {
    @ObservedObject var state: AppState

    var body: some View {
        let l = state.lang
        let melPct = Int(state.result.gains.melanopicPercent.rounded())
        VStack(alignment: .leading, spacing: 14) {
            // Smoked-glass NH Portal atmospheric header card
            HStack(spacing: 12) {
                PhaseBadge(symbol: state.menuBarSymbol, active: state.result.phase != .off)
                    .frame(width: 42, height: 42)

                VStack(alignment: .leading, spacing: 2) {
                    Text(L10n.phaseTitle(state.result.phase, lang: l).uppercased())
                        .font(.system(size: 11.5, weight: .bold, design: .monospaced))
                        .tracking(1.2)
                        .foregroundStyle(warmSand)
                    Text(state.phaseSubtitle)
                        .font(.system(size: 12.5))
                        .foregroundStyle(Color.white.opacity(0.68))
                        .lineLimit(1)
                }
                Spacer(minLength: 4)
                VStack(alignment: .trailing, spacing: 1) {
                    if state.usingOverlayFallback {
                        Text("~Overlay")
                            .font(.system(size: 13, weight: .semibold, design: .monospaced))
                            .foregroundStyle(brandRed)
                        Text(L10n.t("Fallback", "fallback", lang: l))
                            .font(.system(size: 9.5, weight: .medium, design: .monospaced))
                            .foregroundStyle(Color.white.opacity(0.62))
                    } else {
                        Text("\(melPct)%")
                            .font(.system(size: 18, weight: .semibold, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(melPct <= 5 ? brandRed : warmSand)
                        Text(L10n.t("melanopisch", "melanopic", lang: l))
                            .font(.system(size: 9.5, weight: .medium, design: .monospaced))
                            .foregroundStyle(Color.white.opacity(0.62))
                    }
                }
            }
            .padding(12)
            .background(
                ZStack {
                    LinearGradient(colors: [smokedGlassHi, smokedGlass], startPoint: .top, endPoint: .bottom)
                    RadialGradient(
                        colors: [brandRed.opacity(state.filterLevel > 0.1 ? 0.34 : 0.08), .clear],
                        center: .bottomTrailing, startRadius: 4, endRadius: 150
                    )
                }
                .clipShape(RoundedRectangle(cornerRadius: 14))
                .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(Color.white.opacity(0.11), lineWidth: 1))
            )

            TimelineBar(settings: state.settings, lang: l)
                .opacity(state.effectiveMode == .auto ? 1 : 0.4)
                .help(state.effectiveMode == .auto
                      ? L10n.t("Heutiger Licht-Zeitplan", "Today's light schedule", lang: l)
                      : L10n.t("Zeitplan pausiert. Wähle Auto für den Tagesverlauf.", "Schedule inactive. Choose Auto to follow it.", lang: l))

            ModeSwitch(state: state)

            // Quick preset pills
            HStack(spacing: 6) {
                PresetPill(title: L10n.t("Tag", "Day", lang: l), active: state.mode == .manual && state.filterLevel < 0.05) {
                    state.applyPreset(.day)
                }
                PresetPill(title: "Amber", active: state.mode == .manual && abs(state.filterLevel - 0.5) < 0.06) {
                    state.applyPreset(.amber)
                }
                PresetPill(title: L10n.t("Nur Rot", "Red Only", lang: l), active: state.mode == .manual && state.filterLevel > 0.95) {
                    state.applyPreset(.redOnly)
                }
            }

            StrengthSlider(state: state)

            if state.filterLevel > 0.5 {
                HStack(spacing: 8) {
                    Image(systemName: "sun.min").foregroundStyle(.secondary)
                    Slider(value: Binding(get: { state.settings.redLevel },
                                          set: { state.settings.redLevel = $0 }), in: 0.3...1.0)
                    Image(systemName: "sun.max").foregroundStyle(.secondary)
                }
                .help(L10n.t("Helligkeit des roten Bildschirms", "Brightness of the red screen", lang: l))
            }

            if let warn = state.gammaWarning {
                Label(warn, systemImage: state.usingOverlayFallback ? "sparkles" : "exclamationmark.triangle.fill")
                    .font(.caption)
                    .foregroundStyle(state.usingOverlayFallback ? brandRed : .orange)
                    .fixedSize(horizontal: false, vertical: true)
            }

            Divider()

            VStack(spacing: 1) {
                MenuRow(
                    title: state.mode == .off || state.isPaused
                        ? L10n.t("Filter einschalten", "Turn Filter On", lang: l)
                        : L10n.t("Filter ausschalten", "Turn Filter Off", lang: l),
                    shortcut: "⌃⌥⌘R"
                ) {
                    state.toggleOffAuto()
                }
                if !state.isPaused && state.mode != .off {
                    MenuRow(
                        title: L10n.t("1 Stunde pausieren", "Pause for 1 Hour", lang: l),
                        shortcut: ""
                    ) { state.pauseOneHour() }
                    MenuRow(
                        title: L10n.t("Bis morgen pausieren", "Pause Until Morning", lang: l),
                        shortcut: ""
                    ) { state.pauseUntilMorning() }
                }
                MenuRow(title: L10n.t("Einstellungen…", "Settings…", lang: l), shortcut: "⌘,") { state.openSettings() }
                    .keyboardShortcut(",", modifiers: .command)
                MenuRow(title: L10n.t("NH Lichtschutz beenden", "Quit NH Lichtschutz", lang: l), shortcut: "⌘Q") { state.quit() }
                    .keyboardShortcut("q", modifiers: .command)
            }
            .padding(.horizontal, -6)

            Text("NH  ·  NICK HAASMANN")
                .font(.system(size: 9.5, weight: .semibold, design: .monospaced))
                .tracking(1.6)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity)
        }
        .padding(16)
        .frame(width: 332)
        .tint(brandRed)
    }
}

struct PhaseBadge: View {
    let symbol: String
    let active: Bool

    var body: some View {
        ZStack {
            Circle().fill(Color.white.opacity(0.08))
            Circle().strokeBorder(brandRed.opacity(active ? 0.65 : 0.2), lineWidth: 1)
            Image(systemName: symbol)
                .font(.system(size: 16, weight: .medium))
                .foregroundStyle(active ? brandRed : warmSand.opacity(0.65))
        }
        .accessibilityHidden(true)
    }
}

struct PresetPill: View {
    let title: String
    let active: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.caption.weight(active ? .semibold : .medium))
                .foregroundStyle(active ? warmSand : Color.secondary)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 5)
                .background(
                    Capsule()
                        .fill(active ? smokedGlassHi : Color.primary.opacity(0.05))
                        .overlay(Capsule().strokeBorder(active ? brandRed.opacity(0.6) : Color.primary.opacity(0.08), lineWidth: 1))
                )
        }
        .buttonStyle(.plain)
    }
}

/// Full-width Auto / Manual / Off switch in the NH smoked-glass style.
struct ModeSwitch: View {
    @ObservedObject var state: AppState

    var body: some View {
        HStack(spacing: 2) {
            ForEach([Mode.auto, .manual, .off], id: \.self) { m in
                let selected = state.mode == m
                Button {
                    state.pausedUntil = nil
                    state.mode = m
                } label: {
                    Text(L10n.modeTitle(m, lang: state.lang))
                        .font(.callout.weight(selected ? .semibold : .regular))
                        .foregroundStyle(selected ? warmSand : Color.primary)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(
                            RoundedRectangle(cornerRadius: 8)
                                .fill(selected ? smokedGlassHi : Color.clear)
                                .overlay(RoundedRectangle(cornerRadius: 8)
                                    .strokeBorder(brandRed.opacity(selected ? 0.6 : 0), lineWidth: 1))
                        )
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(3)
        .background(RoundedRectangle(cornerRadius: 11).fill(Color.primary.opacity(0.07)))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(L10n.t("Modus", "Mode", lang: state.lang))
    }
}

/// One continuous control from unfiltered through amber to red only. Dragging switches to Manual.
struct StrengthSlider: View {
    @ObservedObject var state: AppState

    var body: some View {
        let level = state.filterLevel
        let l = state.lang
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(L10n.t("Filterstärke", "Filter strength", lang: l))
                Spacer()
                Text("\(Int((level * 100).rounded()))%").monospacedDigit().foregroundStyle(.secondary)
            }
            .font(.callout)

            Slider(value: Binding(get: { state.filterLevel }, set: { state.setFilterLevel($0) }), in: 0...1) {
                Text(L10n.t("Filterstärke", "Filter strength", lang: l))
            }
            .labelsHidden()
            .frame(maxWidth: .infinity)

            LinearGradient(colors: stride(from: 0.0, through: 1.0, by: 0.1).map {
                let g = ColorGains.filter(level: $0)
                return Color(red: g.r, green: g.g, blue: g.b)
            }, startPoint: .leading, endPoint: .trailing)
                .frame(height: 4)
                .clipShape(Capsule())
                .overlay(Capsule().strokeBorder(Color.primary.opacity(0.15)))

            HStack {
                Text(L10n.t("Ungefiltert", "Unfiltered", lang: l))
                Spacer()
                Text("Amber")
                Spacer()
                Text(L10n.t("Nur Rot", "Red only", lang: l))
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .contain)
    }
}

struct MenuRow: View {
    let title: String
    let shortcut: String
    let action: () -> Void
    @State private var hovering = false

    var body: some View {
        Button(action: action) {
            HStack {
                Text(title)
                Spacer()
                if !shortcut.isEmpty {
                    Text(shortcut).foregroundStyle(.secondary).font(.callout)
                }
            }
            .padding(.horizontal, 6)
            .padding(.vertical, 5)
            .contentShape(Rectangle())
            .background(RoundedRectangle(cornerRadius: 6).fill(Color.primary.opacity(hovering ? 0.1 : 0)))
        }
        .buttonStyle(.plain)
        .onHover { hovering = $0 }
    }
}

struct TimelineBar: View {
    let settings: RedLightCore.Settings
    var lang: AppLanguage = .system
    private let samples = 144

    var body: some View {
        let cal = Calendar.current
        let start = cal.startOfDay(for: Date())
        let sun = Schedule.sun(for: Date(), settings: settings, calendar: cal)
        let colors: [Color] = (0..<samples).map { i in
            let t = start.addingTimeInterval((Double(i) + 0.5) * 86400 / Double(samples))
            let g = Schedule.evaluate(mode: .auto, now: t, settings: settings, calendar: cal).gains
            return Color(red: g.r, green: g.g, blue: g.b)
        }
        let nowFraction = min(max(Date().timeIntervalSince(start) / 86400, 0), 1)

        return VStack(spacing: 5) {
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    HStack(spacing: 0) {
                        ForEach(0..<samples, id: \.self) { i in colors[i] }
                    }
                    .clipShape(RoundedRectangle(cornerRadius: 6))
                    .overlay(RoundedRectangle(cornerRadius: 6).strokeBorder(Color.primary.opacity(0.15)))

                    Capsule()
                        .fill(Color.black)
                        .overlay(Capsule().strokeBorder(Color.white, lineWidth: 1.5))
                        .frame(width: 6, height: geo.size.height + 6)
                        .offset(x: geo.size.width * nowFraction - 3, y: 0)
                }
            }
            .frame(height: 18)

            HStack {
                Label(Fmt.time(sun.sunrise), systemImage: "sunrise")
                Spacer()
                Text(sun.isFallback
                     ? L10n.t("Kein Standort", "No location set", lang: lang)
                     : L10n.t("Heute", "Today", lang: lang))
                Spacer()
                Label(Fmt.time(sun.sunset), systemImage: "sunset")
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(L10n.t(
            "Heutiger Licht-Zeitplan. Sonnenaufgang \(Fmt.time(sun.sunrise)), Sonnenuntergang \(Fmt.time(sun.sunset)).",
            "Today's screen colour schedule. Sunrise \(Fmt.time(sun.sunrise)), sunset \(Fmt.time(sun.sunset)).",
            lang: lang
        ))
    }
}
