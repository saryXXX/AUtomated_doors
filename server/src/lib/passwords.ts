import { hash, verify } from "@node-rs/argon2";
import { randomBytes } from "node:crypto";

// Argon2id with OWASP's recommended minimum cost (19 MiB, 2 passes).
const opts = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (pw: string) => hash(pw, opts);
export const checkPassword = (stored: string, pw: string) => verify(stored, pw).catch(() => false);

/** A hash to verify against when the account does not exist, so timing does not reveal it. */
export const dummyHash = hashPassword(randomBytes(16).toString("hex"));

export function passwordProblem(pw: string, email: string): string | null {
  if (pw.length < 12) return "Use at least 12 characters.";
  if (pw.length > 200) return "Use at most 200 characters.";
  if (pw.toLowerCase().includes(email.split("@")[0].toLowerCase())) return "Do not include your email name.";
  if (new Set(pw).size < 5) return "Use more different characters.";
  return null;
}

/** A readable temporary password: 4 groups of 5 letters and digits, no look-alikes. */
export function temporaryPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = randomBytes(20);
  return Array.from({ length: 4 }, (_, g) => Array.from({ length: 5 }, (_, i) => abc[b[g * 5 + i] % abc.length]).join("")).join("-");
}
