# Repair Service Waiting Controller - Usage Guide

## Overview
Controller สำหรับดึงข้อมูลรายการรอเปิดใบแจ้งซ่อมและจัดกลุ่มตามอุปกรณ์ เพื่อเตรียมข้อมูลสำหรับส่ง Line Notification

## Installation

```typescript
import { repairServiceWaitingController } from '@/services/repairServiceWaitingController';
```

## Basic Usage

### 1. ดึงข้อมูลและจัดกลุ่มตามอุปกรณ์

```typescript
const result = await repairServiceWaitingController.getGroupedRepairServiceList({
  page: 1,
  perPage: 10,
  search: '',
  equipType_code: '',
  repair_list_id: '',
});

console.log('Grouped Data:', result.groupedData);
console.log('Total Equipment:', result.groupedData.length);
```

### 2. จัดรูปแบบข้อมูลสำหรับ Line Notification

```typescript
const linePayload = repairServiceWaitingController.prepareLineNotificationPayload(
  result.groupedData
);

console.log('Line Notification Payload:', JSON.stringify(linePayload, null, 2));
```

### 3. ส่ง Line Notification

```typescript
await repairServiceWaitingController.sendLineNotification(
  result.groupedData,
  'YOUR_LINE_TOKEN_HERE' // optional
);
```

## Example Output

### Grouped Data Structure

```json
[
  {
    "Description": "A10-40:เก๋ง",
    "xVehicleID_c": "กฉ 4488",
    "empCode": "000037",
    "staffName": "นายพงศ์พันธ์ รัตนมุสิก",
    "repair_type_id": "9AF8026E-7A5E-4285-93DF-2D16F9DAF394",
    "repair_type_name": "ยานพาหนะ ยานยนต์ (รถบริการและรถบรรทุก)",
    "maintenanceItems": [
      {
        "event_id": 3,
        "event_id_hash": "eccbc87e4b5ce2fe28308fd9f2a7baf3",
        "repair_list_name": "เปลี่ยนน้ำมันเครื่อง",
        "pm_status": 2,
        "pm_status_name": "ใกล้ถึงกำหนดเปลี่ยน",
        "latest_mileage": 70040,
        "next_appointment_mileage": 80040,
        "next_appointmentDate": "2025-08-27"
      },
      {
        "event_id": 4,
        "event_id_hash": "a87ff679a2f3e71d9181a67b7542122c",
        "repair_list_name": "เปลี่ยนน้ำมันเกียร์",
        "pm_status": 2,
        "pm_status_name": "ใกล้ถึงกำหนดเปลี่ยน",
        "latest_mileage": 40000,
        "next_appointment_mileage": 80000,
        "next_appointmentDate": "2025-11-08"
      },
      {
        "event_id": 5,
        "event_id_hash": "e4da3b7fbbce2345d7772b0674a318d5",
        "repair_list_name": "เปลี่ยนน้ำมันเบรก",
        "pm_status": 2,
        "pm_status_name": "ใกล้ถึงกำหนดเปลี่ยน",
        "latest_mileage": 1,
        "next_appointment_mileage": 60001,
        "next_appointmentDate": "2024-12-22"
      }
    ],
    "totalItems": 3
  }
]
```

### Line Notification Payload

```json
{
  "messages": [
    {
      "equipment": "A10-40:เก๋ง",
      "vehicleId": "กฉ 4488",
      "staffName": "นายพงศ์พันธ์ รัตนมุสิก",
      "maintenanceItems": "เปลี่ยนน้ำมันเครื่อง, เปลี่ยนน้ำมันเกียร์, เปลี่ยนน้ำมันเบรก",
      "totalItems": 3,
      "details": [
        {
          "name": "เปลี่ยนน้ำมันเครื่อง",
          "status": "ใกล้ถึงกำหนดเปลี่ยน",
          "nextAppointment": "2025-08-27",
          "nextMileage": 80040
        },
        {
          "name": "เปลี่ยนน้ำมันเกียร์",
          "status": "ใกล้ถึงกำหนดเปลี่ยน",
          "nextAppointment": "2025-11-08",
          "nextMileage": 80000
        },
        {
          "name": "เปลี่ยนน้ำมันเบรก",
          "status": "ใกล้ถึงกำหนดเปลี่ยน",
          "nextAppointment": "2024-12-22",
          "nextMileage": 60001
        }
      ]
    }
  ],
  "summary": {
    "totalEquipments": 1,
    "totalMaintenanceItems": 3
  }
}
```

