                      
                 
                          
                                                
                                 
                                
                                                                                      
                                
                          
                            
 

                   
             
                               
                 
                       
                           
                            
                                        
                                   
                                      
                              
                                   
                     
  

const DAY = 86_400_000;
const OFFLINE_WINDOW_DAYS = 37; // 30-day check interval + 7-day grace period
const MAX_BODY_BYTES = 16_384;

function json(data         , status = 200, origin = "*")           {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,authorization",
      "vary": "Origin"
    }
  });
}

function fail(message        , status = 400, origin = "*")           {
  return json({ ok: false, error: message }, status, origin);
}

async function enforceRateLimit(request         , env     , admin = false, test = false)                           {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const limiter = test ? env.TEST_RATE_LIMITER : admin ? env.ADMIN_RATE_LIMITER : env.PUBLIC_RATE_LIMITER;
  const probeId = test ? request.headers.get("x-mushrifi-probe-id") : null;
  const key = test && probeId && /^[A-Za-z0-9_-]{1,64}$/.test(probeId)
    ? `${ip.slice(0, 64)}:probe:${probeId}`
    : ip.slice(0, 64);
  try {
    if (!limiter) throw new Error("Rate limiter binding is missing");
    const result = await limiter.limit({ key });
    if (result.success) return null;
    return new Response(JSON.stringify({
      ok: false,
      error: "تم تجاوز عدد الطلبات المسموح به. يرجى المحاولة بعد دقيقة."
    }), {
      status: 429,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET,POST,OPTIONS",
        "access-control-allow-headers": "content-type,authorization",
        "retry-after": "60"
      }
    });
  } catch {
    // Fail closed: a missing or unavailable limiter must never silently disable
    // protection on activation, validation, recovery, or administration routes.
    return fail("خدمة الحماية غير متاحة مؤقتاً؛ حاول لاحقاً", 503);
  }
}

function b64url(bytes            )         {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromB64(value        )             {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function toArrayBuffer(bytes            )              {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

async function sha256Hex(value        )                  {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}

function canonicalDeviceJwk(value         )             {
  if (!value || typeof value !== "object") throw new Error("مفتاح الجهاز غير صالح");
  const jwk = value              ;
  if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.x || !jwk.y || jwk.d) {
    throw new Error("يجب إرسال المفتاح العام EC P-256 فقط");
  }
  return { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, ext: true };
}

export function deviceIdentityMatches(storedIdentityHash               , providedIdentityHash               )          {
  // Legacy licenses without a stored installation identity remain compatible.
  // Once an identity is recorded, omission or mismatch must not bypass the binding.
  return storedIdentityHash === null || (typeof providedIdentityHash === "string" && storedIdentityHash === providedIdentityHash);
}

async function deviceThumbprint(jwk            )                  {
  const canonical = JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y });
  return sha256Hex(canonical);
}

async function verifyDeviceProof(jwk            , nonce        , signature        )                   {
  try {
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      toArrayBuffer(fromB64(signature)),
      toArrayBuffer(new TextEncoder().encode(nonce))
    );
  } catch {
    return false;
  }
}

async function signLicense(env     , row            , now        )                  {
  if (!env.LICENSE_SIGNING_PRIVATE_KEY_PKCS8_B64) throw new Error("مفتاح توقيع التراخيص غير مضبوط على الخادم");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    toArrayBuffer(fromB64(env.LICENSE_SIGNING_PRIVATE_KEY_PKCS8_B64)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const payload = {
    iss: env.LICENSE_ISSUER || "mushrifi-license",
    aud: env.LICENSE_AUDIENCE || "dz.mushrifi.app.offline",
    licenseId: row.id,
    licenseType: row.license_type,
    status: row.status,
    deviceThumbprint: row.device_thumbprint,
    issuedAt: now,
    startsAt: row.starts_at ?? now,
    expiresAt: row.expires_at,
    lastValidatedAt: now,
    offlineUntil: now + OFFLINE_WINDOW_DAYS * DAY
  };
  const encoded = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, toArrayBuffer(new TextEncoder().encode(encoded)));
  return encoded + "." + b64url(new Uint8Array(signature));
}

