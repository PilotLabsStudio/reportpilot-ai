const fs = require("node:fs");
const path = require("node:path");
const { summarizeSalesCsv } = require("./summarize");
const { buildNarrative } = require("./narrate");

const HELP_TEXT = `Usage: reportpilot [csv-path] [options]

Options:
  --region <name>          Filter rows by region or alias
  --min-revenue <amount>   Filter regions with revenue >= amount (non-negative)
  --target <amount>        Track progress toward a positive revenue target
  --compare <file.csv>     Compare current results against a baseline CSV file
  --top-regions <n>        Limit regional output to top N revenue regions
  --sort-by <metric>       Sort regions by revenue, orderCount, averageRevenue, or refundRate
  --format <type>          Output format: markdown, json, or csv (default: markdown)
  --brief                  Output a concise executive brief in markdown mode
  --min-refund-rate <pct>  Flag regions with refund rate >= pct (default: 10)
  --fail-on-refund-rate    Exit with code 1 if any region meets --min-refund-rate
  --out <file-path>        Write report to a file
  --stdout                 Print report to stdout even when --out is set
  -h, --help               Show this help message
`;

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatSummaryCsv(summary) {
  const rows = [
    [
      "region",
      "revenue",
      "grossRevenue",
      "refundTotal",
      "refundRate",
      "orderCount",
      "averageRevenue",
      "shareOfRevenue",
    ],
  ];

  const byRegion = Array.isArray(summary?.byRegion) ? summary.byRegion : [];
  for (const item of byRegion) {
    rows.push([
      item.region ?? "Unknown",
      Number(item.revenue) || 0,
      Number(item.grossRevenue) || 0,
      Number(item.refundTotal) || 0,
      Number(item.refundRate) || 0,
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
    minRevenue: null,
    target: null,
    compare: null,
    mapPath: null,
    topRegions: null,
    sortBy: "revenue",
    outPath: null,
    stdout: false,
    brief: false,
    format: "markdown",
    minRefundRate: 10,
    failOnRefundRate: false,
    help: false,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "--region") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --region");
      }
      options.region = next;
      i += 1;
    } else if (arg === "--map") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --map");
      }
      options.mapPath = next;
      i += 1;
    } else if (arg === "--compare") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --compare");
      }
      options.compare = next;
      i += 1;
    } else if (arg === "--target") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --target");
      }
      const parsedTarget = Number(next);
      if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
        throw new Error(
          "Invalid --target value. Provide a positive number."
        );
      }
      options.target = parsedTarget;
      i += 1;
    } else if (arg === "--min-revenue") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --min-revenue");
      }
      const parsedAmount = Number(next);
      if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
        throw new Error(
          "Invalid --min-revenue value. Provide a non-negative number."
        );
      }
      options.minRevenue = parsedAmount;
      i += 1;
    } else if (arg === "--sort-by") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --sort-by");
      }
      const allowed = ["revenue", "orderCount", "averageRevenue", "refundRate"];
      const matched = allowed.find((m) => m.toLowerCase() === next.toLowerCase());
      if (!matched) {
        throw new Error(
          "Invalid --sort-by value. Use revenue, orderCount, averageRevenue, or refundRate."
        );
      }
      options.sortBy = matched;
      i += 1;
    } else if (arg === "--top-regions") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --top-regions");
      }
      const parsedCount = Number(next);
      if (!Number.isInteger(parsedCount) || parsedCount <= 0) {
        throw new Error(
          "Invalid --top-regions value. Provide a positive integer."
        );
      }
      options.topRegions = parsedCount;
      i += 1;
    } else if (arg === "--out") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --out");
      }
      options.outPath = next;
      i += 1;
    } else if (arg === "--brief") {
      options.brief = true;
    } else if (arg === "--stdout") {
      options.stdout = true;
    } else if (arg === "--fail-on-refund-rate") {
      options.failOnRefundRate = true;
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
    } else if (arg === "--min-refund-rate") {
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --min-refund-rate");
      }
      const parsedRate = Number(next);
      if (!Number.isFinite(parsedRate) || parsedRate < 0) {
        throw new Error(
          "Invalid --min-refund-rate value. Provide a non-negative number."
        );
      }
      options.minRefundRate = parsedRate;
      i += 1;
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!arg.startsWith("--") && !options.csvPath) {
      options.csvPath = arg;
    }
  }

  return options;
}

