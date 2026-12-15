"use strict";

const $ = id => document.getElementById(id);
const ICON = Object.freeze({
  voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9v6m4-9v12m4-15v18m4-15v12m4-9v6"/></svg>',
  microphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg>',
  microphoneOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20M9 9v3a3 3 0 0 0 5.2 2.1M15 9V5a3 3 0 0 0-5.8-1.1M5 10v2a7 7 0 0 0 12 4.9M19 10v2a7 7 0 0 1-.7 3M12 19v3m-4 0h8"/></svg>',
  headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14v-3a9 9 0 0 1 18 0v3M3 14v4a2 2 0 0 0 2 2h2v-8H5a2 2 0 0 0-2 2Zm18 0v4a2 2 0 0 1-2 2h-2v-8h2a2 2 0 0 1 2 2Z"/></svg>',
  headphonesOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20M3 14v-3a9 9 0 0 1 2-5.7M9 2.5A9 9 0 0 1 21 11v3M3 14v4a2 2 0 0 0 2 2h2v-7H5a2 2 0 0 0-2 1Zm14 0h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2v-6Z"/></svg>',
  hangup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14v-2.5C7.2 8.3 16.8 8.3 21 11.5V14a2 2 0 0 1-2 2h-2a1 1 0 0 1-1-1v-2.5a15 15 0 0 0-8 0V15a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2Z"/></svg>',
  move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14m-4-4 4 4-4 4M19 16H5m4-4-4 4 4 4"/></svg>'
});

const DEFAULT_PREFS = Object.freeze({
  "autoRefresh": true,
  "interval": 4,
  "refreshOnFocus": true,
  "refreshOnlyVoice": false,
  "showRefreshTime": true,
  "showConnection": true,
  "showSummary": true,
  "showBots": true,
  "showEmpty": true,
  "compact": false,
  "showAvatars": true,
  "showPresence": true,
  "showUsernames": false,
  "showTimes": true,
  "showChannelTimes": true,
  "showCategories": true,
  "showChannelStatus": true,
  "showCounts": true,
  "showStatusIcons": true,
  "channelLayout": "auto",
  "defaultSort": "order",
  "showMuteAction": true,
  "showDeafenAction": true,
  "showMoveAction": true,
  "showDisconnectAction": true,
  "dragEnabled": true,
  "confirmDisconnect": false,
  "motion": true,
  "joinGreeting": true,
  "soundMotion": true,
  "showToasts": true,
  "toastPosition": "top",
  "toastDuration": 3500,
  "showSoundboard": true,
  "soundEmoji": true,
  "showFavoriteStars": true,
  "showSourceLabels": false,
  "soundboardColumns": "auto"
});
const PREF_CHOICES = Object.freeze({"interval":[1,2,3,4,5,8,10,15,30,60],"channelLayout":["auto","single","two"],"defaultSort":["order","activity","duration","name"],"toastPosition":["top","bottom"],"toastDuration":[2000,3500,5000,8000],"soundboardColumns":["auto","three","four"]});
const PREF_FIELDS = Object.freeze({"autoRefresh":"settingAutoRefresh","interval":"settingRefresh","refreshOnFocus":"settingFocusRefresh","refreshOnlyVoice":"settingVoiceOnly","showRefreshTime":"settingRefreshTime","showConnection":"settingTopConnection","showSummary":"settingSummary","showBots":"settingShowBots","showEmpty":"settingShowEmpty","compact":"settingCompact","showAvatars":"settingAvatars","showPresence":"settingPresence","showUsernames":"settingUsernames","showTimes":"settingShowTimes","showChannelTimes":"settingChannelTimes","showCategories":"settingCategories","showChannelStatus":"settingChannelStatus","showCounts":"settingCounts","showStatusIcons":"settingStatusIcons","channelLayout":"settingChannelLayout","defaultSort":"settingDefaultSort","showMuteAction":"settingMuteAction","showDeafenAction":"settingDeafenAction","showMoveAction":"settingMoveAction","showDisconnectAction":"settingDisconnectAction","dragEnabled":"settingDrag","confirmDisconnect":"settingConfirmDisconnect","motion":"settingMotion","joinGreeting":"settingGreeting","soundMotion":"settingSoundMotion","showToasts":"settingToasts","toastPosition":"settingToastPosition","toastDuration":"settingToastDuration","showSoundboard":"settingShowSoundboard","soundEmoji":"settingSoundEmoji","showFavoriteStars":"settingStars","showSourceLabels":"settingSourceLabels","soundboardColumns":"settingSoundColumns"});
const PREF_KEY = "cloudtix.voice.prefs.v1";

const FAVORITES_KEY = "cloudtix.voice.sound-favorites.v1";
function validSoundSource(id) {
  return id === "default" || /^[1-9]\d{16,19}$/.test(String(id));
}
function validSoundScope(id) {
  return id === "all" || validSoundSource(id);
}
function normalizeFavorite(sound) {
  if (!sound || typeof sound !== "object" ||
      !/^[1-9]\d{0,19}$/.test(String(sound.id || "")) ||
      !validSoundSource(sound.source_guild_id) ||
      typeof sound.name !== "string" || !sound.name.trim()) return null;
  return {
    id: String(sound.id),
    name: sound.name.slice(0, 100),
    emoji_name: typeof sound.emoji_name === "string" ? sound.emoji_name.slice(0, 80) : null,
    emoji_id: /^[1-9]\d{16,19}$/.test(String(sound.emoji_id || "")) ? String(sound.emoji_id) : null,
    source_guild_id: String(sound.source_guild_id),
    source_name: typeof sound.source_name === "string" ? sound.source_name.slice(0, 100) : ""
  };
}
function restoreFavorites() {
  let records = [];
  try {
    if (typeof localStorage !== "undefined") records = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
  } catch { /* Local device storage may be blocked. */ }
  if (!Array.isArray(records)) return [];
  const seen = new Set(), out = [];
  for (const raw of records.slice(0, 500)) {
    const favorite = normalizeFavorite(raw);
    if (!favorite) continue;
    const key = favorite.source_guild_id + ":" + favorite.id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(favorite);
    if (out.length >= 200) break;
  }
  return out;
}
function persistFavorites() {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(FAVORITES_KEY, JSON.stringify(state.soundboard.favorites));
  } catch { /* Keep favorites for this page if browser storage is disabled. */ }
}

function normalizePreferences(saved) {
  const prefs = {...DEFAULT_PREFS};
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return prefs;
  for (const [key, fallback] of Object.entries(DEFAULT_PREFS)) {
    const value = saved[key];
    if (typeof fallback === "boolean" && typeof value === "boolean") prefs[key] = value;
    else if (PREF_CHOICES[key]?.includes(value)) prefs[key] = value;
  }
  if (typeof saved.showChannelTimes !== "boolean" && typeof saved.showTimes === "boolean") prefs.showChannelTimes = saved.showTimes;
  return prefs;
}
function restorePreferences() {
  try {
    if (typeof localStorage !== "undefined") return normalizePreferences(JSON.parse(localStorage.getItem(PREF_KEY) || "{}"));
  } catch { /* Storage is optional; use validated defaults. */ }
  return {...DEFAULT_PREFS};
}
const state = {
  channels: [], guild: null, loggedIn: false, refreshing: false, voiceError: "", access:null,
  analytics: {guildId:"",points:[],range:"1h",metric:"people",storageOK:true,chartSignature:"",liveSignature:""},
  pending: new Set(), drag: null, toastTimer: null, activeTab: "voice",
  voiceSeen: false, voiceEntering: new Set(), voiceLeaving: new Set(),
  voiceJoining: new Set(), voiceMoving: new Set(),
  voiceGreetings: new Map(), voiceViewEpoch: 0, suppressNextVoiceMotion: false,
  voiceStatusMotion: new Map(), channelSettingsId: null, channelSettingsBusy: false,
  observed: new Map(), prefs: restorePreferences(), lastRefreshAt: 0, lastUpdated: null,
  moveMember: null, disconnectMember: null, creatingChannel: false,
  soundboard: {
    sources: [], sourcesLoaded: false, sourcesLoading: false, sourceError: "",
    sounds: [], loading: false, loaded: false, error: "", playing: false,
    channelId: "", botChannelId: null, sourceId: "", view: "favorites",
    favorites: restoreFavorites(), requestVersion: 0, visibleLimit: 160,
    scannedSources: 0, totalSources: 0, unavailableSources: 0
  }
};

