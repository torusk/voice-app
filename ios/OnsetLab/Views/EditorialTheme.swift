import SwiftUI

enum EditorialTheme {
    // Strictly flat, warm editorial palette: neutral paper + ONLY sky blue (JP) & coral-orange (ZH)
    static let paper = Color(red: 0xFA / 255.0, green: 0xF8 / 255.0, blue: 0xF4 / 255.0)
    static let card = Color.white
    static let softSurface = Color(red: 0xF3 / 255.0, green: 0xEF / 255.0, blue: 0xE8 / 255.0)
    static let ink = Color(red: 0x2E / 255.0, green: 0x2B / 255.0, blue: 0x27 / 255.0)
    static let subtle = Color(red: 0x68 / 255.0, green: 0x63 / 255.0, blue: 0x5B / 255.0)
    static let muted = Color(red: 0x96 / 255.0, green: 0x90 / 255.0, blue: 0x86 / 255.0)
    static let hairline = Color(red: 0xE7 / 255.0, green: 0xE2 / 255.0, blue: 0xD8 / 255.0)
    static let track = Color(red: 0xDF / 255.0, green: 0xD9 / 255.0, blue: 0xCE / 255.0)

    static let skyBlue = Color(red: 0x2F / 255.0, green: 0xA3 / 255.0, blue: 0xDD / 255.0)
    static let skyTint = Color(red: 0xEA / 255.0, green: 0xF6 / 255.0, blue: 0xFC / 255.0)
    static let brightCoral = Color(red: 0xEE / 255.0, green: 0x78 / 255.0, blue: 0x67 / 255.0)
    static let coralTint = Color(red: 0xFD / 255.0, green: 0xF0 / 255.0, blue: 0xED / 255.0)

    static func accent(for mode: PracticeMode) -> Color {
        mode == .ja ? skyBlue : brightCoral
    }

    static func accentTint(for mode: PracticeMode) -> Color {
        mode == .ja ? skyTint : coralTint
    }

    static func otherAccent(for mode: PracticeMode) -> Color {
        mode == .ja ? brightCoral : skyBlue
    }

    static func scoreColor(nativeScore: Int, mode: PracticeMode) -> Color {
        verdictColor(PhraseVerdict.from(nativeScore: nativeScore), mode: mode)
    }

    static func verdictColor(_ verdict: PhraseVerdict, mode: PracticeMode) -> Color {
        switch verdict {
        case .clear: return accent(for: mode)
        case .close: return subtle
        case .habit: return otherAccent(for: mode)
        }
    }

    static func rankColor(_ rank: SessionRank, mode: PracticeMode) -> Color {
        switch rank {
        case .S, .A: return accent(for: mode)
        case .B: return subtle
        case .C: return otherAccent(for: mode)
        }
    }

    static func serifFont(size: CGFloat, weight: Font.Weight = .bold) -> Font {
        let name = (weight == .bold || weight == .semibold || weight == .heavy || weight == .black)
            ? "HiraMinProN-W6"
            : "HiraMinProN-W3"
        return .custom(name, size: size)
    }
}

struct EditorialHairline: View {
    var color: Color = EditorialTheme.hairline
    var height: CGFloat = 1

    var body: some View {
        Rectangle()
            .fill(color)
            .frame(height: height)
    }
}

struct EditorialMeterView: View {
    let tightnessPos: Int // 0 (Japanese) .. 100 (Chinese)
    let mode: PracticeMode
    let leftLabel: String
    let rightLabel: String
    var refTightnessPos: Int?

    var body: some View {
        VStack(spacing: 6) {
            HStack {
                Text(leftLabel)
                Spacer()
                Text(rightLabel)
            }
            .font(.system(size: 11, weight: .medium))
            .foregroundStyle(EditorialTheme.muted)

            GeometryReader { geo in
                let w = geo.size.width
                let clamped = CGFloat(max(4, min(96, tightnessPos))) / 100.0
                let zoneW = w * 0.45
                let zoneX = mode == .ja ? 0 : w - zoneW

                ZStack(alignment: .leading) {
                    Rectangle()
                        .fill(EditorialTheme.track)
                        .frame(height: 2)

                    Rectangle()
                        .fill(EditorialTheme.accent(for: mode).opacity(0.65))
                        .frame(width: zoneW, height: 3)
                        .offset(x: zoneX)

                    if let refPos = refTightnessPos {
                        let refFrac = CGFloat(max(4, min(96, refPos))) / 100.0
                        Rectangle()
                            .fill(EditorialTheme.ink)
                            .frame(width: 1.5, height: 12)
                            .offset(x: refFrac * w - 0.75)
                    }

                    Rectangle()
                        .fill(EditorialTheme.accent(for: mode))
                        .frame(width: 10, height: 10)
                        .rotationEffect(.degrees(45))
                        .offset(x: clamped * w - 5)
                }
                .frame(height: 14)
            }
            .frame(height: 14)
        }
    }
}

struct EqualizerBarsView: View {
    let level: Float
    let color: Color
    let active: Bool

    private let weights: [CGFloat] = [0.42, 0.74, 1.0, 0.74, 0.42]

    var body: some View {
        TimelineView(.animation(minimumInterval: 0.08, paused: !active)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            HStack(spacing: 4) {
                ForEach(0..<weights.count, id: \.self) { i in
                    let base = active ? max(0.24, min(1.0, CGFloat(level) * 9.0)) : 0.16
                    let wave = active ? 0.8 + 0.2 * sin(t * 14.0 + Double(i) * 1.3) : 1.0
                    let h = max(4, 4 + 16 * weights[i] * base * wave)
                    Capsule()
                        .fill(active ? color : EditorialTheme.muted.opacity(0.45))
                        .frame(width: 3, height: h)
                }
            }
            .frame(height: 20)
        }
    }
}
