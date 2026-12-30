"""Build an outcome-proxy fixture from a local Oracle's Elixir CSV."""
import csv
import hashlib
import sys

with open(sys.argv[1], newline="", encoding="utf-8-sig") as source:
    rows = [
        row for row in csv.DictReader(source)
        if row["position"] == "team" and row["league"] in ("LCK", "LPL", "LEC", "LTA N")
        and row["datacompleteness"] == "complete" and row["firstdragon"] in ("0", "1")
        and row["golddiffat10"] and row["teamid"]
    ]

writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow(["team", "match", "minute", "objective", "side", "gold", "response"])
for row in sorted(rows, key=lambda r: (r["date"], r["gameid"], r["side"])):
    # Use compact, deterministic IDs to meet RiftRead's input limits.
    team = "T" + hashlib.sha256(row["teamid"].encode()).hexdigest()[:16]
    match = "M" + hashlib.sha256(row["gameid"].encode()).hexdigest()[:16]
    writer.writerow([team, match, 10, "Dragon", row["side"],
                     int(float(row["golddiffat10"])),
                     "Contest" if row["firstdragon"] == "1" else "Yield"])
