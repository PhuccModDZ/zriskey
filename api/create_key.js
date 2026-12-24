const { cfg, hasRedis, redisSetJson, makeShortKey, signData } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const admin = String(req.query.admin || '');
  if (admin !== cfg.ADMIN_CODE) {
    return res.status(403).json({ ok: false, error: 'Sai mã Admin' });
  }

  const hours = Math.min(Math.max(parseInt(req.query.hours || '24', 10) || 24, 1), 87600);
  const hwid = String(req.query.hwid || '').trim().slice(0, 64);
  const app = String(req.query.app || 'VIP Manual').trim().slice(0, 48);
  const customKey = String(req.query.custom || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);

  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + hours * 3600;
  const ttl = expiresAt - now;

  if (hasRedis()) {
    const key = customKey || makeShortKey(cfg.KEY_PREFIX);
    const rec = {
      key,
      app,
      provider: 'Admin tạo thủ công',
      hwid,
      created_at: now,
      expires_at: expiresAt,
      banned: false,
    };
    const saved = await redisSetJson(`key:${key}`, rec, ttl);
    if (saved !== 'OK') {
      return res.status(500).json({ ok: false, error: 'Không lưu được vào Upstash Redis. Kiểm tra lại kết nối Storage trên Vercel.' });
    }
    return res.status(200).json({ ok: true, mode: 'redis', ...rec });
  }

  // Fallback HMAC nếu chưa kết nối Upstash Redis
  const keyPayload = signData({ t: 'k', e: expiresAt, h: hwid, a: app, p: 'Admin' });
  const key = `${cfg.KEY_PREFIX}-${keyPayload}`;
  return res.status(200).json({
    ok: true,
    mode: 'hmac',
    key,
    app,
    hwid,
    expires_at: expiresAt,
    note: 'Chưa kết nối Upstash Redis nên key dùng chữ ký HMAC (không đặt tên tùy chỉnh được).',
  });
};