async function readBody(request         )                                   {
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw new Error("حجم الطلب أكبر من المسموح");
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("صيغة الطلب غير صحيحة");
  return parsed                           ;
}

function validCode(value         )                  {
  return typeof value === "string" && /^[A-Za-z0-9_-]{12,100}$/.test(value.trim());
}

function randomCode()         {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return "MSH-" + b64url(bytes).toUpperCase();
}

async function adminAuthorized(request         , env     )                   {
  const supplied = request.headers.get("authorization") || "";
  const expected = "Bearer " + (env.ADMIN_API_TOKEN || "");
  if (!env.ADMIN_API_TOKEN || supplied.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

async function createChallenge(env     , body                         )                    {
  const purpose = body.purpose;
  if (purpose !== "activate" && purpose !== "validate") return fail("نوع التحدي غير صحيح");
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  const expires = now + 5 * 60_000;
  let licenseId                = null;
  let codeHash                = null;
  let thumbprint        ;
  let identityHash                = null;

  try {
    if (body.recover === true) {
      if (typeof body.deviceIdentityHash !== "string" || !/^[a-f0-9]{64}$/.test(body.deviceIdentityHash)) return fail("معرّف الجهاز غير صالح");
      const jwk = canonicalDeviceJwk(body.devicePublicKey);
      thumbprint = await deviceThumbprint(jwk);
      identityHash = body.deviceIdentityHash;
      const license = await env.DB.prepare("SELECT id FROM licenses WHERE device_identity_hash = ? AND status = 'active' AND (expires_at IS NULL OR expires_at > ?)").bind(identityHash, now).first             ();
      if (!license) return fail("لا يوجد ترخيص نشط محفوظ لهذا الهاتف", 404);
      licenseId = license.id;
    } else if (purpose === "activate") {
      if (!validCode(body.activationCode)) return fail("رمز التفعيل غير صالح");
      const jwk = canonicalDeviceJwk(body.devicePublicKey);
      thumbprint = await deviceThumbprint(jwk);
      codeHash = await sha256Hex(body.activationCode.trim().toUpperCase());
      if (typeof body.deviceIdentityHash === "string" && /^[a-f0-9]{64}$/.test(body.deviceIdentityHash)) identityHash = body.deviceIdentityHash;
    } else {
      if (typeof body.licenseId !== "string" || !body.licenseId) return fail("معرّف الترخيص مطلوب");
      if (typeof body.deviceIdentityHash === "string" && /^[a-f0-9]{64}$/.test(body.deviceIdentityHash)) identityHash = body.deviceIdentityHash;
      const license = await env.DB.prepare(
        "SELECT id, status, device_public_key_json, device_thumbprint, device_identity_hash FROM licenses WHERE id = ?"
      ).bind(body.licenseId).first                                                                                                                             ();
      if (!license || license.status !== "active" || !license.device_public_key_json || !license.device_thumbprint) {
        return fail("الترخيص غير نشط أو غير موجود", 403);
      }
      if (!deviceIdentityMatches(license.device_identity_hash, identityHash)) return fail("هوية الهاتف لا تطابق الترخيص", 403);
      licenseId = license.id;
      thumbprint = license.device_thumbprint;
    }
    // Remove expired one-time challenges opportunistically to keep the D1 table bounded.
    await env.DB.prepare("DELETE FROM challenges WHERE expires_at <= ?").bind(now).run();
    await env.DB.prepare(
      "INSERT INTO challenges (nonce, purpose, license_id, activation_code_hash, device_thumbprint, device_identity_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(nonce, purpose, licenseId, codeHash, thumbprint, identityHash, expires, now).run();
    return json({ ok: true, nonce, expiresAt: expires, licenseId });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "تعذر إنشاء التحدي");
  }
}

// A fresh, valid challenge and the original device-key proof are required
// before a used code can return its existing signed license. Never extend dates.
async function existingActivation(env     , codeHash        , thumbprint        , identityHash               , now        )                    {
  const row = await env.DB.prepare("SELECT * FROM licenses WHERE activation_code_hash = ? AND status = 'active' AND device_thumbprint = ? AND device_identity_hash IS ? AND (expires_at IS NULL OR expires_at > ?)").bind(codeHash, thumbprint, identityHash, now).first            ();
  if (!row || !deviceIdentityMatches(row.device_identity_hash, identityHash)) return fail("رمز التفعيل غير صحيح أو سبق استعماله", 409);
  const token = await signLicense(env, row, now);
  return json({ ok: true, license: token, nextCheckAt: now + 30 * DAY, graceDays: 7 });
}

async function activate(env     , body                         )                    {
  if (!validCode(body.activationCode) || typeof body.nonce !== "string" || typeof body.signature !== "string") {
    return fail("بيانات التفعيل غير مكتملة");
  }
  const now = Date.now();
  try {
    const jwk = canonicalDeviceJwk(body.devicePublicKey);
    const thumbprint = await deviceThumbprint(jwk);
    const codeHash = await sha256Hex(body.activationCode.trim().toUpperCase());
    const identityHash = typeof body.deviceIdentityHash === "string" && /^[a-f0-9]{64}$/.test(body.deviceIdentityHash) ? body.deviceIdentityHash : null;
    const challenge = await env.DB.prepare(
      "UPDATE challenges SET consumed_at = ? WHERE nonce = ? AND purpose = 'activate' AND activation_code_hash = ? AND device_thumbprint = ? AND device_identity_hash IS ? AND consumed_at IS NULL AND expires_at > ? RETURNING nonce"
    ).bind(now, body.nonce, codeHash, thumbprint, identityHash, now).first();
    if (!challenge) return fail("انتهت صلاحية طلب التفعيل أو استُخدم مسبقاً", 409);
    if (!(await verifyDeviceProof(jwk, body.nonce, body.signature))) return fail("تعذر إثبات ملكية مفتاح هذا الهاتف", 401);

    const candidate = await env.DB.prepare(
      "SELECT * FROM licenses WHERE activation_code_hash = ? AND status = 'issued' AND device_thumbprint IS NULL"
    ).bind(codeHash).first            ();
    if (!candidate) return existingActivation(env, codeHash, thumbprint, identityHash, now);
    // Issued rows store the original requested duration as the difference
    // between their two dates, not an active validity window. Rebase that
    // duration exactly once, at the first successful device activation.
    const startsAt = now;
    // Prevent a second free trial by the same app-scoped Android identity or
    // existing device key, even after expiry/reinstall. Existing paid licenses
    // are never replaced by a trial. Check before mutating any current license.
    const trial = candidate.license_type === "trial";
    if (trial && !identityHash) return fail("تعذر التحقق من هوية الهاتف للتجربة المجانية", 400);
    const noTrialConflict = "NOT EXISTS (SELECT 1 FROM licenses prior WHERE prior.id <> ? AND (prior.device_thumbprint = ? OR (? IS NOT NULL AND prior.device_identity_hash = ?)) AND ((prior.license_type = 'trial' AND prior.activated_at IS NOT NULL) OR (prior.status = 'active' AND prior.license_type <> 'trial' AND (prior.expires_at IS NULL OR prior.expires_at > ?))))";
    const trialArgs = [candidate.id, thumbprint, identityHash, identityHash, now];
    if (trial) {
      const allowed = await env.DB.prepare("SELECT " + noTrialConflict + " AS allowed").bind(...trialArgs).first                  ();
      if (!allowed?.allowed) return fail("سبق الاستفادة من التجربة المجانية أو يوجد ترخيص مدفوع سار لهذا الهاتف", 403);
    }
    let expiresAt                = null;
    if (candidate.license_type !== "perpetual") {
      const durationMs = candidate.starts_at !== null && candidate.expires_at !== null
        ? candidate.expires_at - candidate.starts_at : NaN;
      if (!Number.isSafeInteger(durationMs) || durationMs < DAY || durationMs > 3650 * DAY)
        return fail("مدة الرمز غير صالحة؛ راجع مسؤول التطبيق", 409);
      expiresAt = now + durationMs;
    }
    // If this phone already has an active license, retire that record before
    // activating the newly issued code. The unique index permits only one
    // active license per device; expired history remains intact.
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE licenses SET status = 'expired', updated_at = ? WHERE status = 'active' AND (device_thumbprint = ? OR (? IS NOT NULL AND device_identity_hash = ?)) AND EXISTS (SELECT 1 FROM licenses WHERE id = ? AND status = 'issued' AND device_thumbprint IS NULL)" + (trial ? " AND " + noTrialConflict : "")
      ).bind(now, thumbprint, identityHash, identityHash, candidate.id, ...(trial ? trialArgs : [])),
      env.DB.prepare(
        "UPDATE licenses SET status = 'active', device_public_key_json = ?, device_thumbprint = ?, device_identity_hash = ?, activated_at = ?, starts_at = ?, expires_at = ?, last_validated_at = ?, updated_at = ? WHERE id = ? AND status = 'issued' AND device_thumbprint IS NULL" + (trial ? " AND " + noTrialConflict : "")
      ).bind(JSON.stringify(jwk), thumbprint, identityHash, now, startsAt, expiresAt, now, now, candidate.id, ...(trial ? trialArgs : []))
    ]);
    const updated = await env.DB.prepare(
      "SELECT * FROM licenses WHERE id = ? AND status = 'active' AND device_thumbprint = ?"
    ).bind(candidate.id, thumbprint).first            ();
    if (!updated) return existingActivation(env, codeHash, thumbprint, identityHash, now);
    const token = await signLicense(env, updated, now);
    return json({ ok: true, license: token, nextCheckAt: now + 30 * DAY, graceDays: 7 });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "فشل التفعيل");
  }
}

