const {chromium}=require('playwright-core');
const {pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const p=page;
 p.on('pageerror',e=>{console.log(e);errors.push(e)});
 p.setDefaultTimeout(25000);
 const capture=async (name,fullPage=false)=>p.screenshot({path:'../studio-'+name+'.png',fullPage});
 const click=s=>p.locator(s).click();
 const openPage=async()=>p.goto(pathToFileURL(path.resolve('app.html')).href);
 const chooseThumb=i=>click('#list .item:nth-child('+i+') button:first-child');
 const checkWidth=async()=>{
  const failures=await p.evaluate(()=>[...document.querySelectorAll('main button, main .options, .settings, .makebar, body, header')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+4).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(failures,[])
 };
 await openPage();
 for(const width of [320,360,375,390,420,610,790,851,900,970,1280]){
  await p.setViewportSize({width,height:844});await checkWidth();
  if([320,390,1280].includes(width))await capture('home'+width)
 }
 await p.setViewportSize({width:390,height:844});
 await click('#example');await p.waitForSelector('#editor');
 assert.equal(await p.locator('#list .item').count(),3);
 await p.fill('#words','下班啦');await click('#applyWords');await chooseThumb(2);
 assert.equal(await p.inputValue('#words'),'下班啦');
 await p.fill('#words','先歇五分钟！');await chooseThumb(1);
 assert.equal(await p.inputValue('#words'),'下班啦');
 await click('#list .item:nth-child(2) button.plain');await click('#undo');
 await chooseThumb(2);assert.equal(await p.inputValue('#words'),'先歇五分钟！');
 await click('#back');await click('#quality [data-value="400"]');await click('#format [data-value=png]');await click('#resume');
 assert.equal(await p.inputValue('#words'),'先歇五分钟！');
 const pixels=await p.locator('#mini').evaluate(c=>c.toDataURL());
 await click('#make');await p.waitForSelector('#done');
 assert.equal(await p.locator('#results img').count(),3);
 let matches=await p.locator('#results .result:nth-child(2) img').evaluate(async img=>{
  await img.decode();const c=document.createElement('canvas');c.width=c.height=400;c.getContext('2d').drawImage(img,0,0);return c.toDataURL()
 });assert(matches===pixels,'PNG preview mismatch');
 await p.waitForTimeout(1900);await capture('made');await checkWidth();
 await click('#results .zoom >> nth=0');await click('#next');assert.equal(await p.innerText('#viewTitle'),'表情 2 / 3');await capture('view');await click('#closeView');
 await click('#edit');await click('#back');await click('#format [data-value=gif]');await click('#resume');
 await p.selectOption('#effect','slides');await click('#make');await p.waitForSelector('#done');
 assert.equal(await p.locator('#results img').count(),1);
 assert.equal(await p.locator('#results img').evaluate(async img=>{await img.decode();return img.naturalWidth}),400);
 await click('#restart');await click('#quality [data-value="240"]');
 await p.setInputFiles('#file',process.env.SAMPLE||'sample.mp4');await p.waitForSelector('#editor');await capture('video');
 const scan=await p.locator('#scan').boundingBox();assert(scan.y+scan.height<(await p.locator('#make').boundingBox()).y);
 await p.fill('#words','比个心');await click('#scan');await click('#yes');await p.waitForSelector('#undo');
 assert((await p.locator('#list .item').count())>=2);await click('#undo');assert.equal(await p.inputValue('#words'),'比个心');
 await p.setViewportSize({width:1280,height:870});await p.waitForTimeout(500);await capture('desktop-editor',true);
 await checkWidth();await p.setViewportSize({width:320,height:780});await checkWidth();
 await click('#back');await p.setInputFiles('#file',{name:'broken.png',mimeType:'image/png',buffer:Buffer.from('bad')});await p.waitForSelector('#busy',{state:'hidden'});await click('#resume');
 assert.equal(await p.inputValue('#words'),'比个心');assert.deepEqual(errors,[]);
 console.log('PASS responsive layout, caption preview and PNG pixel match, slide GIF, review, edit, resume, video split undo, invalid import')
 }finally{await browser.close()}
})()
