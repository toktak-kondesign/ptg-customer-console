'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    // ถ้ายังไม่ได้ล็อกอินและไม่ได้โหลด ให้ไปที่หน้า login
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  // แสดงหน้าโหลดระหว่างกำลังโหลด
  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <div className="text-center">
          <div className="mb-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          </div>
          <p className="text-gray-500">กำลังตรวจสอบสถานะล็อกอิน...</p>
        </div>
      </div>
    );
  }

  // แสดงดาต้ากำลังโหลดเท่านั้น โดย middleware จะจัดการ redirect ไปยังหน้าที่ถูกต้อง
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