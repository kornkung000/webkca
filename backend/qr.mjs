// สร้าง QR code เป็นรูป SVG (รุ่น 6, แก้ข้อผิดพลาดระดับ L, ข้อความไม่เกิน 134 ไบต์) ใช้ตอนตั้งรหัสยืนยันจากมือถือ
const SIZE = 41;
const BLOCKS = 2;
const BLOCK_DATA = 68;
const BLOCK_ECC = 18;
const FORMAT_BITS = 0x77c4; // ระดับ L + mask 0

// Reed–Solomon บน GF(256)
const EXP = [];
for (let i = 0, x = 1; i < 255; i += 1) {
  EXP.push(x);
  x = (x << 1) ^ (x & 0x80 ? 0x11d : 0);
}
const multiply = (a, b) => (a && b ? EXP[(EXP.indexOf(a) + EXP.indexOf(b)) % 255] : 0);

let generator = [1];
for (let i = 0; i < BLOCK_ECC; i += 1) {
  const next = [...generator, 0];
  generator.forEach((c, j) => { next[j + 1] ^= multiply(c, EXP[i]); });
  generator = next;
}

function errorCorrection(data) {
  const rest = [...data, ...Array(BLOCK_ECC).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const factor = rest[i];
    generator.forEach((c, j) => { rest[i + j] ^= multiply(c, factor); });
  }
  return rest.slice(data.length);
}

function codewords(text) {
  const bytes = [...Buffer.from(text, 'utf8')];
  const capacity = BLOCKS * BLOCK_DATA;
  if (bytes.length > capacity - 2) throw new RangeError('ข้อความยาวเกินไปสำหรับ QR code');
  // โหมดไบต์ (0100) + ความยาว 8 บิต + ข้อมูล + ตัวจบ 0000
  const nibbles = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0];
  const data = [];
  for (let i = 0; i < nibbles.length; i += 2) data.push((nibbles[i] << 4) | nibbles[i + 1]);
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  const blocks = Array.from({ length: BLOCKS }, (_, i) => data.slice(i * BLOCK_DATA, (i + 1) * BLOCK_DATA));
  const interleave = (rows) => rows[0].flatMap((_, i) => rows.map((row) => row[i]));
  return [...interleave(blocks), ...interleave(blocks.map(errorCorrection))];
}

function matrix(text) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null)); // null = ช่องข้อมูล
  const set = (x, y, dark) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) grid[y][x] = Boolean(dark); };

  for (let i = 0; i < SIZE; i += 1) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [SIZE - 4, 3], [3, SIZE - 4]]) {
    for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) {
      const ring = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
    }
  }
  for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) set(34 + dx, 34 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);

  const format = (i) => (FORMAT_BITS >> i) & 1;
  for (let i = 0; i <= 5; i += 1) set(8, i, format(i));
  set(8, 7, format(6)); set(8, 8, format(7)); set(7, 8, format(8));
  for (let i = 9; i < 15; i += 1) set(14 - i, 8, format(i));
  for (let i = 0; i < 8; i += 1) set(SIZE - 1 - i, 8, format(i));
  for (let i = 8; i < 15; i += 1) set(8, SIZE - 15 + i, format(i));
  set(8, SIZE - 8, 1);

  const data = codewords(text);
  let bit = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < SIZE; step += 1) {
      const y = upward ? SIZE - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (grid[y][x] !== null) continue;
        const dark = ((data[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1;
        grid[y][x] = Boolean(dark) !== ((x + y) % 2 === 0);
        bit += 1;
      }
    }
  }
  return grid;
}

export function qrDataUri(text) {
  const margin = 4;
  const path = matrix(text).flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + margin} ${y + margin}h1v1h-1z` : ''))).join('');
  const box = SIZE + margin * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${box}v${box}H0z"/><path d="${path}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}
