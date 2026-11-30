// Page basics: theme, copy button, tabs and the install walkthrough. This is a plain script on purpose:
// the menu keeps working even when the demo scripts fail to load.
(() => {
const q=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
if(params.get("video")==="1")document.documentElement.classList.add("video");
function theme(light){
  document.documentElement.dataset.theme=light?"light":"dark";
  q("theme").textContent=light?"Dark mode":"Light mode";q("theme").setAttribute("aria-pressed",String(light));
}
let saved=null;
try{saved=localStorage.getItem("checkjson-theme");}catch{}
theme(saved==="light");
q("theme").addEventListener("click",()=>{const light=document.documentElement.dataset.theme!=="light";theme(light);try{localStorage.setItem("checkjson-theme",light?"light":"dark");}catch{}});
q("copy").addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText(q("commands").textContent);q("copy-status").textContent="Commands copied.";}
  catch{q("copy-status").textContent="Copy the commands from the code block.";}
});
function showTab(){
  const fragment=location.hash.slice(1);
  const known=["home","method","demo","results","install"];
  const page=fragment.startsWith("ex=")||fragment.startsWith("bench=")||params.has("ex")&&!fragment||params.get("video")==="1"
    ?"demo":known.includes(fragment)?fragment:"home";
  for(const section of document.querySelectorAll("main > .site-view"))section.hidden=section.id!==page;
  for(const link of document.querySelectorAll("nav a")){
    if(link.hash==="#"+page)link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  window.scrollTo(0,0);
}
addEventListener("hashchange",showTab);
showTab();

const showcase=document.querySelector(".home-showcase");
if(showcase){
  const track=showcase.querySelector(".showcase-track");
  const sheets=[...track.querySelectorAll(".showcase-sheet")];
  const commands=sheets.map(sheet=>[...sheet.querySelectorAll(".typed-command")].map(code=>({code,text:code.textContent})));
  const smallScreen=matchMedia("(max-width:720px), (max-height:460px)");
  function syncMotion(){
    showcase.classList.toggle("motion-enabled",!smallScreen.matches);
    queueShowcase();
  }
  smallScreen.addEventListener("change",syncMotion);
  let active=-1, queued=false, timer;
  function updateShowcase(){
    queued=false;
    if(!showcase.getClientRects().length)return;
    if(smallScreen.matches){
      clearInterval(timer);
      active=-1;
      sheets.forEach((sheet,index)=>{
        sheet.classList.remove("active");
        commands[index].forEach(({code,text})=>{code.textContent=text;});
        sheet.querySelector(".scene-output").classList.remove("waiting");
      });
      return;
    }
    const bounds=showcase.getBoundingClientRect();
    if(bounds.top>innerHeight*.65||bounds.bottom<=0)return;
    const next=Math.min(sheets.length-1,Math.max(0,Math.floor(-bounds.top/innerHeight+.35)));
    if(next===active)return;
    clearInterval(timer);
    if(active>=0)sheets[active].classList.remove("active");
    active=next;
    track.style.setProperty("--scene",active);
    const sheet=sheets[active], output=sheet.querySelector(".scene-output");
    const lines=commands[active];
    const duration=Math.max(...lines.map(({text})=>text.length));
    sheet.classList.add("active");
    output.classList.add("waiting");
    lines.forEach(({code})=>{code.textContent="";});
    let length=0;
    timer=setInterval(()=>{
      length++;
      lines.forEach(({code,text})=>{code.textContent=text.slice(0,length);});
      if(length>=duration){clearInterval(timer);output.classList.remove("waiting");}
    },23);
  }
  function queueShowcase(){
    if(!queued){queued=true;requestAnimationFrame(updateShowcase);}
  }
  addEventListener("scroll",queueShowcase,{passive:true});
  addEventListener("resize",queueShowcase);
  addEventListener("hashchange",queueShowcase);
  syncMotion();
}
})();
