#!/bin/bash
# สคริปต์สำหรับ deploy ไปยัง /var/www/html (port 3000)

# ตรวจสอบว่ารันจากที่ไหน เพื่อแก้ปัญหาการคัดลอกไฟล์
CURRENT_DIR=$(pwd)
if [[ "$CURRENT_DIR" == "/var/www/html" ]]; then
  echo "กำลังรันสคริปต์จากโฟลเดอร์ปลายทาง (/var/www/html)"
  # รันคำสั่งบิลด์อย่างเดียว
  export NODE_ENV=production
  export NEXT_PUBLIC_ENV=production
  npm run build
else
  # รันจากที่อื่น - ต้องบิลด์และคัดลอกไฟล์
  echo "กำลังรันสคริปต์จาก: $CURRENT_DIR"
  export NODE_ENV=production
  export NEXT_PUBLIC_ENV=production
  npm run build
  
  # คำสั่งคัดลอกไฟล์ไปยัง destination
  echo "กำลังคัดลอกไฟล์ไปยัง /var/www/html/"
  cp -rf .next /var/www/html/
  cp -rf public /var/www/html/
  cp package.json /var/www/html/
  cp .env.production /var/www/html/.env
fi