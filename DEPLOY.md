# Finwise kurulum (sırayla)

## 1) Siteyi Vercel'e koy
1. Bu klasörü GitHub'a yükle (`node_modules` yükleme) → vercel.com → Add New → Project → repoyu seç → Deploy.
2. Storage sekmesinden **Neon Postgres** ve **Upstash Redis** bağla (`DATABASE_URL`, `KV_REST_API_URL`, `KV_REST_API_TOKEN` otomatik eklenir).
3. Neon SQL ekranında `db/schema.sql` içeriğini bir kez çalıştır (tablolar zaten varsa gerek yok, zararsızdır).
4. Settings → Environment Variables (Production):
   - `GOOGLE_GENERATIVE_AI_API_KEY` (AI)
   - `CRON_SECRET` (rastgele 32+ karakter)
   - `CONTACT_EMAIL` (gizlilik sayfasında görünecek iletişim e-postan)
   - Android bildirimi: `FIREBASE_SERVICE_ACCOUNT`
   - iOS bildirimi: `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_KEY`, `APNS_BUNDLE_ID=com.finwise.app`
   - İstersen web bildirimi: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
5. Redeploy et.
6. **Kontrol:** `https://SITE-ADIN/api/setup-check` aç. Hepsi `true` olmalı (`webPush` ve `iosPush` ihtiyacına göre).

## 2) Android uygulamasını (.aab) üret
1. Firebase'den indirdiğin `google-services.json` dosyasını `android/app/` içine koy.
2. Bilgisayarda Node 24, pnpm, JDK 21 ve Android Studio (SDK için) kurulu olsun.
3. `CAPACITOR_SERVER_URL=https://SITE-ADIN bash store/build-aab.sh`
4. Çıkan `app-release.aab` dosyasını Play Console → Testing → Internal testing'e yükle.
   Mağaza metinleri: `store/play-store-listing.md`. Keystore klasörünü ve şifreyi yedekle.

## 3) iOS (Mac + Apple Developer hesabı)
1. `CAPACITOR_SERVER_URL=https://SITE-ADIN pnpm cap:sync` → `pnpm cap:open:ios`
2. Xcode: Signing & Capabilities → Team seç, **Push Notifications** yeteneğinin açık olduğunu gör.
3. Product → Archive → Distribute App → App Store Connect.

## 4) Bildirimi test et
Telefona kurduğun uygulamada zil → "Turn on reminders" → "Send test notification".
