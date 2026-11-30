// Hover, focus or click a pipeline box to see what it got and what it gave.
import { diff, snapshot } from "./pipeline.js?v=20261130e";

const pretty = value => JSON.stringify(value, null, 2);

function node(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

// What each step of one box received and returned. `trace` is the whole run, not only the steps played so far.
export function boxSteps(trace, box) {
  return trace.steps.flatMap((step, i) => {
    if (step.box !== box) return [];
    const input = step.text_before ?? snapshot(trace, i - 1);
    let output = snapshot(trace, i);
    if (box.startsWith("output.")) output = trace.final.payload == null ? (trace.final.failure ?? "No payload returned.") : pretty(trace.final.payload);
    return [{ number: i + 1, step, input, output }];
  });
}

export function startInspector(root, currentTrace) {
  const panel = node("div", "", "inspector");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Input and output of this box");
  panel.id = "inspector";
  panel.hidden = true;
  document.body.append(panel);
  let anchor = null, pinned = false, timer;

  function close() {
    clearTimeout(timer);
    panel.hidden = true;
    anchor?.setAttribute("aria-expanded", "false");
    anchor = null;
    pinned = false;
  }

  function place() {
    if (!anchor) return;
    const box = anchor.getBoundingClientRect(), margin = 12;
    panel.style.maxHeight = "";
    const width = panel.offsetWidth;
    panel.style.left = Math.max(margin, Math.min(box.left + box.width / 2 - width / 2, document.documentElement.clientWidth - width - margin)) + "px";
    const below = innerHeight - box.bottom - margin * 2, above = box.top - margin * 2;
    const under = below >= Math.min(panel.offsetHeight, 320) || below >= above;
    const room = Math.max(160, under ? below : above);
    panel.style.maxHeight = room + "px";
    panel.style.top = (under ? box.bottom + 6 : Math.max(margin, box.top - Math.min(panel.offsetHeight, room) - 6)) + "px";
  }

  function block(title, text, before) {
    const part = node("div", "", "inspector-part");
    const pre = node("pre", "");
    pre.tabIndex = 0;
    if (before === undefined) pre.textContent = text;
    else diff(pre, before, text);
    part.append(node("strong", title), pre);
    return part;
  }

  function open(box, pin) {
    const trace = currentTrace();
    if (!trace) return;
    clearTimeout(timer);
    anchor?.setAttribute("aria-expanded", "false");
    anchor = box;
    pinned = pin;
    anchor.setAttribute("aria-expanded", "true");
    const id = box.dataset.box;
    const head = node("div", "", "inspector-head");
    const shut = node("button", "×");
    shut.type = "button";
    shut.setAttribute("aria-label", "Close");
    shut.addEventListener("click", () => { const back = anchor; close(); back?.focus(); });
    head.append(node("h4", box.querySelector("strong").textContent), shut);
    const found = boxSteps(trace, id);
    const body = found.map(({ number, step, input, output }) => {
      const section = node("section", "");
      section.append(node("p", `Step ${number} of ${trace.steps.length}${step.rule ? " · rule " + step.rule.replaceAll("_", " ") : ""} · corrector ${step.model_used ? "used" : "not used"}`, "muted"),
        node("p", step.message ?? ""));
      const columns = node("div", "", "inspector-columns");
      const waiting = step.outcome === "hole" && id.startsWith("model.") && !step.model_used;
      columns.append(block("Input it got", input), waiting
        ? block("Output it gave", "No output in this recorded run.")
        : output === input && !id.startsWith("output.") ? block("Output it gave", "No change. The input passes on as it is.")
        : block("Output it gave", output, input));
      section.append(columns);
      return section;
    });
    if (!found.length) body.push(node("p", "This box did no work for this call. It changed nothing."));
    panel.replaceChildren(head, ...body, node("p", pinned ? "Press Escape or × to close." : "Click the box to keep this open.", "muted"));
    panel.hidden = false;
    panel.scrollTop = 0;
    place();
  }

  const later = () => { clearTimeout(timer); if (!pinned) timer = setTimeout(close, 250); };
  for (const box of root.querySelectorAll("[data-box]")) {
    box.tabIndex = 0;
    box.setAttribute("role", "button");
    box.setAttribute("aria-haspopup", "dialog");
    box.setAttribute("aria-expanded", "false");
    box.addEventListener("pointerenter", event => {
      if (event.pointerType !== "mouse" || pinned) return;
      clearTimeout(timer);
      timer = setTimeout(() => open(box, false), 180);
    });
    box.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") later(); });
    box.addEventListener("click", () => { if (pinned && anchor === box) close(); else open(box, true); });
    box.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      open(box, true);
      panel.querySelector("button").focus();
    });
  }
  panel.addEventListener("pointerenter", () => clearTimeout(timer));
  panel.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") later(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !panel.hidden) { const back = anchor; close(); back?.focus(); } });
  document.addEventListener("pointerdown", event => { if (!panel.hidden && !panel.contains(event.target) && !event.target.closest("[data-box]")) close(); });
  addEventListener("resize", place);
  addEventListener("scroll", place, { passive: true });
  addEventListener("hashchange", close);
  return { close };
}
