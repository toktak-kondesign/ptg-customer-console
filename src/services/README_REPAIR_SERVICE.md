# Repair Service Waiting Controller

## 📋 สรุป

ระบบ Controller สำหรับดึงข้อมูลรายการรอเปิดใบแจ้งซ่อมจาก API และจัดกลุ่มข้อมูลตามอุปกรณ์ เพื่อเตรียมส่งเป็น JSON payload ไปยัง Line Notification API

## 🗂️ ไฟล์ที่สร้าง

### 1. `repairServiceWaitingService.ts`
**Service Layer** - จัดการการเรียก API และ data transformation

**Functions:**
- `fetchRepairServiceWaitingList()` - เรียก API เพื่อดึงข้อมูล
- `groupRepairServiceByEquipment()` - จัดกลุ่มข้อมูลตามอุปกรณ์
- `formatForLineNotification()` - จัดรูปแบบสำหรับ Line notification
- `fetchAndGroupRepairServiceWaitingList()` - รวมทุก function เป็น one-stop function

**Interfaces:**
- `RepairServiceItem` - โครงสร้างข้อมูลจาก API
- `GroupedEquipmentData` - โครงสร้างข้อมูลที่จัดกลุ่มแล้ว
- `MaintenanceItem` - รายการบำรุงรักษาแต่ละรายการ
- `LineNotificationPayload` - โครงสร้างสำหรับส่ง Line notification

### 2. `repairServiceWaitingController.ts`
**Controller Layer** - Business logic และการจัดการข้อมูล

**Class: RepairServiceWaitingController**

Methods:
- `getGroupedRepairServiceList()` - ดึงและจัดกลุ่มข้อมูล
- `prepareLineNotificationPayload()` - เตรียม JSON payload
- `createLineNotificationMessage()` - สร้างข้อความสำหรับ Line
- `sendLineNotification()` - ส่ง notification (พร้อม template)

### 3. `repairServiceWaitingExample.ts`
**Example Code** - ตัวอย่างการใช้งานทั้งหมด

Examples:
- `example1_fetchAndGroupData()` - ดึงและแสดงข้อมูล grouped
- `example2_prepareLinePayload()` - สร้าง JSON payload
- `example3_createLineMessage()` - สร้าง Line message
- `example4_sendLineNotification()` - ส่ง notification
- `example5_filterData()` - กรองข้อมูลตามเงื่อนไข
- `example6_createSummaryReport()` - สร้าง summary report

### 4. `USAGE_EXAMPLE.md`
**Documentation** - คู่มือการใช้งานแบบละเอียด

## 🚀 Quick Start

```typescript
import { repairServiceWaitingController } from '@/services/repairServiceWaitingController';

// 1. ดึงข้อมูลและจัดกลุ่ม
const result = await repairServiceWaitingController.getGroupedRepairServiceList({
  page: 1,
  perPage: 100,
});

// 2. เตรียม JSON payload สำหรับ Line
const payload = repairServiceWaitingController.prepareLineNotificationPayload(
  result.groupedData
);

// 3. ส่ง Line notification
await repairServiceWaitingController.sendLineNotification(
  result.groupedData,
  'YOUR_LINE_TOKEN'
);
```

## 📊 Data Flow

```
API Response (Raw Data)
    ↓
fetchRepairServiceWaitingList()
    ↓
groupRepairServiceByEquipment()
    ↓
Grouped Data (By Equipment)
    ↓
formatForLineNotification()
    ↓
Line Notification Payload (JSON)
```

## 🔄 การจัดกลุ่มข้อมูล

**Input (API Response):**
```json
[
  {
    "event_id": 3,
    "Description": "A10-40:เก๋ง",
    "xVehicleID_c": "กฉ 4488",
    "repair_list_name": "เปลี่ยนน้ำมันเครื่อง",
    ...
  },
  {
    "event_id": 4,
    "Description": "A10-40:เก๋ง",
    "xVehicleID_c": "กฉ 4488",
    "repair_list_name": "เปลี่ยนน้ำมันเกียร์",
    ...
  }
]
```

