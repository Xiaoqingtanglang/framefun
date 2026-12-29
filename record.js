import fixDuration from 'fix-webm-duration';
export function setupCapture(accept){
 const $=id=>document.getElementById(id),dialog=$('capture');
 const supported=!window.FrameSave&&!!(navigator.mediaDevices?.getDisplayMedia&&window.MediaRecorder);
 const ua=navigator.userAgent;
 const guide=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?
 '打开控制中心，轻点「屏幕录制」，倒计时后播放动作。录完点屏幕顶部的录制标记并停止。':
 /Android/.test(ua)?'从屏幕顶部下滑两次，点「屏幕录制」或「录屏」，关闭声音并开始录制。播放动作后，在通知栏停止录制。':
 /Mac/.test(ua)?'按 Shift + Command + 5，选择录制区域并点「录制」。播放动作后点菜单栏的停止按钮。':
 /Windows/.test(ua)?'打开要录制的游戏或应用，按 Win + Alt + R 开始，再按一次停止。若系统启用了 Xbox Game Bar，可在「视频」里的「捕获」文件夹找到录像。':
 '使用设备自带的屏幕录制工具，录下需要的动作并保存。';
 $('sysText').textContent=guide+'\n\n回到 FrameFun，从相册选取刚录好的视频。';
 let session=null;
 function showGuide(message='',fallback=false){
  $('capGuide').hidden=false;$('live').hidden=true;$('capClose').hidden=false;
  $('direct').hidden=!supported;$('sysGuide').open=!supported||fallback;
  $('capError').textContent=message;$('capError').hidden=!message;
 }
 if(!supported){
  $('record').innerHTML='<span class="redDot"></span>录屏导入';
  $('capTitle').textContent='导入录屏'
 }
 $('record').onclick=()=>{showGuide();dialog.showModal()};
 $('capClose').onclick=()=>dialog.close();
 dialog.oncancel=e=>{if(session)e.preventDefault()};
 $('capFile').onclick=()=>$('sysFile').click();
 $('sysFile').onchange=e=>{
  let file=e.target.files[0];e.target.value='';
  if(file){dialog.close();accept([file])}
 };
 function clean(s){
  clearInterval(s.timer);
  for(const t of s.stream?.getTracks()||[])t.stop();
 }
 function close(s,drop=false){
  if(s!==session||s.ending)return;
  s.ending=true;s.drop=drop;s.ms=Math.round(performance.now()-s.start);
  $('capEnd').hidden=$('discard').hidden=true;$('capStatus').textContent='正在整理录屏…';
  if(s.rec.state!=='inactive')s.rec.stop();
  clean(s)
 }
 $('capEnd').onclick=()=>close(session);
 $('discard').onclick=()=>close(session,true);
 window.addEventListener('pagehide',()=>{if(session?.rec)close(session,true)});
 $('capStart').onclick=async()=>{
  if(session)return;
  const s=session={limit:Number($('capTime').value),chunks:[]};
  $('capClose').hidden=$('capGuide').hidden=true;$('live').hidden=false;$('capClock').textContent='';
  $('capStatus').textContent='请在浏览器弹窗中选择要录制的画面。';$('capEnd').hidden=$('discard').hidden=true;
  try{
   s.stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:24,max:30},width:{ideal:1920},height:{ideal:1080}},audio:false,selfBrowserSurface:'exclude'});
   const track=s.stream.getVideoTracks()[0];
   if(!track||track.readyState==='ended')throw Error();
   const mimeType=['video/webm;codecs=vp8','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
   s.rec=new MediaRecorder(s.stream,mimeType?{mimeType}:{});
   s.rec.ondataavailable=e=>{if(e.data.size&&!s.drop)s.chunks.push(e.data)};
   track.onended=()=>close(s);
   s.rec.onerror=()=>{s.failed=true;close(s)};
   s.rec.onstop=async()=>{
    if(session!==s)return;
    clean(s);
    if(s.drop){session=null;dialog.close();return}
    try{
     const ms=s.ms??Math.round(performance.now()-s.start);
     if(!s.chunks.length||ms<250||s.failed)throw Error();
     const type=(s.chunks[0].type||s.rec.mimeType).split(';')[0];
     let blob=new Blob(s.chunks,{type});
     if(type==='video/webm')blob=await fixDuration(blob,ms,{logger:false});
     const file=new File([blob],'Recording.'+(type==='video/mp4'?'mp4':'webm'),{type});
     session=null;dialog.close();accept([file])
    }catch{session=null;showGuide('没有获得可用的视频，请多录几秒，或使用系统录屏。',true)}
   };
   s.start=performance.now();s.rec.start(1000);
   $('capEnd').hidden=$('discard').hidden=false;
   $('capStatus').textContent='正在录制，请切换到要录的画面并播放动作。'+(s.limit?'约 '+s.limit+' 秒后自动导入。':'录完后请停止共享。');
   const update=()=>{
    const time=(performance.now()-s.start)/1000;
    $('capClock').textContent='● '+String(Math.floor(time/60)).padStart(2,'0')+':'+String(Math.floor(time%60)).padStart(2,'0');
    if(s.limit&&time>=s.limit)close(s)
   };
   s.timer=setInterval(update,200);update()
  }catch(e){
   clean(s);session=null;
   const cancel=['NotAllowedError','AbortError'].includes(e.name);
   showGuide(cancel?'未开始录制。你可以重新选择窗口，或使用系统录屏。':'无法启动录屏，请检查屏幕录制权限，或使用系统录屏。',!cancel)
  }
 };
}
