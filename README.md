# OnsetLab

日本語と中国語（台湾華語）の発声の立ち上がり（声門起音）および破裂音・有気音（VOT）の違いを可視化・比較できる Web プロトタイプです。

- 外部ライブラリ・ビルド不要（Pure HTML / CSS / ES Modules）
- 音声はブラウザ内だけで解析され、外部サーバーへ送信されません
- 日本語 / 繁體中文（台湾華語）のワンタップ切り替え対応
- 1タップで 5 フレーズを連続測定（`k / t / p / ch` ＋ 母音）
- 結果カードの 1 枚画像（1080x1350 PNG）をその場で表示し、シェア / 保存・リンクコピーが可能
- お手本セット保存によるスコア差・拡大波形オーバーレイ比較と `0.5x` スロー再生に対応

## ローカルで動かす

```bash
python3 -m http.server 8766
```

ブラウザで `http://localhost:8766` を開きます。  
マイク API は `localhost` または `https://` のみで動作します。

## 自動テスト

```bash
node --test tests/analyzer.test.mjs
```

## 構成

- `index.html` / `styles.css` — モバイルファースト UI（絵文字なし・単色 SVG アイコン）
- `src/analyzer.js` — 二系統解析エンジン（母音起音 / 破裂音 VOT・有気時間）
- `src/audio.js` — Web Audio API ハンズフリー連続録音（180ms プリロールバッファ・自動停止 VAD・再生）
- `src/visualizer.js` — 高解像度 Canvas 拡大波形グラフ・お手本オーバーレイ
- `src/shareCard.js` — 4:5 PNG シェアカード生成
- `src/i18n.js` — 日本語 / 繁體中文 テキスト辞書
- `src/prompts.js` — 日本語モード / 中国語モードの 5 フレーズセット
- `src/app.js` — 画面状態・イベント連携
- `tests/analyzer.test.mjs` — 解析ロジックのユニットテスト（12件）

## 今後の iOS アプリ化（SwiftUI）メモ

`src/analyzer.js` は外部依存のない純粋な DSP ロジックとして分離してあるため、精度検証とチューニングが固まったら Swift に移植し、`AVAudioEngine` ＋ SwiftUI `Canvas` でネイティブ iOS アプリへ移行できます。