function main() {
  try {
    const options = parseArgs(process.argv);
    if (options.help) {
      process.stdout.write(HELP_TEXT);
      return;
    }

    let columnMap = null;
    if (options.mapPath) {
      const rawMap = fs.readFileSync(options.mapPath, "utf8");
      columnMap = JSON.parse(rawMap);
    }
    const csvPath = options.csvPath || path.join("data", "sales.csv");
    const summary = summarizeSalesCsv(csvPath, { region: options.region, columnMap });

    if (options.compare && summary && typeof summary === "object") {
      const baselineRaw = fs.readFileSync(options.compare, "utf8").trim();
      if (!baselineRaw || !baselineRaw.includes("\n")) {
        throw new Error(`Comparison file has no valid rows: ${options.compare}`);
      }
      const baselineSummary = summarizeSalesCsv(options.compare, {
        region: options.region,
        columnMap,
      });

      const currRev = Number(summary.totalRevenue ?? 0);
      const prevRev = Number(baselineSummary.totalRevenue ?? 0);
      const revDelta = currRev - prevRev;
      const revPct = prevRev !== 0 ? (revDelta / Math.abs(prevRev)) * 100 : null;

      const currOrders = Number(summary.orderCount ?? 0);
      const prevOrders = Number(baselineSummary.orderCount ?? 0);
      const orderDelta = currOrders - prevOrders;

      const currAvg = Number(summary.averageRevenue ?? 0);
      const prevAvg = Number(baselineSummary.averageRevenue ?? 0);
      const avgDelta = currAvg - prevAvg;

      const currRefund = Number(summary.refundRate ?? 0);
      const prevRefund = Number(baselineSummary.refundRate ?? 0);
      const refundDelta = currRefund - prevRefund;

      const prevByRegion = new Map(
        (Array.isArray(baselineSummary.byRegion) ? baselineSummary.byRegion : []).map(
          (r) => [String(r.region || "Unknown"), r]
        )
      );
      const currByRegion = new Map(
        (Array.isArray(summary.byRegion) ? summary.byRegion : []).map(
          (r) => [String(r.region || "Unknown"), r]
        )
      );

      const allRegions = new Set([...prevByRegion.keys(), ...currByRegion.keys()]);
      const regionalDeltas = [];
      for (const region of allRegions) {
        const prevItem = prevByRegion.get(region);
        const currItem = currByRegion.get(region);
        const pRev = Number(prevItem?.revenue ?? 0);
        const cRev = Number(currItem?.revenue ?? 0);
        const delta = cRev - pRev;
        regionalDeltas.push({
          region,
          previousRevenue: pRev,
          currentRevenue: cRev,
          revenueDelta: delta,
          status: !prevItem ? "new" : !currItem ? "dropped" : "existing",
        });
      }
      regionalDeltas.sort(
        (a, b) => Math.abs(b.revenueDelta) - Math.abs(a.revenueDelta)
      );

      summary.comparison = {
        baselineFile: options.compare,
        revenueDelta: revDelta,
        revenuePctChange: revPct,
        orderDelta,
        averageRevenueDelta: avgDelta,
        refundRateDelta: refundDelta,
        biggestMover: regionalDeltas[0] || null,
        regions: regionalDeltas,
      };
    }

    if (options.target !== null && summary && typeof summary === "object") {
      const currentRevenue = Number(summary.totalRevenue ?? 0);
      const avgOrder = Number(summary.averageRevenue ?? 0);
      const gap = Math.max(0, options.target - currentRevenue);
      const achievementPct = options.target > 0 ? (currentRevenue / options.target) * 100 : 0;
      const estimatedOrdersNeeded =
        gap === 0 ? 0 : avgOrder > 0 ? Math.ceil(gap / avgOrder) : null;
      summary.target = {
        amount: options.target,
        currentRevenue,
        gap,
        achievementPct,
        estimatedOrdersNeeded,
      };
    }

    if (Array.isArray(summary?.byRegion) && options.sortBy !== "revenue") {
      summary.byRegion = [...summary.byRegion].sort(
        (a, b) => (Number(b[options.sortBy]) || 0) - (Number(a[options.sortBy]) || 0)
      );
    }

    if (options.minRevenue !== null && Array.isArray(summary?.byRegion)) {
      summary.byRegion = summary.byRegion.filter(
        (item) => Number(item.revenue) >= options.minRevenue
      );
    }

    if (options.topRegions !== null && Array.isArray(summary?.byRegion)) {
      summary.byRegion = summary.byRegion.slice(0, options.topRegions);
    }

    let output;
    if (options.format === "json") {
      output = JSON.stringify(summary, null, 2);
    } else if (options.format === "csv") {
      output = formatSummaryCsv(summary);
    } else {
      output = buildNarrative(summary, { minRefundRate: options.minRefundRate, brief: options.brief });
    }

    if (options.outPath) {
      fs.writeFileSync(options.outPath, output, "utf8");
    }

    if (options.stdout || !options.outPath) {
      process.stdout.write(`${output}\n`);
    }

    if (options.failOnRefundRate) {
      const byRegion = Array.isArray(summary?.byRegion) ? summary.byRegion : [];
      const breached = byRegion.some(
        (item) => Number(item.refundRate) >= options.minRefundRate
      );
      if (breached) {
        console.error(
          `Refund rate threshold (>= ${options.minRefundRate}%) breached.`
        );
        process.exitCode = 1;
      }
    }
  } catch (err) {
    console.error(err.message || String(err));
    process.exitCode = 1;
  }
}

main();