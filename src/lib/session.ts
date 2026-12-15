import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { User } from "@/generated/prisma/client";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-insecure-secret-change-me-in-production"
);

export const SESSION_COOKIE = "nova_session";
export const OTP_COOKIE = "nova_otp";
export const WIRE_COOKIE = "nova_wire";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const OTP_TTL_SECONDS = 60 * 10; // 10 minutes
const WIRE_TTL_SECONDS = 60 * 15; // 15 minutes — re-verification window for wire transfers

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

async function signToken(userId: string, ttlSeconds: number, purpose: string) {
  return new SignJWT({ sub: userId, purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(secret);
}

async function readToken(cookieName: string, purpose: string): Promise<string | null> {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (payload.purpose !== purpose || typeof payload.sub !== "string") return null;
    return payload.sub;
  } catch {
    return null;
  }
}

/** Creates the long-lived session cookie after a successful OTP verification. */
export async function createSession(userId: string) {
  const token = await signToken(userId, SESSION_TTL_SECONDS, "session");
  const store = await cookies();
  store.set(SESSION_COOKIE, token, { ...cookieBase, maxAge: SESSION_TTL_SECONDS });
}

/** Sets the short-lived cookie used between "password OK" and "OTP verified". */
export async function setOtpPending(userId: string) {
  const token = await signToken(userId, OTP_TTL_SECONDS, "otp");
  const store = await cookies();
  store.set(OTP_COOKIE, token, { ...cookieBase, maxAge: OTP_TTL_SECONDS });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(OTP_COOKIE);
}

export async function clearOtp() {
  const store = await cookies();
  store.delete(OTP_COOKIE);
}

export async function getOtpPendingUserId(): Promise<string | null> {
  return readToken(OTP_COOKIE, "otp");
}

/** Grants a short-lived authorization to use the wire transfer page. */
export async function setWireVerified(userId: string) {
  const token = await signToken(userId, WIRE_TTL_SECONDS, "wire");
  const store = await cookies();
  store.set(WIRE_COOKIE, token, { ...cookieBase, maxAge: WIRE_TTL_SECONDS });
}

export async function clearWireVerified() {
  const store = await cookies();
  store.delete(WIRE_COOKIE);
}

export async function getWireVerifiedUserId(): Promise<string | null> {
  return readToken(WIRE_COOKIE, "wire");
}

/**
 * Returns the signed-in user (any status), or null.
 * Callers decide how to treat FROZEN users (show suspended screen / block mutations).
 */
export async function getSessionUser(): Promise<User | null> {
  const userId = await readToken(SESSION_COOKIE, "session");
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user ?? null;
}

export function otpCode(): string {
  return process.env.OTP_DEMO_CODE || "245424";
}
