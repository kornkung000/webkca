# คู่มือย้ายเว็บ KCA ขึ้นเซิร์ฟเวอร์ของตัวเอง (VPS)

## 1. ซื้ออะไร

| สิ่งที่ซื้อ | ต้องเป็นแบบไหน |
|---|---|
| เซิร์ฟเวอร์ | **VPS (หรือ Cloud Server) ระบบ Ubuntu 24.04** 1 vCPU, RAM 1 GB, ดิสก์ 20 GB ขึ้นไป มี IPv4 และสิทธิ์ root |
| โดเมน | `.com` จดได้เลย ส่วน `.co.th` ต้องใช้เอกสารจดทะเบียนบริษัท |

แนะนำ VPS เพราะปลอดภัยที่สุด (เปิดเว็บด้วย `node --permission` ซ่อนหลังบ้านไว้หลัง SSH/Tailscale ได้ และคุมไฟร์วอลล์เอง) ถ้าไม่แน่ใจให้ถามผู้ขายว่า "เป็น VPS ที่เข้า SSH ด้วย root และลง Node.js เองได้ไหม"

ถ้าซื้อ **Web Hosting แบบ cPanel** มาแล้ว ใช้ได้เฉพาะแพ็กเกจที่มีเมนู **Setup Node.js App** ให้ทำตาม [CPANEL.md](CPANEL.md) แทนคู่มือนี้ (อ่านหัวข้อ "ต่างจาก VPS อย่างไร" ในนั้นก่อน) ส่วนโฮสติ้งที่รันได้แค่ PHP ใช้กับเว็บนี้ไม่ได้

## 2. ชี้โดเมนมาที่เซิร์ฟเวอร์

ในหน้าจัดการ DNS ของผู้ให้บริการโดเมน เพิ่ม 2 รายการ (ใช้ IP ของ VPS):

| Type | Name | Value |
|---|---|---|
| A | `@` | IP ของเซิร์ฟเวอร์ |
| A | `www` | IP ของเซิร์ฟเวอร์ |

รอจนโดเมนชี้ถูกก่อนทำข้อ 5 (ตรวจด้วย `nslookup โดเมนของคุณ`)

## 3. เตรียมเซิร์ฟเวอร์

เข้าเซิร์ฟเวอร์ด้วย `ssh root@IP` แล้วสั่งทีละชุด

```bash
apt update && apt upgrade -y
apt install -y curl ufw debian-keyring debian-archive-keyring apt-transport-https gpg
# Caddy จากที่เก็บของผู้พัฒนาโดยตรง (รุ่นใน Ubuntu เก่าและได้อัปเดตความปลอดภัยช้า)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt update && apt install -y caddy
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
useradd --system --home /opt/kca-audit --shell /usr/sbin/nologin kcaweb
mkdir -p /opt/kca-audit
```

### ล็อกทางเข้าเซิร์ฟเวอร์

เซิร์ฟเวอร์ที่เข้าด้วยรหัสผ่านจะโดนบอทเดารหัสตลอดเวลา ให้เปลี่ยนเป็นใช้ไฟล์กุญแจ (SSH key) แทน

**ก. ในคอมของคุณ** เปิด PowerShell สร้างกุญแจแล้วส่งขึ้นเซิร์ฟเวอร์ (ตั้งรหัสให้กุญแจด้วยเมื่อถูกถาม)

```powershell
ssh-keygen -t ed25519
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh root@IP "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys"
```

**ข. ทดสอบก่อน** เปิด PowerShell หน้าต่างใหม่แล้วสั่ง `ssh root@IP` ต้องเข้าได้โดยไม่ถามรหัสผ่านของเซิร์ฟเวอร์ **ถ้ายังถามอยู่ อย่าเพิ่งทำข้อ ค** ไม่อย่างนั้นจะเข้าเซิร์ฟเวอร์ไม่ได้

**ค. ในเซิร์ฟเวอร์** ปิดการเข้าด้วยรหัสผ่าน โดยยังไม่ปิดหน้าต่างเดิม

```bash
printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\n' > /etc/ssh/sshd_config.d/00-kca.conf
sshd -t && systemctl restart ssh
sshd -T | grep -i '^passwordauthentication'
```

บรรทัดสุดท้ายต้องขึ้นว่า `passwordauthentication no` แล้วลองเข้าด้วยหน้าต่างใหม่อีกครั้งก่อนปิดหน้าต่างเดิม เก็บสำเนาไฟล์ `.ssh\id_ed25519` ไว้ในที่ปลอดภัย ถ้าไฟล์หายต้องเข้าผ่านหน้าเว็บของผู้ให้บริการ VPS แทน

### เปิดอัปเดตความปลอดภัยอัตโนมัติ

