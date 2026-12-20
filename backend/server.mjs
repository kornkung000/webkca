// เว็บเซิร์ฟเวอร์ของสำนักงาน สอบบัญชี KCA (KCA Audit Office): หน้าเว็บ + ระบบหลังบ้าน
// ใช้ Node.js อย่างเดียว ไม่ต้องติดตั้งแพ็กเกจเพิ่ม
//
// ตั้งค่าผ่าน environment (ไม่ตั้งก็ใช้ค่าเริ่มต้นได้)
//   PORT=8090  HOST=127.0.0.1  STORAGE_DIR=./storage
//   ADMIN_PORT=8091   พอร์ตของหลังบ้าน เปิดเฉพาะ 127.0.0.1 เสมอ
//   SITE_URL=https://โดเมนของคุณ   ที่อยู่จริงของเว็บ ใช้ใน canonical, Open Graph, Schema และ sitemap
//
// หน้าเว็บกับหลังบ้านเป็นเซิร์ฟเวอร์คนละตัว คนละพอร์ต:
//   พอร์ตหน้าเว็บ  ตอบเฉพาะไฟล์สาธารณะและ /data/site.json ไม่รู้จักที่อยู่หลังบ้านและไม่อ่านไฟล์บัญชีผู้ดูแลเลย
//   พอร์ตหลังบ้าน  ตอบเฉพาะที่อยู่ลับของหลังบ้าน อย่างอื่นตอบ 404 ทั้งหมด
//
// โหมดโฮสติ้งแบบ cPanel (HOSTING_MODE=cpanel ดู deploy/CPANEL.md): โฮสต์ให้เปิดได้เซิร์ฟเวอร์เดียว
//   จึงใช้เซิร์ฟเวอร์ตัวเดียว แยกหน้าเว็บกับหลังบ้านด้วยชื่อโดเมน (Host header)
//   ชื่อตรงกับ ADMIN_HOSTNAME = หลังบ้าน (ยังต้องใช้ที่อยู่ลับเหมือนเดิม) / โดเมนของ SITE_URL หรือ www = หน้าเว็บ / อื่น ๆ = 404
//   ตั้งค่าเพิ่ม: SITE_URL (ต้องเป็น https://) ADMIN_HOSTNAME (ไม่ตั้ง = ปิดหลังบ้าน) STORAGE_DIR (path เต็ม นอก public_html)
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import http from 'node:http';
import { isIP, isIPv6 } from 'node:net';
import path from 'node:path';
import {
  createLimiter, createSession, createSharedLimiter, endSession, getSession, hashPassword, MIN_PASSWORD, newTempPassword, newTotpSecret, renewSession,
  SESSION_MS, setPendingTotp, USERNAME, verifyPassword, verifyTotp
} from './auth.mjs';
import { qrDataUri } from './qr.mjs';
import * as store from './store.mjs';

const { BACKEND, FRONTEND, HOSTING } = store;
const PORT = Number(process.env.PORT) || 8090;
const HOST = process.env.HOST || '127.0.0.1';
const ADMIN_PORT = Number(process.env.ADMIN_PORT) || 8091;
const ADMIN_HOST = '127.0.0.1'; // ไม่ให้ตั้งเป็นอย่างอื่น: เข้าจากภายนอกได้ทาง reverse proxy ในเครื่องเดียวกันเท่านั้น
const SITE_URL = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
const COOKIE = 'kca_admin';

/* ---------- โหมดโฮสติ้งและค่าตั้งต้น: ตรวจก่อนเปิด ถ้าผิดไม่เปิดเลย ---------- */

const refuse = (reason) => {
  console.error(`[KCA] ไม่เปิดเว็บ: ${reason}`);
  process.exit(1);
};
const DOMAIN = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

if (store.HOSTING_MODE_INVALID) refuse(`HOSTING_MODE="${process.env.HOSTING_MODE}" ไม่รู้จัก ใช้ได้แค่ cpanel หรือไม่ตั้งเลย`);
if (!HOSTING && ADMIN_PORT === PORT) {
  refuse(`ADMIN_PORT (${ADMIN_PORT}) ต้องไม่ซ้ำกับ PORT ของหน้าเว็บ หลังบ้านต้องแยกพอร์ตเสมอ`);
}

