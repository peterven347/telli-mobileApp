const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
    resolver: {
        // Tells Metro to stop scanning test files, markdown docs, and git folders
        blocklist: [
            /.*\/__tests__\/.*/,
            /.*\/node_modules\/.*\/node_modules\/.*/, // Nested node_modules
            /.*\.md$/,
        ]
    }
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
