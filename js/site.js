import {createPipeline} from "./pipeline.js?v=20261130f";
import {startBench} from "./bench.js?v=20261130f";
import {startInspector} from "./inspect.js?v=20261130f";
import {startHow} from "./how.js?v=20261130f";
import {startModel} from "./model.js?v=20261130f";
const q=id=>document.getElementById(id);
const pipeline=createPipeline(q("pipeline"));
const inspector=startInspector(q("stages"),()=>pipeline.trace());
const params=new URLSearchParams(location.search);
if(params.get("video")==="1")document.documentElement.classList.add("video");
if([...q("speed").options].some(option=>Number(option.value)===Number(params.get("speed"))))q("speed").value=String(Number(params.get("speed"))).replace(/^0\./,".");
function cell(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
const resultSources={
  "API-Bank":"https://aclanthology.org/2023.emnlp-main.187/",
  "BFCL":"https://proceedings.mlr.press/v267/patil25a.html",
  "NexusRaven":"https://mlanthology.org/neuripsw/2023/srinivasan2023neuripsw-nexusraven/",
  "ToolAlpaca":"https://arxiv.org/abs/2306.05301",
  "ToolBench":"https://aclanthology.org/2024.findings-acl.664/",
  "RestGPT":"https://arxiv.org/abs/2306.06624",
  "Tau²":"https://arxiv.org/abs/2506.07982",
  "ToolSandbox":"https://aclanthology.org/2025.findings-naacl.65/",
  "Home Assistant":"https://github.com/home-assistant/core",
  "Goose":"https://github.com/aaif-goose/goose",
  "Open WebUI":"https://github.com/open-webui/open-webui",
  "Llama-3.1-8B":"https://ollama.com/library/llama3.1:8b-instruct-fp16",
  "Llama-3.2-3B":"https://ollama.com/library/llama3.2:3b-instruct-fp16",
  "Qwen3-1.7B":"https://ollama.com/library/qwen3:1.7b-fp16",
  "Qwen3-4B":"https://ollama.com/library/qwen3:4b-instruct",
  "Qwen3-4B-Instruct-2507":"https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507",
  "Phi-4-mini":"https://ollama.com/library/phi4-mini:3.8b-q4_K_M",
  "Granite-3.3-2B":"https://ollama.com/library/granite3.3:2b",
  "json_repair":"https://github.com/mangiucugna/json_repair"
};
const sourceTerms=Object.keys(resultSources).sort((a,b)=>b.length-a.length)
  .map(name=>name.replaceAll(".","\\."));
const sourcePattern=new RegExp("("+sourceTerms.join("|")+")","g");
function resultCell(tag,value){
  const item=cell(tag,"");
  for(const part of String(value).split(sourcePattern)){
    if(Object.hasOwn(resultSources,part)){
      const link=cell("a",part);
      link.href=resultSources[part];
      item.append(link);
    }else item.append(part);
  }
  return item;
}

function appendResults(data){
  const target=q("extra-results");
  const groupTitle=cell("h3","Controlled benchmark by error type");
  target.append(groupTitle);
  function table(caption,head,rows,parent=target){
    const wrap=cell("div","");
    wrap.className="panel table-scroll";wrap.tabIndex=0;wrap.setAttribute("aria-label",caption);
    const grid=cell("table",""), top=cell("thead",""), body=cell("tbody","");
    const heading=cell("tr","");
    heading.append(...head.map(value=>resultCell("th",value)));top.append(heading);
    for(const values of rows){
      const row=cell("tr","");
      row.append(...values.map((value,index)=>{
        const item=resultCell(index===0?"th":"td",value);
        if(index===0)item.scope="row";
        return item;
      }));
      body.append(row);
    }
    grid.append(cell("caption",caption),top,body);wrap.append(grid);parent.append(wrap);
  }
  const labels={clean:"Clean calls",no_call_control:"No-call controls",semantic:"Semantic corruption",syntax:"Syntax corruption"};
  table("Controlled benchmark outcomes",["Group","Correct","Total","Accuracy"],Object.entries(data.outcomes).map(([key,item])=>
    [labels[key],item.accepted_correct.toLocaleString(),item.total.toLocaleString(),(100*item.accepted_rate).toFixed(2)+"%"]));
  target.append(cell("p", "Of the 2,295 cases that did not match the reference, 2,293 returned a wrong answer and 2 abstained when the required value was absent."));
  target.append(cell("h3","Repair strategy comparison"));
  table("Recorded Llama-3.1-8B outputs and controlled corruption tasks",data.strategies[0],data.strategies.slice(1));
  target.append(cell("h3","Error analysis and ablations"));
  const list=cell("ul","");
  list.append(...data.analysis.map(value=>cell("li",value)));
  target.append(list);
  const sections=[
    ["Accuracy by benchmark source",["Method","API-Bank","BFCL","NexusRaven","ToolAlpaca"],[
      ["Generator alone","35.28%","44.43%","53.44%","46.36%"],
      ["json_repair","35.30%","43.77%","53.44%","46.36%"],
      ["Retry","35.38%","54.04%","61.54%","52.73%"],
      ["Constrained decoding","33.86%","65.67%","60.73%","50.00%"],
      ["CheckJSON","35.52%","60.07%","61.13%","52.73%"],
      ["Tasks","8,341","3,466","247","110"]
    ]],
    ["Corrector comparison",["Corrector","Weights","Corruption accuracy","Recorded accuracy","BFCL score","Airline and retail validity","Telecom validity","ToolSandbox validity"],[
      ["Generator alone","—","53.39%","38.36%","36.14%","73.39%","28.74%","45.24%"],
      ["Qwen3-4B-Instruct-2507","BF16","88.90%","43.19%","51.11%","91.66%","39.89%","87.19%"],
      ["Phi-4-mini","4-bit","87.95%","43.07%","50.73%","96.95%","39.27%","78.52%"],
      ["Granite-3.3-2B","4-bit","87.73%","43.03%","50.73%","97.75%","39.73%","81.84%"]
    ]],
    ["Application task success by repair opportunity",["Application","Repairable runs","Off","On","Other runs","Off","On"],[
      ["Home Assistant",257,"28.8%","59.5%",448,"59.6%","60.3%"],
      ["Goose",53,"1.9%","20.8%",67,"31.3%","34.3%"],
      ["Open WebUI",40,"77.5%","82.5%",182,"85.7%","84.6%"]
    ]],
    ["Valid calls with the correct tool",["Benchmark and generator","Alone","With CheckJSON","Change (95% CI, pp)","Rescued / harmed"],[
      ["ToolBench / Llama-3.1-8B","68.76%","93.46%","+24.71 [21.69, 27.81]","189 / 0"],
      ["ToolBench / Llama-3.2-3B","64.97%","92.42%","+27.45 [24.31, 30.64]","210 / 0"],
      ["ToolBench / Qwen3-1.7B","57.91%","71.24%","+13.33 [10.89, 15.76]","103 / 1"],
      ["ToolBench / Qwen3-4B","84.05%","84.84%","+0.78 [0.10, 1.52]","6 / 0"],
      ["RestGPT / Llama-3.1-8B","5.73%","17.83%","+12.10 [7.24, 17.88]","19 / 0"],
      ["RestGPT / Llama-3.2-3B","7.01%","13.38%","+6.37 [2.61, 10.99]","10 / 0"],
      ["RestGPT / Qwen3-1.7B","24.20%","38.85%","+14.65 [8.82, 20.43]","24 / 1"],
      ["RestGPT / Qwen3-4B","42.04%","43.95%","+1.91 [−0.23, 4.05]","3 / 0"]
    ]],
    ["Failure audit",["Failure group","Tasks","Share"],[
      ["ToolSearcher search phrase only",824,"35.9%"],
      ["Valid value replaced or swapped",483,"21.0%"],
      ["Evidence missing from the call",554,"24.1%"],
      ["Judged beyond repair",411,"17.9%"],
      ["Undecided",23,"1.0%"],
      ["Total","2,295","100%"]
    ]]
  ];
  target.append(cell("h3","Detailed results"));
  for(const [title,headings,rows] of sections){
    const section=cell("details","");
    section.className="results-detail";
    section.append(cell("summary",title));
    table(title,headings,rows,section);
    target.append(section);
  }
  const sources=cell("p","The ToolBench runs use ");
  for(const [name,url,suffix] of [
    ["StableToolBench",resultSources.ToolBench," queries from "],
    ["ToolBench","https://arxiv.org/abs/2307.16789",". The Home Assistant runs use "],
    ["home-assistant-datasets","https://github.com/allenporter/home-assistant-datasets","."]
  ]){
    const link=cell("a",name);
    link.href=url;
    sources.append(link,suffix);
  }
  target.append(sources);
  target.append(cell("p","The benchmark source table uses recorded Llama-3.1-8B outputs. ToolBench and RestGPT were outside rule development. In the application table, groups are based on the call observed with CheckJSON off."));

}

try{
  const response=await fetch("./data/demo.json");
  if(!response.ok)throw Error("Example data is unavailable");
  const data=await response.json();
  const examples=data.examples;
  function show(task,trace){
    q("diagram-request").textContent=task.request;
    q("diagram-schema").textContent=JSON.stringify(task.tools,null,2);
    q("diagram-candidate").textContent=task.candidate_json;
    q("request").textContent=task.request;
    q("schema").textContent=JSON.stringify(task.tools,null,2);
    q("candidate").textContent=task.candidate_json;
    const {status,payload,failure}=trace.final;
    q("outcome").textContent=({ok:"✓ Schema valid",unresolved:"! Unresolved · Review required",no_tool_needed:"No tool needed",unsupported:"Unsupported tool call",needs_corrector:"! Needs the corrector · Run live repair"})[status]??status;
    q("outcome").className=status==="ok"?"valid":status==="unresolved"||status==="needs_corrector"?"hole":"";
    q("payload").textContent=payload===null?(failure??"No payload returned."):JSON.stringify(payload,null,2);
    inspector.close();
    pipeline.load(trace);
  }
  const bench=startBench({show,play:()=>pipeline.play()});
  startModel({show,play:()=>pipeline.play()});
  startHow();
  function select(id){
    const example=examples.find(item=>item.id===id)??examples[0];
    q("example").value=example.id;
    show(example.task,example.trace);
    bench.featured(example.task);
    if(!q("demo").hidden)history.replaceState(null,"","#ex="+encodeURIComponent(example.id));
  }
  for(const item of examples){const option=cell("option",item.title);option.value=item.id;q("example").append(option);}
  q("example").addEventListener("change",()=>select(q("example").value));
  q("random").addEventListener("click",()=>{const others=examples.filter(item=>item.id!==q("example").value);select(others[Math.floor(Math.random()*others.length)].id);});
  addEventListener("hashchange",()=>{const id=new URLSearchParams(location.hash.slice(1)).get("ex");if(id)select(id);});
  if(!location.hash.startsWith("#bench="))select(params.get("ex")??new URLSearchParams(location.hash.slice(1)).get("ex"));
  q("results-body").replaceChildren(...data.results.map(row=>{const tr=document.createElement("tr");tr.append(...row.map((value,i)=>{const el=resultCell(i===0?"th":"td",value);if(i===0)el.scope="row";return el;}));return tr;}));
  const count=value=>value.toLocaleString("en-US");
  for(const [label,item] of [["Controlled tasks",data.overall],["Clean calls preserved",data.outcomes.clean],["Semantic corruptions recovered",data.outcomes.semantic]]){
    const card=cell("div","");card.className="panel";
    card.append(cell("strong",(100*item.accepted_rate).toFixed(2)+"%"),cell("span",label+" · "+count(item.accepted_correct)+" / "+count(item.total)));
    q("metrics").append(card);
  }
  appendResults(data);
  if(params.get("autoplay")==="1")pipeline.play();
}catch(error){q("error").hidden=false;q("error").textContent="The demo could not load. Try reloading the page.";console.error(error);}