let PUBLIC_HOST = '';
let PUBLIC_ALT = '';
let ADMIN_HOSTNAME = '';
if (HOSTING) {
  if (!SITE_URL) refuse('โหมดโฮสติ้งต้องตั้ง SITE_URL เช่น https://kcaaudit.com');
  let site;
  try { site = new URL(SITE_URL); } catch { refuse(`SITE_URL (${SITE_URL}) ไม่ใช่ที่อยู่เว็บที่ถูกต้อง`); }
  if (site.protocol !== 'https:') refuse('SITE_URL ต้องขึ้นต้นด้วย https:// (เปิด SSL ใน cPanel ก่อน)');
  if (site.pathname !== '/' || site.search || site.hash || site.username || site.password || site.port) {
    refuse('SITE_URL ต้องเป็นชื่อโดเมนอย่างเดียว เช่น https://kcaaudit.com ไม่มี / ต่อท้ายหรือพอร์ต');
  }
  PUBLIC_HOST = site.hostname.toLowerCase();
  if (!DOMAIN.test(PUBLIC_HOST)) refuse(`SITE_URL (${PUBLIC_HOST}) ต้องเป็นชื่อโดเมน ไม่ใช่ IP`);
  PUBLIC_ALT = PUBLIC_HOST.startsWith('www.') ? PUBLIC_HOST.slice(4) : `www.${PUBLIC_HOST}`;

  ADMIN_HOSTNAME = (process.env.ADMIN_HOSTNAME || '').trim().toLowerCase().replace(/\.$/, '');
  if (ADMIN_HOSTNAME && !DOMAIN.test(ADMIN_HOSTNAME)) refuse('ADMIN_HOSTNAME ต้องเป็นชื่อโดเมนอย่างเดียว เช่น office-xxxx.kcaaudit.com (ไม่มี https:// และไม่มี / )');
  if (ADMIN_HOSTNAME && [PUBLIC_HOST, PUBLIC_ALT].includes(ADMIN_HOSTNAME)) refuse('ADMIN_HOSTNAME ต้องเป็นโดเมนย่อยแยก ห้ามเป็นโดเมนเดียวกับหน้าเว็บหรือ www');

  for (const problem of store.storageProblems()) {
    if (problem.fatal) refuse(problem.message);
    console.warn(`[KCA] คำเตือน: ${problem.message}`);
  }
}

// เผยแพร่เฉพาะรายการนี้จาก frontend/ ไฟล์อื่นตอบ 404 ทั้งหมด
const PUBLIC_FILES = new Set(['index.html', 'robots.txt']); // sitemap.xml แทนทั้ง {{SITE_URL}} และ {{LASTMOD}}
const PUBLIC_DIRS = new Set(['css', 'js', 'fonts', 'images', 'assets']);
const PUBLIC_DATA = { '/data/site.json': 'site' };
// ไฟล์ทั้งหมดที่หลังบ้านใช้ อยู่ใน backend/admin/ และเสิร์ฟใต้ที่อยู่ลับเท่านั้น (ไม่ใช้ไฟล์ใดจาก frontend/)
const ADMIN_FILES = {
  '': 'index.html',
  'admin.css': 'admin.css',
  'admin.js': 'admin.js',
  'favicon.svg': 'favicon.svg'
};

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};
const HAS_SITE_URL = new Set(['.html', '.xml', '.txt']);
const LONG_CACHE = new Set(['.woff', '.woff2', '.png', '.jpg', '.jpeg', '.webp']);

const NOT_FOUND = '<!DOCTYPE html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<meta name="robots" content="noindex"><title>ไม่พบหน้านี้ | สำนักงาน สอบบัญชี KCA</title><link rel="stylesheet" href="/css/style.css">' +
  '<main class="container" style="max-width:640px;margin:80px auto;padding:0 24px"><h1>ไม่พบหน้านี้</h1>' +
  '<p>ลิงก์อาจเปลี่ยนไปหรือพิมพ์ที่อยู่ไม่ถูกต้อง</p><p style="margin-top:16px"><a href="/" class="btn btn-gold">กลับหน้าแรก</a></p></main></html>';

// ตัวนับเรื่องเข้าสู่ระบบ: โหมดโฮสติ้งนับรวมทุก process (เก็บในไฟล์) ไม่หายเมื่อโฮสต์ปิด/เปิดแอปใหม่
const loginLimiter = createSharedLimiter('login', 8, 15 * 60 * 1000);
// ต่อชื่อผู้ใช้ ไม่ว่ามาจาก IP ไหน: ยังกันการเดารหัสได้แม้ผู้โจมตีเปลี่ยน IP ไปเรื่อย ๆ หรือหา IP จริงไม่ได้
const accountLimiter = createSharedLimiter('account', 20, 15 * 60 * 1000);
const codeLimiter = createSharedLimiter('code', 10, 15 * 60 * 1000); // ต่อชื่อผู้ใช้ นับเฉพาะครั้งที่รหัสผ่านถูกแล้ว
const reauthLimiter = createSharedLimiter('reauth', 8, 15 * 60 * 1000);

class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

/* ---------- ตัวช่วยเรื่อง request / response ---------- */

// โหมดโฮสติ้งไม่มี Caddy ใส่ให้ เว็บจึงบอกเบราว์เซอร์เองว่าเข้าทาง https เท่านั้น
const HSTS = HOSTING ? { 'Strict-Transport-Security': 'max-age=31536000' } : {};

function send(req, res, status, type, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cache-Control': 'no-store',
    ...HSTS,
    ...headers
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}
const sendJson = (req, res, status, value, headers) => send(req, res, status, TYPES['.json'], JSON.stringify(value), headers);
const notFound = (req, res) => send(req, res, 404, TYPES['.html'], NOT_FOUND, { 'Content-Security-Policy': SITE_CSP });

