function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toFixed(2)}`;
}

function formatPercent(value) {
  const num = Number(value) || 0;
  return `${num.toFixed(1)}%`;
}

function buildNarrative(summary) {
  const totalRevenue = Number(summary?.totalRevenue) || 0;
  const orderCount = Number(summary?.orderCount) || 0;
  const averageRevenue = Number(summary?.averageRevenue) || 0;
  const byRegion = Array.isArray(summary?.byRegion) ? summary.byRegion : [];

  const lines = [
    "# Sales Report",
    "",
    "## Summary",
    `Total revenue is ${formatCurrency(totalRevenue)} across ${orderCount} orders (average ${formatCurrency(averageRevenue)} per order).`,
    "",
    "## By Region",
  ];

  if (byRegion.length === 0) {
    lines.push("- No regional data available.");
  } else {
    for (const item of byRegion) {
      const regionName = item.region || "Unknown";
      const revenue = formatCurrency(item.revenue);
      const count = Number(item.orderCount) || 0;
      const avg = formatCurrency(item.averageRevenue);
      const share = formatPercent(item.shareOfRevenue);
      lines.push(
        `- **${regionName}:** ${revenue} (${share}, ${count} orders, avg ${avg})`
      );
    }
  }

  return lines.join("\n");
}

module.exports = { buildNarrative };