**Output (Grouped Data):**
```json
[
  {
    "Description": "A10-40:เก๋ง",
    "xVehicleID_c": "กฉ 4488",
    "staffName": "นายพงศ์พันธ์ รัตนมุสิก",
    "maintenanceItems": [
      {
        "repair_list_name": "เปลี่ยนน้ำมันเครื่อง",
        ...
      },
      {
        "repair_list_name": "เปลี่ยนน้ำมันเกียร์",
        ...
      }
    ],
    "totalItems": 2
  }
]
```

## 📱 Line Notification Format

**JSON Payload:**
```json
{
  "messages": [
    {
      "equipment": "A10-40:เก๋ง",
      "vehicleId": "กฉ 4488",
      "staffName": "นายพงศ์พันธ์ รัตนมุสิก",
      "maintenanceItems": "เปลี่ยนน้ำมันเครื่อง, เปลี่ยนน้ำมันเกียร์",
      "totalItems": 2,
      "details": [...]
    }
  ],
  "summary": {
    "totalEquipments": 1,
    "totalMaintenanceItems": 2
  }
}
```

**Text Message:**
```
🔧 รายการรอเปิดใบแจ้งซ่อม
━━━━━━━━━━━━━━━━━━━━

📍 อุปกรณ์ที่ 1
🚗 A10-40:เก๋ง
🔖 ทะเบียน: กฉ 4488
👤 ผู้รับผิดชอบ: นายพงศ์พันธ์ รัตนมุสิก

📋 รายการบำรุงรักษา (2 รายการ):
  1. เปลี่ยนน้ำมันเครื่อง
  2. เปลี่ยนน้ำมันเกียร์
```

## 🔧 API Endpoint

```
GET https://www.kdsdev.ptgpms.com/api/v1/repair-service-waiting/list
```

**Parameters:**
- `page` - หน้าที่ต้องการดึง
- `perPage` - จำนวนรายการต่อหน้า
- `order` - คอลัมน์ที่ต้องการเรียง
- `sort` - ทิศทางการเรียง (asc/desc)
- `repair_list_id` - กรองตาม repair list ID
- `equipType_code` - กรองตามประเภทอุปกรณ์
- `search` - คำค้นหา

## 💡 Use Cases

### 1. แสดงรายการ grouped ในหน้าเว็บ
```typescript
const { groupedData } = await controller.getGroupedRepairServiceList({ page: 1 });
// แสดงผลใน UI
```

### 2. ส่ง Line notification แบบ scheduled
```typescript
// ทุกวันเวลา 8:00 น.
const { groupedData } = await controller.getGroupedRepairServiceList({ perPage: 1000 });
await controller.sendLineNotification(groupedData, LINE_TOKEN);
```

### 3. Export เป็น report
```typescript
const payload = controller.prepareLineNotificationPayload(groupedData);
// Export เป็น PDF/Excel
```

### 4. Dashboard analytics
```typescript
const payload = controller.prepareLineNotificationPayload(groupedData);
console.log(`Total Equipment: ${payload.summary.totalEquipments}`);
console.log(`Total Items: ${payload.summary.totalMaintenanceItems}`);
```

## 📝 Notes

- ข้อมูลจะถูกจัดกลุ่มโดยใช้ `Description + xVehicleID_c` เป็น unique key
- รองรับการกรองข้อมูลตามประเภทอุปกรณ์และคำค้นหา
- JSON payload พร้อมใช้งานกับ Line Notify API หรือ custom notification service
- สามารถ extend เพิ่ม notification channels อื่นๆ ได้ (Email, SMS, etc.)

## 🔗 Related Files

- `/src/services/api.ts` - Base API service
- `/src/app/(admin)/(maintenance-installation)/repair-service-waiting/page.tsx` - UI Component
- `/src/services/USAGE_EXAMPLE.md` - Detailed usage guide
- `/src/services/repairServiceWaitingExample.ts` - Working examples

## 📞 Support

สำหรับคำถามหรือปัญหาในการใช้งาน กรุณาติดต่อทีมพัฒนา