// ตอบไฟล์พร้อม ETag: ถ้าไฟล์ไม่เปลี่ยน เบราว์เซอร์ไม่ต้องโหลดซ้ำ
function sendCached(req, res, ext, body, extraHeaders = {}) {
  const etag = `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`;
  const headers = { ETag: etag, 'Cache-Control': LONG_CACHE.has(ext) ? 'public, max-age=86400' : 'no-cache', ...extraHeaders };
  if (ext === '.html') headers['Content-Security-Policy'] = SITE_CSP;
  if ((req.headers['if-none-match'] || '').replace(/^W\//, '') === etag) {
    res.writeHead(304, { ...HSTS, ...headers });
    return res.end();
  }
  return send(req, res, 200, TYPES[ext], body, headers);
}

// เชื่อ header จาก reverse proxy เฉพาะเมื่อ proxy อยู่ในเครื่องเดียวกัน
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const viaLocalProxy = (req) => LOOPBACK.has(req.socket.remoteAddress);
const plainIp = (value) => {
  const ip = typeof value === 'string' ? value.trim().replace(/^::ffff:/, '') : '';
  return isIP(ip) ? ip : '';
};
// ใช้ค่าสุดท้ายของ X-Forwarded-For เท่านั้น: proxy ต่อท้ายที่อยู่ที่ต่อเข้ามาจริง ส่วนค่าข้างหน้าผู้ใช้ปลอมมาเองได้
const lastForwarded = (req) => plainIp(String(req.headers['x-forwarded-for'] || '').split(',').at(-1));

function clientIp(req) {
  const direct = plainIp(req.socket.remoteAddress);
  if (HOSTING) {
    // แอปบนโฮสต์ไม่ได้รับคำขอจากอินเทอร์เน็ตตรง ๆ ผู้ที่ต่อเข้ามาคือเว็บเซิร์ฟเวอร์ของโฮสต์ (Passenger/LiteSpeed) เสมอ
    return lastForwarded(req) || (LOOPBACK.has(direct) ? '' : direct);
  }
  return (viaLocalProxy(req) && lastForwarded(req)) || direct;
}

// หา IP ไม่ได้: ไม่ปิดการจำกัดจำนวนครั้ง ทุกคำขอแบบนี้นับรวมเป็นกลุ่มเดียว (เข้มขึ้น ไม่ใช่หลวมลง) และเตือนใน log
let unknownWarnedAt = 0;
function unknownIp() {
  if (Date.now() - unknownWarnedAt > 10 * 60 * 1000) {
    unknownWarnedAt = Date.now();
    console.warn('[KCA] คำเตือน: หา IP ของผู้ใช้ไม่ได้ (proxy ของโฮสต์ไม่ส่ง X-Forwarded-For) การจำกัดจำนวนครั้งจะนับทุกคนรวมกัน ดู deploy/CPANEL.md หัวข้อ "ตรวจ IP"');
  }
  return 'unknown';
}

// DEBUG_PROXY=1: พิมพ์ header ที่ proxy ของโฮสต์ส่งมา 20 คำขอแรก ไว้ตรวจตอนติดตั้ง (ไม่พิมพ์ที่อยู่ของหน้า) แล้วปิดทิ้ง
let proxyDebugLeft = process.env.DEBUG_PROXY === '1' ? 20 : 0;
function debugProxy(req) {
  if (proxyDebugLeft <= 0) return;
  proxyDebugLeft -= 1;
  const h = req.headers;
  console.log(`[KCA] DEBUG_PROXY remoteAddress=${req.socket.remoteAddress ?? '(ว่าง)'} x-forwarded-for=${h['x-forwarded-for'] ?? '-'} x-forwarded-proto=${h['x-forwarded-proto'] ?? '-'} x-real-ip=${h['x-real-ip'] ?? '-'} → ใช้ IP ${clientIp(req) || '(หาไม่ได้)'}`);
}

function clientKey(req) {
  const ip = clientIp(req);
  if (!ip) return unknownIp();
  if (!isIPv6(ip)) return ip;
  // IPv6: ผู้ใช้หนึ่งรายได้ที่อยู่ทั้งช่วง /64 จึงนับรวมจาก 4 กลุ่มแรก
  const [head, tail] = ip.split('::').map((part) => (part ? part.split(':') : []));
  const zeros = tail ? Array(Math.max(0, 8 - head.length - tail.length)).fill('0') : [];
  return [...head, ...zeros, ...(tail || [])].slice(0, 4).join(':');
}

// โหมดโฮสติ้งบังคับ https ทั้งเว็บ (SITE_URL ต้องเป็น https) คุกกี้หลังบ้านจึงเป็น Secure เสมอ
const isHttps = (req) => HOSTING || (viaLocalProxy(req) && req.headers['x-forwarded-proto'] === 'https');

function siteUrl(req) {
  if (SITE_URL) return SITE_URL;
  const host = req.headers.host || '';
  return /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? `${isHttps(req) ? 'https' : 'http'}://${host}` : '';
}

// ที่อยู่หน้าเว็บสาธารณะ ใช้ในหลังบ้าน (ปุ่มเปิดหน้าเว็บและตัวอย่าง Google Search)
const publicSiteUrl = () => SITE_URL || `http://localhost:${PORT}`;

const isActiveWindow = (startAt, endAt, now) => !(startAt && Date.parse(startAt) > now) && !(endAt && Date.parse(endAt) <= now);
const stripHiddenFlag = (item) => {
  const { hidden, ...clean } = item;
  return clean;
};

// กรองรายการที่ซ่อนหรือยังไม่ถึงเวลาแสดงออกที่ฝั่งเซิร์ฟเวอร์ ก่อนส่งข้อมูลให้หน้าเว็บสาธารณะ
function publicDataText(key, rawText) {
  try {
    const data = JSON.parse(rawText);
    const now = Date.now();
    if (key === 'site' && isObject(data)) {
      const a = data.announcement;
      if (!a || !a.enabled || !a.text || !isActiveWindow(a.startAt, a.endAt, now)) {
        data.announcement = { enabled: false };
      }
      if (Array.isArray(data.portfolio)) {
        data.portfolio = data.portfolio
          .filter((it) => isObject(it) && it.hidden !== true)
          .map(stripHiddenFlag);
      }
      if (isObject(data.reviews) && Array.isArray(data.reviews.items)) {
        data.reviews.items = data.reviews.items
          .filter((it) => isObject(it) && it.hidden !== true)
          .map(stripHiddenFlag);
      }
      if (Array.isArray(data.articles)) {
        data.articles = data.articles
          .filter((it) => isObject(it) && it.hidden !== true && isActiveWindow(it.startAt, it.endAt, now))
          .map(stripHiddenFlag);
      }
    }
    return JSON.stringify(data);
  } catch {
    throw new Error(`อ่านข้อมูล ${key} ไม่ได้`);
  }
}

async function readJson(req, limit) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw new HttpError(415, 'ต้องส่งเป็น JSON');
  // ไม่รับคำสั่งที่ยิงมาจากเว็บอื่น
  if (req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'คำขอมาจากเว็บอื่น');
  if (req.headers.origin) {
    let host = '';
    try { host = new URL(req.headers.origin).host; } catch { /* ไม่ใช่ URL */ }
    if (host !== req.headers.host) throw new HttpError(403, 'คำขอมาจากเว็บอื่น');
  }
  if (Number(req.headers['content-length']) > limit) throw new HttpError(413, 'ข้อมูลใหญ่เกินไป');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'ข้อมูลใหญ่เกินไป');
    chunks.push(chunk);
  }
  let value;
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* ตรวจด้านล่าง */ }
  if (!isObject(value)) throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  return value;
}
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function textOf(value, max, multiline = false) {
  if (typeof value !== 'string') return '';
  const controls = multiline ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g;
  return value.replace(controls, ' ').trim().slice(0, max);
}

