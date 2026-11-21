const { getDefaultConfig } = require('@expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Only watch shared packages and root node_modules
config.watchFolders = [
  path.resolve(monorepoRoot, 'packages'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Ensure Metro resolves hoisted packages in monorepo
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Block transient Next.js build artifacts and virtualenvs
config.resolver.blockList = [
  /[\\/]apps[\\/]admin-dashboard[\\/]\.next[\\/].*/,
  /[\\/]backend[\\/]\.venv[\\/].*/,
  /[\\/]\.git[\\/].*/,
];

module.exports = config;
