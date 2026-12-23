/**
 * OnsetLab - High-DPI Canvas visualizer for zoomed 210ms vocal onset curves
 */

function scoreColor(score) {
  if (score <= 45) return { stroke: '#0ea5e9', fill: 'rgba(14, 165, 233, 0.14)' }; // Soft / Sky blue
  if (score <= 59) return { stroke: '#475569', fill: 'rgba(71, 85, 105, 0.12)' }; // Mid / Slate
  return { stroke: '#fb6f5c', fill: 'rgba(251, 111, 92, 0.14)' }; // Tight / Bright coral
}

/**
 * Draw zoomed vocal onset graph on a canvas element.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {object | null} zoomData - result.zoom from analyzeOnset
 * @param {{
 *   score?: number,
 *   referenceZoom?: object | null,
 *   startLabel?: string,
 *   emptyLabel?: string,
 * }} [options]
 */
export function drawOnsetGraph(canvas, zoomData, options = {}) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = Math.max(240, Math.round(rect.width || canvas.clientWidth || 320));
  const height = Math.max(150, Math.round(rect.height || canvas.clientHeight || 190));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { top: 24, right: 14, bottom: 28, left: 14 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  // Subtle background panel
  ctx.fillStyle = '#f8f9fb';
  ctx.fillRect(0, 0, width, height);

  const startMs = -30;
  const endMs = 180;
  const spanMs = endMs - startMs;

  const xOfMs = (ms) => pad.left + ((ms - startMs) / spanMs) * plotW;
  const yOfEnv = (val) => {
    const clamped = Math.max(0, Math.min(1.12, val));
    return pad.top + plotH - (clamped / 1.12) * plotH;
  };

  // Horizontal subtle baseline guides
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1;
  [0, 0.5, 1.0].forEach((lvl) => {
    const y = Math.round(yOfEnv(lvl)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
  });

  // Vertical time grid lines
  const gridTicks = [-30, 0, 50, 100, 150];
  ctx.font = '11px -apple-system, BlinkMacSystemFont, "Hiragino Sans", "PingFang TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  gridTicks.forEach((ms) => {
    const x = Math.round(xOfMs(ms)) + 0.5;
    ctx.save();
    if (ms === 0) {
      ctx.strokeStyle = '#9ca3af';
      ctx.setLineDash([3, 3]);
    } else {
      ctx.strokeStyle = '#e5e7eb';
    }
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = ms === 0 ? '#334155' : '#64748b';
    const label = ms === 0 ? `0ms (${options.startLabel || '開始'})` : `${ms > 0 ? '+' : ''}${ms}ms`;
    ctx.fillText(label, x, pad.top + plotH + 8);
  });

  if (!zoomData) {
    // Empty placeholder wave guide
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Hiragino Sans", "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.emptyLabel || 'No recording yet', width / 2, pad.top + plotH / 2);
    return;
  }

  const palette = scoreColor(typeof options.score === 'number' ? options.score : 50);

  // 1. Rise zone highlight (0ms -> riseEndMs)
  const riseStartX = xOfMs(zoomData.riseStartMs ?? 0);
  const riseEndX = xOfMs(Math.min(endMs, zoomData.riseEndMs ?? 0));
  if (riseEndX > riseStartX) {
    ctx.fillStyle = palette.fill;
    ctx.fillRect(riseStartX, pad.top, riseEndX - riseStartX, plotH);

    // Millisecond pill label above the rise zone
    const labelText = `${Math.round(zoomData.riseEndMs)}ms`;
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Hiragino Sans", "PingFang TC", sans-serif';
    const tw = ctx.measureText(labelText).width;
    const midX = Math.max(pad.left + tw / 2 + 4, Math.min(width - pad.right - tw / 2 - 4, (riseStartX + riseEndX) / 2));
    ctx.fillStyle = palette.stroke;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(labelText, midX, pad.top - 5);
  }

  // 2. Waveform silhouette behind main curve
  if (zoomData.waveform && zoomData.waveform.length > 0) {
    const midY = pad.top + plotH * 0.62;
    const ampH = plotH * 0.34;
    ctx.fillStyle = 'rgba(100, 116, 139, 0.17)';
    const n = zoomData.waveform.length;
    const stepW = Math.max(1, plotW / n);

    for (let i = 0; i < n; i++) {
      const pt = zoomData.waveform[i];
      const x = pad.left + (i / n) * plotW;
      const yTop = midY - pt.max * ampH;
      const yBot = midY - pt.min * ampH;
      const h = Math.max(1, yBot - yTop);
      ctx.fillRect(x, yTop, stepW + 0.3, h);
    }
  }

  // 3. Reference overlay envelope (dashed line)
  if (options.referenceZoom && options.referenceZoom.envelope?.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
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

  // 4. Current onset envelope curve (smooth, bold)
  if (zoomData.envelope && zoomData.envelope.length > 1) {
    ctx.save();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 3;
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

  // Marker dot at riseEndMs
  const dotPt = zoomData.envelope?.find((p) => p.tMs >= (zoomData.riseEndMs ?? 0));
  if (dotPt) {
    ctx.beginPath();
    ctx.arc(xOfMs(dotPt.tMs), yOfEnv(dotPt.value), 4.5, 0, Math.PI * 2);
    ctx.fillStyle = palette.stroke;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
}
