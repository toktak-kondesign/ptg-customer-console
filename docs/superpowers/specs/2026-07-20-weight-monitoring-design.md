# Design: หน้า Weight Monitoring (บันทึกรายการตรวจสอบน้ำหนัก)

**วันที่:** 2026-07-20
**สถานะ:** UI-only phase — mockup data ทั้งหมด ยังไม่ต่อ API

## เป้าหมาย

หน้าใหม่ `/weight-monitoring` ใน admin panel สำหรับดูรายการชั่งน้ำหนักรถบรรทุก (ตาชั่งเข้า-ออก)
รายเดือน และเลือกรายการเพื่อบันทึกตรวจสอบน้ำหนักผ่าน modal
เฟสนี้ส่งมอบเฉพาะ UI ที่สมบูรณ์พร้อม mockup data — ไม่มีการเรียก API จริง

## โครงสร้างไฟล์

```
src/app/(admin)/weight-monitoring/
├── page.tsx                        # หน้า list (client component)
├── components/
│   └── WeightRecordModal.tsx       # modal บันทึกตรวจสอบน้ำหนัก
├── mockData.ts                     # ข้อมูล mock รายเดือน
└── types.ts                        # WeightCheckRecord interface
```

- อยู่ใต้ route group `(admin)` → ได้ sidebar/header ของระบบเดิมอัตโนมัติ
- ไม่แตะ sidebar navigation ในเฟสนี้ (เข้าถึงผ่าน URL ตรง) — เพิ่มเมนูภายหลังเมื่อต่อ API

## Data model (mock)

```ts
interface WeightCheckRecord {
  numQ: number;        // ปริมาณ Q (ติดลบได้)
  numT: number;        // ปริมาณตัน (ติดลบได้, แก้ไขได้ใน modal)
  runId: number;
  checkId: string;     // เช่น CK2607-00804 (unique key)
  carRegister: string; // ทะเบียนรถ เช่น 70-5168นศ
  cardId: string;      // เช่น VS2607-00546
  driverId: string;
  driverName: string;  // แก้ไขได้ใน modal
  weightIn: number;    // กก.
  dateIn: string;      // ISO datetime
  gateIn: number;
  weightOut: number;   // กก.
  dateOut: string;     // ISO datetime
  gateOut: number;
  recordDate: string;  // ISO datetime
  remark: string;      // เช่น "DLPC009 / DLPC011"
  isInActive: number;  // 0/1
  printCount: number;
}
```

- Mock data: ~15 รายการเดือนปัจจุบัน (อิงตัวอย่างจริงที่ได้รับ), เดือนก่อนหน้ามีข้อมูลบางส่วน,
  บางเดือนว่างเพื่อโชว์ empty state
- `mockData.ts` export ฟังก์ชัน `getRecordsByMonth(year, month): WeightCheckRecord[]`
- `mockData.ts` export เพิ่ม `MOCK_DRIVERS: { id: string; name: string }[]` (~10 รายชื่อ)
  สำหรับ dropdown พนักงานขับรถใน modal — โครงสร้างนี้ถูกออกแบบให้แทนที่ด้วยผลลัพธ์ API ได้ตรงๆ
  ในเฟสถัดไปโดยไม่กระทบ UI

## Layout

### Header (ตาม mockup ที่ได้รับ)

```
หน้าพนักงาน | รายการบันทึกตรวจสอบประจำเดือน          ← breadcrumb

[icon]  รายการบันทึกการตรวจสอบประจำเดือน                    [บันทึกตรวจสอบน้ำหนัก] [Excel] [PDF]
        กรกฎาคม 2569        ← ตัวใหญ่ สีน้ำเงิน กดเปิด month picker
        ‹  •  ›             ← เดือนก่อน / เดือนปัจจุบัน / เดือนถัดไป
```

- Breadcrumb: `หน้าพนักงาน | รายการบันทึกตรวจสอบประจำเดือน`
- ฝั่งซ้าย: ไอคอน `public/icons/triangleIcon.svg` (แสดงด้วย `next/image`, ขนาด ~40x40px) วางหน้า
  eyebrow "รายการบันทึกการตรวจสอบประจำเดือน" + ชื่อเดือนปี พ.ศ. ตัวใหญ่สีน้ำเงิน
  - คลิกชื่อเดือน → เปิด antd DatePicker (`picker="month"`, locale ไทย, ปี พ.ศ.)
  - ปุ่ม `‹` = เดือนก่อน, `•` = กลับเดือนปัจจุบัน, `›` = เดือนถัดไป
