const crypto = require('crypto');
const cfg = require('./_config');

function hasRedis() {
  return Boolean(cfg.REDIS_URL && cfg.REDIS_TOKEN);
}

async function redisCmd(args) {
  if (!hasRedis()) return null;
  const r = await fetch(cfg.REDIS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.REDIS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!r.ok) return null;
  const data = await r.json();
  return data.result ?? null;
}

async function redisGetJson(key) {
  const raw = await redisCmd(['GET', key]);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function redisSetJson(key, value, ttlSeconds) {
  const serialized = JSON.stringify(value);
  if (ttlSeconds && ttlSeconds > 0) {
    return redisCmd(['SET', key, serialized, 'EX', String(Math.floor(ttlSeconds))]);
  }
  return redisCmd(['SET', key, serialized]);
}

function makeShortKey(prefix) {
  const seg = () => crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 4);
  return `${prefix}-${seg()}-${seg()}-${seg()}`;
}

function signData(obj) {
  const payload = Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', cfg.SECRET_KEY).update(payload).digest('base64url').slice(0, 18);
  return `${payload}.${sig}`;
}

function verifyData(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', cfg.SECRET_KEY).update(payload).digest('base64url').slice(0, 18);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch (e) { return null; }
}

function getBaseUrl(req) {
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  return `${proto}://${host}`;
}

module.exports = {
  cfg,
  hasRedis,
  redisCmd,
  redisGetJson,
  redisSetJson,
  makeShortKey,
  signData,
  verifyData,
  getBaseUrl,
};
