/**
 * Admin login: one password, stored only as a scrypt hash in
 * data/admin-password. A signed cookie keeps the session for 12 hours;
 * changing the password signs everyone out (the hash is part of the
 * signature). ADMIN_SECRET (server settings) signs the cookies.
 */
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { adminAvailable, paths } from "./paths";

export const COOKIE = "gsauto_admin";
const SESSION_MS = 12 * 60 * 60 * 1000;
const MIN_PASSWORD = 8;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (error, key) => (error ? reject(error) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64url")}$${(await derive(password, salt)).toString("base64url")}`;
}

async function readHash(): Promise<string | null> {
  try {
    const hash = (await fs.readFile(paths.password, "utf8")).trim();
    return hash.startsWith("scrypt$") ? hash : null;
  } catch {
    return null;
  }
}

export async function passwordIsSet(): Promise<boolean> {
  return Boolean(await readHash());
}

export async function checkPassword(password: string): Promise<boolean> {
  const stored = await readHash();
  if (!stored || !password) return false;
  const [, salt, key] = stored.split("$");
  const expected = Buffer.from(key ?? "", "base64url");
  const actual = await derive(password, Buffer.from(salt ?? "", "base64url"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Why a new password is not acceptable (bilingual), or null. */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD) return `密码至少 ${MIN_PASSWORD} 位 · At least ${MIN_PASSWORD} characters`;
  return null;
}

export async function setPassword(password: string) {
  const tmp = `${paths.password}.tmp`;
  await fs.writeFile(tmp, `${await hashPassword(password)}\n`, { mode: 0o660 });
  await fs.rename(tmp, paths.password);
}

function secret(): string | null {
  const value = process.env.ADMIN_SECRET ?? "";
  return value.length >= 32 ? value : null;
}

function sign(expires: number, hash: string, key: string): string {
  return createHmac("sha256", key).update(`${expires}|${hash}`).digest("base64url");
}

export async function createSession(): Promise<{ value: string; maxAge: number } | null> {
  const key = secret();
  const hash = await readHash();
  if (!key || !hash) return null;
  const expires = Date.now() + SESSION_MS;
  return { value: `${expires}.${sign(expires, hash, key)}`, maxAge: SESSION_MS / 1000 };
}

async function validToken(token: string | undefined): Promise<boolean> {
  const key = secret();
  const hash = await readHash();
  if (!adminAvailable || !key || !hash || !token) return false;
  const [exp, sig] = token.split(".");
  const expires = Number(exp);
  if (!Number.isFinite(expires) || expires < Date.now() || !sig) return false;
  const expected = Buffer.from(sign(expires, hash, key));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** For pages: is the visitor signed in? */
export async function isSignedIn(): Promise<boolean> {
  return validToken((await cookies()).get(COOKIE)?.value);
}

/**
 * For admin API routes: signed in, and (for changes) sent by this site's own
 * pages, never by another website on the visitor's behalf.
 */
export async function authorized(request: NextRequest): Promise<boolean> {
  if (!(await validToken(request.cookies.get(COOKIE)?.value))) return false;
  if (request.method === "GET" || request.method === "HEAD") return true;
  return sameSite(request);
}

/** The request comes from this site's own pages (not another website). */
export function sameSite(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function secureCookie(request: NextRequest): boolean {
  return request.headers.get("x-forwarded-proto") === "https" || request.nextUrl.protocol === "https:";
}
