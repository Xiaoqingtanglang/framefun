"""Build a signed APK. Requires JDK 21 and Android 35 build tools."""
import os, subprocess as sp, tempfile, zipfile, shutil,sys
from pathlib import Path
root=Path(__file__).resolve().parent.parent
sdk=Path(sys.argv[1]).resolve()
platform=Path(sys.argv[2]).resolve()
key=Path(sys.argv[3]).resolve()
dest=Path(sys.argv[4]).resolve()
os.chdir(root)
def run(*args):sp.run(list(map(str,args)),check=True)
ext='.exe' if os.name=='nt' else ''
with tempfile.TemporaryDirectory(dir=root.parent) as temp:
 t=Path(temp)
 res=t/'res';draw=res/'drawable';draw.mkdir(parents=True)
 assets=t/'assets';assets.mkdir()
 shutil.copy('app.html',assets/'index.html')
 shutil.copy('site/icon512.png',draw/'icon.png')
 run(sdk/('aapt2'+ext),'compile','--dir',res,'-o',t/'res.zip')
 run(sdk/('aapt2'+ext),'link','-I',platform,'--manifest','android/AndroidManifest.xml','-A',assets,'-o',t/'base.apk',t/'res.zip')
 run('javac','--release','8','-encoding','UTF-8','-classpath',platform,'-d',t,'android/MainActivity.java')
 run('java','-cp',sdk/'lib/d8.jar','com.android.tools.r8.D8','--min-api','26','--lib',platform,'--output',t,*t.rglob('*.class'))
 with zipfile.ZipFile(t/'base.apk','a',compression=zipfile.ZIP_DEFLATED) as z:z.write(t/'classes.dex','classes.dex')
 run(sdk/('zipalign'+ext),'-p','4',t/'base.apk',t/'aligned.apk')
 signer=['java','-jar',sdk/'lib/apksigner.jar']
 run(*signer,'sign','--ks',key,'--ks-pass','env:FRAME_PASS','--v4-signing-enabled','false','--out',dest,t/'aligned.apk')
 run(*signer,'verify','--verbose','--print-certs',dest)
 run(sdk/('aapt'+ext),'dump','permissions',dest)
 with zipfile.ZipFile(dest) as z:
  assert z.read('assets/index.html')==Path('app.html').read_bytes()
  assert z.testzip()==None
 print(dest.stat().st_size)

