import SwiftUI
import UIKit

/// Plan B Editorial Poster (360 x 450 logical -> rendered at 3x = 1080 x 1350 PNG for X / Instagram).
struct SharePosterView: View {
    let mode: PracticeMode
    let packTitle: String
    let clearCount: Int
    let total: Int
    let rank: SessionRank
    let avgTightness: Int
    let tierLabel: String
    let clearUnit: String
    let rankPrefix: String
    let scoreLabel: String
    let meterLeft: String
    let meterRight: String
    let insight: String
    let footer: String
    let bestLabel: String
    let watchLabel: String
    let verdictLabels: [String]
    let takes: [TakeResult]
    let bestIdx: Int
    let watchIdx: Int
    let progressBadge: String?
    let refCompareText: String?
    var script: ChineseScript = .traditional

    var body: some View {
        let accent = EditorialTheme.accent(for: mode)
        let rankColor = EditorialTheme.rankColor(rank, mode: mode)

        VStack(alignment: .leading, spacing: 0) {
            // Top editorial rule & metadata
            HStack {
                Text(mode == .ja ? "日本語 発声記録" : "華語 發聲紀錄")
                    .font(.system(size: 11, weight: .semibold))
                    .tracking(0.8)
                    .foregroundStyle(EditorialTheme.ink)
                Spacer()
                Text(packTitle)
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(EditorialTheme.muted)
            }
            .padding(.bottom, 10)

            EditorialHairline(color: EditorialTheme.ink, height: 1)

            // Hero: Clear Count (4 / 5) + Framed Rank (S / A / B / C)
            VStack(alignment: .leading, spacing: 4) {
                Text(scoreLabel)
                    .font(.system(size: 10.5, weight: .medium))
                    .foregroundStyle(EditorialTheme.muted)
                    .padding(.top, 14)

                HStack(alignment: .center) {
                    HStack(alignment: .lastTextBaseline, spacing: 4) {
                        Text("\(clearCount)")
                            .font(EditorialTheme.serifFont(size: 62, weight: .bold))
                            .foregroundStyle(EditorialTheme.ink)
                        Text("/ \(total)")
                            .font(EditorialTheme.serifFont(size: 24, weight: .regular))
                            .foregroundStyle(EditorialTheme.muted)
                        Text(clearUnit)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(EditorialTheme.subtle)
                            .padding(.leading, 2)
                    }

                    Spacer()

                    VStack(alignment: .trailing, spacing: 4) {
                        HStack(spacing: 5) {
                            Text(rankPrefix)
                                .font(.system(size: 9.5, weight: .medium))
                                .foregroundStyle(EditorialTheme.muted)
                            Text(rank.rawValue)
                                .font(EditorialTheme.serifFont(size: 32, weight: .bold))
                                .foregroundStyle(rankColor)
                        }
                        .padding(.horizontal, 11)
                        .padding(.vertical, 3)
                        .background(
                            RoundedRectangle(cornerRadius: 8)
                                .fill(EditorialTheme.accentTint(for: mode))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 8)
                                .stroke(rankColor.opacity(0.45), lineWidth: 1)
                        )

                        Text(tierLabel)
                            .font(.system(size: 10.5, weight: .semibold))
                            .foregroundStyle(rankColor)
                            .lineLimit(1)
                    }
                }

                if let badge = progressBadge ?? refCompareText {
                    Text(badge)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(accent)
                        .padding(.top, 2)
                }
            }

            // Hairline spectrum meter
            EditorialMeterView(
                tightnessPos: avgTightness,
                mode: mode,
                leftLabel: meterLeft,
                rightLabel: meterRight
            )
            .padding(.top, 12)
            .padding(.bottom, 12)

            EditorialHairline()

            // 5-phrase verdict table (zero %)
            VStack(spacing: 0) {
                ForEach(Array(takes.enumerated()), id: \.element.id) { idx, take in
                    let vLabel = idx < verdictLabels.count ? verdictLabels[idx] : ""
                    let vColor = EditorialTheme.verdictColor(take.verdict, mode: mode)

                    HStack(alignment: .center, spacing: 6) {
                        Text(take.phrase.displayText(script: script))
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(EditorialTheme.ink)
                            .lineLimit(1)

                        if idx == bestIdx && take.verdict == .clear {
                            Text(bestLabel)
                                .font(.system(size: 8.5, weight: .semibold))
                                .foregroundStyle(accent)
                        } else if idx == watchIdx && take.verdict != .clear {
                            Text(watchLabel)
                                .font(.system(size: 8.5, weight: .semibold))
                                .foregroundStyle(EditorialTheme.muted)
                        }

                        Spacer()

                        Text(vLabel)
                            .font(EditorialTheme.serifFont(size: 12.5, weight: .bold))
                            .foregroundStyle(vColor)
                    }
                    .padding(.vertical, 7)

                    if idx < takes.count - 1 {
                        EditorialHairline()
                    }
                }
            }

            // Representative compact onset curve
            if let bestTake = takes[safe: bestIdx] ?? takes.first {
                OnsetWaveformView(
                    zoom: bestTake.analysis.zoom,
                    strokeColor: EditorialTheme.verdictColor(bestTake.verdict, mode: mode),
                    compact: true
                )
                .frame(height: 50)
                .overlay(
                    Rectangle().stroke(EditorialTheme.hairline, lineWidth: 0.75)
                )
                .padding(.top, 10)
            }

            // Actionable physical insight + Footer with guaranteed spacing
            Text(insight)
                .font(.system(size: 10.5, weight: .regular))
                .foregroundStyle(EditorialTheme.subtle)
                .lineLimit(2)
                .lineSpacing(2)
                .padding(.top, 10)

            Spacer(minLength: 8)

            EditorialHairline()
            HStack {
                Text(footer)
                    .font(.system(size: 9.5, weight: .medium))
                    .foregroundStyle(EditorialTheme.muted)
                Spacer()
                Text(formattedDate)
                    .font(EditorialTheme.serifFont(size: 9.5, weight: .medium))
                    .foregroundStyle(EditorialTheme.muted)
            }
            .padding(.top, 8)
        }
        .padding(.horizontal, 24)
        .padding(.vertical, 20)
        .frame(width: 360, height: 450)
        .background(EditorialTheme.paper)
    }

    private var formattedDate: String {
        let df = DateFormatter()
        df.dateFormat = "yyyy.MM.dd"
        return df.string(from: Date())
    }

    @MainActor
    func renderUIImage() -> UIImage? {
        let renderer = ImageRenderer(content: self)
        renderer.scale = 3.0
        return renderer.uiImage
    }
}

private extension Array {
    subscript(safe index: Int) -> Element? {
        indices.contains(index) ? self[index] : nil
    }
}
