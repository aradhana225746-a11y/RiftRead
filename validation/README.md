# Real-match engineering check

This check uses real 2025 Oracle’s Elixir team statistics, downloaded from a [pinned public mirror](https://raw.githubusercontent.com/DuNeSliM/lol-esports-win-probability/2b2e9183f10ef6763a8658cdf9a5542e11bc088e/data/2025_LoL_esports_match_data_from_OraclesElixir.csv). The CSV SHA-256 is `1adfa81d8ea54cd62b332d18f8a4089cb64331da448b11f0ff7084fac55ed406`. The source CSV is kept outside this repository.

We kept complete team rows from LCK, LPL, LEC and LTA North with ten-minute gold and first-Dragon results. The two teams in a match stay in the same partition. The first 751 matches by date and ID are training data and the last 323 are held out. The classifier uses its existing parameters. For comparison, the baseline predicts the team's majority outcome from earlier games on the same rows where RiftRead makes a binary call.

RiftRead called 491 of 646 held-out team rows (76.0% coverage), with 299 correct calls (60.9%). The baseline got 254 of those same 491 calls right (51.7%). The two team rows per match are related, so these counts should not be interpreted as independent trials.

## What the result measures

First-Dragon capture is the observed outcome. For compatibility with the engine, the fixture encodes captured as Contest and lost as Yield. The source gives no evidence of whether either team fought, traded, or conceded. First Dragon can also occur before minute 10, so the gold snapshot may already reflect the outcome. This is a retrospective outcome-proxy check on real records, not a forecast accuracy estimate or validation of coaching decisions. Prospective validation needs gold measured before the decision and response labels from event or video review.

Run from the project root with Python 3 and Node:

```sh
python validation/prepare.py /path/to/oracles-elixir-2025.csv >/tmp/riftread-proxy.csv
node validation/evaluate.js /tmp/riftread-proxy.csv
```

The proxy fixture is for evaluation only. The product demo continues to use clearly marked synthetic response labels.
