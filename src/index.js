const path = require("path");
const { summarizeSalesCsv } = require("./summarize");
const { buildNarrative } = require("./narrate");

const csvPath = path.join(__dirname, "..", "data", "sales.csv");
const summary = summarizeSalesCsv(csvPath);

console.log("Deterministic summary:", summary);
console.log("Narrative:", buildNarrative(summary));