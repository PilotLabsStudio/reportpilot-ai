function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toFixed(2)}`;
}

function formatPercent(value) {
  const num = Number(value) || 0;
  return `${num.toFixed(1)}%`;
}

function formatSignedCurrency(value) {
  const num = Number(value) || 0;
  if (num < 0) {
    return `-${formatCurrency(Math.abs(num))}`;
  }
  if (num > 0) {
    return `+${formatCurrency(num)}`;
  }
  return formatCurrency(0);
}

function formatSignedNumber(value, decimals = 0) {
  const num = Number(value) || 0;
  const formatted = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  if (num > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

function pluralize(count, singular, plural) {
  return Number(count) === 1 ? singular : plural;
}

function buildNarrative(summary, options = {}) {
  const isBrief = Boolean(options && options.brief);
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
        `- **${regionName}:** ${revenue} net (${gross} gross, ${refunds} refunds / ${regRefundRate} rate, ${share}, ${count} ${pluralize(count, "order", "orders")}, avg ${avg})`
      );
    }
  }

  if (summary?.comparison && typeof summary.comparison === "object") {
    const c = summary.comparison;
    const pctText =
      typeof c.revenuePctChange === "number"
        ? ` (${formatSignedNumber(c.revenuePctChange, 1)}%)`
        : "";
    const moverText = c.biggestMover
      ? ` Biggest mover: ${c.biggestMover.region} (${formatSignedCurrency(c.biggestMover.revenueDelta)}).${
          c.biggestMover.status === "new"
            ? " New region."
            : c.biggestMover.status === "dropped"
            ? " Dropped from current set."
            : ""
        }`
      : "";
    lines.push(
      "",
      "## Period Comparison",
      `Net revenue change: ${formatSignedCurrency(c.revenueDelta)}${pctText}; orders ${formatSignedNumber(c.orderDelta)}; avg order ${formatSignedCurrency(c.averageRevenueDelta)}; refund rate ${formatSignedNumber(c.refundRateDelta, 1)} pts.${moverText}`
    );
  }

  if (summary?.target && typeof summary.target === "object") {
    const t = summary.target;
    const statusLine =
      t.gap === 0
        ? `Target reached: ${formatCurrency(t.currentRevenue)} meets or exceeds ${formatCurrency(t.amount)} (${formatPercent(t.achievementPct)}).${
            t.achievementPct > 100
              ? ` Surpassed by ${formatCurrency(t.currentRevenue - t.amount)}.`
              : ""
          }`
        : `${formatPercent(t.achievementPct)} achieved (${formatCurrency(t.currentRevenue)} of ${formatCurrency(t.amount)}); ${formatCurrency(t.gap)} remaining${
            typeof t.estimatedOrdersNeeded === "number"
              ? ` (~${t.estimatedOrdersNeeded} additional ${pluralize(t.estimatedOrdersNeeded, "order", "orders")} at ${formatCurrency(averageRevenue)} avg)`
              : ""
          }.`;
    lines.push("", "## Target", statusLine);
  }

  const insights = buildInsights({
    target: summary?.target,
    totalRevenue,
    grossRevenue,
    refundTotal,
    refundRate,
    orderCount,
    averageRevenue,
    byRegion,
  });
  lines.push("", "### Insights");
  for (const insight of insights) {
    lines.push(`- ${insight}`);
  }

  if (isBrief) {
    const briefLines = [
      "# Executive Brief",
      `- **Revenue:** ${formatCurrency(totalRevenue)} net (${formatCurrency(grossRevenue)} gross, ${formatPercent(refundRate)} refund rate) across ${orderCount} ${pluralize(orderCount, "order", "orders")} (avg ${formatCurrency(averageRevenue)}).`,
    ];

    if (summary?.comparison && typeof summary.comparison === "object") {
      const c = summary.comparison;
      const pctText =
        typeof c.revenuePctChange === "number"
          ? ` (${formatSignedNumber(c.revenuePctChange, 1)}%)`
          : "";
      const moverText = c.biggestMover
        ? `; top mover: ${c.biggestMover.region} (${formatSignedCurrency(c.biggestMover.revenueDelta)})`
        : "";
      briefLines.push(
        `- **Vs. Baseline:** ${formatSignedCurrency(c.revenueDelta)}${pctText}, ${formatSignedNumber(c.orderDelta)} ${pluralize(Math.abs(c.orderDelta), "order", "orders")}${moverText}.`
      );
    }

    if (summary?.target && typeof summary.target === "object") {
      const t = summary.target;
      const ordersText =
        typeof t.estimatedOrdersNeeded === "number" && t.gap > 0
          ? `; ~${t.estimatedOrdersNeeded} more ${pluralize(t.estimatedOrdersNeeded, "order", "orders")} needed`
          : "";
      briefLines.push(
        `- **Target:** ${formatPercent(t.achievementPct)} of ${formatCurrency(t.amount)} (${formatCurrency(t.gap)} remaining${ordersText}).`
      );
    }

    if (insights.length > 0) {
      briefLines.push(`- **Priority Focus:** ${insights[0]}`);
    }

    return briefLines.join("\n");
  }

  return lines.join("\n");
}

module.exports = { buildNarrative };

function buildInsights(summary) {
  const insights = [];
  const byRegion = Array.isArray(summary?.byRegion) ? summary.byRegion : [];
  const totalRevenue = Number(summary?.totalRevenue ?? 0);
  const overallAvg = Number(summary?.averageRevenue ?? 0);
  const overallRefundRate = Number(summary?.refundRate ?? 0);

  if (byRegion.length === 0 || totalRevenue <= 0) {
    return ["No regional revenue data available to generate insights. Action: import a CSV with valid positive revenue rows."];
  }

  const topRegion = byRegion[0];
  const topName = topRegion.region || "Unknown";
  const topRevenue = Number(topRegion.revenue ?? 0);
  const topShare = Number(
    topRegion.shareOfRevenue ?? (topRevenue / totalRevenue) * 100
  );

  if (topShare >= 60) {
    const atRiskIfSlowdown = topRevenue * 0.2;
    insights.push(
      `Concentration risk: ${topName} accounts for ${topShare.toFixed(1)}% of total revenue (${formatCurrency(topRevenue)} of ${formatCurrency(totalRevenue)}; a 20% dip there equals ~${formatCurrency(atRiskIfSlowdown)}). Action: expand pipeline or promotions in secondary regions.`
    );
  }

  const repeatRegions = byRegion.filter((item) => Number(item.orderCount ?? 0) >= 2);
  if (repeatRegions.length > 0) {
    const lead = repeatRegions[0];
    const leadName = lead.region || "Unknown";
    const leadOrders = Number(lead.orderCount ?? 0);
    const leadAvg = Number(lead.averageRevenue ?? 0);
    const leadNet = Number(lead.revenue ?? 0);
    insights.push(
      `Repeat momentum in ${leadName}: ${leadOrders} orders averaging ${formatCurrency(leadAvg)} each (${formatCurrency(leadNet)} net). Action: protect retention with loyalty or bundle perks.`
    );
    if (repeatRegions.length > 1) {
      const others = repeatRegions
        .slice(1)
        .map((r) => `${r.region || "Unknown"} (${Number(r.orderCount ?? 0)} orders, ${formatCurrency(Number(r.revenue ?? 0))} net)`)
        .join(", ");
      insights.push(
        `Additional repeat regions: ${others}. Action: replicate top-region bundle or retention offers across repeat accounts.`
      );
    }
  }

  for (const item of byRegion) {
    const regionName = item.region || "Unknown";
    const orders = Number(item.orderCount ?? 0);
    const avg = Number(item.averageRevenue ?? 0);
    const refundRate = Number(item.refundRate ?? 0);
    const gross = Number(item.grossRevenue ?? item.revenue ?? 0);
    const net = Number(item.revenue ?? 0);

    if (orders === 1 && overallAvg > 0 && avg >= overallAvg * 0.9) {
      const oneRepeatUpside = avg > 0 ? avg : overallAvg;
      insights.push(
        `Growth opportunity in ${regionName}: single order at ${formatCurrency(avg)} matches or beats overall average (${formatCurrency(overallAvg)}); 1 repeat order adds ~${formatCurrency(oneRepeatUpside)} upside. Action: trigger a targeted follow-up or re-order offer.`
      );
    }

    if (refundRate >= 10 || (gross > 0 && net < gross * 0.9)) {
      const leakDollars = Math.max(0, gross - net);
      insights.push(
        `Revenue leak alert in ${regionName}: refund rate is ${refundRate.toFixed(1)}% (${formatCurrency(leakDollars)} gap between ${formatCurrency(gross)} gross and ${formatCurrency(net)} net). Action: audit return reasons, product expectations, and fulfillment quality.`
      );
    }
  }

  if (overallRefundRate > 0 && overallRefundRate < 10) {
    insights.push(
      `Overall refund rate is ${overallRefundRate.toFixed(1)}%, within a low-friction range. Action: keep current fulfillment and onboarding checks in place.`
    );
  }

  if (insights.length === 0) {
    insights.push(
      `Baseline performance across ${byRegion.length} region(s) at ${formatCurrency(overallAvg)} average order value. Action: test repeat-order outreach or upsells to lift order count.`
    );
  }

  return insights;
}

module.exports.buildInsights = buildInsights;
