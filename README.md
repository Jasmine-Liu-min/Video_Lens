# Video Lens · 视频精读工作台

面向个人使用的 Chrome 视频精读插件。支持 B 站字幕提取、带时间戳的逐字稿、AI 总结与 Highlights、原文高亮、笔记、画面笔记，以及本地 Whisper 语音转写。

## 当前版本

v0.3.2（Windows Chrome，本地转写按需启动）。详细安装、使用与故障排查见 [先看这里.md](先看这里.md)。

- 扩展目录：`video-lens/`（Chrome 加载已解压扩展时选择这个目录）
- 本地 ASR 与原生消息组件：`local-asr/`
- 首次注册：`Setup_Video_Lens_AutoStart.bat`
- 手动启动后备：`Start_Video_Lens_ASR.bat`
- 取消自动启动注册：`Remove_Video_Lens_AutoStart.bat`

## 版本历史

| 标签 | 内容 |
| --- | --- |
| v0.1.0 | 基础精读 |
| v0.2.0 | 播放联动与知识沉淀 |
| v0.3.0 | 语音转写与视觉笔记 |
| v0.3.1 | 本地 Whisper 一键启动 |
| v0.3.2 | 插件按需自动启动 |

历史提交由已有发布 ZIP 快照依次重建，不是原始开发时的提交记录。当前源码保持 v0.3.2 不变，仓库根目录新增 README 与 .gitignore。

## 本地开发

```powershell
git status
git switch -c feat/next-version
# 修改与测试后
git add .
git commit -m "feat: describe change"
```

不要提交 API Key、模型权重、音视频、个人笔记或本地环境。Chrome 扩展设置与本机注册信息不由 Git 管理。若移动已安装插件目录，可能产生新扩展 ID；请先导出笔记，重新加载插件并运行一次注册脚本。旧目录不要直接删除。

测试：在项目根目录运行 `node --test video-lens/tests/*.test.mjs`；本地服务测试可在 `local-asr` 内运行 `python -m unittest test_server`。真实 Windows 原生消息与模型推理仍需实际验证。
