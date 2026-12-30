const chinese = new Map(Object.entries({
  ": offline or unavailable. Retrying automatically.": "：离线或不可用，正在自动重试。",
  " Orca timed out; refresh to check the current state.": "Orca 响应超时，请刷新查看当前状态。",
  " The Orca worker is unavailable": "Orca 后台服务不可用",
  "Pin": "置顶",
  "Unpin": "取消置顶",
  "Pinned": "已置顶",
  "Pinned sessions": "置顶会话",
  "Hide until next activity": "隐藏至下次活动",
  "Hidden sessions": "已隐藏",
  "Unhide all sessions": "恢复全部会话",
  "Restore": "恢复",
  "Settings": "设置",
  "Refresh sessions": "刷新会话",
  "Session filters": "会话筛选",
  "Session Deck Plus settings": "Session Deck Plus 设置",
  "Display": "显示",
  "Language": "语言",
  "Follow Orca": "跟随 Orca",
  "Layout": "布局",
  "Flow": "流式",
  "Equal columns": "等宽列",
  "Sort by": "排序",
  "Sessions without a timestamp appear last in time-based sorts.": "按时间排序时，无时间戳的会话排在最后。",
  "Default": "默认",
  "Last message": "最后消息",
  "Creation time": "创建时间",
  "Name A–Z": "名称 A–Z",
  "Show names": "显示名称",
  "Show connections": "显示连线",
  "Show tooltip": "显示悬浮提示",
  "Filters": "筛选",
  "State": "状态",
  "All": "全部",
  "Working": "工作中",
  "Waiting": "等待中",
  "Done": "已完成",
  "Error": "出错",
  "Failed": "失败",
  "Idle": "空闲",
  "Offline": "离线",
  "Unknown": "未知",
  "Time range": "时间范围",
  "Per session: last message, then status or creation time. No time? Choose All. Working, Waiting and Needs You bypass time limits.": "依次采用最后消息、状态或创建时间。缺少时间时请选择「全部」。工作中、等待中和需要处理的会话不受时间限制。",
  "Hidden": "隐藏",
  "30 minutes": "30 分钟",
  "1 hour": "1 小时",
  "3 hours": "3 小时",
  "6 hours": "6 小时",
  "18 hours": "18 小时",
  "Today": "今天",
  "3 days": "3 天",
  "Uses Time range; All or Hidden disables time-based hiding": "按时间范围隐藏，选择「全部」或「隐藏」时停用此规则",
  "Hide inactive bots": "隐藏不活跃的 Bot",
  "Hide paused bots": "隐藏已暂停的 Bot",
  "Unread only": "仅看未读",
  "Hide inactive workers": "隐藏不活跃的工作者",
  "Paired computers": "已配对的电脑",
  "Show Bot chats from paired computers": "显示已配对电脑上的 Bot 对话",
  "Paired Bot chats": "配对电脑的 Bot 对话",
  "Show alerts for offline paired computers": "配对电脑离线时显示提醒",
  "Offline alerts": "离线提醒",
  "Find sessions": "查找会话",
  "Bot sessions": "Bot 会话",
  "Bot session lights": "Bot 会话指示灯",
  "Session lights": "会话指示灯",
  "Loading sessions…": "正在加载会话…",
  "Inventory summary": "会话概览",
  "Details": "详情",
  "Inventory notes": "会话列表说明",
  "Needs you": "需要处理",
  "Unread": "未读",
  "Read": "已读",
  "Unread unknown": "已读状态未知",
  "Opening session…": "正在打开会话…",
  "Session is offline": "会话已离线",
  "Click to focus this terminal": "点击聚焦此终端",
  "Exact terminal focus unavailable": "无法定位到此终端",
  "Click to request Bot chat focus": "点击请求聚焦 Bot 对话",
  "Click to reopen this chat": "点击重新打开此对话",
  "Click to open the workspace; select the chat in Orca": "点击打开工作区，然后在 Orca 中选择对话",
  "No confirmed activity · Click to activate this tab": "尚未确认活动 · 点击激活此标签页",
  "Click to activate this tab": "点击激活此标签页",
  "No unique tab or verified saved chat · Click to recheck": "无法确定唯一标签页或已保存的对话 · 点击重新检查",
  "No sessions match these filters.": "没有符合筛选条件的会话。",
  "Inventory": "会话列表",
  "Known for all sessions": "所有会话的已读状态均已知",
  "Connections": "连线",
  "Scope": "范围",
  "Local sessions and paired Bot chats. Saved history excluded.": "本机会话和配对电脑的 Bot 对话，不含历史记录。",
  "Refreshing…": "正在刷新…",
  "Refreshed": "已刷新",
  "Refresh failed": "刷新失败",
  "Navigation was not confirmed.": "未确认跳转。",
  "Could not load the session list.": "无法加载会话列表。",
  "Paired computers unavailable.": "配对电脑不可用。",
  "Orca workspace listing was truncated; session counts are partial.": "Orca 工作区列表被截断，会话统计不完整。",
  "Session Deck Plus needs Orca permission to read workspaces and agent sessions.": "请在 Orca 中允许 Session Deck Plus 读取工作区和智能体会话。",
  "Remote Bot unavailable or selection unconfirmed. Refresh and retry.": "远程 Bot 不可用或未确认选中，请刷新后重试。",
  "Workspace navigation is not permitted or was cancelled.": "工作区跳转未获授权或已取消。",
  "Full local session data is unavailable; no request sent.": "无法获取完整的本机会话数据，未发送请求。",
  "Navigation is already pending; no duplicate request sent.": "正在跳转，未重复发送请求。",
  "Navigation cancelled before switching.": "切换前已取消跳转。",
  "Session is missing or offline. Refresh before retrying.": "会话不存在或已离线，请刷新后重试。",
  "Navigation was superseded by a newer click.": "新的点击已取代本次跳转。",
  "This terminal pane has no verified current terminal handle; no chat was opened.": "无法确认当前终端句柄，未打开对话。",
  "Exact chat identity is unavailable; no workspace-only navigation was attempted.": "无法确认对话身份，未单独跳转至工作区。",
  "Chat pane changed or became ambiguous; refresh before retrying.": "对话窗格已变更或无法唯一确定，请刷新后重试。",
  "Bot ownership/current chat identity could not be verified.": "无法确认 Bot 归属或当前对话身份。",
  "Bot chat root is missing, closed or ambiguous.": "Bot 对话根节点缺失、已关闭或无法唯一确定。",
  "Bot opener did not confirm the exact current chat; no request repeated.": "未确认打开当前 Bot 对话，未重复发送请求。",
  "Bot identity changed after activation; success cannot be confirmed.": "激活后 Bot 身份已变化，无法确认是否成功。",
  "Orca confirmed the exact chat tab and workspace.": "Orca 已确认目标对话标签页和工作区。",
  "This saved chat is no longer available in this workspace.": "此工作区中已无法使用该已保存对话。",
  "Workspace was replaced. Refresh before retrying.": "工作区已被替换，请刷新后重试。",
  "Workspace identity is ambiguous. Refresh before retrying.": "无法唯一确定工作区，请刷新后重试。",
  "Exact chat tab is missing or navigation was cancelled.": "目标对话标签页缺失或跳转已取消。",
  "Bot or chat identity changed since this row was listed; refresh before retrying.": "Bot 或对话身份已变化，请刷新后重试。",
  "Cannot verify the owning Orca window. Refresh before retrying.": "无法确认所属 Orca 窗口，请刷新后重试。",
  "Workspace focus is not ready. Focus Orca and retry.": "工作区焦点未就绪，请聚焦 Orca 后重试。",
  "Focused workspace is ambiguous or missing. Refresh before retrying.": "无法确定当前工作区，请刷新后重试。",
  "Orca did not accept this workspace in the desktop window. Refresh and try again.": "Orca 桌面窗口未接受此工作区，请刷新后重试。",
  "Chat pane changed while opening its workspace; no tab activation sent.": "打开工作区时对话窗格已变化，未请求激活标签页。",
  "Another workspace was selected; pending tab activation cancelled.": "已选择其他工作区，已取消激活标签页。",
  "Workspace selection was not confirmed. Refresh and retry once Orca has switched.": "未确认选中工作区，请等 Orca 切换后刷新重试。",
  "Exact chat tab changed before activation; refresh before retrying.": "激活前目标对话标签页已变化，请刷新后重试。",
  "Another tab was selected; pending activation cancelled.": "已选择其他标签页，已取消激活。",
  "Window tab changed before activation; navigation cancelled.": "激活前窗口标签页已变化，已取消跳转。",
  "Workspace selection changed before tab activation; navigation cancelled.": "激活标签页前工作区已切换，已取消跳转。",
  "Saved chat identity changed; no reopen was requested.": "已保存的对话身份已变化，未请求重新打开。",
  "Orca could not reopen the exact saved chat. No new chat was created.": "Orca 无法重新打开指定对话，未创建新对话。",
  "Exact chat identity changed after activation; success cannot be confirmed.": "激活后对话身份已变化，无法确认是否成功。",
  "Another workspace was selected; navigation confirmation cancelled.": "已选择其他工作区，已取消确认跳转。",
  "Another tab was selected; navigation confirmation cancelled.": "已选择其他标签页，已取消确认跳转。",
  "Tab activation was requested once, but stable active tab/workspace readback did not confirm it.": "已请求激活一次，未能稳定确认当前标签页和工作区。",
  "Bot selection changed during identity confirmation; no read mark sent.": "确认身份时 Bot 选择已变更，未标记已读。"
}));

