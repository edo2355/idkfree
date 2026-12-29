const URL = process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';

export function isUpstashConfigured(): boolean {
  return Boolean(URL && TOKEN);
}

async function cmd(...args: (string | number)[]): Promise<any | null> {
  if (!isUpstashConfigured()) return null;
  try {
    const resp = await fetch(URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    if (!resp.ok) return null;
    const data: any = await resp.json();
    return data?.result ?? null;
  } catch {
    return null;
  }
}

export const redis = {
  get: (k: string) => cmd('GET', k),
  set: (k: string, v: string, ex?: number) => (ex ? cmd('SET', k, v, 'EX', ex) : cmd('SET', k, v)),
  del: (k: string) => cmd('DEL', k),
  incr: (k: string) => cmd('INCR', k),
  decr: (k: string) => cmd('DECR', k),
  expire: (k: string, sec: number) => cmd('EXPIRE', k, sec),
};
