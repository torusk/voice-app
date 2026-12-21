/**
 * OnsetLab - SNS-ready 4:5 (1080x1350) Share Card PNG Generator
 *
 * Pure Canvas 2D renderer with zero external dependencies and warm editorial design.
 */

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "PingFang TC", "Noto Sans TC", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function colorForScore(score) {
  if (score <= 45) return '#0d9488';
  if (score <= 59) return '#475569';
  return '#dc4f44';
}

function wrapText(ctx, text, maxWidth) {
  const chars = Array.from(text || '');
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

/**
 * Render a 1080x1350 PNG share card for X / Instagram.
 *
 * @param {{
 *   mode: 'ja' | 'zh',
 *   avgScore: number,
 *   typeLabel: string,
 *   insight: string,
 *   takes: Array<{ promptText: string, result: any }>,
 *   bestIndex: number,
 *   watchIndex: number,
 *   refCompareText?: string,
 *   dict: Record<string, string>,
 * }} payload
 * @returns {Promise<{ blob: Blob, dataUrl: string }>}
 */
export async function generateShareCard(payload) {
  const {
    mode,
    avgScore,
    typeLabel,
    insight,
    takes,
    bestIndex,
    watchIndex,
    refCompareText,
    dict,
  } = payload;

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const accent = mode === 'ja' ? '#0d9488' : '#dc4f44';
  const accentSoft = mode === 'ja' ? 'rgba(13, 148, 136, 0.13)' : 'rgba(220, 79, 68, 0.12)';
  const scoreColor = colorForScore(avgScore);

  // Outer warm background
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, W, H);

  // Inner white editorial card
  const cx = 56;
  const cy = 56;
  const cw = W - 112;
  const ch = H - 112;
  roundRect(ctx, cx, cy, cw, ch, 42);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e5e2db';
  ctx.stroke();

  const innerX = cx + 64;
  const innerW = cw - 128;

  // 1. Top row: Wordmark + Mode pill
  ctx.font = `800 38px ${FONT_STACK}`;
  ctx.fillStyle = '#1f2937';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('OnsetLab', innerX, cy + 84);

  const modeLabel = mode === 'ja' ? dict.shareModeJa : dict.shareModeZh;
  ctx.font = `700 26px ${FONT_STACK}`;
  const pillW = ctx.measureText(modeLabel).width + 48;
  roundRect(ctx, innerX + innerW - pillW, cy + 56, pillW, 56, 28);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.fillText(modeLabel, innerX + innerW - pillW / 2, cy + 85);

  // 2. Hero Score + Type Pill
  const scoreCenterX = W / 2;
  ctx.font = `800 162px ${FONT_STACK}`;
  const scoreStr = String(avgScore);
  const scoreW = ctx.measureText(scoreStr).width;
  ctx.font = `700 42px ${FONT_STACK}`;
  const unitW = ctx.measureText(dict.scoreUnit).width;
  const totalScoreW = scoreW + 12 + unitW;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1f2937';
  ctx.font = `800 162px ${FONT_STACK}`;
  ctx.fillText(scoreStr, scoreCenterX - totalScoreW / 2, cy + 292);
  ctx.fillStyle = '#6b7280';
  ctx.font = `700 42px ${FONT_STACK}`;
  ctx.fillText(dict.scoreUnit, scoreCenterX - totalScoreW / 2 + scoreW + 12, cy + 286);

  // Type pill
  ctx.font = `700 30px ${FONT_STACK}`;
  const tW = ctx.measureText(typeLabel).width + 52;
  roundRect(ctx, scoreCenterX - tW / 2, cy + 322, tW, 60, 30);
  ctx.fillStyle = scoreColor;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(typeLabel, scoreCenterX, cy + 353);

  let meterY = cy + 448;
  if (refCompareText) {
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillStyle = '#4b5563';
    ctx.fillText(refCompareText, scoreCenterX, cy + 414);
    meterY = cy + 468;
  }

  // 3. Flat Soft <-> Tight Meter
  const meterX = innerX;
  const meterW = innerW;
  const meterH = 26;

  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillStyle = '#6b7280';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(dict.meterSoft, meterX, meterY - 12);
  ctx.textAlign = 'right';
  ctx.fillText(dict.meterTight, meterX + meterW, meterY - 12);

  roundRect(ctx, meterX, meterY, meterW, meterH, 13);
  ctx.fillStyle = '#eceae5';
  ctx.fill();

  const zoneW = meterW * 0.45;
  const zoneX = mode === 'ja' ? meterX : meterX + meterW - zoneW;
  roundRect(ctx, zoneX, meterY, zoneW, meterH, 13);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  const clamped = Math.max(4, Math.min(96, avgScore));
  const markerX = meterX + (clamped / 100) * meterW;
  ctx.beginPath();
  ctx.arc(markerX, meterY + meterH / 2, 22, 0, Math.PI * 2);
  ctx.fillStyle = scoreColor;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // 4. 5-Phrase Breakdown Rows
  let rowY = meterY + 86;
  const rowH = 74;
  const barX = innerX + 330;
  const barW = innerW - 430;

  takes.forEach((take, idx) => {
    const s = take.result.tightnessScore;
    const c = colorForScore(s);
    const cyRow = rowY + rowH / 2;

    // Subtle divider
    if (idx > 0) {
      ctx.fillStyle = '#efede8';
      ctx.fillRect(innerX, rowY, innerW, 2);
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1f2937';
    ctx.font = `700 32px ${FONT_STACK}`;
    ctx.fillText(take.promptText, innerX, cyRow);

    // Mini badge for best / watch
    if (idx === bestIndex || (idx === watchIndex && watchIndex !== bestIndex)) {
      const textW = ctx.measureText(take.promptText).width;
      const bText =
        idx === bestIndex
          ? mode === 'ja'
            ? dict.summaryBestJa
            : dict.summaryBestZh
          : mode === 'ja'
            ? dict.summaryWatchJa
            : dict.summaryWatchZh;
      ctx.font = `700 18px ${FONT_STACK}`;
      const bw = ctx.measureText(bText).width + 20;
      const bx = Math.min(innerX + textW + 14, barX - bw - 14);
      if (bx > innerX + 40) {
        roundRect(ctx, bx, cyRow - 16, bw, 32, 16);
        ctx.fillStyle = idx === bestIndex ? accentSoft : '#f2f1ed';
        ctx.fill();
        ctx.fillStyle = idx === bestIndex ? accent : '#4b5563';
        ctx.textAlign = 'center';
        ctx.fillText(bText, bx + bw / 2, cyRow + 1);
      }
    }

    // Score bar
    roundRect(ctx, barX, cyRow - 8, barW, 16, 8);
    ctx.fillStyle = '#eceae5';
    ctx.fill();

    const fillW = Math.max(16, (Math.max(4, Math.min(100, s)) / 100) * barW);
    roundRect(ctx, barX, cyRow - 8, fillW, 16, 8);
    ctx.fillStyle = c;
    ctx.fill();

    // Numeric score
    ctx.font = `800 34px ${FONT_STACK}`;
    ctx.fillStyle = c;
    ctx.textAlign = 'right';
    ctx.fillText(String(s), innerX + innerW, cyRow);

    rowY += rowH;
  });

  // 5. Representative Onset Curve Box
  const curveTake = takes[bestIndex] || takes[0];
  const boxY = rowY + 34;
  const boxH = 178;
  roundRect(ctx, innerX, boxY, innerW, boxH, 22);
  ctx.fillStyle = '#f8f9fb';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e7e5e0';
  ctx.stroke();

  if (curveTake?.result?.zoom?.envelope?.length > 1) {
    const env = curveTake.result.zoom.envelope;
    const pLeft = innerX + 28;
    const pRight = innerX + innerW - 28;
    const pTop = boxY + 46;
    const pBot = boxY + boxH - 28;
    const spanMs = 210;

    ctx.font = `600 21px ${FONT_STACK}`;
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const aspMs = curveTake.result.metrics.aspirationMs || 0;
    const metricLabel =
      curveTake.result.onsetType === 'plosive' && aspMs > 0
        ? `${curveTake.promptText}  (VOT ${Math.round(aspMs)}ms / ${Math.round(curveTake.result.metrics.riseTimeMs)}ms)`
        : `${curveTake.promptText}  (${Math.round(curveTake.result.metrics.riseTimeMs)}ms)`;
    ctx.fillText(metricLabel, innerX + 26, boxY + 14);

    ctx.save();
    ctx.strokeStyle = colorForScore(curveTake.result.tightnessScore);
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    env.forEach((pt, idx) => {
      const x = pLeft + ((pt.tMs + 30) / spanMs) * (pRight - pLeft);
      const val = Math.max(0, Math.min(1.12, pt.value));
      const y = pBot - (val / 1.12) * (pBot - pTop);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // 6. Insight + Footer
  ctx.font = `600 26px ${FONT_STACK}`;
  ctx.fillStyle = '#374151';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, insight, innerW - 20);
  const insightY = boxY + boxH + 34;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, W / 2, insightY + i * 38);
  });

  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillStyle = '#9ca3af';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`OnsetLab · ${dict.shareFooter}`, W / 2, cy + ch - 42);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const dataUrl = canvas.toDataURL('image/png');
  return { blob, dataUrl };
}
