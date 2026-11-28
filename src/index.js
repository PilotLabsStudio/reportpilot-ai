const fs = require("fs");
const path = require("path");
const { summarizeSalesCsv } = require("./summarize");
const { buildNarrative } = require("./narrate");

const inputArg = process.argv[2];
const csvPath = inputArg
  ? path.resolve(process.cwd(), inputArg)
  : path.join(__dirname, "..", "data", "sales.csv");

if (!fs.existsSync(csvPath)) {
  console.error(`Error: CSV file not found at ${csvPath}`);
  process.exit(1);
}

const summary = summarizeSalesCsv(csvPath);
const narrative = buildNarrative(summary);

console.log("Deterministic summary:", summary);
console.log("Narrative:", narrative);
const reportPath = path.resolve(process.cwd(), "report.md");
fs.writeFileSync(reportPath, `${narrative}\n`, "utf8");