import crypto from 'crypto';

const SECRET = process.env.CARD_SECRET || process.env.JWT_SECRET || 'idk-fallback-secret-change-me';

export function signQr(payload: string): string {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('hex').slice(0, 32);
}

export function verifyQr(payload: string, sig: string | null | undefined): boolean {
  if (!sig || sig.length !== 32) return false;
  const expected = signQr(payload);
  if (sig.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}
