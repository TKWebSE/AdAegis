const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const dir=await mkdtemp(join(tmpdir(),'adblock-test-'));
  let requests=0;
  const server=createServer((req,res)=>{
    if(req.url==='/ad.js'){requests++;res.setHeader('Content-Type','application/javascript');return res.end('window.adLoaded=true;')}
    res.setHeader('Content-Type','text/html');res.end('<!doctype html><h1>Test page</h1><script src="http://ads.example.test:'+server.address().port+'/ad.js"></script>');
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const extension=resolve(__dirname,'../extension');
  let ctx;
  try{
    ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--no-sandbox','--disable-extensions-except='+extension,'--load-extension='+extension,'--host-resolver-rules=MAP ads.example.test 127.0.0.1, MAP site.example.test 127.0.0.1','--no-proxy-server']});
    const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:15000});
    const id=new URL(worker.url()).host; const page=ctx.pages()[0]; const target='http://site.example.test:'+server.address().port;
    const popup=await ctx.newPage();await popup.goto('chrome-extension://'+id+'/popup.html');
    await popup.locator('#toggle').waitFor({state:'visible'});
    await popup.waitForFunction(()=>!document.getElementById('toggle').disabled);
    const rpc=(op,value)=>popup.evaluate(async ({op,value})=>chrome.runtime.sendMessage({op,value}),{op,value});
    async function load(expected){await page.goto(target);const actual=await page.evaluate(()=>!!window.adLoaded);assert.equal(actual,expected,'ad script loaded = '+actual)}
    await load(true);console.log('PASS initial custom host allowed');
    await popup.locator('#domain').fill('ads.example.test');await popup.locator('#addBtn').click();await popup.getByText('設定を保存しました。').waitFor();
    await load(false);console.log('PASS custom block stops real request');
    let t=await rpc('allow','site.example.test');assert(t.ok,t.error);await load(true);console.log('PASS site exception restores request');
    t=await rpc('unallow','site.example.test');assert(t.ok,t.error);await load(false);console.log('PASS removal restores blocking');
    await popup.reload();await popup.waitForFunction(()=>!document.getElementById('toggle').disabled);await popup.locator('#toggle').click();await popup.getByText('保護 OFF').waitFor();await load(true);console.log('PASS global OFF restores request');
    await popup.locator('#toggle').click();await popup.getByText('保護 ON').waitFor();await load(false);console.log('PASS global ON restores blocking');
    await popup.reload();await popup.waitForFunction(()=>!document.getElementById('toggle').disabled);assert(await popup.getByText('ads.example.test',{exact:true}).count());console.log('PASS settings persist across popup reopen');
    await popup.setViewportSize({width:360,height:530});await popup.screenshot({path:resolve(__dirname,'../popup-preview.png'),fullPage:true});
    const manifest=await worker.evaluate(()=>chrome.runtime.getManifest());assert.deepEqual(manifest.permissions,['declarativeNetRequest','storage','activeTab']);
    console.log('PASS permissions and screenshot; synthetic server ad requests:',requests);
  }finally{await ctx?.close();await new Promise(ok=>server.close(ok));await rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
