const { cfg, hasRedis, redisCmd, redisGetJson, redisSetJson, makeShortKey, signData, verifyData } = require('./_lib');

module.exports = async (req, res) => {
  const token = String(req.query.verify || '').trim();
  const now = Math.floor(Date.now() / 1000);

  if (!token) {
    res.setHeader('Location', '/callback.html?error=' + encodeURIComponent('Thiếu mã xác thực (?verify=...).'));
    return res.status(302).end();
  }

  let session = null;
  if (hasRedis() && token.startsWith('GK_')) {
    session = await redisGetJson(`sess:${token}`);
    if (!session) {
      res.setHeader('Location', '/callback.html?error=' + encodeURIComponent('Mã xác thực không tồn tại, đã được sử dụng hoặc đã hết hạn.'));
      return res.status(302).end();
    }
    // Xóa ngay sau khi đọc (1-time use: CHỐNG F5 / SHARE LINK TUYỆT ĐỐI!)
    await redisCmd(['DEL', `sess:${token}`]);
  } else {
    session = verifyData(token);
    if (!session || session.t !== 's') {
      res.setHeader('Location', '/callback.html?error=' + encodeURIComponent('Mã xác thực không hợp lệ hoặc đã bị chỉnh sửa.'));
      return res.status(302).end();
    }
    if (session.exp < now) {
      res.setHeader('Location', '/callback.html?error=' + encodeURIComponent('Phiên vượt link đã hết hạn (30 phút).'));
      return res.status(302).end();
    }
  }

  const expiresAt = now + (Number(session.hr || 12) * 3600);
  const ttl = expiresAt - now;
  let issuedKey = '';

  if (hasRedis()) {
    // Key ngắn gọn đẹp như serverkey thật (VD: KEY-A1B2-C3D4-E5F6)
    issuedKey = makeShortKey(cfg.KEY_PREFIX);
    await redisSetJson(`key:${issuedKey}`, {
      key: issuedKey,
      app: session.a || 'App',
      provider: session.pn || 'Link',
      hwid: session.h || '',
      created_at: now,
      expires_at: expiresAt,
      banned: false,
    }, ttl);
  } else {
    // Fallback HMAC nếu chưa connect Redis
    const keyPayload = signData({
      t: 'k',
      e: expiresAt,
      h: session.h || '',
      a: session.a || 'App',
      p: session.pn || 'Link',
    });
    issuedKey = `${cfg.KEY_PREFIX}-${keyPayload}`;
  }

  const qs = new URLSearchParams({
    key: issuedKey,
    app: session.a || 'App',
    prov: session.pn || 'Link',
    exp: String(expiresAt),
  });
  res.setHeader('Location', '/callback.html?' + qs.toString());
  return res.status(302).end();
};
