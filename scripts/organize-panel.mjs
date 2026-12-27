// Apply Plus-only organization controls after reproducing the classic panel.
export function organizePanel(name, source, replaceOne) {
  if (name === 'dots.html') {
    source = replaceOne(source, '        <section id="bots"', `        <div id="pin-deck" aria-label="Pinned sessions" role="group" hidden></div>
        <section id="bots"`);
    return replaceOne(source, '        <span id="inventory-count">', `        <button type="button" id="hidden-sessions" aria-haspopup="menu" aria-expanded="false" aria-controls="session-actions" hidden></button>
        <span id="inventory-count">`);
  }
  if (name === 'dots.css') return source.replaceAll('#deck, #bot-deck', '#deck, #bot-deck, #pin-deck') + `
#pin-deck { padding-block: 3px 7px; margin-bottom: 7px; border-bottom: 1px solid var(--orca-border, GrayText); }
#pin-deck.hide-names .light-button { width: 48px; gap: 4px; }
#pin-deck.hide-names .light-button[aria-current="true"]::after { left: calc(50% + 8px); }
#pin-deck .light-button::before {
  content: ""; flex: none; width: 12px; height: 12px; transform: rotate(32deg);
  background: var(--orca-primary, light-dark(#3564ae, #94bffd));
  clip-path: polygon(20% 5%,80% 5%,80% 17%,71% 20%,71% 48%,90% 62%,90% 70%,56% 70%,50% 100%,44% 70%,10% 70%,10% 62%,29% 48%,29% 20%,20% 17%);
}
#hidden-sessions { color: var(--orca-foreground, CanvasText); background: var(--orca-accent, ButtonFace); padding: 0 6px; border: 0; border-radius: 5px; }
#hidden-sessions:hover { text-decoration: underline; }
#session-actions {
  position: fixed; z-index: 100; box-sizing: border-box; width: min(232px, 100vw - 8px);
  max-height: calc(100dvh - 8px); overflow: auto; overscroll-behavior: contain; padding: 4px;
  background: var(--orca-popover, Canvas); color: var(--orca-foreground, CanvasText);
  border: 1px solid var(--orca-border, GrayText); border-radius: 9px; box-shadow: 0 6px 22px #0003;
}
#session-actions button { display: block; width: 100%; text-align: start; border: 0; background: transparent; padding: 7px 9px; border-radius: 5px; overflow-wrap: anywhere; }
#session-actions small { display: block; opacity: .72; margin-top: 2px; }
#session-actions button:is(:hover, :focus-visible) { background: var(--orca-accent, ButtonFace); outline-offset: -2px; }
`;
  if (name !== 'dots.ts') return source;
  const edit = (before, after) => { source = replaceOne(source, before, after); };
  source = 'import { organization } from "./organization";\nimport { sessionMenu } from "./session-menu";\n' + source;
  edit('const botDeck =', `const pinDeck = element("pin-deck", "div");
const prefs = organization();
const botDeck =`);
  edit('function createLight(row:', `const menu = sessionMenu(prefs, t, lightTitle, render, hideTooltip, search);

function createLight(row:`);
  edit('  activeTooltip = light;', '  if (menu.visible()) return;\n  activeTooltip = light;');
  edit('  return light;', '  menu.attach(button, () => light.row);\n  return light;');
  edit('  const filtering =', `  const { pinned, concealed, ordinary } = prefs.partition(snapshot.sessions);
  const filtering =`);
  edit('const selected = snapshot.sessions', 'const selected = ordinary');
  edit('  const totalVisible = regular.length + visibleBots.length;', `  const favorites = pinned.map(row => labelBotSession(row, botLayout));
  const pinIds = new Set(favorites.map(row => row.id));
  const totalVisible = regular.length + visibleBots.length + favorites.length;`);
  edit('const matching = [...visibleBots, ...regular]', 'const matching = [...visibleBots, ...regular, ...favorites]');
  edit('const rows = [...sortSessions(visibleBots', 'const rows = [...favorites, ...sortSessions(visibleBots');
  edit('].slice(0, 150);', '].slice(0, Math.max(150, favorites.length));');
  edit('  const botIds = new Set(group.bots.map(row => row.id));', `  const botIds = new Set([...group.bots, ...splitLights(favorites, botLayout).bots].map(row => row.id));
  pinDeck.hidden = !favorites.length;
  pinDeck.classList.toggle("hide-names", !showNames.checked);`);
  edit('botsSection.hidden = !visibleBots.length;', 'botsSection.hidden = !rows.some(row => !pinIds.has(row.id) && botIds.has(row.id));');
  // Moving a lamp into the pinned group can invalidate its former group's first child.
  edit('const cursors = new Map([[botDeck, botDeck.firstElementChild], [deck, deck.firstElementChild]]);',
    'const tails = new Map<HTMLElement, HTMLElement>();');
  edit('const cursor = cursors.get(container) ?? null;',
    'const tail = tails.get(container);\n    const cursor = tail ? tail.nextElementSibling : container.firstElementChild;');
  edit('cursors.set(container, light.button.nextElementSibling);', 'tails.set(container, light.button);');
  edit('const container = isBot ?', 'const container = pinIds.has(row.id) ? pinDeck : isBot ?');
  edit('    if (row.status === "offline") light.button', `    if (pinIds.has(row.id)) light.button.setAttribute("aria-label", t("Pinned") + " · " + light.button.getAttribute("aria-label"));
    if (row.status === "offline") light.button`);
  edit('  // Keep lamp identity', '  menu.update(concealed.map(row => labelBotSession(row, botLayout)));\n  // Keep lamp identity');
  edit('  snapshot = value;', `  snapshot = value;
  if (!value.error) prefs.reconcile(value.sessions.filter(row => paired.checked || !row.hostId?.startsWith("runtime:")));`);
  // Preserve related-lamp highlights but never route a curve across the pin divider.
  edit('    const a = lights.get(from)?.lamp.getBoundingClientRect();', `    if ((lights.get(from)?.button.parentElement === pinDeck) !== (lights.get(to)?.button.parentElement === pinDeck)) return [];
    const a = lights.get(from)?.lamp.getBoundingClientRect();`);
  edit('resize.observe(botDeck);', 'resize.observe(botDeck);\nresize.observe(pinDeck);');
  return source;
}
