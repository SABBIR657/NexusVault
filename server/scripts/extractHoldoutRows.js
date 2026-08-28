const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");

// Same CSV used throughout the project
const CSV_PATH = path.join(__dirname, "../data/retail_store_inventory.csv");

const MEMBERS = {
  mahin: { tag: "Week11_Mahin", startRow: 4000, count: 5 },
  munam: { tag: "Week11_Munam", startRow: 4005, count: 5 },
  abdullah: { tag: "Week11_Abdullah", startRow: 4010, count: 5 },
};

function parseArgs() {
  const args = {};
  process.argv.slice(2).forEach((arg) => {
    const [key, value] = arg.replace(/^--/, "").split("=");
    args[key] = value;
  });
  return args;
}

const args = parseArgs();
const memberKey = args.member;

if (!memberKey || !MEMBERS[memberKey]) {
  console.error("Usage: node extractHoldoutRows.js --member=mahin|munam|abdullah");
  process.exit(1);
}

const { tag, startRow, count } = MEMBERS[memberKey];

const fileContent = fs.readFileSync(CSV_PATH, "utf-8");
const allRows = parse(fileContent, { columns: true, trim: true });
const targetRows = allRows.slice(startRow, startRow + count);

// Tag each row with its source batch and original CSV index, per Task 1's traceability requirement
const taggedRows = targetRows.map((row, i) => ({
  ...row,
  source_batch: tag,
  original_csv_index: startRow + i,
}));

const outDir = path.join(__dirname, "week11_output");
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

// Write as both CSV (for the ZIP evidence) and JSON (easy to re-check programmatically)
const headers = Object.keys(taggedRows[0]);
const csvLines = [headers.join(",")];
taggedRows.forEach((row) => {
  csvLines.push(headers.map((h) => `"${String(row[h]).replace(/"/g, '""')}"`).join(","));
});

fs.writeFileSync(path.join(outDir, `${tag}_raw_rows.csv`), csvLines.join("\n"));
fs.writeFileSync(path.join(outDir, `${tag}_raw_rows.json`), JSON.stringify(taggedRows, null, 2));

console.log(`Extracted ${taggedRows.length} rows for ${tag}:`);
console.log(`  CSV indices: ${startRow} to ${startRow + count - 1}`);
console.log(`  Written to week11_output/${tag}_raw_rows.csv and .json`);