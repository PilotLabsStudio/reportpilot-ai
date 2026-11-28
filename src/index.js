const path = require("path");
const { summarizeSalesCsv } = require("./summarize");
const { buildNarrative } = require("./narrate");

const inputArg = process.argv[2];
const csvPath = inputArg
  ? path.resolve(process.cwd(), inputArg)
  : path.join(__dirname, "..", "data", "sales.csv");

const summary = summarizeSalesCsv(csvPath);
const narrative = buildNarrative(summary);

console.log("Deterministic summary:", summary);
console.log("Narrative:", narrative);