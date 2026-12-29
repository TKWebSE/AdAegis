export const MAX_HOSTS = 1000;
export const resourceTypes = ["script","image","stylesheet","object","xmlhttprequest","ping","media","font","sub_frame","websocket","other"];
export const defaults = {enabled:true,allowed:[],blocked:[]};
export function normalizeHost(input) {
  if(typeof input !== "string") throw Error("ドメインを入力してください");
  const s=input.trim().toLowerCase().replace(/\.$/,"");
  if(!s || s.length>253 || !/^[a-z0-9.-]+$/.test(s) || !s.includes(".") ||
    s.split(".").some(p=>!p || p.length>63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(p)) ||
    /^\d+(?:\.\d+){3}$/.test(s)) throw Error("例：ads.example.com のようにドメインだけ入力してください");
  return s;
}
export function matchesHost(host,domain){return host===domain || host.endsWith("."+domain)}
export function normalizedState(raw) {
  return {enabled:raw?.enabled!==false,allowed:[...new Set((raw?.allowed??[]).map(normalizeHost))].slice(0,MAX_HOSTS),blocked:[...new Set((raw?.blocked??[]).map(normalizeHost))].slice(0,MAX_HOSTS)};
}
export function reduceState(current,op,value){
  const s=normalizedState(current);
  if(op==="toggle") return {...s,enabled:!s.enabled};
  if(!["allow","unallow","block","unblock"].includes(op))throw Error("不明な操作");
  const host=normalizeHost(value);
  const field=op==="allow"||op==="unallow"?"allowed":"blocked";
  if(op==="allow"||op==="block"){
    if(s[field].includes(host))return s;
    if(s[field].length>=MAX_HOSTS)throw Error("登録上限に達しました");
    s[field].push(host);
  }else s[field]=s[field].filter(h=>h!==host);
  return s;
}
export function buildDynamic(s){
  if(!s.enabled)return [];
  return [
    ...s.allowed.map((host,i)=>({id:10000+i,priority:200,action:{type:"allowAllRequests"},condition:{requestDomains:[host],resourceTypes:["main_frame"]}})),
    ...s.allowed.map((host,i)=>({id:12000+i,priority:200,action:{type:"allow"},condition:{initiatorDomains:[host],resourceTypes}})),
    ...s.blocked.map((host,i)=>({id:20000+i,priority:10,action:{type:"block"},condition:{requestDomains:[host],resourceTypes}}))
  ];
}
