import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const js=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const proxy=readFileSync(new URL("../api/voice.js",import.meta.url),"utf8");
const begin=js.indexOf("function voiceStatusChanges(");
const end=js.indexOf("\nfunction memberStatusIcons(",begin);
assert.ok(begin>=0 && end>begin);
const changes=runInNewContext(js.slice(begin,end)+"\nvoiceStatusChanges");
const ch=(member)=>[{id:"123",members:[{id:"42",...member}]}];

test("audio state animation is triggered by real state changes, never a repeated refresh",()=>{
  const before=ch({self_muted:false,self_deafened:false,server_muted:false,server_deafened:false});
  assert.equal(changes([],before,false).size,0);
  assert.equal(changes(before,ch({self_muted:false,self_deafened:false,server_muted:false,server_deafened:false}),true).size,0);
  const muted=ch({self_muted:true,self_deafened:false,server_muted:false,server_deafened:false});
  assert.equal(changes(before,muted,true).size,1);
  assert.equal(changes(muted,before,true).size,1);
  assert.equal(changes(before,ch({self_muted:false,self_deafened:true}),true).size,1);
  assert.equal(changes(before,ch({server_muted:true}),true).size,1);
});

test("channel menu exposes live limit and status, including unlimited and clear actions",()=>{
  assert.match(js,/openChannelSettings\(channel\)/);
  for(const id of ["channelSettingsDialog","channelLimitRange","channelUnlimited","channelLimitSave","channelStatusInput","channelCurrentStatus","channelStatusSave","channelStatusClear"])assert.ok(html.includes('id="'+id+'"'),id);
  assert.match(js,/channel\.status_known/);
  assert.match(js,/channel-status-display/);
  assert.match(js,/saveChannelSettings\("set_limit"\)/);
  assert.match(js,/saveChannelSettings\("set_status"\)/);
  assert.match(js,/saveChannelSettings\("clear_status"\)/);
  assert.match(css,/@keyframes channel-pop-in/);
});

test("status and limit updates are scoped to the authenticated BFF channel endpoint",()=>{
  assert.match(proxy,/user=await session\(req\)/);
  assert.match(proxy,/can\(user.permissions,req.method/);
  assert.match(proxy,/checkOrigin\(req\)/);
  assert.match(proxy,/\["set_limit", "set_status", "clear_status"\]/);
  assert.match(proxy,/channel_id.*settings/);
  assert.match(css,/member-state-icons\.voice-state-in/);
});

test("reduced motion and mobile channel popups remain usable",()=>{
  assert.match(css,/member-state-icons\.voice-state-in/);
  assert.match(css,/member-state-icons\.voice-state-out/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/channel-settings-dialog/);
  assert.match(html,/voice-settings-13/);
});
