#!/usr/bin/env node
/**
 * CI check: fails the build if the committed generated types no longer
 * match what regenerating from the current spec would produce -- this is
 * the concrete enforcement behind "CI must fail if generated OpenAPI
 * types are stale."
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const outPath = path.join(__dirname, '../../packages/shared-types/src/generated/api.ts');

function hash(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function main() {
  if (!fs.existsSync(outPath)) {
    console.error('[openapi:check-stale] FAIL: generated api.ts does not exist -- run `pnpm openapi:generate` first.');
    process.exit(1);
  }
  const committed = fs.readFileSync(outPath, 'utf8');

  const tmpOut = path.join(os.tmpdir(), `api.generated.${Date.now()}.ts`);
  const specPath = path.join(__dirname, '../../packages/shared-types/openapi/openapi.yaml');
  execFileSync('npx', ['openapi-typescript', specPath, '-o', tmpOut], { stdio: 'inherit' });
  const fresh = fs.readFileSync(tmpOut, 'utf8');
  fs.unlinkSync(tmpOut);

  if (hash(committed) !== hash(fresh)) {
    console.error('[openapi:check-stale] FAIL: committed generated types are stale. Run `pnpm openapi:generate` and commit the result.');
    process.exit(1);
  }
  console.log('[openapi:check-stale] OK -- generated types are current.');
}

main();
