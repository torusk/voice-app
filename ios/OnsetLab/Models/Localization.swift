import Foundation

struct LocalizedStrings {
    let langToggle: String
    let uiLangLabel: String
    let tabDiagnosis: String
    let tabPractice: String
    let tabHistory: String
    let modeJa: String
    let modeZh: String
    let appTagline: String
    let heroTitleJa: String
    let heroTitleZh: String
    let promptCue: String
    let btnStart: String
    let btnResume: String
    let btnListening: String
    let btnSpeaking: String
    let btnNextStep: String
    let btnRestart: String
    let btnResetShort: String
    let btnSetRef: String
    let btnClearRef: String
    let btnShare: String
    let btnListenRef: String
    let btnListenRefSlow: String
    let btnYourVoice: String
    let btnPlay: String
    let btnSlow: String
    let packRandom: String
    let packCustom: String
    let scoreLabelJa: String
    let scoreLabelZh: String
    let meterLeft: String
    let meterRight: String
    let verdictClear: String
    let verdictClose: String
    let verdictHabitJa: String
    let verdictHabitZh: String
    let clearCountUnit: String
    let rankPrefix: String
    let tierJaNative: String
    let tierJaNatural: String
    let tierJaMid: String
    let tierJaOther: String
    let tierZhNative: String
    let tierZhNatural: String
    let tierZhMid: String
    let tierZhOther: String
    let bestJa: String
    let watchJa: String
    let bestZh: String
    let watchZh: String
    let insightJaGood: String
    let insightZhGood: String
    let coachJaPlosive: String
    let coachJaVowel: String
    let coachZhPlosive: String
    let coachZhVowel: String
    let newBestBadge: String
    let prevDiffUp: String
    let prevDiffSame: String
    let perfectHint: String
    let almostHint: String
    let refCompareSame: String
    let refCompareDiff: String
    let posterFooter: String
    let detailHeading: String
    let settingsTitle: String
    let close: String
    let readingStyleLabel: String
    let readingZhuyin: String
    let readingPinyin: String
    let readingBoth: String
    let scriptLabel: String
    let scriptTraditional: String
    let scriptSimplified: String
    let readingLabelPinyin: String
    let readingLabelZhuyin: String
    let calibrationLabel: String
    let demoHeading: String
    let demoJa: String
    let demoZh: String
    let metricRise: String
    let metricSlope: String
    let metricEdge: String
    let metricVot: String
    let metricOnset: String
    let metricPhrase: String
    let practiceSubCatalog: String
    let practiceSubCustom: String
    let practiceSubNotes: String
    let addPhraseTitle: String
    let addPhrasePlaceholderJa: String
    let addPhrasePlaceholderZh: String
    let addZhuyinPlaceholder: String
    let addPinyinPlaceholder: String
    let addOnsetPlosive: String
    let addOnsetVowel: String
    let addButton: String
    let emptyCustomHint: String
    let recordOnce: String
    let stopOnce: String
    let useInDiagnosis: String
    let historyTitle: String
    let historySessions: String
    let historyAvg: String
    let historyPackBests: String
    let historyBestCleared: String
    let historyGroups: String
    let historyClear: String
    let historyEmpty: String
    let errTooQuiet: String
    let errNoiseOrShort: String
    let errMicDenied: String
    let errTimeout: String
    let errAudio: String
    let groupK: String
    let groupT: String
    let groupP: String
    let groupCh: String
    let groupVowel: String

    func groupName(_ key: String) -> String {
        switch key {
        case "k": return groupK
        case "t": return groupT
        case "p": return groupP
        case "ch": return groupCh
        case "vowel": return groupVowel
        default: return key
        }
    }

