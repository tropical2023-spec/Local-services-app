const { eslintBase } = require('@app/shared-config');

/**
 * T1 uses the shared base's non-type-aware recommended ruleset (matches
 * every other app/package). Type-aware linting (tseslint's
 * recommendedTypeChecked config, which needs languageOptions.parserOptions
 * .project pointing at this package's tsconfig.json) is a reasonable later
 * upgrade once real business logic exists to benefit from it -- not added
 * now to keep T1's lint step fast and simple to reason about.
 */
module.exports = [
  ...eslintBase,
  {
    // Backend-specific: direct console usage is only allowed inside
    // src/common/logging/safe-logger.ts itself (the one sanctioned place
    // that touches console directly) -- see docs/error-reporting.md.
    rules: {
      'no-console': ['error'],
    },
  },
  {
    files: ['src/common/logging/safe-logger.ts'],
    rules: {
      'no-console': 'off',
    },
  },
];
