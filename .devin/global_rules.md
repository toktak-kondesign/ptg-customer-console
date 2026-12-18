# Verification

- ตรวจสอบด้วย `npx tsc --noEmit`, `npm run build` และ `git diff --check`
- `npm run lint` ปัจจุบันใช้ `next lint` ซึ่งไม่รองรับใน Next.js 16; อย่าอ้างว่า lint ผ่านหรือเปลี่ยน configuration โดยไม่แจ้งผู้ใช้

# Loading UI

- ทุกหน้าใหม่และหน้าที่แก้ไข รวมถึง modal, ตาราง และ Suspense fallback ต้องใช้ `LoadingSpinner` จาก `@/components/LoadingSpinner` สำหรับสถานะรอโหลดข้อมูล แทนข้อความ loading, skeleton หรือ spinner ที่สร้างแยกเอง
- ใช้รูปแบบเดียวกับ PTG_marketing/app/home/page.tsx: วงกลมหมุนสีเทา/น้ำเงินและโลโก้ PTG ตรงกลาง โดยใช้ CSS spinner กลางใน app/globals.css
- ใช้ขนาดมาตรฐาน 100px สำหรับเนื้อหาหน้า/modal และปรับ `size` เฉพาะพื้นที่แคบ เช่น header หรือข้อมูล inline; ระบุ `label` ที่สื่อบริบทสำหรับ screen reader โดยไม่แสดงข้อความกำลังโหลดซ้ำ
- ใช้ `img()` จาก `@/lib/env` กับโลโก้เพื่อรองรับ deployment base path; คง loading/disabled ของปุ่มบันทึก ยืนยัน และดาวน์โหลดไว้เพื่อป้องกันการกดซ้ำ
