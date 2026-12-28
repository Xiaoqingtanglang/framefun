# 帧趣 2.0 · 表情包工坊

用手机把照片和录屏做成 GIF 或 PNG。素材留在设备上，无需电脑、账号或配对。

[安卓下载安装包](https://github.com/Xiaoqingtanglang/framefun/releases/download/v2.0.0/FrameFun-2.0.0.apk) · [iPhone / 手机网页安装](https://xiaoqingtanglang.github.io/framefun/) · [全部下载](https://github.com/Xiaoqingtanglang/framefun/releases/tag/v2.0.0)

<img src="preview.png" width="300" alt="帧趣手机界面预览">

## 手机上手

- 安卓 8.0 及以上，下载 APK 并安装。模型已内置，应用不申请联网权限。需要可用的现代 Android System WebView。安卓文件选取和保存使用系统文件窗口。
- iPhone 用 Safari 打开安装页，轻点分享、添加到主屏幕，按系统提示作为网页 App 打开。从主屏幕首次启动时保持联网，在使用帮助中确认已缓存。清理缓存后需要重新联网加载。
- 选择高清版或聊天版，再选择 GIF 或 PNG。用系统录屏后从相册或文件中选取素材。自动识别或分段不准时可手动调整。安卓可保存单个文件或整组 ZIP，网页端可使用系统分享或下载。
- [电脑离线版](https://github.com/Xiaoqingtanglang/framefun/releases/download/v2.0.0/FrameFun-2.0.0.html) 保留浏览器录屏。旧 Windows 连接工具仅用于兼容历史版本，手机端无需使用。

## 安卓构建

先按下方步骤生成 app.html。准备 JDK 21、Android SDK Build Tools 35 和 API 35 的 android.jar，设置本地环境变量 FRAME_PASS 并使用自己的签名库。不要提交签名库和密码。

`python android/build.py <build-tools目录> <android.jar路径> <签名库路径> <输出APK路径>`

运行 node logo.cjs 可在 Windows Edge 中用 valley.svg 重新生成图标。mobile-test.cjs 使用模拟桥接接口和外部测试视频，不包含用户素材。此次已完成浏览器触控模拟及 APK 签名校验，未在实体安卓和 iPhone 上验证。

## 开发说明

record.js 处理用户授权的无声屏幕采集、停止、取消、定时和本地导入。使用 fix-webm-duration 补齐浏览器录制的 WebM 时长。运行 node record-test.cjs 可用模拟画面和真实 MediaRecorder 检查录制流程，系统录屏导入测试需项目目录内有 sample.mp4。测试不会采集桌面。

原生浏览器 JavaScript，前端运行 MediaPipe Tasks Vision、gifenc 和 fflate。素材通过浏览器对象地址读取，不传到服务器。手机连接工具只把内置文件发给局域网浏览器。

## 构建

使用 Node.js 22 或 24。在本目录运行 npm ci 和 npm run build。产物 app.html 可直接打开。site 目录是 HTTPS 部署版，包含一个静态页面、清单、图标和离线缓存脚本。升级部署时递增 site/sw.js 的缓存版本。

Windows 若已安装 .NET Framework 4.x，可在 PowerShell 中运行 .\win-build.ps1 构建 Link.exe。脚本同时重新生成图标、检查嵌入文件及未授权路径的 404 响应。Link.exe --selftest 只在回环地址测试，不打开局域网服务。正常运行会绑定用户选择的私有网卡地址和回环地址，最多 10 分钟。只有随机路径上的应用和回环地址上的连接页可读，不接受文件上传。

## 功能分工

- index.html 和 style.css 提供三个步骤的响应式页面。
- main.js 管理素材、时间轴、取景框、候选片段与取消操作。
- detect.js 从应用内置字节初始化 MediaPipe，在浏览器中检测 person 类别。模型文件为 person.tflite。
- media.js 按取景区域的低分辨率帧差和局部峰值推荐边界，按清晰度和变化量选代表帧。跟随模式用邻近的人物框平滑移动取景中心。此算法不做跨镜头身份识别。
- save.js 使用目录句柄、系统分享、下载与 ZIP 处理结果。
- build.cjs 将脚本、模型、WASM 与许可文本打包。浏览器运行时不需 npm。
- Link.cs 和 Icons.cs 为 Windows 连接工具与图标生成器。

## 回归检查

可在 Windows Edge 环境中将两张本地测试图片命名为 s50.jpg、z0.jpg 放在项目上一级目录，将约 14 秒的 H.264 测试视频放在项目根目录并命名为 sample.mp4，运行 npm test。测试服务器只监听 127.0.0.1。它验证离线重载、移动触屏布局、批量图片输出和自动分段 GIF。目录选择对话框由测试桩替换，实际写入使用临时浏览器私有目录。样本和用户素材没有随源码分发。

## 第三方文件

- @mediapipe/tasks-vision 0.10.22-rc.20250304，Apache 2.0。模型来自 https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite
- Google 模型说明 https://developers.google.com/edge/mediapipe/solutions/vision/object_detector
- gifenc、fflate、qrcode-generator 的许可见 notices 目录。应用使用了原始库，构建时合并压缩了脚本。
- 浏览器能力参考 https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker 和 https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share

