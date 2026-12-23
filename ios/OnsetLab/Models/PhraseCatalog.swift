import Foundation

enum PhraseCatalog {
    static let randomPackId = "random"
    static let customPackId = "custom"

    // MARK: - Japanese Packs (4 packs x 5 phrases = 20 phrases)

    static let jaPacks: [PhrasePack] = [
        PhrasePack(
            id: "ja-daily",
            mode: .ja,
            titleJa: "日常",
            titleZhTw: "日常",
            phrases: [
                PhraseItem(
                    id: "ja-d-k", mode: .ja, packId: "ja-daily", group: "k", onsetType: .plosive,
                    text: "これ、おいしいね", pinyin: "kore, oishii ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "這個很好吃耶"
                ),
                PhraseItem(
                    id: "ja-d-t", mode: .ja, packId: "ja-daily", group: "t", onsetType: .plosive,
                    text: "たしかにそうだね", pinyin: "tashika ni sō da ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "確實是這樣耶"
                ),
                PhraseItem(
                    id: "ja-d-p", mode: .ja, packId: "ja-daily", group: "p", onsetType: .plosive,
                    text: "ぴったりだね", pinyin: "pittari da ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "剛剛好耶"
                ),
                PhraseItem(
                    id: "ja-d-ch", mode: .ja, packId: "ja-daily", group: "ch", onsetType: .plosive,
                    text: "ちょっと待ってね", pinyin: "chotto matte ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "等我一下喔"
                ),
                PhraseItem(
                    id: "ja-d-v", mode: .ja, packId: "ja-daily", group: "vowel", onsetType: .vowel,
                    text: "ありがとう、助かった", pinyin: "arigatō, tasukatta", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "謝謝，幫大忙了"
                ),
            ]
        ),
        PhrasePack(
            id: "ja-cafe",
            mode: .ja,
            titleJa: "カフェ",
            titleZhTw: "咖啡廳",
            phrases: [
                PhraseItem(
                    id: "ja-c-k", mode: .ja, packId: "ja-cafe", group: "k", onsetType: .plosive,
                    text: "コーヒー飲みますか", pinyin: "kōhī nomimasu ka", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "要喝咖啡嗎"
                ),
                PhraseItem(
                    id: "ja-c-t", mode: .ja, packId: "ja-cafe", group: "t", onsetType: .plosive,
                    text: "とても飲みやすい", pinyin: "totemo nomiyasui", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "很好入口"
                ),
                PhraseItem(
                    id: "ja-c-p", mode: .ja, packId: "ja-cafe", group: "p", onsetType: .plosive,
                    text: "パンも頼もうか", pinyin: "pan mo tanomō ka", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "也點個麵包吧"
                ),
                PhraseItem(
                    id: "ja-c-ch", mode: .ja, packId: "ja-cafe", group: "ch", onsetType: .plosive,
                    text: "ちょうど席があるよ", pinyin: "chōdo seki ga aru yo", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "剛好有位子喔"
                ),
                PhraseItem(
                    id: "ja-c-v", mode: .ja, packId: "ja-cafe", group: "vowel", onsetType: .vowel,
                    text: "アイスでお願いします", pinyin: "aisu de onegaishimasu", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "麻煩做冰的"
                ),
            ]
        ),
        PhrasePack(
            id: "ja-travel",
            mode: .ja,
            titleJa: "旅行",
            titleZhTw: "旅行",
            phrases: [
                PhraseItem(
                    id: "ja-tr-k", mode: .ja, packId: "ja-travel", group: "k", onsetType: .plosive,
                    text: "ここから近いですか", pinyin: "koko kara chikai desu ka", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "離這裡近嗎"
                ),
                PhraseItem(
                    id: "ja-tr-t", mode: .ja, packId: "ja-travel", group: "t", onsetType: .plosive,
                    text: "たぶん間に合うよ", pinyin: "tabun maniau yo", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "應該來得及喔"
                ),
                PhraseItem(
                    id: "ja-tr-p", mode: .ja, packId: "ja-travel", group: "p", onsetType: .plosive,
                    text: "パスポート持った？", pinyin: "pasupōto motta?", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "帶護照了嗎？"
                ),
                PhraseItem(
                    id: "ja-tr-ch", mode: .ja, packId: "ja-travel", group: "ch", onsetType: .plosive,
                    text: "地図で見てみよう", pinyin: "chizu de mite miyō", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "用地圖看看吧"
                ),
                PhraseItem(
                    id: "ja-tr-v", mode: .ja, packId: "ja-travel", group: "vowel", onsetType: .vowel,
                    text: "いい景色だね", pinyin: "ii keshiki da ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "風景真好耶"
                ),
            ]
        ),
        PhrasePack(
            id: "ja-reply",
            mode: .ja,
            titleJa: "相槌",
            titleZhTw: "回應",
            phrases: [
                PhraseItem(
                    id: "ja-r-k", mode: .ja, packId: "ja-reply", group: "k", onsetType: .plosive,
                    text: "気にしないでね", pinyin: "ki ni shinaide ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "別放在心上喔"
                ),
                PhraseItem(
                    id: "ja-r-t", mode: .ja, packId: "ja-reply", group: "t", onsetType: .plosive,
                    text: "たしかに大変だね", pinyin: "tashika ni taihen da ne", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "的確蠻辛苦的"
                ),
                PhraseItem(
                    id: "ja-r-p", mode: .ja, packId: "ja-reply", group: "p", onsetType: .plosive,
                    text: "ぱっと見いい感じ", pinyin: "patto mi ii kanji", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "乍看感覺不錯"
                ),
                PhraseItem(
                    id: "ja-r-ch", mode: .ja, packId: "ja-reply", group: "ch", onsetType: .plosive,
                    text: "ちゃんと聞いたよ", pinyin: "chanto kiita yo", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "我有好好聽喔"
                ),
                PhraseItem(
                    id: "ja-r-v", mode: .ja, packId: "ja-reply", group: "vowel", onsetType: .vowel,
                    text: "えっ、ほんとに？", pinyin: "e, honto ni?", zhuyin: nil,
                    meaningJa: nil, meaningZhTw: "咦，真的嗎？"
                ),
            ]
        ),
    ]

