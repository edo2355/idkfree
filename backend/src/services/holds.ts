import { redis, isUpstashConfigured } from './upstash.js';

const HOLD_TTL_SECONDS = 600;

const LUA_RESERVE = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local qty = tonumber(ARGV[2])
local ttl_ms = tonumber(ARGV[3])
local order_id = ARGV[4]
local capacity_remaining = tonumber(ARGV[5])

local expired = redis.call('ZRANGEBYSCORE', key, 0, now)
for _, member in ipairs(expired) do
  redis.call('ZREM', key, member)
end

local active = redis.call('ZRANGEBYSCORE', key, now, '+inf')
local active_qty = 0
for _, member in ipairs(active) do
  local q = string.match(member, ':(%d+)$')
  if q then active_qty = active_qty + tonumber(q) end
end

if active_qty + qty > capacity_remaining then
  return {0, active_qty, capacity_remaining}
end

local expiry = now + ttl_ms
local member = order_id .. ':' .. qty
redis.call('ZADD', key, expiry, member)
return {1, active_qty + qty, capacity_remaining}
`;

export interface ReserveResult {
  ok: boolean;
  activeQty: number;
  capacityRemaining: number;
}

export async function reserveHold(
  ticketTypeId: string,
  orderId: string,
  qty: number,
  capacityRemaining: number,
  ttlSeconds: number = HOLD_TTL_SECONDS,
): Promise<ReserveResult> {
  if (!isUpstashConfigured()) {
    return { ok: true, activeQty: 0, capacityRemaining };
  }
  const key = `holds:${ticketTypeId}`;
  const now = Date.now();
  const ttlMs = ttlSeconds * 1000;
  const result = await redis.eval(LUA_RESERVE, [key], [now, qty, ttlMs, orderId, capacityRemaining]);
  if (!Array.isArray(result) || result.length < 3) {
    return { ok: true, activeQty: 0, capacityRemaining };
  }
  return {
    ok: Number(result[0]) === 1,
    activeQty: Number(result[1]),
    capacityRemaining: Number(result[2]),
  };
}

export async function releaseHold(
  ticketTypeId: string,
  orderId: string,
  qty?: number,
): Promise<void> {
  if (!isUpstashConfigured()) return;
  const key = `holds:${ticketTypeId}`;
  if (qty != null) {
    await redis.zrem(key, `${orderId}:${qty}`);
    return;
  }
  const members = await redis.zrange(key, 0, -1);
  if (Array.isArray(members)) {
    for (const m of members) {
      if (typeof m === 'string' && m.startsWith(`${orderId}:`)) {
        await redis.zrem(key, m);
      }
    }
  }
}

export async function getActiveHolds(ticketTypeId: string): Promise<number> {
  if (!isUpstashConfigured()) return 0;
  const key = `holds:${ticketTypeId}`;
  const now = Date.now();
  const result = await redis.zrangeByScore(key, now, '+inf');
  if (!Array.isArray(result)) return 0;
  let sum = 0;
  for (const m of result) {
    if (typeof m === 'string') {
      const q = m.match(/:(\d+)$/);
      if (q) sum += Number(q[1]);
    }
  }
  return sum;
}
