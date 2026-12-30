# Session Deck Plus

[简体中文](README.md) · English

[![Orca 1.4.297+](https://img.shields.io/badge/Orca-1.4.297%2B-8baf40)](https://orca.dev/) [![GitHub release](https://img.shields.io/github/v/release/Moyf/orca-session-deck-plus?color=8baf40)](https://github.com/Moyf/orca-session-deck-plus/releases/latest) [![License: MIT](https://img.shields.io/badge/license-MIT-8baf40)](LICENSE)

![Session Deck Plus showing session lights, task connections, and filters](docs/assets/session-deck-plus-cover.png)

See your chats, Bots, and terminals in Orca’s right sidebar. Check the status dots and click one to jump to its session.

- **Pin or temporarily hide a session.** Right-click a chat or Bot, or press Shift+F10. Pins stay above results even when they do not match search or filters. Hidden sessions return on new activity or when restored from **Hidden sessions** at the bottom. When the list has at least two entries, **Unhide all sessions** restores every listed session, including Bot chats.
- **Find sessions fast.** Search titles, sort by last message or creation time, and filter by status or time range.
- **Jump to the right window.** On Orca 1.4.310+, local chat clicks can focus the main or a detached window without moving tabs. Plus only marks a chat as read after confirming the selection. Cross-window navigation for remote Bots and terminals is not included.
- **See Bots on paired computers.** Search by computer name, or turn off **Paired Bot chats** under **Paired computers** to show only local sessions.

## Install

Requires Orca desktop **1.4.297+** on Windows or macOS. With Orca open, run this in a terminal:

```sh
orca plugin install Moyf/orca-session-deck-plus@v0.2.20
```

Review the permissions in Orca, enable the plugin, and open **Session Deck Plus** in the right sidebar. Missing older sessions? Choose **All** under **Filters → Time range**. Prefer no hover tips? Turn off **Show tooltip** under **Display**.

Plus keeps the classic Session Deck layout and is available only by manual installation. For the Orca catalog edition, use [Session Deck Public](https://orca.dev/plugins/moyf/orca-session-deck). They are separate plugins; enable just one to avoid duplicate panels and status indicators.

## Version history

- [v0.2.20](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.20) — The new 18 hours option between 6 hours and Today uses a rolling window across midnight. Saved choices and defaults are unchanged.
- [v0.2.19](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.19) — New local Bot chats show their avatars even before the first message. Click the status light to switch to the matching tab.
- [v0.2.18](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.18) — Show session counts and offline status in the panel language only.
- [v0.2.17](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.17) — Fix empty session lists and `local_unavailable` when Windows Orca starts Bun workers in the runtime directory.
- [v0.2.16](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.16) — Unhide all listed sessions, including Bot chats. Pinned lights have no extra icon and context menus fit their labels.
- [v0.2.15](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.15) — Pin sessions above filters and search, hide them until new activity, or restore them manually. Unread only moves beside search.
- [v0.2.14](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.14): Fixed a v0.2.13 regression that left the session list empty with `local_unavailable` when Electron exposed `app.asar` as a directory. Bun remains supported.
- [v0.2.13](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.13): Fixed a problem that could prevent sessions from loading when Orca runs plugins with Bun. Electron remains supported. Session reads and navigation now recheck permissions and the active connection.
- [v0.2.12](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.12): Select Unread only in Filters to show sessions confirmed as unread. This setting defaults to off and remembers your choice.
- [v0.2.11](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.11): The language selector now has its own row above Display in settings.
- [v0.2.10](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.10): Follow Orca’s language by default or choose Simplified Chinese or English in settings.
- [v0.2.9](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.9): Refine settings checkboxes and make layout, sorting and filters more compact.
- [v0.2.8](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.8): Restore verified local Bot task links after they expire from the live view.
- [v0.2.7](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.7): Focus local chat tabs across windows and turn off hover tips.
- [v0.2.6](https://github.com/Moyf/orca-session-deck-plus/releases/tag/v0.2.6): Restore Orca’s built-in mascot avatars for local Bots.

[Releases](https://github.com/Moyf/orca-session-deck-plus/releases) · [Changelog](CHANGELOG.md) · [Privacy, troubleshooting and development (Chinese)](docs/guide.md) · [MIT license](LICENSE) · [Star History](https://www.star-history.com/#Moyf/orca-session-deck-plus&Date)
