import QRCode from "qrcode";
import {randomInt} from "node:crypto";
import {checkOrigin,json} from "./_core.js";
import {HOME,configured,origin,random,hash,equal,store,readJson,putJson,takeJson,getCookie,setCookie,tokenOK,grants,session,issue,logout,validId} from "./_access.js";
const TTL=300;
const redirect=(res,url)=>{res.setHeader("Cache-Control","no-store");res.setHeader("Location",url);return res.status(303).end();};
const fail=(res,status,message)=>json(res,status,{error:message});
function body(req){return req.body&&typeof req.body==="object"?req.body:{};}
function oauthURL(state){
 const params=new URLSearchParams({client_id:process.env.VOICE_DISCORD_CLIENT_ID,redirect_uri:origin()+"/api/auth?op=callback",response_type:"code",scope:"identify",state,prompt:"consent"});
 return "https://discord.com/oauth2/authorize?"+params;
}
async function startOAuth(res,pair){
 const state=random();await putJson("oauth",hash(state),{pair:pair||null});
 setCookie(res,"ct_voice_oauth",state,TTL,"Lax");return oauthURL(state);
}
// Only a pending, still-valid challenge can be finalized. Atomic transition.
async function finalize(id,verifier,decision,user){
 return await store("finalize",{id,verifier,decision,user})===true;
}
async function identity(code){
 const r=await fetch("https://discord.com/api/v10/oauth2/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:process.env.VOICE_DISCORD_CLIENT_ID,client_secret:process.env.VOICE_DISCORD_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:origin()+"/api/auth?op=callback"}),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error("OAuth failed");
 const token=await r.json();if(typeof token.access_token!=="string")throw Error("OAuth failed");
 const me=await fetch("https://discord.com/api/v10/users/@me",{headers:{authorization:"Bearer "+token.access_token},signal:AbortSignal.timeout(10000)});
 if(!me.ok)throw Error("Identity failed");const u=await me.json();if(!validId(u.id))throw Error("Identity failed");
 return {id:u.id,name:String(u.global_name||u.username||u.id).slice(0,100)};
}
export default async function handler(req,res){
 const op=typeof req.query?.op==="string"?req.query.op:"";
 try{
  if(req.method==="GET"&&!op){
   const ready=configured();const user=ready?await session(req):null;
   return json(res,200,{configured:ready,authenticated:!!user,user});
  }
  if(req.method==="DELETE"){
   if(!checkOrigin(req))return fail(res,403,"Ungültige Herkunft.");
   await logout(req,res);return json(res,200,{ok:true});
  }
  if(!configured())return fail(res,503,"Discord-Anmeldung ist noch nicht eingerichtet.");
  if(req.method==="POST"&&!checkOrigin(req))return fail(res,403,"Ungültige Herkunft.");
  if(req.method==="POST"&&op==="pair"){
   const id=random(),secret=random(),code=String(randomInt(100000,1000000));
   await putJson("pair",id,{verifier:hash(secret),code:hash(code)});
   setCookie(res,"ct_voice_pair",id+"."+secret,TTL);
   const url=origin()+"/pair.html?id="+id;
   const qr=await QRCode.toDataURL(url,{errorCorrectionLevel:"M",margin:3,width:260,color:{dark:"#151619",light:"#ffffff"}});
   return json(res,200,{qr,url,code,expiresIn:TTL});
  }
  if(req.method==="POST"&&op==="authorize"){
   const {id,code}=body(req);
   if(!tokenOK(id)||typeof code!=="string"||!/^\d{6}$/.test(code))return fail(res,400,"Ungültiger Kopplungscode.");
   const result=await store("attempt",{id,code:hash(code)});
   if(result?.status==="expired")return fail(res,410,"Dieser QR-Code ist abgelaufen.");
   if(result?.status==="limited")return fail(res,429,"Zu viele Versuche. Erstelle einen neuen QR-Code.");
   if(result?.status!=="ok")return fail(res,403,"Der Code stimmt nicht.");
   return json(res,200,{url:await startOAuth(res,{id,verifier:result.verifier})});
  }
  if(req.method==="POST"&&op==="direct")return json(res,200,{url:await startOAuth(res,null)});
  if(req.method==="GET"&&op==="callback"){
   const supplied=req.query.state,stored=getCookie(req,"ct_voice_oauth");
   setCookie(res,"ct_voice_oauth","",0,"Lax");
   if(!tokenOK(supplied)||!equal(stored,supplied))return redirect(res,origin()+"/pair.html?result=expired");
   const ctx=await takeJson("oauth",hash(supplied));
   if(!ctx||typeof req.query.code!=="string"||req.query.code.length>1024)return redirect(res,origin()+"/pair.html?result=expired");
   const user=await identity(req.query.code);
   if(!await grants(user.id)){
    if(ctx.pair)await finalize(ctx.pair.id,ctx.pair.verifier,"denied");
    return redirect(res,HOME);
   }
   if(!ctx.pair){await issue(res,user);return redirect(res,origin()+"/");}
   const confirm=random();await putJson("confirm",hash(confirm),{pair:ctx.pair,user});
   setCookie(res,"ct_voice_confirm",confirm,TTL,"Lax");
   return redirect(res,origin()+"/pair.html?result=confirm");
  }
  if(req.method==="GET"&&op==="confirm"){
   const token=getCookie(req,"ct_voice_confirm");const ctx=tokenOK(token)?await readJson("confirm",hash(token)):null;
   if(!ctx)return fail(res,410,"Bestätigung abgelaufen.");
   return json(res,200,{name:ctx.user.name});
  }
  if(req.method==="POST"&&op==="confirm"){
   const token=getCookie(req,"ct_voice_confirm");
   const ctx=tokenOK(token)?await takeJson("confirm",hash(token)):null;
   setCookie(res,"ct_voice_confirm","",0,"Lax");
   if(!ctx)return fail(res,410,"Bestätigung abgelaufen.");
   if(!await grants(ctx.user.id)){await finalize(ctx.pair.id,ctx.pair.verifier,"denied");return json(res,200,{redirect:HOME});}
   if(!await finalize(ctx.pair.id,ctx.pair.verifier,"approved",ctx.user))return fail(res,410,"Dieser QR-Code ist abgelaufen.");
   return json(res,200,{ok:true});
  }
  if(req.method==="POST"&&op==="poll"){
   const [id,secret]=getCookie(req,"ct_voice_pair").split(".");
   if(!tokenOK(id)||!tokenOK(secret))return json(res,200,{status:"expired"});
   const p=await readJson("pair",id);
   if(!p||!equal(p.verifier,hash(secret)))return json(res,200,{status:"expired"});
   if(p.status==="pending")return json(res,200,{status:"pending"});
   // Consume exactly once, bound to the browser's secret.
   const done=await store("consume_pair",{id,verifier:hash(secret)});
   setCookie(res,"ct_voice_pair","",0);
   if(!done||done.status==="pending")return json(res,200,{status:"expired"});
   if(done.status==="denied"||!done.user||!await grants(done.user.id))return json(res,200,{status:"denied",redirect:HOME});
   await issue(res,done.user);return json(res,200,{status:"approved"});
  }
  return fail(res,405,"Methode nicht erlaubt.");
 }catch{return fail(res,503,"Anmeldung vorübergehend nicht verfügbar.");}
}
