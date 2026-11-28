# ReportPilot AI

A Node.js CLI tool that summarizes regional sales CSV data into a structured Markdown report.

## Usage

Run with default sales data:

```
node src/index.js```


Pass a custom CSV file:

```
node src/index.js path/to/sales.csv```


Write to a custom output file:

```
node src/index.js data/sales.csv --out custom-report.md```


## Testing

Run the unit test suite:

```
npm test```