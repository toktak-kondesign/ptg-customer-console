# Cron Job Setup Guide - Repair Service Notification

## 📍 API Endpoint URL

### Development
```
https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN
```

### Production
```
https://www.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN
```

**หมายเหตุ:** ใช้ `/nextapi/` แทน `/api/` เนื่องจาก `/api/` ถูก proxy pass ไปที่ CodeIgniter แล้ว

## 🔐 Environment Variables

เพิ่ม environment variables ใน `.env.local` หรือ server configuration:

```bash
# Secret token สำหรับ authentication cron job
CRON_SECRET_TOKEN=your-super-secret-token-here-change-this

# Line Notify Token (optional - ถ้าไม่ส่งใน query parameter)
LINE_NOTIFY_TOKEN=your-line-notify-token-here
```

## 📋 API Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| token | string | ✅ Yes | - | Secret token สำหรับ authentication |
| perPage | number | ❌ No | 1000 | จำนวนรายการที่ต้องการดึง |
| lineToken | string | ❌ No | env | Line Notify Token (ใช้จาก env ถ้าไม่ส่ง) |

## 🚀 การใช้งาน

### 1. ทดสอบ API ด้วย curl

```bash
# Basic request
curl "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN"

# With custom perPage
curl "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN&perPage=500"

# With custom Line token
curl "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN&lineToken=YOUR_LINE_TOKEN"
```

### 2. ตั้งค่า Cron Job บน Linux/Unix Server

เปิดไฟล์ crontab:
```bash
crontab -e
```

เพิ่ม cron job (ตัวอย่าง: ทุกวันเวลา 08:00 น.):
```bash
# ส่ง notification ทุกวันเวลา 08:00 น.
0 8 * * * curl -s "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN" >> /var/log/repair-notification.log 2>&1

# ส่ง notification ทุกวันจันทร์-ศุกร์ เวลา 08:00 น.
0 8 * * 1-5 curl -s "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN" >> /var/log/repair-notification.log 2>&1

# ส่ง notification ทุกวันเวลา 08:00 และ 16:00 น.
0 8,16 * * * curl -s "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN" >> /var/log/repair-notification.log 2>&1
```

### 3. ตั้งค่าด้วย Cron Service (เช่น cron-job.org)

1. ไปที่ https://cron-job.org หรือ service อื่นๆ
2. สร้าง job ใหม่
3. ใส่ URL: `https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN`
4. ตั้งเวลา: เช่น ทุกวัน 08:00 น.
5. เลือก HTTP Method: GET
6. บันทึก

### 4. ตั้งค่าด้วย GitHub Actions (ถ้าใช้ GitHub)

สร้างไฟล์ `.github/workflows/repair-notification.yml`:

```yaml
name: Daily Repair Service Notification

on:
  schedule:
    # ทุกวันเวลา 08:00 น. (UTC+7 = 01:00 UTC)
    - cron: '0 1 * * *'
  workflow_dispatch: # อนุญาตให้รันด้วยตนเอง

jobs:
  send-notification:
    runs-on: ubuntu-latest
    steps:
      - name: Send Repair Service Notification
        run: |
          curl -f "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=${{ secrets.CRON_SECRET_TOKEN }}"
```

### 5. ตั้งค่าด้วย Vercel Cron (ถ้า deploy บน Vercel)

สร้างไฟล์ `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN",
      "schedule": "0 8 * * *"
    }
  ]
}
```

## 📊 Response Format

### Success Response

```json
{
  "success": true,
  "message": "Notification sent successfully",
  "data": {
    "totalEquipments": 5,
    "totalMaintenanceItems": 12,
    "timestamp": "2025-12-28T08:00:00.000Z"
  },
  "preview": {
    "equipments": [
      {
        "description": "A10-40:เก๋ง",
        "vehicleId": "กฉ 4488",
        "itemsCount": 3
      }
    ]
  }
}
```

### Error Response (401 Unauthorized)

```json
{
  "success": false,
  "error": "Unauthorized - Invalid or missing token"
}
```

### Error Response (500 Internal Error)

```json
{
  "success": false,
  "error": "Error message here",
  "timestamp": "2025-12-28T08:00:00.000Z"
}
```

## 🕐 Cron Schedule Examples

