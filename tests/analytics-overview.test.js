import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const js=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const core=js.slice(js.indexOf("const HISTORY_KEY"),js.indexOf("function svgNode("));
const f=runInNewContext(core+"\n({cleanHistory,appendHistory,snapshotCounts,historyWindow,historySeries,statusCounts})");
const now=1800000000000;
test("history stores only minute aggregates and validates retention",()=>{
 assert.equal(f.cleanHistory([[now,1,1,1,0],[now-8*86400000,1,1,1,0],[now+1,1,1,1,0],[now,1,2,1,0]],now).length,1);
 assert.equal(f.appendHistory([],now,[2,1,3,1]).added,true);
 assert.equal(f.appendHistory([[now,2,1,3,1]],now+1000,[3,1,3,1]).added,false);
 assert.equal(f.appendHistory([[now,2,1,3,1]],now+60000,[3,1,3,1]).points.length,2);
});
test("history shows gaps and channel metric separately",()=>{
 assert.equal(f.historySeries([[now,1,1,2,0],[now+60000,2,1,2,0],[now+300000,3,1,2,0]],"1h","people").length,2);
 assert.equal(f.historySeries([[now,1,1,2,0],[now+60000,2,2,2,0]],"1h","channels")[0][1].v,2);
 assert.equal(f.historyWindow([[now-3600001,1,1,2,0],[now,2,1,2,0]],now,"1h").length,1);
});
test("audio categories are exclusive and aggregates exclude identities",()=>{
 assert.equal(f.statusCounts([{muted:false},{self_muted:true},{server_muted:true,self_deafened:true},{}]).join(","),"1,1,1,1");
 assert.equal(f.snapshotCounts([{members:[{bot:true},{bot:false}]},{members:[]}]).join(","),"1,1,2,1");
});
