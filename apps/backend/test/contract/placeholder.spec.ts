/**
 * T1 placeholder proving the contract-test harness itself runs.
 * Real contract tests (asserting responses match the OpenAPI-generated
 * types in @app/shared-types) are added per-endpoint starting T4, per
 * Phase 6 Correction C: "T4 and later tasks should not be considered
 * complete unless their implemented API matches the contract."
 */
describe('contract-test harness', () => {
  it('runs successfully even before real endpoints exist', () => {
    expect(true).toBe(true);
  });
});