| Schedule | Cron Expression | Description |
|----------|----------------|-------------|
| ทุกวันเวลา 08:00 น. | `0 8 * * *` | ส่งทุกวัน |
| จันทร์-ศุกร์ 08:00 น. | `0 8 * * 1-5` | ส่งเฉพาะวันทำงาน |
| ทุกวันเวลา 08:00 และ 17:00 น. | `0 8,17 * * *` | ส่งวันละ 2 ครั้ง |
| ทุกวันจันทร์ 09:00 น. | `0 9 * * 1` | ส่งทุกวันจันทร์ |
| ทุก 6 ชั่วโมง | `0 */6 * * *` | ส่งทุก 6 ชม. |
| วันแรกของเดือน 08:00 น. | `0 8 1 * *` | ส่งต้นเดือน |

## 🔍 Monitoring & Logging

### ตรวจสอบ Log บน Server

```bash
# ดู log ล่าสุด
tail -f /var/log/repair-notification.log

# ดู log ย้อนหลัง 100 บรรทัด
tail -n 100 /var/log/repair-notification.log

# ค้นหา error
grep "error" /var/log/repair-notification.log
```

### ตรวจสอบผ่าน API Response

API จะ return status code:
- `200` - Success
- `401` - Unauthorized (token ไม่ถูกต้อง)
- `500` - Internal Server Error

## 🔒 Security Best Practices

1. **ใช้ Secret Token ที่ปลอดภัย**
   ```bash
   # สร้าง random token
   openssl rand -hex 32
   ```

2. **เก็บ Token ใน Environment Variables**
   - ไม่ควร hardcode ใน code
   - ใช้ `.env.local` หรือ server secrets

3. **จำกัด IP ที่เข้าถึงได้** (Optional)
   - ตั้งค่า firewall หรือ middleware

4. **ตรวจสอบ Log เป็นประจำ**
   - ดูว่ามีการเรียกใช้ที่ผิดปกติหรือไม่

## 🧪 Testing

### ทดสอบ Local

```bash
# ตั้งค่า environment variables
export CRON_SECRET_TOKEN="test-token-123"
export LINE_NOTIFY_TOKEN="your-line-token"

# รัน dev server
npm run dev

# เรียก API
curl "http://localhost:3000/nextapi/cron/repair-service-notification?token=test-token-123"
```

### ทดสอบบน Production

```bash
# ทดสอบด้วย curl
curl -v "https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN"

# ทดสอบด้วย Postman หรือ Insomnia
GET https://www.kdsdev.ptgpms.com/nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN
```

## 📞 Troubleshooting

### ปัญหา: 401 Unauthorized
**สาเหตุ:** Token ไม่ถูกต้อง
**แก้ไข:** ตรวจสอบ `CRON_SECRET_TOKEN` ใน environment variables

### ปัญหา: 500 Internal Server Error
**สาเหตุ:** มี error ในการดึงข้อมูลหรือส่ง notification
**แก้ไข:** ตรวจสอบ log และ API backend

### ปัญหา: ไม่ได้รับ Line notification
**สาเหตุ:** Line token ไม่ถูกต้องหรือหมดอายุ
**แก้ไข:** ตรวจสอบ `LINE_NOTIFY_TOKEN` และ renew token ถ้าจำเป็น

### ปัญหา: Cron job ไม่ทำงาน
**สาเหตุ:** Cron expression ไม่ถูกต้องหรือ server ไม่ได้เปิด cron service
**แก้ไข:** 
```bash
# ตรวจสอบ cron service
sudo systemctl status cron

# เริ่ม cron service
sudo systemctl start cron

# ตรวจสอบ crontab
crontab -l
```

## 📝 Notes

- API endpoint รองรับทั้ง GET และ POST method
- ถ้าไม่มีข้อมูลรายการบำรุงรักษา API จะ return success แต่ไม่ส่ง notification
- สามารถเรียกใช้ manual ได้ตลอดเวลาโดยไม่ต้องรอ cron schedule
- แนะนำให้ตั้งเวลาส่งในช่วงเช้าก่อนเริ่มงาน (เช่น 08:00 น.)

## 🔗 Related Files

- `/src/app/nextapi/cron/repair-service-notification/route.ts` - API endpoint
- `/src/services/repairServiceWaitingController.ts` - Controller logic
- `/src/services/repairServiceWaitingService.ts` - Service layer
- `/src/services/README_REPAIR_SERVICE.md` - System documentation
