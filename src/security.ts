/** Pure functions for the Security Lab. Nothing here sends data anywhere. */
export interface Strength {
  bits: number;
  label: "Very weak" | "Weak" | "Fair" | "Strong" | "Very strong";
  tips: string[];
}

const COMMON = ["password", "123456", "qwerty", "admin", "letmein", "welcome", "iloveyou"];

export function passwordStrength(pw: string): Strength {
  const sets: [RegExp, number][] = [
    [/[a-z]/, 26],
    [/[A-Z]/, 26],
    [/\d/, 10],
    [/[^a-zA-Z\d]/, 33],
  ];
  const pool = sets.reduce((n, [re, size]) => n + (re.test(pw) ? size : 0), 0);
  let bits = pw ? pw.length * Math.log2(pool) : 0;
  const tips: string[] = [];
  if (COMMON.some((word) => pw.toLowerCase().includes(word))) {
    bits = Math.min(bits, 20);
    tips.push("Avoid common words and patterns.");
  }
  if (new Set(pw).size <= 3 && pw) {
    bits = Math.min(bits, 15);
    tips.push("Avoid repeating the same characters.");
  }
  if (pw.length < 14) tips.push("Use 14 characters or more.");
  const label =
    bits < 30 ? "Very weak" : bits < 50 ? "Weak" : bits < 70 ? "Fair" : bits < 100 ? "Strong" : "Very strong";
  return { bits: Math.round(bits), label, tips };
}

export function generatePassword(length: number): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+?";
  const size = Math.max(12, Math.min(64, Math.floor(length) || 20));
  const limit = 256 - (256 % alphabet.length); // rejection sampling avoids modulo bias
  let out = "";
  const byte = new Uint8Array(1);
  while (out.length < size) {
    crypto.getRandomValues(byte);
    if (byte[0]! < limit) out += alphabet[byte[0]! % alphabet.length];
  }
  return out;
}

export type HashName = "SHA-256" | "SHA-384" | "SHA-512";

const hex = (buf: ArrayBuffer): string =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export async function digest(algorithm: HashName, text: string, key = ""): Promise<string> {
  const data = new TextEncoder().encode(text);
  if (!key) return hex(await crypto.subtle.digest(algorithm, data));
  const imported = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: algorithm },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", imported, data));
}

export function toBase64(text: string): string {
  return btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(""));
}

export function fromBase64(value: string): string {
  const clean = value.trim().replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function decodeJwt(token: string): { header: unknown; payload: unknown; expired: boolean | null } {
  const pieces = token.trim().split(".");
  if (pieces.length !== 3) throw new Error("A JWT has three parts separated by dots.");
  const header: unknown = JSON.parse(fromBase64(pieces[0]!));
  const payload: unknown = JSON.parse(fromBase64(pieces[1]!));
  const exp =
    typeof payload === "object" && payload !== null && "exp" in payload ? payload.exp : undefined;
  return { header, payload, expired: typeof exp === "number" ? exp * 1000 < Date.now() : null };
}

export interface HeaderCheck {
  name: string;
  ok: boolean;
  advice: string;
}

export function auditHeaders(raw: string): HeaderCheck[] {
  const found = new Map<string, string>();
  for (const line of raw.split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) found.set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim().toLowerCase());
  }
  const rule = (name: string, test: (v: string) => boolean, advice: string): HeaderCheck => {
    const value = found.get(name.toLowerCase());
    return { name, ok: value !== undefined && test(value), advice };
  };
  const csp = found.get("content-security-policy") ?? "";
  return [
    rule("Strict-Transport-Security", (v) => Number(/max-age=(\d+)/.exec(v)?.[1]) >= 15552000, "Set max-age to at least six months."),
    rule("Content-Security-Policy", (v) => !v.includes("'unsafe-eval'") && /(default|script)-src/.test(v), "Restrict script sources and avoid 'unsafe-eval'."),
    rule("X-Content-Type-Options", (v) => v === "nosniff", "Set it to nosniff."),
    {
      name: "Clickjacking protection",
      ok: csp.includes("frame-ancestors") || ["deny", "sameorigin"].includes(found.get("x-frame-options") ?? ""),
      advice: "Use frame-ancestors in CSP or X-Frame-Options: DENY.",
    },
    rule("Referrer-Policy", (v) => v !== "unsafe-url", "Use strict-origin-when-cross-origin."),
    rule("Permissions-Policy", (v) => v.length > 0, "Turn off browser features you do not use."),
  ];
}
