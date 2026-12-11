import Foundation
import RedLightCore

/// Lightweight bilingual (DE/EN) string helper for NH Lichtschutz.
enum L10n {
    static func isGerman(_ pref: AppLanguage) -> Bool {
        switch pref {
        case .de: return true
        case .en: return false
        case .system:
            return Locale.preferredLanguages.first?.lowercased().hasPrefix("de") ?? false
        }
    }

    static func t(_ de: String, _ en: String, lang: AppLanguage) -> String {
        isGerman(lang) ? de : en
    }

    static func phaseTitle(_ phase: Phase, lang: AppLanguage) -> String {
        switch phase {
        case .morning: return t("Morgen", "Morning", lang: lang)
        case .day:     return t("Tag", "Day", lang: lang)
        case .evening: return t("Abend-Amber", "Evening Amber", lang: lang)
        case .night:   return t("Nacht-Rot", "Night Red", lang: lang)
        case .off:     return t("Aus", "Off", lang: lang)
        }
    }

    static func modeTitle(_ mode: Mode, lang: AppLanguage) -> String {
        switch mode {
        case .auto:   return t("Auto", "Auto", lang: lang)
        case .manual: return t("Manuell", "Manual", lang: lang)
        case .off:    return t("Aus", "Off", lang: lang)
        }
    }
}
