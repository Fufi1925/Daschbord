import {randomBytes,createHash,timingSafeEqual} from "node:crypto";
import {ALL_PERMISSIONS,normalizePermissions} from "./_permissions.js";
export const HOME="https://cloudtix.vercel.app";
const PREFIX="ct:voice:v2:";
const SESSION_TTL=7*86400;
const ID=/^[1-9]\d{16,19}$/;
export const validId=id=>typeof id==="string"&&ID.test(id);
export const random=()=>randomBytes(32).toString("base64url");
export const hash=s=>createHash("sha256").update(String(s)).digest("hex");
export const equal=(a,b)=>{if(typeof a!=="string"||typeof b!=="string")return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export const ownerId=()=>String(process.env.VOICE_OWNER_ID||"");
export const configured=()=>validId(ownerId())&&!!(process.env.VOICE_DISCORD_CLIENT_ID&&process.env.VOICE_DISCORD_CLIENT_SECRET&&process.env.VOICE_REDIS_REST_URL&&process.env.VOICE_REDIS_REST_TOKEN&&process.env.VOICE_PUBLIC_ORIGIN);
export function origin(){const u=new URL(process.env.VOICE_PUBLIC_ORIGIN);if(u.protocol!=="https:"||u.pathname!=="/"||u.search||u.hash||u.username||u.password)throw Error("Invalid origin");return u.origin;}
export async function redis(...cmd){
 const u=new URL(process.env.VOICE_REDIS_REST_URL);
 if(u.protocol!=="https:"||u.username||u.password)throw Error("Invalid store");
 const r=await fetch(u.href,{method:"POST",headers:{authorization:"Bearer "+process.env.VOICE_REDIS_REST_TOKEN,"content-type":"application/json"},body:JSON.stringify(cmd),cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error("Access store unavailable");
 const data=await r.json();if(data.error)throw Error("Access store unavailable");return data.result;
}
export const key=(kind,id)=>PREFIX+kind+":"+id;
export function getCookie(req,name){return String(req.headers.cookie||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(name+"="))?.slice(name.length+1)||"";}
export function setCookie(res,name,value,ttl,sameSite="Strict"){
 const existing=res.getHeader("Set-Cookie")||[];
 res.setHeader("Set-Cookie",[...(Array.isArray(existing)?existing:[existing]),name+"="+value+"; Path=/; Max-Age="+ttl+"; HttpOnly; Secure; SameSite="+sameSite]);
}
export const tokenOK=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{43}$/.test(s);
export async function readJson(k){const raw=await redis("GET",k);return raw?JSON.parse(raw):null;}
export async function putJson(k,value,ttl){return redis("SET",k,JSON.stringify(value),...(ttl?["EX",ttl]:[]));}
export async function grants(id){
 if(!validId(id))return null;
 if(id===ownerId())return {owner:true,permissions:ALL_PERMISSIONS};
 const raw=await redis("HGET",key("acl","users"),id);
 if(!raw)return null;
 const row=JSON.parse(raw);
 if(row.id!==id)return null;
 return {owner:false,permissions:normalizePermissions(row.permissions)};
}
export async function session(req){
 if(!configured())return null;
 const token=getCookie(req,"ct_voice_v2");if(!tokenOK(token))return null;
 const data=await readJson(key("session",hash(token)));if(!data||!validId(data.id))return null;
 const grant=await grants(data.id);if(!grant)return null;
 return {id:data.id,name:data.name||"",...grant};
}
export async function issue(res,user){
 const token=random();await putJson(key("session",hash(token)),{id:user.id,name:String(user.name||"").slice(0,100)},SESSION_TTL);
 setCookie(res,"ct_voice_v2",token,SESSION_TTL);
}
export async function logout(req,res){
 const token=getCookie(req,"ct_voice_v2");if(tokenOK(token)&&configured())await redis("DEL",key("session",hash(token)));
 setCookie(res,"ct_voice_v2","",0);
 setCookie(res,"ct_voice_session","",0);
}
export async function listGrants(){
 const raw=await redis("HGETALL",key("acl","users"));
 const rows=Array.isArray(raw)?raw.filter((_,i)=>i%2===1):Object.values(raw||{});
 return rows.map(v=>JSON.parse(v)).filter(v=>validId(v.id)&&v.id!==ownerId()).map(v=>({id:v.id,name:String(v.name||""),permissions:normalizePermissions(v.permissions)}));
}
export async function saveGrant(id,name,p){
 if(!validId(id)||id===ownerId())throw Error("Invalid target");
 const entry={id,name:String(name||id).slice(0,100),permissions:normalizePermissions(p)};
 await redis("HSET",key("acl","users"),id,JSON.stringify(entry));return entry;
}
export async function removeGrant(id){
 if(!validId(id)||id===ownerId())throw Error("Invalid target");
 await redis("HDEL",key("acl","users"),id);
}
