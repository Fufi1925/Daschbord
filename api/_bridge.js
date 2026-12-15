import https from "node:https";
import { X509Certificate } from "node:crypto";
import { assertion, apiOrigin } from "./_core.js";
const maxReplyBytes = 2 * 1024 * 1024;

/** Dedicated HTTPS connection. A private CA applies ONLY to the selected bot origin. */
export function cloudtixRequest(path, method, body) {
  const base = apiOrigin();
  const target = new URL(path, base);
  const pem = process.env.BACKEND_TLS_CA_CERT?.replace(/\\n/g, "\n");
  if (pem) {
    const certificate = new X509Certificate(pem);
    const now = Date.now();
    if (!certificate.checkHost(target.hostname) ||
        Date.parse(certificate.validFrom) > now ||
        Date.parse(certificate.validTo) <= now) {
      throw new Error("Backend-Zertifikat ist ungültig oder abgelaufen.");
    }
  }
  const headers = {
    authorization: "Bearer " + process.env.CLOUDTIX_API_KEY,
    "x-cloudtix-actor": assertion(method, target.pathname, body, target.search.slice(1))
  };
  if (body) {
    headers["content-type"] = "application/json";
    headers["content-length"] = Buffer.byteLength(body).toString();
  }
  return new Promise((resolve,reject) => {
    const request = https.request(target, {
      method,
      ca: pem || undefined,
      rejectUnauthorized: true,
      timeout: 12000,
      headers
    }, response => {
      const chunks = [];
      let total = 0;
      response.on("data", chunk => {
        total += chunk.length;
        if (total > maxReplyBytes) {
          request.destroy(new Error("Zu große Backend-Antwort."));
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => {
        try {
          const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          resolve({ status: response.statusCode || 502, value });
        } catch {
          reject(new Error("Ungültige Backend-Antwort."));
        }
      });
      response.on("error", reject);
    });
    request.on("error", reject);
    request.on("timeout", () => request.destroy(new Error("Backend-Zeitüberschreitung.")));
    request.end(body || undefined);
  });
}