```bash
apt install -y unattended-upgrades
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > /etc/apt/apt.conf.d/20auto-upgrades
printf 'Unattended-Upgrade::Automatic-Reboot "true";\nUnattended-Upgrade::Automatic-Reboot-Time "04:00";\n' > /etc/apt/apt.conf.d/52kca-upgrades
systemctl enable --now unattended-upgrades
```

เซิร์ฟเวอร์จะรีสตาร์ตเองตอนตี 4 เฉพาะวันที่มีอัปเดตที่จำเป็น แล้วเว็บเปิดกลับมาเอง Node.js ไม่ได้อยู่ในชุดนี้ ให้สั่ง `apt update && apt upgrade -y` เดือนละครั้ง

## 4. ส่งไฟล์ขึ้นไป

ปิดหน้าต่าง `start-site.bat` ในคอมก่อน เพื่อให้ข้อมูลนิ่ง แล้วเปิด PowerShell ในโฟลเดอร์โปรเจกต์ (เปลี่ยน `IP` เป็นของจริง)

**ก่อนส่ง ลบบัญชีทดสอบออกก่อน** เปิด `setup-admin.bat` เลือก `2 = ลบผู้ใช้` เพื่อไม่ให้มีบัญชีทดสอบที่มีรหัสผ่านชั่วคราวค้างอยู่บนเซิร์ฟเวอร์

```powershell
tar --exclude=.git --exclude="*.log" --exclude=.env -czf ..\kca-site.tgz .
scp ..\kca-site.tgz root@IP:/root/
```

ไฟล์นี้มีโฟลเดอร์ `storage` ติดไปด้วย (ถ้าเคยรันในเครื่อง) ข้อมูลที่แก้ไว้และบัญชีผู้ดูแลจึงใช้ต่อได้ทันที **ลบ `kca-site.tgz` ทิ้งทั้งในคอมและเซิร์ฟเวอร์เมื่อเสร็จ**

กลับไปที่เซิร์ฟเวอร์

```bash
tar -xzf /root/kca-site.tgz -C /opt/kca-audit
mkdir -p /opt/kca-audit/storage
chown -R root:root /opt/kca-audit && chmod -R u=rwX,go=rX /opt/kca-audit
chown -R kcaweb:kcaweb /opt/kca-audit/storage
chmod -R u=rwX,go= /opt/kca-audit/storage
rm /root/kca-site.tgz
```

## 5. เปิดเว็บ

```bash
cd /opt/kca-audit
cp deploy/kca-audit.service /etc/systemd/system/
cp deploy/Caddyfile /etc/caddy/Caddyfile
sed -i 's/example.com/โดเมนของคุณ/g' /etc/systemd/system/kca-audit.service /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable --now kca-audit
systemctl reload caddy
```

เปิด `https://โดเมนของคุณ` ได้เลย เว็บจะเปิดเองทุกครั้งที่เซิร์ฟเวอร์รีสตาร์ต

สร้างบัญชีผู้ดูแล ดูที่อยู่หลังบ้าน เปลี่ยนรหัสผ่าน หรือปิดรหัสยืนยันเมื่อมือถือของเจ้าของหาย:

```bash
cd /opt/kca-audit && sudo -u kcaweb node backend/setup.mjs
```

หลังบ้านแยกอยู่ที่พอร์ต 8091 ของเซิร์ฟเวอร์และเปิดรับเฉพาะในเครื่อง `https://โดเมนของคุณ/kca-…/` จะได้ 404 เสมอ เข้าหลังบ้านได้สามทาง เรียงจากปลอดภัยที่สุด

- **เจ้าของคนเดียว:** เปิด PowerShell ในคอมแล้วสั่ง `ssh -N -L 8091:127.0.0.1:8091 root@IP` ค้างไว้ แล้วเปิด `http://127.0.0.1:8091/kca-…/` ในเบราว์เซอร์ ปิดหน้าต่าง PowerShell = ปิดทางเข้า
- **พนักงานหลายคน (แนะนำ): เครือข่ายส่วนตัว Tailscale** หลังบ้านไม่อยู่บนอินเทอร์เน็ตเลย คนนอกแม้รู้ที่อยู่ก็เปิดไม่ได้ เครื่องที่จะเข้าได้ต้องลงแอป Tailscale และเจ้าของกดอนุญาตเท่านั้น ถอนสิทธิ์พนักงานที่ลาออกได้ทันทีจากหน้าเว็บของ Tailscale
  1. สมัครที่ tailscale.com แล้วในหน้า **DNS** เปิด **MagicDNS** และ **HTTPS Certificates**
  2. บนเซิร์ฟเวอร์: `curl -fsSL https://tailscale.com/install.sh | sh && tailscale up` แล้วสั่ง `tailscale serve --bg 8091`
  3. พนักงานลงแอป Tailscale ในคอม/มือถือ เจ้าของส่งคำเชิญจากหน้า **Users** แล้วเปิด `https://ชื่อเครื่อง.ชื่อเครือข่าย.ts.net/kca-…/` (สั่ง `tailscale serve status` เพื่อดูที่อยู่ และสั่ง setup ด้วย `ADMIN_URL=` ที่อยู่นี้จะแสดงลิงก์หลังบ้านให้ถูก)
