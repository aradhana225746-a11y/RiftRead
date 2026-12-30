"use strict";
const $ = (id) => document.getElementById(id);
const iconPaths = {
  upload: "M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  pulse: "M1 12h5l4-9 4 18 4-9h5",
  aim: "M12 1v5m0 12v5M1 12h5m12 0h5M12 4a8 8 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0",
  info: "M12 2a10 10 0 1 0 .01 0M12 11v5m0-9v.5",
  save: "M6 3h12v18l-6-4-6 4Z",
  Dragon: "M3 3l8 5 4-4-1 5 7 4-1 4-7-1-4 5-1-7-5-4 5 1Z",
  Baron: "M2 4l6 6 4-7 4 7 6-6-4 14-6 3-6-3Z",
  Herald: "M2 12Q12-2 22 12Q12 26 2 12ZM12 9a3 3 0 1 0 .01 0",
  Contest: "M3 3l4 1 13 16M4 20 20 4l1 4M3 3l1 4 9 9m0 2 5-5M6 13l5 5",
  Trade: "M3 8h17l-4-4M21 16H4l4 4",
  Yield: "M12 2 3 6v5q0 6 9 11 9-5 9-11V6Z",
};
function icon(name) {
  return (
    '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    iconPaths[name] +
    '"/></svg></i>'
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((x) => (x.outerHTML = icon(x.dataset.icon)));
const colors = ["var(--lime)", "var(--blue)", "var(--orange)"];
let rows = parseCSV(demo),
  dataset = "Simulated data",
  q = {
    team: rows[0].team,
    side: "Blue",
    minute: 14,
    objective: "Dragon",
    gold: 0,
  };
let current,
  plays = [],
  page = 0,
  timer,
  view = "report",
  sessionOnly = false;
try {
  plays = JSON.parse(localStorage.getItem("riftread1") || "[]");
} catch {
  sessionOnly = true;
}
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const gold = (n) =>
  n === 0 ? "Even" : (n > 0 ? "+" : "−") + Math.abs(n).toLocaleString("en-US");
const summary = (x) =>
  x.team +
  " · " +
  x.side +
  " side · " +
  x.objective +
  " · " +
  x.minute +
  " min · " +
  gold(x.gold) +
  " gold";
const pool = () => rows.filter((r) => r.team === q.team);
function notify(msg) {
  clearTimeout(timer);
  $("toast").innerText = msg;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), 2800);
}
function saveLocal() {
  try {
    localStorage.setItem("riftread1", JSON.stringify(plays));
  } catch {
    sessionOnly = true;
  }
  $("count").innerText = plays.length;
}
function download(name, text) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
function show(content) {
  $("content").innerHTML = content;
  $("modal").showModal();
}
$("close").onclick = () => $("modal").close();
function navigation(next) {
  view = next;
  for (const p of ["report", "library", "book"]) $(p).hidden = p !== view;
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === view));
  $("export").hidden = view === "book";
  $("team").disabled = view === "book";
  if (view === "library") library();
  if (view === "book") book();
  scrollTo(0, 0);
}
document
  .querySelectorAll("[data-page]")
  .forEach((b) => (b.onclick = () => navigation(b.dataset.page)));
