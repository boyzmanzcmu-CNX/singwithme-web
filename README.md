# SingWithMe Web (Vercel Edition)

เว็บคาราโอเกะที่ถอดแบบหน้าตาจาก SingWithMe (VB.NET) พร้อมระบบค้นหาเพลง YouTube ผ่าน Vercel Serverless Function (`/api/search`) โดยไม่ต้องใช้ YouTube API Key

## โครงสร้างไฟล์
- `index.html` — หน้าแอป SingWithMe Web (รองรับไฟล์ `.kls` ร่วมกับโปรแกรม PC)
- `api/search.js` — ตัวกลางค้นหาเพลง YouTube ด้วย `yt-search`
- `package.json` — รายการแพ็กเกจสำหรับ Vercel

## วิธีนำขึ้น Vercel (ฟรี)
1. แตกไฟล์ ZIP นี้แล้วอัปโหลดไฟล์ทั้งหมดขึ้น Repository ใหม่บน GitHub
2. เข้าเว็บ https://vercel.com ล็อกอินด้วย GitHub แล้วกด **Add New → Project**
3. เลือก Repository ที่สร้างไว้ (ไม่ต้องตั้งค่า Build Command) แล้วกด **Deploy**
4. รอประมาณ 30 วินาที จะได้ลิงก์ `.vercel.app` พร้อมเปิดใช้งานทั้งบนคอมพิวเตอร์และเบราว์เซอร์สมาร์ททีวีได้ทันที
