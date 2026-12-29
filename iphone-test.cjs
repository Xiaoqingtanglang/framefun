const {chromium,webkit,devices}=require('playwright-core');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const types={'index.html':'text/html; charset=utf-8','icon192.png':'image/png','icon512.png':'image/png','app.webmanifest':'application/manifest+json','sw.js':'text/javascript'};
let reachable=true;
const server=http.createServer((req,res)=>{
 if(!reachable){res.writeHead(503);res.end('offline');return}
 const f=req.url==='/framefun/'?'index.html':req.url.slice('/framefun/'.length);
 if(!Object.hasOwn(types,f)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',types[f]);res.end(fs.readFileSync('site/'+f))
});
server.listen(0,'127.0.0.1',async()=>{
 const url='http://127.0.0.1:'+server.address().port+'/framefun/';
 const safari=process.argv.includes('--webkit');
 let browser;
 try{
  browser=safari?await webkit.launch():await chromium.launch({executablePath:process.env.EDGE||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  const ctx=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1});
  const p=await ctx.newPage();p.setDefaultTimeout(20000);
  p.on('pageerror',err=>console.log('pageerror',err.message));
  const ready=()=>p.waitForFunction(()=>document.querySelector('.installArea span')?.textContent.includes('已就绪'));
  await p.goto(url+'#iphone');await p.waitForSelector('#installGuide[open]');
  await ready();await p.screenshot({path:'../iphone-guide.png'});
  await p.click('#copyInstall');
  assert((await p.innerText('#copyInstall')).includes('已复制')||await p.inputValue('#installGuide input')===url+'#iphone');
  await p.click('#installGuide .primary');await p.waitForSelector('#install');
  await p.screenshot({path:'../iphone-browser.png'});
  await p.setViewportSize({width:320,height:568});
  await p.click('#install');
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.querySelector('#installGuide').scrollWidth<=innerWidth));
  await p.click('#installGuide .primary');
  await p.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true,configurable:true}));
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  reachable=false;await p.reload();await ready();
  assert.equal(await p.locator('#install').count(),0);
  await p.screenshot({path:'../iphone-installed.png'});
  await p.click('#format [data-value="png"]');await p.click('#example');await p.waitForSelector('#editor');
  await p.click('#make');await p.waitForSelector('#done');
  assert.equal(await p.locator('#results img').count(),3);
  await p.click('#restart');await p.click('#format [data-value="gif"]');await p.click('#example');
  await p.waitForSelector('#editor');await p.click('#make');await p.waitForSelector('#done',{timeout:60000});
  assert.equal(await p.locator('#results img').count(),3);
  const header=await p.locator('#results img').first().evaluate(async im=>{
   await im.decode();const blob=await (await fetch(im.src)).blob();return blob.slice(0,6).text()
  });
  assert.equal(header,'GIF89a');
  await p.evaluate(async()=>{const name=(await caches.keys()).find(n=>n.startsWith('framefun-'));const c=await caches.open(name);await c.delete('./icon192.png')});
  await p.reload();await p.waitForSelector('.installArea button:visible');
  reachable=true;
  await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await ready();assert(await p.evaluate(async()=>!!await caches.match('./icon192.png')));
  console.log('PASS iPhone guide, standalone, offline PNG/GIF generation, missing cache and repair',safari?'WebKit':'Edge')
 }finally{await browser?.close();server.close()}
});
