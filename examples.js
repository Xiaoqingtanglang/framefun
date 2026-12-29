// Original sticker samples, shared by the drop target and the local demo.
const faces=[
 ['#ffd06d','#fff4bf','<path d="M31 47l9 4-9 4m38-8-9 4 9 4"/><path d="M39 62Q50 85 61 62Z" fill="#cc6451"/>'],
 ['#8cdcc4','#e6fff4','<path d="M32 53q4-10 10 0m16 0q5-10 10 0M45 60q5 7 10 0"/><path d="M46 22Q25 19 30 8Q43 5 46 22Q52 4 68 11Q64 24 46 22" fill="#89bd61"/>'],
 ['#ff9987','#ffebe5','<path d="M32 52v1m36-1v1" stroke-width="6"/><path d="M44 62Q50 53 56 62"/><path d="M77 29Q66 12 79 10Q87 11 87 20Q91 9 98 18Q104 28 77 35" fill="#e56963" transform="translate(-7 0)" stroke="#fff" stroke-width="3"/>']
];
export function stickers(){
 return faces.map(([fill,base,face],i)=>`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 100 100">
 <rect width="100" height="100" fill="${base}"/>
 <g stroke="#573a29" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.5" fill="none">
 <path d="M14 60Q14 22 49 21Q84 21 86 60Q89 85 51 84Q12 86 14 60Z" fill="${fill}"/>
 <path d="M23 60h6m42 0h6" stroke="#ef846d" stroke-width="5"/>${face}
 </g></svg>`)
}
export async function examples(){
 const files=[];
 for(const [i,svg] of stickers().entries()){
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode();
  const c=document.createElement('canvas');c.width=c.height=480;
  c.getContext('2d').drawImage(img,0,0);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  if(!blob)throw Error('示例未能加载');
  files.push(new File([blob],'Sample-'+(i+1)+'.png',{type:'image/png'}))
 }
 return files
}
