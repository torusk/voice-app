import SwiftUI

struct PracticeView: View {
    @Environment(AppStore.self) private var store
    @State private var subTab: Int = 0
    @State private var selectedPackId: String = PhraseCatalog.jaPacks[0].id
    @State private var newText: String = ""
    @State private var newZhuyin: String = ""
    @State private var newPinyin: String = ""
    @State private var newOnset: OnsetType = .plosive

    var body: some View {
        let s = store.s
        let accent = EditorialTheme.accent(for: store.mode)

        VStack(spacing: 0) {
            // Mode bar (matching DiagnosisView)
            HStack(spacing: 18) {
                modeButton(.ja, title: s.modeJa, accent: EditorialTheme.skyBlue)
                modeButton(.zh, title: s.modeZh, accent: EditorialTheme.brightCoral)
                Spacer()
            }
            .padding(.horizontal, 20)
            .padding(.top, 10)
            .padding(.bottom, 8)

            // Sub-tabs: フレーズ / マイ / 注音
            HStack(spacing: 18) {
                subTabButton(0, title: s.practiceSubCatalog, accent: accent)
                subTabButton(1, title: s.practiceSubCustom, accent: accent)
                subTabButton(2, title: s.practiceSubNotes, accent: accent)
                Spacer()
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 8)

            EditorialHairline()

            switch subTab {
            case 0:
                catalogPracticeContent(s: s, accent: accent)
            case 1:
                customPracticeContent(s: s, accent: accent)
            default:
                zhuyinNotesContent(s: s, accent: accent)
            }
        }
        .background(EditorialTheme.paper)
        .onChange(of: store.mode) { _, newMode in
            selectedPackId = PhraseCatalog.packs(for: newMode)[0].id
        }
    }

    private func modeButton(_ mode: PracticeMode, title: String, accent: Color) -> some View {
        let isActive = store.mode == mode
        return Button {
            store.switchMode(mode)
        } label: {
            VStack(spacing: 4) {
                Text(title)
                    .font(.system(size: 14, weight: isActive ? .bold : .medium))
                    .foregroundStyle(isActive ? EditorialTheme.ink : EditorialTheme.muted)
                Rectangle()
                    .fill(isActive ? accent : Color.clear)
                    .frame(height: 2)
            }
            .fixedSize()
        }
    }

    private func subTabButton(_ idx: Int, title: String, accent: Color) -> some View {
        let active = subTab == idx
        return Button {
            subTab = idx
        } label: {
            Text(title)
                .font(.system(size: 12.5, weight: active ? .bold : .medium))
                .foregroundStyle(active ? accent : EditorialTheme.subtle)
                .padding(.horizontal, 12)
                .padding(.vertical, 5)
                .background(
                    Capsule().fill(active ? EditorialTheme.accentTint(for: store.mode) : EditorialTheme.softSurface.opacity(0.75))
                )
        }
    }

    // MARK: - Sub-tab 0: 20-Phrase Catalog Drill (with Reference Audio + Live Measure)

