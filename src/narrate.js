function buildNarrative(summary) {
  const entries = Object.entries(summary);
  if (entries.length === 0) {
    return "No valid sales data found.";
  }

  const totalRevenue = entries.reduce((sum, [, amount]) => sum + amount, 0);
  const parts = entries.map(([region, amount]) => `${region} ($${amount})`);

  return `Total revenue is $${totalRevenue} across ${parts.join(" and ")}.`;
}

module.exports = { buildNarrative };