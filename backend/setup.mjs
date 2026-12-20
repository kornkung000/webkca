// ตั้งค่าผู้ดูแลระบบ: เพิ่มผู้ใช้ เปลี่ยนรหัสผ่าน ลบผู้ใช้ เปลี่ยนที่อยู่หลังบ้าน ปิดรหัสยืนยันเมื่อมือถือหาย
// เปิดด้วย setup-admin.bat หรือ node backend/setup.mjs (ไม่ต้องปิดเซิร์ฟเวอร์ก่อน)
// โฮสติ้ง cPanel: เปิด Terminal แล้ว cd เข้าโฟลเดอร์แอป จากนั้นสั่ง node backend/setup.mjs (ดู deploy/CPANEL.md)
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

// อ่าน .env ในโฟลเดอร์แอป (ถ้ามี) ก่อนโหลดส่วนอื่น จะได้ใช้ STORAGE_DIR / HOSTING_MODE / ADMIN_HOSTNAME ชุดเดียวกับเว็บ
// ค่าที่ตั้งไว้ในเครื่องอยู่แล้วมาก่อนค่าในไฟล์เสมอ (เหมือน app.cjs และ start-site.bat)
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile?.(path.join(ROOT_DIR, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') {
    console.error('อ่านไฟล์ .env ไม่ได้ ตรวจว่าแต่ละบรรทัดเป็นแบบ ชื่อ=ค่า', err.message);
    process.exit(1);
  }
}

const { hashPassword, MIN_PASSWORD, USERNAME } = await import('./auth.mjs');
const {
  HOSTING, HOSTING_MODE_INVALID, newAdminPath, readConfig, removeUser: forgetUser, roleOf, STORAGE, storageProblems, updateConfig
} = await import('./store.mjs');

if (HOSTING_MODE_INVALID) {
  console.error(`HOSTING_MODE="${process.env.HOSTING_MODE}" ไม่รู้จัก ใช้ได้แค่ cpanel หรือไม่ตั้งเลย`);
  process.exit(1);
}
for (const problem of storageProblems()) {
  if (problem.fatal) {
    console.error(problem.message);
    process.exit(1);
  }
  console.warn(`คำเตือน: ${problem.message}`);
}

// ปกติหลังบ้านอยู่คนละพอร์ตกับหน้าเว็บ (ดู backend/server.mjs)
// ADMIN_URL = ที่อยู่หลังบ้านผ่าน reverse proxy เช่น https://admin-xxxx.example.com (ถ้ามี)
// โหมดโฮสติ้ง: ไม่ตั้ง ADMIN_URL ก็ใช้ https://ADMIN_HOSTNAME
const adminPort = Number(process.env.ADMIN_PORT) || 8091;
const adminHostname = (process.env.ADMIN_HOSTNAME || '').trim().toLowerCase().replace(/\.$/, '');
const defaultUrl = HOSTING ? (adminHostname ? `https://${adminHostname}` : '') : `http://127.0.0.1:${adminPort}`;
const adminUrl = (process.env.ADMIN_URL || defaultUrl).trim().replace(/\/+$/, '');

let hidden = false;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY, historySize: 0 });
// ไม่แสดงตัวอักษรขณะพิมพ์รหัสผ่าน
const write = rl._writeToOutput?.bind(rl);
if (write) rl._writeToOutput = (text) => { if (!hidden || /[\r\n]/.test(text)) write(text); };

const waiting = [];
const lines = [];
rl.on('line', (line) => { if (waiting.length) waiting.shift()(line); else lines.push(line); });
let closed = false;
// ปิดหน้าต่างหรือกด Ctrl+C: ออกเฉพาะตอนรอคำตอบ ไม่ตัดกลางการบันทึก
rl.on('close', () => { closed = true; if (waiting.length) process.exit(0); });

async function ask(question, secret = false) {
  if (closed && !lines.length) process.exit(0);
  process.stdout.write(question);
  hidden = secret;
  const answer = lines.length ? lines.shift() : await new Promise((resolve) => waiting.push(resolve));
  hidden = false;
  return answer;
}

async function askUsername() {
  for (;;) {
    const name = (await ask('ชื่อผู้ใช้ (อังกฤษ/ตัวเลข อย่างน้อย 3 ตัว เช่น somying): ')).trim().toLowerCase();
    if (USERNAME.test(name)) return name;
    console.log('ใช้ได้เฉพาะ a-z 0-9 . _ - ความยาว 3-30 ตัว');
  }
}

async function askPassword() {
  for (;;) {
    const password = await ask(`รหัสผ่านใหม่ (อย่างน้อย ${MIN_PASSWORD} ตัว จะไม่แสดงขณะพิมพ์): `, true);
    if ([...password].length < MIN_PASSWORD || password.length > 200) {
      console.log(`รหัสผ่านต้องยาว ${MIN_PASSWORD}-200 ตัวอักษร`);
    } else if (password !== await ask('พิมพ์รหัสผ่านอีกครั้ง: ', true)) {
      console.log('รหัสผ่านสองครั้งไม่ตรงกัน ลองใหม่อีกครั้ง');
    } else {
      return password;
    }
  }
}

const userNames = async () => Object.keys((await readConfig())?.users || {});

const ROLE_CHOICES = { 1: 'owner', 2: 'editor', 3: 'viewer' };
const ROLE_NAMES = { owner: 'เจ้าของ', editor: 'ผู้แก้ไข', viewer: 'ดูอย่างเดียว' };

