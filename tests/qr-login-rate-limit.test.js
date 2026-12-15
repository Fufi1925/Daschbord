import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const app=read("app.js"),phone=read("pair.js"),api=read("api/auth.js");
function errors(src){const i=src.indexOf("function apiErrorMessage("),j=src.indexOf("\nasync function",i);return runInNewContext(src.slice(i,j)+"\napiErrorMessage");}
test("structured Vercel errors never display object Object",()=>{
 for(const src of [app,phone]){
  const msg=errors(src);
  assert.match(msg({error:{code:"RATE_LIMITED",message:"Too many requests"}},429),/Zu viele/);
  assert.equal(msg({error:{message:"Sicherheitsprüfung"}},403),"Sicherheitsprüfung");
  assert.doesNotMatch(msg({error:{}},503),/object Object/);
  assert.equal(msg({error:"Abgelaufen"},410),"Abgelaufen");
 }
});
test("status polling is a GET and final exchange remains a POST",()=>{
 assert.match(app,/await request\("\/api\/auth\?op=poll"\)/);
 assert.match(app,/await post\("poll"\)/);
 assert.match(api,/req.method==="GET"&&\(op==="pair"\|\|op==="poll"\)/);
 assert.match(api,/req.method==="POST"&&op==="poll"/);
 assert.match(api,/store\("consume_pair",\{id,verifier:hash\(secret\)\}\)/);
});
test("same cookie resumes the same QR; source files are cache-busted",()=>{
 assert.match(app,/startPairing\(\{resume:true\}\)/);
 assert.match(api,/equal\(existing.p.code,hash\(displayCode\(existing.secret\)\)\)/);
 assert.match(api,/equal\(p.verifier,hash\(c.secret\)\)/);
 assert.match(read("pair.html"),/pair\.js\?v=voice-oauth-ui19/);
 assert.match(read("index.html"),/app\.js\?v=voice-oauth-ui19/);
});
