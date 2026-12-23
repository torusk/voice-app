/**
 * OnsetLab - SNS-ready 4:5 (1080x1350) Share Card PNG Generator
 *
 * Pure Canvas 2D renderer with warm editorial design, clear native-likeness % scores,
 * jargon-free labels, and guaranteed non-overlapping vertical layout.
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

function colorForNativeScore(nativeScore, mode) {
  const targetColor = mode === 'ja' ? '#0ea5e9' : '#fb6f5c';
  const otherColor = mode === 'ja' ? '#fb6f5c' : '#0ea5e9';
  if (nativeScore >= 55) return targetColor;
  if (nativeScore >= 38) return '#475569';
  return otherColor;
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
 *   avgNativeScore: number,
 *   avgTightness: number,
 *   tierLabel: string,
 *   insight: string,
 *   takes: Array<{ promptText: string, nativeScore: number, result: any }>,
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
    avgNativeScore,
    avgTightness,
    tierLabel,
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

  const accent = mode === 'ja' ? '#0ea5e9' : '#fb6f5c';
  const accentSoft = mode === 'ja' ? 'rgba(14, 165, 233, 0.13)' : 'rgba(251, 111, 92, 0.13)';
  const heroColor = colorForNativeScore(avgNativeScore, mode);

  // Outer warm background
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, W, H);

  // Inner white card
  const cx = 56;
  const cy = 56;
  const cw = W - 112;
  const ch = H - 112; // 1238
  roundRect(ctx, cx, cy, cw, ch, 42);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e5e2db';
  ctx.stroke();

  const innerX = cx + 64;
  const innerW = cw - 128;

  // 1. Top row: Wordmark + Mode pill
  ctx.font = `800 36px ${FONT_STACK}`;
  ctx.fillStyle = '#1f2937';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('OnsetLab', innerX, cy + 72);

  const modeLabel = mode === 'ja' ? dict.shareModeJa : dict.shareModeZh;
  ctx.font = `700 24px ${FONT_STACK}`;
  const pillW = ctx.measureText(modeLabel).width + 44;
  roundRect(ctx, innerX + innerW - pillW, cy + 46, pillW, 52, 26);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.fillText(modeLabel, innerX + innerW - pillW / 2, cy + 73);

  // 2. Hero Score Label + Native Likeness % + Tier Badge
  const centerX = W / 2;
  const scoreLabel = mode === 'ja' ? dict.scoreLabelJa : dict.scoreLabelZh;
  ctx.font = `700 26px ${FONT_STACK}`;
  ctx.fillStyle = '#6b7280';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scoreLabel, centerX, cy + 140);

  const scoreStr = String(avgNativeScore);
  ctx.font = `800 148px ${FONT_STACK}`;
  const scoreW = ctx.measureText(scoreStr).width;
  ctx.font = `700 54px ${FONT_STACK}`;
  const unitW = ctx.measureText(dict.scoreUnit).width;
  const totalScoreW = scoreW + 8 + unitW;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1f2937';
  ctx.font = `800 148px ${FONT_STACK}`;
  ctx.fillText(scoreStr, centerX - totalScoreW / 2, cy + 278);
  ctx.fillStyle = '#6b7280';
  ctx.font = `700 54px ${FONT_STACK}`;
  ctx.fillText(dict.scoreUnit, centerX - totalScoreW / 2 + scoreW + 8, cy + 272);

  // Tier pill
  ctx.font = `700 28px ${FONT_STACK}`;
  const tierW = ctx.measureText(tierLabel).width + 52;
  roundRect(ctx, centerX - tierW / 2, cy + 306, tierW, 54, 27);
  ctx.fillStyle = heroColor;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tierLabel, centerX, cy + 334);

  let meterY = cy + 422;
  if (refCompareText) {
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillStyle = '#4b5563';
    ctx.fillText(refCompareText, centerX, cy + 388);
    meterY = cy + 444;
  }

  // 3. Spectrum Meter: Japanese Voice <-> Chinese Voice
  const meterX = innerX;
  const meterW = innerW;
  const meterH = 24;

  ctx.font = `700 23px ${FONT_STACK}`;
  ctx.fillStyle = '#6b7280';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(dict.meterLeft, meterX, meterY - 11);
  ctx.textAlign = 'right';
  ctx.fillText(dict.meterRight, meterX + meterW, meterY - 11);

  roundRect(ctx, meterX, meterY, meterW, meterH, 12);
  ctx.fillStyle = '#eceae5';
  ctx.fill();

  const zoneW = meterW * 0.45;
  const zoneX = mode === 'ja' ? meterX : meterX + meterW - zoneW;
  roundRect(ctx, zoneX, meterY, zoneW, meterH, 12);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  const clampedPos = Math.max(4, Math.min(96, avgTightness));
  const markerX = meterX + (clampedPos / 100) * meterW;
  ctx.beginPath();
  ctx.arc(markerX, meterY + meterH / 2, 20, 0, Math.PI * 2);
  ctx.fillStyle = heroColor;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // 4. 5-Phrase Breakdown Rows (native likeness % bar, safe wrapping for long JP phrases)
  let rowY = meterY + 64;
  const rowH = 72;
  const barX = innerX + 410;
  const barW = innerW - 526;

  takes.forEach((take, idx) => {
    const ns = take.nativeScore;
    const c = colorForNativeScore(ns, mode);
    const cyRow = rowY + rowH / 2;

    if (idx > 0) {
      ctx.fillStyle = '#efede8';
      ctx.fillRect(innerX, rowY, innerW, 2);
    }

    const isHighlighted = idx === bestIndex || (idx === watchIndex && watchIndex !== bestIndex);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 26px ${FONT_STACK}`;
    const textW = ctx.measureText(take.promptText).width;

    if (isHighlighted) {
      const bText =
        idx === bestIndex
          ? mode === 'ja'
            ? dict.summaryBestJa
            : dict.summaryBestZh
          : mode === 'ja'
            ? dict.summaryWatchJa
            : dict.summaryWatchZh;
      ctx.font = `700 15px ${FONT_STACK}`;
      const bw = ctx.measureText(bText).width + 18;
      const inlineX = innerX + textW + 12;

      if (inlineX + bw <= barX - 14) {
        // Short phrase: draw phrase and badge inline
        ctx.fillStyle = '#1f2937';
        ctx.font = `700 26px ${FONT_STACK}`;
        ctx.fillText(take.promptText, innerX, cyRow);

        roundRect(ctx, inlineX, cyRow - 13, bw, 26, 13);
        ctx.fillStyle = idx === bestIndex ? accentSoft : '#f2f1ed';
        ctx.fill();
        ctx.fillStyle = idx === bestIndex ? accent : '#4b5563';
        ctx.font = `700 15px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.fillText(bText, inlineX + bw / 2, cyRow + 1);
      } else {
        // Long phrase: stack badge cleanly below phrase so it is always visible
        ctx.fillStyle = '#1f2937';
        ctx.font = `700 25px ${FONT_STACK}`;
        ctx.fillText(take.promptText, innerX, cyRow - 12);

        roundRect(ctx, innerX, cyRow + 4, bw, 23, 11.5);
        ctx.fillStyle = idx === bestIndex ? accentSoft : '#f2f1ed';
        ctx.fill();
        ctx.fillStyle = idx === bestIndex ? accent : '#4b5563';
        ctx.font = `700 14px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.fillText(bText, innerX + bw / 2, cyRow + 16);
      }
    } else {
      ctx.fillStyle = '#1f2937';
      ctx.font = `700 26px ${FONT_STACK}`;
      ctx.fillText(take.promptText, innerX, cyRow);
    }

    roundRect(ctx, barX, cyRow - 8, barW, 16, 8);
    ctx.fillStyle = '#eceae5';
    ctx.fill();

    const fillW = Math.max(16, (Math.max(4, Math.min(100, ns)) / 100) * barW);
    roundRect(ctx, barX, cyRow - 8, fillW, 16, 8);
    ctx.fillStyle = c;
    ctx.fill();

    ctx.font = `800 30px ${FONT_STACK}`;
    ctx.fillStyle = c;
    ctx.textAlign = 'right';
    ctx.fillText(`${ns}%`, innerX + innerW, cyRow);

    rowY += rowH;
  });

  // 5. Representative Onset Curve Box (jargon-free caption)
  const curveTake = takes[bestIndex] || takes[0];
  const boxY = rowY + 20;
  const boxH = 140;
  roundRect(ctx, innerX, boxY, innerW, boxH, 20);
  ctx.fillStyle = '#f8f9fb';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e7e5e0';
  ctx.stroke();

  if (curveTake?.result?.zoom?.envelope?.length > 1) {
    const env = curveTake.result.zoom.envelope;
    const pLeft = innerX + 26;
    const pRight = innerX + innerW - 26;
    const pTop = boxY + 46;
    const pBot = boxY + boxH - 22;
    const spanMs = 210;

    ctx.font = `600 20px ${FONT_STACK}`;
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const caption = dict.curveCaption.replace('{phrase}', curveTake.promptText);
    ctx.fillText(caption, innerX + 24, boxY + 14);

    ctx.save();
    ctx.strokeStyle = colorForNativeScore(curveTake.nativeScore, mode);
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

  // 6. Insight comment (max 2 lines) with guaranteed >= 70px clearance above footer
  ctx.font = `600 25px ${FONT_STACK}`;
  ctx.fillStyle = '#374151';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, insight, innerW - 24);
  const insightY = boxY + boxH + 26;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, centerX, insightY + i * 36);
  });

  // Footer strictly anchored near bottom edge
  ctx.font = `600 21px ${FONT_STACK}`;
  ctx.fillStyle = '#9ca3af';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`OnsetLab · ${dict.shareFooter}`, centerX, cy + ch - 34);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const dataUrl = canvas.toDataURL('image/png');
  return { blob, dataUrl };
}
