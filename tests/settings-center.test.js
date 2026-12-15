import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const js=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const slice=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i);return js.slice(i,j);};
const {normalizePreferences,shouldAutoRefresh,DEFAULT_PREFS,PREF_FIELDS}=runInNewContext(slice("const DEFAULT_PREFS","const FAVORITES_KEY")+slice("function normalizePreferences","function restorePreferences")+slice("function shouldAutoRefresh","async function begin")+"\n({normalizePreferences,shouldAutoRefresh,DEFAULT_PREFS,PREF_FIELDS})");
test("all settings have unique controls and the removed reset is absent",()=>{
 assert.ok(Object.keys(DEFAULT_PREFS).length>=27);
 for(const id of Object.values(PREF_FIELDS))assert.equal(html.split('id="'+id+'"').length,2,id);
 assert.doesNotMatch(html,/id="settingsReset"/);
 assert.match(css,/\.pref-section/);
});
test("preferences validate types, retain previous values, and allow one second",()=>{
 assert.equal(normalizePreferences({interval:1}).interval,1);
 assert.equal(normalizePreferences({interval:0}).interval,4);
 assert.equal(normalizePreferences({showTimes:false}).showChannelTimes,false);
 assert.equal(normalizePreferences({showBots:false}).showBots,false);
 assert.equal(normalizePreferences({showAvatars:"false"}).showAvatars,true);
 assert.equal(normalizePreferences({toastDuration:99}).toastDuration,3500);
});
test("one-second polling respects all pause conditions and retry backoff",()=>{
 const s={loggedIn:true,prefs:{...DEFAULT_PREFS,interval:1},activeTab:"voice",pending:new Set(),lastRefreshAt:1000};
 assert.equal(shouldAutoRefresh(s,false,1999),false);
 assert.equal(shouldAutoRefresh(s,false,2000),true);
 assert.equal(shouldAutoRefresh({...s,refreshing:true},false,2000),false);
 assert.equal(shouldAutoRefresh(s,true,2000),false);
 assert.equal(shouldAutoRefresh({...s,pending:new Set(["1"])},false,2000),false);
 assert.equal(shouldAutoRefresh({...s,channelSettingsBusy:true},false,2000),false);
 assert.equal(shouldAutoRefresh({...s,refreshBackoffUntil:3000},false,2000),false);
 assert.equal(shouldAutoRefresh({...s,activeTab:"settings",prefs:{...s.prefs,refreshOnlyVoice:true}},false,2000),false);
});
