const crypto = require('crypto');
const { cfg, hasRedis, redisSetJson, signData, getBaseUrl } = require('./_lib');

module.exports = async (req, res) => {
  const providerId = String(req.query.provider || 'l4m');
  const appName = String(req.query.app || 'FrostKey App').slice(0, 48);
  const hwid = String(req.query.hwid || '').trim().slice(0, 64);
  const hours = Math.min(Math.max(parseInt(req.query.hours || '12', 10) || 12, 1), 168);

  const prov = cfg.PROVIDERS[providerId];
  if (!prov) return res.status(400).send('Cổng vượt link không hợp lệ.');

  if (!prov.apiKey) {
    return res.status(500).send(
      `Chưa nhập API Key cho ${prov.name}. Hãy mở file api/_config.js dán API Key vào (hoặc thêm biến trên Vercel).`
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const nonce = crypto.randomBytes(6).toString('hex');
  const sessionObj = {
    t: 's',
    p: providerId,
    pn: prov.name,
    a: appName,
    h: hwid,
    hr: hours,
    n: nonce,
    exp: now + 1800, // 30 phút chờ vượt link
  };

  let verifyParam = '';
  if (hasRedis()) {
    verifyParam = `GK_${nonce.toUpperCase()}`;
    await redisSetJson(`sess:${verifyParam}`, { ...sessionObj, used: false }, 1800);
  } else {
    verifyParam = signData(sessionObj);
  }

  const baseUrl = getBaseUrl(req);
  const callbackUrl = `${baseUrl}/api/callback?verify=${encodeURIComponent(verifyParam)}`;
  const apiUrl = prov.endpoint
    .replace('{API_KEY}', encodeURIComponent(prov.apiKey))
    .replace('{URL}', encodeURIComponent(callbackUrl));

  try {
    const r = await fetch(apiUrl);
    const data = await r.json();
    const shortLink = data?.[prov.jsonField] || data?.shortenedUrl || data?.url || data?.shortLink || '';
    if (!shortLink || (!shortLink.startsWith('https://') && !shortLink.startsWith('http://'))) {
      return res.status(502).send(`API ${prov.name} không trả về link hợp lệ. Kiểm tra lại API Key!`);
    }
    res.setHeader('Location', shortLink);
    return res.status(302).end();
  } catch (err) {
    return res.status(502).send(`Không kết nối được tới API ${prov.name}.`);
  }
};