function el(tag, klass, value) {
  const node = document.createElement(tag);
  if (klass) node.className = klass;
  if (value !== undefined) node.textContent = String(value);
  return node;
}
function text(id, value) {
  $(id).textContent = String(value);
}
function safeAvatar(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      ["cdn.discordapp.com", "media.discordapp.net"].includes(url.hostname) ? url.href : "";
  } catch { return ""; }
}
function avatar(member) {
  const url = safeAvatar(member.avatar);
  if (url) {
    const node = el("img", "member-avatar");
    node.src = url;
    node.alt = "";
    node.loading = "lazy";
    node.referrerPolicy = "no-referrer";
    node.draggable = false;
    return node;
  }
  return el("span", "avatar-letter", String(member.name || "?").slice(0, 1).toUpperCase());
}
function apiErrorMessage(body,status){
 const candidates=[body?.error?.message,body?.error?.detail,body?.error,body?.message,body?.detail];
 const msg=candidates.find(v=>typeof v==="string"&&v.trim()&&v!=="[object Object]");
 const code=typeof body?.error?.code==="string"?body.error.code:"";
 if(status===429||/rate.?limit|too_many/i.test(code))return "Zu viele Anmeldeanfragen. Bitte versuche es in einer Minute erneut.";
 if(status===403&&!msg)return "Diese Anfrage wurde aus Sicherheitsgründen abgelehnt.";
 return msg?msg.trim().slice(0,240):"Serverfehler ("+status+"). Bitte erneut versuchen.";
}
async function request(path, options = {}) {
  // A stalled backend may never finish the initial channel request.
  // Stop it after a bounded wait so the dashboard can retry cleanly.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(path, {credentials: "same-origin", cache: "no-store", ...options, signal: controller.signal});
    let body;
    try { body = await res.json(); } catch { body = {error: "Ungültige Serverantwort."}; }
    if (!res.ok) {
      const error = new Error(apiErrorMessage(body,res.status));
      error.httpStatus = res.status;
      const raw = res.headers?.get?.("Retry-After");
      const seconds = raw && Number.isFinite(Number(raw)) ? Number(raw) : raw ? (Date.parse(raw) - Date.now()) / 1000 : 0;
      error.retryAfterMs = Number.isFinite(seconds) ? Math.max(0, seconds * 1000) : 0;
      throw error;
    }
    return body;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("CloudTIX antwortet nicht rechtzeitig. Bitte aktualisieren.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
function notice(message) { text("notice", message || ""); }
function loading() {
  // Keep the real API error visible instead of covering it up every 4 seconds.
  if (state.voiceError) {
    notice(state.voiceError);
    return;
  }
  text("connection", "Verbinde …");
  text("topConnection", "Verbinde …");
  text("bridgeLabel", "Lade Sprachkanäle …");
  notice("Sprachkanäle werden von CloudTIX geladen …");
}
function toast(message, variant = "info", sound = null) {
  const node = $("toast");
  const kind = variant === true ? "error" : ["info", "success", "warning", "danger", "error", "sound"].includes(variant) ? variant : "info";
  if (!state.prefs.showToasts && ["info","success","sound"].includes(kind)) return;
  node.textContent = message;
  if (sound && state.prefs.soundEmoji) {
    const emoji = soundboardSymbol(sound);
    if (emoji) node.prepend(emoji);
  }
  for (const name of ["info", "success", "warning", "danger", "error", "sound"]) {
    node.classList.toggle(name, name === kind);
  }
  node.classList.remove("visible");
  // Replay the slide-in animation for another action before the previous toast expires.
  void node.offsetWidth;
  node.classList.add("visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => node.classList.remove("visible"), state.prefs.toastDuration);
}

const PUBLIC_HOME = "https://cloudtix.vercel.app";
const ACCESS_ACTIONS = Object.freeze({move:"move",mute:"mute",unmute:"mute",deafen:"deafen",undeafen:"deafen",disconnect:"disconnect",set_limit:"channel_limit",set_status:"channel_status",clear_status:"channel_status",create_channel:"create_channel",play_sound:"play_sound"});
function hasPermission(key) {return state.loggedIn && (key==="owner"?state.access?.owner===true:state.access?.permissions?.[key]===true);}
function mayReadVoice(){return hasPermission("voice")||hasPermission("insights");}
function accessFingerprint(user){return JSON.stringify([user?.id,user?.owner,Object.entries(user?.permissions||{}).sort(([a],[b])=>a.localeCompare(b))]);}
function applyAccess(user){
 state.access=user;state.loggedIn=!!user;
 const map={voice:["navVoice","mobileVoice"],insights:["navInsights","mobileInsights"],settings:["navSettings","mobileSettings"],owner:["navOwner","mobileOwner"]};
 for(const [key,ids] of Object.entries(map))for(const id of ids)$(id).hidden=!hasPermission(key);
 for(const key of ["voice","insights","settings","owner","soundboard","play_sound","move","mute","deafen","disconnect","channel_limit","channel_status","create_channel","status_icons","talk_times","channel_status_view"]){
  document.body.classList.toggle("access-no-"+key,!hasPermission(key));
 }
 text("accountName",user?.name||"");
 text("accountRole",user?.owner?"Owner":"Freigegebener Zugriff");
 const first=["voice","insights","settings","owner"].find(hasPermission);
 showTab(hasPermission(state.activeTab)?state.activeTab:first||"restricted");
}
let authEpoch=0,authTimer=null,authBusy=false;
function stopPairing(){authEpoch++;clearTimeout(authTimer);authTimer=null;}
function setAuthStatus(mode,message=""){
 const root=$("authScreen");
 root.dataset.mode=mode;
 text("authMessage",message);
 $("authPair").hidden=mode!=="pair";
 $("authChoices").hidden=!(mode==="ready"||mode==="pair"||mode==="expired"||mode==="error");
 $("authRetry").hidden=mode!=="unavailable"&&mode!=="error";
 $("authLoader").hidden=mode!=="boot"&&mode!=="creating";
 $("authNewQR").disabled=authBusy;
 $("authDirect").disabled=authBusy;
}
function loginScreen(show) {
 $("authScreen").classList.toggle("hidden",!show);
 $("dashboardLayout").hidden=show;
 if(!show)stopPairing();
}
async function startPairing({resume=false}={}){
 if(authBusy||state.loggedIn)return;
 stopPairing();const epoch=authEpoch;authBusy=true;setAuthStatus("creating","QR-Code wird geladen …");
 const post=op=>request("/api/auth?op="+op,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
 async function finish(){
  const done=await post("poll");
  if(epoch!==authEpoch)return true;
  if(done.status==="approved"){setAuthStatus("boot","Anmeldung wird geprüft …");await checkInitialSession();return true;}
  if(done.status==="denied"){location.replace(PUBLIC_HOME);return true;}
  if(done.status==="expired"){setAuthStatus("expired","QR-Code abgelaufen. Erstelle einen neuen.");return true;}
  return false;
 }
 try{
  let result=resume?await request("/api/auth?op=pair"):null;
  if(epoch!==authEpoch)return;
  if(result?.status==="denied"){location.replace(PUBLIC_HOME);return;}
  if(result?.status==="approved"&&await finish())return;
  if(!result?.qr)result=await post("pair");
  if(epoch!==authEpoch)return;
  if(typeof result.qr!=="string"||!result.qr.startsWith("data:image/png;base64,")||!/^\d{6}$/.test(result.code))throw Error("QR-Code konnte nicht erstellt werden.");
  $("authQR").src=result.qr;text("authCode",result.code);
  const end=Date.now()+Math.min(300,Number(result.expiresIn)||300)*1000;
  let delay=5000;
  setAuthStatus("pair","Scanne den QR-Code mit deiner Handykamera und bestätige den Zahlencode.");
  const poll=async()=>{
   if(epoch!==authEpoch||state.loggedIn)return;
   if(Date.now()>=end){setAuthStatus("expired","QR-Code abgelaufen. Erstelle einen neuen.");return;}
   text("authExpiry","Gültig für "+Math.max(1,Math.ceil((end-Date.now())/1000))+" s");
   if(document.hidden){authTimer=setTimeout(poll,5000);return;}
   try{
    const reply=await request("/api/auth?op=poll");
    if(epoch!==authEpoch)return;
    if(reply.status==="approved"&&await finish())return;
    if(reply.status==="denied"){location.replace(PUBLIC_HOME);return;}
    if(reply.status==="expired"){setAuthStatus("expired","QR-Code abgelaufen. Erstelle einen neuen.");return;}
    text("authMessage","Scanne den QR-Code mit deiner Handykamera und bestätige den Zahlencode.");
    delay=5000;
   }catch(error){
    if(epoch!==authEpoch)return;
    text("authMessage",error.message||"Verbindung wird erneut geprüft …");
    delay=Math.max(10000,Math.min(60000,error.retryAfterMs||0),Math.min(30000,delay*2));
   }
   if(epoch===authEpoch)authTimer=setTimeout(poll,delay);
  };
  authTimer=setTimeout(poll,5000);
 }catch(error){if(epoch===authEpoch)setAuthStatus("error",error.message||"Anmeldung vorübergehend nicht verfügbar.");}
 finally{authBusy=false;$("authNewQR").disabled=false;$("authDirect").disabled=false;}
}
async function directLogin(){
 if(authBusy||state.loggedIn)return;
 stopPairing();authBusy=true;setAuthStatus("creating","Discord wird geöffnet …");
 try{
  const result=await request("/api/auth?op=direct",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
  const url=new URL(result.url);if(url.origin!=="https://discord.com"||url.pathname!=="/oauth2/authorize")throw Error("Ungültige Anmeldung.");
  location.assign(url.href);
 }catch(error){setAuthStatus("error",error.message);}
 finally{authBusy=false;$("authNewQR").disabled=false;$("authDirect").disabled=false;}
}
async function checkInitialSession(){
 loginScreen(true);setAuthStatus("boot","Sitzung wird geprüft …");
 try{
  const session=await request("/api/auth");
  if(session.authenticated===true&&session.user){
   applyAccess(session.user);loginScreen(false);notice("");
   renderSoundboard();
   if(mayReadVoice())await Promise.all([refresh(),hasPermission("soundboard")?loadSoundboardSources():Promise.resolve()]);
   return;
  }
  state.loggedIn=false;state.access=null;
  if(!session.configured){setAuthStatus("unavailable","Die Discord-Anmeldung ist noch nicht eingerichtet.");return;}
  setAuthStatus("ready","Melde dich sicher mit deinem Discord-Konto an.");
  await startPairing({resume:true});
 }catch{setAuthStatus("error","Die Anmeldung ist momentan nicht erreichbar. Bitte versuche es erneut.");}
}
let accessCheckBusy=false;
async function checkAccess(){
 if(!state.loggedIn||accessCheckBusy||document.hidden)return;
 accessCheckBusy=true;
 try{
  const next=await request("/api/auth");
  if(!next.authenticated){state.loggedIn=false;loginScreen(true);location.replace(PUBLIC_HOME);return;}
  if(accessFingerprint(next.user)!==accessFingerprint(state.access)){state.loggedIn=false;loginScreen(true);location.reload();}
 }catch{/* API endpoints independently fail closed while the access store is unavailable. */}
 finally{accessCheckBusy=false;}
}
const ownerUI={entries:[],labels:{},selected:null,version:0};
function renderOwnerEntries(){
 const root=$("ownerEntries");root.replaceChildren();
 text("ownerCount",ownerUI.entries.length+" freigegeben");
 if(!ownerUI.entries.length){root.append(el("p","owner-empty","Noch keine Nutzer freigegeben."));return;}
 for(const item of ownerUI.entries){
  const button=el("button","owner-person"+(ownerUI.selected?.id===item.id?" selected":""));button.type="button";
  const name=el("span","owner-person-name");name.append(el("strong","",item.name||item.id),el("small","",item.id));
  const count=Object.values(item.permissions||{}).filter(v=>v===true).length;
  button.append(name,el("span","owner-person-count",count+" Rechte"));
  button.addEventListener("click",()=>selectOwnerUser(item));root.append(button);
 }
}
function selectOwnerUser(item){
 ownerUI.selected={id:item.id,name:item.name||item.id,permissions:{...(item.permissions||{})}};
 $("ownerEditor").hidden=false;$("ownerEditorEmpty").hidden=true;
 text("ownerSelectedName",ownerUI.selected.name);text("ownerSelectedId",item.id);
 const root=$("ownerPermissions");root.replaceChildren();
 for(const [key,label] of Object.entries(ownerUI.labels)){
  const row=el("label","owner-permission");const input=el("input");input.type="checkbox";input.checked=ownerUI.selected.permissions[key]===true;
  input.dataset.permission=key;input.addEventListener("change",()=>{ownerUI.selected.permissions[key]=input.checked;syncOwnerDependencies();});
  row.append(el("span","",label),input);root.append(row);
 }
 syncOwnerDependencies();
 $("ownerRevoke").hidden=!ownerUI.entries.some(e=>e.id===item.id);
 text("ownerEditorMessage","");renderOwnerEntries();
}
function syncOwnerDependencies(){
 const p=ownerUI.selected?.permissions;if(!p)return;
 const voiceOnly=new Set(["soundboard","play_sound","move","mute","deafen","disconnect","channel_limit","channel_status","create_channel"]);
 for(const input of $("ownerPermissions").querySelectorAll("input[data-permission]")){
  const key=input.dataset.permission;const disabled=(voiceOnly.has(key)&&!p.voice)||(key==="play_sound"&&!p.soundboard);
  if(disabled)p[key]=false;
  input.disabled=disabled;input.checked=p[key]===true;
 }
}
async function loadOwner(){
 if(!hasPermission("owner"))return;
 text("ownerMessage","Freigaben werden geladen …");
 try{const data=await request("/api/owner");ownerUI.entries=Array.isArray(data.entries)?data.entries:[];ownerUI.labels=data.permissions||{};renderOwnerEntries();text("ownerMessage","");}
 catch(e){text("ownerMessage",e.message);}
}
let ownerSearchTimer=null;
async function searchOwnerUsers(){
 if(!hasPermission("owner"))return;
 const query=$("ownerSearch").value.trim();const version=++ownerUI.version;
 const root=$("ownerSearchResults");root.replaceChildren();
 if(query.length<2){text("ownerSearchStatus","Mindestens zwei Zeichen eingeben.");return;}
 text("ownerSearchStatus","Suche …");
 try{
  const data=await request("/api/owner?q="+encodeURIComponent(query));
  if(version!==ownerUI.version||!hasPermission("owner"))return;
  const rows=Array.isArray(data.members)?data.members:[];
  text("ownerSearchStatus",rows.length?rows.length+" Treffer":"Keine Mitglieder gefunden.");
  for(const item of rows){
   const button=el("button","owner-person");button.type="button";button.append(avatar(item));
   const name=el("span","owner-person-name");name.append(el("strong","",item.name),el("small","",item.username?"@"+item.username:item.id));button.append(name,el("span","owner-person-count","+"));
   button.addEventListener("click",()=>{const existing=ownerUI.entries.find(e=>e.id===item.id);selectOwnerUser(existing||{id:item.id,name:item.name,permissions:{}});root.replaceChildren();$("ownerSearch").value="";text("ownerSearchStatus","");});
   root.append(button);
  }
 }catch(e){if(version===ownerUI.version)text("ownerSearchStatus",e.message);}
}
async function saveOwnerUser(){
 if(!hasPermission("owner")||!ownerUI.selected)return;
 const selected=ownerUI.selected;$("ownerSave").disabled=true;$("ownerRevoke").disabled=true;
 try{
  const data=await request("/api/owner",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(selected)});
  if(!data.entry)throw Error("Freigabe konnte nicht gespeichert werden.");
  ownerUI.entries=ownerUI.entries.filter(e=>e.id!==data.entry.id).concat(data.entry).sort((a,b)=>a.name.localeCompare(b.name,"de"));
  if(ownerUI.selected?.id===selected.id){selectOwnerUser(data.entry);text("ownerEditorMessage","Freigabe gespeichert.");}else renderOwnerEntries();
 }catch(e){text("ownerEditorMessage",e.message);}
 finally{$("ownerSave").disabled=false;$("ownerRevoke").disabled=false;}
}
async function revokeOwnerUser(){
 if(!hasPermission("owner")||!ownerUI.selected||!confirm("Zugriff für "+ownerUI.selected.name+" entziehen?"))return;
 const id=ownerUI.selected.id;$("ownerSave").disabled=true;$("ownerRevoke").disabled=true;
 try{
  await request("/api/owner",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
  ownerUI.entries=ownerUI.entries.filter(e=>e.id!==id);
  if(ownerUI.selected?.id===id){ownerUI.selected=null;$("ownerEditor").hidden=true;$("ownerEditorEmpty").hidden=false;}
  renderOwnerEntries();
 }catch(e){text("ownerEditorMessage",e.message);}
 finally{$("ownerSave").disabled=false;$("ownerRevoke").disabled=false;}
}
function bindAccess(){
 $("authNewQR").addEventListener("click",()=>startPairing());
 $("authDirect").addEventListener("click",directLogin);
 $("authRetry").addEventListener("click",checkInitialSession);
 $("ownerSearch").addEventListener("input",()=>{ownerUI.version++;clearTimeout(ownerSearchTimer);ownerSearchTimer=setTimeout(searchOwnerUsers,300);});
 $("ownerSave").addEventListener("click",saveOwnerUser);
 $("ownerRevoke").addEventListener("click",revokeOwnerUser);
 for(const id of ["navOwner","mobileOwner"])$(id).addEventListener("click",()=>showTab("owner"));
}
function updateSidebar() {
  const name = state.guild?.name || "Kein Server verbunden";
  text("sidebarGuild", name);
  $("sidebarGuild").title = name;
  text("sidebarGuildInitial", state.guild?.name ? Array.from(name.trim()).slice(0,2).join("").toUpperCase() : "–");
  text("sidebarVoiceCount", state.channels.reduce((sum, channel) => sum + channel.members.filter(member => !member.bot).length, 0));
  text("sidebarChannelCount", state.channels.filter(channel => channel.members.length > 0).length + "/" + state.channels.length);
}
function connected(ok) {
  $("insightDot").classList.toggle("connected", ok);
  $("overviewDot").classList.toggle("connected", ok);
  text("settingsConnection", ok ? "Live verbunden" : "Offline");
  text("connection", ok ? "Verbunden" : "Offline");
  text("topConnection", ok ? "Live verbunden" : "Offline");
  text("bridgeLabel", ok ? "Verbunden" : "Offline");
  $("sidebarConnection").classList.toggle("is-connected", ok);
  for (const id of ["sideDot", "topDot"]) $(id).classList.toggle("connected", ok);
}

function persistPreferences() {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(PREF_KEY, JSON.stringify(state.prefs));
  } catch { /* Private mode / storage restrictions: settings remain for this page. */ }
}
const PREF_CLASSES = Object.freeze({"compact":"compact-rows","showSummary":"pref-no-summary","showRefreshTime":"pref-no-refresh-time","showConnection":"pref-no-connection","showAvatars":"pref-no-avatars","showPresence":"pref-no-presence","showUsernames":"pref-no-usernames","showCategories":"pref-no-categories","showChannelStatus":"pref-no-channel-status","showCounts":"pref-no-counts","showStatusIcons":"pref-no-status-icons","showMuteAction":"pref-no-mute","showDeafenAction":"pref-no-deafen","showMoveAction":"pref-no-move","showDisconnectAction":"pref-no-disconnect","dragEnabled":"pref-no-drag","motion":"pref-no-motion","joinGreeting":"pref-no-greeting","soundMotion":"pref-no-sound-motion","showSoundboard":"pref-no-soundboard","showFavoriteStars":"pref-no-stars","showSourceLabels":"pref-no-source-labels"});
function applyPreferenceClasses() {
  const p = state.prefs;
  const classes = document.body?.classList;
  if (!classes?.toggle) return;
  for (const [key, className] of Object.entries(PREF_CLASSES)) {
    classes.toggle(className, key === "compact" ? p[key] : !p[key]);
  }
  classes.toggle("pref-layout-single", p.channelLayout === "single");
  classes.toggle("pref-layout-two", p.channelLayout === "two");
  classes.toggle("pref-toast-bottom", p.toastPosition === "bottom");
  classes.toggle("pref-sounds-three", p.soundboardColumns === "three");
  classes.toggle("pref-sounds-four", p.soundboardColumns === "four");
}
function syncPreferenceStatus() {
  const p = state.prefs;
  const seconds = p.interval === 1 ? "1 Sekunde" : p.interval + " Sekunden";
  const intervalLabel = p.autoRefresh ? "Alle " + seconds + (p.refreshOnlyVoice ? " · nur Voice" : "") : "Pausiert · manuell";
  text("settingSyncState", intervalLabel);
  text("footerRefresh", p.autoRefresh ? "Automatische Aktualisierung · " + intervalLabel : "Aktualisierung pausiert");
  text("settingsGuild", state.guild?.name || "Nicht verbunden");
  text("settingsGuildId", state.guild?.id || "—");
  text("settingsUpdated", state.lastUpdated || "—");
}
function renderSettings() {
  const p = state.prefs;
  for (const [key,id] of Object.entries(PREF_FIELDS)) {
    const field = $(id);
    if (!field) continue;
    if (typeof DEFAULT_PREFS[key] === "boolean") field.checked = p[key];
    else field.value = String(p[key]);
  }
  $("settingRefresh").disabled = !p.autoRefresh;
  $("settingVoiceOnly").disabled = !p.autoRefresh;
  $("settingGreeting").disabled = !p.motion;
  $("settingSoundMotion").disabled = !p.motion;
  applyPreferenceClasses();
  syncPreferenceStatus();
}
function filterSettings() {
  const query = $("settingsSearch").value.trim().toLocaleLowerCase("de");
  let found = 0;
  for (const section of $("settingsView").querySelectorAll("[data-settings-group]")) {
    let count = 0;
    const heading = section.querySelector("h2").textContent.toLocaleLowerCase("de");
    for (const row of section.querySelectorAll("[data-setting-row]")) {
      const match = !query || (heading + " " + row.textContent).toLocaleLowerCase("de").includes(query);
      row.hidden = !match;
      if (match) count++;
    }
    section.hidden = count === 0;
    found += count;
  }
  $("settingsNoResults").hidden = found > 0;
  text("settingsMatchCount", found + " von " + Object.keys(PREF_FIELDS).length + " Einstellungen");
}
function bindSettings() {
  for (const [key,id] of Object.entries(PREF_FIELDS)) {
    const field = $(id);
    if (!field) continue;
    field.addEventListener("change", () => {
      const fallback = DEFAULT_PREFS[key];
      const value = typeof fallback === "boolean" ? field.checked : typeof fallback === "number" ? Number(field.value) : field.value;
      if (typeof fallback !== "boolean" && !PREF_CHOICES[key]?.includes(value)) return;
      state.prefs[key] = value;
      if ((key === "motion" || key === "joinGreeting") && !value) stopVoiceMotion();
      persistPreferences();
      if (key === "defaultSort") $("channelSort").value = value;
      renderSettings();
      if (["showBots","showEmpty","showTimes","showChannelTimes","defaultSort"].includes(key)) render();
      if (key === "showSourceLabels") renderSoundboard();
      if (["interval","autoRefresh","refreshOnlyVoice"].includes(key) && state.prefs.autoRefresh && !document.hidden &&
          (!state.prefs.refreshOnlyVoice || state.activeTab === "voice")) refresh();
    });
  }
  $("settingsSync").addEventListener("click", () => refresh());
  $("settingsSearch").addEventListener("input", filterSettings);
  for (const button of $("settingsView").querySelectorAll("[data-settings-jump]")) {
    button.addEventListener("click", () => {
      $("settingsSearch").value = "";
      filterSettings();
      $(button.dataset.settingsJump).scrollIntoView({block:"start",behavior:state.prefs.motion && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "smooth" : "auto"});
    });
  }
  $("channelSort").value = state.prefs.defaultSort;
  filterSettings();
}

// Keep one SVG geometry for both states. A separate diagonal draws/retracts.
function audioIcon(kind, active, previous = active) {
  const motion = active === previous ? "" : active ? " audio-muting" : " audio-unmuting";
  return ICON[kind].replace("<svg ", '<svg class="audio-icon' + motion + (active ? " audio-off" : "") + '" aria-hidden="true" ')
    .replace("</svg>", '<path class="audio-slash-halo" d="M3 21 21 3" pathLength="1"/><path class="audio-slash" d="M3 21 21 3" pathLength="1"/></svg>');
}
function quickAction(icon, label, active, danger, disabled, callback, previous = active) {
  const button = el("button", "member-action" + (active ? " active" : "") + (danger ? " disconnect" : ""));
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  const audio = icon === "microphone" || icon === "microphoneOff" || icon === "headphones" || icon === "headphonesOff";
  if (audio) button.setAttribute("aria-pressed", String(Boolean(active)));
  // Only developer-controlled SVG icons are inserted. Member-supplied values use textContent.
  button.innerHTML = audio ? audioIcon(icon.startsWith("microphone") ? "microphone" : "headphones", active, previous) : ICON[icon];
  if (audio) button.classList.add("audio-action");
  button.dataset.focusKey = icon.startsWith("microphone") ? "mute" : icon.startsWith("headphones") ? "deafen" : icon;
  button.disabled = Boolean(disabled);
  button.addEventListener("click", event => {
    event.stopPropagation();
    callback();
  });
  return button;
}
function joinedAt(member) {
  const ms = Number(member?.joined_at_ms);
  return Number.isFinite(ms) && ms > 1577836800000 && ms <= Date.now() + 60000 ? ms : null;
}
function memberStart(member, channel) {
  const serverStart = joinedAt(member);
  if (serverStart) return {start: serverStart, source: member.duration_source || "bot"};
  const observed = state.observed.get(String(channel.id) + ":" + String(member.id));
  return observed ? {start: observed, source: "dashboard"} : {start: null, source: "unknown"};
}
function observeMissingStarts() {
  if(!hasPermission("talk_times")){state.observed.clear();return;}
  const active = new Set();
  const now = Date.now();
  for (const channel of state.channels) for (const member of channel.members) {
    const key = String(channel.id) + ":" + String(member.id);
    active.add(key);
    if (!joinedAt(member) && !state.observed.has(key)) state.observed.set(key, now);
  }
  for (const key of state.observed.keys()) if (!active.has(key)) state.observed.delete(key);
}
function elapsedText(start, now = Date.now()) {
  if (!start) return "—";
  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  const pad = number => String(number).padStart(2, "0");
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  const secs = seconds % 60;
  if (days) return days + "T " + pad(hours) + ":" + pad(minutes) + ":" + pad(secs);
  return pad(hours) + ":" + pad(minutes) + ":" + pad(secs);
}
function tickDurations() {
  const now = Date.now();
  for (const node of document.querySelectorAll("[data-joined-at]")) {
    const started = Number(node.dataset.joinedAt);
    node.textContent = elapsedText(started, now);
  }
  const starts = state.channels.flatMap(channel => channel.members.filter(member => !member.bot)
    .map(member => memberStart(member, channel).start)).filter(Boolean);
  text("insightLongest", starts.length ? elapsedText(Math.min(...starts), now) : "—");
  const total = starts.reduce((sum, start) => sum + Math.max(0, now - start), 0);
  text("insightCumulative", starts.length ? elapsedText(now - total, now) : "—");
}
const GREETING_MS = 2600;
function voiceMotionAllowed(snapshot, requestEpoch, hidden) {
  return snapshot.activeTab === "voice" && !hidden && snapshot.voiceViewEpoch === requestEpoch && !snapshot.suppressNextVoiceMotion && snapshot.prefs.motion;
}
function greetingElapsed(started, now) {
  if (!Number.isFinite(started)) return null;
  const elapsed = Math.max(0, now - started);
  return elapsed < GREETING_MS ? elapsed : null;
}
function clearGreetingRow(row, reveal = false) {
  row.classList.remove("voice-greeting-active", "voice-member-join", "voice-member-enter");
  row.style.removeProperty("--greeting-elapsed");
  row.querySelector(".member-join-greeting")?.remove();
  const status = row.querySelector(".member-state-icons");
  if (status) {
    status.removeAttribute("aria-hidden");
    if (reveal) {
      status.classList.add("voice-greeting-reveal");
      status.addEventListener("animationend", () => status.classList.remove("voice-greeting-reveal"), {once:true});
    }
  }
  delete row.dataset.greetingKey;
}
function finishGreeting(key, started) {
  if (state.voiceGreetings.get(key) !== started) return;
  state.voiceGreetings.delete(key);
  for (const row of $("channels").querySelectorAll("[data-greeting-key]")) {
    if (row.dataset.greetingKey === key) clearGreetingRow(row, true);
  }
}
function stopVoiceMotion() {
  state.voiceViewEpoch++;
  state.suppressNextVoiceMotion = true;
  state.voiceGreetings.clear();
  state.voiceEntering.clear();
  state.voiceJoining.clear();
  state.voiceLeaving.clear();
  state.voiceMoving.clear();
  state.voiceStatusMotion.clear();
  for (const row of $("channels").querySelectorAll(".voice-member-enter, .voice-member-join, .voice-greeting-active, .voice-member-move, .voice-member-leave")) {
    if (row.classList.contains("voice-member-leave")) {row.remove();continue;}
    clearGreetingRow(row);
    row.classList.remove("voice-member-move");
    row.getAnimations?.().forEach(animation => animation.cancel());
  }
}
function trackVoiceGreetings(next, joins, now, enabled) {
  const active = voiceMemberKeys(next);
  for (const [key,started] of state.voiceGreetings) {
    if (!active.has(key) || !enabled || greetingElapsed(started, now) === null) finishGreeting(key, started);
  }
  if (!enabled) return;
  for (const channel of next) for (const member of channel.members) {
    const key = String(channel.id) + ":" + String(member.id);
    if (!member.bot && joins.has(key) && !state.voiceGreetings.has(key)) {
      state.voiceGreetings.set(key, now);
      setTimeout(() => finishGreeting(key, now), GREETING_MS);
    }
  }
}
function showTab(next) {
  cancelDrag();
  const target = ["voice","insights","settings","owner"].includes(next)&&hasPermission(next)?next:(["voice","insights","settings","owner"].find(hasPermission)||"restricted");
  const previous = state.activeTab;
  if (previous !== target && (previous === "voice" || target === "voice")) stopVoiceMotion();
  state.activeTab = target;
  $("voiceView").hidden = target !== "voice";
  $("insightsView").hidden = target !== "insights";
  $("settingsView").hidden = target !== "settings";
  $("ownerView").hidden = target !== "owner";
  $("restrictedView").hidden = target !== "restricted";
  for (const [id, selected] of [
    ["navVoice", target === "voice"], ["mobileVoice", target === "voice"],
    ["navInsights", target === "insights"], ["mobileInsights", target === "insights"],
    ["navSettings", target === "settings"], ["mobileSettings", target === "settings"],
    ["navOwner", target === "owner"], ["mobileOwner", target === "owner"]
  ]) {
    const button = $(id);
    button.classList.toggle("active", selected);
    if (selected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  if (target === "insights") renderInsights();
  if (target === "settings") renderSettings();
  if (target === "owner") loadOwner();
  if ((target==="voice"||target==="insights") && previous !== target && state.prefs.autoRefresh && !document.hidden && state.loggedIn) refresh();
}

const HISTORY_KEY = "cloudtix.voice.analytics.v2.";
const HISTORY_TTL = 7 * 86400000;
const HISTORY_MINUTE = 60000;
const HISTORY_RANGES = Object.freeze({"1h":3600000,"24h":86400000,"7d":HISTORY_TTL});
function cleanHistory(raw, now) {
  if (!Array.isArray(raw)) return [];
  const byMinute = new Map();
  for (const p of raw.slice(-10081)) {
    if (!Array.isArray(p) || p.length !== 5 || !p.every(Number.isSafeInteger)) continue;
    const [t,people,occupied,total,bots] = p;
    if (t < now-HISTORY_TTL || t > now || people<0 || occupied<0 || total<occupied || bots<0 || people>100000 || total>100000 || bots>100000) continue;
    byMinute.set(Math.floor(t/HISTORY_MINUTE),p);
  }
  return [...byMinute.values()].sort((a,b)=>a[0]-b[0]).slice(-10080);
}
function snapshotCounts(channels) {
  let people=0,bots=0,occupied=0;
  for (const c of channels) {
    if(c.members.length) occupied++;
    for(const m of c.members) {if(m.bot)bots++;else people++;}
  }
  return [people,occupied,channels.length,bots];
}
function appendHistory(points, now, counts) {
  const cutoff=now-HISTORY_TTL;
  const kept=points.filter(p=>p[0]>=cutoff && p[0]<=now);
  const last=kept[kept.length-1];
  if(last && Math.floor(last[0]/HISTORY_MINUTE)===Math.floor(now/HISTORY_MINUTE)) return {points:kept,added:false};
  kept.push([now,...counts]);
  return {points:kept.slice(-10080),added:true};
}
function loadHistory(guildId, now) {
  const id=String(guildId||"");
  if(!/^\d{1,20}$/.test(id)||!state.access?.id)return;
  if(state.analytics.guildId===id)return;
  state.analytics.guildId=id;
  state.analytics.points=[];
  state.analytics.storageOK=true;
  state.analytics.chartSignature="";
  try {state.analytics.points=cleanHistory(JSON.parse(localStorage.getItem(HISTORY_KEY+state.access.id+"."+id)||"[]"),now);}
  catch {state.analytics.storageOK=false;}
}
function recordHistory(now) {
  loadHistory(state.guild?.id,now);
  if(!state.analytics.guildId || state.analytics.guildId!==String(state.guild?.id))return;
  const result=appendHistory(state.analytics.points,now,snapshotCounts(state.channels));
  state.analytics.points=result.points;
  if(result.added){
    try {localStorage.setItem(HISTORY_KEY+state.access?.id+"."+state.analytics.guildId,JSON.stringify(result.points));state.analytics.storageOK=true;}
    catch {state.analytics.storageOK=false;}
  }
}
function historyWindow(points, now, range) {
  const start=now-(HISTORY_RANGES[range]||HISTORY_RANGES["1h"]);
  return points.filter(p=>p[0]>=start && p[0]<=now);
}
function historySeries(points, range, metric) {
  const index=metric==="channels"?2:1;
  const step=range==="7d"?20*HISTORY_MINUTE:range==="24h"?5*HISTORY_MINUTE:HISTORY_MINUTE;
  const segments=[];
  let segment=[],bucket=null,previous=null;
  function flush(){if(bucket){segment.push({t:bucket.t,v:bucket.sum/bucket.n});bucket=null;}}
  for(const p of points){
    if(previous!==null && p[0]-previous>2*HISTORY_MINUTE){flush();if(segment.length)segments.push(segment);segment=[];}
    const key=Math.floor(p[0]/step);
    if(bucket && bucket.key!==key)flush();
    if(!bucket)bucket={key,t:p[0],sum:0,n:0};
    bucket.sum+=p[index];bucket.n++;previous=p[0];
  }
  flush();if(segment.length)segments.push(segment);
  return segments;
}
function statusCounts(humans) {
  const counts=[0,0,0,0];
  for(const m of humans){
    if(m.self_deafened===true||m.server_deafened===true||m.deafened===true)counts[2]++;
    else if(m.self_muted===true||m.server_muted===true||m.muted===true)counts[1]++;
    else if(m.muted===false||(m.self_muted===false&&m.server_muted===false&&m.self_deafened===false&&m.server_deafened===false))counts[0]++;
    else counts[3]++;
  }
  return counts;
}

function svgNode(tag, attrs={},value) {
  const n=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
  if(value!==undefined)n.textContent=String(value);
  return n;
}
function formatHistoryTime(t, range) {
  return new Date(t).toLocaleString("de-DE",range==="7d"?{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}:{hour:"2-digit",minute:"2-digit"});
}
function renderHistoryChart() {
  const analytics=state.analytics;
  const now=Math.floor(Date.now()/HISTORY_MINUTE)*HISTORY_MINUTE+HISTORY_MINUTE-1;
  const range=analytics.range, metric=analytics.metric;
  const points=historyWindow(analytics.points,now,range);
  const index=metric==="channels"?2:1;
  const max=points.length?Math.max(...points.map(p=>p[index])):null;
  const average=points.length?points.reduce((s,p)=>s+p[index],0)/points.length:null;
  text("analyticsPeak",max===null?"—":max);
  text("analyticsAverage",average===null?"—":average.toLocaleString("de-DE",{maximumFractionDigits:1}));
  text("analyticsSamples",points.length.toLocaleString("de-DE"));
  text("analyticsStorage",!analytics.guildId?"Noch keine Messungen":analytics.storageOK?"Lokal gespeichert · bis zu 7 Tage":"Nur in dieser Sitzung · Browserspeicher nicht verfügbar");
  text("analyticsCoverage",points.length?"Erste Messung "+new Date(points[0][0]).toLocaleString("de-DE",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+" · Messabstand ca. 1 Minute":"Verlauf beginnt mit dem ersten erfolgreichen Abruf.");
  const sig=JSON.stringify([range,metric,now,points]);
  if(analytics.chartSignature===sig)return;
  analytics.chartSignature=sig;
  const root=$("analyticsChart"),empty=$("analyticsChartEmpty"),scrub=$("analyticsScrub");
  empty.hidden=points.length>0;
  root.hidden=!points.length;
  scrub.hidden=!points.length;
  root.replaceChildren();
  text("analyticsPoint","—");
  if(!points.length)return;
  const width=760,height=260,left=43,right=18,top=14,bottom=37;
  const plotW=width-left-right,plotH=height-top-bottom;
  const start=now-HISTORY_RANGES[range];
  const ceiling=Math.max(4,Math.ceil(max/4)*4);
  const x=t=>left+Math.max(0,Math.min(1,(t-start)/(now-start)))*plotW;
  const y=v=>top+plotH-Math.max(0,Math.min(1,v/ceiling))*plotH;
  const chart=svgNode("svg",{viewBox:"0 0 "+width+" "+height,role:"img","aria-label":(metric==="channels"?"Belegte Kanäle":"Mitglieder im Talk")+" im gewählten Zeitraum"});
  for(let i=0;i<=4;i++){
    const value=ceiling*i/4,yy=y(value);
    chart.append(svgNode("line",{x1:left,y1:yy,x2:width-right,y2:yy,class:"analytics-gridline"}),svgNode("text",{x:left-9,y:yy+4,"text-anchor":"end",class:"analytics-axis"},value));
  }
  for(let i=0;i<=4;i++){
    const xx=left+plotW*i/4;
    chart.append(svgNode("text",{x:xx,y:height-10,"text-anchor":i===0?"start":i===4?"end":"middle",class:"analytics-axis"},formatHistoryTime(start+(now-start)*i/4,range)));
  }
  for(const seg of historySeries(points,range,metric)){
    if(seg.length===1){chart.append(svgNode("circle",{cx:x(seg[0].t),cy:y(seg[0].v),r:3.5,class:"analytics-dot"}));continue;}
    const path=seg.map((p,i)=>(i?"L":"M")+x(p.t).toFixed(2)+" "+y(p.v).toFixed(2)).join(" ");
    chart.append(svgNode("path",{d:path+" L"+x(seg[seg.length-1].t)+" "+y(0)+" L"+x(seg[0].t)+" "+y(0)+" Z",class:"analytics-area"}));
    chart.append(svgNode("path",{d:path,class:"analytics-line",pathLength:1}));
  }
  const cursor=svgNode("g",{class:"analytics-cursor"});
  const guide=svgNode("line",{y1:top,y2:y(0),class:"analytics-guide"});
  const dot=svgNode("circle",{r:4.5,class:"analytics-cursor-dot"});
  cursor.append(guide,dot);chart.append(cursor);
  const select=i=>{
    const point=points[Math.max(0,Math.min(points.length-1,Number(i)||0))];
    guide.setAttribute("x1",x(point[0]));guide.setAttribute("x2",x(point[0]));
    dot.setAttribute("cx",x(point[0]));dot.setAttribute("cy",y(point[index]));
    text("analyticsPoint",formatHistoryTime(point[0],range)+" · "+point[index]+" "+(metric==="channels"?"belegte Kanäle":"Mitglieder"));
  };
  root.append(chart);
  const input=$("analyticsPointRange");
  input.max=String(points.length-1);input.value=String(points.length-1);
  input.oninput=()=>select(input.value);
  chart.addEventListener("pointermove",e=>{
    const rect=chart.getBoundingClientRect();if(!rect.width)return;
    const target=start+Math.max(0,Math.min(1,((e.clientX-rect.left)*width/rect.width-left)/plotW))*(now-start);
    let lo=0,hi=points.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid][0]<target)lo=mid+1;else hi=mid;}
    if(lo>0&&Math.abs(points[lo-1][0]-target)<Math.abs(points[lo][0]-target))lo--;
    input.value=String(lo);select(lo);
  });
  select(input.value);
}
function insightEntry(label, sub, count, max) {
  const entry=el("div","analytics-bar-row");
  const title=el("div","analytics-bar-label");
  title.append(el("strong","",label),el("small","",sub),el("span","analytics-bar-value",String(count)));
  const bar=el("div","analytics-bar-track");
  const fill=el("div","analytics-bar-fill");
  fill.style.setProperty("--bar-width",(max>0?Math.min(100,100*count/max):0)+"%");
  bar.append(fill);entry.append(title,bar);return entry;
}
function renderInsights() {
  if(!hasPermission("insights"))return;
  const channels=state.channels;
  const humans=channels.flatMap(c=>c.members.filter(m=>!m.bot));
  const [people,occupied,total,bots]=snapshotCounts(channels);
  const mute=humans.filter(m=>m.server_muted===true).length;
  const deafen=humans.filter(m=>m.server_deafened===true).length;
  const selfKnown=humans.every(m=>typeof m.self_muted==="boolean"&&typeof m.self_deafened==="boolean");
  text("insightPeople",people);text("insightActive",occupied);
  text("insightEmpty",total+" Kanäle insgesamt");text("insightMuted",mute);text("insightDeafened",deafen);
  text("insightSelfMute",selfKnown?humans.filter(m=>m.self_muted===true).length:"—");
  text("insightSelfDeaf",selfKnown?humans.filter(m=>m.self_deafened===true).length:"—");
  text("insightGuild",state.guild?.name||"—");text("insightGuildId",state.guild?.id||"—");text("insightTotalChannels",total);
  text("insightBasis",humans.some(m=>m.duration_source==="voice_stats"&&joinedAt(m))?"Voice-Stats / Bot-Beobachtung":humans.some(m=>joinedAt(m))?"Bot-Beobachtung":"Dashboard-Beobachtung");
  text("overviewGuild",state.guild?.name||"CloudTIX Voice");
  text("overviewOccupancy",occupied+"/"+total);
  text("overviewSummary",people+" Mitglieder · "+bots+" Bots");
  text("overviewSync",state.lastUpdated?"Stand "+state.lastUpdated:"Noch keine Daten");
  if(state.activeTab!=="insights"){tickDurations();return;}
  renderHistoryChart();
  // Static live charts update only when their data changes, not on every poll.
  const signature=JSON.stringify(channels.map(c=>[c.id,c.name,c.user_limit,c.members.map(m=>[m.id,m.name,m.avatar,m.bot,m.self_muted,m.server_muted,m.self_deafened,m.server_deafened,m.muted,m.deafened,joinedAt(m)])]));
  if(state.analytics.liveSignature===signature){tickDurations();return;}
  state.analytics.liveSignature=signature;
  const active=channels.filter(c=>c.members.length).sort((a,b)=>b.members.length-a.members.length||a.name.localeCompare(b.name,"de")).slice(0,10);
  const occupancyRoot=$("insightChannels");
  const max=Math.max(1,...active.map(c=>c.members.length));
  occupancyRoot.replaceChildren(...active.map(c=>insightEntry(c.name,c.user_limit?"Limit "+c.user_limit:"Ohne Limit",c.members.length,max)));
  if(!active.length)occupancyRoot.append(el("p","analytics-empty","Aktuell keine belegten Kanäle."));
  const ranking=channels.flatMap(c=>c.members.filter(m=>!m.bot).map(member=>({member,channel:c,start:memberStart(member,c).start}))).sort((a,b)=>(a.start??Infinity)-(b.start??Infinity)).slice(0,10);
  const rankingRoot=$("insightRanking"),fragment=document.createDocumentFragment();
  for(const [i,item] of ranking.entries()){
    const row=el("div","analytics-rank-row"),label=el("div","insight-identity");
    label.append(el("span","label-main",item.member.name),el("span","label-sub",item.channel.name));
    const duration=el("time","row-meta",item.start?elapsedText(item.start):"—");
    if(item.start)duration.dataset.joinedAt=String(item.start);
    row.append(el("span","analytics-rank-number",i+1),avatar(item.member),label,duration);fragment.append(row);
  }
  if(!ranking.length)fragment.append(el("p","analytics-empty","Noch keine aktiven Mitglieder."));
  rankingRoot.replaceChildren(fragment);
  const counts=statusCounts(humans),names=["Mikrofon aktiv","Stumm","Taubgestellt","Unbekannt"];
  const colors=["active","muted","deafened","unknown"];
  const donut=$("analyticsDonut"),ring=svgNode("svg",{viewBox:"0 0 120 120",role:"img","aria-label":"Audio-Status der verbundenen Mitglieder"});
  ring.append(svgNode("circle",{cx:60,cy:60,r:47,fill:"none","stroke-width":12,class:"analytics-ring-track"}));
  let offset=0;
  counts.forEach((value,i)=>{if(!people||!value)return;const share=value/people*100;ring.append(svgNode("circle",{cx:60,cy:60,r:47,fill:"none","stroke-width":12,pathLength:100,"stroke-dasharray":share+" "+(100-share),"stroke-dashoffset":-offset,transform:"rotate(-90 60 60)",class:"analytics-ring "+colors[i]}));offset+=share;});
  ring.append(svgNode("text",{x:60,y:58,"text-anchor":"middle",class:"analytics-ring-number"},people),svgNode("text",{x:60,y:74,"text-anchor":"middle",class:"analytics-ring-caption"},"Mitglieder"));
  donut.replaceChildren(ring);
  const statusRoot=$("insightStatuses");
  statusRoot.replaceChildren(...counts.map((count,i)=>{const row=el("div","analytics-legend-row");row.append(el("span","analytics-swatch "+colors[i]),el("span","",names[i]),el("strong","",count));return row;}));
  tickDurations();
}
function bindAnalytics() {
  $("analyticsRange").addEventListener("change",()=>{const v=$("analyticsRange").value;if(!HISTORY_RANGES[v])return;state.analytics.range=v;renderHistoryChart();});
  $("analyticsMetric").addEventListener("change",()=>{const v=$("analyticsMetric").value;if(!["people","channels"].includes(v))return;state.analytics.metric=v;renderHistoryChart();});
  $("analyticsClear").addEventListener("click",()=>{
    if(!hasPermission("insights")||!state.analytics.guildId)return;
    if(!globalThis.confirm("Lokal gespeicherten Statistikverlauf dieses Servers löschen?"))return;
    try{localStorage.removeItem(HISTORY_KEY+state.access?.id+"."+state.analytics.guildId);}catch{state.analytics.storageOK=false;}
    state.analytics.points=[];state.analytics.chartSignature="";renderHistoryChart();
  });
}
function openMoveDialog(member, channel) {
  const targets = state.channels.filter(c => String(c.id) !== String(channel.id));
  if (!targets.length) return toast("Kein anderer Sprachkanal vorhanden.", true);
  state.moveMember = String(member.id);
  text("moveMemberLabel", member.name + " aus „" + channel.name + "“ verschieben:");
  const select = $("moveTarget");
  const fragment = document.createDocumentFragment();
  for (const target of targets) {
    const option = el("option", "", target.name);
    option.value = String(target.id);
    fragment.append(option);
  }
  select.replaceChildren(fragment);
  $("moveDialog").showModal();
}
function updateSoundboardChannels() {
  const select = $("soundboardChannel");
  // Do not tear down the target selector and sound cards every 4 seconds.
  // Replacing an open native select interrupts clicks and scrolling.
  const signature = state.channels.map(channel => String(channel.id) + ":" + String(channel.name)).join("|");
  if (state.soundboard.channelSignature === signature &&
      state.soundboard.channelId === String(select.value || "")) return;
  state.soundboard.channelSignature = signature;
  const wanted = state.soundboard.channelId || String(select.value || "");
  const fragment = document.createDocumentFragment();
  const placeholder = el("option", "", "Talk wählen");
  placeholder.value = "";
  fragment.append(placeholder);
  for (const channel of state.channels) {
    const option = el("option", "", channel.name);
    option.value = String(channel.id);
    fragment.append(option);
  }
  select.replaceChildren(fragment);
  const known = state.channels.some(c => String(c.id) === wanted);
  const botChannel = String(state.soundboard.botChannelId || "");
  const preferred = known ? wanted : state.channels.some(c => String(c.id) === botChannel)
    ? botChannel : state.channels.find(c => c.members.length > 0)?.id || state.channels[0]?.id || "";
  state.soundboard.channelId = String(preferred);
  select.value = state.soundboard.channelId;
  renderSoundboard();
}
function soundboardSymbol(sound) {
  const name = typeof sound.emoji_name === "string" ? sound.emoji_name.trim() : "";
  const id = String(sound.emoji_id || "");
  const unicode = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(name) ? name : "";
  if (/^[1-9]\d{16,19}$/.test(id)) {
    const img = el("img", "soundboard-custom-emoji");
    img.src = "https://cdn.discordapp.com/emojis/" + id + ".png?size=64";
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => { if (unicode) img.replaceWith(el("span", "soundboard-emoji", unicode)); else img.remove(); };
    return img;
  }
  return unicode ? el("span", "soundboard-emoji", unicode) : null;
}
function updateSoundboardSources(sources) {
  const board = state.soundboard;
  const seen = new Set();
  const valid = Array.isArray(sources) ? sources.filter(source => {
    if (!source || typeof source.name !== "string" || !validSoundScope(String(source.id))) return false;
    const id = String(source.id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0, 500) : [];
  const home = String(state.guild?.id || "");
  if (validSoundSource(home) && !seen.has(home)) {
    valid.unshift({id: home, name: state.guild?.name || "Dieser Server"});
  }
  if (valid.length) {
    board.sources = valid;
    board.sourcesLoaded = true;
  }
  const available = board.sources;
  if (available.length && !available.some(source => String(source.id) === "all")) {
    available.unshift({id: "all", name: "Alle Server (" + available.length + ")"});
  }
  const select = $("soundboardSource");
  const fragment = document.createDocumentFragment();
  for (const source of available) {
    const option = el("option", "", source.name);
    option.value = String(source.id);
    fragment.append(option);
  }
  if (!available.length) {
    const option = el("option", "", "Keine Server geladen");
    option.value = "";
    fragment.append(option);
  }
  select.replaceChildren(fragment);
  const preferred = String(board.sourceId || home);
  board.sourceId = preferred === "all" && available.length ? "all" :
    available.some(x => String(x.id) === preferred) ?
    preferred : String(available.find(x => String(x.id) === home)?.id || available[0]?.id || "");
  select.value = board.sourceId;
}
function favoriteKey(sound, source) {
  return String(source) + ":" + String(sound.id);
}
function isFavorite(sound, source) {
  const key = favoriteKey(sound, source);
  return state.soundboard.favorites.some(f => favoriteKey(f, f.source_guild_id) === key);
}
function toggleSoundFavorite(sound, sourceId) {
  if (!validSoundSource(sourceId)) return;
  const board = state.soundboard;
  const key = favoriteKey(sound, sourceId);
  const index = board.favorites.findIndex(f => favoriteKey(f, f.source_guild_id) === key);
  if (index >= 0) {
    board.favorites.splice(index, 1);
  } else {
    if (board.favorites.length >= 200) return toast("Maximal 200 Favoriten.", true);
    const source = board.sources.find(s => String(s.id) === sourceId);
    const favorite = normalizeFavorite({...sound,
      source_guild_id: sourceId, source_name: source?.name || sound.source_name || ""});
    if (!favorite) return toast("Sound kann nicht als Favorit gespeichert werden.", true);
    board.favorites.push(favorite);
  }
  persistFavorites();
  renderSoundboard();
}
function renderSoundboard() {
  const board = state.soundboard;
  const browse = board.view === "browse";
  $("soundboardFavoritesTab").classList.toggle("active", !browse);
  $("soundboardBrowseTab").classList.toggle("active", browse);
  $("soundboardFavoritesTab").setAttribute("aria-pressed", String(!browse));
  $("soundboardBrowseTab").setAttribute("aria-pressed", String(browse));
  text("favoriteCount", board.favorites.length);
  $("soundboardBrowseTools").hidden = !browse;
  const allButton = $("soundboardAllServers");
  allButton.classList.toggle("active", board.sourceId === "all");
  allButton.setAttribute("aria-pressed", String(board.sourceId === "all"));
  allButton.disabled = !state.loggedIn || board.sourcesLoading || !board.sources.length;
  const root = $("soundboardSounds");
  const fragment = document.createDocumentFragment();
  let sounds = browse ? board.sounds : board.favorites;
  if (browse) {
    const query = $("soundboardSearch").value.trim().toLocaleLowerCase("de");
    if (query) sounds = sounds.filter(sound =>
      sound.name.toLocaleLowerCase("de").includes(query) ||
      String(sound.source_name || "").toLocaleLowerCase("de").includes(query));
  }
  $("soundboardMore").hidden = !browse || sounds.length <= board.visibleLimit;
  const visible = browse ? sounds.slice(0, board.visibleLimit) : sounds;
  if (!state.loggedIn) {
    fragment.append(el("p", "soundboard-empty", "Bitte anmelden."));
  } else if (browse && board.loading && !board.loaded) {
    fragment.append(el("p", "soundboard-empty", "Sounds werden geladen …"));
  } else if (browse && !board.loaded) {
    fragment.append(el("p", "soundboard-empty", board.error ? "Sounds derzeit nicht verfügbar." : "Server auswählen."));
  } else if (!sounds.length) {
    const message = browse ? "Keine Sounds gefunden." : "Noch keine Favoriten. Unter „Alle Sounds“ einen Stern setzen.";
    fragment.append(el("p", "soundboard-empty", message));
  } else {
    for (const sound of visible) {
      // Combined-mode cards use the original sound guild, never the "all"
      // selector value. This also prevents favorites from being misattributed.
      const sourceId = browse && board.sourceId !== "all"
        ? board.sourceId : sound.source_guild_id;
      if (!validSoundSource(sourceId)) continue;
      const active = isFavorite(sound, sourceId);
      const card = el("article", "soundboard-card");
      const canPlay=hasPermission("play_sound");
      const play = el(canPlay?"button":"div", "soundboard-tile"+(canPlay?"":" soundboard-readonly"));
      if(canPlay)play.type = "button";
      const serverName = board.sources.find(s => String(s.id) === sourceId)?.name ||
        sound.source_name || "";
      play.title = "„" + sound.name + "“" + (serverName ? " · " + serverName : "");
      play.setAttribute("aria-label", canPlay?sound.name+" abspielen":sound.name);
      if(canPlay)play.disabled = board.playing || !board.channelId;
      const symbol = soundboardSymbol(sound);
      if (symbol) play.append(symbol);
      play.append(el("span", "soundboard-name", sound.name));
      if (state.prefs.showSourceLabels && serverName) play.append(el("span", "soundboard-source-name", serverName));
      if(canPlay)play.addEventListener("click", () => playSound({...sound, source_guild_id: sourceId}, play));
      const star = el("button", "soundboard-star" + (active ? " active" : ""), active ? "★" : "☆");
      star.type = "button";
      star.title = active ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen";
      star.setAttribute("aria-label", star.title + ": " + sound.name);
      star.setAttribute("aria-pressed", String(active));
      star.addEventListener("click", () => toggleSoundFavorite(sound, sourceId));
      card.append(play, star);
      fragment.append(card);
    }
  }
  root.replaceChildren(fragment);
  root.classList.toggle("is-favorites", !browse);
  $("soundboardReload").disabled = board.sourcesLoading || board.loading || board.playing || !state.loggedIn;
  $("soundboardSource").disabled = !state.loggedIn || board.sourcesLoading || !board.sources.length;
}

async function loadSoundboardSources() {
  if (!hasPermission("soundboard") || state.soundboard.sourcesLoading) return;
  const board = state.soundboard;
  board.sourcesLoading = true;
  board.sourceError = "";
  renderSoundboard();
  try {
    const result = await request("/api/voice?view=sources");
    if (!Array.isArray(result.sources)) throw new Error("Serverliste fehlt.");
    updateSoundboardSources(result.sources);
    board.botChannelId = result.bot_channel_id || null;
    text("soundboardStatus", "");
  } catch (error) {
    board.sourceError = error.message;
    updateSoundboardSources([]);
    text("soundboardStatus", "Serverliste: " + error.message);
  } finally {
    board.sourcesLoading = false;
    renderSoundboard();
  }
}
async function loadSoundboard(force = false) {
  if (!hasPermission("soundboard")) return;
  const board = state.soundboard;
  const source = String(board.sourceId || state.guild?.id || "");
  if (!validSoundScope(source)) {
    board.error = "Sound-Server fehlt.";
    text("soundboardStatus", board.error);
    renderSoundboard();
    return;
  }
  board.sourceId = source;
  const requestId = ++board.requestVersion;
  board.loading = true;
  board.loaded = false;
  board.error = "";
  board.sounds = [];
  board.scannedSources = 0;
  board.totalSources = 0;
  board.unavailableSources = 0;
  board.visibleLimit = 160;
  text("soundboardStatus", "");
  renderSoundboard();
  let cursor = "0";
  try {
    do {
      const query = "/api/voice?view=sounds&source=" + encodeURIComponent(source) +
        (source === "all" ? "&cursor=" + encodeURIComponent(cursor) : "") +
        (force ? "&refresh=1" : "");
      const result = await request(query);
      if (requestId !== board.requestVersion || !state.loggedIn) return;
      if (!Array.isArray(result.sounds)) throw new Error("Ungültige Soundliste.");
      if (!board.sourcesLoaded && Array.isArray(result.sources)) updateSoundboardSources(result.sources);
      const items = result.sounds.filter(sound => sound && typeof sound.name === "string" &&
        /^[1-9]\d{0,19}$/.test(String(sound.id)) &&
        (source !== "all" || validSoundSource(sound.source_guild_id)));
      board.sounds.push(...items);
      board.loaded = true;
      board.error = "";
      board.botChannelId = result.bot_channel_id || board.botChannelId;
      updateSoundboardChannels();
      if (source !== "all") {
        text("soundboardStatus", "");
        break;
      }
      board.scannedSources = Math.max(board.scannedSources, Number(result.scanned_sources) || 0);
      board.totalSources = Math.max(board.totalSources, Number(result.total_sources) || 0);
      board.unavailableSources += Number(result.unavailable_sources) || 0;
      const summary = board.sounds.length + " Sounds · " +
        board.scannedSources + "/" + board.totalSources + " Server" +
        (board.unavailableSources ? " · " + board.unavailableSources + " nicht erreichbar" : "");
      text("soundboardStatus", summary);
      renderSoundboard();
      const next = result.next_cursor;
      if (next === null || next === undefined || next === "") break;
      if (!/^(0|[1-9]\d{0,3})$/.test(String(next)) ||
          Number(next) <= Number(cursor) || Number(next) > 5000) {
        throw new Error("Ungültige Antwort beim Laden weiterer Server.");
      }
      cursor = String(next);
    } while (true);
  } catch (error) {
    if (requestId !== board.requestVersion) return;
    board.error = error.message;
    text("soundboardStatus", board.sounds.length ?
      board.sounds.length + " Sounds geladen · weitere Server: " + error.message : error.message);
  } finally {
    if (requestId === board.requestVersion) {
      board.loading = false;
      renderSoundboard();
    }
  }
}

function switchSoundboardView(next) {
  const board = state.soundboard;
  board.view = next === "browse" ? "browse" : "favorites";
  text("soundboardStatus", board.view === "browse" ? board.error : board.sourceError);
  renderSoundboard();
  if (board.view === "browse" && !board.loaded && !board.loading) loadSoundboard();
}
async function playSound(sound, tile = null) {
  const board = state.soundboard;
  if (!hasPermission("play_sound") || board.playing || !board.channelId) return;
  const source = String(sound.source_guild_id || board.sourceId || "");
  if (!validSoundSource(source)) return toast("Sound-Server nicht gefunden.", true);
  // Animate only this tile; rebuilding the entire sound grid causes an unwanted flicker.
  board.playing = true;
  if (tile) {
    tile.classList.remove("sound-activated");
    void tile.offsetWidth;
    tile.classList.add("sound-activated");
    tile.setAttribute("aria-busy", "true");
  }
  text("soundboardStatus", sound.name);
  try {
    const result = await request("/api/voice", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({action: "play_sound", sound_id: String(sound.id),
        source_guild_id: source, channel_id: board.channelId})
    });
    board.botChannelId = result.bot_channel_id || board.channelId;
    text("soundboardStatus", "");
    toast(sound.name, "sound", sound);
  } catch (error) {
    text("soundboardStatus", error.message);
    toast(error.message, true);
  } finally {
    board.playing = false;
    if (tile) {
      tile.removeAttribute("aria-busy");
      setTimeout(() => tile.classList.remove("sound-activated"), 700);
    }
  }
}

function currentChannelSettings() {
  return state.channels.find(channel => String(channel.id) === state.channelSettingsId);
}
function syncChannelLimit() {
  const unlimited = $("channelUnlimited").getAttribute("aria-pressed") === "true";
  $("channelLimitRange").disabled = unlimited;
  const number = Number($("channelLimitRange").value);
  text("channelLimitPreview", unlimited ? "Unbegrenzt" : number + " Personen");
  $("channelLimitRange").style.setProperty("--range-progress",
    (100 * (number - 1) / 98) + "%");
}
function openChannelSettings(channel) {
  if(!hasPermission("channel_limit")&&!hasPermission("channel_status"))return;
  state.channelSettingsId = String(channel.id);
  text("channelSettingsTitle", channel.name);
  text("channelCurrentLimit", channel.user_limit
    ? "Aktuell: " + channel.user_limit + " Personen" : "Aktuell: unbegrenzt");
  const limit = Number(channel.user_limit) || 0;
  $("channelLimitRange").value = String(limit > 0 ? limit : 25);
  $("channelUnlimited").setAttribute("aria-pressed", String(limit === 0));
  $("channelStatusInput").value = String(channel.status || "");
  text("channelCurrentStatus", channel.status_known
    ? (channel.status || "Kein Status gesetzt")
    : "Status wird von Discord geladen …");
  text("channelSettingsError", "");
  syncChannelLimit();
  $("channelSettingsDialog").showModal();
  $("channelSettingsClose").focus();
}
async function saveChannelSettings(action) {
  if (!Object.hasOwn(ACCESS_ACTIONS,action)||!hasPermission(ACCESS_ACTIONS[action])||state.channelSettingsBusy) return;
  const channel = currentChannelSettings();
  if (!channel) return;
  const data = {action, channel_id: String(channel.id)};
  if (action === "set_limit") {
    data.user_limit = $("channelUnlimited").getAttribute("aria-pressed") === "true"
      ? 0 : Number($("channelLimitRange").value);
  } else if (action === "set_status") {
    data.status = $("channelStatusInput").value.trim();
    if (!data.status || Array.from(data.status).length > 500) {
      text("channelSettingsError", "Der Status muss 1 bis 500 Zeichen haben.");
      return;
    }
  }
  state.channelSettingsBusy = true;
  for (const id of ["channelLimitSave", "channelStatusSave", "channelStatusClear"]) {
    $(id).disabled = true;
  }
  text("channelSettingsError", "");
  try {
    const result = await request("/api/voice", {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });
    if (action === "set_limit") {
      channel.user_limit = result.user_limit;
      text("channelCurrentLimit", result.user_limit
        ? "Aktuell: " + result.user_limit + " Personen" : "Aktuell: unbegrenzt");
    } else {
      channel.status = result.status || "";
      channel.status_known = true;
      $("channelStatusInput").value = channel.status;
      text("channelCurrentStatus", channel.status || "Kein Status gesetzt");
    }
    render();
    toast(action === "set_limit" ? "Nutzerlimit aktualisiert." :
      action === "clear_status" ? "Kanalstatus gelöscht." : "Kanalstatus gespeichert.", "success");
  } catch (error) {
    text("channelSettingsError", error.message);
  } finally {
    state.channelSettingsBusy = false;
    for (const id of ["channelLimitSave", "channelStatusSave", "channelStatusClear"]) {
      $(id).disabled = false;
    }
  }
}

function confirmDisconnect(member) {
  state.disconnectMember = String(member.id);
  text("disconnectMemberLabel", member.name);
  $("disconnectDialog").showModal();
}


/** Voice-state badges are read-only; moderation actions remain separate controls. */
function memberVoiceStatuses(member) {
  const selfMute = member.self_muted === true;
  const selfDeaf = member.self_deafened === true;
  const serverMute = member.server_muted === true;
  const serverDeaf = member.server_deafened === true;
  const statuses = [];
  if (selfMute || selfDeaf || serverMute || serverDeaf) {
    const labels = [];
    if (selfMute) labels.push("Mikrofon selbst stummgeschaltet");
    if (selfDeaf) labels.push("Mikrofon durch Selbst-Taubstellung deaktiviert");
    if (serverMute) labels.push("Serverseitig stummgeschaltet");
    if (serverDeaf) labels.push("Mikrofon durch Server-Taubstellung deaktiviert");
    statuses.push({icon: "microphoneOff", label: labels.join(" · "), server: serverMute || serverDeaf});
  }
  if (selfDeaf || serverDeaf) {
    const labels = [];
    if (selfDeaf) labels.push("Selbst taubgestellt");
    if (serverDeaf) labels.push("Serverseitig taubgestellt");
    statuses.push({icon: "headphonesOff", label: labels.join(" · "), server: serverDeaf});
  }
  return statuses;
}

function voiceStatusChanges(previous, next, hasBaseline) {
  const updates = new Map();
  if (!hasBaseline) return updates;
  const prior = new Map();
  for (const channel of previous) for (const member of channel.members || []) {
    prior.set(String(channel.id) + ":" + String(member.id), member);
  }
  const keys = ["self_muted", "self_deafened", "server_muted", "server_deafened"];
  for (const channel of next) for (const member of channel.members || []) {
    const key = String(channel.id) + ":" + String(member.id);
    const before = prior.get(key);
    if (!before) continue;
    if (keys.some(field => (before[field] === true) !== (member[field] === true))) {
      updates.set(key, {before: {...before}});
    }
  }
  return updates;
}

function memberStatusIcons(member, motion = null) {
  const statuses = memberVoiceStatuses(member);
  const previous = motion ? memberVoiceStatuses(motion.before) : statuses;
  if (!statuses.length && !previous.length) return null;
  const group = el("span", "member-state-icons");
  group.setAttribute("aria-label", statuses.map(status => status.label).join("; "));
  for (const kind of ["microphoneOff", "headphonesOff"]) {
    const status = statuses.find(item => item.icon === kind);
    const before = previous.find(item => item.icon === kind);
    if (!status && !before) continue;
    const icon = el("span", "member-state-icon" + ((status || before).server ? " server-state" : "") + (!status ? " voice-state-exit" : ""));
    icon.title = status?.label || "";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = audioIcon(kind === "microphoneOff" ? "microphone" : "headphones", Boolean(status), Boolean(before));
    if (!status) {
      icon.addEventListener("animationend", event => { if (event.target === icon) icon.remove(); });
      setTimeout(() => icon.remove(), 550);
    }
    group.append(icon);
  }
  return group;
}


/** Discord voice-list changes, independent of changes to the display filters. */
function voiceMemberKeys(channels) {
  const keys = new Set();
  for (const channel of channels) {
    for (const member of channel.members || []) {
      keys.add(String(channel.id) + ":" + String(member.id));
    }
  }
  return keys;
}
function voiceMembershipChanges(previous, next, hasBaseline) {
  const entering = new Set(), leaving = new Set();
  const joining = new Set(), moving = new Set();
  if (!hasBaseline) return {entering, leaving, joining, moving};
  const oldKeys = voiceMemberKeys(previous), newKeys = voiceMemberKeys(next);
  const alreadyHere = new Set(previous.flatMap(ch => (ch.members || []).map(m => String(m.id))));
  for (const key of newKeys) {
    if (oldKeys.has(key)) continue;
    entering.add(key);
    // Moving within this server is not a new join: don't show a false welcome.
    if (alreadyHere.has(key.slice(key.indexOf(":") + 1))) moving.add(key);
    else joining.add(key);
  }
  for (const key of oldKeys) if (!newKeys.has(key)) leaving.add(key);
  return {entering, leaving, joining, moving};
}
/** Remove event handlers from visual exit copies by cloning nodes, not by keeping live buttons. */
function motionGhost(node, className) {
  const ghost = node.cloneNode(true);
  ghost.classList.add(className);
  clearGreetingRow(ghost);
  ghost.setAttribute("aria-hidden", "true");
  for (const button of ghost.querySelectorAll("button")) {
    button.disabled = true;
    button.tabIndex = -1;
  }
  return ghost;
}

function memberRow(member, channel) {
  const voiceKey = String(channel.id) + ":" + String(member.id);
  const joining = state.voiceJoining.has(voiceKey);
  const moving = state.voiceMoving.has(voiceKey);
  const elapsedGreeting = state.activeTab === "voice" && !document.hidden && state.prefs.motion && state.prefs.joinGreeting &&
    !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ? greetingElapsed(state.voiceGreetings.get(voiceKey), Date.now()) : null;
  const greetingActive = elapsedGreeting !== null;
  const row = el("div", "member-row" + (member.bot ? " is-bot" : "") +
    (joining ? " voice-member-enter" : moving ? " voice-member-move" : "") +
    (greetingActive ? " voice-greeting-active" : ""));
  if (greetingActive) {
    row.dataset.greetingKey = voiceKey;
    row.style.setProperty("--greeting-elapsed", "-" + elapsedGreeting + "ms");
  }
  row.dataset.memberId = String(member.id);
  if (state.pending.has(String(member.id))) row.setAttribute("aria-busy", "true");
  const handle = el(hasPermission("move")?"button":"div", "member-drag");
  handle.type = "button";
  handle.dataset.focusKey = "drag";
  if(hasPermission("move")){handle.title = "Gedrückt halten und in einen anderen Sprachkanal ziehen";handle.setAttribute("aria-label", member.name + " per Drag-and-Drop verschieben");}
  handle.append(avatar(member));
  const names = el("span", "member-ident");
  const sub = el("span", "member-presence");
  sub.append(el("span", "online-dot"));
  const elapsed = el("time", "member-time", "—");
  const observation = hasPermission("talk_times")?memberStart(member, channel):{start:null,source:"unknown"};
  if (state.prefs.showTimes && observation.start) {
    elapsed.dataset.joinedAt = String(observation.start);
    elapsed.textContent = elapsedText(observation.start);
  } else elapsed.classList.add("unknown-time");
  elapsed.title = observation.source === "voice_stats"
    ? "Live-Zeit aus aktivierter Voice-Stats-Erfassung"
    : observation.source === "dashboard" ? "Zeit seit erster Anzeige in diesem Browser, nicht seit Discord-Beitritt"
    : "Live-Zeit seit Bot-Beobachtung, nicht die ursprüngliche Discord-Beitrittszeit";
  elapsed.setAttribute("aria-label", "Talkdauer");
  if (state.prefs.showTimes&&hasPermission("talk_times")) sub.append(elapsed);
  const nameLine = el("span", "member-name-line");
  nameLine.append(el("span", "member-name", member.name || "Unbekannt"));
  if (greetingActive) {
    const greeting = el("span", "member-join-greeting");
    greeting.setAttribute("aria-hidden", "true");
    greeting.append(el("span", "member-join-text", (member.name || "Jemand") + " ist beigetreten"),
      el("span", "member-join-wave", "👋"));
    nameLine.append(greeting);
  }
  const motion = state.voiceStatusMotion.get(voiceKey);
  // A greeting owns the name line. Its status badges use current data without
  // a conflicting audio animation, then appear when the greeting expires.
  const statusIcons = hasPermission("status_icons") ? memberStatusIcons(member, greetingActive ? null : motion) : null;
  if (statusIcons) {
    if (greetingActive) statusIcons.setAttribute("aria-hidden", "true");
    nameLine.append(statusIcons);
  }
  names.append(nameLine, sub);
  if (member.username && member.username !== member.name) names.append(el("span", "member-username", "@" + member.username));
  handle.append(names);
  handle.addEventListener("pointerdown", event => beginDrag(event, handle, member, channel));
  handle.addEventListener("pointermove", dragMove);
  handle.addEventListener("pointerup", dragEnd);
  handle.addEventListener("pointercancel", cancelDrag);
  handle.addEventListener("lostpointercapture", event => {
    if (state.drag && state.drag.pointerId === event.pointerId) cancelDrag();
  });
  handle.addEventListener("dragstart", event => event.preventDefault());
  handle.addEventListener("contextmenu", event => event.preventDefault());
  row.append(handle);

  const actions = el("div", "member-actions");
  // Keep action controls visually active during optimistic API updates.
  // A second request for the same member is blocked inside runAction(). 
  const disabled = member.bot;
  const muted = member.server_muted === true;
  const deafened = member.server_deafened === true;
  actions.append(
    quickAction(muted ? "microphoneOff" : "microphone",
      muted ? "Server-Mute aufheben" : "Server-Mute aktivieren",
      muted, false, disabled, () => runAction(muted ? "unmute" : "mute", member.id), motion ? motion.before.server_muted === true : muted),
    quickAction(deafened ? "headphonesOff" : "headphones",
      deafened ? "Server-Deafen aufheben" : "Server-Deafen aktivieren",
      deafened, false, disabled, () => runAction(deafened ? "undeafen" : "deafen", member.id), motion ? motion.before.server_deafened === true : deafened),
    quickAction("move", member.name + " in anderen Sprachkanal verschieben",
      false, false, disabled, () => openMoveDialog(member, channel)),
    quickAction("hangup", member.name + " aus dem Talk trennen",
      false, true, disabled, () => {
        if (state.prefs.confirmDisconnect) confirmDisconnect(member);
        else runAction("disconnect", member.id);
      })
  );
  row.append(actions);
  return row;
}
function render() {
  const root = $("channels");
  const fragment = document.createDocumentFragment();
  const focused = document.activeElement;
  const focusedRow = focused?.closest?.(".member-row");
  const focusedChannel = focused?.closest?.(".channel");
  const focusKey = focused?.dataset?.focusKey;
  const oldCards = typeof root.querySelectorAll === "function"
    ? Array.from(root.querySelectorAll(".channel[data-channel-id]")) : [];
  const departing = [];
  const movingFrom = new Map();
  if (state.voiceMoving.size) {
    for (const card of oldCards) {
      for (const row of card.querySelectorAll(".member-row[data-member-id]")) {
        const id = String(row.dataset.memberId);
        if ([...state.voiceMoving].some(key => key.endsWith(":" + id)) && typeof row.getBoundingClientRect === "function") {
          movingFrom.set(id, row.getBoundingClientRect());
        }
      }
    }
  }
  if (state.voiceLeaving.size) {
    for (const card of oldCards) {
      const channelId = card.dataset.channelId;
      const rows = Array.from(card.querySelectorAll(".member-row[data-member-id]"));
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!state.voiceLeaving.has(channelId + ":" + row.dataset.memberId)) continue;
        const ghost = motionGhost(row, "voice-member-leave");
        ghost.style.setProperty("--voice-row-height", Math.ceil(row.getBoundingClientRect().height || 64) + "px");
        departing.push({channelId, position: i, ghost});
      }
    }
  }
  const lists = new Map();
  text("channelsTotal", state.channels.length);
  text("channelBadge", state.channels.length);
  text("membersTotal", state.channels.reduce((sum, channel) => sum + channel.members.length, 0));
  updateSidebar();
  text("guildName", state.guild?.name ? state.guild.name + " · Echtzeitübersicht" :
    "Verbindung zum Discord-Server herstellen");

  const search = $("memberSearch").value.trim().toLocaleLowerCase("de");
  const selectedSort = $("channelSort").value;
  const visibleChannels = state.channels.filter(ch =>
    (state.prefs.showEmpty || ch.members.length > 0) &&
    (!search || ch.name.toLocaleLowerCase("de").includes(search) ||
    ch.members.some(member => (member.name || "").toLocaleLowerCase("de").includes(search) ||
      (member.username || "").toLocaleLowerCase("de").includes(search))));
  if (selectedSort === "activity") visibleChannels.sort((a,b) => b.members.length - a.members.length);
  if (selectedSort === "name") visibleChannels.sort((a,b) => a.name.localeCompare(b.name, "de"));
  if (selectedSort === "duration") visibleChannels.sort((a,b) => {
    const oldest = ch => Math.min(...ch.members.map(m => memberStart(m, ch).start).filter(Boolean), Infinity);
    return oldest(a) - oldest(b);
  });
  for (const channel of visibleChannels) {
    const card = el("article", "channel");
    card.dataset.channelId = String(channel.id);
    const head = el("div", "channel-head");
    const ident = el("div", "channel-ident");
    const voiceIcon = el("span");
    voiceIcon.innerHTML = ICON.voice;
    const info = el("div", "name-group");
    info.append(el("strong", "", channel.name),
      el("small", "", channel.category || "Sprachkanal"));
    ident.append(voiceIcon, info);
    const amount = el("span", "channel-count", channel.members.length + (channel.user_limit ? "/" + channel.user_limit : "") + " im Talk");
    const oldest = Math.min(...channel.members.map(m => memberStart(m, channel).start).filter(Boolean), Infinity);
    if (hasPermission("talk_times")&&state.prefs.showChannelTimes && Number.isFinite(oldest)) {
      const since = el("time", "channel-live-time", elapsedText(oldest));
      since.dataset.joinedAt = String(oldest);
      since.title = "Älteste aktuell beobachtete Verbindung in diesem Kanal";
      info.append(since);
    }
    const tools = el("div", "channel-head-tools");
    const menu = el("button", "channel-more");
    menu.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
    menu.dataset.focusKey = "channel-menu";
    menu.setAttribute("aria-haspopup", "dialog");
    menu.type = "button";
    menu.title = "Kanal-Einstellungen";
    menu.setAttribute("aria-label", "Einstellungen für " + channel.name);
    menu.addEventListener("click", () => openChannelSettings(channel));
    tools.append(amount);
    if(hasPermission("channel_limit")||hasPermission("channel_status"))tools.append(menu);
    const statusValue = channel.status_known ? String(channel.status || "") : "";
    const status = el("span", "channel-status-display" + (statusValue ? " has-status" : ""),
      statusValue || (channel.status_known ? "Kein Status" : "Status wird geladen …"));
    status.title = statusValue || "Voice-Kanalstatus";
    if (statusValue || !channel.status_known) info.append(status);
    head.append(ident, tools);
    card.append(head);
    const members = el("div", "member-list");
    const visibleMembers = channel.members.filter(member => state.prefs.showBots || !member.bot);
    if (!visibleMembers.length) members.append(el("div", "empty-channel", channel.members.length ? "Bots ausgeblendet" : "Keine Mitglieder verbunden"));
    for (const member of visibleMembers) members.append(memberRow(member, channel));
    card.append(members);
    lists.set(String(channel.id), members);
    fragment.append(card);
  }
  if (!visibleChannels.length) {
    const empty = el("div", "placeholder");
    empty.append(el("span", "placeholder-icon", "◖))"),
      el("strong", "", search ? "Keine Treffer gefunden" : "Keine Sprachkanäle gefunden"),
      el("small", "", "Sobald CloudTIX Zugriff hat, erscheinen sie hier."));
    fragment.append(empty);
  }
  root.replaceChildren(fragment);
  if (focusKey && focusedChannel && typeof root.querySelectorAll === "function") {
    const replacement = Array.from(root.querySelectorAll("[data-focus-key]")).find(node =>
      node.dataset.focusKey === focusKey &&
      node.closest(".channel")?.dataset.channelId === focusedChannel.dataset.channelId &&
      node.closest(".member-row")?.dataset.memberId === focusedRow?.dataset.memberId);
    replacement?.focus({preventScroll:true});
  }
  // FLIP: the member visibly travels from the previous channel to the new one.
  // No blur/filter is applied; fallback CSS covers browsers without Web Animations.
  if (movingFrom.size && state.prefs.motion && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches && typeof root.querySelectorAll === "function") {
    for (const row of root.querySelectorAll(".member-row.voice-member-move")) {
      const before = movingFrom.get(String(row.dataset.memberId));
      if (!before || typeof row.getBoundingClientRect !== "function") continue;
      const after = row.getBoundingClientRect();
      if (typeof row.animate !== "function") continue;
      row.classList.remove("voice-member-move");
      row.animate([
        {transform: "translate3d(" + (before.left - after.left) + "px," +
          (before.top - after.top) + "px,0) scale(.98)", opacity: .75},
        {transform: "translate3d(0,0,0) scale(1)", opacity: 1}
      ], {duration: 480, easing: "cubic-bezier(.2,.85,.2,1)"});
    }
  }
  for (const {channelId, position, ghost} of departing) {
    const list = lists.get(channelId);
    if (!list) continue;
    list.insertBefore(ghost, list.children[position] || null);
    ghost.addEventListener("animationend", () => ghost.remove(), {once: true});
    setTimeout(() => ghost.remove(), 450);
  }
  // Only real voice updates animate: an unrelated click or refresh must not replay enter motion.
  state.voiceEntering.clear();
  state.voiceLeaving.clear();
  state.voiceJoining.clear();
  state.voiceMoving.clear();
  state.voiceStatusMotion.clear();
  updateSoundboardChannels();
  renderInsights();
}
function updateMember(memberId, key, value) {
  for (const channel of state.channels) {
    const member = channel.members.find(m => String(m.id) === String(memberId));
    if (member) { member[key] = value; return; }
  }
}
async function runAction(action, memberId, channelId = null) {
  if(!Object.hasOwn(ACCESS_ACTIONS,action)||!hasPermission(ACCESS_ACTIONS[action]))return;
  const id = String(memberId);
  if (state.pending.has(id)) return;
  const toggle = {
    mute: ["server_muted", true], unmute: ["server_muted", false],
    deafen: ["server_deafened", true], undeafen: ["server_deafened", false]
  }[action];
  const member = state.channels.flatMap(c => c.members).find(m => String(m.id) === id);
  const oldValue = toggle && member ? member[toggle[0]] : undefined;
  state.pending.add(id);
  let motionStarted = 0;
  if (toggle && member) {
    const channel = state.channels.find(c => c.members.includes(member));
    if (channel && oldValue !== toggle[1]) {
      state.voiceStatusMotion.set(String(channel.id) + ":" + id, {before: {...member}});
      motionStarted = Date.now();
    }
    updateMember(id, toggle[0], toggle[1]); // Immediate red/white feedback.
  }
  render();
  try {
    await request("/api/voice", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({action, member_id: id, channel_id: channelId ? String(channelId) : null})
    });
    const label = {
      mute: "Server-Mute aktiviert.",
      unmute: "Server-Mute aufgehoben.",
      deafen: "Server-Deafen aktiviert.",
      undeafen: "Server-Deafen aufgehoben.",
      disconnect: "Mitglied aus dem Talk getrennt.",
      move: "Mitglied verschoben."
    }[action];
    const tone = {mute: "warning", unmute: "success", deafen: "warning",
      undeafen: "success", disconnect: "danger", move: "info"}[action] || "success";
    toast(label || "Aktion ausgeführt.", tone);
  } catch (error) {
    if (toggle) {
      const current = state.channels.flatMap(c => c.members).find(m => String(m.id) === id);
      const channel = state.channels.find(c => c.members.includes(current));
      if (current && channel) {
        state.voiceStatusMotion.set(String(channel.id) + ":" + id, {before: {...current}});
        motionStarted = Date.now();
      }
      updateMember(id, toggle[0], oldValue);
      render();
    }
    toast(error.message, true);
  } finally {
    // Do not tear down the SVG while a fast response is still animating it.
    const remaining = motionStarted ? 440 - (Date.now() - motionStarted) : 0;
    if (remaining > 0 && state.prefs.motion && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      await new Promise(resolve => setTimeout(resolve, remaining));
    }
    state.pending.delete(id);
    render();
    await refresh();
  }
}
function beginDrag(event, handle, member, channel) {
  if (!hasPermission("move") || !state.prefs.dragEnabled || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0) ||
      member.bot || state.pending.has(String(member.id))) return;
  cancelDrag();
  const drag = {
    pointerId: event.pointerId, handle, member, channel,
    initialX: event.clientX, initialY: event.clientY,
    x: event.clientX, y: event.clientY,
    active: false, target: null, timer: null, ghost: null
  };
  state.drag = drag;
  try { handle.setPointerCapture(event.pointerId); } catch { /* pointer ended */ }
  drag.timer = setTimeout(() => activateDrag(drag), 290);
}
function activateDrag(drag) {
  if (state.drag !== drag) return;
  drag.active = true;
  const ghost = el("div", "drag-ghost");
  const symbol = el("span");
  symbol.innerHTML = ICON.voice;
  ghost.append(symbol, el("strong", "", drag.member.name || "Mitglied"));
  drag.ghost = ghost;
  document.body.append(ghost);
  document.body.classList.add("dragging");
  drag.handle.closest(".member-row")?.classList.add("drag-source");
  positionDrag(drag);
}
function positionDrag(drag) {
  if (!drag.ghost) return;
  drag.ghost.style.left = drag.x + "px";
  drag.ghost.style.top = drag.y + "px";
  document.querySelectorAll(".channel.drop").forEach(node => node.classList.remove("drop"));
  const target = document.elementFromPoint(drag.x, drag.y)?.closest(".channel");
  if (target && target.dataset.channelId !== String(drag.channel.id)) {
    target.classList.add("drop");
    drag.target = target.dataset.channelId;
  } else drag.target = null;
}
function dragMove(event) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.active) {
    const distance = Math.hypot(drag.x - drag.initialX, drag.y - drag.initialY);
    // Holding is intentional on touch; small movement never opens a menu.
    if (distance > 10) {
      if (event.pointerType === "mouse") activateDrag(drag);
      else cancelDrag();
    }
    return;
  }
  event.preventDefault();
  positionDrag(drag);
}
function dragEnd(event) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const active = drag.active;
  const target = drag.target;
  const memberId = drag.member.id;
  cancelDrag();
  if (active) {
    event.preventDefault();
    if (target) runAction("move", memberId, target);
  }
}
function cancelDrag() {
  const drag = state.drag;
  if (!drag) return;
  clearTimeout(drag.timer);
  drag.ghost?.remove();
  drag.handle.closest(".member-row")?.classList.remove("drag-source");
  document.body.classList.remove("dragging");
  document.querySelectorAll(".channel.drop").forEach(node => node.classList.remove("drop"));
  state.drag = null;
  try {
    if (drag.handle.hasPointerCapture(drag.pointerId)) drag.handle.releasePointerCapture(drag.pointerId);
  } catch { /* already released */ }
}
async function refresh() {
  if (!state.loggedIn || !mayReadVoice() || state.refreshing || state.drag || state.pending.size || state.channelSettingsBusy ||
      Date.now() < (state.refreshBackoffUntil || 0)) return;
  state.refreshing = true;
  const requestEpoch = state.voiceViewEpoch;
  state.lastRefreshAt = Date.now();
  if (!state.channels.length) loading();
  try {
    const result = await request("/api/voice");
    if (!Array.isArray(result.channels)) throw new Error("Bot-Antwort ohne Sprachkanäle.");
    if (!state.loggedIn || state.drag || state.pending.size || state.channelSettingsBusy) return; // Interaction began during fetch.
    const nextChannels = result.channels.filter(c => c && Array.isArray(c.members));
    const animate = voiceMotionAllowed(state, requestEpoch, document.hidden);
    const changes = voiceMembershipChanges(state.channels, nextChannels, state.voiceSeen && animate);
    state.voiceStatusMotion = voiceStatusChanges(state.channels, nextChannels, state.voiceSeen && animate);
    const canGreet = state.activeTab === "voice" && !document.hidden && state.prefs.motion && state.prefs.joinGreeting &&
      !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    trackVoiceGreetings(nextChannels, changes.joining, Date.now(), canGreet);
    // A snapshot taken while away is baseline data, never a welcome event.
    if (state.activeTab === "voice" && !document.hidden && requestEpoch === state.voiceViewEpoch) state.suppressNextVoiceMotion = false;
    state.voiceEntering = changes.entering;
    state.voiceLeaving = changes.leaving;
    state.voiceJoining = changes.joining;
    state.voiceMoving = changes.moving;
    const unchanged = state.voiceSeen && JSON.stringify(state.channels) === JSON.stringify(nextChannels);
    state.voiceSeen = true;
    state.channels = nextChannels;
    observeMissingStarts();
    state.guild = result.guild || null;
    if(hasPermission("insights"))recordHistory(Date.now());
    const syncTime = new Date().toLocaleTimeString("de-DE", {hour: "2-digit", minute: "2-digit", second: "2-digit"});
    text("updated", "Stand " + syncTime);
    state.lastUpdated = syncTime;
    text("settingsUpdated", syncTime);
    text("insightUpdated", syncTime);
    state.voiceError = "";
    state.refreshFailures = 0;
    state.refreshBackoffUntil = 0;
    syncPreferenceStatus();
    updateSidebar();
    connected(true);
    notice("");
    if (!unchanged) render();
    else if (state.activeTab === "insights") renderInsights();
  } catch (error) {
    state.voiceError = error.message;
    state.refreshFailures = (state.refreshFailures || 0) + 1;
    const delay = Math.min(60000, 2000 * 2 ** Math.min(state.refreshFailures - 1, 5));
    state.refreshBackoffUntil = Date.now() + Math.max(delay, error.httpStatus === 429 ? 5000 : 0, error.retryAfterMs || 0);
    connected(false);
    notice(error.message);
    if (error.httpStatus===401) {state.loggedIn=false;loginScreen(true);location.replace(PUBLIC_HOME);}
    else if(error.httpStatus===403)checkAccess();
  } finally {
    state.refreshing = false;
  }
}
function shouldAutoRefresh(snapshot, hidden, now) {
  return snapshot.loggedIn && (!snapshot.access || snapshot.access.permissions?.voice===true || snapshot.access.permissions?.insights===true) && !hidden && snapshot.prefs.autoRefresh &&
    (!snapshot.prefs.refreshOnlyVoice || snapshot.activeTab === "voice") &&
    !snapshot.refreshing && !snapshot.drag && !snapshot.pending.size && !snapshot.channelSettingsBusy &&
    now >= (snapshot.refreshBackoffUntil || 0) &&
    now - snapshot.lastRefreshAt >= snapshot.prefs.interval * 1000;
}
async function begin(){
 await checkInitialSession();
 setInterval(()=>{if(shouldAutoRefresh(state,document.hidden,Date.now()))refresh();},250);
 setInterval(checkAccess,15000);
}
for (const id of ["navVoice", "mobileVoice"]) $(id).addEventListener("click", () => showTab("voice"));
for (const id of ["navInsights", "mobileInsights"]) $(id).addEventListener("click", () => showTab("insights"));
for (const id of ["navSettings", "mobileSettings"]) $(id).addEventListener("click", () => showTab("settings"));