async function recoverLicense(env     , body                         )                    {
  if (typeof body.licenseId !== "string" || typeof body.deviceIdentityHash !== "string" || !/^[a-f0-9]{64}$/.test(body.deviceIdentityHash) || typeof body.nonce !== "string" || typeof body.signature !== "string") return fail("بيانات استعادة الترخيص غير مكتملة");
  const now = Date.now();
  try {
    const jwk = canonicalDeviceJwk(body.devicePublicKey);
    const thumbprint = await deviceThumbprint(jwk);
    const license = await env.DB.prepare("SELECT * FROM licenses WHERE id = ? AND device_identity_hash = ? AND status = 'active'").bind(body.licenseId, body.deviceIdentityHash).first            ();
    if (!license || (license.expires_at !== null && license.expires_at <= now)) return fail("الترخيص غير نشط أو انتهت مدته", 403);
    const challenge = await env.DB.prepare("UPDATE challenges SET consumed_at = ? WHERE nonce = ? AND purpose = 'validate' AND license_id = ? AND device_thumbprint = ? AND device_identity_hash = ? AND consumed_at IS NULL AND expires_at > ? RETURNING nonce").bind(now, body.nonce, license.id, thumbprint, body.deviceIdentityHash, now).first();
    if (!challenge) return fail("انتهت صلاحية طلب الاستعادة أو استُخدم مسبقاً", 409);
    if (!(await verifyDeviceProof(jwk, body.nonce, body.signature))) return fail("تعذر إثبات ملكية مفتاح التطبيق الجديد", 401);
    await env.DB.prepare("UPDATE licenses SET device_public_key_json = ?, device_thumbprint = ?, last_validated_at = ?, updated_at = ? WHERE id = ? AND device_identity_hash = ? AND status = 'active'").bind(JSON.stringify(jwk), thumbprint, now, now, license.id, body.deviceIdentityHash).run();
    const updated = await env.DB.prepare("SELECT * FROM licenses WHERE id = ?").bind(license.id).first            ();
    if (!updated) return fail("تعذر تحديث ربط الجهاز", 500);
    return json({ ok: true, license: await signLicense(env, updated, now), nextCheckAt: now + 30 * DAY, graceDays: 7 });
  } catch (error) { return fail(error instanceof Error ? error.message : "تعذرت استعادة الترخيص"); }
}
async function validateLicense(env     , body                         )                    {
  if (typeof body.licenseId !== "string" || typeof body.nonce !== "string" || typeof body.signature !== "string") {
    return fail("بيانات التحقق غير مكتملة");
  }
  const now = Date.now();
  try {
    const license = await env.DB.prepare("SELECT * FROM licenses WHERE id = ?")
      .bind(body.licenseId).first            ();
    if (!license || license.status !== "active" || !license.device_public_key_json || !license.device_thumbprint) {
      return fail("الترخيص غير نشط", 403);
    }
    const jwk = JSON.parse(license.device_public_key_json)              ;
    const identityHash = typeof body.deviceIdentityHash === "string" && /^[a-f0-9]{64}$/.test(body.deviceIdentityHash) ? body.deviceIdentityHash : null;
    if (!deviceIdentityMatches(license.device_identity_hash, identityHash)) return fail("هوية الهاتف لا تطابق الترخيص", 403);
    const challenge = await env.DB.prepare(
      "UPDATE challenges SET consumed_at = ? WHERE nonce = ? AND purpose = 'validate' AND license_id = ? AND device_thumbprint = ? AND device_identity_hash IS ? AND consumed_at IS NULL AND expires_at > ? RETURNING nonce"
    ).bind(now, body.nonce, license.id, license.device_thumbprint, identityHash, now).first();
    if (!challenge) return fail("انتهت صلاحية طلب التحقق أو استُخدم مسبقاً", 409);
    if (!(await verifyDeviceProof(jwk, body.nonce, body.signature))) return fail("فشل إثبات هوية الهاتف", 401);
    if (license.expires_at !== null && license.expires_at <= now) {
      await env.DB.prepare("UPDATE licenses SET status = 'expired', updated_at = ? WHERE id = ?").bind(now, license.id).run();
      return fail("انتهت مدة الترخيص؛ بياناتك محفوظة ويمكنك تصدير النسخة الاحتياطية", 403);
    }
    await env.DB.prepare("UPDATE licenses SET device_identity_hash = COALESCE(device_identity_hash, ?), last_validated_at = ?, updated_at = ? WHERE id = ?")
      .bind(identityHash, now, now, license.id).run();
    const refreshed = { ...license, device_identity_hash: license.device_identity_hash || identityHash, last_validated_at: now };
    const token = await signLicense(env, refreshed, now);
    return json({ ok: true, license: token, nextCheckAt: now + 30 * DAY, graceDays: 7 });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "تعذر التحقق من الترخيص");
  }
}

