// Free, on-device guess of what is in an item photo (Android).
// Uses ML Kit image labeling (bundled model, works offline). It gives general labels such as
// "Shoe" or "Bag", not exact product names. Any failure returns an empty result so the app
// simply lets the user type.
package expo.modules.itemvision

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.label.ImageLabeling
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ItemVisionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ItemVision")

    AsyncFunction("identify") { uri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.resolve(emptyMap<String, Any>())
        return@AsyncFunction
      }
      try {
        val image = InputImage.fromFilePath(context, Uri.parse(uri))
        val labeler = ImageLabeling.getClient(ImageLabelerOptions.DEFAULT_OPTIONS)
        labeler.process(image)
          .addOnSuccessListener { labels ->
            val list = labels
              .filter { it.confidence >= 0.5f }
              .take(8)
              .map { mapOf("text" to it.text, "confidence" to it.confidence.toDouble()) }
            promise.resolve(mapOf("labels" to list))
            labeler.close()
          }
          .addOnFailureListener {
            promise.resolve(emptyMap<String, Any>())
            labeler.close()
          }
      } catch (e: Exception) {
        promise.resolve(emptyMap<String, Any>())
      }
    }
  }
}
