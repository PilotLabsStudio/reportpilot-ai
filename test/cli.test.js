const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const CLI_PATH = path.resolve(__dirname, "..", "src", "index.js");

function createTempCsv(content) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-cli-"));
  const csvPath = path.join(tmpDir, "sales.csv");
  fs.writeFileSync(csvPath, content, "utf8");
  return csvPath;
}

test("outputs structured JSON when --format json is passed", () => {
  const csvPath = createTempCsv(
    'Territory,Amount\nNorth,"$600.00"\nSouth,"$400.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--format", "json", "--stdout"],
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
  const csvPath = createTempCsv(
    'Territory,Amount\nNorth,"$600.00"\nSouth,"$400.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--format", "csv", "--stdout"],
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
  const result = spawnSync(process.execPath, [CLI_PATH, "--help"], {
    encoding: "utf8",
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Usage: reportpilot/);
  assert.match(result.stdout, /--format <type>/);
  assert.match(result.stdout, /--region <name>/);
  assert.match(result.stdout, /--fail-on-refund-rate/);
});

test("customizes refund threshold callouts when --min-refund-rate is passed", () => {
  const csvPath = createTempCsv(
    'Region,Revenue\nNorth,"$800.00"\nNorth,"($200.00)"\nSouth,"$1,000.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--min-refund-rate", "25", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(
    result.stdout,
    /High refund rate regions \(>= 25%\): North \(25\.0%\)\./
  );
});

test("exits with status 1 when --fail-on-refund-rate detects a threshold breach", () => {
  const csvPath = createTempCsv(
    'Region,Revenue\nNorth,"$800.00"\nNorth,"($200.00)"\nSouth,"$1,000.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [
      CLI_PATH,
      csvPath,
      "--min-refund-rate",
      "25",
      "--fail-on-refund-rate",
      "--stdout",
    ],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Refund rate threshold \(>= 25%\) breached\./);
});

test("limits byRegion to top N revenue regions with --top-regions", () => {
  const csvPath = createTempCsv(
    'Region,Revenue\nNorth,"$500.00"\nSouth,"$1,200.00"\nEast,"$800.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--top-regions", "2", "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.byRegion.length, 2);
});

test("exits with status 1 on invalid --top-regions value", () => {
  const csvPath = createTempCsv('Region,Revenue\nNorth,"$500.00"\n');
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--top-regions", "0", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid --top-regions value/);
});

test("limits markdown output to top N revenue regions with --top-regions", () => {
  const csvPath = createTempCsv(
    'Region,Revenue\nNorth,"$500.00"\nSouth,"$1,200.00"\nEast,"$800.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--top-regions", "1", "--format", "markdown", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /South/);
  assert.doesNotMatch(result.stdout, /North/);
  assert.doesNotMatch(result.stdout, /East/);
});

test("limits csv output to top N revenue regions with --top-regions", () => {
  const csvPath = createTempCsv(
    'Region,Revenue\nNorth,"$500.00"\nSouth,"$1,200.00"\nEast,"$800.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--top-regions", "2", "--format", "csv", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const lines = result.stdout.trim().split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[1], /^South,/);
  assert.match(lines[2], /^East,/);
});
test("filters regions with revenue >= --min-revenue", () => {
  const csvPath = createTempCsv(
    'Region,Revenue\nNorth,"$500.00"\nSouth,"$1,200.00"\nEast,"$800.00"\n'
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--min-revenue", "800", "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.deepEqual(
    parsed.byRegion.map((item) => item.region),
    ["South", "East"]
  );
});

test("exits with status 1 on invalid --min-revenue value", () => {
  const csvPath = createTempCsv('Region,Revenue\nNorth,"$500.00"\n');
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--min-revenue", "-10", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid --min-revenue value/);
});

test("includes Insights section in markdown output", () => {
  const csvPath = createTempCsv(
    "region,revenue\nNorth,1200\nSouth,950\nNorth,800\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--format", "markdown", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /### Insights/);
  assert.match(result.stdout, /North/);
});

test("tracks gap and orders needed when --target is passed", () => {
  const csvPath = createTempCsv(
    "region,revenue\nNorth,1200\nSouth,800\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--target", "3000", "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.target.amount, 3000);
  assert.equal(parsed.target.gap, 1000);
  assert.equal(parsed.target.estimatedOrdersNeeded, 1);
});

test("exits with status 1 on invalid --target value", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--target", "0", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid --target value/);
});

test("compares current CSV against baseline with --compare", () => {
  const prevPath = createTempCsv(
    "region,revenue\nNorth,1000\nSouth,1000\n"
  );
  const currPath = createTempCsv(
    "region,revenue\nNorth,1600\nSouth,900\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, currPath, "--compare", prevPath, "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.comparison.revenueDelta, 500);
  assert.equal(parsed.comparison.biggestMover.region, "North");
});

test("formats negative deltas and singular/plural counts cleanly", () => {
  const prevPath = createTempCsv(
    "region,revenue\nNorth,1500\nSouth,1000\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, "data/sales.csv", "--compare", prevPath, "--target", "4000", "--format", "markdown", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /1 order, avg \$950\.00/);
  assert.match(result.stdout, /avg order -\$266\.67/);
  assert.match(result.stdout, /~2 additional orders at \$983\.33 avg/);
});

test("outputs concise executive brief when --brief is passed", () => {
  const prevPath = createTempCsv(
    "region,revenue\nNorth,1500\nSouth,1000\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, "data/sales.csv", "--compare", prevPath, "--target", "4000", "--brief", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /# Executive Brief/);
  assert.match(result.stdout, /- \*\*Vs\. Baseline:\*\* \+\$450\.00/);
  assert.match(result.stdout, /- \*\*Target:\*\* 73\.8% of \$4000\.00/);
  assert.doesNotMatch(result.stdout, /## By Region/);
});

test("sorts byRegion by chosen metric with --sort-by", () => {
  const csvPath = createTempCsv(
    "region,revenue,refund\nBigOne,2000,600\nSmallSteady,1200,0\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--sort-by", "refundRate", "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.byRegion[0].region, "BigOne");
});

test("exits with status 1 on invalid --sort-by value", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--sort-by", "unknownMetric", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid --sort-by value/);
});

test("combines --sort-by and --top-regions by sorting before slicing", () => {
  const csvPath = createTempCsv(
    "region,revenue,refund\nBigOne,3000,1500\nMidRefund,1000,500\nSmallClean,2000,0\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--sort-by", "refundRate", "--top-regions", "1", "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.byRegion.length, 1);
  assert.equal(parsed.byRegion[0].region, "BigOne");
});

test("exits with status 1 when --compare file does not exist", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--compare", "/tmp/does-not-exist-reportpilot.csv", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /ENOENT: no such file or directory/);
});

test("exits with status 1 when --compare file has no data rows", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const emptyBaselinePath = createTempCsv("region,revenue\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--compare", emptyBaselinePath, "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Comparison file has no valid rows:/);
});

test("handles --compare baseline CSV containing invalid rows", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\nSouth,800\n");
  const badBaselinePath = createTempCsv("region,revenue\nNorth,1000\nBadRow,not-a-number\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--compare", badBaselinePath, "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.comparison.revenueDelta, 1000);
});

test("exits with status 1 on invalid --format value", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--format", "xml", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr.trim(), /.+/);
});

test("compares filtered region against baseline with --compare and --region", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1500\nSouth,900\n");
  const baselinePath = createTempCsv("region,revenue\nNorth,1000\nSouth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--region", "North", "--compare", baselinePath, "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.totalRevenue, 1500);
  assert.equal(parsed.comparison.revenueDelta, 500);
});

test("exits with status 1 on unknown CLI flag", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--unknown-flag", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr.trim(), /.+/);
});

test("exits with status 1 on invalid --min-refund-rate value", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--min-refund-rate", "-5", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr.trim(), /.+/);
});

test("exits with status 1 when --region value is missing", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--region"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr.trim(), /.+/);
});

test("handles non-matching --region filter", () => {
  const csvPath = createTempCsv("region,revenue\nNorth,1200\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--region", "NonExistent", "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.totalRevenue, 0);
});

test("exits with status 1 when input CSV file does not exist", () => {
  const missingPath = path.join(os.tmpdir(), `missing-reportpilot-${Date.now()}.csv`);
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, missingPath, "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr.trim(), /.+/);
});

test("handles header-only input CSV file cleanly", () => {
  const csvPath = createTempCsv("region,revenue\n");
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--format", "json", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.totalRevenue, 0);
  assert.deepEqual(parsed.byRegion, []);
});

test("consolidates multiple repeat-order regions instead of duplicating identical lines", () => {
  const csvPath = createTempCsv(
    "region,revenue\nNorth,1000\nNorth,1000\nSouth,800\nSouth,800\nEast,600\nEast,600\n"
  );
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, csvPath, "--format", "markdown", "--stdout"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Repeat momentum in North:/);
  assert.match(result.stdout, /Additional repeat regions: South \(2 orders, \$1600\.00 net\), East \(2 orders, \$1200\.00 net\)/);
  assert.doesNotMatch(result.stdout, /Repeat momentum in South:/);
});
