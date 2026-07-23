#!/usr/bin/env node
/**
 * Breaking-change detection against a committed baseline spec
 * (openapi.baseline.yaml).
 *
 * IMPORTANT (hardened per T1 review): this script does NOT silently create
 * a missing baseline during an ordinary run/CI invocation -- an earlier
 * draft of this script did, which is exactly the failure mode flagged in
 * review: "do not treat a script that automatically creates a missing
 * baseline during CI as sufficient breaking-change protection." A missing
 * baseline is now a hard failure. Creating or updating the baseline is a
 * separate, explicit, reviewed action -- run this script with `--init` to
 * do that deliberately (and commit the result in its own reviewed PR).
 */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const specPath = path.join(__dirname, '../../packages/shared-types/openapi/openapi.yaml');
const baselinePath = path.join(__dirname, '../../packages/shared-types/openapi/openapi.baseline.yaml');

const isInit = process.argv.includes('--init');

function main() {
  if (!fs.existsSync(baselinePath)) {
    if (isInit) {
      fs.copyFileSync(specPath, baselinePath);
      console.log(
        `[openapi:breaking-check --init] Created ${baselinePath} from the current spec. ` +
        `Review this file and commit it deliberately -- it now defines the "no breaking changes below this line" contract.`,
      );
      return;
    }
    console.error(
      '[openapi:breaking-check] FAIL: no baseline is committed at ' +
      `${baselinePath}. This is a hard failure by design (a missing baseline ` +
      'is not treated as "nothing to check against"). Run ' +
      '`node scripts/openapi/breaking-change-check.js --init` locally, review the ' +
      'resulting file, and commit it in its own reviewed PR before this check can pass in CI.',
    );
    process.exit(1);
  }

  if (isInit) {
    console.error(
      '[openapi:breaking-check] FAIL: --init was passed but a baseline already exists. ' +
      'If you intend to deliberately accept a breaking change, delete the baseline first ' +
      'and re-run with --init in its own reviewed commit -- do not silently overwrite an existing baseline.',
    );
    process.exit(1);
  }

  const current = yaml.load(fs.readFileSync(specPath, 'utf8'));
  const baseline = yaml.load(fs.readFileSync(baselinePath, 'utf8'));

  const removedPaths = Object.keys(baseline.paths).filter((p) => !current.paths[p]);
  if (removedPaths.length > 0) {
    console.error(`[openapi:breaking-check] FAIL: removed path(s) without a reviewed baseline update: ${removedPaths.join(', ')}`);
    process.exit(1);
  }

  // Also catch a required field being removed/loosened on a path that still exists.
  const narrowedOperations = [];
  for (const [route, baselineMethods] of Object.entries(baseline.paths)) {
    const currentMethods = current.paths[route];
    if (!currentMethods) continue; // already reported above
    for (const [method, baselineOp] of Object.entries(baselineMethods)) {
      const currentOp = currentMethods[method];
      if (!currentOp) {
        narrowedOperations.push(`${method.toUpperCase()} ${route} (operation removed)`);
        continue;
      }
      const baselineRequired = baselineOp.requestBody?.content?.['application/json']?.schema?.required || [];
      const currentRequired = currentOp.requestBody?.content?.['application/json']?.schema?.required || [];
      const newlyRequired = currentRequired.filter((f) => !baselineRequired.includes(f));
      if (newlyRequired.length > 0) {
        narrowedOperations.push(`${method.toUpperCase()} ${route} (newly required field(s): ${newlyRequired.join(', ')})`);
      }
    }
  }
  if (narrowedOperations.length > 0) {
    console.error(`[openapi:breaking-check] FAIL: potentially breaking change(s) detected:\n  - ${narrowedOperations.join('\n  - ')}`);
    console.error('If intentional, update the baseline deliberately: delete openapi.baseline.yaml and re-run with --init in its own reviewed commit.');
    process.exit(1);
  }

  console.log('[openapi:breaking-check] OK -- no removed paths/operations or newly-required fields detected relative to the committed baseline.');
}

main();