    private func catalogPracticeContent(s: LocalizedStrings, accent: Color) -> some View {
        let packs = PhraseCatalog.packs(for: store.mode)
        let activePack = packs.first(where: { $0.id == selectedPackId }) ?? packs[0]
        let effReading = store.effectiveReadingStyle(for: store.mode)

        return ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                // Pack selector pills
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(packs) { pack in
                            let active = pack.id == activePack.id
                            Button {
                                selectedPackId = pack.id
                            } label: {
                                Text(pack.title(for: store.lang))
                                    .font(.system(size: 12.5, weight: active ? .bold : .medium))
                                    .foregroundStyle(active ? EditorialTheme.ink : EditorialTheme.muted)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 6)
                                    .background(Capsule().fill(active ? EditorialTheme.card : Color.clear))
                                    .overlay(Capsule().stroke(active ? EditorialTheme.hairline : Color.clear, lineWidth: 1))
                            }
                        }
                    }
                }

                // Latest single-phrase practice comparison card
                if let take = store.practiceTake {
                    practiceResultCard(take: take, s: s)
                }

                // Phrases in selected pack
                VStack(spacing: 0) {
                    ForEach(activePack.phrases) { item in
                        let isActive = store.practiceActivePhraseId == item.id && store.practiceMicState != .idle
                        let reading = item.reading(for: effReading)

                        VStack(alignment: .leading, spacing: 8) {
                            HStack(alignment: .top, spacing: 10) {
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(item.displayText(script: store.chineseScript))
                                        .font(EditorialTheme.serifFont(size: 18, weight: .bold))
                                        .foregroundStyle(EditorialTheme.ink)
                                    if !reading.isEmpty {
                                        Text(reading)
                                            .font(.system(size: store.mode == .zh && effReading != .pinyin ? 14 : 12.5))
                                            .foregroundStyle(EditorialTheme.muted)
                                    }
                                    Text(PhraseCatalog.vocalTip(mode: item.mode, group: item.group, lang: store.lang))
                                        .font(.system(size: 11.5))
                                        .foregroundStyle(EditorialTheme.subtle)
                                }
                                Spacer()
                            }

                            HStack(spacing: 8) {
                                Button {
                                    store.playReference(for: item, slow: false)
                                } label: {
                                    HStack(spacing: 4) {
                                        Image(systemName: "speaker.wave.2")
                                            .font(.system(size: 11))
                                        Text(s.btnListenRef)
                                            .font(.system(size: 12, weight: .semibold))
                                    }
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 7)
                                    .foregroundStyle(EditorialTheme.ink)
                                    .background(Capsule().fill(EditorialTheme.softSurface))
                                }

                                Button {
                                    store.playReference(for: item, slow: true)
                                } label: {
                                    Text(s.btnListenRefSlow)
                                        .font(EditorialTheme.serifFont(size: 12, weight: .medium))
                                        .padding(.horizontal, 11)
                                        .padding(.vertical, 7)
                                        .foregroundStyle(EditorialTheme.subtle)
                                        .background(Capsule().fill(EditorialTheme.softSurface))
                                }

                                Spacer()

                                Button {
                                    store.togglePracticeRecord(for: item)
                                } label: {
                                    Text(isActive ? s.stopOnce : s.recordOnce)
                                        .font(.system(size: 12, weight: .bold))
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 7)
                                        .foregroundStyle(isActive ? .white : accent)
                                        .background(Capsule().fill(isActive ? accent : Color.clear))
                                        .overlay(Capsule().stroke(accent, lineWidth: 1))
                                }
                            }
                        }
                        .padding(.vertical, 14)
                        EditorialHairline()
                    }
                }
            }
            .padding(20)
        }
    }

    // MARK: - Sub-tab 1: Custom Phrases

    private func customPracticeContent(s: LocalizedStrings, accent: Color) -> some View {
        let list = store.customPhrases(for: store.mode)

        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 12) {
                    Text(s.addPhraseTitle)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(EditorialTheme.muted)

                    TextField(
                        store.mode == .ja ? s.addPhrasePlaceholderJa : s.addPhrasePlaceholderZh,
                        text: $newText
                    )
                    .font(.system(size: 15))
                    .padding(.vertical, 8)
                    .overlay(alignment: .bottom) { EditorialHairline() }

                    if store.mode == .zh {
                        TextField(s.addZhuyinPlaceholder, text: $newZhuyin)
                            .font(.system(size: 14))
                            .padding(.vertical, 6)
                            .overlay(alignment: .bottom) { EditorialHairline() }
                        TextField(s.addPinyinPlaceholder, text: $newPinyin)
                            .font(.system(size: 14))
                            .padding(.vertical, 6)
                            .overlay(alignment: .bottom) { EditorialHairline() }
                    }

                    Picker("", selection: $newOnset) {
                        Text(s.addOnsetPlosive).tag(OnsetType.plosive)
                        Text(s.addOnsetVowel).tag(OnsetType.vowel)
                    }
                    .pickerStyle(.segmented)

                    Button {
                        store.addCustomPhrase(
                            text: newText,
                            zhuyin: newZhuyin,
                            pinyin: newPinyin,
                            onsetType: newOnset
                        )
                        newText = ""
                        newZhuyin = ""
                        newPinyin = ""
                    } label: {
                        Text(s.addButton)
                            .font(.system(size: 13.5, weight: .bold))
                            .frame(maxWidth: .infinity)
                            .frame(height: 42)
                            .foregroundStyle(.white)
                            .background(Capsule().fill(newText.trimmingCharacters(in: .whitespaces).isEmpty ? EditorialTheme.track : accent))
                    }
                    .disabled(newText.trimmingCharacters(in: .whitespaces).isEmpty)
                }

                if let take = store.practiceTake {
                    practiceResultCard(take: take, s: s)
                }

                EditorialHairline()

                if list.isEmpty {
                    Text(s.emptyCustomHint)
                        .font(.system(size: 13))
                        .foregroundStyle(EditorialTheme.muted)
                        .lineSpacing(4)
                } else {
                    if list.count >= 5 {
                        Text(s.useInDiagnosis)
                            .font(.system(size: 11.5, weight: .semibold))
                            .foregroundStyle(accent)
                    }

                    VStack(spacing: 0) {
                        ForEach(list) { item in
                            let isActive = store.practiceActivePhraseId == item.id && store.practiceMicState != .idle
                            HStack(spacing: 8) {
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(item.displayText(script: store.chineseScript))
                                        .font(.system(size: 15, weight: .semibold))
                                        .foregroundStyle(EditorialTheme.ink)
                                    let reading = item.reading(for: store.effectiveReadingStyle(for: item.mode))
                                    if !reading.isEmpty {
                                        Text(reading)
                                            .font(.system(size: item.mode == .zh && store.effectiveReadingStyle(for: .zh) != .pinyin ? 13.5 : 12))
                                            .foregroundStyle(EditorialTheme.muted)
                                    }
                                }
                                Spacer()
                                Button {
                                    store.playReference(for: item, slow: false)
                                } label: {
                                    Image(systemName: "speaker.wave.2")
                                        .font(.system(size: 13))
                                        .foregroundStyle(EditorialTheme.subtle)
                                        .padding(7)
                                        .background(Circle().fill(EditorialTheme.softSurface))
                                }

                                Button {
                                    store.togglePracticeRecord(for: item)
                                } label: {
                                    Text(isActive ? s.stopOnce : s.recordOnce)
                                        .font(.system(size: 12, weight: .bold))
                                        .padding(.horizontal, 12)
                                        .padding(.vertical, 7)
                                        .foregroundStyle(isActive ? .white : accent)
                                        .background(Capsule().fill(isActive ? accent : Color.clear))
                                        .overlay(Capsule().stroke(accent, lineWidth: 1))
                                }

                                Button {
                                    store.deleteCustomPhrase(item)
                                } label: {
                                    Image(systemName: "trash")
                                        .font(.system(size: 13))
                                        .foregroundStyle(EditorialTheme.muted)
                                }
                            }
                            .padding(.vertical, 12)
                            EditorialHairline()
                        }
                    }
                }
            }
            .padding(20)
        }
    }

    // MARK: - Shared Single-Phrase Result & Comparison Card

    private func practiceResultCard(take: TakeResult, s: LocalizedStrings) -> some View {
        let vColor = EditorialTheme.verdictColor(take.verdict, mode: take.phrase.mode)
        let vLabel = store.verdictLabel(take.verdict, for: take.phrase.mode)

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text(take.phrase.displayText(script: store.chineseScript))
                    .font(EditorialTheme.serifFont(size: 19, weight: .bold))
                    .foregroundStyle(EditorialTheme.ink)
                Spacer()
                Text(vLabel)
                    .font(EditorialTheme.serifFont(size: 18, weight: .bold))
                    .foregroundStyle(vColor)
            }

            OnsetWaveformView(
                zoom: take.analysis.zoom,
                strokeColor: vColor
            )
            .frame(height: 108)
            .overlay(Rectangle().stroke(EditorialTheme.hairline, lineWidth: 0.75))

            HStack(spacing: 8) {
                Button {
                    store.playReference(for: take.phrase, slow: false)
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "speaker.wave.2").font(.system(size: 11))
                        Text(s.btnListenRef).font(.system(size: 12, weight: .semibold))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .foregroundStyle(EditorialTheme.ink)
                    .background(Capsule().fill(EditorialTheme.softSurface))
                }
                Button {
                    store.playReference(for: take.phrase, slow: true)
                } label: {
                    Text("\(s.btnListenRef) 0.5x")
                        .font(.system(size: 12, weight: .medium))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 8)
                        .foregroundStyle(EditorialTheme.subtle)
                        .background(Capsule().fill(EditorialTheme.softSurface))
                }
            }

            HStack(spacing: 8) {
                Button {
                    store.play(take: take, rate: 1.0)
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "play.fill").font(.system(size: 10))
                        Text(s.btnYourVoice).font(.system(size: 12, weight: .semibold))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .foregroundStyle(EditorialTheme.ink)
                    .overlay(Capsule().stroke(EditorialTheme.hairline, lineWidth: 1))
                }
                Button {
                    store.play(take: take, rate: 0.5)
                } label: {
                    Text("\(s.btnYourVoice) 0.5x")
                        .font(.system(size: 12, weight: .medium))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 8)
                        .foregroundStyle(EditorialTheme.subtle)
                        .overlay(Capsule().stroke(EditorialTheme.hairline, lineWidth: 1))
                }
            }
        }
        .padding(14)
        .background(RoundedRectangle(cornerRadius: 16).fill(EditorialTheme.card))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(EditorialTheme.hairline, lineWidth: 1))
    }

    // MARK: - Sub-tab 2: Zhuyin Contrast Reference (with Audio Example)

    private func zhuyinNotesContent(s: LocalizedStrings, accent: Color) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(PhraseCatalog.zhuyinNotes) { note in
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(alignment: .center) {
                            Text(note.zhuyinPair)
                                .font(EditorialTheme.serifFont(size: 28, weight: .bold))
                                .foregroundStyle(EditorialTheme.ink)
                            Text(note.pinyinPair)
                                .font(.system(size: 14, weight: .medium))
                                .foregroundStyle(EditorialTheme.muted)
                            Spacer()
                            Button {
                                store.playReferenceText(note.exampleZh, mode: .zh, slow: false)
                            } label: {
                                HStack(spacing: 4) {
                                    Image(systemName: "speaker.wave.2")
                                        .font(.system(size: 11))
                                    Text(note.exampleZh)
                                        .font(.system(size: 12.5, weight: .semibold))
                                }
                                .foregroundStyle(EditorialTheme.brightCoral)
                                .padding(.horizontal, 10)
                                .padding(.vertical, 5)
                                .background(Capsule().fill(EditorialTheme.coralTint))
                            }
                        }

                        VStack(alignment: .leading, spacing: 6) {
                            Text(note.exampleZhuyin)
                                .font(.system(size: 18, weight: .medium))
                                .tracking(1.4)
                                .foregroundStyle(EditorialTheme.ink)
                            EditorialHairline()
                            Text(note.examplePinyin)
                                .font(.system(size: 14, weight: .medium))
                                .foregroundStyle(EditorialTheme.subtle)
                        }
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(
                            RoundedRectangle(cornerRadius: 10)
                                .fill(EditorialTheme.softSurface)
                        )

                        Text(store.lang == .ja ? note.jpNoteJa : note.jpNoteZhTw)
                            .font(.system(size: 13.5))
                            .foregroundStyle(EditorialTheme.subtle)
                            .lineSpacing(4)
                    }
                    .padding(.vertical, 16)

                    EditorialHairline()
                }
            }
            .padding(.horizontal, 20)
        }
    }
}
