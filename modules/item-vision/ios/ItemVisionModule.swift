// Free, on-device guess of what is in an item photo.
// - Every iPhone: Vision's built-in image classifier gives labels like "sneaker".
// - iOS 27+ with Apple Intelligence on: Apple's on-device model looks at the photo and
//   suggests a name, type, brand (only if visible) and a short description.
// Anything that fails returns fewer fields; the app then just lets the user type.
import ExpoModulesCore
import UIKit
import Vision
#if canImport(FoundationModels)
import FoundationModels
#endif

public class ItemVisionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ItemVision")

    AsyncFunction("identify") { (uri: URL) async -> [String: Any] in
      guard let image = loadImage(uri) else { return [:] }
      var out: [String: Any] = ["labels": classify(image)]
      #if canImport(FoundationModels)
      if #available(iOS 27.0, *) {
        if let guess = await describe(image) {
          out["guess"] = guess
        }
      }
      #endif
      return out
    }
  }
}

private func loadImage(_ uri: URL) -> CGImage? {
  let path = uri.isFileURL ? uri.path : uri.absoluteString
  guard let ui = UIImage(contentsOfFile: path) else { return nil }
  // Downscale big photos: both models work at small sizes and this keeps memory low.
  let maxSide: CGFloat = 1024
  let size = ui.size
  let scale = min(1, maxSide / max(size.width, size.height))
  if scale >= 1 { return ui.cgImage }
  let target = CGSize(width: size.width * scale, height: size.height * scale)
  let format = UIGraphicsImageRendererFormat()
  format.scale = 1
  return UIGraphicsImageRenderer(size: target, format: format).image { _ in
    ui.draw(in: CGRect(origin: .zero, size: target))
  }.cgImage
}

private func classify(_ image: CGImage) -> [[String: Any]] {
  let request = VNClassifyImageRequest()
  let handler = VNImageRequestHandler(cgImage: image, options: [:])
  do {
    try handler.perform([request])
  } catch {
    return []
  }
  let results = request.results ?? []
  return results
    .filter { $0.confidence >= 0.3 }
    .prefix(8)
    .map { ["text": $0.identifier, "confidence": Double($0.confidence)] }
}

#if canImport(FoundationModels)
@available(iOS 27.0, *)
@Generable
struct ItemGuess {
  @Guide(description: "Short name a shopper would search for, like 'White leather sneakers'. Include the brand only if it is clearly visible.")
  var name: String
  @Guide(description: "Brand name only if a logo or text in the photo clearly shows it, otherwise an empty string.")
  var brand: String
  @Guide(description: "Product type in one or two words, like 'Sneakers' or 'Headphones'.")
  var kind: String
  @Guide(description: "One short, friendly sentence on what it is.")
  var about: String
}

@available(iOS 27.0, *)
private func describe(_ image: CGImage) async -> [String: String]? {
  guard case .available = SystemLanguageModel.default.availability else { return nil }
  let session = LanguageModelSession(
    instructions: "You identify the main product in a photo for a shopping wish list. Be brief and concrete. Never invent a brand you cannot see."
  )
  do {
    let response = try await session.respond(generating: ItemGuess.self) {
      "What product is in this photo?"
      Attachment(image)
    }
    let g = response.content
    return ["name": g.name, "brand": g.brand, "kind": g.kind, "about": g.about]
  } catch {
    return nil
  }
}
#endif