$("soundboardSource").addEventListener("change", () => {
  const board = state.soundboard;
  board.sourceId = String($("soundboardSource").value);
  board.sounds = [];
  board.loaded = false;
  board.error = "";
  board.requestVersion++;
  board.loading = false;
  board.visibleLimit = 160;
  $("soundboardSearch").value = "";
  switchSoundboardView("browse");
});
$("soundboardAllServers").addEventListener("click", () => {
  const board = state.soundboard;
  if (!board.sources.length) return;
  board.sourceId = "all";
  $("soundboardSource").value = "all";
  board.sounds = [];
  board.loaded = false;
  board.error = "";
  board.requestVersion++;
  board.loading = false;
  board.visibleLimit = 160;
  $("soundboardSearch").value = "";
  switchSoundboardView("browse");
});
$("soundboardMore").addEventListener("click", () => {
  state.soundboard.visibleLimit += 160;
  renderSoundboard();
});
$("soundboardFavoritesTab").addEventListener("click", () => switchSoundboardView("favorites"));
$("soundboardBrowseTab").addEventListener("click", () => switchSoundboardView("browse"));
$("soundboardSearch").addEventListener("input", () => {
  state.soundboard.visibleLimit = 160;
  renderSoundboard();
});
$("channelSettingsClose").addEventListener("click", () => {
  $("channelSettingsDialog").close();
});
$("channelSettingsDialog").addEventListener("close", () => {
  const id = state.channelSettingsId;
  state.channelSettingsId = null;
  Array.from($("channels").querySelectorAll(".channel")).find(card => card.dataset.channelId === id)?.querySelector(".channel-more")?.focus({preventScroll:true});
});
$("channelUnlimited").addEventListener("click", () => {
  const button = $("channelUnlimited");
  button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
  syncChannelLimit();
});
$("channelLimitRange").addEventListener("input", () => {
  $("channelUnlimited").setAttribute("aria-pressed", "false");
  syncChannelLimit();
});
$("channelLimitSave").addEventListener("click", () => void saveChannelSettings("set_limit"));
$("channelStatusSave").addEventListener("click", () => void saveChannelSettings("set_status"));
$("channelStatusClear").addEventListener("click", () => void saveChannelSettings("clear_status"));

