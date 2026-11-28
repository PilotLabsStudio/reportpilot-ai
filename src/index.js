const fs = require("fs");
const path = require("path");
const { summarizeSalesCsv } = require("./summarize");
const { buildNarrative } = require("./narrate");

const args = process.argv.slice(2);
let inputArg;
let outArg;
let regionArg;
let stdoutFlag = false;

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--out") {
    outArg = args[i + 1];
    i += 1;
  } else if (args[i] === "--region") {
    regionArg = args[i + 1];
    i += 1;
  } else if (args[i] === "--stdout") {
    stdoutFlag = true;
  } else if (!inputArg) {
    inputArg = args[i];
  }
}

if (args.includes("--out") && !outArg) {
  console.error("Error: --out requires a file path.");
  process.exitCode = 1;
} else if (args.includes("--region") && (!regionArg || !regionArg.trim())) {
  console.error("Error: --region requires a region name.");
  process.exitCode = 1;
} else {
  const csvPath = inputArg
    ? path.resolve(process.cwd(), inputArg)
    : path.join(__dirname, "..", "data", "sales.csv");

  if (!fs.existsSync(csvPath)) {
    console.error(`Error: CSV file not found at ${csvPath}`);
    process.exitCode = 1;
  } else {
    try {
      const summary = summarizeSalesCsv(csvPath, { region: regionArg });
      const narrative = buildNarrative(summary);

      if (stdoutFlag) {
        process.stdout.write(`${narrative}\n`);
      } else {
        console.log("Deterministic summary:", summary);
        console.log("Narrative:", narrative);

        const reportPath = outArg
          ? path.resolve(process.cwd(), outArg)
          : path.resolve(process.cwd(), "report.md");

        fs.writeFileSync(reportPath, `${narrative}\n`, "utf8");
      }
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exitCode = 1;
    }
  }
}