import type { Session } from "./protocol";

const status: Record<Session["status"], [string, string]> = {
  working: ["⏳ ", "Working"], waiting: ["❓ ", "Needs you"], done: ["✅ ", "Done"],
  error: ["", "Failed"], idle: ["", "Idle"], offline: ["", "Offline"], unknown: ["❔ ", "Unknown"],
};

export function tooltipState(row: Pick<Session, "status" | "botNeedsYou" | "unread">, t: (text: string) => string = text => text): string {
  const [icon, label] = status[row.status];
  const state = row.botNeedsYou
    ? "❓ " + t("Needs you") + (row.status === "working" ? " · ⏳ " + t("Working") : "")
    : icon + t(label);
  return state + (row.unread === true ? " · 📩 " + t("Unread") : "");
}