$("createChannelOpen").addEventListener("click", () => {
  if(!hasPermission("create_channel"))return;
  $("createChannelName").value = "";
  $("createChannelLimit").value = "0";
  text("createChannelError", "");
  $("createChannelDialog").showModal();
  $("createChannelName").focus();
});
$("createChannelCancel").addEventListener("click", () => $("createChannelDialog").close());
$("createChannelForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!hasPermission("create_channel") || state.creatingChannel) return;
  const name = $("createChannelName").value.trim();
  const userLimit = Number($("createChannelLimit").value);
  if (!name || name.length > 60 || !Number.isSafeInteger(userLimit) ||
      userLimit < 0 || userLimit > 99) {
    text("createChannelError", "Name oder Limit ungültig.");
    return;
  }
  state.creatingChannel = true;
  $("createChannelSubmit").disabled = true;
  text("createChannelError", "");
  try {
    const result = await request("/api/voice", {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({action: "create_channel", name, user_limit: userLimit})
    });
    $("createChannelDialog").close();
    toast("Kanal erstellt: " + (result.channel?.name || name), "success");
    await refresh();
  } catch (error) {
    text("createChannelError", error.message);
  } finally {
    state.creatingChannel = false;
    $("createChannelSubmit").disabled = false;
  }
});
$("disconnectCancel").addEventListener("click", () => {
  state.disconnectMember = null;
  $("disconnectDialog").close();
});
$("disconnectForm").addEventListener("submit", event => {
  event.preventDefault();
  const memberId = state.disconnectMember;
  state.disconnectMember = null;
  $("disconnectDialog").close();
  if (memberId) runAction("disconnect", memberId);
});

