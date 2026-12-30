# RiftRead | The 77% call that needed a second number
**Best AI-Powered Workflow Story · Cloud9 × JetBrains**

At minute 14, with even gold, the dashboard makes a compelling case for owning the river. Contest gets 77% of the weighted vote. A coach looking at that number might reasonably ask how often the tool gets it right.

That question changed the interface.

## From a brief to a testable decision

The creator's brief was “build the ai esports coaching tool from scratch and document everything for the bonus prize too”. OpenAI Codex handled the technical design, implementation, checks, demo capture and initial writing. The creator chose the goal. Codex selected the scouting scenario and made the implementation decisions. No professional team review or field testing is claimed.

Codex built a repeatable synthetic dataset and a small nearest-neighbor classifier that runs entirely in the browser. A coach can inspect the specific games behind a recommendation. The trade-off is that the tool needs consistently labeled observations. The practice drills are written rules. No prompts or scrim data go to a hosted model during use.

## When the baseline won

Early in the build, evaluation lived inside Model details. Codex ran a leave-one-game-out comparison for all three fictional teams. On Ironclad, the classifier made 92 decisive calls in 120 cases. It got 57 right. Always taking the most common response for the objective got **59** right on those same cases.

The 77% was a vote share for one setup. The 57/92 measured a different thing, performance across setups. Hiding that distinction behind a click made the strongest-looking number too easy to trust. Codex brought the comparison into the scouting view beside the gold sensitivity analysis. The [dashboard](evidence/scouting.png) and [evaluation protocol](README.md#retrospective-check-on-the-bundled-data) show the result.

## A bug six passing tests missed

At −3,000 gold the display read 49%, 36%, 14%. One point was missing. Codex expanded the check to every 500-gold step from −5,000 to +5,000. The first failing case was already at −4,000.

The rounding loop recalculated how many points were left after each award while also advancing its counter. When two points were missing, it stopped after one. Computing the deficit once fixed the loop. The original example now reads **49%, 36%, 15%**.

[Failing run](evidence/rounding-before.txt) · [Patch](evidence/rounding.patch) · [Passing run](evidence/rounding-after.txt) · [Regression test](tests/engine.test.js)

## Where JetBrains changed the build

Codex ran PyCharm Community 2024.3.5 through its command-line inspection and formatting tools. The [first inspection](evidence/pycharm/first-pass.txt) identified [three gradient stops missing offsets](evidence/pycharm/RequiredAttributes.xml) in the generated page. Editing the page would have lost the fix on rebuild. Codex changed [the artwork generator](evidence/pycharm/artwork.patch) to emit explicit zero offsets and used a floating-point lower bound for a [numeric type warning](evidence/pycharm/PyTypeCheckerInspection.xml).

PyCharm's [formatter](evidence/pycharm/format.txt) processed four Python files. After regeneration, the [second inspection](evidence/pycharm/second-pass.txt) completed without those two inspection report categories. Other warnings remained. For example, the test server keeps the Python standard library's do_GET spelling because dispatch relies on it.

To repeat the inspection from the project root with PyCharm installed, choose a fresh output directory and run

```sh
"$PYCHARM_HOME/bin/inspect.sh" "$PWD" "$PWD/.idea/inspectionProfiles/RiftRead.xml" /tmp/riftread-inspection -v2
```

## What was verified

[Seven engine tests and Chromium checks](evidence/verification.txt) cover the voting logic, thin evidence, imports, library filtering, saved notes and exports. The [demo script](tests/demo.py) captures the running interface. The next meaningful test needs permissioned scrim data and a coach who labels outcomes before seeing the predictions. Until then, the demo demonstrates the workflow and its limits.

## Visual redesign

The creator asked for a minimal, neon, grainy cyberpunk interface. Codex directed OpenAI image generation to leave the left side of a panoramic dragon portrait dark for live scenario text. The build embeds the image locally. CSS adds print grain. After a second design review, the interface moved to a borderless layout with large percentages and one lime accent. The scenario controls sit beside the forecast on desktop and above it on mobile. Reviewing the 390-pixel capture revealed that the wide table pushed response labels off screen. The mobile version now groups each game's fields under its match ID. The earlier SVG generator remains here to reproduce the PyCharm work.
