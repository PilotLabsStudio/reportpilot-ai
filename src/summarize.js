const fs = require("node:fs");

function parseCsvLine(line) {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  values.push(current.trim());
  return values;
}

function summarizeSalesCsv(csvPath, options = {}) {
  const raw = fs.readFileSync(csvPath, "utf8");
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      totalRevenue: 0,
      orderCount: 0,
      averageRevenue: 0,
      byRegion: [],
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const regionIdx = headers.indexOf("region");
  const revenueIdx = headers.indexOf("revenue");

  if (regionIdx === -1 || revenueIdx === -1) {
    throw new Error("CSV must include 'Region' and 'Revenue' columns.");
  }

  const regionFilter =
    typeof options.region === "string" && options.region.trim().length > 0
      ? options.region.trim().toLowerCase()
      : null;

  const regionMap = new Map();
  let totalRevenue = 0;
  let orderCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const region = (cols[regionIdx] || "").trim();
    const revenue = Number(cols[revenueIdx]);

    if (!region || Number.isNaN(revenue) || !Number.isFinite(revenue)) {
      console.error(`Skipping invalid row: ${lines[i]}`);
      continue;
    }

    if (regionFilter && region.toLowerCase() !== regionFilter) {
      continue;
    }

    totalRevenue += revenue;
    orderCount += 1;

    const current = regionMap.get(region) || {
      region,
      revenue: 0,
      orderCount: 0,
      averageRevenue: 0,
    };
    current.revenue += revenue;
    current.orderCount += 1;
    current.averageRevenue = current.revenue / current.orderCount;
    regionMap.set(region, current);
  }

  const byRegion = Array.from(regionMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );
  const averageRevenue = orderCount > 0 ? totalRevenue / orderCount : 0;

  return {
    totalRevenue,
    orderCount,
    averageRevenue,
    byRegion,
  };
}

module.exports = { summarizeSalesCsv };