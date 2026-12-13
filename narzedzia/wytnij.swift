// Wycina postać z tła systemową biblioteką Apple Vision (działa lokalnie, nic nie wysyła).
// Użycie: swift wytnij.swift wejscie.png wyjscie.png [--osobno]
// --osobno: dodatkowo zapisuje każdy wykryty obiekt jako wyjscie.png-1.png, -2.png itd.
import CoreImage
import CoreImage.CIFilterBuiltins
import Foundation
import Vision

let args = CommandLine.arguments
guard args.count >= 3, let input = CIImage(contentsOf: URL(fileURLWithPath: args[1])) else { exit(2) }
let handler = VNImageRequestHandler(ciImage: input)
let colors = CGColorSpace(name: CGColorSpace.sRGB)!
func save(_ image: CIImage, _ path: String) throws {
    try CIContext().writePNGRepresentation(of: image, to: URL(fileURLWithPath: path), format: .RGBA8, colorSpace: colors)
}

func foreground() -> CIImage? {
    guard #available(macOS 14.0, *) else { return nil }
    let request = VNGenerateForegroundInstanceMaskRequest()
    guard (try? handler.perform([request])) != nil, let result = request.results?.first,
          let buffer = try? result.generateMaskedImage(ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false)
    else { return nil }
    if args.contains("--osobno") {
        for (n, i) in result.allInstances.enumerated() {
            if let one = try? result.generateMaskedImage(ofInstances: [i], from: handler, croppedToInstancesExtent: true) {
                try? save(CIImage(cvPixelBuffer: one), "\(args[2])-\(n + 1).png")
            }
        }
    }
    return CIImage(cvPixelBuffer: buffer)
}

// Zapas dla starszych komputerów: segmentacja samej osoby
func person() -> CIImage? {
    let request = VNGeneratePersonSegmentationRequest()
    request.qualityLevel = .accurate
    guard (try? handler.perform([request])) != nil, let buffer = request.results?.first?.pixelBuffer else { return nil }
    var mask = CIImage(cvPixelBuffer: buffer)
    mask = mask.transformed(by: CGAffineTransform(scaleX: input.extent.width / mask.extent.width, y: input.extent.height / mask.extent.height))
    let blend = CIFilter.blendWithMask()
    blend.inputImage = input
    blend.backgroundImage = CIImage(color: .clear).cropped(to: input.extent)
    blend.maskImage = mask
    return blend.outputImage
}

guard let cut = foreground() ?? person() else {
    FileHandle.standardError.write("Nie znaleziono postaci na zdjęciu.\n".data(using: .utf8)!)
    exit(1)
}
try save(cut, args[2])
