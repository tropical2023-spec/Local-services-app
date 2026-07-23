/**
 * Shared ESLint base config (flat config format).
 * Apps extend this and add environment-specific overrides
 * (React Native, Next.js, Nest.js) on top.
 *
 * Intentionally does NOT include any rule that would allow
 * raw console logging of request/response bodies in backend
 * code -- see docs/error-reporting.md for why a "safe logger"
 * wrapper is required instead of direct console/log calls
 * in apps/backend.
 */
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const prettier = require('eslint-config-prettier');

module.exports = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    ignores: ['**/dist/**', '**/build/**', '**/.next/**', '**/node_modules/**', '**/generated/**'],
  },
];
