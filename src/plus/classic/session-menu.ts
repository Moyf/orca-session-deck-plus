import type { Session } from "./protocol";
import type { organization } from "./organization";

export function sessionMenu(
  prefs: ReturnType<typeof organization>, t: (s: string) => string, title: (row: Session) => string,
  render: () => void, hideTooltip: () => void, fallback: HTMLElement,
) {
  const trigger = document.querySelector<HTMLButtonElement>("#hidden-sessions")!;
  const popup = document.createElement("div");
  popup.id = "session-actions";
  popup.hidden = true;
  popup.setAttribute("role", "menu");
  document.body.append(popup);
  let anchor: HTMLElement | null = null;
  let hidden: Session[] = [];
  let regular: Session[] = [];
  const scroller = document.getElementById("session-scroll")!;
  let scrollTop = 0;
  let width = 0;
  let height = 0;
  let signature = "";

  function close(focus = false) {
    const target = anchor;
    anchor = null;
    popup.hidden = true;
    popup.replaceChildren();
    trigger.setAttribute("aria-expanded", "false");
    if (focus && target) (target.isConnected && !target.hidden ? target : fallback).focus({ preventScroll: true });
  }
  function item(label: string, run: () => void, context?: string) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "menuitem");
    button.textContent = label;
    if (context) {
      const detail = document.createElement("small");
      detail.textContent = context;
      button.append(detail);
    }
    button.addEventListener("click", () => {
      close();
      run();
    });
    popup.append(button);
  }
  function show(target: HTMLElement, label: string, x: number, y: number) {
    hideTooltip();
    scrollTop = scroller.scrollTop;
    width = innerWidth;
    height = innerHeight;
    anchor = target;
    popup.setAttribute("aria-label", label);
    popup.classList.toggle("context-menu", target !== trigger);
    popup.hidden = false;
    popup.style.left = Math.max(4, Math.min(x, innerWidth - popup.offsetWidth - 4)) + "px";
    const top = target === trigger ? trigger.getBoundingClientRect().top - popup.offsetHeight - 6 : y;
    popup.style.top = Math.max(4, Math.min(top, innerHeight - popup.offsetHeight - 4)) + "px";
    popup.querySelector("button")?.focus({ preventScroll: true });
  }
  function apply(row: Session, action: Parameters<typeof prefs.change>[1], target: HTMLElement) {
    prefs.change(row, action);
    render();
    (target.isConnected && !target.hidden ? target : trigger.hidden ? fallback : trigger).focus({ preventScroll: true });
  }
  function attach(button: HTMLButtonElement, current: () => Session) {
    button.setAttribute("aria-haspopup", "menu");
    function open(x?: number, y?: number) {
      close();
      const box = button.getBoundingClientRect();
      const pin = !prefs.pinned(current());
      item(t(pin ? "Pin" : "Unpin"), () => apply(current(), pin ? "pin" : "unpin", button));
      item(t("Hide until next activity"), () => apply(current(), "hide", button));
      show(button, title(current()), x ?? box.left, y ?? box.bottom);
    }
    button.addEventListener("contextmenu", event => {
      event.preventDefault();
      event.stopPropagation();
      if (event.button === 2) open(event.clientX, event.clientY);
      else open();
    });
    button.addEventListener("keydown", event => {
      if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
        event.preventDefault();
        open();
      }
    });
  }
  trigger.addEventListener("click", () => {
    if (anchor === trigger) return close(true);
    close();
    if (regular.length >= 2) {
      item(t("Unhide all sessions"), () => {
        prefs.restoreSessions(regular);
        render();
        (trigger.hidden ? fallback : trigger).focus({ preventScroll: true });
      }, t("Bot sessions stay hidden"));
    }
    for (const row of hidden) {
      const shortId = (row.sessionId || row.terminalId || row.paneKey || "").slice(-8);
      item(t("Restore") + " · " + title(row), () => apply(row, "restore", trigger),
        [row.remoteLabel || row.workspace, shortId].filter(Boolean).join(" · "));
    }
    const box = trigger.getBoundingClientRect();
    trigger.setAttribute("aria-expanded", "true");
    show(trigger, t("Hidden sessions"), box.left, box.bottom);
  });
  popup.addEventListener("keydown", event => {
    const buttons = [...popup.querySelectorAll("button")];
    const i = buttons.findIndex(button => button === document.activeElement);
    const n = buttons.length;
    const next = ({ ArrowDown: (i + 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 } as Record<string, number>)[event.key];
    if (typeof next === "number") {
      event.preventDefault();
      buttons[next].focus();
    } else if (event.key === "Tab") close(true);
  });
  document.addEventListener("keydown", event => {
    if (anchor && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }, true);
  document.addEventListener("pointerdown", event => {
    if (anchor && !popup.contains(event.target as Node) && !trigger.contains(event.target as Node)) close();
  }, true);
  document.addEventListener("scroll", event => {
    // A scroll queued before a right-click can arrive after the menu opens.
    if (event.target === scroller && scroller.scrollTop === scrollTop) return;
    if (anchor && event.target !== popup) close();
  }, true);
  window.addEventListener("blur", () => close());
  window.addEventListener("resize", () => {
    if (innerWidth !== width || innerHeight !== height) close();
  });
  window.addEventListener("storage", event => {
    if (event.key === prefs.key || event.key === null) {
      close();
      prefs.load();
      render();
    }
  });
  function update(rows: Session[], sessions: Session[]) {
    regular = sessions;
    hidden = rows;
    const next = JSON.stringify([t("Pin"), sessions.map(row => row.id), ...rows.map(row => [row.id, title(row), row.workspace, row.remoteLabel])]);
    if (anchor && (!anchor.isConnected || next !== signature)) close();
    signature = next;
    trigger.hidden = !rows.length;
    trigger.textContent = t("Hidden sessions") + " (" + rows.length + ")";
  }
  return { attach, update, visible: () => !!anchor };
}
