import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const script = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function boot(storage = {}, mockFetch = async () => ({ok: true, json: async () => ({authenticated: false, configured: true})})) {
  const elements = new Map(), handlers = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      textContent: "", value: "", checked: false, disabled: false,
      classList: {toggle() {}, add() {}, remove() {}},
      replaceChildren() { this.replacements = (this.replacements || 0) + 1; },
      setAttribute() {},
      showModal() { this.open = true; },
      close() { this.open = false; },
      scrollIntoView() { this.scrolled = true; },
      addEventListener(event, callback) { handlers.set(id + ":" + event, callback); },
      focus() {}
    });
    return elements.get(id);
  }
  const store = {...storage};
  const context = createContext({
    document: {getElementById: element, createElement(tag) {return {tagName:tag,className:"",textContent:"",style:{},append(){},replaceChildren(){},setAttribute(){},addEventListener(){}};}, createDocumentFragment(){return {append(){}};}, querySelectorAll(){return [];}, addEventListener() {}, hidden: false},
    localStorage: {
      getItem(key) { return store[key] ?? null; },
      setItem(key, value) { store[key] = value; }
    },
    fetch: mockFetch,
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


test("compact main tab contains channel creation, source selector and direct soundboard jump", () => {
  assert.doesNotMatch(html, /class="voice-quick-guide"/);
  assert.doesNotMatch(html, /class="side-card"/);
  for (const id of ["createChannelOpen", "createChannelDialog", "disconnectDialog",
    "soundboardSource", "soundboardChannel", "soundboardJump", "soundboardSounds"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.doesNotMatch(script, /\bconfirm\s*\(/);
  const {handlers, element} = boot();
  handlers.get("soundboardJump:click")();
  assert.equal(element("soundboardHeading").scrolled, true);
  handlers.get("createChannelOpen:click")();
  assert.equal(element("createChannelDialog").open, true);
  handlers.get("createChannelCancel:click")();
  assert.equal(element("createChannelDialog").open, false);
});

test("selected external sound source is preserved and forwarded to the bot", async () => {
  const calls = [];
  const home = "1478393424032960686", remote = "1530378233579704370", channel = "1333333333333333333";
  const respond = data => ({ok:true,async json(){return data;}});
  const fetcher = async (path, options = {}) => {
    calls.push({path, options});
    if (path === "/api/auth") return respond({authenticated:false,configured:true});
    if (path.startsWith("/api/voice?view=sounds")) return respond({
      sounds:[{id:"777777777777777777",name:"Klingel",emoji_name:"🔔",source:"external"}],
      bot_channel_id:null,
      sources:[{id:home,name:"Zielserver"},{id:remote,name:"Quellserver"},{id:"default",name:"Discord"}]
    });
    if (path === "/api/voice" && options.method === "POST") return respond({ok:true,bot_channel_id:channel});
    throw new Error("Unexpected request: " + path);
  };
  const {context} = boot({}, fetcher);
  // Let begin() finish its initial logged-out session check before test login.
  await new Promise(resolve => setImmediate(resolve));
  runInContext('state.loggedIn=true; state.guild={id:"'+home+'",name:"Zielserver"};' +
    'state.channels=[{id:"'+channel+'",name:"Voice",members:[]}];', context);
  await runInContext("loadSoundboard()", context);
  assert.equal(runInContext("state.soundboard.sourceId",context),home);
  runInContext('state.soundboard.sourceId="'+remote+'";',context);
  await runInContext("loadSoundboard()",context);
  assert.ok(calls.some(c=>c.path.includes("source="+remote)));
  await runInContext('playSound({id:"777777777777777777",name:"Klingel"})',context);
  const post = calls.find(c=>c.options.method==="POST");
  assert.ok(post);
  const payload = JSON.parse(post.options.body);
  assert.equal(payload.action,"play_sound");
  assert.equal(payload.source_guild_id,remote);
  assert.equal(payload.channel_id,channel);
});

test("create channel sends bounded payload using an app modal, not a browser prompt", async () => {
  const calls = [];
  const respond = data => ({ok:true,async json(){return data;}});
  const {context, element, handlers} = boot({}, async (path, options={}) => {
    calls.push({path,options});
    if(path==="/api/auth") return respond({authenticated:false,configured:true});
    if(path==="/api/voice" && options.method==="POST")
      return respond({ok:true,channel:{id:"1888888888888888888",name:"Neuer Talk"}});
    if(path==="/api/voice") return respond({guild:{id:"1478393424032960686",name:"Test"},channels:[]});
    throw new Error("Unexpected path "+path);
  });
  runInContext("state.loggedIn=true",context);
  handlers.get("createChannelOpen:click")();
  element("createChannelName").value="Neuer Talk";
  element("createChannelLimit").value="5";
  await handlers.get("createChannelForm:submit")({preventDefault(){}});
  assert.equal(element("createChannelDialog").open,false);
  const post=calls.find(c=>c.options.method==="POST");
  assert.ok(post);
  assert.deepEqual(JSON.parse(post.options.body),{action:"create_channel",name:"Neuer Talk",user_limit:5});
});


test("saved favorites from different guilds persist independently and start in favorites mode", async () => {
  const HOME = "1478393424032960686", REMOTE = "1530378233579704370", TALK = "1333333333333333333";
  const posts = [];
  const res = x => ({ok:true,async json(){return x;}});
  const fetcher = async (path,options={}) => {
    if (path === "/api/auth") return res({authenticated:false,configured:true});
    if (path === "/api/voice" && options.method === "POST") {
      posts.push(JSON.parse(options.body));
      return res({ok:true,bot_channel_id:TALK});
    }
    throw Error("Unexpected "+path);
  };
  const {context,store} = boot({},fetcher);
  await new Promise(resolve=>setImmediate(resolve));
  runInContext('state.loggedIn=true;state.guild={id:"'+HOME+'",name:"Heimat"};' +
    'state.channels=[{id:"'+TALK+'",name:"Talk",members:[]}];' +
    'state.soundboard.channelId="'+TALK+'";' +
    'state.soundboard.sources=[{id:"'+HOME+'",name:"Heimat"},{id:"'+REMOTE+'",name:"Andere"}];', context);
  assert.equal(runInContext("state.soundboard.view",context),"favorites");
  runInContext('toggleSoundFavorite({id:"555555555555555555",name:"Ping",emoji_name:"🔔"},"'+HOME+'");',context);
  runInContext('toggleSoundFavorite({id:"555555555555555555",name:"Ping",emoji_name:"🎵"},"'+REMOTE+'");',context);
  const saved = JSON.parse(store["cloudtix.voice.sound-favorites.v1"]);
  assert.equal(saved.length,2);
  assert.equal(saved[1].source_name,"Andere");
  assert.equal(saved[1].source_guild_id,REMOTE);
  await runInContext('playSound(state.soundboard.favorites[1])',context);
  assert.equal(posts.length,1);
  assert.equal(posts[0].source_guild_id,REMOTE);
  assert.equal(posts[0].channel_id,TALK);
  runInContext('toggleSoundFavorite({id:"555555555555555555",name:"Ping"},"'+HOME+'");',context);
  assert.equal(JSON.parse(store["cloudtix.voice.sound-favorites.v1"]).length,1);
  const restored = boot(store);
  assert.equal(runInContext("state.soundboard.view",restored.context),"favorites");
  assert.equal(runInContext("state.soundboard.favorites.length",restored.context),1);
  assert.equal(runInContext("state.soundboard.favorites[0].source_guild_id",restored.context),REMOTE);
});

test("server selection loads independently and sound API failures preserve the source selector", async () => {
  const HOME = "1478393424032960686", REMOTE = "1530378233579704370";
  const calls = [];
  const respond = (status, data) => ({ok:status<300,status,async json(){return data;}});
  const {context,handlers} = boot({}, async path => {
    calls.push(path);
    if (path==="/api/auth") return respond(200,{authenticated:false,configured:true});
    if (path==="/api/voice?view=sources") return respond(200,{
      sources:[{id:HOME,name:"Heimat"},{id:REMOTE,name:"Andere"},{id:"default",name:"Discord"}]
    });
    if (path.includes("view=sounds")) return respond(401,{error:"Invalid or expired internal assertion"});
    throw Error("Unexpected "+path);
  });
  await new Promise(resolve=>setImmediate(resolve));
  runInContext('state.loggedIn=true;state.guild={id:"'+HOME+'",name:"Heimat"};',context);
  await runInContext("loadSoundboardSources()",context);
  assert.equal(runInContext("state.soundboard.sources.length",context),4);
  assert.equal(runInContext('state.soundboard.sources[0].id',context),"all");
  assert.equal(runInContext("state.soundboard.view",context),"favorites");
  runInContext('state.soundboard.sourceId="'+REMOTE+'";switchSoundboardView("browse")',context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(calls.some(path=>path.includes("source="+REMOTE)));
  assert.equal(runInContext("state.soundboard.sources.length",context),4);
  assert.equal(runInContext('state.soundboard.sources[0].id',context),"all");
  assert.equal(runInContext("state.soundboard.view",context),"browse");
  assert.match(runInContext("state.soundboard.error",context),/Invalid or expired/);
  handlers.get("soundboardFavoritesTab:click")();
  assert.equal(runInContext("state.soundboard.view",context),"favorites");
});


test("frequent voice refreshes do not rebuild soundboard select or favorite cards", () => {
  const HOME = "1478393424032960686", TALK = "1333333333333333333";
  const {context,element} = boot();
  runInContext('state.loggedIn=true;state.guild={id:"'+HOME+'",name:"Heimat"};' +
    'state.channels=[{id:"'+TALK+'",name:"Talk",members:[]}];',context);
  runInContext("updateSoundboardChannels()",context);
  const once = element("soundboardChannel").replacements;
  runInContext("updateSoundboardChannels()",context);
  assert.equal(element("soundboardChannel").replacements,once);
  runInContext('state.channels=[{id:"'+TALK+'",name:"Talk umbenannt",members:[]}];updateSoundboardChannels()',context);
  assert.equal(element("soundboardChannel").replacements,once+1);
});


test("all-servers mode combines paginated guild sounds and plays with the real source ID", async () => {
  const HOME = "1478393424032960686", REMOTE = "1530378233579704370";
  const TALK = "1333333333333333333";
  const requests = [];
  const posts = [];
  const respond = data => ({ok:true,async json(){return data;}});
  const fetcher = async (path,options={}) => {
    requests.push(path);
    if (path === "/api/auth") return respond({authenticated:false,configured:true});
    if (path === "/api/voice?view=sources") return respond({sources:[
      {id:"default",name:"Discord"}, {id:HOME,name:"Heimat"},{id:REMOTE,name:"Quellserver"}
    ],bot_channel_id:TALK});
    if (path === "/api/voice?view=sounds&source=all&cursor=0") return respond({
      sounds:[
        {id:"100",name:"Standard",emoji_name:"⭐",source_guild_id:"default",source_name:"Discord"},
        {id:"555555555555555555",name:"Eigener",emoji_name:"🔔",source_guild_id:HOME,source_name:"Heimat"}
      ],scanned_sources:2,total_sources:3,unavailable_sources:0,next_cursor:"2"
    });
    if (path === "/api/voice?view=sounds&source=all&cursor=2") return respond({
      sounds:[{id:"555555555555555555",name:"Externer",emoji_name:"🎵",
        source_guild_id:REMOTE,source_name:"Quellserver"}],
      scanned_sources:3,total_sources:3,unavailable_sources:0,next_cursor:null
    });
    if (path === "/api/voice" && options.method === "POST") {
      posts.push(JSON.parse(options.body));
      return respond({ok:true,bot_channel_id:TALK});
    }
    throw new Error("Unbekannte Route: "+path);
  };
  const {context,handlers,store} = boot({},fetcher);
  await new Promise(resolve=>setImmediate(resolve));
  runInContext('state.loggedIn=true;state.guild={id:"'+HOME+'",name:"Heimat"};' +
    'state.channels=[{id:"'+TALK+'",name:"Talk",members:[]}];' +
    'state.soundboard.channelId="'+TALK+'";',context);
  await runInContext("loadSoundboardSources()",context);
  assert.equal(runInContext('state.soundboard.sources.filter(s=>s.id==="all").length',context),1);
  handlers.get("soundboardAllServers:click")();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(requests.includes("/api/voice?view=sounds&source=all&cursor=0"));
  assert.ok(requests.includes("/api/voice?view=sounds&source=all&cursor=2"));
  assert.equal(runInContext("state.soundboard.sounds.length",context),3);
  assert.equal(runInContext('state.soundboard.view',context),"browse");
  assert.equal(runInContext('state.soundboard.sounds[2].source_guild_id',context),REMOTE);
  runInContext('toggleSoundFavorite(state.soundboard.sounds[2], "'+REMOTE+'")',context);
  const favorites = JSON.parse(store["cloudtix.voice.sound-favorites.v1"]);
  assert.equal(favorites[0].source_guild_id,REMOTE);
  await runInContext('playSound(state.soundboard.favorites[0])',context);
  assert.equal(posts.length,1);
  assert.equal(posts[0].source_guild_id,REMOTE);
  assert.equal(posts[0].channel_id,TALK);
});


test("failed voice request shows a durable error instead of endless connecting animation", async () => {
  const err = "CloudTIX ist über den konfigurierten HTTPS-Endpunkt nicht erreichbar.";
  const respond = (status, data) => ({ok:status<300,status,async json(){return data;}});
  const {context, element} = boot({}, async path => {
    if (path === "/api/auth") return respond(200,{authenticated:false,configured:true});
    if (path === "/api/voice") return respond(502,{error:err});
    throw Error("Unexpected request "+path);
  });
  await new Promise(resolve => setImmediate(resolve));
  runInContext("state.loggedIn=true",context);
  await runInContext("refresh()",context);
  assert.equal(element("notice").textContent,err);
  assert.equal(element("connection").textContent,"Offline");
  await runInContext("refresh()",context);
  assert.equal(element("notice").textContent,err);
  assert.equal(runInContext("state.voiceError",context),err);
});

test("on restored session, sound server list loads despite stalled voice snapshot", async () => {
  const HOME = "1478393424032960686", REMOTE = "1530378233579704370";
  const respond = (status, data) => ({ok:status<300,status,async json(){return data;}});
  const {context, element} = boot({}, async path => {
    if (path === "/api/auth") return respond(200,{authenticated:true,configured:true});
    if (path === "/api/voice") return new Promise(() => {});
    if (path === "/api/voice?view=sources") return respond(200,{sources:[
      {id:HOME,name:"Heimat"},{id:REMOTE,name:"Quellserver"},{id:"default",name:"Discord"}
    ]});
    throw Error("Unexpected request "+path);
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(runInContext("state.loggedIn",context),true);
  assert.equal(runInContext("state.soundboard.sourcesLoaded",context),true);
  assert.ok(runInContext("state.soundboard.sources.length",context) >= 3);
  assert.doesNotMatch(element("soundboardStatus").textContent,/Bitte anmelden/);
  assert.match(element("notice").textContent,/Sprachkanäle werden/);
});
