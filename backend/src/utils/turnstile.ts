// Turnstile verification (Cloudflare)
export async function verifyTurnstile(token?: string): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const enforce = process.env.TURNSTILE_ENFORCE === 'true';
  if (!secret || !enforce) return { ok: true };
  if (!token) return { ok: false, error: 'Turnstile token faltante' };
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }).toString(),
    });
    const data: any = await res.json();
    return data.success ? { ok: true } : { ok: false, error: 'Turnstile inválido' };
  } catch {
    return { ok: false, error: 'Error verificando Turnstile' };
  }
}
