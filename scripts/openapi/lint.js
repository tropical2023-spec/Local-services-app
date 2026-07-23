#!/usr/bin/env node
/**
 * OpenAPI lint step (Phase 6 Correction C).
 *
 * T1 uses a minimal structural lint (valid YAML, required top-level keys
 * present, every path has at least one operation with an operationId and
 * a response) rather than pulling in a full external linter package, per
 * the T1 dependency-constraint principle of not installing more of the
 * future architecture than this task needs. Swapping in a fuller tool
 * (e.g., Spectral) is a reasonable later upgrade and would slot in here
 * without changing how CI calls this script.
 */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const specPath = path.join(__dirname, '../../packages/shared-types/openapi/openapi.yaml');

function fail(message) {
  console.error(`[openapi:lint] FAIL: ${message}`);
  process.exitCode = 1;
}

function main() {
  const raw = fs.readFileSync(specPath, 'utf8');
  let doc;
  try {
    doc = yaml.load(raw);
  } catch (err) {
    fail(`invalid YAML -- ${err.message}`);
    return;
  }

  for (const key of ['openapi', 'info', 'paths', 'components']) {
    if (!doc[key]) fail(`missing required top-level key "${key}"`);
  }

  let opCount = 0;
  for (const [route, methods] of Object.entries(doc.paths || {})) {
    for (const [method, operation] of Object.entries(methods)) {
      opCount += 1;
      if (!operation.operationId) fail(`${method.toUpperCase()} ${route} missing operationId`);
      if (!operation.responses || Object.keys(operation.responses).length === 0) {
        fail(`${method.toUpperCase()} ${route} has no responses defined`);
      }
    }
  }

  if (opCount === 0) fail('spec defines zero operations');

  if (process.exitCode !== 1) {
    console.log(`[openapi:lint] OK -- ${opCount} operations across ${Object.keys(doc.paths).length} paths.`);
  }
}

main();
