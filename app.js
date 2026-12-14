"use strict";

const $ = id => document.getElementById(id);
const ICON = Object.freeze({
  voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9v6m4-9v12m4-15v18m4-15v12m4-9v6"/></svg>',
  microphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg>',
  microphoneOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20M9 9v3a3 3 0 0 0 5.2 2.1M15 9V5a3 3 0 0 0-5.8-1.1M5 10v2a7 7 0 0 0 12 4.9M19 10v2a7 7 0 0 1-.7 3M12 19v3m-4 0h8"/></svg>',
  headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14v-3a9 9 0 0 1 18 0v3M3 14v4a2 2 0 0 0 2 2h2v-8H5a2 2 0 0 0-2 2Zm18 0v4a2 2 0 0 1-2 2h-2v-8h2a2 2 0 0 1 2 2Z"/></svg>',
  headphonesOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20M3 14v-3a9 9 0 0 1 2-5.7M9 2.5A9 9 0 0 1 21 11v3M3 14v4a2 2 0 0 0 2 2h2v-7H5a2 2 0 0 0-2 1Zm14 0h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2v-6Z"/></svg>',
  hangup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14v-2.5C7.2 8.3 16.8 8.3 21 11.5V14a2 2 0 0 1-2 2h-2a1 1 0 0 1-1-1v-2.5a15 15 0 0 0-8 0V15a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2Z"/></svg>'
});

const state = {
  channels: [], guild: null, loggedIn: false, refreshing: false,
  pending: new Set(), drag: null, toastTimer: null
};

