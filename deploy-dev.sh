#!/bin/bash
# สคริปต์สำหรับ deploy ไปยัง /var/www/devhtml (port 3001)
export NODE_ENV=development
npm run build:dev
# คำสั่งคัดลอกไฟล์ไปยัง destination
cp -r .next /var/www/devhtml/
cp -r public /var/www/devhtml/
cp .env.development /var/www/devhtml/.env