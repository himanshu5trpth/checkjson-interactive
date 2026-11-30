const state = step => step.model_used ? ["model","◆ Model used"] : ({repaired:["repaired","✓ Repaired"],filled:["repaired","✓ Filled"],hole:["hole","! Hole"],fail:["failed","! Failed"],pass:["valid","✓ Passed"],no_call:["","— No call"]})[step.outcome] ?? ["","— Skipped"];
const pretty = value => JSON.stringify(value,null,2);
export function snapshot(trace,index){
  for(let i=index;i>=0;i--){
    const step=trace.steps[i];
    if(step.text_after!==null && step.text_after!==undefined) return step.text_after;
    if(step.payload_after!==null && step.payload_after!==undefined) return pretty(step.payload_after);
  }
  return trace.candidate_text;
}
export function diff(pre,before,after){
  pre.replaceChildren();
  if(before===after){pre.textContent=after;return;}
  let left=0,right=0;
  while(left<before.length && left<after.length && before[left]===after[left]) left++;
  while(right<before.length-left && right<after.length-left && before.at(-1-right)===after.at(-1-right)) right++;
  pre.append(after.slice(0,left));
  for(const [tag,value] of [["del",before.slice(left,before.length-right)],["ins",after.slice(left,after.length-right)]]){
    if(value){const element=document.createElement(tag);element.textContent=value;pre.append(element);}
  }
  if(right) pre.append(after.slice(-right));
}
export function createPipeline(root){
  const q=id=>root.querySelector("#"+id);
  let trace,index,timer;
  function stop(){clearTimeout(timer);timer=undefined;q("play").textContent="Play";}
  function render(){
    const step=trace.steps[index];
    for(const node of root.querySelectorAll("[data-box]")){
      const id=node.dataset.box;
      const latest=trace.steps.slice(0,index+1).findLast(event=>event.box===id);
      const [style,label]=latest?state(latest):["","Not visited"];
      node.className="diagram-node"+(style?" "+style:"");
      node.querySelector("small").textContent=label;
      const active=step.box===id;
      node.classList.toggle("active",active);
      if(active)node.setAttribute("aria-current","step");
      else node.removeAttribute("aria-current");
    }
    const finished=index===trace.steps.length-1;
    q("diagram-payload-wrap").hidden=!finished;
    q("diagram-payload").textContent=finished?(trace.final.payload==null
      ?(trace.final.failure??"No payload returned.")
      :pretty(trace.final.payload)):"";

    q("step-index").textContent=`Step ${index+1} of ${trace.steps.length} · ${step.box.replaceAll("_"," ")}`;
    q("message").textContent=step.message;
    q("meta").textContent=`Corrector: ${step.model_used ? "used" : "not used"} · ${Number(step.ms).toFixed(2)} ms`;
    diff(q("diff"),step.text_before??snapshot(trace,index-1),snapshot(trace,index));
    q("prev").disabled=index===0;q("next").disabled=index===trace.steps.length-1;
  }
  function advance(delta){if(!trace) return;index=Math.max(0,Math.min(index+delta,trace.steps.length-1));render();}
  function play(){
    if(!trace) return;
    if(timer){stop();return;}
    if(index===trace.steps.length-1){index=0;render();}
    q("play").textContent="Pause";
    const tick=()=>{advance(1);if(index===trace.steps.length-1)stop();else timer=setTimeout(tick,1100/Number(q("speed").value));};
    timer=setTimeout(tick,1100/Number(q("speed").value));
  }
  for(const [id,action] of [["next",()=>advance(1)],["prev",()=>advance(-1)],["restart",()=>{index=0;render();}]]){
    q(id).addEventListener("click",()=>{if(trace){stop();action();}});
  }
  q("play").addEventListener("click",play);
  root.addEventListener("keydown",event=>{
    if(!trace || event.target!==root)return;
    const action={"ArrowLeft":()=>advance(-1),"ArrowRight":()=>advance(1)," ":play}[event.key];
    if(action){event.preventDefault();if(event.key!==" ")stop();action();}
  });
  return {load(value){stop();trace=value;index=0;render();},play,trace:()=>trace};
}