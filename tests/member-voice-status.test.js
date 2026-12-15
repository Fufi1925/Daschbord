import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const begin = source.indexOf("function memberVoiceStatuses(member) {");
const end = source.indexOf("\nfunction memberStatusIcons(member) {", begin);
assert.ok(begin > -1 && end > begin, "Voice-state mapper exists");
const statuses = runInNewContext(source.slice(begin, end) + "\nmemberVoiceStatuses");

test("normal user has no voice-state badge", () => {
  assert.equal(statuses({}).length, 0);
  assert.equal(statuses({self_muted: false, self_deafened: false, server_muted: false, server_deafened: false}).length, 0);
});

test("self-mute creates a microphone-off badge without server status", () => {
  const flags = statuses({self_muted: true});
  assert.equal(flags.length, 1);
  assert.equal(flags[0].icon, "microphoneOff");
  assert.match(flags[0].label, /selbst stummgeschaltet/);
  assert.equal(flags[0].server, false);
});

test("self-deafen shows both crossed-out microphone and headphones", () => {
  const flags = statuses({self_deafened: true, self_muted: false});
  assert.deepEqual(Array.from(flags, flag => flag.icon), ["microphoneOff", "headphonesOff"]);
  assert.match(flags[1].label, /Selbst taubgestellt/);
});

test("server mute and deafen are distinct and preserve moderation semantics", () => {
  const mute = statuses({server_muted: true});
  assert.equal(mute.length, 1);
  assert.equal(mute[0].server, true);
  assert.match(mute[0].label, /Serverseitig stummgeschaltet/);
  const deaf = statuses({server_deafened: true});
  assert.deepEqual(Array.from(deaf, flag => flag.icon), ["microphoneOff", "headphonesOff"]);
  assert.equal(deaf[1].server, true);
  assert.match(deaf[1].label, /Serverseitig taubgestellt/);
  const combined = statuses({self_muted: true, server_muted: true});
  assert.match(combined[0].label, /selbst stummgeschaltet/);
  assert.match(combined[0].label, /Serverseitig stummgeschaltet/);
});

test("participant status is rendered next to the name, separate from the green timer and actions", () => {
  assert.match(source, /nameLine\.append\(el\("span", "member-name"/);
  assert.match(source, /nameLine\.append\(statusIcons\)/);
  assert.match(source, /names\.append\(nameLine, sub\)/);
  assert.match(source, /member\.server_muted === true/);
  assert.match(source, /runAction\(muted \? "unmute" : "mute"/);
  assert.match(styles, /\.member-state-icons\{/);
  assert.match(styles, /\.member-name-line\{/);
});
