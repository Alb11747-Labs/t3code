const assert = require("node:assert/strict");
const test = require("node:test");
const { verifyBudgetFailure } = require("./release-fallback.cjs");

const run = {
  path: ".github/workflows/fork-release.yml",
  head_branch: "main",
  status: "completed",
  conclusion: "failure",
  updated_at: "2026-10-20T06:00:00Z",
};
const jobs = [{ name: "Check what changed", conclusion: "failure" }];
const receipt = "::error::The fork ran 160 jobs in the last 24 hours (limit 150).";

test("fallback requires actual budget exhaustion, not an arbitrary failed gate", () => {
  verifyBudgetFailure(run, jobs, receipt, []);
  verifyBudgetFailure(run, jobs, receipt.replace("::error::", "##[error]"), []);
  for (const name of ["Wait for pushes to settle", "Job budget / Check job budget"]) {
    verifyBudgetFailure(run, [{ name, conclusion: "failure" }], receipt, []);
  }
  assert.throws(
    () => verifyBudgetFailure(run, [{ name: "Preflight", conclusion: "failure" }], receipt, []),
    /budget gate/,
  );
  assert.throws(() => verifyBudgetFailure(run, jobs, "HTTP 403", []), /No job-budget/);
  assert.throws(
    () => verifyBudgetFailure(run, jobs, receipt.replace("160 jobs", "149 jobs"), []),
    /No job-budget/,
  );
  assert.throws(
    () => verifyBudgetFailure({ ...run, head_branch: "feature" }, jobs, receipt, []),
    /on main/,
  );
  assert.throws(
    () =>
      verifyBudgetFailure(run, jobs, receipt, [
        { draft: false, published_at: "2026-10-20T07:00:00Z" },
      ]),
    /newer budget-blocked/,
  );
});
