// Only the hosted build includes a manifest and registers an offline worker.
export function setupInstall(){
 const offline=document.getElementById('offline');
 if(!document.querySelector('link[rel=manifest]')){
  offline.textContent='应用与识别模型已打包。处理素材期间不需要联网。';
  return
 }
 const start=document.getElementById('start');
 const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const iphoneLink=location.hash==='#iphone';
 const display=document.createElement('div');
 display.className='installArea';
 start.insertBefore(display,start.querySelector('.below'));
 const status=document.createElement('span');
 status.setAttribute('role','status');
 const retry=document.createElement('button');
 retry.className='plain';retry.textContent='重试';retry.hidden=true;
 let prompt;
 if(!standalone&&(apple||iphoneLink||matchMedia('(pointer:coarse)').matches)){
  const button=document.createElement('button');
  button.className='plain';button.id='install';
  button.textContent=apple?'安装到主屏幕':iphoneLink?'iPhone 安装指南':'安装到主屏幕';
  const hint=document.createElement('small');
  hint.textContent=apple?'iPhone · 可离线使用':'查看步骤';
  button.append(hint);
  display.append(button);
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
  window.addEventListener('appinstalled',()=>button.remove());
  button.onclick=async()=>{
   if(prompt&&!iphoneLink){await prompt.prompt();prompt=null;return}
   const d=document.createElement('dialog');
   d.id='installGuide';d.setAttribute('aria-labelledby','installTitle');
   d.innerHTML=apple||iphoneLink?`<h2 id="installTitle">把 FrameFun 装到主屏幕</h2>
    <ol><li>用 <b>Safari</b> 打开本页。在微信等应用内浏览时，可复制下方链接到 Safari。</li>
    <li>点工具栏的 <b>共享</b> 按钮（方框上箭头）。也可以点页面菜单，再选「共享」。</li>
    <li>向下滑，选 <b>添加到主屏幕</b>。如果有「作为网页 App 打开」，请开启它，再点「添加」。</li></ol>
    <p>找不到「添加到主屏幕」？在共享菜单底部点「编辑操作」添加。</p>
    <p class="note">首次从主屏幕打开时请保持联网。看到「已就绪，可离线使用」后再断网。</p>
    <button type="button" class="soft" id="copyInstall">复制安装链接</button><input hidden readonly aria-label="安装链接">`:
    '<h2 id="installTitle">安装 FrameFun</h2><p>在浏览器菜单中选「安装应用」或「添加到主屏幕」。首次从主屏幕打开时请保持联网，等待离线缓存就绪。</p>';
   const close=document.createElement('button');
   close.className='primary';close.textContent='知道了';close.onclick=()=>d.close();
   d.append(close);document.body.append(d);
   const copy=d.querySelector('#copyInstall');
   if(copy)copy.onclick=async()=>{
    const url=new URL('./#iphone',location.href).href;
    try{await navigator.clipboard.writeText(url);copy.textContent='链接已复制'}
    catch{const input=d.querySelector('input');input.value=url;input.hidden=false;input.focus();input.select();copy.textContent='长按下方链接复制'}
   };
   d.onclose=()=>d.remove();d.showModal();close.focus({preventScroll:true})
  };
  if(iphoneLink)button.click()
 }
 if(standalone||apple||iphoneLink)display.append(status,retry);
 function show(message,allowRetry=false){
  status.textContent=message;offline.textContent=message;retry.hidden=!allowRetry
 }
 if(!('serviceWorker' in navigator)||!isSecureContext||!('caches' in window)){
  show('此浏览器无法离线保存，请联网使用。');return
 }
 let pending=false;
 async function verify(){
  if(pending)return;
  pending=true;
  show('正在准备离线文件，请保持联网…');
  let timeout;
  try{
   const reg=await navigator.serviceWorker.register('./sw.js');
   const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timeout=setTimeout(reject,90000)})]);
   if(ready.scope!==reg.scope||!ready.active)throw Error();
   const channel=new MessageChannel();
   try{
    const answer=await new Promise((resolve,reject)=>{
     clearTimeout(timeout);timeout=setTimeout(reject,90000);
     channel.port1.onmessage=e=>resolve(e.data);
     ready.active.postMessage('framefun:offline',[channel.port2])
    });
    if(!answer)throw Error()
   }finally{channel.port1.close()}
   show('已就绪，可离线使用。')
  }catch{
   show('离线文件尚未就绪，请检查网络和存储空间。',true)
  }finally{clearTimeout(timeout);pending=false}
 }
 navigator.serviceWorker.addEventListener('controllerchange',verify);
 window.addEventListener('online',()=>{if(!retry.hidden)verify()});
 retry.onclick=verify;
 verify()
}
