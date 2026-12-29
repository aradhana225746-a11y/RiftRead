"use strict";
const actions = ["Contest", "Trade", "Yield"],
  targets = ["Dragon", "Herald", "Baron"];
const columns = "team,match,minute,objective,side,gold,response";
function parseCSV(raw) {
  // Line-based CSV with quoted fields and doubled quotes. No embedded newlines.
  const lines = raw
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  if (lines.length > 5001) throw Error("Use at most 5,000 observations.");
  function fields(line, i) {
    const parts = [];
    let s = line;
    while (s.length) {
      const part = /^(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/.exec(s);
      if (!part) throw Error("Invalid quoting at line " + i);
      parts.push((part[1] ?? part[2]).replaceAll('""', '"').trim());
      s = s.slice(part[0].length);
    }
    if (line.endsWith(",")) parts.push("");
    return parts;
  }
  const header = fields(lines.shift(), 1).map((x) => x.toLowerCase());
  if (header.join(",") !== columns)
    throw Error("Use the seven columns in the sample file, in order.");
  if (!lines.length) throw Error("Include at least one observation.");
  const seen = new Set();
  return lines.map((line, index) => {
    const f = fields(line, index + 2),
      [team, match, time, objective, side, delta, response] = f;
    const fail = (why) => {
      throw Error("Line " + (index + 2) + ": " + why);
    };
    if (f.length !== 7) fail("expected seven columns.");
    if (
      ![team, match].every((t) =>
        /^[\p{L}\p{N}][\p{L}\p{N} ._#-]{0,39}$/u.test(t),
      )
    )
      fail("check team and match names.");
    if (!/^\d+$/.test(time) || +time < 1 || +time > 90)
      fail("minute must be 1–90.");
    if (
      !targets.includes(objective) ||
      !["Blue", "Red"].includes(side) ||
      !actions.includes(response)
    )
      fail("check objective, side or response spelling.");
    if (!/^-?\d+$/.test(delta) || Math.abs(+delta) > 50000)
      fail("gold must be an integer from -50000 to 50000.");
    const key = JSON.stringify([team, match, +time, objective]);
    if (seen.has(key)) fail("duplicate observation.");
    seen.add(key);
    return {
      team,
      match,
      minute: +time,
      objective,
      side,
      gold: +delta,
      response,
    };
  });
}
function predict(rows, q) {
  const unique = new Map();
  for (const row of rows) {
    if (row.team !== q.team || row.objective !== q.objective) continue;
    const d =
      Math.abs(row.gold - q.gold) / 2000 +
      Math.abs(row.minute - q.minute) / 4 +
      (row.side === q.side ? 0 : 0.8);
    const prev = unique.get(row.match);
    if (!prev || d < prev.d || (d === prev.d && row.minute < prev.minute))
      unique.set(row.match, { ...row, d });
  }
  const sorted = [...unique.values()].sort(
    (a, b) => a.d - b.d || a.match.localeCompare(b.match),
  );
  const near = sorted.filter(
    (r) => r.d <= Math.min(2.5, sorted[11]?.d ?? Infinity) + 1e-8,
  );
  const support = near.length;
  const weights = actions.map((action) =>
    near.reduce((s, r) => s + (r.response === action ? 1 / (1 + r.d) : 0), 1),
  );
  const sum = weights.reduce((a, b) => a + b);
  const scores = weights.map((w) => (100 * w) / sum);
  const order = [0, 1, 2].sort((a, b) => scores[b] - scores[a]);
  const percentages = scores.map(Math.floor);
  const fractions = [0, 1, 2].sort((a, b) => (scores[b] % 1) - (scores[a] % 1));
  const remaining = 100 - percentages.reduce((a, b) => a + b);
  for (let j = 0; j < remaining; j++)
    percentages[fractions[j]]++;
  const leader =
    support < 4 ? -2 : scores[order[0]] - scores[order[1]] < 8 ? -1 : order[0];
  return { near, percentages, leader, support, total: sorted.length };
}
// Each evaluation game is excluded in full, even if it contains several setups.
function evaluate(rows) {
  let calls = 0,
    hits = 0,
    base = 0;
  const samples = rows.slice(-120);
  for (const q of samples) {
    const train = rows.filter(
      (r) => r.match !== q.match && r.objective === q.objective,
    );
    const pred = predict(train, q);
    if (pred.leader < 0) continue;
    calls++;
    if (actions[pred.leader] === q.response) hits++;
    const count = actions.map(
      (a) => train.filter((r) => r.response === a).length,
    );
    if (actions[count.indexOf(Math.max(...count))] === q.response) base++;
  }
  return { calls, hits, base, n: samples.length };
}
if (typeof module !== "undefined")
  module.exports = { predict, parseCSV, evaluate };
