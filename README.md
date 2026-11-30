# ReportPilot AI

A Node.js CLI tool that summarizes regional sales CSV data into structured Markdown, JSON, or CSV reports.

## Usage

Run with default `data/sales.csv` and output to `report.md`:

```bash
node src/index.js
```

Pass a custom CSV input file:

```bash
node src/index.js path/to/sales.csv
```

Write the generated report to a custom output file using `--out`, or print directly with `--stdout`:

```bash
node src/index.js data/sales.csv --out custom-report.md
node src/index.js data/sales.csv --format json --stdout
```

## CSV Columns

* **Region (required):** `Region`, `Territory`, `Market`, `Area`, or `Zone`
* **Revenue (required):** `Revenue`, `Amount`, `Total`, `Sales`, `Price`, `Net`, or `Gross` (supports currency symbols, commas, and parentheses negatives)
* **Refunds / Adjustments (optional):** `Refunds`, `Refund`, `Adjustments`, or `Adjustment` (deducted from gross revenue to compute net revenue and refund rate)

## Testing

Run the test suite:

```bash
npm test
```

### Options

* `--format <markdown|json|csv>` — Select output format (default: `markdown`)
* `--stdout` — Print report to standard output instead of writing a file
* `--brief` — Output a concise executive brief
* `--region <name>` — Filter analysis to a single region
* `--compare <file.csv>` — Compare current metrics and regional movers against a baseline CSV
* `--target <amount>` — Show revenue goal progress, remaining gap, and estimated extra orders needed
* `--min-revenue <amount>` — Filter regional breakdown to regions with revenue >= amount
* `--sort-by <metric>` — Sort regional breakdown by `revenue`, `orderCount`, `averageRevenue`, or `refundRate`
* `--top-regions <n>` — Limit regional breakdown to top `N` regions (applied after `--sort-by`)
* `--min-refund-rate <pct>` — Flag regions with refund rate >= pct (default: `10`)
* `--fail-on-refund-rate` — Exit with code `1` if any region meets `--min-refund-rate`

### Threshold Alert Example

```bash
node src/index.js data/sales.csv --min-refund-rate 25 --fail-on-refund-rate --stdout
```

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

## Before → After Demo

**Input (`examples/messy-sales.csv`):**
Order_Date,Channel_Name,Item_Title,Units_Sold,Gross_Amt

**Output (`examples/clean-report.md`):**
Net revenue is $1103.86 across 5 orders (avg $220.77); top region is Amazon at $503.96 (45.7%), followed by Shopify ($419.92) and POS_Store ($179.98).

## Custom CSV Mapping & Report Setup ($75–$100)

If you export weekly sales CSVs from Shopify, Amazon, Square, or a POS system and want this running automatically on your exact columns without touching JSON or CLI flags:

- **What you get:** A custom `map.json` profile tailored to your export headers, a 1-command run script, and a test run verified against your sample data.
- **Turnaround:** 24–48 hours.
- **Price:** $75 one-time (single CSV source) or $100 one-time (multi-channel / custom target setup).

### How to Request a Setup
1. Open a [GitHub Issue](https://github.com/PilotLabsStudio/reportpilot-ai/issues/new) titled **Custom Setup Request**.
2. Paste the **header row** (column names only—no real customer data) from your CSV export and note what report format you want.
3. I will reply with a working sample output first; you only pay if you want the permanent config delivered.
