// รหัสผ่าน เซสชัน และการจำกัดจำนวนครั้ง
//
// ปกติเซสชันและตัวนับอยู่ในหน่วยความจำ (รีสตาร์ตแล้วต้องเข้าสู่ระบบใหม่)
// โหมดโฮสติ้ง (HOSTING_MODE=cpanel): โฮสต์อาจเปิดหลาย process หรือปิดแอปเมื่อไม่มีคนใช้
// จึงเก็บเซสชัน ตัวนับการเดารหัส และรหัส 6 หลักที่ใช้แล้ว ไว้ใน storage/auth-state.json ร่วมกันทุก process
// ไฟล์นี้ไม่มีรหัสเซสชันจริง (เก็บแค่ hash) และไม่มี IP (เก็บแค่ HMAC ที่ใช้เกลือสุ่มของไฟล์นั้นเอง)
import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { exclusive, HOSTING, readText, STORAGE, writeAtomic } from './store.mjs';

const scryptAsync = promisify(scrypt);
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 32;
const MAX_PENDING = 10; // scrypt ใช้หน่วยความจำ ~32 MB ต่อครั้ง

export const MIN_PASSWORD = 10;
export const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export const SESSION_MS = 12 * 60 * 60 * 1000;
// ไม่มีการใช้งานเกินเวลานี้ (เช่น ปิดแท็บแล้วลืมออกจากระบบ) ต้องเข้าสู่ระบบใหม่
const IDLE_MS = 2 * 60 * 60 * 1000;

// รหัสผ่านชั่วคราวที่เจ้าของส่งให้พนักงาน ไม่ใช้ตัวอักษรที่อ่านสับสน (0 o 1 l i)
const READABLE = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newTempPassword = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => READABLE[randomInt(READABLE.length)]).join('')).join('-');

