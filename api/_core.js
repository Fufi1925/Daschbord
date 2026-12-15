import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const COOKIE = "ct_voice_session";
const WEEK = 7 * 24 * 60 * 60;
const encode = (b) => Buffer.from(b).toString("base64url");

export function configReady() {
  return Boolean(process.env.DASHBOARD_PASSWORD?.length >= 20 && process.env.DASHBOARD_SESSION_SECRET?.length >= 32);
}
export function voiceReady() {
  return Boolean(
    process.env.VOICE_GUILD_ID?.match(/^[1-9]\d{16,19}$/) &&
    process.env.VOICE_OWNER_ID?.match(/^[1-9]\d{16,19}$/) &&
    process.env.CLOUDTIX_API_KEY?.length >= 32 &&
    process.env.CLOUDTIX_ACTOR_SECRET?.length >= 32 &&
    process.env.CLOUDTIX_API_ORIGIN
  );
}
export function json(res, status, payload) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store");
  return res.status(status).json(payload);
}
export function checkOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    return url.host === host && (url.protocol === "https:" || (url.protocol === "http:" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)));
  } catch {
    return false;
  }
}
const mac = (data,secret) => createHmac("sha256", secret).update(data).digest("base64url");
export function validPassword(pass) {
  if (!configReady() || typeof pass !== "string" || pass.length > 512) return false;
  const expected = createHash("sha256").update(process.env.DASHBOARD_PASSWORD).digest();
  const actual = createHash("sha256").update(pass).digest();
  return timingSafeEqual(expected, actual);
}
export function issueSession() {
  const expiry = String(Math.floor(Date.now() / 1000) + WEEK);
  const nonce = randomBytes(12).toString("hex");
  const data = "v1." + expiry + "." + nonce;
  return data + "." + mac(data,process.env.DASHBOARD_SESSION_SECRET);
}
export function cookie(value) {
  return COOKIE + "=" + value + "; Path=/; Max-Age=" + WEEK + "; HttpOnly; Secure; SameSite=Strict";
}
export function emptyCookie() {
  return COOKIE + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict";
}
export function authenticated(req) {
  if (!configReady()) return false;
  const cookies = String(req.headers.cookie || "").split(";").map(c => c.trim());
  const value = cookies.find(c => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!value || value.length > 256) return false;
  const parts = value.split(".");
  if (parts.length !== 4 || parts[0] !== "v1" || !/^\d{10}$/.test(parts[1]) || !/^[a-f0-9]{24}$/.test(parts[2])) return false;
  const expiry = Number(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (expiry <= now || expiry > now + WEEK) return false;
  const data = parts.slice(0,3).join(".");
  const supplied = Buffer.from(parts[3], "base64url");
  const expected = Buffer.from(mac(data,process.env.DASHBOARD_SESSION_SECRET),"base64url");
  return supplied.length === expected.length && timingSafeEqual(supplied,expected);
}
export function assertion(method,path,body="",query="") {
  const now = Math.floor(Date.now()/1000);
  const claim = {
    actor: process.env.VOICE_OWNER_ID,
    body: createHash("sha256").update(body).digest("hex"),
    exp: now + 25,
    iat: now,
    jti: randomBytes(16).toString("hex"),
    method,
    owner: true,
    path,
    query,
    service: "bff",
    v: 1
  };
  const sorted = Object.fromEntries(Object.entries(claim).sort(([a],[b]) => a.localeCompare(b)));
  const payload = encode(JSON.stringify(sorted));
  const sig = createHmac("sha256",process.env.CLOUDTIX_ACTOR_SECRET).update("cloudtix:actor:v1." + payload).digest("base64url");
  return payload + "." + sig;
}
export function apiOrigin() {
  const url = new URL(process.env.CLOUDTIX_API_ORIGIN);
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("API origin must be an HTTPS origin");
  return url.origin;
}