    // MARK: - Taiwanese Mandarin Packs (4 packs x 5 phrases = 20 phrases with Zhuyin + Pinyin)

    static let zhPacks: [PhrasePack] = [
        PhrasePack(
            id: "zh-daily",
            mode: .zh,
            titleJa: "日常",
            titleZhTw: "日常",
            phrases: [
                PhraseItem(
                    id: "zh-d-k", mode: .zh, packId: "zh-daily", group: "k", onsetType: .plosive,
                    text: "看你想吃什麼",
                    textSimplified: "看你想吃什么",
                    pinyin: "kàn nǐ xiǎng chī shénme",
                    zhuyin: "ㄎㄢˋ ㄋㄧˇ ㄒㄧㄤˇ ㄔ ㄕㄣˊ ㄇㄜ˙",
                    meaningJa: "何食べたい？", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-d-t", mode: .zh, packId: "zh-daily", group: "t", onsetType: .plosive,
                    text: "天氣真好",
                    textSimplified: "天气真好",
                    pinyin: "tiānqì zhēn hǎo",
                    zhuyin: "ㄊㄧㄢ ㄑㄧˋ ㄓㄣ ㄏㄠˇ",
                    meaningJa: "いい天気だね", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-d-p", mode: .zh, packId: "zh-daily", group: "p", onsetType: .plosive,
                    text: "平常都做什麼",
                    textSimplified: "平常都做什么",
                    pinyin: "píngcháng dōu zuò shénme",
                    zhuyin: "ㄆㄧㄥˊ ㄔㄤˊ ㄉㄡ ㄗㄨㄛˋ ㄕㄣˊ ㄇㄜ˙",
                    meaningJa: "普段なにしてるの？", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-d-ch", mode: .zh, packId: "zh-daily", group: "ch", onsetType: .plosive,
                    text: "吃飯了嗎",
                    textSimplified: "吃饭了吗",
                    pinyin: "chīfàn le ma",
                    zhuyin: "ㄔ ㄈㄢˋ ㄌㄜ˙ ㄇㄚ˙",
                    meaningJa: "ご飯食べた？", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-d-v", mode: .zh, packId: "zh-daily", group: "vowel", onsetType: .vowel,
                    text: "愛喝咖啡嗎",
                    textSimplified: "爱喝咖啡吗",
                    pinyin: "ài hē kāfēi ma",
                    zhuyin: "ㄞˋ ㄏㄜ ㄎㄚ ㄈㄟ ㄇㄚ˙",
                    meaningJa: "コーヒー好き？", meaningZhTw: nil
                ),
            ]
        ),
        PhrasePack(
            id: "zh-cafe",
            mode: .zh,
            titleJa: "カフェ",
            titleZhTw: "咖啡廳",
            phrases: [
                PhraseItem(
                    id: "zh-c-k", mode: .zh, packId: "zh-cafe", group: "k", onsetType: .plosive,
                    text: "可以幫我做冰的嗎",
                    textSimplified: "可以帮我做冰的吗",
                    pinyin: "kěyǐ bāng wǒ zuò bīng de ma",
                    zhuyin: "ㄎㄜˇ ㄧˇ ㄅㄤ ㄨㄛˇ ㄗㄨㄛˋ ㄅㄧㄥ ㄉㄜ˙ ㄇㄚ˙",
                    meaningJa: "アイスにしてもらえますか", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-c-t", mode: .zh, packId: "zh-cafe", group: "t", onsetType: .plosive,
                    text: "甜度要微糖",
                    textSimplified: "甜度要微糖",
                    pinyin: "tiándù yào wéitáng",
                    zhuyin: "ㄊㄧㄢˊ ㄉㄨˋ ㄧㄠˋ ㄨㄟˊ ㄊㄤˊ",
                    meaningJa: "甘さは微糖で", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-c-p", mode: .zh, packId: "zh-cafe", group: "p", onsetType: .plosive,
                    text: "旁邊有空位",
                    textSimplified: "旁边有空位",
                    pinyin: "pángbiān yǒu kòngwèi",
                    zhuyin: "ㄆㄤˊ ㄅㄧㄢ ㄧㄡˇ ㄎㄨㄥˋ ㄨㄟˋ",
                    meaningJa: "隣に空席があるよ", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-c-ch", mode: .zh, packId: "zh-cafe", group: "ch", onsetType: .plosive,
                    text: "茶味很香耶",
                    textSimplified: "茶味很香耶",
                    pinyin: "cháwèi hěn xiāng ye",
                    zhuyin: "ㄔㄚˊ ㄨㄟˋ ㄏㄣˇ ㄒㄧㄤ ㄧㄝ˙",
                    meaningJa: "お茶の香りがいいね", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-c-v", mode: .zh, packId: "zh-cafe", group: "vowel", onsetType: .vowel,
                    text: "餓了想點蛋糕",
                    textSimplified: "饿了想点蛋糕",
                    pinyin: "è le xiǎng diǎn dàngāo",
                    zhuyin: "ㄜˋ ㄌㄜ˙ ㄒㄧㄤˇ ㄉㄧㄢˇ ㄉㄢˋ ㄍㄠ",
                    meaningJa: "お腹すいた、ケーキ頼もうかな", meaningZhTw: nil
                ),
            ]
        ),
        PhrasePack(
            id: "zh-travel",
            mode: .zh,
            titleJa: "旅行",
            titleZhTw: "旅行",
            phrases: [
                PhraseItem(
                    id: "zh-tr-k", mode: .zh, packId: "zh-travel", group: "k", onsetType: .plosive,
                    text: "開車很快到",
                    textSimplified: "开车很快到",
                    pinyin: "kāichē hěn kuài dào",
                    zhuyin: "ㄎㄞ ㄔㄜ ㄏㄣˇ ㄎㄨㄞˋ ㄉㄠˋ",
                    meaningJa: "車ならすぐ着くよ", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-tr-t", mode: .zh, packId: "zh-travel", group: "t", onsetType: .plosive,
                    text: "台灣很好玩",
                    textSimplified: "台湾很好玩",
                    pinyin: "Táiwān hěn hǎowán",
                    zhuyin: "ㄊㄞˊ ㄨㄢ ㄏㄣˇ ㄏㄠˇ ㄨㄢˊ",
                    meaningJa: "台湾は楽しいね", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-tr-p", mode: .zh, packId: "zh-travel", group: "p", onsetType: .plosive,
                    text: "拍張照好嗎",
                    textSimplified: "拍张照好吗",
                    pinyin: "pāi zhāng zhào hǎo ma",
                    zhuyin: "ㄆㄞ ㄓㄤ ㄓㄠˋ ㄏㄠˇ ㄇㄚ˙",
                    meaningJa: "写真撮ってもらえる？", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-tr-ch", mode: .zh, packId: "zh-travel", group: "ch", onsetType: .plosive,
                    text: "出發吧準備好了",
                    textSimplified: "出发吧准备好了",
                    pinyin: "chūfā ba zhǔnbèi hǎo le",
                    zhuyin: "ㄔㄨ ㄈㄚ ㄅㄚ˙ ㄓㄨㄣˇ ㄅㄟˋ ㄏㄠˇ ㄌㄜ˙",
                    meaningJa: "出発しよう、準備OK", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-tr-v", mode: .zh, packId: "zh-travel", group: "vowel", onsetType: .vowel,
                    text: "一起去夜市",
                    textSimplified: "一起去夜市",
                    pinyin: "yīqǐ qù yèshì",
                    zhuyin: "ㄧ ㄑㄧˇ ㄑㄩˋ ㄧㄝˋ ㄕˋ",
                    meaningJa: "一緒に夜市に行こう", meaningZhTw: nil
                ),
            ]
        ),
        PhrasePack(
            id: "zh-reply",
            mode: .zh,
            titleJa: "相槌",
            titleZhTw: "回應",
            phrases: [
                PhraseItem(
                    id: "zh-r-k", mode: .zh, packId: "zh-reply", group: "k", onsetType: .plosive,
                    text: "快告訴我",
                    textSimplified: "快告诉我",
                    pinyin: "kuài gàosu wǒ",
                    zhuyin: "ㄎㄨㄞˋ ㄍㄠˋ ㄙㄨ˙ ㄨㄛˇ",
                    meaningJa: "早く教えてよ", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-r-t", mode: .zh, packId: "zh-reply", group: "t", onsetType: .plosive,
                    text: "太棒了吧",
                    textSimplified: "太棒了吧",
                    pinyin: "tài bàng le ba",
                    zhuyin: "ㄊㄞˋ ㄅㄤˋ ㄌㄜ˙ ㄅㄚ˙",
                    meaningJa: "最高だね", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-r-p", mode: .zh, packId: "zh-reply", group: "p", onsetType: .plosive,
                    text: "朋友推薦的",
                    textSimplified: "朋友推荐的",
                    pinyin: "péngyou tuījiàn de",
                    zhuyin: "ㄆㄥˊ ㄧㄡ˙ ㄊㄨㄟ ㄐㄧㄢˋ ㄉㄜ˙",
                    meaningJa: "友達のおすすめだよ", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-r-ch", mode: .zh, packId: "zh-reply", group: "ch", onsetType: .plosive,
                    text: "差不多可以了",
                    textSimplified: "差不多可以了",
                    pinyin: "chàbuduō kěyǐ le",
                    zhuyin: "ㄔㄚˋ ㄅㄨˋ ㄉㄨㄛ ㄎㄜˇ ㄧˇ ㄌㄜ˙",
                    meaningJa: "そろそろ大丈夫だよ", meaningZhTw: nil
                ),
                PhraseItem(
                    id: "zh-r-v", mode: .zh, packId: "zh-reply", group: "vowel", onsetType: .vowel,
                    text: "喔、真的嗎",
                    textSimplified: "喔、真的吗",
                    pinyin: "ō, zhēnde ma",
                    zhuyin: "ㄛ、ㄓㄣ ㄉㄜ˙ ㄇㄚ˙",
                    meaningJa: "え、ほんとに？", meaningZhTw: nil
                ),
            ]
        ),
    ]