$("soundboardChannel").addEventListener("change", () => {
  state.soundboard.channelId = $("soundboardChannel").value;
  renderSoundboard();
});
$("soundboardReload").addEventListener("click", async () => {
  await loadSoundboardSources();
  if (state.soundboard.view === "browse") await loadSoundboard(true);
});
$("soundboardJump").addEventListener("click", () => {
  $("soundboardHeading").scrollIntoView({behavior: "smooth", block: "start"});
});
$("moveCancel").addEventListener("click", () => {
  state.moveMember = null;
  $("moveDialog").close();
});
$("moveForm").addEventListener("submit", event => {
  event.preventDefault();
  const memberId = state.moveMember;
  const channelId = $("moveTarget").value;
  $("moveDialog").close();
  state.moveMember = null;
  if (memberId && state.channels.some(c => String(c.id) === channelId)) runAction("move", memberId, channelId);
});

$("memberSearch").addEventListener("input", render);
$("channelSort").addEventListener("change", render);
// Update running clocks every second, independent of the four-second API refresh.
setInterval(() => { if (state.loggedIn && !document.hidden) tickDurations(); }, 1000);

$("logout").addEventListener("click", async () => {
  cancelDrag();$("logout").disabled=true;
  try {await request("/api/auth",{method:"DELETE"});state.loggedIn=false;loginScreen(true);location.reload();}
  catch(e){toast(e.message,true);$("logout").disabled=false;}
});
$("refresh").addEventListener("click", () => refresh());
document.addEventListener("visibilitychange", () => {
  stopVoiceMotion();
  if (!document.hidden)checkAccess();
  if (!document.hidden && state.loggedIn && state.prefs.autoRefresh && state.prefs.refreshOnFocus && (!state.prefs.refreshOnlyVoice || state.activeTab === "voice")) refresh();
});
bindSettings();
bindAnalytics();
bindAccess();
renderSettings();
updateSidebar();
updateSoundboardSources([]);
renderSoundboard();
begin();
