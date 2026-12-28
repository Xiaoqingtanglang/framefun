const {chromium}=require('playwright-core'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
(async()=>{const b=await chromium.launch({executablePath:process.env.EDGE||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});p.on('pageerror',console.error);
 await p.addInitScript(()=>{window.FrameSave={choose(name,type){window.raw='';setTimeout(()=>window.nativeResult(1),10)},part(s){window.raw+=atob(s);return true},finishFile(){return true}}});
 await p.goto(pathToFileURL(path.resolve('app.html')).href);
 for(let width of [320,390,1280]){await p.setViewportSize({width,height:844});await p.screenshot({path:'../home'+width+'.png',fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 await p.setViewportSize({width:390,height:844});await p.setInputFiles('#file','../studio/sample.mp4');await p.waitForSelector('#editor');await p.screenshot({path:'../newedit.png',fullPage:true});
 await p.click('#make');await p.waitForSelector('#done',{timeout:90000});await p.click('#download');await p.waitForFunction(()=>document.getElementById('saved').textContent.includes('已保存'));console.log(await p.evaluate(()=>[raw.slice(0,6),raw.length]));assert(await p.evaluate(()=>raw.startsWith('GIF')));await p.screenshot({path:'../newdone.png',fullPage:true});
}finally{await b.close()}})()
