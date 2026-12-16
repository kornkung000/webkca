# สำนักงาน สอบบัญชี KCA (`webkca`)

เว็บไซต์องค์กรสำหรับ **บริษัท เค.ซี.เอ.ที่ปรึกษาบัญชีและการจัดการ จำกัด (สำนักงาน สอบบัญชี KCA)** ให้บริการตรวจสอบงบการเงินประจำปีโดยผู้สอบบัญชีรับอนุญาต (CPA) การตรวจสอบพิเศษ ที่ปรึกษาด้านบัญชีและภาษีอากร และที่ปรึกษาด้านการบริหารจัดการและระบบควบคุมภายใน ดำเนินงานตั้งแต่ พ.ศ. 2539 (เลขทะเบียนนิติบุคคล `0105539004701`)

- **เว็บไซต์บน GitHub Pages:** `https://kornkung000.github.io/webkca/`
- **GitHub Repository:** `https://github.com/kornkung000/webkca`
- **ระบบหลังบ้าน (KCA Admin Dashboard):** `https://kornkung000.github.io/webkca/admin/` *(ตั้ง `noindex` และปิดกั้นใน `robots.txt` ไม่ให้ Google เก็บหน้านี้)*

---

## โครงสร้างโปรเจกต์

```text
index.html        โครงสร้างหน้าเว็บหลัก, ผลงาน, รีวิวลูกค้า, Metadata SEO, Schema JSON-LD และ FAQ
css/style.css     ระบบออกแบบ Corporate Navy (#16233F) & Audit Gold (#ECAC33) และ Responsive
js/site-data.js   อ่านข้อมูลจาก data/site.json มาแสดงผลบนหน้าเว็บแบบไดนามิก
js/main.js        ระบบโต้ตอบ: เมนู, สไลด์ Hero, แท็บบริการ, ประเมินค่าสอบบัญชี, ตัวกรองผลงาน, FAQ, ฟอร์มและ Modal
data/site.json    ไฟล์ข้อมูลกลาง (SEO, ประกาศ, ติดต่อ, จุดเด่น, ราคา, รวมผลงาน, รีวิวลูกค้า, บทความ, FAQ, Checklist)
admin/            KCA Admin Dashboard (แยกอิสระจากหน้าเว็บหลักทั้งหมด)
robots.txt        กำหนดสิทธิ์การไต่เว็บของ Search Engine (อนุญาตหน้าหลัก / ปิดกั้น /admin/)
sitemap.xml       แผนผังเว็บไซต์สำหรับยื่นใน Google Search Console
```

---

## การใช้งานระบบหลังบ้าน (KCA Admin Dashboard)

เปิดที่ `https://kornkung000.github.io/webkca/admin/` (หน้าเว็บหลักไม่มีลิงก์เชื่อมต่อไปยังหน้านี้เพื่อความปลอดภัย)

1. **โหมดเชื่อมต่อ GitHub (ใช้งานจริง):**
   - สร้าง **Fine-grained Personal Access Token** ที่ GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**
   - เลือก Repository Access เฉพาะ `kornkung000/webkca`
   - กำหนดสิทธิ์ **Contents: Read and write** (และ **Pages: Read-only** หากต้องการดูสถานะการอัปเดตหน้าเว็บอัตโนมัติ)
   - เข้าสู่ระบบและแก้ไขข้อมูลในแท็บต่างๆ แล้วกด **"บันทึกและเผยแพร่"** (`Ctrl+S`) ระบบจะบันทึกขึ้น branch `main` และอัปเดตหน้าเว็บภายใน 1–2 นาที
2. **โหมดทดลอง (Demo Mode):**
   - กด **"ทดลองใช้โดยไม่เชื่อมต่อ GitHub"** เพื่อทดสอบแก้ไขทุกเมนูและดาวน์โหลดไฟล์ `site.json`

---

## การทำ SEO ให้ค้นหาเจอบน Google

1. หน้าเว็บ [index.html](index.html) ติดตั้ง Title, Meta Description, Open Graph, `canonical`, Structured Data (`AccountingService`, `WebSite`, `FAQPage`), `robots.txt` และ `sitemap.xml` ครบถ้วนแล้ว
2. ขั้นตอนเพิ่มเติมเพื่อให้ไต่อันดับ Google ได้เร็วขึ้น:
   - ยืนยันความเป็นเจ้าของเว็บไซต์ใน **Google Search Console** และยื่น `https://kornkung000.github.io/webkca/sitemap.xml`
   - ปักหมุดและอัปเดตข้อมูลใน **Google Business Profile** (ชื่อสำนักงาน ที่อยู่ทาวน์อินทาวน์ เบอร์ `02-559-2953–4` และลิงก์เว็บไซต์) เพื่อติดผลการค้นหาแผนที่ (Local Pack)
   - ใช้แท็บ **SEO & Google Search** ในหน้า Admin เพื่อปรับแต่งคำค้นหาให้ตรงกับบริการเฉพาะทาง เช่น สอบบัญชี BOI, รับตรวจสอบบัญชี กรุงเทพ, Due Diligence
