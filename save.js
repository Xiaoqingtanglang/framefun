import {zipSync} from 'fflate';
const $=id=>document.getElementById(id);
const size=n=>n>1e6?(n/1e6).toFixed(1)+' MB':Math.ceil(n/1000)+' KB';
let results=[];
const native=window.FrameSave;
let active=false;
async function storeFile(file){
 if(active)return;
 active=true;
 try{
  const state=await new Promise(resolve=>{window.nativeResult=resolve;native.choose(file.name,file.type)});
  if(state===0){$('saved').textContent='已取消保存。';return}
  if(state!==1)throw Error();
  let closed;
  try{
   for(let i=0;i<file.size;i+=32768){
    const bytes=new Uint8Array(await file.slice(i,i+32768).arrayBuffer());
    if(!native.part(btoa(String.fromCharCode(...bytes))))throw Error();
   }
  }finally{closed=native.finishFile()}
  if(!closed)throw Error();
  $('saved').textContent='已保存到所选位置。';
 }catch{$('saved').textContent='保存失败，请检查空间或换一个目录。'}
 finally{active=false;delete window.nativeResult}
}
const systemShare=files=>navigator.canShare?.({files})&&navigator.share;
function download(url,name){
 let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
}
function failure(e){
 $('saved').textContent=e.name==='AbortError'?'已取消。':'未能保存，请检查权限和剩余空间。'
}
async function individual(item){
 if(native)return storeFile(item.file);
 try{
  if(window.showSaveFilePicker){
   const h=await window.showSaveFilePicker({suggestedName:item.file.name});
   await write(h,item.file);$('saved').textContent='已保存 '+item.file.name
  }else if(results.length>1&&systemShare([item.file]))await navigator.share({files:[item.file]});
  else download(item.url,item.file.name);
 }catch(e){
  if(e.name!=='AbortError'){download(item.url,item.file.name);$('saved').textContent='系统未能打开保存窗口，已尝试浏览器下载。'}
 }
}
async function write(handle,file){
 const stream=await handle.createWritable();try{await stream.write(file);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
}
let shown=0;
function view(i){
 if(i<0||i>=results.length)return;
 shown=i;
 $('large').src=results[i].url;
 $('viewTitle').textContent='表情 '+(i+1)+' / '+results.length;
 $('prev').disabled=i===0;$('next').disabled=i===results.length-1;
 $('prev').hidden=$('next').hidden=results.length===1;
 if(!$('viewer').open)$('viewer').showModal()
}
$('closeView').onclick=()=>$('viewer').close();
$('viewer').onclose=()=>{if(!$('viewer').open)$('large').removeAttribute('src')};
$('prev').onclick=()=>view(shown-1);
$('next').onclick=()=>view(shown+1);
$('viewer').onkeydown=e=>{
 if(e.key==='ArrowLeft')view(shown-1);
 if(e.key==='ArrowRight')view(shown+1)
};
let touch;
$('large').ontouchstart=e=>{touch=e.touches[0].clientX};
$('large').ontouchend=e=>{
 const delta=e.changedTouches[0].clientX-touch;
 if(Math.abs(delta)>45)view(shown-(Math.sign(delta)))
};
$('saveOne').onclick=()=>{
 const item=results[shown];$('viewer').close();individual(item)
};
export function clearResults(){
 results.forEach(r=>URL.revokeObjectURL(r.url));results=[];$('results').replaceChildren()
}
export function showResults(files,n){
 clearResults();$('results').classList.toggle('single',files.length===1);
 const stamp=new Date().toISOString().replace(/[^0-9]/g,'').slice(0,17);
 const dir=files.length>1&&!native&&!!window.showDirectoryPicker;
 for(let i=0;i<files.length;i++){
  const f=files[i],id=String(i+1).padStart(2,'0'),item={file:f,url:URL.createObjectURL(f)};
  let node=document.createElement('div');node.className='card result';
  node.innerHTML='<button class="zoom" aria-label="放大表情 '+id+'"><img loading="lazy" alt="表情 '+id+'"></button><div class="row"><b>表情 '+id+'</b><small>'+size(f.size)+'</small></div><button class="soft">保存这张</button>';
  node.querySelector('img').src=item.url;node.querySelector('.zoom').onclick=()=>view(i);
  const single=node.querySelector('.soft');single.hidden=files.length===1;single.onclick=()=>individual(item);
  $('results').append(node);results.push(item)
 }
 $('total').textContent='已生成 '+files.length+' 张表情';
 $('info').textContent=n+' × '+n+' · '+files[0].name.split('.').pop().toUpperCase()+' · 共 '+size(files.reduce((s,f)=>s+f.size,0));
 $('saved').textContent=dir?'点图片可放大。选择文件夹后会新建一个子文件夹。':'点图片可放大。关闭页面前记得保存。';
 $('pickFolder').hidden=!dir;$('share').hidden=!systemShare(files);
 $('download').textContent=files.length===1?'保存图片':'下载 ZIP';
 $('download').className=dir?'soft':'primary';
 if(native){
  $('share').hidden=true;
  $('saved').textContent='点图片可放大。保存时可选择位置。';
  $('download').textContent=files.length===1?'选择位置保存':'保存整组 ZIP';
 }
 $('share').onclick=async()=>{try{await navigator.share({files})}catch(e){failure(e)}};
 $('pickFolder').onclick=async()=>{
  let count=0;$('pickFolder').disabled=true;
  try{
   const root=await window.showDirectoryPicker({mode:'readwrite'});
   const name='FrameFun-'+stamp+'-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
   const folder=await root.getDirectoryHandle(name,{create:true});
   for(const f of files){await write(await folder.getFileHandle(f.name,{create:true}),f);count++;$('saved').textContent='正在保存 '+count+' / '+files.length}
   $('saved').textContent='已保存 '+count+' 张到 '+root.name+' / '+name;
  }catch(e){if(e.name!=='AbortError')$('saved').textContent='已保存 '+count+' 张。请检查文件夹权限，或使用下载。'}
  finally{$('pickFolder').disabled=false}
 };
 $('download').onclick=async()=>{
  if(files.length===1)return individual(results[0]);
  const name='FrameFun-'+stamp+'.zip';let handle;
  $('download').disabled=true;
  try{
   if(!native&&window.showSaveFilePicker)try{handle=await window.showSaveFilePicker({suggestedName:name})}catch(e){if(e.name==='AbortError')return}
   $('saved').textContent='正在打包…';
   const data={};for(const f of files)data[f.name]=new Uint8Array(await f.arrayBuffer());
   const zip=new Blob([zipSync(data,{level:0})],{type:'application/zip'});
   if(native){$('saved').textContent='请选择保存位置。';await storeFile(new File([zip],name,{type:zip.type}))}
   else if(handle){await write(handle,zip);$('saved').textContent='压缩包已保存。'}
   else{let url=URL.createObjectURL(zip);download(url,name);setTimeout(()=>URL.revokeObjectURL(url),60000);$('saved').textContent='已请求下载，请查看浏览器下载列表。'}
  }catch(e){failure(e)}finally{$('download').disabled=false}
 }
}
