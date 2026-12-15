import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

function boot(authenticated) {
  const elements = new Map();
  const handlers = new Map();
  let resolveVoice;
  const voice = new Promise(resolve => { resolveVoice = resolve; });

  function element(id) {
    if (!elements.has(id)) {
      const flags = new Set();
      elements.set(id, {
        textContent: id === "notice" ? "Bitte melde dich an, um die Live-Sprachkanäle zu sehen." : "",
        value: id === "password" ? "test-dashboard-secret" : "",
        classList: {
          toggle(name, on) { on ? flags.add(name) : flags.delete(name); },
          add(name) { flags.add(name); },
          remove(name) { flags.delete(name); },
          contains(name) { return flags.has(name); }
        },
        focus() {},
        replaceChildren() {},
        setAttribute() {},
        addEventListener(name, callback) { handlers.set(id + ":" + name, callback); }
      });
    }
    return elements.get(id);
  }

  const context = {
    document: {
      getElementById: element,
    createElement(tag) { return {tagName: tag, className: "", textContent: "", append() {}, replaceChildren() {}, setAttribute() {}, addEventListener() {}}; },
      createDocumentFragment() { return {append() {}}; },
      addEventListener() {},
      hidden: false
    },
    fetch: async (path, opts = {}) => {
      if (path === "/api/auth") {
        return {
          ok: true,
          async json() {
            if (opts.method === "POST") return {ok: true};
            return {authenticated, configured: true};
          }
        };
      }
      if (path === "/api/voice") return voice;
      throw new Error("Unbekannter Testpfad: " + path);
    },
    setTimeout() { return 1; },
    clearTimeout() {},
    setInterval() { return 1; },
    AbortController, URL, console
  };
  runInNewContext(app, context, {filename: "app.js"});
  return {element, handlers, resolveVoice};
}
async function settle() {
  await new Promise(resolve => setImmediate(resolve));
}

test("initial markup does not claim user is logged out inside the dashboard", () => {
  assert.doesNotMatch(html, /Bitte melde dich an, um die Live-Sprachkanäle zu sehen/);
  assert.match(html, /id="notice" class="notice"[^>]*><\/div>/);
});

test("existing authenticated session removes stale login notice even while voice API is pending", async () => {
  const view = boot(true);
  await settle();
  assert.equal(view.element("authScreen").classList.contains("hidden"), true);
  assert.match(view.element("notice").textContent, /Sprachkanäle werden .*geladen/);
  assert.doesNotMatch(view.element("notice").textContent, /Bitte melde dich an/);
  assert.match(view.element("connection").textContent, /Verbinde/);
});

test("fresh login clears stale login notice before fetching channels", async () => {
  const view = boot(false);
  await settle();
  assert.equal(view.element("authScreen").classList.contains("hidden"), false);
  assert.equal(view.element("notice").textContent, "");
  const submit = view.handlers.get("authForm:submit");
  assert.equal(typeof submit, "function");
  submit({preventDefault() {}});
  await settle();
  assert.equal(view.element("authScreen").classList.contains("hidden"), true);
  assert.match(view.element("notice").textContent, /Sprachkanäle werden .*geladen/);
  assert.doesNotMatch(view.element("notice").textContent, /Bitte melde dich an/);
});
