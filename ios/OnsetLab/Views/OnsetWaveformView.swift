import SwiftUI

struct OnsetWaveformView: View {
    let zoom: OnsetZoomData
    let strokeColor: Color
    var referenceZoom: OnsetZoomData?
    var compact: Bool = false

    var body: some View {
        Canvas { context, size in
            let padTop: CGFloat = compact ? 10 : 14
            let padBottom: CGFloat = compact ? 10 : 22
            let padSide: CGFloat = 10
            let plotW = size.width - padSide * 2
            let plotH = size.height - padTop - padBottom
            let spanMs: Double = 210 // -30ms .. +180ms

            func xOf(_ ms: Double) -> CGFloat {
                padSide + CGFloat((ms + 30.0) / spanMs) * plotW
            }

            func yOf(_ val: Float) -> CGFloat {
                let c = CGFloat(max(0, min(1.12, val)))
                return padTop + plotH - (c / 1.12) * plotH
            }

            // Subtle baseline hairlines
            var baseline = Path()
            baseline.move(to: CGPoint(x: padSide, y: yOf(0)))
            baseline.addLine(to: CGPoint(x: size.width - padSide, y: yOf(0)))
            context.stroke(baseline, with: .color(EditorialTheme.hairline), lineWidth: 1)

            // 0ms onset vertical marker
            var zeroLine = Path()
            zeroLine.move(to: CGPoint(x: xOf(0), y: padTop))
            zeroLine.addLine(to: CGPoint(x: xOf(0), y: padTop + plotH))
            context.stroke(
                zeroLine,
                with: .color(EditorialTheme.muted.opacity(0.45)),
                style: StrokeStyle(lineWidth: 1, dash: [3, 3])
            )

            // Rise / VOT shaded region
            let riseEndX = min(size.width - padSide, xOf(zoom.riseEndMs))
            let riseStartX = xOf(zoom.riseStartMs)
            if riseEndX > riseStartX {
                let rect = CGRect(x: riseStartX, y: padTop, width: riseEndX - riseStartX, height: plotH)
                context.fill(Path(rect), with: .color(strokeColor.opacity(0.10)))
            }

            // Waveform silhouette behind curve
            let n = zoom.waveform.count
            if n > 0 {
                let midY = padTop + plotH * 0.62
                let ampH = plotH * 0.34
                let stepW = max(1, plotW / CGFloat(n))
                for (i, bucket) in zoom.waveform.enumerated() {
                    let x = padSide + (CGFloat(i) / CGFloat(n)) * plotW
                    let yTop = midY - CGFloat(bucket.max) * ampH
                    let yBot = midY - CGFloat(bucket.min) * ampH
                    let bar = CGRect(x: x, y: yTop, width: stepW, height: max(1, yBot - yTop))
                    context.fill(Path(bar), with: .color(EditorialTheme.ink.opacity(0.12)))
                }
            }

            // Reference overlay (dashed)
            if let ref = referenceZoom, ref.envelope.count > 1 {
                var refPath = Path()
                for (i, pt) in ref.envelope.enumerated() {
                    let p = CGPoint(x: xOf(pt.tMs), y: yOf(pt.value))
                    if i == 0 { refPath.move(to: p) } else { refPath.addLine(to: p) }
                }
                context.stroke(
                    refPath,
                    with: .color(EditorialTheme.ink.opacity(0.65)),
                    style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round, dash: [4, 4])
                )
            }

            // Current onset envelope curve
            if zoom.envelope.count > 1 {
                var envPath = Path()
                for (i, pt) in zoom.envelope.enumerated() {
                    let p = CGPoint(x: xOf(pt.tMs), y: yOf(pt.value))
                    if i == 0 { envPath.move(to: p) } else { envPath.addLine(to: p) }
                }
                context.stroke(
                    envPath,
                    with: .color(strokeColor),
                    style: StrokeStyle(lineWidth: compact ? 2.2 : 2.5, lineCap: .round, lineJoin: .round)
                )
            }

            if !compact {
                let labels: [(Double, String)] = [(0, "0ms"), (50, "+50ms"), (100, "+100ms"), (150, "+150ms")]
                for (ms, text) in labels {
                    context.draw(
                        Text(text).font(EditorialTheme.serifFont(size: 10, weight: .regular)).foregroundColor(EditorialTheme.muted),
                        at: CGPoint(x: xOf(ms), y: padTop + plotH + 11)
                    )
                }
            }
        }
        .background(EditorialTheme.paper)
    }
}
