'use strict';
// Build-synchrony gate (audit item 3): the generated-artifact --check
// commands run inside the test suite so every CI run verifies them, without
// needing workflow-file changes. A drift in any generated file fails here.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const checks = [
  'build-content',
  'build-index',
  'build-reference-index',
  'build-reference-registry',
  'build-precache-manifest',
  'build-statutes',
  'build-precedents',
];

for (const name of checks) {
  test(`build synchrony: tools/${name}.js --check`, () => {
    const result = spawnSync(
      process.execPath,
      [path.join(root, 'tools', name + '.js'), '--check'],
      { cwd: root, encoding: 'utf8', timeout: 120000 }
    );
    assert.equal(
      result.status,
      0,
      `${name} --check failed (status ${result.status}):\n${result.stdout || ''}${result.stderr || ''}`
    );
  });
}
