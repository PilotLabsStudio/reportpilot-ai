const fs = require("node:fs");
const path = require("node:path");
const { summarizeSalesCsv } = require("./summarize");
const { buildNarrative } = require("./narrate");

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatSummaryCsv(summary) {
  const rows = [
    ["region", "revenue", "orderCount", "averageRevenue", "shareOfRevenue"],
  ];

  const byRegion = Array.isArray(summary?.byRegion) ? summary.byRegion : [];
  for (const item of byRegion) {
    rows.push([
      item.region ?? "Unknown",
      Number(item.revenue) || 0,
      Number(item.orderCount) || 0,
      Number(item.averageRevenue) || 0,
      Number(item.shareOfRevenue) || 0,
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const options = {
    csvPath: null,
    region: null,
    outPath: null,
    stdout: false,
    format: "markdown",
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    if (arg === "--region") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --region");
      }
      options.region = next;
      i += 1;
    } else if (arg === "--out") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --out");
      }
      options.outPath = next;
      i += 1;
    } else if (arg === "--stdout") {
      options.stdout = true;
    } else if (arg === "--format") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --format");
      }
      const normalized = next.toLowerCase();
      if (
        normalized !== "markdown" &&
        normalized !== "json" &&
        normalized !== "csv"
      ) {
        throw new Error(
          "Unsupported --format value. Use 'markdown', 'json', or 'csv'."
        );
      }
      options.format = normalized;
      i += 1;
    } else if (!arg.startsWith("--") && !options.csvPath) {
      options.csvPath = arg;
    }
  }

  return options;
}

function main() {
  try {
    const options = parseArgs(process.argv);
    const csvPath = options.csvPath || path.join("data", "sales.csv");
    const summary = summarizeSalesCsv(csvPath, { region: options.region });

    let output;
    if (options.format === "json") {
      output = JSON.stringify(summary, null, 2);
    } else if (options.format === "csv") {
      output = formatSummaryCsv(summary);
    } else {
      output = buildNarrative(summary);
    }

    if (options.outPath) {
      fs.writeFileSync(options.outPath, output, "utf8");
    }

    if (options.stdout || !options.outPath) {
      process.stdout.write(`${output}\n`);
    }
  } catch (err) {
    console.error(err.message || String(err));
    process.exitCode = 1;
  }
}

main();