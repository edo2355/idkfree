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


// ── TOTP (SHA1, 6 dígitos, 30s) ──────────────────────────────
export function computeTotp(payload: string, timestampMs: number = Date.now()): string {
  const counter = Math.floor(timestampMs / 30000);
  const hmac = crypto.createHmac('sha1', SECRET).update(`${payload}:${counter}`).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary = ((hmac[offset] & 0x7f) << 24) | ((hmac[offset + 1] & 0xff) << 16) | ((hmac[offset + 2] & 0xff) << 8) | (hmac[offset + 3] & 0xff);
  return String(binary % 1000000).padStart(6, '0');
}

export function verifyTotp(payload: string, totp: string, toleranceWindows: number = 1, timestampMs: number = Date.now()): boolean {
  if (!totp || totp.length !== 6 || !/^\d{6}$/.test(totp)) return false;
  for (let w = -toleranceWindows; w <= toleranceWindows; w++) {
    if (computeTotp(payload, timestampMs + w * 30000) === totp) return true;
  }
  return false;
}

export function futureTotps(payload: string, windowsAhead: number, fromTs: number = Date.now()): Array<{ t: number; totp: string }> {
  const out: Array<{ t: number; totp: string }> = [];
  for (let i = 0; i <= windowsAhead; i++) {
    const ts = fromTs + i * 30000;
    out.push({ t: ts, totp: computeTotp(payload, ts) });
  }
  return out;
}

export function buildQrDisplay(payload: string, ts: number = Date.now()): string {
  return `${payload}:${computeTotp(payload, ts)}`;
}
