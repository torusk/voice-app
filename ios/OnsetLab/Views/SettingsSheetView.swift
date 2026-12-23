import SwiftUI

struct SettingsSheetView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        let s = store.s
        let accent = EditorialTheme.accent(for: store.mode)

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    // UI Language (日本語 / 繁體中文)
                    VStack(alignment: .leading, spacing: 10) {
                        Text(s.uiLangLabel)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(EditorialTheme.muted)
                        Picker(
                            s.uiLangLabel,
                            selection: Binding(
                                get: { store.lang },
                                set: { store.setUILanguage($0) }
                            )
                        ) {
                            Text("日本語").tag(UILanguage.ja)
                            Text("繁體中文").tag(UILanguage.zhTW)
                        }
                        .pickerStyle(.segmented)
                    }

                    EditorialHairline()

                    // Chinese Script (Traditional / Simplified)
                    VStack(alignment: .leading, spacing: 10) {
                        Text(s.scriptLabel)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(EditorialTheme.muted)
                        Picker(
                            s.scriptLabel,
                            selection: Binding(
                                get: { store.chineseScript },
                                set: { store.setChineseScript($0) }
                            )
                        ) {
                            Text(s.scriptTraditional).tag(ChineseScript.traditional)
                            Text(s.scriptSimplified).tag(ChineseScript.simplified)
                        }
                        .pickerStyle(.segmented)
                    }

                    // Reading style (Zhuyin / Pinyin / Both) — shown for Traditional Chinese
                    if store.chineseScript == .traditional {
                        VStack(alignment: .leading, spacing: 10) {
                            Text(s.readingStyleLabel)
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(EditorialTheme.muted)
                            Picker(s.readingStyleLabel, selection: Bindable(store).readingStyle) {
                                Text(s.readingZhuyin).tag(ReadingStyle.zhuyin)
                                Text(s.readingPinyin).tag(ReadingStyle.pinyin)
                                Text(s.readingBoth).tag(ReadingStyle.both)
                            }
                            .pickerStyle(.segmented)
                        }
                    }

                    EditorialHairline()

                    // Calibration slider
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(s.calibrationLabel)
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(EditorialTheme.muted)
                            Spacer()
                            Text(store.calibrationOffset > 0 ? "+\(store.calibrationOffset)" : "\(store.calibrationOffset)")
                                .font(EditorialTheme.serifFont(size: 16, weight: .bold))
                                .foregroundStyle(EditorialTheme.ink)
                        }
                        Slider(
                            value: Binding(
                                get: { Double(store.calibrationOffset) },
                                set: { store.calibrationOffset = Int($0.rounded()) }
                            ),
                            in: -20...20,
                            step: 1
                        )
                        .tint(accent)
                    }

                    EditorialHairline()

                    // Latest raw acoustic metrics
                    if let target = currentMetricTake() {
                        let m = target.analysis.metrics
                        VStack(alignment: .leading, spacing: 10) {
                            Text(target.phrase.displayText(script: store.chineseScript))
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(EditorialTheme.muted)

                            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                                metricCell(s.metricOnset, "\(m.onsetScore)")
                                metricCell(s.metricPhrase, "\(m.phraseScore)")
                                metricCell(s.metricRise, String(format: "%.1f ms", m.riseTimeMs))
                                metricCell(s.metricVot, String(format: "%.1f ms", m.aspirationMs))
                                metricCell(s.metricSlope, String(format: "%.3f", m.maxAttackSlope))
                                metricCell(s.metricEdge, String(format: "%.3f", m.onsetEdgeRatio))
                            }
                        }
                        EditorialHairline()
                    }

                    // Demo previews
                    VStack(alignment: .leading, spacing: 10) {
                        Text(s.demoHeading)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(EditorialTheme.muted)
                        HStack(spacing: 10) {
                            Button {
                                store.runDemoSet(targetMode: .ja)
                                dismiss()
                            } label: {
                                Text(s.demoJa)
                                    .font(.system(size: 13, weight: .semibold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 11)
                                    .foregroundStyle(EditorialTheme.skyBlue)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(EditorialTheme.skyBlue, lineWidth: 1))
                            }

                            Button {
                                store.runDemoSet(targetMode: .zh)
                                dismiss()
                            } label: {
                                Text(s.demoZh)
                                    .font(.system(size: 13, weight: .semibold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 11)
                                    .foregroundStyle(EditorialTheme.brightCoral)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(EditorialTheme.brightCoral, lineWidth: 1))
                            }
                        }
                    }
                }
                .padding(20)
            }
            .background(EditorialTheme.paper)
            .navigationTitle(s.settingsTitle)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(s.close) { dismiss() }
                        .foregroundStyle(EditorialTheme.ink)
                }
            }
        }
    }

    private func currentMetricTake() -> TakeResult? {
        if let idx = store.expandedIndex, store.takes.indices.contains(idx) {
            return store.takes[idx]
        }
        return store.takes.last ?? store.practiceTake
    }

    private func metricCell(_ title: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.system(size: 11))
                .foregroundStyle(EditorialTheme.muted)
            Text(value)
                .font(EditorialTheme.serifFont(size: 18, weight: .bold))
                .foregroundStyle(EditorialTheme.ink)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.vertical, 6)
        .overlay(alignment: .bottom) { EditorialHairline() }
    }
}