async function askRole() {
  for (;;) {
    const role = ROLE_CHOICES[(await ask('สิทธิ์ 1 = เจ้าของ, 2 = ผู้แก้ไข, 3 = ดูอย่างเดียว: ')).trim()];
    if (role) return role;
  }
}

async function saveUser() {
  const name = await askUsername();
  const exists = (await userNames()).includes(name);
  if (exists) console.log(`มีผู้ใช้ "${name}" อยู่แล้ว จะเป็นการเปลี่ยนรหัสผ่าน`);
  const role = exists ? null : (await userNames()).length ? await askRole() : 'owner';
  const hash = await hashPassword(await askPassword());
  await updateConfig((config) => {
    config.users[name] = hash;
    if (role) config.roles[name] = role;
    delete config.mustChange[name];
  });
  console.log(exists ? `เปลี่ยนรหัสผ่านของ "${name}" แล้ว` : `เพิ่มผู้ใช้ "${name}" แล้ว`);
}

async function removeUser() {
  const name = (await ask('ชื่อผู้ใช้ที่จะลบ: ')).trim().toLowerCase();
  const names = await userNames();
  if (!names.includes(name)) return console.log('ไม่พบผู้ใช้นี้');
  if (names.length === 1) return console.log('ลบไม่ได้ ต้องมีผู้ใช้อย่างน้อยหนึ่งคน');
  return saveOrExplain((config) => forgetUser(config, name), `ลบ "${name}" แล้ว`);
}

async function saveOrExplain(change, done) {
  try {
    await updateConfig(change);
    console.log(done);
  } catch (err) {
    if (err.code !== 'LAST_OWNER') throw err;
    console.log('ทำไม่ได้ ต้องมีเจ้าของอย่างน้อยหนึ่งคน');
  }
}

async function changeRole() {
  const name = (await ask('ชื่อผู้ใช้ที่จะเปลี่ยนสิทธิ์: ')).trim().toLowerCase();
  if (!(await userNames()).includes(name)) return console.log('ไม่พบผู้ใช้นี้');
  const role = await askRole();
  return saveOrExplain((config) => { config.roles[name] = role; }, `"${name}" เป็น${ROLE_NAMES[role]}แล้ว`);
}

async function changePath() {
  if ((await ask('ที่อยู่เดิมจะใช้ไม่ได้ทันที ยืนยันพิมพ์ y: ')).trim().toLowerCase() !== 'y') return;
  await updateConfig((config) => { config.adminPath = newAdminPath(); });
}

async function resetTotp() {
  const name = (await ask('ชื่อผู้ใช้ที่มือถือหายหรือเปลี่ยนเครื่อง: ')).trim().toLowerCase();
  if (!(await userNames()).includes(name)) return console.log('ไม่พบผู้ใช้นี้');
  await updateConfig((config) => { delete config.totp[name]; });
  return console.log(`ปิดรหัสยืนยันของ "${name}" แล้ว เข้าสู่ระบบด้วยรหัสผ่าน แล้วระบบจะให้ตั้งรหัสยืนยันใหม่ทันที`);
}

const showUrl = (config) => {
  console.log('\n----------------------------------------------------------');
  if (!adminUrl) {
    console.log(' หลังบ้านยังปิดอยู่: ตั้ง ADMIN_HOSTNAME (โดเมนย่อยของหลังบ้าน) แล้วรีสตาร์ตแอป');
    console.log(` ที่อยู่ลับต่อท้ายโดเมนย่อยนั้นคือ /${config.adminPath}/`);
    console.log('----------------------------------------------------------\n');
    return;
  }
  console.log(` หน้าหลังบ้าน : ${adminUrl}/${config.adminPath}/`);
  console.log(' เก็บที่อยู่นี้เป็นความลับ และบันทึกเป็นบุ๊กมาร์กไว้');
  console.log(' หน้าเว็บสาธารณะเปิดหลังบ้านไม่ได้ ต้องเปิดจากที่อยู่นี้เท่านั้น');
  console.log('----------------------------------------------------------\n');
};

console.log('ตั้งค่าผู้ดูแลระบบ สำนักงาน สอบบัญชี KCA (KCA Audit Office)');
console.log(`ที่เก็บข้อมูล: ${STORAGE}${HOSTING ? ' (โหมดโฮสติ้ง cPanel)' : ''}\n`);
if (!(await userNames()).length) await saveUser();
for (;;) {
  const config = await readConfig();
  showUrl(config);
  console.log(`ผู้ใช้ตอนนี้: ${Object.keys(config.users).map((n) => `${n} (${ROLE_NAMES[roleOf(config, n)]}${config.totp[n] ? ', มีรหัสยืนยัน' : ''})`).join(', ')}\n`);
  console.log('1 = เพิ่มผู้ใช้ / เปลี่ยนรหัสผ่าน\n2 = ลบผู้ใช้\n3 = เปลี่ยนที่อยู่หลังบ้าน\n4 = มือถือหาย ปิดรหัสยืนยัน 6 หลัก\n5 = เปลี่ยนสิทธิ์\nEnter = จบ');
  const choice = (await ask('เลือก: ')).trim();
  if (choice === '1') await saveUser();
  else if (choice === '2') await removeUser();
  else if (choice === '3') await changePath();
  else if (choice === '4') await resetTotp();
  else if (choice === '5') await changeRole();
  else break;
}
rl.close();
