# FrameFun 1.0 · 免费制作表情包，源码公开，禁止商用

**手机和电脑均可使用。** 用照片、视频或录屏制作 **GIF 动图和 PNG 静图**。FrameFun 能自动识别人物、跟随移动、按动作拆分视频。你可以调整取景框、挑选片段、加上文字，再单张保存或打包下载。素材在自己的设备上处理，无需注册。

[电脑离线版](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.0.1/FrameFun-1.0.1.html) · [安卓安装包](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.0.1/FrameFun-1.0.1.apk) · [iPhone 和浏览器在线使用](https://xiaoqingtanglang.github.io/framefun/) · [全部下载](https://github.com/Xiaoqingtanglang/framefun/releases/tag/v1.0.1)

## 使用许可与免责声明

**非商业用途免费，源码公开，禁止商用。** 可以学习、修改和免费分享，分发时请保留版权和许可声明，修改版请标明改动。未经书面授权，不得转售、收费代制、用于商业推广或集成到商业产品中。

请确保有权处理和分享素材，导出前检查结果并备份原文件。软件按现状提供，在法律允许的范围内，作者不承担因使用或无法使用软件造成的损失。依法不得免除的责任除外。第三方组件和素材保留各自的许可。

[查看完整非商业许可](LICENSE) · [使用指南](Guide.txt)

## 30 秒看懂怎么做表情包

这段演示用一段 14 秒的游戏录屏做出了 4 张 GIF。点击封面下载宣传片，看看如何选取人物、拆分动作和保存整组表情。

[<img src="docs/cover-3x4.jpg" width="300" alt="FrameFun 1.0 宣传片，自己做表情包，手机电脑都能用">](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.0.1/FrameFun-1.0.1-demo.mp4)

[下载宣传片 MP4](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.0.1/FrameFun-1.0.1-demo.mp4) · [竖屏封面 9:16](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.0.1/FrameFun-cover-9x16.jpg) · [图文封面 3:4](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.0.1/FrameFun-cover-3x4.jpg)

## 选一个设备开始

| 设备 | 怎么打开 | 怎么导入素材 |
| --- | --- | --- |
| 电脑 | 下载离线版 HTML，用浏览器打开 | 拖入照片或视频，也可以授权浏览器录屏，停止后自动导入 |
| 安卓手机 | Android 8.0 及以上安装 APK，建议使用新版系统 WebView | 从相册或文件中选择素材，也可用系统录屏后导入 |
| iPhone | 用 Safari 打开网页版，轻点「分享」→「添加到主屏幕」 | 从相册选择照片、视频或系统录屏 |

安卓应用内置识别模型，无需联网。iPhone 首次从主屏幕启动时请保持联网，在「使用帮助」里确认缓存完成。清理缓存后需重新联网加载。手机和电脑都能独立使用。

## 做一套自己的表情包

1. **选画质和格式**。聊天版文件更小，高清版保留更多细节。动图选 GIF，静图选 PNG。
2. **框好主角**。导入素材，检查自动取景。识别不准时，拖动取景框手动调整。
3. **选动作、加文字**。视频可以点「自动拆分动作」，逐段调整起止时间，删掉不想要的片段。照片也可以加动效。
4. **生成并保存**。预览后单张保存，或将整组打包为 ZIP。可用的保存位置和分享方式取决于设备与浏览器。

<details>
<summary>查看手机界面</summary>

<img src="preview.png" width="300" alt="FrameFun 手机界面预览">

</details>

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

