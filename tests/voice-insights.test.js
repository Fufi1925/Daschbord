import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

function harness(snapshot) {
  const elements = new Map(), created = [], handlers = new Map();
  function node(tag = "div") {
    const classes = new Set();
    const obj = {
      tagName: tag, className: "", textContent: "", children: [], dataset: {},
      style: {}, hidden: false, value: "",
      classList: {
        add(s) { classes.add(s); },
        remove(s) { classes.delete(s); },
        contains(s) { return classes.has(s); },
        toggle(s, on) { on ? classes.add(s) : classes.delete(s); return Boolean(on); }
      },
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(event, callback) {
        handlers.set((this.id || tag) + ":" + event, callback);
      },
      setAttribute() {},
      removeAttribute() {},
      focus() {}
    };
    created.push(obj);
    return obj;
  }
  function getElementById(id) {
    if (!elements.has(id)) {const value = node();value.id = id;elements.set(id, value);}
    return elements.get(id);
  }
  const doc = {
    hidden: false, body: node("body"),
    getElementById, createElement: node, createDocumentFragment: () => node("fragment"),
    querySelectorAll(selector) {
      if (selector === "[data-joined-at]") return created.filter(e => e.dataset.joinedAt);
      return [];
    },
    addEventListener() {}
  };
  const ctx = {
    document: doc, AbortController, URL, console,
    setTimeout() {return 1;}, clearTimeout() {}, setInterval() {return 1;},
    fetch: async (url) => {
      if (url === "/api/auth") return {ok: true, json: async () => ({authenticated: true, configured: true})};
      if (url === "/api/voice") return {ok: true, json: async () => snapshot};
      throw new Error("Unexpected request " + url);
    }
  };
  runInNewContext(app, ctx, {filename: "app.js"});
  return {elements, created, handlers, getElementById, doc};
}
async function settle() {
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
}

test("Voice-Insights is a real second navigation tab and data panels exist", () => {
  for (const id of ["navVoice", "navInsights", "mobileVoice", "mobileInsights",
    "voiceView", "insightsView", "insightPeople", "insightChannels",
    "insightRanking", "insightStatuses", "insightBasis", "insightDot"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
});

test("authenticated dashboard renders real talk clocks, stats and tab switching", async () => {
  const since = Date.now() - 150_000;
  const snapshot = {
    guild: {id: "1478393424032960686", name: "Testserver"},
    channels: [
      {id: "111111111111111111", name: "Allgemein", category: "Lobby", bitrate_kbps: 96, user_limit: 12, members: [
        {id: "222222222222222222", name: "Alex", username: "alex", bot: false,
          joined_at_ms: since, duration_source: "voice_stats",
          muted: false, deafened: false, server_muted: false,
          server_deafened: false, self_muted: false, self_deafened: false}
      ]},
      {id: "333333333333333333", name: "Gaming", category: null, bitrate_kbps: 64, user_limit: 0, members: [
        {id: "444444444444444444", name: "Jana", username: "jana", bot: false,
          joined_at_ms: since + 50_000, duration_source: "observed",
          muted: true, deafened: false, server_muted: true,
          server_deafened: false, self_muted: true, self_deafened: false}
      ]}
    ]
  };
  const view = harness(snapshot);
  await settle();
  const get = view.getElementById;
  assert.equal(get("authScreen").classList.contains("hidden"), true);
  assert.equal(get("notice").textContent, "");
  assert.equal(get("connection").textContent, "Verbunden");
  assert.equal(get("membersTotal").textContent, "2");
  assert.equal(get("insightPeople").textContent, "2");
  assert.equal(get("insightActive").textContent, "2");
  assert.equal(get("insightMuted").textContent, "1");
  assert.equal(get("insightSelfMute").textContent, "1");
  assert.equal(get("insightGuild").textContent, "Testserver");
  assert.ok(view.created.some(e => e.className === "member-time" &&
    e.dataset.joinedAt === String(since) && e.textContent !== "—"));
  assert.equal(typeof view.handlers.get("navInsights:click"), "function");
  view.handlers.get("navInsights:click")();
  assert.equal(get("voiceView").hidden, true);
  assert.equal(get("insightsView").hidden, false);
  assert.equal(get("navInsights").classList.contains("active"), true);
  view.handlers.get("mobileVoice:click")();
  assert.equal(get("voiceView").hidden, false);
  assert.equal(get("insightsView").hidden, true);
});
