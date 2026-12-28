# 帧趣 · 表情包工坊

从一段录屏、视频或照片中制作 GIF 动图和 PNG 表情。人物检测、取景和导出都在本机完成，素材无需上传。

## 下载 1.1

| 文件 | 用法 |
| --- | --- |
| [电脑离线版](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.1.0/FrameFun.html) | 下载后用 Edge 或 Chrome 打开，无须安装 |
| [手机连接工具](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.1.0/FrameFun-Link.exe) | 在 Windows 上运行，手机连接同一个可信 Wi-Fi 后扫码打开。工具未经数字签名 |
| [使用指南](指南.txt) | 查看录屏、导入、调整和保存步骤 |
| [网页版部署包](https://github.com/Xiaoqingtanglang/framefun/releases/download/v1.1.0/FrameFun-Web.zip) | 解压后放在 HTTPS 静态站点，支持添加到主屏幕 |

## 第一次使用

1. 选聊天版（240 × 240）或高清版（400 × 400），再选 GIF 或 PNG。
2. 导入视频或照片。也可以点「录屏制作」，选择窗口，录完点「停止并导入」。浏览器不支持直接录屏时，按提示使用系统录屏。
3. 检查人物取景框。视频默认选开头最多三秒，可以调整时间或点「自动拆分动作」提取多个候选片段。
4. 预览后选择文件夹保存，或使用下载、系统分享。具体选项取决于浏览器。

自动拆分依赖画面变化，可能漏掉动作或选中静止画面。游戏角色、遮挡和多人场景建议手动核对。手机连接工具仅提供应用文件，页面加载后可以关闭电脑连接窗口。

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