### Line Notification Message Format

```
🔧 รายการรอเปิดใบแจ้งซ่อม
━━━━━━━━━━━━━━━━━━━━

📍 อุปกรณ์ที่ 1
🚗 A10-40:เก๋ง
🔖 ทะเบียน: กฉ 4488
👤 ผู้รับผิดชอบ: นายพงศ์พันธ์ รัตนมุสิก

📋 รายการบำรุงรักษา (3 รายการ):
  1. เปลี่ยนน้ำมันเครื่อง
     สถานะ: ใกล้ถึงกำหนดเปลี่ยน
     นัดหมายครั้งถัดไป: 2025-08-27 | 80,040 กม.
  2. เปลี่ยนน้ำมันเกียร์
     สถานะ: ใกล้ถึงกำหนดเปลี่ยน
     นัดหมายครั้งถัดไป: 2025-11-08 | 80,000 กม.
  3. เปลี่ยนน้ำมันเบรก
     สถานะ: ใกล้ถึงกำหนดเปลี่ยน
     นัดหมายครั้งถัดไป: 2024-12-22 | 60,001 กม.

━━━━━━━━━━━━━━━━━━━━
📊 สรุป: 1 อุปกรณ์ | 3 รายการบำรุงรักษา
```

## Integration in React Component

```typescript
'use client';
import { useState, useEffect } from 'react';
import { repairServiceWaitingController } from '@/services/repairServiceWaitingController';
import { GroupedEquipmentData } from '@/services/repairServiceWaitingService';

export default function RepairServicePage() {
  const [groupedData, setGroupedData] = useState<GroupedEquipmentData[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await repairServiceWaitingController.getGroupedRepairServiceList({
        page: 1,
        perPage: 100,
      });
      setGroupedData(result.groupedData);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendNotification = async () => {
    try {
      await repairServiceWaitingController.sendLineNotification(groupedData);
      alert('Notification sent successfully!');
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div>
      <button onClick={handleSendNotification}>
        Send Line Notification
      </button>
      
      {groupedData.map((equipment, index) => (
        <div key={index}>
          <h3>{equipment.Description} - {equipment.xVehicleID_c}</h3>
          <p>ผู้รับผิดชอบ: {equipment.staffName}</p>
          <ul>
            {equipment.maintenanceItems.map((item, idx) => (
              <li key={idx}>{item.repair_list_name}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
```

## API Parameters

| Parameter | Type | Description | Default |
|-----------|------|-------------|---------|
| page | number | หน้าที่ต้องการดึง | 1 |
| perPage | number | จำนวนรายการต่อหน้า | 10 |
| order | string | คอลัมน์ที่ต้องการเรียง | '' |
| sort | 'asc' \| 'desc' | ทิศทางการเรียง | 'asc' |
| repair_list_id | string | กรองตาม repair list ID | '' |
| equipType_code | string | กรองตามประเภทอุปกรณ์ | '' |
| search | string | คำค้นหา | '' |

## Notes

- ข้อมูลจะถูกจัดกลุ่มตาม `Description` และ `xVehicleID_c`
- แต่ละอุปกรณ์จะมี array ของ `maintenanceItems` ที่รวมรายการบำรุงรักษาทั้งหมด
- JSON payload พร้อมส่งเข้า Line Notification API หรือ custom notification service
