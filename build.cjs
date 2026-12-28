const fs=require('fs'),es=require('esbuild');
const test=process.argv.includes('--test'),base='node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.';
const read=f=>fs.readFileSync(f,'utf8');
let html=read('index.html').replace('/*STYLE*/',()=>fs.existsSync('style.css')?read('style.css'):'');
let js=es.buildSync({entryPoints:[test?'probe.js':'main.js'],bundle:true,minify:true,write:false,target:'es2020',format:'iife'}).outputFiles[0].text;
let files=[['loader',base+'js'],['wasm',base+'wasm'],['weights','person.tflite']].map(([id,f])=>'<script id="'+id+'" type="application/octet-stream">'+fs.readFileSync(f).toString('base64')+'</script>').join('');
html=html.replace('<!--BUNDLE-->',()=>files+'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
if(test){fs.writeFileSync('probe.html',html);process.exit(0)}
const lic=['node_modules/fflate/LICENSE','node_modules/gifenc/LICENSE.md','node_modules/fix-webm-duration/LICENSE','Apache.txt'].map(read).join('\n');
html=html.replace('</body>',()=>'<template id="licenses">MediaPipe Tasks Vision © Google, EfficientDet Lite0 (Google MediaPipe)\nfflate, gifenc\n'+lic.replace(/</g,'&lt;')+'</template></body>');
fs.mkdirSync('site',{recursive:true});
fs.writeFileSync('app.html',html);
fs.writeFileSync('site/index.html',html.replace('<!--INSTALL-->','<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon192.png">'));
