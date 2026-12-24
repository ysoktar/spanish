# Test

Soru sayısını ve konuyu seçer, cevaplar, açıklamayı okur, yanlışlarını yeniden çözer.

## Sub-features

- `answer`: tıklayarak ya da A–D / 1–4 ile cevap, Enter ile ilerleme
- `retry`: yalnız yanlışları yeniden çözme
- `review`: ana sayfada kişisel tekrar

## How to get to it (user POV)

- Menü ya da alt çubuk → Test; ders sonunda o konunun testi; ana sayfa → Yanlışları tekrar çöz

## Driving it with verify.mjs

- `node scripts/verify.mjs --only quiz`
- Sonuç: 5 soru sonunda "Sonuçların"; `hola_quizHistory` içinde tek kayıt.

## Gotchas

- Sorular ve şıklar her seferinde karışır; belirli bir şıkkın doğru olduğunu varsayma.
