/** Shared Jest base config; apps extend and set testEnvironment/preset. */
module.exports = {
  preset: 'ts-jest',
  clearMocks: true,
  collectCoverage: false,
  coveragePathIgnorePatterns: ['/node_modules/', '/dist/', '/generated/'],
};
