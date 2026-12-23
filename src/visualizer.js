/**
 * Hitokoe - High-DPI Canvas visualizer for zoomed 210ms vocal onset curves
 * Flat warm editorial palette (sky blue JP / coral-orange ZH / warm paper).
 */

const SERIF_FONT = '"Hiragino Mincho ProN", "Yu Mincho", "Songti TC", Georgia, serif';

function scoreColor(score) {
  if (score <= 42) return { stroke: '#2fa3dd', fill: 'rgba(47, 163, 221, 0.14)' };
  if (score <= 57) return { stroke: '#68635b', fill: 'rgba(104, 99, 91, 0.12)' };
  return { stroke: '#ee7867', fill: 'rgba(238, 120, 103, 0.14)' };
}

export function drawOnsetGraph(canvas, zoomData, options = {}) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = Math.max(240, Math.round(rect.width || canvas.clientWidth || 320));
  const height = Math.max(120, Math.round(rect.height || canvas.clientHeight || 130));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { top: 20, right: 14, bottom: 26, left: 14 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(0, 0, width, height);

  const startMs = -30;
  const endMs = 180;
  const spanMs = endMs - startMs;

  const xOfMs = (ms) => pad.left + ((ms - startMs) / spanMs) * plotW;
  const yOfEnv = (val) => {
    const clamped = Math.max(0, Math.min(1.12, val));
    return pad.top + plotH - (clamped / 1.12) * plotH;
  };

  ctx.strokeStyle = '#e7e2d8';
  ctx.lineWidth = 1;
  [0, 0.5, 1.0].forEach((lvl) => {
    const y = Math.round(yOfEnv(lvl)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
  });

  const gridTicks = [-30, 0, 50, 100, 150];
  ctx.font = `400 10.5px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  gridTicks.forEach((ms) => {
    const x = Math.round(xOfMs(ms)) + 0.5;
    ctx.save();
    if (ms === 0) {
      ctx.strokeStyle = '#969086';
      ctx.setLineDash([3, 3]);
    } else {
      ctx.strokeStyle = '#e7e2d8';
    }
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = ms === 0 ? '#68635b' : '#969086';
    const label = ms === 0 ? `0ms` : `${ms > 0 ? '+' : ''}${ms}ms`;
    ctx.fillText(label, x, pad.top + plotH + 7);
  });

  if (!zoomData) return;

  const palette = scoreColor(typeof options.score === 'number' ? options.score : 50);

  const riseStartX = xOfMs(zoomData.riseStartMs ?? 0);
  const riseEndX = xOfMs(Math.min(endMs, zoomData.riseEndMs ?? 0));
  if (riseEndX > riseStartX) {
    ctx.fillStyle = palette.fill;
    ctx.fillRect(riseStartX, pad.top, riseEndX - riseStartX, plotH);

    const labelText = `${Math.round(zoomData.riseEndMs)}ms`;
    ctx.font = `600 10px ${SERIF_FONT}`;
    const tw = ctx.measureText(labelText).width;
    const midX = Math.max(
      pad.left + tw / 2 + 4,
      Math.min(width - pad.right - tw / 2 - 4, (riseStartX + riseEndX) / 2)
    );
    ctx.fillStyle = palette.stroke;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(labelText, midX, pad.top - 4);
  }

  if (zoomData.waveform && zoomData.waveform.length > 0) {
    const midY = pad.top + plotH * 0.62;
    const ampH = plotH * 0.34;
    ctx.fillStyle = 'rgba(46, 43, 39, 0.12)';
    const n = zoomData.waveform.length;
    const stepW = Math.max(1, plotW / n);

    for (let i = 0; i < n; i++) {
      const pt = zoomData.waveform[i];
      const x = pad.left + (i / n) * plotW;
      const yTop = midY - pt.max * ampH;
      const yBot = midY - pt.min * ampH;
      ctx.fillRect(x, yTop, stepW + 0.3, Math.max(1, yBot - yTop));
    }
  }

  if (options.referenceZoom && options.referenceZoom.envelope?.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(46, 43, 39, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    options.referenceZoom.envelope.forEach((pt, idx) => {
      const x = xOfMs(pt.tMs);
      const y = yOfEnv(pt.value);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  if (zoomData.envelope && zoomData.envelope.length > 1) {
    ctx.save();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    zoomData.envelope.forEach((pt, idx) => {
      const x = xOfMs(pt.tMs);
      const y = yOfEnv(pt.value);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }
}
