import type { Session } from "./protocol";

const status: Record<Session["status"], string> = {
  working: "⏳ Working", waiting: "❓ Needs you", done: "✅ Done",
  error: "Failed", idle: "Idle", offline: "Offline", unknown: "❔ Unknown",
};

export function tooltipState(row: Pick<Session, "status" | "botNeedsYou" | "unread">): string {
  const state = row.botNeedsYou
    ? (row.status === "working" ? "❓ Needs you · ⏳ Working" : "❓ Needs you")
    : status[row.status];
  return state + (row.unread === true ? " · 📩 Unread" : "");
}
