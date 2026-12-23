/**
 * OnsetLab - Phonetic divergence phrase sets for Japanese & Taiwanese Mandarin
 *
 * Targets the 5 real onset differences between Japanese and Mandarin speakers:
 *   1. k  (voiceless velar plosive / aspiration)
 *   2. t  (voiceless alveolar plosive / aspiration)
 *   3. p  (voiceless bilabial plosive / aspiration)
 *   4. ch (affricate / retroflex aspiration)
 *   5. vowel (glottal onset tightness)
 */

export const PROMPTS = {
  ja: [
    {
      id: 'ja-k',
      group: 'か行',
      onsetType: 'plosive',
      text: 'こんにちは',
      reading: 'konnichiwa',
      meaningZhTw: '你好',
    },
    {
      id: 'ja-t',
      group: 'た行',
      onsetType: 'plosive',
      text: 'ただいま',
      reading: 'tadaima',
      meaningZhTw: '我回來了',
    },
    {
      id: 'ja-p',
      group: 'ぱ行',
      onsetType: 'plosive',
      text: 'パソコン',
      reading: 'pasokon',
      meaningZhTw: '電腦',
    },
    {
      id: 'ja-ch',
      group: 'ち行',
      onsetType: 'plosive',
      text: 'ちょっと待って',
      reading: 'chotto matte',
      meaningZhTw: '等一下',
    },
    {
      id: 'ja-v',
      group: '母音',
      onsetType: 'vowel',
      text: 'ありがとう',
      reading: 'arigatō',
      meaningZhTw: '謝謝',
    },
  ],
  zh: [
    {
      id: 'zh-k',
      group: 'k',
      onsetType: 'plosive',
      text: '可以幫我嗎',
      reading: 'kěyǐ bāng wǒ ma',
      meaningJa: '手伝ってくれる？',
    },
    {
      id: 'zh-t',
      group: 't',
      onsetType: 'plosive',
      text: '台灣很好玩',
      reading: 'Táiwān hěn hǎowán',
      meaningJa: '台湾は楽しい',
    },
    {
      id: 'zh-p',
      group: 'p',
      onsetType: 'plosive',
      text: '朋友推薦的',
      reading: 'péngyou tuījiàn de',
      meaningJa: '友達のおすすめ',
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
      text: '愛喝咖啡',
      reading: 'ài hē kāfēi',
      meaningJa: 'コーヒーが好き',
    },
  ],
};
