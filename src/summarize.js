const fs = require("fs");

function summarizeSalesCsv(csvPath, options = {}) {
  if (!csvPath) {
    throw new Error("CSV file path is required.");
  }

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found: ${csvPath}`);
  }

  const rawText = fs.readFileSync(csvPath, "utf8").trim();
  if (!rawText) {
    throw new Error(`CSV file is empty: ${csvPath}`);
  }

  const [, ...lines] = rawText.split(/\r?\n/);
  if (lines.length === 0) {
    throw new Error(`CSV file has no data rows: ${csvPath}`);
  }

  const regionFilter =
    typeof options.region === "string" && options.region.trim()
      ? options.region.trim().toLowerCase()
      : null;

  const rows = [];
  for (const line of lines) {
    if (!line.trim()) continue;

    const [regionRaw, revenueRaw] = line.split(",");
    const region = regionRaw ? regionRaw.trim() : "";
    const revenue = Number(revenueRaw);

    if (
      !region ||
      revenueRaw === undefined ||
      revenueRaw.trim() === "" ||
      !Number.isFinite(revenue)
    ) {
      console.warn("Skipping invalid row:", line);
      continue;
    }

    if (regionFilter && region.toLowerCase() !== regionFilter) {
      continue;
    }

    rows.push({ region, revenue });
  }

  const totals = {};
  for (const row of rows) {
    totals[row.region] = (totals[row.region] || 0) + row.revenue;
  }
  return totals;
}

module.exports = { summarizeSalesCsv };