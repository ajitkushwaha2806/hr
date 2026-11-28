import crypto from "crypto";

const KEY_LEN = 64;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await new Promise((resolve, reject) => {
    crypto.scrypt(String(password), salt, KEY_LEN, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(storedHash, plainPassword) {
  if (!storedHash || !plainPassword) return false;
  try {
    if (storedHash.startsWith("scrypt:")) {
      const [, salt, keyHex] = storedHash.split(":");
      if (!salt || !keyHex) return false;
      const expectedBuffer = Buffer.from(keyHex, "hex");
      const derivedKey = await new Promise((resolve, reject) => {
        crypto.scrypt(String(plainPassword), salt, KEY_LEN, (err, key) => {
          if (err) reject(err);
          else resolve(key);
        });
      });
      if (derivedKey.length !== expectedBuffer.length) return false;
      return crypto.timingSafeEqual(derivedKey, expectedBuffer);
    }

    // Legacy argon2 fallback if present
    const argon2 = (await import("argon2")).default;
    return await argon2.verify(storedHash, String(plainPassword));
  } catch {
    return false;
  }
}
