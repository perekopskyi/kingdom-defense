import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // The simulation must stay free of rendering and UI frameworks.
    files: [
      'apps/web/src/game/core/**',
      'apps/web/src/game/systems/**',
      'apps/web/src/game/config/**',
      'apps/web/src/game/components/**',
      'apps/web/src/game/entities/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['pixi.js', 'gsap', 'react', 'zustand', '**/rendering/**', '**/stores/**'] },
      ],
    },
  },
  prettier,
);
