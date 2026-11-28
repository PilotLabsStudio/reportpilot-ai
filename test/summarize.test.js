const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { summarizeSalesCsv } = require("../src/summarize");

test("skips blank and Infinity rows while summing valid rows", () => {
  const tmpFile = path.join(os.tmpdir(), `reportpilot-${Date.now()}.csv`);
  fs.writeFileSync(
    tmpFile,
    "region,revenue\nNorth,1000\nBadBlank,\nBadInf,Infinity\nSouth,500\n",
    "utf8"
  );

  try {
    const result = summarizeSalesCsv(tmpFile);
    assert.deepStrictEqual(result, { North: 1000, South: 500 });
  } finally {
    fs.unlinkSync(tmpFile);
  }
});