import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { config } from "../config.ts";

const key = Buffer.from(config.appKey, "hex");

/** Binary values as Prisma stores them. */
export type Bytes = Uint8Array<ArrayBuffer>;
const bytes = (b: Buffer): Bytes => new Uint8Array(b);

/** AES-256-GCM. Output: 12-byte nonce, 16-byte tag, ciphertext. */
export function seal(plain: Buffer): Bytes {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return bytes(Buffer.concat([iv, c.getAuthTag(), body]));
}

export function open(sealed: Uint8Array): Buffer {
  const box = Buffer.from(sealed);
  const d = createDecipheriv("aes-256-gcm", key, box.subarray(0, 12));
  d.setAuthTag(box.subarray(12, 28));
  return Buffer.concat([d.update(box.subarray(28)), d.final()]);
}

export const sha256 = (data: string | Uint8Array): Bytes => bytes(createHash("sha256").update(data).digest());
export const token = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && timingSafeEqual(a, b);
