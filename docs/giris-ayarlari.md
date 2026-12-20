# Giriş ve hesap ayarları

Uygulama ücretsiz bir Supabase projesi kullanır: **almost-mine** (`sptxpgotcqavaeffbzck`, us-east-1).
Tablo ve kurallar `supabase/migrations/` içinde. Her kullanıcı sadece kendi satırını görür.

## Nasıl çalışır
- İlk açılışta giriş ekranı gelir: Apple (iPhone), Google, e-posta kodu. "Not now" ile hesapsız devam edilir.
- Veri önce telefonda durur. Girişliyken her değişiklik 1,5 sn sonra buluta yazılır, uygulama öne gelince buluttan kontrol edilir.
- Giriş anında: bulut boşsa telefon yüklenir; telefon boşsa ya da başka hesaba aitse bulut alınır; ikisi de doluysa en son değişen kazanır.
- Fotoğraflar şimdilik sadece telefonda; yeni telefona liste gelir, fotoğraflar gelmez.
- Ayarlar > Account: çıkış ve hesap silme (App Store kuralı).

## Supabase panelinde yapılacaklar (bir kez)
1. **E-posta kodu:** Authentication > Emails > Templates. "Magic Link" ve "Confirm signup" şablonlarına `{{ .Token }}` ekle, ör. `<p>Your code: {{ .Token }}</p>`.
2. **Yönlendirme adresi:** Authentication > URL Configuration > Redirect URLs: `almostmine://**` ekle.
3. **Apple:** Authentication > Sign In / Providers > Apple aç. Client IDs: `app.almostmine`. (iPhone'da yerel giriş; gizli anahtar gerekmez. Apple Developer üyeliği gerekir.)
4. **Google:** Google Cloud Console'da OAuth istemcisi (Web application) aç, Authorized redirect URI: `https://sptxpgotcqavaeffbzck.supabase.co/auth/v1/callback`. Client ID ve Secret'ı Authentication > Sign In / Providers > Google'a yapıştır. Ücretsiz.
5. **E-posta herkese açılsın:** Supabase'in kendi e-postası sadece proje ekibine gider (saatte birkaç tane). Herkese göndermek için SMTP gerekir (ör. Resend ücretsiz katman, kendi alan adı ister).

## Notlar
- Ücretsiz Supabase projesi 1 hafta hiç kullanılmazsa durur; panelden tek tıkla açılır.
- Native kısım (Apple butonu, Google dönüşü) bu ortamda derlenmedi; ilk `eas build` doğrular.