- **ให้พนักงานเข้าผ่านโดเมนย่อย (หน้าเข้าสู่ระบบอยู่บนอินเทอร์เน็ต):** เปิดบล็อก `admin-xxxxxx.example.com` ท้าย `deploy/Caddyfile` ตั้งชื่อโดเมนย่อยที่เดาไม่ได้ เพิ่ม DNS ชี้มาที่เซิร์ฟเวอร์ แล้ว `systemctl reload caddy` ที่อยู่หลังบ้านจะเป็น `https://admin-xxxxxx.โดเมนของคุณ/kca-…/` (สั่ง setup ด้วย `ADMIN_URL=https://admin-xxxxxx.โดเมนของคุณ` จะแสดงที่อยู่นี้ให้)

### ตรวจความปลอดภัยหลังเปิดเว็บ (ทำครั้งเดียว ใช้เวลา 2 นาที)

```bash
# ต้องเห็นเฉพาะพอร์ต 22, 80, 443 ที่เปิดรับจากภายนอก (8090/8091 ต้องเป็น 127.0.0.1 เท่านั้น)
ss -tlnp | grep -E ':(22|80|443|8090|8091)\b'
ufw status
# หน้าเว็บต้องได้ 200 / ที่อยู่หลังบ้านผ่านโดเมนหลักและไฟล์ระบบต้องได้ 404
curl -so /dev/null -w '%{http_code}\n' https://โดเมนของคุณ/
curl -so /dev/null -w '%{http_code}\n' https://โดเมนของคุณ/storage/config.json
curl -so /dev/null -w '%{http_code}\n' https://โดเมนของคุณ/backend/auth.mjs
# ต้องเห็น strict-transport-security และ content-security-policy และต้องไม่เห็นบรรทัด server:
curl -sI https://โดเมนของคุณ/ | grep -iE 'strict-transport|content-security|^server:'
# ดูคะแนนความปลอดภัยของโปรแกรม ยิ่งน้อยยิ่งดี (ควรต่ำกว่า 3)
systemd-analyze security kca-audit | tail -1
```

แล้วเปิด <https://www.ssllabs.com/ssltest/> กับ <https://securityheaders.com/> ใส่โดเมนของคุณ ควรได้เกรด A ขึ้นไปทั้งคู่

## 6. สำรองข้อมูลทุกวัน

ข้อมูลจริงทั้งหมดอยู่ในโฟลเดอร์ `storage` คำสั่งนี้สำรองทุกคืนและเก็บไว้ 14 วัน

```bash
mkdir -p -m 700 /var/backups/kca
cat > /etc/cron.daily/kca-backup <<'CRON'
#!/bin/sh
umask 077
tar -czf /var/backups/kca/storage-$(date +%F).tgz -C /opt/kca-audit storage
find /var/backups/kca -name 'storage-*.tgz' -mtime +14 -delete
CRON
chmod +x /etc/cron.daily/kca-backup && /etc/cron.daily/kca-backup && ls -lh /var/backups/kca
```

สำรองในเครื่องเดียวกันไม่ช่วยถ้าเซิร์ฟเวอร์หาย ควรเปิด snapshot ของผู้ให้บริการ VPS หรือดาวน์โหลดไฟล์สำรองมาเก็บที่อื่นเป็นระยะ

## 7. ให้ Google รู้จัก

1. เพิ่มโดเมนใน [Google Search Console](https://search.google.com/search-console)
2. ส่ง sitemap: `https://โดเมนของคุณ/sitemap.xml`
3. ใส่ที่อยู่เว็บใหม่ใน Google Business Profile ของสำนักงาน สอบบัญชี KCA

## เมื่อมีปัญหา

| อาการ | ตรวจด้วย |
|---|---|
| เว็บไม่ขึ้น | `systemctl status kca-audit caddy` |
| ดูข้อความผิดพลาด | `journalctl -u kca-audit -n 50` |
| HTTPS ไม่ทำงาน | โดเมนชี้ IP ถูกหรือยัง และพอร์ต 80/443 เปิดหรือยัง แล้วดู `journalctl -u caddy -n 50` |

## อัปเดตโค้ดเว็บครั้งต่อไป

ทำข้อ 4 ซ้ำ แต่ใช้คำสั่ง `tar` นี้แทน **ห้ามลืม `--exclude=storage`** ไม่อย่างนั้นข้อมูลจริงบนเซิร์ฟเวอร์จะถูกข้อมูลในคอมทับ

```powershell
tar --exclude=.git --exclude=storage --exclude="*.log" --exclude=.env -czf ..\kca-site.tgz .
```

แล้วสั่ง `systemctl restart kca-audit`
