# Session Deck Plus

Orca 的手动安装版会话面板。想走插件目录，请使用 [Session Deck](https://github.com/Moyf/orca-session-deck)。两个版本有不同的插件 ID、版本号和 Release，可以独立安装、维护和发布；一般只需启用其中一个，避免看到两份侧栏和状态栏。目录版可从 [Orca 官方目录页面](https://orca.dev/plugins/moyf/orca-session-deck)安装。

### 这个版本多了什么？

- **Bot 会话直达（目前限 Windows 官方桌面版）**：当 Orca 列出的会话与当前本机配置里的 Bot、工作区、提供商及聊天身份唯一吻合时，点击该行会请求 Orca 自带的 CLI 打开并聚焦该聊天。支持可验证的 `/clear` 后继会话。普通聊天仍只打开工作区；终端走 Host API 精确聚焦。
- **本机自定义会话名**：匹配成功后显示你在 Orca 里手动起的名字，不从聊天正文推测标题。
- **与目录版共享的绿灯**：面板运行时观察到会话成功结束后，显示「待我查看」呼吸灯。这是插件自己的提醒，不是 Orca 的未读状态，重启后不回填。CLI 回报「已接受目标聊天的聚焦请求」不等于界面已切换，不会把绿灯提前熄灭；可在面板中手动确认。关闭动画偏好下使用静态提示。
- **不会抢焦点**：刷新只读取，导航只响应点击。不猜测同名聊天，不会在失败后再打开别的工作区。无可靠映射、平台不支持或本地架构变更时，回到普通面板能力。

### 安装与使用

需要 Orca **1.4.297 或更高**。此独立项目不提交到目录，也不要给仓库添加用于目录发现的 `orca-plugin` topic。检查版本与可读源码后，在自己的本机终端执行：

```shell
orca plugin install Moyf/orca-session-deck-plus@v0.1.0
```

按自己机器上 Orca 显示的权限和确认步骤完成安装，启用后打开右侧 **Session Deck Plus**。切勿复用他人的确认指纹。要关闭扩展读取，进入 Orca 的该插件设置，关闭 **Local session enhancements (Plus)**，然后点面板的刷新按钮。不想使用本机接口时，推荐直接装目录版。

### 范围、数据与兼容

Plus 使用与目录版相同的 Host API 获取行、状态和工作区。开启增强时，它只使用当前 Orca 提供的本机配置路径，按公开行的提供商会话 ID 对本地 `agent-session-domain.db` 作只读索引查询；只取相关身份、用户命名和 `/clear` 关系。只在物理路径位于该配置的 Bot 根目录且通过验证的情况下，才从对应的 `bot.json` 提取 Bot ID。不会遍历聊天内容、读取运行时连接凭据或调用私有 RPC。关闭增强后仍保留基础版的时间戳读取例外。两版均无遥测。

精准 Bot 请求仅使用运行中的 Windows Orca 安装目录内的原生 CLI（`resources/bin/orca.exe`），明确指定本机环境及当前配置。不通过 shell 或 PATH 查找，不向配对设备发请求。远程、WSL、终端代理、显式关闭的聊天以及模糊/过期的身份均不强行恢复。系统无可用 SQLite 或架构不兼容时，继续保留基础面板。首次安装请在非关键会话上核对实际定位；自动测试覆盖真实面板和模拟 Host/CLI 以及临时数据库，不等于已逐台验证 Windows 原生切页。

### 一处改动，两版共享

公共 UI、事件/提醒和普通导航的唯一源头是目录仓库的 `shared-core.json`。Plus 自己只维护 `src/plus/`、薄入口、发行清单和集成测试。发布包含源码的固定快照，运行时不下载代码。

先在目录仓库提交公共改动，审核并选定完整 SHA，再在 Plus 仓库运行：

```shell
node scripts/shared-core.mjs sync ../orca-session-deck <40位提交SHA>
node scripts/panel.mjs
node scripts/shared-core.mjs verify
node scripts/panel.mjs --check
node --test tests/plus.test.cjs
orca plugin test .
```

提交更新后的源码与 `shared-core.lock.json`。CI 从锁定的上游 Git 提交重建并检测差异，不把 Plus 代码带回目录版。MIT 许可证随源码提供。
