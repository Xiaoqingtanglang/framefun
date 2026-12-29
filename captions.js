// The same painter is used for the editor, still images and every GIF frame.
export const captionStyles = [
 {id:'classic',name:'经典',ink:'#fff',edge:'#162421',size:.111,stroke:.14},
 {id:'round',name:'泡泡',face:'zcoolkuaile',ink:'#fffbef',edge:'#563333',size:.129,stroke:.135},
 {id:'brush',name:'手写',face:'mashanzheng',ink:'#402e35',edge:'#fff9e9',size:.142,stroke:.128},
 {id:'butter',name:'黄油',face:'zcoolqingkehuangyou',ink:'#ffe790',edge:'#583727',size:.127,stroke:.135},
 {id:'serif',name:'清宋',face:'zcoolxiaowei',ink:'#fff9ee',edge:'#2c3553',size:.119,stroke:.115},
 {id:'peach',name:'蜜桃',face:'zcoolkuaile',ink:'#ffcada',edge:'#672d47',size:.129,stroke:.14}
];
const byId=new Map(captionStyles.map(s=>[s.id,s]));
const chosen=item=>byId.get(item.captionStyle)||captionStyles[0];
const font=(style,px)=>style.face?'400 '+px+'px "FF-'+style.face+'",sans-serif':'900 '+px+'px "PingFang SC","Microsoft YaHei",sans-serif';
const pending=new Map();
let generation=0;
export function loadStyle(style){
 if(!style.face)return Promise.resolve();
 if(!pending.has(style.face)){
  const loading=document.fonts.load(font(style,28),'表情').then(faces=>{
   if(!faces.length)throw Error('字体不可用，请换一个款式。');
   generation++
  });
  pending.set(style.face,loading)
 }
 return pending.get(style.face)
}
export const readyCaptions=entries=>Promise.all(entries.filter(c=>c.words&&c.showCaption!==false).map(c=>loadStyle(chosen(c))));
const layouts=new WeakMap();
function layout(ctx,style,words,n){
 const old=layouts.get(ctx);
 if(old?.words===words&&old.n===n&&old.style===style&&old.generation===generation)return old;
 let px=Math.round(n*style.size),lines=[words];
 ctx.font=font(style,px);
 const width=text=>ctx.measureText(text).width;
 if(width(words)>n*.92){
  const parts=typeof Intl.Segmenter==='function'
   ?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(words),p=>p.segment)
   :Array.from(words);
  let best=Infinity;
  for(let k=1;k<parts.length;k++){
   const pair=[parts.slice(0,k).join('').trim(),parts.slice(k).join('').trim()];
   if(!pair.every(Boolean))continue;
   const penalty=/^[，。！、？：；…）”!?.,)]/.test(pair[1])||/[（“(]$/.test(pair[0])?px*.8:0;
   const score=Math.max(...pair.map(width))+penalty;
   if(score<best){best=score;lines=pair}
  }
 }
 while(px>8&&Math.max(...lines.map(width))>n*.91)ctx.font=font(style,--px);
 const descent=ctx.measureText(lines[lines.length-1]).actualBoundingBoxDescent;
 const y=n*.949-Math.max(0,Number.isFinite(descent)?descent:px*.16)-px*style.stroke/2;
 const result={words,n,style,generation,px,lines,y};
 layouts.set(ctx,result);return result
}
export function drawCaption(ctx,item){
 if(!item.words||item.showCaption===false)return;
 const style=chosen(item),n=ctx.canvas.width;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';
 const {px,lines,y}=layout(ctx,style,item.words,n);
 ctx.font=font(style,px);
 ctx.lineWidth=Math.max(1.65,px*style.stroke);ctx.strokeStyle=style.edge;ctx.fillStyle=style.ink;
 lines.forEach((line,i)=>{
  const baseline=y-(lines.length-1-i)*px*1.16;
  ctx.strokeText(line,n/2,baseline,n*.92);
  ctx.fillText(line,n/2,baseline,n*.92)
 });
 ctx.restore()
}
export function createStyleButtons(container,select,onReady){
 for(const style of captionStyles){
  const button=document.createElement('button');
  button.type='button';button.dataset.style=style.id;
  button.textContent=style.name;
  button.setAttribute('aria-pressed','false');
  button.style.font=font(style,style.face?23:18);
  button.style.setProperty('--fill',style.ink);
  button.style.setProperty('--edge',style.edge);
  button.onclick=()=>select(style.id);
  container.append(button);
  if(style.face)loadStyle(style).then(onReady,()=>{
   button.disabled=true;button.title='此款字体未能加载'
  })
 }
}