export function language(choice: string, locale?: string) {
  if (choice === "zh" || choice === "en") return choice;
  return /^zh(?:[-_]|$)/i.test(locale || "") ? "zh" : "en";
}

// Match only panel-owned messages. Never translate user titles or device names.
const messages: [RegExp, string][] = [
  [/^(\d+) \/ (\d+) sessions$/, "$1 / $2 个会话"],
  [/^(\d+) filtered$/, "已筛除 $1 个"],
  [/^(\d+) over display limit$/, "$1 个超出显示上限"],
  [/^(\d+) workspaces · (\d+) Bot chats$/, "$1 个工作区 · $2 个 Bot 对话"],
  [/^(\d+) unknown$/, "$1 个未知"],
  [/^(\d+) verified in this view$/, "此视图中已验证 $1 条"],
  [/^(\d+) saved tabs? skipped — workspace unavailable\.$/, "工作区不可用，跳过 $1 个已保存标签页。"],
  [/^(\d+) agent rows omitted: no stable pane identity\.$/, "$1 个智能体缺少稳定的窗格标识，已略过。"],
  [/^(\d+) remote agent rows not included: local identity\/navigation only\.$/, "仅支持本机身份和跳转，已略过 $1 个远程智能体。"],
  [/^(\d+) ambiguous duplicate pane identities omitted\.$/, "已略过 $1 个重复的窗格标识。"],
  [/^(\d+) chat rows have no unique open tab; only chats with a verified identity can be reopened\.$/, "$1 个对话无法对应唯一标签页，仅能重新打开身份已验证的对话。"],
  [/^(.*): Bot list incomplete\.$/s, "$1 的 Bot 列表不完整。"],
  [/^Selected (.*)$/s, "已选择 $1"],
  [/^Chat selection unconfirmed\. Check the Orca sidebar for “(.*)”\.$/s, "未确认选中对话，请在 Orca 侧栏查看「$1」。"],
  [/^Full local Orca session data unavailable \(([^)]+)\)\. Reopen this panel or refresh to retry\.$/, "本机 Orca 会话数据不完整（$1），请重新打开面板或刷新重试。"],
  [/^Navigation was not confirmed \(([^)]+)\); no request was repeated\.$/, "未确认跳转（$1），未重复发送请求。"],
];