/* ---------- ตรวจลิงก์ในข้อมูลเว็บก่อนบันทึก ---------- */

// หน้าหลังบ้านตรวจไว้แล้ว แต่ต้องตรวจซ้ำที่เซิร์ฟเวอร์ เพราะคนที่มีบัญชีหลังบ้านยิง API ตรงได้
// (กันลิงก์ javascript: / data: ที่จะกลายเป็น XSS บนหน้าเว็บสาธารณะ)
const HTTPS_URL = /^https:\/\/[^\s"'<>\\]+$/i;
const PAGE_LINK = /^(#[\w-]*|https:\/\/[^\s"'<>\\]+|tel:[\d\s+()-]+|mailto:[^\s"'<>\\]+)$/i;

function checkUrl(value, pattern, label) {
  if (value === undefined || value === null || value === '') return;
  if (typeof value !== 'string' || value.length > 1000 || !pattern.test(value.trim())) {
    throw new HttpError(400, `${label} ต้องเป็นลิงก์ที่ขึ้นต้นด้วย https://`);
  }
}

function checkSiteLinks(data) {
  const c = isObject(data.contact) ? data.contact : {};
  for (const field of ['lineUrl', 'facebookUrl', 'messengerUrl']) checkUrl(c[field], HTTPS_URL, `ข้อมูลติดต่อ (${field})`);
  if (c.email !== undefined && c.email !== '' && !(typeof c.email === 'string' && /^[^\s@"'<>?&]+@[^\s@"'<>?&]+\.[a-z]{2,}$/i.test(c.email))) {
    throw new HttpError(400, 'อีเมลติดต่อไม่ถูกต้อง');
  }
  if (isObject(data.announcement)) checkUrl(data.announcement.linkUrl, PAGE_LINK, 'ลิงก์ในแถบประกาศ');
  if (isObject(data.reviews)) checkUrl(data.reviews.googleReviewUrl, HTTPS_URL, 'ลิงก์รีวิว Google Maps');
}

/* ---------- ระบบหลังบ้าน ---------- */

function sessionToken(req) {
  const pair = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  return pair ? pair.slice(COOKIE.length + 1) : '';
}

const TOO_MANY = 'ลองผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่';

async function adminLogin(req, res, config, pubUrl = '') {
  const key = clientKey(req);
  if (await loginLimiter.blocked(key)) throw new HttpError(429, TOO_MANY);
  const body = await readJson(req, 4 * 1024);
  const username = textOf(body.username, 30).toLowerCase();
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  // นับก่อนตรวจ กันการยิงพร้อมกันหลายคำขอ (take = ตรวจและนับในขั้นเดียว)
  if (!await loginLimiter.take(key)) throw new HttpError(429, TOO_MANY);
  if (!await accountLimiter.take(username)) throw new HttpError(429, TOO_MANY);
  const stored = Object.hasOwn(config.users, username) ? config.users[username] : null;
  const ok = await verifyPassword(password, stored);
  if (ok === null) throw new HttpError(503, 'ระบบกำลังยุ่ง กรุณาลองใหม่อีกครั้ง');
  if (!ok) throw new HttpError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');

  const secret = config.totp[username];
  if (secret) {
    if (!body.code) throw new HttpError(401, 'ใส่รหัส 6 หลักจากแอปในมือถือ', { needCode: true });
    if (!await codeLimiter.take(username)) throw new HttpError(429, 'ใส่รหัสผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่', { needCode: true });
    if (!await verifyTotp(secret, digitsOf(body.code))) throw new HttpError(401, 'รหัส 6 หลักไม่ถูกต้องหรือใช้ไปแล้ว รอรหัสใหม่แล้วลองอีกครั้ง', { needCode: true });
    await codeLimiter.clear(username);
  }
  await loginLimiter.clear(key);
  await accountLimiter.clear(username);
  const cookie = `${COOKIE}=${await createSession(username, config)}; Path=/${config.adminPath}; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${isHttps(req) ? '; Secure' : ''}`;
  sendJson(req, res, 200, sessionInfo(config, username, pubUrl), { 'Set-Cookie': cookie });
}

// ต้องเปลี่ยนรหัสผ่านชั่วคราวและเปิดรหัสยืนยันจากมือถือก่อน จึงจะใช้ส่วนอื่นได้
const needsSetup = (config, user) => Boolean(config.mustChange[user] || !config.totp[user]);

const sessionInfo = (config, user, pubUrl = '') => ({
  user,
  role: user && store.roleOf(config, user),
  totp: Boolean(config.totp[user]),
  mustChange: Boolean(config.mustChange[user]),
  needsSetup: Boolean(user) && needsSetup(config, user),
  siteUrl: pubUrl || ''
});

const digitsOf = (value) => (typeof value === 'string' ? value.replace(/\s/g, '').slice(0, 6) : '');

// ให้ใส่รหัสผ่านซ้ำก่อนเปลี่ยนเรื่องความปลอดภัย เผื่อมีคนมาใช้เครื่องที่เปิดค้างไว้
async function confirmPassword(config, user, password) {
  if (!await reauthLimiter.take(user)) throw new HttpError(429, 'ใส่รหัสผ่านผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่');
  const ok = await verifyPassword(typeof password === 'string' ? password.slice(0, 200) : '', config.users[user]);
  if (ok === null) throw new HttpError(503, 'ระบบกำลังยุ่ง กรุณาลองใหม่อีกครั้ง');
  if (!ok) throw new HttpError(403, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
  await reauthLimiter.clear(user);
}

async function security(req, res, config, session, action) {
  const { user } = session;
  const body = await readJson(req, 4 * 1024);
  const save = async (change) => {
    await renewSession(session, await store.updateConfig(change));
    sendJson(req, res, 200, { ok: true });
  };

  if (action === 'password') {
    const next = typeof body.next === 'string' ? body.next : '';
    if ([...next].length < MIN_PASSWORD || next.length > 200) throw new HttpError(400, `รหัสผ่านใหม่ต้องยาวอย่างน้อย ${MIN_PASSWORD} ตัวอักษร`);
    await confirmPassword(config, user, body.password);
    if (next === body.password) throw new HttpError(400, 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม');
    const hash = await hashPassword(next);
    return save((c) => { c.users[user] = hash; delete c.mustChange[user]; });
  }
  // ตั้งครั้งแรกหรือย้ายไปมือถือเครื่องใหม่ รหัสจากเครื่องเดิมใช้ได้จนกว่าจะยืนยันเครื่องใหม่สำเร็จ
  if (action === 'totp-start') {
    await confirmPassword(config, user, body.password);
    const pending = newTotpSecret();
    await setPendingTotp(session, pending);
    const uri = `otpauth://totp/KCAAdmin:${user}?secret=${pending}&issuer=KCAAdmin`;
    return sendJson(req, res, 200, { secret: pending, qr: qrDataUri(uri) });
  }
  if (action === 'totp-confirm') {
    const secret = session.pendingTotp;
    if (!secret) throw new HttpError(400, 'กรุณาเริ่มตั้งค่าใหม่อีกครั้ง');
    if (!await verifyTotp(secret, digitsOf(body.code))) throw new HttpError(400, 'รหัส 6 หลักไม่ถูกต้อง ตรวจว่าเวลาในมือถือตรง แล้วใส่รหัสล่าสุด');
    await setPendingTotp(session, null);
    return save((c) => { c.totp[user] = secret; });
  }
  throw new HttpError(404, 'ไม่พบรายการนี้');
}

/* ---------- พนักงาน (เฉพาะเจ้าของ) ---------- */

const userList = (config) => Object.keys(config.users).map((name) => ({
  name, role: store.roleOf(config, name), totp: Boolean(config.totp[name]), mustChange: Boolean(config.mustChange[name])
}));

async function manageUsers(req, res, config, owner, name, action) {
  const body = await readJson(req, 4 * 1024);
  await confirmPassword(config, owner, body.password);
  const reply = async (change, extra) => {
    const next = await store.updateConfig((c) => {
      if (name && !Object.hasOwn(c.users, name)) throw new store.StoreError('NOT_FOUND');
      change(c);
    });
    sendJson(req, res, 200, { users: userList(next), ...extra });
  };
  const roleIn = (value) => {
    if (!store.ROLES.includes(value)) throw new HttpError(400, 'กรุณาเลือกสิทธิ์');
    return value;
  };

  if (req.method === 'POST' && !name) {
    const newName = textOf(body.name, 30).toLowerCase();
    if (!USERNAME.test(newName)) throw new HttpError(400, 'ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ - ความยาว 3-30 ตัว');
    const role = roleIn(body.role);
    const temp = newTempPassword();
    const hash = await hashPassword(temp);
    return reply((c) => {
      if (Object.hasOwn(c.users, newName)) throw new HttpError(400, 'มีชื่อผู้ใช้นี้อยู่แล้ว');
      Object.assign(c.users, { [newName]: hash });
      c.roles[newName] = role;
      c.mustChange[newName] = true;
    }, { name: newName, tempPassword: temp });
  }
  // กันเจ้าของล็อกตัวเองออกจากระบบ เรื่องของตัวเองทำที่หน้า "ความปลอดภัย"
  if (name === owner) throw new HttpError(400, 'แก้บัญชีที่กำลังใช้อยู่จากหน้านี้ไม่ได้');
  if (req.method === 'POST' && action === 'role') {
    const role = roleIn(body.role);
    return reply((c) => { c.roles[name] = role; });
  }
  if (req.method === 'POST' && action === 'reset') {
    const temp = newTempPassword();
    const hash = await hashPassword(temp);
    return reply((c) => { c.users[name] = hash; c.mustChange[name] = true; delete c.totp[name]; }, { name, tempPassword: temp });
  }
  if (req.method === 'DELETE' && name && !action) return reply((c) => store.removeUser(c, name));
  throw new HttpError(404, 'ไม่พบรายการนี้');
}

// สิทธิ์ขั้นต่ำของแต่ละคำสั่ง รายการที่ไม่อยู่ในนี้ต้องเป็นเจ้าของเท่านั้น
const VIEWER_ROUTES = new Set(['GET data']);
const EDITOR_ROUTES = new Set([...VIEWER_ROUTES, 'PUT data', 'GET history']);

function allowed(role, route, id) {
  if (role === 'owner') return true;
  const full = route.startsWith('DELETE') && id ? `${route}/${id}` : route;
  return (role === 'editor' ? EDITOR_ROUTES : VIEWER_ROUTES).has(full);
}

async function adminApi(req, res, config, parts) {
  const [area, key, id] = parts;
  const route = `${req.method} ${area}`;
  const token = sessionToken(req);
  const session = await getSession(token, config);
  const user = session?.user || null;
  const pubUrl = publicSiteUrl();

  if (route === 'GET session') return sendJson(req, res, 200, sessionInfo(config, user, pubUrl));
  if (route === 'POST login') return adminLogin(req, res, config, pubUrl);
  if (!user) throw new HttpError(401, 'กรุณาเข้าสู่ระบบใหม่');

  if (route === 'POST logout') {
    await readJson(req, 1024);
    await endSession(token);
    return sendJson(req, res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=; Path=/${config.adminPath}; HttpOnly; SameSite=Strict; Max-Age=0${isHttps(req) ? '; Secure' : ''}` });
  }

  if (route === 'POST security') return security(req, res, config, session, key);

  if (needsSetup(config, user)) throw new HttpError(403, 'ตั้งค่าความปลอดภัยของบัญชีให้ครบก่อนใช้งาน', { needsSetup: true });
  const role = store.roleOf(config, user);
  if (!allowed(role, route, id)) throw new HttpError(403, 'บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้');

  if (route === 'GET users') return sendJson(req, res, 200, { users: userList(config) });
  if (area === 'users') return manageUsers(req, res, config, user, key, id);

  if (store.DATA_KEYS.includes(key)) {
    if (route === 'GET data') return sendJson(req, res, 200, await store.readData(key));
    if (route === 'PUT data') {
      const body = await readJson(req, 2 * 1024 * 1024);
      if (!isObject(body.data)) throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
      checkSiteLinks(body.data);
      const message = textOf(body.message, 120) || 'อัปเดตข้อมูลเว็บไซต์ KCA';
      return sendJson(req, res, 200, await store.saveData(key, body.data, { rev: body.rev, user, message }));
    }
    if (route === 'GET history') {
      return sendJson(req, res, 200, id ? { data: await store.readHistory(key, id) } : { items: await store.listHistory(key) });
    }
  }
  throw new HttpError(404, 'ไม่พบรายการนี้');
}

// KCA โหลดฟอนต์จากเซิร์ฟเวอร์ตัวเอง และแผนที่จาก Google Maps
const SITE_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: https:",
  "connect-src 'self'",
  "frame-src https://maps.google.com https://www.google.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'"
].join('; ');

const ADMIN_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer'
};

// 404 ของหลังบ้านไม่อ้างไฟล์ใดของหน้าเว็บ และไม่บอกว่าเป็นเซิร์ฟเวอร์อะไร
const adminNotFound = (req, res) => send(req, res, 404, TYPES['.txt'], 'Not Found', ADMIN_HEADERS);

async function admin(req, res, config, rest) {
  if (rest === null) {
    res.writeHead(302, { Location: `/${config.adminPath}/`, ...ADMIN_HEADERS, 'Cache-Control': 'no-store', ...HSTS });
    return res.end();
  }
  if (rest.startsWith('api/')) return adminApi(req, res, config, rest.slice(4).split('/'));
  if (!Object.hasOwn(ADMIN_FILES, rest) || !['GET', 'HEAD'].includes(req.method)) return adminNotFound(req, res);
  const file = ADMIN_FILES[rest];
  return send(req, res, 200, TYPES[path.extname(file)], await readFile(path.join(BACKEND, 'admin', file)), ADMIN_HEADERS);
}

/* ---------- หน้าเว็บ ---------- */

// คืน path ของไฟล์ที่อนุญาต หรือ null
function publicFile(pathname) {
  if (/[\\:\0]/.test(pathname)) return null;
  const parts = (pathname.endsWith('/') ? `${pathname}index.html` : pathname).slice(1).split('/');
  if (parts.some((p) => !p || p.startsWith('.') || p.endsWith('.') || p.endsWith(' '))) return null;
  const allowedPart = parts.length === 1 ? PUBLIC_FILES.has(parts[0]) : PUBLIC_DIRS.has(parts[0]);
  return allowedPart && TYPES[path.extname(parts.at(-1)).toLowerCase()] ? path.join(FRONTEND, ...parts) : null;
}

async function readPublicBody(file) {
  try {
    return await readFile(file);
  } catch (err) {
    if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(err.code)) return null;
    throw err;
  }
}

async function handlePublic(req, res) {
  let pathname;
  try { pathname = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { return notFound(req, res); }
  if (!pathname.startsWith('/')) return notFound(req, res);

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(req, res, 405, TYPES['.txt'], 'Method Not Allowed', { Allow: 'GET, HEAD' });
  if (Object.hasOwn(PUBLIC_DATA, pathname)) {
    return sendCached(req, res, '.json', publicDataText(PUBLIC_DATA[pathname], await store.readDataText(PUBLIC_DATA[pathname])));
  }

  if (pathname === '/sitemap.xml') {
    const rawSitemap = await readPublicBody(path.join(FRONTEND, 'sitemap.xml'));
    if (rawSitemap === null) return notFound(req, res);
    let lastmod = '';
    try {
      const site = JSON.parse(await store.readDataText('site'));
      if (typeof site?.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(site.updatedAt)) {
        lastmod = site.updatedAt.slice(0, 10);
      }
    } catch { /* fallback to index.html mtime */ }
    if (!lastmod) {
      try {
        lastmod = (await stat(path.join(FRONTEND, 'index.html'))).mtime.toISOString().slice(0, 10);
      } catch {
        lastmod = new Date().toISOString().slice(0, 10);
      }
    }
    const body = rawSitemap.toString('utf8')
      .replaceAll('{{SITE_URL}}', siteUrl(req))
      .replaceAll('{{LASTMOD}}', lastmod);
    return sendCached(req, res, '.xml', body);
  }

  const file = publicFile(pathname);
  if (!file) return notFound(req, res);
  let body = await readPublicBody(file);
  if (body === null) return notFound(req, res);
  const ext = path.extname(file).toLowerCase();
  if (HAS_SITE_URL.has(ext)) {
    body = body.toString('utf8').replaceAll('{{SITE_URL}}', siteUrl(req));
  }
  return sendCached(req, res, ext, body);
}

// เซิร์ฟเวอร์หลังบ้าน: นอกจากที่อยู่ลับแล้วตอบ 404 ทั้งหมด รวมถึง /
async function handleAdmin(req, res) {
  let pathname;
  try { pathname = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { return adminNotFound(req, res); }
  const config = await store.readConfig();
  if (config) {
    const base = `/${config.adminPath}`;
    if (pathname === base) return admin(req, res, config, null);
    if (pathname.startsWith(`${base}/`)) return admin(req, res, config, pathname.slice(base.length + 1));
  }
  return adminNotFound(req, res);
}

const STORE_ERRORS = {
  CONFLICT: [409, 'มีคนบันทึกข้อมูลนี้ไปก่อนแล้ว'],
  NOT_FOUND: [404, 'ไม่พบรายการนี้'],
  LAST_OWNER: [400, 'ต้องมีเจ้าของอย่างน้อยหนึ่งคน'],
  BUSY: [503, 'ระบบกำลังบันทึกข้อมูลอื่นอยู่ กรุณาลองใหม่อีกครั้ง']
};

function makeServer(requestHandler) {
  const srv = http.createServer((req, res) => {
    requestHandler(req, res).catch((err) => {
      const [status, message] = err instanceof HttpError ? [err.status, err.message]
        : err instanceof store.StoreError && STORE_ERRORS[err.code] ? [STORE_ERRORS[err.code][0], STORE_ERRORS[err.code][1] || err.message] : [500, 'ระบบขัดข้อง'];
      if (status >= 500) console.error(`[${new Date().toISOString()}] ${req.method}`, err);
      if (res.headersSent || res.destroyed) return res.destroy();
      // อ่าน body ไม่จบ จึงปิดการเชื่อมต่อแทนการใช้ซ้ำ
      return sendJson(req, res, status, { error: message, ...err.extra }, req.complete ? {} : { Connection: 'close' });
    });
  });
  srv.headersTimeout = 15 * 1000;
  srv.requestTimeout = 60 * 1000;
  return srv;
}

// โหมดโฮสติ้ง: เซิร์ฟเวอร์ตัวเดียว เลือกว่าเป็นหน้าเว็บหรือหลังบ้านจากชื่อโดเมนที่ผู้ใช้พิมพ์ (Host header)
function hostOf(req) {
  const raw = String(req.headers.host || '').trim().toLowerCase();
  if (raw.startsWith('[')) return raw.slice(0, raw.indexOf(']') + 1); // [IPv6]:พอร์ต
  return raw.replace(/:\d*$/, '').replace(/\.$/, '');
}

const plainNotFound = (req, res) => send(req, res, 404, TYPES['.txt'], 'Not Found', { 'X-Robots-Tag': 'noindex' });

async function handleHosted(req, res) {
  debugProxy(req);
  const host = hostOf(req);
  if (ADMIN_HOSTNAME && host === ADMIN_HOSTNAME) return handleAdmin(req, res);
  if (host === PUBLIC_HOST) return handlePublic(req, res);
  if (host === PUBLIC_ALT) {
    // www → โดเมนหลัก (ที่อยู่หน้าเดิม ไม่ติดชื่อโดเมนอื่นมาด้วย)
    const target = req.url.startsWith('/') && !req.url.startsWith('//') ? req.url : '/';
    res.writeHead(301, { Location: `${SITE_URL}${target}`, 'Cache-Control': 'no-store', ...HSTS });
    return res.end();
  }
  return plainNotFound(req, res);
}

await store.initStorage();
const config = await store.readConfig();

if (HOSTING) {
  // Passenger/LiteSpeed รับ listen() ได้ครั้งเดียวต่อแอป และเป็นคนเลือกพอร์ต/socket เอง ค่าที่ส่งไปจึงใช้เมื่อรันเองเท่านั้น
  const server = makeServer(handleHosted);
  server.on('error', (err) => {
    console.error('[KCA] เปิดเซิร์ฟเวอร์ไม่สำเร็จ', err);
    process.exit(1);
  });
  const target = String(process.env.PORT || '').trim();
  const onListen = () => {
    console.log(`[KCA] โหมดโฮสติ้ง (cPanel) หน้าเว็บ: ${SITE_URL}/ เก็บข้อมูลที่ STORAGE_DIR ที่ตั้งไว้`);
    // ไม่พิมพ์ชื่อโดเมนหรือที่อยู่ลับของหลังบ้านลง log
    if (!ADMIN_HOSTNAME) console.log('[KCA] หลังบ้าน : ปิด (ไม่ได้ตั้ง ADMIN_HOSTNAME)');
    else if (!config) console.log('[KCA] หลังบ้าน : เปิดที่โดเมนย่อยตาม ADMIN_HOSTNAME แต่ยังไม่ได้ตั้งรหัสผ่าน ให้สั่ง node backend/setup.mjs ใน Terminal');
    else console.log('[KCA] หลังบ้าน : เปิดที่โดเมนย่อยตาม ADMIN_HOSTNAME (ดูที่อยู่เต็มได้จาก node backend/setup.mjs)');
  };
  if (/^\d+$/.test(target)) server.listen(Number(target), '127.0.0.1', onListen);
  else if (target) server.listen(target, onListen); // unix socket / named pipe
  else server.listen(3000, '127.0.0.1', onListen);
} else {
  const server = makeServer(handlePublic);
  server.on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? `พอร์ต ${PORT} ถูกใช้อยู่ เว็บอาจเปิดอยู่แล้วในอีกหน้าต่างหนึ่ง` : err);
    process.exit(1);
  });
  server.listen(PORT, HOST, () => {
    console.log(`หน้าเว็บ : ${SITE_URL || `http://localhost:${PORT}`}/`);
  });

  const adminServer = makeServer(handleAdmin);
  adminServer.on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? `พอร์ตหลังบ้าน ${ADMIN_PORT} ถูกใช้อยู่` : err);
    process.exit(1);
  });
  adminServer.listen(ADMIN_PORT, ADMIN_HOST, () => {
    // ที่อยู่หลังบ้านเป็นความลับ จึงแสดงเฉพาะในหน้าต่างของเจ้าของ ไม่เขียนลง log ของเซิร์ฟเวอร์จริง
    if (!config) console.log('หลังบ้าน : ยังไม่ได้ตั้งรหัสผ่าน ให้เปิด setup-admin.bat หรือสั่ง node backend/setup.mjs');
    else if (process.stdout.isTTY) console.log(`หลังบ้าน : http://127.0.0.1:${ADMIN_PORT}/${config.adminPath}/  (เปิดได้เฉพาะเครื่องนี้)`);
    else console.log(`หลังบ้าน : แยกอยู่ที่ ${ADMIN_HOST}:${ADMIN_PORT} เท่านั้น`);
  });
}
['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((signal) => process.on(signal, () => process.exit(0)));
