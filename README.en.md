# Session Deck Plus

[简体中文](README.md) · English

![Session Deck Plus showing session lights, task connections, and filters](docs/assets/session-deck-plus-cover.png)

See your chats, Bots, and terminals in Orca’s right sidebar. Check the status dots and click one to jump to its session.

- **Find sessions fast.** Search titles, sort by last message or creation time, and filter by status or time range.
- **Jump to the right window.** On Orca 1.4.310+, local chat clicks can focus the main or a detached window without moving tabs. Plus only marks a chat as read after confirming the selection. Cross-window navigation for remote Bots and terminals is not included.
- **See Bots on paired computers.** Search by computer name, or turn off **Show paired Bot chats** under **Paired computers** to show only local sessions.

## Install

Requires Orca desktop **1.4.297+** on Windows or macOS. With Orca open, run this in a terminal:

```sh
orca plugin install Moyf/orca-session-deck-plus@v0.2.8
```

Review the permissions in Orca, enable the plugin, and open **Session Deck Plus** in the right sidebar. Missing older sessions? Choose **All** under **Filters → Time range**. Prefer no hover tips? Turn off **Show tooltip** under **Display**.

Plus keeps the classic Session Deck layout and is available only by manual installation. For the Orca catalog edition, use [Session Deck Public](https://orca.dev/plugins/moyf/orca-session-deck). They are separate plugins; enable just one to avoid duplicate panels and status indicators.

[Releases](https://github.com/Moyf/orca-session-deck-plus/releases) · [Changelog](CHANGELOG.md) · [Privacy, troubleshooting and development (Chinese)](docs/guide.md) · [MIT license](LICENSE)
