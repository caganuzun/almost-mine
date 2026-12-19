# Almost Mine'ı kendi telefonunda dene (ücretsiz)

Fotoğraftan ürün tanıma ve linkten doldurma, Expo Go'da ya da web önizlemesinde çalışmaz.
Uygulamanın telefona kurulan kendi sürümü gerekir.

## Android (en kolayı, bilgisayar şart değil)

1. https://expo.dev adresinde ücretsiz hesap aç.
2. Bilgisayarda bu klasörde bir kez:
   ```
   npm install -g eas-cli
   eas login
   eas init
   ```
   `eas init` projeyi hesabına bağlar ve app.json'a bir proje kimliği ekler. Bu değişikliği kaydet.
3. Telefona kurulacak dosyayı yaptır:
   ```
   eas build -p android --profile preview
   ```
   Ücretsiz planda sırada beklemek 1-2 saat sürebilir. Bitince bir link ve QR kod çıkar.
4. QR kodu telefonla aç, APK'yı indir, "bilinmeyen kaynaklara izin ver" deyip kur.

## iPhone

- **Mac varsa (ücretsiz):** iPhone'u kabloyla Mac'e tak, Xcode'a ücretsiz Apple hesabınla gir,
  bu klasörde `npx expo run:ios --device --configuration Release` çalıştır.
  İlk seferde imza hatası çıkarsa https://expo.fyi/setup-xcode-signing adımlarını bir kez yap.
  Ücretsiz imza 7 gün geçerli, sonra komutu tekrar çalıştırırsın.
- **Mac yoksa:** iPhone'a kurmak için Apple Developer Program (yıllık 99 $) gerekir.
  Bu ücretli, karar senin. Sonra `eas build -p ios --profile preview` yeterli.

## Fotoğraftan tanıma neye göre çalışır?

- **Her iPhone:** Apple Vision fotoğrafa "ayakkabı" gibi bir tür etiketi verir.
- **iOS 27 ve Apple Intelligence açık iPhone:** Apple'ın telefondaki modeli ad, tür, görünüyorsa marka ve kısa açıklama önerir.
- **Android:** Google ML Kit "Shoe", "Bag" gibi genel bir etiket verir.
- Hepsi telefonda çalışır, internet ve para istemez.
- Emin olmazsa hiçbir şey doldurmaz, sen yazarsın. Yazdığın alanların üstüne asla yazmaz.

## Bilinen durum

Fotoğraf tanıma için yazılan telefon kodu (modules/item-vision) bu ortamda derlenemedi.
İlk `eas build` onu ilk kez derleyecek. Hata çıkarsa build sayfasındaki logu Claude'a ver.

## Ana ekran widget'ı

- Widget de telefona kurulan kendi sürümde çalışır, Expo Go'da yoktur.
- **Android:** ana ekrana basılı tut, "Widget'lar", Almost Mine "Up next". Uygulamayı her kullandığında güncellenir.
- **iPhone:** ana ekrana basılı tut, sol üstte "+", Almost Mine. Küçük ve orta boy var.
  Mesai sürerken uygulama kapalı olsa da saat başı dolmaya devam eder (8 saate kadar).
- iPhone widget'ı uygulamayla veri paylaşmak için "App Groups" (`group.app.almostmine`) ister.
  Ücretsiz Apple hesabı bunu imzalamayabilir; imza hatası çıkarsa widget için ücretli hesap gerekir.
- Widget kodu bu ortamda derlendi ve paketlendi ama gerçek telefonda henüz denenmedi.
