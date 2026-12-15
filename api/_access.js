import {randomBytes,createHash,timingSafeEqual} from "node:crypto";
import {normalizePermissions} from "./_permissions.js";
import {voiceReady} from "./_core.js";
import {cloudtixRequest} from "./_bridge.js";
export const HOME="https://cloudtix.vercel.app";
const SESSION_TTL=7*86400;
const ID=/^[1-9]\d{16,19}$/;
export const validId=id=>typeof id==="string"&&ID.test(id)&&BigInt(id)<(1n<<64n);
export const random=()=>randomBytes(32).toString("base64url");
export const hash=s=>createHash("sha256").update(String(s)).digest("hex");
export const equal=(a,b)=>{if(typeof a!=="string"||typeof b!=="string")return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export const ownerId=()=>String(process.env.VOICE_OWNER_ID||"");
export const configured=()=>validId(ownerId())&&voiceReady()&&!!(process.env.VOICE_DISCORD_CLIENT_ID&&process.env.VOICE_DISCORD_CLIENT_SECRET&&process.env.VOICE_PUBLIC_ORIGIN);
export function origin(){const u=new URL(process.env.VOICE_PUBLIC_ORIGIN);if(u.protocol!=="https:"||u.pathname!=="/"||u.search||u.hash||u.username||u.password)throw Error("Invalid origin");return u.origin;}
export async function store(op,fields={}){
 if(!voiceReady())throw Error("Access store unavailable");
 const path="/api/v1/personal-voice/"+process.env.VOICE_GUILD_ID+"/auth-store";
 const reply=await cloudtixRequest(path,"POST",JSON.stringify({...fields,op}));
 if(reply.status!==200||!reply.value||!Object.hasOwn(reply.value,"result"))throw Error("Access store unavailable");
 return reply.value.result;
}
export function getCookie(req,name){return String(req.headers.cookie||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(name+"="))?.slice(name.length+1)||"";}
export function setCookie(res,name,value,ttl,sameSite="Strict"){
 const existing=res.getHeader("Set-Cookie")||[];
 res.setHeader("Set-Cookie",[...(Array.isArray(existing)?existing:[existing]),name+"="+value+"; Path=/; Max-Age="+ttl+"; HttpOnly; Secure; SameSite="+sameSite]);
}
export const tokenOK=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{43}$/.test(s);
export const readJson=(kind,id)=>store("read",{kind,id});
export const putJson=(kind,id,value)=>store("put",{kind,id,value});
export const takeJson=(kind,id)=>store("take",{kind,id});
export async function grants(id){
 if(!validId(id))return null;
 return store("grant",{id});
}
export async function session(req){
 if(!configured())return null;
 const token=getCookie(req,"ct_voice_v2");if(!tokenOK(token))return null;
 const data=await store("session",{id:hash(token)});
 if(!data||!validId(data.id))return null;
 return {id:data.id,name:data.name||"",owner:data.id===ownerId()&&data.owner===true,permissions:normalizePermissions(data.permissions)};
}
export async function issue(res,user){
 const token=random();await putJson("session",hash(token),{id:user.id,name:String(user.name||"").slice(0,100)});
 setCookie(res,"ct_voice_v2",token,SESSION_TTL);
}
export async function logout(req,res){
 const token=getCookie(req,"ct_voice_v2");if(tokenOK(token)&&configured())await store("delete_session",{id:hash(token)});
 setCookie(res,"ct_voice_v2","",0);
 setCookie(res,"ct_voice_session","",0);
}
export async function listGrants(){
 const rows=await store("list_grants");
 if(!Array.isArray(rows))throw Error("Invalid access list");
 return rows.filter(v=>validId(v.id)&&v.id!==ownerId()).map(v=>({id:v.id,name:String(v.name||""),permissions:normalizePermissions(v.permissions)}));
}
export async function saveGrant(id,name,p){
 if(!validId(id)||id===ownerId())throw Error("Invalid target");
 return store("save_grant",{id,name:String(name||id).slice(0,100),permissions:normalizePermissions(p)});
}
export async function removeGrant(id){
 if(!validId(id)||id===ownerId())throw Error("Invalid target");
 await store("remove_grant",{id});
}
