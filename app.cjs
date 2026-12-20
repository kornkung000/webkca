// ไฟล์เริ่มต้นสำหรับโฮสติ้ง cPanel ("Setup Node.js App" → Application startup file: app.cjs)
// โฮสต์ (Passenger / LiteSpeed) โหลดไฟล์นี้ด้วย require() ไฟล์นี้จึงเป็น CommonJS แล้วค่อยโหลดเว็บจริง (ES module) ต่อ
//
// รันบนเครื่องตัวเองหรือ VPS ไม่ต้องใช้ไฟล์นี้: ใช้ start-site.bat หรือ node backend/server.mjs เหมือนเดิม
// วิธีติดตั้งทีละขั้นอยู่ใน deploy/CPANEL.md
'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');

const fail = (message, err) => {
  console.error(`[KCA] เปิดเว็บไม่สำเร็จ: ${message}`);
  if (err) console.error(err);
  process.exit(1);
};

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 20) fail(`ต้องใช้ Node.js 20 ขึ้นไป ตอนนี้เป็น ${process.versions.node} ให้เลือก Node.js version ใหม่กว่าในหน้า Setup Node.js App`);

// ค่าที่ตั้งในหน้า Setup Node.js App มาก่อนเสมอ ค่าใน .env (ข้างไฟล์นี้) ใช้เติมเฉพาะตัวที่ยังไม่ได้ตั้ง
// setup.mjs อ่าน .env ไฟล์เดียวกัน จึงเห็น STORAGE_DIR และ ADMIN_HOSTNAME ตรงกับเว็บ
if (typeof process.loadEnvFile !== 'function') {
  fail(`Node.js ${major}.${minor} อ่านไฟล์ .env ไม่ได้ ให้เลือก Node.js 22 หรือ 24 ในหน้า Setup Node.js App`);
}
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') fail('อ่านไฟล์ .env ไม่ได้ ตรวจว่าแต่ละบรรทัดเป็นแบบ ชื่อ=ค่า', err);
}

if ((process.env.HOSTING_MODE || '').trim().toLowerCase() !== 'cpanel') {
  fail('app.cjs ใช้กับโฮสติ้ง cPanel เท่านั้น ต้องตั้ง HOSTING_MODE=cpanel (ดู deploy/CPANEL.md) ถ้าจะรันบนเครื่องตัวเองให้ใช้ start-site.bat');
}

import(pathToFileURL(path.join(__dirname, 'backend', 'server.mjs')).href).catch((err) => {
  fail('โหลด backend/server.mjs ไม่ได้ ตรวจว่าอัปโหลดโฟลเดอร์ backend ครบ', err);
});
