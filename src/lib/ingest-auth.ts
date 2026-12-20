import crypto from "node:crypto";

export function verifyBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return false;

  const actualBuf = Buffer.from(token, "utf8");
  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
