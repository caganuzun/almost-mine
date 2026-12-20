# Web sitesi

Uygulamanın web sürümü Vercel'de (ücretsiz Hobby) yayınlanır. Vercel depoya bağlıdır: `main`'e her birleşmede siteyi kendisi yeniden derler.

- Ayarlar `vercel.json` içinde: `npx expo export --platform web`, çıktı `dist/`. Her yol `index.html`'e döner, böylece `/settings` gibi linkler doğrudan açılır.
- Veri tarayıcıda durur (localStorage). Girişliyken Supabase'e yedeklenir.
- Web'de giriş: e-posta kodu ve Google (sayfa Google'a gider, `/auth-callback`'e döner). Apple girişi sadece iPhone uygulamasında.
- Supabase > Authentication > URL Configuration: Site URL ve Redirect URLs'e sitenin adresi + `/**` eklenmeli.
- Web'de olmayanlar: bildirim, widget, paylaşım kartı, fotoğraftan tanıma, linkten doldurma (CORS).
