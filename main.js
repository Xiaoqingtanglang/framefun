import {canvas,open,clamp,tick,frame,fit,people,seek,thumb,split,encode} from './media.js';
import {clearResults,showResults} from './save.js';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
const icons={shield:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM8 12l3 3 5-6',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1',hd:'M3 4h18v16H3zM7 9v6m4-6v6m-4-3h4m3-3v6q8-3 0-6',chat:'M5 3h14q3 0 3 3v10q0 3-3 3H9l-5 3v-3q-2 0-2-3V6q0-3 3-3M7 11h.1m4.9 0h.1m4.9 0h.1',film:'M3 5h18v15H3ZM3 9h18M8 5 6 9m8-4-2 4m8-4-2 4m-8 3 5 2.5-5 2.5Z',photo:'M3 4h18v16H3ZM3 17l5-5 4 4 4-5 5 5M15 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',plus:'M12 4v16M4 12h16',back:'m10 5-7 7 7 7M3 12h18',folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM3 10h18',spark:'M10 4q1 7 8 8-7 1-8 9-1-8-8-9 7-1 8-8M19 2v6m-3-3h6'};
all('[data-i]').forEach(el=>el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[el.dataset.i]+'"/></svg>');
let n=240,format='gif',media=[],entries=[],index=0,aborted=false,drag=null,msgTimer,loading=false;
const current=()=>entries[index],movie=()=>!!media[0]?.video;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+Math.floor(t*10+.0001)%10;
const gif=()=>format==='gif';
function notify(msg){clearTimeout(msgTimer);$('toast').textContent=msg;$('toast').hidden=false;msgTimer=setTimeout(()=>$('toast').hidden=true,5200)}
function page(i){
 ['start','editor','done'].forEach((id,j)=>$(id).hidden=j!==i);
 all('.steps span').forEach((el,j)=>el.classList.toggle('active',i===j));window.scrollTo(0,0)
}
function config(){
 $('desc').textContent=gif()?'视频可截取动作片段。照片可添加动效，多张照片还可合成轮播。':'视频可选取精彩瞬间，每个片段保存一张。照片可批量裁剪并保存为 PNG。';
 $('summary').textContent=(n===400?'高清版':'聊天版')+' · '+n+' × '+n+' · '+format.toUpperCase()
}
for(const id of ['format','quality'])for(const b of all('#'+id+' button')){
 b.onclick=()=>{all('#'+id+' button').forEach(v=>v.setAttribute('aria-pressed',String(v===b)));if(id==='format')format=b.dataset.value;else n=Number(b.dataset.value);config()}
}
function status(f,t){if(aborted)throw new DOMException('取消','AbortError');$('progress').value=f;$('detail').textContent=t}
async function task(title,fn){
 if(loading)return;loading=true;pause();aborted=false;
 $('doing').textContent=title;status(0,'请保持页面打开');$('busy').showModal();
 try{await tick();await fn()}catch(e){if(e.name!=='AbortError'){console.error(e);notify(e.message||'处理失败，请尝试其他素材。')}}
 finally{$('busy').close();loading=false}
}
$('stop').onclick=()=>{aborted=true;$('detail').textContent='正在取消…'};
$('busy').oncancel=e=>{e.preventDefault();$('stop').click()};
$('help').onclick=()=>{$('how').showModal();pause()};$('understand').onclick=()=>$('how').close();
$('choose').onclick=()=>$('file').click();$('drop').onclick=e=>{if(!e.target.closest('input,button'))$('file').click()};
$('file').onchange=e=>{const f=[...e.target.files];e.target.value='';accept(f)};
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')};$('drop').ondragleave=()=>$('drop').classList.remove('over');
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');accept([...e.dataTransfer.files])};
function release(){
 pause();clearResults();for(const m of media){
  if(m.video){m.el.onseeked=m.el.ontimeupdate=m.el.onloadeddata=m.el.onerror=null;m.el.removeAttribute('src');m.el.load()}
  URL.revokeObjectURL(m.url)
 }
 media=[];entries=[];index=0;$('list').replaceChildren();$('words').value='';$('track').checked=true;$('effect').value='pulse'
}
async function makeEntry(m,a,b,t){
 await seek(m,t);const boxes=await people(m);
 return {m,a,b,t,boxes,crop:frame(m,boxes?.[0]),pic:thumb(m),custom:false}
}
function accept(files){
 if(!files.length)return;
 const videos=files.filter(f=>f.type.startsWith('video/')||/\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(f.name));
 if(videos.length&&files.length>1)return notify('一次可处理一段视频，或多张图片，请分开选择。');
 release();
 task('正在本机识别人物',async()=>{
  try{
   for(const f of files){
    status(entries.length/files.length,'正在读取 '+(entries.length+1)+' / '+files.length);
    let m=await open(f,!!videos.length);media.push(m);
    const end=Math.min(m.d,3);
    let item=await makeEntry(m,0,end,Math.min(m.d*.25,.32));
    if(m.video&&!item.boxes?.length&&m.d>1.5)item=await makeEntry(m,0,end,Math.min(m.d/2,1.2));
    entries.push(item);status(entries.length/files.length,'已读取 '+entries.length+' 项');await tick()
   }
   if(movie()){
    const v=media[0].el;
    v.onseeked=()=>{if(!loading)paint()};
    v.onended=pause;
   }
   $('effect').querySelector('[value=slides]').disabled=entries.length<2;
   page(1);select(0)
  }catch(e){release();throw e}
 })
}
$('back').onclick=$('restart').onclick=()=>{release();page(0)};
$('edit').onclick=()=>{clearResults();page(1);select(index)};
const cv=$('canvas'),g=cv.getContext('2d');
function paint(){
 const item=current();if(!item)return;
 let {m,crop:{x,y,s}}=item;
 const r=Math.min(1,1280/Math.max(m.w,m.h)),w=Math.round(m.w*r),h=Math.round(m.h*r);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 g.drawImage(m.el,0,0,w,h);
 const a=(x-s/2)*r,b=(y-s/2)*r,z=s*r;
 g.beginPath();g.rect(0,0,w,h);g.rect(a,b,z,z);g.fillStyle='rgba(13,10,30,.55)';g.fill('evenodd');
 g.strokeStyle='white';g.lineWidth=Math.max(1.5,w*.002);g.strokeRect(a,b,z,z);
 g.strokeStyle='#dbff80';g.lineWidth=Math.max(4,w*.006);g.lineCap='round';
 for(const dx of [0,1])for(const dy of [0,1]){
  const u=a+dx*z,v=b+dy*z,l=Math.min(z/5,w*.033);
  g.beginPath();g.moveTo(u+(1-dx*2)*l,v);g.lineTo(u,v);g.lineTo(u,v+(1-dy*2)*l);g.stroke()
 }
 if(m.video){$('scrub').value=m.el.currentTime;$('clock').textContent=fmt(m.el.currentTime)+' / '+fmt(m.d)}
}
function boxInfo(){
 let {m,boxes,custom,crop}=current();
 $('size').value=100*crop.s/Math.min(m.w,m.h);
 $('det').textContent=(custom?'已手动取景，当前片段固定画面。':boxes?.length?'已识别 '+boxes.length+' 个人物。':boxes===null?'此设备无法运行本机模型，请手动取景。':'未识别到人物，请确认取景范围。')+' 拖动画面可移动取景框。';
 $('people').replaceChildren();
 if(boxes?.length>1)boxes.forEach((b,i)=>{
  let bt=document.createElement('button');bt.textContent='人物 '+(i+1);bt.onclick=()=>{current().crop=frame(m,b);current().custom=false;paint();boxInfo()};$('people').append(bt)
 })
}
function pointer(e){
 const rect=cv.getBoundingClientRect(),m=current().m;
 return [(e.clientX-rect.left)*m.w/rect.width,(e.clientY-rect.top)*m.h/rect.height]
}
cv.onpointerdown=e=>{
 if(!e.isPrimary)return;pause();let [x,y]=pointer(e),c=current().crop;cv.setPointerCapture(e.pointerId);
 drag=Math.max(Math.abs(x-c.x),Math.abs(y-c.y))<=c.s/2?[x-c.x,y-c.y]:[0,0];move(e)
};
function move(e){
 if(!drag||!e.isPrimary)return;const [x,y]=pointer(e),c=current();
 c.crop=fit(c.m,x-drag[0],y-drag[1],c.crop.s);c.custom=true;paint();boxInfo()
}
cv.onpointermove=move;cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
$('size').oninput=()=>{let c=current();c.crop=fit(c.m,c.crop.x,c.crop.y,Number($('size').value)*Math.min(c.m.w,c.m.h)/100);c.custom=true;paint();boxInfo()};
$('reset').onclick=()=>{let c=current();c.crop=frame(c.m,c.boxes?.[0]);c.custom=false;paint();boxInfo()};
$('retry').onclick=()=>task('正在识别当前画面',async()=>{let c=current();const boxes=await people(c.m);status(1,'完成');c.boxes=boxes;$('reset').click()});
function buttonText(){
 const slides=!movie()&&gif()&&$('effect').value==='slides';
 $('make').textContent='生成 '+(slides?1:entries.length)+' 张'+(gif()?' GIF 动图':' PNG 图片')+'  →'
}
function renderList(){
 let list=$('list'),top=list.scrollTop;list.replaceChildren();
 entries.forEach((item,i)=>{
  const row=document.createElement('div');row.className='item'+(index===i?' on':'');
  const btn=document.createElement('button'),img=new Image(),label=document.createElement('span'),meta=document.createElement('small');
  img.src=item.pic;img.alt='';label.textContent=(movie()?gif()?'片段 ':'画面 ':'照片 ')+String(i+1).padStart(2,'0');
  meta.textContent=movie()?gif()?fmt(item.a)+' – '+fmt(item.b):fmt(item.t):item.m.w+' × '+item.m.h;
  label.append(meta);btn.append(img,label);btn.onclick=()=>select(i);row.append(btn);
  if(entries.length>1){
   const del=document.createElement('button');del.textContent='×';del.className='plain';del.setAttribute('aria-label','移除第 '+(i+1)+' 项');
   del.onclick=()=>{
    pause();entries.splice(i,1);
    if(entries.length===1){if($('effect').value==='slides')$('effect').value='pulse';$('effect').querySelector('[value=slides]').disabled=true}
    select(Math.min(index-(i<index?1:0),entries.length-1))
   };row.append(del)
  }
  list.append(row)
 });list.scrollTop=top;buttonText()
}
$('effect').onchange=buttonText;
function select(i){
 pause();index=i;let c=current(),m=c.m;
 $('sourceName').textContent=m.name;$('player').hidden=$('auto').hidden=$('add').hidden=!movie();
 $('trackRow').hidden=!movie()||!gif();$('trim').hidden=!gif();$('point').hidden=gif();$('effects').hidden=movie()||!gif();
 $('add').textContent=gif()?'+ 添加片段':'+ 添加画面';
 if(movie()){
  $('scrub').max=m.d;$('from').max=$('to').max=m.d;
  $('from').value=c.a.toFixed(2);$('to').value=c.b.toFixed(2);
  seek(m,c.t).then(()=>{if(c===current())paint()}).catch(e=>notify(e.message))
 }
 renderList();paint();boxInfo();
 let el=$('list').children[i],list=$('list'),delta=el.getBoundingClientRect().top-list.getBoundingClientRect().top;
 if(delta<0||delta+el.offsetHeight>list.clientHeight)list.scrollTop+=delta
}
function pause(){if(movie())media[0].el.pause();$('play').textContent='播放'}
function playback(){
 let c=current();if(!c?.m.video||c.m.el.paused)return;
 let v=c.m.el;
 if(gif()&&v.currentTime>=c.b){pause();v.currentTime=c.a;c.t=c.a;return}
 c.t=v.currentTime;paint();requestAnimationFrame(playback)
}
$('play').onclick=async()=>{
 let c=current(),v=c.m.el;
 if(!v.paused){pause();renderList();return}
 if(gif())v.currentTime=c.a;else if(v.ended)v.currentTime=0;
 try{await v.play();$('play').textContent='暂停';playback()}catch{notify('无法播放，请尝试拖动进度条。')}
};
$('scrub').oninput=()=>{pause();let c=current();c.t=Number($('scrub').value);c.m.el.currentTime=c.t;$('clock').textContent=fmt(c.t)+' / '+fmt(c.m.d)};
$('scrub').onchange=async()=>{let c=current();try{await seek(c.m,c.t);c.pic=thumb(c.m);renderList()}catch(e){notify(e.message)}};
function trim(start,val){
 pause();let c=current(),d=c.m.d;
 if(!Number.isFinite(val))return select(index);
 if(start){c.a=clamp(val,0,Math.max(0,d-.1));if(c.a>=c.b-.08)c.b=Math.min(c.a+3,d)}
 else{c.b=clamp(val,Math.min(.1,d),d);if(c.b<=c.a+.08)c.a=Math.max(0,c.b-3)}
 c.t=start?c.a:Math.max(c.a,c.b-.02);select(index)
}
$('setA').onclick=()=>trim(true,current().m.el.currentTime);$('setB').onclick=()=>trim(false,current().m.el.currentTime);
$('from').onchange=()=>trim(true,$('from').valueAsNumber);$('to').onchange=()=>trim(false,$('to').valueAsNumber);
$('add').onclick=()=>task('添加画面',async()=>{
 let m=current().m,t=m.el.currentTime;
 if(gif()&&t>=current().a&&t<current().b-.1&&current().b<m.d-.1)t=current().b;
 const a=Math.min(t,Math.max(0,m.d-.1)),c=await makeEntry(m,a,Math.min(a+3,m.d),a);
 status(1,'已添加');entries.push(c);select(entries.length-1)
});
$('scan').onclick=()=>{pause();$('confirm').showModal()};
$('no').onclick=()=>$('confirm').close();
$('yes').onclick=()=>{
 $('confirm').close();task('正在拆分动作',async()=>{
  try{
   const m=current().m,ranges=await split(m,current().crop,status),next=[];
   for(const s of ranges){
    status(.76+.24*next.length/ranges.length,'正在定位人物 · '+(next.length+1)+' / '+ranges.length);
    next.push(await makeEntry(m,s.a,s.b,s.t))
   }
   status(1,'完成');entries=next;index=0;notify('已提取 '+entries.length+' 个候选片段，请检查取景和分段。')
  }finally{select(index)}
 })
};
$('make').onclick=()=>task('正在制作表情包',async()=>{
 const effect=movie()?null:$('effect').value,slides=gif()&&effect==='slides',files=[];
 const jobs=slides?[entries]:entries.map(x=>[x]);
 const options={n,format,words:$('words').value.trim(),effect,tracking:$('track').checked};
 try{
  for(const [i,job] of jobs.entries()){
   const blob=await encode(job,options,(f,msg)=>status((i+f)/jobs.length,'第 '+(i+1)+' / '+jobs.length+' 张 · '+msg));
   status((i+1)/jobs.length,'正在整理文件…');
   files.push(new File([blob],'FrameFun-'+String(i+1).padStart(2,'0')+'.'+format,{type:blob.type}));await tick()
  }
  status(1,'完成');showResults(files,n);page(2)
 }finally{if(!$('editor').hidden)select(index)}
});
import {setupCapture} from './record.js';
setupCapture(accept);
config();page(0);
if(window.FrameSave){
 $('record').innerHTML='<span class="redDot"></span>录屏导入';
 $('choose').innerHTML='＋ 选择照片或视频';
}else if(document.querySelector('link[rel=manifest]')&&!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone){
 const install=document.createElement('button');install.className='plain';install.style.cssText='display:flex;margin:12px auto 0;color:#206653;text-decoration:underline';install.textContent='安装到手机';
 $('start').append(install);
 let prompt;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
 install.onclick=async()=>{
  if(prompt){await prompt.prompt();prompt=null;return}
  const d=document.createElement('dialog');
  d.innerHTML='<h2>安装FrameFun</h2><p>iPhone 请用 Safari 打开本页，轻点「分享」，选择「添加到主屏幕」，开启「作为网页 App 打开」后添加。</p><p>安卓可在浏览器菜单中选「安装应用」或「添加到主屏幕」。</p><p>首次从桌面打开时请保持联网，在「使用帮助」中确认离线缓存完成。</p><button class="primary">知道了</button>';
  document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
 }
}
if(document.querySelector('link[rel=manifest]')&&'serviceWorker' in navigator&&isSecureContext){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='已在本机缓存，可添加到主屏幕后离线使用。').catch(()=>$('offline').textContent='离线缓存不可用，请保留应用文件。')
}else $('offline').textContent='应用与识别模型已打包。处理素材期间不需要联网。';

