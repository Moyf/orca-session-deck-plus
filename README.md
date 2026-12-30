# Session Deck Plus

简体中文 · [English](README.en.md)

[![Orca 1.4.297+](https://img.shields.io/badge/Orca-1.4.297%2B-8baf40)](https://orca.dev/) [![GitHub release](https://img.shields.io/github/v/release/Moyf/orca-session-deck-plus?color=8baf40)](https://github.com/Moyf/orca-session-deck-plus/releases/latest) [![License: MIT](https://img.shields.io/badge/license-MIT-8baf40)](LICENSE)

![Session Deck Plus：会话状态灯、任务连线及筛选设置](docs/assets/session-deck-plus-cover.png)

在 Orca 右侧栏查看 Chat、Bot 和终端。看灯辨状态，点灯回到对应会话。

- **置顶或临时隐藏**。右键会话或 Bot，或按 Shift+F10。置顶会话始终排在搜索和筛选结果之前。隐藏后，下次活动时自动恢复，也可从底部「已隐藏」手动恢复。「已隐藏」中至少有两条会话时，可点「恢复全部会话」，包括 Bot 会话。
- **快速找会话**：搜索标题，按最近消息或创建时间排序，用状态和时间范围筛选。
- **切到对应窗口**：Orca 1.4.310 起，本机聊天可跳转到主窗口或独立窗口，不移动标签；只有确认选中目标才会标记已读。多窗口聚焦暂不支持远程 Bot 和终端。
- **查看配对电脑上的 Bot**：可按机器名搜索；只想看本机时，在 **Paired computers** 关闭 **Paired Bot chats**。

## 安装

需要 Windows 或 macOS 桌面版 Orca **1.4.297+**。打开 Orca，在终端运行：

```sh
orca plugin install Moyf/orca-session-deck-plus@v0.2.20
```

按 Orca 提示审核权限并启用插件，再打开右侧栏的 **Session Deck Plus**。列表太短？在 **Filters → Time range** 选 **All**。想关掉悬浮提示？在 **Display** 关闭 **Show tooltip**。

Plus 延续经典 Session Deck 界面，仅供手动安装，不上 Orca 插件目录。想从目录安装，请用 [Session Deck Public](https://orca.dev/plugins/moyf/orca-session-deck)。两版独立，建议只启用一个。

## 版本简史

- [v0.2.20](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.20)：时间范围在“6 小时”和“今天”之间新增“18 小时”，从当前时刻向前滚动计算，跨午夜也有效。保留原有选择和默认值。
- [v0.2.19](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.19)：新建的本机 Bot 对话在发送第一条消息前也能显示头像。点击状态灯即可切到对应标签页。
- [v0.2.18](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.18)：状态栏跟随面板语言，工作中、等待中、失败和离线均只显示一种语言。
- [v0.2.17](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.17)：修复 Windows 版 Orca 从 Bun 运行时目录启动插件后，会话列表为空并提示 `local_unavailable` 的问题。
- [v0.2.16](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.16)：支持一次恢复所有已隐藏的会话，包括 Bot 会话。置顶区移除图钉，右键菜单随文案宽度调整。
- [v0.2.15](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.15)：置顶会话可绕过搜索和筛选，临时隐藏的会话在下次活动时自动恢复，也可手动恢复。「仅看未读」移到搜索框右侧。
- [v0.2.14](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.14)：修复 v0.2.13 在 Electron 宿主中误判 `app.asar` 文件类型，导致会话列表为空并提示 `local_unavailable` 的问题。保留对 Bun 宿主的支持。
- [v0.2.13](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.13)：修复 Orca 使用 Bun 运行插件时会话列表可能无法加载的问题，保留对 Electron 的支持。读取会话和跳转时会再次核对权限和当前连接。
- [v0.2.12](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.12)：在「筛选」中勾选「仅看未读」，只显示已确认未读的会话。该选项默认关闭，面板会记住你的选择。
- [v0.2.11](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.11)：「语言」在设置顶部独占一行，位于「显示」上方。
- [v0.2.10](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.10)：面板默认跟随 Orca 语言，也可在设置中切换简体中文和英文。
- [v0.2.9](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.9)：更新设置复选框样式，把布局、排序和筛选排得更紧凑。
- [v0.2.8](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.8)：记住已验证的本机 Bot 派发关系，让过期的任务连线可以恢复。
- [v0.2.7](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.7)：支持本机聊天跨窗口聚焦，并可关闭悬浮提示。
- [v0.2.6](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.6)：恢复本机 Bot 的 Orca 内置吉祥物头像。

[下载与版本](https://github.com/Moyf/orca-session-deck-plus/releases) · [更新日志](CHANGELOG.md) · [数据与权限、排查和开发](docs/guide.md) · [MIT 许可](LICENSE) · [Star History](https://www.star-history.com/#Moyf/orca-session-deck-plus&Date)
