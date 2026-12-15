import {checkOrigin,json,voiceReady} from "./_core.js";
import {session,validId,ownerId,listGrants,saveGrant,removeGrant} from "./_access.js";
import {PERMISSIONS} from "./_permissions.js";
import {cloudtixRequest} from "./_bridge.js";
export default async function handler(req,res){
 try{
  const actor=await session(req);
  if(!actor)return json(res,401,{error:"Bitte anmelden."});
  if(!actor.owner||actor.id!==ownerId())return json(res,403,{error:"Nur der Owner hat Zugriff."});
  if(req.method!=="GET"&&!checkOrigin(req))return json(res,403,{error:"Ungültige Herkunft."});
  if(req.method==="GET"&&typeof req.query?.q==="string"){
   const q=req.query.q.trim().replace(/^@/,"").slice(0,100);
   if(q.length<2)return json(res,200,{members:[]});
   if(!voiceReady())return json(res,503,{error:"Bot-Verbindung fehlt."});
   const result=await cloudtixRequest("/api/v1/moderation/"+process.env.VOICE_GUILD_ID+"/members/search?"+new URLSearchParams({q,limit:"25"}),"GET","");
   if(result.status!==200||!Array.isArray(result.value?.members))return json(res,502,{error:"Mitgliedersuche derzeit nicht verfügbar."});
   return json(res,200,{members:result.value.members.filter(m=>validId(m.id)&&!m.bot&&m.id!==ownerId()).map(m=>({id:m.id,name:String(m.display_name||m.name||m.id).slice(0,100),username:String(m.name||"").slice(0,100),avatar:m.avatar||""}))});
  }
  if(req.method==="GET")return json(res,200,{entries:await listGrants(),permissions:PERMISSIONS});
  if(req.method==="PUT"){
   const {id,name,permissions}=req.body||{};
   if(!validId(id)||id===ownerId()||!permissions||typeof permissions!=="object"||Array.isArray(permissions))return json(res,400,{error:"Ungültige Freigabe."});
   return json(res,200,{entry:await saveGrant(id,name,permissions)});
  }
  if(req.method==="DELETE"){
   const id=req.body?.id;
   if(!validId(id)||id===ownerId())return json(res,400,{error:"Ungültiger Nutzer."});
   await removeGrant(id);return json(res,200,{ok:true});
  }
  return json(res,405,{error:"Methode nicht erlaubt."});
 }catch{return json(res,503,{error:"Zugriffsverwaltung vorübergehend nicht verfügbar."});}
}
