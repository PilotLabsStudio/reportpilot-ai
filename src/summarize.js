const fs = require("fs");

function summarizeSalesCsv(csvPath) {
  const rawText = fs.readFileSync(csvPath, "utf8").trim();
  const [, ...lines] = rawText.split(/\r?\n/);

  const rows = [];
  for (const line of lines) {
    if (!line.trim()) continue;

    const [regionRaw, revenueRaw] = line.split(",");
    const region = regionRaw ? regionRaw.trim() : "";
    const revenue = Number(revenueRaw);

if (!region || revenueRaw === undefined || revenueRaw.trim() === "" || !Number.isFinite(revenue)) {
  console.warn("Skipping invalid row:", line);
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