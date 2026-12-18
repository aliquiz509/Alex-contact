
import crypto from "node:crypto";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

// JSON RESPONSE
export function json(res, status, data) {
  res.status(status)
    .setHeader("Content-Type", "application/json; charset=utf-8")
    .send(JSON.stringify(data));
}

// HTTP METHOD VALIDATION
export function method(req, res, allowed) {
  if (!allowed.includes(req.method)) {
    res.setHeader("Allow", allowed.join(", "));
    json(res, 405, { error: "Méthode non autorisée." });
    return false;
  }
  return true;
}

// FIREBASE ADMIN INITIALIZATION
export function db() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();

    const rawKey = process.env.FIREBASE_PRIVATE_KEY || "";

    const privateKey = rawKey
      .replace(/^["']|["']$/g, "")
      .replace(/\\n/g, "\n")
      .replace(/\r\n/g, "\n")
      .trim();

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "Configuration Firebase Admin incomplète dans les variables Vercel."
      );
    }

    if (
      !privateKey.startsWith("-----BEGIN PRIVATE KEY-----") ||
      !privateKey.endsWith("-----END PRIVATE KEY-----")
    ) {
      throw new Error(
        "FIREBASE_PRIVATE_KEY invalide : format PEM incorrect."
      );
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey
      }),
      projectId
    });
  }

  return getFirestore();
}

// ENVIRONMENT VARIABLE
export function env(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Variable ${name} manquante.`);
  }

  return value;
}

// CONSTANT-TIME STRING COMPARISON
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }

  const aa = Buffer.from(a);
  const bb = Buffer.from(b);

  return aa.length === bb.length &&
    crypto.timingSafeEqual(aa, bb);
}

// SIGN ADMIN SESSION
export function sign(payload) {
  const body = Buffer.from(
    JSON.stringify(payload)
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", env("SESSION_SECRET"))
    .update(body)
    .digest("base64url");

  return `${body}.${signature}`;
}

// VERIFY ADMIN SESSION
export function verify(token) {
  try {
    const [body, signature] = String(token || "").split(".");

    if (!body || !signature) return null;

    const expected = crypto
      .createHmac("sha256", env("SESSION_SECRET"))
      .update(body)
      .digest("base64url");

    if (!safeEqual(signature, expected)) return null;

    const data = JSON.parse(
      Buffer.from(body, "base64url").toString()
    );

    if (
      data.sub !== "admin" ||
      !Number.isFinite(data.exp) ||
      data.exp < Date.now()
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

// REQUIRE ADMIN AUTHENTICATION
export function requireAdmin(req, res) {
  const token = (req.headers.cookie || "")
    .split(";")
    .map(item => item.trim())
    .find(item => item.startsWith("alex_admin="))
    ?.slice("alex_admin=".length);

  const session = verify(token);

  if (!session) {
    json(res, 401, {
      error: "Session administrateur expirée. Reconnectez-vous."
    });

    return false;
  }

  return true;
}

// ORIGIN VALIDATION
export function originAllowed(req) {
  const origin = req.headers.origin;
  const allowed = process.env.APP_ORIGIN?.trim();

  if (!origin) return true;
  if (allowed) return origin === allowed;

  const host = req.headers.host;

  return !!host && (
    origin === `https://${host}` ||
    origin === `http://${host}`
  );
}

// CONTACT VALIDATION
export function validateContact(body) {
  const fullName = String(body.fullName || "")
    .trim()
    .replace(/\s+/g, " ");

  const country = String(body.country || "").toUpperCase();
  const category = String(body.category || "");

  if (
    fullName.length < 2 ||
    fullName.length > 80 ||
    /[<>]/.test(fullName)
  ) {
    throw new Error("Nom complet invalide.");
  }

  if (!/^[A-Z]{2}$/.test(country)) {
    throw new Error("Pays invalide.");
  }

  if (!["Femme", "Homme", "Lesbienne"].includes(category)) {
    throw new Error("Catégorie invalide.");
  }

  const phoneText = String(body.phone || "").trim();
  const parsed = parsePhoneNumberFromString(phoneText, country);

  if (!parsed || !parsed.isValid()) {
    throw new Error("Numéro WhatsApp invalide.");
  }

  const categoryEmoji = {
    Femme: "👧",
    Homme: "👦",
    Lesbienne: "🏳️‍🌈"
  }[category];

  return {
    fullName,
    country,
    phone: phoneText,
    phoneE164: parsed.number,
    category,
    emoji: categoryEmoji,
    generatedName: `${fullName} 🔥AV1${categoryEmoji}`
  };
}

// RATE LIMIT IDENTIFICATION
export function rateKey(req) {
  const ip = String(
    req.headers["x-forwarded-for"] ||
    req.socket?.remoteAddress ||
    "unknown"
  )
    .split(",")[0]
    .trim();

  return crypto
    .createHmac("sha256", env("SESSION_SECRET"))
    .update(ip)
    .digest("hex");
}

// RATE LIMIT
export async function rateLimit(
  database,
  key,
  limit = 8,
  windowMs = 60 * 60 * 1000
) {
  const ref = database.collection("rateLimits").doc(key);
  const now = Date.now();

  return database.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.exists ? snapshot.data() : {};

    const start = data.start || now;
    const expired = now - start > windowMs;

    const count = expired ? 1 : (data.count || 0) + 1;

    transaction.set(ref, {
      start: expired ? now : start,
      count,
      expiresAt: new Date(now + windowMs * 2)
    }, { merge: true });

    return count <= limit;
  });
}

// FIRESTORE TIMESTAMP CONVERSION
export function timestampToIso(value) {
  if (value?.toDate) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return value || new Date().toISOString();
}

// CONTACT DOCUMENT FORMAT
export function contactData(snapshot) {
  const data = snapshot.data();

  return {
    ...data,
    id: snapshot.id,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt)
  };
}
