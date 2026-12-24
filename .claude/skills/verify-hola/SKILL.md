---
name: verify-hola
description: HOLA İspanyolca çalışma sitesini (bu depo) gerçek Chromium'da kullanıcı gibi gezerek doğrular. app.js, styles.css, index.html, sw.js, içerik dosyaları ya da derleme betiği değiştiğinde, yayımdan önce kullan.
---

# HOLA sitesini doğrulama

Yüzey: tek sayfalık statik site (`#/yol` yönlendirmesi). Sunucu, veritabanı ve oturum yok; durum tarayıcının `localStorage`'ında (`hola_` önekli anahtarlar).

## Launch

```bash
npm ci
npm run verify
```

`verify`, siteyi `dist/` altına derler, boş bir portta kendi sunucusunu açar, bütün senaryoları koşar ve sunucuyu kapatır. Yaklaşık 10 saniye sürer. Birden çok kopya yan yana çalışabilir. Tarayıcı sırası: `CHROMIUM_PATH`, `/opt/pw-browsers/chromium`, sistemdeki Chrome.

Elle bakmak için: `npm run build && python3 -m http.server -d dist 8000`.

## Doctor

`node scripts/verify.mjs --only lesson` — tek kısa senaryo. "dist/ yok" derse önce `npm run build`; tarayıcı açılmıyorsa `CHROMIUM_PATH` ver.

## Drive

Her senaryo `scripts/verify.mjs` içindeki `journeys` nesnesinde bir işlevdir; `--only <ad>` ile tek başına koşar.

| Senaryo | Kanıtladığı |
| --- | --- |
| `routes-320` | Bütün ders, not ve sayfalar 320px'te taşmıyor, tek `h1` var |
| `contrast` | Açık ve koyu temada metin kontrastı WCAG AA |
| `menu-keyboard` | Klavye sırası, menü odağı, Escape, sayfa değişince odak |
| `quiz` | Klavyeyle test çözme, sonuç, kayıt, yanlışları tekrar |
| `lesson` | Hatırlama alıştırması, dersi tamamlama, yenileyince kalması |
| `verbs` | Filtreler, düzensiz işaretleme, kursa göre çekim gizleme |
| `vocab-writing-search` | Kelime kartı, taslağın saklanması, `/` ile arama |
| `offline` | İlk ziyaretten sonra çevrimdışı açılış |

Yeni özellik eklerken senaryoyu buraya ve `features/` altına ekle. Rol ve erişilebilir ad ya da `data-action` kullan; konum ve sıra kullanma.

## Evidence

Çıktı `verify-output/` (ya da `--out <klasör>`): `results.json`, ekran görüntüleri, hata varsa `HATA-<senaryo>.png`. Görüntülere bak: renk anlamı gibi hataları (ör. yanlış cevabın yeşil görünmesi) betik yakalamaz.

Bir senaryoyu geçsin diye gevşetme. Yeni bir kontrolün işe yaradığını, hatalı sürüme karşı koşup kırıldığını görerek kanıtla.

## Cleanup

Betik açtığı tarayıcıyı ve sunucuyu kendisi kapatır. `verify-output/` git'e girmez ve silinmez.
