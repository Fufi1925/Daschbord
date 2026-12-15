import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const js=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const start=js.indexOf("function voiceMemberKeys(");
const end=js.indexOf("\n/** Remove event handlers",start);
assert.ok(start>=0 && end>start);
const diff=runInNewContext(js.slice(start,end)+"\nvoiceMembershipChanges");
const chan=(id,users)=>({id,members:users.map(u=>({id:u}))});
test("a real join says welcome, but a channel transfer does not",()=>{
 const old=[chan("100",["1","2"])];
 const next=[chan("100",["2","3"]),chan("200",["1"])];
 const d=diff(old,next,true);
 assert.deepEqual(Array.from(d.joining),["100:3"]);
 assert.deepEqual(Array.from(d.moving),["200:1"]);
 assert.deepEqual(Array.from(d.leaving),["100:1"]);
 assert.match(js,/ist beigetreten/);
 assert.match(js,/member-join-wave", "👋"/);
 assert.match(css,/@keyframes voice-join-greeting/);
 assert.match(css,/@keyframes voice-join-show-name/);
});
test("initial fetch and repeat refresh do not retrigger the greeting",()=>{
 assert.equal(diff([],[chan("100",["1"])],false).joining.size,0);
 assert.equal(diff([chan("100",["1"])],[chan("100",["1"])],true).joining.size,0);
 assert.match(js,/state\.voiceJoining = changes\.joining/);
});
test("moving channel animates its actual previous screen position when possible",()=>{
 assert.match(js,/movingFrom\.get\(String\(row\.dataset\.memberId\)\)/);
 assert.match(js,/row\.animate\(\[/);
 assert.match(js,/voice-member-move/);
});
test("sound clicks animate only clicked tile without rebuilding full soundboard",()=>{
 const body=js.split("async function playSound(sound, tile = null) {")[1].split("\n/** Voice-state badges")[0];
 assert.ok(body);
 assert.doesNotMatch(body,/renderSoundboard\(\)/);
 assert.match(body,/sound-activated/);
 assert.match(body,/toast\("💪 " \+ sound\.name, "sound"\)/);
 assert.doesNotMatch(body,/▶/);
 assert.match(js,/playSound\(\{\.\.\.sound, source_guild_id: sourceId\}, play\)/);
 assert.match(css,/@keyframes sound-tap-bounce/);
});
test("notifications have no thick stripe or backdrop blur, but slide animation remains",()=>{
 assert.match(css,/\.toast::before\{display:none!important\}/);
 assert.match(css,/\.toast\.sound\{/);
 assert.match(css,/\.toast\.visible\{opacity:1/);
 assert.match(css,/\.toast\.sound\{[^}]*background:/);
 assert.match(css,/\.drag-ghost,\.move-dialog::backdrop\{backdrop-filter:none/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(html,/voice-settings-13/);
});
