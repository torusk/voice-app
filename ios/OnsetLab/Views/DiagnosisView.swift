import SwiftUI
import UIKit

struct DiagnosisView: View {
    @Environment(AppStore.self) private var store
    @State private var renderedPoster: UIImage?

    var body: some View {
        let s = store.s
        let accent = EditorialTheme.accent(for: store.mode)

        VStack(spacing: 0) {
            topBar(s: s, accent: accent)
            EditorialHairline()

            if let error = store.errorMessage {
                HStack(spacing: 8) {
                    RoundedRectangle(cornerRadius: 2)
                        .fill(EditorialTheme.brightCoral)
                        .frame(width: 3, height: 18)
                    Text(error)
                        .font(.system(size: 12))
                        .foregroundStyle(EditorialTheme.ink)
                    Spacer()
                    Button {
                        store.errorMessage = nil
                    } label: {
                        Image(systemName: "xmark")
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(EditorialTheme.muted)
                    }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 8)
                .background(EditorialTheme.card)
                EditorialHairline()
            }

            if store.isSummary {
                summaryContent(s: s, accent: accent)
            } else {
                sessionContent(s: s, accent: accent)
            }
        }
        .background(EditorialTheme.paper)
        .onChange(of: store.isSummary) { _, isSummary in
            if isSummary { updatePosterImage() }
        }
        .onChange(of: store.calibrationOffset) { _, _ in
            if store.isSummary { updatePosterImage() }
        }
        .onChange(of: store.lang) { _, _ in
            if store.isSummary { updatePosterImage() }
        }
        .onChange(of: store.chineseScript) { _, _ in
            if store.isSummary { updatePosterImage() }
        }
        .onChange(of: store.referenceSet?.id) { _, _ in
            if store.isSummary { updatePosterImage() }
        }
    }

    // MARK: - Top Bar (clean: mode tabs + Settings; UI language moved into Settings)

    private func topBar(s: LocalizedStrings, accent: Color) -> some View {
        HStack(spacing: 18) {
            modeButton(.ja, title: s.modeJa, accent: EditorialTheme.skyBlue)
            modeButton(.zh, title: s.modeZh, accent: EditorialTheme.brightCoral)

            Spacer()

            Button {
                store.showSettingsSheet = true
            } label: {
                Image(systemName: "slider.horizontal.3")
                    .font(.system(size: 17, weight: .regular))
                    .foregroundStyle(EditorialTheme.ink)
            }
        }
        .padding(.horizontal, 20)
        .padding(.top, 10)
        .padding(.bottom, 10)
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

    // MARK: - Session View

    private func sessionContent(s: LocalizedStrings, accent: Color) -> some View {
        let phrases = store.sessionPhrases
        let current = phrases[min(store.stepIndex, max(0, phrases.count - 1))]
        let isFreshStart = store.takes.isEmpty && store.micState == .idle

        return VStack(spacing: 0) {
            if isFreshStart {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(store.availablePacks(for: store.mode)) { pack in
                            packPill(id: pack.id, title: pack.title(for: store.lang), accent: accent)
                        }
                        packPill(id: PhraseCatalog.randomPackId, title: s.packRandom, accent: accent)
                        if store.hasCustomPack(for: store.mode) {
                            packPill(id: PhraseCatalog.customPackId, title: s.packCustom, accent: accent)
                        }
                    }
                    .padding(.horizontal, 20)
                    .padding(.vertical, 10)
                }
                EditorialHairline()
            } else {
                HStack(spacing: 12) {
                    Text(store.activePackTitle())
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(EditorialTheme.subtle)

                    HStack(spacing: 4) {
                        ForEach(0..<phrases.count, id: \.self) { idx in
                            Capsule()
                                .fill(
                                    idx < store.takes.count
                                        ? accent
                                        : idx == store.stepIndex
                                            ? accent.opacity(0.35)
                                            : EditorialTheme.track
                                )
                                .frame(height: 4)
                        }
                    }

                    Text(String(format: "%02d / %02d", min(store.stepIndex + 1, phrases.count), phrases.count))
                        .font(EditorialTheme.serifFont(size: 12, weight: .medium))
                        .foregroundStyle(EditorialTheme.muted)

                    if !store.takes.isEmpty {
                        Button {
                            store.restartSession()
                        } label: {
                            Image(systemName: "arrow.counterclockwise")
                                .font(.system(size: 13))
                                .foregroundStyle(EditorialTheme.subtle)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 11)
                EditorialHairline()
            }

            // Clear 3-second value headline
            Text(store.mode == .ja ? s.heroTitleJa : s.heroTitleZh)
                .font(EditorialTheme.serifFont(size: 17, weight: .bold))
                .foregroundStyle(EditorialTheme.ink)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 22)
                .padding(.top, 14)
                .padding(.bottom, 10)

            // Refined White Editorial Phrase Card
            phraseCard(current: current, s: s, accent: accent)
                .padding(.horizontal, 20)

            // 5-Step Phrase Progress Strip (tappable before start)
            fiveStepStrip(phrases: phrases, accent: accent)
                .padding(.horizontal, 20)
                .padding(.top, 14)

            Spacer(minLength: 10)

            // Centered Smart Bottom Action Dock
            VStack(spacing: 10) {
                EditorialHairline()

                EqualizerBarsView(
                    level: store.liveRms,
                    color: accent,
                    active: store.micState == .speaking || store.micState == .listening
                )
                .padding(.top, 6)

                micActionButton(s: s, accent: accent)
                    .padding(.bottom, 14)
            }
            .frame(maxWidth: .infinity)
        }
    }

