import {ObjectDetector} from '@mediapipe/tasks-vision';
let instance,disabled=false;
const data=id=>{const el=document.getElementById(id),s=atob(el.textContent.trim());el.remove();let a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a};
const url=(id,type)=>URL.createObjectURL(new Blob([data(id)],{type}));
const work=document.createElement("canvas");
export async function detect(source,w,h){
 if(disabled)return null;
 try{
  if(!instance){
   instance=ObjectDetector.createFromOptions({wasmLoaderPath:url("loader","text/javascript"),wasmBinaryPath:url("wasm","application/wasm")},{baseOptions:{modelAssetBuffer:data("weights"),delegate:"CPU"},categoryAllowlist:["person"],scoreThreshold:.24,maxResults:8,runningMode:"IMAGE"});
  }
  const model=await instance,scale=Math.min(1,640/Math.max(w,h));
  work.width=Math.max(1,Math.round(w*scale));work.height=Math.max(1,Math.round(h*scale));
  work.getContext('2d').drawImage(source,0,0,work.width,work.height);
  return model.detect(work).detections.map(({boundingBox:b,categories:c})=>({x:b.originX/scale,y:b.originY/scale,w:b.width/scale,h:b.height/scale,score:c[0].score})).filter(b=>b.w>0&&b.h>0).sort((a,b)=>b.w*b.h*b.score-a.w*a.h*a.score);
 }catch(e){console.warn("本机模型无法运行",e);disabled=true;return null}
}
