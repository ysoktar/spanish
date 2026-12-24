# Gezinme

Menü, alt çubuk, arama ve klavyeyle bütün bölümlere ulaşır.

## Sub-features

- `menu`: telefonda açılır menü (≤900px)
- `search`: `/` tuşu, üst çubuktaki düğme ya da menüdeki kutu
- `offline`: ilk ziyaretten sonra bağlantısız açılış

## How to get to it (user POV)

- Üst çubukta menü düğmesi, alt çubukta beş ana bölüm, klavyede Tab ve `/`

## Driving it with verify.mjs

- `node scripts/verify.mjs --only menu-keyboard`, `--only vocab-writing-search`, `--only offline`
- Sonuç: menü açılınca odak kapat düğmesinde, Escape'te açan düğmede, sayfa değişince `#app` üzerinde.

## Gotchas

- `#app` her çizimde yeniden yazılır; odak `id` ya da `data-action` + `data-id` ile geri verilir. Yeni denetimlere bunlardan birini ver.
