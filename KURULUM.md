# TifilayCraft Kurulum Rehberi

## 1. Veritabanını oluştur
1. Cloudflare panelinde **D1 SQL Database** bölümünden `tifilaycraft-db` adlı veritabanını oluştur.
2. **Database ID** değerini kopyala, `wrangler.toml` içindeki `BURAYA_CLOUDFLARE_D1_ID_GELECEK` yerine yapıştır.
3. Veritabanının **Console** sekmesine `schema.sql` içeriğini yapıştırıp çalıştır.
   (Terminalden: `npx wrangler d1 execute tifilaycraft-db --remote --file=./schema.sql`)

Eski `schema.sql` dosyasını daha önce çalıştırdıysan ayrıca şunu da çalıştır:

    ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;

## 2. Siteyi yayınla
1. Bu klasörün **içindekileri** bir GitHub reposuna yükle. `wrangler.toml`, `public` ve `functions` reponun en üstünde durmalı.
2. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Framework preset: **None**, build command: **boş**, output directory: **public**.

Veritabanı bağlantısı `wrangler.toml` içinden okunur, panelden ayrıca eklemene gerek yok.
Panelden sürükle-bırak yükleme kullanma; `functions` klasörü çalışmaz.

## 3. Kendini yönetici yap
Önce sitede normal şekilde kayıt ol, sonra D1 Console'da (kendi kullanıcı adınla):

    UPDATE users SET is_admin = 1 WHERE username = 'KullaniciAdin';

Yöneticiysen sağ üstte **Yönetim** düğmesi çıkar (geri bildirimler orada) ve bütün yorumları silebilirsin.

## 4. İçerik değiştirme
| Ne | Nerede |
|---|---|
| IP, açık/kapalı, kurucu bilgisi | `public/data/site.js` |
| Sevilen kişiler ve TikTok linkleri | `public/data/memorial.js` (fotoğraflar: `public/assets/avatars/`) |
| Haber / gazete | `public/data/news.js` (görseller: `public/assets/news/`) |

Dosyayı GitHub'da düzenleyip kaydettiğinde site kendiliğinden güncellenir.

## 5. Bilgisayarında deneme (isteğe bağlı)

    npx wrangler d1 execute tifilaycraft-db --local --file=./schema.sql
    npx wrangler pages dev

## Sorun çıkarsa
- **Kayıt/giriş "sunucuda bir hata" veriyor:** `schema.sql` canlı veritabanında çalışmamıştır (1. bölüm).
- **Kayıt/girişte Error 1102:** Ücretsiz planın işlem süresi sınırı aşılmıştır; bana haber ver.
