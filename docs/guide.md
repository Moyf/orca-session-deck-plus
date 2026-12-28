# Session Deck Plus 使用与开发指南

[返回简体中文首页](../README.md) · [English README](../README.en.md)

## 置顶和临时隐藏

右键单击会话或 Bot，或聚焦后按 Shift+F10。选择「置顶」后，该会话按置顶顺序排在顶部，忽略搜索、仅看未读、状态、时间范围和其他显示筛选。「取消置顶」会立即重新应用筛选。关闭配对来源或失去读取权限后，对应会话不会继续显示。

「隐藏至下次活动」也能隐藏置顶会话。点底部「已隐藏」可逐个恢复，包括搜索无结果时。「已隐藏」中有至少两条会话时，选择「恢复全部会话」可一次恢复列表中的所有会话，包括 Bot 主聊天、副聊天和已启用的配对 Bot 会话。搜索和仅看未读不影响恢复范围。恢复后保留原有置顶状态和筛选条件。列表只列出当前来源仍提供的对象。面板本地保存身份、顺序和隐藏时的时间戳，不保存消息正文。

面板收到后台更新时，用该会话的新消息时间或新的工作、等待、完成、错误状态开始时间判断活动。配对机器使用其自身的状态时间。没有可靠时间戳时，可手动恢复。刷新、已读变化、改名、更换头像和暂时离线不会解除隐藏。

## Plus 的工作方式

- 黄色表示执行中，橙色表示等待，绿色表示完成，红色表示失败。未读完成会话的绿灯按原样呼吸；已读灯和名称变暗，未知状态不冒充已读。当前会话用下划线或灯上方的标记定位。
- 灰灯表示 Orca 尚未提供可确认的活动状态，不等于聊天已关闭。悬停可区分打开标签、恢复聊天及缺少唯一目标。点击时显示进度；若未确认，面板会刷新列表，请核对目标后再点。不会自动重试跳转。
- 点灯直达对应的本地普通 Chat、Bot Chat 或终端，不只打开工作区。只有确认选中了那条会话，且没有更新的回复，才会确认此前显示的那轮原生已读。取消、失联或目标不明时不改原生已读。
- 保留原版 Bot 灯和任务连线、原生自定义标题、按最后消息或创建时间排序、搜索，以及原来的布局、名称和连线开关。没有后来 Public 的 Bot 展开列表或 Review 筛选。
- **Display → Show tooltip** 默认开启并记住选择。关闭后只隐藏会话悬浮提示，不影响无障碍名称或点击；提示仅在明确未读时显示 `📩 Unread`，读状态未知不作推断。

设置按 **Display**、**Paired computers** 和 **Filters** 分组。**Time range** 默认 1 小时，对每条 Bot 聊天、普通聊天和 worker 分别判断。优先用该会话最后一条可见用户或助手消息的时间；没有消息时间时用已知状态的开始时间，再退到创建时间。未知状态不使用状态时间。当前打开、未读、同一 Bot 的其他聊天或关联任务都不会让旧会话续期。面板可见时每 15 秒重新筛选，返回面板也会更新。

限时范围不显示缺少可信时间的会话，选 **All** 可找回。**Working、Waiting、Needs You** 不受时间限制；**Hidden** 只保留这些例外。**State**、搜索、隐藏已暂停 Bot 与非活动 worker 仍各自生效。**Hide inactive bots** 额外按已验证的 Bot 和关联任务判断整组是否不活跃，不能绕过逐条时间筛选。

齿轮设置里的 **Paired computers** 默认开启 **Paired Bot chats**。关闭后只显示本机会话，停止远端查询与重试。**Offline alerts** 默认关闭，只控制提示，不影响自动重连。

在 Orca 1.4.310 及以上版本，点击本机聊天时会按工作区或标签组归属聚焦对应的已打开窗口。独立标签窗口使用自己的选择状态，不移动标签；若归属发生变化或无法确认，不会把这次跳转标记为成功。这一功能不包含跨窗口的远程 Bot 或终端跳转。

从配对 Bot 切回本机时，Plus 会核对本机 Orca 前台窗口、工作区和配对身份，即使布局缓存为空也能切回。多个窗口无法唯一确认时会停止跳转。宿主缺少窗口查询接口时，只有配对环境列表可读且为空、本机工作区唯一且权限有效，才使用本机焦点上下文确认；有配对环境或身份不明确时仍安全停止。

Orca 1.4.310 打开配对 Bot 工作区后，可能仍显示之前的标签。多标签时，面板会提示在 Orca 侧栏核对目标聊天，不用缓存推断当前选中项。

## 兼容性与故障排查

- Windows 版 Orca 从 Bun 运行时目录启动插件时，Plus 会通过系统接口核对 Orca 安装登记中的程序路径、版本及实际父进程，并核对本机连接所属进程。若手动移动过安装目录、使用未登记的便携版或升级未完成，可能出现 `local_unavailable`。请用安装程序修复登记或完成升级后重试。
- 本机运行时不可用时，确认桌面 Orca 已启动，再重新打开插件或刷新；权限不足时，按 Orca 提示检查插件授予的权限。窗口或会话身份无法确认时，先在 Orca 里核对目标，再重试，不需要把标签移回主窗口。
- 版本安装命令见[首页](../README.md)。本地开发可执行 `orca plugin dev load . --json`；仅批准自己核对过的内容，勿复用其他来源的确认指纹。
- Plus 不发布到 Orca 插件目录，不应添加用于目录发现的 `orca-plugin` topic。