const derive = (password, salt) => scryptAsync(password.normalize('NFC'), salt, KEY_LENGTH, SCRYPT);

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`;
}

const DUMMY_HASH = await hashPassword(randomBytes(16).toString('hex'));
let pending = 0;
let chain = Promise.resolve();

// ตรวจทีละครั้ง คืน null ถ้าคิวเต็ม และใช้เวลาเท่ากันแม้ไม่มีชื่อผู้ใช้นี้
export function verifyPassword(password, stored) {
  if (pending >= MAX_PENDING) return Promise.resolve(null);
  pending += 1;
  const result = chain.then(async () => {
    const [salt, hash] = (stored || DUMMY_HASH).split(':').map((part) => Buffer.from(part, 'hex'));
    const matches = timingSafeEqual(await derive(password, salt), hash);
    return Boolean(stored) && matches;
  }).finally(() => { pending -= 1; });
  chain = result.catch(() => {});
  return result;
}

/* ---------- สถานะร่วมกันระหว่าง process (โหมดโฮสติ้งเท่านั้น) ---------- */
const STATE_FILE = path.join(STORAGE, 'auth-state.json');
const MAX_LIMIT_KEYS = 10000; // ต่อตัวนับ กันไฟล์โตไม่สิ้นสุดเมื่อถูกยิงจากหลายที่
let state = { salt: '', sessions: {}, limits: {}, totp: {} };
let stateStamp = '';

async function stampOf(file) {
  try {
    const info = await stat(file);
    return `${info.ino}:${info.mtimeMs}:${info.size}`;
  } catch (err) {
    if (err.code === 'ENOENT') return 'none';
    throw err;
  }
}

async function loadState() {
  const text = await readText(STATE_FILE);
  let saved = {};
  try { saved = text ? JSON.parse(text) : {}; } catch { console.error('[KCA] auth-state.json อ่านไม่ได้ เริ่มใหม่ (ทุกคนต้องเข้าสู่ระบบใหม่)'); }
  state = { salt: saved.salt || '', sessions: saved.sessions || {}, limits: saved.limits || {}, totp: saved.totp || {} };
}

// อ่านใหม่เฉพาะเมื่อ process อื่นเขียนไฟล์ไปแล้ว
async function refreshState() {
  const stamp = await stampOf(STATE_FILE);
  if (stamp === stateStamp) return;
  await loadState();
  stateStamp = stamp;
}

function pruneState(now) {
  for (const [key, session] of Object.entries(state.sessions)) if (session.expires < now || now - session.lastSeen > IDLE_MS) delete state.sessions[key];
  for (const [name, hits] of Object.entries(state.limits)) {
    for (const [key, entry] of Object.entries(hits)) if (entry.reset < now) delete hits[key];
    const keys = Object.keys(hits);
    if (keys.length > MAX_LIMIT_KEYS) keys.sort((a, b) => hits[a].reset - hits[b].reset).slice(0, keys.length - MAX_LIMIT_KEYS).forEach((key) => delete hits[key]);
    if (!Object.keys(hits).length) delete state.limits[name];
  }
  const step = Math.floor(now / STEP_MS);
  for (const [key, used] of Object.entries(state.totp)) if (used < step - 2) delete state.totp[key];
}

// อ่าน-แก้-เขียนภายใต้กุญแจล็อกเดียวกับไฟล์ข้อมูลอื่น
function mutateState(change) {
  return exclusive(async () => {
    await loadState();
    state.salt ||= randomBytes(32).toString('base64url');
    const result = change(state);
    pruneState(Date.now());
    await writeAtomic(STATE_FILE, `${JSON.stringify(state)}\n`);
    stateStamp = await stampOf(STATE_FILE);
    return result;
  });
}

const blind = (salt, value) => createHmac('sha256', salt).update(value).digest('base64url');

/* ---------- รหัสยืนยัน 6 หลักจากแอปในมือถือ (TOTP, RFC 6238) ---------- */
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_MS = 30 * 1000;
const usedSteps = new Map(); // secret -> ช่วงเวลาล่าสุดที่ใช้ไปแล้ว กันการใช้รหัสเดิมซ้ำ

export function newTotpSecret() {
  return Array.from(randomBytes(32), (byte) => BASE32[byte % 32]).join('');
}

export function totpCode(secret, step) {
  const bits = Array.from(secret, (c) => BASE32.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', key).update(counter).digest();
  const value = mac.readUInt32BE(mac[19] & 15) & 0x7fffffff;
  return String(value % 1000000).padStart(6, '0');
}

// ยอมให้นาฬิกามือถือคลาดเคลื่อนได้ ±30 วินาที รหัสที่ใช้ไปแล้วใช้ซ้ำไม่ได้ (ทุก process ในโหมดโฮสติ้ง)
const matchStep = (secret, code, used) => {
  const now = Math.floor(Date.now() / STEP_MS);
  return [now, now - 1, now + 1].find((s) => s > used && totpCode(secret, s) === code);
};

export async function verifyTotp(secret, code) {
  if (typeof secret !== 'string' || !/^\d{6}$/.test(code || '')) return false;
  if (!HOSTING) {
    const step = matchStep(secret, code, usedSteps.get(secret) || 0);
    if (step === undefined) return false;
    usedSteps.set(secret, step);
    return true;
  }
  if (matchStep(secret, code, 0) === undefined) return false; // ผิดแน่ ๆ ไม่ต้องเขียนไฟล์
  return mutateState((s) => {
    const key = blind(s.salt, `totp:${secret}`);
    const step = matchStep(secret, code, s.totp[key] || 0);
    if (step === undefined) return false;
    s.totp[key] = step;
    return true;
  });
}

/* ---------- เซสชัน ---------- */
// ปกติเก็บในหน่วยความจำ (รีสตาร์ตเซิร์ฟเวอร์แล้วต้องเข้าสู่ระบบใหม่) โหมดโฮสติ้งเก็บในไฟล์สถานะร่วม
const sessions = new Map();
const digest = (token) => createHash('sha256').update(token).digest('hex');
const SEEN_WRITE_MS = 60 * 1000; // โหมดโฮสติ้ง: บันทึกเวลาใช้งานล่าสุดไม่บ่อยกว่านี้

// เปลี่ยนรหัสผ่าน เปิด/ปิดรหัสยืนยัน หรือลบผู้ใช้แล้ว เซสชันเดิมใช้ไม่ได้ทันที
// เก็บเป็น hash จะได้ไม่มี hash รหัสผ่านหรือ secret ของรหัส 6 หลักซ้ำอยู่ในไฟล์สถานะ
const credentialOf = (config, user) => (Object.hasOwn(config.users, user) ? digest(`${config.users[user]} ${config.totp?.[user] || ''}`) : null);
const isValid = (session, config, now) => session.expires >= now && now - session.lastSeen <= IDLE_MS && session.credential === credentialOf(config, session.user);

// ค่าที่คืนให้ server.mjs เป็นสำเนา แก้ผ่าน renewSession / setPendingTotp เท่านั้น
const view = (key, session) => ({ key, user: session.user, pendingTotp: session.pendingTotp || null });

export async function createSession(user, config) {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  const session = { user, credential: credentialOf(config, user), expires: now + SESSION_MS, lastSeen: now, pendingTotp: null };
  if (HOSTING) await mutateState((s) => { s.sessions[digest(token)] = session; });
  else sessions.set(digest(token), session);
  return token;
}

export async function getSession(token, config) {
  if (typeof token !== 'string' || !token) return null;
  const key = digest(token);
  const now = Date.now();
  if (!HOSTING) {
    const session = sessions.get(key);
    if (!session) return null;
    if (!isValid(session, config, now)) {
      sessions.delete(key);
      return null;
    }
    session.lastSeen = now;
    return view(key, session);
  }
  await refreshState();
  const session = state.sessions[key];
  if (!session) return null;
  if (!isValid(session, config, now)) {
    await mutateState((s) => { delete s.sessions[key]; });
    return null;
  }
  if (now - session.lastSeen > SEEN_WRITE_MS) {
    await mutateState((s) => { if (s.sessions[key]) s.sessions[key].lastSeen = now; });
  }
  return view(key, session);
}

function changeSession(session, change) {
  if (!HOSTING) {
    const live = sessions.get(session.key);
    if (live) change(live);
    return Promise.resolve();
  }
  return mutateState((s) => { if (s.sessions[session.key]) change(s.sessions[session.key]); });
}

// ให้เซสชันที่เป็นคนเปลี่ยนเองใช้งานต่อได้
export const renewSession = (session, config) => changeSession(session, (live) => { live.credential = credentialOf(config, live.user); });

// secret ของรหัส 6 หลักที่กำลังตั้งค่า (ยังไม่ยืนยัน)
export async function setPendingTotp(session, secret) {
  session.pendingTotp = secret;
  await changeSession(session, (live) => { live.pendingTotp = secret; });
}

export async function endSession(token) {
  if (typeof token !== 'string' || !token) return;
  const key = digest(token);
  if (HOSTING) await mutateState((s) => { delete s.sessions[key]; });
  else sessions.delete(key);
}

/* ---------- จำกัดจำนวนครั้ง ---------- */
const limiters = [];

// นับเฉพาะใน process นี้

export function createLimiter(max, windowMs) {
  const hits = new Map();
  limiters.push(hits);
  const current = (key) => {
    const entry = hits.get(key);
    return entry && entry.reset > Date.now() ? entry : null;
  };
  return {
    blocked: (key) => (current(key)?.count || 0) >= max,
    hit(key) {
      const entry = current(key) || { count: 0, reset: Date.now() + windowMs };
      entry.count += 1;
      hits.set(key, entry);
    },
    clear: (key) => hits.delete(key)
  };
}

// ใช้กับการเข้าสู่ระบบและรหัส 6 หลัก: โหมดโฮสติ้งนับรวมทุก process ผ่านไฟล์สถานะร่วม
// take() = ตรวจและนับในขั้นเดียว คืน false ถ้าเกินแล้ว (ไม่นับเพิ่ม)
export function createSharedLimiter(name, max, windowMs) {
  if (!HOSTING) {
    const local = createLimiter(max, windowMs);
    return {
      blocked: async (key) => local.blocked(key),
      async take(key) {
        if (local.blocked(key)) return false;
        local.hit(key);
        return true;
      },
      clear: async (key) => { local.clear(key); }
    };
  }
  const entryOf = (s, key) => {
    const entry = s.limits[name]?.[blind(s.salt, `${name}:${key}`)];
    return entry && entry.reset > Date.now() ? entry : null;
  };
  return {
    async blocked(key) {
      await refreshState();
      return state.salt ? (entryOf(state, key)?.count || 0) >= max : false;
    },
    take: (key) => mutateState((s) => {
      const entry = entryOf(s, key) || { count: 0, reset: Date.now() + windowMs };
      if (entry.count >= max) return false;
      entry.count += 1;
      (s.limits[name] ||= {})[blind(s.salt, `${name}:${key}`)] = entry;
      return true;
    }),
    async clear(key) {
      await refreshState();
      if (!entryOf(state, key)) return;
      await mutateState((s) => { delete s.limits[name]?.[blind(s.salt, `${name}:${key}`)]; });
    }
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [key, session] of sessions) if (session.expires < now || now - session.lastSeen > IDLE_MS) sessions.delete(key);
  for (const hits of limiters) for (const [key, entry] of hits) if (entry.reset < now) hits.delete(key);
}, 60 * 1000).unref();
