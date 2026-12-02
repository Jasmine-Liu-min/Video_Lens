# Video Lens · 视频精读工作台 v0.1.0

面向 B 站知识类视频的本地 Chrome / Edge 扩展原型，支持已有字幕提取、逐字稿、AI 章节/总结/Highlights、原文时间戳定位、星标收藏、笔记和 Markdown 导出。使用自有 DeepSeek API Key，不包含后端，不依赖 npm 或编译。

## 安装（Windows Chrome）
1. 解压 ZIP 到固定文件夹，确认文件夹内直接有 `manifest.json`。
2. 打开 `chrome://extensions/`，开启「开发者模式」，点击「加载已解压的扩展程序」，选择解压后的 video-lens 文件夹。
3. 登录 B 站并打开普通投稿视频，在播放器上确认有字幕。点击浏览器工具栏的拼图图标，找到 Video Lens（可固定），点击打开侧边栏。读取当前视频。
4. 在侧栏右上角齿轮设置 DeepSeek API Key，默认模型 `deepseek-v4-flash`（可修改）。API Key 申请：https://platform.deepseek.com/ 。
5. 选择学习目标（可选），点击生成。点击时间戳跳转，点击星标收藏；笔记可导出 Markdown。切换视频/分 P 后请点击重新读取。

Edge: 使用 `edge://extensions/`，同样加载已解压的扩展；需要支持 Manifest V3 和 sidePanel API 的版本。

## 体验与功能范围
- 「体验示例」：使用预置数据，无需 API Key、不发生费用；时间戳只是演示。
- 「导入字幕」：B站 JSON / SRT / VTT / TXT；导入内容没有关联视频，不能控制播放。纯文本无时间戳时不能定位。
- 自动读取：仅普通 B站投稿视频和 URL 的分 P，依赖站点接口、当前账号可见权限、字幕可用性。无法读取时不要重复刷新，先确认登录和播放器字幕；也可导入已有合法字幕。
- 未实现：无字幕 ASR、音视频下载、番剧/直播、跨视频知识库、账户同步、自动识别单页切换。18 万字符以上的稿件需分段导入。AI 结果需核对原文，原文 ID 校验不能保证总结正确。

## 隐私与权限
仅访问 B站视频、字幕 CDN 和 DeepSeek API。复用已有登录态，不读取或导出 Cookie 值，不索取密码；未接入任何自建服务器。只有主动点击生成才向 DeepSeek 发送标题、字幕和学习目标，可能产生 API 费用。密钥、生成结果、收藏及笔记保存在扩展本地存储（密钥并非加密保险库，请勿在公共电脑使用）；卸载扩展或清除数据可能丢失本地内容。手动导入的稿件不自动保存整份原文，请及时导出。尊重视频内容版权和平台条款，不用于未授权的转载或批量下载。

## 实现和参考
- `manifest.json`：Chrome MV3 配置
- `background.js`：视频信息、WBI 签名、字幕轨读取
- `core.js`：签名、时间戳、导入解析、AI 输出 ID 校验、导出
- `panel.html` / `panel.css` / `panel.js`：侧栏 UI 和交互
- B站非官方接口文档：https://github.com/bilibili-plugins/bilibili-api-collect
- DeepSeek API：https://api-docs.deepseek.com/
- 本版本为原创 MVP 实现，非 B站或 DeepSeek 官方产品。

## 验证状态
已进行 JS 语法、MD5 对照、导入解析、引用 ID 过滤等离线测试。真实登录态、B站字幕接口及真实 DeepSeek 付费请求需要在使用者浏览器中验证。
