# Session Deck Plus

**Session Deck 的完整版，供自行安装，不提交 Orca 插件目录。** Plus 恢复 [Session Deck v0.1.3](https://github.com/Moyf/orca-session-deck/tree/v0.1.3) 的界面和工作流。需要从 Orca 目录安装，请使用 [Session Deck Public](https://orca.dev/plugins/moyf/orca-session-deck)。两版各自发布，插件 ID 独立；建议只启用一个，避免重复显示状态栏和侧栏。请勿给 Plus 仓库添加目录发现用的 `orca-plugin` topic。

## v0.1.3 的工作方式

- 黄色表示执行中，橙色表示等待，绿色表示完成，红色表示失败。未读完成会话的绿灯按原样呼吸；已读灯和名称变暗，未知状态不冒充已读。当前会话用下划线或灯上方的标记定位。
- 点灯直达对应的本地普通 Chat、Bot Chat 或终端，不只打开工作区。只有确认选中了那条会话，且没有更新的回复，才会确认此前显示的那轮原生已读。取消、失联或目标不明时不改原生已读。
- 保留原版 Bot 灯和任务连线、原生自定义标题、按最后消息或创建时间排序、搜索、单独筛掉休眠 Bot／暂停 Bot／休眠 worker，以及原来的布局、名称和连线开关。没有后来 Public 的 Bot 展开列表或 Review 筛选。

## 自行安装

完整模式面向 **Windows 桌面 Orca 1.4.297 或更高**。在 [Plus Releases](https://github.com/Moyf/orca-session-deck-plus/releases) 选择明确的版本，按 Orca 提示审核权限，启用后打开右侧 **Session Deck Plus**。预览源码可以单独克隆，在该目录执行 `orca plugin dev load . --json`；请不要复用他人的确认指纹。正式发布后也可以用 `orca plugin install Moyf/orca-session-deck-plus@<版本标签>` 安装对应 release。

## 数据和权限

Plus 的完整模式只连接当前运行的本机 Orca。安装时 Orca 仍负责插件权限确认；增强连接使用 Orca 提供的当前 profile 和其本机身份凭证，只访问固定的 Windows 本地命名管道。凭证不发给面板、不写入日志、不出本机。它读取会话身份、标题、状态、确认标记、派发关系和时间戳；不读对话正文，不发消息，不连接配对主机，也没有遥测。只有点灯才可能触发聚焦及原生已读写入，并需要 `workspace:write`。

可在 Orca 的 Plus 插件设置关闭 **Full local Session Deck (Plus)**，退回公开接口。运行时协议变动或本机身份无法核对时也会退回公开数据；这种情况下有些灯、标题、原生未读和跳转会缺失，不猜测。没有可用路由的远程、WSL 或关闭会话不强行恢复。Public 不打包这条本机连接。

和 v0.1.3 一样，普通安装默认只显示状态圆点；想在开发目录加载本机 Bot 头像，可在 Windows 的 Plus 源码目录运行 `./scripts/sync-bots.ps1`（PowerShell 7、Node 22.13+）。它手动复制匹配到的头像和布局到不入库的文件，不会作为插件的后台程序自动运行。

## 开发

`shared-core.lock.json` 固定公开仓库的公共消息和 Host API 基础实现。`classic-panel.lock.json` 单独锁定 v0.1.3 的表现层，只在 Plus 使用。经审核后更新公共锁，重新生成 Plus worker 和原版 UI：

```shell
node scripts/shared-core.mjs sync ../orca-session-deck <40位公共提交SHA>
node scripts/panel.mjs --sync ../orca-session-deck
node scripts/plus-worker.mjs
node scripts/shared-core.mjs verify
node scripts/panel.mjs --verify-source ../orca-session-deck
node scripts/plus-worker.mjs --check
node --test tests/*.test.cjs scripts/bot-title-metadata.test.mjs
orca plugin test .
```

`node scripts/classic-panel-smoke.cjs` 使用 Playwright/Chromium 与 esbuild，通过合成数据核对 v0.1.3 的实际界面行为；不访问真实会话。发行包含代码，不在运行时下载代码。MIT 许可证随源码提供。
