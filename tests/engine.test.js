const test = require("node:test"),
  assert = require("node:assert/strict");
const { predict, parseCSV, evaluate } = require("../engine.js");
const q = {
  team: "Iron",
  gold: 0,
  objective: "Dragon",
  minute: 13,
  side: "Blue",
};
const rows = Array.from({ length: 12 }, (_, i) => ({
  ...q,
  match: "g" + i,
  response: "Contest",
}));
test("one game cannot masquerade as a dozen", () => {
  const samples = rows.map((r, i) => ({ ...r, minute: i + 8, match: "g1" }));
  assert.equal(predict(samples, q).support, 1);
  assert.equal(predict(samples, q).leader, -2);
  assert.equal(evaluate(samples).calls, 0);
});
test("abstain when the evidence is thin, remote or evenly split", () => {
  assert.equal(predict(rows.slice(0, 3), q).leader, -2);
  assert.equal(predict(rows, { ...q, gold: -8000 }).support, 0);
  assert.equal(
    predict(
      rows.map((r, i) => (i < 6 ? r : { ...r, response: "Trade" })),
      q,
    ).leader,
    -1,
  );
});
test("match ties on boundary retain equal neighbors", () => {
  const data = rows.concat({ ...rows[0], match: "g12", response: "Yield" });
  const a = predict(data, q);
  assert.equal(a.support, 13);
  assert.equal(a.leader, 0);
  assert.deepEqual(a, predict(data.reverse(), q));
  assert.equal(
    a.percentages.reduce((x, y) => x + y),
    100,
  );
});
test("exclude other teams and objectives", () => {
  for (const change of [{ team: "Other" }, { objective: "Baron" }])
    assert.equal(predict(rows, { ...q, ...change }).support, 0);
});
test("gold and side can change the call", () => {
  const data = rows.concat(
    rows.map((r) => ({
      ...r,
      match: r.match + "x",
      gold: 3000,
      side: "Red",
      response: "Trade",
    })),
  );
  assert.equal(predict(data, q).leader, 0);
  assert.equal(predict(data, { ...q, gold: 3000, side: "Red" }).leader, 1);
});
test("CSV rejects invalid or repeated observations", () => {
  const h = "team,match,minute,objective,side,gold,response\n",
    line = '"Iron",G1,12,Baron,Blue,-1500,Trade';
  assert.equal(parseCSV(h + line)[0].gold, -1500);
  for (const bad of [
    line + "\n" + line,
    line.replace("-1500", ""),
    line.replace("Iron", "<img>"),
    line + ",",
    line.replace("Trade", "Unknown"),
  ])
    assert.throws(() => parseCSV(h + bad));
});
test("every gold scenario sums to 100 after rounding", () => {
  const data = parseCSV(require("fs").readFileSync("sample.csv","utf8"));
  for(let gold=-5000;gold<=5000;gold+=500){
    const p=predict(data,{...q,team:"Ironclad",minute:14,gold});
    assert.equal(p.percentages.reduce((a,b)=>a+b,0),100,"gold="+gold);
  }
});
