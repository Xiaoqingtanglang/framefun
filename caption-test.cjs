const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium,webkit}=require('playwright-core');
(async()=>{
 const safari=process.argv.includes('--webkit');
 const browser=safari?await webkit.launch():await chromium.launch({executablePath:process.env.EDGE||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  const pixels=()=>p.locator('#mini').evaluate(el=>el.toDataURL());
  const click=s=>p.locator(s).click();
  const thumb=i=>click('#list .item:nth-child('+i+') button:first-child');
  const style=id=>click('#fontStyles [data-style="'+id+'"]');
  const panel=()=>p.locator('.caption').evaluate(el=>el.scrollIntoView({block:'center'}));
  const mode=safari?'webkit':'edge';
  await p.goto(pathToFileURL(path.resolve('app.html')).href);
  await click('#format [data-value="png"]');await click('#example');await p.waitForSelector('#editor');
  await p.evaluate(()=>document.fonts.ready.then(()=>true));
  const list=await p.evaluate(()=>[...document.fonts].map(f=>f.status));
  assert.deepEqual(list,['loaded','loaded','loaded','loaded']);
  const empty=await pixels();
  await p.fill('#words','拜托啦！');const choices=await p.locator('#fontStyles button').evaluateAll(all=>all.map(n=>n.dataset.style));
  const seen=new Set();
  for(const id of choices){
   await style(id);seen.add(await pixels())
  }
  assert.equal(seen.size,6);
  await style('round');const text=await pixels();
  await panel();await p.screenshot({path:'../caption-'+mode+'.png'});
  await click('#showCaption');assert.equal(await pixels(),empty);await panel();
  await p.screenshot({path:'../caption-off-'+mode+'.png'});
  await click('#showCaption');assert.equal(await pixels(),text);
  assert.equal(await p.inputValue('#words'),'拜托啦！');
  await thumb(2);await p.fill('#words','收到啦');await style('butter');await click('#applyStyle');
  await thumb(1);assert.equal(await p.inputValue('#words'),'拜托啦！');
  assert.equal(await p.locator('[data-style="butter"]').getAttribute('aria-pressed'),'true');
  await click('#undo');await thumb(1);assert.equal(await pixels(),text);
  await click('#showCaption');await click('#applyVisibility');await thumb(2);
  assert.equal(await p.isChecked('#showCaption'),false);
  await click('#undo');await thumb(2);assert.equal(await p.isChecked('#showCaption'),true);
  await thumb(1);assert.equal(await p.isChecked('#showCaption'),false);
  await thumb(3);await p.fill('#words','今天也要开开心心的呀！');await style('brush');
  const expected=[empty];for(const i of [2,3]){await thumb(i);expected.push(await pixels())}
  for(const width of [320,390,768,880,1280]){
   await p.setViewportSize({width,height:844});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.caption button')].every(el=>el.scrollWidth<=el.clientWidth+2)));
  }
  await click('#make');await p.waitForSelector('#done');
  const actual=await p.locator('#results img').evaluateAll(images=>Promise.all(images.map(async img=>{
   await img.decode();const c=document.createElement('canvas');c.width=c.height=240;c.getContext('2d').drawImage(img,0,0);return c.toDataURL()
  })));
  for(let i=0;i<3;i++)assert(expected[i]===actual[i],'PNG '+i+' differs from preview');
  await click('#edit');await click('#back');await click('#format [data-value="gif"]');await click('#resume');
  await p.selectOption('#effect','slides');await click('#make');await p.waitForSelector('#done');
  const bytes=await p.locator('#results img').first().evaluate(async img=>Array.from(new Uint8Array(await (await fetch(img.src)).arrayBuffer())));
  assert.equal(Buffer.from(bytes).subarray(0,6).toString(),'GIF89a');
  fs.writeFileSync('../caption-'+mode+'.gif',Buffer.from(bytes));
  assert.deepEqual(errors,[]);
  console.log(mode,'PASS 4 offline fonts, 6 looks, width, on/off, group and undo, per-item PNG parity, slides')
 }finally{await browser.close()}
})()
