import Foundation
import Vision
import CoreImage
// lift <in.png> <out.png> : keeps the foreground objects of a crop, on-device
let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1])
let handler = VNImageRequestHandler(url: url)
let req = VNGenerateForegroundInstanceMaskRequest()
do {
  try handler.perform([req])
  guard let r = req.results?.first else { print("none \(a[1])"); exit(0) }
  let buf = try r.generateMaskedImage(ofInstances: r.allInstances, from: handler, croppedToInstancesExtent: false)
  let img = CIImage(cvPixelBuffer: buf)
  try CIContext().writePNGRepresentation(of: img, to: URL(fileURLWithPath: a[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
} catch { print("error \(error)"); exit(1) }
