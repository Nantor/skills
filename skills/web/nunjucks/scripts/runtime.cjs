'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

function findVersion(entry) {
  let dir = path.dirname(entry);
  while (true) {
    const file = path.join(dir, 'package.json');
    if (fs.existsSync(file)) {
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (pkg.name === 'nunjucks' && typeof pkg.version === 'string') return pkg.version;
    }
    const parent = path.dirname(dir);
    if (dir === parent) return null;
    dir = parent;
  }
}

function loadRuntime() {
  // Resolve the user's project first, not the skill installation directory.
  const projectRequire = createRequire(path.join(process.cwd(), 'package.json'));
  let entry;
  try {
    entry = projectRequire.resolve('nunjucks');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    try {
      entry = require.resolve('nunjucks');
    } catch (fallbackError) {
      if (fallbackError.code !== 'MODULE_NOT_FOUND') throw fallbackError;
      throw new Error('Nunjucks not found. Run from a project/workspace package with Nunjucks installed. No installation was attempted.');
    }
  }
  return { nunjucks: require(entry), version: findVersion(entry), entry };
}

module.exports = { loadRuntime };
