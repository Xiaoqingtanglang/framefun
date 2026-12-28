$ErrorActionPreference="Stop"
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $compiler /nologo /optimize+ /r:System.Drawing.dll /out:Icons.exe Icons.cs
if ($LASTEXITCODE -ne 0) {throw "icons"}
& .\Icons.exe
& $compiler /nologo /codepage:65001 /optimize+ /resource:app.html,app /resource:node_modules\qrcode-generator\qrcode.js,qr /out:Link.exe Link.cs
if ($LASTEXITCODE -ne 0) {throw "launcher"}
& .\Link.exe --selftest
if ($LASTEXITCODE -ne 0) {throw "self-test"}
