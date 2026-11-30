<p align="center">
  <img src="img/canva-wordmark.png" width="360" alt="CheckJSON">
</p>

# CheckJSON demo website

**[Open the website](https://himanshu5trpth.github.io/checkjson-interactive/)** · [Demo](https://himanshu5trpth.github.io/checkjson-interactive/#demo) · [Results](https://himanshu5trpth.github.io/checkjson-interactive/#results) · [Install](https://himanshu5trpth.github.io/checkjson-interactive/#install)

Explore how CheckJSON repairs malformed LLM tool calls before they reach an application. Replay a repair step by step, browse benchmark examples, or submit a call for live repair.

- **Home** walks through installation, the Python API, and the terminal dashboard. Both `checkjson tui` and `ckjn tui` open the same interface.
- **How it works** uses the paper’s introduction figure to explain what the repair pipeline changes and what it preserves.
- **Demo** replays three recorded, rules-only examples and lets you browse 20,674 controlled benchmark calls. For a quick tour, start with Smart Lock. Press **Play**, then compare the candidate with the repaired payload.
- **Results** reports benchmark and application outcomes, with links to the sources cited in the paper.
- **Install** shows how to try the [Python package](https://pypi.org/project/checkjson-repair/) locally.

## Run the website locally

From the directory containing `index.html`, run:

```bash
python -m http.server 8770
```

Then open `http://127.0.0.1:8770/` in your browser. The site uses JavaScript modules and fetches data over HTTP. The static files are ready to serve without a build step.

## Replay a trace or run a live repair

The featured traces and benchmark browser use data served with the site. To repair an edited call or submit your own, enter the request, tool definitions, and candidate call in **Demo**, then select **Run live repair**.

Live repair sends those fields to the public [CheckJSON Space](https://himanshu5trpth-checkjson.hf.space/). Use sample data and keep private information and credentials out of these fields. The Space returns a repair result for inspection. Your application decides whether to execute the call.

## Use your own model

In **Demo**, select **Use my own model (API key)**. Choose a provider, enter a model that supports tool calling and your API key, and ask a question. The key is sent to the CheckJSON Space, which uses it for that one request to your provider. The page does not store it. Use a key with a spending limit.

## How the benchmark was made

Select **How were the 20,674 errors made?** in **Demo** to see the sources, the rules and every kind of injected error with a real example.

## Research highlights

| Evaluation | Without CheckJSON | With CheckJSON |
| --- | ---: | ---: |
| Schema-valid calls on 157 [RestGPT](https://arxiv.org/abs/2306.06624) queries | 46.50% | **99.36%** |
| Schema-valid calls on 765 [StableToolBench](https://aclanthology.org/2024.findings-acl.664/) queries | 72.68% | **99.35%** |
| Exact-call accuracy on 12,164 recorded Llama-3.1-8B outputs | 38.36% | **43.19%** |
| Accuracy on 20,674 controlled benchmark tasks | 53.39% | **88.90%** |

RestGPT and StableToolBench were outside rule development. The controlled and recorded-output evaluations used the task pool that informed the rules. The Results tab also reports application task success, regressions, and comparisons with other repair methods.

## Publish on GitHub Pages

Place the website files at the root of the Pages publishing source so that `index.html` is beside `css/`, `js/`, `img/`, and `data/`. For branch-based publishing, choose that branch and folder under **Settings → Pages**. Use the URL GitHub Pages reports after deployment.

| Path | Contents |
| --- | --- |
| `index.html` | Website views and navigation |
| `css/` | Layout, themes, and walkthrough animation |
| `js/` | Trace playback, benchmark browsing, and live repair |
| `data/demo.json` | Recorded traces and research results |
| `data/bench/` | Benchmark index and chunks loaded on demand |
| `data/how.json` | Counts and examples that explain the injected errors |
| `img/` | CheckJSON branding, paper figures, and TUI screenshots |

## License

The website code is available under the [MIT License](LICENSE). See the [data notice](data/NOTICE.txt) for benchmark attribution and terms before redistributing the benchmark files.
