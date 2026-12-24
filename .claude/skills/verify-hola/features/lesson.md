# Ders

Konu anlatımını okur, Türkçeden İspanyolcaya hatırlama yapar, dersi bitirir ve sonrakine geçer.

## Sub-features

- `recall`: cevabı yazıp kontrol etme ya da örnek cevabı görme
- `complete`: "Tamamladım" ile işaretleme ve sonraki derse geçme
- `toc`: bölüm başlıklarına atlama

## How to get to it (user POV)

- Ana sayfadaki önerilen ders, Dersler listesi, ders haritası, arama sonucu ya da `#/lesson/<id>`

## Driving it with verify.mjs

- `node scripts/verify.mjs --only lesson`
- Sonuç: "Örnek cevapla eşleşti." görünür; `hola_completed` dersi içerir; yenileyince üst çubuk "1 / …" gösterir.

## Gotchas

- Kontrol büyük/küçük harfi ve noktalamayı yok sayar, aksanı saymaz (`hablo` ≠ `habló`).