    static func packs(for mode: PracticeMode) -> [PhrasePack] {
        mode == .ja ? jaPacks : zhPacks
    }

    static func allPhrases(for mode: PracticeMode) -> [PhraseItem] {
        packs(for: mode).flatMap(\.phrases)
    }

    static func randomFive(for mode: PracticeMode) -> [PhraseItem] {
        let all = allPhrases(for: mode)
        let groups = ["k", "t", "p", "ch", "vowel"]
        return groups.compactMap { g in
            all.filter { $0.group == g }.randomElement()
        }
    }

    static func vocalTip(mode: PracticeMode, group: String, lang: UILanguage) -> String {
        switch (mode, group, lang) {
        case (.ja, "vowel", .ja):
            return "喉を締めず、息と一緒にスーッと声を出す"
        case (.ja, "vowel", .zhTW):
            return "喉嚨放鬆，讓聲音平滑自然地出來"
        case (.ja, _, .ja):
            return "最初の一音、息を強く弾かず軽く乗せる"
        case (.ja, _, .zhTW):
            return "第一個音放輕氣流，不要用力送氣"
        case (.zh, "k", .ja):
            return "最初の「ㄎ / k」は喉の奥から息をしっかり押し出す"
        case (.zh, "k", .zhTW):
            return "開頭「ㄎ」要清楚送氣，讓氣流向前推出"
        case (.zh, "t", .ja):
            return "最初の「ㄊ / t」は舌先から息を強く弾く"
        case (.zh, "t", .zhTW):
            return "開頭「ㄊ」送氣要乾脆有力"
        case (.zh, "p", .ja):
            return "最初の「ㄆ / p」は唇から強い息を前に出す"
        case (.zh, "p", .zhTW):
            return "開頭「ㄆ」雙唇用力送出明顯氣流"
        case (.zh, "ch", .ja):
            return "最初の「ㄔ / ch」は息を長くはっきり押し出す"
        case (.zh, "ch", .zhTW):
            return "開頭「ㄔ」維持足夠的送氣長度"
        case (.zh, _, .ja):
            return "出だしで喉を軽くキュッと締めてから声を入れる"
        case (.zh, _, .zhTW):
            return "開頭可微收聲門，讓起音更有重心"
        }
    }

