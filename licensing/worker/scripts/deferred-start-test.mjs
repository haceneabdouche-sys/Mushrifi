import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../src/index.ts';
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
const D1 = {
  prepare(sql) {
    return {async all(){return {results:db.prepare(sql).all()}},bind(...args) {return { sql,args,
      async run(){return db.prepare(sql).run(...args)},
      async first(){return db.prepare(sql).get(...args) ?? null},
      async all(){return {results:db.prepare(sql).all(...args)}}
    }}}
  },
  async batch(stmts){ db.exec('BEGIN'); try { const r=stmts.map(s=>db.prepare(s.sql).run(...s.args));db.exec('COMMIT');return r} catch(e){db.exec('ROLLBACK');throw e} }
};
const rsa=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const permit={limit:async()=>({success:true})};
const env={DB:D1, ADMIN_API_TOKEN:'LOCAL_ONLY_SYNTHETIC', LICENSE_SIGNING_PRIVATE_KEY_PKCS8_B64:Buffer.from(await crypto.subtle.exportKey('pkcs8',rsa.privateKey)).toString('base64'), PUBLIC_RATE_LIMITER:permit,ADMIN_RATE_LIMITER:permit};
const DAY=86400000;
let time=Date.UTC(2026,0,1);
Date.now=()=>time;
async function req(path, body, admin=false){
 const r=await worker.fetch(new Request('https://local.test'+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(admin?{authorization:'Bearer LOCAL_ONLY_SYNTHETIC'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
 return [r.status,await r.json()];
}
async function device(id){
 const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 return {key:k.privateKey,jwk:await crypto.subtle.exportKey('jwk',k.publicKey),identity:id.repeat(64)};
}
async function activate(code,d){
 const body={purpose:'activate',activationCode:code,devicePublicKey:d.jwk,deviceIdentityHash:d.identity};
 const [s,c]=await req('/v1/challenge',body);assert.equal(s,200);
 const signature=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},d.key,new TextEncoder().encode(c.nonce))).toString('base64url');
 return req('/v1/activate',{...body,nonce:c.nonce,signature});
}
async function validate(id,d){
 const body={purpose:'validate',licenseId:id,deviceIdentityHash:d.identity};
 const [s,c]=await req('/v1/challenge',body);assert.equal(s,200);
 const signature=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},d.key,new TextEncoder().encode(c.nonce))).toString('base64url');
 return req('/v1/validate',{...body,nonce:c.nonce,signature});
}
function payload(l){return JSON.parse(Buffer.from(l.split('.')[0],'base64url'))}
const [noAuth]=await req('/v1/admin/licenses',{licenseType:'trial'}); assert.equal(noAuth,401);
const [status,trial]=await req('/v1/admin/licenses',{licenseType:'trial'},true);assert.equal(status,201);assert.equal(trial.durationDays,14);assert.equal(trial.expiresAt,null);assert.equal(trial.startsAt,null);
const [,annual]=await req('/v1/admin/licenses',{licenseType:'annual'},true);
const [,forever]=await req('/v1/admin/licenses',{licenseType:'perpetual'},true);
const [,legacy]=await req('/v1/admin/licenses',{licenseType:'trial',durationDays:5},true);
const issued=db.prepare('SELECT * FROM licenses WHERE id=?').get(trial.licenseId);
assert.equal(issued.status,'issued');assert.equal(issued.device_thumbprint,null);assert.equal(issued.activated_at,null);
time+=90*DAY;
const [,list]=await req('/v1/admin/licenses',undefined,true);
assert.equal(list.licenses.find(x=>x.id===trial.licenseId).expires_at,null);
const d1=await device('a'), d2=await device('b'),d3=await device('c'),d4=await device('d');
const [a,r]=await activate(trial.activationCode,d1);assert.equal(a,200,JSON.stringify(r));const p=payload(r.license);
assert.equal(p.startsAt,time);assert.equal(p.expiresAt,time+14*DAY);
const [reuse]=await activate(trial.activationCode,d2);assert.equal(reuse,409);
const [sameDeviceReuse,sameDeviceLicense]=await activate(trial.activationCode,d1);assert.equal(sameDeviceReuse,200);assert.equal(payload(sameDeviceLicense.license).startsAt,p.startsAt);assert.equal(payload(sameDeviceLicense.license).expiresAt,p.expiresAt);
const [sa,ra]=await activate(annual.activationCode,d2); assert.equal(sa,200);assert.equal(payload(ra.license).expiresAt,time+365*DAY);
const [sf,rf]=await activate(forever.activationCode,d3);assert.equal(sf,200);assert.equal(payload(rf.license).expiresAt,null);
const [sl,rl]=await activate(legacy.activationCode,d4);assert.equal(sl,200);assert.equal(payload(rl.license).expiresAt,time+5*DAY);
time+=2*DAY;
const [laterReuse,lr]=await activate(trial.activationCode,d1);assert.equal(laterReuse,200);assert.equal(payload(lr.license).expiresAt,p.expiresAt);
const [v,vr]=await validate(trial.licenseId,d1);assert.equal(v,200);assert.equal(payload(vr.license).expiresAt,p.expiresAt);assert.equal(payload(vr.license).startsAt,p.startsAt);
time=p.expiresAt;
const [expired]=await validate(trial.licenseId,d1);assert.equal(expired,403);
assert.equal(db.prepare('SELECT status FROM licenses WHERE id=?').get(trial.licenseId).status,'expired');
console.log('PASS: authorized generation, unused and unbound, 90-day delayed activation, full 14-day trial, annual 365-day, perpetual, custom duration, cross-device reuse blocked, same-device authenticated retry preserves dates, revalidation does not reset dates, expiration enforced.');
// Second trial after expiry, even with a different key after reinstall.
const [,trial2]=await req('/v1/admin/licenses',{licenseType:'trial'},true);
const reinstalled=await device('a');
const [again]=await activate(trial2.activationCode,reinstalled);
assert.equal(again,403);
assert.equal(db.prepare('SELECT status FROM licenses WHERE id=?').get(trial2.licenseId).status,'issued');
const [sameKey]=await activate(trial2.activationCode,{...d1,identity:'e'.repeat(64)});
assert.equal(sameKey,403);
const [missingIdentity]=await activate(trial2.activationCode,{...d1,identity:null});
assert.equal(missingIdentity,400);
// A paid subscription must not be retired by an accidental trial activation.
const [paidBlocked]=await activate(trial2.activationCode,d2); assert.equal(paidBlocked,403);
assert.equal(db.prepare('SELECT status FROM licenses WHERE id=?').get(annual.licenseId).status,'active');
// A new paid code is still allowed after a trial.
const [,upgrade]=await req('/v1/admin/licenses',{licenseType:'annual'},true);
const [up,ur]=await activate(upgrade.activationCode,reinstalled); assert.equal(up,200);assert.equal(payload(ur.license).expiresAt,time+365*DAY);
// Reinstall recovery renews the proof binding but preserves original expiration.
const reinst2=await device('a');
const [rc,challenge]=await req('/v1/challenge',{purpose:'validate',recover:true,deviceIdentityHash:reinst2.identity,devicePublicKey:reinst2.jwk});
assert.equal(rc,200);
const sig=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},reinst2.key,new TextEncoder().encode(challenge.nonce))).toString('base64url');
const [rr,restored]=await req('/v1/recover',{licenseId:challenge.licenseId,deviceIdentityHash:reinst2.identity,devicePublicKey:reinst2.jwk,nonce:challenge.nonce,signature:sig});
assert.equal(rr,200);assert.equal(payload(restored.license).expiresAt,payload(ur.license).expiresAt);
console.log('PASS: second free trial rejected after expiry/reinstall, duplicate key rejected, missing identity rejected, paid license protected, unused trial preserved, paid upgrade succeeds, reinstall recovery preserves dates.');
