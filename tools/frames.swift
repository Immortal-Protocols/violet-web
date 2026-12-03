// Stills from a screen recording: swift tools/frames.swift <movie> <out dir> <count> [max width]
import AVFoundation
import AppKit
let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1]), out = URL(fileURLWithPath: a[2]), n = Int(a[3]) ?? 12, maxW = a.count > 4 ? CGFloat(Double(a[4]) ?? 900) : 900
try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
let asset = AVURLAsset(url: url), gen = AVAssetImageGenerator(asset: asset)
gen.appliesPreferredTrackTransform = true
gen.requestedTimeToleranceBefore = CMTime(seconds: 0.05, preferredTimescale: 600)
gen.requestedTimeToleranceAfter = CMTime(seconds: 0.05, preferredTimescale: 600)
gen.maximumSize = CGSize(width: maxW, height: maxW * 3)
let dur = CMTimeGetSeconds(asset.duration)
for i in 0..<n {
  let t = dur * (Double(i) + 0.5) / Double(n)
  do {
    let cg = try gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil)
    let rep = NSBitmapImageRep(cgImage: cg)
    let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.72])!
    try data.write(to: out.appendingPathComponent(String(format: "%03d.jpg", i)))
  } catch { print("frame", i, "failed:", error.localizedDescription) }
}
print(url.lastPathComponent, String(format: "%.1f s", dur), n, "frames")
