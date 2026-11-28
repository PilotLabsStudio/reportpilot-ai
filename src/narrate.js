function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toFixed(2)}`;
}

function formatPercent(value) {
  const num = Number(value) || 0;
  return `${num.toFixed(1)}%`;
}

function buildNarrative(summary, options = {}) {
  const totalRevenue = Number(summary?.totalRevenue) || 0;
  const grossRevenue = Number(summary?.grossRevenue) || 0;
  const refundTotal = Number(summary?.refundTotal) || 0;
  const refundRate = Number(summary?.refundRate) || 0;
  const orderCount = Number(summary?.orderCount) || 0;
  const averageRevenue = Number(summary?.averageRevenue) || 0;
  const byRegion = Array.isArray(summary?.byRegion) ? summary.byRegion : [];

  const minRefundRate =
    typeof options.minRefundRate === "number" &&
    !Number.isNaN(options.minRefundRate)
      ? options.minRefundRate
      : 10;

  const topRegion = byRegion[0];
  const negativeRegions = byRegion.filter((item) => Number(item.revenue) < 0);
  const flaggedRefundRegions = byRegion.filter(
    (item) => Number(item.refundRate) >= minRefundRate
  );

  const lines = [
    "# Sales Report",
    "",
    "## Summary",
    `Net revenue is ${formatCurrency(totalRevenue)} (gross ${formatCurrency(grossRevenue)}, refunds/adjustments ${formatCurrency(refundTotal)} / ${formatPercent(refundRate)} refund rate) across ${orderCount} orders (average ${formatCurrency(averageRevenue)} per order).`,
  ];

  if (topRegion) {
    lines.push(
      `Top region: **${topRegion.region || "Unknown"}** at ${formatCurrency(topRegion.revenue)} (${formatPercent(topRegion.shareOfRevenue)} of total).`
    );
  }

  if (negativeRegions.length > 0) {
    const details = negativeRegions
      .map(
        (item) =>
          `${item.region || "Unknown"} (${formatCurrency(item.revenue)} net, ${formatPercent(item.refundRate)} refund rate)`
      )
      .join(", ");
    lines.push(`Net-negative regions (refunds/adjustments): ${details}.`);
  }

  if (flaggedRefundRegions.length > 0) {
    const details = flaggedRefundRegions
      .map(
        (item) =>
          `${item.region || "Unknown"} (${formatPercent(item.refundRate)})`
      )
      .join(", ");
    lines.push(
      `High refund rate regions (>= ${minRefundRate}%): ${details}.`
    );
  }

  lines.push("", "## By Region");

  if (byRegion.length === 0) {
    lines.push("- No regional data available.");
  } else {
    for (const item of byRegion) {
      const regionName = item.region || "Unknown";
      const revenue = formatCurrency(item.revenue);
      const gross = formatCurrency(item.grossRevenue);
      const refunds = formatCurrency(item.refundTotal);
      const regRefundRate = formatPercent(item.refundRate);
      const count = Number(item.orderCount) || 0;
      const avg = formatCurrency(item.averageRevenue);
      const share = formatPercent(item.shareOfRevenue);
      lines.push(
        `- **${regionName}:** ${revenue} net (${gross} gross, ${refunds} refunds / ${regRefundRate} rate, ${share}, ${count} orders, avg ${avg})`
      );
    }
  }

  return lines.join("\n");
}

module.exports = { buildNarrative };