function el(tag, klass, value) {
  const node = document.createElement(tag);
  if (klass) node.className = klass;
  if (value !== undefined) node.textContent = String(value);
  return node;
}
function text(id, value) {
  $(id).textContent = String(value);
}
function safeAvatar(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      ["cdn.discordapp.com", "media.discordapp.net"].includes(url.hostname) ? url.href : "";
  } catch { return ""; }
}
function avatar(member) {
  const url = safeAvatar(member.avatar);
  if (url) {
    const node = el("img", "member-avatar");
    node.src = url;
    node.alt = "";
    node.loading = "lazy";
    node.referrerPolicy = "no-referrer";
    node.draggable = false;
    return node;
  }
  return el("span", "avatar-letter", String(member.name || "?").slice(0, 1).toUpperCase());
}
async function request(path, options = {}) {
  // A stalled backend may never finish the initial channel request.
  // Stop it after a bounded wait so the dashboard can retry cleanly.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(path, {credentials: "same-origin", cache: "no-store", ...options, signal: controller.signal});
    let body;
    try { body = await res.json(); } catch { body = {error: "Ungültige Serverantwort."}; }
    if (!res.ok) throw new Error(String(body.error || "Serverfehler " + res.status));
    return body;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("CloudTIX antwortet nicht rechtzeitig. Bitte aktualisieren.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
function notice(message) { text("notice", message || ""); }
function loading() {
  text("connection", "Verbinde …");
  text("topConnection", "Verbinde …");
  text("bridgeLabel", "Lade Sprachkanäle …");
  notice("Sprachkanäle werden von CloudTIX geladen …");
}
function toast(message, error = false) {
  const node = $("toast");
  node.textContent = message;
  node.classList.toggle("error", Boolean(error));
  node.classList.add("visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => node.classList.remove("visible"), 3300);
}
function loginScreen(show) {
  $("authScreen").classList.toggle("hidden", !show);
  if (show) $("password").focus();
}
function connected(ok) {
  text("connection", ok ? "Verbunden" : "Offline");
  text("topConnection", ok ? "Live verbunden" : "Offline");
  text("bridgeLabel", ok ? "Discord synchronisiert" : "Nicht verbunden");
  for (const id of ["sideDot", "topDot"]) $(id).classList.toggle("connected", ok);
}
function quickAction(icon, label, active, danger, disabled, callback) {
  const button = el("button", "member-action" + (active ? " active" : "") + (danger ? " disconnect" : ""));
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  if (!danger) button.setAttribute("aria-pressed", String(Boolean(active)));
  // Only developer-controlled SVG icons are inserted. Member-supplied values use textContent.
  button.innerHTML = ICON[icon];
  button.disabled = Boolean(disabled);
  button.addEventListener("click", event => {
    event.stopPropagation();
    callback();
  });
  return button;
}
function memberRow(member, channel) {
  const row = el("div", "member-row" + (member.bot ? " is-bot" : "") +
    (state.pending.has(String(member.id)) ? " is-pending" : ""));
  row.dataset.memberId = String(member.id);
  const handle = el("button", "member-drag");
  handle.type = "button";
  handle.title = "Gedrückt halten und in einen anderen Sprachkanal ziehen";
  handle.setAttribute("aria-label", member.name + " per Drag-and-Drop verschieben");
  handle.append(avatar(member));
  const names = el("span", "member-ident");
  names.append(el("span", "member-name", member.name || "Unbekannt"),
    el("span", "member-sub", member.bot ? "Bot" : member.username || "Mitglied"));
  handle.append(names);
  handle.addEventListener("pointerdown", event => beginDrag(event, handle, member, channel));
  handle.addEventListener("pointermove", dragMove);
  handle.addEventListener("pointerup", dragEnd);
  handle.addEventListener("pointercancel", cancelDrag);
  handle.addEventListener("lostpointercapture", event => {
    if (state.drag && state.drag.pointerId === event.pointerId) cancelDrag();
  });
  handle.addEventListener("dragstart", event => event.preventDefault());
  handle.addEventListener("contextmenu", event => event.preventDefault());
  row.append(handle);

  const actions = el("div", "member-actions");
  const disabled = member.bot || state.pending.has(String(member.id));
  const muted = member.server_muted === true;
  const deafened = member.server_deafened === true;
  actions.append(
    quickAction(muted ? "microphoneOff" : "microphone",
      muted ? "Server-Mute aufheben" : "Server-Mute aktivieren",
      muted, false, disabled, () => runAction(muted ? "unmute" : "mute", member.id)),
    quickAction(deafened ? "headphonesOff" : "headphones",
      deafened ? "Server-Deafen aufheben" : "Server-Deafen aktivieren",
      deafened, false, disabled, () => runAction(deafened ? "undeafen" : "deafen", member.id)),
    quickAction("hangup", member.name + " aus dem Talk trennen",
      false, true, disabled, () => runAction("disconnect", member.id))
  );
  row.append(actions);
  return row;
}
function render() {
  const root = $("channels");
  const fragment = document.createDocumentFragment();
  text("channelsTotal", state.channels.length);
  text("channelBadge", state.channels.length);
  text("membersTotal", state.channels.reduce((sum, channel) => sum + channel.members.length, 0));
  text("guildName", state.guild?.name ? state.guild.name + " · Echtzeitübersicht" :
    "Verbindung zum Discord-Server herstellen");

  for (const channel of state.channels) {
    const card = el("article", "channel");
    card.dataset.channelId = String(channel.id);
    const head = el("div", "channel-head");
    const ident = el("div", "channel-ident");
    const voiceIcon = el("span");
    voiceIcon.innerHTML = ICON.voice;
    const info = el("div", "name-group");
    info.append(el("strong", "", channel.name),
      el("small", "", channel.category || "Sprachkanal"));
    ident.append(voiceIcon, info);
    const amount = el("span", "channel-count", channel.members.length + " im Talk");
    head.append(ident, amount);
    card.append(head);
    const members = el("div", "member-list");
    if (!channel.members.length) members.append(el("div", "empty-channel", "Hier ist gerade niemand im Talk."));
    for (const member of channel.members) members.append(memberRow(member, channel));
    card.append(members);
    fragment.append(card);
  }
  if (!state.channels.length) {
    const empty = el("div", "placeholder");
    empty.append(el("span", "placeholder-icon", "◖))"),
      el("strong", "", "Keine Sprachkanäle gefunden"),
      el("small", "", "Sobald CloudTIX Zugriff hat, erscheinen sie hier."));
    fragment.append(empty);
  }
  root.replaceChildren(fragment);
}
function updateMember(memberId, key, value) {
  for (const channel of state.channels) {
    const member = channel.members.find(m => String(m.id) === String(memberId));
    if (member) { member[key] = value; return; }
  }
}
async function runAction(action, memberId, channelId = null) {
  const id = String(memberId);
  if (state.pending.has(id)) return;
  const toggle = {
    mute: ["server_muted", true], unmute: ["server_muted", false],
    deafen: ["server_deafened", true], undeafen: ["server_deafened", false]
  }[action];
  const member = state.channels.flatMap(c => c.members).find(m => String(m.id) === id);
  const oldValue = toggle && member ? member[toggle[0]] : undefined;
  state.pending.add(id);
  if (toggle) updateMember(id, toggle[0], toggle[1]); // Immediate red/white feedback.
  render();
  try {
    await request("/api/voice", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({action, member_id: id, channel_id: channelId ? String(channelId) : null})
    });
    const label = {
      mute: "Server-Mute aktiviert.",
      unmute: "Server-Mute aufgehoben.",
      deafen: "Server-Deafen aktiviert.",
      undeafen: "Server-Deafen aufgehoben.",
      disconnect: "Mitglied aus dem Talk getrennt.",
      move: "Mitglied verschoben."
    }[action];
    toast(label || "Aktion ausgeführt.");
  } catch (error) {
    if (toggle) updateMember(id, toggle[0], oldValue);
    toast(error.message, true);
  } finally {
    state.pending.delete(id);
    render();
    await refresh();
  }
}
function beginDrag(event, handle, member, channel) {
  if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0) ||
      member.bot || state.pending.has(String(member.id))) return;
  cancelDrag();
  const drag = {
    pointerId: event.pointerId, handle, member, channel,
    initialX: event.clientX, initialY: event.clientY,
    x: event.clientX, y: event.clientY,
    active: false, target: null, timer: null, ghost: null
  };
  state.drag = drag;
  try { handle.setPointerCapture(event.pointerId); } catch { /* pointer ended */ }
  drag.timer = setTimeout(() => activateDrag(drag), 290);
}
function activateDrag(drag) {
  if (state.drag !== drag) return;
  drag.active = true;
  const ghost = el("div", "drag-ghost");
  const symbol = el("span");
  symbol.innerHTML = ICON.voice;
  ghost.append(symbol, el("strong", "", drag.member.name || "Mitglied"));
  drag.ghost = ghost;
  document.body.append(ghost);
  document.body.classList.add("dragging");
  drag.handle.closest(".member-row")?.classList.add("drag-source");
  positionDrag(drag);
}
function positionDrag(drag) {
  if (!drag.ghost) return;
  drag.ghost.style.left = drag.x + "px";
  drag.ghost.style.top = drag.y + "px";
  document.querySelectorAll(".channel.drop").forEach(node => node.classList.remove("drop"));
  const target = document.elementFromPoint(drag.x, drag.y)?.closest(".channel");
  if (target && target.dataset.channelId !== String(drag.channel.id)) {
    target.classList.add("drop");
    drag.target = target.dataset.channelId;
  } else drag.target = null;
}
function dragMove(event) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.active) {
    const distance = Math.hypot(drag.x - drag.initialX, drag.y - drag.initialY);
    // Holding is intentional on touch; small movement never opens a menu.
    if (distance > 10) {
      if (event.pointerType === "mouse") activateDrag(drag);
      else cancelDrag();
    }
    return;
  }
  event.preventDefault();
  positionDrag(drag);
}
function dragEnd(event) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const active = drag.active;
  const target = drag.target;
  const memberId = drag.member.id;
  cancelDrag();
  if (active) {
    event.preventDefault();
    if (target) runAction("move", memberId, target);
  }
}
function cancelDrag() {
  const drag = state.drag;
  if (!drag) return;
  clearTimeout(drag.timer);
  drag.ghost?.remove();
  drag.handle.closest(".member-row")?.classList.remove("drag-source");
  document.body.classList.remove("dragging");
  document.querySelectorAll(".channel.drop").forEach(node => node.classList.remove("drop"));
  state.drag = null;
  try {
    if (drag.handle.hasPointerCapture(drag.pointerId)) drag.handle.releasePointerCapture(drag.pointerId);
  } catch { /* already released */ }
}
async function refresh() {
  if (!state.loggedIn || state.refreshing || state.drag || state.pending.size) return;
  state.refreshing = true;
  if (!state.channels.length) loading();
  try {
    const result = await request("/api/voice");
    if (!Array.isArray(result.channels)) throw new Error("Bot-Antwort ohne Sprachkanäle.");
    if (state.drag || state.pending.size) return; // A drag has started since fetch began.
    state.channels = result.channels.filter(c => c && Array.isArray(c.members));
    state.guild = result.guild || null;
    text("updated", "Stand " + new Date().toLocaleTimeString("de-DE", {hour: "2-digit", minute: "2-digit", second: "2-digit"}));
    connected(true);
    notice("");
    render();
  } catch (error) {
    connected(false);
    notice(error.message);
    if (error.message === "Bitte anmelden.") {
      state.loggedIn = false;
      loginScreen(true);
    }
  } finally {
    state.refreshing = false;
  }
}
async function begin() {
  try {
    const session = await request("/api/auth");
    state.loggedIn = session.authenticated === true;
    loginScreen(!state.loggedIn);
    if (!session.configured) text("authError", "Das Dashboard ist noch nicht fertig eingerichtet.");
    if (state.loggedIn) {
      loading();
      await refresh();
    } else {
      notice("");
    }
  } catch {
    loginScreen(true);
    text("authError", "Website-Backend nicht erreichbar.");
  }
  setInterval(() => {
    if (state.loggedIn && !document.hidden) refresh();
  }, 4000);
}
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  text("authError", "");
  try {
    await request("/api/auth", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({password: $("password").value})
    });
    $("password").value = "";
    state.loggedIn = true;
    loginScreen(false);
    loading();
    await refresh();
  } catch (error) {
    text("authError", error.message);
  }
});
$("logout").addEventListener("click", async () => {
  cancelDrag();
  await request("/api/auth", {method: "DELETE"}).catch(() => {});
  state.loggedIn = false;
  state.channels = [];
  state.guild = null;
  connected(false);
  render();
  loginScreen(true);
});
$("refresh").addEventListener("click", () => refresh());
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state.loggedIn) refresh();
});
begin();
