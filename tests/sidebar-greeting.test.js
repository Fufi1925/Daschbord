import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const js=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const slice=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i);return js.slice(i,j);};
const f=runInNewContext(slice("const GREETING_MS","function clearGreetingRow")+"\n({voiceMotionAllowed,greetingElapsed})");
test("no welcome on tab switch, catchup, hidden tab or stale request",()=>{
 const s={activeTab:"voice",voiceViewEpoch:3,suppressNextVoiceMotion:false,prefs:{motion:true}};
 assert.equal(f.voiceMotionAllowed(s,3,false),true);
 assert.equal(f.voiceMotionAllowed(s,2,false),false);
 assert.equal(f.voiceMotionAllowed({...s,activeTab:"settings"},3,false),false);
 assert.equal(f.voiceMotionAllowed({...s,suppressNextVoiceMotion:true},3,false),false);
 assert.equal(f.voiceMotionAllowed(s,3,true),false);
 assert.match(js,/stopVoiceMotion\(\);\n  state.activeTab = target/);
});
test("greetings expire and preserve progress across refreshes",()=>{
 assert.equal(f.greetingElapsed(1000,2000),1000);
 assert.equal(f.greetingElapsed(1000,3599),2599);
 assert.equal(f.greetingElapsed(1000,3600),null);
 assert.equal(f.greetingElapsed(undefined,1000),null);
 assert.match(js,/finishGreeting\(key, now\), GREETING_MS/);
 assert.match(css,/animation-delay:var\(--greeting-elapsed,0ms\)/);
});
test("audio indicators are hidden until greeting ends and use current state",()=>{
 assert.match(js,/memberStatusIcons\(member, greetingActive \? null : motion\)/);
 assert.match(js,/status.removeAttribute\("aria-hidden"\)/);
 assert.match(css,/\.voice-greeting-active \.member-state-icons\{display:none!important\}/);
});
test("sidebar navigation and counts use unique IDs",()=>{
 for(const id of ["navVoice","navInsights","navSettings","sidebarGuild","sidebarVoiceCount","sidebarChannelCount","sideDot","bridgeLabel","mobileVoice","mobileInsights","mobileSettings"]) assert.equal(html.split('id="'+id+'"').length,2,id);
});
