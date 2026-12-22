const TOKEN_BUCKET = `
local capacity = tonumber(ARGV[1]) * 1000
local rate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local tokens = tonumber(redis.call('HGET', KEYS[1], 'tokens')) or capacity
local updated = tonumber(redis.call('HGET', KEYS[1], 'updated')) or now
tokens = math.min(capacity, tokens + math.max(0, now - updated) * rate)
if tokens < 1000 then
  local wait = math.ceil((1000 - tokens) / rate)
  redis.call('HSET', KEYS[1], 'tokens', tokens, 'updated', now)
  redis.call('PEXPIRE', KEYS[1], 3600000)
  return {0, wait}
end
tokens = tokens - 1000
redis.call('HSET', KEYS[1], 'tokens', tokens, 'updated', now)
redis.call('PEXPIRE', KEYS[1], 3600000)
return {1, 0}
`;

export async function tryTakeToken(redis, key, { capacity, refillPerSecond }) {
  const result = await redis.eval(TOKEN_BUCKET, {
    keys: [key],
    arguments: [String(capacity), String(refillPerSecond), String(Date.now())],
  });
  const [allowed, waitMs] = result.map(Number);
  return { allowed: allowed === 1, waitMs };
}

export async function takeToken(redis, key, limit) {
  while (true) {
    const result = await tryTakeToken(redis, key, limit);
    if (result.allowed) return;
    await new Promise((resolve) => setTimeout(resolve, Math.min(result.waitMs, 5000)));
  }
}

const RELEASE_LOCK = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;

export async function releaseLock(redis, key, token) {
  await redis.eval(RELEASE_LOCK, { keys: [key], arguments: [token] });
}
