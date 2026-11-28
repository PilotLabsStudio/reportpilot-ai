const fs = require("fs");
const os = require("os");
const path = require("path");
const test = require("node:test");
const assert = require("node:assert/strict");
const { summarizeSalesCsv } = require("../src/summarize");

test("filters totals by region when region option is provided", () => {
  const tmpFile = path.join(os.tmpdir(), `reportpilot-region-${Date.now()}.csv`);
  fs.writeFileSync(
    tmpFile,
    "region,revenue\nNorth,1000\nSouth,500\nNorth,250\nBadBlank,\n",
    "utf8"
  );

  try {
    const result = summarizeSalesCsv(tmpFile, { region: "north" });
    assert.deepStrictEqual(result, { North: 1250 });
  } finally {
    fs.unlinkSync(tmpFile);
  }
});