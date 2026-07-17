import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: ['dist/**', '.astro/**', 'node_modules/**', 'playwright-report/**', 'test-results/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: [
      'astro.config.mjs',
      'eslint.config.js',
      'playwright.config.ts',
      'vitest.config.ts',
      'scripts/**/*.mjs',
      'tests/**/*.ts',
      'src/content.config.ts',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/**/*.astro'],
    languageOptions: { globals: globals.browser },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
