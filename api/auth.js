import { authenticated, checkOrigin, configReady, cookie, emptyCookie, issueSession, json, validPassword } from "./_core.js";
export default function handler(req,res) {
  if (req.method === "GET") return json(res,200,{ authenticated: authenticated(req), configured: configReady() });
  if (req.method === "DELETE") {
    if (!checkOrigin(req)) return json(res,403,{error:"Ungültige Herkunft."});
    res.setHeader("Set-Cookie",emptyCookie());
    return json(res,200,{ok:true});
  }
  if (req.method !== "POST") return json(res,405,{error:"Methode nicht erlaubt."});
  if (!checkOrigin(req)) return json(res,403,{error:"Ungültige Herkunft."});
  if (!configReady()) return json(res,503,{error:"Dashboard-Zugang noch nicht eingerichtet."});
  let pass;
  try { pass = typeof req.body === "string" ? JSON.parse(req.body || "{}").password : req.body?.password; }
  catch { return json(res,400,{error:"Ungültige Anmeldung."}); }
  if (!validPassword(pass)) return json(res,401,{error:"Kennwort nicht korrekt."});
  res.setHeader("Set-Cookie",cookie(issueSession()));
  return json(res,200,{ok:true});
}
