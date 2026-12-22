# Giriş ve hesap ayarları

Uygulama ücretsiz bir Supabase projesi kullanır: **almost-mine** (`sptxpgotcqavaeffbzck`, us-east-1).
Tablo ve kurallar `supabase/migrations/` içinde. Her kullanıcı sadece kendi satırını görür.

## Nasıl çalışır
- İlk açılışta giriş ekranı gelir: Apple (iPhone), Google, e-posta bağlantısı. "Not now" ile hesapsız devam edilir.
- Veri önce telefonda durur. Girişliyken her değişiklik 1,5 sn sonra buluta yazılır, uygulama öne gelince buluttan kontrol edilir.
- Giriş anında: bulut boşsa telefon yüklenir; telefon boşsa ya da başka hesaba aitse bulut alınır; ikisi de doluysa en son değişen kazanır.
- Fotoğraflar `item-photos` adlı özel Storage kovasında, `<kullanıcı id>/<fotoğraf id>` olarak durur (en uzun kenar 1080 px, WebP). Buluttaki listede yalnız fotoğrafın id'si (`cloudPhoto`) yazar. Yeni cihaz eksikleri indirir, kullanılmayanlar sonraki eşitlemede silinir. Mantık: `src/lib/cloudPhotos.ts`, `src/lib/photoBackup.ts`.
- Sınırlar: dosya başına 2 MB, kişi başına 300 fotoğraf (ücretsiz katman toplam 1 GB).
- Hesap silinirken önce fotoğraflar silinir; fotoğraf kaldıysa sunucu hesabı silmeyi reddeder.
- Ayarlar > Account: çıkış ve hesap silme (App Store kuralı).

## Supabase panelinde yapılacaklar (bir kez)
1. **E-posta:** Supabase'in kendi e-postası bağlantı gönderir (şablon SMTP olmadan değiştirilemiyor). Bağlantı `almostmine://auth-callback?via=email` (webde `/auth-callback?via=email`) adresine döner, uygulama girişi orada bitirir. Bağlantı aynı telefonda açılmalı. SMTP kurulunca şablona `{{ .Token }}` eklenip 6 haneli koda geçilebilir.
2. **Yönlendirme adresi (yapıldı, 20 Ara):** Redirect URLs: `almostmine://**`, `https://almost-mine.vercel.app/**`. Site URL: `https://almost-mine.vercel.app`.
3. **Apple:** Authentication > Sign In / Providers > Apple aç. Client IDs: `app.almostmine`. (iPhone'da yerel giriş; gizli anahtar gerekmez. Apple Developer üyeliği gerekir.)
4. **Google:** Google Cloud Console'da OAuth istemcisi (Web application) aç, Authorized redirect URI: `https://sptxpgotcqavaeffbzck.supabase.co/auth/v1/callback`. Client ID ve Secret'ı Authentication > Sign In / Providers > Google'a yapıştır. Ücretsiz.
5. **E-posta herkese açılsın:** Supabase'in kendi e-postası sadece proje ekibine gider (saatte birkaç tane). Herkese göndermek için SMTP gerekir (ör. Resend ücretsiz katman, kendi alan adı ister).

## Notlar
- Ücretsiz Supabase projesi 1 hafta hiç kullanılmazsa durur; panelden tek tıkla açılır.
- Native kısım (Apple butonu, Google dönüşü) bu ortamda derlenmedi; ilk `eas build` doğrular.
