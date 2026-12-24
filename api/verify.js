const { cfg, hasRedis, redisGetJson, redisSetJson, verifyData } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const rawKey = String(req.query.key || '').trim();
  const hwid = String(req.query.hwid || '').trim().slice(0, 64);
  const now = Math.floor(Date.now() / 1000);

  if (!rawKey) {
    return res.status(200).json({ valid: false, reason: 'Thiếu tham số key' });
  }

  // 1. Redis mode (Anti-bypass 100%, 1 Key = 1 HWID, có thể khóa key từ xa)
  if (hasRedis() && rawKey.toUpperCase().startsWith(`${cfg.KEY_PREFIX}-`) && !rawKey.includes('.')) {
    const keyUpper = rawKey.toUpperCase();
    const rec = await redisGetJson(`key:${keyUpper}`);
    if (!rec) {
      return res.status(200).json({ valid: false, reason: 'Key không tồn tại hoặc đã hết hạn' });
    }
    if (rec.banned) {
      return res.status(200).json({ valid: false, reason: 'Key đã bị quản trị viên khóa' });
    }
    if (rec.expires_at < now) {
      return res.status(200).json({ valid: false, reason: 'Key đã hết hạn' });
    }

    // Tự động khóa vào thiết bị đầu tiên kích hoạt nếu lúc getkey chưa nhập HWID
    if (hwid) {
      if (!rec.hwid) {
        rec.hwid = hwid;
        await redisSetJson(`key:${keyUpper}`, rec, rec.expires_at - now);
      } else if (rec.hwid !== hwid) {
        return res.status(200).json({ valid: false, reason: 'Key đã gắn với thiết bị (HWID) khác' });
      }
    }

    return res.status(200).json({
      valid: true,
      key: rec.key,
      app: rec.app,
      hwid: rec.hwid || '',
      provider: rec.provider,
      expires_at: rec.expires_at,
      expires_in: rec.expires_at - now,
    });
  }

  // 2. HMAC fallback (nếu chưa kết nối Redis)
  const prefixDash = `${cfg.KEY_PREFIX}-`;
  const token = rawKey.startsWith(prefixDash) ? rawKey.slice(prefixDash.length) : rawKey;
  const data = verifyData(token);
  if (!data || data.t !== 'k') {
    return res.status(200).json({ valid: false, reason: 'Key không hợp lệ hoặc sai chữ ký' });
  }
  if (data.e < now) {
    return res.status(200).json({ valid: false, reason: 'Key đã hết hạn' });
  }
  if (data.h && hwid && data.h !== hwid) {
    return res.status(200).json({ valid: false, reason: 'Key đã gắn với thiết bị (HWID) khác' });
  }

  return res.status(200).json({
    valid: true,
    key: rawKey,
    app: data.a || '',
    hwid: data.h || '',
    provider: data.p || '',
    expires_at: data.e,
    expires_in: data.e - now,
  });
};
