# ReportPilot AI

A Node.js CLI tool that summarizes regional sales CSV data into a structured Markdown report (report.md).

## Usage

Run with default `data/sales.csv` and output to `report.md`:

```bash
node src/index.js
```

Pass a custom CSV input file:

```bash
node src/index.js path/to/sales.csv
```

Write the generated report to a custom output file using `--out`:

```bash
node src/index.js data/sales.csv --out custom-report.md
```

## Testing

Run the unit test suite:

```bash
npm test
```

### Options

* `--min-refund-rate <pct>` — Flag regions with refund rate >= pct (default: `10`)
* `--fail-on-refund-rate` — Exit with code `1` if any region meets `--min-refund-rate`

* `--compare <file.csv>` - Compare current metrics and regional movers against a prior CSV.
* `--target <amount>` - Show revenue goal progress, remaining gap, and estimated extra orders needed.
* `--min-revenue <amount>` - Filter regional reporting to regions with revenue >= amount (non-negative number).
* `--sort-by <metric>` - Sort regional breakdown by `revenue`, `orderCount`, `averageRevenue`, or `refundRate`.
* `--top-regions <n>` - Limit regional breakdown to top N regions. When both `--sort-by` and `--top-regions` are passed, regional rows are sorted by the chosen metric first and then sliced to the top N regions. - Limit regional reporting to the top `N` revenue-generating regions (positive integer).

### Threshold Alert Example

```bash
node src/index.js data/sales.csv --min-refund-rate 25 --fail-on-refund-rate --stdout


### Insights

Reports automatically surface regional concentration risk, repeat order momentum, single-order growth potential, and refund alerts.

## Demo

Run a sample period-over-period and target comparison report:

```bash
npm run demo
```

Run a concise executive brief demo:

```bash
npm run demo:brief
```
