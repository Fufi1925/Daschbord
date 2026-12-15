"use strict";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const challenge=query.get("id")||"";
let busy=false;
function status(message){$("pairMessage").textContent=message;}
function apiErrorMessage(body,status){
 const candidates=[body?.error?.message,body?.error?.detail,body?.error,body?.message,body?.detail];
 const msg=candidates.find(v=>typeof v==="string"&&v.trim()&&v!=="[object Object]");
 const code=typeof body?.error?.code==="string"?body.error.code:"";
 if(status===429||/rate.?limit|too_many/i.test(code))return "Zu viele Anmeldeanfragen. Bitte versuche es in einer Minute erneut.";
 if(status===403&&!msg)return "Diese Anfrage wurde aus Sicherheitsgründen abgelehnt.";
 return msg?msg.trim().slice(0,240):"Serverfehler ("+status+"). Bitte erneut versuchen.";
}
async function call(op,method="GET",payload={}){
 const response=await fetch("/api/auth?op="+encodeURIComponent(op),{method,credentials:"same-origin",cache:"no-store",headers:method==="POST"?{"Content-Type":"application/json"}:{},...(method==="POST"?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(15000)});
 let body;
 try{body=await response.json();}catch{body=null;}
 if(!response.ok)throw Error(apiErrorMessage(body,response.status));
 if(!body||typeof body!=="object")throw Error("Ungültige Serverantwort.");
 return body;
}
async function initialize(){
 if(query.get("result")==="confirm"){
  try{const data=await call("confirm");$("pairTitle").textContent="Anmeldung bestätigen";$("pairAccount").textContent="Angemeldet als "+data.name;status("Überprüfe, welches Gerät du freigibst.");$("pairConfirm").hidden=false;}
  catch(e){status(e.message);}
 }else if(/^[A-Za-z0-9_-]{43}$/.test(challenge)){
  status("Vergleiche den Code auf dem Bildschirm, den du selbst verbinden möchtest.");$("pairForm").hidden=false;
 }else{status("Dieser Anmeldevorgang ist abgelaufen. Öffne CloudTIX Voice erneut.");}
}
$("pairForm").addEventListener("submit",async e=>{
 e.preventDefault();if(busy)return;busy=true;$("pairContinue").disabled=true;status("Code wird geprüft …");
 try{
  const result=await call("authorize","POST",{id:challenge,code:$("pairCode").value.trim()});
  const url=new URL(result.url);if(url.origin!=="https://discord.com"||url.pathname!=="/oauth2/authorize")throw Error("Ungültige Anmeldung.");
  location.assign(url.href);
 }catch(e){status(e.message);}
 finally{busy=false;$("pairContinue").disabled=false;}
});
$("pairApprove").addEventListener("click",async()=>{
 if(busy)return;busy=true;$("pairApprove").disabled=true;
 try{
  const result=await call("confirm","POST");
  if(result.redirect){location.replace("https://cloudtix.vercel.app");return;}
  if(!result.ok)throw Error("Freigabe fehlgeschlagen.");
  $("pairConfirm").hidden=true;$("pairTitle").textContent="Gerät verbunden";status("Die Anmeldung wurde bestätigt. Du kannst diese Seite schließen.");
 }catch(e){status(e.message);}
 finally{busy=false;$("pairApprove").disabled=false;}
});
initialize();
