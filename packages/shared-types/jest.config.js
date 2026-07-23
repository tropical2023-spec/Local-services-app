const base = require('@app/shared-config/jest/base.js');
module.exports = {
  ...base,
  rootDir: '.',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/**/*.test.ts'],
};
