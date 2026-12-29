import {detect} from './detect.js';
import {GIFEncoder,quantize,applyPalette} from 'gifenc';
export const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export const tick=()=>new Promise(r=>setTimeout(r,0));
export function canvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
export async function people(m){
 let p=await detect(m.el,m.w,m.h);
 if(p&&p.length===0&&m.w>m.h*1.17){
  let c=canvas(420),dx=(m.w-m.h)/2,r=m.h/420;
  c.getContext('2d').drawImage(m.el,dx,0,m.h,m.h,0,0,420,420);
  const alt=await detect(c,420,420);
  p=alt?.map(b=>({x:b.x*r+dx,y:b.y*r,w:b.w*r,h:b.h*r,score:b.score}))??null;
 }
 return p;
}
export function fit(m,x,y,s){
 s=clamp(s,.1*Math.min(m.w,m.h),Math.min(m.w,m.h));
 return {x:clamp(x,s/2,m.w-s/2),y:clamp(y,s/2,m.h-s/2),s}
}
export function frame(m,b){
 if(!b){
  if(m.w<m.h*1.15)return fit(m,m.w/2,m.h/2,Math.min(m.w,m.h)*.94);
  // With no model match, anchor on highlights near the middle of a wide shot.
  const c=canvas(80,50).getContext('2d');c.drawImage(m.el,0,0,80,50);
  const px=c.getImageData(0,0,80,50).data;
  let x=0,sum=0;
  for(let i=0;i<4000;i++){
   const u=(i%80+.5)/80;
   const val=Math.max(0,px[i*4+1]-138)*Math.exp(-19*(u-.5)**2);
   x+=u*val;sum+=val
  }
  const center=clamp(sum?x/sum:.5,.39,.61);
  return fit(m,m.w*center,m.h*.445,m.h*.745);
 }
 const tall=b.h>.5*m.h&&b.y<.345*m.h&&b.y+b.h>.73*m.h;
 if(tall&&m.w>=m.h*1.15){
  const size=Math.min(m.h,Math.max(.746*m.h,b.w*1.20));
  const line=canvas(48,1).getContext('2d');line.drawImage(m.el,0,0,m.w,Math.max(1,m.h*.01),0,0,48,1);
  const bars=line.getImageData(0,0,48,1).data.every((v,i)=>i%4===3||v<18);
  const top=bars?.055*m.h:clamp(b.y-.15*b.h,0,.055*m.h);
  return fit(m,b.x+b.w/2,top+size/2,size)
 }
 const size=Math.min(m.w,m.h,Math.max(b.w*1.4,b.h*.96));
 return fit(m,b.x+b.w/2,b.y+Math.min(b.h*.43,size*.36),size);
}
export function seek(m,t){
 if(!m.video)return Promise.resolve();
 let v=m.el;t=clamp(t,0,Math.max(0,m.d-.001));
 if(v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-t)<.0001)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const off=()=>{clearTimeout(timer);v.removeEventListener('seeked',ok);v.removeEventListener('error',fail)};
  const ok=()=>{off();resolve()},fail=()=>{off();reject(Error("这一帧无法读取，请更换视频或调整时间。"))};
  let timer=setTimeout(fail,20000);
  v.addEventListener('seeked',ok);v.addEventListener('error',fail);v.currentTime=t;
 })
}
export async function open(file,video){
 const url=URL.createObjectURL(file),el=video?document.createElement('video'):new Image();
 try{
  if(video){
   el.muted=true;el.playsInline=true;el.preload='auto';
   await new Promise((resolve,reject)=>{
    let id=setTimeout(()=>reject(Error()),20000);
    el.onloadeddata=()=>{clearTimeout(id);resolve()};el.onerror=()=>{clearTimeout(id);reject(Error())};el.src=url;el.load()
   });
   if(!Number.isFinite(el.duration)||!el.duration||!el.videoWidth)throw Error();
  }else{el.src=url;await el.decode();if(!el.naturalWidth)throw Error()}
  return {url,el,video,name:file.name,d:video?el.duration:0,w:el.videoWidth||el.naturalWidth,h:el.videoHeight||el.naturalHeight}
 }catch(e){URL.revokeObjectURL(url);throw Error(video?'无法解码此视频，请试试 H.264 编码的 MP4。':'无法解码这张图片，请试试 JPG 或 PNG。')}
}
export function thumb(m){
 let c=canvas(100);const s=Math.min(m.w,m.h);
 c.getContext('2d').drawImage(m.el,(m.w-s)/2,(m.h-s)/2,s,s,0,0,100,100);
 return c.toDataURL('image/jpeg',.76)
}
// Sample motion inside the current crop. Prefer isolated changes and pauses;
// only split long continuous motion when no clear transition exists.
export async function split(m,crop,progress){
 const count=Math.max(2,Math.ceil(m.d/.42)),dt=m.d/count;
 const g=canvas(48).getContext('2d',{willReadFrequently:true});
 let last,changes=[0],sharp=[];
 for(let i=0;i<count;i++){
  progress(.76*i/count,'正在分析画面 · '+Math.floor(i*dt)+' / '+Math.ceil(m.d)+' 秒');
  await seek(m,i*dt);
  let {x,y,s}=crop;g.drawImage(m.el,x-s/2,y-s/2,s,s,0,0,48,48);
  let pixels=g.getImageData(0,0,48,48).data,diff=0,detail=0;
  for(let k=0;k<pixels.length;k+=4){
   if(last)diff+=Math.max(0,Math.abs(last[k+1]-pixels[k+1])-6);
   if(k>=192)detail+=Math.abs(pixels[k+1]-pixels[k-191])
  }
  if(last)changes.push(diff/2304);
  sharp.push(detail/2304);last=pixels
 }
 const sorted=[...changes].sort((a,b)=>a-b),median=sorted[count>>1],high=sorted[Math.floor(count*.78)];
 const candidates=[];
 for(let i=1;i<count-1;i++){
  const v=changes[i],prev=changes[i-1],next=changes[i+1];
  if(v>=Math.max(prev,next,Math.max(3,median*1.23,high*.8)))candidates.push([i,v+Math.max(0,v-(prev+next)*.5)]);
  else if(v<=Math.min(prev,next,median*.52)&&prev+next>Math.max(6,median*2))candidates.push([i,median*.82]);
 }
 let edges=[0,count];
 for(const [i] of candidates.sort((a,b)=>b[1]-a[1])){
  if(edges.every(e=>Math.abs(i-e)*dt>=1.65))edges.push(i)
 }
 edges.sort((a,b)=>a-b);
 let out=[];
 for(let j=1;j<edges.length;j++){
  const start=edges[j-1],end=edges[j],n=Math.ceil((end-start)*dt/7);
  for(let z=0;z<n;z++){
   let a=Math.round(start+(end-start)*z/n),b=Math.round(start+(end-start)*(z+1)/n);
   let best=-Infinity,ix=a,energy=0;
   for(let i=a;i<b;i++){
    const score=sharp[i]-.12*changes[i]-.18*Math.abs(i-(a+b-1)*.5);
    if(score>best){best=score;ix=i}
    energy=Math.max(energy,changes[i])
   }
   out.push({a:a*dt,b:b*dt,t:ix*dt,energy})
  }
 }
 return out
}
const lastLayout=new WeakMap();
const captionFont=px=>'900 '+px+'px "Microsoft YaHei", sans-serif';
function layoutCaption(ctx,words,n){
  const previous=lastLayout.get(ctx);
  if(previous?.words===words && previous.n===n)return previous;
  // Fit wide captions on two lines without squeezing the glyphs.
  const parts=typeof Intl.Segmenter==='function'
    ? Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(words),s=>s.segment)
    : Array.from(words);
  const font=px=>{ctx.font=captionFont(px)};
  let px=Math.round(n*.111),lines=[words];font(px);
  const width=t=>ctx.measureText(t).width;
  if(width(words)>n*.94 && parts.length>1){
   let best=Infinity;
   for(let k=1;k<parts.length;k++){
    const pair=[parts.slice(0,k).join('').trim(),parts.slice(k).join('').trim()];
    const score=Math.max(...pair.map(width));
    if(score<best && pair.every(Boolean)){best=score;lines=pair}
   }
  }
  while(px>8&&Math.max(...lines.map(width))>n*.92)font(--px);
  const result={px,lines,n,words};
  lastLayout.set(ctx,result);
  return result
}
function render(ctx,m,crop,words,phase,effect){
 const n=ctx.canvas.width,{s,x,y}=crop;
 ctx.save();ctx.fillStyle='#fff';ctx.fillRect(0,0,n,n);
 if(effect&&effect!=='slides'){
  const k=Math.sin(phase*2*Math.PI),scale=effect==='pulse'?1.055-.055*Math.cos(phase*2*Math.PI):1.14;
  ctx.translate(n/2,n/2+(effect==='bounce'?n*.057*k:0));
  if(effect==='shake')ctx.rotate(k*.12);ctx.scale(scale,scale);ctx.translate(-n/2,-n/2)
 }
 ctx.drawImage(m.el,x-s/2,y-s/2,s,s,0,0,n,n);ctx.restore();
 if(words){
  ctx.save();
  ctx.textAlign='center';ctx.lineJoin='round';ctx.strokeStyle='#162421';ctx.fillStyle='#fff';
  const {px,lines}=layoutCaption(ctx,words,n);
  ctx.font=captionFont(px);
  ctx.lineWidth=Math.max(2,px*.14);
  lines.forEach((line,i)=>{
   const y=n*.92-(lines.length-1-i)*px*1.18;
   ctx.strokeText(line,n/2,y,n*.94);ctx.fillText(line,n/2,y,n*.94)
  });
  ctx.restore()
 }
}
export function preview(ctx,item){
 render(ctx,item.m,item.crop,item.words)
}
export async function encode(entries,opt,progress){
 const {n,words,format,effect,tracking}=opt,first=entries[0],m=first.m,ctx=canvas(n).getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';
 if(format==='png'){
  await seek(m,first.t);render(ctx,m,first.crop,words);
  return new Promise((resolve,reject)=>ctx.canvas.toBlob(blob=>blob?resolve(blob):reject(Error("无法生成图片，设备内存可能不足。")),'image/png'))
 }
 const fps=n===240?12:20,slides=effect==='slides',duration=m.video?first.b-first.a:1.6;
 const count=slides?entries.length:Math.max(2,Math.round(duration*fps));
 const enc=GIFEncoder();let anchor=first.crop,target=anchor,prev=anchor;
 for(let i=0;i<count;i++){
  progress(i/count,'正在编码第 '+(i+1)+' / '+count+' 帧');
  const item=slides?entries[i]:first;
  let box=item.crop;
  if(m.video){
   const t=first.a+duration*i/count;
   await seek(m,t);
   if(tracking&&item.boxes?.length&&!item.custom){
    if(i%Math.round(fps*.45)===0){
     const boxes=await people(m);
     const dist=q=>Math.hypot(q.x-prev.x,q.y-prev.y);
     const nearest=boxes?.map(b=>frame(m,b)).sort((a,b)=>dist(a)-dist(b))[0];
     if(nearest&&dist(nearest)<anchor.s*.72&&dist(nearest)>anchor.s*.075)target=nearest
    }
    const r=i? .19:1;
    prev=fit(m,prev.x*(1-r)+target.x*r,prev.y*(1-r)+target.y*r,anchor.s);box=prev
   }
  }
  render(ctx,item.m,box,item.words??words,i/count,m.video?null:effect);
  const rgba=ctx.getImageData(0,0,n,n).data;
  const palette=quantize(rgba,n===240?160:256,{format:'rgb565'});
  const idx=applyPalette(rgba,palette,'rgb565');
  const delay=slides?520:10*Math.max(2,Math.round(100*duration*(i+1)/count)-Math.round(100*duration*i/count));
  enc.writeFrame(idx,n,n,{palette,delay,repeat:0});
  if(!m.video||i%3===0)await tick();
 }
 enc.finish();return new Blob([enc.bytesView()],{type:'image/gif'})
}
