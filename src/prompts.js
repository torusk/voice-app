/**
 * OnsetLab - Research-backed high-contrast phrase sets for Japanese & Taiwanese Mandarin
 *
 * Targets the 5 sharpest onset divergence points between Japanese and Mandarin speakers:
 *   1. k  (voiceless velar plosive / aspiration)
 *   2. t  (voiceless alveolar plosive / aspiration)
 *   3. p  (voiceless bilabial plosive / aspiration)
 *   4. ch (affricate / retroflex aspiration)
 *   5. vowel (glottal onset tightness)
 *
 * Japanese uses head-high / natural polite phrases where Mandarin aspiration/tension shows clearly.
 * Mandarin uses natural 4-5 char Taiwanese phrases with Tone 1 / Tone 4 aspirated & vowel onsets.
 */

export const PROMPTS = {
  ja: [
    {
      id: 'ja-k',
      group: 'か行',
      onsetType: 'plosive',
      text: 'コーヒー飲みますか',
      reading: 'kōhī nomimasu ka',
      meaningZhTw: '要喝咖啡嗎',
    },
    {
      id: 'ja-t',
      group: 'た行',
      onsetType: 'plosive',
      text: 'たぶん大丈夫です',
      reading: 'tabun daijōbu desu',
      meaningZhTw: '大概沒問題',
    },
    {
      id: 'ja-p',
      group: 'ぱ行',
      onsetType: 'plosive',
      text: 'パン食べましたか',
      reading: 'pan tabemashita ka',
      meaningZhTw: '吃麵包了嗎',
    },
    {
      id: 'ja-ch',
      group: 'ち行',
      onsetType: 'plosive',
      text: 'ちょっと待ってください',
      reading: 'chotto matte kudasai',
      meaningZhTw: '請等一下',
    },
    {
      id: 'ja-v',
      group: '母音',
      onsetType: 'vowel',
      text: 'ありがとうございます',
      reading: 'arigatō gozaimasu',
      meaningZhTw: '非常謝謝',
    },
  ],
  zh: [
    {
      id: 'zh-k',
      group: 'k',
      onsetType: 'plosive',
      text: '看電影好嗎',
      reading: 'kàn diànyǐng hǎo ma',
      meaningJa: '映画見ない？',
    },
    {
      id: 'zh-t',
      group: 't',
      onsetType: 'plosive',
      text: '太貴了吧',
      reading: 'tài guì le ba',
      meaningJa: '高すぎでしょ',
    },
    {
      id: 'zh-p',
      group: 'p',
      onsetType: 'plosive',
      text: '拍張照吧',
      reading: 'pāi zhāng zhào ba',
      meaningJa: '写真撮ろうよ',
    },
    {
      id: 'zh-ch',
      group: 'ch',
      onsetType: 'plosive',
      text: '吃飯了嗎',
      reading: 'chīfàn le ma',
      meaningJa: 'ご飯食べた？',
    },
    {
      id: 'zh-v',
      group: '母音',
      onsetType: 'vowel',
      text: '餓死了啦',
      reading: 'è sǐ le la',
      meaningJa: 'お腹ペコペコ',
    },
  ],
};
