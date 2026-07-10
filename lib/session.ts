import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "sbi_session";
const SECRET = process.env.SESSION_SECRET || "dev-only-insecure-secret";

export type SessionPayload = {
  userId: string;
  role: "EMPLOYEE" | "ADMIN";
  name: string;
};

function sign(value: string) {
  return createHmac("sha256", SECRET).update(value).digest("hex");
}

export function createSessionCookieValue(payload: SessionPayload): string {
  const json = JSON.stringify(payload);
  const base = Buffer.from(json, "utf8").toString("base64url");
  const signature = sign(base);
  return `${base}.${signature}`;
}

export function verifySessionCookieValue(cookieValue: string | undefined): SessionPayload | null {
  if (!cookieValue) return null;
  const [base, signature] = cookieValue.split(".");
  if (!base || !signature) return null;
  const expected = sign(base);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const json = Buffer.from(base, "base64url").toString("utf8");
    return JSON.parse(json) as SessionPayload;
  } catch {
    return null;
  }
}

// Server Components / Route Handlers: read the current session.
export function getSession(): SessionPayload | null {
  const cookieStore = cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionCookieValue(raw);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
