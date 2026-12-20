// เก็บข้อมูลทั้งหมดเป็นไฟล์ในโฟลเดอร์ storage/ (ข้อมูลเว็บ ประวัติการแก้ไข และบัญชีผู้ดูแล)
import { createHash, randomBytes } from 'node:crypto';
import { link, mkdir, open, readFile, readdir, rename, rm, stat, utimes } from 'node:fs/promises';
import { hostname } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ROOT = โฟลเดอร์โปรเจกต์, BACKEND = โค้ดเซิร์ฟเวอร์ + หลังบ้าน, FRONTEND = ไฟล์หน้าเว็บสาธารณะ
export const BACKEND = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(BACKEND, '..');
export const FRONTEND = path.join(ROOT, 'frontend');
export const STORAGE = path.resolve(process.env.STORAGE_DIR || path.join(ROOT, 'storage'));

// โหมดโฮสติ้งแบบ cPanel (ดู deploy/CPANEL.md): เซิร์ฟเวอร์ตัวเดียว แยกหน้าเว็บ/หลังบ้านด้วยชื่อโดเมน
// และโฮสต์อาจเปิดแอปหลาย process หรือปิดแอปตอนไม่มีคนใช้ จึงเก็บเซสชันและตัวนับล็อกอินลงไฟล์ด้วย
const HOSTING_RAW = (process.env.HOSTING_MODE || '').trim().toLowerCase();
export const HOSTING = HOSTING_RAW === 'cpanel';
export const HOSTING_MODE_INVALID = Boolean(HOSTING_RAW) && !HOSTING;

// ที่เก็บข้อมูลในโหมดโฮสติ้ง: ต้องเป็น path เต็ม และห้ามอยู่ใน public_html (เว็บเซิร์ฟเวอร์ของโฮสต์จะเปิดไฟล์ให้คนทั่วไปโหลดได้)
// คืนรายการปัญหา { fatal, message }
export function storageProblems() {
  if (!HOSTING) return [];
  const raw = (process.env.STORAGE_DIR || '').trim();
  const problems = [];
  if (!raw || !path.isAbsolute(raw)) {
    problems.push({ fatal: true, message: 'โหมดโฮสติ้งต้องตั้ง STORAGE_DIR เป็น path เต็ม เช่น /home/ชื่อบัญชี/kca-storage' });
    return problems;
  }
  if (STORAGE.split(/[\\/]+/).some((part) => part.toLowerCase() === 'public_html')) {
    problems.push({ fatal: true, message: `STORAGE_DIR (${STORAGE}) อยู่ใน public_html ซึ่งคนทั่วไปโหลดไฟล์ได้ ให้ย้ายไปไว้นอก public_html` });
  }
  const inside = path.relative(ROOT, STORAGE);
  if (!inside.startsWith('..') && !path.isAbsolute(inside)) {
    problems.push({ fatal: false, message: `STORAGE_DIR อยู่ในโฟลเดอร์โค้ด (${STORAGE}) ตอนอัปโหลดโค้ดใหม่อาจถูกลบหรือเขียนทับ ควรย้ายไว้นอกโฟลเดอร์โค้ด` });
  }
  return problems;
}

// seed = ข้อมูลตั้งต้น ใช้ครั้งแรกครั้งเดียวตอนที่ยังไม่มีไฟล์ใน storage/
const DATA = {
  site: { file: 'site.json', seed: path.join(BACKEND, 'seed', 'site.json') }
};
export const DATA_KEYS = Object.keys(DATA);

const HISTORY_LIMIT = 100;

const CONFIG_FILE = path.join(STORAGE, 'config.json');
const dataFile = (key) => path.join(STORAGE, DATA[key].file);
const historyDir = (key) => path.join(STORAGE, 'history', key);
const toText = (value) => `${JSON.stringify(value, null, 2)}\n`;
const revOf = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

export class StoreError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

/* ---------- ไฟล์ ---------- */

