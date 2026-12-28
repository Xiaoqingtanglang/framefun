const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),assert=require('assert');
const s=http.createServer((q,r)=>{
 let file=q.url==='/'?'/index.html':q.url;
 if(!['/index.html','/icon192.png','/icon512.png','/sw.js','/app.webmanifest'].includes(file)){r.writeHead(404);r.end();return}
 r.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.webmanifest')?'application/manifest+json':file.endsWith('.png')?'image/png':'text/html;charset=utf-8');r.end(fs.readFileSync('site'+file))
});
s.listen(0,'127.0.0.1',async()=>{
 let b=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 let ctx=await b.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true}),p=await ctx.newPage();p.setDefaultTimeout(15000);
 p.on('pageerror',console.error);
 await p.addInitScript(()=>{window.showDirectoryPicker=async()=>await navigator.storage.getDirectory()});
 await p.goto('http://127.0.0.1:'+s.address().port+'/');
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await ctx.setOffline(true);
 await p.reload();await p.waitForSelector('#choose');
 await p.screenshot({path:'mini.jpg',fullPage:true});console.log('Offline reload PASS');
 await p.locator('#format button[data-value="png"]').tap();
 await p.setInputFiles('#file',['../z0.jpg','../s50.jpg']);await p.waitForSelector('#editor');
 console.log(await p.innerText('#det'));await p.locator('#make').tap();await p.waitForSelector('#done');await p.locator('#pickFolder').tap();
 await p.waitForFunction(()=>document.querySelector('#saved').textContent.startsWith('已保存 2 张到'));
 console.log(await p.innerText('#saved'));
 const st=await p.evaluate(async()=>{let dir=await navigator.storage.getDirectory();let r=[];for await(let sub of dir.values())for await(let x of sub.values())r.push((await x.getFile()).size);return r});console.log(st);assert(st.length===2&&st.every(x=>x>5000));
 await p.locator('#restart').tap();await p.locator('#format button[data-value="gif"]').tap();
 await p.setInputFiles('#file','sample.mp4');await p.locator('#scan').tap();await p.locator('#yes').tap();await p.waitForSelector('#busy',{state:'hidden',timeout:35000});await p.locator('#make').tap();await p.waitForSelector('#done',{timeout:100000});console.log(await p.innerText('#total'));await p.screenshot({path:'multigif.jpg',fullPage:true});
 }finally{await b.close();s.close()}
})
