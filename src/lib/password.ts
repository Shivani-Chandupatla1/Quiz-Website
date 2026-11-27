// =============================================================================
// Password hashing (server only).
// We never store plain passwords. Instead we store "salt:hash" where:
//   - salt is 16 random bytes (so two users with the same password get
//     different hashes)
//   - hash is derived with scrypt, a deliberately slow algorithm that makes
//     brute-force guessing expensive.
// Uses only Node's built-in `crypto` module — no extra packages needed.
// =============================================================================
import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

// scrypt is callback-based; promisify lets us `await` it.
const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

const KEY_LENGTH = 64;

/** Turn a plain password into a "salt:hash" string for storage. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${hash.toString("hex")}`;
}

/** Check a plain password against a stored "salt:hash" string. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, salt, KEY_LENGTH);

  // timingSafeEqual compares in constant time so attackers can't learn
  // anything from how long the comparison takes.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
