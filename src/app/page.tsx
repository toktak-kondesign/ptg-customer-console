'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user) {
        // ถ้า login แล้ว ให้ไปที่หน้า dashboard
        router.push('/admin');
      } else {
        // ถ้ายังไม่ได้ login ให้ไปที่หน้า login
        router.push('/login');
      }
    }
  }, [loading, user, router]);

  // แสดงหน้าโหลดระหว่างตรวจสอบสถานะล็อกอิน
  return (
    <div className="min-h-screen flex justify-center items-center">
      <div className="text-center">
        <div className="mb-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
        </div>
        <p className="text-gray-500">กำลังโหลด...</p>
      </div>
    </div>
  );
}