// "Use my own model": ask a model with the visitor's API key, then show CheckJSON's repair of its reply.
// The key goes to the CheckJSON Space for one request. It is never stored in the browser or put in an address.
import { live } from "./engine.js?v=20261130e";

const q = id => document.getElementById(id);
export const PROVIDERS = {
  openrouter: ["https://openrouter.ai/api/v1", "meta-llama/llama-3.1-8b-instruct"],
  openai: ["https://api.openai.com/v1", "gpt-4o-mini"],
  huggingface: ["https://router.huggingface.co/v1", "meta-llama/Llama-3.1-8B-Instruct"],
  custom: ["", ""]
};
const tool = (name, description, properties, required) => ({ name, description, parameters: { type: "object", properties, required } });
const TOOLS = {
  home: ["Unlock the entry lock, the Smart Lock", [tool("intent__HassTurnOff", "Turns off, closes or unlocks a device or entity",
    { name: { type: "string" }, area: { type: "string" }, domain: { type: "array", items: { type: "string" } } }, ["name"])]],
  calendar: ["Create an event called Team lunch on 2026-12-03 at 12:30", [tool("create_event", "Create a calendar event",
    { title: { type: "string" }, date: { type: "string", description: "YYYY-MM-DD" }, time: { type: "string", description: "HH:MM" } }, ["title", "date", "time"])]],
  weather: ["What's the weather in Paris?", [tool("get_weather", "Current weather of a city", { city: { type: "string" } }, ["city"])]],
  booking: ["Book a table for four people at 7 pm", [tool("book_table", "Book a table at a restaurant",
    { party_size: { type: "integer" }, time: { type: "string" } }, ["party_size", "time"])]]
};

export function startModel({ show, play }) {
  const key = q("model-key"), status = q("model-status"), button = q("model-run");
  function provider() {
    const [url, model] = PROVIDERS[q("model-provider").value];
    q("model-url").value = url;
    q("model-name").value = model;
    key.value = "";                       // a key is never carried over to another provider
  }
  function tools() {
    const [question, list] = TOOLS[q("model-toolset").value];
    q("model-question").value = question;
    q("model-tools").value = JSON.stringify(list, null, 2);
  }
  q("model-provider").addEventListener("change", provider);
  q("model-toolset").addEventListener("change", tools);
  q("model-url").addEventListener("change", () => { key.value = ""; });
  provider();
  tools();

  async function run() {
    const fail = message => { status.textContent = message; status.className = "hole"; };
    let list;
    try { list = JSON.parse(q("model-tools").value); }
    catch { return fail("The tool definitions are not valid JSON."); }
    const request = { baseUrl: q("model-url").value.trim(), model: q("model-name").value.trim(), key: key.value.trim(),
                      tools: list, question: q("model-question").value.trim() };
    if (!request.baseUrl.startsWith("https://")) return fail("Enter a base URL that starts with https://");
    if (!request.model) return fail("Enter a model name.");
    if (!request.key) return fail("Enter your API key.");
    if (!request.question) return fail("Type a question.");
    button.disabled = true;
    status.className = "muted";
    status.textContent = "Asking your model…";
    q("model-reply-box").hidden = true;
    try {
      const { summary, reply, result } = await live(request);
      q("model-reply").textContent = reply;
      q("model-reply-box").hidden = false;
      show({ request: request.question, tools: list, candidate_json: reply }, result.trace);
      play();
      status.textContent = summary;
      status.className = result.status === "ok" ? "valid" : result.status === "unresolved" ? "hole" : "";
      q("pipeline").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      fail(error.message);
    } finally {
      button.disabled = false;
    }
  }
  button.addEventListener("click", run);
  key.addEventListener("input", () => { if (!button.disabled) status.textContent = ""; });
  key.addEventListener("keydown", event => { if (event.key === "Enter" && !button.disabled) run(); });
  addEventListener("pagehide", () => { key.value = ""; });
}