## 数据和权限

Plus 的本机连接只访问当前运行的 Orca。安装时 Orca 仍负责插件权限确认；增强连接使用 Orca 提供的当前 profile 和其本机身份凭证，只访问固定的 Windows 本地命名管道或 macOS Unix socket。macOS 会核对 socket 及其目录属于当前用户且权限私有；超长 profile 路径沿用 Orca 的短 socket 目录。凭证不发给面板、不写入日志、不出本机。它读取会话身份、标题、状态、确认标记、派发关系和时间戳；为确认恢复目标和 Needs You 状态，可只读核对本机 Orca 记录的对应元数据，不发消息，也没有遥测。只有点灯才可能触发聚焦及原生已读写入，并需要 `workspace:write`。

为在 Orca 不再显示已完成的派发关系后恢复 Bot 连线，Plus 申请 `storage:own`，在插件专属存储中只保存已验证的本机父子会话 ID 和各自工作区 ID；不保存聊天、任务正文、标题或头像。恢复前会重新核对本机 profile 中的会话位置和派发记录，身份不明确时不连线；实时关系优先。此存储随 Orca 的插件存储管理，不向其他机器主动发送。

Plus 在后台通过 Orca 自带的配对客户端查询已配对电脑上的 Bot 会话。工作区结果可能包含消息摘要，面板只接收会话元数据和头像。可按机器名搜索，点击后在本机核对对应电脑、工作区和活动聊天标签。离线电脑单独重试。上传头像按 Bot 和版本核对，内置吉祥物使用本机资源。此功能依赖 Orca 的内部桌面接口。

Plus 默认使用完整本机模式。不满足 Orca 权限、运行时不可用或本机身份无法确认时，会明确说明问题，不把只有公开接口的会话列表当成完整结果。本机 OpenCode / OpenCode 2 的已识别会话，如果关闭了标签，Plus 会用 Orca 自己的恢复入口重开同一条会话。只有已识别的会话才可恢复；不扫描历史，也不新建空聊天。本机恢复入口不会强行打开远程、WSL、已删除或目标不明确的会话。Public 不打包这条本机连接。

正常安装 Plus 后，已验证的本机 Bot 会自动显示已在 Orca 设置的上传头像或内置吉祥物，不需要复制文件或运行开发脚本。吉祥物按稳定 ID 从本机 Orca 安装资源读取，不联网或随插件分发；当前只显示基础图案，不叠加自定义颜色或服饰。资源缺失、安装布局变化或身份无法验证时仍显示原来的状态圆点，已有开发目录手动同步的头像仍可作为后备。

## 开发

切换时刷新列表不再中断同一 Bot 的头像读取。只有身份和读取权限仍可确认时，临时读取失败才会保留原头像并自动重试最多两次；离线或身份失效时清除自动头像。

跨工作区跳转使用桌面焦点上下文确认选择，按工作区身份和聊天 ID 定位，不依赖标题或各主机的活动标记。文件夹通过 Orca 的 `workspace.open` 打开。需要回退时，可安装 `orca plugin install Moyf/orca-session-deck-plus@v0.2.3` 指定旧版本。

`shared-core.lock.json` 固定公开仓库的公共消息和 Host API 基础实现。`shared-settings.lock.json` 可独立更新，只继承 Public 的纯设置与时间规则，不覆盖 Plus 的导航、头像、状态读取或侧栏实现。`classic-panel.lock.json` 固定 0.1.3 表现层及后期 Plus 补丁。审核后按需更新对应锁，再重新生成：

```shell
node scripts/shared-core.mjs sync ../orca-session-deck <40位公共核心提交SHA>
node scripts/shared-settings.mjs sync ../orca-session-deck <40位公开设置提交SHA>
node scripts/panel.mjs --sync ../orca-session-deck
node scripts/plus-worker.mjs
node scripts/shared-core.mjs verify
node scripts/shared-settings.mjs verify
node scripts/panel.mjs --verify-source ../orca-session-deck
node scripts/plus-worker.mjs --check
node scripts/automatic-avatar-smoke.cjs
node --test tests/*.test.cjs scripts/bot-title-metadata.test.mjs
orca plugin test .
```

`node scripts/classic-panel-smoke.cjs` 使用 Playwright/Chromium 与 esbuild，通过合成数据核对 v0.1.3 的实际界面行为；不访问真实会话。发行包含代码，不在运行时下载代码。MIT 许可证随源码提供。

## 面板语言 / Panel language

在设置 → 语言中选择跟随 Orca、简体中文或 English。手动选择立即生效，并在面板存储可用时保留。跟随模式使用 Orca 的面板语言，中文以外的语言回退到英文。若主程序切换语言后仍显示原语言，请重新打开面板。状态栏跟随面板语言。面板关闭时沿用上次同步的语言，首次同步前使用英文。

Settings → Language follows Orca by default. Chinese locales use Simplified Chinese, with English as the fallback. Overrides apply immediately and persist when frame storage is available. Reopen the panel if Orca has not delivered its new locale yet. The status bar keeps the last language received from the panel and defaults to English before the first sync.
