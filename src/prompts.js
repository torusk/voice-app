/**
 * Hitokoe - 40 curated natural everyday phrases (4 packs x 5 phrases per language)
 * Includes Traditional & Simplified Chinese, Zhuyin (ㄅㄆㄇㄈ), Pinyin, and 1-line vocal tips.
 */

export const RANDOM_PACK_ID = 'random';

export const PACKS = {
  ja: [
    {
      id: 'ja-daily',
      titleJa: '日常',
      titleZhTw: '日常',
      phrases: [
        { id: 'ja-d-k', group: 'k', onsetType: 'plosive', text: 'これ、おいしいね', pinyin: 'kore, oishii ne', zhuyin: '', meaningJa: '', meaningZhTw: '這個很好吃耶' },
        { id: 'ja-d-t', group: 't', onsetType: 'plosive', text: 'たしかにそうだね', pinyin: 'tashika ni sō da ne', zhuyin: '', meaningJa: '', meaningZhTw: '確實是這樣耶' },
        { id: 'ja-d-p', group: 'p', onsetType: 'plosive', text: 'ぴったりだね', pinyin: 'pittari da ne', zhuyin: '', meaningJa: '', meaningZhTw: '剛剛好耶' },
        { id: 'ja-d-ch', group: 'ch', onsetType: 'plosive', text: 'ちょっと待ってね', pinyin: 'chotto matte ne', zhuyin: '', meaningJa: '', meaningZhTw: '等我一下喔' },
        { id: 'ja-d-v', group: 'vowel', onsetType: 'vowel', text: 'ありがとう、助かった', pinyin: 'arigatō, tasukatta', zhuyin: '', meaningJa: '', meaningZhTw: '謝謝，幫大忙了' },
      ],
    },
    {
      id: 'ja-cafe',
      titleJa: 'カフェ',
      titleZhTw: '咖啡廳',
      phrases: [
        { id: 'ja-c-k', group: 'k', onsetType: 'plosive', text: 'コーヒー飲みますか', pinyin: 'kōhī nomimasu ka', zhuyin: '', meaningJa: '', meaningZhTw: '要喝咖啡嗎' },
        { id: 'ja-c-t', group: 't', onsetType: 'plosive', text: 'とても飲みやすい', pinyin: 'totemo nomiyasui', zhuyin: '', meaningJa: '', meaningZhTw: '很好入口' },
        { id: 'ja-c-p', group: 'p', onsetType: 'plosive', text: 'パンも頼もうか', pinyin: 'pan mo tanomō ka', zhuyin: '', meaningJa: '', meaningZhTw: '也點個麵包吧' },
        { id: 'ja-c-ch', group: 'ch', onsetType: 'plosive', text: 'ちょうど席があるよ', pinyin: 'chōdo seki ga aru yo', zhuyin: '', meaningJa: '', meaningZhTw: '剛好有位子喔' },
        { id: 'ja-c-v', group: 'vowel', onsetType: 'vowel', text: 'アイスでお願いします', pinyin: 'aisu de onegaishimasu', zhuyin: '', meaningJa: '', meaningZhTw: '麻煩做冰的' },
      ],
    },
    {
      id: 'ja-travel',
      titleJa: '旅行',
      titleZhTw: '旅行',
      phrases: [
        { id: 'ja-tr-k', group: 'k', onsetType: 'plosive', text: 'ここから近いですか', pinyin: 'koko kara chikai desu ka', zhuyin: '', meaningJa: '', meaningZhTw: '離這裡近嗎' },
        { id: 'ja-tr-t', group: 't', onsetType: 'plosive', text: 'たぶん間に合うよ', pinyin: 'tabun maniau yo', zhuyin: '', meaningJa: '', meaningZhTw: '應該來得及喔' },
        { id: 'ja-tr-p', group: 'p', onsetType: 'plosive', text: 'パスポート持った？', pinyin: 'pasupōto motta?', zhuyin: '', meaningJa: '', meaningZhTw: '帶護照了嗎？' },
        { id: 'ja-tr-ch', group: 'ch', onsetType: 'plosive', text: '地図で見てみよう', pinyin: 'chizu de mite miyō', zhuyin: '', meaningJa: '', meaningZhTw: '用地圖看看吧' },
        { id: 'ja-tr-v', group: 'vowel', onsetType: 'vowel', text: 'いい景色だね', pinyin: 'ii keshiki da ne', zhuyin: '', meaningJa: '', meaningZhTw: '風景真好耶' },
      ],
    },
    {
      id: 'ja-reply',
      titleJa: '相槌',
      titleZhTw: '回應',
      phrases: [
        { id: 'ja-r-k', group: 'k', onsetType: 'plosive', text: '気にしないでね', pinyin: 'ki ni shinaide ne', zhuyin: '', meaningJa: '', meaningZhTw: '別放在心上喔' },
        { id: 'ja-r-t', group: 't', onsetType: 'plosive', text: 'たしかに大変だね', pinyin: 'tashika ni taihen da ne', zhuyin: '', meaningJa: '', meaningZhTw: '的確蠻辛苦的' },
        { id: 'ja-r-p', group: 'p', onsetType: 'plosive', text: 'ぱっと見いい感じ', pinyin: 'patto mi ii kanji', zhuyin: '', meaningJa: '', meaningZhTw: '乍看感覺不錯' },
        { id: 'ja-r-ch', group: 'ch', onsetType: 'plosive', text: 'ちゃんと聞いたよ', pinyin: 'chanto kiita yo', zhuyin: '', meaningJa: '', meaningZhTw: '我有好好聽喔' },
        { id: 'ja-r-v', group: 'vowel', onsetType: 'vowel', text: 'えっ、ほんとに？', pinyin: 'e, honto ni?', zhuyin: '', meaningJa: '', meaningZhTw: '咦，真的嗎？' },
      ],
    },
  ],
  zh: [
    {
      id: 'zh-daily',
      titleJa: '日常',
      titleZhTw: '日常',
      phrases: [
        { id: 'zh-d-k', group: 'k', onsetType: 'plosive', text: '看你想吃什麼', textSimplified: '看你想吃什么', pinyin: 'kàn nǐ xiǎng chī shénme', zhuyin: 'ㄎㄢˋ ㄋㄧˇ ㄒㄧㄤˇ ㄔ ㄕㄣˊ ㄇㄜ˙', meaningJa: '何食べたい？', meaningZhTw: '' },
        { id: 'zh-d-t', group: 't', onsetType: 'plosive', text: '天氣真好', textSimplified: '天气真好', pinyin: 'tiānqì zhēn hǎo', zhuyin: 'ㄊㄧㄢ ㄑㄧˋ ㄓㄣ ㄏㄠˇ', meaningJa: 'いい天気だね', meaningZhTw: '' },
        { id: 'zh-d-p', group: 'p', onsetType: 'plosive', text: '平常都做什麼', textSimplified: '平常都做什么', pinyin: 'píngcháng dōu zuò shénme', zhuyin: 'ㄆㄧㄥˊ ㄔㄤˊ ㄉㄡ ㄗㄨㄛˋ ㄕㄣˊ ㄇㄜ˙', meaningJa: '普段なにしてるの？', meaningZhTw: '' },
        { id: 'zh-d-ch', group: 'ch', onsetType: 'plosive', text: '吃飯了嗎', textSimplified: '吃饭了吗', pinyin: 'chīfàn le ma', zhuyin: 'ㄔ ㄈㄢˋ ㄌㄜ˙ ㄇㄚ˙', meaningJa: 'ご飯食べた？', meaningZhTw: '' },
        { id: 'zh-d-v', group: 'vowel', onsetType: 'vowel', text: '愛喝咖啡嗎', textSimplified: '爱喝咖啡吗', pinyin: 'ài hē kāfēi ma', zhuyin: 'ㄞˋ ㄏㄜ ㄎㄚ ㄈㄟ ㄇㄚ˙', meaningJa: 'コーヒー好き？', meaningZhTw: '' },
      ],
    },
    {
      id: 'zh-cafe',
      titleJa: 'カフェ',
      titleZhTw: '咖啡廳',
      phrases: [
        { id: 'zh-c-k', group: 'k', onsetType: 'plosive', text: '可以幫我做冰的嗎', textSimplified: '可以帮我做冰的吗', pinyin: 'kěyǐ bāng wǒ zuò bīng de ma', zhuyin: 'ㄎㄜˇ ㄧˇ ㄅㄤ ㄨㄛˇ ㄗㄨㄛˋ ㄅㄧㄥ ㄉㄜ˙ ㄇㄚ˙', meaningJa: 'アイスにしてもらえますか', meaningZhTw: '' },
        { id: 'zh-c-t', group: 't', onsetType: 'plosive', text: '甜度要微糖', textSimplified: '甜度要微糖', pinyin: 'tiándù yào wéitáng', zhuyin: 'ㄊㄧㄢˊ ㄉㄨˋ ㄧㄠˋ ㄨㄟˊ ㄊㄤˊ', meaningJa: '甘さは微糖で', meaningZhTw: '' },
        { id: 'zh-c-p', group: 'p', onsetType: 'plosive', text: '旁邊有空位', textSimplified: '旁边有空位', pinyin: 'pángbiān yǒu kòngwèi', zhuyin: 'ㄆㄤˊ ㄅㄧㄢ ㄧㄡˇ ㄎㄨㄥˋ ㄨㄟˋ', meaningJa: '隣に空席があるよ', meaningZhTw: '' },
        { id: 'zh-c-ch', group: 'ch', onsetType: 'plosive', text: '茶味很香耶', textSimplified: '茶味很香耶', pinyin: 'cháwèi hěn xiāng ye', zhuyin: 'ㄔㄚˊ ㄨㄟˋ ㄏㄣˇ ㄒㄧㄤ ㄧㄝ˙', meaningJa: 'お茶の香りがいいね', meaningZhTw: '' },
        { id: 'zh-c-v', group: 'vowel', onsetType: 'vowel', text: '餓了想點蛋糕', textSimplified: '饿了想点蛋糕', pinyin: 'è le xiǎng diǎn dàngāo', zhuyin: 'ㄜˋ ㄌㄜ˙ ㄒㄧㄤˇ ㄉㄧㄢˇ ㄉㄢˋ ㄍㄠ', meaningJa: 'お腹すいた、ケーキ頼もうかな', meaningZhTw: '' },
      ],
    },
    {
      id: 'zh-travel',
      titleJa: '旅行',
      titleZhTw: '旅行',
      phrases: [
        { id: 'zh-tr-k', group: 'k', onsetType: 'plosive', text: '開車很快到', textSimplified: '开车很快到', pinyin: 'kāichē hěn kuài dào', zhuyin: 'ㄎㄞ ㄔㄜ ㄏㄣˇ ㄎㄨㄞˋ ㄉㄠˋ', meaningJa: '車ならすぐ着くよ', meaningZhTw: '' },
        { id: 'zh-tr-t', group: 't', onsetType: 'plosive', text: '台灣很好玩', textSimplified: '台湾很好玩', pinyin: 'Táiwān hěn hǎowán', zhuyin: 'ㄊㄞˊ ㄨㄢ ㄏㄣˇ ㄏㄠˇ ㄨㄢˊ', meaningJa: '台湾は楽しいね', meaningZhTw: '' },
        { id: 'zh-tr-p', group: 'p', onsetType: 'plosive', text: '拍張照好嗎', textSimplified: '拍张照好吗', pinyin: 'pāi zhāng zhào hǎo ma', zhuyin: 'ㄆㄞ ㄓㄤ ㄓㄠˋ ㄏㄠˇ ㄇㄚ˙', meaningJa: '写真撮ってもらえる？', meaningZhTw: '' },
        { id: 'zh-tr-ch', group: 'ch', onsetType: 'plosive', text: '出發吧準備好了', textSimplified: '出发吧准备好了', pinyin: 'chūfā ba zhǔnbèi hǎo le', zhuyin: 'ㄔㄨ ㄈㄚ ㄅㄚ˙ ㄓㄨㄣˇ ㄅㄟˋ ㄏㄠˇ ㄌㄜ˙', meaningJa: '出発しよう、準備OK', meaningZhTw: '' },
        { id: 'zh-tr-v', group: 'vowel', onsetType: 'vowel', text: '一起去夜市', textSimplified: '一起去夜市', pinyin: 'yīqǐ qù yèshì', zhuyin: 'ㄧ ㄑㄧˇ ㄑㄩˋ ㄧㄝˋ ㄕˋ', meaningJa: '一緒に夜市に行こう', meaningZhTw: '' },
      ],
    },
    {
      id: 'zh-reply',
      titleJa: '相槌',
      titleZhTw: '回應',
      phrases: [
        { id: 'zh-r-k', group: 'k', onsetType: 'plosive', text: '快告訴我', textSimplified: '快告诉我', pinyin: 'kuài gàosu wǒ', zhuyin: 'ㄎㄨㄞˋ ㄍㄠˋ ㄙㄨ˙ ㄨㄛˇ', meaningJa: '早く教えてよ', meaningZhTw: '' },
        { id: 'zh-r-t', group: 't', onsetType: 'plosive', text: '太棒了吧', textSimplified: '太棒了吧', pinyin: 'tài bàng le ba', zhuyin: 'ㄊㄞˋ ㄅㄤˋ ㄌㄜ˙ ㄅㄚ˙', meaningJa: '最高だね', meaningZhTw: '' },
        { id: 'zh-r-p', group: 'p', onsetType: 'plosive', text: '朋友推薦的', textSimplified: '朋友推荐的', pinyin: 'péngyou tuījiàn de', zhuyin: 'ㄆㄥˊ ㄧㄡ˙ ㄊㄨㄟ ㄐㄧㄢˋ ㄉㄜ˙', meaningJa: '友達のおすすめだよ', meaningZhTw: '' },
        { id: 'zh-r-ch', group: 'ch', onsetType: 'plosive', text: '差不多可以了', textSimplified: '差不多可以了', pinyin: 'chàbuduō kěyǐ le', zhuyin: 'ㄔㄚˋ ㄅㄨˋ ㄉㄨㄛ ㄎㄜˇ ㄧˇ ㄌㄜ˙', meaningJa: 'そろそろ大丈夫だよ', meaningZhTw: '' },
        { id: 'zh-r-v', group: 'vowel', onsetType: 'vowel', text: '喔、真的嗎', textSimplified: '喔、真的吗', pinyin: 'ō, zhēnde ma', zhuyin: 'ㄛ、ㄓㄣ ㄉㄜ˙ ㄇㄚ˙', meaningJa: 'え、ほんとに？', meaningZhTw: '' },
      ],
    },
  ],
};

