const fs = require("node:fs");

const REGION_ALIASES = ["region", "territory", "market", "area", "zone"];
const REVENUE_ALIASES = [
  "revenue",
  "amount",
  "total",
  "sales",
  "price",
  "net",
  "gross",
];
const REFUND_ALIASES = ["refunds", "refund", "adjustments", "adjustment"];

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

function findColumnIndex(headers, aliases) {
  for (const alias of aliases) {
    const idx = headers.indexOf(alias);
    if (idx !== -1) {
      return idx;
    }
  }
  return -1;
}

function parseRevenueValue(rawValue) {
  if (typeof rawValue === "number") {
    return Number.isFinite(rawValue) ? rawValue : NaN;
  }
  if (typeof rawValue !== "string") {
    return NaN;
  }

  let cleaned = rawValue.trim();
  if (!cleaned) {
    return NaN;
  }

  const isParenNegative = /^\(.*\)$/.test(cleaned);
  if (isParenNegative) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  cleaned = cleaned.replace(/[$€£¥,\s]/g, "");
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(cleaned)) {
    return NaN;
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return NaN;
  }

  return isParenNegative ? -Math.abs(parsed) : parsed;
}

function resolveColumnIndex(headers, aliases, mappedHeader) {
  if (typeof mappedHeader === "string" && mappedHeader.trim().length > 0) {
    const normalized = mappedHeader.trim().toLowerCase();
    const mappedIdx = headers.indexOf(normalized);
    if (mappedIdx !== -1) {
      return mappedIdx;
    }
  }
  return findColumnIndex(headers, aliases);
}

function calcRefundRate(refundTotal, grossRevenue) {
  if (grossRevenue <= 0 || refundTotal >= 0) {
    return 0;
  }
  return (Math.abs(refundTotal) / grossRevenue) * 100;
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
      grossRevenue: 0,
      refundTotal: 0,
      refundRate: 0,
      orderCount: 0,
      averageRevenue: 0,
      byRegion: [],
    };
  }

  const columnMap =
    options && typeof options.columnMap === "object" && options.columnMap !== null
      ? options.columnMap
      : {};
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const regionIdx = resolveColumnIndex(headers, REGION_ALIASES, columnMap.region);
  const revenueIdx = resolveColumnIndex(headers, REVENUE_ALIASES, columnMap.revenue);
  const refundIdx = resolveColumnIndex(headers, REFUND_ALIASES, columnMap.refunds);

  if (regionIdx === -1 || revenueIdx === -1) {
    throw new Error(
      "CSV must include a region column (Region, Territory, Market, Area, Zone) and a revenue column (Revenue, Amount, Total, Sales, Price, Net, Gross)."
    );
  }

  const regionFilter =
    typeof options.region === "string" && options.region.trim().length > 0
      ? options.region.trim().toLowerCase()
      : null;

  const regionMap = new Map();
  let totalRevenue = 0;
  let grossRevenue = 0;
  let refundTotal = 0;
  let orderCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const region = (cols[regionIdx] || "").trim();
    const revenue = parseRevenueValue(cols[revenueIdx]);
        const rawRefund = refundIdx !== -1 ? (cols[refundIdx] || "").trim() : "";
        const parsedRefund = rawRefund.length > 0 ? parseRevenueValue(rawRefund) : 0;

    if (!region || Number.isNaN(revenue) || Number.isNaN(parsedRefund)) {
      console.error(`Skipping invalid row: ${lines[i]}`);
      continue;
    }

    if (regionFilter && region.toLowerCase() !== regionFilter) {
      continue;
    }

    const rowRefund = parsedRefund !== 0 ? -Math.abs(parsedRefund) : (revenue < 0 ? revenue : 0);
        const rowGross = parsedRefund !== 0 ? (revenue > 0 ? revenue : 0) : (revenue > 0 ? revenue : 0);
        const rowNet = parsedRefund !== 0 ? rowGross + rowRefund : revenue;
        totalRevenue += rowNet;
        grossRevenue += rowGross;
        refundTotal += rowRefund;
    orderCount += 1;

    const current = regionMap.get(region) || {
      region,
      revenue: 0,
      grossRevenue: 0,
      refundTotal: 0,
      refundRate: 0,
      orderCount: 0,
      averageRevenue: 0,
      shareOfRevenue: 0,
    };
    current.revenue += rowNet;
        current.grossRevenue += rowGross;
        current.refundTotal += rowRefund;
    current.orderCount += 1;
    current.averageRevenue = current.revenue / current.orderCount;
    regionMap.set(region, current);
  }

  const byRegion = Array.from(regionMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .map((item) => ({
      ...item,
      refundRate: calcRefundRate(item.refundTotal, item.grossRevenue),
      shareOfRevenue:
        totalRevenue !== 0 ? (item.revenue / totalRevenue) * 100 : 0,
    }));

  const averageRevenue = orderCount > 0 ? totalRevenue / orderCount : 0;
  const refundRate = calcRefundRate(refundTotal, grossRevenue);

  return {
    totalRevenue,
    grossRevenue,
    refundTotal,
    refundRate,
    orderCount,
    averageRevenue,
    byRegion,
  };
}

module.exports = { summarizeSalesCsv };