export function translate(text: string, lang: string): string {
  if (lang !== "zh") return text;
  const exact = chinese.get(text);
  if (exact) return exact;
  for (const [pattern, replacement] of messages) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return text;
}

export function panelLanguage(select: HTMLSelectElement, locale: () => string | undefined) {
  const key = "session-deck.language";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "zh" || saved === "en") select.value = saved;
  } catch { /* Storage is optional in isolated frames. */ }
  let lang = "";
  const t = (text: string) => translate(text, lang);
  // Capture the original English once, before any session data is rendered.
  const bindings: (() => void)[] = [];
  for (const el of document.querySelectorAll("body *")) {
    for (const attr of ["aria-label", "title", "placeholder"]) {
      const value = el.getAttribute(attr);
      if (value) bindings.push(() => el.setAttribute(attr, t(value)));
    }
    if (!el.matches("label, legend, option, h2, summary span")) continue;
    for (const node of el.childNodes) {
      const value = node.nodeValue;
      if (node.nodeType === Node.TEXT_NODE && value?.trim())
        bindings.push(() => { node.nodeValue = value.replace(value.trim(), t(value.trim())); });
    }
  }
  let reported = "";
  function sync() {
    const next = language(select.value, locale());
    if (next !== reported) {
      reported = next;
      void orca.plugin.request("deck.language", { language: next }).catch(() => {
        if (reported === next) reported = ""; // Retry on the next locale check.
      });
    }
    if (next === lang) return false;
    lang = next;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    for (const update of bindings) update();
    return true;
  }
  select.addEventListener("change", () => {
    try { localStorage.setItem(key, select.value); } catch { /* Session only. */ }
  });
  // Reveal only after the first locale pass, before any asynchronous inventory reads.
  sync();
  document.getElementById("notice")!.textContent = t("Loading sessions…");
  document.body.hidden = false;
  return { sync, t };
}
