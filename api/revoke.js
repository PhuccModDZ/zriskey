const { cfg, hasRedis, redisGetJson, redisSetJson } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const admin = String(req.query.admin || '');
  const key = String(req.query.key || '').trim().toUpperCase();

  if (admin !== cfg.ADMIN_CODE) {
    return res.status(403).json({ ok: false, error: 'Sai mã Admin' });
  }
  if (!hasRedis()) {
    return res.status(400).json({ ok: false, error: 'Chưa kết nối Upstash Redis trong tab Storage của Vercel' });
  }
  if (!key) {
    return res.status(400).json({ ok: false, error: 'Thiếu tham số key' });
  }

  const rec = await redisGetJson(`key:${key}`);
  if (!rec) {
    return res.status(404).json({ ok: false, error: 'Không tìm thấy key' });
  }

  rec.banned = true;
  const ttl = Math.max(rec.expires_at - Math.floor(Date.now() / 1000), 60);
  await redisSetJson(`key:${key}`, rec, ttl);
  return res.status(200).json({ ok: true, message: `Đã khóa key ${key}` });
};
