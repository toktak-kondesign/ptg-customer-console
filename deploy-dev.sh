#!/bin/bash
# สคริปต์สำหรับ deploy ไปยัง /var/www/devhtml (port 3001)

# ตรวจสอบว่ารันจากที่ไหน เพื่อแก้ปัญหาการคัดลอกไฟล์
CURRENT_DIR=$(pwd)
if [[ "$CURRENT_DIR" == "/var/www/devhtml" ]]; then
  echo "กำลังรันสคริปต์จากโฟลเดอร์ปลายทาง (/var/www/devhtml)"
  # รันคำสั่งบิลด์อย่างเดียว
  export NODE_ENV=development
  export NEXT_PUBLIC_ENV=development
  npm run build
else
  # รันจากที่อื่น - ต้องบิลด์และคัดลอกไฟล์
  echo "กำลังรันสคริปต์จาก: $CURRENT_DIR"
  export NODE_ENV=development
  export NEXT_PUBLIC_ENV=development
  npm run build
  
  # คำสั่งคัดลอกไฟล์ไปยัง destination
  echo "กำลังคัดลอกไฟล์ไปยัง /var/www/devhtml/"
  cp -rf .next /var/www/devhtml/
  cp -rf public /var/www/devhtml/
  cp package.json /var/www/devhtml/
  cp .env.development /var/www/devhtml/.env
fi