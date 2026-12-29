import {test} from 'node:test';import assert from 'node:assert/strict';
function mock(){
 let state, rules=[],enabled=['base'],handler,fail=false;
 const noop={addListener(){}};
 const runtime={id:'mock-id',getURL:p=>'chrome-extension://mock-id/'+p,onStartup:noop,onInstalled:noop,onMessage:{addListener(fn){handler=fn}}};
 globalThis.chrome={runtime,storage:{local:{get:async()=>({state}),set:async o=>{state=structuredClone(o.state)}}},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{}},
 declarativeNetRequest:{getDynamicRules:async()=>rules,updateDynamicRules:async({addRules})=>{rules=addRules},updateEnabledRulesets:async o=>{if(fail){fail=false;throw Error('synthetic failure')}enabled=o.enableRulesetIds??[]}}};
 return {snapshot:()=>({state,rules,enabled}),fail:()=>{fail=true},send:(op,value,sender={id:runtime.id,url:runtime.getURL('popup.html')})=>new Promise(resolve=>{if(!handler({op,value},sender,resolve))resolve({rejected:true})})};
}
test('worker saves and applies block and global ON/OFF',async()=>{
 const m=mock();await import('../extension/background.js?case1');
 assert((await m.send('status')).state.enabled);
 assert((await m.send('block','ads.example.com')).ok);assert.equal(m.snapshot().rules.length,1);
 assert((await m.send('allow','site.example.com')).ok);assert.equal(m.snapshot().rules.length,3);
 assert((await m.send('toggle')).ok);assert.deepEqual(m.snapshot().rules,[]);assert.deepEqual(m.snapshot().enabled,[]);
 assert((await m.send('toggle')).ok);assert.equal(m.snapshot().rules.length,3);assert.deepEqual(m.snapshot().enabled,['base']);
 assert((await m.send('unallow','site.example.com')).ok);assert.equal(m.snapshot().rules.length,1);
});
test('deny messages outside popup and invalid input',async()=>{
 const m=mock();await import('../extension/background.js?case2');
 assert((await m.send('toggle',null,{id:'external',url:'https://evil.example'})).rejected);
 assert((await m.send('toggle',null,{id:'mock-id',url:'https://evil.example'})).rejected);
 assert(!(await m.send('block','https://a.example')).ok);
 assert.equal(m.snapshot().state,undefined);
});
test('restore old rules on failed application',async()=>{
 const m=mock();await import('../extension/background.js?case3');await m.send('block','ads.example.com');
 m.fail();const r=await m.send('toggle');assert(!r.ok);assert.equal(m.snapshot().state.enabled,true);assert.deepEqual(m.snapshot().enabled,['base']);assert.equal(m.snapshot().rules.length,1)
});
