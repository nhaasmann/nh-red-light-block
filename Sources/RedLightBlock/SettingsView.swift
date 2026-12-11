import AppKit
import RedLightCore
import SwiftUI

/// The Settings window for NH Lichtschutz.
@MainActor
final class SettingsWindow {
    static let shared = SettingsWindow()
    private var window: NSWindow?

    func show(state: AppState) {
        if window == nil {
            let w = NSWindow(contentViewController: NSHostingController(rootView: SettingsView(state: state)))
            w.title = "NH Lichtschutz"
            w.styleMask = [.titled, .closable, .miniaturizable, .fullSizeContentView]
            w.isReleasedWhenClosed = false
            w.center()
            window = w
        }
        NSApp.activate(ignoringOtherApps: true)
        window?.makeKeyAndOrderFront(nil)
    }
}

private enum SettingsTab: String, CaseIterable {
    case overview, schedule, displays
}

struct SettingsView: View {
    @ObservedObject var state: AppState
    @State private var tab: SettingsTab = .overview
    @State private var latText = ""
    @State private var lonText = ""
    var height: CGFloat = 620

    private var version: String {
        Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "2.0.0"
    }

    var body: some View {
        let l = state.lang
        VStack(spacing: 0) {
            // NH Portal branded header bar
            HStack(spacing: 14) {
                Image(nsImage: NSApp.applicationIconImage)
                    .resizable()
                    .frame(width: 52, height: 52)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                VStack(alignment: .leading, spacing: 2) {
                    Text("NH Lichtschutz").font(.title2.weight(.semibold))
                    Text("NH · NICK HAASMANN")
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .tracking(1.6)
                        .foregroundStyle(brandRed)
                    Text("\(L10n.phaseTitle(state.result.phase, lang: l)) · \(state.phaseSubtitle)")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Picker("", selection: $tab) {
                    Text(L10n.t("Spektrum", "Spectrum", lang: l)).tag(SettingsTab.overview)
                    Text(L10n.t("Zeitplan", "Schedule", lang: l)).tag(SettingsTab.schedule)
                    Text(L10n.t("Displays", "Displays", lang: l)).tag(SettingsTab.displays)
                }
                .pickerStyle(.segmented)
                .labelsHidden()
                .frame(width: 225)
            }
            .padding(.horizontal, 20)
            .padding(.top, 16)
            .padding(.bottom, 12)

            Divider()

            Form {
                switch tab {
                case .overview:
                    Section {
                        TimelineBar(settings: state.settings, lang: l)
                            .opacity(state.effectiveMode == .auto ? 1 : 0.4)
                            .padding(.vertical, 4)
                        StrengthSlider(state: state)
                    } header: {
                        Text(L10n.t("Tagesverlauf & Filter", "Daily Schedule & Filter", lang: l))
                    }

                    Section(L10n.t("Lichtspektrum aktuell", "Light spectrum right now", lang: l)) {
                        SpectrumView(state: state)
                    }

                case .schedule:
                    Section(L10n.t("Zeiten & Modus", "Times & Mode", lang: l)) {
                        DatePicker(L10n.t("Aufwachen", "Wake up", lang: l),
                                   selection: state.timeBinding(\.wakeMinutes), displayedComponents: .hourAndMinute)
                        DatePicker(L10n.t("Schlafenszeit", "Bedtime", lang: l),
                                   selection: state.timeBinding(\.bedtimeMinutes), displayedComponents: .hourAndMinute)
                        LabeledContent(L10n.t("Nur Rot startet", "Red-only starts", lang: l),
                                       value: Fmt.minutes(state.settings.bedtimeMinutes - 120))
                        Picker(L10n.t("Modus", "Mode", lang: l), selection: Binding(get: { state.mode },
                                                                                    set: { state.pausedUntil = nil; state.mode = $0 })) {
                            Text(L10n.t("Automatisch", "Automatic", lang: l)).tag(Mode.auto)
                            Text(L10n.t("Manuell", "Manual", lang: l)).tag(Mode.manual)
                            Text(L10n.t("Aus", "Off", lang: l)).tag(Mode.off)
                        }
                    }

                    Section {
                        LabeledContent(L10n.t("Rot-Helligkeit", "Red brightness", lang: l)) {
                            HStack(spacing: 8) {
                                Image(systemName: "sun.min").foregroundStyle(.secondary)
                                Slider(value: Binding(get: { state.settings.redLevel },
                                                      set: { state.settings.redLevel = $0 }), in: 0.3...1.0)
                                    .frame(width: 180)
                                Image(systemName: "sun.max").foregroundStyle(.secondary)
                                Text("\(Int((state.settings.redLevel * 100).rounded()))%")
                                    .monospacedDigit()
                                    .frame(width: 40, alignment: .trailing)
                            }
                        }
                        Toggle(L10n.t("Kühler Ton nach dem Aufwachen", "Cool tint after waking", lang: l),
                               isOn: Binding(get: { state.settings.morningBoost },
                                             set: { state.settings.morningBoost = $0 }))
                    } header: {
                        Text(L10n.t("Nacht & Morgen", "Night & Morning", lang: l))
                    }

                    Section {
                        LabeledContent(L10n.t("Koordinaten", "Coordinates", lang: l)) {
                            if let la = state.settings.latitude, let lo = state.settings.longitude {
                                Text(String(format: "%.3f, %.3f", la, lo)).monospacedDigit()
                            } else {
                                Text(L10n.t("Nicht gesetzt", "Not set", lang: l)).foregroundStyle(.secondary)
                            }
                        }
                        HStack {
                            Button(L10n.t("Standort übernehmen", "Use My Location", lang: l)) { state.useMyLocation() }
                            Spacer()
                            TextField("Lat", text: $latText).frame(width: 85)
                            TextField("Lon", text: $lonText).frame(width: 85)
                            Button(L10n.t("Setzen", "Set", lang: l)) { state.setManualLocation(lat: latText, lon: lonText) }
                        }
                        .textFieldStyle(.roundedBorder)
                        .labelsHidden()
                        if let msg = state.locationMessage {
                            Text(msg).font(.callout).foregroundStyle(.orange)
                        }
                    } header: {
                        Text(L10n.t("Standort (Sonnenuntergang)", "Location (Sunset)", lang: l))
                    } footer: {
                        Text(L10n.t(
                            "Wird nur lokal auf deinem Mac für den Sonnenuntergang berechnet. Ohne Standort gilt 19:00 Uhr.",
                            "Used only on this Mac to work out today's sunset. Without a location, sunset is assumed at 19:00.",
                            lang: l
                        ))
                    }

                case .displays:
                    Section {
                        if state.connectedDisplays.isEmpty {
                            Text(L10n.t("Kein Display erkannt.", "No displays detected.", lang: l))
                                .foregroundStyle(.secondary)
                        } else {
                            ForEach(state.connectedDisplays) { d in
                                let excluded = state.settings.excludedDisplayIDs.contains(d.id)
                                Toggle(isOn: Binding(
                                    get: { !excluded },
                                    set: { _ in state.toggleDisplayExcluded(d.id) }
                                )) {
                                    HStack {
                                        Text(d.name)
                                        if d.isMain {
                                            Text(L10n.t("Hauptbildschirm", "Main", lang: l))
                                                .font(.caption)
                                                .foregroundStyle(.secondary)
                                        }
                                    }
                                }
                            }
                        }
                        Toggle(
                            L10n.t("Overlay-Fallback bei HDR/Gamma-Blockade", "Overlay fallback if macOS blocks gamma", lang: l),
                            isOn: Binding(get: { state.settings.overlayFallbackEnabled },
                                          set: { state.settings.overlayFallbackEnabled = $0 })
                        )
                    } header: {
                        Text(L10n.t("Bildschirme", "Displays", lang: l))
                    } footer: {
                        Text(L10n.t(
                            "Schalte einzelne Referenzmonitore aus, damit sie farbecht bleiben. Der Overlay-Fallback hilft auf macOS-HDR-Setups.",
                            "Disable filtering on colour-critical reference monitors. Overlay fallback helps on macOS HDR setups.",
                            lang: l
                        ))
                    }

                    Section(L10n.t("Allgemein", "General", lang: l)) {
                        Toggle(L10n.t("Bei Anmeldung starten", "Open at login", lang: l),
                               isOn: Binding(get: { state.launchAtLogin },
                                             set: { state.setLaunchAtLogin($0) }))
                        if let msg = state.launchMessage {
                            Text(msg).font(.callout).foregroundStyle(.orange)
                        }
                        Picker(L10n.t("Sprache", "Language", lang: l),
                               selection: Binding(get: { state.settings.language },
                                                  set: { state.settings.language = $0 })) {
                            Text("System").tag(AppLanguage.system)
                            Text("Deutsch").tag(AppLanguage.de)
                            Text("English").tag(AppLanguage.en)
                        }
                        LabeledContent(L10n.t("Filter ein/aus", "Toggle filter", lang: l), value: "⌃⌥⌘R")
                        if let warn = state.gammaWarning {
                            Label(warn, systemImage: state.usingOverlayFallback ? "sparkles" : "exclamationmark.triangle.fill")
                                .foregroundStyle(state.usingOverlayFallback ? brandRed : .orange)
                        }
                        LabeledContent("Version", value: version)
                    }
                }
            }
            .formStyle(.grouped)
        }
        .tint(brandRed)
        .frame(width: 560, height: height)
        .onAppear(perform: syncFields)
        .onChange(of: state.settings.latitude) { _, _ in syncFields() }
        .onChange(of: state.settings.longitude) { _, _ in syncFields() }
    }

    private func syncFields() {
        latText = state.settings.latitude.map { String($0) } ?? ""
        lonText = state.settings.longitude.map { String($0) } ?? ""
    }
}
