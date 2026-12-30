'use strict';

const path = require('node:path');
const { loadRuntime } = require('../scripts/runtime.cjs');

function createEnv(nunjucks) {
  const loader = new nunjucks.FileSystemLoader(path.join(__dirname, 'templates'), {
    noCache: true,
  });
  return new nunjucks.Environment(loader, {
    autoescape: true,
    throwOnUndefined: true,
    trimBlocks: true,
    lstripBlocks: true,
  });
}

const sample = {
  title: 'Tools & supplies',
  items: [
    { name: 'Tape <large>', status: 'In stock' },
    { name: 'Safety glasses' },
  ],
};

if (require.main === module) {
  try {
    const { nunjucks } = loadRuntime();
    const env = createEnv(nunjucks);
    process.stdout.write(env.render('page.njk', sample));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { createEnv, sample };
