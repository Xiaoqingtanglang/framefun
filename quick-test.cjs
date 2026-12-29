const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});p.setDefaultTimeout(90000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('app.html')).href);
 const choose=async files=>{const [handle]=await Promise.all([p.waitForEvent('filechooser'),p.click('#quick')]);await handle.setFiles(files)};
 const result=async(n,size)=>{
  await p.waitForSelector('#done');const images=p.locator('#results img');assert.equal(await images.count(),n);
  await images.first().evaluate(img=>img.decode());assert.equal(await images.first().evaluate(img=>img.naturalWidth),size)
 };
 await p.click('#quality [data-value="400"]');await p.click('#format [data-value="png"]');
 await choose(['../s50.jpg','../z0.jpg']);await result(2,400);
 await p.click('#edit');await p.fill('#words','好耶！');await p.click('[data-style="peach"]');await p.click('#make');await result(2,400);
 await p.click('#edit');assert.equal(await p.inputValue('#words'),'好耶！');
 await p.click('#back');await p.click('#resume');await p.click('#make');await result(2,400);
 await p.click('#restart');await p.click('#quality [data-value="240"]');
 const movie=process.env.SAMPLE||'sample.mp4';
 await choose(movie);await p.waitForFunction(()=>document.getElementById('doing').textContent.includes('拆分'));await p.click('#stop');
 await p.waitForSelector('#editor');await p.waitForSelector('#busy',{state:'hidden'});
 await p.click('#finish');await result(4,240);await p.click('#edit');
 assert.equal(await p.locator('#list .item').count(),4);
 await p.click('#make');await result(4,240);await p.click('#restart');
 await p.click('#format [data-value="gif"]');await choose(['../s50.jpg']);await result(1,240);
 assert.deepEqual(errors,[]);
 console.log('PASS quick batch photos, re-edit, preserved captions, cancel to editor, full-video PNG, GIF photo')
 }finally{await b.close()}
})()
