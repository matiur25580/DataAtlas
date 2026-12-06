import { createHmac, createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { env } from "../../config/env.js";
const scrypt = promisify(scryptCallback);
async function derive(password: string, salt: string): Promise<Buffer> { return await scrypt(password, salt, 64) as Buffer; }
export async function hashPassword(password: string): Promise<string> { const salt = randomBytes(16).toString("hex"); const key = await derive(password, salt); return `${salt}:${key.toString("hex")}`; }
export async function verifyPassword(password: string, stored: string): Promise<boolean> { const [salt, expected] = stored.split(":"); if (!salt || !expected) return false; const actual = await derive(password, salt); const target = Buffer.from(expected, "hex"); return target.length === actual.length && timingSafeEqual(actual, target); }
function encode(value: object): string { return Buffer.from(JSON.stringify(value)).toString("base64url"); }
export function signAccessToken(userId: string): string { const header = encode({ alg: "HS256", typ: "JWT" }); const payload = encode({ sub: userId, exp: Math.floor(Date.now() / 1000) + 900 }); const input = `${header}.${payload}`; return `${input}.${createHmac("sha256", env.JWT_ACCESS_SECRET).update(input).digest("base64url")}`; }
export function verifyAccessToken(token: string): { userId: string } | null { const parts = token.split("."); if (parts.length !== 3) return null; const input = `${parts[0]}.${parts[1]}`; const expected = createHmac("sha256", env.JWT_ACCESS_SECRET).update(input).digest(); const actual = Buffer.from(parts[2] ?? "", "base64url"); if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null; try { const payload = JSON.parse(Buffer.from(parts[1] ?? "", "base64url").toString()) as { sub?: string; exp?: number }; if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null; return { userId: payload.sub }; } catch { return null; } }
export function newRefreshToken(): string { return randomBytes(48).toString("base64url"); }
export function digestToken(token: string): string { return createHash("sha256").update(token).digest("hex"); }
export const refreshCookie = "dataatlas_refresh";
export const refreshCookieOptions = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/auth", maxAge: 30 * 24 * 60 * 60 * 1000 };