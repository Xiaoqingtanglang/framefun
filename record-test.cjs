const {chromium}=require('playwright-core'),path=require('path'),{pathToFileURL}=require('url'),assert=require("assert");
(async()=>{
const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']});
try{
const p=await browser.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(18000);
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,150)));
await p.goto(pathToFileURL(path.resolve('app.html')).href);
console.log('native support',await p.evaluate(()=>!!navigator.mediaDevices.getDisplayMedia));
await p.screenshot({path:'record-home.jpg',fullPage:true});
await p.evaluate(()=>{
navigator.mediaDevices.getDisplayMedia=async opts=>{
 if(opts.audio!==false)throw new Error("audio");
 if(window.deny)throw new DOMException('cancel','NotAllowedError');
 const c=document.createElement('canvas');c.width=480;c.height=360;let g=c.getContext('2d'),j=0;
 window.stream=c.captureStream(24);
 let timer=setInterval(()=>{g.fillStyle='purple';g.fillRect(0,0,480,360);g.fillStyle='yellow';g.fillRect(120+(j++%140),100,100,140);if(!stream.active)clearInterval(timer)},36);
 return stream
}
});
await p.click('#record');await p.screenshot({path:'guide.jpg'});
await p.evaluate(()=>window.deny=true);await p.click('#capStart');await p.waitForSelector('#capError');await p.evaluate(()=>window.deny=false);
await p.click('#capStart');await p.waitForTimeout(600);await p.click('#discard');assert(await p.evaluate(()=>!stream.active));
for(const mode of ['stop','ended','timer']){
 await p.click('#record');if(mode==='timer')await p.selectOption('#capTime','10');
 await p.click('#capStart');await p.waitForSelector('#capEnd');
 await p.waitForTimeout(1750);
 if(mode==='stop')await p.click('#capEnd');
 if(mode==='ended')await p.evaluate(()=>stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));
 await p.waitForSelector('#editor');assert(await p.evaluate(()=>!stream.active));console.log(mode,await p.inputValue('#to'),await p.getAttribute('#scrub','max'));
 if(mode==='stop'){await p.click('#make');await p.waitForSelector('#done');console.log(await p.innerText('#info'));await p.click('#restart')}
 else await p.click('#back');
}
await p.addInitScript(()=>Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{value:undefined}));
await p.reload();await p.click('#record');await p.waitForSelector('#capFile');await p.setInputFiles('#sysFile','sample.mp4');await p.waitForSelector('#editor');console.log('PASS')
}finally{await browser.close()}
})()
