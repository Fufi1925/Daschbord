import { authenticated, voiceReady, checkOrigin, assertion, apiOrigin, json } from "./_core.js";
const snowflake = /^[1-9]\d{16,19}$/;
const actions = new Set(["move","mute","unmute","disconnect"]);
export default async function handler(req,res) {
  if (!authenticated(req)) return json(res,401,{error:"Bitte anmelden."});
  if (!["GET","POST"].includes(req.method)) return json(res,405,{error:"Methode nicht erlaubt."});
  if (req.method === "POST" && !checkOrigin(req)) return json(res,403,{error:"Ungültige Herkunft."});
  if (!voiceReady()) return json(res,503,{error:"CloudTIX-Verbindung noch nicht konfiguriert."});
  const guild = process.env.VOICE_GUILD_ID;
  let path = "/api/v1/personal-voice/" + guild;
  let body = "";
  if (req.method === "POST") {
    const data = req.body && typeof req.body === "object" ? req.body : {};
    if (!actions.has(data.action) || !snowflake.test(String(data.member_id || "")) ||
      (data.action === "move" && !snowflake.test(String(data.channel_id || "")))) {
      return json(res,400,{error:"Ungültige Aktion oder Discord-ID."});
    }
    path += "/members/" + data.member_id;
    body = JSON.stringify({action:data.action,channel_id:data.action === "move" ? data.channel_id : null});
  }
  try {
    const reply = await fetch(apiOrigin() + path,{
      method:req.method,
      headers:{
        Authorization:"Bearer " + process.env.CLOUDTIX_API_KEY,
        "x-cloudtix-actor":assertion(req.method,path,body),
        ...(body ? {"content-type":"application/json"} : {})
      },
      ...(body ? {body} : {}),
      signal:AbortSignal.timeout(12000),
      cache:"no-store"
    });
    const data = await reply.json().catch(()=>({error:"Bot-Antwort ist kein JSON."}));
    if (!reply.ok) return json(res, reply.status>=400 && reply.status<=599 ? reply.status : 502, {error: String(data.detail || data.error || "CloudTIX antwortet nicht korrekt.").slice(0,240)});
    return json(res,200,data);
  } catch {
    return json(res,502,{error:"CloudTIX ist derzeit nicht erreichbar."});
  }
}