- ฝั่งขวา (จัดชิดขวา):
  - ปุ่มเหลืองอำพัน **บันทึกตรวจสอบน้ำหนัก** — disabled จนกว่าจะติ๊กเลือก ≥ 1 รายการ,
    แสดงจำนวนที่เลือก เช่น "บันทึกตรวจสอบน้ำหนัก (3)"
  - ปุ่มน้ำเงิน **Excel**, ปุ่ม **PDF** — เฟสนี้เป็นปุ่ม UI อย่างเดียว (ไม่มี action)
- Responsive: จอแคบ CTA group ตกลงมาอยู่ใต้ month selector, ตารางเลื่อนแนวนอนได้เสมอ

### ตาราง (antd Table)

- `rowSelection` type checkbox — เลือกได้หลายรายการ, select-all ในหัวตาราง
- แสดงครบ 18 คอลัมน์: NumQ, NumT, RunID, CheckID, CarRegister, CardID, DriverID,
  DriverName, WeightIn, DateIn, GateIn, WeightOut, DateOut, GateOut, RecordDate,
  Remark, IsInActive, PrintCount
- `scroll={{ x }}` เลื่อนแนวนอน; fix ซ้าย: checkbox + CheckID + CarRegister
- Formatting:
  - น้ำหนัก (WeightIn/WeightOut): comma คั่นหลักพัน เช่น 49,970
  - NumQ/NumT: ทศนิยม 2 ตำแหน่ง, ค่าติดลบแสดงสีแดง
  - วันที่: `dd/MM/yy HH:mm`
  - IsInActive: badge (0 = ปกติ, 1 = ยกเลิก)
- Pagination ท้ายตาราง + แสดงจำนวนรายการรวม
- เดือนที่ไม่มีข้อมูล: empty state บอกว่าเดือนนี้ยังไม่มีรายการ

### Modal บันทึกตรวจสอบน้ำหนัก

- เปิดจากปุ่มเหลือง แสดง**รายการที่ติ๊กเลือกทั้งหมดในลิสต์เดียว** (ตัดสินใจแล้ว: ไม่ใช่ทีละรายการ)
- แต่ละแถวในลิสต์:
  - readonly: CheckID, ทะเบียนรถ, WeightIn/DateIn, WeightOut/DateOut, NumQ, Remark
  - แก้ไขได้ 2 field: **ปริมาณตัน (NumT)** เป็น number input และ
    **พนักงานขับรถ (DriverName)** เป็น dropdown แบบพิมพ์ค้นหา (typeahead / autocomplete —
    antd `Select` with `showSearch`) เลือกจาก mock driver list ในเฟสนี้
    (เฟสถัดไปจะต่อ API รายชื่อพนักงานขับรถจริง แทนที่ mock list)
- ปุ่ม "บันทึก" → เฟสนี้ปิด modal + toast แจ้งสำเร็จ (mock, ไม่เขียนข้อมูลจริง);
  ปุ่ม "ยกเลิก" ปิดเฉย ๆ
- Modal กว้าง (~ 900px) เพื่อให้ลิสต์อ่านง่าย, เลื่อนแนวตั้งเมื่อเลือกหลายรายการ

## Visual direction

- โทนสีตาม mockup และธีมระบบเดิม: น้ำเงิน brand (ตัวเดือน + ปุ่ม Excel),
  เหลืองอำพัน (ปุ่มบันทึกตรวจสอบน้ำหนัก — CTA หลักของหน้า)
- ปรับ antd `ConfigProvider` theme token (fontFamily, borderRadius, colorPrimary)
  ให้กลมกลืนกับ TailAdmin + รองรับ dark mode ของระบบ
- Signature ของหน้า: บล็อกชื่อเดือนตัวใหญ่พร้อม stepper `‹ • ›` — เป็นจุดยึดสายตา
  และตัวควบคุมหลักของทั้งหน้า

## Error handling / edge cases

- เดือนไม่มีข้อมูล → empty state + ปุ่มบันทึก disabled
- เปลี่ยนเดือน → ล้าง selection ที่ค้างอยู่
- Modal: NumT รับเฉพาะตัวเลข (ทศนิยมได้/ติดลบได้), DriverName ห้ามว่าง —
  validate ฝั่ง UI เท่านั้นในเฟสนี้

## Testing / verification

- ยังไม่มี unit test ในเฟส UI-only (โปรเจกต์ไม่มี test infra)
- Verify ด้วยการรัน `npm run dev` เปิด `/weight-monitoring`:
  เปลี่ยนเดือน, ติ๊กเลือก, เปิด modal, แก้ NumT/DriverName, กดบันทึก, ดู dark mode,
  ย่อจอเช็ค responsive

## Out of scope (เฟสถัดไป)

- ต่อ API จริง (list / save / export Excel / export PDF)
- ต่อ API รายชื่อพนักงานขับรถ แทนที่ `MOCK_DRIVERS` ใน dropdown ของ modal
- เพิ่มเมนูใน sidebar + permission
- Logic สถานะ "บันทึกแล้ว" ของรายการ
