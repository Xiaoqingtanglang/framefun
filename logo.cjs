const {chromium}=require("playwright-core"),fs=require('fs');
(async()=>{let b=await chromium.launch({executablePath:process.env.EDGE||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});try{
for(let n of [192,512]){
let p=await b.newPage({viewport:{width:n,height:n}});
await p.setContent('<style>body{margin:0}svg{width:100vw}</style>'+fs.readFileSync('valley.svg','utf8').replace('0 0 800 310','454 0 310 310'));
await p.screenshot({path:'site/icon'+n+'.png'});await p.close()
}}finally{await b.close()}})()
