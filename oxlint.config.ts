import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

// build.mjs veri modüllerini tek bir klasik betikte (data.js) birleştirir; app.js bu adları genel değişken olarak görür.
const DATA_GLOBALS = [
  'lessons', 'verbs', 'vocabulary', 'questions', 'writingPrompts', 'notebook', 'slides', 'lessonText', 'lessonSources',
  'TENSES', 'conjugate', 'participle', 'escapeHtml', 'markIrregular', 'markNegative', 'markPerfect', 'tenseCaption', 'tableHtml',
  'missedQuestions', 'normalizeRecall', 'createQuizSession', 'recordQuizAnswer', 'advanceQuiz',
];

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, 'dist'],
  // Projede TypeScript yok; yalnızca lint kuralları çalışır.
  options: { typeCheck: false },
  rules: {
    // Kod tabanı kısa `if(x)return` biçimini kullanıyor; süslü ayraç zorunluluğu yalnızca satır ekler.
    curly: 'off',
    // Küçük yardımcılar bilerek kullanıldıkları işlevin içinde duruyor.
    'unicorn/consistent-function-scoping': 'off',
    // Önerilen Iterator yardımcıları eski Safari sürümlerinde yok; diziler birkaç yüz öğe.
    'quality/no-array-filter-map': 'off',
    // `x!=null` hem null hem undefined için bilinçli kullanılıyor.
    eqeqeq: ['error', 'always', { null: 'ignore' }],
  },
  overrides: [
    {
      files: ['app.js'],
      env: { browser: true },
      globals: Object.fromEntries(DATA_GLOBALS.map(name => [name, 'readonly'])),
      rules: {
        // Bu adları PR #30 siliyor; o birleşince istisna kaldırılmalı.
        'no-unused-vars': ['error', { varsIgnorePattern: '^(person|notesFor|slidesFor|notePages|noteCount|renderNotes|renderSlides)$' }],
        // toast() satırı PR #30'un sildiği satıra bitişik; o birleşince düzeltilip kural açılacak.
        'unicorn/prefer-dom-node-append': 'off',
      },
    },
    {
      // page.evaluate() içindeki işlevler tarayıcıda, sitenin genel değişkenleriyle çalışır.
      files: ['scripts/verify.mjs'],
      env: { browser: true, node: true },
      globals: { lessons: 'readonly', notebook: 'readonly', slides: 'readonly', render: 'readonly' },
    },
    { files: ['sw.js'], env: { serviceworker: true } },
  ],
});
