# BBFMN Portal V.1.0
**by P.Thapwarit**

ระบบเว็บแอปพลิเคชันสำหรับบริหารจัดการทะเบียนทรัพย์สิน ครุภัณฑ์ บันทึกใบส่งซ่อม ติดตามสถานะการซ่อมแซม และการโอนย้ายผู้ถือครอง เชื่อมต่อฐานข้อมูลออนไลน์ผ่าน **Google Sheets + Google Apps Script API**

---

## โครงสร้างไฟล์ในโปรเจกต์
- `index.html` — โครงสร้างหน้าเว็บหลัก (หน้าเข้าสู่ระบบ, แดชบอร์ด, สร้างใบส่งซ่อม, รายการส่งซ่อม, ทะเบียนทรัพย์สิน, เปลี่ยนผู้ถือครอง, ตั้งค่าข้อมูลหลัก)
- `style.css` — สไตล์ชีตหลัก รองรับ Responsive Sidebar, Dark/Light Theme, ปรับแต่งโทนสีและฟอนต์ และรูปแบบเอกสารพิมพ์ A4
- `app.js` — ลอจิกฝั่ง Frontend เชื่อมต่อ API, จัดการ Session, กราฟ Chart.js, ตาราง DataTables และการพิมพ์เอกสาร
- `code.gs` — โค้ด Backend สำหรับนำไปวางใน Google Apps Script และ Deploy เป็น Web App
- `README.md` — คู่มือการติดตั้งและโครงสร้างฐานข้อมูล

---

## การตั้งค่าและติดตั้ง (Setup Guide)

### 1. เตรียมฐานข้อมูล Google Sheets
สร้าง Google Spreadsheet และตั้งชื่อแท็บชีต (Sheet Tabs) พร้อมแถวหัวตาราง (Row 1) ดังนี้:

1. **`Users`** (ผู้ใช้งานระบบ)
   - `emp_id` | `username` | `password` | `fullname` | `position` | `section` | `department` | `mobile` | `email` | `role`
2. **`Assets`** (ทะเบียนทรัพย์สิน)
   - `asset_id` | `asset_name` | `brand` | `model` | `serial_no` | `holder_id` | `holder_name` | `holder_dept` | `holder_mobile` | `status`
3. **`Repairs`** (รายการส่งซ่อม)
   - `doc_no` | `repair_date` | `sender_name` | `sender_position` | `sender_mobile` | `sender_email` | `sender_dept` | `vendor` | `vendor_phone` | `asset_id` | `asset_name` | `brand` | `model` | `serial_no` | `asset_detail` | `holder_name` | `holder_dept` | `holder_mobile` | `symptom` | `location` | `location_address` | `location_phone` | `other_eq` | `status` | `aam_doc` | `remark` | `updated_at` | `created_by` | `created_at`
4. **`HolderTransfers`** (ประวัติโอนย้ายผู้ถือครอง)
   - `doc_no` | `transfer_date` | `asset_id` | `asset_name` | `brand` | `model` | `serial_no` | `old_holder_name` | `old_holder_dept` | `old_holder_mobile` | `new_holder_id` | `new_holder_name` | `new_holder_dept` | `new_holder_mobile` | `reason` | `transferred_by` | `created_at`
5. **`Vendors`** (ผู้รับจ้าง/ซัพพลายเออร์)
   - `vendor_name` | `phone`
6. **`Locations`** (ศูนย์ซ่อม/สถานที่)
   - `location_name` | `address` | `phone`

### 2. ติดตั้ง Google Apps Script (`code.gs`)
1. ใน Google Sheets ไปที่เมนู **Extensions (ส่วนขยาย) > Apps Script**
2. ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดจากไฟล์ `code.gs`
3. กด **Deploy (ทำให้ใช้งานได้) > New deployment (การทำให้ใช้งานได้รายการใหม่)**
4. เลือกประเภทเป็น **Web app (เว็บแอป)**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. กด **Deploy** และคัดลอก **Web App URL** (ที่ลงท้ายด้วย `/exec`)

### 3. เชื่อมต่อ Frontend (`app.js`)
1. เปิดไฟล์ `app.js` และแก้ไขบรรทัดที่ 4:
   ```javascript
   const API_URL = "วาง_WEB_APP_URL_ของคุณที่นี่";