    // MARK: - Editorial Zhuyin Contrast Reference

    static let zhuyinNotes: [ZhuyinContrastNote] = [
        ZhuyinContrastNote(
            id: "bp",
            zhuyinPair: "ㄅ / ㄆ",
            pinyinPair: "b / p",
            groupLabel: "p",
            exampleZh: "拍張照吧",
            exampleZhuyin: "ㄆㄞ ㄓㄤ ㄓㄠˋ ㄅㄚ˙",
            examplePinyin: "pāi zhāng zhào ba",
            jpNoteJa: "ㄅは息を出さない「パ」（濁音の「バ」ではない）。ㄆは息を強く弾く「パ」。日本語の「ぱ行」はその中間に寄りがちです。",
            jpNoteZhTw: "ㄅ是不送氣清音（不是日語濁音「バ」）；ㄆ需要明顯送氣。日語的「ぱ行」氣流通常比ㄆ弱。"
        ),
        ZhuyinContrastNote(
            id: "dt",
            zhuyinPair: "ㄉ / ㄊ",
            pinyinPair: "d / t",
            groupLabel: "t",
            exampleZh: "天氣真好",
            exampleZhuyin: "ㄊㄧㄢ ㄑㄧˋ ㄓㄣ ㄏㄠˇ",
            examplePinyin: "tiānqì zhēn hǎo",
            jpNoteJa: "ㄉは無声無気、ㄊは強い息を伴う有気音。台湾華語で話すときはㄊの息を前に押し出し、日本語では逆に力を抜きます。",
            jpNoteZhTw: "ㄉ不送氣、ㄊ強送氣。說日語「た行」時可放輕氣流，避免聽起來過硬。"
        ),
        ZhuyinContrastNote(
            id: "gk",
            zhuyinPair: "ㄍ / ㄎ",
            pinyinPair: "g / k",
            groupLabel: "k",
            exampleZh: "看你想吃什麼",
            exampleZhuyin: "ㄎㄢˋ ㄋㄧˇ ㄒㄧㄤˇ ㄔ ㄕㄣˊ ㄇㄜ˙",
            examplePinyin: "kàn nǐ xiǎng chī shénme",
            jpNoteJa: "ㄍは濁音「ガ」のように震わせず止めて出す音。ㄎは喉の奥からまとまった息を出します。",
            jpNoteZhTw: "ㄍ不振動聲帶；ㄎ則需要明顯的喉部送氣。說日語「か行」時氣流需柔和許多。"
        ),
        ZhuyinContrastNote(
            id: "zhch",
            zhuyinPair: "ㄓ / ㄔ",
            pinyinPair: "zh / ch",
            groupLabel: "ch",
            exampleZh: "吃飯了嗎",
            exampleZhuyin: "ㄔ ㄈㄢˋ ㄌㄜ˙ ㄇㄚ˙",
            examplePinyin: "chīfàn le ma",
            jpNoteJa: "ㄔは台湾華語でも息が長くしっかり出やすく、日本語の「ち行」に持ち込むと強すぎる印象になりやすい音です。",
            jpNoteZhTw: "ㄔ的送氣時間明顯較長，若直接套用到日語「ち行」，會聽起來偏強偏硬。"
        ),
        ZhuyinContrastNote(
            id: "vowel",
            zhuyinPair: "ㄚ / ㄛ / ㄜ / ㄧ",
            pinyinPair: "a / o / e / i",
            groupLabel: "vowel",
            exampleZh: "愛喝咖啡嗎",
            exampleZhuyin: "ㄞˋ ㄏㄜ ㄎㄚ ㄈㄟ ㄇㄚ˙",
            examplePinyin: "ài hē kāfēi ma",
            jpNoteJa: "中国語の母音始まりは喉を軽く締めてから出やすく、日本語は喉を緩めて息と声を滑らかに立ち上げます。",
            jpNoteZhTw: "華語零聲母開頭常伴隨較緊的聲門閉合，日語母音開頭則較放鬆、平滑。"
        ),
    ]
}
