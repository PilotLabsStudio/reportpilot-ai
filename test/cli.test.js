const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const CLI_PATH = path.resolve(__dirname, "..", "src", "index.js");

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "reportpilot-cli-"));
}

test("prints report to stdout without writing a file when --stdout is passed", () => {
  const tmpDir = makeTempDir();
  const csvPath = path.join(tmpDir, "sales.csv");
  const defaultReportPath = path.join(tmpDir, "report.md");
  fs.writeFileSync(csvPath, "Region,Revenue\nNorth,1000\nSouth,500\n", "utf8");

  const stdout = execFileSync(
    process.execPath,
    [CLI_PATH, csvPath, "--region", "North", "--stdout"],
    { cwd: tmpDir, encoding: "utf8" }
  );

  assert.match(stdout, /North/);
  assert.doesNotMatch(stdout, /South/);
  assert.equal(fs.existsSync(defaultReportPath), false);
});

test("writes report to custom --out path", () => {
  const tmpDir = makeTempDir();
  const csvPath = path.join(tmpDir, "sales.csv");
  const outPath = path.join(tmpDir, "custom-report.md");
  fs.writeFileSync(csvPath, "Region,Revenue\nNorth,250\n", "utf8");

  execFileSync(
    process.execPath,
    [CLI_PATH, csvPath, "--out", outPath],
    { cwd: tmpDir, encoding: "utf8" }
  );

  assert.equal(fs.existsSync(outPath), true);
  const written = fs.readFileSync(outPath, "utf8");
  assert.match(written, /North/);
});

test("exits with non-zero status when --region is missing a value", () => {
  const tmpDir = makeTempDir();

  assert.throws(() => {
    execFileSync(process.execPath, [CLI_PATH, "--region"], {
      cwd: tmpDir,
      encoding: "utf8",
      stdio: "pipe",
    });
  });
});