import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const script = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function boot(storage = {}) {
  const elements = new Map(), handlers = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      textContent: "", value: "", checked: false, disabled: false,
      classList: {toggle() {}, add() {}, remove() {}},
      replaceChildren() {},
      addEventListener(event, callback) { handlers.set(id + ":" + event, callback); },
      focus() {}
    });
    return elements.get(id);
  }
  const store = {...storage};
  const context = createContext({
    document: {getElementById: element, createElement(tag) {return {tagName:tag,className:"",textContent:"",append(){},replaceChildren(){},setAttribute(){},addEventListener(){}};}, createDocumentFragment(){return {append(){}};}, addEventListener() {}, hidden: false},
    localStorage: {
      getItem(key) { return store[key] ?? null; },
      setItem(key, value) { store[key] = value; }
    },
    fetch: async () => ({ok: true, json: async () => ({authenticated: false, configured: true})}),
    AbortController, URL, console,
    setTimeout() { return 1; }, clearTimeout() {}, setInterval() { return 1; },
    confirm() {return true;}
  });
  runInContext(script, context, {filename: "app.js"});
  return {context, element, handlers, store};
}

test("all three navigation tabs and all settings fields exist", () => {
  for (const id of ["navVoice", "navInsights", "navSettings", "mobileVoice", "mobileInsights",
    "mobileSettings", "voiceView", "insightsView", "settingsView", "settingRefresh",
    "settingAutoRefresh", "settingShowBots", "settingShowEmpty", "settingShowTimes",
    "settingCompact", "settingConfirmDisconnect"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
});

test("talk duration renders as HH:MM:SS and unknown bot starts fall back to browser observation", () => {
  const {context} = boot();
  const result = runInContext('(() => {' +
    'const member={id:"200",name:"Test",joined_at_ms:null};' +
    'const channel={id:"100",members:[member]};' +
    'state.channels=[channel];observeMissingStarts();' +
    'const seen=memberStart(member,channel);' +
    'return {start:seen.start,source:seen.source,display:elapsedText(seen.start,seen.start+31000)};' +
  '})()', context);
  assert.equal(result.source, "dashboard");
  assert.ok(result.start > 0);
  assert.equal(result.display, "00:00:31");
});

test("trusted backend start always wins and changing voice channel resets fallback", () => {
  const {context} = boot();
  const result = runInContext('(() => {' +
    'const member={id:"200",joined_at_ms:null};' +
    'const first={id:"100",members:[member]};' +
    'state.channels=[first];observeMissingStarts();' +
    'const initial=memberStart(member,first).start;' +
    'const second={id:"101",members:[member]};' +
    'state.channels=[second];observeMissingStarts();' +
    'const count=state.observed.size;' +
    'member.joined_at_ms=Date.now()-15000;' +
    'return {initial,count,newSource:memberStart(member,second).source,' +
    'newStart:memberStart(member,second).start,observedOld:state.observed.has("100:200")};' +
  '})()',context);
  assert.ok(result.initial > 0);
  assert.equal(result.count, 1);
  assert.equal(result.observedOld, false);
  assert.equal(result.newSource, "bot");
  assert.ok(result.newStart > 0);
});

test("settings are local UI preferences with defaults and refresh interval validation", () => {
  const {context, element, handlers, store} = boot();
  assert.equal(element("settingAutoRefresh").checked, true);
  assert.equal(element("settingShowTimes").checked, true);
  element("settingAutoRefresh").checked = false;
  handlers.get("settingAutoRefresh:change")();
  assert.equal(element("settingRefresh").disabled, true);
  assert.ok(JSON.parse(store["cloudtix.voice.prefs.v1"]).autoRefresh === false);
  element("settingRefresh").value = "9999";
  handlers.get("settingRefresh:change")();
  assert.equal(runInContext("state.prefs.interval", context), 4);
  handlers.get("settingsReset:click")();
  assert.equal(element("settingAutoRefresh").checked, true);
  assert.equal(element("settingRefresh").disabled, false);
  assert.equal(element("settingShowTimes").checked, true);
});
