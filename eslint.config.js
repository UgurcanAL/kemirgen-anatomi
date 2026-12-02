import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'public/sw.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // Veri metni DOM'a yalnızca textContent ile girer; innerHTML yasak.
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'innerHTML yerine h() / textContent kullanın.' },
        { property: 'outerHTML', message: 'outerHTML kullanmayın.' },
      ],
    },
  },
  // Model hazırlama betikleri Node'da çalışır.
  { files: ['araclar/**/*.mjs'], languageOptions: { globals: { ...globals.node } } },
);
