#!/bin/bash
# สคริปต์สำหรับ deploy ไปยัง /var/www/html (port 3000)
export NODE_ENV=production
npm run build
# คำสั่งคัดลอกไฟล์ไปยัง destination
cp -r .next /var/www/html/
cp -r public /var/www/html/
cp .env.production /var/www/html/.env