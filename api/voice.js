import { voiceReady, checkOrigin, json } from "./_core.js";
import { session } from "./_access.js";
import { can, filterSnapshot } from "./_permissions.js";

const snowflake = /^[1-9]\d{16,19}$/;
const soundId = /^[1-9]\d{0,19}$/;
const actions = new Set(["move","mute","unmute","deafen","undeafen","disconnect"]);
import { cloudtixRequest } from "./_bridge.js";

export default async function handler(req,res) {
  let user;
  try { user=await session(req); } catch { return json(res,503,{error:"Zugriffsprüfung vorübergehend nicht verfügbar."}); }
  if (!user) return json(res,401,{error:"Bitte anmelden."});
  if (!["GET","POST"].includes(req.method)) return json(res,405,{error:"Methode nicht erlaubt."});
  if (req.method === "POST" && !checkOrigin(req)) return json(res,403,{error:"Ungültige Herkunft."});
  if (!can(user.permissions,req.method,req.query?.view,req.body?.action)) return json(res,403,{error:"Keine Berechtigung für diese Funktion."});
  if (!voiceReady()) return json(res,503,{error:"CloudTIX-Verbindung noch nicht konfiguriert."});
  const guild = process.env.VOICE_GUILD_ID;
  let path = "/api/v1/personal-voice/" + guild;
  let body = "";
  if (req.method === "GET" && req.query?.view === "sources") {
    path += "/sources";
  }
  if (req.method === "GET" && req.query?.view === "sounds") {
    const source = req.query?.source;
    if (typeof source !== "undefined" && source !== "default" && source !== "all" && !snowflake.test(String(source))) {
      return json(res,400,{error:"Ungültiger Soundboard-Server."});
    }
    const cursor = req.query?.cursor;
    if (typeof cursor !== "undefined" && (source !== "all" ||
        typeof cursor !== "string" || !/^(0|[1-9]\d{0,3})$/.test(cursor) || Number(cursor) > 5000)) {
      return json(res,400,{error:"Ungültiger Soundboard-Cursor."});
    }
    const query = new URLSearchParams();
    if (source) query.set("source_guild_id", String(source));
    if (typeof cursor !== "undefined") query.set("cursor",cursor);
    if (req.query?.refresh === "1") query.set("refresh", "true");
    path += "/sounds" + (query.size ? "?" + query.toString() : "");
  }
  if (req.method === "POST") {
    const data = req.body && typeof req.body === "object" ? req.body : {};
    if (data.action === "play_sound") {
      const source = data.source_guild_id;
      if (!soundId.test(String(data.sound_id || "")) || !snowflake.test(String(data.channel_id || "")) ||
          (source && source !== "default" && !snowflake.test(String(source)))) {
        return json(res,400,{error:"Ungültiger Sound, Server oder Sprachkanal."});
      }
      path += "/sounds/" + String(data.sound_id) + "/play";
      body = JSON.stringify({
        channel_id: String(data.channel_id), source_guild_id: source ? String(source) : null
      });
    } else if (["set_limit", "set_status", "clear_status"].includes(data.action)) {
      if (!snowflake.test(String(data.channel_id || ""))) {
        return json(res,400,{error:"Ungültiger Sprachkanal."});
      }
      const change = {action: data.action};
      if (data.action === "set_limit") {
        const limit = data.user_limit;
        if (!Number.isInteger(limit) || limit < 0 || limit > 99) {
          return json(res,400,{error:"Teilnehmerlimit muss zwischen 0 und 99 liegen."});
        }
        change.user_limit = limit;
      } else if (data.action === "set_status") {
        if (typeof data.status !== "string" || !data.status.trim() ||
            Array.from(data.status).length > 500) {
          return json(res,400,{error:"Kanalstatus muss 1 bis 500 Zeichen enthalten."});
        }
        change.status = data.status.trim();
      }
      path += "/channels/" + String(data.channel_id) + "/settings";
      body = JSON.stringify(change);
    } else if (data.action === "create_channel") {
      const name = typeof data.name === "string" ? data.name.trim() : "";
      const limit = Number(data.user_limit);
      if (!name || name.length > 60 || !Number.isSafeInteger(limit) || limit < 0 || limit > 99) {
        return json(res,400,{error:"Ungültiger Kanalname oder Teilnehmerlimit."});
      }
      path += "/channels";
      body = JSON.stringify({name, user_limit: limit});
    } else {
      if (!actions.has(data.action) || !snowflake.test(String(data.member_id || "")) ||
         (data.action === "move" && !snowflake.test(String(data.channel_id || "")))) {
        return json(res,400,{error:"Ungültige Aktion oder Discord-ID."});
      }
      path += "/members/" + data.member_id;
      body = JSON.stringify({action:data.action,channel_id:data.action === "move" ? data.channel_id : null});
    }
  }
  try {
    const reply = await cloudtixRequest(path,req.method,body);
    if (reply.status < 200 || reply.status >= 300) {
      return json(res,reply.status >= 400 && reply.status <= 599 ? reply.status : 502,
        {error: String(reply.value.detail || reply.value.error || "CloudTIX antwortet nicht korrekt.").slice(0,240)});
    }
    return json(res,200,req.method==="GET"&&!req.query?.view?filterSnapshot(reply.value,user.permissions):reply.value);
  } catch {
    return json(res,502,{error:"CloudTIX ist über den konfigurierten HTTPS-Endpunkt nicht erreichbar."});
  }
}
