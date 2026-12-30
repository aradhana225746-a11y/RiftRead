"use strict";
const fs = require("node:fs");
const { parseCSV, predict } = require("../engine");
const rows = parseCSV(fs.readFileSync(process.argv[2], "utf8"));
const matches = [...new Set(rows.map((row) => row.match))];
const earlier = new Set(matches.slice(0, Math.floor(matches.length * 0.7)));
const training = rows.filter((row) => earlier.has(row.match));
const test = rows.filter((row) => !earlier.has(row.match));
let calls = 0, correct = 0, baseline = 0;
for (const row of test) {
  const pool = training.filter((past) => past.team === row.team);
  const result = predict(pool, row);
  if (result.leader !== 0 && result.leader !== 2) continue;
  calls++;
  const captures = pool.filter((past) => past.response === "Contest").length;
  const majority = captures * 2 >= pool.length ? "Contest" : "Yield";
  if ((result.leader === 0 ? "Contest" : "Yield") === row.response) correct++;
  if (majority === row.response) baseline++;
}
console.log(JSON.stringify({
  earlierMatches: earlier.size,
  heldOutMatches: matches.length - earlier.size,
  testTeamRows: test.length, calls, correct, baseline
}, null, 2));
