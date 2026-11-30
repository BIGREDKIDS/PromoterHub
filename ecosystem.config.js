// PM2 config — รัน PromoterHub แบบ production พร้อมกู้คืนอัตโนมัติ
// ใช้: pm2 start ecosystem.config.js && pm2 save
// ให้สตาร์ตตอนบูตเครื่อง: pm2 startup (แล้วรันคำสั่งที่ระบบแสดงให้)
// หมายเหตุ: ตัวแปร .env ถูกโหลดโดย deploy.sh ก่อนเรียก pm2 (set -a; source .env)
const path = require('path')

module.exports = {
  apps: [
    {
      name: 'promoterhub',
      script: path.join(__dirname, '.next', 'standalone', 'server.js'),
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,          // แอปล้ม → รีสตาร์ตเอง
      watch: false,
      max_memory_restart: '600M', // ใช้แรมเกิน → รีสตาร์ตเอง
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        HOSTNAME: '0.0.0.0',
      },
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      time: true,
    },
  ],
}
