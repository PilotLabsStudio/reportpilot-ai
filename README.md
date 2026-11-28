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