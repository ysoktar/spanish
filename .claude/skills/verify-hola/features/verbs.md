# Fiil çekimleri

Fiili arar; kurs, çekim ve türe göre süzer; düzensiz kısmı, eki ve zamiri renkli görür.

## Sub-features

- `filter`: arama ve üç seçim kutusu
- `mark`: kırmızı düzensiz kısım, yeşil ek, mavi zamir, mor haber
- `views`: “Tek fiil” (zaman başına küçük tablo) ve “Tüm fiiller” (seçilen zaman)
- `course-gate`: kurs seçilince sonraki kursların çekimleri gizlenir

## How to get to it (user POV)

- Menü ya da alt çubuk → Fiiller; arama sonucundaki fiil

## Driving it with verify.mjs

- `node scripts/verify.mjs --only verbs`
- Sonuç: 001 seçiliyken "Presente de subjuntivo" düğmesi kartta yok.

## Gotchas

- İşaretleme mantığı `conjugation-table.js` içindedir; biçim örnekleri `tests/site.test.mjs`'te sınanır.