async function adminRoute(request         , env     , path        )                    {
  if (!(await adminAuthorized(request, env))) return fail("غير مصرح", 401);
  const now = Date.now();

  if (request.method === "POST" && path === "/v1/admin/licenses") {
    const body = await readBody(request);
    const type = body.licenseType;
    if (type !== "annual" && type !== "perpetual" && type !== "trial") return fail("نوع الترخيص غير معتمد");
    const duration = type === "perpetual" ? null : Number(body.durationDays ?? (type === "trial" ? 14 : 365));
    if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 3650)) return fail("مدة الترخيص غير صحيحة");
    const code = randomCode();
    const hash = await sha256Hex(code);
    const id = crypto.randomUUID();
    const expiresAt = duration === null ? null : now + duration * DAY;
    await env.DB.prepare(
      "INSERT INTO licenses (id, activation_code_hash, status, license_type, starts_at, expires_at, created_at, updated_at) VALUES (?, ?, 'issued', ?, ?, ?, ?, ?)"
    ).bind(id, hash, type, now, expiresAt, now, now).run();
    return json({ ok: true, licenseId: id, activationCode: code, licenseType: type, status: "issued", startsAt: null, expiresAt: null, durationDays: duration, warning: "يظهر رمز التفعيل مرة واحدة فقط؛ تبدأ المدة عند أول تفعيل ناجح." }, 201);
  }

  if (request.method === "GET" && path === "/v1/admin/licenses") {
    const rows = await env.DB.prepare(
      "SELECT id, status, license_type, starts_at, expires_at, activated_at, last_validated_at, device_thumbprint, created_at FROM licenses ORDER BY created_at DESC LIMIT 500"
    ).all();
    return json({ ok: true, licenses: (rows.results || []).map(row => {
      if (row.status !== "issued") return row;
      const durationDays = row.license_type === "perpetual" ? null :
        typeof row.starts_at === "number" && typeof row.expires_at === "number"
          ? (row.expires_at - row.starts_at) / DAY : null;
      return { ...row, starts_at: null, expires_at: null, duration_days: durationDays };
    }) });
  }

  const match = path.match(/^\/v1\/admin\/licenses\/([0-9a-f-]+)\/(suspend|renew)$/i);
  if (request.method === "POST" && match) {
    const id = match[1];
    const action = match[2];
    const existing = await env.DB.prepare("SELECT * FROM licenses WHERE id = ?").bind(id).first            ();
    if (!existing) return fail("الترخيص غير موجود", 404);
    if (action === "suspend") {
      await env.DB.prepare("UPDATE licenses SET status = 'suspended', updated_at = ? WHERE id = ?").bind(now, id).run();
      return json({ ok: true, status: "suspended" });
    }
    if (existing.status !== "active" && existing.status !== "expired") return fail("لا يمكن تجديد هذا الترخيص في حالته الحالية", 409);
    const body = await readBody(request);
    const days = Number(body.durationDays ?? 365);
    if (!Number.isInteger(days) || days < 1 || days > 3650) return fail("مدة التجديد غير صحيحة");
    const base = existing.expires_at && existing.expires_at > now ? existing.expires_at : now;
    const expiry = base + days * DAY;
    await env.DB.prepare("UPDATE licenses SET status = 'active', expires_at = ?, updated_at = ? WHERE id = ?")
      .bind(expiry, now, id).run();
    return json({ ok: true, expiresAt: expiry, note: "يحتاج الهاتف إلى تحقق متصل لتلقي الترخيص المحدث." });
  }
  return fail("المسار غير موجود", 404);
}

