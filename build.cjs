const fs=require('fs'),es=require('esbuild');
const test=process.argv.includes('--test'),base=require('path').join(require('path').dirname(require.resolve('@mediapipe/tasks-vision')),'wasm/vision_wasm_internal.');
const read=f=>fs.readFileSync(f,'utf8');
const faces=['zcoolkuaile','mashanzheng','zcoolqingkehuangyou','zcoolxiaowei'];
const fontCSS=faces.map(name=>'@font-face{font-family:"FF-'+name+'";font-weight:400;font-display:swap;src:url("data:font/woff2;base64,'+fs.readFileSync('fonts/'+name+'.woff2').toString('base64')+'") format("woff2")}').join('\n');
const fontLicenses=faces.map(name=>read('fonts/'+name+'-OFL.txt')).join('\n\n');
const mark='data:image/png;base64,'+fs.readFileSync('site/icon192.png').toString('base64');
let html=read('index.html').replace('/*LICENSE*/',()=>read('LICENSE').replace(/&/g,'&amp;').replace(/</g,'&lt;')).replace('/*STYLE*/',()=>read('style.css')+read('meadow.css').replace('/*STARS*/','data:image/svg+xml;base64,'+fs.readFileSync('stars.svg').toString('base64'))).replace('/*MARK*/',()=>mark).replace('<!--MEADOW-->',()=>read('valley.svg').replace('<svg ','<svg aria-hidden="true" '));
html=html.replace('</style>',()=>fontCSS+'</style>').replace('/*FONTS*/',()=>fontLicenses.replace(/&/g,'&amp;').replace(/</g,'&lt;'));
let js=es.buildSync({entryPoints:[test?'probe.js':'main.js'],bundle:true,minify:true,write:false,target:'es2020',format:'iife'}).outputFiles[0].text;
let files=[['loader',base+'js'],['wasm',base+'wasm'],['weights','person.tflite']].map(([id,f])=>'<script id="'+id+'" type="application/octet-stream">'+fs.readFileSync(f).toString('base64')+'</script>').join('');
html=html.replace('<!--BUNDLE-->',()=>files+'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
if(test){fs.writeFileSync('probe.html',html);process.exit(0)}
const lic=['notices/fflate.txt','notices/gifenc.txt','notices/fix-webm-duration.txt','Apache.txt'].map(read).join('\n');
html=html.replace('</body>',()=>'<template id="licenses">MediaPipe Tasks Vision © Google, EfficientDet Lite0 (Google MediaPipe)\nfflate, gifenc\n'+lic.replace(/</g,'&lt;')+'</template></body>');
fs.mkdirSync('site',{recursive:true});
fs.writeFileSync('app.html',html);
fs.writeFileSync('site/index.html',html.replace('<!--INSTALL-->','<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon192.png"><meta name="apple-mobile-web-app-title" content="FrameFun"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'));
