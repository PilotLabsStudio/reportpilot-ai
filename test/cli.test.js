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

test("outputs CSV regional summary when --format csv is passed", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-cli-csv-"));
  const csvPath = path.join(tmpDir, "sales.csv");
  fs.writeFileSync(
    csvPath,
    'Territory,Amount\nNorth,"$600.00"\nSouth,"$400.00"\n',
    "utf8"
  );

  const cliPath = path.resolve(__dirname, "..", "src", "index.js");
  const result = spawnSync(
    process.execPath,
    [cliPath, csvPath, "--format", "csv", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const lines = result.stdout.trim().split(/\r?\n/);
  assert.equal(
    lines[0],
    "region,revenue,grossRevenue,refundTotal,refundRate,orderCount,averageRevenue,shareOfRevenue"
  );
  assert.equal(lines[1], "North,600,600,0,0,1,600,60");
  assert.equal(lines[2], "South,400,400,0,0,1,400,40");
});

test("prints usage help when --help is passed", () => {
  const cliPath = path.resolve(__dirname, "..", "src", "index.js");
  const result = spawnSync(process.execPath, [cliPath, "--help"], {
    encoding: "utf8",
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Usage: reportpilot/);
  assert.match(result.stdout, /--format <type>/);
  assert.match(result.stdout, /--region <name>/);
});

test("customizes refund threshold callouts when --min-refund-rate is passed", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-cli-rate-"));
  const csvPath = path.join(tmpDir, "sales.csv");
  fs.writeFileSync(
    csvPath,
    'Region,Revenue\nNorth,"$800.00"\nNorth,"($200.00)"\nSouth,"$1,000.00"\n',
    "utf8"
  );

  const cliPath = path.resolve(__dirname, "..", "src", "index.js");
  const result = spawnSync(
    process.execPath,
    [cliPath, csvPath, "--min-refund-rate", "25", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(
    result.stdout,
    /High refund rate regions \(>= 25%\): North \(25\.0%\)\./
  );
});