    static func get(_ lang: UILanguage) -> LocalizedStrings {
        switch lang {
        case .ja:
            return LocalizedStrings(
                langToggle: "繁體中文",
                uiLangLabel: "表示言語",
                tabDiagnosis: "診断",
                tabPractice: "練習",
                tabHistory: "記録",
                modeJa: "日本語",
                modeZh: "中国語",
                appTagline: "声のクセ診断",
                heroTitleJa: "日本語らしい柔らかい発声か診断",
                heroTitleZh: "中国語らしい強い息・発声か診断",
                promptCue: "声に出して言ってください",
                btnStart: "スタート",
                btnResume: "再開",
                btnListening: "聴いています",
                btnSpeaking: "録音中",
                btnNextStep: "次へ",
                btnRestart: "もう一度",
                btnResetShort: "やり直す",
                btnSetRef: "お手本に登録",
                btnClearRef: "お手本を解除",
                btnShare: "共有",
                btnListenRef: "お手本",
                btnListenRefSlow: "0.5x",
                btnYourVoice: "自分の声",
                btnPlay: "再生",
                btnSlow: "0.5x",
                packRandom: "おまかせ",
                packCustom: "マイ",
                scoreLabelJa: "日本語発声チェック",
                scoreLabelZh: "中国語発声チェック",
                meterLeft: "日本語発声",
                meterRight: "中国語発声",
                verdictClear: "クリア",
                verdictClose: "おしい",
                verdictHabitJa: "硬め",
                verdictHabitZh: "弱め",
                clearCountUnit: "クリア",
                rankPrefix: "ランク",
                tierJaNative: "日本語ネイティブ級",
                tierJaNatural: "自然な日本語発声",
                tierJaMid: "少し中国語寄り",
                tierJaOther: "出だしが硬め",
                tierZhNative: "中国語ネイティブ級",
                tierZhNatural: "自然な中国語発声",
                tierZhMid: "少し日本語寄り",
                tierZhOther: "息がやや弱め",
                bestJa: "最高",
                watchJa: "見直し",
                bestZh: "最高",
                watchZh: "見直し",
                insightJaGood: "全問クリアです。「{best}」を含め、喉を緩めた自然な日本語の発声でした。",
                insightZhGood: "全問クリアです。「{best}」を含め、しっかり芯と息の入った中国語発声でした。",
                coachJaPlosive: "「{watch}」の出だしが少し硬めです。最初の一音の息を軽くしてみましょう。",
                coachJaVowel: "「{watch}」の母音始まりで喉が締まり気味です。息と一緒にスーッと出してみましょう。",
                coachZhPlosive: "「{watch}」の最初の息がやや弱めです。有気音をもう一段はっきり弾いてみましょう。",
                coachZhVowel: "「{watch}」の出だしが少し柔らかめです。喉を軽く締めて芯を入れてみましょう。",
                newBestBadge: "自己ベスト更新",
                prevDiffUp: "前回より +{diff} クリア",
                prevDiffSame: "前回と同じ（{prev}/5）",
                perfectHint: "全問クリア達成",
                almostHint: "あと1問で全問クリア",
                refCompareSame: "お手本とほぼ同じ発声",
                refCompareDiff: "お手本との差あり",
                posterFooter: "Hitokoe ・ 日中発声診断",
                detailHeading: "聴き比べ・波形詳細",
                settingsTitle: "設定・調整",
                close: "閉じる",
                readingStyleLabel: "台湾華語の読み表示",
                readingZhuyin: "注音",
                readingPinyin: "ピンイン",
                readingBoth: "併記",
                scriptLabel: "中国語の表記",
                scriptTraditional: "繁体字",
                scriptSimplified: "簡体字",
                readingLabelPinyin: "ピンイン",
                readingLabelZhuyin: "注音",
                calibrationLabel: "感度補正",
                demoHeading: "デモ結果を表示",
                demoJa: "日本語 5問デモ",
                demoZh: "中国語 5問デモ",
                metricRise: "立ち上がり時間",
                metricSlope: "最大上昇スピード",
                metricEdge: "高域エッジ差",
                metricVot: "VOT / 有気時間",
                metricOnset: "語頭スコア",
                metricPhrase: "全体スコア",
                practiceSubCatalog: "フレーズ",
                practiceSubCustom: "マイ",
                practiceSubNotes: "注音",
                addPhraseTitle: "フレーズを追加",
                addPhrasePlaceholderJa: "例：おはようございます",
                addPhrasePlaceholderZh: "例：不好意思、借過一下",
                addZhuyinPlaceholder: "注音（任意）例：ㄅㄨˋ ㄏㄠˇ ㄧˋ ㄙ˙",
                addPinyinPlaceholder: "ピンイン（任意）例：bù hǎoyìsi",
                addOnsetPlosive: "子音始まり (k/t/p/ch)",
                addOnsetVowel: "母音始まり",
                addButton: "追加",
                emptyCustomHint: "好きなフレーズを追加すると、1回ずつすぐ測定できます。5個以上登録すると診断パックとしても使えます。",
                recordOnce: "測定",
                stopOnce: "停止",
                useInDiagnosis: "5問セットで使えるようになりました",
                historyTitle: "診断の記録",
                historySessions: "実施回数",
                historyAvg: "平均クリア",
                historyPackBests: "パック別ベスト",
                historyBestCleared: "最高",
                historyGroups: "音別のクリア率",
                historyClear: "消去",
                historyEmpty: "まだ記録がありません。診断を1回終えるとここに保存されます。",
                errTooQuiet: "音が小さすぎました。もう一度お試しください。",
                errNoiseOrShort: "短すぎるか雑音でした。フレーズをはっきり話してください。",
                errMicDenied: "マイクの使用が許可されていません。設定アプリから許可してください。",
                errTimeout: "音声がなかったため一時停止しました。",
                errAudio: "音声処理に失敗しました。",
                groupK: "か行 / k",
                groupT: "た行 / t",
                groupP: "ぱ行 / p",
                groupCh: "ち行 / ch",
                groupVowel: "母音始まり",
            )
        case .zhTW:
            return LocalizedStrings(
                langToggle: "日本語",
                uiLangLabel: "介面語言",
                tabDiagnosis: "診斷",
                tabPractice: "練習",
                tabHistory: "紀錄",
                modeJa: "日語",
                modeZh: "華語",
                appTagline: "語音發聲診斷",
                heroTitleJa: "測出你的日語發聲自然度",
                heroTitleZh: "測出你的華語發聲重心",
                promptCue: "請唸出",
                btnStart: "開始",
                btnResume: "繼續",
                btnListening: "聆聽中",
                btnSpeaking: "收音中",
                btnNextStep: "下一題",
                btnRestart: "再測一次",
                btnResetShort: "重測",
                btnSetRef: "設為範本",
                btnClearRef: "取消範本",
                btnShare: "分享",
                btnListenRef: "聽範本",
                btnListenRefSlow: "0.5x",
                btnYourVoice: "自己的聲音",
                btnPlay: "播放",
                btnSlow: "0.5x",
                packRandom: "隨機",
                packCustom: "自訂",
                scoreLabelJa: "日語發聲檢測",
                scoreLabelZh: "華語發聲檢測",
                meterLeft: "日語發聲",
                meterRight: "華語發聲",
                verdictClear: "過關",
                verdictClose: "接近",
                verdictHabitJa: "偏硬",
                verdictHabitZh: "偏弱",
                clearCountUnit: "句過關",
                rankPrefix: "等級",
                tierJaNative: "日語母語等級",
                tierJaNatural: "自然的日語發聲",
                tierJaMid: "稍微偏華語",
                tierJaOther: "開頭偏硬",
                tierZhNative: "華語母語等級",
                tierZhNatural: "自然的華語發聲",
                tierZhMid: "稍微偏日語",
                tierZhOther: "送氣偏弱",
                bestJa: "最像",
                watchJa: "調整",
                bestZh: "最像",
                watchZh: "調整",
                insightJaGood: "全部過關！包含「{best}」在內，都呈現放鬆自然的日語發聲。",
                insightZhGood: "全部過關！包含「{best}」在內，華語起音與送氣都很到位。",
                coachJaPlosive: "「{watch}」開頭偏硬，試著放輕第一個音的氣流。",
                coachJaVowel: "「{watch}」母音起音偏緊，試著放鬆喉嚨平滑開口。",
                coachZhPlosive: "「{watch}」開頭送氣偏弱，把第一個送氣音推出來會更自然。",
                coachZhVowel: "「{watch}」起音偏鬆，開頭稍微收緊聲門會更有華語感。",
                newBestBadge: "刷新最佳紀錄",
                prevDiffUp: "比上次多過 {diff} 句",
                prevDiffSame: "與上次相同（{prev}/5）",
                perfectHint: "全部過關",
                almostHint: "只差 1 句就全過",
                refCompareSame: "與範本發聲幾乎一致",
                refCompareDiff: "與範本仍有差異",
                posterFooter: "Hitokoe ・ 日華發聲診斷",
                detailHeading: "聽感比較・波形",
                settingsTitle: "設定與微調",
                close: "關閉",
                readingStyleLabel: "華語標音顯示",
                readingZhuyin: "注音",
                readingPinyin: "拼音",
                readingBoth: "併記",
                scriptLabel: "華語字體",
                scriptTraditional: "繁體",
                scriptSimplified: "簡體",
                readingLabelPinyin: "拼音",
                readingLabelZhuyin: "注音",
                calibrationLabel: "靈敏度微調",
                demoHeading: "直接看模擬結果",
                demoJa: "日語 5題模擬",
                demoZh: "華語 5題模擬",
                metricRise: "上升時間",
                metricSlope: "最大上升斜率",
                metricEdge: "高頻銳利差",
                metricVot: "VOT / 送氣時間",
                metricOnset: "起音分數",
                metricPhrase: "全句分數",
                practiceSubCatalog: "題庫",
                practiceSubCustom: "自訂",
                practiceSubNotes: "注音",
                addPhraseTitle: "新增練習句",
                addPhrasePlaceholderJa: "例：おはようございます",
                addPhrasePlaceholderZh: "例：不好意思、借過一下",
                addZhuyinPlaceholder: "注音（選填）例：ㄅㄨˋ ㄏㄠˇ ㄧˋ ㄙ˙",
                addPinyinPlaceholder: "拼音（選填）例：bù hǎoyìsi",
                addOnsetPlosive: "子音開頭 (k/t/p/ch)",
                addOnsetVowel: "母音開頭",
                addButton: "新增",
                emptyCustomHint: "新增想練習的句子即可單句測量；滿 5 句後也能在診斷頁選用。",
                recordOnce: "測量",
                stopOnce: "停止",
                useInDiagnosis: "已可於 5 題診斷中使用",
                historyTitle: "診斷紀錄",
                historySessions: "測驗次數",
                historyAvg: "平均過關",
                historyPackBests: "各組最佳",
                historyBestCleared: "最佳",
                historyGroups: "各音組過關率",
                historyClear: "清除",
                historyEmpty: "尚無紀錄，完成一次診斷後會儲存在此。",
                errTooQuiet: "聲音太小了，請再試一次。",
                errNoiseOrShort: "聲音過短或為雜音，請清楚唸出句子。",
                errMicDenied: "未允許麥克風權限，請到系統設定開啟。",
                errTimeout: "未偵測到聲音，已暫停。",
                errAudio: "音訊處理失敗。",
                groupK: "か行 / k",
                groupT: "た行 / t",
                groupP: "ぱ行 / p",
                groupCh: "ち行 / ch",
                groupVowel: "母音開頭",
            )
        }
    }
}
