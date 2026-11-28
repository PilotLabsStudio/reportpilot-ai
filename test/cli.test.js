const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

test("outputs structured JSON when --format json is passed", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-cli-json-"));
  const csvPath = path.join(tmpDir, "sales.csv");
  fs.writeFileSync(
    csvPath,
    'Territory,Amount\nNorth,"$600.00"\nSouth,"$400.00"\n',
    "utf8"
  );

  const cliPath = path.resolve(__dirname, "..", "src", "index.js");
  const result = spawnSync(
    process.execPath,
    [cliPath, csvPath, "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.totalRevenue, 1000);
  assert.equal(parsed.orderCount, 2);
  assert.equal(parsed.byRegion[0].region, "North");
  assert.equal(parsed.byRegion[0].shareOfRevenue, 60);
});