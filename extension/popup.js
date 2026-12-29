import {matchesHost} from "./model.js";
const $=id=>document.getElementById(id);
let host=null,state=null,busy=false;
async function rpc(op,value){const r=await chrome.runtime.sendMessage({op,value});if(!r?.ok)throw Error(r?.error??"通信に失敗しました");return r.state}
function list(el,values,op){
  el.replaceChildren();
  if(!values.length){const l=document.createElement("li");l.textContent="登録なし";l.className="empty";el.append(l);return}
  for(const d of values){
    const row=document.createElement("li"),label=document.createElement("span"),b=document.createElement("button");
    label.textContent=d;b.textContent="削除";b.disabled=busy;b.setAttribute("aria-label",d+" を削除");
    b.addEventListener("click",()=>change(op,d));row.append(label,b);el.append(row);
  }
}
function render(){
  if(!state)return;
  const exception=host&&state.allowed.find(d=>matchesHost(host,d));
  $("status").textContent=state.enabled?"保護 ON":"保護 OFF";
  $("toggle").setAttribute("aria-checked",String(state.enabled));
  $("toggle").disabled=busy;
  $("host").textContent=host??"このページは対象外";
  $("siteToggle").disabled=busy||!host;
  $("siteToggle").textContent=exception?"このサイトのブロックを再開":"このサイトを除外";
  $("siteToggle").onclick=()=>change(exception?"unallow":"allow",exception??host);
  $("addBtn").disabled=busy;
  list($("blocked"),state.blocked,"unblock");list($("allowed"),state.allowed,"unallow");
}
async function change(op,value){
  if(busy)return;
  busy=true;render();$("notice").textContent="";
  try{state=await rpc(op,value);$("notice").textContent="設定を保存しました。";if(op==="block")$("domain").value=""}
  catch(e){$("notice").textContent=e.message}
  finally{busy=false;render()}
}
$("toggle").onclick=()=>change("toggle");
$("add").onsubmit=e=>{e.preventDefault();change("block",$("domain").value)};
try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(tab?.url){const u=new URL(tab.url);if(["http:","https:"].includes(u.protocol))host=u.hostname}
  state=await rpc("status");render();
}catch(e){$("notice").textContent=e.message}
