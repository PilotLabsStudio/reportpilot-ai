const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { summarizeSalesCsv } = require("../src/summarize");

function writeTempCsv(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-sum-"));
  const filePath = path.join(dir, "sales.csv");
  fs.writeFileSync(filePath, content, "utf8");
  return filePath;
}

test("filters totals by region when region option is provided", () => {
  const csvPath = writeTempCsv(
    "Region,Revenue\nNorth,1000\nNorth,500\nSouth,2000\nBadBlank,\n"
  );

  const summary = summarizeSalesCsv(csvPath, { region: "North" });

  assert.equal(summary.totalRevenue, 1500);
  assert.equal(summary.grossRevenue, 1500);
  assert.equal(summary.refundTotal, 0);
  assert.equal(summary.refundRate, 0);
  assert.equal(summary.orderCount, 2);
  assert.equal(summary.averageRevenue, 750);
  assert.equal(summary.byRegion.length, 1);
  assert.deepEqual(summary.byRegion[0], {
    region: "North",
    revenue: 1500,
    grossRevenue: 1500,
    refundTotal: 0,
    refundRate: 0,
    orderCount: 2,
    averageRevenue: 750,
    shareOfRevenue: 100,
  });
});

test("computes order count, average revenue, and sorts regions by revenue descending", () => {
  const csvPath = writeTempCsv(
    "Region,Revenue\nEast,300\nWest,1200\nEast,100\n"
  );

  const summary = summarizeSalesCsv(csvPath);

  assert.equal(summary.totalRevenue, 1600);
  assert.equal(summary.grossRevenue, 1600);
  assert.equal(summary.refundTotal, 0);
  assert.equal(summary.refundRate, 0);
  assert.equal(summary.orderCount, 3);
  assert.equal(summary.averageRevenue, 1600 / 3);
  assert.deepEqual(
    summary.byRegion.map((r) => r.region),
    ["West", "East"]
  );
  assert.deepEqual(summary.byRegion[1], {
    region: "East",
    revenue: 400,
    grossRevenue: 400,
    refundTotal: 0,
    refundRate: 0,
    orderCount: 2,
    averageRevenue: 200,
    shareOfRevenue: 25,
  });
});

test("parses currency symbols, commas, parentheses negatives, and computes revenue share", () => {
  const csvPath = writeTempCsv(
    'Region,Revenue\nNorth,"$1,200.00"\nSouth,"($200.00)"\nNorth,"$800.00"\n'
  );

  const summary = summarizeSalesCsv(csvPath);

  assert.equal(summary.totalRevenue, 1800);
  assert.equal(summary.grossRevenue, 2000);
  assert.equal(summary.refundTotal, -200);
  assert.equal(summary.refundRate, 10);
  assert.equal(summary.orderCount, 3);
  assert.equal(summary.averageRevenue, 600);
  assert.equal(summary.byRegion[0].region, "North");
  assert.equal(summary.byRegion[0].revenue, 2000);
  assert.equal(summary.byRegion[0].grossRevenue, 2000);
  assert.equal(summary.byRegion[0].refundTotal, 0);
  assert.equal(summary.byRegion[0].refundRate, 0);
  assert.ok(
    Math.abs(summary.byRegion[0].shareOfRevenue - (2000 / 1800) * 100) < 1e-9
  );
  assert.equal(summary.byRegion[1].region, "South");
  assert.equal(summary.byRegion[1].revenue, -200);
  assert.equal(summary.byRegion[1].grossRevenue, 0);
  assert.equal(summary.byRegion[1].refundTotal, -200);
  assert.equal(summary.byRegion[1].refundRate, 0);
});

test("supports alternative region and revenue column headers", () => {
  const csvPath = writeTempCsv(
    'Territory,Amount\nPacific,"$500.00"\nMountain,"$500.00"\n'
  );

  const summary = summarizeSalesCsv(csvPath);

  assert.equal(summary.totalRevenue, 1000);
  assert.equal(summary.grossRevenue, 1000);
  assert.equal(summary.refundTotal, 0);
  assert.equal(summary.refundRate, 0);
  assert.equal(summary.orderCount, 2);
  assert.equal(summary.averageRevenue, 500);
  assert.equal(summary.byRegion.length, 2);
  assert.equal(summary.byRegion[0].shareOfRevenue, 50);
  assert.equal(summary.byRegion[1].shareOfRevenue, 50);
});
test("deducts refunds column from gross revenue to calculate net revenue and refund rate", () => {
  const csvPath = writeTempCsv(
    "region,revenue,refunds\nNorth,1000,100\nSouth,1000,0\n"
  );

  const summary = summarizeSalesCsv(csvPath);

  assert.equal(summary.grossRevenue, 2000);
  assert.equal(summary.refundTotal, -100);
  assert.equal(summary.totalRevenue, 1900);
  assert.equal(summary.refundRate, 5);
  assert.equal(summary.orderCount, 2);
  assert.equal(summary.averageRevenue, 950);
  assert.equal(summary.byRegion[0].region, "South");
  assert.equal(summary.byRegion[0].revenue, 1000);
  assert.equal(summary.byRegion[1].region, "North");
  assert.equal(summary.byRegion[1].revenue, 900);
  assert.equal(summary.byRegion[1].refundTotal, -100);
  assert.equal(summary.byRegion[1].refundRate, 10);
});

test("supports custom columnMap for region, revenue, and refunds", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-map-"));
  const csvPath = path.join(tmpDir, "custom.csv");
  fs.writeFileSync(csvPath, ["territory_name,gross_sales,refund_total", "West,200,-20", "East,100,0"].join("\n"), "utf8");
  const summary = summarizeSalesCsv(csvPath, { columnMap: { region: "territory_name", revenue: "gross_sales", refunds: "refund_total" } });
  assert.equal(summary.grossRevenue, 300);
  assert.equal(summary.refundTotal, -20);
  assert.equal(summary.totalRevenue, 280);
});
