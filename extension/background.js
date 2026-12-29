import {defaults,normalizedState,reduceState,buildDynamic} from "./model.js";
const API=chrome.declarativeNetRequest;
let chain=Promise.resolve();
async function getState(){return normalizedState((await chrome.storage.local.get("state")).state??defaults)}
async function apply(s){
  const old=await API.getDynamicRules();
  await API.updateDynamicRules({removeRuleIds:old.map(r=>r.id),addRules:buildDynamic(s)});
  await API.updateEnabledRulesets(s.enabled?{enableRulesetIds:["base"]}:{disableRulesetIds:["base"]});
  await chrome.action.setBadgeText({text:s.enabled?"ON":"OFF"});
  await chrome.action.setBadgeBackgroundColor({color:s.enabled?"#137e70":"#787b85"});
}
function serialize(fn){const next=chain.then(fn);chain=next.catch(()=>{});return next;}
function reconcile(){return serialize(async()=>apply(await getState()))}
chrome.runtime.onInstalled.addListener(()=>{reconcile().catch(console.error)});
chrome.runtime.onStartup.addListener(()=>{reconcile().catch(console.error)});
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL("popup.html") || !message || typeof message.op!=="string")return false;
  serialize(async()=>{
    const previous=await getState();
    if(message.op==="status")return previous;
    const next=reduceState(previous,message.op,message.value);
    try{
      await apply(next);
      await chrome.storage.local.set({state:next});
    }catch(error){
      try{await apply(previous)}catch(rollback){console.error("rollback",rollback)}
      throw error;
    }
    return next;
  }).then(state=>respond({ok:true,state}),error=>respond({ok:false,error:String(error.message??error)}));
  return true;
});
