// Choose a call (three featured examples, any benchmark call, or a random one) and repair it live.
import { repair, SPACE } from "./engine.js?v=20261130f";

const q = id => document.getElementById(id);
const PAGE = 100;
const KIND = { clean: "Clean", no_call_control: "No call needed", syntax: "Syntax errors", semantic: "Semantic errors" };

function node(tag, text, attributes = {}) {
  const element = document.createElement(tag);
  element.textContent = text;
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}
const pretty = value => JSON.stringify(value, null, 2);

export function startBench({ show, play }) {
  let index = null, matches = [], page = 0, current = null, recorded = null, request = 0;
  const chunks = new Map();

  async function json(path) {
    const response = await fetch(path);
    if (!response.ok) throw Error(`${path}: HTTP ${response.status}`);
    return response.json();
  }
  function chunk(number) {
    if (!chunks.has(number)) {
      const loading = json(`./data/bench/chunk-${String(number).padStart(3, "0")}.json`);
      loading.catch(() => chunks.delete(number));          // a failed load can be tried again
      chunks.set(number, loading);
    }
    return chunks.get(number);
  }

  function setTask(task) {
    current = task;
    q("live-request").value = task.request;
    q("live-candidate").value = task.candidate;
    q("live-tools").value = pretty(task.tools);
    q("live-status").textContent = "";
    q("live-status").className = "muted";
  }

  // ---- the benchmark list -------------------------------------------------------------------
  function label(i) {
    const [dataset, kind, errors, correct] = index.rows[i];
    const count = errors ? ` · ${errors} error${errors > 1 ? "s" : ""}` : "";
    return `#${i + 1} · ${index.datasets[dataset][0]} · ${KIND[index.kinds[kind]]}${count} · paper run ${correct ? "✓" : "✗"}`;
  }
  function filter() {
    const want = ["bench-dataset", "bench-kind", "bench-errors", "bench-correct"].map(id => q(id).value);
    matches = [];
    index.rows.forEach((row, i) => {
      if (want.every((value, column) => value === "" || String(row[column]) === value)) matches.push(i);
    });
    page = 0;
    list();
  }
  function list() {
    const pages = Math.max(1, Math.ceil(matches.length / PAGE));
    page = Math.min(Math.max(page, 0), pages - 1);
    const select = q("bench-call");
    select.replaceChildren(node("option", matches.length ? "Choose a call…" : "No call matches these filters", { value: "" }),
      ...matches.slice(page * PAGE, (page + 1) * PAGE).map(i => node("option", label(i), { value: i })));
    q("bench-count").textContent = `${matches.length.toLocaleString("en-US")} of ${index.total.toLocaleString("en-US")} calls · page ${page + 1} of ${pages}`;
    q("bench-prev").disabled = page === 0;
    q("bench-next").disabled = page >= pages - 1;
  }

  async function open(i) {
    const ticket = ++request;
    q("bench-note").textContent = "Loading…";
    let data;
    try { data = await chunk(Math.floor(i / index.chunk)); }
    catch { if (ticket === request) q("bench-note").textContent = "This call could not load. Try again."; return; }
    if (ticket !== request) return;                          // a newer choice was made while loading
    const item = data.tasks[i % index.chunk];
    const [dataset, , , correct] = index.rows[i];
    const [name, license, url] = index.datasets[dataset];
    const note = q("bench-note");
    note.replaceChildren(`${label(i)}. Source: `, node("a", name, { href: url, target: "_blank", rel: "noopener" }),
      `, ${license}.` + (item.ops.length ? ` Injected errors: ${item.ops.join(", ").replaceAll("_", " ")}.` : ""));
    const wanted = matches.indexOf(i);
    if (wanted >= 0 && Math.floor(wanted / PAGE) !== page) { page = Math.floor(wanted / PAGE); list(); }
    q("bench-call").value = String(i);
    q("bench-number").value = i + 1;
    q("paper-run").hidden = false;
    q("paper-summary").textContent = `Paper run (with the corrector): status ${item.saved.status}, ${correct ? "matches the reference ✓" : "does not match the reference ✗"}`;
    q("paper-saved").textContent = pretty(item.saved.payload);
    q("paper-gold").textContent = pretty(item.gold);
    const task = { request: item.q, candidate: item.c, tools: data.toolsets[item.t] };
    setTask(task);
    recorded = { ...item.trace, candidate_text: task.candidate };
    show({ request: task.request, tools: task.tools, candidate_json: task.candidate }, recorded);
    play();                                                  // the recorded rules-only trace starts at once
    q("live-status").textContent = recorded.final.status === "needs_corrector"
      ? "Playing the recorded rules-only trace. This call also needs the corrector: press “Run live repair”."
      : "Playing the recorded rules-only trace.";
    history.replaceState(null, "", "#bench=" + (i + 1));
  }

  function random() {
    if (!matches.length) return;
    open(matches[Math.floor(Math.random() * matches.length)]);
  }

  // ---- live repair ----------------------------------------------------------------------------------
  async function run() {
    const status = q("live-status"), button = q("live-run");
    let tools;
    try { tools = JSON.parse(q("live-tools").value); }
    catch { status.textContent = "The tool definitions are not valid JSON."; status.className = "hole"; return; }
    const task = { request: q("live-request").value, candidate: q("live-candidate").value, tools };
    const ticket = ++request;
    button.disabled = true;
    status.className = "muted";
    status.textContent = "Repairing on Hugging Face… The first call can take a while.";
    try {
      const { summary, result } = await repair(task);
      if (ticket !== request) return;
      show({ request: task.request, tools: task.tools, candidate_json: task.candidate }, result.trace);
      play();
      status.textContent = summary;
      status.className = result.status === "ok" ? "valid" : result.status === "unresolved" ? "hole" : "";
      q("pipeline").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
    } catch (error) {
      if (ticket !== request) return;
      status.textContent = error.message + (recorded ? " The recorded steps below still play, and the paper result is under this box." : "");
      status.className = "hole";
    } finally {
      button.disabled = false;
    }
  }

  // ---- start -----------------------------------------------------------------------------------------
  async function load() {
    if (index) return;
    q("bench-count").textContent = "Loading the list…";
    try { index = await json("./data/bench/index.json"); }
    catch { q("bench-count").textContent = "The benchmark list could not load. Reload the page."; return; }
    const fill = (id, entries) => q(id).replaceChildren(node("option", q(id).dataset.all, { value: "" }),
      ...entries.map(([value, text]) => node("option", text, { value })));
    fill("bench-dataset", index.datasets.map(([name], i) => [i, name]));
    fill("bench-kind", index.kinds.map((kind, i) => [i, KIND[kind]]));
    fill("bench-errors", [0, 1, 2, 3].map(n => [n, `${n} injected error${n === 1 ? "" : "s"}`]));
    fill("bench-correct", [[1, "Paper run: correct ✓"], [0, "Paper run: not correct ✗"]]);
    filter();
  }
  async function source(name) {
    for (const button of document.querySelectorAll("[data-source]")) button.setAttribute("aria-pressed", String(button.dataset.source === name));
    q("bench-controls").hidden = name !== "bench";
    q("featured-controls").hidden = name !== "featured";
    q("model-controls").hidden = name !== "model";
    q("call-panel").hidden = name === "model";
    q("bench-note").hidden = name === "model";
    if (name === "bench") await load();
    else { request++; q("paper-run").hidden = true; }
  }

  for (const button of document.querySelectorAll("[data-source]")) button.addEventListener("click", () => {
    source(button.dataset.source);
    if (button.dataset.source === "featured") q("example").dispatchEvent(new Event("change"));
  });
  for (const id of ["bench-dataset", "bench-kind", "bench-errors", "bench-correct"]) q(id).addEventListener("change", filter);
  q("bench-call").addEventListener("change", event => { if (event.target.value !== "") open(Number(event.target.value)); });
  q("bench-prev").addEventListener("click", () => { page--; list(); });
  q("bench-next").addEventListener("click", () => { page++; list(); });
  q("bench-random").addEventListener("click", random);
  q("bench-go").addEventListener("submit", event => {
    event.preventDefault();
    const number = Number(q("bench-number").value);
    if (index && Number.isInteger(number) && number >= 1 && number <= index.total) open(number - 1);
    else q("bench-note").textContent = "Enter a number from 1 to 20,674.";
  });
  q("live-run").addEventListener("click", run);
  q("space-link").href = SPACE.replace("https://himanshu5trpth-checkjson.hf.space", "https://huggingface.co/spaces/himanshu5trpth/checkjson");

  async function fromHash() {
    const number = Number(new URLSearchParams(location.hash.slice(1)).get("bench"));
    if (!number) return;
    await source("bench");
    if (index && number >= 1 && number <= index.total) open(number - 1);
  }
  addEventListener("hashchange", fromHash);
  fromHash();

  return {
    // A featured example was chosen: fill the live boxes with it.
    featured(task) {
      request++;
      recorded = null;
      source("featured");
      setTask({ request: task.request, candidate: task.candidate_json, tools: task.tools });
      q("bench-note").textContent = "";
    }
  };
}