export default {
  async fetch(request         , env     )                    {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return json({ ok: true });
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) return json({ ok: true, service: "mushrifi-license-api" });

    // Harmless integration probe. It is enabled only when the Staging-only
    // TEST_RATE_LIMITER binding is present and never touches the D1 database.
    if (request.method === "GET" && url.pathname === "/__test/rate-limit-probe") {
      if (!env.TEST_RATE_LIMITER) return fail("المسار غير موجود", 404);
      const limited = await enforceRateLimit(request, env, false, true);
      if (limited) return limited;
      return json({ ok: true, probe: "rate-limit" });
    }

    if (url.pathname.startsWith("/v1/admin/")) {
      const limited = await enforceRateLimit(request, env, true);
      if (limited) return limited;
      return adminRoute(request, env, url.pathname);
    }
    if (request.method !== "POST") return fail("الطريقة غير مدعومة", 405);

    if (url.pathname.startsWith("/v1/")) {
      const limited = await enforceRateLimit(request, env);
      if (limited) return limited;
    }

    let body                         ;
    try {
      body = await readBody(request);
    } catch (error) {
      return fail(error instanceof Error ? error.message : "تعذر قراءة الطلب");
    }

    if (url.pathname === "/v1/challenge") return createChallenge(env, body);
    if (url.pathname === "/v1/activate") return activate(env, body);
    if (url.pathname === "/v1/validate") return validateLicense(env, body);
    if (url.pathname === "/v1/recover") return recoverLicense(env, body);
    return fail("المسار غير موجود", 404);
  }
};