let validation;
function setup() {
  validation = null;
  $("team").replaceChildren(
    ...[...new Set(rows.map((r) => r.team))].map((x) => new Option(x, x)),
  );
  $("dataset").innerText = dataset + " ↓";
  $("count").innerText = plays.length;
  $("team").onchange = () => {
    validation = null;
    q.team = $("team").value;
    page = 0;
    render();
    library();
  };
  $("team").value = q.team;
  render();
}
function segment(el, items, field) {
  $(el).innerHTML = items
    .map(
      (x) =>
        '<button aria-pressed="' +
        (q[field] === x) +
        '">' +
        (field === "objective" ? icon(x) : "") +
        x +
        "</button>",
    )
    .join("");
  [...$(el).children].forEach(
    (b, i) =>
      (b.onclick = () => {
        q[field] = items[i];
        if (field === "objective") q.minute = [14, 18, 27][i];
        render();
        $(el).children[i].focus();
      }),
  );
}
function changeMinute(n) {
  q.minute = Math.max(1, Math.min(90, Math.round(n) || 1));
  render();
}
$("minute").onchange = (e) => changeMinute(+e.target.value);
$("minus").onclick = () => changeMinute(q.minute - 1);
$("plus").onclick = () => changeMinute(q.minute + 1);
$("gold").oninput = (e) => {
  q.gold = +e.target.value;
  render();
};
function coach(pred) {
  const lane = q.objective === "Dragon" ? "bot" : "top";
  const risk =
    q.gold >= 1500
      ? "They have a gold lead. Avoid a blind face-check."
      : q.gold <= -1500
        ? "Protect your lead by checking flank vision first."
        : "Keep a safe exit if their support disappears.";
  switch (pred.leader) {
    case 0:
      return [
        "Own the river first",
        "Expect a fight at " +
          q.objective +
          ". Push mid and " +
          lane +
          " before rotating support and jungle together. " +
          risk,
        "Pause 60 seconds before spawn. Assign the first ward, the sweeper and the player watching the flank.",
      ];
    case 1:
      return [
        "Cover the cross-map trade",
        "Expect pressure away from " +
          q.objective +
          ". Hold the opposite wave with one player while four secure vision. " +
          risk,
        "Run a four-one split. Call off the start if the enemy jungler enters river unseen.",
      ];
    case 2:
      return [
        "Secure it without chasing",
        "They tend to give up " +
          q.objective +
          ". Start after checking smite threats, then reset rather than chasing into fog. " +
          risk,
        "Rehearse a clean exit. Name the next wave to collect before finishing the objective.",
      ];
    case -1:
      return [
        "Prepare two calls",
        "The top two responses are within eight points. Scout their jungle route before committing to " +
          q.objective +
          ".",
        "Run the same setup twice. Practice a river collapse, then an opposite-lane push.",
      ];
    default:
      return [
        "Collect more evidence",
        "Fewer than four comparable matches. Try another minute or gold difference, or import more observations.",
        "Mark the enemy jungler’s position before the next objective and record the response.",
      ];
  }
}
function table(data, details) {
  if (!data.length) return "<p>No matching observations.</p>";
  return (
    '<div class="scroll"><table><thead><tr>' +
    [
      "Match",
      "Minute",
      "Objective",
      "Side",
      "Gold Δ",
      "Response",
      details ? "Distance" : "Inspect",
    ]
      .map((x) => "<th>" + x + "</th>")
      .join("") +
    "</tr></thead><tbody>" +
    data
      .map(
        (r) =>
          "<tr><td>" +
          esc(r.match) +
          "</td><td>" +
          r.minute +
          ":00</td><td>" +
          r.objective +
          "</td><td>" +
          r.side +
          "</td><td>" +
          gold(r.gold) +
          '</td><td style="color:' +
          colors[actions.indexOf(r.response)] +
          '">' +
          r.response +
          "</td><td>" +
          (details
            ? r.d.toFixed(2)
            : '<button class="accent" data-index="' +
              rows.indexOf(r) +
              '">Explore ↗</button>') +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function render() {
  segment("objectives", targets, "objective");
  segment("sides", ["Blue", "Red"], "side");
  $("gold").value = q.gold;
  $("minute").value = q.minute;
  $("delta").innerText = gold(q.gold);
  const objective = document.createElement("span");
  objective.textContent = q.objective;
  $("headline").replaceChildren(q.team + " ", objective);
  $("subtitle").innerHTML =
    new Set(pool().map((r) => r.match)).size +
    " matches<span>/</span>" +
    q.side +
    " side<span>/</span>Minute " +
    q.minute +
    "<span>/</span>" +
    gold(q.gold) +
    " gold";
  const p = predict(rows, q);
  current = p;
  const [title, plan, drill] = coach(p);
  $("advice").innerHTML =
    "<h3>" +
    title +
    "</h3><p>" +
    plan +
    '</p><div class="drill"><b>Practice drill</b>' +
    drill +
    "</div>";
  $("bars").innerHTML = actions
    .map((a, i) => {
      const value = p.support >= 4 ? p.percentages[i] : 0;
      return (
        '<div class="bar"><label><span style="color:' +
        colors[i] +
        '">' +
        icon(a) +
        "</span>" +
        a +
        '</label><div class="track"><div style="width:' +
        value +
        "%;background:" +
        colors[i] +
        '"></div></div><strong>' +
        (p.support >= 4 ? value + "%" : "—") +
        "</strong></div>"
      );
    })
    .join("");
  $("support").innerHTML =
    '<b class="accent">' +
    p.support +
    " of " +
    p.total +
    "</b> " +
    q.objective +
    " matches in range · " +
    (p.support < 4 ? "Too few examples" : "Weighted AI estimate");
  $("examples").innerHTML = table(p.near, true);
  $("save").disabled = p.support < 4;
  if (!validation) validation = evaluate(pool());
  const t = validation;
  $("benchmark").textContent = t.calls
    ? "Holdout test · " +
      t.calls +
      " calls in " +
      t.n +
      " setups · " +
      t.hits +
      " correct vs " +
      t.base +
      " for the simple baseline. " +
      (t.base >= t.hits
        ? "No improvement over baseline. Review the examples before relying on this call."
        : "Retrospective results only.")
    : "No eligible holdout calls for this opponent.";
  $("sweep").replaceChildren(
    ...[-3000, -1500, 0, 1500, 3000].map((g) => {
      const alt = predict(rows, { ...q, gold: g }),
        btn = document.createElement("button");
      btn.setAttribute("aria-pressed", g === q.gold);
      btn.innerHTML =
        "<span>" +
        gold(g) +
        '</span><strong style="color:' +
        (colors[alt.leader] || "var(--muted)") +
        '">' +
        (alt.leader === -2
          ? "Too few"
          : alt.leader === -1
            ? "Split"
            : actions[alt.leader] + " " + alt.percentages[alt.leader] + "%") +
        "</strong>";
      btn.onclick = () => {
        q.gold = g;
        render();
      };
      return btn;
    }),
  );
}
$("model").onclick = () => {
  const t = validation;
  show(
    "<h2>How the forecast works</h2><p>Local k-nearest neighbors compares the same opponent and objective. A 2,000 gold gap or four minutes adds one distance point. A different side adds 0.8. Lower is closer.</p><p>We keep one setup per game, up to 12 plus ties within distance 2.5. Each gets weight 1 / (1 + distance), plus one prior vote per response. The bars show weighted shares, not guaranteed outcomes.</p><p>Below four games the model abstains. A lead under eight percentage points produces a split call. Coaching tips come from a fixed playbook.</p><h3>Holdout check</h3><p>" +
      t.calls +
      " calls on " +
      t.n +
      " observations (last 120 at most). The entire match is excluded for each test. " +
      (t.calls
        ? "Model correct on " +
          t.hits +
          " of " +
          t.calls +
          " vs. " +
          t.base +
          " for the most frequent response to that objective."
        : "No calls to score.") +
      " This is a retrospective check on " +
      dataset.toLowerCase() +
      ", not a prospective accuracy claim.</p>",
  );
};
function library() {
  const term = $("search").value.toLowerCase(),
    f = $("filter").value;
  const data = pool().filter(
    (r) =>
      (f === "All objectives" || r.objective === f) &&
      (r.match + " " + r.response).toLowerCase().includes(term),
  );
  page = Math.min(page, Math.max(0, Math.ceil(data.length / 12) - 1));
  $("history").innerHTML = table(data.slice(12 * page, 12 * page + 12), false);
  $("results").innerText =
    data.length + " observations · Gold shown from the opponent’s perspective";
  $("prev").disabled = page === 0;
  $("more").disabled = 12 * (page + 1) >= data.length;
  $("page").innerText =
    "Page " + (page + 1) + " of " + Math.max(1, Math.ceil(data.length / 12));
  $("history")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const r = rows[b.dataset.index];
          q = {
            ...r,
            gold: Math.max(
              -5000,
              Math.min(5000, Math.round(r.gold / 500) * 500),
            ),
          };
          render();
          navigation("report");
          notify(
            "Scenario replay includes this match. Gold rounded to slider range.",
          );
        }),
    );
}
$("prev").onclick = () => {
  page--;
  library();
};
$("more").onclick = () => {
  page++;
  library();
};
$("search").oninput = $("filter").onchange = () => {
  page = 0;
  library();
};
function snapshot() {
  const p = current,
    [title, plan, drill] = coach(p);
  return {
    label: summary(q),
    dataset,
    title,
    plan,
    drill,
    note: "",
    scores:
      p.support < 4
        ? "Insufficient evidence"
        : actions.map((x, i) => x + " " + p.percentages[i] + "%").join(" · "),
    evidence: p.near.map(
      (r) =>
        r.match +
        " | " +
        r.minute +
        " min | " +
        r.side +
        " | " +
        gold(r.gold) +
        " | " +
        r.response +
        " | distance " +
        r.d.toFixed(2),
    ),
  };
}
function brief(p) {
  return [
    "## " + p.label,
    p.dataset + " · " + p.scores,
    p.title,
    p.plan,
    "Practice drill — " + p.drill,
    "Coach notes — " + p.note,
    "Comparable observations",
    p.evidence.map((x) => "- " + x).join("\n"),
  ].join("\n\n");
}
$("export").onclick = () =>
  download(
    "RiftRead-report.md",
    "# RiftRead scouting report\n\n" + brief(snapshot()),
  );