// เขียนไฟล์ชั่วคราวแล้วค่อยสลับชื่อ ไฟล์จริงจึงไม่มีทางเหลือครึ่งเดียวถ้าไฟดับกลางคัน
export async function writeAtomic(file, text) {
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = `${file}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    const handle = await open(temp, 'wx', 0o600);
    try {
      await handle.writeFile(text, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    for (let attempt = 1; ; attempt += 1) {
      try {
        await rename(temp, file);
        return;
      } catch (err) {
        // Windows: โปรแกรมสแกนไวรัสอาจจับไฟล์ไว้ชั่วครู่
        if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err;
        await new Promise((resolve) => setTimeout(resolve, 40 * attempt));
      }
    }
  } catch (err) {
    await rm(temp, { force: true });
    throw err;
  }
}

export async function readText(file) {
  try {
    return await readFile(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/* ---------- กุญแจล็อกไฟล์ข้าม process ---------- */

// งานเขียนทุกอย่างเข้าคิวเดียวกันในแต่ละ process และถือกุญแจ storage/.write.lock ระหว่างทำ
// จึงไม่มีสอง process (เช่น เว็บ 2 ตัวที่โฮสต์เปิด หรือเว็บกับ setup.mjs) อ่าน-แก้-เขียนไฟล์เดียวกันซ้อนกัน
// กุญแจของ process ที่ตายไปแล้ว หรือไม่ขยับเกิน LOCK_STALE_MS ถือว่าทิ้งแล้ว ยึดต่อได้
// (ผู้ถือจริงขยับเวลาของกุญแจทุก LOCK_HEARTBEAT_MS จึงไม่มีทางเก่าเกิน แม้เลข pid เดิมจะถูกโปรแกรมอื่นนำไปใช้ซ้ำ)
const LOCK_FILE = path.join(STORAGE, '.write.lock');
const LOCK_STALE_MS = 30 * 1000;
const LOCK_HEARTBEAT_MS = 5 * 1000;
const LOCK_WAIT_MS = 15 * 1000;
const HOST = hostname();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function ownerAlive(info) {
  if (!info || info.host !== HOST || !Number.isInteger(info.pid)) return null; // ตรวจไม่ได้ ใช้อายุของกุญแจแทน
  if (info.pid === process.pid) return false; // ของ process นี้เองแต่ไม่ได้ถืออยู่ = ค้างจากรอบก่อน
  try {
    process.kill(info.pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM'; // มี process นี้อยู่ แต่เป็นของผู้ใช้อื่น
  }
}

async function readLock(file) {
  try {
    const [text, info] = await Promise.all([readFile(file, 'utf8'), stat(file)]);
    let owner = null;
    try { owner = JSON.parse(text); } catch { /* เพิ่งสร้าง ยังเขียนไม่เสร็จ */ }
    return { owner, age: Date.now() - info.mtimeMs };
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

// ยึดกุญแจที่ถูกทิ้ง: ย้ายชื่อออกก่อน แล้วตรวจว่าเป็นอันเดียวกับที่เห็นว่าทิ้งแล้วจริง
async function clearStaleLock() {
  const lock = await readLock(LOCK_FILE);
  if (!lock) return true;
  const alive = ownerAlive(lock.owner);
  if (alive !== false && lock.age < LOCK_STALE_MS) return false;
  const aside = `${LOCK_FILE}.${randomBytes(6).toString('hex')}.stale`;
  try {
    await rename(LOCK_FILE, aside);
  } catch (err) {
    if (err.code === 'ENOENT') return true;
    if (['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) return false; // Windows: มีคนเปิดไฟล์อยู่ ลองใหม่รอบหน้า
    throw err;
  }
  const moved = await readLock(aside);
  if (moved?.owner?.token && lock.owner?.token && moved.owner.token !== lock.owner.token) {
    // มีคนยึดและสร้างกุญแจใหม่ไปในช่วงเสี้ยววินาทีนั้น คืนกุญแจของเขากลับที่เดิม
    await link(aside, LOCK_FILE).catch(() => {});
  }
  await rm(aside, { force: true });
  return true;
}

async function acquireLock() {
  await mkdir(STORAGE, { recursive: true, mode: 0o700 });
  const token = randomBytes(12).toString('hex');
  const body = JSON.stringify({ pid: process.pid, host: HOST, token, at: new Date().toISOString() });
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (let wait = 5; ; wait = Math.min(wait * 2, 100)) {
    try {
      const handle = await open(LOCK_FILE, 'wx', 0o600);
      try { await handle.writeFile(body, 'utf8'); } finally { await handle.close(); }
      return token;
    } catch (err) {
      if (err.code !== 'EEXIST' && err.code !== 'EPERM') throw err;
    }
    if (await clearStaleLock()) continue;
    if (Date.now() > deadline) throw new StoreError('BUSY');
    await sleep(wait + Math.floor(Math.random() * 10));
  }
}

async function releaseLock(token) {
  const lock = await readLock(LOCK_FILE).catch(() => null);
  if (lock?.owner?.token === token) await rm(LOCK_FILE, { force: true });
}

async function withFileLock(task) {
  const token = await acquireLock();
  // งานที่นานกว่าปกติ: ขยับเวลาของกุญแจไว้ ไม่ให้ process อื่นเข้าใจว่าถูกทิ้ง
  const beat = setInterval(() => { const t = new Date(); utimes(LOCK_FILE, t, t).catch(() => {}); }, LOCK_HEARTBEAT_MS);
  beat.unref();
  try {
    return await task();
  } finally {
    clearInterval(beat);
    await releaseLock(token);
  }
}

let queue = Promise.resolve();
export function exclusive(task) {
  const result = queue.then(() => withFileLock(task));
  queue = result.catch(() => {});
  return result;
}

/* ---------- บัญชีผู้ดูแล ---------- */

// เจ้าของ = ทำได้ทุกอย่าง / ผู้แก้ไข = แก้ข้อมูลบนเว็บได้ แต่จัดการพนักงานไม่ได้ / ดูอย่างเดียว
export const ROLES = ['owner', 'editor', 'viewer'];
export const roleOf = (config, user) => (ROLES.includes(config.roles[user]) ? config.roles[user] : 'viewer');

// { adminPath, users: { ชื่อ: hash }, roles: { ชื่อ: สิทธิ์ }, totp: { ชื่อ: secret }, mustChange: { ชื่อ: true } }
// หรือ null ถ้ายังไม่ได้ตั้งค่า
export async function readConfig() {
  const text = await readText(CONFIG_FILE);
  if (text === null) return null;
  const config = JSON.parse(text);
  config.roles ||= Object.fromEntries(Object.keys(config.users).map((name) => [name, 'owner']));
  config.totp ||= {};
  config.mustChange ||= {};
  return config;
}
export function removeUser(config, name) {
  for (const map of [config.users, config.roles, config.totp, config.mustChange]) delete map[name];
}
export const newAdminPath = () => `kca-${randomBytes(6).toString('hex')}`;

// อ่านค่าล่าสุดก่อนแก้ทุกครั้ง เพราะหน้าหลังบ้านและ setup.mjs แก้ไฟล์เดียวกัน
export function updateConfig(change) {
  return exclusive(async () => {
    const config = { adminPath: newAdminPath(), users: {}, roles: {}, totp: {}, mustChange: {}, ...await readConfig() };
    change(config);
    if (!Object.keys(config.users).some((name) => roleOf(config, name) === 'owner')) throw new StoreError('LAST_OWNER');
    await writeAtomic(CONFIG_FILE, toText(config));
    return config;
  });
}

/* ---------- ข้อมูลเว็บ + ประวัติ ---------- */

async function addHistory(key, data, user, message) {
  const savedAt = new Date().toISOString();
  const id = `${savedAt.replace(/[:.]/g, '-')}-${randomBytes(2).toString('hex')}`;
  await writeAtomic(path.join(historyDir(key), `${id}.json`), toText({ savedAt, user, message, data }));
  const old = (await historyIds(key)).slice(HISTORY_LIMIT);
  await Promise.all(old.map((name) => rm(path.join(historyDir(key), `${name}.json`), { force: true })));
}

// ใหม่สุดอยู่บนสุด
async function historyIds(key) {
  try {
    const names = await readdir(historyDir(key));
    return names.filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5)).sort().reverse();
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function initStorage() {
  await mkdir(STORAGE, { recursive: true, mode: 0o700 });
  // ถือกุญแจไว้ เผื่อโฮสต์เปิดหลาย process พร้อมกันตอนเริ่ม จะได้ไม่ใส่ข้อมูลตั้งต้นซ้ำ
  await exclusive(async () => {
    for (const key of DATA_KEYS) {
      if (await readText(dataFile(key)) !== null) continue;
      const data = JSON.parse(await readFile(DATA[key].seed, 'utf8'));
      await writeAtomic(dataFile(key), toText(data));
      await addHistory(key, data, 'ระบบ', 'ข้อมูลตั้งต้น');
    }
  });
}

export const readDataText = (key) => readFile(dataFile(key), 'utf8');

export async function readData(key) {
  const text = await readDataText(key);
  const [latest] = await listHistory(key, 1);
  return { data: JSON.parse(text), rev: revOf(text), saved: latest || null };
}

// rev = เวอร์ชันที่ผู้ใช้เปิดแก้ ถ้ามีคนบันทึกไปก่อนแล้วจะไม่เขียนทับ
export function saveData(key, data, { rev, user, message }) {
  return exclusive(async () => {
    const current = await readDataText(key);
    if (revOf(current) !== rev) throw new StoreError('CONFLICT');
    return writeData(key, data, user, message);
  });
}

// เรียกจากในคิว exclusive เท่านั้น
async function writeData(key, data, user, message) {
  const next = { ...data, updatedAt: new Date().toISOString() };
  const text = toText(next);
  await writeAtomic(dataFile(key), text);
  await addHistory(key, next, user, message);
  return { rev: revOf(text), updatedAt: next.updatedAt };
}

export async function listHistory(key, limit = HISTORY_LIMIT) {
  const ids = (await historyIds(key)).slice(0, limit);
  return Promise.all(ids.map(async (id) => {
    const { savedAt, user, message } = JSON.parse(await readFile(path.join(historyDir(key), `${id}.json`), 'utf8'));
    return { id, savedAt, user, message };
  }));
}

export async function readHistory(key, id) {
  if (!(await historyIds(key)).includes(id)) throw new StoreError('NOT_FOUND');
  return JSON.parse(await readFile(path.join(historyDir(key), `${id}.json`), 'utf8')).data;
}
