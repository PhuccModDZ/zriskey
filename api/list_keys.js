const { cfg, hasRedis, redisCmd } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const admin = String(req.query.admin || '');
  if (admin !== cfg.ADMIN_CODE) {
    return res.status(403).json({ ok: false, error: 'Sai mã Admin' });
  }
  if (!hasRedis()) {
    return res.status(200).json({ ok: true, redis: false, keys: [] });
  }

  const keyNames = await redisCmd(['KEYS', 'key:*']);
  if (!Array.isArray(keyNames) || !keyNames.length) {
    return res.status(200).json({ ok: true, redis: true, keys: [] });
  }

  const raws = await redisCmd(['MGET', ...keyNames.slice(0, 100)]);
  const list = [];
  if (Array.isArray(raws)) {
    for (const r of raws) {
      if (!r) continue;
      try { list.push(JSON.parse(r)); } catch (e) {}
    }
  }
  list.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
  return res.status(200).json({ ok: true, redis: true, keys: list });
};
