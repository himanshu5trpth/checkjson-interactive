// The repair engine of the website: the CheckJSON Space on Hugging Face, called through its public API.
// The rules and the corrector run there. The site sends the request, the tools and the call. No key is needed.
export const SPACE = "https://himanshu5trpth-checkjson.hf.space";

export class EngineError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

const QUOTA = "The free GPU limit for visitors is used up for now. Calls that the rules can fix still work. Try again later, or sign in to Hugging Face and use the Space.";

// The answer of a Gradio call is a stream of "event:" and "data:" lines. Return the last event.
export function lastEvent(text) {
  let event = null, data = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("event:")) { event = line.slice(6).trim(); data = null; }
    else if (line.startsWith("data:")) data = line.slice(5).trim();
  }
  return { event, data };
}

// Call one endpoint of the Space and return its list of outputs.
async function call(endpoint, inputs, { space = SPACE, timeout = 120000 } = {}) {
  const signal = AbortSignal.timeout(timeout);
  let stream;
  try {
    const start = await fetch(`${space}/gradio_api/call/${endpoint}`, {
      method: "POST", signal, headers: { "Content-Type": "application/json" }, referrerPolicy: "no-referrer",
      body: JSON.stringify({ data: inputs })
    });
    if (!start.ok) throw new EngineError("offline", `The engine did not accept the call (HTTP ${start.status}).`);
    const { event_id } = await start.json();
    const answer = await fetch(`${space}/gradio_api/call/${endpoint}/${encodeURIComponent(event_id)}`, { signal });
    stream = await answer.text();
  } catch (error) {
    if (error instanceof EngineError) throw error;
    if (error.name === "TimeoutError") throw new EngineError("timeout", "The engine took too long. It may be waking up. Try again in a minute.");
    throw new EngineError("offline", "The engine cannot be reached. Check your connection, or open the Space.");
  }
  const { event, data } = lastEvent(stream);
  if (event !== "complete") {
    throw new EngineError(/quota/i.test(data ?? "") ? "quota" : "failed", /quota/i.test(data ?? "") ? QUOTA : "The engine could not finish this repair.");
  }
  return JSON.parse(data);
}

// The result of the Space is JSON text. An "error" in it is a message for the visitor.
function read(text) {
  const result = JSON.parse(text);
  if (result.error) {
    const quota = /quota/i.test(result.error);
    throw new EngineError(quota ? "quota" : "failed", quota ? QUOTA : result.error);
  }
  return result;
}

export async function repair({ request, tools, candidate }, options) {
  const [summary, , text] = await call("repair", [request, JSON.stringify(tools), candidate], options);
  return { summary, result: read(text) };
}

// Ask the visitor's model through the Space. The key is used for this one request.
export async function live({ baseUrl, model, key, tools, question }, options) {
  const [summary, reply, , text] = await call("live", [baseUrl, model, key, JSON.stringify(tools), question], options);
  return { summary, reply, result: read(text) };
}
