// ===============================================================
// FILE CẤU HÌNH DUY NHẤT (Bạn chỉ cần dán API Key vào đây)
// Nếu bạn đã thêm biến trên Vercel Environment Variables thì web
// sẽ TỰ ĐỘNG ưu tiên biến trên Vercel.
// ===============================================================

module.exports = {
  // Chuỗi bí mật ký key (hãy đổi thành chuỗi bất kỳ của riêng bạn)
  SECRET_KEY: process.env.SECRET_KEY || 'ZRISKEY-12351-ASQQ',

  // Tiền tố của Key (VD: KEY -> KEY-A1B2-C3D4-E5F6)
  KEY_PREFIX: (process.env.KEY_PREFIX || 'ZRISKEY').toUpperCase().replace(/[^A-Z0-9]/g, ''),

  // Mã Admin để gọi API khóa/mở khóa key (/api/revoke?admin=...&key=...)
  ADMIN_CODE: process.env.ADMIN_CODE || '0412',

  // API Token của các web vượt link
  PROVIDERS: {
    l4m: {
      name: 'Link4M',
      apiKey: process.env.LINK4M_API_KEY || 'https://link4m.co/api-shorten/v2?api=6ab3afe4da0f6605066af30b&url=yourdestinationlink.com', // <-- Dán API Link4M vào giữa hai dấu ''
      endpoint: 'https://link4m.co/api-shorten/v2?api={API_KEY}&url={URL}',
      jsonField: 'shortenedUrl',
    },
    layma: {
      name: 'LayMa',
      apiKey: process.env.LAYMA_API_KEY || '', // <-- Dán API LayMa vào giữa hai dấu ''
      endpoint: 'https://api.layma.net/api/admin/shortlink/quicklink?tokenUser={API_KEY}&format=json&url={URL}',
      jsonField: 'html',
    },
    yeumoney: {
      name: 'YeuMoney',
      apiKey: process.env.YEUMONEY_API_KEY || '', // <-- Dán API YeuMoney vào giữa hai dấu ''
      endpoint: 'https://yeumoney.com/QL_api.php?token={API_KEY}&format=json&url={URL}',
      jsonField: 'shortenedUrl',
    },
  },

  // Upstash Redis / Vercel KV (Tự động nhận khi nhấn Connect ở tab Storage trên Vercel!)
  REDIS_URL: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  REDIS_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
};
