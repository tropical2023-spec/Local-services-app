/**
 * Contract-test harness (Phase 6 Correction C). In T1 this proves the
 * harness itself runs green with zero real assertions yet -- real
 * contract tests (asserting the backend's actual responses match the
 * OpenAPI-generated types) are added alongside each endpoint starting T4.
 */
const base = require('@app/shared-config/jest/base.js');
module.exports = {
  ...base,
  rootDir: '.',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/contract/**/*.spec.ts'],
};