    private func phraseCard(current: PhraseItem, s: LocalizedStrings, accent: Color) -> some View {
        let isSpeaking = store.micState == .speaking
        let borderColor = isSpeaking ? accent : EditorialTheme.hairline
        let cueColor = accent
        let displayText = current.displayText(script: store.chineseScript)
        let tip = PhraseCatalog.vocalTip(mode: store.mode, group: current.group, lang: store.lang)

        return VStack(alignment: .leading, spacing: 13) {
            HStack(alignment: .center, spacing: 8) {
                Text(s.promptCue)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(cueColor)
                    .lineLimit(1)

                Spacer(minLength: 4)

                if store.mode == .zh {
                    HStack(spacing: 6) {
                        Button {
                            let next: ChineseScript = store.chineseScript == .traditional ? .simplified : .traditional
                            store.setChineseScript(next)
                        } label: {
                            Text(store.chineseScript == .traditional ? s.scriptTraditional : s.scriptSimplified)
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(EditorialTheme.ink)
                                .padding(.horizontal, 9)
                                .padding(.vertical, 4)
                                .background(Capsule().fill(EditorialTheme.softSurface))
                        }

                        if store.chineseScript == .traditional {
                            Button {
                                let all = ReadingStyle.allCases
                                if let i = all.firstIndex(of: store.readingStyle) {
                                    store.readingStyle = all[(i + 1) % all.count]
                                }
                            } label: {
                                Text(readingToggleLabel(s))
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundStyle(accent)
                                    .padding(.horizontal, 9)
                                    .padding(.vertical, 4)
                                    .background(Capsule().fill(EditorialTheme.accentTint(for: store.mode)))
                            }
                        }
                    }
                }
            }

            // Main Phrase Text
            Text(displayText)
                .font(EditorialTheme.serifFont(size: displayText.count > 9 ? 29 : 34, weight: .bold))
                .foregroundStyle(EditorialTheme.ink)
                .lineSpacing(6)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)

            // Spacious Reading Box
            readingBox(for: current, s: s, accent: accent)

            let meaning = current.meaning(for: store.lang)
            if !meaning.isEmpty {
                Text(meaning)
                    .font(.system(size: 13.5, weight: .regular))
                    .foregroundStyle(EditorialTheme.subtle)
            }

            EditorialHairline()

            // Actionable 1-line vocal tip + Reference Audio buttons
            VStack(alignment: .leading, spacing: 9) {
                Text(tip)
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(EditorialTheme.subtle)
                    .fixedSize(horizontal: false, vertical: true)

                HStack(spacing: 8) {
                    Button {
                        store.playReference(for: current, slow: false)
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "speaker.wave.2")
                                .font(.system(size: 11.5))
                            Text(s.btnListenRef)
                                .font(.system(size: 12.5, weight: .semibold))
                        }
                        .padding(.horizontal, 13)
                        .padding(.vertical, 7)
                        .foregroundStyle(EditorialTheme.ink)
                        .background(Capsule().fill(EditorialTheme.softSurface))
                    }

                    Button {
                        store.playReference(for: current, slow: true)
                    } label: {
                        Text(s.btnListenRefSlow)
                            .font(EditorialTheme.serifFont(size: 12.5, weight: .medium))
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .foregroundStyle(EditorialTheme.subtle)
                            .background(Capsule().fill(EditorialTheme.softSurface))
                    }

                    Spacer()

                    if let feedback = store.stepFeedbackText {
                        Text(feedback)
                            .font(EditorialTheme.serifFont(size: 13.5, weight: .bold))
                            .foregroundStyle(store.stepFeedbackGood ? accent : EditorialTheme.subtle)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 5)
                            .background(
                                Capsule().fill(store.stepFeedbackGood ? EditorialTheme.accentTint(for: store.mode) : EditorialTheme.softSurface)
                            )
                    }
                }
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 17)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 20)
                .fill(EditorialTheme.card)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(borderColor, lineWidth: isSpeaking ? 1.5 : 1)
        )
    }

    @ViewBuilder
    private func readingBox(for phrase: PhraseItem, s: LocalizedStrings, accent: Color) -> some View {
        if store.mode == .ja {
            if !phrase.pinyin.isEmpty {
                Text(phrase.pinyin)
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(EditorialTheme.subtle)
                    .padding(13)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(
                        RoundedRectangle(cornerRadius: 12)
                            .fill(EditorialTheme.softSurface)
                    )
            }
        } else {
            let effective = store.effectiveReadingStyle(for: .zh)
            let zhuyinText = phrase.zhuyin ?? ""
            let pinyinText = phrase.pinyin

            VStack(alignment: .leading, spacing: 9) {
                if effective == .both && !zhuyinText.isEmpty && !pinyinText.isEmpty {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(s.readingLabelPinyin)
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(EditorialTheme.muted)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(EditorialTheme.card))
                        Text(pinyinText)
                            .font(.system(size: 16, weight: .medium))
                            .foregroundStyle(EditorialTheme.ink)
                            .fixedSize(horizontal: false, vertical: true)
                    }

                    EditorialHairline()

                    VStack(alignment: .leading, spacing: 4) {
                        Text(s.readingLabelZhuyin)
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(accent)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(EditorialTheme.accentTint(for: .zh)))
                        Text(zhuyinText)
                            .font(.system(size: 20, weight: .medium))
                            .tracking(1.6)
                            .lineSpacing(6)
                            .foregroundStyle(EditorialTheme.ink)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                } else if effective == .zhuyin && !zhuyinText.isEmpty {
                    Text(zhuyinText)
                        .font(.system(size: 22, weight: .medium))
                        .tracking(1.8)
                        .lineSpacing(6)
                        .foregroundStyle(EditorialTheme.ink)
                        .fixedSize(horizontal: false, vertical: true)
                } else if !pinyinText.isEmpty {
                    Text(pinyinText)
                        .font(.system(size: 18, weight: .medium))
                        .foregroundStyle(EditorialTheme.ink)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(13)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: 12)
                    .fill(EditorialTheme.softSurface)
            )
        }
    }

    private func fiveStepStrip(phrases: [PhraseItem], accent: Color) -> some View {
        HStack(spacing: 6) {
            ForEach(Array(phrases.enumerated()), id: \.element.id) { idx, phrase in
                let isDone = idx < store.takes.count
                let isCurrent = idx == store.stepIndex && !isDone
                let tileBg = isCurrent
                    ? EditorialTheme.accentTint(for: store.mode)
                    : isDone
                        ? EditorialTheme.card
                        : EditorialTheme.softSurface.opacity(0.75)

                Button {
                    store.selectStep(idx)
                } label: {
                    VStack(spacing: 3) {
                        if isDone {
                            let take = store.takes[idx]
                            Text(store.verdictLabel(take.verdict, for: store.mode))
                                .font(EditorialTheme.serifFont(size: 11.5, weight: .bold))
                                .foregroundStyle(EditorialTheme.verdictColor(take.verdict, mode: store.mode))
                                .lineLimit(1)
                        } else {
                            Text("\(idx + 1)")
                                .font(EditorialTheme.serifFont(size: 13, weight: isCurrent ? .bold : .medium))
                                .foregroundStyle(isCurrent ? accent : EditorialTheme.muted)
                        }

                        Text(phrase.displayText(script: store.chineseScript))
                            .font(.system(size: 10.5, weight: isCurrent ? .semibold : .regular))
                            .foregroundStyle(isCurrent ? EditorialTheme.ink : EditorialTheme.subtle)
                            .lineLimit(1)
                    }
                    .padding(.horizontal, 4)
                    .padding(.vertical, 8)
                    .frame(maxWidth: .infinity)
                    .background(
                        RoundedRectangle(cornerRadius: 10)
                            .fill(tileBg)
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(isCurrent ? accent : (isDone ? EditorialTheme.hairline : Color.clear), lineWidth: isCurrent ? 1.2 : 0.8)
                    )
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func packPill(id: String, title: String, accent: Color) -> some View {
        let active = store.selectedPackId == id
        return Button {
            store.selectPack(id)
        } label: {
            Text(title)
                .font(.system(size: 12.5, weight: active ? .bold : .medium))
                .foregroundStyle(active ? accent : EditorialTheme.subtle)
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(
                    Capsule().fill(active ? EditorialTheme.accentTint(for: store.mode) : EditorialTheme.softSurface.opacity(0.75))
                )
                .overlay(
                    Capsule().stroke(active ? accent.opacity(0.45) : Color.clear, lineWidth: 1)
                )
                .fixedSize()
        }
    }

    private func readingToggleLabel(_ s: LocalizedStrings) -> String {
        switch store.readingStyle {
        case .zhuyin: return s.readingZhuyin
        case .pinyin: return s.readingPinyin
        case .both: return s.readingBoth
        }
    }

    private func micActionButton(s: LocalizedStrings, accent: Color) -> some View {
        let label: String
        let bg: Color
        let fg: Color
        let stroke: Color

        switch store.micState {
        case .idle:
            label = store.takes.isEmpty ? s.btnStart : s.btnResume
            bg = accent
            fg = .white
            stroke = accent
        case .listening:
            label = s.btnListening
            bg = EditorialTheme.accentTint(for: store.mode)
            fg = accent
            stroke = accent
        case .speaking:
            label = s.btnSpeaking
            bg = accent
            fg = .white
            stroke = accent
        case .advancing:
            label = s.btnNextStep
            bg = EditorialTheme.softSurface
            fg = EditorialTheme.ink
            stroke = EditorialTheme.hairline
        }

        return Button {
            store.toggleSessionMic()
        } label: {
            HStack(spacing: 8) {
                if store.micState == .listening {
                    Circle()
                        .fill(accent)
                        .frame(width: 8, height: 8)
                } else if store.micState == .speaking {
                    Circle()
                        .fill(Color.white)
                        .frame(width: 8, height: 8)
                } else if store.micState == .idle {
                    Image(systemName: "mic.fill")
                        .font(.system(size: 15, weight: .semibold))
                }
                Text(label)
                    .font(.system(size: 15, weight: .bold))
            }
            .foregroundStyle(fg)
            .frame(width: 236, height: 52)
            .background(Capsule().fill(bg))
            .overlay(Capsule().stroke(stroke, lineWidth: 1.25))
            .overlay(
                Capsule()
                    .stroke(EditorialTheme.accentTint(for: store.mode), lineWidth: store.micState == .speaking ? 5 : 0)
                    .padding(-3)
            )
        }
    }

    // MARK: - Summary View (Clear Count + Rank + Reference Comparison)

    private func summaryContent(s: LocalizedStrings, accent: Color) -> some View {
        let stats = store.summaryStats()
        let bestTake = store.takes[stats.bestIdx]
        let watchTake = store.takes[stats.watchIdx]
        let insight = store.buildInsight(best: bestTake, watch: watchTake)
        let refText = store.refCompareText(avgNative: stats.avgNative)
        let progressBadge = store.progressBadgeText(clearCount: stats.clearCount, total: stats.total)
        let effReading = store.effectiveReadingStyle(for: store.mode)
        let verdictLabels = store.takes.map { store.verdictLabel($0.verdict, for: store.mode) }

        return VStack(spacing: 0) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    SharePosterView(
                        mode: store.mode,
                        packTitle: store.activePackTitle(),
                        clearCount: stats.clearCount,
                        total: stats.total,
                        rank: stats.rank,
                        avgTightness: stats.avgTightness,
                        tierLabel: store.tier(for: stats.avgNative),
                        clearUnit: s.clearCountUnit,
                        rankPrefix: s.rankPrefix,
                        scoreLabel: store.mode == .ja ? s.scoreLabelJa : s.scoreLabelZh,
                        meterLeft: s.meterLeft,
                        meterRight: s.meterRight,
                        insight: insight,
                        footer: s.posterFooter,
                        bestLabel: store.mode == .ja ? s.bestJa : s.bestZh,
                        watchLabel: store.mode == .ja ? s.watchJa : s.watchZh,
                        verdictLabels: verdictLabels,
                        takes: store.takes,
                        bestIdx: stats.bestIdx,
                        watchIdx: stats.watchIdx,
                        progressBadge: progressBadge,
                        refCompareText: refText,
                        script: store.chineseScript
                    )
                    .frame(maxWidth: .infinity)
                    .overlay(Rectangle().stroke(EditorialTheme.hairline, lineWidth: 1))
                    .padding(.horizontal, 20)
                    .padding(.top, 16)

                    // Native ShareLink row
                    HStack(spacing: 12) {
                        if let img = renderedPoster {
                            ShareLink(
                                item: Image(uiImage: img),
                                preview: SharePreview(store.s.appTagline, image: Image(uiImage: img))
                            ) {
                                HStack(spacing: 6) {
                                    Image(systemName: "square.and.arrow.up")
                                        .font(.system(size: 13, weight: .semibold))
                                    Text(s.btnShare)
                                        .font(.system(size: 13, weight: .semibold))
                                }
                                .frame(maxWidth: .infinity)
                                .frame(height: 44)
                                .foregroundStyle(.white)
                                .background(Capsule().fill(accent))
                            }
                        } else {
                            ProgressView()
                                .frame(maxWidth: .infinity)
                                .frame(height: 44)
                        }

                        Button {
                            store.toggleReferenceSet()
                        } label: {
                            HStack(spacing: 6) {
                                Image(systemName: store.isCurrentReference ? "bookmark.fill" : "bookmark")
                                    .font(.system(size: 13))
                                Text(store.isCurrentReference ? s.btnClearRef : s.btnSetRef)
                                    .font(.system(size: 13, weight: .semibold))
                            }
                            .frame(maxWidth: .infinity)
                            .frame(height: 44)
                            .foregroundStyle(store.isCurrentReference ? accent : EditorialTheme.ink)
                            .background(Capsule().fill(store.isCurrentReference ? EditorialTheme.accentTint(for: store.mode) : EditorialTheme.card))
                            .overlay(Capsule().stroke(store.isCurrentReference ? accent : EditorialTheme.hairline, lineWidth: 1.2))
                        }
                    }
                    .padding(.horizontal, 20)
                    .padding(.top, 14)

                    // Expandable 5-phrase comparison & waveform breakdown
                    Text(s.detailHeading)
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(EditorialTheme.muted)
                        .padding(.horizontal, 20)
                        .padding(.top, 22)
                        .padding(.bottom, 8)

                    VStack(spacing: 0) {
                        ForEach(Array(store.takes.enumerated()), id: \.element.id) { idx, take in
                            let expanded = store.expandedIndex == idx
                            let refZoom = (!store.isCurrentReference && store.referenceSet?.mode == store.mode)
                                ? store.referenceSet?.byPhraseId[take.phrase.id]?.zoom
                                : nil
                            let vColor = EditorialTheme.verdictColor(take.verdict, mode: store.mode)
                            let vLabel = store.verdictLabel(take.verdict, for: store.mode)

                            VStack(spacing: 0) {
                                Button {
                                    withAnimation(.easeInOut(duration: 0.18)) {
                                        store.expandedIndex = expanded ? nil : idx
                                    }
                                } label: {
                                    HStack {
                                        VStack(alignment: .leading, spacing: 3) {
                                            Text(take.phrase.displayText(script: store.chineseScript))
                                                .font(.system(size: 14.5, weight: .semibold))
                                                .foregroundStyle(EditorialTheme.ink)
                                            let reading = take.phrase.reading(for: effReading)
                                            if !reading.isEmpty {
                                                Text(reading)
                                                    .font(.system(size: store.mode == .zh && effReading != .pinyin ? 15 : 13.5))
                                                    .foregroundStyle(EditorialTheme.muted)
                                                    .multilineTextAlignment(.leading)
                                            }
                                        }
                                        Spacer()
                                        Text(vLabel)
                                            .font(EditorialTheme.serifFont(size: 15, weight: .bold))
                                            .foregroundStyle(vColor)
                                        Image(systemName: expanded ? "chevron.up" : "chevron.down")
                                            .font(.system(size: 11))
                                            .foregroundStyle(EditorialTheme.muted)
                                    }
                                    .padding(.vertical, 12)
                                    .padding(.horizontal, 20)
                                }

                                if expanded {
                                    VStack(spacing: 8) {
                                        OnsetWaveformView(
                                            zoom: take.analysis.zoom,
                                            strokeColor: vColor,
                                            referenceZoom: refZoom
                                        )
                                        .frame(height: 112)
                                        .overlay(Rectangle().stroke(EditorialTheme.hairline, lineWidth: 0.75))

                                        // Reference audio row
                                        HStack(spacing: 8) {
                                            Button {
                                                store.playReference(for: take.phrase, slow: false)
                                            } label: {
                                                HStack(spacing: 4) {
                                                    Image(systemName: "speaker.wave.2").font(.system(size: 11))
                                                    Text(s.btnListenRef).font(.system(size: 12.5, weight: .semibold))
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
                                                    .font(.system(size: 12.5, weight: .medium))
                                                    .frame(maxWidth: .infinity)
                                                    .padding(.vertical, 8)
                                                    .foregroundStyle(EditorialTheme.subtle)
                                                    .background(Capsule().fill(EditorialTheme.softSurface))
                                            }
                                        }

                                        // Your voice playback row
                                        HStack(spacing: 8) {
                                            Button {
                                                store.play(take: take, rate: 1.0)
                                            } label: {
                                                HStack(spacing: 4) {
                                                    Image(systemName: "play.fill").font(.system(size: 10))
                                                    Text(s.btnYourVoice).font(.system(size: 12.5, weight: .semibold))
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
                                                    .font(.system(size: 12.5, weight: .medium))
                                                    .frame(maxWidth: .infinity)
                                                    .padding(.vertical, 8)
                                                    .foregroundStyle(EditorialTheme.subtle)
                                                    .overlay(Capsule().stroke(EditorialTheme.hairline, lineWidth: 1))
                                            }
                                        }
                                    }
                                    .padding(.horizontal, 20)
                                    .padding(.bottom, 14)
                                }

                                EditorialHairline()
                                    .padding(.horizontal, 20)
                            }
                        }
                    }
                    .padding(.bottom, 20)
                }
            }

            // Bottom centered restart dock
            EditorialHairline()
            Button {
                store.restartSession()
            } label: {
                HStack(spacing: 8) {
                    Image(systemName: "arrow.counterclockwise")
                        .font(.system(size: 14, weight: .semibold))
                    Text(s.btnRestart)
                        .font(.system(size: 14, weight: .bold))
                }
                .frame(width: 236, height: 48)
                .foregroundStyle(.white)
                .background(Capsule().fill(accent))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
        }
        .onAppear {
            updatePosterImage()
        }
    }

    private func updatePosterImage() {
        guard !store.takes.isEmpty else {
            renderedPoster = nil
            return
        }
        let s = store.s
        let stats = store.summaryStats()
        let best = store.takes[stats.bestIdx]
        let watch = store.takes[stats.watchIdx]
        let verdictLabels = store.takes.map { store.verdictLabel($0.verdict, for: store.mode) }
        let poster = SharePosterView(
            mode: store.mode,
            packTitle: store.activePackTitle(),
            clearCount: stats.clearCount,
            total: stats.total,
            rank: stats.rank,
            avgTightness: stats.avgTightness,
            tierLabel: store.tier(for: stats.avgNative),
            clearUnit: s.clearCountUnit,
            rankPrefix: s.rankPrefix,
            scoreLabel: store.mode == .ja ? s.scoreLabelJa : s.scoreLabelZh,
            meterLeft: s.meterLeft,
            meterRight: s.meterRight,
            insight: store.buildInsight(best: best, watch: watch),
            footer: s.posterFooter,
            bestLabel: store.mode == .ja ? s.bestJa : s.bestZh,
            watchLabel: store.mode == .ja ? s.watchJa : s.watchZh,
            verdictLabels: verdictLabels,
            takes: store.takes,
            bestIdx: stats.bestIdx,
            watchIdx: stats.watchIdx,
            progressBadge: store.progressBadgeText(clearCount: stats.clearCount, total: stats.total),
            refCompareText: store.refCompareText(avgNative: stats.avgNative),
            script: store.chineseScript
        )
        renderedPoster = poster.renderUIImage()
    }
}
