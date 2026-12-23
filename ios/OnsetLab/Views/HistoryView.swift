import SwiftUI

struct HistoryView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        let s = store.s
        let modeHistory = store.history.filter { $0.mode == store.mode }
        let groupStats = store.groupAverages(for: store.mode)
        let accent = EditorialTheme.accent(for: store.mode)
        let packs = PhraseCatalog.packs(for: store.mode)

        VStack(spacing: 0) {
            HStack {
                Text(s.historyTitle)
                    .font(EditorialTheme.serifFont(size: 22, weight: .bold))
                    .foregroundStyle(EditorialTheme.ink)
                Spacer()
                if !store.history.isEmpty {
                    Button(s.historyClear) {
                        store.clearHistory()
                    }
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(EditorialTheme.muted)
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 14)
            .padding(.bottom, 10)

            EditorialHairline()

            if modeHistory.isEmpty {
                VStack(spacing: 12) {
                    Spacer()
                    Text(s.historyEmpty)
                        .font(.system(size: 13.5))
                        .foregroundStyle(EditorialTheme.muted)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 36)
                    Spacer()
                }
            } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 22) {
                        // Summary figures (Count + Average Clear Count, NO %)
                        let avgCleared = Double(modeHistory.reduce(0) { $0 + $1.clearCount }) / Double(modeHistory.count)
                        HStack(spacing: 28) {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(s.historySessions)
                                    .font(.system(size: 11))
                                    .foregroundStyle(EditorialTheme.muted)
                                Text("\(modeHistory.count)")
                                    .font(EditorialTheme.serifFont(size: 32, weight: .bold))
                                    .foregroundStyle(EditorialTheme.ink)
                            }
                            VStack(alignment: .leading, spacing: 2) {
                                Text(s.historyAvg)
                                    .font(.system(size: 11))
                                    .foregroundStyle(EditorialTheme.muted)
                                HStack(alignment: .lastTextBaseline, spacing: 3) {
                                    Text(String(format: "%.1f", avgCleared))
                                        .font(EditorialTheme.serifFont(size: 32, weight: .bold))
                                        .foregroundStyle(accent)
                                    Text("/ 5")
                                        .font(EditorialTheme.serifFont(size: 16, weight: .regular))
                                        .foregroundStyle(EditorialTheme.muted)
                                }
                            }
                            Spacer()
                        }

                        // Pack Best Grid (4 packs)
                        VStack(alignment: .leading, spacing: 10) {
                            Text(s.historyPackBests)
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(EditorialTheme.muted)

                            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 8) {
                                ForEach(packs) { pack in
                                    let best = store.packBestClearCount(packId: pack.id, mode: store.mode)
                                    HStack {
                                        Text(pack.title(for: store.lang))
                                            .font(.system(size: 13, weight: .semibold))
                                            .foregroundStyle(EditorialTheme.ink)
                                        Spacer()
                                        if let best {
                                            HStack(alignment: .lastTextBaseline, spacing: 2) {
                                                Text("\(best)")
                                                    .font(EditorialTheme.serifFont(size: 20, weight: .bold))
                                                    .foregroundStyle(best >= 4 ? accent : EditorialTheme.ink)
                                                Text("/ 5")
                                                    .font(EditorialTheme.serifFont(size: 12, weight: .regular))
                                                    .foregroundStyle(EditorialTheme.muted)
                                            }
                                        } else {
                                            Text("—")
                                                .font(EditorialTheme.serifFont(size: 16, weight: .regular))
                                                .foregroundStyle(EditorialTheme.muted)
                                        }
                                    }
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 10)
                                    .background(RoundedRectangle(cornerRadius: 10).fill(EditorialTheme.card))
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(EditorialTheme.hairline, lineWidth: 1))
                                }
                            }
                        }

                        // Per-group breakdown (cleared / total)
                        if !groupStats.isEmpty {
                            VStack(alignment: .leading, spacing: 10) {
                                Text(s.historyGroups)
                                    .font(.system(size: 12, weight: .semibold))
                                    .foregroundStyle(EditorialTheme.muted)

                                ForEach(groupStats, id: \.group) { stat in
                                    let ratio = stat.count > 0 ? CGFloat(stat.cleared) / CGFloat(stat.count) : 0
                                    HStack(spacing: 10) {
                                        Text(s.groupName(stat.group))
                                            .font(.system(size: 12.5, weight: .medium))
                                            .foregroundStyle(EditorialTheme.ink)
                                            .frame(width: 82, alignment: .leading)

                                        GeometryReader { geo in
                                            ZStack(alignment: .leading) {
                                                Rectangle().fill(EditorialTheme.track).frame(height: 3)
                                                Rectangle()
                                                    .fill(ratio >= 0.6 ? accent : (ratio >= 0.4 ? EditorialTheme.subtle : EditorialTheme.otherAccent(for: store.mode)))
                                                    .frame(width: max(4, geo.size.width * ratio), height: 3)
                                            }
                                            .frame(maxHeight: .infinity)
                                        }
                                        .frame(height: 16)

                                        Text("\(stat.cleared) / \(stat.count)")
                                            .font(EditorialTheme.serifFont(size: 13.5, weight: .bold))
                                            .foregroundStyle(EditorialTheme.ink)
                                            .frame(width: 48, alignment: .trailing)
                                    }
                                }
                            }
                            EditorialHairline()
                        }

                        // Chronological list (Rank + Clear Count)
                        VStack(spacing: 0) {
                            ForEach(modeHistory) { record in
                                let rank = record.rank
                                let rankColor = EditorialTheme.rankColor(rank, mode: record.mode)

                                HStack(spacing: 12) {
                                    Text(rank.rawValue)
                                        .font(EditorialTheme.serifFont(size: 20, weight: .bold))
                                        .foregroundStyle(rankColor)
                                        .frame(width: 34, height: 34)
                                        .background(RoundedRectangle(cornerRadius: 8).fill(EditorialTheme.accentTint(for: record.mode)))

                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(record.packTitle)
                                            .font(.system(size: 14, weight: .semibold))
                                            .foregroundStyle(EditorialTheme.ink)
                                        Text(formatDate(record.date))
                                            .font(EditorialTheme.serifFont(size: 11, weight: .regular))
                                            .foregroundStyle(EditorialTheme.muted)
                                    }
                                    Spacer()
                                    HStack(alignment: .lastTextBaseline, spacing: 2) {
                                        Text("\(record.clearCount)")
                                            .font(EditorialTheme.serifFont(size: 20, weight: .bold))
                                            .foregroundStyle(rankColor)
                                        Text("/ \(max(1, record.items.count))")
                                            .font(EditorialTheme.serifFont(size: 12, weight: .regular))
                                            .foregroundStyle(EditorialTheme.muted)
                                    }
                                }
                                .padding(.vertical, 11)
                                EditorialHairline()
                            }
                        }
                    }
                    .padding(20)
                }
            }
        }
        .background(EditorialTheme.paper)
    }

    private func formatDate(_ date: Date) -> String {
        let df = DateFormatter()
        df.dateFormat = "yyyy.MM.dd HH:mm"
        return df.string(from: date)
    }
}
