import crypto from "crypto";
import { cookies } from "next/headers";

export const MGMT_COOKIE_NAME = "lips_mgmt_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getPasscode() {
  return (process.env.MANAGEMENT_PASSCODE || "").trim();
}

function getSigningSecret() {
  const base =
    process.env.MANAGEMENT_SESSION_SECRET ||
    process.env.MANAGEMENT_PASSCODE ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "";
  return crypto.createHash("sha256").update(`lips-mgmt-v1:${base}`).digest();
}

export function isPasscodeConfigured() {
  return getPasscode().length > 0;
}

export function verifyPasscode(input) {
  const expected = getPasscode();
  const actual = String(input || "").trim();
  if (!expected || !actual) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(actual, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken() {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ role: "management", exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !isPasscodeConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed.role !== "management") return false;
    if (typeof parsed.exp !== "number" || parsed.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function isManagementAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get(MGMT_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  return {
    name: MGMT_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
