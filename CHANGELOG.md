# 更新日志

## 0.2.20

### 新增

- 时间范围在“6 小时”和“今天”之间新增“18 小时”，从当前时刻向前滚动计算，跨午夜也有效。保留原有选择和默认值。

### Added

- The new 18 hours option between 6 hours and Today uses a rolling window across midnight. Saved choices and defaults are unchanged.

## 0.2.19

### 修复

- 新建的本机 Bot 对话在发送第一条消息前也能显示头像。点击状态灯即可切到对应标签页。如果无法确认标签页或对话归属，插件会停止跳转。权限不变。

### Fixed

- New local Bot chats show their avatars even before the first message. Click the status light to switch to the matching tab. Navigation stops if the tab or chat ownership cannot be verified. Permissions are unchanged.

## 0.2.18

### 修复

- 状态栏跟随面板的语言设置，工作中、等待中、失败、离线和悬浮提示不再同时显示中英文。关闭侧栏后继续使用上次同步的语言。

### Fixed

- Session counts, offline status and tooltips follow the panel language and retain it while the sidebar is closed.

## 0.2.17

### 修复

- 修复 Windows 版 Orca 从 Bun 运行时目录启动插件时，会话列表为空并提示 `local_unavailable` 的问题。支持随应用安装和按版本下载的运行时，保留旧版启动方式。
- 新启动方式会核对 Windows 安装登记、父进程映像路径和本机运行时所有者。按版本下载的运行时还须与安装版本一致。

### English

- Fixed empty session lists and `local_unavailable` when Orca starts Windows Bun workers in the runtime directory. Both bundled and downloaded runtimes are supported. Older launch layouts still work.
- The new layout checks the Windows installation record, parent executable and local runtime owner. Downloaded runtimes must also match the installed version.

## 0.2.16

### 新功能

- 「已隐藏」中有至少两条会话时，可点「恢复全部会话」。普通会话、Bot 主聊天、副聊天和已启用的配对 Bot 会话都能一起恢复，仍可逐条恢复。
- 搜索和「仅看未读」不会缩小恢复范围。恢复后保留置顶、筛选和已读状态，关闭的数据源不受影响。
- 置顶区移除图钉及占位，右键菜单宽度随中英文文案调整。

### English

- Choose **Unhide all sessions** when the hidden list has two or more entries. It includes regular sessions, Bot home and side chats, and chats from enabled paired Bots. You can still restore a single session.
- Search and Unread only do not limit which listed sessions are restored. Pins, filters, read state and disabled sources stay unchanged.
- Pinned lights no longer reserve space for a pin icon. Context menus fit their English or Chinese labels.

## 0.2.15

### 新功能

- 右键会话或 Bot，或按 Shift+F10 置顶。置顶项始终排在搜索和筛选结果之前，取消置顶后立即重新应用筛选。
- 「隐藏至下次活动」优先于置顶。有新消息或新的智能体活动时自动恢复，也可从底部「已隐藏」手动恢复。恢复后保留置顶。
- 「仅看未读」移到搜索框右侧。连线不再跨越置顶区，悬停时仍会高亮关联会话。

### English

- Right-click a session or Bot, or press Shift+F10, to pin it above results even when it does not match search or filters. Unpinning reapplies filters immediately.
- Hide until next activity takes precedence over pins. New messages or agent activity restore hidden sessions automatically. Restore them manually from Hidden sessions in the footer at any time. Pins are preserved.
- Unread only now sits beside search. Connections highlight related sessions without drawing lines across the pinned section.

## 0.2.14

### 修复

- 修复 v0.2.13 在 Electron 宿主中误判 `app.asar` 文件类型，导致会话列表为空并提示 `local_unavailable` 的问题。保留对 Bun 宿主的支持。

## 0.2.13

### 修复

- 修复 Orca 使用 Bun 运行插件时会话列表可能无法加载的问题，保留对 Electron 的支持。读取会话和跳转时会再次核对权限和当前连接。

## 0.2.12

### 新增

- 在「筛选」中勾选「仅看未读」，只显示已确认未读的会话。该选项默认关闭，面板会记住你的选择。

### 改进

- 「隐藏不活跃的执行者工作区」更名为「隐藏不活跃的工作者」，筛选行为不变。

## 0.2.11

### 改进

- 「语言」移到设置顶部，在「显示」上方独占一行，方便在窄面板中切换语言。

## 0.2.10

### 新增

- 面板默认跟随 Orca 的界面语言，中文环境使用简体中文，其他语言回退到英文。可在「设置 → 显示 → 语言」中手动切换，立即生效。
- 会话筛选、悬浮提示、加载与错误信息、无障碍标签均支持中英切换。Orca 中的插件命令、设置和状态栏使用双语文案。

## 0.2.9

### 改进

- 优化设置复选框的勾选样式和点击区域，随 Orca 主题配色，保留键盘操作和系统高对比度支持。
- 布局与排序、状态与时间范围各自同排，侧栏较窄时自动分行。配对电脑设置移到筛选下方，两项复选框使用更短的标签。

## 0.2.8

### 新增

- 记住经验证的本机 Bot 父子派发关系，在实时关系过期后可恢复连线；仅存储稳定会话与工作区身份，身份冲突时不推断。
- 声明插件专属存储权限，并说明其存储范围。

## 0.2.7

### 新增

- Display 新增默认开启且持久化的会话提示开关；提示显示状态图标，仅明确未读时标记 Unread。

### 修复

- Orca 1.4.310 起，点击本机聊天时可以按工作区或标签组归属聚焦独立窗口，也可以从独立窗口切回主窗口。
- 独立标签窗口使用自己的活动标签确认跳转；不移动标签，无法确认归属或跳转时不标记已读。

## 0.2.6

### 修复

- 修复本机 Bot 使用 Orca 内置吉祥物时只显示状态圆点的问题。上传头像和状态环保持不变。
- 从本机 Orca 安装资源读取基础图案，不联网、不新增权限；暂不叠加自定义颜色或服饰。

## 0.2.5

### 修复

- 修复部分桌面 Orca 缺少窗口查询接口时，本机无配对环境下的精确跳转确认。
- 保留身份、权限与精确读回检查；有配对环境或身份不明确时仍不猜测目标。
- 增加不包含会话名称、身份、正文或凭据的跳转阶段诊断。
