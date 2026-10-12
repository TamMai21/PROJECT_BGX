// scripts/write-dotenv.cjs
const fs = require('fs');
const path = require('path');

const KEYS = ['API_URL', 'PAYMENT_URL', 'VNPAY_URL', 'NOTIFICATION_URL', 'OCR_URL'];

// Dùng JSON.stringify để tự động bọc dấu nháy, escape ký tự đặc biệt (#, xuống dòng, ...)
// (tránh lỗi dotenv coi # là comment) 
// ref: eas env:pull # escaping issue
// 
const toLine = (k, v) => `${k}=${v === undefined ? '' : JSON.stringify(String(v))}`;

const lines = [];
const missing = [];

for (const k of KEYS) {
  const v = process.env[k];
  if (v === undefined) missing.push(k);
  lines.push(toLine(k, v));
}

const out = lines.join('\n') + '\n';
fs.writeFileSync(path.resolve(process.cwd(), '.env'), out);

const masked = KEYS.map(k => `${k}=${process.env[k] ? '***' : '(empty)'}`).join(', ');
console.log(`[write-dotenv] Wrote .env with: ${masked}`);
if (missing.length) {
  console.warn(`[write-dotenv] Missing: ${missing.join(', ')}`);
}
