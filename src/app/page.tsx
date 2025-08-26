'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth/AuthContext';
// import { initLineLiff } from '@/utils/lineLiff';

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID

  /* init line liff */
  useEffect(() => {
    // Define async function inside
    const initLiff = async () => {
      const liff = (await import('@line/liff')).default
      try {
        await liff.init({ liffId });
      } catch (error) {
        console.error('liff init error', error instanceof Error ? error.message : 'Unknown error occurred');
      }
      if (!liff.isLoggedIn()) {
        liff.login();
      }
    }

    // Call the async function
    initLiff();
  }, [liffId]) // Add empty dependency array to run only once
  /* init line liff */
  useEffect(() => {

    // กรณีกำลังโหลดข้อมูลอยู่ จะยังไม่ทำอะไร
    if (loading) return;
    // ถ้ายังไม่ได้ล็อกอินและไม่ได้โหลด ให้ไปที่หน้า login
    // if (!loading && !user) {
    //   router.push('/login');
    // }
    // กรณีไม่มี user หรือ token หมดอายุแล้ว ให้ redirect ไป login
    if (!user) {
      router.push('/login');
      return;
    }
    // กรณีมี user แล้ว ให้ redirect ไปที่ dashboard
    router.push('/dashboard');

  }, [loading, user, router]);

  useEffect(() => {
    // ป้องกันไม่ให้ค้างที่หน้า loading เกิน 10 วินาที
    const timeoutId = setTimeout(() => {
      if (!user) {
        router.push('/login');
      }
    }, 10000); // 10 วินาที

    return () => clearTimeout(timeoutId);
  }, []);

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
        <p className="text-gray-500">...กำลังโหลด...</p>
      </div>
    </div>
  );
}