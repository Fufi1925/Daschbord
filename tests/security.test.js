import test from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import {
  configReady, voiceReady, validPassword, issueSession, authenticated,
  cookie, emptyCookie, checkOrigin, assertion, apiOrigin
} from "../api/_core.js";

const ENV_KEYS = [
  "DASHBOARD_PASSWORD", "DASHBOARD_SESSION_SECRET", "VOICE_GUILD_ID",
  "VOICE_OWNER_ID", "CLOUDTIX_API_KEY", "CLOUDTIX_ACTOR_SECRET",
  "CLOUDTIX_API_ORIGIN"
];

function withEnv(values, check) {
  const before = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key]]));
  try {
    for (const key of ENV_KEYS) delete process.env[key];
    for (const [key, value] of Object.entries(values)) process.env[key] = value;
    check();
  } finally {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

const credentials = {
  DASHBOARD_PASSWORD: "correct-horse-battery-staple-2026",
  DASHBOARD_SESSION_SECRET: "a".repeat(64),
  VOICE_GUILD_ID: "1530378233579704370",
  VOICE_OWNER_ID: "1303627964734246944",
  CLOUDTIX_API_KEY: "b".repeat(64),
  CLOUDTIX_ACTOR_SECRET: "c".repeat(64),
  CLOUDTIX_API_ORIGIN: "https://server.example.test:40254"
};

test("unauthenticated by default; short passwords are refused", () => {
  withEnv({}, () => {
    assert.equal(configReady(), false);
    assert.equal(authenticated({headers: {}}), false);
    assert.equal(validPassword("anything"), false);
  });
  withEnv({...credentials, DASHBOARD_PASSWORD: "shortpass"}, () => {
    assert.equal(configReady(), false);
    assert.equal(validPassword("shortpass"), false);
  });
});

test("secure session only after correct password, rejects tampering", () => {
  withEnv(credentials, () => {
    assert.equal(configReady(), true);
    assert.equal(validPassword(credentials.DASHBOARD_PASSWORD), true);
    assert.equal(validPassword("definitely-not-the-password"), false);
    const token = issueSession();
    assert.equal(authenticated({headers:{cookie:`ct_voice_session=${token}`}}), true);
    assert.equal(authenticated({headers:{cookie:`ct_voice_session=${token.slice(0,-2)}xx`}}), false);
    assert.match(cookie(token), /HttpOnly; Secure; SameSite=Strict/);
    assert.match(emptyCookie(), /Max-Age=0/);
  });
});

test("POST requests must be same-origin", () => {
  assert.equal(checkOrigin({headers:{host:"cloudtix.example",origin:"https://cloudtix.example"}}),true);
  assert.equal(checkOrigin({headers:{host:"cloudtix.example",origin:"https://attacker.example"}}),false);
  assert.equal(checkOrigin({headers:{host:"cloudtix.example"}}),false);
  assert.equal(checkOrigin({headers:{host:"cloudtix.example",origin:"http://cloudtix.example"}}),false);
});

test("voice API cannot run without complete scoped configuration", () => {
  withEnv({},()=>assert.equal(voiceReady(),false));
  withEnv(credentials,()=>assert.equal(voiceReady(),true));
  withEnv({...credentials,VOICE_GUILD_ID:"not-a-guild"},()=>assert.equal(voiceReady(),false));
});

test("bot assertions bind method, path and exact request body", () => {
  withEnv(credentials,()=>{
    const body = JSON.stringify({action:"mute",channel_id:null});
    const path = "/api/v1/personal-voice/"+credentials.VOICE_GUILD_ID+"/members/123456789012345678";
    const token = assertion("POST",path,body);
    const [payload,mac] = token.split(".");
    const expected = createHmac("sha256",credentials.CLOUDTIX_ACTOR_SECRET)
      .update("cloudtix:actor:v1."+payload).digest("base64url");
    assert.equal(mac,expected);
    const claim = JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
    assert.equal(claim.actor,credentials.VOICE_OWNER_ID);
    assert.equal(claim.path,path);
    assert.equal(claim.service,"bff");
    assert.equal(claim.method,"POST");
    assert.equal(claim.body,createHash("sha256").update(body).digest("hex"));
    assert.equal(claim.exp-claim.iat,25);
    assert.match(claim.jti,/^[0-9a-f]{32}$/);
  });
});

test("reject non-HTTPS, credentials, paths and query strings in API origin",()=>{
  withEnv(credentials,()=>assert.equal(apiOrigin(),"https://server.example.test:40254"));
  for (const origin of ["http://server.example.test", "https://name:password@server.example.test",
    "https://server.example.test/some/path","https://server.example.test/?a=1"]) {
    withEnv({...credentials,CLOUDTIX_API_ORIGIN:origin},()=>assert.throws(()=>apiOrigin()));
  }
});


test("soundboard GET assertions sign exactly the query string accepted by TrustedActorMiddleware", () => {
  withEnv(credentials, () => {
    const path = "/api/v1/personal-voice/" + credentials.VOICE_GUILD_ID + "/sounds";
    const query = "source_guild_id=1530378233579704370&refresh=true";
    const [payload,mac] = assertion("GET",path,"",query).split(".");
    const claim = JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
    assert.equal(claim.query,query);
    assert.equal(claim.path,path);
    assert.equal(claim.method,"GET");
    assert.equal(mac,createHmac("sha256",credentials.CLOUDTIX_ACTOR_SECRET)
      .update("cloudtix:actor:v1."+payload).digest("base64url"));
    const bare = assertion("GET",path);
    const bareClaim = JSON.parse(Buffer.from(bare.split(".")[0],"base64url").toString("utf8"));
    assert.equal(bareClaim.query,"");
    assert.notEqual(bareClaim.query,claim.query);
  });
});