$("save").onclick = () => {
  const p = snapshot();
  if (
    plays.some(
      (x) =>
        x.label === p.label &&
        x.scores === p.scores &&
        x.dataset === p.dataset &&
        String(p.evidence) === String(x.evidence),
    )
  )
    return notify("Already in playbook");
  plays.unshift(p);
  saveLocal();
  notify(sessionOnly ? "Saved for this session only" : "Saved to playbook");
};
function book() {
  $("notes").disabled = !plays.length;
  $("plays").innerHTML = plays.length
    ? plays
        .map(
          (p, i) =>
            '<article class="panel play"><div class="row"><h2>' +
            esc(p.label) +
            '</h2><button data-remove="' +
            i +
            '">Remove</button></div><p>' +
            esc(p.dataset) +
            " · " +
            esc(p.scores) +
            "</p><h3>" +
            esc(p.title) +
            "</h3><p>" +
            esc(p.plan) +
            '</p><div class="drill">' +
            esc(p.drill) +
            '</div><textarea aria-label="Practice notes" maxlength="1500" placeholder="Add practice notes…" data-note="' +
            i +
            '">' +
            esc(p.note) +
            "</textarea></article>",
        )
        .join("")
    : '<article class="panel"><h2>No saved plays yet</h2><p>Use Save play on a scouting report to collect calls and add practice notes.</p><button class="solid" id="start">Open scouting</button></article>';
  if ($("start")) $("start").onclick = () => navigation("report");
  document.querySelectorAll("[data-note]").forEach(
    (x) =>
      (x.oninput = () => {
        plays[x.dataset.note].note = x.value;
        saveLocal();
      }),
  );
  document.querySelectorAll("[data-remove]").forEach(
    (x) =>
      (x.onclick = () => {
        if (confirm("Remove this play and its notes?")) {
          plays.splice(+x.dataset.remove, 1);
          saveLocal();
          book();
        }
      }),
  );
}
$("notes").onclick = () =>
  download("RiftRead-playbook.md", plays.map(brief).join("\n\n---\n\n"));
