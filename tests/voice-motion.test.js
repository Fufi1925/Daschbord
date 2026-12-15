import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const js = readFileSync(new URL("../app.js",import.meta.url),"utf8");
const css = readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const html = readFileSync(new URL("../index.html",import.meta.url),"utf8");
function extract(from,to,name) {
  const start=js.indexOf(from), end=js.indexOf(to,start+from.length);
  assert.ok(start>=0 && end>start,name+" helper exists");
  return js.slice(start,end);
}
const diff=runInNewContext(extract("function voiceMemberKeys(", "\n/** Remove event handlers", "membership diff")+
  "\nvoiceMembershipChanges");

const mk=(id,memberIds)=>({id,members:memberIds.map(id=>({id}))});
test("first snapshot never animates initial members",()=>{
  const result=diff([],[mk("1",["a","b"])],false);
  assert.equal(result.entering.size,0);
  assert.equal(result.leaving.size,0);
});
test("only genuine Discord membership changes enter and leave",()=>{
  const old=[mk("1",["a","b"]),mk("2",["c"])];
  const same=[mk("1",["a","b"]),mk("2",["c"])];
  assert.equal(diff(old,same,true).entering.size,0);
  const moved=[mk("1",["b","d"]),mk("2",["a"])];
  const result=diff(old,moved,true);
  assert.deepEqual(Array.from(result.entering).sort(),["1:d","2:a"]);
  assert.deepEqual(Array.from(result.leaving).sort(),["1:a","2:c"]);
});
test("optimistic mute keeps buttons enabled and rolls back on request failure",()=>{
  assert.match(js,/if \(toggle\) updateMember\(id, toggle\[0\], toggle\[1\]\)/);
  assert.match(js,/if \(toggle\) updateMember\(id, toggle\[0\], oldValue\)/);
  assert.match(js,/const disabled = member\.bot;/);
  assert.doesNotMatch(js,/const disabled = member\.bot \|\| state\.pending\.has/);
  assert.match(js,/if \(state\.pending\.has\(id\)\) return;/);
});
test("toast is right aligned and themed with entrance/exit and reduced motion",()=>{
  for(const type of ["info","success","warning","danger","error"]) assert.match(css,new RegExp("\\.toast\\."+type));
  assert.match(css,/\.toast\{[^}]*top:calc\(/);
  assert.match(css,/translate3d\(calc\(100% \+ 40px\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/\.member-row\.voice-member-enter/);
  assert.match(css,/\.member-row\.voice-member-leave/);
  assert.match(html,/voice-settings-13/);
});
