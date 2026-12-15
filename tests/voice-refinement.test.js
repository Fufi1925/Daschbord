import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const js=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const extract=(a,b)=>{const start=js.indexOf(a),end=js.indexOf(b,start+a.length);assert.ok(start>=0&&end>start);return js.slice(start,end);};
const icon=runInNewContext(extract("const ICON =","const DEFAULT_PREFS")+extract("function audioIcon(","function quickAction(")+"\naudioIcon");
const symbol=runInNewContext(extract("function soundboardSymbol(","function updateSoundboardSources(")+"\nsoundboardSymbol",{el:(tag,klass,value)=>({tag,klass,value,remove(){this.removed=true;}})});
test("mute and deafen draw the same diagonal and animate only real transitions",()=>{
 for(const kind of ["microphone","headphones"]){
  assert.match(icon(kind,true,false),/audio-muting/);
  assert.match(icon(kind,false,true),/audio-unmuting/);
  assert.match(icon(kind,true,true),/audio-off/);
  assert.doesNotMatch(icon(kind,true,true),/audio-muting|audio-unmuting/);
  assert.match(icon(kind,true,false),/M3 21 21 3/);
 }
 assert.match(css,/@keyframes voice-slash-in/);
 assert.match(css,/@keyframes voice-slash-out/);
 assert.match(css,/@keyframes voice-icon-shake/);
});
test("sound notifications use actual custom or Unicode emoji, otherwise only a name",()=>{
 assert.equal(symbol({emoji_name:"💪"}).value,"💪");
 assert.equal(symbol({emoji_name:"Samu"}),null);
 assert.equal(symbol({}),null);
 const image=symbol({emoji_id:"123456789012345678",emoji_name:"Samu"});
 assert.match(image.src,/cdn\.discordapp\.com\/emojis\/123456789012345678\.png/);
 image.onerror();assert.equal(image.removed,true);
 assert.match(js,/toast\(sound.name, "sound", sound\)/);
 assert.doesNotMatch(js,/toast\("💪 "/);
});
test("unchanged refreshes skip replacing the member tree and initial empty state still renders",()=>{
 assert.match(js,/const unchanged = state.voiceSeen && JSON.stringify/);
 assert.match(js,/if \(!unchanged\) render\(\)/);
 assert.match(js,/replacement\?\.focus\(\{preventScroll:true\}\)/);
});