$("upload").onclick = $("dataset").onclick = () => {
  show(
    '<h2>Scouting data</h2><p>Start with simulated games or load your own reviewed match notes. Files stay in this tab. Reload to return to demo data. Saved plays and notes remain in this browser when storage is available.</p><button class="outline" id="sample">Download sample CSV</button> <button class="muted" id="reset">Use demo</button><h3>Import match notes</h3><p>One row per objective setup. Gold is the opponent’s lead in units of gold. Use Blue or Red and Dragon, Herald or Baron. Label each response Contest (fight), Trade (cross-map play) or Yield (give up). Use distinct match IDs. Up to 5,000 rows.</p><input type="file" id="csv" aria-label="Select CSV" accept=".csv,text/csv"><p id="error" role="alert"></p>',
  );
  $("sample").onclick = () => download("sample.csv", demo);
  function load(raw, name) {
    const parsed = parseCSV(raw),
      r = parsed[0];
    rows = parsed;
    dataset = name;
    q =
      name === "Simulated data"
        ? {
            team: r.team,
            minute: 14,
            objective: "Dragon",
            gold: 0,
            side: "Blue",
          }
        : {
            ...r,
            gold: Math.max(
              -5000,
              Math.min(5000, Math.round(r.gold / 500) * 500),
            ),
          };
    $("filter").selectedIndex = 0;
    $("search").value = "";
    page = 0;
    setup();
    navigation("report");
    $("modal").close();
    notify(rows.length + " observations loaded");
  }
  $("reset").onclick = () => load(demo, "Simulated data");
  $("csv").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 1500000) throw Error("File exceeds 1.5 MB.");
      load(await file.text(), "Imported CSV");
    } catch (err) {
      $("error").innerText = err.message;
    }
  };
};
setup();
