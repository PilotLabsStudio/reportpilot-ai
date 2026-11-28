function buildNarrative(summary) {
  const entries = Object.entries(summary);
  const total = entries.reduce((acc, [, value]) => acc + value, 0);
  const regionLines = entries.map(([region, amount]) => `- **${region}:** $${amount}`);
  const regionsText = entries.map(([region, amount]) => `${region} ($${amount})`).join(" and ");
  const narrativeLine = entries.length > 0
    ? `Total revenue is $${total} across ${regionsText}.`
    : "No valid sales records found.";

  return [
    "# Sales Report",
    "",
    "## Summary",
    narrativeLine,
    "",
    "## By Region",
    ...regionLines
  ].join("\n");
}

module.exports = { buildNarrative };