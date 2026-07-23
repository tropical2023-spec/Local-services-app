const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * T1 metro config -- default RN config only. Monorepo package resolution
 * (watching packages/shared-types, packages/ui-mobile, etc.) is extended
 * here once those packages have real content the mobile app imports
 * beyond type-only usage (starting T4+).
 * @type {import('metro-config').MetroConfig}
 */
const config = {};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
