/**
 * OnsetLab - Natural everyday conversational phrase sets for Japanese & Taiwanese Mandarin
 *
 * Targets the 5 sharpest onset divergence points between Japanese and Mandarin speakers:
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
      text: 'これ、おいしいね',
      reading: 'kore, oishii ne',
      meaningZhTw: '這個很好吃耶',
    },
    {
      id: 'ja-t',
      group: 'た行',
      onsetType: 'plosive',
      text: 'たしかにそうだね',
      reading: 'tashika ni sō da ne',
      meaningZhTw: '確實是這樣耶',
    },
    {
      id: 'ja-p',
      group: 'ぱ行',
      onsetType: 'plosive',
      text: 'ぴったりだね',
      reading: 'pittari da ne',
      meaningZhTw: '剛剛好耶',
    },
    {
      id: 'ja-ch',
      group: 'ち行',
      onsetType: 'plosive',
      text: 'ちょっと待ってね',
      reading: 'chotto matte ne',
      meaningZhTw: '等我一下喔',
    },
    {
      id: 'ja-v',
      group: '母音',
      onsetType: 'vowel',
      text: 'ありがとう、助かった',
      reading: 'arigatō, tasukatta',
      meaningZhTw: '謝謝，幫大忙了',
    },
  ],
  zh: [
    {
      id: 'zh-k',
      group: 'k',
      onsetType: 'plosive',
      text: '看你想吃什麼',
      reading: 'kàn nǐ xiǎng chī shénme',
      meaningJa: '何食べたい？',
    },
    {
      id: 'zh-t',
      group: 't',
      onsetType: 'plosive',
      text: '天氣真好',
      reading: 'tiānqì zhēn hǎo',
      meaningJa: 'いい天気だね',
    },
    {
      id: 'zh-p',
      group: 'p',
      onsetType: 'plosive',
      text: '平常都做什麼',
      reading: 'píngcháng dōu zuò shénme',
      meaningJa: '普段なにしてるの？',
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
      text: '愛喝咖啡嗎',
      reading: 'ài hē kāfēi ma',
      meaningJa: 'コーヒー好き？',
    },
  ],
};
