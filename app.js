"use strict";
const $ = (id) => document.getElementById(id);
let state = { channels:[], guild:null, selected:null, busy:false, loggedIn:false };
let timer;
let gesture = null;
function text(id,value){$(id).textContent=String(value)}
function safeAvatar(url){
  try { const u=new URL(url);return u.protocol==="https:" && u.hostname==="cdn.discordapp.com" ? u.href : ""; } catch {return "";}
}
function el(tag,klass,content){
  const node=document.createElement(tag);
  if(klass) node.className=klass;
  if(content!==undefined) node.textContent=String(content);
  return node;
}
async function api(path,opts={}){
  const response=await fetch(path,{credentials:"same-origin",cache:"no-store",...opts});
  let body;try{body=await response.json()}catch{body={error:"Ungültige Serverantwort."}}
  if(!response.ok)throw new Error(body.error||"Serverfehler "+response.status);
  return body;
}
function message(msg){text("notice",msg)}
function toast(msg){text("toast",msg);$("toast").classList.add("visible");clearTimeout(timer);timer=setTimeout(()=>$("toast").classList.remove("visible"),2800)}
function logInScreen(show){$("authScreen").classList.toggle("hidden",!show);if(show)$("password").focus()}
function setStatus(ok){text("connection",ok?"Verbunden":"Offline");text("bridgeLabel",ok?"Live verbunden":"Nicht verbunden")}
function render(){
  const root=$("channels");root.replaceChildren();
  text("channelsTotal",state.channels.length);text("channelBadge",state.channels.length);
  text("membersTotal",state.channels.reduce((n,ch)=>n+ch.members.length,0));
  for(const channel of state.channels){
    const card=el("article","channel");card.dataset.channelId=String(channel.id);
    const head=el("div","channel-title");
    const name=el("strong");name.append(el("span","", "◖)) "),document.createTextNode(channel.name));
    head.append(name,el("small","",channel.members.length+" online"));card.append(head);
    const list=el("div","member-list");
    if(!channel.members.length)list.append(el("div","empty","Hier ist gerade niemand."));
    for(const member of channel.members){
      const item=el("div","member");item.tabIndex=0;item.setAttribute("role","button");
      item.setAttribute("aria-label",member.name+" verwalten");
      item.dataset.memberId=String(member.id);
      const avatar=safeAvatar(member.avatar);
      if(avatar){const img=el("img");img.className="avatar";img.src=avatar;img.alt="";img.loading="lazy";item.append(img)}
      else item.append(el("span","avatar-letter",String(member.name||"?").slice(0,1).toUpperCase()));
      const info=el("div","member-info");info.append(el("strong","",member.name),el("small","",member.username||"Mitglied"));
      const flag=el("span","member-icon"+(member.muted?" muted":""),
        member.deafened?"⌁":member.muted?"◉":"⋮");
      item.append(info,flag);
      item.addEventListener("click",()=>{if(!suppressClick)openMember(member,channel)});
      item.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openMember(member,channel)}});
      item.addEventListener("pointerdown",event=>startHold(event,item,member,channel));
      item.addEventListener("pointermove",onHoldMove);item.addEventListener("pointerup",onHoldEnd);
      item.addEventListener("pointercancel",cancelHold);
      item.addEventListener("contextmenu",event=>{event.preventDefault();openMember(member,channel)});
      list.append(item);
    }
    card.append(list);root.append(card);
  }
}
let suppressClick=false;
function startHold(event,item,member,channel){
  if(event.button!==0 || state.busy)return;
  cancelHold();const pointerId=event.pointerId;
  try { item.setPointerCapture(pointerId); } catch { /* pointer ended */ }
  gesture={item,member,channel,pointerId,x:event.clientX,y:event.clientY,active:false,target:null};
  gesture.hold=setTimeout(()=>{
    if(!gesture||gesture.pointerId!==pointerId)return;
    gesture.active=true;
    const ghost=item.cloneNode(true);ghost.classList.add("ghost");
    ghost.style.left=gesture.x+"px";ghost.style.top=gesture.y+"px";
    document.body.append(ghost);gesture.ghost=ghost;
    item.style.opacity=".4";
  },340);
}
function onHoldMove(event){
  if(!gesture||gesture.pointerId!==event.pointerId)return;
  if(!gesture.active){
    if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>9)cancelHold();
    return;
  }
  event.preventDefault();gesture.ghost.style.left=event.clientX+"px";gesture.ghost.style.top=event.clientY+"px";
  document.querySelectorAll(".channel.drop").forEach(node=>node.classList.remove("drop"));
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(".channel");
  if(target && target.dataset.channelId!==String(gesture.channel.id)){
    target.classList.add("drop");gesture.target=target.dataset.channelId;
  }else gesture.target=null;
}
async function onHoldEnd(event){
  if(!gesture||gesture.pointerId!==event.pointerId)return;
  const current=gesture;const wasActive=current.active;const target=current.target;
  cancelHold();if(wasActive){
    suppressClick=true;setTimeout(()=>{suppressClick=false},0);
    if(target)await runAction("move",current.member.id,target);
    else openMember(current.member,current.channel);
  }
}
function cancelHold(){
  if(!gesture)return;
  clearTimeout(gesture.hold);if(gesture.ghost)gesture.ghost.remove();
  gesture.item.style.opacity="";document.querySelectorAll(".channel.drop").forEach(node=>node.classList.remove("drop"));
  gesture=null;
}
function openMember(member,channel){
  state.selected={member,channel};text("dialogName",member.name);text("dialogChannel",channel.name);text("dialogError","");
  $("dialogAvatar").src=safeAvatar(member.avatar)||"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='52' height='52'%3E%3Crect width='52' height='52' fill='%23383a3f'/%3E%3C/svg%3E";
  const select=$("targetChannel");select.replaceChildren();
  state.channels.filter(c=>String(c.id)!==String(channel.id)).forEach(c=>{
    const option=el("option","",c.name);option.value=String(c.id);select.append(option);
  });
  $("move").disabled=select.options.length===0;
  text("mute",member.server_muted?"Server-Mute aufheben":"Serverseitig stummschalten");
  $("memberDialog").showModal();
}
async function runAction(action,memberId,channelId){
  if(state.busy)return;
  state.busy=true;try{
    await api("/api/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,member_id:String(memberId),channel_id:channelId?String(channelId):null})});
    toast(action==="move"?"Mitglied verschoben.":action==="disconnect"?"Mitglied entfernt.":"Stummschaltung geändert.");
    if($("memberDialog").open)$("memberDialog").close();
    await refresh();
  }catch(error){text("dialogError",error.message);toast(error.message)}
  finally{state.busy=false}
}
async function refresh(){
  if(!state.loggedIn)return;
  try{
    const result=await api("/api/voice");
    if(!Array.isArray(result.channels))throw new Error("Bot-Antwort ohne Kanäle.");
    state.channels=result.channels.filter(c=>c&&Array.isArray(c.members));
    state.guild=result.guild;
    text("updated","Zuletzt: "+new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));
    setStatus(true);message("");render();
  }catch(error){
    setStatus(false);message(error.message);
    if(error.message==="Bitte anmelden."){state.loggedIn=false;logInScreen(true)}
  }
}
async function start(){
  try{const result=await api("/api/auth");state.loggedIn=result.authenticated;logInScreen(!result.authenticated);
    if(!result.configured)text("authError","Der Zugang wurde noch nicht in Vercel konfiguriert.");
    if(result.authenticated)await refresh();
  }catch{logInScreen(true);text("authError","Website-Backend ist gerade nicht erreichbar.")}
  setInterval(()=>{if(state.loggedIn && !document.hidden && !state.busy)refresh()},4000);
}
$("authForm").addEventListener("submit",async event=>{
  event.preventDefault();text("authError","");
  try{await api("/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("password").value})});
    $("password").value="";state.loggedIn=true;logInScreen(false);await refresh();
  }catch(error){text("authError",error.message)}
});
$("logout").addEventListener("click",async()=>{await api("/api/auth",{method:"DELETE"}).catch(()=>{});state.loggedIn=false;state.channels=[];render();setStatus(false);logInScreen(true)});
$("refresh").addEventListener("click",refresh);
$("dialogClose").addEventListener("click",()=>$("memberDialog").close());
$("move").addEventListener("click",()=>{if(state.selected)runAction("move",state.selected.member.id,$("targetChannel").value)});
$("mute").addEventListener("click",()=>{if(state.selected)runAction(state.selected.member.server_muted?"unmute":"mute",state.selected.member.id)});
$("disconnect").addEventListener("click",()=>{if(state.selected && confirm(state.selected.member.name+" wirklich aus dem Talk entfernen?"))runAction("disconnect",state.selected.member.id)});
document.addEventListener("visibilitychange",()=>{if(!document.hidden && state.loggedIn)refresh()});
start();
