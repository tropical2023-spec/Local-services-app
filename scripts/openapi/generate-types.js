#!/usr/bin/env node
/**
 * Regenerates packages/shared-types/src/generated/api.ts from the OpenAPI
 * spec using openapi-typescript. Requires `pnpm install` to have completed
 * (openapi-typescript is a devDependency of @app/shared-types) --
 * see docs/openapi.md for the full explanation of why generated output
 * must never be hand-edited.
 */
const path = require('path');
const { execFileSync } = require('child_process');

const specPath = path.join(__dirname, '../../packages/shared-types/openapi/openapi.yaml');
const outPath = path.join(__dirname, '../../packages/shared-types/src/generated/api.ts');

execFileSync(
  'npx',
  ['openapi-typescript', specPath, '-o', outPath],
  { stdio: 'inherit' },
);

console.log(`[openapi:generate] wrote ${outPath}`);
