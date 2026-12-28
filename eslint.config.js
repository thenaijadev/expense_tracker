import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsdoc from 'eslint-plugin-jsdoc';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['dist/', 'docs/api/', 'coverage/', 'reports/']),
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      // Bugs the recommended set does not catch.
      eqeqeq: 'error',
      'array-callback-return': 'error',
      'no-self-compare': 'error',
      'no-implicit-coercion': ['error', { boolean: true, number: true, string: true }],
      'default-param-last': 'error',
      // Keep reassignment visible.
      'no-var': 'error',
      'prefer-const': 'error',
      // Records are personal finance data: never evaluate strings as code.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      // Diagnostics go through src/logger.js, which has levels.
      'no-console': 'error',
    },
  },
  {
    files: ['src/**/*.js'],
    extends: [jsdoc.configs['flat/recommended-error']],
    languageOptions: { globals: globals.browser },
    settings: { jsdoc: { mode: 'jsdoc' } },
    rules: {
      // Exported functions must be documented, and the tags must match the code.
      'jsdoc/require-jsdoc': ['error', { publicOnly: true }],
      'jsdoc/reject-any-type': 'off',
      'jsdoc/reject-function-type': 'off',
    },
  },
  {
    files: ['server/**/*.js'],
    extends: [jsdoc.configs['flat/recommended-error']],
    settings: { jsdoc: { mode: 'jsdoc' } },
    rules: {
      'jsdoc/require-jsdoc': ['error', { publicOnly: true }],
      'jsdoc/reject-any-type': 'off',
      'jsdoc/reject-function-type': 'off',
    },
  },
  { files: ['server/**/*.js', 'scripts/**/*.js', 'tests/**/*.js', '*.config.js'], languageOptions: { globals: globals.node } },
]);
