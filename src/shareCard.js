/**
 * Hitokoe - Plan B Editorial 4:5 (1080x1350) Share Poster PNG Generator
 * Zero %, zero gradients, zero emojis. Clear Count + Rank + Verdict table.
 */

const SERIF_FONT = '"Hiragino Mincho ProN", "Yu Mincho", "Songti TC", Georgia, serif';
const SANS_FONT =
  '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "PingFang TC", sans-serif';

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

function verdictColor(verdict, mode) {
  const accent = mode === 'ja' ? '#2fa3dd' : '#ee7867';
  const other = mode === 'ja' ? '#ee7867' : '#2fa3dd';
  if (verdict === 'clear') return accent;
  if (verdict === 'close') return '#68635b';
  return other;
}

function rankColor(rank, mode) {
  const accent = mode === 'ja' ? '#2fa3dd' : '#ee7867';
  const other = mode === 'ja' ? '#ee7867' : '#2fa3dd';
  if (rank === 'S' || rank === 'A') return accent;
  if (rank === 'B') return '#68635b';
  return other;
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

function formatToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

export async function generateShareCard(payload) {
  const {
    mode,
    packTitle,
    clearCount,
    total,
    rank,
    avgTightness,
    tierLabel,
    insight,
    takes,
    bestIndex,
    watchIndex,
    progressBadge,
    refCompareText,
    dict,
  } = payload;

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const accent = mode === 'ja' ? '#2fa3dd' : '#ee7867';
  const accentTint = mode === 'ja' ? '#eaf6fc' : '#fdf0ed';
  const rColor = rankColor(rank, mode);

  // Warm paper background
  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(0, 0, W, H);

  const padX = 72;
  const innerW = W - padX * 2;

  // Top hairline metadata
  ctx.font = `600 30px ${SANS_FONT}`;
  ctx.fillStyle = '#2e2b27';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(mode === 'ja' ? dict.shareModeJa : dict.shareModeZh, padX, 82);

  ctx.font = `500 26px ${SANS_FONT}`;
  ctx.fillStyle = '#969086';
  ctx.textAlign = 'right';
  ctx.fillText(packTitle || '', W - padX, 82);

  ctx.fillStyle = '#2e2b27';
  ctx.fillRect(padX, 118, innerW, 3);

  // Score label
  ctx.font = `500 28px ${SANS_FONT}`;
  ctx.fillStyle = '#969086';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(mode === 'ja' ? dict.scoreLabelJa : dict.scoreLabelZh, padX, 152);

  // Hero left: 4 / 5 クリア (Mincho)
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 186px ${SERIF_FONT}`;
  ctx.fillStyle = '#2e2b27';
  const numStr = String(clearCount);
  ctx.fillText(numStr, padX, 342);
  const numW = ctx.measureText(numStr).width;

  ctx.font = `400 72px ${SERIF_FONT}`;
  ctx.fillStyle = '#969086';
  const denomStr = ` / ${total}`;
  ctx.fillText(denomStr, padX + numW, 338);
  const denomW = ctx.measureText(denomStr).width;

  ctx.font = `600 34px ${SANS_FONT}`;
  ctx.fillStyle = '#68635b';
  ctx.fillText(dict.clearCountUnit, padX + numW + denomW + 18, 334);

  // Hero right: Framed Rank Badge (S/A/B/C) + tier label
  ctx.font = `600 94px ${SERIF_FONT}`;
  const rankW = ctx.measureText(rank).width;
  ctx.font = `500 26px ${SANS_FONT}`;
  const prefixW = ctx.measureText(dict.rankPrefix).width;
  const badgeW = prefixW + rankW + 84;
  const badgeH = 126;
  const badgeX = W - padX - badgeW;
  const badgeY = 198;

  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 22);
  ctx.fillStyle = accentTint;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = rColor;
  ctx.stroke();

  ctx.font = `500 26px ${SANS_FONT}`;
  ctx.fillStyle = '#969086';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(dict.rankPrefix, badgeX + 30, badgeY + badgeH / 2 + 4);

  ctx.font = `600 94px ${SERIF_FONT}`;
  ctx.fillStyle = rColor;
  ctx.textAlign = 'right';
  ctx.fillText(rank, badgeX + badgeW - 30, badgeY + badgeH / 2 + 6);

  ctx.font = `600 30px ${SANS_FONT}`;
  ctx.fillStyle = rColor;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(tierLabel, W - padX, badgeY + badgeH + 18);

  const highlightNote = progressBadge || refCompareText;
  let meterY = 432;
  if (highlightNote) {
    ctx.font = `600 28px ${SANS_FONT}`;
    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(highlightNote, padX, 378);
    meterY = 458;
  }

  // Spectrum meter (hairline + diamond)
  ctx.font = `500 28px ${SANS_FONT}`;
  ctx.fillStyle = '#969086';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(dict.meterLeft, padX, meterY - 14);
  ctx.textAlign = 'right';
  ctx.fillText(dict.meterRight, W - padX, meterY - 14);

  ctx.fillStyle = '#dfd9ce';
  ctx.fillRect(padX, meterY, innerW, 5);

  const zoneW = innerW * 0.45;
  const zoneX = mode === 'ja' ? padX : padX + innerW - zoneW;
  ctx.fillStyle = accent;
  ctx.fillRect(zoneX, meterY - 2, zoneW, 9);

  const clamped = Math.max(4, Math.min(96, avgTightness));
  const dx = padX + (clamped / 100) * innerW;
  ctx.save();
  ctx.translate(dx, meterY + 2);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = accent;
  ctx.fillRect(-15, -15, 30, 30);
  ctx.restore();

  // Divider before 5-phrase verdict table
  let rowY = meterY + 56;
  ctx.fillStyle = '#e7e2d8';
  ctx.fillRect(padX, rowY, innerW, 2);

  const rowH = 88;
  takes.forEach((take, idx) => {
    const cyRow = rowY + rowH / 2;
    const vColor = verdictColor(take.verdict, mode);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 34px ${SANS_FONT}`;
    ctx.fillStyle = '#2e2b27';
    ctx.fillText(take.displayText, padX, cyRow);

    const textW = ctx.measureText(take.displayText).width;
    if (idx === bestIndex && take.verdict === 'clear') {
      ctx.font = `600 22px ${SANS_FONT}`;
      ctx.fillStyle = accent;
      ctx.fillText(mode === 'ja' ? dict.summaryBestJa : dict.summaryBestZh, padX + textW + 20, cyRow + 1);
    } else if (idx === watchIndex && take.verdict !== 'clear') {
      ctx.font = `600 22px ${SANS_FONT}`;
      ctx.fillStyle = '#969086';
      ctx.fillText(mode === 'ja' ? dict.summaryWatchJa : dict.summaryWatchZh, padX + textW + 20, cyRow + 1);
    }

    ctx.font = `600 36px ${SERIF_FONT}`;
    ctx.fillStyle = vColor;
    ctx.textAlign = 'right';
    ctx.fillText(take.verdictLabel, W - padX, cyRow + 2);

    rowY += rowH;
    if (idx < takes.length - 1) {
      ctx.fillStyle = '#e7e2d8';
      ctx.fillRect(padX, rowY, innerW, 2);
    }
  });

  // Representative onset curve box
  const curveTake = takes[bestIndex] || takes[0];
  const boxY = rowY + 34;
  const boxH = 152;
  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(padX, boxY, innerW, boxH);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e7e2d8';
  ctx.strokeRect(padX, boxY, innerW, boxH);

  if (curveTake?.result?.zoom?.envelope?.length > 1) {
    const env = curveTake.result.zoom.envelope;
    const pLeft = padX + 26;
    const pRight = W - padX - 26;
    const pTop = boxY + 26;
    const pBot = boxY + boxH - 26;
    const spanMs = 210;

    ctx.save();
    ctx.strokeStyle = '#e7e2d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pLeft, pBot);
    ctx.lineTo(pRight, pBot);
    ctx.stroke();

    ctx.strokeStyle = verdictColor(curveTake.verdict, mode);
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    env.forEach((pt, i) => {
      const x = pLeft + ((pt.tMs + 30) / spanMs) * (pRight - pLeft);
      const val = Math.max(0, Math.min(1.12, pt.value));
      const y = pBot - (val / 1.12) * (pBot - pTop);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Coaching insight (max 2 lines) with guaranteed clearance
  ctx.font = `400 30px ${SANS_FONT}`;
  ctx.fillStyle = '#68635b';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, insight, innerW);
  const insightY = boxY + boxH + 34;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, padX, insightY + i * 44);
  });

  // Footer
  ctx.fillStyle = '#e7e2d8';
  ctx.fillRect(padX, H - 108, innerW, 2);

  ctx.font = `500 26px ${SANS_FONT}`;
  ctx.fillStyle = '#969086';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(dict.shareFooter, padX, H - 56);

  ctx.font = `400 26px ${SERIF_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(formatToday(), W - padX, H - 56);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const dataUrl = canvas.toDataURL('image/png');
  return { blob, dataUrl };
}