export const PROMPTS = {
  ja: PACKS.ja[0].phrases,
  zh: PACKS.zh[0].phrases,
};

export function getDisplayText(item, script) {
  if (!item) return '';
  if (script === 'simplified' && item.textSimplified) {
    return item.textSimplified;
  }
  return item.text;
}

export function getPackPhrases(mode, packId) {
  const list = PACKS[mode] || PACKS.ja;
  if (packId === RANDOM_PACK_ID) {
    const all = list.flatMap((p) => p.phrases);
    const groups = ['k', 't', 'p', 'ch', 'vowel'];
    return groups.map((g) => {
      const candidates = all.filter((item) => item.group === g);
      return candidates[Math.floor(Math.random() * candidates.length)] || all[0];
    });
  }
  const found = list.find((p) => p.id === packId);
  return (found || list[0]).phrases;
}

export function getVocalTip(mode, group, lang) {
  const isZhTw = lang === 'zh-TW';
  if (mode === 'ja') {
    if (group === 'vowel') {
      return isZhTw
        ? '喉嚨放鬆，讓聲音平滑自然地出來'
        : '喉を締めず、息と一緒にスーッと声を出す';
    }
    return isZhTw
      ? '第一個音放輕氣流，不要用力送氣'
      : '最初の一音、息を強く弾かず軽く乗せる';
  }
  if (group === 'k') {
    return isZhTw
      ? '開頭「ㄎ」要清楚送氣，讓氣流向前推出'
      : '最初の「ㄎ / k」は喉の奥から息をしっかり押し出す';
  }
  if (group === 't') {
    return isZhTw
      ? '開頭「ㄊ」送氣要乾脆有力'
      : '最初の「ㄊ / t」は舌先から息を強く弾く';
  }
  if (group === 'p') {
    return isZhTw
      ? '開頭「ㄆ」雙唇用力送出明顯氣流'
      : '最初の「ㄆ / p」は唇から強い息を前に出す';
  }
  if (group === 'ch') {
    return isZhTw
      ? '開頭「ㄔ」維持足夠的送氣長度'
      : '最初の「ㄔ / ch」は息を長くはっきり押し出す';
  }
  return isZhTw
    ? '開頭可微收聲門，讓起音更有重心'
    : '出だしで喉を軽くキュッと締めてから声を入れる';
}
