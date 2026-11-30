// The "How were these calls made?" window. Every number comes from data/how.json (build/export_how.py).
const q = id => document.getElementById(id);
const count = value => value.toLocaleString("en-US");
const DATASET = { "API-Bank": "API-Bank", "Berkeley-Function-Calling-Leaderboard": "BFCL (single turn)", NexusRaven_API_evaluation: "NexusRaven", ToolAlpaca: "ToolAlpaca" };

function node(tag, content = "", className) {
  const element = document.createElement(tag);
  element.append(...[content].flat());
  if (className) element.className = className;
  return element;
}
function table(caption, head, rows) {
  const wrap = node("div", "", "how-scroll");
  wrap.tabIndex = 0;
  const grid = node("table");
  const top = node("tr", head.map(text => node("th", text)));
  grid.append(node("caption", caption), node("thead", top), node("tbody", rows.map(row => node("tr", row.map(cell => node("td", cell))))));
  wrap.append(grid);
  return wrap;
}

function content(data) {
  const o = data.outcomes;
  const corrupted = o.syntax + o.semantic;
  const steps = node("ol", [
    node("li", `Tasks come from four public datasets. Each task pairs a conversation and tool definitions with a reference call, the known correct answer. A task is kept only if its reference call passes the tool schemas. ${count(data.excluded)} source records were left out, and ${count(data.total)} tasks remain.`),
    node("li", `Tasks whose reference holds no call become no-call tasks (${count(o.no_call_control)}). They come from the irrelevance items of BFCL and test whether a method invents a call.`),
    node("li", `For every other task, a seeded coin decides whether the call stays clean (${count(o.clean)}) or is broken (${count(corrupted)}).`),
    node("li", `A second coin picks the kind of damage: syntax errors that break the text (${count(o.syntax)}), or semantic errors that keep valid JSON but break its meaning (${count(o.semantic)}).`),
    node("li", `A broken task gets one to three errors, drawn uniformly. When an error cannot be applied, the task keeps fewer: ${count(data.errors["1"])} tasks have one, ${count(data.errors["2"])} have two and ${count(data.errors["3"])} have three.`),
    node("li", `The random choices use the fixed seed ${data.seed}, so the same benchmark can be built again.`)
  ]);
  const operators = (title, rows) => table(title, ["Error", "What it does", "Times used", "A real task with only this error"], rows.map(row => {
    let example = "No task has only this error.";
    if (row.example) {
      const link = node("a", `Open call #${row.example.number}`);
      link.href = "#bench=" + row.example.number;
      link.addEventListener("click", () => q("how").close());
      const details = node("details", [node("summary", "Before and after"), node("strong", "Reference"), node("pre", row.example.before),
        node("strong", "Broken"), node("pre", row.example.after), link]);
      example = details;
    }
    return [row.name, row.text, count(row.count), example];
  }));
  return [
    steps,
    table("Where the tasks come from", ["Dataset", "Tasks"], Object.entries(data.datasets).map(([key, value]) => [DATASET[key] ?? key, count(value)])),
    operators("13 syntax errors", data.operators.syntax),
    operators("13 semantic errors", data.operators.semantic),
    node("h4", "How a repair is scored"),
    node("p", "Because every broken call starts from a known correct call, the intended answer is known. A repair counts as correct only when the result is valid and matches the reference, with an accepted status."),
    node("h4", "What this does not show"),
    node("p", "These are injected errors. Real models make different errors, which the paper measures separately. The benchmark tasks also belong to the pool used to refine the rules.")
  ];
}

export function startHow() {
  const dialog = q("how");
  let loaded = false;
  q("how-open").addEventListener("click", async () => {
    dialog.showModal();
    if (loaded) return;
    try {
      const response = await fetch("./data/how.json");
      if (!response.ok) throw Error(response.status);
      q("how-body").replaceChildren(...content(await response.json()));
      loaded = true;
    } catch {
      q("how-body").textContent = "The explanation could not load. Close this window and try again.";
    }
  });
  q("how-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });   // a click outside
}
